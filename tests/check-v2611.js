// check-v2611 — Korean screens show Korean references, units and redraws (v2.61.1).
// The owner's rule (23 Dec 2026): Korean must always match English.
// Three ways English reached Korean screens, each checked here:
//  1. Text built in script, not in the string table: passage references
//     ("Revelation 1:1–3", made in English because rooms, history and the
//     word-order seed store them) and Origin's chapter names.
//  2. Short English in markup the old check skipped: "60s" has one letter
//     (check-v2541 now also flags a number with a short unit).
//  3. Live language switch: a line kept or cleared by comparing it with
//     RRG.t(key) only matched the current language, and the friend-invite
//     list's redraw signature ignored the language, so English stayed.
// node tests/check-v2611.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function dict(src){
  const out = {};
  const re = /^\s*"([a-zA-Z0-9_.]+)":\s*\{\s*en:\s*("(?:[^"\\]|\\.)*")\s*(?:,\s*ko:\s*("(?:[^"\\]|\\.)*"))?/gm;
  let m; while ((m = re.exec(src))) out[m[1]] = { en: JSON.parse(m[2]), ko: m[3] ? JSON.parse(m[3]) : null };
  return out;
}
const app = read("app-common.js"), APP = dict(app);
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
const GAMES = ["fast-victorious.html", "stamp.html"];

// ── 1a. RRG.refText runs right in both languages ──
const rt = app.match(/RRG\.refText = function\(label\)\{[\s\S]*?\n\};/);
check("found RRG.refText", !!rt);
if (rt){
  for (const lang of ["en", "ko"]){
    const ctx = { RRG: {}, langPref: () => lang }; vm.runInNewContext(rt[0], ctx);
    const f = ctx.RRG.refText;
    check("refText " + lang + ": a range", f("Revelation 1:1–3") === (lang === "ko" ? "계시록 1:1–3" : "Revelation 1:1–3"));
    check("refText " + lang + ": across chapters", f("Revelation 1:19 – 2:3") === (lang === "ko" ? "계시록 1:19 – 2:3" : "Revelation 1:19 – 2:3"));
    check("refText " + lang + ": empty and missing stay empty", f("") === "" && f(undefined) === "" && f(null) === "");
    check("refText " + lang + ": only the book name changes", f("Revelation is near") === (lang === "ko" ? "계시록 is near" : "Revelation is near") && f("Rev 1") === "Rev 1");
  }
}

// ── 1b. Every place a game draws a passage reference goes through refText ──
for (const p of GAMES){
  const s = strip(read(p));
  // What may still build an English reference: refLabel itself (stored, and F&V's seed) — nothing else.
  const built = s.split("\n").filter(l => /"Revelation "|'Revelation |"Revelation " \+|Revelation ' \+/.test(l))
    .filter(l => !/^\s*(if \(endCh !== p\.chapter\) )?return "Revelation " \+ p\.chapter/.test(l))
    .filter(l => !/RRG\.refText\("Revelation " \+/.test(l));
  check(p + ": no reference built in English outside refLabel" + (built.length ? " — " + built.map(l => l.trim().slice(0, 60)).join(" | ") : ""), !built.length);
  // (Bot difficulty data — { label: "Easy", … } — is never drawn; its badge comes from the table.)
  const shown = (s.match(/\{ label: (?!")[^}]*\}/g) || []).filter(x => !/label: RRG\.refText\(/.test(x) && !/refLabel\(passage\) \}|label: refLabel\(p\) \}/.test(x));
  check(p + ": every {label} passed to a string is drawn with refText" + (shown.length ? " — " + shown.join(" | ") : ""), !shown.length);
  check(p + ": the countdown's reference uses refText", /\$\("countRef"\)\.textContent = RRG\.refText\(/.test(s));
  check(p + ": stored labels stay English (refLabel unchanged, still saved in rooms)", /label: refLabel\(passage\)/.test(s) && /function refLabel\(p\)\{/.test(s));
}
check("fast-victorious.html: the word-order seed still uses the English label (same for every player)", /"\|" \+ refLabel\(p\);/.test(read("fast-victorious.html")));
check("profile.html: game history draws its reference with refText", /escapeHTML\(RRG\.refText\(label\)\)/.test(read("profile.html")));

// ── 1c. Origin's chapter names follow the screen language ──
const org = read("origin.html");
const fns = org.match(/function orgBookName\(\)\{[\s\S]*?\n\}\nfunction orgChTitle\(ch,short\)\{[\s\S]*?\n\}/);
check("found Origin's orgBookName/orgChTitle", !!fns);
if (fns){
  const run = (lang, tr) => { const c = { tpLangPref: () => lang, currentTranslation: tr }; vm.runInNewContext(fns[0] + ";this.b=orgBookName;this.t=orgChTitle;", c); return c; };
  let c = run("en", "niv2011");
  check("Origin en/NIV: unchanged (Revelation, Rev 1, Revelation 1)", c.b() === "Revelation" && c.t({ title: "Revelation 1" }, true) === "Rev 1" && c.t({ title: "Revelation 1" }, false) === "Revelation 1");
  c = run("ko", "niv2011");
  check("Origin ko/NIV: 계시록, 계 1, 계시록 1", c.b() === "계시록" && c.t({ title: "Revelation 1" }, true) === "계 1" && c.t({ title: "Revelation 1" }, false) === "계시록 1");
  check("Origin ko: the exam title reads 역량 시험", c.t({ title: "Competency Exam 2026 · NIV 2011" }, true) === "역량 시험 2026 · NIV 2011");
  c = run("ko", "korean");
  check("Origin ko/개역한글: the Korean Bible's own titles", c.b() === "요한계시록" && c.t({ title: "요한계시록 1" }, false) === "요한계시록 1" && c.t({ title: "요한계시록 1" }, true) === "계 1");
  c = run("en", "korean");
  check("Origin en/개역한글: unchanged", c.b() === "요한계시록" && c.t({ title: "요한계시록 1" }, true) === "계 1");
}
check("Origin: no chapter name drawn straight from the title", !/textContent=chs\(\)\[currentChapterIdx\]\.title/.test(org) && !/o\.textContent=ch\.title/.test(org) && (org.match(/const bookName=orgBookName\(\);/g) || []).length === 2);
check("Origin: a language switch redraws the chapter list, bar and headings", /tp-lang-change',function\(\)\{[\s\S]{0,400}buildNav\(\);[\s\S]{0,300}bbTitle[\s\S]{0,300}ch-label/.test(org));

// ── 2. Units: the round-length buttons are translated ──
const st = read("stamp.html");
for (const n of [60, 90, 120, 180]){
  check("st.len" + n + " is " + n + "s / " + n + "초", APP["st.len" + n] && APP["st.len" + n].en === n + "s" && APP["st.len" + n].ko === n + "초");
  check("stamp.html: both " + n + "s buttons carry st.len" + n, (st.match(new RegExp('data-st-len(?:-lobby)?="' + n + '"[^>]*data-i18n="st\\.len' + n + '"', "g")) || []).length === 2);
}

// ── 3. Live language switch ──
const it = app.match(/RRG\.isText = function\(text, key\)\{[\s\S]*?\n\};/);
check("found RRG.isText", !!it);
if (it){
  const ctx = { RRG: {}, RRG_STRINGS: { "k": { en: "Hello", ko: "안녕" } }, rrgT: () => "안녕" }; vm.runInNewContext(it[0], ctx);
  check("isText matches either language", ctx.RRG.isText("Hello", "k") && ctx.RRG.isText("안녕", "k") && !ctx.RRG.isText("Bye", "k") && !ctx.RRG.isText("Hello", "missing"));
}
// Sweep: no page decides about on-screen text by comparing it with the CURRENT language only.
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f));
const cmp = [];
files.forEach(f => {
  strip(read(f)).split("\n").forEach(l => {
    if (/\.(textContent|innerText|innerHTML)\s*[!=]==\s*(RRG\.t|rrgT|tpT)\(/.test(l) || /(RRG\.t|rrgT|tpT)\([^)]*\)\s*[!=]==\s*[\w$.]*\.(textContent|innerText|innerHTML)/.test(l) ||
        /\[\s*RRG\.t\("[^"]+"\)\s*,\s*RRG\.t\("[^"]+"\)\s*\]/.test(l)) cmp.push(f + ": " + l.trim().slice(0, 70));
  });
});
check("no on-screen text compared with the current language only (use RRG.isText)" + (cmp.length ? "\n  " + cmp.join("\n  ") : ""), !cmp.length);
// Sweep: every redraw-skip signature of a translated list includes the language.
for (const p of GAMES){
  const s = read(p);
  check(p + ": the friend-invite list redraws on a language switch", /const sig = RRG\.langPref\(\) \+ "#" \+ rows\.map/.test(s));
  check(p + ": a language switch re-renders the room and the invite list", /tp-lang-change", function\(\)\{\s*RRG\.applyI18n\(document\);[\s\S]{0,120}mpRenderRoom\(mpState\.room\);\s*if \(typeof gameOnAccountChange === "function"\) gameOnAccountChange\(\);/.test(s));
}
const sigs = [];
files.forEach(f => { const s = read(f); let m; const re = /const sig = ([^\n]+)/g; while ((m = re.exec(s))) if (!/langPref|lang\(\)/.test(m[1]) && !/verseIdx/.test(m[1])) sigs.push(f + ": " + m[1].slice(0, 60)); });
check("every list signature that draws words includes the language (word-bank chips are Bible words)" + (sigs.length ? " — " + sigs.join(" | ") : ""), !sigs.length);

console.log("check-v2611: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
