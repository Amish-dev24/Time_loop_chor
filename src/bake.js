import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// Joins many coloured shapes into one geometry, so the phone draws them in a single call.
const C = new THREE.Color(), O = new THREE.Object3D();
export class Bake {
  constructor() { this.list = []; }
  // at: [x,y,z], opt: { s: scale or [x,y,z], r: [x,y,z], shade: how much darker the bottom gets }
  add(geo, color, at, { s = 1, r = [0, 0, 0], shade = 0 } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose(); g.deleteAttribute('uv');
    g.computeBoundingBox(); const { min, max } = g.boundingBox, n = g.attributes.position.count, col = new Float32Array(n * 3); C.set(color);
    for (let i = 0; i < n; i++) { const k = 1 - shade * (1 - (g.attributes.position.getY(i) - min.y) / (max.y - min.y || 1)); col[i * 3] = C.r * k; col[i * 3 + 1] = C.g * k; col[i * 3 + 2] = C.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    O.position.set(...at); O.rotation.set(...r); Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s); O.updateMatrix(); g.applyMatrix4(O.matrix);
    this.list.push(g); return this;
  }
  done() { const g = mergeGeometries(this.list); this.list.forEach(q => q.dispose()); this.list = []; return g; }
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.max(6, n * 0.7 | 0)), cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n), torus = (r, t, n = 20) => new THREE.TorusGeometry(r, t, 7, n), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), dome = r => new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
