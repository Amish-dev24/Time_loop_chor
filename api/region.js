// Vercel function. Vercel itself supplies the approximate country and city as request headers.
import { handle } from './_region.js';
import { redis } from './_redis.js';
const store = { set: key => redis('SADD', 'opens', key), list: async () => ({ blobs: (await redis('SMEMBERS', 'opens')).map(key => ({ key })) }) };
export function geoFrom(headers) {
  const code = headers.get('x-vercel-ip-country'); let name, city;
  try { name = code && new Intl.DisplayNames(['en'], { type: 'region' }).of(code); } catch { name = code; }
  try { city = decodeURIComponent(headers.get('x-vercel-ip-city') || ''); } catch { city = ''; }
  return { country: { name }, city };
}
async function route(req) {
  try { return await handle(req, geoFrom(req.headers), store, process.env.ADMIN_KEY); }
  catch (e) { console.error(e.message); return new Response('{"error":"server not ready"}', { status: 503, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' } }); }
}
export const GET = route, POST = route, OPTIONS = route;
