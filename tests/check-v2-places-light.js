// check-v2-places-light: the seven places as a phone shows them. The owner's phone, 26 December 2026: long light and dark streaks
// over the park, the lake a pattern of hard white dots, and a dark roof across the corner of the picture. It fails if
//   the light kept in a place's points jumps from one point to the next (tools/blender/places/calm.py was not run after a bake);
//   the water has glints finer than a dot of the screen; a flight from outside starts with something right before the lens;
//   the files changed and the pages would still take the old ones.
//   node tests/check-v2-places-light.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"); let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL " + n + (x !== undefined ? ": " + x : "")); } };
const code = read("impostor-3d/world.js"), body = code.slice(code.indexOf("const V = new DataView(buf)"), code.indexOf("return { ...head, parts };")) + "return { ...head, parts };", unpack = new (async () => {}).constructor("buf", "rest", body), calm = () => null /* here nobody plays meanwhile: no rests */;
(async () => {
for (const pl of ["village", "study", "library", "train", "lodge", "bridge", "camp"]){
  const f = fs.readFileSync(path.join(root, "places3d", pl + ".w3d")), w = await unpack(f.buffer.slice(f.byteOffset, f.byteOffset + f.length), calm); let sum = 0, n = 0; const P = [];
  for (const k in w.parts){ const p = w.parts[k], at = i => [0, 1, 2].map(j => p.pos[i * 4 + j] / p.scale + p.mid[j]), hue = i => { const a = p.day[i * 4], b = p.day[i * 4 + 1], c = p.day[i * 4 + 2], s = a + b + c + 9; return [a / s, b / s]; };
    if (k !== "hills") for (let i = 0; i < p.pos.length / 4; i += 2) P.push(at(i));
    if (/^(ground|land|far)/.test(k)) for (let t = 0; t < p.idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2]]){ const i = p.idx[t + a], j = p.idx[t + b], A = at(i), B = at(j), d = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); if (d < .2 || d > 1.6) continue; const x = hue(i), y = hue(j); if (Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) > .02) continue; sum += Math.abs(p.night[i * 4 + 1] - p.night[j * 4 + 1]) / d; n++; } }
  check(pl + ": light runs smoothly from point to point", n > 200 && sum / n < +(process.env.LIM || 6.5), (sum / n).toFixed(1) + " of 255 a metre, " + n); check(pl + ": calm.py has been over it", w.calm >= 1);
  const src = read("impostor-3d/place-" + pl + ".js"), m = /\n  sky: B\([\d.]+, \[([^\]]+)\], \[([^\]]+)\], \[([^\]]+)\], \[([^\]]+)\], ([\d.]+), ([\d.]+)/.exec(src); if (!m){ check(pl + ": its flight from outside is found", false); continue; }
  const v = s => s.split(",").map(Number), [a, b, c, d] = m.slice(1, 5).map(v), mix = (x, y, u) => x.map((q, i) => q + (y[i] - q) * u), sub = (x, y) => x.map((q, i) => q - y[i]), dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], cross = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], unit = x => { const l = Math.hypot(...x); return x.map(q => q / l); };
  let worst = 9; for (const u of [0, .2, .4]){ const p = mix(a, b, u), q = mix(c, d, u), far = Math.hypot(...sub(q, p)), z = unit(sub(q, p)), x = unit(cross(z, [0, 1, 0])), y = cross(x, z), th = Math.tan((+m[5]) / 114.6); for (const o of P){ const e = sub(o, p), h = dot(e, z); if (h < .3) continue; if (Math.abs(dot(e, y)) < h * th * .96 && Math.abs(dot(e, x)) < h * th * 1.5) worst = Math.min(worst, h / far); } }
  /* in the snow and at the camp a treetop frames the corner */ check(pl + ": nothing stands right before the lens as the flight begins", worst > ({ lodge: .22, camp: .22 }[pl] || .3), worst.toFixed(2)); if (process.env.SHOW) console.log(pl, (sum / n).toFixed(1), worst.toFixed(2));
}
check("water: a glint smaller than a dot of the screen fades out", (code.match(/\* near/g) || []).length >= 1 && /fwidth\(q\.y\)/.test(code)); check("the pages take the calm files", +/VER = '\?v=(\d+)'/.exec(code)[1] >= 5);
/* the pieces of the village's ground meet without a crack (2 Jan 2027: the sky shone through on weak phones, 4 cm wide and 12 m long) */
{ const r = require("child_process").spawnSync("python3", [path.join(root, "tools/seal.py"), "look", "square-light", "square"], { encoding: "utf8" }); if (/ModuleNotFoundError/.test(r.stderr)) console.log("the ground's cracks: NOT ASKED, no numpy here"); else check("the village's ground has no open crack (python3 tools/seal.py square square-light closes them)", r.status === 0, (r.stdout + r.stderr).slice(0, 600)); }
console.log("check-v2-places-light: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL", e); process.exit(1); });
