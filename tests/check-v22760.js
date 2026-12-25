// check-v22760 — v2.276.0 · nobody's hand reads as a thumbs down: a thumb never points down while the hand is held up, for any
// character, pose, moment and change of pose, on the podium, at Stamp the Word's desks and in Impostor's film; whoever isn't
// first claps, and the two palms, fins or wings really come together. node tests/check-v22760.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); }, read = f => fs.readFileSync(path.join(root, f), "utf8");
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const renderer = () => new Proxy({ shadowMap: {}, info: { render: {} } }, { get: (t, k) => k in t ? t[k] : () => {}, set: () => true });

(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), C3 = await load("characters3d.js"), THREE = await load("vendor/three-0.160.0.module.min.js"), Q = new THREE.Quaternion(), T = new THREE.Vector3(), F = new THREE.Vector3();
  /* where each thumb points while the arm hangs, read from the model itself, square to the hand */
  const rests = new Map(), rest = c => { if (!rests.has(c)) { const B = c.skeleton.bones, at = n => new THREE.Vector3().setFromMatrixPosition(c.skeleton.boneInverses[B.indexOf(c.bones[n])].clone().invert()), r = {}; for (const s of ["L", "R"]) if (c.bones["thumb" + s]) { const f = c.armRest[s].f, t = at("thumb" + s).sub(at("fingers" + s).add(at("index" + s)).multiplyScalar(0.5)); r[s] = t.addScaledVector(f, -t.dot(f)).normalize(); } rests.set(c, r); } return rests.get(c); };
  /* how far down the thumbs point, 0 to 1. A hand that hangs has its fingers down, and nobody reads it as a sign */
  const down = c => { let w = 0; for (const s of ["L", "R"]) { const t = rest(c)[s]; if (!t) continue; c.bones["hand" + s].getWorldQuaternion(Q); T.copy(t).applyQuaternion(Q); F.copy(c.armRest[s].f).applyQuaternion(Q); if (F.y > -0.55) w = Math.max(w, -T.y); } return w; };
  await import(pathToFileURL(path.join(root, "stamp-cine3d.js")).href).catch(() => {}); // it adds its own poses at the desks
  check("Stamp the Word's desk poses are looked at too", !!C3.POSES.deskShow && !!C3.POSES.deskThink);
  const poses = Object.keys(C3.POSES), after = ["cheer", "clap", "wave", "jump", "stand"].concat(poses.filter(p => p.startsWith("desk"))), people = {};
  for (const id of C3.CHARACTER_IDS) {
    const c = people[id] = await C3.loadCharacter(id, { detail: "light", seed: "x" }); let worst = 0, at = "", t = 10; c.root.updateMatrixWorld(true);
    const look = n => { c.root.updateMatrixWorld(true); const d = down(c); if (d > worst) { worst = d; at = n; } };
    for (const p of poses) { c.pose(p, { instant: true, hold: 9e9 }); for (let i = 0; i < 24; i++) look(p, c.update(0.11, t += 0.11)); }
    for (const a of after) for (const b of after) { c.pose(a, { instant: true, hold: 9e9 }); for (let i = 0; i < 6; i++) c.update(0.1, t += 0.1); c.pose(b, { hold: 9e9 }); for (let i = 0; i < 24; i++) look(a + " to " + b, c.update(0.025, t += 0.025)); }
    check(id + ": no thumb points down in any pose, or between two (" + worst.toFixed(2) + " in " + at + ")", worst < 0.3); if (process.env.SHOW) console.log(id, worst.toFixed(2), at);
    /* the clap: the two sides come together, apart, together; and nothing of it stays behind */
    const names = c.skeleton.bones.map(b => b.name), g = c.mesh.geometry.attributes, sides = { L: [], R: [] }; for (let i = 0; i < g.position.count; i++) { const m = names[g.skinIndex.getX(i)].match(/^(?:hand|fingers|index|fan\d)([LR])$/); if (m) sides[m[1]].push(i); }
    const gap = () => { const x = { L: 9, R: -9 }; for (const s of ["L", "R"]) for (const i of sides[s]) { c.mesh.getVertexPosition(i, T); x[s] = s === "L" ? Math.min(x.L, T.x) : Math.max(x.R, T.x); } return x.L - x.R; };
    c.pose("clap", { instant: true, hold: 9e9 }); for (let i = 0; i < 20; i++) c.update(0.1, t += 0.1); let near = 9, far = -9; for (let i = 0; i < 30; i++) { c.update(0.03, t += 0.03); c.root.updateMatrixWorld(true); const d = gap() / 1; near = Math.min(near, d); far = Math.max(far, d); }
    check(id + ": clapping, the hands meet and part again (" + near.toFixed(2) + " to " + far.toFixed(2) + ")", near < 0.13 && near > -0.2 && far - near > 0.12); if (process.env.SHOW) console.log("   gap", near.toFixed(3), far.toFixed(3));
    c.pose("stand", { hold: 9e9 }); for (let i = 0; i < 60; i++) c.update(0.1, t += 0.1); check(id + ": afterwards the arms are as long as before", ["foreL", "handL", "foreR", "handR"].every(n => c.bones[n].position.distanceTo(c.bones[n].userData.rest) < 1e-4));
  }
  /* Impostor's film, from the vote to the last picture */
  const { makeFilm, cast, ready } = await load("impostor-3d/film.js"); await ready("study"); const marks = [], add = (k, d, o) => { marks.push({ k, at: add.t, ...o }); add.t += d; }; add.t = 0;
  add("lobby", 3); add("choose", 2); add("count", 1.4, { votes: { 0: 1, 1: 2, 2: 1 } }); for (const i of [0, 5, 8]) { add("accused", 1.2, { seat: i }); add("reveal", 1.8, { seat: i, wolf: i === 5, d: 0.9 }); add("leave", 1.6, { seat: i }); } add("after", 4, { win: "town", wolf: [5] }); add("after", 4, { win: "wolf", wolf: [5] });
  const ten = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], film = makeFilm(null, { cast: ten, people: await cast(ten, true), place: "study", light: true, marks, font: "x", pics: { front: "", wolf: "" }, renderer: renderer() }); film.size(300, 200, 1); let worst = 0, at = "";
  for (let t = 0; t < add.t; t += 0.12) { film.show(t); film.scene.updateMatrixWorld(true); for (const a of film.actors) { const d = down(a.C); if (d > worst) { worst = d; at = a.C.id + ", " + (film.last && film.last.k) + " at " + t.toFixed(1); } } }
  check("Impostor's film: no thumb points down (" + worst.toFixed(2) + ", " + at + ")", worst < 0.3); film.dispose();
  const pod = read("podium3d-scene.js"); check("on the podium whoever isn't first claps with the clap itself", /pose = 'clap'/.test(pod) && !/'pray'/.test(pod));
  check("only one clap: no scene turns the arms of a character by hand", !/bones\[n\]\.quaternion/.test(pod));
  /* flying paper: never over a face or a hand, whole beside and behind people (v2.284.0) */
  const { clearOf } = await load("podium3d-kit.js"), cam = new THREE.PerspectiveCamera(34, 1.6, 0.3, 200); cam.position.set(2, 2.2, 10); cam.lookAt(0, 1.2, 0); cam.updateMatrixWorld();
  const clear = clearOf(cam, [{ x: 0, y: 0, z: 0, h: 2 }]), toward = (x, y, k) => new THREE.Vector3(x, y, 0.3).lerp(cam.position, k);
  check("paper before a face, a chest or a raised hand is gone, however near the camera", [0.03, 0.2, 0.5, 0.8].every(k => [[0, 1.6], [0, 1], [0.6, 1.2], [-0.6, 1.2]].every(([x, y]) => clear(toward(x, y, k)) === 0)));
  check("paper beside, above and behind people is whole", [[2.4, 1.2, 1], [-2.4, 1.2, 1], [0, 4, 1], [0, 1.4, -1.5]].every(p => clear(new THREE.Vector3(...p)) === 1));
  check("all three endings keep their paper off people", ["podium3d-scene.js", "stamp-cine3d.js", "impostor-3d/film.js"].every(f => /clearOf\(cam, /.test(read(f)) && /clear\((dm|D|o3)\.position\)/.test(read(f))));
  console.log((fail ? "FAILED" : "OK") + " check-v22760: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  the characters could not be read: " + (e && e.stack || e)); process.exit(1); });
