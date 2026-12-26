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
const hidden = ["fast-victorious.html", "stamp.html"];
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
const kf = s => (s.match(/@keyframes [\w-]+\{([^\n]*)\}/) || [])[1];
check("same keyframes as the pills' lg-shine", kf(css) && kf(css) === kf(pills.slice(pills.indexOf("@keyframes lg-shine"))));
check("same 105° band and size as the pills", /linear-gradient\(105deg, transparent 35%[^;]*48%[^;]*54%, transparent 62%\)/.test(css) && /background-size:250% 100%/.test(css) && /animation:lg-shine 7s ease-in-out infinite/.test(pills));
const d = parseFloat((css.match(/animation:logo-shine 7s ease-in-out ([\d.]+)s infinite/) || [])[1]);
// pills sweep in [0.62, 1.0] of each 7s turn; the logo's must not overlap
const a0 = 0.62 * 7, sweep = [[a0 + d, 7 + d]].map(([x, y]) => [x % 7, y % 7]);
const overlaps = (() => { for (let t = 0; t < 7; t += 0.05) { const p = t >= a0, l = ((t - d) % 7 + 7) % 7 >= a0; if (p && l) return true; } return false; })();
check("the logo's sweep is offset from the pills' and never at the same time", d > 0 && !overlaps);

// Reduced motion
check("no sweep with reduced motion", /@media \(prefers-reduced-motion: reduce\)\{ \.logo-shine::after\{ animation:none; display:none; \} \}/.test(css));

console.log(fail ? `check-v2690: ${pass} passed, ${fail} FAILED` : `check-v2690: all ${pass} passed`);
process.exit(fail ? 1 : 0);
