// check-v22360 — nothing bare shows under the wallpaper while a phone's keyboard is open (the owner, 25 December
// 2026, in a race, Brave on Android: "the wallpaper rose up too high and the black started showing").
// check-v22220 missed it: it measures layers against the screen while the address bar slides. This strip lies past
// the END of the page, where no layer can paint: Brave hides its bottom bar for the keyboard and still counts it.
// keyboard.js asks those browsers for the other way of making room. This check plays it with pretend browsers.
// Fails if: a page lacks it or loads it late, another browser is changed, the wallpaper moves or changes size, the
// address bar alone sets it off, a page keeps the hold, a new wallpaper is left out, or something that stands at
// the bottom of the screen would climb onto the keyboard without a reason here.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
const js = read("keyboard.js"), app = read("app.css").replace(/\/\*[\s\S]*?\*\//g, "");
const UA = { brave: "Mozilla/5.0 (Linux; Android 16; K) Chrome/155.0.0.0 Mobile Safari/537.36", edge: "Mozilla/5.0 (Linux; Android 16; K) Chrome/155.0.0.0 Mobile Safari/537.36 EdgA/155.0.0.0", iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1", desk: "Mozilla/5.0 (X11; Linux x86_64) Chrome/155.0.0.0 Safari/537.36" };

function world(ua, brave){
  const on = {}, cls = new Set(), meta = { c: "width=device-width, initial-scale=1.0", getAttribute: () => meta.c, setAttribute: (k, v) => { meta.c = v; } };
  const style = () => ({ setProperty(k, v){ this[k] = v; }, removeProperty(k){ delete this[k]; } });
  const bg = { id: "", style: style() }, dots = { id: "projBg", style: style() }, w = { innerWidth: 475, innerHeight: 590, addEventListener: (k, f) => { on[k] = f; } };
  const doc = { activeElement: { tagName: "BODY" }, documentElement: { classList: { toggle: (c, v) => v ? cls.add(c) : cls.delete(c) } }, querySelector: () => meta, querySelectorAll: () => [bg, dots], addEventListener: (k, f) => { on[k] = f; } };
  // the art follows the height of the screen unless it is held
  const look = (el, after) => after ? { backgroundImage: "wash-" + w.innerHeight } : { height: el.style.height || w.innerHeight + 56 + "px", backgroundSize: el.style.backgroundSize || "auto " + w.innerHeight + "px", backgroundPosition: el.style.backgroundPosition || "-" + w.innerHeight + "px 35%" };
  vm.runInNewContext(js, { window: w, document: doc, navigator: { userAgent: ua, brave: brave ? {} : undefined }, getComputedStyle: look });
  const seen = () => JSON.stringify([look(bg), look(dots).height, cls.has("kb-open") ? bg.style["--kb-wash"] : look(bg, true).backgroundImage]);
  return { meta, cls, bg, dots, seen, focus(t){ doc.activeElement = { tagName: t || "TEXTAREA" }; if (on.focusin) on.focusin(); }, size(x, y){ w.innerWidth = x; w.innerHeight = y; if (on.resize) on.resize(); } };
}
for (const [n, ua, brave] of [["Brave", UA.brave, true], ["Edge", UA.edge, false]]){
  const a = world(ua, brave); check(n + " on Android makes the page shorter", /initial-scale=1\.0, interactive-widget=resizes-content$/.test(a.meta.c));
  a.focus(); const was = a.seen(); a.size(475, 321); check(n + ": the wallpaper keeps its size, its place and its wash", a.seen() === was && a.cls.has("kb-open"));
  a.focus("INPUT"); a.size(475, 340); check(n + ": from one box to the next, with a taller row of keys", a.seen() === was);
  a.size(475, 590); check(n + ": the keyboard closes and nothing is held", a.seen() === was && !a.cls.has("kb-open") && !a.bg.style.height && !a.dots.style.height); }
{ const a = world(UA.brave, true); a.focus(); a.size(475, 534); check("the address bar alone sets nothing off", !a.cls.has("kb-open")); a.size(700, 321); check("turning or unfolding the phone sets nothing off", !a.cls.has("kb-open")); }
{ const a = world(UA.brave, true); a.focus(); a.size(475, 321); a.size(700, 300); check("unfolded while typing: the wallpaper takes its new shape", !a.cls.has("kb-open") && !a.bg.style.height); }
{ const a = world(UA.brave, true); a.size(475, 300); check("a split screen with nobody typing is not a keyboard", !a.cls.has("kb-open")); }
for (const [n, ua, brave] of [["Chrome on Android", UA.brave, false], ["an iPhone, Brave too", UA.iphone, true], ["a computer, Brave too", UA.desk, true]]){ const a = world(ua, brave); a.focus(); a.size(475, 321); check(n + " is left as it was", !/interactive/.test(a.meta.c) && !a.cls.size); }

const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "showdown.html");   // showdown.html only sends on to the game
check("every page has it, right after the viewport line and before anything is drawn: " + pages.filter(p => !/<meta name="viewport"[^>]*>\n<script src="keyboard\.js\?v=/.test(read(p))).join(), pages.every(p => /<meta name="viewport"[^>]*>\n<script src="keyboard\.js\?v=/.test(read(p))));
const held = (js.match(/querySelectorAll\("([^"]+)"\)/) || [])[1].split(", "), CLIMBS = {   // may stand above the keyboard
  ".rrg-toast": "a message that should be read", "#achToast": "a message that should be read", ".invite-banner": "a message that should be read", "html .tpc-note": "a message that should be read",
  ".zoom-readout": "shows for a second after zooming", ".save-indicator": "says that it was saved", ".wr-sync-indicator": "says that it was saved", ".imp-narrator": "the narrator's words", "#fvEdge::after": "the glow at the edge, gone while typing",
  ".sd-sheet": "the chat itself: as high as what is left of the screen" };
const hides = (app.match(/((?:html\.kb-open [^{,]+,?\s*)+)\{\s*visibility:hidden;/) || ["", ""])[1].split(",").map(s => s.replace(/html\.kb-open|body\.game-page/g, "").trim()), strays = [], walls = [];
for (const f of fs.readdirSync(root).filter(f => /\.(css|html)$/.test(f))){ let s = read(f); if (/html$/.test(f)) s = [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n");
  for (const m of s.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{([^{}]*)\}/g)){ const sel = m[1].trim(), b = m[2]; if (!/position:\s*fixed/.test(b)) continue;
    if (/z-index:\s*-/.test(b) && !/\.stage-decor$/.test(sel) /* off on every game page */ && !held.some(h => sel.endsWith(h))) walls.push(f + " " + sel);
    if (/(^|;|\s)bottom:/.test(b) && !/(^|;|\s)(top|inset):/.test(b) && !CLIMBS[sel] && !hides.some(h => h && sel.endsWith(h))) strays.push(f + " " + sel); } }
check("every wallpaper is held: " + walls.join("; "), !walls.length && held.length === 2);
check("what stands at the bottom stays there, or has a reason to climb: " + strays.join("; "), !strays.length);
check("the dots are not drawn anew for the keyboard", /classList\.contains\("kb-open"\)\) return;/.test(read("app-common.js")) && /classList\.contains\("kb-open"\)\) return;/.test(read("origin.html")));
console.log((fail ? "FAILED" : "OK") + " check-v22360: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
