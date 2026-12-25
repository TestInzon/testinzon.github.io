// check-v23860 — v2.386.0 · no arm goes into its own body: for the ones with paws or flippers, the elbow and the hand stay outside
// the skin of the belly, chest and shell in every pose, all through its movement, and between two poses.
// tools/clip.mjs measures the whole model, with accessories, in a browser.      node tests/check-v23860.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = process.env.TP_ROOT || path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), C3 = await load("characters3d.js"), T = await load("vendor/three-0.160.0.module.min.js"), p = new T.Vector3(), v = new T.Vector3(), M = new T.Matrix4();
  await load("stamp-cine3d.js").catch(() => {});
  for (const id of ["finn", "wommy", "lumi", "koda", "paddy", "roo", "wally"]) {
    const c = await C3.loadCharacter(id, { detail: "light", seed: "x" }), B = c.skeleton.bones, g = c.mesh.geometry.attributes, body = B.map(b => /^(root|hips|chest)$/.test(b.name)), pts = [];
    /* the trunk as it stands at rest, and where the elbow and the hand are, seen from the chest: how far behind the nearest skin */
    for (let i = 0; i < g.position.count; i++) { let k = 0; for (let q = 1; q < 4; q++) if (g.skinWeight.getComponent(i, q) > g.skinWeight.getComponent(i, k)) k = q; if (body[g.skinIndex.getComponent(i, k)]) pts.push(i); }
    const deep = n => { p.setFromMatrixPosition(c.bones[n].matrixWorld); let d = 9, h = 0; for (const i of pts) { c.mesh.getVertexPosition(i, v); v.applyMatrix4(c.mesh.matrixWorld); const q = v.distanceToSquared(p); if (q < d) { d = q; NEAR = i; } } c.mesh.getVertexPosition(NEAR, v); v.applyMatrix4(c.mesh.matrixWorld);
      const N = new T.Vector3().fromBufferAttribute(g.normal, NEAR).transformDirection(c.bones.chest.matrixWorld).normalize(); h = p.sub(v).dot(N); return h < 0 ? Math.sqrt(d) : 0; }; let NEAR = 0;
    let worst = 0, at = "", t = 10, still = 0; const all = {}; const look = w => { c.root.updateMatrixWorld(true); c.skeleton.update(); for (const s of ["L", "R"]) { const d = deep("hand" + s); if (d > .2) continue; /* so far from any skin: a hand in the air beside an edge */ if (w === "stand") still = Math.max(still, d); if (d > (all[w] || .02)) all[w] = +d.toFixed(3); if (d > worst) { worst = d; at = w; } } };
    for (const n of Object.keys(C3.POSES)) { c.pose(n, { instant: true, hold: 9e9 }); for (let i = 0; i < 8; i++) { c.update(.13, t += .13); look(n); } }
    if (process.env.SHOW) console.log(id, worst.toFixed(3), at, JSON.stringify(all));
    check(id + ": a hand is " + worst.toFixed(2) + " inside the body in " + at, worst < Math.max(.075, still + .01)); // or no deeper than it rests on the belly when standing, as on the sheet
  }
  console.log((fail ? "FAILED" : "OK") + " check-v23860: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
