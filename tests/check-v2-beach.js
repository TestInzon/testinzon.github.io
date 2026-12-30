// tests/check-v2-beach.js: the beach road's page of sand (beach.js, world-beach.js, the steps in world-verse.js). The owner, 30 Dec 2026: thumbs up on "Should I build the beach road next?"
// No browser: the steps by which a verse goes, its words, and that only what was written whole from memory counts. On the real page: tests/sand.mjs.
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let ok = 0; const bad = [], check = (n, c, x) => { if (c) ok++; else bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 300))); };
const box = {}; box.window = box; box.globalThis = box; const vm = require("vm"); vm.createContext(box); ["world-names.js", "world-verse.js"].forEach(f => vm.runInContext(read(f), box, { filename: f })); const C = box.TPWorldCore, js = read("beach.js"), verse = read("world-verse.js"), world = read("world-beach.js"), land = (() => { const b = zlib.gunzipSync(fs.readFileSync(path.join(root, "places3d/beyond/beach.land.gz"))); return JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)).toString()); })();

/* each wave leaves less: some of the words, then only first letters, then nothing */
for (const n of [3, 5, 9, 13, 14, 24, 25, 40, 70]) for (const long of [13, 24]){ const L = C.sandSteps(Array.from({ length: n }, (_, i) => ({ raw: "w" + i })), long), last = L[L.length - 1], first = L[L.length - 2];
  check(n + " words: the last step is written, whole", last.type === true && L.filter(s => s.type).length === 1, L); check(n + " words: before it every word shows its first letter only", first.first === true && first.hide === 100 && first.a === 0 && first.b === n, L);
  check(n + " words: no more than four steps, and none of them takes everything at once", L.length <= 4 && L.slice(0, -2).every(s => s.hide < 100 || s.b - s.a < n), L); const seen = new Set(); L.slice(0, -2).forEach(s => { for (let i = s.a; i < s.b; i++) seen.add(i); }); check(n + " words: all of it is met before", n < 5 || seen.size === n, L); }

/* what counts */
check("a new verse goes to Your verses only once it is right, whole", /right: function\(tr\)\{ if \(!had && root\.TPVerses\) TPVerses\.learnt\(\[k\], tr\)/.test(js)); check("a verse of Your verses is judged as in its reviews, once, and only when it is due", /if \(res\) return;/.test(js) && /if \(due\) res = R\(\)\.said\(/.test(js));
check("its shells are the quest's, once a day", /TPQuest\.pays\("beach"\)/.test(js) && !/earn\(|TPShells/.test(js)); check("the noticeboard hears of it", /what: "sand"/.test(js));
check("the page is found again whatever happens: closed, no line, the wrong word", /done: function\(\)\{ busy = false; F = null; hold\(false\); P\.lay\(null\); \}/.test(js) && (js.match(/lost\(f\)/g) || []).length >= 4);
check("the sand never shows what one is to write", /plain && e\.state !== "done" && e\.state !== "miss" \? \[\]/.test(js) && /k: all \|\| X\.way < 100 &&/.test(verse));

/* words */
{ const w = { TPBeach: null }; new Function("window", js)(w); const W = w.TPBeach.W; for (const k in W) check(k + ": English and Korean", W[k].length === 2 && /[가-힣]/.test(W[k][1]) && !/[가-힣]/.test(W[k][0]) && !/\s{2}|!!/.test(W[k].join("|")), W[k]); }

/* the place */
const [px, pz, q, r] = land.page, bay = land.bay, d = Math.hypot(px - bay[0], (pz - bay[1]) / bay[3]) - bay[2]; check("the page lies above the water's line, where a wave comes to", d > 6 && d < 14, d); check("the board stands beside the page", land.park.desk.length === 1 && Math.hypot(land.park.desk[0][0] - px, land.park.desk[0][1] - pz) < r + 6);
for (const k of ["umba", "umbb", "umbc", "castle", "boat", "ball", "tower", "flag"]) for (const p of land.park[k] || []) check(k + " leaves the page free", Math.hypot(p[0] - px, p[1] - pz) > 8.5, p);
check("a phone that is short of time gets a smaller sheet, and none moves for whoever wants it calm", /light \? 896 : 1792/.test(world) && /if \(calm\(\)\) \{ settle\(\); return ok\(\); \}/.test(world));
console.log(bad.length ? bad.map(b => "FAIL  " + b).join("\n") + "\ncheck-v2-beach: " + bad.length + " FAILED" : "check-v2-beach: " + ok + " checks passed"); process.exit(bad.length ? 1 : 0);
