// check-v24060 — v2.406.0 · riders sit and hang as people do: the glider's wing is wide and above the back, the pilot hangs from its middle in a harness,
// and stays in sight of the race's camera; nobody's tail goes through the motorbike; whoever gets off takes the harness off.   node tests/check-v24060.js
const fs = require("fs"), path = require("path"), zlib = require("zlib"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); }, read = f => fs.readFileSync(path.join(root, f), "utf8");
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis; let miss = false;
globalThis.fetch = async u => { if (miss) return { ok: false }; const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), T = await load("vendor/three-0.160.0.module.min.js"), C3 = await load("characters3d.js"), VH = await load("vehicles3d.js"), v = new T.Vector3();
  const box = (o, keep = () => true) => { const b = new T.Box3(); o.traverse(m => { if (!m.isMesh || !keep(m)) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) b.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld)); }); return b; };
  for (const small of [false, true]) for (const k of ["glider", "motorbike"]) VH.VEHICLES[k].make({ main: "#aa3333", dark: "#333333", trim: "#eeeeee", small }); await new Promise(r => setTimeout(r, 400)); // the shapes are fetched
  for (const k of ["finn", "wommy", "lumi", "koki", "koda", "paddy", "kiki", "roo", "wally", "maggie"]) {
    for (const small of [false, true]) {
      const who = await C3.loadCharacter(k, { detail: "light", seed: "x" }), V = VH.VEHICLES.glider.make({ main: "#aa3333", dark: "#333333", trim: "#eeeeee", small }), sc = new T.Scene(), m = VH.mount(V, who); V.root.add(m.g); sc.add(V.root); for (let i = 0; i < 4; i++) who.update(.1, 2 + i * .1); sc.updateMatrixWorld(true);
      const wing = box(V.root.children[0]), rider = box(who.mesh), wide = wing.max.z - wing.min.z, mid = (rider.min.x + rider.max.x) / 2, t = small ? "in a race" : "at home";
      if (process.env.SHOW) console.log(k, t, "wing", wing.min.x.toFixed(2), wing.max.x.toFixed(2), "wide", wide.toFixed(2), "rider", rider.min.x.toFixed(2), rider.max.x.toFixed(2), "high", (wing.max.y - rider.max.y).toFixed(2), "straps", who.straps.length);
      check(`${k}, ${t}: the wing is wide (${wide.toFixed(2)})`, wide > 2.5); check(`${k}, ${t}: and above the back`, wing.max.y > rider.max.y - .05 && wing.min.x < mid && wing.max.x > mid - .35);
      check(`${k}, ${t}: a jacket and its lines hold the pilot`, who.straps.length === 2 && who.straps.every(x => x.parent));
      if (small) { const eye = new T.Vector3(0, 7.5, 9), ray = new T.Raycaster(), h = who.bones.head.getWorldPosition(new T.Vector3()); h.y += .1; let hit = 0; for (const [dx, dy] of [[.25, .1], [.3, .25], [.35, 0], [.2, -.05]]) { const p = h.clone().add(new T.Vector3(dx, dy, 0)), d = p.clone().sub(eye); ray.set(eye, d.clone().normalize()); ray.far = d.length() - .3; if (ray.intersectObject(V.root.children[0], true).length) hit++; } check(`${k}, ${t}: the wing doesn't hide the face (${hit} of 4)`, hit <= 1); }
      who.hold(null); check(`${k}, ${t}: getting off takes the harness off`, !who.straps || !who.straps.some(x => x.parent));
    }
    const who = await C3.loadCharacter(k, { detail: "light", seed: "x" }), V = VH.VEHICLES.motorbike.make({ main: "#aa3333", dark: "#333333", trim: "#eeeeee", small: true }), sc = new T.Scene(), m = VH.mount(V, who); V.root.add(m.g); sc.add(V.root); for (let i = 0; i < 12; i++) who.update(.1, 2 + i * .1); sc.updateMatrixWorld(true);
    const G = who.mesh.geometry.attributes, N = who.skeleton.bones.map(b => b.name); let low = 0, n = 0;
    for (let i = 0; i < G.position.count; i++) { let q = 0; for (let j = 1; j < 4; j++) if (G.skinWeight.getComponent(i, j) > G.skinWeight.getComponent(i, q)) q = j; if (!/^tail/.test(N[G.skinIndex.getComponent(i, q)])) continue; n++; who.mesh.getVertexPosition(i, v).applyMatrix4(who.mesh.matrixWorld); if (v.x > -.95 && v.y < .86 && Math.abs(v.z) < .30) low++; }
    if (process.env.SHOW) console.log(k, "motorbike tail", low, "of", n); check(`${k}: the tail stays out of the motorbike (${low} of ${n})`, n < 30 || low / n < .04);
  }
  console.log((fail ? "FAILED" : "OK") + " check-v24060: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
