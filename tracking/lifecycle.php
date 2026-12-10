<?php
/**
 * Order lifecycle: staff move orders by hand, with a 5-minute acceptance limit.
 *
 * Orders move only when people act: the kitchen accepts → preparing → ready, a manager assigns a
 * courier, the courier marks out for delivery → delivered. One rule is automatic:
 *
 *   Every café in an order must accept it within ORDER_ACCEPT_SECONDS (5 minutes) of it being
 *   placed. If any café has not, the whole order is cancelled, the card refunded and the voucher
 *   returned.
 *
 * Free hosting has no cron job, so the check runs whenever a page that shows orders refreshes
 * (customer tracking page, kitchen queue, live orders, courier list, customer orders list).
 * An order nobody looks at is cancelled on the next refresh, logged at its 5-minute mark.
 *
 * Every cancellation, whoever causes it, goes through track_notify_cancelled(): a chat message
 * from the café and an email to the customer.
 */
require_once __DIR__ . '/../app/bootstrap.php';
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/cancel.php';
require_once __DIR__ . '/../app/services/chat.php';
require_once __DIR__ . '/../app/services/cafe_mailer.php';

/** Unix time by which every café must have accepted the order. */
function track_accept_deadline(array $tracking): int
{
	return strtotime($tracking['Created_at']) + ORDER_ACCEPT_SECONDS;
}

/** True while at least one café of the order has not accepted yet. */
function track_awaiting_acceptance(int $paymentId): bool
{
	return (bool) q_one('SELECT 1 FROM Order_Tracking_Item WHERE Payment_ID = ? AND Item_status = ?', [$paymentId, TRACK_ITEM_PENDING]);
}

/**
 * Acceptance countdown for the pages: null once every café has accepted (or the order is over).
 * ['deadline' => ISO time, 'remaining' => seconds, 'total' => seconds]
 */
function track_accept_info(array $tracking): ?array
{
	$pid = (int) $tracking['Payment_ID'];
	if (in_array($tracking['Order_status'], TRACK_TERMINAL_ALL, true) || !track_awaiting_acceptance($pid)) return null;
	$deadline = track_accept_deadline($tracking);
	return [
		'deadline'  => date('c', $deadline),
		'remaining' => max(0, $deadline - time()),
		'total'     => ORDER_ACCEPT_SECONDS,
	];
}

/**
 * Cancel and refund every order (or just $paymentId) that is past its acceptance deadline.
 * Safe to call from many pages at once: each order is locked and re-checked before cancelling.
 */
function track_expire_unaccepted(?int $paymentId = null): void
{
	$terminal = implode(', ', array_fill(0, count(TRACK_TERMINAL_ALL), '?'));
	$sql = "SELECT t.Payment_ID FROM Order_Tracking t
		WHERE t.Order_status NOT IN ($terminal)
		  AND t.Created_at <= NOW() - INTERVAL " . (int) ORDER_ACCEPT_SECONDS . " SECOND
		  AND EXISTS (SELECT 1 FROM Order_Tracking_Item i WHERE i.Payment_ID = t.Payment_ID AND i.Item_status = ?)";
	$params = array_merge(TRACK_TERMINAL_ALL, [TRACK_ITEM_PENDING]);
	if ($paymentId !== null) {
		$sql .= ' AND t.Payment_ID = ?';
		$params[] = $paymentId;
	}
	foreach (q_all($sql . ' LIMIT 20', $params) as $row) {
		track_expire_one((int) $row['Payment_ID']);
	}
}

function track_expire_one(int $pid): void
{
	$db = db();
	$db->begin_transaction();
	try {
		$p = q_one('SELECT * FROM Payment WHERE Payment_ID = ? FOR UPDATE', [$pid]);
		$t = q_one('SELECT * FROM Order_Tracking WHERE Payment_ID = ? FOR UPDATE', [$pid]);
		// Re-check under the lock: the kitchen may have accepted, or another page cancelled it.
		if (!$p || !$t || in_array($t['Order_status'], TRACK_TERMINAL_ALL, true)
			|| !track_awaiting_acceptance($pid) || time() < track_accept_deadline($t)) {
			$db->commit();
			return;
		}
		$result = track_refund_and_cancel($p, $t, 'Cancelled automatically: the café did not accept within ' . (ORDER_ACCEPT_SECONDS / 60) . ' minutes', 'requested_by_customer', track_accept_deadline($t));
		$db->commit();
	} catch (Throwable $e) {
		$db->rollback();
		// e.g. Stripe unreachable: the order stays as it is and the next refresh tries again
		error_log('CafeDash auto-cancel #' . $pid . ': ' . $e->getMessage());
		return;
	}
	track_notify_cancelled($p, 'The café didn’t accept your order within ' . (ORDER_ACCEPT_SECONDS / 60) . ' minutes, so we cancelled it for you.', $result['refunded']);
}

/**
 * Tell the customer their order was cancelled: a chat message from the café and an email.
 * Never throws — the cancellation itself has already been saved.
 */
function track_notify_cancelled(array $payment, string $why, float $refunded): void
{
	$pid = (int) $payment['Payment_ID'];
	$voucher = !empty($payment['Promo_ID']);
	$money = $refunded > 0
		? 'RM' . number_format($refunded, 2) . ' has been refunded to your card (it usually shows within 5–10 working days).'
		: ($voucher ? 'Your voucher has been returned to your account.' : 'Nothing was charged.');
	if ($refunded > 0 && $voucher) $money .= ' Your voucher has been returned too.';

	try {
		chat_auto($pid, 'restaurant', 'Order #' . $pid . ' cancelled. ' . $why . ' ' . $money);
	} catch (Throwable $e) {
		error_log('CafeDash cancel chat #' . $pid . ': ' . $e->getMessage());
	}

	try {
		$user = q_one('SELECT User_Name, Email FROM User WHERE User_ID = ?', [(int) $payment['User_ID']]);
		if (!$user || !filter_var($user['Email'], FILTER_VALIDATE_EMAIL)) return;
		$cafeId = chat_order_cafe($pid);
		$cafe = $cafeId ? (q_one('SELECT Name FROM Restaurant WHERE Restaurant_ID = ?', [$cafeId])['Name'] ?? null) : null;
		if (!cafe_send_refund_notice($user['Email'], (string) $user['User_Name'], $pid, $cafe, $why, $money, $refunded)) {
			error_log('CafeDash cancel email #' . $pid . ': not sent (check config/mail.config.php)');
		}
	} catch (Throwable $e) {
		error_log('CafeDash cancel email #' . $pid . ': ' . $e->getMessage());
	}
}

/** "We received your order" from the café, sent once when the order is placed. */
function track_notify_placed(int $paymentId): void
{
	try {
		$cafeId = chat_order_cafe($paymentId);
		$cafe = $cafeId ? (q_one('SELECT Name FROM Restaurant WHERE Restaurant_ID = ?', [$cafeId])['Name'] ?? 'The café') : 'The café';
		chat_auto($paymentId, 'restaurant', "Thanks for your order! {$cafe} has received order #{$paymentId} and will confirm it within " . (ORDER_ACCEPT_SECONDS / 60) . ' minutes. You can cancel for a full refund until then.');
	} catch (Throwable $e) {
		error_log('CafeDash placed chat #' . $paymentId . ': ' . $e->getMessage());
	}
}
