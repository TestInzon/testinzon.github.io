/* The places Impostor can be played in. Each one is drawn by code (a few KB), stands on the same
   table at the same height with the same lamp above it, and moves by time alone, so every phone
   shows the same thing at the same moment. A place never knows who the impostor is.
   place = { group, update(t, {calm, dim, flash}), light: {...}, wall: distance for the shadow, floor } */
import { THREE, P, merge, S, RB, rod, TAU, HP, toon, solid, canvasTex, shaft, specks, rnd, ease, clamp, lerp } from './stage.js';
import { lathe, leaf, xf } from './kit.js';
import { person, stroll } from './townsfolk.js';
import { WEAR } from './wardrobe.js';
import { sky } from './scenery.js';
export const FLOOR = -1.9, C = h => new THREE.Color(h);
export const box = (L, w, h, d, c, p, r) => P(L, new THREE.BoxGeometry(w, h, d), c, p, r);
export const cyl = (L, a, b, h, c, p, r, n = 16) => P(L, new THREE.CylinderGeometry(a, b, h, n), c, p, r);
export const shade = (c, k) => '#' + C(c).multiplyScalar(k).getHexString();
export function flicker(t, s = 0) { return 0.86 + 0.09 * Math.sin(t * 9 + s) + 0.05 * Math.sin(t * 23 + s * 3); }

/* scenery shots: { d seconds, out: the set outside, at(u) -> [lens, looking at, up-down view in degrees], still picture at u = 1 }. All slow: a push, a drift to the right, a pan. */
const mixV = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), slow = u => u * 0.75 + u * u * (3 - 2 * u) * 0.25;
export const B = (d, p0, p1, q0, q1, f0, f1, o = {}) => ({ d, ...o, at: u => { const k = slow(u); return [mixV(p0, p1, k), mixV(q0, q1, k), f0 + (f1 - f0) * k]; } });
const cityV = (x, y, z) => [300 + x, y, z];
const STUDY_B = {
  sky: B(5, cityV(-13, 33, 50), cityV(-1.5, 11.5, 20), cityV(0, 9, 0), cityV(0, 8.2, 2), 44, 36, { out: 1 }),
  bird: B(4.4, cityV(-9, 27, 12), cityV(-3, 26, 12), cityV(-9, 0, 8.6), cityV(-3, 0, 8.6), 40, 40, { out: 1 }),
  street: B(4, cityV(-9.6, 1.9, 15.2), cityV(-8.2, 1.9, 15.2), cityV(1, 2.0, 6), cityV(3.4, 2.2, 6), 46, 43, { out: 1 }),
  clock: B(3.6, [-3.2, 1.5, -2.6], [-3.9, 1.8, -3.6], [-5.6, 1.7, -8.3], [-5.6, 2.0, -8.3], 44, 38, { lit: 1 }),
  fire: B(3.6, [3.4, 0.6, 3.9], [3.7, 0.4, 2.9], [7.8, -0.3, 1.0], [8, -0.6, 1.2], 40, 36),
  board: B(3.8, [-4.4, 2.3, 1.2], [-4.6, 2.5, -1.2], [-8.4, 2.4, 0.2], [-8.4, 2.5, -2.4], 42, 38, { lit: 1 }) };
/* ---------- 1. the detective's room ---------- */
function study(kit) {
  const g = new THREE.Group(), M = kit.set, L = [], G = [], W = 8.6, H = 5.9, up = [];
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  // floor boards, rug
  for (let i = 0; i < 17; i++) { const z = -W + 0.5 + i * 1.06; box(L, W * 2, 0.1, 1.02, shade('#7a4a2c', 0.8 + rnd(i) * 0.35), [0, FLOOR - 0.05, z]); for (let k = 0; k < 3; k++) box(L, 0.03, 0.105, 1.02, '#3a2114', [(rnd(i * 3 + k) - 0.5) * W * 2, FLOOR - 0.05, z]); }
  cyl(L, 5.2, 5.2, 0.03, '#7d2230', [0, FLOOR + 0.015, 0], [0, 0, 0], 64); cyl(L, 4.95, 4.95, 0.036, '#d9a441', [0, FLOOR + 0.015, 0], [0, 0, 0], 64); cyl(L, 4.8, 4.8, 0.042, '#8f2a38', [0, FLOOR + 0.015, 0], [0, 0, 0], 64); cyl(L, 3.9, 3.9, 0.048, '#6d1c2a', [0, FLOOR + 0.015, 0], [0, 0, 0], 64);
  // four walls: panelling below, striped paper above, rail and cornice
  for (let s = 0; s < 4; s++) {
    const w = [], hole = s === 0 ? 2.05 : 0; // s 0 back (-z, the window), 1 right (+x), 2 front (+z), 3 left (-x)
    for (let i = 0; i < 17; i++) { const x = -W + (i + 0.5) * W * 2 / 17; if (Math.abs(x) < hole) { box(w, W * 2 / 17, 1.1, 0.12, i % 2 ? '#24505a' : '#1f4650', [x, H - 0.55, 0]); continue; } box(w, W * 2 / 17, H - FLOOR - 1.9, 0.12, i % 2 ? '#24505a' : '#1f4650', [x, (H + FLOOR + 1.9) / 2, 0]); }
    box(w, W * 2, 1.9, 0.16, '#5b3420', [0, FLOOR + 0.95, 0]);
    for (let i = 0; i < 11; i++) { const x = -W + (i + 0.5) * W * 2 / 11; P(w, RB(1.22, 1.22, 0.1, 0.05), '#6d4229', [x, FLOOR + 0.95, 0.1]); P(w, RB(0.94, 0.94, 0.06, 0.03), '#5b3420', [x, FLOOR + 0.95, 0.15]); }
    box(w, W * 2, 0.14, 0.3, '#7b4c30', [0, FLOOR + 1.93, 0.05]); box(w, W * 2, 0.26, 0.34, '#4a2a1a', [0, FLOOR + 0.12, 0.05]); box(w, W * 2, 0.3, 0.4, '#4a2a1a', [0, H - 0.12, 0.08]);
    const a = [0, -HP, Math.PI, HP][s]; xf(L, w, [[0, 0, -W], [W, 0, 0], [0, 0, W], [-W, 0, 0]][s], [0, a, 0]);
  }
  box(L, W * 2, 0.1, W * 2, '#2a1a14', [0, H + 0.05, 0]); for (const x of [-5, 0, 5]) box(L, 0.4, 0.4, W * 2, '#4a2a1a', [x, H - 0.1, 0]);
  // the window: night city, moon, rain, a train of lit windows sliding by
  const wy = 2.35, wh = 4.7, sky = canvasTex(512, 512, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#10183c'); q.addColorStop(0.7, '#33407c'); q.addColorStop(1, '#5a5a96'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(360, 118, 44, 0, TAU); c.fill(); c.globalAlpha = 0.16; c.beginPath(); c.arc(360, 118, 82, 0, TAU); c.fill(); c.globalAlpha = 1;
    for (const [col, base, n] of [['#1c2450', 300, 9], ['#0f1530', 370, 7]]) for (let i = 0; i < n; i++) { const bw = 40 + rnd(i + n) * 50, x = i * w / n - 6, y = base - rnd(i * 5 + n) * 130; c.fillStyle = col; c.fillRect(x, y, bw + 14, h); c.fillStyle = '#ffcf66'; for (let k = 0; k < 26; k++) if (rnd(i * 31 + k + n) > 0.62) c.fillRect(x + 8 + (k % 4) * 13, y + 14 + Math.floor(k / 4) * 22, 7, 11); } });
  const pane = add(new THREE.Mesh(new THREE.PlaneGeometry(4.1, wh), new THREE.MeshBasicMaterial({ map: sky })), 0, wy, -W - 0.02);
  const dayT = canvasTex(512, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#6fb6ee'); q.addColorStop(0.6, '#ffd9a8'); q.addColorStop(1, '#ffc08a'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#fff7dc'; c.beginPath(); c.arc(150, 170, 40, 0, TAU); c.fill(); c.globalAlpha = 0.35; c.beginPath(); c.arc(150, 170, 80, 0, TAU); c.fill(); c.globalAlpha = 0.9; c.fillStyle = '#fff'; for (const [x, y, k] of [[330, 90, 1], [90, 60, 0.7], [430, 190, 0.8]]) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + i * 22 * k, y - (i % 2) * 9, 20 * k, 0, TAU); c.fill(); } c.globalAlpha = 1; for (const [col, base, n] of [['#8f8fc0', 300, 9], ['#5f6799', 370, 7]]) for (let i = 0; i < n; i++) { const bw = 40 + rnd(i + n) * 50, x = i * w / n - 6, y = base - rnd(i * 5 + n) * 130; c.fillStyle = col; c.fillRect(x, y, bw + 14, h); c.fillStyle = 'rgba(255,240,210,.45)'; for (let k = 0; k < 26; k++) if (rnd(i * 31 + k + n) > 0.4) c.fillRect(x + 8 + (k % 4) * 13, y + 14 + Math.floor(k / 4) * 22, 7, 11); } });
  const dayM = new THREE.MeshBasicMaterial({ map: dayT, transparent: true, opacity: 0 }); add(new THREE.Mesh(new THREE.PlaneGeometry(4.1, wh), dayM), 0, wy, -W + 0.0);
  const ray = shaft(1.6, 3.4, 9, '#ffe2a8', 0); ray.position.set(0, 4.2, -W + 0.4); ray.rotation.x = -1.02; g.add(ray);
  const tramT = canvasTex(256, 32, (c, w, h) => { c.fillStyle = '#0c1024'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = i % 4 === 3 ? '#0c1024' : '#ffe08a'; c.fillRect(6 + i * 28, 7, 20, 13); } });
  const tram = add(new THREE.Mesh(new THREE.PlaneGeometry(3, 0.34), new THREE.MeshBasicMaterial({ map: tramT })), 0, 0.62, -W + 0.0);
  const drops = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.018, 0.34), new THREE.MeshBasicMaterial({ color: '#b9cdf5', transparent: true, opacity: 0.5 }), 70), dm = new THREE.Object3D(); add(drops, 0, 0, -W + 0.03);
  for (const x of [-2.1, 0, 2.1]) box(L, 0.16, wh, 0.3, '#7b4c30', [x, wy, -W + 0.06]); for (const y of [0.02, 1.9, 3.3, 4.75]) box(L, 4.4, y === 1.9 || y === 3.3 ? 0.1 : 0.2, 0.3, '#7b4c30', [0, y, -W + 0.06]); P(L, RB(5, 0.16, 0.7, 0.05), '#8a5636', [0, -0.08, -W + 0.3]);
  for (const k of [1, -1]) { const cur = []; for (let i = 0; i < 6; i++) cyl(cur, 0.17, 0.2, 5.4, i % 2 ? '#8f2a38' : '#7d2230', [k * (2.4 + i * 0.22), 2.25, -W + 0.42], [0, 0, 0], 10); P(cur, new THREE.TorusGeometry(0.62, 0.07, 8, 20), '#d9a441', [k * 2.95, 1.0, -W + 0.42], [HP, 0, 0], [1, 0.45, 1]); L.push(...cur); }
  rod(L, [-4, 4.98, -W + 0.42], [4, 4.98, -W + 0.42], 0.06, '#d9a441');
  // left wall: the case board with photos and string
  const bd = []; P(bd, RB(5.2, 3.2, 0.14, 0.05), '#8a5636', [0, 0, 0]); P(bd, RB(4.9, 2.9, 0.1, 0.03), '#c99a63', [0, 0, 0.06]);
  const pins = []; for (let i = 0; i < 11; i++) { const x = (i % 4 - 1.5) * 1.18 + (rnd(i) - 0.5) * 0.3, y = (1 - Math.floor(i / 4)) * 0.92 + (rnd(i + 5) - 0.5) * 0.2, r = (rnd(i + 9) - 0.5) * 0.35; pins.push([x, y]); box(bd, 0.66, 0.74, 0.03, i % 3 === 1 ? '#ffe9a8' : '#f6efe0', [x, y, 0.13], [0, 0, r]); if (i % 3 !== 1) box(bd, 0.52, 0.46, 0.02, ['#41598a', '#6a7a52', '#8a5a6a'][i % 3], [x - 0.07 * r, y + 0.07, 0.15], [0, 0, r]); else for (let k = 0; k < 4; k++) box(bd, 0.4, 0.03, 0.02, '#8a7a5a', [x, y + 0.18 - k * 0.12, 0.15], [0, 0, r]); P(bd, S(0.05, 10, 8), '#d83a3a', [x, y + 0.27, 0.2]); }
  for (const [a, b] of [[0, 5], [5, 2], [2, 7], [5, 9], [9, 10], [4, 5]]) rod(bd, [pins[a][0], pins[a][1] + 0.27, 0.22], [pins[b][0], pins[b][1] + 0.27, 0.22], 0.016, '#e0403c', 0.016, 6);
  xf(L, bd, [-W + 0.16, 2.45, -1.2], [0, HP, 0]);
  // filing cabinet, globe
  P(L, RB(1.1, 2.5, 1.3, 0.06), '#4b5a52', [-W + 0.75, FLOOR + 1.25, 3.4]); for (let i = 0; i < 3; i++) { P(L, RB(0.08, 0.68, 1.1, 0.03), '#5b6d63', [-W + 1.32, FLOOR + 0.5 + i * 0.78, 3.4]); box(L, 0.06, 0.06, 0.36, '#d9a441', [-W + 1.4, FLOOR + 0.5 + i * 0.78, 3.4]); }
  // right wall: bookcase and the fire
  const bk = []; P(bk, RB(3.6, 5.2, 0.7, 0.05), '#4a2a1a', [0, 0, 0]); for (let r = 0; r < 5; r++) { box(bk, 3.3, 0.86, 0.1, '#2a1710', [0, -2.05 + r * 1.02, 0.32]); let x = -1.55, i = 0; while (x < 1.45) { const w = 0.12 + rnd(r * 40 + i) * 0.13, h = 0.56 + rnd(r * 17 + i) * 0.24, ti = rnd(r * 9 + i * 7) > 0.86 ? 0.2 : 0; box(bk, w, h, 0.4, ['#8f2a38', '#2f5d6b', '#c48a3a', '#4d6e4b', '#5a3d6b', '#b8a888', '#274060'][Math.floor(rnd(r * 13 + i * 3) * 7)], [x + w / 2, -2.46 + r * 1.02 + h / 2, 0.42], [0, 0, ti]); x += w + 0.02 + ti * 0.6; i++; } }
  xf(L, bk, [W - 0.4, FLOOR + 2.6, -4.6], [0, -HP, 0]);
  const fp = []; box(fp, 3.4, 2.7, 0.7, '#7d5a4a', [0, 0, 0]); for (let r = 0; r < 7; r++) for (let i = 0; i < 6; i++) P(fp, RB(0.52, 0.33, 0.1, 0.04), shade('#9a5a46', 0.8 + rnd(r * 7 + i) * 0.4), [-1.4 + i * 0.56 + (r % 2) * 0.12, -1.15 + r * 0.38, 0.36]); box(fp, 1.8, 1.7, 0.2, '#120a0c', [0, -0.5, 0.4]); P(fp, RB(3.9, 0.22, 1.0, 0.05), '#5b3420', [0, 1.42, 0.1]); box(fp, 1.9, 4, 0.5, '#6b4a3c', [0, 3.4, -0.05]); for (const k of [-0.5, 0.5]) cyl(fp, 0.13, 0.13, 1.3, '#4a2a1a', [0, -1.18, 0.6 + k * 0.2], [0, k * 0.4, HP], 10);
  P(fp, S(0.2, 14, 10), '#d9a441', [-1.3, 1.72, 0.2]); cyl(fp, 0.09, 0.12, 0.5, '#e8dcc4', [1.35, 1.75, 0.2]); cyl(fp, 0.09, 0.12, 0.36, '#e8dcc4', [1.05, 1.68, 0.2]);
  xf(L, fp, [W - 0.4, FLOOR + 1.35, 1.2], [0, -HP, 0]);
  const flames = []; for (let i = 0; i < 6; i++) { const f = []; lathe(f, [[0.001, 0], [0.2, 0.12], [0.22, 0.32], [0.12, 0.62], [0.001, 0.95]], ['#ff7a2a', '#ffb13a', '#ffe08a'][i % 3]); const m = new THREE.Mesh(merge(f), kit.glow); const k = 1 - (i % 3) * 0.24; m.userData = { s: i * 1.7, k }; add(m, W - 0.98 - (i % 3) * 0.1, FLOOR + 0.3, 1.2 + (i - 2.5) * 0.23); flames.push(m); }
  // front wall: the door, hat stand with coat
  const dr = []; P(dr, RB(2.2, 4.6, 0.2, 0.05), '#5b3420', [0, 0, 0]); box(dr, 2.7, 0.24, 0.3, '#7b4c30', [0, 2.4, 0]); for (const k of [1, -1]) box(dr, 0.24, 4.7, 0.3, '#7b4c30', [k * 1.22, 0, 0]); P(dr, RB(1.6, 1.4, 0.1, 0.03), '#6d4229', [0, -1.35, 0.1]); P(dr, S(0.12, 14, 10), '#d9a441', [0.85, -0.3, 0.22]); xf(L, dr, [-2.4, FLOOR + 2.3, W - 0.16], [0, Math.PI, 0]);
  const gl = canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#f7d58c'; c.fillRect(0, 0, w, h); const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(190,120,40,.35)'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2114'; c.font = '100px Bangers,sans-serif'; c.textAlign = 'center'; c.fillText('13', w / 2, 150); c.strokeStyle = '#3a2114'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2 - 6, 216, 26, 0, TAU); c.moveTo(w / 2 + 13, 236); c.lineTo(w / 2 + 34, 260); c.stroke(); });
  const gp = add(new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2), new THREE.MeshBasicMaterial({ map: gl })), -2.4, FLOOR + 3.3, W - 0.3); gp.rotation.y = Math.PI;
  const silT = canvasTex(256, 320, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(70,42,24,.62)'; c.beginPath(); c.ellipse(w / 2, h, 74, 150, 0, Math.PI, TAU); c.fill(); c.beginPath(); c.arc(w / 2, 142, 42, 0, TAU); c.fill(); c.beginPath(); c.ellipse(w / 2, 110, 58, 11, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(w / 2, 104, 36, 40, 0, Math.PI, TAU); c.fill(); });
  silT.wrapS = silT.wrapT = THREE.ClampToEdgeWrapping; const sil = add(new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2), new THREE.MeshBasicMaterial({ map: silT, transparent: true, depthWrite: false })), -2.4, FLOOR + 3.3, W - 0.31); sil.rotation.y = Math.PI;
  rod(L, [2.4, FLOOR, 7.2], [2.4, FLOOR + 3.9, 7.2], 0.07, '#4a2a1a'); cyl(L, 0.5, 0.55, 0.12, '#4a2a1a', [2.4, FLOOR + 0.06, 7.2]); for (let i = 0; i < 4; i++) rod(L, [2.4, FLOOR + 3.5, 7.2], [2.4 + Math.cos(i * HP) * 0.42, FLOOR + 3.85, 7.2 + Math.sin(i * HP) * 0.42], 0.045, '#4a2a1a'); lathe(L, [[0.001, 0.55], [0.22, 0.45], [0.36, 0.1], [0.45, -1.2], [0.58, -2.1], [0.001, -2.1]], '#b88f55', [2.4, FLOOR + 3.0, 7.05], [1, 1, 0.55]);
  // clock on the back wall: hands and pendulum move
  const cx = -5.6, ck = []; P(ck, RB(1.3, 3.1, 0.4, 0.08), '#5b3420', [0, 0, 0]); cyl(ck, 0.52, 0.52, 0.06, '#f6efe0', [0, 0.85, 0.22], [HP, 0, 0], 32); P(ck, new THREE.TorusGeometry(0.54, 0.05, 8, 32), '#d9a441', [0, 0.85, 0.24]); box(ck, 0.8, 1.5, 0.06, '#1d0f0a', [0, -0.55, 0.2]); for (let i = 0; i < 12; i++) box(ck, 0.03, i % 3 ? 0.06 : 0.11, 0.02, '#3a2114', [Math.sin(i / 12 * TAU) * 0.43, 0.85 + Math.cos(i / 12 * TAU) * 0.43, 0.26], [0, 0, -i / 12 * TAU]); xf(L, ck, [cx, 2.5, -W + 0.3]);
  const hand = (len, w) => { const h = []; box(h, w, len, 0.02, '#2a1710', [0, len / 2 - 0.05, 0]); return add(new THREE.Mesh(merge(h), M), cx, 3.35, -W + 0.6); }; const hh = hand(0.26, 0.05), mh = hand(0.4, 0.035); const pd = []; rod(pd, [0, 0, 0], [0, -1.05, 0], 0.02, '#d9a441'); cyl(pd, 0.17, 0.17, 0.05, '#f0c75a', [0, -1.1, 0], [HP, 0, 0], 24); const pend = add(new THREE.Mesh(merge(pd), M), cx, 2.55, -W + 0.56);
  // gramophone in the back corner, its record turning
  P(L, RB(1.5, 1.5, 1.2, 0.06), '#6d4229', [5.3, FLOOR + 0.75, -W + 1.1]); P(L, RB(1.05, 0.34, 0.95, 0.05), '#8a5636', [5.3, FLOOR + 1.67, -W + 1.15]); const horn = []; lathe(horn, [[0.05, 0], [0.09, 0.4], [0.2, 0.75], [0.52, 1.05], [0.66, 1.1]], '#d9a441'); xf(L, horn, [5.25, FLOOR + 1.9, -W + 0.85], [0.75, 0, 0.12]); const horn2 = []; lathe(horn2, [[0.62, 1.09], [0.48, 1.03], [0.17, 0.72], [0.001, 0.5]], '#7a4a14'); xf(L, horn2, [5.25, FLOOR + 1.9, -W + 0.85], [0.75, 0, 0.12]);
  const rec = []; cyl(rec, 0.42, 0.42, 0.03, '#17121c', [0, 0, 0], [0, 0, 0], 32); cyl(rec, 0.14, 0.14, 0.034, '#d83a3a', [0, 0, 0]); box(rec, 0.07, 0.036, 0.04, '#fff', [0.08, 0, 0]); const disc = add(new THREE.Mesh(merge(rec), M), 5.3, FLOOR + 1.87, -W + 1.25);
  g.add(solid(L, M, null)); const mesh = g.children[g.children.length - 1]; mesh.castShadow = false;
  // a moth round the lamp, dust in the light
  const mo = []; P(mo, S(0.035, 8, 6), '#8a7a5a', [0, 0, 0], [0, 0, 0], [1, 1, 2]); const moth = add(new THREE.Mesh(merge(mo), M)); const wg = []; P(wg, S(0.09, 10, 6), '#efe2c0', [0.09, 0, 0], [0, 0, 0], [1, 0.12, 0.7]); const wgm = merge(wg); const w1 = new THREE.Mesh(wgm, M), w2 = new THREE.Mesh(wgm, M); w2.rotation.y = Math.PI; const wa = new THREE.Group(), wb = new THREE.Group(); wa.add(w1); wb.add(w2); moth.add(wa, wb);
  const dust = specks(90, [9, 5, 9, -1], 0.006, '#ffe2ae', { k: 0.5, speed: 0.12 }); g.add(dust);
  const fire = new THREE.PointLight('#ff8a3c', 14, 9, 1.6); add(fire, W - 1.6, FLOOR + 1.1, 1.2);
  const city = cityOutside(kit); g.add(city.group);
  return { group: g, wall: 6.9, floor: FLOOR, broll: STUDY_B,
    light: { sky: '#8a8fd0', ground: '#6a3f34', amb: 0.8, key: '#ffd79a', keyK: 34, moon: '#7f9cff', moonK: 0.75, moonAt: [0.6, 4.5, -8], fog: ['#1a1224', 16, 34], rim: '#9fb6ff', bg: '#120c1c' }, day: { sky: '#e6f1ff', ground: '#c99a78', amb: 1.35, moon: '#ffe0aa', moonK: 1.9, fog: '#6a4c44', bg: '#3a2a2a', lamp: 0.62 },
    update(t, o) {
      const c = o.calm, D = o.day || 0; dayM.opacity = D; ray.material.uniforms.a.value = 0.3 * D; drops.visible = D < 0.5; for (let i = 0; i < 70; i++) { const sp = 3.6 + rnd(i) * 1.8, y = 4.6 - ((t * sp + rnd(i + 40) * 9) % 4.7); dm.position.set((rnd(i + 11) - 0.5) * 4, y, 0); dm.rotation.z = 0.12; dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix); } drops.instanceMatrix.needsUpdate = true;
      const tr = (t * 0.55 + 2) % 14; tram.position.x = -7 + tr; tram.visible = Math.abs(tram.position.x) < 0.9; tram.scale.x = 1; tram.visible = D < 0.3 && tr > 6.3 && tr < 7.7;
      pend.rotation.z = Math.sin(t * Math.PI) * 0.2; mh.rotation.z = -t * 0.02 - 0.3; hh.rotation.z = -1.4; disc.rotation.y = t * 3.4;
      for (const f of flames) { const u = f.userData; f.scale.set(0.9 + 0.12 * Math.sin(t * 7 + u.s), u.k * (0.85 + 0.25 * Math.sin(t * 9.3 + u.s * 2) + 0.12 * Math.sin(t * 17 + u.s)), 0.9); } fire.intensity = o.out ? 0 : 14 * flicker(t, 2) * (1 - 0.5 * (o.dim || 0)); // out in the street it is turned down, never taken away: one light less, and the chip prepares every surface again
      moth.position.set(Math.cos(t * 1.9) * (0.75 + 0.2 * Math.sin(t * 3.1)), 2.55 + 0.25 * Math.sin(t * 2.7), Math.sin(t * 1.9) * 0.8); moth.rotation.y = -t * 1.9; const f = Math.sin(t * 40) * 0.9; wa.rotation.z = f; wb.rotation.z = -f; moth.visible = !c;
      dust.tick(t); const bt = o.bt ?? t, sx = (bt * 0.32 + 0.2) % 5; sil.visible = sx < 2; silT.offset.x = 1 - sx; silT.offset.y = Math.abs(Math.sin(bt * 5)) * 0.015; city.update(t, o); g.visible = !o.out; city.group.visible = !!o.out; if (o.out) { g.visible = true; for (const c2 of g.children) { if (c2.userData.vis === undefined) c2.userData.vis = c2.visible; c2.visible = c2 === city.group || c2 === fire; } g.userData.outed = 1; } else if (g.userData.outed) { for (const c2 of g.children) c2.visible = c2 !== city.group; g.userData.outed = 0; moth.visible = !c; } } };
}
/* the street outside the detective's window: rooftops in the rain, cars, a policeman, umbrellas */
function cityOutside(kit) {
  const g = new THREE.Group(), L = [], G = [], M = kit.set, X = 300; g.position.x = X; g.visible = false; const o3 = new THREE.Object3D(), cc = new THREE.Color(), heaven = sky(g, { R: 110, stars: 90, night: [[0, '#0f1436'], [0.6, '#2b3066'], [1, '#5d4a80']], day: [[0, '#6fb6ee'], [0.6, '#cfe0ee'], [1, '#ffd9a8']], moon: [40, -78] });
  box(L, 120, 0.2, 90, '#2c3048', [0, -0.1, 0]); box(L, 120, 0.05, 7.4, '#3a3f58', [0, 0.03, 9]); for (const z of [4.6, 13.4]) box(L, 120, 0.24, 1.6, '#6a6a80', [0, 0.06, z]); for (let i = 0; i < 26; i++) box(L, 1.6, 0.02, 0.16, '#e6dcb0', [-52 + i * 4.2, 0.07, 9]);
  const tower = (x, z, w, h, d, c, i, face = 1) => { box(L, w, h, d, c, [x, h / 2, z]); box(L, w + 0.3, 0.3, d + 0.3, shade(c, 0.7), [x, h, z]); if (i % 3 === 0) { cyl(L, 0.8, 0.8, 1.5, '#5b4638', [x + w * 0.2, h + 1.5, z], [0, 0, 0], 12); P(L, new THREE.ConeGeometry(0.95, 0.7, 12), '#4a3a30', [x + w * 0.2, h + 2.6, z]); } else if (i % 3 === 1) box(L, 1.4, 1, 1.2, shade(c, 0.8), [x - w * 0.2, h + 0.5, z]); const nx = Math.floor(w / 1.3), ny = Math.floor((h - 1.5) / 1.7); for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { const on = rnd(i * 91 + a * 7 + b * 13) > 0.52; box(on ? G : L, 0.62, 0.95, 0.06, on ? ['#ffcf6a', '#ffe09a', '#ffb95a'][(a + b) % 3] : '#1c2140', [x - w / 2 + (a + 0.5) * w / nx, 1.5 + b * 1.7, z + face * (d / 2 + 0.03)]); } };
  const cols = ['#5a4a66', '#4a5478', '#6a5058', '#4e5e6e', '#5e5a7a'];
  let i = 0; for (const [z, n, base] of [[-6, 8, 9], [-17, 9, 13], [-29, 10, 17]]) for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 8.4 + (rnd(i) - 0.5) * 1.2; if (z === -6 && Math.abs(x) < 4.4) { i++; continue; } tower(x, z, 6.4 + rnd(i + 5) * 1.4, base + rnd(i + 9) * 7, 7, cols[i % 5], i); i++; } for (let k = 0; k < 8; k++) tower((k - 3.5) * 9 + 1, 22, 7, 4.5 + rnd(k + 70) * 3, 7, cols[(k + 2) % 5], 40 + k, -1);
  // our house: brick, a sign, the big lit window
  box(L, 7.6, 12.5, 7, '#7d4a40', [0, 6.25, -1]); for (let r = 0; r < 24; r++) box(L, 7.7, 0.04, 7.1, '#6a3d36', [0, 0.5 + r * 0.5, -1]); box(L, 8.2, 0.5, 7.6, '#4a2a26', [0, 12.6, -1]); box(G, 3.4, 3.2, 0.1, '#ffd98a', [0, 8.2, 2.56]); for (const x of [-1.75, 0, 1.75]) box(L, 0.16, 3.4, 0.2, '#4a2a1a', [x, 8.2, 2.62]); for (const y of [6.55, 8.2, 9.85]) box(L, 3.7, 0.16, 0.2, '#4a2a1a', [0, y, 2.62]); box(L, 4.2, 0.24, 0.7, '#4a2a1a', [0, 6.4, 2.8]); for (const x of [-2.6, 2.6]) for (const y of [2.6, 5]) box(x > 0 && y > 4 ? G : L, 1, 1.5, 0.08, x > 0 && y > 4 ? '#ffcf6a' : '#1c2140', [x, y, 2.55]); P(L, RB(1.5, 2.6, 0.16, 0.05), '#2f5d4b', [0, 1.35, 2.56]); box(L, 2.4, 0.2, 1, '#4a2a1a', [0, 2.85, 2.9]); cyl(L, 1.05, 1.05, 1.2, '#5b4638', [-2.2, 13.7, -2], [0, 0, 0], 14); P(L, new THREE.ConeGeometry(1.25, 0.9, 14), '#4a3a30', [-2.2, 14.75, -2]);
  // whose house it is, seen from the street: a sign with a magnifying glass over the door, someone in a hat at the lit window
  P(L, RB(2.3, 2.0, 0.16, 0.1), '#d9a441', [0, 4.35, 2.66]); P(L, RB(2.06, 1.76, 0.16, 0.08), '#1f3a4a', [0, 4.35, 2.7]); cyl(G, 0.42, 0.42, 0.06, '#dff2ff', [-0.2, 4.52, 2.8], [HP, 0, 0], 24); P(L, new THREE.TorusGeometry(0.47, 0.11, 8, 28), '#f0c75a', [-0.2, 4.52, 2.83]); rod(L, [0.16, 4.16, 2.83], [0.66, 3.74, 2.83], 0.12, '#f0c75a', 0.12, 8);
  { const X0 = 0.72, q = '#3a2114', sh = new THREE.Shape(); sh.moveTo(-0.95, 0); sh.bezierCurveTo(-0.95, 0.62, -0.62, 0.8, -0.3, 0.9); sh.lineTo(0.3, 0.9); sh.bezierCurveTo(0.62, 0.8, 0.95, 0.62, 0.95, 0); sh.closePath(); const sg = new THREE.ShapeGeometry(sh, 10); sg.deleteAttribute('uv'); P(L, sg, q, [X0, 6.6, 2.625]); for (const [r, y, k] of [[0.4, 7.72, [1, 1.12, 0.05]], [0.8, 8.06, [1, 0.12, 0.05]], [0.46, 8.12, [1, 0.95, 0.05]]]) P(L, S(r, 24, 16), q, [X0, y, 2.62], [0, 0, 0], k); }
  for (let k = 0; k < 9; k++) for (const z of [4.9, 13.1]) { const x = -36 + k * 9; rod(L, [x, 0, z], [x, 3.4, z], 0.07, '#1c1a2a', 0.05, 6); box(G, 0.34, 0.44, 0.34, '#ffe3a0', [x, 3.55, z]); }
  g.add(solid(L, M, null, false), new THREE.Mesh(merge(G), kit.win));
  const cars = [], CG = c => { const l = [], w = []; P(l, RB(2.9, 0.62, 1.4, 0.18), c, [0, 0.55, 0]); P(l, RB(1.5, 0.6, 1.24, 0.2), shade(c, 0.8), [-0.1, 1.05, 0]); box(w, 1.3, 0.36, 1.26, '#ffe9b0', [-0.1, 1.08, 0]); for (const x of [0.9, -0.9]) for (const z of [0.66, -0.66]) cyl(l, 0.3, 0.3, 0.2, '#17141f', [x, 0.32, z], [HP, 0, 0], 14); for (const z of [0.45, -0.45]) { P(w, S(0.12, 8, 6), '#fff6cf', [1.45, 0.6, z]); P(w, S(0.09, 8, 6), '#ff4a4a', [-1.46, 0.62, z]); } const q = new THREE.Group(); q.add(new THREE.Mesh(merge(l), M), new THREE.Mesh(merge(w), kit.win)); if (kit.ink) q.add(new THREE.Mesh(merge(l), kit.ink)); const bm = new THREE.Mesh(new THREE.CircleGeometry(1, 20, -0.42, 0.84), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })); bm.rotation.x = -HP; bm.scale.set(4.6, 4.6, 1); bm.position.set(1.4, 0.09, 0); q.add(bm); return q; };
  ['#a8443c', '#3f6e8a', '#c79a3e', '#5a7a52', '#8a5a86', '#d8d0c4'].forEach((c, k) => { const q = CG(c); g.add(q); cars.push([q, k % 2 ? 1 : -1, k * 13.7 + rnd(k) * 5, 5.2]); });
  const W2 = [['badger', { police: 1, lantern: 1, n: 1 }, -1, 4.6, 0.95, 40], ['rabbit', { umbrella: '#c8503c', n: 2 }, 1, 4.4, 1.15, 38], ['mouse', { umbrella: '#e0b040', kid: 1, n: 3 }, 1, 4.7, 1.15, 36.6], ['fox', { umbrella: '#4a7a9a', n: 4 }, -1, 13.2, 1.2, 33], ['frog', { umbrella: '#6a9a5a', kid: 1, n: 5 }, 1, 13.5, 1.45, 41], ['hedgehog', { umbrella: '#9a5a8a', n: 6 }, 1, 13.2, 1.0, 34]].map(([k, o, dir, z, v, off]) => { const p = person(kit, k, o); g.add(p.g); return stroll(p, dir > 0 ? [[-38, z], [38, z]] : [[38, z], [-38, z]], v, off, 0.18); });
  const drops = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.03, 0.9), new THREE.MeshBasicMaterial({ color: '#b9cdf5', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }), 420); drops.frustumCulled = false; g.add(drops);
  return { group: g, X, update(t, o) { if (!o.out) return; heaven(o.day || 0); for (const [q, d, off, v] of cars) { const x = ((t * v + off * 1.0) % 84) - 42; q.position.set(x * d, 0, d > 0 ? 7.4 : 10.7); q.rotation.y = d > 0 ? 0 : Math.PI; } for (const w of W2) w(t); const cx = o.cam ? o.cam.x - X : 0, cz = o.cam ? o.cam.z : 20, cy = o.cam ? o.cam.y : 10; for (let k = 0; k < 420; k++) { o3.position.set(cx + (rnd(k) - 0.5) * 36, ((rnd(k + 9) * 30 - t * 17) % 30 + 30) % 30 + cy - 24, cz - 2 - rnd(k + 5) * 30); o3.rotation.set(0, 0, 0.08); o3.scale.setScalar(1); o3.updateMatrix(); drops.setMatrixAt(k, o3.matrix); } drops.instanceMatrix.needsUpdate = true; } };
}

/* the room above comes with the film; each of the others is a file of its own, fetched when somebody first looks at it.
   Such a file gives: the room (as above), and on it wood, seat: [legs, top], table(L, T, s, paper, R), lamp(L, G) and wear (ten outfits). */
const MORE = { village: () => import('./place-village.js'), library: () => import('./place-library.js'), lodge: () => import('./place-lodge.js'), train: () => import('./place-train.js'), camp: () => import('./place-camp.js'), bridge: () => import('./place-bridge.js') };
export const PLACES = { study };
export const ready = async id => { if (!PLACES[id] && MORE[id]) { const m = (await MORE[id]()).default; if (m.load) await m.load(); if (m.wear) WEAR[id] = m.wear; PLACES[id] = m; } };

/* ---------- what every place shares: the table, stools and the lamp above ---------- */
export function makeTable(kit, R, place) {
  if (PLACES[place].set) return PLACES[place].set.table(kit, R);
  const g = new THREE.Group(), L = [], F = [], own = PLACES[place], wood = own.wood || '#7a4524', y = 0.2;
  cyl(L, R, R, 0.14, v => { const s = Math.floor((v.x + 20) / 0.62); return C(wood).multiplyScalar(0.86 + rnd(s) * 0.3); }, [0, y - 0.07, 0], [0, 0, 0], 64); P(L, new THREE.TorusGeometry(R, 0.085, 10, 72), shade(wood, 0.72), [0, y - 0.07, 0], [HP, 0, 0]);
  lathe(L, [[0.9, FLOOR], [0.7, FLOOR + 0.15], [0.28, FLOOR + 0.5], [0.24, -0.6], [0.5, 0.05]], shade(wood, 0.62));
  const T = y + 0.012, paper = (w, h, draw, x, z, rot, lift = 0, round) => { const m = new THREE.Mesh(round ? new THREE.CircleGeometry(w / 2, 40) : new THREE.PlaneGeometry(w, h), toon({ map: canvasTex(512, Math.round(512 * h / w), draw) })); m.rotation.set(-HP, 0, rot); m.position.set(x, T + lift, z); m.receiveShadow = true; g.add(m); };
  if (own.table) own.table(L, T, Math.min(1.25, R * 0.5), paper, R, F);
  else { // a case spread out on an old desk table: city map, notes, magnifying glass, tea
    const s = Math.min(1.25, R * 0.52);
    paper(2.1 * s, 1.5 * s, (c, w, h) => { c.fillStyle = '#e6d3a8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9ae78'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(w * i / 4, 0); c.lineTo(w * i / 4, h); c.stroke(); } c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.strokeStyle = '#8fb3c4'; c.lineWidth = 26; c.beginPath(); c.moveTo(0, h * 0.72); c.bezierCurveTo(w * 0.3, h * 0.5, w * 0.55, h * 0.98, w, h * 0.62); c.stroke(); c.strokeStyle = '#a88c5c'; c.lineWidth = 4; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(rnd(i) * w, 0); c.lineTo(rnd(i + 20) * w, h); c.stroke(); c.beginPath(); c.moveTo(0, rnd(i + 40) * h); c.lineTo(w, rnd(i + 60) * h); c.stroke(); } c.strokeStyle = '#c23a34'; c.lineWidth = 7; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(w * 0.2, h * 0.75); c.lineTo(w * 0.42, h * 0.3); c.lineTo(w * 0.74, h * 0.4); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(w * 0.74, h * 0.4, 22, 0, TAU); c.stroke(); }, 0, 0, 0.12);
    paper(0.5, 0.62, (c, w, h) => { c.fillStyle = '#f6efe0'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a7f98'; for (let i = 0; i < 9; i++) c.fillRect(50, 60 + i * 58, w - 100 - rnd(i) * 160, 12); }, -0.75 * s, -0.42 * s, 0.5, 0.004);
    P(L, new THREE.TorusGeometry(0.17, 0.028, 8, 28), '#b98a3a', [0.52 * s, T + 0.03, 0.34 * s], [HP, 0, 0]); rod(L, [0.52 * s + 0.12, T + 0.03, 0.34 * s + 0.12], [0.52 * s + 0.36, T + 0.03, 0.34 * s + 0.36], 0.03, '#4a2a1a'); cyl(L, 0.16, 0.16, 0.012, '#cfe3ee', [0.52 * s, T + 0.02, 0.34 * s], [0, 0, 0], 24);
    cyl(L, 0.19, 0.16, 0.025, '#f6efe0', [-0.62 * s, T + 0.015, 0.5 * s]); cyl(L, 0.11, 0.085, 0.14, '#f6efe0', [-0.62 * s, T + 0.09, 0.5 * s]); cyl(L, 0.095, 0.095, 0.01, '#8a4f26', [-0.62 * s, T + 0.158, 0.5 * s]); }
  g.add(solid(L, kit.set, kit.ink)); if (F.length) g.add(solid(F, kit.set, null)); // F: small food and paper, clearer without a drawn outline
  g.userData.top = y + 0.02; return g;
}
export function stool(L, x, z, place) { const [c, on] = PLACES[place].seat || ['#5b3420', '#6d3a2a']; cyl(L, 0.5, 0.46, 0.16, on, [x, -0.5, z], [0, 0, 0], 24); for (let i = 0; i < 4; i++) { const a = i * HP + 0.78; rod(L, [x + Math.cos(a) * 0.32, -0.56, z + Math.sin(a) * 0.32], [x + Math.cos(a) * 0.44, FLOOR, z + Math.sin(a) * 0.44], 0.06, c, 0.05, 8); } }
export function makeLamp(kit, place) { // hangs at the same spot in every place, so the light on every face is the same
  if (PLACES[place].set) return PLACES[place].set.lamp(kit);
  const g = new THREE.Group(), L = [], G = [], y = 0; g.position.y = 4.25;
  if (PLACES[place].lamp) PLACES[place].lamp(L, G);
  else { lathe(L, [[0.12, 0.62], [0.2, 0.56], [0.36, 0.34], [0.86, 0.02], [0.9, -0.03]], '#2f7a5a'); P(L, new THREE.TorusGeometry(0.9, 0.035, 8, 40), '#d9a441', [0, -0.03, 0], [HP, 0, 0]); lathe(G, [[0.86, -0.02], [0.34, 0.28], [0.001, 0.4]], '#fff0c0'); P(G, S(0.17, 14, 10), '#fffbe6', [0, 0.08, 0]); rod(L, [0, 0.6, 0], [0, 3, 0], 0.035, '#d9a441'); }
  const m = solid(L, kit.set, kit.ink, false); g.add(m, new THREE.Mesh(merge(G), kit.glow)); return g;
}
