// stage "bench": two on one bench, any two of the ten, with all they wear: nobody sits inside the other or the back of it (together-moves.js, room). The owner, 30 Dec 2026: "a double bench for someone to join"
import { load, Look, T } from "./clip-kit.mjs"; import { looksOf } from "./clip-wear.mjs";
export const files = /^(together3d|together-moves|characters3d|world-ground|tools\/painted\/road|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
/* the painted one (tools/painted/road.py) in plain boxes: three boards to sit on, two for the back, three frames */
export function benchOf(b) {
  const g = new T.Group(), W = b.half, put = (w, h, d, x, y, z, rx = 0, name = "bench") => { const m = new T.Mesh(new T.BoxGeometry(w, h, d, Math.ceil(w / .2), 2, 3).rotateX(rx), new T.MeshBasicMaterial()); m.name = name; m.position.set(x, y, z); g.add(m); };
  for (const z of [-.17, .02, .21]) put(W * 2, .065, .17, 0, .468, z); for (const [y, z] of [[.79, -.291], [.955, -.314]]) put(W * 2, .13, .055, 0, y, z, -.14, "back"); /* no tail goes through these: Paddy's did (30 Dec 2026) */
  for (const x of [.17 - W, 0, W - .17]) { put(.075, .43, .075, x, .215, .24); put(.075, 1.08, .075, x, .52, -.29); }
  g.position.set(b.at[0] - Math.sin(b.q) * .17, 0, b.at[1] - Math.cos(b.q) * .17); g.rotation.y = b.q; return g;
}
export async function run(part, o = {}) {
  const C3 = await load("characters3d.js"), ids = C3.CHARACTER_IDS, of = Object.fromEntries(Object.entries(C3.AVATAR_TO_CHARACTER).map(([a, c]) => [c, a])), L = new Look(); await load("together-core.js"); const { company } = await load("together3d.js"), { room } = await load("together-moves.js"), { bench } = await load("world-ground.js");
  L.name = (q, root) => root ? "" : /-coat$/.test(q.name) ? "" /* the fur as it is drawn from afar, the body itself once more */ : q.name || "ground"; L.flying = true; let now = 1e6; globalThis.TPGL.ready = async () => {}; const S = new T.Scene(), C = new T.PerspectiveCamera(44, 1, .1, 200), b = bench("b", [0, 0, 0]); C.position.set(0, 3, 6); S.add(benchOf(b));
  const wear = async id => { const L = await looksOf(id); return L[1] && L[1].length ? { acc: Object.fromEntries(L[1].map(k => ["a-" + k, "own"])) } : null; };
  for (const friend of o.quick ? ids.slice(0, 2) : ids.slice(ids.indexOf(part)) /* each pair once */) for (const dressed of o.quick ? [0] : [0, 1]) { const side = dressed ? -1 : 1;
    const G = company({ S, C, floor: { y: () => 0, clear: () => true }, ways: { near: (x, z) => [x, z], passes: () => true, route: (p, q, c, d) => [[c, d]] }, soft: true, round: true, camera: () => {}, speed: 1.6, clock: () => now }); let say = "", n = 0;
    const go = (words, s, on) => { say = `${part} and ${friend}, ${words}`; for (let t = 0; t < s; t += .05) { now += 50; G.step(.05); if (on && n++ % on === 0) L.scene(S, say, { feet: false }); } };
    await G.add("f1", { avatarId: of[friend], me: true, at: [side * .8, 1.4, 0], look: dressed ? await wear(friend) : null }); const f = G.me, a = room(b, f, []); if (!a || Math.abs(a.a) < .4) throw new Error("no room on an empty bench"); f.way = { k: "h", x: a.at[0], z: a.at[1], q: 0 }; f.x = a.at[0]; f.z = a.at[1]; f.q = 0; G.do("f1", "sit", now, { to: "50" }); go("the first sits", 1.2, 0);
    await G.add("me", { avatarId: of[part], me: true, at: [-side * .8, 1.5, 0], look: dressed ? await wear(part) : null }); const m = G.me, r = room(b, m, [f]); if (!r || r.by !== f) throw new Error(`no room for ${part} beside ${friend}`); if (Math.abs(r.a) > b.half - .1) throw new Error(`${part} sits on the very end beside ${friend}: ${r.a}`);
    m.x = r.at[0]; m.z = r.at[1]; m.q = 0; m.way = { k: "h", x: m.x, z: m.z, q: 0 }; G.do("me", "sit", now, { to: "50" }); go("sitting down", .5, 4); go("both on the bench", 2, 20); if (room(b, { x: 0, z: 2, w: m.w }, [f, m])) throw new Error("a third one finds room on it"); G.end();
  }
  return L;
}
