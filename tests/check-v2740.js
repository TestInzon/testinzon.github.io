// check-v2740 — a section after a button row is not glued to the button (v2.74.0).
// The owner, 23 Dec 2026: the spacing between "Preview passage" and "PASSAGE
// SOURCE" "needs to be adjusted". .btn-row only spaces itself from what is
// above, and .row / Stamp's settings block carry no top margin, so the
// label sat right under the button.
// Fails if: on any page, a .btn-row is followed (comments aside) by a
// labelled section (.row, .field, .range-picker, #stSettings) that has
// no gap of at least 12px from app.css's rule or its own inline style;
// or app.css's rule loses its 14px (the setup screens' section gap).
// node tests/check-v2740.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const css = read("app.css");
const rule = (css.match(/([^{}]*)\{\s*margin-top:14px;\s*\}/g) || []).find(r => r.includes(".btn-row + .row")) || "";
const covered = { row: /\.btn-row \+ \.row\b/.test(rule), field: /\.btn-row \+ \.field\b/.test(rule), "range-picker": /\.btn-row \+ \.range-picker\b/.test(rule), stSettings: /\.btn-row \+ #stSettings\b/.test(rule) };
check("app.css spaces a section after a button row by 14px (row, field, range picker, Stamp settings)", Object.values(covered).every(Boolean));
check("the setup screens' own section gap is still 14px", /\.range-picker\{[^}]*margin-top:14px/.test(css));
let seen = 0;
fs.readdirSync(root).filter(f => f.endsWith(".html")).forEach(f => {
  const s = read(f).replace(/<!--[\s\S]*?-->/g, "");
  const re = /<div[^>]*class="btn-row[^"]*"[^>]*>[\s\S]*?<\/div>\s*(<(\w+)([^>]*)>)/g; let m;
  while ((m = re.exec(s))){
    const attrs = m[3], cls = (attrs.match(/class="([^"]*)"/) || [])[1] || "", id = (attrs.match(/id="([^"]*)"/) || [])[1] || "";
    const kind = /\brow\b/.test(cls) ? "row" : /\bfield\b/.test(cls) ? "field" : /\brange-picker\b/.test(cls) ? "range-picker" : id === "stSettings" ? "stSettings" : null;
    if (!kind || /\bbtn-row\b|\brow-menu\b/.test(cls)) continue;
    seen++;
    const inline = parseFloat(((attrs.match(/style="[^"]*margin-top:\s*([\d.]+)px/) || [])[1]) || "0");
    const line = s.slice(0, m.index).split("\n").length;
    check(f + " (" + (id || cls) + " after a button row, near line " + line + "): at least 12px gap", covered[kind] || inline >= 12);
  }
});
check("found the button rows followed by a section (v2.116.0: Preview passage in Stamp, Impostor's room code; the games' own code row stands first now)", seen >= 1);
console.log(fail ? `check-v2740: ${pass} passed, ${fail} FAILED` : `check-v2740: all ${pass} passed`);
process.exit(fail ? 1 : 0);
