// Plans a safe route through space and time, then replays it through the real rules.
import { Sim, HZ, LOOP } from '../src/sim.js';
const STEP = 20, DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
export function plan(level, ghosts, goals) {
  const s = new Sim(level, ghosts), n = LOOP / STEP, W = s.w;
  // ok[t] = cells safe for the whole step beginning at t
  const layers = [];
  for (let t = 0; t < n; t++) {
    const bad = new Set();
    for (let k = 0; k < STEP; k++) {
      s.step(0, 0, false);
      for (let y = 0; y < s.h; y++) for (let x = 0; x < W; x++) {
        const id = y * W + x; if (bad.has(id)) continue;
        s.p = { x: -9, y: -9 };
        if (s.solid(x, y) || (k % 5 === 0 && s.watched({ x, y })) || s.lasers.some(l => l.on && l.x === x && l.y === y)
          || s.guards.some(g => Math.hypot(g.x - x, g.y - y) < 1.1)) bad.add(id);
      }
    }
    layers.push(bad);
  }
  const start = { x: s.start.x, y: s.start.y, g: 0, prev: null, d: [0, 0] };
  let front = [start]; const seen = new Set();
  for (let t = 0; t < n && front.length; t++) {
    const next = [];
    for (const c of front) for (const d of DIRS) {
      const x = c.x + d[0], y = c.y + d[1], id = y * W + x;
      if (layers[t].has(id) || layers[t].has(c.y * W + c.x)) continue;
      const g = c.g + (x === goals[c.g][0] && y === goals[c.g][1] ? 1 : 0);
      const key = t + ':' + id + ':' + g; if (seen.has(key)) continue; seen.add(key);
      const node = { x, y, g, prev: c, d };
      if (g === goals.length) { const out = []; for (let q = node; q.prev; q = q.prev) out.unshift(q.d); return out; }
      next.push(node);
    }
    front = next;
  }
  return null;
}
export function run(level, ghosts, moves) {
  const s = new Sim(level, ghosts);
  for (const d of moves) for (let k = 0; k < STEP; k++) s.step(d[0], d[1]);
  return s;
}
export function solve(level) {
  const ghosts = [], inputs = [];
  for (const goal of level.plan) {
    const m = plan(level, ghosts, [goal]); if (!m) return { fail: `no route to plate ${goal}` };
    const s = run(level, ghosts, m); if (s.state !== 'play') return { fail: `${s.state} on way to ${goal}` };
    ghosts.push(s.rec); inputs.push(m);
  }
  const probe = new Sim(level), m = plan(level, ghosts, [[probe.loot.x, probe.loot.y], [probe.start.x, probe.start.y]]);
  if (!m) return { fail: 'no route to loot and back' };
  const s = run(level, ghosts, m); inputs.push(m);
  return s.state === 'won' ? { secs: s.tick / HZ, ghosts, inputs, ticks: s.tick } : { fail: s.state + ' on final run' };
}
