// check-v2-eyes-level.js — nobody's eyes stand out of the face, no mouth opens below the chin. (The owner, 28 Dec 2026, of Wally beside Roo: "Make eyes flush with forehead
// like roo".) The eyes are drawn on the skin over a gentle bulge. Seen from the side, the middle of the forehead has to stand ahead of that bulge over the
// whole upper half of the eye; on Wally it was level with it, because his skull was rounder than Roo's. Measured on both sizes of all ten models.
// And no open mouth runs under the chin: Wally's did, from the side a tongue lay along his throat. (Beaks and bills open by themselves.)
const fs = require("fs"), path = require("path"), DIR = path.join(process.env.TP_ROOT || path.join(__dirname, ".."), "characters3d"), LEAST = .020;
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + m); };
function model(file) {
  const b = fs.readFileSync(file), L = b.readUInt32LE(12), g = JSON.parse(b.toString("utf8", 20, 20 + L)), o = 28 + L, p = g.meshes[0].primitives[0];
  const A = g.accessors[p.attributes.POSITION], V = g.bufferViews[A.bufferView], st = V.byteStride || 6, P = []; for (let i = 0; i < A.count; i++) { const k = o + V.byteOffset + i * st; P.push([0, 2, 4].map(d => b.readInt16LE(k + d) / 32767 * 2.2)); }
  const a = g.accessors[p.indices], v = g.bufferViews[a.bufferView], big = a.componentType === 5125, I = []; for (let i = 0; i < a.count; i++) I.push(big ? b.readUInt32LE(o + v.byteOffset + i * 4) : b.readUInt16LE(o + v.byteOffset + i * 2));
  return { P, I, eye: g.extras.face.eye, hat: g.extras.sockets.hat[1][1], mouth: g.extras.face.mouth, top: g.extras.head && g.extras.head.top };
}
/* the foremost skin at (x, y), looking straight at the face */
function front({ P, I }, x, y) {
  let z = -9; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]], d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-12) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, w = 1 - u - v; if (u >= -1e-6 && v >= -1e-6 && w >= -1e-6) z = Math.max(z, u * a[2] + v * b[2] + w * c[2]); } return z;
}
const ahead = m => Math.min(...[0, .25, .5, .75, 1].map(k => front(m, 0, m.eye.y + k * m.eye.ry) - Math.max(front(m, m.eye.x, m.eye.y + k * m.eye.ry), front(m, -m.eye.x, m.eye.y + k * m.eye.ry))));
const files = fs.readdirSync(DIR).filter(f => f.endsWith(".glb")); ok(files.length >= 20, `both sizes of all ten are here (${files.length})`);
for (const f of files) { const d = ahead(model(path.join(DIR, f))); ok(d >= LEAST, `${f}: the forehead stands ${d.toFixed(3)} ahead of the eyes (at least ${LEAST.toFixed(3)})`); }
for (const f of files) { const m = model(path.join(DIR, f)), k = m.mouth; if (!k || !k.open) continue; const back = front(m, .001, k.y) - front(m, .001, k.y - k.open * .9); ok(back <= .13, `${f}: a wide open mouth ends above the chin (${back.toFixed(3)} behind the lips, at most 0.130)`); }
{ const w = model(path.join(DIR, "wally.glb")), r = model(path.join(DIR, "roo.glb")), k = 1 - (w.top - .02) / (r.top - .02); ok(k > .08 && k < .12, `Wally is a wallaby: about a tenth shorter than Roo (${(k * 100).toFixed(1)} %)`);
  const e = +fs.readFileSync(path.join(DIR, "..", "walk3d.js"), "utf8").match(/EYES = \{[^}]*wally: ([\d.]+)/)[1]; ok(Math.abs(w.eye.y - e) < .12, `walking through a garage he sees it from his own height (${e}, his eyes at ${w.eye.y})`); }
/* and nobody's skull towers over the face: Koda's stood half as high again as the others' above the eyes (the owner, 28 Dec 2026: "It just looks like he has a big brain"). Up to where a hat sits, so fins, ears and crests don't count. */
for (const f of files) { const m = model(path.join(DIR, f)), up = m.hat - m.eye.y - m.eye.ry; ok(up < .38, `${f}: the skull ends ${up.toFixed(2)} above the eyes (at most 0.38)`); }
console.log(`${fail ? "FAILED" : "OK"} check-v2-eyes-level: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
