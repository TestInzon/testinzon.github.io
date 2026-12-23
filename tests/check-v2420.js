// check-v2420 — the first slice of the full-screen game redesign (v2.42.0).
// Static checks, no dependencies: node tests/check-v2420.js
// Each check is named after what the owner asked for, so a failure says which ruling broke.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
// v2.46.2: pages link local files with ?v= cache-busters; the pins read them without.
const read = f => { const t = fs.readFileSync(path.join(root, f), "utf8"); return /\.html$/.test(f) ? t.replace(/\?v=[\w.]+"/g, '"') : t; };
const games = ["fast-victorious.html", "stamp.html"];
let pass = 0, fail = 0;
function check(name, ok){ if (ok){ pass++; } else { fail++; console.log("FAIL  " + name); } }

const css = read("app.css");
const frame = fs.existsSync(path.join(root, "game-frame.css")) ? read("game-frame.css") : "";

// 1 · Line boil removed entirely (the owner, 23 Dec: "remove all squiggly vision for now")
check("boil: no keyframes in app.css", !/boil-cycle/.test(css));
check("boil: no .boil rules in app.css", !/\.boil\b/.test(css));
for (const g of games){
  const h = read(g);
  check("boil: no SVG filters in " + g, !/boil-defs|id="boil-\d"/.test(h));
  check("boil: no boil class toggling in " + g, !/classList\.toggle\("boil/.test(h));
  check("boil: no boil sync pass in " + g, !/SyncBoil|boil-paused/.test(h));
}

// 2 · Full screen from the first step, only the corner pills stay
check("frame: game-frame.css exists", frame.length > 0);
for (const g of games){
  const h = read(g);
  check("frame: " + g + " loads game-frame.css after app.css",
    h.indexOf('href="game-frame.css"') > h.indexOf('href="app.css"') && h.indexOf('href="app.css"') > -1);
}
check("frame: hero keeps only the game name (logo, tagline, Home link hidden)", /#sdHero \.logo-band img,[\s\S]*?#sdHero \.home-tagline,[\s\S]*?\{\s*display:none/.test(frame) && /#sdHero \.logo-band-word\{/.test(frame));
check("frame: range sliders have a visible full-width track", /input\[type="range"\]\{\s*width:100%/.test(frame));
check("frame: credits footer hidden in games", /body\.game-page\s+footer\.credits[^{]*\{[^}]*display:\s*none/.test(frame));
check("frame: sidebar closed by default in games (drawer at every width)", /body\.game-page:not\(\.sb-drawer-open\)\s+#sidebar[^{]*\{[^}]*display:\s*none/.test(frame) && /function rrgDrawerMode\(\)\{[\s\S]*?game-page/.test(read("app-common.js")));
check("frame: corner cast decor hidden (it covered controls)", /body\.game-page\s+\.stage-decor[^{]*\{[^}]*display:\s*none/.test(frame));
check("frame: stage uses the full viewport width", /#stageRoot[^{]*\{[^}]*width:\s*100%/.test(frame));
check("frame: no paper-coloured wash over the backdrop", /\.game-bg::after[^{]*\{[^}]*background:\s*(radial|linear)-gradient/.test(frame));

// 3 · Backdrop pinned still on mobile (no resize jump when browser chrome hides)
check("frame: backdrop sized to the large viewport", /\.game-bg[^{:]*\{[^}]*height:\s*100lvh/.test(frame));

// 4 · Preview heading IS the reference + word count
for (const g of games){
  const h = read(g);
  const m = h.match(/function sdOpenPeek\(heading\)\{[\s\S]*?\n\}/);
  check("preview: " + g + " heading uses the reference + word count", !!m && /sd\.metaWords/.test(m[0]) && /refLabel\(/.test(m[0]));
}

// 5 · Solo page copy no longer points to a multiplayer panel that isn't there
const tr = read("app-common.js");
check("solo copy: no 'multiplayer panel below' in the string table", !/multiplayer panel below/.test(tr));

// 6 · Solo page: the Rounds setting sits above Play
{
  const h = read("fast-victorious.html");
  check("solo order: rounds slider before the Play button (F&V)", h.indexOf('id="soloRoundsRange"') > -1 && h.indexOf('id="soloRoundsRange"') < h.indexOf('id="soloBtn"'));
}

// 7 · Stamp word-bank chips carry no punctuation (it gave away the word's place)
{
  const h = read("stamp.html");
  check("word bank: chip label stripped of punctuation", /function stChipLabel\(/.test(h) && /stChipLabel\(/.test(h.replace(/function stChipLabel\(/, "")));
}

console.log("check-v2420: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
