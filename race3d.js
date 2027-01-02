/* Fast & Victorious — live 3D race (v2.54.0).
   Replaces the race bar's DOM road with a three.js scene: each racer's
   character drives their own themed car, moving with real acceleration,
   braking, skids and smoke as their progress changes. The game calls
   Race3D.paint(shell, rows) from sdPaintRace; rows are the same rows the
   DOM road used ({ id, name, avatarId, p, finished, me }). If WebGL or the
   library can't load, Race3D.ok stays false and the DOM road is used. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { RoundedBoxGeometry } from './vendor/three-0.160.0.RoundedBoxGeometry.js';
import { loadCharacter } from './characters3d.js?v=2.1184.0';
import { VEHICLES, mount, helm } from './vehicles3d.js?v=2.1184.0';
import { fit, model } from './models3d.js?v=2.1184.0';
import { makeRoad, bump } from './race-road.js?v=2.1184.0';
import CIRCUIT from './race-tracks/circuit.js?v=2.1184.0';
import { AIR, airOf } from './race-air.js?v=2.1184.0';

const clamp = THREE.MathUtils.clamp;
const host = document.createElement('div');
host.className = 'r3d-host';
let renderer;
// My house (house3d.js) only wants the cars, and draws them itself
// Ultra low (v2.659.0): the 2D road, and no 3D is begun
const twoD = () => !!(window.TPGL && window.TPGL.flat && window.TPGL.flat());
try { renderer = window.__raceCarsOnly || twoD() ? null : new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); if (renderer) renderer.debug.checkShaderErrors = false; }
catch (e) { renderer = null; }
let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
if (renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap /* as the starting grid's: another kind would have every material built anew */; renderer.setPixelRatio(pixelRatio); host.appendChild(renderer.domElement); }
const scene = new THREE.Scene();
const SKY = '#bfe6ff';
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 120, 260);
const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 500);
const dome = new THREE.HemisphereLight('#f4fbff', '#c3cfd8', 1.5); scene.add(dome);
const sun = new THREE.DirectionalLight('#fff6e8', 1.9);
sun.position.set(6, 12, 9);
scene.add(sun);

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
const S = (r, w = 28, h = 18) => new THREE.SphereGeometry(r, w, h);
const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);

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
  const pts = new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(44);
  P(L, new THREE.LatheGeometry(pts, 44), col, pos, [0, 0, 0], scl);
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
    P(F, S(0.15 * e.s, 24, 16), e.iris, [e.x + 0.07 * e.s, e.y - 0.02 * e.s, e.z * k], [0, 0, 0], [0.45, 1.05, 0.9]);
    P(F, S(0.045 * e.s, 12, 8), '#ffffff', [e.x + 0.14 * e.s, e.y + 0.05 * e.s, (e.z - 0.025 * e.s) * k]);
    P(F, S(0.022 * e.s, 10, 6), '#ffffff', [e.x + 0.145 * e.s, e.y - 0.09 * e.s, (e.z + 0.03 * e.s) * k]);
    if (e.brow) {
      const br = new THREE.TorusGeometry(0.09 * e.s, 0.015, 6, 14, Math.PI * 0.75); br.rotateZ(Math.PI * 0.125); br.rotateY(HP);
      P(F, br, e.brow, [e.x + 0.01, e.y + 0.28 * e.s, (e.z + 0.02) * k]);
    }
    if (o.cheek !== null) { const c = { c: '#F6A3BE', x: 0.43, y: -0.13, z: 0.41, ...(o.cheek || {}) }; P(F, S(0.12, 16, 12), c.c, [c.x, c.y, c.z * k], [0, 0.85 * k, 0], [0.35, 0.65, 1]); }
  }
  if (o.smile) { const m = { r: 0.1, ...o.smile }; const sm = new THREE.TorusGeometry(m.r, 0.017, 8, 20, Math.PI); sm.rotateZ(Math.PI); sm.rotateY(HP); P(F, sm, m.c, [m.x, m.y, 0]); }
}
function head(L, R, col, F, scl = [1, 1, 1], pos = [0.04, HEAD_C, 0]) {
  P(L, S(R, 44, 30), col, pos, [0, 0, 0], scl);
  xf(L, F, pos, [0, 0, 0], [R / 0.6 * scl[0], R / 0.6 * scl[1], R / 0.6 * scl[2]]);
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
const CHARS = [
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
      const fin = new THREE.Shape();
      fin.moveTo(0.24, 0); fin.quadraticCurveTo(0.2, 0.36, -0.3, 0.5); fin.quadraticCurveTo(-0.12, 0.26, -0.26, 0); fin.closePath();
      P(L, extrude(fin, 0.1, 0.05), '#86A6F2', [-0.3, HEAD_C + 0.5, 0], [0, 0, 0.5]);
      return L;
    },
    extra(L) { // tail rising behind the seat, flukes spread sideways
      const fl = new THREE.Shape();
      fl.moveTo(0, 0); fl.quadraticCurveTo(0.12, 0.2, 0.42, 0.26); fl.quadraticCurveTo(0.3, 0.06, 0.2, -0.08); fl.quadraticCurveTo(0.08, -0.04, 0, 0);
      for (const s of [1, -1]) { const g = extrude(fl, 0.05, 0.03); if (s < 0) g.scale(-1, 1, 1); P(L, g, '#86A6F2', [-1.02, 1.62, 0], [0, HP, -0.15]); }
      P(L, new THREE.CylinderGeometry(0.07, 0.15, 0.55, 16), '#7ED9FD', [-0.86, 1.36, 0], [0, 0, 0.75]);
    },
    car: 'surf', th: { main: '#2FA8EC', dark: '#1874B4', trim: '#ffffff', seat: '#F3E9EB' } },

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
    },
    car: 'buggy', th: { main: '#3f7d3a', dark: '#8A5530', trim: '#7cc35a', seat: '#f1e3c8' } },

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
    },
    car: 'outrigger', th: { main: '#27b3a6', dark: '#16756d', trim: '#ff6f91', seat: '#fff3d6' } },

  { key: 'koki', name: 'Sunny', tag: '#B5650D', arm: ['wing', '#F8EDE2', '#FEE23D'], shoulder: [0.08, 0.46, 0.5],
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
    },
    car: 'coastal', th: { main: '#2D92CE', dark: '#1b5f8c', trim: '#FEE23D', seat: '#F8EDE2' } },

  { key: 'koda', name: 'Koda', tag: '#4a4f57', arm: ['paw', '#B8BBB8', '#a9aca9'],
    figure() {
      const L = [], fur = '#B8BBB8';
      lathe(L, SEATED, patch(fur, '#F5E6D3', 0.7), [0, 0, 0], [1, 1, 1.05]);
      const F = [];
      P(F, S(0.17, 24, 16), '#333333', [0.6, -0.04, 0], [0, 0, 0], [0.65, 1.2, 0.85]);
      face(F, { eyes: { iris: '#151518', brow: '#7d807d', s: 0.85, x: 0.47, y: 0.14, z: 0.27 }, smile: { c: '#3a2a2a', x: 0.6, y: -0.28, r: 0.08 } });
      for (const k of [1, -1]) {
        P(F, S(0.32, 22, 16), fur, [-0.06, 0.38, 0.55 * k], [0.3 * k, 0, 0], [0.36, 1, 1]);
        P(F, S(0.22, 18, 12), '#E8E8E8', [0.0, 0.36, 0.56 * k], [0.3 * k, 0, 0], [0.25, 0.85, 0.85]);
      }
      head(L, 0.6, fur, F, [1, 0.94, 1.06]);
      return L;
    },
    car: 'bubble', th: { main: '#7aa37a', dark: '#4d6e4b', trim: '#E8E8E8', seat: '#F5E6D3' } },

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
    extra(L) { P(L, S(0.38, 24, 14), '#5e4636', [-0.6, 1.0, 0.86], [0, 0.35, 0.1], [0.95, 0.14, 0.52]); }, // flat tail over the side
    car: 'paddle', th: { main: '#3b7fa6', dark: '#6b4a2f', trim: '#f2c230', seat: '#F8EDE2' } },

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
    },
    car: 'wing', th: { main: '#A0522D', dark: '#5e2f17', trim: '#4A90E2', seat: '#F8EDE2' } },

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
    extra(L) { rod(L, [-0.6, 1.2, 0.4], [-1.95, 0.82, 0.8], 0.17, '#8B4513', 0.03, 16); }, // long strong tail
    car: 'ute', th: { main: '#c8552b', dark: '#7a3218', trim: '#f2c230', seat: '#F5E6D3' } },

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
    extra(L) { rod(L, [-0.62, 1.12, 0.4], [-1.25, 0.9, 0.62], 0.14, '#8B5A2B', 0.04, 14); }, // short tail
    car: 'hopper', th: { main: '#e2a33b', dark: '#8a5a1e', trim: '#F8EDE2', seat: '#fff3dc' } },

  { key: 'maggie', name: 'Maggie', tag: '#2F353D', arm: ['bar', '#1F2226', '#F7F7F0'], shoulder: [0.08, 0.46, 0.5],
    figure() {
      const L = [], bk = '#1F2226', wh = '#F7F7F0';
      lathe(L, SEATED, patch(bk, wh, 0.32), [0, 0, 0], [1, 1, 1.02]);
      const F = [];
      face(F, { eyes: { iris: '#3b2210', brow: null, x: 0.44, patch: wh }, cheek: { c: '#f4b6b6', y: -0.2, x: 0.42 } });
      P(F, new THREE.ConeGeometry(0.12, 0.42, 16), '#E9B83B', [0.72, -0.1, 0], [0, 0, -HP], [0.75, 1, 1]);
      P(F, new THREE.ConeGeometry(0.04, 0.11, 10), '#1F2226', [0.9, -0.1, 0], [0, 0, -HP], [0.75, 1, 1]);
      P(F, S(0.3, 20, 12), wh, [-0.36, -0.22, 0], [0, 0, 0], [0.5, 0.55, 1.05]); // white nape
      head(L, 0.58, bk, F);
      return L;
    },
    extra(L) { P(L, S(1, 24, 12), '#1F2226', [-1.45, 1.62, 0], [0, 0, 0.42], [1.0, 0.055, 0.2]); P(L, S(1, 24, 12), '#2a2f36', [-1.55, 1.6, 0.12], [0, 0.18, 0.4], [0.9, 0.05, 0.14]); P(L, S(1, 24, 12), '#2a2f36', [-1.55, 1.6, -0.12], [0, -0.18, 0.4], [0.9, 0.05, 0.14]); }, // long black tail
    car: 'swooper', th: { main: '#1F2226', dark: '#3a3f4b', trim: '#F7F7F0', seat: '#F7F7F0' } }
];

/* ---------- the ten cars, each themed on its driver ---------- */
function cockpit(L, th, y = 0.96) {
  P(L, new THREE.TorusGeometry(0.5, 0.09, 10, 30), th.dark, [0.02, y, 0], [HP, 0, 0], [1.25, 1, 1]);
  P(L, RB(0.28, 0.9, 0.98, 0.12), th.dark, /* a dark seat: a pale one beside a turned driver looked like a bandaged arm */ [-0.64, y + 0.24, 0], [0, 0, 0.12]);
}
function pipes(L, pts) {
  for (const [x, y, z] of pts) {
    P(L, new THREE.CylinderGeometry(0.085, 0.1, 0.42, 14), '#9aa4b2', [x, y, z], [0, 0, HP]);
    P(L, new THREE.CylinderGeometry(0.055, 0.055, 0.44, 10), '#22262d', [x, y, z], [0, 0, HP]);
  }
}
function lamps(L, x, y, z, c = '#fff6c8') { for (const k of [1, -1]) P(L, S(0.11, 16, 10), c, [x, y, z * k], [0, 0, 0], [0.6, 1, 1]); }
const W = (o = {}) => ({ fx: 1.05, fr: 0.38, rx: -1.0, rr: 0.46, z: 0.95, knob: false, ...o });
const CARS = {
  surf(L, th) { // Bondi surf kart: surfboard spoiler, wave stripe
    P(L, RB(3.0, 0.55, 1.45, 0.22), th.main, [0, 0.66, 0]);
    P(L, S(0.6, 32, 20), th.main, [1.35, 0.64, 0], [0, 0, 0], [1.05, 0.5, 1.15]);
    P(L, RB(0.42, 0.14, 1.9, 0.07), th.dark, [1.78, 0.36, 0]);
    for (const s of [1, -1]) { P(L, RB(1.5, 0.44, 0.34, 0.1), th.dark, [-0.25, 0.6, 0.83 * s]); P(L, new THREE.BoxGeometry(0.08, 0.58, 0.08), '#3a4250', [-1.38, 1.32, 0.36 * s], [0, 0, 0.25]); }
    lamps(L, 1.84, 0.7, 0.38); cockpit(L, th);
    P(L, RB(0.95, 0.44, 1.1, 0.18), th.dark, [-1.12, 0.98, 0]);
    P(L, S(1, 32, 16), th.trim, [-1.5, 1.62, 0], [0, 0, 0.12], [0.34, 0.055, 1.18]);
    P(L, S(1, 24, 12), th.main, [-1.5, 1.645, 0], [0, 0, 0.12], [0.08, 0.04, 1.1]);
    pipes(L, [[-1.62, 0.76, 0.32], [-1.62, 0.76, -0.32]]);
    return { w: W(), ex: [[-1.85, 0.66, 0.32], [-1.85, 0.66, -0.32]], decal: [0.04, 0.6, 1.006, 1.16, 0.29], cy: 0.96 };
  },
  buggy(L, th) { // Tasmanian bush buggy: wooden panels, roll cage, leaf spoiler, knobbly tyres
    P(L, RB(2.9, 0.55, 1.4, 0.18), th.main, [0, 0.82, 0]);
    P(L, RB(0.8, 0.5, 1.25, 0.2), th.dark, [1.38, 0.78, 0]);
    P(L, RB(0.3, 0.12, 1.55, 0.05), '#5a3a22', [1.86, 0.52, 0]);
    for (const s of [1, -1]) {
      P(L, RB(1.4, 0.42, 0.3, 0.1), th.dark, [-0.25, 0.78, 0.84 * s]);
      for (let i = 0; i < 3; i++) P(L, new THREE.BoxGeometry(1.36, 0.02, 0.02), '#6b4226', [-0.25, 0.66 + i * 0.12, 0.995 * s]);
      rod(L, [-0.5, 1.02, 0.55 * s], [-0.5, 1.95, 0.5 * s], 0.05, '#3a2a1c');
      rod(L, [-0.5, 1.95, 0.5 * s], [0.45, 1.2, 0.55 * s], 0.045, '#3a2a1c');
      rod(L, [-1.15, 1.25, 0.38 * s], [-1.42, 1.6, 0.3 * s], 0.04, '#3a2a1c');
    }
    rod(L, [-0.5, 1.95, 0.5], [-0.5, 1.95, -0.5], 0.05, '#3a2a1c');
    lamps(L, 1.79, 0.9, 0.42, '#fff1a8'); cockpit(L, th, 1.08);
    P(L, RB(0.85, 0.42, 1.05, 0.16), th.dark, [-1.15, 1.08, 0]);
    leaf(L, [-1.5, 1.66, 0], [0, 0, 0.12], 0.62, th.trim, '#3f7d3a');
    pipes(L, [[-1.6, 0.85, 0.38]]);
    return { w: W({ fx: 1.1, fr: 0.44, rx: -1.05, rr: 0.5, z: 1.02, knob: true }), ex: [[-1.83, 0.82, 0.38]], decal: [0.02, 0.8, 0.95, 1.0, 0.27], cy: 1.08 };
  },
  outrigger(L, th) { // Samoan outrigger canoe kart with hibiscus on the bow
    P(L, S(1, 40, 20), th.main, [0.05, 0.72, 0], [0, 0, 0], [1.8, 0.42, 0.76]);
    P(L, S(1, 40, 12), th.trim, [0.05, 0.6, 0], [0, 0, 0], [1.82, 0.1, 0.775]);
    for (const s of [1, -1]) {
      P(L, S(1, 28, 12), '#c48a4c', [0.05, 1.0, 1.42 * s], [0, 0, 0], [1.15, 0.14, 0.16]);
      for (const x of [0.65, -0.55]) rod(L, [x, 0.98, 0.55 * s], [x, 1.04, 1.4 * s], 0.04, '#8a5a3a');
    }
    xf(L, hibiscus(1.4), [1.5, 0.98, 0], [0, 0, -0.5]);
    lamps(L, 1.8, 0.76, 0.3); cockpit(L, th);
    P(L, RB(0.9, 0.36, 1.0, 0.15), th.dark, [-1.1, 0.96, 0]);
    for (const s of [1, -1]) rod(L, [-1.3, 1.1, 0.3 * s], [-1.45, 1.45, 0.3 * s], 0.04, '#3a4250');
    P(L, S(1, 28, 12), th.trim, [-1.5, 1.48, 0], [0, 0, 0.12], [0.3, 0.05, 0.85]);
    pipes(L, [[-1.75, 0.72, 0.28], [-1.75, 0.72, -0.28]]);
    return { w: W({ z: 0.92 }), ex: [[-1.98, 0.66, 0.28], [-1.98, 0.66, -0.28]], decal: [0.05, 0.985, 1.575, 1.1, 0.22], cy: 0.96, free: true };
  },
  coastal(L, th) { // Wollongong coast roadster with two crest-feather fins
    P(L, RB(3.1, 0.45, 1.45, 0.2), th.main, [0, 0.6, 0]);
    P(L, S(1, 32, 20), th.main, [1.3, 0.58, 0], [0, 0, 0], [0.82, 0.36, 0.72]);
    P(L, RB(0.4, 0.12, 1.85, 0.06), th.dark, [1.85, 0.36, 0]);
    for (const s of [1, -1]) {
      P(L, RB(1.6, 0.4, 0.32, 0.1), th.dark, [-0.2, 0.56, 0.82 * s]);
      P(L, new THREE.ConeGeometry(0.17, 0.85, 16), th.trim, [-1.42, 1.32, 0.42 * s], [0, 0, 0.75], [1, 1, 0.35]);
      P(L, new THREE.ConeGeometry(0.09, 0.32, 12), th.trim, [-1.82, 1.6, 0.42 * s], [0, 0, 1.4], [1, 1, 0.35]);
    }
    lamps(L, 1.98, 0.62, 0.36); cockpit(L, th, 0.9);
    P(L, RB(0.95, 0.38, 1.1, 0.16), th.dark, [-1.12, 0.86, 0]);
    pipes(L, [[-1.65, 0.64, 0.3], [-1.65, 0.64, -0.3]]);
    return { w: W(), ex: [[-1.88, 0.56, 0.3], [-1.88, 0.56, -0.3]], decal: [0.05, 0.54, 0.986, 1.12, 0.24], cy: 0.9 };
  },
  bubble(L, th) { // gum-leaf bubble car with big round lamps
    P(L, RB(2.7, 0.5, 1.4, 0.24), th.main, [0, 0.68, 0]);
    P(L, S(1, 32, 20), th.main, [0.92, 0.8, 0], [0, 0, 0], [0.85, 0.5, 0.74]);
    P(L, S(1, 32, 20), th.main, [-0.98, 0.86, 0], [0, 0, 0], [0.72, 0.55, 0.74]);
    for (const x of [1.05, -1.0]) for (const s of [1, -1]) P(L, S(1, 20, 12), th.dark, [x, 0.74, 0.86 * s], [0, 0, 0], [0.52, 0.4, 0.22]);
    lamps(L, 1.66, 0.92, 0.32, '#fffbe0');
    for (const k of [1, -1]) P(L, S(0.06, 10, 8), '#333333', [1.73, 0.92, 0.32 * k]);
    cockpit(L, th, 0.98);
    for (let i = 0; i < 3; i++) leaf(L, [-1.15, 1.5 + i * 0.04, (i - 1) * 0.22], [0, (i - 1) * 0.5, 0.35], 0.42, '#9cbf8c', '#6a8f5c');
    for (let i = 0; i < 3; i++) P(L, S(0.07, 10, 8), '#7a5a3a', [-1.35 - i * 0.08, 1.42, (i - 1) * 0.12]);
    pipes(L, [[-1.65, 0.72, 0.35]]);
    return { w: W({ fr: 0.4, rr: 0.44 }), ex: [[-1.85, 0.62, 0.35]], decal: [0.05, 0.7, 0.655, 1.0, 0.25], cy: 0.98 };
  },
  paddle(L, th) { // river paddle-steamer racer: wooden deck, red funnel, paddle wheel
    P(L, RB(3.0, 0.6, 1.45, 0.2), th.main, [0, 0.64, 0]);
    P(L, S(1, 32, 20), th.main, [1.3, 0.62, 0], [0, 0, 0], [0.9, 0.42, 0.72]);
    P(L, RB(2.7, 0.08, 1.38, 0.03), th.dark, [-0.05, 0.96, 0]);
    for (let i = 0; i < 7; i++) P(L, new THREE.BoxGeometry(0.02, 0.085, 1.38), '#4a321f', [-1.3 + i * 0.4, 0.965, 0]);
    for (const s of [1, -1]) { for (let i = 0; i < 6; i++) rod(L, [-1.2 + i * 0.5, 1.0, 0.7 * s], [-1.2 + i * 0.5, 1.22, 0.7 * s], 0.025, '#ffffff'); rod(L, [-1.25, 1.22, 0.7 * s], [1.3, 1.22, 0.7 * s], 0.025, '#ffffff'); }
    rod(L, [-1.12, 1.0, 0], [-1.12, 1.85, 0], 0.17, '#c0392b', 0.19, 18);
    rod(L, [-1.12, 1.55, 0], [-1.12, 1.65, 0], 0.18, th.trim, 0.185, 18);
    rod(L, [-1.12, 1.85, 0], [-1.12, 1.95, 0], 0.2, '#22262d', 0.2, 18);
    lamps(L, 1.86, 0.7, 0.3); cockpit(L, th, 0.98);
    for (const s of [1, -1]) P(L, new THREE.TorusGeometry(0.58, 0.04, 8, 28, Math.PI), th.dark, [-1.78, 0.68, 0.6 * s]);
    return { w: W({ fr: 0.34, rr: 0.38, rx: -0.95 }), ex: [], chimney: [-1.26, 1.98, 0], decal: [0.08, 0.7, 0.652, 1.2, 0.27], cy: 0.98, paddle: [-1.78, 0.68, 0.55] };
  },
  wing(L, th) { // kookaburra wing racer: beak nose, brown wings with blue tips
    P(L, RB(3.0, 0.45, 1.4, 0.2), th.main, [0, 0.6, 0]);
    P(L, new THREE.ConeGeometry(0.44, 1.05, 24), '#333333', [1.85, 0.58, 0], [0, 0, -HP], [0.55, 1, 1]);
    const A = new THREE.Color(th.main), B = new THREE.Color(th.trim), t = new THREE.Color();
    for (const s of [1, -1]) P(L, S(1, 28, 12), v => t.copy(A).lerp(B, 1 - sstep(v.x, -1.05, -0.8)), [-0.25, 0.72, 0.84 * s], [0, -0.12 * s, 0], [1.15, 0.12, 0.38]);
    lamps(L, 1.5, 0.74, 0.42); cockpit(L, th, 0.9);
    P(L, RB(0.95, 0.4, 1.1, 0.16), th.dark, [-1.12, 0.88, 0]);
    for (const s of [1, -1]) rod(L, [-1.3, 1.0, 0.32 * s], [-1.48, 1.42, 0.32 * s], 0.04, '#3a4250');
    P(L, S(1, 28, 12), v => t.copy(A).lerp(B, sstep(Math.abs(v.z), 0.72, 0.9)), [-1.52, 1.46, 0], [0, 0, 0.12], [0.32, 0.05, 1.12]);
    pipes(L, [[-1.65, 0.64, 0.3], [-1.65, 0.64, -0.3]]);
    return { w: W(), ex: [[-1.88, 0.56, 0.3], [-1.88, 0.56, -0.3]], decal: [0.06, 0.6, 0.632, 1.1, 0.24], cy: 0.9 };
  },
  ute(L, th) { // outback ute: bull bar, spotlights, snorkel, spare tyre in the tray
    P(L, RB(3.2, 0.6, 1.5, 0.15), th.main, [0, 0.86, 0]);
    P(L, RB(0.95, 0.32, 1.45, 0.12), th.main, [1.1, 1.2, 0]);
    P(L, RB(1.1, 0.06, 1.42, 0.02), th.dark, [-1.08, 1.18, 0]);
    for (const s of [1, -1]) P(L, RB(1.1, 0.26, 0.06, 0.02), th.dark, [-1.08, 1.3, 0.72 * s]);
    P(L, RB(0.06, 0.26, 1.42, 0.02), th.dark, [-1.62, 1.3, 0]);
    P(L, new THREE.TorusGeometry(0.26, 0.11, 10, 24), '#2b2f36', [-1.15, 1.3, 0], [HP, 0, 0]);
    const C = '#c9ced6';
    for (const s of [1, -1]) { rod(L, [1.72, 0.5, 0.5 * s], [1.72, 1.32, 0.5 * s], 0.05, C); P(L, S(0.1, 14, 10), '#ffe066', [1.74, 1.42, 0.32 * s]); }
    rod(L, [1.74, 0.82, -0.62], [1.74, 0.82, 0.62], 0.05, C); rod(L, [1.74, 1.32, -0.55], [1.74, 1.32, 0.55], 0.05, C);
    rod(L, [0.62, 1.0, 0.78], [0.62, 1.85, 0.78], 0.07, '#2b2f36'); P(L, new THREE.ConeGeometry(0.1, 0.2, 12), '#2b2f36', [0.7, 1.87, 0.78], [0, 0, -HP]);
    lamps(L, 1.62, 1.0, 0.45); cockpit(L, th, 1.12);
    pipes(L, [[-1.7, 0.72, 0.42]]);
    return { w: W({ fx: 1.12, fr: 0.46, rx: -1.05, rr: 0.5, z: 1.02, knob: true }), ex: [[-1.93, 0.64, 0.42]], decal: [0.05, 0.86, 0.685, 1.05, 0.27], cy: 1.12 };
  },
  hopper(L, th) { // wattle-gold hopper on bouncy springs
    P(L, RB(2.6, 0.55, 1.35, 0.25), th.main, [0, 0.74, 0]);
    P(L, S(1, 32, 20), th.main, [1.1, 0.72, 0], [0, 0, 0], [0.75, 0.42, 0.66]);
    for (const [x, r] of [[1.02, 0.38], [-0.98, 0.44]]) for (const s of [1, -1]) for (let i = 0; i < 5; i++)
      P(L, new THREE.TorusGeometry(0.1, 0.022, 6, 16), '#c9ced6', [x, r + 0.12 + i * 0.07, 0.95 * s], [HP, 0, 0]);
    lamps(L, 1.82, 0.78, 0.3); cockpit(L, th, 0.98);
    P(L, RB(0.8, 0.4, 1.0, 0.18), th.dark, [-1.05, 1.0, 0]);
    P(L, new THREE.ConeGeometry(0.16, 0.7, 14), th.dark, [-1.45, 1.4, 0], [0, 0, 0.9], [1, 1, 0.4]);
    for (let i = 0; i < 9; i++) P(L, S(0.075, 10, 8), '#f6d32d', [-1.62 + Math.cos(i * 2.4) * 0.12, 1.55 + Math.sin(i * 1.7) * 0.08, Math.sin(i * 2.4) * 0.16]);
    pipes(L, [[-1.5, 0.78, 0.35]]);
    return { w: W({ fx: 1.02, rx: -0.98, rr: 0.44, z: 0.95 }), ex: [[-1.71, 0.66, 0.32]], decal: [0.05, 0.78, 0.695, 1.0, 0.25], cy: 0.98, springy: true };
  },
  swooper(L, th) { // magpie swooper: sleek black and white, yellow beak nose with a black tip
    P(L, RB(3.2, 0.42, 1.35, 0.18), th.main, [0, 0.56, 0]);
    P(L, new THREE.ConeGeometry(0.42, 1.15, 24), th.main, [1.75, 0.56, 0], [0, 0, -HP], [0.5, 1, 1]);
    P(L, new THREE.ConeGeometry(0.2, 0.45, 18), '#E9B83B', [2.2, 0.56, 0], [0, 0, -HP], [0.5, 1, 1]);
    P(L, new THREE.ConeGeometry(0.065, 0.14, 12), '#1F2226', [2.44, 0.56, 0], [0, 0, -HP], [0.5, 1, 1]);
    for (const s of [1, -1]) P(L, RB(1.6, 0.36, 0.3, 0.1), th.trim, [-0.2, 0.56, 0.8 * s]);
    lamps(L, 1.35, 0.72, 0.42); cockpit(L, th, 0.88);
    P(L, RB(0.95, 0.36, 1.05, 0.15), th.dark, [-1.15, 0.82, 0]);
    for (const s of [1, -1]) rod(L, [-1.4, 0.95, 0.3 * s], [-1.62, 1.2, 0.3 * s], 0.04, '#3a4250');
    P(L, S(1, 28, 12), th.main, [-1.75, 1.23, 0], [0, 0, 0.12], [0.55, 0.045, 0.42]);
    P(L, S(1, 28, 12), th.trim, [-1.6, 1.25, 0], [0, 0, 0.12], [0.18, 0.04, 0.4]);
    pipes(L, [[-1.7, 0.6, 0.3], [-1.7, 0.6, -0.3]]);
    return { w: W(), ex: [[-1.93, 0.52, 0.3], [-1.93, 0.52, -0.3]], decal: [0.05, 0.52, 0.976, 1.12, 0.23], cy: 0.88 };
  }
};
function wheelGeo(r, th, knob) {
  const L = [], w = 0.36, X = [HP, 0, 0];
  P(L, new THREE.CylinderGeometry(r, r, w, 30), '#2b2f36', [0, 0, 0], X);
  P(L, new THREE.TorusGeometry(r - 0.02, 0.05, 8, 30), '#2b2f36', [0, 0, w / 2 - 0.02]);
  P(L, new THREE.TorusGeometry(r - 0.02, 0.05, 8, 30), '#2b2f36', [0, 0, -w / 2 + 0.02]);
  if (knob) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P(L, new THREE.BoxGeometry(0.1, 0.07, w * 0.9), '#33373e', [Math.cos(a) * r, Math.sin(a) * r, (i % 2 ? 0.06 : -0.06)], [0, 0, a]); }
  P(L, new THREE.CylinderGeometry(r * 0.6, r * 0.6, w + 0.04, 24), '#f4f7fb', [0, 0, 0], X);
  P(L, new THREE.BoxGeometry(r * 1.12, 0.08, w + 0.06), th.main);
  P(L, new THREE.BoxGeometry(0.08, r * 1.12, w + 0.06), th.main);
  P(L, new THREE.CylinderGeometry(r * 0.2, r * 0.2, w + 0.09, 14), th.dark, [0, 0, 0], X);
  return merge(L);
}
function paddleGeo(th, r = 0.5, w = 1.1) {
  const L = [];
  P(L, new THREE.CylinderGeometry(0.1, 0.1, w + 0.1, 14), '#3a2a1c', [0, 0, 0], [HP, 0, 0]);
  for (const s of [1, -1]) P(L, new THREE.TorusGeometry(r - 0.04, 0.03, 6, 26), '#c0392b', [0, 0, w / 2 * s]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P(L, new THREE.BoxGeometry(0.05, r * 0.55, w), '#8a5a3a', [Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, 0], [0, 0, a + HP]); }
  return merge(L);
}
function decalTex(name, th) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = th.trim === '#ffffff' || th.trim === '#F7F7F0' || th.trim === '#E8E8E8' || th.trim === '#F8EDE2' ? th.trim : '#ffffff';
  x.beginPath(); x.moveTo(0, 128);
  for (let i = 0; i <= 512; i += 8) x.lineTo(i, 96 + Math.sin(i / 34) * 9 - i / 40);
  x.lineTo(512, 128); x.closePath(); x.fill();
  x.font = '800 62px "Baloo 2", system-ui, sans-serif'; x.textBaseline = 'middle';
  x.textAlign = 'center'; x.lineWidth = 12; x.strokeStyle = th.dark === th.main ? '#000' : th.dark; x.strokeText(name, 256, 58);
  x.fillStyle = '#ffffff'; x.fillText(name, 256, 58);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// v2.151.0 (the owner: "the name formatting behind the car models are differently
// formatted between myself and the bot"): one style for everybody, white with
// the car's or the team's colour round it. Your own has a small gold arrow.
/* v2.268.0: in a team match the name stands on a plate in the team's colour, as in the flat race: blue with
   white letters, gold with dark ones (gold letters read as brown on the road). */
/* v2.361.0: a bot's name is followed by the small robot (botSignDraw, app-common.js), in the ink of the letters */
/* hands on a wheel or a bar stay there: the body turns to the screen only as far as the arms allow, the head goes the rest of the way */
const held = a => clamp(a, -.12, .12);
/* the covers have room for a wheel to come up .04. A body that sinks further on its springs is held there, so no tyre shows through (the owner, 29 Dec 2026). w: where the wheels stand */
const lifted = (bob, pitch, w, key) => Math.max(0, -.04 - bob - Math.sin(pitch) * w.fx, (key === 'kiki' ? 0 : -.04) - bob - Math.sin(pitch) * w.rx);
const TAIL = .5;   // a driver sits on the tail: at full length it came out under the car
const LEGS = { wommy: .5, lumi: .5, koki: .66, koda: .56, paddy: .56, kiki: .5, roo: .76, wally: .56, maggie: .5 };   // (Wally's a little further forward too: they went into the hem of a long costume, 29 Dec 2026)   feet are drawn in under the rim: at full length they came out below the car, or through its side (tests/clip-race.mjs)
/* each one's own tail, as much of it as their car has room for under the seat, and how much higher than the seat a round body sits, so that nothing of anybody is seen below the car (tests/clip-seat.mjs, 2 Jan 2027) */
const TAILS = { wally: .28, maggie: .28, kiki: .42, paddy: .33, roo: .40 }, HIGHER = { wommy: .11, roo: .03, wally: .06 };
/* how far forward a driver is thrown when the car brakes: a kookaburra's bill reaches over the wheel, so not as far */
const thrown = (id, z) => Math.max(z, id === 'kiki' ? .03 : -.3);
/* in something thick one sits that much further back, or the front of it goes through the steering wheel */
const THICK = { whiterobe: .06, ruff: .07, builder: .05, satchel: .045, pouch: .03, lifebook: .03, mannajar: .03, key: .03, lifevest: .03 };
const tuck = c => { const b = c.bones, k = LEGS[c.id] || 1, w = c.id === 'wally'; if (b.tail1) b.tail1.scale.setScalar(TAILS[c.id] || TAIL); c.root.position.y = -.42 + (HIGHER[c.id] || 0); { const t = Math.max(0, ...(c.acc || []).map(q => THICK[(q.userData.key || '').replace(/^[a-z]+-/, '')] || 0)); c.root.position.x = -.06 - t; } for (const q of [b.legL, b.legR]) if (q) { const at = q.userData.stood || (q.userData.stood = q.position.clone()); q.scale.setScalar(w ? k * .9 : k); if (w) q.position.set(at.x * .66, at.y + .03, at.z + .12); } if (c.rests) c.rests('seat'); };
function nameTex(label, col, me, team, bot) {
  const sign = bot && typeof botSignDraw === 'function' ? botSignDraw : null, gap = sign ? 130 : 0;   // the robot and the space before it: the picture grows to the left, so the letters stay as large as anybody's
  const cv = document.createElement('canvas'); cv.width = 640 + gap; cv.height = 200;
  const x = cv.getContext('2d'); if (gap) x.translate(gap, 0); let txt = String(label).toUpperCase();
  let fs = 150; x.font = '800 ' + fs + 'px "Baloo 2", system-ui, sans-serif';
  const W = (me ? 520 : 600) - (team ? 30 : 0);   // room for the arrow, and for a plate's edges
  while (fs > 60 && x.measureText(txt).width > W) { fs -= 8; x.font = '800 ' + fs + 'px "Baloo 2", system-ui, sans-serif'; }
  /* v2.97.0: at its smallest size a 20-letter name is still too wide (Korean letters twice over) and lost its beginning: end it with … */
  if (x.measureText(txt).width > W) { let n = txt.length; while (n > 1 && x.measureText(txt.slice(0, n) + '…').width > W) n--; txt = txt.slice(0, n).trim() + '…'; }
  x.textAlign = 'right'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const plate = { 1: ['#1450C8', '#FFFFFF'], 2: ['#FFC21A', '#101318'], 3: ['#1B7F45', '#FFFFFF'], 4: ['#C7261D', '#FFFFFF'], 5: ['#6B35B5', '#FFFFFF'], 6: ['#FF9CCB', '#101318'] }[team];
  if (plate) {
    const w = Math.min(600, x.measureText(txt).width) + gap, r = 598 - w - (me ? fs * 0.5 + 14 : 0), h = fs * 1.12, y = 100 - h / 2;
    const left = Math.max(8 - gap, r - 26); x.beginPath(); x.roundRect(left, y, 632 - left, h, h * 0.24); x.fillStyle = plate[0]; x.fill(); x.lineWidth = 9; x.strokeStyle = me ? '#ffffff' : '#101318'; x.stroke();
    x.fillStyle = plate[1]; x.fillText(txt, 610 - gap, 107); if (sign) sign(x, 610 - 114, 100 - 62, 114, plate[1]);
    if (me) { const e = 610 - w - 18, k = fs * 0.24; x.beginPath(); x.moveTo(e - k * 1.5, 100 - k); x.lineTo(e, 100); x.lineTo(e - k * 1.5, 100 + k); x.closePath(); x.fillStyle = plate[1]; x.fill(); }
    const p = new THREE.CanvasTexture(cv); p.colorSpace = THREE.SRGBColorSpace; p.anisotropy = 8; return p;
  }
  x.lineWidth = 26; x.strokeStyle = col; x.strokeText(txt, 620 - gap, 108);
  x.fillStyle = '#ffffff'; x.fillText(txt, 620 - gap, 108);
  if (sign) sign(x, 620 - 114, 100 - 64, 114, '#ffffff', { ink: col, width: 24 });
  if (me) { const r = 620 - Math.min(600, x.measureText(txt).width) - 26, h = fs * 0.24;
    if (r > h * 1.7) { x.beginPath(); x.moveTo(r - h * 1.5, 100 - h); x.lineTo(r, 100); x.lineTo(r - h * 1.5, 100 + h); x.closePath(); x.lineWidth = 16; x.strokeStyle = '#101318'; x.stroke(); x.fillStyle = '#ffc62e'; x.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const cache = {};
/* English and Korean follow the game's language (RRG); names and title come from the game's own text, so both match */
const AVATAR_OF = { finn: 'dolphin', wommy: 'wombat', lumi: 'turtle', koki: 'cockatoo', koda: 'koala', paddy: 'platypus', kiki: 'kookaburra', maggie: 'magpie', roo: 'kangaroo', wally: 'wallaby' };
// app-common.js declares RRG with a top-level const: a global binding that every script (modules too)
// can see by name, but NOT a window property, so window.RRG is always undefined. Look it up by name.
const rrg = () => (typeof RRG !== 'undefined' && RRG) ? RRG : null;
const lang = () => { try { const r = rrg(); return r && r.langPref && r.langPref() === 'ko' ? 'ko' : 'en'; } catch (e) { return 'en'; } };
const tr = (key, en) => { try { const r = rrg(), v = r && r.t ? r.t(key) : ''; return v && v !== key ? v : en; } catch (e) { return en; } };
const charName = ch => lang() === 'ko' ? tr('avatar.' + AVATAR_OF[ch.key], ch.name) : ch.name;
const signText = () => lang() === 'ko' ? tr('nav.showdown', '빠른 승리') : 'FAST & VICTORIOUS';
/* the character's own car in a paint of their choice (My house, shells.js): the same car in other colours */
const painted = (ch, paint) => paint ? { ...ch, th: { ...ch.th, main: paint[0], dark: paint[1], trim: paint[2] } } : ch;
function build(plain, paint) {
  const ch = painted(plain, paint), ck = ch.key + ':' + lang() + (paint || '');
  if (cache[ck]) return cache[ck];
  const L = [], spec = CARS[ch.car](L, ch.th);
  const X = []; if (ch.extra) ch.extra(X);
  const ink = { main: ch.th.main, dark: ch.th.dark, trim: ch.th.trim }, tiny = { ...ink, small: true }, big = spec.w.rr / spec.w.fr;
  const g = { key: ch.key, ink, wear: (m, part, near) => fit(m, ch.key, part === 'wr' ? 'wf' : part, near ? ink : tiny, part === 'wr' ? big : 1), body: merge(L), spec, extra: X.length ? merge(X) : null, figure: merge(ch.figure()), arm: armGeo(...ch.arm),
    wf: wheelGeo(spec.w.fr, ch.th, spec.w.knob), wr: wheelGeo(spec.w.rr, ch.th, spec.w.knob),
    paddle: spec.paddle ? paddleGeo(ch.th) : null, decal: decalTex(charName(ch), ch.th) };
  if (paint) { g.paint = paint; g.users = 0; g.drop = () => { if (cache[ck] === g) delete cache[ck]; for (const k of ['body', 'extra', 'figure', 'arm', 'wf', 'wr', 'paddle', 'decal']) if (g[k]) g[k].dispose(); }; }   // a painted car goes with the last one who drives it
  return (cache[ck] = g);
}

const SHADOW_TEX = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(10,20,30,.55)'); g.addColorStop(1, 'rgba(10,20,30,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
})();
const SHADOW_MAT = new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false });
const SHADOW_GEO = new THREE.PlaneGeometry(4.6, 2.7).rotateX(-Math.PI / 2);

/* ---------- smoke: one point cloud for every car ---------- */
/* ---------- v2.636.0: your best run beside you (ghost.js) ----------
   The same car, the same character and clothes, made of pale glass. Every part gets a see-through copy of its own
   material (never the shared one changed: the others would fade too), and is first drawn once into the depth alone, so
   that one looks through the whole of it to the road, not into its inside. It is there only when all of it is ready,
   and comes in softly. */
const PALE_SHADOW = SHADOW_MAT.clone(); PALE_SHADOW.opacity = 0.4;
function glass(src, u, hidden) {
  const keep = src.userData; src.userData = {}; const m = src.clone(); src.userData = keep; m.userData = { pale: true };
  m.transparent = true; m.depthWrite = hidden; m.depthTest = true; m.colorWrite = !hidden;
  const old = src.onBeforeCompile, key = src.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { old.call(src, s, r); s.uniforms.uPale = u; s.fragmentShader = 'uniform float uPale;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ float edge = 1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.); edge *= edge;
      outgoingLight = mix(outgoingLight, vec3(.70, .89, 1.), .20 + .62 * edge) * 1.06; diffuseColor.a *= uPale * (.56 + .36 * edge); }
    #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'pale' + key; return m;
}
function paled(c, src) {
  let g = c.pale.own.get(src); if (!g) c.pale.own.set(src, g = [glass(src, PALE_U, false), src.transparent ? null : glass(src, PALE_U, true)]); return g;
}
const PALE_U = { value: 0 };
function haunt(c) { c.pale = { own: new Map(), parts: new Map(), t: 0, seen: 0, ready: false }; PALE_U.value = 0; c.root.visible = false; }
/* a part's own material comes when its file has come (models3d.js), so all of it is looked over again for a while */
function dressPale(c) {
  const L = []; c.root.traverse(o => { if (o.isMesh && !o.userData.pale && o.material.isMeshStandardMaterial && (!o.material.userData.pale)) L.push(o); });
  for (const o of L) {
    const g = paled(c, o.material); let t = c.pale.parts.get(o); o.material = g[0]; o.renderOrder = 6; if (!g[1]) continue;
    if (!t) { t = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, g[1]) : new THREE.Mesh(o.geometry, g[1]); if (o.isSkinnedMesh) t.bind(o.skeleton, o.bindMatrix); t.userData.pale = true; t.frustumCulled = o.frustumCulled; o.add(t); c.pale.parts.set(o, t); }
    if (o.morphTargetInfluences) { t.morphTargetInfluences = o.morphTargetInfluences; t.morphTargetDictionary = o.morphTargetDictionary; }
    t.geometry = o.geometry; t.material = g[1]; t.renderOrder = 5;
  }
  return L.length;
}
function pale(c, dt) {
  const P = c.pale; P.t += dt; if (!c.who && P.t < 7) return;
  if (P.t < 12 || (P.n = (P.n || 0) + 1) % 60 === 0) dressPale(c);
  if (!P.ready) return;
  PALE_U.value = CALM ? 1 : Math.min(1, PALE_U.value + dt * 1.6);
}
function unhaunt(c) { for (const t of c.pale.parts.values()) t.removeFromParent(); for (const g of c.pale.own.values()) for (const m of g) if (m) m.dispose(); c.pale.parts.clear(); c.pale.own.clear(); }
/* its shaders are made beside the race, never in it: shown once they are there */
async function wakeGhost() {
  const c = [...byId.values()].find(x => x.ghost); if (!c || c.pale.ready || c.pale.waking) return; c.pale.waking = true;
  for (let n = 0; n < 60 && !c.who && !c.gone; n++) await new Promise(done => setTimeout(done, 200));
  await new Promise(done => setTimeout(done, 300)); if (c.gone) return;
  dressPale(c); c.root.visible = true; const own = c.root.parent;
  try { if (renderer.compileAsync && own) await renderer.compileAsync(c.root, camera, own === line?.cars ? line.scene : scene); } catch (e) {}
  if (!c.gone) { c.pale.ready = true; c.root.visible = !film; }
}
const NP = 900;
const pPos = new Float32Array(NP * 3), pSize = new Float32Array(NP), pAlpha = new Float32Array(NP), pShade = new Float32Array(NP);
const pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP), pMax = new Float32Array(NP), pGrow = new Float32Array(NP), pA0 = new Float32Array(NP);
let pNext = 0;
const pGeo = new THREE.BufferGeometry();
const attr = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
pGeo.setAttribute('position', attr(pPos, 3)); pGeo.setAttribute('aSize', attr(pSize, 1));
pGeo.setAttribute('aAlpha', attr(pAlpha, 1)); pGeo.setAttribute('aShade', attr(pShade, 1));
const pMat = new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 400 }, uDust: { value: new THREE.Color('#d9b98a') } }, transparent: true, depthWrite: false,
  vertexShader: `uniform float uScale;attribute float aSize;attribute float aAlpha;attribute float aShade;varying float vA;varying float vS;
  void main(){vA=aAlpha;vS=aShade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSize*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `uniform vec3 uDust;varying float vA;varying float vS;
  void main(){vec2 c=gl_PointCoord-0.5;float d=length(c);if(d>0.5)discard;float a=smoothstep(0.5,vS>2.5&&vS<3.5?0.24:0.04,d)*vA;
  vec3 col=mix(vec3(0.5,0.53,0.58),vec3(0.98,0.98,0.99),min(vS,1.0));if(vS>1.5)col=uDust;if(vS>2.5)col=vec3(0.88,0.965,1.0);col*=0.9+0.12*(1.0-gl_PointCoord.y);gl_FragColor=vec4(col,a);}`
});
const smoke = new THREE.Points(pGeo, pMat); smoke.frustumCulled = false; smoke.renderOrder = 2; scene.add(smoke);   // over the water of a ford, as the names are
const vP = new THREE.Vector3(), vS = new THREE.Vector3(), vV = new THREE.Vector3(), qM = new THREE.Quaternion();
function emit(x, y, z, vx, vy, vz, size, grow, life, a0, shade) {
  const i = pNext; pNext = (pNext + 1) % NP;
  pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
  pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
  pSize[i] = size; pGrow[i] = grow; pLife[i] = pMax[i] = life; pA0[i] = a0; pShade[i] = shade;
}
function updateSmoke(dt) {
  const drag = Math.max(0, 1 - 2.2 * dt);
  for (let i = 0; i < NP; i++) {
    if (pLife[i] <= 0) { pAlpha[i] = 0; continue; }
    pLife[i] -= dt;
    const k = Math.max(0, pLife[i] / pMax[i]);
    if (pShade[i] > 2.5) pVel[i * 3 + 1] -= 9.5 * dt;   // water falls back
    else { pVel[i * 3] *= drag; pVel[i * 3 + 2] *= drag; pVel[i * 3 + 1] = pVel[i * 3 + 1] * drag + 0.9 * dt; }
    pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    pSize[i] += pGrow[i] * dt;
    pAlpha[i] = pA0[i] * (pShade[i] > 2.5 ? Math.min(1, k * 2.4) : k * Math.min(1, (1 - k) * 8));
  }
  for (const n of ['position', 'aSize', 'aAlpha', 'aShade']) pGeo.attributes[n].needsUpdate = true;
}

/* ---------- skid marks: one instanced mesh ---------- */
const NS = 700, ROAD = new THREE.Color('#59616e'), MARK = new THREE.Color('#1f2228');
const skid = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.2).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), NS);
const sAge = new Float32Array(NS).fill(99); let sNext = 0;
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpC = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
for (let i = 0; i < NS; i++) { skid.setMatrixAt(i, tmpM.makeScale(0, 0, 0)); skid.setColorAt(i, ROAD); }
skid.frustumCulled = false; scene.add(skid);
function addMark(car, x0, x1, z, yaw) {   // x and z are the car's own, as in puffAt
  if (Math.abs(x1 - x0) > 1.5) return;   // a car put somewhere else, not driven there
  const i = sNext; sNext = (sNext + 1) % NS;
  tmpQ.copy(car.root.quaternion).multiply(qM.setFromAxisAngle(up, yaw)); vP.set((x0 + x1) / 2, 0.02, z).applyQuaternion(car.root.quaternion).add(car.root.position);
  tmpM.compose(vP, tmpQ, new THREE.Vector3(Math.abs(x1 - x0) + 0.04, 1, 1));
  skid.setMatrixAt(i, tmpM); sAge[i] = 0; skid.setColorAt(i, MARK);
  skid.instanceMatrix.needsUpdate = true; skid.instanceColor.needsUpdate = true;
}
let skidTick = 0;
function updateMarks(dt) {
  skidTick += dt; if (skidTick < 0.1) return;
  const d = skidTick; skidTick = 0; let ch = false;
  for (let i = 0; i < NS; i++) {
    if (sAge[i] > 6) continue;
    sAge[i] += d; ch = true;
    if (sAge[i] > 6) { skid.setMatrixAt(i, tmpM.makeScale(0, 0, 0)); skid.setColorAt(i, ROAD); skid.instanceMatrix.needsUpdate = true; continue; }
    skid.setColorAt(i, tmpC.copy(MARK).lerp(ROAD, THREE.MathUtils.smoothstep(sAge[i], 2, 6)));
  }
  if (ch) skid.instanceColor.needsUpdate = true;
}

/* ---------- track ---------- */
const TRACK_START = 0, TRACK_LEN = 60, X0 = -14, X1 = 72, LANE_W = 2.5, GARAGE_X = -5.3, BAY0 = -13, BAY1 = -3.2;
const startLights = []; let trackD = 0;
let trackGroup = null;
/* v2.151.0: how long the road is, in metres of the scene. A short passage has
   the whole of it in the picture on a computer, as always; in a long one every
   word is worth nearly a metre, or 200 words were less than a car's length. */
let LEN = TRACK_LEN, words = 0;
const lenFor = total => !(total > 48) ? TRACK_LEN : 18.4 + 24 * Math.ceil((total * 1.25 - 18.4) / 24);
/* A track on the ground itself: trodden earth, the wheel ruts of every lane, whitewashed dashes between them that have
   worn thin, and an edge that frays out into the land (race-tracks/, road.dirt: base, rut, pale, tuft). */
function paintDirt(x, cv, X, Z, u0, u1, D, lanes, o, C, RW) {
  const len = u1 - u0, w = cv.width, h = cv.height, T = Math.PI * 2, wave = (u, n, p) => Math.sin(u / 24 * T * n + p), R = i => { const q = Math.sin(i * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); };
  const blot = (cx, cy, r, col, a) => { for (const dx of [-w, 0, w]) { if (cx + dx < -r || cx + dx > w + r) continue; const g = x.createRadialGradient(cx + dx, cy, 0, cx + dx, cy, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(cx + dx - r, cy - r, r * 2, r * 2); } x.globalAlpha = 1; };
  for (let i = 0; i < len * D * 0.16; i++) blot(R(i) * w, R(i + 90) * h, (0.7 + R(i + 180) * 1.8) * h / D, C.pale, 0.14);
  for (let l = 0; l < lanes; l++) for (const k of [-0.56, 0.56]) for (let j = 0; j < 3; j++) { x.strokeStyle = C.rut; x.globalAlpha = [0.1, 0.13, 0.16][j]; x.lineWidth = Z([0.5, 0.32, 0.16][j]); x.beginPath(); for (let u = u0; u <= u1 + 0.01; u += 0.5) { const y = Z(0.6 + (l + 0.5) * RW + k + 0.05 * wave(u, 2, l * 1.7 + k) + 0.03 * wave(u, 5, l + k * 4)); u === u0 ? x.moveTo(X(u), y) : x.lineTo(X(u), y); } x.stroke(); } x.globalAlpha = 1;
  for (let i = 0; i < len * D * 0.12; i++) blot(R(i + 500) * w, R(i + 590) * h, (0.5 + R(i + 680) * 1.4) * h / D, C.base, 0.4);   // here and there the ruts are filled in again
  for (let i = 0; i < len * D * 5; i++) { x.globalAlpha = 0.35 + R(i + 7) * 0.4; x.fillStyle = C.specks[i % 2]; const r = 1 + R(i + 3) * 2.4; x.fillRect(R(i * 1.7) * w, R(i * 2.3 + 40) * h, r, r * 0.8); } x.globalAlpha = 1;
  // between the lanes: a little that grows there, and the dashes
  for (let l = 1; l < lanes; l++) { const y = 0.6 + l * RW; for (let u = u0; u < u1; u += 0.16) { const q = R(u * 9.1 + l * 31); if (q < 0.4) { x.globalAlpha = 0.5; x.fillStyle = C.tuft; x.fillRect(X(u), Z(y + (R(u * 5.3 + l) - 0.5) * 0.3), 2 + q * 6, 2); } }
    x.fillStyle = C.chalk || '#fffaf0'; for (let u = u0; u < u1 - 0.1; u += 2.4) for (let j = 0; j < 14; j++) { x.globalAlpha = 0.42 + R(u * 3 + j + l * 7) * 0.5; x.fillRect(X(u + j * 0.09), Z(y) - 2 + R(u + j) * 1.4, 0.1 * w / len, 3); } } x.globalAlpha = 1;
  if (o.start) { x.fillStyle = '#fffaf0'; x.globalAlpha = 0.75; for (let l = 0; l <= lanes; l++) x.fillRect(X(BAY0), Z(l * RW) + 4, X(BAY1) - X(BAY0), 5); x.globalAlpha = 0.95; x.fillRect(X(TRACK_START) - 4, Z(0.5), 8, Z(D - 1)); x.globalAlpha = 1; }
  // the edge frays out
  x.globalCompositeOperation = 'destination-out'; for (const side of [0, 1]) for (let i = 0; i < w; i += 2) { const u = u0 + i / w * len, e = 0.3 + 0.12 * wave(u, 3, side * 2) + 0.09 * wave(u, 8, side + 1) + 0.12 * R(i + side * 999), y0 = side ? h - Z(e + 0.22) : 0; const q = x.createLinearGradient(0, side ? h - Z(e + 0.22) : Z(e + 0.22), 0, side ? h - Z(e) : Z(e)); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(i, y0, 2, Z(e + 0.22)); } x.globalCompositeOperation = 'source-over';
}
function paintRoad(u0, u1, D, lanes, o, C = place.road, RW = laneNow()) {
  const len = u1 - u0, cv = document.createElement('canvas'), ppu = 24;
  cv.width = Math.min(4096, Math.round(len * ppu)); cv.height = Math.round(D * ppu);
  const x = cv.getContext('2d'), sx = cv.width / len, sy = cv.height / D, X = u => (u - u0) * sx, Z = v => v * sy;
  x.fillStyle = C.base; x.fillRect(0, 0, cv.width, cv.height);
  if (C.dirt) paintDirt(x, cv, X, Z, u0, u1, D, lanes, o, C, RW); else {
  for (let i = 0; i < len * 29; i++) { x.fillStyle = C.specks[Math.random() < .5 ? 0 : 1]; x.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2, 2); }
  if (o.start) {
    x.fillStyle = '#aab3bd'; x.fillRect(0, 0, X(BAY1), cv.height);
    for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < .5 ? '#b5bec7' : '#9fa8b2'; x.fillRect(Math.random() * X(BAY1), Math.random() * cv.height, 2, 2); }
    x.fillStyle = '#f2c230'; for (let l = 0; l <= lanes; l++) x.fillRect(X(BAY0), Z(0.6 + l * RW - 0.6) - 3, X(BAY1) - X(BAY0), 6);
  }
  x.fillStyle = '#ffffff';
  x.fillRect(0, Z(0.25), cv.width, 4); x.fillRect(0, Z(D - 0.25) - 4, cv.width, 4);
  for (let l = 1; l < lanes; l++) for (let u = u0; u < u1 - 0.1; u += 2.4) x.fillRect(X(u), Z(0.6 + l * RW) - 1.5, 1.2 * sx, 3);
  if (o.start) x.fillRect(X(TRACK_START) - 3, Z(0.25), 6, Z(D - 0.5));
  }
  if (o.finish) { const cs = 0.45;
    for (let c = 0; c < 3; c++) for (let r = 0; r * cs < D - 0.5; r++) {
      x.fillStyle = (c + r) % 2 ? '#111' : '#fff';
      x.fillRect(X(TRACK_START + LEN) + c * cs * sx, Z(0.25 + r * cs), cs * sx + 1, cs * sy + 1);
    } }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  return tex;
}
/* The place raced in (race-tracks/), and which stretch of it: from and to are
   shares of its whole map, so round after round goes further up. */
const LIGHT = { ...CIRCUIT, bare: true };   // the same circuit with little beside it: until the files of the chosen place are here, and for slow devices
let place = LIGHT, stretch = [0, 1], road = null, RW = LANE_W;
const laneNow = () => RW;
const laneFor = n => n <= 4 ? LANE_W : LANE_W - (Math.min(10, n) - 4) * 0.08;   // ten lanes leave room for the land beside them
const latOf = lane => (lane + 0.5) * RW - trackD / 2 + 0.6;
function buildTrack(lanes) {
  if (road) { road.dispose(); scene.remove(trackGroup); trackGroup.traverse(o => { o.geometry?.dispose?.(); if (o.material?.map) o.material.map.dispose(); }); }
  RW = laneFor(lanes); const g = new THREE.Group(), D = lanes * RW + 1.2, now = x => typeof x === 'function' ? x(stretch[0]) : x, L = now(place.light), fog = now(place.fog);   // a place may change with how far on its map the race is: a day goes by
  scene.background.set(now(place.sky)); scene.fog.color.set(fog[0]); scene.fog.near = fog[1]; scene.fog.far = fog[2]; airOf(scene, place.world && !place.bare && AIR[place.id] ? { from: 42, thin: 0.24, mist: 0, cloud: AIR[place.id].cloud * 0.95, near: 0.4 } : null);   // cars and names stay as clear as ever
  dome.color.set(L.sky); dome.groundColor.set(L.ground); dome.intensity = L.amb; sun.color.set(L.sun); sun.intensity = L.sunK; sun.position.set(...L.at); shadeSun(); ROAD.set(place.road.base); MARK.set(place.road.dirt ? place.road.rut : '#1f2228'); if (place.road.dirt) MARK.multiplyScalar(0.55); if (place.road.dust) pMat.uniforms.uDust.value.set(place.road.dust);
  road = makeRoad({ len: LEN, lanes, laneW: RW, track: place, from: stretch[0], to: stretch[1], words, lite: innerWidth < 700, tex: (u0, u1, o) => paintRoad(u0, u1, D, lanes, o) });
  scene.add(road.group); g.position.z = 0.6 - D / 2;   // the garages stand where the road is still straight
  // pit garages: back wall, bay dividers, a canopy at the back
  const wallM = new THREE.MeshLambertMaterial({ color: '#e4ebf1' }), blueM = new THREE.MeshLambertMaterial({ color: '#1874B4' }), redM = new THREE.MeshLambertMaterial({ color: '#e8414f' });
  const z0 = -0.6, z1 = D - 0.6, zc = (z0 + z1) / 2, zl = z1 - z0;
  const GL = [], box = (w, h, d, m, px, py, pz) => P(GL, new THREE.BoxGeometry(w, h, d), '#' + m.color.getHexString(), [px, py, pz]);
  box(0.3, 2.2, zl, wallM, BAY0 - 0.15, 1.1, zc);
  box(0.32, 0.35, zl, blueM, BAY0 - 0.15, 1.6, zc);
  box(2.4, 0.12, zl, wallM, BAY0 + 1.05, 2.2, zc);
  box(2.4, 0.06, zl, blueM, BAY0 + 1.05, 2.29, zc);
  for (let l = 0; l <= lanes; l++) {
    const zz = l * RW;
    box(BAY1 - BAY0, 0.8, 0.12, wallM, (BAY0 + BAY1) / 2, 0.4, zz);
    box(0.3, 0.84, 0.16, redM, BAY1, 0.42, zz);
  }
  // race control building on the far side, with the game's name facing the stands
  const cvs = document.createElement('canvas'); cvs.width = 1024; cvs.height = 160;
  const sc = cvs.getContext('2d'); sc.fillStyle = '#0c3e66'; sc.fillRect(0, 0, 1024, 160);
  sc.font = '800 92px "Baloo 2", sans-serif'; sc.textAlign = 'center'; sc.textBaseline = 'middle';
  sc.lineWidth = 10; sc.strokeStyle = '#000'; const signTxt = signText(); sc.strokeText(signTxt, 512, 86); sc.fillStyle = '#f2c230'; sc.fillText(signTxt, 512, 86);
  const st = new THREE.CanvasTexture(cvs); st.colorSpace = THREE.SRGBColorSpace;
  box(10.5, 2.6, 2.0, wallM, -7.6, 1.3, -3.0);
  box(10.8, 0.25, 2.4, blueM, -7.6, 2.72, -3.0);
  for (let i = 0; i < 6; i++) box(1.2, 0.8, 0.05, new THREE.MeshLambertMaterial({ color: '#7fc3ea' }), -12 + i * 1.75, 1.4, -1.98);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.56), new THREE.MeshBasicMaterial({ map: st }));
  sign.position.set(-7.6, 3.7, -2.4); g.add(sign);
  for (const px of [-12.4, -2.8]) box(0.18, 1.0, 0.18, wallM, px, 3.0, -2.45);
  g.add(new THREE.Mesh(merge(GL), MAT));
  // start lights over the start line
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 10), new THREE.MeshLambertMaterial({ color: '#3a4250' })); pole.position.set(0, 1.8, -1.6); g.add(pole);
  box(3.0, 0.8, 0.3, new THREE.MeshLambertMaterial({ color: '#1d2029' }), 0, 3.6, -1.6);
  startLights.length = 0;
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshBasicMaterial({ color: '#3a1010' }));
    m.position.set(-1.1 + i * 0.55, 3.6, -1.44); g.add(m); startLights.push(m);
  }
  scene.add(g); trackGroup = g;
  return D;
}

/* ---------- what a player is doing, drawn once each ---------- */
const bubbles = {};
function bubbleTex(kind) {
  if (bubbles[kind]) return bubbles[kind];
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 122; const x = cv.getContext('2d');
  x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = '#101114'; x.fillStyle = kind === 'hot' ? '#FFC21A' : kind === 'slip' ? '#FFD9D4' : '#ffffff';
  x.beginPath(); x.roundRect(8, 8, 144, 80, 34); x.moveTo(42, 84); x.lineTo(34, 114); x.lineTo(70, 88); x.stroke(); x.fill();
  x.fillStyle = '#101114'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (kind === 'think') for (const i of [0, 1, 2]) { x.beginPath(); x.arc(48 + i * 32, 48, 9, 0, 7); x.fill(); }
  else if (kind === 'hot') { x.fillStyle = '#D92D20'; x.beginPath(); x.moveTo(82, 16); x.bezierCurveTo(84, 36, 110, 42, 106, 64); x.bezierCurveTo(103, 82, 56, 84, 54, 60); x.bezierCurveTo(53, 48, 64, 44, 66, 34); x.bezierCurveTo(74, 40, 74, 46, 74, 46); x.bezierCurveTo(82, 38, 80, 26, 82, 16); x.fill(); }
  else { x.font = '900 64px system-ui, sans-serif'; x.fillText(kind === 'slip' ? '!' : 'zz', 80, 46); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return bubbles[kind] = t;
}
const motion = () => typeof RaceMotion === "undefined" ? null : RaceMotion;   // a top-level const of race-motion.js, which loads first
/* ---------- a car with its driver and real-feeling motion ---------- */
class Car {
  /* look: what the player wears, ride: what they ride instead of their car (My house, shells.js). Only looks: the place on the road, the shadow and the name stay the same */
  constructor(ch, lane, label, me, id, team, look, ride, paint, ghost) {
    this.id = id; this.ghost = !!ghost;
    const G = build(ch, ride ? '' : paint), sp = G.spec, w = sp.w;
    if (G.users >= 0) { G.users++; this.shell = G; }
    this.coat = paint ? paint[0] : ''; this.ch = ch; this.sp = sp; this.name = ch.name; this.lane = lane; this.z = 0.6 + lane * LANE_W + LANE_W / 2 - 0.6;
    this.root = new THREE.Group(); this.yawG = new THREE.Group(); this.body = new THREE.Group();
    this.root.add(this.yawG); this.yawG.add(this.body);
    const sh = new THREE.Mesh(SHADOW_GEO, ghost ? PALE_SHADOW : SHADOW_MAT); sh.position.y = 0.025; this.root.add(sh);
    this.body.add(G.wear(new THREE.Mesh(G.body, MAT), 'body'));
    const dm = new THREE.MeshStandardMaterial({ map: G.decal, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 });
    let [dx, dy, dz, dw, dh] = sp.decal;
    if (!sp.free) {
      const x0 = Math.max(dx - dw / 2, w.rx + w.rr + 0.06), x1 = Math.min(dx + dw / 2, w.fx - w.fr - 0.06);
      dx = (x0 + x1) / 2; dw = x1 - x0; dh = Math.min(dh, dw / 3.6);
    }
    this.stick = [];
    for (const s of [1, -1]) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), dm);
      d.position.set(dx, dy, s * dz);
      if (sp.top) { d.rotation.x = -Math.PI / 2; } else if (s < 0) d.rotation.y = Math.PI;
      this.body.add(d); this.stick.push(d);
    }
    this.wheels = []; this.front = [];
    for (const [wx, r, g] of [[w.fx, w.fr, G.wf], [w.rx, w.rr, G.wr]]) for (const s of [1, -1]) {
      const steer = new THREE.Group(); steer.position.set(wx, r, w.z * s);
      const m = G.wear(new THREE.Mesh(g, MAT), wx > 0 ? 'wf' : 'wr'); steer.add(m); this.yawG.add(steer);
      this.wheels.push({ w: m, r }); if (wx > 0) this.front.push(steer);
    }
    if (G.paddle) { const pw = G.wear(new THREE.Mesh(G.paddle, MAT), 'paddle'); pw.position.set(...sp.paddle.slice(0, 2), 0); this.body.add(pw); this.wheels.push({ w: pw, r: sp.paddle[2] }); }
    this.helm = helm(G.key, sp.cy, (m, part) => G.wear(m, part)); this.body.add(this.helm.all);
    const rider = new THREE.Group(); rider.position.set(0.02, sp.cy - 0.1, 0); this.body.add(rider);
    this.head = new THREE.Group(); this.head.rotation.order = 'YZX'; rider.add(this.head);
    this.head.add(new THREE.Mesh(G.figure, MAT));
    this.flips = [];
    const sh2 = ch.shoulder || [0.16, 0.42, 0.56];
    for (const s of [1, -1]) {
      const f = new THREE.Group(); f.position.set(sh2[0], sh2[1], sh2[2] * s); f.add(new THREE.Mesh(G.arm, MAT));
      f.rotation.order = 'YZX'; f.rotation.y = 0.5 * s; this.head.add(f); this.flips.push(f);
    }
    // v2.136.0: the real character (characters3d.js) takes the seat; the simple
    // figure drawn above is only for when its file can't be fetched.
    this.plain = [this.head]; if (G.extra) { const m = new THREE.Mesh(G.extra, MAT); this.body.add(m); this.plain.push(m); }
    for (const m of this.plain) m.visible = false;
    this.ride = new THREE.Group(); this.ride.rotation.order = 'YZX'; rider.add(this.ride);
    if (ride && VEHICLES[ride]) this.mountUp(ride, paint);
    const plain = () => { if (!this.who && !this.gone) for (const m of this.plain) m.visible = true; }, wait = setTimeout(plain, 6000);
    loadCharacter(ch.key, { detail: 'light', seed: id, calm: CALM, look }).then(c => {
      clearTimeout(wait); if (this.gone) { c.dispose(); return; }
      for (const m of this.plain) m.visible = false;
      if (this.V) { this.who = c; const m = mount(this.V, c); this.spinG = m.spin; this.V.root.add(m.g); this.hop = 1; return; }
      const h = c.info, k = 2.05 / ((h.tall ?? h.head.top) - (h.sitDrop ?? 0.16));
      c.root.scale.setScalar(k); c.root.rotation.y = Math.PI / 2; c.root.position.set(-0.06, -0.42, 0);
      this.who = c; this.ride.add(c.root); c.pose('drive', { instant: true }).hold(this.helm.holds); tuck(c); this.hop = 1;
    }, plain);
    /* with teams the name is on the team's plate; mine has a white rim and the arrow */
    const nt = nameTex(label || ch.name, ch.tag, me, team, typeof isBotSeat === 'function' && isBotSeat(id)), wide = nt.image.width / 640;
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(3.7 * wide, 1.16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: nt, transparent: true, opacity: ghost ? 0.78 : 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    this.nameAt = 5 + 3.7 * (wide - 1) / 2 + (wide > 1 ? 0.25 : 0); this.nameWide = wide; nm.position.set(-this.nameAt, 0.03, 0); nm.renderOrder = 2; this.root.add(nm); this.label3 = nm;
    if (ghost) haunt(this);
    this.reset();
  }
  /* another vehicle in place of the car: the car's own parts are put away, its wheels and smoke replaced */
  mountUp(ride, paint) {
    this.rode = ride;
    const t = painted(this.ch, paint).th, V = this.V = VEHICLES[ride].make({ main: t.main, dark: t.dark, trim: t.trim, small: true }), seat = this.ride.parent;
    for (const m of [...this.body.children]) if (m !== seat) m.visible = false;
    for (const w of this.wheels) if (w.w.parent !== this.body) w.w.parent.visible = false;
    this.sp = { ...this.sp, ex: V.ex || [], chimney: null, springy: false, w: { ...this.sp.w, z: .2 } }; this.wheels = (V.wheels || []).map(w => ({ w, r: V.wr })); this.front = []; this.air = 0; this.plain = [];
    this.body.add(V.root);
  }
  /* what flies lifts off as it sets out; whoever rides looks where they go, and at the player on the start line and once home */
  rideOn(dt, t, go) {
    const V = this.V, up = V.fly ? (Math.abs(this.v) > .25 || this.x > .5 || CALM ? 1 : .3) : 0; this.air += (up - this.air) * Math.min(1, dt * 2.2);
    this.body.position.y += (V.fly || 0) * this.air; V.update({ dt, t: t + this.lane, v: this.v, calm: CALM });
    if (!this.spinG) return;
    this.spinG.rotation.set(0, V.holds ? held(go ? (film || grid).turn(this) : -.6 * (1 - this.fwd)) : go ? (film || grid).turn(this) * .4 : -.6 * (1 - this.fwd), (V.seat.lean || 0) + this.head.rotation.z * .5);
  }
  reset() {
    this.p = 0; this.x = GARAGE_X; this.v = 0; this.a = 0; this.dist = 0; this.spin = 0;
    this.pitch = 0; this.pitchV = 0; this.bob = 0; this.bobV = 0; this.yaw = 0; this.yawV = 0;
    this.tilt = 0; this.tiltV = 0; this.shake = 0; this.shakeV = 0; this.cheer = 0; this.cheerT = 0;
    this.fwd = 0; this.skidT = 0; this.burnT = 0; this.puff = 0; this.lastSkidX = null; this.done = false;
    this.stand();
  }
  /* on the road, or in its box on the start line (grid), where the road is straight */
  stand() {
    if (film) film.stand(this);
    else if (grid || !road) { this.root.position.set(this.x, 0, this.z); this.root.quaternion.identity(); } else { road.stand(this.root, this.x, latOf(this.lane)); this.lieDown(); }
  }
  /* the name lies on the road behind the car, also where the road bends or climbs */
  lieDown(on = road, lat = latOf(this.lane)) { const n = this.label3; if (!n) return; on.stand(n, this.x - this.nameAt, lat, 0.15); qM.copy(this.root.quaternion).invert(); n.position.sub(this.root.position).applyQuaternion(qM); n.quaternion.premultiply(qM); }
  /* smoke from a place on the car: it leaves where the car really is, on a bend or a climb */
  puffAt(x, y, z, vx, vy, vz, size, grow, life, a0, shade) {
    vP.set(x, y, z).applyQuaternion(this.root.quaternion).add(this.root.position); vV.set(vx, vy, vz).applyQuaternion(this.root.quaternion);
    emit(vP.x, vP.y, vP.z, vV.x, vV.y, vV.z, size, grow, life, a0, shade);
  }
  /* where the driver looks: a few metres on along the road, or at the screen (off = 1) */
  sight(cam, off) {
    if (off > 0.99) return cam;
    if (road && !grid) road.at(this.x + 9, latOf(this.lane), 5, vS, true); else vS.set(this.x + 9, 5, this.z);   // chin up, or the camera, high above, sees hats
    if (off < 0.01) return vS;
    vP.copy(cam).sub(this.root.position).setLength(9).add(this.root.position); return vS.lerp(vP, off);
  }
  // v2.131.0: what the player is doing, in a bubble over their car (live.js)
  say(kind) {
    if (kind === (this.said || '')) return;
    this.said = kind;
    if (!this.bubble) { this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); this.bubble.scale.set(2.5, 1.9, 1); this.bubble.position.set(1.1, 3.5, 0); this.bubble.renderOrder = 9; this.root.add(this.bubble); }
    this.bubble.visible = !!kind; this.pop = 1;
    if (kind) { this.bubble.material.map = bubbleTex(kind); this.bubble.material.needsUpdate = true; }
  }
  setProgress(p) {
    p = clamp(p, 0, 1);   // where the car is: race-motion.js
    if (p < this.p - 0.001) { this.feel('wordWrong'); this.shakeV += 6; this.yawV += (Math.random() < .5 ? -1 : 1) * 0.5; }
    if (p < 1) this.home = false;
    this.p = p;
  }
  // the faces come from the one shared list, and only from what the whole room can see
  feel(moment) {
    const n = performance.now(); if (!this.who || (n < (this.feltTill || 0) && moment !== 'finish')) return;
    this.feltTill = n + 1200; this.hop = 1; this.who.react(moment);
  }
  // v2.270.0: lines of wind behind a car that has a lot to catch up
  streak(k) {
    if (!this.lines) {
      if (k < 0.05) return; const L = [];
      [[0.35, 0.5, 3.4], [0.8, -0.35, 4.6], [1.25, 0.2, 3]].forEach(([y, z, l]) => P(L, new THREE.BoxGeometry(l, 0.12, 0.12), '#ffffff', [-1.7 - l / 2, y, z]));
      this.lines = new THREE.Mesh(merge(L), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); this.root.add(this.lines);
    }
    this.lines.visible = k > 0.04; this.lines.material.opacity = k * 0.9; this.lines.scale.x = 0.4 + k * 0.6;
  }
  /* what was made for this car alone goes with it: the name on the road, its stickers and wind, and another vehicle's own
     parts. The body, wheels and figure stay: every car of the same character shares them. A vehicle that shares its parts
     between racers says so with a dispose() of its own. */
  leave() {
    if (this.shell && !--this.shell.users) this.shell.drop(); this.shell = null;
    this.gone = true; this.root.removeFromParent(); if (this.pale) unhaunt(this); if (this.who) { this.who.root.removeFromParent(); this.who.dispose(); }
    const free = m => { if (m.userData && m.userData.model) return; /* shared by all of its kind (models3d.js) */ if (m.geometry) m.geometry.dispose(); for (const q of [].concat(m.material || [])) if (q.type !== 'MeshStandardMaterial') q.dispose(); };
    const n = this.label3; n.material.map.dispose(); free(n); for (const d of this.stick) d.geometry.dispose(); this.stick[0].material.dispose();
    if (this.lines) free(this.lines); if (this.bubble) this.bubble.material.dispose();
    if (this.V) { if (this.V.dispose) this.V.dispose(); else this.V.root.traverse(free); }
  }
  splash(dt) {
    const l = film ? film.marks : road && road.marks; let wet = false; if (l) for (const m of l) if (m.kind === 'ford' && Math.abs(this.x - m.s) < m.half * 0.92) wet = true;
    if (!wet) { this.wetT = 0; return this.wasWet = false; } if (this.V && !this.wheels.length) return true;
    const v = Math.abs(this.v), w = this.sp.w; if (v < 0.4) return true; if (!this.wasWet) { this.wasWet = true; if (!film) SOUND.splash(this); }
    // drops thrown out in a fan beside every wheel, spray that rises behind them and hangs for a moment, and the white wake they leave
    this.wetT = (this.wetT || 0) + dt * Math.min(CALM ? 10 : 110, 16 + v * 11); const k = Math.min(1, v / 7), R = Math.random; while (this.wetT > 1) { this.wetT -= 1; const s = R() < 0.5 ? 1 : -1, front = R() < 0.55, x = (front ? w.fx : w.rx) + (R() - 0.5) * 0.3, z = w.z * s, q = R();
      if (q < 0.2) this.puffAt(x - 0.35, 0.45, z, this.v * 0.25, (1.8 + R()) * k, s * (0.4 + R() * 0.7) * k, 0.7, 2.6, 0.45 + R() * 0.25, 0.62, 4);
      else if (q < 0.4) this.puffAt(x - 0.2, 0.3, z, -0.3, 1, s * 0.5, 0.6, 1.2, 0.35 + R() * 0.3, 0.6, 4);
      else this.puffAt(x, 0.15, z, this.v * (front ? 0.4 : 0.1) + (R() - 0.5) * 1.4, (1.6 + R() * 2.6) * (0.4 + 0.75 * k), s * (0.7 + R() * 2.3) * (0.35 + k), 0.2 + R() * 0.26, 0.05, 0.4 + R() * 0.35, 1, 3); }
    return true;
  }
  update(dt, t) {
    // v2.131.0: where a car is comes from RaceMotion (race-motion.js), the same
    // sum the flat road uses, for this very moment: both races agree, and a
    // slow device skips frames, not metres. The roll out of the garage is only
    // for show and runs out on its own.
    const stage = film || grid, go = stage && stage.car(this, t * 1000), m = go ? { x: 0, v: 0, a: 0, born: t * 1000 } : motion().at(this.id, t * 1000), sec = (t * 1000 - m.born) / 1000 - 0.25 - this.lane * 0.05;
    const garage = go ? go.x : (m.x > 0.02 && sec < 0) || m.born - (this.lined || -1e9) < 4000 ? 0 : (GARAGE_X - TRACK_START) * (sec <= 0 ? 1 : Math.max(0, 1 - sec / 0.9) ** 2);
    const vPrev = this.v, was = this.x;
    this.x = TRACK_START + m.x * LEN + garage;
    this.v = go ? go.v : clamp(m.v * LEN + (garage && sec > 0 ? 5 * (1 - sec / 0.9) : 0), -9, 12);
    const rush = this.rush = go || CALM ? 0 : m.rush || 0;
    if (!go && !this.home && this.p >= 1 && m.x > 0.999) { this.home = true; this.cheerT = 2.6; if (!this.ghost) SOUND.finish(this); this.feel('finish'); }   // over the line, not before
    if (this.pale) pale(this, dt);
    let a = go ? go.a : clamp(m.a * LEN * 0.22, -15, 7.5);
    const braking = this.v * a < 0 && Math.abs(this.v) > 0.4;
    if (!braking) a = Math.max(a, -5.5);
    this.a = a; const vd = this.v + a * 0.2;
    if (Math.abs(this.x - was) > 8) { this.lastSkidX = null; }
    if (this.pop > 0 && this.bubble) { this.pop = Math.max(0, this.pop - dt * 5); const k = 1 + Math.sin(this.pop * Math.PI) * 0.25; this.bubble.scale.set(2.5 * k, 1.9 * k, 1); }
    this.dist += this.v * dt;
    // launch from standstill: wheelspin and tyre smoke
    if (Math.abs(vPrev) < 1.6 && a > 4.5) { if (this.burnT <= 0 && !this.ghost) SOUND.launch(this); if (this.burnT <= 0 && this.sp.springy) this.bobV += 0.9; this.burnT = Math.max(this.burnT, 0.35); }
    // hard braking or snapping into reverse: skid
    if ((braking && Math.abs(a) > 9 && Math.abs(this.v) > 1.2) || (vPrev > 0.6 && this.v <= 0.6 && vd < -0.5)) {
      if (this.skidT <= 0) this.yawV += (Math.random() < .5 ? -1 : 1) * (0.9 + Math.abs(this.v) * 0.12);
      if (this.skidT <= 0 && !this.ghost && !(this.V && !this.wheels.length)) SOUND.skid(this);
      this.skidT = 0.3;
    }
    this.burnT -= dt; this.skidT -= dt;
    const spinExtra = this.burnT > 0 ? 22 * dt : 0;
    this.spin += spinExtra;
    for (const w of this.wheels) w.w.rotation.z = -(this.dist / w.r) - this.spin;
    // springs: pitch from acceleration, yaw from skids, body bob from road
    const kp = 90, cp = 11;
    this.pitchV += ((clamp(a * 0.011, -0.13, 0.11)) - this.pitch) * kp * dt - this.pitchV * cp * dt; this.pitch += this.pitchV * dt;
    const road = Math.sin(this.x * (this.sp.springy ? 1.6 : 2.7)) * (this.sp.springy ? 0.06 : 0.012) * Math.min(Math.abs(this.v) / 5, 1);
    this.bobV += (road - this.bob) * (this.sp.springy ? 70 : 160) * dt - this.bobV * (this.sp.springy ? 5 : 12) * dt; this.bob += this.bobV * dt;
    this.yawV += -this.yaw * 30 * dt - this.yawV * 5 * dt; this.yaw += this.yawV * dt;
    this.tiltV += (this.pitch * 1.6 - this.tilt) * 60 * dt - this.tiltV * 6 * dt; this.tilt += this.tiltV * dt;
    this.shakeV += -this.shake * 90 * dt - this.shakeV * 7 * dt; this.shake += this.shakeV * dt;
    this.body.position.y = this.bob; this.body.rotation.z = this.pitch + rush * (0.06 + Math.sin(t * 38) * 0.03);
    if (!this.V) this.body.position.y += lifted(this.bob, this.body.rotation.z, this.sp.w, this.ch.key);
    this.streak(rush);
    this.yawG.rotation.y = this.yaw;
    for (const f of this.front) f.rotation.y = -this.yaw * 1.4;
    this.turnW = (this.turnW || 0) + (clamp(this.yaw * 3 + (this.v > .4 && !CALM ? Math.sin(t * 1.3 + this.lane) * .07 : 0), -.22, .22) - (this.turnW || 0)) * Math.min(1, dt * 8); this.helm.w.rotation.x = this.turnW;
    // v2.270.0 (the owner, 25 Dec 2026: "probably best they look forward while travelling"): on the road a driver's body,
    // head and eyes go the way the car goes, into the bend and up the hill; on the start line and once over the finish
    // they turn to the screen. A soft turn between the two.
    const to = film || !go && !this.home ? 1 : 0; this.fwd += (to - this.fwd) * (1 - Math.exp(-dt * (to ? 5 : 3.5))); const off = 1 - this.fwd;
    this.head.rotation.y = -0.42 * off + this.shake * 0.1; this.head.rotation.z = this.tilt * 0.6 + Math.sin(t * 2 + this.lane) * 0.015;
    if (this.who) {
      // the road is seen from high up: whoever faces the screen leans back
      // for it, and a face grows a little for a moment when it has something to say
      if (go) this.ride.rotation.set(0, held(stage.turn(this)), thrown(this.ch.key, this.head.rotation.z + .04));
      else this.ride.rotation.set(0, held(this.head.rotation.y - .3 * off), this.head.rotation.z * .6 + .04 + .02 * off);
      this.hop = Math.max(0, (this.hop || 0) - dt * 3); this.ride.position.y = CALM ? 0 : Math.sin(this.hop * Math.PI) * 0.35;
      this.grow = (this.grow || 0) + ((performance.now() < (this.feltTill || 0) + 500 ? 1 : 0) - (this.grow || 0)) * Math.min(1, dt * 9); this.who.bones.head.scale.setScalar(1 + this.grow * .16);
      if (film) film.eyes(this); else this.who.lookAt(this.sight((grid ? gcam : camera).position, off)); this.who.update(dt, t);
    }
    if (this.V) this.rideOn(dt, t, go);
    this.cheerT -= dt; const ch = this.cheerT > 0 ? 1 : 0;
    this.cheer += (ch - this.cheer) * Math.min(1, dt * 6);
    this.flips.forEach((f, i) => { f.rotation.z = -0.4 + this.cheer * (1.8 + Math.sin(t * 14 + i * 2) * 0.35); });
    this.stand();
    if (this.name3) this.name3.visible = !!grid;
    if (this.ghost) return;   // it leaves no smoke, no dust, no marks and no splash
    // effects
    if (this.V && !this.wheels.length) this.lastSkidX = null;   // nothing touches the road: no marks, no tyre smoke
    else if (this.burnT > 0 || this.skidT > 0) {
      const n = this.skidT > 0 ? 2 : 1;
      for (let k = 0; k < n; k++) for (const s of [1, -1]) {
        const back = this.v < 0 ? this.sp.w.fx : this.sp.w.rx, wz = this.sp.w.z;
        this.puffAt(back + (Math.random() - .5) * 0.4, 0.25, wz * s + (Math.random() - .5) * 0.3,
          -this.v * 0.25 + (Math.random() - .5) * 1.2, 0.6 + Math.random() * 0.8, (Math.random() - .5) * 1.4 + s * 0.5,
          0.45, 1.5, 0.8 + Math.random() * 0.5, 0.38, place.road.dust ? 2 : 1);
      }
      const cur = this.x;
      if (!this.wasWet && this.lastSkidX !== null && Math.abs(cur - this.lastSkidX) > 0.05) {
        for (const s of [1, -1]) {
          const w = this.sp.w;
          addMark(this, this.lastSkidX - cur + w.rx, w.rx, w.z * s, this.yaw);
          if (this.skidT > 0) addMark(this, this.lastSkidX - cur + w.fx, w.fx, w.z * s, this.yaw);
        }
      }
      this.lastSkidX = cur;
    } else this.lastSkidX = null;
    // dust behind the wheels where the track is the ground itself; a shade over 1.5 is dust
    // through a ford (race-works.js): water flies from every wheel, a fan to either side, and a car that comes in fast is heard
    const wet = !grid && this.splash(dt);
    const dust = !grid && !wet && (film ? film.dust : place.road.dust); if (dust && !(this.V && !this.wheels.length) && Math.abs(this.v) > 1.2) { this.dustT = (this.dustT || 0) + dt * Math.min(9, 1.5 + Math.abs(this.v) * 0.8); while (this.dustT > 1) { this.dustT -= 1; const w = this.sp.w; this.puffAt(w.rx - 0.2, 0.14, w.z * (Math.random() < 0.5 ? 1 : -1), -this.v * 0.12, 0.25 + Math.random() * 0.35, (Math.random() - 0.5) * 0.7, 0.3, 1.25, 0.9 + Math.random() * 0.4, 0.3, 2); } }
    this.puff += dt * (2.5 + Math.max(0, a) * 1.6 + Math.abs(this.v) * 0.3);
    while (this.puff > 1) {
      this.puff -= 1;
      for (const [ex, ey, ez] of this.sp.ex) this.puffAt(ex, ey + this.bob, ez, -1.2 - Math.max(this.v, 0) * 0.15, 0.25, (Math.random() - .5) * 0.3, 0.32, 0.9, 0.7, a > 3 ? 0.5 : 0.28, 0.35);
      if (this.sp.chimney) { const [cx, cy, cz] = this.sp.chimney; this.puffAt(cx, cy + this.bob, cz, -0.6 - Math.max(this.v, 0) * 0.3, 1.2, (Math.random() - .5) * 0.3, 0.42, 1.2, 1.0, 0.45, 0.6); }
    }
  }
}


/* ---------- sound: follows the game's Sound effects switch and volume; the music is left alone ---------- */
const sfx = { ctx: null, master: null, eng: null, pack: null, last: {}, unlocked: false };
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { sfx.unlocked = true; }, { capture: true, passive: true }));
const sfxOn = () => !(window.TPSfx && window.TPSfx.enabled && !window.TPSfx.enabled());
const sfxVol = () => (window.TPSfx && window.TPSfx.volume ? window.TPSfx.volume() : 0.6);
function audio() {
  if (!sfx.unlocked || !sfxOn() || document.hidden) return null;
  try {
    if (!sfx.ctx) {
      sfx.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = sfx.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6;
      sfx.master = sfx.ctx.createGain(); sfx.veil = sfx.ctx.createBiquadFilter(); sfx.veil.type = 'lowpass'; sfx.veil.frequency.value = 20000; sfx.veil.Q.value = 0.4; sfx.master.connect(sfx.veil); sfx.veil.connect(comp); comp.connect(sfx.ctx.destination);
    }
    if (sfx.ctx.state === 'suspended') sfx.ctx.resume();
    sfx.master.gain.setValueAtTime(sfxVol(), sfx.ctx.currentTime);
  } catch (e) { return null; }
  return sfx.ctx;
}
const NT = { C3: 130.81, E3: 164.81, G4: 392, C5: 523.25, E5: 659.25, C6: 1046.5, E6: 1318.51, G6: 1567.98 };
function tone(freq, start, dur, o = {}) {
  const ac = sfx.ctx, os = ac.createOscillator(), g = ac.createGain();
  os.type = o.type || 'sine'; os.frequency.setValueAtTime(freq, start); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, start + dur);
  g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(o.gain ?? 0.3, start + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  os.connect(g); g.connect(sfx.master); os.start(start); os.stop(start + dur + 0.02);
}
let noiseBuf = null;
function hiss(start, dur, o = {}) {
  const ac = sfx.ctx;
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = o.q || 1.2;
  f.frequency.setValueAtTime(o.freq || 1800, start); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, start + dur);
  g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(o.gain ?? 0.25, start + (o.attack || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f); f.connect(g); g.connect(sfx.master); src.start(start, Math.random() * 1.2); src.stop(start + dur + 0.02);
}
const BOOK = {
  screech: [180, (t, o) => { const v = o.loud ? 0.2 : 0.07; hiss(t, 0.42, { freq: 2900, to: 2100, gain: v, q: 9 }); hiss(t, 0.42, { freq: 1900, to: 1500, gain: v * 0.7, q: 7 }); }],
  launch: [300, (t, o) => hiss(t, 0.8, { freq: 2600, to: 700, gain: o.loud ? 0.18 : 0.06, q: 0.9 })],
  splash: [700, (t, o) => { const v = o.loud ? 0.3 : 0.09; hiss(t, 0.5, { freq: 1500, to: 520, gain: v, q: 0.6, attack: 0.02 }); hiss(t + 0.07, 0.75, { freq: 3800, to: 1700, gain: v * 0.45, q: 0.7, attack: 0.05 }); if (o.loud) for (let i = 0; i < 4; i++) tone(520 + Math.random() * 700, t + 0.22 + i * 0.09, 0.07, { to: 1100 + Math.random() * 600, gain: 0.03 }); }],
  cheer: [600, (t, o) => {
    const v = o.loud ? 0.16 : 0.07;
    for (let i = 0; i < 6; i++) hiss(t + i * 0.07, 1.3 - i * 0.08, { freq: 700 + Math.random() * 900, to: 1100 + Math.random() * 700, gain: v, q: 2.5, attack: 0.18 });
    if (o.loud) [NT.C6, NT.E6, NT.G6].forEach((f, i) => tone(f, t + 0.1 + i * 0.12, 0.3, { gain: 0.05, type: 'triangle' }));
  }]
};
function play(name, o = {}) {
  const ac = audio(); if (!ac) return;
  const e = BOOK[name], now = performance.now(), key = name + (o.key ?? '');
  if (sfx.last[key] && now - sfx.last[key] < e[0]) return;
  sfx.last[key] = now; e[1](ac.currentTime + 0.005, o);
}
function engineVoice(det) {
  const ac = sfx.ctx, o1 = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o1.type = 'sawtooth'; o2.type = 'sawtooth'; o2.detune.value = det; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
  o1.connect(f); o2.connect(f); f.connect(g); g.connect(sfx.master); o1.start(); o2.start();
  return { o1, o2, f, g };
}
function setVoice(v, hz, bright, vol) {
  const t = sfx.ctx.currentTime;
  v.o1.frequency.setTargetAtTime(hz, t, 0.08); v.o2.frequency.setTargetAtTime(hz * 1.5, t, 0.08);
  v.f.frequency.setTargetAtTime(bright, t, 0.08); v.g.gain.setTargetAtTime(vol, t, 0.1);
}
/* Behind a waterfall (race-works.js, fall): the race and the place sound dull while the player's own car is under the water, its roar
   comes near, and all of it opens up again on the other side. Heard by whoever drives there; it says nothing about the game. */
let under = 0, roar = 0;
function falls(me) {
  let u = 0, r = 0; if (me && road) for (const m of road.marks) if (m.kind === 'fall') { u = Math.max(u, bump(me.x, m.s, 2.4, 2.6)); r = Math.max(r, bump(me.x, m.s, 3, 15)); }
  const t = sfx.ctx.currentTime; if (Math.abs(u - under) > 0.01) { under = u; sfx.veil.frequency.setTargetAtTime(20000 * Math.pow(0.034, u), t, 0.07); if (window.TPSfx && TPSfx.dull) TPSfx.dull(u); }
  if (!sfx.fall) { if (!r) return; if (!noiseBuf) hiss(t, .01, { gain: .0002 }); const s = sfx.ctx.createBufferSource(), f = sfx.ctx.createBiquadFilter(), g = sfx.ctx.createGain(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 0.55; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfx.ctx.destination); s.start(); sfx.fall = { f, g }; }
  if (Math.abs(r - roar) > 0.004) { roar = r; sfx.fall.g.gain.setTargetAtTime(r * r * 0.11 * sfxVol(), t, 0.09); sfx.fall.f.frequency.setTargetAtTime(700 + 900 * r * (1 - 0.55 * u), t, 0.09); }
}
function quiet() { if (sfx.ctx && (under || roar)) falls(null); if (sfx.ctx && sfx.wind) windVoice(0); if (sfx.ctx && sfx.eng) { setVoice(sfx.eng, 40, 200, 0); setVoice(sfx.pack, 40, 200, 0); } }
let soundTick = 0;
function engineSounds(dt, cars) {
  soundTick += dt; if (soundTick < 0.05) return; soundTick = 0;
  if (!audio()) { quiet(); return; }
  if (!sfx.eng) { sfx.eng = engineVoice(18); sfx.pack = engineVoice(-12); }
  const me = cars.find(c => c.me);
  let avg = 0, n = 0; for (const c of cars) if (c !== me && !c.ghost) { avg += Math.abs(c.v); n++; }
  avg = n ? avg / n : 0;
  if (me) {
    const sp = Math.abs(me.v), th = Math.max(0, me.a) / 7.5, braking = me.v * me.a < 0;
    const rv = RIDE_VOICE[me.rode] || { hz: 1, vol: 1 };
    setVoice(sfx.eng, (42 + sp * 11 + th * 18) * rv.hz, (260 + sp * 120 + th * 900) * Math.min(1.6, rv.hz), (0.04 + Math.min(1, sp / 9) * 0.06 + th * 0.03 - (braking ? 0.02 : 0)) * rv.vol);
    windVoice(rv.wind ? rv.wind * (.012 + Math.min(1, sp / 9) * .075 + th * .02) : 0, (rv.tone || 600) * (1 + Math.min(1, sp / 9)));
  } else { setVoice(sfx.eng, 40, 200, 0); windVoice(0); }
  falls(me); setVoice(sfx.pack, 38 + avg * 8, 220 + avg * 70, n ? 0.01 + Math.min(1, avg / 9) * 0.025 : 0);
}
/* v2.279.0: what somebody bought sounds like itself: a motorcycle sings higher, a hoverboard hums, and on a
   skateboard or under a hang glider there is only the wind of going fast */
const RIDE_VOICE = { motorbike: { hz: 1.7, vol: 1 }, hoverboard: { hz: 3.2, vol: .45 }, skateboard: { hz: 1, vol: 0, wind: .5, tone: 520 }, glider: { hz: 1, vol: 0, wind: 1, tone: 760 } };
function windVoice(vol, tone) {
  const ac = sfx.ctx;
  if (!sfx.wind) {
    if (!vol) return;
    if (!noiseBuf) hiss(ac.currentTime, .01, { gain: .0002 });
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = .7; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(sfx.master); s.start(); sfx.wind = { f, g };
  }
  const t = ac.currentTime; sfx.wind.f.frequency.setTargetAtTime(tone || 600, t, .15); sfx.wind.g.gain.setTargetAtTime(vol, t, .15);
}
const SOUND = {
  skid(c) { play('screech', { key: c.lane, loud: !!c.me }); },
  launch(c) { play('launch', { key: c.lane, loud: !!c.me }); },
  splash(c) { play('splash', { key: c.lane, loud: !!c.me }); },
  finish(c) { play('cheer', { key: c.lane, loud: !!c.me }); }
};
/* ---------- the game's side: one scene, painted into whichever race shell is showing ---------- */
const CHAR_BY_AVATAR = { dolphin: 'finn', wombat: 'wommy', turtle: 'lumi', cockatoo: 'koki', koala: 'koda', platypus: 'paddy', kookaburra: 'kiki', magpie: 'maggie', kangaroo: 'roo', wallaby: 'wally' };
const charFor = id => CHARS.find(c => c.key === (CHAR_BY_AVATAR[id] || 'finn')) || CHARS[0];
const style = document.createElement('style');
style.textContent = '.racebar.r3d .rb-track{display:none}.racebar:not(.r3d)>.r3d-host{display:none}.r3d-host{position:relative;width:100%;height:200px;border-radius:14px;overflow:hidden;background:#bfe6ff;margin:6px 0 14px}.r3d-host canvas{display:block;width:100%;height:100%}.r3d-strip{position:absolute;left:10px;right:10px;bottom:5px;height:20px;pointer-events:none}.r3d-host .rb-edges>div{top:44%}.r3d-strip[hidden]{display:none}.r3d-strip i{position:absolute;left:0;right:0;top:7px;height:6px;border-radius:3px;background:rgba(16,19,24,.72);border:1.5px solid #fff}.r3d-strip i::after{content:"";position:absolute;right:-2px;top:-7px;width:9px;height:17px;border:1.5px solid #fff;border-radius:2px;background:repeating-conic-gradient(#f4f6f8 0 25%,#20262d 0 50%) 0 0/6px 6px}.r3d-strip img{position:absolute;left:0;top:1px;width:18px;height:18px;border-radius:50%;box-sizing:border-box;border:2px solid #fff;background:#eff0f4}.r3d-strip img.t1{border-color:#1450c8}.r3d-strip img.t2{border-color:#ffc62e}.r3d-strip img.t3{border-color:#1b7f45}.r3d-strip img.t4{border-color:#c7261d}.r3d-strip img.t5{border-color:#6b35b5}.r3d-strip img.t6{border-color:#ff9ccb}.r3d-strip img.me{z-index:2;width:22px;height:22px;top:-1px;left:-2px;border-color:#ffc62e;box-shadow:0 0 0 1.5px #101318}';
document.head.appendChild(style);
const byId = new Map(); // seat id -> Car
const CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
let langBuilt = '', lanesBuilt = 0, laneOf = new Map(), running = false, shellNow = null, sig = '';
let frame = null, framed = false;
const FOOT = 26;   // the line with the faces (.r3d-strip) covers this much of the picture's bottom
const camSpan = { a: 0, b: 0, ready: false }; let camLow = 0;
/* v2.371.0: trees, stands and bridges throw their shadow on the ground (the cars bring their own). Nothing beside the
   road moves, so it is drawn anew only when the picture has gone on a few metres; a device that can't keep up does without. */
const SHADE = { on: false, at: new THREE.Vector3(1e6, 0, 0), dir: new THREE.Vector3() };
try { SHADE.on = localStorage.getItem('tp_raceShade') !== 'no' && (navigator.hardwareConcurrency || 8) > 4 && (navigator.deviceMemory || 8) > 3; } catch (e) {}
if (new URLSearchParams(location.search).get('shade') === '1') SHADE.on = true;
function shadeSun() { if (sun.__away) { sun.__away = false; sun.target.position.set(0, 0, 0); } SHADE.dir.copy(sun.position).normalize(); SHADE.at.set(1e6, 0, 0); sun.castShadow = SHADE.on; if (!SHADE.on) return; const q = sun.shadow, c = q.camera, r = innerWidth < 700 ? 30 : 46; q.mapSize.setScalar(innerWidth < 700 ? 1024 : 1536); q.autoUpdate = false; q.bias = -0.0008; q.normalBias = 0.12; c.left = c.bottom = -r; c.right = c.top = r; c.near = 5; c.far = 150; c.updateProjectionMatrix(); if (!sun.target.parent) scene.add(sun.target); }
function shade(made) { road.point((camSpan.a + camSpan.b) / 2, -4, 0, vS); if (!made && vS.distanceTo(SHADE.at) < 7) return; SHADE.at.copy(vS); sun.target.position.copy(vS); sun.position.copy(vS).addScaledVector(SHADE.dir, 75); sun.shadow.needsUpdate = true; }
function noShade() { SHADE.on = false; window.TPGL.unshade(sun); try { localStorage.setItem('tp_raceShade', 'no'); } catch (e) {} }
function fitCamera(dt = 1) {
  if (!road) return;
  const w = host.clientWidth || 1, h = host.clientHeight || 1; camera.aspect = w / h; camera.updateProjectionMatrix();
  let a = BAY0 - 3.5, b = TRACK_START + LEN + 3;
  const cs = [...byId.values()], thin = w < 700; framed = (thin || LEN > TRACK_LEN) && cs.length > 0;
  if (framed) {
    // v2.151.0: the picture stands still and the cars move through it (rrgRaceFrame, race-bar.js)
    let lo = Infinity, hi = -Infinity, me = -Infinity;
    for (const c of cs) { lo = Math.min(lo, c.x); hi = Math.max(hi, c.x); if (c.me) me = c.x; }
    frame = rrgRaceFrame(frame, me === -Infinity ? hi : me, lo, hi, thin ? { span: 26, tail: 6.4, nose: 3.4, min: BAY0 - 0.6, top: LEN + 5 }
      : { span: 48, tail: 8, nose: 5, min: BAY0 - 3.5, top: LEN + 5 });
    a = frame.a; b = a + frame.span;
  }
  // v2.320.0: whoever is home looks along the race (race-watch.js): closer by, and lower down while going along with somebody
  const watch = window.RaceWatch ? window.RaceWatch.view(shellNow) : null; let quick = 2.5;
  if (watch) {
    framed = true; const full = LEN + 8, span = Math.min(full, watch.id ? (thin ? 15 : 22) : (thin ? 21 : 32)), mid = TRACK_START + watch.x * LEN + (watch.id ? span * 0.12 : 0);
    a = clamp(mid - span / 2, BAY0 - 1, LEN + 5 - span * 0.8); b = a + span; quick = watch.fast ? 14 : 4;
    if (Math.abs(a - camSpan.a) > span * 2.5) camSpan.ready = false;   // far along: a cut, not a rush past everything between
  }
  camLow += ((watch && watch.id ? 1 : 0) - camLow) * (CALM ? 1 : Math.min(1, dt * 3));
  // where a map ends in something worth seeing, the picture opens up towards it at the last
  const k = camSpan.ready ? Math.min(1, dt * quick) : 1; camSpan.ready = true;
  camSpan.a += (a - camSpan.a) * k; camSpan.b += (b - camSpan.b) * k;
  const made = road.show(camSpan.a, camSpan.b, true); if (SHADE.on) shade(made); road.view(camera, camSpan.a, camSpan.b, { el: 0.86 - camLow * 0.3, foot: framed && !(shellNow && shellNow.classList.contains('rw-on')) ? FOOT / h : 0, low: framed ? 0.6 : 1, land: (byId.size > 6 ? 5 : 6) - (framed && thin ? 2 : 0) + (place.grand && stretch[1] > 0.97 ? 3.5 * THREE.MathUtils.smoothstep(camSpan.b, LEN - 12, LEN + 5) : 0) });
}
/* v2.151.0: a narrow screen shows a part of the road, so the whole of it runs
   along the bottom: a line to the flag with everybody's face on it. */
const strip = document.createElement('div'); strip.className = 'r3d-strip'; strip.setAttribute('aria-hidden', 'true'); strip.innerHTML = '<i></i>'; host.appendChild(strip);
const faces = new Map(); let stripAt = 0, rowsNow = [];
function drawStrip(now) {
  const on = framed; if (strip.hidden === on) { strip.hidden = !on; if (!on) rrgEdges(host, [], 1, 0, 1); }
  if (!on || now - stripAt < 90) return; stripAt = now;
  const w = strip.clientWidth - 18; rrgEdges(host, rowsNow, words, (camSpan.a - 1) / LEN, (camSpan.b + 0.5) / LEN, id => { const x = window.Race3D.seen(id); return x !== null && x > 16 && x < host.clientWidth - 16; });
  for (const [id, f] of faces) if (!byId.has(id)) { f.remove(); faces.delete(id); }
  for (const c of byId.values()) {
    let f = faces.get(c.id);
    if (!f) { f = document.createElement('img'); f.alt = ''; strip.appendChild(f); faces.set(c.id, f); }
    const rec = typeof avatarById === 'function' ? avatarById(c.avatarId) || avatarById(DEFAULT_AVATAR_ID) : null;
    const src = rec && (typeof avatarSrc === 'function' ? avatarSrc({ avatarId: rec.id, look: c.look }) : rec.src); if (rec && f.getAttribute('src') !== src) f.setAttribute('src', src);
    const cls = (c.me ? 'me' : '') + (c.ghost ? 'gh' : '') + (c.team ? ' t' + c.team : ''); if (f.className !== cls) f.className = cls;
    const tf = 'translateX(' + (motion().at(c.id, now).x * w).toFixed(1) + 'px)'; if (f._tf !== tf) { f._tf = tf; f.style.transform = tf; }
  }
}
function resize() {
  if (!renderer || grid) return;
  const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  renderer.setDrawingBufferSize(w, h, pixelRatio * (window.TPGL.dots ? window.TPGL.dots() : 1));   // one step: each change of size waits for what is still being drawn
  pMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  fitCamera();
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
function clearCars() { for (const c of byId.values()) c.leave(); byId.clear(); }
// (Re)build the field when the set of racers changes: lanes follow seat order.
/* what they wear and ride, only if it is something this page knows and it belongs to this character */
const rideOf = r => typeof avatarRide === 'function' ? avatarRide(r) : '', paintOn = r => typeof avatarPaint === 'function' ? avatarPaint(r) : '', wears = r => (typeof avatarDress === 'function' ? avatarDress(r) : '') + '/' + rideOf(r);
const real = rows => rows.some(r => r.ghost) ? rows.filter(r => !r.ghost) : rows, whole = rows => fieldSig(rows) + '/' + lanesFor(rows) + (rows.length === real(rows).length ? '' : '~');
const fieldSig = rows => lang() + '#' + rows.map(r => r.id + ':' + (r.avatarId || '') + ':' + r.name + ':' + (r.me ? 1 : 0) + ':' + (r.team || 0) + ':' + wears(r)).join('|');
const sameCar = (c, r, i) => c && c.lang === lang() && c.lane === i && c.label === r.name && c.avatarId === r.avatarId && c.me === !!r.me && c.team === (r.team || 0) && c.wears === wears(r) && c.ghost === !!r.ghost;
function newCar(r, i) {
  const c = new Car(charFor(r.avatarId), i, r.name, !!r.me, r.id, r.team, r.look, rideOf(r), paintOn(r), r.ghost); c.wears = wears(r);
  c.look = r.look; c.team = r.team || 0; c.label = r.name; c.avatarId = r.avatarId; c.me = !!r.me; c.lang = lang(); return c;
}
// v2.270.0: a lane is a racer's own for the round, also when somebody leaves
const slotOf = (r, i) => r.slot === undefined ? i : r.slot, lanesFor = rows => rows.length ? rows[0].lanes || rows.length : 0;
const spare = new Map();   // cars built ahead, in the lobby (warm)
function syncField(rows, total) {
  if (grid) return;   // the cars are on the start line; the race takes them over a moment later
  const n = lanesFor(rows), s = fieldSig(rows) + '/' + n, long = total ? lenFor(total) : LEN;
  if (total) words = total;
  if (long !== LEN) { LEN = long; lanesBuilt = 0; } else if (road && !running && road.words !== words) lanesBuilt = 0;
  if (s === sig && lanesBuilt) return;
  const keep = new Map(byId); sig = s;
  if (n !== lanesBuilt || lang() !== langBuilt) { trackD = buildTrack(n); lanesBuilt = n; langBuilt = lang(); camSpan.ready = false; frame = null; }
  byId.clear();
  rows.forEach((r, i) => {
    let c = keep.get(r.id);
    i = slotOf(r, i);
    if (sameCar(c, r, i)) { keep.delete(r.id); byId.set(r.id, c); return; }
    c = spare.get(r.id); spare.delete(r.id);
    if (!sameCar(c, r, i)) { if (c) c.leave(); c = newCar(r, i); if (running && r.rank !== undefined && !CALM) { c.come = 0.02; c.home = !!r.finished; } }   // v2.652.0: it comes nearer in the middle of the race (rrgCast): it grows in, it doesn't pop up
    scene.add(c.root); byId.set(r.id, c);
  });
  for (const c of keep.values()) c.leave();
  if (rows.length !== real(rows).length) wakeGhost();
}
/* v2.143.0 (the owner, 25 Dec 2026: "start their typing … as soon as
   possible", "fair and square no matter what device"): everything heavy is
   done ahead, piece by piece, while nobody is typing: the cars, the
   characters, the shaders and one drawing of it all. It used to happen when
   the round opened, and the typing box stood still until it was done. The
   page asks ready() when a round opens; if this isn't finished, or the
   device draws too slowly, that player has the flat road, which shows the
   same places at the same moments. ?3d=always keeps 3D on for testing. */
const ALWAYS = /[?&]3d=always/.test(location.search), SLOW_MS = 45;
let warmed = '', warming = false;
/* ---------- v2.179.0: the count on the start line ----------
   The owner, 25 Dec 2026: "during that 3, 2, 1 countdown … it wasn't the 3D
   models being there and the 3D camera direction being shown. … How can we fix
   that?" The racers' own cars, lined up in front of the grandstands (the place
   the winner podium stands in, podium3d-places.js); the camera sweeps along
   the row, past every face, and settles in front of the player's own car; the
   start lights come down over the line. fv-cine.js keeps the words, the
   number and the time: this only draws, on the layer it is given.
     grid({ box, rows, left, lights })   true: it is on. left: ms until GO;
                 lights(): where the lights have their room, so that they never
                 stand on a word or a number
     beat(n)     3, 2, 1: one more lamp, and every engine strains
     launch()    green, and they are off
     lineEnd()   gives the canvas and the cars back to the race
   It is there only when everything was ready before the count and a drawing of
   it is quick on this device; otherwise the count keeps its flat grid. */
let grid = null, gridOk = null, line = null;
const gcam = new THREE.PerspectiveCamera(44, 1, 0.3, 400), LINE_X = 2.75;
async function buildLine() {
  const o = { grid: true, lite: innerWidth < 700, half: 13, front: LINE_X + 0.4, cars: [], sign: '', from: stretch[0], to: stretch[1], paper: () => paintRoad(0, 24, 29.4, 10, {}, place.road, LANE_W) }, id = place.id;
  const at = place.line ? await place.line(o) : await (await import('./podium3d-places.js' + new URL(import.meta.url).search)).PLACES.finish(o);
  if (line) { if (line.place.end) line.place.end(); line.scene.traverse(o => { if (o.isMesh && o.geometry && !line.cars.getObjectById(o.id)) o.geometry.dispose(); const m = o.material; if (m && m.map && o.isMesh && !line.cars.getObjectById(o.id)) m.map.dispose(); }); }
  const s = new THREE.Scene(), l = at.light; s.background = new THREE.Color(l.bg); gcam.far = l.far || 400; s.fog = new THREE.Fog(l.fog[0], ...(l.reach || [46, 130])); airOf(s, at.air);
  s.add(new THREE.HemisphereLight(l.sky, l.ground, l.amb)); const key = new THREE.DirectionalLight(l.key, l.keyK); key.position.set(...(l.from || [5, 11, 13])); s.add(key);
  s.add(at.group);
  const cars = new THREE.Group(); cars.rotation.y = -Math.PI / 2; s.add(cars);   // a car drives along x; here it faces the camera, along z
  const slots = new THREE.Group(); cars.add(slots);
  // the gate over the line: two striped posts, a beam, and the lamps hung from it
  const L = [], Q = new THREE.MeshBasicMaterial({ color: '#ffffff' }), gate = new THREE.Group(), hung = new THREE.Group(); s.add(gate); gate.add(hung);
  for (const k of [1, -1]) for (let i = 0; i < 10; i++) P(L, new THREE.BoxGeometry(0.7, 0.1, 0.7), i % 2 ? '#e8414f' : '#fbfbf7', [k * 14.2, i / 10 + 0.05, 0]);
  const posts = new THREE.Mesh(merge(L), MAT), T = []; gate.add(posts);
  for (const y of [-0.35, 0.35]) P(T, new THREE.BoxGeometry(28.6, 0.13, 0.13), '#39424f', [0, y, -0.4]);
  for (let i = 0; i < 29; i++) P(T, new THREE.BoxGeometry(0.08, 0.86, 0.08), '#39424f', [i - 14, 0, -0.4], [0, 0, i % 2 ? 0.62 : -0.62]);
  const beam = new THREE.Mesh(merge(T), MAT); gate.add(beam);
  const B = []; P(B, new RoundedBoxGeometry(3.7, 1.36, 0.5, 3, 0.2), '#171b25'); P(B, new RoundedBoxGeometry(3.94, 1.6, 0.4, 3, 0.24), '#0a0d14', [0, 0, -0.08]);
  const gl = document.createElement('canvas'); gl.width = gl.height = 64; { const x = gl.getContext('2d'), r = x.createRadialGradient(32, 32, 9, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }
  const glow = new THREE.CanvasTexture(gl);
  hung.add(new THREE.Mesh(merge(B), MAT));
  const lamps = [-1.16, 0, 1.16].map(x => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.46, 28), new THREE.MeshBasicMaterial({ color: '#3a1a1e', fog: false })); m.position.set(x, 0, 0.27); hung.add(m);
    const h = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.42, color: '#ff4a35' })); h.position.set(x, 0, 0.3); h.visible = false; hung.add(h);
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, fog: false })); g.position.set(x - 0.14, 0.16, 0.29); hung.add(g); return { m, h }; });
  line = { id, scene: s, place: at, cars, slots, gate, posts, beam, hung, lamps, n: 0 };
}
/* v2.180.0: a painted box on the road for each car, and its name standing in front of it */
function paintSlots(n) {
  if (line.n === n) return; line.n = n;
  line.slots.clear(); const L = [], w = 2.1;
  for (let i = 0; i < n; i++) { const z = 0.6 + i * LANE_W + LANE_W / 2 - 0.6;
    P(L, new THREE.BoxGeometry(0.13, 0.02, w), '#ffffff', [1.95, 0.012, z]); for (const k of [1, -1]) P(L, new THREE.BoxGeometry(1.5, 0.02, 0.13), '#ffffff', [1.25, 0.012, z + k * w / 2]); }
  line.slots.add(new THREE.Mesh(merge(L), MAT));
}
function moveIn(rows) {
  const n = lanesFor(rows); paintSlots(n); line.cars.position.set(n * LANE_W / 2, 0, 0);
  for (const c of byId.values()) {
    line.cars.add(c.root);
    if (!c.name3) { c.name3 = new THREE.Sprite(new THREE.SpriteMaterial({ map: c.label3.material.map, transparent: true, depthTest: false, fog: false })); c.name3.scale.set(2.3 * c.nameWide, 0.72, 1); c.name3.center.set(0.5, 0.5); c.name3.position.set(2.2, 0.16, 0); c.name3.renderOrder = 8; c.root.add(c.name3); }
  }
  line.cars.add(smoke, skid);
}
function moveOut() { for (const c of byId.values()) { scene.add(c.root); if (c.name3) c.name3.visible = false; } scene.add(smoke, skid); }
/* where the camera ends: the player's own car in front, as many of the others
   as fit, all of it in the strip under the number */
function pose(W, H, rows, q, out) {
  const n = lanesFor(rows), at = Math.max(0, rows.findIndex(r => r.me)), mine = rows[at] ? slotOf(rows[at], at) : 0, lane = i => line.cars.position.x - (0.6 + i * LANE_W + LANE_W / 2 - 0.6);
  const tall = W < H, cap = tall ? 3 : 10, see = Math.min(n, cap), foot = Math.max(34, H * 0.075), strip = Math.max(150, H * 0.31) - foot;
  gcam.fov = tall ? 50 : 40; const vf = Math.tan(THREE.MathUtils.degToRad(gcam.fov) / 2);
  const ppu = Math.min(strip * 0.94 / 3.2, W * 0.9 / (see * LANE_W + 0.5)), d1 = H / (2 * vf * ppu);
  const half = Math.max(0, (n - see) / 2) * LANE_W, x1 = clamp(lane(mine), -half, half);
  const from = lane(n - 1 === mine && n > 1 ? 0 : n - 1), k = ease(q), yaw = (n > 1 ? 0.62 : 1.15) * (1 - k) * (from <= x1 ? 1 : -1) + (tall ? 0.1 : 0.06), el = 0.05 + 0.1 * k;
  const x = from + (x1 - from) * k, d = d1 * (0.62 + 0.38 * k);
  out.position.set(x + Math.sin(yaw) * Math.cos(el) * d, 0.98 + Math.sin(el) * d, Math.cos(yaw) * Math.cos(el) * d + 0.4);
  gcam.aspect = W / H; gcam.setViewOffset(W, H, 0, -(H - foot - strip * 0.52 - H / 2), W, H);
  out.lookAt(x, 0.98, 0.4); out.updateMatrixWorld();
}
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const ray = new THREE.Vector3();
function hangLamps(W, H, r, drop) {
  // the lamps hang over the line exactly where the words leave them room
  const o = gcam.position; ray.set((r.left + r.width / 2) / W * 2 - 1, 1 - (r.top + r.height / 2) / H * 2, 0.5).unproject(gcam).sub(o);
  const t = (LINE_X - o.z) / ray.z, x = o.x + ray.x * t, y = o.y + ray.y * t;
  const upp = 2 * Math.tan(THREE.MathUtils.degToRad(gcam.fov) / 2) * Math.abs(o.z - LINE_X) / H, k = Math.min(r.width * upp / 3.94, r.height * upp / 1.6);
  line.gate.position.set(0, 0, LINE_X); line.hung.scale.setScalar(k); line.hung.position.set(x, y + drop * 9, 0);
  line.beam.position.y = y + drop * 9; line.posts.scale.y = y + 0.8;
}
const lamp = (i, col) => { const l = line.lamps[i]; l.m.material.color.set(col || '#3a1a1e'); l.h.visible = !!col; if (col) l.h.material.color.set(col); };
const lineRatio = (W, H) => Math.min(pixelRatio, Math.sqrt(1.5e6 / (W * H)));
function size(W, H) { window.TPGL.size(renderer, W, H, lineRatio(W, H)); pMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(gcam.fov) / 2)); }
/* made and timed ahead, in the lobby, like the race itself */
async function warmLine(rows, free) {
  if (gridOk === false) return;
  if (!line || line.id !== place.id) { await buildLine(); await rest(); if (!free() || running || grid) return; }
  if (gridOk && line.n === lanesFor(rows)) return;
  moveIn(rows); const W = innerWidth, H = innerHeight, gl = renderer.getContext(), px = new Uint8Array(4), times = [];
  try {
    size(W, H); pose(W, H, rows, 1, gcam); for (const i of [0, 1, 2]) lamp(i, '#ff3b28'); for (const c of byId.values()) if (c.name3) c.name3.visible = true;   // everything the count shows is drawn once here
    await window.TPGL.ready(renderer, line.scene, gcam);
    for (let i = 0; i < 4; i++) { await rest(); if (!free() || running || grid) return; const t = performance.now(); renderer.render(line.scene, gcam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i) times.push(performance.now() - t); }
    times.sort((a, b) => a - b); gridOk = times[1] <= SLOW_MS || ALWAYS;
  } finally { if (!grid) moveOut(); }   // stopped half way: gridOk stays as it was, and the next quiet moment tries again
}
function startGrid(o) {
  if (flown) flown.stop(); const rows = o.rows; if (!renderer || grid || warming || !line || !gridOk || !ready(rows)) return false;
  running = false; quiet(); moveIn(rows); const now = performance.now(), sweep = Math.max(700, Math.min(2900, o.left - 1700));
  const G0 = grid = { box: o.box, t0: CALM ? now - 1e5 : now, sweep, go: 0, last: now, W: 0, H: 0, slow: 0,
    car(c, t) { if (!this.go) return { x: 0.0001, v: 0, a: 0 }; const s = Math.max(0, (t - this.go) / 1000 - c.lane % 3 * 0.02), a = 15; return { x: 0.0001 + a * s * s / 2, v: a * s, a: 7 }; },
    turn(c) { const p = gcam.position, wx = line.cars.position.x - c.z; return clamp(Math.atan2(p.x - wx, p.z - c.x) * -1, -0.75, 0.75) * -1; } };
  for (const c of byId.values()) { c.lined = 1e12; c.say(''); c.feltTill = 0; c.feel('ready'); }
  for (const i of [0, 1, 2]) lamp(i); o.box.appendChild(renderer.domElement);
  const draw = now => {
    if (grid !== G0) return;
    const dt = Math.min(0.05, (now - G0.last) / 1000), W = o.box.clientWidth, H = o.box.clientHeight; G0.last = now;
    if (W && H) {
      if (W !== G0.W || H !== G0.H) { G0.W = W; G0.H = H; pose(W, H, rows, 1, gcam); size(W, H); }
      const e = now - G0.t0; pose(W, H, rows, 1 - Math.pow(1 - clamp(e / sweep, 0, 1), 2.2), gcam); gcam.updateProjectionMatrix();
      const dr = clamp((e - sweep * 0.55) / 480, 0, 1), up = G0.go ? clamp((now - G0.go - 120) / 300, 0, 1) : 0; hangLamps(W, H, o.lights(), CALM ? 0 : Math.pow(1 - dr, 3) + up * up);
      for (const c of byId.values()) c.update(dt, now / 1000);
      line.place.update(now / 1000, { e, joy: G0.go ? 1 : 0.55, won: false, calm: CALM }); updateSmoke(dt); updateMarks(dt);
      if (awake()) renderer.render(line.scene, gcam);
    }
    if (!CALM || !G0.once) requestAnimationFrame(draw); G0.once = true;
  };
  G0.draw = draw; draw(now); return true;
}
function beat(n) {
  if (!grid) return; for (let i = 0; i < 3; i++) lamp(i, i < 4 - n ? '#ff3b28' : '');
  if (CALM) { grid.once = false; grid.draw(performance.now()); return; }
  for (const c of byId.values()) { c.bobV += 0.8; c.pitchV -= 0.5; c.puff += 5; if (n === 1) { c.burnT = 0.75; c.feltTill = 0; c.feel('countdown'); } }
}
function launchGrid() { if (!grid || grid.go) return; grid.go = performance.now(); for (let i = 0; i < 3; i++) lamp(i, '#4be35b'); for (const c of byId.values()) { c.burnT = 0.6; c.feltTill = 0; c.feel('go'); } }
function lineEnd() {
  if (!grid) return; grid = null; moveOut(); gcam.clearViewOffset();
  const now = performance.now(); for (const c of byId.values()) { c.lined = now; c.x = TRACK_START; c.v = 0; c.dist = 0; c.burnT = 0; c.lastSkidX = null; }
  for (let i = 0; i < NP; i++) pLife[i] = 0;
  host.insertBefore(renderer.domElement, host.firstChild); camSpan.ready = false; frame = null; resize();
  if (shellNow && host.offsetParent && !running) { running = true; last = 0; requestAnimationFrame(loop); }
}
/* ---------- v2.290.0: the film of a track (race-fly.js) ----------
   In the lobby and on the set-up page the racers' own cars drive round the
   track that is picked; before a match's first race the whole map is flown
   over. race-fly.js has the world, the shots and the time; the canvas, the
   cars and their smoke are the race's own, lent and given back.
     film({ box, id, rows, trip, left, cut })   a promise: true when it is on
     filmEnd()                                  everything back to the race */
let film = null, fly = null, flown = null;
const stageOf = { renderer, scene, MAT, smoke, skid, pMat, calm: () => CALM, clock: () => clock(), always: () => ALWAYS,
  ratio: () => pixelRatio, cars: () => [...byId.values()].filter(c => !c.ghost), def: id => want2(id), busy: () => warming || running || !!grid,
  paper: (track, u0, u1, D, lanes, lw, o) => paintRoad(u0, u1, D, lanes, o, track.road, lw),
  take(f) { film = f; if (f.dust) pMat.uniforms.uDust.value.set(f.dust); quiet(); for (const c of byId.values()) { f.scene.add(c.root); if (c.ghost) c.root.visible = false; c.say(''); c.lastSkidX = null; } f.scene.add(smoke, skid); for (let i = 0; i < NP; i++) pLife[i] = 0; for (let i = 0; i < NS; i++) sAge[i] = 7, skid.setMatrixAt(i, tmpM.makeScale(0, 0, 0)); skid.instanceMatrix.needsUpdate = true; },
  give() { film = null; if (place.road.dust) pMat.uniforms.uDust.value.set(place.road.dust); for (const c of byId.values()) { scene.add(c.root); c.root.visible = !c.ghost || c.pale.ready; c.x = GARAGE_X; c.v = 0; c.dist = 0; c.burnT = 0; c.skidT = 0; c.lastSkidX = null; c.stand(); } scene.add(smoke, skid); for (let i = 0; i < NP; i++) pLife[i] = 0;
    if (renderer.domElement.parentNode !== host) host.insertBefore(renderer.domElement, host.firstChild); resize(); },
  drive(dt, t) { for (const c of byId.values()) if (c.root.visible) c.update(dt, t); updateSmoke(dt); updateMarks(dt); } };
const want2 = async id => { const d = defs[id]; if (d && !d.then) return d; if (d) return d; const w = wanted; const p = want(id); wanted = w; return p; };
const flying = () => fly || (fly = import('./race-fly.js' + new URL(import.meta.url).search).then(m => flown = m.makeFilm(stageOf)));
const rest = () => new Promise(done => window.requestIdleCallback ? requestIdleCallback(done, { timeout: 500 }) : setTimeout(done, 50));
const ready = rows => !!renderer && Race3D.ok && warmed === fieldSig(real(rows));   // nobody loses the 3D race for a ghost that isn't there yet
let full = '', plain = false;   // full: what was last made ready, with the ghost; plain: this device is too slow for one
const crew = rows => plain ? real(rows) : rows;
const gaveUp = () => document.dispatchEvent(new Event('tp-gave-up'));      // too slow for it: slow.js offers Ultra low
function giveUp() { window.Race3D.ok = false; running = false; quiet(); document.dispatchEvent(new CustomEvent('race3d-off')); }
async function warm(rows, free, total) {
  if (!renderer || warming || !window.Race3D.ok || running || grid) return;
  rows = crew(rows); settle(); if (film && !(ready(rows) && (!total || lenFor(total) === LEN) && (!rows.some(r => r.me) || gridOk === false || (line && line.id === place.id && gridOk && line.n === lanesFor(rows))) && full === whole(rows))) flown.hold();   // the film waits a moment
  if (ready(rows) && full === whole(rows)) { if (total && lenFor(total) !== LEN) { await rest(); if (free() && !running && ready(rows)) syncField(rows, total); }
    if (rows.some(r => r.me) && gridOk !== false && !(line && line.id === place.id && gridOk && line.n === lanesFor(rows))) { warming = true; try { await warmLine(rows, free); } catch (e) { gridOk = false; } finally { warming = false; } if (gridOk) document.dispatchEvent(new CustomEvent('race3d-line')); } return; }
  warming = true;
  try {
    for (let i = 0; i < rows.length; i++) {
      await rest(); if (!free()) return;
      const c = byId.get(rows[i].id), sp = spare.get(rows[i].id), at = slotOf(rows[i], i);
      if (sameCar(c, rows[i], at) || sameCar(sp, rows[i], at)) continue;
      if (sp) sp.leave();
      spare.set(rows[i].id, newCar(rows[i], at));
    }
    await rest(); if (!free() || running) return;
    syncField(rows, total);
    for (const c of spare.values()) c.leave(); spare.clear();
    for (let n = 0; n < 40 && [...byId.values()].some(c => !c.who || (c.ghost && !c.pale.ready)); n++) await new Promise(done => setTimeout(done, 200));
    await rest(); if (!free() || running) return;
    await window.TPGL.ready(renderer, scene, camera);      // shaders and pictures one after the other, not all with the first drawing
    await rest(); if (!free() || running) return;
    const all = []; scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; all.push(o); } });
    const gl = renderer.getContext(), px = new Uint8Array(4), times = [];
    renderer.setPixelRatio(pixelRatio); renderer.setSize(Math.min(1100, innerWidth - 40), 260, false);
    const draw = () => { const t = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    draw(); for (const o of all) o.frustumCulled = true;
    for (let n = 0; n < 3; n++) { await rest(); if (!free() || running) return; times.push(draw()); }
    times.sort((a, b) => a - b);
    if (times[1] > (window.TPGL.held && window.TPGL.held() ? 160 : SLOW_MS) && !ALWAYS) { if (rows.length !== real(rows).length) { plain = true; return; } if (SHADE.on) { noShade(); return; } if (pixelRatio > 1) { pixelRatio = 1; return; } if (place !== LIGHT) { heavy.add(place.id); return; } gaveUp(); giveUp(); return; }
    warmed = fieldSig(real(rows)); full = whole(rows);
    if (rows.some(r => r.me) && gridOk !== false) try { await warmLine(rows, free); } catch (e) { gridOk = false; }
  } catch (e) { giveUp(); } finally { warming = false; if (gridOk && ready(rows) && line && line.n === lanesFor(rows)) document.dispatchEvent(new CustomEvent('race3d-line')); }
}
let last = 0, frames = 0, crawl = 0, fpsT = 0, slow = 0, tallW = 0, tallH = 0;
/* the room's own clock, so that what lives beside the road is the same on every screen; and how the race stands: calm on the last stretch */
const clock = () => ((typeof mpServerNow === 'function' && mpServerNow()) || Date.now()) / 1000 % 3600;
let nowMood = { joy: 0.35, calm: 0 };
function mood() { let me = null, top = 0; for (const c of byId.values()) { if (c.ghost) continue; top = Math.max(top, c.p); if (c.me) me = c; } nowMood.joy = top >= 1 ? 1 : 0.35 + top * 0.3; const near = me && me.p < 1 ? THREE.MathUtils.smoothstep(me.p, 0.8, 0.9) : 0; nowMood.calm += (near - nowMood.calm) * 0.03; return nowMood; }
/* a chip that is behind, or hangs, is given nothing more until it answers (TPGL, app-common.js) */
const awake = () => !window.TPGL.awake || window.TPGL.awake(renderer);
function loop(now) {
  if (!running) return;
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; const t = now / 1000;
  for (const c of byId.values()) { c.update(dt, t); if (c.come) { c.come = Math.min(1, c.come + dt * 3.2); c.root.scale.setScalar(c.come * (2 - c.come)); if (c.come === 1) c.come = 0; } }
  road.tick(CALM ? 1 : clock(), mood()); updateSmoke(dt); updateMarks(dt); fitCamera(dt); drawStrip(now); engineSounds(dt, [...byId.values()]);
  if (awake()) { renderer.render(scene, camera); frames++; } fpsT += dt;
  if (fpsT >= 1) { const fps = frames / fpsT; frames = 0; fpsT = 0; slow = fps < (window.TPGL.eased && window.TPGL.eased() >= 3 ? 24 : 45) ? slow + 1 : 0;   // a steady 30 on purpose is no fault (TPGL)
    crawl = fps < 14 && !document.hidden ? crawl + 1 : 0;   // v2.143.0: nobody types beside a slide show
    if (crawl >= 2 && pixelRatio <= 1 && !plain && !ALWAYS && [...byId.values()].some(c => c.ghost)) { plain = true; slow = crawl = 0; if (shellNow && shellNow._args) rrgRacePaint(...shellNow._args); return; }   // the first to go is the one who isn't there
    if (crawl >= 2 && pixelRatio <= 1 && !ALWAYS) { gaveUp(); giveUp(); return; }
    if (window.TPGL.held && window.TPGL.held()) slow = 0;
    if (slow >= 2 && SHADE.on && !ALWAYS) { noShade(); slow = 0; }
    else if (slow >= 2 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); slow = 0; resize(); } }
  // nothing to draw once the shell is hidden: stop until the next paint
  if (!shellNow || shellNow.hidden || !host.isConnected || !host.offsetParent) { running = false; last = 0; quiet(); }
}
function paint(shell, rows, total) {
  if (!renderer || !shell) return false; if (film && rows) flown.stop();
  if (!rows) { shell.hidden = true; shell.classList.remove('r3d'); return true; }
  shell.hidden = false; shell.classList.add('r3d');
  // only the visible shell holds the canvas
  if (host.parentNode !== shell && (shell.offsetParent || !host.isConnected)) { shell.appendChild(host); shellNow = shell; if (!grid) resize(); }
  if (host.parentNode !== shell) return true;
  // v2.92.0: on a phone the typing box has to stay in reach under a ten-car
  // race, and the race keeps its height when the keyboard shrinks the window.
  if (innerWidth !== tallW) { tallW = innerWidth; tallH = 0; } tallH = Math.max(tallH, innerHeight);
  const share = innerWidth < 700 && shell.id === 'raceBarRound' ? 0.3 : 0.42;
  // v2.652.0: the lines of a big room's teams (race-bar.js, rrgPack) take their height from the picture, so the typing box stays where it is with ten.
  const pack = shell._pack && !shell._pack.hidden ? shell._pack.offsetHeight + 14 : 0;
  const hh = Math.max(140, Math.round(Math.min(Math.max(200, 200 + (pack ? 6 : lanesFor(rows) - 4) * 20), Math.max(200, tallH * share))) - pack);
  if (host.style.height !== hh + 'px') { host.style.height = hh + 'px'; if (!grid) resize(); }
  rows = crew(rows); syncField(rows, total); rowsNow = rows;
  for (const r of rows) { const c = byId.get(r.id); if (c) { c.setProgress(r.finished ? 1 : Math.min(r.p, 0.9999)); c.say(window.TPLive ? window.TPLive.over(r.id) : ''); } }
  // passed, or passed by: the same face for the same moment in every game
  const order = real(rows).slice().sort((a, b) => b.p - a.p).map(r => r.id);
  const far = {}; for (const r of rows) if (r.rank !== undefined) far[r.id] = r.rank;   // v2.652.0: of more than ten, the place among all
  order.forEach((id, i) => { const c = byId.get(id); if (!c) return; i = far[id] ?? i; if (c.rank !== undefined && c.p > 0 && c.p < 1 && c.rank !== i) c.feel(i < c.rank ? 'overtake' : 'overtaken'); c.rank = i; });
  if (!running && !grid) { running = true; requestAnimationFrame(loop); }
  return true;
}
/* all ten cars on a race page, one at a time and each in a moment of its own; whoever is needed sooner is built when asked for. Built in one go as this file came, they held My house, the world and every
   game for one to three seconds on a slow laptop, also where only one car was wanted (2 Jan 2027) */
if (!window.__raceCarsOnly) (async () => { for (const ch of CHARS) { await new Promise(go => setTimeout(go, 60)); if (!running && !grid) build(ch); } })();
/* another place, or another stretch of the same one. It is fetched first; until
   it is here, and while a race is on, the road stays as it is. */
const defs = {}, heavy = new Set(); let wanted = { id: 'circuit', from: 0, to: 1 };
function want(id, from = 0, to = 1) {
  wanted = { id, from, to }; if (defs[id] !== undefined) return defs[id];
  return defs[id] = import('./race-tracks/' + id + '.js' + new URL(import.meta.url).search).then(async m => { if (m.default.world) await (await import('./race-world.js' + new URL(import.meta.url).search)).ready(id); return defs[id] = m.default; }).catch(() => { defs[id] = null; setTimeout(() => { delete defs[id]; }, 8000); });
}
/* too heavy for this device: the circuit instead, with everybody in the same places on it */
function settle() {
  let def = heavy.has(wanted.id) ? LIGHT : defs[wanted.id]; if (wanted.id === 'circuit' && (!def || def.then)) def = LIGHT; if (!def || def.then || running || grid) return;
  if (def === place && wanted.from === stretch[0] && wanted.to === stretch[1]) return;
  place = def; stretch = [wanted.from, wanted.to]; lanesBuilt = 0; sig = ''; warmed = '';
}
/* Ultra low picked while a race is on: the 2D road goes on at once, with everybody where they are; Undo brings this one back the same way */
let laid = false; document.addEventListener('tp-gfx', () => { if (!renderer || twoD() === laid) return; if (laid) { laid = false; window.Race3D.ok = true; } else if (window.Race3D.ok) { laid = true; giveUp(); return; } else return; document.dispatchEvent(new CustomEvent('race3d-off')); });
window.Race3D = { ok: !!renderer, span: () => clamp((camSpan.b - camSpan.a) / LEN, 0.02, 1), want, settle, place: () => [place.id, ...stretch], paint, info: () => ({ draws: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, marks: road && road.marks, len: LEN }), warm, ready, version: '2.139.0', where: id => { const c = byId.get(id); return c ? (c.x - TRACK_START) / LEN : null; }, riding: id => { const c = byId.get(id); return c ? { ride: c.rode || 'car', paint: c.coat || '', seated: !!c.who, y: c.body.position.y, wheels: c.wheels.length } : null; }, seen: id => { const c = byId.get(id); return c ? (new THREE.Vector3(c.x, 0.5, c.z).project(camera).x + 1) / 2 * host.clientWidth : null; } };
/* a racer's own car, parked: for the winner podium (podium3d-places.js), with the race's light models, which are here already;
   near: the full ones, for My house (house3d.js) */
function parked(id, ride, near, paint) {
  if (ride && VEHICLES[ride]) { const t = painted(charFor(id), paint).th, V = VEHICLES[ride].make({ main: t.main, dark: t.dark, trim: t.trim, small: !near }), g = new THREE.Group(), s = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT); V.update({ dt: 0, t: 0, v: 0, calm: true }); s.position.y = .03; if (V.fly && ride !== 'glider') V.root.position.y = V.fly; if (ride === 'glider') V.root.rotation.z = .3; g.add(s, V.root); return g; }
  const G = build(charFor(id), paint), sp = G.spec, w = sp.w, g = new THREE.Group();
  const add = (geo, mat, x, y, z, part) => { const m = new THREE.Mesh(geo, mat); if (part) G.wear(m, part, near); m.position.set(x, y, z); g.add(m); return m; };
  add(SHADOW_GEO, SHADOW_MAT, 0, 0.03, 0); add(G.body, MAT, 0, 0, 0, 'body');
  const W = g.userData.wheels = [];   // for whoever drives it about through the world: the wheel, its radius, and whether it steers
  for (const s of [1, -1]) { W.push({ w: add(G.wf, MAT, w.fx, w.fr, w.z * s, 'wf'), r: w.fr, front: true }, { w: add(G.wr, MAT, w.rx, w.rr, w.z * s, 'wr'), r: w.rr }); }
  if (G.paddle) W.push({ w: add(G.paddle, MAT, sp.paddle[0], sp.paddle[1], 0, 'paddle'), r: sp.paddle[2], own: true });      // own: it hangs on the body, not on the road
  const h = helm(G.key, sp.cy, (m, part) => G.wear(m, part, near)); g.add(h.all); Object.assign(g.userData, { holds: h.holds, helm: h.w, turn: h.turn, cy: sp.cy, ex: sp.ex, chimney: sp.chimney }); return g;
}
window.Race3D.parked = parked; window.Race3D.lifted = lifted; /* the road of a track as a picture, for the podium's place */ window.Race3D.paper = road => paintRoad(0, 24, 29.4, 10, {}, road, LANE_W);
/* a track that this device has drawn, or can: its files are here and it isn't too heavy (the podium stands there only then) */
window.Race3D.drawn = id => !!defs[id] && !defs[id].then && !heavy.has(id); window.Race3D.TAIL = TAIL; window.Race3D.tuck = tuck; window.Race3D.thrown = thrown; window.Race3D.built = (id, ride) => model(ride && VEHICLES[ride] ? ride : charFor(id).key).then(() => true, () => false);   // its model is here (the tools' pictures wait for it)
Object.assign(window.Race3D, { fly: () => flying(), calmed: () => !!warmed && !warming, grid: startGrid, beat, launch: launchGrid, lineEnd, lineReady: () => !!gridOk });
document.dispatchEvent(new CustomEvent('race3d-ready'));
if (typeof window.sdRenderRace === 'function') { try { window.sdRenderRace(); } catch (e) {} }
window.Race3D.shade = () => { SHADE.at.set(1e6, 0, 0); return SHADE.on; };   // for the checks: the shadows drawn anew
