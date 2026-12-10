// Render Mermaid diagrams to PNG with headless Edge.
// Usage: node render.mjs <diagram-module.mjs> [nameFilter]
// The module default-exports [{ name, code, width?, theme? }]. PNGs go to ../Diagrams/<name>.png
import { launch } from './cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '..', 'Diagrams');
mkdirSync(outDir, { recursive: true });

const mod = await import(pathToFileURL(resolve(process.argv[2])).href);
const filter = process.argv[3] ? new RegExp(process.argv[3]) : null;
const list = mod.default.filter((d) => !filter || filter.test(d.name));

const page = await launch({ width: 1600, height: 1200, scale: 2, port: 9334 });
const html = join(here, '_render.html');
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

for (const d of list) {
	const width = d.width || 1500;
	writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8">
<style>
  body { margin: 0; background: #fff; font-family: Arial, Helvetica, sans-serif; }
  #wrap { display: inline-block; padding: 24px; background: #fff; }
  #wrap svg { max-width: none !important; }
  ${d.css || ''}
</style></head><body><div id="wrap">${d.blocks
	? `<div style="display:grid;grid-template-columns:repeat(${d.cols || 3},auto);gap:${d.gap || 28}px;align-items:center">${d.blocks.map((b) => `<div style="border:1.5px dashed #aaa;padding:10px;display:flex;justify-content:center"><pre class="mermaid">${esc(b)}</pre></div>`).join('')}</div>${d.legend ? `<div style="font-size:17px;margin-top:14px">${d.legend}</div>` : ''}`
	: `<pre class="mermaid">${esc(d.code)}</pre>`}</div>
${d.elk
	? `<script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@12.4.1/dist/mermaid.esm.min.mjs';
  import elk from 'https://cdn.jsdelivr.net/npm/@mermaid-js/layout-elk@1.0.2/dist/mermaid-layout-elk.esm.min.mjs';
  mermaid.registerLayoutLoaders(elk);`
	: `<script src="https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js"></script>
<script>`}
  mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme: 'base', ${d.elk ? `layout: 'elk', elk: { mergeEdges: false, nodePlacementStrategy: '${d.elk}' },` : ''}
    themeVariables: { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '${d.fontSize || 18}px', primaryColor: '#ffffff', primaryBorderColor: '#222222', lineColor: '#222222', primaryTextColor: '#111111', edgeLabelBackground: '#ffffff', tertiaryColor: '#ffffff' },
    flowchart: { htmlLabels: true, curve: '${d.curve || 'basis'}', nodeSpacing: ${d.nodeSpacing || 50}, rankSpacing: ${d.rankSpacing || 60}, padding: 12, subGraphTitleMargin: { top: 8, bottom: 22 }, wrappingWidth: ${d.wrap || 220} },
    er: { fontSize: ${d.fontSize || 18}, useMaxWidth: false }, class: { useMaxWidth: false }, maxTextSize: 200000 });
  mermaid.run({ querySelector: '.mermaid' }).then(() => {
    document.querySelectorAll('#wrap svg').forEach((svg) => {
      const vb = svg.viewBox.baseVal;
      svg.setAttribute('width', vb.width); svg.setAttribute('height', vb.height); svg.style.maxWidth = 'none';
      // Gane & Sarson data store: open on the right, with a divider after the store ID (D1, D2 ...)
      svg.querySelectorAll('g.node.store').forEach((g) => {
        const r = g.querySelector('rect'); if (!r) return;
        const w = +r.getAttribute('width'), h = +r.getAttribute('height'), x = +r.getAttribute('x'), y = +r.getAttribute('y');
        r.setAttribute('stroke-dasharray', w + ' ' + h + ' ' + (w + h));
        const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const sid = g.querySelector('.sid');
        const rb = r.getBoundingClientRect();
        const k = w / rb.width; // screen px -> svg units
        const dx = sid ? x + (sid.getBoundingClientRect().right - rb.left) * k + 10 : x + 46;
        ln.setAttribute('x1', dx); ln.setAttribute('x2', dx); ln.setAttribute('y1', y); ln.setAttribute('y2', y + h);
        ln.setAttribute('stroke', '#222'); ln.setAttribute('stroke-width', '1.6');
        r.parentNode.insertBefore(ln, r.nextSibling);
      });
      ${d.post || ''}
    });
    window.__done = true; }).catch((e) => { window.__err = String(e); });
</script></body></html>`);
	await page.setViewport(width, 1000, 2);
	await page.goto(pathToFileURL(html).href, 300);
	let ok = false;
	for (let i = 0; i < 80 && !ok; i++) {
		await page.sleep(150);
		const st = await page.eval('window.__err || (window.__done ? "ok" : "")');
		if (st === 'ok') ok = true;
		else if (st) { console.error(d.name, 'ERROR', st); break; }
	}
	if (!ok) continue;
	const box = await page.eval(`(() => { const r = document.getElementById('wrap').getBoundingClientRect(); return { x: r.x, y: r.y, width: Math.ceil(r.width), height: Math.ceil(r.height) }; })()`);
	if (box.width > width) { await page.setViewport(box.width + 10, 1000, 2); }
	const file = join(outDir, d.name + '.png');
	await page.shot(file, { clip: box });
	console.log('saved', d.name, box.width + 'x' + box.height);
}
await page.close();
