// check-v23590 — v2.359.0 · the accessories of My house: the same in the wardrobe, in the pictures and in 3D; several
// at once by where they sit; and what is put on is what was in the hand at the press, however late the answer comes.
// node tests/check-v23590.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300)))); };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), has = f => fs.existsSync(path.join(root, f));
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, IDS = Object.keys(C.COLS), ho = read("house.js") + read("goods.js"), sh = read("shells.js");
const all = IDS.flatMap(id => C.pieces(id).map(p => [id, p]));

// 1. The same number for everybody, at one price, each with a name, a line and its colour, in both languages
// v2.547.0, the owner: "everyone has the same amount of available accessories", "at least 2 accessories per category". What a character
// always wears for free doesn't count.
const WAITS = [], AT = ["head", "neck", "body", "ear"], many = (id, q) => C.pieces(id).filter(p => C.at(id, p) === q).length, few = IDS.filter(id => !WAITS.includes(id)).flatMap(id => AT.filter(q => many(id, q) < 2).map(q => id + " " + q));
check("at least two to buy for every place, for each character", IDS.length === 10 && !few.length, few);
check("as many for one as for another", new Set(IDS.filter(id => !WAITS.includes(id)).map(id => C.pieces(id).length)).size === 1 && WAITS.every(id => C.pieces(id).length >= 2));
check("no two have the same name in the code", new Set(all.map(a => a[1])).size === all.length);
check("80 each since 29 Dec 2026 (120 before), and none for another character", C.ACC_PRICE === 80 && all.every(([id, p]) => C.price("a-" + id + "-" + p) === C.ACC_PRICE && IDS.every(o => o === id || !C.price("a-" + o + "-" + p))));
const names = Object.fromEntries([...ho.matchAll(/^    ([a-z]+): \["([^"]+)", "([^"]+)", "([^"]+)", "([^"]+)"\]/gm)].map(m => [m[1], m.slice(2)]));
check("a name and a line of its own, in both", all.every(([, p]) => names[p] && /[가-힣]/.test(names[p][1]) && /[가-힣]/.test(names[p][3]) && !/[가-힣]/.test(names[p][0] + names[p][2])) && new Set(all.map(a => names[a[1]][2])).size === all.length, all.filter(a => !names[a[1]]));
check("no name says a colour: each comes in five", all.every(([, p]) => !/\b(red|blue|green|yellow|pink)\b/i.test(names[p][0]) && !/빨간|파란|초록|노란|분홍/.test(names[p][1])));
const OWN = (/var OWN = (\{[\s\S]*?\});/.exec(ho) || [])[1]; const own = Function("return " + OWN)(); check("the dot of its own colour shows that colour", IDS.every(id => /^#/.test(own.own[id])) && all.every(([, p]) => /^#[0-9a-f]{6}$/.test(own[p])));
check("nothing that looks like swimwear or underwear (the owner, 26 Dec 2026)", all.every(([, p]) => !/swim(suit|wear)|bikini|trunks|underwear/i.test(names[p][0]) && !/수영복|비키니|속옷/.test(names[p][1])));
check("the wardrobe goes by place, and every piece is in one", IDS.every(id => C.pieces(id).concat("own").every(p => C.places(id).includes(C.at(id, p)))) && /data-hs-place/.test(ho) && AT.every(q => new RegExp("\\b" + q + ': \\["[A-Z][a-z]+", "[가-힣 ]+"\\]').test(ho)));

// 2. Every picture is there, small and for the close look
const files = C.wearFiles(), gone = files.filter(f => !has(f)); check("every picture they are put together from", files.length >= 960 && !gone.length, [files.length].concat(gone.slice(0, 5)));
const fat = files.filter(f => has(f) && fs.statSync(path.join(root, f)).size > (/big/.test(f) ? 70000 : 26000)); check("light enough for a weak line", !fat.length, fat);
check("the close look at a face shows what is on", /TPWear\.big\(id, l\)/.test(read("character.js")));

// 3. By where they sit: never two on one place, nothing on at all only for whoever took it off (the owner, 28 Dec 2026), and taking off gives back what was there
const combos = id => { const P = C.pieces(id), out = [], at = q => ["", ...P.filter(p => C.at(id, p) === q)], sets = at("head").flatMap(a => at("neck").flatMap(b => at("body").flatMap(c => at("ear").map(d => [a, b, c, d].filter(Boolean)))));      // every way to be dressed
  for (const on of [...sets, P]) for (const off of ["", id]) for (const c of ["own", C.COLS[id][0]]) out.push({ acc: Object.fromEntries(on.map(p => ["a-" + id + "-" + p, c])), off, col: c === "own" ? "" : "c-" + id + "-" + c });
  return out; };
check("never two on one place, nothing only where it was taken off", IDS.every(id => combos(id).every(l => { const w = C.wearing(id, l), at = w.map(q => C.at(id, q[0])); return (w.length || (l.off === id && !Object.keys(l.acc).length)) && new Set(at).size === at.length; })));
check("putting one on leaves what doesn't stand in its way", IDS.every(id => C.pieces(id).every(p => { return C.pieces(id).filter(x => x !== p).every(o => { const w = C.dress(C.dress({}, id, o, ""), id, p, "sky"); return w.acc[p] === "sky" && !!w.acc[o] === C.apart(id, p, o); }); })));
check("on and off again is as before", IDS.every(id => C.pieces(id).every(p => JSON.stringify(C.undress(C.dress({ col: "sun" }, id, p, ""), id, p)) === '{"col":"sun"}')));
check("only what is owned is told to others", JSON.stringify(C.lookOf({ owned: { "a-koala-crown": 120 }, worn: { koala: { acc: { crown: "sun", beanie: "own", lamp: "own" } } } }, "koala")) === '{"acc":{"a-koala-crown":"own"}}');
check("what isn't an accessory shows nothing", C.face("koala", { acc: { "a-koala-lamp": "own", "a-turtle-garland": "own", "__proto__": "own" } }) === "");
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bots = IDS.flatMap(id => Array.from({ length: 60 }, () => [id, C.botLook({}, id, rnd)]));
check("bots wear them too, only their own and only what exists", bots.every(([id, l]) => Object.keys(l.acc || {}).every(k => C.price(k) === C.ACC_PRICE && k.split("-")[1] === id) && C.wearing(id, l).length) && bots.filter(b => b[1].acc).length > 350 && bots.some(b => !b[1].acc));
check("a bot wears two at most, so a full room stays quick to fetch", bots.every(([, l]) => Object.keys(l.acc || {}).length <= 2));

// 4. The press: tab, character, piece and colour are taken when the button is pressed
{
  const src = ho.slice(ho.indexOf("  function press(){"), ho.indexOf("  function failed("));
  const run = Function("C", `let tab = "garage", who = "turtle", pick = { garage: "glider", wardrobe: "sunhat", col: "own" }; function item(){ return "x"; } function furn(){ return false; } function placeOf(){ return ""; } function none(q){ return /^no-/.test(q) ? q.slice(3) : ""; } function skinIn(q){ return /^s-/.test(q) ? q.slice(2) : ""; } let part = "rides";\n${src}\nreturn { press, to: (t, w, g, p, c) => { tab = t; who = w; pick = { garage: g, wardrobe: p, col: c }; } };`)(C);
  let p = run.press(), h = {}; run.to("wardrobe", "koala", "car", "crown", "sun"); p.on(h); check("a late answer: the vehicle that was bought is the one that is ridden", h.ride === "glider" && Object.keys(h.worn || {}).length === 0 && !p.still(), h);
  run.to("wardrobe", "turtle", "car", "sunhat", "sky"); p = run.press(); h = { owned: { "c-turtle-sky": 40 } }; run.to("wardrobe", "turtle", "car", "garland", "lav"); p.on(h); check("a late answer: the piece and the colour of the press", JSON.stringify(h.worn) === '{"turtle":{"acc":{"sunhat":"sky"}}}', h);
  run.to("wardrobe", "turtle", "car", "sunhat", "own"); p = run.press(); run.to("garage", "koala", "car", "crown", "own"); p.off(h); check("a late answer: the piece of the press comes off", Object.keys(h.worn).length === 0, h); 
  check("every answer goes through it", !/T\.(buy|wear)\([^;]*\b(pick|tab|who)\b/.test(ho) && (ho.match(/T\.(buy|wear)\(/g) || []).length === (ho.match(/T\.(buy\(it, p\.on\)|wear\(p\.(on|off)\)|wear\(function\(h\)\{ C\.setRoom\(h, mine, list\); \}\))/g) || []).length);
}

// v2.362.0: the quick window in the room, each in front of its own home; and the face large where there is no 3D
const hh = read("house.html"); check("Change character stands in the room and opens the quick window", /<div class="hs-view"[\s\S]*id="hsChange" data-hs="change"[\s\S]*<div class="hs-side">/.test(hh) && /a === "change"\) TPCharacter\.open\(/.test(ho) && !/profile\.html#edit/.test(ho));
check("a home behind each", IDS.every(id => has("assets/house/" + id + ".webp") && new RegExp("\\b" + id + ": \\[\"[^\"]+\", \"[^\"]*[가-힣]").test(ho)));
check("without 3D the wardrobe shows what is tried on", /classList\.add\("no-3d"\);[^\n]* face\(/.test(ho) && /TPWear\.large\(who, look\)/.test(ho));
check("...and the room gives way only once that face is there", /f\._ready = key; if \(tab === "wardrobe"\) f\.classList\.add\("on"\)/.test(ho) && !/toggle\("on", on\); if \(!on \|\| f\._key/.test(ho));

// v2.367.0: the count under the pill
{
  const d = sh.slice(sh.indexOf("  function drop("), sh.indexOf("  // a number on its way"));
  check("the count waits for a round, typing, windows and the one pop-up", ["document.hidden", "busy()", "TPBell.quiet()", "INPUT|TEXTAREA", ".pp-panel.pp-open", "#characterSheet", "(house || {}).told"].every(x => d.includes(x)) && !/pp-open[^"]*\.bell-pop/.test(d));
  check("not in My house, where the count stands in the room", /\(atHome\(\) && !gift\)\) return/.test(d) && /T\.count\(/.test(ho));
  check("still for whoever asked for less movement, and said only once to a screen reader", /slideOut\(p, d, still\(\) \? d\.to : d\.from\)/.test(d) && /if \(!still\(\)\) count\(/.test(d) && /aria-hidden", "true"/.test(d));
}

// 5. In 3D: all of them, worn by the same rules, light enough for ten in a race
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
const NAMED = (() => { const box = {}; Function("window", read("world-names.js"))(box); return box.TPWorldNames; })();
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
(async () => {
  const url = f => pathToFileURL(path.join(root, f)).href, c3 = read("characters3d.js"), o3 = read("characters3d-own.js"), v = (c3.match(/characters3d-own\.js(\?v=\d+)/) || [])[1];
  check("one address for the shared part, so it is fetched once", new RegExp("characters3d-own\\.js\\" + v + "'").test(read("characters3d-more.js")));
  const O = await import(url("characters3d-own.js") + v), M = await import(url("characters3d-more.js") + (o3.match(/characters3d-more\.js(\?v=\d+)/) || [])[1]), W = await import(url("characters3d-wear.js") + (o3.match(/characters3d-wear\.js(\?v=\d+)/) || [])[1]);
  const keys = all.map(a => a.join("-")), drawn = keys.filter(k => M.PIECES[k]), built = keys.filter(k => W.LIST[k]);
  check("each of them in 3D once, and no others", keys.every(k => !!M.PIECES[k] !== !!W.LIST[k]) && drawn.length === Object.keys(M.PIECES).length && built.length + 10 * Object.keys(C.WORLD).length === Object.keys(W.LIST).length, keys.filter(k => !!M.PIECES[k] === !!W.LIST[k]));
  check("the same place in 3D as in the shop", built.every(k => W.LIST[k] === C.at(...k.split("-"))), built.filter(k => W.LIST[k] !== C.at(...k.split("-"))));
  const everywhere = IDS.flatMap(id => Object.keys(C.WORLD).map(p => [id, p]));
  check("the pieces of the world fit all ten, on the place the wardrobe has them, named in both languages", everywhere.every(([id, p]) => W.LIST[id + "-" + p] === C.at(id, p) && C.at(id, p) === C.WORLD[p][0]) && Object.keys(C.WORLD).every(p => { const n = NAMED[p]; return n && n.length === 4 && n.every(x => x.trim()) && /[가-힣]/.test(n[1]) && /[가-힣]/.test(n[3]) && !/[가-힣]/.test(n[0] + n[2]); }));
  await O.needs({ acc: { "a-dolphin-necklace": "own" } }); const NAME = Object.fromEntries([...o3.matchAll(/\b([a-z]+): '([a-z]+)'/g)].map(m => [m[1], m[2]]));
  const odd = []; for (const id of IDS) for (const l of combos(id)) { const a = C.wearing(id, l).map(q => q[0]), b = O.wearing(NAME[id], l); if (a.includes("own") !== b.own || a.length !== b.acc.length + (b.own ? 1 : 0)) odd.push([id, l, a, b.own, b.acc.length]); }
  check("the same pieces on in the picture and in 3D", !odd.length, odd[0]);
  const heavy = []; let sum = 0; for (const k of drawn) for (const light of [false, true]) { const B = new O.Model(light); M.PIECES[k].make(B); const n = B.done().index.count / 3; if (light) sum += n; if (n > (light ? 2600 : 11000) || n < 60) heavy.push([k, light, n]); }
  check("light enough: 11,000 triangles near, 2,600 in a full race", !heavy.length && sum / 20 < 1500, [heavy, sum / 20]);
  check("each says which colours change", drawn.every(k => Array.isArray(M.PIECES[k].dyes) && M.PIECES[k].dyes.length));
  // v2.547.0: those built in Blender are files, fetched only by whoever sees somebody wear them. Clothes that bend with the body may have more points
  const zlib = require("zlib"), dir = "characters3d/wear/", bad = []; let light = 0, most = 0;
  for (const k of built) for (const e of ["", "-lite"]) {
    const f = dir + k + e + ".w3d"; if (!has(f) || !has(f + ".gz")) { bad.push([k + e, "missing"]); continue; }
    const B = fs.readFileSync(path.join(root, f)), z = fs.readFileSync(path.join(root, f + ".gz")), h = JSON.parse(B.subarray(8, 8 + B.readUInt32LE(4)).toString()), n = h.n[1], body = W.LIST[k] === "body";
    if (!zlib.gunzipSync(z).equals(B)) bad.push([k + e, "the packed file is another one"]); if (n > (e ? body ? 4400 : 2850 : 12100) || n < 60) bad.push([k + e, n]); if (z.length > (e ? 40000 : 95000)) bad.push([k + e, z.length]);
    if (!h.inks.some(i => i[2])) bad.push([k + e, "no colour to change"]); if (e) light += n; most = Math.max(most, z.length);
  }
  check("those from files: there, light, and in every colour", !bad.length && light / built.length < 2200, [bad, light / built.length]);
  // The world's own (28 Dec 2026): packed only, one file for all ten where a piece needs no other shape, one colour, so no colour to change. The finish-line cape goes round the widest of the ten, and each of its squares is an edge of its own: 3.5 KB more there
  const zbad = [], wanted = new Set(everywhere.map(([id, p]) => W.WORLD[p][1] ? "world-" + p : id + "-" + p)); let zl = 0;
  for (const k of wanted) for (const e of ["", "-lite"]) { const f = dir + k + e + ".w3d.gz"; if (!has(f)) { zbad.push([k + e, "missing"]); continue; }
    const z = fs.readFileSync(path.join(root, f)), B = zlib.gunzipSync(z), h = JSON.parse(B.subarray(8, 8 + B.readUInt32LE(4)).toString()), n = h.n[1]; if (e) zl += n; if (n > (e ? k === "world-throneseat" ? 8400 : 6500 : 32000) || n < 60) zbad.push([k + e, n]); if (z.length > (e ? k === "turtle-flagcape" ? 44000 : 40000 : 106000)) zbad.push([k + e, z.length]); }
  check("the world's pieces: there, and light", !zbad.length && zl / wanted.size < 2600, [zbad, zl / wanted.size, wanted.size]);
  if (process.env.ALL) console.log(zbad.map(x => x.join(" ")).join("\n"));
  const extra = fs.readdirSync(path.join(root, dir)).filter(f => { const k = f.replace(/(-lite)?\.w3d(\.gz)?$/, ""); return !wanted.has(k) && !keys.includes(k); }); check("no file that nobody can wear", !extra.length, extra);
  console.log((fail ? "FAILED" : "OK") + ` check-v23590: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
