// check-v21180 — an achievement can't ship half finished (v2.118.0).
// The owner, 25 Dec 2026: "test to see if they are all achievable".
// What that test found: in a room only the one title shown was kept, so the
// best reciter earned the fewest and "Rooted and built up!" (stay for three
// rounds) went to nobody who stayed; and unlocks landing together replaced
// each other within hundredths of a second, so most were never seen.
// check-v2580 only looked for the award in the code. This one PLAYS it:
//  1. EARN below holds one played case per achievement, by its how-to line,
//     run through the page's own award code. A listed achievement with no
//     case fails, and so does one whose case doesn't earn it.
//  2. each has English and Korean words, a badge file from the builder, and a
//     group on the profile;
//  3. unlocks share one queue (ach-toast.js), and guests are told once.
// Adding one? Registry + words in app-common.js, art in tools/build-badges.js,
// the award in its page, and a case here.
// node tests/check-v21180.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const app = read("app-common.js"), fv = read("fast-victorious.html"), org = read("origin.html"), rev = read("review-page.js"), imp = read("impostor.html"), st = read("stamp.html");
function block(src, head, open, close){
  const i = src.indexOf(head); if (i < 0) return "";
  let d = 0; for (let k = src.indexOf(open, i); k < src.length; k++){ if (src[k] === open) d++; else if (src[k] === close && --d === 0) return src.slice(i, k + 1); }
  return "";
}
const fn = (src, name) => block(src, "function " + name + "(", "{", "}");
const list = (src, decl) => { const b = block(src, decl, "[", "]"); return b ? vm.runInNewContext("(" + b.slice(b.indexOf("[")) + ")") : []; };
const DEFS = list(app, "const ACHIEVEMENT_DEFS"), PROGRAMS = list(app, "const ACH_PROGRAMS"), MIRROR = list(org, "var TP_ACHIEVEMENTS");
check("registry and groups read", DEFS.length >= 24 && PROGRAMS.length >= 3);

// ── 1a. Fast & Victorious: play rounds through the page's own award code ──
const pure = fv.slice(fv.indexOf("//__SESSION_PURE_START__"), fv.indexOf("//__SESSION_PURE_END__"));
const G = vm.createContext({ console });
vm.runInContext(pure, G);
// rounds: [[pct, run, words, ms] per player]; null = no sheet handed in.
function room(rounds, ver){
  let s = null;
  rounds.forEach((r, i) => {
    const e = r.map((x, k) => x && { playerId: "p" + k, pct: x[0], correct: Math.round(x[0] * x[2] / 100), wrong: 0, total: x[2], bestRun: x[1], durationMs: x[3] || 60000 + k * 1000 }).filter(Boolean)
      .sort((a, b) => b.pct - a.pct || a.durationMs - b.durationMs);
    G.args = [s, e, { round: i + 1, playersPresent: r.map((x, k) => "p" + k), translation: ver || "niv2011", wordCount: 73 }];
    s = vm.runInContext("sessionAwardRound(args[0], args[1], args[2]).session", G);
  });
  return s.players;
}
// Everything a player banked over the whole session, round by round.
function banked(rounds, who, ver){
  const got = {};
  rounds.forEach((r, i) => { const p = room(rounds.slice(0, i + 1), ver)["p" + who]; if (p && p.titleKey) p.fits.split(",").forEach(k => got["showdown_" + k] = 1); });
  return got;
}
const A = [100, 73, 73], C = [75, 3, 73], L = [60, 2, 73];   // perfect, fair and low rounds
const EARN = {
  showdown_perfect: () => banked([[A, C]], 0),
  showdown_noAddSubtract: () => banked([[[96, 24, 73], C]], 0),
  showdown_haste: () => banked([[[92, 11, 73, 50000], [98, 30, 73, 70000]]], 0),
  showdown_tongue: () => banked([[A, [85, 25, 73]]], 1),
  showdown_star: () => banked([[[88, 7, 73], [5, 1, 73]]], 0),
  showdown_growing: () => banked([[A, L], [A, C]], 1),
  showdown_fruit: () => banked([[A, [84, 5, 73]], [A, [82, 5, 73]]], 1),
  showdown_race: () => banked([[A, [70, 3, 100]]], 1),
  showdown_diligent: () => banked([[A, C], [A, C], [A, C]], 1),
  showdown_rooted: () => banked([[A, C], [A, C], [A, C]], 1),
  showdown_sowed: () => banked([[A, L]], 1),
  showdown_seed: () => banked([[A, C]], 1),
  showdown_pressed: () => banked([[A, L]], 1)
};
// v2.377.0: all seven race tracks, saved with the stats of each game, on any device and day
const TRACKS = JSON.parse(/var LIST = (\[[^\]]+\])/.exec(read("race-track.js"))[1]);
function raced(plays, alone){ // plays: [track, words right] one after another → what was asked for after each
  const got = [], RRG = { user: { uid: "u" }, stats: null, unlockAchievement: id => got.push(id) };
  const ctx = vm.createContext({ RRG, window: { RaceTrack: { LIST: TRACKS } }, RaceTrack: { LIST: TRACKS }, mpState: { roomCode: "R", playerId: "p1" }, sdSavedFor: () => "u", TITLE_RANK: {}, sdSoloTitleKeys: () => [] });
  const save = app.slice(app.indexOf("return ref.transaction(function(current){", app.indexOf("RRG.recordGame = ")) + 23), body = save.slice(0, save.indexOf("\n    })") + 6);
  return plays.map(([track, right]) => { ctx.passageInfo = { track, allHidden: true, verseKeys: ["1:1"] }; ctx.grade = { pct: 80, correct: right, total: 20 }; got.length = 0;
    RRG.stats = vm.runInContext("var verseKeys = ['1:1'], at = (this.n = (this.n || 0) + 1), entry = { total: 20, at }; var added = 0; function reviewJoins(){ return false; } function rrgGoalRelearn(){}; (" + body + ")(RRG.stats)", ctx);
    vm.runInContext(fn(fv, "sdAllTracks") + ";" + (alone ? fn(fv, "sdBankSoloAchievements") + ";sdBankSoloAchievements({}, {})" : fn(fv, "mpBankOwnTitle") + ";mpBankOwnTitle({ session: { players: { p1: { fits: 'pressed' } } } })"), ctx); return got.includes("showdown_tracks"); });
}
EARN.showdown_tracks = () => raced(TRACKS.map(t => [t, 9])).pop() && raced(TRACKS.map(t => [t, 9]), true).pop() ? { showdown_tracks: 1 } : {};
check("just short: six tracks, the same ones again, or a race without one right word", TRACKS.length === 7 && !raced([...TRACKS.slice(0, 6), TRACKS[0]].map(t => [t, 9])).some(Boolean) && !raced(TRACKS.map((t, i) => [t, i === 3 ? 0 : 9])).some(Boolean) && raced([...TRACKS.map((t, i) => [t, i === 3 ? 0 : 9]), [TRACKS[3], 1]]).join() === "false,false,false,false,false,false,false,true");
check("the page says which track a game was on", /track: window\.RaceTrack \? RaceTrack\.now\(\)\.id : ""/.test(fv));
check("a perfect reciter keeps every line met, not only the title shown", (g => ["perfect", "noAddSubtract", "haste", "tongue", "star", "seed", "pressed"].every(k => g["showdown_" + k]))(banked([[A, C]], 0)));
// v2.190.0 (the owner, 25 Dec 2026): seven were too easy. EARN plays each at
// its new bar; the lines named "just short" play it one step below.
check("just short: a room only one player finished gives none of the three that compare, on a perfect round too", [[A], [[96, 24, 73]], [A, null], [[96, 24, 73, 20000], null], [A, [0, 0, 73]], [[96, 24, 73], [0, 0, 73], [0, 0, 73]]].every(r => (g => g.showdown_pressed && !g.showdown_noAddSubtract && !g.showdown_haste && !g.showdown_star)(banked([r], 0))));
check("and the title on the podium goes by the same rule", room([[[96, 24, 73]]]).p0.titleKey === "seed" && room([[[96, 24, 73], L]]).p0.titleKey === "noAddSubtract");
check("two finishers are enough whoever they are, and at the bar itself", (g => g.showdown_noAddSubtract && g.showdown_haste && g.showdown_star)(banked([[[95, 24, 73], L]], 0)) && !!banked([[[90, 9, 73, 50000], [98, 30, 73, 70000]]], 0).showdown_haste);
check("just short: 94% or 89% with company", !banked([[[94, 24, 73], L]], 0).showdown_noAddSubtract && !banked([[[89, 9, 73, 50000], [98, 30, 73, 70000]]], 0).showdown_haste);
check("just short: 69% of a long passage, or 100% of 99 words, is no finished race", !banked([[A, [69, 3, 100]]], 1).showdown_race && !banked([[A, [100, 99, 99]]], 1).showdown_race && !banked([[A, [7, 3, 230]]], 1).showdown_race);
{
  vm.runInContext(fn(fv, "sdSoloTitleKeys"), G);
  const solo = (pct, total) => { G.g = { pct, total, marks: [] }; return vm.runInContext("sdSoloTitleKeys(g, {}, true)", G).includes("race"); };
  check("alone it is the same race: 70% of 100 words, not 69%, not 99 words", solo(70, 100) && !solo(69, 100) && !solo(100, 99));
}
check("the title shown is still one, the highest", room([[A, C]]).p0.titleKey === "perfect");
check("nothing extra: a low first round is no win, no fruit, no haste", (g => !["perfect", "noAddSubtract", "haste", "tongue", "star", "fruit", "race", "diligent", "rooted"].some(k => g["showdown_" + k]))(banked([[A, L]], 1)));
check("Korean: 15 words in a row", !!banked([[A, [80, 15, 73]]], 1, "korean").showdown_tongue && !banked([[A, [80, 15, 73]]], 1).showdown_tongue);
{
  const asked = [], ctx = { RRG: { user: { uid: "u" }, unlockAchievement: id => asked.push(id) }, mpState: { roomCode: "R", playerId: "p1" }, sdSavedFor: () => "u" };
  vm.runInNewContext("var window = {};" + fn(fv, "sdAllTracks") + fn(fv, "mpBankOwnTitle") + ";mpBankOwnTitle({ session: { players: { p1: { titleKey: 'race', fits: 'race,pressed' } } } }); mpBankOwnTitle({ session: { players: { p1: { titleKey: 'star' } } } });", ctx);
  check("the page banks each line met; a round scored by an older page still banks its title", asked.join() === "showdown_race,showdown_pressed,showdown_star");
}

// ── 1b. Origin: its own judgement of words and chapters ──
const halves = o => Object.assign({}, o, ...Object.keys(o).map(k => ({ ["half-" + k]: o[k] })));
const full = n => ({ niv2011: { [n]: true }, "half-niv2011": { [n]: true }, "full-niv2011": { [n]: true } });
function origin(total, chapters, recited, blackout){
  const got = {}, T = { niv2011: [1], niv1984: [1], korean: [1] };
  const ctx = { tpRecited: recited || {}, uid: "u", wrOwner: "u", wrServerRead: true, total, TRANSLATIONS: T, TP_ACHIEVEMENTS: MIRROR, tpProgress: { chapters: chapters || {}, blackout: blackout || {} }, tpUnlock: id => { got[id] = 1; } };
  vm.runInNewContext(fn(org, "tpCheckWordAchievements") + fn(org, "hiddenInHeart") + fn(org, "tpEvaluateChapterAchievements") + ";tpCheckWordAchievements();tpEvaluateChapterAchievements();", ctx);
  return got;
}
const ch = (...n) => n.reduce((o, x) => (o[x] = true, o), {}), all22 = ch(...Array.from({ length: 22 }, (_, i) => i + 1));
Object.assign(EARN, {
  origin_first_light: () => origin(1),
  origin_words_100: () => origin(100), origin_words_500: () => origin(500), origin_words_1000: () => origin(1000), origin_words_5000: () => origin(5000),
  origin_first_chapter: () => origin(0, { korean: ch(15) }),
  origin_letters: () => origin(0, { niv2011: ch(2, 3) }),
  origin_blackout: () => origin(0, full(15), { "15:3": true }),
  origin_all_chapters: () => origin(0, halves({ niv2011: all22 })),
  origin_second_translation: () => origin(0, { niv2011: ch(15), korean: ch(15) })
});
check("just short: every word hidden but nothing recited, a verse of another chapter, or a chapter not all hidden", !origin(0, full(15)).origin_blackout && !origin(0, full(15), { "1:15": true, "5:1": true }).origin_blackout && !origin(0, halves({ niv2011: ch(15) }), { "15:3": true }).origin_blackout);
check("what older versions noted as all hidden isn't believed (they noted every chapter)", !origin(0, { niv2011: all22 }, { "15:3": true }, { niv2011: all22 }).origin_blackout && !origin(0, { niv2011: all22 }, {}, { niv2011: all22 }).origin_all_chapters);
check("just short: 22 chapters with one of them under half hidden, or the halves in two translations", !origin(0, { niv2011: all22 }).origin_all_chapters && !origin(0, { niv2011: all22, "half-niv2011": ch(...Object.keys(all22).slice(1)) }).origin_all_chapters && !origin(0, { niv2011: all22, korean: ch(1), "half-niv2011": ch(...Object.keys(all22).slice(1)), "half-korean": ch(1) }).origin_all_chapters);
check("a half-hidden chapter is no second translation and no Firstfruits of its own", !origin(0, halves({ niv2011: ch(15) })).origin_second_translation && Object.keys(origin(0, { "half-niv2011": ch(15) })).length === 0);
{
  // The page's own reading of the chapters on screen, with the real Bible files
  // in the shape the page holds them: a made-up shape hid the word count of 0.
  const W = vm.createContext({ window: {} }), T = {}; ["korean", "niv2011"].forEach(v => { vm.runInContext(read("translations-" + v + ".js"), W); T[v] = Array.from(W.window.__TRANS_PARTS[v]); });
  const C = vm.createContext({ TRANSLATIONS: T, parseInt, isNaN }); vm.runInContext(["tokenize", "tpChapterComplete", "tpChapterWordTotal", "tpDeriveChapterFacts"].map(n => fn(org, n)).join("\n"), C);
  const facts = (tk, ci, share, open) => { const n = vm.runInContext("tpChapterWordTotal('" + tk + "'," + ci + ")", C), set = new Set(Array.from({ length: share(n) }, (_, i) => "k" + i)); C.allStates = { [tk]: { [ci]: { hiddenSet: set, revealedSet: new Set(open === false ? [...set].slice(1) : set) } } }; return JSON.parse(JSON.stringify(vm.runInContext("tpDeriveChapterFacts()", C))).chapters; };
  ["korean", "niv2011"].forEach(tk => {
    check(tk + ": every chapter's words are counted", T[tk].length === 22 && T[tk].every((c, i) => vm.runInContext("tpChapterWordTotal('" + tk + "'," + i + ")", C) > 80));
    const h = "half-" + tk, f = "full-" + tk;
    check(tk + ": half hidden is kept as half, one word fewer isn't, one short of all isn't all", [0, 14, 21].every(ci => (a => a[tk] && a[h] && !a[f])(facts(tk, ci, n => Math.ceil(n / 2))) && (a => a[tk] && !a[h] && !a[f])(facts(tk, ci, n => Math.ceil(n / 2) - 1)) && (a => a[h] && !a[f])(facts(tk, ci, n => n - 1)) && (a => a[h] && a[f])(facts(tk, ci, n => n))));
    check(tk + ": the page's own 50% is always at least half", T[tk].every((c, i) => { const n = vm.runInContext("tpChapterWordTotal('" + tk + "'," + i + ")", C); return Math.round(n * 50 / 100) * 2 >= n; }));
    check(tk + ": an unfinished chapter is kept as nothing", Object.keys(facts(tk, 14, n => n, false)).length === 0);
  });
  // An older copy of the page (Live) saves back only what it knows; these must be in there.
  const old = { chapters: {}, blackout: {} }, v = { chapters: Object.assign(halves({ niv2011: ch(1, 2) }), full(2)), blackout: {} };
  vm.runInNewContext(fn(org, "tpMergeFacts") + ";tpMergeFacts(old, v)", { old, v });
  check("they live under chapters, where every version of the page keeps them", JSON.stringify(old) === JSON.stringify(v));
}
{
  // Reciting last, in Fast & Victorious: the hub judges it with the same code.
  const flat = s => s.replace(/\s+/g, " ");
  check("the hub and Origin judge Hidden in my heart! alike", fn(app, "hiddenInHeart").length > 100 && flat(fn(app, "hiddenInHeart")) === flat(fn(org, "hiddenInHeart")));
  const after = (chs, keys, has) => { const got = [], RRG = { user: { uid: "u" }, achievements: has || {}, unlockAchievement: id => got.push(id), _db: { ref: p => ({ once: () => ({ then(f){ f({ val: () => p === "users/u/originProgress/chapters" ? chs : null }); return { catch(){} }; } }) }) } };
    vm.runInNewContext(fn(app, "hiddenInHeart") + fn(app, "heartAfterRecital") + ";heartAfterRecital('u', keys)", { RRG, keys }); return got.join(); };
  const list = { "full-korean": [null, true, null, true] };   // how the database hands back 1 and 3
  check("a verse of the hidden chapter earns it there, one of another chapter doesn't", after(full(15), ["15:3"]) === "origin_blackout" && after(full(15), ["1:5"]) === "" && after(null, ["15:3"]) === "" && after(list, ["2:1"]) === "" && after(list, ["3:1"]) === "origin_blackout" && after(full(15), ["15:3"], { origin_blackout: 1 }) === "");
  check("only a round with every word right and hidden asks", /if \(grade\.pct >= 100 && verseKeys\.length && passageInfo\.allHidden !== false\) heartAfterRecital\(uid, verseKeys\)/.test(app));
}
check("Origin gives nothing early", Object.keys(origin(0)).length === 0 && !origin(99).origin_words_100 && !origin(0, { niv2011: ch(2), korean: ch(3) }).origin_letters);

// ── 1c. Study plans: the mock test's own ending ──
const GOALS = { window: undefined }; vm.runInNewContext(read("goals.js").replace("if (typeof window === \"undefined\"", "out.G = TPGoals; if (typeof window === \"undefined\""), Object.assign(GOALS, { out: GOALS }));
// plan: chapter from, verse from, chapter to, verse to; chapters 14 to 16 have 20, 8 and 21 verses
const plan = (c1, v1, c2, v2) => ({ c1, v1, c2, v2, tests: "", vc: [20, 8, 21].slice(c1 - 14, c2 - 13).join(",") });
function mock(passed, oneChapter, p){
  const got = {}, el = { classList: { remove(){} } };
  const ctx = { pg: { ts: { pass: passed, keys: [1, 2, 3], ch: oneChapter ? 2 : 0, missed: [] }, goal: p || plan(15, 1, 15, 8) }, R: { day: () => 1 }, Date,
    G: { hasWholeChapter: GOALS.G.hasWholeChapter, addTest(){}, patch: () => ({ then(ok){ ok(); } }) }, T: k => k, top: s => s, esc: s => s, chips: () => "", chip: () => "", openSheet(){}, closeSheet(){}, $: () => el, window: {},
    RRG: { user: { uid: "u" }, unlockAchievement: id => { got[id] = 1; } } };
  vm.runInNewContext(fn(rev, "testDone") + ";testDone();", ctx);
  return got;
}
EARN.goal_kept = () => mock(3);
// True Grit! (review.js, rvGrit): the last verse of three neighbouring chapters passes on its second day, through the page's own save
EARN.rv_grit = () => { const s = read("review.js"), got = {}, W = require("../where-places.js"), r = {}, D = 20000, cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b));
  [4, 5, 6].forEach(c => { for (let v = 1; v <= W.VERSES[c - 1]; v++) r[c + ":" + v] = { b: 2, d: D, t: 1, h: (D - 3) + "pa" + (c === 6 && v === 17 ? "" : "," + (D - 1) + "pa") }; });
  const ctx = { Date, JSON, Math, window: {}, console, RRG: { user: null, unlockAchievement: id => { got[id] = 1; } } }; vm.createContext(ctx);
  vm.runInContext(cut("//__RV_ENGINE_START__", "//__RV_ENGINE_END__") + "var rv = {};" + cut("function rvAnswered(", "// v2.616.0: Check on an empty box"), ctx); ctx.r = r;
  vm.runInContext("rv.store = { v: 1, r: r }; function rvGuestLoad(){ return rv.store; } function rvGuestSave(){} rvDay = function(){ return " + D + "; };", ctx);
  vm.runInContext('rvSave("6:16", true, "niv2011");', ctx); if (got.rv_grit) return {}; vm.runInContext('rvSave("6:17", "near", "niv2011");', ctx); if (got.rv_grit) return {};
  vm.runInContext('rv.store.r["6:17"].d = ' + D + '; rv.store.r["6:17"].t = 1; rvSave("6:17", true, "niv2011");', ctx); return got; };
// What's that verse again? (where-places.js): the second day of a verse from every chapter, of a whole chapter, and ten hard ones
{ const W = require("../where-places.js"), got = l => l.reduce((o, id) => { o[id] = 1; return o; }, {}), two = l => l.reduce((s, k) => { s[k] = W.apply(W.apply(undefined, true, 20000), true, 20001); return s; }, {});
  EARN.wh_land = () => got(W.earns(two(W.VERSES.map((_, i) => (i + 1) + ":1"))));
  EARN.wh_city = () => got(W.earns(two(Array.from({ length: W.VERSES[14] }, (_, i) => "15:" + (i + 1)))));
  EARN.wh_place = () => got(W.earns({ hard: Array.from({ length: 10 }, (_, i) => "5:" + (i + 1)).reduce((s, k) => W.hard(s, k, true), "") }));
  const noted = l => { const s = {}; l.forEach(w => W.note1(s, w)); return got(W.earns(s)); };
  EARN.wh_all = () => noted(["all"]);
  EARN.wh_fast = () => Object.keys(noted(Array.from({ length: 40 }, (_, i) => "f 5:" + (i % 14 + 1)))).includes("wh_fast") ? {} : noted(Array.from({ length: 20 }, (_, i) => "f " + (i < 14 ? "5:" + (i + 1) : "6:" + (i - 13))));
  EARN.wh_up = () => Object.keys(noted(Array.from({ length: 9 }, () => "up 20000 1-1-3-22"))).includes("wh_up") ? {} : noted(Array.from({ length: 5 }, (_, i) => "up " + (20000 + i) + " 1-1-3-22")); }
// Put on the new self! (ghost.js): the fifth win worth counting, at the end of a real round of the page's own; the whole of it: check-v2-ghost.js
EARN.best_self = () => { const got = {}, store = {}, w = { Math, JSON, Object, Array, Date, Infinity, String, console, setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, localStorage: { getItem: k => store[k] === undefined ? null : store[k], setItem(k, v){ store[k] = String(v); }, removeItem(k){ delete store[k]; } }, sessionStorage: { getItem: () => null, setItem(){}, removeItem(){} }, document: { getElementById: () => null, querySelectorAll: () => [], addEventListener(){} } }; w.window = w; w.now = 0; w.rk = ""; w.verse = ""; w.rrgRaceKey = () => w.rk;
  w.RRG = { user: null, _authResolved: true, achievements: {}, t: k => k, unlockAchievement: id => { got[id] = 1; } }; vm.createContext(w); vm.runInContext(read("ghost.js"), w); w.TPGhost.setup({ game: "fv", slow: 200, paint(){}, round: () => ({ rk: w.rk, key: "k" + w.verse, verse: w.verse, total: 24, start: 1, clock: () => 1 + w.now }) });
  const run = (v, ms) => { w.verse = "1-" + v; w.rk = v + "|" + ms; w.now = 0; for (let k = 1; k <= 24; k++){ w.now += ms; w.TPGhost.step(k); } w.TPGhost.over({ right: 24, ok: true, home: true, n: 24 }); };
  for (let v = 1; v <= 4; v++){ run(v, 600); run(v, 500); } if (got.best_self) return {}; run(5, 600); run(5, 500); return got; };
// Every good gift! (stickers.js, noted and earn): ten characters, each from whoever gives it, noted once; not nine, not verses, not ten of one kind, and what is binned at once counts
EARN.stk_all = () => { const src = read("stickers.js"), got = {}, W = { console, TPStickersOn: true }; vm.runInNewContext(src.slice(0, src.indexOf("var SAY = {")) + "})(this);", vm.createContext(W)); const C = W.TPStickersCore, stats = { stuck: {} };
  const bank = s => { const up = C.noted(s); Object.keys(up).forEach(k => { const p = k.split("/"); if (p[0] === "stats") stats.stuck[p[2]] = up[k]; else delete s[p[1]].c; }); return Object.keys(up).length; }, E = fn(src, "earn"), go = () => vm.runInNewContext(E + "; earn()", { RRG: { user: { uid: "u" }, _statsOf: "u", stats, achievements: {}, unlockAchievement: id => { got[id] = 1; } }, met: C.met, WHO: C.WHO });
  const s = {}; C.WHO.slice(0, 9).forEach((w, i) => { s["a" + i] = { f: "f" + i % 2, t: i, k: w + "-" + C.MOODS[i % 6], s: i % 2 ? "up" : "no", c: 1 }; }); s.v = { f: "f", t: 1, k: "v-21-4", s: "up", c: 1 }; for (let i = 0; i < 5; i++) s["b" + i] = { f: "f", t: i, k: C.WHO[0] + "-hello", s: "up", c: 1 };
  bank(s); go(); s.old = { f: "f", t: 9, k: C.WHO[9] + "-play", s: "up" }; bank(s); go(); if (got.stk_all || bank(s) || !/rec\.c = 1/.test(src) || !/note\(\); earn\(\);/.test(src)) return {}; s.old.c = 1; bank(s); go(); return got; };
// Two or three gathered! (visit-live.js, met): two in one garage for six seconds on end; not alone, not beside somebody whose line is gone, not while mine is, not five seconds
// The net held! (fishing.js, netted): the 153rd fish whose verse was right, right after it was kept; not the 152nd, and only once
EARN.fi_net = () => { const src = read("fishing.js"), f = fn(src, "netted"), got = {}; let n = 152, times = 0; const W = { RRG: { user: { uid: "a" }, achievements: {}, unlockAchievement: id => { got[id] = 1; times++; W.RRG.achievements[id] = 1; } }, world: () => ({ all: n }) }; vm.createContext(W); const go = () => vm.runInContext(f + "; netted();", W);
  go(); if (got.fi_net || !/o\.kept\(mine, r\); netted\(\);/.test(src) || !/all: num\(\(h\.fish \|\| \{\}\)\.n\)/.test(read("shells.js"))) return {}; n = 153; go(); go(); return times === 1 ? got : {}; };
// Finish the race! (circuit-race.js, ran): home in a race with somebody else in it, and its verse sealed; not alone, not before the finish, not without the seal, and only once
EARN.rc_race = () => { const src = read("circuit-race.js"), f = fn(src, "ran"), got = {}; let times = 0; const W = { RRG: { user: { uid: "a" }, achievements: {}, unlockAchievement: id => { got[id] = 1; times++; W.RRG.achievements[id] = 1; } } }; vm.createContext(W); const go = R => { W.R = R; vm.runInContext(f + "; ran();", W); }, r = (home, sealed, all, solo) => ({ me: { home, sealed }, all: Array(all).fill(0), solo });
  [null, r(0, true, 8), r(9, false, 8), r(9, true, 1), r(9, true, 8, {})].forEach(go); if (got.rc_race || !/R\.me\.sealed = true; say\("s"\); ran\(\);/.test(src)) return {}; go(r(9, true, 2)); go(r(9, true, 2)); return times === 1 ? got : {}; };
EARN.vl_met = () => { const src = read("visit-live.js"), f = fn(src, "met"), sec = +(/\bMEET = (\d+)/.exec(src) || [])[1], got = {}, W = { RRG: { unlockAchievement: id => { got[id] = 1; } }, clearInterval(){}, MEET: sec, Object };
  const T = { me: "me", open: true, seats: { me: {} }, G: { place: id => T.seats[id] && !T.seats[id].far ? { x: 0, z: 0 } : null } }, go = n => { W.T = T; for (let i = 0; i < n; i++) vm.runInNewContext("met(T)", W); };
  vm.runInNewContext(f, vm.createContext(W)); go(20); T.seats.a = { gone: 5 }; go(20); T.seats.a = { far: true }; go(20); T.seats.a = {}; T.down = true; go(20); T.down = false; T.open = false; go(20); T.open = true; go(sec - 1); T.seats.a = { gone: 1 }; go(1); T.seats.a = {}; go(sec - 1);
  if (got.vl_met || !(sec >= 3 && sec <= 10) || !/setInterval\(function\(\)\{ met\(T\); \}, 1000\)/.test(src)) return {}; go(1); return got; };
EARN.all_one = () => { const got = {}, me = {}, RRG = { unlockAchievement: id => { got[id] = 1; } }, seats = Array.from({ length: 9 }, () => ({})).concat(me);   // the whole of it: check-v21660.js
  vm.runInNewContext(app.slice(app.indexOf("RRG.allTogether = "), app.indexOf("\n};", app.indexOf("RRG.allTogether = ")) + 3) + "RRG.allTogether(seats, me, 0);", { RRG, seats, me, window: {}, Math }); return got; };
check("just short: a plan of one verse, of a chapter without its last or first verse, or of two part chapters", [plan(15, 3, 15, 3), plan(15, 1, 15, 7), plan(15, 2, 15, 8), plan(14, 2, 15, 7)].every(p => !mock(3, false, p).goal_kept));
check("a whole chapter inside a longer plan is enough", [plan(14, 20, 15, 8), plan(14, 5, 16, 2), plan(14, 1, 16, 21)].every(p => !!mock(3, false, p).goal_kept));
check("the study plan's screens say so, and a plan without a whole chapter isn't promised it", /tsPartPlan:.*at least one whole chapter.*한 장 전체 이상/.test(rev) && /T\(whole \? "tsWholeNote" : "tsPartPlan"\)/.test(rev) && /T\(G\.hasWholeChapter\(pg\.goal\) \? "dayMockCh" : "dayMockChP"\)/.test(rev) && /whole \? "tsChNote" : "tsChNoteP"/.test(rev));
check("a mock test with a miss, or of one chapter only, doesn't earn it", !mock(2).goal_kept && !mock(3, true).goal_kept);

// ── 1d. Impostor: rounds judged by the page's own code (v2.132.0) ──
const IMP = vm.createContext({ window: {} }); vm.runInContext(read("impostor-bank.js"), IMP); const TOPICS = Array.from(vm.runInContext("window.IMPOSTOR_BANK.categories.map(function(c){ return c.id; })", IMP)); vm.runInContext((imp.match(/^const IMP_ROUNDS_GOAL.*$/m) || [""])[0] + ["impWinners", "impTallyVotes", "impTookPart", "impRoundFacts", "impRoundEarns", "impStoreMerge", "impStoreEarns", "impTopicIds", "impTopicNow", "impTopicOf"].map(n => fn(imp, n)).join("\n"), IMP);
const SEATS = ["me", "a", "b", "c"], people = { me: {}, a: {}, b: {}, c: { isBot: true } };
// o: who the impostor was, who voted for whom, who gave no clue, how it ended
function impRoom(o){
  const clues = {}; SEATS.forEach(p => { if (!(o.silent || []).includes(p)) clues[p] = { text: "x" }; });
  return { players: o.players || people, imp: { categoryId: o.topic || "people", clues, votes: o.votes || {}, result: o.voided ? { voided: "left", impostorId: o.who, word: "Lamb" } : { impostorId: o.who, accusedId: o.caught ? o.who : null, word: "Lamb", caught: !!o.caught, stealSuccess: !!o.stole } } };
}
function impPlay(rounds){   // [round, day] pairs, one person's whole history
  const got = {}; let store = null;
  rounds.forEach(([o, day], i) => {
    IMP.a = [impRoom(o), store, "R:" + i, day || 1];
    const r = vm.runInContext("(function(){ var f = impRoundFacts(a[0], 'me', ['me','a','b','c']); return { ids: impRoundEarns(f), s: impStoreMerge(a[1], f, a[2], a[3]) }; })()", IMP);
    if (r.s) store = r.s;
    IMP.s = store; r.ids.concat(vm.runInContext("impStoreEarns(s, impTopicIds(window.IMPOSTOR_BANK))", IMP)).forEach(id => { got[id] = 1; });
  });
  return got;
}
const wolf = { who: "me", votes: { me: "a", a: "b", b: "a", c: "b" } }, caughtWolf = { who: "me", caught: true, votes: { me: "a", a: "me", b: "me", c: "me" } };
const good = { who: "a", caught: true, votes: { me: "a", a: "b", b: "a", c: "a" } }, poor = { who: "a", votes: { me: "b", a: "me", b: "me", c: "me" } };
Object.assign(EARN, {
  imp_first: () => impPlay([[poor]]), imp_vote: () => impPlay([[good]]), imp_catch: () => impPlay([[good]]), imp_blameless: () => impPlay([[good]]),
  imp_escape: () => impPlay([[wolf]]), imp_caught: () => impPlay([[caughtWolf]]), imp_steal: () => impPlay([[Object.assign({}, caughtWolf, { stole: true })]]),
  imp_both: () => impPlay([[wolf], [good]]), imp_days: () => impPlay([[poor, 1], [poor, 5], [poor, 9]]), imp_rounds: () => impPlay(Array.from({ length: 20 }, () => [poor])),
  imp_topics: () => impPlay(TOPICS.map(topic => [Object.assign({ topic }, poor)]))
});
const only = (g, ...ids) => Object.keys(g).sort().join() === ids.sort().join();
check("Impostor: a wrong vote with votes against me earns only the first round", only(impPlay([[poor]]), "imp_first"));
check("Impostor: the word stolen back leaves the others without the win, a right vote still counts", only(impPlay([[Object.assign({}, good, { stole: true })]]), "imp_first", "imp_vote", "imp_blameless"));
check("Impostor: caught without a clue is no achievement (no throwing a round for it)", !impPlay([[Object.assign({}, caughtWolf, { silent: ["me"] })]]).imp_caught);
check("Impostor: a round that ended early, or one I sat silent through, counts for nothing", only(impPlay([[{ who: "a", voided: true }]])) && only(impPlay([[Object.assign({}, good, { votes: { b: "a" }, silent: ["me"] })]])));
check("Impostor: two days, or three days with bots alone, are not enough", !impPlay([[poor, 1], [poor, 2], [poor, 2]]).imp_days && !impPlay([1, 2, 3].map(d => [Object.assign({ players: { me: {}, a: { isBot: true }, b: { isBot: true }, c: { isBot: true } } }, poor), d])).imp_days);
{ // the page hands the record a short copy of the round's facts: whatever the record reads must be in it (the topic was missing, found by playing)
  const reads = [...new Set((fn(imp, "impStoreMerge").match(/\bf\.(\w+)/g) || []).map(x => x.slice(2)))], given = (imp.match(/d = \{ f: \{([^}]*)\}/) || ["", ""])[1];
  check("Impostor: the record gets every fact it reads (" + reads.join(", ") + ")", reads.length >= 4 && reads.every(k => new RegExp("\\b" + k + ":").test(given))); }
check("Impostor: 19 rounds are not 20; two wins on one side are not both", !impPlay(Array.from({ length: 19 }, () => [poor])).imp_rounds && !impPlay([[good], [good]]).imp_both);
check("Impostor: every topic but one is not every topic, nor is All, a list of one's own, or the last topic in a round that ended early", TOPICS.length > 4 && ["all", "mylist", TOPICS[0]].every(x => !impPlay(TOPICS.slice(0, -1).concat(x).map(topic => [Object.assign({ topic }, poor)])).imp_topics)
  && !impPlay(TOPICS.slice(0, -1).map(topic => [Object.assign({ topic }, poor)]).concat([[{ topic: TOPICS[TOPICS.length - 1], who: "a", voided: true }]])).imp_topics);
{ // two impostors: found on day 1 by my vote, the other wins or not; I'm the second one; I went out on day 1 with a clue then
  const two = o => ({ players: {}, imp: { clues: {}, votes: o.v2 || {}, past: { 1: { clues: { me: { text: "x" }, a: { text: "y" } }, votes: o.v1 || {} } }, result: Object.assign({ impostorId: "a", impostorIds: ["a", "b"], word: "Lamb" }, o.r) } });
  const F = o => { IMP.t = two(o); return vm.runInContext("impRoundFacts(t, 'me', ['me','a','b','c'])", IMP); };
  const w = F({ v1: { me: "b", c: "me" }, r: { caught: false } }), x = F({ v2: { me: "a" }, r: { caught: true } }), y = F({ r: { impostorIds: ["a", "me"], caught: false } });
  check("Impostor: two impostors, a right vote on any day, votes against me on any day, and the second impostor's own win", w.right && w.against === 1 && !w.won && x.right && x.won && !x.against && y.isImp && y.won && y.clued);
}
{ // v2.135.0: of two impostors, each earns for what they did, not for what the other one did
  const E = (out, r) => { IMP.t = { players: {}, imp: { clues: {}, votes: {}, out: out, past: { 1: { clues: { me: { text: "x" }, b: { text: "y" } }, votes: {} } }, result: Object.assign({ impostorId: "b", impostorIds: ["b", "me"], word: "Lamb" }, r) } }; return vm.runInContext("impRoundEarns(impRoundFacts(t, 'me', ['me','a','b','c']))", IMP); };
  const mine = { me: { day: 1, role: "impostor" } }, gone = { me: { day: 1, role: "impostor", left: true } };
  const away = E(mine, { caught: false, accusedId: null }), other = E(mine, { caught: true, stealSuccess: true, accusedId: "b" }), own = E({ b: mine.me }, { caught: true, stealSuccess: true, accusedId: "me" }), free = E({ b: mine.me }, { caught: false, accusedId: null }), left = E(gone, { caught: true, accusedId: "b" });
  check("Impostor: voted out first, the other one gets away: caught and a win for both", away.includes("imp_caught") && away.includes("imp_escape"));
  check("Impostor: only the one who names the word earns Searched it out!", !other.includes("imp_steal") && other.includes("imp_caught") && own.includes("imp_steal") && own.includes("imp_caught"));
  check("Impostor: the one never found, or one who left, was not caught", !free.includes("imp_caught") && free.includes("imp_escape") && !left.includes("imp_caught"));
}
IMP.b = impRoom(good); check("Impostor: a refresh on the results never counts a round twice", vm.runInContext("(function(){ var f = impRoundFacts(b, 'me', ['me','a','b','c']), s = impStoreMerge(null, f, 'R:1', 1); return s.n === 1 && impStoreMerge(s, f, 'R:1', 1) === undefined; })()", IMP));
check("Impostor: judged after the film, from the room as it stood at the results", /if \(ImpCine\.playing\(\)\)/.test(fn(imp, "impBankRound")) && /if \(!inLobby\) impBankRound\(room\);/.test(imp));
// A second impostor, or a new way to end a round, changes who "the impostor"
// is and what a win is: this fails until impRoundFacts is told about it.
check("Impostor: with more than one impostor in the code, the achievements know it too", !/impostorIds|impostor2/.test(imp) || /impostorIds|impostor2/.test(fn(imp, "impRoundFacts")));
check("an unlock waits until the saved ones have arrived", /if \(!RRG\.achievements\)\{ if \(RRG\._achWait/.test(app) && /late\.forEach\(function\(id\)\{ RRG\.unlockAchievement\(id\); \}\)/.test(app));

// ── 1e. Stamp the Word: a round goes through the page's own log, facts and store (v2.145.0) ──
const SW = require(path.join(root, "stamp-words.js")), ST = vm.createContext({ stPlay: null, TPStampTitles: require(path.join(root, "stamp-titles.js")).TPStampTitles });
vm.runInContext((st.match(/^const ST_ACH = .*$/m) || [""])[0] + "\n" + ["stFacts", "stRoundVerses", "stRoundFacts", "stRoundEarns", "stMatchEarns"].map(n => fn(st, n)).join("\n"), ST);
// o: verses n (chapter c), tokens and blanks a verse, how each verse went (miss, hint, skip: verse numbers), where it stopped
function stRound(o){
  o = Object.assign({ n: 3, c: 1, tokens: 12, blanks: 6, miss: [], hint: [], skip: [], ver: "niv2011", set: {}, others: [] }, o);
  const done = o.stop === undefined ? o.n : o.stop, log = {}, idx = Array.from({ length: o.blanks }, (_, i) => i);
  let words = 0, run = 0, best = 0;
  for (let v = 0; v < done; v++){
    const at = { m: [] };
    if (o.skip.includes(v + 1)){ at.m = idx.slice(); at.s = 1; run = 0; }
    else { if (o.miss.includes(v + 1)){ at.m.push(2); run = 0; } words += o.blanks; run += o.blanks; best = Math.max(best, run); }
    if (at.m.length) log[v] = at;
  }
  const play = { back: 0, ver: o.ver, words: words + (o.part || 0), best, verseIdx: done, wordIdx: o.part || 0, log, masks: Array.from({ length: o.n }, () => idx), verses: Array.from({ length: o.n }, (_, i) => ({ c: o.c, v: i + 1, tokens: Array(o.tokens).fill({}) })) };
  ST.a = [play, Object.assign({ whole: false }, o.set), o.practice, o.others.map(w => ({ stWords: w })), o.last, o.teams];
  const got = vm.runInContext("(function(){ var v = stRoundVerses(a[0]); return { v: v, ids: stRoundEarns(stRoundFacts(a[0], a[1], v, a[2], a[3], a[4], a[5])) }; })()", ST);
  got.words = play.words; return got;
}
const stGot = o => stRound(o).ids.reduce((g, id) => (g[id] = 1, g), {});
// A whole history of rounds on given days, through the store in stamp-words.js.
function stLife(rounds){
  let s = null; const got = {};
  rounds.forEach(([o, day], i) => {
    const x = stRound(o), m = SW.merge(s, { key: "r" + i, now: Date.UTC(2026, 0, day || 1, 12), tr: "niv2011", words: x.words, run: 0, match: null, verses: x.v.map(v => ({ k: v.k, miss: v.m, clean: v.clean, full: v.full })) });
    if (m) s = m.store; x.ids.concat(SW.earns(s)).forEach(id => { got[id] = 1; });
  });
  return got;
}
const upTo = n => Array.from({ length: n }, (_, i) => i + 1), bare = { blanks: 12 }, passage = { whole: true };
Object.assign(EARN, {
  st_first: () => stGot({ stop: 0, part: 1 }), st_clean: () => stGot({}), st_run: () => stGot({ n: 12, miss: [1] }), st_whole: () => stGot({ n: 10, miss: [4], set: passage }), st_heart: () => stGot(bare),
  st_many: () => stGot({ n: 20, others: [100, 80] }), st_match: () => { ST.o = [{ playerId: "a" }]; return { [vm.runInContext("stMatchEarns(1, o)", ST)[0]]: 1 }; },
  st_sealed: () => stGot({ miss: [1, 2] }), st_strong: () => stGot({ n: 5, stop: 3, last: 13 }), st_stones: () => stGot({ n: 10, others: [40], teams: true }),   // v2.356.0
  st_back: () => stLife([[{ n: 25, miss: upTo(25) }], [{ n: 25 }]]),
  st_days: () => stLife([1, 2, 5, 9, 14, 20, 31].map(d => [{}, d])), st_book: () => stLife(Array.from({ length: 22 }, (_, i) => [{ c: i + 1 }]))
});
check("Stamp: a round with nothing stamped earns nothing; one word is a first round", !Object.keys(stGot({ stop: 0 })).length && Object.keys(stGot({ stop: 0, part: 1 })).join() === "st_first");
check("Stamp: a miss, a skip, an unfinished round, two verses or few blanks: not Bright and clean!", ![{ miss: [2] }, { skip: [2] }, { stop: 2 }, { n: 2 }, { blanks: 5 }].some(o => stGot(o).st_clean));
check("Stamp: 59 in a row are not 60, 60 are; 34 and 35 in Korean", !stGot({ n: 59, blanks: 1 }).st_run && !!stGot({ n: 10 }).st_run && !stGot({ n: 34, blanks: 1, ver: "korean" }).st_run && !!stGot({ n: 7, blanks: 5, ver: "korean" }).st_run && !stGot({ n: 11, miss: [6] }).st_run);
check("Stamp: nine verses, a skipped verse, timed rounds or a practice list are no whole passage", ![{ n: 9, set: passage }, { n: 10, skip: [3], set: passage }, { n: 10, stop: 9, set: passage }, { n: 10 }, { n: 10, set: passage, practice: true }].some(o => stGot(o).st_whole));
check("Stamp: from memory means every word hidden and no wrong tap in three whole verses; a slip in another verse is allowed", !!stGot(Object.assign({}, bare, { n: 4, miss: [1] })).st_heart && ![{ miss: [1] }, { stop: 2 }, { skip: [1] }, { blanks: 11 }].some(o => stGot(Object.assign({}, bare, o)).st_heart));
check("Stamp: 300 together needs three who stamped; a seat can't add more than the round has", !stGot({ n: 25, others: [150] }).st_many && !stGot({ n: 25, others: [150, 0] }).st_many && !stGot({ n: 20, others: [100, 79] }).st_many && !stGot({ n: 3, others: [999, 999] }).st_many && !!stGot({ n: 10, others: [60, 60], ver: "korean" }).st_many);
check("Stamp: two verses, a skip or the clock before the last verse seal nothing", ![{ n: 2 }, { skip: [2] }, { n: 4, stop: 3 }].some(o => stGot(o).st_sealed));
check("Stamp: 4 more words than before are not 5; 3 are enough in Korean; the first round has none before it", !stGot({ last: 14 }).st_strong && !!stGot({ last: 13 }).st_strong && !!stGot({ last: 15, ver: "korean" }).st_strong && !stGot({}).st_strong && !stGot({ last: 0 }).st_strong);
check("Stamp: 99 together, no teams, or nobody else who stamped are no Living stones!", !stGot({ n: 10, others: [39], teams: true }).st_stones && !stGot({ n: 10, others: [40] }).st_stones && !stGot({ n: 20, others: [0], teams: true }).st_stones && !!stGot({ n: 6, others: [24], teams: true, ver: "korean" }).st_stones);
check("Stamp: a room and a round alone both hand over the words of the round before", /m\.last\.key === mpState\.roomCode \+ "\|" \+ \(\(room\.round \|\| 1\) - 1\) \? m\.last\.words : 0/.test(fn(st, "stRoomRoundEnd")) && /stSolo\.badge\.before\.words\)/.test(fn(st, "stSoloEndRound")));
check("Stamp: alone, or without a word stamped, no Let us rejoice!", !vm.runInContext("stMatchEarns(5, []).length + stMatchEarns(0, [{}]).length", ST));
check("Stamp: 24 won back, or 25 missed again, are not 25", !stLife([[{ n: 24, miss: upTo(24) }], [{ n: 24 }]]).st_back && !stLife([[{ n: 25, miss: upTo(25) }], [{ n: 25, miss: upTo(25) }]]).st_back);
check("Stamp: six days, or seven rounds in one day, are not seven days; a skipped verse is no day", !stLife([1, 2, 3, 4, 5, 6].map(d => [{}, d])).st_days && !stLife([1, 1, 1, 1, 1, 1, 1].map(d => [{}, d])).st_days && !stLife([1, 2, 3, 4, 5, 6, 7].map(d => [{ n: 1, skip: [1] }, d])).st_days);
check("Stamp: 21 chapters are not 22, nor is a verse the clock cut off", !stLife(Array.from({ length: 21 }, (_, i) => [{ c: i + 1 }])).st_book && !stLife(Array.from({ length: 22 }, (_, i) => [{ c: i + 1, stop: i === 21 ? 0 : 3, part: 1 }])).st_book);
check("Stamp: a skip is written down as one, and the others are never bots or watchers", /\.s = 1;/.test(fn(st, "stSkipVerse")) && /!p\.isBot && !p\.heldOut && p\.playerId !== mpState\.playerId/.test(fn(st, "stOthers")));
{ // the last round of a timed match opens with the player's own missed words: extra, never whole verses (v2.138.0's win back)
  const t12 = Array(12).fill({}), six = [0, 1, 2, 3, 4, 5], play = o => Object.assign({ ver: "niv2011", back: 2, backWords: 2, verses: [1, 2, 1, 2, 3].map(v => ({ c: 1, v, tokens: t12 })), masks: [[4], [5], six, six, six], log: {}, best: 20, wordIdx: 0 }, o);
  const E = (p, others) => { ST.a = [p, {}, others || []]; return vm.runInContext("(function(){ var v = stRoundVerses(a[0]); return { full: v.filter(function(x){ return x.full; }).length, ids: stRoundEarns(stRoundFacts(a[0], a[1], v, false, a[2])) }; })()", ST); };
  const only2 = E(play({ verseIdx: 2, words: 2 })), all = E(play({ verseIdx: 5, words: 20 })), slip = E(play({ verseIdx: 5, words: 20, log: { 0: { m: [4] } } }));
  check("Stamp: words won back are no whole verse, and a clean last round is judged by the verses everybody has", only2.full === 0 && !only2.ids.includes("st_clean") && all.full === 3 && all.ids.includes("st_clean") && !slip.ids.includes("st_clean"));
  const s1 = SW.merge(null, { key: "a", now: 1e12, tr: "niv2011", words: 1, run: 0, verses: [{ k: "1:1", miss: six, clean: [] }] }).store, s2 = SW.merge(s1, { key: "b", now: 1e12, tr: "niv2011", words: 1, run: 0, verses: [{ k: "1:1", miss: [], clean: six, full: false }, { k: "1:1", miss: [], clean: [7], full: true }] }).store;
  check("Stamp: what the last round wins back counts towards More than at first!", s2.back === 6 && s2.dn === 1);
}
{ // the page's own hook: saved at once, the message held back until the lobby
  const run = (room, have) => { const log = []; vm.runInNewContext(fn(st, "stEndHold") + fn(st, "stUnlock") + "; stUnlock(['st_run', 'st_first'], room);", { room, log, stCineFinLeft: () => 0, Date, Math, window: { TPAch: 1 }, TPAch: { covered: ms => log.push(ms) }, mpServerNow: () => 1000, RRG: { achievements: have, recapMs: 10500, beatMs: () => 4000, unlockAchievement: id => log.push(id) } }); return log.join(); };
  check("Stamp: at a match's end the message waits for the podium to end, between rounds only for the score", run({ status: "finished", recapEndsAt: 8000, beatEndsAt: 53000, players: { a: 1, b: 1 } }, {}) === "7900,st_run,st_first" && run({ status: "scoreboard" }, {}) === "1500,st_run,st_first" && run(null, null) === "1500,st_run,st_first");
  check("Stamp: nothing new, nothing held", run(null, { st_run: 1, st_first: 1 }) === "" && run(null, { st_first: 1 }) === "1500,st_run");
}
["stRoomRoundEnd", "stRoomMatchEnd", "stSoloEndRound", "stSaveRound"].forEach(n => check("Stamp: " + n + " hands its achievements over", /stUnlock\(/.test(fn(st, n))));
{ // each name is the verse's own words, in all three versions the site has
  const T = vm.createContext({ window: {} }); ["korean", "niv1984", "niv2011"].forEach(v => vm.runInContext(read("translations-" + v + ".js"), T));
  const verse = (v, r) => { const [c, n] = r.split(":").map(Number); return T.window.__TRANS_PARTS[v].find(x => x.chapter === c).verses.find(x => x[0] === n)[1].toLowerCase().replace(/\s+/g, ""); };
  const from = { st_first: ["take the scroll", "책을 가지라"], st_match: ["Let us rejoice", "크게 기뻐하"], st_clean: ["bright and clean", "빛나고 깨끗"], st_run: ["Hold on", "굳게 잡"], st_back: ["more than", "처음 것보다 많도다"], st_many: ["like the roar of rushing waters", "많은 물소리"], st_whole: ["not grown weary", "게으르지 아니"], st_heart: ["sweet as honey", "꿀같이 달"], st_days: ["Day and night", "밤낮 쉬지 않고"], st_book: ["trustworthy and true", "신실하고 참"] };
  // (the three that are badges after a round as well keep that badge's words, held in check-v23040.js)
  DEFS.filter(d => d.program === "stamp" && !d.art.startsWith("str_")).forEach(d => { const ref = (app.match(new RegExp('id: "' + d.id + '".*// Revelation ([\\d:]+)')) || [])[1], w = from[d.id];
    check(d.id + ": its words stand in Revelation " + ref + ", English and Korean", !!ref && !!w && ["niv1984", "niv2011"].every(v => verse(v, ref).includes(w[0].toLowerCase().replace(/\s+/g, ""))) && verse("korean", ref).includes(w[1].replace(/\s+/g, ""))); });
}

// ── 1f. Every listed achievement has a case, and its case earns it ──
DEFS.forEach(d => {
  if (!EARN[d.id]){ check(d.id + " is listed, but no played case here shows how it is earned (add one to EARN)", false); return; }
  let got = {}; try { got = EARN[d.id](); } catch(e){ console.log("      " + d.id + ": " + e.message); }
  check(d.id + " is earned by doing what its how-to says", !!got[d.id]);
});
Object.keys(EARN).forEach(id => check("the case for " + id + " belongs to a listed achievement", DEFS.some(d => d.id === id)));

// ── 2. Words, badge, group ──
const S = '"((?:[^"\\\\]|\\\\.)*)"', built = require(path.join(root, "tools/build-badges.js")).SET.map(b => b.key);
const words = {}; for (const m of app.matchAll(new RegExp('^\\s*"(ach\\.[\\w.]+)":\\s*\\{\\s*en:\\s*' + S + '\\s*,\\s*ko:\\s*' + S, "gm"))) words[m[1]] = [JSON.parse('"' + m[2] + '"'), JSON.parse('"' + m[3] + '"')];
DEFS.forEach(d => {
  const name = words["ach." + d.id + ".name"], how = words["ach." + d.id + ".howto"];
  check(d.id + ": name in English and Korean", !!name && name[0] === d.name && /[가-힣]/.test(name[1]) && !/[가-힣]/.test(name[0]));
  check(d.id + ": how-to in English and Korean, the same as the registry", !!how && how[0] === d.howto && /[가-힣]/.test(how[1]) && how[0] !== how[1]);
  check(d.id + ": a badge the builder draws, in badges/", built.includes(d.art) && fs.existsSync(path.join(root, "badges", d.art + ".svg")));
  check(d.id + ": a group on the profile", PROGRAMS.some(p => p.id === d.program));
});
const { TPStampTitles } = require(path.join(root, "stamp-titles.js"));   // v2.304.0: Stamp's badges after a round, each given by a rule there
check("no badge without an achievement, or a rule that gives it after a round", built.every(k => DEFS.some(d => d.art === k) || TPStampTitles.LIST.some(t => "str_" + t === k)));
check("no two achievements share a badge", new Set(DEFS.map(d => d.art)).size === DEFS.length);
PROGRAMS.forEach(p => check("group " + p.id + " has a heading in the string table and at least one achievement", app.includes('"' + p.key + '":') && DEFS.some(d => d.program === p.id)));

// ── 3. The message: one queue, nothing lost, guests told once ──
{
  let now = 0, timers = []; const shown = [], store = {};
  const w = { sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } } };
  const ctx = { window: w, Date: { now: () => now }, Math, setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length; } };
  vm.runInNewContext(read("ach-toast.js"), ctx);
  const run = to => { for (;;){ const n = timers.filter(t => t.at <= to).sort((a, b) => a.at - b.at)[0]; if (!n) break; timers = timers.filter(t => t !== n); now = n.at; n.f(); } now = to; };
  const Q = w.TPAch, one = n => ({ name: n, art: "perfect" }); Q.setup((l, ms) => shown.push({ at: now, ms, n: l.map(x => x.name), line: l[0].line }));
  ["A!", "B!", "C!", "D!"].forEach(n => Q.push(one(n))); run(3000);
  check("four together make one message naming all four, up for longer", shown.length === 1 && shown[0].n.join("") === "A!B!C!D!" && shown[0].ms > 3600);
  Q.push(one("E!")); run(20000);
  check("a later one waits for the message before it", shown.length === 2 && shown[1].at >= shown[0].at + shown[0].ms);
  Q.push(one("F!")); run(21500); Q.covered(3600); run(40000);
  check("one covered too early comes back after the other message", shown.length === 4 && shown[3].n[0] === "F!" && shown[3].at >= 21500 + 3600);
  Q.push(one("G!")); run(43500); Q.covered(3600); run(60000);
  check("one already read doesn't", shown.length === 5);
  const t = (k, p) => k + ":" + (p.n || "") + ":" + (p.label || "");
  check("words: one name, several, and a cap of three", Q.words([one("A!")], t) === "ach.unlocked::A!" && Q.words([one("A!"), one("B!")], t) === "ach.unlockedMany:2:A! B!" && Q.words([1, 2, 3, 4, 5].map(n => one(n + "!")), t) === "ach.unlockedMany:5:1! 2! 3!ach.andMore:2:");
  Q.guest("H!", "perfect", t); Q.guest("I!", "perfect", t); run(80000);
  check("a guest is told once a visit", shown.length === 6 && shown[5].line === "ach.guest::H!");
}
["ach.unlocked", "ach.unlockedMany", "ach.andMore", "ach.guest"].forEach(k => {
  const line = s => (s.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*(\\{.*\\})')) || [])[1];
  check(k + ": the hub and Origin say the same, in both languages", !!line(app) && line(app) === line(org));
});
fs.readdirSync(root).filter(f => /\.html$/.test(f)).forEach(f => { const s = read(f); if (/icons\.js\?v/.test(s)) check(f + " loads the queue right after the icons", /<script src="icons\.js\?v=[\d.]+"><\/script>\n<script src="ach-toast\.js\?v=/.test(s)); });
// ── 4. The last answer of a round is saved too (v2.124.0) ──
// On the host's screen the last hand-in ends the round at once. The save asked
// "is a round being played?" after that, so a host who finished last, or played
// a room alone, had nothing saved. Here the hand-in ends the round.
["playing", "lobby"].forEach(st => {
  const saved = [], el = { classList: { add(){}, remove(){} }, focus(){} };
  const c = vm.createContext({ $: () => el, RRG: { t: k => k, toast(){} }, mode: "typing", lastRoundDurationMs: 0, soloRoundStartedAt: 1, mpNow: () => 2, Date,
    getPassage: () => ({ tokens: [1] }), tokeniseWords: () => ["a"], gradeRecitation: () => ({ pct: 100 }), targetFreeze(){}, showResult(){},
    mpState: { active: true, roundStartedAt: 1, room: { status: st } }, recordStats: (g, m) => saved.push(m) });
  vm.runInContext("function mpSubmitResult(){ mpState.room = { status: 'finished' }; }\n" + fn(fv, "gradeFromText") + "\ngradeFromText('a');", c);
  check(st === "playing" ? "the answer that ends the round is saved" : "an answer outside a round is not", saved.join() === (st === "playing" ? "multiplayer" : ""));
});
console.log("check-v21180: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
