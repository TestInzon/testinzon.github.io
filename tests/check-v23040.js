// check-v23040: a badge for everybody after a round of Stamp the Word (the owner, 26 Dec 2026: "after each round
// they should receive the little badges"). The rule (stamp-titles.js) is run here, thousands of made-up rounds too;
// that each badge lands once, on time and never over the points is tests/lands.mjs, the art tests/check-v2910.js.
//   node tests/check-v23040.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const T = require(path.join(root, "stamp-titles.js")).TPStampTitles, st = read("stamp.html"), app = read("app-common.js"), fv = read("fast-victorious.html");
const seat = (stWords, stVerse, stF, more) => Object.assign({ stWords, stVerse, stF }, more), one = (p, o) => T.give(Object.assign({ players: { a: p }, verses: 5, matchRound: 1 }, o)).a;
// what earns which
check("no slip: Without spot", one(seat(20, 3, "0.0.20.0")) === "clean");
check("but not for a word or two", one(seat(3, 0, "0.0.3.0")) !== "clean");
check("every verse: Sealed to the end", one(seat(30, 5, "2.0.12.0")) === "sealed");
check("skipping isn't sealing, nor keeping them all", !["sealed", "whole", "clean"].includes(one(seat(12, 5, "9.2.9.0"))));
check("fifteen in a row: Steady steps, nine in Korean", one(seat(30, 1, "2.0.15.0")) === "steps" && one(seat(18, 1, "2.0.9.0"), { ko: true }) === "steps" && one(seat(18, 1, "2.0.9.0")) !== "steps");
check("words won back: Lost and found", one(seat(12, 1, "3.0.6.2")) === "found");
const next = (w, last, o) => one(seat(w, 1, "3.0.6.0"), Object.assign({ share: { a: last }, matchRound: 2 }, o));
check("five more than the round before, three in Korean", next(14, 9) === "strong" && next(13, 9) === "kept" && next(12, 9, { ko: true }) === "strong" && next(11, 9, { ko: true }) === "kept" && next(9, 0) === "kept");
check("one or two verses are no scroll to seal", one(seat(12, 2, "2.0.6.0"), { verses: 2 }) === "whole" && one(seat(12, 3, "2.0.6.0"), { verses: 3 }) === "sealed");
{ const t = (a, b, bot, o) => T.give(Object.assign({ players: { a: seat(a, 1, "1.0.4.0"), b: seat(b, 1, "1.0.4.0"), c: seat(bot, 1, "1.0.4.0", { isBot: true }) }, verses: 5, matchRound: 1, teams: true, was: { a: "voice" } }, o)).a;
  check("a hundred words together are people's, sixty in Korean; a computer player adds none", t(60, 40, 0) === "stones" && t(60, 39, 50) === "cord" && t(100, 0, 0) === "cord" && t(40, 20, 0, { ko: true }) === "stones"); }
check("many slips and still going: Up again", one(seat(6, 1, "5.0.2.0")) === "again");
check("the first round, and the third", one(seat(6, 1, "1.0.3.0")) === "deep" && one(seat(6, 1, "1.0.3.0"), { matchRound: 3 }) === "lamp");
check("no word at all still gets something kind", one(seat(0, 0, "")) === "listen" && one({ heldOut: true }) === "listen");
{ const two = { a: seat(20, 3, "2.0.8.0"), b: seat(12, 1, "2.0.5.0") }, c = { 0: { by: "a" }, 1: { by: "a" }, 2: { by: "b" } };
  check("most verses first: Quick to hear, only with somebody to be quicker than", T.give({ players: two, claims: c, verses: 5 }).a === "swift" && one(seat(20, 3, "2.0.8.0"), { claims: c }) !== "swift");
  check("one first verse isn't enough", T.give({ players: two, claims: { 0: { by: "a" } }, verses: 5 }).a !== "swift"); }
check("a page from before doesn't tell how it went, so nothing is claimed", !["clean", "sealed", "whole"].includes(one({ stWords: 30, stVerse: 5 })));
check("the same badge doesn't come twice running while another fits", one(seat(20, 5, "0.0.20.0"), { was: { a: "clean" } }) === "sealed" && one(seat(0, 0, ""), { was: { a: "listen" } }) === "listen");
// thousands of rounds: everybody always gets one that exists, and every one can be had
let x = 7; const rnd = n => (x = (x * 48271) % 2147483647) % n, seen = {}, kept = {}; let odd = 0, lost = 0;
for (let g = 0; g < 6000; g++){ const players = {}, claims = {}, share = {}, was = {}; for (let i = 0; i <= rnd(10); i++){ const w = rnd(4) ? rnd(45) : 0; players["p" + i] = rnd(12) ? seat(w, rnd(7) - 1, [rnd(9) * rnd(2), rnd(3) ? 0 : 1, Math.min(w, rnd(40)), rnd(3) ? 0 : rnd(4)].join(".")) : { heldOut: true }; share["p" + i] = rnd(40); was["p" + i] = T.LIST[rnd(12)]; }
  for (let v = 0; v < 5; v++) if (rnd(2)) claims[v] = { by: "p" + rnd(10) };
  const teams = !(g % 4), out = T.give({ players, claims, verses: 5, ko: !!rnd(2), matchRound: 1 + rnd(5), share, was, teams }), k = Object.values(out);
  if (k.length !== Object.keys(players).length || k.some(b => !T.def(b))) odd++; if (teams && new Set(k).size !== 1) odd++; if (!teams && k.some(b => ["voice", "stones", "cord"].includes(b))) odd++; k.forEach(b => { seen[b] = 1; });
  Object.keys(out).forEach(id => { const c = T.counts({ players, claims, verses: 5, ko: false, matchRound: 2, share, teams }, id), b = T.give({ players, claims, verses: 5, ko: false, matchRound: 2, share, teams })[id];
    if (T.COUNTS.includes(b) && players[id].stWords && !c.includes("st_" + b)) lost++; if (c.length && !players[id].stWords) lost++; c.forEach(a => { kept[a] = 1; }); }); }
check("6,000 rounds: one for each, in a team match the same for all", !odd, odd); check("every badge can be had", T.LIST.every(k => seen[k]), T.LIST.filter(k => !seen[k]));
check("a badge that counts as an achievement always brings it, and nobody gets one for a round without a word", !lost && Object.keys(kept).sort().join() === "st_sealed,st_stones,st_strong", { lost, kept });
check("a better badge doesn't take the achievement away", one(seat(30, 5, "0.0.30.0")) === "clean" && T.counts({ players: { a: seat(30, 5, "0.0.30.0") }, verses: 5 }, "a").join() === "st_sealed");
check("in a team match one's own two count as well, and the badge stays the same for all", T.counts({ players: { a: seat(30, 5, "2.0.9.0"), b: seat(80, 1, "0.0.1.0") }, verses: 5, share: { a: 20 }, teams: true }, "a").join() === "st_sealed,st_strong,st_stones");
// the seat's four numbers
check("four numbers there and back", T.word({ slips: 3, skips: 1, run: 22, won: 4 }) === "3.1.22.4" && T.facts({ stF: "3.1.22.4" }).run === 22 && T.word({ slips: NaN, skips: -3, run: 1e9, won: 1.4 }) === "0.0.9999.1");
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", i); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };
const facts = new Function(fn(st, "stFacts") + "; return stFacts")(), play = (o) => Object.assign({ masks: [[1, 2], [0, 3, 5], [4]], log: {}, back: 0, verseIdx: 0, wordIdx: 0, best: 3 }, o);
check("a word missed twice, or missed and hinted, is one slip", facts(play({ log: { 1: { m: [3, 3], h: [3, 5] } } })).slips === 2);
check("won back: the words of one's own verses stamped right", facts(play({ back: 2, verseIdx: 1, wordIdx: 2, log: { 0: { m: [2], h: [] } } })).won === 3 && facts(play({ back: 0, verseIdx: 2 })).won === 0);
// how the pages use it
check("the numbers travel with the points and are wiped with them", /stF: TPStampTitles\.word\(stFacts\(stPlay\)\)/.test(fn(st, "stWriteProgress")) && /\/stF"\] = null/.test(fn(st, "stSeatReset")) && /stF: TPStampTitles\.word\(sim\.facts\)/.test(fn(st, "botWriteProgress")));
check("one page gives them out, in the same write as the points", /updates\.stBadges = \{ round: room\.round \|\| 1/.test(fn(st, "stBankWrite")) && (st.match(/TPStampTitles\.give\(/g) || []).length === 2);
check("a badge of another round never shows", /b\.round === \(room\.round \|\| 1\)/.test(fn(st, "stBadgeOf")));
check("both games share the landing", /TPBadges\.make\(\{/.test(st) && /TPBadges\.make\(\{/.test(fv) && [st, fv].every(s => s.indexOf("round-badges.js") < s.indexOf("TPBadges.make(")));
check("the points land before the first badge", /landEach: \(b\.at - landStart\) \/ k/.test(fn(st, "stRecapSchedule")));
const names = T.LIST.map(k => (app.match(new RegExp('"st\\.b\\.' + k + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)" \\}')) || []).slice(1));
check("every badge has a name in both languages, each its own", names.every(n => n.length === 2 && /[가-힣]/.test(n[1]) && !/[가-힣]/.test(n[0])) && new Set(names.map(n => n[0])).size === names.length && new Set(names.map(n => n[1])).size === names.length, names.filter(n => n.length !== 2).length);
const ach = [...app.matchAll(/"ach\.[\w]+\.name":\s*\{ en: "([^"]+)", ko: "([^"]+)"/g)]; const same = ach.filter(a => names.some(n => n[0] === a[1] || n[1] === a[2])).map(a => a[1]);
check("only the three that count are called like an achievement, and by the very same words", ach.length > 30 && same.length === 3 && T.COUNTS.every(k => { const n = names[T.LIST.indexOf(k)]; return ach.some(a => a[0].startsWith('"ach.st_' + k + ".") && a[1] === n[0] && a[2] === n[1]); }), same);
check("each has its badge's own drawing", T.COUNTS.every(k => app.includes('{ id: "st_' + k + '", art: "str_' + k + '"')));
// the table: the one place there is for somebody alone in a room (a draft of this version worked its rows out and never wrote them)
{ const i = st.indexOf("\nfunction stRenderScoreboard("), f = st.slice(i, st.indexOf("\n}", i)); check("the scoreboard's rows are written, once each time they change", (f.match(/body\.innerHTML = rowsHTML;/g) || []).length === 1 && /body\.__h !== rowsHTML/.test(f)); }
console.log(`check-v23040: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
