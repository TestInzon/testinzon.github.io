// check-v2710 — the corner pills shine in every browser (v2.71.0).
// The owner, 23 Dec 2026 (thumbs-up): the pills' shine in Safari and Firefox
// too, matching the hero logo shine (v2.69.0, every browser).
// Fails if: the frosted pills (no html.lg-on) lose the shine; it
// stops matching the liquid-glass shine (band, 7s, keyframes, dark
// band); it can catch a tap or sit above the pill's text; reduced
// motion still sweeps; or the liquid-glass rules for Chromium change.
// node tests/check-v2710.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "shell-pills.css"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const P = ["tb-pill-left", "tb-chip", "tb-session"];
const rule = sel => { const i = css.indexOf(sel); if (i < 0) return ""; const j = css.indexOf("{", i), k = css.indexOf("}", j); return css.slice(j + 1, k); };
const after = rule('html:not([data-theme="dark"]):not(.lg-on) .tb-pill-left::after');
const lgAfter = rule('html.lg-on:not([data-theme="dark"]) .tb-pill-left::after');
P.forEach(p => {
  check(p + ": frosted pill is a positioned, isolated box", ['html:not([data-theme="dark"]):not(.lg-on) .', 'html[data-theme="dark"]:not(.lg-on) .'].every(pre => new RegExp(pre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + p + '[,{][^}]*?position:relative; isolation:isolate').test(css)));
  check(p + ": frosted pill has the shine", css.includes('html:not([data-theme="dark"]):not(.lg-on) .' + p + '::after'));
  check(p + ": dark frosted pill has the softer band", css.includes('html[data-theme="dark"]:not(.lg-on) .' + p + '::after'));
  check(p + ": still shines with liquid glass (Chromium)", css.includes('html.lg-on:not([data-theme="dark"]) .' + p + '::after'));
});
check("same band, size, start and 7s rhythm as the liquid-glass shine", !!after && after.replace(/\s+/g, " ").trim() === lgAfter.replace(/\s+/g, " ").trim());
check("the band waits out of sight until rest.js sends it across, all pills by name", /background-position:120% 0/.test(after) && P.every(p => require("fs").readFileSync(require("path").join(__dirname, "../rest.js"), "utf8").includes("." + p)));
check("under the text, lets taps through", /z-index:-1/.test(after) && /pointer-events:none/.test(after));
const darkBand = pre => (css.match(new RegExp(pre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\.tb-session::after\\{([^}]*background-image[^}]*)\\}")) || [])[1];
check("the dark band matches liquid glass's dark band", !!darkBand('html[data-theme="dark"]:not(.lg-on)') && darkBand('html[data-theme="dark"]:not(.lg-on)').trim() === (darkBand('html.lg-on[data-theme="dark"]') || "").trim());
const rm = css.split("@media (prefers-reduced-motion: reduce)").slice(1).join("");
check("no sweep with reduced motion", P.every(p => rm.includes('html:not([data-theme="dark"]):not(.lg-on) .' + p + '::after') && rm.includes('html[data-theme="dark"]:not(.lg-on) .' + p + '::after')) && /:not\(\.lg-on\) \.tb-session::after\{ animation:none; opacity:0; \}/.test(rm));
console.log(fail ? `check-v2710: ${pass} passed, ${fail} FAILED` : `check-v2710: all ${pass} passed`);
process.exit(fail ? 1 : 0);
