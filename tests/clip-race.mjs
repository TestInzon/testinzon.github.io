// stage "race": everybody in the seat of their own car as the race sits them down (race3d.js), both hands on the wheel, with everything they can wear
import { load, read, Look, T, under } from "./clip-kit.mjs"; import { looksOf } from "./clip-wear.mjs";
export const files = /^(characters3d|race3d|vehicles3d|models3d|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
export async function run(id, o = {}) {
  const C3 = await load("characters3d.js"), src = read("race3d.js"), M = await load(/models3d\.js(\?v=[\d.]+)?/.exec(src)[0]); globalThis.__raceCarsOnly = true; await load("race3d.js"); const R = globalThis.Race3D, av = Object.entries(C3.AVATAR_TO_CHARACTER).find(([, c]) => c === id)[0], L = new Look(); await R.built(av);
  const spec = (await M.model(id)).spec, S = new T.Scene(), g = R.parked(av, "", !o.light); S.add(g); L.sitting = true; L.name = (q, root) => root ? "" : "car";
  /* the same line as in race3d.js: where the driver sits. If it changes there, this has to follow */
  const m = /c\.root\.scale\.setScalar\(k\); c\.root\.rotation\.y = Math\.PI \/ 2; c\.root\.position\.set\((-?[\d.]+), (-?[\d.]+), 0\)/.exec(src), r = /rider\.position\.set\(([\d.]+), sp\.cy - ([\d.]+), 0\)/.exec(src); if (!m || !r) throw new Error("race3d.js seats its drivers in another way now: tests/clip-race.mjs has to follow");
  for (const w of (await looksOf(id)).filter(w => !o.quick || w.length < 2)) { const C = await C3.loadCharacter(id, { detail: "light", seed: "x", look: w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null }), h = C.info; C.root.scale.setScalar(2.05 / ((h.tall ?? h.head.top) - (h.sitDrop ?? .16))); C.root.rotation.y = Math.PI / 2; C.root.position.set(+m[1], +m[2], 0); const seat = new T.Group(); seat.position.set(+r[1], spec.cy - +r[2], 0); S.add(seat); seat.add(C.root);   // in the seat's own group, as in the race: tuck() says where somebody sits from there, and without it all ten hung forty centimetres under their seat here (2 Jan 2027)
    C.pose("drive", { instant: true }).hold(g.userData.holds); R.tuck(C);
    let t = 0; for (const f of w.length ? ["smile"] : ["smile", "excited", "laughing", "determined"]) { if (C3.EXPRESSIONS[f]) C.express(f, { instant: true }); for (let i = 0; i < 8; i++) { C.lookAt(i % 4 === 2 ? new T.Vector3(3, 1.6, i < 4 ? 4 : -4) : null); for (let k = 0; k < 3; k++) C.update(.08, t += .08); L.scene(S, `in the car, ${w.join(" + ") || "own things"}`); }
      if (!w.length && f === "smile") for (const [k, [deep, at]] of shows(C, g)) L.put(id, k + " outside", "the car", deep, at, "in the car, seen from outside"); } seat.removeFromParent(); C.dispose(); }
  return L;
}
/* what is under the rim has to stay inside the car: a foot or a tail that comes out through its side or its floor lies "in the car" for a measure of
   depth, so it is asked another way: is the car's skin between a point and the seat? */
/* all triangles of the car seen along one axis, in squares of five centimetres: at(point) gives where that line meets the car */
function along(tris, ax, U, W) {
  const C = .05, B = new Map(); tris.forEach((t, n) => { const lo = (k) => Math.floor(Math.min(t[k], t[3 + k], t[6 + k]) / C), hi = (k) => Math.floor(Math.max(t[k], t[3 + k], t[6 + k]) / C); for (let a = lo(U); a <= hi(U); a++) for (let b = lo(W); b <= hi(W); b++) { const k = a * 4096 + b; (B.get(k) || B.set(k, []).get(k)).push(n); } });
  return p => { const L = [], u = p[U], w = p[W]; for (const n of B.get(Math.floor(u / C) * 4096 + Math.floor(w / C)) || []) { const t = tris[n], x1 = t[3 + U] - t[U], y1 = t[3 + W] - t[W], x2 = t[6 + U] - t[U], y2 = t[6 + W] - t[W], d = x1 * y2 - x2 * y1; if (Math.abs(d) < 1e-12) continue; const a = ((u - t[U]) * y2 - x2 * (w - t[W])) / d, b = (x1 * (w - t[W]) - (u - t[U]) * y1) / d; if (a >= 0 && b >= 0 && a + b <= 1) L.push([t[ax] + a * (t[3 + ax] - t[ax]) + b * (t[6 + ax] - t[ax]), ax === 1 ? -d : d]); } return L; };
}
export function shows(who, car) {
  const tris = [], v = new T.Vector3(); car.updateMatrixWorld(true); car.traverse(m => { if (!m.isMesh || !m.visible || m.isInstancedMesh || under(m, car.userData.holds.L.parent)) return; /* not the wheel and its column */ const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const t = []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); t.push(v.x, v.y, v.z); } tris.push(t); } });
  const Z = along(tris, 2, 0, 1), Y = along(tris, 1, 0, 2), G = who.mesh.geometry.attributes, N = who.skeleton.bones.map(b => b.name), worst = new Map();
  for (let i = 0; i < G.position.count; i++) { let q = 0; for (let j = 1; j < 4; j++) if (G.skinWeight.getComponent(i, j) > G.skinWeight.getComponent(i, q)) q = j; const n = N[G.skinIndex.getComponent(i, q)]; if (!/^(leg|foot|tail|hips)/.test(n)) continue;
    who.mesh.getVertexPosition(i, v); v.applyMatrix4(who.mesh.matrixWorld); const p = v.toArray(), s = Math.sign(p[2]) || 1, me = p[2] * s; let deep = 0;
    /* out: the next skin towards the seat turns its face to the point, and none further out turns its back to it (a mirror or a mudguard out there turns its face) */
    const out = (L, h, all) => { const a = L.filter(q => q[0] < h).sort((u, w) => w[0] - u[0])[0], b = L.filter(q => q[0] >= h).sort((u, w) => u[0] - w[0])[0]; return a && a[1] > 0 && !(all ? L.some(q => q[0] >= h && q[1] > 0) : b && b[1] > 0) ? h - a[0] : 0; };
    deep = Math.max(out(Z(p).map(q => [q[0] * s, q[1] * s]).filter(q => q[0] > 0), me), out(Y(p).map(q => [-q[0], -q[1]]), -p[1], true));   // (under a dashboard there is still the car's floor)
    const k = n.replace(/[LR12]$/, ""); if (deep > (worst.get(k) || [0])[0]) worst.set(k, [deep, p]); }
  return worst;
}
