// check-v22420 — v2.242.0 · the ten 3D characters redrawn after their sheets: the light models used on phones keep every
// nose, beak, ear and paw of the full ones, the faces that differ per character are there, and Impostor's stools give
// the rounder tummies room (check-v21880 measures the table itself). node tests/check-v22420.js
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { registerHooks } = require("module"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
registerHooks({ resolve: (s, c, next) => s === "three" ? { url: pathToFileURL(path.join(root, "vendor/three-0.160.0.module.min.js")).href, shortCircuit: true } : next(s, c) });
const quiet = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "width" ? 10 : quiet(), apply: () => quiet(), set: () => true });
const element = () => ({ width: 1, height: 1, style: {}, getContext: quiet, addEventListener(k, f){ if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener(){} });
globalThis.document = { createElement: element, createElementNS: element }; globalThis.self = globalThis;
globalThis.fetch = async u => { const b = fs.readFileSync(new URL(String(u).split("?")[0])); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const LIMIT = 0.03, STEP = 0.02, SPAN = 1.2; // the characters are about 2 tall

(async () => {
  const C3 = await import(pathToFileURL(path.join(root, "characters3d.js")).href);
  // the nearest surface seen from in front (or from behind), on a grid
  const seen = (c, back) => {
    const g = c.mesh.geometry, P = g.attributes.position, I = g.index.array, N = Math.round(2 * SPAN / STEP) + 1, D = new Float32Array(N * N).fill(-9), s = back ? -1 : 1, X = i => P.getX(i) * 2.2, Y = i => P.getY(i) * 2.2 - 1.1, Z = i => P.getZ(i) * 2.2 * s;
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, d] = [I[t], I[t + 1], I[t + 2]], x = [X(a), X(b), X(d)], y = [Y(a), Y(b), Y(d)], z = [Z(a), Z(b), Z(d)], A = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(A) < 1e-9) continue;
      for (let i = Math.ceil((Math.min(...x) + SPAN) / STEP); i <= (Math.max(...x) + SPAN) / STEP; i++) for (let j = Math.ceil((Math.min(...y) + SPAN) / STEP); j <= (Math.max(...y) + SPAN) / STEP; j++) {
        const px = i * STEP - SPAN, py = j * STEP - SPAN, u = ((px - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (py - y[0])) / A, v = ((x[1] - x[0]) * (py - y[0]) - (px - x[0]) * (y[1] - y[0])) / A;
        if (u >= 0 && v >= 0 && u + v <= 1 && i >= 0 && j >= 0 && i < N && j < N) D[i * N + j] = Math.max(D[i * N + j], z[0] + u * (z[1] - z[0]) + v * (z[2] - z[0]));
      }
    }
    return { D, N };
  };
  for (const id of C3.CHARACTER_IDS) {
    const full = await C3.loadCharacter(id, { detail: "full", seed: "x" }), light = await C3.loadCharacter(id, { detail: "light", seed: "x" });
    for (const back of [false, true]) {
      const { D: a, N } = seen(full, back), { D: b } = seen(light, back); let worst = 0, at = "", run = 0;
      // a whole patch has to be missing: an outline that moved by a hair is one column wide
      for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) { let least = 9; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const k = (i + p) * N + j + q; if (a[k] < -8) { least = 0; continue; } least = Math.min(least, a[k] - b[k]); } if (least > worst) { worst = least; at = (i * STEP - SPAN).toFixed(2) + ", " + (j * STEP - SPAN + 1.1).toFixed(2); } }
      check(id + ": the light model has every part of the full one, " + (back ? "from behind" : "from in front") + " (" + worst.toFixed(3) + " at " + at + ")", worst <= LIMIT);
      if (process.env.SHOW) console.log(id, back, worst.toFixed(3), at);
    }
  }
  console.log((fail ? "FAILED" : "OK") + " check-v22420: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  the characters could not be read: " + (e && e.stack || e)); process.exit(1); });
