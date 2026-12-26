// check-v24210 — v2.421.0 · an arm is one line from the shoulder to the paw: it gets thinner evenly, with no bulge above the elbow,
// no pinch at it and no corner in it; and no spot of a character's picture is used for two places of its skin.   node tests/check-v24210.js
const fs = require("fs"), path = require("path"), zlib = require("zlib"), dir = process.env.ARMS || path.join(__dirname, "..", "characters3d");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const V = { sub: (a, b) => a.map((x, i) => x - b[i]), dot: (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len: a => Math.hypot(...a) };
function open(f){
  let b = fs.readFileSync(path.join(dir, f + ".glb.gz")); b = zlib.gunzipSync(b); const n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), o = 28 + n, p = g.meshes[0].primitives[0];
  const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], w = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], T = { 5120: [1, "readInt8", 127], 5121: [1, "readUInt8", 255], 5122: [2, "readInt16LE", 32767], 5123: [2, "readUInt16LE", 65535], 5126: [4, "readFloatLE", 1] }[a.componentType], st = v.byteStride || w * T[0], at = o + (v.byteOffset || 0) + (a.byteOffset || 0), out = [];
    for (let k = 0; k < a.count; k++) out.push(Array.from({ length: w }, (_, j) => b[T[1]](at + k * st + j * T[0]) / (a.normalized ? T[2] : 1))); return out; };
  const node = g.nodes, up = {}; node.forEach((q, i) => (q.children || []).forEach(c => up[c] = i)); const J = g.skins[0].joints, at = {}; J.forEach(j => { let p = [0, 0, 0]; for (let q = j; q !== undefined && J.includes(q); q = up[q]) p = p.map((x, i) => x + (node[q].translation || [0, 0, 0])[i]); at[node[j].name] = p; });
  return { uv: acc(p.attributes.TEXCOORD_0), F: acc(p.indices).map(q => q[0]), P: acc(p.attributes.POSITION).map(q => q.map(x => x * 2.2)), W: acc(p.attributes.WEIGHTS_0), I: acc(p.attributes.JOINTS_0), names: J.map(j => node[j].name), at };
}
for (const k of ["wommy", "koda", "paddy", "lumi", "roo"]) for (const l of ["", "-lite"]) {
  if (!fs.existsSync(path.join(dir, k + l + ".glb.gz"))) continue;
  const m = open(k + l), A = m.at.armL, E = m.at.foreL, H = m.at.handL, n = 7, l1 = V.len(V.sub(E, A)), l2 = V.len(V.sub(H, E)), R = Array.from({ length: n }, () => []); 
  m.P.forEach((p, i) => { const w = {}; m.I[i].forEach((j, q) => w[m.names[j]] = (w[m.names[j]] || 0) + m.W[i][q]); const a = w.armL || 0, f = w.foreL || 0, h = w.handL || 0; if (a + f + h < .9) return;
    /* the place along the bent line, and how far the skin is from it */
    let best = 9, t = 0; for (const [q, r, s0, L] of [[A, E, 0, l1], [E, H, l1, l2]]) { const d = V.sub(r, q), u = Math.max(0, Math.min(1, V.dot(V.sub(p, q), d) / V.dot(d, d))), x = V.len(V.sub(p, q.map((z, j) => z + d[j] * u))); if (x < best) { best = x; t = (s0 + u * L) / (l1 + l2); } }
    if (t > .25 && t < .97) R[Math.min(n - 1, Math.floor((t - .25) / .72 * n))].push(best); });
  const r = R.map(q => q.length > 2 ? q.sort((x, y) => x - y)[Math.floor(q.length * .5)] : null).filter(x => x), bump = Math.max(...r.map((x, i) => i ? x / Math.min(...r.slice(0, i)) : 1));
  if (process.env.SHOW) console.log(k + l, "thickness", r.map(x => x.toFixed(3)).join(" "), "| grows", bump.toFixed(2), "| corner", (Math.acos(V.dot(V.sub(E, A), V.sub(H, E)) / l1 / l2) * 57.3).toFixed(0));
  check(`${k + l}: the arm never gets thicker on its way to the paw (${bump.toFixed(2)})`, r.length > 3 && bump < 1.16);
  const turn = Math.acos(V.dot(V.sub(E, A), V.sub(H, E)) / l1 / l2) * 57.3; check(`${k + l}: no corner at the elbow (${turn.toFixed(0)} degrees)`, turn < (k === "roo" ? 65 : 8.5)); /* a kangaroo holds its arms bent */
}
/* no two places of the skin may share a spot of the picture: Lumi's arm once wore bits of the shell */
for (const k of ["wommy", "koda", "paddy", "lumi", "roo", "finn", "koki", "kiki", "maggie"]) for (const l of ["", "-lite"]) {
  if (!fs.existsSync(path.join(dir, k + l + ".glb.gz"))) continue;
  const m = open(k + l), N = l ? 512 : 1024, hit = new Uint8Array(N * N); let twice = 0;
  for (let i = 0; i < m.F.length; i += 3) { const [a, q, r] = [0, 1, 2].map(j => m.uv[m.F[i + j]].map(x => x * N)), den = (q[1] - r[1]) * (a[0] - r[0]) + (r[0] - q[0]) * (a[1] - r[1]); if (Math.abs(den) < 1e-9) continue;
    for (let y = Math.floor(Math.min(a[1], q[1], r[1])); y <= Math.max(a[1], q[1], r[1]); y++) for (let x = Math.floor(Math.min(a[0], q[0], r[0])); x <= Math.max(a[0], q[0], r[0]); x++) {
      const u = ((q[1] - r[1]) * (x + .5 - r[0]) + (r[0] - q[0]) * (y + .5 - r[1])) / den, w = ((r[1] - a[1]) * (x + .5 - r[0]) + (a[0] - r[0]) * (y + .5 - r[1])) / den; if (u > .02 && w > .02 && u + w < .98 && hit[y * N + x]++ === 1) twice++; } }
  if (process.env.SHOW) console.log(k + l, "on itself", twice); check(`${k + l}: its picture never lies on itself (${twice} dots)`, twice < 60);
}
console.log((fail ? "FAILED" : "OK") + " check-v24210: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
