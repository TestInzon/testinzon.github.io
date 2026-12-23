// check-v2482 — the menu button animates on hover again (v2.48.2). node tests/check-v2482.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "shell-pills.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const body = sel => { const i = css.indexOf(sel); return i < 0 ? "" : css.slice(css.indexOf("{", i), css.indexOf("}", i)); };
const lt = body('html:not([data-theme="dark"]) .tb-menu:hover'), dk = body('html[data-theme="dark"] .tb-menu:hover');
check("light mode: the menu button has its own hover (glass no longer wipes it)", /transform:translateY\(-1px\) scale\(1\.08\)/.test(lt) && /border-color/.test(lt) && /box-shadow/.test(lt));
check("dark mode: the same lift and glow", /transform:translateY\(-1px\) scale\(1\.08\)/.test(dk) && /border-color:#8FC1FF/.test(dk));
check("hover is animated, not instant", /html \.tb-menu\{\s*transition:transform \.18s/.test(css));
check("press settles it back", /\.tb-menu:active\{\s*transform:scale\(\.96\)/.test(css));
check("reduced motion: no movement", /@media \(prefers-reduced-motion: reduce\)[\s\S]*transform:none/.test(css));
check("hover rule comes after the glass rule (wins the cascade)", css.indexOf('html:not([data-theme="dark"]) .tb-menu:hover') > css.indexOf('html:not([data-theme="dark"]) .tb-menu{'));
console.log("check-v2482: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
