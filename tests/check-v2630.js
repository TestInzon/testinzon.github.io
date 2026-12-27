// check-v2630 — the owner's four calls after the consistency audit (v2.63.0).
// 1. "Yes all must be hidden": verses count as memorised only from a
//    round with every word hidden (Random draw below 100% shows words).
// 2. Solo achievements "No unless it's reasonable": solo earns only the
//    achievements that judge the player's own round; the how-to lines of
//    the multiplayer-only ones say "multiplayer" (English and Korean).
// 3. "Exam sets don't count, in fact remove those competency exams":
//    no 🔖CE set, data, style or branch is left in Origin, and saved CE
//    progress no longer counts toward achievements.
// Plus the Home vs Profile count fix: "holding strong" is one number,
// computed one way, shown on Home, Profile and to friends; a guest's
// verse joins review straight away (not only via Home in the same tab).
// node tests/check-v2630.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function fn(src, name){ const i = src.indexOf("function " + name + "("); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); }
const app = read("app-common.js"), fv = read("fast-victorious.html"), org = read("origin.html"), rv = read("review.js");

// ── 1. Only fully hidden rounds memorise ──
check("F&V: sdAllWordsHidden = chosen passage, or Random at 100%", /function sdAllWordsHidden\(\)\{\s*return effectivePassageSource\(\) !== "random" \|\| effectiveHidePct\(\) >= 100;/.test(fv));
check("F&V passes allHidden with every game it records", /allHidden: sdAllWordsHidden\(\)/.test(fn(fv, "recordStats")));
check("recordGame memorises only when allHidden isn't false", /grade\.pct >= 100 && verseKeys\.length && passageInfo\.allHidden !== false/.test(app));
{
  const store = {}, ls = {};
  const c = { lsGet: k => ls[k] || null, lsSet: (k, v) => { ls[k] = v; }, ssGet: k => store[k] || null, ssSet: (k, v) => { store[k] = v; } };
  const src = ["const GUEST_VERSES_KEY = \"rrgGuestVerses\";", fn(app, "guestVersesGet"), fn(app, "guestVerseAdd"), "const GUEST_REVIEW_KEY = \"rrgGuestReview\";",
    fn(app, "guestReviewGet"), "const REVIEW_NEW_A_DAY = 10;", fn(app, "reviewJoin"), fn(app, "guestReviewEnrol"), fn(app, "guestHoldingCount"), fn(app, "guestVersesCount")].join("\n");
  vm.runInNewContext(src + ";this.add=guestVerseAdd;this.hold=guestHoldingCount;this.cnt=guestVersesCount;this.rev=guestReviewGet;", c);
  c.add(["1:1", "1:2"], 100, { allHidden: false, translation: "niv1984" });
  check("guest: 100% with words showing memorises nothing", c.cnt() === 0 && c.hold() === 0);
  c.add(["1:1", "1:2"], 99, { allHidden: true });
  check("guest: below 100% memorises nothing", c.cnt() === 0);
  c.add(["1:1", "1:2"], 100, { allHidden: true, translation: "niv1984" });
  const r = c.rev().r;
  check("guest: a fully hidden 100% memorises and joins review at once (any tab)", c.cnt() === 2 && Object.keys(r).length === 2 && r["1:1"].b === 1 && r["1:1"].n === false);
  check("guest: the review record keeps the version it was learned in", r["1:1"].tr === "niv1984");
  check("guest: holding strong counts it", c.hold() === 2);
  r["1:2"].n = true; c.lsSet("rrgGuestReview", JSON.stringify({ v: 1, r: r }));
  check("guest: a verse that needs review is not holding strong", c.hold() === 1);
  const before = JSON.stringify(c.rev().r["1:1"]);
  c.add(["1:1"], 100, { allHidden: true, translation: "korean" });
  check("guest: playing a verse again never resets its review record", JSON.stringify(c.rev().r["1:1"]) === before);
}
check("review.js's guest store key is the one app-common writes", /var RV_GUEST_KEY = "rrgGuestReview";/.test(rv));

// ── Holding strong: one number, one computation, three places ──
{
  const c = {};
  vm.runInNewContext([fn(app, "versesMemorisedCount"), fn(app, "wordsRevealedCount"), fn(app, "holdingStrongCount"), fn(app, "trackersFromStats")].join("\n") + ";this.t=trackersFromStats;", c);
  const t = c.t({ versesMemorised: { "1:1": true, "1:2": true, "1:3": true }, review: { "1:1": { n: false }, "1:2": { n: true } }, wordsRevealed: 7 });
  check("holding strong = memorised verses not marked needs review (an unreviewed verse holds)", t.verses === 3 && t.holding === 2 && t.words === 7);
}
check("both public trackers writers use trackersFromStats", (app.match(/trackers"\)\.set\(trackersFromStats\(/g) || []).length === 3);
check("friends keep the holding number from the public node", /if \(typeof value\.holding === "number"\) t\.holding = value\.holding;/.test(fn(app, "rrgFriendMore")));
check("friends see holding strong only under the verses switch", /trackerVisibleFor\(profileLike, "verses"\) && typeof trackers\.holding === "number"/.test(fn(app, "trackersText")));
check("Profile's own line shows holding strong", /trackers\.holding/.test(fn(app, "countersText")));
check("guest Profile shows holding strong from the device", /guestHoldingCount\(\)/.test(read("profile.html")));
check("trackers.holding reads in English and Korean", /"trackers\.holding": \{ en: "\{n\} holding strong", ko: "굳건한 구절 \{n\}개" \}/.test(app));
check("Home's Today card uses the same name", /counts:\s+\{ en: "\{m\} holding strong · \{r\} need review", ko: "굳건한 구절 \{m\}개/.test(rv));
check("Home says 'Nothing to review today' (not 'All caught up') beside a needs-review count", /rvT\(c\.needsReview \? "nothingDue" : "caughtUp"/.test(rv) && /nothingDue:\s+\{ en: "Nothing to review today\./.test(rv));
check("a signed-in review re-syncs the public number", /RRG\.syncTrackers\(\)/.test(rv) && /RRG\.syncTrackers = function/.test(app));

// ── 2. Solo achievements ──
const SOLO = ["perfect", "tongue", "race", "sowed", "pressed"];
check("solo list is exactly the round-only titles", /const SOLO_TITLES = \["perfect", "tongue", "race", "sowed", "pressed"\];/.test(fv));
{
  const c = { tongueRunFor: v => v === "korean" ? 15 : 25 };
  vm.runInNewContext("var RACE_WORDS = 100, RACE_PCT = 70;" + fn(fv, "raceFinished") + "\n" + fn(fv, "sdBestRun") + "\n" + fn(fv, "sdSoloTitleKeys") + ";this.k=sdSoloTitleKeys;", c);
  const marks = n => Array.from({ length: n }, () => ({ status: "correct" }));
  const k = (g, tr, hidden) => c.k(g, { translation: tr }, hidden).slice().sort().join(",");
  check("solo 100%, 120 words, run 120, hidden: perfect, race, tongue, pressed", k({ pct: 100, total: 120, marks: marks(120) }, "niv2011", true) === "perfect,pressed,race,tongue");
  check("solo 100% with words showing: only Pressed on", k({ pct: 100, total: 120, marks: marks(120) }, "niv2011", false) === "pressed");
  check("solo under 70%: Sowed in tears + Pressed on", k({ pct: 50, total: 10, marks: [] }, "niv2011", true) === "pressed,sowed");
  check("Korean run of 15 earns Tongue of fire, NIV needs 25", k({ pct: 90, total: 40, marks: marks(15) }, "korean", true) === "pressed,tongue" && k({ pct: 90, total: 40, marks: marks(15) }, "niv2011", true) === "pressed");
}
check("a solo game handed in while signed in banks them, same account only", /if \(!RRG\.user \|\| RRG\.user\.uid !== uidAtHandIn\) return;[\s\S]*if \(modePlayed === "solo"\) sdBankSoloAchievements\(grade, passageInfo\)/.test(fn(fv, "recordStats")));
const dict = {};
const S = '"((?:[^"\\\\]|\\\\.)*)"';
const dre = new RegExp('^\\s*"([a-zA-Z0-9_.]+)":\\s*\\{\\s*en:\\s*' + S + '\\s*,\\s*ko:\\s*' + S, "gm");
let m; while ((m = dre.exec(app))) dict[m[1]] = { en: JSON.parse('"' + m[2] + '"'), ko: JSON.parse('"' + m[3] + '"') };
const TITLES = (fv.match(/const TITLE_DEFS = \[[\s\S]*?\];/)[0].match(/key: "(\w+)"/g) || []).map(s => s.slice(6, -1));
check("title pool read", TITLES.length >= 13);
TITLES.forEach(t => {
  const h = dict["ach.showdown_" + t + ".howto"];
  if (!h) { check("ach.showdown_" + t + ".howto exists", false); return; }
  const multi = SOLO.indexOf(t) === -1;
  check(t + ": how-to " + (multi ? "says multiplayer" : "doesn't limit it to multiplayer") + " (en)", multi === /multiplayer/.test(h.en));
  check(t + ": how-to " + (multi ? "says 멀티플레이어" : "doesn't limit it to 멀티플레이어") + " (ko)", multi === /멀티플레이어/.test(h.ko));
  const def = (app.match(new RegExp('\\{ id: "showdown_' + t + '"[^\\n]*howto: "([^"]*)"')) || [])[1];
  check(t + ": registry how-to matches the English string", def === h.en);
});
check("no how-to mentions the retired typing/speaking split", !Object.keys(dict).some(k => /^ach\./.test(k) && /typing game|speaking game/.test(dict[k].en)));

// ── 3. Competency Exams removed from Origin ──
["ce2011", "ce1984", "cekr", "isCE(", "ce-mode", "ce-title", "preCEPct", "RED_FALLBACK", "Competency Exam 2026", "역량 시험", "mergeWholeParagraph", "HEADINGS[101]"].forEach(t =>
  check("Origin has no " + t, org.indexOf(t) === -1));
const orgOpts = ((org.match(/<select id="translationSel">([\s\S]*?)<\/select>/) || [])[1] || "").match(/value="(\w+)"/g) || [];
check("Origin offers exactly NIV 2011, NIV 1984, 개역한글", JSON.stringify(orgOpts.map(s => s.slice(7, -1))) === JSON.stringify(["niv2011", "niv1984", "korean"]));
check("a saved removed version falls back to NIV 2011", /if\(!TRANSLATIONS\[currentTranslation\]\|\|!TRANSLATIONS\[currentTranslation\]\.length\)\{currentTranslation='niv2011';currentChapterIdx=0;\}/.test(org));
{
  // The chapter achievements count only real versions, even with old CE
  // progress in the saved data.
  const ev = fn(org, "hiddenInHeart") + fn(org, "tpEvaluateChapterAchievements");
  const got = [];
  const c = { tpRecited: { "1:1": true }, TRANSLATIONS: { niv2011: [1], niv1984: [1], korean: [1] }, tpProgress: { chapters: { ce2011: { "1": true }, "full-ce2011": { "1": true } }, blackout: { ce2011: { "1": true } } }, tpUnlock: id => got.push(id) };
  vm.runInNewContext(ev + ";tpEvaluateChapterAchievements();", c);
  check("old CE progress earns no Firstfruits, second translation or Hidden in my heart", got.length === 0);
  c.tpProgress = { chapters: { niv2011: { "1": true }, korean: { "2": true } }, blackout: {} };
  got.length = 0; vm.runInNewContext(ev + ";tpEvaluateChapterAchievements();", c);
  check("real chapters still earn Firstfruits and the second translation", got.indexOf("origin_first_chapter") !== -1 && got.indexOf("origin_second_translation") !== -1);
}

console.log((fail ? "check-v2630: " : "check-v2630: ") + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
