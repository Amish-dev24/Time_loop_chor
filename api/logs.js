// Admin: recent events. The IP shows only while it is within its 30-day life, then reads as "—".
import { redis } from './_redis.js'; import { json, guard, isAdmin } from './_common.js';
export const GET = guard(async req => {
  if (!isAdmin(req)) return json({ error: 'not allowed' }, 401);
  const rows = (await redis('LRANGE', 'logs', 0, 499)).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
  const ips = rows.length ? await redis('MGET', ...rows.map(r => 'ip:' + r.lid)) : [];
  return json(rows.map((r, i) => ({ at: r.at, ev: r.ev, name: r.name, area: r.area, ip: ips[i] || '' })));
});
// Admin: wipe the log. The stored IPs expire on their own; this clears the list now.
export const POST = guard(async req => {
  if (!isAdmin(req)) return json({ error: 'not allowed' }, 401);
  await redis('DEL', 'logs');
  return json({ ok: true });
});
export const OPTIONS = GET;
