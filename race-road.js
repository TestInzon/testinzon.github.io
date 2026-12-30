/* race-road.js: the road of the live 3D race (race3d.js), for every race track.
   The owner, 25 Dec 2026: "have the tracks adjust as well if it's a long
   passage … go around the whole mountain, spiralling upwards", "make it so
   that the track isn't just 1 line", "add some complexity and texture".

   A road is a curve: s metres along its middle, 0 on the start line, LEN on
   the finish. A place (race-tracks/<id>.js) says how it turns and climbs and
   what stands beside it. What never depends on the place is who leads: a car
   stands at s = the share of its words done, and every lane at the same s is
   side by side, the inner and the outer one, and both ways where the road parts.

   The road and everything beside it are built in pieces of 24 metres that
   exist only near the picture, so 60 metres and 10,000 cost the same.

     const R = makeRoad({ len, lanes, laneW, track, from, to, words, tex })
       R.at(s, lat, y, out)      a point: s along, lat across (0 = the middle,
                                 + towards the camera), y above the road
       R.stand(obj, s, lat, y)   puts something on the road, facing along it
       R.show(a, b)              the pieces between a and b (a few at a time)
       R.view(cam, a, b, o)      a camera that sees all of a to b
       R.tick(t)                 what moves by itself (water, flags)
       R.group, R.width, R.dispose() */
import { THREE, P, merge, paint, glow, tex, rnd, clamp, lerp, HP } from './podium3d-kit.js?v=2';
import { makeLife } from './race-life.js?v=2.1003.0';
import { soil, tufts, thing, wind } from './race-world.js?v=2.1003.0';
import { airy } from './race-air.js?v=2.1003.0';

export const PIECE = 24, BEFORE = 60, AFTER = 90, STEP = 1;
const smooth = (x, a, b) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
/* a bump: 0 outside c ± (half + soft), 1 inside c ± half */
export const bump = (s, c, half, soft) => smooth(s, c - half - soft, c - half) * (1 - smooth(s, c + half, c + half + soft));

const feet = new Map(); let dark = null;
const under = () => dark || (dark = airy(new THREE.MeshBasicMaterial({ map: tex(64, 64, (x, w) => { const q = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(18,20,34,.62)'); q.addColorStop(0.5, 'rgba(18,20,34,.42)'); q.addColorStop(1, 'rgba(18,20,34,0)'); x.fillStyle = q; x.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })));
export function makeRoad(o) {
  const { len, lanes, laneW, track } = o, W = lanes * laneW + 1.2, H = W / 2, S0 = -BEFORE, S1 = len + AFTER, N = Math.ceil((S1 - S0) / STEP) + 1;
  const path = o.path, map = o.map;                                    // the whole map seen from the air (race-fly.js): its outline (race-shapes.js), and the level of the ground round it
  const from = o.from || 0, to = o.to === undefined ? 1 : o.to;
  const way = s => from + (to - from) * s / len;                      // how far on the map this is, 0 to 1
  const c = { len, lanes, W, H, way, from, to, rnd, clamp, lerp, smooth, bump, lite: o.lite, long: len > 60, map: !!map, river: !!(map && map.river) };
  c.marks = o.marks || (track.marks ? track.marks(c) : []);                         // [{ kind, s, half }]: bridges, tunnels, partings, humps
  c.near = (s, kind, pad = 0) => c.marks.find(m => (!kind || m.kind === kind) && Math.abs(s - m.s) < m.half + pad);
  /* the curve, added up once in steps of a metre */
  const px = new Float64Array(N), py = new Float64Array(N), pz = new Float64Array(N), th = new Float64Array(N), gr = new Float64Array(N);
  const calm = s => smooth(s, 1, 9) * (1 - smooth(s, len - 9, len - 1));   // straight and level at the start and the finish
  const i0 = Math.round(-S0 / STEP);
  const go = dir => { for (let i = i0 + dir; i >= 0 && i < N; i += dir) { const s = S0 + (i - dir / 2) * STEP, k = calm(s); th[i] = th[i - dir] + dir * STEP * track.turn(s, c) * k; gr[i] = track.climb(s, c) * k; const a = (th[i] + th[i - dir]) / 2, g = Math.atan(gr[i]), f = Math.cos(g) * STEP * dir; px[i] = px[i - dir] + Math.cos(a) * f; pz[i] = pz[i - dir] - Math.sin(a) * f; py[i] = py[i - dir] + Math.sin(g) * STEP * dir; } };
  if (path && path.open) for (let i = 0; i < N; i++) { const u = Math.min(path.x.length - 1, i); px[i] = path.x[u]; pz[i] = path.z[u]; py[i] = path.y[u]; th[i] = path.th[u]; }
  else if (path) for (let i = 0; i < N; i++) { const s = S0 + i * STEP, n = Math.floor(s / path.ring), u = s - n * path.ring; px[i] = path.x[u]; pz[i] = path.z[u]; py[i] = path.y[u]; th[i] = path.th[u] + n * (path.th[path.ring] - path.th[0]); }
  else { go(1); go(-1); }
  /* How far the land beside the road is its own: up to where another stretch of the road, or the middle
     of a bend, is as near. Past it nothing is built, so land never folds over itself or lies on the road. */
  const own = [new Float32Array(N), new Float32Array(N)], WIDE = 130, reach = map ? N : 70;
  for (let i = 0; i < N; i++) { const nx = Math.sin(th[i]), nz = Math.cos(th[i]); let f = WIDE, n = WIDE;
    for (let j = Math.max(0, i - reach), e = Math.min(N - 1, i + reach); j <= e; j += 2) { if (Math.abs(i - j) < 3) continue; const dx = px[j] - px[i], dz = pz[j] - pz[i], q = dx * nx + dz * nz, d2 = dx * dx + dz * dz; if (d2 < 0.5) continue; if (q > 0.01) n = Math.min(n, d2 / (2 * q)); else if (q < -0.01) f = Math.min(f, -d2 / (2 * q)); }
    own[0][i] = Math.max(H + 0.4, f); own[1][i] = Math.max(H + 0.4, n); }
  const mid = Math.ceil(lanes / 2) * laneW - (H - 0.6);               // lat of the line where the road parts
  const gapAt = s => { let g = 0; for (const m of c.marks) if (m.kind === 'split') g = Math.max(g, bump(s, m.s, m.half * 0.45, m.half * 0.55) * m.gap); return g; };
  const liftAt = (s, far) => { let y = 0; for (const m of c.marks) { if (m.kind === 'hump') y += bump(s, m.s, 0.6, m.half) * m.high; if (m.kind === 'split' && far === (m.over !== 'near')) y += bump(s, m.s, m.half * 0.25, m.half * 0.6) * (m.high || 0); } return y; };
  const read = (A, s) => { const u = clamp((s - S0) / STEP, 0, N - 1.001), i = Math.floor(u), k = u - i; return A[i] + (A[i + 1] - A[i]) * k; };
  /* lat is where it would be on the closed road; the parting moves it aside. free: no parting, for land and scenery. */
  function at(s, lat, y, out, free) {
    const a = read(th, s), far = lat < mid, g = free ? 0 : gapAt(s) / 2; let l = lat + (g ? (far ? -g : g) : 0);
    if (map && map.ground && !raw && !free && (lat < -H - 1.25 || lat > H + 1.25)) { const m = room(s, lat < 0); if (l < -m) l = -m; else if (l > m) l = m; out.set(read(px, s) + Math.sin(a) * l, 0, read(pz, s) + Math.cos(a) * l); out.y = map.ground(out.x, out.z) + y; return out; }   // on the land itself
    if (!(map && map.ground) && (lat < -H - 0.41 || lat > H + 0.41)) { const m = room(s, lat < 0) * (map ? 1 : 1.06); if (l < -m) l = -m; else if (l > m) l = m; if (map) { const k = sunk(s, l), h = read(py, s); y = Math.max(y + k * (map.base + (l > 0 && map.rise ? map.rise * (1 - wet) : 0) - h), map.base + 0.05 - h); } }
    return out.set(read(px, s) + Math.sin(a) * l, read(py, s) + (free ? 0 : liftAt(s, far)) + y, read(pz, s) + Math.cos(a) * l);
  }
  let raw = false, wet = 0; const v = new THREE.Vector3(), w = new THREE.Vector3(), room = (s, far) => read(own[far ? 0 : 1], s);
  /* seen from the air the land comes down to the level ground round the map: 0 beside the road, 1 at its edge */
  const sunk = (s, l) => { wet = 0; if (!map || map.ground) return 0; const d = Math.abs(l) - H, D = Math.min(room(s, l < 0) - H, l < 0 ? map.far : map.near); let k = D < 0.6 ? (d > 0.5 ? 1 : 0) : smooth(d, Math.min(map.from || 3, D * 0.3), D); if (map.river && d > 1 && k < 1) { point(s, l, 0, w); wet = smooth(d, 1, 3) * (1 - smooth(map.river(w.x, w.z), 5.4, 11)); k = Math.max(k, wet); } return k; };
  /* is there room for something r metres big */
  const fits = (s, l, r = 0) => { const m = Math.abs(l) + r * 0.8; if (room(s, l < 0) < m || r >= 2 && (room(s - r, l < 0) < m || room(s + r, l < 0) < m)) return false; if (!map || !map.taken) return true; point(s, l, 0, v); return !map.taken(v.x, v.z, r); };
  c.tint = map && map.hue ? (col, s, l) => { const k = sunk(s, l); return k > 0.02 ? hue.set(col).lerp(edge[l < 0 ? 0 : 1], k) : col; } : (col) => col; const hue = new THREE.Color(), edge = [map && map.hue, map && (map.shore || map.hue)].map(h => new THREE.Color(h || '#fff'));   // and into its colour
  const scenes = [], people = []; c.note = (s, l, y) => { if (map) scenes.push([s, l, y]); };   // where there is something to look at, for the film
  c.place = (s, l, y) => { const p = at(s, l, y, new THREE.Vector3()); return [p.x, p.y, p.z]; }; const dirt = !!track.road.dirt; c.dirt = dirt;
  c.room = room; c.fits = fits; c.high = s => read(py, s);
  c.world = map && map.ground ? map : null; c.raw = f => { const w = raw; raw = true; try { f(); } finally { raw = w; } };   // raw: heights are counted from the road, not from the land (bridges, roofs)
  c.flat = f => c.world ? () => 0 : map ? (s, d, far) => f(s, d, far) * (1 - sunk(s, far ? -H - d : H + d)) : f;
  c.lay = (s, l, y) => c.world ? 0 : map ? y * (1 - sunk(s, l)) : y;               // the same for a height given by itself
  /* a point beside the road as it is, for a camera */
  const point = (s, lat, y, out) => { const a = read(th, s); return out.set(read(px, s) + Math.sin(a) * lat, read(py, s) + y, read(pz, s) + Math.cos(a) * lat); };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), M = new THREE.Matrix4();
  function basis(s, lat, q) { at(s - 0.6, lat, 0, A); at(s + 0.6, lat, 0, B); B.sub(A).normalize(); const a = read(th, s); R.set(Math.sin(a), 0, Math.cos(a)); U.crossVectors(R, B).normalize(); R.crossVectors(B, U); return q.setFromRotationMatrix(M.makeBasis(B, U, R)); }
  function stand(obj, s, lat, y = 0) { at(s, lat, y, obj.position); basis(s, lat, obj.quaternion); }

  /* ---------- one piece ---------- */
  const group = new THREE.Group(), earth = c.world ? c.world.soil : soil(), solid = airy(paint()), lit = glow(), live = new Map(), ticks = new Set();
  const life = makeLife({ track, group, lite: o.lite, crowd: o.crowd }), V = { look: new THREE.Vector3(), X: new THREE.Vector3(1, 0, 0), F: new THREE.Vector3(0, 0, 1), d: 40, wide: 40, on: false };
  const m0 = 12.4, m1 = m0 + Math.floor((len - 6 - m0) / 2.4 + 1e-6) * 2.4, mats = {};
  const roadMat = k => mats[k] || (mats[k] = airy(new THREE.MeshLambertMaterial({ ...(dirt ? { transparent: true, polygonOffset: true, polygonOffsetFactor: -1 } : {}), map: k === 'start' ? o.tex(-14, m0, { start: true }) : k === 'finish' ? o.tex(m1, len + 12, { finish: true }) : (() => { const t = o.tex(m0, m0 + 24, {}); t.wrapS = THREE.RepeatWrapping; return t; })() })));
  const plain = track.road.base;
  /* a ribbon along the road between two edges; f(s) gives [lat, y] of either edge */
  function ribbon(u0, u1, step, fa, fb, uv, free) {
    const n = Math.max(1, Math.ceil((u1 - u0) / step)), pos = new Float32Array((n + 1) * 6), nor = new Float32Array((n + 1) * 6), tx = new Float32Array((n + 1) * 4), ix = [];
    for (let i = 0; i <= n; i++) { const s = u0 + (u1 - u0) * i / n, a = fa(s), b = fb(s); at(s, a[0], a[1], v, free); v.toArray(pos, i * 6); at(s, b[0], b[1], v, free); v.toArray(pos, i * 6 + 3); if (uv) { const w = uv(s); tx.set([w[0], w[1], w[0], w[2]], i * 4); } if (i < n) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(tx, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  /* where a thing meets the ground it is dark: a soft round spot under each, so that nothing seems to float, also where no
     sun's shadow is laid. As wide as the thing is at its foot; what bridges the road or hangs has none */
  function foot(to, name, q, s, lat, y, turn, size, on) {
    if (/arch|lip|bridge|gate|tunnel|cable|buoy|boat|kite|raft/.test(name)) return; let f = feet.get(q);
    if (!f) { q.computeBoundingBox(); const b = q.boundingBox, p = q.attributes.position, top = b.min.y + Math.min(0.5, (b.max.y - b.min.y) * 0.2), X = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < p.count; i++) if (p.getY(i) <= top) { X[0] = Math.min(X[0], p.getX(i)); X[1] = Math.max(X[1], p.getX(i)); X[2] = Math.min(X[2], p.getZ(i)); X[3] = Math.max(X[3], p.getZ(i)); } f = [(X[0] + X[1]) / 2, (X[2] + X[3]) / 2, (X[1] - X[0]) / 2, (X[3] - X[2]) / 2, b.min.y]; feet.set(q, f); }
    const [sx, sy, sz] = typeof size === 'number' ? [size, size, size] : size, rx = f[2] * sx * 1.45 + 0.08, rz = f[3] * sz * 1.45 + 0.08; if (rx > 5 || rz > 5 || f[4] > 0.4) return; const C = Math.cos(turn), S = Math.sin(turn), n = to.p.length / 3;
    for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const a = f[0] * sx + u * rx, b = f[1] * sz + w * rz; at(s + a * C + b * S, lat - a * S + b * C, y + 0.05, v, !on); v.toArray(to.p, to.p.length); to.uv.push((u + 1) / 2, (w + 1) / 2); } to.ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  function piece(k) {
    const spots = { p: [], uv: [], ix: [] }, g = new THREE.Group(), a = k * PIECE, b = a + PIECE, own = [], add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = mat.isMeshLambertMaterial === true; if (mat === earth) m.renderOrder = -2; else if (dirt && mat.map) m.renderOrder = -1; m.castShadow = mat === solid; g.add(m); own.push(geo); return m; };
    // the road itself, in two halves that lie side by side unless the road parts
    const cuts = [[-14, m0, 'start'], [m0, m1, 'mid'], [m1, len + 12, 'finish']], E = 1e-3;
    for (const [p, q, kind] of cuts) { const u0 = Math.max(a, p), u1 = Math.min(b, q); if (u1 - u0 < 0.01) continue; const U = s => kind === 'mid' ? (s - m0) / 24 : (s - p) / (q - p), w = (mid + H) / W;
      add(ribbon(u0, u1, 1.5, () => [-H, 0], () => [mid - E, 0], s => [U(s), 1, 1 - w]), roadMat(kind)); add(ribbon(u0, u1, 1.5, () => [mid + E, 0], () => [H, 0], s => [U(s), 1 - w, 0]), roadMat(kind)); }
    const L = [], S = [], kb = dirt ? null : track.kerb || ['#e8414f', '#ffffff'];
    // before the garages and beyond the finish the road simply goes on
    for (const [p, q] of [[a, Math.min(b, -14)], [Math.max(a, len + 12), b]]) if (q - p > 0.01) { if (dirt) { const u = p < 0 ? 0 : len + 12, w = (mid + H) / W; add(ribbon(p, q, 3, () => [-H, 0], () => [H, 0], s => [(s - m0) / 24, 1, 0]), roadMat('mid')); } else L.push({ g: ribbon(p, q, 3, () => [-H, 0], () => [H, 0]).toNonIndexed(), col: plain }); }
    if (kb) for (let s = a; s < b - 0.1; s += 1.2) { const col = kb[Math.round((s - a) / 1.2) % 2], e = s + 1.2, gap = gapAt(s + 0.6); curb(L, s, e, -H - 0.4, -H, col); curb(L, s, e, H, H + 0.4, col); if (gap > 0.35) { curb(L, s, e, mid - 0.4, mid - E, col); curb(L, s, e, mid + E, mid + 0.4, col); } }
    track.piece(L, { a, b, k, ...c, land: (f, ds, high, hue) => land(add, own, a, b, f, c.world ? [-1.3, 0, 0.7, 1.6, 2.8] : [-1.3, ...ds], c.world ? (s, d) => d > 1.5 ? -0.16 : -0.1 : high, hue), turf: (u0, u1, step, fa, fb, hue) => { const g = ribbon(u0, u1, step, fa, fb, null, true), p = g.attributes.position, col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (c.world) uv.set(c.world.uv(v.x, v.z), i * 2); else hue(v, u0 + (u1 - u0) * (i >> 1) / (p.count / 2 - 1)).toArray(col, i * 3); } if (c.world) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); else g.setAttribute('color', new THREE.BufferAttribute(col, 3)); add(g, earth); }, grow: list => { if (list.length) { const m = tufts(list); g.add(m); own.push({ dispose: () => m.dispose() }); } }, kit: (name, s, lat, y = 0, turn = 0, size = 1, on = true, white = 0) => { const q = thing(name); if (q && (Math.abs(lat) <= H + 1 || fits(s, lat, 0.6))) { if (c.world || track.world) foot(spots, name, q, s, lat, y, turn, size, on); put(L, q, white ? { white: g => SNOW(g, white) }.white : null, s, lat, y, [0, turn, 0], typeof size === 'number' ? [size, size, size] : size, on); } }, at, gapAt, mid, ribbon, veil: (u0, u1, col, a) => { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: a, depthWrite: false }); own.push(m); for (const [x, y] of [[-H, mid - E], [mid + E, H]]) add(ribbon(u0, u1, 1.5, () => [x, 0.03], () => [y, 0.03]), m); }, liftAt, strip: (u0, u1, step, fa, fb, col, free = false) => { const n = Math.max(1, Math.ceil((u1 - u0) / step)); let i = 0; L.push({ g: ribbon(u0, u1, step, fa, fb, null, free).toNonIndexed(), col: typeof col === 'function' ? v => { const q = i++, t = (Math.floor(q / 6) + [0, 0, 1, 1, 0, 1][q % 6]) / n; return col(v, u0 + (u1 - u0) * t); } : col }); }, put, add, g, live: (kind, s, lat, y = 0, turn = 0, size = 1) => { if (Math.abs(lat) > H + 1 && !fits(s, lat, 0.6)) return; at(s, lat, y, T); people.push([T.x, T.z]); Q.setFromEuler(EU.set(0, read(th, s) + turn, 0)); life.add(k, kind, T, Q, size); }, shine: (geo, col, s, lat, y, rot, scl, on = true) => put(S, geo, col, s, lat, y, rot, scl, on), turned: s => read(th, s), own: x => own.push(x), ticks: f => own.push(f) && ticks.add(f), P: (geo, col, s, lat, y, rot, scl, on = true) => put(L, geo, col, s, lat, y, rot, scl, on), HP });
    if (spots.p.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(spots.p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(spots.uv, 2)); q.setIndex(spots.ix); const m = add(q, under()); m.renderOrder = -0.5; m.name = 'spots'; }
    if (L.length) add(merge(L), solid); if (S.length) add(merge(S), lit);
    signs(g, own, a, b); group.add(g); live.set(k, { g, own });
  }
  /* The land on one side of the road: one smooth skin across all of ds (metres from the road's edge), so there are no
     steps and no stripes. high(s, d): its height; hue(s, d, point): its colour. In a whole world only the verge is built:
     the land itself is there already (race-world.js) and gives the colour. */
  function land(add, own, a, b, f, ds, high, hue) {
    const sg = f ? -1 : 1, n = Math.ceil((b - a) / 2), m = ds.length, W0 = c.world, pos = new Float32Array((n + 1) * m * 3), nor = new Float32Array((n + 1) * m * 3), tx = W0 ? new Float32Array((n + 1) * m * 2) : null, col = W0 ? null : new Float32Array((n + 1) * m * 3), ix = [], p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3(), k = new THREE.Color();
    const spot = (s, d, out) => { at(s, sg * (H + d), d <= 0 ? -0.03 : high(s, d), out); return out; };
    for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const s = a + (b - a) * i / n, d = ds[j], o = i * m + j; spot(s, d, p).toArray(pos, o * 3); spot(s + 0.5, d, q); spot(s - 0.5, d, r); q.sub(r); const e = Math.min(0.5, 0.2 + d * 0.1); spot(s, d + e, r); const y = r.clone(); if (d > 0.01) { spot(s, Math.max(0.01, d - e), r); y.sub(r); } else y.sub(p); q.cross(y).normalize(); if (q.y < 0) q.negate(); if (!isFinite(q.y) || q.y < 0.02) q.set(0, 1, 0); q.toArray(nor, o * 3);
      if (W0) { const u = W0.uv(p.x, p.z); tx[o * 2] = u[0]; tx[o * 2 + 1] = u[1]; } else k.set(hue(s, d, p)).toArray(col, o * 3);
      if (i < n && j < m - 1 && !(W0 && j && c.near(s, 'bridge', -0.4) && c.near(s + (b - a) / n, 'bridge', -0.4))) { const z = o + m;   // no verge beside a bridge: it hung down to the water like a curtain
        if (f) ix.push(o, z, o + 1, o + 1, z, z + 1); else ix.push(o, o + 1, z, z, o + 1, z + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (tx) g.setAttribute('uv', new THREE.BufferAttribute(tx, 2)); else g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(ix); add(g, earth);
  }
  const T = new THREE.Vector3(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), E2 = new THREE.Quaternion(), ONE = [1, 1, 1];
  /* a shape beside the road: turned with it, upright. on = false: it keeps its place where the road parts or humps. */
  function put(L, geo, col, s, lat, y, rot, scl = ONE, on) {
    if (on && Math.abs(lat) > H + 1 && !fits(s, lat, 0.6)) return;
    at(s, lat, y, T, !on); Q.setFromEuler(EU.set(0, read(th, s), 0)); if (rot) Q.multiply(E2.setFromEuler(EU.set(...rot)));
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(M.compose(T, Q, v.set(...scl))); L.push({ g, col: col === null ? OWN(g) : col && col.length === 1 && col.name === 'white' ? col(g) : col });
  }
  const SNOW = (g, w) => { const f = OWN(g), n = g.attributes.normal, k2 = new THREE.Color(); let i = 0; return () => { const k = f(), y = n.getY(i++); return k2.copy(k).lerp(new THREE.Color(0.93, 0.97, 1).multiplyScalar(0.72 + 0.5 * k.g), clamp(w * (0.95 + 0.4 * y), 0, 1)); }; };
  const OWN = g => { const a = g.attributes.color, k = new THREE.Color(); let i = 0; return () => k.fromBufferAttribute(a, i++); };
  const box = new THREE.BoxGeometry(1, 1, 1);
  function curb(L, s, e, l0, l1, col) { const g = box.toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { at(p.getX(i) < 0 ? s : e, p.getZ(i) < 0 ? l0 : l1, 0.07 + p.getY(i) * 0.14, v); p.setXYZ(i, v.x, v.y, v.z); } L.push({ g, col }); }
  /* every 25 words their number, or the quarters of a short road */
  function signs(g, own, a, b) {
    const list = [], n = o.words || 0; if (c.long && n) { const one = len / n; for (let i = Math.max(1, Math.ceil(a / one / 25)); i * 25 * one < b && i * 25 < n; i++) list.push([i * 25 * one, String(i * 25)]); } else if (!c.long) for (const q of [25, 50, 75]) if (len * q / 100 >= a && len * q / 100 < b) list.push([len * q / 100, q + '%']);
    for (const [s, txt] of list) { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48; const x = cv.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '800 40px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 27);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(2.7, 1).rotateX(-HP), mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), m = new THREE.Mesh(geo, mat); stand(m, s, H - 1.15, 0.012); g.add(m); own.push(geo, mat, t); }
  }
  function drop(k) { const p = live.get(k); live.delete(k); life.gone(k); group.remove(p.g); for (const x of p.own) if (typeof x === 'function') ticks.delete(x); else x.dispose(); }
  const lo = Math.floor(S0 / PIECE) + 1, hi = Math.floor((len + AFTER) / PIECE) - 1;
  /* what a to b needs, now; and one more piece ahead when there is time (spare) */
  function show(a, b, spare) {
    const k0 = Math.max(lo, Math.floor((a - 14) / PIECE)), k1 = Math.min(hi, Math.floor((b + 14) / PIECE)); let made = 0;
    for (let k = k0; k <= k1; k++) if (!live.has(k)) { piece(k); made++; }
    if (spare && !made && k1 + 1 <= hi && !live.has(k1 + 1)) { piece(k1 + 1); made++; }
    for (const k of [...live.keys()]) if (k < k0 - 1 || k > k1 + 2) { drop(k); made++; }
    if (made) life.sort(); return made;
  }
  /* The camera: outside the bend, across from the middle of the picture, as
     far away as everything between a and b needs. It never rolls. */
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), F = new THREE.Vector3(), look = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function view(cam, a, b, { el = 0.86, top = 2.6, fill = 1, low = 0.6, land = 0, foot = 0 } = {}) {
    // foot: the share of the picture's height at the bottom that the faces' line covers, so the road stays above it
    const vt = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), vf = vt * (1 - foot), hf = vt * cam.aspect, n = 9, pts = [];
    at(a, 0, 0, A, true); at(b, 0, 0, B, true); X.subVectors(B, A); const rise = X.y; X.y = 0; X.normalize();
    F.set(-X.z, 0, X.x);                                               // from the road towards the camera
    F.multiplyScalar(Math.cos(el)).addScaledVector(UP, Math.sin(el));  // unit vector from what is looked at to the camera
    Y.crossVectors(F, X).normalize();
    for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n, g = gapAt(s) / 2; at(s, -H - g - 0.4, top, v, true); pts.push(v.dot(X), v.dot(Y), v.dot(F)); if (land && i > 2 && i < n - 2) { at(s, -H - g - land, 0.6 * land, v, true); pts.push(v.dot(X), v.dot(Y), v.dot(F)); } at(s, H + g + low, 0, v, true); pts.push(v.dot(X), v.dot(Y), v.dot(F)); }
    // the middle of the picture, then how far back
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pts.length; i += 3) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; at((a + b) / 2, 0, 0, look, true); const cf = look.dot(F);
    let d = 1; for (let i = 0; i < pts.length; i += 3) d = Math.max(d, Math.abs(pts[i] - cx) / hf + pts[i + 2] - cf, Math.abs(pts[i + 1] - cy) / (vf * fill) + pts[i + 2] - cf);
    look.set(0, 0, 0).addScaledVector(X, cx).addScaledVector(Y, cy).addScaledVector(F, cf);
    if (foot) look.addScaledVector(Y, -foot * vt * d);
    cam.position.copy(look).addScaledVector(F, d); cam.up.copy(UP); cam.lookAt(look); V.look.copy(look); V.X.copy(X); V.F.set(-X.z, 0, X.x); V.d = d; V.wide = 2 * d * hf; V.on = true; return { d, rise };
  }
  /* the film's camera (race-fly.js) isn't view()'s: it says itself where what flies and drifts belongs */
  function eye(at3, x, f, d, wide) { V.look.copy(at3); V.X.copy(x); V.F.copy(f); V.d = d; V.wide = wide; V.on = true; }
  return { group, people, width: W, len, words: o.words, at, point, room, fits, scenes, stand, show, view, eye, marks: c.marks, way, gapAt, mid,
    tick(t, s) { wind(s && s.calm ? 0 : t); for (const f of ticks) f(t); life.tick(t, s || { joy: 0.5, calm: 0 }, V.on ? V : null); },
    dispose() { for (const k of [...live.keys()]) drop(k); life.dispose(); if (!c.world) earth.dispose(); for (const k in mats) { mats[k].map.dispose(); mats[k].dispose(); } solid.dispose(); lit.dispose(); box.dispose(); group.removeFromParent(); } };
}
