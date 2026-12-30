/* race-tracks/mountain.js: the Mountain. A path of trodden earth winds up around it, always
   with the mountain on the far side; the greenery is lush at the foot and
   white at the top (the owner, 25 Dec 2026: "nice fading from green to a white
   capped top", "with a river flowing through it"). way: 0 is the foot, 1 the top.
   Wherever the river passes, it leaps over the path as a waterfall, and the riders go behind it (26 Dec 2026). */
import { THREE, P, merge, rnd, clamp, lerp, TAU, slopes, ledge, parting, markers, patch, fall, worldPlace } from '../race-works.js?v=2.1016.0';

import { thing } from '../race-world.js?v=2.1016.0';
import { bird, circling } from '../race-life.js?v=2.1016.0';

/* the only animals up here are white doves (the owner, 26 Dec 2026); without the world's files a plainer one */
const dove = () => (thing('dove') || bird('#ffffff', '#ffffff', '#f4f7fb', 1.1)).clone(), sitting = () => (thing('dovesit') || bird('#ffffff', '#ffffff', '#f4f7fb', 0.4)).clone();
/* the tree with its twelve fruits, drawn for the film (mountain3d.js): it stands at the very top. Without it the top is the snow alone. */
const grand = await import('../mountain3d.js?v=2.1016.0').catch(() => null);

const C = h => new THREE.Color(h), LOW = [C('#3f7a30'), C('#5f9f40'), C('#8cbc54')], TOP = [new THREE.Color(0.80, 0.90, 0.98), new THREE.Color(0.95, 0.99, 1.03), new THREE.Color(1.08, 1.09, 1.1)], t0 = new THREE.Color(), t1 = new THREE.Color();
const soft = (x, a, b) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, white = h => soft(h, 0.56, 0.96);
/* the greenery at height h; n (0 to 1) picks darker or lighter leaves */
export function shade(h, n = 0.5, out = new THREE.Color()) { const a = clamp(n, 0, 0.999) * 2, i = Math.floor(a), k = a - i; t0.copy(LOW[i]).lerp(LOW[i + 1], k); t1.copy(TOP[i]).lerp(TOP[i + 1], k); return out.copy(t0).lerp(t1, white(h)); }
const stoneAt = (h, i) => C(['#8f887a', '#a59d8c', '#6f695e'][i]).lerp(C('#eef4f7'), white(h) * 0.72);
const FRUITS = ['fruit0', 'fruit1', 'fruit2', 'fruit3'];
const ROAD = { dirt: true, base: '#b08a60', rut: '#886544', pale: '#d9bd92', specks: ['#957150', '#d6bb95'], tuft: '#6f9a45', dust: '#d8c3a2' };

export default {
  id: 'mountain', world: true, grand: true, flat: { road: '#a98459', a: '#58b04a', b: '#eef4f6' },
  sky: '#cfeaf7', fog: ['#d8eef8', 110, 260], light: { sky: '#f6fcff', ground: '#9fb98f', amb: 1.45, sun: '#fff3dc', sunK: 2.1, at: [5, 12, 8] },
  road: ROAD,
  /* always round the mountain, now tighter, now wider */
  turn: (s, c) => (1 / lerp(56, 40, c.way(s))) * (1 + 0.55 * Math.sin(s / 13 + 0.6)),
  climb: s => 0.13 + 0.1 * Math.sin(s / 9.5 - 0.4),
  /* never near the start or the finish, where who is ahead decides the round, does the water fall between them and the eye */
  marks: Object.assign(c => {
    const a = 15, b = c.len - 14, n = Math.max(1, Math.round((b - a) / 46)), kinds = ['fall', 'split', 'tunnel', 'hump'], l = [], first = Math.round(c.from * 8);
    for (let i = 0; i < n; i++) { let kind = kinds[(i + first) % 4]; const s = a + (i + 0.5) * (b - a) / n; if (kind === 'fall' && (s < 30 || s > c.len - 34)) kind = 'hump'; l.push(kind === 'fall' ? { kind, s, half: 5 } : kind === 'split' ? { kind, s, half: 21, gap: 6, high: 3.2 } : kind === 'tunnel' ? { kind, s, half: 8 } : { kind, s, half: 4, high: 0.9 }); }
    return l;
  }, { plan: { kinds: ['split', 'tunnel', 'hump'], make: { fall: { half: 5 }, split: { half: 21, gap: 6, high: 3.2 }, tunnel: { half: 8 }, hump: { half: 4, high: 0.9 } } } }),
  /* blossoms and light in the air, trees full of fruit, and of all animals only white doves: across the road, on the grass and round the mountain */
  kinds: { dove: { make: sitting, move: 'graze' } },
  flyers: [{ make: dove, wings: true, n: 9, flock: 3, speed: 5.2, y: 4.8, z: 3.5, size: 0.95, loose: true }],
  /* seen from the air they go round the mountain in threes, always clear of its slope */
  over([hx, hz], high, lite) {
    const n = lite ? 9 : 18, ring = Array.from({ length: n / 3 }, (_, g) => { const y = 24 + (g * 17) % 58, top = r => { let m = 0; for (let k = 0; k < 24; k++) m = Math.max(m, high(hx + Math.cos(k * TAU / 24) * r, hz + Math.sin(k * TAU / 24) * r)); return m; }; let r = 16; while (r < 170 && top(r) > y - 9) r += 3; return [y, r + 6]; });
    return circling(dove, n, i => { const [y, r] = ring[Math.floor(i / 3)]; return [hx, y + (i % 3) * 1.3, hz, r + (i % 3) * 1.6]; }, 2);
  },
  air: { n: 54, colors: ['#ffffff', '#ffe9f2', '#fff3c4', '#ffffff'], size: 0.2, wind: [1.1, 0.55], opacity: 0.9 },
  piece(L, c) {
    const { a, b, H, at, way } = c, bed = s => { let k = 0; for (const m of c.marks) if (m.kind === 'fall') k = Math.max(k, c.bump(s, m.s, 1.6, 4.2)); return k; };
    // up on the far side, down on the near one; the river has its bed above, and a gorge below
    const land = (s, d, far) => { if (c.world) return 0; const e = Math.max(0, d - 1.4), k = bed(s), w = (Math.sin(s * 0.21 + d * 0.3) * 0.5 + Math.sin(s * 0.083 - d * 0.17) * 0.9) * Math.min(1, e / 5) + (patch(s * 1.3, d * 1.3, 4) - 0.5) * 1.3 * Math.min(1, e / 3); return far ? lerp(e * 0.78 + w, Math.max(e * 0.78, d < 11.5 ? Math.min(6.3, (d - 0.9) * 1.35) : 6.3 + (d - 11.5) * 0.72), k) - 0.12 : -e * 0.62 + w * (1 - k) - 0.12 - k * 5.2 * soft(d, 1.6, 5); };
    const hue = (s, d, f, v) => { const h = way(s) + (f ? d : -d) * 0.0065 + (patch(v.x, v.z, 7) - 0.5) * 0.16, n = patch(v.x, v.z, 3.2, 5), k = bed(s), col = shade(h, 0.1 + n * 0.8, new THREE.Color()); const st = Math.max(soft(n + patch(v.x, v.z, 1.7, 9) * 0.5, 0.98, 1.16) * soft(d, 3, 7), k * soft(d, 1.2, 3) * 0.85); if (st > 0.01) col.lerp(stoneAt(h, 0), st); return col; };
    slopes(c, [0.7, 1.6, 2.8, 4.4, 6.5, 9, 12, 15.5, 19.5, 25], [0.7, 1.6, 2.8, 4.4, 6.5, 9, 12, 16, 21], land, hue); markers(c, { band: ['#e8414f', '#ffffff'] });
    const spot = (i, far, lo, hi) => { const s = a + rnd(i * 3.1 + a) * (b - a), d = lo + rnd(i * 5.3 + a + 9) * (hi - lo); return [s, (far ? -1 : 1) * (H + d), land(s, d, far), d]; }, open = s => bed(s) < 0.1, top = c.len + 2.5, last = grand && c.to > 0.97, clear = s => open(s) && !(last && Math.abs(s - top) < 7);
    if (!c.world) { // trees full of fruit, firs higher up, one clear of the other
      const got = [], stand = (n, i, far, lo, hi, r, k0, k1, sink = 0.2) => { const [s, l, y] = spot(i, far, lo, hi); if (!clear(s) || got.some(g => Math.hypot(g[0] - s, g[1] - l) < g[2] + r)) return; if (c.near(s, 'tunnel', 3) && far && l > -H - 11) return; got.push([s, l, r]); c.kit(typeof n === 'function' ? n(way(s) + (far ? 0.05 : -0.05), i) : n, s, l, y - sink, i * 2.4, k0 + rnd(i + a) * (k1 - k0), true, white(way(s) + (far ? 0.07 : -0.04) + (rnd(i + a * 3) - 0.5) * 0.12)); };
      const tree = (h, i) => rnd(i * 7 + a) < 0.08 + h * 0.2 ? 'fir' : rnd(i + a) < 0.86 ? (i % 40 < 9 ? FRUITS[Math.floor(rnd(i * 3 + a) * 4)] : 'fruitmid') : 'oakmid', N = c.lite ? 16 : 30;
      for (let i = 0; i < N; i++) stand(tree, i, 1, i < 9 ? 3.6 : 7, i < 9 ? 11 : 23, 1.75, 0.75, 1.1); for (let i = 0; i < N * 0.6; i++) stand(tree, i + 40, 0, 6.5, 19, 1.75, 0.6, 0.9);
      for (let i = 0; i < N * 0.9; i++) stand('bush', i + 70, i % 3 ? 1 : 0, 2.2, 14, 0.9, 0.6, 1.05); for (let i = 0; i < 6; i++) stand(i % 2 ? 'rock' : 'rock1', i + 120, i % 2, 2.4, 13, 0.8, 0.4, 0.9, 0.12); }
    for (let i = 0; i < 16; i++) { const [s, l, y] = spot(i + 160, i % 3, 1.3, 5), h = way(s); if (open(s)) c.kit('flowers' + (h > 0.72 ? 2 : i % 4), s, l, y, i, 1.1 + rnd(i) * 0.6); }
    if (!c.map) for (let q = 0; q < 1; q++) { const s0 = a + 5 + rnd(a + 71) * (b - a - 10), l0 = -H - 2.6 - rnd(a + 73) * 1.2; if (rnd(a + 77) < 0.75 && clear(s0) && !c.near(s0, 'tunnel', 5) && !c.near(s0, 'fall', 7)) for (let i = 0; i < 4; i++) { const s = s0 + (rnd(a + i * 7) - 0.5) * 3.4, l = l0 - rnd(a + i * 11 + 3) * 1.6; if (c.fits(s, l, 0.4)) c.live('dove', s, l, land(s, -l - H, 1) - 0.02, rnd(a + i * 5) * TAU, 1.35); } }
    if (last && top >= a && top < b) { // the end of the road up: the tree
      const t = grand.tree({ mini: true }), l = -H - 3.6; at(top, l, land(top, 3.6, 1) - 0.1, t.position); t.rotation.y = c.turned(top); c.g.add(t); t.traverse(m => { if (m.geometry) c.own(m.geometry), c.own(m.material); }); if (t.tick) c.ticks(t.tick);
      for (let i = 0; i < 26; i++) { const q = i / 26 * TAU, r = 3 + rnd(i) * 2.5, s = top + Math.cos(q) * r * 1.6, d = 4 + Math.sin(q) * r * 0.7; if (d > 1.5) c.kit('flowers' + i % 4, s, -H - d, land(s, d, 1), i, 1.6); } }
    for (const m of c.marks) { const h = way(m.s);
      if (m.kind === 'fall') { const y0 = c.world && m.s >= a && m.s < b ? c.high(m.s) : 0; fall(c, m, { white: white(h + 0.05), down: d => c.world ? c.place(m.s, H + Math.max(1.3, d), 0)[1] - y0 : land(m.s, d, 0) + 0.35, up: d => land(m.s, d, 1) + 0.35 }); }
      if (m.kind === 'tunnel') ledge(c, m, { white: white(h) });
      if (m.kind === 'split') parting(c, m, { floor: (v, s) => shade(way(s), patch(v.x, v.z, 2)), wall: '#cdbfa6', cap: '#f0e6d2', arch: '#4b4338', dress: (s, l, i) => c.kit(i % 3 === 1 ? 'rock1' : 'bush', s, l, 0, i * 2, i % 3 === 1 ? 0.4 : 0.62, false, white(way(s))) });
    }
  },
  /* at the start line the whole mountain stands behind the cars, with the river coming down it */
  line(o) {
    const f = clamp(o.from, 0, 1);
    return worldPlace(o, 'mountain', { sky: [[0, '#4fa8e8'], [0.55, '#a9dcf6'], [0.9, '#e4f3f7'], [1, '#e9f4f0']], haze: '#dcebee', road: ROAD, light: { from: [9, 14, 12], sky: '#f2faff', ground: '#9fb98f', amb: 1.45, key: '#fff1d8', keyK: 2.2 } }, (L, g, w) => {
      for (let i = 0; i < (o.lite ? 22 : 46); i++) { const k = i % 2 ? 1 : -1; w.kit(i % 9 === 4 ? 'fir' : FRUITS[i % 4], k * (20 + rnd(i) * 26), -30 + rnd(i + 60) * 36, 0.85 + rnd(i + 30) * 0.5, i); }
      for (let i = 0; i < (o.lite ? 34 : 60); i++) { const k = i % 2 ? 1 : -1, x = k * (16 + rnd(i + 200) * 12), z = -20 + rnd(i + 260) * 30; if (i % 3) w.kit('flowers' + i % 4, x, z, 1.4, i); else w.kit(i % 2 ? 'bush' : 'rock1', x, z, 0.5 + rnd(i) * 0.4, i); }
      const up = circling(dove, o.lite ? 6 : 9, i => [(Math.floor(i / 3) - 1) * 9, 9.5 + Math.floor(i / 3) * 2.2 + (i % 3) * 0.7, -30 - Math.floor(i / 3) * 5, 11 + (i % 3) * 1.1], 1.25); g.add(up); return up.userData.tick;
    });
  }
};
