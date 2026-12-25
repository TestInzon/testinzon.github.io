// check-v21360.js — v2.136.0 · the ten 3D characters: every file is there, the
// faces come from one shared list, and nothing about a face or a movement can
// be told who the impostor is. node tests/check-v21360.js
const fs = require("fs"), path = require("path"), vm = require("vm"), zlib = require("zlib"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
const src = read("characters3d.js"), code = bare(src), r3 = read("race3d.js");

// ── the lists, run as shipped (the 3D library is only stood in for) ──
const box = { URL, performance: { now: () => 0 }, Map, Math };
box.THREE = new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : box.THREE, construct: () => ({}), apply: () => box.THREE });
vm.runInNewContext(src.replace(/^import .*$/m, "").replace(/import\.meta\.url/g, '"https://x/characters3d.js"').replace(/^export /gm, "") +
  "\n;this.o = { CHARACTER_IDS, AVATAR_TO_CHARACTER, EXPRESSIONS, POSES, KIND_POSES, REACTIONS };", box);
const O = box.o, TEN = ["finn", "wommy", "lumi", "koki", "koda", "paddy", "kiki", "roo", "wally", "maggie"];
check("the ten characters, and no other", O.CHARACTER_IDS.join() === TEN.join() && Object.values(O.AVATAR_TO_CHARACTER).sort().join() === TEN.slice().sort().join());
const faceKeys = new Set(Object.values(O.EXPRESSIONS).flatMap(e => Object.keys(e)));
check("the sheets' six faces and the calm one", ["smile", "happy", "excited", "laughing", "surprised", "curious", "prayerful"].every(k => O.EXPRESSIONS[k]));
check("a face changes the face and the head only", [...faceKeys].every(k => new RegExp("[{ ]" + k + ": ").test(code.match(/const FACE0 = \{[^}]*\}/)[0])));
Object.entries(O.REACTIONS).forEach(([k, r]) => check("moment " + k + " has a face and a pose that exist", O.EXPRESSIONS[r.face] && (!r.pose || O.POSES[r.pose]) && (!r.then || O.EXPRESSIONS[r.then]) && Object.keys(r).every(x => /^(face|pose|hold|then|thenHold)$/.test(x))));

// ── files: full and light, squeezed and plain, and small enough ──
const dir = path.join(root, "characters3d"); let light = 0, full = 0;
TEN.forEach(id => ["", "-lite"].forEach(l => {
  const f = x => path.join(dir, id + l + x), glb = fs.readFileSync(f(".glb")), gz = fs.readFileSync(f(".glb.gz")), pic = fs.readFileSync(f(".webp"));
  check(id + l + ": the squeezed file is the plain one", zlib.gunzipSync(gz).equals(glb) && glb.toString("latin1", 0, 4) === "glTF" && pic.toString("latin1", 8, 12) === "WEBP");
  const g = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12))), names = g.skins[0].joints.map(j => g.nodes[j].name);
  check(id + l + ": the shared bones are there", ["root", "hips", "chest", "head", "armL", "armR", "foreL", "foreR", "handL", "handR"].every(b => names.includes(b)));
  l ? light += gz.length + pic.length : full += gz.length + pic.length;
}));
check("all ten light ones stay under 1.1 MB, all ten full ones under 3 MB (" + (light >> 10) + " and " + (full >> 10) + " KB)", light < 1.1 * 1048576 && full < 3 * 1048576);
check("no other animal is in the folder", fs.readdirSync(dir).every(f => TEN.includes(f.split(/[-.]/)[0]) || ["fit.json", "API.md"].includes(f)));

// ── the impostor stays hidden ──
const WORDS = /impost|\brole|secret|isImp|\bspy|guilty|culprit|traitor|villain/i, SHORT = /\bimp[A-Z_]/, SECRET = { test: s => WORDS.test(s) || SHORT.test(s) };
check("the characters' code knows no role", !SECRET.test(code));
check("nor does the list of moments", !SECRET.test(JSON.stringify(O.REACTIONS)));
check("it asks nobody: no room, no database, no storage, no other script's data", !/firebase|localStorage|sessionStorage|\broom\b|\bwindow\b|document\.|globalThis|postMessage|addEventListener/.test(code));
check("chance comes from the player's id and the clock only", !/Math\.random|Date\.now|crypto/.test(code));
check("a character is made from its size, a player's id, calm and shadows only", [...new Set(code.match(/\bo\.\w+/g))].every(k => ["o.detail", "o.seed", "o.calm", "o.shadows", "o.hold", "o.strength", "o.instant", "o.then", "o.thenHold", "o.speed", "o.cull", "o.y"].includes(k)));
// every page and script that uses them: what is handed over is never a role
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== "characters3d.js"), users = files.filter(f => /characters3d\.js|loadCharacter\(/.test(read(f)));
check("the race uses them", users.includes("race3d.js"));
users.forEach(f => {
  const s = bare(read(f)), calls = s.match(/(\.(react|express|pose|talk|lookAt|feel)\(|loadCharacter\()[^;]{0,160}/g) || [];
  check(f + ": no face, movement or look is chosen from a role", calls.every(c => !SECRET.test(c.replace(/'(innocents|impostors)-win'/g, ""))));
});
check("these checks would catch one", SECRET.test("c.react(isImpostor ? 'accused' : 'idle')") && SECRET.test("c.express(p.id === room.impId ? 'worried' : 'smile')"));

// ── the same everywhere ──
check("light or full, the clock is the same", !/detail/.test(code.replace(/o\.detail === 'light'/, "")));
const V = (read("CHANGELOG.md").match(/^## .*?\[(\d+\.\d+\.\d+)\]/m) || [])[1];
check("the race loads this version's file", new RegExp("from './characters3d\\.js\\?v=" + V.replace(/\./g, "\\.") + "'").test(r3));
check("drivers face the screen, so their faces can be seen", /this\.who\.lookAt\(camera\.position\)/.test(r3));
check("the simple figure stands in when a file can't come", /setTimeout\(plain, 6000\)/.test(r3) && /\}, plain\);/.test(r3));
console.log((fail ? "FAILED" : "OK") + " check-v21360: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
