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
  check("grand: " + p + " body is .grand", (read(p).match(/<body class="grand[ "]/g) || []).length === 1);
}
for (const p of ["friends.html","profile.html","settings.html","index.html"]) check("grand: " + p + " stays plain calm", !/grand\.css/.test(read(p)));
for (const p of ["fast-victorious.html","stamp.html"]) check("games: " + p + " keeps comic.css", /href="comic\.css"/.test(head(p)));
const g = read("grand.css"), c = read("comic.css");
check("grand: reading area and verse text untouched", !/\.(reading-area|verse|chapter-panel|swipe-track|control-group)\b/.test(g));
check("grand: no body font-family change", !/font-family/.test(g));
check("grand: dark theme handled", /html\[data-theme="dark"\] body\.grand/.test(g));
check("grand: fade-in off under reduced motion", /prefers-reduced-motion[\s\S]*animation:none/.test(g));
// v2.46.4: the fade is long and eased (the owner: "really sudden"). Pins: a long fade,
// solid blue only behind the logo, and at the first content row (80 + band + 28; the bar is 70px since v2.46.4)
// the blue is a pale tint, not the solid colour.
function tintAt(y, end, fade){ const stops = [[0,1],[end,1],[end+fade*.14,.86],[end+fade*.30,.64],[end+fade*.48,.40],[end+fade*.66,.20],[end+fade*.84,.07],[end+fade,0]];
  for (let i = 1; i < stops.length; i++) if (y <= stops[i][0]){ const [y0,a0] = stops[i-1], [y1,a1] = stops[i]; return a0 + (a1-a0)*(y-y0)/(y1-y0); } return 0; }
const gE = +g.match(/--grand-hero-end:(\d+)px/)[1], gF = +g.match(/--grand-fade:(\d+)px/)[1];
const pm = g.match(/max-width:640px\)\{ body\.grand\{ --grand-hero-end:(\d+)px; --grand-fade:(\d+)px/);
check("grand: the fade is long (>= 200px) on computer and phone", gF >= 200 && !!pm && +pm[2] >= 200);
check("grand: eased steps, not one straight ramp", (g.match(/color-mix\(in srgb, var\(--grand-deep\) \d+%, transparent\)/g) || []).length >= 5);
check("grand: computer, first content row is a pale tint (<= 40%)", tintAt(80 + 216 + 28, gE, gF) <= 0.40);
check("grand: phone, first content row is a pale tint (<= 40%)", tintAt(80 + 178 + 28, +pm[1], +pm[2]) <= 0.40);
check("grand: dot texture over the hero, fading out with it, behind content", /body\.grand::before\{[\s\S]*?radial-gradient\(rgba\(255,255,255,[\s\S]*?background-size:24px 24px[\s\S]*?mask-image:linear-gradient[\s\S]*?\}/.test(g) && /body\.grand::before\{[^}]*z-index:-2[^}]*pointer-events:none/.test(g));
check("grand: the page name still sits on strong blue (>= 60%)", tintAt(80 + 216 - 30, gE, gF) >= 0.60 && tintAt(80 + 178 - 26, +pm[1], +pm[2]) >= 0.60);
check("comic: hub burst and clean register retired", !/body:not\(\.game-page\)|comic-clean/.test(c));
check("comic: darker stage section present", /8 · v2\.46\.0/.test(c) && /body\.game-page\{ background-color:#05070D/.test(c));
check("comic: countdown burst off under reduced motion", /prefers-reduced-motion[^}]*cd-num\.slam::before\{ animation:none/.test(c));
// Home tiles: covers resolved by language through RRG.gameCover
const home = read("home.html");
check("home: four cover slots", (home.match(/class="tile-cover" data-cover="(origin|showdown|stamp|impostor)"/g) || []).length === 4);
check("home: icons kept as fallback", (home.match(/class="tile-icon"/g) || []).length === 4);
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
// v2.114.0: the picker's looks all live in verse-picker.css now.
const pk = fs.readFileSync(path.join(root, "verse-picker.css"), "utf8");
check("v2.46.1: in-range numbers tinted clearly", /\.vp-v\.in-sel\{ background:color-mix\(in srgb, var\(--accent\) 30%/.test(pk) && !/\.vp-/.test(c));
check("v2.46.3: whole chapters and end verses solid over the range tint", pk.lastIndexOf(".vp-v.is-edge{ background:var(--accent); color:var(--on-accent)") > pk.lastIndexOf(".vp-v.in-sel{"));
console.log("check-v2460: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
