/* race-works.js: what several tracks share: slopes beside the road, a
   bridge, a gallery, the ramp where the lanes part, trees, houses, and the
   place behind the cars at the 3, 2, 1. Only the tracks that use it load it. */
import { THREE, P, merge, paint, glow, sky, tex, rnd, clamp, lerp, HP, TAU } from './podium3d-kit.js?v=2';
import { AIR, airy } from './race-air.js?v=2.1053.0';
import { cascade, thing, water, ford as ford_, loadWorld, wind } from './race-world.js?v=2.1053.0';
export { bendsOf } from './race-shapes.js?v=2.1053.0';
export { THREE, P, merge, paint, glow, sky, tex, rnd, clamp, lerp, HP, TAU };
export const C = h => new THREE.Color(h);
export const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.IcosahedronGeometry(1, 1), rock = new THREE.IcosahedronGeometry(1, 0), cyl = new THREE.CylinderGeometry(1, 1, 1, 10), cone = new THREE.ConeGeometry(1, 1, 8), bead = new THREE.OctahedronGeometry(1, 1), pole = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
/* a stone worn round, for the line */
export const pebble = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.13 * Math.sin(v.x * 3.1 + 1) + 0.1 * Math.sin(v.y * 4.3 + v.z * 2.7); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } return g; })();
{ const p = ball.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(); ball.attributes.normal.setXYZ(i, v.x, v.y, v.z); } }
/* a colour that wanders between two others, the same at the same spot */
export const mix = (a, b) => { const x = C(a), y = C(b), z = C(a); return (k => z.copy(x).lerp(y, clamp(k, 0, 1))); };
export const speck = (x, y) => rnd(Math.round(x * 7) * 1.37 + Math.round(y * 5) * 3.11);

/* land on both sides. far, near: the edges, in metres from the road; land(s, d, far): its height; hue(s, d, far, v): its colour */
export function slopes(c, far, near, land, hue) {
  if (c.dirt || c.world) { for (const f of [1, 0]) c.land(f, f ? far : near, (s, d) => land(s, d, f), (s, d, v) => hue(s, d, f, v)); return; }
  for (const f of [1, 0]) { const ds = f ? far : near, sg = f ? -1 : 1; for (let i = 1; i < ds.length; i++) { const e = d => s => [sg * (c.H + d), land(s, d, f)], p = e(ds[i - 1]), q = e(ds[i]), m = (ds[i - 1] + ds[i]) / 2; c.strip(c.a, c.b, 2, f ? q : p, f ? p : q, (v, s) => c.tint(hue(s, m, f, v), s, sg * (c.H + m))); } }
}
export const gully = c => s => { let k = 0; for (const m of c.marks) if (m.kind === 'bridge') k = Math.max(k, c.bump(s, m.s, m.half * 0.55, m.half * 0.55)); return k; };
export const DEEP = 3.6;   // how deep a gully is: shallow enough to see the water in it
/* marks one after another, clear of the start and the finish */
export const order = (kinds, make, every = 46) => Object.assign(c => { const a = 15, b = c.len - 14, n = Math.max(1, Math.round((b - a) / every)), first = Math.round(c.from * 8), l = []; for (let i = 0; i < n; i++) { const kind = kinds[(i + first) % kinds.length], s = a + (i + 0.5) * (b - a) / n, m = { kind, s, ...make[kind] }; const w = Math.min(m.half, (b - a) / n / 2); if (m.high) m.high *= Math.min(1, w / m.half * 1.05); m.half = w; l.push(m); } return l; }, { plan: { kinds, make } });
/* a bridge over a gully: o.water, o.wall, o.post, o.knob */
export function bridge(c, m, o) { if (c.world && !o.in) return c.raw(() => bridge(c, m, { ...o, in: 1 }));
  const { H, a, b } = c; if (m.s < a || m.s >= b) return;
  if (!c.river && c.dirt) stream(c, m.s, 0, -H - 26, H + 24, m.half * 0.78, () => 0.45 - DEEP); else if (!c.river) c.strip(m.s - 9, m.s + 9, 1.5, () => [-H - 26, 0.3 - DEEP], () => [H + 22, 0.3 - DEEP], typeof o.water === 'function' ? o.water : (v, s) => (Math.sin(v.x * 1.9 + v.z * 1.3) + Math.sin(v.z * 2.7 - v.x) > 1.1 ? '#d9f4ff' : o.water), true);
  const L = m.half; for (const e of [-1, 1]) { const l = e * (H + 0.62); for (let x = -L; x < L - 0.01; x += 1) if (o.wall) c.P(box, o.wall, m.s + x + 0.5, l, o.rail ? 0.95 : 0.42, null, o.rail ? [1.04, 0.16, 0.16] : [1.02, 0.84, 0.34]); for (let x = -L; x <= L; x += L / 2) { c.P(box, o.post, m.s + x, l, 0.57, null, [0.5, 1.34, 0.5]) /* on the beam, which reaches out under it */; if (o.knob) c.P(ball, o.knob, m.s + x, l, 1.42, null, [0.32, 0.32, 0.32]); } for (let x = 1 - L; x < L; x += 2) c.P(box, o.under || o.post, m.s + x, e * (H + 0.25), -0.55, null, [2.15, 1, 1.5]); for (const x of [-L * 0.55, L * 0.55]) c.P(box, o.under || o.post, m.s + x, e * (H - 1), -2.9, null, [0.9, 4.4, 0.9] /* down into the bank, however steep it is */); }
}
/* a gallery: a roof over the first lane only, open towards the camera, so that no car is ever hidden */
export function gallery(c, m, o) { if (c.world && !o.in) return c.raw(() => gallery(c, m, { ...o, in: 1 }));
  const { H, a, b } = c, u0 = Math.max(a, m.s - m.half), u1 = Math.min(b, m.s + m.half), top = 6.4, over = Math.min(3, H * 0.5); if (u1 <= u0) return;
  if (c.world) { // seen from all sides, in the film: a whole shelter over the whole road, no half roof on posts that stop short
    const e = H + 1.5, y = l => top + 0.5 + (1 - Math.abs(l) / e) * 2.6; for (const [p, q] of [[-e, 0], [0, e]]) { c.strip(u0 - 0.4, u1 + 0.4, 2, () => [p, y(p)], () => [q, y(q)], o.roof, true); c.strip(u0 - 0.4, u1 + 0.4, 2, () => [p, y(p) - 0.22], () => [q, y(q) - 0.22], o.edge, true); }
    for (let x = -m.half; x <= m.half + 0.1; x += 4) { const s = m.s + x; if (s < a || s >= b) continue; for (const q of [-1, 1]) { c.P(box, o.post, s, q * (H + 0.8), top / 2, null, [0.6, top + 0.6, 0.5]); if (o.lamp) c.shine(ball, o.lamp, s + 2, q * (H + 0.5), 3.6, null, [0.3, 0.34, 0.3]); } c.P(box, o.beam || o.post, s, 0, top + 0.2, null, [0.45, 0.4, e * 2 - 0.6]); }
    c.veil(u0, u1, o.shade || '#0d1524', 0.28); return; }
  c.strip(u0, u1, 2, () => [-H - 7, top + 2], s => [-H - 1.5, top + 1.2 + Math.sin(s * 1.7) * (o.rough || 0)], o.hill || o.roof); c.strip(u0, u1, 2, s => [-H - 1.5, top + 1.2 + Math.sin(s * 1.7) * (o.rough || 0)], s => [-H + over, top + Math.sin(s * 2.3) * (o.rough || 0)], o.roof);
  c.strip(u0, u1, 2, s => [-H + over, top + Math.sin(s * 2.3) * (o.rough || 0)], () => [-H + over - 0.2, top - 0.9], o.edge); c.strip(u0, u1, 2, () => [-H - 0.6, top + 1], () => [-H - 0.45, 0], o.wall); c.veil(u0, u1, o.shade || '#0d1524', 0.28);
  for (let x = -m.half; x <= m.half + 0.1; x += 4) { const s = m.s + x; if (s < a || s >= b) continue; c.P(box, o.post, s, -H - 0.35, 3, null, [0.7, 6, 0.5]); c.P(box, o.beam || o.post, s, -H + over / 2 - 0.5, top - 0.4, null, [0.7, 0.6, over + 1]); c.P(box, o.post, s, H + 0.7, 0.5, null, [0.7, 1, 0.6]); if (o.lamp) c.shine(ball, o.lamp, s + 2, -H - 0.1, 3.6, null, [0.3, 0.34, 0.3]); }
}
/* where the lanes part: the ground between them, and the far lanes' ramp on arches when they go over */
export function parting(c, m, o) { if (c.world && !o.in) return c.raw(() => parting(c, m, { ...o, in: 1 }));
  const u0 = Math.max(c.a, m.s - m.half), u1 = Math.min(c.b, m.s + m.half), edge = s => c.mid - c.gapAt(s) / 2; if (u1 <= u0) return;
  (c.dirt && !c.world ? c.turf : c.strip)(u0, u1, 1.5, s => [edge(s) + (m.high > 1 ? Math.min(0.5, c.gapAt(s) / 4) : -0.35), m.high > 1 ? 0.02 : -0.03], s => [c.mid + c.gapAt(s) / 2 + (m.high > 1 ? 0 : 0.35), m.high > 1 ? 0.02 : -0.03], o.floor, true);
  if (m.high > 1) { const y = s => c.liftAt(s, true), w = s => Math.min(0.42, c.gapAt(s) / 5), rail = s => y(s) + Math.min(0.6, y(s) * 0.5);
    c.strip(u0, u1, 1.5, s => [edge(s) - 0.05, y(s) + 0.02], s => [edge(s) - 0.04, rail(s)], o.wall, true); c.strip(u0, u1, 1.5, s => [edge(s) - 0.05, rail(s)], s => [edge(s) + w(s), rail(s)], o.cap, true); c.strip(u0, u1, 1.5, s => [edge(s) + w(s), rail(s)], s => [edge(s) + w(s), -0.1], o.wall, true);
    for (let s = Math.ceil(u0 / 2.6) * 2.6; s < u1; s += 2.6) { const h = y(s); if (h > 1.3) { c.P(box, o.arch, s, edge(s) + 0.4, h * 0.3, null, [1.5, h * 0.6, 0.1], false); c.P(ball, o.arch, s, edge(s) + 0.4, h * 0.6, null, [0.75, 0.6, 0.06], false); } } }
  if (o.dress) for (let i = 0; i < 9; i++) { const s = m.s + (i / 8 - 0.5) * m.half * 1.2, g = c.gapAt(s); if (s >= c.a && s < c.b && g > 2.6) o.dress(s, c.mid + 0.8 + rnd(i) * 0.6, i); }
}
/* leaves lit from above: dark below, light on top */
export const leaves = (lo, hi, y, r) => { const f = mix(lo, hi); return v => f((v.y - y + r) / (2 * r)); };

/* Behind the cars at the 3, 2, 1: sky, land, road, checkered line. dress(L, g, S) adds the place itself:
   L is lit, S shines by itself. It returns { light, update(t, still) }. */
export function startPlace(o, p, dress) {
  const g = new THREE.Group(), L = [], S = []; g.add(sky(p.sky, p.paint));
  const land = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-HP), new THREE.MeshLambertMaterial({ color: p.land })); land.position.y = -0.04; g.add(land);
  const rd = tex(512, 1024, (x, W, H) => { x.fillStyle = p.road.base; x.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { x.fillStyle = p.road.specks[i % 2]; x.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 3, 3); } }); rd.wrapT = THREE.RepeatWrapping; rd.repeat.set(1, 4);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(29, 90).rotateX(-HP), new THREE.MeshLambertMaterial({ map: rd })); road.position.z = 20; g.add(road);
  const chk = tex(512, 128, (x, W, H) => { for (let q = 0; q < 4; q++) for (let r = 0; r < 16; r++) { x.fillStyle = (r + q) % 2 ? '#15171d' : '#f8f8f4'; x.fillRect(r * 32, q * 32, 32, 32); } }); chk.wrapS = THREE.RepeatWrapping; chk.repeat.set(4, 1);
  const start = new THREE.Mesh(new THREE.PlaneGeometry(29, 1.9).rotateX(-HP), new THREE.MeshLambertMaterial({ map: chk })); start.position.set(0, 0.012, o.front); g.add(start);
  const kb = p.kerb || ['#e8414f', '#fbfbf7']; for (const x of [-14.7, 14.7]) for (let i = -20; i < 40; i++) P(L, box, kb[(i + 20) % 2], [x, 0.06, i * 1.2 + 0.6], undefined, [0.5, 0.16, 1.18]);
  const moves = dress(L, g, S) || (() => {}); g.add(new THREE.Mesh(merge(L), paint())); if (S.length) g.add(new THREE.Mesh(merge(S), glow({ fog: false })));
  return { group: g, light: p.light, update(t, s) { moves(s && s.calm ? 0 : t); } };
}
/* clouds: each of many soft puffs, white on top and a little blue below, so that no rim shows */
export const puffs = (col, n, y0, y1) => (c, W, H) => { const [r, g, b, o] = col.match(/[\d.]+/g).map(Number), soft = (x, y, w, h, q, a) => { c.save(); c.translate(x, y); c.scale(w, h); const e = c.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [t, k] of [[0, 1], [0.35, 0.82], [0.7, 0.3], [1, 0]]) e.addColorStop(t, `rgba(${q},${a * k})`); c.fillStyle = e; c.fillRect(-1, -1, 2, 2); c.restore(); };
  for (let i = 0; i < n; i++) { const x = rnd(i) * W, y = H * (y0 + rnd(i + 20) * (y1 - y0)), k = 0.55 + rnd(i + 40) * 0.9, q = 9 + Math.floor(rnd(i + 60) * 7); for (const X of [x - W, x, x + W]) { if (X < -90 * k || X > W + 90 * k) continue; soft(X, y + 4 * k, 62 * k, 7 * k, `${Math.round(r * 0.86)},${Math.round(g * 0.91)},${Math.round(b * 0.96)}`, o * 0.55); for (let j = 0; j < q; j++) { const e = (j + 0.5) / q * 2 - 1, w = (1 - e * e); soft(X + e * 50 * k + (rnd(i * 9 + j) - 0.5) * 8 * k, y - w * (4 + rnd(i * 7 + j) * 12) * k, (13 + 13 * w) * k, (6 + 7 * w) * k, `${r},${g},${b}`, Math.min(1, o * 0.8)); } } } };
/* side by side at the start line: n things on either side of the road */
export const beside = (n, near, far, f) => { for (let i = 0; i < n; i++) f(i, (i % 2 ? 1 : -1) * lerp(near, far, rnd(i)), -26 + rnd(i + 60) * 36, 0.9 + rnd(i + 30) * 0.8); };
/* a value that wanders softly over the land, 0 to 1, about size metres from one to the next */
export const wander = (x, z, size, seed = 0) => { const u = x / size, v = z / size, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b), h = (p, q) => rnd(p * 1.37 + q * 57.31 + seed * 9.7); return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g); };
export const patch = (x, z, size, seed = 0) => wander(x, z, size, seed) * 0.6 + wander(x, z, size * 0.43, seed + 3) * 0.4;
/* Where the track is the ground itself, markers show the line: on the far side posts with a painted head, on the near
   side whitewashed stones, low enough never to hide a wheel. o: post, band (two colours), stone, every (metres) */
export function markers(c, o = {}) {
  const { a, b, H } = c, e = o.every || 4, [p, q] = o.band || ['#e8414f', '#fffaf0'], split = s => c.gapAt(s) > 0.35;
  for (let i = Math.ceil(a / e); i * e < b - 0.01; i++) { const s = i * e, t = (rnd(i * 3.3) - 0.5) * 0.12;
    c.P(cyl, o.post || '#8a6140', s, -H - 0.42, 0.42, [t, 0, t], [0.085, 1.1, 0.085]); c.P(cyl, i % 2 ? p : q, s, -H - 0.42, 0.86, [t, 0, t], [0.12, 0.3, 0.12]); c.P(cyl, i % 2 ? q : p, s, -H - 0.42, 1.06, [t, 0, t], [0.12, 0.12, 0.12]);
    for (const [l, k, on] of [[H + 0.42, 1, true], [-H - 0.5, 0.7, true]]) for (let j = 0; j < (k === 1 ? 2 : 1); j++) { const u = s + (k === 1 ? j * e / 2 : e / 2), z = (0.19 + rnd(i * 7 + j) * 0.07) * k; if (u < b) c.P(pebble, (i * 2 + j) % 3 || k < 1 ? '#f1ebdd' : o.red || '#d2503f', u, l, z * 0.42, [i, j + i * 2, 0], [z * 1.25, z * 0.85, z], on); }
    if (split(s)) for (const l of [c.mid - 0.42, c.mid + 0.42]) c.P(pebble, i % 3 ? '#f1ebdd' : o.red || '#d2503f', s, l, 0.08, [i, i * 2, 0], [0.24, 0.16, 0.2]); }
}
/* The river leaps over the track (the owner, 26 Dec 2026: "a river that flies over the racetrack and overflows past them", "like a
   river turned waterfall, every time they pass the river"): a lip of rock carries it out from the slope over the first lane, from
   there it falls in a bow past the last one, and the riders go behind it. It leaves room for the tallest vehicle in every lane.
   o: up(d), down(d): the land above and below, d metres from the road's edge, counted from the road; white: how much snow */
export const LEAP = { half: 5, top: 6.6, wide: 2.9 };
let curtain = null; const falling = () => curtain || (curtain = cascade());
export const leap = H => { const l0 = -H + Math.min(3.2, H * 0.55), a = (LEAP.top - 3.5) / Math.pow(H + 0.5 - l0, 2); return { l0, y: l => l <= l0 ? LEAP.top + (l0 - l) * 0.09 : LEAP.top - a * (l - l0) * (l - l0) }; };
export function fall(c, m, o) {
  if (m.s < c.a || m.s >= c.b) return; const { H } = c, W = LEAP.wide, B = leap(H), pos = [], fl = [], ix = [], v = new THREE.Vector3(), n = 34, m1 = 8, l1 = -H - 11.5; let far = B.l0; while (far < H + 40 && B.y(far) > o.down(Math.max(0, far - H)) - 0.4) far += 0.4;
  c.raw(() => { let way = 0, was = null; for (let i = 0; i <= n; i++) { const l = i < 8 ? lerp(l1, B.l0, i / 8) : lerp(B.l0, far, (i - 8) / (n - 8)), k = clamp((l - B.l0) / (far - B.l0), 0, 1); for (let j = 0; j <= m1; j++) { const u = (j / m1 * 2 - 1) * W * (1 + k * 0.12); c.at(m.s + u, l, B.y(l) + (l < B.l0 ? 0.12 : 0.1) - Math.abs(u / W) ** 3 * 0.35 * (1 - k), v); if (j === m1 / 2) { if (was) way += v.distanceTo(was); was = v.clone(); } v.toArray(pos, pos.length); fl.push(u, way, k); if (i < n && j < m1) { const q = i * (m1 + 1) + j; ix.push(q, q + 1, q + m1 + 1, q + 1, q + m1 + 2, q + m1 + 1); } } for (let j = 0; j <= m1; j++) fl[(i * (m1 + 1) + j) * 3 + 1] = way; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(fl, 3)); g.setIndex(ix); const w = c.add(g, falling()); w.renderOrder = 3; w.castShadow = false; w.name = 'fall';
    c.kit('lip', m.s, B.l0, LEAP.top - 0.12, Math.PI, [1.12, 1, 1], false, o.white || 0);
    if (!c.world) for (const [f, d0, d1, k] of [[-1, 11.4, 26, 2.7], [1, far - H - 0.6, 24, 3.1]]) stream(c, m.s, f, d0, d1, k, f < 0 ? o.up : o.down);   // above and below it the river runs in its bed
    // spray where it lands
    if (c.ticks) { const N = 16, g2 = new THREE.BufferGeometry(), p = new Float32Array(N * 3), at0 = c.at(m.s, far - 0.8, B.y(far - 0.8), new THREE.Vector3()).clone(); g2.setAttribute('position', new THREE.BufferAttribute(p, 3)); const M = new THREE.PointsMaterial({ map: mist(), size: 4.6, transparent: true, opacity: 0.4, depthWrite: false, color: '#ffffff' }), P2 = new THREE.Points(g2, M); P2.frustumCulled = false; P2.renderOrder = 4; c.g.add(P2); c.own(g2); c.own(M);
      const go = t => { for (let i = 0; i < N; i++) { const k = (t * 0.45 + rnd(i)) % 1; p[i * 3] = at0.x + (rnd(i + 20) - 0.5) * 6; p[i * 3 + 1] = at0.y + k * 2.8 - 0.4; p[i * 3 + 2] = at0.z + (rnd(i + 40) - 0.5) * 4; } g2.attributes.position.needsUpdate = true; }; go(0); c.ticks(go); } });
}
let mistT = null; const mist = () => mistT || (mistT = tex(64, 64, (x, w) => { const q = x.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, w); }));

/* Behind the cars at the 3, 2, 1, on a track that lies in a whole world (race-world.js): that world itself, seen from the meadow
   kept free for it (info.grid: where it is, how high, and what one looks at), with the road drawn as on the track. Without the world's
   files there is still road, meadow and sky. dress(L, g, w): what stands beside the road, w.kit(name, x, z, size, turn). */
export async function worldPlace(o, id, p, dress) {
  const g = new THREE.Group(), L = [], land = await loadWorld(id, o.lite), here = land && land.info.grid ? land.view(...[0, 1, 3, 4].map(i => land.info.grid[i] || 0)) : null, air = sky(p.sky, p.paint || puffs('rgba(255,255,255,.7)', 12, 0.27, 0.43)); if (here) air.scale.setScalar(70); g.add(air);
  if (here) { const [x, z, y, lx = 0, lz = 0] = land.info.grid, a = Math.PI - Math.atan2(lx - x, lz - z), q = here.group; q.rotation.y = a; q.position.set(-(x * Math.cos(a) + z * Math.sin(a)), -y - 0.05, x * Math.sin(a) - z * Math.cos(a)); g.add(q); }
  else { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-HP), new THREE.MeshLambertMaterial({ color: p.land || '#7fb04e' })); m.position.y = -0.05; g.add(m); }
  const t = o.paper ? o.paper() : tex(8, 8, (x, W) => { x.fillStyle = p.road.base; x.fillRect(0, 0, W, W); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const n = 4, geo = new THREE.PlaneGeometry(24 * n, 29.4).rotateX(-HP).rotateY(HP), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
  const road = new THREE.Mesh(geo, airy(new THREE.MeshLambertMaterial({ map: t, transparent: true }))); road.position.set(0, 0, 14); road.renderOrder = -1; g.add(road);
  const chk = tex(1024, 64, (x, W, H) => { x.fillStyle = '#fbf6ea'; for (let q = 0; q < 4; q++) for (let r = 0; r < 64; r++) if ((r + q) % 2) x.fillRect(r * 16, q * 16, 16, 16); for (let i = 0; i < 700; i++) { x.clearRect(rnd(i) * W, rnd(i + 900) * H, 2 + rnd(i + 5) * 5, 1 + rnd(i + 7) * 2); } });   // chalk on the earth
  const start = new THREE.Mesh(new THREE.PlaneGeometry(28.2, 1.9).rotateX(-HP), new THREE.MeshLambertMaterial({ map: chk, transparent: true })); start.position.set(0, 0.012, o.front); g.add(start);
  if (p.kerb) for (let i = -14; i < 22; i++) for (const e of [-1, 1]) P(L, box, p.kerb[(i + 90) % 2], [e * 14.95, 0.05, i * 2 + 1], undefined, [0.7, 0.16, 2]); else for (let i = -8; i < 14; i++) for (const e of [-1, 1]) { const z = i * 3 + 1, x = e * 15.4; P(L, cyl, '#8a6140', [x, 0.42, z], [0, 0, (rnd(i + 9) - 0.5) * 0.12], [0.085, 1.1, 0.085]); P(L, cyl, i % 2 ? '#e8414f' : '#fffaf0', [x, 0.86, z], undefined, [0.12, 0.3, 0.12]); P(L, cyl, i % 2 ? '#fffaf0' : '#e8414f', [x, 1.06, z], undefined, [0.12, 0.12, 0.12]); P(L, rock, i % 2 ? '#e8414f' : '#f6f1e6', [e * 14.9, 0.1, z + 1.5], [i, i * 2, 0], [0.28, 0.2, 0.24]); }
  const kit = (name, x, z, size = 1, turn = 0, y = 0) => { const q = thing(name); if (!q) return; const m = q.index ? q.toNonIndexed() : q.clone(), a = m.attributes.color, c = new THREE.Color(); let i = 0; m.rotateY(turn); m.scale(size, size, size); m.translate(x, y, z); L.push({ g: m, col: () => c.fromBufferAttribute(a, i++) }); };
  const spot = (px, pz) => { if (!here) return null; const [x, z, , lx, lz] = land.info.grid, a = Math.PI - Math.atan2(lx - x, lz - z), C = Math.cos(a), S = Math.sin(a); return [(px - x) * C + (pz - z) * S, (z - pz) * -C - (px - x) * S]; };   // where a place of the world stands, seen from the start line
  const moves = dress(L, g, { kit, spot, whole: !!here }) || (() => {}); g.add(new THREE.Mesh(merge(L), airy(paint())));
  return { group: g, air: here ? { ...AIR[id], from: 45, low: -2, near: 26 } : null, light: { bg: p.haze, fog: [p.haze], reach: here ? p.reach || [120, 5200] : [90, 330], far: here ? 7500 : 0, ...p.light }, update(t, s) { const k = s && s.calm ? 0 : t; wind(k); moves(k); }, end() { if (here) { here.group.removeFromParent(); here.end(); } } };
}

/* a ledge of rock over the first lanes, open towards the camera: a tunnel that the mountain has made itself */
export function ledge(c, m, o) { const { H, a, b } = c, u0 = Math.max(a, m.s - m.half), u1 = Math.min(b, m.s + m.half); if (u1 <= u0) return;
  c.raw(() => { c.veil(u0, u1, o.shade || '#0d1524', 0.26); if (m.s >= a && m.s < b) c.kit(o.kit || 'ledge', m.s, -H + Math.min(3, H * 0.5), 6.5, Math.PI, [m.half / 8, 1, 1], false, o.white || 0); }); }
/* a ford: clear, shallow water over the road itself, its edge ragged, the ground dark with wet beside it. In a whole world the water is the world's own */
export const FORD = 0.07;   // how deep, in metres: it wets the wheels and nobody sinks in
let shoal = null; const shallow = half => shoal || (shoal = ford_(half));
/* o.sea: how far below the road the sea lies, which it runs down to on the far side */
export function ford(c, m, o = {}) { if (c.world || m.s < c.a || m.s >= c.b) return; const down = d => clamp((-d - c.H - 5.4) / 14, 0, 1); stream(c, m.s, 0, -c.H - (o.far || 22), c.H + (o.near || 24), m.half + 2.6, d => FORD - down(d) * (o.sea ? o.sea + FORD - 0.04 : 0), shallow(m.half), [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], 26); }
let runnel = null; const running = () => runnel || (runnel = water({ color: '#58aec6', run: 0.16, opacity: 0.92 }));
/* f: 0 straight across under a bridge, d counted from the middle.
   a river across the slope beside the road, from d0 to d1 metres off its edge; f: -1 the far side, 1 the near one */
export function stream(c, s, f, d0, d1, w, y, mat, wide = [-1, 1], n = 12) { const pos = [], fl = [], ix = [], v = new THREE.Vector3(), W = wide.length; for (let i = 0; i <= n; i++) { const d = lerp(d0, d1, i / n), z = Math.sin(d * 0.35) * 0.5; for (const e of wide) { c.at(s + z + e * w, f ? f * (c.H + d) : d, y(d), v, !f); v.toArray(pos, pos.length); fl.push(e * w, (f || 1) * d); } if (i < n) for (let k = 0; k + 1 < W; k++) { const j = i * W + k; if (f < 0) ix.push(j, j + 1, j + W, j + W, j + 1, j + W + 1); else ix.push(j, j + W, j + 1, j + 1, j + W, j + W + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(fl, 2)); g.setIndex(ix); const q = c.add(g, mat || running()); q.renderOrder = 1; q.castShadow = false; }
