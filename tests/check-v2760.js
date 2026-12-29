// check-v2760 — every recite / test / typing step names the verse it asks for (v2.76.0).
// The owner, 24 Dec 2026: Fast & Victorious's "3 · Recite from memory" panel
// didn't say which verses to recite ("the user journey is hindered due to
// the verse itself not showing"), and its target line read "Target time –"
// over a full orange bar. Root causes: the passage lived only in the thin
// round strip at the top of the screen; the target label carried a
// data-i18n key, so any re-translation of the page put the static
// "Target time –" back over the real time; an unknown target drew the bar
// full.
// Fails if: a step where the player types or recalls verses (F&V recite +
// result, the daily review card, the mock test card, Stamp's verse) stops
// drawing its reference; F&V's ref line loses its translation or Korean;
// the target label regains a data-i18n key or the repaint on a language
// change; targetPaint fills the bar for an unknown target or drops the
// over-by label; RRG.verName misses a translation.
// node tests/check-v2760.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const strip = s => s.replace(/<!--[\s\S]*?-->/g, "");
const fv = read("fast-victorious.html"), fvm = strip(fv), app = read("app-common.js");
const panel = (src, id) => { const i = src.indexOf('id="' + id + '"'); return i < 0 ? "" : src.slice(i, src.indexOf('<div class="panel', i + 10)); };

// 1. Every typing / recall step draws its reference.
const steps = [
  ["Fast & Victorious recite panel (#typeInput)", panel(fvm, "testPanel"), /id="reciteRef"/],
  ["Fast & Victorious result panel", panel(fvm, "resultPanel"), /id="resultRef"/],
];
steps.forEach(([n, src, re]) => check(n + " has its verse line", src.length > 0 && re.test(src)));
check("F&V: the ref line sits right under the recite title", /data-i18n="sd\.testH"[^\n]*\n\s*<p class="recite-ref" id="reciteRef">/.test(fvm));
const rv = read("review.js"), rp = read("review-page.js"), st = read("stamp.html");
const fnBody = (src, name) => { const i = src.indexOf("function " + name + "("); return i < 0 ? "" : src.slice(i, src.indexOf("\nfunction ", i + 10)); };
check("daily review card (#rvInput) draws rv-ref before the box", /rv-ref[\s\S]*rvInput/.test(fnBody(rv, "rvShowVerse")));
check("daily review card shows its translation switch", /rvVerHTML\(key\)/.test(fnBody(rv, "rvShowVerse")));
check("mock test card (#tsInput) draws rv-ref with the translation", /rv-ref[\s\S]*verName\(ts\.tr\)[\s\S]*tsInput/.test(fnBody(rp, "testVerse")));
check("mock test keeps the goal's translation for its cards", /pg\.ts = \{ keys: keys, tr: g\.tr/.test(rp));
check("Stamp the Word (#stInput) draws each verse's reference", /st-verse-ref/.test(fnBody(st, "stRenderVerse")));
{ const wv = read("world-verse.js"); check("a merchant's verse (#wvBox) names itself above the box, with its version", wv.indexOf('class="wv-ref"') > 0 && wv.indexOf('class="wv-ref"') < wv.indexOf('id="wvBox"') && /ver: *\["Bible version/.test(wv)); }
// Sweep: no other page grew a typing box for verses without a ref line.
const known = ["typeInput", "rvInput", "tsInput", "stInput", "wvBox"].concat(["rpText", "rpFrom", "adReply", "adNote", "impNoteInput", "impStandInput", "whText", "edSay", "olWord", "olA", "olB"]);   // the last ones: a bug report, what admins write about it, a last note and a word on the stand in Impostor, the study room's chat, words of a player's own list
const boxes = [];
fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)).forEach(f => {
  const s = read(f); const re = /<(textarea|input)\b([^>]*)>/g; let m;
  while ((m = re.exec(s))){
    const a = m[2], id = (a.match(/id=\\?["']([A-Za-z]+)/) || [])[1], ph = (a.match(/placeholder=\\?["']([^"'\\]*)/) || [])[1] || "";
    if (!id || (m[1] === "input" && !/type=\\?["']text/.test(a))) continue;
    if (/clue|message|name|e\.g\.|DELETE|search|code/i.test(ph + " " + id)) continue;
    boxes.push(id);
  }
});
const unknown = [...new Set(boxes)].filter(id => !known.includes(id));
check("no new verse typing box without a ref check" + (unknown.length ? " (" + unknown.join(", ") + ")" : ""), unknown.length === 0);

// 2. F&V wiring.
check("ref painted when the round chrome goes up", /function enterRoundChrome\(\)[\s\S]{0,400}reciteRefPaint\(\)/.test(fv));
check("ref painted on the result", /function showResult\([\s\S]{0,200}reciteRefPaint\(\)/.test(fv));
check("target label has no data-i18n key (it reverted to 'Target time –')", /<span id="targetTimeLabel"><\/span>/.test(fv));
check("a language change repaints the ref and the target line", /tp-lang-change", function\(\)\{[\s\S]{0,600}reciteRefPaint\(\);[\s\S]{0,200}targetPaint\(\)/.test(fv));
check("Back to the round restarts the round clock", /mpRejoinBtn"\)\.addEventListener[\s\S]{0,700}targetShow\(mpState\.roundStartedAt/.test(fv));
check("a new solo round empties the typing box", /soloRoundStartedAt = Date\.now\(\);[\s\S]{0,200}\$\("typeInput"\)\.value = "";/.test(fv));

// 3. Strings, EN + KO.
for (const k of ["sd.reciteRef", "sd.targetTimeOver", "st.timeSoFar"]){
  const m = app.match(new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)" \\}'));
  check(k + " has English and Korean", !!(m && m[1] && m[2]));
}
check("Stamp's line that counts up says so (what counts down is the big clock, timer.js)", /data-i18n="st\.timeSoFar">Time so far</.test(st));

// 4. Run the code: RRG.verName, reciteRefText, targetPaint.
const el = () => ({ style:{}, hidden:false, textContent:"", classList:{ _s:{}, add(c){ this._s[c]=1; }, remove(c){ delete this._s[c]; }, toggle(c, on){ if (on) this._s[c]=1; else delete this._s[c]; }, contains(c){ return !!this._s[c]; } },
  setAttribute(){}, getAttribute(){ return null; }, addEventListener(){}, appendChild(){}, querySelector(){ return null; }, querySelectorAll(){ return []; }, innerHTML:"" });
const store = {}, els = {};
const doc = { documentElement: el(), body: el(), head: el(), getElementById(id){ return els[id] || (els[id] = el()); }, querySelector(){ return null; }, querySelectorAll(){ return []; },
  createElement(){ return el(); }, addEventListener(){}, readyState: "loading", fonts: null, cookie: "" };
const ctx = { console: { log(){}, warn(){}, error(){} }, setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){}, Date, Math, JSON, Promise, URLSearchParams,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem(){} },
  sessionStorage: { getItem: () => null, setItem(){}, removeItem(){} }, navigator: { language: "en" },
  location: { search: "", href: "https://testinzon.github.io/fast-victorious.html", pathname: "/fast-victorious.html", hostname: "testinzon.github.io" },
  document: doc, matchMedia: () => ({ matches: false, addEventListener(){} }), requestAnimationFrame: () => 0, CustomEvent: function(){}, addEventListener(){}, innerWidth: 1280 };
ctx.window = ctx; vm.createContext(ctx);
let loadErr = null;
for (const f of ["icons.js", "firebase-config.js", "app-common.js"]){ try { vm.runInContext(read(f), ctx, { filename: f }); } catch(e){ loadErr = loadErr || f + ": " + e.message; } }
check("shared scripts load" + (loadErr ? " (" + loadErr + ")" : ""), !loadErr);
const run = c => { try { return vm.runInContext(c, ctx); } catch(e){ return "ERR " + e.message; } };
check("RRG.verName names all three translations", run('[RRG.verName("niv2011"), RRG.verName("niv1984"), RRG.verName("korean")].join("|")') === "NIV 2011|NIV 1984|개역한글");
const grab = name => { const i = fv.indexOf("function " + name + "("); let d = 0, j = fv.indexOf("{", i); for (let k = j; k < fv.length; k++){ if (fv[k] === "{") d++; else if (fv[k] === "}" && --d === 0) return fv.slice(i, k + 1); } return ""; };
const setupRes = run([grab("mpFormatDuration"), grab("refLabel"), grab("reciteRefText"), grab("targetPaint"),
  "var targetUi = { startedAt: 0, targetMs: 0, frozenMs: null };"].join("\n"));
const probe = run('targetUi.targetMs = 0; targetPaint(61000); "ok"');
check("targetPaint runs (" + probe + ")", probe === "ok");
check("ref line reads 'Revelation 1:2–3 · NIV 2011'", run('reciteRefText({ ver: "niv2011", chapter: 1, endChapter: 1, from: 2, to: 3 })') === "Revelation 1:2–3 · NIV 2011");
store.tp_lang = "ko";
const ko = run('reciteRefText({ ver: "korean", chapter: 1, endChapter: 1, from: 2, to: 3 })');
check("Korean ref line reads '계시록 1:2–3 · 개역한글' (got " + ko + ")", ko === "계시록 1:2–3 · 개역한글");
run('targetUi.targetMs = 0; targetPaint(61000);');
check("unknown target: empty bar, no 'Target time –'", els.targetFill.style.width === "0%" && els.targetTimeLabel.textContent === "" && els.targetBar.classList.contains("no-target"));
store.tp_lang = "en";
run('targetUi.targetMs = 20000; targetPaint(61000);');
check("past the target: full orange bar and the label says by how much", els.targetFill.style.width === "100%" && els.targetFill.classList.contains("over") && /0:20/.test(els.targetTimeLabel.textContent) && /0:41/.test(els.targetTimeLabel.textContent));
run('targetUi.targetMs = 100000; targetPaint(25000);');
check("under the target: bar shows the share used", els.targetFill.style.width === "25%" && !els.targetFill.classList.contains("over") && /1:40/.test(els.targetTimeLabel.textContent));
check("app.css hides the track for an unknown target and styles the ref line", /\.target-bar\.no-target \.target-track\{ visibility:hidden; \}/.test(read("app.css")) && /\.recite-ref\{/.test(read("app.css")));

console.log(fail ? `check-v2760: ${pass} passed, ${fail} FAILED` : `check-v2760: all ${pass} passed`);
process.exit(fail ? 1 : 0);
