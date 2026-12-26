// check-v2730 — the page names under the hero logo sit on the logo's figure (v2.73.0).
// The owner, 23 Dec 2026: "“Home” and “Origin” wordings under the Hero logo
// should align to the middle of the human in the logo".
// Cause: letter-spacing adds space after every letter, the last one
// too, so a centred word's letters sit half a space left; a text-indent
// of the same size puts them back. grand.css set .14em spacing but kept
// app.css's .42em indent, so "HOME" and "ORIGIN" sat .14em (about 3px)
// right of the figure. The same mismatch, smaller, was on the game names.
// Fails if: any rule that sets letter-spacing on .logo-band-word does
// not set an equal text-indent; the logo is not at the
// middle of its picture; or the pages stop centring the
// word under the picture in one column.
// node tests/check-v2730.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

// 1 · every .logo-band-word rule: indent = spacing
const sources = ["app.css", "grand.css", "comic.css", "game-frame.css", "origin.html", "home.html", "index.html", "impostor.html", "fast-victorious.html", "stamp.html"];
let rules = 0;
sources.forEach(f => {
  const s = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /([^{}]*)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(s))){
    const sel = m[1], body = m[2];
    if (!/\.logo-band-word\s*$/.test(sel.split(",").pop()) && !sel.split(",").some(x => /\.logo-band-word\s*$/.test(x))) continue;
    const ls = (body.match(/letter-spacing:\s*([-.\d]+(?:em|px)?)/) || [])[1];
    if (!ls) continue;
    rules++;
    let ti = (body.match(/text-indent:\s*([-.\d]+(?:em|px)?)/) || [])[1];
    if (sel.split(",").length > 1){ // a shared heading rule: a later .logo-band-word rule of its own must set the indent
      const later = s.slice(m.index + m[0].length).match(/(^|\})\s*\.logo-band-word\{([^}]*)\}/);
      ti = later ? (later[2].match(/text-indent:\s*([-.\d]+(?:em|px)?)/) || [])[1] : undefined;
    }
    const num = v => v === undefined ? NaN : parseFloat(v);
    check(f + ": '" + sel.trim().replace(/\s+/g, " ").slice(-60) + "' indent (" + ti + ") = spacing (" + ls + ")", ti !== undefined && num(ti) === num(ls) && ti.replace(/^-?[.\d]+/, "") === ls.replace(/^-?[.\d]+/, ""));
  }
});
check("found the page-name rules (app, grand, comic, game frame, Origin)", rules >= 5);
check("Home and Origin's word rule (grand.css) is .14em / .14em", /body\.grand \.logo-band-word\{[^}]*letter-spacing:\.14em; text-indent:\.14em/.test(read("grand.css")));

// 2 · the figure went with the old logo (the owner's wide "13 Pages", 27 Dec 2026): the word now stands under the middle of
// the whole logo, so its ink must be in the middle of the picture. Measured in tests/check-v2-wide-logo.js.
check("the logo's own middle is measured", /the ink stands in the middle/.test(read("tests/check-v2-wide-logo.js")));

// 3 · picture and word share one centred column
check("the band centres the picture and the word in one column", /\.logo-band\.with-word\{[^}]*flex-direction:column; align-items:center/.test(read("app.css")) && /\.logo-band-word\{[^}]*width:100%; text-align:center/.test(read("app.css")));
check("Origin's band is a centred column too", /\.logo-band\{[^}]*flex-direction:column; align-items:center/.test(read("origin.html")));

console.log(fail ? `check-v2730: ${pass} passed, ${fail} FAILED` : `check-v2730: all ${pass} passed`);
process.exit(fail ? 1 : 0);
