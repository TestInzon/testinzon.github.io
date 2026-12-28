// check-v2-realtry (v2.459.0): in Reviews only a real try pays shells (asked of the owner, 26 Dec 2026: "Should "I don't know" in
// Reviews stop paying shells?", a thumbs-up). Ten times "I don't remember" had paid up to 30 a day without a word typed. Fails if:
//   · that button, an empty box or a word or two pays; or somebody who tried and got it wrong gets nothing;
//   · somebody who is stuck loses the row of days, the blue ring or the verse's place, or sees red or hears a buzz;
//   · the words about shells and the handbook say something else, in English or Korean.   node tests/check-v2-realtry.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), review = read("review.js"), shells = read("shells.js"), book = read("handbook-book.js");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 300))); };
// ── What a sitting pays ──
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore;
const D = 20813, T = D * 864e5 + 36e5 * 12, at = d => ({ day: d, now: T + (d - D) * 864e5, stamp: T + (d - D) * 864e5, cap: 1 }), old = () => ({ purse: { earned: 100, spent: 0, today: 0, dayAt: 1 }, born: 1, told: 1 });
const go = (h, ev, d) => { const r = C.apply(h, Object.assign({ type: "review" }, ev), at(d)); return r ? { h: r.h, got: r.got, parts: r.parts.map(p => p.k) } : { h, got: 0, none: 1, parts: [] }; };
let r = go(old(), { n: 0, seen: 10, all: true, next: D + 1 }, D); check("ten times I don't remember pays nothing", r.got === 0 && !r.parts.length, r);
check("the day counts all the same: the row goes on, the ring is there", !r.none && r.h.rev && r.h.rev.d === D && r.h.rev.n === 1 && (r.h.week || {})[D] === 2, r.h);
check("it doesn't double the day's gift", !(r.h.day && r.h.day.done), r.h.day);
r = go(old(), { n: 4, seen: 10, all: true, next: D + 1 }, D); check("four tries of ten pay for four", r.got === 4 * C.P.review, r); check("and finish the day like ten", r.h.rev.n === 1 && r.h.day.done === 1);
check("one try closed half way pays for one", go(old(), { n: 1, seen: 3, all: false }, D).got === C.P.review); check("nothing tried, closed half way: nothing", go(old(), { n: 0, seen: 3, all: false }, D).none);
let h = old(); for (let d = 0; d < 5; d++) h = go(h, { n: 5, seen: 5, all: true, next: D + d + 1 }, D + d).h; const row = h.rev.n;
let stuck = go(h, { n: 0, seen: 6, all: true, next: D + 6 }, D + 5), after = go(stuck.h, { n: 5, seen: 5, all: true, next: D + 7 }, D + 6); check("a day of not remembering keeps the row of days", stuck.got === 0 && stuck.h.rev.n === row + 1 && after.h.rev.n === row + 2 && after.got === 5 * C.P.review + row + 1, [row, stuck.got, stuck.h.rev, after.got]);
r = go(h, { n: 2, seen: 2, all: false }, D + 5); r = go(r.h, { n: 0, seen: 3, all: true, next: D + 6 }, D + 5); check("tried earlier today, stuck on the rest: the row's extra is paid", r.got === row, r); check("sent by a page from before the update: as it was", go(old(), { n: 3, all: true, next: D + 1 }, D).got === 3 * C.P.review);
// ── What a real try is ──
const cut = n => { const i = review.indexOf("function " + n + "("); return review.slice(i, review.indexOf("\n}\n", i) + 2); }, tried = new Function(cut("rvTried") + "return rvTried;")(), g = (...m) => ({ total: m.length, marks: m.map(s => ({ status: s })) }), m = (n, s) => Array(n).fill(s);
check("nothing typed, one word, two words: no try", !tried(g(...m(20, "missed"))) && !tried(g("correct", ...m(19, "missed"))) && !tried(g("correct", "correct", ...m(18, "wrong")))); check("three words are one, a slip counts as right", tried(g("correct", "misspelt", "correct", ...m(17, "missed"))));
check("a very short verse: half of it", tried(g("correct", "correct", "missed", "missed")) && !tried(g("correct", "missed", "missed", "missed"))); check("nothing to grade: no", !tried(null) && !tried({ total: 0, marks: [] }));
const grade = cut("rvGrade"), pay = cut("rvPay"); check("only a try is counted for shells, never the button", /tried = !gaveUp && \(ok \|\| rvTried\(grade\)\)/.test(grade) && /if \(tried\) rv\.tried\+\+;/.test(grade) && /n = rv\.tried - rv\.paid/.test(pay) && /seen: seen/.test(pay));
check("a new sitting starts from nothing", /rv\.tried = 0; rv\.paid = 0; rv\.told = 0;/.test(review));
// v2.461.0: Home's "+20" stayed after a sitting that had already brought 2 of them, until the page was opened again
const start = cut("rvWorthAgain"); check("Home's number beside Start follows the shells as they come in", /TPShells\.onChange\(rvWorthAgain\)/.test(cut("rvBoot")) && /rvWorth\(rvPortion\(/.test(start) && /was\.outerHTML = now/.test(start) && /rvWorth\(c\.due\)/.test(cut("rvPaint")));
// ── Nobody is told off ──
check("not remembering: no buzz, no red, the verse plain", /ok \? "correct" : gaveUp \|\| near \|\| second \? "flick" : "wrong"/.test(grade) && /gaveUp \|\| second \? "rv-here" : "rv-miss"/.test(grade) && /gaveUp \? esc\(j\.target\.map/.test(grade) && /\.rv-here\{ color:inherit; \}/.test(read("review.css")));
// ── Words ──
const say = shells.match(/h2n: \{ en: "([^"]+)", ko: "([^"]+)" \}/); check("How shells work says that trying is what pays, EN and KO", !!say && /verse you try to type/.test(say[1]) && /기억해서 써 본 구절/.test(say[2]), say && say.slice(1));
const miss = book.slice(book.indexOf('"If you miss it"')).split("\n")[0], label = review.match(/dontKnow: +\{ en: "([^"]+)", ko: "([^"]+)" \}/); check("the handbook says it too, with the button's own name", miss.includes("Trying earns shells") && miss.includes(label[1]) && miss.includes("써 보면 조가비를 받아요") && miss.includes(label[2]), miss);
console.log(`check-v2-realtry: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
