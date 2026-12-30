// Suggestions from players. Anyone can send one; only the owner can read them.
import { redis } from './_redis.js'; import { json, goodId, nick, body, allowed, isAdmin, guard, sessionId } from './_common.js';
export const POST = guard(async req => {
  const b = await body(req, 3000), text = typeof b?.text === 'string' ? b.text.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 500) : '';
  if (!b || !goodId(b.id) || text.length < 3) return json({ error: 'bad data' }, 400);
  if (!await allowed('idea', b.id, 10, 300)) return json({ error: 'too many' }, 429);
  const acct = b.token ? await sessionId(b.token) : null, name = acct ? await redis('HGET', 'acct:' + acct, 'name') : nick(b.name);
  await redis('LPUSH', 'ideas', JSON.stringify({ at: new Date().toISOString(), name, text, v: String(b.v || '').slice(0, 10) })); await redis('LTRIM', 'ideas', 0, 1999);
  return json({ ok: true });
});
export const GET = guard(async req => isAdmin(req) ? json((await redis('LRANGE', 'ideas', 0, 499)).map(x => JSON.parse(x))) : json({ error: 'not allowed' }, 401));
export const OPTIONS = GET;
