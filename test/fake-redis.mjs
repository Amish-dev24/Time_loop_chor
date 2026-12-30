// Just enough Redis for the tests, speaking the same REST format as Upstash.
import http from 'node:http';
export async function fakeRedis() {
  const db = {}, z = k => Object.entries(db[k] || {}).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
  const C = { SADD: (k, v) => ((db[k] ??= new Set()).add(v), 1), SMEMBERS: k => [...(db[k] || [])], INCR: k => db[k] = (db[k] || 0) + 1, EXPIRE: () => 1, HSET: (k, f, v) => ((db[k] ??= {})[f] = v, 1), HMGET: (k, ...f) => f.map(x => db[k]?.[x] ?? null),
    ZADD: (k, lt, s, m) => { const o = db[k] ??= {}; if (!(m in o) || s < o[m]) o[m] = s; return 1; }, ZRANGE: (k, a, b) => z(k).slice(a, b + 1).flatMap(([m, s]) => [m, String(s)]), ZRANK: (k, m) => z(k).findIndex(x => x[0] === m), LPUSH: (k, v) => (db[k] ??= []).unshift(v), LTRIM: (k, a, b) => { db[k] = db[k].slice(a, b + 1); return 'OK'; }, LRANGE: (k, a, b) => (db[k] || []).slice(a, b + 1) };
  const s = http.createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; const [op, ...a] = JSON.parse(b); r.end(JSON.stringify({ result: C[op](...a) })); });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok)); Object.assign(process.env, { KV_REST_API_URL: `http://127.0.0.1:${s.address().port}`, KV_REST_API_TOKEN: 't', ADMIN_KEY: 'k' });
  return { db, close: () => { s.closeAllConnections(); s.close(); } };
}
