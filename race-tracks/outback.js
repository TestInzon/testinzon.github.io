/* race-tracks/outback.js: red earth to the horizon, white gums along the creek, spinifex, a wind pump at its tank, kangaroos and emus.
   It is driven on the red dirt itself, between posts and stones that show the line (the owner, 26 Dec 2026). The land: race-world.js.
   The day goes by as you drive: morning at the start of the map, a red evening at its end. */
import { THREE, merge, rnd, clamp, lerp, HP, TAU, box, pole, mix, slopes, gully, bendsOf, order, DEEP, bridge, ledge, parting, puffs, markers, patch, worldPlace } from '../race-works.js?v=2.1084.0';
import { thing } from '../race-world.js?v=2.1084.0';
import { bird } from '../race-life.js?v=2.1084.0';
const EARTH = mix('#a94a24', '#d2733c'), STRAW = mix('#b98a48', '#c9a862'), PALE = mix('#d99c6c', '#eec49b'), GREEN = mix('#77813f', '#a3a358'), evening = f => clamp((f - 0.35) / 0.5, 0, 1);
/* made in Blender (assets/worlds/kit-outback.bin); without the world's files nothing stands there */
const own = n => () => (thing(n) || new THREE.BoxGeometry(0.001, 0.001, 0.001)).clone(), corella = () => (thing('dove') || bird('#ffffff', '#fdf6e8', '#ffe27a', 1.1)).clone();
const ROAD = { dirt: true, base: '#d08a5a', rut: '#a85f38', pale: '#e9b184', specks: ['#b4673f', '#efc39b'], tuft: '#b39a52', dust: '#dc9a68' };
export default {
  id: 'outback', world: true, sky: f => mix('#f6d9b4', '#f0a070')(evening(f)), fog: f => ['#' + mix('#f3cfa4', '#e58d62')(evening(f)).getHexString(), 110, 250],
  light: f => ({ sky: '#fff3e2', ground: '#d08a5a', amb: lerp(1.45, 1.3, evening(f)), sun: '#' + mix('#fff0d2', '#ffb27a')(evening(f)).getHexString(), sunK: 2.0, at: [7, lerp(12, 6.5, evening(f)), 8] }),
  road: ROAD,
  turn: bendsOf('outback'), climb: s => 0.09 * Math.sin(s / 12),
  marks: order(['split', 'hump', 'bridge', 'tunnel'], { bridge: { half: 6 }, split: { half: 20, gap: 7, high: 0 }, tunnel: { half: 7 }, hump: { half: 5, high: 1.3 } }, 48),
  kinds: { roo: { make: own('roo'), move: 'hop' }, emu: { make: own('emu'), move: 'graze' }, sails: { make: own('fan'), move: 'spin' } },
  flyers: [{ make: corella, wings: true, loose: true, n: 14, flock: 7, speed: 5.5, y: 4.6, z: 5, size: 0.8 }],
  air: { n: 46, colors: ['#f2c08a', '#e9a566', '#ffe0b0'], size: 0.2, wind: [2.6, 0.18], opacity: 0.6 },
  piece(L, c) {
    const { a, b, H, k } = c, cut = gully(c), land = c.flat((s, d, f) => { const e = Math.max(0, d - 1.4); return lerp(Math.min(1, e / 5) * (Math.sin(s * 0.19 + d * 0.31) * 0.45 + Math.sin(s * 0.07 - d * 0.13) * 0.8) + (f ? e * 0.12 : -e * 0.1) - 0.1, -DEEP, cut(s)); });
    slopes(c, [0.7, 1.6, 2.8, 4.5, 7, 10, 14, 19, 26, 34], [0.7, 1.6, 2.8, 5, 9, 14, 20], land, (s, d, f, v) => { const n = patch(v.x, v.z, 5), g = patch(v.x, v.z, 8, 7), w = cut(s), col = EARTH(clamp(n * 1.1, 0, 1)); if (g > 0.5) col.lerp(STRAW(n), clamp((g - 0.5) * 3.2, 0, 0.7) * clamp((d - 1.5) / 2, 0, 1)); else if (g < 0.24) col.lerp(PALE(n), clamp((0.24 - g) * 6, 0, 0.6)); if (w > 0.02) col.lerp(PALE(n), w * 0.8); else { let near = 0; for (const m of c.marks) if (m.kind === 'bridge') near = Math.max(near, c.bump(s, m.s, m.half, 7)); if (near) col.lerp(GREEN(n), near * 0.65); } return col; });
    markers(c, { post: '#8a5a3c' });
    const spot = (i, f, lo, hi) => { const s = a + rnd(i * 3.1 + a) * (b - a), d = lo + rnd(i * 5.3 + a + 9) * (hi - lo); return [s, (f ? -1 : 1) * (H + d), land(s, d, f), d]; }, ok = s => cut(s) < 0.05, w = ((k % 4) + 4) % 4, m = a + 12, pump = w === 1 && ok(m) && !c.near(m + 2, 'bridge', 6) && !c.near(m, 'tunnel', 9) && c.fits(m, -H - 8, 5);
    if (!c.world) { // what grows here, one clear of the other
      const got = pump ? [[m + 1, -H - 8, 5]] : [], stand = (n, i, f, lo, hi, r, k0, k1, sink = 0.08) => { const [s, l, y] = spot(i, f, lo, hi); if (!ok(s) || c.near(s, 'tunnel', 3) && f && l > -H - 12 || got.some(g => Math.hypot(g[0] - s, g[1] - l) < g[2] + r)) return; got.push([s, l, r]); c.kit(n, s, l, y - sink, i * 2.4, k0 + rnd(i + a) * (k1 - k0)); };
      const creek = c.near((a + b) / 2, 'bridge', 16); for (let i = 0; i < (c.lite ? 4 : 7); i++) if (creek || i < 3) stand(i % 2 ? 'gum' : 'gum2', i, 1, 5, 16, 2, 0.85, 1.3); for (let i = 0; i < (c.lite ? 3 : 5); i++) stand('mulga', i + 20, 1, 5, 19, 1.5, 0.75, 1.25);
      for (let i = 0; i < 3; i++) stand(i % 2 ? 'redrock' : 'redrock1', i + 40, i % 2, 2.6, 12, 1, 0.5, 1.3); if (w === 2) stand('termite', 52, 1, 2.6, 7, 0.8, 0.9, 1.5); if (w === 0) stand('log', 54, 1, 3, 8, 1.5, 0.9, 1.3);
      for (let i = 0; i < (c.lite ? 16 : 30); i++) stand('spinifex', i + 60, i % 3 > 0, 1.6, i % 3 ? 17 : 11, 0.6, 0.75, 1.6, 0.04); }
    for (let i = 0; i < 6; i++) { const [s, l, y] = spot(i + 120, i % 2, 1.3, 2.4); if (ok(s)) c.kit('spinifex', s, l, y - 0.03, i, 0.5 + rnd(i) * 0.4); }
    if (pump) { const l = -H - 8, y = land(m, 8, 1), dry = !c.world || c.world.river(...(p => [p.x, p.z])(c.at(m, l, 0, new THREE.Vector3()))) > 14; if (dry) { c.note(m, -H - 6.5, 2.2); c.kit('windpump', m, l, y, 0, 1); c.live('sails', m, l + 0.16, y + 6.4, 0, 1); c.kit('tank', m + 3.6, l - 0.6, y - 0.05, 0, 1); for (let i = 0; i < 3; i++) c.live('emu', m - 5.4 + i * 1.7, -H - 5 - rnd(i) * 3, land(m, 6, 1), i * 2, 1); } }
    else if (!c.near(m, 'tunnel', 10)) for (let i = 0; i < 3; i++) { const s = a + 5 + i * 6; if (ok(s) && !c.near(s, 'bridge', 5)) c.live('roo', s, -H - 6 - rnd(i + a) * 5, land(s, 9, 1), 0.2, 1.1); }
    if (w === 3 && ok(m)) { const y = land(m, 1.9, 1); c.P(pole, '#c9ced2', m, -H - 1.9, y + 1, null, [0.1, 2.2, 0.1]); c.P(box, '#ffc81f', m, -H - 1.85, y + 2.1, [0, 0, HP / 2], [1.05, 1.05, 0.06]); c.P(box, '#1b1b1b', m, -H - 1.81, y + 2.1, [0, 0, 0], [0.62, 0.14, 0.05]); }
    for (const q of c.marks) {
      if (q.kind === 'bridge') bridge(c, q, { water: '#4f9c92', wall: '#a8764c', rail: true, post: '#8a5c3a', under: '#6f4a30' });
      if (q.kind === 'tunnel') { ledge(c, q, { kit: 'redledge', shade: '#3a1408' }); // the brow of a bluff, with fallen stone at its foot
        if (q.s >= a && q.s < b) { for (let i = 0; i < 6; i++) { const e = i % 2 ? 1 : -1, s = q.s + e * (q.half + 1.6 + rnd(i) * 3), d = 2.2 + rnd(i + 5) * 5; c.kit(i % 3 ? 'redrock' : 'redrock1', s, -H - d, land(s, d, 1) - 0.15, i, 0.6 + rnd(i + 8) * 0.9); } } }
      if (q.kind === 'split') parting(c, q, { floor: (v, s) => EARTH(patch(v.x, v.z, 3)), dress: (s, l, i) => c.kit(['spinifex', 'redrock', 'spinifex', 'termite'][i % 4], s, l, 0, i * 2, [0.9, 0.45, 1.1, 0.75][i % 4], false) });
    }
  },
  /* at the start line the plain goes on to the table mountains, with the great red rock in the middle */
  line(o) {
    const e = evening(o.from), X = (a, b) => '#' + mix(a, b)(e).getHexString();
    return worldPlace(o, 'outback', { sky: [[0, X('#3f8fd2', '#5b4a8a')], [0.5, X('#a4cfe2', '#e07a5a')], [0.87, X('#f6dcb8', '#ffb45e')], [1, X('#efcda4', '#f3a866')]], paint: puffs('rgba(255,255,255,.55)', 8, 0.3, 0.44), haze: X('#eccba6', '#e59a6c'), land: '#cf6a37', road: this.road, light: { from: [9, lerp(14, 8, e), 12], sky: '#fff1de', ground: '#cf8a5c', amb: 1.4, key: X('#fff0d0', '#ffbe85'), keyK: 2.2 } }, (L, g, w) => {
      const side = i => i % 2 ? 1 : -1; for (let i = 0; i < 16; i++) w.kit(i % 4 < 2 ? 'gum' : 'gum2', side(i) * (21 + rnd(i) * 26), -2 - rnd(i + 60) * 40, 1.1 + rnd(i) * 0.5, i); for (let i = 0; i < 14; i++) w.kit('mulga', side(i) * (24 + rnd(i + 3) * 34), 4 - rnd(i + 90) * 50, 0.9 + rnd(i) * 0.6, i);
      for (let i = 0; i < (o.lite ? 70 : 120); i++) w.kit('spinifex', side(i) * (16 + Math.pow(rnd(i + 200), 1.4) * 34), 8 - rnd(i + 260) * 52, 0.8 + rnd(i) * 1.1, i); for (let i = 0; i < 9; i++) w.kit(i % 3 ? 'redrock' : 'termite', side(i) * (17.5 + rnd(i + 5) * 12), 4 - rnd(i + 7) * 34, 0.7 + rnd(i) * 0.9, i);
      w.kit('windpump', 18.6, -20, 1.35, -0.3); w.kit('tank', 23.6, -21, 1.35, 0);
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), fan = new THREE.Mesh(own('fan')(), mat); fan.position.set(18.6 - Math.sin(0.3) * 0.22, 6.4 * 1.35, -20 + Math.cos(0.3) * 0.22); fan.rotation.y = -0.3; fan.scale.setScalar(1.35); g.add(fan);
      const all = []; for (let i = 0; i < 9; i++) { const q = new THREE.Mesh(own(i % 3 === 2 ? 'emu' : 'roo')(), mat); q.position.set(side(i) * (17.4 + rnd(i) * 6), 0, 1 - i * 3.6); q.rotation.y = (i % 2 ? Math.PI : 0) + (rnd(i + 9) - 0.5) * 1.3; q.scale.setScalar(1.3); g.add(q); if (i % 3 !== 2) all.push(q); }
      return t => { fan.rotation.z = t * 0.9; all.forEach((q, i) => { const u = (t * 1.5 + rnd(i) * 5) % 5; q.position.y = u < 1 ? Math.sin(u * Math.PI) * 0.75 : 0; }); };
    });
  },
  flat: { road: '#a9582f' }
};
