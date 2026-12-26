/* homes3d.js : the ten homes, built in Blender (tools/blender/homes/). One home is three small files in homes3d/: its shapes,
   one picture with the room's own light painted in, and the view through its door. Only the home that shows is fetched. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const BASE = new URL('./homes3d/', import.meta.url).href, version = '?v=1'; // raise this number whenever a file in homes3d/ changes
const SQUEEZED = typeof DecompressionStream === 'function', files = new Map();
function read(buf) {
  const B = new Uint8Array(buf), n = B[2] | B[3] << 8; if (B[0] !== 82 || B[1] !== 49) throw new Error('not a home');
  const head = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n))), geo = {}; let at = 4 + n;
  const two = c => { const o = new Uint16Array(c); for (let i = 0; i < c; i++) o[i] = B[at + i] | B[at + c + i] << 8; at += 2 * c; return o; };
  for (const [name, nv, nf] of head.parts) {
    const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    for (let k = 0; k < 5; k++) { const q = two(nv); let s = 0; for (let i = 0; i < nv; i++) { s = (s + q[i]) & 65535; if (k < 3) pos[i * 3 + k] = (s << 16 >> 16) / 2000; else uv[i * 2 + k - 3] = s / 65535; } }
    const h = two(nf * 3), idx = new Uint16Array(nf * 3); for (let i = 0, top = 0; i < idx.length; i++) { idx[i] = top - h[i]; if (!h[i]) top++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); geo[name] = g;
  }
  return { ...head, geo };
}
const got = (f, as) => fetch(BASE + f + version).then(r => { if (!r.ok) throw new Error('home missing: ' + f); return r[as](); });
const picture = f => new Promise((ok, no) => { const t = new THREE.TextureLoader().load(BASE + f + version, () => ok(t), undefined, no); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; });
function load(id) {
  let p = files.get(id); if (p) return p;
  const shapes = (SQUEEZED ? got(id + '.room.gz', 'arrayBuffer').then(b => new Uint8Array(b, 0, 2)[0] === 82 ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).catch(() => got(id + '.room', 'arrayBuffer')) : got(id + '.room', 'arrayBuffer')).then(read);
  p = Promise.all([shapes, picture(id + '.webp'), picture(id + '-view.webp')]); files.set(id, p); p.catch(() => files.delete(id)); return p;
}
/* a soft dark spot, for devices that throw no real shadows */
let spot = null; const blot = (w, d) => { if (!spot) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), k = x.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, 'rgba(38,24,14,.55)'); k.addColorStop(.6, 'rgba(38,24,14,.28)'); k.addColorStop(1, 'rgba(38,24,14,0)'); x.fillStyle = k; x.fillRect(0, 0, 64, 64); spot = new THREE.CanvasTexture(c); } return new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false })); };
let mist = null; const puff = () => { if (!mist) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), k = x.createRadialGradient(16, 16, 0, 16, 16, 16); k.addColorStop(0, 'rgba(255,255,255,.9)'); k.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = k; x.fillRect(0, 0, 32, 32); mist = new THREE.CanvasTexture(c); } return new THREE.Sprite(new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, opacity: 0 })); };
/* depth (13pages/depth-check.md): the land outside lies in the haze of its own sky, thickest where land and sky meet. One thin sheet before the picture, so it costs nothing */
function haze(sight, w, h, x, y, z) {
  const c = document.createElement('canvas'); c.width = 1; c.height = 64; const q = c.getContext('2d', { willReadFrequently: true }), I = sight.image; q.drawImage(I, 0, 0, I.width, I.height * .3, 0, 0, 1, 1); const [r, gr, b] = q.getImageData(0, 0, 1, 1).data.map(v => Math.round(v + (255 - v) * .35)), at = k => `rgba(${r},${gr},${b},${k})`;
  q.clearRect(0, 0, 1, 64); const k = q.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, at(0)); k.addColorStop(.45, at(.30)); k.addColorStop(.62, at(.27)); k.addColorStop(1, at(.04)); q.fillStyle = k; q.fillRect(0, 0, 1, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.position.set(x, y, z + .03); m.name = 'haze'; return m;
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
  platypus: ['#b9d6d8', '#6b4a2f', '#3b7fa6'], kookaburra: ['#e8d6b4', '#A0522D', '#d2323c'], kangaroo: ['#c9785a', '#7a3218', '#e0483e'], magpie: ['#f1e8da', '#2F353D', '#2F353D'] };
/* the light is in the picture; what stands in the room throws its shadow on floor and plate */
export async function home(avatar, o = {}) {
  const [R, paint, sight] = await load(avatar), g = new THREE.Group(), M = new THREE.MeshBasicMaterial({ map: paint, side: THREE.DoubleSide }), alive = [], flat = -Math.PI / 2, pieces = {};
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
  const [w, h, x, y, z] = R.view, wide = new THREE.PlaneGeometry(w * 3, h * 3, 3, 3), far = new THREE.Mesh(wide, new THREE.MeshBasicMaterial({ map: sight, fog: false })); far.position.set(x, y, z); g.add(far);
  { sight.wrapS = THREE.MirroredRepeatWrapping; g.add(haze(sight, w * 3, h, x, y, z)); const u = wide.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3 - 1, Math.min(1, Math.max(0, u.getY(i) * 3 - 1))); }   // past its edges the land goes on mirrored, and the sky as it is: a show looks in from the side
  return { group: g, floor: R.floor, home: { f: R.floor, w: OWN[avatar][0], d: OWN[avatar][1], r: OWN[avatar][2] }, plate, rug, pieces, live: t => { for (const f of alive) f(t); } };
}
