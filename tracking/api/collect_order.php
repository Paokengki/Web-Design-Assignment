<?php
/**
 * Pickup collection confirmation — Ready for Collection → Collected.
 *
 * POST action = collect
 *   Required: payment_id
 *
 * WHO MAY CONFIRM — the CUSTOMER who owns the order.
 *
 *   CafeDash uses self-service collection: the customer walks to the counter, takes
 *   their food, and taps "Pick Up / Collect" in the tracking page. There is no pickup
 *   code, no QR scan and no staff verification step. The customer's own signed-in
 *   session is therefore the authorization: `Payment.User_ID` must equal the session
 *   user, which is exactly the model order_actions.php already uses for cancel and
 *   complete.
 *
 *   This replaced the earlier staff-facing gate (Kitchen Staff / Manager / Super
 *   Admin). Nothing else about the write was relaxed: every check below is still
 *   performed, and the ownership check replaces — rather than removes — the café
 *   authorization. A customer may only ever touch their own order.
 *
 * MULTI-CAFÉ RULE
 *   The parent Order_Tracking.Order_status becomes 'Collected' only when EVERY child
 *   row is 'Collected'. A multi-café pickup order normally reaches 'Ready for
 *   Collection' only when all cafés are ready, so in practice one tap collects them
 *   all; the aggregation is still enforced so a partially-ready order cannot be
 *   completed early.
 *
 * WHAT THIS ENDPOINT DOES NOT DO
 *   - It never touches Payment.Payment_status or any Stripe data.
 *   - It never sets Payment.Completed_at and never awards loyalty points. Points are
 *     credited when the customer taps "Complete Order" (order_actions.php), which is
 *     the separate step that closes the order. Keeping the two apart is what makes
 *     "award exactly once" true: points are DERIVED from Completed_at.
 *   - It never edits Order_Tracking.Courier_ID. Pickup orders have none.
 *
 * @see tracking/config.php  track_pickup_next_statuses(), track_item_pickup_next_statuses()
 * @see tracking/api/order_actions.php  the customer-side Complete Order step
 */
require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../config.php';

$action = api_start();

// Customer session only. require_customer() returns 401 for an AJAX call when nobody
// is signed in, and never accepts a staff session — a staff member has no claim on a
// customer's order.
$user = require_customer();
$uid  = (int) $user['User_ID'];

if ($action !== 'collect') {
	json_out(false, null, 'Unknown action.', 400);
}

$paymentId = (int) input('payment_id', '0');
if ($paymentId <= 0) {
	json_out(false, null, 'payment_id is required.', 422);
}

$db = db();
$db->begin_transaction();

try {
	// ── Load the order, scoped to this customer ──────────────────────────────
	// The WHERE clause includes User_ID, so another customer's order is indistinguish-
	// able from one that does not exist. That is deliberate: it prevents enumeration
	// and it is the same pattern order_actions.php uses.
	// FOR UPDATE serialises concurrent taps so a double-click or retried request
	// cannot write two status-log entries.
	$payment = q_one(
		'SELECT Payment_ID, User_ID, Restaurant_ID, Order_type, Payment_status, Completed_at
		 FROM Payment WHERE Payment_ID = ? AND User_ID = ? FOR UPDATE',
		[$paymentId, $uid]
	);
	if (!$payment) {
		$db->rollback();
		json_out(false, null, 'Order not found.', 404);
	}

	$tracking = q_one(
		'SELECT * FROM Order_Tracking WHERE Payment_ID = ? FOR UPDATE',
		[$paymentId]
	);
	if (!$tracking) {
		$db->rollback();
		json_out(false, null, 'Tracking record not found.', 404);
	}

	// ── Is this genuinely a pickup order? ────────────────────────────────────
	// Read from Payment.Order_type in the database, never from the request. A delivery
	// order is refused here even if the UI somehow offered the action.
	if (track_order_type($payment['Order_type'] ?? null) !== 'Pickup') {
		$db->rollback();
		json_out(false, null, 'This is a delivery order. You can only confirm collection for a pickup order.', 409);
	}

	// Only a paid order may be collected.
	if ($payment['Payment_status'] !== 'SUCCEEDED') {
		$db->rollback();
		json_out(false, null, 'This order has not been paid for.', 409);
	}

	// A completed order is finished from the customer's side; nothing may reopen it.
	if ($payment['Completed_at'] !== null) {
		$db->rollback();
		json_out(false, null, 'This order is already completed.', 409);
	}

	$currentStatus = $tracking['Order_status'];

	// ── Terminal states ──────────────────────────────────────────────────────
	// TRACK_TERMINAL_ALL (not TRACK_STATUS_TERMINAL) so that 'Collected' — the pickup
	// terminator — is recognised. This is what turns a repeated tap into a clean
	// "already collected" refusal instead of a second write.
	if (in_array($currentStatus, TRACK_TERMINAL_ALL, true)) {
		$db->rollback();
		json_out(false, null, 'This order is already ' . track_status_label($currentStatus) . '.', 409);
	}

	// ── The parent must be exactly 'Ready for Collection' ────────────────────
	// A pickup order that is still Pending, Accepted or Preparing has food that has not
	// been made yet. The customer must not be able to collect it early.
	if ($currentStatus !== TRACK_STATUS_READY_COLLECTION) {
		$db->rollback();
		json_out(false, null, 'You can confirm collection once your order is Ready for Collection. It is currently ' . track_status_label($currentStatus) . '.', 409);
	}

	// Cross-check against the pickup transition table rather than trusting the single
	// equality above, so the endpoint stays honest if the flow is ever redefined.
	if (!in_array(TRACK_STATUS_COLLECTED, track_pickup_next_statuses($currentStatus), true)) {
		$db->rollback();
		json_out(false, null, 'This order cannot be collected from ' . track_status_label($currentStatus) . '.', 422);
	}

	// ── Child rows (one per café) ────────────────────────────────────────────
	$children = q_all(
		'SELECT * FROM Order_Tracking_Item WHERE Payment_ID = ? ORDER BY Restaurant_ID',
		[$paymentId]
	);
	if (!$children) {
		$db->rollback();
		json_out(false, null, 'This order has no café records, so collection cannot be confirmed.', 409);
	}

	// Collect every café that is genuinely ready. A row still Preparing is left alone:
	// the parent then simply does not flip, and the customer taps again once it is ready.
	$targets = array_values(array_filter(
		$children,
		fn($c) => $c['Item_status'] === TRACK_ITEM_READY_COLLECTION
	));
	if (!$targets) {
		$db->rollback();
		json_out(false, null, 'No part of this order is ready to collect yet.', 409);
	}

	// ── Write the child handovers ────────────────────────────────────────────
	// Changed_By is NULL: this is a customer action, not a staff action, and
	// Order_Status_Log.Changed_By is a foreign key to Staff. The note records who
	// confirmed it instead of inventing a staff id.
	foreach ($targets as $target) {
		q(
			'UPDATE Order_Tracking_Item SET Item_status = ?, Updated_at = NOW()
			 WHERE Item_Tracking_ID = ?',
			[TRACK_ITEM_COLLECTED, (int) $target['Item_Tracking_ID']]
		);

		q(
			'INSERT INTO Order_Status_Log (Payment_ID, Restaurant_ID, Order_status, Log_Level, Changed_By, Note)
			 VALUES (?, ?, ?, ?, NULL, ?)',
			[
				$paymentId,
				(int) $target['Restaurant_ID'],
				TRACK_ITEM_COLLECTED,
				'item',
				'Collected — confirmed by customer',
			]
		);
	}

	// ── Decide the parent ────────────────────────────────────────────────────
	// Re-read the children inside the transaction so the decision reflects the updates
	// just written, not the pre-update snapshot loaded earlier.
	$updatedChildren = q_all(
		'SELECT Item_status FROM Order_Tracking_Item WHERE Payment_ID = ?',
		[$paymentId]
	);
	$childStatuses = array_column($updatedChildren, 'Item_status');

	// The parent flips only when EVERY child is Collected. Written as a loop so an
	// empty child list can never read as "all collected".
	$allCollected = $childStatuses !== [];
	foreach ($childStatuses as $s) {
		if ($s !== TRACK_ITEM_COLLECTED) {
			$allCollected = false;
			break;
		}
	}

	$parentChanged = false;
	if ($allCollected && $currentStatus !== TRACK_STATUS_COLLECTED) {
		q(
			'UPDATE Order_Tracking SET Order_status = ?, Status_changed_at = NOW(), Updated_at = NOW()
			 WHERE Payment_ID = ?',
			[TRACK_STATUS_COLLECTED, $paymentId]
		);

		q(
			'INSERT INTO Order_Status_Log (Payment_ID, Order_status, Log_Level, Changed_By, Note)
			 VALUES (?, ?, ?, NULL, ?)',
			[$paymentId, TRACK_STATUS_COLLECTED, 'parent', 'Collected — confirmed by customer']
		);
		$parentChanged = true;
	}

	$db->commit();
} catch (Throwable $e) {
	$db->rollback();
	error_log('Tracking collect_order error: ' . $e->getMessage());
	json_out(false, null, 'We could not confirm your collection. Please try again.', 500);
}

// ── Response ─────────────────────────────────────────────────────────────────
$updated  = q_one('SELECT * FROM Order_Tracking WHERE Payment_ID = ?', [$paymentId]);
$remaining = q_all(
	'SELECT Restaurant_ID, Item_status FROM Order_Tracking_Item WHERE Payment_ID = ? AND Item_status != ?',
	[$paymentId, TRACK_ITEM_COLLECTED]
);
$fullyCollected = $updated['Order_status'] === TRACK_STATUS_COLLECTED;

json_out(true, [
	'payment_id'         => $paymentId,
	'order_type'         => 'Pickup',
	'order_status'       => $updated['Order_status'],
	'order_status_label' => track_status_label($updated['Order_status']),
	'parent_changed'     => $parentChanged,
	'fully_collected'    => $fullyCollected,
	'remaining_cafes'    => array_map(fn($r) => [
		'restaurant_id' => (int) $r['Restaurant_ID'],
		'item_status'   => $r['Item_status'],
		'status_label'  => track_status_label($r['Item_status']),
	], $remaining),
	'remaining_count'    => count($remaining),
	'updated_at'         => $updated['Updated_at'],
	'message'            => $fullyCollected
		? 'Thanks! Your order is marked as collected. Tap Complete Order to finish and claim your points.'
		: 'Part of your order is marked as collected. The rest is still being prepared.',
]);
