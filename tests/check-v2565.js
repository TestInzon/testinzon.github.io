// check-v2565 — no code looks up a top-level const/let/class through window (v2.56.5).
// A top-level const/let/class in a classic script is a global binding every script can see by
// name, but it is NOT a window property: window.NAME is always undefined. race3d.js read
// window.RRG and so never saw Korean. This sweeps every .js and .html file in the site.
// node tests/check-v2565.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f));
const src = {}; files.forEach(f => { src[f] = fs.readFileSync(path.join(root, f), "utf8"); });
// classic scripts: every .js except ES modules, and inline <script> blocks that are not type=module
function classic(f){
  if (f.endsWith(".js")) return /^\s*(import|export)\s/m.test(src[f]) ? "" : src[f];
  return (src[f].match(/<script(?![^>]*type="module")[^>]*>([\s\S]*?)<\/script>/g) || []).join("\n");
}
const lexical = new Set();
files.forEach(f => { const re = /^(?:const|let|class)\s+([A-Za-z_$][\w$]*)/gm; let m; const s = classic(f); while ((m = re.exec(s))) lexical.add(m[1]); });
check("found the site's top-level globals (RRG among them)", lexical.has("RRG"));
// strip comments so notes that explain the rule don't count
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
files.forEach(f => {
  const s = strip(src[f]), bad = [];
  lexical.forEach(n => { if (new RegExp("window\\." + n.replace(/\$/g, "\\$") + "(?![\\w$])").test(s)) bad.push(n); });
  check(f + " reads no top-level const/let/class through window" + (bad.length ? " (" + bad.join(", ") + ")" : ""), bad.length === 0);
});
// the 3D race reads RRG by name
const r3 = src["race3d.js"];
check("race3d.js looks up RRG by name", /typeof RRG !== 'undefined'/.test(r3));
console.log("check-v2565: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
