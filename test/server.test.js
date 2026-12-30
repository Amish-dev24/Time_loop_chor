import assert from 'node:assert'; import * as rec from '../api/records.js'; import * as idea from '../api/ideas.js'; import * as acct from '../api/account.js'; import * as logs from '../api/logs.js'; import { fakeRedis } from './fake-redis.mjs';
const P = (m, o, h = {}) => m.POST(new Request('http://x/', { method: 'POST', body: typeof o === 'string' ? o : JSON.stringify(o), headers: { 'x-forwarded-for': '203.0.113.7, 10.0.0.1', ...h } })), G = (m, q = '', h = {}) => m.GET(new Request('http://x/' + q, { headers: h })), jget = async r => [r.status, await r.json()];
assert.equal((await G(rec, '?level=0')).status, 503); const r = await fakeRedis();

// Accounts
let [s, j] = await jget(await P(acct, { do: 'signup', email: 'ali@test.com', pass: 'secret1', name: 'Ali' }));
assert.equal(s, 200); assert.match(j.token, /^[0-9a-f]{48}$/); assert.equal(j.name, 'Ali'); const ali = j.token;
assert.ok(!JSON.stringify(r.db).includes('secret1'), 'password never stored as text');
assert.equal((await P(acct, { do: 'signup', email: 'ALI@test.com', pass: 'other1', name: 'Ali2' })).status, 409, 'one email, one account (case-insensitive)');
for (const bad of [{ do: 'signup', email: 'nope', pass: 'secret1', name: 'Zed' }, { do: 'signup', email: 's@s.com', pass: '123', name: 'Sana' }, { do: 'signup', email: 'n@n.com', pass: 'secret1', name: 'a' }]) assert.equal((await P(acct, bad)).status, 400);
assert.equal((await P(acct, { do: 'login', email: 'ali@test.com', pass: 'nope' })).status, 401);
[s, j] = await jget(await P(acct, { do: 'login', email: 'Ali@Test.com', pass: 'secret1', stars: { 0: 3, 1: 2 } })); assert.equal(s, 200); assert.deepEqual(j.stars, { 0: 3, 1: 2 }); const ali2 = j.token;

// Records need a logged-in token; the name comes from the account, not the request.
const run = (tk, ticks, o = {}) => P(rec, { token: tk, level: 0, ticks, ghosts: 1, ...o });
assert.equal((await P(rec, { level: 0, ticks: 600, ghosts: 1 })).status, 401, 'no token, no record');
[s, j] = await jget(await run(ali, 600)); assert.equal(s, 200); assert.equal(j.rank, 1); assert.equal(j.top[0].name, 'Ali');
await P(acct, { do: 'signup', email: 'sana@test.com', pass: 'secret2', name: 'Sana' }); const sana = (await (await P(acct, { do: 'login', email: 'sana@test.com', pass: 'secret2' })).json()).token;
j = await (await run(sana, 500)).json(); assert.equal(j.top[0].name, 'Sana'); assert.equal(j.top[1].name, 'Ali');
const txt = await (await G(rec, '?level=0')).text(); assert.ok(!txt.includes('u_1') && !txt.includes(ali), 'player id is never sent to the board');
for (const bad of [run(ali, 60), run(ali, 600, { ghosts: 3 }), run(ali, 600, { level: 99 }), run('deadbeef'.repeat(6), 600)]) { const st = (await bad).status; assert.ok(st === 400 || st === 401, 'rejected bad run: ' + st); }

// Location: taken only on the separate 'locate' action, coarsened, and returned by login afterwards.
assert.equal((await P(acct, { do: 'locate', token: 'bad'.repeat(16), area: 'x' })).status, 401, 'locate needs a session');
[s, j] = await jget(await P(acct, { do: 'locate', token: ali, area: 'Karachi, Clifton', lat: 24.81234, lng: 67.02987 }));
assert.equal(s, 200); assert.equal(r.db['acct:u_1'].area, 'Karachi, Clifton'); assert.equal(r.db['acct:u_1'].lat, '24.81', 'exact point is never stored');
[s, j] = await jget(await P(acct, { do: 'login', email: 'ali@test.com', pass: 'secret1' })); assert.equal(j.area, 'Karachi, Clifton', 'login tells the app the area is already set');
// Stars sync keeps the best of both sides.
j = await (await P(acct, { do: 'stars', token: ali2, stars: { 0: 1, 2: 3 } })).json(); assert.deepEqual(j.stars, { 0: 3, 1: 2, 2: 3 }, 'stars merge, never go down');

// Suggestions: a logged-in one carries the username; a guest one carries the typed name.
assert.equal((await P(idea, { id: 'a'.repeat(32), name: 'Guest', text: ' Naye level \u{1F3AE} ', v: '1' })).status, 200);
assert.equal((await P(idea, { id: 'b'.repeat(32), token: ali, text: 'from account', v: '2' })).status, 200);
[s, j] = await jget(await G(idea, '', { 'x-key': 'k' })); assert.equal(j[0].name, 'Ali'); assert.equal(j[1].name, 'Guest'); assert.equal(j[0].text, 'from account');
console.log('ok   accounts, records, suggestions');

// Admin: players and logs. Logs show the IP while it lives, "—" once its key is gone.
assert.equal((await G(acct)).status, 401); assert.equal((await G(logs)).status, 401);
const players = await (await G(acct, '', { 'x-key': 'k' })).json(); assert.equal(players.length, 2); assert.ok(players.every(p => !('pass' in p))); assert.equal(players.find(p => p.name === 'Ali').area, 'Karachi, Clifton'); assert.equal(players.find(p => p.name === 'Ali').email, 'ali@test.com', 'admin sees the email, never public');
let lg = await (await G(logs, '', { 'x-key': 'k' })).json(); const signup = lg.find(x => x.ev === 'signup' && x.name === 'Ali');
assert.ok(signup && signup.ip === '203.0.113.7', 'signup is logged with its IP'); assert.ok(lg.some(x => x.ev === 'login-fail'));
for (const k of Object.keys(r.db)) if (k.startsWith('ip:')) delete r.db[k]; // simulate the 30-day expiry
lg = await (await G(logs, '', { 'x-key': 'k' })).json(); assert.ok(lg.every(x => x.ip === ''), 'IP is gone after expiry, the event stays');
// Admin can clear the whole log (needs the key).
assert.equal((await logs.POST(new Request('http://x/', { method: 'POST' }))).status, 401, 'clearing logs needs the key');
assert.equal((await logs.POST(new Request('http://x/', { method: 'POST', headers: { 'x-key': 'k' } }))).status, 200);
assert.equal((await (await G(logs, '', { 'x-key': 'k' })).json()).length, 0, 'logs are empty after clear');

// Delete removes the account and its record, and frees the username.
// Admin can delete any account by id (needs the admin key, not a session).
{ const list = await (await G(acct, '', { 'x-key': 'k' })).json(); const victim = list.find(x => x.name === 'Sana');
  assert.ok(victim && victim.id, 'admin list carries the id'); assert.equal((await P(acct, { do: 'admin-delete', id: victim.id })).status, 401, 'admin-delete needs the key');
  assert.equal((await P(acct, { do: 'admin-delete', id: victim.id }, { 'x-key': 'k' })).status, 200, 'admin deletes by key');
  const after = await (await G(acct, '', { 'x-key': 'k' })).json(); assert.ok(!after.some(x => x.name === 'Sana'), 'admin-deleted player is gone'); }
await P(acct, { do: 'delete', token: ali2 }); assert.equal((await P(acct, { do: 'login', email: 'ali@test.com', pass: 'secret1' })).status, 401);
assert.equal((await P(acct, { do: 'signup', email: 'ali@test.com', pass: 'again1', name: 'Ali' })).status, 200, 'freed email can be used again');
j = await (await G(rec, '?level=0')).json(); assert.ok(!j.top.some(x => x.name === 'Ali'), 'deleted player left the board');
r.close(); console.log('ok   admin and account delete');
