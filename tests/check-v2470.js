// check-v2470 — frosted corner pills in light mode (v2.47.0).
// node tests/check-v2470.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const css = read("shell-pills.css");
for (const p of ["index.html","home.html","friends.html","profile.html","settings.html","origin.html","fast-victorious.html","stamp.html"]){
  const h = read(p), head = h.slice(0, h.indexOf("</head>"));
  const at = head.lastIndexOf('href="shell-pills.css');
  check(p + " loads shell-pills.css last in the head", at > -1 && at > head.lastIndexOf("</style>") && at > head.lastIndexOf('rel="stylesheet" href="comic.css') && at > head.lastIndexOf('rel="stylesheet" href="app.css'));
}
// v2.48.1: dark mode got its own frosted rules, so every rule must name its mode.
// v2.48.2: motion-only rules (transition/transform) may apply in both modes.
// v2.648.0: the folded name (html[data-name]) moves and sizes in both modes; a colour, a shadow or a blur there still has to name its mode.
const paints = body => body.split(";").some(d => /^\s*(color|background|border|box-shadow|text-shadow|filter|backdrop-filter|-webkit-backdrop-filter|fill|stroke|outline)[a-z-]*\s*:/.test(d));
check("every rule is scoped (light, dark, or html-wide geometry and motion)", css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]*\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, "").replace(/@media[^{]*\{/g, "").split("}").filter(r => r.trim()).every(r => { const [selp, body = ""] = r.split("{"); return /^\s*(transition|transform):[^;]*;?\s*$/.test(body.trim()) || selp.replace(/\([^()]*(\([^()]*\)[^()]*)*\)/g, m => m.replace(/,/g, " ")).split(",").every(sel => /html(\.lg-on)?:not\(\[data-theme="dark"\]\)|html(\.lg-on)?\[data-theme="dark"\]|^\s*html\s/.test(sel) || (/^\s*html\[data-name/.test(sel) && !paints(body))); }));
check("frosted: translucent white with a blur", /background:rgba\(255,255,255,\.72\)/.test(css) && /backdrop-filter:blur\(14px\)/.test(css));
check("the comic hard shadow is replaced by a soft one", !/0 0 var\(--ink-line\)|var\(--comic-shadow/.test(css) && /box-shadow:0 1px 2px/.test(css));
// Contrast, computed (WCAG): text over the glass on the darkest backgrounds.
function lum(c){ return c.map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0); }
function cr(a, b){ const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
const glass = bg => bg.map(v => Math.round(.72 * 255 + .28 * v));
const ink = [16,20,24], word = [6,50,121];
for (const [n, bg] of [["hero blue", [6,36,94]], ["dark game stage", [5,7,13]]]){
  check("name text on glass over " + n + " >= 4.5:1", cr(ink, glass(bg)) >= 4.5);
  check("'Pages' beside the dove, on glass over " + n + " >= 4.5:1", cr(word, glass(bg)) >= 4.5);
}
check("'Pages' uses the deeper blue", /\.tb-word\{ color:#063279; \}/.test(css));
console.log("check-v2470: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
