// check-v2654 — Home's Today card labelled itself with 📅 and 💪.
// Root cause: labels carried emoji, which each device draws its own
// way (Apple's 📅 always reads "Jul 17"), against the glossy, no-emoji
// look the owner chose. Fails if the Today card's strings carry emoji, if
// it stops drawing its icons from the kit, or if app.css's icon block
// drifts from tools/build-icons.js.
// node tests/check-v2654.js
const fs = require("fs"), path = require("path"), cp = require("child_process");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const EMOJI = /\p{Emoji_Presentation}|\uFE0F/u;
const rv = read("review.js");
const strs = rv.slice(rv.indexOf("var RV_STR = {"), rv.indexOf("\n};", rv.indexOf("var RV_STR = {")));
check("review.js strings found", strs.length > 500);
for (const k of ["todayH", "counts", "countsNone"]){
  const line = (strs.match(new RegExp("\\b" + k + ":[^\\n]*")) || [""])[0];
  check(k + ": English and Korean, no emoji", /en: "[^"]+", ko: "[^"]+"/.test(line) && !EMOJI.test(line));
}
check("Today heading draws the calendar icon (every paint)", (rv.match(/'<h2>' \+ rvIc\("calendar"\) \+ esc\(rvT\("todayH"\)\)/g) || []).length === 4);   // v2.89.0: + the held card before the account loads
check("holding strong draws the shield icon", /'<p class="rv-counts">' \+ rvIc\("shield"\) \+ esc\(c\.needsReview/.test(rv));
const ac = read("app-common.js");
check("rvIc uses the kit", /function rvIc\(name\)\{ return rvHasRRG\(\) && typeof RRG\.ic === "function" \? RRG\.ic\(name\) : ""; \}/.test(rv));
check("RRG.ic exists and is aria-hidden", /function rrgIc\(name\)\{[\s\S]{0,200}aria-hidden="true"><\/span>';\n\}\nRRG\.ic = rrgIc;/.test(ac));
const css = read("icons.css");   // v2.66.0: the kit moved from app.css to icons.css (every page, Origin too)
check("icons.css carries the calendar and shield icons", /\.tp-ic-calendar\{ --tp-i:var\(--tp-i-calendar\); \}/.test(css) && /\.tp-ic-shield\{ --tp-i:var\(--tp-i-shield\); \}/.test(css));
let fresh = true; try { cp.execFileSync("node", [path.join(root, "tools", "build-icons.js"), "--check"], { stdio: "pipe" }); } catch (e) { fresh = false; }
check("icons.css matches tools/build-icons.js", fresh);
console.log("check-v2654: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
