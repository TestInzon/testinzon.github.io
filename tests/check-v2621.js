// check-v2621 — character vehicles on the flat race bar, both games (v2.62.1). node tests/check-v2621.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const rb = fs.readFileSync(path.join(root, "race-bar.js"), "utf8");
const css = fs.readFileSync(path.join(root, "app.css"), "utf8");
const AV = ["dolphin","wombat","turtle","cockatoo","koala","platypus","kookaburra","magpie","kangaroo","wallaby"];
["fast-victorious.html", "stamp.html"].forEach(function(f){
  const h = fs.readFileSync(path.join(root, f), "utf8");
  const ac = h.indexOf('<script src="app-common.js'), rbi = h.indexOf('<script src="race-bar.js');
  check(f + " loads race-bar.js right after app-common.js", ac > -1 && rbi > ac && rbi - ac < 120);
  check(f + " paints its bar with the shared painter", /rrgRaceBarPaint\(shell, rows\);/.test(h));
  check(f + " has no race-car or truck emoji left", !/rb-veh|🏎️<\/span>|🚚<\/span>/.test(h));
});
const map = rb.slice(rb.indexOf("const SD_VEHICLE_OF"), rb.indexOf("const SD_VEHICLES"));
check("every one of the ten characters has its own vehicle", AV.every(a => new RegExp(a + ': "').test(map)) && new Set((map.match(/: "(\w+)"/g) || [])).size === 10);
const kinds = (map.match(/: "(\w+)"/g) || []).map(s => s.slice(3, -1));
check("every vehicle is drawn (back, cowl, wheels)", kinds.concat(["kart"]).every(k => new RegExp("\\b" + k + ":\\s*\\{ back:").test(rb)));
check("an unknown avatar gets the plain kart", /SD_VEHICLE_OF\[r\.avatarId\] \|\| "kart"/.test(rb));
check("wheels turn exactly with the distance travelled (d / r)", /--k:' \+ \(57\.3 \/ r\)/.test(rb) && /rotate\(calc\(var\(--d,0\) \* var\(--k,9\) \* 1deg\)\)/.test(css));
check("wheels never hop (no vertical wheel offset)", !/wy1|wy2/.test(rb + css));
check("the body carries the inertia (lean, squash, suspension)", /--lean/.test(rb) && /--sy/.test(rb) && /--by/.test(rb) && /transform:translateY\(var\(--by,0px\)\) rotate\(var\(--lean,0deg\)\)/.test(css));
check("the body stays on its wheels", /if \(s\.by < -1\.2\)/.test(rb));
check("reduced motion: no animation loop, racers jump to place", /prefers-reduced-motion: reduce/.test(rb) && /if \(reduce\) return;/.test(rb));
check("reduced motion: CSS drops the body and wheel transforms", /@media \(prefers-reduced-motion: reduce\)\{ body\.game-page \.rb-body, body\.game-page \.rb-w\{ transform:none; \} \}/.test(css));
check("the loop stops when no race bar is showing", /if \(any\) requestAnimationFrame\(tick\); else running = false;/.test(rb));
console.log("check-v2621: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
