/* tests/painted-things.mjs · the painted things of the village as triangles, where they stand (village-painted.js draws them): for the checks that read files and open no page.
     models(small)  → Map name → [{ P: points, F: corners }, …]  one for each fineness, the finest first; other packs of places3d by name         things(head, small)  → [{ name, at: [x, y, z], s, T: nine numbers a triangle }]     trees(head) → [{ x, y, z, s, kind }] */
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DIR = path.join(process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), 'places3d'), kept = {};
export function models(small, files = ['beyond/trees', 'village-things']) {
  const id = !!small + files.join(); if (kept[id]) return kept[id]; const M = new Map();
  for (const f of files) { const b = zlib.gunzipSync(fs.readFileSync(path.join(DIR, f + (small ? '-s' : '') + '.gz'))), k = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + k)), B = b.subarray(8 + k);
    for (const [n, m] of Object.entries(head.models)) M.set(n, m.lods.map(l => { const P = new Float64Array(l.n * 3), F = new Uint32Array(l.t * 3); for (let c = 0, o = l.at; c < 3; c++) for (let i = 0, a = 0; i < l.n; i++, o += 2) { a = a + B.readUInt16LE(o) & 65535; P[i * 3 + c] = l.lo[c] + a * l.s[c]; } for (let i = 0, a = 0, o = l.at + l.n * 27; i < l.t * 3; i++, o += 2) { a = a + B.readUInt16LE(o) & 65535; F[i] = a; } return { P, F }; })); }
  return kept[id] = M;
}
export function things(head, small) { const M = models(small), out = []; for (const [n, L] of Object.entries(head.stuff || {})) { const { P, F } = M.get(n)[0]; for (const [x, y, z, q, s, h] of L) { const c = Math.cos(q), i = Math.sin(q), T = new Float32Array(F.length * 3); F.forEach((v, k) => { const a = P[v * 3] * s, e = P[v * 3 + 2] * s; T[k * 3] = x + a * c + e * i; T[k * 3 + 1] = y + P[v * 3 + 1] * s * h; T[k * 3 + 2] = z - a * i + e * c; }); out.push({ name: n, at: [x, y, z], s, T }); } } return out; }
export const trees = head => { const W = head.wood || [], L = []; for (let i = 0; i < W.length; i += 7) L.push({ kind: W[i], x: W[i + 1] / 100, y: W[i + 2] / 100, z: W[i + 3] / 100, s: W[i + 5] / 100 }); return L; };
