// What the ten wear in Impostor's seven places, looked at as cloth: whole, with clean edges, also when they sit down. No browser, about half a minute.
// Root cause (30 December 2026): from the day clothes that bend were measured (v2.819.0) tests/clip.mjs called these costumes red, nobody read it, and it takes
// a quarter of an hour for one place. Looked at from near, every coat at the table had a ragged hem, wings stuck through torn sleeves, and Sunny's kerchief
// was a piece of the jumper. Cause: the edges hung on single points of legs, neck and feathers. The upload asks this whenever clothes or characters change.
const path = require("path"), { pathToFileURL } = require("url"), ROOT = path.resolve(process.env.TP_ROOT || path.join(__dirname, "..")); process.env.TP_ROOT = ROOT;
(async () => {
  const kit = await import(pathToFileURL(path.join(ROOT, "tests/clip-kit.mjs")).href), { load, T } = kit, C3 = await load("characters3d.js"), film = await load("impostor-3d/film.js"), W = await load("impostor-3d/wardrobe.js");
  const PLACES = ["study", "village", "library", "lodge", "train", "camp", "bridge"], ids = C3.CHARACTER_IDS, bad = []; let n = 0, dressed = 0; const say = (ok, what) => { n++; if (!ok) bad.push(what); };
  for (const p of PLACES) await film.ready(p);
  for (const light of [true, false]) for (const [i, id] of ids.entries()) for (const place of PLACES) {
    const [C] = await film.cast([i], light, [null]), who = `${id} in the ${place}${light ? ", light" : ""}`; C.root.updateMatrixWorld(true); W.dress(C, place, { cloth: new T.MeshStandardMaterial(), light }); C.root.updateMatrixWorld(true); const L = []; C.root.traverse(m => { if (m.isSkinnedMesh && m.name !== "chain" && m.material.alphaTest === 0.35) L.push(m); });
    say(L.length > 0, `${who}: wears no clothes of the place`); dressed++;
    for (const m of L) {
      const g = m.geometry, P = g.attributes.position, I = g.index.array, seen = new Map(), at = new Int32Array(P.count); for (let v = 0; v < P.count; v++) { const k = [P.getX(v), P.getY(v), P.getZ(v)].map(x => Math.round(x * 4000)).join(); if (!seen.has(k)) seen.set(k, v); at[v] = seen.get(k); }
      /* its open edges, as lines that go on from one to the next */
      const E = new Map(); for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = at[I[t + e]], b = at[I[t + (e + 1) % 3]]; if (a === b) continue; const k = a < b ? a + "|" + b : b + "|" + a; E.set(k, (E.get(k) || 0) + 1); }
      const next = new Map(); for (const [k, c] of E) if (c === 1) { const [a, b] = k.split("|").map(Number); for (const [x, y] of [[a, b], [b, a]]) { if (!next.has(x)) next.set(x, []); next.get(x).push(y); } }
      for (const pose of ["stand", "sit"]) { if (pose === "sit") { C.pose("sit", { instant: true }); C.update(0.02, 1); } C.root.updateMatrixWorld(true); m.skeleton.update(); const v = new T.Vector3(), pos = new Map(), where = a => { let q = pos.get(a); if (!q) { v.fromBufferAttribute(P, a); m.applyBoneTransform(a, v); pos.set(a, q = v.clone()); } return q; };
        /* a tooth: the line turns back on itself, up and down again, over more than a stitch */
        const fit = C.entry.fit, inArm = (a, q = v.fromBufferAttribute(P, a).multiplyScalar(2.2).clone()) => (C.info.kind === "wings" || id === "lumi") && ["L", "R"].some(s => { const A = fit.arms[s], d = q.clone().sub(A.a), t = d.dot(A.d); return t > -0.1 && t < 0.4 * A.l && d.addScaledVector(A.d, -t).length() < 0.17; });      // where a bare arm comes out nobody sees the edge: it is round the arm's root, inside
        /* the hem is a ring of its own: each point of it stays between its neighbours */
        const sk = g.attributes.skinIndex, sw = g.attributes.skinWeight, sleeve = a => { let w = 0; for (let e = 0; e < 4; e++) if (/^(arm|fore|hand)/.test(m.skeleton.bones[sk.getComponent(a, e)].name)) w += sw.getComponent(a, e); return w > 0.5; }, hem = a => Math.abs(P.getY(a) * 2.2 - fit.y0) < 0.002 && !sleeve(a); // a low cuff may hang just as low as the hem (Wally in the snow)
        let teeth = 0, worst = 0, spot = null; { const R = [...next.keys()].filter(hem).map(a => [Math.atan2(P.getX(a), P.getZ(a)), a]).sort((p, q) => p[0] - q[0]); R.forEach(([t, a], i) => { const [t0, b] = R[(i + R.length - 1) % R.length], [t1, c] = R[(i + 1) % R.length], w = ((t1 - t0) % 6.2832 + 6.2832) % 6.2832, f = (((t - t0) % 6.2832 + 6.2832) % 6.2832) / (w || 1); if (w > 0.6 || w < 1e-4) return; const d = where(b).clone().lerp(where(c), f).distanceTo(where(a)); if (d > 0.03) { teeth++; if (d > worst) { worst = d; spot = where(a); } } }); } for (const [a, N] of next) if (N.length === 2 && !inArm(a) && ![a, ...N].every(hem)) { const o = where(a), p = where(N[0]).clone().sub(o), q = where(N[1]).clone().sub(o), l = Math.min(p.length(), q.length()); if (l < 0.03) continue; const turn = p.angleTo(q); if (turn < 1.25) { teeth++; if (l > worst) { worst = l; spot = o; } } }
        if (process.env.SHOW && teeth) console.log(who, pose, "teeth", teeth, "of", next.size, worst.toFixed(3), spot.toArray().map(x => x.toFixed(2)).join()); say(teeth <= 2, `${who}, ${pose}: ${teeth} teeth in the edge of the clothes, up to ${worst.toFixed(3)} deep`); }
    }
  }
  bad.slice(0, 30).forEach(b => console.log("FAIL  " + b)); console.log(`${bad.length ? "FAILED" : "OK"} costumes: ${dressed} costumes looked at, ${n - bad.length} of ${n} good`); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log("FAIL  costumes couldn't be looked at: " + (e && e.stack || e)); process.exit(1); });
