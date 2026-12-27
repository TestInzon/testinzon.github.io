/* The stand: the spot in front of the table where whoever has the most votes steps into the light, speaks, and hears the
   others decide. (The owner, 26 December 2026: "Let's do first two but make it epic!") Every place has its own, made of
   something that belongs there; it is a place to be heard, and nothing about it is a punishment.
   It is seen only while somebody stands there: the camera is then always between the table and the stand, or behind the
   listeners. Where the person is, and how the light goes over, is worked out from the time alone, the same for everybody. */
import { THREE, clamp, lerp, ease, easeOut, P, S, RB, rod, solid, canvasTex, merge, specks, TAU, HP } from './stage.js';

export const UP = 2.5;                   // seconds from the call to the first word: the light, getting up, the steps
export const RISE = 1.25;                // the cut: at the table before it, on the way into the light after it
export const HIGH = 0.62;                // how far the stand is above the floor
export const WALK = 2.7;                 // walking off, out of the light
const cylG = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n), ring = (r, w, seg = 30, arc = TAU) => new THREE.TorusGeometry(r, w, 8, seg, arc);

/* everything in the stand's own frame: 0 is the floor, the person looks towards -z, the table; whatever frames them stands behind (+z) */
const steps = (L, a, b, ra = 1.42, rb = 1.12) => { P(L, cylG(ra, ra + 0.06, HIGH / 2), a, [0, HIGH / 4, 0]); P(L, cylG(rb, rb + 0.05, HIGH / 2), b, [0, HIGH * 0.75, 0]); };
const SETS = {
  // the village well: its stone step, the ring behind, two posts and a small roof of tiles that frames the head
  village(L, G) {
    steps(L, '#8f8ba0', '#a5a1b4'); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P(L, RB(0.5, HIGH / 2 + 0.03, 0.12, 0.04), i % 2 ? '#9d99ad' : '#87839a', [Math.sin(a) * 1.4, HIGH / 4, Math.cos(a) * 1.4], [0, a, 0]); }
    const z = 1.95; P(L, cylG(0.98, 1.04, 1.05), '#7d7990', [0, 0.52, z]); for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const a = (i + r % 2 / 2) / 12 * TAU; P(L, RB(0.47, 0.31, 0.12, 0.05), ['#a29eb1', '#8e8aa0', '#979cae'][(i * 7 + r) % 3], [Math.sin(a) * 0.99, 0.18 + r * 0.34, z + Math.cos(a) * 0.99], [0, a, 0]); }
    P(L, ring(0.97, 0.09), '#b4b0c0', [0, 1.08, z], [HP, 0, 0]);
    for (const x of [-1.12, 1.12]) P(L, RB(0.17, 3.5, 0.17, 0.03), '#6d4527', [x, 1.75, z]); rod(L, [-1.2, 2.72, z], [1.2, 2.72, z], 0.075, '#8a5a34'); for (let k = 0; k < 6; k++) P(L, ring(0.12, 0.028, 12), '#d9c08c', [-0.16 + k * 0.064, 2.72, z], [0, HP, 0]);
    P(L, new THREE.TorusGeometry(0.17, 0.03, 8, 16), '#6d4527', [1.32, 2.72, z], [0, HP, 0]);
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) P(L, RB(0.5, 0.07, 0.36, 0.03), ['#b4553f', '#9c4636', '#c4674b'][(i * 5 + r * 3) % 3], [-1.27 + i * 0.508, 4.06 - r * 0.2, z + s * (0.12 + r * 0.25)], [s * 0.67, 0, 0]);
    for (const x of [-1.12, 1.12]) for (const s of [-1, 1]) rod(L, [x, 3.42, z + s * 0.85], [x, 4.08, z], 0.05, '#6d4527');
    lantern(L, G, [-1.12, 2.35, z - 0.25], '#3a3040');
  },
  // the detective's room: a round rug, a board with photos and red string, a tall lamp bent over it
  study(L, G) {
    P(L, cylG(1.75, 1.75, 0.03, 40), '#7c2f35', [0, 0.02, 0]); P(L, cylG(1.52, 1.52, 0.035, 40), '#c79a4b', [0, 0.02, 0]); P(L, cylG(1.44, 1.44, 0.04, 40), '#7c2f35', [0, 0.02, 0]);
    P(L, RB(2.3, HIGH / 2, 2.0, 0.05), '#54301d', [0, HIGH / 4, 0]); P(L, RB(1.9, HIGH / 2, 1.6, 0.05), '#6f4226', [0, HIGH * 0.75, 0]); P(L, RB(2.32, 0.05, 2.02, 0.02), '#c79a4b', [0, HIGH / 2 - 0.02, 0]); P(L, RB(1.92, 0.05, 1.62, 0.02), '#c79a4b', [0, HIGH - 0.02, 0]);
    const z = 1.75, y = 2.35; P(L, RB(3.1, 1.9, 0.1, 0.03), '#5b331e', [0, y, z]); P(L, RB(2.9, 1.7, 0.08, 0.02), '#c08f5c', [0, y, z - 0.03]); for (const x of [-1.25, 1.25]) rod(L, [x, 0, z + 0.25], [x * 0.9, 3.4, z + 0.05], 0.06, '#4a2a18');
    const pin = [[-1.05, 0.45, -0.1], [-0.5, 0.52, 0.12], [1.05, 0.4, 0.08], [0.98, -0.3, -0.12], [-1.08, -0.35, 0.1], [0.5, 0.56, -0.06]];
    pin.forEach(([x, k, r], i) => { P(L, RB(0.42, 0.46, 0.02, 0.005), '#f6efdf', [x, y + k, z - 0.09], [0, 0, r]); P(L, RB(0.34, 0.3, 0.02, 0.005), ['#7f93b0', '#a88f77', '#7ea08a', '#b08a94', '#8d86ad', '#9aa0a6'][i], [x, y + k + 0.04, z - 0.1], [0, 0, r]); P(L, S(0.035, 8, 6), '#e8343f', [x, y + k + 0.2, z - 0.12]); });
    [[0, 1], [1, 5], [5, 2], [2, 3], [0, 4]].forEach(([a, b]) => rod(L, [pin[a][0], y + pin[a][1] + 0.2, z - 0.13], [pin[b][0], y + pin[b][1] + 0.2, z - 0.13], 0.012, '#e8343f', 0.012, 5));
    P(L, cylG(0.34, 0.38, 0.08), '#2f2a35', [1.75, 0.04, 0.95]); rod(L, [1.75, 0, 0.95], [1.75, 3.1, 0.95], 0.045, '#c79a4b'); rod(L, [1.75, 3.1, 0.95], [1.15, 3.55, 0.6], 0.045, '#c79a4b'); P(L, new THREE.CylinderGeometry(0.14, 0.4, 0.4, 24, 1, false), '#2f6b52', [1.08, 3.42, 0.56], [0.25, 0, -0.35]); P(G, S(0.13, 14, 10), '#ffe2a0', [1.02, 3.24, 0.52]);
  },
  // the old library: a lectern with an open book on a round step, two tall candle stands
  library(L, G) {
    steps(L, '#6b3d22', '#7e4a2a'); P(L, ring(1.43, 0.045, 44), '#d2a24c', [0, HIGH / 2, 0], [HP, 0, 0]); P(L, ring(1.13, 0.04, 40), '#d2a24c', [0, HIGH, 0], [HP, 0, 0]);
    /* the reading desk stands beside them, half turned to them, on the side they don't come from: film.js turns this stand round for them (SIDED) */
    const n0 = L.length, z = 0, b = HIGH / 2; P(L, cylG(0.28, 0.33, 0.1), '#5a321c', [0, b + 0.05, z]); P(L, cylG(0.1, 0.14, 1.12), '#7a4526', [0, b + 0.62, z]); P(L, S(0.17, 16, 10), '#d2a24c', [0, b + 0.5, z], [0, 0, 0], [1, 0.45, 1]);
    P(L, RB(1.02, 0.07, 0.6, 0.03), '#5a321c', [0, b + 1.2, z], [0.4, 0, 0]); P(L, RB(1.06, 0.1, 0.06, 0.02), '#d2a24c', [0, b + 1.11, z + 0.29], [0.4, 0, 0]);
    for (const s of [-1, 1]) { P(L, RB(0.44, 0.06, 0.48, 0.025), '#f7eeda', [s * 0.22, b + 1.27, z], [0.4, 0, s * -0.1]); for (let k = 0; k < 5; k++) P(L, RB(0.3, 0.012, 0.022, 0.004), '#a89b86', [s * 0.215, b + 1.36 - k * 0.032, z - 0.13 + k * 0.066], [0.4, 0, s * -0.1]); } P(L, RB(0.05, 0.02, 0.56, 0.005), '#c0392b', [0.02, b + 1.31, z - 0.02], [0.4, 0, 0]);
    const M = new THREE.Matrix4().makeRotationY(0.75).setPosition(-1.3, 0, -0.42); L.slice(n0).forEach(q => q.g.applyMatrix4(M));
    for (const x of [-2.15, 2.15]) { P(L, cylG(0.26, 0.32, 0.1), '#b98a3c', [x, 0.05, 0]); rod(L, [x, 0, 0], [x, 2.5, 0], 0.05, '#d2a24c'); P(L, S(0.1, 12, 8), '#d2a24c', [x, 1.3, 0]); for (const d of [-0.32, 0, 0.32]) { rod(L, [x, 2.3, 0], [x + d, 2.5 + (d ? 0 : 0.14), 0], 0.035, '#d2a24c'); const y = 2.52 + (d ? 0 : 0.14); P(L, cylG(0.055, 0.06, 0.34, 12), '#fff3da', [x + d, y + 0.15, 0]); P(G, S(0.055, 10, 8), '#ffd27a', [x + d, y + 0.4, 0], [0, 0, 0], [0.8, 1.6, 0.8]); } }
  },
  // the night train: the porter's brass luggage cart, with its carpet and its arch, and cases on both sides
  train(L, G) {
    P(L, RB(2.7, 0.16, 1.9, 0.06), '#b98a3c', [0, HIGH - 0.13, 0]); P(L, RB(2.56, 0.07, 1.76, 0.03), '#93263a', [0, HIGH - 0.035, 0]); for (const x of [-1.05, 1.05]) for (const z of [-0.7, 0.7]) { P(L, ring(0.17, 0.07, 18), '#2b2530', [x, 0.24, z]); P(L, cylG(0.07, 0.07, 0.16, 12), '#d8ab55', [x, 0.24, z], [HP, 0, 0]); rod(L, [x, 0.24, z], [x, HIGH - 0.15, z], 0.06, '#b98a3c'); }
    P(L, RB(1.3, HIGH / 2, 0.5, 0.05), '#6f4226', [0, HIGH / 4, -1.2]); P(L, RB(1.32, 0.04, 0.52, 0.015), '#d8ab55', [0, HIGH / 2 - 0.02, -1.2]);
    const y = 2.45; for (const z of [0.78]) { for (const x of [-1.2, 1.2]) { rod(L, [x, HIGH, z], [x, y, z], 0.055, '#d8ab55'); P(L, S(0.09, 12, 8), '#e8c274', [x, HIGH + 0.04, z]); } P(L, ring(1.2, 0.055, 40, Math.PI), '#d8ab55', [0, y, z], [0, 0, 0], [1, 0.86, 1]); P(L, S(0.13, 14, 10), '#e8c274', [0, y + 1.09, z]); }
    const cs = (x, yy, z, w, h, d, c, r = 0) => { P(L, RB(w, h, d, 0.05), c, [x, yy + h / 2, z], [0, r, 0]); for (const s of [-0.28, 0.28]) P(L, RB(0.07, h + 0.02, d + 0.02, 0.01), '#e0c08a', [x + s * w * Math.cos(r), yy + h / 2, z - s * w * Math.sin(r)], [0, r, 0]); P(L, new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI), '#4a2d1c', [x, yy + h, z], [0, r, 0]); };
    cs(-1.95, 0, 0.75, 0.95, 0.68, 0.42, '#2f6d78', 0.2); cs(-1.9, 0.7, 0.75, 0.75, 0.5, 0.36, '#a8483a', 0.05); cs(1.98, 0, 0.8, 1.0, 0.72, 0.42, '#8a5a2e', -0.25); cs(1.92, 0.74, 0.8, 0.66, 0.46, 0.34, '#4d6b3c', -0.1);
    for (const x of [-1.2, 1.2]) { P(L, cylG(0.09, 0.13, 0.12, 16), '#d8ab55', [x, 2.02, 0.62]); P(G, S(0.11, 12, 9), '#ffe0a0', [x, 2.16, 0.62]); }
  },
  // the snowy lodge: a slice of a great log, two pairs of skis crossed behind it, a lantern on each side
  lodge(L, G) {
    P(L, cylG(1.5, 1.54, HIGH * 0.5, 32), '#5d3a22', [0, HIGH / 4, 0]); P(L, cylG(1.46, 1.46, 0.03, 32), '#d9a868', [0, HIGH / 2 + 0.005, 0]); P(L, cylG(1.16, 1.2, HIGH * 0.5, 30), '#5d3a22', [0, HIGH * 0.75, 0]); P(L, cylG(1.12, 1.12, 0.03, 30), '#e2b577', [0, HIGH + 0.002, 0]); for (const r of [0.32, 0.6, 0.86]) P(L, new THREE.TorusGeometry(r, 0.012, 4, 36), '#b98148', [0, HIGH + 0.016, 0], [HP, 0, 0]);
    const z = 1.6, ski = (x0, x1, c, d) => { const a = Math.atan2(x1 - x0, 3.6), sx = Math.sin(a), sy = Math.cos(a), mx = (x0 + x1) / 2, my = 1.9; for (const o of [-0.09, 0.09]) { const at = (k, dz = 0) => [mx + o * sy + sx * k, my - o * sx + sy * k, z + d + dz]; P(L, RB(0.15, 3.7, 0.05, 0.02), c, at(0), [0, 0, -a]); for (let q = 0; q < 4; q++) P(L, RB(0.15 - q * 0.012, 0.17, 0.05, 0.02), c, at(1.86 + q * 0.125, -0.02 - q * q * 0.028), [-0.2 - q * 0.2, 0, -a]); P(L, RB(0.17, 0.34, 0.09, 0.02), '#2f2a35', at(-0.15, -0.03), [0, 0, -a]); } }; ski(-1.5, 1.25, '#c0392b', 0); ski(1.5, -1.25, '#e8c25a', 0.12);
    for (const x of [-2.0, 2.0]) { P(L, cylG(0.24, 0.27, 0.85, 18), '#6b4528', [x, 0.42, 0.55]); P(L, cylG(0.23, 0.23, 0.03, 18), '#d9a868', [x, 0.86, 0.55]); lantern(L, G, [x, 1.32, 0.55], '#7c2f28', 1.15); }
    for (let i = 0; i < 9; i++) P(L, S(0.12 + (i % 3) * 0.05, 10, 7), '#f3f7ff', [Math.cos(i * 2.4) * 1.62, 0.04, Math.sin(i * 2.4) * 1.5], [0, 0, 0], [1.6, 0.45, 1.2]);
  },
  // the harbour bridge: the lookout, a round of paving with a compass rose, and the telescope for looking over the water
  bridge(L, G) {
    steps(L, '#6f7892', '#8b93ab'); P(L, ring(1.13, 0.04, 40), '#e0b04c', [0, HIGH, 0], [HP, 0, 0]); P(L, cylG(0.92, 0.92, 0.02, 32), '#3d5f86', [0, HIGH + 0.005, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, g = new THREE.ConeGeometry(i % 2 ? 0.08 : 0.12, i % 2 ? 0.45 : 0.72, 4); g.rotateX(HP); P(L, g, i % 2 ? '#c8d4e6' : '#e0b04c', [Math.sin(a) * (i % 2 ? 0.24 : 0.38), HIGH + 0.015, Math.cos(a) * (i % 2 ? 0.24 : 0.38)], [0, a, 0], [1, 0.16, 1]); }
    P(L, cylG(0.3, 0.38, 0.12), '#39425c', [1.84, 0.06, 0.9]); rod(L, [1.84, 0, 0.9], [1.84, 1.95, 0.9], 0.09, '#4d5876', 0.07); P(L, S(0.17, 14, 10), '#e0b04c', [1.84, 1.98, 0.9]); const T = [[-0.62, 0.17, 0.5], [-0.1, 0.21, 0.62], [0.55, 0.27, 0.72]]; for (const [d, r, h] of T) P(L, cylG(r, r * 0.94, h, 20), d > 0.4 ? '#e0b04c' : '#5c6a8e', [1.84 + d * 0.35, 2.18 + d * 0.2, 0.9 + d * 0.92], [HP - 0.2, 0, 0]);
    const z = 1.75; for (const x of [-1.95, -0.65, 0.65, 1.95]) rod(L, [x, 0, z], [x, 1.55, z], 0.055, '#5c6a8e'); for (const y of [0.55, 1.05, 1.55]) rod(L, [-2.1, y, z], [2.1, y, z], y > 1.5 ? 0.075 : 0.035, y > 1.5 ? '#e0b04c' : '#5c6a8e');
    for (const x of [-1.95]) { rod(L, [x, 1.5, z], [x, 3.2, z], 0.06, '#4d5876'); P(L, cylG(0.1, 0.24, 0.2, 18), '#39425c', [x, 3.42, z]); P(G, S(0.2, 16, 12), '#ffe7b0', [x, 3.24, z]); }
  },
  // the forest camp: a great tree stump, two poles of birch with a string of paper lanterns between them
  camp(L, G) {
    P(L, cylG(1.24, 1.5, HIGH, 22), '#6b4a2f', [0, HIGH / 2, 0]); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.2; P(L, S(0.32, 12, 8), '#5d3f28', [Math.cos(a) * 1.42, 0.08, Math.sin(a) * 1.42], [0, -a, 0], [1.5, 0.6, 0.6]); } P(L, cylG(1.2, 1.2, 0.03, 26), '#dcb27a', [0, HIGH + 0.002, 0]); for (const r of [0.28, 0.55, 0.82, 1.04]) P(L, new THREE.TorusGeometry(r, 0.012, 4, 36), '#b5854e', [0.05, HIGH + 0.016, 0.03], [HP, 0, 0]);
    P(L, cylG(0.62, 0.72, HIGH / 2, 16), '#6b4a2f', [0, HIGH / 4, -1.55]); P(L, cylG(0.6, 0.6, 0.03, 18), '#dcb27a', [0, HIGH / 2, -1.55]);
    const z = 1.45; for (const x of [-1.95, 1.95]) { rod(L, [x, 0, z], [x * 0.98, 4.15, z], 0.09, '#e9e2d4', 0.07); for (let k = 0; k < 8; k++) P(L, RB(0.13, 0.03, 0.05, 0.01), '#574b45', [x * 0.99 + (k % 2 ? 0.03 : -0.03), 0.4 + k * 0.42, z - 0.08]); }
    const line = u => [lerp(-1.9, 1.9, u), 4.1 - Math.sin(u * Math.PI) * 0.4, z]; /* high enough for long ears that hop out under it */ for (let k = 0; k < 14; k++) rod(L, line(k / 14), line((k + 1) / 14), 0.014, '#4a3b33', 0.014, 5); ['#ffb45a', '#ff8a6a', '#ffd36e', '#ff9c5c', '#ffc65f'].forEach((c, i) => { const [x, y] = line((i + 1) / 6); P(G, S(0.17, 14, 10), c, [x, y - 0.24, z], [0, 0, 0], [1, 1.15, 1]); for (const s of [-1, 1]) P(L, cylG(0.07, 0.07, 0.04, 12), '#4a3b33', [x, y - 0.24 + s * 0.2, z]); });
  }
};
function lantern(L, G, [x, y, z], c, k = 1) { P(L, cylG(0.13 * k, 0.15 * k, 0.05 * k, 14), c, [x, y - 0.19 * k, z]); P(G, cylG(0.1 * k, 0.1 * k, 0.28 * k, 14), '#ffd38a', [x, y, z]); for (let i = 0; i < 4; i++) { const a = i * HP + 0.4; rod(L, [x + Math.cos(a) * 0.12 * k, y - 0.18 * k, z + Math.sin(a) * 0.12 * k], [x + Math.cos(a) * 0.12 * k, y + 0.17 * k, z + Math.sin(a) * 0.12 * k], 0.014 * k, c, 0.014 * k, 5); } P(L, new THREE.ConeGeometry(0.19 * k, 0.16 * k, 14), c, [x, y + 0.24 * k, z]); P(L, new THREE.TorusGeometry(0.07 * k, 0.014 * k, 5, 12), c, [x, y + 0.36 * k, z]); }

/* which way somebody goes from the stand, out of the light: to the door, the street, along the aisle or the path, never to an edge */
export const OFF = { village: [-3.0, 0.9], study: [-2.7, 1.2], library: [0, 2.8], train: [-3.4, -0.35], lodge: [-3.2, -0.8], bridge: [-3.6, -0.1], camp: [0.2, 2.8] };

export const SIDED = { library: 1 }; // stands with something on one side only

export function makeStand(kit, place, z, floor) {
  const g = new THREE.Group(), L = [], G = []; SETS[place](L, G); g.add(solid(L, kit.set, kit.ink)); if (G.length) { const m = new THREE.Mesh(merge(G), kit.glow); g.add(m); }
  const dust = specks(kit.light ? 20 : 46, [1.9, 3.6, 1.9, 0.7], 0.012, '#ffe3b0', { k: 0.75, twinkle: 0.7, speed: 0.22 }); g.add(dust); g.userData.tick = dust.tick; // dust that floats in the light
  g.position.set(0, floor, z); g.visible = false; return g;
}

/* ---------- the two answers: a round sign on a stick; its back is the same for both, and it turns when it is that player's turn ----------
   Colour and shape both tell them apart: a door that stands open, a chair that stays. */
export function signs() {
  const draw = (bg, line, art) => canvasTex(256, 256, c => { const q = c.createRadialGradient(128, 100, 20, 128, 128, 128); q.addColorStop(0, bg[0]); q.addColorStop(1, bg[1]); c.fillStyle = q; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.strokeStyle = line; c.lineWidth = 13; c.beginPath(); c.arc(128, 128, 112, 0, TAU); c.stroke(); c.lineJoin = c.lineCap = 'round'; art(c); });
  const away = draw(['#ffc65a', '#ef8a1d'], '#fff4dc', c => { c.fillStyle = '#4a2208'; c.beginPath(); c.roundRect(72, 58, 78, 140, 8); c.fill(); c.fillStyle = '#ffe9b8'; c.fillRect(84, 70, 54, 128); c.fillStyle = '#7b3f12'; c.beginPath(); c.moveTo(84, 70); c.lineTo(116, 84); c.lineTo(116, 208); c.lineTo(84, 198); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(108, 142, 5, 0, TAU); c.fill(); c.strokeStyle = '#4a2208'; c.lineWidth = 15; c.beginPath(); c.moveTo(134, 134); c.lineTo(196, 134); c.moveTo(174, 110); c.lineTo(198, 134); c.lineTo(174, 158); c.stroke(); });
  const stay = draw(['#6fe0cf', '#169a92'], '#eafffb', c => { c.strokeStyle = '#063c3d'; c.lineWidth = 15; c.beginPath(); c.moveTo(92, 62); c.lineTo(92, 198); c.moveTo(92, 138); c.lineTo(168, 138); c.lineTo(168, 198); c.stroke(); c.lineWidth = 11; c.beginPath(); c.moveTo(92, 72); c.lineTo(92, 112); c.stroke(); c.fillStyle = '#063c3d'; c.beginPath(); c.roundRect(84, 124, 94, 22, 9); c.fill(); c.beginPath(); c.roundRect(80, 56, 24, 74, 10); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(142, 112); c.bezierCurveTo(108, 88, 122, 62, 142, 78); c.bezierCurveTo(162, 62, 176, 88, 142, 112); c.fill(); });
  const back = draw(['#4a5387', '#2b3058'], '#8f9ad0', c => { c.fillStyle = '#aab4e6'; for (const x of [88, 128, 168]) { c.beginPath(); c.arc(x, 128, 11, 0, TAU); c.fill(); } });
  const disc = new THREE.CircleGeometry(0.34, 40), bodyL = []; P(bodyL, cylG(0.345, 0.345, 0.03, 40), '#f7ead0', [0, 0, 0], [HP, 0, 0]); rod(bodyL, [0, -0.33, 0], [0, -0.72, 0], 0.035, '#8a5a34', 0.035, 8); const bodyM = merge(bodyL);
  const flat = map => new THREE.MeshBasicMaterial({ map, color: '#e9e2d8' }), mats = { away: flat(away), stay: flat(stay), back: flat(back) };
  return kit => { const g = new THREE.Group(), b = new THREE.Mesh(bodyM, kit.set), f = new THREE.Mesh(disc, mats.back), k = new THREE.Mesh(disc, mats.back); f.position.z = 0.017; k.position.z = -0.017; k.rotation.y = Math.PI; g.add(b, f, k); if (kit.ink) g.add(new THREE.Mesh(bodyM, kit.ink)); g.visible = false; g.userData = { set(aw) { f.material = aw === undefined ? mats.back : aw ? mats.away : mats.stay; } }; return g; };
}

/* the last note: a slip folded once, lying on the table with the fold away from whoever looks; its upper half swings open */
export function makeNote(kit) {
  const g = new THREE.Group(), half = []; P(half, RB(0.62, 0.3, 0.008, 0.003), '#fdf3dc', [0, 0.15, 0]); for (let k = 0; k < 3; k++) P(half, RB(0.44, 0.012, 0.002, 0.0005), '#b9a98c', [0, 0.07 + k * 0.075, 0.0052]); const geo = merge(half), A = new THREE.Group(), B = new THREE.Group();
  for (const h of [A, B]) { const m = new THREE.Mesh(geo, kit.set); m.castShadow = true; h.add(m); if (kit.ink) h.add(new THREE.Mesh(geo, kit.ink)); g.add(h); } g.visible = false;
  g.userData = { open(k) { A.rotation.x = HP; B.rotation.x = HP - lerp(0.22, Math.PI, k); } }; g.userData.open(0); return g;
}

/* The night's guardian: a tall hooded cloak with a lantern, no face, no paws, no ears. Always this one shape, whoever it was
   and whoever was saved, themselves too: nobody can tell who is under it. */
export function makeGuardian(kit) {
  const g = new THREE.Group(), L = [], G = [], blue = '#2d4079', deep = '#27386b', gold = '#e0b04c', turn = (pts, shade) => P(L, new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(22), 40), v => new THREE.Color(deep).multiplyScalar(shade + 0.34 * Math.abs(Math.sin(Math.atan2(v.z, v.x) * 4.5))));
  turn([[1.02, 0], [0.96, 0.25], [0.86, 1.2], [0.78, 2.0], [0.62, 2.55], [0.3, 2.86]], 0.74); P(L, new THREE.TorusGeometry(1.01, 0.04, 8, 48), gold, [0, 0.05, 0], [HP, 0, 0]);
  turn([[0.98, 1.72], [0.95, 1.8], [0.84, 2.25], [0.64, 2.62], [0.36, 2.84]], 0.95); P(L, new THREE.TorusGeometry(0.975, 0.028, 8, 48), gold, [0, 1.73, 0], [HP, 0, 0]); P(L, S(0.1, 16, 12), gold, [0, 2.5, 0.72], [0, 0, 0], [1, 1, 0.6]); // a short cape over the cloak, and its clasp
  // the hood: a deep fold open to the front, with a soft point falling back; inside only warm light, brightest in the middle
  const hood = new THREE.SphereGeometry(0.56, 40, 30, 0, Math.PI * 2, 0.72, Math.PI - 0.72); hood.rotateX(HP - 0.08); P(L, hood, blue, [0, 3.18, -0.02], [0, 0, 0], [0.96, 1.12, 1.0]); { const c = new THREE.LatheGeometry(new THREE.SplineCurve([[0.53, -0.36], [0.47, -0.05], [0.3, 0.22], [0.12, 0.42], [0.005, 0.54]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(16), 32); P(L, c, blue, [0, 3.58, -0.17], [-0.24, 0, 0], [0.98, 1, 0.86]); }
  P(L, new THREE.TorusGeometry(0.372, 0.05, 12, 44), blue, [0, 3.2, 0.4], [-0.08, 0, 0], [0.96, 1.13, 1.5]); P(L, new THREE.TorusGeometry(0.352, 0.016, 8, 44), gold, [0, 3.206, 0.478], [-0.08, 0, 0], [0.96, 1.13, 1]);
  rod(L, [0.4, 2.35, 0.2], [0.8, 2.66, 0.46], 0.27, deep, 0.2, 20); rod(L, [0.8, 2.66, 0.46], [0.9, 3.1, 0.56], 0.17, blue, 0.23, 20); P(L, new THREE.TorusGeometry(0.225, 0.026, 8, 28), gold, [0.9, 3.1, 0.56], [1.2, 0, 0.2]); // one sleeve held high, and in it the light
  rod(L, [0.9, 3.08, 0.56], [0.92, 2.98, 0.72], 0.05, '#1a2347'); lantern(L, G, [0.92, 2.52, 0.74], gold, 1.6);
  g.add(solid(L, kit.set, kit.ink)); g.add(new THREE.Mesh(merge(G), kit.glow));
  const round = (stops, size, add) => new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, map: canvasTex(128, 128, c => { const q = c.createRadialGradient(64, 64, 2, 64, 64, 64); stops.forEach(([k, v]) => q.addColorStop(k, v)); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }) }));
  const dark = new THREE.Mesh(new THREE.CircleGeometry(0.36, 36), new THREE.MeshBasicMaterial({ color: '#121a38', fog: false })); dark.position.set(0, 3.2, 0.43); dark.scale.set(0.98, 1.14, 1); g.add(dark);
  const light = round([[0, 'rgba(255,244,214,1)'], [0.3, 'rgba(255,222,150,.95)'], [0.62, 'rgba(240,160,70,.55)'], [1, 'rgba(120,60,40,0)']], [0.74, 0.88]); light.position.set(0, 3.17, 0.45); g.add(light); // where a face would be there is only light
  const halo = round([[0, 'rgba(255,220,150,1)'], [0.22, 'rgba(255,196,110,.62)'], [0.5, 'rgba(255,176,90,.24)'], [1, 'rgba(255,170,80,0)']], [4, 4], 1); halo.position.set(0.92, 2.52, 0.95); g.add(halo); g.userData.halo = halo;
  g.visible = false; return g;
}
export const DAWN = { sky: 1.9, shut: 3.9, hit: 5.4 }; // the morning after a night: outside, a friend wakes and looks across, all goes dark, and then what happened
