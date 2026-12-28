// check-v2-tough (v2.646.0): a study plan that will be tough says so first (the owner, 28 Dec 2026: "I think it needs to be more emphasised when
// the user's plan is unrealistic so the user can be aware their current plan will be tough (though not impossible)"). Fails if:
//   · a plan that needs over a quarter more minutes than chosen has no box, or a plan that fits has one, or "very" isn't more than double;
//   · the box isn't first, or leaves out one of its two numbers, or the summary under it says the minutes again;
//   · a way out in it (skip, date, minutes, every day) leaves the plan tough, or Undo doesn't bring back what was there;
//   · it keeps anybody from saving, is red, can't be read (4.5 to 1, light and dark), or is told by its colour alone;
//   · verses a day, minutes and days don't agree: 71 verses over 17 days are "4 or 5", about 28 minutes.
// node tests/check-v2-tough.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), goals = read("goals.js"), page = read("review-page.js"), css = read("review.css");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error("not found: " + a); return s.slice(i, j); };
const V = { lang: "en" }; vm.createContext(V);
vm.runInContext(cut(goals, "//__GOAL_ENGINE_START__", "//__GOAL_ENGINE_END__") + cut(goals, "var TPGoals = {", "if (typeof window") + "\nvar G = TPGoals, D = {};" +
  "\nvar R = { fmtDay: function(d){ return 'D' + d; }, esc: function(s){ return String(s); }, goalPassage: function(){ return 'P'; }, verName: function(){ return 'V'; }, VERSIONS: ['niv2011'], day: Date.now };" +
  cut(page, "var S = {", "function L(){") + "function L(){ return lang; }" + cut(page, "function T(key", "var R = null") + "function esc(s){ return R.esc(s); } function icon(n){ return '<i>' + n + '</i>'; } function planHow(){ return ''; } function chips(){ return ''; } function chip(){ return ''; } function trOf(){ return ''; }" +
  cut(page, "function minText(", "\n") + "\n" + cut(page, "function timeText(", "\n") + "\n" + cut(page, "function aDay(", "\n") + "\n" + cut(page, "function edBetterDay(", "\n}\n") + "\n}\nvar pg = {}, drawn = 0; function drawEditor(){ drawn++; } function $(){ return null; }" + cut(page, "function edMoveBtn(", "// What the player can do about it"), V);
const C = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21], T = 20815;   // T: a Monday
const box = (g, had) => { V.g = g; V.had = had; return vm.runInContext("PL = G.plan(g, pg.today, G.learned(g, pg.store)); [PL, edToughBox(g, PL, had), edPlanText(g, PL, had)]", V); };
const ed = (g) => ({ c1: g.c1, v1: g.v1, c2: g.c2, v2: g.v2, tr: g.tr, end: g.end, mock: g.mock, wd: g.wd, min: g.min, again: !!g.again, undo: null, hand: {} });
// The limits, and the plan in the owner's picture: 71 verses, 17 study days, 15 minutes
V.pg = { today: T, store: { r: {} }, ed: {} };
const tough = V.gTough;
check("18 minutes for 15 is a little over, 19 is tough, 30 still is, 31 is very tough", [15, 16, 18, 19, 30, 31].map(n => tough(n, 15)).join() === "0,1,1,2,2,3");
const own = { v: 1, id: "g", c1: 1, v1: 1, c2: 3, v2: 22, vc: "20,29,22", tr: "niv2011", end: T + 38 + 7, mock: 7, wd: "135", min: 15, pace: 1, made: T, tests: "", done: 0 };
V.pg.ed = ed(own); let [p, b, t] = box(own, []);
check("71 verses over 17 study days: 4 or 5 a day, about 28 minutes, tough", p.plan.length === 17 && p.perDayMin === 4 && p.perDayMax === 5 && p.minutesNeeded === 28 && p.tough === 2, [p.plan.length, p.perDayMin, p.perDayMax, p.minutesNeeded, p.tough]);
check("the box: heading, both numbers, three ways, then the summary without the minutes", /This plan will be tough/.test(b) && /28 minutes a day/.test(b) && /15 minutes a day/.test(b) && (b.match(/data-ease=/g) || []).length === 3 && /Over 17 study days, 4 or 5 new a day\./.test(t) && !/minutes/.test(t), [b, t]);
// Many plans
let n = 0, ways = {}, seen = {}, x = 11; const no = {}, bad = (k, o) => { (no[k] = no[k] || []).push(o); }, rnd = k => { x = (x * 48271) % 2147483647; return x % k; }, hole = /\{\w+\}|undefined|NaN|null|Infinity/;
for (let i = 0; i < 6000; i++){
  const c1 = 1 + rnd(22), c2 = Math.min(22, c1 + rnd(4)), end = T + 1 + rnd(90), min = [10, 15, 20, 30, 45, 60][rnd(6)], g = { v: 1, id: "g", c1, v1: 1, c2, v2: C[c2 - 1], vc: C.slice(c1 - 1, c2).join(), tr: "niv2011", end, mock: [0, 3, 7, 14][rnd(4)], wd: ["0123456", "135", "6", "06", "12345"][rnd(5)], min, pace: 1, made: T, tests: "", done: 0 };
  const keys = V.gKeys(g), had = keys.filter((k, j) => rnd(3) === 0 && j < 30 && i % 2), r = {}; had.forEach(k => { r[k] = { n: 0 }; }); if (had.length && i % 4 === 1){ g.again = 1; g.re = ""; }
  V.lang = i % 3 ? "en" : "ko"; V.pg = { today: T, store: { r }, ed: ed(g) }; const [p, b, t] = box(g, had), need = p.minutesNeeded, o = [g.vc, g.end - T, g.wd, min, need, p.tough]; n++; seen[p.tough] = (seen[p.tough] || 0) + 1;
  if (hole.test(b + t)) bad("words with a hole in them", [b, t]);
  if ((need > min * 1.25) !== /rs-tough/.test(b) || (need > min * 2) !== /rs-very/.test(b)) bad("a box without need, or none where the plan is over", o);
  if (p.remaining && Math.abs(p.plan.reduce((s, d) => s + V.gMinutes(d.keys.length), 0) / p.plan.length - need) > .5) bad("the minutes aren't the average of the days", o);
  if (!b) continue;
  if (!/<i>warn|<i>wave/.test(b) || !/rs-tough-h/.test(b)) bad("told by its colour alone", b);
  if ((b.match(/<dd>/g) || []).length !== 2 || t.includes(vm.runInContext("timeText(" + need + ")", V) + ")")) bad("both numbers in the box and the minutes not said twice", [b, t]);
  const list = [...b.matchAll(/data-ease="(\w+)" data-v="(\w+)"/g)]; if (!list.length || list.length > 3) bad("no way out, or too many", o);
  list.forEach(([, k, v]) => {
    ways[k] = (ways[k] || 0) + 1; const e = V.pg.ed = ed(g), was = JSON.stringify(e); V.a = [k, v]; vm.runInContext("edTake(a[0], a[1])", V);
    const h = Object.assign({}, g, { end: e.end, wd: e.wd, min: e.min }); if (!e.again){ delete h.again; delete h.re; } const [q, c] = box(h, had);
    if (q.tough || !/rs-eased/.test(c) || !/edUndo/.test(c) || hole.test(c)) bad("a way out leaves the plan tough or says nothing: " + k, [o, v, q.tough, c]);
    e.mock++; if (box(h, had)[1]) bad("Undo stays after somebody changed something else", o); e.mock--;
    Object.assign(e, e.undo.was); e.undo = null; if (JSON.stringify(e) !== was) bad("Undo doesn't bring back what was there: " + k, [was, e]);
  });
}
Object.keys(no).forEach(k => check(k + " (" + no[k].length + "x)", false, no[k][0]));
check(n + " plans, of every kind, and every way out used", n === 6000 && [0, 1, 2, 3].every(k => seen[k] > 40) && ["Skip", "End", "Min", "Wd"].every(k => ways[k] > 20), [seen, ways]);
// The page
check("the box stands before the summary and is read aloud", /<div id="edTough" aria-live="polite"><\/div>' \+\s*'<div class="rs-ed-plan">/.test(page));
const save = cut(page, "function edSave(", "\n}\n"), prev = cut(page, "function edPreview(", "\n}\n");
check("saving a tough plan asks nothing more", !/tough|confirm/i.test(save) && (prev.match(/disabled/g) || []).length === 1 && /save\.disabled = !!pb/.test(prev));
check("a saved tough plan keeps a sign on its own page, not on the Today card", /rs-status-tough/.test(cut(page, "function goalPanel(", "\n}\n")) && !/tough/i.test(read("review.js").replace(/\/\/.*$/gm, "")));
const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, con = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((x, y) => y - x); return (p + .05) / (q + .05); };
const looks = [...css.matchAll(/--t-bg:(#\w{6}); --t-line:#\w{6}; --t-ink:(#\w{6})/g)];
check("its words can be read, light and dark, and it isn't red", looks.length === 4 && looks.every(m => con(m[1], m[2]) >= 4.5) && !/rs-tough[^{]*\{[^}]*--(red|danger)/.test(css), looks.map(m => con(m[1], m[2])));
console.log(`check-v2-tough: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
