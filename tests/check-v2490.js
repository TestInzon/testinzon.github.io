// check-v2490 — liquid glass trial on the corner pills (v2.49.0). node tests/check-v2490.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const js = read("liquid-glass.js"), css = read("shell-pills.css").replace(/\/\*[\s\S]*?\*\//g, "");
const pages = ["index.html","home.html","friends.html","profile.html","settings.html","origin.html","fast-victorious.html","stamp.html"];
// v2.50.0: sfx.js may sit between them (it loads first, unchanged order otherwise).
check("loaded on all 8 pages, right after shell-pills.css", pages.every(p => /shell-pills\.css\?v=[\d.]+"[^>]*>\s*(<script src="[a-z-]+\.js\?v=[\d.]+"(?: data-of="[a-z]+")?><\/script>\s*)*<script src="liquid-glass\.js\?v=[\d.]+" defer><\/script>/.test(read(p))));
check("one-line revert switch exists", /var LIQUID_GLASS = true;\s*if \(!LIQUID_GLASS\) return;/.test(js));
// Run the script in three fake browsers.
function run(brands, supports){
  const classes = new Set(), appended = [];
  const doc = { documentElement: { classList: { add: c => classes.add(c) } }, body: { appendChild: n => appended.push(n) },
    getElementById: () => null, createElementNS: () => ({ setAttribute(){}, style: {}, set innerHTML(v){ this.html = v; } }), addEventListener(){} };
  const ctx = { navigator: brands ? { userAgentData: { brands: brands.map(b => ({ brand: b })) } } : {}, document: doc,
    CSS: { supports: () => supports } };
  ctx.window = ctx;   // v2.56.6: window IS the global object, as in a browser
  vm.createContext(ctx); vm.runInContext(js, ctx);
  return { on: classes.has("lg-on"), filter: appended[0] && appended[0].html };
}
const chrome = run(["Chromium", "Google Chrome", "Not=A?Brand"], true);
check("Chrome: liquid glass switches on", chrome.on);
check("Chrome: the bending filter is added", /<filter id="lg-warp"/.test(chrome.filter || "") && /feDisplacementMap/.test(chrome.filter || ""));
check("Safari (no userAgentData): stays frosted", !run(null, true).on);
check("Firefox (no Chromium brand): stays frosted", !run(null, true).on && !run(["Firefox"], true).on);
check("Chromium that can't take url() in a backdrop: stays frosted", !run(["Chromium"], false).on);
check("glass rules only apply when switched on", /html\.lg-on:not\(\[data-theme="dark"\]\) \.tb-pill-left,/.test(css) && /url\(#lg-warp\)/.test(css));
check("dark mode gets the liquid glass too", /html\.lg-on\[data-theme="dark"\] \.tb-pill-left,[\s\S]*url\(#lg-warp\)/.test(css));
check("the shine respects reduced motion", /@media \(prefers-reduced-motion: reduce\)\{[\s\S]*::after\{ animation:none;/.test(css));
function lin(c){ c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const Lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cr = (a, b) => { const x = Lum(a), y = Lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const over = (fg, a, bg) => fg.map((c, i) => Math.round(c * a + bg[i] * (1 - a)));
check("light: name >= 4.5:1 over the dark game stage", cr([16, 20, 24], over([255, 255, 255], .60, [5, 7, 13])) >= 4.5);
check("light: 'Project' >= 3:1 (large bold) over the dark game stage", cr([6, 50, 121], over([255, 255, 255], .60, [5, 7, 13])) >= 3);
check("dark: name >= 4.5:1 even over pure white", cr([234, 241, 248], over([13, 20, 27], .66, [255, 255, 255])) >= 4.5);
console.log("check-v2490: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
