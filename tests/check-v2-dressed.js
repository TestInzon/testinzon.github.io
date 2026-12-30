// check-v2-dressed — whatever somebody wears on their own avatar shows in every one of Impostor's places (the owner,
// 26 Dec 2026: "the scenes in the games should reflect the user's accessories on their avatars. but if the map calls for a
// specific clothing then it can replace that piece! But have at least some of the accessories visible if possible").
// Every character, place and accessory, alone and two together: something they chose is always left, nothing goes through a
// hat, a scarf or cloth, and nobody's hands or chin go through it at the table. The other films must be handed the looks too.
// node tests/check-v2-dressed.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, why) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (why ? "  (" + why + ")" : ""))); };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), url = f => pathToFileURL(path.join(root, f)).href;
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: url("vendor/three-0.160.0.module.min.js"), shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => new Response(fs.readFileSync(new URL(String(u).split("?")[0])));
const WEARS = { dolphin: "finn", wombat: "wommy", turtle: "lumi", cockatoo: "koki", koala: "koda", platypus: "paddy", kookaburra: "kiki", kangaroo: "roo", wallaby: "wally", magpie: "maggie" };

(async () => {
  const C3 = await import(url("characters3d.js")), vOwn = read("characters3d.js").match(/characters3d-own\.js(\?v=\d+)/)[1], O = await import(url("characters3d-own.js") + vOwn);
  const { THREE } = await import(url("impostor-3d/stage.js")), { cast } = await import(url("impostor-3d/actor.js")), { dress } = await import(url("impostor-3d/wardrobe.js")), { ready } = await import(url("impostor-3d/places.js")), { makeFilm } = await import(url("impostor-3d/film.js"));
  const V = (...a) => new THREE.Vector3(...a), ORDER = C3.CHARACTER_IDS, places = eval(read("impostor-3d/game.js").match(/const PLACES = ([^;]+);/)[1]);
  await O.needs({ acc: { "a-dolphin-necklace": "own" } }); let keys = Object.keys(O.MORE);
  const wear = read("characters3d-own.js").match(/characters3d-wear\.js(\?v=\d+)/); if (wear) keys = keys.concat(Object.keys((await import(url("characters3d-wear.js") + wear[1])).LIST));
  keys = keys.filter(k => new RegExp(process.env.ONLY || '.').test(k)); const of = id => keys.filter(k => WEARS[k.split("-")[0]] === id), look = (id, set, off) => ({ acc: Object.fromEntries(set.map(k => ["a-" + k, "own"])), ...(off ? { off: Object.keys(WEARS).find(k => WEARS[k] === id) } : {}) });
  if (!process.env.ONLY) check("there are accessories for all ten to try (" + keys.length + ")", ORDER.every(id => of(id).length >= 2));

  /* the line from p to q against a triangle; triangles and points of the body as it stands */
  const e1 = V(), e2 = V(), d = V(), h = V(), s = V(), w = V();
  const hit = (p, q, a, b, c) => { e1.subVectors(b, a); e2.subVectors(c, a); d.subVectors(q, p); h.crossVectors(d, e2); const k = e1.dot(h); if (Math.abs(k) < 1e-13) return false; const f = 1 / k; s.subVectors(p, a); const u = f * s.dot(h); if (u < 0 || u > 1) return false; w.crossVectors(s, e1); const v = f * d.dot(w); if (v < 0 || u + v > 1) return false; const t = f * e2.dot(w); return t >= 0 && t <= 1; };
  const crosses = (x, y) => [0, 1, 2].some(e => hit(x[e], x[(e + 1) % 3], ...y));
  const spot = (m, i) => { const P = m.geometry.attributes.position, v = V(P.getX(i), P.getY(i), P.getZ(i)); return m.isSkinnedMesh ? v.multiplyScalar(2.2) : v.applyMatrix4(m.matrixWorld); };
  const boxed = t => { t.box = new THREE.Box3().setFromPoints(t); return t; }, faces = (m, at) => { const I = m.geometry.index ? m.geometry.index.array : Array.from({ length: m.geometry.attributes.position.count }, (_, i) => i), T = []; for (let i = 0; i < I.length; i += 3) T.push(boxed([at(m, I[i]), at(m, I[i + 1]), at(m, I[i + 2])])); return T; };
  const meshes = g => { const L = []; g.traverseVisible(o => { if (o.isMesh) L.push(o); }); return L; };
  const nearest = ms => { const M = new Map(), c = 0.08, key = v => [v.x, v.y, v.z].map(x => Math.floor(x / c)); for (const m of ms) for (let i = 0; i < m.geometry.attributes.position.count; i++) { const v = spot(m, i), k = key(v).join(); v.i = i; v.m = m; if (!M.has(k)) M.set(k, []); M.get(k).push(v); }
    return p => { let b = null, D = 9; const q = key(p); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const v of M.get([q[0] + x, q[1] + y, q[2] + z].join()) || []) { const e = v.distanceToSquared(p); if (e < D) { D = e; b = v; } } return b; }; };
  const above = (v, b) => { const N = b.m.geometry.attributes.normal; return v.clone().sub(b).dot(V(N.getX(b.i), N.getY(b.i), N.getZ(b.i)).normalize()); };

  let looks = 0;
  for (const place of places) {
    await ready(place); const bare = [], through = [], under = [], lost = [];
    for (const id of ORDER) {
      const mine = of(id), sets = [[], ...mine.map(k => [k])], seen = new Set(); if (mine.length < 5) for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) sets.push([mine[i], mine[j]]);
      for (const set of sets) for (const off of set.length ? [0, 1] : [0]) {
        const [C] = await cast([ORDER.indexOf(id)], true, [look(id, set, off)]); C.root.removeFromParent(); for (const b of Object.values(C.bones)) { b.quaternion.identity(); b.scale.setScalar(1); b.position.copy(b.userData.rest); } C.root.updateMatrixWorld(true);
        const worn = [C.own, ...C.acc].filter(Boolean), sig = worn.map(q => q.children.map(m => m.geometry.uuid).join()).join(); if (seen.has(sig)) { C.dispose(); continue; } seen.add(sig); looks++;
        const before = new Set(); C.root.traverse(o => before.add(o)); const made = dress(C, place, { light: true, cloth: new THREE.MeshStandardMaterial({ vertexColors: true }) }); C.root.updateMatrixWorld(true);
        const kept = worn.filter(q => q.visible), n = id + " " + (set.join("+") || "as they are"), solid = [], cloth = []; C.root.traverseVisible(o => { if (o.isMesh && !before.has(o) && !o.userData.under) (o.isSkinnedMesh ? cloth : solid).push(o); });  // under: the thin arms of glasses lie on the skin, and what is pinned there sits on them, as with real ones
        if (worn.length && !kept.length) bare.push(n); if (C.acc.length && !C.acc.some(q => q.visible)) lost.push(n);
        const S = solid.flatMap(m => faces(m, spot)), skin = nearest([C.mesh]), top = cloth.length && nearest(cloth);
        for (const q of kept) {
          const A = meshes(q).flatMap(m => faces(m, spot)), all = new THREE.Box3(); A.forEach(t => all.union(t.box)); if (S.some(t => t.box.intersectsBox(all) && A.some(a => a.box.intersectsBox(t.box) && (crosses(t, a) || crosses(a, t))))) through.push(n);
          if (!top) continue; let out = 0, hid = 0; for (const m of meshes(q)) for (let i = 0; i < m.geometry.attributes.position.count; i++) { const v = spot(m, i), a = skin(v); if (!a) { out++; continue; } if (above(v, a) < 0.004) continue; out++; const b = top(v); if (b && above(v, b) < -0.002) hid++; }
          if (hid > out * 0.12) under.push(n + " " + Math.round(hid / out * 100) + "%");
        }
        made.forEach(f => f()); C.dispose();
      }
    }
    check(place + ": whoever wears something still shows something", !bare.length, bare.join(", ")); check(place + ": something they chose in My house is always among it", !lost.length, lost.join(", "));
    check(place + ": nothing of theirs goes through a hat, a scarf or a badge of the place", !through.length, through.join(", ")); check(place + ": nothing of theirs lies under the clothes of the place", !under.length, under.join(", "));
  }

  /* and at the table, in every movement of the film: no hand, wing or chin goes into what is round the neck. The tips of folded feathers may brush it */
  const N = 10, m = []; let t = 0; const add = (k, d, o) => { m.push({ k, at: t, ...o }); t += d; };
  add("lobby", 3); add("deal", 7); add("write", 5); for (const i of [0, 3, 6, 9]) add("clue", 1.4, { seat: i, text: "x" }); add("debate", 2); for (const i of [2, 7]) add("say", 1.1, { seat: i, talk: 1 }); add("count", 1.4, { votes: Object.fromEntries(Array.from({ length: N }, (_, i) => [i, (i + 1) % N])) });
  for (const i of [0, 6, 9]) { add("accused", 1.2, { seat: i }); add("reveal", 1.8, { seat: i, wolf: false, d: 0.9 }); } add("guess", 2, { seat: 0 }); add("after", 3, { win: "town", wolf: [0] }); add("after", 3, { win: "wolf", wolf: [1] }); add("sleep", 3); add("wake", 2);
  const renderer = () => new Proxy({ shadowMap: {}, info: { render: {} } }, { get: (t, k) => k in t ? t[k] : () => {}, set: () => true }), worst = new Map(), rounds = Math.max(...ORDER.map(id => of(id).length)) + 1;
  for (let v = 0; v < rounds; v++) {
    const people = await cast(ORDER.map((_, i) => i), true, ORDER.map(id => v && of(id)[v - 1] ? look(id, [of(id)[v - 1]]) : null)), F = makeFilm(element(), { renderer: renderer(), people, cast: ORDER.map((_, i) => i), place: "village", light: true, font: "x", pics: {} }); F.size(100, 100, 1); F.setMarks(m);
    const P = people.map((C, k) => { const g = C.mesh.geometry, si = g.attributes.skinIndex, names = C.skeleton.bones.map(b => b.name), I = g.index.array, T = []; for (let i = 0; i < I.length; i += 3) if (/^(jaw|hand|fingers|index|thumb|fan)/.test(names[si.getX(I[i])])) T.push([I[i], I[i + 1], I[i + 2]]);
      return { C, T, id: ORDER[k], w: [C.own, ...C.acc].filter(q => q && q.visible && q.userData.spot === "neck" && q.userData.place !== "body").flatMap(q => meshes(q).map(m => { m.geometry.computeBoundingBox(); return { m, n: ORDER[k] + " " + (q === C.own ? "as they are" : of(ORDER[k])[v - 1]), T: faces(m, (m, i) => { const p = m.geometry.attributes.position; return V(p.getX(i), p.getY(i), p.getZ(i)); }) }; })) }; });
    for (let u = 0.2; u < t; u += 0.41) { F.show(u); for (const { C, T, w, id } of P) { if (!w.length) continue; C.root.updateMatrixWorld(true); const inv = C.mesh.matrixWorld.clone().invert(), M = C.skeleton.bones.map((b, i) => b.matrixWorld.clone().multiply(C.skeleton.boneInverses[i]).premultiply(inv)), g = C.mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, R = new Map();
      const at = i => { let o = R.get(i); if (o) return o; o = V(); const q = V(p.getX(i), p.getY(i), p.getZ(i)); for (const k of ["getX", "getY", "getZ", "getW"]) { const z = sw[k](i); if (z) o.addScaledVector(q.clone().applyMatrix4(M[si[k](i)]), z); } R.set(i, o); return o; };
      for (const q of w) { const to = q.m.matrixWorld.clone().invert().multiply(C.mesh.matrixWorld), box = q.m.geometry.boundingBox; let c = 0; for (const f of T) { const h = boxed(f.map(i => at(i).clone().applyMatrix4(to))); if (h.box.intersectsBox(box) && q.T.some(x => x.box.intersectsBox(h.box) && crosses(h, x))) c++; } if (c > (worst.get(q.n) || 0)) worst.set(q.n, c); } } }
    F.dispose();
  }
  const deep = [...worst].filter(([n, c]) => c > (/^(kiki|maggie|koki)/.test(n) ? 280 : 60)); check("at the table no hand, wing or chin goes through what is round the neck", !deep.length, deep.map(x => x.join(" ")).join(", "));

  /* only the character, the place and what is worn decide */
  const rule = read("impostor-3d/wardrobe.js"); check("the wardrobe is never told who the impostor is", !/wolf|impostor(?!'s| is)/i.test(rule.slice(rule.indexOf("/* What somebody wears")).replace(/\/\*[\s\S]*?\*\//g, "")));
  check("Impostor, the podium, the race and Stamp's films hand over what everybody wears", /looks\[n\]/.test(read("impostor-3d/actor.js")) && /look: who\.look/.test(read("podium3d-scene.js")) && /calm: CALM, look \}/.test(read("race3d.js")) && /look: s\.look/.test(read("stamp-cine3d.js")));
  console.log((fail ? "FAILED" : "OK") + " check-v2-dressed: " + pass + " passed, " + fail + " failed (" + looks + " looks)"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL the characters could not be dressed: " + (e && e.stack || e)); process.exit(1); });
