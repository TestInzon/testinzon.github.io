// v2.170.0: Fast & Victorious's bots type like people. The owner, 25 Dec 2026, watched a bot run 200 words
// ahead on a phone, and said yes to slower ones. Works out how long an average person needs to recite the real
// verses (PACE, app-common.js: published typing averages, thinking included) and holds the bots to it, in every
// translation, together with the clocks a bot has to fit.   node tests/check-v21700.js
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


const pure = fv.slice(fv.indexOf("//__BOT_PURE_START__"), fv.indexOf("//__BOT_PURE_END__"));
const B = {}; vm.createContext(B); vm.runInContext(pure + "\nObject.assign(this, { D: BOT_DIFFICULTIES, wpm: botWpm, dur: botDurationMs, luck: botLuck });", B);
const S = {}; vm.createContext(S); vm.runInContext(["targetTimeMs"].map(n => from(fv, n)).join("\n") + /const TARGET_TIME_WPM[^\n]+\n[^\n]+/.exec(fv)[0].replace(/const /g, "var ") + "\n" +
  (/const MP_GRACE_FRACTION[^\n]+\n[^\n]+/.exec(fv)[0]).replace(/const /g, "var ") + from(fv, "graceMsFor"), S);
const clock = ms => Math.floor(Math.round(ms / 1000) / 60) + ":" + String(Math.round(ms / 1000) % 60).padStart(2, "0");
check("200 English words: 10:00, 5:33 and 2:21", ["easy", "medium", "hard"].map(d => clock(B.dur(200, d, "niv2011"))).join() === "10:00,5:33,2:21");
for (const ver of vers){
  const raw = [].concat(...words(ver, P(1, 1, 22, 99))).map(t => t.raw), rate = d => raw.length / c.recite(raw, lang(ver), d) * 60000;
  const phone = rate("phone"), keys = rate("keyboard"), w = d => B.wpm(d, ver), say = ver + ": easy " + w("easy") + ", medium " + w("medium") + ", hard " + w("hard") + "; people " + phone.toFixed(1) + " on a phone, " + keys.toFixed(1) + " at a keyboard";
  check(say + ". Easy is slower than an average phone", w("easy") < phone * 0.75);
  // (v2.511.0) The owner: "Adjust medium to be 50/50 winning against average players", so it stands between the two; it was an average phone
  check(say + ". Medium is between an average phone and an average keyboard, near the middle", Math.abs(w("medium") / Math.sqrt(phone * keys) - 1) < 0.04);
  // (v2.462.0) Hard isn't tied to an average any more but to the owner's own round, below: about twice an average keyboard
  check(say + ". Hard is about twice as quick as an average keyboard", w("hard") > keys * 1.9 && w("hard") < keys * 2.15);
}
check("Korean keeps the same share of its typists", ["easy", "medium", "hard"].every(d => Math.abs(B.D[d].ko / B.D[d].wpm - 0.933) < 0.025));
// the clocks: the target time, and what is left once somebody has finished
for (const [n, ver] of [[30, "niv2011"], [66, "niv2011"], [600, "niv2011"], [2004, "niv2011"], [40, "korean"], [1200, "korean"]]){
  for (const d of ["medium", "hard"]) check(d + " finishes " + n + " words inside the target time (" + ver + ")", B.dur(n, d, ver) <= S.targetTimeMs(n));
  const first = B.dur(n, "hard", ver), left = first + S.graceMsFor(first, n);
  check("easy has typed at least three quarters of " + n + " words when the clock runs out after the quickest (" + ver + ")", left / B.dur(n, "easy", ver) >= 0.75);
}
check("a bot types at its room's translation's pace", /sim\.ver = \(room\.passage && room\.passage\.ver\)/.test(fv) && /botDurationMs\(tokens\.length, diff, sim\.ver, botLuck\(/.test(fv) && /sim\.totalWords \* elapsed \/ sim\.typesMs/.test(fv));
// (v2.462.0) the owner, 26 Dec 2026: "match the hard bot to my timing": Rev 1:1-3, 81 words, 57 seconds, no mistake
{ const n = [].concat(...words("niv2011", P(1, 1, 1, 3))).length, t = Array.from({ length: 4000 }, (_, i) => B.dur(n, "hard", "niv2011", B.luck("bot" + i % 7 + "|" + (1 + i % 5) + "|" + (1798268000000 + i * 61234))) / 1000), before = t.filter(x => x < 57).length / t.length;
  check("Hard needs about the owner's 57 seconds for Rev 1:1-3 (" + n + " words: " + clock(B.dur(n, "hard", "niv2011")) + ")", n === 81 && Math.abs(B.dur(n, "hard", "niv2011") / 1000 - 57) < 0.5);
  check("a little quicker or slower from round to round: " + Math.min(...t).toFixed(1) + " to " + Math.max(...t).toFixed(1) + " s, before 57 s in " + Math.round(100 * before) + " of 100", Math.min(...t) > 53 && Math.min(...t) < 55 && Math.max(...t) > 60 && Math.max(...t) < 61 && before > 0.4 && before < 0.55);
  check("Easy keeps its time", B.dur(n, "easy", "niv2011", 0) === B.dur(n, "easy", "niv2011", 1));
  for (const ver of vers) for (const k of [8, 81, 600]) check("a slow Medium still finishes " + k + " words inside the target time, and Easy < Medium < Hard at their nearest (" + ver + ")",
    B.dur(k, "medium", ver, 1) <= S.targetTimeMs(k) && B.dur(k, "medium", ver, 1) < B.dur(k, "easy", ver) && B.dur(k, "hard", ver, 1) < B.dur(k, "medium", ver, 0));
  check("one bot, one round, one time: a page that takes over gives it the same", B.luck("a|1|5") === B.luck("a|1|5") && B.luck("a|1|5") !== B.luck("a|2|5"));
  check("no room calls a quick Hard impossible (fair.js)", 60000 / B.D.hard.wpm * (1 - B.D.hard.scatter) > 200 * 1.5); }
console.log("check-v21700: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
