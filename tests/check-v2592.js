// check-v2592 — the flat race bar places name labels by their real width (v2.59.2). node tests/check-v2592.js
// The owner: "fix overlapping names". The browser run (overlap sim: en/ko at 320/390/1000px, six scenarios
// including a ten-seat start-line pile-up) found 8 overlaps before and 0 after; this keeps the shape.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const fv = fs.readFileSync(path.join(root, "fast-victorious.html"), "utf8");
const css = fs.readFileSync(path.join(root, "app.css"), "utf8");
// v2.62.0: the flat bar moved to race-bar.js (shared with Stamp the Word)
const rb = fs.readFileSync(path.join(root, "race-bar.js"), "utf8");
const paint = rb.slice(rb.indexOf("function rrgRaceBarPaint("));
const lab = rb.slice(rb.indexOf("function sdRaceLabels("), rb.indexOf("function rrgRaceBarPaint("));
const fvPaint = fv.slice(fv.indexOf("function sdPaintRace("), fv.indexOf("function sdRenderRace("));
check("sdPaintRace hands label placement to sdRaceLabels after painting", /sdRaceLabels\(track, rows, shell\._markers\);/.test(paint));
check("the old 11%-gap rule is gone", !/>= 0\.11/.test(paint) && !/dy\[r\.id\]/.test(paint));
check("labels are measured, not guessed from progress", /rbNameWidth\(nm, slim\)/.test(lab) && /nm\.offsetWidth/.test(rb));
check("a spot must clear every label in its row (pixel overlap)", /Math\.min\(right, q\.right\) - Math\.max\(left, q\.left\) \+ GAP/.test(lab));
check("labels stay on the road", /left < 0 \|\| right > W/.test(lab));
check("a name steps clear on either side (middle of a narrow road)", /steps\.push\(q\.right \+ GAP - x0, q\.left - GAP - w - x0\)/.test(lab));   // v2.197.0
check("second row steps away from the road, not over the pictures", /best\.row === 1 \? out/.test(lab));
check("the track's margin holds two label rows", /body\.game-page \.rb-track\{ position:relative; height:120px; margin:30px 0 16px;/.test(css));
check("the 3D race still comes first", /rrgRacePaint\(/.test(fvPaint) && (x => x.indexOf("Race3D.paint(shell, rows, total)") > -1 && x.indexOf("Race3D.paint(shell, rows, total)") < x.indexOf("rrgRaceBarPaint("))(rb.slice(rb.indexOf("function rrgRacePaint("))));
console.log("check-v2592: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
