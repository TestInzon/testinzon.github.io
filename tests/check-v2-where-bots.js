// tests/check-v2-where-bots.js · the computer's players in "What's that verse again?" (where-bots.js; the owner, 28 December 2026:
// "Allow bots in single player and multiplayer", "Assume bots are for every game"). Fails when: Easy, Medium and Hard are no longer
// as strong as in the other games (a beginner beats Easy about 7 times in 10, Medium and an average player, Hard and a strong one are
// even), in any choice of chapters, level, number of verses or language; the same round gives two pages different picks; a pick isn't
// one a person could make, or is marked wrong while it is right; a bot is quicker than anybody can read; their names, levels or faces
// are no longer the games' own; or they count where only people do.   node tests/check-v2-where-bots.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + name + (x === undefined ? "" : "\n      " + JSON.stringify(x))); } };
const B = require("../where-bots.js"), Q = require("../where-points.js"), P = require("../where-places.js"), T = P.VERSES, cnt = c => T[c - 1], all = T.map((_, i) => i + 1);
const ask = (who, key, k, i, o) => { const given = o.lv === "easy" || o.chs.length === 1, w = Q.words(k, o.tag), words = o.lv === "tough" ? Math.min(o.tag === "k" ? 6 : 9, w) : w;
  return B.answer(k, { who, key, i, lv: o.lv, given, chs: o.chs, count: cnt, words, tag: o.tag, all: [k].concat(o.twins || []), alike: o.alike, end: o.calm ? 0 : Q.read(k, o.tag, o.lv) + Q.win(o.lv) }); };
const round = (who, key, ks, o) => { const given = o.lv === "easy" || o.chs.length === 1; let sum = 0, row = 0; ks.forEach((k, i) => { const a = ask(who, key, k, i, o), x = Q.one(k, { v: a.v, ms: a.ms, t: o.tag, at: 1 }, 0, 0, o.lv, given); row = x.ok ? row + 1 : 0; sum += x.pts + (x.ok ? Math.min(Q.RUN_MAX, Q.RUN * (row - 1)) : 0); }); return sum; };

// 1. how strong
for (const lv of ["easy", "medium", "tough"]) for (const chs of [all, [4, 5, 6], [12]]) for (const [tag, N] of [["n", 7], ["k", 7], ["n", 5], ["k", 10]]){
  const r = B.dice("s" + lv + chs + tag + N), G = 1500, won = {}; const pool = chs.flatMap(c => Array.from({ length: cnt(c) }, (_, i) => c + ":" + (i + 1)));
  for (const [p, b] of [["beginner", "easy"], ["average", "medium"], ["strong", "hard"]]){ let w = 0; for (let g = 0; g < G; g++){ const ks = []; while (ks.length < N){ const k = pool[Math.floor(r() * pool.length)]; if (!ks.includes(k)) ks.push(k); } const a = round(B.PEOPLE[p], "p" + g + r(), ks, { lv, chs, tag }), c = round(b, "b" + g + r(), ks, { lv, chs, tag }); w += a > c ? 1 : a === c ? .5 : 0; } won[b] = Math.round(100 * w / G); }
  check(`${lv}, chapters ${chs.length}, ${tag}, ${N} verses: beginner over Easy 60 to 78 of 100, the others even`, won.easy >= 60 && won.easy <= 78 && Math.abs(won.medium - 50) <= 5 && Math.abs(won.hard - 50) <= 5, won); }

// 2. what it picks
{ const seen = { ok: 0, pass: 0, out: 0, ch: 0, v: 0, next: 0, far: 0 }; let odd = [], quick = Infinity;
  for (let g = 0; g < 9000; g++){ const c = 1 + g % 22, k = c + ":" + (1 + g % cnt(c)), lv = ["easy", "medium", "tough"][g % 3], who = B.LEVELS[g % 3], chs = g % 2 ? all : [Math.max(1, c - 1), c, Math.min(22, c + 1)].filter((x, i, l) => l.indexOf(x) === i), a = ask(who, "x" + g, k, g % 10, { lv, chs, tag: g % 2 ? "n" : "k" });
    quick = Math.min(quick, a.ms); if (a.v === k + "+"){ seen.ok++; continue; } if (a.v === "-"){ seen.pass++; continue; } if (a.v === "!"){ seen.out++; continue; }
    const [x, y] = a.v.split(":").map(Number); if (a.v.includes("+") || !chs.includes(x) || (y ? x !== c || !(y >= 1 && y <= cnt(c)) || y === +k.split(":")[1] : x === c || lv === "easy")) odd.push([k, a.v, lv]); else { seen[y ? "v" : "ch"]++; Math.abs(y ? y - k.split(":")[1] : x - c) <= 2 ? seen.next++ : seen.far++; } }
  check("every pick is one a person can make there", !odd.length, odd.slice(0, 5)); check("right ones, wrong chapters, wrong numbers, not sure, too late: all of it happens, and most misses are next door", seen.ok > 2000 && seen.pass > 200 && seen.ch > 300 && seen.v > 500 && seen.out > 10 && seen.next > seen.far, seen); check("nobody reads in no time", quick > 2500, quick);
  check("the same words elsewhere are right there too", Array.from({ length: 400 }, (_, g) => ask("easy", "t" + g, "2:7", 0, { lv: "medium", chs: [2, 3], tag: "n", twins: ["2:11", "3:6"], alike: () => ["2:11", "3:6"] })).every(a => a.v !== "2:11" && a.v !== "3"));
  check("calm: no candle, so nobody is too late", Array.from({ length: 900 }, (_, g) => ask("easy", "c" + g, "1:16", 0, { lv: "medium", chs: all, tag: "n", calm: 1 })).every(a => a.v !== "!")); }
check("the same round is the same on every page", ["easy", "medium", "hard"].every(l => JSON.stringify(ask(l, "rA", "5:9", 2, { lv: "medium", chs: all, tag: "n" })) === JSON.stringify(ask(l, "rA", "5:9", 2, { lv: "medium", chs: all, tag: "n" }))) && ask("hard", "rA", "5:9", 2, { lv: "medium", chs: all, tag: "n" }).ms !== ask("hard", "rB", "5:9", 2, { lv: "medium", chs: all, tag: "n" }).ms);

// 3. the games' own bots
const pool = f => (/const BOT_NAME_POOL = (\[[\s\S]*?\]);/.exec(read(f)) || [])[1];
check("the names are the games' list", JSON.stringify(eval(pool("fast-victorious.html"))) === JSON.stringify(B.NAMES));
const W = read("where-together.js"), H = read("where.html"), S = read("study-room.js"), Y = read("where.js");
check("the page loads them, and the memory a match alone lives in", /where-bots\.js[\s\S]*alone\.js[\s\S]*where-together\.js/.test(H));
check("only people are waited for, paid for, counted together, or host", /var left|left = ids\.filter/.test(W) && /people: folk\(here\(x\)\)/.test(W) && /!bot\(id\) && right\(a\[id\]\)/.test(W) && /RRG\.allTogether\(folk\(ids\)/.test(W) && /left = folk\(ids\)\.filter/.test(W));
check("a room for thirty: bots fill it up to ten", /BOTS_TO = 10;/.test(W) && (W.match(/>= BOTS_TO/g) || []).length >= 3);
check("alone takes none of the 100 places and can't be gone back to", /return S\.on && !S\.alone \|\|/.test(S) && /id: function\(\)\{ return live\(\) \? S\.me/.test(S) && !/rrgActiveSession/.test(S.slice(S.indexOf("function alone(o)"), S.indexOf("function live()"))));
check("four of five verses found are paid: a verse is more than a word", /words: right \* 5/.test(Y) && /words: got\.length \* 5/.test(W));
console.log("check-v2-where-bots: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
