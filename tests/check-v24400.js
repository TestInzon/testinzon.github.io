// check-v24400 — v2.440.0 · Impostor's clothes end above the legs in a level hem, for all ten in every place: nothing goes between the legs
// like a bodysuit (the owner: nothing a character wears may look like swimwear, from any side).   node tests/check-v24400.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b), text: async () => b.toString() }; };
(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), T = await load("vendor/three-0.160.0.module.min.js"), C3 = await load("characters3d.js"), W = await load("impostor-3d/wardrobe.js"), WEAR = {};
  for (const p of ["study", "village", "library", "lodge", "train", "camp", "bridge"]) WEAR[p] = W.WEAR[p] = (await load("impostor-3d/place-" + p + ".js")).default.wear;
  for (const k of ["finn", "wommy", "lumi", "koki", "koda", "paddy", "kiki", "roo", "wally", "maggie"]) for (const detail of ["light", "full"]) for (const place of Object.keys(WEAR)) {
    if (detail === "full" && place !== "study") continue;
    const C = await C3.loadCharacter(k, { detail, seed: "x" }), had = new Set(); C.root.updateMatrixWorld(true); C.root.traverse(o => had.add(o)); W.dress(C, place, { cloth: new T.MeshStandardMaterial(), light: true });
    const G = C.mesh.geometry.attributes, N = C.skeleton.bones.map(b => b.name); let legs = 0; for (let i = 0; i < G.position.count; i++) if (/^(leg|foot)/.test(N[G.skinIndex.getX(i)])) legs = Math.max(legs, G.position.getY(i) * 2.2);
    let low = 9, hem = 0, stray = 0; C.root.traverse(o => { if (had.has(o) || !o.isSkinnedMesh || o.name === "chain") return; const p = o.geometry.attributes.position, u = o.geometry.attributes.uv, trunk = []; for (let i = 0; i < p.count; i++) if (u.getY(i) > .14) { const y = p.getY(i) * 2.2; trunk.push(y); low = Math.min(low, y); } hem = trunk.filter(y => y < low + .004).length; stray = trunk.filter(y => y >= low + .004 && y < low + .012).length; });
    if (process.env.SHOW) console.log(k, detail, place, "legs up to", legs.toFixed(2), "cloth from", low.toFixed(2), "level points", hem, "beside it", stray);
    /* the hem is whole: wherever the cloth of the trunk ends low down, it ends on that one line. A thigh or a tail that reached up under it once left a torn edge (Wally's and Roo's, 28 Dec 2026) */
    const tail = []; for (let i = 0; i < G.position.count; i++) if (/^tail/.test(N[G.skinIndex.getX(i)]) && G.position.getY(i) * 2.2 > low + .02) tail.push([G.position.getX(i), G.position.getY(i), G.position.getZ(i)]);
    let torn = 0; C.root.traverse(o => { if (had.has(o) || !o.isSkinnedMesh || o.name === "chain") return; const p = o.geometry.attributes.position, u = o.geometry.attributes.uv, ix = o.geometry.index.array, at = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e4)).join(), E = new Map();
      for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { const a = ix[t + e], b = ix[t + (e + 1) % 3], A = at(a), B = at(b); if (A === B) continue; const key = A < B ? A + "|" + B : B + "|" + A, q = E.get(key); q ? q.n++ : E.set(key, { n: 1, a, b }); }
      for (const { n, a, b } of E.values()) if (n === 1 && u.getY(a) > .14 && u.getY(b) > .14) { const y = Math.max(p.getY(a), p.getY(b)) * 2.2; if (y > low + .012 && y < low + (k === "wally" ? .08 : .13) /* on short Wally the sleeves begin a tenth above the hem */ && !tail.some(q => Math.hypot(...q.map((v, k) => v - [p.getX(a), p.getY(a), p.getZ(a)][k])) < .07)) torn++; } /* a tail that begins above the hem (Paddy's) comes out through its own opening */ });
    if (process.env.SHOW) console.log("   torn edges", torn);
    check(`${k}, ${place}, ${detail}: the hem isn't torn (${torn} edges beside it)`, torn === 0);
    check(`${k}, ${place}, ${detail}: the cloth ends above the legs (${low.toFixed(2)} over ${legs.toFixed(2)})`, low < 9 && low >= Math.min(legs, .6) - .001); check(`${k}, ${place}, ${detail}: in one level hem (${hem} points)`, hem >= 8);
  }
  console.log((fail ? "FAILED" : "OK") + " check-v24400: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
