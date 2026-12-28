// check-v2-plan-minutes (v2.644.0): the minutes a study plan counts (the owner, 28 Dec 2026: "5 mins a verse is good. but if it's growing to
// memorise like 3 verses, rather than 15 mins it could take 18 mins?"). Fails if:
//   · n new verses a day aren't 5, 11, 18, 26, 35, 40 … minutes, or how many fit in a day isn't the same rule turned round;
//   · the numbers stand anywhere else than in goals.js (gMinutes), or the words on the page don't follow them;
//   · a plan saved before (no `pace`) gets other days, other verses a day or another word on how it goes than it had;
//   · a plan can't be saved, or says that a day fits when it doesn't.
//   · (v2.646.0) the minutes shown are not those of an average study day.
// node tests/check-v2-plan-minutes.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), goals = read("goals.js"), page = read("review-page.js");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 300))); };
const src = goals.slice(goals.indexOf("//__GOAL_ENGINE_START__"), goals.indexOf("//__GOAL_ENGINE_END__")), make = s => new Function(s + "return { gMinutes, gFit, gCap, gPlan, gBetterEnd, gProblem, G_MINUTES, G_ROUND };")(), E = make(src);
check("1 to 11 verses: 5, 11, 18, 26, 35, 40, 46, 53, 61, 70, 75 minutes", Array.from({ length: 11 }, (_, i) => E.gMinutes(i + 1)).join() === "5,11,18,26,35,40,46,53,61,70,75" && E.gMinutes(0) === 0);
check("the minutes one can choose hold 1, 2, 3, 4, 6, 8 verses", E.G_MINUTES.map(m => m + ":" + E.gFit(m)).join() === "10:1,15:2,20:3,30:4,45:6,60:8", E.G_MINUTES.map(E.gFit));
check("one is the other turned round, up to a day and night", Array.from({ length: 1440 }, (_, m) => m + 1).every(m => { const n = E.gFit(m); return n >= 1 && (n === 1 || E.gMinutes(n) <= m) && E.gMinutes(n + 1) > m; }));
const code = goals.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
check("one place for the numbers", (code.match(/G_MIN_FIRST/g) || []).length === 4 && (code.match(/G_MIN_MORE/g) || []).length === 3 && !/PER_VERSE/.test(goals + page) && !fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== "goals.js").some(f => /minutes a verse|구절 하나에 약 5분/.test(read(f).replace(/\{m\}[^"]*/g, ""))));
check("the words take their numbers from it, for one verse, up to a round, and over it", /plan\.perDayMax < 2 \? "edMinNote1" : plan\.perDayMax <= G\.ROUND \? "edMinNote" : "edMinNoteR", \{ m: G\.MIN_FIRST, x: G\.MIN_MORE, r: G\.ROUND \}/.test(page));
check("a plan made or changed now carries the mark", /min: e\.min, pace: 1,/.test(page.slice(page.indexOf("function edGoal("), page.indexOf("function edGoal(") + 700)));
// Plans saved before: beside an engine that holds 5 minutes for every verse, as it was until v2.643.0
const old = make(src.replace("return goal.pace ? gFit(goal.min) : ", "return ")), C = [20, 29, 22, 11, 14], T = 20800, no = {}, bad = (n, g) => { (no[n] = no[n] || []).push(g); };
let n = 0, other = 0, x = 7; const rnd = k => { x = (x * 48271) % 2147483647; return x % k; };
for (let i = 0; i < 12000; i++){
  const c1 = 1 + rnd(5), c2 = c1 + rnd(6 - c1), g = { v: 1, c1, v1: 1 + rnd(4), c2, v2: 5 + rnd(25), vc: C.slice(c1 - 1, c2).join(), tr: "niv2011", end: T + 1 + rnd(60), mock: [0, 3, 7, 14, 30][rnd(5)], wd: ["0123456", "135", "6", "06", "12345"][rnd(5)], min: E.G_MINUTES[rnd(6)], made: T - rnd(12), tests: "", done: 0 };
  const keys = old.gPlan(g, T, {}).keys, l = {}; keys.slice(0, rnd(keys.length)).forEach(k => { l[k] = true; }); const a = old.gPlan(g, T, l), b = E.gPlan(g, T, l), q = E.gPlan(Object.assign({ pace: 1 }, g), T, l); n++;
  ["plan", "mockStart", "status", "perDayMax", "behind", "spare", "todayKeys"].forEach(k => { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) bad("a saved plan changed: " + k, g); });
  if (old.gBetterEnd(g, T, 30) !== E.gBetterEnd(g, T, 30)) bad("a saved plan is offered another date", g);
  if (b.perDayMax * 5 > g.min !== (b.perDayMax > E.gCap(g))) bad("a saved plan's own pace is five minutes a verse", g);
  [b, q].forEach(p => { const w = p.plan.map(d => d.d === T ? d.keys.filter(k => !l[k]).length : d.keys.length).filter(Boolean), avg = w.length ? Math.round(w.reduce((s, k) => s + E.gMinutes(k), 0) / w.length) : 0; if (p.minutesNeeded !== avg || p.perDayMax !== Math.max(0, ...w) || w.length && p.perDayMin !== Math.min(...w)) bad("the minutes shown aren't those of an average study day", g); if (p.tough && p.minutesNeeded <= g.min) bad("'more than you chose' though it isn't", g); });
  if (/onTrack|behind/.test(q.status) && q.minutesNeeded > g.min) bad("a new plan is over the chosen minutes and doesn't say so", g); if (q.status === "tight" && q.minutesNeeded > g.min && !q.tough) bad("a new plan is over and isn't marked", g);
  if (E.gProblem(Object.assign({ pace: 1 }, g), T) !== (c1 === c2 && g.v2 < g.v1 ? "passage" : "")) bad("a plan can't be saved", g);
  if (q.plan.reduce((s, d) => s + d.keys.length, 0) !== q.remaining) bad("a new plan loses verses", g);
  if (JSON.stringify(q.plan) !== JSON.stringify(b.plan)) other++;
}
Object.keys(no).forEach(k => check(k + " (" + no[k].length + "x)", false, no[k][0])); check(n + " plans, made before and now", n === 12000 && !Object.keys(no).length); check("and the new rule does plan some otherwise", other > 100, other);
console.log(`check-v2-plan-minutes: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
