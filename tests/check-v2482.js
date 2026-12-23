// check-v2482 — the corner pills answer hover and press (v2.48.2, reworked
// v2.51.0 when the owner asked for one style for both pills). The v2.48.2 bug:
// the glass rules wiped the menu button's hover. Now one rule set gives the
// left pill, the profile chip and the session pill the same lift, glow and
// press, and this check keeps the three in step. node tests/check-v2482.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "shell-pills.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const rules = [];
css.replace(/([^{}]+)\{([^{}]*)\}/g, function(_, sel, body){ rules.push({ sels: sel.split(",").map(s => s.trim()), body }); return ""; });
const bodyFor = sel => rules.filter(r => r.sels.includes(sel)).map(r => r.body).join(";");
const PILLS = [".tb-pill-left", ".tb-chip", ".tb-session"];
for (const mode of ['html:not([data-theme="dark"])', 'html[data-theme="dark"]']){
  const bodies = PILLS.map(p => bodyFor(mode + " " + p + ":hover"));
  check(mode + ": all three pills have a hover", bodies.every(b => /transform:translateY\(-1px\)/.test(b) && /var\(--tp-glow\)/.test(b)));
  check(mode + ": the three hovers are identical", bodies.every(b => b === bodies[0]));
  check(mode + ": the menu disc shows which part you'll press", /background:var\(--tp-wash\)/.test(bodyFor(mode + " .tb-pill-left .tb-menu:hover")));
}
const tr = PILLS.map(p => (bodyFor("html " + p).match(/transition:[^;]*/) || [""])[0]);
check("same timing on all three", tr.every(b => /transition:transform \.18s cubic-bezier\(\.2,\.8,\.3,1\.4\)/.test(b)) && tr.every(b => b === tr[0]));
const act = PILLS.map(p => bodyFor("html " + p + ":active"));
check("same press on all three", act.every(b => /transform:scale\(\.98\)/.test(b)) && act.every(b => b === act[0]));
check("keyboard focus looks like hover", /\.tb-chip:focus-visible/.test(css) && /\.tb-pill-left:has\(:focus-visible\)\{/.test(css));
check(":has() sits in its own rules (an old browser drops only those)", rules.filter(r => r.sels.some(s => /:has\(/.test(s))).every(r => r.sels.length === 1));
check("hover rules come after the glass rules (win the cascade)", css.lastIndexOf('html:not([data-theme="dark"]) .tb-chip:hover') > css.indexOf('html:not([data-theme="dark"]) .tb-chip,'));
check("reduced motion: no movement", /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.tb-session:active\{ transform:none; \}/.test(css));
// One glass surface: no inner pill, round parts take the glass tint, hairlines divide.
check("no inner pill behind the logo and name", /html \.tb-pill-left \.tb-mark, html \.tb-pill-left \.tb-mark:hover\{ background-color:transparent; \}/.test(css));
check("menu disc has no edge of its own", /\.tb-pill-left button\.tb-menu\{\s*background:transparent; border:0; box-shadow:none;/.test(css));
// v2.53.1: the hairlines gave way to a faint round well (the owner: "let's try the faint round well first").
check("no divider lines left in either pill", /html \.tb-pill-left \.tb-mark\{ background-image:none; \}/.test(css) && /html \.tb-chip > span:last-child(?:, html \.tb-chip \.tb-chip-name)?\{ background-image:none;/.test(css));
check("menu icon and avatar sit in the same faint well, brighter on hover", /button\.tb-menu\{ background:var\(--tp-well\); \}/.test(css) && /\.tb-chip \.avatar-img\{ padding:2px; background:var\(--tp-well\);/.test(css) && /\.tb-menu:focus-visible\{ background:var\(--tp-well-hi\); \}/.test(css) && /\.tb-chip:hover \.avatar-img, html \.tb-chip:focus-visible \.avatar-img\{ background:var\(--tp-well-hi\); \}/.test(css));
check("faint rim in light mode", /border:1px solid rgba\(255,255,255,\.35\)/.test(css));
console.log("check-v2482: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
