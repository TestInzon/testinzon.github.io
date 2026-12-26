/* race-shapes.js: the outline of each race track, seen from above.
   The owner, 25 Dec 2026, on the seven seen from the air: "not all the maps
   should be circle or close to perfect circle. maybe the mountain one can as
   it spirals from bottom to top".
   An outline is a closed line of corners [x, y, radius], anticlockwise, in any
   size: it is brought to its length in metres here. The first corner is the one
   after the start line; the start and the finish lie on the straight before it.
     shapeOf(id)   { ring, x, z, th, k }: a point, the way it goes and how sharply
                   it turns for every metre; or null (the Mountain: its road winds up)
     bendsOf(id)   the same bends for the race itself, made gentle enough that
                   everybody stays in one calm picture */
export const RINGS = 432;
/* pts: the corners. heart: the grand thing of the place. river: where it runs; a bridge stands wherever
   the road crosses it. way: -1 = driven clockwise, so that what is on the far side (the sea) lies outside. */
const LINES = {
  /* a real racing circuit: a long straight, a hairpin, S-bends */
  circuit: { start: 0.45, heart: [-22, 24], pts: [[104, 0, 15.5], [104, 31, 15.5], [42, 31, 12], [58, 62, 12], [36, 92, 14], [6, 78, 12], [2, 48, 13], [-28, 54, 14], [-50, 34, 15], [-52, 0, 15]] },
  /* a boomerang: two long arms round the foot of the great rock */
  outback: { start: 0.5, heart: [12, -16], river: [[-170, 50], [-62, 34], [-26, 14], [-18, -34], [-40, -170]], pts: [[70, -30, 15], [84, -8, 13], [13, 60, 36], [-59, -4, 13], [-46, -27, 14], [12, 20, 24]] },
  /* long and narrow: straight on one side, bays and a headland on the other, the sea all round */
  beach: { start: 0.5, way: -1, heart: [-57, 100], river: [[70, -200], [60, -40], [58, 0], [58, 25], [58, 60], [74, 220]], pts: [[112, 0, 11], [112, 34, 11], [88, 40, 11], [72, 25, 12], [44, 25, 12], [28, 42, 11], [8, 40, 11], [-8, 25, 12], [-30, 25, 12], [-44, 74, 11.5], [-70, 74, 11.5], [-72, 0, 15]] },
  /* along the edges of the fields: nothing but square turns */
  harvest: { start: 0.45, heart: [62, 62], river: [[-170, 30], [-50, 20], [0, 24], [30, 26], [60, 20], [110, 8], [220, -30]], pts: [[60, 0, 6.5], [60, 40, 6.5], [92, 40, 6.5], [92, 84, 6.5], [32, 84, 6.5], [32, 56, 6.5], [0, 56, 6.5], [0, 0, 6.5]] },
  /* a figure of eight: one road over the other */
  city: { start: 0.4, heart: [0, 46], pts: [[96, -30, 22], [96, 30, 22], [40, 30, 22], [-40, -30, 22], [-96, -30, 22], [-96, 30, 22], [-40, 30, 22], [40, -30, 22]] },
  /* a snake along the river: over it, back on the other side and over it again */
  blossom: { start: 0.5, heart: [42, -29], river: [[-190, -60], [-90, -46], [-46, -38], [-12, -14], [8, 14], [40, 25], [68, 12], [96, 10], [130, 22], [220, 40]], pts: [[-34, -56, 15], [-4, -50, 20], [14, -12, 26], [40, 6, 24], [66, -12, 16], [92, -4, 14], [96, 24, 15], [66, 42, 26], [24, 42, 30], [-10, 20, 26], [-30, -14, 22], [-62, -24, 14], [-64, -52, 14]] }
};
const cache = {}, TAU = Math.PI * 2;
/* corners: the straights and arcs between them */
function trace(pts) {
  const n = pts.length, seg = [], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const cut = pts.map((v, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], d = Math.atan2(v[1] - a[1], v[0] - a[0]); let t = Math.atan2(b[1] - v[1], b[0] - v[0]) - d; t -= TAU * Math.round(t / TAU); const c = Math.min(v[2] * Math.tan(Math.abs(t) / 2), dist(a, v) * 0.499, dist(v, b) * 0.499); return { d, t, c, r: c / Math.tan(Math.abs(t) / 2) }; });
  for (let i = 0; i < n; i++) { const v = pts[i], q = cut[i], p = (i + n - 1) % n, a = pts[p], from = cut[p].c; seg.push({ L: dist(a, v) - from - q.c, t: 0, x: a[0] + Math.cos(q.d) * from, y: a[1] + Math.sin(q.d) * from, d: q.d }); seg.push({ L: q.r * Math.abs(q.t), t: q.t }); }
  return seg;
}
export function shapeOf(id) {
  const T = LINES[id]; if (!T) return null; if (cache[id]) return cache[id];
  let pts = T.pts; if (T.way < 0) pts = pts.slice().reverse();
  const seg = trace(pts), len = seg.reduce((n, q) => n + q.L, 0), ring = RINGS, k = ring / len, s0 = seg[0].L * T.start * k, X0 = seg[0].x + Math.cos(seg[0].d) * s0 / k, Y0 = seg[0].y + Math.sin(seg[0].d) * s0 / k;
  // how much it turns within each metre, softened over a few, so that no bend begins with a jerk
  const raw = new Float64Array(ring), K = new Float64Array(ring), at = i => ((i % ring) + ring) % ring; let s = -s0;
  for (const q of seg) { const L = q.L * k; if (q.t) for (let i = Math.floor(s); i < s + L; i++) { const a = Math.max(i, s), b = Math.min(i + 1, s + L); if (b > a) raw[at(i)] += q.t * (b - a) / L; } s += L; }
  for (let i = 0; i < ring; i++) for (let j = -4; j <= 4; j++) K[i] += raw[at(i + j)] * (5 - Math.abs(j)) / 25;
  const x = new Float64Array(ring + 1), z = new Float64Array(ring + 1), th = new Float64Array(ring + 1); let a = seg[0].d;
  for (let i = 0; i < ring; i++) { const m = a + K[i] / 2; x[i + 1] = x[i] + Math.cos(m); z[i + 1] = z[i] - Math.sin(m); th[i] = a; a += K[i]; } th[ring] = a;
  const ex = x[ring], ez = z[ring]; for (let i = 0; i <= ring; i++) { x[i] -= ex * i / ring; z[i] -= ez * i / ring; }   // what the softening left open, spread over the whole way
  const to = p => [(p[0] - X0) * k, -(p[1] - Y0) * k], river = T.river ? smoothed(T.river.map(to)) : null, S = cache[id] = { id, ring, x, z, th, k: K, heart: to(T.heart), river, bridges: [], cross: null };
  if (river) for (let i = 0; i < ring; i++) for (let j = 1; j < river.length; j++) if (meet(x[i], z[i], x[i + 1], z[i + 1], ...river[j - 1], ...river[j])) S.bridges.push(i + 0.5);
  for (let i = 0; i < ring && !S.cross; i++) for (let j = i + 30; j < ring - 5; j++) if (meet(x[i], z[i], x[i + 1], z[i + 1], x[j], z[j], x[j + 1], z[j + 1])) { S.cross = [i + 0.5, j + 0.5]; break; }
  return S;
}
const meet = (ax, ay, bx, by, cx, cy, dx, dy) => { const o = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px); return o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0; };
/* a line drawn softly through its points */
function smoothed(p) { const l = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < 12; j++) { const t = j / 12, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); l.push([f(0), f(1)]); } } l.push(p[p.length - 1]); return l; }
/* Bridges, tunnels, partings and humps on the whole map: bridges where the river is, the others one after
   another wherever the road is straight enough. make: how long each is (race-tracks/<id>.js). */
/* a ford: where the water is shallow enough, the road goes through it instead of over it */
export function marksOf(S, kinds, make) {
  const over = make.ford ? 'ford' : 'bridge', l = S.bridges.map(s => ({ kind: over, s, ...make[over] })).concat((S.falls || []).map(s => ({ kind: 'fall', s, ...make.fall }))), n = S.ring, rest = kinds.filter(k => k !== 'ford' && (k !== 'bridge' || !S.river && !S.cross)).sort((a, b) => make[b].half - make[a].half);   // the long ones first, while there is room
  if (S.cross) l.push({ kind: 'bridge', s: S.cross[1], ...make.bridge, over: S.cross[0] });
  const bend = (a, b) => { let m = 0; for (let i = Math.floor(a); i <= b; i++) m = Math.max(m, Math.abs(S.k[((i % n) + n) % n])); return m; };
  const free = (s, h) => s - h > 15 && s + h < n - 14 && !(S.cross && S.cross.some(q => Math.abs(q - s) < h + 14)) && !l.some(m => Math.abs(m.s - s) < m.half + h + 7);
  for (let i = 0, miss = 0; miss < rest.length; i++) { const kind = rest[i % rest.length], h = make[kind].half, i0 = Math.round(n * (0.13 + i * 0.29)) % n; let got = null; for (let j = 0; j < n && got === null; j++) { const s = (i0 + j) % n; if (free(s, h) && bend(s - h, s + h) < (kind === 'hump' ? 0.05 : S.open ? 0.024 : 0.018)) got = s; } if (got === null || l.filter(m => m.kind === kind).length > 1) miss++; else { miss = 0; l.push({ kind, s: got, ...make[kind] }); } }
  return l.sort((a, b) => a.s - b.s);
}
/* The bends of the race: the same ones, one after the other as on the map, each round where the last one
   ended. Not as sharp: from the side everybody must be seen at once, driving on to the right. */
export const bendsOf = id => (s, c) => { const S = shapeOf(id), n = S.ring, lead = first(S), u = lead + c.from * n + s; let k = 0; for (let j = -3; j <= 3; j++) k += S.k[((Math.floor(u) + j * 2) % n + n) % n] / 7; return (k > 0 ? 0.026 * Math.tanh(k / 0.045) : -0.036 * Math.tanh(-k / 0.055)) + 0.004 * Math.sin(s / 6.5); };
/* the first bend: a race doesn't spend its first round on the straight */
const first = S => { let i = 0; while (i < S.ring && Math.abs(S.k[i]) < 0.02) i++; return i - 16; };
/* The Mountain has no ring: its road starts at the foot, winds round it and ends below the white top.
   high(r): the slope of the mountain, r metres from its middle. x, z, y, th begin PRE metres before the start line. */
export const PRE = 60, RISE = 78, FOOT = 130, high = r => RISE * Math.pow(1 - Math.min(r, FOOT) / FOOT, 1.5);
export function spiralOf() {
  if (cache.mountain) return cache.mountain;
  const ring = 620, n = PRE + ring + 96, x = new Float64Array(n), z = new Float64Array(n), y = new Float64Array(n), th = new Float64Array(n), y0 = high(116), y1 = high(27), back = h => FOOT * (1 - Math.pow(Math.max(h, 0) / RISE, 2 / 3));
  // steadily up; the height says how far out that is, a wobble makes the bends; level at the start and the finish
  const climb = s => { const k = Math.min(1, Math.max(0, (s - 6) / (ring - 26))); return y0 + (y1 - y0) * k; }, out = s => back(climb(s)) + (s < 0 ? -s * 0.16 : 0) - Math.max(0, s - ring + 20) * 0.02 + 3.4 * Math.sin(s / 21) * Math.min(1, Math.max(0, s / 60)) * Math.min(1, Math.max(0, (ring - s) / 60));
  let a = Math.PI * 0.62; const at = (s, o) => { const r = out(s); return [Math.cos(o) * r, -Math.sin(o) * r]; };   // anticlockwise seen from above: the mountain is always on the left
  const ang = new Float64Array(n); ang[PRE] = a; for (const d of [1, -1]) { a = Math.PI * 0.62; for (let i = PRE + d; i >= 0 && i < n; i += d) { const s = i - PRE - d / 2, dr = out(s + 0.5) - out(s - 0.5); a += d * Math.sqrt(Math.max(0.05, 1 - dr * dr)) / out(s); ang[i] = a; } }
  for (let i = 0; i < n; i++) { const p = at(i - PRE, ang[i]); x[i] = p[0]; z[i] = p[1]; y[i] = climb(i - PRE) - y0; }
  for (let i = 0; i < n; i++) { const p = Math.max(0, i - 1), q = Math.min(n - 1, i + 1); let t = Math.atan2(-(z[q] - z[p]), x[q] - x[p]); if (i) t = th[i - 1] + ((t - th[i - 1] + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; th[i] = t; }
  const k = Float64Array.from({ length: ring }, (_, i) => th[PRE + i + 1] - th[PRE + i]);
  // the river: from the snow down the same side, then out into the valley; the road passes it wherever both are the same way round
  const way = r => Math.PI * 1.36 + 0.07 * Math.sin(r / 19) + Math.max(0, r - 110) * 0.0016, river = []; for (let r = 12; r <= 330; r += r < 130 ? 4 : 10) river.push([Math.cos(way(r)) * r, -Math.sin(way(r)) * r]);
  const falls = []; for (let i = PRE + 20; i < PRE + ring - 24; i++) { const d = j => { const r = out(j - PRE); return ((ang[j] - way(r)) % TAU + TAU + Math.PI) % TAU - Math.PI; }; if (d(i) < 0 && d(i + 1) >= 0 && d(i + 1) - d(i) < 1) falls.push(i + 0.5 - PRE); }
  return cache.mountain = { id: 'mountain', open: true, ring, x, z, y, th, k, heart: [0, 0], river, bridges: [], falls, cross: null, base: y0 };
}
