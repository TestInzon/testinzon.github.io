// stage "stamp": Stamp the Word's hall, ten people at their desks before the round and at the end, with their own things and with others
import { load, Look, singles, boxOf } from "./clip-kit.mjs"; import { looksOf, pieces } from "./clip-wear.mjs";
export const files = /^(characters3d|stamp-(cine3d|hall)|tests\/clip)/;
export const parts = async () => ["hall"];
export async function run(part, o = {}) {
  const C3 = await load("characters3d.js"), M = await load("stamp-cine3d.js"), av = Object.keys(C3.AVATAR_TO_CHARACTER), L = new Look(), OWN = await pieces(), tag = new WeakMap(); L.sitting = true; L.name = (q, root) => { if (root) { for (let p = q; p && p !== root; p = p.parent) if (tag.has(p)) return tag.get(p); return ""; } for (let p = q; p; p = p.parent) if (p.name) return p.name; return "hall"; };
  /* each thing somebody wears by its name: until 30 Dec 2026 a cape in the stool was called "body in stool", and it read as if Koda sank into it */
  const dressed = async (id, how) => { const c = await C3.loadCharacter(id, how), k = C3.AVATAR_TO_CHARACTER[id] || id; if (c.own) tag.set(c.own, "own"); OWN.wearing(k, how.look).acc.forEach((a, i) => { const m = OWN.MORE[a.key] || {}; if (c.acc[i]) tag.set(c.acc[i], `${m.place || m.spot} piece ${a.key}`); }); return c; };
  for (let v = 0; v < (o.quick ? 1 : 4); v++) { const people = []; for (const a of av) { const all = await looksOf(C3.AVATAR_TO_CHARACTER[a]), w = v ? all[(v * 2) % all.length] : []; people.push({ id: a, name: a, avatarId: a, me: a === "dolphin", look: w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null }); }
    globalThis.TPGL.renderer = (k, f) => f(document.createElement("canvas")); globalThis.__drawn = null; const F = await M.make({ people, character: dressed, lite: true, font: "x", rest: () => Promise.resolve() }); F.resize(390, 700); let say = "";
    /* desks and stools: without them nobody saw that long feet came up through the top of the desk at the end (27 Dec 2026) */
    let stools = []; const seat = (await load("stamp-hall.js")).DESK.seat, each = S => { const D = singles(S, /^(desk|stool)$/); stools = D.filter(m => m.name === "stool"); for (const m of D) L[m.name] = 1; /* nothing of the desk went along with the stool: its carved front did for an hour (30 Dec 2026) */ if (stools.some(m => { const [lo, hi] = boxOf(m); return Math.max(hi[0] - lo[0], hi[2] - lo[2]) > .9; })) L.missing("a stool of its own: a part of the desk is on it"); };
    const still = a => { const q = F.actors().find(q => q.c.root === a.root); return q && q.g.position.y - q.s.y - q.s.lift - seat < .004 && Math.abs(q.g.rotation.z) < .02; };      // not while they hop for joy
    const see = (S, C) => { if (C && C.isPerspectiveCamera) { let n = 0; S.traverse(q => { if (q.isSkinnedMesh) n++; }); if (n) { each(S); const A = L.scene(S, say); for (const a of A) if (still(a)) { L.sits(a, stools, "the stool", say); L.sitters = (L.sitters || new Set()).add(a.id); } } } };
    for (const [f, from, to] of [["draw", M.T.hall, M.T.end], ["finale", 0, M.E.end]]) for (let e = from; e <= to; e += 100) { say = `${f === "draw" ? "before the round" : "at the end"}, ${(e / 1000).toFixed(1)} s`; globalThis.__drawn = e % (o.quick ? 800 : 400) ? null : see; F[f](e); } globalThis.__drawn = null; F.dispose(); }
  if (!L.sitters || L.sitters.size < 10) L.missing("how everybody sits");
  for (const n of ["desk", "stool"]) if (!L[n]) L.missing("the " + n + "s");
  return L;
}
