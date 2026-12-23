// check-v2642 — every shared script loads without throwing (v2.64.2).
// Root cause on 23 Dec 2026: v2.63.0 assigned RRG.holdingStrongCount,
// RRG.syncTrackers and RRG.trackersFromStats at the top level ABOVE
// `const RRG = {` — a use before the declaration throws, so app-common.js
// stopped part-way and every page (both games included) lost its shell,
// its pickers and its multiplayer. The regex checks never run the file.
// Fails if: app-common.js (or the other shared scripts) throws while
// loading; any top-level line touches RRG before `const RRG` is declared.
// node tests/check-v2642.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

const el = () => ({ style:{}, classList:{ add(){}, remove(){}, toggle(){}, contains(){ return false; } }, setAttribute(){}, getAttribute(){ return null; },
  addEventListener(){}, appendChild(){}, querySelector(){ return null; }, querySelectorAll(){ return []; }, innerHTML:"", textContent:"" });
const doc = { documentElement: el(), body: el(), head: el(), getElementById(){ return null; }, querySelector(){ return null; }, querySelectorAll(){ return []; },
  createElement(){ return el(); }, addEventListener(){}, readyState: "loading", fonts: null, cookie: "" };
const store = {};
const ctx = { console: { log(){}, warn(){}, error(){} }, setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){}, Date, Math, JSON, Promise, URLSearchParams,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem(){} },
  sessionStorage: { getItem: () => null, setItem(){}, removeItem(){} }, navigator: { language: "en" },
  location: { search: "", href: "https://testinzon.github.io/home.html", pathname: "/home.html", hostname: "testinzon.github.io" },
  document: doc, matchMedia: () => ({ matches: false, addEventListener(){} }), requestAnimationFrame: () => 0, CustomEvent: function(){}, addEventListener(){}, innerWidth: 1280 };
ctx.window = ctx; vm.createContext(ctx);
function tryRun(code){ try { return vm.runInContext(code, ctx); } catch(e){ return false; } }
for (const f of ["icons.js", "translations-niv2011.js", "translations-niv1984.js", "translations-korean.js", "firebase-config.js", "app-common.js", "lobby.js"]){
  let err = null;
  try { vm.runInContext(read(f), ctx, { filename: f }); } catch(e){ err = e; }
  check(f + " loads without throwing" + (err ? " (" + String(err.message || err).slice(0, 120) + ")" : ""), !err);
}
check("RRG and its string table exist after loading", !!tryRun("typeof RRG === 'object' && typeof RRG.t === 'function' && RRG.t('sd.lv.title') === 'Match lobby'", ctx));
check("the moved helpers are on RRG", !!tryRun("typeof RRG.holdingStrongCount === 'function' && typeof RRG.syncTrackers === 'function' && typeof RRG.trackersFromStats === 'function'", ctx));
// Sweep: no top-level statement touches RRG above its declaration.
const app = read("app-common.js");
const declAt = app.indexOf("\nconst RRG = {");
const early = app.slice(0, declAt).split("\n").map((l, i) => [i + 1, l]).filter(([, l]) => /^(RRG\b|\(RRG|RRG\[)/.test(l));
check("no top-level line uses RRG before `const RRG`" + (early.length ? " (lines " + early.map(e => e[0]).join(", ") + ")" : ""), declAt > 0 && !early.length);
console.log("check-v2642: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
