// check-v24260: paint for the vehicles (the owner, 26 Dec 2026: "also custom colours on the vehicles should be purchaseable").
// Fails if: a paint is had without its price, or for something that isn't a vehicle; one bought for the glider shows on the
// skateboard; it shows without being owned, or on somebody whose page doesn't know it; a picture, a name in either language
// or a reading of the colour is missing; the flat road, the podium or My house forget it; paint changes how fast anybody is.
//   node tests/check-v24260-paint.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), kb = f => fs.existsSync(path.join(root, f)) ? fs.statSync(path.join(root, f)).size / 1000 : 0;
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, P = Object.keys(C.PAINTS), R = ["car", ...Object.keys(C.RIDES)], IDS = Object.keys(C.COLS);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), lum = h => { const [r, g, b] = hex(h).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

// 1. The shop
check("eight paints, each with a body, darker parts and thin lines", P.length === 8 && P.every(p => C.PAINTS[p].length === 3 && C.PAINTS[p].every(h => /^#[0-9a-f]{6}$/.test(h))));
check("60 each, for every vehicle and for the character's own car", R.every(r => P.every(p => C.price("p-" + r + "-" + p) === 60)));
check("nothing else has a price", ["p-boat-mint", "p-car", "p-car-sky", "p-car-mint-x", "p-constructor-mint", "p-car-constructor", "p-car-toString", "p--mint"].every(x => C.price(x) === 0));
const h = C.buy({ purse: { earned: 500, spent: 0 } }, "p-glider-mint"); check("the price leaves the purse, once", C.balance(h) === 440 && !C.buy(h, "p-glider-mint"));
// 2. Where it shows
const own = { "v-glider": 1200, "v-skateboard": 300, "p-glider-mint": 60, "p-car-grape": 60 }, look = (o, id = "koala") => C.lookOf(Object.assign({ owned: own }, o), id);
check("one paint is for one vehicle, whoever rides it", look({ ride: "glider", paint: { glider: "mint", car: "grape" } }).paint === "mint" && look({ ride: "glider", paint: { glider: "mint" } }, "magpie").paint === "mint" && look({ paint: { glider: "mint", car: "grape" } }).paint === "grape" && !look({ ride: "skateboard", paint: { glider: "mint" } }).paint);
check("what isn't owned doesn't show", !look({ paint: { car: "mint" } }).paint && !look({ ride: "glider", paint: { glider: "grape" } }).paint && !look({ ride: "motorbike", paint: { motorbike: "mint" } }).paint);
check("somebody else's page takes only what it knows", C.paintOf({ paint: "mint" }) === "mint" && ["constructor", "neon", 7, null, { a: 1 }, "<img>"].every(p => C.paintOf({ paint: p }) === ""));
check("a new paint is a new look, so every screen draws it again", C.lookKey({ ride: "v-glider" }) !== C.lookKey({ ride: "v-glider", paint: "mint" }) && C.lookKey({ paint: "mint" }) !== C.lookKey({ paint: "grape" }) && C.lookKey({ paint: "neon" }) === C.lookKey({}));
{ let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, L = Array.from({ length: 600 }, (x, i) => C.botLook({}, IDS[i % 10], rnd)); const n = L.filter(l => l.paint).length; check("bots paint theirs too, some of them, in all eight", n > 150 && n < 330 && L.every(l => !l.paint || C.paintOf(l)) && new Set(L.map(l => l.paint)).size === 9, n); }
// 3. The colours themselves
check("told apart from each other", P.every((a, i) => P.slice(i + 1).every(b => { const [x, y] = [hex(C.PAINTS[a][0]), hex(C.PAINTS[b][0])]; return Math.hypot(...x.map((v, k) => v - y[k])) > .25; })));
check("the thin lines stand out on the body, and the darker parts are darker", P.every(p => contrast(C.PAINTS[p][0], C.PAINTS[p][2]) >= 1.9 && lum(C.PAINTS[p][1]) < lum(C.PAINTS[p][0])), P.map(p => [p, +contrast(C.PAINTS[p][0], C.PAINTS[p][2]).toFixed(2)]));
// 4. Pictures and words
const pics = P.flatMap(p => Object.keys(C.RIDES).map(r => `assets/house/paint/${r}-${p}.webp`).concat(IDS.map(id => `assets/house/paint/${id}-car-${p}.webp`)));
check("a picture of each, " + pics.length + ", and none over 16 KB", pics.every(f => kb(f) > .8 && kb(f) < 16), pics.filter(f => !(kb(f) > .8 && kb(f) < 16)));
const goods = read("goods.js"); const ho = read("house.js"), coat = goods.slice(goods.indexOf("var COAT = {"), goods.indexOf("function ko")); check("a name in English and in Korean", ["own", ...P].every(p => { const m = new RegExp("\\b" + p + ': \\["([^"]+)", "([^"]+)"\\]').exec(coat); return m && /[a-z]/i.test(m[1]) && /[가-힣]/.test(m[2]); }));
check("the usual colours are named as free, in both languages", (ho.match(/usual colours are always free/g) || []).length === 2 && (ho.match(/원래 색은 언제나 무료/g) || []).length === 2); check("each character's usual colour has its dot", IDS.every(id => new RegExp("\\b" + id + ': "#[0-9a-f]{6}"').test(ho.slice(ho.indexOf("var USUAL"), ho.indexOf("var RIDES")))));
// 5. Everywhere a vehicle is drawn
const r3 = read("race3d.js"), h3 = read("house3d.js"), rb = read("race-bar.js"), ac = read("app-common.js");
check("the 3D race paints cars and vehicles", /function build\(plain, paint\)/.test(r3) && /mountUp\(ride, paint\)/.test(r3) && /rideOf\(r\), paintOn\(r\)(, r\.ghost)?\)/.test(r3)); check("and a painted car leaves the memory with its last driver", /g\.drop = /.test(r3) && /--this\.shell\.users/.test(r3));
check("the podium and My house do too", /avatarPaint\(o\.people\[id\]\)/.test(read("podium3d.js")) && /parked\(id, ride, false, paint\)/.test(read("podium3d-places.js")) && /vehicle\(w\.ride, id, w\.paint\)/.test(h3)); check("the glider's straps go with the pilot", /dispose\(\) \{\s*this\.hold\(null\);/.test(read("characters3d.js")));
{ const of = JSON.parse("{" + /SD_VEHICLE_OF = \{([^}]*)\}/.exec(rb)[1].replace(/(\w+):/g, '"$1":') + "}"), sd = rb.slice(rb.indexOf("const SD_VEHICLES"), rb.indexOf("function sdWheel")), co = rb.slice(rb.indexOf("const SD_COAT"), rb.indexOf("function sdVehicleKey"));
  check("on the flat road every character's car changes colour: each named colour is in its drawing", Object.values(of).every(v => { const c = new RegExp("\\b" + v + ": \\{([^}]*)\\}").exec(co), i = sd.search(new RegExp("\\n  " + v + ":")), d = sd.slice(i, sd.indexOf("w: [", i)); const k = c ? c[1].match(/#\w{6}/g) : []; return k.length > 1 && /: 0/.test(c[1]) && k.every(x => d.includes('"' + x + '"')); })); }
check("a page without the shop's list still draws the usual colours", /window\.TPShellsCore \? TPShellsCore\.paintOf/.test(ac)); check("no paint changes a speed", !/paint[^;\n]*(speed|\.v\s*=|vel)/.test(r3)); check("a reset takes it off", /delete l\.paint/.test(read("fresh.js")));
check("How shells work says that paint is for all your characters", /A vehicle, its paint and [^"]* are for all your characters/.test(read("shells.js")) && /탈것과 그 색[^"]*내 캐릭터 모두/.test(read("shells.js")));
console.log(`${fail ? "FAILED" : "PASS"} check-v24260-paint: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
