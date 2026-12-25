/* The ten characters, from race3d.js, with heads, eyes, brows, lids and arms that move. */
import * as THREE from '../vendor/three-0.160.0.module.min.js';
import { RoundedBoxGeometry } from '../vendor/three-0.160.0.RoundedBoxGeometry.js';
/* ---------- geometry helpers: parts baked into one vertex-coloured mesh ---------- */
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });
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
const sstep = THREE.MathUtils.smoothstep;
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
// fur with a lighter front patch (belly, chest) below a height
function patch(a, b, yTop, lo = 0.3, hi = 0.7, yBot = -9) {
  const A = new THREE.Color(a), B = new THREE.Color(b), t = new THREE.Color();
  return v => { const r = Math.hypot(v.x, v.z) || 1; return t.copy(A).lerp(B, sstep(v.x / r, lo, hi) * (1 - sstep(v.y, yTop - 0.12, yTop + 0.08)) * sstep(v.y, yBot - 0.1, yBot + 0.1)); };
}
const HEAD_C = 1.12;
const SEATED = [[0.001, -0.42], [0.3, -0.4], [0.44, -0.2], [0.52, 0.1], [0.52, 0.4], [0.45, 0.66], [0.3, 0.8], [0.001, 0.86]];
// eyes, brows, cheeks and smile for a head of radius 0.6 centred at the origin, face towards +x
function face(F, o = {}) {
  const e = { x: 0.45, y: 0.1, z: 0.27, s: 1, iris: '#13233f', brow: '#3a4a78', ...(o.eyes || {}) };
  for (const k of [1, -1]) {
    if (e.patch) P(F, S(0.25 * e.s, 24, 16), e.patch, [e.x - 0.08, e.y - 0.02, e.z * k], [0, 0, 0], [0.42, 1.05, 0.95]);
    P(F, S(0.21 * e.s, 24, 16), '#ffffff', [e.x, e.y, e.z * k], [0, 0, 0], [0.55, 1.15, 0.95]);
    if (o.cheek !== null) { const c = { c: '#F6A3BE', x: 0.465, y: -0.14, z: 0.355, ...(o.cheek || {}) }; P(F, S(0.12, 16, 12), c.c, [c.x, c.y, c.z * k], [0, 0.85 * k, 0], [0.35, 0.65, 1]); }
  }
  F.rig = { e, mouth: o.smile ? { r: 0.1, ...o.smile } : null };
  if (o.smile) { const m = { r: 0.1, ...o.smile }; const sm = new THREE.TorusGeometry(m.r, 0.017, 8, 20, Math.PI); sm.rotateZ(Math.PI); sm.rotateY(HP); P(F, sm, m.c, [m.x, m.y, 0]); }
}
function head(L, R, col, F, scl = [1, 1, 1], pos = [0.04, HEAD_C, 0]) {
  L.H = []; // the head is its own part, turning at the neck
  P(L.H, S(R, 44, 30), col, pos, [0, 0, 0], scl);
  const s3 = [R / 0.6 * scl[0], R / 0.6 * scl[1], R / 0.6 * scl[2]];
  xf(L.H, F, pos, [0, 0, 0], s3);
  L.rig = { ...F.rig, pos, scl: s3, fur: col };
}
// flower facing local +y, used for Lumi's hibiscus
function hibiscus(size = 1) {
  const F = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU;
    P(F, S(0.11 * size, 16, 10), i % 2 ? '#ff5f8f' : '#ff7aa2', [Math.cos(a) * 0.1 * size, 0.01 * i, Math.sin(a) * 0.1 * size], [0, -a, 0.25], [1.25, 0.28, 0.95]);
  }
  P(F, S(0.045 * size, 10, 8), '#d81b60', [0, 0.04, 0]);
  rod(F, [0, 0.02, 0], [0.09 * size, 0.2 * size, 0], 0.012 * size, '#f2c230');
  P(F, S(0.025 * size, 8, 6), '#f2c230', [0.09 * size, 0.21 * size, 0]);
  return F;
}
function leaf(L, pos, rot, len, col, rib) {
  const F = [];
  P(F, S(1, 24, 12), col, [0, 0, 0], [0, 0, 0], [len * 0.38, len * 0.08, len]);
  if (rib) rod(F, [0, len * 0.05, -len * 0.95], [0, len * 0.05, len * 0.9], len * 0.03, rib);
  xf(L, F, pos, rot);
}
// arms: one geometry per character, pivot at the shoulder, reaching along +x to the wheel
function armGeo(kind, c1, c2) {
  const L = [];
  if (kind === 'flipper') P(L, S(0.26, 20, 14), c1, [0.26, 0, 0], [0, 0, 0], [1.3, 0.34, 0.62]);
  if (kind === 'paw') { P(L, S(0.2, 18, 12), c1, [0.2, 0, 0], [0, 0, 0], [1.35, 0.5, 0.52]); P(L, S(0.12, 16, 12), c2 || c1, [0.46, -0.01, 0], [0, 0, 0], [1, 0.85, 1.05]); }
  if (kind === 'wing') {
    const A = new THREE.Color(c1), B = new THREE.Color(c2), t = new THREE.Color();
    P(L, S(0.3, 22, 14), v => t.copy(A).lerp(B, sstep(v.x, 0.32, 0.5)), [0.24, 0, 0], [0, 0, 0], [1.35, 0.26, 0.62]);
  }
  if (kind === 'bar') {
    const A = new THREE.Color(c1), B = new THREE.Color(c2), t = new THREE.Color();
    P(L, S(0.3, 22, 14), v => t.copy(A).lerp(B, sstep(v.x, 0.12, 0.18) * (1 - sstep(v.x, 0.26, 0.32))), [0.24, 0, 0], [0, 0, 0], [1.35, 0.26, 0.62]);
  }
  return merge(L);
}

/* ---------- the ten characters (from their sheets) ---------- */
export const CHARS = [
  { key: 'finn', name: 'Finn', tag: '#1874B4', arm: ['flipper', '#74C8F5'], shoulder: [0.16, 0.42, 0.56],
    figure() {
      const L = [], mid = new THREE.Color('#7ED9FD'), top = new THREE.Color('#8DA4F2'), belly = new THREE.Color('#F3E9EB'), t = new THREE.Color();
      lathe(L, [[0.001, -0.42], [0.26, -0.4], [0.36, -0.2], [0.43, 0.05], [0.5, 0.32], [0.58, 0.6], [0.63, 0.88], [0.645, 1.12], [0.62, 1.36], [0.54, 1.56], [0.4, 1.72], [0.22, 1.82], [0.001, 1.85]], v => {
        t.copy(mid).lerp(top, sstep(v.y, 1.2, 1.8) * 0.9);
        const r = Math.hypot(v.x, v.z) || 1; return t.lerp(belly, sstep(v.x / r, 0.3, 0.7) * (1 - sstep(v.y, 0.72, 0.92)));
      }, [0, 0, 0], [1, 1, 1.02]);
      const F = [];
      P(F, S(0.4, 32, 20), '#F3E9EB', [0.32, -0.26, 0], [0, 0, 0], [0.86, 0.58, 1.12]);
      P(F, S(0.15, 24, 16), '#8fdcff', [0.66, -0.13, 0], [0, 0, 0], [1.15, 0.7, 1.25]);
      face(F, { eyes: { x: 0.45 }, smile: { c: '#2a3550', x: 0.68, y: -0.27, r: 0.11 } });
      xf(L, F, [0, HEAD_C, 0], [0, 0, 0], [1.075, 1.075, 1.075]);
      L.rig = { ...F.rig, pos: [0, HEAD_C, 0], scl: [1.075, 1.075, 1.075], fur: '#7ecbf8', whole: true };
      const fin = new THREE.Shape();
      fin.moveTo(0.24, 0); fin.quadraticCurveTo(0.2, 0.36, -0.3, 0.5); fin.quadraticCurveTo(-0.12, 0.26, -0.26, 0); fin.closePath();
      P(L, extrude(fin, 0.1, 0.05), '#86A6F2', [-0.3, HEAD_C + 0.5, 0], [0, 0, 0.5]);
      return L;
    },
    extra(L) { // tail rising behind the seat, flukes spread sideways
      const fl = new THREE.Shape();
      fl.moveTo(0, 0); fl.quadraticCurveTo(0.12, 0.2, 0.42, 0.26); fl.quadraticCurveTo(0.3, 0.06, 0.2, -0.08); fl.quadraticCurveTo(0.08, -0.04, 0, 0);
      for (const s of [1, -1]) { const g = extrude(fl, 0.05, 0.03); if (s < 0) g.rotateY(Math.PI); P(L, g, '#86A6F2', [-1.02, 1.62, 0], [0, HP, -0.15]); }
      P(L, new THREE.CylinderGeometry(0.07, 0.15, 0.55, 16), '#7ED9FD', [-0.86, 1.36, 0], [0, 0, 0.75]);
    } },

  { key: 'wommy', name: 'Wommy', tag: '#8A5530', arm: ['paw', '#B97352', '#a8653f'],
    figure() {
      const L = [], fur = '#B97352';
      lathe(L, SEATED, patch(fur, '#EBA378', 0.72), [0, 0, 0], [1.05, 1, 1.08]);
      const F = [];
      P(F, S(0.36, 32, 20), '#EBA378', [0.33, -0.2, 0], [0, 0, 0], [0.82, 0.62, 1.15]);
      P(F, S(0.17, 24, 16), '#5a3727', [0.64, -0.06, 0], [0, 0, 0], [0.75, 0.72, 1.1]);
      for (const k of [1, -1]) P(F, new THREE.BoxGeometry(0.055, 0.085, 0.06), '#ffffff', [0.585, -0.31, 0.035 * k]);
      face(F, { eyes: { iris: '#2b1d16', brow: '#6b4226', y: 0.13, z: 0.26 }, cheek: { c: '#f39a9a' }, smile: { c: '#4a2a1c', x: 0.61, y: -0.22, r: 0.08 } });
      for (const k of [1, -1]) {
        P(F, S(0.17, 18, 12), fur, [-0.02, 0.5, 0.38 * k], [0, 0, 0], [0.55, 0.85, 0.85]);
        P(F, S(0.11, 16, 10), '#ee9f9f', [0.05, 0.49, 0.385 * k], [0, 0, 0], [0.3, 0.7, 0.7]);
      }
      leaf(F, [0.02, 0.72, -0.56], [0.7, 0.2, 0.1], 0.24, '#69c04a', '#3f8a2a'); // on his left ear
      head(L, 0.6, fur, F, [0.95, 0.92, 1.08]);
      return L;
    } },

  { key: 'lumi', name: 'Lumi', tag: '#3F9A3A', arm: ['flipper', '#7fcd8f'],
    figure() {
      const L = [], skin = '#8AD599';
      lathe(L, SEATED, patch(skin, '#FEE8AB', 0.74, 0.25, 0.6), [0, 0, 0], [0.95, 1, 1.02]);
      // shell on her back: brown with olive panels
      P(L, S(0.6, 32, 20), '#9a6b2e', [-0.3, 0.46, 0], [0, 0, 0], [0.55, 1.0, 1.18]);
      P(L, new THREE.TorusGeometry(0.6, 0.06, 8, 40), '#c9932f', [-0.22, 0.46, 0], [0, HP, 0], [1.18, 1.0, 1]);
      for (const [y, z] of [[0.5, 0], [0.86, 0], [0.14, 0], [0.62, 0.42], [0.62, -0.42], [0.24, 0.4], [0.24, -0.4]])
        P(L, S(0.19, 16, 10), '#808033', [-0.6 + Math.abs(z) * 0.22, y, z], [0, -z * 1.3, 0], [0.28, 0.9, 0.95]);
      const F = [];
      P(F, S(0.38, 32, 20), '#b8e8b6', [0.3, -0.25, 0], [0, 0, 0], [0.85, 0.58, 1.12]);
      for (const k of [1, -1]) P(F, S(0.022, 8, 6), '#2f6b3a', [0.62, -0.07, 0.05 * k]);
      face(F, { eyes: { iris: '#3b2210', brow: '#2f6b3a' }, cheek: { c: '#f39a9a' }, smile: { c: '#2f6b3a', x: 0.62, y: -0.24, r: 0.1 } });
      for (const d of [[-0.1, 0.95, 0.2], [0.15, 0.92, -0.12], [-0.35, 0.8, -0.3], [-0.42, 0.75, 0.32], [0.05, 0.85, 0.45], [-0.62, 0.62, 0], [-0.2, 0.7, 0.6], [0.3, 0.8, 0.25]]) {
        const v = new THREE.Vector3(...d).normalize().multiplyScalar(0.585); P(F, S(0.065, 10, 8), '#5fb575', [v.x, v.y, v.z]);
      }
      xf(F, hibiscus(1.15), [0.1, 0.43, -0.44], [-0.95, 0, 0.35]); // left of her head
      head(L, 0.6, skin, F);
      return L;
    } },

  { key: 'koki', name: 'Koki', tag: '#B5650D', arm: ['wing', '#F8EDE2', '#FEE23D'], shoulder: [0.08, 0.46, 0.5],
    figure() {
      const L = [], fe = '#F8EDE2';
      lathe(L, SEATED, fe, [0, 0, 0], [1, 1, 1.02]);
      // blue scarf, knot on his left side, one white wave line
      P(L, new THREE.TorusGeometry(0.37, 0.075, 10, 32), '#2D92CE', [0, 0.74, 0], [HP, 0, 0], [1, 1.05, 1]);
      P(L, new THREE.ConeGeometry(0.22, 0.34, 3), '#2D92CE', [0.34, 0.56, 0], [Math.PI, HP, -0.32], [1, 1, 0.3]);
      const wv = new THREE.TorusGeometry(0.08, 0.013, 6, 16, Math.PI); wv.rotateY(HP);
      P(L, wv, '#ffffff', [0.41, 0.62, 0]);
      P(L, S(0.08, 12, 10), '#2D92CE', [0.06, 0.74, -0.42]);
      for (const s of [1, -1]) P(L, S(0.07, 12, 8), '#2D92CE', [0.06 + 0.06 * s, 0.7, -0.47], [0, 0, 0.6 * s], [1.3, 0.55, 0.5]);
      const F = [];
      face(F, { eyes: { iris: '#3b2210', brow: '#4a4f57', s: 1.05, x: 0.42 }, cheek: { c: '#f6a6a0' } });
      P(F, S(0.15, 20, 14), '#4a4f57', [0.6, -0.08, 0], [0, 0, 0], [0.95, 1.0, 0.85]);
      P(F, new THREE.ConeGeometry(0.075, 0.2, 12), '#4a4f57', [0.69, -0.19, 0], [0, 0, -2.6], [1, 1, 0.9]);
      P(F, S(0.09, 14, 10), '#3a3e45', [0.54, -0.2, 0], [0, 0, 0], [1, 0.6, 0.8]);
      // crest: always five big yellow feathers, curving back
      const cr = new THREE.Shape();
      cr.moveTo(0.1, 0); cr.quadraticCurveTo(0.3, 0.5, -0.28, 0.82); cr.quadraticCurveTo(0.02, 0.42, -0.12, 0); cr.closePath();
      for (let i = 0; i < 5; i++) {
        const k = 1.5 - i * 0.12;
        P(F, extrude(cr, 0.09, 0.05), '#FEE23D', [0.18 - i * 0.14, 0.4 + (i === 0 ? 0 : 0.03) - i * 0.02, (i - 2) * 0.055], [0, 0, -0.25 + i * 0.3], [k, k, 1.2]);
      }
      head(L, 0.58, fe, F);
      return L;
    } },

  { key: 'koda', name: 'Koda', tag: '#4a4f57', arm: ['paw', '#B8BBB8', '#a9aca9'],
    figure() {
      const L = [], fur = '#B8BBB8';
      lathe(L, SEATED, patch(fur, '#F5E6D3', 0.7), [0, 0, 0], [1, 1, 1.05]);
      const F = [];
      P(F, S(0.17, 24, 16), '#333333', [0.6, -0.04, 0], [0, 0, 0], [0.65, 1.2, 0.85]);
      face(F, { eyes: { iris: '#151518', brow: '#7d807d', s: 0.85, x: 0.47, y: 0.14, z: 0.27 }, smile: { c: '#3a2a2a', x: 0.6, y: -0.28, r: 0.08 } });
      for (const k of [1, -1]) {
        P(F, S(0.32, 22, 16), fur, [-0.06, 0.38, 0.55 * k], [0.3 * k, 0, 0], [0.36, 1, 1]);
        P(F, S(0.22, 18, 12), '#E8E8E8', [0.075, 0.36, 0.56 * k], [0.3 * k, 0, 0], [0.25, 0.85, 0.85]);
      }
      head(L, 0.6, fur, F, [1, 0.94, 1.06]);
      return L;
    } },

  { key: 'paddy', name: 'Paddy', tag: '#5a3a22', arm: ['paw', '#8d603d', '#7d5334'],
    figure() {
      const L = [], fur = '#8d603d';
      lathe(L, SEATED, patch(fur, '#efdcc0', 0.72), [0, 0, 0], [1.05, 1, 1.08]);
      const F = [];
      P(F, S(0.3, 28, 16), '#5A5A5A', [0.64, -0.15, 0], [0, 0, 0], [1.05, 0.26, 1.0]);
      P(F, S(0.2, 20, 12), '#626262', [0.5, -0.08, 0], [0, 0, 0], [0.8, 0.32, 0.75]);
      face(F, { eyes: { iris: '#2a1a10', brow: '#6b4a2f', s: 0.9, x: 0.43, y: 0.16, z: 0.26 } });
      for (const k of [1, -1]) P(F, S(0.08, 12, 10), fur, [-0.05, 0.48, 0.42 * k], [0, 0, 0], [0.5, 0.8, 0.8]);
      head(L, 0.58, fur, F, [1, 0.95, 1.05]);
      return L;
    },
    extra(L) { P(L, S(0.38, 24, 14), '#5e4636', [-0.6, 1.0, 0.86], [0, 0.35, 0.1], [0.95, 0.14, 0.52]); } }, // flat tail over the side

  { key: 'kiki', name: 'Kiki', tag: '#5e2f17', arm: ['wing', '#A0522D', '#4A90E2'], shoulder: [0.08, 0.46, 0.5],
    figure() {
      const L = [], fe = '#F8EDE2';
      lathe(L, SEATED, fe, [0, 0, 0], [1, 1, 1.02]);
      const F = [];
      face(F, { eyes: { iris: '#1a1a1a', brow: '#5e2f17', s: 0.95, x: 0.43, y: 0.13 } });
      P(F, new THREE.ConeGeometry(0.17, 0.62, 18), '#333333', [0.84, -0.07, 0], [0, 0, -HP], [0.72, 1, 1]);
      P(F, new THREE.ConeGeometry(0.1, 0.45, 14), '#2a2a2a', [0.76, -0.2, 0], [0, 0, -HP - 0.12], [0.6, 1, 0.9]);
      for (let i = 0; i < 5; i++) P(F, new THREE.ConeGeometry(0.06, 0.26, 10), '#eedfb6', [0.1 - i * 0.12, 0.6 - i * 0.03, (i % 2 ? 1 : -1) * 0.05], [0, 0, 0.2 + i * 0.22]);
      P(F, S(0.2, 16, 10), '#8a5a3a', [-0.46, -0.05, 0], [0, 0, 0], [0.4, 0.5, 1.1]); // brown nape
      head(L, 0.58, fe, F, [1, 1.04, 1]);
      return L;
    } },

  { key: 'roo', name: 'Roo', tag: '#6b3e1f', arm: ['paw', '#A67B5B', '#93694b'],
    figure() {
      const L = [], fur = '#A67B5B';
      lathe(L, SEATED, patch(fur, '#F5E6D3', 0.72), [0, 0, 0], [0.95, 1, 0.98]);
      const F = [];
      P(F, S(0.33, 28, 16), '#F5E6D3', [0.37, -0.2, 0], [0, 0, 0], [0.95, 0.62, 1.0]);
      P(F, S(0.075, 12, 10), '#3b2418', [0.69, -0.1, 0], [0, 0, 0], [0.7, 0.75, 1.1]);
      face(F, { eyes: { iris: '#2a1a10', brow: '#6b4a33', s: 0.9, z: 0.25 }, cheek: { c: '#e8a090' }, smile: { c: '#3b2418', x: 0.66, y: -0.22, r: 0.07 } });
      for (const k of [1, -1]) {
        P(F, new THREE.ConeGeometry(0.16, 0.66, 18), fur, [-0.1, 0.72, 0.24 * k], [0.3 * k, 0, 0.15], [0.5, 1, 1]);
        P(F, new THREE.ConeGeometry(0.105, 0.5, 14), '#8B5A2B', [-0.06, 0.7, 0.245 * k], [0.3 * k, 0, 0.15], [0.3, 1, 1]);
      }
      head(L, 0.55, fur, F, [1.05, 0.95, 0.92]);
      return L;
    },
    extra(L) { rod(L, [-0.6, 1.2, 0.4], [-1.95, 0.82, 0.8], 0.17, '#8B4513', 0.03, 16); } }, // long strong tail

  { key: 'wally', name: 'Wally', tag: '#8B2E1E', arm: ['paw', '#C17A4A', '#ad6a3e'],
    figure() {
      const L = [], fur = '#C17A4A';
      lathe(L, SEATED, patch(fur, '#F8EDE2', 0.72), [0, 0, 0], [1, 1, 1.04]);
      const F = [];
      P(F, S(0.34, 28, 16), '#F8EDE2', [0.33, -0.22, 0], [0, 0, 0], [0.85, 0.6, 1.1]);
      P(F, S(0.075, 12, 10), '#3b2418', [0.65, -0.11, 0], [0, 0, 0], [0.7, 0.75, 1.1]);
      face(F, { eyes: { iris: '#2a1a10', brow: '#7a3a1e' }, cheek: { c: '#ef9d8d' }, smile: { c: '#3b2418', x: 0.62, y: -0.23, r: 0.07 } });
      for (const k of [1, -1]) {
        P(F, S(0.19, 18, 12), fur, [-0.06, 0.62, 0.3 * k], [0.35 * k, 0, 0.1], [0.42, 1.25, 0.85]);
        P(F, S(0.13, 16, 10), '#A0522D', [-0.02, 0.62, 0.305 * k], [0.35 * k, 0, 0.1], [0.3, 1.1, 0.7]);
      }
      head(L, 0.6, fur, F, [1, 0.95, 1.04]);
      return L;
    },
    extra(L) { rod(L, [-0.62, 1.12, 0.4], [-1.25, 0.9, 0.62], 0.14, '#8B5A2B', 0.04, 14); } }, // short tail

  { key: 'maggie', name: 'Maggie', tag: '#2F353D', arm: ['bar', '#1F2226', '#F7F7F0'], shoulder: [0.08, 0.46, 0.5],
    figure() {
      const L = [], bk = '#1F2226', wh = '#F7F7F0';
      lathe(L, SEATED, patch(bk, wh, 0.32), [0, 0, 0], [1, 1, 1.02]);
      const F = [];
      face(F, { eyes: { iris: '#3b2210', brow: null, x: 0.44, patch: wh }, cheek: { c: '#f4b6b6', y: -0.2, x: 0.45 } });
      P(F, new THREE.ConeGeometry(0.12, 0.42, 16), '#E9B83B', [0.72, -0.1, 0], [0, 0, -HP], [0.75, 1, 1]);
      P(F, new THREE.ConeGeometry(0.04, 0.11, 10), '#1F2226', [0.9, -0.1, 0], [0, 0, -HP], [0.75, 1, 1]);
      P(F, S(0.3, 20, 12), wh, [-0.36, -0.22, 0], [0, 0, 0], [0.5, 0.55, 1.05]); // white nape
      head(L, 0.58, bk, F);
      return L;
    },
    extra(L) { P(L, S(1, 24, 12), '#1F2226', [-1.45, 1.62, 0], [0, 0, 0.42], [1.0, 0.055, 0.2]); P(L, S(1, 24, 12), '#2a2f36', [-1.55, 1.6, 0.12], [0, 0.18, 0.4], [0.9, 0.05, 0.14]); P(L, S(1, 24, 12), '#2a2f36', [-1.55, 1.6, -0.12], [0, -0.18, 0.4], [0.9, 0.05, 0.14]); }
  }
];


export { P, merge, S, RB, xf, extrude, rod, lathe, patch, HEAD_C, SEATED, hibiscus, leaf, armGeo, TAU, HP, sstep };
