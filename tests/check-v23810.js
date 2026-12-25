// tests/check-v23810.js — v2.381.0: a word stands inside its own pill, on narrow phones too (tests/pressable.mjs measures it on every page)
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8"); let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : fail++; console.log((ok ? "PASS " : "FAIL ") + n); };
const sel = read("selector.css"), pr = read("tests/pressable.mjs"), ve = read("tests/vehicles.mjs");
check("a choice is as wide as its word asks for", /grid-auto-columns:minmax\(min-content, 1fr\)/.test(sel));
check("a frame with little room says so once, no page shouts a size of its own", /padding:4px var\(--seg-pad\)/.test(sel) && /\.wide, \.lv3-seg\)\{ --seg-pad:5px/.test(sel) && !/data-hs-tab\]\{[^}]*!important/.test(read("app.css")));
check("every selector is measured at 390, 360, 344 and 320", /const tight =/.test(pr) && /\[w, 360, 344, 320\]/.test(pr));
check("the vehicles' check waits for a page that opens again by itself", /#tpAgain button/.test(ve));
console.log(`check-v23810: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
