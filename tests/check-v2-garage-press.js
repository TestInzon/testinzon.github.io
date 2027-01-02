// check-v2-garage-press: a room is measured within its own walls, and a little at a time (v2.1158.0; the owner, 2 Jan 2027: "the garage froze when pressing on any of the
// keepsakes", "for my fast mac, it also held for around 6 seconds"). The sky round the garden hangs 70 metres away and was dotted every 17 mm like the floor.
// A pretend room with such a sky, a garden and a floor: fails when measuring it takes long, when one piece of that work does, when what lies outside changes what fits inside,
// and when furnish3d.js measures all of it at the press. In the real page, with a clock: tests/garage-press.mjs
//   node tests/check-v2-garage-press.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const os = require("os"), url = require("url");
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garage-")), put = (f, s) => fs.writeFileSync(path.join(dir, f), s), three = url.pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href;
  put("three.mjs", read("vendor/three-0.160.0.module.min.js")); put("map.mjs", read("room-map.js").replace(/'\.\/vendor\/three-0\.160\.0\.module\.min\.js'/, "'./three.mjs'"));
  const X = await import(url.pathToFileURL(path.join(dir, "three.mjs")).href), M = await import(url.pathToFileURL(path.join(dir, "map.mjs")).href); void three;
  const room = far => { const g = new X.Group(), add = (G, name, sx) => { const q = new X.BufferGeometry(); q.setAttribute("position", G.attributes.position); q.setIndex(G.index); const m = new X.Mesh(q, new X.MeshBasicMaterial()); m.name = name; if (sx) m.position.set(...sx); g.add(m); return m; };
    add(new X.PlaneGeometry(8, 6, 40, 30).rotateX(-Math.PI / 2), "room"); add(new X.PlaneGeometry(8, 4, 20, 20).translate(0, 2, -2.9), "room"); if (far) { add(new X.SphereGeometry(70, 36, 18), "land"); add(new X.PlaneGeometry(60, 60, 8, 8).rotateX(-Math.PI / 2).translate(0, -.02, 36), "yard"); } return { group: g, pieces: {} }; };
  const near = M.map(room(false), "koala"); let t = performance.now(); const all = M.map(room(true), "koala"), took = performance.now() - t; check("a room with a sky 70 metres away is measured in under a second", took < 1000, Math.round(took));
  check("what lies outside changes nothing inside", ["lo", "hi", "ground"].every(k => near.raw[k].every((v, i) => v === all.raw[k][i])));
  let most = 0, n = 0; const g = M.making(room(true), "koala"); for (;;) { const a = performance.now(), r = g.next(); most = Math.max(most, performance.now() - a); n++; if (r.done) break; } check("it is done in small pieces", n > 40 && most < 120, [n, Math.round(most)]);
  const box = [{ mesh: new X.Mesh(new X.BoxGeometry(.5, .5, .5).translate(0, .25, 0)), m: new X.Matrix4() }], P = M.shape(box), at = { x: -2.9, z: -1.6, q: 0 }; check("a small piece fits into it, and not behind the wall", !!all.fits("floor", P, 1, at) && !all.fits("floor", P, 1, { x: -2.9, z: -3, q: 0 }));
  const F = read("furnish3d.js"); check("a press waits for the small pieces, never for all at once", /if \(free\) \{ await measured\(\);/.test(F) && /makin?g\(room/.test(F)); check("the page measures the room beforehand", /things\.soon\(\)/.test(read("house.js")));
  check("a garage at Low is the light one, in one's own house and in a friend's", /eased\(\) >= 4/.test((/function lite\(\)\{.*/.exec(read("garage-room.js")) || [""])[0]) && /lite: TPGarage\.lite\(\)/.test(read("garage-visit.js")) && /lite: TPGarage\.lite\(\)/.test(read("house.js")) && /lite: TPGarage\.lite\(\)/.test(read("home-room.js")));
  check("the line round a piece is made ready before anything can be picked up", /TPGL\.ready\(R, m\.soon/.test(read("house3d.js")) && /soon\.add\([^\n]*line[^\n]*spot\.material/.test(read("arrange3d.js")) && /const soon = async[^\n]*outline\(\)[^\n]*o\.ready\(g/.test(read("furnish3d.js")));
  check("one garage has one car built, not ten", /if \(!window\.__raceCarsOnly\)[^\n]*for \(const ch of CHARS\)[^\n]*build\(ch\)/.test(read("race3d.js")));
  check("the shaders of the things are put together beforehand too", /const soon = async \(\) => \{ await measured\(\); if \(extra [^\n]*if \(w\) \{ extra = g; await w; \}/.test(F) && /await o\.ready\(g, over\)/.test(F));
  fs.rmSync(dir, { recursive: true, force: true }); console.log((fail ? "FAILED " + fail + ", " : "") + "passed " + pass); process.exit(fail ? 1 : 0);
})();
