// check-v22060 — a study plan explains its numbers and saves when time is
// short (v2.206.0). The owner, 25 Dec 2026, on Rv 1:1-3 by 31 Dec: "it's
// showing 0 verses to learn there. Is there a user experience to fix here?
// Analyse and stress test this thoroughly", and "is there a way we can still
// let users Save Plan even though their plan seems unrealistic?"
// Root cause: the plan left out verses with a review record and printed what
// remained, without the reason; and a mock-test start in the past closed Save.
// It runs the page's own code over every kind of plan (passage, how much is
// learned, date, mock days, weekdays, minutes, language) and fails if:
//   · Save is closed where a plan can exist, or closed without its reason
//     beside the field
//   · a number stands without its reason: nothing to learn, some learned,
//     mock tests moved, a day over the chosen minutes, days not chosen
//   · a verse is left out of the days, or lands on or after the date
//   · the date offered instead doesn't fit what was chosen
//   · a later date makes a day heavier
//   · followed on time a plan moves its mock tests, or calls itself behind;
//     followed late it reaches a dead end before the date
//   · learning again touches reviews, counts or another plan
//   · a day number turns into another date in some time zone
// node tests/check-v22060.js
const fs = require("fs"), path = require("path"), vm = require("vm"), cp = require("child_process");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const cut = (s, a, b) => { const i = s.indexOf(a), j = i < 0 ? -1 : s.indexOf(b, i + a.length); if (j < 0) throw new Error("not found: " + a); return s.slice(i, j); };
const goals = read("goals.js"), rv = read("review.js"), page = read("review-page.js"), app = read("app-common.js"), css = read("review.css");
const engine = cut(rv, "//__RV_ENGINE_START__", "//__RV_ENGINE_END__");

// ── 1. Days in other time zones (a child run per zone) ──
if (process.argv[2] === "zone"){
  const c = { Date, Math }; vm.createContext(c); vm.runInContext(engine + "\nvar R = { day: rvDay, dayToDate: rvDayToDate };" + cut(page, "function dayToISO(", "function openEditor("), c);
  let bad = 0; const from = c.rvDay(new Date(2026, 11, 20, 12).getTime());
  for (let d = from; d < from + 800; d++){ if (c.isoToDay(c.dayToISO(d)) !== d) bad++; }
  for (let h = 0; h < 800 * 24; h++){ const t = new Date(2026, 11, 20).getTime() + h * 3600000 + 60000, x = new Date(t), y = c.rvDayToDate(c.rvDay(t)); if (x.getDate() !== y.getDate() || x.getMonth() !== y.getMonth()) bad++; }
  if (c.dayToISO(c.isoToDay("2026-12-31") + 1) !== "2027-01-01" || c.isoToDay("") !== null) bad++;
  process.exit(bad ? 1 : 0);
}
["Australia/Sydney", "Australia/Lord_Howe", "America/New_York", "Asia/Seoul", "Pacific/Apia", "America/St_Johns"].forEach(z =>
  check("every day keeps its date in " + z + ", clock changes and New Year included", cp.spawnSync(process.execPath, [__filename, "zone"], { env: Object.assign({}, process.env, { TZ: z }) }).status === 0));

// ── 2. The page's own code, without the page ──
const V = {}, W = { window: {}, console }; vm.createContext(V);
["niv2011", "niv1984", "korean"].forEach(t => vm.runInNewContext(read("translations-" + t + ".js"), W));
const counts = W.window.__TRANS_PARTS.niv2011.map(c => c.verses[c.verses.length - 1][0]);
V.lang = "en"; V.TODAY = 0;
vm.runInContext(engine + cut(goals, "//__GOAL_ENGINE_START__", "//__GOAL_ENGINE_END__") + cut(goals, "var TPGoals = {", "if (typeof window") + "\nvar G = TPGoals;" +
  cut(rv, "var RV_STR = {", "function rvFmtDay(") + cut(rv, "var RV_VER_NAMES", "function rvLoadText(") + cut(rv, "function rvRefList(", "// ── The review sheet ──") +
  cut(rv, "var RV_AWAY = 7", "// What the card's buttons do.") + "\nvar RV_CHEVRON = '', RV_BACK = '', rv = {}; function rvIc(){ return ''; }" +
  "\nfunction rvLang(){ return lang; } function rvFmtDay(d){ return 'D' + d; }" +
  "\nvar R = { lang: rvLang, esc: esc, fmtDay: rvFmtDay, day: function(){ return TODAY; }, keyParts: rvKeyParts, verName: rvVerName, VERSIONS: RV_VERSIONS, goalPassage: rvGoalPassage, trOf: function(s, k){ return (s.r[k] || {}).tr || 'niv2011'; } }, window = { TPGoals: G };" +
  "\nvar pg = { store: { r: {} }, goal: null, today: 0 }, RRG = { ic: function(){ return ''; }, t: function(k){ return k; } };" +
  cut(page, "var S = {", "var R = null, G = null;") + "function esc2(s){ return R.esc(s); }" + cut(page, "// ── Drawn icons", "// ── State ──") + cut(page, "function trOf(", "function weekdayName(") +
  "\nvar WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; function weekdayName(w){ return 'W' + w; }" + cut(page, "function planHow(", "\n") + "\n" + "function worldRow(){ return ''; }\n" + cut(page, "function daysText(", "// ── Past ──") +
  cut(page, "function edLearned(", "\n") + "\n" + cut(page, "var PB = {", "function edPreview(") + cut(page, "function edMoveBtn(", "function edWireMore("), V);
const plain = h => h.replace(/<[^>]*>/g, " ").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const has = (h, key, p) => { V.K = key; V.P = p || {}; return plain(h).includes(vm.runInContext("T(K, P)", V)); };
const bad = {}, no = (n, o) => { (bad[n] = bad[n] || []).push(JSON.stringify(o)); };
const PASS = [[1, 1, 1, 1], [1, 1, 1, 3], [1, 1, 1, 20], [1, 15, 3, 4], [20, 1, 22, 21], [1, 1, 22, 21]];
let plans = 0; const T0 = 20812;
for (const lang of ["en", "ko"]) for (const p of PASS) for (const off of [1, 2, 3, 4, 7, 14, 45, 400]) for (const mock of [0, 3, 7, 14, 60]) for (const wd of ["0123456", "0", "135"]) for (const min of [10, 30]) for (const L of ["none", "some", "all", "again", "againSome"]){
  // The day of the week moves along, so every weekday is "today" in turn.
  const t = T0 + plans % 7, g = { v: 1, id: "g", c1: p[0], v1: p[1], c2: p[2], v2: p[3], vc: counts.slice(p[0] - 1, p[2]).join(), tr: "niv2011", end: t + off, mock, wd, min, pace: 1, made: t, tests: "", done: 0 };
  const keys = V.gKeys(g), r = {}, o = { lang, p, off, mock, wd, min, L, day: t % 7 };
  if (L !== "none") keys.forEach((k, i) => { if (L !== "some" || i % 3 === 0) r[k] = { b: 1, d: t + 1, n: i % 4 === 0, l: 0, t: 0, tr: i % 5 === 1 ? "korean" : "niv2011" }; });
  if (L === "again" || L === "againSome"){ g.again = 1; g.re = L === "again" ? "" : keys[0]; }
  Object.assign(V, { lang, TODAY: t }); V.pg = { store: { r }, goal: g, today: t, ed: { which: false, undo: null, end: g.end } }; V.GG = g;
  plans++;
  if (V.gProblem(g, t) !== ""){ no("Save is closed though the passage, the date and the days are there", o); continue; }
  const plan = vm.runInContext("var had = edLearned(GG), PL = G.plan(GG, pg.today, G.learned(GG, pg.store)); PL", V), n = keys.length;
  const tough = vm.runInContext("edToughBox(GG, PL, had)", V), box = vm.runInContext("edPlanText(GG, PL, had)", V), more = vm.runInContext("edPlanMore(GG, PL, had)", V), all = tough + box + more;
  const card = vm.runInContext("goalPanel()", V), home = V.rvTodayHTML({ store: V.pg.store, goal: g, today: t }), D = d => "D" + d;
  if ([all, card, home].some(h => /\{\w+\}|undefined|NaN|null|Infinity/.test(plain(h)))) no("words with a hole in them", o);
  if (/(^|\D)0 (new )?verses? to learn|외울 구절 0개|약 0개|(^|\D)0분/.test(plain(all + card + home))) no("a nought without its reason", o);
  // How much, and why that much.
  const rem = plan.remaining, learned = Object.keys(r).length;
  if (!g.again && learned && !(rem ? has(box, "edMix", { t: n, n: learned, r: rem }) : has(box, n === 1 ? "edAllL1" : "edAllL", { t: n }))) no("learned verses left out without saying so", o);
  if (g.again && !(rem ? has(box, plan.learned ? "edAgainP" : "edAgainA", { t: n, n: plan.learned, r: rem }) : has(box, "edAgainAll", { t: n }))) no("learning again isn't named", o);
  if (!learned && !has(box, "edPlanA", { t: n })) no("the count is missing", o);
  if (!!learned !== /data-again="1"/.test(more)) no("no choice to learn learned verses again", o);
  if (learned){ const need = Object.keys(r).filter(k => r[k].n).length, oth = Object.keys(r).filter(k => r[k].tr !== g.tr).length;
    if (need && !has(more, learned === 1 ? "edNeedsRv1" : "edNeedsRv", { n: need })) no("verses that need review aren't named", o);
    if (oth && !has(more, learned === 1 ? "edOtherV1" : "edOtherV", { n: oth, ver: V.R.verName(g.tr) })) no("another version isn't named", o); }
  if (has(box, plan.perDayMax < 2 ? "edMinNote1" : plan.perDayMax < 6 ? "edMinNote" : "edMinNoteR", { m: 5, x: 1, r: 5 }) !== (rem > 0 && plan.tough < 2)) no("the minutes are explained only when there are any", o);
  // The days: everything planned once, before the date.
  const planned = [].concat(...plan.plan.map(x => x.keys));
  if (planned.length !== rem || new Set(planned).size !== rem) no("a verse is missing from the days", o);
  if (plan.plan.some(x => x.d < t || x.d >= g.end || x.d >= plan.mockStart)) no("a verse on or after the mock tests or the date", o);
  if (!["onTrack", "tight", "learned", "mock"].includes(plan.status)) no("a plan starts with trouble: " + plan.status, o);
  // What differs from what they picked is said, with a date that fits.
  if (plan.fitted && !has(box, plan.mockDays ? "edFit" : "edFitD", { date: D(plan.mockStart), n: mock })) no("mock tests moved without saying so", o);
  if (plan.minutesNeeded > min && plan.tough < 2 !== has(box, "edTight", { min: min + (lang === "ko" ? "분" : " minutes") }) || plan.tough > 1 !== has(tough, plan.tough > 2 ? "toughH3" : "toughH2")) no("over the chosen minutes without saying so", o);
  if (plan.everyDay !== (rem > 0 && !V.gLearnDays(g, t, g.end).length) || plan.everyDay && !(has(box, "edEvery", { date: D(g.end) }) && has(card, "stEvery"))) no("days they didn't pick without saying so", o);
  if (plan.tough || plan.fitted || plan.everyDay){
    const m = plan.tough > 1 ? /data-ease="End" data-v="(\d+)"/.exec(tough) : /id="edMove" data-end="(\d+)"/.exec(more), h = Object.assign({}, g, { end: m ? +m[1] : 0 });
    if (!m) no("no date that fits is offered", o);
    else { const q = V.gPlan(h, t, V.gLearned(g, V.pg.store)); if (h.end <= g.end || q.status === "tight" || q.fitted || q.everyDay) no("the offered date doesn't fit", o); }
  } else if (/id="edMove"|data-ease/.test(more + tough)) no("another date offered where nothing is wrong", o);
  if (!plan.everyDay && V.gPlan(Object.assign({}, g, { end: g.end + 1 }), t, V.gLearned(g, V.pg.store)).perDayMax > plan.perDayMax) no("a later date makes a day heavier", o);
  // Saved: no red, one main button, and a round never larger than one sitting.
  if (/rs-status-warn|rv-goal-warn/.test(card + home)) no("a saved plan is greeted in red", o);
  if ((card.match(/class="primary"/g) || []).length !== (plan.todayKeys.length || plan.testOpen && !rem ? 1 : 0)) no("the saved plan has one main button", o);
  if ((home.match(/ primary"/g) || []).length > 1 || (home.replace(/<button[^>]*class="td-off"/g, "").match(/<button/g) || []).length > 2) no("the Today card has more than one main button", o);
  const round = V.gNextRound(g, plan.todayKeys, V.gLearned(g, V.pg.store));
  if (plan.todayKeys.length && (!round.length || round.length > 5 || round.some((k, i) => keys.indexOf(k) !== keys.indexOf(round[0]) + i))) no("a round is one to five verses in a row", o);
}
["Save is closed though the passage, the date and the days are there", "words with a hole in them", "a nought without its reason", "learned verses left out without saying so", "learning again isn't named", "the count is missing",
 "no choice to learn learned verses again", "verses that need review aren't named", "another version isn't named", "the minutes are explained only when there are any", "a verse is missing from the days", "a verse on or after the mock tests or the date",
 "mock tests moved without saying so", "over the chosen minutes without saying so", "days they didn't pick without saying so", "no date that fits is offered", "the offered date doesn't fit", "another date offered where nothing is wrong",
 "a later date makes a day heavier", "a saved plan is greeted in red", "the saved plan has one main button", "the Today card has more than one main button", "a round is one to five verses in a row"].forEach(n => { check("never: " + n + (bad[n] ? " (" + bad[n].length + "x, e.g. " + bad[n][0] + ")" : ""), !bad[n]); delete bad[n]; });
Object.keys(bad).forEach(n => check(n + " " + bad[n][0], false));
check("enough plans were tried (" + plans + ")", plans > 14000);

// ── 3. What does close Save, and its reason at the field ──
const base = { c1: 1, v1: 1, c2: 1, v2: 3, vc: "20", tr: "niv2011", end: T0 + 6, mock: 7, wd: "0123456", min: 10, made: T0 }, prob = o => V.gProblem(Object.assign({}, base, o), T0);
check("closed: no date, today or earlier, over ten years, no weekday", prob({ end: null }) === "noEnd" && prob({ end: T0 }) === "endPast" && prob({ end: T0 - 1 }) === "endPast" && prob({ end: T0 + 3651 }) === "endFar" && prob({ wd: "" }) === "noDays");
check("nothing else closes it: any mock days, tomorrow, ten years", [0, 1, 60, 365, NaN].every(m => prob({ mock: m }) === "") && prob({ end: T0 + 1 }) === "" && prob({ end: T0 + 3650 }) === "");
const probs = [...cut(goals, "function gProblem(", "\n}").matchAll(/return "(\w+)"/g)].map(m => m[1]), PB = vm.runInContext("PB", V), S = vm.runInContext("S", V);
check("every reason has its words in both languages", probs.length >= 6 && probs.every(k => S[PB[k]] && S[PB[k]].en && /[가-힣]/.test(S[PB[k]].ko)) && Object.keys(PB).every(k => probs.includes(k)));
const prev = cut(page, "function edPreview(", "\n}\n");
check("the date's and the days' reasons stand at their fields", /id="edEndWhy"/.test(page) && /id="edDaysWhy"/.test(page) && /\["edEndWhy", \/\^\(noEnd\|endPast\|endFar\)\$\/\], \["edDaysWhy", \/\^noDays\$\/\]/.test(prev));
check("Save closes only with a reason", /if \(save\) save\.disabled = !!pb;/.test(prev) && (page.match(/\$\("edSave"\)/g) || []).length >= 3 && !/save\.disabled = true/.test(page));
check("an emptied date is no date (the plan never shows one the field doesn't)", /e\.end = isoToDay\(this\.value\); edPreview\(\);/.test(page));
check("the mock-days field shows the number the plan uses", /onchange = function\(\)\{ this\.value = e\.mock; edSayNow\(\); \}/.test(page));
check("midnight with the editor open: checked again on Save", /pg\.today = R\.day\(Date\.now\(\)\);\n  var g = edGoal\(\);\n  if \(G\.problem\(g, pg\.today\)\)\{ edPreview\(\); return; \}/.test(page));

// ── 4. Lived day by day: on time, half the days, never ──
const life = {}, sad = (n, o) => { (life[n] = life[n] || []).push(JSON.stringify(o)); };
for (const p of PASS.slice(0, 5)) for (const off of [1, 3, 8, 30]) for (const mock of [0, 3, 14]) for (const wd of ["0123456", "135", "6"]) for (const min of [10, 30]) for (const lazy of [0, 1, 2]){
  const g = { c1: p[0], v1: p[1], c2: p[2], v2: p[3], vc: counts.slice(p[0] - 1, p[2]).join(), tr: "niv2011", end: T0 + off, mock, wd, min, made: T0 }, l = {}; let ms = null;
  for (let d = T0; d <= g.end + 1; d++){
    const r = V.gPlan(g, d, l), o = { p, off, mock, wd, min, lazy, day: d - T0, st: r.status };
    if (d < g.end && r.remaining && (!r.plan.length || r.status === "mockGaps")) sad("a dead end before the date", o);
    if (d === g.end && r.status !== (r.remaining ? "mockGaps" : "mock") || d > g.end && r.status !== "past") sad("the date itself or the day after reads wrong", o);
    if (!lazy){ if (ms !== null && r.remaining && ms !== r.mockStart) sad("on time, the mock tests move", o); ms = r.mockStart; if (r.behind) sad("on time, it says behind", o); if (d === g.end && r.remaining) sad("on time, not learned by the date", o); }
    const keep = V.gTodayToKeep(g, r, d); if (keep) g.today = keep;
    if (r.todayKeys.length && (lazy === 0 || lazy === 1 && d % 2)){
      r.todayKeys.slice(0, Math.ceil(r.todayKeys.length / 2)).forEach(k => { l[k] = 1; });
      const q = V.gPlan(g, d, l); if (q.todayKeys.join() !== r.todayKeys.join() || q.remaining && q.mockStart !== r.mockStart) sad("learning some of today's verses changes today", o);
      r.todayKeys.forEach(k => { l[k] = 1; });
    }
  }
}
["a dead end before the date", "the date itself or the day after reads wrong", "on time, the mock tests move", "on time, it says behind", "on time, not learned by the date", "learning some of today's verses changes today"]
  .forEach(n => check("never: " + n + (life[n] ? " (" + life[n].length + "x, e.g. " + life[n][0] + ")" : ""), !life[n]));

// ── 5. Learning again ──
{
  const c = {}; vm.createContext(c); vm.runInContext(cut(app, "function rrgGoalRelearn(", "\nfunction guestVerseAdd("), c);
  const mk = o => Object.assign({ c1: 1, v1: 2, c2: 2, v2: 3, tr: "niv2011", again: 1, re: "1:2", done: 0 }, o), run = (g, ks, tr) => { const m = { a: g }; const r = c.rrgGoalRelearn(m, ks, tr || "niv2011"); return [r, m.a.re]; };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  check("a verse recited right joins the plan once, only inside its passage", same(run(mk(), ["1:1", "1:2", "1:3", "2:3", "2:4"]), [true, "1:2,1:3,2:3"]));
  check("another version, a finished plan or an ordinary plan stays as it is", same(run(mk(), ["1:3"], "korean"), [false, "1:2"]) && same(run(mk({ done: 5 }), ["1:3"]), [false, "1:2"]) && same(run(mk({ again: 0 }), ["1:3"]), [false, "1:2"]));
  check("no plans at all is fine", c.rrgGoalRelearn(null, ["1:1"], "korean") === false);
  check("guests and accounts both count it, inside the 100% and all-hidden rule", /if \(st && rrgGoalRelearn\(st\.g, verseKeys, opts\.translation\)\)/.test(cut(app, "function guestVerseAdd(", "\n}\n")) &&
    /if \(verseKeys\.length && reviewJoins\(grade\.pct, passageInfo\.allHidden\)\)\{[^}]*versesMemorised = [^}]*\{\};\s*verseKeys\.forEach\([^\n]*\n\s*rrgGoalRelearn\(stats\.goals, verseKeys, passageInfo\.translation\);/.test(app));
  check("reviews never change with it", !/pg\.store\.r\[[^\]]*\] = |delete pg\.store/.test(page));
  check("no page counts learned verses past the plan's own rule", !/learnedFrom/.test(goals + page + rv + read("home.html")));
  check("changing a plan keeps its mock tests and its verses learned again", /g\.tests = old\.tests \|\| ""/.test(page) && /old\.again && old\.tr === g\.tr/.test(page));
}
check("a passed plan offers a new date and keeps what was learned", /plan\.status === "past"\) h \+= '<button type="button" class="primary" id="rsGoalEdit">' \+ esc\(T\("newDate"\)\)/.test(page) && /go\("#edit"\)/.test(rv) && /hash === "#edit" && pg\.goal/.test(page));
check("no line of a saved plan is styled as a warning", !/rs-status-warn/.test(cut(page, "function goalPanel(", "// ── Past ──")) && !/rv-goal-warn/.test(rv + css));
check("a far date says its year", /if \(Math\.abs\(day - rvDay\(Date\.now\(\)\)\) > 300\) o\.year = "numeric";/.test(rv));

console.log(fail ? `check-v22060: ${pass} passed, ${fail} FAILED` : `check-v22060: all ${pass} passed, ${plans} plans`);
process.exit(fail ? 1 : 0);
