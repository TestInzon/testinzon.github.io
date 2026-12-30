// tests/check-v2-coach.js · the coach on the village's grass (coach.js, coach3d.js, met.js; the owner, 30 December 2026: "Maybe a quirky villager can inform about what each avatar can do?", "He should be a neat fella", "should also have notification if user never spoke to them before")
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), "utf8"), size = f => { try { return fs.statSync(at(f)).size; } catch (e) { return 0; } };
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok) { bad++; console.log("FAIL  " + name + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 300))); } };
const C = require("../coach.js"), O = require("../own-moves.js"), js = read("coach.js"), d3 = read("coach3d.js"), sq = read("square.js"), ko = /[가-힣]/;
const lines = Object.entries(C.W).concat(Object.entries(C.SAYS).flatMap(([k, s]) => Object.entries(s).map(([m, p]) => [k + "." + m, p])));
check("every line stands in both languages", lines.every(([, p]) => p.length === 2 && !ko.test(p[0]) && ko.test(p[1])), lines.filter(([, p]) => p.length !== 2 || ko.test(p[0]) || !ko.test(p[1])).map(l => l[0]));
check("both languages have the same gaps to fill", lines.every(([, p]) => ["h", "a"].every(g => p[0].includes("{" + g + "}") === p[1].includes("{" + g + "}"))));
check("plain words, no dashes, short enough for a bubble", lines.every(([, p]) => p.every(t => !/[—–]|!!/.test(t) && t.length <= 72)), lines.filter(([, p]) => p.some(t => /[—–]|!!/.test(t) || t.length > 72)).map(l => l[0]));
check("he has a greeting, a try and a word after it for all ten, and nobody else", C.IDS.slice().sort().join() === Object.keys(O.LIST).sort().join() && C.IDS.every(k => C.SAYS[k] && ["hey", "go", "oh"].every(m => C.SAYS[k][m])));
const part = (a, b) => d3.slice(d3.indexOf(a), d3.indexOf(b, d3.indexOf(a) + a.length)), TRY = part("const TRY", "for (const L of"), has = (s, k) => new RegExp("(^|[\\s{,])" + k + ":", "m").test(s), SHOW = d3.slice(d3.indexOf("SHOW ="));
check("he tries every one of the ten, and a small double shows each", C.IDS.every(k => has(TRY, k) && has(SHOW, k)), C.IDS.filter(k => !has(TRY, k) || !has(SHOW, k)));
check("what the moves are called and do is read from own-moves.js and written nowhere else", /TPOwnMoves\.of\(/.test(js) && Object.values(O.LIST).every(m => !js.includes('"' + m.name[0] + '"') && !js.includes(m.line[0])));
check("a move that can't be done yet is said to come soon, and nobody is sent off to try it", /m\.ready \? \[\{ word: l\(W\.mine\)/.test(js) && /m\.ready \? l\(way\(m\)\)[^:]*: l\(W\.soon\)/.test(js));
check("he hears of a first move done, and stops listening when he goes", /TPOwnMoves\.when\(did\)/.test(js) && /if \(deaf\) deaf\(\)/.test(js));
check("an avatar is changed in My house alone", /o\.go\("house\.html"\)/.test(js) && !/setAvatar|rrgSetAvatar/.test(js));
check("the talk has a way out at every step", (js.match(/f\.say\(/g) || []).length > 5 && /TPFloat\(F\)/.test(js) && /data-co-go="back"/.test(js) && !/firm:/.test(js));
/* the golden mark */
const M = require("../met.js"); let told = 0; const stop = M.on(() => told++); let w = true; M.add({ id: "x", at: [1, 2], name: () => "X", waits: () => w });
check("whoever waits for a first word stands in the one list", JSON.stringify(M.all()) === '[{"id":"x","name":"X","at":[1,2],"waits":true}]', M.all()); w = false; M.told(); check("and no longer once they have met", M.all()[0].waits === false && told === 2, told); M.drop("x"); stop(); M.told(); check("who has gone is gone", !M.all().length && told === 3, told);
check("guide, postie and coach are all in it, and leave it", ["guide.js", "jobs.js", "coach.js"].every(f => /TPMet\.add\(/.test(read(f)) && /TPMet\.drop\(/.test(read(f))));
check("whom he has met is kept with the account", /rrgPrefSet\(MET/.test(js) && /rrgWatchPref\(MET/.test(js) && /MET = "worldCoachMet"/.test(js));
/* what he is made of */
const FILES = ["emu.glb", "emu.glb.gz", "emu.webp", "emu-lite.glb", "emu-lite.glb.gz", "emu-lite.webp", "coach.w3d.gz", "coach-lite.w3d.gz"].map(f => "characters3d/merchants/" + f).concat("assets/square/coach.webp", "assets/square/coach-far.webp", "assets/square/coach-far-light.webp", "villager-far.js", "coach.css");
check("his files are there", FILES.every(size), FILES.filter(f => !size(f)));
check("light enough for a phone: the whole of him under 420 kB, the light version under 200", size("characters3d/merchants/emu.glb.gz") + size("characters3d/merchants/emu.webp") + size("characters3d/merchants/coach.w3d.gz") < 420000 && size("characters3d/merchants/emu-lite.glb.gz") + size("characters3d/merchants/emu-lite.webp") + size("characters3d/merchants/coach-lite.w3d.gz") < 200000);
{ const J = f => { const b = fs.readFileSync(at(f)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))); }, faces = f => { const g = J(f), p = g.meshes[0].primitives[0]; return g.accessors[p.indices].count / 3; }; const a = faces("characters3d/merchants/emu.glb"), b = faces("characters3d/merchants/emu-lite.glb"); check("not more faces than the village can carry (16,000 and 6,500)", a < 16000 && b < 6500, [a, b]); }
check("from afar he is one small picture, and the real one is fetched only near by", /import\("\.\/villager-far\.js"/.test(js) && /if \(d < SEE \+ 4\)\{?[^}]*real\(\);/.test(js));
check("he comes last into the village, by himself, and leaves with it", /TPCoach: "coach\.js"/.test(sq) && /S\.coach\.end\(\)/.test(sq));
console.log(bad ? "check-v2-coach: " + bad + " of " + n + " failed" : "check-v2-coach: all " + n + " passed"); process.exit(bad ? 1 : 0);
