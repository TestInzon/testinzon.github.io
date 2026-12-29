/* village-whole.mjs · nothing in the village may be broken: node tests/village-whole.mjs   (a second or two, no browser, no chip)
   The owner, 29 Dec 2026: "This fence is broken. … How can we prevent these issues?" Read off the files themselves (places3d/square*.w3d), as they are drawn:
     1 the fence: closed all the way round but at the river; every post on the ground; every rail from one post to the next, never through the ground */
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
/* and how it is drawn: from the middle of one post to the middle of the next */
{ const s = fs.readFileSync(path.join(ROOT, 'village-rim.js'), 'utf8'); say(/makeBasis\(X, Y, Z\)\.setPosition\(\.\.\.a\)/.test(s) && !/makeRotationZ/.test(s), 'fence: a rail is drawn from post to post, not leaned by an angle'); }
if (process.argv[1] === fileURLToPath(import.meta.url)) { for (const t of ok) console.log('ok   ' + t); for (const t of bad) console.log('FAIL ' + t); console.log(bad.length ? bad.length + ' broken' : 'the village is whole'); process.exit(bad.length ? 1 : 0); }
