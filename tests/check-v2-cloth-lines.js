/* check-v2-cloth-lines.js — a light model (phones, races, the village) shows the same stripes and squares as the near one. Where two colours of a cloth meet is a
   line: if the light one's lines are much longer than the near one's, they have gone ragged. (29 Dec 2026: a builder's vest, a wetsuit and a sailor's collar had
   torn stripes in the light version, and nobody had looked at it.) Mended where cloth is made: split() in tools/blender/wear/pieces_body.py. */
const fs = require("fs"), path = require("path"), zlib = require("zlib"), D = path.join(process.env.TP_ROOT || path.join(__dirname, ".."), "characters3d/wear"); let bad = 0, n = 0;
function read(f) {
  const B = zlib.gunzipSync(fs.readFileSync(f)), l = B.readUInt32LE(4), head = JSON.parse(B.subarray(8, 8 + l)), [nv, nf] = head.n; let at = 8 + l;
  const two = c => { const o = new Uint16Array(c); for (let i = 0; i < c; i++) o[i] = B[at + i] | B[at + c + i] << 8; at += 2 * c; return o; }, q = two(nv * 3), P = new Float64Array(nv * 3);
  for (let c = 0; c < 3; c++) for (let i = 0, s = 0; i < nv; i++) { s = (s + (q[c * nv + i] << 16 >> 16)) << 16 >> 16; P[i * 3 + c] = s; }
  at += 2 * nv; const ink = B.subarray(at, at += nv); at += nv; if (head.bone === "skin") at += 8 * nv; const h = two(nf * 3), I = new Uint32Array(nf * 3); for (let i = 0, top = 0; i < I.length; i++) { I[i] = top - h[i]; if (!h[i]) top++; }
  return { head, P, ink, I };
}
/* how long the lines between two colours of one surface are, all together */
function lines(m) {
  const at = new Map(), one = i => { const k = m.P[i * 3] + "," + m.P[i * 3 + 1] + "," + m.P[i * 3 + 2]; if (!at.has(k)) at.set(k, at.size); return at.get(k); }, E = new Map(); let sum = 0;
  for (let t = 0; t < m.I.length; t += 3) for (let k = 0; k < 3; k++) { const a = m.I[t + k], b = m.I[t + (k + 1) % 3], u = one(a), v = one(b); if (u === v) continue; const key = u < v ? u + "_" + v : v + "_" + u, c = m.ink[a];
    if (!E.has(key)) E.set(key, c); else if (E.get(key) !== c) { sum += Math.hypot(m.P[a * 3] - m.P[b * 3], m.P[a * 3 + 1] - m.P[b * 3 + 1], m.P[a * 3 + 2] - m.P[b * 3 + 2]); E.set(key, c); } }
  return sum;
}
for (const f of fs.readdirSync(D).filter(f => /-lite\.w3d\.gz$/.test(f))) { const g = path.join(D, f.replace("-lite", "")); if (!fs.existsSync(g)) continue; const L = read(path.join(D, f)); if (L.head.bone !== "skin") continue; const F = read(g); n++;
  const a = lines(L) / (L.head.k || 1), b = lines(F), r = b > 6000 ? a / b : 1; if (process.env.SHOW) console.log(r.toFixed(2), Math.round(b), f); if (r > 1.09) { bad++; console.log("FAIL  " + f + ": the lines between its colours are " + r.toFixed(2) + " times as long as the near model's: ragged"); } }
console.log(bad ? "FAILED " + bad : "OK cloth lines: " + n + " light pieces have the near one's stripes"); process.exit(bad ? 1 : 0);
