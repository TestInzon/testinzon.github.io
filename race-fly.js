/* race-fly.js: a race track filmed (v2.290.0).
   The owner, 25 Dec 2026: "previews like the imposter one … in the selection
   and B rolls with the map", "dramatic camera angles", "the characters in the
   room can also be featured in the preview".
   One whole map as a world of its own: the track's road and scenery
   (race-road.js, race-tracks/) laid along the track's own outline
   (race-shapes.js), so that it can be seen whole from the air. The cars are the room's own, lent by race3d.js, which
   also owns the renderer: this file builds the world and says where the
   camera and the cars are.
     makeFilm(stage)   stage = what race3d.js lends (stageOf there)
       F.ready(id, alive)   builds that map, bit by bit, while nothing else is going on
       F.play(o)            draws into a box (see play below)
       F.roll(W), F.trip(W, ms)   which shots: the loop in the lobby, the flight before a race
       F.stop()             gives the canvas and the cars back
       F.still(o)           one frame, for the pictures (tools) */
import { THREE, P, merge, paint, glow, sky, rnd, clamp, lerp, TAU, box, ball, rock, cyl, cone, mix, leaves } from './race-works.js?v=2.425.0';
import { shapeOf, spiralOf, marksOf } from './race-shapes.js?v=2.425.0';
import { loadWorld, wind } from './race-world.js?v=2.425.0';
import { makeRoad } from './race-road.js';

const LANES = 4, LW = 2.5, LAP = 312, SPEED = 12.5, H = (LANES * LW + 1.2) / 2;
const soft = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* The road laid along its outline, up and down as the track goes, level where a bridge crosses the
   water. Where the road crosses itself, one way goes HIGH over the other. */
const HIGH = 7.4;
export function lay(T, S) { if (S.open) return S;
  const n = S.ring, y = new Float64Array(n + 1), c = { len: n, from: 0, to: 1, way: s => s / n }, bump = (s, m, half, wide) => 1 - soft((Math.abs(((s - m) % n + n * 1.5) % n - n / 2) - half) / wide);
  let up = 0; for (let s = 0; s < n; s++) up += T.climb(s, c); up /= n; for (let s = 0; s < n; s++) y[s + 1] = y[s] + (T.climb(s + 0.5, c) - up) * 0.8;
  for (let s = 0; s <= n; s++) { let k = soft((s - 2) / 14) * (1 - soft((s - n + 16) / 14)); for (const b of S.bridges) k *= 1 - bump(s, b, 11, 14); if (S.cross) for (const b of S.cross) k *= 1 - bump(s, b, 16, 16); y[s] = y[s] * k + (S.cross ? HIGH * bump(s, S.cross[1], 13, 42) : 0); }
  return { ...S, y };
}

/* The views. A point is [metres along the road, metres beside it (minus is the
   inside of the ring), height]. from, to: the camera; look, look2: what it looks
   at; at: where the first car is as the shot begins, or none come by. car: the
   points go along with the first car. A point of one number is the grand thing
   of the place, that high up. air: a round over the whole map, in turns and metres
   from its middle. whole: the whole map in the picture: from which side, in turns, how
   steeply from above, in degrees, and how close (1 = it just fits), at the start and
   at the end. */
const CARS = [
  { car: 1, name: 'rush', T: 3.6, still: 1, from: [0, H + 0.95, 0.6], to: [1.5, H + 1.1, 0.8], look: [-22, 1.5, 1.4], look2: [15, 0, 1.3], fov: 52, at: -26 },
  { car: 1, name: 'faces', T: 4.2, from: [8.4, -1.4, 1.5], to: [6.6, 2.6, 2.1], look: [-1, 0.2, 1.35], look2: [-2, 0.4, 1.3], fov: 40, eyes: 1 },
  { car: 1, name: 'side', T: 4, from: [-8, H + 1, 1.7], to: [3, H + 0.5, 1.3], look: [-3.5, -1, 1.4], look2: [-0.6, -1, 1.45], fov: 56 },
  { car: 1, name: 'chase', T: 4, from: [-13, 1.8, 1.5], to: [-9.5, 0.4, 4.4], look: [6, -0.4, 1.4], look2: [14, -0.6, 1], fov: 50, few: 1 },
  { car: 1, name: 'crane', T: 4.2, from: [13, H - 1, 10.5], to: [9, H + 0.4, 2.6], look: [-4, -1, 0.6], look2: [-3, -0.6, 1.1], fov: 42 }
];
const hill = (L, col, x, z, r, h, y = 0) => P(L, dome0, col, [x, y, z], undefined, [r, h, r]);
const dome0 = new THREE.SphereGeometry(1, 22, 10, 0, TAU, 0, Math.PI / 2);
/* things strewn about, at least gap metres from any road or river and up to far metres from the middle: f(i, x, z) */
let clearOf = () => 1e9;
const strew = (n, gap, far, f, seed = 0) => { for (let i = 0, j = 0; i < n && j < n * 6; j++) { const a = rnd(j * 3.7 + seed) * TAU, r = far * Math.sqrt(rnd(j * 5.1 + seed + 9)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (clearOf(x, z) < gap) continue; f(i, x, z, r); i++; } };
const tree = (L, lo, hi, x, z, k, y = 0) => { P(L, cyl, '#7a5638', [x, y + 0.9 * k, z], undefined, [0.24 * k, 1.8 * k, 0.24 * k]); P(L, ball, leaves(lo, hi, y + 2.9 * k, 1.3 * k), [x, y + 2.9 * k, z], undefined, [1.5 * k, 1.3 * k, 1.5 * k]); };
const pink = (L, x, z, k, y, i) => { P(L, cyl, '#6b4a3a', [x, y + 1.3 * k, z], undefined, [0.3 * k, 2.6 * k, 0.3 * k]); const [a, b] = [['#ee8fb0', '#ffd7e5'], ['#f6a9c4', '#fff0f5'], ['#e87fa6', '#ffc6da']][i % 3]; for (let j = 0; j < 4; j++) P(L, ball, leaves(a, b, y + 3.5 * k, 1.8 * k), [x + Math.cos(j * 1.7) * 1.1 * k, y + (3.2 + (j % 2) * 0.8) * k, z + Math.sin(j * 1.7) * 1.1 * k], undefined, [1.6 * k, 1.2 * k, 1.6 * k]); };
/* what lies round and inside the road. base: the ground and its height; far, near: how wide the land beside the road
   is on either side before it is level; grand(L, S): the grand thing of the place (L is lit, S shines), big metres
   round itself; it may return what moves; round(L, S): the land about, in metres from the middle of the map. */
const PLACES = {
  circuit: { sky: [[0, '#4aa3e8'], [0.6, '#a9dcf7'], [1, '#e9f7fd']], base: ['#86cb5a', -0.62], far: 24, near: 22, big: 19, grand(L) {
    P(L, disc, '#3fb6e8', [0, 0.02, 0], undefined, [19, 1, 19]); hill(L, '#8dcf62', 0, 0, 4.5, 0.7); P(L, cyl, '#f4f7fa', [0, 1, 0], undefined, [1.5, 0.7, 1.5]);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4, x = Math.cos(a) * 11, z = Math.sin(a) * 11; P(L, box, '#ffffff', [x, 0.25, z], [0, a, 0], [2.2, 0.5, 0.8]); P(L, cone, ['#e8414f', '#ffd24a', '#ffffff', '#2f8fe0', '#ff8a3c'][i], [x, 1.8, z], [0, a, 0], [1, 2.6, 0.12]); } }, round(L) {
    strew(80, 33, 170, (i, x, z) => tree(L, '#3f9a46', '#7cc75a', x, z, 1.1 + rnd(i) * 0.9)); strew(16, 38, 160, (i, x, z) => { P(L, box, ['#fbf6ea', '#ffe3b3', '#ffd3c9', '#d8ecff'][i % 4], [x, 1.5, z], [0, i, 0], [5, 4, 4]); P(L, cone4, ['#d9584a', '#c2703c', '#5a7fae'][i % 3], [x, 4.6, z], [0, i + TAU / 8, 0], [4.2, 2.4, 3.6]); }, 40);
    strew(16, 130, 420, (i, x, z) => hill(L, i % 2 ? '#79bd66' : '#6fb48a', x, z, 45 + rnd(i) * 40, 12 + rnd(i + 3) * 16, -2), 70); } },
  mountain: { sky: [[0, '#4fa8e8'], [0.55, '#a9dcf6'], [0.9, '#e4f3f7'], [1, '#e9f4f0']], haze: '#dcebee', reach: [160, 5600], base: ['#58b04a', -14] },
  outback: { sky: [[0, '#4f9fd8'], [0.55, '#f0c79a'], [1, '#f6d9b4']], base: ['#c96a34', -3.6], river: '#3f9fa8', far: 24, near: 18, big: 21, grand(L) {
    // one great red rock in the middle of it all
    const R = mix('#a5401f', '#e07a45'); hill(L, '#cf7440', 0, 0, 21, 4.4, 0); for (const [x, z, a, b, h] of [[0, 0, 12.5, 7.5, 12], [6, 2, 8, 6, 9.6], [-7, -1.5, 7.5, 6, 8.6], [1.5, 4, 7, 5, 7]]) P(L, monolith, v => R(v.y / 12 + 0.25 * Math.sin(v.x * 1.9 + v.z * 1.3)), [x, 2.6, z], undefined, [a, h, b]); }, round(L) {
    strew(24, 42, 230, (i, x, z) => { const k = 5 + rnd(i) * 9; for (let j = 0; j < 3; j++) P(L, cyl, ['#a8431f', '#d97a42', '#b34e25'][j], [x, -3.2 + k * (0.16 + j * 0.24), z], [0, i, 0], [k * (1 - j * 0.16), k * 0.26, k * (0.75 - j * 0.12)]); });
    strew(100, 27, 190, (i, x, z) => tree(L, '#5f7a3a', '#a9b45c', x, z, 0.8 + rnd(i) * 0.7, -3.6), 30); strew(12, 165, 430, (i, x, z) => hill(L, i % 2 ? '#c9744a' : '#b8674f', x, z, 60 + rnd(i) * 40, 9 + rnd(i + 3) * 12, -4), 70); } },
  beach: { sky: [[0, '#3fa3ea'], [0.55, '#9fdcf8'], [1, '#e6f8fd']], base: ['#2aa9cf', -6], river: '#2aa9cf', deep: -5.86, shore: '#6cbb5c', far: 20, near: 18, rise: 5.2, big: 15, grand(L, S) {
    P(L, disc, '#2fb1d6', [0, -5.6, 0], undefined, [15, 1, 15]); for (let i = 0; i < 9; i++) P(L, rock, i % 2 ? '#8d8f94' : '#a9abae', [Math.cos(i * 0.7) * 3.6, -5.4, Math.sin(i * 0.7) * 3.6], [i, i, 0], [2, 1.4, 1.7]); hill(L, '#6fbf5c', 0, 0, 3.8, 1.2, -4.9);
    for (let i = 0; i < 6; i++) P(L, cyl, i % 2 ? '#e8414f' : '#ffffff', [0, -3 + i * 1.9, 0], undefined, [1.75 - i * 0.12, 1.9, 1.75 - i * 0.12]); P(L, cyl, '#39424f', [0, 7.6, 0], undefined, [1.5, 0.3, 1.5]); P(S, cyl, '#fff3b0', [0, 8.5, 0], undefined, [0.85, 1.6, 0.85]); P(L, cone, '#e8414f', [0, 10, 0], undefined, [1.3, 1.5, 1.3]); }, round(L) {
    strew(18, 42, 230, (i, x, z) => { P(L, box, '#ffffff', [x, -5.4, z], [0, i, 0], [4.4, 1.1, 1.5]); P(L, cone, ['#ffffff', '#e8414f', '#ffd24a', '#2f8fe0'][i % 4], [x, -1.6, z], [0, i, 0], [2.1, 6, 0.2]); });
    strew(11, 78, 300, (i, x, z) => { hill(L, '#f0dca0', x, z, 17 + rnd(i) * 8, 1.6, -6.3); hill(L, '#5fb457', x, z, 12 + rnd(i) * 7, 6 + rnd(i) * 9, -6); }, 50); } },
  harvest: { sky: [[0, '#6fb4e2'], [0.5, '#c4e2ee'], [1, '#fdeec2']], base: ['#d9b45c', -3.7], river: '#49b3dc', haze: '#f3e6c4', reach: [120, 4600], far: 24, near: 20, big: 21, grand(L, S, whole) {
    // a great windmill on the hill in the middle
    if (!whole) hill(L, '#a3c75a', 0, 0, 21, 6.6, 0); P(L, new THREE.CylinderGeometry(2.4, 3.8, 11, 12), '#f7efe0', [0, 11, 0]); P(L, cone, '#b8473f', [0, 18.4, 0], undefined, [3.5, 4, 3.5]); P(L, box, '#7a5638', [0, 7.6, 3.4], [-0.12, 0, 0], [1.6, 3.2, 0.3]);
    const A = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; P(A, box, '#7a5638', [Math.cos(a) * 4, Math.sin(a) * 4, 0], [0, 0, a], [8, 0.3, 0.25]); P(A, box, '#fdf6e6', [Math.cos(a) * 4.8 - Math.sin(a) * 0.85, Math.sin(a) * 4.8 + Math.cos(a) * 0.85, 0], [0, 0, a], [6, 1.5, 0.1]); }
    return { arms: merge(A), at: [0, 15.4, 3.6], turn: 0.7 }; }, round(L) {
    strew(120, 30, 240, (i, x, z, r) => { const a = Math.floor(rnd(i) * 4) * 0.4; P(L, disc4, ['#e8c25c', '#f0cf70', '#c9a546', '#a9c25c', '#8fb552', '#dcb04a'][i % 6], [x, -3.66 + i * 0.002, z], [0, a, 0], [15 + rnd(i + 2) * 14, 1, 11 + rnd(i + 4) * 10]); if (i % 2) for (let j = 0; j < 4; j++) P(L, ball, leaves('#4f8a3c', '#a9c95a', -0.2, 3.4), [x + j * 3 - 6, -0.2, z + 9], undefined, [1.1, 3.4, 1.1]); });
    strew(10, 38, 180, (i, x, z) => { P(L, box, '#b8473f', [x, -0.2, z], [0, i, 0], [8, 7, 6]); P(L, cone4, '#6f4a3a', [x, 5.2, z], [0, i + TAU / 8, 0], [6.6, 4, 5.4]); }, 20); strew(14, 165, 430, (i, x, z) => hill(L, i % 2 ? '#c9b45a' : '#a9b86a', x, z, 60 + rnd(i) * 40, 12 + rnd(i + 3) * 16, -4), 70); } },
  city: { sky: [[0, '#0b1036'], [0.55, '#2a2a72'], [0.88, '#8a4fa0'], [1, '#e2769a']], base: ['#161b40', -9.2], far: 9, near: 7, from: 1.2, big: 5, grand(L, S) {
    // a tower with a ball of light over all the others
    for (let i = 0; i < 12; i++) P(L, cyl, '#8f95e0', [0, -9 + 1.7 + i * 3.4, 0], undefined, [2.1 - i * 0.13, 3.4, 2.1 - i * 0.13]); P(S, ball, '#ff7ac2', [0, 24, 0], undefined, [4.6, 3.4, 4.6]); P(S, cyl, '#8fe9ff', [0, 21.6, 0], undefined, [5, 0.5, 5]); P(S, cyl, '#ffd23f', [0, 26.4, 0], undefined, [4, 0.5, 4]); P(L, cone, '#c9ceff', [0, 35, 0], undefined, [0.8, 12, 0.8]); P(S, ball, '#ff5b5b', [0, 41.2, 0], undefined, [0.6, 0.6, 0.6]); }, round(L, S) {
    strew(150, 34, 260, (i, x, z, r) => { const h = 8 + rnd(i) * rnd(i + 7) * 46, w = 6 + rnd(i + 2) * 5, a = Math.floor(rnd(i + 5) * 6) * 0.26; P(L, box, ['#2b3170', '#343a80', '#2a2660', '#3b3478'][i % 4], [x, -9 + h / 2, z], [0, a, 0], [w, h, w]);
      for (let j = 0; j < 7; j++) { const f = j % 4, y = -7 + rnd(i * 9 + j) * (h - 4), q = a + f * TAU / 4; P(S, box, ['#ffe08a', '#ffc56b', '#9fe8ff', '#ff9ecb'][(i + j) % 4], [x + Math.sin(q) * w * 0.505, y, z + Math.cos(q) * w * 0.505], [0, q, 0], [w * (0.3 + rnd(j + i) * 0.5), 0.7, 0.1]); } }); } },
  blossom: { sky: [[0, '#7cc0ea'], [0.55, '#cfe9f6'], [1, '#fdeef4']], base: ['#86bd6e', -3.7], ground: '#f3cfdc', river: '#4fb0cf', far: 24, near: 18, big: 21, grand(L) {
    // a red pagoda on the hill in the middle, among old cherry trees
    hill(L, '#7fb768', 0, 0, 21, 5.4, 0); for (let i = 0; i < 4; i++) { const y = 5 + i * 3.1, k = 4.6 - i * 0.75; P(L, box, i ? '#f7efe0' : '#efe6d6', [0, y + 1, 0], undefined, [k * 1.15, 2.2, k * 1.15]); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P(L, box, '#c2412f', [a * k * 0.58, y + 1, b * k * 0.58], undefined, [0.36, 2.2, 0.36]); P(L, cone4, '#4c5662', [0, y + 2.75, 0], [0, TAU / 8, 0], [k * 1.35, 1.5, k * 1.35]); P(L, box, '#c2412f', [0, y + 2.1, 0], undefined, [k * 1.6, 0.2, k * 1.6]); } P(L, cone, '#e2a13a', [0, 19.6, 0], undefined, [0.35, 3, 0.35]);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = 10 + rnd(i) * 5; pink(L, Math.cos(a) * r, Math.sin(a) * r, 1.4 + rnd(i) * 0.5, 5.4 * Math.sqrt(Math.max(0, 1 - r * r / 441)) - 0.2, i); } }, round(L) {
    strew(130, 28, 190, (i, x, z) => i % 3 ? pink(L, x, z, 1.3 + rnd(i) * 0.9, -3.7, i) : tree(L, '#4f8f4f', '#a0cc7a', x, z, 1.3 + rnd(i) * 0.7, -3.7)); strew(16, 140, 420, (i, x, z) => hill(L, ['#8fbf8a', '#a9c9a0', '#e7b7c8'][i % 3], x, z, 45 + rnd(i) * 40, 20 + rnd(i + 3) * 30, -4), 70); } }
};
const disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), disc4 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), cone4 = new THREE.ConeGeometry(1, 1, 4);
const monolith = (() => { const g = new THREE.SphereGeometry(1, 26, 12, 0, TAU, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), q = Math.pow(y, 0.45); const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.pow(Math.max(0, 1 - y * y), 0.32) * (1 + 0.05 * Math.sin(a * 11)); p.setXYZ(i, Math.cos(a) * r * (y > 0.999 ? 0 : 1), q * (0.93 + 0.07 * Math.sin(a * 3)), Math.sin(a) * r * (y > 0.999 ? 0 : 1)); } g.computeVertexNormals(); return g; })();
const VIEWS = {};   // per map, from its own marks: filled in below

/* how far a point is from the river, and whether the river or the grand thing is in its place */
const banks = p => p.river && ((x, z) => { const R = p.river; let d = 1e9; for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], dx = R[i][0] - ax, dz = R[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; });
const taken = (p, Z, bank) => { const [hx, hz] = p.heart, big = Math.min(Z.big, Math.max(6, Math.min(...Array.from(p.x, (x, i) => Math.hypot(x - hx, p.z[i] - hz))) - H - 2)) - 1; return (x, z, r) => Z.big > 5 && Math.hypot(x - hx, z - hz) < big + r * 0.5 || !!bank && bank(x, z) < 5 + r * 0.6; };
async function makeWorld(S, T, lite, alive) {
  const land = T.world ? await loadWorld(T.id, lite) : null; if (!alive()) { if (land) land.use().end(); return null; } if (T.world && !land) return null;   // without its land the pictures stay
  const Z = PLACES[T.id] || PLACES.circuit, shape = T.id === 'mountain' ? spiralOf() : shapeOf(T.id) || shapeOf('circuit'), path = shape && lay(T, shape), bank = land ? land.wet : path && banks(path), track = { ...T, flyers: (T.flyers || []).filter(f => !f.level) }, ring = path ? path.ring : LAP, now = x => typeof x === 'function' ? x(0.15) : x;
  const scene = new THREE.Scene(), L = now(T.light), fog = now(T.fog), own = [];
  const dome = new THREE.HemisphereLight(L.sky, Z.ground || L.ground, L.amb), sun = new THREE.DirectionalLight(L.sun, L.sunK); sun.position.set(...L.at); scene.add(dome, sun);
  scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]); const here = land && land.use(); if (land) { scene.add(here.group); scene.fog.color.set(Z.haze); }
  const air = sky(Z.sky, (c, w, h) => { if (T.id === 'city') { for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + rnd(i) * 0.6) + ')'; c.beginPath(); c.arc(rnd(i + 9) * w, rnd(i + 3) * h * 0.4, 0.7 + rnd(i + 5), 0, TAU); c.fill(); } return; }
    for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,.7)'; const x = w * (0.1 + 0.8 * rnd(i)), y = h * (0.3 + rnd(i + 20) * 0.13), k = 0.5 + rnd(i + 40); for (let j = 0; j < 6; j++) { c.beginPath(); c.ellipse(x + (j - 2.5) * 17 * k, y - Math.sin(j / 5 * Math.PI) * 9 * k, 19 * k, 9 * k, 0, 0, TAU); c.fill(); } } });
  air.scale.setScalar(land ? 70 : 9); scene.add(air);
  const road = makeRoad({ len: ring - 5.6, lanes: LANES, laneW: LW, track, from: 0, to: 1, words: 0, lite, path, map: land ? { ground: land.height, uv: land.uv, soil: land.ground, river: land.wet, taken: taken(path, Z, bank) } : path && { base: Z.base[1], far: Z.far, near: Z.near, from: Z.from, hue: T.id === 'city' ? null : Z.base[0], shore: Z.shore, rise: Z.rise, river: bank, taken: taken(path, Z, bank) }, marks: path && marksOf(path, T.marks.plan.kinds, T.marks.plan.make), crowd: 90, tex: (u0, u1, q) => S.paper(T, u0, u1, LANES * LW + 1.2, LANES, LW, q) });
  scene.add(road.group);
  const W = { id: T.id, ring, scene, road, marks: road.marks, fog: land ? Z.reach : [fog[1], fog[2]], whole: !!land, land, air, lite, dust: T.road.dust, dispose() { road.dispose(); if (here) here.end(); for (const x of own) x.dispose(); air.geometry.dispose(); air.material.map.dispose(); air.material.dispose(); } };
  for (let k = 0; k < ring / 24; k++) { await rest(); if (!alive()) { W.dispose(); return null; } road.show(14, k * 24 + 9); }   // one piece after another
  const mid = W.mid = new THREE.Vector3(), v = new THREE.Vector3(), way = [], X = [1e9, -1e9, 1e9, -1e9]; let low = 0, n = 0; for (let s = 0; s < ring; s += 3) { road.point(s, 0, 0, v); way.push([v.x, v.z]); mid.y += v.y; n++; low = Math.min(low, v.y); X[0] = Math.min(X[0], v.x); X[1] = Math.max(X[1], v.x); X[2] = Math.min(X[2], v.z); X[3] = Math.max(X[3], v.z); }
  mid.set((X[0] + X[1]) / 2, mid.y / n, (X[2] + X[3]) / 2); W.half = [(X[1] - X[0]) / 2 + H + 3, (X[3] - X[2]) / 2 + H + 3]; W.out = Math.hypot(...W.half);
  W.heart = path ? new THREE.Vector3(path.heart[0], 0, path.heart[1]) : mid.clone(); if (path && path.river) for (const p of path.river) way.push(p);
  clearOf = (x, z, gap = 0) => { let d = 1e9; for (const p of way) d = Math.min(d, Math.hypot(p[0] - mid.x - x, p[1] - mid.z - z)); return Math.min(d - H, Z.grand ? Math.hypot(W.heart.x - mid.x - x, W.heart.z - mid.z - z) - Z.big + 12 : 1e9); };
  if (land && T.over) { const g = T.over(path.heart, land.height, lite); scene.add(g); own.push(g, g.geometry, g.material); W.move = g.userData.tick; }   // what flies round the whole map
  if (land && land.sway) { const g = land.sway((x, z) => !road.people.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.4)); scene.add(g); own.push(g); }
  if (!land) { const g = new THREE.CircleGeometry(700, 48).rotateX(-Math.PI / 2), m = new THREE.MeshLambertMaterial({ color: Z.base[0] }), q = new THREE.Mesh(g, m); q.position.set(mid.x, Math.min(Z.base[1], low - 0.4), mid.z); scene.add(q); own.push(g, m); }
  if (T.id !== 'city') { // the sun's shadows, laid once: nothing here moves but the cars, which bring their own
    const w = Math.max(...W.half) + 20, c = sun.shadow.camera, d = new THREE.Vector3(...L.at).normalize(); sun.position.copy(mid).addScaledVector(d, 170); sun.target.position.copy(mid); scene.add(sun.target); c.left = c.bottom = -w; c.right = c.top = w; c.near = 20; c.far = 330;
    sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.normalBias = lite ? 0.4 : 0.25; sun.shadow.bias = -0.0006; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; own.push(sun.shadow); }
  await rest(); if (!alive()) { W.dispose(); return null; }
  { const lit = paint(), lamp = glow(), all = W.round = new THREE.Group(), part = (f, at) => { const l = [], S1 = [], g = new THREE.Group(); g.position.set(at.x, 0, at.z); const move = f.call(Z, l, S1, !!land); if (!l.length) return g; g.add(new THREE.Mesh(merge(l), lit)); if (S1.length) g.add(new THREE.Mesh(merge(S1), lamp)); if (move) { const a = new THREE.Mesh(move.arms, lit); a.position.set(...move.at); g.add(a); const was = W.move; W.move = t => { if (was) was(t); a.rotation.z = -t * move.turn; }; } all.add(g); return g; };
    if (!land) part(Z.round, mid); if (Z.grand) { const g = part(Z.grand, W.heart), room = Math.min(...way.map(p => Math.hypot(p[0] - W.heart.x, p[1] - W.heart.z))) - H - 2; g.scale.setScalar(clamp(room / Z.big, 0.4, 1)); W.heartRoom = room; }
    if (path && path.river && !land) { const p = path.river, y = Z.deep || Math.max(Z.base[1] + 0.12, -3.32), pos = []; for (let i = 0; i + 1 < p.length; i++) { const q = [p[i], p[i + 1]].map((c, j) => { const a = p[Math.max(0, i + j - 1)], b = p[Math.min(p.length - 1, i + j + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 4.6 + Math.sin((i + j) * 0.5) * 0.7; return [[c[0] - (b[1] - a[1]) / m * w, y, c[1] + (b[0] - a[0]) / m * w], [c[0] + (b[1] - a[1]) / m * w, y, c[1] - (b[0] - a[0]) / m * w]]; }); pos.push(...q[0][0], ...q[1][0], ...q[0][1], ...q[1][0], ...q[1][1], ...q[0][1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); all.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: Z.river, side: THREE.DoubleSide }))); }
    all.traverse(x => { if (x.geometry) own.push(x.geometry, x.material); }); own.push(lit, lamp); scene.add(all); }
  if (T.id !== 'city') scene.traverse(x => { if (x.isMesh && !x.isInstancedMesh && x !== air && !x.userData.shared && x.material.type === 'MeshLambertMaterial') { x.receiveShadow = true; x.castShadow = x.renderOrder >= 0 && !x.material.transparent && !x.material.map; } });
  return W;
}
const rest = () => new Promise(done => window.requestIdleCallback ? requestIdleCallback(done, { timeout: 300 }) : setTimeout(done, 30));

/* one row of cars after another, never two in the same place */
const PACK = [[0, 1], [-2.6, 2], [-6.4, 0], [-8, 3], [-12, 1], [-14.4, 2], [-18, 0], [-19.8, 3], [-24, 1], [-26, 2]];
const lat = lane => (lane + 0.5) * LW - LANES * LW / 2;

const lite = () => innerWidth < 700;
export function makeFilm(S) {
  const cam = new THREE.PerspectiveCamera(40, 1, 0.25, 7500), worlds = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), F0 = new THREE.Vector3(), order = new Map();
  let on = null;
  const point = (W, p, s, out) => p.length === 1 ? out.set(W.heart.x, W.heart.y + p[0], W.heart.z) : W.road.point(p[0] + s, p[1], p[2], out);
  const lead = (W, shot, t) => (shot.at === undefined ? 60 : shot.at) + SPEED * t;
  function aim(W, shot, t, w, h) {
    const k = soft(t / shot.T), q = lerp(t / shot.T, k, 0.6), s = shot.car ? (shot.still ? shot.s : lead(W, shot, t)) : 0, f = shot.fov || 42, asp = w / h;
    if (shot.whole) { const [a0, a1, e0, e1, n0, n1] = shot.whole, a = lerp(a0, a1, q) * TAU, e = lerp(e0, e1, q) * Math.PI / 180, vt = Math.tan(f * Math.PI / 360) * clamp(1.45 / asp, 1, 1.75), w = Math.abs(Math.sin(a)) * W.half[0] + Math.abs(Math.cos(a)) * W.half[1], h = Math.abs(Math.sin(a)) * W.half[1] + Math.abs(Math.cos(a)) * W.half[0];
      const r = Math.max(w / (vt * asp) + h * Math.cos(e) * 0.8, h * Math.sin(e) / vt + h * Math.cos(e)) / lerp(n0, n1, q); B.copy(W.mid); B.y = shot.up || 0; cam.position.set(B.x + Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, B.z + Math.sin(a) * Math.cos(e) * r); }
    else if (shot.air) { const [a0, a1, r0, r1, y0, y1, ly = 0] = shot.air, a = lerp(a0, a1, q) * TAU, r = lerp(r0, r1, q); cam.position.set(W.mid.x + Math.cos(a) * r, W.mid.y + lerp(y0, y1, q), W.mid.z + Math.sin(a) * r); B.copy(W.mid); B.y += ly; }
    else { point(W, shot.from, s, A); point(W, shot.to || shot.from, s, X); cam.position.lerpVectors(A, X, q); point(W, shot.look, s, A); point(W, shot.look2 || shot.look, s, X); B.lerpVectors(A, X, q); }
    cam.fov = 2 * Math.atan(Math.tan(f * Math.PI / 360) * clamp(1.45 / asp, 1, 1.75)) * 180 / Math.PI; cam.aspect = asp; cam.up.set(0, 1, 0); cam.lookAt(B); cam.updateProjectionMatrix();
    W.air.position.copy(cam.position); const far = shot.air || shot.whole ? 2.8 : shot.far || 1.25; if (W.whole) { W.scene.fog.near = W.fog[0]; W.scene.fog.far = W.fog[1]; } else { W.scene.fog.near = W.fog[0] * far; W.scene.fog.far = W.fog[1] * far; }
    // what flies and drifts goes along with the picture
    F0.subVectors(cam.position, B); const d = Math.min(26, F0.length()); X.set(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize(); F0.setY(0).normalize(); A.copy(cam.position).addScaledVector(F0, -d); A.y = Math.max(B.y, cam.position.y - 4); W.road.eye(A, X, F0, d, 24);
  }
  const film = { scene: null, shot: null, t: 0, s: 0,
    car(c) { const i = order.get(c) || 0, W = on.W, [d] = PACK[i % 10], w = Math.sin(this.t * 0.9 + i * 1.7) * (i ? 1.3 : 0.5); return { x: Math.max(-12, lead(W, this.shot, this.t) + d + w), v: SPEED, a: Math.cos(this.t * 0.9 + i * 1.7) * 2 }; },
    stand(c) { const i = order.get(c) || 0, l = lat(PACK[i % 10][1]); on.W.road.stand(c.root, c.x, l); c.lieDown(on.W.road, l); },
    turn() { return 0; },
    eyes(c) { if (this.shot.eyes) c.who.lookAt(cam.position); else { on.W.road.at(c.x + 14, 0, 1.2, A); c.who.lookAt(A); } } };
  /* the five shots of the cars, each on a stretch of road that is clear; n: another round, other stretches */
  const cast = (W, n = 0) => CARS.map((c, i) => { const l = (SPOTS[W.id] || {})[c.name], s = l && l.length ? l[(n + i) % l.length] : clear(W, c.still ? 26 : SPEED * c.T + 16, n * 7 + i * 5 + 2); return place(c, s, W.id); });
  function field() { const l = S.cars(), me = l.findIndex(c => c.me), cap = on.few || film.shot && film.shot.few ? 4 : 10; if (me > 0) l.unshift(l.splice(me, 1)[0]); order.clear(); l.forEach((c, i) => { order.set(c, i); c.root.visible = i < cap; }); }
  async function ready(id, alive = () => true, small = lite()) {
    if (worlds.has(id)) return worlds.get(id); const T = await S.def(id); if (!T || !alive()) return null;
    const W = await makeWorld(S, T, small, alive); if (!W) return null; W.views = (VIEWS[id] || VIEWS.circuit)(W.marks, W); await first(W); if (!alive()) { W.dispose(); return null; } worlds.set(id, W);
    for (const [k, w] of worlds) if (worlds.size > 2 && w !== W && (!on || on.W !== w)) { worlds.delete(k); w.dispose(); }
    return W;
  }
  function tick(W, t) { wind(S.calm() ? 0 : t); W.road.tick(t, { joy: 0.7, calm: 0 }); if (W.move) W.move(t); }
  /* everything of a new world is drawn once, small and unseen, so that no cut has to wait for it */
  async function first(W) {
    while (S.busy()) await new Promise(done => setTimeout(done, 120));
    aim(W, { air: [0, 0, 120, 120, 60, 60, 0], T: 1 }, 0, 160, 90); if (S.renderer.compileAsync) await S.renderer.compileAsync(W.scene, cam); await rest(); while (S.busy()) await new Promise(done => setTimeout(done, 120));
    const l = [], rt = new THREE.WebGLRenderTarget(16, 9); W.scene.traverse(x => { if (x.isMesh && x.frustumCulled) { x.frustumCulled = false; l.push(x); } });
    S.renderer.setRenderTarget(rt); S.renderer.render(W.scene, cam); S.renderer.setRenderTarget(null); rt.dispose(); for (const x of l) x.frustumCulled = true;
  }
  /* ---------- playing ----------
     o = { box, W, next(i): the i-th shot, left(): ms until it is over (the flight; every screen shows the same moment) or nothing,
           cut(shot, i, pass): a new shot is on (pass: seconds until the first car goes by), fail(): this device can't */
  let ask = 0, ease = 1, thin = false;   // how far this device had to be spared: a smaller picture first, then fewer cars
  const pass = shot => shot.by === undefined ? null : (shot.by - shot.at) / SPEED;
  function play(o) {
    const same = on && on.taken && on.box === o.box; if (same) cancelAnimationFrame(ask); else stop();
    const G = on = { ...o, i: -1, few: thin, last: 0, w: 0, h: 0, n: 0, sum: 0, slow: 0, sum0: 0, taken: false }; film.t = 0; if (same) take(); ask = requestAnimationFrame(loop); return G;
  }
  function take() { on.taken = true; film.scene = on.W.scene; film.dust = on.W.dust; S.take(film); field(); on.box.appendChild(S.renderer.domElement); on.w = 0; on.last = 0; }
  /* the race needs its things for a moment (somebody came in, another track): the last picture stands */
  function hold() {
    if (!on || !on.taken) return; const c = S.renderer.domElement; on.taken = false;
    if (on.left) { on.shown = false; if (on.off) on.off(); }   // in the flight the still pictures go on under it
    else if (on.w && !on.snap) { const k = on.snap = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.className = 'fly-snap'; S.renderer.render(on.W.scene, cam); k.getContext('2d').drawImage(c, 0, 0); on.box.appendChild(k); }
    S.give();
  }
  function shotAt() { // the flight: which shot, and how far into it, from what is left of it
    let e = Math.max(0, on.long - on.left()) / 1000, i = 0; for (;;) { const q = on.next(i); if (!q) return [i - 1, 1e9]; if (e < q.T || !on.next(i + 1)) return [i, e]; e -= q.T; i++; }
  }
  function loop(now) {
    if (!on) return; ask = requestAnimationFrame(loop);
    if (document.hidden || !on.box.offsetParent && getComputedStyle(on.box).position !== 'fixed' || (on.awake && !on.awake())) { on.last = 0; return; }
    if (S.busy()) { hold(); return; } if (!S.cars().length) return;
    if (!on.taken) { take(); if (on.i >= 0 && !on.left) film.t = 1e9; }
    if (on.last && now - on.last < 31) return; const real = on.last ? now - on.last : 33, dt = Math.min(0.1, real / 1000); on.last = now;
    let i = on.i; film.t += dt; if (on.left) { const [q, t] = shotAt(); film.t = t; i = q; } else if (i < 0 || film.t >= film.shot.T) { i = on.i + 1; film.t = 0; }
    if (i !== on.i) { on.i = i; film.shot = on.next(i); on.sum = on.n = 0; field(); for (const c of S.cars()) { c.lastSkidX = null; if (c.who && film.shot.eyes) c.feel(c.me ? 'overtake' : 'go'); } if (on.cut) { const p = pass(film.shot); on.cut(film.shot, i, p === null ? null : p - film.t); } }
    const w = on.box.clientWidth, h = on.box.clientHeight; if (!w || !h) return;
    if (w !== on.w || h !== on.h || on.ease !== ease) { on.w = w; on.h = h; on.ease = ease; S.renderer.setPixelRatio(Math.min(S.ratio(), Math.sqrt((lite() ? 0.8e6 : 1.5e6) / (w * h))) * ease); S.renderer.setSize(w, h, false); S.pMat.uniforms.uScale.value = S.renderer.domElement.height / 0.72; }
    const t = S.clock(); aim(on.W, film.shot, film.t, w, h); S.drive(dt, now / 1000); tick(on.W, t); S.renderer.render(on.W.scene, cam);
    if (on.snap) { const k = on.snap; on.snap = null; k.classList.add('out'); setTimeout(() => k.remove(), 320); }
    if (!on.shown) { on.shown = true; if (on.on) on.on(); }
    if (on.i !== on.warmed) { on.warmed = on.i; return; }   // the first picture after a cut is not counted
    on.n++; on.sum += real; if (on.n >= 24) { const ms = on.sum / on.n; on.n = on.sum = 0; on.slow = ms > 62 ? on.slow + 1 : 0; if (on.slow >= 2 && !S.always()) { on.slow = 0; if (ease > 0.7) ease = 0.66; else if (!thin) { on.few = thin = true; field(); } else if (on.fail) on.fail(); } }
  }
  function stop() { if (!on) return; cancelAnimationFrame(ask); const G = on; if (G.snap) G.snap.remove(); if (G.taken) S.give(); on = null; }
  /* the loop of six in the lobby: the place, the cars, the place … the next time round the other three and other stretches of road */
  function roll(W, start = 0) { const got = new Map(); return i => { const n = Math.floor(i / 6) + start, j = i % 6; if (!got.has(n)) { got.clear(); const c = cast(W, n); got.set(n, [0, 1, 2].map(k => [W.views[(n * 3 + k) % W.views.length], c[(n * 3 + k) % c.length]]).flat()); } return got.get(n)[j]; }; }
  /* the flight before a race: the whole map, its heart, and the cars burst past */
  function trip(W, ms) { const c = cast(W, 1), k = ms / 5200, l = [{ ...W.views[0], T: 2 * k }, { ...W.views[1], T: 1.5 * k }, { ...c[0], T: 1.7 * k, at: c[0].at + 9 }]; if (l[1].at !== undefined) l[1].at += 12; return i => l[i]; }
  function still(o) {   // one frame, t seconds into a shot
    on = { W: o.W, few: false }; film.scene = o.W.scene; film.shot = o.shot; film.t = o.t; if (still.on !== o.W) { S.take(film); still.on = o.W; } field(); o.box.appendChild(S.renderer.domElement);
    S.renderer.setPixelRatio(o.ratio || 1); S.renderer.setSize(o.w, o.h, false); S.pMat.uniforms.uScale.value = S.renderer.domElement.height / 0.72; aim(o.W, o.shot, o.t, o.w, o.h); S.drive(0.04, performance.now() / 1000); aim(o.W, o.shot, o.t, o.w, o.h); tick(o.W, o.clock || 12); S.renderer.render(o.W.scene, cam);
  }
  return { ready, still, worlds, cast, cam, play, stop, hold, roll, trip, has: id => worlds.has(id), busy: () => !!on, get on() { return on; } };
}
/* a stretch of road without a bridge or a parting, so that nothing stands between the cars and the camera; n picks another one */
const clear = ({ marks, ring }, need, n) => { const l = []; for (let s = 16; s < ring - need - 14; s += 6) if (!marks.some(m => m.kind !== 'hump' && m.kind !== 'tunnel' && s + need > m.s - m.half - 2 && s - 18 < m.s + m.half + 2)) l.push(s); return l.length ? l[n % l.length] : 100; };
/* where on each map the cameras of the cars see them all the way: no kerb of a climb, no post, no road overhead
   in between. Measured by tools/race-fly-spots.js, which writes the next line; run it again when a road changes. */
const SPOTS = {circuit:{rush:[180,360,35,280,110,230,320,70],faces:[130,365,15,245,305,70,185,100],side:[150,365,15,255,80,310,200,115],chase:[130,365,15,245,305,70,185,100],crane:[130,365,15,245,305,70,185,100]},mountain:{rush:[255,560,20,405,150,330,480,200],faces:[275,555,15,415,145,345,485,210],side:[280,555,15,415,155,485,345,215],chase:[255,555,15,405,155,330,480,105],crane:[230,555,15,390,120,310,470,175]},outback:{rush:[135,365,20,275,210,65,170,40],faces:[170,365,15,265,95,315,215,130],side:[150,365,15,255,305,195,120,335],chase:[145,365,15,255,80,200,310,45],crane:[140,365,15,250,75,195,305,105]},beach:{rush:[145,345,240,55,290,190,110,215],faces:[150,365,45,255,310,95,200,70],side:[160,365,25,260,90,210,310,125],chase:[160,365,15,260,85,210,310,120],crane:[130,365,15,245,305,70,185,100]},harvest:{rush:[105,370,235,20,170,315,65,145],faces:[110,365,235,15,300,60,145,265],side:[120,350,235,15,290,75,150,320],chase:[120,365,240,15,180,300,65,150],crane:[125,365,245,15,185,305,70,215]},city:{rush:[115,370,240,20,175,310,65,275],faces:[130,365,15,245,305,70,185,100],side:[100,365,205,15,285,150,55,325],chase:[130,365,15,245,305,70,185,100],crane:[120,365,240,15,180,300,65,210]},blossom:{rush:[100,370,220,20,290,160,60,330],faces:[130,365,15,245,305,70,185,100],side:[115,365,240,15,180,300,65,145],chase:[130,365,15,245,305,70,185,100],crane:[130,365,15,245,305,70,185,100]}};
/* the city's roads have a rail of light: the camera on the ground looks over it */
const place = (c, s, id) => c.still ? { ...c, ...(id === 'city' ? { from: [c.from[0], c.from[1], 1.45], to: [c.to[0], c.to[1], 1.55] } : null), s: s + 10, at: s + 10 + c.at, by: s + 10 } : { ...c, at: s };
export const CAST = CARS, castAt = place;
const all = (m, kind) => m.filter(x => x.kind === kind).map(x => x.s);
const bridge = (W, b, e = 1) => ({ name: 'bridge', T: 4.2, from: [b - 2, e * (H + 13), -1.2], to: [b + 2.5, e * (H + 8.5), -0.3], look: [b - 7, 0, 1.4], look2: [b + 6, 0, 1.2], fov: 46, at: b - 26, by: b });
const through = t => ({ name: 'tunnel', T: 4, from: [t - 20, 1.7, 1.7], to: [t + 26, 0.6, 2], look: [t - 2, -1, 1.9], look2: [t + 46, -1, 1.5], fov: 56, at: t - 3, few: 1 });
const parted = p => ({ name: 'split', T: 4.2, from: [p + 34, -0.5, 7.5], to: [p + 24, 0.4, 4.4], look: [p - 4, 0, 0.6], look2: [p + 2, 0, 1], fov: 44, at: p - 30, by: p + 27 });
/* the outline of the road, plain to see: from high up, coming down and round a little */
const over = (a = 0.25, e0 = 56, e1 = 44, n = 1, up = 0) => ({ name: 'map', T: 4.8, up, whole: [a - 0.035, a + 0.035, e0, e1, n, n * 1.08], fov: 40 });
const rise = (a, r = 66) => ({ name: 'rise', T: 4.6, air: [a, a + 0.07, r, r + 28, 5, 34, 2], fov: 46 });
/* the grand thing of the place with the cars going by in front of it: from the other side of the road, where that comes nearest to it */
const heart = (W, y) => { const v = new THREE.Vector3(); let b = null; for (let s = 30; s < W.ring - 30; s += 2) { if (W.marks.some(m => m.kind !== 'hump' && Math.abs(m.s - s) < m.half + 5)) continue; W.road.point(s, 0, 0, v); const d = v.distanceTo(W.heart), e = W.road.point(s, 1, 0, new THREE.Vector3()).distanceTo(W.heart) < d ? 1 : -1; if (W.road.room(s, e > 0) > H + 4 && (!b || d < b.d)) b = { s, d, e }; } const { s, e } = b; return { name: 'heart', T: 4.4, from: [s - 3, -e * (H + 2.4), 1.7], to: [s + 4, -e * (H + 3), 3.2], look: [y], fov: 48, at: s - 24, by: s }; };
/* along what stands at the far side of the road (road.scenes, noted by the track itself): the n-th of them */
const folk = (W, n, o = {}) => { const l = W.road.scenes.filter(([s]) => s > 24 && s < W.ring - 60 && !W.marks.some(m => m.kind !== 'hump' && Math.abs(m.s - s) < m.half + 6)).sort((a, b) => a[0] - b[0]), [s, d, y] = l[n % l.length] || [100, -H - 4, 1.4]; return { name: 'folk', T: 4.2, from: [s - 8, -H + 2.6, 1.9], to: [s + 1, -H + 1.4, 1.7], look: [s, d, y], look2: [s + 5, d, y], fov: 46, ...o }; };
VIEWS.circuit = (m, W) => [over(), heart(W, 1), folk(W, 1), parted(all(m, 'split')[0]), rise(0.62), { ...folk(W, 2), name: 'stand', from: [folk(W, 2).look[0] - 14, H + 1.6, 1.4], to: [folk(W, 2).look[0] - 3, H + 1.2, 1.9], at: folk(W, 2).look[0] - 32, by: folk(W, 2).look[0] - 6 }];
/* the river leaps over the road: seen from the valley side, and from behind the water with the cars */
const leaping = (s, e = 1) => ({ name: 'fall', T: 4.4, from: [s - 17 * e, H + 13, 1.4], to: [s - 11 * e, H + 15, 3.4], look: [s, -1, 3.2], look2: [s + 1, -1, 3], fov: 50, at: s - 25, by: s });
const behind = s => ({ name: 'behind', T: 4, from: [s - 17, -3.4, 2.3], to: [s + 6, -4.4, 2.1], look: [s + 4, 2.6, 2.2], look2: [s + 17, 5.4, 1.4], fov: 58, at: s - 6, few: 1 });
VIEWS.mountain = (m, W) => { const f = all(m, 'fall'), top = W.ring - 3.1; return [over(0.22, 26, 12, 0.96, 15), leaping(f[0]), { name: 'summit', T: 4.4, from: [top - 14, 2.4, 2.2], to: [top - 7, 0.8, 3.6], look: [top - 1, -H - 3.4, 3.4], look2: [top - 1, -H - 3.6, 5], fov: 50 }, behind(f[1]), parted(all(m, 'split')[0]), rise(0.3, 230)]; };
VIEWS.outback = (m, W) => [over(), heart(W, 7), folk(W, 0), bridge(W, all(m, 'bridge')[0]), through(all(m, 'tunnel')[0]), rise(0.35)];
VIEWS.beach = (m, W) => { const [s, d, y] = W.road.scenes[Math.floor(W.road.scenes.length * 0.6)]; return [over(), heart(W, 3), { name: 'surf', T: 4.4, from: [s - 4, d - 14, -4.4], to: [s + 3, d - 11, -3.6], look: [s, d, y], look2: [s + 4, d + 8, -1.4], fov: 46, at: s - 12 }, bridge(W, all(m, 'bridge')[1], -1), parted(all(m, 'split')[0]), rise(0.3)]; };
VIEWS.harvest = (m, W) => [over(0.25, 36, 17, 1.05, 4), heart(W, 9), folk(W, 1), bridge(W, all(m, 'bridge')[0]), parted(all(m, 'split')[0]), rise(0.35)];
VIEWS.city = (m, W) => { const x = m.find(q => q.over); return [over(), heart(W, 12), folk(W, 1), { name: 'cross', T: 4.4, from: [x.over - 34, H + 1.4, 2.2], to: [x.over - 22, H - 0.4, 3.4], look: [x.over, 0, 4.6], look2: [x.over + 4, 0, 5], fov: 54, at: x.over - 40, by: x.over - 24 }, through(all(m, 'tunnel')[0]), rise(0.35)]; };
VIEWS.blossom = (m, W) => [over(), heart(W, 8), folk(W, 1), bridge(W, all(m, 'bridge')[1]), through(all(m, 'tunnel')[0]), rise(0.35)];
