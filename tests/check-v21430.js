// check-v21430.js — v2.143.0 · nobody waits for the 3D race: it is made ready
// while no one is typing, and a slow device gets the flat road. node tests/check-v21430.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", s.indexOf(")", i)); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };
const rb = read("race-bar.js"), r3 = read("race3d.js");
// the choice, run as shipped
const drawn = [], cls = () => ({ toggle(){}, remove(){}, add(){} });
const shell = { hidden: false, firstChild: {}, offsetParent: {}, style: {}, classList: cls(), hasAttribute: () => false, querySelector: () => ({}), children: [] };
const c = { window: { innerWidth: 1200, Race3D: { ok: true, ready: () => c.isReady, paint: () => { drawn.push("3d"); return true; } } }, mpState: { room: { startedAt: 1 } }, isReady: false, rrgChase(){}, rrgRaceMove(){ c.RB_KEY(); }, rrgRaceBarPaint(){ drawn.push("flat"); } };
vm.createContext(c); vm.runInContext(fn(rb, "rbSeen") + "\nconst RB_PHONE = null, RB_SLOTS = {};\n" + fn(rb, "rrgSoloRound") + "\n" + fn(rb, "rrgRaceKey") + "\n" + fn(rb, "rbPhone") + "\nfunction RB_KEY(){ RB_SLOTS.key = rrgRaceKey(); RB_SLOTS.n = 0; RB_SLOTS.of = {}; }\n" + fn(rb, "rrgRacePaint"), c);   // v2.207.0
c.rrgRacePaint(shell, [{}, {}], 9); c.isReady = true; c.rrgRacePaint(shell, [{}, {}], 9);
check("not ready when the round opens: the flat road, for the whole round", drawn.join() === "flat,flat");
c.mpState.room = { startedAt: 2 }; c.rrgRacePaint(shell, [{}, {}], 9);
check("ready by the next round: 3D", drawn[2] === "3d");
c.window.Race3D.ok = false; c.rrgRacePaint(shell, [{}, {}], 9);
check("3D gives up in the middle of a round: the flat road takes over", drawn[3] === "flat" && /"race3d-off"/.test(rb) && /'race3d-off'/.test(r3));
// getting ready
const w = fn(r3, "warm");
check("every heavy piece waits for a quiet moment and stops once somebody types", (w.match(/await rest\(\)/g) || []).length >= 5 && (w.match(/!free\(\)/g) || []).length >= 5);
check("shaders and one whole drawing are done ahead", /TPGL\.ready\(renderer, scene, camera\)/.test(w) && /frustumCulled = false/.test(w));
check("a device that draws too slowly keeps the flat road, before a round and during one", /> \(window\.TPGL\.held && window\.TPGL\.held\(\) \? 160 : SLOW_MS\) && !ALWAYS/.test(w) && /crawl >= 2 && pixelRatio <= 1 && !ALWAYS\) \{ gaveUp\(\); giveUp\(\)/.test(r3));
const f = fn(rb, "rrgRaceWarm");
check("never while typing, and not near the end of the count", /stage\.dataset\.stage !== "round"/.test(f) && /> 2500/.test(f));
{ const row = s => (s.match(/\{ id: p\.playerId[\s\S]*?\}\);/) || [""])[0], keys = ["id", "name", "avatarId", "me", "team"];
  check("the people it gets ready for are the people in the race", keys.every(k => new RegExp("\\b" + k + ":").test(fn(rb, "rrgRaceRow")) && new RegExp("\\b" + k + ":").test(row(fn(read("fast-victorious.html"), "sdRaceRows")))) && /r\.team \|\| 0/.test(r3.slice(r3.indexOf("const fieldSig"), r3.indexOf("function newCar")))); }
console.log((fail ? "FAILED" : "OK") + " check-v21430: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
