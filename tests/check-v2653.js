// check-v2653 — on a phone a long seat name broke mid-word
// ("Bartholome / w") once room was kept for the corner buttons.
// Fails if the phone seat name stops being one line cut with an ellipsis.
// node tests/check-v2653.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "lobby.css"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const i = css.indexOf("@media (max-width:699px){");
let depth = 0, j = i;
for (; j < css.length; j++){ if (css[j] === "{") depth++; else if (css[j] === "}"){ depth--; if (depth === 0) break; } }
const phone = i < 0 ? "" : css.slice(i, j);
const rule = (phone.match(/\.seat-card \.seat-name\{[^}]*\}/) || [""])[0];
check("phone seat name: one line", /white-space:nowrap;/.test(rule) && /display:block;/.test(rule) && /-webkit-line-clamp:unset;/.test(rule));
check("phone seat name: cut with an ellipsis, never mid-word", /text-overflow:ellipsis;/.test(rule) && /overflow:hidden;/.test(rule) && /overflow-wrap:normal;/.test(rule));
console.log("check-v2653: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
