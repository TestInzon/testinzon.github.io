// stage "two": things that need two (two3d.js): each of the ten at both handles, walking up, turning, letting go, cheering; the mill, the windlass and the other one beside them.
// "off the handle" is no clipping: how far the hand that should hold it is from it
import { load, Look, T } from "./clip-kit.mjs";
export const files = /^(two|helper3d|together3d|together-moves|walk3d|characters3d|places3d\/two|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
export async function run(part, o = {}) {
  const C3 = await load("characters3d.js"), ids = C3.CHARACTER_IDS, of = Object.fromEntries(Object.entries(C3.AVATAR_TO_CHARACTER).map(([a, c]) => [c, a])), L = new Look(); await load("together-core.js"); const { company } = await load("together3d.js"), { duo } = await load("two3d.js"), { mill } = await load("two-mill3d.js"), { world, makeWorld } = await load("impostor-3d/world.js"), K = globalThis.TPTwoCore;
  L.name = (q, root) => root ? "" : q.name || "something"; L.flying = true; let say = "", now = 1e6 * K.BEAT; const S = new T.Scene(), C = new T.PerspectiveCamera(44, 1, .1, 200), Y = -5.35; C.position.set(-17, -3, -44);
  const map = { free: () => true, height: () => Y, build() {} }, floor = { y: () => Y, clear: () => true }, G = company({ S, C, floor, ways: { near: (x, z) => [x, z], passes: () => true, route: (a, b, c, d) => [[c, d]] }, soft: true, round: true, camera: () => {}, speed: 1.6, clock: () => now });
  const sq = { group: new T.Group(), u: null, onto: m => m, fell() {}, async piece(n, moving) { const F = await world(n), w = makeWorld(F, { light: false }, { still: 1 }), m = moving(F); sq.u = w.u; for (const k in m) { const p = w.parts[k], g = new T.Group(); g.position.set(...m[k]); p.position.sub(g.position); w.group.add(g); g.add(p); (w.groups || (w.groups = {}))[k] = g; } w.file = F; for (const c of [...w.group.children]) if (!Object.values(w.parts).includes(c) && !Object.values(w.groups).includes(c)) w.group.remove(c); sq.group.add(w.group); return w; } }; S.add(sq.group);
  const V = { G, map, sq, rebuilt() {}, time: 1, aid: null, ground: { flat: C }, walk: (x, z, q) => G.to(x, z, q), look: {} }, every = o.quick ? 7 : 4;
  for (const side of [0, 1]) {
    const friend = ids[(ids.indexOf(part) + 3 + side * 4) % 10], D = await duo({ V, make: mill, clock: () => now, calm: false, lite: false, told() {}, on: {} }), T_ = D.thing, a = T_.spots[side].of(part).at, b = T_.spots[1 - side].of(friend).at; D.thing.group.traverse(m => { if (m.isMesh || m.isPoints) m.raycast = m.raycast; m.visible = m.isGroup; });
    await G.add("me", { avatarId: of[part], me: true, at: [a[0], -50, Math.PI] }); await G.add("s1", { avatarId: of[friend], at: [b[0], -50.2, Math.PI] }); let n = 0, B = null; const me = G.me, W1 = globalThis.TPWay;
    const go = (words, s) => { say = `${part} ${side ? "right" : "left"} beside ${friend}, ${words}`; for (let t = 0; t < s; t += .05) { now += 50; if (B) D.told("s1", K.read(K.write(B)), now); D.step(.05); G.step(.05); if (n++ % every) continue; L.scene(S, say, { feet: false }); if (words === "turning" && me.act && me.act.two) { const h = T_.hand(side), g = me.w.grips[h], q = new T.Vector3().setFromMatrixPosition(g.matrixWorld), v = new T.Vector3(); let d = 9; for (const i of me.w.palm(h).i) { me.w.mesh.getVertexPosition(i, v); v.applyMatrix4(me.w.mesh.matrixWorld); d = Math.min(d, v.distanceTo(q)); } L.put(part, "hand", "off the handle", Math.max(0, d - .06), q.toArray(), say); } } };
    D.take(side); G.told("s1", W1.walks([[b[0], -50.2], b], 1.2, now, 0)); go("walking up", 3.2); B = K.start("mill", 1 - side, false, now); go("holding on", 1); if (!D.ready()) throw new Error("not ready " + JSON.stringify(D.state));
    for (let i = 0; i < 5; i++) { while (Math.abs(now - Math.round(now / K.BEAT) * K.BEAT) > 40) go("turning", .05); if (D.press() !== "hit" || K.press(B, now) !== "hit") throw new Error("no hit"); go("turning", .5); }
    go("letting go", 1.6); go("cheering", 4); B = null; D.away("s1"); G.to(a[0], -50); go("walking off", 1.5); D.end(); sq.group.clear(); G.leave("me"); G.leave("s1");
  }
  G.end(); return L;
}
