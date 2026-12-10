/* Module 1 — Customer dashboard: address CRUD, contact info, password, deactivate. */
(function () {
	'use strict';
	const { api, esc, icon, toast, modal } = CD;
	const ADDR_API = 'api/customer/addresses.php';
	const ACCOUNT_API = 'api/customer/account.php';

	/* ---------------------------------------------- loyalty bar */
	const loyaltyEl = document.querySelector('[data-loyalty]');
	if (loyaltyEl) {
		const { progress } = JSON.parse(loyaltyEl.dataset.loyalty);
		const bar = loyaltyEl.querySelector('.progress i');
		if (window.gsap && !CD.reduced) gsap.to(bar, { width: progress + '%', duration: 1.6, ease: 'expo.out', delay: 0.3 });
		else bar.style.width = progress + '%';
	}

	/* ---------------------------------------------- addresses */
	const grid = document.getElementById('address-grid');
	const form = document.getElementById('address-form');
	let addresses = JSON.parse(document.getElementById('address-data').textContent || '[]');

	const fullAddress = (a) =>
		[a.Line1, a.Line2, [a.Postcode, a.City].filter((v) => v && v !== '-').join(' '), a.State !== '-' ? a.State : '']
			.filter(Boolean)
			.map(esc)
			.join('<br>');

	function render(animate) {
		grid.innerHTML =
			addresses
				.map(
					(a) => `
				<article class="address ${+a.Is_default ? 'is-default' : ''}" data-id="${a.Address_ID}">
					<h4>${esc(a.Label)} ${+a.Is_default ? '<span class="pill pill-amber">Default</span>' : ''}</h4>
					<p><strong>${esc(a.Recipient)}</strong> · ${esc(a.Phone)}<br>${fullAddress(a)}</p>
					<div class="address-actions">
						<button class="icon-btn" data-act="edit" title="Edit" aria-label="Edit address">${icon('edit')}</button>
						${+a.Is_default ? '' : `<button class="icon-btn" data-act="default" title="Make default" aria-label="Make default">${icon('star')}</button>`}
						<button class="icon-btn danger" data-act="delete" title="Delete" aria-label="Delete address">${icon('trash')}</button>
					</div>
				</article>`
				)
				.join('') +
			`<button class="address-add" data-address-new type="button">
				<span><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>
				<span>Add address</span>
			</button>`;
		if (animate) CD.stagger(grid.children);
	}

	function openForm(a) {
		CD.clearErrors(form);
		form.reset();
		const editing = !!a;
		form.elements.action.value = editing ? 'update' : 'create';
		document.getElementById('address-title').textContent = editing ? 'Edit address' : 'Add address';
		// Clear GPS fields and status when opening the form.
		form.elements.Latitude.value = '';
		form.elements.Longitude.value = '';
		const gpsStatus = document.getElementById('gps-status');
		if (gpsStatus) gpsStatus.textContent = '';
		if (editing) {
			// migrated rows used "-" placeholders; show them as empty so the user fills them in
			const clean = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v === '-' ? '' : v]));
			CD.fillForm(form, clean);
			// If existing coordinates are present, show their status.
			if (a.Latitude && a.Longitude) {
				if (gpsStatus) gpsStatus.textContent = 'Map location saved.';
			}
		} else {
			form.elements.Address_ID.value = '';
			form.elements.State.value = 'Kuala Lumpur';
			form.elements.Is_default.checked = addresses.length === 0;
		}
		modal.open('address-modal');
		addrMap.show(editing && a.Latitude && a.Longitude ? [+a.Latitude, +a.Longitude] : null);
	}

	document.addEventListener('click', async (ev) => {
		if (ev.target.closest('[data-address-new]')) return openForm(null);

		const btn = ev.target.closest('.address [data-act]');
		if (!btn) return;
		const card = btn.closest('.address');
		const a = addresses.find((x) => String(x.Address_ID) === card.dataset.id);
		const act = btn.dataset.act;

		if (act === 'edit') return openForm(a);

		if (act === 'default') {
			try {
				addresses = await api(ADDR_API, { action: 'set_default', Address_ID: a.Address_ID });
				render(true);
				toast(`${a.Label} is now your default address`);
			} catch (err) {
				toast(err.message, 'error');
			}
		}

		if (act === 'delete') {
			const ok = await CD.confirm({
				title: 'Delete this address?',
				body: `${esc(a.Label)} — ${esc(a.Line1)}`,
				confirmText: 'Delete',
				danger: true,
			});
			if (!ok) return;
			try {
				if (window.gsap && !CD.reduced) await gsap.to(card, { scale: 0.9, opacity: 0, duration: 0.25 });
				addresses = await api(ADDR_API, { action: 'delete', Address_ID: a.Address_ID });
				render(false);
				toast('Address deleted');
			} catch (err) {
				render(false);
				toast(err.message, 'error');
			}
		}
	});

	/* ---------------------------------------------- map + "Use My Location" */
	const gpsBtn = document.getElementById('gps-btn');
	const gpsStatus = document.getElementById('gps-status');
	const setStatus = (msg, isError) => {
		gpsStatus.textContent = msg;
		gpsStatus.style.color = isError ? 'var(--danger, #f87171)' : '';
		gpsStatus.style.opacity = isError ? '1' : '.6';
	};

	// The <select> lists these names; OpenStreetMap sometimes uses other spellings.
	const STATE_ALIASES = {
		'federal territory of kuala lumpur': 'Kuala Lumpur', 'wilayah persekutuan kuala lumpur': 'Kuala Lumpur',
		'federal territory of putrajaya': 'Putrajaya', 'wilayah persekutuan putrajaya': 'Putrajaya',
		'federal territory of labuan': 'Labuan', 'wilayah persekutuan labuan': 'Labuan',
		'pulau pinang': 'Penang', 'malacca': 'Melaka', 'johore': 'Johor',
	};
	function matchState(...names) {
		const options = [...form.elements.State.options].map((o) => o.value);
		for (const raw of names) {
			if (!raw) continue;
			const n = raw.toLowerCase().trim();
			const hit = STATE_ALIASES[n] || options.find((o) => o.toLowerCase() === n) || options.find((o) => n.includes(o.toLowerCase()));
			if (hit) return hit;
		}
		return null;
	}

	const addrMap = (() => {
		const el = document.getElementById('address-map');
		const DEFAULT = [3.0733, 101.583]; // Subang Jaya, same as the tracking map
		let map = null;
		let pin = null;
		let lookupId = 0;

		function setPoint(lat, lng) {
			form.elements.Latitude.value = lat.toFixed(7);
			form.elements.Longitude.value = lng.toFixed(7);
		}

		function placePin(lat, lng, zoom) {
			if (!map) return;
			if (!pin) {
				pin = L.marker([lat, lng], { draggable: true, autoPan: true, title: 'Delivery point' }).addTo(map);
				pin.on('dragend', () => {
					const p = pin.getLatLng();
					setPoint(p.lat, p.lng);
					fillFrom(p.lat, p.lng);
				});
			} else {
				pin.setLatLng([lat, lng]);
			}
			map.setView([lat, lng], zoom || Math.max(map.getZoom(), 17));
			setPoint(lat, lng);
		}

		// Reverse lookup (OpenStreetMap Nominatim): coordinates → address fields.
		async function fillFrom(lat, lng) {
			const id = ++lookupId;
			setStatus('Finding the address…');
			try {
				const q = new URLSearchParams({ format: 'jsonv2', lat, lon: lng, zoom: 18, addressdetails: 1, 'accept-language': 'en' });
				const res = await fetch('https://nominatim.openstreetmap.org/reverse?' + q, { headers: { Accept: 'application/json' } });
				if (!res.ok) throw new Error('HTTP ' + res.status);
				const data = await res.json();
				if (id !== lookupId) return; // a newer pin position won
				const ad = data.address || {};
				if (!data.address) throw new Error('no address');
				const street = [ad.house_number, ad.road].filter(Boolean).join(' ');
				const area = ad.neighbourhood || ad.residential || ad.quarter || ad.suburb || '';
				const line1 = [ad.building || ad.amenity || ad.shop || '', street || area].filter(Boolean).join(', ')
					|| (data.display_name || '').split(',').slice(0, 2).join(',').trim();
				// Malaysian cities often come back as their council ("Subang Jaya City Council", "Majlis Bandaraya Petaling Jaya")
				const city = (ad.city || ad.town || ad.village || ad.municipality || ad.suburb || ad.county || '')
					.replace(/\s+(City|Municipal|District)\s+Council$/i, '')
					.replace(/^Majlis\s+(Bandaraya|Perbandaran|Daerah)\s+/i, '')
					.trim();
				const set = (name, value) => {
					if (!value) return;
					form.elements[name].value = value;
					form.elements[name].dispatchEvent(new Event('input', { bubbles: true }));
				};
				set('Line1', line1);
				form.elements.Line2.value = street && area && !line1.includes(area) ? area : '';
				set('City', city);
				set('Postcode', (ad.postcode || '').replace(/\s/g, ''));
				const state = matchState(ad.state, ad.city, ad.region, ad.territory);
				if (state) form.elements.State.value = state;
				setStatus('Address filled in from the map. Check it before saving.');
			} catch (e) {
				if (id !== lookupId) return;
				setStatus('Pin saved, but the address lookup failed. Please type the address.', true);
			}
		}

		function ensure() {
			if (map || !window.L) return !!map;
			map = L.map(el, { zoomControl: true, attributionControl: true }).setView(DEFAULT, 13);
			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
				maxZoom: 19,
				attribution: '&copy; OpenStreetMap contributors',
			}).addTo(map);
			map.on('click', (ev) => {
				placePin(ev.latlng.lat, ev.latlng.lng);
				fillFrom(ev.latlng.lat, ev.latlng.lng);
			});
			return true;
		}

		return {
			// Called each time the form opens: a saved point gets its pin, a new address starts empty.
			show(point) {
				lookupId++;
				if (!ensure()) {
					el.innerHTML = '<p class="tiny" style="padding:12px;opacity:.7;">The map could not load. You can still type the address.</p>';
					return;
				}
				if (pin) { map.removeLayer(pin); pin = null; }
				// the modal animates open; measure the map once it has its real size
				setTimeout(() => {
					map.invalidateSize();
					if (point) placePin(point[0], point[1], 17);
					else map.setView(DEFAULT, 13);
				}, 250);
			},
			locate() {
				if (!window.isSecureContext) return setStatus('Location only works on a secure (https://) page.', true);
				if (!navigator.geolocation) return setStatus('Your browser does not support location.', true);
				ensure();
				setStatus('Asking your browser for your location…');
				gpsBtn.disabled = true;
				navigator.geolocation.getCurrentPosition(
					(pos) => {
						gpsBtn.disabled = false;
						const { latitude: lat, longitude: lng } = pos.coords;
						if (map) {
							map.invalidateSize();
							placePin(lat, lng, 17);
						} else {
							setPoint(lat, lng);
						}
						fillFrom(lat, lng);
					},
					(err) => {
						gpsBtn.disabled = false;
						const msgs = {
							1: 'Location permission was blocked. Allow location for this site in your browser (the icon left of the address bar), then try again.',
							2: 'Your location could not be found. Tap the map to place the pin instead.',
							3: 'Finding your location took too long. Try again, or tap the map to place the pin.',
						};
						setStatus(msgs[err.code] || 'Could not get your location.', true);
					},
					{ enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
				);
			},
		};
	})();

	gpsBtn.addEventListener('click', () => addrMap.locate());

	CD.ajaxForm(form, ADDR_API, {
		onSuccess: (list) => {
			const wasEdit = form.elements.action.value === 'update';
			addresses = Array.isArray(list) ? list : (list?.addresses || []);
			modal.close('address-modal');
			render(true);
			const msg = (list && list._message) || (wasEdit ? 'Address updated' : 'Address added');
			toast(msg);
		},
	});

	render(false);

	/* ---------------------------------------------- contact info */
	CD.ajaxForm(document.getElementById('contact-form'), ACCOUNT_API, {
		onSuccess: (data) => {
			Object.entries(data).forEach(([k, v]) =>
				document.querySelectorAll(`[data-bind="${k}"]`).forEach((el) => (el.textContent = v || '—'))
			);
			modal.close('contact-modal');
			toast('Contact info saved');
		},
	});

	/* ---------------------------------------------- password */
	const pwForm = document.getElementById('password-form');
	CD.ajaxForm(pwForm, ACCOUNT_API, {
		onSuccess: () => {
			pwForm.reset();
			pwForm.querySelector('[data-strength]').dispatchEvent(new Event('input'));
			modal.close('password-modal');
			toast('Password updated');
		},
	});

	/* ---------------------------------------------- deactivate (soft delete) */
	const toggle = document.getElementById('deactivate-toggle');
	toggle.addEventListener('change', async () => {
		if (!toggle.checked) return;
		const password = await CD.confirm({
			title: 'Deactivate your account?',
			body: 'You will be signed out and won’t be able to sign in again until support restores it. Enter your password to confirm.',
			confirmText: 'Deactivate',
			danger: true,
			input: { label: 'Password', type: 'password', autocomplete: 'current-password' },
		});
		if (!password) {
			toggle.checked = false;
			return;
		}
		try {
			const data = await api(ACCOUNT_API, { action: 'deactivate', password });
			toast('Account deactivated. Goodbye for now.', 'info');
			setTimeout(() => (location.href = data.redirect), 1200);
		} catch (err) {
			toggle.checked = false;
			toast(err.message, 'error');
		}
	});
})();

/* Avatar upload: instant preview, then save to User.Profile_Image. */
(function () {
	'use strict';
	const input = document.getElementById('avatar-input');
	if (!input) return;
	const preview = document.getElementById('avatar-preview');
	input.addEventListener('change', async () => {
		const file = input.files[0];
		if (!file) return;
		if (file.size > 3 * 1024 * 1024) return CD.toast('Image must be under 3 MB.', 'error');
		const before = preview.innerHTML;
		preview.innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`;
		preview.classList.add('is-uploading');
		const fd = new FormData();
		fd.append('action', 'avatar');
		fd.append('avatar', file);
		try {
			const { url } = await CD.api('api/customer/account.php', fd);
			document.querySelectorAll('.nav-avatar .avatar').forEach((a) => (a.innerHTML = `<img src="${CD.esc(url)}" alt="">`));
			CD.toast('Profile photo updated');
		} catch (err) {
			preview.innerHTML = before;
			CD.toast(err.message, 'error');
		} finally {
			preview.classList.remove('is-uploading');
			input.value = '';
		}
	});
})();
