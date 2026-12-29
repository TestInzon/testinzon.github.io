/* world-ground.js · one ground for the whole world, asked in the village's own flat metres (x east, z south), wherever somebody is
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "I thought this was meant to be 1 map"; "Navigation must feel as freeing and even less restrictive than super mario 64 and sky".
     const map = wide(walkmap(…))      the village's own table inside R metres; beyond it whatever land has been laid there: map.lay(land), and before that nothing one could walk on
       as before: free, height, kind, slope, clear, slide, way, block, build, w (the village's table alone)
       more:      top(x, z)   how high the highest solid thing there is that one could stand on      solids(x, z, r)   [{ x, z, r, y0, y1, what }] trunks and boulders round a spot
                  deep(x, z)  metres of water, 0 on land      edge(x, z)   null, or { x, z } the way back for whoever flies too far out over the sea      home(x, z)   in the village
     const land = field({ head, h, k, … })   a land of tools/world: heights and kinds of a grid. What is drawn (world-beyond.js) are the same numbers: nobody is stopped by what isn't seen */
export const R = 104;
const KIND = ['road', 'stone', 'grass', 'sand', 'wood', 'snow', 'water'], KNEE = .42 /* so deep one wades */;
export function wide(M) {
  let L = null; const inside = (x, z) => x * x + z * z < R * R, out = (x, z) => !!L && !inside(x, z), X = { ...M };
  X.home = inside; X.lay = l => { L = l; }; Object.defineProperty(X, 'land', { get: () => L });
  X.free = (x, z) => out(x, z) ? L.free(x, z) : M.free(x, z);
  X.height = (x, z) => out(x, z) ? L.height(x, z) : M.height(x, z);
  X.kind = (x, z) => out(x, z) ? L.kind(x, z) : M.kind(x, z);
  X.top = (x, z) => out(x, z) ? L.top(x, z) : M.height(x, z);
  X.crown = (x, z) => out(x, z) ? L.crown(x, z) : -99; /* how high the leaves over it reach: whoever comes down from above lands on them */
  X.level = (x, z) => out(x, z) ? L.level : M.w.water ?? -6.3;
  X.solids = (x, z, r = 2) => L ? L.solids(x, z, r) : [];
  X.deep = (x, z) => out(x, z) ? L.deep(x, z) : M.kind(x, z) === 'water' ? Math.max(0, (M.w.water ?? -6.3) - M.height(x, z)) : 0;
  X.edge = (x, z) => { if (L) return L.edge(x, z); const r = Math.hypot(x, z); return r > R ? { x: -x / r, z: -z / r } : null; };
  X.slope = (x, z) => { if (!out(x, z)) return M.slope(x, z); const d = .5; return [(L.height(x + d, z) - L.height(x - d, z)) / (2 * d), (L.height(x, z + d) - L.height(x, z - d)) / (2 * d)]; };
  X.clear = (x, z, r) => { if (!X.free(x, z)) return false; for (let i = 0; i < 8; i++) if (!X.free(x + Math.cos(i * Math.PI / 4) * r, z + Math.sin(i * Math.PI / 4) * r)) return false; return true; };
  X.slide = (x, z, dx, dz) => X.free(x + dx, z + dz) ? [x + dx, z + dz] : X.free(x + dx, z) ? [x + dx, z] : X.free(x, z + dz) ? [x, z + dz] : [x, z];
  /* a way that was tapped: in the village its own table knows it; out here one goes straight, and round whatever stands there, a metre a step */
  X.way = (x0, z0, x1, z1) => { if (!L || inside(x0, z0) && inside(x1, z1)) return M.way(x0, z0, x1, z1); const w = around(X, x0, z0, x1, z1); return w || (inside(x0, z0) || inside(x1, z1) ? null : [[x0, z0], [x1, z1]]); };
  return X;
}
function around(X, x0, z0, x1, z1) {
  const passes = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .3); let y = X.height(...a); for (let i = 1; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, h = X.height(x, z); if (!X.free(x, z) || Math.abs(h - y) > .9) return false; y = h; } return true; };
  const A = [x0, z0], Z = [x1, z1]; if (passes(A, Z)) return [A, Z]; const far = Math.hypot(x1 - x0, z1 - z0), C = far > 90 ? 2 : 1, id = (i, j) => i + ',' + j, at = (i, j) => [x0 + i * C, z0 + j * C], gi = Math.round((x1 - x0) / C), gj = Math.round((z1 - z0) / C), H = [[0, 0, 0]], G = new Map([[id(0, 0), 0]]), from = new Map(), done = new Set(), est = (i, j) => { const a = Math.abs(i - gi), b = Math.abs(j - gj); return Math.max(a, b) + .414 * Math.min(a, b); };
  const push = e => { let i = H.push(e) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; for (let i = 0;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return t; };
  let ok = false; while (H.length && done.size < 6000) { const [, i, j] = pop(), k = id(i, j); if (done.has(k)) continue; done.add(k); if (Math.abs(i - gi) < 1 && Math.abs(j - gj) < 1) { ok = true; break; } const p = at(i, j), y = X.height(...p); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const n = id(i + a, j + b); if (done.has(n)) continue; const q = at(i + a, j + b), h = X.height(...q); if (!X.free(...q) || !X.free((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) continue; const g = G.get(k) + (a && b ? 1.414 : 1) + Math.abs(h - y) * .5; if (g < (G.get(n) ?? 1e9)) { G.set(n, g); from.set(n, [i, j]); push([g + est(i + a, j + b), i + a, j + b]); } } }
  if (!ok) return null; const P = [Z]; for (let e = [gi, gj]; e; e = from.get(id(...e))) P.push(at(...e)); P.push(A); P.reverse(); const O = [A]; let i = 0; while (i < P.length - 1) { let k = Math.min(P.length - 1, i + 40); while (k > i + 1 && !passes(P[i], P[k])) k--; O.push(P[k]); i = k; } return O;
}
/* the file: tools/world/kit.py write() */
export async function open(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('land missing: ' + url); let b = await r.arrayBuffer(); if (new Uint8Array(b, 0, 1)[0] !== 76) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const V = new DataView(b), n = V.getUint32(4, true), B = new Uint8Array(b), head = JSON.parse(new TextDecoder().decode(B.subarray(8, 8 + n))), P = {}; let at = 8 + n; for (const [k, l] of head.parts) { P[k] = B.subarray(at, at + l); at += l; } return { head, P };
}
/* breathe: TPGL.breather, so that unpacking never holds a picture up */
/* kin: the land it is laid beside (kin.join): what stands on either and the bridges between them are kept in one list */
export async function field({ head: w, P }, breathe, kin) {
  const { nx, nz, s, box } = w, n = nx * nz, H = new Float32Array(n), up = new Int32Array(nx), x0 = box[0], z0 = box[1], lo = P.h.subarray(0, n), hi = P.h.subarray(n), rest = async () => { const q = breathe && breathe(); if (q) await q; };
  for (let j = 0, i = 0; j < nz; j++) { let a = 0; for (let c = 0; c < nx; c++, i++) { up[c] = (up[c] + ((lo[i] | hi[i] << 8) << 16 >> 16)) | 0; a += up[c]; H[i] = w.lo + a * w.unit; } if (j % 40 === 39) await rest(); }
  const K = new Uint8Array(n).fill(2); if (P.k) for (let i = 0, q = 0; i < P.k.length; i += 2) { K.fill(P.k[i], q, q + P.k[i + 1]); q += P.k[i + 1]; }
  /* between four points the ground is two flat faces, the very same as in the picture (the fold runs from the north-west to the south-east) */
  const ground = (x, z) => { const u = Math.min(nx - 1.001, Math.max(0, (x - x0) / s)), v = Math.min(nz - 1.001, Math.max(0, (z - z0) / s)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * nx + i, h00 = H[q], h11 = H[q + nx + 1]; return a > b ? h00 + (H[q + 1] - h00) * a + (h11 - H[q + 1]) * b : h00 + (H[q + nx] - h00) * b + (h11 - H[q + nx]) * a; };
  /* a bench stands with all four feet on the ground: the evenest spot within a step and a half of where it was laid (on the Mountain's top two stood half over the edge) */
  const lanes = [w.road, w.way, w.path, ...(w.ways || [])].filter(Boolean).flat(), lane = (x, z) => { let d = 9; for (let i = 0; i < lanes.length - 1; i++) { const a = lanes[i], c = lanes[i + 1], p = c[0] - a[0], q = c[1] - a[1], l = p * p + q * q; if (Math.abs(a[0] - x) > 40 || Math.abs(a[1] - z) > 40 || l > 900 || !l) continue; const t = Math.min(1, Math.max(0, ((x - a[0]) * p + (z - a[1]) * q) / l)); d = Math.min(d, Math.hypot(a[0] + p * t - x, a[1] + q * t - z)); } return d; };
  for (const b of w.benches || []) { let best = 1e9, to = null; const from = Math.min(2.6, lane(b[0], b[1])) /* never nearer to the way than it was */; for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const x = b[0] + i * .24, z = b[1] + j * .24, d = Math.hypot(i, j) * .24; if (d > 1.7 || lane(x, z) < from - .01) continue; const sn = Math.sin(b[2]), cs = Math.cos(b[2]), Y = [[0, 0], [.72, .26], [.72, -.31], [-.72, .26], [-.72, -.31]].map(([u, v]) => ground(x + u * cs + v * sn, z - u * sn + v * cs)), e = Math.max(...Y) - Math.min(...Y), c = Math.max(0, e - .10) + d * .03; if (c < best) { best = c; to = [x, z]; } } b[0] = to[0]; b[1] = to[1]; }
  const has = (x, z) => x >= x0 && z >= z0 && x <= box[2] && z <= box[3];
  /* what stands there, in cells of four metres */
  const C = 4, cells = kin ? kin.cells : new Map(), key = (x, z) => Math.floor(x / C) * 4096 + Math.floor(z / C), put = o => { const e = o.r + .1; for (let a = Math.floor((o.x - e) / C); a <= Math.floor((o.x + e) / C); a++) for (let b = Math.floor((o.z - e) / C); b <= Math.floor((o.z + e) / C); b++) { const k = a * 4096 + b; (cells.get(k) || cells.set(k, []).get(k)).push(o); } };
  /* crowns: { x, z, r, up(dx, dz) → how high its leaves reach there, or -99 } */
  const leaves = kin ? kin.leaves : new Map(), shade = o => { for (let a = Math.floor((o.x - o.r) / C); a <= Math.floor((o.x + o.r) / C); a++) for (let b = Math.floor((o.z - o.r) / C); b <= Math.floor((o.z + o.r) / C); b++) { const k = a * 4096 + b; (leaves.get(k) || leaves.set(k, []).get(k)).push(o); } };
  /* decks one walks over: { x, z, q, half (along), wide, y, high? (how far its middle is raised), up? (how much it climbs in a metre) } a bridge, a jetty */
  const decks = kin ? kin.decks : [], deck = (x, z) => { for (const d of decks) { const a = x - d.x, b = z - d.z; if (Math.abs(a) > d.half + 3 || Math.abs(b) > d.half + 3) continue; const sn = Math.sin(d.q), cs = Math.cos(d.q), l = a * sn + b * cs, m = a * cs - b * sn; if (Math.abs(l) <= d.half && Math.abs(m) <= d.wide) return d.y + (d.up || 0) * l + (d.high ? d.high * (1 - (l / d.half) ** 2) : 0); } return null; };
  /* what was built up there: its walls, steps and roofs as heights over its own ground (Stamp's hall; tools/world/hall.mjs). A step is walked up, a wall stands in the way, a roof one can land on */
  const B = w.hall && P.hall && w.mountain ? { ...w.hall, H: P.hall, x: w.mountain.x, z: w.mountain.z, y: w.mountain.top, sn: Math.sin(w.mountain.q), cs: Math.cos(w.mountain.q) } : null, STEP = 1.05;
  /* and whatever else is built there, a barn, a silo: { x, z, q, y, s (size), c, nx, nz, x0, z0, H } heights in tenths of a metre over y, first what stops one, then what one lands on from above, eaves and all */
  const houses = kin ? kin.houses : [] /* one list for all lands, as the decks: a bridge lies over two of them */, cellOf = (x, z, eaves) => { let y = -1e9 /* the sea lies at -6.3: what stands low there counts too */; for (const o of houses) { const a = x - o.x, b = z - o.z; if (a * a + b * b > o.far) continue; const u = ((a * o.cs - b * o.sn) / o.s - o.x0) / o.c - .5, v = ((a * o.sn + b * o.cs) / o.s - o.z0) / o.c - .5, i = Math.round(u), j = Math.round(v); if (i < 0 || j < 0 || i >= o.nx || j >= o.nz) continue; const n = o.nx * o.nz, k = j * o.nx + i, t = o.H[k] || (eaves ? o.H[n + k] : 0); if (!t) continue; let S = 0, K = 0; const i0 = Math.floor(u), j0 = Math.floor(v); for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) { const I = i0 + p, J = j0 + q; if (I < 0 || J < 0 || I >= o.nx || J >= o.nz) continue; const m = J * o.nx + I, h = o.H[m] || (eaves ? o.H[n + m] : 0), w_ = (p ? u - i0 : 1 - u + i0) * (q ? v - j0 : 1 - v + j0); if (h && Math.abs(h - t) < 7.5) { S += h * w_; K += w_; } } y = Math.max(y, (K > .01 ? S / K : t) * .1 * o.s + o.y); } return y > -1e8 ? y || .001 : null; };
  const build = o => { houses.push({ s: 1, ...o, sn: Math.sin(o.q), cs: Math.cos(o.q), far: (Math.hypot(Math.max(-o.x0, o.x0 + o.nx * o.c), Math.max(-o.z0, o.z0 + o.nz * o.c)) * (o.s || 1)) ** 2 }); };
  const built = (x, z) => { if (!B) return 0; const a = x - B.x, b = z - B.z; if (a * a + b * b > 400) return 0; const i = Math.floor((a * B.cs - b * B.sn - B.x0) / B.c), j = Math.floor((a * B.sn + b * B.cs - B.z0) / B.c); return i < 0 || j < 0 || i >= B.nx || j >= B.nz ? 0 : B.H[j * B.nx + i] / 10; };
  /* steps are as smooth to walk as a ramp */
  const stairs = (x, z) => { if (!B || (x - B.x) ** 2 + (z - B.z) ** 2 > 400) return 0; let S = 0, n = 0; for (const [a, b] of [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]]) { const h = built(x + a, z + b); if (h <= STEP) { S += h; n++; } } return n ? S / n : 0; };
  const water = w.water ?? -1e9, river = w.river || null, at = (x, z) => has(x, z) ? K[Math.round((z - z0) / s) * nx + Math.round((x - x0) / s)] : 6;
  const L = { w, H, K, ground, has, put, shade, decks, deck, cells, leaves, build, houses,
    built, height: (x, z) => { const d = deck(x, z); return d === null ? ground(x, z) + stairs(x, z) : d; },
    kind: (x, z) => deck(x, z) !== null || built(x, z) > .3 || houses.length && cellOf(x, z) ? 'stone' : KIND[at(x, z)],
    deep: (x, z) => deck(x, z) !== null ? 0 : Math.max(0, water - ground(x, z)),
    free(x, z) { if (!has(x, z)) return false; if (deck(x, z) === null && ground(x, z) < water - KNEE || built(x, z) > STEP || houses.length && cellOf(x, z)) return false; const c = cells.get(key(x, z)); if (c) for (const o of c) if ((o.x - x) ** 2 + (o.z - z) ** 2 < o.r * o.r) return false; return true; },
    top(x, z) { let y = L.height(x, z); const e = built(x, z); if (e > STEP) y = ground(x, z) + e; if (houses.length) y = Math.max(y, cellOf(x, z, true) ?? -99); const c = cells.get(key(x, z)); if (c) for (const o of c) if (o.stand && o.y1 > y && (o.x - x) ** 2 + (o.z - z) ** 2 < o.r * o.r) y = o.y1; return y; },
    level: water, crown(x, z) { let y = -99; const c = leaves.get(key(x, z)); if (c) for (const o of c) { const a = x - o.x, b = z - o.z; if (a * a + b * b < o.r * o.r) y = Math.max(y, o.up(a, b)); } return y; },
    solids(x, z, r) { const S = new Set(); for (let a = Math.floor((x - r) / C); a <= Math.floor((x + r) / C); a++) for (let b = Math.floor((z - r) / C); b <= Math.floor((z + r) / C); b++) for (const o of cells.get(a * 4096 + b) || []) if (Math.hypot(o.x - x, o.z - z) < r + o.r) S.add(o); return [...S]; },
    /* the sea has no wall: sixty metres out the wind turns whoever flies there back to the nearest shore */
    edge(x, z) { const has = L.has, ground = L.ground; if (has(x, z) && ground(x, z) > water - .5) return null; for (let r = 10; r <= 60; r += 10) for (let i = 0; i < 16; i++) { const p = x + Math.cos(i * Math.PI / 8) * r, q = z + Math.sin(i * Math.PI / 8) * r; if (has(p, q) && ground(p, q) > water) return null; }
      for (const o of L.joined) { const a = o.w.mid[0] - x, b = o.w.mid[1] - z, l = Math.hypot(a, b); if (l < Math.min(Math.hypot(x, z), w.mountain ? Math.hypot(x - w.mountain.x, z - w.mountain.z) : 1e9)) return { x: a / l, z: b / l }; }
      const m = w.mountain, far = !m || Math.hypot(x, z) < Math.hypot(x - m.x, z - m.z), cx = (far ? 0 : m.x) - x, cz = (far ? 0 : m.z) - z, l = Math.hypot(cx, cz) || 1; return { x: cx / l, z: cz / l }; },
    /* another land of this world beside this one (Harvest, …): whoever asks goes on asking here. Where both have ground, the higher one is what one sees and stands on */
    joined: [], join(M) { const own = { ...L }, at_ = (x, z) => M.has(x, z) && (!own.has(x, z) || M.ground(x, z) > own.ground(x, z)) ? M : own; L.joined.push(M); L.has = (x, z) => own.has(x, z) || M.has(x, z); for (const k of ['ground', 'height', 'kind', 'deep', 'free', 'top', 'built']) L[k] = (x, z) => at_(x, z)[k](x, z);
      /* the piece of land ends straight, now and then right at its beach: under the water it goes on as a slope there, or whoever dives stands before a wall seven metres high */
      const b = M.w.box, SLOPE = .5, LEAST = 1.9 /* nothing changes for whoever swims, wades or rows over it */, foot = (x, z) => { if (x < b[0] - 14 || x > b[2] + 14 || z < b[1] - 14 || z > b[3] + 14 || M.has(x, z)) return -1e9; const p = Math.min(b[2] - .6, Math.max(b[0] + .6, x)), q = Math.min(b[3] - .6, Math.max(b[1] + .6, z)); return Math.min(M.ground(p, q), water - LEAST) - SLOPE * Math.hypot(x - p, z - q); };
      for (const k of ['ground', 'height']) { const f = L[k]; L[k] = (x, z) => { const h = f(x, z); return h > water - LEAST ? h : Math.max(h, foot(x, z)); }; } const deep = L.deep; L.deep = (x, z) => { const d = deep(x, z); return d < LEAST ? d : Math.min(d, water - foot(x, z)); }; } };
  return L;
}
