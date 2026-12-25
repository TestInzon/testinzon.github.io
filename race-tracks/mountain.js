/* race-tracks/mountain.js: the Mountain. The road winds up around it, always
   with the mountain on the far side; the greenery is lush at the foot and
   white at the top (the owner, 25 Dec 2026: "nice fading from green to a white
   capped top", "with a river flowing through it"). way: 0 is the foot, 1 the top. */
import { THREE, P, merge, paint, sky, tex, rnd, clamp, lerp, HP, TAU } from '../podium3d-kit.js?v=2';

/* the tree with its twelve fruits, drawn for the film (mountain3d.js): it stands at the very top. Without it the top is the snow alone. */
const grand = await import('../mountain3d.js?v=2.402.0').catch(() => null);

const C = h => new THREE.Color(h), LOW = [C('#2f8a3c'), C('#4aa63f'), C('#6dbb45')], TOP = [new THREE.Color(0.86, 0.95, 1.04), new THREE.Color(1.06, 1.1, 1.12), new THREE.Color(1.24, 1.25, 1.26)] /* a little over 1: white stays white on the shady side */, t0 = new THREE.Color(), t1 = new THREE.Color();
const white = h => { const k = clamp((h - 0.5) / 0.36, 0, 1); return k * k * (3 - 2 * k); };
/* the greenery at height h; n (0 to 1) picks darker or lighter leaves */
export function shade(h, n = 0.5, out = new THREE.Color()) { const a = n * 1.999, i = Math.floor(a), k = a - i; t0.copy(LOW[i]).lerp(LOW[i + 1], k); t1.copy(TOP[i]).lerp(TOP[i + 1], k); return out.copy(t0).lerp(t1, white(h)); }

const blob = new THREE.IcosahedronGeometry(1, 1); { const p = blob.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(); blob.attributes.normal.setXYZ(i, v.x, v.y, v.z); } }
const trunk = new THREE.CylinderGeometry(0.16, 0.26, 1, 6), stone = new THREE.BoxGeometry(1, 1, 1), rock = new THREE.IcosahedronGeometry(1, 0);
const fruit = new THREE.OctahedronGeometry(1, 1), FRUIT = ['#ff4b3e', '#ff9a1f', '#ffd21f', '#b14be0', '#ff6fa5'];
let water = null; const flow = () => { if (!water) { const t = tex(128, 256, (c, W, H) => { c.fillStyle = '#46b4e6'; c.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? 'rgba(255,255,255,.35)' : 'rgba(22,120,190,.35)'; const x = rnd(i) * W, y = rnd(i + 200) * H, h = 14 + rnd(i + 400) * 46; c.fillRect(x, y, 2 + rnd(i + 9) * 4, h); if (y + h > H) c.fillRect(x, y - H, 3, h); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; water = new THREE.MeshBasicMaterial({ map: t }); } return water; };

/* The start line, for the 3, 2, 1: the road comes towards you, and behind it
   stands the whole mountain with the road winding up it. A later stretch
   starts higher, among paler trees. */
function line(o) {
  const g = new THREE.Group(), L = [], h0 = 0.02 + o.from, ys = -o.from * 22, z0 = -104, R = 86, T = 54, dome = sky([[0, '#4fa8e8'], [0.55, '#a9dcf6'], [0.9, '#e9f7fb'], [1, '#f6fbf4']], (c, W, H) => { for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(255,255,255,.75)'; const x = rnd(i) * W, y = H * (0.3 + rnd(i + 20) * 0.16), k = 0.5 + rnd(i + 40); for (let j = 0; j < 6; j++) { c.beginPath(); c.ellipse(x + (j - 2.5) * 17 * k, y - Math.sin(j / 5 * Math.PI) * 9 * k, 19 * k, 9 * k, 0, 0, TAU); c.fill(); } } }); g.add(dome);
  const at = r => T * Math.pow(1 - clamp(r / R, 0, 1), 1.55), bent = (a, r) => 1 + 0.07 * Math.sin(a * 5 + r * 0.05) + 0.04 * Math.sin(a * 11);   // steep at the top, wide at the foot
  const point = (a, r, up = 0) => [Math.cos(a) * r * bent(a, r), ys + at(r) + up, z0 + Math.sin(a) * r * bent(a, r)];
  /* the whole mountain stands far off, small enough that its white top is seen under the lights; higher up the map it has come nearer */
  const M = new THREE.Group(); { const z = lerp(0.52, 0.66, o.from); M.scale.setScalar(z); M.position.z = z0 * (1 - z) - 8; } g.add(M);
  { const n = 72, m = 26, pos = [], col = [], ix = [], c = new THREE.Color(); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const r = Math.pow(j / m, 0.9) * R * 1.02, a = i / n * TAU, p = point(a, Math.max(0.01, r)), h = at(r) / T; pos.push(...p); shade(h * 1.02 + (rnd(i * 7 + j * 13) - 0.5) * 0.09, 0.32 + rnd(i * 3 + j * 11) * 0.3, c); col.push(c.r, c.g, c.b); if (j < m && i < n) { const q = j * (n + 1) + i; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); b.setIndex(ix); b.computeVertexNormals(); M.add(new THREE.Mesh(b, paint())); }
  /* the road up it, three times round, and the river down the front */
  const turns = 3.2, roadAt = k => { const r = lerp(R * 0.86, 7, Math.pow(k, 0.85)); return [Math.PI * 0.5 - 0.9 + k * turns * TAU * -1, r]; };
  const ribbon = (n, f, w, mat, uv) => { const pos = [], ix = [], tx = []; for (let i = 0; i <= n; i++) { const [a, r, q = 0] = f(i / n); for (const e of [-1, 1]) { const p = point(a + (q ? e * w / r : 0), r + (q ? 0 : e * w), q ? 0.35 : e > 0 ? 0.5 : -0.1); pos.push(...p); tx.push(e < 0 ? 0 : 1, i / n * (uv || 1)); } if (i < n) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 2, j + 1, j + 3); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2)); b.setIndex(ix); b.computeVertexNormals(); const m = new THREE.Mesh(b, mat); M.add(m); return m; };
  ribbon(420, roadAt, 1.5, new THREE.MeshLambertMaterial({ color: '#b39a7d', side: THREE.DoubleSide })); const wm = flow().clone(); wm.map = flow().map.clone(); wm.side = THREE.DoubleSide; wm.map.needsUpdate = true;
  const runs = k => [Math.PI / 2 - 0.33 + Math.sin(k * 9) * 0.1 * (1 - k * 0.5), lerp(4, R * 0.98, k), 1]; ribbon(60, runs, 1.35, wm, 9);
  /* its trees */
  const spots = []; for (let i = 0; i < (o.lite ? 420 : 760); i++) { const a = Math.PI * (0.02 + rnd(i) * 0.96), r = Math.sqrt(rnd(i + 900)) * R * 0.97; if (Math.abs(a - runs(r / R)[0]) * r < 3.2) continue; let onRoad = false; for (let k = 0; k <= 1; k += 0.004) { const [b, q] = roadAt(k); if (Math.abs(q - r) < 2.6 && Math.abs(((b - a) % TAU + TAU * 1.5) % TAU - Math.PI) * r < 4) { onRoad = true; break; } } if (!onRoad) spots.push([a, r, i]); }
  const im = new THREE.InstancedMesh(blob, new THREE.MeshLambertMaterial(), spots.length), d = new THREE.Object3D(), c = new THREE.Color(); spots.forEach(([a, r, i], j) => { const k = 0.9 + rnd(i + 3) * 1.1, p = point(a, r, k * 0.7); d.position.set(...p); d.scale.set(k, k * (1 + rnd(i + 8) * 0.5), k); d.rotation.y = i; d.updateMatrix(); im.setMatrixAt(j, d.matrix); im.setColorAt(j, shade(at(r) / T + (rnd(i + 5) - 0.5) * 0.12, 0.25 + rnd(i + 6) * 0.75, c)); }); im.frustumCulled = false; M.add(im);
  /* here at the line: land, road, kerbs, trees on both sides */
  const land = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-HP), new THREE.MeshLambertMaterial({ color: shade(h0, 0.35) })); land.position.set(0, -0.04, 0); g.add(land);
  const rd = tex(512, 1024, (x, W, H) => { x.fillStyle = '#8b7a68'; x.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { x.fillStyle = rnd(i) < 0.5 ? '#998873' : '#7d6d5c'; x.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 3, 3); } }); rd.wrapT = THREE.RepeatWrapping; rd.repeat.set(1, 4);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(29, 90).rotateX(-HP), new THREE.MeshLambertMaterial({ map: rd })); road.position.set(0, 0, 20); g.add(road);
  const chk = tex(512, 128, (x, W, H) => { for (let q = 0; q < 4; q++) for (let p = 0; p < 16; p++) { x.fillStyle = (p + q) % 2 ? '#15171d' : '#f8f8f4'; x.fillRect(p * 32, q * 32, 32, 32); } }); chk.wrapS = THREE.RepeatWrapping; chk.repeat.set(4, 1);
  const start = new THREE.Mesh(new THREE.PlaneGeometry(29, 1.9).rotateX(-HP), new THREE.MeshLambertMaterial({ map: chk })); start.position.set(0, 0.012, o.front); g.add(start);
  for (const x of [-14.7, 14.7]) for (let i = -20; i < 40; i++) P(L, stone, i % 2 ? '#e8414f' : '#fbfbf7', [x, 0.06, i * 1.2 + 0.6], undefined, [0.5, 0.16, 1.18]);
  for (let i = 0; i < 46; i++) { const k = i % 2 ? 1 : -1, x = k * (17 + rnd(i) * 26), z = -24 + rnd(i + 60) * 34, s = 0.9 + rnd(i + 30) * 0.9, q = h0 + (rnd(i + 11) - 0.5) * 0.12; P(L, trunk, h0 > 0.7 ? '#a48d76' : '#7a5638', [x, 0.9 * s, z], undefined, [s, 1.8 * s, s]); for (const [dx, y, r, n] of [[0, 2.5, 1.35, 0.55], [0.9, 2, 1, 0.3], [-0.8, 2.05, 1.05, 0.75]]) P(L, blob, v => shade(q, clamp(n * 0.4 + (v.y - (y - r) * s) / (2 * r * s) * 0.6, 0, 1)), [x + dx * s, y * s, z], [i, 0, 0], [r * s, r * s * 0.88, r * s]); for (let j = 0; j < 11; j++) { const u = j / 11 * TAU, w = rnd(i * 3 + j); P(L, fruit, FRUIT[i % 5], [x + Math.cos(u) * 1.35 * s, (1.7 + w * 1.3) * s, z + Math.abs(Math.sin(u)) * 1.25 * s], undefined, [0.14 * s + 0.04, 0.14 * s + 0.04, 0.14 * s + 0.04]); } }
  for (let i = 0; i < 70; i++) { const k = i % 2 ? 1 : -1, x = k * (15.6 + rnd(i + 200) * 14), z = -20 + rnd(i + 260) * 34; if (i % 3) P(L, rock, ['#ffd84d', '#ff86b0', '#ffffff', '#b98cff'][i % 4], [x, 0.2, z], undefined, [0.16, 0.16, 0.16]); else { const r = 0.5 + rnd(i) * 0.6; P(L, blob, v => shade(h0, clamp(v.y / r * 0.6 + 0.2, 0, 1)), [x, r * 0.5, z], undefined, [r * 1.2, r * 0.8, r]); } }
  g.add(new THREE.Mesh(merge(L), paint()));
  /* clouds that drift past the slopes */
  const puffs = []; for (let i = 0; i < 5; i++) { const Q = []; for (let j = 0; j < 5; j++) P(Q, blob, '#ffffff', [(j - 2) * 2.6, Math.sin(j / 4 * Math.PI) * 1.1, rnd(i + j)], undefined, [2.4, 1.5, 1.6]); const m = new THREE.Mesh(merge(Q), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.86, fog: false })); m.userData = [(rnd(i) - 0.5) * 120, 5 + i * 5, z0 + 42 - i * 3]; m.scale.setScalar(0.5 + rnd(i + 2) * 0.4); g.add(m); puffs.push(m); }
  return { group: g, light: { bg: '#cfeaf7', fog: ['#dceffa'], reach: [90, 330], from: [9, 14, 12], sky: '#f2faff', ground: '#9fb98f', amb: 1.45, key: '#fff1d8', keyK: 2.2 },
    update(t, s) { const q = s && s.calm ? 0 : t; wm.map.offset.y = (-q * 0.25) % 1; puffs.forEach((m, i) => { const u = m.userData; m.position.set(((u[0] + q * (0.7 + i * 0.12) + 75) % 150) - 75, u[1], u[2]); }); } };
}

export default {
  id: 'mountain', line, grand: true, flat: { road: '#8b7a68', a: '#58b04a', b: '#eef4f6' },
  sky: '#cfeaf7', fog: ['#d8eef8', 110, 260], light: { sky: '#f6fcff', ground: '#9fb98f', amb: 1.45, sun: '#fff3dc', sunK: 2.1, at: [5, 12, 8] },
  road: { base: '#8b7a68', specks: ['#998873', '#7d6d5c'] },
  /* always round the mountain, now tighter, now wider */
  turn: (s, c) => (1 / lerp(56, 40, c.way(s))) * (1 + 0.55 * Math.sin(s / 13 + 0.6)),
  climb: s => 0.13 + 0.1 * Math.sin(s / 9.5 - 0.4),
  marks(c) {
    const a = 15, b = c.len - 14, n = Math.max(1, Math.round((b - a) / 46)), kinds = ['bridge', 'split', 'tunnel', 'hump'], l = [], first = Math.round(c.from * 8);
    for (let i = 0; i < n; i++) { const kind = kinds[(i + first) % 4], s = a + (i + 0.5) * (b - a) / n; l.push(kind === 'bridge' ? { kind, s, half: 7 } : kind === 'split' ? { kind, s, half: 21, gap: 6, high: 3.2 } : kind === 'tunnel' ? { kind, s, half: 8 } : { kind, s, half: 4, high: 0.9 }); }
    return l;
  },
  /* blossoms and light in the air; no beasts and no birds up here, but trees full of fruit */
  air: { n: 54, colors: ['#ffffff', '#ffe9f2', '#fff3c4', '#ffffff'], size: 0.34, wind: [1.1, 0.55], opacity: 0.9 },
  piece(L, c) {
    const { a, b, H, at, way } = c, n = (x, y) => rnd(Math.round(x * 7) * 1.37 + Math.round(y * 5) * 3.11), rav = s => { let k = 0; for (const m of c.marks) if (m.kind === 'bridge') k = Math.max(k, c.bump(s, m.s, 2.6, 4.6)); return k; };
    const land = (s, d, far) => { const e = Math.max(0, d - 1.4), w = Math.sin(s * 0.21 + d * 0.3) * 0.5 + Math.sin(s * 0.083 - d * 0.17) * 0.9, k = rav(s); return (far ? e * 0.78 + w * Math.min(1, e / 5) : -e * 0.62 + w * Math.min(1, e / 5)) - 0.12 - k * (far ? 7.5 - Math.min(5.5, e * 0.18) : 7.5); };
    const hue = (y, k = 0.5) => (v, s) => { const h = way(s) + y / 90; return shade(way(s) + y / 90 + (n(v.x, v.z) - 0.5) * 0.1, clamp(k + (n(v.z, v.x) - 0.5) * 0.6, 0, 1)).multiplyScalar(1 + white(h) * 0.06); };
    // the slopes
    for (const far of [1, 0]) { const ds = far ? [0.2, 1.4, 3.4, 6.5, 11, 17, 25] : [0.2, 1.4, 3.6, 7, 12, 20], sg = far ? -1 : 1;
      for (let i = 1; i < ds.length; i++) { const f = d => s => [sg * (H + d), land(s, d, far)], p = f(ds[i - 1]), q = f(ds[i]); c.strip(a, b, 2, far ? q : p, far ? p : q, hue(far ? ds[i] * 0.5 : -ds[i] * 0.5, 0.42)); } }
    const spot = (i, far, lo, hi) => { const s = a + rnd(i * 3.1 + a) * (b - a), d = lo + rnd(i * 5.3 + a + 9) * (hi - lo); return [s, (far ? -1 : 1) * (H + d), land(s, d, far), d]; };
    const leafy = (s, l, y, r, k, sq = 0.85, on = true) => { const h = way(s) + y / 90 + (rnd(s * 9 + l) - 0.5) * 0.14, y0 = at(s, l, y, new THREE.Vector3(), !on).y; c.P(blob, v => shade(h, clamp(0.12 + k * 0.3 + (v.y - y0 + r) / (2 * r) * 0.62, 0, 1)), s, l, y, [rnd(s) * 3, rnd(l) * 3, 0], [r, r * sq, r], on); };
    const tree = (s, l, y, k, on = true) => { for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + s, z = 0.35 + rnd(i + s) * 1.15; c.P(fruit, FRUIT[Math.floor(rnd(Math.round(s * 5)) * FRUIT.length)], s + Math.cos(q) * 1.2 * k * (1.5 - z * 0.45), l + Math.abs(Math.sin(q)) * 1.18 * k, y + (1.45 + z) * k, null, [0.17 * k + 0.05, 0.17 * k + 0.05, 0.17 * k + 0.05], on); } c.P(trunk, way(s) > 0.7 ? '#a48d76' : '#7a5638', s, l, y + 0.7 * k, null, [k, 1.8 * k, k], on); leafy(s, l, y + 2.1 * k, 1.25 * k, 0.5, 0.85, on); leafy(s + 0.8 * k, l + 0.3, y + 1.7 * k, 0.9 * k, 0.3, 0.85, on); leafy(s - 0.7 * k, l - 0.4, y + 1.75 * k, 0.95 * k, 0.7, 0.85, on); };
    const T = c.lite ? 7 : 11, open = (s, l) => rav(s) < 0.25;
    for (let i = 0; i < T; i++) { const [s, l, y] = spot(i, 1, 2.4, 15); if (open(s) && !(grand && c.to > 0.97 && Math.abs(s - c.len - 1) < 7)) tree(s, l, y, 0.8 + rnd(i + a) * 0.7); }
    for (let i = 0; i < T * 1.6; i++) { const [s, l, y] = spot(i + 50, 1, 1.5, 11); if (open(s)) leafy(s, l, y + 0.25, 0.5 + rnd(i + a) * 0.6, rnd(i), 0.7); }
    for (let i = 0; i < T * 0.8; i++) { const [s, l, y] = spot(i + 90, 0, 2.2, 9); if (open(s)) leafy(s, l, y + 0.2, 0.5 + rnd(i + a) * 0.7, rnd(i), 0.7); }
    for (let i = 0; i < 5; i++) { const [s, l, y] = spot(i + 120, i % 2, 1.4, 9), r = 0.4 + rnd(i + a) * 0.7; if (open(s)) c.P(rock, '#a3a9ad', s, l, y, [i, i * 2, 0], [r * 1.3, r, r]); }
    for (let i = 0; i < 26; i++) { const [s, l, y] = spot(i + 160, i % 3, 0.7, 5), h = way(s); if (open(s)) c.P(rock, h > 0.72 ? '#ffffff' : ['#ffd84d', '#ff86b0', '#ffffff', '#b98cff'][i % 4], s, l, y + 0.16, null, [0.13, 0.13, 0.13]); }
    const top = c.len + 2.5; if (grand && c.to > 0.97 && top >= a && top < b) { // the end of the road up: the tree,
      const t = grand.tree({ mini: true }), z = 1, l = -H - 3.6; at(top, l, land(top, 3.6, 1) - 0.1, t.position); t.rotation.y = c.turned(top); t.scale.setScalar(z); c.g.add(t); t.traverse(m => { if (m.geometry) c.own(m.geometry), c.own(m.material); }); if (t.tick) c.ticks(t.tick);
      for (let i = 0; i < 26; i++) { const q = i / 26 * TAU, r = 3 + rnd(i) * 2.5, s = top + Math.cos(q) * r * 1.6, d = 4 + Math.sin(q) * r * 0.7; if (d > 1.5) c.P(rock, ['#ffd84d', '#ff86b0', '#ffffff', '#b98cff'][i % 4], s, -H - d, land(s, d, 1) + 0.2, null, [0.24, 0.24, 0.24]); } }
    for (const m of c.marks) {
      if (m.kind === 'bridge' && m.s >= a && m.s < b) { // the river comes down the mountain, falls, and runs on under the road
        const w = 2.7, R = 26, g = new THREE.BufferGeometry(), pos = [], uv = [], ix = [], v = new THREE.Vector3(); let len = 0, was = null;
        for (let i = 0; i <= R; i++) { const l = -H - 24 + i * (2 * H + 44) / R, d = Math.abs(l) - H, k = l < -H - 6 ? 1 : 0, y = l < -H ? Math.max(-6.9, k ? land(m.s, d, 1) + 7.2 - 6.6 : -6.9 + 0) : l > H ? -6.9 - Math.max(0, d - 6) * 0.5 : -6.9; const q = at(m.s, l, y, new THREE.Vector3(), true); if (was) len += q.distanceTo(was); was = q; for (const e of [-w, w]) { at(m.s + e, l, y, v, true); v.y = q.y; pos.push(v.x, v.y, v.z); uv.push(e < 0 ? 0 : 1, -len / 7); } if (i < R) { const j = i * 2; ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } }
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); c.add(g, flow()); c.ticks(t => { flow().map.offset.y = (t * 0.42) % 1; });
        c.strip(m.s - 9, m.s + 9, 3, () => [-H, -7.4], () => [H, -7.4], '#6f8a5b');
        for (let i = 0; i < 12; i++) c.P(blob, '#ffffff', m.s + (rnd(i) - 0.5) * 5, -H - 5.5 + rnd(i + 4) * 1.6, -6.6, null, [0.5, 0.35, 0.5]);
        for (const e of [-1, 1]) { const l = e * (H + 0.62); for (let x = -7; x < 7; x += 1) c.P(stone, '#d8cfbd', m.s + x + 0.5, l, 0.42, null, [1.02, 0.84, 0.34]); for (let x = -7; x <= 7; x += 3.5) { c.P(stone, '#c4b9a4', m.s + x, l, 0.62, null, [0.7, 1.24, 0.6]); c.P(rock, '#efe7d6', m.s + x, l, 1.42, null, [0.34, 0.34, 0.34]); } for (let x = -6; x < 7; x += 2) c.P(stone, '#b3a78f', m.s + x, e * (H - 0.1), -0.55, null, [2.15, 1, 0.8]); }
      }
      if (m.kind === 'tunnel') { // a gallery in the rock, open towards the camera: a roof over the first lane, arches across the road
        const u0 = Math.max(a, m.s - m.half), u1 = Math.min(b, m.s + m.half), top = 6.4, over = Math.min(3, H * 0.5);
        if (u1 > u0) { const rockAt = shadeRock(way(m.s), 0), dark = shadeRock(way(m.s), 1).multiplyScalar(0.55); c.strip(u0, u1, 2, s => [-H - 7, top + 2.4], s => [-H - 1.5, top + 1.3 + Math.sin(s * 1.7) * 0.25], hue(5, 0.5)); c.strip(u0, u1, 2, s => [-H - 1.5, top + 1.3 + Math.sin(s * 1.7) * 0.25], s => [-H + over, top + Math.sin(s * 2.3) * 0.2], rockAt); c.strip(u0, u1, 2, s => [-H + over, top + Math.sin(s * 2.3) * 0.2], () => [-H + over - 0.2, top - 1], dark); c.strip(u0, u1, 2, () => [-H - 0.6, top + 1], () => [-H - 0.45, 0], dark); c.veil(u0, u1, '#0d1524', 0.3); }
        for (let x = -m.half; x <= m.half + 0.1; x += 4) { const s = m.s + x; if (s < a || s >= b) continue; c.P(stone, shadeRock(way(s), 1), s, -H - 0.35, 3, null, [0.7, 6, 0.5]); c.P(stone, shadeRock(way(s), 0), s, -H + over / 2 - 0.5, top - 0.4, null, [0.8, 0.7, over + 1]); c.P(stone, shadeRock(way(s), 0), s, H + 0.7, 0.5, null, [0.8, 1.1, 0.7]); }   // nothing ever stands in front of a car
        for (let x = -m.half + 2.5; x < m.half; x += 5) if (m.s + x >= a && m.s + x < b) c.P(blob, '#ffd98a', m.s + x, -H - 0.1, 3.4, null, [0.3, 0.36, 0.3]);
      }
      if (m.kind === 'split') for (let i = 0; i < 9; i++) { const s = m.s + (i / 8 - 0.5) * m.half * 1.2, g = c.gapAt(s); if (s < a || s >= b || g < 2.6) continue; if (i % 3 === 1) tree(s, c.mid + 1.2, 0.1, 0.62, false); else leafy(s, c.mid + 0.8 + rnd(i), 0.35, 0.55 + rnd(i) * 0.35, rnd(i + 3), 0.85, false); }
      if (m.kind === 'split') { // the far lanes go over a stone viaduct, the near ones past its arches
        const edge = s => c.mid - c.gapAt(s) / 2, u0 = Math.max(a, m.s - m.half), u1 = Math.min(b, m.s + m.half);
        if (u1 > u0) { const y = s => c.liftAt(s, true), wide = s => Math.min(0.42, c.gapAt(s) / 5), rail = s => y(s) + Math.min(0.6, y(s) * 0.5); c.strip(u0, u1, 1.5, s => [edge(s) - 0.05, y(s) + 0.02], s => [edge(s) - 0.04, rail(s)], '#d8cbb3', true); c.strip(u0, u1, 1.5, s => [edge(s) - 0.05, rail(s)], s => [edge(s) + wide(s), rail(s)], '#f0e6d2', true); c.strip(u0, u1, 1.5, s => [edge(s) + wide(s), rail(s)], s => [edge(s) + wide(s), -0.1], '#cdbfa6', true); }
        for (let s = Math.ceil(u0 / 2.6) * 2.6; s < u1; s += 2.6) { const h = c.liftAt(s, true); if (h > 1.3) { c.P(stone, '#4b4338', s, edge(s) + 0.4, h * 0.3, null, [1.5, h * 0.6, 0.1], false); c.P(blob, '#4b4338', s, edge(s) + 0.4, h * 0.6, null, [0.75, 0.6, 0.06], false); } }
      }
      if (m.kind === 'split') { const u0 = Math.max(a, m.s - m.half), u1 = Math.min(b, m.s + m.half); if (u1 > u0) c.strip(u0, u1, 1.5, s => [c.mid - c.gapAt(s) / 2 + Math.min(0.5, c.gapAt(s) / 4), 0.02], s => [c.mid + c.gapAt(s) / 2, 0.02], hue(0, 0.6), true); }
    }
  }
};
function shadeRock(h, i) { return new THREE.Color(i % 2 ? '#a9a496' : '#969183').lerp(new THREE.Color('#f2f6f7'), white(h) * 0.7); }
