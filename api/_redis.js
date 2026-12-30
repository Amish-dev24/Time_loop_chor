const env = (...n) => n.map(k => process.env[k]).find(Boolean);
export async function redis(...cmd) {
  const url = env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL'), token = env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
  if (!url || !token) throw new Error('Redis is not connected to this Vercel project');
  const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('Redis ' + r.status); return (await r.json()).result;
}
