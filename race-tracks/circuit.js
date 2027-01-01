/* race-tracks/circuit.js: race day at a racing park, and the track every other one falls back to. A real road with red and white kerbs, gravel
   where one runs wide, stands full of people, the pits, a big wheel by the lake, balloons over the woods and a town beyond them (the owner,
   25 and 26 Dec 2026: "this is a whole world somehow"). The land: race-world.js. */
import { THREE, P, merge, rnd, clamp, lerp, TAU, ball, cyl, box, pole, mix, slopes, bendsOf, patch, parting, puffs, worldPlace } from '../race-works.js?v=2.1092.0';
import { thing } from '../race-world.js?v=2.1092.0';
import { bird, circling, FOLKS } from '../race-life.js?v=2.1092.0';
const GRASS = mix('#66a647', '#8fca5e'), GRAVEL = mix('#d9c28e', '#ecdcb4'), FLAG = ['#e2403c', '#ffc93c', '#1f78c1', '#4faf5f'];
/* made in Blender (assets/worlds/kit-circuit.bin); without the world's files nothing stands there */
const own = n => () => (thing(n) || new THREE.BoxGeometry(0.001, 0.001, 0.001)).clone(), gull = () => bird('#f4f6f8', '#cfd8e2');
const flagGeo = i => () => { const L = []; P(L, pole, '#e9edf2', [0, 1.7, 0], undefined, [0.09, 3.4, 0.09]); P(L, box, FLAG[i], [0.75, 2.95, 0], undefined, [1.4, 0.8, 0.05]); return merge(L); };
function airship() { const L = []; P(L, new THREE.SphereGeometry(1, 20, 12), v => Math.abs(v.y) < 0.35 ? '#e2403c' : '#fbfbf7', [0, 0, 0], undefined, [3.4, 1.25, 1.25]); P(L, box, '#1f78c1', [0.2, -1.45, 0], undefined, [1.6, 0.5, 0.6]); for (const r of [0, Math.PI / 2]) P(L, box, '#1f78c1', [-3, 0, 0], [r, 0, 0], [1.1, 1.9, 0.12]); return merge(L); }
export default {
  id: 'circuit', world: true, flat: { road: '#59616e' },
  sky: '#bfe3fb', fog: ['#d3ebf6', 110, 260], light: { sky: '#f7fbff', ground: '#a9c48c', amb: 1.45, sun: '#fff6e4', sunK: 1.95, at: [6, 12, 9] },
  road: { base: '#59616e', specks: ['#626b78', '#525a66'] },
  turn: bendsOf('circuit'), climb: s => 0.05 * Math.sin(s / 11),
  marks: Object.assign(c => { const a = 17, b = c.len - 16, n = Math.max(1, Math.round((b - a) / 58)), l = []; for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * (b - a) / n; l.push(i % 2 ? { kind: 'hump', s, half: 4, high: 0.8 } : { kind: 'split', s, half: Math.min(16, (b - a) / 2.2), gap: 5.5, high: 0 }); } return l; }, { plan: { kinds: ['split', 'hump'], make: { split: { half: 16, gap: 5.5, high: 0 }, hump: { half: 4, high: 0.8 } } } }),
  kinds: Object.fromEntries(FLAG.map((_, i) => ['flag' + i, { make: flagGeo(i), move: 'wave' }])),
  flyers: [{ make: airship, n: 1, speed: 1.5, y: 8.5, z: 14, size: 1 }, { make: own('balloon0'), n: 1, speed: 0.5, y: 6.5, z: 24, size: 0.8, level: true }, { make: own('balloon2'), n: 1, speed: 0.35, y: 9, z: 30, size: 0.7, level: true }, { make: gull, n: 6, flock: 3, speed: 4.2, y: 5, z: 8, size: 0.8, flap: 7 }],
  /* seen from the air: balloons that rise and drift over the park, gulls over the lake and its fountain */
  over([hx, hz], high, lite) {
    const g = new THREE.Group(), up = circling(gull, lite ? 4 : 8, i => [hx + 28 + (i % 3) * 4, 9 + (i % 4) * 1.4, hz - 6, 8 + (i % 3) * 3], 1), lit = new THREE.MeshLambertMaterial({ vertexColors: true }), all = []; g.add(up);
    for (const [i, x, y, z, k] of [[0, 78, 30, -78, 1.5], [1, -104, 36, -96, 1.7], [2, 26, 44, -150, 1.9], [3, 142, 34, -120, 1.6], [1, 210, 52, -210, 2], [0, -190, 48, -190, 2], [2, -60, 58, -260, 2.2]]) { const q = new THREE.Mesh(own('balloon' + i)(), lit); q.position.set(x, y, z); q.scale.setScalar(k); g.add(q); all.push([q, x, y, z]); }
    const n = lite ? 40 : 90, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#f4fcff', transparent: true, opacity: 0.8 }), n), d = new THREE.Object3D(); im.frustumCulled = false; g.add(im);
    g.userData.tick = t => { up.userData.tick(t); all.forEach(([q, x, y, z], i) => { q.position.set(x + Math.sin(t * 0.06 + i) * 6, y + Math.sin(t * 0.17 + i * 2) * 1.8, z + Math.cos(t * 0.05 + i) * 4); q.rotation.y = t * 0.03 + i; }); for (let i = 0; i < n; i++) { const p = (t * 0.55 + rnd(i)) % 1, a = rnd(i + 90) * TAU, r = p * (0.8 + rnd(i + 180) * 1.6); d.position.set(hx + 29.1 + Math.cos(a) * r, -0.6 + 26 * p * (1 - p) * (0.75 + rnd(i + 270) * 0.25), hz - 5 + Math.sin(a) * r); d.scale.setScalar(0.7 + p * 0.9); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; }; g.userData.tick(0); return g;
  },
  piece(L, c) {
    const { a, b, H, k } = c, q = ((k % 4) + 4) % 4, m = a + 12, wide = s => { let w = 0; for (const x of c.marks) if (x.kind === 'split' && Math.abs(s - x.s) < x.half) w = Math.max(w, c.gapAt(s) / 2); return w; };
    const land = c.flat((s, d, f) => { const e = Math.max(0, d - 5); return Math.min(1, e / 8) * (Math.sin(s * 0.13 + d * 0.16) * 0.3 + Math.sin(s * 0.06) * 0.4) + (f ? Math.max(0, e - 9) * 0.28 : -e * 0.05) - 0.05; });
    slopes(c, [0.2, 1.6, 2.8, 4.5, 7, 10, 14, 19, 26, 34], [0.2, 1.6, 2.8, 5, 9, 14, 20], land, (s, d, f, v) => { const n = patch(v.x, v.z, 6), col = GRASS(clamp(n * 0.6 + (Math.floor(s / 4) % 2 ? 0.42 : 0.05) * (d < 16 ? 1 : 0.4), 0, 1)); if (d > 1.8 && d < 4.4 && !f) col.lerp(GRAVEL(n), 0.96); return col; });
    const got = [], stand = (n, s, d, r, turn = 0, size = 1, sink = 0.06) => { if (!c.fits(s, -H - d, r) || got.some(g => Math.hypot(g[0] - s, g[1] - d) < g[2] + r)) return false; got.push([s, d, r]); c.kit(n, s, -H - d, land(s, d, 1) - sink, turn, size); return true; };
    if (this.bare) { // no files needed: round trees, no two in one place
      const ico = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 5; i++) { const s0 = a + 2 + i * 4.8, l = -H - 9 - rnd(i * 3 + a) * 9, z = 0.8 + rnd(i + 7 + a) * 0.5; if (!c.fits(s0, l, 2)) continue; const y = land(s0, -l - H, 1); c.P(cyl, '#8a5a33', s0, l, y + z, null, [0.2, 2.2 * z, 0.2]); c.P(ico, v => new THREE.Color('#3f9a46').lerp(new THREE.Color('#7cc75a'), clamp((v.y - y - 2 * z) / 2, 0, 1)), s0, l, y + 2.8 * z, null, [1.5 * z, 1.25 * z, 1.5 * z]); }
    } else if (!c.world) { // what stands here, one clear of the other
      const e0 = new THREE.Vector3(), e1 = new THREE.Vector3(), broad = (d, w) => { c.at(a, -H - d, 0, e0, true); c.at(b, -H - d, 0, e1, true); return e0.distanceTo(e1) > w; };   // on the inside of a bend there is less room than along the road
      const pits = q === 1 && ((k % 8) + 8) % 8 === 1 && broad(12, 23.4) && c.fits(m, -H - 9, 11) && stand('pits', m, 8.4, 11, 0, 0.8);
      if (q === 0 && m > 12 && m < c.len + 14 && broad(10, 17) && stand('stand', m, 5.6, 7.4)) c.note(m, -H - 5.4, 2.2);
      if (q === 1 && !pits) { stand('tower', a + 19.5, 9.5, 3); for (let i = 0; i < 4; i++) stand(['camper', 'camp0', 'camp1', 'camper'][i], a + 2.8 + i * 4.3, 8 + rnd(i + a) * 3.4, i % 3 ? 1.7 : 2.4, i * 0.4, 1); }
      if (q === 2) { if (broad(8, 20)) stand('stand2', a + 7.2, 4.6, 5.8); for (let i = 0; i < 2; i++) stand('marquee' + (i + (k >> 2 & 1)), a + 16.6 + i * 1.4, 6.4 + i * 7, 3.3, i, 0.95); }
      if (q === 3) for (let i = 0; i < 3; i++) stand(['marquee2', 'camper', 'camp0'][i], a + 4 + i * 6.4, 7 + rnd(i + a) * 3, i ? 2.4 : 3.3, i * 0.3);
      for (let i = 0; i < (c.lite ? 6 : 11); i++) stand(i % 3 ? i % 3 === 1 ? 'oak' : 'oak2' : 'fir', a + rnd(i * 3.1 + a) * 24, 12.5 + rnd(i * 5.3 + a) * 10, 2.5, i * 2.4, 0.75 + rnd(i + a) * 0.4); for (let i = 0; i < 6; i++) stand('auto' + i % 4, a + 2 + i * 3.4, 25 + (k % 2) * 2, 1.4, Math.PI / 2);
      for (let i = 0; i < 2; i++) { const s = a + 5 + i * 12 + rnd(i + a) * 4; if (c.fits(s, H + 12, 2.4)) c.kit('oak', s, H + 12 + rnd(i + a) * 3, land(s, 12, 0) - 0.4, i * 2, 0.6); }
    } else { const j = [6, 15].find(x => c.fits(a + x, -H - 3.6, 4)); if (j && !c.marks.some(w => w.kind === 'split' && Math.abs(w.s - a - j) < w.half + 5)) c.note(a + j, -H - 2.8, 1.3); }
    // right beside the road: boards and tyres, a marshal, people at the rail, flags
    const free = s => wide(s) < 0.05 && !got.some(g => Math.abs(g[0] - s) < g[2] + 2.4 && g[1] - g[2] < 3);
    const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), room = (s, l, need) => { let w = 1e9; for (const e of [-1, 1]) { c.at(s, l, 0, p0, true); c.at(s + e * 6, l, 0, p1, true); w = Math.min(w, p0.distanceTo(p1)); } return w > need; };   // on the inside of a bend they stand closer
    for (let i = 0; i < 4; i++) { const s = a + 3 + i * 6, t = i % 3 === 2; if (!this.bare && free(s) && free(s - 2.4) && free(s + 2.4) && room(s, -H - 1.75, 5.2)) c.kit(t ? 'tyres' : 'board' + ((i + k + 90) % 3), s, -H - 1.75, land(s, 1.75, 1), 0, 1); }
    for (let i = 0; i < 2; i++) { const s = a + 6 + i * 12; if (!this.bare && wide(s) < 0.05 && room(s, H + 5.4, 5)) c.kit('tyres', s, H + 5.4, land(s, 5.4, 0) - 0.03, 0, 1); }
    if (!this.bare && q === 3 && free(a + 22)) stand('marshal', a + 22, 4, 1.6);
    for (let i = 0; i < 5; i++) { const s = a + 3.2 + i * 4.4 + rnd(i + a) * 1.2; if (free(s) && c.fits(s, -H - 3, 0.8) && !got.some(g => Math.abs(g[0] - s) < g[2] + 0.6 && g[1] - g[2] < 4.4)) c.live(FOLKS[(i + k * 2 + 600) % 6], s, -H - 2.7 - rnd(i * 2 + a) * 0.6, land(s, 2.9, 1), (rnd(i + a) - 0.5) * 0.8, 1); }
    for (const s of [a + 0.4, a + 12]) if (free(s) && c.fits(s, -H - 2.4, 0.5)) c.live('flag' + (((k + (s > a + 5 ? 1 : 0)) % 4 + 4) % 4), s, -H - 2.4, land(s, 2.4, 1), 0.1, 1.1);
    for (const w of c.marks) if (w.kind === 'split') { const u0 = Math.max(a, w.s - w.half), u1 = Math.min(b, w.s + w.half); if (u1 <= u0) continue;
      c.strip(u0, u1, 1.5, s => [c.mid - c.gapAt(s) / 2, 0.02], s => [c.mid + c.gapAt(s) / 2, 0.02], '#86c65c', true); c.strip(u0, u1, 1, s => [c.mid - Math.max(0, c.gapAt(s) / 2 - 1.3), 0.04], s => [c.mid + Math.max(0, c.gapAt(s) / 2 - 1.3), 0.04], '#e3d2a2', true);
      for (let i = 0; i < 6; i++) { const s = w.s + (i / 5 - 0.5) * w.half * 1.5, g = c.gapAt(s); if (s >= a && s < b && g > 1.6) c.kit('bush', s, c.mid + (i % 2 ? 1 : -1) * (g / 2 - 0.75), 0, i, 0.42, false); } }
  },
  /* at the start line: the grid, stands on both sides, the big wheel and the lake ahead */
  line(o) {
    return worldPlace(o, 'circuit', { sky: [[0, '#4aa3e8'], [0.55, '#a9dcf7'], [0.9, '#e6f4fa'], [1, '#dcedf0']], paint: puffs('rgba(255,255,255,.8)', 12, 0.27, 0.43), haze: '#d9ebf2', land: '#74b84f', road: this.road, kerb: ['#e8414f', '#ffffff'], light: { from: [9, 14, 12], sky: '#f7fbff', ground: '#a9c48c', amb: 1.45, key: '#fff6e4', keyK: 2.1 } }, (L, g, w) => {
      const side = i => i % 2 ? 1 : -1, lit = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), flags = [], up = [];
      for (let i = 0; i < (o.lite ? 2 : 4); i++) w.kit('stand', side(i) * 21.5, -6 - Math.floor(i / 2) * 17, 1.25, side(i) * -Math.PI / 2); for (let i = 0; i < 8; i++) w.kit(i % 4 < 2 ? 'board' + (i % 3) : 'tyres', side(i) * 16.9, 6 - Math.floor(i / 2) * 5.6, 1.1, Math.PI / 2);
      for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(flagGeo(i % 4)(), lit); q.position.set(side(i) * 17.7, 0, 3 - Math.floor(i / 2) * 9); q.scale.setScalar(1.5); g.add(q); flags.push(q); } for (const [i, x, y, z, k] of [[0, -30, 17, -62, 1.3], [1, 26, 22, -80, 1.5], [2, 52, 15, -96, 1.3]]) { const q = new THREE.Mesh(own('balloon' + i)(), lit); q.position.set(x, y, z); q.scale.setScalar(k); g.add(q); up.push([q, y]); }
      let turn = null; const at = w.spot(-42.13, -24.08); if (at) { for (const n of ['wheelbase', 'wheel']) { const q = new THREE.Mesh(own(n)(), lit); q.position.set(at[0], n === 'wheel' ? 12.55 : -0.05, at[1]); q.rotation.y = -0.25; g.add(q); turn = q; } }
      return t => { if (turn) turn.rotation.z = t * 0.12; flags.forEach((q, i) => { q.rotation.y = Math.sin(t * 2 + i) * 0.22; }); up.forEach(([q, y], i) => { q.position.y = y + Math.sin(t * 0.4 + i * 2) * 0.7; }); };
    });
  }
};
