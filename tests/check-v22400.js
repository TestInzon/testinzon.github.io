// check-v22400 — nothing bare shows under the wallpaper while a phone's keyboard is open (the owner, 25 December
// 2026, in a race, Brave on a folding phone: "the wallpaper rose up too high and the black started showing", and
// after v2.236.0: "Still there"). check-v22220 missed it: it measures layers against the screen while the address
// bar slides. This strip lies past the END of the page, where a browser paints only the page's plain colour.
// v2.236.0 leaned on finding out which browser it is. Nothing here may: the viewport line stands in every page, and
// where a page is slid all the same, that plain colour is the wallpaper's own edge.
// Fails if: a page lacks the line or keyboard.js, the browser is asked for its name, the wallpaper moves or changes
// size, folding or the address bar confuses it, a game has no edge colour or black, a new wallpaper is left out, or
// something that stands at the bottom of the screen would climb onto the keyboard without a reason here.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
const js = read("keyboard.js"), code = js.replace(/\/\*[\s\S]*?\*\//g, ""), app = read("app.css").replace(/\/\*[\s\S]*?\*\//g, "");

function world(finger, search){
  const on = {}, cls = new Set(), late = [], added = [];
  const style = () => ({ setProperty(k, v){ this[k] = v; }, removeProperty(k){ delete this[k]; } });
  const bg = { id: "", style: style() }, dots = { id: "projBg", style: style() }, w = { innerWidth: 475, innerHeight: 590, location: { search: search || "" }, matchMedia: () => ({ matches: finger }), addEventListener: (k, f) => { on[k] = f; } };
  const doc = { activeElement: { tagName: "BODY" }, currentScript: { src: "https://x/keyboard.js?v=9" }, head: { appendChild: e => added.push(e.src) }, createElement: () => ({}), documentElement: { classList: { toggle: (c, v) => v ? cls.add(c) : cls.delete(c) } }, querySelectorAll: () => [bg, dots], addEventListener: (k, f) => { on[k] = f; } };
  // the art follows the height of the screen unless it is held
  const look = (el, after) => after ? { backgroundImage: "wash-" + w.innerHeight } : { height: el.style.height || w.innerHeight + 56 + "px", backgroundSize: el.style.backgroundSize || "auto " + w.innerHeight + "px", backgroundPosition: el.style.backgroundPosition || "-" + w.innerHeight + "px 35%" };
  vm.runInNewContext(js, { window: w, document: doc, getComputedStyle: look, setTimeout: f => late.push(f) });
  const seen = () => JSON.stringify([look(bg), look(dots).height, cls.has("kb-open") ? bg.style["--kb-wash"] : look(bg, true).backgroundImage]);
  return { cls, bg, dots, added, seen, focus(t, type){ doc.activeElement = { tagName: t || "TEXTAREA", type }; if (on.focusin) on.focusin(); }, blur(){ doc.activeElement = { tagName: "BODY" }; if (on.focusout) on.focusout(); late.splice(0).forEach(f => f()); }, size(x, y){ w.innerWidth = x; w.innerHeight = y; if (on.resize) on.resize(); } };
}
{ const a = world(true); a.focus(); const was = a.seen(); a.size(475, 321); check("the page gets shorter: the wallpaper keeps its size, its place and its wash", a.seen() === was && a.cls.has("kb-open"));
  a.focus("INPUT", "text"); a.size(475, 340); check("from one box to the next, with a taller row of keys", a.seen() === was);
  a.size(475, 590); check("the keyboard closes and nothing is held", a.seen() === was && !a.cls.has("kb-open") && !a.bg.style.height && !a.dots.style.height);
  a.size(475, 321); check("the same box tapped again", a.seen() === was && a.cls.has("kb-open")); }
{ const a = world(true); a.focus(); a.size(475, 321); a.size(798, 300); check("unfolded while typing: the wallpaper takes its new shape", !a.cls.has("kb-open") && !a.bg.style.height);
  a.size(798, 560); const was = a.seen(); a.size(798, 300); check("and is held there the next time the keys come up", a.cls.has("kb-open") && a.seen() === was); a.size(475, 321); a.size(475, 590); check("folded again: nothing is left behind", !a.cls.has("kb-open") && !a.bg.style.height); }
{ const a = world(true); a.focus(); a.size(475, 534); check("the address bar alone sets nothing off", !a.cls.has("kb-open")); }
{ const a = world(true); a.size(475, 300); check("a split screen with nobody typing is not a keyboard", !a.cls.has("kb-open")); }
{ const a = world(true); a.focus(); check("typing is marked, so a slid page has the wallpaper's colour", a.cls.has("typing")); a.blur(); check("and unmarked after", !a.cls.has("typing")); a.focus("INPUT", "checkbox"); check("a tick box is not typing", !a.cls.has("typing")); }
{ const a = world(false); a.focus(); a.size(475, 321); check("a computer with a mouse is left as it was", !a.cls.size); }
check("the numbers load only when asked for", !world(true).added.length && world(false, "?numbers").added[0] === "tools/numbers.js?v=9" && !/fetch|XMLHttp|sendBeacon|localStorage|cookie|name\b.*RRG/.test(read("tools/numbers.js").replace(/\/\*[\s\S]*?\*\//g, "")));
check("no browser is asked for its name", !/userAgent|navigator/.test(code));
{ const edges = ["fv", "stamp", "imp"].map(g => (app.match(new RegExp("html\\.typing body\\." + g + "-page\\{ --edge:#([0-9A-F]{6})")) || [])[1]); check("each game has the colour of its wallpaper's edge, and none is black", edges.every(h => h && parseInt(h.slice(0, 2), 16) + parseInt(h.slice(2, 4), 16) + parseInt(h.slice(4), 16) > 70));
  check("that colour is the page's own, and the wallpaper melts into it", /html\.typing body\.game-page\{ background-color:var\(--edge\)/.test(app) && /html\.typing:not\(\.kb-open\) body\.game-page \.game-bg::before\{[^}]*linear-gradient\(0deg, var\(--edge\) calc\(100lvh - 100svh\), transparent/.test(app)); }

const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "showdown.html" && f !== "busy.html");   // showdown.html only sends on to the game
check("every page has it, right after a viewport line that asks for room, and before anything is drawn: " + pages.filter(p => !/<meta name="viewport" content="width=device-width, initial-scale=1\.0, interactive-widget=resizes-content">\n(<script src="one-app\.js\?v=[\d.]+"><\/script>\n)?<script src="keyboard\.js\?v=/.test(read(p))).join(), pages.every(p => /<meta name="viewport" content="width=device-width, initial-scale=1\.0, interactive-widget=resizes-content">\n(<script src="one-app\.js\?v=[\d.]+"><\/script>\n)?<script src="keyboard\.js\?v=/.test(read(p))));
const held = (js.match(/querySelectorAll\("([^"]+)"\)/) || [])[1].split(", "), CLIMBS = {   // may stand above the keyboard
  ".rrg-toast": "a message that should be read", "#achToast": "a message that should be read", ".invite-banner": "a message that should be read", "html .tpc-note": "a message that should be read",
  ".sh-float": "says for a moment what a finished chapter earned", ".zoom-readout": "shows for a second after zooming", ".save-indicator": "says that it was saved", ".wr-sync-indicator": "says that it was saved", ".imp-narrator": "the narrator's words", "#fvEdge::after": "the glow at the edge, gone while typing",
  ".vl-ask": "somebody is at your door: a message that should be read",
  ".undo-foot": "Undo for six seconds after a switch, on pages with no box to type in",
  ".tip": "a line under a game's opening film, where nobody types",
  ".wh-found .wh-left:not(:has(.wh-us)) .wh-btns": "Next, for somebody alone: there is nothing to type in",
  ".sd-sheet": "the chat itself: as high as what is left of the screen" };
const hides = (app.match(/((?:html\.kb-open [^{,]+,?\s*)+)\{\s*visibility:hidden;/) || ["", ""])[1].split(",").map(s => s.replace(/html\.kb-open|body\.game-page/g, "").trim()), strays = [], walls = [];
for (const f of fs.readdirSync(root).filter(f => /\.(css|html)$/.test(f))){ let s = read(f); if (/html$/.test(f)) s = [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n");
  for (const m of s.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{([^{}]*)\}/g)){ const sel = m[1].trim(), b = m[2]; if (!/position:\s*fixed/.test(b)) continue;
    if (/z-index:\s*-/.test(b) && !/\.stage-decor$/.test(sel) /* off on every game page */ && !held.some(h => sel.endsWith(h))) walls.push(f + " " + sel);
    if (/(^|;|\s)bottom:/.test(b) && !/(^|;|\s)(top|inset):/.test(b) && !CLIMBS[sel] && !hides.some(h => h && sel.endsWith(h))) strays.push(f + " " + sel); } }
check("every wallpaper is held: " + walls.join("; "), !walls.length && held.length === 3);
check("what stands at the bottom stays there, or has a reason to climb: " + strays.join("; "), !strays.length);
check("the dots are not drawn anew for the keyboard", /classList\.contains\("kb-open"\)\) return;/.test(read("app-common.js")) && /classList\.contains\("kb-open"\)\) return;/.test(read("origin.html")));
console.log((fail ? "FAILED" : "OK") + " check-v22400: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
