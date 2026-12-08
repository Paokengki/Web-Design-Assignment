<?php
/**
 * Tracking system configuration — constants and helpers for order tracking.
 *
 * Order status flow — DELIVERY (unchanged by v9):
 *   Pending → Accepted → Preparing → Ready for Pickup
 *           → Assigned → Out for Delivery → Delivered
 *           → Cancelled (terminal)
 *
 * Order status flow — PICKUP (new in v9):
 *   Pending → Accepted → Preparing → Ready for Collection → Collected
 *           → Cancelled (terminal)
 *
 * The two flows share the first three states and then DIVERGE. They are never
 * interchangeable — see TRACK_STATUS_READY vs TRACK_STATUS_READY_COLLECTION below.
 *
 * Payment_status (existing, NOT modified) vs Order_status (new, separate):
 *   Payment.Payment_status tracks the Stripe payment: PENDING / SUCCEEDED / FAILED / REFUNDED
 *   Order_Tracking.Order_status tracks fulfillment: Pending → ... → Delivered / Collected
 *
 * Only orders with Payment_status = 'SUCCEEDED' get a tracking row.
 */

// Order status constants
const TRACK_STATUS_PENDING         = 'Pending';
const TRACK_STATUS_ACCEPTED        = 'Accepted';
const TRACK_STATUS_PREPARING       = 'Preparing';
const TRACK_STATUS_READY           = 'Ready for Pickup';
const TRACK_STATUS_ASSIGNED        = 'Assigned';
const TRACK_STATUS_OUT_FOR_DELIVERY = 'Out for Delivery';
const TRACK_STATUS_DELIVERED       = 'Delivered';
const TRACK_STATUS_CANCELLED       = 'Cancelled';

// ----------------------------------------------------------------------------
// PICKUP-ONLY STATUSES (v9)
//
// TRACK_STATUS_READY_COLLECTION is DELIBERATELY a different string from
// TRACK_STATUS_READY. The two look similar and mean different things:
//
//   'Ready for Pickup'     — the kitchen is done and a courier may now be assigned.
//                            A DELIVERY state. It is the input to track_pick_driver().
//   'Ready for Collection' — the kitchen is done and the CUSTOMER walks to the
//                            counter to take the food. A PICKUP state. No courier
//                            exists, is ever chosen, or is ever notified. Collection
//                            is self-service: the customer confirms it themselves, so
//                            there is no collection code and no staff gate.
//
// Treating them as one value would let a pickup order be handed to a courier, and
// would let a delivery order be "collected" at the counter. Both are wrong, and
// both would be silent — hence two constants and two separate flows.
//
// 'Collected' is the pickup terminal state; it maps conceptually to 'Delivered'.
// ----------------------------------------------------------------------------
const TRACK_STATUS_READY_COLLECTION = 'Ready for Collection';
const TRACK_STATUS_COLLECTED        = 'Collected';

// All statuses in flow order (for timeline display) — DELIVERY.
// Deliberately unchanged by v9: track_demo_tick() walks this array to find the
// "next" delivery status, so adding a pickup status here would make delivery orders
// advance into a pickup state.
const TRACK_STATUS_FLOW = [
	TRACK_STATUS_PENDING,
	TRACK_STATUS_ACCEPTED,
	TRACK_STATUS_PREPARING,
	TRACK_STATUS_READY,
	TRACK_STATUS_ASSIGNED,
	TRACK_STATUS_OUT_FOR_DELIVERY,
	TRACK_STATUS_DELIVERED,
];

// PICKUP flow order (for the pickup timeline). Note it ENDS at 'Ready for Collection':
// 'Collected' is not reachable by the demo timer or by any automatic advance. It is
// written only by the collection endpoints, after a code (or a manual verification)
// has been checked. Keeping it off the end of this array is what makes that true by
// construction rather than by a status check someone might later delete.
const TRACK_FLOW_PICKUP = [
	TRACK_STATUS_PENDING,
	TRACK_STATUS_ACCEPTED,
	TRACK_STATUS_PREPARING,
	TRACK_STATUS_READY_COLLECTION,
];

// Statuses that are terminal (no further updates)
const TRACK_STATUS_TERMINAL = [TRACK_STATUS_DELIVERED, TRACK_STATUS_CANCELLED];

// Pickup terminal statuses. 'Collected' is terminal in exactly the same sense as
// 'Delivered': nothing may advance it, and the demo engine must stop touching it.
const TRACK_TERMINAL_PICKUP = [TRACK_STATUS_COLLECTED, TRACK_STATUS_CANCELLED];

// Every terminal status across both flows. Use this (not TRACK_STATUS_TERMINAL) in
// any query that answers "is this order finished?" — otherwise Collected orders look
// unfinished and the demo engine re-processes them forever.
const TRACK_TERMINAL_ALL = [
	TRACK_STATUS_DELIVERED,
	TRACK_STATUS_CANCELLED,
	TRACK_STATUS_COLLECTED,
];

// AJAX polling interval (milliseconds)
const TRACK_POLL_INTERVAL_CUSTOMER = 5000;  // 5 seconds for customer map
const TRACK_POLL_INTERVAL_KITCHEN  = 4000;  // 4 seconds for kitchen queue
const TRACK_POLL_INTERVAL_COURIER  = 3000;  // 3 seconds for courier GPS
const TRACK_POLL_INTERVAL_MANAGER  = 5000;  // 5 seconds for manager dashboard

// Courier GPS update interval (milliseconds)
const TRACK_GPS_UPDATE_INTERVAL = 4000;     // 4 seconds

// Default estimated preparation time (minutes)
const TRACK_DEFAULT_PREP_MINUTES = 15;
const TRACK_DEFAULT_DELIVERY_MINUTES = 20;

// Map default center (Subang Jaya, Malaysia)
const TRACK_MAP_DEFAULT_LAT = 3.0733;
const TRACK_MAP_DEFAULT_LNG = 101.5830;
const TRACK_MAP_DEFAULT_ZOOM = 14;

/**
 * The status an order must reach before the customer may tap "Complete Order" — and
 * therefore the status at which its loyalty points are credited (app/loyalty.php keys
 * off Payment.Completed_at).
 *
 *   Delivery → 'Delivered'
 *   Pickup   → 'Collected'   (a pickup order is never 'Delivered': there is no courier)
 *
 * Kept in one place so the read-only page API (order_status.php) and the authoritative
 * write endpoint (order_actions.php) cannot drift apart. Callers MUST pass the order
 * type read from Payment.Order_type server-side — never a value supplied by the client.
 */
function track_completion_status(string $orderType): string
{
	return $orderType === 'Pickup' ? TRACK_STATUS_COLLECTED : TRACK_STATUS_DELIVERED;
}

/**
 * Normalise a raw Payment.Order_type to exactly 'Delivery' or 'Pickup'.
 *
 * Mirrors the normalisation already used by track_demo_tick(): NULL, empty, or any
 * unknown value reads as 'Delivery'. That keeps the default unchanged for every row
 * written before the column existed.
 */
function track_order_type(?string $raw): string
{
	return $raw === 'Pickup' ? 'Pickup' : 'Delivery';
}

/**
 * Human-readable label for each status.
 */
function track_status_label(string $status): string
{
	$labels = [
		TRACK_STATUS_PENDING          => 'Order Placed',
		TRACK_STATUS_ACCEPTED         => 'Order Accepted',
		TRACK_STATUS_PREPARING        => 'Preparing Your Food',
		TRACK_STATUS_READY            => 'Ready for Pickup',
		TRACK_STATUS_ASSIGNED         => 'Courier Assigned',
		TRACK_STATUS_OUT_FOR_DELIVERY => 'Out for Delivery',
		TRACK_STATUS_DELIVERED        => 'Delivered',
		TRACK_STATUS_CANCELLED        => 'Cancelled',
		// Pickup-only. The wording is deliberately customer-facing: "ready to
		// collect" tells the customer to come to the counter, which "ready for
		// pickup" does not (that one is internal kitchen-speak).
		TRACK_STATUS_READY_COLLECTION => 'Ready to Collect',
		TRACK_STATUS_COLLECTED        => 'Collected',
	];
	return $labels[$status] ?? $status;
}

/**
 * CSS class for status pill colors.
 */
function track_status_class(string $status): string
{
	$classes = [
		TRACK_STATUS_PENDING          => 'track-pending',
		TRACK_STATUS_ACCEPTED         => 'track-accepted',
		TRACK_STATUS_PREPARING        => 'track-preparing',
		TRACK_STATUS_READY            => 'track-ready',
		TRACK_STATUS_ASSIGNED         => 'track-assigned',
		TRACK_STATUS_OUT_FOR_DELIVERY => 'track-delivery',
		TRACK_STATUS_DELIVERED        => 'track-delivered',
		TRACK_STATUS_CANCELLED        => 'track-cancelled',
		// Pickup-only. Reuse the existing ready/delivered colour classes so Phase 1
		// needs no CSS change: 'Ready to Collect' borrows the "ready" green and
		// 'Collected' borrows the "delivered" completion treatment.
		TRACK_STATUS_READY_COLLECTION => 'track-ready',
		TRACK_STATUS_COLLECTED        => 'track-delivered',
	];
	return $classes[$status] ?? 'track-pending';
}

/**
 * Icon (emoji) for each status — used in timeline.
 */
function track_status_icon(string $status): string
{
	$icons = [
		TRACK_STATUS_PENDING          => 'receipt',
		TRACK_STATUS_ACCEPTED         => 'check-circle',
		TRACK_STATUS_PREPARING        => 'chef-hat',
		TRACK_STATUS_READY            => 'bag',
		TRACK_STATUS_ASSIGNED         => 'user',
		TRACK_STATUS_OUT_FOR_DELIVERY => 'bike',
		TRACK_STATUS_DELIVERED        => 'home',
		TRACK_STATUS_CANCELLED        => 'x-circle',
		// Pickup-only. 'shop' for the counter, 'check-circle' for a completed handover.
		TRACK_STATUS_READY_COLLECTION => 'shop',
		TRACK_STATUS_COLLECTED        => 'check-circle',
	];
	return $icons[$status] ?? 'circle';
}

/**
 * Generate a 6-character tracking PIN (alphanumeric, easy to share).
 */
function track_generate_pin(): string
{
	$chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	$pin = '';
	for ($i = 0; $i < 6; $i++) {
		$pin .= $chars[random_int(0, strlen($chars) - 1)];
	}
	return $pin;
}

/**
 * Get the next valid statuses from the current status — DELIVERY transitions.
 * Used to validate transitions and show available actions in UI.
 *
 * Unchanged by v9. Pickup transitions live in track_pickup_next_statuses() so that
 * this function's behaviour for delivery orders cannot shift by accident.
 */
function track_next_statuses(string $current): array
{
	$transitions = [
		TRACK_STATUS_PENDING          => [TRACK_STATUS_ACCEPTED, TRACK_STATUS_CANCELLED],
		TRACK_STATUS_ACCEPTED         => [TRACK_STATUS_PREPARING, TRACK_STATUS_CANCELLED],
		TRACK_STATUS_PREPARING        => [TRACK_STATUS_READY],
		TRACK_STATUS_READY            => [TRACK_STATUS_ASSIGNED, TRACK_STATUS_CANCELLED],
		TRACK_STATUS_ASSIGNED         => [TRACK_STATUS_OUT_FOR_DELIVERY, TRACK_STATUS_CANCELLED],
		TRACK_STATUS_OUT_FOR_DELIVERY => [TRACK_STATUS_DELIVERED],
		TRACK_STATUS_DELIVERED        => [],
		TRACK_STATUS_CANCELLED        => [],
	];
	return $transitions[$current] ?? [];
}

/**
 * Get the next valid statuses for a PICKUP order (v9).
 *
 *   Pending → Accepted → Preparing → Ready for Collection → Collected
 *           → Cancelled (from the three pre-collection states)
 *
 * Two deliberate differences from the delivery table:
 *
 *  1. 'Collected' is RETURNED as a legal next status so the collection endpoint can
 *     validate against it — but it is reached only by that endpoint, never by the
 *     demo timer. The demo timer walks TRACK_FLOW_PICKUP, which ends one step earlier.
 *  2. There is no 'Assigned'/'Out for Delivery' entry anywhere. A pickup order has no
 *     courier, so no transition may produce one.
 *
 * @param string $current  Current parent Order_status
 * @return array           Array of valid next statuses
 */
function track_pickup_next_statuses(string $current): array
{
	$transitions = [
		TRACK_STATUS_PENDING          => [TRACK_STATUS_ACCEPTED, TRACK_STATUS_CANCELLED],
		TRACK_STATUS_ACCEPTED         => [TRACK_STATUS_PREPARING, TRACK_STATUS_CANCELLED],
		TRACK_STATUS_PREPARING        => [TRACK_STATUS_READY_COLLECTION],
		TRACK_STATUS_READY_COLLECTION => [TRACK_STATUS_COLLECTED, TRACK_STATUS_CANCELLED],
		TRACK_STATUS_COLLECTED        => [],
		TRACK_STATUS_CANCELLED        => [],
	];
	return $transitions[$current] ?? [];
}

// ============================================================================
// CHILD (Order_Tracking_Item) STATUS CONSTANTS AND LOGIC
//
// Order_Tracking_Item.Item_status ENUM values (per migration_v4_tracking.sql):
//   'Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Completed'
//
// Kitchen Staff advance child rows through these statuses.
// The parent Order_Tracking.Order_status is DERIVED from the aggregate of all
// child statuses — kitchen staff never set the parent status directly.
// ============================================================================

// Child status constants (Item_status column values)
const TRACK_ITEM_PENDING    = 'Pending';
const TRACK_ITEM_ACCEPTED   = 'Accepted';
const TRACK_ITEM_PREPARING  = 'Preparing';
const TRACK_ITEM_READY      = 'Ready for Pickup';
const TRACK_ITEM_COMPLETED  = 'Completed';

// Pickup child statuses (v9). Same reasoning as the parent: 'Ready for Collection'
// is not 'Ready for Pickup', because the kitchen's next action differs (hand it to a
// courier vs hand it to the customer).
const TRACK_ITEM_READY_COLLECTION = 'Ready for Collection';
const TRACK_ITEM_COLLECTED        = 'Collected';

// Child statuses in flow order
const TRACK_ITEM_FLOW = [
	TRACK_ITEM_PENDING,
	TRACK_ITEM_ACCEPTED,
	TRACK_ITEM_PREPARING,
	TRACK_ITEM_READY,
	TRACK_ITEM_COMPLETED,
];

// Pickup child flow. Ends at 'Ready for Collection' for the same reason the parent
// flow does: 'Collected' is written only by the collection endpoints.
const TRACK_ITEM_FLOW_PICKUP = [
	TRACK_ITEM_PENDING,
	TRACK_ITEM_ACCEPTED,
	TRACK_ITEM_PREPARING,
	TRACK_ITEM_READY_COLLECTION,
];

/**
 * Get the next valid child statuses from the current child status.
 * Used to validate per-restaurant child transitions.
 *
 * Flow: Pending → Accepted → Preparing → Ready for Pickup → Completed
 *
 * @param string $current  Current Item_status value
 * @return array           Array of valid next statuses
 */
function track_item_next_statuses(string $current): array
{
	$transitions = [
		TRACK_ITEM_PENDING   => [TRACK_ITEM_ACCEPTED],
		TRACK_ITEM_ACCEPTED  => [TRACK_ITEM_PREPARING],
		TRACK_ITEM_PREPARING => [TRACK_ITEM_READY],
		TRACK_ITEM_READY     => [TRACK_ITEM_COMPLETED],
		TRACK_ITEM_COMPLETED => [],
	];
	return $transitions[$current] ?? [];
}

/**
 * Get the next valid PICKUP child statuses (v9).
 *   Pending → Accepted → Preparing → Ready for Collection → Collected
 */
function track_item_pickup_next_statuses(string $current): array
{
	$transitions = [
		TRACK_ITEM_PENDING          => [TRACK_ITEM_ACCEPTED],
		TRACK_ITEM_ACCEPTED         => [TRACK_ITEM_PREPARING],
		TRACK_ITEM_PREPARING        => [TRACK_ITEM_READY_COLLECTION],
		TRACK_ITEM_READY_COLLECTION => [TRACK_ITEM_COLLECTED],
		TRACK_ITEM_COLLECTED        => [],
	];
	return $transitions[$current] ?? [];
}

/**
 * Derive the parent Order_Tracking.Order_status from the aggregate of all
 * child Order_Tracking_Item.Item_status values.
 *
 * Derivation rules (evaluated in priority order):
 *   1. If ALL children are 'Completed'           → parent stays at current status (Completed is set after delivery)
 *   2. If ALL children are 'Ready for Pickup'     → parent becomes 'Ready for Pickup'
 *   3. If ANY child is 'Preparing'                → parent becomes 'Preparing'
 *   4. If ALL children are 'Accepted'             → parent becomes 'Accepted'
 *   5. If ANY child is 'Pending'                  → parent stays/becomes 'Pending'
 *
 * Special handling:
 *   - If the parent is already in a delivery-phase status (Assigned, Out for Delivery,
 *     Delivered, Cancelled), the children should NOT override it. Those statuses are
 *     controlled by Manager/Courier, not by kitchen derivation.
 *   - 'Completed' child status is set by the system when the parent transitions to
 *     'Delivered'. It is a terminal child state and does not drive derivation.
 *
 * PICKUP (v9):
 *   - $orderType defaults to 'Delivery', so every EXISTING call site behaves exactly
 *     as before without being touched. That is the whole point of the default: a
 *     delivery order cannot reach 'Ready for Collection' even by accident.
 *   - For pickup, all-ready children derive to 'Ready for Collection' (not 'Ready for
 *     Pickup'), and 'Collected'/'Ready for Collection' are treated as terminal-ish
 *     child states the same way 'Completed' is.
 *
 * @param array  $childStatuses  Array of Item_status strings from all child rows
 * @param string $currentParent  Current parent Order_status
 * @param string $orderType      'Delivery' (default) or 'Pickup'
 * @return string                The derived parent Order_status (or current if no change needed)
 */
function track_derive_parent_status(array $childStatuses, string $currentParent, string $orderType = 'Delivery'): string
{
	// Statuses the kitchen must never pull BACKWARDS. This is checked against the
	// parent's CURRENT status, so it means "if the parent is already here, leave it
	// alone" — it does not prevent derivation INTO these states.
	$parentProtected = [
		TRACK_STATUS_ASSIGNED,
		TRACK_STATUS_OUT_FOR_DELIVERY,
		TRACK_STATUS_DELIVERED,
		TRACK_STATUS_CANCELLED,
		TRACK_STATUS_COLLECTED,          // pickup terminal: nothing may undo a handover
		TRACK_STATUS_READY_COLLECTION,   // pickup: a live code exists; kitchen changes must not un-ready it
	];
	if (in_array($currentParent, $parentProtected, true)) {
		return $currentParent;
	}

	// If there are no children (shouldn't happen, but defensive), keep current.
	if (empty($childStatuses)) {
		return $currentParent;
	}

	// The statuses meaning "the kitchen is finished with this café's food", and the
	// parent status they derive to. Delivery and pickup differ in both columns.
	$readyItem   = $orderType === 'Pickup' ? TRACK_ITEM_READY_COLLECTION : TRACK_ITEM_READY;
	$readyParent = $orderType === 'Pickup' ? TRACK_STATUS_READY_COLLECTION : TRACK_STATUS_READY;

	// Terminal child states collapse to "ready" for derivation purposes: a café whose
	// food was handed over should not drag the parent backwards.
	$terminalItems = [TRACK_ITEM_COMPLETED, TRACK_ITEM_COLLECTED];

	$effective = [];
	foreach ($childStatuses as $s) {
		$effective[] = in_array($s, $terminalItems, true) ? $readyItem : $s;
	}

	$allReady     = !in_array(TRACK_ITEM_PENDING, $effective, true)
		&& !in_array(TRACK_ITEM_ACCEPTED, $effective, true)
		&& !in_array(TRACK_ITEM_PREPARING, $effective, true);
	$anyPreparing = in_array(TRACK_ITEM_PREPARING, $effective, true);
	$allAccepted  = !in_array(TRACK_ITEM_PENDING, $effective, true)
		&& !in_array(TRACK_ITEM_PREPARING, $effective, true)
		&& !in_array($readyItem, $effective, true);
	$anyPending   = in_array(TRACK_ITEM_PENDING, $effective, true);

	if ($allReady) {
		return $readyParent;
	}
	if ($anyPreparing) {
		return TRACK_STATUS_PREPARING;
	}
	if ($allAccepted) {
		return TRACK_STATUS_ACCEPTED;
	}
	if ($anyPending) {
		return TRACK_STATUS_PENDING;
	}

	// Fallback: keep current status.
	return $currentParent;
}

/**
 * Check whether a parent status transition is valid considering the child states.
 *
 * This is used when Manager wants to assign a courier (→ Assigned).
 * The parent must be 'Ready for Pickup' (all children ready) before assignment.
 *
 * @param string $newParentStatus  The requested new parent status
 * @param array  $childStatuses    Array of Item_status strings from all child rows
 * @return bool                     True if the transition is allowed
 */
function track_can_advance_parent(string $newParentStatus, array $childStatuses): bool
{
	// Manager can only assign courier when ALL children are Ready for Pickup (or Completed).
	if ($newParentStatus === TRACK_STATUS_ASSIGNED) {
		foreach ($childStatuses as $s) {
			if ($s !== TRACK_ITEM_READY && $s !== TRACK_ITEM_COMPLETED) {
				return false;
			}
		}
		return true;
	}

	// Cancel is always allowed (checked separately for authorization).
	if ($newParentStatus === TRACK_STATUS_CANCELLED) {
		return true;
	}

	// Other parent transitions (Out for Delivery, Delivered) are courier-driven
	// and checked against the parent's current status, not child states.
	return true;
}

// ============================================================================
// DEMO MODE — orders move through the lifecycle on a timer (tracking/demo.php).
// While on, the kitchen / manager / courier pages only watch; set to false to
// go back to moving orders by hand on those pages.
// ============================================================================
const DEMO_MODE = true;

// Seconds an order stays in each status before the demo moves it on.
// Pending = the "Accept Order" window, when the customer can still cancel.
//
// ---------------------------------------------------------------------------
// READ THIS BEFORE EDITING — the null trap
//
// track_demo_tick() does:  $wait = DEMO_STATUS_SECONDS[$status] ?? null;
//                           if ($wait === null || ...) break;
//
// So a status with NO key here does not crash — it silently FREEZES. The order sits
// in that status forever, and because track_demo_tick() returns early for terminal
// statuses the freeze is invisible in the logs. That is why every status an order
// can legitimately rest in is listed below, including the pickup ones.
//
// 'Cancelled', 'Delivered' and 'Collected' are terminal and intentionally absent:
// nothing ever waits in them, because track_demo_tick() returns before this lookup.
// ---------------------------------------------------------------------------
const DEMO_STATUS_SECONDS = [
	TRACK_STATUS_PENDING          => 10,
	TRACK_STATUS_ACCEPTED         => 5,
	TRACK_STATUS_PREPARING        => 5,
	TRACK_STATUS_READY            => 5,
	TRACK_STATUS_ASSIGNED         => 5,
	TRACK_STATUS_OUT_FOR_DELIVERY => 5,

	// PICKUP-ONLY key. It is a PARKING state: the demo timer must never walk out of
	// it, because 'Collected' is only reachable by a verified collection. The entry
	// exists purely so that track_demo_info() can report a sensible "waiting" display
	// and so the status is not mistaken for a missing configuration. It deliberately
	// has NO effect on advancing, because TRACK_FLOW_PICKUP ends at this status —
	// array_search() returns the last index and there is no $next.
	//
	// Value is 0 rather than null: null would read as "not configured" everywhere,
	// and 0 reads unambiguously as "not a timed transition".
	TRACK_STATUS_READY_COLLECTION => 0,
];

// Statuses in which a driver is busy (not free for a new order).
const TRACK_DRIVER_BUSY_STATUSES = [TRACK_STATUS_ASSIGNED, TRACK_STATUS_OUT_FOR_DELIVERY];
