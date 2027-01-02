// node tests/check-v2-clear-view.js: where a crown, a wall or a canvas opens for whoever stands behind it, the middle of the opening is clean.
// On Jan 2, 2027 a picture of every move showed all ten with dark dots on their faces under the trees: a twentieth of the leaves (a tenth of the village's old crowns) was left standing in the
// middle of the opening. The rooms had been mended by themselves days before, the trees hadn't. This reads every shader of the site, so no later one brings the dots back.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); let ok = 0, bad = 0; const t = (n, v) => { if (v) ok++; else { bad++; console.log("FAIL " + n); } };
const F = fs.readdirSync(root).filter(f => /\.js$/.test(f)); let open = 0;
for (const f of F){ const s = fs.readFileSync(path.join(root, f), "utf8"); if (!/discard/.test(s)) continue;
  for (const m of s.matchAll(/>=?\s*([^;{}?&|<>]{0,40}?)smoothstep\(\s*([\d.]+)\s*,\s*1\.\s*,\s*o_\)\)\s*discard/g)){ open++; const lead = m[1].trim(); t(f + ": an opening leaves nothing in its middle, it reads \"> " + lead + " smoothstep\"", /^\.?\d*\.?\d+\s*\*$/.test(lead) && !/\+/.test(lead)); t(f + ": the rim of the opening is soft, from " + m[2], +m[2] >= .5 && +m[2] < .95); } }
t("the three known openings are still found (trees and houses, the village's crowns, the pit stop's canvas), " + open + " now", open >= 3);
/* the same night: the wet sand of the beach lay there as a dark sheet with corners. Its edge dries away over a good stretch and is ragged, in large and small */
const sand = fs.readFileSync(path.join(root, "world-beach.js"), "utf8"), e = /uOld \* smoothstep\((-?[\d.]+), (-?[\d.]+), w_\), uWet \* smoothstep\(uReach - ([\d.]+), uReach \+ ([\d.]+), w_\)/.exec(sand), w = /float w_ = s_((?: \+ [\d.]+ \* \(no\([^;]*?\) - \.5\))+), wet/.exec(sand);
t("the wet sand's edge is found", !!e && !!w); if (e) { t("it dries away softly", +e[2] - +e[1] >= .15 && +e[3] + +e[4] >= .12); } if (w) t("it is ragged in large and in small", w[1].split("no(").length - 1 >= 3);
/* and no card of a race lies over half of the button for feelings */
t("the button for feelings goes while a race's card covers its place", /orientation:portrait\)\{ \.sq:has\(\.cr:not\(\[hidden\]\) \.cr-card:not\(\[hidden\]\)\) \.fe-btn\{ visibility:hidden/.test(fs.readFileSync(path.join(root, "circuit-race.css"), "utf8")));
t("on a phone what the dove says stands below the race's strip, its dove included", (/orientation:portrait\)\{ \.cr \.cr-top[^@]*?\.cr-on\.sq \.vl-line\{ top:calc\((\d+)px/.exec(fs.readFileSync(path.join(root, "circuit-race.css"), "utf8")) || [])[1] >= 134);
t("nothing looks out behind a question of somebody else's", /\.sq:has\(\.vl-ask\) :is\(\.vl-line, \.hint-arrow, \.nr-go, \.nr-more\)\{ opacity:0 !important; pointer-events:none !important; \}/.test(fs.readFileSync(path.join(root, "world-screen.css"), "utf8")));
const SQ = fs.readFileSync(path.join(root, "square.js"), "utf8");
t("what somebody says stands above the blue button, people's words and the villagers'", /var put_ = words = goBox\(\)/.test(SQ) && /return \(!o\.go \|\| s\) &&/.test(SQ));
t("a stall's awning right under the eye is a roof, no plank: it gives way too", (fs.readFileSync(path.join(root, "land-light.js"), "utf8").match(/step\(vP\.y, uMe\.y \+ \.9\)/g) || []).length === 2);
t("a talk or the noticeboard isn't looked at from behind another villager's hat", /function company\(s, me\)[^]{0,400}guide\$\|coach\$\|postie\$/.test(fs.readFileSync(path.join(root, "float.js"), "utf8")) && /\(o\.clear \|\| \[\]\)\.concat\(stand\)/.test(fs.readFileSync(path.join(root, "float.js"), "utf8")));
t("a lamp's iron right before the eye opens whole, its flat ends too", /lies_ = step\(vM\.y, 6\.5\) \* \(1\. - step\(abs\(vM\.y - 4\.\), \.4\) \* step\(uMe\.y - \.3, vP\.y\)\)/.test(fs.readFileSync(path.join(root, "painted3d.js"), "utf8")));
t("a merchant's window is as tall as what it holds", /\.mc\.is-afloat \.mc-card\{ width:100%; height:auto; max-height:min\(/.test(fs.readFileSync(path.join(root, "merchant.css"), "utf8")));
const FL = fs.readFileSync(path.join(root, "float.js"), "utf8");
t("in a talk my own back never covers the speaker, and no hill hides either of us", /FREE = 1\.2/.test(FL) && /cam\.back > \.2/.test(FL) && /land && V\.map\.height/.test(FL) && /up_ = Math\.max\(up_/.test(FL));
/* the door that rolls down before friends come over was white all over the screen in the dark look too; tools/pictures/sheets.py names every picture of the dark look that is bright all over */
t("the garage door is dark in the dark look", /html\[data-theme="dark"\] \.vl-door\{ background:[^}]*--paper-c/.test(fs.readFileSync(path.join(root, "visit.css"), "utf8")) && /BRIGHT in the dark look/.test(fs.readFileSync(path.join(root, "tools/pictures/sheets.py"), "utf8")));
/* leaves beside a path filled half the picture and covered the face of whoever rode or floated past them (2 Jan 2027): on a ride what is near the eye goes sooner, the window is wider and stands where they sit, not where the ground is */
{ const R = f => fs.readFileSync(path.join(root, f), "utf8"), L = R("land-light.js"), K = new Function("COVER", L.replace(/^import .*$/gm, "").replace(/^export /gm, "") + "\nreturn { WINDOW, THROUGH };")("");
  t("crowns open sooner and wider for whoever rides or flies", (K.THROUGH.match(/uRide/g) || []).length === 4 && !/uRide/.test(K.WINDOW));
  const use = fs.readdirSync(root).filter(f => /\.js$/.test(f) && f !== "land-light.js" && /\$\{[^}]*\bTHROUGH\b/.test(R(f))); t("whoever draws leaves knows whether I ride: " + use.join(", "), use.length >= 3 && use.every(f => /uniform float uRide;/.test(R(f))));
  t("and the window stands round the rider, however high the board floats", /r\.y \+ \(r\.lift \|\| 0\) \+ \(r\.leap_ \|\| 0\)/.test(R("square-walk.js")) && /P\.u\.uRide\.value = k\.me && k\.me\[4\]/.test(R("square3d.js")) && /uRide: u\.uRide \|\|/.test(R("world-beyond.js"))); }
console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
