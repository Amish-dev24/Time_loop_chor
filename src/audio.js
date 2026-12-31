// Small synth: no sound files needed.
let ac, out, noise, hum; let on = true;
export function unlock() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? 0.6 : 0; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hum = ac.createGain(); hum.gain.value = 0.035; hum.connect(out); for (const f of [55, 82.6, 110.4]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(hum); o.start(); }
  }
  if (ac.state === 'suspended') ac.resume();
}
export function setSound(v) { on = v; if (out) out.gain.value = v ? 0.6 : 0; if (!v) stopNarr(); }
export function sleep(v) { if (ac) v ? ac.suspend() : ac.resume(); if (v) stopNarr(); }
// Story narration: a real MP3 (the opening monologue), picked by language. Honors the sound setting.
let narr;
export function narrate(lang) { stopNarr(); if (!on) return; narr = new Audio(`./story-${lang === 'ur' ? 'ur' : 'en'}.mp3`); narr.volume = 0.9; narr.play().catch(() => {}); }
export function stopNarr() { if (narr) { narr.pause(); narr = null; } }
function tone(f, t, len, vol, type = 'sine', to = f) { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + len); o.connect(g).connect(out); o.start(s); o.stop(s + len + 0.02); }
function hiss(freq, len, vol, q = 1) { const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.currentTime; b.buffer = noise; b.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0001, s + len); b.connect(f).connect(g).connect(out); b.start(s, Math.random()); b.stop(s + len); }
const S = {
  step: () => hiss(300 + Math.random() * 250, 0.07, 0.12), plate: () => { tone(190, 0, 0.12, 0.3, 'square', 90); hiss(1800, 0.05, 0.2); }, door: () => { hiss(160, 0.45, 0.6, 2); tone(70, 0, 0.4, 0.3, 'sawtooth', 45); },
  loot: () => [880, 1175, 1568, 2093].forEach((f, i) => tone(f, i * 0.06, 0.35, 0.2, 'triangle')), rewind: () => { tone(220, 0, 0.55, 0.2, 'sawtooth', 1500); hiss(2500, 0.5, 0.15); },
  caught: () => { tone(620, 0, 0.18, 0.3, 'square', 600); tone(440, 0.2, 0.5, 0.3, 'square', 180); }, alert: () => tone(980, 0, 0.12, 0.16, 'square', 1300), tick: () => tone(1300, 0, 0.04, 0.12, 'square'),
  win: () => [523, 587, 698, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.5, 0.22, 'triangle')), tap: () => tone(500, 0, 0.06, 0.12),
};
export function play(n) { if (ac && on && ac.state === 'running') S[n](); }
