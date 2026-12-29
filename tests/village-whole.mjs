/* village-whole.mjs · nothing in the village may be broken: node tests/village-whole.mjs   (half a minute, no browser, no chip)
   The owner, 29 Dec 2026: "This fence is broken. … How can we prevent these issues?" Read off the files themselves (places3d/square*.w3d), as they are drawn:
     1 the fence: closed all the way round but at the river; every post on the ground; every rail from one post to the next, never through the ground
     2 everything stands: each thing touches the ground, or something that does (a beam, a rope, a crown, a lamp); nothing floats, nothing lies buried
     3 the ground has no hole wherever one can be
     4 at night nothing is black: what stands there still has a colour of its own
   What a file can't say (is it beautiful, does a path end well) is for the eyes: node tools/village-tour.mjs takes pictures from a player's eyes, every ten metres. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), bad = [], ok = [], say = (good, t, more = '') => (good ? ok : bad).push(t + (good || !more ? '' : ': ' + more));
/* a place's file back into points and faces, in metres */
export function read(name) {
  const b = fs.readFileSync(path.join(ROOT, 'places3d', name + '.w3d')), n = b.readUInt32LE(4), h = JSON.parse(b.subarray(8, 8 + n)); let at = 8 + n; const parts = {};
  for (const p of h.parts) { const nv = p[1], nf = p[2], m = nf * 3, B = b.subarray(at, at += nv * 13), P = new Float32Array(nv * 3), F = new Uint32Array(m), base = p[6] ? p[6][0][0] * 3 : m;
    for (let k = 0; k < 3; k++) for (let i = 0, s = 0; i < nv; i++) { s = (s + (B[k * nv + i] | B[(k + 3) * nv + i] << 8)) << 16 >> 16; P[i * 3 + k] = s / p[4] + p[5][k]; }
    for (let i = 0, top = 0; i < m; i++) { const v = b[at + i] | b[at + m + i] << 8; if (i >= base) F[i] = (i > base ? F[i - 1] : 0) + (v & 1 ? -(v + 1) / 2 : v / 2); else { F[i] = top - v; if (!v) top++; } } at += m * 2;
    const night = new Float32Array(nv * 3); { let G = 0, R = 0, Q = 0; for (let i = 0; i < nv; i++) { G = (G + B[6 * nv + i]) & 255; R = (R + B[7 * nv + i]) << 24 >> 24; Q = (Q + B[8 * nv + i]) << 24 >> 24; const g = G * h.fine[0]; night.set([g + R * h.fine[1], g, g + Q * h.fine[1]].map(x => (x / 252) ** 2), i * 3); } }
    parts[p[0]] = { P, F, seg: p[3], away: p[6] || [], night, sway: B.subarray(12 * nv) }; }
  return { ...h, parts };
}
/* how high the highest face of these parts is over a point; from: the plain faces only */
export function ground(list, C = 2) {
  const N = new Map(), key = (i, j) => i * 4096 + j; let id = 0; const T = [];
  for (const p of list) for (let i = p.seg[0] * 3; i < p.seg[1] * 3; i += 3) { const t = [0, 1, 2].flatMap(k => { const v = p.F[i + k] * 3; return [p.P[v], p.P[v + 1], p.P[v + 2]]; }), D = (t[3] - t[0]) * (t[8] - t[2]) - (t[6] - t[0]) * (t[5] - t[2]); if (Math.abs(D) < 1e-7) continue; T.push([...t, D]); const x = [t[0], t[3], t[6]], z = [t[2], t[5], t[8]]; for (let a = Math.floor(Math.min(...x) / C); a <= Math.floor(Math.max(...x) / C); a++) for (let c = Math.floor(Math.min(...z) / C); c <= Math.floor(Math.max(...z) / C); c++) { const k = key(a + 2048, c + 2048); if (!N.has(k)) N.set(k, []); N.get(k).push(id); } id++; }
  return (x, z, under = 1e9) => { let h = -99; for (const i of N.get(key(Math.floor(x / C) + 2048, Math.floor(z / C) + 2048)) || []) { const t = T[i], u = ((x - t[0]) * (t[8] - t[2]) - (t[6] - t[0]) * (z - t[2])) / t[9], w = ((t[3] - t[0]) * (z - t[2]) - (x - t[0]) * (t[5] - t[2])) / t[9]; if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue; const y = t[1] + (t[4] - t[1]) * u + (t[7] - t[1]) * w; if (y > h && y < under) h = y; } return h; };
}
for (const small of ['', '-light']) {
  const S = read('square' + small), of = r => Object.entries(S.parts).filter(e => r.test(e[0])).map(e => e[1]), lie = ground(of(/^bare/)), L = S.rim || [], N = L.length, tag = 'fence' + (small ? ' on a weak device' : ''), WATER = S.walk.water ?? -6.3;
  say(N > 150, tag + ': it is there, ' + N + ' posts'); const float = L.filter(([x, z, y]) => Math.abs(lie(x, z) - y) > (small ? .22 : .06)); say(!float.length, tag + ': every post stands on the ground', float.length + ' do not, the first at ' + (float[0] || []).slice(0, 2));
  const far = [], sunk = [], open = []; L.forEach((p, i) => { const q = L[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!p[3]) { const wet = lie((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) < WATER + .5; if (!wet) open.push(p); return; } if (l > (p[3] === 2 ? 4.6 : 3.9)) far.push(p); for (const t of [.25, .5, .75]) { const over = p[2] + (q[2] - p[2]) * t - lie(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); if (over < -.30 || over > .42) { sunk.push([...p.slice(0, 2), over.toFixed(2)]); break; } } });
  say(!far.length, tag + ': no rail longer than its wood', far.length + ', the first at ' + (far[0] || []).slice(0, 2)); say(!sunk.length, tag + ': no rail in the ground or high over it', sunk.length + ', the first at ' + sunk[0]); say(!open.length, tag + ': closed but at the river', open.length + ' gaps, the first at ' + (open[0] || []).slice(0, 2)); say(L.filter(p => p[3] === 2).length === 3, tag + ': a gate on each of the three roads');
}
/* ── what stands ── things that hang together (they share a corner), then things that touch (they share a cell of a fine net), down to the ground */
for (const small of ['', '-light']) {
  const names = ['square', 'square-park', 'square-far'], files = names.map(n => read(n + small)), all = files.flatMap((f, k) => Object.entries(f.parts).map(([n, p]) => ({ n, p, k }))), lie = ground(all.filter(e => /^(ground|bare|near)/.test(e.n)).map(e => e.p)), land = ground(all.filter(e => /^(ground|bare)/.test(e.n)).map(e => e.p)), WATER = files[0].walk.water ?? -6.3, tag = small ? ' (weak device)' : '';
  const CELL = .16, W1 = 8192, W2 = W1 * W1, up = [], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[b] = a; }, box = [], net = new Map();
  for (const { n, p } of all) { if (/^(water|ground)/.test(n)) continue; const at = new Map(), id = new Int32Array(p.P.length / 3), from = p.seg[0] * 3, end = p.seg[1] * 3; for (let i = 0; i < id.length; i++) id[i] = -1;
    const own = i => { if (id[i] >= 0) return id[i]; const k = (Math.round(p.P[i * 3] * 100) + 5e4) * 1e10 + (Math.round(p.P[i * 3 + 1] * 100) + 5e4) * 1e5 + Math.round(p.P[i * 3 + 2] * 100) + 5e4; let c = at.get(k); if (c === undefined) { c = up.push(up.length) - 1; at.set(k, c); box.push(null); } return id[i] = c; };
    for (let i = small ? 0 : 0; i < end; i += 3) { const a = own(p.F[i]), b = own(p.F[i + 1]), c = own(p.F[i + 2]); join(a, b); join(a, c); } p.id = id; p.end = end; p.n = n; }
  const stand = new Set(); for (const { p } of all) { if (!p.id) continue; const { P, F } = p; for (let i = 0; i < p.end; i += 3) { const t = [0, 1, 2].map(k => [P[F[i + k] * 3], P[F[i + k] * 3 + 1], P[F[i + k] * 3 + 2]]), l = Math.max(...[0, 1, 2].map(k => Math.hypot(...[0, 1, 2].map(q => t[k][q] - t[(k + 1) % 3][q])))), n = Math.min(40, Math.max(1, Math.ceil(l / CELL))), me = p.id[F[i]];
      for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) { const u = a / n, w = b / n, q = [0, 1, 2].map(k => t[0][k] + (t[1][k] - t[0][k]) * u + (t[2][k] - t[0][k]) * w), key = (Math.floor(q[0] / CELL) + 4096) * W2 + (Math.floor(q[1] / CELL) + 4096) * W1 + Math.floor(q[2] / CELL) + 4096, was = net.get(key); if (was === undefined) net.set(key, me); else join(was, me); if ((a === 0 || a === n) && (b === 0 || b === n) || n > 6) { if (q[1] - Math.max(land(q[0], q[2]), WATER - 3) < (small ? .24 : .12) /* a plain bush is cut a little shorter at its foot */) stand.add(me); } } } }
  /* cells beside each other touch too */
  for (const [k, c] of net) { for (const d of [W2, W1, 1]) { const o = net.get(k + d); if (o !== undefined) join(c, o); } }
  const down = new Set([...stand].map(root)), size = new Map(); for (const { p } of all) { if (!p.id) continue; for (let i = 0; i < p.end; i++) { const v = p.F[i], r = root(p.id[v]); if (down.has(r)) continue; let s = size.get(r); if (!s) size.set(r, s = { n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], part: p.n }); s.n++; for (let k = 0; k < 3; k++) { s.lo[k] = Math.min(s.lo[k], p.P[v * 3 + k]); s.hi[k] = Math.max(s.hi[k], p.P[v * 3 + k]); } } }
  const loose = [...size.values()].filter(s => Math.max(...[0, 1, 2].map(k => s.hi[k] - s.lo[k])) > .12).sort((a, b) => b.n - a.n), say_ = s => s.part + ' at ' + [0, 2].map(k => ((s.lo[k] + s.hi[k]) / 2).toFixed(1)).join(', ') + ', ' + (s.lo[1] - lie((s.lo[0] + s.hi[0]) / 2, (s.lo[2] + s.hi[2]) / 2, s.lo[1] + .01)).toFixed(2) + ' m over the ground';
  say(!loose.length, 'everything stands or hangs on something that does' + tag, loose.length + ' float: ' + loose.slice(0, 12).map(say_).join(' | '));
  if (!small) { const W = files[0].walk, B = Buffer.from(W.d, 'base64'), hole = []; for (let j = 0, i = 0; j < W.nz; j++) for (let k = 0, a = 0; k < W.nx; k++, i++) { a = (a + B[i]) & 255; if (a === 255) continue; const x = W.x + (k + .5) * W.c, z = W.z + (j + .5) * W.c; if (lie(x, z) < -20) hole.push([x, z]); } say(!hole.length, 'no hole in the ground where one can be', hole.length + ', the first at ' + hole[0]); }
  /* leaves and boughs, houses and trunks at night */
  const dark = []; for (const { n, p } of all) { if (!/^(far|park)/.test(n)) continue; let b = 0, m = 0; for (let i = 0; i < p.P.length / 3; i++) { m++; if (p.night[i * 3] + p.night[i * 3 + 1] + p.night[i * 3 + 2] < .012) b++; } if (b / m > .12) dark.push(n + ' ' + Math.round(100 * b / m) + '%'); } say(!dark.length, 'nothing is black at night' + tag, dark.join(', '));
}
/* and how it is drawn: from the middle of one post to the middle of the next */
{ const s = fs.readFileSync(path.join(ROOT, 'village-rim.js'), 'utf8'); say(/makeBasis\(X, Y, Z\)\.setPosition\(\.\.\.a\)/.test(s) && !/makeRotationZ/.test(s), 'fence: a rail is drawn from post to post, not leaned by an angle'); }
if (process.argv[1] === fileURLToPath(import.meta.url)) { for (const t of ok) console.log('ok   ' + t); for (const t of bad) console.log('FAIL ' + t); console.log(bad.length ? bad.length + ' broken' : 'the village is whole'); process.exit(bad.length ? 1 : 0); }
