// check-v2430 — the cover-art comic look, site-wide (v2.43.0).
// node tests/check-v2430.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(name, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + name); } }
const live = ["index.html","home.html","friends.html","profile.html","settings.html","origin.html","fast-victorious.html","stamp.html"];
const dormant = ["impostor.html","messages.html"];
const css = read("comic.css");
for (const p of live){
  const h = read(p), head = h.slice(0, h.indexOf("</head>"));
  const at = head.lastIndexOf('href="comic.css"');
  check("comic: " + p + " loads comic.css", at > -1);
  check("comic: " + p + " loads it after every other stylesheet and style block",
    at > head.lastIndexOf('href="app.css"') && at > head.lastIndexOf('href="game-frame.css"') && at > head.lastIndexOf("</style>"));
  check("comic: " + p + " loads the comic fonts", /family=Bangers/.test(head));
}
for (const p of dormant) check("comic: dormant " + p + " untouched", !/comic\.css/.test(read(p)));
// Legibility: reading text never changes
check("legibility: no rule restyles body text font", !/(^|\})\s*body\s*\{[^}]*font-family/.test(css));
check("legibility: no rule targets plain paragraphs", !/(^|[\s,}])p\s*[{,]/.test(css));
check("legibility: Origin's verse containers are not targeted", !/\.(verse|chapter|ch-text|passage)\b/.test(css));
check("dark theme: comic paper and shadow redefined for dark", /html\[data-theme="dark"\]\{[^}]*--comic-paper/.test(css));
check("motion: press-down effect off under reduced motion", /prefers-reduced-motion[\s\S]*button:active/.test(css));
for (const p of ["home.html","origin.html"]) check("clean: " + p + " uses the clean register", /<body class="comic-clean">/.test(read(p)));
check("clean: no speed lines or halftone in the clean register", (function(){ const m = css.match(/body\.comic-clean\{[^}]*\}/); return !!m && !/conic|1\.2px/.test(m[0]); })());
console.log("check-v2430: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
