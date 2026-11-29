<?php
/**
 * Demo order lifecycle + driver pools.
 *
 * Every time a tracking page asks for an order's status, track_demo_tick() checks how long the
 * order has been in its current status and moves it on (10 s Pending → 5 s each after that):
 *
 *   Pending ─10s→ Accepted ─5s→ Preparing ─5s→ Ready for Pickup ─5s→ Assigned ─5s→ Out for Delivery ─5s→ Delivered
 *
 * Timing is server-side (Order_Tracking.Status_changed_at), so it stays correct even if the
 * page is closed and reopened: several steps are caught up at once, each stamped at the time
 * it "really" happened.
 *
 * Driver pools: every café has its own couriers (Staff.Role = 'Courier', Assigned_Restaurant_ID).
 * At "Assigned" a free courier of the order's café is picked; they are busy while the order is
 * Assigned / Out for Delivery and free again once it is Delivered or Cancelled.
 *
 * Auto-messages (app/services/chat.php): restaurant at Accepted, driver at Assigned and Delivered.
 */
require_once __DIR__ . '/../app/bootstrap.php';
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/../app/services/chat.php';
require_once __DIR__ . '/../app/services/geocode.php';

/** The café whose kitchen and driver pool handle an order (multi-café: the first café). */
function track_order_cafe(int $paymentId): ?array
{
	$id = chat_order_cafe($paymentId);
	return $id ? q_one('SELECT Restaurant_ID, Name, Latitude, Longitude FROM Restaurant WHERE Restaurant_ID = ?', [$id]) : null;
}

/**
 * Make sure the order has a delivery point on the map:
 * the address's coordinates → otherwise look the address up once (OpenStreetMap)
 * → otherwise a point about 1.5 km from the café, so the demo always has a route.
 */
function track_demo_destination(array $t): array
{
	if ($t['Dest_Latitude'] !== null && $t['Dest_Longitude'] !== null) return [(float) $t['Dest_Latitude'], (float) $t['Dest_Longitude']];
	$lat = $lng = null;
	if ($t['Delivery_Address_ID']) {
		$a = q_one('SELECT * FROM User_Address WHERE Address_ID = ?', [(int) $t['Delivery_Address_ID']]);
		if ($a && $a['Latitude'] !== null) {
			[$lat, $lng] = [(float) $a['Latitude'], (float) $a['Longitude']];
		} elseif ($a) {
			$hit = geocode_address((string) $a['Line1'], (string) $a['City'], (string) $a['Postcode'], (string) $a['State']);
			// only trust a hit within ~25 km of the café (bad addresses can geocode to another state)
			$cafe = track_order_cafe((int) $t['Payment_ID']);
			if ($hit && (!$cafe || $cafe['Latitude'] === null || (abs($hit['lat'] - $cafe['Latitude']) < 0.25 && abs($hit['lng'] - $cafe['Longitude']) < 0.25))) {
				[$lat, $lng] = [$hit['lat'], $hit['lng']];
				q('UPDATE User_Address SET Latitude = ?, Longitude = ? WHERE Address_ID = ? AND Latitude IS NULL', [$lat, $lng, (int) $a['Address_ID']]);
			}
		}
	}
	if ($lat === null) {
		$cafe = track_order_cafe((int) $t['Payment_ID']);
		$base = ($cafe && $cafe['Latitude'] !== null) ? [(float) $cafe['Latitude'], (float) $cafe['Longitude']] : [TRACK_MAP_DEFAULT_LAT, TRACK_MAP_DEFAULT_LNG];
		$k = ((int) $t['Payment_ID'] % 8) * M_PI / 4; // spread demo destinations around the café
		[$lat, $lng] = [$base[0] + 0.011 * sin($k), $base[1] + 0.011 * cos($k)];
	}
	q('UPDATE Order_Tracking SET Dest_Latitude = ?, Dest_Longitude = ? WHERE Tracking_ID = ?', [round($lat, 7), round($lng, 7), (int) $t['Tracking_ID']]);
	return [$lat, $lng];
}

/**
 * Pick a free courier from the café's pool and lock them in.
 * Each candidate row is locked (FOR UPDATE) and re-checked, so two orders can never
 * grab the same driver at the same moment. Returns the Staff_ID or null if all are busy.
 */
function track_pick_driver(int $cafeId): ?int
{
	$busy = "'" . implode("','", TRACK_DRIVER_BUSY_STATUSES) . "'";
	$candidates = q_all("SELECT s.Staff_ID FROM Staff s
		WHERE s.Role = 'Courier' AND s.Status = 'Active' AND s.Assigned_Restaurant_ID = ?
		  AND NOT EXISTS (SELECT 1 FROM Order_Tracking t WHERE t.Courier_ID = s.Staff_ID AND t.Order_status IN ($busy))
		ORDER BY RAND() LIMIT 10", [$cafeId]);
	foreach ($candidates as $c) {
		$id = (int) $c['Staff_ID'];
		q('SELECT Staff_ID FROM Staff WHERE Staff_ID = ? FOR UPDATE', [$id]);
		$stillFree = !q_one("SELECT 1 FROM Order_Tracking WHERE Courier_ID = ? AND Order_status IN ($busy) LOCK IN SHARE MODE", [$id]);
		if ($stillFree) return $id;
	}
	return null;
}

/** Driver pool numbers for a café: total / busy / free. */
function track_driver_pool(int $cafeId): array
{
	$busy = "'" . implode("','", TRACK_DRIVER_BUSY_STATUSES) . "'";
	$r = q_one("SELECT COUNT(*) total,
			SUM(EXISTS (SELECT 1 FROM Order_Tracking t WHERE t.Courier_ID = s.Staff_ID AND t.Order_status IN ($busy))) busy
		FROM Staff s WHERE s.Role = 'Courier' AND s.Status = 'Active' AND s.Assigned_Restaurant_ID = ?", [$cafeId]);
	$total = (int) $r['total'];
	$busyN = (int) $r['busy'];
	return ['total' => $total, 'busy' => $busyN, 'free' => $total - $busyN];
}

/**
 * Move an order into a new status at time $at (unix seconds): parent row, café rows, log, extras.
 * Must run inside the caller's transaction.
 */
function track_apply_status(array $t, string $status, int $at, ?string $note = null, ?int $driverId = null): void
{
	$when = date('Y-m-d H:i:s', $at);
	$pid = (int) $t['Payment_ID'];

	if ($status === TRACK_STATUS_ASSIGNED) {
		q('UPDATE Order_Tracking SET Order_status = ?, Status_changed_at = ?, Courier_ID = ?, Assigned_By = NULL, Updated_at = NOW() WHERE Tracking_ID = ?',
			[$status, $when, $driverId, (int) $t['Tracking_ID']]);
	} else {
		q('UPDATE Order_Tracking SET Order_status = ?, Status_changed_at = ?, Updated_at = NOW() WHERE Tracking_ID = ?', [$status, $when, (int) $t['Tracking_ID']]);
	}

	// keep the per-café rows (kitchen view) in step with the overall status
	$item = [
		TRACK_STATUS_ACCEPTED => TRACK_ITEM_ACCEPTED,
		TRACK_STATUS_PREPARING => TRACK_ITEM_PREPARING,
		TRACK_STATUS_READY => TRACK_ITEM_READY,
		TRACK_STATUS_DELIVERED => TRACK_ITEM_COMPLETED,
		// Pickup-only mapping. Without this line a pickup order reaching
		// 'Ready for Collection' would leave its child rows at 'Preparing', and the
		// kitchen screen would show it as still cooking while the customer is being
		// told to come and collect it. Note there is deliberately no mapping to
		// 'Collected' — that is written by the collection endpoint, not by the timer.
		TRACK_STATUS_READY_COLLECTION => TRACK_ITEM_READY_COLLECTION,
	][$status] ?? null;
	if ($item) q('UPDATE Order_Tracking_Item SET Item_status = ?, Updated_at = ? WHERE Payment_ID = ?', [$item, $when, $pid]);

	q('INSERT INTO Order_Status_Log (Payment_ID, Order_status, Log_Level, Changed_By, Note, Created_at) VALUES (?, ?, ?, NULL, ?, ?)',
		[$pid, $status, 'parent', $note ?? 'Updated automatically (demo)', $when]);
}

/** Courier position during "Out for Delivery": a straight line café → customer by elapsed time. */
function track_demo_move_driver(array $t, array $cafe, array $dest, int $now): void
{
	$secs = DEMO_STATUS_SECONDS[TRACK_STATUS_OUT_FOR_DELIVERY];
	$p = max(0, min(1, ($now - strtotime($t['Status_changed_at'])) / $secs));
	$lat = round($cafe[0] + ($dest[0] - $cafe[0]) * $p, 7);
	$lng = round($cafe[1] + ($dest[1] - $cafe[1]) * $p, 7);
	if ((float) $t['Courier_Latitude'] === $lat && (float) $t['Courier_Longitude'] === $lng) return;
	q('UPDATE Order_Tracking SET Courier_Latitude = ?, Courier_Longitude = ? WHERE Tracking_ID = ?', [$lat, $lng, (int) $t['Tracking_ID']]);
	if ($t['Courier_ID']) q('INSERT INTO Delivery_Location (Payment_ID, Courier_ID, Latitude, Longitude, Accuracy) VALUES (?, ?, ?, ?, 5)', [(int) $t['Payment_ID'], (int) $t['Courier_ID'], $lat, $lng]);
}

/**
 * Advance one order on the demo timer (no-op when DEMO_MODE is off or the order is finished).
 * Safe to call from many pages at once: the order row is locked while it is advanced.
 *
 * PICKUP ORDERS (v9)
 * ------------------
 * A pickup order walks TRACK_FLOW_PICKUP, which ends at 'Ready for Collection', and
 * is never handed to a courier:
 *   * track_pick_driver() is never called for it.
 *   * track_demo_destination() is never called for it — that function would fabricate
 *     a delivery pin ~1.5 km from the café, which is meaningless for a customer who
 *     is walking to the counter.
 *   * Courier_Latitude / Courier_Longitude are never written for it.
 *   * 'Collected' is unreachable from here: it is not in TRACK_FLOW_PICKUP, and this
 *     function is the only automatic advancer.
 *
 * Order type is read from Payment.Order_type. A missing column (pre-migration) reads
 * as null, which the `?? 'Delivery'` turns into delivery behaviour — so this file is
 * safe to deploy before the migration runs.
 */
function track_demo_tick(int $paymentId): void
{
	if (!DEMO_MODE) return;
	$peek = q_one('SELECT t.Order_status, p.Order_type FROM Order_Tracking t
		LEFT JOIN Payment p ON p.Payment_ID = t.Payment_ID
		WHERE t.Payment_ID = ?', [$paymentId]);
	if (!$peek || in_array($peek['Order_status'], TRACK_TERMINAL_ALL, true)) return;

	$orderType = ($peek['Order_type'] ?? 'Delivery') === 'Pickup' ? 'Pickup' : 'Delivery';

	$db = db();
	$db->begin_transaction();
	try {
		$t = q_one('SELECT * FROM Order_Tracking WHERE Payment_ID = ? FOR UPDATE', [$paymentId]);
		if (!$t || in_array($t['Order_status'], TRACK_TERMINAL_ALL, true)) {
			$db->commit();
			return;
		}
		$cafeRow = track_order_cafe($paymentId);
		$cafe = ($cafeRow && $cafeRow['Latitude'] !== null) ? [(float) $cafeRow['Latitude'], (float) $cafeRow['Longitude']] : [TRACK_MAP_DEFAULT_LAT, TRACK_MAP_DEFAULT_LNG];

		// Delivery needs a destination point. Pickup does not: there is no route to
		// animate and no courier to route. Calling this for pickup would write a
		// bogus Dest_Latitude/Dest_Longitude onto the row.
		$dest = $orderType === 'Delivery' ? track_demo_destination($t) : [null, null];

		$flow = $orderType === 'Pickup' ? TRACK_FLOW_PICKUP : TRACK_STATUS_FLOW;
		$now = time();
		$since = strtotime($t['Status_changed_at'] ?? $t['Created_at']);

		// catch up every step whose time has passed
		for ($guard = 0; $guard < 8; $guard++) {
			$status = $t['Order_status'];
			$wait = DEMO_STATUS_SECONDS[$status] ?? null;

			// A 0-second entry means "parking state, never auto-advance" — used by
			// 'Ready for Collection'. It is not the same as a missing key, which is
			// the freeze case handled by the second half of this condition.
			if ($wait === null || $wait <= 0 || $now - $since < $wait) break;

			$idx = array_search($status, $flow, true);
			$next = $flow[$idx + 1] ?? null;
			if (!$next) break;
			$at = $since + $wait;

			if ($next === TRACK_STATUS_ASSIGNED) {
				$driver = $cafeRow ? track_pick_driver((int) $cafeRow['Restaurant_ID']) : null;
				if (!$driver) break; // every driver of this café is out: wait at Ready for Pickup
				$name = q_one('SELECT Name FROM Staff WHERE Staff_ID = ?', [$driver])['Name'];
				track_apply_status($t, $next, $at, 'Driver ' . $name . ' assigned', $driver);
				q('UPDATE Order_Tracking SET Courier_Latitude = ?, Courier_Longitude = ? WHERE Tracking_ID = ?', [$cafe[0], $cafe[1], (int) $t['Tracking_ID']]);
				$t['Courier_ID'] = $driver;
				chat_auto($paymentId, 'driver', "Hi! I'm {$name}, your driver from " . ($cafeRow['Name'] ?? 'the café') . ". I'll pick up your order and head your way shortly.");
			} elseif ($next === TRACK_STATUS_DELIVERED) {
				track_apply_status($t, $next, $at, 'Delivered by your driver');
				q('UPDATE Order_Tracking SET Courier_Latitude = ?, Courier_Longitude = ? WHERE Tracking_ID = ?', [$dest[0], $dest[1], (int) $t['Tracking_ID']]);
				chat_auto($paymentId, 'driver', "Your food has arrived! Enjoy your meal. Don't forget to tap Complete Order to collect your points.");
			} else {
				track_apply_status($t, $next, $at);
				if ($next === TRACK_STATUS_ACCEPTED) {
					chat_auto($paymentId, 'restaurant', 'Thanks for your order! ' . ($cafeRow['Name'] ?? 'We') . ' has accepted it and the kitchen is getting started.');
				}
			}
			$t['Order_status'] = $next;
			$t['Status_changed_at'] = date('Y-m-d H:i:s', $at);
			$since = $at;
		}

		if ($orderType === 'Delivery' && $t['Order_status'] === TRACK_STATUS_OUT_FOR_DELIVERY) {
			$t = q_one('SELECT * FROM Order_Tracking WHERE Tracking_ID = ?', [(int) $t['Tracking_ID']]);
			track_demo_move_driver($t, $cafe, $dest, $now);
		}
		$db->commit();
	} catch (Throwable $e) {
		$db->rollback();
		error_log('CafeDash demo tick #' . $paymentId . ': ' . $e->getMessage());
	}
}

/**
 * Advance every unfinished order (used by the kitchen / manager / courier pages).
 *
 * The filter is TRACK_TERMINAL_ALL, not the old ('Delivered','Cancelled') pair.
 * 'Collected' MUST be excluded here: it is terminal, but it is not in the delivery
 * terminal set, so leaving it out would make this sweep pick up collected pickup
 * orders on every kitchen page load, forever. That is a real churn bug — each sweep
 * would re-open a transaction and re-read a row it can never advance.
 */
function track_demo_tick_all(): void
{
	if (!DEMO_MODE) return;
	$place = implode(', ', array_fill(0, count(TRACK_TERMINAL_ALL), '?'));
	foreach (q_all("SELECT Payment_ID FROM Order_Tracking WHERE Order_status NOT IN ($place)", TRACK_TERMINAL_ALL) as $r) {
		track_demo_tick((int) $r['Payment_ID']);
	}
}

/**
 * Where the demo is up to, for the tracking page:
 * seconds spent in the current status, its length, and (while out for delivery) progress 0–1.
 *
 * Parking states ('Ready for Collection') deliberately report length = null rather
 * than 0, because the page renders `length` as "time remaining in this step". A 0
 * would render as "0s left", implying the order is about to move on by itself, which
 * is exactly what must NOT happen — it waits for the customer. null makes the page
 * show an open-ended wait instead.
 */
function track_demo_info(array $t): array
{
	$status = $t['Order_status'];
	$len = DEMO_STATUS_SECONDS[$status] ?? null;
	if ($len !== null && $len <= 0) $len = null;   // parking state, not a timed step
	$elapsed = max(0, time() - strtotime($t['Status_changed_at'] ?? $t['Created_at']));
	return [
		'enabled'  => DEMO_MODE,
		'status'   => $status,
		'elapsed'  => $elapsed,
		'length'   => $len,
		'remaining' => $len !== null ? max(0, $len - $elapsed) : null,
		'progress' => $status === TRACK_STATUS_OUT_FOR_DELIVERY && $len ? min(1, $elapsed / $len) : (in_array($status, [TRACK_STATUS_DELIVERED, TRACK_STATUS_COLLECTED], true) ? 1 : 0),
	];
}
