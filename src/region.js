// Tells our own server "the game was opened". The server works out country and city from the
// connection. No GPS, no permission prompt, no name, and the IP address is not stored.
// Nothing is sent until the player agrees, or while VITE_API_URL is not configured.
import { API } from './online.js';
const URL_ = API && API + '/region';
export async function reportOpen(save, version) {
  if (!URL_ || save.data.region !== true) return;
  if (!save.data.id) { save.data.id = crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); save.write(); }
  try { await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: save.data.id, v: version }), keepalive: true }); } catch { /* offline is fine */ }
}
