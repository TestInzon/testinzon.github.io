// tools/handbook.js: keeps the handbook in step with the games.
//
//   node tools/handbook.js            writes handbook-numbers.js: every number the handbook
//                                     and the tips say, read out of the games' own code
//   node tools/handbook.js read stamp says "I read the rule that changed and the handbook's
//                                     part about it, and the part is right" (or: read all)
//
// The owner, 26 Dec 2026: "maybe for rules like these there can be a handbook somewhere in the
// game that is constantly updated depending on the changes?"
//   Numbers: nobody types one into a text. They stand in the texts as {st.word}.
//   Rules: what a number can't say (who wins, what ends a row) is code. RULES names that code
//   for each part; tests/handbook-read.json holds how it looked when the part was last read.
//   tests/check-v2-handbook.js fails when either is behind.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, ".."), files = {};
const file = n => files[n] || (files[n] = fs.readFileSync(path.join(root, n), "utf8"));

/* a constant as the game has it: const NAME = … ;  (one line, or a list or table over several) */
function constant(name, src, k){
  const m = new RegExp("^[ \\t]*(?:const|var|let) (?:[A-Z_0-9]+ = [^;=]+, )*" + k + "\\s*=\\s*", "m").exec(src);
  if (!m) throw new Error(name + " has no " + k + " any more: change tools/handbook.js");
  let i = m.index + m[0].length, deep = 0, from = i;
  for (; i < src.length; i++){
    const c = src[i];
    if (c === "/" && src[i + 1] === "/"){ i = src.indexOf("\n", i); continue; }
    if ("[{(".includes(c)) deep++; else if ("]})".includes(c)) deep--;
    else if (deep === 0 && (c === ";" || c === ",")) break;
  }
  return src.slice(from, i);
}
function value(name, k, known){
  const src = file(name), text = constant(name, src, k), names = Object.keys(known || {});
  return new Function(...names, "return (" + text + "\n);")(...names.map(n => known[n]));
}

function numbers(){
  const N = {}, st = k => value("stamp.html", k), fv = k => value("fast-victorious.html", k), imp = (k, o) => value("impostor.html", k, o), rounds = k => value("impostor-rounds.js", k);
  const score = st("ST_SCORES"), row = st("ST_STREAK").slice().sort((a, b) => a.from - b.from), rest = st("ST_PAUSE");
  if (row.length !== 2) throw new Error("Stamp's row has other steps now: its handbook part and tip speak of two");
  Object.assign(N, { "st.word": score.word, "st.verse": score.verse, "st.first": score.firstStamp, "st.row1": row[0].from, "st.row1x": row[0].extra, "st.row2": row[1].from, "st.row2x": row[1].extra,
    "st.rest": rest[0] / 1000, "st.restTop": rest[rest.length - 1] / 1000, "st.hide": st("ST_HIDE_START") });
  const steps = fv("SESSION_LADDER"); if (steps.length !== 5) throw new Error("Fast & Victorious pays other places now: its handbook part speaks of five");
  steps.forEach((n, i) => { N["fv.p" + (i + 1)] = n; });
  Object.assign(N, { "fv.rest": fv("SESSION_FINISH_POINTS"), "fv.perfect": fv("SESSION_BONUS_PERFECT"), "fv.under": fv("SESSION_BONUS_UNDER_TARGET"), "fv.wpm": fv("TARGET_TIME_WPM").typing, "fv.grace": fv("MP_GRACE_MIN_MS") / 1000,
    "fv.rounds": fv("SD_ROUNDS_START"), "fv.over": value("fv-overworld.js", "MOST"), "fv.tracks": fs.readdirSync(path.join(root, "race-tracks")).filter(f => f.endsWith(".js")).length });
  const deb = imp("IMP_DEBATE_MS");
  Object.assign(N, { "imp.words": imp("IMP_MAX_CLUE_WORDS"), "imp.clue": imp("IMP_CLUE_MS") / 1000, "imp.debate": deb / 1000, "imp.vote": imp("IMP_VOTE_MS", { IMP_DEBATE_MS: deb }) / 1000,
    "imp.two": rounds("IMP_TWO_MIN"), "imp.days": rounds("IMP_DAYS"), "imp.days1": rounds("IMP_DAYS_ONE"), "imp.stand": rounds("IMP_STAND_MS") / 1000, "imp.guard": rounds("IMP_GUARD_MIN"), "imp.watch": rounds("IMP_WATCH_MIN"),
    "imp.guess": imp("IMP_STEAL_MS") / 1000, "imp.guessAll": imp("IMP_STEAL_ALL_MS") / 1000 });
  N["rv.sit"] = value("review.js", "RV_PORTION");
  value("review.js", "RV_GAPS").forEach((n, i) => { N["rv.g" + (i + 1)] = n; });
  const wh = require("../where-places.js"); N["wh.round"] = wh.ROUND; wh.GAPS.forEach((n, i) => { N["wh.g" + (i + 1)] = n; });
  const wp = require("../where-points.js"); Object.assign(N, { "wp.top": wp.TOP, "wp.half": wp.HALF, "wp.part": wp.PART, "wp.run": wp.RUN, "wp.runmax": wp.RUN_MAX });
  const rooms = value("leave-seat.js", "ROOMS"); Object.keys(rooms).forEach(k => { N["room." + k] = rooms[k].most; }); N["imp.min"] = rooms.impostor.fewest;   // how many can play: one table for the whole site
  const ten = /real\.length < (\d+)/.exec(file("app-common.js")); if (!ten) throw new Error("RRG.allTogether has another rule now: read the handbook's word on We are one!"); N["all.people"] = +ten[1];
  N["room.bots"] = value("alone.js", "MAX") - 1; N["room.quiet"] = value("leave-seat.js", "QUIET_MS") / 60000;
  N["imp.ownMin"] = value("own-lists.js", "MIN"); N["imp.ownMax"] = value("own-lists.js", "MAX"); N["imp.ownPeople"] = value("own-lists.js", "COUNTS");
  N["sh.job"] = +(/\bjob: (\d+), jobDay/.exec(fs.readFileSync(path.join(root, "shells.js"), "utf8")) || [])[1]; N["bd.need"] = value("backdrop.js", "NEED"); N["cast"] = fs.readdirSync(path.join(root, "avatars")).filter(f => f.endsWith(".webp")).length; { const w = /\bwarm: (\d+), warmFor: (\d+)/.exec(fs.readFileSync(path.join(root, "shells.js"), "utf8")) || []; N["sh.warm"] = +w[1]; N["sh.warmFor"] = +w[2]; }
  Object.keys(N).forEach(k => { if (typeof N[k] !== "number" || !isFinite(N[k])) throw new Error(k + " is no number: " + N[k]); });
  return N;
}

/* one function of the game, from "function name(" to its closing bracket */
function body(name, fn){
  const src = file(name), at = src.search(new RegExp("(^|\\W)function " + fn.replace(/\$/g, "\\$") + "\\(", "m"));
  if (at < 0) throw new Error(name + " has no function " + fn + " any more: change RULES in tools/handbook.js, and read the handbook's part again");
  const from = src.indexOf("function " + fn, at); let i = src.indexOf("{", src.indexOf(")", from)), deep = 0, q = "";
  for (; i < src.length; i++){
    const c = src[i];
    if (q){ if (c === "\\") i++; else if (c === q) q = ""; continue; }
    if (c === "/" && src[i + 1] === "/"){ i = src.indexOf("\n", i); continue; }
    if (c === "/" && src[i + 1] === "*"){ i = src.indexOf("*/", i) + 1; continue; }
    if (c === '"' || c === "'" || c === "`"){ q = c; continue; }
    if (c === "{") deep++; else if (c === "}" && !--deep) break;
  }
  return src.slice(from, i + 1);
}
/* the code behind what each part of the handbook says */
const RULES = {
  stamp: { "stamp.html": ["stWordPoints", "stStreakExtra", "stPauseMs", "stNextStart", "stClaimFirst", "stCompleteVerse", "stSkipVerse", "stGhostOver"], "ghost.js": ["better", "over"] },
  fv: { "fast-victorious.html": ["mpSortSubmissions", "graceMsFor", "isRealAttempt", "sessionComparePlayers", "sessionAwardRound", "sdMatchWinnerLine", "gradeRecitation"], "ghost.js": ["better", "over"] },
  imp: { "impostor.html": ["impWinners", "impClueError", "impForPeople", "impBotsLost"], "impostor-rounds.js": ["impNightCalls", "impNightOver", "impDecided", "impNoteOpens"] },
  together: { "teams.js": ["match"], "late.js": ["seat"], "fast-victorious.html": ["mpPickHeir"], "leave-seat.js": ["stage", "quietAt"] },
  origin: { "study-room.js": ["set", "pointers"], "study-origin.js": ["spotOf"], "study-share.js": ["press", "leads", "follow"] },
  where: { "where.js": ["tap", "help", "got"], "where-together.js": ["step", "send", "over"], "where-points.js": ["read", "worth", "one", "board"], "where-places.js": ["whApply", "whRound", "whSame", "whNote"] },
  review: { "review.js": ["rvPassed", "rvTried", "rvApply"], "app-common.js": ["reviewJoins"], "goals.js": ["gTough"] },
  badges: { "backdrop.js": ["count", "open"] },
  shells: { "shells.js": ["apply", "togPays", "newToday", "price"], "stamp.html": ["stShells"], "fast-victorious.html": ["sdRoomShells"], "review.js": ["rvPay"] }
};
const plain = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1").replace(/\s+/g, "");   // a comment or a new line is no new rule
function rules(){
  const out = {};
  Object.keys(RULES).forEach(part => { Object.keys(RULES[part]).forEach(f => RULES[part][f].forEach(fn => { (out[part] = out[part] || {})[f + " " + fn] = crypto.createHash("sha1").update(plain(body(f, fn))).digest("hex").slice(0, 10); })); });
  return out;
}

const OUT = "handbook-numbers.js", READ = "tests/handbook-read.json";
function text(){
  const N = numbers();
  return "/* handbook-numbers.js: written by tools/handbook.js out of the games' own code. Don't edit it: change the\n   game, then run node tools/handbook.js. The handbook (handbook-book.js) and the tips (tips.js) read it. */\nwindow.TPNumbers = " + JSON.stringify(N, null, 1).replace(/\n\s*/g, " ") + ";\n";
}
module.exports = { numbers, rules, text, RULES, OUT, READ, body, constant };
if (require.main === module){
  if (process.argv[2] === "read"){
    const which = process.argv[3], at = path.join(root, READ), was = fs.existsSync(at) ? JSON.parse(fs.readFileSync(at, "utf8")) : {}, now = rules();
    if (which !== "all" && !now[which]){ console.log("Which part? " + Object.keys(now).join(", ") + ", or all"); process.exit(1); }
    Object.keys(now).forEach(p => { if (which === "all" || p === which) was[p] = now[p]; });
    fs.writeFileSync(at, JSON.stringify(was, null, 1) + "\n"); console.log("Noted as read: " + which);
  }
  fs.writeFileSync(path.join(root, OUT), text()); console.log("Wrote " + OUT);
}
