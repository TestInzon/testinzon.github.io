/* podium3d-kit.js: small drawing helpers for the winner podium and the
   places behind it. Many shapes are baked into one coloured mesh, so a whole
   place costs a handful of draw calls. Everything that moves is a function of
   the time it is given: every screen shows the same moment. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
export { THREE };
export const TAU = Math.PI * 2, HP = Math.PI / 2;
export const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
export const back = k => { k = clamp(k, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* paper that flies between the camera and somebody grows small before it covers the face or the hands. Give it the camera and where
   people stand ({ x, y, z, h: height }); it answers a size from 0 to 1 for a place in the air. Behind people, paper keeps its size. */
export function clearOf(cam, people) {
  const I = cam.matrixWorldInverse.elements, look = (x, y, z) => { const d = -(I[2] * x + I[6] * y + I[10] * z + I[14]); return { d, x: (I[0] * x + I[4] * y + I[8] * z + I[12]) / d, y: (I[1] * x + I[5] * y + I[9] * z + I[13]) / d }; };
  const L = people.map(p => ({ ...look(p.x, p.y + p.h * 0.6, p.z), h: p.h })).filter(p => p.d > 0.2);
  return v => { const q = look(v.x, v.y, v.z); if (q.d < 0.3) return 0; let k = 1; for (const p of L) if (q.d < p.d + p.h * 0.1) k = Math.min(k, clamp((Math.hypot((q.x - p.x) * p.d / (p.h * 0.52), (q.y - p.y) * p.d / (p.h * 0.6)) - 1 - 0.1 / q.d) / 0.3, 0, 1)); return k; };
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
export function P(L, geo, col, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(M4.compose(V1.set(...pos), Q.setFromEuler(E.set(...rot)), V2.set(...scl)));
  L.push({ g, col });
}
export function put(L, from, pos = [0, 0, 0], rot = [0, 0, 0], s = 1) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(s, s, s));
  for (const p of from) { p.g.applyMatrix4(m); L.push(p); }
}
export function merge(L) {
  let n = 0; for (const p of L) n += p.g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color(), v = new THREE.Vector3();
  let o = 0;
  for (const p of L) {
    const a = p.g.attributes.position, fn = typeof p.col === 'function';
    pos.set(a.array, o * 3); nor.set(p.g.attributes.normal.array, o * 3);
    if (!fn) c.set(p.col);
    for (let i = 0; i < a.count; i++) { if (fn) { if (!p.col.face) c.set(p.col(v.fromBufferAttribute(a, i))); else if (i % 3 === 0) c.set(p.col(v.set((a.getX(i) + a.getX(i + 1) + a.getX(i + 2)) / 3, (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3, (a.getZ(i) + a.getZ(i + 1) + a.getZ(i + 2)) / 3))); } col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
    o += a.count; p.g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere(); return g;
}
/* stripes round a tent or a balloon: whole faces take one colour, so the edges stay sharp */
export const stripes = (n, a, b, x = 0, z = 0) => Object.assign(v => Math.floor((Math.atan2(v.z - z, v.x - x) / TAU + 0.5) * n) % 2 ? a : b, { face: true });
export const box = (L, w, h, d, c, p, r) => P(L, new THREE.BoxGeometry(w, h, d), c, p, r);
export const cyl = (L, a, b, h, c, p, r, n = 16) => P(L, new THREE.CylinderGeometry(a, b, h, n), c, p, r);
export const ball = (L, r, c, p, s, w = 14, h = 10) => P(L, new THREE.SphereGeometry(r, w, h), c, p, [0, 0, 0], s);
export const cone = (L, r, h, c, p, rot, n = 14, s) => P(L, new THREE.ConeGeometry(r, h, n), c, p, rot, s);
export function rod(L, a, b, r, c, n = 8) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), len = d.length(), g = new THREE.CylinderGeometry(r, r, len, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); P(L, g, c);
}
export function slab(w, h, d, r = 0.12) { // a box with rounded upright edges and a small bevel
  const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r;
  s.absarc(x, y, r, 0, HP); s.absarc(-x, y, r, HP, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, TAU);
  const b = Math.min(0.06, h / 4), g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 6 });
  g.deleteAttribute('uv'); g.translate(0, 0, b); g.rotateX(-HP); return g;
}
export const paint = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
export const glow = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
export function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function soft(col, mid = 0.35) { return tex(128, 128, (x, w) => { const q = x.createRadialGradient(64, 64, 2, 64, 64, 63); q.addColorStop(0, col); q.addColorStop(mid, col); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, w, w); }); }
export function sky(stops, draw, turn = 0) {
  const t = tex(1024, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h * 0.56); stops.forEach(([k, col]) => q.addColorStop(k, col)); c.fillStyle = q; c.fillRect(0, 0, w, h); if (draw) draw(c, w, h); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.rotation.y = turn; m.renderOrder = -10; return m;
}
/* a beam of light: bright at the lamp, gone at the floor */
export function beam(r0, r1, h, col, a) {
  const g = new THREE.CylinderGeometry(r0, r1, h, 28, 1, true); g.translate(0, -h / 2, 0);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, a: { value: a }, h: { value: h } },
    vertexShader: 'varying float y; varying vec3 n, v; void main(){ y = position.y; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; uniform float a, h; varying float y; varying vec3 n, v; void main(){ float k = pow(max(0.0, 1.0 + y / h), 1.3) * pow(abs(dot(n, v)), 1.6); gl_FragColor = vec4(c, k * a); }' }));
}
/* flags and bunting that ripple: one instanced sheet. list: [x, y, z, turn, width, height, colour] */
export function flags(list, tri) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 1); g.translate(0.5, -0.5, 0);
  if (tri) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, (p.getX(i) - 0.5) * (1 + p.getY(i)), p.getY(i), 0); }
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } },
    vertexShader: 'uniform float t; varying vec3 c; varying float s; void main(){ vec3 p = position; float ph = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2]; float w = ' + (tri ? '-p.y * 0.35 * sin(t * 2.6 + ph)' : 'p.x * 0.3 * sin(p.x * 7.0 - t * 6.0 + ph)') + '; p.z += w; s = 0.92 + w * 0.9; c = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }',
    fragmentShader: 'varying vec3 c; varying float s; void main(){ gl_FragColor = vec4(c * s, 1.0); #include <colorspace_fragment>\n }'.replace('#include', '\n#include') });
  const im = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((f, i) => { o.position.set(f[0], f[1], f[2]); o.rotation.set(0, f[3], 0); o.scale.set(f[4], f[5], 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(f[6])); });
  im.frustumCulled = false; im.tick = t => { m.uniforms.t.value = t; }; return im;
}
/* the townsfolk in the stands: fox, rabbit, badger, mouse, frog and hedgehog,
   simple and small, hopping with their arms up. spots: [x, y, z, turn] */
const SHIRTS = ['#e8414f', '#2f8fe0', '#f2b41f', '#3fae6a', '#9a5fd0', '#ff8a3c', '#f4f1e8', '#ef7fb0'];
function folk(kind, shirt, haze) {
  const L = [], f = [{ c: '#e07b35', b: '#fff1e0' }, { c: '#cfc6bd', b: '#ffffff' }, { c: '#5b5f6b', b: '#ffffff' }, { c: '#a89a92', b: '#f3dcd2' }, { c: '#7cc25a', b: '#eaf3c0' }, { c: '#8a6443', b: '#f1d9b8' }][kind];
  P(L, new THREE.CylinderGeometry(0.2, 0.34, 0.8, 10), shirt, [0, 0.4, 0]);
  ball(L, 0.36, f.c, [0, 1.05, 0], [1, 0.95, 0.95], 12, 9);
  if (kind !== 4) ball(L, 0.17, f.b, [0, 0.95, 0.27], [1, 0.75, 0.9], 8, 6);
  for (const k of [1, -1]) {
    ball(L, 0.05, '#3a3440', [0.13 * k, kind === 4 ? 1.36 : 1.12, 0.32 - (kind === 4 ? 0.02 : 0)], [1, 1.25, 0.6], 7, 5);
    if (kind === 0) cone(L, 0.13, 0.3, f.c, [0.2 * k, 1.42, 0], [0, 0, -0.2 * k], 7);
    if (kind === 1) ball(L, 0.1, f.c, [0.13 * k, 1.6, 0], [0.8, 3, 0.5], 7, 6);
    if (kind === 2) { ball(L, 0.1, f.c, [0.25 * k, 1.33, 0], undefined, 7, 5); ball(L, 0.09, '#2a2c35', [0.15 * k, 1.12, 0.26], [0.7, 2, 0.6], 7, 5); }
    if (kind === 3) ball(L, 0.19, f.c, [0.3 * k, 1.36, 0], [1, 1, 0.4], 9, 6);
    if (kind === 4) ball(L, 0.13, f.c, [0.15 * k, 1.36, 0.16], undefined, 8, 6);
    if (kind === 5) ball(L, 0.09, f.b, [0.24 * k, 1.32, 0.1], undefined, 6, 5);
    rod(L, [0.24 * k, 0.68, 0], [0.5 * k, 1.28, 0.08], 0.075, shirt, 6); ball(L, 0.1, f.c, [0.52 * k, 1.34, 0.08], undefined, 7, 5);
  }
  if (kind === 5) for (let i = 0; i < 9; i++) cone(L, 0.09, 0.3, '#5a3d28', [Math.cos(i * 0.7 - 2.8) * 0.3, 1.2 + (i % 3) * 0.12, -0.2], [-1, 0, Math.cos(i * 0.7) * 0.6], 5);
  if (kind === 2) ball(L, 0.12, f.b, [0, 1.3, 0.2], [0.6, 1.6, 0.7], 7, 5);
  /* they stand back from the podium: softer colours, so the eye stays on the players */
  if (haze) for (const p of L) p.col = new THREE.Color(p.col).lerp(new THREE.Color(haze[0]), haze[1]);
  return merge(L);
}
export function crowd(spots, haze) {
  const g = new THREE.Group(), o = new THREE.Object3D(), sets = [];
  for (let k = 0; k < 6; k++) for (let s = 0; s < 2; s++) {
    const mine = spots.map((p, i) => [p, i]).filter(([, i]) => i % 12 === k * 2 + s); if (!mine.length) continue;
    const im = new THREE.InstancedMesh(folk(k, SHIRTS[(k * 2 + s * 3) % 8], haze), paint(), mine.length); im.frustumCulled = false; g.add(im); sets.push([im, mine]);
  }
  g.tick = (t, joy) => { for (const [im, mine] of sets) { mine.forEach(([p, i], n) => {
    const r = rnd(i), a = Math.abs(Math.sin(t * (4.2 + r * 1.6) + r * 9)); o.position.set(p[0], p[1] + a * (0.05 + 0.3 * joy * (0.5 + r)), p[2]);
    o.rotation.set(0, p[3] + Math.sin(t * 2 + r * 20) * 0.15, Math.sin(t * (3 + r) + r * 30) * (0.05 + 0.09 * joy)); const z = 0.86 + r * 0.3; o.scale.set(z, z * (1 - 0.06 * joy * (1 - a)), z); o.updateMatrix(); im.setMatrixAt(n, o.matrix); }); im.instanceMatrix.needsUpdate = true; } };
  return g;
}
