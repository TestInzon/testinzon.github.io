// v2.179.0: the 3, 2, 1 is played by the real cars in 3D. The owner, 25 Dec 2026: "during that 3, 2, 1
// countdown, it wasn't the 3D models being there and the 3D camera direction being shown. It was like the 2D
// avatar being shown". Why nobody caught it: the checks of the count asked whether it was on time and readable,
// and the checks of the 3D race began at GO; none asked whether the two show the same cars. This one runs the
// camera sums for 1 to 10 cars on eight screens, and holds the count to the race's own racers.   node tests/check-v21790.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const r3 = read("race3d.js"), cine = read("fv-cine.js"), css = read("fv-cine.css"), rb = read("race-bar.js"), fv = read("fast-victorious.html"), pl = read("podium3d-places.js");
const body = (s, name) => { const i = s.indexOf("function " + name + "("); return i < 0 ? "" : s.slice(i, s.indexOf("\n}", i) + 2); };

// ── where the camera ends: own car and name in the strip under the number ──
(async () => {
  const THREE = await import("file://" + path.join(root, "vendor/three-0.160.0.module.min.js"));
  const gcam = new THREE.PerspectiveCamera(44, 1, 0.3, 400), LANE_W = +/LANE_W = ([\d.]+)/.exec(r3)[1];
  const c = { THREE, gcam, LANE_W, line: { cars: { position: { x: 0 } } }, clamp: THREE.MathUtils.clamp, Math }; vm.createContext(c);
  vm.runInContext(/const ease = k =>[^\n]+/.exec(r3)[0].replace("const ", "var ") + "\n" + /const slotOf = [^\n]+/.exec(r3)[0].replace("const ", "var ") + "\n" + body(r3, "pose"), c);
  const tan = Math.tan;
  for (const [W, H] of [[320, 568], [360, 640], [390, 844], [430, 932], [844, 390], [768, 1024], [1280, 800], [1920, 1080]]) for (const n of [1, 2, 3, 5, 10]){
    const rows = Array.from({ length: n }, (_, i) => ({ id: i })); let ok = true, seen = 99, high = 0, low = 0;
    for (let me = 0; me < n; me++){
      rows.forEach((r, i) => { r.me = i === me; }); c.line.cars.position.x = n * LANE_W / 2;
      c.pose(W, H, rows, 1, gcam); gcam.updateProjectionMatrix(); gcam.updateMatrixWorld();
      const at = (i, y, z) => { const v = new THREE.Vector3(c.line.cars.position.x - (0.6 + i * LANE_W + LANE_W / 2 - 0.6), y, z).project(gcam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
      const head = at(me, 2.35, 0), foot = at(me, -0.1, 2.2), foots = Math.max(34, H * 0.075), top = H - Math.max(150, H * 0.31);
      if (head.x < 18 || head.x > W - 18 || foot.y > H - foots + 2 || head.y < top - H * 0.03) ok = false;
      high = Math.max(high, top - head.y); low = Math.max(low, foot.y - (H - foots));
      seen = Math.min(seen, rows.filter((r, i) => { const h = at(i, 1.4, 0); return h.x > 0 && h.x < W; }).length);
    }
    check(W + "x" + H + ", " + n + " cars: your own car, face to name, stands between the number and the bar (" + high.toFixed(0) + ", " + low.toFixed(0) + ")", ok);
    check(W + "x" + H + ", " + n + " cars: at least " + Math.min(n, W < H ? 2 : 6) + " of them are in the picture, got " + seen, seen >= Math.min(n, W < H ? 2 : 6));
  }

  // ── the same racers, the same moment ──
  check("the count, the race and what is got ready use one row of a racer", /racers\.push\(rrgRaceRow\(room, p\)\)/.test(fv) && /map\(function\(p\)\{ return rrgRaceRow\(room, p\); \}\)/.test(rb));
  check("alone, your own car is on the line too", /else racers = \[sdSoloRacer\(\)\]/.test(fv) && /warm\(rrgNextRows\(crowd \? [^\n]+ : \[rrgSoloRacer\(\)\]\), free/.test(rb) && /function sdSoloRacer\(\)\{ return rrgSoloRacer\(\); \}/.test(fv));
  check("3D is there only when it was ready before and quick to draw; else the flat grid", /warming \|\| !line \|\| !gridOk \|\| !ready\(rows\)\) return false/.test(r3) && /gridOk = times\[1\] <= SLOW_MS \|\| ALWAYS/.test(r3) && /if \(!deep\) rs\.forEach/.test(cine));
  check("the count's length and the start are not touched by it", !/setTimeout|mpServerNow|startAt/.test(body(r3, "startGrid") + body(r3, "beat") + body(r3, "launchGrid")) && /const MP_COUNTDOWN_READY_MS = 2100;/.test(fv));
  check("the picture is gone, and the race has its canvas back, within 0.4 s of GO", /Race3D\.lineEnd\(\); \} catch\(e\)\{\} \} \}, 380\)/.test(cine) && /duration: 360/.test(cine));
  check("any cut gives the canvas back", /function cut\(\)\{\s+if \(deep\)\{ deep = false; try \{ Race3D\.lineEnd\(\)/.test(cine));
  check("the race never draws while the count has the cars", /if \(!running && !grid\)/.test(r3) && /if \(grid\) return;   \/\/ the cars are on the start line/.test(r3) && /if \(!renderer \|\| grid\) return;/.test(body(r3, "resize")));
  check("the lights hang where the column leaves them room", /lights: function\(\)\{ return q\("\.cn-lights"\)\.getBoundingClientRect\(\); \}/.test(cine) && /\[data-deep\] \.cn-lights\{ visibility:hidden; \}/.test(css) && /hangLamps\(W, H, o\.lights\(\)/.test(r3));
  check("reduced motion: a still picture", /t0: CALM \? now - 1e5 : now/.test(r3) && /if \(!CALM \|\| !G0\.once\) requestAnimationFrame\(draw\)/.test(r3));
  check("the place is the winner podium's own, without arch or podium", /grid: true/.test(r3) && /PLACES\.finish\(o\)/.test(r3) && /if \(!o\.grid\) \{/.test(pl));
  check("ready late: the 3D cars take over only while Get ready still stands", /q\("\.cn-num"\)\.firstChild\) return;/.test(cine) && /left > 2400 && deepen\(opened\.o, left\)/.test(cine) && /await warmLine\(rows, free\); \} catch \(e\) \{ gridOk = false; \}\n  \} catch/.test(r3));
  check("faces come from public moments only", ["ready", "countdown", "go"].every(m => r3.includes("c.feel('" + m + "')")));
  console.log("check-v21790: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
