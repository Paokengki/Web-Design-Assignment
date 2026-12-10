/* Customer order history: filter receipts by order ID / café, payment status and date range (in the browser). */
(function () {
	'use strict';
	const form = document.getElementById('order-filters');
	if (!form) return;
	const cards = [...document.querySelectorAll('.receipt[data-order]')];
	const none = document.getElementById('order-none');
	const count = document.getElementById('order-count');

	function apply() {
		CD.clearErrors(form);
		const q = form.elements.q.value.trim().toLowerCase().replace(/^#/, '');
		const status = form.elements.status.value;
		const from = form.elements.from.value;
		const to = form.elements.to.value;
		if (from && to && from > to) {
			CD.showErrors(form, { to: 'The end date is before the start date.' });
			return;
		}
		let shown = 0;
		cards.forEach((c) => {
			const ok = (!q || c.dataset.order === q || c.dataset.cafe.includes(q))
				&& (!status || c.dataset.status === status)
				&& (!from || c.dataset.date >= from)
				&& (!to || c.dataset.date <= to);
			c.hidden = !ok;
			if (ok) shown++;
		});
		none.hidden = shown > 0;
		count.textContent = `Showing ${shown} of ${cards.length} orders`;
	}

	form.addEventListener('input', apply);
	form.addEventListener('reset', () => setTimeout(apply, 0));
	apply();
})();
