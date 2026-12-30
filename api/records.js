// Online records: the best time per player per level. The player's secret id is never sent back out.
import { redis } from './_redis.js'; import { json, body, allowed, guard, sessionId } from './_common.js';
import { LEVELS } from '../src/levels.js'; import { LOOP, SPEED } from '../src/sim.js';
const V = 'v1'; // raise this if a level's map changes, so old times do not stay on the board
const find = (l, c) => { const y = l.map.findIndex(r => r.includes(c)); return [l.map[y].indexOf(c), y]; };
// No honest run can beat a straight line to the treasure and back.
const FLOOR = LEVELS.map(l => { const [a, b] = find(l, 'S'), [c, d] = find(l, 'L'); return Math.floor((2 * Math.hypot(a - c, b - d) - 2) / SPEED); });
async function top(level) {
  const r = await redis('ZRANGE', `rec:${V}:${level}`, 0, 9, 'WITHSCORES'), ids = r.filter((_, i) => i % 2 === 0); if (!ids.length) return [];
  const names = await redis('HMGET', 'names', ...ids);
  return ids.map((_, i) => ({ name: names[i] || '?', time: Math.floor(r[i * 2 + 1] / 10) / 60, ghosts: r[i * 2 + 1] % 10 }));
}
async function who(token) { const id = await sessionId(token); return id ? { id, name: await redis('HGET', 'acct:' + id, 'name') } : null; }
const okLevel = n => Number.isInteger(n) && n >= 0 && n < LEVELS.length;
export const GET = guard(async req => { const q = new URL(req.url, 'http://x').searchParams.get('level'), n = q === null || q === '' ? -1 : Number(q); return okLevel(n) ? json({ top: await top(n) }) : json({ error: 'bad level' }, 400); });
export const POST = guard(async req => {
  const b = await body(req, 400); if (!b || !okLevel(b.level)) return json({ error: 'bad data' }, 400);
  const me = await who(b.token); if (!me) return json({ error: 'not logged in' }, 401);
  const { level, ticks, ghosts } = b, l = LEVELS[level]; if (!Number.isInteger(ticks) || !Number.isInteger(ghosts) || ticks < FLOOR[level] || ticks > LOOP || ghosts < 1 || ghosts > l.max) return json({ error: 'impossible run' }, 400);
  if (!await allowed('rec', me.id, 300, 5000)) return json({ error: 'too many' }, 429);
  await redis('HSET', 'names', me.id, me.name); await redis('ZADD', `rec:${V}:${level}`, 'LT', ticks * 10 + ghosts, me.id);
  return json({ rank: await redis('ZRANK', `rec:${V}:${level}`, me.id) + 1, top: await top(level) });
});
export const OPTIONS = GET;
