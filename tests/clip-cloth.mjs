// stage "cloth": two thin cloths in the same place. Nothing goes deep there, so the other stages say nothing, but the one shows through the other in
// patches (29 Dec 2026: a sailor's collar over a robe, a cape, a vest). Everything round the neck against everything on the body that may be worn with it.
import { load, skin, shape, solid, Tree } from "./clip-kit.mjs"; import { looksOf, pieces } from "./clip-wear.mjs";
export const files = /^(characters3d|shells\.js|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
/* a string of flags lies flat on a cape for up to .18 (looked at: every flag whole), the first pair that showed through .185: as an area, somebody is 1.9 high */
const MOST = .185, NEAR = .012;
export async function run(id) {
  const C3 = await load("characters3d.js"), P = (await pieces()).MORE, place = k => P[k].place || P[k].spot, keep = process.env.TP_WORLD_PAIRS, sets = []; for (const m of [undefined, "1", "rest"]) { if (m) process.env.TP_WORLD_PAIRS = m; else delete process.env.TP_WORLD_PAIRS; sets.push(...(await looksOf(id)).filter(w => w.length === 2)); }
  if (keep) process.env.TP_WORLD_PAIRS = keep; else delete process.env.TP_WORLD_PAIRS; const pairs = [...new Map(sets.map(w => [w.slice().sort((a, b) => place(a) < place(b) ? -1 : 1).join(), w])).keys()].map(k => k.split(",")).filter(([a, b]) => place(a) === "body" && place(b) === "neck"), found = new Map(), made = {};
  async function cloth(k) { const C = await C3.loadCharacter(id, { detail: "light", seed: "x", look: { acc: { ["a-" + k]: "own" } }, fur: false }), L = []; C.pose("stand", { instant: true }); C.update(.05, 1); C.root.updateMatrixWorld(true);
    for (const q of C.acc || []) if (q.userData.key === k) q.traverse(o => { if (!solid(o) || o.name === "lining") return; let p, i; if (o.isSkinnedMesh) { const s = skin(o); p = s.P; i = s.I; } else { const s = shape(o.geometry), e = o.matrixWorld.elements; i = s.I; p = new Float32Array(s.P.length); for (let n = 0; n < p.length; n += 3) for (let c = 0; c < 3; c++) p[n + c] = e[c] * s.P[n] + e[4 + c] * s.P[n + 1] + e[8 + c] * s.P[n + 2] + e[12 + c]; }
      const n = i.length / 3, N = new Float32Array(n * 3), A = new Float32Array(n), M = new Float32Array(n * 3); for (let t = 0; t < n; t++) { const a = i[t * 3] * 3, b = i[t * 3 + 1] * 3, c = i[t * 3 + 2] * 3, u = [0, 1, 2].map(k => p[b + k] - p[a + k]), v = [0, 1, 2].map(k => p[c + k] - p[a + k]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w) || 1; A[t] = l / 2; for (let k = 0; k < 3; k++) { N[t * 3 + k] = w[k] / l; M[t * 3 + k] = (p[a + k] + p[b + k] + p[c + k]) / 3; } }
      L.push({ tree: new Tree(p, i), N, A, M, n }); }); return L; }
  for (const k of new Set(pairs.flat())) made[k] = await cloth(k);
  const over = (X, Y) => { let sum = 0; for (const x of X) for (let t = 0, T = 0; t < x.n; t++, T += 3) if (Y.some(y => { const q = y.tree.near(x.M[T], x.M[T + 1], x.M[T + 2], NEAR); return q && x.N[T] * y.N[q.t * 3] + x.N[T + 1] * y.N[q.t * 3 + 1] + x.N[T + 2] * y.N[q.t * 3 + 2] > .75; })) sum += x.A[t]; return sum; };
  for (const [a, b] of pairs) { const s = Math.max(over(made[a], made[b]), over(made[b], made[a])); if (s > MOST) found.set(a + b, { who: id, a: "cloth " + a, b: "the same place as " + b, deep: s, at: [0, 0, 0], say: "standing" }); }
  return { frames: Math.max(1, pairs.length), found };
}
