// check-v23940 — v2.395.0 · hands hold what they drive: each of the ten touches the wheel, the motorbike's bar and the glider's bar,
// straight on and turned a little, never goes into it, no arm grows by more than a sixth, and wheel, bar and frame stay clear of the body.   node tests/check-v23940.js
const fs = require("fs"), path = require("path"), zlib = require("zlib"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); }, read = f => fs.readFileSync(path.join(root, f), "utf8");
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis; let miss = false;
globalThis.fetch = async u => { if (miss) return { ok: false }; const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), T = await load("vendor/three-0.160.0.module.min.js"), M = await load("models3d.js"), C3 = await load("characters3d.js"), VH = await load("vehicles3d.js"), src = read("race3d.js"), v = new T.Vector3(), w = new T.Vector3();
  for (const k of ["finn", "wommy", "lumi", "koki", "koda", "paddy", "kiki", "roo", "wally", "maggie"]) for (const kind of ["wheel", "motorbike", "glider"]) {
    const who = await C3.loadCharacter(k, { detail: "light", seed: "x" }), B = who.bones, l1 = B.foreL.position.length(), sc = new T.Scene(), turns = []; let holds, turn;
    if (kind === "wheel") { const cy = (await M.model(k)).spec.cy, h = who.info, s = 2.05 / ((h.tall ?? h.head.top) - (h.sitDrop ?? .16)), H = VH.helm(k, cy, m => m), ride = new T.Group(), g = new T.Group(); who.root.scale.setScalar(s); who.root.rotation.y = Math.PI / 2; who.root.position.set(-.06, -.42, 0); ride.position.set(.02, cy - .1, 0); ride.rotation.set(0, 0, .04); ride.add(who.root); g.add(ride, H.all); sc.add(g); who.pose("drive", { instant: true }).hold(H.holds); holds = H.holds; turn = (a, b) => { ride.rotation.y = a; H.w.rotation.x = b; }; }
    else { const V = VH.VEHICLES[kind].make({ main: "#aa3333", dark: "#333333", trim: "#eeeeee", small: true }), m = VH.mount(V, who); V.root.add(m.g); sc.add(V.root); holds = who.grips; turn = a => m.spin.rotation.set(0, a, V.seat.lean); }
    const G = who.mesh.geometry.attributes, N = who.skeleton.bones.map(b => b.name), of = i => { let q = 0; for (let j = 1; j < 4; j++) if (G.skinWeight.getComponent(i, j) > G.skinWeight.getComponent(i, q)) q = j; return N[G.skinIndex.getComponent(i, q)]; }, names = Array.from({ length: G.position.count }, (_, i) => of(i));
    let far = -9, deep = 9, long = 0, body = 9;
    for (const [a, b] of [[0, 0], [.12, .22], [-.12, -.22]]) {
      turn(a, b); for (let i = 0; i < 8; i++) who.update(.1, 2 + i * .1); sc.updateMatrixWorld(true); const near = { L: 9, R: 9 }, inv = { L: holds.L.matrixWorld.clone().invert(), R: holds.R.matrixWorld.clone().invert() }, bar = [];
      if (!a) holds.L.parent.traverse(m => { if (!m.isMesh || !m.geometry.index) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) bar.push(new T.Vector3().fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)); });
      for (let i = 0; i < names.length; i++) { const n = names[i], s = /^(hand|fing|index|thumb|fan)/.test(n) ? n.slice(-1) : ""; if (!s && (a || i % 6)) continue; who.mesh.getVertexPosition(i, v); v.applyMatrix4(who.mesh.matrixWorld);
        if (s) { w.copy(v).applyMatrix4(inv[s]); if (Math.abs(w.x) < .10) near[s] = Math.min(near[s], Math.hypot(w.y, w.z) - holds[s].userData.r); } else if (/^(root|hips|chest|neck|head)/.test(n)) for (const q of bar) body = Math.min(body, q.distanceTo(v)); }
      far = Math.max(far, near.L, near.R); deep = Math.min(deep, near.L, near.R); long = Math.max(long, B.foreL.position.length() / l1, B.foreR.position.length() / l1);
    }
    // (feathers may lie a little deeper round a bar than a paw)
    if (process.env.SHOW) console.log(k, kind, "gap", far.toFixed(3), "in", deep.toFixed(3), "arm", long.toFixed(2), "body", body.toFixed(3));
    check(`${k}, ${kind}: both hands touch it (${far.toFixed(3)})`, far < .045); check(`${k}, ${kind}: and stay out of it (${deep.toFixed(3)})`, deep > (B.fan1L ? -.03 : -.025)); check(`${k}, ${kind}: no arm grows by more than a sixth (${long.toFixed(2)})`, long < 1.17); check(`${k}, ${kind}: it stays clear of the body (${body.toFixed(3)})`, body > .012);
  }
  check("in a race the body turns only as far as the arms allow", /const held = a => clamp\(a, -\.12, \.12\)/.test(src) && (src.match(/(?<![.\w])held\(/g) || []).length === 3 && /\.hold\(this\.helm\.holds\)/.test(src));
  check("whoever gets off lets go", /who\.hold\(null\); S\.add/.test(read("house3d.js")));
  console.log((fail ? "FAILED" : "OK") + " check-v23940: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
