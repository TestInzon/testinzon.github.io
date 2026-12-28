// check-v2-whole-shells: shells are whole numbers, and nothing pays less than it did (the owner, 28 Dec 2026: "ensure shells are
// full numbers", "we don't want things to be too hard to achieve", "raise them now just a little bit and then
// we'll see if we need to touch things down or touch things up").
// Fails if: a number in P or a price is a fraction or nothing; something pays less, or less often a day, than on 28 Dec 2026 before
// the raise; a round, a review, a shared or doubled amount, a guest brought along or what waits for tomorrow comes to a fraction;
// the parts a player is told don't add up to what the purse gets.
//   node tests/check-v2-whole-shells.js
// Going below BEFORE is the owner's decision: change it here together with P.
"use strict";
const path = require("path"); require(path.join(__dirname, "..", "shells.js"));
const C = globalThis.TPShellsCore, P = C.P, DAY = 86400000, whole = n => Number.isInteger(n) && n >= 0;
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); } };

// 1. The numbers themselves
const flat = Object.keys(P).flatMap(k => [].concat(P[k]).map((n, i) => [k + (Array.isArray(P[k]) ? i + 1 : ""), n]));
check("every number in P is whole and more than nothing (" + flat.length + ")", flat.length >= 28 && flat.every(e => whole(e[1]) && e[1] > 0), flat.filter(e => !whole(e[1]) || !e[1]));
const prices = Object.keys(C.THINGS).filter(k => !C.keepOf(k) /* a keepsake is given, never sold */).map(k => "h-" + k).concat(Object.keys(C.RIDES).map(k => "v-" + k), Object.keys(C.PAINTS).map(k => "p-car-" + k), Object.keys(C.COLS).flatMap(id => C.COLS[id].map(c => "c-" + id + "-" + c).concat(C.pieces(id).map(p => "a-" + id + "-" + p))));
check("every price too (" + prices.length + ")", prices.length > 150 && prices.every(i => whole(C.price(i)) && C.price(i) > 0), prices.filter(i => !whole(C.price(i)) || !C.price(i)));

// 2. Never less than before the raise
const BEFORE = { welcome: 35, gift: [5, 6, 7, 8, 9, 10, 12], review: 2, reviewMax: 20, streak: 10, rest: 2, verse: 3, verseDay: 10, chapter: 10, badge: 20, one: 50, solo: 5, soloDay: 3, tog: [12, 15, 18, 20], togDay: 8, samePair: 5, friend: 5, friendWeek: 5, dayCap: 400 };
const less = Object.keys(BEFORE).filter(k => [].concat(BEFORE[k]).some((n, i) => !([].concat(P[k])[i] >= n))); check("nothing pays less, or less often, than before", !less.length, less);
const sum = (h, evs) => evs.reduce((s, ev, i) => { const r = C.apply(s.h, ev, { now: 30000 * DAY + i * 1000, day: 30000, stamp: 30000 * DAY + i * 1000 }); return r ? { h: r.h, n: s.n + r.got } : s; }, { h, n: 0 }).n, seeded = () => ({ purse: { earned: 0, spent: 0, today: 0, dayAt: 0 } });
const had = n => Math.min(BEFORE.reviewMax, BEFORE.review * n), low = []; for (let n = 1; n <= 40; n++) if (sum(seeded(), [{ type: "review", key: "a", n, all: false }]) < had(n)) low.push(n); check("a day's verses, one to forty: never less than before", !low.length, low);
const most = 2 * P.gift[6] + P.reviewMax + P.streak + P.verse * P.verseDay + P.solo * P.soloDay + P.tog[3] * P.togDay + P.friend * P.friendWeek;
check("a full day of everything still fits under the day's cap", most <= P.dayCap, [most, P.dayCap]);

// 3. Thirty days of three hundred players who do anything at all, with counts no page should ever send among it
let seed = 20261228; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, int = n => Math.floor(rnd() * n), odd = () => rnd() < .1 ? rnd() * 12 : int(12);
const bad = []; let events = 0, paid = 0, joined = 0, owed = 0, key = 0;
const event = () => {
  const t = int(6), folk = Array.from({ length: int(6) }, () => "p" + int(9)), vs = Array.from({ length: 1 + int(14) }, () => 1 + int(22) + ":" + (1 + int(20)));
  return t === 0 || t === 1 ? { type: "round", key: "k" + ++key, pct: rnd() * 100, words: odd() * 4, people: folk, friends: folk.slice(0, 2), verses: vs } : t === 2 ? { type: "verses", verses: vs } : t === 3 ? { type: "review", key: "k" + ++key, n: odd(), seen: 9, all: rnd() < .5 }
    : t === 4 ? { type: "chapter", c: String(1 + int(22)) } : rnd() < .5 ? { type: "gift" } : { type: "badge", id: rnd() < .1 ? "all_one" : "b" + int(60) };
};
function step(h, ev, c){
  const before = h.owe || 0, r = C.apply(h, ev, c); if (!r) return h; events++;
  const u = r.h.purse || {}, told = r.parts.reduce((n, p) => n + p.n, 0), all = [r.got, r.h.owe || 0, u.earned || 0, u.today || 0, C.balance(r.h)].concat(r.parts.map(p => p.n));
  if (!all.every(whole) || told + before !== r.got + (r.h.owe || 0) || (u.today || 0) > P.dayCap) bad.push([ev.type, ev.n, all, told, before]);
  if (r.got) paid++; if (r.h.owe) owed++; return r.h;
}
for (let who = 0; who < 300; who++){
  let h = {}; const day0 = 20000 + who * 40;
  if (who % 10 === 0) for (let i = 0; i < 45; i++) h = step(h, { type: "badge", id: "many" + i }, { now: day0 * DAY + 7 * 3600000 + i, day: day0, stamp: day0 * DAY + 7 * 3600000 + i });      // more in a morning than a day may pay
  for (let d = 0; d < 30; d++) for (let i = 0, n = int(7); i < n; i++) h = step(h, event(), { now: (day0 + d) * DAY + (8 + i) * 3600000, day: day0 + d, stamp: (day0 + d) * DAY + (8 + i) * 3600000 });
  if (who % 2){      // a guest's day, shared out and brought along to an account that has played as well: what the shares come to is whole too
    const c = m => ({ now: (day0 + 29) * DAY + 20 * 3600000 + m * 60000, day: day0 + 29, stamp: (day0 + 29) * DAY + 20 * 3600000 + m * 60000 }); let g = {};
    for (let i = 0, n = 2 + int(12); i < n; i++) g = step(g, event(), c(i)); g.born = who + 1;
    h = step(h, { type: "guest", n: C.balance(g) + (rnd() < .1 ? .4 : 0), house: g }, c(30)); joined++;
  }
}
check("every amount paid, shared, doubled, brought along or left for tomorrow is whole, and the parts add up (" + events + " times paid or counted, " + joined + " guests)", events > 10000 && paid > 8000 && joined === 150 && !bad.length, bad.slice(0, 4));
check("some of it had to wait for the next day", owed > 0, owed);
console.log("check-v2-whole-shells: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
