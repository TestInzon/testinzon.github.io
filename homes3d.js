/* homes3d.js : the ten homes, built in Blender (tools/blender/homes/). One home is three small files in homes3d/: its shapes,
   one picture with the room's own light painted in, and what lies round it (yard). Only the home that shows is fetched. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { shaded } from './ownshade.js';
const BASE = new URL('./homes3d/', import.meta.url).href, version = '?v=7'; // raise this number whenever a file in homes3d/ changes
const SQUEEZED = typeof DecompressionStream === 'function', files = new Map();
/* the floor lies whole: where the back wall was moved further back a board was missing, and from above one looked through (seen while arranging, 26 Dec 2026).
   The gap gets the board before it once more. A home painted without a gap (floor_boards in kit.py) is left as it is */
function whole(g) {
  const P = g.attributes.position.array, U = g.attributes.uv.array, I = g.index.array, top = []; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3]; if (Math.min(P[a + 1], P[b + 1], P[c + 1]) > -.004 && Math.max(P[a + 1], P[b + 1], P[c + 1]) < .004 && Math.max(P[a], P[b], P[c]) - Math.min(P[a], P[b], P[c]) > .5) top.push([Math.min(P[a + 2], P[b + 2], P[c + 2]), Math.max(P[a + 2], P[b + 2], P[c + 2])]); }
  top.sort((a, b) => a[0] - b[0]); let end = 9, gap = null; for (const [a, b] of top) { if (a > -2.5 && a < -.9 && a - end > .2 && a - end < .5) { gap = [end, a, b]; break; } if (a > -2.6) end = Math.max(end === 9 ? -9 : end, b); } if (!gap) return;
  const by = (gap[0] + gap[1]) / 2 - (gap[1] + gap[2]) / 2, more = [], at = new Map(), pos = [], uv = [], n = P.length / 3; for (let t = 0; t < I.length; t += 3) { const L = [I[t], I[t + 1], I[t + 2]]; if (L.every(i => P[i * 3 + 2] > gap[1] - .012 && P[i * 3 + 2] < gap[2] + .012 && P[i * 3 + 1] < .004 && P[i * 3 + 1] > -.4)) for (const i of L) { if (!at.has(i)) { at.set(i, n + at.size); pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2] + by); uv.push(U[i * 2], U[i * 2 + 1]); } more.push(at.get(i)); } }
  if (n + at.size > 65535) return; const add = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; }; g.setAttribute('position', new THREE.BufferAttribute(add(P, pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(add(U, uv), 2)); g.setIndex(new THREE.BufferAttribute(add(I, more), 1));
}
function read(buf) {
  const B = new Uint8Array(buf), n = B[2] | B[3] << 8; if (B[0] !== 82 || B[1] !== 49) throw new Error('not a home');
  const head = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n))), geo = {}, unit = head.unit || 2000; let at = 4 + n;
  const two = c => { const o = new Uint16Array(c); for (let i = 0; i < c; i++) o[i] = B[at + i] | B[at + c + i] << 8; at += 2 * c; return o; };
  for (const [name, nv, nf] of head.parts) {
    const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    for (let k = 0; k < 5; k++) { const q = two(nv); let s = 0; for (let i = 0; i < nv; i++) { s = (s + q[i]) & 65535; if (k < 3) pos[i * 3 + k] = (s << 16 >> 16) / unit; else uv[i * 2 + k - 3] = s / 65535; } }
    const h = two(nf * 3), idx = new Uint16Array(nf * 3); for (let i = 0, top = 0; i < idx.length; i++) { idx[i] = top - h[i]; if (!h[i]) top++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); if (name === 'room') whole(g); geo[name] = g;
  }
  return { ...head, geo };
}
const got = (f, as) => fetch(BASE + f + version).then(r => { if (!r.ok) throw new Error('home missing: ' + f); return r[as](); });
const picture = f => new Promise((ok, no) => { const t = new THREE.TextureLoader().load(BASE + f + version, () => ok(t), undefined, no); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; });
const shape = f => (SQUEEZED ? got(f + '.room.gz', 'arrayBuffer').then(b => new Uint8Array(b, 0, 2)[0] === 82 ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).catch(() => got(f + '.room', 'arrayBuffer')) : got(f + '.room', 'arrayBuffer')).then(read);
function load(id) {
  let p = files.get(id); if (p) return p;
  p = Promise.all([shape(id), picture(id + '.webp')]); files.set(id, p); p.catch(() => files.delete(id)); return p;
}
/* a soft dark spot, for devices that throw no real shadows */
let spot = null; const blot = (w, d) => { if (!spot) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), k = x.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, 'rgba(38,24,14,.55)'); k.addColorStop(.6, 'rgba(38,24,14,.28)'); k.addColorStop(1, 'rgba(38,24,14,0)'); x.fillStyle = k; x.fillRect(0, 0, 64, 64); spot = new THREE.CanvasTexture(c); } return new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false })); };
let mist = null; const puff = () => { if (!mist) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), k = x.createRadialGradient(16, 16, 0, 16, 16, 16); k.addColorStop(0, 'rgba(255,255,255,.9)'); k.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = k; x.fillRect(0, 0, 32, 32); mist = new THREE.CanvasTexture(c); } return new THREE.Sprite(new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, opacity: 0 })); };
/* What lies round a home (v2.556.0; the owner, 26 Dec 2026: "On tall screens the garage seems to partly show nothing there see at the bottom?"): the
   ground out to thirty metres (somebody can walk thirteen of them, walk3d.js), all that grows and stands there, and round about one picture of the land and the sky. So whatever the
   shape of a window, and wherever somebody looks, there is no end to it (tools/blender/homes/yards.py). */
const tiles = new Map(), tile = n => { if (!tiles.has(n)) { const p = picture('tile-' + n + '.webp'); tiles.set(n, p); p.catch(() => tiles.delete(n)); p.then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; }); } return tiles.get(n); };
const yards = new Map(), land = id => { let p = yards.get(id); if (!p) { p = Promise.all([shape(id + '-yard'), picture(id + '-yard.webp'), picture(id + '-ground.webp'), picture(id + '-land.webp')]).then(async L => [...L, ...await Promise.all([tile(L[0].tile), tile('grass')])]); yards.set(id, p); p.catch(() => yards.delete(id)); } return p; };
const LOW = -30, HIGH = 60, FAR = 70;      // the picture round about: how far down and up it reaches, in degrees, and how far away it hangs
function dome(t, eye) {
  const P = [], U = [], I = [], n = 72, rows = [-75, LOW, -15, -7, 0, 8, 18, 32, HIGH, 89.9]; t.wrapS = THREE.RepeatWrapping;
  rows.forEach((d, j) => { const b = d * Math.PI / 180, v = Math.min(1, Math.max(0, (d - LOW) / (HIGH - LOW))); for (let i = 0; i <= n; i++) { const a = (i / n - .5) * Math.PI * 2; P.push(Math.sin(a) * Math.cos(b) * FAR, Math.sin(b) * FAR, -Math.cos(a) * Math.cos(b) * FAR); U.push(i / n, v); if (j && i) { const q = j * (n + 1) + i, k = q - n - 1; I.push(k - 1, q - 1, k, k, q - 1, q); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, fog: false, side: THREE.DoubleSide, depthWrite: false })); m.position.set(...eye); m.renderOrder = -9; m.name = 'land'; m.frustumCulled = false; return m;
}
/* where a spot of the ground is on its picture: the near part is painted finer than what lies far out (pack in yards.py) */
const spotted = Y => { const R = Y.reach, [a, b] = Y.fine || [R, 1], [mx, mz] = Y.mid; return (x, z) => { x -= mx; z -= mz; const d = Math.max(1e-6, Math.hypot(x, z)), k = (d < a ? d / a * b : b + (d - a) / (R - a) * (1 - b)) / d * .5; return [x * k + .5, .5 - z * k]; }; };
function soil(g, Y, light, bare, lawn) {
  const P = g.attributes.position, spot = spotted(Y), n = P.count, one = new Float32Array(n * 2), two = new Float32Array(n * 2), c = new Float32Array(n * 4).fill(1), green = new Float32Array(n), a = g.attributes.uv;
  for (let i = 0; i < n; i++) { const x = P.getX(i), z = P.getZ(i); one[i * 2] = x / Y.size; one[i * 2 + 1] = -z / Y.size; [two[i * 2], two[i * 2 + 1]] = spot(x, z); c[i * 4 + 3] = a.getX(i); green[i] = a.getY(i); }
  g.setAttribute('uv', new THREE.BufferAttribute(one, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(two, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); light.channel = 1; g.setAttribute('green', new THREE.BufferAttribute(green, 1));
  const M = new THREE.MeshBasicMaterial({ map: bare, lightMap: light, lightMapIntensity: Math.PI / .2140, vertexColors: true, transparent: true, side: THREE.DoubleSide }), m = new THREE.Mesh(g, M); m.renderOrder = -5; m.name = 'ground';      // both grains are an even grey, so the colour is the light picture's own
  M.onBeforeCompile = s => { s.uniforms.lawn = { value: lawn }; s.uniforms.turf = { value: Y.size / 1.5 }; s.vertexShader = 'attribute float green; varying float vGreen;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGreen = green;'); s.fragmentShader = 'uniform sampler2D lawn; uniform float turf; varying float vGreen;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= mix(texture2D(map, vMapUv), texture2D(lawn, vMapUv * turf), smoothstep(.25, .75, vGreen));'); };
  shaded(M); return m;
}
/* grass that stands up, in the ground's own colour just there; a breath of wind goes through it */
function grass(Y, light, few) {
  const L = few ? Y.blades.filter((x, i) => i % 2) : Y.blades; if (!L.length) return null; const [tall, wide] = Y.blade, P = [], C = [], K = 6;
  for (let i = 0; i < K; i++) { const a = i / K * 6.283 + .4, x = Math.cos(a), z = Math.sin(a), r = .05 + .03 * (i % 3), h = tall * (.72 + .28 * ((i * 7) % 4) / 3), b = r + tall * .34; for (const [u, v, s, k] of [[r, 0, -1, .74], [r, 0, 1, .74], [b, h, 0, 1.26]]) { P.push(x * u - z * s * wide * .5, v, z * u + x * s * wide * .5); C.push(k, k, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const now = { value: 0 }, M = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); M.onBeforeCompile = s => { s.uniforms.uNow = now; s.vertexShader = 'uniform float uNow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 at = instanceMatrix[3].xyz; transformed.xz += position.y * (vec2(.16, .07) * sin(uNow * 1.3 + at.x * .55 + at.z * .4) + .05 * sin(uNow * 3.1 + at.x * 3.));'); }; shaded(M, true);
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(light.image, 0, 0, 256, 256); const px = q.getImageData(0, 0, 256, 256).data, spot = spotted(Y), m = new THREE.InstancedMesh(g, M, L.length), t = new THREE.Object3D(), col = new THREE.Color();
  L.forEach(([x, y, z, k], i) => { t.position.set(x, y - .012, z); t.rotation.y = i * 2.4; t.scale.set(1, k, 1); t.updateMatrix(); m.setMatrixAt(i, t.matrix); const [su, sv] = spot(x, z), u = Math.min(255, Math.max(0, su * 256 | 0)), v = Math.min(255, Math.max(0, (1 - sv) * 256 | 0)), o = (v * 256 + u) * 4; m.setColorAt(i, col.setRGB(px[o] / 255, px[o + 1] / 255, px[o + 2] / 255, THREE.SRGBColorSpace).multiplyScalar(.94 + .2 * ((i * 37) % 10) / 10)); });
  m.frustumCulled = false; m.name = 'grass'; m.wind = s => { now.value = s; }; return m;
}
/* A show films from out in the garden: whatever stands there higher than a knee, straight before the house (posts, pots, a sign), steps aside for it,
   or it would stand before the character. Worked out once, when the first show asks: which triangles hang together, and which of those pieces it is. */
const aside = near => { let order = null, back = 0; return yes => {
  if (!order) { const p = near.geometry.attributes.position, I = near.geometry.index, N = I ? I.count : p.count, at = new Map(), up = [], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, own = new Int32Array(N);
    for (let t = 0; t < N; t++) { const v = I ? I.getX(t) : t, k = (Math.round(p.getX(v) * 500 + 5e4) * 131072 + Math.round(p.getY(v) * 500 + 5e4)) * 131072 + Math.round(p.getZ(v) * 500 + 5e4); let n = at.get(k); if (n === undefined) { n = up.length; up.push(n); at.set(k, n); } own[t] = n; if (t % 3) up[root(n)] = root(own[t - t % 3]); }
    const box = new Map(); for (let t = 0; t < N; t++) { const v = I ? I.getX(t) : t, r = root(own[t]), b = box.get(r) || box.set(r, [9, -9, 9, 9]).get(r); b[0] = Math.min(b[0], p.getY(v)); b[1] = Math.max(b[1], p.getY(v)); b[2] = Math.min(b[2], p.getZ(v)); b[3] = Math.min(b[3], Math.abs(p.getX(v))); }
    const stay = [], go = []; for (let t = 0; t < N; t += 3) { const b = box.get(root(own[t])), L = b[2] > 2.4 && b[3] < 4.6 && b[1] > .22 ? go : stay; for (let j = 0; j < 3; j++) L.push(I ? I.getX(t + j) : t + j); }
    order = stay.concat(go); back = stay.length; const G = new THREE.BufferGeometry(); for (const a in near.geometry.attributes) G.setAttribute(a, near.geometry.attributes[a]); G.setIndex(order); near.geometry = G; }
  near.geometry.setDrawRange(0, yes ? Infinity : back); }; };
/* a way down that is no floor: Koda's ladder from the deck to the forest [x from, x to, z from, z to, height at its top, at its foot] */
const RAMP = { koala: [-.42, .42, 3.7, 5.45, .0, -2.36] };
export async function yard(avatar, o = {}) {
  const [Y, paint, light, round, bare, lawn] = await land(avatar), g = new THREE.Group(), near = new THREE.Mesh(Y.geo.yard, shaded(new THREE.MeshBasicMaterial({ map: paint, side: THREE.DoubleSide }), false, true)), G = Y.geo.ground.clone(), ground = soil(G, Y, light, bare, lawn), blades = grass(Y, light, o.lite); near.name = 'yard'; ground.name = 'ground'; g.name = 'outside';
  g.add(dome(round, Y.eye), ground, near); if (blades) g.add(blades); return { group: g, ground, blades, front: aside(near), sky: Y.sky, ramp: RAMP[avatar], wet: /^(dolphin|turtle|platypus)$/.test(avatar), live: blades ? blades.wind : () => {} };
}
/* one thing in each home is alive: a clock that nobody hears, a ball that can't stop, tea that steams */
const LIFE = {
  spin: (m, k, t) => { m.rotation.y = t * k; }, turn: (m, k, t) => { m.rotation.z = t * k; },
  sway: (m, k, t, q) => { m.rotation.z = Math.sin(t * (q.pace || 2)) * k; if (q.z) m.rotation.x = Math.sin(t * q.pace * .73 + 1) * k * .6; },
  ring: (m, k, t) => { const u = t % 7, on = u < 1.4 ? Math.sin(Math.PI * u / 1.4) : 0; m.rotation.z = Math.sin(t * 55) * .09 * on; m.position.y = m.userData.y + Math.abs(Math.sin(t * 27)) * .018 * on; },
  giggle: (m, k, t) => { const u = t % 6, on = u < 1.8 ? Math.sin(Math.PI * u / 1.8) : 0; m.rotation.z = Math.sin(t * 13) * .10 * on; m.position.y = m.userData.y + Math.abs(Math.sin(t * 13)) * .035 * on; },
  hop: (m, k, t) => { const u = t / 1.15 % 1; m.position.y = m.userData.y + k * 4 * u * (1 - u); m.rotation.z = -t * 1.7; }
};
/* each home's own colours, for the paper and the dark of a show (house-show3d.js): walls, doorway, the one that is only theirs */
const OWN = { dolphin: ['#8cc4e8', '#dfe9f2', '#2f7fc2'], wombat: ['#c08a5c', '#7a4d2e', '#6b8f3e'], turtle: ['#e3b679', '#a4683a', '#3fae9c'], cockatoo: ['#fff4dc', '#2D92CE', '#f2b81f'], koala: ['#c69566', '#7f5636', '#6f9f63'],
  platypus: ['#b9d6d8', '#6b4a2f', '#3b7fa6'], kookaburra: ['#e8d6b4', '#A0522D', '#d2323c'], kangaroo: ['#c9785a', '#7a3218', '#e0483e'], magpie: ['#f1e8da', '#2F353D', '#2F353D'], wallaby: ['#a9c79a', '#6b9a60', '#e9ae1c'] };
/* white bars, golden blossom and a sunny garden outshine a red face: Wally's glasshouse goes a little darker than the others for a show (tests/house-light.mjs) */
const SHOW = { wallaby: .85 };
/* the light is in the picture; what stands in the room throws its shadow on floor and plate */
export async function home(avatar, o = {}) {
  const [[R, paint], out] = await Promise.all([load(avatar), yard(avatar, o)]), g = new THREE.Group(), M = shaded(new THREE.MeshBasicMaterial({ map: paint, side: THREE.DoubleSide })), alive = [out.live], flat = -Math.PI / 2, pieces = {};
  /* a loose piece can be left out (o.without: ['stool']) or shown and hidden later (pieces.stool.visible): the room is painted without it, so its own soft shade goes with it */
  const loose = (id, m) => { const p = pieces[id] = new THREE.Group(); p.name = 'x-' + id; p.visible = !(o.without || []).includes(id); const P = m.geometry.attributes.position, low = []; for (let i = 0; i < P.count; i++) if (P.getY(i) < .12) low.push([P.getX(i), P.getZ(i)]); low.sort((a, b) => a[0] - b[0]);
    for (let i = 0, k = 0; i < low.length; i = k) { for (k = i + 1; k < low.length && low[k][0] - low[k - 1][0] < .4; k++); const c = low.slice(i, k), x0 = c[0][0], x1 = c[c.length - 1][0], z0 = Math.min(...c.map(q => q[1])), z1 = Math.max(...c.map(q => q[1])), d = blot(Math.max(.2, x1 - x0) * 1.7, Math.max(.2, z1 - z0) * 1.7); d.position.set((x0 + x1) / 2 - .04, .029, (z0 + z1) / 2 + .03); p.add(d); }
    p.add(m); g.add(p); };
  for (const [name, , , at] of R.parts) { const m = new THREE.Mesh(R.geo[name], M); m.name = name; if (at) { m.position.set(...at); m.userData.y = at[1]; } const q = R.move[name], k = q && Object.keys(q)[0]; if (LIFE[k]) alive.push(t => LIFE[k](m, q[k], t, q)); if (name.startsWith('x-')) loose(name.slice(2), m); else { if (name.startsWith('m-')) m.visible = +name.slice(2) <= (o.badges ?? 5); g.add(m); }   // on the shelf: a badge for each achievement, five at most
    }
  const plate = new THREE.Group(), rug = g.getObjectByName('rug'); plate.add(g.getObjectByName('plate')); g.add(plate); rug.position.set(-1.55, 0, .85);
  if (o.lite) { const a = blot(2.9, 1.9), b = blot(1.25, .85); a.position.y = .112; b.position.set(.05, .03, .08); plate.add(a); rug.add(b); }
  else { const dark = new THREE.ShadowMaterial({ color: '#24160c', opacity: .36, transparent: true, depthWrite: false }), a = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 6.2).rotateX(flat), dark), b = new THREE.Mesh(new THREE.CircleGeometry(1.94, 48).rotateX(flat), dark); a.position.set(0, .027, 1.0); b.position.y = .112; a.receiveShadow = b.receiveShadow = true; g.add(a); plate.add(b); }
  (R.steam || []).forEach(([x, y, z], j) => { for (let i = 0; i < 4; i++) { const p = puff(); g.add(p); alive.push(t => { const u = (t * .32 + i / 4 + j * .13) % 1; p.position.set(x + Math.sin(u * 5 + i + j) * .035 * (1 + u), y + u * .42, z); p.scale.setScalar(.07 + .16 * u); p.material.opacity = .42 * Math.sin(Math.PI * u); }); } });
  g.add(out.group);
  return { group: g, floor: R.floor, home: { f: R.floor, w: OWN[avatar][0], d: OWN[avatar][1], r: OWN[avatar][2], show: SHOW[avatar] || 1 }, plate, rug, pieces, out, wide: !!R.wide, live: t => { for (const f of alive) f(t); } };
}
