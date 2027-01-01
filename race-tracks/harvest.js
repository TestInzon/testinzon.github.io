/* race-tracks/harvest.js: wheat to both sides, wind in it, people bringing in
   the sheaves, a windmill, a river with a mill wheel. Late sun all day long. */
import { THREE, P, merge, rnd, clamp, lerp, HP, TAU, C, box, ball, rock, cyl, cone, pole, mix, slopes, gully, bendsOf, order, DEEP, bridge, gallery, parting, leaves, puffs, markers, patch, worldPlace } from '../race-works.js?v=2.1032.0';
import { tufts, thing } from '../race-world.js?v=2.1032.0';
import { bird } from '../race-life.js?v=2.1032.0';
const STUB = mix('#d9b25e', '#ecd08a'), GRASS = mix('#7f9d42', '#abbf5c'), EARTH = mix('#b98a3c', '#dcb054'), late = f => clamp((f - 0.4) / 0.5, 0, 1);
/* the people of the harvest: fox, rabbit, badger and mouse in straw hats, a sheaf in their arms (made in Blender, assets/worlds/kit.bin) */
const reaper = i => () => thing('reaper' + i).clone(), stook = () => thing('stook').clone();
const sails = () => { const L = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; P(L, box, '#7a5638', [Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0], [0, 0, a], [3.6, 0.12, 0.1]); P(L, box, '#fdf6e6', [Math.cos(a) * 2.1 - Math.sin(a) * 0.36, Math.sin(a) * 2.1 + Math.cos(a) * 0.36, 0], [0, 0, a], [2.7, 0.62, 0.04]); for (let j = 0; j < 4; j++) P(L, box, '#c9a77c', [Math.cos(a) * (1 + j * 0.75) - Math.sin(a) * 0.36, Math.sin(a) * (1 + j * 0.75) + Math.cos(a) * 0.36, 0.03], [0, 0, a], [0.06, 0.64, 0.05]); } P(L, ball, '#7a5638', [0, 0, 0.08], undefined, [0.28, 0.28, 0.2]); return merge(L); };
const wheel = () => { const L = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P(L, box, '#8a5c3a', [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0], [0, 0, a + HP], [0.85, 0.12, 0.5]); P(L, box, '#6f4a30', [Math.cos(a) * 1.65, Math.sin(a) * 1.65, 0], [0, 0, a], [0.45, 0.06, 0.8]); if (i % 2) P(L, box, '#9a6c46', [Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0], [0, 0, a], [1.5, 0.1, 0.1]); } return merge(L); };
const mill = (add, s, l, y) => { add(new THREE.CylinderGeometry(1.25, 1.9, 4.8, 12), '#f7efe0', s, l, y + 2.4, null, [1, 1, 1]); add(cone, '#b8473f', s, l, y + 5.6, null, [1.75, 1.7, 1.75]); add(box, '#7a5638', s, l + 1.72, y + 0.8, null, [0.8, 1.6, 0.2]); for (const h of [2.3, 3.6]) add(box, '#5f86a8', s, l + 1.6 - h * 0.11, y + h, null, [0.5, 0.6, 0.12]); };
const sun = (add, s, l, y, k) => { add(cyl, '#5f9440', s, l, y + 0.7 * k, null, [0.05, 1.4 * k, 0.05]); add(ball, '#5f9440', s + 0.2, l, y + 0.7 * k, [0, 0, 0.5], [0.26, 0.05, 0.12]); add(cyl, '#ffc21f', s, l + 0.08, y + 1.5 * k, [HP - 0.35, 0, 0], [0.42 * k, 0.07, 0.42 * k]); add(cyl, '#6b421f', s, l + 0.12, y + 1.52 * k, [HP - 0.35, 0, 0], [0.2 * k, 0.1, 0.2 * k]); };
export default {
  id: 'harvest', world: true, sky: f => '#' + mix('#fdeec6', '#ffd49a')(late(f)).getHexString(), fog: f => ['#' + mix('#f9e6b4', '#f9c98a')(late(f)).getHexString(), 110, 250],
  light: f => ({ sky: '#fffaf0', ground: '#d9b56a', amb: 1.42, sun: '#' + mix('#fff0c8', '#ffcb85')(late(f)).getHexString(), sunK: 2, at: [7, lerp(11, 7, late(f)), 8] }),
  road: { dirt: true, base: '#c99f66', rut: '#99703f', pale: '#e6c795', specks: ['#ab8350', '#ecd6aa'], tuft: '#97a04a', dust: '#dfc291' },
  turn: bendsOf('harvest'), climb: s => 0.08 * Math.sin(s / 13),
  marks: order(['split', 'bridge', 'hump', 'tunnel'], { bridge: { half: 6 }, split: { half: 20, gap: 7, high: 2.6 }, tunnel: { half: 6 }, hump: { half: 5, high: 1.1 } }, 48),
  kinds: Object.fromEntries([0, 1, 2, 3].map(i => ['reaper' + i, { make: reaper(i), move: 'cheer' }]).concat([['stook', { make: stook, move: 'sway' }], ['sails', { make: sails, move: 'spin' }], ['wheel', { make: wheel, move: 'spin' }]])),
  flyers: [{ make: () => bird('#8a6443', '#a47c58', '#6d4d33'), n: 16, flock: 8, speed: 5, y: 3.4, z: 5, size: 0.5, flap: 14 }],
  air: { n: 62, colors: ['#ffe9a8', '#fff6d6', '#f6cf6a'], size: 0.2, wind: [1.3, 0.12], opacity: 0.85 },
  piece(L, c) {
    const { a, b, H, k } = c, cut = gully(c), q = ((k % 4) + 4) % 4, land = c.flat((s, d, f) => { const e = Math.max(0, d - 1.4); return lerp(Math.min(1, e / 6) * (Math.sin(s * 0.13 + d * 0.21) * 0.35 + Math.sin(s * 0.06) * 0.6) + (f ? e * 0.16 : -e * 0.08) - 0.1, -DEEP, cut(s)); });
    const ok = s => cut(s) < 0.03, add = (geo, col, s, l, y, rot, scl) => c.P(geo, col === 'leaf' ? leaves('#4f8a3c', '#a9c95a', y + c.at(s, l, 0, new THREE.Vector3(), true).y, scl[1]) : col, s, l, y, rot, scl);
    const cutAt = s => { const j = ((Math.floor(s / 24) % 4) + 4) % 4; return j === 1 || j === 2; };
    const open = q === 1 || q === 2;   // here the people work, so the corn is cut
    slopes(c, [0.7, 1.6, 2.8, 4.5, 7, 10, 14, 19, 26, 34], [0.7, 1.6, 2.8, 5, 9, 14, 20], land, (s, d, f, v) => { const n = patch(v.x, v.z, 5), e = d + (patch(v.x, v.z, 3, 7) - 0.5) * 1.8; return e < 2.6 ? GRASS(n * 1.2 - 0.1) : e < 3.4 ? GRASS(0.9).lerp(STUB(n), 0.5) : (cutAt(s + (patch(v.x, v.z, 4, 9) - 0.5) * 7) && f && d < 9.4 ? STUB : EARTH)(n); });
    markers(c);
    // standing wheat, tuft by tuft; the wind goes through it. On the near side it is young and low: it never hides the edge of the road
    if (!c.world) { const list = [], n = c.lite ? 330 : 640; for (let i = 0; i < n; i++) { const f = i % 9 < 6 ? 1 : 0, s = a + rnd(i * 3.7 + a) * 24, d = f ? 3.4 + Math.pow(rnd(i * 5.9 + a + 3), 1.35) * 15 : 3.4 + rnd(i * 5.9 + a + 3) * 6; if (!ok(s) || (open && f && d < 9.4 && s > a + 6) || (f && d > 8.2 && d < 9.4) || (!f && q === 3) || (!q && f && d > 9 && s > a + 9) || c.near(s, 'tunnel', 1) && f && d < 8) continue; const l = f ? -H - d : H + d; if (c.fits(s, l, 0.6)) list.push([...c.place(s, l, land(s, d, f) - 0.05), (f ? 0.92 : 0.5) + rnd(i) * 0.25, rnd(i + 9) * 6.3]); } c.grow(list); }
    if (open && ok(a + 15) && c.fits(a + 15, -H - 5, 4)) c.note(a + 14, -H - 3.8, 1.3);
    if (open) for (let i = 0; i < 4; i++) { const s = a + 9.5 + i * 3.6; if (!ok(s)) continue; c.live('reaper' + ((i + k + 80) % 4), s, -H - 3 - rnd(i + a) * 1.6, land(s, 4, 1), (rnd(i + a) - 0.5) * 1.2, 1.35); c.live('stook', s + 1.8, -H - 6 - rnd(i) * 1.5, land(s, 7, 1), i, 1.3); }
    if (q === 2 && ok(a + 21) && c.fits(a + 21, -H - 9, 3)) { const y = land(a + 21, 9, 1); mill(add, a + 21, -H - 9, y); c.live('sails', a + 21, -H - 7.1, y + 4.9, 0, 0.95); }
    if (q === 0 && ok(a + 14) && c.fits(a + 16.5, -H - 13, 4)) c.kit('barn', a + 16.5, -H - 13, land(a + 16.5, 13, 1) - 0.1, 0.1, 0.8);
    for (let i = 0; i < 4; i++) { const s = a + 2 + i * 6; if (ok(s) && !(q === 0 && i > 0 && i < 4) && !c.world) c.kit('poplar', s, -H - 21 - rnd(i + a) * 2, land(s, 21, 1), i, 0.95 + rnd(i) * 0.4); }
    if (q === 3) for (let i = 0; i < 22; i++) { const s = a + 1 + i * 1.05, d = 2.8 + (i % 3) * 1.1; if (ok(s)) sun(add, s, H + d, land(s, d, 0), 0.8); }
    for (let i = 0; i < 18; i++) { const f = i % 2, s = a + rnd(i * 5 + a) * 24, d = 1.3 + rnd(i); if (ok(s)) c.kit('flowers' + [4, 2, 5][i % 3], s, (f ? -1 : 1) * (H + d), land(s, d, f), i, 1.1 + rnd(i) * 0.5); }
    for (const m of c.marks) {
      if (m.kind === 'bridge') { bridge(c, m, { water: '#49b3dc', wall: '#cbb892', post: '#b8a47e', knob: '#e4d5b2' }); if (m.s >= a && m.s < b) { let s = m.s + m.half + 1.5; if (c.world) { const p = new THREE.Vector3(), dry = q => { for (const e of [-1.9, 1.9]) for (const l of [-1.7, 1.7]) { c.at(q + 2 + e, -H - 7.2 + l, 0, p); if (c.world.river(p.x, p.z) < 6.4) return false; } return true; }; for (let i = 0; i < 40 && !dry(s); i++) s += 0.5; }   // the mill stands on the bank, whichever way the river comes
          c.P(box, '#f7efe0', s + 2, -H - 7.2, 0, null, [3.4, 4, 3]); for (const e of [-1, 1]) c.P(box, '#b8473f', s + 2, -H - 7.2 + e * 0.9, 2.5, [e * 0.62, 0, 0], [3.9, 0.18, 2.2]); c.live('wheel', s, -H - 5.2, -1.6, 0, 1.15); } }
      if (m.kind === 'tunnel') { gallery(c, m, { roof: '#7a5638', hill: '#8f6845', edge: '#5f4129', wall: '#a0774f', post: '#8a6140', shade: '#3b2413', lamp: '#ffd98a' }); }
      if (m.kind === 'split') parting(c, m, { floor: (v, s) => GRASS(patch(v.x, v.z, 3)), wall: '#d8c39b', cap: '#efe0bd', arch: '#6b5334', dress: (s, l, i) => { const t = []; for (let j = 0; j < 12; j++) { const p = c.at(s + (rnd(i * 5 + j) - 0.5) * 3.4, l + (rnd(i * 7 + j) - 0.5) * 1.1, 0, new THREE.Vector3(), true); t.push([p.x, p.y, p.z, 0.62 + rnd(j + i) * 0.25, rnd(i + j) * 6]); } c.grow(t); } });
    }
  },
  /* at the start line the fields go on to the horizon behind the cars, with the reapers and their sheaves on both sides */
  line(o) {
    const e = late(o.from), X = (a, b) => '#' + mix(a, b)(e).getHexString();
    return worldPlace(o, 'harvest', { sky: [[0, X('#6fb4e2', '#7f8fc8')], [0.5, X('#c4e2ee', '#f8b98a')], [0.88, X('#fdeec2', '#ffd58a')], [1, X('#f6e6c0', '#ffcb7a')]], paint: puffs('rgba(255,250,238,.75)', 12, 0.28, 0.43), haze: X('#f3e6c4', '#f7cf98'), land: '#e2be6c', road: this.road, light: { from: [9, lerp(13, 9, e), 12], sky: '#fffaf0', ground: '#d9b56a', amb: 1.4, key: X('#fff0c8', '#ffcb85'), keyK: 2.2 } }, (L, g, w) => {
      const wheat = []; for (let i = 0; i < (o.lite ? 700 : 1300); i++) { const x = (i % 2 ? 1 : -1) * (21.5 + Math.pow(rnd(i), 1.3) * 26), z = 6 - rnd(i + 500) * 44; wheat.push([x, -0.05, z, 0.95 + rnd(i + 9) * 0.3, rnd(i + 7) * 6.3]); } g.add(tufts(wheat));
      for (let i = 0; i < 36; i++) w.kit('flowers' + [4, 2, 5][i % 3], (i % 2 ? 1 : -1) * (15.9 + rnd(i) * 1.6), 8 - rnd(i + 80) * 40, 1.3, i); for (let i = 0; i < 12; i++) w.kit(i % 3 ? 'poplar' : 'oak', (i % 2 ? 1 : -1) * (30 + rnd(i) * 26), -34 - rnd(i + 60) * 22, 1.1 + rnd(i) * 0.4, i);
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), all = []; for (let i = 0; i < 12; i++) { const q = new THREE.Mesh((i % 3 === 2 ? stook : reaper(i % 4))(), m); q.position.set((i % 2 ? 1 : -1) * (17.4 + rnd(i) * 2.6), 0, 2 - i * 2.4); q.rotation.y = i % 2 ? -0.5 : 0.5; q.scale.setScalar(1.35); g.add(q); if (i % 3 !== 2) all.push(q); }
      return t => all.forEach((q, i) => { q.position.y = Math.abs(Math.sin(t * (4 + rnd(i)) + i)) * 0.22; });
    });
  },
  flat: { road: '#b48c58' }
};
