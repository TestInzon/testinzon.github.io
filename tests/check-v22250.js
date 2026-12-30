// check-v22250 — v2.225.0 · what the 3D characters always wear (characters3d-own.js): the seven pieces from the
// character sheets are on in every game, fit the skin, keep eyes, brows and beaks clear, are crossed by no hand, wing
// or beak in any pose, stay light, and stay on in Impostor's places. node tests/check-v22250.js
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const read = f => fs.readFileSync(path.join(root, f), "utf8");
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const WANT = { koda: ["head", 0xa88dbd], paddy: ["head", 0x1fb0a8], kiki: ["neck", 0xd2391f], roo: ["head", 0xfb7220], wally: ["ear", 0xeda70f], finn: ["neck", 0xf2c743], maggie: ["head", 0xbb2a22] };

(async () => {
  const url = f => pathToFileURL(path.join(root, f)).href, THREE = await import(url("vendor/three-0.160.0.module.min.js")), C3 = await import(url("characters3d.js")), own = read("characters3d-own.js"), src = read("characters3d.js");
  const O = await import(url("characters3d-own.js") + (src.match(/characters3d-own\.js(\?v=\d+)/) || [])[1]), V = (...a) => new THREE.Vector3(...a);
  check("its address was raised with it: change HASH here and ?v= in characters3d.js together", crypto.createHash("sha1").update(own).digest("hex").slice(0, 12) === "57f9821becfa" && /from '\.\/characters3d-own\.js\?v=35'/.test(src));
  /* one address for one file, wherever it is asked for: two of them fetch it twice, and an old one keeps the old shape on the device (v2.564.0) */
  const asked = {}, files = ["", "impostor-3d/"].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => /\.js$/.test(f)).map(f => d + f)); for (const f of files) for (const m of read(f).matchAll(/characters3d-(own|more|wear|fur)\.js\?v=(\d+)/g)) (asked[m[1]] = asked[m[1]] || {})[m[2]] = f;
  for (const k in asked) check(`characters3d-${k}.js has one address everywhere: ${JSON.stringify(asked[k])}`, Object.keys(asked[k]).length === 1);
  check("loadCharacter puts it on, so no game can forget it", /this\.own = putOn\(this, o\)/.test(src));
  check("exactly these seven are made here; the leaf, the hibiscus and the scarf are in the models", Object.keys(O.PIECES).sort().join() === Object.keys(WANT).sort().join());

  /* the line from p to q against a triangle */
  const e1 = V(), e2 = V(), d = V(), h = V(), s = V(), w = V();
  const hit = (p, q, a, b, c) => { e1.subVectors(b, a); e2.subVectors(c, a); d.subVectors(q, p); h.crossVectors(d, e2); const k = e1.dot(h); if (Math.abs(k) < 1e-13) return false; const f = 1 / k; s.subVectors(p, a); const u = f * s.dot(h); if (u < 0 || u > 1) return false; w.crossVectors(s, e1); const v = f * d.dot(w); if (v < 0 || u + v > 1) return false; const t = f * e2.dot(w); return t >= 0 && t <= 1; };
  const tris = (g, f = p => p) => { const P = g.attributes.position, I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i), p = Array.from({ length: P.count }, (_, i) => f(V(P.getX(i), P.getY(i), P.getZ(i)))), T = []; for (let i = 0; i < I.length; i += 3) T.push([p[I[i]], p[I[i + 1]], p[I[i + 2]]]); return T; };
  let light = 0;
  for (const id of C3.CHARACTER_IDS) for (const detail of ["light", "full"]) {
    const c = await C3.loadCharacter(id, { detail, seed: "x" }), want = WANT[id], n = id + " (" + detail + ")";
    if (!want) { check(n + " wears nothing twice", c.own === null && c.stepAside(["head"]) === c); continue; }
    const mesh = c.own.children[0], g = mesh.geometry, count = c.own.children.reduce((a, m) => a + m.geometry.index.count / 3, 0), K = new THREE.Color(want[1]), col = g.attributes.color; if (detail === "light") light += count;
    if (n === "wally (full)") { const u = c.material.userData.u.uPress.value; check("a soft shade lies on the fur under Wally's wattle, and goes when the wattle does", u.filter(v => v.w > 0).length === 4 && c.stepAside(["ear"]) && u.every(v => v.w === 0) && c.stepAside([]) && u[0].w > 0); }
    let part = 0; for (let i = 0; i < col.count; i++) if (Math.hypot(col.getX(i) - K.r, col.getY(i) - K.g, col.getZ(i) - K.b) < 0.12) part++;
    check(n + ": the piece is on, at its place, in the sheet's colour", c.own.visible && c.own.userData.spot === want[0] && part > col.count * 0.15);
    check(n + ": light enough (" + count + " triangles)", count <= (id === "wally" && detail !== "light" ? 5200 : id === "koda" ? (detail === "light" ? 3200 : 6600) : detail === "light" ? 1400 : 3300) && c.own.children.length <= 2);
    /* the skin has not grown through it: measured again on this model, in the piece's own frame */
    const B = c.mesh.geometry, P = B.attributes.position, S = B.attributes.skinIndex, W = B.attributes.skinWeight, I = B.index.array, names = c.skeleton.bones.map(b => b.name), sk = O.SKIN[id];
    if (sk) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(sk.tilt, 0, sk.roll, "ZXY")).invert(), mid = V(...sk.c), body = want[0] === "neck" ? /^(head|chest|neck)$/ : /^head$/; let worst = 0;
      for (let i = 0; i < P.count; i++) { if (!body.test(names[S.getX(i)])) continue; const v = V(P.getX(i) * 2.2, P.getY(i) * 2.2, P.getZ(i) * 2.2).sub(mid).applyQuaternion(q), Y = sk.y; if (v.y < Y[0] || v.y > Y[Y.length - 2]) continue;
        let k = 0; while (v.y > Y[k + 1]) k++; const f = (v.y - Y[k]) / (Y[k + 1] - Y[k]), a = ((Math.atan2(v.x, v.z) * 180 / Math.PI) + 360) % 360, b = (sk.half && a > 180 ? 360 - a : a) / 10, j = Math.floor(b), N = sk.rows[0].length, at = r => r[j % N] + (r[sk.half ? Math.min(j + 1, N - 1) : (j + 1) % N] - r[j % N]) * (b - j);
        if (v.z > 0.36 && want[0] === "head" && id === "paddy") continue; // the bill
        if (id === "koda"){ let ear = 0, all = 0; for (const g of ["getX", "getY", "getZ", "getW"]){ all += W[g](i); if (/^ear/.test(names[S[g](i)])) ear += W[g](i); } if (ear / all > 0.1) continue; } // the root of an ear, which comes through beside the crown
        worst = Math.max(worst, Math.hypot(v.x, v.z) - (at(sk.rows[k]) + (at(sk.rows[k + 1]) - at(sk.rows[k])) * f) / 1000); }
      check(n + ": the skin stays under it (" + worst.toFixed(4) + ")", worst < (id === "koda" ? 0.018 : 0.014));
    }
    /* eyes and brows can be seen from in front, from both sides and from above, as in the race */
    c.root.updateMatrixWorld(true); const T0 = c.own.children.flatMap(m => tris(m.geometry)), eye = c.info.face.eye, brow = c.info.face.brow, skinAt = (x, y) => { let z = -9; for (let i = 0; i < P.count; i++) if (names[S.getX(i)] === "head" && Math.hypot(P.getX(i) * 2.2 - x, P.getY(i) * 2.2 - y) < 0.07) z = Math.max(z, P.getZ(i) * 2.2); return V(x, y, z + 0.004); };
    const free = (p, az, el) => { const o = p.clone().add(V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(4)); return !T0.some(t => hit(p, o, ...t)); };
    const E = [1, -1].map(k => skinAt(eye.x * k, eye.y)), Bw = [1, -1].map(k => skinAt(brow.x * k, brow.y + 0.02)), rad = x => x * Math.PI / 180;
    check(n + ": both eyes are clear from in front, from the sides and from above", E.every(p => [[0, 0], [35, 0], [-35, 0], [0, 25], [35, 25], [-35, 25], [0, 38]].every(([a, b]) => free(p, rad(a), rad(b)))));
    check(n + ": both brows are clear from in front", Bw.every(p => [[0, 0], [25, 0], [-25, 0], [0, 8]].every(([a, b]) => free(p, rad(a), rad(b)))));
    /* no hand, wing, feather or beak goes through it, whatever the pose, the face and the direction they look in */
    if (detail === "full") continue;
    if (!g.boundingBox) g.computeBoundingBox(); const T = tris(g), TB = T.map(t => new THREE.Box3().setFromPoints(t)), bad = new Set(), move = want[0] === "neck" ? /^jaw/ : /^(jaw|fore|hand|fingers|index|thumb|fan)/;
    const F = []; for (let i = 0; i < I.length; i += 3) if (move.test(names[S.getX(I[i])])) F.push([I[i], I[i + 1], I[i + 2]]);
    for (const pose of Object.keys(C3.POSES)) for (const face of ["smile", "laughing", "excited", "sad", "surprised"]) for (const look of [null, V(0, -4, 2), V(3, -2, 1), V(-3, 4, 1)]) for (const t of pose === "cheer" || pose === "jump" || pose === "wave" ? [1, 1.15, 1.3] : [1]) {
      if (look && face !== "smile" && face !== "laughing") continue;
      c.pose(pose, { instant: true }).express(face, { instant: true }); c.lookAt(look); c.look.x = c.look.y = 0; c.animW = 1; for (let i = 0; i < 25; i++) c.update(0.08, t); c.root.updateMatrixWorld(true);
      const inv = mesh.matrixWorld.clone().invert(), M = c.skeleton.bones.map((b, i) => b.matrixWorld.clone().multiply(c.skeleton.boneInverses[i]).premultiply(inv)), R = new Map();
      const at = i => { let o = R.get(i); if (o) return o; o = V(); const p = V(P.getX(i), P.getY(i), P.getZ(i)); for (const k of ["getX", "getY", "getZ", "getW"]) { const q = W[k](i); if (q) o.addScaledVector(p.clone().applyMatrix4(M[S[k](i)]), q); } R.set(i, o); return o; };
      for (const f of F) { const q = f.map(at), b = new THREE.Box3().setFromPoints(q); if (!b.intersectsBox(g.boundingBox)) continue; for (let j = 0; j < T.length; j++) if (TB[j].intersectsBox(b) && [0, 1, 2].some(e => hit(q[e], q[(e + 1) % 3], ...T[j]))) { bad.add(names[S.getX(f[0])] + " in " + pose + "/" + face); break; } }
    }
    check(n + ": nothing goes through it in any pose" + (bad.size ? " (" + [...bad].slice(0, 4).join(", ") + ")" : ""), !bad.size);
  }
  check("all seven light ones together stay under 8,800 triangles (" + light + ")", light <= 8800);

  /* Impostor's seven places: whoever wears nothing else keeps the piece on everywhere; the place leaves its own hat or tie off instead
     (the owner, 26 Dec 2026; check-v2-dressed.js tries every accessory) */
  const { THREE: T2 } = await import(url("impostor-3d/stage.js")), { cast } = await import(url("impostor-3d/actor.js")), { dress, WEAR } = await import(url("impostor-3d/wardrobe.js")), { ready } = await import(url("impostor-3d/places.js"));
  const places = eval(read("impostor-3d/game.js").match(/const PLACES = ([^;]+);/)[1]), KEEP = Object.keys(WANT);
  for (const place of places) {
    await ready(place); const kit = { light: true, cloth: new T2.MeshStandardMaterial({ vertexColors: true }) }, kept = [], people = await cast([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], true); let clash = "";
    for (const c of people) { c.root.removeFromParent(); for (const b of Object.values(c.bones)) { b.quaternion.identity(); b.scale.setScalar(1); b.position.copy(b.userData.rest); } c.root.updateMatrixWorld(true); const before = new Set(); c.bones.head.traverse(o => before.add(o)); dress(c, place, kit);
      if (!c.own || !c.own.visible) continue; kept.push(c.id); c.root.updateMatrixWorld(true); const mine = c.own.children.flatMap(m => tris(m.geometry)), hats = []; c.bones.head.traverse(o => { if (o.isMesh && !before.has(o)) hats.push(...tris(o.geometry, p => p.applyMatrix4(o.matrixWorld))); });
      if (hats.some(t => mine.some(m => [0, 1, 2].some(e => hit(t[e], t[(e + 1) % 3], ...m))))) clash += " " + c.id; }
    check(place + ": all seven keep it on (" + (kept.join() || "nobody") + ")", KEEP.every(id => kept.includes(id)));
    check(place + ": nothing worn goes through a hat or glasses" + clash, !clash);
  }
  check("a look down stays off the bow tie and the neckerchief", /userData\.spot === 'neck'\) \? \.16 : \.5\)/.test(src));
  console.log((fail ? "FAILED" : "OK") + " check-v22250: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL the characters could not be dressed: " + (e && e.stack || e)); process.exit(1); });
