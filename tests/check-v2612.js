// check-v2612 — the lobby's bot note, and a language change from another tab (v2.61.2).
// Seen on Test: the Fast & Victorious lobby showed the "Bots join as ordinary
// players…" note in English beside Korean buttons. Cause: a page judged a
// language change against localStorage, which another tab or window had already
// written, so it decided "nothing changed": pressing 한국어 swapped the static
// text but never fired tp-lang-change, and script-drawn lines (the bot note,
// the lobby status, lists) kept the old language. A change from another tab
// was not followed at all. Now a change is judged against what the page last
// drew, and a storage listener follows other tabs.
// node tests/check-v2612.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const app = read("app-common.js");
function dict(src){
  const out = {};
  const re = /^\s*"([a-zA-Z0-9_.]+)":\s*\{\s*en:\s*("(?:[^"\\]|\\.)*")\s*(?:,\s*ko:\s*("(?:[^"\\]|\\.)*"))?/gm;
  let m; while ((m = re.exec(src))) out[m[1]] = { en: JSON.parse(m[2]), ko: m[3] ? JSON.parse(m[3]) : null };
  return out;
}
const APP = dict(app);
function slice(src, start, endRe){ const i = src.indexOf(start); if (i < 0) return ""; const rest = src.slice(i); const m = rest.slice(1).search(endRe); return m < 0 ? rest : rest.slice(0, m + 1); }

// ── 1. The bot note in every lobby state, both games, both languages ──
for (const p of ["fast-victorious.html", "stamp.html"]){
  const src = read(p);
  const fn = slice(src, "function botSyncPanel(room, players){", /\n\}\n/) + "\n}";
  check(p + ": found botSyncPanel", fn.length > 100);
  const states = [
    ["host in the lobby", { host: true, coHost: false, status: "lobby", n: 1 }, true],
    ["co-host in the lobby", { host: false, coHost: true, status: "lobby", n: 2 }, true],
    ["guest in the lobby", { host: false, coHost: false, status: "lobby", n: 2 }, false],
    ["host during a round", { host: true, coHost: false, status: "playing", n: 1 }, false],
    ["host with a full room", { host: true, coHost: false, status: "lobby", n: 10, full: true }, true],
  ];
  for (const lang of ["en", "ko"]){
    for (const [name, st, shown] of states){
      const els = {}; const el = id => els[id] || (els[id] = { textContent: "", disabled: false, cls: new Set(["hidden"]),
        classList: { toggle(c, on){ on ? this._s.add(c) : this._s.delete(c); }, add(c){ this._s.add(c); }, remove(c){ this._s.delete(c); }, contains(c){ return this._s.has(c); }, _s: null },
        querySelectorAll: () => [] });
      const ctx = { $: id => { const e = el(id); e.classList._s = e.cls; return e; },
        mpCanManage: () => st.host || st.coHost, MP_MAX_PLAYERS: 10, TPBig: { SMALL: 10 },
        RRG: { t: (k, o) => { const e = APP[k]; let s = e ? (e[lang] || e.en) : k; if (o) Object.keys(o).forEach(x => { s = s.split("{" + x + "}").join(o[x]); }); return s; } } };
      vm.createContext(ctx); vm.runInContext(fn, ctx);
      const players = Array.from({ length: st.n }, (_, i) => ({ playerId: "p" + i }));
      ctx.botSyncPanel({ status: st.status }, players);
      const panelShown = !els.botPanel.cls.has("hidden");
      check(p + " " + lang + ": " + name + " — panel " + (shown ? "shown" : "hidden"), panelShown === shown);
      if (shown){
        const want = st.full ? ctx.RRG.t("sd.roomFullNote", { max: 10 }) : APP["sd.botNote"][lang];
        check(p + " " + lang + ": " + name + " — note in " + lang, els.botNote.textContent === want && (lang === "en" || /[가-힣]/.test(els.botNote.textContent)));
      }
    }
  }
  check(p + ": the note has no fixed text in the markup (the script always writes it)", /<p class="note" id="botNote"><\/p>/.test(src));
  check(p + ": the room render (which a language change re-runs) refreshes the bot panel", /botSyncPanel\(room, players\);/.test(src) && /tp-lang-change", function\(\)\{\s*RRG\.applyI18n\(document\);[\s\S]{0,120}mpRenderRoom\(mpState\.room\);/.test(src));
}
check("solo setup has no bot panel to go stale (the panel lives in the lobby only)", (() => { const s = read("fast-victorious.html"); const i = s.indexOf('id="botPanel"'), j = s.indexOf('id="lobbyPanel"'); return i > j && j > 0; })());

// ── 2. A language change made in another tab ──
const pieces = [
  slice(app, "function lsGet(key)", /\n/) ,
  slice(app, "function lsSet(key, value){", /\n\}\n/) + "\n}",
  'const LANG_KEY = "tp_lang"; const LANG_VALUES = ["en", "ko"];',
  slice(app, "function langPref(){", /\n\}\n/) + "\n}",
  slice(app, "let rrgLangShown = null;", /\nfunction langApply/),
  slice(app, "function langApply(){", /\n\}\n/) + "\n}",
  slice(app, "RRG.setLang = function(value){", /\n\};\n/) + "\n};",
  (app.indexOf("let rrgLangShown") >= 0 ? slice(app, "function rrgLangAdoptAccount(value){", /\n\} catch\(e\)\{\}\n/) + "\n} catch(e){}" : slice(app, "function rrgLangAdoptAccount(value){", /\n\}\n/) + "\n}"),
].join("\n");
check("found the language engine pieces", /rrgLangDrawn/.test(pieces) && /addEventListener\("storage"/.test(pieces) && /RRG\.setLang/.test(pieces));
function engine(){
  const store = {}; const events = []; const listeners = {};
  const ctx = { RRG: { user: null }, rrgLangHeldAs: null, rrgSavePref(){}, rrgEmit(){}, langSyncControls(){}, rrgApplyI18n(){ ctx.applied++; }, applied: 0,
    CustomEvent: function(type, o){ this.type = type; this.detail = o.detail; },
    document: { documentElement: { setAttribute(){}, getAttribute(){ return null; } }, dispatchEvent(e){ events.push(e.detail.lang); } },
    window: { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, navigator: { language: "en-AU" },
      addEventListener(t, f){ listeners[t] = f; } } };
  ctx.window.window = ctx.window; ctx.navigator = ctx.window.navigator;
  vm.createContext(ctx); vm.runInContext(pieces.replace(/window\.addEventListener/g, "window.addEventListener"), ctx);
  return { ctx, store, events, listeners };
}
{ // This page shows English; another tab already wrote "ko"; the user presses 한국어 here.
  const e = engine(); e.ctx.langApply(); e.store.tp_lang = "ko";
  e.ctx.RRG.setLang("ko");
  check("pressing 한국어 after another tab switched still fires the redraw", e.events.join() === "ko");
}
{ // Same, but the account listener reports ko.
  const e = engine(); e.ctx.langApply(); e.store.tp_lang = "ko";
  e.ctx.rrgLangAdoptAccount("ko");
  check("the account's language, already in localStorage from another tab, still redraws this page", e.events.join() === "ko");
}
{ // Another tab writes ko: the storage event arrives.
  const e = engine(); e.ctx.langApply(); e.store.tp_lang = "ko";
  if (!e.listeners.storage) e.listeners.storage = function(){};   // old code had no listener: the checks below then fail, not crash
  e.listeners.storage({ key: "tp_lang" });
  check("a change in another tab is followed at once (static text and redraw)", e.events.join() === "ko" && e.ctx.applied === 2);
  e.listeners.storage({ key: "tp_lang" });
  check("…and only once", e.events.join() === "ko");
  e.listeners.storage({ key: "something_else" });
  check("other keys are ignored", e.events.join() === "ko");
}
{ // No change: nothing fires.
  const e = engine(); e.store.tp_lang = "en"; e.ctx.langApply();
  e.ctx.RRG.setLang("en"); e.ctx.rrgLangAdoptAccount("en");
  check("choosing the language already shown fires nothing", e.events.length === 0);
}
// Origin keeps its own copy of the engine: same two rules.
const org = read("origin.html");
check("Origin follows a language change from another tab", /addEventListener\("storage", function\(ev\)\{\s*if \(ev\.key !== TP_LANG_KEY\) return;[\s\S]{0,200}tpLangApply\(\);[\s\S]{0,120}tp-lang-change/.test(org));
check("Origin's sign-in adoption fires the redraw when the language changes", /var shown = document\.documentElement\.getAttribute\("lang"\);[\s\S]{0,200}tpLangApply\(\);\s*if \(shown !== v\) \{ try \{ document\.dispatchEvent\(new CustomEvent\("tp-lang-change"/.test(org));
// Sweep: no page decides a language change by comparing with localStorage.
const bad = [];
fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f)).forEach(f => {
  read(f).split("\n").forEach(l => { if (/value !== langPref\(\)\)\{?\s*$|changed = value !== langPref\(\)/.test(l)) bad.push(f + ": " + l.trim()); });
});
check("no language change is judged against localStorage" + (bad.length ? " — " + bad.join(" | ") : ""), !bad.length);

console.log("check-v2612: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
