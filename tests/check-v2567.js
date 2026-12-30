// check-v2567 — counts read right in English: "1 verse", not "1 verses" (v2.56.7).
// Root cause: the three string lookups (app-common.js rrgT, Origin's tpT,
// review.js rvT) had no singular form, so every "{n} <plural noun>" string
// read "1 verses", "+1 pts", "1 need review" for a count of one.
// Fix: an entry may carry `one` (English wording for exactly 1), keyed on
// params[count || "n"]. Korean has no plural, so it is untouched.
// This check fails when a new English string puts a count in front of a
// plural noun without a `one` form (unless the count can never be 1).
// node tests/check-v2567.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const S = '"((?:[^"\\\\]|\\\\.)*)"';
function dict(src){
  const out = {};
  const re = new RegExp('^\\s*"?([a-zA-Z0-9_.]+)"?:\\s*\\{\\s*en:\\s*' + S + '\\s*,\\s*ko:\\s*' + S + '(?:\\s*,\\s*one:\\s*' + S + ')?(?:\\s*,\\s*count:\\s*"(\\w+)")?', "gm");
  let m; while ((m = re.exec(src))) out[m[1]] = { en: JSON.parse('"' + m[2] + '"'), ko: JSON.parse('"' + m[3] + '"'), one: m[4] !== undefined ? JSON.parse('"' + m[4] + '"') : null, count: m[5] || null };
  return out;
}
const files = { "app-common.js": dict(read("app-common.js")), "origin.html": dict(read("origin.html")), "review.js": dict(read("review.js")), "review-page.js": dict(read("review-page.js")) };
check("dictionaries read", Object.keys(files["app-common.js"]).length > 900 && Object.keys(files["origin.html"]).length > 100 && Object.keys(files["review.js"]).length > 20);
// Counts that can never be 1, each with its reason.
const NEVER_ONE = {
  "ow.most": "how many a race takes, 8 or 30",
  "sayQ_passage_beyond": "the chapters of Revelation, 22", "sayQ_passage_verses": "a chapter's verses, 8 at least", "sayQ_passage_versesO": "a chapter's verses, 8 at least", "sayQ_min_least": "the shortest study day, 5 minutes",
  "acct.maxReached": "the device limit, MAX_ACCOUNTS = 5",
  "val.descMax": "the description limit, 100 characters",
  "imp.clueTooLong": "the clue word limit, a constant above 1",
  "org.noteExam": "an exam level always hides EXAM_PER_LEVEL = 100 words",
  "imp.lobbyNeed": "the minimum, IMP_MIN_PLAYERS = 3",
  "sd.roomPassage": "a seats ratio (\"1 / 10 players\")",
  "sd.roomFullNote": "the room limit, TPSeat.ROOMS, always above 1 (check-v2-how-many)",
  "sd.roomFull": "the room limit",
  "imp.roomFull": "the room limit",
  "sd.roundPoints": "\"Round 1 points\" is the round's name, not a count",
  "imp.startNeed": "the minimum, IMP_MIN_PLAYERS = 3",
  "imp.impsForNow": "two impostors need IMP_TWO_MIN = 7 players",
  "imp.countMay": "a round with two impostors has IMP_DAYS votes, always more than one",
  "imp.countTwo": "a round with two impostors has IMP_DAYS votes, always more than one",
  "imp.eventBackToOne": "IMP_TWO_MIN = 7 players",
  "imp.nightQuiet": "IMP_GUARD_MIN = 4 players",
  "imp.nightNeed": "IMP_GUARD_MIN = 4 players",
  "tm.roundWin": "a team's name, not a count",
  "tm.matchWin": "a team's name, not a count",
  "tm.last": "a team's name, not a count",
  "bd.progress": "a ratio (\"1 of 5 achievements\")",
  "bd.progressIn": "a ratio (\"1 of 5 achievements\")",
  "missedAgain": "a ratio (\"3 of 12 words right\")",
  "near": "a ratio, and two days at least (rvApply)",
  "gritN": "the smallest three chapters have 42 verses",
  "quiet.ended": "TPSeat.QUIET_MS = 15 minutes",
  "bd.oneD": "a 3D background takes TPBackdrop.NEED = 5",
  "tm.offerBtn": "teams are two to six",
  "tm.teamsN": "teams are two to six",
  "tm.chatOnMany": "teams are two to six",
  "tm.roundWinMany": "teams are two to six",
  "race.packAll": "teams are two to six"
};
check("MAX_ACCOUNTS is still above 1", /const MAX_ACCOUNTS = ([2-9]|\d\d)/.test(read("app-common.js")));
check("Impostor's minimum is still above 1", /impostor: \{ fewest: ([2-9]|\d\d)/.test(read("leave-seat.js")));
// A count followed by a plural noun (or "need") is a singular/plural spot.
const PLURAL = /\{(\w+)\}\s+(?:session\s+)?([a-z]+s|need)\b/g;
const SKIP_WORDS = { is: 1, was: 1, has: 1, as: 1, this: 1, becomes: 1 };
Object.keys(files).forEach(f => {
  const d = files[f];
  Object.keys(d).forEach(k => {
    const e = d[k];
    let m; PLURAL.lastIndex = 0;
    const counts = [];
    while ((m = PLURAL.exec(e.en))) if (m[1] !== "name" && !SKIP_WORDS[m[2]]) counts.push(m[1]);
    if (!counts.length) return;
    if (NEVER_ONE[k]) { check(f + " " + k + ": allowed (" + NEVER_ONE[k] + ")", true); return; }
    check(f + " " + k + " has a singular English form for a count of 1", !!e.one);
    if (!e.one) return;
    check(f + " " + k + ": its count param is one of the counted ones", counts.indexOf(e.count || "n") !== -1);
    const ph = s => (s.match(/\{\w+\}/g) || []).sort().join(",");
    check(f + " " + k + ": the singular keeps every placeholder", ph(e.one) === ph(e.en));
    check(f + " " + k + ": the singular differs from the plural", e.one !== e.en);
  });
});
// Behaviour: run each real lookup on a count of 1, 2 and "1,000".
function sliceFn(src, name){ const i = src.indexOf("function " + name + "("); let depth = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") depth++; else if (src[j] === "}" && --depth === 0) break; } return src.slice(i, j + 1); }
const app = read("app-common.js");
["en", "ko"].forEach(lang => {
  const ctx = { RRG_STRINGS: files["app-common.js"], langPref: () => lang, RRG: {} };
  vm.runInNewContext(sliceFn(app, "rrgIsOne") + sliceFn(app, "rrgT") + ";this.t = rrgT;", ctx);
  const one = ctx.t("trackers.verses", { n: 1 }), two = ctx.t("trackers.verses", { n: 2 }), k = ctx.t("trackers.verses", { n: "1,000" });
  if (lang === "en") check("rrgT en: 1 verse / 2 verses / 1,000 verses", one === "1 verse memorised" && two === "2 verses memorised" && k === "1,000 verses memorised");
  else check("rrgT ko: Korean text for every count", one === "외운 구절 1개" && two === "외운 구절 2개");
  if (lang === "en") check("rrgT en: the count can be another param (+3 pt? no: Round 1 of 2 — 1 pt)", ctx.t("st.soloRoundScore", { x: 1, n: 2, pts: 1 }) === "Round 1 of 2 — 1 pt" && ctx.t("st.soloRoundScore", { x: 1, n: 1, pts: 4 }) === "Round 1 of 1 — 4 pts");
});
const org = read("origin.html"), tpSrc = sliceFn(org, "tpT");
["en", "ko"].forEach(lang => {
  const ctx = { TP_STRINGS: files["origin.html"], tpLangPref: () => lang };
  vm.runInNewContext(tpSrc + ";this.t = tpT;", ctx);
  check("Origin tpT " + lang + ": 1 word", ctx.t("trackers.words", { n: 1 }) === (lang === "en" ? "1 word revealed" : "드러낸 단어 1개"));
});
const rv = read("review.js"), rvSrc = sliceFn(rv, "rvT");
["en", "ko"].forEach(lang => {
  const ctx = { RV_STR: files["review.js"], rvLang: () => lang };
  vm.runInNewContext(rvSrc + ";this.t = rvT;", ctx);
  if (lang === "en") check("review rvT en: 1 needs review / 2 need review", ctx.t("doneR", { n: 1 }) === "1 needs review" && ctx.t("doneR", { n: 2 }) === "2 need review");
  else check("review rvT ko: Korean unchanged", ctx.t("doneR", { n: 1 }) === "복습 필요 1개");
});
console.log("check-v2567: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
