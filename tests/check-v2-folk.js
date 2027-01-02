// check-v2-folk.js · the villagers of 13 Overworld in numbers and words (folk-core.js, folk-<place>.js). Run: node tests/check-v2-folk.js
// The owner, 30 Dec 2026: "Random villagers as well to talk to who give tips and/or share their difficult but rewarding and hopeful journey memorising Revelation".
// A place added later is read by itself: its folk-<place>.js and one line in PLACES of folk.js.
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), F = require("../folk-core.js"), read = f => fs.readFileSync(path.join(root, f), "utf8");
const NAMES = [...read("app-common.js").matchAll(/^\s*"nav\.(?:stamp|fv|showdown|impostor|origin)":\s*\{ en: "([^"]+)", ko: "([^"]+)"/gm)].map(m => [m[1], m[2]]);
let ok = 0; const bad = []; const check = (n, v, x) => { if (v) ok++; else { bad.push(n); console.log("FAIL " + n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 400))); } };
const files = fs.readdirSync(root).filter(f => /^folk-(?!core)[a-z0-9-]+\.js$/.test(f)), src = read("folk.js"), ALL = [];
for (const f of files){ const p = f.slice(5, -3); check(p + " stands in PLACES of folk.js", new RegExp("\\b" + p + ": \\[").test(src)); const E = require("../" + f)[p]; check(f + " gives its people", Array.isArray(E)); if (Array.isArray(E)) for (const w of E) ALL.push({ ...w, place: p }); }
for (const m of (src.match(/var PLACES = \{(.*?)\};/) || ["", ""])[1].matchAll(/([a-z0-9]+): \[\[/g)) check(m[1] + " has its file", files.includes("folk-" + m[1] + ".js"));

/* who they are */
const PLAY = ["finn", "wommy", "lumi", "sunny", "koda", "paddy", "kiki", "roo", "wally", "maggie", "coach", "hup", "lyle"]; check("everybody has a name of their own", new Set(ALL.map(w => w.id)).size === ALL.length && new Set(ALL.map(w => w.name[0])).size === ALL.length);
for (const w of ALL){ const at = w.id + ": "; check(at + "an id the short text can hold", /^[a-z]+$/.test(w.id), w.id); check(at + "a name in both languages, none of the ten's", w.name.length === 2 && /[가-힣]/.test(w.name[1]) && !PLAY.includes(w.name[0].toLowerCase()), w.name);
  for (const lite of ["", "-lite"]) { check(at + "the body is there" + lite, fs.existsSync(path.join(root, "characters3d/merchants/" + w.body + lite + ".glb.gz"))); if (w.wear) check(at + "the clothes are there" + lite, fs.existsSync(path.join(root, "characters3d/merchants/" + w.wear + lite + ".w3d.gz"))); }
  check(at + "a story or tips, and something to say afterwards", (w.story && w.story.length > 1 || w.tips && w.tips.length > 1) && w.after && w.after.length > 0); check(at + "a home and three spots at least", w.home && w.into && w.spots.length > 2); }

/* what they say: two languages, short, kind, and only what is so */
const lines = w => { const L = []; (w.hello || []).forEach((l, i) => L.push(["hello " + i, l])); (w.story || []).forEach((s, i) => (Array.isArray(s[0]) ? s : [s.say || s]).forEach((l, j) => L.push(["story " + i + "." + j, l]))); (w.tips || []).forEach(t => (Array.isArray(t.say[0]) ? t.say : [t.say]).forEach(l => L.push(["tip " + t.id, l]))); (w.after || []).forEach((l, i) => L.push(["after " + i, l])); return L; };
const pair = l => Array.isArray(l) && l.length === 2 && l.every(s => typeof s === "string"), odd = { pair: [], ko: [], long: [], words: [], dash: [], marks: [], names: [] }; let n = 0;
for (const w of ALL) for (const [k, l] of lines(w)){ n++; const at = w.id + " " + k; if (l === "verse") continue; if (!pair(l)){ odd.pair.push(at); continue; } const [e, h] = l;
  if (!/[가-힣]/.test(h) || /[가-힣]/.test(e)) odd.ko.push(at); if (e.length > 230 || h.length > 150) odd.long.push([at, e.length, h.length]); if (/[–—]/.test(e + h)) odd.dash.push(at);
  if (NAMES.some(([a, b]) => e.includes(a) !== h.includes(b))) odd.names.push(at);
  if (/\bthe village\b(?! square)|학습 계획|\bstupid|\blazy|\bsinner|you (must|should)|unless you/i.test(e + h)) odd.words.push([at, e]);
  if ((e.match(/\{name\}/g) || []).length !== (h.match(/\{name\}/g) || []).length || ["“”", "‘"].some(m => m.length > 1 && (e.split(m[0]).length !== e.split(m[1]).length || h.split(m[0]).length !== h.split(m[1]).length))) odd.marks.push(at); }
check("there is something to say", n > 100, n); for (const [k, t] of [["pair", "every line in English and Korean"], ["ko", "the Korean is Korean, the English English"], ["long", "nothing longer than one breath"], ["words", "nothing that presses, and no old name"], ["dash", "no dashes"], ["marks", "names and quote marks agree"], ["names", "the site's own names, as each language has them"]]) check(t, !odd[k].length, odd[k]);
for (const w of ALL){ if (w.verse){ const g = {}; for (const f of ["translations-niv2011.js", "translations-niv1984.js", "translations-korean.js"]) new Function("window", read(f))(g); const [c, v] = w.verse.split(":").map(Number); check(w.id + ": the verse stands in all three versions", Object.keys(g.__TRANS_PARTS).length === 3 && Object.values(g.__TRANS_PARTS).every(T => T.some(ch => ch.chapter === c && ch.verses.some(e => +e[0] === v))), w.verse); }
  const T = w.tips || []; check(w.id + ": every tip has its own name", new Set(T.map(t => t.id)).size === T.length && T.every(t => /^[a-z]+$/.test(t.id))); }

/* a tip: never one that is done, never the same twice in a row, all of them before one comes again */
for (const w of ALL.filter(w => w.tips)){ const T = w.tips, told = []; let last = null, twice = false; for (let i = 0; i < T.length * 3; i++){ const t = F.tip(T, () => false, last, told); if (!t) break; if (t.id === last) twice = true; told.push(t.id); last = t.id; }
  const free = T.filter(t => !t.need).length; check(w.id + ": no tip twice in a row", !twice); check(w.id + ": every tip once before one comes again", new Set(told.slice(0, free)).size === free, told); check(w.id + ": nothing about what is done already", T.every(t => !t.done || F.tip([t], k => k === t.done, null, []) === null)); }

/* the day: everybody sees the same, nobody jumps, all are home by dusk */
const straight = (a, b) => [a, [(a[0] + b[0]) / 2 + .3, (a[1] + b[1]) / 2], b]; let jump = 0, late = 0, early = 1e9, same = true, visits = 0, still = [];
for (const w of ALL){ const who = { id: w.id, pace: w.pace, home: w.home, into: w.into, spots: w.spots.map(s => ({ at: s.sit || s.at, see: s.see, sit: !!s.sit })) }; const days = [];
  for (const d of [1, 2, 498000, 498001]){ const P = F.plan(who, d, straight), Q = F.plan(who, d, straight); same = same && JSON.stringify(P) === JSON.stringify(Q); days.push(JSON.stringify(P.G.map(g => g.k))); early = Math.min(early, P.from); late = Math.max(late, P.to); visits += P.G.filter(g => g.spot).length;
    let a = F.at(P, P.from + .01); for (let s = P.from + .11; s < P.to; s += .1){ const b = F.at(P, s); jump = Math.max(jump, Math.hypot(b.x - a.x, b.z - a.z)); a = b; } if (F.at(P, P.from - 1).out || F.at(P, P.to + 1).out || !F.at(P, (P.from + P.to) / 2).out) still.push(w.id + " " + d); }
  check(w.id + ": no two days are alike", new Set(days).size > 2); }
check("the same day for everybody, out of the clock alone", same); check("nobody jumps", jump < .25, jump); check("out after it grows light, home before it is dark", early > 0 && late <= F.LONG, [early, late]); check("in the house before and after", !still.length, still); check("a day is full of visits", visits / ALL.length / 4 > 10, visits / ALL.length / 4);
{ let prev = null, broken = 0; for (let t = 0; t < 3 * 3600e3; t += 5e3){ const d = F.day(t); if (prev && d.n === prev.n && d.s < prev.s || prev && d.n < prev.n) broken++; prev = d; } check("the days follow each other", broken === 0); const d = F.day(498000 * 3600e3 + 1800e3); check("it grows light on the half hour", Math.abs(d.s) < .001, d); }

/* what is remembered: one short text, no matter how many there are */
{ const o = {}; ALL.forEach((w, i) => { o[w.id] = { n: i + 1, told: (w.tips || []).map(t => t.id) }; }); const t = F.write(o); check("written and read again", JSON.stringify(F.read(t)) === JSON.stringify(F.read(F.write(F.read(t)))) && F.read(t)[ALL[0].id].n === 1); check("short enough for an account's choice", t.length < 900, t.length); check("nonsense does no harm", JSON.stringify(F.read("x=;=3;<b>=1;plum=2")) === JSON.stringify({ plum: { n: 2, told: [] } }) && JSON.stringify(F.read(null)) === "{}"); check("two devices: whoever knows more is right", F.join(F.read("plum=3"), F.read("plum=1;gus=2")).plum.n === 3 && F.join(F.read("plum=3"), F.read("plum=1;gus=2")).gus.n === 2); }
console.log(bad.length ? "check-v2-folk: " + bad.length + " FAILED" : "check-v2-folk: " + ok + " checks passed"); process.exit(bad.length ? 1 : 0);
