// check-v21140 — default time limits against average typing speeds, and Stamp's Whole passage.
// The owner, 25 Dec 2026: "ensure default time limits are tested to the average typing speeds" and yes to
// a Stamp match with no time limit. Runs the pages' own functions over the real verses in all three
// translations. If a default gets too tight for an average player, this fails. node tests/check-v21140.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const app = read("app-common.js"), st = read("stamp.html"), fv = read("fast-victorious.html"), imp = read("impostor.html");
const from = (src, name) => { const i = src.search(new RegExp("\\n(async )?function " + name + "\\(")); return i < 0 ? "" : src.slice(i, src.indexOf("\n}", i) + 2); };
const fn = n => from(st, n);
const between = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b));

const c = { window: {} }; vm.createContext(c);
for (const v of ["niv2011", "niv1984", "korean"]) vm.runInContext(read("translations-" + v + ".js"), c);
vm.runInContext(between(app, "//__PACE_START__", "//__PACE_END__") + "\nthis.RRG = { pace: { lang: paceLang, stampMs: paceStampMs, roundSec: paceRoundSec } };" +
  "\nObject.assign(this, { PACE, keys: paceKeys, blanks: paceBlanksMs, recite: paceReciteMs });", c);
vm.runInContext(between(st, "//__PURE_START__", "//__ST_PURE_END__"), c);
vm.runInContext("function versesFor(ver, ch){ return (window.__TRANS_PARTS[ver].filter(function(x){ return x.chapter === ch; })[0] || { verses: [] }).verses; }\n" +
  ["versesInRange", "stVerseList", "stBuildRound", "stSettle", "stAutoSec"].map(fn).join("\n") + "\nvar stAutoMemo = {};\nObject.assign(this, { settle: stSettle, list: stVerseList, round: stBuildRound });", c);
const T = c.window.__TRANS_PARTS, vers = Object.keys(T), lang = v => v === "korean" ? "ko" : "en";
const words = (ver, p) => c.list(Object.assign({ ver }, p)).map(v => c.tokeniseWords(v[1]));
const P = (chapter, a, endChapter, to) => ({ chapter, from: a, endChapter, to });

// ── the sums ──
check("a Korean syllable counts letter by letter", c.keys("한") === 3 && c.keys("그") === 2 && c.keys("왕") === 4 && c.keys("닭") === 4 && c.keys("the") === 3 && c.keys("“Write,") === 5);
check("English on a phone is 36 words a minute, on a keyboard 52", Math.round(c.PACE.keys.en.phone / 5) === 36 && Math.round(c.PACE.keys.en.keyboard / 5) === 52);
check("the constants name where they come from", ["Palin", "Dhakal", "Choi 2017", "Brysbaert", "Rhiu"].every(s => app.includes(s)));

// ── Stamp the Word, as it opens: Auto length, 3 rounds, 30% of the words hidden (v2.254.0), word bank on ──
const D = (over) => Object.assign({ hidePct: 30, len: 0, rounds: 3, whole: false, wordBank: true }, over);
check("the setup opens on Auto, timed rounds, three rounds, 30% hidden", /data-st-len="0" class="active"/.test(st) && /data-st-kind="timed" class="active"/.test(st) && /id="stRoundsRange" min="1" max="10" step="1" value="3"/.test(st) && /id="stHideRange" min="10" max="100" step="5" value="30"/.test(st));
// ── v2.254.0, the owner: "default % to hide on stamp can be 50%?", "or maybe 30% like Origin" ──
check("Stamp starts at the same share as Origin, in the setup, the lobby and a room without the setting", /const ST_HIDE_START = 30;/.test(st) && /\nlet globalPct=30;/.test(read("origin.html")) && /id="stLobbyHideRange" min="10" max="100" step="5" value="30"/.test(st) &&
  /id="stHideLabel">30%</.test(st) && /id="stLobbyHideLabel">30%</.test(st) && !/: 50\b/.test(fn("stReadSettings") + fn("stRoomSettings")));
{ const pick = {}; vm.createContext(pick); vm.runInContext("const ST_HIDE_START = 30;" + fn("stHidePick") + "\nthis.f = stHidePick;", pick);
  check("an old 50 that was saved for everyone gives way to the new start; a number somebody picked stays, 50 included from now on", [[{ hide: 50 }, 30], [{}, 30], [{ hide: 80 }, 80], [{ hide: 10 }, 10], [{ pct: 0 }, 30], [{ pct: 50 }, 50], [{ pct: 100, hide: 50 }, 100]].every(x => pick.f(x[0]) === x[1]));
  check("a slider nobody moved is remembered as not picked", /pct: st\.hidePct === ST_HIDE_START \? 0 : st\.hidePct,/.test(st)); }
check("at 30% every verse has something to stamp", vers.every(ver => T[ver].every(ch => ch.verses.every(v => c.stMaskFor(c.tokeniseWords(v[1]).length, 30, "x").length > 0))));
check("a room without the setting plays Auto too", /len: typeof s\.roundLenSec === "number" \? s\.roundLenSec : 0,/.test(st));
check("hosts can still set their own, before the room and in it", [0, 60, 90, 120, 180].every(n => st.includes('data-st-len="' + n + '"') && st.includes('data-st-len-lobby="' + n + '"')));
// What an average player needs for the round really dealt, however they play it.
function needSec(ver, p, s, start){
  const r = c.round(Object.assign({ ver }, p), s, 1, "seed", 0), w = [];
  r.verses.forEach((v, i) => c.tokeniseWords(c.versesFor(ver, v.c).find(x => x[0] === v.v)[1]).forEach((t, k) => w.push({ w: t.raw, hidden: r.masks[i].includes(k) })));
  return Math.max(...(s.wordBank ? ["tap", "keyboard"] : ["phone", "keyboard"]).map(h => c.blanks(w, lang(ver), h))) / 1000;
}
vm.runInContext("this.versesFor = versesFor;", c);
const passages = [];
for (let ch = 1; ch <= 22; ch++){ passages.push(P(ch, 1, ch, 99)); passages.push(P(ch, 1, ch, 1)); passages.push(P(ch, 3, ch, 5)); }
passages.push(P(1, 1, 1, 3), P(20, 1, 22, 99), P(1, 1, 3, 99), P(1, 1, 22, 99));
let least = 1, tight = [];
for (const ver of vers) for (const p of passages) for (const over of [{}, { wordBank: false }, { hidePct: 10 }, { hidePct: 50 }, { hidePct: 50, wordBank: false }, { hidePct: 100 }, { hidePct: 100, wordBank: false }, { rounds: 1 }, { rounds: 10 }]){
  const s = c.settle(D(over), Object.assign({ ver }, p)), need = needSec(ver, p, s), match = s.roundLenSec * s.roundsTotal;
  // A passage an average player can do in three minutes with time to spare
  // has to fit in ONE round; a longer one is spread over the match's rounds.
  const left = 1 - need / (need * 1.2 > 180 ? match : s.roundLenSec);
  least = Math.min(least, left);
  if (left < .1) tight.push([ver, p.chapter + ":" + p.from, JSON.stringify(over), left.toFixed(2)].join(" "));
}
check("Stamp: an average player gets through every chapter, short passage and the whole book with 10% of the time left: " + tight.slice(0, 4).join("; "), !tight.length);
check("Stamp: the round is never shorter than the old 90 seconds", vers.every(ver => c.settle(D(), Object.assign({ ver }, P(22, 21, 22, 21))).roundLenSec === 90));
check("Stamp: the verses the page opens with fit in one round", vers.every(ver => { const s = c.settle(D(), Object.assign({ ver }, P(1, 1, 1, 3))); return needSec(ver, P(1, 1, 1, 3), s) < s.roundLenSec * .85; }));
check("Stamp: a length the host picked is played as picked", c.settle(D({ len: 60 }), Object.assign({ ver: "niv2011" }, P(1, 1, 22, 99))).roundLenSec === 60);
check("Stamp: an old saved 90 seconds nobody chose doesn't hide Auto", /typeof v\.secs === "number" \? v\.secs : v\.len && v\.len !== 90 \? v\.len : 0/.test(st));

// ── Fast & Victorious: the target time, and what the others get after the first is in ──
const f = {}; vm.createContext(f);
vm.runInContext(between(fv, "const TARGET_TIME_WPM", "// v2.9.0: a REAL attempt") + between(fv, "const MP_GRACE_FRACTION", "function mpStartGraceTimer") + "\nObject.assign(this, { target: targetTimeMs, grace: graceMsFor });", f);
const short = [];
for (const ver of vers) for (const p of passages.concat(...T[ver].map(ch => ch.verses.map(v => P(ch.chapter, v[0], ch.chapter, v[0]))))){
  const w = words(ver, p).flat().map(t => t.raw); if (!w.length) continue;
  const need = Math.max(c.recite(w, lang(ver), "phone"), c.recite(w, lang(ver), "keyboard"));
  if (need > f.target(w.length)) short.push(ver + " " + p.chapter + ":" + p.from + " target");
  // First home after a quarter, a half and all of the average player's time.
  for (const k of [.25, .5, 1]) if (need > need * k + f.grace(need * k, w.length)) short.push(ver + " " + p.chapter + ":" + p.from + " grace");
}
check("F&V: an average player on a phone beats the target time on every verse and chapter, and is never cut off by a faster one: " + short.slice(0, 4).join("; "), !short.length);
check("F&V: half the first time and 20 seconds stay the least", f.grace(600000, 10) === 300000 && f.grace(1000, 0) === 20000);
check("F&V: the timer is given the passage's words", /graceMsFor\(submission\.durationMs, submission\.total\)/.test(fv));

// ── Impostor: one clue of up to five words in 60 seconds, a message in the 90 second debate ──
// Writing your own words runs at 19 words a minute against 32.5 copied (Karat et al. 1999).
const ms = n => { const m = imp.match(new RegExp("const " + n + " = (\\d+) \\* 1000")); return m ? +m[1] * 1000 : 0; };
const own = (l, n) => n * (l === "ko" ? 7.6 : 5) / c.PACE.keys[l].phone * 60000 * 32.5 / 19, scan = (l, n) => n * 60000 / c.PACE.read[l];
for (const l of ["en", "ko"]){
  check("Impostor (" + l + "): time to turn the card, read the twelve words, think and type five words", scan(l, 40) + c.PACE.thinkMs + own(l, 5) < ms("IMP_CLUE_MS") * .85);
  check("Impostor (" + l + "): time to read everyone and write one message in the debate", scan(l, 90) + own(l, 10) < ms("IMP_DEBATE_MS") * .85);
}

// ── Whole passage ──
const w = c.settle(D({ whole: true, rounds: 5, len: 60 }), Object.assign({ ver: "niv2011" }, P(20, 1, 22, 99)));
check("whole: one go, no clock, whatever the rounds and length were", w.roundsTotal === 1 && w.roundLenSec === 0 && w.rounds === 5 && w.len === 60);
check("whole: every verse once, first to last", (r => r.verses.length === 63 && r.verses[0].c === 20 && r.verses[0].v === 1 && r.verses[62].c === 22 && r.verses[62].v === 21)(c.round(Object.assign({ ver: "niv2011" }, P(20, 1, 22, 99)), w, 1, "s", 0)));
check("whole: the round is written with no deadline", /endsAt: settings\.whole \? null :/.test(fn("mpCompleteStart")));
check("whole: a missing deadline never reads as time up", (t => t.indexOf('typeof room.stampRound.endsAt !== "number"') > 0 && t.indexOf('typeof room.stampRound.endsAt !== "number"') < t.indexOf("remain <= 0"))(fn("stClockTick")));
{ const g = { mpState: { roomCode: "ABC234", playerId: "me" }, Date: { now: () => g.t }, t: 0 }; vm.createContext(g);
  vm.runInContext("function mpPlayerEntries(r){ return r.p; }\nvar ST_IDLE_MS = 180000; this.stMoved = {};\n" + ["stSeatDone", "stSeatsIn", "stAllDone", "stSeatIdle"].map(fn).join("\n") + "\nthis.done = stAllDone;", g);
  const R = (a, b, len) => ({ round: 1, stampRound: { lenSec: len === undefined ? 0 : len, verses: [1, 2] }, p: [{ playerId: "a", stVerse: a, stWords: a }, { playerId: "b", stVerse: b, stWords: b }] });
  check("whole: nobody done, nobody stops anyone however long it takes", !g.done(R(1, 1)) && (g.t = 9e6, !g.done(R(1, 1))));
  g.stMoved.first = { key: "ABC234|1", at: g.t };
  check("whole: one done, the other still has three minutes", !g.done(R(2, 1)) && (g.t += 179000, !g.done(R(2, 1))));
  check("whole: a word stamped starts them again", (g.t += 500, !g.done({ round: 1, stampRound: { lenSec: 0, verses: [1, 2] }, p: [{ playerId: "a", stVerse: 2, stWords: 2 }, { playerId: "b", stVerse: 1, stWords: 7 }] })));
  check("whole: three minutes without a word ends the wait", (g.t += 180000, g.done({ round: 1, stampRound: { lenSec: 0, verses: [1, 2] }, p: [{ playerId: "a", stVerse: 2, stWords: 2 }, { playerId: "b", stVerse: 1, stWords: 7 }] })));
  check("timed rounds never drop anyone for being slow", (g.stMoved = {}, g.done(R(2, 1, 90)), g.t += 9e6, !g.done(R(2, 1, 90))));
}
const W = require(path.join(root, "stamp-words.js")), wk = (p, room) => W.setupKey(w, room, Object.assign({ ver: "niv2011" }, p));
check("whole: a best is kept for that passage, apart from timed ones, in a key Firebase takes", wk(P(20, 1, 22, 21)) !== wk(P(1, 1, 1, 3)) && wk(P(1, 1, 1, 3), true) !== wk(P(1, 1, 1, 3), false) && !/[.#$\/[\]]/.test(wk(P(20, 1, 22, 21))) && !/undefined/.test(wk(P(20, 1, 22, 21))));
check("whole: alone, it is kept after every word and goes with the score", /stKeepSave\(\)/.test(fn("stAfterProgress")) && /stKeepDrop\(\)/.test(fn("stSoloTimeUp")));
check("whole: alone, it can be ended early for its score", /st\.endWhole/.test(fn("sdRenderEndRound")) && /else stSoloTimeUp\(\)/.test(st));
check("whole: the setup says \"everyone\" for a room and \"you\" alone, as soon as it is chosen", /stKindNote\(s, sdStage\.chooseStep === "multi"\)/.test(fn("stPaintKind")) && /stPaintKind\(\);/.test(fn("sdSetChooseStep")));
check("the choice is in the setup and the lobby", /id="stKindModes"/.test(st) && /id="stLobbyKindModes"/.test(st));

console.log("check-v21140: " + pass + "/" + (pass + fail) + " (least time left in Stamp: " + Math.round(least * 100) + "%)");
process.exit(fail ? 1 : 0);
