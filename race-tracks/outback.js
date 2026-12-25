/* race-tracks/outback.js: red earth, white gums, a windmill at the waterhole.
   The day goes by as you drive: morning at the start of the map, a red evening at its end. */
import { THREE, P, merge, rnd, clamp, lerp, HP, TAU, C, box, ball, rock, cyl, cone, pole, mix, speck, slopes, gully, bendsOf, order, DEEP, bridge, gallery, parting, leaves, startPlace, puffs, beside } from '../race-works.js?v=2.388.0';
import { bird } from '../race-life.js?v=2.388.0';
const EARTH = mix('#c75b2c', '#e08a4a'), PALE = mix('#d98a4c', '#efb673'), evening = f => clamp((f - 0.35) / 0.5, 0, 1);
const roo = () => { const L = [], c = '#a8683c', d = '#8a5230'; P(L, ball, c, [-0.1, 0.95, 0], [0, 0, 0.9], [0.62, 0.36, 0.34]); P(L, ball, c, [0.32, 1.5, 0], [0, 0, 1.2], [0.36, 0.2, 0.2]); P(L, ball, c, [0.5, 1.85, 0], undefined, [0.27, 0.17, 0.16]); for (const z of [-0.1, 0.1]) { P(L, cone, d, [0.38, 2.12, z], [0, 0, 0.15], [0.07, 0.36, 0.05]); P(L, ball, d, [-0.05, 0.5, z * 2.2], [0, 0, -0.5], [0.34, 0.16, 0.13]); P(L, box, d, [0.12, 0.1, z * 2.2], undefined, [0.6, 0.12, 0.12]); P(L, box, c, [0.52, 1.2, z * 1.6], [0, 0, -0.8], [0.34, 0.08, 0.08]); } P(L, cone, c, [-0.95, 0.5, 0], [0, 0, 1.9], [0.15, 1.3, 0.13]); return merge(L); };
const emu = () => { const L = [], c = '#5d4a3b'; P(L, ball, c, [0, 1.2, 0], undefined, [0.62, 0.46, 0.44]); P(L, cyl, '#7a90a0', [0.5, 1.85, 0], [0, 0, -0.25], [0.08, 0.95, 0.08]); P(L, ball, '#3f3530', [0.64, 2.38, 0], undefined, [0.19, 0.14, 0.13]); P(L, cone, '#3b3330', [0.88, 2.36, 0], [0, 0, -HP], [0.06, 0.24, 0.06]); for (const z of [-0.17, 0.17]) P(L, cyl, '#8a7b63', [0.02, 0.45, z], undefined, [0.05, 0.9, 0.05]); return merge(L); };
const sails = () => { const L = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; P(L, box, i % 2 ? '#dfe5ea' : '#c3ccd4', [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0], [0, 0.35, a], [1.15, 0.3, 0.04]); } P(L, ball, '#8a949c', [0, 0, 0.05], undefined, [0.18, 0.18, 0.12]); return merge(L); };
function mast(add, s, l, y) { for (const [x, z] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) add(pole, '#9aa4ab', s + x * 0.55, l + z * 0.55, y + 2.6, [z * -0.18, 0, x * 0.2], [0.14, 5.4, 0.14]); add(box, '#8a949c', s, l, y + 2.2, null, [0.95, 0.1, 0.8]); add(box, '#e8414f', s - 1.1, l, y + 5.4, null, [1, 0.6, 0.06]); }
const mesa = (add, x, z, y, w, h, i) => { for (let j = 0; j < 5; j++) add(cyl, ['#a8431f', '#c9602f', '#b34e25', '#d97a42', '#c9602f'][j], x, z, y + h * (j + 0.5) / 5, [0, i + j * 0.3, 0], [w * (1.05 - j * 0.045 + (j % 2) * 0.03), h / 5 * 1.04, w * (0.76 - j * 0.04)]); for (let j = 0; j < 9; j++) add(rock, j % 2 ? '#a8431f' : '#c9602f', x + Math.cos(j * 0.7 + i) * w * 1.08, z + Math.sin(j * 0.7 + i) * w * 0.8, y + h * 0.05, [j, j * 2, 0], [w * 0.16, h * (0.1 + rnd(j + i) * 0.14), w * 0.14]); };
const gum = (add, s, l, y, k, i) => { if (add.no && add.no(s, l, 2 * k)) return; add(cyl, '#f3ece0', s, l, y + 1.4 * k, [0, 0, 0.1], [0.15 * k, 2.8 * k, 0.15 * k]); add(cyl, '#e4dac9', s + 0.45 * k, l, y + 2.6 * k, [0, 0, -0.7], [0.09 * k, 1.3 * k, 0.09 * k]); add(cyl, '#e4dac9', s - 0.5 * k, l, y + 2.5 * k, [0, 0, 0.7], [0.09 * k, 1.2 * k, 0.09 * k]); for (const [x, z, h, r] of [[0, 0, 3.5, 1.05], [1, 0.2, 3.1, 0.8], [-1, -0.1, 2.95, 0.85]]) add(ball, 'leaf', s + x * k, l + z * k, y + h * k, [i, 0, 0], [r * k * 1.15, r * k * 0.62, r * k]); };
export default {
  id: 'outback', sky: f => mix('#f6d9b4', '#f0a070')(evening(f)), fog: f => ['#' + mix('#f3cfa4', '#e58d62')(evening(f)).getHexString(), 110, 250],
  light: f => ({ sky: '#fff3e2', ground: '#d08a5a', amb: lerp(1.45, 1.3, evening(f)), sun: '#' + mix('#fff0d2', '#ffb27a')(evening(f)).getHexString(), sunK: 2.0, at: [7, lerp(12, 6.5, evening(f)), 8] }),
  road: { base: '#74645c', specks: ['#82716a', '#67584f'] },
  turn: bendsOf('outback'), climb: s => 0.09 * Math.sin(s / 12),
  marks: order(['split', 'hump', 'bridge', 'tunnel'], { bridge: { half: 6 }, split: { half: 20, gap: 7, high: 0 }, tunnel: { half: 7 }, hump: { half: 5, high: 1.3 } }, 48),
  kinds: { roo: { make: roo, move: 'hop' }, emu: { make: emu, move: 'graze' }, sails: { make: sails, move: 'spin' } },
  flyers: [{ make: () => bird('#ffffff', '#fdf6e8', '#ffe27a', 1.1), n: 14, flock: 7, speed: 5.5, y: 4.6, z: 5, size: 0.95, flap: 8 }],
  air: { n: 46, colors: ['#f2c08a', '#e9a566', '#ffe0b0'], size: 0.24, wind: [2.6, 0.18], opacity: 0.7 },
  piece(L, c) {
    const { a, b, H, k } = c, cut = gully(c), land = c.flat((s, d, f) => { const e = Math.max(0, d - 1.4); return lerp(Math.min(1, e / 5) * (Math.sin(s * 0.19 + d * 0.31) * 0.45 + Math.sin(s * 0.07 - d * 0.13) * 0.8) + (f ? e * 0.12 : -e * 0.1) - 0.1, -DEEP, cut(s)); });
    slopes(c, [0.2, 1.4, 4, 8, 13, 20, 30], [0.2, 1.4, 4, 9, 18], land, (s, d, f, v) => (Math.sin(s * 0.5 + d * 1.1 + Math.sin(d) * 2) > 0.35 ? PALE : EARTH)(0.2 + speck(v.x, v.z) * 0.8));
    const add = (geo, col, s, l, y, rot, scl) => c.P(geo, col === 'leaf' ? leaves('#5f7a3a', '#a9b45c', y + c.at(s, l, 0, new THREE.Vector3(), true).y, scl[1]) : col, s, l, y, rot, scl);
    add.no = (s, l, r) => !c.fits(s, l, r);
    const spot = (i, f, lo, hi) => { const s = a + rnd(i * 3.1 + a) * (b - a), d = lo + rnd(i * 5.3 + a + 9) * (hi - lo); return [s, (f ? -1 : 1) * (H + d), land(s, d, f)]; }, ok = s => cut(s) < 0.05;
    for (let i = 0; i < (c.lite ? 3 : 5); i++) { const [s, l, y] = spot(i, 1, 3.5, 13); if (ok(s)) gum(add, s, l, y, 0.85 + rnd(i + a) * 0.5, i); }
    { const [s, l, y] = spot(40, 1, 15, 18); if (!c.near(s, 'bridge', 9) && c.fits(s, l, 6)) mesa(add, s, l, y - 0.6, 4 + rnd(a) * 2, 4 + rnd(a + 1) * 2.5, a); }
    for (let i = 0; i < 26; i++) { const f = i % 3 > 0, [s, l, y] = spot(i + 60, f, 1.2, f ? 15 : 9), z = 0.6 + rnd(i + a) * 0.5; if (!ok(s)) continue; for (let j = 0; j < 5; j++) c.P(cone, j % 2 ? '#d8c25a' : '#b7a548', s, l, y + z * 0.5, [Math.sin(j * 1.26) * 0.6, 0, Math.cos(j * 1.26) * 0.6], [0.13 * z, z * 1.5, 0.13 * z]); }
    for (let i = 0; i < 7; i++) { const [s, l, y] = spot(i + 100, i % 2, 1.4, 11), r = 0.35 + rnd(i + a) * 0.8; if (ok(s)) c.P(rock, i % 3 ? '#b34e25' : '#d97a42', s, l, y + r * 0.2, [i, i * 2, 0], [r * 1.3, r, r]); }
    for (let i = 0; i < 2; i++) { const [s, l, y] = spot(i + 120, 1, 2, 6); if (ok(s)) c.P(cone, '#a5532c', s, l, y + 0.8, null, [0.55, 1.9, 0.5]); }
    const w = ((k % 4) + 4) % 4, m = a + 12;
    if (w === 1 && ok(m) && !c.near(m + 2, 'bridge', 6) && c.fits(m, -H - 8, 5)) { const l = -H - 8, y = land(m, 8, 1); c.note(m, -H - 6.5, 2.2); mast(add, m, l, y); c.live('sails', m, l + 0.4, y + 5.4, 0, 1.25); c.P(cyl, '#a9b3ba', m + 3.4, l, y + 0.9, null, [1.5, 1.8, 1.5]); c.P(cyl, '#4aa9d8', m + 3.4, l, y + 1.82, null, [1.35, 0.05, 1.35]); for (let i = 0; i < 3; i++) c.live('emu', m - 3.4 + i * 1.4 - 1, -H - 5 - rnd(i) * 3, land(m, 6, 1), i * 2, 0.9); }
    else for (let i = 0; i < 3; i++) { const s = a + 5 + i * 6; if (ok(s)) c.live('roo', s, -H - 9 - rnd(i + a) * 6, land(s, 11, 1) - 0.1, 0.2, 0.95); }
    if (w === 3 && ok(m)) { c.P(pole, '#c9ced2', m, -H - 1.7, 1, null, [0.12, 2.2, 0.12]); c.P(box, '#ffc81f', m, -H - 1.65, 2.1, [0, 0, HP / 2], [1.15, 1.15, 0.07]); c.P(box, '#1b1b1b', m, -H - 1.6, 2.1, [0, 0, HP / 2], [0.62, 0.16, 0.06]); }
    for (const q of c.marks) {
      if (q.kind === 'bridge') bridge(c, q, { water: (v, s) => (speck(v.x, v.z) > 0.93 ? '#dff4ee' : '#3f9fa8'), wall: '#a8764c', rail: true, post: '#8a5c3a', under: '#6f4a30' });
      if (q.kind === 'tunnel') gallery(c, q, { roof: '#b9552a', hill: (v, s) => EARTH(speck(v.x, v.z)), edge: '#7d3517', wall: '#6f2f16', post: '#a24a24', rough: 0.35, shade: '#3a1408' });
      if (q.kind === 'split') { parting(c, q, { floor: (v, s) => EARTH(speck(v.x, v.z)), dress: (s, l, i) => { if (i === 4) for (let j = 0; j < 4; j++) c.P(cyl, ['#a8431f', '#d97a42', '#b34e25', '#c9602f'][j], s, l + 0.2, 0.35 + j * 0.6, [0, j, 0], [3.4 - j * 0.45, 0.64, 1.5 - j * 0.2], false); else if (i % 2) c.P(rock, '#c9602f', s, l, 0.3, [i, i, 0], [0.8, 0.6, 0.6], false); else c.P(cone, '#d8c25a', s, l, 0.4, null, [0.4, 0.9, 0.4], false); } }); }
    }
  },
  line(o) {
    const e = evening(o.from), sk = [[0, '#' + mix('#58a9dd', '#5b4a8a')(e).getHexString()], [0.5, '#' + mix('#a9d6ee', '#e07a5a')(e).getHexString()], [0.85, '#' + mix('#fbe3bd', '#ffb45e')(e).getHexString()], [1, '#f8cf96']];
    return startPlace(o, { sky: sk, paint: puffs('rgba(255,255,255,.55)', 8, 0.3, 0.44), land: '#cf6a37', road: this.road, light: { bg: '#f3cfa4', fog: ['#f0c190'], reach: [90, 330], from: [9, lerp(14, 8, e), 12], sky: '#fff1de', ground: '#cf8a5c', amb: 1.4, key: e > 0.5 ? '#ffbe85' : '#fff0d0', keyK: 2.2 } }, (L, g) => {
      const add = (geo, col, x, z, y, rot, scl) => P(L, geo, col === 'leaf' ? leaves('#5f7a3a', '#a9b45c', y, scl[1]) : col, [x, y, z], rot || undefined, scl);
      mesa(add, -6, -62, 0, 21, 15, 1); mesa(add, 33, -74, 0, 17, 12, 2); mesa(add, -48, -70, 0, 14, 20, 3); mast(add, 14, -30, 0); const w = new THREE.Mesh(sails(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); w.position.set(14, 5.4, -29.4); w.scale.setScalar(1.4); g.add(w);
      beside(16, 18, 40, (i, x, z, k) => gum(add, x, z, 0, k * 1.2, i)); beside(70, 15.8, 34, (i, x, z, k) => { for (let j = 0; j < 4; j++) P(L, cone, j % 2 ? '#d8c25a' : '#b7a548', [x, 0.4 * k, z], [Math.sin(j * 1.6) * 0.6, 0, Math.cos(j * 1.6) * 0.6], [0.12, k, 0.12]); }); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(i % 2 ? emu() : roo(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set((i - 2.6) * 7, 0, -33 - rnd(i) * 9); m.rotation.y = i % 2 ? 2 : 0.4; m.scale.setScalar(1.25); g.add(m); }
      return t => { w.rotation.z = t * 0.9; };
    });
  },
  flat: { road: '#74645c' }
};
