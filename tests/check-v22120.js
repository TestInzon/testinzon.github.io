// check-v22120 — one page fades into the next, and nothing flies into a layer on top
// (v2.212.0; the flight came off in v2.214.0: the owner, 25 Dec 2026, "maybe only consider
// it for ui that doesn't introduce layers on top").
// Fails if: a page change could hold up a tap, less motion isn't respected, any page or
// script gives a part of its own a flight between pages, or a game's card gets one again.
// What is really seen is measured in a browser by tests/moves.mjs (run-all.sh runs it).
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/[^\n]*/gm, "");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const css = bare(read("motion.css")), js = bare(read("app-common.js")), run = read("tests/run-all.sh"), files = fs.readdirSync(root).filter(f => /\.(css|html|js)$/.test(f));
check("pages fade only for people who haven't asked for less motion", /@media \(prefers-reduced-motion: no-preference\)\{\s*@view-transition\{ navigation:auto; \}\s*\}/.test(css) && (css.match(/@view-transition/g) || []).length === 1);
check("no other sheet or page switches it on by itself", files.filter(f => f !== "motion.css").every(f => !/@view-transition/.test(read(f))));
check("the fade takes no taps", /::view-transition\{ pointer-events:none; \}/.test(css));
const secs = Array.from(css.slice(css.indexOf("@view-transition")).matchAll(/animation(?:-duration)?:[^;}]*?(\d*\.\d+)s/g)).map(m => +m[1]);
check("it is short: under half a second (" + secs.join(", ") + ")", secs.length >= 1 && secs.every(s => s < .5));
const named = files.filter(f => /view-transition-name|viewTransitionName/.test(bare(read(f))));
check("nothing on any page has a flight of its own between pages " + named, !named.length);
check("the fade is the whole page's and nothing else", Array.from(css.matchAll(/::view-transition-\w+\(([^)]*)\)/g)).every(m => m[1] === "root"));
const flown = files.filter(f => /tc-fly|rrgCoverFly|tc-going/.test(bare(read(f))));
check("nothing flies into a game's card " + flown, !flown.length);
const open = (js.match(/RRG\.openGameCard = function\([\s\S]*?\n\};/) || [""])[0], close = (js.match(/RRG\.closeGameCard = function\([\s\S]*?\n\};/) || [""])[0];
check("the card opens and closes by its own fade, with no movement from a script", /classList\.add\("show"\)/.test(open) && /classList\.remove\("show"\)/.test(close) && !/\.animate\(/.test(open + close));
check("run-all.sh runs the browser check", /node tests\/moves\.mjs 2>&1 \|\| fail=1/.test(run));
console.log("check-v22120: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
