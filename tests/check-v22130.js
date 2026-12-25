// check-v22130 — sounds and shakes come with what lands (v2.213.0, the owner, 25 Dec 2026,
// on a video about animation: "see what you can learn from here and implement to 13 pages").
// Fails if: a shake or ring gets a delay of its own again, a recording's silent start is
// left out by more than it is long, or a new slam or recording isn't among those measured.
// The timing itself is measured in a browser by tests/beats.mjs (run-all.sh runs it).
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const film = read("stamp-film.js"), sfx = read("sfx.js"), cine = read("fv-cine.js"), beats = read("tests/beats.mjs"), run = read("tests/run-all.sh");
const code = film.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
const late = Array.from(code.matchAll(/(?:shake|flecks)\([^\n]*(?:\n\s*)?\}, (\w+)\);/g)).map(m => m[1]);
check("every shake and ring in Stamp waits for the one landing time (" + late.length + ")", /var LANDS = 55;/.test(film) && late.length === 4 && late.every(x => x === "LANDS"));
const lead = Array.from((sfx.match(/var LEAD = \{([^}]*)\}/) || ["", ""])[1].matchAll(/"([\w-]+)": ([\d.]+)/g));
check("only recordings the games use are started later (" + lead.length + ")", lead.length >= 4 && lead.every(m => sfx.includes('"' + m[1] + '"', sfx.indexOf("var KEN")) && fs.existsSync(path.join(root, "assets/sfx/" + m[1] + ".mp3"))));
check("never more than a quarter of a second of one", lead.every(m => +m[2] <= .25));
check("the start goes to both ways a recording is played", (sfx.match(/kenLead/g) || []).length === 4 && /at: kenLead \}\);/.test(sfx) && /at: \(o\.at \|\| 0\) \+ kenLead \}\);/.test(sfx));
check("Fast & Victorious slams as Stamp the Word does", /var SLAM = "cubic-bezier\(\.2,1\.25,\.35,1\)"/.test(cine) && (cine.match(/easing: SLAM/g) || []).length === 2);
["go(", "over(", "sealed(", "best(", "score(", "count(", "title("].forEach(f => check("Stamp's " + f.slice(0, -1) + " is measured", beats.includes("StampFilm." + f)));
check("so are F&V's count and score, and the page turns", /FVCine\.count\(/.test(beats) && /FVCine\.score\(/.test(beats) && /stPage/.test(beats));
check("run-all.sh runs the measurement", /node tests\/beats\.mjs 2>&1 \|\| fail=1/.test(run));
console.log("check-v22130: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
