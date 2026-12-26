/* check-v2-dots: the dots behind the pages are drawn one by one. Hundreds of them in one path looked like less work, but
   where the graphics chip draws the picture each such path is cut up anew for every frame, and the whole page stood still:
   no picture in five seconds on the first page of Fast & Victorious, sixty a second one by one (26 Dec 2026). */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); let ok = 0, bad = 0;
const check = (n, v) => { if (v) ok++; else { bad++; console.log("FAIL " + n); } };
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f)); let seen = 0;
for (const f of files){ const s = fs.readFileSync(path.join(root, f), "utf8"); if (!/shades\.forEach/.test(s)) continue; seen++;
  check(f + ": each dot is a path of its own", /for \((let|var) i = 0; i < p\.length; i \+= 3\)\{ ctx\.beginPath\(\); ctx\.arc\([^;]*\); ctx\.fill\(\); \}/.test(s));
  check(f + ": never many arcs in one path", !/ctx\.moveTo\([^;]*\); ctx\.arc\(/.test(s)); }
check("the three pages' scripts with dots were found", seen >= 3);
console.log(`check-v2-dots: ${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
