/* Impostor's wardrobe: every character dressed for every place, in clothes that suit both.
   Cloth is the character's own surface pushed outwards, so it fits and bends with them; what the cloth looks
   like (lapels, buttons, checks, pockets) is painted on it. Hats, ties and scarves are small solid pieces.
   The same clothes for everybody in the room to see: nothing here knows who the impostor is. */
import { THREE, P, merge, S, RB, rod, TAU, HP, canvasTex, rnd, clamp } from './stage.js';
import { lathe, xf, leaf, extrude } from './kit.js';
import { opening } from '../characters3d-own.js?v=36';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- measuring a body ---------- */
const HEM = 0.02, TORSO = /^(root|hips|chest|neck|belly)$/, ARM = /^(arm|fore)/;
const most = m => { let n = 0, of = -1; for (const [w, k] of m) if (k > n) { n = k; of = w; } return of; };
function measure(C) {
  if (C.entry.fit) return C.entry.fit; // once a character
  const g = C.mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, names = C.skeleton.bones.map(b => b.name), B = C.bones, w = n => B[n].getWorldPosition(V(0, 0, 0));
  const top = w('neck').y + 0.02, low = 0.2, arms = {};
  /* the middle line of an arm, from its own skin: the bones lie beside it (as much as an arm's width), and a cuff cut square to them was slanted and ragged */
  for (const s of ['L', 'R']) { const c = [V(0, 0, 0), V(0, 0, 0)], n = [0, 0]; for (let i = 0; i < p.count; i++) { const b = names[si.getX(i)], k = b === 'arm' + s ? 0 : b === 'hand' + s ? 1 : -1; if (k >= 0) { c[k].add(V(p.getX(i), p.getY(i), p.getZ(i)).multiplyScalar(2.2)); n[k]++; } } const a = w('arm' + s), h = w('hand' + s); if (n[0] && n[1]) { c.forEach((q, k) => q.divideScalar(n[k])); const d = c[1].clone().sub(c[0]).normalize(); arms[s] = { a: c[0].addScaledVector(d, a.sub(c[0]).dot(d)), d, l: 0 }; } else arms[s] = { a, d: h.sub(a).normalize(), l: 0 }; }
  const part = new Uint8Array(p.count); let lo = 9, legs = 0;
  for (let i = 0; i < p.count; i++) { const n = names[si.getX(i)], x = p.getX(i) * 2.2, y = p.getY(i) * 2.2, z = p.getZ(i) * 2.2; if (TORSO.test(n)) { part[i] = 1; lo = Math.min(lo, y); } else if (/^(leg|foot)/.test(n)) { part[i] = 4; legs = Math.max(legs, y); } else if (/^tail/.test(n)) part[i] = 5; else if (ARM.test(n) || /^(hand|fan)/.test(n)) { const s = n.endsWith('R') ? 'R' : 'L', A = arms[s]; part[i] = s === 'L' ? 2 : 3; A.l = Math.max(A.l, (x - A.a.x) * A.d.x + (y - A.a.y) * A.d.y + (z - A.a.z) * A.d.z); } }
  /* what hangs together on its own, on the chest: Sunny's kerchief is a part of the figure. Cloth isn't made of it, it lies down under it (30 Dec 2026: a jumper with a kerchief of the same wool) */
  const { whole, normal } = wholes(g), count = (L, f) => { const m = new Map(); L.forEach((w, i) => { if (f(i)) m.set(w, (m.get(w) || 0) + 1); }); return m; }, trunk = most(count(whole, i => part[i] < 2)), extra = []; for (let i = 0; i < p.count; i++) if (part[i] === 1 && whole[i] !== trunk) { part[i] = 6; extra.push(p.getX(i) * 2.2, p.getY(i) * 2.2, p.getZ(i) * 2.2); }
  /* clothes end above the legs in a straight hem, never between them (the owner: nothing anybody wears may look like swimwear) */
  const y0 = Math.max(lo, low, B.legL ? Math.min(Math.max(w('legL').y, legs) + HEM, top - (C.id === 'wally' ? 0.35 : 0.5)) : lo + HEM * 2), fit = { part, y0, y1: top, arms, haunch: legs > y0 + 0.03 }; // haunch: strong thighs that reach up under the hem (Roo, Wally)
  fit.low = !part.some((q, i) => q === 5 && p.getY(i) * 2.2 > y0 + HEM); // a tail that starts under the hem: the cloth goes on over it. One that starts higher comes out above
  // how far the surface is from the middle, by height and direction (0 = front, positive = the character's own left)
  const NY = 22, NA = 24, R = new Float32Array(NY * NA); for (let i = 0; i < p.count; i++) if (part[i] === 1 || (part[i] === 4 && fit.haunch && p.getY(i) * 2.2 > y0 - 0.01)) { const x = p.getX(i) * 2.2, y = p.getY(i) * 2.2, z = p.getZ(i) * 2.2, r = Math.round((y - y0) / (top - y0) * (NY - 1)), a = ((Math.round(Math.atan2(x, z) / TAU * NA) % NA) + NA) % NA; if (r >= 0 && r < NY) R[r * NA + a] = Math.max(R[r * NA + a], Math.hypot(x, z)); }
  for (let k = 0; k < 3; k++) for (let r = 0; r < NY; r++) for (let a = 0; a < NA; a++) if (!R[r * NA + a]) R[r * NA + a] = Math.max(R[r * NA + (a + 1) % NA], R[r * NA + (a + NA - 1) % NA], r ? R[(r - 1) * NA + a] : 0, r < NY - 1 ? R[(r + 1) * NA + a] : 0);
  fit.at = (v, deg, out = 0) => { const r = clamp(Math.round(v * (NY - 1)), 0, NY - 1), q = ((deg / 360 * NA) % NA + NA) % NA, a = Math.floor(q), f = q - a, d = R[r * NA + a] * (1 - f) + R[r * NA + (a + 1) % NA] * f + out, t = deg / 360 * TAU; return V(Math.sin(t) * d, y0 + v * (top - y0), Math.cos(t) * d); };
  /* the trunk and the two arms, each with what hangs together with it; and the skin of the neck, which belongs to the head but goes on under a collar */
  Object.assign(fit, { whole, trunk, extra, normal }); arms.L.whole = most(count(whole, i => part[i] === 2)); arms.R.whole = most(count(whole, i => part[i] === 3));
  fit.neck = i => { const x = p.getX(i) * 2.2, z = p.getZ(i) * 2.2, q = fit.at(1, Math.atan2(x, z) / TAU * 360); return names[si.getX(i)] === 'head' && p.getY(i) * 2.2 < top + 0.06 && Math.hypot(x, z) < Math.hypot(q.x, q.z) + 0.05; };
  /* a collar ends where the neck is thinnest. Higher up the skin goes out again towards the cheeks, and a collar that went along stood off like a funnel */
  { let best = 9; fit.narrow = top; if (C.info.kind !== 'fins') /* a fin grows right under the cheek */ for (let h = 0.1; h > 0; h -= 0.01) { const R = new Float32Array(12); for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) * 2.2 - top + h) < 0.015 && fit.whole[i] === fit.trunk && (part[i] === 1 || !part[i] && fit.neck(i))) { const x = p.getX(i), z = p.getZ(i), a = ((Math.round(Math.atan2(x, z) / TAU * 12) % 12) + 12) % 12; R[a] = Math.max(R[a], Math.hypot(x, z)); } const L = R.filter(q => q), m = L.reduce((q, v) => q + v, 0) / (L.length || 1); if (L.length > 7 && m < best) { best = m; fit.narrow = top - h; } } }
  return C.entry.fit = fit;
}
/* cloth: the body pushed outwards, with its own map: the trunk unrolled (the front in the middle), the sleeves in a strip below */
const TRUNK = 0.86; // the part of the picture's height that is the trunk
const neckline = (fit, cut) => Math.min(fit.y1 - (cut || 0) + 0.04, fit.y1 - 0.012, fit.narrow + 0.015);
/* What hangs together, point by point, over the seams of the picture: a bird's wing is an arm and, on it, feathers of their own. A sleeve is made
   of the arm alone. Made of the feathers too, it was a bundle of torn flaps (30 Dec 2026) */
function wholes(g) {
  const p = g.attributes.position, I = g.index.array, seen = new Map(), up = new Int32Array(p.count), top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < p.count; i++) { const k = spotOf(p, i), j = seen.get(k); if (j === undefined) seen.set(k, i); up[i] = j === undefined ? i : j; }
  for (let t = 0; t < I.length; t += 3) { const a = top(I[t]); up[top(I[t + 1])] = a; up[top(I[t + 2])] = a; } const first = up.map((_, i) => top(i)); return { whole: first, normal: evenNormals(g, seen) };
}
/* where the picture has a seam a point is there twice, each with its own direction. Pushed outwards the two parted, and fur showed through a slit in the sleeve */
function evenNormals(g, seen) { const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count * 3), at = new Int32Array(p.count); for (let i = 0; i < p.count; i++) { const j = at[i] = seen.get(spotOf(p, i)); out[j * 3] += n.getX(i); out[j * 3 + 1] += n.getY(i); out[j * 3 + 2] += n.getZ(i); } for (let i = 0; i < p.count; i++) if (at[i] !== i) for (let k = 0; k < 3; k++) out[i * 3 + k] = out[at[i] * 3 + k]; return out; }
const spotOf = (p, i) => Math.round(p.getX(i) * 5e3) * 4294967296 + Math.round(p.getY(i) * 5e3) * 65536 + Math.round(p.getZ(i) * 5e3);
/* The hem and the collar go round somebody as one line, also when they sit down: there the cloth is carried by what carries that side of the body
   on the whole, by direction, not each point by its own bone. Points that hung on a leg went with the leg, their neighbours stayed, and every coat
   at the table had a ragged hem (30 Dec 2026) */
function carried(C, fit, y, stay) { return band(C, i => fit.part[i] !== 2 && fit.part[i] !== 3 && fit.whole[i] === fit.trunk && (fit.part[i] || fit.neck(i)), i => C.mesh.geometry.attributes.position.getY(i) * 2.2 - y, 0.09, (x, y, z) => Math.atan2(x, z), stay); }
function band(C, mine, far, wide, turn, stay) {
  const g = C.mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, NA = 36, R = Array.from({ length: NA }, () => new Map());
  for (let i = 0; i < p.count; i++) { if (!mine(i)) continue; const h = far(i); if (Math.abs(h) > wide) continue; const a = turn(p.getX(i), p.getY(i), p.getZ(i)) / TAU * NA;
    for (let d = -5; d <= 5; d++) { const c = Math.round(a) + d, w = Math.exp(-((c - a) ** 2) / 6 - h * h / 0.002), m = R[((c % NA) + NA) % NA]; for (let k = 0; k < 4; k++) { const q = sw.getComponent(i, k) * w; if (q) { const j = stay(si.getComponent(i, k)); m.set(j, (m.get(j) || 0) + q); } } } }
  const L = R.map(m => { let n = 0; for (const v of m.values()) n += v; const o = new Map(); for (const [j, v] of m) o.set(j, v / n); return o; });
  return (x, y, z) => { const a = ((turn(x, y, z) / TAU * NA) % NA + NA) % NA, i = Math.floor(a), f = a - i, o = new Map(); for (const [m, k] of [[L[i % NA], 1 - f], [L[(i + 1) % NA], f]]) for (const [j, v] of m) o.set(j, (o.get(j) || 0) + v * k); return o; };
}
const four = m => { const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), n = L.reduce((a, q) => a + q[1], 0) || 1; while (L.length < 4) L.push([0, 0]); return [L.map(q => q[0]), L.map(q => q[1] / n)]; };
function cloth(C, fit, o) {
  const g = C.mesh.geometry, p = g.attributes.position, n = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index.array, { part, y0, y1, arms, whole } = fit;
  const pos = [], nor = [], uv = [], ji = [], jw = [], idx = [], far = [], cutAt = [], map = new Map(), bare = C.info.kind === 'wings' || C.id === 'lumi', sl = bare || !o.sleeve ? 0 : C.info.kind === 'fins' ? o.sleeve : clamp(o.sleeve, 0.62, 0.66) /* a cuff ends between elbow and thumb, never in the bend, where it was a saw. Wings come out free: their feathers begin right at the shoulder and stuck through every sleeve. So do the turtle's arms, which begin inside the shell */, off = o.off || 0.03, neck = neckline(fit, o.cut);
  const U = i => Math.atan2(p.getX(i), p.getZ(i)) / TAU + 0.5, along = (i, A) => ((p.getX(i) * 2.2 - A.a.x) * A.d.x + (p.getY(i) * 2.2 - A.a.y) * A.d.y + (p.getZ(i) * 2.2 - A.a.z) * A.d.z) / A.l;
  /* over a haunch the cloth stays with the hips: a hem that went along with each step would tear into strips */
  const names = C.skeleton.bones.map(b => b.name), hips = names.indexOf('hips'), chest = names.indexOf('chest'), stay = j => fit.haunch && /^(leg|foot|tail)/.test(names[j]) || /^tail/.test(names[j]) ? hips : bare && ARM.test(names[j]) ? chest : j, hem = carried(C, fit, y0 + 0.02, stay);
  const put = (i, kind, wrap) => {
    const key = i * 8 + kind * 2 + wrap; let k = map.get(key); if (k !== undefined) return k; k = pos.length / 3; map.set(key, k);
    const a = fit.normal[i * 3], b = fit.normal[i * 3 + 1], c = fit.normal[i * 3 + 2], l = Math.hypot(a, b, c) || 1, y = p.getY(i) * 2.2, d = (off + (part[i] === 2 || part[i] === 3 ? 0 : (o.flare || 0) * clamp(1 - (y - y0) / 0.35, 0, 1))) / 2.2 / l, deg = (p.getX(i) || p.getZ(i) ? Math.atan2(p.getX(i), p.getZ(i)) : 0) / TAU * 360;
    if (!kind && y <= y0 + 0.012) { const h = fit.at(0, deg, off + 0.004 + (o.flare || 0)); pos.push(h.x / 2.2, y0 / 2.2, h.z / 2.2); } // the hem: one level line round the body, as wide as the cloth above it
    else if (!kind && (part[i] === 5 || bare && (part[i] === 2 || part[i] === 3))) { const h = fit.at((y - y0) / (y1 - y0), deg, off); pos.push(h.x / 2.2, p.getY(i), h.z / 2.2); } // where a tail or a bare arm grows the cloth goes on over the body, and it comes out through it
    else pos.push(p.getX(i) + a * d, kind ? p.getY(i) + b * d : Math.max(p.getY(i) + b * d, y0 / 2.2), p.getZ(i) + c * d);
    far.push(d * l); nor.push(a / l, b / l, c / l); const own = new Map(); for (let e = 0; e < 4; e++) { const w = sw.getComponent(i, e), j = stay(si.getComponent(i, e)); if (w) own.set(j, (own.get(j) || 0) + w); }
    let S = own; if (part[i] !== 2 && part[i] !== 3) for (const [ring, t] of [[hem, 1 - smooth((y - y0 - 0.02) / 0.13)]]) if (t > 0) { const m = new Map(); for (const [j, v] of S) m.set(j, v * (1 - t)); for (const [j, v] of ring(p.getX(i), p.getY(i), p.getZ(i))) m.set(j, (m.get(j) || 0) + v * t); S = m; }
    const [J, Q] = four(S); ji.push(...J); jw.push(...Q);
    if (kind) { const t = along(i, arms[kind === 1 ? 'L' : 'R']) / (sl || 1); cutAt.push(Math.min(1 - t, Math.max((neck - y) * 4, along(i, arms[kind === 1 ? 'L' : 'R']) * 3 - 0.45))); uv.push(Math.max(t, 0) * 0.8 + 0.02, (1 - TRUNK) * (0.2 + 0.6 * (0.5 + 0.5 * n.getY(i) / l))); } else { const w = pos[k * 3 + 1] * 2.2, v = y + (w - y) * clamp(1 - (y - y0) / 0.2, 0, 1); cutAt.push((neck - y) * 4); uv.push(U(i) + wrap, 1 - TRUNK + TRUNK * Math.max((v - y0) / (y1 - y0), 0.02)); } // near the hem the picture goes by where the cloth really hangs, so a border runs level
    return k;
  };
  /* cuff and collar end in a clean line, not where the triangles happen to end: one that goes over it is cut there */
  const between = new Map(), mid = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; let k = between.get(key); if (k !== undefined) return k; k = pos.length / 3; between.set(key, k); const f = cutAt[a] / (cutAt[a] - cutAt[b]), mix = (L, n) => { for (let e = 0; e < n; e++) L.push(L[a * n + e] + (L[b * n + e] - L[a * n + e]) * f); }; mix(pos, 3); mix(nor, 3); mix(uv, 2); far.push(far[a] + (far[b] - far[a]) * f); cutAt.push(0); const m = new Map(); for (const [q, w] of [[a, 1 - f], [b, f]]) for (let e = 0; e < 4; e++) m.set(ji[q * 4 + e], (m.get(ji[q * 4 + e]) || 0) + jw[q * 4 + e] * w); const [J, Q] = four(m); ji.push(...J); jw.push(...Q); return k; };
  const lay = q => { const on = q.map(k => cutAt[k] > 0), n = on.filter(Boolean).length; if (n === 3) return idx.push(...q); if (!n) return; const s = n === 1 ? on.indexOf(true) : on.indexOf(false), a = q[s], b = q[(s + 1) % 3], c = q[(s + 2) % 3]; if (n === 1) idx.push(a, mid(a, b), mid(a, c)); else idx.push(mid(a, b), b, c, mid(a, b), c, mid(a, c)); };
  for (let t = 0; t < ix.length; t += 3) {
    const T = [ix[t], ix[t + 1], ix[t + 2]], q = T.map(i => part[i]), arm = q.filter(x => x === 2 || x === 3).length;
    if (arm && bare && T.some((i, k) => (q[k] === 2 || q[k] === 3) && along(i, arms[q[k] === 2 ? 'L' : 'R']) > 0.2)) continue;
    if (arm >= 2 && !bare) { const kind = q.includes(2) ? 1 : 2, A = arms[kind === 1 ? 'L' : 'R']; if (!sl || whole[T[0]] !== A.whole || Math.min(...T.map(i => along(i, A))) > sl) continue; lay(T.map(i => put(i, kind, 0))); continue; }
    if (whole[T[0]] !== fit.trunk || q.some((x, k) => x === 4 && !fit.haunch && !q.includes(1) || x === 0 && !fit.neck(T[k]))) continue; // where the body goes over into a leg the hem goes on
    const Y = T.map(i => p.getY(i) * 2.2); if (Math.min(...Y) > neck || Math.max(...Y) < y0) continue;
    const u = T.map(U), span = Math.max(...u) - Math.min(...u) > 0.5; lay(T.map((i, k) => put(i, 0, span && u[k] < 0.5 ? 1 : 0)));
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
    sleeve(col, cuff, k = 0.16, root) { const y = h + 3; c.fillStyle = col; c.fillRect(0, y, W * 0.84, H - y); if (root) { c.fillStyle = root; c.fillRect(0, y, W * 0.3, H - y); c.fillStyle = dark(root, 0.75); c.fillRect(W * 0.3, y, 7 * u, H - y); } c.fillStyle = cuff; c.fillRect(W * (0.82 - k), y, W * (k + 0.02), H - y); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(W * (0.82 - k) - 3 * u, y, 4 * u, H - y); }
  };
  return T;
}

/* ---------- small solid pieces, built looking along x ---------- */
function brim(L, c, r, up = 0.04) { lathe(L, [[0.001, -0.012], [r * 0.4, -0.014], [r * 0.68, -0.02], [r * 0.85, -0.02], [r * 1.01, up - 0.022], [r, up], [r * 0.85, 0.008], [r * 0.55, 0.018], [0.001, 0.02]], c); }
/* rim: how wide a hat is made where the head goes in; deep: how far down the head it sits; hem: the edge of an opening */
const SEAT = { finn: { deep: .72, lean: .03, z: .06 }, wommy: { deep: .66, lean: .1, z: .02 }, paddy: { over: 1 } }; // before the fin; between the ears; the band above the ears
const hatOf = (L, rim, deep, hem) => Object.assign(L, { rim, deep, hem });
export const HATS = {
  fedora(c, band, r = 0.46) { const L = []; brim(L, c, r); lathe(L, [[r * 0.62, 0], [r * 0.61, 0.1], [r * 0.56, 0.22], [r * 0.46, 0.29], [r * 0.2, 0.25], [0.001, 0.24]], c, [0, 0, 0], [1.08, 1, 0.94]); lathe(L, [[r * 0.62, 0.015], [r * 0.645, 0.02], [r * 0.64, 0.085], [r * 0.613, 0.09]], band, [0, 0, 0], [1.08, 1, 0.94]); return Object.assign(hatOf(L, r * 0.6, 0.19, dark(c, 0.8)), { lift: 0.018, over: 0.022 }); },
  bowler(c, band, r = 0.34) { const L = []; lathe(L, [[r, 0], [r * 1.02, 0.08], [r * 0.95, 0.2], [r * 0.7, 0.31], [r * 0.35, 0.35], [0.001, 0.355]], c); P(L, new THREE.TorusGeometry(r * 1.12, 0.045, 10, 36), c, [0, 0.01, 0], [HP, 0, 0]); lathe(L, [[r * 0.98, 0.03], [r * 1.05, 0.035], [r * 1.05, 0.095], [r * 0.98, 0.1]], band); return Object.assign(hatOf(L, r * 0.97, 0.2, dark(c, 0.8)), { over: 0.04 }); },
  boater(c, band, r = 0.42) { const L = []; brim(L, c, r, 0.012); lathe(L, [[r * 0.64, 0], [r * 0.64, 0.17], [r * 0.6, 0.185], [0.001, 0.185]], c); lathe(L, [[r * 0.62, 0.02], [r * 0.67, 0.022], [r * 0.67, 0.09], [r * 0.62, 0.092]], band); return hatOf(L, r * 0.62, 0.14, dark(c, 0.82)); },
  cap(c, peak, btn, r = 0.4) { const L = []; P(L, S(r, 30, 18), c, [0, 0.03, 0], [0, 0, 0.06], [1.05, 0.46, 1]); P(L, S(r * 0.62, 24, 12), peak, [r * 0.8, -0.03, 0], [0, 0, -0.28], [0.95, 0.13, 1.1]); P(L, S(0.045, 12, 8), btn, [0, 0.03 + r * 0.46, 0], [0, 0, 0], [1, 0.6, 1]); L.low = true; return hatOf(L, r * 0.96, 0.16, dark(c, 0.8)); },
  beret(c, r = 0.42) { const L = []; P(L, S(r, 30, 18), c, [0, 0.06, 0], [0, 0, 0], [1, 0.36, 1]); P(L, new THREE.TorusGeometry(r * 0.72, 0.035, 8, 30), dark(c, 0.8), [0, -0.03, 0], [HP, 0, 0]); rod(L, [0, 0.18, 0], [0.02, 0.27, 0], 0.022, c, 0.018, 8); return L; },
  baker(c, band, r = 0.2) { const L = []; lathe(L, [[r, 0], [r * 1.02, 0.15], [0.001, 0.16]], band); for (let i = 0; i < 6; i++) P(L, S(r * 0.62, 16, 12), c, [Math.cos(i / 6 * TAU) * r * 0.72, 0.23, Math.sin(i / 6 * TAU) * r * 0.72]); P(L, S(r * 0.85, 16, 12), c, [0, 0.27, 0]); return hatOf(L, r * 0.98, 0.12, dark(c, 0.9)); },
  sou(c, band, r = 0.4) { const L = []; lathe(L, [[r * 1.18, -0.06], [r * 1.12, -0.03], [r * 0.82, 0.03], [r * 0.76, 0.12], [r * 0.6, 0.24], [r * 0.3, 0.3], [0.001, 0.31]], c, [-0.02, 0, 0], [1.05, 1, 1]); lathe(L, [[r * 0.8, 0.035], [r * 0.84, 0.04], [r * 0.81, 0.09], [r * 0.76, 0.095]], band, [-0.02, 0, 0], [1.05, 1, 1]); return hatOf(L, r * 0.76, 0.18, dark(c, 0.82)); }
};
const bow = (c, knot, k = 1) => { const L = []; for (const s of [1, -1]) P(L, new THREE.ConeGeometry(0.1 * k, 0.2 * k, 18), c, [0, 0, 0.1 * k * s], [HP * -s, 0, 0], [0.45, 1, 1]); P(L, S(0.045 * k, 12, 10), knot, [0.012, 0, 0]); return L; };
export const flower = (L, at, c, r = 0.05) => { for (let i = 0; i < 5; i++) P(L, S(r * 0.62, 10, 8), c, [at[0] + Math.cos(i / 5 * TAU) * r * 0.75, at[1], at[2] + Math.sin(i / 5 * TAU) * r * 0.75], [0, 0, 0], [1, 0.55, 1]); P(L, S(r * 0.42, 10, 8), '#f2a93b', [at[0], at[1] + r * 0.25, at[2]]); };

/* A hat is as wide as the head asks for, like the ones on the character sheets, and sits down on it; where a fin or an ear comes through, it
   has an opening (through() in characters3d-own.js), it isn't made smaller or pushed aside (the owner, 26 Dec 2026) */
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/* ---------- putting things on ---------- */
function tailor(C, fit, kit) {
  const made = [], B = C.bones, at = n => B[n].getWorldPosition(V(0, 0, 0));
  /* what grows out of the head comes through */
  const cuts = [], open = (g, o) => { cuts.push([g, o]); return g; };      // cut once all is on (dressing), one after the other
  const cutOne = function* (m, o) { const M = new THREE.Matrix4().copy(C.root.matrixWorld).invert().multiply(m.matrixWorld), q = m.geometry.clone().applyMatrix4(M), S = shellOf(m, M), r = yield* opening(C, q, { both: !!S, shell: S, hem: o.hem || m.geometry.userData.hem, to: o.to || { fin: [[0, -0.2, 0], [0, 0, -0.4]], ear: [[0, -0.3, 0], [0.25, 0, 0]] } }); if (r !== q) { if (S) lining(m, S); r.applyMatrix4(M.invert()); r.computeBoundingSphere(); m.geometry.dispose(); m.geometry = r; } else q.dispose(); }, cut = function* () { for (const [g, o] of cuts) { C.root.updateMatrixWorld(true); const l = []; g.traverse(m => { if (m.isMesh) l.push(m); }); for (const m of l) { yield* cutOne(m, o); yield; } } };
  /* behind an opening one sees a dark lining, never through an empty hat to the other side */
  const lining = (m, S) => { const u = m.geometry.userData, L = [], n = 20, roof = S.roof * 0.95, pts = [], wide = y => { const k = clamp((y - S.y0) / (S.y1 - S.y0) * S.nk, 0, S.nk), a = Math.floor(k), b = Math.min(S.nk, a + 1), low = c => { let r = 9; for (let i = 0; i < S.na; i++) r = Math.min(r, S.r[c * S.na + i]); return r; }; return low(a) + (low(b) - low(a)) * (k - a); }; for (let k = 0; k <= n; k++) { const y = roof * k / n; pts.push([Math.max(0.001, Math.min(wide(y), wide(y / 0.95)) * 0.89), y]); } pts.push([0.001, roof]); lathe(L, pts, dark(u.hem, 0.2)); const g = new THREE.Mesh(merge(L), m.material); g.name = 'lining'; g.position.copy(m.position); g.rotation.copy(m.rotation); g.scale.copy(m.scale); m.parent.add(g); made.push(() => g.geometry.dispose()); };
  /* a hat's outermost surface without its brim, as a table: r by direction and height */
  const shellOf = (m, M) => { const u = m.geometry.userData; if (!u.rim) return null; const g = m.geometry, p = g.attributes.position, I = g.index ? g.index.array : null, n = I ? I.length : p.count, na = 72, nk = 22, most = u.rim * u.most, y0 = u.foot ?? 0.03; let y1 = 0, roof = 9; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); if (r < u.rim * 1.02) y1 = Math.max(y1, p.getY(i)); } for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < 0.02 && p.getY(i) > y1 * 0.6) roof = Math.min(roof, p.getY(i)); roof = Math.min(roof, y1); y1 -= 0.004;
    const r = new Float32Array(na * (nk + 1)); for (let t = 0; t < n; t += 3) for (let e = 0; e < 3; e++) { const i = I ? I[t + e] : t + e, j = I ? I[t + (e + 1) % 3] : t + (e + 1) % 3, a = p.getY(i), b = p.getY(j); if (a === b) continue; const k0 = Math.max(0, Math.ceil((Math.min(a, b) - y0) / (y1 - y0) * nk)), k1 = Math.min(nk, Math.floor((Math.max(a, b) - y0) / (y1 - y0) * nk)); for (let k = k0; k <= k1; k++) { const f = (y0 + (y1 - y0) * k / nk - a) / (b - a), x = p.getX(i) + (p.getX(j) - p.getX(i)) * f, z = p.getZ(i) + (p.getZ(j) - p.getZ(i)) * f, q = Math.hypot(x, z); if (q > most) continue; const c = (Math.round(Math.atan2(x, z) / TAU * na) + na) % na, o = k * na + c; r[o] = Math.max(r[o], q); } }
    for (let k = 0; k <= nk; k++) { const row = Array.from({ length: na }, (_, a) => { let w = 0; for (let d = -4; d < 5; d++) w = Math.max(w, r[k * na + (a + d + na) % na]); return w; }); for (let a = 0; a < na; a++) { let q = 0; for (let d = -3; d < 4; d++) q += row[(a + d + na) % na]; r[k * na + a] = q / 7; } }
    const inv = M.clone().invert(), v = V(0, 0, 0); return { r, na, nk, y0, y1, roof, brim: q => { v.set(q[0], q[1], q[2]).applyMatrix4(inv); return Math.hypot(v.x, v.z) > u.rim * (u.most - 0.1); }, foot: q => { v.set(q[0], q[1], q[2]).applyMatrix4(inv); return v.y < 0.02 && Math.hypot(v.x, v.z) > u.rim * 0.97; }, at: (a, k) => { const w = (a % na) / na * TAU, q = r[k * na + a % na]; return V(Math.sin(w) * q, y0 + (y1 - y0) * k / nk, Math.cos(w) * q).applyMatrix4(M); } }; };
  const solid = L => { const g = merge(L), m = new THREE.Mesh(g, kit.cloth); g.userData.hem = L.hem; g.userData.rim = L.rim; g.userData.most = L.most || 1.2; g.userData.foot = L.foot; m.castShadow = m.receiveShadow = !kit.light; made.push(() => m.geometry.dispose()); return m; };
  const T = {
    C, fit, kit, made, cut, thick: 0, later: [], onHead: [], onNeck: [], small: [], cloths: [], need: {},
    /* a piece fixed to a bone, at a point of the standing body; pieces are built looking along x */
    pin(bone, L, p, rot = [0, 0, 0], k = 1) { const m = solid(L), g = new THREE.Group(), q = new THREE.Group(); q.rotation.y = -HP; m.rotation.set(...rot); m.scale.setScalar(k); q.add(m); g.add(q); g.position.copy(p).sub(at(bone)); B[bone].add(g); (bone === 'head' ? T.onHead : T.small).push(g); return g; },
    neck(g) { T.small = T.small.filter(x => x !== g); T.onNeck.push(g); return g; },
    hat(L, up = 0, o = {}) {
      const s = C.info.sockets.hat[1], h = C.info.head, wide = L.rim; if (!wide) return open(T.pin('head', L, V((o.side || 0), s[1] + up, s[2] + (o.z || 0)), [o.roll || 0, 0, o.nod ?? -0.1], o.r || 1), o);
      /* the line round the head where its rim lies: a little higher in front, clear of the brows */
      const seat = SEAT[C.id] || {}, lean = o.lean ?? seat.lean ?? 0.13, c = V(0, h.top - (o.deep ?? L.deep) * (L.low ? 1 : seat.deep || 1), (h.front + h.back) / 2), N = 24, t = around(T, c, Array.from({ length: N }, (_, i) => { const a = i / N * TAU; return V(Math.sin(a), Math.sin(lean) * Math.cos(a), Math.cos(lean) * Math.cos(a)); })), at = i => t[i % N], fw = (at(0) + at(12)) / 2, sw = (at(5) + at(6) + at(7) + at(17) + at(18) + at(19)) / 6;
      const g = T.pin('head', L, V((o.side || 0), c.y + Math.sin(lean) * (at(0) - at(12)) / 2 + (L.lift || 0) + (seat.over ? L.over || 0 : 0), c.z + (at(0) - at(12)) / 2 * Math.cos(lean) + (seat.z || 0)), [o.roll || 0, 0, lean]), k = [(fw + 0.016) / wide, 1, (sw + 0.016) / wide]; k[1] = o.tall || Math.max(1, Math.min(1.35, (k[0] + k[2]) / 2)); g.traverse(m => { if (m.isMesh) m.scale.set(...k); }); return open(g, o);
    },
    /* a band of cloth round the body at one height */
    ring(v, r, col, o = {}) { const a0 = o.from ?? -180, a1 = o.to ?? 180, full = a1 - a0 >= 360, N = 30, pts = []; for (let i = 0; i < (full ? N : N + 1); i++) { const q = fit.at(v + (o.dip || 0) * Math.pow(Math.max(0, Math.cos((a0 + (a1 - a0) * i / N) / 360 * TAU)), 2), a0 + (a1 - a0) * i / N, o.out ?? 0.03); pts.push(q); } const L = []; P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, full), 60, r, 10, full), col); const m = solid(L), g = new THREE.Group(), b = o.bone || 'chest'; if (o.flat) m.scale.y = 1; g.add(m); g.position.copy(at(b)).negate(); B[b].add(g); T.onNeck.push(g); return g; },
    front(L, v, out = 0.05, o = {}) { return T.pin(o.bone || 'chest', L, fit.at(v, o.deg || 0, out), o.rot, o.k); },
    /* something that hangs in front of the chest hangs on something: a strap from its two sides up over the shoulders and round the neck */
    hung(L, v, out, k, col, half) {
      const o = fit.at(v, 0, out), q = [[half, v, 0]]; for (const [d, w] of [[40, (v + 0.985) / 2], [72, 0.965], [110, 0.985], [150, 0.985], [180, 0.985]]) q.push([null, w, d]); const p = q.map(([x, w, d]) => x !== null ? V(x, o.y, o.z - 0.02) : fit.at(w, d, 0.06)), all = [...p, ...p.slice(0, -1).reverse().map(a => V(-a.x, a.y, a.z))];
      P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(all.map(a => V((a.z - o.z) / k, (a.y - o.y) / k, -a.x / k)), false, 'centripetal'), kit.light ? 40 : 80, 0.014 / k, 6), col); return T.front(L, v, out, { k });
    },
    bow(c, knot, v = 0.95, k = 1) { return T.neck(T.front(bow(c, knot, k), v, 0.07)); },
    tie(c, v = 0.96) { const L = []; P(L, S(0.055, 12, 10), c, [0, 0, 0], [0, 0, 0], [0.7, 0.9, 1]); const o = fit.at(v, 0, 0.055); for (let i = 1; i <= 26; i++) { const f = i / 26, q = fit.at(v - f * 0.5, 0, 0), a = fit.at(v - f * 0.5 - 0.05, 0, 0), b = fit.at(v - f * 0.5 + 0.05, 0, 0); q.z = (q.z + a.z + b.z) / 3 + 0.055; P(L, S(f > 0.93 ? 0.05 : 0.028 + f * 0.036, 12, 8), c, [q.z - o.z, q.y - o.y, 0], [0, 0, 0], [0.4, 0.8, 1]); } return T.neck(T.pin('chest', L, o)); },
    /* loose cloth that hangs down from the neck: it lies on the chest as the chest goes, over whatever is worn there, with a turned edge.
       from, len: heights in the body's own size; half(f): half its width, col(f): its colour, f from 0 (the top) to 1 */
    drape(v, deg, from, len, half, col, wave = 0.01) {
      const h = fit.y1 - fit.y0, r0 = fit.at(v, deg), r1 = fit.at(v - 0.2, deg), out = T.thick + 0.02, R0 = Math.max(Math.hypot(r0.x, r0.z), Math.hypot(r1.x, r1.z)), NU = kit.light ? 8 : 16, NT = kit.light ? 10 : 20, L = [], r = (w, d) => { const k = clamp(w, 0, 1) * 21, i = Math.floor(k), q = j => { const b = fit.at(Math.min(j, 21) / 21, d); return Math.hypot(b.x, b.z); }; return q(i) + (q(i + 1) - q(i)) * (k - i); };
      const spot = (f, u) => { const e = clamp(u / NU, 0, 1) * 2 - 1, w = v - (from + len * Math.min(f, 1)) / h, d = deg + e * half(Math.min(f, 1)) / R0 / TAU * 360, R = Math.max(r(w, d), r(w + 0.03, d), r(w - 0.03, d)) + out + wave * (1 + Math.cos(e * 7)) * (1 - f) - (u < 0 || u > NU || f > 1 ? 0.05 : 0), a = d / 360 * TAU; return V(Math.sin(a) * R, fit.y0 + w * h, Math.cos(a) * R); };
      for (let t = 0; t <= NT; t++) for (let u = -1; u <= NU; u++) { const f = t / NT, g = (t + 1) / NT, q = [spot(f, u), spot(g, u), spot(f, u + 1), spot(g, u + 1)], pos = [], nor = []; const nn = (f, u) => { const k = clamp(u, 0.6, NU - 0.6), i = clamp(f, 0.03, 0.97), x = spot(i, k + 0.5).sub(spot(i, k - 0.5)).normalize(), y = spot(i - 0.02, k).sub(spot(i + 0.02, k)).normalize(), n = x.clone().cross(y); if (u < 0 || u > NU) n.addScaledVector(x, u < 0 ? -2 : 2); if (f > 1) n.addScaledVector(y, -2); return n.normalize(); }, n = [nn(f, u), nn(g, u), nn(f, u + 1), nn(g, u + 1)]; for (const i of [0, 1, 2, 2, 1, 3]) { pos.push(q[i].x, q[i].y, q[i].z); nor.push(n[i].x, n[i].y, n[i].z); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); L.push({ g: G, col: col(Math.min((f + g) / 2, 0.99)) }); }
      const m = solid(L), g = new THREE.Group(); g.add(m); g.position.copy(at('chest')).negate(); B.chest.add(g); T.onNeck.push(g); return g;
    },
    /* a neckerchief: a roll round the neck and the corner of the cloth */
    kerchief(c, v = 0.96) { T.drape(v, 0, 0.035, 0.25, f => 0.175 * Math.pow(1 - f, 0.85) + 0.012, () => c); return T.ring(v, 0.055, c, { out: 0.02 }); },
    /* painted cloth over the trunk and arms */
    wear(paint, o = {}) {
      T.thick = Math.max(T.thick, (o.off || 0.03) + (o.flare || 0) * 0.3);
      const W = kit.light ? 512 : 1024, H = W * 0.56, g = cloth(C, fit, o), tex = canvasTex(W, H, c => { const p = painter(c, W, H); paint(p); p.weave(C.id.length * 7 + C.id.charCodeAt(0)); c.clearRect(W * 0.84, H * TRUNK, W, H); }); tex.wrapS = THREE.RepeatWrapping;
      const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide })); m.name = 'the clothes'; m.userData.thin = true; m.bind(C.skeleton, new THREE.Matrix4()); m.castShadow = m.receiveShadow = !kit.light; m.frustumCulled = false; C.root.add(m); T.cloths.push(m); if (fit.extra.length) tuck(m, [], fit.extra); made.push(() => { g.dispose(); tex.dispose(); m.material.dispose(); }); return m;
    }
  };
  return T;
}
export const wingy = C => C.info.kind === 'wings' || C.info.kind === 'fins';
/* the cuts most outfits start from */
export function coat(T, o) { T.wear(p => { p.all(o.c); if (o.on) o.on(p); p.hem(o.edge, 0, 0.035); p.open(o.top ?? 34, o.bottom ?? 22, o.edge); p.lapel(o.lapel || o.edge, o.edge); if (o.btn) for (const v of [0.46, 0.3, 0.14]) { p.button((o.bottom ?? 22) + 13, v, o.btn); p.button(-(o.bottom ?? 22) - 13, v, o.btn); } if (o.belt) p.belt(o.belt, o.buckle); p.sleeve(o.c, o.cuff || (wingy(T.C) ? dark(o.c, 0.9) : o.edge)); }, { cut: o.cut, sleeve: o.sleeve ?? (wingy(T.C) ? 0.42 : 0.66), off: o.off || 0.045, flare: 0.03 }); }
export function vest(T, o) { const gap = T.C.id === 'lumi' ? 9 : 3; /* clear of the crease in the turtle's belly plates, which tore the edge */ T.wear(p => { p.all(o.c); if (o.on) o.on(p); p.open(26, gap, o.edge); if (o.side) for (const s of [1, -1]) { p.shape([[s * o.side, -0.02], [s * (o.side + 4), 0.6], [s * (o.side - 8), 1.02], [s * 130, 1.02], [s * 130, -0.02]], o.shirt); p.line([[s * o.side, 0], [s * (o.side + 4), 0.6], [s * (o.side - 8), 1]], o.edge, 7); } p.hem(o.edge, 0, 0.03); if (o.span) { p.c.save(); p.c.globalCompositeOperation = 'destination-out'; p.c.fillRect(0, 0, p.X(-o.span), 9999); p.c.fillRect(p.X(o.span), 0, 9999, 9999); p.c.restore(); for (const s of [1, -1]) p.line([[s * (o.span - 1.5), 0], [s * (o.span - 1.5), 1]], o.edge, 7); } if (o.btn) for (const v of [0.56, 0.4, 0.24, 0.08]) p.button(gap + 4, v, o.btn, 11); for (const s of [1, -1]) p.pocket(s * 42, 0.32, 26, 0.03, dark(o.c, 0.85), o.edge); p.sleeve(o.shirt || o.c, o.cuff || o.edge, 0.16, o.shirt && !o.side ? o.c : null); }, { sleeve: o.shirt ? (wingy(T.C) ? 0.36 : 0.5) : 0, off: 0.042 }); }
export function shirt(T, o) { T.wear(p => { p.all(o.c); if (o.on) o.on(p); p.sleeve(o.sleeve || o.c, o.cuff || dark(o.c, 0.8)); }, { sleeve: o.len ?? (wingy(T.C) ? 0.36 : 0.55), off: 0.036 }); }
export const only = (span, edge) => p => { p.c.save(); p.c.globalCompositeOperation = 'destination-out'; p.c.fillRect(0, 0, p.X(-span), p.Y(0) + 4); p.c.fillRect(p.X(span), 0, 9999, p.Y(0) + 4); p.c.restore(); for (const s of [1, -1]) p.line([[s * (span - 1.5), 0], [s * (span - 1.5), 1]], edge, 7); };

/* a jumper: rows of a knitted pattern across the chest */
export function knit(T, o) { T.wear(p => { p.all(o.c); const c = p.c, U = 1024 * p.u, zig = (v, a, n, col, w) => { const l = []; for (let i = 0; i <= n * 2; i++) l.push([-180 + i * 180 / n, v + (i % 2 ? a : -a)]); p.line(l, col, w); };
    if (o.pat === 'stripe') for (let v = 0.12; v < 0.9; v += 0.2) { p.all(o.c2, v, v + 0.07); }
    else if (o.pat === 'snow') { p.all(o.c2, 0.6, 0.63); p.all(o.c2, 0.28, 0.31); for (let d = -180; d <= 180; d += 30) for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, r = 22 * p.u; c.strokeStyle = o.c2; c.lineWidth = 6 * p.u; c.beginPath(); c.moveTo(p.X(d) - Math.cos(a) * r, p.Y(0.455) - Math.sin(a) * r); c.lineTo(p.X(d) + Math.cos(a) * r, p.Y(0.455) + Math.sin(a) * r); c.stroke(); } zig(0.72, 0.03, 18, o.c2, 7); zig(0.19, 0.03, 18, o.c2, 7); }
    else if (o.pat === 'tree') { p.all(o.c2, 0.3, 0.33); for (let d = -168; d < 180; d += 28) p.shape([[d - 9, 0.36], [d, 0.62], [d + 9, 0.36]], o.c2); zig(0.72, 0.025, 20, o.c2, 7); }
    else for (let d = -180; d <= 180; d += 30) { p.shape([[d - 12, 0.45], [d, 0.62], [d + 12, 0.45], [d, 0.28]], o.c2); p.shape([[d - 6, 0.45], [d, 0.535], [d + 6, 0.45], [d, 0.365]], o.cuff); }
    if (o.on) o.on(p); p.hem(o.cuff, 0, 0.07); p.hem(o.cuff, 0.93, 0.08); p.sleeve(o.c, o.cuff); }, { sleeve: wingy(T.C) ? 0.42 : 0.66, off: 0.046, cut: o.cut }); }
/* a scarf wound round the neck, one end hanging */
export function scarf(T, c, c2, v = 0.95) { T.ring(v, 0.075, c, { out: 0.02 }); T.ring(v - 0.045, 0.065, dark(c, 0.92), { out: 0.045 }); return T.drape(v, 28, 0.07, 0.36, f => 0.072 + 0.018 * f, f => Math.floor(f * 6.99) % 2 ? c2 : c, 0.006); }
/* a long gown with a band down each side of the front */
export function robe(T, o) { T.wear(p => { p.all(o.c); p.open(16, 4, o.edge); for (const s of [1, -1]) p.shape([[s * 4, -0.02], [s * 13, -0.02], [s * 27, 1.02], [s * 16, 1.02]], o.edge); p.hem(o.edge, 0, 0.05); if (o.on) o.on(p); p.sleeve(o.c, o.edge); }, { sleeve: wingy(T.C) ? 0.42 : 0.72, off: 0.05, flare: 0.07, cut: o.cut }); }
/* a lamp on a strap round the brow */
export function lampHat(T, metal, strap) { const L = [], h = T.C.info.head, b = strapped(T, L, h.top - 0.15, 0.034, strap); P(L, new THREE.CylinderGeometry(0.1, 0.08, 0.09, 18), metal, [b.x + 0.05, 0.02, 0], [0, 0, HP]); P(L, S(0.075, 14, 10), '#fff6cf', [b.x + 0.095, 0.02, 0], [0, 0, 0], [0.4, 1, 1]); return T.pin('head', L, b.o, [0, 0, LEAN]); }
/* the scholar's square cap */
export function mortar(T, c, tassel) { const L = [], r = 0.22; lathe(L, [[r, -0.02], [r * 1.02, 0.1], [0.001, 0.12]], c); P(L, RB(0.56, 0.035, 0.56, 0.012), c, [0, 0.14, 0], [0, 0.78, 0]); P(L, S(0.03, 10, 8), tassel, [0, 0.17, 0]); rod(L, [0, 0.165, 0], [0.2, 0.165, 0.26], 0.012, tassel, 0.012, 6); rod(L, [0.2, 0.165, 0.26], [0.2, 0.0, 0.27], 0.012, tassel, 0.03, 6); return T.hat(L, -0.02); }

/* for the cold: a quilted jacket, a bobble hat, ear muffs, goggles pushed up */
export function puffer(T, o) { T.wear(p => { p.all(o.c); p.all(o.c2, 0.66, 0.8); for (let v = 0.12; v < 1; v += 0.135) p.line([[-181, v], [181, v]], dark(o.c, 0.72), 7); p.line([[0, 0], [0, 1]], o.edge, 12); p.button(0, 0.93, o.edge, 12); for (const s of [1, -1]) p.line([[s * 34, 0.36], [s * 52, 0.18]], o.edge, 8); p.hem(o.edge, 0, 0.05); p.hem(o.edge, 0.93, 0.08); p.sleeve(o.c, o.edge); }, { sleeve: wingy(T.C) ? 0.42 : 0.68, off: 0.062, flare: 0.02, cut: o.cut }); }
export function beanie(T, c, band, pom, r = 0.32, o = {}) { const L = []; lathe(L, [[r * 1.0, 0.02], [r * 1.0, 0.14], [r * 0.82, 0.27], [r * 0.45, 0.36], [0.001, 0.385]], v => new THREE.Color(Math.floor((Math.atan2(v.z, v.x) + 4) * 7) % 2 ? c : dark(c, 0.86))); lathe(L, [[r * 0.96, -0.05], [r * 1.09, -0.04], [r * 1.1, 0.07], [r * 0.98, 0.08]], band); P(L, S(r * 0.34, 16, 12), pom, [0, 0.42, 0]); return T.hat(Object.assign(hatOf(L, r * 0.95, 0.23, dark(band, 0.86)), { foot: -0.036 }), 0, o); }
export function muffs(T, c, bar) { return overHead(T, { c, bar }); }
/* a bow over the head from ear to ear with a pad on each side, on the skin all the way; a microphone before the mouth on a thin arm */
export function overHead(T, { c, bar, r = 0.13, w = 0.028, back = 0, down = 0.39, mic }) {
  const h = T.C.info.head, L = [], o = V(0, h.top - down, (h.front + h.back) / 2 - back), A = Array.from({ length: 25 }, (_, i) => i / 24 * Math.PI), t = around(T, o, A.map(a => V(-Math.cos(a), Math.sin(a), 0))), q = A.map((a, i) => [-Math.cos(a) * (t[i] + w * 0.7), Math.sin(a) * (t[i] + w * 0.7)]);
  P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(taut(q).map(([z, u]) => V(0, u, z)), false, 'centripetal'), 40, w, 8), bar); for (const k of [1, -1]) P(L, S(r, 18, 12), c, [0, 0, k * (t[0] + 0.03)], [0, 0, 0], [1, 1, 0.6]);
  if (mic) { const p = []; for (let i = 0; i <= 8; i++) { const f = i / 8, a = (92 - 50 * f) / 360 * TAU, y = -0.05 - 0.17 * f, t = (leaves(T, V(0, o.y + y, o.z), V(-Math.sin(a), 0, Math.cos(a))) ?? h.w) + 0.03 + 0.03 * f; p.push(V(Math.cos(a) * t, y, Math.sin(a) * t)); } P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, 0.014, 6), mic); P(L, S(0.045, 10, 8), mic, p[8].toArray()); }
  return T.pin('head', L, o);
}
export function goggles(T, strap, glass, dy = 0) { const L = [], h = T.C.info.head, b = strapped(T, L, h.top - 0.15 + dy, 0.036, strap); P(L, RB(0.09, 0.17, 0.44, 0.045), dark(strap, 0.7), [b.x + 0.012, 0.03, 0], [0, 0, 0.2]); P(L, RB(0.05, 0.12, 0.37, 0.025), glass, [b.x + 0.052, 0.035, 0], [0, 0, 0.2]); return T.pin('head', L, b.o, [0, 0, LEAN]); }

/* for a journey: a captain's cap, a bell hop's round cap, a nightcap with a bobble */
export function peaked(T, c, band, badge, r = 0.32, o = {}) { const L = []; lathe(L, [[r * 0.94, 0], [r * 0.95, 0.09], [r * 1.22, 0.17], [r * 1.18, 0.21], [0.001, 0.23]], c); lathe(L, [[r * 0.93, -0.01], [r * 0.99, 0], [r * 0.99, 0.09], [r * 0.93, 0.1]], band); P(L, S(r * 0.6, 22, 12), dark(band, 0.6), [r * 0.8, -0.01, 0], [0, 0, -0.32], [0.95, 0.12, 1.15]); P(L, S(0.05, 12, 8), badge, [r * 1.02, 0.09, 0], [0, 0, 0], [0.4, 1.2, 1]); return T.hat(Object.assign(hatOf(L, r * 0.93, 0.15, dark(c, 0.86)), { most: 1.36, foot: -0.004 }), 0, o); }
export function pillbox(T, c, band) { const L = [], r = 0.2; lathe(L, [[r, 0], [r * 1.02, 0.17], [r * 0.9, 0.2], [0.001, 0.2]], c); lathe(L, [[r * 0.98, 0], [r * 1.05, 0.005], [r * 1.05, 0.045], [r * 0.98, 0.05]], band); P(L, S(0.035, 10, 8), band, [0, 0.22, 0]); return T.hat(L, -0.03, { side: -0.02, roll: 0.12 }); }
export function nightcap(T, c, band) { const L = [], r = 0.27, pts = []; lathe(L, [[r * 0.98, -0.02], [r * 1.1, 0], [r * 1.1, 0.08], [r * 0.98, 0.1]], band); lathe(L, [[r, 0.05], [r * 0.86, 0.17], [r * 0.5, 0.29], [0.06, 0.36], [0.001, 0.37]], c); for (const [x, y, z] of [[0, 0.32, 0], [0, 0.42, 0.08], [0, 0.4, 0.22], [0, 0.26, 0.33], [0, 0.12, 0.37]]) pts.push(V(x, y, z)); P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.065, 10), c); P(L, S(0.085, 14, 10), band, [0, 0.06, 0.375]); return T.hat(Object.assign(hatOf(L, r * 0.97, 0.19, dark(band, 0.86)), { foot: -0.008 })); }

/* a soft hat with a sloping brim, for the woods and for the sun */
export function bucket(c, band, r = 0.32) { const L = []; lathe(L, [[r * 1.34, -0.09], [r * 1.36, -0.07], [r * 0.96, 0.02], [r * 0.92, 0.13], [r * 0.82, 0.21], [r * 0.5, 0.235], [0.001, 0.24]], c); lathe(L, [[r * 0.94, 0.02], [r * 1.0, 0.025], [r * 0.97, 0.075], [r * 0.9, 0.08]], band); return Object.assign(hatOf(L, r * 0.92, 0.18, dark(c, 0.82)), { lift: 0.035, over: 0.04 }); }

/* ---------- the outfits: the place, seen through each character ---------- */
export const WEAR = {}; // filled by places.js, each place brings its own ten
/* ---------- what sits on a face is measured on the skin itself ---------- */
/* the head without ears and crest, and how far out its skin is along a line: from there everything on it is laid. An oval used to
   stand for the head: glasses had no arms and floated beside it, a strap went in at the back */
function skull(T) {
  const C = T.C; if (C.entry.skull) return C.entry.skull; const G = C.mesh.geometry, p = G.attributes.position, si = G.attributes.skinIndex, N = C.skeleton.bones.map(b => b.name), I = G.index, on = i => /^(head|jaw)$/.test(N[si.getX(i)]), t = [];
  for (let i = 0; i < I.count; i += 3) { const q = [0, 1, 2].map(k => I.getX(i + k)); if (q.every(on)) for (const k of q) t.push(p.getX(k) * 2.2, p.getY(k) * 2.2, p.getZ(k) * 2.2); }
  return C.entry.skull = new Float32Array(t);
}
/* the last place where the line o + d t leaves the skin; null where it meets none */
export function leaves(T, o, d) {
  const t = skull(T); let best = null;
  for (let i = 0; i < t.length; i += 9) {
    const ax = t[i], ay = t[i + 1], az = t[i + 2], ux = t[i + 3] - ax, uy = t[i + 4] - ay, uz = t[i + 5] - az, vx = t[i + 6] - ax, vy = t[i + 7] - ay, vz = t[i + 8] - az, px = d.y * vz - d.z * vy, py = d.z * vx - d.x * vz, pz = d.x * vy - d.y * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue;
    const sx = o.x - ax, sy = o.y - ay, sz = o.z - az, a = (sx * px + sy * py + sz * pz) / det; if (a < -1e-4 || a > 1.0001) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, b = (d.x * qx + d.y * qy + d.z * qz) / det; if (b < -1e-4 || a + b > 1.0001) continue;
    const r = (vx * qx + vy * qy + vz * qz) / det; if (r > 0.02 && (best === null || r > best)) best = r;
  }
  return best;
}
/* the same for a row of lines; where an ear grows the skin has a hole, there it goes on evenly from one side of it to the other */
function around(T, o, D) { const t = D.map(d => leaves(T, o, d)), h = T.C.info.head.w * 0.7, ok = i => t[i] !== null && t[i] > h * 0.4; return t.map((v, i) => { if (ok(i)) return v; let a = i, b = i; while (a >= 0 && !ok(a)) a--; while (b < t.length && !ok(b)) b++; return a < 0 && b >= t.length ? T.C.info.head.w : a < 0 ? t[b] : b >= t.length ? t[a] : t[a] + (t[b] - t[a]) * (i - a) / (b - a); }); }
/* a thread pulled tight round some points of a level [a, b], from the first to the last: it goes from one to the next that stands out */
function taut(q) { const out = []; for (const p of q) { while (out.length > 1) { const [a, b] = out.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < 0) break; out.pop(); } out.push(p); } return out; }
/* a strap round the brow, a little higher in front: L gets it; where it is pinned, and how far in front of that the brow is */
const LEAN = 0.12;
function strapped(T, L, y, r, col) {
  const h = T.C.info.head, o = V(0, y, (h.front + h.back) / 2), N = 40, A = Array.from({ length: N + 1 }, (_, i) => Math.PI * (1 - i / N)), q = around(T, o, A.map(a => V(Math.sin(a), Math.sin(LEAN) * Math.cos(a), Math.cos(LEAN) * Math.cos(a)))).map((t, i) => [Math.cos(A[i]) * (t + r * 0.45), Math.sin(A[i]) * (t + r * 0.45)]);
  const half = taut(q), p = []; for (const [i, [x, z]] of half.entries()) { const n = half[i + 1], k = n ? Math.max(1, Math.round(Math.hypot(n[0] - x, n[1] - z) / 0.07)) : 1; for (let j = 0; j < k; j++) p.push(V(n ? x + (n[0] - x) * j / k : x, 0, n ? z + (n[1] - z) * j / k : z)); }
  P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...p, ...p.slice(1, -1).reverse().map(v => V(v.x, 0, -v.z))], true), 60, r, 8, true), col); return { o, x: q[N][0] };
}
/* the skin in front of an eye: the point furthest forward there, and which way it faces. Glasses used to stand beside the eye, level with the beak's tip */
function eyeSkin(T, side) {
  const f = T.C.info.face.eye, g = T.C.mesh.geometry, p = g.attributes.position, m = g.attributes.normal, r = Math.max(f.rx, f.ry) * 1.35, q = V(f.x * side, f.y, -9), n = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2.2, y = p.getY(i) * 2.2, z = p.getZ(i) * 2.2, d = Math.hypot(x - f.x * side, y - f.y); if (d < r && z > 0 && m.getZ(i) > 0) { if (d < r * 0.5) q.z = Math.max(q.z, z); n.x += m.getX(i); n.y += m.getY(i); n.z += m.getZ(i); } }
  n.normalize(); return { p: q.addScaledVector(n, 0.035), a: Math.atan2(n.x, n.z) };
}
/* two rings, the bridge, and an arm on each side: straight back to the widest place of the head, then along the skin to where an ear would be, its end a little down */
export function glasses(T, c) {
  const C = T.C, f = C.info.face.eye, h = C.info.head, r = Math.max(f.rx, f.ry) * 1.3, E = [1, -1].map(k => eyeSkin(T, k)), L = [], A = [], o = E[0].p.clone().setX(0), put = v => [v.z - o.z, v.y - o.y, -v.x], a = [0, 1].map(i => { const e = E[i], w = e.a * 0.6; P(L, new THREE.TorusGeometry(r, 0.014, 8, 34), c, [e.p.z - o.z, 0, -e.p.x], [0, HP + w, 0]); const k = i ? -1 : 1; return [e.p.z - o.z + Math.sin(w) * r * k, 0.02, -(e.p.x - k * Math.cos(w) * r)]; }); rod(L, a[0], a[1], 0.012, c);
  for (const [i, k] of [[0, 1], [1, -1]]) {
    const e = E[i], w = e.a * 0.6, y = f.y + 0.03, m = V(0, y, (h.front + h.back) / 2), hx = Math.abs(e.p.x + k * Math.cos(w) * r), hz = e.p.z - k * Math.sin(w) * r, turn = Array.from({ length: 36 }, (_, i) => (20 + i * 4) / 360 * TAU), row = dy => around(T, V(0, y + dy, m.z), turn.map(b => V(k * Math.sin(b), 0, Math.cos(b)))).map((t, j) => [Math.cos(turn[j]) * (t + 0.02) + m.z, Math.sin(turn[j]) * (t + 0.02)]);
    const q = [[hz, hx], ...row(0).slice(0, 22).filter(p => p[0] < hz - 0.03)], way = taut(q.map(([z, x]) => [-z, x])).map(([z, x]) => V(k * x, y, -z)); for (const [j, dy] of [[23, -0.025], [24, -0.07]]) { const [z, x] = row(dy)[j]; way.push(V(k * x, y + dy, z)); }
    P(A, S(0.02, 10, 8), c, put(way[0])); P(A, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(way.map(v => V(...put(v))), false, 'centripetal'), 40, 0.012, 7), c); P(A, S(0.0135, 8, 6), c, put(way[way.length - 1]));
  }
  const g = T.pin('head', L, o), arms = T.pin('head', A, o); T.onHead.pop(); arms.traverse(m => { m.userData.under = true; }); arms.position.set(0, 0, 0); g.add(arms); return g; // the arms go under a flower or a hat's brim, so nothing is taken off for them
}
/* one ring that rests on the skin round the eye, held by brow and cheek */
export function monocle(T) {
  const f = T.C.info.face.eye, L = [], r = Math.max(f.rx, f.ry) * 1.25, a0 = eyeSkin(T, 1).a, c = V(f.x, f.y, leaves(T, V(f.x, f.y, 0), V(0, 0, 1)) ?? 0); let best = null;
  for (let k = 0.2; k < 1.15; k += 0.1) { const a = a0 * k, n = V(Math.sin(a), 0, Math.cos(a)), t = Array.from({ length: 16 }, (_, i) => { const b = i / 16 * TAU, q = leaves(T, c.clone().add(V(n.z * Math.cos(b) * r, Math.sin(b) * r, -n.x * Math.cos(b) * r)).addScaledVector(n, -0.3), n); return q === null ? -0.3 : q - 0.3; }), up = Math.max(...t), off = up - Math.min(...t); if (!best || off < best.off) best = { off, up, a, n }; }
  P(L, new THREE.TorusGeometry(r, 0.016, 8, 34), '#e4b63c', [0, 0, 0], [0, HP + best.a, 0]); c.addScaledVector(best.n, best.up + 0.008); const g = T.pin('head', L, c), b = -1.65, at = c.clone().add(V(best.n.z * Math.cos(b) * r, Math.sin(b) * r, -best.n.x * Math.cos(b) * r)); T.later.push(() => { if (g.parent) chain(T, at); }); return g;
}
/* what tells a monocle from half a pair of glasses (the owner, 26 Dec 2026): a fine gold chain. It hangs from the ring down over the cheek to a
   button on the coat, in one soft loop, always outside of the skin, the coat and whatever is worn round the neck. It is one mesh of its own,
   carried by the head above and the chest below; in between it swings after every move. No picture and no program of its own: it is cloth, too */
function chain(T, from) {
  const C = T.C, fit = T.fit, B = C.bones, neck = B.neck.getWorldPosition(V(0, 0, 0)).y, deg = clamp(Math.atan2(from.x, from.z) / TAU * 360 * 1.75, C.info.kind === 'fins' ? 24 : 38, C.info.kind === 'fins' ? 27 : 48) /* a fin hangs right before the breast: its pin sits nearer to the buttons */, N = 72, K = 6, M = 96;
  /* how far out one has to stay, by height and direction: skin without the arms, and what is worn there */
  const skin = new Map(), key = (y, a) => Math.round(y / 0.03) * 1000 + Math.round(a / 0.07), add = (x, y, z, o, turn = 0) => { if (z < 0) return; const i = key(y, Math.atan2(x, z) + turn); skin.set(i, Math.max(skin.get(i) || 0, Math.hypot(x, z) + o)); }, p = C.mesh.geometry.attributes.position, si = C.mesh.geometry.attributes.skinIndex, names = C.skeleton.bones.map(b => b.name);
  for (let i = 0; i < p.count; i++) if (/^(head|jaw|neck|chest|hips|root)$/.test(names[si.getX(i)])) add(p.getX(i) * 2.2, p.getY(i) * 2.2, p.getZ(i) * 2.2, p.getY(i) * 2.2 < neck ? 0.075 : 0.028);
  for (const q of [C.own, ...C.acc, ...T.onNeck]) if (q && q.visible && q.parent) dots(q, v => { if (v.y < from.y - 0.1) for (const turn of [0, 0.07, 0.14, 0.21]) add(v.x, v.y, v.z, 0.04, turn); });      // a head that turns takes the chain along, over a bow tie's wing
  const clear = v => { let R = 0; const a = Math.atan2(v.x, v.z); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) R = Math.max(R, skin.get(key(v.y + i * 0.03, a + j * 0.07)) || 0); return R; };
  /* its lower end is fastened, too: a small round pin on the coat's breast, below whatever is worn round the neck there */
  const things = [C.own, ...C.acc, ...T.onNeck].filter(q => q && q.visible && q.parent && q.userData.spot !== 'head' && q.userData.spot !== 'ear'), worn = near(things, 0.09), cloths = C.root.children.filter(m => m.name === 'the clothes');
  /* on the cloth as it lies there, not a hand's breadth before it; where a life vest or a cape covers the whole breast, on top of that */
  const seat = (v, deg, over) => { const e = fit.at(v, deg, 0.022); let R = 0; const see = (x, y, z) => { if (Math.abs(y - e.y) < 0.05 && Math.abs(Math.atan2(x, z) / TAU * 360 - deg) < 9) R = Math.max(R, Math.hypot(x, z)); }; for (const m of cloths) { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) see(q.getX(i) * 2.2, q.getY(i) * 2.2, q.getZ(i) * 2.2); } if (over) for (const q of things) dots(q, p => see(p.x, p.y, p.z)); if (R) { const r = Math.hypot(e.x, e.z), k = (R + (over ? 0.03 : 0.008)) / r; e.x *= k; e.z *= k; } return e; };
  let end = null; for (const turn of [0, 8, 16, 24]) for (let v = 0.74; v > 0.38 && !end; v -= 0.03) { const e = seat(v, deg + turn); if (worn(e.x, e.y, e.z) > 0.055) end = e; } if (!end) end = seat(0.5, deg, true);
  const X = (a, b, k) => a + (b - a) * k;
  const way = new THREE.CatmullRomCurve3([from, V(from.x, from.y - 0.15, from.z), V(X(from.x, end.x, 0.12), X(from.y, end.y, 0.62), Math.max(from.z, end.z)), V(X(from.x, end.x, 0.42), X(from.y, end.y, 0.93), Math.max(from.z, end.z)), end], false, 'centripetal').getSpacedPoints(M);
  let out = way.map((v, i) => i < 3 || i > M - 6 ? 0 : Math.max(0, clear(v) - Math.hypot(v.x, v.z))); for (let n = 0; n < 10; n++) out = out.map((o, i) => i < 1 || i === M ? 0 : Math.max(o * 0.999, ((out[i - 1] ?? o) + o + (out[i + 1] ?? o)) / 3)); way.forEach((v, i) => { const r = Math.hypot(v.x, v.z); v.multiply(V((r + out[i]) / r, 1, (r + out[i]) / r)); });
  const curve = new THREE.CatmullRomCurve3(way), len = curve.getLength(), n = Math.round(T.kit.light ? N : N * 2), links = Math.round(len / 0.042), g = new THREE.TubeGeometry(curve, n, 1, T.kit.light ? 5 : K, false), P0 = g.attributes.position, uv = g.attributes.uv, J = new Uint16Array(P0.count * 4), W = new Float32Array(P0.count * 4);
  for (let i = 0; i < P0.count; i++) { const u = uv.getX(i), c = curve.getPointAt(clamp(u, 0, 1)), r = 0.0075 + 0.0065 * Math.abs(Math.sin(u * links * Math.PI)); P0.setXYZ(i, (c.x + (P0.getX(i) - c.x) * r) / 2.2, (c.y + (P0.getY(i) - c.y) * r) / 2.2, (c.z + (P0.getZ(i) - c.z) * r) / 2.2); const h = smooth((c.y - neck + 0.04) / 0.2), s = (1 - h) * smooth(u / 0.4) * smooth((1 - u) / 0.22); J.set([0, 1, 2, 0], i * 4); W.set([h, 1 - h - s, s, 0], i * 4); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.computeBoundingSphere();
  /* the swing: a weight on a spring that follows the middle of the chain, by the character's own clock */
  const way0 = way[Math.round(M * 0.6)].clone(), back = new THREE.Matrix4(), one = V(0, 0, 0), two = V(0, 0, 0), three = V(0, 0, 0), HANDS = 0.12;
  const sway = new THREE.Bone(), inv = b => C.skeleton.boneInverses[C.skeleton.bones.indexOf(b)], sk = new THREE.Skeleton([B.head, B.chest, sway], [inv(B.head), inv(B.chest), inv(B.chest).clone()]), mid = V(0, 0, 0), at = V(0, 0, 0), go = V(0, 0, 0), mine = way[Math.round(M * 0.6)].clone().sub(B.chest.getWorldPosition(V(0, 0, 0))), q = new THREE.Quaternion(); let last = null; sway.name = 'chain'; B.chest.add(sway);
  sk.update = function () {
    const now = C.now || 0, dt = last === null ? 9 : now - last; last = now; B.chest.updateWorldMatrix(true, false); mid.copy(mine).applyMatrix4(B.chest.matrixWorld);
    if (dt < 0 || dt > 0.4) { at.copy(mid); go.set(0, 0, 0); } else for (let t = dt; t > 1e-6; t -= 0.02) { const d = Math.min(t, 0.02); go.addScaledVector(mid, 90 * d).addScaledVector(at, -90 * d).multiplyScalar(1 - 5 * d); at.addScaledVector(go, d); }
    sway.position.copy(at).sub(mid).applyQuaternion(B.chest.getWorldQuaternion(q).invert()).clampLength(0, 0.055); sway.position.z = Math.max(0, sway.position.z);
    /* a hand that comes up before the breast shows the chain aside, to the middle, and never goes through it (30 Dec 2026: Finn's fin did, at every "I was a villager") */
    { const inv = back.copy(B.chest.matrixWorld).invert(), side = Math.sign(mine.x) || 1, S = side > 0 ? 'L' : 'R', a = one.setFromMatrixPosition(B['fore' + S].matrixWorld).applyMatrix4(inv), b = two.setFromMatrixPosition(B['hand' + S].matrixWorld).applyMatrix4(inv); b.addScaledVector(three.copy(b).sub(a).normalize(), 0.1); let push = 0;
      for (let i = 0; i <= 6; i++) { const p = three.copy(a).lerp(b, i / 6), h = p.y - mine.y; if (h < -0.16 || h > 0.3) continue; const z = Math.abs(p.z - mine.z); if (z > HANDS) continue; push = Math.max(push, Math.sqrt(HANDS * HANDS - z * z) - (p.x - mine.x) * side); }
      push = Math.min(push, 0.2); if (push > 0) { const r = Math.hypot(way0.x, way0.z), x = way0.x - side * push; sway.position.x -= side * push; sway.position.z += Math.max(0, Math.sqrt(Math.max(0, r * r - x * x)) - way0.z); } } // round the tummy, not into it
    sway.updateMatrixWorld(true); THREE.Skeleton.prototype.update.call(this);
  };
  const tex = canvasTex(8, 8, c => { c.fillStyle = '#e4b63c'; c.fillRect(0, 0, 8, 8); }), m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide }));
  m.bind(sk, new THREE.Matrix4()); m.castShadow = !T.kit.light; m.frustumCulled = false; m.name = 'chain'; C.root.add(m); const L = [], turn = Math.atan2(end.x, end.z); P(L, S(0.036, 18, 12), '#e4b63c', [0, 0, 0], [0, 0, 0], [0.42, 1, 1]); P(L, new THREE.TorusGeometry(0.03, 0.007, 6, 20), '#c08a1c', [0.011, 0, 0], [0, HP, 0]); P(L, S(0.014, 10, 8), '#fff1b8', [0.014, 0.004, 0]); T.pin('chest', L, end, [0, turn, 0]).name = 'pin';
  T.made.push(() => { g.dispose(); tex.dispose(); m.material.dispose(); sk.dispose(); });
}
export function visor(T, band, green) { const L = [], h = T.C.info.head, b = strapped(T, L, h.top - 0.15, 0.03, band); P(L, S(1, 26, 12), green, [b.x + 0.07, -0.01, 0], [0, 0, -0.3], [0.17, 0.022, 0.28]); return T.pin('head', L, b.o, [0, 0, LEAN]); }
export function crown(T) {
  const h = T.C.info.head, L = [], o = V(0, h.top - 0.15, (h.front + h.back) / 2 + 0.02), lean = 0.06;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), z = Math.sin(a); if (z < -0.26 && c > -0.3) continue; const t = (leaves(T, o, V(-z, Math.sin(lean) * c, Math.cos(lean) * c)) ?? h.w) + 0.014, F = []; flower(F, [0, 0, 0], ['#ffffff', '#ffd76a', '#ff9db5'][i % 3], 0.075); const m = new THREE.Matrix4().makeRotationY(-a).multiply(new THREE.Matrix4().makeTranslation(t, 0, 0)).multiply(new THREE.Matrix4().makeRotationZ(-0.95)); for (const p of F) { p.g.applyMatrix4(m); L.push(p); } }
  return T.pin('head', L, o, [0, 0, lean]);
}
export function cape(T, c, edge) { T.wear(p => { p.all(c); p.stripes(dark(c, 0.92), 16, 10, 0.7); p.hem(edge, 0, 0.06); p.open(20, 62, edge); p.sleeve(c, edge); }, { sleeve: 0.5, off: 0.06, flare: 0.08 }); T.ring(0.97, 0.05, edge, { out: 0.04 }); }

/* What somebody wears on their own avatar comes first (the owner, 26 Dec 2026: "the scenes in the games should reflect the
   user's accessories on their avatars. but if the map calls for a specific clothing then it can replace that piece! But have at
   least some of the accessories visible if possible"). So:
   - round the neck and on the head, their own piece stays and the place's tie or hat is left off;
   - a place that can't do without its own (something warm in the snow, a helmet on a building site) has its way only while
     another piece they chose still shows;
   - the same for the clothes of the place and something worn over the whole body.
   Only the character, the place and what is worn decide, so it says nothing about anybody. */
const NEEDS = { lodge: ['head', 'neck'] }, SOFT = 0.035, WIDE = 0.09, THIN = 0.007 / 2.2;
const dots = (g, f) => g.traverseVisible(o => { if (!o.isMesh || o.userData.under || !o.geometry.attributes.position) return; const p = o.geometry.attributes.position, v = V(0, 0, 0), k = o.isSkinnedMesh ? 2.2 : 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); k ? v.multiplyScalar(k) : v.applyMatrix4(o.matrixWorld); f(v); } });
/* the points of some things, to be asked how far away they are, up to one cell */
function near(things, cell, own = []) { const box = new Map(), key = (a, b, c) => (a + 64) * 16384 + (b + 64) * 128 + c + 64, P = [], add = v => { const k = key(Math.floor(v.x / cell), Math.floor(v.y / cell), Math.floor(v.z / cell)); let b = box.get(k); if (!b) box.set(k, b = []); b.push(P.length); P.push(v.x, v.y, v.z); }; for (const g of things) dots(g, add); for (let i = 0; i < own.length; i += 3) add(V(own[i], own[i + 1], own[i + 2]));
  return (x, y, z) => { const a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell); let d = cell * cell; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const l = box.get(key(a + p, b + q, c + r)); if (l) for (const i of l) { const s = (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2; if (s < d) d = s; } } return Math.sqrt(d); }; }
const touch = (a, b, d = SOFT) => { const far = near([b], d); let hit = false; dots(a, v => { hit = hit || far(v.x, v.y, v.z) < d; }); return hit; };
/* cloth lies down flat under what is worn over it: a bow tie, a necklace, a scarf. It is given the skin back there, but for a hair's breadth */
function tuck(m, things, own) {
  const far = near(things, 0.16, own), p = m.geometry.attributes.position, n = m.geometry.attributes.normal, off = m.geometry.userData.off; let any = false;
  for (let i = 0; i < p.count; i++) { const d = off[i], x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = far(x * 2.2, y * 2.2, z * 2.2); if (q >= 0.16) continue; const k = clamp((q - 0.075) / 0.085, 0, 1), back = Math.max(0, d - THIN) * (1 - k * k * (3 - 2 * k)); p.setXYZ(i, x - n.getX(i) * back, y - n.getY(i) * back, z - n.getZ(i) * back); off[i] = d - back; any = true; }
  if (any) p.needsUpdate = true;
}
function settle(C, T, place) {
  C.root.updateMatrixWorld(true); const mine = [C.own, ...C.acc].filter(Boolean), away = new Set(), need = s => T.need[s] || (NEEDS[place] || []).includes(s), at = s => mine.find(q => q.userData.place === s && !away.has(q)), left = q => mine.some(o => o !== q && !away.has(o) && (o !== C.own || q === C.own)); // something picked in My house never goes for the sake of the piece everybody has
  const off = L => { for (const g of L) { g.removeFromParent(); g.visible = false; } L.length = 0; }, top = g => new THREE.Box3().setFromObject(g).max.y > C.info.face.eye.y + C.info.face.eye.ry + 0.2;
  const body = at('body'); if (body && T.cloths.length) { if (left(body)) away.add(body); else { off(T.cloths); off(T.onNeck); off(T.small); } }
  const neck = at('neck'); if (neck && T.onNeck.length) { if (need('neck') && left(neck)) away.add(neck); else off(T.onNeck); }
  for (const g of [...T.onHead]) for (const s of ['head', 'ear']) { const q = at(s); if (!q || !(s === 'head' && top(g) || touch(g, q))) continue; if (need('head') && left(q)) away.add(q); else { off([g]); T.onHead = T.onHead.filter(x => x !== g); break; } }
  /* something large on the back or held before the body (the folded throne, the shield) reaches up to the place's scarf and hat: there the place's goes, not what one was given or bought */
  const big = at('body'); if (big) for (const k of ['onNeck', 'onHead', 'small']) for (const g of [...T[k]]) if (touch(g, big, WIDE)) { off([g]); T[k] = T[k].filter(x => x !== g); }
  for (const g of [...T.small]) if (mine.some(q => !away.has(q) && touch(g, q))) { off([g]); T.small = T.small.filter(x => x !== g); }
  const over = mine.filter(q => !away.has(q) && q.userData.place === 'neck'); if (over.length) for (const m of T.cloths) tuck(m, over);
  return [...away];
}
/* in steps: a hat with an opening is a piece of work of its own, and the page has its turn in between (v2.639.0) */
export function* dressing(C, place, kit) { const fit = measure(C), T = tailor(C, fit, kit), on = WEAR[place] && WEAR[place][C.id]; C.stepAside([]); try { if (on) { on(T); yield; yield* T.cut(); C.stepAside(settle(C, T, place)); yield; C.root.updateMatrixWorld(true); for (const f of T.later) f(); } T.whole = true; } finally { if (!T.whole) T.made.forEach(f => f()); } return T.made; }
export const dress = (C, place, kit) => { const g = dressing(C, place, kit); for (;;) { const r = g.next(); if (r.done) return r.value; } };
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
