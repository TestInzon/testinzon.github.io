// check-v2481 — frosted corner pills in dark mode (v2.48.1). node tests/check-v2481.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "shell-pills.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const rule = sel => { const i = css.indexOf(sel); return i < 0 ? "" : css.slice(i, css.indexOf("}", i)); };
const pills = rule('html[data-theme="dark"] .tb-pill-left');
check("dark pills are see-through", /background:rgba\(13,20,27,\.74\)/.test(pills));
check("dark pills blur what is behind them", /backdrop-filter:blur\(14px\)/.test(pills) && /-webkit-backdrop-filter/.test(pills));
check("dark pills have a faint light edge", /border:1px solid rgba\(255,255,255,\.14\)/.test(pills));
check("chip and session pill share the glass", /html\[data-theme="dark"\] \.tb-chip,\s*html\[data-theme="dark"\] \.tb-session\{/.test(css));
function lin(c){ c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const Lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cr = (a, b) => { const x = Lum(a), y = Lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const over = (bg, a = .74) => [13, 20, 27].map((c, i) => Math.round(c * a + bg[i] * (1 - a)));
const ink = [234, 241, 248], word = [255, 255, 255], orange = [247, 144, 9];
check("name readable even over pure white (>= 4.5:1)", cr(ink, over([255, 255, 255])) >= 4.5);
check("'Pages' beside the dove readable over white (>= 4.5:1)", cr(word, over([255, 255, 255])) >= 4.5);
check("session orange readable over white as large text (>= 3:1)", cr(orange, over([255, 255, 255])) >= 3);
check("over the hero blue all three >= 4.5:1", [ink, word, orange].every(c => cr(c, over([30, 80, 160])) >= 4.5));
console.log("check-v2481: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
