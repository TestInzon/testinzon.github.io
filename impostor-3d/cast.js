/* Impostor's cast: the ten characters, seated, able to look, blink, frown, point
   and hold a card, dressed for the place the game is set in.
   Nothing here knows who the impostor is. */
import * as THREE from '../vendor/three-0.160.0.module.min.js';
import { CHARS, P, merge, S, RB, xf, extrude, rod, lathe, HEAD_C, SEATED, hibiscus, leaf, armGeo, TAU, HP, sstep, Q } from './kit.js';
export { CHARS };
const V = (...a) => new THREE.Vector3(...a);

/* ---------- tailoring: clothes cut to each body ---------- */
const FINN = [[0.001, -0.42], [0.26, -0.4], [0.36, -0.2], [0.43, 0.05], [0.5, 0.32], [0.58, 0.6], [0.63, 0.88]];
const BODY = { // body outline and stretch, as in kit.js
  finn: [FINN, 1, 1.02], wommy: [SEATED, 1.05, 1.08], lumi: [SEATED, 0.95, 1.02], koki: [SEATED, 1, 1.02], koda: [SEATED, 1, 1.05],
  paddy: [SEATED, 1.05, 1.08], kiki: [SEATED, 1, 1.02], roo: [SEATED, 0.95, 0.98], wally: [SEATED, 1, 1.04], maggie: [SEATED, 1, 1.02] };
function tailor(key) {
  const [prof, sx, sz] = BODY[key];
  const pts = new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(80);
  const R = y => { for (let i = 1; i < pts.length; i++) if (pts[i].y >= y) { const a = pts[i - 1], b = pts[i], t = (y - a.y) / (b.y - a.y || 1); return a.x + (b.x - a.x) * t; } return pts[pts.length - 1].x; };
  const at = (a, y, d = 0) => [(R(y) + d) * Math.cos(a) * sx, y, (R(y) + d) * Math.sin(a) * sz]; // a = 0 is the front, + is his right-hand z
  const T = {
    R, at, sx, sz,
    // cloth over the body from angle a0 to a1 (0 = front), between two heights
    cloth(L, col, y0, y1, a0, a1, d = 0.035, flare = 0) {
      const n = Math.max(6, Math.round(16 * Q)), p = [];
      for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; p.push(new THREE.Vector2(R(y) + d + flare * (1 - i / n), y)); }
      p.push(new THREE.Vector2(Math.max(0.01, R(y1) - 0.03), y1 + 0.012));
      // lathe angle f: x = r sin f, z = r cos f, so front (a = 0) is f = 90 degrees and a runs the other way
      const g = new THREE.LatheGeometry(p, Math.max(12, Math.round(44 * Q * (a1 - a0) / TAU)), HP - a1, a1 - a0);
      P(L, g, col, [0, 0, 0], [0, 0, 0], [sx, 1, sz]);
    },
    seam(L, col, a, y0, y1, r = 0.022, d = 0.045) { // a rounded edge running down the cloth
      const p = []; for (let i = 0; i <= 10; i++) p.push(V(...at(a, y0 + (y1 - y0) * i / 10, d)));
      P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), Math.round(16 * Q), r, 8), col);
      for (const y of [y0, y1]) P(L, S(r, 10, 8), col, at(a, y, d));
    },
    hoop(L, col, y, r = 0.04, d = 0.04, a0 = 0, a1 = TAU) { // belt, hem, collar
      const p = [], full = a1 - a0 > TAU - 0.01; for (let i = 0; i < (full ? 28 : 29); i++) p.push(V(...at(a0 + (a1 - a0) * i / 28, y, d)));
      P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, full), Math.round(44 * Q), r, 8, full), col);
      if (!full) for (const a of [a0, a1]) P(L, S(r, 10, 8), col, at(a, y, d));
    },
    dot(L, col, a, y, r = 0.035, d = 0.05) { P(L, S(r, 12, 8), col, at(a, y, d), [0, -a, 0], [0.5, 1, 1]); }
  };
  return T;
}
// an open coat: back and sides, edges, soft lapels, collar, buttons
function coat(L, T, o) {
  const { c, edge, gap = 0.62, y0 = -0.38, y1 = 0.7, btn } = o;
  T.cloth(L, c, y0, y1, gap, TAU - gap, 0.04, 0.03);
  for (const s of [1, -1]) {
    T.seam(L, edge, s * gap, y0 + 0.02, y1 - 0.02);
    if (btn) for (const y of [0.18, -0.02]) T.dot(L, btn, s * (gap + 0.13), y, 0.036, 0.06);
  }
  T.hoop(L, o.lapel || edge, y1 - 0.01, 0.065, 0.03, gap * 0.85, TAU - gap * 0.85);
}
function vest(L, T, o) { // front panels only (nothing over a shell or a back)
  const { c, edge, y0 = -0.36, y1 = 0.6, span = 1.35, gap = 0.1, btn } = o;
  for (const s of [1, -1]) { T.cloth(L, c, y0, y1, s > 0 ? gap : -span, s > 0 ? span : -gap, 0.035); T.seam(L, edge, s * gap, y0, y1, 0.014, 0.038); }
  if (btn) for (const y of [0.42, 0.24, 0.06]) T.dot(L, btn, 0, y, 0.034, 0.05);
}
function apron(L, T, c, edge, y1 = 0.5) {
  T.cloth(L, c, -0.38, y1, -0.72, 0.72, 0.035); T.hoop(L, edge, y1, 0.02, 0.045, -0.72, 0.72);
  for (const s of [1, -1]) T.seam(L, edge, s * 0.72, -0.36, y1, 0.018);
  T.cloth(L, edge, 0.0, 0.2, -0.36, 0.36, 0.048); // pocket
}
function bow(L, T, c, knot, y = 0.66, k = 1) {
  const p = T.at(0, y, 0.09);
  for (const s of [1, -1]) P(L, new THREE.ConeGeometry(0.1 * k, 0.2 * k, 16), c, [p[0], p[1], 0.1 * k * s], [HP * -s, 0, 0], [0.45, 1, 1]);
  P(L, S(0.045 * k, 12, 10), knot, [p[0] + 0.012, p[1], 0]);
}
function tie(L, T, c, y = 0.66) {
  P(L, S(0.055, 12, 10), c, T.at(0, y, 0.05), [0, 0, 0], [0.7, 0.9, 1]);
  const p = []; for (let i = 0; i <= 8; i++) p.push(V(...T.at(0, y - 0.06 - i * 0.045, 0.045)));
  for (let i = 0; i <= 8; i++) P(L, S(0.03 + i * 0.0045, 10, 8), c, [p[i].x, p[i].y, 0], [0, 0, 0], [0.45, 1, 1]);
}
function kerchief(L, T, c, y = 0.68) { // knotted scarf with a point at the front
  T.hoop(L, c, y, 0.07, 0.03);
  const q = new THREE.Shape(); q.moveTo(-0.17, 0.06); q.quadraticCurveTo(0, 0.02, 0.17, 0.06); q.quadraticCurveTo(0.09, -0.14, 0, -0.26); q.quadraticCurveTo(-0.09, -0.14, -0.17, 0.06); P(L, extrude(q, 0.02, 0.025), c, T.at(0, y - 0.05, 0.06), [0, HP, 0.16]); P(L, S(0.055, 12, 10), c, T.at(0, y - 0.01, 0.08));
}
function cape(L, T, c, edge, o = {}) { // over the shoulders, open at the front
  const g = o.gap || 0.5, y0 = o.y0 ?? 0.02;
  T.cloth(L, c, y0, 0.72, g, TAU - g, 0.075, 0.1);
  T.hoop(L, edge, 0.72, 0.055, 0.04);
  for (const s of [1, -1]) T.seam(L, edge, s * g, y0 + 0.02, 0.7, 0.024, 0.1);
}
/* hats: brim at height 0, crown above; placed on the head with xf */
function brimDisc(L, c, r, up = 0.04) { lathe(L, [[0.001, 0.02], [r * 0.55, 0.018], [r * 0.85, 0.008], [r, up], [r * 1.01, up - 0.022], [r * 0.85, -0.02], [r * 0.5, -0.012], [0.001, -0.012]], c); }
const HATS = {
  fedora(c, band, r = 0.46) { const L = []; brimDisc(L, c, r); lathe(L, [[r * 0.62, 0], [r * 0.61, 0.1], [r * 0.56, 0.22], [r * 0.46, 0.29], [r * 0.2, 0.25], [0.001, 0.24]], c, [0, 0, 0], [1.08, 1, 0.94]); lathe(L, [[r * 0.6, 0.015], [r * 0.645, 0.02], [r * 0.64, 0.085], [r * 0.6, 0.09]], band, [0, 0, 0], [1.08, 1, 0.94]); return L; },
  bowler(c, band, r = 0.34) { const L = []; lathe(L, [[r, 0], [r * 1.02, 0.08], [r * 0.95, 0.2], [r * 0.7, 0.31], [r * 0.35, 0.35], [0.001, 0.355]], c); P(L, new THREE.TorusGeometry(r * 1.12, 0.045, 10, 36), c, [0, 0.01, 0], [HP, 0, 0]); lathe(L, [[r * 0.98, 0.03], [r * 1.05, 0.035], [r * 1.05, 0.095], [r * 0.98, 0.1]], band); return L; },
  boater(c, band, r = 0.42) { const L = []; brimDisc(L, c, r, 0.012); lathe(L, [[r * 0.64, 0], [r * 0.64, 0.17], [r * 0.6, 0.185], [0.001, 0.185]], c); lathe(L, [[r * 0.62, 0.02], [r * 0.67, 0.022], [r * 0.67, 0.09], [r * 0.62, 0.092]], band); return L; },
  cap(c, peak, btn, r = 0.4) { const L = []; P(L, S(r, 30, 18), c, [0, 0.03, 0], [0, 0, 0.06], [1.05, 0.42, 1]); P(L, S(r * 0.62, 24, 12), peak, [r * 0.8, -0.03, 0], [0, 0, -0.28], [0.95, 0.13, 1.1]); P(L, S(0.045, 12, 8), btn, [0, 0.03 + r * 0.42, 0], [0, 0, 0], [1, 0.6, 1]); return L; },
  beret(c, r = 0.42) { const L = []; P(L, S(r, 30, 18), c, [0, 0.06, 0], [0, 0, 0], [1, 0.34, 1]); P(L, new THREE.TorusGeometry(r * 0.72, 0.035, 8, 30), c, [0, -0.03, 0], [HP, 0, 0]); rod(L, [0, 0.18, 0], [0.02, 0.27, 0], 0.022, c, 0.018, 8); return L; },
  baker(c, band, r = 0.17) { const L = []; lathe(L, [[r, 0], [r * 1.02, 0.15], [0.001, 0.16]], band); for (let i = 0; i < 6; i++) P(L, S(r * 0.62, 16, 12), c, [Math.cos(i / 6 * TAU) * r * 0.72, 0.23, Math.sin(i / 6 * TAU) * r * 0.72]); P(L, S(r * 0.85, 16, 12), c, [0, 0.27, 0]); return L; },
  sou(c, band, r = 0.4) { const L = []; lathe(L, [[r * 1.18, -0.06], [r * 1.12, -0.03], [r * 0.82, 0.03], [r * 0.76, 0.12], [r * 0.6, 0.24], [r * 0.3, 0.3], [0.001, 0.31]], c, [-0.02, 0, 0], [1.05, 1, 1]); lathe(L, [[r * 0.8, 0.035], [r * 0.84, 0.04], [r * 0.81, 0.09], [r * 0.76, 0.095]], band, [-0.02, 0, 0], [1.05, 1, 1]); return L; },
  mini(c, band, r = 0.15) { const L = []; brimDisc(L, c, r * 1.4, 0.02); lathe(L, [[r * 0.9, 0], [r * 0.86, 0.15], [r * 0.7, 0.18], [0.001, 0.16]], c); lathe(L, [[r * 0.88, 0.01], [r * 0.97, 0.015], [r * 0.95, 0.06], [r * 0.85, 0.065]], band); return L; }
};
const hat = (H, h, pos, rot = [0, 0, 0], k = 1) => xf(H, h, [pos[0], HEAD_C + pos[1], pos[2]], rot, [k, k, k]);
function feather(L, c, tip, pos, rot, len = 0.34) { const A = new THREE.Color(c), B = new THREE.Color(tip), t = new THREE.Color(); const F = []; P(F, S(1, 16, 10), v => t.copy(A).lerp(B, sstep(v.y, len * 0.2, len * 0.7)), [0, len / 2, 0], [0, 0, 0], [0.055, len / 2, 0.018]); xf(L, F, pos, rot); }
function wattle(L, pos, k = 1) { for (let i = 0; i < 6; i++) P(L, S(0.035 * k, 10, 8), i % 2 ? '#ffd23e' : '#f4b91f', [pos[0] + 0.03 * k * Math.cos(i), pos[1] + 0.05 * k * Math.sin(i * 1.05), pos[2] + 0.05 * k * Math.cos(i * 1.05)]); }

/* ---------- twenty outfits: the place, seen through each character ---------- */
const WEAR = {
  study: {
    finn: { sleeve: '#1f4e86', cuff: '#ffffff', on(B, H, T) { // harbour detective: navy coat, white wave edges
      coat(H, T, { c: '#1f4e86', edge: '#ffffff', lapel: '#173c69', btn: '#ffd76a', gap: 0.7, y1: 0.62 });
      tie(H, T, '#e8574a', 0.56);
      hat(H, HATS.fedora('#1f4e86', '#ffffff', 0.42), [0.2, 0.68, 0], [0, 0, -0.3]); } },
    wommy: { sleeve: '#4f6b3a', cuff: '#c9a45c', on(B, H, T) { // bush inspector: green tweed, cap kept clear of the leaf
      coat(B, T, { c: '#4f6b3a', edge: '#c9a45c', lapel: '#3d5530', btn: '#6b4226' });
      tie(B, T, '#c9a45c');
      hat(H, HATS.cap('#4f6b3a', '#3d5530', '#c9a45c', 0.27), [0.1, 0.56, 0], [0, 0, -0.12]); } },
    lumi: { sleeve: '#167a72', cuff: '#ff7aa2', on(B, H, T) { // reef investigator: waistcoat in front, shell free
      vest(B, T, { c: '#167a72', edge: '#0f5a54', btn: '#ffd76a' }); bow(B, T, '#ff7aa2', '#d81b60', 0.68, 1.15);
      hat(H, HATS.beret('#167a72', 0.34), [0.02, 0.54, 0.2], [0.42, 0, -0.05]); } },
    koki: { sleeve: '#35506e', cuff: '#fee23d', on(B, H, T) { // sharp-eyed investigator: gold spectacles, crest free
      coat(B, T, { c: '#35506e', edge: '#fee23d', lapel: '#263c54', btn: '#fee23d', y1: 0.62, gap: 0.8 });
      const p = [0.585, HEAD_C + 0.1, 0.29]; for (const k of [1, -1]) P(H, new THREE.TorusGeometry(0.215, 0.02, 8, 34), '#d9a514', [p[0], p[1], p[2] * k], [0, HP + 0.1 * k, 0]);
      rod(H, [0.61, HEAD_C + 0.14, 0.08], [0.61, HEAD_C + 0.14, -0.08], 0.018, '#d9a514'); for (const k of [1, -1]) rod(H, [0.555, HEAD_C + 0.13, 0.5 * k], [0.05, HEAD_C + 0.12, 0.585 * k], 0.016, '#d9a514'); } },
    koda: { sleeve: '#3a3f4b', cuff: '#a9cf8f', on(B, H, T) { // gentleman sleuth: charcoal suit, gum-leaf tie, bowler between the ears
      coat(B, T, { c: '#3a3f4b', edge: '#59606e', lapel: '#2b2f39', btn: '#a9cf8f' }); tie(B, T, '#7fae62');
      hat(H, HATS.bowler('#3a3f4b', '#7fae62', 0.27), [0.02, 0.5, 0], [0, 0, -0.1]); } },
    paddy: { sleeve: '#c89f63', cuff: '#8a6434', on(B, H, T) { // the classic trench coat, for a rainy river
      coat(B, T, { c: '#c89f63', edge: '#a87f45', lapel: '#b38a4f', btn: '#5a3a22', gap: 0.55 }); T.hoop(B, '#8a6434', 0.0, 0.04, 0.075); tie(B, T, '#3b7fa6');
      hat(H, HATS.fedora('#c89f63', '#3b7fa6', 0.46), [0.06, 0.48, 0], [0, 0, -0.14]); } },
    kiki: { sleeve: '#6d3a1f', cuff: '#4a90e2', on(B, H, T) { // chestnut coat, blue feather in the band
      coat(B, T, { c: '#6d3a1f', edge: '#4a90e2', lapel: '#54290f', btn: '#ffd76a' }); bow(B, T, '#4a90e2', '#2d6cb5', 0.67);
      const h = HATS.fedora('#6d3a1f', '#4a90e2', 0.42); feather(h, '#4a90e2', '#9cc8ff', [-0.08, 0.05, 0.25], [0.25, 0, 0.4]); hat(H, h, [0.06, 0.56, 0], [0, 0, -0.12]); } },
    roo: { sleeve: '#f1e6d2', cuff: '#b5482a', on(B, H, T) { // outback reporter: rust waistcoat, eyeshade under the ears, pencil
      vest(B, T, { c: '#b5482a', edge: '#8c3219', btn: '#ffd76a' }); bow(B, T, '#2f5d3a', '#1f4229', 0.68);
      const y = HEAD_C + 0.36; const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p.push(V(0.04 + 0.44 * Math.cos(a), y + 0.02 - 0.03 * Math.cos(a), 0.395 * Math.sin(a))); }
      P(H, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 40, 0.035, 8, true), '#2f5d3a');
      P(H, S(1, 26, 12), '#3f8a50', [0.46, y + 0.03, 0], [0, 0, 0.1], [0.27, 0.03, 0.36]); } },
    wally: { sleeve: '#f4e3bd', cuff: '#e2a33b', on(B, H, T) { // the keen apprentice: wattle-gold waistcoat, small hat between the ears
      vest(B, T, { c: '#e2a33b', edge: '#b97a1c', btn: '#7a3218' }); bow(B, T, '#8b2e1e', '#641c10', 0.68);
      const h = HATS.mini('#8b4a26', '#ffd23e', 0.14); hat(H, h, [0.06, 0.555, 0], [0, 0, -0.14]); } },
    maggie: { sleeve: '#f3f1ea', cuff: '#1f2226', on(B, H, T) { // black and white, like her feathers, one gold pin
      coat(B, T, { c: '#f3f1ea', edge: '#1f2226', lapel: '#2f353d', btn: '#e9b83b', gap: 0.6 }); tie(B, T, '#e9b83b');
      hat(H, HATS.fedora('#f3f1ea', '#2f353d', 0.44), [0.05, 0.53, 0], [0.1, 0, -0.12]); } }
  },
  village: {
    finn: { sleeve: '#f2b632', cuff: '#d18f16', on(B, H, T) { // the fisherman: yellow oilskin and sou'wester
      coat(H, T, { c: '#f2b632', edge: '#d18f16', lapel: '#d9a022', btn: '#1874b4', gap: 0.55, y1: 0.62 });
      hat(H, HATS.sou('#f2b632', '#1874b4', 0.36), [0.2, 0.67, 0], [0, 0, -0.3]); } },
    wommy: { sleeve: '#b43c2e', cuff: '#7d2419', on(B, H, T) { // the woodcutter: red check shirt, leather apron
      T.cloth(B, '#b43c2e', -0.38, 0.7, -Math.PI, Math.PI, 0.03); for (const y of [0.52, 0.3, 0.08, -0.14]) T.hoop(B, '#7d2419', y, 0.013, 0.033); for (let i = 0; i < 10; i++) T.seam(B, '#7d2419', i / 10 * TAU + 0.3, -0.36, 0.68, 0.011, 0.031);
      apron(B, T, '#8a5a34', '#5f3b1f', 0.4); T.hoop(B, '#5f3b1f', 0.0, 0.03, 0.055); kerchief(B, T, '#6fae45'); } },
    lumi: { sleeve: '#fff3df', cuff: '#ff7aa2', on(B, H, T) { // the flower seller: white blouse, coral shawl, flower crown
      T.cloth(B, '#fff3df', -0.38, 0.66, -1.35, 1.35, 0.03); apron(B, T, '#ff9db5', '#e8658a', 0.34); bow(B, T, '#e8658a', '#d81b60', 0.67, 1.1);
      for (let i = 0; i < 9; i++) { const a = -1.15 + i * 0.29 + 0.35; const v = [0.02 + 0.4 * Math.cos(a) * 0.98, HEAD_C + 0.45, 0.4 * Math.sin(a)]; if (v[2] < -0.22) continue; P(H, S(0.065, 12, 8), i % 2 ? '#ffd76a' : '#ffffff', v, [0, 0, 0], [1, 0.8, 1]); P(H, S(0.026, 8, 6), '#f2a93b', [v[0] + 0.045 * Math.cos(a), v[1] + 0.035, v[2] + 0.045 * Math.sin(a)]); } } },
    koki: { sleeve: '#1f5f94', cuff: '#fee23d', on(B, H, T) { // the town crier: long blue coat, gold bell
      coat(B, T, { c: '#1f5f94', edge: '#fee23d', lapel: '#174a75', btn: '#fee23d', y1: 0.62, gap: 0.62 });
      const p = T.at(0, 0.16, 0.08); const b = []; lathe(b, [[0.001, 0.1], [0.05, 0.09], [0.075, 0.0], [0.115, -0.08], [0.1, -0.085], [0.001, -0.06]], '#f0b92c'); P(b, S(0.03, 10, 8), '#8a6010', [0, -0.09, 0]); xf(B, b, p);
      for (const s of [1, -1]) rod(B, T.at(0, 0.27, 0.06), T.at(0.5 * s, 0.55, 0.06), 0.014, '#8a6010'); } },
    koda: { sleeve: '#6f8f5f', cuff: '#4d6e4b', on(B, H, T) { // the herbalist: sage cloak pinned with gum leaves
      cape(B, T, '#6f8f5f', '#4d6e4b', { y0: -0.3, gap: 0.55 }); T.hoop(B, '#a9824e', -0.02, 0.028, 0.03, -0.5, 0.5);
      const p = T.at(0, 0.66, 0.1); for (const s of [1, 0, -1]) leaf(B, [p[0] + 0.02, p[1] - 0.05 - (s ? 0 : 0.03), 0.07 * s], [HP + 0.2 * 0, 0, 0], 0.1, '#a9cf8f', '#5f8a4c'); P(B, S(0.035, 10, 8), '#e4c15a', [p[0] + 0.05, p[1], 0]); } },
    paddy: { sleeve: '#f1e6d2', cuff: '#3b7fa6', on(B, H, T) { // the ferryman: river-blue waistcoat, straw boater
      vest(B, T, { c: '#3b7fa6', edge: '#275c7a', btn: '#f2c230', span: 1.9 }); kerchief(B, T, '#c0392b');
      hat(H, HATS.boater('#e8cd8a', '#c0392b', 0.44), [0.03, 0.51, 0], [0, 0, -0.1]); } },
    kiki: { sleeve: '#2d5f9e', cuff: '#f1d9a0', on(B, H, T) { // the night post: blue jacket, peaked cap, letter satchel
      coat(B, T, { c: '#2d5f9e', edge: '#f1d9a0', lapel: '#224a7d', btn: '#ffd76a' });
      const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = -0.95 + t * 1.75; p.push(V(...T.at(a, 0.62 - t * 0.6, 0.085))); } P(B, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 24, 0.026, 8), '#7a4a26');
      const q = T.at(0.95, -0.06, 0.13); P(B, RB(0.12, 0.24, 0.3, 0.04), '#8f5a30', q, [0, -0.95, 0]); P(B, RB(0.13, 0.1, 0.31, 0.04), '#7a4a26', [q[0], q[1] + 0.07, q[2]], [0, -0.95, 0]);
      hat(H, HATS.cap('#2d5f9e', '#1d2733', '#ffd76a', 0.36), [0.05, 0.6, 0], [0, 0, -0.12]); } },
    roo: { sleeve: '#d9b98a', cuff: '#a8652f', on(B, H, T) { // the blacksmith: heavy apron, rust neckerchief
      T.cloth(B, '#d9b98a', -0.38, 0.68, -Math.PI, Math.PI, 0.028); apron(B, T, '#5b4030', '#3c2a1f', 0.46); for (const s of [1, -1]) T.seam(B, '#3c2a1f', s * 0.5, 0.46, 0.66, 0.022); T.hoop(B, '#3c2a1f', 0.0, 0.026, 0.05); kerchief(B, T, '#c8552b', 0.69); } },
    wally: { sleeve: '#fff6e4', cuff: '#ffd23e', on(B, H, T) { // the baker: tall white hat between the ears, wattle at the neck
      T.cloth(B, '#fff6e4', -0.38, 0.68, -Math.PI, Math.PI, 0.028); apron(B, T, '#ffe08a', '#e2a33b', 0.44); kerchief(B, T, '#e2a33b', 0.68);
      hat(H, HATS.baker('#fffaf0', '#f1e3c6', 0.15), [0.05, 0.54, 0], [0, 0, -0.1]); } },
    maggie: { sleeve: '#4a2f63', cuff: '#e9b83b', on(B, H, T) { // the singer of the chapel choir: plum robe, white collar
      coat(B, T, { c: '#4a2f63', edge: '#e9b83b', lapel: '#5d3d7a', gap: 0.5 }); T.hoop(B, '#fbfaf4', 0.68, 0.085, 0.03); for (let i = 0; i < 12; i++) T.dot(B, '#fbfaf4', i / 12 * TAU + 0.26, 0.6, 0.075, 0.075);
      P(B, S(0.05, 12, 10), '#e9b83b', T.at(0, 0.62, 0.15), [0, 0, 0], [0.6, 1, 1]); } }
  }
};
export const PLACES_WORN = Object.keys(WEAR);

/* tails for sitting on a stool, low at the back */
const TAILS = {
  finn(L) { rod(L, [-0.28, -0.22, 0], [-0.78, 0.0, 0], 0.17, '#7ED9FD', 0.08, 16); for (const s of [1, -1]) P(L, S(1, 20, 10), '#86A6F2', [-0.92, 0.09, 0.2 * s], [0.25 * s, 0.75 * s, 0.35], [0.13, 0.045, 0.27]); },
  paddy(L) { P(L, S(0.42, 24, 14), '#5e4636', [-0.78, -0.2, 0], [0, 0, -0.18], [1.15, 0.17, 0.72]); },
  roo(L) { const p = [[-0.3, -0.2, 0], [-0.7, -0.3, 0.04], [-1.05, -0.22, 0.12], [-1.3, 0.02, 0.2]]; for (let i = 0; i < 3; i++) { rod(L, p[i], p[i + 1], 0.17 - i * 0.045, '#8B4513', 0.125 - i * 0.045, 16); P(L, S(0.127 - i * 0.045, 14, 10), '#8B4513', p[i + 1]); } },
  wally(L) { rod(L, [-0.3, -0.18, 0], [-0.82, -0.12, 0.08], 0.14, '#8B5A2B', 0.07, 14); P(L, S(0.072, 12, 8), '#8B5A2B', [-0.82, -0.12, 0.08]); },
  maggie(L) { for (const s of [0, 1, -1]) P(L, S(1, 24, 12), s ? '#2a2f36' : '#1F2226', [-0.82, -0.24, 0.09 * s], [0, 0.2 * s, 0.22], [0.52, 0.045, 0.13]); },
  koki(L) { for (const s of [0, 1, -1]) P(L, S(1, 20, 10), s ? '#F8EDE2' : '#FEE23D', [-0.62, -0.26, 0.09 * s], [0, 0.25 * s, 0.25], [0.3, 0.045, 0.12]); },
  kiki(L) { for (const s of [0, 1, -1]) P(L, S(1, 20, 10), s ? '#A0522D' : '#8a4726', [-0.62, -0.26, 0.09 * s], [0, 0.25 * s, 0.25], [0.3, 0.045, 0.12]); }
};
/* ---------- an actor ---------- */
export function makeActor(i, place, kit) { // kit: { mat, ink, card }
  const ch = CHARS[i], T = tailor(ch.key), fit = WEAR[place] && WEAR[place][ch.key];
  const B0 = ch.figure(), rig = B0.rig; let B = B0, H = B0.H || [];
  if (rig.whole) { H = B0; B = []; }
  TAILS[ch.key] && TAILS[ch.key](rig.whole ? H : B);
  if (fit) fit.on(B, H, T);
  const root = new THREE.Group(), body = new THREE.Group(), neck = new THREE.Group();
  root.add(body); const ny = rig.whole ? 0 : 0.74; neck.position.y = ny; body.add(neck);
  const solid = (list, parent, y = 0) => { if (!list.length) return null; const g = merge(list); g.translate(0, -y, 0); const m = new THREE.Mesh(g, kit.mat); m.castShadow = m.receiveShadow = true; parent.add(m); if (kit.ink) { const o = new THREE.Mesh(g, kit.ink); parent.add(o); } return m; };
  solid(B, body); solid(H, neck, ny);
  // eyes
  const faceG = new THREE.Group(); faceG.position.set(rig.pos[0], rig.pos[1] - ny, rig.pos[2]); faceG.scale.set(...rig.scl); neck.add(faceG);
  const e = rig.e, s = e.s, eyes = [], lidC = new THREE.Color(ch.key === 'maggie' ? '#3a4048' : rig.fur).multiplyScalar(ch.key === 'maggie' ? 1 : 0.9);
  for (const k of [1, -1]) {
    // the iris is a cap lying on the eyeball, so it can slide to the edge and stay round
    const L = [], capAt = (r, th, col, ay, az) => { const cg = new THREE.SphereGeometry(r, 26, 10, 0, TAU, 0, th); cg.rotateZ(-HP); cg.rotateZ(ay); cg.rotateY(az); P(L, cg, col); };
    capAt(0.213 * s, 0.7, e.iris, 0, 0); capAt(0.2165 * s, 0.24, '#ffffff', 0.32, 0.16); capAt(0.2165 * s, 0.11, '#ffffff', -0.38, -0.2);
    const eyeG = new THREE.Group(), iris = new THREE.Mesh(merge(L), kit.mat); eyeG.position.set(e.x, e.y, e.z * k); eyeG.scale.set(0.585, 1.16, 0.965); eyeG.add(iris); faceG.add(eyeG);
    const lidG = new THREE.Group(); lidG.position.set(e.x, e.y, e.z * k); lidG.scale.set(0.74, 1.2, 1.0); faceG.add(lidG);
    const lg = new THREE.SphereGeometry(0.212 * s, 22, 10, 0, TAU, 0, HP).toNonIndexed(); const lc = new Float32Array(lg.attributes.position.count * 3); for (let j = 0; j < lc.length; j += 3) { lc[j] = lidC.r; lc[j + 1] = lidC.g; lc[j + 2] = lidC.b; } lg.setAttribute('color', new THREE.BufferAttribute(lc, 3)); lg.deleteAttribute('uv');
    const lid = new THREE.Mesh(lg, kit.mat2 || kit.mat); lidG.add(lid);
    let brow = null; if (e.brow) { const br = new THREE.TorusGeometry(0.1 * s, 0.021, 8, 16, Math.PI * 0.72); br.rotateZ(Math.PI * 0.14); br.translate(0, -0.1 * s, 0); br.rotateY(HP); const bl = []; P(bl, br, e.brow); brow = new THREE.Mesh(merge(bl), kit.mat); brow.rotation.order = 'YXZ'; faceG.add(brow); }
    eyes.push({ k, iris, lid, brow, c: [e.x, e.y, e.z * k] });
  }
  let mouth = null; if (rig.mouth) { const L = [], m = rig.mouth; P(L, S(0.075, 18, 12), '#5a1f2b', [0, 0, 0], [0, 0, 0], [0.4, 1, 1.15]); P(L, S(0.05, 14, 10), '#ff8a9a', [0.012, -0.028, 0], [0, 0, 0], [0.45, 0.6, 1.1]); mouth = new THREE.Mesh(merge(L), kit.mat); mouth.position.set(m.x - 0.005, m.y - m.r * 0.95, 0); faceG.add(mouth); }
  // arms with sleeves
  const arms = []; const sh = ch.shoulder || [0.1, 0.44, 0.5];
  for (const k of [1, -1]) {
    const g = new THREE.Group(); g.position.set(sh[0], sh[1], (sh[2] + 0.02) * k); (rig.whole ? neck : body).add(g); g.rotation.order = 'YZX';
    const mk = geo => { const m = new THREE.Mesh(geo, kit.mat); m.castShadow = true; g.add(m); if (kit.ink) g.add(new THREE.Mesh(geo, kit.ink)); };
    const big = 1.12, ag = armGeo(...ch.arm); ag.scale(big, big, big); mk(ag);
    if (fit) { const L = []; const wing = ch.arm[0] !== 'paw'; P(L, S(0.2, 20, 14), fit.sleeve, [0.14, 0, 0], [0, 0, 0], [1.32, wing ? 0.66 : 0.72, wing ? 1.24 : 0.72]); P(L, new THREE.TorusGeometry(wing ? 0.2 : 0.125, 0.036, 10, 24), fit.cuff, [0.3, 0, 0], [0, HP, 0], [1, wing ? 0.56 : 1, 1]); mk(merge(L)); }
    arms.push({ k, g });
  }
  // the card (its back is to the table) and the clue slip
  const hand = new THREE.Group(); (rig.whole ? neck : body).add(hand); const card = kit.card ? kit.card() : null; if (card) hand.add(card);
  const A = { i, ch, root, body, neck, eyes, arms, mouth, hand, card, ny, headY: 1.12 };
  A.pose = p => {
    // p: yaw, pitch, tilt (head) · gx, gy (eyes) · lid 0 open..1 shut · brow -1 cross..1 raised · arch one brow · lean, bob · mouth · armR/armL [yaw, pitch] · card {..}
    neck.rotation.set(p.tilt || 0, p.yaw || 0, p.pitch || 0, 'YZX'); body.rotation.z = -(p.lean || 0); body.position.y = p.bob || 0; body.rotation.y = p.turn || 0;
    for (const E of eyes) {
      const gx = p.gx || 0, gy = p.gy || 0, lid = p.lid || 0, shut = lid > 0.86;
      E.iris.visible = !shut; E.iris.rotation.set(0, gx * 0.38 - 0.24 * E.k, gy * 0.36 - 0.05, 'YZX');
      E.lid.visible = lid > 0.02; E.lid.rotation.z = 1.35 - lid * 2.9;
      if (E.brow) { const b = p.brow || 0, one = E.k > 0 ? (p.arch || 0) : -(p.arch || 0) * 0.5; const y = E.c[1] + 0.35 * s + (b > 0 ? b * 0.05 : b * 0.045) + one * 0.05, z = E.c[2] * 1.04; E.brow.position.set(Math.sqrt(Math.max(0.02, 0.372 - y * y - z * z)) + 0.012, y, z); E.brow.rotation.y = -Math.atan2(z, 0.62) * 0.8; E.brow.rotation.x = E.k * (b < 0 ? -b * 0.5 : -b * 0.12) ; }
    }
    if (mouth) { const m = p.mouth || 0; mouth.visible = m > 0.05; mouth.scale.set(1, Math.max(0.1, m), 0.8 + m * 0.3); }
    for (const a of arms) { const q = a.k > 0 ? p.armA : p.armB; const [y, z, x = 0] = q || [0.35, -0.55]; a.g.rotation.set(x * a.k, y * a.k, z); }
  };
  A.pose({}); return A;
}
