// One entry per player per day: day/country/city/id. The IP address is never written.
const clean = s => String(s || 'Unknown').replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 60) || 'Unknown';
const HEAD = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type,x-key', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' };
const json = (o, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { ...HEAD, 'Content-Type': 'application/json' } });
export async function handle(req, geo, store, adminKey, now = new Date()) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD });
  if (req.method === 'POST') {
    const text = await req.text(); if (text.length > 300) return json({ error: 'too large' }, 413);
    let b; try { b = JSON.parse(text); } catch { return json({ error: 'bad json' }, 400); }
    if (!/^[0-9a-f-]{32,36}$/.test(b?.id || '')) return json({ error: 'bad id' }, 400);
    await store.set([now.toISOString().slice(0, 10), clean(geo?.country?.name), clean(geo?.city), b.id].join('/'), clean(b.v));
    return json({ ok: true });
  }
  if (!adminKey || req.headers.get('x-key') !== adminKey) return json({ error: 'not allowed' }, 401);
  const players = {}, opens = {};
  for (const { key } of (await store.list()).blobs) { const [, country, city, id] = key.split('/'), k = `${country} / ${city}`; (players[k] ??= new Set()).add(id); opens[k] = (opens[k] || 0) + 1; }
  return json(Object.keys(players).map(area => ({ area, players: players[area].size, playerDays: opens[area] })).sort((a, b) => b.players - a.players || b.playerDays - a.playerDays));
}
