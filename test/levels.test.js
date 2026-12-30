import { LEVELS } from '../src/levels.js';
import { Sim, stars } from '../src/sim.js';
import { solve } from './solver.js';
let bad = 0;
LEVELS.forEach((l, i) => {
  const errs = [], w = l.map[0].length;
  if (l.map.some(r => r.length !== w)) errs.push('ragged map');
  const s = new Sim(l);
  for (const g of l.guards || []) g.path.forEach((a, k) => {
    const b = g.path[k + 1] || a;
    for (let t = 0; t <= 20; t++) if (s.solid(Math.round(a[0] + (b[0] - a[0]) * t / 20), Math.round(a[1] + (b[1] - a[1]) * t / 20))) { errs.push('guard walks into solid ' + a + '->' + b); break; }
  });
  // Alone, with every door shut, the loot must be out of reach.
  const seen = new Set([s.start.x + ',' + s.start.y]), q = [s.start]; s.p = { x: -9, y: -9 };
  for (const d of s.doors) d.open = false;
  while (q.length) { const c = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c.x + dx, y = c.y + dy, k = x + ',' + y; if (!seen.has(k) && !s.solid(x, y)) { seen.add(k); q.push({ x, y }); } } }
  if (seen.has(s.loot.x + ',' + s.loot.y)) errs.push('loot reachable without ghosts');
  const r = solve(l);
  if (r.fail) errs.push(r.fail); else { if (stars(l, r.ghosts.length, r.ticks) < 3) errs.push(`3 stars not reached by bot (${r.secs.toFixed(1)}s vs ${l.time}s)`); }
  if (r.ghosts && r.ghosts.length > l.max) errs.push('too many ghosts');
  console.log(`${errs.length ? 'FAIL' : 'ok  '} ${i + 1} ${l.en} ${r.secs ? r.secs.toFixed(1) + 's / ' + l.time + 's' : ''} ${errs.join('; ')}`); bad += errs.length;
});
process.exit(bad ? 1 : 0);
