// stage "impostor": the film of a round in each of the seven places, ten people in the clothes of the place, with their own things and with others
import { load, read, Look, T, under, singles } from "./clip-kit.mjs"; import { pieces, looksOf } from "./clip-wear.mjs";
export const files = /^(characters3d|impostor-3d\/|podium3d-impostor|models3d|tests\/clip)/;
const PLACES = ["study", "village", "library", "lodge", "train", "camp", "bridge"];
export const parts = async () => PLACES;
export async function run(place, o = {}) {
  const C3 = await load("characters3d.js"), film = await load("impostor-3d/film.js"), W = await load("impostor-3d/wardrobe.js"), who = C3.CHARACTER_IDS, L = new Look(), all = Object.fromEntries(await Promise.all(who.map(async id => [id, await looksOf(id)]))), many = o.quick ? 1 : Math.max(...who.map(id => all[id].length)); await film.ready(place);
  let say = "", F = null; const tag = new WeakMap(); L.name = (q, root) => { if (root) return tag.get(q) || ""; for (let p = q; p; p = p.parent) if (p.name) return p.name.slice(0, 40); return process.env.SHOW ? `place ${q.geometry.type} ${q.geometry.attributes.position.count} ${q.parent && q.parent.children.length} ${q.material.type}` : "place"; };
  const N = 10, ids = who.map((_, i) => i), marks = []; let end = 0; const add = (k, d, o) => { marks.push({ k, at: end, ...o }); end += d; };      // a whole round, a little shorter than people take
  add("lobby", 3); add("hello", 2, { seat: 4 }); add("open", 6, { sky: 1.8 }); add("deal", 7); add("write", 5); for (const i of [0, 3, 6, 9]) add("clue", 1.4, { seat: i, text: "x" }); add("debate", 3); for (const i of [2, 7]) add("say", 1.1, { seat: i, talk: 1 }); add("choose", 3); add("count", 1.4, { votes: Object.fromEntries(ids.map(i => [i, (i + 1) % N])) }); add("tie", 4, { tied: [2, 5], win: 0, pids: ["a", "b"], plan: { turns: [{ at: .2, len: 1, who: [0] }, { at: 1.2, len: 1, who: [1] }], hit: 2.6, end: 3.2 } });
  const order = ids.filter(i => i !== 5).map((i, k) => ({ seat: i, away: k % 2 === 0 })); add("stand", 9, { seat: 5, says: [], text: "", day: 0 }); add("decide", 3, { seat: 5 }); add("verdict", 9, { seat: 5, step: .9, order }); add("stays", 3, { seat: 5 });
  add("sleep", 3, { day: 0 }); add("hunt", 3); add("dawn", 9, { seat: 8, kind: "saved", hit: 5.4, day: 1 }); /* a long tail before the Guardian */ add("silenced", 3, { seat: 8, day: 1 }); add("wake", 2, { day: 1 });
  for (const i of [0, 6, 9]) { add("accused", 1.2, { seat: i }); add("reveal", 1.8, { seat: i, wolf: false, d: .9 }); } add("guess", 2, { seat: 0 }); add("after", 4, { win: "town", wolf: [0] }); add("after", 4, { win: "wolf", wolf: [1] });
  add("stand", 6, { seat: 7, says: [], text: "", day: 0 }); add("leave", 3, { seat: 7 }); add("note", 4, { seat: 7, open: 2.2 }); for (const s of [8, 5]) { add("stand", 3, { seat: s, says: [], text: "", day: 0 }); add("leave", 3, { seat: s }); } add("dawn", 9, { seat: 1, kind: "taken", note: true, hit: 5.4, day: 1 });
  if (place === "village") for (const s of ids) add("dawn", 4.2, { seat: s, kind: "saved", hit: .8, day: 1 }); // the same figure behind everybody
  { const has = read("impostor-3d/game.js"); for (const m of marks.slice()) if (!has.includes(`k: '${m.k}'`)) marks.splice(marks.indexOf(m), 1); }      // an older game, or a kind that is gone
  /* a new kind of moment in the game has to be in this list too */
  for (const k of new Set([...read("impostor-3d/game.js").matchAll(/push\(\{ k: '([a-z]+)'/g)].map(m => m[1]))) if (!marks.some(m => m.k === k)) L.missing(`Impostor's moment "${k}" isn't measured: add it to the round in tests/clip-impostor.mjs`);
  for (let v = 0; v < many; v++) { const by = who.map((_, i) => (i * (v % 4 === 1 ? 3 : v % 4 === 2 ? 7 : v % 4 === 3 ? 9 : 1) + (v >> 2)) % N), mine = by.map(i => all[who[i]][v % all[who[i]].length]), people = await film.cast(by, true, mine.map(w => w.length ? { acc: Object.fromEntries(w.map(k => ["a-" + k, "own"])) } : null));
    globalThis.__drawn = (S, C) => { if (!C || !C.isPerspectiveCamera || S.children.length < 3) return; L.sitting = true; const on = /, (lobby|open|deal|write|debate|choose|count|sleep),/.test(say) ? singles(S, /^stool$/) : null; const A = L.scene(S, say); if (!on) return;
      /* everybody is at the table now: do they rest on their stool, or on the cushion on it? */ const pads = []; S.traverseVisible(q => { if (q.name === "cushion") pads.push(q); }); if (!on.length) L.missing("the stools"); for (const a of A) L.sits(a, on.concat(pads), "the stool", say); };
    const canvas = document.createElement("canvas"); F = film.makeFilm(canvas, { cast: by, people, place, light: true, marks, seed: 5, font: "x", pics: { front: "", wolf: "" } }); F.size(390, 700, 1);
    for (let t = v ? .3 + v % 5 : .2; t < end; t += v ? 5.3 : o.step || (marks.filter(m => m.at <= t).pop().k === "leave" ? (o.peek ? 2 : .3) : o.peek ? 8 : o.quick ? 1.5 : .9)) /* whoever goes is looked at closely: steps and tails come fast */ { say = `${place}, ${marks.filter(m => m.at <= t).pop().k}, ${v ? mine.map(w => w.join(" + ")) : "own things"}`; F.show(t, { still: false }); }
    globalThis.__drawn = null; F.dispose(true); }
  return L;
}
