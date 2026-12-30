// The real game in Chrome against the real server code: play as guest, make an account with a located area,
// set a record, see it on the board, log out and back in, send a suggestion, delete the account, check the admin page.
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { build } from 'vite'; import { fakeRedis } from './fake-redis.mjs'; import { LEVELS } from '../src/levels.js'; import { solve } from './solver.js';
const out = process.argv[2], dist = path.join(out, 'dist'); fs.mkdirSync(out, { recursive: true }); process.env.VITE_API_URL = '/api'; await build({ logLevel: 'error', build: { outDir: dist, emptyOutDir: true } });
const redis = await fakeRedis(), api = {}; for (const n of ['records', 'ideas', 'region', 'account', 'logs']) api[n] = await import(`../api/${n}.js`);
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer(async (q, s) => { const u = new URL(q.url, 'http://127.0.0.1:4184'), m = u.pathname.match(/^\/api\/(\w+)$/); if (m) { let b = ''; for await (const c of q) b += c; const r = await api[m[1]][q.method](new Request(u, { method: q.method, headers: { ...q.headers, 'x-forwarded-for': '198.51.100.5' }, ...(q.method === 'POST' && { body: b }) })); s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(await r.text()); } const f = path.join(dist, u.pathname === '/' ? 'index.html' : u.pathname); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
await new Promise(ok => srv.listen(4184, '127.0.0.1', ok));
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const ctx = await br.newContext({ viewport: { width: 740, height: 340 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, permissions: ['geolocation'], geolocation: { latitude: 31.46789, longitude: 74.26543 } });
await ctx.route(/bigdatacloud\.net/, r => r.fulfill({ json: { locality: 'Johar Town', city: 'Lahore', principalSubdivision: 'Punjab', countryName: 'Pakistan' } }));
const p = await ctx.newPage(); p.setDefaultTimeout(12000);
let bad = 0; const ok = (c, n) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad++; }; p.on('pageerror', e => ok(false, String(e)));
const act = a => p.click(`[data-act="${a}"]`), shot = async n => { await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${n}.png` }); }, fill = (s, v) => p.fill(s, v);
const win = async () => { const r = solve(LEVELS[0]); await p.evaluate(inputs => { dev.speed = 10; let k = 0, w = null; const f = inputs.map(m => m.flatMap(d => Array(20).fill(d))); dev.bot = () => { if (w === dev.sim) return [0, 0]; const i = dev.sim.tick; if (i >= f[k].length) { if (k < f.length - 1) { w = dev.sim; k++; queueMicrotask(() => dev.keep()); } return [0, 0]; } return f[k][i]; }; dev.begin(0); }, r.inputs); await p.waitForFunction(() => dev.mode === 'end' && dev.sim.state === 'won'); };

await p.goto('http://127.0.0.1:4184/#dev', { timeout: 20000 }); await p.waitForFunction(() => window.dev); await act('guest'); await shot('home');
ok(await p.evaluate(() => document.querySelector('.box').getBoundingClientRect().height <= innerHeight), 'home fits a small phone');
await win(); await p.waitForTimeout(1300); ok(!redis.db.accts, 'a guest win sends nothing online'); await shot('win');
// Make an account, filling the area from GPS.
await act('account'); await shot('signup'); ok(await p.locator('#em').isVisible(), 'signup asks for an email, password and name');
await fill('#em', 'amish@test.com'); await fill('#pw', 'chor123'); await fill('#nm', 'Amish'); await act('do-signup');
await p.waitForSelector('[data-act="consent-yes"]'); ok(true, 'consent screen shown after signup'); await shot('consent');
ok(!redis.db['acct:u_1'].area, 'no location stored until the player agrees');
ok(!JSON.stringify(redis.db).includes('chor123'), 'password is not stored as text');
await act('consent-yes'); await p.waitForSelector('#board'); await p.waitForFunction(() => dev.save.data.located === 'yes');
ok(redis.db['acct:u_1'].lat === '31.47', 'after consent, coarse coordinates are stored, never the exact point');
ok(redis.db['acct:u_1'].area.includes('Johar Town'), 'area name came from the location, no typing');
await win(); await p.waitForFunction(() => /1/.test(document.getElementById('rank')?.textContent || '')); ok(true, 'record submitted, rank shown'); await act('records'); await p.waitForSelector('#board .you'); ok((await p.textContent('#board .you')) === 'Amish', 'own name highlighted on the board'); await shot('board');
// Log out, then log back in; stars and account return.
await act('account'); await act('logout'); await p.waitForSelector('.home'); ok(await p.evaluate(() => !dev.save.data.acct), 'logged out locally');
await act('records'); await act('account'); await act('auth-login'); await fill('#em', 'amish@test.com'); await fill('#pw', 'wrong!!'); await act('do-login'); await p.waitForFunction(() => /ghalat|Wrong/.test(document.getElementById('err')?.textContent || '')); ok(true, 'wrong password is refused');
await fill('#pw', 'chor123'); await act('do-login'); await p.waitForSelector('#board'); ok(await p.evaluate(() => dev.save.data.acct?.name === 'Amish'), 'logged back in');
// Suggestion from a logged-in player carries the username.
await act('back'); await act('idea'); await fill('#tx', 'Aur levels chahiye <b>please</b>'); await act('idea-ok'); for (let i = 0; i < 40 && !redis.db.ideas; i++) await p.waitForTimeout(100); ok(JSON.parse(redis.db.ideas[0]).name === 'Amish', 'suggestion tagged with the account name');
// Admin page: players and logs.
await p.goto('http://127.0.0.1:4184/admin.html'); await fill('#k', 'k'); await p.click('#f button'); await p.waitForSelector('#players table'); ok((await p.textContent('#players')).includes('amish@test.com') && (await p.textContent('#players')).includes('Johar Town'), 'admin lists the email and area');
await p.click('[data-t="logs"]'); await p.waitForSelector('#logs table'); ok(/signup/.test(await p.textContent('#logs')) && /198\.51\.100\.5/.test(await p.textContent('#logs')), 'admin logs show events and IP'); await shot('admin');
// Delete the account.
await p.goto('http://127.0.0.1:4184/#dev'); await p.waitForFunction(() => window.dev); await act('records'); await act('account'); await act('del-acct'); await act('del-yes'); await p.waitForSelector('.home'); ok(await p.evaluate(() => !dev.save.data.acct), 'account deleted, back to guest'); ok(!redis.db['acct:u_1'], 'account gone from the database');
await br.close(); srv.closeAllConnections(); srv.close(); redis.close(); process.exit(bad ? 1 : 0);
