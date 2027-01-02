// check-v22790: My house and shells (the owner, 25 Dec 2026: "just shells", "just once the first time they receive it",
// "colour and accessories and vehicles available only through spending shells", "accessories and colours for the single
// character makes sense. vehicle should be available to all avatars once purchased", daily gift "can go up to 12. doubled
// on completing a round of anything", vehicles at 300, 600 and 1,200).
// Fails if: a round, a verse, a chapter, a review, an achievement or a day's gift pays twice; a day pays more than its
// limit; a bot counts as company; something is had without its price; a colour reaches another character; a streak is
// lost at once; a picture, a price or a word in either language is missing; a page that pays has no line to say so; the
// first pop-up could come twice or over a round; real money is anywhere near it; a bought thing changes a race's speed.
//   node tests/check-v22790.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), has = f => fs.existsSync(path.join(root, f)) && fs.statSync(path.join(root, f)).size > 500;
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, P = C.P, HOUR = 3600000, DAY = 24 * HOUR;
const D0 = 20812, at = (d, h = 9) => ({ now: d * DAY + h * HOUR, day: d, stamp: d * DAY + h * HOUR });
const go = (h, ev, d, hour) => { const r = C.apply(h, ev, at(d, hour)); return r ? r : { h, got: 0, parts: [], none: true }; };
const old = () => ({ purse: { earned: 100, spent: 0, today: 0, dayAt: 0 } });
let k = 0; const round = (o = {}) => Object.assign({ type: "round", key: "r" + ++k, pct: 90, words: 30, people: [] }, o);

// The amounts come from P alone, so that a change of one of them is a change in one place. What each must be at least: tests/check-v2-whole-shells.js
const rep = (n, x) => Array.from({ length: n }, () => x), top = n => Math.min(P.reviewMax, P.review * n);
// 1. Rounds
{ let r = go(old(), round(), D0); check("a round alone pays", r.got === P.solo, r.got);
  const twice = { type: "round", key: "same", pct: 90, words: 30 }; r = go(old(), twice, D0); check("the same round never pays twice", go(r.h, twice, D0).none);
  let h = old(), got = []; for (let i = 0; i < P.soloDay + 2; i++){ r = go(h, round(), D0); h = r.h; got.push(r.got); } check("alone, so many a day", got.join() === rep(P.soloDay, P.solo).concat(0, 0).join(), got);
  const by = [1, 2, 3, 4, 9].map(k => go(old(), round({ people: Array.from({ length: k }, (x, i) => "a" + i) }), D0).got); check("the more together, the more for each, up to four others and no further", by.join() === P.tog.concat(P.tog[3]).join() && P.tog.length === 4 && P.tog.every((n, i) => n > (P.tog[i - 1] || P.solo)), by);
  check("under 60% or a handful of words pays nothing, and says why", go(old(), round({ pct: 59 }), D0).note === "low" && go(old(), round({ words: 4 }), D0).got === 0);
  const few = o => go(old(), round(o), D0); check("everything right in a round of four words: not told to get 60% right, but how many words it takes", few({ pct: 100, words: 4 }).note === "few" && few({ pct: 30, words: 4 }).note === "low" && few({ pct: 100, words: 5 }).got > 0);
  h = old(); got = []; for (let i = 0; i < P.samePair + 2; i++){ r = go(h, round({ people: ["a"] }), D0); h = r.h; got.push(r.got); } check("the same two people, so many a day", got.join() === rep(P.samePair, P.tog[0]).concat(0, 0).join(), got);
  h = old(); let n = 0; for (let i = 0; i < P.togDay + 4; i++){ r = go(h, round({ people: ["a", "b", "c" + i] }), D0); h = r.h; if (r.got) n++; } check("rounds together, so many a day", n === P.togDay, n);
  r = go(old(), round({ people: ["f1", "x"], friends: ["f1", "f9"] }), D0); check("a friend's first round of the week, some more", r.got === P.tog[1] + P.friend, r.parts); check("once a week", go(r.h, round({ people: ["f1", "x"], friends: ["f1"] }), D0).got === P.tog[1]); }
// 2. Learning
{ let r = go(old(), { type: "verses", verses: ["22:20", "22:21"] }, D0); check("new verses, so many each", r.got === 2 * P.verse); check("never again", go(r.h, { type: "verses", verses: ["22:20"] }, D0 + 9).none);
  r = go(old(), { type: "verses", verses: Array.from({ length: P.verseDay + 4 }, (x, i) => "1:" + (i + 1)) }, D0); check("so many a day", r.got === P.verseDay * P.verse); check("the others are still new tomorrow", go(r.h, { type: "verses", verses: ["1:" + (P.verseDay + 1), "1:" + (P.verseDay + 2)] }, D0 + 1).got === 2 * P.verse);
  r = go(old(), { type: "chapter", c: "7" }, D0); check("a chapter once, and it is no round", r.got === P.chapter && !go(go(old(), { type: "gift" }, D0).h, { type: "chapter", c: "7" }, D0).parts.some(p => p.k === "double") && go(r.h, { type: "chapter", c: "7" }, D0 + 3).none);
  r = go(old(), { type: "badge", id: "st_first" }, D0); check("an achievement once, 20, Origin's none", r.got === 20 && go(r.h, { type: "badge", id: "st_first" }, D0 + 3).none && go(old(), { type: "badge", id: "origin_words_100" }, D0).none);
  const rev = (n, all = true, next = D0 + 1) => ({ type: "review", n, all, next });
  check("Reviews by the verse, up to the day's most", [0, 1, 4, 10, 40].map(n => go(old(), rev(n), D0).got).join() === [0, 1, 4, 10, 40].map(top).join() && top(40) === P.reviewMax && go(old(), rev(0), D0).none);
  let h = old(), got = []; for (let d = 0; d < 13; d++){ r = go(h, rev(12, true, D0 + d + 1), D0 + d); h = r.h; got.push(r.got); } check("days in a row, up to so many more", got.join() === got.map((x, i) => P.reviewMax + Math.min(i, P.streak)).join() && got[12] === P.reviewMax + P.streak, got);
  const split = sizes => { let x = old(), sum = 0; for (let d = 0; d < 3; d++){ const q = go(x, rev(9, true, D0 + d + 1), D0 + d); x = q.h; } sizes.forEach((n, i) => { const q = go(x, rev(n, i === sizes.length - 1, D0 + 4), D0 + 3); if (!q.none){ x = q.h; sum += q.got; } }); return sum; };
  check("in pieces or at one go, the same", split([14]) === P.reviewMax + 3 && split(rep(14, 1)) === P.reviewMax + 3 && split([6]) === split([2, 1, 3]), [split([14]), split([6])]);
  r = go(old(), rev(3, false), D0); check("half way pays its verses, and is no finished round", r.got === top(3) && !r.h.rev && !r.h.day.done && !(r.h.week || {})[D0]); check("what Start promises is what comes", C.reviewWorth(r.h, D0, 5) === go(r.h, rev(5), D0).got && C.reviewWorth(old(), D0, 9) === top(9) && C.reviewWorth(old(), D0, 0) === 0);
  check("after the day's reviews only new verses, up to the day's most", go(go(old(), rev(8), D0).h, rev(8), D0).got === P.reviewMax - top(8) && go(go(old(), rev(10), D0).h, rev(5), D0).none);
  const away = C.streakAfter({ n: 9, d: D0, nx: D0 + 5, w: C.weekNo(D0), u: 0 }, D0 + 5); check("days without anything to review cost nothing", away.n === 9, away);
  const missed = C.streakAfter({ n: 9, d: D0, nx: D0 + 1, w: C.weekNo(D0), u: 0 }, D0 + 9); check("a few missed days take a little, never all", missed.n === 5, missed); }
// 3. The daily gift
{ let h = old(), got = [], r; for (let d = 0; d < 9; d++){ r = go(h, { type: "gift" }, D0 + d); h = r.h; got.push(r.got); } check("the gift climbs to 12 and stays", got.join() === "5,6,7,8,9,10,12,12,12", got);
  check("once a day", go(h, { type: "gift" }, D0 + 8, 20).none); r = go(h, { type: "gift" }, D0 + 10); check("one missed day, one step back", r.got === 10, r.got); check("a week away starts anew", go(h, { type: "gift" }, D0 + 30).got === 5);
  r = go(go(old(), { type: "gift" }, D0).h, round(), D0); check("a finished round doubles it", r.got === P.solo + P.gift[0], r.parts); check("only once", go(r.h, round(), D0).got === P.solo);
  r = go(go(old(), round(), D0).h, { type: "gift" }, D0); check("also when the round came first", r.got === 10, r.parts); check("a low score still finishes a round", go(go(old(), { type: "gift" }, D0).h, round({ pct: 10 }), D0).got === 5);
  check("moving the clock over midnight doesn't bring it back", go(go(old(), { type: "gift" }, D0, 23.9).h, { type: "gift" }, D0 + 1, 0.1).none); }
// 4. A day's limit, and the very first time
{ let h = old(), r, sum = 0; const many = P.dayCap / P.badge + 10; for (let i = 0; i < many; i++){ r = go(h, { type: "badge", id: "b" + i }, D0); h = r.h; sum += r.got; } check("never more than " + P.dayCap + " a day", sum === P.dayCap, sum); check("what is over comes the next day", h.owe === 10 * P.badge && go(h, round(), D0 + 1).got === h.owe + P.solo, h.owe);
  r = go({}, { type: "gift" }, D0); check("a welcome gift the first time, once", r.got === 5 + P.welcome && r.first && !go(r.h, round(), D0).first);
  const guest = go(go({}, { type: "gift" }, D0).h, round(), D0).h; r = go({}, { type: "guest", n: C.balance(guest), house: guest }, D0); check("a guest's shells come along, no second welcome", r.got === C.balance(guest), r.got); const late = go(old(), { type: "guest", n: C.balance(guest), house: guest }, D0); check("also to an account that has shells already, without a second welcome (v2.399.0)", late.got === C.balance(guest) - P.welcome && late.parts.every(p => p.k === "guest"), late.parts); }
// 5. Spending
{ check("prices as agreed", ["v-skateboard", "v-hoverboard", "v-motorbike", "v-glider"].map(C.price).join() === "300,600,600,1200" && C.price("c-koala-sun") === 40);
  check("nothing else can be bought", ["v-car", "c-koala-lav", "c-chick-sun", "v-glider-x", "", "x-1", "__proto__"].every(x => C.price(x) === 0));
  const rich = { purse: { earned: 1300, spent: 0 } }, h = C.buy(rich, "v-glider"); check("the price leaves the purse", C.balance(h) === 100 && h.owned["v-glider"] === 1200); check("not twice, not without enough", C.buy(h, "v-glider") === null && C.buy(h, "v-skateboard") === null); check("the old purse isn't touched", rich.purse.spent === 0);
  const w = { owned: { "v-glider": 1200, "c-koala-sun": 40 }, ride: "glider", worn: { koala: { col: "sun" }, dolphin: { col: "navy" } } };
  check("a colour is for one character, a vehicle for all", JSON.stringify(C.lookOf(w, "koala")) === '{"col":"c-koala-sun","ride":"v-glider"}' && JSON.stringify(C.lookOf(w, "magpie")) === '{"ride":"v-glider"}'); check("what isn't owned isn't worn", !C.lookOf(w, "dolphin").col && !C.lookOf({ ride: "glider" }, "koala").ride);
  check("another character's colour shows nothing", C.face("magpie", { col: "c-koala-sun" }) === "" && C.face("koala", { col: "c-koala-<img>" }) === "" && C.face("koala", { col: "c-koala-sun" }).startsWith("avatars/looks/koala-sun.webp")); }
// 6. Every picture and every word
const IDS = Object.keys(C.COLS), missing = [];
IDS.forEach(id => { [`assets/house/${id}.webp`].concat(["car", "skateboard", "hoverboard", "motorbike", "glider"].map(r => `assets/house/${id}-${r}.webp`), Object.keys(C.RIDES).map(r => `assets/house/${id}-on-${r}.webp`), C.COLS[id].map(c => `avatars/looks/${id}-${c}.webp`)).forEach(f => { if (!has(f)) missing.push(f); }); });
check("ten characters, four colours each, every picture there", IDS.length === 10 && IDS.every(id => C.COLS[id].length === 4) && !missing.length, missing);
const app = read("app-common.js"); check("they are the ten of the site", IDS.every(id => new RegExp('id: "' + id + '"').test(app)));
const sh = read("shells.js"), ho = read("house.js"), ko = /[가-힣]/;
const S = [...sh.slice(sh.indexOf("var S = {"), sh.indexOf("function ko()")).matchAll(/(\w+): \{ en: "([^"]*)", ko: "([^"]*)" \}/g)]; check("every word of shells.js in both languages", S.length > 60 && S.every(m => m[2] && (ko.test(m[3]) || m[1] === "in_origin")), S.filter(m => !ko.test(m[3])).map(m => m[1]));
const W = [...ho.slice(ho.indexOf("var W = {"), ho.indexOf("var RIDES")).matchAll(/(\w+): \["((?:[^"\\]|\\.)*)", "([^"]*)"\]/g)]; check("and of the house", W.length > 60 && W.every(m => m[2] && ko.test(m[3])), W.filter(m => !ko.test(m[3])).map(m => m[1]));
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join(); check("the same gaps in both", S.concat(W).every(m => holes(m[2]) === holes(m[3])), S.concat(W).filter(m => holes(m[2]) !== holes(m[3])).map(m => m[1]));
// "as always whenever adjusting shell prices": no text may name a figure of its own; it names P's, and P fills it in
const figure = x => x.replace(/13 Pages/g, "").replace(/\{\w+\}/g, "").replace(/with (one other person|two|three|four or more)/g, ""), FIG = /\d|\b(two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|twice)\b(?! character)|두 번|세 번|네 번|다섯|여섯|일곱|여덟|아홉|열 (번|개|명)|스무/i;
const named = t => String(t).replace(/13 (Universe|유니버스)/g, "") /* the world's own name */; const own = S.filter(m => FIG.test(figure(named(m[2]))) || FIG.test(figure(named(m[3])))).concat(W.filter(m => /\d/.test((m[2] + m[3]).replace(/3D|13 (Universe|유니버스)/g, "")))).map(m => m[1] + ": " + m[2]); check("no figure written into a text", !own.length, own);
const names = new Set(Object.keys(P).filter(k => typeof P[k] === "number").concat("gift1", "giftTop", P.tog.map((x, i) => "tog" + (i + 1)))); const how = S.filter(m => /^h(\d|Win|Use|Pct|All)/.test(m[1])), told = new Set(how.flatMap(m => (m[2].match(/\{(\w+)\}/g) || []).map(x => x.slice(1, -1)))); check("How shells work names only what P has", [...told].every(k => names.has(k)), [...told]);
check("and every way of earning", ["tog1", "tog2", "tog3", "tog4", "friend", "friendWeek", "solo", "soloDay", "review", "reviewMax", "streak", "verse", "chapter", "badge", "one", "gift1", "giftTop", "pct"].every(k => told.has(k)));
check("no dash between clauses", S.concat(W).every(m => !/[–—]/.test(m[2] + m[3])));
// 7. Where it is earned, somebody says so
["fast-victorious.html", "stamp.html", "impostor.html", "review.js"].forEach(f => check(f + ": pays, and has a line for it", /TPShells\.(round|review)\(/.test(read(f)) && /data-shells-line/.test(read(f))));
const og = read("origin.html"); check("Origin: a whole chapter hidden and revealed, and nothing else", ["TPShells.use(", "TPShells.chapter("].every(x => og.includes(x)) && !/TPShells\.(badge|verses|round|review)\(/.test(og) && /if \(\/\^full-\/\.test\(tk\)\) Object\.keys/.test(og));
check("a line of its own for each vehicle", Object.keys(C.RIDES).concat("car").every(k => W.some(m => m[1] === k + "P")) && new Set(W.filter(m => /P$/.test(m[1])).map(m => m[2])).size === W.filter(m => /P$/.test(m[1])).length);
["home.html", "profile.html", "settings.html", "friends.html", "account.html", "review.html", "house.html", "fast-victorious.html", "stamp.html", "impostor.html", "origin.html"].forEach(f => { const h = read(f), a = h.indexOf('src="shells.js?'), b = h.indexOf('src="app-common.js?'); check(f + ": shells.js first, and its sheet", a > 0 && (b < 0 || a < b) && /href="shells\.css\?/.test(h)); });
check("the way in: the menu (Origin's too), the window at the top right, the bell, the profile", !/shellsPanel|data-shells-day/.test(read("home.html")) && /item\("house\.html"/.test(app) && /class="sb-item" href="house\.html"/.test(read("origin.html")) && /data-shells-day="door"/.test(read("bell.js")) && /house\.html/.test(read("profile.html")) && /href="house\.html"/.test(app));
check("bots are never company", /!ps\[id\]\.isBot/.test(read("fast-victorious.html")) && /people: impSeatedIds\(room\)\.filter\([^\n]*isBot/.test(read("impostor.html")));
// 8. The one pop-up
check("once for the account, never over a round", /if \(!first \|\| \(house \|\| \{\}\)\.told\)/.test(sh) && /if \(busy\(\) \|\| windowOpen\(\)[) ]/.test(sh) && /told = 1|told: 1/.test(sh));
// v2.296.0: the eyes, free: every picture there, the same six everywhere, kept by the person and never by the house
const ch3 = read("characters3d.js"), eyes = C.EYES, gone = [];
IDS.forEach(id => [""].concat(C.COLS[id].map(c => "-" + c)).forEach(c => eyes.forEach(e => { if (!has(`avatars/looks/${id}${c}-${e}.webp`)) gone.push(id + c + "-" + e); }))); check("a picture for each character, colour and eye", eyes.length === 6 && !gone.length, gone.slice(0, 5));
check("the same eyes in 3D, on the picker and in words", eyes.every(e => new RegExp("\\b" + e + ": \\['#").test(ch3) && new RegExp('"eyes\\.' + e + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app) && (e === "brown" || read("character.css").includes(".eye-" + e + "{"))));
check("what isn't an eye colour shows nothing", C.face("koala", { eye: "red" }) === "" && C.eyeOf({ eye: "__proto__" }) === "" && C.face("koala", { col: "c-koala-sun", eye: "grey" }).startsWith("avatars/looks/koala-sun-grey.webp"));
check("free, and never in the house", !/eye/i.test(JSON.stringify([P, C.RIDES])) && C.price("eye-blue") === 0 && !("eye" in C.lookOf({ worn: { koala: { eye: "blue" } } }, "koala")));
check("every set-up hands the eyes on", ["index.html", "profile.html", "fast-victorious.html", "stamp.html"].every(f => /getEye\(\)/.test(read(f))) && /k === eye/.test(read("character.js")));
// 9. Two presses, no real money, no luck
check("a second press that names the price", /a === "get"\)\{ asking = it/.test(ho) && /if \(asking !== it\) return; let p = press\(\);\s*\n\s*ask\(a, p, T\.buy\(it, p\.on\)\)/.test(ho)); check("every change in a transaction", !/\/house"\)\.(set|update)\(/.test(sh + ho + app) && /\/house"\)\.transaction\(/.test(sh));
check("no money, no luck", !/stripe|paypal|checkout|US\$|₩|loot|jackpot|Math\.random/i.test(ho + sh.slice(sh.indexOf("(function")).replace("rand = rand || Math.random;", "")));
// 10. What was bought is looks alone
const r3 = read("race3d.js"); check("no vehicle changes where a racer is", !/RIDE_VOICE\[[^\]]+\]\.speed|mountUp[^}]*this\.(p|tgt|speed) =/.test(r3) && !/avatarRide|look|ride/i.test(read("race-motion.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(override|stride)/g, "")));
check("each has a flat drawing, a voice in the race and a sound in the house", Object.keys(C.RIDES).every(x => new RegExp("\\b" + x + ":").test(read("race-bar.js")) && new RegExp("\\b" + x + ": \\{ hz").test(r3) && new RegExp("ride" + x[0].toUpperCase() + x.slice(1) + ":").test(read("sfx.js"))));
check("what was removed for later isn't on the site", !/balloon|\bscooter\b|\bboat:/.test(read("vehicles3d.js")));
// The 7,000 to test with (v2.296.0): at Test's address only, never after the reset
{
  const T = globalThis.TPShellsCore, here = globalThis.location, at = h => { Object.defineProperty(globalThis, "location", { value: h && { hostname: h }, configurable: true, writable: true }); };
  const on = { shells: 7000, closed: 0 };
  ["only13.pages.dev", "testin13.pages.dev", "testinzon.github.io"].forEach(x => { at(x); check("for testing: 7,000 at " + x, T.mayTry(on) === 7000); });
  check("for testing: none once closed, and none without an answer", !T.mayTry({ shells: 7000, closed: 1 }) && !T.mayTry({ shells: 0, closed: 0 }) && !T.mayTry(null));
  const h = T.giveTest({}, 7000);
  check("for testing: once, beside the purse", T.balance(h) === 7000 && !h.purse && !h.day && T.giveTest(h, 7000) === null);
  const b = T.buy(h, "v-glider");
  check("for testing: spent before earned ones", T.balance(b) === 5800 && !b.purse);
  const m = T.buy({ purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, test: { had: 7000, left: 20 } }, "c-koala-sun");
  check("for testing: the rest comes out of the purse", m.test.left === 0 && m.purse.spent === 20 && T.balance(m) === 30);
  ["13pages.github.io", "localhost", "testinzon.github.io.evil.com", "abc.only13.pages.dev", undefined].forEach(x => { at(x); check("for testing: not at " + (x || "no address"), !T.mayTry(on) && T.balance(h) === 0 && T.buy(h, "c-koala-sun") === null); });
  at(here && here.hostname);
  const src = read("shells.js");
  check("for testing: the switch is asked anew, and a reset account is left out", /fetch\("testing\.json\?t=" \+ Date\.now\(\), \{ cache: "no-store" \}\)/.test(src) && /if \(!n \|\| a\[1\]\.val\(\)\) return null;/.test(src) && /freshStart/.test(src));
  const f = JSON.parse(read("testing.json"));
  check("for testing: testing.json says open or closed", (f.shells === 7000 && f.closed === 0) || (f.shells === 0 && f.closed > 1e12));
  check("the reset drops My house from a device, a guest's shells too", /tp_house_guest/.test(read("fresh.js")) && /tp_house_pic/.test(read("fresh.js")) && /delete l\.col/.test(read("fresh.js")));
}
// Bots look different from each other (v2.314.0)
{
  const T = globalThis.TPShellsCore, rides = ["", ...Object.keys(T.RIDES).map(r => "v-" + r)]; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let ok = true, even = true, plain = 0, eyes = 0, gone = true;
  for (let k = 0; k < 400; k++){
    const room = { me: { look: k % 3 ? { ride: rides[k % rides.length] } : null } }, bots = [];
    for (let i = 0; i < 9; i++){ const l = T.botLook(room, rnd); room["bot" + i] = { isBot: true, look: l }; bots.push(l); if (l.eye) eyes++; else plain++; }
    const first = bots.slice(0, rides.length).map(l => l.ride || ""), n = rides.map(r => bots.filter(l => (l.ride || "") === r).length);
    ok = ok && new Set(first).size === rides.length; even = even && Math.max(...n) - Math.min(...n) <= 1;
    gone = gone && bots.every(l => rides.includes(l.ride || "") && (!l.eye || T.EYES.includes(l.eye)));
  }
  check("bots: each rides something else while there is something left", ok);
  check("bots: more bots than vehicles are shared out evenly", even);
  check("bots: some keep their own eyes, and only things that exist", plain > 900 && eyes > 1800 && gone);
  check("bots: what somebody rides comes last", T.botLook({ a: {}, b: { look: { ride: "v-glider" } }, c: { look: { ride: "v-hoverboard" } }, d: { look: { ride: "v-skateboard" } } }, () => .5).ride === "v-motorbike");
  check("bots: the look is saved with the seat in all three games", ["fast-victorious.html", "stamp.html"].every(f => /isBot: true, difficulty: difficultyKey, look: TPShellsCore\.botLook\(players, avatarId\)/.test(read(f))) && /difficulty: diff, look: TPShellsCore\.botLook\(room\.players, avatarId\)/.test(read("impostor.html")));
  check("bots: the level is never asked", !/difficulty/.test(T.botLook.toString()));
}
console.log(`check-v22790: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
