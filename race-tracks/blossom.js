/* race-tracks/blossom.js: a valley of cherry trees and tiled roofs, driven on the earth path itself between posts and pale stones: a palace
   in its courtyard, villages, rice in steps, a river under wooden bridges, people in hanbok, magpies, petals over all of it (the owner,
   25 and 26 Dec 2026: "cherry blossom petals flying across the screen", tracks "on the ground itself"). The land: race-world.js. */
import { THREE, P, merge, rnd, clamp, lerp, TAU, ball, cyl, box, pole, mix, slopes, gully, bendsOf, order, DEEP, bridge, parting, puffs, markers, patch, worldPlace } from '../race-works.js?v=2.1165.0';
import { thing } from '../race-world.js?v=2.1165.0';
import { bird, circling } from '../race-life.js?v=2.1165.0';
const GRASS = mix('#63a04c', '#9bcb68'), FALLEN = mix('#f09fbd', '#ffdbe7'), PATH = mix('#cdb48a', '#e2cfa8'), dusk = f => clamp((f - 0.45) / 0.45, 0, 1), wood = '#a23b2c';
/* made in Blender (assets/worlds/kit-blossom.bin); without the world's files nothing stands there */
const own = n => () => (thing(n) || new THREE.BoxGeometry(0.001, 0.001, 0.001)).clone(), magpie = () => (thing('magpie0') || bird('#23262e', '#f4f6fa', '#2f4f8a', 1)).clone();
const lantern = col => () => { const L = []; P(L, ball, col, [0, 0, 0], undefined, [0.34, 0.42, 0.34]); for (const y of [-0.36, 0.36]) P(L, cyl, '#5b3a2a', [0, y, 0], undefined, [0.18, 0.08, 0.18]); P(L, box, '#ffd24a', [0, -0.62, 0], undefined, [0.06, 0.4, 0.06]); return merge(L); };
const petal = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 0.42, 0.05, 0.12, 0.16, 0.5, 0, 0, 0.36, 0, -0.16, 0.5, 0, -0.42, 0.05, 0.12], 3)); g.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 5, 3, 4, 5]); return g; };
const ROAD = { dirt: true, base: '#c0a070', rut: '#99784f', pale: '#dcc398', specks: ['#a98757', '#f6c3d4'], tuft: '#8fb962', dust: '#dcc7a2' };
export default {
  id: 'blossom', world: true, sky: f => '#' + mix('#dff1fa', '#f4c9d4')(dusk(f)).getHexString(), fog: f => ['#' + mix('#f3e8f0', '#e9b3c6')(dusk(f)).getHexString(), 105, 240],
  light: f => ({ sky: '#fff8fb', ground: '#b9c79a', amb: lerp(1.5, 1.35, dusk(f)), sun: '#' + mix('#fff6e6', '#ffc79e')(dusk(f)).getHexString(), sunK: 1.95, at: [6, lerp(12, 8, dusk(f)), 8] }),
  road: ROAD,
  turn: bendsOf('blossom'), climb: s => 0.09 * Math.sin(s / 12 + 0.5),
  marks: order(['bridge', 'split', 'hump', 'tunnel'], { bridge: { half: 8 }, split: { half: 20, gap: 7, high: 2.6 }, tunnel: { half: 7 }, hump: { half: 5, high: 1.1 } }, 47),
  kinds: Object.fromEntries([0, 1, 2, 3].map(i => ['guest' + i, { make: own('guest' + i), move: 'cheer' }]).concat([['lamp0', { make: lantern('#ff6f61'), move: 'sway', glow: true }], ['lamp1', { make: lantern('#ffc95c'), move: 'sway', glow: true }]])),
  flyers: [{ make: magpie, wings: true, loose: true, n: 6, flock: 3, speed: 4.2, y: 4.2, z: 5, size: 0.8 }],
  air: { n: 170, make: petal, colors: ['#ffc2d6', '#ffdbe7', '#ff9fbf', '#ffffff'], size: 0.46, wind: [3.4, 0.8], opacity: 0.95 },
  /* seen from the air: magpies round the palace, petals drifting down the whole valley */
  over([hx, hz], high, lite) {
    const g = new THREE.Group(), up = circling(magpie, lite ? 4 : 8, i => [hx + (i % 2 ? 9 : -12), 15 + (i % 4) * 1.6, hz - 6, 9 + (i % 3) * 3], 1.1), n = lite ? 240 : 560, im = new THREE.InstancedMesh(petal(), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), n), d = new THREE.Object3D(), c = new THREE.Color(); im.frustumCulled = false; for (let i = 0; i < n; i++) im.setColorAt(i, c.set(['#ffc2d6', '#ffdbe7', '#ff9fbf', '#ffffff'][i % 4])); g.add(up, im);
    g.userData.tick = t => { up.userData.tick(t); const w = t * 2.2 + 2 * Math.sin(t * 0.4); for (let i = 0; i < n; i++) { const r = rnd(i), r2 = rnd(i + 700), r3 = rnd(i + 1400); d.position.set(((r * 190 + w * (0.7 + r2 * 0.6)) % 190) - 40, 24 - ((r3 * 25 + t * 0.9 * (0.7 + r * 0.6)) % 25), -118 + r2 * 150 + Math.sin(t * 0.7 + r * 9) * 1.5); d.rotation.set(t * (1 + r) + r * 9, t * (0.8 + r2), r3 * 9); d.scale.setScalar(0.34 + r * 0.2); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; }; g.userData.tick(0); return g;
  },
  piece(L, c) {
    const { a, b, H, k } = c, cut = gully(c), q = ((k % 3) + 3) % 3, m = a + 12, land = c.flat((s, d, f) => { const e = Math.max(0, d - 1.4); return lerp(Math.min(1, e / 5) * (Math.sin(s * 0.17 + d * 0.2) * 0.35 + Math.sin(s * 0.07) * 0.45) + (f ? Math.max(0, e - 9) * 0.34 : -e * 0.1) - 0.1, -DEEP, cut(s)); });
    slopes(c, [0.7, 1.6, 2.8, 4.5, 7, 10, 14, 19, 26, 34], [0.7, 1.6, 2.8, 5, 9, 14, 20], land, (s, d, f, v) => { const n = patch(v.x, v.z, 5), g = patch(v.x, v.z, 8, 7), w = cut(s), col = GRASS(clamp(n * 1.1, 0, 1)); col.lerp(FALLEN(n), clamp((g - 0.36) * 2.4, 0, 0.72) * (d < 16 ? 1 : 0.5)); if (w > 0.02) col.lerp(PATH(n), w * 0.8); return col; });
    markers(c, { post: '#7c4a30', band: [wood, '#fffaf0'], red: '#e58aae' });
    const spot = (i, f, lo, hi) => { const s = a + rnd(i * 3.1 + a) * (b - a), d = lo + rnd(i * 5.3 + a + 9) * (hi - lo); return [s, (f ? -1 : 1) * (H + d), land(s, d, f), d]; }, ok = s => cut(s) < 0.05;
    if (!c.world) { // what stands here, one clear of the other
      const got = [], stand = (n, i, f, lo, hi, r, k0, k1, sink = 0.08, turn = i * 2.4) => { const [s, l, y] = spot(i, f, lo, hi); if (!ok(s) || c.near(s, 'tunnel', 3) && f && l > -H - 12 || got.some(g => Math.hypot(g[0] - s, g[1] - l) < g[2] + r)) return; got.push([s, l, r]); c.kit(n, s, l, y - sink, turn, k0 + rnd(i + a) * (k1 - k0)); };
      const home = (n, s, d, r) => { if (ok(s) && !c.near(s, 'tunnel', 8) && !c.near(s, 'bridge', 5) && c.fits(s, -H - d, 5)) { got.push([s, -H - d, r]); c.note(s, -H - d + 3, 2.4); c.kit(n, s, -H - d, land(s, d, 1) - 0.05, 0, 1); return true; } };
      if (q === 1) home('hanok', m, 10.5, 5.2); if (q === 2 && home('hanok2', a + 6, 12, 4.2)) for (let i = 0; i < 3; i++) { const s = a + 12.6 + i * 3.1; if (ok(s) && !c.near(s, 'tunnel', 4)) { got.push([s, -H - 8, 1.7]); c.kit('tilewall', s, -H - 8, land(s, 8, 1) - 0.05, 0, 1); } }
      if (q === 0 && !c.near(m, 'tunnel', 8)) for (const e of [-1, 1]) { const s = m + e * 4; if (ok(s)) { got.push([s, -H - 3.4, 0.7]); c.kit('stonelamp', s, -H - 3.4, land(s, 3.4, 1) - 0.05, 0, 1.15); } }
      for (let i = 0; i < (c.lite ? 6 : 9); i++) stand(i % 2 ? 'cherry' : 'cherry2', i, 1, 4.6, 17, 1.9, 0.85, 1.25); for (let i = 0; i < 3; i++) stand('pine', i + 20, 1, 13, 22, 1.6, 0.9, 1.25); for (let i = 0; i < 2; i++) stand('cherry', i + 30, 0, 9, 15, 2, 0.7, 0.85, 0.3);
      for (let i = 0; i < (c.lite ? 6 : 11); i++) stand(i % 2 ? 'azalea' : 'azalea2', i + 60, i % 3 > 0, 2.4, 12, 0.8, 0.8, 1.3, 0.05); for (let i = 0; i < 3; i++) stand(i % 2 ? 'rock' : 'rock1', i + 90, i % 2, 2.6, 11, 0.9, 0.35, 0.8); }
    for (let i = 0; i < 3; i++) { const s = a + 4 + i * 8; if (!ok(s) || c.near(s, 'tunnel', 3) || c.near(s, 'bridge', 3)) continue; c.P(pole, wood, s, -H - 1.95, 1.5, null, [0.15, 3.1, 0.15]); c.P(box, wood, s, -H - 1.55, 2.98, null, [0.12, 0.12, 1.1]); c.live('lamp' + ((i + k + 60) % 2), s, -H - 1.15, 2.36, 0, 0.9); }
    if (c.world && ok(a + 6) && ok(a + 21)) c.note(a + 14, -H - 2.9, 1.3);
    for (let i = 0; i < 4; i++) { const s = a + 5.9 + i * 5 + rnd(i + a) * 1.6; if (ok(s) && Math.abs((s - a - 4) % 8) > 0.9 && !c.near(s, 'tunnel', 3) && !c.near(s, 'bridge', 3)) c.live('guest' + ((i + k + 80) % 4), s, -H - 2.7 - rnd(i * 2 + a) * 0.5, land(s, 2.9, 1), (rnd(i + a) - 0.5) * 0.9, 1.15); }
    for (const w of c.marks) {
      if (w.kind === 'bridge') bridge(c, w, { water: '#4b98b0', wall: wood, rail: true, post: wood, knob: '#e2a13a', under: '#7f3426' });
      if (w.kind === 'tunnel') c.raw(() => { const u0 = Math.max(a, w.s - w.half), u1 = Math.min(b, w.s + w.half); if (u1 > u0) c.veil(u0, u1, '#2a1c24', 0.26); if (w.s >= a && w.s < b) { c.kit(c.world ? 'corridor' : 'cloister', w.s, c.world ? 0 : -H - 3 + Math.min(3, H * 0.5), 0, 0, [w.half / 7, 1, 1], false); for (const x of [-5.1, -1.7, 1.7, 5.1]) for (const e of c.world ? [-1, 1] : [-1]) c.shine(ball, '#ffc95c', w.s + x * w.half / 7, e * (H + 0.5), 4.4, null, [0.3, 0.38, 0.3]); } });   // a covered way with a tiled roof
      if (w.kind === 'split') parting(c, w, { floor: (v, s) => GRASS(patch(v.x, v.z, 3)).lerp(FALLEN(0.5), 0.35), wall: '#cbbfae', cap: '#efe6d6', arch: '#6b5a52', dress: (s, l, i) => c.kit(['azalea', 'cherry', 'azalea2', 'stonelamp'][i % 4], s, l, 0, i * 2, [0.9, 0.62, 1, 0.9][i % 4], false) });
    }
  },
  /* at the start line the way leads on to the palace, its trees and the mountains behind */
  line(o) {
    const e = dusk(o.from), X = (a, b) => '#' + mix(a, b)(e).getHexString();
    return worldPlace(o, 'blossom', { sky: [[0, X('#7cc0ea', '#7a78b8')], [0.55, X('#cfe9f6', '#f0a9b8')], [0.9, X('#fdeef4', '#ffd6bd')], [1, X('#fbe4ec', '#ffd0b8')]], paint: puffs('rgba(255,255,255,.75)', 12, 0.28, 0.43), haze: X('#e6e4ee', '#efc0c6'), land: '#7fb768', road: this.road, light: { from: [9, lerp(14, 9, e), 12], sky: '#fff8fb', ground: '#b9c79a', amb: 1.45, key: X('#fff6e6', '#ffc79e'), keyK: 2.1 } }, (L, g, w) => {
      const side = i => i % 2 ? 1 : -1; for (let i = 0; i < (o.lite ? 9 : 22); i++) w.kit(i % 4 < 2 ? 'cherry' : 'cherry2', side(i) * (20.5 + rnd(i) * (4 + i * 0.9)), 4 - i * 2.1, 1.3 + rnd(i) * 0.5, i * 2.4); for (let i = 0; i < 6; i++) w.kit('stonelamp', side(i) * 16.9, -2 - Math.floor(i / 2) * 9, 1.6, 0); for (let i = 0; i < (o.lite ? 6 : 18); i++) w.kit(i % 4 < 2 ? 'azalea' : 'azalea2', side(i) * (17.4 + rnd(i + 5) * 2.2), 5 - i * 2 - rnd(i), 1.2 + rnd(i) * 0.5, i);
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), lit = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), lamps = [], all = [];
      for (let i = 0; i < 8; i++) { const x = side(i) * 15.9, z = 6 - Math.floor(i / 2) * 9; P(L, pole, wood, [x, 2, z], undefined, [0.2, 4, 0.2]); const q = new THREE.Mesh(lantern(i % 4 < 2 ? '#ff6f61' : '#ffc95c')(), lit); q.position.set(x * 0.965, 3.3, z); q.scale.setScalar(1.5); g.add(q); lamps.push(q); }
      for (let i = 0; i < (o.lite ? 6 : 10); i++) { const q = new THREE.Mesh(own('guest' + i % 4)(), m); q.position.set(side(i) * (18.6 + rnd(i) * 1.2), 0, 1.6 - i * 3.1); q.rotation.y = side(i) * -0.6; q.scale.setScalar(1.35); g.add(q); all.push(q); }
      const n = o.lite ? 90 : 170, im = new THREE.InstancedMesh(petal(), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: false }), n), d = new THREE.Object3D(), col = new THREE.Color(); im.frustumCulled = false; for (let i = 0; i < n; i++) im.setColorAt(i, col.set(['#ffc2d6', '#ffdbe7', '#ff9fbf', '#ffffff'][i % 4])); g.add(im);
      return t => { lamps.forEach((q, i) => { q.rotation.z = Math.sin(t * 1.6 + i) * 0.08; }); all.forEach((q, i) => { q.position.y = Math.abs(Math.sin(t * (4 + rnd(i)) + i)) * 0.22; }); const w = t + 1.6 * Math.sin(t * 0.42); for (let i = 0; i < n; i++) { const r = rnd(i), r2 = rnd(i + 300), r3 = rnd(i + 600), W = 52; d.position.set(((r * W + w * 3 * (0.7 + r2 * 0.6)) % W + W) % W - W / 2, 13 - ((r3 * 13 + t * 0.75 * (0.7 + r * 0.6)) % 13), -32 + r2 * 34); d.rotation.set(t * (1 + r) + r * 9, t * (0.8 + r2), r3 * 9); d.scale.setScalar(0.26 + r * 0.16); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; };
    });
  },
  flat: { road: '#b99866' }
};
