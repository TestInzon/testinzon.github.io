// check-v22900 · the choice of the race track moves (race-track.js, race-fly.js), and a match
// begins with a flight over its track (fv-cine.js). Runs the choice, builds every track's
// world and points the camera through every shot of it. Fails if: a map has fewer than six
// views, two of a loop's six shots are the same kind twice running or the next loop repeats
// them, the ring of a road doesn't close, a camera goes under the ground, comes too close to
// a car or looks at nothing, a track lacks a still picture, the flight isn't part of the
// count for everybody, or its sound can start before anyone has touched a track.
//   node tests/check-v22900.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), url = require("url"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const fv = read("fast-victorious.html"), rt = read("race-track.js"), css = read("race-track.css"), cine = read("fv-cine.js"), r3 = read("race3d.js"), app = read("app-common.js"), fly = read("race-fly.js");
const LIST = JSON.parse(/var LIST = (\[[^\]]+\])/.exec(rt)[1]);

// 1. The pictures: the whole map to pick from, and three for where nothing moves, wide and tall
for (const id of LIST) for (const [k, max] of [["", 60], ["-map", id === "city" ? 130 : 110], ["-1", 90], ["-2", 90], ["-map-tall", 130], ["-1-tall", 110], ["-2-tall", 110]]){ const f = path.join(root, "assets/tracks/" + id + k + ".webp"), kb = fs.existsSync(f) ? fs.statSync(f).size / 1024 : 0; check(id + k + ".webp is there, under " + max + " KB", kb > 4 && kb < max, Math.round(kb)); }

// 2. Its place: above the players in a room, above the rounds alone; both the same block
check("in a room: on top, before the players", fv.indexOf('id="lobbyTrack"') > 0 && fv.indexOf('id="lobbyTrack"') < fv.indexOf('class="lv3-players"'));
check("on a phone too", /grid-template-areas:"title" "place" "players"/.test(css) && /#lobbyTrack\{ grid-area:place/.test(css));
check("alone: before the rounds", fv.indexOf('id="soloTrack"') > 0 && fv.indexOf('id="soloTrack"') < fv.indexOf('id="soloRoundsRange"'));
check("alone on a computer: beside the verses, not below the first screen", /@media \(min-width:1000px\)\{[^@]*grid-template-areas:"verses track" "more track"/.test(css) && /<div class="su-cols"><div class="su-verses">/.test(fv));
check("one block for both", (rt.match(/class="tk-win"/g) || []).length === 1);
for (const k of ["surprise", "none", "level", "leads", "goesOn", "ask", "voted", "askSolo", "votes", "here", "skip"]){ const m = new RegExp('"trk\\.' + k + '"\\s*:\\s*\\{\\s*en:\\s*"([^"]+)",\\s*ko:\\s*"([^"]+)"').exec(app); check("trk." + k + " in both languages", !!m && /[A-Za-z]/.test(m[1]) && /[가-힣]/.test(m[2])); }

// 3. Sound only after a touch, and gone when the window is
check("no sound before the first tap on a track", /if \(!air && !tapped\) return;/.test(rt) && /function looking\(\)\{ return tapped && !air/.test(rt));
check("the place is heard where it is picked and in the flight", /look: \.\d+, fly: \.\d+/.test(read("race-places.js")) && /part: "look"/.test(fv) && /FVCine\.scene\(\) === "fly"\) return \{ map: map, part: "fly" \}/.test(fv));
for (const n of ["fly-pass-1", "fly-pass-2", "fly-pass-3", "fly-ride-1", "fly-ride-2", "fly-sweep"]) check(n + " is there, small", (() => { try { const s = fs.statSync(path.join(root, "assets/sfx/" + n + ".mp3")).size; return s > 8000 && s < 90000; } catch(e){ return false; } })());

// 4. The flight belongs to the count: the same for every device, once a match
const FLY = +/var FLY = (\d+)/.exec(rt)[1];
check("a few seconds", FLY >= 3500 && FLY <= 7000, FLY);
check("it is part of the first count, never of a later one", /return laterRound \? MP_COUNTDOWN_NUM_MS : MP_COUNTDOWN_MS \+ RaceTrack\.FLY;/.test(fv));
check("the starter's own timers wait for it too", !/MP_COUNTDOWN_MS - MP_START_LEAD_MS/.test(fv) && (fv.match(/mpCountdownMs\((true)?\) - MP_START_LEAD_MS/g) || []).length >= 3);
check("a skip moves the room's one start, only earlier, and only the host's and co-hosts'", /child\("startAt"\)\.transaction/.test(fv) && /cur - to > 300 \? to : undefined/.test(fv) && /!mpCanManage\(\) \|\| mpState\.skipBusy/.test(fv));
check("after a skip Get ready, 3, 2, 1 still come whole", /const MP_SKIP_MS = MP_COUNTDOWN_MS \+ \d+;/.test(fv));
check("alone once a match, not for a verse tried again", /match\.round < 2 && !match\.flown && skip !== true/.test(fv));
check("the canvas goes back to the race before the start line needs it", /if \(scene === "fly"\) RaceTrack\.land\(\);/.test(cine) && /if \(flown\) flown\.stop\(\); const rows = o\.rows;/.test(r3) && /if \(film && rows\) flown\.stop\(\);/.test(r3));
check("less motion: no film, still pictures that stand still", /\|\| calm\(\)\) return false;/.test(rt) && /prefers-reduced-motion: reduce\)\{ \.tk-pics img\{ animation:none; \}/.test(css));

// A file left half merged shows its marks on the page: none, in any file of the site
const marks = []; for (const d of [".", "race-tracks", "tests", "tools"]) for (const f of fs.readdirSync(path.join(root, d))) if (/\.(html|js|mjs|css|md|json|py|sh)$/.test(f) && /^(<{7}|>{7}|\|{7}) /m.test(read(d + "/" + f))) marks.push(f);
check("no file is left half merged", !marks.length, marks);

// 5. Every world, every shot
(async () => {
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop(){} }) : k === "measureText" ? () => ({ width: 10 }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  global.document = { createElement: () => ({ getContext: () => ctx, width: 1, height: 1, style: {} }), hidden: false }; global.window = global; require("./worlds-for-node.js")(global); global.innerWidth = 1200; global.requestIdleCallback = f => setImmediate(f); global.requestAnimationFrame = () => 0; global.cancelAnimationFrame = () => {};
  const imp = f => import(url.pathToFileURL(path.join(root, f)).href), THREE = await imp("vendor/three-0.160.0.module.min.js"), { makeFilm } = await imp("race-fly.js");
  const gl = { setPixelRatio(){}, setSize(){}, render(){}, setRenderTarget(){}, clear(){}, shadowMap: {}, getDrawingBufferSize: v => v.set(960, 540), domElement: { height: 540, width: 960, parentNode: null } };
  const cars = Array.from({ length: 10 }, (_, i) => ({ me: i === 3, root: new THREE.Group(), lieDown(){}, feel(){}, x: 0 }));
  let film = null; const S = { renderer: gl, pMat: { uniforms: { uScale: { value: 1 } } }, busy: () => false, cars: () => cars.slice(), def: async id => (await imp("race-tracks/" + id + ".js")).default, paper: () => new THREE.Texture(), ratio: () => 1, clock: () => 5, always: () => true, calm: () => false, take(f){ film = f; }, give(){ film = null; },
    drive(){ for (const c of cars) if (c.root.visible){ const g = film.car(c, 0); c.x = g.x; film.stand(c); } } };
  const F = makeFilm(S), box = { appendChild(){} }, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (const id of LIST){
    const W = await F.ready(id); check(id + ": its world stands", !!W); if (!W) continue;
    if (id !== "mountain"){ const a = W.road.at(0, 0, 0, new THREE.Vector3(), true), b = W.road.at(W.ring, 0, 0, new THREE.Vector3(), true); check(id + ": the road closes", a.distanceTo(b) < 0.8, a.distanceTo(b)); }
    check(id + ": six views of the place, no two alike", W.views.length === 6 && new Set(W.views.map(x => JSON.stringify(x))).size === 6 && W.views[0].name === "map");
    const roll = F.roll(W, 0), l = Array.from({ length: 24 }, (_, i) => roll(i)); check(id + ": the place and the cars take turns", l.every((x, i) => !x.car === (i % 2 === 0)));
    check(id + ": the second time round shows other views", l.slice(0, 6).filter(x => !x.car).every(x => !l.slice(6, 12).includes(x))); check(id + ": a loop is 20 to 32 seconds", l.slice(0, 6).reduce((a, x) => a + x.T, 0) > 20 && l.slice(0, 6).reduce((a, x) => a + x.T, 0) < 32);
    const trip = F.trip(W, FLY), t = [0, 1, 2, 3].map(trip); check(id + ": the flight is three shots, as long as the count gives it", !t[3] && Math.abs(t[0].T + t[1].T + t[2].T - FLY / 1000) < 0.02, t.map(x => x && x.T));
    for (const [n, shot] of [...W.views, ...[0, 1, 2, 3].flatMap(n => F.cast(W, n)), ...t.slice(0, 3)].entries()) for (const [w, h] of [[960, 540], [390, 760]]){ let near = 1e9, under = 1e9, seen = 0;
      for (let k = 0; k <= 1.001; k += 0.1){ F.still({ W, shot, t: shot.T * Math.min(1, k), box, w, h }); F.cam.updateMatrixWorld(); if (shot.alt) { seen++; continue; } const p = F.cam.position;
        if (![p.x, p.y, p.z].every(Number.isFinite)) under = -99;
        if (!shot.air) for (let s = 0; s < W.ring; s += 2) for (const lat of [-4, 0, 4]){ W.road.at(s, lat, 0, v, true); if (Math.hypot(v.x - p.x, v.z - p.z) < 1.6) under = Math.min(under, v.y - p.y > 2.4 ? 9 : p.y - v.y); }   // or well below, where one road goes over the other
        for (const c of cars) if (c.root.visible){ q.copy(c.root.position); q.y += 0.9; near = Math.min(near, q.distanceTo(p)); v.copy(q).project(F.cam); if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) seen++; } }
      const N = id + " " + shot.name + " (" + n + ", " + w + "x" + h + ")"; check(N + ": the camera stays above the road", under > 0.4, under); check(N + ": it never goes through a car", near > 1.5, near.toFixed(2)); if (shot.car || shot.at !== undefined) check(N + ": cars are in the picture", seen > 3, seen); }
    // nothing of the place stands between the camera and your own car, in ten loops of the cars' shots: no kerb of a climb, no post, no road overhead
    const ray = new THREE.Raycaster(), solid = []; W.scene.updateMatrixWorld(true); W.road.group.traverse(x => { if (x.isMesh && !x.isInstancedMesh && !x.material.transparent && x.geometry.attributes.position.count > 20) solid.push(x); });
    const why = {}; let bad = 0, all = 0; for (let n = 0; n < 10; n++) for (const shot of F.cast(W, n)){ let hid = 0; const K = [0.08, 0.35, 0.6, 0.85]; for (const k of K){ F.still({ W, shot, t: shot.T * k, box, w: 960, h: 540 }); F.cam.updateMatrixWorld(); q.copy(cars[3].root.position); q.y += 1.6; v.copy(q).sub(F.cam.position); const d = v.length(); ray.set(F.cam.position, v.normalize()); ray.far = d - 1.2; ray.near = 0; const hit = ray.intersectObjects(solid, false).some(x => x.object.visible); if (hit) hid++; }
      all++; if (hid > 1 || shot.still && hid){ bad++; why[shot.name + n + "@" + Math.round(shot.at)] = hid; } }
    check(id + ": your own car is in sight in every shot of the cars", !bad, [bad + " of " + all, why]);
  }
  console.log(`check-v22900: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
