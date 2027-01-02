/* models3d.js : the cars and the other vehicles, built in Blender (tools/blender/), as small files in vehicles3d/.
   A file holds shapes only: points, faces, how open each point is to the sky, and which ink it takes. The three inks of a
   character's own car (main, dark, trim) are filled in here, so one motorbike suits everybody. Knows nothing about a game. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const BASE = new URL('./vehicles3d/', import.meta.url).href, version = '?v=5'; // raise this number whenever a file in vehicles3d/ changes
const SQUEEZED = typeof DecompressionStream === 'function', files = new Map(), done = new Map();
/* how each stuff takes the light: roughness, how much of a mirror it is, how much of its own colour it keeps */
const STUFF = { paint: [.38, .30, 1], plastic: [.55, .10, 1], rubber: [.9, .03, 1], metal: [.42, .55, .8], glass: [.1, .5, 1], cloth: [1, 0, 1], wood: [.6, .08, 1], light: [.25, .35, 1.12], chrome: [.2, 1, .5] };
function read(buf, name) {
  const V = new DataView(buf), n = V.getUint32(4, true), B = new Uint8Array(buf), head = JSON.parse(new TextDecoder().decode(B.subarray(8, 8 + n))); let at = 8 + n; if (B[0] !== 86 || B[1] !== 51) throw new Error('not a model');
  const two = c => { const o = new Uint16Array(c), a = at, b = at + c; for (let i = 0; i < c; i++) o[i] = B[a + i] | B[b + i] << 8; at += 2 * c; return o; }, parts = {};
  for (const [name, nv, nf] of head.parts) {
    const q = new Int16Array(two(nv * 3).buffer), pos = new Float32Array(nv * 3); for (let k = 0; k < 3; k++) for (let i = 0, s = 0; i < nv; i++) { s = (s + q[k * nv + i]) << 16 >> 16; pos[i * 3 + k] = s / 4000; }
    const ink = B.slice(at, at += nv), sky = new Float32Array(nv); for (let i = 0, s = 0; i < nv; i++) { s = (s + B[at + i]) & 255; sky[i] = s / 63; } at += nv;
    const h = two(nf * 3), idx = nv > 65535 ? new Uint32Array(nf * 3) : new Uint16Array(nf * 3); for (let i = 0, top = 0; i < idx.length; i++) { idx[i] = top - h[i]; if (!h[i]) top++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); parts[name] = { g, ink, sky };
  }
  if (head.spec && head.spec.cy && parts.body) wall(head, parts.body, name);
  if (/^wally/.test(name || '') && parts.body) twigs(parts.body);
  return { ...head, parts, looks: new Map() };
}
/* the cabin's wall: under a car's rim there was a gap above the painted body, and whoever sat inside showed through it, or came out beside the car (the owner, 2 Jan 2027, with a picture). A band in
   the rim's own stuff goes all round from the rim down into the body, outside and inside. It is added to the car's one mesh, so nothing more has to be drawn */
const RIM = [.02, .625, .5], FITS = { wommy: .08 };   // the wall stands under the rim's outer half, so that whoever sits inside has all the space there is; a wombat is as wide as its seat
function wall({ spec }, p, name) {
  const OUT = FITS[(name || '').replace('-lite', '')] || .055;
  const P = p.g.attributes.position, n = P.count, seg = n < 7600 ? 20 : 32, top = spec.cy - .02, foot = spec.cy - .46; let ink = 0, best = 9; for (let i = 0; i < n; i++) { const d = Math.hypot(P.getX(i) - RIM[0], P.getY(i) - spec.cy - .09, Math.abs(P.getZ(i)) - RIM[2]); if (d < best) { best = d; ink = p.ink[i]; } }
  const pos = [], idx = [], sky = []; for (const [k, out] of [[1, 1], [.965, -1]]) for (const [y, light] of [[top, out > 0 ? .55 : .5], [foot, .25]]) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pos.push(RIM[0] + Math.cos(a) * (RIM[1] + OUT) * k, y, Math.sin(a) * (RIM[2] + OUT) * k); sky.push(light); }
  for (const [b, flip] of [[0, false], [2, true]]) for (let i = 0; i < seg; i++) { const a = n + b * (seg + 1) + i, c = a + seg + 1, q = [a, a + 1, c, a + 1, c + 1, c]; idx.push(...(flip ? [q[0], q[2], q[1], q[3], q[5], q[4]] : q)); }
  add(p, pos, idx, sky, ink);
}
/* more points and faces in a model's one mesh, all in one of its own stuffs; idx counts on from the points it has */
function add(p, pos, idx, sky, ink) {
  const P = p.g.attributes.position, n = P.count;
  const all = new Float32Array(n * 3 + pos.length); all.set(P.array); all.set(pos, n * 3); const I = [...p.g.index.array, ...idx], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(all, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); p.g = g;
  const join = (a, more) => { const o = new a.constructor(a.length + more.length); o.set(a); o.set(more, a.length); return o; }; p.ink = join(p.ink, sky.map(() => ink)); p.sky = join(p.sky, sky);
}
/* the wattle on Wally's car: its soft balls stood round the branch with nothing to hold them (seen from behind on the owner's picture, 2 Jan 2027). Each gets its twig from the branch. Where the balls stand: hopper() in tools/blender/cars.py */
function twigs(p) {
  const B = [[-1.30, 1.10], [-1.52, 1.28], [-1.70, 1.60], [-1.60, 1.88]], P = p.g.attributes.position, n = P.count, pos = [], idx = [], sky = []; let ink = 0, best = 9; for (let i = 0; i < n; i++) { const d = Math.hypot(P.getX(i) + 1.30, P.getY(i) - 1.10, P.getZ(i)); if (d < best) { best = d; ink = p.ink[i]; } }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, to = [-1.56 + Math.cos(a) * (.06 + .012 * i), 1.52 + .028 * i, Math.sin(a) * (.10 + .010 * i)]; let from = null, far = 9;
    for (let k = 0; k < 3; k++) for (let t = 0; t <= 1; t += .1) { const x = B[k][0] + (B[k + 1][0] - B[k][0]) * t, y = B[k][1] + (B[k + 1][1] - B[k][1]) * t, d = Math.hypot(x - to[0], y + .07 - to[1]); if (d < far) { far = d; from = [x, y, 0]; } }
    const way = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2]).normalize(), u = new THREE.Vector3(.3, .2, .9).cross(way).normalize(), v = way.clone().cross(u), b = n + pos.length / 3;
    for (const [q, r] of [[from, .020], [to, .012]]) for (let k = 0; k < 4; k++) { const c = Math.cos(k * Math.PI / 2) * r, s = Math.sin(k * Math.PI / 2) * r; pos.push(q[0] + u.x * c + v.x * s, q[1] + u.y * c + v.y * s, q[2] + u.z * c + v.z * s); sky.push(.8); }
    for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; idx.push(b + k, b + l, b + 4 + k, b + l, b + 4 + l, b + 4 + k); } }
  add(p, pos, idx, sky, ink);
}
export function model(name) {
  let p = files.get(name); if (p) return p;
  const get = e => fetch(BASE + name + e + version).then(r => { if (!r.ok) throw new Error('model missing: ' + name); return r.arrayBuffer(); });
  p = (SQUEEZED ? get('.v3d.gz').then(b => { const h = new Uint8Array(b, 0, 2); return h[0] === 86 ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).catch(() => get('.v3d')) : get('.v3d')).then(b => read(b, name)).then(m => { done.set(name, m); return m; });
  files.set(name, p); p.catch(() => { files.delete(name); }); return p;
}
/* one part in somebody's colours; the same colours are made once */
function dressed(m, part, c) {
  const key = part + c.main + c.dark + c.trim; let g = m.looks.get(key); if (g) return g; const P = m.parts[part]; if (!P) return null; const n = P.ink.length, col = new Uint8Array(n * 4), skin = new Uint8Array(n * 4);
  const inks = m.inks.map(([r, s]) => { const k = new THREE.Color(c[r] || r), S = STUFF[s]; return [k.r, k.g, k.b].map(v => Math.pow(Math.min(1, v), 1 / 2)).concat(S); });
  for (let i = 0; i < n; i++) { const [r, gr, b, rough, shine, own] = inks[P.ink[i]], s = P.sky[i]; col.set([r * 255, gr * 255, b * 255, 255], i * 4); skin.set([rough * 255, shine * 255, own * 200, s * 255], i * 4); }
  g = new THREE.BufferGeometry(); for (const a of ['position', 'normal']) g.setAttribute(a, P.g.attributes[a]); g.setIndex(P.g.index); g.boundingSphere = P.g.boundingSphere; g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('skin4', new THREE.BufferAttribute(skin, 4, true)); m.looks.set(key, g); return g;
}
/* paint, chrome, glass and rubber in one material. What shines mirrors a plain sky over a plain ground, worked out here:
   no extra picture, the same in every scene, on every device */
export const COAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
const mirror = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 skin4; varying vec4 vSkin;').replace('#include <color_vertex>', '#include <color_vertex>\nvSkin = skin4; vColor.rgb = vColor.rgb * vColor.rgb * (skin4.z * 1.275) * min(1.06, .56 + .56 * skin4.w);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSkin;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSkin.x;')
    .replace('#include <opaque_fragment>', `{ vec3 vv = normalize(vViewPosition), rr = inverseTransformDirection(reflect(-vv, normal), viewMatrix); float fr = pow(1. - clamp(dot(vv, normal), 0., 1.), 4.), soft = .04 + vSkin.x * .5, up = rr.y;
      vec3 sky = mix(vec3(.93, .97, 1.), vec3(.42, .62, .86), smoothstep(0., .9, up)), low = mix(vec3(.50, .50, .50), vec3(.16, .17, .19), smoothstep(0., -.7, up)), env = mix(low, sky, smoothstep(-soft, soft, up)); env += smoothstep(.80 - soft * .3, .90 + soft * .2, dot(rr, normalize(vec3(.35, .8, .48)))) * (1. - vSkin.x) * .9;
      float m = vSkin.y; outgoingLight = mix(outgoingLight, env * mix(vec3(1.), diffuseColor.rgb, step(.6, m) * .55), clamp(m > .6 ? .82 : m * (.03 + .97 * fr * fr), 0., 1.) * mix(.25, 1., vSkin.w)); }
    #include <opaque_fragment>`);
};
COAT.onBeforeCompile = mirror; COAT.customProgramCacheKey = () => 'coat2';
export const PANE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false }); PANE.onBeforeCompile = mirror; PANE.customProgramCacheKey = () => 'coat2';
COAT.dispose = PANE.dispose = () => {}; // shared by every scene of a page: one that ends must not take it from another that still plays
/* parts drawn by code in the same paint, chrome and rubber: [[geometry, colour, stuff], ...] becomes one mesh */
export function coated(list) {
  const n = list.reduce((a, [g]) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Uint8Array(n * 4), skin = new Uint8Array(n * 4), idx = []; let at = 0;
  for (const [g, c, stuff] of list) { const P = g.attributes.position, k = new THREE.Color(c), S = STUFF[stuff], q = [k.r, k.g, k.b].map(v => Math.sqrt(Math.min(1, v)) * 255); pos.set(P.array, at * 3); nor.set(g.attributes.normal.array, at * 3); for (let i = 0; i < P.count; i++) { col.set([...q, 255], (at + i) * 4); skin.set([S[0] * 255, S[1] * 255, S[2] * 200, 235], (at + i) * 4); } for (const i of g.index.array) idx.push(i + at); at += P.count; g.dispose(); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); o.setAttribute('skin4', new THREE.BufferAttribute(skin, 4, true)); o.setIndex(idx); return new THREE.Mesh(o, COAT);
}
const NONE = new THREE.BufferGeometry(); NONE.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); NONE.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); NONE.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .6, 0), .1);
/* a mesh drawn by code becomes the model from the file: at once if the file is here, else as soon as it is. If it can't be
   had, or takes long, the drawn one shows. size: a wheel's own size beside the file's (the same wheel, larger) */
export function fit(mesh, name, part, c, size = 1) {
  if (c.small) name += '-lite';   // for the race: a third of the faces
  const put = m => { const g = part ? dressed(m, part, c) : NONE; if (!g) return; mesh.geometry = g; mesh.material = part === 'glass' ? PANE : COAT; mesh.scale.set(size, size, 1); mesh.userData.model = name; }, m = done.get(name); if (m) { put(m); return mesh; }
  const plain = mesh.geometry, late = setTimeout(() => { if (mesh.geometry === NONE) mesh.geometry = plain; }, 5000); mesh.geometry = NONE;
  model(name).then(put, () => { mesh.geometry = plain; }).finally(() => clearTimeout(late)); return mesh;
}
