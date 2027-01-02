/* room-map.js : where something fits in a garage of My house, by its measured shape (the owner, 26 Dec 2026: "allowing the users a way to
   adjust where the furnishings go", and earlier that day: "How can we prevent this from happening moving forward? All this clipping").
   The room and every piece are measured from their own faces, on a grid of 3 cm (6 cm in height), so a new home or a new piece needs nothing typed in.
     const M = map(room)            one home: its ground, its walls, what stands and hangs in it, and what is kept free (KEEP)
     const P = shape(meshes, o)     one piece, in its own metres; o.round: it turns, so all the way round counts
     M.busy(list)                   the room with these pieces in it: [{ P, s, x, y, z, q, rug }]
     M.fits(kind, P, s, at, B)      null, or how it stands there: { x, y, z, q }; B: from busy(); at: { x, z, q } on the floor or under the ceiling, { w, a, y } on a wall
     M.near(kind, P, s, at, B, far, test) the nearest place for which test says something, not further away than far
     M.clear(x, z, r, high, B)      may somebody that wide and that high stand there: for a walk through the garage
   Knows nothing about what a piece is called or costs. arrange.js moves things with it, furnish3d.js asks it about everything that is read from an account. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
export const CELL = .03, STEP = .06, OFF = .036; /* OFF: what hangs is measured this far off its wall, or the wall itself would be in its way */ const X0 = -4.2, Z0 = -3.12, NX = 280, NZ = 250, TOP = 64, FINE = .017, HP = Math.PI / 2;
/* the walls: 0 left, 1 back, 2 right; q: how what hangs there is turned */
export const WALLS = [{ q: HP, min: -2.8, max: 2 }, { q: 0, min: -3.6, max: 3.6 }, { q: -HP, min: -2.7, max: 2 }];
/* Always free. The plate and whatever turns on it, beside the character (a: every car, every vehicle) and while somebody sits on it (b), as far out as they reach in
   each 30 cm of height; the way out for the car; and where the character stands, as far as anything of it reaches at rest and in every pose, but for the front, which is
   free anyway, so that nothing hides anybody. (stand: a little nearer to us than in a garage nobody has arranged, which leaves more floor behind them.) All of it measured, in centimetres; tests/arrange.mjs measures again */
export const KEEP = { a: { at: [1.12, -.35], r: [175, 214, 212, 203, 188, 159, 133, 196, 192, 166] }, b: { at: [.2, .35], r: [143, 153, 163, 166, 182, 182, 146, 134, 179, 196, 188, 96, 36] }, plate: 2.02, way: [-1.35, 1.95, 2.3], front: 2.75, left: -3.6, right: 3.6, stand: [-1.15, 1.5], before: .62 };
export const REACH = { dolphin: [48, 49, 64, 72, 73, 100, 104, 107, 105, 93, 75, 0], cockatoo: [55, 71, 74, 82, 92, 89, 79, 69, 74, 73, 30, 0], kookaburra: [91, 106, 128, 125, 123, 119, 123, 125, 101, 44, 2, 0], wallaby: [120, 122, 111, 111, 97, 84, 84, 99, 93, 69, 51, 46, 55], wombat: [85, 77, 95, 97, 92, 86, 92, 90, 67, 77, 57, 0], koala: [57, 74, 94, 95, 108, 110, 106, 103, 98, 97, 47, 0], kangaroo: [96, 95, 94, 94, 93, 77, 79, 72, 71, 64, 63, 0], turtle: [52, 72, 87, 94, 89, 81, 84, 88, 72, 75, 57, 0], platypus: [110, 110, 108, 126, 111, 86, 88, 93, 79, 72, 22, 0], magpie: [99, 128, 158, 164, 165, 164, 158, 166, 155, 117, 32, 0] };
/* Wally's row goes one further up: his own pose jumps right out of the picture, so nothing hangs above him (that is as high as anything can hang) */
/* who reaches further than KEEP.b on a vehicle: Wally's long tail behind him on the glider, Maggie's wing tip on the skateboard */
export const LONG = { wallaby: { 4: 205, 5: 209 }, magpie: { 3: 173 } };
/* the one piece each home is known by: nothing hangs or stands before it. Left, right, low, high, and how far it reaches into the room */
export const SIGN = { dolphin: [1.85, 3.5, 0, 2.3, -2.1], wombat: [1.7, 3.45, 1.1, 2.5, -2.3], turtle: [1.65, 3.35, 0, 2.55, -2.1], cockatoo: [1.7, 3.5, 0, 2.35, -2.0], koala: [.35, 2.65, 1.1, 3.25, -2.0], platypus: [1.85, 3.4, .45, 2.85, -2.25], kookaburra: [1.95, 3.6, 0, 2.75, -1.5], kangaroo: [1.9, 2.8, 1.2, 3.6, -1.75], magpie: [1.85, 3.45, 0, 2.85, -1.95], wallaby: [2.2, 3.55, 0, 2.25, -1.6] };
/* every point of a mesh's faces, closer together than the grid is fine. B, [low corner, high corner]: a face that lies outside it altogether is left out. A room is measured
   within its grid only: the sky round about hangs 70 metres away, and dotting it every 17 mm made 200 million points for nothing. The page stood still for six seconds on a fast
   computer, at the first press on any piece that asks for its place (the owner, 2 Jan 2027: "the garage froze when pressing on any of the keepsakes") */
function* points(mesh, M, put, B) {
  const P = mesh.geometry.attributes.position, I = mesh.geometry.index, n = I ? I.count : P.count, W = new Float64Array(P.count * 3), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { if (i % 3000 === 2999) yield; v.fromBufferAttribute(P, i).applyMatrix4(M); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }
  const out = (a, b, c, k) => Math.max(W[a + k], W[b + k], W[c + k]) < B[0][k] || Math.min(W[a + k], W[b + k], W[c + k]) > B[1][k]; let held = 0; for (let t = 0; t < n; t += 3) { if (++held > 400) { held = 0; yield; } let a = (I ? I.getX(t) : t) * 3, b = (I ? I.getX(t + 1) : t + 1) * 3, c = (I ? I.getX(t + 2) : t + 2) * 3; const L = (p, q) => Math.hypot(W[p] - W[q], W[p + 1] - W[q + 1], W[p + 2] - W[q + 2]); if (B && (out(a, b, c, 0) || out(a, b, c, 1) || out(a, b, c, 2))) continue; let ab = L(a, b), bc = L(b, c), ca = L(c, a);
    while (ab > ca + 1e-9 || bc < ca - 1e-9) { const k = a; a = b; b = c; c = k; const m = ab; ab = bc; bc = ca; ca = m; if (ab <= bc && ca <= bc || ab === bc && bc === ca) break; }      // from the corner opposite the longest side
    const x = W[a], y = W[a + 1], z = W[a + 2], ux = W[b] - x, uy = W[b + 1] - y, uz = W[b + 2] - z, wx = W[c] - x, wy = W[c + 1] - y, wz = W[c + 2] - z, i1 = Math.max(1, Math.ceil(ab / FINE)), k1 = Math.max(1, Math.ceil(ca / FINE)), ny = uz * wx - ux * wz, flat = Math.abs(ny) > .7 * Math.hypot(uy * wz - uz * wy, ny, ux * wy - uy * wx);
    for (let i = 0; i <= i1; i++) { const u = i / i1, m = Math.floor(k1 * (1 - u) + 1e-6); held += m / 50; if (held > 400) { held = 0; yield; } for (let k = 0; k <= m; k++) { const w = k / k1; put(x + ux * u + wx * w, y + uy * u + wy * w, z + uz * u + wz * w, flat); } } }
}
const through = g => { let r; do r = g.next(); while (!r.done); return r.value; };      // all of it in one go
const seen = (o, top) => { for (let q = o; q && q !== top; q = q.parent) if (!q.visible) return false; return true; };
/* a piece: its points, one for each two centimetres it fills, in the piece's own metres. The last of them, from soft on, are the room for whoever sits there:
   the one who poses beside it is the same person, so that place may lie within their reach */
export function shape(list, o = {}) {
  const had = new Set(), out = [], k = .02, put = (x, y, z) => { const key = (Math.round(x / k) + 512) * 1048576 + (Math.round(y / k) + 512) * 1024 + Math.round(z / k) + 512; if (had.has(key)) return; had.add(key); out.push(x, y, z); };
  for (const { mesh, m, soft } of list) if (!soft) through(points(mesh, m, put)); const hard = out.length; for (const { mesh, m, soft } of list) if (soft) through(points(mesh, m, put)); let P = new Float32Array(out);
  if (o.round) { const far = new Map(); for (let i = 0; i < P.length; i += 3) { const y = Math.round(P[i + 1] / .04), r = Math.hypot(P[i], P[i + 2]); if (!(far.get(y) >= r)) far.set(y, r); } const R = []; for (const [y, r] of far) for (let d = r; d > 0; d -= .03) { const n = Math.ceil(2 * Math.PI * d / .03); for (let j = 0; j < n; j++) R.push(Math.cos(j / n * 2 * Math.PI) * d, y * .04, Math.sin(j / n * 2 * Math.PI) * d); } P = new Float32Array(R); }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } return { P, lo, hi, soft: o.round ? P.length : hard };
}
/* The same as a piece of work that stops for breath after every few hundred faces: for (const x of making(room, id)), or next() until it is done, whose value is the map.
   A room is some 40,000 faces, a quarter of a second on a fast computer and two on a slow one: nobody's press may wait for that (furnish3d.js, soon) */
export const map = (room, id) => through(making(room, id));
export function* making(room, id) {
  const N = NX * NZ, lo = new Uint32Array(N), hi = new Uint32Array(N), kl = new Uint32Array(N), kh = new Uint32Array(N), ground = new Uint8Array(N), roof = new Float32Array(N).fill(9), front = [0, 1, 2].map(() => new Float32Array(NZ > NX ? NZ * TOP * 2 : NX * TOP * 2).fill(-9)), g = room.group; g.updateMatrixWorld(true);
  const bit = (L, H, i, y) => { const k = Math.floor(y / STEP); if (k < 0 || k >= TOP) return; if (k < 32) L[i] |= 1 << k; else H[i] |= 1 << (k - 32); };
  const put = (x, y, z, flat) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); if (i < 0 || j < 0 || i >= NX || j >= NZ) return; const c = j * NX + i;
    if (y < .04) { if (flat && y > -.05) { if (y > .03) ground[c] = 2; else if (!ground[c]) ground[c] = 1; } return; }      // 2: a sill or a step, too low to be in the way of feet, and nothing stands on it
    bit(lo, hi, c, y); if (y > 3.3 && y < roof[c]) roof[c] = y;
    const r = Math.floor(y / CELL); if (r < TOP * 2) { if (x < -2.9 && x > front[0][j * TOP * 2 + r]) front[0][j * TOP * 2 + r] = x; if (z < -2.35 && z > front[1][i * TOP * 2 + r]) front[1][i * TOP * 2 + r] = z; if (x > 2.9 && -x > front[2][j * TOP * 2 + r]) front[2][j * TOP * 2 + r] = -x; } };
  const loose = Object.values(room.pieces || {}), inside = (o, p) => { for (let q = o; q; q = q.parent) if (q === p) return true; return false; };
  const L = []; g.traverse(m => { if (!m.isMesh || !m.material || m.material.transparent || m.geometry.parameters || !m.geometry.attributes.position || inside(m, room.plate) || inside(m, room.rug) || loose.some(p => inside(m, p)) || !seen(m, g) && !/^m-/.test(m.name)) return; L.push(m); });
  for (const m of L) { const moves = m.name && m.name !== 'room' && !/^m-/.test(m.name); yield* points(m, m.matrixWorld, moves ? (x, y, z, f) => { for (const d of [-.08, 0, .08]) put(x + d, y, z, f); } : put, [[X0 - .1, -.06, Z0 - .1], [X0 + NX * CELL + .1, 9.1, Z0 + NZ * CELL + .1]]); }
  /* kept free */
  const far = REACH[id] || REACH.koala, seat = KEEP.b.r.map((r, n) => LONG[id] && LONG[id][n] || r), sign = SIGN[id], stand = [KEEP.stand[0] - (room.aside || 0), KEEP.stand[1]], plate = c => { const x = X0 + (c % NX + .5) * CELL, z = Z0 + ((c / NX | 0) + .5) * CELL; return Math.hypot(x - KEEP.a.at[0], z - KEEP.a.at[1]) < KEEP.plate || Math.hypot(x - KEEP.b.at[0], z - KEEP.b.at[1]) < KEEP.plate; };
  const slab = (c, y0, y1) => { for (let y = y0 + .01; y < y1; y += STEP) bit(kl, kh, c, y); };
  for (let c = 0; c < N; c++) { if (c % 1500 === 0) yield; const x = X0 + (c % NX + .5) * CELL, z = Z0 + ((c / NX | 0) + .5) * CELL; if (plate(c)) slab(c, 0, .12);
    for (const [[a, b], r] of [[KEEP.a.at, KEEP.a.r], [KEEP.b.at, seat], [stand, far]]) { const d = Math.hypot(x - a, z - b) * 100; for (let n = 0; n < r.length; n++) if (d < r[n]) slab(c, n * .3, n * .3 + .3); }
    if (sign && x > sign[0] && x < sign[1] && z < sign[4]) slab(c, sign[2], sign[3]);
    if (Math.abs(x - stand[0]) < KEEP.before && z > stand[1]) slab(c, 0, 2.7); if (x > KEEP.way[0] && x < KEEP.way[1] && z < 0) slab(c, 0, KEEP.way[2]); }
  /* what the pieces fill */
  const busy = (list = []) => { const B = { lo: new Uint32Array(N), hi: new Uint32Array(N), rug: new Uint8Array(N) }; for (const p of list) { const C = Math.cos(p.q) * p.s, S = Math.sin(p.q) * p.s, P = p.P.P; for (let i = 0; i < P.length; i += 3) { const x = p.x + P[i] * C + P[i + 2] * S, z = p.z - P[i] * S + P[i + 2] * C, a = Math.floor((x - X0) / CELL), b = Math.floor((z - Z0) / CELL); if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const c = b * NX + a; if (p.rug) B.rug[c] = 1; else bit(B.lo, B.hi, c, Math.max(.001, p.y + P[i + 1] * p.s)); } } return B; };
  const none = busy();
  /* the point that was in the way a moment ago is asked first: three centimetres further on it mostly still is, and a search close by took 50 ms for a beanbag (v2.1163.0) */
  function free(kind, P, s, at, B) {
    const C = Math.cos(at.q) * s, S = Math.sin(at.q) * s, L = P.P, rug = kind === 'rug', floor = rug || kind === 'floor';
    for (let n = 0, i = P.hit < L.length ? P.hit : 0; n < L.length; n += 3, i += 3, i < L.length || (i = 0)) { const x = at.x + L[i] * C + L[i + 2] * S, z = at.z - L[i] * S + L[i + 2] * C, y = at.y + L[i + 1] * s, a = Math.floor((x - X0) / CELL), b = Math.floor((z - Z0) / CELL); if (a < 0 || b < 0 || a >= NX || b >= NZ) return P.hit = i, false; const c = b * NX + a;
      if ((floor || kind === 'lamp') && (z > KEEP.front || x < KEEP.left || x > KEEP.right) || floor && L[i + 1] * s < .06 && ground[c] !== 1) return P.hit = i, false; if (rug) { if (B.rug[c] || lo[c] & 7 || plate(c)) return P.hit = i, false; continue; }
      const k = Math.floor(Math.max(y, .001) / STEP), own = i < P.soft; if (k >= TOP) continue; if (k < 32 ? (lo[c] | (own ? kl[c] : 0) | B.lo[c]) & 1 << k : (hi[c] | (own ? kh[c] : 0) | B.hi[c]) & 1 << (k - 32)) return P.hit = i, false; }
    return true;
  }
  /* on a wall: as far out as the wall is there, on a part of it that is even; a garland holds on to it with its two ends only, and hangs clear of what is between them */
  function wall(P, s, at, garland) {
    const F = front[at.w], W = WALLS[at.w], L = P.P, turn = at.w === 0 ? -1 : 1, o = at.w === 1 ? X0 : Z0; let most = -9, least = 9, holes = 0, all = 0; const had = new Set(), side = Math.max(-P.lo[0], P.hi[0]) * .93; if (at.a + P.lo[0] * s < W.min || at.a + P.hi[0] * s > W.max) return null;
    for (let i = 0; i < L.length; i += 3) { const mid = garland && Math.abs(L[i]) < side, a = Math.floor((at.a + turn * L[i] * s - o) / CELL), r = Math.floor((at.y + L[i + 1] * s) / CELL); if (r < 0 || r >= TOP * 2) return null; const k = a * TOP * 2 + r; if (had.has(k)) continue; had.add(k); const f = F[k]; if (mid) { if (f > most) most = f; continue; } all++; if (f < -8) { holes++; continue; } if (f > most) most = f; if (f < least) least = f; }
    if (!all || holes > all * .04 || most - least > (garland ? .3 : .075)) return null; const d = most - P.lo[2] * s + .004; return at.w === 0 ? { x: d, y: at.y, z: at.a, q: W.q } : at.w === 1 ? { x: at.a, y: at.y, z: d, q: 0 } : { x: -d, y: at.y, z: at.a, q: W.q };
  }
  function fits(kind, P, s, at, B = none) {
    if (kind === 'wall' || kind === 'garland') { const p = wall(P, s, at, kind === 'garland'); if (!p) return null; const off = OFF, t = { ...p, x: p.x + Math.sin(p.q) * off, z: p.z + Math.cos(p.q) * off }; return free('wall', P, s, t, B) ? p : null; }
    const p = { x: at.x, y: at.y || 0, z: at.z, q: at.q || 0 }; return free(kind, P, s, p, B) ? p : null;
  }
  const flat = k => k === 'wall' || k === 'garland';
  function near(kind, P, s, at, B, far, test) {      // test: the caller's own question, asked for each place
    for (let r = .03; r <= far + 1e-6; r += r < .3 ? .03 : .06) { const n = Math.max(8, Math.round(2 * Math.PI * r / (r < .3 ? .03 : .08))); for (let i = 0; i < n; i++) { const c = Math.cos(i / n * 2 * Math.PI) * r, d = Math.sin(i / n * 2 * Math.PI) * r, t = flat(kind) ? { ...at, a: at.a + c, y: at.y + d } : { ...at, x: at.x + c, z: at.z + d }, q = test(t); if (q) return q; } } return null;
  }
  const clear = (x, z, r, high, B = none) => { for (let a = -r; a <= r; a += CELL) for (let b = -r; b <= r; b += CELL) { if (a * a + b * b > r * r) continue; const i = Math.floor((x + a - X0) / CELL), j = Math.floor((z + b - Z0) / CELL); if (i < 0 || j < 0 || i >= NX || j >= NZ) return false; const c = j * NX + i, n = Math.ceil(high / STEP); for (let k = 1; k < n; k++) if (k < 32 ? (lo[c] | B.lo[c]) & 1 << k : (hi[c] | B.hi[c]) & 1 << (k - 32)) return false; } return true; };
  const above = (x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? 9 : roof[j * NX + i]; };
  return { busy, fits, near, clear, above, raw: { lo, hi, kl, kh, ground, roof, front, NX, NZ, X0, Z0 } };
}
