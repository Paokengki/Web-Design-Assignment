/* Bills & receipts (admin): search / filter / sort / paging, view receipt, billing note + re-issue, archive / restore. */
(function () {
	'use strict';
	const { api, esc, icon, toast, modal } = CD;
	const API = 'api/admin/bills.php';

	const filters = document.getElementById('bill-filters');
	const tbody = document.querySelector('#bill-table tbody');
	const summary = document.getElementById('bill-summary');
	const noteForm = document.getElementById('note-form');

	const STATUS = { SUCCEEDED: ['pill-ok', 'Paid'], PENDING: ['pill-warn', 'Pending'], FAILED: ['pill-bad', 'Failed'], REFUNDED: ['pill-muted', 'Refunded'] };
	const money = (n) => 'RM' + Number(n || 0).toFixed(2);
	const fmt = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString('en-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');

	let state = { page: 1, pages: 1, rows: [] };
	let requestId = 0;

	/* ---------------------------------------------- render */
	function rowHtml(b) {
		const [pill, label] = STATUS[b.Payment_status] || ['pill-muted', b.Payment_status];
		return `
		<tr data-id="${b.Payment_ID}">
			<td class="num"><strong>#${b.Payment_ID}</strong><br><small class="tiny">${esc(b.Order_type || 'Delivery')} · ${b.item_count} items</small></td>
			<td class="num">${fmt(b.Created_at)}</td>
			<td><strong>${esc(b.customer)}</strong><br><small class="tiny">${esc(b.customer_email || '')}</small></td>
			<td>${esc(b.cafe_name)}</td>
			<td class="num"><strong>${money(b.Payment_amount)}</strong>${Number(b.Discount_amount) > 0 ? `<br><small class="tiny">−${money(b.Discount_amount)} ${esc(b.promo_code || '')}</small>` : ''}</td>
			<td><span class="pill ${pill}"><span class="dot"></span>${label}</span>
				${b.Receipt_reissued_at ? '<br><small class="tiny">Receipt re-issued</small>' : ''}
				${b.Archived_at ? `<br><small class="tiny">Archived ${fmt(b.Archived_at)}</small>` : ''}</td>
			<td class="rv-text"><div class="rv-clamp">${b.Billing_note ? esc(b.Billing_note) : '<span class="tiny">—</span>'}</div></td>
			<td style="text-align:right"><button class="icon-btn" data-menu-trigger aria-haspopup="menu" aria-label="Actions for bill #${b.Payment_ID}">${icon('dots')}</button></td>
		</tr>`;
	}

	function render(animate) {
		tbody.innerHTML = state.rows.length
			? state.rows.map(rowHtml).join('')
			: '<tr><td colspan="8"><div class="empty">No bills match these filters.</div></td></tr>';
		if (animate && CD.stagger) CD.stagger(tbody.children);
	}

	function showStats(s) {
		Object.entries(s).forEach(([key, val]) => {
			const el = document.querySelector(`[data-stat="${key}"]`);
			if (el) el.textContent = key === 'revenue' ? money(val) : String(val);
		});
	}

	/* ---------------------------------------------- load (server does the filtering) */
	async function load(animate = true) {
		const id = ++requestId;
		CD.clearErrors(filters);
		const fd = new FormData(filters);
		fd.append('action', 'list');
		fd.append('page', state.page);
		try {
			const data = await api(API, fd);
			if (id !== requestId) return; // a newer search already started
			Object.assign(state, data);
			render(animate);
			showStats(data.stats);
			const start = data.total ? (data.page - 1) * data.per_page + 1 : 0;
			summary.textContent = `${start}–${Math.min(data.total, data.page * data.per_page)} of ${data.total} bills`;
			document.querySelector('[data-page="prev"]').disabled = data.page <= 1;
			document.querySelector('[data-page="next"]').disabled = data.page >= data.pages;
		} catch (err) {
			if (err.fields) CD.showErrors(filters, err.fields);
			toast(err.message, 'error');
		}
	}

	let debounce;
	filters.addEventListener('input', (ev) => {
		clearTimeout(debounce);
		state.page = 1;
		debounce = setTimeout(load, ev.target.name === 'q' ? 250 : 0);
	});
	filters.addEventListener('reset', () => setTimeout(() => { state.page = 1; load(); }, 0));
	document.querySelectorAll('[data-page]').forEach((b) =>
		b.addEventListener('click', () => {
			state.page += b.dataset.page === 'next' ? 1 : -1;
			load();
		})
	);
	document.addEventListener('keydown', (ev) => {
		if (ev.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
			ev.preventDefault();
			filters.elements.q.focus();
		}
	});

	/* ---------------------------------------------- view receipt */
	async function openReceipt(b) {
		try {
			const d = await api(API, { action: 'detail', Payment_ID: b.Payment_ID });
			const [pill, label] = STATUS[d.Payment_status] || ['pill-muted', d.Payment_status];
			document.getElementById('bill-title').textContent = 'Receipt #' + d.Payment_ID;
			document.getElementById('bill-sub').innerHTML = `${esc(d.customer)} · ${esc(d.cafe_name)} · ${fmt(d.Created_at)} · <span class="pill ${pill}"><span class="dot"></span>${label}</span>`;
			const lines = d.items.map((it) => {
				const opts = [it.Sugar_level ? 'Sugar ' + it.Sugar_level.toLowerCase() : '', it.Ice_level ? 'Ice ' + it.Ice_level.toLowerCase() : '', it.Remark ? '“' + it.Remark + '”' : ''].filter(Boolean).join(' · ');
				return `<div class="summary-line"><span><b>${it.Quantity}×</b> ${esc(it.Item_name)} ${opts ? `<small>${esc(opts)}</small>` : ''}</span><span>${money(it.Line_total)}</span></div>`;
			}).join('');
			document.getElementById('bill-body').innerHTML = `
				<div class="summary-lines">${lines}</div>
				<dl class="totals">
					<div><dt>Subtotal</dt><dd>${money(d.Subtotal_amount)}</dd></div>
					${Number(d.Discount_amount) > 0 ? `<div class="discount"><dt>Discount ${d.promo_code ? `<span class="pill pill-amber">${esc(d.promo_code)}</span>` : ''}</dt><dd>−${money(d.Discount_amount)}</dd></div>` : ''}
					<div><dt>SST 6%</dt><dd>${money(d.SST_amount)}</dd></div>
					<div class="total"><dt>Total</dt><dd>${money(d.Payment_amount)}</dd></div>
				</dl>
				<p class="tiny">Paid by ${esc(d.Payment_type || 'card')} via ${esc(d.Provider)}${d.Paid_at ? ' · ' + fmt(d.Paid_at) : ''}
				${d.Refunded_at ? `<br>Refunded ${money(d.Refund_amount)} on ${fmt(d.Refunded_at)}` : ''}
				${d.Receipt_reissued_at ? `<br>Receipt re-issued ${fmt(d.Receipt_reissued_at)}` : ''}
				${d.Billing_note ? `<br>Note: ${esc(d.Billing_note)}` : ''}</p>`;
			modal.open('bill-modal');
		} catch (err) {
			toast(err.message, 'error');
		}
	}

	/* ---------------------------------------------- billing note / re-issue */
	function openNote(b) {
		CD.clearErrors(noteForm);
		noteForm.reset();
		noteForm.elements.Payment_ID.value = b.Payment_ID;
		noteForm.elements.Billing_note.value = b.Billing_note || '';
		noteForm.elements.Reissue.disabled = b.Payment_status !== 'SUCCEEDED';
		document.getElementById('note-title').textContent = 'Update bill #' + b.Payment_ID;
		modal.open('note-modal');
	}

	CD.ajaxForm(noteForm, API, {
		onSuccess: async (data) => {
			modal.close('note-modal');
			await load(false);
			toast(data._message || 'Bill updated.');
		},
	});

	/* ---------------------------------------------- row actions */
	async function run(payload) {
		try {
			const data = await api(API, payload);
			await load(false);
			toast(data._message || 'Done.');
		} catch (err) {
			toast(err.message, 'error');
		}
	}

	function openMenu(trigger, b) {
		const items = [{ label: 'View receipt', icon: 'check', onClick: () => openReceipt(b) }];
		if (b.Archived_at) {
			items.push({ label: 'Restore bill', icon: 'check', onClick: () => run({ action: 'restore', Payment_ID: b.Payment_ID }) });
		} else {
			items.push({ label: 'Edit note / re-issue receipt', icon: 'edit', onClick: () => openNote(b) });
			items.push({ sep: true });
			items.push({
				label: 'Archive bill',
				icon: 'trash',
				danger: true,
				onClick: async () => {
					const ok = await CD.confirm({
						title: 'Archive bill #' + b.Payment_ID + '?',
						body: 'It is hidden from the bill list and the customer’s order history, but kept in the database and can be restored.',
						confirmText: 'Archive',
						danger: true,
					});
					if (ok) run({ action: 'archive', Payment_ID: b.Payment_ID });
				},
			});
		}
		CD.menu(trigger, items);
	}

	tbody.addEventListener('click', (ev) => {
		const trigger = ev.target.closest('[data-menu-trigger]');
		if (!trigger) return;
		const b = state.rows.find((x) => String(x.Payment_ID) === trigger.closest('tr').dataset.id);
		if (b) openMenu(trigger, b);
	});

	load();
})();
