// v2.417.0: Impostor's places are being rebuilt in Blender, each one spot of a whole world (the owner, 26 Dec 2026: "like this is
// a whole world somehow. And I'm just entering into that one spot"; "nothing clipping"). For every place made with impostor-3d/world.js:
// land and mountains all the way round, light enough for a phone, no black corners, nobody walks through a wall or over the ground,
// and only animals that may be used.
"use strict";
const fs = require("fs"), path = require("path"), url = require("url"), zlib = require("zlib"), crypto = require("crypto"), root = path.join(__dirname, ".."), dir = path.join(root, "places3d");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL ", n, x === undefined ? "" : " " + JSON.stringify(x)); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), files = fs.readdirSync(dir);
// 1. The files. A browser keeps them for good, so whoever changes one raises VER in world.js and writes the new number and mark here.
const MARK = ["4", "0f9da5ee2915"];
const mark = crypto.createHash("sha1"); for (const f of files.filter(f => /\.w3d$/.test(f)).sort()) mark.update(fs.readFileSync(path.join(dir, f)));
const now = [/VER = '\?v=(\d+)'/.exec(read("impostor-3d/world.js"))[1], mark.digest("hex").slice(0, 12)]; check("a changed file in places3d/ raises VER in world.js (then write both here)", now.join() === MARK.join(), now);
for (const f of files.filter(f => /\.w3d$/.test(f))) { const raw = fs.readFileSync(path.join(dir, f)), z = fs.readFileSync(path.join(dir, f + ".gz")); check(f + ": the squeezed one is the same", zlib.gunzipSync(z).equals(raw)); check(f + ": light enough to fetch", z.length < 1.2e6, z.length); }
(async () => {
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : /Gradient$/.test(k) ? () => ({ addColorStop(){} }) : k === "measureText" ? () => ({ width: 10 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  global.document = { createElement: () => ({ getContext: () => ctx, width: 1, height: 1, style: {} }), createElementNS: () => ({ addEventListener(){}, style: {} }) }; global.window = global;
  const real = global.fetch; global.fetch = u => String(u).startsWith("file:") ? Promise.resolve(new Response(fs.readFileSync(url.fileURLToPath(String(u).split("?")[0])))) : real(u);
  const imp = f => import(url.pathToFileURL(path.join(root, f)).href), { world } = await imp("impostor-3d/world.js"), { THREE } = await imp("impostor-3d/stage.js");
  const places = eval(/const PLACES = ([^;]+);/.exec(read("impostor-3d/game.js"))[1]).filter(p => fs.existsSync(path.join(root, "impostor-3d/place-" + p + ".js")) && /world\.js/.test(read("impostor-3d/place-" + p + ".js")));
  check("at least one place is made this way", places.length > 0);
  const BARRED = /\b(chicks?|eagles?|lions?|sheep|lambs?|tigers?)\b/i, F = await world("folk"); check("the passers-by are animals that may be used", !Object.keys(F.parts).some(n => BARRED.test(n)), Object.keys(F.parts));
  for (const id of places) {
    const src = read("impostor-3d/place-" + id + ".js"), mod = (await imp("impostor-3d/place-" + id + ".js")).default; await mod.load(); const W = await world(id), pts = {};
    check(id + ": no animal in it that may not be used", !BARRED.test(src));
    // 2. how much there is to draw, all round: a view holds about a third to a half of it
    const tris = l => Object.values(W.parts).reduce((a, p) => a + (l ? p.idx.length / 3 - p.core[0] : p.core[1]), 0); check(id + ": light enough to draw", tris(1) < 140000 && tris(0) < 215000, [tris(1), tris(0)]);
    // 3. a whole world: ground, land and mountains in all of 24 directions, and nothing with a hole to the sky
    const reach = new Float32Array(24), top = new Float32Array(24).fill(-99); let black = 0, all = 0;
    for (const n in W.parts) { const p = W.parts[n], k = p.pos.length / 4, q = pts[n] = new Float32Array(k * 3); for (let i = 0; i < k; i++) { for (let j = 0; j < 3; j++) q[i * 3 + j] = p.pos[i * 4 + j] / p.scale + p.mid[j]; const x = q[i * 3], y = q[i * 3 + 1], z = q[i * 3 + 2], a = Math.floor((Math.atan2(z, x) / Math.PI / 2 + 1) * 24) % 24, r = Math.hypot(x, z); reach[a] = Math.max(reach[a], r); if (r > 60) top[a] = Math.max(top[a], y); } for (let i = 0; i < p.idx.length; i += 3) { const d = [0, 1, 2].map(j => { const o = p.idx[i + j] * 4; return p.day[o] + p.day[o + 1] + p.day[o + 2]; }); all++; if (Math.min(...d) < 24 && Math.max(...d) > 120) black++; } }
    if (W.roads) { check(id + ": land as far as one can see, all the way round", reach.every(r => r > 150), [...reach].map(Math.round)); check(id + ": mountains all the way round", top.every(y => y > 12), [...top].map(Math.round)); }
    check(id + ": no black corners by day", black < all * 0.003, [black, all]);
    // 4. whoever walks: on the ground, and never through a house, a stall, a tree or a lamp
    if (id === "bridge") { // nobody comes near the edge: five wires, the highest above every head, all along the water
      const tall = new Set(); for (const n in pts) if (/^near/.test(n)) { const q = pts[n]; for (let i = 0; i < q.length; i += 3) if (q[i + 2] > 8.3 && q[i + 2] < 9.1 && q[i + 1] > 3.3 && Math.abs(q[i]) < 13) tall.add(Math.floor((q[i] + 13) / 3.3)); }
      check("the bridge: a high fence towards the water, without a gap", [0, 1, 2, 3, 4, 5, 6, 7].filter(k => !tall.has(k)).length === 0, [...tall].join());
    }
    if (W.roads && /const WALK/.test(src)) {
      const { way } = await imp("impostor-3d/folk.js"), WALK = eval(src.slice(src.indexOf('const WALK'), src.indexOf(';\n', src.indexOf('const WALK'))).replace(/^const WALK = /, (/^const [A-Z]+ = .*beside.*$/m.exec(src) || [''])[0] + '\n')), T = [], G = [];
      for (const n in W.parts) if (/^(near|ground)/.test(n)) { const p = W.parts[n], q = pts[n], flat = /^ground/.test(n); for (let i = 0; i < p.core[1] * 3; i += 3) { const t = [0, 1, 2].map(k => new THREE.Vector3().fromArray(q, p.idx[i + k] * 3)); (flat ? G : T).push([new THREE.Box3().setFromPoints(t), new THREE.Triangle(...t)]); } }
      const c = new THREE.Vector3(), v = new THREE.Vector3(), ray = new THREE.Ray(), hit = new THREE.Vector3(), bump = [], off = [];
      WALK.forEach(([kind, o, a, inside, b, side], i) => { const w = way(W.roads, a, inside, b, side, 0), len = w.getLength(), k = o.kid ? 0.68 : 1.02; for (let d = 0.5; d < len; d += 0.5) { w.getPointAt(d / len, c); if (Math.hypot(c.x, c.z) > 34) continue;
        for (const h of [0.45, 0.95, 1.4]) { v.set(c.x, c.y + h * k, c.z); const r = 0.26 * k; for (const [B, t] of T) if (B.distanceToPoint(v) < r) { t.closestPointToPoint(v, hit); if (hit.distanceTo(v) < r) { bump.push([kind + i, +c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1), h]); break; } } }
        const high = c.y > 1; /* up on a gallery its boards are the ground */ ray.origin.set(c.x, c.y + (high ? 0.3 : 2), c.z); ray.direction.set(0, -1, 0); let y = -99; for (const [B, t] of high ? T : G) if (c.x >= B.min.x && c.x <= B.max.x && c.z >= B.min.z && c.z <= B.max.z && ray.intersectTriangle(t.a, t.b, t.c, false, hit)) y = Math.max(y, hit.y); if (y > -99 && Math.abs(y - c.y) > 0.14) off.push([kind + i, +c.x.toFixed(1), +c.z.toFixed(1), +(c.y - y).toFixed(2)]); } });
      const LAP = +/const LAP = (\d+)/.exec(src)[1], at = WALK.map(([k, o, a, inside, b, side, laps, from]) => { const w = way(W.roads, a, inside, b, side, 0), P = Array.from({ length: 721 }, (_, i) => w.getPointAt(i / 720)); return t => P[Math.round((t / LAP * laps + from) % 1 * 720)]; }), meet = []; let empty = 0;
      for (let t = 0; t < LAP; t += 0.25) { const P = at.map(f => f(t)); if (!P.some(p => Math.hypot(p.x, p.z) < 16)) empty++; for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) if (P[i].distanceTo(P[j]) < (WALK[i][1].kid ? 0.26 : 0.38) + (WALK[j][1].kid ? 0.26 : 0.38)) meet.push([WALK[i][0] + i, WALK[j][0] + j, t]); }
      check(id + ": nobody ever walks into anybody", !meet.length, [meet.length, meet.slice(0, 6)]); check(id + ": somebody is always about", empty < LAP * 4 * (/\.sit\(\)|traffic\(/.test(src) ? 0.08 : 0.02), empty); // where somebody sits there all the time, or cars go by, nobody has to walk by for a few seconds
      check(id + ": nobody walks through anything", !bump.length, [bump.length, bump.filter((x, i) => i % Math.ceil(bump.length / 14) === 0)]); check(id + ": everybody walks on the ground", !off.length, [off.length, off.filter((x, i) => i % Math.ceil(off.length / 14) === 0)]);
    }
  }
  console.log(`check-v24120-places: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
