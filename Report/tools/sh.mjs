// Screenshot helpers: drive the local CafeDash site in headless Edge and save PNGs to ../Screenshots
import { launch } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const OUT = resolve(here, '..', 'Screenshots');
mkdirSync(OUT, { recursive: true });
export const BASE = 'http://127.0.0.1:8765/';

// In-page helpers, injected after every navigation.
const LIB = `window.__h = {
	vis(el) { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; },
	scope() {
		const ds = [...document.querySelectorAll('dialog[open], .modal.is-open, .modal.open, .modal[aria-hidden="false"], [role=dialog], .cd-confirm, .confirm')].filter((d) => __h.vis(d));
		return ds.length ? ds[ds.length - 1] : document;
	},
	field(name, root) { root = root || __h.scope(); return [...root.querySelectorAll('[name="' + name + '"]')].find((e) => __h.vis(e) || e.type === 'hidden' || e.type === 'radio' || e.type === 'checkbox') || document.querySelector('[name="' + name + '"]'); },
	fill(map) {
		const miss = [];
		for (const [k, v] of Object.entries(map)) {
			const el = __h.field(k); if (!el) { miss.push(k); continue; }
			if (el.type === 'checkbox') el.checked = !!v;
			else if (el.type === 'radio') { const r = document.querySelector('[name="' + k + '"][value="' + v + '"]'); if (r) r.checked = true; }
			else { const proto = el.tagName === 'SELECT' ? HTMLSelectElement : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, v); }
			el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
		}
		return miss;
	},
	click(text, sel) {
		const root = __h.scope();
		const cand = [...root.querySelectorAll(sel || 'button, a, [role=button], [role=menuitem], label, .btn, summary, li, span[data-action]')].filter(__h.vis);
		const t = text.toLowerCase();
		const el = cand.find((e) => e.innerText.trim().toLowerCase() === t) || cand.find((e) => e.innerText.trim().toLowerCase().includes(t)) || cand.find((e) => (e.getAttribute('aria-label') || e.title || '').toLowerCase().includes(t));
		if (!el) return 'NOT FOUND: ' + text;
		el.scrollIntoView({ block: 'center' }); el.click(); return 'ok';
	},
	submit(sel) { const f = sel ? document.querySelector(sel) : (__h.scope().querySelector('form') || document.querySelector('form')); if (!f) return 'no form'; f.noValidate = true; f.requestSubmit ? f.requestSubmit() : f.submit(); return 'ok'; },
	msgs() { return [...document.querySelectorAll('.toast, .cd-toast, [role=alert], .field-error, .error, .invalid-feedback, .alert, .help.is-error')].filter(__h.vis).map((e) => e.innerText.trim()).filter(Boolean).slice(0, 8); },
};`;

export async function open(w = 1366, h = 768, port = 9340) {
	const p = await launch({ width: w, height: h, scale: 1, port });
	const b = {
		p,
		async go(path, wait = 1500) { await p.goto(BASE + path, wait); await p.eval(LIB); await p.eval(`document.documentElement.style.scrollBehavior='auto'`); return b; },
		async js(expr) { await p.eval('if (!window.__h) {' + LIB + '}'); return p.eval(expr); },
		async fill(map) { const m = await b.js(`__h.fill(${JSON.stringify(map)})`); if (m.length) console.log('  missing fields', m); return b; },
		async click(text, sel, wait = 900) { const r = await b.js(`__h.click(${JSON.stringify(text)}, ${JSON.stringify(sel || '')})`); if (r !== 'ok') console.log('  ' + r); await p.sleep(wait); return b; },
		async submit(sel, wait = 1500) { await b.js(`__h.submit(${JSON.stringify(sel || '')})`); await p.sleep(wait); try { await p.eval(LIB); } catch {} return b; },
		async wait(ms) { await p.sleep(ms); return b; },
		async top() { await p.eval('scrollTo(0,0)'); return b; },
		async scrollTo(sel) { await b.js(`(document.querySelector(${JSON.stringify(sel)})||document.body).scrollIntoView({block:'center'})`); await p.sleep(300); return b; },
		async shot(name, opts = {}) {
			await p.sleep(opts.wait ?? 400);
			await p.shot(join(OUT, name + '.png'), opts.full ? { fullPage: true } : {});
			const m = await b.js('__h.msgs()').catch(() => []);
			console.log('shot', name, m.length ? '| ' + m.join(' | ').replace(/\s+/g, ' ').slice(0, 220) : '');
			return b;
		},
		async loginCustomer(id, pw) { await b.go('auth/login.php'); await b.fill({ identity: id, password: pw }); await b.submit('', 2000); return b; },
		async loginStaff(email, pw) { await b.go('auth/staff_login.php'); await b.fill({ email, password: pw }); await b.submit('', 2000); return b; },
		async logout() { await b.go('auth/logout.php', 800); return b; },
		close: () => p.close(),
	};
	return b;
}
