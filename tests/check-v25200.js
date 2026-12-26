// check-v25200 — v2.520.0 · what goes round a neck lies above the arms, a hat leaves fin and ears alone, and a monocle has its chain.
// The owner, 26 Dec 2026: "finn's hat here is clipping through his top fin. his necklace also doesn't look like a necklace if it's under both his
// arms", "Kiki's bow is also under both his wings", "monocles typically have a string or chain dangling from it". All ten characters, undressed
// and in Impostor's seven places, with their own pieces and with every accessory for head and neck.   node tests/check-v25200.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b), text: async () => b.toString() }; };
const PLACES = ["study", "village", "library", "lodge", "train", "camp", "bridge"];
const NECK = { lumi: ["turtle-garland"], koki: ["cockatoo-binoculars"], kiki: ["kookaburra-flyscarf", "kookaburra-bell"], roo: ["kangaroo-bandana"], wally: ["wallaby-daisy"], maggie: ["magpie-scarf"], finn: ["dolphin-necklace", "dolphin-ring"] };
const HEAD = { wommy: ["wombat-cap", "wombat-lamp"], lumi: ["turtle-sunhat"], koda: ["koala-crown", "koala-beanie"], paddy: ["platypus-boater", "platypus-lily"], roo: ["kangaroo-bushhat"], wally: ["wallaby-bottlebrush"], maggie: ["magpie-paperhat"] };
(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href), T = await load("vendor/three-0.160.0.module.min.js"), C3 = await load("characters3d.js"), W = await load("impostor-3d/wardrobe.js"), V = (x, y, z) => new T.Vector3(x, y, z);
  for (const p of PLACES) W.WEAR[p] = (await load("impostor-3d/place-" + p + ".js")).default.wear;
  const e1 = V(), e2 = V(), d = V(), h = V(), s = V(), w = V(), box = t => new T.Box3().setFromPoints(t), low = t => Math.min(t[0].y, t[1].y, t[2].y), top = t => Math.max(t[0].y, t[1].y, t[2].y);
  const hit = (p, q, [a, b, c]) => { e1.subVectors(b, a); e2.subVectors(c, a); d.subVectors(q, p); h.crossVectors(d, e2); const k = e1.dot(h); if (Math.abs(k) < 1e-13) return false; const f = 1 / k; s.subVectors(p, a); const u = f * s.dot(h); if (u < 0 || u > 1) return false; w.crossVectors(s, e1); const v = f * d.dot(w); if (v < 0 || u + v > 1) return false; const t = f * e2.dot(w); return t >= 0 && t <= 1; };
  const points = o => { const L = []; o.traverseVisible(m => { if (!m.isMesh || m.isSkinnedMesh) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) L.push(V(0, 0, 0).fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)); }); return L; };
  const tris = o => { const L = []; o.traverseVisible(m => { if (!m.isMesh || m.isSkinnedMesh) return; const g = m.geometry, P = g.attributes.position, I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i), p = Array.from({ length: P.count }, (_, i) => V(0, 0, 0).fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)); for (let i = 0; i < I.length; i += 3) L.push([p[I[i]], p[I[i + 1]], p[I[i + 2]]]); }); return L; };
  /* the skin as it stands in this pose: [bone, triangle] */
  const skin = (C, want) => { const g = C.mesh.geometry, P = g.attributes.position, S = g.attributes.skinIndex, I = g.index.array, N = C.skeleton.bones.map(b => b.name), at = new Map(), L = []; C.root.updateMatrixWorld(true); C.skeleton.update(); const p = i => { let v = at.get(i); if (!v) { v = V(0, 0, 0).fromBufferAttribute(P, i); C.mesh.applyBoneTransform(i, v); at.set(i, v.applyMatrix4(C.mesh.matrixWorld)); } return v; }; for (let i = 0; i < I.length; i += 3) { const q = [I[i], I[i + 1], I[i + 2]]; if (q.filter(j => want.test(N[S.getX(j)])).length > 1) L.push([N[S.getX(q[0])], q.map(p)]); } return L; };
  const get = async (id, acc, place, detail = "light") => { const C = await C3.loadCharacter(id, { detail, seed: "x", look: acc ? { acc: { ["a-" + acc]: "own" } } : null }); C.root.updateMatrixWorld(true); C.had = new Set([...C.bones.chest.children, ...C.bones.head.children]); if (place !== "-") W.dress(C, place, { cloth: new T.MeshStandardMaterial(), light: detail === "light" }); C.root.updateMatrixWorld(true); return C; };
  const ARM = /^(arm|fore|hand|fan)/;

  /* 1. round the neck: whoever stands, sits or hangs their head shows the band over both arms, from the side too. Looked at every ten degrees between
        front and back: the upper edge may not lie behind an arm in two directions side by side */
  let bands = 0;
  for (const id of C3.CHARACTER_IDS) for (const acc of [null, ...(NECK[id] || [])]) for (const place of ["-", ...PLACES]) {
    const C = await get(id, acc, place), L = [...[C.own, ...C.acc].filter(q => q && q.visible && q.userData.spot === "neck"), ...C.bones.chest.children.filter(o => !C.had.has(o) && !o.isBone && o.visible)]; if (!L.length) continue;
    for (const pose of ["stand", "sit", "droop"]) {
      C.pose(pose, { instant: true }); for (let k = 0; k < 8; k++) C.update(.05, .2 + k * .01); const A = skin(C, ARM).map(x => x[1]), z = C.bones.chest.getWorldPosition(V(0, 0, 0)).z;
      for (const o of L) { const S = new Map(); for (const v of points(o)) { const a = ((Math.round(Math.atan2(v.x, v.z - z) / Math.PI * 18) % 36) + 36) % 36; S.has(a) ? S.get(a).push(v) : S.set(a, [v]); } if (S.size < 30) continue; bands++;
        const under = a => { const l = S.get(a); if (!l) return false; const y = Math.max(...l.map(v => v.y)); return l.filter(v => v.y > y - .03).every(v => { const n = V(v.x, 0, v.z - z).normalize(), p = v.clone().addScaledVector(n, .004), q = v.clone().add(n); return A.some(t => low(t) <= v.y && top(t) >= v.y && hit(p, q, t)); }); }, bad = [6, 7, 8, 9, 10, 11, 12, 24, 25, 26, 27, 28, 29, 30].filter(under);
        check(`${id}, ${acc || "own things"}, ${place}, ${pose}: what goes round the neck lies above the arms (${bad.map(a => a * 10 + "°").join()})`, !bad.some(a => bad.includes(a + 1))); }
    } }
  check("bands and scarves were found (" + bands + ")", bands > 100);

  /* 2. the shell necklace hangs as a necklace: a V on a cord, the largest shell in the middle and lowest, small ones higher at the sides */
  { const C = await get("finn", "dolphin-necklace", "-", "full"), P = C.acc.flatMap(points), z = .02, low_ = deg => Math.min(...P.filter(v => Math.abs(Math.abs(Math.atan2(v.x, v.z - z) * 180 / Math.PI) - deg) < 6).map(v => v.y)); check("Finn's necklace is a V, not a row across the chest", low_(24) - low_(0) > .04 && low_(43) - low_(24) > .03 && low_(80) - low_(0) > .2); }

  /* 3. hats: over Finn's fin nothing of a hat lies inside the skin; no hat cuts an ear further out than its root */
  let hats = 0;
  for (const detail of ["light", "full"]) for (const place of PLACES) { const C = await get("finn", null, place, detail), P = C.bones.head.children.filter(o => !C.had.has(o) && !o.isBone && o.visible).flatMap(points); if (P.length > 500) hats++; const bad = P.filter(v => { if (Math.abs(v.x) > .07 || v.z > -.14 || v.z < -.45) return false; const t = W.leaves({ C }, V(v.x, 1.4, v.z), V(0, 1, 0)); return t !== null && v.y < 1.4 + t; }); check(`Finn, ${place}, ${detail}: the hat is clear of the fin (${bad.length} of ${P.length} points in it)`, !bad.length); }
  check("Finn wears a hat in most places", hats >= 12);
  for (const id of C3.CHARACTER_IDS) for (const [acc, place] of [...PLACES.map(p => [null, p]), ...(HEAD[id] || []).map(a => [a, "-"])]) {
    const C = await get(id, acc, place), E = skin(C, /^ear/).map(x => x[1]); if (!E.length) continue; const B = E.map(box), X = E.flat().map(v => Math.abs(v.x)), x0 = Math.min(...X), x1 = Math.max(...X); let far = 0;
    for (const o of C.bones.head.children) if (!o.isBone && o.visible) for (const t of tris(o)) { const b = box(t); for (let j = 0; j < E.length; j++) if (B[j].intersectsBox(b) && [0, 1, 2].some(e => hit(t[e], t[(e + 1) % 3], E[j]) || hit(E[j][e], E[j][(e + 1) % 3], t))) far = Math.max(far, (Math.min(...E[j].map(v => Math.abs(v.x))) - x0) / (x1 - x0)); }
    check(`${id}, ${acc || "own things"}, ${place}: nothing on the head cuts through an ear (${far.toFixed(2)} of its width)`, far < .52); }

  /* 4. a monocle hangs on a chain: from the ring to the coat, outside of the skin and of whatever is round the neck, and it swings and comes to rest */
  const BODY = /^(head|jaw|neck|chest|hips|root)$/, wears = []; for (const p of PLACES) for (const id of Object.keys(W.WEAR[p])) if (/\bmonocle\(T/.test(String(W.WEAR[p][id]))) wears.push([id, p]); check("somebody wears a monocle", wears.length >= 2);
  for (const [id, place] of wears) for (const detail of ["light", "full"]) for (const acc of [null, ...NECK[id]]) {
    const C = await get(id, acc, place, detail), m = C.root.children.find(o => o.name === "chain"), n = `${id}, ${place}, ${detail}, ${acc || "own things"}`; check(n + ": the monocle has a chain", !!m); if (!m) continue; const P = m.geometry.attributes.position, R = P.count / (m.geometry.parameters.tubularSegments + 1); check(n + ": it costs little (" + m.geometry.index.count / 3 + " triangles)", m.geometry.index.count / 3 <= (detail === "light" ? 900 : 2000));
    const line = () => { C.root.updateMatrixWorld(true); m.skeleton.update(); const L = []; for (let i = 0; i < P.count; i += R) { const c = V(0, 0, 0); for (let j = 0; j < R - 1; j++) { const v = V(0, 0, 0).fromBufferAttribute(P, i + j); m.applyBoneTransform(i + j, v); c.add(v.applyMatrix4(m.matrixWorld)); } L.push(c.divideScalar(R - 1)); } return L; };
    { const l = line(); check(n + ": it hangs from the eye down to the coat", l[0].y - l[l.length - 1].y > .35 && Math.min(...l.map(v => v.y)) < l[l.length - 1].y); }
    if (detail === "full") continue;
    for (const pose of ["stand", "sit", "talk", "point", "present", "think", "clap", "cheer"]) for (const look of [null, V(-3, 1.2, 2), V(3, 1.2, 2), V(0, .2, 2)]) { if (acc && look) continue; C.pose(pose, { instant: true }); C.lookAt(look); for (let k = 0; k < 25; k++) { C.update(.05, 1 + k * .05); if (k > 20) line(); } const l = line(), S = [...skin(C, BODY), ...[C.own, ...C.acc].filter(q => q && q.visible && q.userData.spot === "neck").flatMap(tris).map(t => ["neck piece", t])], bad = new Set(); for (const [b, t] of S) { const B = box(t); for (let i = 1; i < l.length; i++) if (box([l[i - 1], l[i]]).intersectsBox(B) && hit(l[i - 1], l[i], t)) bad.add(b); } check(`${n}, ${pose}${look ? ", looking to " + look.toArray().join("/") : ""}: the chain stays outside (${[...bad].join()})`, !bad.size); }
    const sway = C.bones.chest.children.find(o => o.name === "chain"); C.pose("stand", { instant: true }); C.lookAt(null); let t = 50; const run = k => { let most = 0; for (; k > 0; k--) { C.update(1 / 60, t += 1 / 60); C.root.updateMatrixWorld(true); m.skeleton.update(); most = Math.max(most, sway.position.length()); } return most; }; run(240); C.root.position.x += .15; const most = run(30); C.root.position.x += 0; check(n + ": it swings after a move (" + most.toFixed(3) + ")", most > .01 && most <= .056); run(240); check(n + ": and comes to rest", run(30) < .02); }

  /* 5. what hangs before a chest hangs on something */
  check("camera and field glasses have their strap", /T\.hung\(/.test(String(W.WEAR.bridge.lumi)) && /T\.hung\(/.test(String(W.WEAR.camp.koki)));
  console.log((fail ? "FAILED" : "OK") + " check-v25200: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
