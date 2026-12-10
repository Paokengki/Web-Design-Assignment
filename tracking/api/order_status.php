<?php
/**
 * GET order tracking data for customers.
 *
 * POST action = get → returns tracking info for a Payment_ID.
 *   Required: payment_id
 *   Auth: customer must own the order (User_ID match).
 *
 * Returns: tracking row, status history, latest courier position, restaurant info,
 *          order items (filtered to this customer's full order).
 *
 * It first applies the 5-minute acceptance rule (tracking/lifecycle.php), which may cancel and
 * refund the order; otherwise it only reads.
 */
require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../lifecycle.php';
require_once __DIR__ . '/../../app/loyalty.php';

$action = api_start();
$user = require_customer();

if ($action !== 'get') json_out(false, null, 'Unknown action.', 400);

$paymentId = (int) input('payment_id', '0');
if ($paymentId <= 0) json_out(false, null, 'payment_id is required.', 422);

// Verify the order belongs to this customer — security check.
if (!q_one('SELECT 1 FROM Payment WHERE Payment_ID = ? AND User_ID = ?', [$paymentId, (int) $user['User_ID']])) {
	json_out(false, null, 'Order not found.', 404);
}

// No café accepted within 5 minutes? Cancel + refund now (read the payment afterwards, so the refund shows).
track_expire_unaccepted($paymentId);

$payment = q_one(
	'SELECT Payment_ID, User_ID, Restaurant_ID, Order_type, Payment_status, Payment_amount,
	        Subtotal_amount, SST_amount, Discount_amount, Created_at, Paid_at,
	        Provider, Payment_type, Points_rule, Completed_at, Refund_amount, Refunded_at
	 FROM Payment WHERE Payment_ID = ? AND User_ID = ?',
	[$paymentId, (int) $user['User_ID']]
);

if (!$payment) json_out(false, null, 'Order not found.', 404);

// Get the tracking row.
$tracking = q_one('SELECT * FROM Order_Tracking WHERE Payment_ID = ?', [$paymentId]);

if (!$tracking) {
	// Tracking row doesn't exist yet — return minimal data.
	json_out(true, [
		'payment_id'   => $paymentId,
		'has_tracking' => false,
		'payment_status' => $payment['Payment_status'],
		'message'      => 'Tracking is not available for this order yet.',
	]);
}

// Get restaurant info with coordinates.
// Multi-café orders: the first café prepares the hand-over and its driver delivers.
$restaurant = null;
$cafeId = chat_order_cafe($paymentId);
if ($cafeId) {
	$restaurant = q_one(
		'SELECT Restaurant_ID, Name, Address, Latitude, Longitude FROM Restaurant WHERE Restaurant_ID = ?',
		[$cafeId]
	);
}

// Get order items (full order for customer view).
$items = q_all(
	'SELECT Item_name, Item_type, Unit_amount, Quantity, Line_total, Sugar_level, Ice_level, Remark
	 FROM Payment_Item WHERE Payment_ID = ? ORDER BY Payment_Item_ID',
	[$paymentId]
);

// Get status history for timeline.
$statusLog = q_all(
	'SELECT Order_status, Note, Created_at FROM Order_Status_Log WHERE Payment_ID = ? ORDER BY Created_at',
	[$paymentId]
);

// Get latest courier position.
$courier = null;
$courierPosition = null;
if ($tracking['Courier_ID']) {
	$courier = q_one(
		'SELECT Staff_ID, Name, Phone, Plate_number FROM Staff WHERE Staff_ID = ?',
		[(int) $tracking['Courier_ID']]
	);
	$courierPosition = q_one(
		'SELECT Latitude, Longitude, Accuracy, Created_at FROM Delivery_Location
		 WHERE Payment_ID = ? ORDER BY Created_at DESC LIMIT 1',
		[$paymentId]
	);
}

// Calculate estimated arrival.
//
// The countdown is driven by STATUS, not by order type. A pickup order still spends real
// time in the kitchen, so Pending / Accepted / Preparing must show the preparation
// countdown exactly like a delivery order does. What must never happen is a countdown
// surviving past the point where there is no more waiting to do.
//
// So the rule is: hide it once the order has nothing left to count down to.
//
//   TRACK_TERMINAL_ALL         — Delivered, Collected, Cancelled. Note this is NOT
//                               TRACK_STATUS_TERMINAL, which omits 'Collected' and is why
//                               a collected order once kept counting down.
//   TRACK_STATUS_READY_COLLECTION — the kitchen is done and the customer is walking to the
//                               counter. There is no delivery leg in flight, so a
//                               "min remaining" figure would be describing a journey that
//                               does not exist. This hides the countdown for pickup only,
//                               because it is a pickup-only status — delivery orders can
//                               never hold it.
//   Completed_at               — the customer has closed the order (points claimed), so it
//                               is finished whatever its last status string says.
//
// Deliberately NOT tested: Order_type. Gating on type is what wrongly suppressed the
// preparation countdown for active pickup orders.
$estimated = null;
$hasNothingToAwait = in_array($tracking['Order_status'], TRACK_TERMINAL_ALL, true)
	|| $tracking['Order_status'] === TRACK_STATUS_READY_COLLECTION
	|| $payment['Completed_at'] !== null;
if ($tracking['Estimated_minutes'] && !$hasNothingToAwait) {
	$elapsed = (time() - strtotime($tracking['Created_at'])) / 60;
	$remaining = max(0, (int) $tracking['Estimated_minutes'] - (int) $elapsed);
	$estimated = $remaining;
}

// Fallback: if Dest_Latitude/Dest_Longitude are NULL in Order_Tracking (e.g. older orders
// created before geocoding was available), try to read coordinates from the linked User_Address.
// This is a read-only fallback — it does NOT modify Order_Tracking.
$destLat = $tracking['Dest_Latitude'] !== null ? (float) $tracking['Dest_Latitude'] : null;
$destLng = $tracking['Dest_Longitude'] !== null ? (float) $tracking['Dest_Longitude'] : null;
$destSource = 'tracking'; // source label: 'tracking' | 'address_fallback'

if ($destLat === null && $destLng === null && $tracking['Delivery_Address_ID']) {
	$addrCoords = q_one(
		'SELECT Latitude, Longitude FROM User_Address WHERE Address_ID = ?',
		[(int) $tracking['Delivery_Address_ID']]
	);
	if ($addrCoords) {
		if ($addrCoords['Latitude'] !== null) $destLat = (float) $addrCoords['Latitude'];
		if ($addrCoords['Longitude'] !== null) $destLng = (float) $addrCoords['Longitude'];
		$destSource = 'address_fallback';
	}
}

// Build the response.
json_out(true, [
	'has_tracking'     => true,
	'payment_id'       => $paymentId,
	'payment_status'   => $payment['Payment_status'],
	'order_status'     => $tracking['Order_status'],
	// Which timeline the customer sees, normalised through track_order_type().
	// NULL/unknown reads as Delivery. The frontend must never guess this.
	'order_type'       => track_order_type($payment['Order_type'] ?? null),
	'order_status_label' => track_status_label($tracking['Order_status']),
	'order_status_class' => track_status_class($tracking['Order_status']),
	'tracking_pin'     => $tracking['Tracking_PIN'],
	'estimated_minutes' => $estimated,
	'created_at'       => $tracking['Created_at'],
	'updated_at'       => $tracking['Updated_at'],

	'restaurant' => $restaurant ? [
		'id'        => (int) $restaurant['Restaurant_ID'],
		'name'      => $restaurant['Name'],
		'address'   => $restaurant['Address'],
		'latitude'  => $restaurant['Latitude'] !== null ? (float) $restaurant['Latitude'] : null,
		'longitude' => $restaurant['Longitude'] !== null ? (float) $restaurant['Longitude'] : null,
	] : null,

	'destination' => [
		'latitude'  => $destLat,
		'longitude' => $destLng,
		'source'    => $destSource,
	],

	'courier' => $courier ? [
		'name'         => $courier['Name'],
		'phone'        => $courier['Phone'],
		'plate_number' => $courier['Plate_number'],
		'latitude'     => $courierPosition ? (float) $courierPosition['Latitude'] : ($tracking['Courier_Latitude'] !== null ? (float) $tracking['Courier_Latitude'] : null),
		'longitude'    => $courierPosition ? (float) $courierPosition['Longitude'] : ($tracking['Courier_Longitude'] !== null ? (float) $tracking['Courier_Longitude'] : null),
		'last_update'  => $courierPosition ? $courierPosition['Created_at'] : $tracking['Updated_at'],
	] : null,

	'items' => array_map(fn($it) => [
		'name'       => $it['Item_name'],
		'type'       => $it['Item_type'],
		'unit_price' => (float) $it['Unit_amount'],
		'quantity'   => (int) $it['Quantity'],
		'line_total' => (float) $it['Line_total'],
		'sugar'      => $it['Sugar_level'],
		'ice'        => $it['Ice_level'],
		'remark'     => $it['Remark'],
	], $items),

	'timeline' => array_map(fn($log) => [
		'status'  => $log['Order_status'],
		'label'   => track_status_label($log['Order_status']),
		'icon'    => track_status_icon($log['Order_status']),
		'note'    => $log['Note'],
		'time'    => $log['Created_at'],
	], $statusLog),

	'amount' => (float) $payment['Payment_amount'],
	'subtotal' => (float) $payment['Subtotal_amount'],
	'sst'    => (float) $payment['SST_amount'],
	'discount' => (float) $payment['Discount_amount'],
	'paid_at' => $payment['Paid_at'],
	'provider' => $payment['Provider'],

	// acceptance countdown (null once every café accepted), Cancel / Collect / Complete buttons, points
	'accept'       => track_accept_info($tracking),
	'can_cancel'   => $tracking['Order_status'] === TRACK_STATUS_PENDING && $payment['Payment_status'] === 'SUCCEEDED',
	// Self-service pickup collection: shown only to the customer who owns a paid Pickup
	// order that is sitting at 'Ready for Collection'. This drives button visibility only —
	// tracking/api/collect_order.php re-checks every one of these conditions inside a
	// transaction before it writes anything, and the ownership check there is what actually
	// protects the order.
	'can_collect'  => track_order_type($payment['Order_type'] ?? null) === 'Pickup'
		&& $tracking['Order_status'] === TRACK_STATUS_READY_COLLECTION
		&& $payment['Payment_status'] === 'SUCCEEDED'
		&& $payment['Completed_at'] === null,
	'can_complete' => $tracking['Order_status'] === track_completion_status(track_order_type($payment['Order_type'] ?? null)) && $payment['Completed_at'] === null && $payment['Payment_status'] === 'SUCCEEDED',
	'completed'    => $payment['Completed_at'] !== null,
	'completed_at' => $payment['Completed_at'],
	'points'       => $payment['Payment_status'] === 'SUCCEEDED' ? points_for_amount((float) $payment['Payment_amount']) : 0,
	'points_rule'  => $payment['Points_rule'],
	'refund'       => $payment['Refunded_at'] ? ['amount' => (float) $payment['Refund_amount'], 'at' => $payment['Refunded_at']] : null,
]);
