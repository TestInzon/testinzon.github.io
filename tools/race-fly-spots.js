// Where on each track's outline the cameras of the cars (race-fly.js, CARS) see your own car all the
// way through a shot: tries every 5 metres, keeps up to eight places far from each other, and writes
// them into race-fly.js (const SPOTS). Run it again when a road, a bridge, a tunnel or a shot changes.
//   node tools/race-fly-spots.js
"use strict";
const fs = require("fs"), path = require("path"), url = require("url"), root = path.join(__dirname, ".."), FILE = path.join(root, "race-fly.js");
const LIST = JSON.parse(/var LIST = (\[[^\]]+\])/.exec(fs.readFileSync(path.join(root, "race-track.js"), "utf8"))[1]);
// one process for each track, side by side
if (!process.argv[2]){ const run = require("util").promisify(require("child_process").execFile), n = Math.max(2, require("os").cpus().length); (async () => { const out = {}, todo = LIST.slice(); await Promise.all(Array.from({ length: n }, async () => { for (let id; (id = todo.shift());){ const r = await run(process.execPath, [__filename, id], { maxBuffer: 1e8 }); out[id] = JSON.parse(r.stdout.trim().split("\n").pop()); console.log(id, JSON.stringify(out[id])); } }));
  const s = fs.readFileSync(FILE, "utf8"); fs.writeFileSync(FILE, s.replace(/^const SPOTS = .*$/m, "const SPOTS = " + JSON.stringify(Object.fromEntries(LIST.map(id => [id, out[id]]))).replace(/"/g, "") + ";")); })(); }
else (async () => {
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop(){} }) : k === "measureText" ? () => ({ width: 10 }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  global.document = { createElement: () => ({ getContext: () => ctx, width: 1, height: 1, style: {} }), hidden: false }; global.window = global; require('../tests/worlds-for-node.js')(global); global.innerWidth = 1200; global.requestIdleCallback = f => setImmediate(f); global.requestAnimationFrame = () => 0; global.cancelAnimationFrame = () => {};
  const imp = f => import(url.pathToFileURL(path.join(root, f)).href), THREE = await imp("vendor/three-0.160.0.module.min.js"), { makeFilm, CAST, castAt } = await imp("race-fly.js");
  const gl = { setPixelRatio(){}, setSize(){}, render(){}, setRenderTarget(){}, domElement: { height: 540, width: 960, parentNode: null } }, cars = Array.from({ length: 10 }, (_, i) => ({ me: i === 0, root: new THREE.Group(), lieDown(){}, feel(){}, x: 0 }));
  let film = null; const S = { renderer: gl, pMat: { uniforms: { uScale: { value: 1 } } }, busy: () => false, cars: () => cars, def: async id => (await imp("race-tracks/" + id + ".js")).default, paper: () => new THREE.Texture(), ratio: () => 1, clock: () => 5, always: () => true, calm: () => false, take(f){ film = f; }, give(){ film = null; }, drive(){ for (const c of cars) if (c.root.visible){ c.x = film.car(c, 0).x; film.stand(c); } } };
  const F = makeFilm(S), box = { appendChild(){} }, q = new THREE.Vector3(), v = new THREE.Vector3(), ray = new THREE.Raycaster(), out = {};
  for (const id of [process.argv[2]]){
    const W = await F.ready(id), solid = []; W.scene.updateMatrixWorld(true); W.road.group.traverse(x => { if (x.isMesh && !x.isInstancedMesh && !x.material.transparent && x.geometry.attributes.position.count > 20) solid.push(x); });
    out[id] = {};
    for (const c of CAST){ const good = [];
      for (let s = 15; s < W.ring - 12.5 * c.T - 12; s += 5){ const shot = castAt(c, s, id); let ok = shot.at > 2;
        for (const k of [0.02, 0.08, 0.15, 0.22, 0.29, 0.35, 0.42, 0.51, 0.6, 0.68, 0.76, 0.85, 0.92, 0.985]) if (ok){ F.still({ W, shot, t: shot.T * k, box, w: 960, h: 540 }); F.cam.updateMatrixWorld(); const p = F.cam.position;
          for (let i = 0; i < 3 && ok; i++){ q.copy(cars[i].root.position); q.y += 1.6; v.copy(q).sub(p); const d = v.length(); ray.set(p, v.normalize()); ray.near = 0; ray.far = d - 1.2; if (W.land) for (let k = 0; k < 12; k++){ const u = k / 12 * Math.max(0, d - 2.5), y = p.y + v.y * u; if (y < W.land.height(p.x + v.x * u, p.z + v.z * u) + (k ? 0.1 : 0.45)) ok = false; } if (d < 2 || ray.intersectObjects(solid, false).some(x => x.object.visible)) ok = false; }
          for (const x of cars) if (x.root.visible){ q.copy(x.root.position); q.y += 0.9; if (q.distanceTo(p) < 1.9) ok = false; }
          // and nothing stands right before the lens, where it would fill the picture
          for (const [x, y] of [[-0.6, 0], [0.6, 0], [0, -0.5], [-0.6, -0.4], [0.6, -0.4], [0, 0.4]]) if (ok){ ray.setFromCamera({ x, y }, F.cam); ray.near = 0; ray.far = y < 0 ? 1.1 : 3.5; if (ray.intersectObjects(solid, false).some(h => h.object.visible)) ok = false; } }
        if (ok) good.push(s); }
      const l = good.length ? [good[Math.floor(good.length / 3)]] : []; while (l.length < Math.min(8, good.length)){ let b = null, bd = 5; for (const g of good){ const d = Math.min(...l.map(x => Math.abs(x - g))); if (d > bd){ bd = d; b = g; } } if (b === null) break; l.push(b); }
      out[id][c.name] = l; }
    console.log(JSON.stringify(out[id])); }
  process.exit(0);
})();
