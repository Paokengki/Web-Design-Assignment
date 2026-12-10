/**
 * Customer tracking map — Leaflet.js + AJAX polling.
 *
 * Features:
 *   - Live map with restaurant, courier, and destination markers
 *   - Road-following routes via OSRM (with straight-line fallback)
 *   - Two-segment route: traveled (restaurant→courier) + remaining (courier→destination)
 *   - Courier trail showing path history
 *   - Permanent marker labels (tooltips)
 *   - Courier position updates via AJAX polling (5s interval)
 *   - Live countdown of the café's 5-minute acceptance window (order cancelled + refunded at 0:00)
 *   - Demo mode: the full café → customer road route is drawn once and the driver
 *     glides along it (no routing request per position)
 *   - Cancel order (while Pending) / Complete Order (once Delivered) bar
 *   - Status timeline auto-refresh
 *   - ETA countdown
 *   - Falls back to text-only if map fails to load
 *   - Auto-zoom to fit all visible markers
 *
 * Requires: Leaflet.js (loaded from CDN on the tracking page)
 */
(function () {
	'use strict';
	const CD = window.CD || {};
	const money = (n) => 'RM' + (+n).toFixed(2);

	// Get the payment ID from the URL query string.
	const params = new URLSearchParams(window.location.search);
	const paymentId = params.get('id') || params.get('payment_id') || '';
	if (!paymentId) return;

	const POLL_INTERVAL = 5000; // 5 seconds
	// Acceptance countdown: the server sends seconds left; the page counts down locally between polls.
	let acceptEndsAt = null; // Date.now() value when the café's acceptance window closes
	const acceptLeft = () => (acceptEndsAt == null ? null : Math.max(0, Math.ceil((acceptEndsAt - Date.now()) / 1000)));
	const mmss = (sec) => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');

	// Route cache: key = "lat1,lng1,lat2,lng2", value = array of [lat,lng] waypoints
	// Prevents re-fetching the same OSRM route on every 5s poll.
	const routeCache = {};
	const ROUTE_CACHE_MAX = 20;

	// Courier trail: array of [lat,lng] positions over time.
	let courierTrail = [];

	let map = null;
	let courierMarker = null;
	let restaurantMarker = null;
	let destMarker = null;
	let routeTraveled = null;   // restaurant → courier (solid, muted color)
	let routeRemaining = null;  // courier → destination (solid, accent color)
	let trailLine = null;       // courier path history
	let lastData = null;
	let pollTimer = null;
	let boundsFitOnce = false;  // only auto-fit bounds on first load

	// DOM elements.
	const elStatus = document.getElementById('track-status');
	const elEta = document.getElementById('track-eta');
	const elTimeline = document.getElementById('track-timeline');
	const elItems = document.getElementById('track-items');
	const elCourier = document.getElementById('track-courier');
	const elMapLoading = document.getElementById('track-map-loading');

	/**
	 * Initialize the Leaflet map.
	 */
	function initMap(lat, lng) {
		if (map) return;
		if (typeof L === 'undefined') {
			console.warn('Leaflet not loaded — map disabled');
			if (elMapLoading) elMapLoading.textContent = 'Map unavailable';
			return;
		}
		map = L.map('track-map', {
			zoomControl: true,
			attributionControl: true,
		}).setView([lat || 3.0733, lng || 101.5830], 14);

		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution: '&copy; OpenStreetMap contributors',
			maxZoom: 19,
		}).addTo(map);

		if (elMapLoading) elMapLoading.style.display = 'none';
	}

	/**
	 * Create or update a marker with a permanent tooltip label.
	 */
	function updateMarker(ref, lat, lng, badge, tooltipText, iconClass, color) {
		if (!map || lat == null || lng == null) return;
		const latlng = [lat, lng];

		if (!ref) {
			const icon = L.divIcon({
				className: 'track-marker ' + (iconClass || ''),
				html: '<div style="background:' + (color || '#3b82f6') + ';width:30px;height:30px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#fff;">' + (badge || '') + '</div>',
				iconSize: [30, 30],
				iconAnchor: [15, 15],
			});
			ref = L.marker(latlng, { icon, zIndexOffset: 500 }).addTo(map);
			if (tooltipText) {
				ref.bindTooltip(tooltipText, {
					permanent: true,
					direction: 'top',
					offset: [0, -12],
					className: 'track-marker-label',
				});
			}
		} else {
			ref.setLatLng(latlng);
		}
		return ref;
	}

	/**
	 * Fetch a road-following route from OSRM.
	 * Returns an array of [lat,lng] waypoints, or null if the request fails.
	 * Falls back silently to a straight line (caller handles null).
	 *
	 * Uses the public OSRM demo server with driving profile.
	 * Rate-limited by the 5-second poll interval and route cache.
	 */
	async function fetchRoadRoute(fromLat, fromLng, toLat, toLng) {
		const key = fromLat.toFixed(5) + ',' + fromLng.toFixed(5) + ',' + toLat.toFixed(5) + ',' + toLng.toFixed(5);
		if (routeCache[key]) return routeCache[key];

		// OSRM expects lng,lat order (not lat,lng).
		const url = 'https://router.project-osrm.org/route/v1/driving/' +
			fromLng + ',' + fromLat + ';' + toLng + ',' + toLat +
			'?overview=full&geometries=geojson';

		try {
			const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
			if (!res.ok) return null;
			const json = await res.json();
			if (json.code !== 'Ok' || !json.routes || !json.routes[0]) return null;

			// OSRM GeoJSON coordinates are [lng,lat] — convert to [lat,lng] for Leaflet.
			const coords = json.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);

			// Cache the result (simple FIFO eviction).
			const keys = Object.keys(routeCache);
			if (keys.length >= ROUTE_CACHE_MAX) delete routeCache[keys[0]];
			routeCache[key] = coords;

			return coords;
		} catch (err) {
			// Network error, timeout, or JSON parse failure — fall back to straight line.
			return null;
		}
	}

	/**
	 * Draw or update a route polyline with road-following coordinates if available.
	 * Falls back to a straight line if OSRM fails.
	 *
	 * @param {L.Polyline|null} lineRef - existing polyline or null
	 * @param {number} fromLat
	 * @param {number} fromLng
	 * @param {number} toLat
	 * @param {number} toLng
	 * @param {object} style - {color, weight, opacity, dashArray?}
	 * @returns {L.Polyline} the updated or newly created polyline
	 */
	async function drawRouteSegment(lineRef, fromLat, fromLng, toLat, toLng, style) {
		if (!map || fromLat == null || toLat == null) return lineRef;

		// Try to get road-following coordinates; fall back to straight line.
		const roadCoords = await fetchRoadRoute(fromLat, fromLng, toLat, toLng);
		const latlngs = roadCoords || [[fromLat, fromLng], [toLat, toLng]];

		if (lineRef) {
			lineRef.setLatLngs(latlngs);
		} else {
			lineRef = L.polyline(latlngs, {
				color: style.color || '#3b82f6',
				weight: style.weight || 5,
				opacity: style.opacity || 0.85,
				dashArray: style.dashArray || null,
				lineCap: 'round',
				lineJoin: 'round',
			}).addTo(map);
		}
		return lineRef;
	}

	/**
	 * Clear a polyline from the map if it exists.
	 */
	function clearLine(ref) {
		if (ref) {
			map.removeLayer(ref);
		}
		return null;
	}

	/**
	 * Update the map with restaurant, destination, and courier positions.
	 */
	async function updateMap(data) {
		const restLat = data.restaurant?.latitude;
		const restLng = data.restaurant?.longitude;
		const destLat = data.destination?.latitude;
		const destLng = data.destination?.longitude;
		const courierLat = data.courier?.latitude;
		const courierLng = data.courier?.longitude;

		// Initialize map with the first available coordinate.
		const initLat = restLat || destLat || courierLat || 3.0733;
		const initLng = restLng || destLng || courierLng || 101.5830;
		if (!map) initMap(initLat, initLng);
		if (!map) return;

		// Restaurant marker (origin) — teal, badge "R".
		if (restLat != null && restLng != null) {
			restaurantMarker = updateMarker(restaurantMarker, restLat, restLng, 'R',
				data.restaurant?.name || 'Restaurant', 'rest-marker', '#14b8a6');
		}

		// Destination marker (customer) — red, badge "D".
		if (destLat != null && destLng != null) {
			destMarker = updateMarker(destMarker, destLat, destLng, 'D',
				'Your Location', 'dest-marker', '#ef4444');
		}

		// Courier marker (moving) — orange, badge "C".
		if (courierLat != null && courierLng != null) {
			courierMarker = updateMarker(courierMarker, courierLat, courierLng, 'C',
				data.courier?.name || 'Courier', 'courier-marker', '#f97316');

			// Add to trail (avoid duplicates at same position).
			const last = courierTrail[courierTrail.length - 1];
			if (!last || last[0] !== courierLat || last[1] !== courierLng) {
				courierTrail.push([courierLat, courierLng]);
				// Limit trail to 100 points to avoid memory growth.
				if (courierTrail.length > 100) courierTrail.shift();

				// Draw/update trail line (faded orange dotted).
				if (courierTrail.length >= 2) {
					if (trailLine) {
						trailLine.setLatLngs(courierTrail);
					} else {
						trailLine = L.polyline(courierTrail, {
							color: '#f97316',
							weight: 3,
							opacity: 0.4,
							dashArray: '4,6',
						}).addTo(map);
					}
				}
			}
		}

		// ── Route drawing logic ──────────────────────────────────
		// Case 1: Courier is active → draw two segments:
		//   - Traveled: restaurant → courier (solid, teal/muted)
		//   - Remaining: courier → destination (solid, orange/accent)
		// Case 2: No courier yet → draw single route: restaurant → destination (solid, blue)

		if (courierLat != null && courierLng != null) {
			// Two-segment route.
			if (restLat != null && restLng != null) {
				routeTraveled = await drawRouteSegment(routeTraveled,
					restLat, restLng, courierLat, courierLng,
					{ color: '#14b8a6', weight: 5, opacity: 0.7 });
			}
			if (destLat != null && destLng != null) {
				routeRemaining = await drawRouteSegment(routeRemaining,
					courierLat, courierLng, destLat, destLng,
					{ color: '#f97316', weight: 5, opacity: 0.85 });
			}
		} else {
			// No courier — single route from restaurant to destination.
			// Clear any stale two-segment routes from previous courier data.
			routeTraveled = clearLine(routeTraveled);
			routeRemaining = clearLine(routeRemaining);

			if (restLat != null && destLat != null) {
				routeRemaining = await drawRouteSegment(routeRemaining,
					restLat, restLng, destLat, destLng,
					{ color: '#3b82f6', weight: 5, opacity: 0.85 });
			}
		}

		// ── Auto-zoom: fit bounds to show all markers ────────────
		// Only auto-fit on first load or when markers first appear.
		// Subsequent updates let the user pan/zoom freely.
		if (map) {
			const bounds = [];
			if (restLat != null && restLng != null) bounds.push([restLat, restLng]);
			if (destLat != null && destLng != null) bounds.push([destLat, destLng]);
			if (courierLat != null && courierLng != null) bounds.push([courierLat, courierLng]);

			if (bounds.length >= 2 && !boundsFitOnce) {
				map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
				boundsFitOnce = true;
			} else if (bounds.length === 1 && !boundsFitOnce) {
				map.setView(bounds[0], 15);
				boundsFitOnce = true;
			}
		}
	}

	/**
	 * Timeline flows — one per order type, mirroring the server-side constants in
	 * tracking/config.php (TRACK_STATUS_FLOW / TRACK_FLOW_PICKUP). Keep them in step.
	 *
	 * They are separate arrays on purpose. A Pickup order must never show courier
	 * stages ('Assigned', 'Out for Delivery', 'Delivered'), and a Delivery order must
	 * never show 'Ready for Collection' / 'Collected'. Do not merge them.
	 */
	const TIMELINE_FLOW = {
		Delivery: ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Assigned', 'Out for Delivery', 'Delivered'],
		Pickup: ['Pending', 'Accepted', 'Preparing', 'Ready for Collection'],
	};

	// Terminal status per flow: its step renders as done/complete, not as "in progress".
	const TIMELINE_DONE = { Delivery: 'Delivered', Pickup: 'Collected' };

	/**
	 * Statuses that are not part of the ordered flow but must still be shown if they
	 * actually occurred — otherwise a Collected or Cancelled order would render with
	 * no completion step at all.
	 */
	const TIMELINE_TRAILING = { Pickup: ['Collected'], Delivery: [] };

	const TIMELINE_ICONS = {
		'Pending': '\u{1F4CB}', 'Accepted': '\u2705', 'Preparing': '\u{1F373}',
		'Ready for Pickup': '\u{1F4E6}', 'Assigned': '\u{1F69A}',
		'Out for Delivery': '\u{1F6B2}', 'Delivered': '\u{1F3E0}',
		'Ready for Collection': '\u{1F3EA}', 'Collected': '\u2705',
		'Cancelled': '\u274C',
	};

	/**
	 * Render the status timeline for the order's actual type.
	 */
	function renderTimeline(data) {
		if (!elTimeline) return;

		// The API supplies order_type. Treat anything unknown as Delivery so an older
		// backend (before the field existed) keeps showing the delivery timeline.
		const orderType = data.order_type === 'Pickup' ? 'Pickup' : 'Delivery';
		const flow = TIMELINE_FLOW[orderType];

		const logMap = {};
		(data.timeline || []).forEach(t => {
			// The demo timer's own bookkeeping note is not information for the customer:
			// it repeats under every status row, next to a time that is already shown.
			// Dropped here so status and time render exactly as before, and only the
			// automatic-advance machinery (which writes it) is left untouched.
			if (t.note === 'Updated automatically (demo)') t.note = '';
			logMap[t.status] = t;
		});

		const doneStatus = TIMELINE_DONE[orderType];
		const status = data.order_status;
		const isCancelled = status === 'Cancelled';

		// Steps to draw: the flow, plus any trailing status that really happened.
		const steps = flow.slice();
		(TIMELINE_TRAILING[orderType] || []).forEach(s => {
			if (logMap[s] || s === status) steps.push(s);
		});

		// How far the order got. Normally this is the current status's own index, but a
		// terminal status that sits OUTSIDE the flow ('Collected') would give -1 and
		// render every step as pending. So take the furthest step the order has actually
		// reached — either the current status or the last status present in the log.
		let reachedIdx = steps.indexOf(status);
		steps.forEach((step, idx) => {
			if (logMap[step] && idx > reachedIdx) reachedIdx = idx;
		});

		let html = '<h3>Order Timeline</h3><ul class="track-timeline-list">';
		steps.forEach((step, idx) => {
			const log = logMap[step];
			let isDone = idx < reachedIdx || (idx === reachedIdx && step === status && status === doneStatus);
			let isCurrent = idx === reachedIdx && step === status && status !== doneStatus && !isCancelled;
			if (isCancelled) { isDone = false; isCurrent = false; }

			const cls = isDone ? 'is-done' : (isCurrent ? 'is-current' : '');
			const time = log ? new Date(String(log.time).replace(' ', 'T') + '+08:00').toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }) : '';

			html += '<li class="track-timeline-item ' + cls + '">'
				+ '<div class="track-timeline-dot">' + (TIMELINE_ICONS[step] || '\u25CF') + '</div>'
				+ '<div class="track-timeline-body">'
				+ '<strong>' + (log?.label || step) + '</strong>'
				+ (time ? '<small>' + time + '</small>' : '<small>Pending</small>')
				+ (log?.note ? '<div class="track-note">' + log.note + '</div>' : '')
				+ '</div></li>';
		});

		// A cancelled order keeps its real status visible, whatever the flow says.
		if (isCancelled) {
			const log = logMap['Cancelled'];
			const time = log ? new Date(String(log.time).replace(' ', 'T') + '+08:00').toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }) : '';
			html += '<li class="track-timeline-item is-current">'
				+ '<div class="track-timeline-dot">' + TIMELINE_ICONS['Cancelled'] + '</div>'
				+ '<div class="track-timeline-body">'
				+ '<strong>' + (log?.label || 'Cancelled') + '</strong>'
				+ (time ? '<small>' + time + '</small>' : '<small>Pending</small>')
				+ (log?.note ? '<div class="track-note">' + log.note + '</div>' : '')
				+ '</div></li>';
		}

		html += '</ul>';
		elTimeline.innerHTML = html;
	}

	/**
	 * Render order items.
	 */
	function renderItems(data) {
		if (!elItems) return;
		if (!data.items || data.items.length === 0) {
			elItems.style.display = 'none';
			return;
		}
		let html = '<h3>Order Items</h3>';
		data.items.forEach(it => {
			const opts = [it.sugar ? 'Sugar ' + it.sugar.toLowerCase() : '', it.ice ? 'Ice ' + it.ice.toLowerCase() : '', it.remark ? '"' + it.remark + '"' : ''].filter(Boolean).join(' \u00b7 ');
			html += '<div class="track-item-row">'
				+ '<div class="name"><b>' + it.quantity + '\u00d7</b> ' + it.name
				+ (opts ? '<small>' + opts + '</small>' : '')
				+ '</div>'
				+ '<div class="price">' + money(it.line_total) + '</div>'
				+ '</div>';
		});
		elItems.innerHTML = html;
	}

	/**
	 * Render courier info.
	 */
	function renderCourier(data) {
		if (!elCourier) return;
		if (!data.courier) {
			elCourier.style.display = 'none';
			return;
		}
		elCourier.style.display = 'flex';
		const initials = (data.courier.name || '?').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
		elCourier.innerHTML = ''
			+ '<div class="track-courier-avatar">' + initials + '</div>'
			+ '<div class="track-courier-info">'
			+ '<strong>' + (data.courier.name || 'Courier') + '</strong>'
			+ '<small>' + (data.courier.phone || '') + (data.courier.plate_number ? ' \u00b7 ' + data.courier.plate_number : '') + '</small>'
			+ '</div>'
			+ '<div class="track-courier-actions">'
			+ '<button type="button" class="btn btn-sm btn-glass" data-chat-open="driver">Message</button>'
			+ (data.courier.phone ? '<a href="tel:' + data.courier.phone + '" class="btn btn-sm btn-glass">Call</a>' : '')
			+ '</div>';
	}

	/**
	 * Render the ETA.
	 */
	const STEP_TEXT = {
		'Pending': 'Waiting for the café to accept',
		'Accepted': 'Café accepted — kitchen starting',
		'Preparing': 'Your food is being prepared',
		'Ready for Pickup': 'Ready — finding a driver',
		'Assigned': 'Driver heading to the café',
		'Out for Delivery': 'Driver on the way to you',
	};

	// Pickup-only wording. 'Ready for Collection' is a parking state with no timer,
	// so this reads as a standing instruction rather than a countdown.
	// Self-service collection has no code to show — the customer simply takes the food
	// and confirms it in the Collect button below the timeline.
	const STEP_TEXT_PICKUP = {
		'Ready for Collection': 'Ready — collect your food at the counter',
	};

	function renderEta(data) {
		if (!elEta) return;
		const est = data.estimated_minutes;
		const stepText = STEP_TEXT[data.order_status] || STEP_TEXT_PICKUP[data.order_status];

		// The countdown is decided by STATUS, never by order type. An active pickup order
		// (Pending / Accepted / Preparing) is still cooking and must show its preparation
		// countdown exactly like a delivery order does.
		//
		// What must not happen is a countdown outliving the wait. 'Ready for Collection'
		// means the food is on the counter and only the customer's walk remains, so the
		// timer is replaced by a standing instruction; 'Collected' / 'Delivered' /
		// 'Cancelled' are finished outright.
		//
		// These branches run BEFORE the numeric render so a stale or cached payload cannot
		// resurrect a countdown — that ordering was the original "33 min remaining" bug.
		if (data.order_status === 'Ready for Collection') {
			elEta.innerHTML = '<strong>\u2014</strong><div><small>'
				+ esc(STEP_TEXT_PICKUP['Ready for Collection']) + '</small></div>';
			return;
		}
		if (data.order_status === 'Delivered') {
			elEta.innerHTML = '<strong>\u2713</strong><div><small>Delivered</small></div>';
			return;
		}
		if (data.order_status === 'Collected') {
			elEta.innerHTML = '<strong>\u2713</strong><div><small>Collected</small></div>';
			return;
		}
		if (data.order_status === 'Cancelled') {
			elEta.innerHTML = '<strong>\u2717</strong><div><small>Cancelled</small></div>';
			return;
		}

		// Active order — the existing countdown, unchanged for both order types.
		const left = acceptLeft();
		if (left != null) {
			elEta.innerHTML = '<strong>' + mmss(left) + '</strong><div><small>Waiting for the café to accept</small><br><small>' + (left > 0 ? 'Not accepted by 0:00? Auto-cancel + full refund' : 'Cancelling and refunding…') + '</small></div>';
		} else if (est != null && est > 0) {
			elEta.innerHTML = '<strong>' + est + '</strong><div><small>min estimated</small><br><small>' + (stepText ? esc(stepText) : 'remaining') + '</small></div>';
		} else if (stepText) {
			elEta.innerHTML = '<strong>\u2014</strong><div><small>' + esc(stepText) + '</small></div>';
		} else {
			elEta.innerHTML = '<strong>\u2014</strong><div><small>Calculating</small></div>';
		}
	}

	/**
	 * Render the status pill.
	 */
	function renderStatus(data) {
		if (!elStatus) return;
		elStatus.innerHTML = '<span class="track-pill ' + (data.order_status_class || '') + '">'
			+ '<span class="dot"></span>'
			+ (data.order_status_label || data.order_status)
			+ '</span>';
	}

	/**
	 * Cancel (while the café has not accepted yet) / Complete Order (once delivered).
	 */
	const elActions = document.getElementById('track-actions');
	let actionsHtml = '';
	let actionBusy = false;
	const esc = (v) => (CD.esc ? CD.esc(v) : String(v ?? ''));

	function renderActions(data) {
		if (!elActions) return;
		const pts = data.points || 0;
		const ptsText = pts + ' point' + (pts === 1 ? '' : 's');
		let tone = '', title = '', sub = '', button = '';

		if (data.order_status === 'Cancelled') {
			tone = 'is-bad';
			title = 'Order cancelled';
			sub = data.refund && data.refund.amount > 0
				? money(data.refund.amount) + ' refunded to your card — it usually shows in 5–10 working days.'
				: (data.provider === 'VOUCHER' ? 'Your voucher is back in your account.' : 'Nothing was charged.');
		} else if (data.can_cancel) {
			const left = acceptLeft();
			title = 'Changed your mind?';
			sub = 'You can cancel until the café accepts your order' + (left != null ? ' (' + mmss(left) + ' left)' : '') + '.' + (data.amount > 0 ? ' You get a full refund.' : '');
			button = '<button type="button" class="btn btn-danger" data-act="cancel">Cancel order</button>';
		} else if (data.completed) {
			tone = 'is-ok';
			title = 'Order completed';
			sub = data.points_rule === 'on_complete' && pts > 0 ? '+' + ptsText + ' added to your balance. Thanks for ordering!' : 'Thanks for ordering with CafeDash!';
		} else if (data.can_collect) {
			// Pickup only: the food is at the counter and the customer confirms the handover.
			// Visibility is decided server-side by can_collect; collect_order.php re-checks
			// ownership and status before writing, so hiding the button is never the guard.
			tone = 'is-ok';
			title = 'Ready to collect';
			sub = 'Pick up your food at the counter, then tap here to confirm you have collected it.';
			button = '<button type="button" class="btn btn-primary" data-act="collect">Pick up / Collect</button>';
		} else if (data.can_complete) {
			// Wording only — the button's visibility is decided server-side by can_complete.
			const pickup = data.order_type === 'Pickup';
			tone = 'is-ok';
			title = pickup ? 'Your order has been collected' : 'Your order has arrived';
			sub = pts > 0 ? 'Tap Complete Order to collect +' + ptsText + '.' : 'Tap Complete Order to finish.';
			button = '<button type="button" class="btn btn-primary" data-act="complete">Complete order' + (pts > 0 ? ' · +' + pts + ' pts' : '') + '</button>';
		} else {
			const pickup = data.order_type === 'Pickup';
			title = pickup ? 'Complete Order unlocks once collected' : 'Complete Order unlocks once delivered';
			sub = pts > 0 ? 'Confirm you have your food to earn ' + ptsText + '.' : 'Confirm you have your food to finish the order.';
			button = '<button type="button" class="btn btn-primary" disabled title="' + (pickup ? 'Available once collected' : 'Available once delivered') + '">Complete order</button>';
		}

		const html = '<div class="track-actions-text ' + tone + '"><strong>' + esc(title) + '</strong><small>' + esc(sub) + '</small></div>' + button;
		if (html === actionsHtml) return; // keep focus / hover state
		actionsHtml = html;
		elActions.innerHTML = html;
	}

	if (elActions) {
		elActions.addEventListener('click', async (ev) => {
			const btn = ev.target.closest('[data-act]');
			if (!btn || btn.disabled || actionBusy || !lastData) return;
			const act = btn.dataset.act;
			if (act === 'cancel') {
				const ok = await CD.confirm({
					title: 'Cancel this order?',
					body: lastData.amount > 0 ? money(lastData.amount) + ' will be refunded to your card.' : 'Your voucher will be returned to your account.',
					confirmText: 'Yes, cancel order',
					cancelText: 'Keep order',
					danger: true,
				});
				if (!ok) return;
			}
			if (act === 'collect') {
				// Confirmation step: a stray tap must not close the order. Collecting is not
				// destructive, so the confirm button keeps the primary tone.
				const ok = await CD.confirm({
					title: 'Confirm you have collected your order?',
					body: 'Only tap this once the food is in your hands. It marks the order as collected and unlocks Complete Order.',
					confirmText: 'Yes, I have my food',
					cancelText: 'Not yet',
				});
				if (!ok) return;
			}
			actionBusy = true;
			btn.disabled = true;
			try {
				// Collection has its own endpoint; Cancel / Complete stay on order_actions.php.
				const endpoint = act === 'collect' ? 'tracking/api/collect_order.php' : 'tracking/api/order_actions.php';
				const payload = act === 'collect' ? { action: 'collect', payment_id: paymentId } : { action: act, payment_id: paymentId };
				const res = await CD.api(endpoint, payload);
				CD.toast(res.message || 'Done.', 'success');
			} catch (err) {
				CD.toast(err.message, 'error');
			} finally {
				actionBusy = false;
				actionsHtml = '';
				await fetchTracking();
				schedulePoll();
			}
		});
	}

	/**
	 * Fetch tracking data from the API.
	 */
	async function fetchTracking() {
		try {
			const formData = new FormData();
			formData.append('action', 'get');
			formData.append('payment_id', paymentId);

			const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
			const base = document.querySelector('meta[name="app-base"]')?.content?.replace(/\/$/, '') || '';
			const res = await fetch(base + '/tracking/api/order_status.php', {
				method: 'POST',
				body: formData,
				credentials: 'same-origin',
				headers: { 'X-CSRF-Token': csrf, 'X-Requested-With': 'fetch', Accept: 'application/json' },
			});
			const json = await res.json();
			if (!json.ok) {
				console.error('Tracking API error:', json.error);
				return;
			}
			lastData = json.data;
			acceptEndsAt = lastData.accept ? Date.now() + lastData.accept.remaining * 1000 : null;
			renderStatus(lastData);
			renderEta(lastData);
			renderTimeline(lastData);
			renderItems(lastData);
			renderCourier(lastData);
			renderActions(lastData);
			document.dispatchEvent(new CustomEvent('cd:tracking', { detail: lastData }));
			await updateMap(lastData);
		} catch (err) {
			console.error('Tracking poll error:', err);
		}
	}

	/**
	 * Polling: a setTimeout loop (never overlaps), every 5 s, paused while the tab is hidden,
	 * stopped once the order is finished — Delivered / Collected / Cancelled.
	 */
	const isTerminal = () => lastData && (lastData.order_status === 'Delivered' || lastData.order_status === 'Collected' || lastData.order_status === 'Cancelled');

	function schedulePoll() {
		if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
		if (document.hidden || isTerminal()) return;
		// Poll sooner once the acceptance window has run out, so the auto-cancel shows quickly.
		const left = acceptLeft();
		const ms = left != null && left <= 0 ? 2000 : POLL_INTERVAL;
		pollTimer = setTimeout(async () => {
			pollTimer = null;
			await fetchTracking();
			schedulePoll();
		}, ms);
	}

	// Tick the acceptance countdown every second between polls.
	setInterval(() => {
		if (!lastData || acceptEndsAt == null || document.hidden) return;
		renderEta(lastData);
		renderActions(lastData);
	}, 1000);

	async function startPolling() {
		await fetchTracking();
		schedulePoll();
		document.addEventListener('visibilitychange', async () => {
			if (document.hidden) {
				if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
			} else if (!pollTimer && !isTerminal()) {
				await fetchTracking();
				schedulePoll();
			}
		});
	}

	// Initialize when DOM is ready.
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', startPolling);
	} else {
		startPolling();
	}
})();
