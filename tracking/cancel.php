<?php
/**
 * Cancelling a paid order — shared by the customer (tracking/api/order_actions.php, until accepted),
 * the kitchen and managers (tracking/api/update_status.php) and the 5-minute auto-cancel (lifecycle.php).
 * Callers then tell the customer with track_notify_cancelled() (chat + email).
 *
 * The caller opens the transaction and locks the Payment + Order_Tracking rows (FOR UPDATE).
 * The card is refunded through Stripe first: if Stripe refuses, it throws and nothing is cancelled.
 */
require_once __DIR__ . '/../app/bootstrap.php';
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/../app/services/payments.php';

/**
 * Move an order into a new status at time $at (unix seconds): parent row + status log.
 * Must run inside the caller's transaction.
 */
function track_apply_status(array $t, string $status, int $at, ?string $note = null): void
{
	$when = date('Y-m-d H:i:s', $at);
	$pid = (int) $t['Payment_ID'];
	q('UPDATE Order_Tracking SET Order_status = ?, Status_changed_at = ?, Updated_at = NOW() WHERE Tracking_ID = ?', [$status, $when, (int) $t['Tracking_ID']]);
	q('INSERT INTO Order_Status_Log (Payment_ID, Order_status, Log_Level, Changed_By, Note, Created_at) VALUES (?, ?, ?, NULL, ?, ?)',
		[$pid, $status, 'parent', $note ?? $status, $when]);
}

/** Give back the voucher an order used, so a cancelled order costs the customer nothing. */
function return_order_voucher(array $payment): void
{
	if (!$payment['Promo_ID']) return;
	$promoId = (int) $payment['Promo_ID'];
	$pid = (int) $payment['Payment_ID'];
	$uv = q_one('SELECT User_Voucher_ID FROM User_Voucher WHERE Used_payment_id = ?', [$pid]);
	if ($uv) {
		// points reward: becomes unused again (its stock was counted when redeemed, so no counter change)
		q('UPDATE User_Voucher SET Used_at = NULL, Used_payment_id = NULL WHERE User_Voucher_ID = ?', [(int) $uv['User_Voucher_ID']]);
	} else {
		// free code: one fewer use, and the customer may use it again
		q('UPDATE Promotion SET Redemption_count = GREATEST(Redemption_count - 1, 0) WHERE Promo_ID = ?', [$promoId]);
	}
	q('DELETE FROM Promotion_Redemption WHERE Payment_ID = ?', [$pid]);
}

/**
 * Refund the card, mark the payment REFUNDED, cancel the order, free the driver and return the voucher.
 * $note is written to Order_Status_Log; " — RMx refunded" is added when money went back.
 * $at backdates the cancellation (the 5-minute auto-cancel logs it at the deadline).
 * Returns ['refund_id' => ?string, 'refunded' => float].
 *
 * @throws RuntimeException when Stripe is not set up, \Stripe\Exception\ApiErrorException when the refund fails
 */
function track_refund_and_cancel(array $payment, array $tracking, string $note, string $stripeReason = 'requested_by_customer', ?int $at = null): array
{
	$pid = (int) $payment['Payment_ID'];
	$refundId = null;
	$refunded = 0.0;
	if ($payment['Provider'] === 'STRIPE' && (float) $payment['Payment_amount'] > 0 && $payment['Payment_status'] === 'SUCCEEDED') {
		if (!stripe_ready()) throw new RuntimeException('Refunds need Stripe, which isn’t set up on this server.');
		$refund = \Stripe\Refund::create(['payment_intent' => $payment['Provider_payment_id'], 'reason' => $stripeReason]);
		$refundId = $refund->id;
		$refunded = round($refund->amount / 100, 2);
	}

	q("UPDATE Payment SET Payment_status = 'REFUNDED', Refund_id = ?, Refund_amount = ?, Refunded_at = NOW() WHERE Payment_ID = ?", [$refundId, $refunded, $pid]);
	track_apply_status($tracking, TRACK_STATUS_CANCELLED, $at ?? time(), $refunded > 0 ? $note . ' — RM' . number_format($refunded, 2) . ' refunded' : $note);
	q('UPDATE Order_Tracking SET Courier_ID = NULL WHERE Tracking_ID = ?', [(int) $tracking['Tracking_ID']]); // no driver held
	return_order_voucher($payment);

	return ['refund_id' => $refundId, 'refunded' => $refunded];
}
