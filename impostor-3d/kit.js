/* The modelling kit for Impostor's places, props, hats and townsfolk: simple shapes baked into one coloured mesh. */
import * as THREE from '../vendor/three-0.160.0.module.min.js';
import { RoundedBoxGeometry } from '../vendor/three-0.160.0.RoundedBoxGeometry.js';
/* ---------- geometry helpers: parts baked into one vertex-coloured mesh ---------- */
function P(list, geo, col, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scl));
  g.applyMatrix4(m);
  list.push({ g, col });
}
function merge(list) {
  let n = 0;
  for (const p of list) n += p.g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new THREE.Color(), v = new THREE.Vector3();
  let o = 0;
  for (const p of list) {
    const a = p.g.attributes.position, b = p.g.attributes.normal;
    pos.set(a.array, o * 3); nor.set(b.array, o * 3);
    const fn = typeof p.col === 'function';
    if (!fn) c.set(p.col);
    for (let i = 0; i < a.count; i++) {
      if (fn) { v.fromBufferAttribute(a, i); c.copy(p.col(v)); }
      col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b;
    }
    o += a.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}
export let Q = 1; export const setQuality = q => { Q = q; };
const S = (r, w = 28, h = 18) => new THREE.SphereGeometry(r, Math.max(6, Math.round(w * Q)), Math.max(5, Math.round(h * Q)));
const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, Q < 1 ? 1 : 2, r);

/* ---------- character kit ---------- */
const TAU = Math.PI * 2, HP = Math.PI / 2;
function xf(list, from, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scl));
  for (const p of from) { p.g.applyMatrix4(m); list.push(p); }
}
function extrude(shape, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 18 });
  g.translate(0, 0, -depth / 2); g.deleteAttribute('uv'); return g;
}
// a cylinder or cone from point a to point b (radius ra at a, rb at b)
function rod(L, a, b, ra, col, rb = ra, seg = 12) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  L.push({ g: g.toNonIndexed(), col });
}
function lathe(L, prof, col, pos = [0, 0, 0], scl = [1, 1, 1]) {
  const pts = new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(Math.round(36 * Q));
  P(L, new THREE.LatheGeometry(pts, Math.round(44 * Q)), col, pos, [0, 0, 0], scl);
}
function leaf(L, pos, rot, len, col, rib) {
  const F = [];
  P(F, S(1, 24, 12), col, [0, 0, 0], [0, 0, 0], [len * 0.38, len * 0.08, len]);
  if (rib) rod(F, [0, len * 0.05, -len * 0.95], [0, len * 0.05, len * 0.9], len * 0.03, rib);
  xf(L, F, pos, rot);
}
export { P, merge, S, RB, xf, extrude, rod, lathe, leaf, TAU, HP };
