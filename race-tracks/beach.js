/* race-tracks/beach.js: along the sea, on the sand itself, between posts and painted stones; twice through the stream where it runs
   shallow over the beach (the owner, 25 and 26 Dec 2026: "let it be like shallow enough that they're like just splashing the water
   and going over it"). Surf, boats and paddlers on the far side, palms, huts and parasols. The land and the sea: race-world.js. */
import { THREE, merge, rnd, clamp, lerp, TAU, C, tex, box, mix, slopes, bendsOf, order, ford, ledge, parting, puffs, markers, patch, worldPlace } from '../race-works.js?v=2.1054.0';
import { thing } from '../race-world.js?v=2.1054.0';
import { bird, circling, FOLKS } from '../race-life.js?v=2.1054.0';
const SAND = mix('#ecd09a', '#fae6bb'), WET = C('#cfae78'), REED = mix('#a9ad62', '#c9c480'), SHOAL = mix('#8fd9d2', '#4fc0cd'), SEA = mix('#2fb0c8', '#249cc0'), OPEN = mix('#1f8fbd', '#1b7fb0'), gold = f => clamp((f - 0.4) / 0.5, 0, 1);
/* made in Blender (assets/worlds/kit-beach.bin); without the world's files nothing stands there */
const own = n => () => (thing(n) || new THREE.BoxGeometry(0.001, 0.001, 0.001)).clone(), gull = () => (thing('gull') || bird('#ffffff', '#cdd8e2', '#ffffff', 1.2)).clone();
const kite = (c1, c2) => () => { const L = [], put = (p, col) => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.6, 0.8, 0, 0.6, 0.8, 0, 0.6, 0.8], 3)); L.push({ g: t, col }); };
  put([0, 0.9, 0, -0.85, 0.1, 0, 0, 0.1, 0.12], c1); put([0, 0.9, 0, 0, 0.1, 0.12, 0.85, 0.1, 0], c2); put([-0.85, 0.1, 0, 0, -1.4, 0, 0, 0.1, 0.12], c2); put([0, 0.1, 0.12, 0, -1.4, 0, 0.85, 0.1, 0], c1); for (let i = 0; i < 5; i++) { const x = Math.sin(i * 1.4) * 0.22, y = -1.7 - i * 0.42; put([x - 0.17, y + 0.09, 0, x, y, 0, x - 0.17, y - 0.09, 0], i % 2 ? c1 : c2); put([x + 0.17, y - 0.09, 0, x, y, 0, x + 0.17, y + 0.09, 0], i % 2 ? c1 : c2); } return merge(L); };
let foam = null; const surf = () => { if (!foam) { const t = tex(512, 128, (c, W, H) => { c.clearRect(0, 0, W, H); for (const [y, w, o] of [[0.2, 11, 0.95], [0.5, 6, 0.65], [0.8, 3, 0.4]]) for (let i = 0; i < 260; i++) { const x = i / 260 * W, q = rnd(i + y * 90); c.fillStyle = 'rgba(255,255,255,' + o * (0.4 + 0.6 * q) + ')'; c.beginPath(); c.ellipse(x, H * (y + 0.05 * Math.sin(x / W * TAU * 2 + y * 9) + 0.03 * Math.sin(x / W * TAU * 5) + (q - 0.5) * 0.07), 3 + q * 5, w * (0.25 + q * 0.5), 0, 0, TAU); c.fill(); } }); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; foam = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); } return foam; };
const ROAD = { dirt: true, base: '#dfc08a', rut: '#c39d66', pale: '#f3dcab', specks: ['#cba872', '#fbefd0'], tuft: '#e9d09a', dust: '#ecd6a8' }, LOW = -2.6;
export default {
  id: 'beach', world: true, sky: '#c9ecfb', fog: f => ['#' + mix('#c9ecfb', '#ffe1c0')(gold(f)).getHexString(), 130, 290],
  light: f => ({ sky: '#f6fcff', ground: '#dccf9f', amb: 1.42, sun: '#' + mix('#fff8e6', '#ffd49a')(gold(f)).getHexString(), sunK: 2, at: [6, lerp(12, 8, gold(f)), 9] }),
  road: ROAD,
  /* level where it goes through the stream */
  turn: bendsOf('beach'), climb: (s, c) => { let k = 0; if (c && c.marks) for (const m of c.marks) if (m.kind === 'ford') k = Math.max(k, c.bump(s, m.s, m.half + 2, 6)); return 0.1 * Math.sin(s / 11 + 1) * (1 - k); },
  marks: order(['ford', 'hump', 'split', 'tunnel'], { ford: { half: 6 }, split: { half: 20, gap: 6, high: 3 }, tunnel: { half: 8 }, hump: { half: 5, high: 1 } }, 47),
  kinds: { paddler0: { make: own('paddler0'), move: 'bob' }, paddler1: { make: own('paddler1'), move: 'bob' }, sail0: { make: own('sail0'), move: 'bob' }, sail1: { make: own('sail1'), move: 'bob' }, kite0: { make: kite('#e8414f', '#ffd24a'), move: 'bob' }, kite1: { make: kite('#2f8fe0', '#7be0c8'), move: 'bob' } },
  flyers: [{ make: gull, wings: true, loose: true, n: 10, flock: 5, speed: 3.6, y: 4.4, z: 7, size: 0.85 }],
  air: { n: 20, colors: ['#ffffff'], size: 0.14, wind: [2, 0.25], opacity: 0.55 },
  /* seen from the air: gulls round the lighthouse, people paddling and boats off the shore, kites over the sand */
  over([hx, hz], high, lite) {
    const g = new THREE.Group(), all = [], mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), at = (x, deep) => { let z = 0; while (z > -260 && high(x, z) > LOW - deep) z -= 1.5; return z; };
    const put = (make, x, z, y, size, turn, sway) => { const q = new THREE.Mesh(make(), mat.clone()); q.position.set(x, y, z); q.rotation.y = turn; q.scale.setScalar(size); q.userData.at = [x, y, z, sway]; g.add(q); all.push(q); };
    for (let i = 0; i < (lite ? 6 : 11); i++) { const x = -112 + i * (lite ? 42 : 24) + rnd(i) * 9; put(own('paddler' + i % 2), x, at(x, 1.1) - 3 - rnd(i + 3) * 8, LOW + 0.05, 1.25, rnd(i + 7) * TAU, 1); }
    for (let i = 0; i < 4; i++) { const x = -96 + i * 64 + rnd(i + 20) * 20; put(own('sail' + i % 3), x, at(x, 3.4) - 6 - rnd(i + 23) * 14, LOW + 0.05, 1.35, rnd(i + 27) * TAU, 1); }
    for (let i = 0; i < (lite ? 4 : 7); i++) { const x = -104 + i * 38 + rnd(i + 40) * 14, z = at(x, 0) + 15; put(kite(...(i % 2 ? ['#e8414f', '#ffd24a'] : ['#2f8fe0', '#7be0c8'])), x, z, high(x, z) + 9 + rnd(i + 44) * 5, 1.7, 0.4, 2); }
    const birds = circling(gull, lite ? 6 : 12, i => { const j = Math.floor(i / 3); return j % 2 ? [-20 + j * 26, 13 + j * 2 + i % 3, -58, 17 + (i % 3) * 1.6] : [hx, 15 + j * 2.2 + (i % 3) * 1.2, hz, 13 + j * 3 + (i % 3) * 1.5]; }, 1.5); g.add(birds);
    g.userData.tick = t => { birds.userData.tick(t); all.forEach((q, i) => { const [x, y, z, s] = q.userData.at, r = rnd(i + 60) * 9; q.position.y = y + Math.sin(t * 1.3 + r) * (s > 1 ? 0.6 : 0.09); if (s > 1) q.position.x = x + Math.sin(t * 0.5 + r) * 1.4; q.rotation.z = Math.sin(t * 1.1 + r) * (s > 1 ? 0.16 : 0.05); q.rotation.x = Math.sin(t * 0.9 + r * 2) * 0.05; }); }; g.userData.tick(0); return g;
  },
  piece(L, c) {
    const { a, b, H, k } = c, wet = s => { let q = 0; for (const m of c.marks) if (m.kind === 'ford') q = Math.max(q, c.bump(s, m.s, m.half * 0.8, 3)); return q; };
    // the far side falls gently to the sea, the near one rises into the dunes; the stream has its shallow bed in both
    const land = c.flat((s, d, f) => { const e = Math.max(0, d - 1.4), n = Math.min(1, e / 5) * (Math.sin(s * 0.31 + d * 0.4) * 0.12 + Math.sin(s * 0.13 - d * 0.2) * 0.2); return lerp(f ? -0.1 - Math.pow(clamp((e - 3) / 15, 0, 1), 1.3) * 3.4 + n * 0.6 : e * 0.11 - 0.1 + n * 1.6, -0.34 - (f ? clamp((e - 4) / 14, 0, 1) * 2.9 : 0), wet(s)); });
    slopes(c, [0.7, 1.6, 3, 5, 8, 11, 14, 17, 21], [0.7, 1.6, 2.8, 5, 9, 14, 20], land, (s, d, f, v) => { const n = patch(v.x, v.z, 5), g = patch(v.x, v.z, 7, 7), col = SAND(clamp(n * 1.15, 0, 1)); if (f && d > 11) col.lerp(d > 15.5 ? SHOAL(0.2 + n * 0.4) : WET, clamp((d - 11) / 3, 0, 1)); if (!f && d > 3 && g > 0.52) col.lerp(REED(n), clamp((g - 0.52) * 3, 0, 0.75)); const w = wet(s); if (w > 0.02) col.lerp(WET, w * 0.85); return col; });
    markers(c, { post: '#a5805a', band: ['#2f8fe0', '#fffaf0'], red: '#2f8fe0' });
    if (!c.world) { // the sea: shallow, then deeper; the surf comes in over the sand
      c.strip(a, b, 2, () => [-H - 27, LOW + 0.02], () => [-H - 14.6, LOW + 0.02], (v, s) => SHOAL(clamp((v ? patch(v.x, v.z, 6) : 0.5) * 0.8 + 0.1, 0, 1)), true); c.strip(a, b, 3, () => [-H - 44, LOW], () => [-H - 27, LOW + 0.02], (v, s) => SEA(patch(v.x, v.z, 9)), true); c.strip(a, b, 4, () => [-H - 118, LOW - 0.02], () => [-H - 44, LOW], (v, s) => OPEN(patch(v.x, v.z, 14)), true);
      for (const [l, w] of c.lite ? [[-H - 18.4, 5.4]] : [[-H - 18.4, 5.4], [-H - 26, 3.6]]) c.add(c.ribbon(a, b, 2, () => [l, LOW + 0.08], () => [l + w, LOW + 0.08], s => [s / 18, 1, 0], true), surf()); c.ticks(t => { surf().map.offset.set(t * 0.008, 0.13 * Math.sin(t * 0.8)); }); }
    const spot = (i, f, lo, hi) => { const s = a + rnd(i * 3.1 + a) * (b - a), d = lo + rnd(i * 5.3 + a + 9) * (hi - lo); return [s, (f ? -1 : 1) * (H + d), land(s, d, f), d]; }, ok = (s, r = 0) => !c.near(s, 'ford', 2.8 + r), q = ((k % 3) + 3) % 3;
    if (!c.world) { const got = [], stand = (n, i, f, lo, hi, r, k0, k1, sink = 0.06, turn = i * 2.4) => { const [s, l, y] = spot(i, f, lo, hi); if (!ok(s, r) || c.near(s, 'tunnel', 3) && f && l > -H - 12 || got.some(g => Math.hypot(g[0] - s, g[1] - l) < g[2] + r)) return null; got.push([s, l, r]); c.kit(n, s, l, y - sink, turn, k0 + rnd(i + a) * (k1 - k0)); return [s, l, y]; };
      if (ok(a + 8, 5) && c.fits(a + 7.6, H + 6, 4)) for (let i = 0; i < 3; i++) { got.push([a + 4.6 + i * 3.1, H + 6, 2]); c.kit('hut' + (i + q) % 3, a + 4.6 + i * 3.1, H + 6, land(a + 5, 6, 0) - 0.05, Math.PI, 1); }
      for (let i = 0; i < 5; i++) stand(i % 3 ? 'palm' : 'palm2', i, 1, 2.8, 5.6, 1.6, 0.7, 0.95, 0.1); for (let i = 0; i < (c.lite ? 3 : 5); i++) { const p = stand('parasol' + (i + k + 80) % 4, i + 20, 1, 6.4, 10.5, 1.9, 0.95, 1.1, 0, (rnd(i) - 0.5) * 0.4); if (p && i % 2 && ok(p[0] - 1.5, 2.4)) c.live(FOLKS[(i + k + 60) % 6], p[0] - 1.5, p[1] + 0.7, p[2], 0.4, 0.95); }
      stand('palm', 41, 0, 9, 14, 2, 0.8, 1); for (let i = 0; i < (c.lite ? 8 : 15); i++) stand('marram', i + 60, 0, 2.2, 14, 0.6, 0.7, 1.25, 0.05); for (let i = 0; i < 4; i++) stand(i % 2 ? 'hibiscus' : 'searock', i + 90, 0, 2.8, 12, 0.9, 0.55, 0.95); if (q === 1) stand('driftwood', 98, 1, 3, 9, 1.4, 0.9, 1.2, 0.02); }
    for (let i = 0; i < 3; i++) { const [s, l, y] = spot(i + 120, i % 2, 1.5, 2.6); if (ok(s) && !(i % 2)) c.kit('marram', s, l, y - 0.03, i, 0.6 + rnd(i) * 0.3); }
    if (!c.world) { c.live('paddler' + (q % 2), a + 7 + rnd(a) * 5, -H - 23.5, LOW + 0.05, 0.3, 1.2); if (q) c.live('paddler' + ((q + 1) % 2), a + 18, -H - 27, LOW + 0.05, -0.4, 1.2); c.live('sail' + (q % 2), a + 10 + rnd(a + 2) * 8, -H - 38 - rnd(a) * 8, LOW, 0.2, 1.3); c.live('kite' + (q % 2), [15, 4, 22, 0].map(q => a + q).find(s => !c.near(s, 'ford', 4)) || a, -H - 11, 2.2 + rnd(a) * 1.5, 0, 1.2); }
    for (const m of c.marks) {
      if (m.kind === 'ford') ford(c, m, { far: 19.6, sea: -LOW });
      if (m.kind === 'tunnel') ledge(c, m, { shade: '#17303f' });
      if (m.kind === 'split') parting(c, m, { floor: (v, s) => SAND(patch(v.x, v.z, 3)), wall: '#e6d3a8', cap: '#fbf3dd', arch: '#7d6a4c', dress: (s, l, i) => c.kit(i % 3 === 1 ? 'hibiscus' : 'marram', s, l, 0, i * 2, i % 3 === 1 ? 0.6 : 0.85, false) });
    }
  },
  /* at the start line the bay lies open behind the cars: the lighthouse, the surf, boats out to the islands */
  line(o) {
    const e = gold(o.from), X = (a, b) => '#' + mix(a, b)(e).getHexString();
    return worldPlace(o, 'beach', { sky: [[0, X('#2f93e2', '#4f86cf')], [0.5, X('#93d4f5', '#ffc58f')], [0.87, X('#dff3fa', '#ffe6b8')], [1, X('#e2f4f9', '#ffdca8')]], paint: puffs('rgba(255,255,255,.8)', 12, 0.3, 0.44), haze: X('#d9eff6', '#fbe0bf'), land: '#f5e2ae', road: this.road, light: { from: [9, 14, 12], sky: '#f6fcff', ground: '#dccf9f', amb: 1.42, key: X('#fff8e6', '#ffd49a'), keyK: 2.2 } }, (L, g, w) => {
      const side = i => i % 2 ? 1 : -1; for (let i = 0; i < (o.lite ? 10 : 14); i++) w.kit(i % 3 ? 'palm' : 'palm2', side(i) * (19.5 + rnd(i) * 9), 3 - i * 2.3, 1.25 + rnd(i) * 0.4, i * 2.4);
      for (let i = 0; i < 6; i++) w.kit('hut' + i % 3, -(24.5 + (i % 2) * 0.4), -1 - i * 3.6, 1.35, Math.PI / 2 - 0.35 + rnd(i) * 0.2); for (let i = 0; i < 12; i++) w.kit('parasol' + i % 4, side(i) * (17.6 + rnd(i + 5) * 3) + (i % 2 ? 6 * rnd(i) : 0), 5 - i * 3, 1.35, side(i) > 0 ? 0.5 : 2.4);
      for (let i = 0; i < (o.lite ? 26 : 50); i++) w.kit('marram', side(i) * (16.2 + Math.pow(rnd(i + 200), 1.4) * 24), 8 - rnd(i + 260) * 36, 0.9 + rnd(i) * 0.6, i);
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), all = []; for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(kite(...(i % 2 ? ['#e8414f', '#ffd24a'] : ['#2f8fe0', '#7be0c8']))(), mat); q.position.set((i - 1.5) * 14 + 4, 13 + rnd(i) * 5, -40); q.scale.setScalar(1.9); g.add(q); all.push(q); }
      const up = circling(gull, 6, i => [(i < 3 ? -12 : 13), 10 + (i % 3) * 0.9, -28, 10 + (i % 3) * 1.2], 1.3); g.add(up);
      return t => { up.userData.tick(t); all.forEach((q, i) => { q.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.16; q.position.x = (i - 1.5) * 14 + 4 + Math.sin(t * 0.5 + i) * 1.3; }); };
    });
  },
  flat: { road: '#d9b981' }
};
