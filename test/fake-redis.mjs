// A small in-memory Redis over the same REST shape Upstash uses, enough for every command the API calls.
import http from 'node:http';
export async function fakeRedis() {
  const db = {}, z = k => Object.entries(db[k] || {}).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)), hash = k => (db[k] ??= {}), set = k => (db[k] ??= new Set()), list = k => (db[k] ??= []);
  const C = {
    SET: (k, v) => (db[k] = v, 'OK'), GET: k => db[k] ?? null, MGET: (...ks) => ks.map(k => db[k] ?? null), EXISTS: k => (k in db ? 1 : 0), INCR: k => db[k] = (+db[k] || 0) + 1, EXPIRE: () => 1, TTL: k => (k in db ? 100 : -2),
    DEL: (...ks) => ks.reduce((n, k) => (k in db ? (delete db[k], n + 1) : n), 0),
    SADD: (k, ...v) => { const s = set(k), n = s.size; v.forEach(x => s.add(x)); return s.size - n; }, SMEMBERS: k => [...(db[k] || [])], SREM: (k, ...v) => v.reduce((n, x) => (db[k]?.delete(x) ? n + 1 : n), 0),
    HSET: (k, ...kv) => { const h = hash(k); let n = 0; for (let i = 0; i < kv.length; i += 2) { if (!(kv[i] in h)) n++; h[kv[i]] = String(kv[i + 1]); } return n; }, HGET: (k, f) => db[k]?.[f] ?? null, HMGET: (k, ...f) => f.map(x => db[k]?.[x] ?? null), HGETALL: k => Object.entries(db[k] || {}).flat(), HDEL: (k, ...f) => f.reduce((n, x) => (db[k] && x in db[k] ? (delete db[k][x], n + 1) : n), 0),
    ZADD: (k, flag, s, m) => { const o = hash(k); const sc = m === undefined ? flag : s, mem = m === undefined ? s : m; if (flag === 'LT' && mem in o && +o[mem] <= +sc) return 0; o[mem] = +sc; return 1; },
    ZRANGE: (k, a, b, ws) => { const r = z(k).slice(a, b < 0 ? undefined : b + 1); return ws ? r.flatMap(([m, s]) => [m, String(s)]) : r.map(x => x[0]); }, ZRANK: (k, m) => { const i = z(k).findIndex(x => x[0] === m); return i < 0 ? null : i; }, ZREM: (k, ...m) => m.reduce((n, x) => (db[k] && x in db[k] ? (delete db[k][x], n + 1) : n), 0),
    LPUSH: (k, ...v) => { const l = list(k); l.unshift(...v); return l.length; }, LTRIM: (k, a, b) => { if (db[k]) db[k] = db[k].slice(a, b + 1); return 'OK'; }, LRANGE: (k, a, b) => (db[k] || []).slice(a, b < 0 ? undefined : b + 1),
  };
  const s = http.createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; const [op, ...a] = JSON.parse(b); try { r.end(JSON.stringify({ result: C[op](...a) })); } catch (e) { r.writeHead(500); r.end(JSON.stringify({ error: op + ': ' + e.message })); } });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok)); Object.assign(process.env, { KV_REST_API_URL: `http://127.0.0.1:${s.address().port}`, KV_REST_API_TOKEN: 't', ADMIN_KEY: 'k' });
  return { db, close: () => { s.closeAllConnections(); s.close(); } };
}
