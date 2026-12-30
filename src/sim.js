// Deterministic 60 Hz game rules. No rendering here, so tests can run it directly.
export const HZ = 60, LOOP = 30 * HZ, SPEED = 3 / HZ, R = 0.28;
export const LASER_PERIOD = 210, LASER_ON = 120;
export const GUARD_RANGE = 4.6, GUARD_FOV = 0.52, CAM_RANGE = 4.6, CAM_FOV = 0.4;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Sim {
  constructor(level, ghosts = []) {
    this.level = level; this.ghosts = ghosts; this.map = level.map;
    this.h = level.map.length; this.w = level.map[0].length;
    this.plates = []; this.doors = []; this.lasers = [];
    level.map.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'S') this.start = { x, y };
      else if (c === 'L') this.loot = { x, y };
      else if (c === 't') this.lasers.push({ x, y, phase: (x * 37 + y * 53) % LASER_PERIOD, on: false });
      else if (/[a-d]/.test(c)) this.plates.push({ k: c, x, y, down: false });
      else if (/[A-D]/.test(c)) this.doors.push({ k: c.toLowerCase(), x, y, open: false, laser: (level.laser || '').includes(c) });
    }));
    this.doorAt = []; for (const d of this.doors) this.doorAt[d.y * this.w + d.x] = d; // flat grid: this lookup runs thousands of times per frame
    this.guards = (level.guards || []).map(g => {
      const [a, b] = [g.path[0], g.path[1]];
      return { x: a[0], y: a[1], path: g.path, i: 1, step: 1, wait: 0, dir: Math.atan2(b[1] - a[1], b[0] - a[0]), lured: false };
    });
    this.cams = (level.cams || []).map(c => ({ ...c, base: c.dir }));
    this.p = { ...this.start }; this.rec = [this.p.x, this.p.y];
    this.tick = 0; this.hasLoot = false; this.meter = 0; this.state = 'play'; this.cause = '';
    this.world(true);
  }
  ghostPos(i, t = this.tick) {
    const g = this.ghosts[i], k = Math.min(t, g.length / 2 - 1) * 2;
    return { x: g[k], y: g[k + 1] };
  }
  solid(cx, cy) {
    const c = this.map[cy]?.[cx];
    if (c === undefined || c === '#' || c === 'P' || c === 'o') return true;
    const d = this.doorAt[cy * this.w + cx];
    // A door that shuts on you never traps you inside it.
    return !!d && !d.open && !(Math.abs(this.p.x - cx) < 0.5 + R && Math.abs(this.p.y - cy) < 0.5 + R);
  }
  blocked(x, y) {
    for (const sx of [-R, R]) for (const sy of [-R, R]) if (this.solid(Math.round(x + sx), Math.round(y + sy))) return true;
    return false;
  }
  opaque(cx, cy) {
    const c = this.map[cy]?.[cx];
    if (c === undefined || c === '#' || c === 'P') return true;
    const d = this.doorAt[cy * this.w + cx];
    return !!d && !d.open && !d.laser;
  }
  ray(x, y, dir, max) {
    const dx = Math.cos(dir) * 0.08, dy = Math.sin(dir) * 0.08;
    for (let d = 0; d < max; d += 0.08) { x += dx; y += dy; if (this.opaque(Math.round(x), Math.round(y))) return d; }
    return max;
  }
  sees(o, t, range, fov) {
    const dx = t.x - o.x, dy = t.y - o.y, d = Math.hypot(dx, dy);
    if (d > range) return false;
    const a = Math.atan2(dy, dx);
    return (d < 0.6 || Math.abs(wrap(a - o.dir)) < fov) && this.ray(o.x, o.y, a, d) >= d;
  }
  watched(t) {
    return this.guards.some(g => this.sees(g, t, GUARD_RANGE, GUARD_FOV)) || this.cams.some(c => this.sees(c, t, CAM_RANGE, CAM_FOV));
  }
  burning(t) { return this.lasers.some(l => l.on && Math.abs(t.x - l.x) < 0.45 && Math.abs(t.y - l.y) < 0.45); }
  touching(t) { return this.guards.some(g => Math.hypot(g.x - t.x, g.y - t.y) < 0.6); }
  world(withPlayer) {
    const bodies = this.ghosts.map((_, i) => this.ghostPos(i));
    if (withPlayer) bodies.push(this.p);
    for (const p of this.plates) p.down = bodies.some(b => Math.hypot(b.x - p.x, b.y - p.y) < 0.5);
    for (const d of this.doors) d.open = this.plates.every(p => p.k !== d.k || p.down);
    for (const l of this.lasers) l.on = (this.tick + l.phase) % LASER_PERIOD < LASER_ON;
    for (const c of this.cams) c.dir = c.base + Math.sin(this.tick / 75) * c.sweep;
  }
  moveGuards() {
    for (const g of this.guards) {
      let near = null, best = 1e9;
      this.ghosts.forEach((_, i) => {
        const b = this.ghostPos(i), d = Math.hypot(b.x - g.x, b.y - g.y);
        if (d < best && d > 0.05 && this.sees(g, b, GUARD_RANGE, GUARD_FOV)) { near = b; best = d; }
      });
      g.lured = !!near;
      const n = g.path[g.i], tgt = near || { x: n[0], y: n[1] };
      const dx = tgt.x - g.x, dy = tgt.y - g.y, d = Math.hypot(dx, dy);
      if (!near && g.wait > 0) { g.wait--; continue; }
      if (d > 0.03) {
        const diff = wrap(Math.atan2(dy, dx) - g.dir);
        g.dir = wrap(g.dir + Math.max(-0.05, Math.min(0.05, diff)));
        if (!near && Math.abs(diff) < 0.4) { const s = Math.min(d, 1.4 / HZ); g.x += dx / d * s; g.y += dy / d * s; }
      } else if (!near) {
        g.x = n[0]; g.y = n[1]; g.wait = 45;
        if (g.i + g.step < 0 || g.i + g.step >= g.path.length) g.step *= -1;
        g.i += g.step;
      }
    }
  }
  // ix, iy: input vector with length <= 1. player=false advances only the world (used by the solver).
  step(ix = 0, iy = 0, player = true) {
    if (this.state !== 'play') return;
    this.tick++;
    if (player) {
      const p = this.p, vx = ix * SPEED, vy = iy * SPEED;
      const mx = vx && !this.blocked(p.x + vx, p.y), my0 = p.y;
      if (mx) p.x += vx;
      const my = vy && !this.blocked(p.x, p.y + vy);
      if (my) p.y += vy;
      // Slide around corners into one-tile openings instead of sticking.
      if (vx && !mx && Math.abs(ix) > 0.5) this.nudge('y', Math.round(p.x + Math.sign(vx)), Math.round(my0));
      if (vy && !my && Math.abs(iy) > 0.5) this.nudge('x', Math.round(p.x), Math.round(p.y + Math.sign(vy)));
      this.rec.push(p.x, p.y);
    }
    this.world(player); this.moveGuards();
    if (!player) return;
    const p = this.p;
    if (Math.hypot(p.x - this.loot.x, p.y - this.loot.y) < 0.7) this.hasLoot = true;
    this.seen = this.watched(p);
    this.meter = Math.max(0, Math.min(1, this.meter + (this.seen ? 1 / 30 : -1 / 60)));
    if (this.burning(p)) { this.state = 'caught'; this.cause = 'laser'; }
    else if (this.meter >= 1 || this.touching(p)) { this.state = 'caught'; this.cause = 'seen'; }
    else if (this.hasLoot && Math.hypot(p.x - this.start.x, p.y - this.start.y) < 0.6) this.state = 'won';
    else if (this.tick >= LOOP) this.state = 'timeup';
  }
  nudge(axis, cx, cy) {
    if (this.solid(cx, cy)) return;
    const p = this.p, d = (axis === 'x' ? cx : cy) - p[axis], s = Math.sign(d) * Math.min(Math.abs(d), SPEED * 0.8);
    const q = { x: p.x, y: p.y }; q[axis] += s;
    if (!this.blocked(q.x, q.y)) p[axis] = q[axis];
  }
}
export function stars(level, ghosts, ticks) { return 1 + (ghosts <= level.par ? 1 : 0) + (ticks <= level.time * HZ ? 1 : 0); }
