// check-v2690 — the hero logo shines like the corner pills (v2.69.0).
// The owner, 23 Dec 2026: "I see that occasionally the top left and top
// right pills shine from left to right. can that happen to the hero
// logo too? (but not on the alpha layer of course)".
// Fails if: a page that shows the hero logo doesn't wrap it in
// .logo-shine or doesn't load logo-shine.css in its head; the mask is
// not the same picture the page shows (light would fall on the clear
// parts); the picture has no alpha channel to mask by; the sweep
// stops matching the pills' (angle, 7s, sweep window); the logo fires
// at the same moment as the pills; reduced motion still sweeps; or
// the band can catch a tap.
// node tests/check-v2690.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

const css = read("logo-shine.css"), pills = read("shell-pills.css");

// Every page that shows the hero logo (game pages hide it in #sdHero).
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html"));
const withLogo = pages.filter(f => /<div class="logo-band[^"]*">/.test(read(f)));
check("the hero logo is on Sign-in, Home, Origin and Impostor at least", ["index.html","home.html","origin.html","impostor.html"].every(f => withLogo.includes(f)));
const hidden = ["fast-victorious.html", "stamp.html", "where.html"];
check("game pages still hide the hero logo (so no shine is needed there)", /#sdHero \.logo-band img,[\s\S]*?\{\s*display:none/.test(read("game-frame.css")));
const maskSrc = (css.match(/[^-]mask:url\(([^)]+)\)/) || [])[1];
withLogo.filter(f => !hidden.includes(f)).forEach(f => {
  const s = read(f), head = s.slice(0, s.indexOf("</head>"));
  check(f + ": logo-shine.css is linked in the head", /<link rel="stylesheet" href="logo-shine\.css(\?v=[0-9.]+)?">/.test(head));
  const m = s.match(/<div class="logo-band[^"]*"><span class="logo-shine">((?:<img [^>]*>)+)<\/span>/), shown = m ? [...m[1].matchAll(/src="([^"]+)"/g)].map(x => x[1]) : [];
  check(f + ": the hero logo sits inside .logo-shine", !!m);
  // the blue one (light pages) has the same outline as the white one: tests/check-v2-wide-logo.js
  check(f + ": the mask is the picture this page shows", shown.includes(maskSrc) && shown.every(p => p === maskSrc || p === "assets/logo-wide-blue.svg"));
  const v = (head.match(/shell-pills\.css(\?v=[0-9.]+)/) || [])[1];
  if (v) check(f + ": logo-shine.css carries the page's version", head.includes("logo-shine.css" + v));
});

// The picture is clear around the letters: a drawing of shapes only, nothing laid behind them.
const pic = read(maskSrc);
check("the mask picture is a drawing without a ground", /^<svg /.test(pic) && !/<rect|<image|background/.test(pic));

// Masked in both prefixed and plain form, covering the picture exactly.
check("masked for WebKit and the standard", /-webkit-mask:url\(assets\/logo-wide-white\.svg\) center \/ 100% 100% no-repeat/.test(css) && /\smask:url\(assets\/logo-wide-white\.svg\) center \/ 100% 100% no-repeat/.test(css));
check("the band covers the logo box exactly and lets taps through", /\.logo-shine::after\{[^}]*inset:0[^}]*pointer-events:none/.test(css) && /\.logo-shine\{[^}]*position:relative/.test(css));
check("the picture is a block, so the box is the picture (no baseline gap)", /\.logo-shine > img\{ display:block; \}/.test(css));

// Same look and rhythm as the pills.
const rest = read("rest.js"), num = n => +(new RegExp("\\b" + n + " = (\\d+)").exec(rest) || [])[1], TURN = num("TURN"), SWEEP = num("SWEEP");
check("same 105° band and size as the pills", /linear-gradient\(105deg, transparent 35%[^;]*48%[^;]*54%, transparent 62%\)/.test(css) && /background-size:250% 100%/.test(css) && /background-size:250% 100%; background-position:120% 0/.test(pills));
check("one sweep for both, once every 7 seconds (rest.js)", TURN === 7000 && SWEEP === 2660 && /backgroundPosition: "120% 0" \}, \{ backgroundPosition: "-20% 0"/.test(rest) && /duration: SWEEP, easing: "ease-in-out", pseudoElement: "::after"/.test(rest));
check("in between nothing runs: no endless animation in the sheets", !/animation:/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")) && !/::after\{[^}]*infinite/.test(pills));
// the pills start at TURN - SWEEP of each turn, the logo half a turn later: never at the same time
const from = { pills: TURN - SWEEP, logo: (TURN + TURN / 2 - SWEEP) % TURN };
check("both starts are in rest.js", /every\(TURN - SWEEP, PILLS\); every\(TURN \+ TURN \/ 2 - SWEEP, LOGO\);/.test(rest));
check("the logo's sweep is offset from the pills' and never at the same time", Math.abs(from.pills - from.logo) >= SWEEP && TURN - Math.abs(from.pills - from.logo) >= SWEEP);

// Reduced motion
check("no sweep with reduced motion", /@media \(prefers-reduced-motion: reduce\)\{ \.logo-shine::after\{ display:none; \} \}/.test(css));

console.log(fail ? `check-v2690: ${pass} passed, ${fail} FAILED` : `check-v2690: all ${pass} passed`);
process.exit(fail ? 1 : 0);
