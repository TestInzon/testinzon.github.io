// check-v2-mountain: the Mountain and the hall of Stamp the Word's films, built in Blender (the owner, 25 Dec 2026: "like
// this is a whole world", "ensure that their limbs and bodies attach properly to whatever they're holding or on").
// Plays both films without a screen and measures, for each of the ten characters: the hands lie on the desk, close round the
// stamp and hold the paper up; no belly goes into the desk; no arm grows by more than a sixth. And what a device has to fetch stays small.
//   node tests/check-v2-mountain.js      SHOW=1 prints what was measured
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x)))); }, read = f => fs.readFileSync(path.join(root, f), "utf8");
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis; globalThis.window = globalThis; const asked = new Set();
globalThis.fetch = async u => { const f = String(u).split("?")[0]; asked.add(f.split("/places3d/")[1]); const b = fs.readFileSync(new URL(f)); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), T = await load("vendor/three-0.160.0.module.min.js"), C3 = await load("characters3d.js"), M = await load("stamp-cine3d.js"), W = await load("mountain-world.js"), top = await load("mountain-top.js"), kit = await load("place-kit.js");
  const TL = T.TextureLoader.prototype, was = TL.load; TL.load = function(u, ...a){ asked.add(String(u).split("?")[0].split("/places3d/")[1]); return was.call(this, u, ...a); };

  // 1. The hands, the bellies, the arms
  const gl = { shadowMap: {}, info: {}, setPixelRatio(){}, setSize(){}, render(){}, getContext: quiet, dispose(){}, getDrawingBufferSize(v){ return v.set(64, 32); }, setRenderTarget(){}, clear(){} }, F = await M.make({ people: [{ id: "a", name: "A", avatarId: "dolphin", me: true }, { id: "b", name: "B", avatarId: "wombat" }, { id: "c", name: "C", avatarId: "turtle" }], character: C3.loadCharacter, gl, font: "x", rest: () => Promise.resolve() }), v = new T.Vector3(), w = new T.Vector3(), got = {};
  const play = (f, from, to) => { for (let e = from; e <= to; e += 40) F[f](e); }, D = M.EDGE, each = f => F.actors().forEach(f), list = {};
  const names = a => a.of || (a.of = (() => { const G = a.c.mesh.geometry.attributes, N = a.c.skeleton.bones.map(b => b.name); return Array.from({ length: G.position.count }, (_, i) => { let q = 0; for (let j = 1; j < 4; j++) if (G.skinWeight.getComponent(i, j) > G.skinWeight.getComponent(i, q)) q = j; return N[G.skinIndex.getComponent(i, q)]; }); })());
  const measure = (a, when, sides) => { const g = a.c.grips, r = got[a.c.id] = got[a.c.id] || { far: 0, deep: 9, long: 0, belly: -9, let: "" }, n = names(a), inv = {}; a.g.updateMatrixWorld(true);
    for (const s of sides){ if (!g || !g[s] || !(a.c.held || {})[s]){ r.let += when + s + " "; continue; } g[s].updateWorldMatrix(true, false); inv[s] = g[s].matrixWorld.clone().invert(); }
    const near = {}; for (let i = 0; i < n.length; i++){ const k = n[i], s = /^(hand|fing|index|thumb|fan)/.test(k) ? k.slice(-1) : ""; if (s ? !inv[s] : !/^(root|hips|chest)/.test(k) || i % 3) continue; a.c.mesh.getVertexPosition(i, v); v.applyMatrix4(a.c.mesh.matrixWorld);
      if (s){ w.copy(v).applyMatrix4(inv[s]); if (Math.abs(w.x) < .11) near[s] = Math.min(near[s] ?? 9, Math.hypot(w.y, w.z) - g[s].userData.r); } else if (v.y > a.s.y + .86 && v.y < a.s.y + 1.0) r.belly = Math.max(r.belly, v.z - a.s.z - D); }
    for (const s in near){ r.far = Math.max(r.far, near[s]); r.deep = Math.min(r.deep, near[s]); const B = a.c.bones["fore" + s]; r.long = Math.max(r.long, B.position.length() / B.userData.rest.length()); if (process.env.SHOW) (list[a.c.id] = list[a.c.id] || []).push(when + s + " " + near[s].toFixed(3)); } };
  play("draw", M.T.hall, 9500); each(a => { if (a.how === "desk") measure(a, "waiting ", ["L", "R"]); });
  check("while they wait, most hands lie on the desks", F.actors().filter(a => a.how === "desk").length >= 6);
  for (let e = 0; e <= 1900; e += 40){ F.finale(e); each(a => { const u = e / 1000 - F.strike(a.i); if (u >= 0 && u < .04) measure(a, "stamping ", ["R", "L"]); }); }
  play("finale", 2000, 3000); each(a => measure(a, "holding up ", ["R"]));
  for (const k in got){ const r = got[k]; if (process.env.SHOW) console.log(k.padEnd(7), "belly", r.belly.toFixed(2), "arm", r.long.toFixed(2), (list[k] || []).join(" | "), r.let);
    const peeks = k === "wommy" ? /^(waiting L )?$/ : /^$/;   // the one who looks over at the next desk may lift a hand
    check(k + ": holds on to desk, stamp and paper", peeks.test(r.let), r.let); check(k + ": its hands touch what they hold", r.far < .065, r.far.toFixed(3)); check(k + ": and don't sink into it", r.deep > -.055, r.deep.toFixed(3)); check(k + ": no arm grows by more than a sixth", r.long < 1.17, r.long.toFixed(2)); check(k + ": its belly stays out of the desk", r.belly < .03, r.belly.toFixed(2)); }
  check("all ten were measured", Object.keys(got).length === 10, Object.keys(got));

  // 2. The place: a world to the horizon, and all twelve fruits in front of the leaves
  const world = await W.world({ lite: true }), t = await top.top({ lite: true }), box = new T.Box3().setFromObject(world.group.children.find(m => m.isMesh && m.geometry.index && m.geometry.attributes.position.count > 3000)), size = box.getSize(new T.Vector3()); world.tick(1, { eye: new T.Vector3() }); t.tick(1);
  check("land all the way to the horizon", size.x > 3500 && size.z > 3500, size); check("the Mountain is the highest thing near, and as high as the hall stands", Math.abs(W.riverAt(0)[1] - W.H) < 1 && W.H > 100, [W.riverAt(0), W.H]);
  let fallen = 0; for (let s = 1; s < 390; s++) if (W.riverAt(s)[1] > W.riverAt(s - 1)[1] + .02) fallen++; check("the river never runs uphill", fallen === 0, fallen); check("and ends in the lake", Math.abs(W.riverAt(395)[1] - W.LAKE) < .3, W.riverAt(395));
  check("twelve fruits, twelve colours, the same as before", top.FRUITS.length === 12 && new Set(top.FRUITS).size === 12 && top.FRUITS.every(f => read("mountain3d.js").includes(f)));

  // 2b. Depth (the owner, 26 Dec 2026: "introduce blur, fog, and shadows to create depth"): what has to be read or followed is always sharp, and a slow device gives things up in the right order
  { const cine = read("stamp-cine3d.js"), hallJs = read("stamp-hall.js"), topJs = read("mountain-top.js");
    check("every shot says what stays sharp", (cine.match(/\bsee\(/g) || []).length >= 8 && !/gl\.render\(/.test(cine));
    let soft = ""; for (let e = M.T.desk + 50; e < M.T.count; e += 150) F.draw(e), F.actors().filter(a => a.s.row === 0).forEach(a => { const d = Math.abs(F.cam.position.z - a.s.z), k = F.look(); if (d + .4 > k.to || d - 1.6 < k.from) soft = e + " " + a.c.id; });
    for (let e = M.T.count; e < M.T.end; e += 200) F.draw(e), F.actors().forEach(a => { const d = Math.abs(F.cam.position.z - a.s.z), k = F.look(); if (d + .4 > k.to || d - 1.6 < k.from) soft = e + " " + a.c.id; }); for (let e = 0; e < 6000; e += 200) F.finale(e), F.actors().filter(a => a.s.row === 0 || e > 2000).forEach(a => { const d = Math.abs(F.cam.position.z - a.s.z), k = F.look(); if (d + .4 > k.to || d - 1.6 < k.from) soft = "ending " + e + " " + a.c.id; });
    check("faces, names and papers of a shot are always sharp", !soft, soft);
    globalThis.window = globalThis.window || globalThis; const pool = window.TPGL; let shade = true; window.TPGL = Object.assign({ size(){}, free(){} }, pool, { unshade(k){ k.__away = true; shade = false; } }); const gave = []; for (let i = 0; i < 9 && F.lighter(); i++) gave.push([F.blurs(), shade]); check("a slow device gives up the blur first and the shadows last", gave.length >= 2 && gave[0][0] === false && gave[0][1] === true && gave[gave.length - 1][1] === false && gave.slice(0, -1).every(g => g[1]), gave);
    check("a soft dark spot where desks and the tree meet the ground, on every device", /const under = many/.test(hallJs) && /const shade = new THREE\.Mesh/.test(topJs) && !/if \(!lite\)[^\n]*const under/.test(hallJs));
    check("the hall's banners and the flags outside are light blue", !/#b3231b|#e8372a/.test(hallJs + topJs) && /#a5dcfb/.test(hallJs) && /LIGHTBLUE = '#6cc4f4'/.test(topJs)); }

  // 3. What a device fetches
  const dir = path.join(root, "places3d/mountain"), all = fs.readdirSync(dir), used = new Set(), kb = o => M.places(o).reduce((s, u) => { const f = path.basename(u.split("?")[0]); used.add(f); return s + (all.includes(f) ? fs.statSync(path.join(dir, f)).size : 1e9); }, 0) / 1024;
  for (const [n, o, max] of [["a computer", {}, 2400], ["a phone", { hand: true }, 1450], ["a slow phone", { hand: true, lite: true }, 1350]]) for (const tall of [false, true]){ const s = kb({ ...o, tall }); check(n + (tall ? ", upright" : "") + ": every file is there, and together they are small", s < max, Math.round(s)); }
  /* two are only asked for by 13 Overworld: the light hall seen from close by, and the light on the hall's floor */ if (/-near/.test(read("mountain-top.js"))) used.add("temple-near.p3d.gz"); if (read("hall-floor.js").includes("mountain/floor-light.webp")) used.add("floor-light.webp");
  check("no file lies there unused", all.every(f => used.has(f)), all.filter(f => !used.has(f)));
  const said = new Set([...M.places({}), ...M.places({ lite: true })].map(u => u.split("?")[0].split("/places3d/")[1])); check("what the films ask for is what is fetched ahead", [...asked].filter(Boolean).every(f => said.has(f) || /^characters/.test(f)), [...asked].filter(f => f && !said.has(f)));
  // a changed file under the old number would leave half the players with the old one
  const sum = crypto.createHash("sha1"); all.sort().forEach(f => sum.update(f).update(fs.readFileSync(path.join(dir, f)))); const is = sum.digest("hex").slice(0, 12), v1 = /version = '\?v=(\d+)'/.exec(read("place-kit.js"))[1]; const KNOWN = { 1: "1d0de61e4083" /* two files more since v2.959.0, none of the older ones changed */ };
  check("places3d/ changed: raise version in place-kit.js and note the new sum here", KNOWN[v1] === is, { version: v1, sum: is });
  check("a browser that can't open squeezed files keeps to the pictures", /typeof DecompressionStream === "function"/.test(read("stamp-cine.js")));
  console.log(`check-v2-mountain: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e.stack || e)); process.exit(1); });
