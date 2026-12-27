// check-v2-sunk — My house: a thin drawing that lies on something never sinks into it, like the radar in Finn's boathouse whose lines ended in the middle
// (the glass leaned, the lines didn't). Here: what turns in a home stays before the surface behind it at every turn, from the page's camera.
// Everything that stands still is looked at in Blender by tools/blender/homes/sunk.py, which notes down the rooms it found whole.   node tests/check-v2-sunk.js
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : quiet(), apply: () => quiet(), set: () => true }), element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), T = await load("vendor/three-0.160.0.module.min.js"), { home } = await load("homes3d.js"), dir = path.join(root, "tools/blender/homes");
  const ids = fs.readdirSync(path.join(root, "homes3d")).filter(f => /^[a-z]+\.room$/.test(f)).map(f => f.slice(0, -5)), from = [new T.Vector3(0, 1.95, 7.4), new T.Vector3(-1.6, 1.5, 6), new T.Vector3(1.8, 2.3, 6)], ray = new T.Raycaster(), p = new T.Vector3(), d = new T.Vector3(); let turning = 0;
  // a surface, not a line of the drawing: no side of the triangle lies closer than 1.8 cm to its corner
  const broad = o => { const P = o.object.geometry.attributes.position, [a, b, c] = [o.face.a, o.face.b, o.face.c].map(i => new T.Vector3().fromBufferAttribute(P, i)); return new T.Triangle(a, b, c).getArea() * 2 / Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) > .018; };
  const stamp = JSON.parse(fs.readFileSync(path.join(dir, "sunk.json"), "utf8")), h = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(dir, f))).digest("hex").slice(0, 16);
  for (const id of ids){
    check(id + ": changed since it was last looked at for sunk drawings (python sunk.py " + id + " in tools/blender/homes, then bake it)", stamp[id] === h("rooms/" + id + ".py") + h("kit.py"));
    const g = await home(id, { lite: true }), all = []; g.group.traverse(m => { if (m.isMesh && m.geometry.index && m.name) { m.material = new T.MeshBasicMaterial({ side: T.DoubleSide }); all.push(m); } });
    const before = all.map(m => m.rotation.z), moves = new Set(), air = new Set(); for (const t of [.3, .9, 2.1]){ g.live(t); all.forEach((m, i) => { if (Math.abs(m.rotation.z - before[i]) > .25) moves.add(m); if (Math.abs(m.position.y - (m.userData.y || 0)) > .1) air.add(m); }); } air.forEach(m => moves.delete(m));      // a ball in the air lies on nothing
    for (const m of moves){ turning++; const P = m.geometry.attributes.position, I = m.geometry.index.array, rest = all.filter(x => x !== m); let sunk = 0, seen = 0;
      for (let k = 0; k < 24; k++){ m.rotation.z = k / 24 * Math.PI * 2; g.group.updateMatrixWorld(true);
        for (let i = 0; i < I.length; i += 3) for (const [x, y, w] of [[.34, .33, .33], [.1, .45, .45], [.05, .9, .05], [.05, .05, .9]]){
          p.set(0, 0, 0); [[I[i], x], [I[i + 1], y], [I[i + 2], w]].forEach(([v, s]) => p.addScaledVector(d.fromBufferAttribute(P, v), s)); p.applyMatrix4(m.matrixWorld);
          for (const e of from){ d.copy(p).sub(e); const l = d.length(); ray.set(p, d.multiplyScalar(-1 / l)); ray.near = .0006; ray.far = .03; seen++; if (ray.intersectObjects(rest, false).some(broad)) sunk++; } } }
      check(id + ": '" + m.name + "' is whole at every turn (" + Math.round(100 * sunk / seen) + "% under a surface)", sunk < seen * .05); }
  }
  check("something turns in a home, or this looks at nothing", turning > 0);
  console.log((fail ? "FAILED" : "OK") + " check-v2-sunk: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
