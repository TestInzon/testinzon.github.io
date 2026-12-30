// stage "helper": the helper of the new world (helper3d.js) beside its player: each of the ten with the lantern, walking, waving, talking, dancing,
// cheering, in the photo and at the high five; the lantern against both of them, wherever it hangs, swings or stands
import { load, Look, T } from "./clip-kit.mjs"; import { looksOf } from "./clip-wear.mjs";
export const files = /^(helper3d|helper-core|together3d|together-moves|walk3d|world-ground|characters3d|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
export async function run(part, o = {}) {
  const C3 = await load("characters3d.js"), ids = C3.CHARACTER_IDS, of = Object.fromEntries(Object.entries(C3.AVATAR_TO_CHARACTER).map(([a, c]) => [c, a])), L = new Look(); await load("together-core.js"); const { company } = await load("together3d.js"), { helpers } = await load("helper3d.js");
  L.name = (q, root) => root ? "" : q.name || "ground"; L.flying = true; let say = "", now = 1e6; globalThis.TPGL.ready = async () => {};
  const S = new T.Scene(), C = new T.PerspectiveCamera(44, 1, .1, 200), way = (a, b, c, d) => [[a, b], [c, d]]; C.position.set(0, 3, 6); const flat = new T.Mesh(new T.PlaneGeometry(80, 80, 8, 8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial()); flat.name = "ground"; S.add(flat);
  const { bench: seat_ } = await load("world-ground.js"), { benchOf } = await import("./clip-bench.mjs"), seat = seat_("b", [5, 4.83, 0]), bench = benchOf(seat);
  const map = { free: (x, z) => !(bench.parent && Math.abs(x - 5) < 1.6 && z > 4.4 && z < 5.2), height: () => 0, way }, floor = { y: () => 0, clear: () => true }, G = company({ S, C, floor, ways: { near: (x, z) => [x, z], passes: () => true, route: (a, b, c, d) => [[c, d]] }, soft: true, round: true, camera: () => {}, speed: 1.6, clock: () => now });
  const all = await looksOf(part), looks = o.quick ? [null] : [null, all[1]], every = o.quick ? 8 : 5; let day = 0, shot = null;
  for (const [v] of looks.entries()) {
    const friend = ids[(ids.indexOf(part) + 3 + v * 3) % 10], w = looks[v]; await G.add("me", { avatarId: of[friend], me: true, at: [0, 0, 0], look: w && w.length ? { acc: Object.fromEntries((await looksOf(friend))[1].map(k => ["a-" + k, "own"])) } : null });
    const H = helpers({ G, S, C, view: C, map, near: () => true, passes: () => true, doors: [], benches: [seat], put: (m, x, y, z, q, lean) => { m.position.set(x, y, z); m.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), q || 0); if (lean) m.quaternion.multiply(lean); }, show: (x, y, z, p) => p.set(x, y, z), tall: () => 0, eye: () => [0, 3, 6], aim: () => [0, 1, 0], words() {}, place: "none", day: () => day, clock: () => now, lang: () => "en", shot: () => shot });
    await H.call("me", of[part], { quiet: true }); const h = H.all.get("me"); if (!h || !h.p) throw new Error("no helper"); let n = 0;
    /* the lantern is in the hand or on the ground, never in the air: how far its ring is from the hand's skin, how far its foot is from the ground */
    const held = (a, h) => { const q = h.lamp.g.position; if (h.lay > 0 && h.lay < 1) return; if (h.down) { const gap = Math.abs(q.y - .296); L.put(part, "lantern", "air under it", gap, q.toArray(), say); if (!h.lamp.shade.visible) L.put(part, "lantern", "no shade under it", 1, q.toArray(), say); return; } let d = 9; for (let i = 0; i < 12; i++) { const n = a.s.tree.near(q.x + Math.sin(i / 1.91) * .03, q.y - .028 + Math.cos(i / 1.91) * .036, q.z, .4); if (n) d = Math.min(d, n.d); } L.put(part, "lantern", "off the hand", d, q.toArray(), say); };
    const go = (words, s, f) => { say = `${part} beside ${friend}, ${words}`; for (let t = 0; t < s; t += .05) { now += 50; if (f) f(t); H.step(.05); G.step(.05); H.draw(.05); if (n++ % every === 0) held(L.scene(S, say, { feet: false }).find(a => a.id === part && a.root === h.p.w.root), h); } };
    const walk = (words, x, z, s) => { G.to(x, z); go(words, s); };
    go("standing", 2); h.act("wave", 1700); go("waving", 1.8); h.act("talk", 2000); go("saying something", 2.1); walk("walking off", 3, 5, 3.2); walk("walking back", -4, -3, 4); walk("turning round", -4, 2, 2.2); go("standing again", 1.4);
    for (const d of ["dance", "cheer"]) { G.do("me", d, now); go(d, d === "dance" ? 6 : 2.6); G.stop("me"); go("after " + d, 1); }
    shot = { yaw: 0 }; go("into the photo", 2); G.do("me", "pose", now + 1000, { k: 0, n: 2 }); go("in the photo", 2.4); shot = null; G.stop("me"); go("after the photo", 1.2);
h.high(); go("the high five", 4.4); go("after the high five", 1.4);
    /* "sit with me": on the grass at their side, then on a bench, each at one end of it */
    G.do("me", "sit", now, { to: "0" }); go("sitting down beside", 4.5); if (!h.job || !h.job.on_ || h.p.what !== "sit") throw new Error("it doesn't sit beside its player"); go("sitting beside", 1.5); G.stop("me"); go("up again", 1); if (h.job) throw new Error("it doesn't get up");
    G.to(5, 7); go("round to the front", 4); h.B.put(6.5, 7.2, 0); go("in front of it", .6); S.add(bench); go("to the bench", 4); { const at = H.place(seat); if (Math.hypot(at[0] - seat.at[0], at[1] - seat.at[1]) < .3) throw new Error("no room is left on the bench"); const T_ = G.seat(...at, seat.q); go("onto the bench", T_ + .3); G.do("me", "sit", now, { to: "49" }); go("sitting down on the bench", 5.5); if (!h.job || !h.job.on_ || h.job.sit.h !== 49) throw new Error("it isn't on the bench"); go("on the bench", 1.5); G.stop("me"); go("standing up from the bench", .8); G.to(5, 9); go("off the bench", 2.5); if (h.job) throw new Error("it stays on the bench"); } S.remove(bench);
    G.to(1, 1); go("walking again", 1.5); go("standing a while", 15); if (!h.sat) throw new Error("it doesn't sit"); go("sitting", 2.4); const soles = L.scene(S, say, { feet: false }).find(a => a.id === part && a.root === h.p.w.root); if (soles) { let low = 9; const P = soles.s.P || soles.s.tree.P; for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]); L.put(part, "seat", low > 0 ? "air under it" : "in the ground", Math.abs(low), h.p.w.root.position.toArray(), say); }
    G.to(4, 2); go("getting up", 1.6); if (h.sat || h.p.act && h.p.act.what === "sit") throw new Error("it doesn't get up"); H.greets(() => [{ id: "m", x: 6, z: 3.4 }]); G.to(10, 2); go("past a merchant", 3.4); if (!h.met.has("m")) throw new Error("no wave for the merchant"); H.greets(null);
    H.end(); G.leave("me"); if (o.quick) break;
  }
  G.end(); return L;
}
