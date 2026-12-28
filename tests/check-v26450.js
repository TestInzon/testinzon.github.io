// check-v26450: the testers' thanks (the owner, 28 Dec 2026: "for the testers who helped in this work, they all start off with
// 500 shells when we go live. everyone else starts with their 40 shells").
// The reset before Live gives them, never a page. Fails if: they don't come to the full number with the first day's gift, on the
// day or a week later; the day's limit is used up by them; anything pays them twice; somebody else begins with more than the usual;
// a page could give them; the thanks is missing in a language, or a number is written into a text.
//   node tests/check-v26450.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const src = fs.readFileSync(path.join(root, "shells.js"), "utf8");
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, P = C.P, HOUR = 3600000, DAY = 24 * HOUR;
const D0 = 20822, at = (d, h = 9) => ({ now: d * DAY + h * HOUR, day: d, stamp: d * DAY + h * HOUR }), T0 = at(D0).now;
const go = (h, ev, d, hour) => C.apply(h, ev, at(d, hour)) || { h, got: 0, parts: [], none: true };
const given = () => JSON.parse(JSON.stringify(C.thankYou(T0)));
let k = 0; const round = (o = {}) => Object.assign({ type: "round", key: "r" + ++k, pct: 100, words: 30, people: ["a", "b", "c", "d" + k] }, o);

check("the owner's numbers", P.thanks === 500 && P.welcome + P.gift[0] === 40, [P.thanks, P.welcome, P.gift[0]]);
for (const later of [0, 1, 6, 40]){
  const r = go(given(), { type: "gift" }, D0 + later, 10); check("opened " + later + " days after: " + P.thanks + " with the first gift", C.balance(r.h) === P.thanks && !r.first && r.parts.every(p => p.k === "gift"), [C.balance(r.h), r.parts]);
  check("and not a second time that day", go(r.h, { type: "gift" }, D0 + later, 18).none && C.balance(go(r.h, round(), D0 + later, 11).h) === P.thanks + P.tog[3] + P.gift[0]);
}
{ const r = go(given(), round(), D0, 10); check("a round before the first gift pays what a round pays, no welcome on top", r.got === P.tog[3] && !r.first && !r.parts.some(p => p.k === "welcome"), r.parts); }
{ let h = given(), sum = 0; for (let i = 0; i < 60; i++){ const r = go(h, { type: "badge", id: "x" + i }, D0, 10); h = r.h; sum += r.got; } check("the whole day is still there to earn in", sum === P.dayCap, sum); }
{ const g = go(go({}, { type: "gift" }, D0, 10).h, round({ people: [] }), D0, 10).h, r = go(given(), { type: "guest", n: C.balance(g), house: Object.assign({ born: T0 }, g) }, D0, 11); check("a tester who first played as a guest: no second welcome", C.balance(r.h) === P.thanks - P.gift[0] + C.balance(g) - P.welcome, C.balance(r.h)); }
{ const r = go({}, { type: "gift" }, D0, 10); check("everybody else begins with the usual " + (P.welcome + P.gift[0]), C.balance(r.h) === 40 && !r.h.thanks && C.thanked(r.h) === 0, r.h); }
{ const h = C.buy(go(given(), { type: "gift" }, D0, 10).h, "v-skateboard"); check("they buy like any others", !!h && C.balance(h) === P.thanks - C.price("v-skateboard") && h.thanks === P.thanks, h); }
check("told once", C.thanked(given()) === P.thanks && C.thanked(Object.assign(given(), { told: 1 })) === 0 && C.thanked({}) === 0 && C.thanked(null) === 0 && C.thanked({ thanks: 500 }) === 0);

// Only the reset gives them
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f));
check("no page gives them", files.every(f => { const s = fs.readFileSync(path.join(root, f), "utf8"); return !/thankYou\s*\(/.test(f === "shells.js" ? s.replace("function thankYou(t){", "") : s) && !/\.thanks\s*=[^=]/.test(s); }));
check("the reset finds the two numbers where it looks", (/^\s*thanks:\s*(\d+)/m.exec(src) || [])[1] === String(P.thanks) && (/\bgift:\s*\[\s*(\d+)/.exec(src) || [])[1] === String(P.gift[0]));
// What is said
for (const w of ["popTx", "popX"]){ const m = new RegExp("\\b" + w + ': \\{ en: "([^"]+)", ko: "([^"]+)" \\}').exec(src) || []; check(w + " in both languages, no number in it", !!m[2] && /[가-힣]/.test(m[2]) && !/\d/.test((m[1] + m[2]).replace(/13 Pages/g, "")), m.slice(1)); }
check("never into a game, like a new player's first", /!thanked\(house\) \|\| hub\(\)/.test(src) && /purse && !thanked\(house\) \|\| hub\(\)/.test(src));
console.log("check-v26450: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
