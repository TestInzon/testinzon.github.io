// check-v21880 — Impostor in 3D: nothing goes through the table or out under a stool.
// node tests/check-v21880.js — plays the film's own code without a screen: the ten characters in the clothes
// of every place, through every movement, at tables of 3 to 10, and measures bodies, clothes, small things, cards and slips.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL " + n); } }
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });

// what a browser would bring: a canvas that draws nothing, pictures that are simply there, files from the disk
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const renderer = () => new Proxy({ shadowMap: {}, info: { render: {} } }, { get: (t, k) => k in t ? t[k] : () => {}, set: () => true });

const LIMIT = 0.025, TOP = 0.2, RIM = 0.085, MID = TOP - 0.07; // the table: its top, the round of its rim, the middle of its edge
(async () => {
  const load = f => import(pathToFileURL(path.join(root, "impostor-3d", f)).href);
  const { makeFilm, cast, ready } = await load("film.js"), game = fs.readFileSync(path.join(root, "impostor-3d/game.js"), "utf8");
  const places = eval(game.match(/const PLACES = ([^;]+);/)[1]);
  /* every movement there is, with each person in the middle of it once */
  function story(N){
    const m = []; let t = 0; const add = (k, d, o) => { m.push({ k, at: t, ...o }); t += d; };
    add("lobby", 5); add("open", 4); add("deal", 8); add("write", 7); for (let i = 0; i < N; i++) add("clue", 1.4, { seat: i, text: "x" });
    add("debate", 4); for (let i = 0; i < N; i++) add("say", 1.1, { seat: i, talk: 1 }); add("choose", 2);
    for (const q of [1, N >> 1, N - 1]) add("count", 1.4, { votes: Object.fromEntries(Array.from({ length: N }, (_, i) => [i, (i + q) % N])) });
    for (let i = 0; i < N; i++){ add("accused", 1.2, { seat: i }); add("reveal", 1.8, { seat: i, wolf: !!(i % 2), d: 0.9 }); add("leave", 1.6, { seat: i }); }
    add("guess", 2, { seat: 0 }); add("after", 3, { win: "town", wolf: [0] }); add("after", 3, { win: "wolf", wolf: [1] }); add("sleep", 3); add("wake", 3);
    for (let i = 0; i < N; i++) add("silenced", 2.6, { seat: i }); return { m, t };
  }
  async function deepest(place, who, dt){
    await ready(place); const { m, t: end } = story(who.length), F = makeFilm(null, { cast: who, people: await cast(who, true), place, light: true, marks: m, font: "x", pics: { front: "", wolf: "" }, renderer: renderer() }); F.size(300, 200, 1);
    const R = Math.hypot(F.seats[0].x, F.seats[0].z) - 0.66, parts = [], worst = {};
    for (const a of F.actors) a.body.traverse(o => {
      if (!o.isMesh || !o.geometry.attributes.position) return; let kind = "slip or pencil"; for (let q = o; q; q = q.parent){ if (q === a.hand){ kind = "card"; break; } if (q === a.C.root){ kind = o === a.C.mesh ? "body" : o.isSkinnedMesh ? "clothes" : "something worn"; break; } }
      // read through getX: the files keep their numbers squeezed, so the raw ones mean nothing
      const g = o.geometry.attributes, step = o.isSkinnedMesh ? 3 : 1, P = [], J = [], W = []; for (let i = 0; i < g.position.count; i += step){ P.push(g.position.getX(i), g.position.getY(i), g.position.getZ(i)); if (o.isSkinnedMesh) for (const k of ["getX", "getY", "getZ", "getW"]){ J.push(g.skinIndex[k](i)); W.push(g.skinWeight[k](i)); } }
      parts.push({ a, o, id: a.C.id + ", " + kind, P, J, W });
    });
    const T = new Float64Array(16 * 80);
    for (let t = 0; t < end; t += dt){
      F.show(t); F.scene.updateMatrixWorld(true);
      for (const p of parts){
        let seen = true; for (let q = p.o; q && seen; q = q.parent) seen = q.visible; if (!seen) continue;
        const n = p.P.length / 3, sk = p.o.isSkinnedMesh && p.o.skeleton, w = p.o.matrixWorld.elements, k = 1 + (p.a.back || 0) / (R + 0.66), s = { x: p.a.s.x * k, z: p.a.s.z * k }; let table = 0, under = 0; // s: the stool
        if (sk) sk.bones.forEach((b, i) => { const e = b.matrixWorld.clone().multiply(sk.boneInverses[i]).multiply(p.o.bindMatrix).elements; for (let k = 0; k < 16; k++) T[i * 16 + k] = e[k]; });
        for (let i = 0; i < n; i++){
          const x = p.P[i * 3], y = p.P[i * 3 + 1], z = p.P[i * 3 + 2]; let X = 0, Y = 0, Z = 0;
          if (sk) for (let j = i * 4; j < i * 4 + 4; j++){ const q = p.W[j]; if (!q) continue; const e = p.J[j] * 16; X += q * (T[e] * x + T[e + 4] * y + T[e + 8] * z + T[e + 12]); Y += q * (T[e + 1] * x + T[e + 5] * y + T[e + 9] * z + T[e + 13]); Z += q * (T[e + 2] * x + T[e + 6] * y + T[e + 10] * z + T[e + 14]); }
          else { X = w[0] * x + w[4] * y + w[8] * z + w[12]; Y = w[1] * x + w[5] * y + w[9] * z + w[13]; Z = w[2] * x + w[6] * y + w[10] * z + w[14]; }
          if (Y < TOP && Y > TOP - 0.15) table = Math.max(table, Math.min(R + Math.sqrt(Math.max(0, RIM * RIM - (Y - MID) * (Y - MID))) - Math.hypot(X, Z), TOP - Y));
          else if (Y < -0.58 && Y > -0.9) under = Math.max(under, Math.min(0.42 - Math.hypot(X - s.x, Z - s.z), -0.58 - Y));
        }
        for (const [k, d] of [["the table", table], ["under the stool", under]]) if (d > (worst[k] || { d: 0 }).d) worst[k] = { d, id: p.id, move: F.last && F.last.k, t };
      }
    }
    F.dispose(); return worst;
  }
  const ten = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], say = w => w ? w.d.toFixed(3) + ", " + w.id + ", " + w.move : "0";
  for (const place of places){ const w = await deepest(place, ten, 0.4); for (const k of ["the table", "under the stool"]) check(place + ", ten people: nothing goes through " + k + " (" + say(w[k]) + ")", !w[k] || w[k].d <= LIMIT); }
  // smaller tables: on the bridge people leave along the path, in the lodge away from the table
  for (const [place, sizes] of [["bridge", [3, 5, 7, 9]], ["lodge", [4, 6, 8]]]) for (const n of sizes){ const who = ten.map((_, i) => (i * 3 + n) % 10).slice(0, n), w = await deepest(place, who, 0.3); check(place + ", a table of " + n + ": the same (" + say(w["the table"]) + ")", !w["the table"] || w["the table"].d <= LIMIT); }
  const film = fs.readFileSync(path.join(root, "impostor-3d/film.js"), "utf8");
  check("a card and a slip are lifted clear of the table by one rule", /clear\(c, 0\.25, 0\.328, z\)/.test(film) && /clear\(g, 0\.37, 0\.22\)/.test(film));
  console.log("check-v21880: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL the film could not be played: " + (e && e.stack || e)); process.exit(1); });
