// stage "rest": where one rests in 13 Overworld (rest-core.js): each of the ten on a log, a plank on tyres, a stone of the warm spring and the ground beside the fire, and any two of them on one log, with all they wear.
// Two things are asked. Do they touch the seat with what one sits on, and sink into nothing (measured against the painted models themselves)? And does nobody sit in somebody else (as on the benches, clip-bench.mjs)?
// Logs too short for two, half a metre between two broad bears: seen by eye on a picture, 30 Dec 2026, after ten small pictures had been called fine
import fs from "fs"; import path from "path"; import zlib from "zlib"; import { load, Look, T, ROOT, skin } from "./clip-kit.mjs"; import { looksOf } from "./clip-wear.mjs";
export const files = /^(together3d|together-moves|characters3d|rest-core|places3d\/beyond\/rest|tools\/painted\/rest|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
const SPOT = kind => ({ id: "t", land: "t", kind, x: 0, z: 0, q: 0 });
/* the painted pieces of a spot, as rest3d.js sets them */
async function pieces(kind) {
  const P = await load("painted3d.js"), b = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, "places3d/beyond/rest.gz"))), n = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + n)), B = new Uint8Array(b.subarray(8 + n));
  return TPRest.KINDS[kind].pieces.map(([name, r, a, q]) => { const p = TPRest.put(SPOT(kind), r, a), m = new T.Mesh(P.shape(B, head.models[name].lods[0]), new T.MeshBasicMaterial()); m.name = name; m.position.set(p[0], 0, p[1]); m.rotation.y = q * Math.PI / 180; m.updateMatrixWorld(true); return m; });
}
/* the log in plain shapes, closed, for what goes through it */
function plain(b) {
  const g = new T.Group(), put = (q, x, y, z) => { const m = new T.Mesh(q, new T.MeshBasicMaterial()); m.name = "log"; m.position.set(x, y, z); g.add(m); };
const d = new T.Shape(); for (let i = 0; i <= 16; i++) { const u = Math.PI + Math.PI * i / 16; d[i ? 'lineTo' : 'moveTo'](Math.cos(u) * .235, Math.sin(u) * .235); } d.closePath(); put(new T.ExtrudeGeometry(d, { depth: b.half * 2, bevelEnabled: false, steps: 8 }).rotateY(Math.PI / 2), -b.half, .405, 0); put(new T.BoxGeometry(b.half * 2, .05, .47, 10, 2, 3), 0, .415, 0); g.position.set(b.at[0] - Math.sin(b.q) * .115, 0, b.at[1] - Math.cos(b.q) * .115); g.rotation.y = b.q; return g;
}
export async function run(part, o = {}) {
  const C3 = await load("characters3d.js"), ids = C3.CHARACTER_IDS, of = Object.fromEntries(Object.entries(C3.AVATAR_TO_CHARACTER).map(([a, c]) => [c, a])), L = new Look(); await load("together-core.js"); await load("rest-core.js"); const { company } = await load("together3d.js"), { room } = await load("together-moves.js");
  L.name = (q, root) => root ? "" : /-coat$/.test(q.name) ? "" : q.name || "ground"; L.flying = true; let now = 1e6; globalThis.TPGL.ready = async () => {};
  const world = (S, C) => company({ S, C, floor: { y: () => 0, clear: () => true }, ways: { near: (x, z) => [x, z], passes: () => true, route: (p, q, c, d) => [[c, d]] }, soft: true, round: true, camera: () => {}, speed: 1.6, clock: () => now }), stage = () => { const C = new T.PerspectiveCamera(44, 1, .1, 200); C.position.set(0, 3, 6); return [new T.Scene(), C]; };
  const wear = async id => { const L = await looksOf(id); return L[1] && L[1].length ? { acc: Object.fromEntries(L[1].map(k => ["a-" + k, "own"])) } : null; };
  /* 1 alone, on each kind of seat: what lies on it and how deep, measured from above on the painted models */
  const ray = new T.Raycaster(), up = new T.Vector3(), low = new T.Vector3(0, -1, 0);
  for (const kind of ["campfire", "brazier", "spring", "ground"]) {
    const on = kind === "ground" ? "campfire" : kind, P = await pieces(on), [S, C] = stage(), G = world(S, C), s = SPOT(on), b = kind === "spring" || kind === "ground" ? TPRest.seats(s)[0] : TPRest.logs(s)[0], n = Math.sin(b.q), c = Math.cos(b.q);
    await G.add("me", { avatarId: of[part], me: true, at: [b.front[0], b.front[1], b.q] }); const m = G.me, at = b.open ? room(b, m, []).at : [b.at[0] + n * .5, b.at[1] + c * .5]; m.x = at[0]; m.z = at[1]; m.q = b.q; m.way = { k: "h", x: at[0], z: at[1], q: b.q }; G.do("me", "sit", now, { to: b.ground ? "0" : b.h + "o" }); for (let t = 0; t < 2; t += .05) { now += 50; G.step(.05); } S.updateMatrixWorld(true); L.frames++;
    let mesh = null; m.w.root.traverse(q => { if (q.isSkinnedMesh && /-body$/.test(q.name)) mesh = q; }); const k = skin(mesh), say = `${part}, ${kind}`; let deep = 0, where = null, touch = 0, feet = 9, step = Math.max(1, Math.floor(k.n / 5000));
    for (let i = 0; i < k.n; i += step) { const x = k.P[i * 3], y = k.P[i * 3 + 1], z = k.P[i * 3 + 2]; feet = Math.min(feet, y); if (y > 1) continue; ray.set(up.set(x, 3, z), low); const h = ray.intersectObjects(P)[0]; if (!h) continue; const d = h.point.y - y, f = (x - b.at[0]) * n + (z - b.at[1]) * c, far = Math.abs((x - at[0]) * c - (z - at[1]) * n);
      if (Math.abs(f) < .36 && far < .5 && h.point.y > .3 && d > -.025) touch++; if (d > deep && d < .3) { deep = d; where = [x, y, z]; } }
    if (deep) L.put(part, "body", "seat", deep, where, say); if (b.ground) { if (Math.abs(feet) > .05) L.put(part, "stands off", "ground", Math.abs(feet), [0, 0, 0], say); } else if (touch < 25) L.put(part, "stands off", "seat", 1, [0, 0, 0], `${say}: only ${touch} points of the body lie on it`); G.end();
  }
  /* 2 two on one log, each pair once, bare and in all they wear */
  const s = SPOT("campfire"), b = { ...TPRest.logs(s)[0], at: [0, 0], q: 0, front: [0, 1.1] }, [S, C] = stage(); S.add(plain(b));
  for (const friend of o.quick ? ids.slice(0, 2) : ids.slice(ids.indexOf(part))) for (const dressed of o.quick ? [0] : [0, 1]) { const side = dressed ? -1 : 1, G = world(S, C); let say = "", n = 0;
    const go = (words, s, on) => { say = `${part} and ${friend}, ${words}`; for (let t = 0; t < s; t += .05) { now += 50; G.step(.05); if (on && n++ % on === 0) L.scene(S, say, { feet: false }); } };
    await G.add("f1", { avatarId: of[friend], me: true, at: [side * .8, 1.4, 0], look: dressed ? await wear(friend) : null }); const f = G.me, a = room(b, f, []); f.way = { k: "h", x: a.at[0], z: a.at[1], q: 0 }; f.x = a.at[0]; f.z = a.at[1]; f.q = 0; G.do("f1", "sit", now, { to: b.h + "o" }); go("the first sits", 1.2, 0);
    await G.add("me", { avatarId: of[part], me: true, at: [-side * .8, 1.5, 0], look: dressed ? await wear(part) : null }); const m = G.me, r = room(b, m, [f]); if (!r || r.by !== f) throw new Error(`no room for ${part} beside ${friend}`); if (Math.abs(r.a) > b.half - .1) throw new Error(`${part} sits on the very end beside ${friend}: ${r.a}`);
    m.x = r.at[0]; m.z = r.at[1]; m.q = 0; m.way = { k: "h", x: m.x, z: m.z, q: 0 }; G.do("me", "sit", now, { to: b.h + "o" }); go("sitting down", .55, 3); go("both on the log", 2.4, 20); G.end();
  }
  return L;
}
