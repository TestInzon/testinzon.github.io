/* drawn-felt.js · whatever a part of its own puts into the world after the village and the lands were measured is also there for feet, wheels and wings: this looks at its own faces and says how high
   they lie, seen from above in cells of a hand and a half.
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Koda went over the tree of life circle without even going over the circle of stones." The stones were drawn, and nobody had told the ground of them. tests/felt.mjs finds the next one.
     const F = feltOf(root, { base(x, z) })     root: the thing, before or after it stands somewhere: its own metres count      base: how high the ground is known to lie there already, null where a wall is known
       F.L   up to a step high: ground one walks and rolls up onto, in centimetres        F.H   higher: what stands in the way, in tenths of a metre, as land.build takes it (world-ground.js)
     land.build({ ...F, x, z, q, y })           out in the lands            map.later.push(laterOf(F, { x, z, q, y }))     in the village (square3d.js)        herdOf([laterOf(…), …])     many small ones as one */
import { THREE } from './impostor-3d/stage.js';
const STEP = .46, HEAD = 1.35, LOW = .10;
/* faces: calls back with each face's three corners, nine numbers */
const whole = g => { for (;;) { const r = g.next(); if (r.done) return r.value; } }, slow = async (g, rest) => { for (;;) { const r = g.next(); if (r.done) return r.value; const b = rest(); if (b) await b; } };
export const gridOf = (faces, o) => whole(grid_(faces, o));
function* grid_(faces, o = {}) { /* rests every few hundred faces, for whoever measures while somebody plays (feltSoon) */
  const c = o.c || .2, T = [], lo = [1e9, 1e9], hi = [-1e9, -1e9]; const take = f => { if (Math.min(f[1], f[4], f[7]) > HEAD + (o.over || 0) || Math.max(f[1], f[4], f[7]) < LOW) return; T.push(Float32Array.from(f)); for (let i = 0; i < 9; i += 3) { lo[0] = Math.min(lo[0], f[i]); hi[0] = Math.max(hi[0], f[i]); lo[1] = Math.min(lo[1], f[i + 2]); hi[1] = Math.max(hi[1], f[i + 2]); } }; for (const _ of faces(take) || []) yield; if (!T.length) return null;
  const x0 = lo[0] - .1, z0 = lo[1] - .1, nx = Math.ceil((hi[0] + .1 - x0) / c), nz = Math.ceil((hi[1] + .1 - z0) / c), n = nx * nz, L = new Uint8Array(n), H = new Uint8Array(n * 2), top = new Float32Array(n), B = top.slice(); if (o.base) for (let k = 0; k < n; k++) { if (!(k & 511)) yield; B[k] = o.base(x0 + (k % nx + .5) * c, z0 + (Math.floor(k / nx) + .5) * c) ?? 99; }
  let t_ = 0; yield; for (const f of T) { if (!(++t_ & 255)) yield; const l = Math.max(Math.hypot(f[0] - f[3], f[1] - f[4], f[2] - f[5]), Math.hypot(f[3] - f[6], f[4] - f[7], f[5] - f[8]), Math.hypot(f[6] - f[0], f[7] - f[1], f[8] - f[2])), m = Math.max(1, Math.ceil(l / (c * .45))); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v, y = f[1] * w + f[4] * u + f[7] * v; const k = Math.floor((f[2] * w + f[5] * u + f[8] * v - z0) / c) * nx + Math.floor((f[0] * w + f[3] * u + f[6] * v - x0) / c); const b = y - B[k]; if (b < LOW) continue; if (b <= STEP) L[k] = Math.max(L[k], Math.min(255, Math.round(y * 100))); else if (b < HEAD) top[k] = Math.max(top[k], y); } }
  for (let k = 0; k < n; k++) if (top[k]) H[k] = Math.min(255, Math.ceil(top[k] * 10));
  return { x0, z0, c, nx, nz, H, L };
}
/* one of the painted things (painted3d.js, S.geo) in its own metres */
export const geoFelt = g => whole(geo_(g)), geoFeltSoon = (g, rest = window.TPGL.breather(6)) => slow(geo_(g), rest);
function* geo_(g) { const P = g.attributes.position, I = g.index, K = g.attributes.mark, f = new Array(9); return yield* grid_(function* (put) { for (let t = 0; t < I.count; t += 3) { if (t % 3000 === 0) yield; if (K && Math.round(K.getY(I.getX(t)) * 8) === 6) continue; /* a leaf */ for (let k = 0; k < 3; k++) { const a = I.getX(t + k); f[k * 3] = P.getX(a); f[k * 3 + 1] = P.getY(a); f[k * 3 + 2] = P.getZ(a); } put(f); } }, { c: .12 }); }
export const feltOf = (root, o) => whole(felt_(root, o)), feltSoon = (root, o, rest = window.TPGL.breather(6)) => slow(felt_(root, o), rest);
function* felt_(root, o) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), v = new THREE.Vector3(), f = new Array(9);
  const all = []; root.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.visible && !m.material.transparent) all.push(m); });
  return yield* grid_(function* (put) { for (const m of all) { yield; M.multiplyMatrices(inv, m.matrixWorld); const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P ? P.count : 0; for (let i = 0; i + 2 < n; i += 3) { for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(M); f[k * 3] = v.x; f[k * 3 + 1] = v.y; f[k * 3 + 2] = v.z; } put(f); if (i % 3000 === 0) yield; } } }, o);
}
/* the same as something that stands in the village: what map.later asks */
const NONE = [-99, -99, -99];
export function laterOf(F, at) {
  const sn = Math.sin(at.q || 0), cs = Math.cos(at.q || 0), s = at.s || 1, k_ = s * (at.h || 1), r = s * Math.hypot(Math.max(-F.x0, F.x0 + F.nx * F.c), Math.max(-F.z0, F.z0 + F.nz * F.c));
  return { x: at.x, z: at.z, r, at(x, z) { const a = (x - at.x) / s, b = (z - at.z) / s, i = Math.floor((a * cs - b * sn - F.x0) / F.c), j = Math.floor((a * sn + b * cs - F.z0) / F.c); if (i < 0 || j < 0 || i >= F.nx || j >= F.nz) return NONE; const k = j * F.nx + i; return F.L[k] || F.H[k] ? [F.L[k] ? at.y + F.L[k] / 100 * k_ : -99, F.H[k] ? at.y + F.H[k] / 10 * k_ : -99, -99] : NONE; } };
}
/* many small things as one: whoever asks looks only at those close by */
export function herdOf(L) {
  const C = 3, net = new Map(); for (const l of L) for (let i = Math.floor((l.x - l.r) / C); i <= Math.floor((l.x + l.r) / C); i++) for (let j = Math.floor((l.z - l.r) / C); j <= Math.floor((l.z + l.r) / C); j++) { const k = i * 4096 + j; (net.get(k) || net.set(k, []).get(k)).push(l); }
  return { x: 0, z: 0, r: 1e4, at(x, z) { const q = net.get(Math.floor(x / C) * 4096 + Math.floor(z / C)); if (!q) return NONE; let h = NONE; for (const l of q) { if ((l.x - x) ** 2 + (l.z - z) ** 2 > l.r * l.r) continue; const t = l.at(x, z); if (t !== NONE) h = h === NONE ? t : [Math.max(h[0], t[0]), Math.max(h[1], t[1]), Math.max(h[2], t[2])]; } return h; } };
}
