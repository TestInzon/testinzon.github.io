// check-v24050 — no shells for the same thing over and over (the owner, 26 Dec 2026: "ensure that when users retry a round
// they can't keep racking up shells (Working against abuse of the system)").
// Fails if:
//   · the same verses, alone, pay twice in a day: tried again, from the beginning, a part of them, a few more, another version or game;
//   · an honest try pays less than it did: a first try too low can be made good, new verses pay, tomorrow pays, rounds together always;
//   · a game stops saying which verses a round was on, or counts somebody who did nothing as company;
//   · a round given up at once doubles the day's gift; a guest's rounds count on top of the account's day;
//   · a guest who sets the device's clock ahead gets the next day's things.
// node tests/check-v24050.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, P = C.P, D = 86400000, H = 3600000, T0 = Date.UTC(2026, 11, 28, 1), at = t => ({ now: t, day: C.dayNo(t, -660), stamp: t }), all = C.balance;
const vs = (c, a, b) => Array.from({ length: b - a + 1 }, (x, i) => c + ":" + (a + i)); let nth = 0;
const seeded = x => Object.assign({ purse: { earned: 100, spent: 0, today: 0, dayAt: T0 - 2 * D }, told: 1 }, x);
const go = (h, verses, o = {}, t = T0) => { const r = C.apply(h, Object.assign({ type: "round", key: "k" + ++nth, pct: 100, words: 40, verses }, o), at(t)); return { h: JSON.parse(JSON.stringify(r.h)), got: r.got, note: r.note }; };

// 1. Alone: the same verses once a day
{
  let r = go(seeded(), vs(5, 1, 5)); check("a round alone pays", r.got === P.solo); const paid = r.h;
  r = go(paid, vs(5, 1, 5)); check("the same verses again pay nothing, and nothing is said", r.got === 0 && r.note === ""); check("...and take none of the day's rounds", r.h.day.solo === 1);
  check("...nor when that try is too low: no word that it could have earned", go(paid, vs(5, 1, 5), { pct: 20 }).note === "");
  check("a part of them", go(paid, ["5:3"]).got === 0); check("a few more", go(paid, vs(5, 1, 8)).got === 0); check("learning on pays", go(paid, vs(5, 1, 10)).got === P.solo && go(paid, vs(5, 6, 7)).got === P.solo);
  check("whole chapters", go(go(seeded(), vs(20, 1, 15).concat(vs(21, 1, 27))).h, vs(21, 1, 27)).got === 0); check("tomorrow they pay again", go(paid, vs(5, 1, 5), {}, T0 + D).got === P.solo);
  r = go(seeded(), vs(5, 1, 5), { pct: 40 }); check("a first try too low says what it takes", r.got === 0 && r.note === "low"); r = go(r.h, vs(5, 1, 5)); check("...and can be made good, once", r.got === P.solo && go(r.h, vs(5, 1, 5)).got === 0);
  r = { h: seeded() }; for (let i = 1; i <= P.soloDay; i++) r = go(r.h, ["1:" + i]); const over = ["1:" + (P.soloDay + 1)]; check("the day's limit holds, and says so", r.got === P.solo && go(r.h, over).got === 0 && go(r.h, over).note === "soloDay" && go(r.h, ["1:1"]).note === "");
  check("Impostor with bots, which has no verses, as before", go(go(seeded(), undefined).h, undefined).got === P.solo);
  r = go(paid, vs(5, 1, 5), { people: ["a", "b"] }); check("together the same verses pay as ever", r.got === P.tog[1] && go(r.h, vs(5, 1, 5), { people: ["a", "b"] }).got === P.tog[1]); check("...and playing them together first takes nothing from a round alone", go(go(seeded(), vs(5, 1, 5), { people: ["a"] }).h, vs(5, 1, 5)).got === P.solo);
  const list = go(paid, vs(5, 6, 9)).h; list.day.alone = { 0: [null, 7], 1: list.day.alone[1] }; check("lists as the database gives them back", go(list, ["1:1", "1:2"]).got === 0 && go(list, ["1:9"]).got === P.solo);
  const late = C.apply(paid, { type: "round", key: "late", pct: 100, words: 40, verses: vs(5, 1, 5), day: at(T0).day }, at(T0 + D)); check("one that waited for the line is held against its own day", late.got === 0 && late.h.day.k === at(T0).day);
}
// 2. The gift isn't doubled by giving up at once; whoever tries gets it, however it goes
{
  const g = seeded({ gift: { n: 3, k: at(T0).day, at: T0, a: 8 } });
  check("one word and out: no round", go(g, ["1:1"], { pct: 4, words: 1 }).got === 0); check("a few words right, though too low to be paid: doubled", go(g, vs(1, 1, 3), { pct: 12, words: P.words }).got === 8); check("a tiny round done well: doubled", go(g, ["1:1"], { pct: 100, words: 3 }).got === 8);
}
// 3. A guest's day and the account's are one day
{
  const play = (h, l) => l.reduce((x, e) => go(x, e[0], { people: e[1] }).h, h), day = play(seeded(), [[["1:1"]]]), bring = (a, g) => C.apply(a, { type: "guest", n: all(g), house: g }, at(T0 + H)), guest = l => play({ born: 5 }, l);
  check("the same verses as a guest and in the account: once", bring(day, guest([[["1:1"]]])).got === 0); check("others count", bring(day, guest([[["1:2"]]])).got === P.solo);
  const all8 = play(seeded(), Array.from({ length: P.togDay }, () => [["2:1"], ["a", "b", "c", "d"]])); check("rounds together: no second day's worth", bring(all8, guest(Array.from({ length: P.togDay }, () => [["2:1"], ["e", "f", "g", "h"]]))).got === 0);
  const some = play(seeded(), Array.from({ length: P.togDay - 2 }, () => [["2:1"], ["a", "c"]])); check("...but what is left of the day", bring(some, guest(Array.from({ length: 4 }, () => [["2:1"], ["a", "b"]]))).got === 2 * P.tog[1]);
  const y = bring(seeded({ gift: { n: 3, k: at(T0).day - 1, at: T0 - D, a: 8 } }), C.apply({ born: 5 }, { type: "gift" }, at(T0)).h); check("a gift brought along has the size of its step", y.h.gift.a === P.gift[y.h.gift.n]);
}
// 4. A day of cheating: what every trick we know can bring, as numbers
{
  const day = tricks => { let h = seeded(); const s = all(h); tricks(e => { const r = C.apply(h, Object.assign({ key: "c" + ++nth }, e), at(T0 + nth)); if (r) h = r.h; }); return all(h) - s; }, times = (n, f) => { for (let i = 0; i < n; i++) f(i); };
  check("one passage, fifty retries", day(e => times(50, () => e({ type: "round", pct: 100, words: 40, verses: ["1:1"] }))) === P.solo);
  check("fifty short passages", day(e => times(50, i => e({ type: "round", pct: 100, words: 5, verses: ["2:" + i] }))) === P.solo * P.soloDay);
  check("fifty quick rooms with one other", day(e => times(50, () => e({ type: "round", pct: 100, words: 5, verses: ["1:1"], people: ["me2"] }))) === P.tog[0] * P.samePair);
  check("everything at once stays under the day's cap", day(e => times(90, i => { e({ type: "round", pct: 100, words: 5, verses: ["3:" + i % 22], people: i % 2 ? ["a", "b", "c", "d"] : [] }); e({ type: "verses", verses: ["4:" + i % 11, "5:" + i % 14] }); e({ type: "review", n: 9, all: true }); e({ type: "gift" }); })) < P.dayCap);
}
// 5. The games say what a round was on, and who took part
{
  const fv = read("fast-victorious.html"), st = read("stamp.html"), imp = read("impostor.html"), calls = s => s.match(/TPShells\.round\(\{[\s\S]*?\}\);/g) || [];
  check("Fast & Victorious: each of its three places", calls(fv).length === 3 && calls(fv).every(c => /verses: sdShellVerses\(\)/.test(c)), calls(fv).length); check("Stamp: its one", calls(st).length === 1 && /verses: verses\.filter\(function\(v\)\{ return !v\.b; \}\)/.test(calls(st)[0]));
  check("company did as much as it takes to be paid", (fv.match(/correct \|\| 0\) >= TPShells\.company/g) || []).length === 2 && /stWords \|\| 0\) >= \(window\.TPShells \? TPShells\.company : 1\)/.test(st) && (st.match(/stCompany\(room\)\)/g) || []).length === 2);
  const c = vm.createContext({}); vm.runInContext(imp.slice(imp.indexOf("function impTookPart"), imp.indexOf("function impRoundFacts")), c); const took = o => { c.o = o; return vm.runInContext("impTookPart({ imp: o }, 'a')", c); };
  check("Impostor: a clue or a vote, on any day; a clue the clock passed over is none", took({ clues: { a: { text: "x" } } }) && took({ votes: { a: "b" } }) && took({ past: { 1: { votes: { a: "b" } } } }) && !took({ clues: { a: { passed: true } } }) && !took({ past: { 1: { clues: { a: { passed: true } } } } }) && !took({}));
  check("...and only they are company", /people: impSeatedIds\(room\)\.filter\(function\(pid\)\{ return pid !== me && !\(room\.players\[pid\] \|\| \{\}\)\.isBot && impTookPart\(room, pid\); \}\)/.test(imp));
  const h4 = read("shells.js").match(/h4n: \{ en: "([^"]*)", ko: "([^"]*)"/) || []; check("\"How shells work\" says it, in both languages", /same verses count once a day/.test(h4[1]) && /같은 구절은 하루 한 번만/.test(h4[2]), h4.slice(1));
}
// 6. A guest's clock: the web server's, not the device's
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const page = o => {
    const store = o.store || {}, el = () => ({ style: { setProperty(){} }, innerHTML: "", className: "", offsetWidth: 100, offsetHeight: 40, classList: { contains: () => false, add(){}, remove(){} }, getAttribute: () => "en", setAttribute(){}, removeAttribute(){}, addEventListener(){}, appendChild(){}, remove(){}, closest: () => null, contains: () => false, getClientRects: () => [1], getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 50, width: 100, height: 40 }), querySelector: () => el(), querySelectorAll: () => [], firstChild: null }), ready = [];
    const doc = { documentElement: el(), body: el(), hidden: false, addEventListener(k, f){ if (k === "DOMContentLoaded") ready.push(f); }, querySelectorAll: () => [], querySelector: () => null, createElement: () => { const e = el(); e.firstChild = el(); return e; }, elementsFromPoint: () => [], getElementById: id => id === "profileChipBtn" ? el() : null };
    class Clock extends Date { constructor(...a){ if (a.length) super(...a); else super(Date.now() + o.off); } static now(){ return Date.now() + o.off; } }
    const w = { document: doc, location: { hostname: "x", pathname: "/home.html" }, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, innerWidth: 390, innerHeight: 800, setTimeout: (f, ms) => setTimeout(f, ms / 20), clearTimeout, setInterval: () => 0, clearInterval(){}, performance, Date: Clock, JSON, Math, Promise, console, Element: function(){},
      fetch: (u, q) => { o.asked = (o.asked || []).concat(u + " " + (q || {}).method); return o.down ? Promise.reject(new Error("no line")) : Promise.resolve({ headers: { get: k => k === "date" ? new Date().toUTCString() : null } }); } };
    w.window = w; w.globalThis = w; w.RRG = { user: null, _authResolved: true, _db: null, _serverOffsetMs: null, serverNow: () => Clock.now(), friends: {}, identity: () => ({ avatarId: "koala", guest: true }) };
    vm.createContext(w); vm.runInContext(read("shells.js"), w); ready.forEach(f => f()); return Object.assign(o, { T: w.TPShells, store, home: () => JSON.parse(store.tp_house_guest || "{}") });
  };
  const today = C.dayNo(Date.now(), new Date().getTimezoneOffset());
  let p = page({ off: 0 }); await sleep(400); check("a guest's gift comes, once the time is known", (p.home().gift || {}).k === today, p.home()); check("asked of this page's own address, its head only", p.asked[0] === "/home.html HEAD" && p.asked.length === 1, p.asked);
  const kept = p.store, was = all(p.home());
  p = page({ off: D, store: kept }); await sleep(400); check("the device's clock a day ahead: no second gift", all(p.home()) === was && p.home().gift.k === today, p.home().gift); await p.T.round({ key: "z", pct: 100, words: 9, verses: ["1:1"] }); check("...and a round counts for today", p.home().day.k === today, p.home().day);
  p = page({ off: 0, store: JSON.parse(JSON.stringify(kept)) }); await sleep(300); p.off = 2 * D; await p.T.round({ key: "y", pct: 100, words: 9, verses: ["1:2"] }); check("nor set while the page is open", p.home().day.k === today, p.home().day);
  p = page({ off: 0, down: true }); await p.T.round({ key: "x", pct: 100, words: 9, verses: ["1:1"] }); check("no line: a round pays all the same", all(p.home()) > 0);
  console.log(`check-v24050: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
