// Screenshots plus frame rate at normal speed, and the app icon.
import { chromium } from 'playwright-core'; import { preview } from 'vite';
import { LEVELS } from '../src/levels.js'; import { solve } from './solver.js';
const out = process.argv[2]; const srv = await preview({ preview: { port: 4181, strictPort: true, host: '127.0.0.1' }, logLevel: 'silent' });
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await (await br.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2, hasTouch: true })).newPage();
p.on('pageerror', e => console.log('ERR', e)); await p.goto('http://127.0.0.1:4181/#dev'); await p.click('[data-act="region-no"]');
for (const [i, q] of [[3, 'low'], [7, 'medium'], [9, 'high']]) {
  const r = solve(LEVELS[i]); await p.evaluate(([i, q, g]) => { dev.save.data.quality = q; dev.view.q = q; dev.bot = () => [0, 0]; dev.begin(i); dev.view.resize(); dev.sim.ghosts.push(...g); dev.view.load(dev.sim); }, [i, q, r.ghosts]);
  const fps = await p.evaluate(() => new Promise(ok => { let n = 0, t0 = performance.now(); const f = t => { n++; t - t0 > 5000 ? ok(n / 5) : requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  console.log('level', i + 1, q, 'fps', fps.toFixed(0)); await p.screenshot({ path: `${out}/look-${q}.png` });
}
// Real touch: the stick must move the thief.
await p.evaluate(() => { dev.bot = null; dev.save.data.quality = 'low'; dev.view.q = 'low'; dev.begin(0); });
const cdp = await p.context().newCDPSession(p), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const x0 = await p.evaluate(() => dev.sim.p.x); await T('touchStart', 200, 300); await T('touchMove', 250, 300); await p.waitForTimeout(700); const x1 = await p.evaluate(() => dev.sim.p.x); await T('touchEnd');
await p.waitForTimeout(150); const x2 = await p.evaluate(() => dev.sim.p.x); await p.waitForTimeout(300); const x3 = await p.evaluate(() => dev.sim.p.x);
console.log('touch moves:', x1 > x0 + 0.5, ' stops on release:', x2 === x3); await p.tap('#commit'); await p.waitForTimeout(200); console.log('ghost button works:', await p.evaluate(() => dev.sim.ghosts.length === 1));
await br.close(); await srv.close();
