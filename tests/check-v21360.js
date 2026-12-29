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
vm.runInNewContext(src.replace(/^import .*$/gm, "").replace(/import\.meta\.url/g, '"https://x/characters3d.js"').replace(/^export /gm, "") +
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
check("no other animal is in the folder", fs.readdirSync(dir).every(f => TEN.includes(f.split(/[-.]/)[0]) || ["fit.json", "API.md", "wear", "skin", "merchants"].includes(f)) && fs.readdirSync(path.join(dir, "skin")).every(f => TEN.includes(f.split(/[-.]/)[0])));

// ── no seams, no loose pieces (the first round had a jagged ring round Finn's neck and tails that hung in the air) ──
function skin(glb){
  const n = glb.readUInt32LE(12), g = JSON.parse(glb.toString("utf8", 20, 20 + n)), o = 28 + n, p = g.meshes[0].primitives[0];
  const at = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView]; return [o + v.byteOffset, a.count, v.byteStride]; };
  const [po, pn, ps] = at(p.attributes.POSITION), [io, im] = at(p.indices), ids = new Map(), pts = [], of = [];
  for (let i = 0; i < pn; i++){ const q = [0, 2, 4].map(k => glb.readInt16LE(po + i * (ps || 8) + k) * 2.2 / 32767), k = q.map(x => Math.round(x * 4000)).join(); if (!ids.has(k)){ ids.set(k, pts.length); pts.push(q); } of.push(ids.get(k)); }
  const tri = []; for (let i = 0; i < im; i += 3){ const t = [0, 1, 2].map(k => of[glb.readUInt16LE(io + (i + k) * 2)]); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) tri.push(t); }
  const up = pts.map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; tri.forEach(t => { up[root(t[0])] = root(t[1]); up[root(t[1])] = root(t[2]); });
  const piece = new Map(); tri.forEach(t => { const r = root(t[0]); piece.set(r, (piece.get(r) || 0) + 1); });
  const body = [...piece].sort((a, b) => b[1] - a[1])[0][0], sub = (a, b) => a.map((x, i) => x - b[i]), edge = new Map(); let folds = 0;
  tri.forEach(t => { if (root(t[0]) !== body) return; const u = sub(pts[t[1]], pts[t[0]]), v = sub(pts[t[2]], pts[t[0]]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c); if (l < 1e-5) return; const m = c.map(x => x / l);
    for (let k = 0; k < 3; k++){ const a = t[k], b = t[(k + 1) % 3], e = Math.min(a, b) + "_" + Math.max(a, b), w = edge.get(e); if (w){ if (w[0] * m[0] + w[1] * m[1] + w[2] * m[2] < -0.2) folds++; } else edge.set(e, m); } });
  // every other piece (feather, petal, tail, wing) has to touch something that isn't itself
  const cell = .04, grid = new Map(), key = q => q.map(x => Math.floor(x / cell)).join(); pts.forEach((q, i) => { const r = root(i); if (!piece.has(r)) return; const k = key(q); (grid.get(k) || grid.set(k, []).get(k)).push([r, q]); });
  let loose = 0; for (const r of piece.keys()){ if (r === body) continue; let ok = false; for (let i = 0; i < pts.length && !ok; i++){ if (root(i) !== r) continue; const q = pts[i], c = q.map(x => Math.floor(x / cell)); for (let a = -1; a < 2 && !ok; a++) for (let b = -1; b < 2 && !ok; b++) for (let d = -1; d < 2 && !ok; d++) for (const [s, z] of grid.get([c[0] + a, c[1] + b, c[2] + d].join()) || []) if (s !== r && Math.hypot(q[0] - z[0], q[1] - z[1], q[2] - z[2]) < .035){ ok = true; break; } } if (!ok) loose++; }
  return { folds, loose };
}
TEN.forEach(id => ["", "-lite"].forEach(l => { const r = skin(fs.readFileSync(path.join(dir, id + l + ".glb"))); check(id + l + ": the skin has no creased ring or fleck (" + r.folds + ")", r.folds <= 4); check(id + l + ": every feather, tail and wing touches the body (" + r.loose + " loose)", r.loose === 0); }));

// ── the impostor stays hidden ──
const WORDS = /impost|\brole|secret|isImp|\bspy|guilty|culprit|traitor|villain/i, SHORT = /\bimp[A-Z_]/, SECRET = { test: s => WORDS.test(s) || SHORT.test(s) };
check("the characters' code knows no role", !SECRET.test(code));
check("nor does what they always wear (characters3d-own.js)", !SECRET.test(bare(read("characters3d-own.js"))) && !/Math\.random|Date\.now|\bwindow\b|document\./.test(bare(read("characters3d-own.js"))));
check("nor does the list of moments", !SECRET.test(JSON.stringify(O.REACTIONS)));
check("it asks nobody: no room, no database, no storage, no other script's data", !/firebase|localStorage|sessionStorage|\broom\b|\bwindow\b|document\.|globalThis|postMessage|addEventListener/.test(code));
check("chance comes from the player's id and the clock only", !/Math\.random|Date\.now|crypto/.test(code));
check("a character is made from its size, a player's id, its look, calm and shadows only", [...new Set(code.match(/\bo\.\w+/g))].every(k => ["o.detail", "o.look", "o.seed", "o.calm", "o.shadows", "o.hold", "o.strength", "o.instant", "o.sits", "o.then", "o.thenHold", "o.speed", "o.cull", "o.y", "o.fur", "o.skinned", "o.tint"].includes(k)) && /, skinned: tex \? s : null \};/.test(code) && /skin = skinOf\(id, o\.look\), s = skin \?/.test(code));      // o.skinned: the picture of the colour in that look, nothing else. o.tint: the shade of a merchant of the world, who is no player
// every page and script that uses them: what is handed over is never a role
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== "characters3d.js"), users = files.filter(f => /characters3d\.js|loadCharacter\(/.test(read(f)));
check("the race uses them", users.includes("race3d.js"));
users.forEach(f => {
  const s = bare(read(f)), calls = s.match(/(\.(react|express|pose|talk|lookAt|feel)\(|loadCharacter\()[^;]{0,160}/g) || [];
  check(f + ": no face, movement or look is chosen from a role", calls.every(c => !SECRET.test(c.replace(/'(innocents|impostors)-win'/g, ""))));
});
check("these checks would catch one", SECRET.test("c.react(isImpostor ? 'accused' : 'idle')") && SECRET.test("c.express(p.id === room.impId ? 'worried' : 'smile')"));

// ── the same everywhere ──
check("light or full, the clock is the same", !/detail/.test(code.replace(/o\.detail === 'light'/g, "").replace(/o\.detail !== 'light' && o\.fur/, "")));
const V = (read("CHANGELOG.md").match(/^## .*?\[(\d+\.\d+\.\d+)\]/m) || [])[1];
check("the race loads this version's file", new RegExp("from './characters3d\\.js\\?v=" + V.replace(/\./g, "\\.") + "'").test(r3));
check("drivers face the screen at the start and over the line, and the road between them ", /const to = film \|\| !go && !this\.home \? 1 : 0;/.test(r3) && /who\.lookAt\(this\.sight\(/.test(r3));
check("no pale seat beside a turned driver", !/th\.seat/.test(bare(r3)));
const ward = read("impostor-3d/wardrobe.js");
check("glasses stand on the skin over the eye, not level with the beak's tip", /function eyeSkin\(/.test(ward) && ["glasses", "monocle"].every(n => { const b = ward.slice(ward.indexOf("function " + n + "(")).split(/\n(?=export |\/\*|})/)[0]; return /eyeSkin\(T/.test(b) && !/sockets\.face/.test(b); }));
check("nobody looks cross: no brow pulled down hard", Object.entries(O.EXPRESSIONS).every(([, e]) => (e.tilt || 0) >= -0.3));
check("the simple figure stands in when a file can't come", /setTimeout\(plain, 6000\)/.test(r3) && /\}, plain\);/.test(r3));
console.log((fail ? "FAILED" : "OK") + " check-v21360: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
