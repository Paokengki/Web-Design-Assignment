/* Feedback inbox (admin): list, search, All/Unread filter, read a message, mark unread, delete, reply by email. */
(function () {
	'use strict';
	const { api, esc, icon, toast } = CD;
	const API = 'api/admin/feedback.php';

	const list = document.getElementById('fb-items');
	const reader = document.getElementById('fb-read');
	const search = document.getElementById('fb-q');
	const pill = document.getElementById('unread-pill');
	const filterBtns = document.querySelectorAll('[data-filter]');
	const EMPTY_READER = reader.innerHTML;

	let rows = [];
	let filter = '';
	let activeId = 0;
	let requestId = 0;

	/* ---------------------------------------------- helpers */
	const when = (s) => new Date(String(s).replace(' ', 'T'));
	const shortDate = (s) => {
		const d = when(s);
		return d.toDateString() === new Date().toDateString()
			? d.toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' })
			: d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
	};
	const longDate = (s) => when(s).toLocaleString('en-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
	const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
	const isUnread = (r) => Number(r.Is_read) === 0;

	/** Unread count in the page title pill and the sidebar badge. */
	function showUnread(n) {
		pill.hidden = !n;
		pill.textContent = `${n} unread`;
		const link = document.querySelector('.side-nav a[href$="admin/feedback.php"]');
		if (!link) return;
		let badge = link.querySelector('[data-unread]');
		if (!badge && n) {
			badge = document.createElement('b');
			badge.className = 'side-badge';
			badge.dataset.unread = '';
			link.appendChild(badge);
		}
		if (badge) {
			badge.textContent = n;
			badge.hidden = !n;
		}
	}

	/* ---------------------------------------------- list */
	function itemHtml(r) {
		const id = Number(r.id);
		return `
		<button type="button" class="inbox-item${isUnread(r) ? ' is-unread' : ''}${id === activeId ? ' is-active' : ''}" data-id="${id}" role="option" aria-selected="${id === activeId}">
			<span class="inbox-dot" aria-hidden="true"></span>
			<span class="inbox-main"><strong>${esc(r.name)}</strong><small>${esc(r.message)}</small></span>
			<time datetime="${esc(r.created_at)}">${esc(shortDate(r.created_at))}</time>
		</button>`;
	}

	function renderList(animate) {
		list.innerHTML = rows.length
			? rows.map(itemHtml).join('')
			: `<div class="empty">${filter === 'unread' ? 'No unread feedback.' : search.value.trim() ? 'No messages match your search.' : 'No feedback yet.'}</div>`;
		if (animate) CD.stagger(list.children);
	}

	async function load(animate = true) {
		const id = ++requestId;
		try {
			const data = await api(API, { action: 'list', q: search.value.trim(), filter });
			if (id !== requestId) return; // a newer search already started
			rows = data.rows || [];
			renderList(animate);
			showUnread(Number(data.unread) || 0);
		} catch (err) {
			list.innerHTML = '<div class="empty">Could not load feedback.</div>';
			toast(err.message, 'error');
		}
	}

	/* ---------------------------------------------- reader */
	function renderReader(r) {
		if (!r) {
			reader.innerHTML = EMPTY_READER;
			return;
		}
		const subject = encodeURIComponent('Re: your CafeDash feedback');
		reader.innerHTML = `
			<div class="read-head">
				<span class="avatar">${esc(initials(r.name))}</span>
				<div style="min-width:0">
					<h2>${esc(r.name)}</h2>
					<small class="tiny">${esc(longDate(r.created_at))}</small>
				</div>
			</div>
			<dl class="read-meta">
				<dt>Email</dt><dd><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></dd>
				${r.phone ? `<dt>Phone</dt><dd><a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></dd>` : ''}
			</dl>
			<div class="read-body">${esc(r.message).replace(/\n/g, '<br>')}</div>
			<div class="read-actions">
				<a class="btn btn-primary btn-sm" href="mailto:${esc(r.email)}?subject=${subject}">Reply by email</a>
				<button type="button" class="btn btn-ghost btn-sm" data-act="unread">Mark as unread</button>
				<button type="button" class="btn btn-ghost btn-sm" data-act="delete" style="margin-left:auto">${icon('trash')} Delete</button>
			</div>`;
	}

	async function open(id) {
		const r = rows.find((x) => Number(x.id) === id);
		if (!r) return;
		activeId = id;
		renderReader(r);
		if (isUnread(r)) {
			try {
				const data = await api(API, { action: 'read', id });
				r.Is_read = 1;
				showUnread(Number(data.unread) || 0);
				if (filter === 'unread') rows = rows.filter((x) => Number(x.id) !== id);
			} catch (err) {
				toast(err.message, 'error');
			}
		}
		renderList(false);
	}

	async function markUnread() {
		const r = rows.find((x) => Number(x.id) === activeId);
		if (!r) return;
		try {
			const data = await api(API, { action: 'unread', id: activeId });
			r.Is_read = 0;
			showUnread(Number(data.unread) || 0);
			activeId = 0;
			renderReader(null);
			renderList(false);
			toast('Marked as unread', 'info');
		} catch (err) {
			toast(err.message, 'error');
		}
	}

	async function remove() {
		const r = rows.find((x) => Number(x.id) === activeId);
		if (!r) return;
		const ok = await CD.confirm({
			title: 'Delete this feedback?',
			body: `The message from ${esc(r.name)} will be removed permanently.`,
			confirmText: 'Delete',
			danger: true,
		});
		if (!ok) return;
		try {
			const data = await api(API, { action: 'delete', id: activeId });
			rows = rows.filter((x) => Number(x.id) !== activeId);
			activeId = 0;
			renderReader(null);
			renderList(false);
			showUnread(Number(data.unread) || 0);
			toast('Feedback deleted');
		} catch (err) {
			toast(err.message, 'error');
		}
	}

	/* ---------------------------------------------- events */
	list.addEventListener('click', (ev) => {
		const item = ev.target.closest('.inbox-item');
		if (item) open(Number(item.dataset.id));
	});
	reader.addEventListener('click', (ev) => {
		const act = ev.target.closest('[data-act]')?.dataset.act;
		if (act === 'unread') markUnread();
		if (act === 'delete') remove();
	});
	let timer;
	search.addEventListener('input', () => {
		clearTimeout(timer);
		timer = setTimeout(() => load(false), 250);
	});
	filterBtns.forEach((btn) =>
		btn.addEventListener('click', () => {
			filter = btn.dataset.filter;
			filterBtns.forEach((b) => {
				b.classList.toggle('is-active', b === btn);
				b.setAttribute('aria-checked', String(b === btn));
			});
			load();
		}),
	);

	load();
})();
