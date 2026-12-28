// tests/check-v2-points.js · points in "What's that verse again?" (where-points.js, where-score.js, where-together.js; the owner, 28 December
// 2026: it "can be rewarded for speed", "points system", "beating our own record"; and before: "fair and square no matter what device").
// Fails when: a verse's words are no longer counted as its text has them; points fall before a calm reader has read the verse, in any Bible,
// or for a slow line; somebody gains by a page that lies about its clock, by answering after the book is open, or by guessing; places are
// wrong; easy rounds count for a badge; the calm way ranks anybody; the podium has another place than the library; or the room's page is not white,
// silver, gold and light blue, readable everywhere.   node tests/check-v2-points.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), zlib = require("zlib"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + name + (x === undefined ? "" : "\n      " + JSON.stringify(x))); } };
const Q = require("../where-points.js"), P = require("../where-places.js");
const TEXT = {}; for (const [f0, k] of [["translations-niv2011.js", "niv2011"], ["translations-niv1984.js", "niv1984"], ["translations-korean.js", "korean"]]){ const w = {}; new Function("window", read(f0))(w); TEXT[k] = {}; w.__TRANS_PARTS[k].forEach(c => c.verses.forEach(v => { TEXT[k][c.chapter + ":" + v[0]] = v[1]; })); }
const T = { n: TEXT.niv2011, o: TEXT.niv1984, k: TEXT.korean }, keys = P.VERSES.flatMap((m, c) => Array.from({ length: m }, (_, i) => (c + 1) + ":" + (i + 1))), LV = ["easy", "medium", "tough"], count = s => s.trim().split(/\s+/).length;

// 1. the time to read
for (const t of ["n", "o", "k"]){ const off = keys.filter(k => T[t][k] && Math.abs(Q.words(k, t) - count(T[t][k])) > 1); check(t + ": every verse has the words its text has (404 verses)", keys.length === 404 && !off.length, off.slice(0, 5).map(k => [k, Q.words(k, t), count(T[t][k] || "")])); }
// studies of silent reading: 238 words a minute in English (Brysbaert 2019), 202 in Korean (PMC5469923). Nothing may fall for whoever reads at two thirds of that.
check("a reader a third slower than average has read every verse before anything falls, EN and KO", keys.every(k => Q.read(k, "n", "medium") >= Q.words(k, "n") / (238 * 2 / 3) * 60000 && Q.read(k, "o", "medium") >= Q.words(k, "o") / (238 * 2 / 3) * 60000 && Q.read(k, "k", "medium") >= Q.words(k, "k") / (202 * 2 / 3) * 60000));
check("whoever is quicker than reading gains nothing", keys.every(k => ["n", "o", "k"].every(t => Q.worth(0, Q.read(k, t, "medium"), 20000) === Q.TOP && Q.worth(Q.read(k, t, "medium"), Q.read(k, t, "medium"), 20000) === Q.TOP)));
check("then it falls evenly to half and never below", (r => { let was = 101; for (let ms = 0; ms < 90000; ms += 250){ const w = Q.worth(ms, 8000, 20000); if (w > was || w < 50) return false; was = w; } return Q.worth(18000, 8000, 20000) === 75 && Q.worth(28000, 8000, 20000) === 50; })());
check("the hard way shows a few words, and gives the time for those", Q.read("20:4", "n", "tough") < Q.read("20:4", "n", "medium") && LV.every(l => Q.read("1:1", "k", l) > Q.START));
check("the room waits for the slowest reading, the whole candle and the slowest line", keys.every(k => LV.every(l => ["n", "o", "k"].every(t => Q.limit(k, l) >= Q.read(k, t, l) + Q.win(l) + Q.LATE))) && Math.max(...keys.map(k => Q.limit(k, "medium"))) < 60000);

// 2. one answer
const t0 = 1e12, a = (v, ms, late, t) => ({ v, ms, t: t || "n", at: t0 + ms + (late || 0) }), one = (x, open, g) => Q.one("5:9", x, t0, open, "medium", g), rd = Q.read("5:9", "n", "medium");
check("the exact place", one(a("5:9+", 1000)).pts === 100 && one(a("5:9+", rd + 10000)).pts === 75 && one(a("5:9+", 1e7)).pts === 50);
check("right wherever the same words stand (the page says so with a +)", one(a("13:9+", 1000)).ok);
check("the right chapter: a part; not when it was given", one(a("5:3", 1000)).pts === Q.PART && one(a("5:3", 1000), 0, true).pts === 0);
check("another chapter, not sure, the candle out, nothing: no loss", ["4", "-", "!", ""].every(v => one(a(v, 1000)).pts === 0) && one(null).pts === 0 && one("5:9+").pts === 0 && one({}).pts === 0);
check("a line up to five seconds slow costs nothing", one(a("5:9+", rd, 4900)).pts === 100);
check("a page that says \"at once\" but came late: only the five seconds", one(a("5:9+", 0, rd + 15000)).pts === 75);
check("a time below nought, or none, is no time", one({ v: "5:9+", ms: -5, t: "n", at: t0 + 100 }).pts === 50 && one({ v: "5:9+", t: "n", at: t0 + 100 }).pts === 50);
check("an answer given or changed after the book was open is none", one(a("5:9+", 1000), t0 + 500).ok === true && one({ v: "5:9+", ms: 1000, t: "n", at: t0 + 9000 }, t0 + 5000).pts === 0 && one({ v: "5:9+", ms: 1000, t: "n" }, t0 + 5000).pts === 0);
check("claiming another Bible brings no more time than the slowest of them, and a wrong one is the first", one(a("5:9+", 0, 0, "zz")).pts === 100 && Math.max(...["n", "o", "k"].map(t => Q.read("5:9", t, "medium"))) <= Q.limit("5:9", "medium"));

// 3. a round
{ const run = { k: "1:1,1:2,1:3,1:4,1:5,1:6", i: 5, open: true, t: {}, o: {} }, A = { good: [1, 1, 1, 1, 1, 1], gap: [1, 1, 0, 1, 1, 1], late: [undefined, undefined, undefined, 1, 1, 1], none: [] }; for (let i = 0; i < 6; i++) run.t[i] = t0 + i * 1e5;
  const ks = run.k.split(","), ans = (i, id) => A[id][i] === undefined ? null : { v: A[id][i] ? ks[i] + "+" : "22", ms: 100, t: "n", at: run.t[i] + 100 }, b = Q.board(run, ans, Object.keys(A), "medium");
  check("several in a row bring 5 more each, 20 at the most", b.good.sum === 600 + 5 + 10 + 15 + 20 + 20 && b.good.gain === 120 && Q.most(6) === b.good.sum && b.good.right === 6);
  check("a miss ends the row and takes nothing", b.gap.sum === 500 + 5 + 0 + 5 + 10 && b.gap.was < b.gap.sum);
  check("who came later begins at nought and may still win verses", b.late.sum === 300 + 5 + 10 && b.none.sum === 0);
  check("a verse that isn't open yet brings nothing", Q.board({ ...run, open: false }, ans, ["good"], "medium").good.sum === 500 + 50 && Q.board({ ...run, i: 2, open: false, over: t0 }, ans, ["good"], "medium").good.sum === 205);
  const pl = Q.places({ a: { sum: 5 }, b: { sum: 9 }, c: { sum: 9 }, d: { sum: 0 } }, ["a", "b", "c", "d"]); check("equal points, the same place, in the order of the seats", pl.map(x => x.id + x.place).join() === "b1,c1,a3,d4"); }

// 4. what counts for a badge
{ const s = {}; const src = read("where.js"), tog = read("where-together.js");
  check("Not one failed!: seven verses or more", P.ALL_MIN === 7 && P.FAST === 20 && P.FAST_AT === 90 && P.UPS === 5 && P.UP_FROM === 20);
  check("an easy round, or one of a single chapter, counts for none of them", /own >= P\.ALL_MIN && own === ks\.length && !\(x\.q\.lv === "easy" \|\| x\.q\.c1 === x\.q\.c2\)/.test(tog) && /one\.pts >= P\.FAST_AT && !given\(\)/.test(tog) && /given/.test(src)); }

// 5. the room
const tog = read("where-together.js"), score = read("where-score.js"), css = read("where.css"), kit = read("where.js");
check("points are the room's own way, the calm one is the host's choice", /rway[^\n]*"pts"/.test(kit) && /WAYS/.test(tog));
check("the calm way ranks nobody: podium and table only with points", /function podiumOf\(x\)\{ if \(!x \|\| !x\.over\) return false; if \(united\(\)\) return took\(x\)\.length > 1; if \(!pts\(x\)\) return false;/.test(tog) && /if \(podiumOf\(x\)\) return ended\(x, whole\);/.test(tog));
check("nobody's page tells the others its points", !/\bsum\b\s*:\s*[^\n]*TPStudy\.write|write\([^)]*sum/.test(tog));
check("the book stays shut until everybody has picked or the candle is out", /shutBook/.test(tog));
check("the podium stands in the library, and nothing stands in for it", /place: "library"/.test(score) && /o\.place === "library"\) return import\("\.\/podium3d-library\.js"/.test(read("podium3d.js")));
check("in the scene ten at the most, every face under it", /CREW = 10/.test(score));
{ const S = [...score.slice(score.indexOf("var S = {"), score.indexOf("\n};", score.indexOf("var S = {"))).matchAll(/(\w+):\s*\{ en: "([^"]*)", ko: "([^"]*)"/g)], slots = s => (s.match(/\{\w+\}/g) || []).sort().join(), all = score + tog + kit;
  check("English and Korean, the same gaps, no long dash", S.length > 12 && S.every(m => m[2] && (/[가-힣]/.test(m[3]) || m[2] === m[3] && !/[a-z]{2}/.test(m[2])) && !/[가-힣—–]/.test(m[2]) && !/[—–]/.test(m[3]) && slots(m[2]) === slots(m[3])), S.filter(m => slots(m[2]) !== slots(m[3]) || !/[가-힣]/.test(m[3])).map(m => m[1]));
  const left = S.filter(m => !/^(calm|pts)D$/.test(m[1])).filter(m => (all.match(new RegExp('"' + m[1] + '"', "g")) || []).length < 1).map(m => m[1]); check("no word is left over", !left.length, left); }
{ const word = new RegExp(["ka", "hoot"].join(""), "i"), files = fs.readdirSync(root).filter(f => /\.(js|html|css)$/.test(f)).concat(fs.readdirSync(path.join(root, "tests")).map(f => "tests/" + f)).filter(f => fs.statSync(path.join(root, f)).isFile() && word.test(read(f))); check("no other quiz's name stands anywhere", !files.length, files); }

// 6. the look: "white silver and gold and lightblue". The words on it are measured, by day and at night
{ const block = m => { const i = css.indexOf(m); return css.slice(i, css.indexOf("\n}", i)); }, vars = b => Object.fromEntries([...b.matchAll(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]])), day = vars(block("body.gs.where-page{")), night = { ...day, ...vars(block('html[data-night="midnight"] body.gs.where-page{')) };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), lum = h => rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0), con = (x, y) => { const [p, q] = [lum(x), lum(y)].sort((m, k) => k - m); return (p + .05) / (q + .05); };
  for (const [name, v] of [["day", day], ["night", night]]){ const low = []; for (const ink of ["--gs-ink", "--gs-ink-2", "--gs-ink-3", "--gs-word", "--accent", "--green-text", "--red"]) for (const bg of ["--gs-top", "--gs-mid", "--gs-low", "--gs-solid", "--gs-raise", "--gs-sink"]) if (con(v[ink], v[bg]) < 4.5) low.push([ink, bg, +con(v[ink], v[bg]).toFixed(2)]); check(name + ": every word stands out from every ground (4.5 to 1)", !low.length, low); }
  const purple = [...css.matchAll(/#[0-9A-Fa-f]{6}\b/g)].map(m => m[0]).filter(h => { const [r, g, b] = rgb(h), mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 24) return false; const hue = mx === r ? ((g - b) / (mx - mn) + 6) % 6 * 60 : mx === g ? ((b - r) / (mx - mn) + 2) * 60 : ((r - g) / (mx - mn) + 4) * 60; return hue > 255 && hue < 335; }); check("no purple is left", !purple.length, purple); }
{ const f = zlib.gunzipSync(fs.readFileSync(path.join(root, "places3d/library.w3.gz"))), h = JSON.parse(f.subarray(4, 4 + f.readUInt16LE(2)).toString()); check("the library: whole, the same squeezed and plain, no more than 120,000 triangles, 85,000 on a phone", f.equals(fs.readFileSync(path.join(root, "places3d/library.w3"))) && h.tris <= 120000 && h.lite <= 85000 && fs.statSync(path.join(root, "places3d/library.w3.gz")).size < 420000, h); }
console.log("check-v2-points: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
