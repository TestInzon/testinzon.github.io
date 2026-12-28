// check-v2-hint: every button that promises an explanation has one (hint.js; the owner, 26 Dec 2026). A name in data-hint is a
// sentence the page gives (TPHint.words) or a key of the site's words, in English and Korean. How holding and hovering
// behaves in a browser: tests/hint.mjs.   node tests/check-v2-hint.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const files = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)), code = f => read(f).replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "$1"), app = read("app-common.js"), shared = files.filter(f => /\.js$/.test(f)).map(read).join("\n");
for (const f of files.filter(f => /\.html$/.test(f))){
  const s = read(f), names = [...new Set([...code(f).matchAll(/data-hint="([^"]+)"/g)].map(m => m[1]))]; if (!names.length) continue;
  check(f + " loads hint.js", /<script src="hint\.js\?v=/.test(s));
  for (const n of names){ const line = app.split("\n").find(l => l.includes(`"${n}":`)) || "";
    const icon = new RegExp(`class="[^"]*\\bshort\\b[^"]*"[^>]*data-hint="${n}"`).test(s);      // an icon alone: the hint is its name
    const own = new RegExp(`"${n.replace("Room", "")}"[\\s\\S]{0,120}(TPHint\\.words|function\\()`).test(s) || shared.includes(`TPHint.words("${n}"`); check(`${f}: ${n} has words, English and Korean`, own || (icon ? /en:\s*"[^"]{4,}"/ : /en:\s*"[^"]{16,}"/).test(line) && /ko:\s*"[^"]*[가-힣]/.test(line)); } }
// RRG is a const of app-common.js: a page's window doesn't have it, so asking there finds nothing and says nothing
const lost = files.filter(f => /\b(window|root|self|globalThis)\.RRG\b/.test(code(f))); check("nobody looks for RRG on the window", !lost.length, lost);
const fv = read("fast-victorious.html"); check("Random draw's sentence is a hint, not a line", /id="passSourceRandom"[^>]*data-hint="sd\.randomNote"/.test(fv) && !/data-i18n="sd\.randomNote"/.test(fv) && !/passSourceNote/.test(fv));
console.log(`check-v2-hint: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
