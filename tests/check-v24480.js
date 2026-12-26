// check-v24480 — v2.448.0 · Impostor's film keeps every lamp it starts with, in all seven places, indoors and out in the street:
// one lamp more or less and the graphics chip prepares every surface again, in the middle of the picture. And a scene that ends takes
// nothing with it that another one still shows: the podium stands in the same place, with the same characters.   node tests/check-v24480.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" || k === "length" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis.window = globalThis; globalThis.TPGL = quiet();
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b), text: async () => b.toString() }; };
(async () => {
  const film = await import(pathToFileURL(path.join(root, "impostor-3d/film.js")).href), who = ["wommy", "koda", "lumi"], looks = [{}, {}, {}], o3 = m => m.type + " " + (m.customProgramCacheKey ? String(m.customProgramCacheKey()).slice(0, 20) : "");
  for (const place of ["study", "village", "library", "lodge", "train", "camp", "bridge"]) for (const light of [true, false]) {
    await film.ready(place); const people = await film.cast(who, true, looks), seen = new Map(), out = new Set(); let n = 0;
    const renderer = { shadowMap: {}, info: { programs: [] }, getPixelRatio: () => 1, setSize(){}, setPixelRatio(){}, setClearColor(){}, clear(){}, setScissor(){}, setScissorTest(){}, setViewport(){}, compile(){}, render(scene){ const L = []; scene.traverseVisible(o => { if (o.isLight) L.push(o.type); }); const k = L.sort().join(" "); if (!seen.has(k)) seen.set(k, F.last && F.last.br); n++; } };
    const make = people => film.makeFilm({}, { cast: who, people, place, light, renderer, seed: 5, font: "x", marks: [{ k: "lobby", at: 0 }, { k: "open", at: 60, sky: 1.8 }, { k: "deal", at: 66 }, { k: "write", at: 75 }], pics: { front: "", wolf: "" } }), F = make(people); F.size(390, 700, 1); let world = null; const draw = renderer.render; renderer.render = s => { world = s; draw(s); };
    for (let t = 0; t < 150; t += .5) { F.show(t, { still: false }); if (F.last.br) out.add(F.last.br); }
    check(`${place}, ${light ? "light" : "full"}: the camera goes round (${n} pictures, ${out.size} views)`, n >= 300 && out.size > 2); check(`${place}, ${light ? "light" : "full"}: the same lamps in every picture: ${[...seen].map(([k, v]) => k + " (" + v + ")").join("  |  ")}`, seen.size === 1);
    const G = make(await film.cast(who, true, looks)), mine = world; G.size(390, 700, 1); F.show(1, {}); G.show(1, {}); const left = new Set(), lost = []; world.traverse(o => { for (const m of [].concat(o.material || [])) left.add(m); }); for (const m of left) m.addEventListener("dispose", () => lost.push(o3(m)));
    check(`${place}, ${light ? "light" : "full"}: two scenes at once`, world !== mine && left.size > 8); F.dispose(true); check(`${place}, ${light ? "light" : "full"}: the one that ends takes nothing from the other: ${[...new Set(lost)].join()}`, !lost.length);
  }
  console.log((fail ? "FAILED" : "OK") + "  check-v24480: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
