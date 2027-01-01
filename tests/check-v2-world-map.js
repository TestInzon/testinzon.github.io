// check-v2-world-map.js · the round map, the big one and the way there, in numbers: way-lead.js, world-map.js, assets/world/. In a browser: tests/world-map.mjs. Run: node tests/check-v2-world-map.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), L = require("../way-lead.js"), M = require("../world-map.js"), read = f => fs.readFileSync(path.join(root, f), "utf8");
let ok = 0; const bad = []; const check = (n, v, x) => { if (v) ok++; else { bad.push(n); console.log("FAIL " + n + (x === undefined ? "" : ": " + JSON.stringify(x))); } };

/* what lies in nearly the same direction gathers with its number, nobody is lost, and what is followed never disappears into a crowd */
{ let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (let n = 0; n < 400; n++) { const L0 = Array.from({ length: Math.floor(rnd() * 14) }, (_, i) => ({ i, a: rnd() * 7 - 3.5, alone: rnd() < .15 })), G = M.gather(L0, .42), all = G.flatMap(g => g.L.map(m => m.i)).sort((a, b) => a - b); if (all.join() !== L0.map(m => m.i).join()) { check("everybody is in one group", false, [L0, G]); break; } if (G.some(g => g.L.length > 1 && g.L.some(m => m.alone))) { check("what stands alone stays alone", false, G); break; } }
  check("two friends in one direction are one with a 2, over the seam too", M.gather([{ a: 3.1 }, { a: -3.1 }, { a: 0 }], .42).map(g => g.L.length).sort().join() === "1,2"); check("far apart they stay two", M.gather([{ a: 0 }, { a: 1 }], .42).length === 2);
  const A = M.apart([{ a: 0, L: [1] }, { a: .05, L: [1] }, { a: 2, L: [1] }], .4); check("a job beside a friend on the rim: both can be seen", near(A[0].a, A[1].a) > .38, A.map(g => g.a)); check("an empty rim is no trouble", !M.gather([], .42).length && M.apart([{ a: 1 }], .4).length === 1); }

/* the way: a made up island with a river, one bridge and a house in the middle of the road */
{ const map = { free: (x, z) => Math.hypot(x, z) < 90 && (Math.abs(z) > 6 || Math.abs(x - 40) < 6) && !(Math.abs(x - 40) < 6 && Math.abs(z - 40) < 6), kind: (x, z) => Math.abs(x - 40) < 4 ? "road" : "grass", height: () => 0 }, out = {}, s = {};
  for (const _ of L.ground(map, [-100, -100, 100, 100], out)); for (const _ of L.spread(out.g, [-30, -60], s)); const w = L.walk(out.g, s.D, -30, 60, 1e9), left = []; let n = 0, x = 0;
  for (let i = 0; i < out.g.A.length; i++) if (out.g.A[i]) { n++; if (s.D[i] < 1e8) x++; } check("every cell one can walk in has its way (a rounding fault once shut out most of them)", n === x && n > 1000, [n, x]);
  check("it goes over the bridge and not through the river", !!w && w.every(p => Math.abs(p[1]) > 4 || Math.abs(p[0] - 40) < 8) && w.some(p => Math.abs(p[0] - 40) < 8), w); check("it arrives", !!w && Math.hypot(w[w.length - 1][0] + 30, w[w.length - 1][1] + 60) < 6); check("never through a house", w.every(p => map.free(p[0], p[1]) || Math.abs(p[1]) < 8)); check("a piece of it is a piece", L.walk(out.g, s.D, -30, 60, 40).length === 10); void left; }
check("distances as one says them", [3, 12, 97, 104, 338].map(L.round).join() === "5,10,95,100,340", [3, 12, 97, 104, 338].map(L.round));

/* the picture and its numbers are one thing, here and in the village */
{ const J = JSON.parse(read("assets/world/map.json")), js = read("square.js"), J0 = Function("return " + js.match(/J0 = (\{ box: [^}]+\})/)[1])(), webp = f => { const b = fs.readFileSync(path.join(root, "assets/world", f)), i = b.indexOf("VP8 "); return [b.readUInt16LE(i + 14) & 16383, b.readUInt16LE(i + 16) & 16383, b.length]; }, w = webp("world.webp"), v = webp("village.webp");
  check("the village knows the same edges as the picture", J.box.join() === J0.box.join() && J.sea.join() === J0.sea.join() && J.village.join() === J0.village.join(), [J, J0]); check("two dots a metre, and light", w[0] === (J.box[2] - J.box[0]) * J.px && w[1] === (J.box[3] - J.box[1]) * J.px && w[2] < 190e3, w); check("the village finer, and light", v[0] === v[1] && v[0] >= 500 && v[2] < 80e3, v);
  const lands = fs.readdirSync(path.join(root, "places3d/beyond")).filter(f => /\.land\.gz$/.test(f)); for (const f of lands) { const b = require("zlib").gunzipSync(fs.readFileSync(path.join(root, "places3d/beyond", f))), h = JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)).toString()), q = h.mid; if (q) check(f + " lies on the picture (a new land: node tools/world-map.mjs, then the .py)", q[0] > J.box[0] && q[0] < J.box[2] && q[1] > J.box[1] && q[1] < J.box[3], q); } }

/* two fingers: sliding together turns the map, a pinch, a twist, or one finger that rests does not */
{ const T = M.together; check("together: side by side", T([9, 0], [8, 1]) > .95); check("together: a pinch is not", T([9, 0], [-9, 0]) === 0); check("together: one finger rests: it isn't either", T([0, 0], [12, 0]) === 0 && T([1, 0], [14, 0]) < .1); check("together: round each other is not", T([0, 9], [0, -9]) === 0 && T([0, 0], [0, 0]) === 0); }
/* where a point of the picture lies on the ground, and that it is the same place again after the look has moved there */
{ const c = { yaw: .7, pitch: .9, far: 400 }, o = M.level(c, 0, 0, 800, 0), r = M.level(c, 100, 0, 800, 0), d = M.level(c, 0, 100, 800, 0); check("level: the middle is the middle", Math.hypot(...o) < 1e-6, o); check("level: to the right is to the right, down is towards me", r[0] * Math.cos(.7) - r[1] * Math.sin(.7) > 20 && Math.abs(r[0] * Math.sin(.7) + r[1] * Math.cos(.7)) < 1e-6 && d[0] * Math.sin(.7) + d[1] * Math.cos(.7) > 20, [r, d]); check("level: no ground near the horizon", M.level({ yaw: 0, pitch: .45, far: 400 }, 0, -700, 800, 0) === null); }
/* the hint's little drawings are whole */
for (const k of ["move1", "turn2", "moveM", "turnM"]) check("the hint draws " + k, /class='way'/.test(M.fig(k)) && !/NaN|undefined/.test(M.fig(k)) && (M.fig(k).match(/<g/g) || []).length === (M.fig(k).match(/<\/g>/g) || []).length);

/* both languages, and the same blanks in them */
for (const [n, W] of [["way-lead.js", L.W], ["world-map.js", M.W]]) for (const k of Object.keys(W)) check(n + " " + k + ": English and Korean", W[k].length === 2 && /[가-힣]/.test(W[k][1] + (k === "m" ? "가" : "")) && !/[가-힣]/.test(W[k][0]) && (W[k][0].match(/\{\w+\}/g) || []).sort().join() === (W[k][1].match(/\{\w+\}/g) || []).sort().join(), W[k]);

/* where people are comes only from what the village hears anyway: no line of their own to the database, and whoever hides or is blocked never gets that far */
for (const f of ["way-lead.js", "world-map.js", "world-model.js"]) check(f + " asks nobody and sends nothing", !/firebase|_db|\.ref\(|fetch\(|\.act\(|XMLHttp|WebSocket/.test(read(f)));
{ const js = read("square.js"), f = js.slice(js.indexOf("function folk(){"), js.indexOf("function rideAt")); check("who is on it: only the village's own net, friends by the friend list, nobody who is blocked", /N\.people\(\)/.test(f) && /N\.crowd\(/.test(f) && /!b\[u\]/.test(f) && /friend\(p\.name\)/.test(f), f.slice(0, 200)); }
console.log(bad.length ? "check-v2-world-map: " + bad.length + " FAILED" : "check-v2-world-map: all " + ok + " passed"); process.exit(bad.length ? 1 : 0);
