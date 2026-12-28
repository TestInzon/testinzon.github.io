// tests/check-v2-helper.js — the helper in the world (helper.js, helper-core.js, helper-words.js, helper3d.js): walked through the real village without a
// screen: never in a doorway, never lost, never in the way; it is always named as a bot, in both languages; and what it says is only about what is beautiful.
//   node tests/check-v2-helper.js
const fs = require("fs"), path = require("path"), zlib = require("zlib"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"); let n = 0, bad = 0;
const check = (t, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + t + (x !== undefined ? " — " + x : "")); } };
const { brain } = require("../helper-core.js");

/* ── the village's own ground ── */
const b = zlib.gunzipSync(fs.readFileSync(path.join(root, "places3d/square.w3d.gz"))), W = JSON.parse(b.slice(8, 8 + b.readUInt32LE(4))), src = read("square3d.js"), at = src.indexOf("export function walkmap"), end = src.indexOf("\n}", at) + 2;
const map = new Function("clamp", "return (" + src.slice(at + 7, end) + ")")((x, a, z) => Math.min(z, Math.max(a, x)))(W.walk);
const near = (x, z) => { if (map.free(x, z)) return [x, z]; for (let r = .5; r < 9; r += .5) for (let i = 0; i < 24; i++) { const p = x + Math.cos(i / 24 * 6.283) * r, q = z + Math.sin(i / 24 * 6.283) * r; if (map.free(p, q)) return [p, q]; } return null; };
const passes = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.ceil(l / .25); for (let i = 0; i <= k; i++) if (!map.free(x0 + (x1 - x0) * i / (k || 1), z0 + (z1 - z0) * i / (k || 1))) return false; return true; };
const doors = [...W.doors.map(([id, x, z, q]) => [x + Math.sin(q) * 1.5, z + Math.cos(q) * 1.5, 2]), ...W.shops.map(([id, x, z, q]) => [x + Math.sin(q) * 2.1, z + Math.cos(q) * 2.1, 2])];
const mind = () => brain({ free: map.free, y: map.height, passes, near, route: (a, c, d, e) => { const L = map.way(a, c, d, e); return L ? L.slice(1) : []; }, shy: doors });
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, spots = []; while (spots.length < 400) { const x = -54 + rnd() * 108, z = -90 + rnd() * 132; if (map.free(x, z) && map.way(0, 12, x, z)) spots.push([x, z]); }
const run = (v, laps, hz) => {
  const B = mind(), me = { x: 0, z: 12, y: map.height(0, 12), q: Math.PI, vx: 0, vz: 0 }, S = { lost: 0, gone: 0, far: 0, t: 0, door: 0, wall: 0, touch: 0, rest: 0, nose: 0, stop: 0, shake: 0, moved: 0 }; B.put(...B.spot(me, {}), 0); const dt = 1 / hz;
  for (let k = 0; k < laps; k++) {
    const to = spots[Math.floor(rnd() * spots.length)], L = (map.way(me.x, me.z, ...to) || []).slice(1); let guard = 0;
    while (L.length && guard++ < 9000) { const [a, c] = L[0], d = Math.hypot(a - me.x, c - me.z); if (d < v * dt * 1.2) { L.shift(); continue; } me.vx = (a - me.x) / d * v; me.vz = (c - me.z) / d * v; me.x += me.vx * dt; me.z += me.vz * dt; me.q = Math.atan2(me.vx, me.vz); me.y = map.height(me.x, me.z); tick(false); }
    me.vx = me.vz = 0; for (let i = 0; i < 5 * hz; i++) tick(i > 4 * hz);
  }
  function tick(still) { const x = B.x, z = B.z, s = B.step(dt, me, {}); S.t += dt; if (s === "lost") { S.lost++; B.put(...B.spot(me, {})); return; } if (!map.free(B.x, B.z)) S.wall++; const d = Math.hypot(B.x - me.x, B.z - me.z); S.far = Math.max(S.far, d); if (d > 6) S.gone += dt; if (d < .55) S.touch += dt;
    if (still) { S.rest += dt; if (doors.some(q => Math.hypot(q[0] - B.x, q[1] - B.z) < 1.7 && Math.hypot(q[0] - me.x, q[1] - me.z) > 2)) S.door += dt; /* when its player stands in one, there is hardly another place */ if (d > 4) S.stop += dt; if (Math.hypot(B.x - x, B.z - z) > .02 * 60 * dt) S.shake += dt; const a = Math.atan2(B.x - me.x, B.z - me.z) - me.q; if (Math.abs(a - Math.round(a / 6.28319) * 6.28319) < .4) S.nose += dt; } }
  return S; };
for (const [name, v, laps, hz] of [["a stroll", 1.4, 60, 60], ["a run", 3.9, 90, 60], ["a run on a slow device", 3.9, 60, 15]]) { const S = run(v, laps, hz), pc = x => (x * 100).toFixed(1) + "%"; if (process.env.SHOW) console.log(name, JSON.stringify(S));
  check(name + ": never inside a wall", S.wall === 0, S.wall); check(name + ": hardly ever left behind", S.lost <= laps / 20 /* the village has narrow places since the little river; a puff of sparkles brings it back */, S.lost + " times in " + laps + " walks"); check(name + ": close by nearly always", S.gone / S.t < .02, pc(S.gone / S.t)); check(name + ": keeps its distance", S.touch / S.t < .02, pc(S.touch / S.t));
  check(name + ": never rests in a doorway", S.door === 0, S.door.toFixed(1) + " s"); check(name + ": is there when its player rests", S.stop / S.rest < .02, pc(S.stop / S.rest)); check(name + ": stands still at rest", S.shake / S.rest < .04, pc(S.shake / S.rest)); check(name + ": not before their nose", S.nose / S.rest < .08, pc(S.nose / S.rest)); }
{ /* somebody walks straight at it: it stands aside */ const B = mind(), me = { x: 0, z: 16, y: 0, q: Math.PI, vx: 0, vz: -1.6 }; me.z = 14; B.put(0, 12, 0); let low = 9; for (let i = 0; i < 120; i++) { me.z += me.vz / 60; B.step(1 / 60, me, {}); low = Math.min(low, Math.hypot(B.x - me.x, B.z - me.z)); } check("stands aside", low > .5, low.toFixed(2)); }
/* nobody is walked into: whoever sets off straight through it has room, and neither goes through the other */
{ let low = 9; for (const dir of [0, 1.1, 2.3, 3.6, 4.9]) for (const v of [1.6, 3.9]) { const B = mind(), me = { x: 0, z: 12, y: 0, q: dir, vx: 0, vz: 0 }; B.put(Math.sin(dir) * 1.9, 12 + Math.cos(dir) * 1.9, 0); for (let i = 0; i < 60; i++) { me.vx = Math.sin(dir) * v; me.vz = Math.cos(dir) * v; const a = me.x + me.vx / 60, c = me.z + me.vz / 60; if (!map.free(a, c)) break; me.x = a; me.z = c; B.step(1 / 60, me, {}); low = Math.min(low, Math.hypot(B.x - me.x, B.z - me.z)); } } check("two never go through each other, walking or running", low > 1.35, low.toFixed(2)); }

/* on the way it doesn't walk between its player and the camera behind them */
{ let cover = 0, all = 0; for (const [q0, v] of [[Math.PI, 1.5], [Math.PI, 3.6], [.4, 1.5], [2.2, 3]]) { const B = mind(), me = { x: 0, z: q0 === Math.PI ? 14 : -4, y: 0, q: q0, vx: 0, vz: 0 }; B.put(...B.spot(me, { cam: q0 + Math.PI }), 0); for (let i = 0; i < 300; i++) { const a = me.x + Math.sin(q0) * v / 60, c = me.z + Math.cos(q0) * v / 60; if (!map.free(a, c)) break; me.x = a; me.z = c; me.vx = Math.sin(q0) * v; me.vz = Math.cos(q0) * v; B.step(1 / 60, me, { cam: q0 + Math.PI }); if (i < 60) continue; all++; const to = Math.atan2(B.x - me.x, B.z - me.z) - (q0 + Math.PI); if (Math.cos(to) > .8) cover++; } } check("it doesn't walk before the camera", all > 300 && cover / all < .05, (cover / all * 100).toFixed(0) + "% of " + all); }

/* ── its words ── */
const { THINGS, LINES, HELLO, BYE } = (() => { const w = {}; new Function("window", read("helper-words.js"))(w); return w.TPHelperWords; })(), ten = ["finn", "wommy", "lumi", "koki", "koda", "paddy", "kiki", "maggie", "roo", "wally"], ko = /[가-힣]/, all = ten.flatMap(c => (LINES[c] || []).map(l => [c, ...l]));
check("each of the ten has a hello and at least six lines, all their own", ten.every(c => (HELLO[c] || []).length === 2 && (LINES[c] || []).length >= 6) && new Set(all.map(l => l[2])).size === all.length && new Set(all.map(l => l[3])).size === all.length);
check("every line in English and Korean, short enough to be read in passing", all.every(l => l[2] && !ko.test(l[2]) && ko.test(l[3]) && l[2].length <= 96 && l[3].length <= 52), all.filter(l => l[2].length > 96 || l[3].length > 52).map(l => l[0] + " " + l[1]).join());
check("the hello and the good-bye too", ten.every(c => [HELLO, BYE].every(H => !H || !H[c] || !ko.test(H[c][0]) && ko.test(H[c][1]))));
/* "let's not make it point out objectives": nothing one can do, find, buy or win */
const AIM = /quest|merchant|shop|buy|sell|shell|game|play|race|verse|passage|hidden|secret|\bfind (?!out)|look for|\bkey|open (?!water)|press|tap|door|lobby|Impostor|Stamp|Origin|win\b|prize|reward|퀘스트|상인|가게|사세요|조가비|게임|경주|구절|말씀|숨은|숨겨|비밀|찾|열쇠|누르|문을|로비|임포스터|도장|상품|보상/i;
check("no line points at an aim", !all.some(l => AIM.test(l[2]) || AIM.test(l[3])), all.filter(l => AIM.test(l[2]) || AIM.test(l[3])).map(l => l[2] + " " + l[3]).join(" / "));
check("no dash in them", !all.some(l => /[–—]/.test(l[2] + l[3])));
check("each speaks of something this place has, and only a far place says let's go", all.every(l => Object.values(THINGS).some(T => T[l[1]])) && all.every(l => (l[4] === "!go") === Object.values(THINGS).some(T => (T[l[1]] || {}).go)));
{ const T = THINGS.village, w = W, D = (x, z) => map.height(x, z); check("what stands in the village stands where it is said to", T.fountain.at[0].every((v, i) => i === 1 || Math.abs(v) < 1) && Object.values(T).every(t => t.sky || t.at.every(a => a.length === 3 && a.every(isFinite) && t.from < t.to))); }

/* ── always known as a bot, on or off with one press, and one switch for all of it ── */
const page = read("helper.js"), three = read("helper3d.js"), sq = read("square.js"), net = read("square-net.js");
global.RRG = { langPref: () => LANG, ic: () => "", }; let LANG = "en"; global.escapeHTML = x => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); global.nameHTML = p => escapeHTML(p.name) + (p.isBot ? "[bot]" : ""); global.avatarHTML = p => "[" + p.avatarId + "]"; global.avatarById = a => ({ id: a }); global.avatarName = a => a.id;
const store = {}; global.localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }; const H = require("../helper.js"), calls = []; let mine = "";
const made = { with: w => w === "me" ? mine : "", call: async (w, a) => { calls.push("call " + a); mine = "~helper"; return true; }, send: w => { calls.push("send"); mine = ""; }, talk: x => calls.push("talk " + x), hush() {} }, told = [];
check("its name says whose helper it is and carries the robot, in both languages", H.tag("Grace") === "Grace's helper[bot]" && (LANG = "ko", H.tag("Grace")) === "Grace님의 도우미[bot]" && H.tag("<b>").includes("&lt;b&gt;")); LANG = "en";
(async () => {
  H.join(made, { me: () => ({ avatarId: "koala" }), told: a => told.push(a), paint() {}, line() {} }); check("nobody comes by themselves the first time", !calls.some(c => c.startsWith("call")));
  check("the first press asks who shall come", H.press("go") === "pick"); check("ten to choose from, none of the five that aren't to be seen", (H.card("pick").match(/data-hp="a:/g) || []).length === 10 && !/chick|eagle|lion|sheep|tiger/.test(H.card("pick") + page));
  H.press("a:turtle"); await 0; await 0; await 0; check("one press, and it comes and the others are told which", calls.includes("call turtle") && told.join() === "turtle", calls + " | " + told);
  const c = H.card("card"); check("its card says that nobody else plays it", /small bot/.test(c) && /Nobody else/.test(c) && /\[bot\]/.test(c)); H.press("talk"); check("its talk is switched off there, and stays off", calls.includes("talk false") && JSON.parse(store.tp_helper).talk === false && H.kept().talk === false);
  check("somebody else's helper is shown with its own face", /\[kangaroo\]/.test(H.card("theirs", "Hope", "kangaroo")) && !/\[turtle\]/.test(H.card("theirs", "Hope", "kangaroo")) && /TPHelper\.card\([^;]*\.h\)/.test(sq));
  H.press("go"); check("the next press sends it off", calls.includes("send") && told[1] === "" && H.kept().on === false && H.kept().a === "turtle"); H.press("go"); await 0; await 0; await 0; check("and the next brings the same one back", calls.filter(x => x === "call turtle").length === 2);
  H.makeRoom("me"); check("it leaves when a friend wants its seat", calls[calls.length - 1] === "send"); store.tp_helper = '{"a":"lion","on":1}'; check("nonsense on the device does no harm", H.kept().a === "" && H.kept().on === false); const no = H.press("a:lion"); check("only the ten", no === null && !calls.includes("call lion"));
  check("every word in English and Korean", Object.values(H.W).every(p => p.length === 2 && !ko.test(p[0]) && ko.test(p[1]) && (p[0].match(/\{\w+\}/g) || []).join() === (p[1].match(/\{\w+\}/g) || []).join()));
  H.ON = false; check("one switch, and there is no helper anywhere", H.row() === "" && H.button() === null && H.press("go") === null); H.ON = true;
  /* it is no player: no shells, no verses, no seat, nothing sent while it walks */
  check("it earns nothing, answers nothing and writes nothing", ![page, three, read("helper-core.js"), read("helper-words.js")].some(f => /TPShells|TPQuest|firebase\b|\.database\(|RRG\.award|\bearn\(/.test(f.replace(/\/\*[\s\S]*?\*\//g, ""))));
  check("the wire carries only which of the ten it is", /h: ?null|h: a \|\| null/.test(sq) && /dolphin\|wombat|TEN|FACE/.test(net)); check("the puff and the lantern carry the robot", (three.match(/robot\(/g) || []).length >= 2);
  check("whoever hushes it is obeyed, and it is silent beside other people", /if \(!talk \|\| quiet/.test(three) && /!p\.helper && Math\.hypot/.test(three));
  /* charm only (the owner, 28 Dec 2026: "we shouldn't have the bot help that much"): it sits down with somebody who stands still and waves at merchants, and points at nothing */
  check("it sits down after a while and gets up with its player", /this\.idle < REST/.test(three) && /this\.sat = false/.test(three) && /const busy = m\.going/.test(three)); check("a merchant gets one wave a minute", /n - \(this\.met\.get\(e\.id\)/.test(three));
  check("on the ground no long tail goes into it", ["maggie", "paddy", "roo", "wally", "kiki"].every(k => new RegExp("LAY = \\{[^}]*" + k + ": \\.\\d").test(read("together-moves.js"))));
  check("it never leads to a merchant, a quest or anything hidden", !/quest|treasure|hidden|secret|shell|boxes/i.test(Object.values((() => { const m = { exports: {} }; new Function("module", "window", read("helper-words.js"))(m, m.exports); return m.exports.TPHelperWords || m.exports; })().LINES || {}).flat(2).filter(x => typeof x === "string").join(" ")));
  /* a ride never leaves it behind (the owner: "so that they don't get lost"): where there is no room for two just now it follows, and takes its place once it falls back */
  check("too far behind a ride, it is in its place with a puff", /if \(!r\) \{[^\n]*Math\.hypot\(x - m\.x, z - m\.z\) > 7\)[^\n]*if \(this\.sit\(oid\)\)/.test(three) && /return this\.seat = true/.test(three)); check("a friend who wants the place gets it", /makeRoom/.test(page));
  /* whoever walks stays on their own feet (walk3d.js: the hips moved a little further aside with every step) */
  check("a walker's hips keep their place", /B\.root\.position\.x = px - sway/.test(read("walk3d.js")) && !/B\.root\.position\.[xz] [-+]=/.test(read("walk3d.js")));
  console.log(`check-v2-helper: ${n - bad}/${n}`); process.exit(bad ? 1 : 0);
})();
