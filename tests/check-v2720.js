// check-v2720 — no language switch mid-round (v2.72.0).
// The owner, 23 Dec 2026: "perhaps switching language mid round is not
// allowed". Before: the profile panel's language switch worked at any
// moment, and a change made in another tab or on another device was
// applied at once, re-drawing a live round in the other language.
// Fix: RRG.langHold(on) — the games hold the language for the
// countdown and the round (solo and rooms); the switch is disabled
// with a note (English and Korean); a change from elsewhere waits on
// the device and is applied when the round ends.
// This check RUNS app-common.js's language engine (v2.64.2 lesson).
// node tests/check-v2720.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function fn(src, name){ const i = src.indexOf("function " + name + "("); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); }
const app = read("app-common.js"), fv = read("fast-victorious.html"), st = read("stamp.html"), imp = read("impostor.html");

// ── The engine, run ──
{
  const ls = { tp_lang: "en" }, toasts = [], events = [], storageHandlers = [];
  const btns = [0, 1].map(i => ({ v: i ? "ko" : "en", disabled: false, classList: { toggle(){} }, setAttribute(){}, getAttribute(){ return this.v; } }));
  const notes = [];
  const seg = { nextElementSibling: null, parentNode: { insertBefore(n){ notes.push(n); seg.nextElementSibling = n; } } };
  const document = {
    documentElement: { setAttribute(k, v){ this[k] = v; } },
    querySelectorAll: q => q === "[data-lang-value]" ? btns : q === ".lang-seg" ? [seg] : [],
    createElement: () => ({ classList: { contains(c){ return c === "lang-held-note"; } }, remove(){ seg.nextElementSibling = null; notes.pop(); } }),
    dispatchEvent: e => events.push(e)
  };
  const c = {
    document, window: { addEventListener: (t, f) => { if (t === "storage") storageHandlers.push(f); } },
    CustomEvent: function(t, o){ this.type = t; this.detail = o && o.detail; },
    lsGet: k => (k in ls ? ls[k] : null), lsSet: (k, v) => { ls[k] = v; },
    LANG_KEY: "tp_lang", LANG_VALUES: ["en", "ko"],
    STR: { "lang.heldNote": { en: "You can change language after this round.", ko: "이번 라운드가 끝나면 언어를 바꿀 수 있어요." }, "lang.label": { en: "Language", ko: "언어" } },
    RRG: { user: null, toast: m => toasts.push(m) }, rrgSavePref(){}, rrgEmit(){}, rrgApplyI18n(){}
  };
  const i0 = app.indexOf("var rrgLangHeldAs = null;");
  const src = "var rrgLangHeldAs = null;\n" + fn(app, "langPref") + "\n" +
    "function rrgT(k){ const e = STR[k]; return e ? (e[langPref()] || e.en) : k; }\n" +
    fn(app, "langSyncControls") + "\nlet rrgLangShown = null;\n" + fn(app, "rrgLangDrawn") + "\n" + fn(app, "rrgLangChanged") + "\n" + fn(app, "langApply") + "\n" +
    app.slice(app.indexOf("RRG.setLang = function"), app.indexOf("// v2.61.2: another tab or window changed the language")) +
    app.slice(app.indexOf("// v2.61.2: another tab or window changed the language"), app.indexOf("// ── Project theme"));
  check("the hold variable is a var declared before langPref (no TDZ on first run)", i0 > 0 && i0 < app.indexOf("function langPref("));
  vm.runInNewContext(src + ";this.adopt=rrgLangAdoptAccount;", c);
  const R = c.RRG;
  R.setLang("en");
  R.langHold(true);
  check("a round holds the language", R.langHeld() === true);
  check("the switch is disabled during the round", btns.every(b => b.disabled));
  check("a note says why, in the page's language", notes.length === 1 && notes[0].textContent === "You can change language after this round.");
  check("pressing the other language does nothing mid-round", R.setLang("ko") === false && ls.tp_lang === "en" && document.documentElement.lang === "en");
  check("and tells the player when they can", toasts.length === 1 && toasts[0] === "You can change language after this round.");
  ls.tp_lang = "ko"; storageHandlers.forEach(f => f({ key: "tp_lang" }));
  check("a change from another tab waits", document.documentElement.lang === "en" && events.length === 0);
  check("the round keeps its language while it waits", vm.runInNewContext("langPref()", c) === "en");
  c.adopt("ko");
  check("a change from the account waits too", document.documentElement.lang === "en" && events.length === 0);
  R.langHold(true);
  check("holding again changes nothing", R.langHeld() && notes.length === 1);
  R.langHold(false);
  check("when the round ends, the waiting change is applied", document.documentElement.lang === "ko" && events.length === 1 && events[0].detail.lang === "ko");
  check("the switch works again and the note goes", btns.every(b => !b.disabled) && notes.length === 0);
  check("after the round, a press changes the language", R.setLang("en") === true && document.documentElement.lang === "en");
  R.langHold(false);
  check("letting go when nothing is held changes nothing", document.documentElement.lang === "en");
}

// ── Strings ──
const m = /"lang\.heldNote":\s*\{ en: "([^"]+)", ko: "([^"]+)" \}/.exec(app);
check("the note exists in English and Korean", !!m && /after this round/.test(m[1]) && /라운드/.test(m[2]));

// ── Every game holds it for its countdown and round ──
[["fast-victorious.html", fv, /RRG\.langHold\(d\.stage === "countdown" \|\| d\.stage === "round" \|\| d\.stage === "recite"\)/, "sdApplyStage"],
 ["stamp.html", st, /RRG\.langHold\(d\.stage === "countdown" \|\| d\.stage === "round" \|\| d\.stage === "recite"\)/, "sdApplyStage"],
 ["impostor.html", imp, /RRG\.langHold\(d\.stage === "round"\)/, "impApplyStage"]].forEach(function(g){
  const body = fn(g[1], g[3]);
  check(g[0] + ": the stage engine holds the language", g[2].test(body));
  const dIdx = body.search(/const d = (mp|imp)DeriveStage\(\);/), hIdx = body.search(g[2]), retIdx = body.indexOf("return;", dIdx);
  check(g[0] + ": the hold comes before any early return", dIdx > 0 && hIdx > dIdx && (retIdx < 0 || hIdx < retIdx));
});
// Every stage the solo and room engines can report as play is covered.
["fast-victorious.html", "stamp.html"].forEach(function(p){
  const src = read(p), derive = fn(src, "mpDeriveStage");
  const phases = (src.match(/soloPhase = "([a-z]+)"/g) || []).map(s => s.split('"')[1]);
  phases.filter(x => x !== "choose" && x !== "result").forEach(x => check(p + ": solo phase '" + x + "' is held", ["countdown", "round", "recite"].indexOf(x) >= 0));
  check(p + ": room stages are countdown/round/results/pregame/holding only", (derive.match(/stage: "([a-z]+)"/g) || []).every(s => /"(countdown|round|results|pregame|holding)"/.test(s)));
});

console.log("check-v2720: " + pass + "/" + (pass + fail));
if (fail) process.exit(1);
