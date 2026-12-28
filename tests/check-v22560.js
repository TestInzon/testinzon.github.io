// check-v22560 · the race tracks of Fast & Victorious. Runs the choice (race-track.js)
// and builds every track's road (race-road.js) without a page. Fails if: level votes
// or none give two pages different tracks, a stretch doesn't join the one before,
// the last round of several doesn't reach the end of the map, a track lacks a name in
// a language, a picture, its flat colours or its file, a car's place depends on its
// lane, a road folds over itself, a car is cut off by the picture's edge or hidden
// behind the line with the faces at its foot, a page fetches a track nobody chose, or a retry
// changes the stretch. node tests/check-v22560.js
const fs = require("fs"), path = require("path"), vm = require("vm"), url = require("url"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const box = { document: { currentScript: { src: "race-track.js?v=1" }, getElementById: () => null, addEventListener(){} }, RRG: { t: k => k }, Math, Object, setTimeout, setInterval: () => 0, clearTimeout }; box.window = box;
vm.createContext(box); vm.runInContext(read("race-track.js"), box);
const T = box.RaceTrack, LIST = [...T.LIST], app = read("app-common.js"), css = read("race-track.css"), r3 = read("race3d.js"), fv = read("fast-victorious.html");
const room = (votes, more) => Object.assign({ status: "lobby", players: { a: {}, b: {}, c: {}, z: { isBot: true } }, trackVotes: votes }, more);
check("the circuit is there, and stands first", LIST[0] === "circuit" && LIST.length >= 2 && new Set(LIST).size === LIST.length);
check("most votes win", T.draw(room({ a: "mountain", b: "mountain", c: "circuit" }), "ABCD", 1).id === "mountain");
check("a bot, a stranger and a made-up track have no vote", T.draw(room({ z: "circuit", q: "circuit", b: "nowhere", a: "mountain" }), "ABCD", 1).id === "mountain");
{ const seen = {}; let same = true; for (let i = 0; i < 400; i++){ const code = "R" + i * 37, x = T.draw(room({ b: "mountain", a: "circuit" }), code, 1), y = T.draw(room({ a: "circuit", b: "mountain" }), code, 1); same = same && x.id === y.id; seen[T.draw(room({}), code, 1).id] = 1; } check("level votes: every page draws the same one", same); check("no votes: every track can come up", Object.keys(seen).length === LIST.length); }
const near = (a, b) => Math.abs(a - b) < 1e-9;
for (const id of LIST) for (const rounds of [1, 2, 3, 5, 10]) for (const words of [0, 12, 200, 5000]){
  let last = null; for (let m = 0; m < 5; m++){ const k = T.goOn(id, last, rounds, words, false); let ok = k.id === id && k.from >= 0 && k.to > k.from && k.to <= 1; const p = []; for (let r = 1; r <= rounds; r++) p.push(T.part(k, r, rounds));
    ok = ok && near(p[0].from, k.from) && near(p[rounds - 1].to, k.to) && p.every((q, i) => !i || near(q.from, p[i - 1].to)); if (rounds > 1) ok = ok && k.to === 1; if (last && rounds === 1) ok = ok && near(k.from, last.to < 0.99 ? last.to : 0); check(id + ", " + rounds + " rounds, " + words + " words, match " + (m + 1) + ": the stretches join and lead on", ok); last = k; }
  check(id + ": from the beginning is the beginning", T.goOn(id, { id, from: 0.25, to: 0.5 }, rounds, words, true).from === 0);
  check(id + ": another track before it starts it at its beginning", T.goOn(id, { id: "elsewhere", from: 0.25, to: 0.5 }, rounds, words, false).from === 0); }
for (const id of LIST){ const m = new RegExp('"trk\\.' + id + '"\\s*:\\s*\\{\\s*en:\\s*"([^"]+)",\\s*ko:\\s*"([^"]+)"').exec(app); check(id + " has a name in both languages", !!m && /[A-Za-z]/.test(m[1]) && /[가-힣]/.test(m[2]));
  const f = path.join(root, "assets/tracks/" + id + ".webp"); check(id + " has its picture, under 60 KB", fs.existsSync(f) && fs.statSync(f).size < 60000); check(id + " has its flat road's colours", id === "circuit" || css.includes('.racebar[data-track="' + id + '"]')); check(id + " has its file", fs.existsSync(path.join(root, "race-tracks/" + id + ".js"))); }
check("only the circuit comes with the page, a chosen track by itself", (r3.match(/from '\.\/race-tracks\/[^']+'/g) || []).length === 1 && /import CIRCUIT from '\.\/race-tracks\/circuit\.js/.test(r3) && /import\(`?'?\.\/race-tracks\//.test(r3));
check("the page has the choice alone and in a room", ["soloTrack", "lobbyTrack"].every(i => fv.includes('id="' + i + '"')) && /RaceTrack\.lobby\(room\)/.test(fv));
check("whoever starts writes the track with the start itself", /status: "starting", startAt: startAt, track: RaceTrack\.start\(/.test(fv));
(async () => {
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop(){} }) : k === "measureText" ? () => ({ width: 10 }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  global.document = { createElement: () => ({ getContext: () => ctx, width: 1, height: 1, style: {} }) }; global.window = global; require("./worlds-for-node.js")(global);
  const imp = f => import(url.pathToFileURL(path.join(root, f)).href), { makeRoad } = await imp("race-road.js"), THREE = await imp("vendor/three-0.160.0.module.min.js"), V = (R, s, l) => R.at(s, l, 0, new THREE.Vector3());
  for (const id of LIST){ const track = (await imp("race-tracks/" + id + ".js")).default; check(id + " knows its own name", track.id === id);
    if (track.line) for (const from of [0, 0.5, 0.9]) for (const lite of [true, false]){ let n = 0, err = ""; try { const l = await track.line({ grid: true, lite, half: 13, front: 0.4, cars: [], sign: "", from, to: 1 }); l.group.traverse(m => { if (m.geometry) n += (m.geometry.index || m.geometry.attributes.position).count / 3 * (m.isInstancedMesh ? m.count : 1); }); l.update(3, { calm: 0 }); l.update(3, { calm: 1 }); if (!l.light) err = "no light"; } catch(e){ err = e.message; } check(id + "'s place for the 3, 2, 1 can be built, from " + from + (lite ? ", light" : "") + (err && " (" + err + ")"), !err); check("  and is light enough for a phone (" + Math.round(n) + " triangles)", n < (lite ? 72000 : 150000)); }
    for (const [len, n, laneW] of [[60, 1, 2.6], [60, 10, 2.02], [210, 4, 2.6], [700, 10, 2.02]]) for (const from of [0, 0.4, 0.75]){
      const R = makeRoad({ len, lanes: n, laneW, track, from, to: from + 0.25, words: len / 1.25, lite: true, tex: () => new THREE.Texture() }), H = n * laneW / 2, name = id + " " + len + " m, " + n + " lanes, from " + from; let fold = 0, bad = 0, far = 0;
      for (let s = 0; s < len; s += 1){ const a = V(R, s, -H), b = V(R, s, H), c = V(R, s + 1, -H), d = V(R, s + 1, H); if (![a.x, a.y, a.z, b.x, b.y, b.z].every(Number.isFinite)) bad++; const l = Math.hypot(c.x - a.x, c.z - a.z), r = Math.hypot(d.x - b.x, d.z - b.z); if (Math.min(l, r) < 0.12) fold++; far = Math.max(far, Math.abs(d.y - b.y)); }
      check(name + ": every place on it is somewhere", !bad); check(name + ": no bend so tight that a side folds", !fold); check(name + ": no jump in height", far < 0.6);
      check(name + ": bridges, tunnels and partings keep off the start and the finish", R.marks.every(m => m.s - m.half > 4 && m.s + m.half < len - 2) && R.marks.every((m, i) => !i || m.s - m.half >= R.marks[i - 1].s + R.marks[i - 1].half - 0.01)); let err = ""; try { R.show(0, len, false); R.tick(5, { joy: 1, calm: 0 }); R.tick(6, { joy: 0, calm: 1 }); R.dispose(); } catch(e){ err = e.message; } check(name + ": it can be built, moved and put away" + (err && " (" + err + ")"), !err); } }
  // every car whole in the picture (v2.265.0): wherever my own car can be in it, 1 to 10 cars, phone to computer
  const FOOT = +(/const FOOT = (\d+)/.exec(r3) || [])[1], v = new THREE.Vector3(), o = new THREE.Object3D(); check("the race leaves room for the line with the faces, and a short road for its near kerb", FOOT >= 24 && /foot: framed && !\(shellNow && shellNow\.classList\.contains\('rw-on'\)\) \? FOOT \/ h : 0, low: framed \? 0\.6 : 1/.test(r3) && /span: 26, tail: 6\.4, nose: 3\.4/.test(r3) && /span: 48, tail: 8, nose: 5/.test(r3));
  for (const id of LIST){ const track = (await imp("race-tracks/" + id + ".js")).default;
    for (const [w, h] of [[330, 180], [690, 230], [876, 300], [1100, 320]]) for (const n of [2, 4, 10]) for (const [len, from, to] of [[60, 0, 1], [210, 0, 1], [210, 0.5, 1]]){
      const laneW = n <= 4 ? 2.5 : 2.5 - (n - 4) * 0.08, R = makeRoad({ len, lanes: n, laneW, track, from, to, words: len / 1.25, lite: true, tex: () => new THREE.Texture() }), cam = new THREE.PerspectiveCamera(32, w / h, 0.5, 500), thin = w < 700, framed = thin || len > 60, span = thin ? 26 : 48, tail = framed ? thin ? 6.4 : 8 : 3.5, nose = framed ? thin ? 3.4 : 5 : 3, spans = [];
      if (framed) for (let a = thin ? -13.6 : -16.5; a <= len + 5 - span; a += 3) spans.push([a, a + span]); else spans.push([-16.5, len + 3]);
      let side = 1e9, foot = 1e9; for (const [a, b] of spans){ R.view(cam, a, b, { foot: framed ? FOOT / h : 0, low: framed ? 0.6 : 1, land: (n > 6 ? 5 : 6) - (thin ? 2 : 0) }); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        for (let s = Math.max(a + tail, 0); s <= Math.min(b - nose, len); s += 3) for (let i = 0; i < n; i++){ R.stand(o, s, (i + 0.5) * laneW - n * laneW / 2, 0); for (const x of [-2.1, 1.9]) for (const y of [0, 2.3]) for (const z of [-0.95, 0.95]){ v.set(x, y, y ? z * 0.4 : z).applyQuaternion(o.quaternion).add(o.position).project(cam); const X = (v.x + 1) / 2 * w, Y = (1 - v.y) / 2 * h; side = Math.min(side, X, w - X, Y); foot = Math.min(foot, h - Y); } } }
      R.dispose(); check(id + ", " + n + " cars, " + w + "x" + h + ", " + len + " m from " + from + ": every car whole in the picture, above the line with the faces (" + side.toFixed(0) + ", " + foot.toFixed(0) + ")", side >= 1 && foot >= (framed ? FOOT : 1)); } }
  console.log(`check-v22560: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
