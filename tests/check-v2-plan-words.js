// check-v2-plan-words (v2.651.0): a study plan said in plain words (plan-words.js, the box in review-page.js). Fails if:
//   · a sentence of tests/plan-words-en.txt or -ko.txt is read otherwise than it says there (about 600 in each language, many of them
//     half finished, mistyped, clashing, impossible or about something else);
//   · the example under the box isn't read just as it says, on any day of two years, in either language;
//   · a date moves in another time zone, or a value comes out that the form can't hold;
//   · a question the reader can ask has no words in one of the languages;
//   · a long or senseless text takes long or throws; or the reader asks the network for something, or keeps or counts what was typed;
//   · a field can be set by hand without being marked as set by hand (the sentence would move it again).
// How the box feels in a browser: tests/plan-say.mjs.          node tests/check-v2-plan-words.js
const fs = require("fs"), path = require("path"), cp = require("child_process"), vm = require("vm");
if (!process.env.TZ){ const r = cp.spawnSync(process.execPath, [__filename].concat(process.argv.slice(2)), { env: Object.assign({}, process.env, { TZ: "Australia/Sydney" }), stdio: "inherit" }); process.exit(r.status === null ? 1 : r.status); }
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const src = read("plan-words.js"), page = read("review-page.js"), rv = read("review.js"), PW = require(path.join(root, "plan-words.js"));
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 700))); };
const cut = (s, a, b) => { const i = s.indexOf(a), j = i < 0 ? -1 : s.indexOf(b, i + a.length); if (j < 0) throw new Error("not found: " + a); return s.slice(i, j); };

// The site's own days and minutes, not a second copy of them.
const V = vm.createContext({ Date, Math }); vm.runInContext(cut(rv, "//__RV_ENGINE_START__", "//__RV_ENGINE_END__") + cut(read("goals.js"), "//__GOAL_ENGINE_START__", "//__GOAL_ENGINE_END__"), V);
const W = {}; new Function("window", read("translations-niv2011.js"))(W); const counts = W.__TRANS_PARTS.niv2011.map(c => c.verses[c.verses.length - 1][0]);
const G = require(path.join(root, "goals.js")), weekday = (G && G.weekday) || V.gWeekday, minutes = (G && G.minutes) || V.gMinutes;
const ctx = (today, tr) => ({ today, day: V.rvDay, date: V.rvDayToDate, weekday, counts, minutes, tr: tr || "niv2011" });
const dayOf = (y, m, d) => V.rvDay(new Date(y, m - 1, d, 12).getTime()), iso = n => { const x = V.rvDayToDate(n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const line = r => { const f = r.f, p = f.passage; return [p && `${p.c1}:${p.v1}-${p.c2}:${p.v2}`, f.end !== undefined && "end=" + iso(f.end), f.min && "min=" + f.min, f.wd && "days=" + f.wd, f.mock !== undefined && "mock=" + f.mock, f.tr && "tr=" + f.tr, f.again && "again"]
  .filter(Boolean).concat(r.open.map(o => "?" + o.f).sort()).join(" "); };
const TODAY = dayOf(2027, 1, 12), C = ctx(TODAY);

// ── Another time zone: a run of its own ──
if (process.argv[2] === "zone"){
  let bad = 0; const eq = (s, today, want) => { const g = line(PW.read(s, ctx(today))); if (g !== want){ bad++; console.log(process.env.TZ, s, g, "not", want); } };
  eq("chapter 2 by 28 March", TODAY, "2:1-2:29 end=2027-03-28"); eq("by easter", TODAY, "end=2027-03-28"); eq("2장 3월 말까지", TODAY, "2:1-2:29 end=2027-03-31"); eq("in 6 weeks", TODAY, "end=2027-02-23");
  eq("chapter 1 by next friday", dayOf(2026, 12, 28), line(PW.read("chapter 1 by next friday", ctx(dayOf(2026, 12, 28))))); eq("rev 4 by tomorrow", dayOf(2026, 12, 31), "4:1-4:11 end=2027-01-01"); eq("4장 내일까지", dayOf(2028, 2, 28), "4:1-4:11 end=2028-02-29"); eq("chapter 5 by 5 april", dayOf(2027, 4, 3), "5:1-5:14 end=2027-04-05");
  process.exit(bad ? 1 : 0);
}
["Asia/Seoul", "America/New_York", "Australia/Lord_Howe", "Pacific/Apia", "America/St_Johns", "Europe/London"].forEach(z => { const r = cp.spawnSync(process.execPath, [__filename, "zone"], { env: Object.assign({}, process.env, { TZ: z }), encoding: "utf8" }); check("dates keep their day in " + z, r.status === 0, r.stdout + r.stderr); });

// ── The sentences ──
const reasons = {};
const fits = (r, s) => { const f = r.f, p = f.passage, ok = (n, y) => { if (!y) check("the form can hold what comes out: " + n, false, [s, f]); };
  if (p) ok("passage", [p.c1, p.c2].every(c => c >= 1 && c <= 22) && p.v1 >= 1 && p.v1 <= counts[p.c1 - 1] && p.v2 >= 1 && p.v2 <= counts[p.c2 - 1] && (p.c1 < p.c2 || p.c1 === p.c2 && p.v1 <= p.v2));
  if (f.end !== undefined) ok("date", Number.isInteger(f.end) && f.end > TODAY); if (f.min !== undefined) ok("minutes", Number.isInteger(f.min) && f.min >= PW.LEAST && f.min <= PW.MOST);
  if (f.wd !== undefined) ok("days", /^0?1?2?3?4?5?6?$/.test(f.wd) && f.wd.length > 0); if (f.mock !== undefined) ok("mock tests", Number.isInteger(f.mock) && f.mock >= 0 && f.mock <= 365); if (f.tr !== undefined) ok("version", ["niv2011", "niv1984", "korean"].includes(f.tr));
  r.open.forEach(o => { reasons[o.f + "_" + o.k] = o; }); };
["en", "ko"].forEach(l => { const rows = read(`tests/plan-words-${l}.txt`).split("\n").filter(x => x && x[0] !== "#").map(x => x.split("\t")), wrong = [];
  rows.forEach(([s, want]) => { const r = PW.read(s, C), g = line(r); if (g !== want) wrong.push(`\n      ${s}\n        should be: ${want || "(nothing)"}\n        is read:   ${g || "(nothing)"}`); fits(r, s); });
  check(`${l}: at least 500 sentences, and a good part that isn't plain`, rows.length >= 500 && rows.filter(r => !r[1] || r[1].includes("?")).length >= 60, rows.length); if (wrong.length) console.log(wrong.slice(0, 12).join("")); check(`${l}: every sentence is read as it says there`, !wrong.length, wrong.length + " of " + rows.length);
  check(l + ": nobody's address stands in the list", !rows.some(r => /@/.test(r[0]))); });

// ── The page's words, and the example of each day ──
const S = vm.runInNewContext("(" + cut(page, "var S = {", "\n};").slice(8) + "\n})");
["passage_two", "passage_gap", "passage_beyond", "passage_verses", "passage_versesO", "passage_book", "passage_which", "passage_half", "passage_scene", "end_two", "end_past", "end_noDay", "end_when", "min_two", "min_week", "min_least", "min_most", "days_two", "days_which", "days_none", "tr_two", "tr_other", "mock_two", "mock_when"].concat(Object.keys(reasons))
  .forEach(k => { const w = S["sayQ_" + k]; check("a question has its words in both languages: " + k, w && w.en && /[가-힣]/.test(w.ko)); });
["sayQ_passage_verses", "sayQ_passage_versesO"].forEach(k => check(k + " names chapter and verses", ["en", "ko"].every(l => /\{c\}/.test(S[k][l]) && /\{n\}/.test(S[k][l]))));
["en", "ko"].forEach(l => { const E = { pg: {}, S, l, R: { dayToDate: V.rvDayToDate, defaultTr: () => "niv2011" }, read: (t, d) => PW.read(t, ctx(d)) }; vm.createContext(E);
  vm.runInContext("function L(){ return l; } function T(k, p){ var s = S[k][l]; for (var q in p || {}) s = s.split('{' + q + '}').join(p[q]); return s; } function edSayRead(t){ return read(t, pg.today); }" + cut(page, "function edSayExample(", "function edSayBox("), E);
  const bad = [], used = new Set(); for (let d = dayOf(2026, 12, 28), i = 0; i < 760; i++, d++){ E.pg.today = d; const ex = vm.runInContext("edSayExample()", E), r = PW.read(ex, ctx(d)), g = line(r).replace(/ end=\S+/, ""); used.add(ex);
    if (g !== "1:1-3:22 min=20 days=123456" || r.rest.length || r.start || !(r.f.end - d >= 14 && r.f.end - d <= 121)) bad.push([iso(d), ex, line(r)]); }
  check(l + ": the example is read as it says on each of 760 days, two weeks to four months ahead", !bad.length, bad.slice(0, 3)); check(l + ": it changes with the year", used.size > 8, [...used].length); });

// ── Long, senseless, and nothing at all ──
{ const words = [...new Set(["en", "ko"].flatMap(l => read(`tests/plan-words-${l}.txt`).split("\n").filter(x => x[0] !== "#").flatMap(x => x.split("\t")[0].split(" "))))]; let seed = 7, worst = 0, at = ""; const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 1500; i++){ const s = Array.from({ length: 1 + rnd(i % 9 ? 14 : 90) }, () => words[rnd(words.length)]).join(rnd(5) ? " " : "").slice(0, 600), t = process.hrtime.bigint(); let r; try { r = PW.read(s, C); } catch (e){ check("no text makes it throw", false, [s, String(e)]); break; } const ms = Number(process.hrtime.bigint() - t) / 1e6; if (ms > worst){ worst = ms; at = s; } fits(r, s); }
  ["1 ", "a ", "일", "chapter ", "1-", "20 minutes ", "월 ", "3/4 ", "not ", " ", "by by "].forEach(x => { const s = x.repeat(600).slice(0, 600), t = process.hrtime.bigint(); fits(PW.read(s, C), s); const ms = Number(process.hrtime.bigint() - t) / 1e6; if (ms > worst){ worst = ms; at = s; } });
  check("a text of 600 letters is read within a third of a second", worst < 330, [Math.round(worst), at.slice(0, 80)]); ["", " ", "...", "?!", "🙂🙂"].forEach(s => { const r = PW.read(s, C); check("nothing in, nothing out: " + JSON.stringify(s), !line(r) && !r.any && !r.rest.length); }); }

// ── Nothing leaves the window ──
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""), box = code(cut(page, "var SAY = [", "var PB = {"));
check("the reader and the box ask nobody and keep nothing", !/fetch|XMLHttp|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|RRG\._db|\.ref\(|TPTally|import\(|new Image|eval\(/.test(code(src)) && !/fetch\(|XMLHttp|sendBeacon|localStorage|sessionStorage|RRG\.|TPTally/.test(box));
check("what was typed isn't part of the plan that is saved", !/\bsay\b|told|picks/.test(cut(page, "function edGoal(", "function edLearned(") + cut(page, "function edSave(", "\n}\n")));
check("no pattern that older iPhones can't read", !/\(\?<[=!]/.test(src)); check("typed words go into the page as text", (box.match(/esc\(/g) || []).length > 5 && /esc\(e\.say\)/.test(box));
check("the reader comes with the plan's window, not with Reviews, and its window opens without it too", !/plan-words\.js/.test(read("review.html")) && /Promise\.all\(\[R\.loadText\(tr\), edReader\(\)\]\)/.test(page) && /onerror = function\(\)\{[^}]*ok\(\);/.test(cut(page, "function edReader(", "\n}\n")) && /if \(!window\.TPPlanWords\) return "";/.test(box));

// ── By hand stays by hand ──
const draw = cut(page, "function edPicker(", "var SAY = [") + cut(page, "function edTake(", "function edSave(");
[["passage", /set: function\(r\)\{ e\.hand\.passage = 1;/], ["the whole book", /\$\("edWhole"\)\.onclick = function\(\)\{ e\.hand\.passage = 1;/], ["date", /e\.hand\.end = 1; e\.end = /], ["days", /e\.hand\.days = 1;\s*e\.wd = /], ["minutes", /e\.hand\.min = 1; e\.min = /], ["mock tests", /e\.hand\.mock = 1;\s*if \(v === "c"\)/], ["their number", /oninput = function\(\)\{ e\.hand\.mock = 1;/],
  ["version", /e\.hand\.tr = 1; e\.tr = /], ["again", /e\.hand\.again = 1; e\.again = /], ["a way out of a tough plan", /e\.hand\[\{ End: "end", Min: "min", Wd: "days", Skip: "again" \}\[k\]\] = 1/]].forEach(([n, re]) => check("set by hand is noted: " + n, re.test(draw)));
["passage", "end", "days", "min", "mock", "tr", "again"].forEach(k => check("the sentence leaves it alone then: " + k, new RegExp("if \\(!e\\.hand\\." + k + "\\)").test(box)));
console.log(`check-v2-plan-words: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
