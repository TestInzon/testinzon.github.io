// check-v2770 — "Study plan" (v2.77.0).
// The owner, 23 Dec 2026: a "Create study plan" / "Open study plan" button next
// to "Open Origin", for any set of verses up to Revelation 1:1–22:21; one
// plan at a time ("One at a time"). The study goal built in v2.70 is the
// same feature, so it is renamed "Study plan" (공부 계획) everywhere the
// player reads it; saved goals keep working (same storage).
// Also the owner: tapping a date in the Next calendar made "the screen shake a
// bit". Root cause: the tap redrew the whole page, and every new .panel
// replayed grand.css's rise-in animation.
// Fails if: a player-facing string still says "goal"/"목표" in the plan
// sense; the Home button, its #new route, the replace warning or the
// whole-book choice go missing; the whole book stops counting 404 verses;
// a date tap redraws the page again; or a redraw replays the panels' rise.
// node tests/check-v2770.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function block(src, a, b){ const i = src.indexOf(a), j = i < 0 ? -1 : src.indexOf(b, i + a.length); return i >= 0 && j > i ? src.slice(i, j) : ""; }

const page = read("review-page.js"), rv = read("review.js"), common = read("app-common.js"), home = read("home.html");
const icons = read("icons.js"), css = read("review.css"), appcss = read("app.css"), grand = read("grand.css");

// ── 1. The name: no "goal" left where the player reads it ──
// Every { en: …, ko: … } row in the review page's and review card's tables,
// and the achievement strings. ("목표 시간" in Fast & Victorious is a target
// time, another thing, and isn't in these tables.)
const rows = s => (s.match(/\{\s*en:\s*"[^"]*"\s*,\s*ko:\s*"[^"]*"/g) || []);
const strs = rows(block(page, "var S = {", "\n};")).concat(rows(block(rv, "var RV_STR", "\n};")));
check("the string tables were found", strs.length > 100);
check("no English string says goal", strs.filter(r => /\bgoals?\b/i.test(r.match(/en:\s*"([^"]*)"/)[1])).length === 0);
check("no Korean string says 목표", strs.filter(r => /목표/.test(r.match(/ko:\s*"([^"]*)"/)[1])).length === 0);
check("the panel is called Study plan / 공부 계획", /goalH:\s*\{ en: "Study plan", ko: "공부 계획" \}/.test(page));
check("the Today card says Study plan / 공부 계획", /gCardH:\s*\{ en: "Study plan: \{passage\} by \{date\}", ko: "공부 계획: /.test(rv));
check("the achievement speaks of a study plan (EN and KO)", /"ach.goal_kept.howto": \{ en: "[^"]*study plan[^"]*", ko: "[^"]*공부 계획[^"]*" \}/.test(common)
  && /howto: "Pass every verse of a study plan's whole passage in one mock test, with at least one whole chapter in it\." \}/.test(common));
check("the achievement group names Reviews and study plans, EN and KO", /"ach.groupGoal":\s*\{ en: "Reviews and study plans", ko: "복습과 공부 계획" \}/.test(common));
// Saved goals keep working: the same storage paths and record shape.
const goals = read("goals.js");
check("plans are still stored where goals were (account and guest)", goals.includes('"users/" + uid + "/stats/goals"') && goals.includes('"rrgGuestGoals"'));

// ── 2. The Home button beside Open Origin ──
const tile = block(home, '<div class="game-tile tile-two">', '<div class="panel" id="gamesPanel">');
check("the Origin tile holds both buttons", tile.includes('href="origin.html"') && tile.includes('id="planLink"'));
check("the plan button sits right after Open Origin, in the same row", /<div class="tile-cta"><a class="tile-main" href="origin\.html"><span data-i18n="home\.openOrigin">[^<]*<\/span><\/a><a class="tile-alt[^"]*" id="planLink"/.test(tile));
check("a link never sits inside another link (the tile is a div)", !/<a class="game-tile[^"]*"[^>]*href="origin\.html"/.test(home));
check("it reads Create with no plan, Open once there is one", tile.includes('data-i18n="home.planNew"') && tile.includes('data-i18n="home.planOpen"')
  && /a\.href = has \? "review\.html" : "review\.html#new"/.test(home));
check("it stays hidden until Home knows which one to show", tile.includes('tile-alt is-pending') && /\.tile-two \.tile-alt\.is-pending\{ visibility:hidden; \}/.test(appcss)
  && /classList\.remove\("is-pending"\)/.test(home));
check("Home loads the plans only when the player changes (the v2.70.1 lesson)", /if \(key === homePlanKey\) return;/.test(home));
check("both labels exist in English and Korean", /"home\.planNew":\s*\{ en: "Create study plan", ko: "공부 계획 만들기" \}/.test(common)
  && /"home\.planOpen":\s*\{ en: "Open study plan", ko: "공부 계획 열기" \}/.test(common));
check("both labels carry drawn icons", /"home\.planNew": "plus"/.test(icons) && /"home\.planOpen": "flag"/.test(icons));
check("the whole tile still opens Origin (the main link covers it)", /\.tile-two \.tile-main::after\{[^}]*position:absolute; inset:0/.test(appcss)
  && /\.tile-two \.tile-alt\{ position:relative; z-index:2; \}/.test(appcss)
  && !/\.tile-two \.tile-cta\{[^}]*position:/.test(appcss));
check("the plan button has a dark-mode look", /html\[data-theme="dark"\] body\.grand \.game-tile\.tile-two \.tile-cta \.tile-alt span\{/.test(grand));
check("Home loads goals.js", /<script src="goals\.js\?v=[\d.]+"><\/script>/.test(home));

// ── 3. review.html#new opens the editor ──
check("#new opens the editor after loading", /window\.location\.hash === "#new" && !pg\.ed && !pg\.ts\) openEditor\(null\)/.test(page));
check("#new opens it on a hash change too", /window\.location\.hash === "#new" && pg\.store && !pg\.ed && !pg\.ts\) openEditor\(null\)/.test(page));
check("closing the editor clears #new", /if \(\/\^#\(test\|new\|edit\)\$\/\.test\(window\.location\.hash\)\) try/.test(page));

// ── 4. One plan at a time: a new plan says it replaces the current one ──
check("the editor knows when a new plan replaces one", /function edReplacing\(\)\{ return !!\(pg\.ed && !pg\.ed\.id && pg\.goal\); \}/.test(page));
check("it warns and names the current plan", /edReplacing\(\) \? '<p class="rs-status rs-status-warn" id="edReplaceN">' \+ esc\(T\("edReplaceN", \{ passage: R\.goalPassage\(pg\.goal\) \}\)\)/.test(page));
check("Save reads Replace plan then", /esc\(T\(edReplacing\(\) \? "edReplace" : "edSave"\)\)/.test(page));
check("the warning exists in English and Korean", /edReplaceN: \{ en: "[^"]*one study plan at a time[^"]*", ko: "[^"]*한 번에 하나[^"]*" \}/.test(page));
check("saving still removes the old plan", /if \(old\)\{ delete pg\.goals\[old\]; G\.remove\(old\)/.test(page));
check("a new plan can be started while one runs", /T\("edit"\)\) \+ '<\/button><button type="button" id="rsGoalSet">' \+ esc\(T\("newGoal"\)\)/.test(page));

// ── 5. Any range, up to the whole book ──
const gx = {}; vm.createContext(gx);
vm.runInContext(block(goals, "//__GOAL_ENGINE_START__", "//__GOAL_ENGINE_END__"), gx);
const tr = (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(read("translations-niv2011.js"), c); return c.window.__TRANS_PARTS.niv2011; })();
const count = ch => { const c = tr.find(x => x.chapter === ch); return c.verses[c.verses.length - 1][0]; };
const all = []; for (let c = 1; c <= 22; c++) all.push(count(c));
check("the NIV 2011 data has 22 chapters", tr.length === 22);
const whole = { c1: 1, v1: 1, c2: 22, v2: count(22), vc: all.join(",") };
const keys = gx.gKeys(whole);
check("Revelation 1:1–22:21 is 404 verses", keys.length === 404 && keys[0] === "1:1" && keys[keys.length - 1] === "22:21");
check("a single verse is one verse", gx.gKeys({ c1: 5, v1: 9, c2: 5, v2: 9, vc: String(count(5)) }).join() === "5:9");
check("a range across chapters joins them", gx.gKeys({ c1: 2, v1: 28, c2: 3, v2: 2, vc: count(2) + "," + count(3) }).join() === "2:28,2:29,3:1,3:2");
const dayOf = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);
const big = Object.assign({}, whole, { end: dayOf(2027, 12, 1), mock: 14, wd: "0123456", min: 15, made: dayOf(2026, 12, 23), tr: "niv2011" });
const bp = gx.gPlan(big, dayOf(2026, 12, 23), {});
check("the whole book plans every verse before the run-up", bp.plan.reduce((n, p) => n + p.keys.length, 0) === 404 && bp.plan[bp.plan.length - 1].d < bp.mockStart);
// The label: the whole book reads "All of Revelation".
const rvp = (() => { const c = { rvT: k => k }; vm.createContext(c); vm.runInContext(block(rv, "var RV_BOOK_CH", "function rvGoalCardHTML"), c); return c.rvGoalPassage; })();
check("1:1–22:21 is labelled the whole book", rvp(whole) === "wholeBook");
check("1:1 to 3:22 is still a chapter range", rvp({ c1: 1, v1: 1, c2: 3, v2: 22, vc: "20,29,22" }) === "chapRange");
check("2:1 to 22:21 is not the whole book", rvp({ c1: 2, v1: 1, c2: 22, v2: 21, vc: all.slice(1).join(",") }) === "chapRange");
check("the whole-book label exists in English and Korean", /wholeBook:\s*\{ en: "All of Revelation", ko: "요한계시록 전체" \}/.test(rv));
check("the editor has a whole-book button that fills 1:1 to the last verse", /\$\("edWhole"\)\.onclick = function\(\)\{ var n = \(e\.chapters \|\| \[\]\)\.length; e\.c1 = 1; e\.v1 = 1; e\.c2 = n; e\.v2 = edCount\(n\);/.test(page)
  && /edWhole:\s*\{ en: "All of Revelation", ko: "요한계시록 전체" \}/.test(page));
check("the whole-book button shows when the range is the whole book", /wb\.classList\.toggle\("on", edWhole\(\)\)/.test(page));

// ── 6. A date tap doesn't shake the page ──
const tap = block(page, 'if (cal) cal.onclick = function(e){', '\n  };');
check("the date-tap handler was found", tap.length > 50);
check("a date tap doesn't redraw the page", !/renderPage\(\)/.test(tap) && !/scrollTo/.test(tap));
check("it moves the highlight and swaps only the day's box", /classList\.add\("rs-sel"\)/.test(tap) && /box\.outerHTML = dayInfoHTML\(pg\.cal\)/.test(tap));
check("the day's box has one builder (the calendar and the tap share it)", (page.match(/function dayInfoHTML\(/g) || []).length === 1 && /h \+= dayInfoHTML\(cal\);/.test(page));
check("panels rise in on the first paint only", /\.rs-main\.rs-shown \.panel\{ animation:none; \}/.test(css) && /if \(pg\.painted\) main\.classList\.add\("rs-shown"\);/.test(page));
// Sweep: any other script that rebuilds .panel elements on a grand page
// would replay the rise too. Only review-page.js builds them, and it is
// covered above.
const grandPages = fs.readdirSync(root).filter(f => f.endsWith(".html") && /<body class="grand/.test(read(f)));
const builders = fs.readdirSync(root).filter(f => f.endsWith(".js") && /innerHTML[^;\n]*'<div class="panel/.test(read(f)) || (f.endsWith(".js") && /h \+?= '<div class="panel/.test(read(f))));
check("grand pages found (Home, Origin, review)", ["home.html", "origin.html", "review.html"].every(f => grandPages.includes(f)));
check("only review-page.js builds .panel elements in script", builders.join() === "review-page.js");
grandPages.forEach(f => {
  const s = read(f).replace(/<!--[\s\S]*?-->/g, "");
  (s.match(/innerHTML\s*=\s*'<div class="panel/g) || []).forEach(() => check(f + " rebuilds a panel inline, which replays the rise", false));
});

// ── 6b. The day panel (the owner's thumbs-up, 23 Dec): only days with something
// on them can be tapped; the panel lists that day's verses with their
// translation as reviews, new verses and the mock test, with Start buttons
// when the day is today. ──
// v2.85.0 adds estimated reviews and catch-up days (tests/check-v2850.js), so
// this runs dayHas itself instead of matching its text.
const dayHas = (() => { const src = block(page, "function dayHas(c){", "\n"); const c = {}; vm.createContext(c); vm.runInContext(src, c); return c.dayHas; })();
const blank = { rv: [], add: [], est: [], mock: false, end: false, spare: false };
check("a day counts as having something for reviews, new verses, a mock test or the plan's date",
  typeof dayHas === "function" && !dayHas(blank) && !dayHas(null) && dayHas(Object.assign({}, blank, { rv: [1] })) && dayHas(Object.assign({}, blank, { add: [1] })) &&
  dayHas(Object.assign({}, blank, { mock: true })) && dayHas(Object.assign({}, blank, { end: true })) && dayHas({ rv: [], add: [], mock: false, end: true }));
check("only those days are buttons; the rest are plain cells", /if \(!past && dayHas\(c\)\) h \+= '<button type="button" role="gridcell"/.test(page)
  && /else h \+= '<span role="gridcell" class="' \+ cls \+ ' rs-quiet-day" aria-disabled="true"/.test(page));
check("a plain cell gets no hover (hover is on buttons only)", /button\.rs-day:hover\{/.test(css) && !/\n\.rs-day:hover/.test(css));
check("the panel opens on the first day that holds something, else none", /for \(var s = pg\.today; s <= cal\.last; s\+\+\) if \(dayHas\(cal\.cells\[s - cal\.start\]\)\)\{ pg\.sel = s; break; \}/.test(page)
  && /if \(pg\.sel === null\) return '<div class="rs-dayinfo hidden" id="rsDayInfo"><\/div>';/.test(page));
const dayFn = block(page, "function dayInfoHTML(cal){", "\nfunction wireDay");
check("reviews list each verse with its own translation", /chips\(c0\.rv\.map\(function\(x\)\{ return chip\(x\.k, R\.verName\(x\.tr\)/.test(dayFn));
check("new verses list with the plan's translation, learned ones marked", /chip\(k, R\.verName\(pg\.goal\.tr\), learned\[k\] \? "rs-chip-done" : "rs-chip-new"\)/.test(dayFn));
check("the mock test names the passage, translation and verse count", /T\("dayMockP", \{ passage: R\.goalPassage\(pg\.goal\), ver: R\.verName\(pg\.goal\.tr\), t: G\.keys\(pg\.goal\)\.length \}\)/.test(dayFn));
check("today gets Start review, Learn and Take a mock test as they apply", /if \(today\) btns\.push\('<button type="button" id="rsDayRv">'/.test(dayFn)
  && /if \(today && c0\.add\.some/.test(dayFn) && /if \(today && !pg\.goal\.done && G\.plan\(pg\.goal, pg\.today, G\.learned\(pg\.goal, pg\.store\)\)\.testOpen\)/.test(dayFn));
check("other days get no Start button", (dayFn.match(/btns\.push/g) || []).length === 3 && (dayFn.match(/if \(today/g) || []).length === 3);
check("the buttons are wired on every paint and after every tap", /\n  wireDay\(\);/.test(page) && /box\.outerHTML = dayInfoHTML\(pg\.cal\);\n      wireDay\(\);/.test(page));
check("on a phone the panel is brought into view (gently, and not with reduced motion)", /scrollIntoView\(\{ block: "nearest", behavior: window\.matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches \? "auto" : "smooth" \}\)/.test(page));
["dayToday", "dayRvN", "dayNewN", "dayMockP"].forEach(k => check("panel string " + k + " has English and Korean",
  new RegExp(k + ":\\s*\\{ en: \"[^\"]+\", ko: \"[^\"]*[\\uAC00-\\uD7A3][^\"]*\"").test(page)));

// ── 7. Version ──
const ver = (home.match(/app-common\.js\?v=([\d.]+)/) || [])[1];
check("Home is on 2.77.0 or later", ver && ver.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0) >= 2077000);

console.log(fail ? "check-v2770: " + pass + " passed, " + fail + " failed" : "check-v2770: all " + pass + " passed");
process.exit(fail ? 1 : 0);
