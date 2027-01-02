/* check-v2-podium-lens: the winner podium has the lens that grows softer with distance (lens.js; the owner, 28 Dec 2026: "ensure the distance
   blurs more when things are far away and less when things are closer"). Everybody is sharp, the wide views are clear, weak devices do without. */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let ok = 0, bad = 0; const check = (n, v) => { if (v) ok++; else { bad++; console.log("FAIL " + n); } };
const S = read("podium3d-scene.js");
check("the lens, but not for the simple scene nor for less movement", /glass = lite \|\| calm \? null : lens\(gl\)/.test(S));
check("the podium is drawn through it", /if \(glass\) glass\.draw\(scene, cam, look\(dt\)\); else gl\.render\(scene, cam\);/.test(S));
check("wide views stay clear: the place from far, and the whole place that celebrates", /lastShot\.party \|\| lastShot\.at < 0\) \{ seenIn = lastShot; return null; \}/.test(S));
check("sharp as far as the farthest of all who are to be seen, and a bit more", /for \(const a of actors\) if \(a\.out\.visible\) d = Math\.max\(d, a\.out\.position\.distanceTo\(cam\.position\)\); d \+= 1\.2;/.test(S));
check("the sharpness goes over softly within a shot", /sight\.to = seenIn === lastShot \? lerp\(sight\.to, d, 1 - Math\.exp\(-dt \* 7\)\) : d/.test(S));
check("a slow device gives the blur up first", /const LESS = \[\(\) => \{ if \(!glass\) return false; glass\.off = true; glass\.resize\(\); return true; \},/.test(S) && /const LESS = \[\s*\(\) => !!glass,/.test(fs.readFileSync(path.join(root, "podium3d-side.js"), "utf8")));
check("its shaders are ready before the first picture, and it is thrown away with the podium", /glass\.ready\(\)/.test(S) && /if \(glass\) glass\.dispose\(\);/.test(S));
/* the sign-in page and Home get these ready before any game is open (ENGINE in ahead.js), and have no list that adds the numbers: so what they import says its number itself,
   or a player downloads the same file twice, once without a number and once with it */
const engine = JSON.parse(/var ENGINE = (\[[^\]]*\]);/.exec(read("ahead.js"))[1]); check("the podium is among what is got ready early", engine.includes("podium3d-scene.js"));
for (const f of engine) for (const m of read(f).matchAll(/^import\s[^;'"]*from '(\.[^']+)'/gm)) check(f + ": " + m[1] + " has its number", /\?v=[\d.]+$|\/vendor\//.test(m[1]));
console.log((bad ? "FAILED " : "") + "check-v2-podium-lens: " + ok + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
