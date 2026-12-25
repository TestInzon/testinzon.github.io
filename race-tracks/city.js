/* race-tracks/city.js: a road high above a city at night. Neon along the kerbs,
   towers whose windows light up, trains, long bridges on cables, people waving
   from the footbridges. No real buildings, no names on the signs. */
import { THREE, P, merge, glow, rnd, clamp, lerp, HP, TAU, C, tex, box, ball, rock, cyl, cone, pole, mix, speck, slopes, gully, bendsOf, order, bridge, gallery, parting, leaves, startPlace, puffs, beside } from '../race-works.js?v=2.396.0';
import { FOLKS } from '../race-life.js?v=2.396.0';
const NEON = ['#ff4fa3', '#35e0ff', '#ffd23f', '#8b6bff', '#4dffa6'], WALL = ['#2b2f58', '#33285c', '#223a5e', '#3b2a55', '#263260'], deep = f => clamp(f / 0.6, 0, 1);
/* walls full of windows, warm and cool; a few change now and then */
const W = 128, Hh = 256; let wall = [];
function windows(i) { if (!wall[i]) { const t = tex(W, Hh, (c, w, h) => { c.fillStyle = WALL[i]; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const r = rnd(x * 13 + y * 7 + i * 31); c.fillStyle = r > 0.52 ? ['#ffe09a', '#ffc56b', '#bfe6ff', '#fff3cf'][Math.floor(r * 40) % 4] : 'rgba(10,12,34,.55)'; c.fillRect(x * 16 + 3, y * 16 + 4, 10, 8); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; wall[i] = new THREE.MeshBasicMaterial({ map: t }); } return wall[i]; }
/* a tower: a box with windows on its sides, as many as its size needs */
const tower = (() => { const g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv; return (w, h, d) => { const q = g.clone(), u = q.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4), top = f === 2 || f === 3; u.setXY(i, top ? 0.01 : uv.getX(i) * Math.max(1, Math.round((f < 2 ? d : w) / 1.1)) / 8, top ? 0.01 : uv.getY(i) * Math.max(1, Math.round(h / 1.3)) / 16); } return q.scale(w, h, d); }; })();
const train = () => { const L = []; for (let i = 0; i < 4; i++) { P(L, box, '#8f9ad6', [i * 4.3, 0, 0], undefined, [4.1, 1.5, 1.4]); P(L, box, '#35e0ff', [i * 4.3, -0.45, 0.02], undefined, [4.12, 0.16, 1.42]); for (let j = 0; j < 5; j++) P(L, box, '#ffe9a8', [i * 4.3 - 1.5 + j * 0.76, 0.2, 0], undefined, [0.55, 0.55, 1.44]); } return merge(L); };
const lights = () => { const L = []; for (let i = 0; i < 6; i++) { P(L, ball, i % 2 ? '#ff5b4d' : '#fff3c4', [i * 4 + rnd(i) * 2, 0, i % 2 ? 1.1 : 0], undefined, [0.42, 0.2, 0.2]); } return merge(L); };
const SIGN = [L => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + HP; P(L, cone, '#ffd23f', [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0], [0, 0, a - HP], [0.42, 0.85, 0.12]); } P(L, cyl, '#ffd23f', [0, 0, 0], [HP, 0, 0], [0.55, 0.12, 0.55]); }, L => { for (const x of [-0.35, 0.35]) P(L, ball, '#ff4fa3', [x, 0.25, 0], undefined, [0.48, 0.48, 0.12]); P(L, cone, '#ff4fa3', [0, -0.42, 0], [Math.PI, 0, 0], [0.76, 1.05, 0.13]); }, L => { P(L, ball, '#35e0ff', [0, 0, 0], undefined, [0.85, 0.45, 0.12]); P(L, cone, '#35e0ff', [-0.95, 0, 0], [0, 0, -HP], [0.42, 0.55, 0.1]); P(L, ball, '#0f1a3c', [0.45, 0.12, 0.08], undefined, [0.09, 0.09, 0.09]); }, L => { P(L, new THREE.TorusGeometry(0.7, 0.12, 6, 20), '#4dffa6'); P(L, cone, '#4dffa6', [0, -0.05, 0], undefined, [0.4, 0.7, 0.1]); }];
const sign = i => () => { const L = []; SIGN[i](L); return merge(L); };
export default {
  id: 'city', sky: '#141a44', fog: ['#1f2458', 95, 230], light: { sky: '#cfd8ff', ground: '#6a5aa8', amb: 1.75, sun: '#dfe4ff', sunK: 1.5, at: [5, 12, 9] },
  road: { base: '#3a3f5c', specks: ['#444a6a', '#33374f'] }, kerb: ['#ff4fa3', '#35e0ff'],
  turn: bendsOf('city'), climb: s => 0.1 * Math.sin(s / 12.5),
  marks: order(['split', 'tunnel', 'bridge', 'hump'], { bridge: { half: 11 }, split: { half: 22, gap: 6.5, high: 3.6 }, tunnel: { half: 10 }, hump: { half: 5, high: 1.2 } }, 50),
  kinds: Object.fromEntries([0, 1, 2, 3].map(i => ['sign' + i, { make: sign(i), move: 'sway', glow: true }])),
  flyers: [{ make: train, n: 1, speed: 11, y: -1.4, z: 13.5, size: 1, glow: true, level: true }, { make: lights, n: 3, speed: 6, y: -8.4, z: 16, size: 1, glow: true, level: true }, { make: lights, n: 3, speed: 5, y: -8.4, z: 19, size: 1, back: true, glow: true, level: true }],
  air: { n: 34, colors: ['#ffd7f0', '#bdf2ff', '#fff0b8'], size: 0.1, wind: [0.5, -0.25], opacity: 0.75 },
  piece(L, c) {
    const { a, b, H, k } = c, v = new THREE.Vector3(), DOWN = -9, G = (s, l) => c.lay(s, l, DOWN);   // G: the city's floor
    // the city's floor far below, with lit streets
    if (!c.map) c.strip(a, b, 6, () => [-H - 60, DOWN], () => [-H - 0.4, DOWN], '#1a1f48', true); if (!c.map) c.strip(a, b, 6, () => [H + 0.4, DOWN], () => [H + 40, DOWN], '#1a1f48', true); for (const l of [-H - 8.4, H + 7]) c.strip(a, b, 6, s => [l - 1.6, G(s, l - 1.6) + 0.05], s => [l + 1.6, G(s, l + 1.6) + 0.05], '#2c3166', true);
    for (let i = 0; i < 6; i++) if (c.fits(a + 2 + i * 4, -H - 6.4, 1)) c.shine(ball, i % 2 ? '#ffd98a' : '#ff9ecb', a + 2 + i * 4, -H - 6.4, G(a + 2 + i * 4, -H - 6.4) + 0.9, null, [0.22, 0.22, 0.22], false);
    // the deck: a lit edge and a slab under the road
    for (const e of [-1, 1]) { c.strip(a, b, 2, () => [e * (H + 0.42), -1.1], () => [e * (H + 0.42) + (e > 0 ? 0.01 : -0.01), 0.02], '#4a4f86', false); }
    for (let s = a + 1; s < b; s += 2) for (const e of [-1, 1]) c.shine(box, NEON[(Math.floor((s + 600) / 8) + (e > 0 ? 1 : 0)) % 2], s, e * (H + 0.62), 0.5, null, [1.7, 0.1, 0.1]), c.P(box, '#59609c', s, e * (H + 0.62), 0.24, null, [0.12, 0.5, 0.12]);
    for (let s = a + 6; s < b; s += 12) if (!c.marks.some(m => m.over && Math.abs(m.s - s) < 12)) { const h = c.map ? c.high(s) + 7.9 : 7.8; c.P(box, '#363b70', s, -H * 0.2, -1.2 - h / 2, null, [1.6, h, 3], false); }
    // towers: near ones low, far ones high, none ever in front of a car
    const put = (i, w, h, d, s, l, base) => { if (!c.fits(s, l, w)) return false; base = G(s, l); c.at(s, l, base + h / 2, v, true); const g = tower(w, h, d), m = new THREE.Matrix4().makeRotationY(c.turned(s)).setPosition(v); g.applyMatrix4(m); (T[i] = T[i] || []).push(g); return true; }, T = {};
    for (let i = 0; i < 4; i++) { const s = a + 3 + i * 6, r = rnd(i * 7 + a), h = 8 + r * 6; if (put(Math.floor(r * 50) % 5, 4.6, h, 4.4, s, -H - 13.2 - rnd(i + a) * 1.5) && r > 0.45) { c.P(box, '#6d73b8', s, -H - 13.2 - rnd(i + a) * 1.5, G(s, -H - 13.2) + h + 0.15, null, [4.8, 0.3, 4.6], false); c.live('sign' + ((i + k + 80) % 4), s, -H - 11.4, h + G(s, -H - 11.4) + 1.5, 0, 1.15); } }
    for (let i = 0; i < 4; i++) { const s = a + 2 + i * 6 + rnd(i) * 2, h = 14 + rnd(i * 3 + a) * 15; const l = -H - 23 - rnd(i + a) * 6; if (put((i + k + 80) % 5, 5.2, h, 5, s, l)) c.shine(ball, '#ff5b5b', s, l, G(s, l) + h + 0.2, null, [0.22, 0.22, 0.22], false); }
    for (let i = 0; i < 3; i++) { const s = a + 4 + i * 8, h = 3.5 + rnd(i + a) * 3; const l = H + 9 + rnd(i) * 4; if (!put((i + k + 81) % 5, 5.4, h, 5, s, l)) continue; const y = G(s, l) + h; c.P(box, '#4a7a5c', s, l, y + 0.12, null, [4, 0.24, 3.4], false); for (let j = 0; j < 3; j++) c.P(ball, '#5fae6a', s - 1.2 + j * 1.2, l, y + 0.6, null, [0.5, 0.45, 0.5], false); }
    for (const i in T) { const g = join(T[i]); T[i].forEach(q => q.dispose()); c.add(g, windows(+i)); }
    // the train's rails
    if (!c.map) c.strip(a, b, 3, () => [-H - 9.6, -2.5], () => [-H - 7.4, -2.5], '#3c4280', true); if (!c.map) for (let s = a + 4; s < b; s += 8) c.P(box, '#2f346a', s, -H - 8.5, -5.8, null, [0.8, 6.4, 0.8], false);
    // a balcony of people at the roadside
    if (((k % 2) + 2) % 2 === 0) { const s = a + 12; if (!c.near(s, 'tunnel', 6) && c.fits(s, -H - 3.4, 6)) { c.note(s, -H - 3, 1.2); c.P(box, '#5a5fa6', s, -H - 2.3, -0.2, null, [9.5, 0.35, 2.6]); c.shine(box, '#ffd23f', s, -H - 0.98, 0.02, null, [9.5, 0.12, 0.1]); for (let i = 0; i < 6; i++) c.live(FOLKS[(i + k + 60) % 6], s - 3.9 + i * 1.55, -H - 2 - rnd(i + a), 0, (rnd(i) - 0.5) * 0.7, 0.95); } }
    for (const m of c.marks) { const u0 = Math.max(a, m.s - m.half), u1 = Math.min(b, m.s + m.half);
      if (m.kind === 'bridge' && u1 > u0) { // hung on cables from two pylons on the far side
        for (const x of [-m.half * (m.over ? 0.95 : 0.55), m.half * (m.over ? 0.95 : 0.55)]) { const s = m.s + x, foot = c.map ? c.high(s) + 9.2 : 9; if (s < a || s >= b) continue; c.P(box, '#7a80d0', s, -H - 1.5, (12 - foot) / 2, null, [0.8, 12 + foot, 0.8], false); c.shine(ball, '#ffffff', s, -H - 1.5, 12.4, null, [0.5, 0.5, 0.5]); for (let i = 1; i < 6; i++) for (const e of [-1, 1]) { const q = i * 2.1 * e, h = 11.5 - i * 0.6; const l = Math.hypot(q, h); c.shine(pole, i % 2 ? '#8fe9ff' : '#ff9ccd', s + q / 2, -H - 1.1, h / 2, [0, 0, Math.atan2(q, h)], [0.09, l, 0.09]); } } }
      if (m.kind === 'tunnel') { gallery(c, m, { roof: '#39407c', hill: '#2c3268', edge: '#ff4fa3', wall: '#2a2f62', post: '#454c92', shade: '#1a0f3a', lamp: '#8fe9ff' }); for (let s = Math.ceil(u0 / 2) * 2; s < u1; s += 2) c.shine(box, NEON[(Math.floor((s + 600) / 2)) % 5], s, -H - 0.3, 5.2, null, [1.2, 0.16, 0.1]); }
      if (m.kind === 'split') { parting(c, m, { floor: '#232858', wall: '#4a4f92', cap: '#8f95e0', arch: '#1b1f4a', dress: (s, l, i) => { if (i % 2) c.P(cyl, '#5a5fa6', s, l + 0.3, 0.3, null, [0.5, 0.6, 0.5], false), c.P(ball, '#5fae6a', s, l + 0.3, 0.9, null, [0.7, 0.6, 0.7], false); } }); for (let s = Math.ceil(u0 / 2) * 2; s < u1; s += 2) { const g = c.gapAt(s), y = c.liftAt(s, true); if (g > 1 && y > 0.4) c.shine(box, '#ffd23f', s, c.mid - g / 2 + 0.3, y + 0.62, null, [1.6, 0.09, 0.09], false); } }
    }
  },
  line(o) {
    return startPlace(o, { sky: [[0, '#0b1036'], [0.55, '#2a2a72'], [0.88, '#8a4fa0'], [1, '#e2769a']], paint: (c, W, H) => { for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + rnd(i) * 0.6) + ')'; const r = 0.7 + rnd(i + 5) * 1.1; c.beginPath(); c.arc(rnd(i + 9) * W, rnd(i + 70) * H * 0.4, r, 0, TAU); c.fill(); } c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(W * 0.33, H * 0.2, 17, 0, TAU); c.fill(); }, land: '#23285c', road: this.road, kerb: this.kerb, light: { bg: '#141a44', fog: ['#3a2f70'], reach: [90, 330], from: [9, 14, 12], sky: '#dfe4ff', ground: '#6a5aa8', amb: 1.6, key: '#f0f0ff', keyK: 1.9 } }, (L, g, S) => {
      const T = {}, m = new THREE.Matrix4(), put = (i, w, h, d, x, z) => { const q = tower(w, h, d); q.applyMatrix4(m.makeTranslation(x, h / 2, z)); (T[i] = T[i] || []).push(q); };
      for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 5.4 + rnd(i) * 2, mid = Math.abs(x) < 16; put(i % 5, 5 + rnd(i) * 3, (mid ? 7 : 12) + rnd(i * 3) * (mid ? 6 : 16), 6, x, -52 - rnd(i + 4) * 14); } for (let i = 0; i < 24; i++) put((i + 2) % 5, 8, 20 + rnd(i * 5) * 22, 8, (i - 11.5) * 9, -96 - rnd(i) * 20); for (let i = 0; i < 14; i++) { const e = i % 2 ? 1 : -1; put(i % 5, 7, 9 + rnd(i) * 10, 7, e * (25 + rnd(i) * 14), 4 - i * 4.2); }
      for (const i in T) g.add(new THREE.Mesh(join(T[i]), windows(+i)));
      for (let z = -44; z < 12; z += 3) for (const e of [-1, 1]) { P(S, box, NEON[Math.abs(Math.round(z / 3)) % 2], [e * 15.6, 0.95, z], undefined, [0.14, 0.14, 2.6]); P(L, box, '#59609c', [e * 15.6, 0.5, z], undefined, [0.16, 1, 0.16]); }
      const lit = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), signs = []; for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(sign(i % 4)(), lit); q.position.set((i % 2 ? 1 : -1) * (18.5 + (i % 3) * 3.5), 6 + (i % 3) * 2, -10 - i * 5); q.scale.setScalar(2.1); g.add(q); signs.push(q); }
      P(L, box, '#3c4280', [0, 4.4, -40], undefined, [160, 0.7, 2.4]); for (let i = 0; i < 14; i++) P(L, box, '#2f346a', [(i - 6.5) * 12, 2, -40], undefined, [1, 4, 1]); const tr = new THREE.Mesh(train(), lit); tr.position.set(0, 5.8, -40); tr.scale.setScalar(1.4); g.add(tr);
      return t => { tr.position.x = ((t * 13 + 60) % 150) - 85; signs.forEach((q, i) => { q.rotation.z = Math.sin(t * 1.3 + i) * 0.06; }); };
    });
  },
  flat: { road: '#3a3f5c' }
};
function join(l) { let n = 0; l = l.map(g => g.toNonIndexed()); for (const g of l) n += g.attributes.position.count; const p = new Float32Array(n * 3), u = new Float32Array(n * 2), r = new THREE.BufferGeometry(); let o = 0; for (const g of l) { p.set(g.attributes.position.array, o * 3); u.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; } r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('uv', new THREE.BufferAttribute(u, 2)); r.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.577), 3)); return r; }
