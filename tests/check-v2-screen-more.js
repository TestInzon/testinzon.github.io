/* check-v2-screen-more.js · screen-more.js without a page: who counts as somebody I play with, which call comes and when, where the three stand round the Bag, when a word goes; every word in both languages.        node tests/check-v2-screen-more.js */
"use strict";
const M = require("../screen-more.js"), fs = require("fs"), path = require("path"); let n = 0, bad = 0; const check = (name, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL " + name + " " + JSON.stringify(x === undefined ? "" : x)); } };

/* faces */
{ const K = {}, at = (far, more) => [Object.assign({ name: "Joy", far }, more)]; let t = 0, on; const run = (L, s) => { for (let i = 0; i < s * 4; i++){ t += 250; on = M.keep(K, L, .25, t); } return on.join(); };
  check("passing by is not playing together", run(at(5), M.TIME - 2) === "", on); run(at(60), 20); check("side by side long enough", run(at(5), M.TIME + .5) === "Joy"); check("she stays when she walks off", run(at(300), 60) === "Joy"); check("a broken line for a moment doesn't lose her", run([], M.GONE - 3) === "Joy"); check("gone for good after that", run([], 5) === "" && !K.Joy, K);
  run(at(5), M.TIME + 1); check("nothing together for long: her face rests", run(at(300), M.STAY / 1000 + 5) === ""); run([], M.GONE + 2); check("inside a game nobody is side by side", run(at(3, { busy: "in Stamp" }), 40) === ""); }

/* calls */
{ const NOW = 1e9, lob = (code, who, k = 2) => ({ code, g: "showdown", n: k, m: 8, people: who.map(name => ({ name })) }), fresh = () => ({ said: {}, friendAt: -1e9, otherAt: -1e9, rest: 0 }), friend = x => x === "Joy", code = (L, S, t = NOW, who = "all") => { const r = M.pick(L, S, t, who, friend); return r ? r.o.code + (r.friend ? "+" : "") + r.p.name : ""; };
  const A = lob("AAA", ["Sam", "Lee", "Ann"], 5), B = lob("BBB", ["Sam", "Joy"]);
  check("a friend's comes first, and it is the friend who calls", code([A, B], fresh()) === "BBB+Joy", code([A, B], fresh())); check("else the fullest", code([lob("CCC", ["Lee"], 1), A], fresh()) === "AAASam"); check("each calls once", code([B], Object.assign(fresh(), { said: { BBB: 1 } })) === ""); check("a full one doesn't call", code([lob("DDD", ["Joy"], 8)], fresh()) === ""); check("an empty one neither", code([lob("EEE", [])], fresh()) === "");
  let S = Object.assign(fresh(), { friendAt: NOW - M.FRIENDS + 1000 }); check("a minute's peace between two friends' calls", code([B], S) === "" && code([B], S, NOW + 2000) === "BBB+Joy"); S = Object.assign(fresh(), { otherAt: NOW - M.OTHERS + 1000 }); check("five between two of others", code([A], S) === "" && code([A], S, NOW + 2000) === "AAASam" && code([A, B], S) === "BBB+Joy");
  S = Object.assign(fresh(), { rest: NOW + 1000 }); check("Not now: others are quiet, friends aren't", code([A], S) === "" && code([B], S) === "BBB+Joy"); check("seen by friends only: friends' calls only", code([A], fresh(), NOW, "friends") === "" && code([B], fresh(), NOW, "friends") === "BBB+Joy"); }

/* the Bag */
for (const across of [false, true]) for (const k of [1, 2, 3]){ const r = across ? 104 : 112, P = M.fan(k, across, r); check("round the Bag " + k + across, P.length === k && P.every(p => Math.abs(Math.hypot(p[0], p[1]) - r) < .01 && (across ? p[1] < -60 : p[1] <= .01 && p[0] <= .01)), P); for (let i = 1; i < k; i++) check("room for a finger between them", Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) > 60, P); }

/* words laid aside */
check("new: the word stays", !M.knows(undefined, 5) && !M.knows([M.USES - 1, 0], 5)); check("known: it goes", M.knows([M.USES, 0], 5)); check("long unused: it comes back", !M.knows([99, 0], M.AGAIN + 1));

/* both languages, the same things to fill in */
Object.keys(M.W).forEach(k => { const w = M.W[k], f = s => (s.match(/\{\w+\}/g) || []).sort().join(); check(k + " in both languages", w.length === 2 && w[0] && w[1] && (k === "m" || /[가-힣]/.test(w[1])) && f(w[0]) === f(w[1]), w); check(k + " without dashes", !/[–—]/.test(w.join("")), w); });
/* each can be switched off, in one place */
{ const s = fs.readFileSync(path.join(__dirname, "../screen-more.js"), "utf8"); check("one place to switch each off", /var ON = \{ mates: true, calls: true, slide: true, short: true \}/.test(s)); for (const k of ["mates", "calls", "slide", "short"]) check(k + " asks that place", s.includes('on("' + k + '")')); }
console.log("screen-more: " + n + " checked, " + bad + " failed"); process.exit(bad ? 1 : 0);
