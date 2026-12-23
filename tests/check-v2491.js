// check-v2491 — concentric curves in the corner pills (v2.49.1). node tests/check-v2491.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "shell-pills.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const num = (re) => { const m = css.match(re); return m ? parseFloat(m[1]) : NaN; };
const pad = num(/html \.tb-pill-left\{ padding:(\d+)px; gap:(\d+)px; \}/), gap = num(/html \.tb-pill-left\{ padding:\d+px; gap:(\d+)px; \}/);
const disc = num(/html \.tb-pill-left \.tb-menu\{ width:(\d+)px; height:44px;/), mark = num(/\.tb-mark\{ min-height:(\d+)px;/);
check("same gap on every side of the top-left pill", pad === 3 && gap === pad);
check("menu disc and logo pill share one height", disc === 44 && mark === 44);
for (const border of [1, 2]){
  const H = mark + 2 * pad + 2 * border, R = H / 2;            // outer capsule
  const innerR = disc / 2;                                       // disc / logo-pill end radius
  check(`border ${border}px: inner curve = outer radius − border − gap (concentric)`, Math.abs((R - border - pad) - innerR) < 1e-9);
}
const cp = css.match(/html \.tb-chip\{ padding:(\d+)px (\d+)px (\d+)px (\d+)px; min-height:0; \}/);
const av = num(/html \.tb-chip \.avatar-img\{ width:(\d+)px;/);
check("profile chip: avatar the same gap from top, bottom and left", cp && cp[1] === cp[3] && cp[3] === cp[4]);
for (const border of [1, 2]){
  const g = +cp[1], H = av + 2 * g + 2 * border;
  check(`chip, border ${border}px: avatar concentric with the rounded end`, Math.abs((H / 2 - border - g) - av / 2) < 1e-9);
}
check("inside game panels nothing is rounder than the panel (12px < 18px)", /\.arc-start\{ border-radius:12px; \}/.test(css) && /#modePanel \.mode-choice/.test(css));
check("capsule pills inside panels stay capsules", /:not\(\[class\*="pill"\]\):not\(#mpLeaveBtn\)/.test(css));
console.log("check-v2491: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
