// stage "podium": the winners' podium of Fast & Victorious and Stamp the Word with ten people, and Impostor's stage in the seven places
import { load, read, Look, T, under } from "./clip-kit.mjs"; import { looksOf } from "./clip-wear.mjs";
export const files = /^(characters3d|podium3d|impostor-3d\/|race-tracks\/|race3d|models3d|tests\/clip)/;
export const parts = async () => ["finish", "festival", "team", "town", "wolves"];
export async function run(part, o = {}) {
  if (part === "town" || part === "wolves") return ending(part, o);
  const C3 = await load("characters3d.js"), P = await load("podium3d-scene.js"), Q = await load("podium3d-places.js"), av = Object.entries(C3.AVATAR_TO_CHARACTER).map(([a]) => a), L = new Look(); globalThis.__raceCarsOnly = true; await load("race3d.js");
  L.name = (q, root) => { if (root) return ""; for (let p = q; p; p = p.parent) if (p.name) return p.name; return "podium"; };
  for (let v = 0; v < (o.quick ? 1 : 3); v++) { const ids = av.map((_, i) => "p" + i), people = {}; for (const [i, a] of ids.entries()) { const all = await looksOf(C3.AVATAR_TO_CHARACTER[av[(i + v * 3) % 10]]), w = v ? all[(v * 2) % all.length] : []; people[a] = { avatarId: av[(i + v * 3) % 10], name: a, look: w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null }; }
    const team = part === "team", groups = team ? [{ place: 1, ids: ids.slice(0, 5) }] : [{ place: 1, ids: [ids[0]] }, { place: 2, ids: [ids[1]] }, { place: 3, ids: [ids[2]] }], others = team ? ids.slice(5) : ids.slice(3), at = team ? { 1: 3000 } : { 3: 1500, 2: 3500, 1: 6500 };
    globalThis.TPGL.renderer = (k, f) => f(document.createElement("canvas")); globalThis.__drawn = null; const A = await P.make({ groups, others, order: ids, people, team, sched: { revealAt: at }, place: Q.PLACES[part] || Q.PLACES.finish, character: C3.loadCharacter, lite: true, cars: [] }); if (!A) throw new Error("no podium");
    A.resize(390, 700); let say = ""; for (let e = 0; e < 26000; e += 110) { globalThis.__drawn = null; if (e % (o.quick ? 1980 : 660) === 0) { say = `${part}, ${(e / 1000).toFixed(0)} s`; globalThis.__drawn = (S, C) => { if (C && C.isPerspectiveCamera && S.children.length > 3) { L.flying = true; L.scene(S, say); } }; } A.draw(e); } globalThis.__drawn = null; }
  return L;
}

/* Impostor's ending (podium3d-side.js): the side that won on its stage, the others by it, and everybody together */
async function ending(part, o) {
  const C3 = await load("characters3d.js"), P = await load("podium3d-side.js"), R = await load("podium3d-impostor.js"), who = C3.CHARACTER_IDS, src = read("podium3d.js"), beats = new Function(/var BAR = [\s\S]*?\n}\n/.exec(src)[0] + "return beats;")(), L = new Look(), of = Object.fromEntries(Object.entries(C3.AVATAR_TO_CHARACTER).map(([a, c]) => [c, a]));
  L.name = (q, root) => { if (root) return ""; for (let p = q; p; p = p.parent) if (p.name) return p.name.slice(0, 40); return "stage"; };
  const wolf = part === "wolves", rounds = o.quick ? 1 : 3; for (let v = 0; v < rounds; v++) { const ids = who.map((_, i) => who[(i + v * 3) % 10]), people = {}, n = wolf ? [2, 1, 3][v] : 8 - v, T = beats(wolf ? "wolf" : "town"); for (const id of ids) people[id] = { name: id, avatarId: of[id], look: null };
    globalThis.TPGL.renderer = (k, f) => f(document.createElement("canvas")); globalThis.__drawn = null; const place = ["village", "train", "library"][v], _ = await R.ready(place), F = await P.make({ win: wolf ? "wolf" : "town", won: ids.slice(0, n), lost: ids.slice(n), beats: T, order: ids, people, place: R.room(place), dress: c => R.dress(c, place, true), character: C3.loadCharacter, lite: true, narrow: v === 1 }); if (!F) throw new Error("no stage");
    F.resize(390, 700); for (let e = 0; e < T.photo + 7000; e += 110) { globalThis.__drawn = null; if (e % (o.quick ? 1980 : 660) === 0) globalThis.__drawn = (S, C) => { if (C && C.isPerspectiveCamera && S.children.length > 3) { L.sitting = true; L.scene(S, `${part}, ${place}, ${(e / 1000).toFixed(1)} s`); } }; F.draw(e); } globalThis.__drawn = null; }
  return L;
}
