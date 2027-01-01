// check-v2-field.js · the field in Harvest in numbers (field-core.js), and learning a verse step by step (world-verse.js, learnSteps). Run: node tests/check-v2-field.js
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib"), root = path.join(__dirname, ".."), C = require("../field-core.js"), read = f => fs.readFileSync(path.join(root, f), "utf8");
let ok = 0; const bad = []; const check = (n, v, x) => { if (v) ok++; else { bad.push(n); console.log("FAIL " + n + (x === undefined ? "" : ": " + JSON.stringify(x))); } };

/* the land's file and the beds */
const b = zlib.gunzipSync(fs.readFileSync(path.join(root, "places3d/beyond/harvest.land.gz"))), head = JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)).toString()), L = C.beds(head.book);
const COUNT = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
check("a bed for each of the 404 verses", L.length === 404 && new Set(L.map(e => e.k)).size === 404, L.length);
COUNT.forEach((n, i) => check("chapter " + (i + 1) + " has its " + n + " beds", L.filter(e => e.c === i + 1).length === n && L.some(e => e.k === (i + 1) + ":" + n)));
{ let near = 9; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const dx = Math.abs(L[i].x - L[j].x) - 2.1, dz = Math.abs(L[i].z - L[j].z) - 1.24; near = Math.min(near, Math.max(dx, dz)); } check("no two beds touch", near > .25, near); }
check("nobody plants the road: every bed two metres from it", L.every(e => head.road.concat(...head.ways).every(p => Math.hypot(p[0] - e.x, p[1] - e.z) > 3)));
check("like an open book: 1 to 11 on one side of the road, 12 to 22 on the other", L.every(e => e.c < 12 ? e.x > -177 : e.x < -177));
check("one stands at the bed one stands at", L.every(e => C.at(L, e.x, e.z) === e && C.at(L, e.x + .9, e.z + .5) === e) && C.at(L, 0, 0) === null);

/* the farm round it (world-farm.js) */
{ const F = head.farm, way = [head.road, ...head.ways].map(w => { const o = []; for (let i = 0; i < w.length - 1; i++) for (let k = 0; k < 8; k++) o.push([w[i][0] + (w[i + 1][0] - w[i][0]) * k / 8, w[i][1] + (w[i + 1][1] - w[i][1]) * k / 8]); return o; }).flat(), off = (x, z) => Math.min(...way.map(p => Math.hypot(p[0] - x, p[1] - z)));
  for (const k of ["bale", "sunflower", "pumpkin", "scarecrow", "silo", "barn"]) check("no " + k + " stands in a way", F[k].every(e => off(e[0], e[1]) > 1.9), k);
  check("no fence runs across a way", F.fence.every(e => [0, .5, 1].every(u => off(e[0] + Math.cos(e[2]) * 2.35 * e[3] * u, e[1] - Math.sin(e[2]) * 2.35 * e[3] * u) > 1.9)));
  check("nothing of the farm stands on a verse's bed", Object.keys(F).every(k => F[k].every(e => L.every(b => Math.hypot(b.x - e[0], b.z - e[1]) > 1.6))));
  for (const f of ["farm", "farm-s"]) { const m = zlib.gunzipSync(fs.readFileSync(path.join(root, "places3d/beyond/" + f + ".gz"))), h = JSON.parse(m.subarray(8, 8 + m.readUInt32LE(4)).toString()); check(f + ": every thing the farm asks for is in the file", [...Object.keys(F), "wheel", "tail", "hen"].every(k => h.models[k] && h.models[k].lods.length === (f === "farm" ? 3 : 2)) && ["barn", "silo", "cart", "pump", "gate"].every(k => h.models[k].walls)); check(f + ": the file ends where the last one ends", Object.values(h.models).every(o => o.lods.every(l => 8 + m.readUInt32LE(4) + l.at + l.n * (6 + 3 + 3 + 3 + 8 + 4) + l.t * 6 <= m.length))); } }

/* how it grows: Your verses' own rule */
const src = read("review.js"), cut = src.slice(src.indexOf("//__RV_ENGINE_START__"), src.indexOf("//__RV_ENGINE_END__")), E = new Function(cut + "; return { rvApply, rvPortion, rvEmpty, RV_GAPS };")();
check("the days are Your verses' days", String(E.RV_GAPS) === String(C.DAYS), E.RV_GAPS);
{ const st = E.rvEmpty(); let day = 100; st.r["5:9"] = { b: 1, d: 101, n: false, l: 0, t: 0 }; const seen = [C.stage(st.r["5:9"])], at = []; for (let i = 0; i < 4; i++) { day = st.r["5:9"].d; at.push(day - 100); E.rvApply(st, "5:9", true, day, day * 864e5, "niv2011"); seen.push(C.stage(st.r["5:9"])); }
  check("sown, the blade, the ear, the full grain, harvested: one stage for each later day it is right", String(seen) === "1,2,3,4,5", seen); check("that is after 1, 4, 11 and 25 days", String(at) === "1,4,11,25", at);
  E.rvApply(st, "5:9", false, 200, 1, "niv2011"); const l = C.look(st.r["5:9"], true); check("a miss takes nothing away, it only leans", l.stage === 5 && l.tired && l.due, l); E.rvApply(st, "5:9", true, 201, 1, "niv2011"); check("and stands straight again once it is right", !C.look(st.r["5:9"]).tired && C.stage(st.r["5:9"]) === 5); }
{ const st = E.rvEmpty(); st.r["1:1"] = { b: 1, d: 101, n: false, l: 0, t: 0 }; E.rvApply(st, "1:1", true, 101, 1); E.rvApply(st, "1:1", "near", 104, 1); check("nearly right: it stays as tall as it was", C.stage(st.r["1:1"]) === 2); }
check("a record from before the log counts too", C.stage({ b: 3, d: 9 }) === 3 && C.stage(null) === 0 && C.stage({}) === 1);
{ let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 400; k++) { const st = E.rvEmpty(); st.r["2:2"] = { b: 1, d: 1, n: false, l: 0, t: 0 }; let was = 1, down = false; for (let i = 0; i < 30; i++) { E.rvApply(st, "2:2", rnd() < .6 ? true : rnd() < .3 ? "near" : false, 1 + i * 2, 1); const s = C.stage(st.r["2:2"]); if (s < was) down = true; was = s; } if (down) { check("nothing ever gets smaller", false, st.r["2:2"]); break; } if (k === 399) check("nothing ever gets smaller (400 lives of 30 answers)", true); } }

/* the seed */
const all = L.map(e => e.k);
check("whoever has nothing yet gets three short verses", String(C.next({ m: "all", keys: all }, { r: {} })) === String(C.FIRST.slice(0, 3)));
check("a study plan's next verses, in its order", String(C.next({ m: "plan", keys: ["1:1", "1:2", "1:3", "1:4", "1:5"] }, { r: { "1:1": {}, "1:3": {} } })) === "1:2,1:4,1:5");
check("a plan that is learned asks for nothing", C.next({ m: "plan", keys: ["1:1"] }, { r: { "1:1": {} } }).length === 0);
check("without a plan: what follows the newest one", String(C.next({ m: "all", keys: all }, { r: { "3:20": { b: 1, d: 50 }, "1:1": { b: 1, d: 20 } } })) === "3:21,3:22,4:1", C.next({ m: "all", keys: all }, { r: { "3:20": { b: 1, d: 50 }, "1:1": { b: 1, d: 20 } } }));

/* what shines today (2 Jan 2027): the chosen verses before all others, and nothing that could be said before is taken away */
{ const due = ["1:1", "2:2", "3:3", "4:4", "5:5", "6:6"], now = ["1:1", "2:2", "3:3", "4:4"], lit = s => { const o = C.lights(s, due, now); return [Object.keys(o.lit).sort().join(), o.own, now.every(k => o.due[k]) && Object.keys(o.lit).every(k => o.due[k])]; };
  check("nothing chosen: today's own shine, as before", String(lit({ m: "all", keys: all })) === "1:1,2:2,3:3,4:4,0,true" && String(lit(null)) === "1:1,2:2,3:3,4:4,0,true");
  check("chosen verses shine alone first, also one that today's ten would have left for tomorrow", String(lit({ m: "set", keys: ["3:3", "5:5", "9:9"] })) === "3:3,5:5,2,true"); check("never more lights than the day asks for", lit({ m: "plan", keys: due })[1] === 4);
  check("once they are said the others light up", String(lit({ m: "plan", keys: ["9:9"] })) === "1:1,2:2,3:3,4:4,0,true"); check("a day that is done asks for nothing more", Object.keys(C.lights({ m: "plan", keys: due }, due, []).lit).length === 0);
  const l = C.look({ b: 2, d: 1 }, true, false); check("without a light a bed can still be said", l.due && !l.lit && C.look({ b: 2, d: 1 }, true).lit); }

/* learning step by step, all 404 verses in all three versions */
require("../world-verse.js"); const g = {}; global.window = g; for (const f of ["translations-niv2011.js", "translations-niv1984.js", "translations-korean.js"]) new Function("window", read(f))(g); const tok = new Function(src.slice(src.indexOf("//__PURE_START__"), src.indexOf("//__PURE_END__")) + "; return tokeniseWords;")(), core = globalThis.TPWorldCore; let worst = 0, most = 0;
for (const v in g.__TRANS_PARTS) for (const ch of g.__TRANS_PARTS[v]) for (const [n, text] of ch.verses) { const T = tok(text), S = core.learnSteps(T, v === "korean" ? 13 : 24), last = S[S.length - 1]; most = Math.max(most, S.length); if (!last.type || S.slice(0, -1).some(s => s.type || !(s.b > s.a) || s.b > T.length || s.a < 0 || !(s.hide > 0 && s.hide < 100)) || S.length === 4 && (S[0].b !== S[1].a || S[1].b !== T.length || Math.abs(S[0].b / T.length - .5) > .21)) { worst++; if (worst < 4) console.log(v, ch.chapter + ":" + n, T.length, JSON.stringify(S)); } }
check("every verse in every version goes from help to none, and ends typed whole", worst === 0, worst); check("never more than four steps", most === 4, most);

/* its words, and what may never be in them */
const F = read("field.js"), words = new Function(F.slice(F.indexOf("var W = {"), F.indexOf("var SEED")) + "; return W;")(); let odd = [];
for (const k in words) { const p = words[k]; const each = Array.isArray(p[0]) ? p[0].map((x, i) => [x, p[1][i]]) : [p]; for (const [en, ko] of each) { if (!en !== !ko) odd.push(k); if (!en) continue; if (!/[가-힣]|^\{r\}: \{s\}$/.test(ko) || /[가-힣]/.test(en)) odd.push(k); const h = s => (s.match(/\{\w+\}/g) || []).sort().join(); if (h(en) !== h(ko)) odd.push(k + " " + h(en) + " " + h(ko)); if (/wither|die[ds]?\b|lost all|missed you|days away|waiting for days/i.test(en)) odd.push("tells off: " + k); } }
check("every word in English and Korean, and nobody is told off", !odd.length, odd);
check("Revelation 14's harvest is about people: it is on no button", !/14:1[4-6]|sickle|낫/.test(F.slice(F.indexOf("var W = {"), F.indexOf("var SEED"))));
/* 29 Dec 2026: in the clip one said the verse standing in the bed, and later in the sheaf */
{ const B = L, odd = []; for (const b of B) for (const x of [b.x - 3, b.x, b.x + 3]) { const [X, Z] = C.beside(b, x); if (B.some(e => C.off(e, X, Z) < .42)) odd.push(b.k); if (Math.hypot(Math.max(0, Math.abs(b.x - X) - 1.0), Math.abs(Math.abs(b.z + .56 - Z))) < .30 && Math.abs(X - b.x) > .9) odd.push(b.k + " at its post"); }
  check("whoever says a verse stands on the grass, in no bed and no sheaf", !odd.length, odd.slice(0, 8)); }
{ const head = f => { const b = zlib.gunzipSync(fs.readFileSync(path.join(root, "places3d/beyond", f))); return JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4))).models.sheaf.lods.map(l => l.t); }, a = head("farm.gz"), b = head("farm-s.gz"); check("the sheaf is full from near and light from afar", a[0] > 4000 && a[1] < 900 && a[2] < 130 && b.length === 2 && b[0] === a[1], [a, b]); }
/* the painted trees out in the world (tools/painted/trees.py): four kinds, each leaf close by, few enough some way off, and the land's own list knows them all */
{ const head = f => { const b = zlib.gunzipSync(fs.readFileSync(path.join(root, "places3d/beyond", f))); return JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4))).models; }, a = head("trees.gz"), s = head("trees-s.gz"), W = read("world-beyond.js"), K = ["oak", "fir", "fruit", "gum"];
  check("four trees, light enough for a whole wood, and all that stands along the ways", K.every(k => a[k].lods.length === 2 && a[k].lods[0].t < 5000 && a[k].lods[1].t < 850 && s[k].lods.length === 1 && s[k].lods[0].t === a[k].lods[1].t) && ['rocka', 'rockb', 'bench', 'lamp', 'plank', 'post', 'rail', 'beam'].every(k => a[k] && s[k].lods[0].t < 300) && Object.keys(a).length === 12, a && K.map(k => a[k].lods.map(l => l.t)));
  check("they come in the order the land counts its kinds", fs.readFileSync(path.join(root, "world-woods.js"), "utf8").includes("NAMES = ['oak', 'fir', 'fruit', 'gum']")); }
/* the woods as far as one sees (world-woods.js) and the river's falls: the simple trees go only once the painted ones are ready, a far tree is two triangles, and no fall has a cut edge (the look at the picture of 29 Dec 2026) */
{ const N = fs.readFileSync(path.join(root, "world-woods.js"), "utf8"), B = fs.readFileSync(path.join(root, "world-beyond.js"), "utf8"), W = fs.readFileSync(path.join(root, "world-water.js"), "utf8"), i = B.indexOf("N.woods({"), r = B.indexOf("TPGL.ready(o.gl, q", i), d = B.indexOf("w.forEach((q, f) => { if (q) { q.removeFromParent()", i);
  check("no wood stands bare: shaders ready first, then the simple trees go", i > 0 && r > i && d > r, [i, r, d]);
  check("a far tree is its own picture on two triangles, small enough on weak devices", N.includes("G.setIndex([0, 1, 2, 0, 2, 3])") && /light \? 96 : 128/.test(N)); check("its pictures are painted on the side, one kind at a time", /gl\.setRenderTarget\(T\);[^\n]*gl\.compile\(set, cam\); \}\); await window\.TPGL\.built\(gl/.test(N) && /for \(const \[k, n\] of NAMES\.entries\(\)\) \{ await/.test(N)); check("far trees open the window on whoever plays, too", N.includes("K.THROUGH"));
  const src = W.slice(W.indexOf("function bent(L)"), W.indexOf("export function worldStream")), bent = new Function("step", src + "; return bent;")((a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }), R = bent([[0, 0, 20, 1], [1, 0, 19.9, 1], [2, 0, 12, 1.2], [3, 0, 11.9, 1.2], [9, 0, 11.6, 1.2]]);
  check("a fall bends over its lip and never runs uphill or back", R.length > 8 && R.every((q, i) => !i || (q[2] <= R[i - 1][2] + 1e-9 && q[0] >= R[i - 1][0] - 1e-9 && q[5] > R[i - 1][5])), R.length); check("white water goes on below it and calms down", R[R.length - 2][4] > .3 && R[R.length - 1][4] < .1, R.map(q => +q[4].toFixed(2))); }
/* the field everybody grows (field-net.js). Firebase's own lines are tried in 13pages/friends-together/world/harvest/rules */
{ check("404 verses counted through, there and back", L.every((e, i) => C.no(e.k) === i + 1 && C.ref(i + 1) === e.k) && !C.no("5:15") && !C.no("0:1") && !C.ref(405) && !C.ref(0));
  const T = "now", H = 36e5, a = C.pour(91, 0, null, "ann", true, 1e9, T); check("the first one plants it", JSON.stringify(a.up) === JSON.stringify({ "by/ann/t": T, "w/91/t": T, "w/91/n": 1, "w/91/p": "ann", "w/91/d": T, "s/91": 1 }) && a.sown && a.grew, a);
  const w = { p: "ann", t: 1e9, d: 1e9, n: 1 }, b = C.pour(91, 1, w, "ben", true, 1e9 + 2 * H, T); check("the next one waters it, and on the same day it doesn't grow", b.up["w/91/w"] === "ben" && b.up["w/91/n"] === 2 && !("s/91" in b.up) && !("w/91/p" in b.up) && !b.grew && b.s === 1, b);
  check("after twenty hours it does", C.pour(91, 1, w, "ben", true, 1e9 + 20 * H + 600, T).up["s/91"] === 2); check("a harvested one stays as it is", !C.pour(91, 5, w, "ben", true, 1e9 + 90 * H, T).grew); check("whoever hides leaves no name", C.pour(91, 1, w, "ben", false, 1e9, T).up["w/91/w"] === "");
  const own = { b: 3, d: 1, h: "1p,2p" }; check("one sees whichever is farther, one's own or everybody's", C.look(own, false, false, 1).stage === 3 && C.look(own, false, false, 5).stage === 5 && C.look(own, false, false, 5).own === 3 && C.look(null, false, false, 2).stage === 2);
  check("the flag stands on one's own, and only where all grow together", C.look(own, false, false, 0).mine && !C.look(null, false, false, 2).mine && !C.look(own, false, false).mine); const N = read("field-net.js"); check("nothing is ever taken out of everybody's field by a page", !/\.(remove|set|push|transaction)\(/.test(N)); check("one step puts it away", /shared: S\.FIELD_SHARED !== false/.test(read("square.js"))); }
console.log(`check-v2-field: ${ok} passed` + (bad.length ? `, ${bad.length} FAILED` : "")); process.exit(bad.length ? 1 : 0);
