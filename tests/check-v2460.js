// check-v2460 — the look split (v2.46.0): calm hub pages, grand Home and
// Origin, the games pushed further. node tests/check-v2460.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
// v2.46.2: pages link local files with ?v= cache-busters; the pins read them without.
const read = f => { const t = fs.readFileSync(path.join(root, f), "utf8"); return /\.html$/.test(f) ? t.replace(/\?v=[\w.]+"/g, '"') : t; };
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const head = p => { const h = read(p); return h.slice(0, h.indexOf("</head>")); };
for (const p of ["index.html","home.html","friends.html","profile.html","settings.html","origin.html"]){
  const h = head(p);
  check("calm: " + p + " no longer loads comic.css", !/comic\.css/.test(h));
  check("calm: " + p + " no longer loads the comic fonts", !/Bangers/.test(h));
  check("calm: " + p + " has no comic-clean body", !/comic-clean/.test(read(p)));
}
for (const p of ["home.html","origin.html"]){
  const h = head(p), at = h.lastIndexOf('href="grand.css"');
  check("grand: " + p + " loads grand.css", at > -1);
  check("grand: " + p + " loads it after its own styles", at > h.lastIndexOf('href="app.css"') && at > h.lastIndexOf("</style>"));
  check("grand: " + p + " body is .grand", (read(p).match(/<body class="grand">/g) || []).length === 1);
}
for (const p of ["friends.html","profile.html","settings.html","index.html"]) check("grand: " + p + " stays plain calm", !/grand\.css/.test(read(p)));
for (const p of ["fast-victorious.html","stamp.html"]) check("games: " + p + " keeps comic.css", /href="comic\.css"/.test(head(p)));
const g = read("grand.css"), c = read("comic.css");
check("grand: reading area and verse text untouched", !/\.(reading-area|verse|chapter-panel|swipe-track|control-group)\b/.test(g));
check("grand: no body font-family change", !/font-family/.test(g));
check("grand: dark theme handled", /html\[data-theme="dark"\] body\.grand/.test(g));
check("grand: fade-in off under reduced motion", /prefers-reduced-motion[\s\S]*animation:none/.test(g));
check("grand: blue fully faded before first content (hero end + fade <= 72 + 216 + 28)", (function(){
  const e = +g.match(/--grand-hero-end:(\d+)px/)[1], f = +g.match(/--grand-fade:(\d+)px/)[1]; return e + f <= 72 + 216 + 28; })());
check("grand: phone fade done before content (<= 72 + 178 + 28)", (function(){
  const m = g.match(/max-width:640px\)\{ body\.grand\{ --grand-hero-end:(\d+)px; --grand-fade:(\d+)px/); return !!m && +m[1] + +m[2] <= 72 + 178 + 28; })());
check("comic: hub burst and clean register retired", !/body:not\(\.game-page\)|comic-clean/.test(c));
check("comic: darker stage section present", /8 · v2\.46\.0/.test(c) && /body\.game-page\{ background-color:#05070D/.test(c));
check("comic: countdown burst off under reduced motion", /prefers-reduced-motion[^}]*cd-num\.slam::before\{ animation:none/.test(c));
// Home tiles: covers resolved by language through RRG.gameCover
const home = read("home.html");
check("home: three cover slots", (home.match(/class="tile-cover" data-cover="(origin|showdown|stamp)"/g) || []).length === 3);
check("home: icons kept as fallback", (home.match(/class="tile-icon"/g) || []).length === 3);
check("home: renderAll fills the covers", /function renderAll\(\)\{\n  homeCovers\(\);/.test(home));
// walk homeCovers on a stub
const fn = home.match(/function homeCovers\(\)\{[\s\S]*?\n\}/)[0];
function run(lang){
  const tiles = ["origin","showdown","stamp"].map(k => { const t = { cls:new Set(), classList:{ add(c){ t.cls.add(c); } } };
    const img = { k, attrs:{ "data-cover":k }, getAttribute(a){ return a === "src" ? this.src || null : this.attrs[a]; }, closest(){ return t; } }; return { t, img }; });
  const cards = { origin:{ cover:"o-ko", coverEn:"o-en" }, showdown:{ cover:"s-ko", coverEn:"s-en" }, stamp:{ cover:"t-ko", coverEn:"t-en" } };
  const ctx = { document:{ querySelectorAll:() => tiles.map(x => x.img) }, RRG:{ GAME_CARDS:cards, gameCover:d => lang === "ko" ? d.cover : d.coverEn } };
  vm.createContext(ctx); vm.runInContext(fn + "\nhomeCovers();", ctx);
  tiles.forEach(x => x.img.onload && x.img.onload.call(x.img));
  return tiles;
}
const en = run("en"), ko = run("ko");
check("walk: English covers", en.map(x => x.img.src).join() === "o-en,s-en,t-en");
check("walk: Korean covers", ko.map(x => x.img.src).join() === "o-ko,s-ko,t-ko");
check("walk: a loaded cover marks its tile", en.every(x => x.t.cls.has("has-cover")));
check("v2.46.1: game panel headings white in dark theme", /html\[data-theme="dark"\] body\.game-page #stageMain > \.panel h2/.test(c));
check("v2.46.1: in-range verses clearer, dark theme too", /html\[data-theme="dark"\] body\.game-page \.vp-v\.in-sel\{ background:color-mix\(in srgb, var\(--accent\) 42%/.test(c));
check("v2.46.3: first and last picks solid over the range tint", (function(){ const a = c.lastIndexOf(".vp-v.in-sel"), b = c.lastIndexOf(".vp-v.is-start"); return b > a && /is-end\{ background:var\(--accent\)/.test(c.slice(b)); })());
console.log("check-v2460: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
