/* Impostor's wardrobe: every character dressed for every place, in clothes that suit both.
   Cloth is the character's own surface pushed outwards, so it fits and bends with them; what the cloth looks
   like (lapels, buttons, checks, pockets) is painted on it. Hats, ties and scarves are small solid pieces.
   The same clothes for everybody in the room to see: nothing here knows who the impostor is. */
import { THREE, P, merge, S, RB, rod, TAU, HP, canvasTex, rnd, clamp } from './stage.js';
import { lathe, xf, leaf, extrude } from './kit.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- measuring a body ---------- */
const HEM = 0.02, TORSO = /^(root|hips|chest|neck|belly)$/, ARM = /^(arm|fore)/;
function measure(C) {
  if (C.entry.fit) return C.entry.fit; // once a character
  const g = C.mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, names = C.skeleton.bones.map(b => b.name), B = C.bones, w = n => B[n].getWorldPosition(V(0, 0, 0));
  const top = w('neck').y + 0.02, low = 0.2, arms = {}; for (const s of ['L', 'R']) { const a = w('arm' + s), h = w('hand' + s); arms[s] = { a, d: h.clone().sub(a).normalize(), l: 0 }; }
  const part = new Uint8Array(p.count); let lo = 9, legs = 0;
  for (let i = 0; i < p.count; i++) { const n = names[si.getX(i)], x = p.getX(i) * 2.2, y = p.getY(i) * 2.2, z = p.getZ(i) * 2.2; if (TORSO.test(n)) { part[i] = 1; lo = Math.min(lo, y); } else if (/^(leg|foot)/.test(n)) { part[i] = 4; legs = Math.max(legs, y); } else if (ARM.test(n) || /^(hand|fan)/.test(n)) { const s = n.endsWith('R') ? 'R' : 'L', A = arms[s]; part[i] = s === 'L' ? 2 : 3; A.l = Math.max(A.l, (x - A.a.x) * A.d.x + (y - A.a.y) * A.d.y + (z - A.a.z) * A.d.z); } }
  /* clothes end above the legs in a straight hem, never between them (the owner: nothing anybody wears may look like swimwear) */
  const y0 = Math.max(lo, low, B.legL ? Math.min(Math.max(w('legL').y, legs) + HEM, top - 0.5) : lo + HEM * 2), fit = { part, y0, y1: top, arms };
  // how far the surface is from the middle, by height and direction (0 = front, positive = the character's own left)
  const NY = 22, NA = 24, R = new Float32Array(NY * NA); for (let i = 0; i < p.count; i++) if (part[i] === 1) { const x = p.getX(i) * 2.2, y = p.getY(i) * 2.2, z = p.getZ(i) * 2.2, r = Math.round((y - y0) / (top - y0) * (NY - 1)), a = ((Math.round(Math.atan2(x, z) / TAU * NA) % NA) + NA) % NA; if (r >= 0 && r < NY) R[r * NA + a] = Math.max(R[r * NA + a], Math.hypot(x, z)); }
  for (let k = 0; k < 3; k++) for (let r = 0; r < NY; r++) for (let a = 0; a < NA; a++) if (!R[r * NA + a]) R[r * NA + a] = Math.max(R[r * NA + (a + 1) % NA], R[r * NA + (a + NA - 1) % NA], r ? R[(r - 1) * NA + a] : 0, r < NY - 1 ? R[(r + 1) * NA + a] : 0);
  fit.at = (v, deg, out = 0) => { const r = clamp(Math.round(v * (NY - 1)), 0, NY - 1), q = ((deg / 360 * NA) % NA + NA) % NA, a = Math.floor(q), f = q - a, d = R[r * NA + a] * (1 - f) + R[r * NA + (a + 1) % NA] * f + out, t = deg / 360 * TAU; return V(Math.sin(t) * d, y0 + v * (top - y0), Math.cos(t) * d); };
  return C.entry.fit = fit;
}
/* cloth: the body pushed outwards, with its own map: the trunk unrolled (the front in the middle), the sleeves in a strip below */
const TRUNK = 0.86; // the part of the picture's height that is the trunk
/* cloth ends in a clean line, not where the triangles happen to end: they go on a little further, and the picture stops there */
const neckline = (fit, cut) => Math.min(fit.y1 - (cut || 0) + 0.04, fit.y1 - 0.012), SLEEVE = 0.82;
function cloth(C, fit, o) {
  const g = C.mesh.geometry, p = g.attributes.position, n = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index.array, { part, y0, y1, arms } = fit;
  const pos = [], nor = [], uv = [], ji = [], jw = [], idx = [], far = [], map = new Map(), sl = o.sleeve || 0, off = o.off || 0.03;
  const U = i => Math.atan2(p.getX(i), p.getZ(i)) / TAU + 0.5, along = (i, A) => ((p.getX(i) * 2.2 - A.a.x) * A.d.x + (p.getY(i) * 2.2 - A.a.y) * A.d.y + (p.getZ(i) * 2.2 - A.a.z) * A.d.z) / A.l;
  const put = (i, kind, wrap) => {
    const key = i * 8 + kind * 2 + wrap; let k = map.get(key); if (k !== undefined) return k; k = pos.length / 3; map.set(key, k);
    const a = n.getX(i), b = n.getY(i), c = n.getZ(i), l = Math.hypot(a, b, c) || 1, y = p.getY(i) * 2.2, d = (off + (kind ? 0 : (o.flare || 0) * clamp(1 - (y - y0) / 0.35, 0, 1))) / 2.2 / l;
    if (!kind && y <= y0 + 0.012) { const h = fit.at(0, (p.getX(i) || p.getZ(i) ? Math.atan2(p.getX(i), p.getZ(i)) : 0) / TAU * 360, off + 0.004 + (o.flare || 0)); pos.push(h.x / 2.2, y0 / 2.2, h.z / 2.2); far.push(d * l); } // the hem: one level line round the body, as wide as the cloth above it
    else { pos.push(p.getX(i) + a * d, kind ? p.getY(i) + b * d : Math.max(p.getY(i) + b * d, y0 / 2.2), p.getZ(i) + c * d); far.push(d * l); } nor.push(a / l, b / l, c / l); ji.push(si.getX(i), si.getY(i), si.getZ(i), si.getW(i)); jw.push(sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i));
    if (kind) uv.push(clamp(along(i, arms[kind === 1 ? 'L' : 'R']) / (sl || 1), 0, 1.2) * 0.8 + 0.02, (1 - TRUNK) * (0.2 + 0.6 * (0.5 + 0.5 * n.getY(i) / l))); else uv.push(U(i) + wrap, 1 - TRUNK + TRUNK * clamp((y - y0) / (y1 - y0), 0.02, 0.998));
    return k;
  };
  for (let t = 0; t < ix.length; t += 3) {
    const T = [ix[t], ix[t + 1], ix[t + 2]], q = T.map(i => part[i]), arm = q.filter(x => x === 2 || x === 3).length, body = q.filter(x => x === 1).length, leg = q.filter(x => x === 4).length; if (arm + body + (body ? leg : 0) < 3) continue; // where the body goes over into a leg the hem goes on
    if (arm >= 2) { const kind = q.includes(2) ? 1 : 2, A = arms[kind === 1 ? 'L' : 'R']; if (!sl || Math.min(...T.map(i => along(i, A))) > sl) continue; idx.push(...T.map(i => put(i, kind, 0))); continue; }
    if (Math.min(...T.map(i => p.getY(i) * 2.2)) > neckline(fit, o.cut) + 0.02 || Math.max(...T.map(i => p.getY(i) * 2.2)) < y0 || Math.min(...T.map(i => p.getY(i) * 2.2)) > y1) continue;
    const u = T.map(U), span = Math.max(...u) - Math.min(...u) > 0.5; idx.push(...T.map((i, k) => put(i, 0, span && u[k] < 0.5 ? 1 : 0)));
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ji, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(jw, 4)); G.setIndex(idx); G.boundingSphere = g.boundingSphere.clone(); G.userData.off = far; // how far each point stands off the skin, for tuck()
  return G;
}

/* ---------- painting cloth ----------
   Heights go from 0 (the hem) to 1 (the neck), directions in degrees from the front. */
export const dark = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
function painter(c, W, H) {
  const h = H * TRUNK, X = d => W / 2 + d / 360 * W, Y = v => h - v * h, u = W / 1024;
  const T = {
    c, X, Y, u,
    line(pts, col, w) { c.strokeStyle = col; c.lineWidth = w * u; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach(([d, v], i) => i ? c.lineTo(X(d), Y(v)) : c.moveTo(X(d), Y(v))); c.stroke(); },
    shape(pts, col) { c.fillStyle = col; c.beginPath(); pts.forEach(([d, v], i) => i ? c.lineTo(X(d), Y(v)) : c.moveTo(X(d), Y(v))); c.closePath(); c.fill(); },
    all(col, v0 = 0, v1 = 1) { c.fillStyle = col; c.fillRect(0, Y(v1), W, Y(v0) - Y(v1)); },
    // an open front: the two edges, from the neck (top) to the hem, as degrees from the middle
    open(g1, g0, col) { for (const s of [1, -1]) { c.fillStyle = col; } const L = [], N = 12; for (let i = 0; i <= N; i++) L.push([g0 + (g1 - g0) * Math.pow(i / N, 1.6), i / N]); c.save(); c.globalCompositeOperation = 'destination-out'; T.shape([...L, ...L.map(([d, v]) => [-d, v]).reverse()], '#000'); c.restore(); T.edge = L; for (const s of [1, -1]) T.line(L.map(([d, v]) => [d * s + s * 1.6, v]), col, 9); },
    button(d, v, col, r = 13) { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(X(d) + 2 * u, Y(v) + 3 * u, r * u, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(X(d), Y(v), r * u, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(X(d) - r * 0.3 * u, Y(v) - r * 0.3 * u, r * 0.3 * u, 0, TAU); c.fill(); },
    lapel(col, edge, v = 0.62, w = 24) { for (const s of [1, -1]) { const e = T.edge, at = q => e.reduce((a, b) => Math.abs(b[1] - q) < Math.abs(a[1] - q) ? b : a)[0], a = at(1), b = at(v); const q = [[s * a, 1.02], [s * (a + w * 0.9), 1.02], [s * (a + w), 0.86], [s * (a + w * 0.62), 0.85], [s * (b + w * 0.55), 0.76], [s * b, v]]; T.shape(q, col); T.line([...q.slice(1)], edge, 4); } },
    pocket(d, v, w, hh, col, line) { c.fillStyle = col; c.beginPath(); c.roundRect(X(d - w / 2), Y(v), w / 360 * W, hh * h, 10 * u); c.fill(); c.strokeStyle = line; c.lineWidth = 4 * u; c.stroke(); T.line([[d - w / 2, v - 0.045], [d + w / 2, v - 0.045]], line, 3); },
    hem(col, v = 0, k = 0.05) { T.all(col, v, v + k); T.line([[-181, v + k], [181, v + k]], dark(col, 0.75), 3); },
    belt(col, buckle, v = 0.36, k = 0.075) { T.all(col, v, v + k); T.line([[-181, v], [181, v]], dark(col, 0.7), 3); T.line([[-181, v + k], [181, v + k]], dark(col, 0.7), 3); if (buckle) { c.strokeStyle = buckle; c.lineWidth = 8 * u; c.strokeRect(X(-6), Y(v + k * 1.25), X(6) - X(-6), k * 1.5 * h); } },
    check(col, step = 24, a = 0.5) { c.globalAlpha = a; for (let d = -180; d < 180; d += step) { c.fillStyle = col; c.fillRect(X(d), 0, W * step / 720, h); } for (let v = 0; v < 1; v += 0.18) c.fillRect(0, Y(v + 0.09), W, 0.09 * h); c.globalAlpha = 1; },
    stripes(col, step = 12, w = 3, a = 0.8) { c.globalAlpha = a; for (let d = -180; d < 180; d += step) T.line([[d, -0.05], [d, 1.05]], col, w); c.globalAlpha = 1; },
    apron(col, edge, v = 0.72, half = 50) { const q = [[-half, -0.02], [-half, v * 0.72], [-half * 0.62, v], [half * 0.62, v], [half, v * 0.72], [half, -0.02]]; T.shape(q, col); T.line(q, edge, 7); for (const s of [1, -1]) { T.line([[s * half * 0.58, v], [s * 34, 1.02]], edge, 12); T.line([[s * half, v * 0.66], [s * 180, v * 0.66]], edge, 9); } T.pocket(0, v * 0.55, 46, v * 0.32, dark(col, 0.92), edge); },
    // cloth is never flat: soft folds, a little weave, a shadow under the chin and at the hem
    weave(seed) { c.save(); c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 26; i++) { const d = rnd(seed + i) * 360 - 180, w = 5 + rnd(seed + i + 40) * 12, q = c.createLinearGradient(X(d - w), 0, X(d + w), 0), k = rnd(seed + i + 80) > 0.5 ? '255,255,255' : '0,0,20'; q.addColorStop(0, `rgba(${k},0)`); q.addColorStop(0.5, `rgba(${k},.075)`); q.addColorStop(1, `rgba(${k},0)`); c.fillStyle = q; c.fillRect(X(d - w), 0, X(d + w) - X(d - w), h); } const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(10,0,30,.30)'); g.addColorStop(0.16, 'rgba(10,0,30,0)'); g.addColorStop(0.85, 'rgba(10,0,30,0)'); g.addColorStop(1, 'rgba(10,0,30,.22)'); c.fillStyle = g; c.fillRect(0, 0, W, h); c.fillStyle = 'rgba(0,0,20,.018)'; for (let y = 0; y < H; y += 4 * u + 1) c.fillRect(0, y, W, 1); c.restore(); },
    sleeve(col, cuff, k = 0.16, root) { const y = h + 3; c.fillStyle = col; c.fillRect(0, y, W * 0.82, H - y); if (root) { c.fillStyle = root; c.fillRect(0, y, W * 0.3, H - y); c.fillStyle = dark(root, 0.75); c.fillRect(W * 0.3, y, 7 * u, H - y); } c.fillStyle = cuff; c.fillRect(W * (0.82 - k), y, W * k, H - y); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(W * (0.82 - k) - 3 * u, y, 4 * u, H - y); }
  };
  return T;
}

/* ---------- small solid pieces, built looking along x ---------- */
function brim(L, c, r, up = 0.04) { lathe(L, [[0.001, 0.02], [r * 0.55, 0.018], [r * 0.85, 0.008], [r, up], [r * 1.01, up - 0.022], [r * 0.85, -0.02], [r * 0.5, -0.012], [0.001, -0.012]], c); }
export const HATS = {
  fedora(c, band, r = 0.46) { const L = []; brim(L, c, r); lathe(L, [[r * 0.62, 0], [r * 0.61, 0.1], [r * 0.56, 0.22], [r * 0.46, 0.29], [r * 0.2, 0.25], [0.001, 0.24]], c, [0, 0, 0], [1.08, 1, 0.94]); lathe(L, [[r * 0.6, 0.015], [r * 0.645, 0.02], [r * 0.64, 0.085], [r * 0.6, 0.09]], band, [0, 0, 0], [1.08, 1, 0.94]); return L; },
  bowler(c, band, r = 0.34) { const L = []; lathe(L, [[r, 0], [r * 1.02, 0.08], [r * 0.95, 0.2], [r * 0.7, 0.31], [r * 0.35, 0.35], [0.001, 0.355]], c); P(L, new THREE.TorusGeometry(r * 1.12, 0.045, 10, 36), c, [0, 0.01, 0], [HP, 0, 0]); lathe(L, [[r * 0.98, 0.03], [r * 1.05, 0.035], [r * 1.05, 0.095], [r * 0.98, 0.1]], band); return L; },
  boater(c, band, r = 0.42) { const L = []; brim(L, c, r, 0.012); lathe(L, [[r * 0.64, 0], [r * 0.64, 0.17], [r * 0.6, 0.185], [0.001, 0.185]], c); lathe(L, [[r * 0.62, 0.02], [r * 0.67, 0.022], [r * 0.67, 0.09], [r * 0.62, 0.092]], band); return L; },
  cap(c, peak, btn, r = 0.4) { const L = []; P(L, S(r, 30, 18), c, [0, 0.03, 0], [0, 0, 0.06], [1.05, 0.46, 1]); P(L, S(r * 0.62, 24, 12), peak, [r * 0.8, -0.03, 0], [0, 0, -0.28], [0.95, 0.13, 1.1]); P(L, S(0.045, 12, 8), btn, [0, 0.03 + r * 0.46, 0], [0, 0, 0], [1, 0.6, 1]); return L; },
  beret(c, r = 0.42) { const L = []; P(L, S(r, 30, 18), c, [0, 0.06, 0], [0, 0, 0], [1, 0.36, 1]); P(L, new THREE.TorusGeometry(r * 0.72, 0.035, 8, 30), dark(c, 0.8), [0, -0.03, 0], [HP, 0, 0]); rod(L, [0, 0.18, 0], [0.02, 0.27, 0], 0.022, c, 0.018, 8); return L; },
  baker(c, band, r = 0.2) { const L = []; lathe(L, [[r, 0], [r * 1.02, 0.15], [0.001, 0.16]], band); for (let i = 0; i < 6; i++) P(L, S(r * 0.62, 16, 12), c, [Math.cos(i / 6 * TAU) * r * 0.72, 0.23, Math.sin(i / 6 * TAU) * r * 0.72]); P(L, S(r * 0.85, 16, 12), c, [0, 0.27, 0]); return L; },
  sou(c, band, r = 0.4) { const L = []; lathe(L, [[r * 1.18, -0.06], [r * 1.12, -0.03], [r * 0.82, 0.03], [r * 0.76, 0.12], [r * 0.6, 0.24], [r * 0.3, 0.3], [0.001, 0.31]], c, [-0.02, 0, 0], [1.05, 1, 1]); lathe(L, [[r * 0.8, 0.035], [r * 0.84, 0.04], [r * 0.81, 0.09], [r * 0.76, 0.095]], band, [-0.02, 0, 0], [1.05, 1, 1]); return L; }
};
const bow = (c, knot, k = 1) => { const L = []; for (const s of [1, -1]) P(L, new THREE.ConeGeometry(0.1 * k, 0.2 * k, 18), c, [0, 0, 0.1 * k * s], [HP * -s, 0, 0], [0.45, 1, 1]); P(L, S(0.045 * k, 12, 10), knot, [0.012, 0, 0]); return L; };
export const flower = (L, at, c, r = 0.05) => { for (let i = 0; i < 5; i++) P(L, S(r * 0.62, 10, 8), c, [at[0] + Math.cos(i / 5 * TAU) * r * 0.75, at[1], at[2] + Math.sin(i / 5 * TAU) * r * 0.75], [0, 0, 0], [1, 0.55, 1]); P(L, S(r * 0.42, 10, 8), '#f2a93b', [at[0], at[1] + r * 0.25, at[2]]); };

/* ---------- putting things on ---------- */
function tailor(C, fit, kit) {
  const made = [], B = C.bones, at = n => B[n].getWorldPosition(V(0, 0, 0));
  const solid = L => { const g = merge(L), m = new THREE.Mesh(g, kit.cloth); m.castShadow = m.receiveShadow = !kit.light; made.push(() => g.dispose()); return m; };
  const T = {
    C, fit, made, onHead: [], onNeck: [], small: [], cloths: [], need: {},
    /* a piece fixed to a bone, at a point of the standing body; pieces are built looking along x */
    pin(bone, L, p, rot = [0, 0, 0], k = 1) { const m = solid(L), g = new THREE.Group(), q = new THREE.Group(); q.rotation.y = -HP; m.rotation.set(...rot); m.scale.setScalar(k); q.add(m); g.add(q); g.position.copy(p).sub(at(bone)); B[bone].add(g); (bone === 'head' ? T.onHead : T.small).push(g); return g; },
    neck(g) { T.small = T.small.filter(x => x !== g); T.onNeck.push(g); return g; },
    hat(L, up = 0, o = {}) { const h = C.info.head, s = C.info.sockets.hat[1], r = o.r || 1; return T.pin('head', L, V((o.side || 0), s[1] + up, s[2] + (o.z || 0)), [o.roll || 0, 0, o.nod ?? -0.1], r); },
    /* a band of cloth round the body at one height */
    ring(v, r, col, o = {}) { const a0 = o.from ?? -180, a1 = o.to ?? 180, full = a1 - a0 >= 360, N = 30, pts = []; for (let i = 0; i < (full ? N : N + 1); i++) { const q = fit.at(v + (o.dip || 0) * Math.pow(Math.max(0, Math.cos((a0 + (a1 - a0) * i / N) / 360 * TAU)), 2), a0 + (a1 - a0) * i / N, o.out ?? 0.03); pts.push(q); } const L = []; P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, full), 60, r, 10, full), col); const m = solid(L), g = new THREE.Group(), b = o.bone || 'chest'; if (o.flat) m.scale.y = 1; g.add(m); g.position.copy(at(b)).negate(); B[b].add(g); T.onNeck.push(g); return g; },
    front(L, v, out = 0.05, o = {}) { return T.pin(o.bone || 'chest', L, fit.at(v, o.deg || 0, out), o.rot, o.k); },
    bow(c, knot, v = 0.95, k = 1) { return T.neck(T.front(bow(c, knot, k), v, 0.07)); },
    tie(c, v = 0.96) { const L = []; P(L, S(0.055, 12, 10), c, [0, 0, 0], [0, 0, 0], [0.7, 0.9, 1]); const o = fit.at(v, 0, 0.055); for (let i = 1; i <= 26; i++) { const f = i / 26, q = fit.at(v - f * 0.5, 0, 0), a = fit.at(v - f * 0.5 - 0.05, 0, 0), b = fit.at(v - f * 0.5 + 0.05, 0, 0); q.z = (q.z + a.z + b.z) / 3 + 0.055; P(L, S(f > 0.93 ? 0.05 : 0.028 + f * 0.036, 12, 8), c, [q.z - o.z, q.y - o.y, 0], [0, 0, 0], [0.4, 0.8, 1]); } return T.neck(T.pin('chest', L, o)); },
    kerchief(c, v = 0.96) { T.ring(v, 0.055, c, { out: 0.02 }); const L = [], q = new THREE.Shape(); q.moveTo(-0.17, 0.06); q.quadraticCurveTo(0, 0.02, 0.17, 0.06); q.quadraticCurveTo(0.09, -0.12, 0, -0.22); q.quadraticCurveTo(-0.09, -0.12, -0.17, 0.06); P(L, extrude(q, 0.02, 0.022), c, [0, -0.06, 0], [0, HP, 0.12]); P(L, S(0.05, 12, 10), dark(c, 0.88), [0.03, -0.01, 0]); return T.neck(T.front(L, v, 0.05)); },
    /* painted cloth over the trunk and arms */
    wear(paint, o = {}) {
      const W = kit.light ? 512 : 1024, H = W * 0.56, g = cloth(C, fit, o), tex = canvasTex(W, H, c => { const p = painter(c, W, H); paint(p); p.weave(C.id.length * 7 + C.id.charCodeAt(0)); const h = H * TRUNK; c.clearRect(0, 0, W, h - h * (neckline(fit, o.cut) - fit.y0) / (fit.y1 - fit.y0)); c.clearRect(W * SLEEVE, h, W, H); }); tex.wrapS = THREE.RepeatWrapping;
      const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide })); m.bind(C.skeleton, new THREE.Matrix4()); m.castShadow = m.receiveShadow = !kit.light; m.frustumCulled = false; C.root.add(m); T.cloths.push(m); made.push(() => { g.dispose(); tex.dispose(); m.material.dispose(); }); return m;
    }
  };
  return T;
}
export const wingy = C => C.info.kind === 'wings' || C.info.kind === 'fins';
/* the cuts most outfits start from */
export function coat(T, o) { T.wear(p => { p.all(o.c); if (o.on) o.on(p); p.hem(o.edge, 0, 0.035); p.open(o.top ?? 34, o.bottom ?? 22, o.edge); p.lapel(o.lapel || o.edge, o.edge); if (o.btn) for (const v of [0.46, 0.3, 0.14]) { p.button((o.bottom ?? 22) + 13, v, o.btn); p.button(-(o.bottom ?? 22) - 13, v, o.btn); } if (o.belt) p.belt(o.belt, o.buckle); p.sleeve(o.c, o.cuff || (wingy(T.C) ? dark(o.c, 0.9) : o.edge)); }, { cut: o.cut, sleeve: o.sleeve ?? (wingy(T.C) ? 0.42 : 0.66), off: o.off || 0.045, flare: 0.03 }); }
export function vest(T, o) { T.wear(p => { p.all(o.c); if (o.on) o.on(p); p.open(26, 3, o.edge); if (o.side) for (const s of [1, -1]) { p.shape([[s * o.side, -0.02], [s * (o.side + 4), 0.6], [s * (o.side - 8), 1.02], [s * 130, 1.02], [s * 130, -0.02]], o.shirt); p.line([[s * o.side, 0], [s * (o.side + 4), 0.6], [s * (o.side - 8), 1]], o.edge, 7); } p.hem(o.edge, 0, 0.03); if (o.span) { p.c.save(); p.c.globalCompositeOperation = 'destination-out'; p.c.fillRect(0, 0, p.X(-o.span), 9999); p.c.fillRect(p.X(o.span), 0, 9999, 9999); p.c.restore(); for (const s of [1, -1]) p.line([[s * (o.span - 1.5), 0], [s * (o.span - 1.5), 1]], o.edge, 7); } if (o.btn) for (const v of [0.56, 0.4, 0.24, 0.08]) p.button(7, v, o.btn, 11); for (const s of [1, -1]) p.pocket(s * 42, 0.32, 26, 0.03, dark(o.c, 0.85), o.edge); p.sleeve(o.shirt || o.c, o.cuff || o.edge, 0.16, o.shirt && !o.side ? o.c : null); }, { sleeve: o.shirt ? (wingy(T.C) ? 0.36 : 0.5) : 0, off: 0.042 }); }
export function shirt(T, o) { T.wear(p => { p.all(o.c); if (o.on) o.on(p); p.sleeve(o.sleeve || o.c, o.cuff || dark(o.c, 0.8)); }, { sleeve: o.len ?? (wingy(T.C) ? 0.36 : 0.55), off: 0.036 }); }
export const only = (span, edge) => p => { p.c.save(); p.c.globalCompositeOperation = 'destination-out'; p.c.fillRect(0, 0, p.X(-span), p.Y(0) + 4); p.c.fillRect(p.X(span), 0, 9999, p.Y(0) + 4); p.c.restore(); for (const s of [1, -1]) p.line([[s * (span - 1.5), 0], [s * (span - 1.5), 1]], edge, 7); };

/* a jumper: rows of a knitted pattern across the chest */
export function knit(T, o) { T.wear(p => { p.all(o.c); const c = p.c, U = 1024 * p.u, zig = (v, a, n, col, w) => { const l = []; for (let i = 0; i <= n * 2; i++) l.push([-180 + i * 180 / n, v + (i % 2 ? a : -a)]); p.line(l, col, w); };
    if (o.pat === 'stripe') for (let v = 0.12; v < 0.9; v += 0.2) { p.all(o.c2, v, v + 0.07); }
    else if (o.pat === 'snow') { p.all(o.c2, 0.6, 0.63); p.all(o.c2, 0.28, 0.31); for (let d = -180; d < 180; d += 30) for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, r = 22 * p.u; c.strokeStyle = o.c2; c.lineWidth = 6 * p.u; c.beginPath(); c.moveTo(p.X(d) - Math.cos(a) * r, p.Y(0.455) - Math.sin(a) * r); c.lineTo(p.X(d) + Math.cos(a) * r, p.Y(0.455) + Math.sin(a) * r); c.stroke(); } zig(0.72, 0.03, 18, o.c2, 7); zig(0.19, 0.03, 18, o.c2, 7); }
    else if (o.pat === 'tree') { p.all(o.c2, 0.3, 0.33); for (let d = -168; d < 180; d += 28) p.shape([[d - 9, 0.36], [d, 0.62], [d + 9, 0.36]], o.c2); zig(0.72, 0.025, 20, o.c2, 7); }
    else for (let d = -180; d < 180; d += 30) { p.shape([[d - 12, 0.45], [d, 0.62], [d + 12, 0.45], [d, 0.28]], o.c2); p.shape([[d - 6, 0.45], [d, 0.535], [d + 6, 0.45], [d, 0.365]], o.cuff); }
    if (o.on) o.on(p); p.hem(o.cuff, 0, 0.07); p.hem(o.cuff, 0.93, 0.08); p.sleeve(o.c, o.cuff); }, { sleeve: wingy(T.C) ? 0.42 : 0.66, off: 0.046, cut: o.cut }); }
/* a scarf wound round the neck, one end hanging */
export function scarf(T, c, c2, v = 0.95) { T.ring(v, 0.075, c, { out: 0.02 }); T.ring(v - 0.045, 0.065, dark(c, 0.92), { out: 0.045 }); const o = T.fit.at(v - 0.04, 28, 0.06), L = []; for (let i = 0; i < 7; i++) { const q = T.fit.at(v - 0.06 - i * 0.055, 28, 0.06); P(L, RB(0.055, 0.075, 0.17, 0.02), i % 2 ? c2 : c, [q.z - o.z, q.y - o.y, 0]); } return T.neck(T.pin('chest', L, o, [0, -28 / 360 * TAU, 0])); }
/* a long gown with a band down each side of the front */
export function robe(T, o) { T.wear(p => { p.all(o.c); p.open(16, 4, o.edge); for (const s of [1, -1]) p.shape([[s * 4, -0.02], [s * 13, -0.02], [s * 27, 1.02], [s * 16, 1.02]], o.edge); p.hem(o.edge, 0, 0.05); if (o.on) o.on(p); p.sleeve(o.c, o.edge); }, { sleeve: wingy(T.C) ? 0.42 : 0.72, off: 0.05, flare: 0.07, cut: o.cut }); }
/* a lamp on a strap round the brow */
export function lampHat(T, metal, strap, k = 0.88) { const h = T.C.info.head, p = [], L = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p.push(V(Math.cos(a) * 0.4 * k, 0, Math.sin(a) * h.w * 0.95 * k)); } P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 44, 0.034, 8, true), strap); P(L, new THREE.CylinderGeometry(0.1, 0.08, 0.09, 18), metal, [0.44 * k, 0.02, 0], [0, 0, HP]); P(L, S(0.075, 14, 10), '#fff6cf', [0.44 * k + 0.045, 0.02, 0], [0, 0, 0], [0.4, 1, 1]); return T.pin('head', L, V(0, h.top - 0.15, (h.front + h.back) / 2 + 0.05), [0, 0, 0.12]); }
/* the scholar's square cap */
export function mortar(T, c, tassel) { const L = [], r = 0.22; lathe(L, [[r, -0.02], [r * 1.02, 0.1], [0.001, 0.12]], c); P(L, RB(0.56, 0.035, 0.56, 0.012), c, [0, 0.14, 0], [0, 0.78, 0]); P(L, S(0.03, 10, 8), tassel, [0, 0.17, 0]); rod(L, [0, 0.165, 0], [0.2, 0.165, 0.26], 0.012, tassel, 0.012, 6); rod(L, [0.2, 0.165, 0.26], [0.2, 0.0, 0.27], 0.012, tassel, 0.03, 6); return T.hat(L, -0.02); }

/* for the cold: a quilted jacket, a bobble hat, ear muffs, goggles pushed up */
export function puffer(T, o) { T.wear(p => { p.all(o.c); p.all(o.c2, 0.66, 0.8); for (let v = 0.12; v < 1; v += 0.135) p.line([[-181, v], [181, v]], dark(o.c, 0.72), 7); p.line([[0, 0], [0, 1]], o.edge, 12); p.button(0, 0.93, o.edge, 12); for (const s of [1, -1]) p.line([[s * 34, 0.36], [s * 52, 0.18]], o.edge, 8); p.hem(o.edge, 0, 0.05); p.hem(o.edge, 0.93, 0.08); p.sleeve(o.c, o.edge); }, { sleeve: wingy(T.C) ? 0.42 : 0.68, off: 0.062, flare: 0.02, cut: o.cut }); }
export function beanie(T, c, band, pom, r = 0.32, o = {}) { const L = []; lathe(L, [[r * 1.0, 0.02], [r * 1.0, 0.14], [r * 0.82, 0.27], [r * 0.45, 0.36], [0.001, 0.385]], v => new THREE.Color(Math.floor((Math.atan2(v.z, v.x) + 4) * 7) % 2 ? c : dark(c, 0.86))); lathe(L, [[r * 0.96, -0.05], [r * 1.09, -0.04], [r * 1.1, 0.07], [r * 0.98, 0.08]], band); P(L, S(r * 0.34, 16, 12), pom, [0, 0.42, 0]); return T.hat(L, o.up ?? -0.06, o); }
export function muffs(T, c, bar) { const h = T.C.info.head, L = [], p = [], y = -0.05; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; p.push(V(0, Math.sin(a) * 0.36, Math.cos(a) * h.w * 1.02)); } P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 30, 0.028, 8), bar); for (const k of [1, -1]) P(L, S(0.13, 18, 12), c, [0, y, k * h.w * 1.03], [0, 0, 0], [1, 1, 0.6]); return T.pin('head', L, V(0, h.top - 0.34, (h.front + h.back) / 2)); }
export function goggles(T, strap, glass, k = 0.88, dy = 0) { const h = T.C.info.head, p = [], L = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p.push(V(Math.cos(a) * 0.4 * k, 0, Math.sin(a) * h.w * 0.95 * k)); } P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 44, 0.036, 8, true), strap); P(L, RB(0.09, 0.17, 0.44, 0.045), dark(strap, 0.7), [0.4 * k, 0.03, 0], [0, 0, 0.2]); P(L, RB(0.05, 0.12, 0.37, 0.025), glass, [0.4 * k + 0.04, 0.035, 0], [0, 0, 0.2]); return T.pin('head', L, V(0, h.top - 0.15 + dy, (h.front + h.back) / 2 + 0.05), [0, 0, 0.12]); }

/* for a journey: a captain's cap, a bell hop's round cap, a nightcap with a bobble */
export function peaked(T, c, band, badge, r = 0.32, o = {}) { const L = []; lathe(L, [[r * 0.94, 0], [r * 0.95, 0.09], [r * 1.22, 0.17], [r * 1.18, 0.21], [0.001, 0.23]], c); lathe(L, [[r * 0.93, -0.01], [r * 0.99, 0], [r * 0.99, 0.09], [r * 0.93, 0.1]], band); P(L, S(r * 0.6, 22, 12), dark(band, 0.6), [r * 0.8, -0.01, 0], [0, 0, -0.32], [0.95, 0.12, 1.15]); P(L, S(0.05, 12, 8), badge, [r * 1.02, 0.09, 0], [0, 0, 0], [0.4, 1.2, 1]); return T.hat(L, o.up ?? -0.05, o); }
export function pillbox(T, c, band) { const L = [], r = 0.2; lathe(L, [[r, 0], [r * 1.02, 0.17], [r * 0.9, 0.2], [0.001, 0.2]], c); lathe(L, [[r * 0.98, 0], [r * 1.05, 0.005], [r * 1.05, 0.045], [r * 0.98, 0.05]], band); P(L, S(0.035, 10, 8), band, [0, 0.22, 0]); return T.hat(L, -0.03, { side: -0.02, roll: 0.12 }); }
export function nightcap(T, c, band) { const L = [], r = 0.27, pts = []; lathe(L, [[r * 0.98, -0.02], [r * 1.1, 0], [r * 1.1, 0.08], [r * 0.98, 0.1]], band); lathe(L, [[r, 0.05], [r * 0.86, 0.17], [r * 0.5, 0.29], [0.06, 0.36], [0.001, 0.37]], c); for (const [x, y, z] of [[0, 0.32, 0], [0, 0.42, 0.08], [0, 0.4, 0.22], [0, 0.26, 0.33], [0, 0.12, 0.37]]) pts.push(V(x, y, z)); P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.065, 10), c); P(L, S(0.085, 14, 10), band, [0, 0.06, 0.375]); return T.hat(L, -0.04); }

/* a soft hat with a sloping brim, for the woods and for the sun */
export function bucket(c, band, r = 0.32) { const L = []; lathe(L, [[r * 1.34, -0.09], [r * 1.36, -0.07], [r * 0.96, 0.02], [r * 0.92, 0.13], [r * 0.82, 0.21], [r * 0.5, 0.235], [0.001, 0.24]], c); lathe(L, [[r * 0.94, 0.02], [r * 1.0, 0.025], [r * 0.97, 0.075], [r * 0.9, 0.08]], band); return L; }

/* ---------- the outfits: the place, seen through each character ---------- */
export const WEAR = {
  study: {
    finn(T) { coat(T, { c: '#1f4e86', edge: '#e9f1fb', lapel: '#173c69', btn: '#ffd76a' }); T.tie('#e8574a'); T.hat(HATS.fedora('#1f4e86', '#ffffff', 0.4), -0.06, { z: 0.12, nod: -0.22 }); }, // harbour detective
    wommy(T) { coat(T, { c: '#4f6b3a', edge: '#c9a45c', lapel: '#3d5530', btn: '#6b4226', on: p => p.check('#5f7d47', 20, 0.45) }); T.tie('#c9a45c'); T.hat(HATS.cap('#4f6b3a', '#3d5530', '#c9a45c', 0.27), -0.03, { side: -0.04, z: 0.06 }); }, // bush inspector, the leaf left free
    lumi(T) { vest(T, { c: '#167a72', edge: '#0f5a54', btn: '#ffd76a', shirt: '#eaf6f2', cuff: '#ff7aa2', span: 94, side: 64 }); T.bow('#ff7aa2', '#d81b60', 0.93, 1.1); T.hat(HATS.beret('#167a72', 0.33), -0.05, { side: -0.12, roll: 0.24 }); }, // reef investigator, the shell left free
    koki(T) { coat(T, { c: '#35506e', edge: '#fee23d', lapel: '#263c54', btn: '#fee23d', top: 40, cut: 0.15 }); glasses(T, '#d9a514'); }, // sharp-eyed, the crest and scarf left free
    koda(T) { coat(T, { c: '#3a3f4b', edge: '#59606e', lapel: '#2b2f39', btn: '#a9cf8f', on: p => p.stripes('#4d5463', 9, 3) }); T.tie('#7fae62'); T.hat(HATS.bowler('#3a3f4b', '#7fae62', 0.27), -0.04); }, // gentleman sleuth
    paddy(T) { coat(T, { c: '#c89f63', edge: '#a87f45', lapel: '#b38a4f', btn: '#5a3a22', belt: '#8a6434', buckle: '#e8c871' }); T.tie('#3b7fa6'); T.hat(HATS.fedora('#c89f63', '#3b7fa6', 0.43), -0.05); }, // the trench coat, for a rainy river
    kiki(T) { coat(T, { c: '#6d3a1f', edge: '#4a90e2', lapel: '#54290f', btn: '#ffd76a' }); T.bow('#4a90e2', '#2d6cb5', 0.95, 1.1); monocle(T); }, // chestnut coat, the crest left free
    roo(T) { vest(T, { c: '#b5482a', edge: '#8c3219', btn: '#ffd76a', shirt: '#f1e6d2', cuff: '#d9c6a2' }); T.bow('#2f5d3a', '#1f4229', 0.95); visor(T, '#2f5d3a', '#3f8a50'); }, // outback reporter
    wally(T) { vest(T, { c: '#e2a33b', edge: '#b97a1c', btn: '#7a3218', shirt: '#f4e3bd', cuff: '#e2a33b' }); T.bow('#8b2e1e', '#641c10', 0.95); T.hat(HATS.fedora('#8b4a26', '#ffd23e', 0.2), -0.02, { side: -0.03 }); }, // the keen apprentice
    maggie(T) { coat(T, { c: '#f3f1ea', edge: '#1f2226', lapel: '#2f353d', btn: '#e9b83b' }); T.tie('#e9b83b'); T.hat(HATS.fedora('#f3f1ea', '#2f353d', 0.41), -0.06); } // black and white, like her feathers
  }
};
/* the skin in front of an eye: the point furthest forward there, and which way it faces. Glasses used to stand beside the eye, level with the beak's tip */
function eyeSkin(T, side) {
  const f = T.C.info.face.eye, g = T.C.mesh.geometry, p = g.attributes.position, m = g.attributes.normal, r = Math.max(f.rx, f.ry) * 1.35, q = V(f.x * side, f.y, -9), n = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2.2, y = p.getY(i) * 2.2, z = p.getZ(i) * 2.2, d = Math.hypot(x - f.x * side, y - f.y); if (d < r && z > 0 && m.getZ(i) > 0) { if (d < r * 0.5) q.z = Math.max(q.z, z); n.x += m.getX(i); n.y += m.getY(i); n.z += m.getZ(i); } }
  n.normalize(); return { p: q.addScaledVector(n, 0.035), a: Math.atan2(n.x, n.z) };
}
export function glasses(T, c) { const f = T.C.info.face.eye, r = Math.max(f.rx, f.ry) * 1.3, E = [1, -1].map(k => eyeSkin(T, k)), L = [], o = E[0].p.clone().setX(0), a = [0, 1].map(i => { const e = E[i], w = e.a * 0.6; P(L, new THREE.TorusGeometry(r, 0.014, 8, 34), c, [e.p.z - o.z, 0, -e.p.x], [0, HP + w, 0]); const k = i ? -1 : 1; return [e.p.z - o.z + Math.sin(w) * r * k, 0.02, -(e.p.x - k * Math.cos(w) * r)]; }); rod(L, a[0], a[1], 0.012, c); return T.pin('head', L, o); }
export function monocle(T) { const f = T.C.info.face.eye, e = eyeSkin(T, 1), L = []; P(L, new THREE.TorusGeometry(Math.max(f.rx, f.ry) * 1.25, 0.016, 8, 34), '#e4b63c', [0, 0, 0], [0, HP + e.a * 0.6, 0]); return T.pin('head', L, e.p); }
export function visor(T, band, green) { const h = T.C.info.head, L = [], p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p.push(V(Math.cos(a) * 0.4, 0, Math.sin(a) * h.w * 0.93)); } P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 44, 0.03, 8, true), band); P(L, S(1, 26, 12), green, [0.47, -0.01, 0], [0, 0, -0.3], [0.17, 0.022, 0.28]); return T.pin('head', L, V(0, h.top - 0.15, (h.front + h.back) / 2 + 0.05), [0, 0, 0.12]); }
export function crown(T) { const h = T.C.info.head, L = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, z = Math.sin(a) * h.w * 0.78; if (z < -h.w * 0.2 && Math.cos(a) > -0.3) continue; flower(L, [Math.cos(a) * 0.36, 0, z], ['#ffffff', '#ffd76a', '#ff9db5'][i % 3], 0.075); } return T.pin('head', L, V(0, h.top - 0.13, (h.front + h.back) / 2 + 0.02), [0, 0, 0.06]); }
export function cape(T, c, edge) { T.wear(p => { p.all(c); p.stripes(dark(c, 0.92), 16, 10, 0.7); p.hem(edge, 0, 0.06); p.open(20, 62, edge); p.sleeve(c, edge); }, { sleeve: 0.5, off: 0.06, flare: 0.08 }); T.ring(0.97, 0.05, edge, { out: 0.04 }); }

/* What somebody wears on their own avatar comes first (the owner, 26 Dec 2026: "the scenes in the games should reflect the
   user's accessories on their avatars. but if the map calls for a specific clothing then it can replace that piece! But have at
   least some of the accessories visible if possible"). So:
   - round the neck and on the head, their own piece stays and the place's tie or hat is left off;
   - a place that can't do without its own (something warm in the snow, a helmet on a building site) has its way only while
     another piece they chose still shows;
   - the same for the clothes of the place and something worn over the whole body.
   Only the character, the place and what is worn decide, so it says nothing about anybody. */
const NEEDS = { lodge: ['head', 'neck'] }, SOFT = 0.035, THIN = 0.007 / 2.2;
const dots = (g, f) => g.traverseVisible(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const p = o.geometry.attributes.position, v = V(0, 0, 0), k = o.isSkinnedMesh ? 2.2 : 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); k ? v.multiplyScalar(k) : v.applyMatrix4(o.matrixWorld); f(v); } });
/* the points of some things, to be asked how far away they are, up to one cell */
function near(things, cell) { const box = new Map(), key = (a, b, c) => (a + 64) * 16384 + (b + 64) * 128 + c + 64, P = []; for (const g of things) dots(g, v => { const k = key(Math.floor(v.x / cell), Math.floor(v.y / cell), Math.floor(v.z / cell)); let b = box.get(k); if (!b) box.set(k, b = []); b.push(P.length); P.push(v.x, v.y, v.z); });
  return (x, y, z) => { const a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell); let d = cell * cell; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const l = box.get(key(a + p, b + q, c + r)); if (l) for (const i of l) { const s = (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2; if (s < d) d = s; } } return Math.sqrt(d); }; }
const touch = (a, b, d = SOFT) => { const far = near([b], d); let hit = false; dots(a, v => { hit = hit || far(v.x, v.y, v.z) < d; }); return hit; };
/* cloth lies down flat under what is worn over it: a bow tie, a necklace, a scarf. It is given the skin back there, but for a hair's breadth */
function tuck(m, things) {
  const far = near(things, 0.16), p = m.geometry.attributes.position, n = m.geometry.attributes.normal, off = m.geometry.userData.off; let any = false;
  for (let i = 0; i < p.count; i++) { const d = off[i], x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = far(x * 2.2, y * 2.2, z * 2.2); if (q >= 0.16) continue; const k = clamp((q - 0.075) / 0.085, 0, 1), back = Math.max(0, d - THIN) * (1 - k * k * (3 - 2 * k)); p.setXYZ(i, x - n.getX(i) * back, y - n.getY(i) * back, z - n.getZ(i) * back); any = true; }
  if (any) p.needsUpdate = true;
}
function settle(C, T, place) {
  C.root.updateMatrixWorld(true); const mine = [C.own, ...C.acc].filter(Boolean), away = new Set(), need = s => T.need[s] || (NEEDS[place] || []).includes(s), at = s => mine.find(q => q.userData.place === s && !away.has(q)), left = q => mine.some(o => o !== q && !away.has(o) && (o !== C.own || q === C.own)); // something picked in My house never goes for the sake of the piece everybody has
  const off = L => { for (const g of L) { g.removeFromParent(); g.visible = false; } L.length = 0; }, top = g => new THREE.Box3().setFromObject(g).max.y > C.info.face.eye.y + C.info.face.eye.ry + 0.2;
  const body = at('body'); if (body && T.cloths.length) { if (left(body)) away.add(body); else { off(T.cloths); off(T.onNeck); off(T.small); } }
  const neck = at('neck'); if (neck && T.onNeck.length) { if (need('neck') && left(neck)) away.add(neck); else off(T.onNeck); }
  for (const g of [...T.onHead]) for (const s of ['head', 'ear']) { const q = at(s); if (!q || !(s === 'head' && top(g) || touch(g, q))) continue; if (need('head') && left(q)) away.add(q); else { off([g]); T.onHead = T.onHead.filter(x => x !== g); break; } }
  for (const g of [...T.small]) if (mine.some(q => !away.has(q) && touch(g, q))) { off([g]); T.small = T.small.filter(x => x !== g); }
  const over = mine.filter(q => !away.has(q) && q.userData.place === 'neck'); if (over.length) for (const m of T.cloths) tuck(m, over);
  return [...away];
}
export function dress(C, place, kit) { const fit = measure(C), T = tailor(C, fit, kit), on = WEAR[place] && WEAR[place][C.id]; C.stepAside([]); if (on) { on(T); C.stepAside(settle(C, T, place)); } return T.made; }
/* the room that is left with something of one's own round the neck: how far a chin or a beak can come down before it would go in (a little
   always, or a head would look stiff), and, for each direction, where hands have to stay: in front of a scarf, below a ring that stands
   out all round. Measured standing up, once dressed */
const ROUND = 36;
export function room(C) {
  const all = [C.own, ...C.acc].filter(q => q && q.visible && q.userData.spot === 'neck'); C.root.updateMatrixWorld(true); if (!all.length) return null;
  const at = Array.from({ length: ROUND }, () => null), fit = C.entry.fit, side = (x, z) => ((Math.round(Math.atan2(x, z) / TAU * ROUND) % ROUND) + ROUND) % ROUND;
  for (const g of all) dots(g, v => { const i = side(v.x, v.z), r = Math.hypot(v.x, v.z); for (const j of [i, (i + 1) % ROUND, (i + ROUND - 1) % ROUND]) { const b = at[j] = at[j] || { r: 0, lo: 9, hi: -9 }; b.r = Math.max(b.r, r); b.lo = Math.min(b.lo, v.y); b.hi = Math.max(b.hi, v.y); } });
  const ring = at.every((b, i) => { if (!b) return false; const q = fit.at(clamp((b.lo - fit.y0) / (fit.y1 - fit.y0), 0, 1), i / ROUND * 360); return b.r - Math.hypot(q.x, q.z) > 0.1; });
  const p = C.mesh.geometry.attributes.position, si = C.mesh.geometry.attributes.skinIndex, names = C.skeleton.bones.map(b => b.name), h = C.bones.head.getWorldPosition(V(0, 0, 0)), chin = [], far = near(all, 0.05);
  for (let i = 0; i < p.count; i++) if (/^(head|jaw|bill)/.test(names[si.getX(i)])) { const x = p.getX(i) * 2.2, y = p.getY(i) * 2.2, z = p.getZ(i) * 2.2; if (z > h.z + 0.08 && y < C.info.face.eye.y && far(x, y, z) > 0.03) chin.push(x, y - h.y, z - h.z); }
  let nod = 0; for (; nod < 0.62; nod += 0.03) { const s = Math.sin(nod + 0.03), c = Math.cos(nod + 0.03); let hits = 0; for (let i = 0; i < chin.length; i += 3) if (far(chin[i], chin[i + 1] * c - chin[i + 2] * s + h.y, chin[i + 1] * s + chin[i + 2] * c + h.z) < 0.02 && ++hits > 1) break; if (hits > 1) break; }
  return { nod: Math.max(nod, 0.12), ring, at: (x, z) => at[side(x, z)] };
}
