// stage "race": everybody in the seat of their own car as the race sits them down (race3d.js), both hands on the wheel, with everything they can wear
import { load, read, Look, T, under } from "./clip-kit.mjs"; import { looksOf } from "./clip-wear.mjs";
export const files = /^(characters3d|race3d|vehicles3d|models3d|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
export async function run(id, o = {}) {
  const C3 = await load("characters3d.js"), src = read("race3d.js"), M = await load(/models3d\.js(\?v=[\d.]+)?/.exec(src)[0]); globalThis.__raceCarsOnly = true; await load("race3d.js"); const R = globalThis.Race3D, av = Object.entries(C3.AVATAR_TO_CHARACTER).find(([, c]) => c === id)[0], L = new Look(); await R.built(av);
  const spec = (await M.model(id)).spec, S = new T.Scene(), g = R.parked(av, "", !o.light); S.add(g); L.sitting = true; L.name = (q, root) => root ? "" : "car";
  /* the same line as in race3d.js: where the driver sits. If it changes there, this has to follow */
  const m = /c\.root\.scale\.setScalar\(k\); c\.root\.rotation\.y = Math\.PI \/ 2; c\.root\.position\.set\((-?[\d.]+), (-?[\d.]+), 0\)/.exec(src), r = /rider\.position\.set\(([\d.]+), sp\.cy - ([\d.]+), 0\)/.exec(src); if (!m || !r) throw new Error("race3d.js seats its drivers in another way now: tests/clip-race.mjs has to follow");
  for (const w of (await looksOf(id)).filter(w => !o.quick || w.length < 2)) { const C = await C3.loadCharacter(id, { detail: "light", seed: "x", look: w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null }), h = C.info; C.root.scale.setScalar(2.05 / (h.head.top - (h.sitDrop ?? .16))); C.root.rotation.y = Math.PI / 2; C.root.position.set(+m[1] + +r[1], spec.cy - +r[2] + +m[2], 0); S.add(C.root); C.pose("drive", { instant: true }).hold(g.userData.holds); if (C.bones.tail1) C.bones.tail1.scale.setScalar(R.TAIL);
    let t = 0; for (const f of w.length ? ["smile"] : ["smile", "excited", "laughing", "determined"]) { if (C3.EXPRESSIONS[f]) C.express(f, { instant: true }); for (let i = 0; i < 8; i++) { C.lookAt(i % 4 === 2 ? new T.Vector3(3, 1.6, i < 4 ? 4 : -4) : null); for (let k = 0; k < 3; k++) C.update(.08, t += .08); L.scene(S, `in the car, ${w.join(" + ") || "own things"}`); } } C.root.removeFromParent(); C.dispose(); }
  return L;
}
