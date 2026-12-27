// stage "stamp": Stamp the Word's hall, ten people at their desks before the round and at the end, with their own things and with others
import { load, Look, T } from "./clip-kit.mjs"; import { looksOf } from "./clip-wear.mjs";
/* one model holds a desk and its stool: what lies before the desk's near edge is the stool, a soft one */
const cut = new Map(), halves = g => { if (cut.has(g)) return cut.get(g); const P = g.attributes.position, I = g.index ? g.index.array : [...Array(P.count).keys()], A = [], B = []; for (let i = 0; i < I.length; i += 3) (Math.max(P.getZ(I[i]), P.getZ(I[i + 1]), P.getZ(I[i + 2])) < .42 && Math.min(P.getZ(I[i]), P.getZ(I[i + 1]), P.getZ(I[i + 2])) < .33 ? B : A).push(I[i], I[i + 1], I[i + 2]);
  const own = L => { const o = new T.BufferGeometry(); o.setAttribute("position", P); o.setIndex(L); return o.toNonIndexed(); }, r = [["desk", own(A)], ["stool", own(B)]]; cut.set(g, r); return r; };
export const files = /^(characters3d|stamp-(cine3d|hall)|tests\/clip)/;
export const parts = async () => ["hall"];
export async function run(part, o = {}) {
  const C3 = await load("characters3d.js"), M = await load("stamp-cine3d.js"), av = Object.keys(C3.AVATAR_TO_CHARACTER), L = new Look(); L.sitting = true; L.name = (q, root) => { if (root) return ""; for (let p = q; p; p = p.parent) if (p.name) return p.name; return "hall"; };
  for (let v = 0; v < (o.quick ? 1 : 4); v++) { const people = []; for (const a of av) { const all = await looksOf(C3.AVATAR_TO_CHARACTER[a]), w = v ? all[(v * 2) % all.length] : []; people.push({ id: a, name: a, avatarId: a, me: a === "dolphin", look: w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null }); }
    globalThis.TPGL.renderer = (k, f) => f(document.createElement("canvas")); globalThis.__drawn = null; const F = await M.make({ people, character: C3.loadCharacter, lite: true, font: "x", rest: () => Promise.resolve() }); F.resize(390, 700); let say = "";
    /* desks with their stools are drawn as many of one kind (InstancedMesh), which clip-kit.mjs doesn't look into: here each stands for itself.
       Without this nobody saw that long feet came up through the top of the desk at the end (27 Dec 2026) */
    const own = new Map(), each = S => { const kinds = []; S.traverseVisible(q => { if (q.isInstancedMesh && !q.material.transparent && !own.has(q)) kinds.push(q); }); for (const q of kinds) { const b = q.geometry.boundingBox || (q.geometry.computeBoundingBox(), q.geometry.boundingBox); own.set(q, []); if (b.max.x - b.min.x < 1.2 || b.max.y - b.min.y < .5) continue; for (let i = 0; i < q.count; i++) { for (const [name, geo] of halves(q.geometry)) { const m = new T.Mesh(geo, new T.MeshBasicMaterial()); q.getMatrixAt(i, m.matrix); m.matrixAutoUpdate = false; m.name = name; q.parent.add(m); own.get(q).push(m); L[name] = (L[name] || 0) + 1; } } } };
    const see = (S, C) => { if (C && C.isPerspectiveCamera) { let n = 0; S.traverse(q => { if (q.isSkinnedMesh) n++; }); if (n) { each(S); L.scene(S, say); } } };
    for (const [f, from, to] of [["draw", M.T.hall, M.T.end], ["finale", 0, M.E.end]]) for (let e = from; e <= to; e += 100) { say = `${f === "draw" ? "before the round" : "at the end"}, ${(e / 1000).toFixed(1)} s`; globalThis.__drawn = e % (o.quick ? 800 : 400) ? null : see; F[f](e); } globalThis.__drawn = null; F.dispose(); }
  for (const n of ["desk", "stool"]) if (!L[n]) L.missing("the " + n + "s");
  return L;
}
