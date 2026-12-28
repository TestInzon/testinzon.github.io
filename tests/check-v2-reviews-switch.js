// check-v2-reviews-switch (v2.650.0): learned verses come back, or only the study plan is there, and that is the player's choice (the owner,
// 28 Dec 2026: "Add ability to toggle the dynamic planner (the verses that are kept after fast & victorious rounds) or if they want to have just the
// planned studies. if they toggle off, allow briefly appearing and disappearing Undo button. Can also be toggled on somewhere. And if they have no
// dynamic planner or study plan, then the create study plan can just be appended to the right of Origin's "Open Origin" button"). Fails if:
//   · off, a review is asked for, announced on a result, or counted by the bell; or a learned verse isn't kept any more;
//   · off, Home's card holds anything but the plan, or is there without one, or the way to a plan isn't the last one beside Open Origin;
//   · it can be switched off with no way back: the switch on Your verses and in Settings, Undo, and a line that says reviews are off;
//   · Undo has a clock of its own again (one in review.js for the garage and reviews), or stays, or goes while somebody holds it;
//   · the choice isn't the account's, or a word is missing in English or Korean.
// node tests/check-v2-reviews-switch.js
process.env.TZ = "Australia/Sydney";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const rv = read("review.js"), page = read("review-page.js"), goals = read("goals.js"), app = read("app-common.js"), home = read("home.html"), set = read("settings.html"), bell = read("bell.js"), room = read("home-room.js"), book = read("handbook-book.js"), css = read("home.css") + read("review.css");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error("not found: " + a); return s.slice(i, j); }, { body } = require("../tools/handbook.js");
const word = k => { const m = new RegExp('"' + k.replace(".", "\\.") + '": +(\\{.*\\}),').exec(app); return m ? vm.runInNewContext("(" + m[1] + ")") : {}; };
const V = { window: {}, lang: "en" }; V.RRG = { ic: () => "", t: k => word(k)[V.lang] }; vm.createContext(V);
vm.runInContext("var esc = function(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };" + cut(rv, "//__RV_ENGINE_START__", "//__RV_ENGINE_END__") +
  cut(goals, "//__GOAL_ENGINE_START__", "//__GOAL_ENGINE_END__") + cut(goals, "var TPGoals = {", "if (typeof window") + "\nwindow.TPGoals = TPGoals; var rv = {};" +
  cut(rv, "var RV_STR = {", "function rvLang(") + "function rvLang(){ return lang; }" + cut(rv, "function rvT(", "var RV_FILES") + cut(rv, "function rvTranslation(", "function rvLoadText(") +
  "\nfunction rvIc(){ return ''; }" + cut(rv, "var RV_AWAY = 7", "// ── Reviews on or off") + cut(rv, "var RV_CHEVRON", "// ── The review sheet ──"), V);
const D = V.rvDay(new Date(2027, 0, 4, 9).getTime()), at = d => V.rvDayToDate(d).getTime() + 9 * 36e5, all = V.RV_VERSES.flatMap((n, i) => Array.from({ length: n }, (_, v) => (i + 1) + ":" + (v + 1)));
const many = (n, f) => ({ v: 1, r: Object.fromEntries(all.slice(0, n).map((k, i) => [k, Object.assign({ b: 1, d: D, n: false, l: 0, t: 0, tr: "niv2011" }, f(i))])) });
const plan = o => Object.assign({ v: 1, id: "g", c1: 3, v1: 1, c2: 3, v2: 22, vc: "22", tr: "niv2011", end: D + 20, mock: 7, wd: "0123456", min: 15, made: D, at: 0, tests: "", done: 0 }, o);
const known = o => ({ v: 1, r: Object.fromEntries(Array.from({ length: 22 }, (_, i) => ["3:" + (i + 1), Object.assign({ b: 1, d: D, t: 0, tr: "niv2011" }, o)])) }), none = { v: 1, r: {} };

// ── 1. Off: only the plan ──
const S = { "nothing learned": [none, null, "on"], "340 waiting, no plan": [many(340, () => ({ d: D - 30 })), null, "on"], "five wait, a plan": [many(5, () => ({})), plan(), "learn"], "a plan alone": [none, plan(), "learn"],
  "mock tests": [known({ t: at(D - 2) }), plan({ end: D + 3 }), "test"], "not a study day": [many(5, () => ({})), plan({ wd: String((new Date(at(D)).getDay() + 1) % 7) }), ""] };
for (const lang of ["en", "ko"]) for (const [n, [store, goal, act]] of Object.entries(S)){
  V.lang = lang; const c = { store, goal, today: D, off: true }, now = V.rvNow(c), h = V.rvTodayHTML(c), text = h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "), a = lang + ", off, " + n;
  check(a + ": what to do", now.act === act && !!now.big, [now.act, now.big]);
  check(a + ": no review is asked for or started", !/data-act="(review|more|another|first)"/.test(h) && !/from memory|기억해서/.test(now.act === "test" ? "" : text), text);
  check(a + ": words with no hole, no icon that switches off again", !/\{\w+\}|undefined|NaN|null/.test(text) && !/td-off/.test(h), text);
}
for (const lang of ["en", "ko"]){ V.lang = lang; const h = V.rvTodayHTML({ store: none, goal: null, today: D });
  check(lang + ", on: a newcomer sees Learn your first verse, and the icon says what it does", /data-act="first"/.test(h) && h.includes('data-act="off" data-hint="rv.backHint" aria-label="' + word("rv.backOff")[lang] + '"'), h); }
check("on Your verses the card has no icon, the switch is there", !/td-off/.test(V.rvTodayHTML({ store: none, goal: null, today: D, bare: true })));
V.lang = "en"; const off = V.rvNow({ store: S["340 waiting, no plan"][0], goal: null, today: D, off: true }); check("off, it says so, that verses are kept, about how many a day, and no pile", off.big === "Reviews are off" && /still kept/.test(off.sub) && off.sub.includes(" " + V.RV_PORTION + " a day") && !/340/.test(off.sub), off);
let was = JSON.stringify(S["five wait, a plan"][0]); V.rvTodayHTML({ store: S["five wait, a plan"][0], goal: plan(), today: D, off: true }); check("nothing learned is touched", was === JSON.stringify(S["five wait, a plan"][0]));

// ── 2. The choice is the account's; a round goes on being kept, and says nothing ──
check("the choice is a setting of the account, on when never chosen", /return rrgPrefGet\("reviews", true\) !== false;/.test(body("app-common.js", "reviewsOn")) && /rrgPrefSet\("reviews", !!on\)/.test(app) && /rrgWatchPref\("reviews",/.test(app) && /"reviews"/.test(read("tests/check-v22000.js")));
check("a verse is kept whether reviews are on or off", !/reviewsOn/.test(body("app-common.js", "reviewJoin") + body("app-common.js", "guestVerseAdd") + body("app-common.js", "rrgSaveGame") + body("app-common.js", "reviewJoins")));
for (const on of [true, false]){ let told = 0; new Function("reviewsOn", "document", "CustomEvent", body("app-common.js", "reviewTell") + "reviewTell(3, 1);")(() => on, { dispatchEvent(){ told++; } }, function(){}); check("a result says verses were added only while they come back: " + (on ? "on" : "off"), told === (on ? 1 : 0)); }
check("the bell doesn't count them while off, and follows at once", /read\("tp_acct_reviews"\) === false\) due = 0;/.test(bell) && /"tp-reviews-change", function\(\)\{ paint\(\); \}/.test(bell));
check("the page's lists and calendar too", /now = off \? \[\] : R\.portion/.test(page) && /wait = off \? \[\] :/.test(page) && /pgCalendar\(pg\.today, trOf, plan, pg\.goal, R\.off\(\) \? \[\] : [^;]*, R\.off\(\) \? \{\} : /.test(page) && /off: R\.off\(\)/.test(page));

// ── 3. Home without the card ──
const paint = cut(rv, "function rvPaint(", "\n}\n"), cta = /<div class="tile-cta">(<a class="tile-main" href="origin\.html">.*?)<\/div>/.exec(home);
check("no plan and off: no card", /none = c\.off && !c\.goal;\s*rvBare\(none\);\s*if \(none\)\{ panel\.classList\.add\("hidden"\)/.test(paint) && /\.no-today #todayPanel\{ display:none; \}/.test(css), paint);
check("the way to a plan is the last one beside Open Origin, and only then", !!cta && /<\/a><a class="tile-plan" href="review\.html#new"><span data-i18n="rv\.planMake">Make a study plan<\/span><\/a>$/.test(cta[1]) && /\.tile-plan\{ display:none; \}/.test(css) && /\.no-today \.tile-plan\{ display:inline-flex;/.test(css));
check("Home knows it before the first picture, so nothing jumps", home.indexOf('localStorage.getItem("tp_home_bare")') > 0 && home.indexOf('localStorage.getItem("tp_home_bare")') < home.indexOf('<script src="review.js') && /localStorage\.setItem\("tp_home_bare", "1"\)/.test(rv));

// ── 4. The way back ──
check("a switch on Your verses, on every visit", /howPanel\(\) : ''\) \+ backPanel\(\) \+ '<\/div>'/.test(page) && /data-rv-back/.test(cut(page, "function backPanel(", "\n")) && /\.onchange = function\(\)\{ R\.switchTo\(this\.checked\); \}/.test(page));
check("a switch in Settings, and it follows the others", /id="setReviews"/.test(set) && /reviewsSet\(\$\("setReviews"\)\.checked\)/.test(set) && /addEventListener\("tp-reviews-change", renderReviews\)/.test(set));
check("Undo after every switching off, gone after switching on", /reviewsSet\(on\); if \(!on\) rvUndo\(\); else if \(rvGone\) rvGone\(\);/.test(rv) && /b\.onclick = function\(\)\{ rvSwitch\(true\); \}/.test(rv));
check("one clock for every Undo", /TPUndo\.wait\(/.test(room) && !/STAY|MOST/.test(room) && (rv.match(/\b6000\b/g) || []).length === 1 && !/\b(6000|20000)\b/.test(room));
const run = held => { let t = 0, f, over = 0, stopped = 0; const wait = new Function("performance", "setInterval", "clearInterval", "document", cut(rv, "var RV_STAY =", "function rvUndo(") + "return rvWaitUndo;")({ now: () => t }, g => { f = g; return 1; }, () => { stopped = 1; }, { hidden: false });
  wait({ matches: () => held(t) }, { matches: () => false }, () => { over = t; }); while (!stopped && t < 60000){ t += 100; f(); } return over; };
check("Undo goes after six seconds, later while held, after twenty at most", run(() => false) === 6000 && run(t => t < 4000) > 9500 && run(() => true) > 20000 && run(() => true) < 20300, [run(() => false), run(t => t < 4000), run(() => true)]);

// ── 5. Words ──
["rv.back", "rv.backSub", "rv.backOff", "rv.backHint", "rv.backGone", "rv.backWhere", "rv.planMake"].forEach(k => { const w = word(k); check(k + " in English and Korean", !!w.en && /[가-힣]/.test(w.ko || "") && !/planner|플래너|dynamic/i.test(w.en + w.ko), w); });
check("the page is called the same where Undo sends people", word("rv.backWhere").en.includes("Your verses") && word("rv.backWhere").ko.includes("내 구절"));
check("the handbook tells it, with the switch's own name", book.includes("“" + word("rv.back").en + "”") && book.includes("‘" + word("rv.back").ko + "’") && /What you learned is kept/.test(book));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
