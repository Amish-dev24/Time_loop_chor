import { redis } from './_redis.js';
const HEAD = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type,x-key', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
export const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HEAD });
export const goodId = id => typeof id === 'string' && /^[0-9a-f-]{32,36}$/.test(id);
export const nick = s => typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim() : '';
export const isAdmin = req => !!process.env.ADMIN_KEY && req.headers.get('x-key') === process.env.ADMIN_KEY;
export async function body(req, max) { const t = await req.text(); if (t.length > max) return null; try { const b = JSON.parse(t); return b && typeof b === 'object' ? b : null; } catch { return null; } }
// Daily limits, per player and for everyone together. They stop the free database from being flooded.
export async function allowed(kind, id, mine, all) {
  const day = new Date().toISOString().slice(0, 10);
  for (const [k, max] of [[`lim:${kind}:${day}:${id}`, mine], [`lim:${kind}:${day}`, all]]) { const n = await redis('INCR', k); if (n === 1) await redis('EXPIRE', k, 172800); if (n > max) return false; }
  return true;
}
export const guard = fn => async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD });
  try { return await fn(req); } catch (e) { console.error(e.message); return json({ error: 'server not ready' }, 503); }
};
