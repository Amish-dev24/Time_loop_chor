// Online accounts, records and suggestions. The game still works fully offline; anything unsent waits on the phone.
export const API = import.meta.env.VITE_API_URL || '';
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
const guestId = save => { if (!save.data.pid) { save.data.pid = newId(); save.write(); } return save.data.pid; };
export const me = save => save.data.acct;
async function call(path, data) {
  const r = await fetch(API + path, { ...(data && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }), signal: AbortSignal.timeout?.(9000) });
  let j = {}; try { j = await r.json(); } catch { /* empty */ } if (!r.ok) throw Object.assign(new Error(j.error || 'http ' + r.status), { status: r.status }); return j;
}
export const topTen = async level => (await call('/records?level=' + level)).top;
const score = r => r[0] * 10 + r[1];
export function bestRun(save, level, ticks, ghosts) { const o = save.data.runs[level]; if (!o || score([ticks, ghosts]) < score(o)) { save.data.runs[level] = [ticks, ghosts]; return true; } return false; }
const mergeStars = (save, server) => { const s = save.data.stars; for (const [k, v] of Object.entries(server || {})) if (!(s[k] >= v)) s[k] = +v; };
function land(save, j) { save.data.acct = { token: j.token, name: j.name }; if (j.area) save.data.located = 'yes'; mergeStars(save, j.stars); save.data.sent = {}; save.data.starsDirty = true; save.write(); }
const forget = save => { save.data.acct = null; save.data.sent = {}; save.write(); };

export async function signup(save, f) {
  try { land(save, await call('/account', { do: 'signup', email: f.email, pass: f.pass, name: f.name, stars: save.data.stars })); flush(save, f.v); return { ok: true }; }
  catch (e) { return { ok: false, error: e.status === 409 ? 'taken' : e.status === 400 ? (/pass/.test(e.message) ? 'badpass' : /name/.test(e.message) ? 'badname' : 'bademail') : 'net' }; }
}
export async function login(save, f) {
  try { land(save, await call('/account', { do: 'login', email: f.email, pass: f.pass, stars: save.data.stars })); flush(save, f.v); return { ok: true }; }
  catch (e) { return { ok: false, error: e.status === 401 ? 'wrong' : 'net' }; }
}
export async function setLocation(save, loc) {
  try { const j = await call('/account', { do: 'locate', token: save.data.acct?.token, area: loc.area, lat: loc.lat, lng: loc.lng }); save.data.located = 'yes'; save.write(); return j.area || ''; }
  catch (e) { if (e.status === 401) forget(save); throw e; }
}
export async function logout(save) { const tk = save.data.acct?.token; forget(save); try { if (tk) await call('/account', { do: 'logout', token: tk }); } catch { /* fine */ } }
export async function delAccount(save) { const tk = save.data.acct?.token; try { if (tk) await call('/account', { do: 'delete', token: tk }); forget(save); return true; } catch { return false; } }

// Sends whatever is waiting: suggestions, then (once signed in) stars and records. Returns the answer for `want`.
let line = Promise.resolve();
export function flush(save, version, want) { return line = line.then(() => run(save, version, want), () => run(save, version, want)); }
async function run(save, v, want) {
  if (!API) return null; const d = save.data; let answer = null;
  try {
    while (d.ideas.length) { try { await call('/ideas', { id: guestId(save), token: d.acct?.token, name: d.acct?.name, text: d.ideas[0], v }); } catch (e) { if (e.status === 429) break; if (!(e.status >= 400 && e.status < 500)) throw e; } d.ideas.shift(); save.write(); }
    if (d.acct) {
      if (d.starsDirty) { try { mergeStars(save, (await call('/account', { do: 'stars', token: d.acct.token, stars: d.stars })).stars); d.starsDirty = false; save.write(); } catch (e) { if (e.status === 401) { forget(save); return null; } throw e; } }
      for (const [k, r] of Object.entries(d.runs)) if (d.sent[k] !== score(r) || +k === want) {
        try { const a = await call('/records', { token: d.acct.token, level: +k, ticks: r[0], ghosts: r[1] }); if (+k === want) answer = a; d.sent[k] = score(r); save.write(); }
        catch (e) { if (e.status === 401) { forget(save); break; } if (e.status >= 400 && e.status < 500) { d.sent[k] = score(r); save.write(); } else throw e; }
      }
    }
  } catch { /* offline: try again later */ }
  return answer;
}
export async function sendIdea(save, text, version) { save.data.ideas.push(text); save.data.ideas = save.data.ideas.slice(-10); save.write(); await flush(save, version); return !save.data.ideas.length; }
