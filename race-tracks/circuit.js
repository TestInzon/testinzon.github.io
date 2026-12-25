/* race-tracks/circuit.js: the race day circuit, and the track every other one
   falls back to. Bends to both sides, grandstands full of people, tents, flags,
   a lake in the middle and an airship. */
import { THREE, P, merge, rnd, clamp, lerp, HP, TAU } from '../podium3d-kit.js?v=2';
import { bird, FOLKS } from '../race-life.js?v=2.392.0';
import { bendsOf } from '../race-shapes.js?v=2.392.0';
const ball = new THREE.IcosahedronGeometry(1, 1), trunk = new THREE.CylinderGeometry(0.18, 0.25, 2.2, 7), box = new THREE.BoxGeometry(1, 1, 1), bale = new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12), tent = new THREE.ConeGeometry(1, 1, 8), pole = new THREE.CylinderGeometry(0.05, 0.06, 1, 6);
const FLAG = ['#e8414f', '#ffd24a', '#2f8fe0', '#3fae6a'];
const flagGeo = i => () => { const L = []; P(L, pole, '#e9edf2', [0, 1.7, 0], undefined, [1, 3.4, 1]); P(L, box, FLAG[i], [0.75, 2.95, 0], undefined, [1.4, 0.8, 0.05]); return merge(L); };
function airship() { const L = []; P(L, new THREE.SphereGeometry(1, 20, 12), v => Math.abs(v.y) < 0.35 ? '#e8414f' : '#fbfbf7', [0, 0, 0], undefined, [3.4, 1.25, 1.25]); P(L, box, '#1874B4', [0.2, -1.45, 0], undefined, [1.6, 0.5, 0.6]); for (const r of [0, HP]) P(L, box, '#1874B4', [-3, 0, 0], [r, 0, 0], [1.1, 1.9, 0.12]); return merge(L); }
export default {
  id: 'circuit', flat: { road: '#59616e' },
  sky: '#bfe6ff', fog: ['#bfe6ff', 120, 260], light: { sky: '#f4fbff', ground: '#c3cfd8', amb: 1.5, sun: '#fff6e8', sunK: 1.9, at: [6, 12, 9] },
  road: { base: '#59616e', specks: ['#626b78', '#525a66'] },
  turn: bendsOf('circuit'), climb: s => 0.05 * Math.sin(s / 11),
  marks: Object.assign(c => { const a = 17, b = c.len - 16, n = Math.max(1, Math.round((b - a) / 58)), l = []; for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * (b - a) / n; l.push(i % 2 ? { kind: 'hump', s, half: 4, high: 0.8 } : { kind: 'split', s, half: Math.min(16, (b - a) / 2.2), gap: 5.5, high: 0 }); } return l; }, { plan: { kinds: ['split', 'hump'], make: { split: { half: 16, gap: 5.5, high: 0 }, hump: { half: 4, high: 0.8 } } } }),
  kinds: Object.fromEntries(FLAG.map((_, i) => ['flag' + i, { make: flagGeo(i), move: 'wave' }])),
  flyers: [{ make: airship, n: 1, speed: 1.5, y: 7.5, z: 13, size: 1 }, { make: () => bird('#f4f6f8', '#cfd8e2'), n: 6, flock: 3, speed: 4.2, y: 5, z: 8, size: 0.8, flap: 7 }],
  piece(L, c) {
    const { a, b, H, k } = c, mown = l => (v, s) => c.tint(Math.floor(s / 4) % 2 ? '#82c757' : '#8dcf62', s, l);
    c.strip(a, b, 2, () => [-H - 22, -0.05], () => [-H - 0.2, -0.05], mown(-H - 11)); c.strip(a, b, 2, () => [H + 0.2, -0.05], () => [H + 26, -0.05], mown(H + 13));
    if (!c.map) c.strip(a, b, 3, () => [-H - 29, -0.04], () => [-H - 22, -0.04], '#f3dfa6'); if (!c.map) c.strip(a, b, 6, () => [-H - 95, -0.08], () => [-H - 29, -0.08], '#3fb6e8');
    const tree = (s, l, z) => { if (!c.fits(s, l, 1.6 * z)) return; c.P(trunk, '#8a5a33', s, l, 1.1 * z, null, [z, z, z]); c.P(ball, v => new THREE.Color('#3f9a46').lerp(new THREE.Color('#7cc75a'), clamp((v.y - 2 * z) / 2, 0, 1)), s, l, 2.8 * z, null, [1.5 * z, 1.25 * z, 1.5 * z]); };
    const at = c.a + 12, stand = (c.map ? k % 2 === 0 : k % 3 === 0) && at > 12 && at < c.len + 14 && [-8, 0, 8].every(x => c.fits(at + x, -H - 6.4, 1));
    if (stand) { // a grandstand along the far side
      c.note(at, -H - 4.4, 1.9);
      const w = 15, rows = 3, l0 = -H - 3.2; for (let r = 0; r < rows; r++) for (let x = -w / 2 + 1.25; x < w / 2; x += 2.5) { c.P(box, r % 2 ? '#dfe6ee' : '#f4f7fa', at + x, l0 - r * 1.25, (0.7 + r * 0.8) / 2, null, [2.55, 0.7 + r * 0.8, 1.25]); }
      for (let x = -w / 2 + 1.25; x < w / 2; x += 2.5) { c.P(box, '#1874B4', at + x, l0 + 0.72, 0.5, null, [2.55, 1, 0.12]); }
      for (let r = 0; r < rows; r++) for (let i = 0; i < 9; i++) if (rnd(i * 7 + r * 13 + k) > 0.22) c.live(FOLKS[Math.floor(rnd(i + r * 5 + k * 3) * 6)], at - w / 2 + 1.1 + i * 1.6 + rnd(i + r) * 0.4, l0 - r * 1.25, 0.7 + r * 0.8, 0, 0.95);
      for (const x of [-w / 2 - 0.6, w / 2 + 0.6]) c.live('flag' + ((k + (x > 0 ? 1 : 0)) % 4 + 4) % 4, at + x, l0, 0, 0.1, 1.15);
    } else {
      for (let i = 0; i < 6; i++) { const s = a + (i + rnd(i + a)) * 4, d = 5 + rnd(i * 3 + a) * 14; tree(s, -H - d, 0.8 + rnd(i + 7 + a) * 0.5); }
      if ((k + 300) % 3 === 1 && c.fits(a + 16, -H - 7.5, 5)) { const s = a + 14, l = -H - 5.5; for (const [x, col] of [[0, '#e8414f'], [4.4, '#ffd24a']]) { c.P(box, '#fbf6ea', s + x, l, 0.8, null, [3, 1.6, 3]); c.P(tent, col, s + x, l, 2.35, [0, TAU / 16, 0], [2.5, 1.5, 2.5]); } for (let i = 0; i < 4; i++) c.live(FOLKS[(i + k * 2 + 600) % 6], s - 2 + i * 1.9, -H - 2.2 - rnd(i) * 0.8, 0, (rnd(i) - 0.5) * 0.7, 0.95); }
    }
    for (let i = 0; i < 3; i++) { const s = a + 3 + i * 8 + rnd(i + a) * 3; if (i % 2) for (let j = 0; j < 3; j++) c.P(bale, j === 1 ? '#f0cf6a' : '#e3bd55', s + j * 1.15, H + 1.7, 0.55, [HP, 0, 0]); else tree(s, H + 5 + rnd(i + a) * 5, 0.75); }
    for (let i = 0; i < 2; i++) c.P(box, FLAG[(k * 2 + i + 800) % 4], a + 6 + i * 12, -H - 1.3, 0.55, null, [5, 0.9, 0.18]);
    for (const m of c.marks) if (m.kind === 'split') { const u0 = Math.max(a, m.s - m.half), u1 = Math.min(b, m.s + m.half); if (u1 <= u0) continue;
      c.strip(u0, u1, 1.5, s => [c.mid - c.gapAt(s) / 2, 0.02], s => [c.mid + c.gapAt(s) / 2, 0.02], '#8dcf62', true); c.strip(u0, u1, 1, s => [c.mid - Math.max(0, c.gapAt(s) / 2 - 1.3), 0.04], s => [c.mid + Math.max(0, c.gapAt(s) / 2 - 1.3), 0.04], '#55bff0', true);
      for (let i = 0; i < 6; i++) { const s = m.s + (i / 5 - 0.5) * m.half * 1.5, g = c.gapAt(s); if (s >= a && s < b && g > 1.6) c.P(ball, '#5cb84f', s, c.mid + (i % 2 ? 1 : -1) * (g / 2 - 0.75), 0.25, null, [0.6, 0.4, 0.45], false); } }
  }
};
