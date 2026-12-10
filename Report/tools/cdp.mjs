// Minimal Chrome DevTools Protocol driver for Microsoft Edge (headless) — no npm packages needed.
// Used to render the report diagrams to PNG and to capture screenshots of the local CafeDash site.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ width = 1366, height = 900, scale = 1, port = 9333 } = {}) {
	const profile = mkdtempSync(join(tmpdir(), 'edge-report-'));
	const proc = spawn(EDGE, [
		'--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
		'--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars',
		'--force-color-profile=srgb', `--window-size=${width},${height}`, 'about:blank',
	], { stdio: 'ignore' });

	let target;
	for (let i = 0; i < 60 && !target; i++) {
		await sleep(250);
		try {
			const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
			target = list.find((t) => t.type === 'page');
		} catch { /* not up yet */ }
	}
	if (!target) throw new Error('Edge did not start');

	const ws = new WebSocket(target.webSocketDebuggerUrl);
	await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
	let id = 0;
	const pending = new Map();
	const listeners = [];
	ws.onmessage = (ev) => {
		const msg = JSON.parse(ev.data);
		if (msg.id && pending.has(msg.id)) {
			const { res, rej } = pending.get(msg.id);
			pending.delete(msg.id);
			msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
		} else if (msg.method) {
			listeners.forEach((l) => l(msg));
		}
	};
	const send = (method, params = {}) => new Promise((res, rej) => {
		const mid = ++id;
		pending.set(mid, { res, rej });
		ws.send(JSON.stringify({ id: mid, method, params }));
	});

	await send('Page.enable');
	await send('Runtime.enable');
	await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
	await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

	const page = {
		send,
		width, height, scale,
		async goto(url, wait = 1200) {
			const loaded = new Promise((res) => {
				const l = (m) => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(l), 1); res(); } };
				listeners.push(l);
			});
			await send('Page.navigate', { url });
			await Promise.race([loaded, sleep(15000)]);
			await sleep(wait);
		},
		async eval(expr) {
			const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
			if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
			return r.result.value;
		},
		async setViewport(w, h, s = scale) {
			page.width = w; page.height = h;
			await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: s, mobile: false });
		},
		/** Screenshot. clip = {x,y,width,height} in CSS px, or fullPage: true. */
		async shot(file, { clip, fullPage } = {}) {
			let params = { format: 'png', captureBeyondViewport: !!fullPage || !!clip };
			if (fullPage) {
				const h = await page.eval('Math.ceil(document.documentElement.scrollHeight)');
				params.clip = { x: 0, y: 0, width: page.width, height: Math.min(h, 12000), scale: 1 };
			} else if (clip) {
				params.clip = { ...clip, scale: 1 };
			}
			const r = await send('Page.captureScreenshot', params);
			writeFileSync(file, Buffer.from(r.data, 'base64'));
		},
		sleep,
	};

	page.close = async () => {
		try { await send('Browser.close'); } catch { /* already closing */ }
		ws.close();
		await sleep(500);
		try { proc.kill(); } catch { /* gone */ }
		try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked files are fine */ }
	};
	return page;
}
