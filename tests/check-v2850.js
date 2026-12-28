// check-v2850 — study plan calendar estimates, catch-up days, chapter mock tests (v2.85.0).
// The owner, 23 Dec 2026, "All yes" to:
//  (2) show future reviews for verses not learned yet on the calendar (taken
//      out again in v2.633.0 with the simpler page he said yes to), and
//      mark spare days as catch-up days. Root cause of the empty 11–14 Jan
//      in his plan: the calendar drew reviews only for verses already
//      learned, and the study days after the last planned verse had no mark.
//  (5) allow a mock test one chapter at a time, with "Kept my word!" still
//      needing the whole passage.
// Fails if: a guess stands on the calendar again; catch-up days go unmarked or land on a planned, mock or non-study
// day; a chapter test completes the plan or earns the achievement; the
// chapter choice or its strings go missing in English or Korean.
// node tests/check-v2850.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function block(src, a, b){ const i = src.indexOf(a), j = i < 0 ? -1 : src.indexOf(b, i + a.length); return i >= 0 && j > i ? src.slice(i, j) : ""; }

const goalsSrc = read("goals.js"), rvSrc = read("review.js"), page = read("review-page.js"), css = read("review.css"), common = read("app-common.js");
const gx = {}; vm.createContext(gx); vm.runInContext(block(goalsSrc, "//__GOAL_ENGINE_START__", "//__GOAL_ENGINE_END__"), gx);
const rx = {}; vm.createContext(rx); vm.runInContext(block(rvSrc, "//__RV_ENGINE_START__", "//__RV_ENGINE_END__"), rx);
const px = {}; vm.createContext(px); vm.runInContext(block(page, "//__PAGE_PURE_START__", "//__PAGE_PURE_END__"), px);
check("the engines load", typeof gx.gPlan === "function" && typeof gx.gChapters === "function" && typeof rx.rvEnrol === "function" && typeof px.pgCalendar === "function");

const tr = (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(read("translations-niv2011.js"), c); return c.window.__TRANS_PARTS.niv2011; })();
const count = ch => { const c = tr.find(x => x.chapter === ch); return c.verses[c.verses.length - 1][0]; };
const vc = (a, b) => { const out = []; for (let c = a; c <= b; c++) out.push(count(c)); return out.join(","); };
const dayOf = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);

// ── 1. The owner's own plan: Revelation 1 by Fri 22 Jan, every day, 1 week of mock tests ──
const today = dayOf(2026, 12, 23), end = dayOf(2027, 1, 22);
const g = { v: 1, id: "g1", c1: 1, v1: 1, c2: 1, v2: count(1), vc: vc(1, 1), tr: "niv2011", end: end, mock: 7, wd: "0123456", min: 15, made: today, at: 0, tests: "", done: 0 };
const store = { v: 1, r: { "1:2": { b: 1, d: today + 1, n: false, l: 0, t: 0 }, "1:8": { b: 1, d: today + 2, n: true, l: 1, t: 0 } } };
const learned = { "1:2": true, "1:8": true };
const plan = gx.gPlan(g, today, learned);
check("the owner's plan: 18 verses left, one a day", plan.remaining === 18 && plan.plan.every(p => p.keys.length === 1));
const lastNew = plan.plan[plan.plan.length - 1].d;
check("the owner's plan: the last new verse lands on 9 Jan", lastNew === dayOf(2027, 1, 9));
const spareWant = []; for (let d = lastNew + 1; d < end - 7; d++) spareWant.push(d);
check("catch-up days: 10 to 14 Jan, every study day after the last new verse and before the mock tests",
  JSON.stringify(plan.spare) === JSON.stringify(spareWant) && spareWant[0] === dayOf(2027, 1, 10) && spareWant[spareWant.length - 1] === dayOf(2027, 1, 14));
const calOf = (st, pl, goal) => px.pgCalendar(today, () => "niv2011", pl, goal, rx.rvPortion(st, today).now, rx.rvAhead(st, today));
const cal = calOf(store, plan, g);
const cell = d => cal.cells[d - cal.start];
check("catch-up days are marked on the calendar", spareWant.every(d => cell(d).spare) && cal.cells.filter(c => c.spare).length === spareWant.length);
check("no catch-up mark on a planned, mock or past day", cal.cells.every(c => !c.spare || (!c.add.length && !c.mock && c.d >= today)));

// ── 2. Only what is sure (v2.633.0) ── the guesses at later reviews are gone: they looked like real ones and changed with every answer
check("every review stands on the calendar once, on the day it is asked for", cal.cells.reduce((n, c) => n + c.rv.length, 0) === 2 && cell(today + 1).rv[0].k === "1:2" && cell(today + 2).rv[0].k === "1:8");
check("no day holds a guess", cal.cells.every(c => !("est" in c) && c.rv.every(x => store.r[x.k])));
const big = { v: 1, id: "g2", c1: 1, v1: 1, c2: 22, v2: count(22), vc: vc(1, 22), tr: "niv2011", end: end, mock: 7, wd: "0123456", min: 90, made: today, at: 0 };
const bplan = gx.gPlan(big, today, {}), bcal = calOf({ v: 1, r: {} }, bplan, big);
check("no catch-up days when every study day has verses", bplan.spare.length === 0 && bcal.cells.every(c => !c.spare));
check("no catch-up days once everything is learned", gx.gPlan(g, today, Object.fromEntries(gx.gKeys(g).map(k => [k, true]))).spare.length === 0);
check("only chosen weekdays can be catch-up days", (() => { const w = Object.assign({}, g, { wd: "135" }), p = gx.gPlan(w, today, learned); return p.spare.every(d => "135".includes(String(gx.gWeekday(d)))); })());
check("the calendar still works without a plan", calOf(store, null, null).cells.every(c => !c.spare && !c.add.length));

// ── 3. Chapter mock tests ──
const three = Object.assign({}, g, { c1: 1, v1: 5, c2: 3, v2: 10, vc: vc(1, 3) });
const parts = gx.gChapters(three);
check("chapters group the passage in order", parts.map(p => p.c).join() === "1,2,3" && parts[0].keys[0] === "1:5" && parts[2].keys[parts[2].keys.length - 1] === "3:10" &&
  parts.reduce((a, p) => a + p.keys.length, 0) === gx.gKeys(three).length);
const t1 = Object.assign({}, three, { tests: "" });
gx.gAddTest(t1, end - 3, parts[1].keys.length, parts[1].keys.length, 2);
check("a chapter test with every verse passed doesn't complete the plan", !t1.done && t1.tests === (end - 3) + ":" + parts[1].keys.length + "/" + parts[1].keys.length + "@2");
gx.gAddTest(t1, end - 2, 50, 60, 0);
check("a whole test with a miss doesn't either", !t1.done);
const tot = gx.gKeys(three).length;
gx.gAddTest(t1, end - 1, tot, tot);
check("only the whole passage, every verse passed, completes it", t1.done === end - 1);
check("tests read back with their chapter (0 = whole)", JSON.stringify(gx.gTests(t1).map(t => t.c)) === "[2,0,0]");
check("older records without a chapter still read", JSON.stringify(gx.gTests({ tests: "100:3/4" })) === JSON.stringify([{ d: 100, p: 3, t: 4, c: 0 }]));

// ── 4. The page ──
const open = block(page, "function openTest(){", "\nfunction testVerse(");
check("the test sheet offers the whole passage and each chapter when there are two or more", /parts\.length > 1/.test(open) && /id="tsPart"/.test(open) && /value="0">/.test(open) && /tsChap/.test(open));
check("the whole passage is the default", /ch: 0/.test(open));
const done = block(page, "function testDone(){", "\n// ── Boot");
check("the result records the chapter", /G\.addTest\(g, today, ts\.pass, ts\.keys\.length, ts\.ch\)/.test(done));
check("the achievement and 'plan completed' need the whole passage", /var kept = all && !ts\.ch, whole = /.test(done) && /if \(kept && whole && RRG\.user && RRG\.unlockAchievement\) RRG\.unlockAchievement\("goal_kept"\)/.test(done) && !/if \(all && RRG\.user/.test(done));
check("chapter tests show as chapter lines in the list", /t\.c \? T\("testLineCh"/.test(page));
check("catch-up days are drawn and named, guesses are not", !/rs-m-est|rs-k-est|rs-chip-est/.test(page + css) && /rs-spareday/.test(page) && /rs-k-spare/.test(page));
check("catch-up days can be tapped", /!!c\.spare/.test(block(page, "function dayHas(", "\n}")));
check("the calendar asks review.js what today and each day after it bring", /pgCalendar\(pg\.today, trOf, [\s\S]{0,120}R\.portion\(pg\.store, pg\.today\)[\s\S]{0,80}R\.ahead\(pg\.store, pg\.today\)/.test(page));
check("catch-up days have their own look", /\.rs-spareday\{[^}]*radial-gradient/.test(css) && /\.rs-k-spare\{/.test(css));

// ── 5. English and Korean ──
const S = block(page, "var S = {", "\n};");
["keySpare", "daySpareP", "dayMockCh", "tsWhat", "tsWhole", "tsChap", "tsWholeNote", "tsChNote", "tsScoreCh", "tsChPass", "testLineCh"].forEach(k => {
  const m = new RegExp("\\n  " + k + ":\\s*\\{ en: \"([^\"]+)\", ko: \"([^\"]+)\"").exec(S);
  check(k + ": English and Korean", !!m && m[1].length > 2 && /[가-힣]/.test(m[2]));
});
const row = k => new RegExp("\\n  " + k + ":\\s*\\{ en: \"([^\"]+)\", ko: \"([^\"]+)\"").exec(S) || ["", "", ""];
check("placeholders match between English and Korean", ["tsWhole", "tsChap", "tsScoreCh", "tsChPass", "testLineCh"].every(k => {
  const r = row(k), ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
  return ph(r[1]) === ph(r[2]);
}));
check("the achievement's how-to says whole passage, in one test (EN and KO)",
  /"ach\.goal_kept\.howto": \{ en: "Pass every verse of a study plan's whole passage in one mock test, with at least one whole chapter in it\.", ko: "[^"]*본문 전체[^"]*한 번[^"]*" \}/.test(common));
check("chapter notes name the achievement as on its badge", /Kept my word!/.test(row("tsChNote")[1]) && /내 말을 지켰도다!/.test(row("tsChNote")[2]));

// ── 6. Version ──
const ver = (/review-page\.js\?v=([\d.]+)/.exec(read("review.html")) || [])[1];
check("review.html loads the new page script (v2.85 or later)", !!ver && ver.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0) >= 2085000);

console.log((fail ? "FAILED " : "OK ") + "check-v2850: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
