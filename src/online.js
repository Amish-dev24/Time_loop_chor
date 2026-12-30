// Online records and suggestions. Everything still works offline: unsent items wait on the phone.
export const API = import.meta.env.VITE_API_URL || '';
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
async function call(path, data) {
  const r = await fetch(API + path, { ...(data && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }), signal: AbortSignal.timeout?.(8000) });
  if (!r.ok) throw Object.assign(new Error('server ' + r.status), { refused: r.status === 400 }); return r.json();
}
const player = save => { if (!save.data.pid) { save.data.pid = newId(); save.write(); } return save.data.pid; };
export const topTen = async level => (await call('/records?level=' + level)).top;
const score = r => r[0] * 10 + r[1];
export function bestRun(save, level, ticks, ghosts) { const o = save.data.runs[level]; if (!o || score([ticks, ghosts]) < score(o)) save.data.runs[level] = [ticks, ghosts]; }
// Sends whatever is waiting. Records go only after the player has chosen a name. Returns the answer for `want`.
let line = Promise.resolve();
export function flush(save, version, want) { return line = line.then(() => run(save, version, want), () => run(save, version, want)); }
async function run(save, v, want) {
  if (!API) return null; const d = save.data; let answer = null;
  try {
    while (d.ideas.length) { try { await call('/ideas', { id: player(save), name: d.name, text: d.ideas[0], v }); } catch (e) { if (!e.refused) throw e; } d.ideas.shift(); save.write(); }
    if (d.name) for (const [k, r] of Object.entries(d.runs)) if (d.sent[k] !== score(r) || +k === want) {
      const s = score(r); try { const a = await call('/records', { id: player(save), name: d.name, level: +k, ticks: r[0], ghosts: r[1] }); if (+k === want) answer = a; } catch (e) { if (!e.refused) throw e; } d.sent[k] = s; save.write();
    }
  } catch { /* offline: try again later */ }
  return answer;
}
export async function sendIdea(save, text, version) { save.data.ideas.push(text); save.data.ideas = save.data.ideas.slice(-10); save.write(); await flush(save, version); return !save.data.ideas.length; }
