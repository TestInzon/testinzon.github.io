/* furnish3d.js : what somebody bought for the garage (My house, the owner, 25 Dec 2026: "purchase items for the house").
   The things built in Blender (tools/blender/furnish/), their light painted in like the homes' own (homes3d.js), as small
   files in furnish/, fetched only when somebody has one or looks at one.
     const F = furnish(scene, room, { id: 'koala', calm })
     await F.set([['cloud'], ['beanbag', -268, -25, 45]], 'beanbag')     what stands there; the second: this one is new, it drops in. A name alone stands at the
                       usual place of its kind, or, where that is taken, at the nearest free one; with numbers (shells.js, parseRoom) it stands where somebody put it,
                       if it fits there (room-map.js): whatever an account says, nothing stands in a wall, in the way or in another thing
     F.here['cloud']   F.of('rug')    one thing, or the first of a kind
     F.update(dt, t)   F.tap(ray)   F.sits    the name of what was touched, or ''; where the character can sit down
     F.hit(ray)   { name, far } of what lies there, untouched   F.poke(name)   touch it
     F.floor(x, z)     how high the ground is there, in the room: 0 on the bare floor, the top of a rug where one lies. Measured from the rug's
                       own shape, so a new one has it by itself. house3d.js sets every foot on it (settle); tests/feet.mjs looks
   What a thing costs and who owns it: shells.js. Knows nothing about either. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { shaded } from './ownshade.js';
import { making, shape, OFF } from './room-map.js';
const BASE = new URL('./furnish/', import.meta.url).href, version = '?v=5';      // raise this number whenever a file in furnish/ changes
const SQUEEZED = typeof DecompressionStream === 'function', files = new Map(), HP = Math.PI / 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/* where each place is, in metres: x right, y up, z towards us; q: turned; s: size. A home of its own shape says where instead */
const SPOTS = { rug: { at: [-1.58, .004, .9], q: .2, s: .82 }, seat: { at: [-2.68, 0, -.25], q: .75, s: .8 }, corner: { at: [-2.36, 0, -1.74], q: .26, s: .72 }, wall: { at: [-3.4, 2.1, -.72], q: HP, s: .9 },
  table: { at: [-3.0, 0, 1.2], q: .5, s: .86 }, lamp: { at: [-2.56, 3.22, .3], q: .3, s: .5 }, door: { at: [.3, 2.98, -2.28], q: 0, s: 1, wide: 3.9 } };
const HOMES = {      // only what differs. Measured, not only looked at: tests/furnish-fit.mjs counts where a thing cuts into a home, or into another thing
  wombat: { wall: { at: [-3.33, 2.1, -.72], q: HP, s: .9 }, seat: { at: [-2.8, 0, -.45], q: .7, s: .8 }, corner: { at: [-2.16, 0, -1.7], q: .2, s: .72 } }, kangaroo: { seat: { at: [-2.58, 0, -.02], q: .75, s: .8 }, corner: { at: [-2.1, 0, -1.14], q: .2, s: .66 } },
  turtle: { wall: { at: [-3.37, 2.1, -.72], q: HP, s: .9 }, seat: { at: [-2.62, 0, -.38], q: .75, s: .8 } }, platypus: { seat: { at: [-2.28, 0, .04], q: .75, s: .7 }, corner: { at: [-2.3, 0, -1.62], q: .26, s: .72 } },
  wallaby: { wall: { at: [-3.4, 1.78, -1.94], q: HP, s: .9 }, seat: { at: [-2.36, 0, .02], q: .75, s: .8 }, corner: { at: [-2.04, 0, -1.64], q: .26, s: .72 } },      // his windows are where others have a bare wall
  ...Object.fromEntries(['magpie', 'cockatoo', 'kookaburra'].map(k => [k, { seat: { at: [-2.62, 0, -.25], q: .75, s: .8 } }])),      // a rail runs along the foot of their walls
  koala: { wall: { at: [-2.36, 2.02, -2.42], q: 0, s: .62 } }
};
/* the place each thing belongs to; w: how wide what hangs over the door was made; tap: what it does when touched */
export const THINGS = { wave: { at: 'rug' }, cloud: { at: 'rug', size: .83 }, beanbag: { at: 'seat', sit: { y: .62, z: .02, k: 1.5 }, tap: 'squash' }, bath: { at: 'seat', sit: { y: .80, z: .05, k: 1.4 }, tap: 'squash' }, alarm: { at: 'corner', tap: 'ring' }, lighthouse: { at: 'corner', tap: 'beam' },
  biscuit: { at: 'wall' }, rainbow: { at: 'wall' }, australia: { at: 'wall' }, singer: { at: 'wall', tap: 'sing' }, fruit: { at: 'table' }, books: { at: 'table' }, goldfish: { at: 'table', tap: 'swim' }, finder: { at: 'table' },
  /* what stood in the homes themselves until 26 Dec 2026, as large as it was there */
  oars: { at: 'wall', size: 1.1 }, lifering: { at: 'wall', size: 1.1 }, clocks: { at: 'wall', size: 1.1, tap: 'ring' }, jars: { at: 'wall', size: 1.1 }, signs: { at: 'wall', size: 1.1 }, mask: { at: 'wall', size: 1.1, tap: 'laugh' }, goldkey: { at: 'wall', size: 1.1 }, bikehelmet: { at: 'wall', size: 1.1 }, porthole: { at: 'wall', size: 1.1 },
  flippers: { at: 'wall', size: 1.1 }, hardhats: { at: 'wall', size: 1.1 }, gloves: { at: 'wall', size: 1.1 }, belt: { at: 'wall', size: 1.1 }, ringbell: { at: 'wall', size: 1.1, tap: 'ring' }, tins: { at: 'table', size: 1.1 }, gumleaves: { at: 'table', size: 1.1 }, popcorn: { at: 'table', size: 1.1 }, nest: { at: 'table', size: 1.16 }, cake: { at: 'table' },
  mushrooms: { at: 'table', size: 1.16 }, cones: { at: 'table', size: 1.16 }, weights: { at: 'table', size: 1.16 }, cap: { at: 'corner', size: 1.3 }, tanks: { at: 'corner', size: 1.3 }, divinghelmet: { at: 'corner', size: 1.3 }, plant: { at: 'corner', size: 1.38 }, oldclock: { at: 'corner', size: 1.3 }, barrow: { at: 'corner', size: 1.3 },
  /* and from Wally's glasshouse, 27 Dec 2026 */ hedge: { at: 'corner', size: 1.2 }, pogo: { at: 'wall', size: 1.1 }, wattle: { at: 'table' }, wateringcan: { at: 'table', size: 1.16 }, flowerpots: { at: 'table', size: 1.1 }, basket: { at: 'lamp', size: 1.6 },
  salonstool: { at: 'seat', size: 1.2, sit: { y: .69, z: 0, k: 1.5 }, tap: 'squash' }, cornerstool: { at: 'seat', size: 1.2, sit: { y: .55, z: 0, k: 1.5 }, tap: 'squash' }, armchair: { at: 'seat', size: 1.5, sit: { y: .60, z: .17, k: 1.4 }, tap: 'squash' }, mirrorball: { at: 'lamp', size: 1.6, tap: 'fly' },
  /* one from each place of the world, given for its quest and never sold: the name of the place stands on the plate. turn: the part that goes round, and round what */
  keepvillage: { at: 'table', size: 1.1, keep: 1, tap: 'ring', turn: ['bell', .995, 0, -.1, 'swing'] }, keepharvest: { at: 'table', size: 1.1, keep: 1, turn: ['sails', -.179, 0, .984] }, keepcircuit: { at: 'table', size: 1.1, keep: 1, turn: ['wheel', .296, 0, .955] },
  keepbeach: { at: 'table', size: 1.1, keep: 1 }, keepoutback: { at: 'table', size: 1.1, keep: 1 }, keepcamp: { at: 'table', size: 1.1, keep: 1 }, keepbridge: { at: 'table', size: 1.1, keep: 1 }, keepcity: { at: 'table', size: 1.1, keep: 1 }, keepstudy: { at: 'table', size: 1.1, keep: 1 },
  keeptrain: { at: 'table', size: 1.1, keep: 1 }, keeplodge: { at: 'table', size: 1.1, keep: 1 }, keepblossom: { at: 'table', size: 1.1, keep: 1 }, keeplibrary: { at: 'table', size: 1.1, keep: 1 }, keeplake: { at: 'table', size: 1.1, keep: 1 }, keepmountain: { at: 'table', size: 1.1, keep: 1 },
  star: { at: 'lamp' }, doves: { at: 'lamp', tap: 'fly' }, lights: { at: 'door', w: 2.6 }, flags: { at: 'door', w: 2.9 } };
export const PLACES = Object.keys(SPOTS), KIND = { rug: 'rug', seat: 'floor', corner: 'floor', table: 'floor', wall: 'wall', lamp: 'lamp', door: 'garland' };      // how each kind is moved: room-map.js
function read(buf) {
  const B = new Uint8Array(buf); if (B[0] !== 84 || B[1] !== 49) throw new Error('not a thing'); const n = B[2] | B[3] << 8, head = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n))); let at = 4 + n;
  const two = c => { const o = new Uint16Array(c); for (let i = 0; i < c; i++) o[i] = B[at + i] | B[at + c + i] << 8; at += 2 * c; return o; };
  return { box: head.box, parts: head.parts.map(([name, nv, nf, pivot]) => {
    const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2); for (let k = 0; k < 5; k++) { const d = two(nv); for (let i = 0, s = 0; i < nv; i++) { s = (s + d[i]) & 65535; if (k < 3) pos[i * 3 + k] = (s << 16 >> 16) / 1000; else uv[i * 2 + k - 3] = s / 65535; } }
    const h = two(nf * 3), idx = new Uint16Array(nf * 3); for (let i = 0, top = 0; i < idx.length; i++) { idx[i] = top - h[i]; if (!h[i]) top++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return { name, g, pivot };
  }) };
}
/* one thing's shape and its picture, once */
export function thing(name) {
  if (!THINGS[name]) return Promise.reject(new Error('no such thing')); let p = files.get(name); if (p) return p;
  const get = e => fetch(BASE + name + e + version).then(r => { if (!r.ok) throw new Error('thing missing: ' + name); return r.arrayBuffer(); }), shape = SQUEEZED ? get('.thing.gz').then(b => { const h = new Uint8Array(b, 0, 2); return h[0] === 84 ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).catch(() => get('.thing')) : get('.thing');
  p = Promise.all([shape.then(read), new THREE.TextureLoader().loadAsync(BASE + name + '.webp' + version)]).then(([m, map]) => { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; m.map = map; return m; }); files.set(name, p); p.catch(() => files.delete(name)); return p;
}
let shade = null;   // the soft shade under what stands on the floor
const shadeTex = () => { if (shade) return shade; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(40,24,12,.55)'); g.addColorStop(.55, 'rgba(40,24,12,.36)'); g.addColorStop(1, 'rgba(40,24,12,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return shade = new THREE.CanvasTexture(c); };
/* the line round a piece in the hand (arrange3d.js). It stands here because it is made ready with the other drawings soon after the garage is open: built at the first
   piece picked up, it held the page (v2.1165.0) */
export const outline = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, uniforms: { c: { value: new THREE.Color('#ffffff') }, w: { value: .02 } }, vertexShader: 'attribute vec3 beside; uniform float w; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position + beside * w, 1.); }', fragmentShader: 'uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.); }' });
/* depth: a soft dark spot where something touches the ground, or hangs before a wall */
export const spotOf = (w, d, k = 1) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-HP), new THREE.MeshBasicMaterial({ map: shadeTex(), transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); return q; };
/* the plate of a keepsake: the place it is from, in the player's language, written on when it is there and again when the language changes */
function plate(name) {
  const C = globalThis.TPShellsCore, p = C && C.KEEPS[C.keepOf(name)]; if (!p) return null; const c = document.createElement('canvas'), W = c.width = 1024, H = c.height = 76, tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const write = () => { const x = c.getContext('2d'), s = p[(document.documentElement.lang || '').startsWith('ko') ? 1 : 0]; let z = 58; x.clearRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#22304a'; do { x.font = '600 ' + z + "px Lexend, 'Noto Sans KR', sans-serif"; } while (x.measureText(s).width > W - 60 && --z > 20); x.fillText(s, W / 2, H / 2 + 3); tex.needsUpdate = true; };
  write(); if (document.fonts) document.fonts.load("600 58px Lexend").then(write, () => {});
  const a = .70, e = new THREE.Mesh(new THREE.CylinderGeometry(.3505, .3505, .038, 24, 1, true, -a, a * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); e.position.y = .731; e.userData.write = write; e.userData.words = tex; return e;
}
function bowl() { // the goldfish's glass: seen through, so it isn't in the painted part
  const g = new THREE.Group(), P = [new THREE.Vector2(0, .012), ...new THREE.SplineCurve([[.13, .012], [.19, .032], [.24, .09], [.268, .17], [.27, .23], [.25, .30], [.205, .36], [.176, .39], [.183, .41]].map(p => new THREE.Vector2(...p))).getPoints(40)], G = new THREE.LatheGeometry(P, 56), glass = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: '#d5f1fb', transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide }));
  const top = new THREE.Mesh(new THREE.CircleGeometry(.252, 56).rotateX(-HP), new THREE.MeshBasicMaterial({ color: '#9fdcf2', transparent: true, opacity: .42, depthWrite: false })), rim = new THREE.Mesh(new THREE.TorusGeometry(.183, .009, 10, 56).rotateX(HP), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }));
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(.035, .16), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, depthWrite: false })); shine.position.set(-.15, .23, .205); shine.rotation.set(-.12, -.62, .18); top.position.y = .29; rim.position.y = .41; glass.renderOrder = 3; top.renderOrder = 2; shine.renderOrder = 4; g.add(glass, top, rim, shine); g.position.y = .68; return g;
}
const thread = long => new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, long), new THREE.MeshBasicMaterial({ color: '#7a5636' }));
/* the light of the lighthouse goes round: two soft fans and a glow, thinner than air, so nothing stands in their way */
function beam() {
  const g = new THREE.Group(), n = 20, P = [], C = [], I = []; for (const [x, r, a] of [[.13, .05, .5], [.55, .13, .2], [1.05, .24, 0]]) for (let i = 0; i <= n; i++) { const q = i / n * Math.PI * 2; P.push(x, Math.sin(q) * r * .8, Math.cos(q) * r); C.push(1, .84, .5, a); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); G.setIndex(I);
  const m = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); for (const q of [0, Math.PI]) { const e = new THREE.Mesh(G.clone(), m()); e.rotation.y = q; e.renderOrder = 5; g.add(e); }
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), w = x.createRadialGradient(32, 32, 2, 32, 32, 32); w.addColorStop(0, 'rgba(255,214,130,.75)'); w.addColorStop(.4, 'rgba(255,196,96,.28)'); w.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = w; x.fillRect(0, 0, 64, 64); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.95); s.renderOrder = 6; g.add(s); g.position.y = 1.575; return g;
}
/* how high a rug is, every two centimetres: its own faces laid out on a grid, the highest one counts */
function heights(m) {
  const [a, b] = m.box, k = 50, w = Math.ceil((b[0] - a[0]) * k) + 1, d = Math.ceil((b[2] - a[2]) * k) + 1, H = new Float32Array(w * d);
  for (const { g } of m.parts) { const P = g.attributes.position, I = g.index; for (let i = 0; i < I.count; i += 3) { const [A, B, C] = [0, 1, 2].map(j => { const v = I.getX(i + j); return [(P.getX(v) - a[0]) * k, P.getY(v), (P.getZ(v) - a[2]) * k]; }), D = (B[0] - A[0]) * (C[2] - A[2]) - (C[0] - A[0]) * (B[2] - A[2]); if (Math.abs(D) < 1e-6) continue;
    for (let z = Math.max(0, Math.ceil(Math.min(A[2], B[2], C[2]))); z <= Math.min(d - 1, Math.max(A[2], B[2], C[2])); z++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))); x <= Math.min(w - 1, Math.max(A[0], B[0], C[0])); x++) { const u = ((x - A[0]) * (C[2] - A[2]) - (C[0] - A[0]) * (z - A[2])) / D, v = ((B[0] - A[0]) * (z - A[2]) - (x - A[0]) * (B[2] - A[2])) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) continue; const y = A[1] + u * (B[1] - A[1]) + v * (C[1] - A[1]), q = z * w + x; if (y > H[q]) H[q] = y; } } }
  return (x, z) => { x = (x - a[0]) * k; z = (z - a[2]) * k; const i = Math.floor(x), j = Math.floor(z); if (i < 0 || j < 0 || i >= w - 1 || j >= d - 1) return 0; const u = x - i, v = z - j, q = j * w + i; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + w] * (1 - u) + H[q + w + 1] * u) * v; };
}
export function furnish(scene, room, o = {}) {
  const root = new THREE.Group(), here = {}, spots = place => ({ ...SPOTS[place], ...((room.spots || HOMES[o.id] || {})[place]) }); let seq = 0, dead = false, plan = null; scene.add(root); root.renderOrder = 1;
  const of = place => Object.values(here).find(t => t.place === place), rules = () => { while (!plan) measure(); return plan; };
  /* the room measured, once: bit by bit beforehand (soon), a few thousandths of a second at a time, so that no press ever waits for all of it */
  let work = null, going = null, extra = null; const measure = () => { work = work || making(room, o.id); const r = work.next(); if (r.done) plan = r.value; }, measured = () => going = going || (async () => { const breathe = window.TPGL.breather(6); while (!plan && !dead) { measure(); const w = breathe(); if (w) await w; } })();
  /* and the shaders that the room hasn't, a piece seen from its front alone, a glow, a glass, a thread, a name on a plate: put together by the chip in the same quiet time, and
       kept, so the first piece has nothing to wait for. (Drawn from both sides like the room, a piece would need none, but dark dots came through its seams.)
     Asked for by the page, once the character stands there: a garage that opens furnished is measured before that, and got none of them until v2.1165.0 */
  const soon = async () => { await measured(); if (extra || !o.ready || dead) return; const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shaded(new THREE.MeshBasicMaterial({ map: shadeTex() }))), beam(), bowl(), thread(.1), spotOf(1, 1), new THREE.Mesh(new THREE.PlaneGeometry(1, 1), outline())); const w = o.ready(g, () => dead); if (w) { extra = g; await w; } };
  const sizeOf = name => { const s = spots(THINGS[name].at), k = s.s * (THINGS[name].size || 1); return { k, wide: THINGS[name].w ? s.wide / THINGS[name].w : 1 }; };
  /* a piece as room-map.js measures it, in its own metres, once: what turns there by itself counts all the way round, and a seat has room for whoever sits down */
  function solid(name, m) {
    const w = sizeOf(name).wide, key = 'solid' + w; if (m[key]) return m[key]; const L = m.parts.map(p => ({ mesh: { geometry: p.g }, m: new THREE.Matrix4().makeScale(w, 1, 1) })), sit = THINGS[name].sit;
    if (name === 'goldfish') for (const y of [.08, .2, .34]) L.push({ mesh: { geometry: new THREE.CylinderGeometry(.27, .27, .02, 20) }, m: new THREE.Matrix4().makeTranslation(0, .68 + y, 0) }); if (sit) L.push({ soft: 1, mesh: { geometry: new THREE.CylinderGeometry(.5, .5, 1.5, 16, 5) }, m: new THREE.Matrix4().makeTranslation(0, sit.y + .75, sit.z) });
    return m[key] = shape(L, { round: THINGS[name].at === 'lamp' });
  }
  /* made beside the room, and shown where it belongs once the chip has its picture and its drawing (o.ready) */
  function make(name, m) {
    const place = THINGS[name].at, { k, wide } = sizeOf(name), g = new THREE.Group(), inner = new THREE.Group(), mat = shaded(new THREE.MeshBasicMaterial({ map: m.map, side: THINGS[name].keep ? THREE.DoubleSide : THREE.FrontSide })), parts = {}, names = THINGS[name].keep ? plate(name) : null;
    for (const p of m.parts) { const e = new THREE.Mesh(p.g, mat); if (p.pivot) { const h = new THREE.Group(); h.position.fromArray(p.pivot); if (place === 'table') h.position.y += .68; e.position.copy(h.position).negate(); h.add(e); inner.add(h); parts[p.name] = h; parts[p.name].home = h.position.clone(); } else inner.add(e); }
    if (names) inner.add(names); if (name === 'goldfish') inner.add(bowl()); const ray = name === 'lighthouse' ? beam() : null; if (ray) g.add(ray); g.add(inner); g.scale.set(k * wide, k, k);
    if (/seat|corner|table/.test(place)) { const [a, b] = m.box, q = new THREE.Mesh(new THREE.PlaneGeometry((b[0] - a[0]) * 1.35, (b[2] - a[2]) * 1.5).rotateX(-HP), new THREE.MeshBasicMaterial({ map: shadeTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); q.position.set((a[0] + b[0]) / 2, .006, (a[2] + b[2]) / 2); g.add(q); }
    if (place === 'wall') { /* light comes from the upper left: what hangs darkens the wall a little below and to the right */
      const [a, b] = m.box, q = new THREE.Mesh(new THREE.PlaneGeometry((b[0] - a[0]) * 1.22, (b[1] - a[1]) * 1.26), new THREE.MeshBasicMaterial({ map: shadeTex(), transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); q.position.set((a[0] + b[0]) / 2 + .05, (a[1] + b[1]) / 2 - .07, a[2] + .006); g.add(q); }
    if (place === 'lamp') { const l = thread(5); l.position.y = m.box[1][1] + 2.49; g.add(l); }      // its string goes on up, out of the picture
    inner.traverse(e => { e.userData.thing = name; }); return { name, place, names, kind: KIND[place], g, ray, inner, parts, mat, m, box: new THREE.Box3(), high: /rug|seat/.test(place) ? m.high = m.high || heights(m) : null, in: 0, act: 0 };
  }
  /* here and nowhere else: at says it in the numbers an account keeps, null is the usual place */
  function stand(t, p) { t.pos = { x: p.x, y: p.y, z: p.z, q: p.q }; t.at = p.at || null; t.g.position.set(p.x, p.y, p.z); t.g.rotation.y = p.q; t.g.updateMatrixWorld(true); const y = t.inner.position.y; t.box.setFromObject(t.inner); t.box.translate(new THREE.Vector3(0, -y * t.g.scale.y, 0)); }
  const drop = t => { t.g.removeFromParent(); t.mat.dispose(); t.g.traverse(e => { if (e.isSprite) { e.material.map.dispose(); e.material.dispose(); } if (e.isMesh && e.material !== t.mat) { if (e.userData.words) e.userData.words.dispose(); e.material.dispose(); e.geometry.dispose(); } }); };
  /* what the home itself has standing just there makes room */
  const clear = () => { for (const p of Object.values(room.pieces || {})) { const was = p.visible; p.visible = true; const b = new THREE.Box3().setFromObject(p), usual = b.clone().expandByScalar(-.06); p.visible = !Object.values(here).some(t => t.place !== 'rug' && t.box.intersectsBox(t.at ? b : usual)); if (was !== p.visible && o.changed) o.changed(); } };
  const usual = name => { const s = spots(THINGS[name].at); return { x: s.at[0], y: s.at[1], z: s.at[2], q: s.q || 0 }; }, one = L => rules().busy(L.map(t => ({ P: solid(t.name, t.m), s: sizeOf(t.name).k, ...t.pos, ...(t.kind === 'wall' || t.kind === 'garland' ? { x: t.pos.x + Math.sin(t.pos.q) * OFF, z: t.pos.z + Math.cos(t.pos.q) * OFF } : {}), rug: t.place === 'rug' })));
  /* where a piece can stand, given what stands there already: at is a place in the numbers of an account. On a rug it stands as high as the rug is under it; half on a soft one it presses in, and never floats */
  const from = (name, n) => { const k = KIND[THINGS[name].at]; return k === 'wall' || k === 'garland' ? { w: n[0], a: n[1] / 100, y: n[2] / 100 } : { x: n[0] / 100, z: n[1] / 100, q: n[2] * Math.PI / 180, y: k === 'rug' ? SPOTS.rug.at[1] : k === 'lamp' ? spots('lamp').at[1] : 0 }; };
  const say = (name, a) => { const k = KIND[THINGS[name].at], c = v => Math.round(v * 100); return k === 'wall' || k === 'garland' ? [a.w, c(a.a), c(a.y)] : [c(a.x), c(a.z), (Math.round(a.q * 180 / Math.PI) % 360 + 360) % 360]; };
  const topOf = (t, x, z) => { const { x: a, z: b, q } = t.pos, k = sizeOf(t.name).k, C = Math.cos(q), S = Math.sin(q), y = t.high(((x - a) * C - (z - b) * S) / k, ((x - a) * S + (z - b) * C) / k); return y > 0 ? y * k + t.pos.y : 0; };
  function under(name, m, p, L) { if (KIND[THINGS[name].at] !== 'floor') return p; const R = L.filter(t => t.place === 'rug'); if (!R.length) return { ...p, y: 0 }; const P = solid(name, m).P, s = sizeOf(name).k, C = Math.cos(p.q) * s, S = Math.sin(p.q) * s; let low = 9; for (let i = 0; i < P.length; i += 3) if (P[i + 1] * s < .05) { let y = 0; for (const t of R) y = Math.max(y, topOf(t, p.x + P[i] * C + P[i + 2] * S, p.z - P[i] * S + P[i + 2] * C)); if (y < low) low = y; } return { ...p, y: low < 9 && low > .012 ? low - .004 : 0 }; }
  /* what stands on the floor, after a rug was moved: on it, or beside it again */
  const rest = (L = Object.values(here)) => { for (const t of L) { const p = t.kind === 'floor' && under(t.name, t.m, t.pos, L); if (p && Math.abs(p.y - t.pos.y) > .001) stand(t, { ...p, at: t.at }); } };
  /* the numbers are rounded first, so that what was let go here stands in the same place, and fits, wherever it is read again */
  function put(name, m, a, L, B, far) { const P = solid(name, m), s = sizeOf(name).k, kind = KIND[THINGS[name].at], M = rules(), test = x => { const n = say(name, x), q = M.fits(kind, P, s, from(name, n), B), w = q && under(name, m, q, L); return w && { ...w, at: n }; }; const p = test(a); if (p || !far) return p; return M.near(kind, P, s, a, B, far, test); }
  async function set(want = [], fresh) {
    /* those from the homes come in all sizes: each is asked whether it fits at the usual place of its kind, or where it does. After the others, so that nothing makes way for a new one */
    const asks = k => !!THINGS[k].size && THINGS[k].at !== 'rug' && !!room.group, last = e => THINGS[e[0]].at === 'rug' ? 0 : e.length < 2 && asks(e[0]) ? 2 : 1;
    const n = ++seq, L = (Array.isArray(want) ? want : Object.values(want).map(k => [k])).filter((e, i, all) => THINGS[e[0]] && all.findIndex(x => x[0] === e[0]) === i).sort((a, b) => last(a) - last(b)), M = await Promise.all(L.map(e => thing(e[0]).catch(() => null))); if (dead || n !== seq) return;
    const free = L.some((e, i) => e.length > 1 || asks(e[0]) || L.some((x, j) => j < i && THINGS[x[0]].at === THINGS[e[0]].at)), done = []; if (free) { await measured(); if (dead || n !== seq) return; }
    const made = {}, over = () => dead || n !== seq; L.forEach((e, i) => { if (M[i] && !here[e[0]]) made[e[0]] = make(e[0], M[i]); });
    if (o.ready && Object.keys(made).length) { const g = new THREE.Group(); for (const k in made) g.add(made[k].g); await o.ready(g, over); if (over()) { for (const k in made) drop(made[k]); return; } }
    const keep = new Set(L.filter((e, i) => M[i]).map(e => e[0])); for (const k in here) if (!keep.has(k)) { drop(here[k]); delete here[k]; }
    /* the usual places are measured beforehand and simply taken (two of different kinds never meet there); as soon as one piece stands elsewhere, each is asked for its place, one after the other */
    F.left = [];
    /* one after the other, with a breath between: a full garage in one go held a slow laptop for a second (v2.1164.0) */
    const breathe = window.TPGL.breather(8); for (let i = 0; i < L.length; i++) { const w = breathe(); if (w) { await w; if (over()) { for (const k in made) drop(made[k]); return; } } const e = L[i], name = e[0], m = M[i]; if (!m) continue; let p = usual(name); if (free) { const B = one(done), kind = KIND[THINGS[name].at], flat = kind === 'wall' || kind === 'garland', a = e.length > 1 ? from(name, e.slice(1)) : flat ? { w: Math.abs(p.q) > .1 ? 0 : 1, a: Math.abs(p.q) > .1 ? p.z : p.x, y: p.y } : p;
        if (e.length > 1 || asks(name) || done.some(t => t.place !== 'rug' && THINGS[name].at !== 'rug' && (t.at || t.place === THINGS[name].at) && near(t, name, m, p) || t.place === 'rug' && THINGS[name].at === 'rug')) p = put(name, m, a, done, B, e.length > 1 ? .5 : 5) || flat && [0, 1, 2].filter(w => w !== a.w).reduce((q, w) => q || put(name, m, { w, a: 0, y: a.y }, done, B, 3.4), null); else p = under(name, m, p, done) || p; }
      if (!p) { F.left.push(name); if (here[name]) { drop(here[name]); delete here[name]; } continue; } if (here[name]) stand(here[name], p); else { const t = here[name] = made[name] || make(name, m); delete made[name]; root.add(t.g); stand(t, p); if (name === fresh && !o.calm) here[name].in = 1; } done.push(here[name]); }
    for (const k in made) drop(made[k]); after();
  }
  /* would this one, at its usual place, touch that one */
  function near(t, name, m, p) { const P = solid(name, m), s = sizeOf(name).k, b = new THREE.Box3(new THREE.Vector3(...P.lo).multiplyScalar(s), new THREE.Vector3(...P.hi).multiplyScalar(s)).applyMatrix4(new THREE.Matrix4().makeRotationY(p.q).setPosition(p.x, p.y, p.z)); return b.intersectsBox(t.box); }
  function after() {
    rest(); clear(); F.rug = Object.values(here).some(t => t.place === 'rug' && room.rug && Math.hypot(t.pos.x - room.rug.position.x, t.pos.z - room.rug.position.z) < 2); seat();
  }
  /* where the character sits down: on the one that is looked at, or on the first */
  function seat(name) { const c = here[name] && here[name].place === 'seat' ? here[name] : of('seat'), k = c && THINGS[c.name].sit; F.sits = k ? { ...k, at: c.g.localToWorld(V3(0, k.y, k.z)), q: c.g.rotation.y, thing: c } : null; }
  function update(dt, t) {
    for (const h of Object.values(here)) { const p = h.place, I = h.inner, P = h.parts, k = h.act; if (h.act > 0) h.act = Math.max(0, h.act - dt);
      let y = 0, sy = 1, rz = 0;
      if (h.in > 0) { h.in = Math.max(0, h.in - dt / .9); const u = 1 - h.in; if (/wall|lamp|door|rug/.test(p)) { const s = 1 + Math.pow(2, -9 * u) * Math.sin((u * 9 - .75) * 2.1) * (u < 1 ? 1 : 0); I.scale.setScalar(Math.max(.01, s)); } else { const f = Math.min(1, u / .42); y = f < 1 ? 1.5 * (1 - f * f) : 0; if (f >= 1) { const v = (u - .42) / .58; sy = 1 - .16 * Math.exp(-5 * v) * Math.cos(v * 15); } } if (!h.in) I.scale.setScalar(1); }
      if (k > 0) { const kind = THINGS[h.name].tap || 'hop'; if (kind === 'squash') sy *= 1 - .12 * Math.exp(-(1.2 - k) * 4) * Math.cos((1.2 - k) * 16); else if (kind === 'ring') rz = Math.sin(k * 70) * .035 * Math.min(1, k * 2); else if (kind === 'hop') { const u = 1.2 - k; sy *= 1 + .05 * Math.exp(-u * 5) * Math.sin(u * 22); } }
      if (o.calm) { y = 0; rz = 0; }
      I.position.y = y; if (!(h.in > 0 && /wall|lamp|door|rug/.test(p))) I.scale.y = sy; I.rotation.z = rz;
      if (o.calm) continue;
      if (h.name === 'doves') I.rotation.y = (h.spin = (h.spin || 0) + dt * (.22 + (k > 0 ? k * 2.2 : 0))); if (h.name === 'star') { I.rotation.z = Math.sin(t * .9) * .035; I.rotation.y = t * .12; } if (h.name === 'flags') I.rotation.x = Math.sin(t * 1.4) * .05; if (h.name === 'lights') I.rotation.x = Math.sin(t * 1.1) * .03;
      if (h.ray) { h.spin = (h.spin === undefined ? .9 : h.spin) + dt * (.42 + (k > 0 ? k * 5 : 0)); h.ray.rotation.y = h.spin; h.ray.position.y = 1.575 + y; h.ray.scale.setScalar(h.in > 0 ? Math.max(.01, 1 - h.in * 2) : 1); }
      if (P.fish) { h.swim = (h.swim || 0) + dt * (.7 + (k > 0 ? k * 3.4 : 0)); const a = h.swim; P.fish.position.set(P.fish.home.x + Math.sin(a) * .06, P.fish.home.y + Math.sin(a * 1.7) * .02, P.fish.home.z + Math.cos(a) * .045); P.fish.rotation.y = a % TAU; }
      if (P.laughs) { const u = k > 0 ? Math.min(1, k * 2) : .25 * Math.max(0, Math.sin(t * .7) * 4 - 3); P.laughs.rotation.z = Math.sin(t * 17) * .07 * u; P.laughs.position.y = P.laughs.home.y + Math.abs(Math.sin(t * 17)) * .03 * u; }
      if (P.spins) P.spins.rotation.y = (h.spin = (h.spin || 0) + dt * (.32 + (k > 0 ? k * 3 : 0))) % TAU; if (P.swing) P.swing.rotation.z = Math.sin(t * 3.1) * .16;
      const T = THINGS[h.name].turn, m = T && P[T[0]]; if (m) { h.spin = T[4] ? k > 0 ? Math.sin((1.2 - k) * 13) * .34 * Math.min(1, k * 1.6) : 0 : ((h.spin || 0) + dt * (.22 + (k > 0 ? k * 3.4 : 0))) % TAU; m.quaternion.setFromAxisAngle(axis.set(T[1], T[2], T[3]).normalize(), h.spin); }
      if (P.sings) { const u = k > 0 ? Math.min(1, k * 2) : 0; P.sings.rotation.z = u * Math.sin(t * 11) * .16; P.sings.rotation.y = u * -.55 * Math.abs(Math.sin(t * 5.5)); }
    }
  }
  const TAU = Math.PI * 2, axis = V3(0, 0, 1), again = () => { for (const h of Object.values(here)) if (h.names) h.names.userData.write(); }, hit = ray => { const L = ray.intersectObjects(Object.values(here).map(h => h.inner), true)[0], h = L && Object.values(here).find(x => x.name === L.object.userData.thing); return h ? { name: h.name, far: L.distance } : null; }, poke = name => { const h = here[name]; if (h) h.act = THINGS[name].tap === 'sing' ? 3.2 : 1.2; return h ? name : ''; }, tap = ray => { const h = hit(ray); return h ? poke(h.name) : ''; };
  /* how high it is there: on one of these, in the room */
  const q = V3(0, 0, 0), ground = (x, z, L) => { let top = 0; for (const h of L) { h.inner.updateWorldMatrix(true, false); q.set(x, 0, z); h.inner.worldToLocal(q); const y = h.high(q.x, q.z); if (y <= 0) continue; q.y = y; top = Math.max(top, h.inner.localToWorld(q).y); } return top; };
  const floor = (x, z, on = 'rug') => root.visible ? ground(x, z, on === 'seat' && F.sits ? [F.sits.thing] : Object.values(here).filter(t => t.place === on)) : 0;
  document.addEventListener('tp-lang-change', again);
  const F = { set, soon, update, floor, tap, hit, poke, of, seat, after, rest, stand, put, one, solid, sizeOf, from, say, usual, spots, rules, left: [], sits: null, rug: false, root, here, end() { dead = true; document.removeEventListener('tp-lang-change', again); for (const p in here) drop(here[p]); root.removeFromParent(); } }; return F;
}
