// check-v22520 — one way to press, on every page (the owner, 25 December 2026, on a player's card in a lobby: "a blue
// rectangular overlay appears over it"). The browser's square was off since v2.2.0, but for a LIST of things, and that
// card wasn't on it. Reads the files; tests/press.mjs presses everything in a real browser.
// Fails if: a page lacks press.css or press.js, the square is switched on or off anywhere else, a second rule gives a
// pressed thing a shadow or pushes it down, or a hand shows only for a mouse (then a finger would get no answer).
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "showdown.html" && f !== "busy.html"); // showdown.html only sends on to the game
const lacks = pages.filter(p => !/<link rel="stylesheet" href="press\.css\?v=[\d.]+">\n<script src="press\.js\?v=[\d.]+"><\/script>/.test(read(p))); check("every page has it: " + lacks.join(), !lacks.length);
const css = bare(read("press.css")), js = read("press.js");
check("the browser's square is off for the whole page", /^\s*html\{ -webkit-tap-highlight-color:transparent; \}/.test(css));
const files = fs.readdirSync(root).filter(f => /\.(css|html|js)$/.test(f) && f !== "press.css"), square = [], second = [], mouse = [];
for (const f of files){ let s = bare(read(f)); for (const m of s.matchAll(/tap-highlight-color\s*:\s*([^;}]+)/g)) if (!/transparent/.test(m[1])) square.push(f);
  if (/js$/.test(f)) continue; if (/html$/.test(f)) s = [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n");
  for (const m of s.matchAll(/([^{};]*:active[^{}]*)\{([^{}]*)\}/g)) if (/box-shadow\s*:(?!\s*none)|translate\s*:|transform\s*:[^;]*translate(?:Y|3d)?\((?!-)/.test(m[2])) second.push(f + " " + m[1].trim()); // shrinking a little as well is fine, and so is what stands on its middle or is lifted (it starts with a minus)
  for (const m of s.matchAll(/@media[^{]*hover:\s*hover[^{]*\{((?:[^{}]*\{[^{}]*\})*)/g)) if (/cursor:\s*pointer/.test(m[1])) mouse.push(f); }
check("nobody switches it on: " + square.join(), !square.length); check("one place says what a press looks like: " + second.join("; "), !second.length); check("a hand isn't only for a mouse: " + mouse.join(), !mouse.length);
check("whatever shows a hand is pressable: no list to fall off", /cursor === "pointer"/.test(js) && /inset 0 0 0 100vmax/.test(css));
check("the players' cards show a hand in all three games", /\.mp-list li\[data-player-row\]\{ cursor:pointer/.test(read("app.css")) && /li\[data-imp-player-row\]\{[^}]*cursor:pointer/.test(read("app.css")));
check("a held finger selects no words on a button or card, Origin's words stay free", /\[data-press="touch"\]:not\(\.blank\)\{[^}]*user-select:none/.test(css));
console.log((fail ? "FAILED" : "OK") + " check-v22520: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
