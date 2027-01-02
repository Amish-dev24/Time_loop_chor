import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { wallPanel, floorPicture, dot, bubble, pointer, rnd, reseed } from './textures.js';
import { Bake, box, cyl, ball, cone, torus, dome } from './bake.js';
import { thief, ghost, guard, animate, face, GHOST } from './people.js';
import { GUARD_RANGE, GUARD_FOV, CAM_RANGE, CAM_FOV, LASER_PERIOD } from './sim.js';

const WALL = 0.78, LOW = 0.26, DOOR = 0.82, HALF = Math.PI / 2, FX = 170, FLIES = 34;
const KEY = { a: 0xffb31a, b: 0x12e0c0, c: 0xff4fa0, d: 0x7f95ff };
// Each haveli has its own colours. Levels cycle through them.
const THEMES = [
  { wall: 0xf08058, top: 0xd96a4a, trim: 0xffe3b0, tile: ['#e9d3ae', '#2f9c95'], motif: '#f4c65a', rug: '#b3213f', rug2: '#7d1638', dome: 0x23b5a8, ground: 0x1d5a4a, leaf: [0x2f9a5c, 0x3cb56a, 0x1f7d57] },
  { wall: 0x3f7fe0, top: 0x4274cf, trim: 0xffffff, tile: ['#e6e3da', '#4a86cf'], motif: '#ffd06a', rug: '#d8543a', rug2: '#a5362f', dome: 0xffb84a, ground: 0x1c4a66, leaf: [0x2a8f86, 0x3aad8e, 0x23766f] },
  { wall: 0x2cab7c, top: 0x2f9a78, trim: 0xffe08a, tile: ['#eadfb8', '#58a86f'], motif: '#e8743f', rug: '#7a2c92', rug2: '#55206e', dome: 0xff7f50, ground: 0x24503a, leaf: [0x57a83c, 0x7cc24a, 0x3f8a3a] },
  { wall: 0xb45ad6, top: 0x9550bd, trim: 0xffdcc0, tile: ['#ecd3d6', '#9c62b8'], motif: '#ffc861', rug: '#1f8a8c', rug2: '#15636e', dome: 0xff6f9c, ground: 0x34335f, leaf: [0x4a78b8, 0x7a62c4, 0x3b8f94] },
];
export const QUALITY = {
  low: { ratio: 1, shadow: 1024, tile: 48, live: false },
  medium: { ratio: 1.6, shadow: 1536, tile: 72, live: false },
  high: { ratio: 2, shadow: 2048, tile: 96, live: true },
};
export class View {
  constructor(el) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.08;
    this.cam = new THREE.PerspectiveCamera(36, 1, 1, 80);
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    const t = this.tex = { wall: wallPanel(), dot: dot(), alert: bubble('!', '#ff2f45'), lure: bubble('?', '#1fa7ff'), pointer: pointer() }, basic = o => new THREE.MeshBasicMaterial(o);
    // Shared for the whole session, so shaders compile once and not on every retry.
    this.mat = {
      soft: { paint: new THREE.MeshLambertMaterial({ vertexColors: true }), wall: new THREE.MeshLambertMaterial({ vertexColors: true, map: t.wall }) },
      rich: { paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMap: this.env, envMapIntensity: 0.35 }), wall: new THREE.MeshStandardMaterial({ vertexColors: true, map: t.wall, roughness: 0.7, envMap: this.env, envMapIntensity: 0.25 }) },
      gold: new THREE.MeshStandardMaterial({ color: 0xffc530, metalness: 0.85, roughness: 0.25, envMap: this.env, emissive: 0xb86a00, emissiveIntensity: 0.55 }), gem: new THREE.MeshStandardMaterial({ color: 0xff2458, emissive: 0xff1048, emissiveIntensity: 0.7, roughness: 0.05, envMap: this.env }),
      lit: basic({ vertexColors: true }), glow: basic({ map: t.dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), blob: basic({ map: t.dot, color: 0x0a0420, transparent: true, opacity: 0.6, depthWrite: false }),
      arrow: new THREE.SpriteMaterial({ map: t.pointer, depthTest: false }), ring: basic({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }), laser: basic({ color: 0xff2338 }), cone: basic({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    };
    this.keep = new Set([this.mat.soft, this.mat.rich].flatMap(o => Object.values(o)).concat(Object.values(this.mat).filter(m => m.isMaterial)));
    this.focus = new THREE.Vector3(); this.q = 'medium'; this.scale = 1; this.shake = 0; this.target = null; this.menu = true; this.cine = false; this.cineT = 0;
  }
  cineStart() { this.cine = true; this.cineT = 0; }
  cineStop() { this.cine = false; }
  setQuality(q, scale = 1) { const same = q === this.q; this.q = q; this.scale = scale; if (this.sim && !same) this.load(this.sim); this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight, Q = QUALITY[this.q];
    this.r.setPixelRatio(Math.min(devicePixelRatio, Q.ratio) * this.scale); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.composer?.passes.forEach(p => p.dispose?.()); this.composer?.dispose(); this.composer = null;
    if (Q.live && this.scene) {
      const pr = this.r.getPixelRatio(), rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 }), c = this.composer = new EffectComposer(this.r, rt);
      c.setPixelRatio(pr); c.setSize(w, h); c.addPass(new RenderPass(this.scene, this.cam)); c.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.22, 0.4, 2.4)); c.addPass(new OutputPass());
    }
  }
  clear() { this.scene?.traverse(o => { o.geometry?.dispose(); if (o.isLight) o.shadow?.dispose?.(); if (o.material && !this.keep.has(o.material)) { if (o.material.map && !Object.values(this.tex).includes(o.material.map)) o.material.map.dispose(); o.material.dispose(); } }); }
  put(g, m, x = 0, y = 0, z = 0, parent = this.scene) { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); parent.add(q); return q; }
  // A retry or a new ghost keeps the built haveli and only resets what moves. That removes the hitch.
  load(sim) {
    const key = sim.map.join() + this.q; this.sim = sim; if (key !== this.key) { this.key = key; this.build(sim); }
    while (this.ghosts.length < sim.ghosts.length) { const g = ghost(this.ghosts.length); g.userData.halo = this.flat(GHOST[this.ghosts.length % 5], 1.5, g); this.scene.add(g); this.ghosts.push(g); }
    this.ghosts.forEach((g, i) => { g.visible = i < sim.ghosts.length; });
    this.focusOn(sim.p.x, sim.p.y, 1); this.last = null; this.shake = 0; this.pop = 0;
  }
  flat(color, size, parent) { const g = new THREE.PlaneGeometry(size, size); g.rotateX(-HALF); const m = this.put(g, new THREE.MeshBasicMaterial({ map: this.tex.dot, color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0.03, 0, parent); return m; }
  build(sim) {
    this.clear(); const Q = QUALITY[this.q], s = this.scene = new THREE.Scene(), { w, h } = sim, cx = (w - 1) / 2, cz = (h - 1) / 2, M = this.M = this.mat[Q.live ? 'rich' : 'soft'], th = THEMES[Math.max(0, (sim.level.n || 0)) % THEMES.length];
    s.background = new THREE.Color(th.ground).multiplyScalar(0.55); this.ghosts = [];
    s.add(new THREE.HemisphereLight(0xe2e4ff, 0xc08a78, 1.75));
    const sun = new THREE.DirectionalLight(0xffe9cf, 2.1); sun.position.set(cx - 6, 13, cz - 5); sun.target.position.set(cx, 0, cz); s.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); const sc = sun.shadow.camera, e = Math.max(w, h) / 2 + 3; sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = 1; sc.far = 40; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; sun.shadow.intensity = 0.62;
    this.lamps = []; for (let x = 1; x < w - 1; x += 1) if (sim.map[1][x] !== '#' && (x - 2) % 4 === 0) this.lamps.push([x, 0]);
    const fg = new THREE.PlaneGeometry(w, h); fg.rotateX(-HALF); const pic = floorPicture(sim, th, this.lamps, Q.tile);
    this.put(fg, Q.live ? new THREE.MeshStandardMaterial({ map: pic, roughness: 0.28, envMap: this.env, envMapIntensity: 0.3 }) : new THREE.MeshLambertMaterial({ map: pic }), cx, 0, cz).receiveShadow = true;
    this.walls(sim, th); this.scenery(sim, th, cx, cz); this.props(sim);
    this.me = thief(M.paint); s.add(this.me); this.guards = sim.guards.map(g => { const m = guard(M.paint); m.rotation.y = -g.dir; s.add(m); return m; });
    const bg = new THREE.PlaneGeometry(1.05, 1.05); bg.rotateX(-HALF); for (const m of [this.me, ...this.guards]) { if (Q.live) m.userData.meshes.forEach(q => { q.castShadow = true; }); else this.put(bg, this.mat.blob, 0.03, 0.022, 0.03, m); }
    const rg = new THREE.RingGeometry(0.4, 0.46, 36); rg.rotateX(-HALF); this.ring = this.put(rg, this.mat.ring, 0, 0.026, 0);
    this.gCones = sim.guards.map(() => this.fan(0xffd23c)); this.cCones = sim.cams.map(() => this.fan(0xff3a4c));
    this.signs = sim.guards.map(() => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.alert, depthTest: false })); p.scale.setScalar(0.62); p.visible = false; s.add(p); return p; });
    // Bouncing arrow over the next goal.
    this.arrow = new THREE.Sprite(this.mat.arrow); this.arrow.scale.setScalar(0.85); this.arrow.renderOrder = 5; s.add(this.arrow);
    this.particles(sim);
    s.traverse(o => { if (o.isMesh) o.updateMatrix(); }); this.r.shadowMap.autoUpdate = Q.live; this.r.shadowMap.needsUpdate = true; if (Q.live) this.resize();
  }
  walls({ map, w, h }, th) {
    const H = (x, y) => map[y]?.[x] === '#' ? (y === h - 1 ? LOW : WALL) : 0, P = [], N = [], U = [], C = [], base = new THREE.Color(th.wall), warm = new THREE.Color(0xffb35c), c = new THREE.Color(), b = new Bake();
    const quad = (x0, z0, x1, z1, hh, nx, nz) => {
      let near = 9; for (const [lx, ly] of this.lamps) near = Math.min(near, Math.hypot((x0 + x1) / 2 - lx, (z0 + z1) / 2 - ly - 0.5)); const k = Math.max(0, 1 - near / 2.6) * 0.55;
      for (const [x, y, z, u, v] of [[x0, 0, z0, 0, 0], [x1, 0, z1, 1, 0], [x1, hh, z1, 1, 1], [x0, 0, z0, 0, 0], [x1, hh, z1, 1, 1], [x0, hh, z0, 0, 1]]) { P.push(x, y, z); N.push(nx, 0, nz); U.push(u, hh < WALL ? v * 0.12 : v); c.copy(base).lerp(warm, k).multiplyScalar(v ? 1.1 + k : 0.55 + k * 0.5); C.push(c.r, c.g, c.b); }
    };
    map.forEach((r, y) => [...r].forEach((ch, x) => {
      const t = H(x, y); if (!t) return; const x0 = x - 0.5, x1 = x + 0.5, z0 = y - 0.5, z1 = y + 0.5;
      b.add(box(1, 0.04, 1), th.top, [x, t - 0.02, y]); if ((x + y) % 2 === 0) b.add(cyl(0.2, 0.2, 0.012, 4), th.trim, [x, t + 0.004, y]);
      if (H(x, y + 1) < t) { quad(x0, z1, x1, z1, t, 0, 1); b.add(box(1.1, 0.09, 0.13), th.trim, [x, t + 0.02, z1 - 0.02]); }
      if (H(x, y - 1) < t) { quad(x1, z0, x0, z0, t, 0, -1); b.add(box(1.1, 0.09, 0.13), th.trim, [x, t + 0.02, z0 + 0.02]); }
      if (H(x + 1, y) < t) { quad(x1, z1, x1, z0, t, 1, 0); b.add(box(0.13, 0.09, 1.1), th.trim, [x1 - 0.02, t + 0.02, y]); }
      if (H(x - 1, y) < t) { quad(x0, z0, x0, z1, t, -1, 0); b.add(box(0.13, 0.09, 1.1), th.trim, [x0 + 0.02, t + 0.02, y]); }
    }));
    const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k));
    const m = this.put(g, this.M.wall); m.castShadow = m.receiveShadow = true;
    // Small domed towers on the corners.
    for (const [x, z, t] of [[0, 0, WALL], [w - 1, 0, WALL], [0, h - 1, LOW], [w - 1, h - 1, LOW]]) { b.add(cyl(0.42, 0.46, 0.12, 8), th.trim, [x, t + 0.06, z]); for (const [a, d] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.add(cyl(0.05, 0.05, 0.4, 6), th.trim, [x + a * 0.24, t + 0.3, z + d * 0.24]); b.add(cyl(0.46, 0.4, 0.07, 8), th.trim, [x, t + 0.52, z]).add(dome(0.38), th.dome, [x, t + 0.55, z], { s: [1, 1.1, 1], shade: 0.3 }).add(cone(0.045, 0.22, 6), 0xffd04a, [x, t + 1.05, z]); }
    this.stat = b;
  }
  scenery(sim, th, cx, cz) {
    const b = this.stat, { w, h } = sim, lit = new Bake(), glow = []; reseed(41 + w * 3 + h);
    const G = new THREE.CircleGeometry(34, 40); G.rotateX(-HALF); b.add(G, th.ground, [cx, -0.05, cz]); b.add(box(w + 1.5, 0.05, h + 1.5), 0xd9b88c, [cx, -0.035, cz]);
    for (let i = 0; i < 90; i++) {
      const x = cx + (rnd() - 0.5) * (w + 15), z = cz + (rnd() - 0.5) * (h + 11); if (Math.abs(x - cx) < w / 2 + 1.4 && Math.abs(z - cz) < h / 2 + 1.3) continue;
      const leaf = th.leaf[i % 3], k = 0.6 + rnd() * 0.6;
      if (i % 3 === 0 && z < h - 1) { b.add(cyl(0.07, 0.11, 0.7, 6), 0x7a4a2c, [x, 0.3, z]); b.add(new THREE.IcosahedronGeometry(0.62 * k, 1), leaf, [x, 0.95, z], { shade: 0.45 }).add(new THREE.IcosahedronGeometry(0.4 * k, 1), th.leaf[(i + 1) % 3], [x + 0.3 * k, 1.25, z + 0.15], { shade: 0.35 }); }
      else if (i % 3 === 1) { b.add(new THREE.IcosahedronGeometry(0.36 * k, 1), leaf, [x, 0.14, z], { s: [1.2, 0.8, 1.1], shade: 0.5 }); for (let j = 0; j < 4; j++) b.add(ball(0.055, 6), [0xff6f91, 0xffd84a, 0xffffff][j % 3], [x + (rnd() - 0.5) * 0.6 * k, 0.32 * k + 0.08, z + (rnd() - 0.2) * 0.4 * k]); }
      else b.add(cone(0.1, 0.22, 5), leaf, [x, 0.06, z], { shade: 0.4 });
    }
    sim.map.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === 'P') b.add(cyl(0.44, 0.48, 0.14, 8), th.trim, [x, 0.07, y]).add(cyl(0.27, 0.31, 0.95, 14), th.wall, [x, 0.55, y], { shade: 0.35 }).add(torus(0.3, 0.05), 0xffd04a, [x, 0.3, y], { r: [HALF, 0, 0] }).add(cyl(0.45, 0.28, 0.2, 8), th.trim, [x, 1.08, y]).add(dome(0.3), th.dome, [x, 1.18, y]).add(ball(0.06, 8), 0xffd04a, [x, 1.5, y]);
      if (c === 'o') {
        if ((x + y) % 2) { b.add(ball(0.33, 14), 0xc9653a, [x, 0.3, y], { s: [1, 0.95, 1], shade: 0.45 }).add(cyl(0.2, 0.16, 0.14), 0xc9653a, [x, 0.62, y]).add(torus(0.2, 0.035), 0xffe3b0, [x, 0.69, y], { r: [HALF, 0, 0] }).add(torus(0.325, 0.022), 0xffe3b0, [x, 0.36, y], { r: [HALF, 0, 0] }); for (let i = 0; i < 6; i++) b.add(ball(0.13, 8), th.leaf[i % 3], [x + Math.cos(i) * 0.17, 0.82 + (i % 2) * 0.1, y + Math.sin(i) * 0.17], { shade: 0.3 }); }
        else { const r = [0, 0.18, 0]; b.add(box(0.74, 0.5, 0.74), 0xb8743a, [x, 0.25, y], { r, shade: 0.35 }).add(box(0.8, 0.08, 0.8), 0xffc95c, [x, 0.52, y], { r }).add(box(0.8, 0.07, 0.8), 0xffc95c, [x, 0.06, y], { r }).add(box(0.12, 0.5, 0.78), 0xffc95c, [x, 0.27, y], { r }).add(cyl(0.12, 0.17, 0.2), 0x25b9ad, [x, 0.66, y]).add(cyl(0.07, 0.1, 0.1), 0x25b9ad, [x, 0.8, y]); }
      }
    }));
    for (const [x, y] of this.lamps) { b.add(cyl(0.03, 0.03, 0.2, 6), 0x5a3a20, [x, WALL + 0.02, y + 0.56], { r: [HALF, 0, 0] }).add(cone(0.15, 0.13, 6), 0xffc445, [x, WALL + 0.03, y + 0.66]).add(cyl(0.12, 0.08, 0.05, 6), 0xffc445, [x, WALL - 0.27, y + 0.66]); lit.add(cyl(0.11, 0.09, 0.22, 6), 0xfff0a0, [x, WALL - 0.14, y + 0.66]); glow.push([x, WALL - 0.1, y + 0.75, 1.9, 0xff9a30]); }
    // Coloured bunting along the back wall.
    for (let x = 0; x < w - 1; x += 0.4) { const u = (x % 3.2) / 3.2, y = WALL + 0.55 - Math.sin(u * Math.PI) * 0.26; lit.add(cone(0.1, 0.2, 3), [0xff5470, 0xffd34a, 0x35d6c4, 0xffffff][Math.round(x / 0.4) % 4], [x + 0.2, y, 0.1], { r: [Math.PI, 0, 0], s: [1, 1, 0.25] }); }
    for (let x = 0; x < w; x += 3.2) b.add(cyl(0.035, 0.045, 0.7, 6), 0xffe3b0, [x, WALL + 0.32, 0.1]);
    const st = this.put(b.done(), this.M.paint); st.castShadow = st.receiveShadow = true; this.put(lit.done(), this.mat.lit); this.glows(glow);
  }
  glows(list) {
    const P = [], U = [], C = [], c = new THREE.Color(), tilt = 0.62; for (const [x, y, z, s, col] of list) { c.set(col).multiplyScalar(0.6); const r = s / 2, dy = r * tilt, dz = r * 0.78; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x + a * r, y + b * dy, z - b * dz + 0.2); U.push((a + 1) / 2, (b + 1) / 2); C.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); this.put(g, this.mat.glow).renderOrder = 3;
  }
  props(sim) {
    const s = this.scene, m = this.M.paint, live = QUALITY[this.q].live, basic = color => new THREE.MeshBasicMaterial({ color }), lay = g => { g.rotateX(-HALF); return g; };
    const eg = lay(new THREE.RingGeometry(0.4, 0.5, 4)); this.exit = this.put(eg, basic(0x3dff96), sim.start.x, 0.025, sim.start.y); this.exitGlow = this.flat(0x2cff8a, 2, this.exit);
    const L = this.loot = new THREE.Group(); L.position.set(sim.loot.x, 0, sim.loot.y); s.add(L); L.scale.setScalar(1.25);
    const chest = this.put(new Bake().add(box(0.6, 0.32, 0.42), 0xb0552a, [0, 0.17, 0], { shade: 0.3 }).add(box(0.64, 0.05, 0.46), 0xffc83c, [0, 0.31, 0]).add(box(0.07, 0.34, 0.45), 0xffc83c, [-0.2, 0.17, 0]).add(box(0.07, 0.34, 0.45), 0xffc83c, [0.2, 0.17, 0]).add(box(0.6, 0.34, 0.07), 0xc9652f, [0, 0.48, -0.24], { r: [-0.25, 0, 0] }).add(box(0.64, 0.05, 0.09), 0xffc83c, [0, 0.65, -0.285], { r: [-0.25, 0, 0] }).done(), m, 0, 0, 0, L); chest.castShadow = live;
    const cb = new Bake().add(ball(0.23, 12), 0xffffff, [0, 0.3, 0], { s: [1.1, 0.55, 0.75] }); for (let i = 0; i < 9; i++) cb.add(cyl(0.065, 0.065, 0.02, 10), 0xffffff, [Math.cos(i * 2.4) * 0.18, 0.4 + (i % 3) * 0.02, Math.sin(i * 2.4) * 0.11], { r: [i, 0, i * 0.7] }); this.coins = this.put(cb.done(), this.mat.gold, 0, 0, 0, L);
    this.gem = this.put(new THREE.OctahedronGeometry(0.13), this.mat.gem, 0, 0.72, 0, L); this.lootGlow = this.flat(0xffb52a, 2.6, L); this.lootGlow.scale.setScalar(0.8);
    this.plates = sim.plates.map(p => { const g = new THREE.Group(); g.position.set(p.x, 0, p.y); s.add(g); this.put(new Bake().add(box(0.88, 0.05, 0.88), 0x33284e, [0, 0.025, 0]).add(torus(0.4, 0.03, 28), 0xffe3b0, [0, 0.05, 0], { r: [HALF, 0, 0] }).done(), m, 0, 0, 0, g); const mat = basic(KEY[p.k]), top = this.put(cyl(0.31, 0.34, 0.09, 24), mat, 0, 0.1, 0, g); this.put(new Bake().add(torus(0.2, 0.025, 24), 0xffffff, [0, 0.048, 0], { r: [HALF, 0, 0] }).add(cyl(0.07, 0.07, 0.01, 12), 0xffffff, [0, 0.05, 0]).done(), this.mat.lit, 0, 0, 0, top); const halo = this.flat(KEY[p.k], 2.1, g); return { top, mat, halo, k: p.k }; });
    const turned = o => { const g = new THREE.Group(); g.position.set(o.x, 0, o.y); if (sim.map[o.y][o.x - 1] === '#') g.rotation.y = HALF; s.add(g); return g; }; // barrier spans local Z
    const posts = (g, hh, color) => this.put(new Bake().add(box(0.2, hh, 0.1), 0x33284e, [0, hh / 2, -0.46]).add(box(0.2, hh, 0.1), 0x33284e, [0, hh / 2, 0.46]).add(ball(0.09, 8), color, [0, hh + 0.05, -0.46]).add(ball(0.09, 8), color, [0, hh + 0.05, 0.46]).done(), m, 0, 0, 0, g);
    const beams = (n, gap) => { const b = new Bake(); for (let i = 0; i < n; i++) b.add(cyl(0.022, 0.022, 0.88, 6), 0xffffff, [0, 0.13 + i * gap, 0], { r: [HALF, 0, 0] }); return b.done(); };
    this.doors = sim.doors.map(d => {
      const g = turned(d), mat = basic(KEY[d.k]), move = new THREE.Group(); g.add(move);
      if (d.laser) { posts(g, 0.95, KEY[d.k]); this.put(beams(5, 0.18), mat, 0, 0, 0, move); }
      else { const b = new Bake().add(box(0.2, DOOR, 1), 0x9a4f28, [0, DOOR / 2, 0], { shade: 0.35 }); for (const y of [0.16, 0.62]) b.add(box(0.24, 0.07, 1), 0xffc83c, [0, y, 0]); for (const z of [-0.33, -0.11, 0.11, 0.33]) for (const x of [-0.12, 0.12]) b.add(ball(0.035, 6), 0xffe08a, [x, 0.4, z]); this.put(b.done(), m, 0, 0, 0, move).castShadow = live; this.put(new Bake().add(box(0.3, 0.09, 1), 0xffffff, [0, DOOR + 0.02, 0]).add(torus(0.13, 0.035), 0xffffff, [0.13, 0.4, 0], { r: [0, HALF, 0] }).add(torus(0.13, 0.035), 0xffffff, [-0.13, 0.4, 0], { r: [0, HALF, 0] }).done(), mat, 0, 0, 0, move); }
      return { move, mat, k: d.k, laser: d.laser };
    });
    this.lasers = sim.lasers.map(l => { const g = turned(l); posts(g, 0.95, 0xff3048); const b = this.put(beams(4, 0.22), this.mat.laser, 0, 0, 0, g), warn = basic(0xff2030); this.put(lay(new THREE.PlaneGeometry(0.34, 0.82)), warn, 0, 0.024, 0, g); return { beams: b, warn, halo: this.flat(0xff2030, 1.8, g) }; });
    this.cams = sim.cams.map(c => { this.put(new Bake().add(cyl(0.05, 0.08, 1.2, 8), 0x33284e, [0, 0.6, 0]).add(cyl(0.16, 0.2, 0.08, 8), 0xffc83c, [0, 0.04, 0]).done(), m, c.x, 0, c.y); return this.put(new Bake().add(box(0.42, 0.24, 0.26), 0xf4f0ff, [0.05, 0, 0]).add(box(0.46, 0.05, 0.3), 0xff3b4e, [0.05, 0.13, 0]).add(cyl(0.1, 0.1, 0.1), 0x221a38, [0.3, 0, 0], { r: [0, 0, HALF] }).add(ball(0.065, 10), 0xff2b3c, [0.34, 0, 0]).done(), m, c.x, 1.28, c.y); });
  }
  fan(color) {
    const g = new THREE.BufferGeometry(), c = new THREE.Color(color), col = new Float32Array(26 * 4), ix = []; for (let i = 0; i < 26; i++) col.set([c.r, c.g, c.b, i ? 0.3 : 1], i * 4); for (let i = 1; i < 25; i++) ix.push(0, i + 1, i);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(26 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(ix); const m = this.put(g, this.mat.cone.clone()); m.frustumCulled = false; m.renderOrder = 1; return m;
  }
  cone(mesh, o, range, fov, hot) {
    const p = mesh.geometry.attributes.position; p.setXYZ(0, o.x, 0.034, o.y);
    for (let i = 0; i < 25; i++) { const a = o.dir - fov + fov * 2 * i / 24, d = this.sim.ray(o.x, o.y, a, range); p.setXYZ(i + 1, o.x + Math.cos(a) * d, 0.034, o.y + Math.sin(a) * d); }
    p.needsUpdate = true; mesh.material.opacity = hot ? 0.95 : 0.62;
  }
  // One pool for fireflies and every burst: a single draw call.
  particles({ w, h }) {
    const n = FX + FLIES, g = new THREE.BufferGeometry(); this.pt = Array.from({ length: n }, (_, i) => i < FLIES ? { fly: 1, x: rnd() * (w + 6) - 3, z: rnd() * (h + 4) - 3, o: rnd() * 9 } : { life: 0 }); this.ptN = 0;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-50), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ map: this.tex.dot, size: 0.3, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.points.frustumCulled = false; this.points.renderOrder = 4; this.scene.add(this.points);
  }
  burst(x, z, colors, n = 24, power = 1, y = 0.5) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = (0.6 + Math.random() * 2) * power, c = new THREE.Color(colors[i % colors.length]); this.pt[FLIES + this.ptN] = { x, y, z, vx: Math.cos(a) * v, vy: (1.5 + Math.random() * 2.6) * power, vz: Math.sin(a) * v, life: 1, k: 0.9 + Math.random() * 0.8, c }; this.ptN = (this.ptN + 1) % FX; }
  }
  fx(name) {
    const { p, start, loot } = this.sim;
    if (name === 'loot') { this.burst(loot.x, loot.y, [0xffc52e, 0xfff0a0, 0xff4a78], 44, 1.1); this.pop = 1; }
    if (name === 'win') this.burst(start.x, start.y, [0xffd34a, 0xff5470, 0x35d6ff, 0x5dffa6], 90, 1.5);
    if (name === 'caught') { this.shake = 1; this.burst(p.x, p.y, [0xff3040, 0xff9040], 26); }
    if (name === 'ghost') this.burst(start.x, start.y, [GHOST[(this.sim.ghosts.length - 1 + 5) % 5]], 34, 0.9);
    if (name === 'plate') this.burst(p.x, p.y, [0xfff0a0], 10, 0.6, 0.1); if (name === 'step') this.burst(p.x, p.y, [0x5a4a3a], 2, 0.25, 0.05);
  }
  movePoints(dt, time) {
    const P = this.points.geometry.attributes.position, C = this.points.geometry.attributes.color;
    this.pt.forEach((q, i) => {
      if (q.fly) { P.setXYZ(i, q.x + Math.sin(time * 0.4 + q.o) * 0.9, 0.9 + Math.sin(time * 0.9 + q.o * 2) * 0.4, q.z + Math.cos(time * 0.33 + q.o) * 0.8); const b = 0.25 + 0.45 * Math.max(0, Math.sin(time * 1.7 + q.o * 3)); C.setXYZ(i, b, b * 0.85, b * 0.3); return; }
      if (q.life <= 0) return; q.life -= dt * q.k; if (q.life <= 0) { P.setXYZ(i, 0, -50, 0); return; }
      q.vy -= 7 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.05) { q.y = 0.05; q.vy *= -0.4; } P.setXYZ(i, q.x, q.y, q.z); const f = Math.min(1, q.life * 1.6); C.setXYZ(i, q.c.r * f, q.c.g * f, q.c.b * f);
    }); P.needsUpdate = C.needsUpdate = true;
  }
  focusOn(px, pz, k) {
    const { w, h } = this.sim, hw = Math.max(0, w / 2 - 7.4), hh = Math.max(0, h / 2 - 4.1), cx = (w - 1) / 2, cz = (h - 1) / 2, c = THREE.MathUtils.clamp;
    this.focus.x += (c(px, cx - hw, cx + hw) - this.focus.x) * k; this.focus.z += (c(pz, cz - hh, cz + hh) - this.focus.z) * k;
  }
  frame(prev, a, dt, time) {
    const { sim } = this, mix = (p, q) => p + (q - p) * a, L = this.last || {}; this.last = { g: [], w: [] };
    const px = mix(prev.x, sim.p.x), pz = mix(prev.y, sim.p.y), mv = L.p ? Math.hypot(px - L.p[0], pz - L.p[1]) : 0;
    animate(this.me, mv, dt, time); this.me.position.set(px, 0, pz); if (mv > 0.002) face(this.me, Math.atan2(pz - L.p[1], px - L.p[0]), dt); this.last.p = [px, pz];
    this.me.userData.sack.visible = sim.hasLoot; this.coins.visible = this.gem.visible = this.lootGlow.visible = !sim.hasLoot; this.gem.rotation.y = time * 2; this.gem.position.y = 0.74 + Math.sin(time * 2.5) * 0.06; this.pop = Math.max(0, (this.pop || 0) - dt * 3); this.loot.scale.setScalar(1.25 + Math.sin(this.pop * Math.PI) * 0.35);
    this.ring.position.set(px, 0.026, pz); this.mat.ring.color.setHex(sim.meter > 0.02 ? 0xff3040 : 0xffffff);
    const go = sim.hasLoot ? 1 : 0; this.exit.material.color.set(0x3dff96).multiplyScalar(go ? 1 + Math.sin(time * 7) * 0.3 : 0.75); this.exitGlow.material.opacity = go ? 0.75 + Math.sin(time * 7) * 0.25 : 0.25; this.exit.rotation.y = go * time;
    const tg = this.target; this.arrow.visible = !!tg && !this.menu; if (tg) { this.arrow.position.set(tg.x, 1.5 + Math.abs(Math.sin(time * 4)) * 0.28, tg.y); this.mat.arrow.color.setHex(tg.color || 0xffffff); }
    sim.ghosts.forEach((_, i) => { const m = this.ghosts[i]; if (!m) return; const A = sim.ghostPos(i, Math.max(0, sim.tick - 1)), B = sim.ghostPos(i), x = mix(A.x, B.x), z = mix(A.y, B.y), l = L.g?.[i], d = l ? Math.hypot(x - l[0], z - l[1]) : 0; animate(m, d, dt, time + i); m.position.set(x, 0, z); if (d > 0.002) face(m, Math.atan2(z - l[1], x - l[0]), dt); this.last.g[i] = [x, z]; });
    const f = Math.min(1, dt * 25); sim.guards.forEach((g, i) => { const m = this.guards[i], l = L.w?.[i] || [g.x, g.y], x = l[0] + (g.x - l[0]) * f, z = l[1] + (g.y - l[1]) * f; animate(m, Math.hypot(x - l[0], z - l[1]), dt, time); m.position.set(x, 0, z); face(m, g.dir, dt, 20); this.last.w[i] = [x, z]; const hot = sim.meter > 0.02 && sim.sees(g, sim.p, GUARD_RANGE, GUARD_FOV); this.cone(this.gCones[i], g, GUARD_RANGE, GUARD_FOV, hot); const q = this.signs[i]; q.visible = hot || g.lured; if (q.visible) { q.material.map = hot ? this.tex.alert : this.tex.lure; q.position.set(x, 2.05 + Math.sin(time * 9) * 0.06, z); } });
    sim.cams.forEach((c, i) => { this.cams[i].rotation.y = -c.dir; this.cone(this.cCones[i], c, CAM_RANGE, CAM_FOV, sim.seen); });
    sim.plates.forEach((p, i) => { const o = this.plates[i]; o.top.position.y += ((p.down ? 0.045 : 0.1) - o.top.position.y) * Math.min(1, dt * 18); o.mat.color.setHex(KEY[p.k]).multiplyScalar(p.down ? 1.15 : 0.85); o.halo.material.opacity = p.down ? 0.95 : 0.3 + Math.sin(time * 3 + i) * 0.12; });
    sim.doors.forEach((d, i) => { const o = this.doors[i]; if (o.laser) o.move.visible = !d.open; else o.move.position.y += ((d.open ? -DOOR - 0.09 : 0) - o.move.position.y) * Math.min(1, dt * 13); });
    sim.lasers.forEach((l, i) => { const o = this.lasers[i], t = (sim.tick + l.phase) % LASER_PERIOD, soon = t > LASER_PERIOD - 30; o.beams.visible = o.halo.visible = l.on; o.warn.color.setHex(l.on ? 0xff2038 : soon && t % 10 < 5 ? 0xffc030 : 0x3a1830); });
    this.movePoints(dt, time); this.focusOn(px, pz, L.p ? Math.min(1, dt * 4) : 1);
    // Cutscene: a slow orbit and push-in over the whole haveli, like a GTA-style cinematic.
    if (this.cine) {
      this.cineT += dt; const cx = (sim.w - 1) / 2, cz = (sim.h - 1) / 2, D2 = 13.6 * Math.max(1, 1.62 / this.cam.aspect);
      const e = 1 - Math.pow(0.5, this.cineT * 0.33), ang = -0.75 + this.cineT * 0.12, dist = D2 * (1.28 - 0.32 * e), hgt = D2 * (0.98 - 0.34 * e);
      this.cam.position.set(cx + Math.sin(ang) * dist * 0.62, hgt, cz + Math.cos(ang) * dist * 0.74); this.cam.lookAt(cx, 0.55, cz);
      if (this.composer) this.composer.render(dt); else this.r.render(this.scene, this.cam); return;
    }
    // A lower, closer camera than a plain top view, so faces and walls can be seen.
    const D = 13.6 * Math.max(1, 1.62 / this.cam.aspect), sway = this.menu ? Math.sin(time * 0.25) * 1.6 : 0; this.shake = Math.max(0, this.shake - dt * 2.2); const j = this.shake * this.shake * 0.35, ox = Math.sin(time * 71) * j, oz = Math.cos(time * 57) * j;
    this.cam.position.set(this.focus.x + sway + ox, D * 0.87, this.focus.z + D * 0.57 + oz); this.cam.lookAt(this.focus.x + ox, 0, this.focus.z + 0.05 + oz);
    if (this.composer) this.composer.render(dt); else this.r.render(this.scene, this.cam);
  }
}
