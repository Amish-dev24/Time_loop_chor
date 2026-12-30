import * as THREE from 'three';
import { Bake, cyl, ball, cone, torus, cap, dome, box } from './bake.js';
// Big-headed cartoon figures. Each one is a body plus four limbs: five draw calls. They face +X, feet at y=0.
const HALF = Math.PI / 2;
function figure(mat, parts, scale) {
  const root = new THREE.Group(), inner = new THREE.Group(), u = root.userData; root.add(inner); inner.scale.setScalar(scale); u.inner = inner; u.phase = 0; u.meshes = [];
  const part = (bake, at) => { const j = new THREE.Mesh(bake.done(), mat); if (at) j.position.set(...at); inner.add(j); u.meshes.push(j); return j; };
  u.core = part(parts.core); u.legL = part(parts.leg(), [0, 0.32, 0.085]); u.legR = part(parts.leg(), [0, 0.32, -0.085]); u.armL = part(parts.armL(), [0, 0.6, 0.185]); u.armR = part(parts.armR(), [0, 0.6, -0.185]);
  return root;
}
const leg = (cloth, shoe) => () => new Bake().add(cap(0.066, 0.13), cloth, [0, -0.12, 0]).add(ball(0.085), shoe, [0.035, -0.26, 0], { s: [1.35, 0.7, 1] });
const arm = (cloth, hand) => () => new Bake().add(cap(0.052, 0.14), cloth, [0, -0.1, 0]).add(ball(0.062), hand, [0, -0.23, 0]);
function thiefCore(top, hood, skin, red, eyes) {
  const b = new Bake().add(cap(0.165, 0.16), top, [0, 0.47, 0], { s: [0.9, 1, 1.08], shade: 0.35 });
  if (eyes) b.add(torus(0.152, 0.026), 0xffc646, [0, 0.36, 0], { r: [HALF, 0, 0], s: [0.93, 1.1, 1] });
  b.add(ball(0.215, 20), skin, [0.02, 0.86, 0]).add(ball(0.24, 20), hood, [-0.03, 0.88, 0], { s: [0.97, 1.02, 1.04] });
  b.add(cone(0.1, 0.2), hood, [-0.2, 1.03, 0], { r: [0, 0, 0.95] }).add(torus(0.15, 0.062), red, [0, 0.68, 0], { r: [HALF, 0, 0] });
  if (eyes) { b.add(ball(0.17), skin, [0.09, 0.87, 0], { s: [0.85, 0.75, 1.05] }).add(ball(0.17), red, [0.085, 0.79, 0], { s: [0.92, 0.6, 1.08] }); for (const z of [-0.075, 0.075]) b.add(ball(0.052), 0xffffff, [0.205, 0.905, z], { s: [0.6, 1.15, 1] }).add(ball(0.027), 0x141020, [0.236, 0.905, z], { s: [0.6, 1.2, 1] }).add(cap(0.014, 0.05), 0x141020, [0.215, 0.985, z], { r: [HALF - Math.sign(z) * 0.35, 0, 0] }); }
  return b;
}
export function thief(mat, basic) {
  const suit = 0x3a4fc4, dark = 0x26348f, red = 0xff3b4e, skin = 0xd79a6b;
  const root = figure(mat, { core: thiefCore(suit, dark, skin, red, true), leg: leg(0x232a5e, 0xff9f2e), armL: arm(suit, 0xffc646), armR: arm(suit, 0xffc646) }, 1.32), u = root.userData;
  u.tail = new THREE.Mesh(new Bake().add(box(0.3, 0.035, 0.1), red, [-0.15, 0, 0]).add(box(0.2, 0.034, 0.08), 0xd92a40, [-0.1, -0.03, 0.05], { r: [0, 0.4, 0] }).done(), mat); u.tail.position.set(-0.14, 0.69, 0.03); u.inner.add(u.tail); u.meshes.push(u.tail);
  u.sack = new THREE.Mesh(new Bake().add(ball(0.2), 0xc98f45, [0, 0, 0], { s: [0.9, 1.1, 1], shade: 0.3 }).add(cone(0.08, 0.14), 0xc98f45, [0, 0.24, 0], { r: [Math.PI, 0, 0] }).add(torus(0.06, 0.02), 0xff3b4e, [0, 0.19, 0], { r: [HALF, 0, 0] }).add(cyl(0.075, 0.075, 0.02), 0xffd84a, [-0.18, 0, 0], { r: [0, 0, HALF] }).done(), mat); u.sack.position.set(-0.27, 0.56, 0); u.sack.visible = false; u.inner.add(u.sack); u.meshes.push(u.sack);
  return root;
}
export const GHOST = [0x37d8ff, 0xb77bff, 0x5dffa6, 0xffc14d, 0xff77b7];
export function ghost(i) {
  const w = 0xffffff, m = new THREE.MeshLambertMaterial({ color: GHOST[i % 5], emissive: GHOST[i % 5], emissiveIntensity: 0.55, transparent: true, opacity: 0.62 });
  const root = figure(m, { core: thiefCore(w, w, w, w, false), leg: leg(w, w), armL: arm(w, w), armR: arm(w, w) }, 1.32);
  const eyes = new THREE.Mesh(new Bake().add(ball(0.045), w, [0.215, 0.9, 0.08], { s: [0.5, 1.3, 1] }).add(ball(0.045), w, [0.215, 0.9, -0.08], { s: [0.5, 1.3, 1] }).done(), new THREE.MeshBasicMaterial({ color: 0x10122c })); root.userData.inner.add(eyes);
  root.userData.ghost = true; return root;
}
export function guard(mat) {
  const khaki = 0xf0b04a, skin = 0xb87848, pag = 0xe23a3a, hair = 0x1c1210;
  const core = new Bake().add(cap(0.2, 0.13), khaki, [0, 0.48, 0], { s: [1.02, 1, 1.05], shade: 0.3 }).add(cyl(0.2, 0.27, 0.2, 16), khaki, [0, 0.33, 0], { shade: 0.3 }).add(torus(0.205, 0.03), 0x5a2c14, [0, 0.43, 0], { r: [HALF, 0, 0] }).add(box(0.03, 0.07, 0.08), 0xffd84a, [0.225, 0.43, 0]);
  core.add(box(0.3, 0.03, 0.05), 0x5a2c14, [0.06, 0.6, 0], { r: [0.7, 0, 0] }).add(ball(0.205, 20), skin, [0.02, 0.86, 0]).add(ball(0.05), 0xa5663a, [0.225, 0.85, 0]);
  for (let i = 0; i < 3; i++) core.add(torus(0.17 - i * 0.035, 0.066), i % 2 ? 0xffffff : pag, [-0.01, 0.98 + i * 0.062, 0], { r: [HALF + (i - 1) * 0.14, 0, 0] });
  core.add(dome(0.1), pag, [-0.01, 1.14, 0]).add(cone(0.075, 0.26, 8), 0xffd84a, [0.03, 1.3, 0], { s: [0.4, 1, 1] }).add(box(0.03, 0.03, 0.22), pag, [-0.23, 0.92, 0], { r: [0, 0, 1] });
  for (const s of [-1, 1]) core.add(cap(0.026, 0.09), hair, [0.21, 0.795, s * 0.07], { r: [HALF - s * 0.4, 0, 0] }).add(ball(0.024), hair, [0.185, 0.85, s * 0.145]).add(ball(0.045), 0xffffff, [0.185, 0.92, s * 0.075], { s: [0.6, 1, 1] }).add(ball(0.024), hair, [0.212, 0.92, s * 0.072]);
  const right = () => arm(khaki, skin)().add(cyl(0.055, 0.035, 0.17), 0x5b6478, [0, -0.33, 0]).add(cyl(0.07, 0.055, 0.05), 0xfff2b0, [0, -0.43, 0]);
  const left = () => arm(khaki, skin)().add(cyl(0.022, 0.026, 0.95, 8), 0x8c5526, [0.05, -0.12, 0.03]).add(ball(0.04), 0xffd84a, [0.05, 0.36, 0.03]);
  const root = figure(mat, { core, leg: leg(0xfff1d6, 0x6e3518), armL: left, armR: right }, 1.32); root.userData.torch = true; return root;
}
export function animate(root, moved, dt, time) {
  const u = root.userData, going = moved / Math.max(dt, 1e-3) > 0.3; u.amp = THREE.MathUtils.lerp(u.amp || 0, going ? 1 : 0, Math.min(1, dt * 12)); u.phase += moved * 5.6;
  const s = Math.sin(u.phase) * 0.95 * u.amp, idle = Math.sin(time * 2.6);
  u.legL.rotation.z = s; u.legR.rotation.z = -s; u.armL.rotation.z = u.torch ? -s * 0.35 : -s; u.armR.rotation.z = u.torch ? 1.25 : s; u.armL.rotation.x = u.torch ? -0.1 : -0.16 - 0.12 * u.amp; u.armR.rotation.x = u.torch ? 0 : 0.16 + 0.12 * u.amp;
  u.inner.rotation.z = -0.14 * u.amp; u.core.scale.y = 1 + idle * 0.014 * (1 - u.amp); u.inner.position.y = Math.abs(Math.cos(u.phase)) * 0.07 * u.amp + (u.ghost ? 0.08 + idle * 0.03 : 0);
  if (u.tail) { u.tail.rotation.z = 0.75 - u.amp * 0.7 + Math.sin(time * 11) * 0.16 * u.amp; u.tail.rotation.y = Math.sin(time * 7) * 0.22 * u.amp; }
}
export function face(root, dir, dt, k = 14) { const d = Math.atan2(Math.sin(-dir - root.rotation.y), Math.cos(-dir - root.rotation.y)); root.rotation.y += d * Math.min(1, dt * k); }
