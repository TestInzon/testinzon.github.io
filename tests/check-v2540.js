// check-v2540 — live 3D race in Fast & Victorious (v2.54.0). node tests/check-v2540.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const fv = fs.readFileSync(path.join(root, "fast-victorious.html"), "utf8");
const r3 = fs.readFileSync(path.join(root, "race3d.js"), "utf8");
check("race3d.js is loaded as a module by Fast & Victorious", /<script type="module" src="race3d\.js\?v=[\d.]+"><\/script>/.test(fv));
// v2.131.0: the choice between 3D and flat is one function in race-bar.js (rrgRacePaint), for every game with a race
const rb = fs.readFileSync(path.join(root, "race-bar.js"), "utf8"), rp = rb.slice(rb.indexOf("function rrgRacePaint("));
check("sdPaintRace hands the rows to the 3D race first", /rrgRacePaint\(/.test(fv.slice(fv.indexOf("function sdPaintRace("), fv.indexOf("function sdRenderRace("))) && /Race3D\.paint\(shell, rows, total\)/.test(rp));
// v2.62.0: the flat road lives in race-bar.js (rrgRaceBarPaint), called after the 3D hook
check("the flat road still paints when 3D is not there (hook comes before it)", rp.indexOf("Race3D.paint(shell, rows, total)") > -1 && rp.indexOf("Race3D.paint(shell, rows, total)") < rp.indexOf("rrgRaceBarPaint(shell, rows)"));
check("all ten avatars map to a car", ["dolphin","wombat","turtle","cockatoo","koala","platypus","kookaburra","magpie","kangaroo","wallaby"].every(a => new RegExp(a + ": '").test(r3.slice(r3.indexOf("CHAR_BY_AVATAR")))));
check("Korean car names come from the game's own avatar names", /tr\('avatar\.' \+ AVATAR_OF\[ch\.key\]/.test(r3));
check("Korean pit sign uses the game's own title", /tr\('nav\.showdown'/.test(r3));
const ac = fs.readFileSync(path.join(root, "app-common.js"), "utf8");
check("every avatar the race names has a Korean name in the game", ["dolphin","wombat","turtle","cockatoo","koala","platypus","kookaburra","magpie","kangaroo","wallaby"].every(a => new RegExp('"avatar\\.' + a + '":\\s*\\{ en: "[^"]+", ko: "[^"]+" \\}').test(ac)));
check("the cars rebuild when the language changes", /lang\(\) \+ '#'/.test(r3) && /c\.lang === lang\(\)/.test(r3));
check("sounds follow the game's Sound effects switch and volume", /TPSfx\.enabled/.test(r3) && /TPSfx\.volume/.test(r3));
check("the race never touches the music (no audio element, no music calls)", !/new Audio\(|<audio|TPMusic|\.pause\(\)/.test(r3));
check("no Firebase use in the 3D race", !/firebase/i.test(r3));
console.log("check-v2540: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
