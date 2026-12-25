// check-v22120 — a game's cover flies from Home into its card, and one page fades into the
// next (v2.212.0, the owner, 25 Dec 2026, on a video about animation: "see what you can
// learn from here and implement to 13 pages").
// Fails if: a page change could hold up a tap, less motion isn't respected, the flight can
// be left hanging, or a page is missing from it. The movement itself is measured in a
// browser by tests/moves.mjs (run-all.sh runs it).
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const css = read("motion.css").replace(/\/\*[\s\S]*?\*\//g, ""), js = read("app-common.js"), run = read("tests/run-all.sh");
const fn = n => (js.match(new RegExp("function " + n + "\\([^)]*\\)\\{[\\s\\S]*?\\n\\}")) || [""])[0];
check("pages fade only for people who haven't asked for less motion", /@media \(prefers-reduced-motion: no-preference\)\{\s*@view-transition\{ navigation:auto; \}\s*\}/.test(css) && (css.match(/@view-transition/g) || []).length === 1);
check("no other sheet or page switches it on by itself", fs.readdirSync(root).filter(f => /\.(css|html)$/.test(f) && f !== "motion.css").every(f => !/@view-transition/.test(read(f))));
check("the fade takes no taps", /::view-transition\{ pointer-events:none; \}/.test(css));
const secs = Array.from(css.slice(css.indexOf("@view-transition")).matchAll(/animation(?:-duration)?:[^;}]*?(\d*\.\d+)s/g)).map(m => +m[1]);
check("every step is short: under half a second (" + secs.join(", ") + ")", secs.length >= 3 && secs.every(s => s < .5));
const names = Array.from(css.matchAll(/view-transition-name:([\w-]+)/g)).map(m => m[1]);
check("the cover has a name only as Play is pressed", names.join() === "game-cover" && /\.tc-backdrop\.tc-going #tcCover\{ view-transition-name:game-cover; \}/.test(css) && /classList\.add\("tc-going"\);\s*window\.location\.href = def\.url;/.test(js));
check("and loses it when the page is come back to", /addEventListener\("pageshow", function\(\)\{ el\.classList\.remove\("tc-going"\); \}\)/.test(js));
const fly = fn("rrgCoverFly"), land = fn("rrgCoverLand");
check("less motion: no flight", /prefers-reduced-motion: reduce[^\n]*return false/.test(fly));
check("a new flight ends the one before it", /^function rrgCoverFly\([^)]*\)\{\s*rrgCoverLand\(\);/.test(fly));
check("landing takes the copy away and shows the card's own picture", /removeChild\(f\.img\)/.test(land) && /classList\.remove\("tc-flying"\)/.test(land));
check("the copy can't be pressed or read out", /setAttribute\("aria-hidden", "true"\)/.test(fly) && /\.tc-flyer\{[^}]*pointer-events:none/.test(css));
check("the card's button never waits: opening the flight comes before the focus, with no timer", /rrgCoverFly\(el, from, false\);\s*const play = [^\n]*\s*try \{[^\n]*\.focus\(/.test(js) && !/setTimeout/.test(fly + land));
check("run-all.sh runs the browser check", /node tests\/moves\.mjs 2>&1 \|\| fail=1/.test(run));
console.log("check-v22120: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
