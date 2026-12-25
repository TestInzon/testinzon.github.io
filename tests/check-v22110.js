// check-v22110 — a game opens whole (v2.211.0, the owner, 25 Dec 2026, on a video about
// animation: "see what you can learn from here and implement to 13 pages").
// Fails if: a game's page can paint half built, the curtain could stay down, or a page
// misses motion.css. What is really seen is measured by tests/opening.mjs (run-all.sh runs it).
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const css = read("motion.css").replace(/\/\*[\s\S]*?\*\//g, ""), run = read("tests/run-all.sh");
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html")), shell = pages.filter(p => /href="shell-pills\.css/.test(read(p)));
check("every page with the menu loads motion.css (" + shell.length + ")", shell.length >= 12 && shell.every(p => /<link rel="stylesheet" href="motion\.css\?v=[\d.]+">/.test(read(p))));
// Every game page, a new one too: the class goes on before anything can paint, and off when the code has run.
const games = pages.filter(p => /<body class="game-page/.test(read(p)));
check("the three games are found", ["stamp.html", "fast-victorious.html", "impostor.html"].every(g => games.includes(g)));
games.forEach(p => { const h = read(p), first = h.slice(h.search(/<body class="game-page/)).replace(/^<body[^>]*>\s*/, "");
  check(p + ": the curtain is the first thing in the page", /^<script>[^<]*classList\.add\("game-opening"\)/.test(first));
  check(p + ": and is lifted when the page is ready, whatever loads later", /^<script>[^<]*addEventListener\("DOMContentLoaded", function\(\)\{ h\.classList\.remove\("game-opening"\); \}\)/.test(first)); });
check("only the backdrop stands while it is down", /html\.game-opening body > :not\(\.game-bg\):not\(#projBg\)\{ visibility:hidden !important; \}/.test(css));
check("the dots wait half a second and take no taps", /body::after\{[^}]*pointer-events:none[^}]*animation:gameOpening [\d.]+s ease-in-out \.5s infinite/.test(css));
check("less motion: the dots stand still", /@media \(prefers-reduced-motion: reduce\)\{ html\.game-opening body::after\{ animation:none/.test(css));
check("run-all.sh runs the browser check", /node tests\/opening\.mjs 2>&1 \|\| fail=1/.test(run));
console.log("check-v22110: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
