// check-v2-reviews-kind (v2.616.0): Reviews, tried for six weeks by somebody who does well and somebody who doesn't (asked by the
// owner, 28 Dec 2026). Fails if:
//   · a verse learned with an account waits for the next visit to Home before it joins, or a guest's long passage comes on one day;
//   · one slip of the finger (Check on an empty box) counts as a miss, in a review or a mock test;
//   · somebody who doesn't remember sees red in a mock test, or hears the buzz at its end;
//   · a miss doesn't say how much was right, an end says "0", or a button names a page one isn't going to;
//   · Start review stands under the plan, the past or a long list; Check lies under a phone's keyboard; a pop-up opens behind the card.
// node tests/check-v2-reviews-kind.js     (what it looks like: tests/review-day.mjs)
process.env.TZ = "Australia/Sydney";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const app = read("app-common.js"), rv = read("review.js"), page = read("review-page.js"), css = read("review.css"), shells = read("shells.js");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 300))); };
const cut = (s, n) => { const i = s.indexOf("function " + n + "("); return i < 0 ? "" : s.slice(i, s.indexOf("\n}", i) + 2); };
// ── 1. A verse joins on the day it is learned, ten new ones a day ──
const join = new Function("const REVIEW_NEW_A_DAY = " + (app.match(/REVIEW_NEW_A_DAY = (\d+)/) || [])[1] + ";" + cut(app, "reviewJoin") + "return reviewJoin;")();
const E = new Function(rv.slice(rv.indexOf("//__RV_ENGINE_START__"), rv.indexOf("//__RV_ENGINE_END__")) + "return { day: rvDay, enrol: rvEnrol, spread: RV_SPREAD_PER_DAY };")();
const at = new Date(2027, 0, 4, 20).getTime(), day = E.day(at), keys = n => Array.from({ length: n }, (_, i) => (1 + (i / 20 | 0)) + ":" + (1 + i % 20)), byDay = r => Object.values(r).reduce((h, x) => (h[x.d - day] = (h[x.d - day] || 0) + 1, h), {});
let r = {}; check("five verses: all tomorrow", join(r, keys(5), "niv2011", at) === 5 && JSON.stringify(byDay(r)) === '{"1":5}', byDay(r));
check("in the version they were learned in, first box, never missed", Object.values(r).every(x => x.tr === "niv2011" && x.b === 1 && x.n === false && x.l === 0 && x.t === 0));
join(r, keys(27), "korean", at); check("more on the same day: ten a day, what was there stays", JSON.stringify(byDay(r)) === '{"1":10,"2":10,"3":7}' && r["1:1"].tr === "niv2011", byDay(r));
const old = JSON.stringify(r); check("learned again: nothing moves", join(r, keys(27), "niv1984", at + 9 * 864e5) === 0 && JSON.stringify(r) === old);
r = { "9:1": { b: 3, d: day + 1, n: false, l: 0, t: 5 } }; join(r, keys(10), "niv2011", at); check("verses under way take no new one's place", byDay(r)[1] === 11, byDay(r));
r = {}; check("odd keys and an unknown version do no harm", join(r, ["x", "1:2", null], "latin", at) === 1 && !("tr" in r["1:2"]));
for (const n of [1, 10, 11, 34]){ const a = {}, b = { v: 1, r: {} }; join(a, keys(n), null, at); E.enrol(b, keys(n), day); check("review.js gives " + n + " the same days", JSON.stringify(byDay(a)) === JSON.stringify(byDay(b.r)) && E.spread === 10, [byDay(a), byDay(b.r)]); }
check("an account's round and a guest's both use it, at the moment of the round", /if \(verseKeys\.length && reviewJoins\(grade\.pct, passageInfo\.allHidden\)\)\{[\s\S]{0,420}reviewJoin\(stats\.review = stats\.review \|\| \{\}, verseKeys, passageInfo\.translation, at\);/.test(app) && /at = Date\.now\(\), n = reviewJoin\(st\.r, verseKeys, translation, at\)/.test(cut(app, "guestReviewEnrol")));
// ── 2. One slip of the finger costs nothing ──
const empty = cut(rv, "rvEmptyBox"); check("a review asks when the box is empty, before anything is counted", /rv\.checked \|\| \(!gaveUp && rvEmptyBox\(/.test(cut(rv, "rvCheck")) && /tokeniseWords\(box\.value\)\.length\) return false/.test(empty) && /box\.focus\(\)/.test(empty));
check("a mock test too", /ts\.checked \|\| \(!gaveUp && R\.emptyBox\(/.test(cut(page, "testGrade")) && /emptyBox: rvEmptyBox/.test(rv));
// ── 3. Kind and true ──
const tg = cut(page, "testGrade"), td = cut(page, "testDone"); check("mock test: not remembering shows the verse plain, no red, no sign of danger", /gaveUp \? "rv-here" : "rv-miss"/.test(tg) && /gaveUp \? esc\(target\.map/.test(tg) && /gaveUp \? "" : icon\(/.test(tg)); check("it counts as missed all the same", /if \(ok\) ts\.pass\+\+; else ts\.missed\.push\(k\);/.test(tg));
check("the end of a mock test never buzzes", /TPSfx\.play\("finish"\)/.test(td) && !/"wrong"/.test(td));
const str = (s, k) => { const m = s.match(new RegExp("\\n  " + k + ": +\\{ en: \"([^\"]+)\", ko: \"([^\"]+)\"(?:, one: \"([^\"]+)\")?")); return m ? m.slice(1) : []; };
check("a real try that misses hears how many words were right", /tried \? rvT\("missedAgain", \{ k: grade\.correct \+ grade\.misspelt, t: grade\.total \}\)/.test(rv) && str(rv, "missedAgain").slice(0, 2).every(s => /\{k\}/.test(s) && /\{t\}/.test(s)));
check("the end: all passed, none passed and some passed each have their words, EN and KO, and no 0", /!q && !r\) return rvT\("doneAll"[\s\S]*!p && !q\) return rvT\("doneNone"[\s\S]*!p && !r\) return rvT\("doneAllQ"[\s\S]*p \? rvT\("doneP"[\s\S]*q \? rvT\("doneQ"[\s\S]*r \? rvT\("doneR"/.test(cut(rv, "rvSum")) && ["doneAll", "doneNone", "doneAllQ"].every(k => str(rv, k).length === 3 && str(rv, k).every(Boolean) && !/·|0/.test(str(rv, k).join())));
check("the button at the end names the page it goes to", /getElementById\("todayPanel"\) \? "backHome" : "backHere"/.test(cut(rv, "rvDone")) && /your verses/.test(str(rv, "backHere")[0]) && str(rv, "backHere")[1] === str(page, "tsBack")[1] && str(rv, "backHere")[0] === str(page, "tsBack")[0]);
check("how it is judged stands in the empty box, in both", /id="rvInput"[^>]*placeholder="' \+ esc\(rvT\("rule"\)\)/.test(rv) && /id="tsInput"[^>]*placeholder="' \+ esc\(R\.T\("rule"\)\)/.test(page) && str(rv, "rule").slice(0, 2).every(Boolean));
// ── 4. Where things are ──
const main = cut(page, "mainView"); check("what is for today comes first, then the chapters begun and the ways to everything else", main.indexOf("todayHTML(todayCard())") > 0 && main.indexOf("todayHTML(todayCard())") < main.indexOf("mapCard(show[0]") && main.indexOf("mapCard(show[0]") < main.indexOf("+ links"));
const html = cut(rv, "rvTodayHTML"); check("the button stands right under what it starts, before what comes next", html.indexOf("n.btn") > html.indexOf("n.big") && html.indexOf("n.btn") < html.indexOf("a.head"));
const low = (css.match(/@media \(max-height:600px\) and \(max-width:900px\)\{([\s\S]*?)\n\}/) || [])[1] || ""; check("with the keyboard up the box is lower and the line about versions waits, unless it has news", /textarea\{ height:96px; min-height:96px; \}/.test(low) && /\.rv-ver-hint:not\(\.is-news\)\{ display:none; \}/.test(low) && /classList\.toggle\("is-news", t !== was\)/.test(rv));
check("the pop-up about shells waits while a review is open", /return d\.classList\.contains\("rv-open"\);/.test(cut(shells, "busy").length ? shells.slice(shells.indexOf("function busy()"), shells.indexOf("function inRoom()")) : ""));
console.log(`check-v2-reviews-kind: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
