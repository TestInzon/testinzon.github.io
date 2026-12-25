// v2.376.0: every race track has an outline of its own (the owner, 25 Dec 2026, on the seven seen from
// above: "not all the maps should be circle or close to perfect circle. maybe the mountain one can as it
// spirals from bottom to top"; "let's make it realistic, nothing clipping over each other").
"use strict";
const fs = require("fs"), path = require("path"), url = require("url"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL ", n, x === undefined ? "" : " " + JSON.stringify(x)); } };
const LIST = JSON.parse(/var LIST = (\[[^\]]+\])/.exec(fs.readFileSync(path.join(root, "race-track.js"), "utf8"))[1]);
(async () => {
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop(){} }) : k === "measureText" ? () => ({ width: 10 }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  global.document = { createElement: () => ({ getContext: () => ctx, width: 1, height: 1, style: {} }), hidden: false }; global.window = global; require("./worlds-for-node.js")(global); global.innerWidth = 1200; global.requestIdleCallback = f => setImmediate(f); global.requestAnimationFrame = () => 0; global.cancelAnimationFrame = () => {};
  const imp = f => import(url.pathToFileURL(path.join(root, f)).href), THREE = await imp("vendor/three-0.160.0.module.min.js"), { shapeOf } = await imp("race-shapes.js"), { makeFilm } = await imp("race-fly.js"), { makeRoad } = await imp("race-road.js");
  await (await imp("race-world.js")).ready(); const defs = {}; for (const id of LIST) defs[id] = (await imp("race-tracks/" + id + ".js")).default;

  // 1. The outlines: no two alike, only the Mountain near a circle, and each one what it is meant to be
  const circle = Array.from({ length: 432 }, (_, i) => [Math.cos(i / 432 * 2 * Math.PI), Math.sin(i / 432 * 2 * Math.PI)]);
  const pts = id => { const S = shapeOf(id); return S ? Array.from({ length: S.ring }, (_, i) => [S.x[i], S.z[i]]) : circle; };
  // brought to one size and place; then how far apart two are at their best turn, 0 = the same (also turned round or mirrored)
  const norm = p => { let x = 0, y = 0; for (const q of p){ x += q[0]; y += q[1]; } x /= p.length; y /= p.length; const c = p.map(q => [q[0] - x, q[1] - y]), r = Math.sqrt(c.reduce((n, q) => n + q[0] * q[0] + q[1] * q[1], 0) / c.length); return c.map(q => [q[0] / r, q[1] / r]); };
  const far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4){ let d = 9; for (let j = 0; j < b.length; j += 4) d = Math.min(d, Math.hypot(a[i][0] - b[j][0], a[i][1] - b[j][1])); n += d; } return n / (a.length / 4); };
  const apart = (A, B) => { const a = norm(A), b = norm(B); let m = 9; for (const f of [1, -1]) for (let t = 0; t < 360; t += 6){ const c = Math.cos(t * Math.PI / 180), s = Math.sin(t * Math.PI / 180), r = b.map(q => [q[0] * c - q[1] * s * f, q[0] * s + q[1] * c * f]); m = Math.min(m, (far(a, r) + far(r, a)) / 2); } return m; };
  check("a turned and mirrored copy counts as the same", apart(pts("harvest"), pts("harvest").map(q => [-q[1] * 3 + 5, q[0] * 3])) < 0.06, apart(pts("harvest"), pts("harvest").map(q => [-q[1] * 3 + 5, q[0] * 3])));
  for (const [i, a] of LIST.entries()){ const c = apart(pts(a), circle); check(a + (a === "mountain" ? ": may stay round" : ": is no circle"), a === "mountain" ? c < 0.05 : c > 0.17, c.toFixed(3)); for (const b of LIST.slice(i + 1)){ const d = apart(pts(a), pts(b)); check(a + " and " + b + " have their own outlines", d > 0.1, d.toFixed(3)); } }
  const S = id => shapeOf(id), turn = id => (S(id).th[S(id).ring] - S(id).th[0]) / Math.PI / 2, straight = id => { const k = S(id).k; let n = 0, m = 0; for (let i = 0; i < k.length * 2; i++){ n = Math.abs(k[i % k.length]) < 0.004 ? n + 1 : 0; m = Math.max(m, n); } return m; };
  check("circuit: a long straight, a hairpin and bends to both sides", straight("circuit") > 90 && Math.max(...S("circuit").k) > 0.06 && Math.min(...S("circuit").k) < -0.05, straight("circuit"));
  check("harvest: straight along the fields, or square round a corner", Array.from(S("harvest").k).filter(k => Math.abs(k) < 0.004).length > 432 * 0.45); check("city: a figure of eight", !!S("city").cross && Math.abs(turn("city")) < 0.01);
  check("the rivers are crossed on bridges, over and back", ["outback", "harvest", "blossom", "beach"].every(id => S(id).bridges.length === 2), ["outback", "harvest", "blossom", "beach"].map(id => S(id).bridges)); check("nobody else crosses anything", LIST.every(id => id === "city" || !S(id) || !S(id).cross));
  check("each closes without a jump", LIST.every(id => !S(id) || Math.hypot(S(id).x[432] - S(id).x[0], S(id).z[432] - S(id).z[0]) < 0.01 && Array.from(S(id).k).every(k => Math.abs(k) < 0.13)));

  // 2. Nothing stands on a road: every corner of everything beside it, in the film's worlds and in the race itself
  const gl = { setPixelRatio(){}, setSize(){}, render(){}, setRenderTarget(){}, domElement: { height: 540, width: 960, parentNode: null } }, v = new THREE.Vector3();
  const St = { renderer: gl, pMat: { uniforms: { uScale: { value: 1 } } }, busy: () => false, cars: () => [], def: async id => defs[id], paper: () => new THREE.Texture(), ratio: () => 1, clock: () => 5, always: () => true, calm: () => false, take(){}, give(){}, drive(){} };
  function standing(road, group, end){ // how many corners stand on the lanes (a narrow edge runs beside them), higher than a kerb and lower than a car with its driver
    const H = road.width / 2, G = new Map(), key = (x, z) => Math.floor(x / 4) + "," + Math.floor(z / 4), out = {}; let bad = 0, low = 99;
    for (let s = 0; s <= end; s += 0.5){ road.point(s, 0, 0, v); const p = [v.x, v.y, v.z, s], a = road.point(s, 1, 0, new THREE.Vector3()); p.push(a.x - v.x, a.z - v.z); const k = key(v.x, v.z); if (!G.has(k)) G.set(k, []); G.get(k).push(p); }
    group.updateMatrixWorld(true); group.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.material.transparent || m.material.map && m.geometry.attributes.uv && !m.geometry.attributes.color) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++){ v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const gx = Math.floor(v.x / 4), gz = Math.floor(v.z / 4);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (const p of G.get((gx + dx) + "," + (gz + dz)) || []){ const x = v.x - p[0], z = v.z - p[2], l = x * p[4] + z * p[5], t = x * p[5] - z * p[4]; if (Math.abs(t) > 0.26 || Math.abs(l) > H - 0.55) continue; const y = v.y - p[1]; if (y > 0.45 && y < 3.4 && !road.marks.some(m => m.kind === "split" && Math.abs(m.s - p[3]) < m.half + 1 || m.kind === "hump" && Math.abs(m.s - p[3]) < m.half + 1 && y < 1.8)){ bad++; const n = Math.round(p[3] / 4) * 4; out[n] = (out[n] || 0) + 1; } } } });
    return [bad, out]; }
  const F = makeFilm(St);
  for (const id of LIST){ const W = await F.ready(id, () => true, false); check(id + ": its world stands", !!W); if (!W) continue; const R = W.road, g = new THREE.Group(); g.add(R.group, W.round); const [n, at] = standing(R, g, W.ring - 1); check(id + ": nothing stands on the road, seen from the air", !n, at); W.scene.add(R.group, W.round);
    // the road keeps clear of itself, or goes over with room for a car and its driver
    const p = [], w = R.width; for (let s = 0; s < W.ring; s += 2){ R.point(s, 0, 0, v); p.push([v.x, v.y, v.z]); } let near = 99, over = 99; for (let i = 0; i < p.length; i++) for (let j = i + 20; j < p.length; j++){ if (p.length - j + i < 20) continue; const d = Math.hypot(p[i][0] - p[j][0], p[i][2] - p[j][2]), h = Math.abs(p[i][1] - p[j][1]); if (d < w + 1.5) over = Math.min(over, h); else near = Math.min(near, d - w); }
    check(id + ": where it meets itself one road is well over the other", over > 4.6, over.toFixed(1)); if (id !== "mountain") check(id + ": elsewhere there is ground between", near > 1.5, near.toFixed(1));
    let steep = 0; for (let s = 1; s < W.ring; s++){ const a = R.point(s, 0, 0, new THREE.Vector3()), b = R.point(s - 1, 0, 0, new THREE.Vector3()); steep = Math.max(steep, Math.abs(a.y - b.y)); } check(id + ": no climb too steep to drive", steep < 0.36, steep.toFixed(2)); }
  for (const id of LIST) for (const [len, from, to] of [[60, 0, 1 / 3], [60, 1 / 3, 2 / 3], [180, 0.5, 1], [420, 0, 1]]) for (const n of [2, 10]){ const R = makeRoad({ len, lanes: n, laneW: n > 4 ? 2.02 : 2.5, track: defs[id], from, to, words: 0, tex: () => new THREE.Texture() }); for (let a = 0; a < len; a += 24){ R.show(a, a + 40); if (a % 48 === 0){ const [bad, at] = standing(R, R.group, len); check(id + " race " + [len, from.toFixed(1), n, a] + ": nothing stands on the road", !bad, at); } } R.dispose(); }
  console.log(`check-v23760-tracks: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
