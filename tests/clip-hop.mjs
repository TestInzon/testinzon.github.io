// stage "hop": Roo and Wally on both hind legs (walk3d.js, bounds; the owner, 30 Dec 2026), creeping on five, soft hops, bounds, a sprint, bends and turning on the spot, with everything they can wear, alone and in every pair that sits close
import { load, Look, T } from "./clip-kit.mjs"; import { looksOf, own, pieces } from "./clip-wear.mjs";
export const files = /^(characters3d|shells\.js|walk3d\.js|tests\/clip)/;
export const parts = async () => ["roo", "wally"];
export async function run(id, o = {}) {
  const C3 = await load("characters3d.js"), W3 = await load("walk3d.js"), OWN = await own(), P = (await pieces()).MORE, L = new Look(), tag = new WeakMap(), looks = (await looksOf(id)).filter(w => !o.quick || w.length < 2); L.name = (q, root) => { for (let p = q; p && p !== root; p = p.parent) if (tag.has(p)) return tag.get(p); return ""; };
  for (const w of looks) { const look = w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null, C = await C3.loadCharacter(id, { detail: o.detail || "light", seed: "x", look, fur: false }), S = new T.Scene(); S.add(C.root); if (C.own) tag.set(C.own, "own"); OWN.wearing(id, look).acc.forEach((a, i) => tag.set(C.acc[i], `${(P[a.key] || {}).place || (P[a.key] || {}).spot} piece ${a.key}`));
    const G = W3.stride(C, false, () => {}); let x = 0, z = 0, q = 0, t = 0; C.step = () => G.wear(x, z, q); C.pose("stand", { instant: true });
    const go = (words, v, turn, sec, every) => { for (let i = 0, n = sec * 60; i < n; i++) { const dt = 1 / 60; t += dt; q += turn * dt; const a = Math.sin(q) * v, b = Math.cos(q) * v; x += a * dt; z += b * dt; G.step(dt, x, z, q, a, b, 0); C.root.position.set(x, 0, z); C.root.rotation.y = q; C.lookAt(null); C.update(dt, t); if (i < 40 || i % every) continue; L.flying = true; /* they leave the ground */ const say = `${w.join(" + ") || "own things"}, ${words}, ${(i / 60).toFixed(2)} s`, A = w.length > 1 ? L.together(S, say) : L.scene(S, say, { alone: true, feet: false }); if (w.length < 2) for (const p of A) { L.pieces(p, say); L.seats(p, say); } } };
    const e = w.length > 1 ? 13 : w.length ? 7 : 3; go("creeping on five", .5, 0, 1.4, e); if (w.length < 2) go("turning on the spot", 0, 2, 1.3, e); go("soft hops", 1.4, 0, 1.2, e); if (w.length < 2) go("bounds round a bend", 3.4, 2.2, 1.2, e); go("a sprint", 6, 0, 1.2, e); G.off(); }
  return L;
}
