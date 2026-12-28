// tests/check-v2-way-out.js · the way into the village: out of the door of any garage (way-out.js; the owner, 28 December 2026: "We don't need another button
// in the home"; "walking out the door from your house will ask a question"; "even if you're just visiting someone's place"). Fails when: Home gets a button
// into the village; a character's home has no door; English and Korean differ; the world's name, which is still open, stands in a second place; the switch no
// longer takes the door and its buttons away; a garage, a friend's or one with friends in it, doesn't ask. In a browser: tests/way-out.mjs, tests/visit.mjs.
//   node tests/check-v2-way-out.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"); let n = 0, bad = 0;
const check = (t, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + t + (x === undefined ? "" : "\n      " + JSON.stringify(x))); } };
const O = read("way-out.js"), plain = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1"), part = (name, end) => { const i = O.indexOf("var " + name + " = {"), k = O.indexOf("{", i); return vm.runInNewContext("(" + O.slice(k, O.indexOf(end, k) + 1) + ")"); };
const NAME = part("NAME", "};"), W = part("W", "\n};".slice(1)), D = part("DOORS", "}"), holes = x => (x.match(/\{\w+\}/g) || []).sort().join();
const cast = [...read("app-common.js").matchAll(/\{ id: "(\w+)", name: "\w+", src: "avatars\//g)].map(m => m[1]).filter(a => fs.existsSync(path.join(root, "assets/house/empty", a + ".webp")));
check("every character's home has its door", cast.length >= 10 && cast.every(a => D[a] && D[a].length === 4 && D[a][1] > .9 && D[a][3] > 2), cast.filter(a => !D[a]));
check("English and Korean, with the same names in them", Object.keys(W).every(k => W[k].length === 2 && /[가-힣]/.test(W[k][1]) !== /^\{\w+\}$/.test(W[k][1]) && !/[가-힣]/.test(W[k][0]) && holes(W[k][0]) === holes(W[k][1])), Object.keys(W).filter(k => holes(W[k][0]) !== holes(W[k][1])));
check("no long dash, one exclamation mark at most", Object.values(W).concat(Object.values(NAME)).every(p => p.every(x => !/[—–]/.test(x) && (x.match(/!/g) || []).length < 2)));
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && !/^changelog/.test(f));
check("the world outside is named in one place only", files.filter(f => plain(read(f)).includes(NAME.world[0]) || plain(read(f)).includes(NAME.world[1])).join() === "way-out.js", files.filter(f => plain(read(f)).includes(NAME.world[0])));
check("Home has no button into the village", !/way-go|TPWayOut\.button|square\.html/.test(plain(read("home-room.js")) + read("home.html")) && !/out: true/.test(read("home-room.js")));
check("my own garage and a friend's have the button, and show it while looking round", ["house.js", "garage-visit.js"].every(f => /TPWayOut\.button\(\$\("hsOver"\)\)/.test(read(f)) && /TPLookRound\(\{[^\n]*out: true/.test(read(f))));
check("whoever walks into the door is asked: alone, and with friends there", /TPWayOut\.watch\(/.test(read("look-around.js")) && /TPWayOut\.aim\(/.test(read("look-around.js")) && /TPWayOut\.watch\(/.test(read("visit-live.js")));
check("one switch takes all of it away", /function on\(\)\{ return root\.TP_SQUARE !== false; \}/.test(O) && /b\.hidden = !on\(\)/.test(O) && /if \(!on\(\) \|\| !h3/.test(O) && /p = on\(\) &&/.test(O) && /TPWayOut\.on\(\)/.test(read("look-around.js")) && /g === "village" \? !!\(window\.TPWayOut && TPWayOut\.on\(\)\)/.test(read("visit-live.js")));
check("the garage's page has the door before its parts", (h => h.indexOf("way-out.js?v=") > 0 && h.indexOf("way-out.js?v=") < h.indexOf("visit-live.js?v=") && h.indexOf("way-out.js?v=") < h.indexOf("house.js?v="))(read("house.html")));
/* together: everybody's page finds the same row by itself */
{ const s = read("square.js"), i = s.indexOf("function arrive(){"), body = s.slice(i, s.indexOf("\n}\n", i) + 2), at = (q, bump) => vm.runInNewContext(body + "; arrive()", { location: { search: q }, V: { map: { free: (x, z) => Math.hypot(x, z) > 3 && !(bump && Math.hypot(x - 2, z - 10) < 2) }, roomy: () => true }, Math, parseInt });
  const all = [0, 1, 2, 3, 4, 5].map(k => at("?from=visit&with=mjxk3a9q." + k, true)), gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); check("six who go together stand in one row, all facing one way, nobody on another's toes", all.every(p => p.every(isFinite) && p[2] === all[0][2]) && all.every((a, x) => all.every((b, y) => x === y || gap(a, b) > 1.3)) && gap(all[0], all[1]) < 1.4 && gap(all[0], all[2]) < 1.4, all);
  check("another group stands somewhere else", gap(at("?with=mjxk3a9q.0"), at("?with=mjxk3b2z.0")) > .2); check("whoever comes alone, or with rubbish in the address, still arrives", ["", "?with=", "?with=<b>.9", "?with=mjxk3a9q.7"].every(q => at(q).every(isFinite))); }
check("out of a friend's door, home is still one's own", /from=visit\\b\/\.test\(location\.search\)\) return rrgGo\("house\.html", true\)/.test(read("square.js")));
console.log(`check-v2-way-out: ${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
