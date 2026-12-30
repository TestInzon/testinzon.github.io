// check-v2430 — the cover-art comic look, site-wide (v2.43.0).
// node tests/check-v2430.js
// v2.46.0: the comic look now covers the two game pages only (the owner, "All Yes"
// to the hub pages going back to the calm look); the clean register retired.
// Those pins moved to check-v2460.js.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
// v2.46.2: pages link local files with ?v= cache-busters; the pins read them without.
const read = f => { const t = fs.readFileSync(path.join(root, f), "utf8"); return /\.html$/.test(f) ? t.replace(/\?v=[\w.]+"/g, '"') : t; };
let pass = 0, fail = 0;
function check(name, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + name); } }
const live = ["fast-victorious.html","stamp.html","impostor.html"];   // Impostor since v2.141.0
const css = read("comic.css");
for (const p of live){
  const h = read(p), head = h.slice(0, h.indexOf("</head>"));
  const at = head.lastIndexOf('href="comic.css"');
  check("comic: " + p + " loads comic.css", at > -1);
  check("comic: " + p + " loads it after every other stylesheet and style block",
    at > head.lastIndexOf('href="app.css"') && at > head.lastIndexOf('href="game-frame.css"') && at > head.lastIndexOf("</style>"));
  check("comic: " + p + " loads the comic fonts", /family=Bangers/.test(head));
}
// Legibility: reading text never changes
check("legibility: no rule restyles body text font", !/(^|\})\s*body\s*\{[^}]*font-family/.test(css));
check("legibility: no rule targets plain paragraphs", !/(^|[\s,}])p\s*[{,]/.test(css));
check("legibility: Origin's verse containers are not targeted", !/\.(verse|chapter|ch-text|passage)\b/.test(css));
check("dark theme: comic paper and shadow redefined for dark", /html\[data-theme="dark"\]\{[^}]*--comic-paper/.test(css));
check("motion: press-down effect off under reduced motion", /prefers-reduced-motion: reduce\)\{ (\[data-press\])?\[data-held\]\{ translate:none; \}/.test(require("fs").readFileSync(require("path").join(__dirname, "..", "press.css"), "utf8"))); // v2.252.0: press.css presses, for every page
console.log("check-v2430: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
