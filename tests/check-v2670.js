// check-v2670 — no emoji in the site's labels, anywhere (v2.67.0).
// Root cause (the owner's Today card screenshot, 24 Dec 2026): labels were
// written with emoji, and every device draws emoji its own way — Apple's
// 📅 always reads "Jul 17". The owner chose a glossy look without emoji labels;
// the lobby had been cleaned up, but ~500 more stood in headings,
// buttons, the menu, settings, sign-in, status lines and chat events.
// Labels now use the drawn icon kit (icons.css from tools/build-icons.js,
// which label gets which icon in icons.js).
// Fails if any site file has an emoji in its code or markup (comments
// aside), except the achievement and Fast & Victorious title badges
// (their `emoji:` art, for the owner to decide; Impostor's unmask card has
// pictures since v2.90.0); if a page stops loading the kit; if a mapped key or icon is
// missing; or if a label stops getting its icon in English or Korean.
// node tests/check-v2670.js
const fs = require("fs"), path = require("path"), vm = require("vm"), cp = require("child_process");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const EMOJI = /(?![©®™])\p{Extended_Pictographic}|\uFE0F|\p{Regional_Indicator}/u;
// Code with comments taken out (strings and markup kept), so a comment
// may still name an emoji but nothing a reader sees can.
function jsCode(src){
  let out = "", i = 0; const n = src.length;
  while (i < n){
    const c = src[i], d = src[i + 1];
    if (c === "/" && d === "/"){ const j = src.indexOf("\n", i); i = j < 0 ? n : j; continue; }
    if (c === "/" && d === "*"){ const j = src.indexOf("*/", i + 2); i = j < 0 ? n : j + 2; continue; }
    if (c === '"' || c === "'" || c === "`"){
      let j = i + 1;
      while (j < n && src[j] !== c){ if (src[j] === "\\") j++; else if (src[j] === "\n" && c !== "`") break; j++; }
      out += src.slice(i, j + 1); i = j + 1; continue;
    }
    out += c; i++;
  }
  return out;
}
function cssCode(src){ return src.replace(/\/\*[\s\S]*?\*\//g, ""); }
function htmlCode(src){
  return src.replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g, (a, o, b, c) => o + jsCode(b) + c)
    .replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g, (a, o, b, c) => o + cssCode(b) + c);
}
// v2.154.0: the copied invite is a message to a friend, not the page, and the owner asked for emojis in it.
const ALLOW = [/\bemoji:\s*"[^"]*"/g, /"sd\.inviteLine[^\n]*/g, /\bline[12]: \{ en: "[^\n]*/g];
const site = fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f) && !/^translations-/.test(f));
check("site files found", site.length > 25);
let exempt = 0;
for (const f of site){
  const src = read(f);
  let code = f.endsWith(".html") ? htmlCode(src) : f.endsWith(".css") ? cssCode(src) : jsCode(src);
  for (const re of ALLOW) code = code.replace(re, m => { if (re === ALLOW[0] && EMOJI.test(m)) exempt++; return ""; });
  const bad = code.split("\n").filter(l => EMOJI.test(l));
  check(f + ": no emoji outside comments" + (bad.length ? " — " + bad.length + " line(s), first: " + bad[0].trim().slice(0, 90) : ""), !bad.length);
}
// An escaped emoji in a string (\uD83C…) is still an emoji.
for (const f of site){
  const code = f.endsWith(".html") ? htmlCode(read(f)) : f.endsWith(".js") ? jsCode(read(f)) : "";
  const esc = (code.match(/\\u(?:D83[C-E]|FE0F|2[67][0-9A-Fa-f]{2})|&#x1F[0-9A-Fa-f]{3};/g) || []);
  check(f + ": no escaped emoji", !esc.length);
}
// v2.70.0: + the study-goal badge (goal_kept).
check("no badge emoji left: achievements and titles carry drawn art (found " + exempt + ")", exempt === 0);   // v2.91.0: the 47 emoji fields became art
// the kit
let fresh = true; try { cp.execFileSync("node", [path.join(root, "tools", "build-icons.js"), "--check"], { stdio: "pipe" }); } catch (e) { fresh = false; }
check("icons.css matches tools/build-icons.js", fresh);
const { ICONS } = require(path.join(root, "tools", "build-icons.js"));
const win = {}; vm.runInNewContext(read("icons.js"), { window: win });
const KEY = win.TPIcons.KEY;
const strings = read("app-common.js") + read("origin.html");
for (const k of Object.keys(KEY)){
  check(k + ": the key is in the string table", strings.includes('"' + k + '":'));
  const name = KEY[k].replace(/^dot-.*/, "dot");
  check(k + ": icon '" + KEY[k] + "' is in the kit", !!ICONS[name]);
}
// v2.67.1: Home's "Open Origin" / "Play" pills style every span inside them
// (.tile-cta span gets a gradient), which painted over the icon. The icon's
// paint must win over any "X span" rule.
const kit = read("icons.css");
check("the icon's paint can't be taken over by a page's span rule", /\.tp-ic\{[^}]*background:currentColor !important;[^}]*border:0 !important;[^}]*padding:0 !important;/.test(kit));
check("coloured dots keep their colour over the paint", /\.tp-c-green\{ background:#12B76A !important; \}/.test(kit));
check("Home's grand headings space the icon with their own gap, not twice", /body\.grand \.panel > h2 > \.tp-ic\{ margin-right:0; \}/.test(kit));
check("dot colours are in the kit", ["green", "amber", "red"].every(c => read("icons.css").includes(".tp-c-" + c + "{")));
// every page loads the kit, icons.js before the shared script
for (const p of site.filter(f => f.endsWith(".html") && f !== "showdown.html" && f !== "busy.html" && f !== "emailed.html")){   // emailed.html draws one tick of its own
  const s = read(p), i = s.search(/<script src="icons\.js(\?v=[0-9.]+)?"><\/script>/), a = s.search(/<script src="app-common\.js/);
  check(p + ": loads icons.css", /<link rel="stylesheet" href="icons\.css(\?v=[0-9.]+)?">/.test(s));
  check(p + ": loads icons.js" + (a >= 0 ? " before app-common.js" : ""), i >= 0 && (a < 0 || i < a));
}
check("showdown.html is only a redirect", !/<button|<h[12]/.test(read("showdown.html")));
// behaviour: run icons.js + app-common.js and paint a label in both languages
const mk = () => ({ style:{}, classList:{ add(){}, remove(){}, toggle(){}, contains(){ return false; } }, setAttribute(){}, getAttribute(){ return null; },
  addEventListener(){}, appendChild(){}, querySelector(){ return null; }, querySelectorAll(){ return []; }, innerHTML:"", textContent:"" });
const doc = { documentElement: mk(), body: mk(), head: mk(), getElementById(){ return null; }, querySelector(){ return null; }, querySelectorAll(){ return []; },
  createElement(){ return mk(); }, addEventListener(){}, readyState: "loading", fonts: null, cookie: "" };
const store = {};
const ctx = { console: { log(){}, warn(){}, error(){} }, setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){}, Date, Math, JSON, Promise, URLSearchParams,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem(){} },
  sessionStorage: { getItem: () => null, setItem(){}, removeItem(){} }, navigator: { language: "en" },
  location: { search: "", href: "https://testinzon.github.io/home.html", pathname: "/home.html", hostname: "testinzon.github.io" },
  document: doc, matchMedia: () => ({ matches: false, addEventListener(){} }), requestAnimationFrame: () => 0, CustomEvent: function(){}, addEventListener(){}, innerWidth: 1280 };
ctx.window = ctx; vm.createContext(ctx);
let loaded = true;
for (const f of ["icons.js", "translations-niv2011.js", "translations-niv1984.js", "translations-korean.js", "firebase-config.js", "app-common.js"]){
  try { vm.runInContext(read(f), ctx, { filename: f }); } catch (e) { loaded = false; console.log("  (" + f + ": " + e.message + ")"); }
}
check("icons.js and the shared scripts load together", loaded);
const run = c => { try { return vm.runInContext(c, ctx); } catch (e) { return "ERR " + e.message; } };
check("RRG.label puts the icon in front (English)", run('RRG.label("home.studyH")') === '<span class="tp-ic tp-ic-book" aria-hidden="true"></span>Study');
check("RRG.ic draws a coloured dot", run('RRG.ic("dot-green")') === '<span class="tp-ic tp-ic-dot tp-c-green" aria-hidden="true"></span>');
// a fake element for rrgApplyI18n
run(`var __el = { attrs: { "data-i18n": "set.musicH" }, html: "", get textContent(){ return this.html; }, set textContent(v){ this.html = v; this.firstElementChild = null; },
  get innerHTML(){ return this.html; }, set innerHTML(v){ this.html = v; this.firstElementChild = null; }, firstElementChild: null,
  getAttribute(n){ return this.attrs[n] || null; }, insertAdjacentHTML(w, h){ this.html = h + this.html; this.firstElementChild = { classList: { contains: c => c === "tp-ic" } }; } };
  var __root = { querySelectorAll(sel){ return sel === "[data-i18n]" ? [__el] : []; } };`);
run("RRG.applyI18n(__root); RRG.applyI18n(__root);");
check("data-i18n label painted with its icon, once (English)", run("__el.html") === '<span class="tp-ic tp-ic-music" aria-hidden="true"></span>Music');
store["tp-lang"] = "ko"; run("try { localStorage.setItem('tp-lang', 'ko'); } catch(e){}");
const ko = run('RRG.label("home.studyH")');
check("Korean label carries the same icon", /^<span class="tp-ic tp-ic-book" aria-hidden="true"><\/span>/.test(ko) && !EMOJI.test(ko));
console.log("check-v2670: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
