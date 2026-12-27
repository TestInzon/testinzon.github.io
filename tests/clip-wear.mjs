// stage "wear": ten characters, everything they can wear, alone and in every allowed pair, in every pose and every face, in movement
import { load, Look, T } from "./clip-kit.mjs";
export const files = /^(characters3d|shells\.js|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
export async function run(id, o = {}) {
  const C3 = await load("characters3d.js"), OWN = await pieces(), looks = (await looksOf(id)).filter(w => !o.quick || w.length < 2), P = OWN.MORE;
  const L = new Look(), tag = new WeakMap(); L.name = (q, root) => { for (let p = q; p && p !== root; p = p.parent) if (tag.has(p)) return tag.get(p); return ""; };
  for (const w of looks) { const look = w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null, C = await C3.loadCharacter(id, { detail: o.detail || "light", seed: "x", look, fur: false }), S = new T.Scene(); S.add(C.root); if (C.own) tag.set(C.own, "own"); OWN.wearing(id, look).acc.forEach((a, i) => tag.set(C.acc[i], `${(P[a.key] || {}).place || (P[a.key] || {}).spot} piece ${a.key}`));
    for (const pose of Object.keys(C3.POSES)) { C.pose("stand", { instant: true }); C.update(.05, 1); C.pose(pose); if (pose === "talk") C.talk(true); let t = 1; const faces = pose === "stand" ? Object.keys(C3.EXPRESSIONS) : [""], few = o.quick || w.length > 1, n = pose === "stand" ? few ? 1 : 3 : few ? 5 : 14; L.flying = /jump|sit|drive|fly|cheer/.test(pose);
      for (const f of faces) { if (f) C.express(f, { instant: true }); for (let i = 0; i < n; i++) { C.lookAt(i % 4 === 3 ? new T.Vector3(i % 8 === 3 ? 3 : -3, 1.5, 3) : null); C.update(few ? .26 : .1, t += few ? .26 : .1); const A = L.scene(S, () => 0, { alone: true }); if (w.length < 2 && i % 2 === 0) for (const p of A) L.seats(p, () => 0); for (const q of L.found.values()) if (q.say && typeof q.say === "function") q.say = `${w.join(" + ") || "own things"}, ${pose}${f ? " " + f : ""}, ${(t - 1).toFixed(1)} s`; } }
      C.talk(false); C.express("smile", { instant: true }); } }
  return L;
}
let all = null, O = null; export const own = async () => { if (O) return O; const s = (await import("./clip-kit.mjs")).read("characters3d.js"), f = /characters3d-own\.js(\?v=\d+)?/.exec(s)[0]; return O = await load(f); };
export const pieces = async () => { const O = await own(); await O.needs({ acc: { x: 1 } }); if (!all) { all = { ...O.MORE }; const f = /characters3d-wear\.js(\?v=\d+)?/.exec((await import("./clip-kit.mjs")).read("characters3d-own.js")); if (f) for (const [k, place] of Object.entries((await load(f[0])).LIST)) all[k] = { ...all[k], place }; } return { ...O, MORE: all }; };      // the drawn ones, and those built in Blender
/* everything somebody can wear: nothing, each piece, each allowed pair */
export async function looksOf(id) { const C3 = await load("characters3d.js"), M = (await pieces()).MORE, av = Object.entries(C3.AVATAR_TO_CHARACTER).find(([, c]) => c === id)[0], acc = Object.keys(M).filter(k => k.startsWith(av + "-")), L = [[]]; for (const a of acc) L.push([a]); for (const a of acc) for (const b of acc) if (a < b && (M[a].place || M[a].spot) !== (M[b].place || M[b].spot)) L.push([a, b]); return L; }
