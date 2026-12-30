// Plays every level in real Chrome through the real UI, using the solver's inputs.
import { chromium } from 'playwright-core'; import { preview } from 'vite'; import fs from 'fs';
import { LEVELS } from '../src/levels.js'; import { solve } from './solver.js';
const out = process.argv[2] || 'shots'; fs.mkdirSync(out, { recursive: true });
const srv = await preview({ preview: { port: 4179, strictPort: true, host: '127.0.0.1' }, logLevel: 'silent' });
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
let bad = 0; const errs = [];
async function page(q) {
  const c = await br.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2, hasTouch: true }), p = await c.newPage();
  await c.addInitScript(() => { try { const d = JSON.parse(localStorage.tlc || '{}'); d.guest = true; localStorage.tlc = JSON.stringify(d); } catch { /* ignore */ } });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
  await p.goto('http://127.0.0.1:4179/#dev'); await p.waitForFunction(() => window.dev); return p;
}
async function play(ids, q) {
  const p = await page(); 
  if (ids[0] === 0) { await p.screenshot({ path: `${out}/consent.png` }); console.log('gpu:', await p.evaluate(() => { const g = dev.view.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e && g.getParameter(e.UNMASKED_RENDERER_WEBGL); })); }
  if (ids[0] === 0) await p.screenshot({ path: `${out}/home.png` });
  await p.evaluate(q => { dev.save.data.quality = q; dev.view.setQuality(q); }, q);
  for (const i of ids) {
    const r = solve(LEVELS[i]);
    await p.evaluate(([i, inputs]) => { dev.speed = 14; window.k = 0; let waiting = null; const feed = inputs.map(m => m.flatMap(d => Array(20).fill(d)));
      dev.bot = () => { if (waiting === dev.sim) return [0, 0]; const L = feed[window.k]; const t = dev.sim.tick; if (t >= L.length) { if (window.k < feed.length - 1) { waiting = dev.sim; window.k++; queueMicrotask(() => dev.keep()); } return [0, 0]; } return L[t]; }; dev.begin(i); }, [i, r.inputs]);
    await p.waitForFunction(n => window.k === n && dev.sim.hasLoot, r.inputs.length - 1, { timeout: 40000 }).catch(() => {});
    await p.screenshot({ path: `${out}/level${i + 1}.png` });
    const ok = await p.waitForFunction(() => dev.mode === 'end' && dev.sim.state, null, { timeout: 40000 }).then(h => h.jsonValue()).catch(() => 'timeout');
    console.log(ok === 'won' ? 'ok  ' : 'FAIL', 'level', i + 1, ok); if (ok !== 'won') bad++;
    if (i === 0) await p.screenshot({ path: `${out}/win.png` });
  }
  await p.context().close();
}
await Promise.all([play([0, 1, 2, 3, 4, 5], 'high'), play([6, 7, 8, 9], 'medium')]);
console.log('page errors:', [...new Set(errs)].slice(0, 8)); await br.close(); await srv.close(); process.exit(bad || errs.length ? 1 : 0);
