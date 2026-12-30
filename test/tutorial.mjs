// Plays the first-run tutorial like a new player, on a touch phone, and checks every step.
import { chromium } from 'playwright-core'; import { preview } from 'vite'; import fs from 'fs';
const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const srv = await preview({ preview: { port: 4183, strictPort: true, host: '127.0.0.1' }, logLevel: 'silent' });
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const ctx = await br.newContext({ viewport: { width: 740, height: 340 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.tlc || '{}'); d.guest = true; localStorage.tlc = JSON.stringify(d); } catch { /* ignore */ } });
const p = await ctx.newPage(); p.setDefaultTimeout(12000);
let bad = 0; const ok = (c, n) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad++; }; p.on('pageerror', e => ok(false, String(e))); p.on('console', m => ['error', 'warning'].includes(m.type()) && ok(false, m.text()));
const st = () => p.evaluate(() => ({ tut: dev.tut, tick: dev.sim.tick, mode: dev.mode, g: dev.sim.ghosts.length })), act = a => p.click(`[data-act="${a}"]`), shot = n => out && p.screenshot({ path: `${out}/${n}.png` });
const tap = async s => { const b = await p.locator(s).boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
const walk = (x, y) => p.evaluate(([x, y]) => new Promise(done => { const end = () => { clearInterval(e); dev.bot = () => [0, 0]; done(); }, e = setInterval(() => dev.mode === 'end' && end(), 30); dev.bot = () => { const q = dev.sim.p, dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy); if (d < 0.1) { end(); return [0, 0]; } return [dx / d, dy / d]; }; }), [x, y]);
await p.goto('http://127.0.0.1:4183/#dev', { timeout: 20000 }); await p.waitForFunction(() => window.dev);
for (const a of ['help', 'levels', 'settings']) { await act(a); const f = await p.evaluate(() => { const b = document.querySelector('.box').getBoundingClientRect(); return { mid: Math.abs((b.left + b.right) / 2 - innerWidth / 2) < 3, fit: b.height <= innerHeight }; }); ok(f.mid, a + ' box is centred'); console.log('     fits without scrolling:', f.fit); await shot('small-' + a); await act('home'); }
await act('play'); await p.waitForTimeout(700); let s = await st(); ok(s.tut === 0 && s.tick === 0, 'time waits while the player reads'); await tap('#redo'); ok(await p.locator('#commit').isHidden(), 'ghost button hidden until its step');
await walk(3.6, 3); ok((await st()).tut === 1, 'moving'); await shot('step2'); await walk(2, 6); ok((await st()).tut === 2, 'plate'); await walk(3.5, 5); ok((await st()).tut === 1, 'leaving the plate goes back a step'); await walk(2, 6);
await p.click('#pause'); await act('settings'); await act('pause'); await act('resume'); ok((await st()).tut === 2 && await p.locator('#coach').isVisible(), 'tutorial survives pause and settings');
await tap('#commit'); await p.waitForTimeout(300); s = await st(); ok(s.tut === 3 && s.g === 1, 'ghost made'); await p.evaluate(() => { dev.sim.tick = 1790; }); await p.waitForTimeout(500); s = await st(); ok(s.mode === 'play' && s.g === 1 && s.tut === 3, 'running out of time keeps the ghost'); await p.waitForTimeout(2500);
await walk(4.6, 4); await walk(7.2, 4); ok((await st()).tut === 4, 'door'); await walk(12, 4); ok((await st()).tut === 5, 'treasure'); await shot('step6'); await walk(4.6, 4); await walk(2, 2); s = await st(); ok(s.mode === 'end' && await p.evaluate(() => dev.save.data.tut && dev.save.data.stars[0] === 3), 'won and remembered');
await act('next'); ok((await st()).mode === 'intro', 'new-thing card before level 2'); await shot('card'); await act('start'); ok((await st()).mode === 'play', 'level 2 starts');
await br.close(); await srv.close(); process.exit(bad ? 1 : 0);
