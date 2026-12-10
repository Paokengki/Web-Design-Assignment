/**
 * Kitchen order queue — auto-refreshing list with status update buttons.
 *
 * Polls tracking/api/kitchen_orders.php every 4 seconds.
 * Kitchen staff can advance order status: Accept → Preparing → Ready,
 * or cancel a ticket (Pending / Accepted / Preparing) with a reason — the customer is refunded.
 * New orders show a live countdown: not accepted within 5 minutes → cancelled and refunded.
 */
(function () {
	'use strict';

	const POLL_INTERVAL = 4000;
	let pollTimer = null;
	let lastOrders = [];
	const acceptEnds = {}; // payment_id → Date.now() value when this café's acceptance window closes
	const mmss = (sec) => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');

	function timerHtml(id) {
		if (acceptEnds[id] == null) return '';
		const left = Math.max(0, Math.ceil((acceptEnds[id] - Date.now()) / 1000));
		const tone = left <= 60 ? 'color:#f87171;' : 'color:#f5a524;';
		return left > 0
			? '<span style="' + tone + 'font-weight:700;">Accept within ' + mmss(left) + '</span> <small style="opacity:.7;">or it is cancelled and refunded</small>'
			: '<span style="color:#f87171;font-weight:700;">Time is up</span> <small style="opacity:.7;">cancelling and refunding…</small>';
	}

	// Count down every second between polls.
	setInterval(() => {
		elList.querySelectorAll('[data-accept-timer]').forEach((el) => { el.innerHTML = timerHtml(el.dataset.acceptTimer); });
	}, 1000);

	const elList = document.getElementById('kitchen-orders');
	const elCount = document.getElementById('kitchen-count');
	if (!elList) return;

	const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
	const base = document.querySelector('meta[name="app-base"]')?.content?.replace(/\/$/, '') || '';

	async function api(endpoint, payload) {
		const formData = new FormData();
		Object.entries(payload).forEach(([k, v]) => formData.append(k, v));
		const res = await fetch(base + '/' + endpoint, {
			method: 'POST', body: formData, credentials: 'same-origin',
			headers: { 'X-CSRF-Token': csrf, 'X-Requested-With': 'fetch', Accept: 'application/json' },
		});
		const json = await res.json();
		if (!json.ok) throw new Error(json.error || 'Request failed');
		return json.data;
	}

	function timeAgo(iso) {
		const diff = (Date.now() - new Date(String(iso).replace(' ', 'T') + '+08:00').getTime()  /* DB times are Malaysia time (UTC+8) */) / 1000;
		if (diff < 60) return Math.floor(diff) + 's ago';
		if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
		return Math.floor(diff / 3600) + 'h ago';
	}

	function renderOrders(data) {
		lastOrders = data.orders || [];
		if (elCount) elCount.textContent = lastOrders.length;

		if (lastOrders.length === 0) {
			elList.innerHTML = '<div class="glass" style="padding:40px;text-align:center;border-radius:16px;">'
				+ '<p style="font-size:16px;margin-bottom:4px;">No active orders</p>'
				+ '<p style="font-size:13px;opacity:.6;">New orders will appear here automatically.</p></div>';
			return;
		}

		Object.keys(acceptEnds).forEach((k) => delete acceptEnds[k]);
		lastOrders.forEach((o) => { if (o.accept_left != null) acceptEnds[o.payment_id] = Date.now() + o.accept_left * 1000; });

		elList.innerHTML = lastOrders.map(o => {
			const urgent = o.accept_left != null;
			const itemsHtml = o.items.map(it => {
				const opts = [it.sugar ? 'Sugar ' + it.sugar.toLowerCase() : '', it.ice ? 'Ice ' + it.ice.toLowerCase() : '', it.remark ? '"' + it.remark + '"' : ''].filter(Boolean).join(' \u00b7 ');
				return '<div class="kitchen-order-item">'
					+ '<span><b>' + it.quantity + '\u00d7</b> ' + it.name + (opts ? ' <small>(' + opts + ')</small>' : '') + '</span>'
					+ '<span>RM' + (+it.line_total).toFixed(2) + '</span></div>';
			}).join('');

			const actionsHtml = (o.next_statuses || []).filter(s => s.status !== 'Cancelled').map(s => {
				const btnClass = s.status === 'Ready for Pickup' ? 'btn-primary' : 'btn-glass';
				return '<button class="btn btn-sm ' + btnClass + '" data-update data-payment="' + o.payment_id + '" data-status="' + s.status + '">'
					+ s.label + '</button>';
			}).join('')
				+ (['Pending', 'Accepted', 'Preparing'].includes(o.order_status)
					? '<button class="btn btn-sm btn-ghost" data-cancel-ticket data-payment="' + o.payment_id + '">Cancel ticket</button>'
					: '');

			return '<div class="kitchen-order-card ' + (urgent ? 'is-urgent' : '') + '" data-status="' + o.order_status + '">'
				+ '<div class="kitchen-order-head">'
				+ '<div><strong>Order #' + o.payment_id + '</strong>'
				+ '<div class="meta">' + timeAgo(o.created_at) + ' \u00b7 PIN: ' + (o.tracking_pin || '') + '</div></div>'
				+ '<span class="track-pill ' + (o.status_class || '') + '"><span class="dot"></span>' + o.status_label + '</span>'
				+ '</div>'
				+ (o.accept_left != null ? '<div class="kitchen-accept-timer" data-accept-timer="' + o.payment_id + '" style="margin:8px 0;font-size:13px;">' + timerHtml(o.payment_id) + '</div>' : '')
				+ '<div class="kitchen-order-items">' + itemsHtml + '</div>'
				+ '<div class="kitchen-order-actions">' + actionsHtml + '</div>'
				+ '<div class="kitchen-order-customer">'
				+ '\u{1F4CD} ' + (o.customer?.address || 'No address')
				+ ' \u00b7 \u{1F4DE} ' + (o.customer?.phone || 'N/A')
				+ ' \u00b7 ' + (o.customer?.name || 'Customer')
				+ '</div>'
				+ '</div>';
		}).join('');
	}

	async function fetchOrders() {
		try {
			const data = await api('tracking/api/kitchen_orders.php', { action: 'list' });
			renderOrders(data);
		} catch (err) {
			console.error('Kitchen fetch error:', err);
		}
	}

	// Cancel a ticket with a reason (e.g. an ingredient ran out). The customer is refunded.
	elList.addEventListener('click', async (ev) => {
		const btn = ev.target.closest('[data-cancel-ticket]');
		if (!btn) return;
		const paymentId = btn.dataset.payment;
		const reason = await CD.confirm({
			title: 'Cancel ticket for Order #' + paymentId + '?',
			body: 'The order is cancelled and the customer gets a full refund. This cannot be undone.',
			confirmText: 'Cancel ticket',
			cancelText: 'Keep ticket',
			danger: true,
			input: { label: 'Reason (e.g. out of fresh milk)' },
		});
		if (reason === false) return;
		btn.disabled = true;
		try {
			const data = await CD.api('tracking/api/update_status.php', {
				action: 'update_status', payment_id: paymentId, new_status: 'Cancelled', note: reason,
			});
			CD.toast(data._message || 'Ticket cancelled.', 'success');
			await fetchOrders();
		} catch (err) {
			CD.toast(err.message, 'error');
			btn.disabled = false;
		}
	});

	// Handle status update button clicks.
	elList.addEventListener('click', async (ev) => {
		const btn = ev.target.closest('[data-update]');
		if (!btn) return;
		const paymentId = btn.dataset.payment;
		const status = btn.dataset.status;
		btn.disabled = true;
		btn.textContent = 'Updating...';
		try {
			await api('tracking/api/update_status.php', {
				action: 'update_status',
				payment_id: paymentId,
				new_status: status,
			});
			CD.toast('Order #' + paymentId + ' is now ' + status + '.', 'success');
			await fetchOrders();
		} catch (err) {
			CD.toast(err.message, 'error');
			btn.disabled = false;
			btn.textContent = btn.dataset.label || 'Retry';
		}
	});

	function startPolling() {
		fetchOrders();
		pollTimer = setInterval(fetchOrders, POLL_INTERVAL);
		document.addEventListener('visibilitychange', () => {
			if (document.hidden) {
				if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
			} else if (!pollTimer) {
				fetchOrders();
				pollTimer = setInterval(fetchOrders, POLL_INTERVAL);
			}
		});
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', startPolling);
	} else {
		startPolling();
	}
})();
