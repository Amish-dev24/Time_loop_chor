// Accounts: username + password. The password is hashed, never stored as text. Playing as a guest still works.
import { redis } from './_redis.js'; import { json, body, guard, isAdmin, goodEmail, goodPw, nick, lc, cleanArea, coarse, hashPw, checkPw, newSession, endSession, sessionId, logEvent, clientIp } from './_common.js';
import { LEVELS } from '../src/levels.js';
const MAXLEVEL = LEVELS.length;
const cleanStars = o => { const out = {}; if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { const i = +k, n = +v; if (Number.isInteger(i) && i >= 0 && i < MAXLEVEL && Number.isInteger(n) && n >= 1 && n <= 3) out[i] = n; } return out; };
async function getStars(id) { const flat = await redis('HGETALL', 'stars:' + id), o = {}; for (let i = 0; i < flat.length; i += 2) o[flat[i]] = +flat[i + 1]; return o; }
async function mergeStars(id, incoming) { const have = await getStars(id), args = []; for (const [k, v] of Object.entries(cleanStars(incoming))) if (!(have[k] >= v)) args.push(k, v); if (args.length) await redis('HSET', 'stars:' + id, ...args); return { ...have, ...Object.fromEntries(args.map((x, i) => i % 2 === 0 ? [x, args[i + 1]] : null).filter(Boolean)) }; }
const out = (tk, name, stars, area) => json({ token: tk, name, stars, area: area || '' });
// Wipes an account everywhere: its record on every board, its stars, and the email that points to it.
async function removeAccount(id) {
  const nm = await redis('HGET', 'acct:' + id, 'name'), email = await redis('HGET', 'acct:' + id, 'email');
  await redis('DEL', 'acct:' + id, 'stars:' + id); if (email) await redis('DEL', 'user:' + lc(email)); await redis('SREM', 'accts', id); await redis('HDEL', 'names', id);
  for (let i = 0; i < MAXLEVEL; i++) await redis('ZREM', 'rec:v1:' + i, id);
  return nm;
}

export const POST = guard(async req => {
  const b = await body(req, 2000); if (!b) return json({ error: 'bad data' }, 400);
  const ip = clientIp(req), act = b.do;
  if (act === 'signup') {
    const email = String(b.email || '').trim(), name = nick(b.name);
    if (!goodEmail(email)) return json({ error: 'bademail' }, 400); if (!goodPw(b.pass)) return json({ error: 'bad password' }, 400); if (name.length < 2) return json({ error: 'badname' }, 400);
    if (await redis('EXISTS', 'user:' + lc(email))) return json({ error: 'taken' }, 409);
    const id = 'u_' + (await redis('INCR', 'nextId'));
    await redis('SET', 'user:' + lc(email), id);
    await redis('HSET', 'acct:' + id, 'name', name, 'email', lc(email), 'pass', await hashPw(b.pass), 'created', new Date().toISOString(), 'area', '', 'lat', '', 'lng', '', 'seen', new Date().toISOString());
    await redis('SADD', 'accts', id); const stars = await mergeStars(id, b.stars); await logEvent('signup', id, name, '', ip);
    return out(await newSession(id), name, stars, '');
  }
  if (act === 'login') {
    const email = String(b.email || '').trim(); if (!goodEmail(email)) return json({ error: 'wrong' }, 401);
    const id = await redis('GET', 'user:' + lc(email)); const pass = id && await redis('HGET', 'acct:' + id, 'pass');
    if (!id || !await checkPw(b.pass, pass)) { await logEvent('login-fail', '', email, '', ip); return json({ error: 'wrong' }, 401); }
    const name = await redis('HGET', 'acct:' + id, 'name'), area = await redis('HGET', 'acct:' + id, 'area'); await redis('HSET', 'acct:' + id, 'seen', new Date().toISOString());
    const stars = await mergeStars(id, b.stars); await logEvent('login', id, name, '', ip);
    return out(await newSession(id), name, stars, area);
  }
  // Admin removing any account (uses the admin key, not a player session).
  if (act === 'admin-delete') {
    if (!isAdmin(req)) return json({ error: 'not allowed' }, 401);
    const did = String(b.id || ''); if (!/^u_\d+$/.test(did)) return json({ error: 'bad id' }, 400);
    const nm = await removeAccount(did); await logEvent('admin-delete', '', nm || '', '', ip);
    return json({ ok: true });
  }
  const id = await sessionId(b.token); if (!id) return json({ error: 'not logged in' }, 401); const name = await redis('HGET', 'acct:' + id, 'name');
  if (act === 'logout') { await endSession(b.token); return json({ ok: true }); }
  if (act === 'stars') return json({ stars: await mergeStars(id, b.stars) });
  if (act === 'locate') { const area = cleanArea(b.area), c = coarse(b.lat, b.lng); await redis('HSET', 'acct:' + id, 'area', area, 'lat', c ? c[0] : '', 'lng', c ? c[1] : ''); await logEvent('locate', id, name, area, ip); return json({ ok: true, area }); }
  if (act === 'delete') {
    await endSession(b.token); const nm = await removeAccount(id); await logEvent('delete', '', nm, '', ip);
    return json({ ok: true });
  }
  return json({ error: 'bad action' }, 400);
});
// Admin: the list of players. Never returns a password hash or a session.
export const GET = guard(async req => {
  if (!isAdmin(req)) return json({ error: 'not allowed' }, 401);
  const ids = await redis('SMEMBERS', 'accts'), rows = [];
  for (const id of ids) { const f = await redis('HGETALL', 'acct:' + id), a = {}; for (let i = 0; i < f.length; i += 2) a[f[i]] = f[i + 1]; rows.push({ id, name: a.name, email: a.email || '', created: a.created, area: a.area, lat: a.lat ? +a.lat : null, lng: a.lng ? +a.lng : null, seen: a.seen }); }
  return json(rows.sort((x, y) => (y.created || '').localeCompare(x.created || '')));
});
export const OPTIONS = GET;
