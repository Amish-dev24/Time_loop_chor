import { redis } from './_redis.js';
const HEAD = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type,x-key', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
export const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HEAD });
export const isAdmin = req => !!process.env.ADMIN_KEY && req.headers.get('x-key') === process.env.ADMIN_KEY;
export async function body(req, max) { const t = await req.text(); if (t.length > max) return null; try { const b = JSON.parse(t); return b && typeof b === 'object' ? b : null; } catch { return null; } }
export const guard = fn => async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD });
  try { return await fn(req); } catch (e) { console.error(e.message); return json({ error: 'server not ready' }, 503); }
};
// Validation.
export const goodId = id => typeof id === 'string' && /^[0-9a-f-]{32,36}$/.test(id);
export const goodUser = u => typeof u === 'string' && /^[A-Za-z0-9._-]{3,16}$/.test(u);
export const goodEmail = e => typeof e === 'string' && e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
export const goodPw = p => typeof p === 'string' && p.length >= 6 && p.length <= 64;
export const lc = u => u.toLowerCase();
export const nick = s => typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim() : '';
export const cleanArea = s => typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ,.'()/-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 48) : '';
// Coordinates are rounded to ~1 km here too, so an exact position is never stored even if one is sent.
export function coarse(lat, lng) { lat = Number(lat); lng = Number(lng); if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null; return [Math.round(lat * 100) / 100, Math.round(lng * 100) / 100]; }
export const clientIp = req => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';

// Daily limits, per player and for everyone together, so the free database cannot be flooded.
export async function allowed(kind, id, mine, all) {
  const day = new Date().toISOString().slice(0, 10);
  for (const [k, max] of [[`lim:${kind}:${day}:${id}`, mine], [`lim:${kind}:${day}`, all]]) { const n = await redis('INCR', k); if (n === 1) await redis('EXPIRE', k, 172800); if (n > max) return false; }
  return true;
}
// Passwords are stored only as a salted PBKDF2 hash (Web Crypto, works on Vercel). The real password is never written.
const te = new TextEncoder(), B64 = u => btoa(String.fromCharCode(...u)), unB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), ITER = 120000;
export async function hashPw(pw, saltB64) {
  const salt = saltB64 ? unB64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, key, 256));
  return B64(salt) + ':' + B64(bits);
}
export async function checkPw(pw, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false;
  const made = await hashPw(pw, stored.split(':')[0]); if (made.length !== stored.length) return false;
  let d = 0; for (let i = 0; i < made.length; i++) d |= made.charCodeAt(i) ^ stored.charCodeAt(i); return d === 0;
}
export const token = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
export async function newSession(id) { const tk = token(); await redis('SET', 'sess:' + tk, id); await redis('EXPIRE', 'sess:' + tk, 7776000); return tk; }
export const endSession = tk => /^[0-9a-f]{48}$/.test(tk || '') ? redis('DEL', 'sess:' + tk) : 0;
export const sessionId = tk => /^[0-9a-f]{48}$/.test(tk || '') ? redis('GET', 'sess:' + tk) : null;
// Logs keep an abuse trail. The player's name and action stay; the IP is kept only 30 days, then drops by itself.
export async function logEvent(ev, acct, name, area, ip) {
  const lid = token().slice(0, 12);
  await redis('LPUSH', 'logs', JSON.stringify({ lid, at: new Date().toISOString(), ev, acct: acct || '', name: name || '', area: area || '' })); await redis('LTRIM', 'logs', 0, 4999);
  if (ip) { await redis('SET', 'ip:' + lid, ip); await redis('EXPIRE', 'ip:' + lid, 2592000); }
}
