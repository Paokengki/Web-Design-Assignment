/* Loaded on every control-panel page: keeps the current menu link in view, and the "My account" password change. */
(function () {
	'use strict';
	// The sidebar menu scrolls when zoomed in, so make sure the page you are on is visible in it.
	const nav = document.querySelector('.side-nav');
	const current = nav && nav.querySelector('a.is-active');
	if (current && nav.scrollHeight > nav.clientHeight) {
		nav.scrollTop = current.offsetTop - nav.offsetTop - (nav.clientHeight - current.offsetHeight) / 2;
	}

	const form = document.getElementById('account-form');
	if (!form) return;
	CD.ajaxForm(form, 'api/admin/account.php', {
		onSuccess: () => {
			form.reset();
			form.querySelector('[data-strength]').dispatchEvent(new Event('input'));
			CD.modal.close('account-modal');
			CD.toast('Password updated');
		},
	});
})();
