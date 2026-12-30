import assert from 'node:assert'; import http from 'node:http'; import { POST, GET } from '../api/region.js'; import { handle } from '../api/_region.js';
const m = new Map(), store = { set: async (k, v) => m.set(k, v), list: async () => ({ blobs: [...m.keys()].map(key => ({ key })) }) };
const post = (id, geo, day = '2026-01-01') => handle(new Request('http://x/', { method: 'POST', body: JSON.stringify({ id, v: '1' }) }), geo, store, 'k', new Date(day));
const A = 'a'.repeat(32), B = 'b'.repeat(32), L = { city: 'Lahore', country: { name: 'Pakistan' } };
await post(A, L); await post(A, L); await post(A, L, '2026-01-02'); await post(B, L); await post(B, { city: 'a/b', country: { name: 'X' } }); await post(A, undefined);
assert.equal((await post('../../x', L)).status, 400);
assert.equal((await handle(new Request('http://x/'), L, store, 'k')).status, 401); assert.equal((await handle(new Request('http://x/'), L, store, undefined)).status, 401);
const r = await (await handle(new Request('http://x/', { headers: { 'x-key': 'k' } }), L, store, 'k')).json();
assert.deepEqual(r[0], { area: 'Pakistan / Lahore', players: 2, playerDays: 3 }); assert.equal(r.length, 3); console.log('ok   region server');
// The Vercel wrapper, against a tiny stand-in for Redis.
const set = new Set(), fake = http.createServer(async (q, s) => { let b = ''; for await (const c of q) b += c; const [op, , v] = JSON.parse(b); if (op === 'SADD') set.add(v); s.end(JSON.stringify({ result: op === 'SADD' ? 1 : [...set] })); });
const post2 = () => POST(new Request('http://x/api/region', { method: 'POST', body: JSON.stringify({ id: A, v: '1' }), headers: { 'x-vercel-ip-country': 'PK', 'x-vercel-ip-city': 'Rahim%20Yar%20Khan', 'x-forwarded-for': '203.0.113.9' } }));
assert.equal((await post2()).status, 503);
await new Promise(ok => fake.listen(0, '127.0.0.1', ok)); Object.assign(process.env, { KV_REST_API_URL: `http://127.0.0.1:${fake.address().port}`, KV_REST_API_TOKEN: 't', ADMIN_KEY: 'k' });
assert.equal((await post2()).status, 200); assert.ok(![...set].join().includes('203.0.113'));
assert.deepEqual((await (await GET(new Request('http://x/api/region', { headers: { 'x-key': 'k' } }))).json())[0], { area: 'Pakistan / Rahim Yar Khan', players: 1, playerDays: 1 });
fake.closeAllConnections(); fake.close(); console.log('ok   vercel function');
