import * as THREE from 'three';
// Everything is painted in code: no image files, works offline.
let seed = 7;
export const reseed = n => { seed = n; };
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// Light grey haveli wall panel with a pointed arch. The theme colour is multiplied in by vertex colours.
export function wallPanel() {
  return tex(canvas(128, 96, (g, w, h) => {
    g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, 11); g.fillStyle = '#a9a9a9'; g.fillRect(0, 11, w, 3); g.fillStyle = '#bdbdbd'; g.fillRect(0, h - 10, w, 10);
    const arch = (m, top) => { g.beginPath(); g.moveTo(m, h - 10); g.lineTo(m, 46); g.quadraticCurveTo(m + 4, 30, w / 2, top); g.quadraticCurveTo(w - m - 4, 30, w - m, 46); g.lineTo(w - m, h - 10); g.closePath(); };
    g.fillStyle = '#fff'; arch(26, 19); g.fill(); g.fillStyle = '#909090'; arch(33, 26); g.fill(); g.fillStyle = '#b2b2b2'; arch(40, 36); g.fill();
    g.fillStyle = '#cfcfcf'; for (const x of [12, w - 12]) { g.beginPath(); g.arc(x, 30, 5, 0, 7); g.fill(); }
  }));
}
function star8(g, x, y, r) { for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r, -r, r * 2, r * 2); g.restore(); } }

// The whole floor of a level in one picture: tiles, carpet, corner shade and lamp light are baked in.
export function floorPicture(sim, th, lamps, S) {
  const { w, h, map } = sim, wall = (x, y) => (map[y]?.[x] ?? '#') === '#';
  reseed(17 + w * h);
  return tex(canvas(w * S, h * S, (g, W, H) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const alt = (x + y) % 2, X = x * S, Y = y * S;
      g.fillStyle = th.tile[alt]; g.fillRect(X, Y, S, S);
      g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.06})`; g.fillRect(X, Y, S, S);
      if (alt) { g.fillStyle = th.motif; star8(g, X + S / 2, Y + S / 2, S * 0.17); g.fillStyle = th.tile[1]; star8(g, X + S / 2, Y + S / 2, S * 0.09); }
      else { g.fillStyle = th.tile[1]; for (const [a, b] of [[0, 0], [S, 0], [0, S], [S, S]]) { g.beginPath(); g.arc(X + a, Y + b, S * 0.14, 0, 7); g.save(); g.clip(); g.fillRect(X, Y, S, S); g.restore(); } }
      g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = S * 0.025; g.strokeRect(X, Y, S, S);
    }
    // Carpet under the treasure, clipped to its room.
    let { x: x0, y: y0 } = sim.loot, x1 = x0, y1 = y0; const free = (a, b) => /[.LS]/.test(map[b]?.[a] ?? '#');
    if (free(x0 - 1, y0)) x0--; if (free(x1 + 1, y1)) x1++;
    const rowFree = y => { for (let x = x0; x <= x1; x++) if (!free(x, y)) return false; return true; };
    if (rowFree(y0 - 1)) y0--; if (rowFree(y1 + 1)) y1++;
    const m = S * 0.12, X = x0 * S + m, Y = y0 * S + m, RW = (x1 - x0 + 1) * S - m * 2, RH = (y1 - y0 + 1) * S - m * 2, box = (c, i) => { g.fillStyle = c; g.fillRect(X + i * S, Y + i * S, RW - i * S * 2, RH - i * S * 2); };
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X + 3, Y + 4, RW, RH); box('#ffd98a', 0); box(th.rug, 0.06); box('#ffd98a', 0.2); box(th.rug2, 0.25); box(th.rug, 0.42);
    g.fillStyle = '#ffd98a'; for (let i = 0; i * S * 0.3 < RW; i++) for (const y of [Y - S * 0.06, Y + RH]) g.fillRect(X + i * S * 0.3 + 2, y, S * 0.12, S * 0.06);
    // Soft shade where floor meets wall.
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!wall(x, y)) for (const [dx, dy, d] of [[0, -1, 0.42], [-1, 0, 0.3], [1, 0, 0.3], [0, 1, 0.2]]) if (wall(x + dx, y + dy)) {
      const cx = (x + 0.5 + dx / 2) * S, cy = (y + 0.5 + dy / 2) * S, q = g.createLinearGradient(cx, cy, cx - dx * S * 0.45, cy - dy * S * 0.45); q.addColorStop(0, `rgba(18,6,40,${d})`); q.addColorStop(1, 'rgba(18,6,40,0)'); g.fillStyle = q; g.fillRect(x * S, y * S, S, S);
    }
    g.globalCompositeOperation = 'soft-light';
    for (const [x, y] of lamps) { const r = S * 3.4, cx = (x + 0.5) * S, cy = (y + 1) * S, q = g.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, 'rgba(255,190,90,.95)'); q.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = q; g.fillRect(cx - r, cy - r, r * 2, r * 2); }
  }));
}
export function dot() { return tex(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })); }
export function bubble(text, color) { return tex(canvas(96, 96, g => { g.fillStyle = color; g.beginPath(); g.arc(48, 42, 36, 0, 7); g.fill(); g.beginPath(); g.moveTo(34, 72); g.lineTo(62, 72); g.lineTo(48, 94); g.fill(); g.fillStyle = '#fff'; g.font = '900 60px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 48, 45); })); }
export function pointer() { return tex(canvas(96, 96, g => { g.beginPath(); g.moveTo(34, 8); g.lineTo(62, 8); g.lineTo(62, 44); g.lineTo(86, 44); g.lineTo(48, 88); g.lineTo(10, 44); g.lineTo(34, 44); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#2a1238'; g.stroke(); g.fillStyle = '#fff'; g.fill(); })); }
