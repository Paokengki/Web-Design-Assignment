<?php
/**
 * Customer order actions (AJAX). Signed-in customer, own orders only.
 *
 * POST action = cancel   (payment_id) → only while the order is still Pending (until the café accepts,
 *                                        at most 5 minutes). Refunds the card through Stripe, returns any
 *                                        voucher, and sends the refund notice (chat + email).
 *      action = complete (payment_id) → only once Delivered. Marks the order complete, which is
 *                                        when its loyalty points are credited (app/loyalty.php).
 */
require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../lifecycle.php'; // track_refund_and_cancel(), track_notify_cancelled()
require_once __DIR__ . '/../../app/services/payments.php';
require_once __DIR__ . '/../../app/loyalty.php';

$action = api_start();
$user = require_customer();
$uid = (int) $user['User_ID'];
$pid = (int) input('payment_id');

// Apply the 5-minute rule first, so a cancel after the deadline sees the auto-cancel.
track_expire_unaccepted($pid);

switch ($action) {
	case 'cancel':
		$db = db();
		$db->begin_transaction();
		try {
			$p = q_one('SELECT * FROM Payment WHERE Payment_ID = ? AND User_ID = ? FOR UPDATE', [$pid, $uid]);
			$t = q_one('SELECT * FROM Order_Tracking WHERE Payment_ID = ? FOR UPDATE', [$pid]);
			if (!$p || !$t) throw new InvalidArgumentException('Order not found.');
			if ($t['Order_status'] === TRACK_STATUS_CANCELLED) throw new InvalidArgumentException('This order is already cancelled.');
			if ($t['Order_status'] !== TRACK_STATUS_PENDING) throw new InvalidArgumentException('Too late to cancel — the restaurant has already accepted your order.');

			// Refund the card first (if Stripe refuses, nothing is cancelled), then cancel + return the voucher.
			['refund_id' => $refundId, 'refunded' => $refunded] = track_refund_and_cancel($p, $t, 'Cancelled by customer');
			$db->commit();
		} catch (InvalidArgumentException $e) {
			$db->rollback();
			json_out(false, null, $e->getMessage(), 409);
		} catch (\Stripe\Exception\ApiErrorException $e) {
			$db->rollback();
			error_log('Stripe refund #' . $pid . ': ' . $e->getMessage());
			json_out(false, null, 'The refund could not be processed: ' . $e->getMessage(), 502);
		} catch (RuntimeException $e) {
			$db->rollback();
			json_out(false, null, $e->getMessage(), 503);
		}

		track_notify_cancelled($p, 'You cancelled this order before the café accepted it.', $refunded);

		json_out(true, [
			'status' => TRACK_STATUS_CANCELLED,
			'refunded' => $refunded,
			'refund_id' => $refundId,
			'message' => $refunded > 0
				? 'Order cancelled. RM' . number_format($refunded, 2) . ' has been refunded to your card (usually 5–10 working days to appear).'
				: 'Order cancelled. Your voucher has been returned to your account.',
		]);

	case 'complete':
		$db = db();
		$db->begin_transaction();
		$p = q_one('SELECT * FROM Payment WHERE Payment_ID = ? AND User_ID = ? FOR UPDATE', [$pid, $uid]);
		$t = $p ? q_one('SELECT Order_status FROM Order_Tracking WHERE Payment_ID = ?', [$pid]) : null;
		if (!$p || !$t) { $db->rollback(); json_out(false, null, 'Order not found.', 404); }

		// The required final status comes from Payment.Order_type, read here on the
		// server — never from the request. Pickup must be 'Collected', Delivery
		// 'Delivered'. Comparing against the wrong one can only ever deny, never grant.
		$orderType = track_order_type($p['Order_type'] ?? null);
		$finalStatus = track_completion_status($orderType);
		if ($t['Order_status'] !== $finalStatus) {
			$db->rollback();
			json_out(false, null, $orderType === 'Pickup'
				? 'You can complete the order once it has been collected.'
				: 'You can complete the order once it has been delivered.', 409);
		}
		// Idempotency: Completed_at is the single source of truth for "already completed"
		// (loyalty points are DERIVED from it — see POINTS_EARNED_SQL in app/loyalty.php),
		// so this guard is what stops a double-tap from paying points twice.
		if ($p['Completed_at'] !== null) { $db->rollback(); json_out(false, null, 'This order is already completed.', 409); }
		q('UPDATE Payment SET Completed_at = NOW() WHERE Payment_ID = ?', [$pid]);
		$db->commit();
		$earned = $p['Points_rule'] === 'on_complete' && $p['Payment_status'] === 'SUCCEEDED' ? points_for_amount((float) $p['Payment_amount']) : 0;
		json_out(true, [
			'completed' => true,
			'points' => $earned,
			'balance' => points_balance($uid),
			'message' => $earned > 0 ? "Order completed — +{$earned} points added to your balance." : 'Order completed. Thank you!',
		]);

	default:
		json_out(false, null, 'Unknown action.', 400);
}
