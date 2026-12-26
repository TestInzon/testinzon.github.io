/* furnish3d.js : what somebody bought for the garage (My house, the owner, 25 Dec 2026: "purchase items for the house").
   Eighteen things built in Blender (tools/blender/furnish/), their light painted in like the homes' own (homes3d.js), as small
   files in furnish/, fetched only when somebody has one or looks at one. Seven places, one thing to a place.
     const F = furnish(scene, room, { id: 'koala', calm })
     await F.set({ rug: 'cloud', seat: 'beanbag' }, 'beanbag')     what stands where; the second: this one is new, it drops in
     F.update(dt, t)   F.tap(ray)   F.sits    the name of what was touched, or ''; where the character can sit down
     F.floor(x, z)     how high the ground is there, in the room: 0 on the bare floor, the top of a rug where one lies. Measured from the rug's
                       own shape, so a new one has it by itself. house3d.js sets every foot on it (settle); tests/feet.mjs looks
   What a thing costs and who owns it: shells.js. Knows nothing about either. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const BASE = new URL('./furnish/', import.meta.url).href, version = '?v=3';      // raise this number whenever a file in furnish/ changes
const SQUEEZED = typeof DecompressionStream === 'function', files = new Map(), HP = Math.PI / 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/* where each place is, in metres: x right, y up, z towards us; q: turned; s: size. A home of its own shape says where instead */
const SPOTS = { rug: { at: [-1.58, .004, .9], q: .2, s: .82 }, seat: { at: [-2.68, 0, -.25], q: .75, s: .8 }, corner: { at: [-2.36, 0, -1.74], q: .26, s: .72 }, wall: { at: [-3.4, 2.1, -.72], q: HP, s: .9 },
  table: { at: [-3.0, 0, 1.2], q: .5, s: .86 }, lamp: { at: [-2.56, 3.22, .3], q: .3, s: .5 }, door: { at: [.3, 2.98, -2.28], q: 0, s: 1, wide: 3.9 } };
const HOMES = {      // only what differs. Measured, not only looked at: tests/furnish-fit.mjs counts where a thing cuts into a home, or into another thing
  wombat: { wall: { at: [-3.33, 2.1, -.72], q: HP, s: .9 }, seat: { at: [-2.8, 0, -.45], q: .7, s: .8 }, corner: { at: [-2.16, 0, -1.7], q: .2, s: .72 } }, kangaroo: { seat: { at: [-2.58, 0, -.02], q: .75, s: .8 }, corner: { at: [-2.1, 0, -1.14], q: .2, s: .66 } },
  turtle: { wall: { at: [-3.37, 2.1, -.72], q: HP, s: .9 }, seat: { at: [-2.62, 0, -.38], q: .75, s: .8 } }, platypus: { seat: { at: [-2.28, 0, .04], q: .75, s: .7 }, corner: { at: [-2.3, 0, -1.62], q: .26, s: .72 } },
  wallaby: { seat: { at: [-2.44, 0, -.05], q: .75, s: .8 }, corner: { at: [-2.04, 0, -1.64], q: .26, s: .72 } },
  koala: { wall: { at: [-2.36, 2.02, -2.42], q: 0, s: .62 } }
};
/* the place each thing belongs to; w: how wide what hangs over the door was made; tap: what it does when touched */
export const THINGS = { wave: { at: 'rug' }, cloud: { at: 'rug', size: .83 }, beanbag: { at: 'seat', sit: { y: .62, z: .02, k: 1.5 }, tap: 'squash' }, bath: { at: 'seat', sit: { y: .80, z: .05, k: 1.4 }, tap: 'squash' }, alarm: { at: 'corner', tap: 'ring' }, lighthouse: { at: 'corner', tap: 'beam' },
  biscuit: { at: 'wall' }, rainbow: { at: 'wall' }, australia: { at: 'wall' }, singer: { at: 'wall', tap: 'sing' }, fruit: { at: 'table' }, books: { at: 'table' }, goldfish: { at: 'table', tap: 'swim' }, finder: { at: 'table' },
  star: { at: 'lamp' }, doves: { at: 'lamp', tap: 'fly' }, lights: { at: 'door', w: 2.6 }, flags: { at: 'door', w: 2.9 } };
export const PLACES = Object.keys(SPOTS);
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
/* depth: a soft dark spot where something touches the ground, or hangs before a wall */
export const spotOf = (w, d, k = 1) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-HP), new THREE.MeshBasicMaterial({ map: shadeTex(), transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); return q; };
function bowl() { // the goldfish's glass: seen through, so it isn't in the painted part
  const g = new THREE.Group(), P = [new THREE.Vector2(0, .012), ...new THREE.SplineCurve([[.13, .012], [.19, .032], [.24, .09], [.268, .17], [.27, .23], [.25, .30], [.205, .36], [.176, .39], [.183, .41]].map(p => new THREE.Vector2(...p))).getPoints(40)], G = new THREE.LatheGeometry(P, 56), glass = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: '#d5f1fb', transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide }));
  const top = new THREE.Mesh(new THREE.CircleGeometry(.252, 56).rotateX(-HP), new THREE.MeshBasicMaterial({ color: '#9fdcf2', transparent: true, opacity: .42, depthWrite: false })), rim = new THREE.Mesh(new THREE.TorusGeometry(.183, .009, 10, 56).rotateX(HP), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }));
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(.035, .16), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, depthWrite: false })); shine.position.set(-.15, .23, .205); shine.rotation.set(-.12, -.62, .18); top.position.y = .29; rim.position.y = .41; glass.renderOrder = 3; top.renderOrder = 2; shine.renderOrder = 4; g.add(glass, top, rim, shine); g.position.y = .68; return g;
}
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
  const root = new THREE.Group(), here = {}, spots = place => ({ ...SPOTS[place], ...((room.spots || HOMES[o.id] || {})[place]) }), rug = room.rug; let seq = 0, dead = false; scene.add(root); root.renderOrder = 1;
  function build(name, m) {
    const place = THINGS[name].at, s = spots(place), g = new THREE.Group(), inner = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: m.map }), parts = {}, wide = THINGS[name].w ? s.wide / THINGS[name].w : 1;
    for (const p of m.parts) { const e = new THREE.Mesh(p.g, mat); if (p.pivot) { const h = new THREE.Group(); h.position.fromArray(p.pivot); if (place === 'table') h.position.y += .68; e.position.copy(h.position).negate(); h.add(e); inner.add(h); parts[p.name] = h; parts[p.name].home = h.position.clone(); } else inner.add(e); }
    if (name === 'goldfish') inner.add(bowl()); const ray = name === 'lighthouse' ? beam() : null; if (ray) g.add(ray); g.add(inner); g.position.fromArray(s.at); g.rotation.y = s.q || 0; g.scale.set(s.s * wide, s.s, s.s).multiplyScalar(THINGS[name].size || 1);
    if (/seat|corner|table/.test(place)) { const [a, b] = m.box, q = new THREE.Mesh(new THREE.PlaneGeometry((b[0] - a[0]) * 1.35, (b[2] - a[2]) * 1.5).rotateX(-HP), new THREE.MeshBasicMaterial({ map: shadeTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); q.position.set((a[0] + b[0]) / 2, .006, (a[2] + b[2]) / 2); g.add(q); }
    if (place === 'wall') { /* light comes from the upper left: what hangs darkens the wall a little below and to the right */
      const [a, b] = m.box, q = new THREE.Mesh(new THREE.PlaneGeometry((b[0] - a[0]) * 1.22, (b[1] - a[1]) * 1.26), new THREE.MeshBasicMaterial({ map: shadeTex(), transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); q.position.set((a[0] + b[0]) / 2 + .05, (a[1] + b[1]) / 2 - .07, a[2] + .006); g.add(q); }
    if (place === 'lamp') { const l = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, 5), new THREE.MeshBasicMaterial({ color: '#7a5636' })); l.position.y = m.box[1][1] + 2.49; g.add(l); }      // its string goes on up, out of the picture
    root.add(g); g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(inner); inner.traverse(e => { e.userData.thing = name; }); return { name, place, g, ray, inner, parts, mat, box, high: /rug|seat/.test(place) ? m.high = m.high || heights(m) : null, in: 0, act: 0 };
  }
  const drop = t => { t.g.removeFromParent(); t.mat.dispose(); t.g.traverse(e => { if (e.isSprite) { e.material.map.dispose(); e.material.dispose(); } if (e.isMesh && e.material !== t.mat) { e.material.dispose(); e.geometry.dispose(); } }); };
  /* what the home itself has standing just there makes room */
  const clear = () => { for (const p of Object.values(room.pieces || {})) { const was = p.visible; p.visible = true; const b = new THREE.Box3().setFromObject(p).expandByScalar(-.06); p.visible = !Object.values(here).some(t => t.place !== 'rug' && t.box.intersectsBox(b)); if (was !== p.visible && o.changed) o.changed(); } };
  async function set(want = {}, fresh) {
    const n = ++seq, L = Object.entries(want).filter(([p, name]) => THINGS[name] && THINGS[name].at === p), M = await Promise.all(L.map(([, name]) => thing(name).catch(() => null))); if (dead || n !== seq) return;
    const keep = Object.fromEntries(L.map(([p, name], i) => [p, M[i] && name])); for (const p in here) if (here[p].name !== keep[p]) { drop(here[p]); delete here[p]; }
    L.forEach(([p, name], i) => { if (!M[i] || here[p]) return; here[p] = build(name, M[i]); if (name === fresh && !o.calm) here[p].in = 1; }); clear(); F.rug = !!here.rug; const c = here.seat, k = c && THINGS[c.name].sit; F.sits = k ? { ...k, at: c.g.localToWorld(V3(0, k.y, k.z)), q: c.g.rotation.y, thing: c } : null; F.has = Object.fromEntries(Object.entries(here).map(([p, t]) => [p, t.name]));
  }
  function update(dt, t) {
    for (const p in here) { const h = here[p], I = h.inner, P = h.parts, k = h.act; if (h.act > 0) h.act = Math.max(0, h.act - dt);
      let y = 0, sy = 1, rz = 0;
      if (h.in > 0) { h.in = Math.max(0, h.in - dt / .9); const u = 1 - h.in; if (/wall|lamp|door|rug/.test(p)) { const s = 1 + Math.pow(2, -9 * u) * Math.sin((u * 9 - .75) * 2.1) * (u < 1 ? 1 : 0); I.scale.setScalar(Math.max(.01, s)); } else { const f = Math.min(1, u / .42); y = f < 1 ? 1.5 * (1 - f * f) : 0; if (f >= 1) { const v = (u - .42) / .58; sy = 1 - .16 * Math.exp(-5 * v) * Math.cos(v * 15); } } if (!h.in) I.scale.setScalar(1); }
      if (k > 0) { const kind = THINGS[h.name].tap || 'hop'; if (kind === 'squash') sy *= 1 - .12 * Math.exp(-(1.2 - k) * 4) * Math.cos((1.2 - k) * 16); else if (kind === 'ring') rz = Math.sin(k * 70) * .035 * Math.min(1, k * 2); else if (kind === 'hop') { const u = 1.2 - k; sy *= 1 + .05 * Math.exp(-u * 5) * Math.sin(u * 22); } }
      if (o.calm) { y = 0; rz = 0; }
      I.position.y = y; if (!(h.in > 0 && /wall|lamp|door|rug/.test(p))) I.scale.y = sy; I.rotation.z = rz;
      if (o.calm) continue;
      if (h.name === 'doves') I.rotation.y = (h.spin = (h.spin || 0) + dt * (.22 + (k > 0 ? k * 2.2 : 0))); if (h.name === 'star') { I.rotation.z = Math.sin(t * .9) * .035; I.rotation.y = t * .12; } if (h.name === 'flags') I.rotation.x = Math.sin(t * 1.4) * .05; if (h.name === 'lights') I.rotation.x = Math.sin(t * 1.1) * .03;
      if (h.ray) { h.spin = (h.spin === undefined ? .9 : h.spin) + dt * (.42 + (k > 0 ? k * 5 : 0)); h.ray.rotation.y = h.spin; h.ray.position.y = 1.575 + y; h.ray.scale.setScalar(h.in > 0 ? Math.max(.01, 1 - h.in * 2) : 1); }
      if (P.fish) { h.swim = (h.swim || 0) + dt * (.7 + (k > 0 ? k * 3.4 : 0)); const a = h.swim; P.fish.position.set(P.fish.home.x + Math.sin(a) * .06, P.fish.home.y + Math.sin(a * 1.7) * .02, P.fish.home.z + Math.cos(a) * .045); P.fish.rotation.y = a % TAU; }
      if (P.sings) { const u = k > 0 ? Math.min(1, k * 2) : 0; P.sings.rotation.z = u * Math.sin(t * 11) * .16; P.sings.rotation.y = u * -.55 * Math.abs(Math.sin(t * 5.5)); }
    }
  }
  const TAU = Math.PI * 2, tap = ray => { const L = ray.intersectObjects(Object.values(here).map(h => h.inner), true)[0]; if (!L) return ''; const h = Object.values(here).find(x => x.name === L.object.userData.thing); if (h) h.act = THINGS[h.name].tap === 'sing' ? 3.2 : 1.2; return h ? h.name : ''; };
  const q = V3(0, 0, 0), floor = (x, z, on = 'rug') => { const h = here[on]; if (!h || !root.visible) return 0; h.inner.updateWorldMatrix(true, false); q.set(x, 0, z); h.inner.worldToLocal(q); const y = h.high(q.x, q.z); if (y <= 0) return 0; q.y = y; return Math.max(0, h.inner.localToWorld(q).y); };
  const F = { set, update, floor, tap, sits: null, rug: false, has: {}, root, here, end() { dead = true; for (const p in here) drop(here[p]); root.removeFromParent(); } }; return F;
}
