// stage "stamp": Stamp the Word's hall, ten people at their desks before the round and at the end, with their own things and with others
import { load, Look, under } from "./clip-kit.mjs"; import { looksOf } from "./clip-wear.mjs";
export const files = /^(characters3d|stamp-(cine3d|hall)|tests\/clip)/;
export const parts = async () => ["hall"];
export async function run(part, o = {}) {
  const C3 = await load("characters3d.js"), M = await load("stamp-cine3d.js"), av = Object.keys(C3.AVATAR_TO_CHARACTER), L = new Look(); L.sitting = true; L.name = (q, root) => { if (root) return ""; for (let p = q; p; p = p.parent) if (p.name) return p.name; return "hall"; };
  for (let v = 0; v < (o.quick ? 1 : 4); v++) { const people = []; for (const a of av) { const all = await looksOf(C3.AVATAR_TO_CHARACTER[a]), w = v ? all[(v * 2) % all.length] : []; people.push({ id: a, name: a, avatarId: a, me: a === "dolphin", look: w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null }); }
    globalThis.TPGL.renderer = (k, f) => f(document.createElement("canvas")); globalThis.__drawn = null; const F = await M.make({ people, character: C3.loadCharacter, lite: true, font: "x", rest: () => Promise.resolve() }); F.resize(390, 700); let say = "";
    const see = (S, C) => { if (C && C.isPerspectiveCamera) { let n = 0; S.traverse(q => { if (q.isSkinnedMesh) n++; }); if (n) L.scene(S, say); } };
    for (const [f, from, to] of [["draw", M.T.hall, M.T.end], ["finale", 0, M.E.end]]) for (let e = from; e <= to; e += 100) { say = `${f === "draw" ? "before the round" : "at the end"}, ${(e / 1000).toFixed(1)} s`; globalThis.__drawn = e % (o.quick ? 800 : 400) ? null : see; F[f](e); } globalThis.__drawn = null; F.dispose(); }
  return L;
}
