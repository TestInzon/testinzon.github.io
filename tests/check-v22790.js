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

// 1. Rounds
{ let r = go(old(), round(), D0); check("a round alone pays 5", r.got === 5, r.got);
  const twice = { type: "round", key: "same", pct: 90, words: 30 }; r = go(old(), twice, D0); check("the same round never pays twice", go(r.h, twice, D0).none);
  let h = old(), got = []; for (let i = 0; i < 5; i++){ r = go(h, round(), D0); h = r.h; got.push(r.got); } check("alone, three a day", got.join() === "5,5,5,0,0", got);
  check("two people 15, four 20", go(old(), round({ people: ["a"] }), D0).got === 15 && go(old(), round({ people: ["a", "b", "c"] }), D0).got === 20);
  check("under 60% or a handful of words pays nothing, and says why", go(old(), round({ pct: 59 }), D0).note === "low" && go(old(), round({ words: 4 }), D0).got === 0);
  h = old(); got = []; for (let i = 0; i < 7; i++){ r = go(h, round({ people: ["a"] }), D0); h = r.h; got.push(r.got); } check("the same two people, five a day", got.join() === "15,15,15,15,15,0,0", got);
  h = old(); let n = 0; for (let i = 0; i < 12; i++){ r = go(h, round({ people: ["a", "b", "c" + i] }), D0); h = r.h; if (r.got) n++; } check("rounds together, eight a day", n === 8, n);
  r = go(old(), round({ people: ["f1", "x"], friends: ["f1", "f9"] }), D0); check("a friend's first round of the week, 5 more", r.got === 20, r.parts); check("once a week", go(r.h, round({ people: ["f1", "x"], friends: ["f1"] }), D0).got === 15); }
// 2. Learning
{ let r = go(old(), { type: "verses", verses: ["22:20", "22:21"] }, D0); check("new verses, 3 each", r.got === 6); check("never again", go(r.h, { type: "verses", verses: ["22:20"] }, D0 + 9).none);
  r = go(old(), { type: "verses", verses: Array.from({ length: 14 }, (x, i) => "1:" + (i + 1)) }, D0); check("ten a day", r.got === 30); check("the others are still new tomorrow", go(r.h, { type: "verses", verses: ["1:11", "1:12"] }, D0 + 1).got === 6);
  r = go(old(), { type: "chapter", c: "7" }, D0); check("a chapter once, 20", r.got === 20 && go(r.h, { type: "chapter", c: "7" }, D0 + 3).none);
  r = go(old(), { type: "badge", id: "st_first" }, D0); check("an achievement once, 20", r.got === 20 && go(r.h, { type: "badge", id: "st_first" }, D0 + 3).none);
  let h = old(), got = []; for (let d = 0; d < 13; d++){ r = go(h, { type: "review", next: D0 + d + 1 }, D0 + d); h = r.h; got.push(r.got); } check("Reviews: 10, up to 20 for days in a row", got.join() === "10,11,12,13,14,15,16,17,18,19,20,20,20", got);
  check("once a day", go(h, { type: "review", next: 1 }, D0 + 12).none);
  const away = C.streakAfter({ n: 9, d: D0, nx: D0 + 5, w: C.weekNo(D0), u: 0 }, D0 + 5); check("days without anything to review cost nothing", away.n === 9, away);
  const missed = C.streakAfter({ n: 9, d: D0, nx: D0 + 1, w: C.weekNo(D0), u: 0 }, D0 + 9); check("a few missed days take a little, never all", missed.n === 5, missed); }
// 3. The daily gift
{ let h = old(), got = [], r; for (let d = 0; d < 9; d++){ r = go(h, { type: "gift" }, D0 + d); h = r.h; got.push(r.got); } check("the gift climbs to 12 and stays", got.join() === "2,3,4,6,8,10,12,12,12", got);
  check("once a day", go(h, { type: "gift" }, D0 + 8, 20).none); r = go(h, { type: "gift" }, D0 + 10); check("one missed day, one step back", r.got === 10, r.got); check("a week away starts anew", go(h, { type: "gift" }, D0 + 30).got === 2);
  r = go(go(old(), { type: "gift" }, D0).h, round(), D0); check("a finished round doubles it", r.got === 5 + 2, r.parts); check("only once", go(r.h, round(), D0).got === 5);
  r = go(go(old(), round(), D0).h, { type: "gift" }, D0); check("also when the round came first", r.got === 4, r.parts); check("a low score still finishes a round", go(go(old(), { type: "gift" }, D0).h, round({ pct: 10 }), D0).got === 2);
  check("moving the clock over midnight doesn't bring it back", go(go(old(), { type: "gift" }, D0, 23.9).h, { type: "gift" }, D0 + 1, 0.1).none); }
// 4. A day's limit, and the very first time
{ let h = old(), r, sum = 0; for (let i = 0; i < 30; i++){ r = go(h, { type: "badge", id: "b" + i }, D0); h = r.h; sum += r.got; } check("never more than " + P.dayCap + " a day", sum === P.dayCap, sum); check("what is over comes the next day", h.owe === 200 && go(h, round(), D0 + 1).got === 205, h.owe);
  r = go({}, { type: "gift" }, D0); check("a welcome gift the first time, once", r.got === 2 + P.welcome && r.first && !go(r.h, round(), D0).first);
  const guest = go(go({}, { type: "gift" }, D0).h, round(), D0).h; r = go({}, { type: "guest", n: C.balance(guest), house: guest }, D0); check("a guest's shells come along, no second welcome", r.got === C.balance(guest), r.got); check("only to an account that has none", go(old(), { type: "guest", n: 50, house: guest }, D0).none); }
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
const S = [...sh.slice(sh.indexOf("var S = {"), sh.indexOf("function ko()")).matchAll(/(\w+): \{ en: "([^"]*)", ko: "([^"]*)" \}/g)]; check("every word of shells.js in both languages", S.length > 60 && S.every(m => m[2] && ko.test(m[3])), S.filter(m => !ko.test(m[3])).map(m => m[1]));
const W = [...ho.slice(ho.indexOf("var W = {"), ho.indexOf("var RIDES")).matchAll(/(\w+): \["((?:[^"\\]|\\.)*)", "([^"]*)"\]/g)]; check("and of the house", W.length > 60 && W.every(m => m[2] && ko.test(m[3])), W.filter(m => !ko.test(m[3])).map(m => m[1]));
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join(); check("the same gaps in both", S.concat(W).every(m => holes(m[2]) === holes(m[3])), S.concat(W).filter(m => holes(m[2]) !== holes(m[3])).map(m => m[1]));
check("the numbers told are the numbers paid", sh.includes(`"${P.two}, or ${P.four} with four or more people"`) && sh.includes(`"${P.review}, up to ${P.review + P.streak} for days in a row"`) && sh.includes(`"${P.verse} each"`) && sh.includes(`"${P.solo}, three times a day"`) && P.soloDay === 3 && sh.includes(`"${P.gift[0]}, up to ${P.gift[P.gift.length - 1]} for days in a row. A finished round doubles it"`));
check("no dash between clauses", S.concat(W).every(m => !/[–—]/.test(m[2] + m[3])));
// 7. Where it is earned, somebody says so
["fast-victorious.html", "stamp.html", "impostor.html", "review.js"].forEach(f => check(f + ": pays, and has a line for it", /TPShells\.(round|review)\(/.test(read(f)) && /data-shells-line/.test(read(f))));
check("Origin: chapters, achievements and its own way in", ["TPShells.use(", "TPShells.chapter(", "TPShells.badge("].every(x => read("origin.html").includes(x)));
["home.html", "profile.html", "settings.html", "friends.html", "account.html", "review.html", "house.html", "fast-victorious.html", "stamp.html", "impostor.html", "origin.html"].forEach(f => { const h = read(f), a = h.indexOf('src="shells.js?'), b = h.indexOf('src="app-common.js?'); check(f + ": shells.js first, and its sheet", a > 0 && (b < 0 || a < b) && /href="shells\.css\?/.test(h)); });
check("the way in: Home, the profile and its panel", /id="shellsPanel"/.test(read("home.html")) && /house\.html/.test(read("profile.html")) && /href="house\.html"/.test(app));
check("bots are never company", /!ps\[id\]\.isBot/.test(read("fast-victorious.html")) && /isBot\); \}\) \}\)|isBot; \}\) \}\)/.test(read("impostor.html")));
// 8. The one pop-up
check("once for the account, never over a round", /if \(!first \|\| \(house \|\| \{\}\)\.told\)/.test(sh) && /if \(busy\(\)\)/.test(sh) && /told = 1|told: 1/.test(sh));
// 9. Two presses, no real money, no luck
check("a second press that names the price", /a === "get"\)\{ asking = it/.test(ho) && /if \(asking !== it\) return; b\.disabled = true;\s*\n\s*T\.buy\(it, use\)/.test(ho)); check("every change in a transaction", !/\/house"\)\.(set|update)\(/.test(sh + ho + app) && /\/house"\)\.transaction\(/.test(sh));
check("no money, no luck", !/stripe|paypal|checkout|US\$|₩|loot|jackpot|Math\.random/i.test(ho + sh.slice(sh.indexOf("(function"))));
// 10. What was bought is looks alone
const r3 = read("race3d.js"); check("no vehicle changes where a racer is", !/RIDE_VOICE\[[^\]]+\]\.speed|mountUp[^}]*this\.(p|tgt|speed) =/.test(r3) && !/avatarRide|look|ride/i.test(read("race-motion.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(override|stride)/g, "")));
check("each has a flat drawing, a voice in the race and a sound in the house", Object.keys(C.RIDES).every(x => new RegExp("\\b" + x + ":").test(read("race-bar.js")) && new RegExp("\\b" + x + ": \\{ hz").test(r3) && new RegExp("ride" + x[0].toUpperCase() + x.slice(1) + ":").test(read("sfx.js"))));
check("what was removed for later isn't on the site", !/balloon|\bscooter\b|\bboat:/.test(read("vehicles3d.js")));
console.log(`check-v22790: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
