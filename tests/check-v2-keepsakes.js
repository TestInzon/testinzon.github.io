// check-v2-keepsakes: a small sculpture from each of the fifteen places of the world (the owner, 28 Dec 2026: "maybe an accessory or something", "Or sculpture that can go in
// their house or something", "a keepsake for the house sounds great"). It is given the first time the quest of its place is done and is never sold.
// Fails if: a place gives none, or gives it twice, or a day's shells change by it; one can be bought; a guest loses theirs at sign-up; the lodge doesn't bring the necklace;
// a name differs between the plate, the list and the window, or is missing in a language; a shape, its paint or its picture is missing or heavy; the garage can't hold one.
//   node tests/check-v2-keepsakes.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), kb = f => fs.existsSync(path.join(root, f)) ? fs.statSync(path.join(root, f)).size / 1000 : 0;
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, K = C.KEEPS, P = Object.keys(K), copy = o => JSON.parse(JSON.stringify(o)), NOW = 1798500000000, at = d => ({ day: 20815 + d, now: NOW + d * 864e5, stamp: NOW + d * 864e5 });
const quest = (h, place, d) => C.apply(h, { type: "quest", place }, at(d || 0)), start = { purse: { earned: 100, spent: 0, today: 0, dayAt: 1 } };

// 1. Given
check("fifteen places, a keepsake each", P.length === 15 && P.every(p => C.THINGS["keep" + p] && C.THINGS["keep" + p][0] === "table" && C.keepOf("keep" + p) === p) && !C.keepOf("cloud") && !C.keepOf("keepconstructor") && !C.keepOf(""));
check("the quest of every place gives its own, and says so", P.every(p => { const r = quest(start, p); return r && r.keep === p && r.h.owned["h-keep" + p] === 1 && Object.keys(r.h.owned).filter(k => /^h-/.test(k)).length === 1; }), P.filter(p => !quest(start, p)));
{ const one = quest(start, "harvest"), again = quest(one.h, "harvest"), next = quest(one.h, "harvest", 1);
  check("once: the same day nothing, the next day shells alone", again === null && next && !next.keep && next.got === one.got && next.h.owned["h-keepharvest"] === 1, [again, next && next.keep, next && next.got, one.got]);
  check("the shells of a quest are what they were", one.got === C.P.quest && C.balance(one.h) === 100 + C.P.quest, one.got); check("what was there before is untouched", JSON.stringify(start.owned) === undefined); }
{ let h = copy(start); P.forEach(p => { h = quest(h, p).h; }); check("all fifteen in one day, and all kept", P.every(p => h.owned["h-keep" + p] === 1)); }
{ const r = quest(start, "lodge"); check("milk and honey brings the necklace, no other place does", r.h.owned["w-milkhoney"] === 1 && P.filter(p => p !== "lodge").every(p => !quest(start, p).h.owned["w-milkhoney"])); }
check("a place nobody knows gives nothing", ["hall", "constructor", "", null].every(p => quest(start, p) === null));
// 2. Never sold
check("no shells buy one", P.every(p => C.price("h-keep" + p) === 0 && !C.buy({ purse: { earned: 9000, spent: 0 } }, "h-keep" + p)));
// 3. A guest's come along
{ const g = quest({}, "beach").h, first = C.apply({}, { type: "guest", n: 41, house: g }, at(0)), had = C.apply(copy(start), { type: "guest", n: 41, house: Object.assign({ born: 7 }, g, { owned: { "h-keepbeach": 1, "h-cloud": 1, "v-glider": 1, "w-milkhoney": 1 } }) }, at(0));
  check("into a new account", !!first && first.h.owned["h-keepbeach"] === 1, first && first.h.owned); check("and into one that has its own, but nothing that costs shells", !!had && had.h.owned["h-keepbeach"] === 1 && had.h.owned["w-milkhoney"] === 1 && !had.h.owned["h-cloud"] && !had.h.owned["v-glider"], had && had.h.owned); }
// 4. In the garage
{ const h = P.reduce((h, p) => quest(h, p).h, copy(start)), L = P.map(p => ["keep" + p, -271, -130, 343]); const s = C.sayRoom(L); check("a garage holds them like anything else, in one line", C.roomOf(C.setRoom(h, "koala", L), "koala").length === C.MOST && s.length < 500 && C.roomOf({ owned: {}, rooms: { koala: "keepbeach" } }, "koala").length === 0, s.length); check("and a friend sees them there", C.roomOf({ r: "keepbeach.1.2.3 keepcellar" }, "koala", true).length === 1); }
// 5. Names
const ko = /[가-힣]/, words = (/var THING = \{([\s\S]*?)\n  \};/.exec(read("things.js")) || [])[1] || "", W = Function("return {" + words + "}")();
check("the place and the piece in both languages", P.every(p => K[p].length === 4 && !ko.test(K[p][0] + K[p][2]) && ko.test(K[p][1]) && ko.test(K[p][3])));
check("called the same on the plate, in the list and in the window", P.every(p => W["keep" + p] && W["keep" + p][0] === K[p][2] && W["keep" + p][1] === K[p][3]), P.filter(p => !W["keep" + p] || W["keep" + p][0] !== K[p][2]));
const vq = read("verse-quest.js"), ho = read("house.js"), f3 = read("furnish3d.js"); check("the window of the quest shows it", /keepsake\(out\.keep\) \+ brings\(/.test(vq) && /assets\/house\/things\/keep' \+ p \+ '\.webp/.test(vq)); check("My house has a shelf for them, and no price on it", /C\.keepOf\(k\) \? "keeps"/.test(ho) && /if \(!owned && C\.keepOf\(k\)\)/.test(ho));
check("the plate is written in the player's language, and again when it changes", /C\.KEEPS\[C\.keepOf\(name\)\]/.test(f3) && /addEventListener\('tp-lang-change', again\)/.test(f3) && /removeEventListener\('tp-lang-change', again\)/.test(f3));
// 6. The files. A keepsake is a whole small place, so it may weigh more than a cushion, but only whoever has one fetches it
const file = p => [kb(`furnish/keep${p}.thing.gz`), kb(`furnish/keep${p}.webp`), kb(`assets/house/things/keep${p}.webp`), kb(`furnish/keep${p}.thing`)], heavy = P.filter(p => { const [a, b, c, d] = file(p), big = p === "mountain"; return !(a > 5 && a < (big ? 125 : 72) && b > 5 && b < (big ? 150 : 112) && c > 3 && c < 45 && d > 20); });
check("a shape, its paint and a picture for each, none too heavy", !heavy.length, heavy.map(p => [p, ...file(p)]));
const faces = p => { const b = fs.readFileSync(path.join(root, `furnish/keep${p}.thing`)), n = b.readUInt16LE(2); return JSON.parse(b.subarray(4, 4 + n).toString()).parts.reduce((s, x) => s + x[2], 0); }; { const L = P.map(p => { try { return [p, faces(p)]; } catch (e) { return [p, 1e9]; } }); check("light enough for a phone", L.every(([p, n]) => n < (p === "mountain" ? 14000 : 10000)), L.filter(([p, n]) => n >= 10000)); }
check("what turns has its part", P.every(p => { const m = new RegExp("keep" + p + ": \\{[^}]*turn: \\['(\\w+)'").exec(f3); if (!m) return true; const b = fs.readFileSync(path.join(root, `furnish/keep${p}.thing`)), n = b.readUInt16LE(2); return JSON.parse(b.subarray(4, 4 + n).toString()).parts.some(x => x[0] === m[1] && x[3]); }));
console.log((fail ? "FAILED " : "") + "check-v2-keepsakes: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
