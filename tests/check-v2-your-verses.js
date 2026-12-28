// check-v2-your-verses (v2.633.0): the simpler Today card and the page "Your verses" (asked by the owner, 28 Dec 2026: "less brain
// needed to understand it", "I also find Review UX UI is hard to understand"). Fails if:
//   · the card says more than one thing to do now, a state has no words, or its button says something else than the line above it;
//   · somebody is told that much waits (a number of verses left over), or is asked for more than ten at a time;
//   · the next days hold more than ten verses, lose one, or show a verse twice;
//   · a way to something the page had is gone (mock test, plan, calendar, past reviews, words missed in Stamp, the badge), or an old address;
//   · the page has two names, in English or Korean, or Home, the menu, the handbook and the achievements don't agree.
// node tests/check-v2-your-verses.js
process.env.TZ = "Australia/Sydney";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const rv = read("review.js"), page = read("review-page.js"), goals = read("goals.js"), app = read("app-common.js"), home = read("home.html"), book = read("handbook-book.js"), html = read("review.html"), css = read("review.css");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); return i >= 0 && j > i ? s.slice(i, j) : ""; };
const V = { window: {}, RRG: { ic: () => "", t: k => k }, lang: "en" }; vm.createContext(V);
vm.runInContext("var esc = function(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };" + cut(rv, "//__RV_ENGINE_START__", "//__RV_ENGINE_END__") +
  cut(goals, "//__GOAL_ENGINE_START__", "//__GOAL_ENGINE_END__") + cut(goals, "var TPGoals = {", "if (typeof window") + "\nwindow.TPGoals = TPGoals; var rv = {};" +
  cut(rv, "var RV_STR = {", "function rvLang(") + "function rvLang(){ return lang; }" + cut(rv, "function rvT(", "var RV_FILES") + cut(rv, "function rvTranslation(", "function rvLoadText(") +
  "\nfunction rvIc(){ return ''; }" + cut(rv, "var RV_AWAY = 7", "function rvPaint(") + cut(rv, "var RV_CHEVRON", "// ── The review sheet ──"), V);
const D = V.rvDay(new Date(2027, 0, 4, 9).getTime()), at = d => V.rvDayToDate(d).getTime() + 9 * 36e5, all = V.RV_VERSES.flatMap((n, i) => Array.from({ length: n }, (_, v) => (i + 1) + ":" + (v + 1)));
const many = (n, f) => ({ v: 1, r: Object.fromEntries(all.slice(0, n).map((k, i) => [k, Object.assign({ b: 1, d: D, n: false, l: 0, t: 0, tr: "niv2011" }, f(i))])) });
const plan = o => Object.assign({ v: 1, id: "g", c1: 3, v1: 1, c2: 3, v2: 22, vc: "22", tr: "niv2011", end: D + 20, mock: 7, wd: "0123456", min: 15, made: D, at: 0, tests: "", done: 0 }, o);
// ── 1. One thing to do, in every state, EN and KO ──
const S = {
  "first visit": [{ v: 1, r: {} }, null, "first"], "first visit with a plan": [{ v: 1, r: {} }, plan(), "learn"],
  "one waits": [many(5, i => ({ d: i ? D + 2 : D })), null, "review"], "five wait": [many(5, () => ({})), null, "review"], "340 wait": [many(340, () => ({ d: D - 30 })), null, "review"],
  "back after a month": [many(40, () => ({ d: D - 20, t: at(D - 30) })), null, "review"], "ten done, more wait": [many(40, i => i < 10 ? { t: at(D), d: D + 3, b: 2 } : { d: D - 9, t: at(D - 20) }), null, "more"],
  "all done": [many(5, () => ({ t: at(D), d: D + 3, b: 2 })), null, "another"], "learned today": [many(5, () => ({ d: D + 1 })), null, "another"], "nothing today": [many(5, () => ({ d: D + 2 })), null, "another"],
  "the whole book known": [many(404, i => ({ d: D + 1 + i % 30, t: at(D - 1), b: 4 })), null, ""], "plan, five wait": [many(5, () => ({})), plan(), "review"],
  "plan, new verses": [many(5, () => ({ d: D + 2 })), plan(), "learn"], "mock test days": [{ v: 1, r: Object.fromEntries(Array.from({ length: 22 }, (_, i) => ["3:" + (i + 1), { b: 3, d: D + 5, t: at(D - 2) }])) }, plan({ end: D + 3 }), "test"],
  "the plan's date with gaps": [many(5, () => ({ d: D + 2 })), plan({ end: D, made: D - 9 }), "test"], "plan passed": [many(5, () => ({ d: D + 2 })), plan({ end: D - 2, made: D - 9 }), "another"],
  "plan completed": [many(5, () => ({ d: D + 2 })), plan({ done: D - 1 }), "another"]
};
for (const lang of ["en", "ko"]) for (const [n, [store, goal, act]] of Object.entries(S)){
  V.lang = lang; const c = { store, goal, today: D }, now = V.rvNow(c), h = V.rvTodayHTML(c), text = h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "), at1 = lang + ", " + n;
  check(at1 + ": what to do", now.act === act, [now.act, now.big]);
  check(at1 + ": words with no hole, nothing told twice", !!now.big && !/\{\w+\}|undefined|NaN|null/.test(text) && (lang === "en" ? !/[가-힣]/.test(text) : !/[A-Za-z]{3,}/.test(text.replace(/NIV/g, ""))), text);
  check(at1 + ": one main button at most, two buttons at most", (h.match(/ primary"/g) || []).length <= 1 && (h.replace(/<button[^>]*class="td-off"/g, "").match(/<button/g) || []).length <= 2);   // not counted: the small icon that switches reviews off
  check(at1 + ": never how many are left over, never more than ten asked for", !/\b(3[0-9]|29|330|340)\b/.test(text.replace(/\d+ (of|개 중)|\d+:\d+(–\d+)?|\d+일|\w+ \d+ \w+/g, "")) && (now.act !== "review" || V.rvPortion(store, D).now.length <= 13), text);
}
V.lang = "en"; const say = n => V.rvNow({ store: S[n][0], goal: S[n][1], today: D });
check("one verse is one verse", say("one waits").big === "Type 1 verse from memory"); check("after a month away: welcome back, and the others can wait", /^Welcome back! Type 10 verses/.test(say("back after a month").big) && /others can wait/.test(say("back after a month").sub));
check("learned a moment ago: done, not 'nothing to type'", say("learned today").big === "Done for today" && /You learned 5 new verses\. They come back tomorrow/.test(say("learned today").sub) && say("nothing today").big === "Nothing to type today");
check("a first visit offers a short verse that exists, and a plan", V.RV_VERSES[+V.RV_FIRST.split(":")[0] - 1] >= +V.RV_FIRST.split(":")[1] && /data-act="newplan"/.test(V.rvTodayHTML({ store: { v: 1, r: {} }, goal: null, today: D })));
check("another verse: the next one not learned", V.rvAnother(many(5, () => ({}))) === "1:6" && V.rvAnother(many(404, () => ({}))) === "" && V.rvAnother({ v: 1, r: { "22:21": { b: 1, d: D, t: 0 } } }) === "1:1");
check("every act has something that does it", ["review", "more", "learn", "first", "another", "test", "edit", "newplan"].every(a => new RegExp("\\n    " + a + ":|, " + a + ":| " + a + ": function").test(cut(rv, "function rvTodayWire(", "\n}\n"))));
// ── 2. The next days ──
for (const [n, st] of [["few", many(9, i => ({ d: D + 1 + i % 3 }))], ["340 waiting", many(340, () => ({ d: D - 30 }))], ["all on one day", many(60, () => ({ d: D + 2 }))]]){
  const a = V.rvAhead(st, D), por = V.rvPortion(st, D).now, got = Object.values(a).flat(); check("next days, " + n + ": every verse once, today's apart, ten a day at most", got.length + por.length === Object.keys(st.r).length && new Set(got.concat(por)).size === got.length + por.length && Object.values(a).every(x => x.length <= 10) && Object.keys(a).every(d => +d > D), [got.length, por.length]); }
check("known well only after two rights in a row, and not after a miss", V.rvLevel(undefined) === "" && V.rvLevel({ b: 1 }) === "there" && V.rvLevel({ b: 2 }) === "there" && V.rvLevel({ b: 3 }) === "well" && V.rvLevel({ b: 3, n: true }) === "there");
// ── 3. Nothing lost ──
const ways = cut(page, "function linksPanel(", "\n}"), part = cut(page, "function partView(", "\n}"); ["plan", "verses", "calendar", "past", "grit"].forEach(v => check("one press to #" + v + ", and it draws something", ways.includes('linkRow("' + v + '"') && (part.includes('v === "' + v + '"') || v === "verses")));
check("words missed in Stamp and places to find again stand with the verses", /whereLine\(\) \+ stampPanel\(\)/.test(part) && /listPanel\(\)/.test(part)); check("the plan's part keeps its mock test, change, remove and new plan", ["rsTest", "rsGoalEdit", "rsGoalRemove", "rsGoalSet"].every(i => cut(page, "function goalPanel(", "\nfunction pastPanel(").includes('id="' + i + '"')));
check("old addresses still open what they did", ["#test", "#new", "#edit"].every(x => page.includes('"' + x + '"')));
check("a part has its own way back, its name in the title, and a reader follows", /class="rs-back" href="#now"/.test(page) && /setTitle\(\)/.test(cut(page, "function renderPage(", "\n}")) && /h1\.focus\(/.test(cut(page, "function go(", "\n}")));
check("a plan can be made from Home by everybody", !/planLink/.test(home) && /#new/.test(rv));
// ── 4. One name ──
const pair = (s, k) => (s.match(new RegExp('"?' + k.replace(/\./g, "\\.") + '"?: +\\{ en: "([^"]+)", ko: "([^"]+)"')) || []).slice(1).join("|"), NAME = "Your verses|내 구절";
check("the page, the card's way to it, the achievements: Your verses, 내 구절", [pair(page, "title"), pair(rv, "more"), pair(app, "ach.groupGoal")].every(x => x === NAME), [pair(page, "title"), pair(rv, "more"), pair(app, "ach.groupGoal")]);
check("the tab and the heading too", /<title>13 Pages — Your verses</.test(html) && /data-rs-title[^>]*>Your verses</.test(html)); check("both ways back say it", pair(page, "tsBack") === pair(rv, "backHere") && pair(rv, "backHere") === "Back to your verses|내 구절로");
check("the handbook calls it so", /Your verses/.test(book) && /내 구절/.test(book) && !/on Reviews|Reviews page|복습 현황/.test(book));
const old = []; fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f)).forEach(f => read(f).split("\n").forEach((l, i) => { const t = /the owner/.test(l) ? "" : l.replace(/^\s*(\/\/|\*|<!--).*/, "").replace(/ \/\/ .*$/, ""); if (/"Reviews"(?!, ko: "복습(?: 횟수)?")|복습 현황|Reviews page|on Reviews\b|Review summary/.test(t)) old.push(f + ":" + (i + 1)); }));
check("nobody calls the page by its old name", !old.length, old);
// ── 5. The look ──
check("no frame around a part's title, which only a screen reader needs the focus on (v2.635.0)", /\[data-rs-title\]:focus\{ outline:none; \}/.test(css));
check("chapters side by side begin at the same height, whatever their length (seen on Test, v2.633.0)", /\.rs-map\{[^}]*justify-content:flex-start/.test(css));
check("no fixed height that cuts the card, and the button is a full target", !/\.td-card[^{]*(?<!\.td-off)\{[^}]*[^-]height:\d+px/.test(css) && /max-width:310px/.test(css));
console.log(`check-v2-your-verses: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
