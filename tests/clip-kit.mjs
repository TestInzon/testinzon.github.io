// tests/clip-kit.mjs — how deep things go into each other, measured on the models themselves, without a screen (see clip.mjs).
// Everything the site draws is run here with a pretend renderer; whatever it would have drawn is measured instead.
import fs from "fs"; import path from "path"; import { pathToFileURL, fileURLToPath } from "url"; import { registerHooks } from "module";

if (process.env.TP_SOON) globalThis.TP_SOON = 1;      // the pieces still waiting for their places, too
export const ROOT = path.resolve(process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const VENDOR = pathToFileURL(path.join(ROOT, "vendor/three-0.160.0.module.min.js")).href;
/* three.js with a renderer that draws nothing and hands every picture to `seen` */
const FAKE = "data:text/javascript," + encodeURIComponent(`export * from ${JSON.stringify(VENDOR)}; export class WebGLRenderer { constructor(o = {}) { this.domElement = o.canvas || document.createElement("canvas"); this.shadowMap = {}; this.debug = {}; this.info = { programs: [], render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 }, reset() {} }; this.capabilities = { getMaxAnisotropy: () => 1, isWebGL2: true, maxTextureSize: 4096 }; this.properties = { get: () => ({}) }; this.extensions = { get: () => null, has: () => false }; }
  getContext() { return new Proxy({}, { get: (t, k) => k === "isContextLost" ? () => false : () => null }); } getPixelRatio() { return 1; } setPixelRatio() {} setSize() {} setClearColor() {} setClearAlpha() {} getClearColor(c) { return c; } getClearAlpha() { return 1; } clear() {} clearDepth() {} clearColor() {} getSize(v) { return v.set(390, 700); } getDrawingBufferSize(v) { return v.set(390, 700); } setRenderTarget() {} getRenderTarget() { return null; } setScissor() {} setScissorTest() {} setViewport() {} getViewport(v) { return v; } compile() { return new Set(); } compileAsync() { return Promise.resolve(); } initTexture() {} dispose() {} forceContextLoss() {} setAnimationLoop() {} readRenderTargetPixels() {} resetState() {} copyFramebufferToTexture() {} render(s, c) { globalThis.__drawn && globalThis.__drawn(s, c); } }`);
registerHooks({ resolve(s, c, next) { if (s === "three" || (/vendor\/three-0\.160\.0\.module\.min\.js/.test(s) && !(c.parentURL || "").startsWith("data:"))) return { url: FAKE, shortCircuit: true, format: "module" }; return next(s, c); } });
const quiet = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : k === "then" ? undefined : k === "width" || k === "length" || k === "height" ? 10 : quiet(), apply: () => quiet(), construct: () => quiet(), set: () => true });
const pen = () => new Proxy(function () {}, { get: (t, k) => k === "getImageData" || k === "createImageData" ? (x, y, w = 1, h = 1) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, Math.min(4e6, (w | 0) * (h | 0) * 4 || 4))).fill(200) }) : k === "measureText" ? () => ({ width: 40, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : quiet()[k], set: () => true });
const element = () => ({ width: 300, height: 150, clientWidth: 390, clientHeight: 700, naturalWidth: 4, naturalHeight: 4, complete: true, style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getContext: pen, toDataURL: () => "", append() {}, appendChild() {}, remove() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 700, right: 390, bottom: 700 }), decode: async () => {}, addEventListener(k, f) { if (k === "load") setTimeout(() => f.call(this)); }, removeEventListener() {} });
const G = globalThis; G.window = G.self = G; G.document = { ...element(), createElement: element, createElementNS: element, body: element(), documentElement: { ...element(), lang: "en" }, head: element(), hidden: false, fonts: { load: async () => [], ready: Promise.resolve(), add() {} } };
G.Image = function () { return element(); }; G.document.dispatchEvent = G.dispatchEvent = () => true; G.requestAnimationFrame = () => 0; G.cancelAnimationFrame = () => {}; G.matchMedia = () => ({ matches: false, addEventListener() {} }); G.innerWidth = 390; G.innerHeight = 700; G.devicePixelRatio = 1; G.addEventListener = () => {}; G.removeEventListener = () => {}; G.location = { search: "", href: "http://x/", pathname: "/" }; G.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
G.TPGL = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === "awake" ? () => true : k === "free" ? () => {} : quiet() });
for (const k of ["localStorage", "sessionStorage"]) try { Object.defineProperty(G, k, { value: { getItem: () => null, setItem() {}, removeItem() {} }, configurable: true }); } catch (e) {}
/* a model that was asked for and isn't there: on the site it is simply not worn, so it would pass as "touches nothing" (29 Dec 2026: the throne's file was lost and measured as fine) */
export const LACKING = new Set();
G.fetch = async u => { const f = String(u && u.url || u).split("?")[0], p = f.startsWith("file:") ? new URL(f) : path.join(ROOT, f.replace(/^https?:\/\/[^/]*/, "")); if (!fs.existsSync(p)) { if (/\.w3d$/.test(p)) LACKING.add(path.relative(ROOT, p instanceof URL ? fileURLToPath(p) : p)); return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }; } const b = fs.readFileSync(p), ab = () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length); return { ok: true, status: 200, arrayBuffer: async () => ab(), json: async () => JSON.parse(b), text: async () => b.toString(), blob: async () => new Blob([ab()]) }; };

/* a site file, with the number its own pages use for it, so that it isn't loaded twice */
export const load = f => import(pathToFileURL(path.join(ROOT, f.split("?")[0])).href + (f.includes("?") ? "?" + f.split("?")[1] : ""));
export const read = f => { const p = path.join(ROOT, f); return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; };
export const T = await import(VENDOR);

/* ---------- a tree of boxes over triangles ---------- */
export class Tree {
  constructor(P, I, keep) { // P: flat positions; I: flat indices; keep: which triangles
    this.P = P; this.I = I; const n = I.length / 3, L = []; for (let t = 0; t < n; t++) if (!keep || keep(t)) L.push(t); const m = L.length; this.n = m; this.order = Int32Array.from(L);
    const c = this.cen = new Float32Array(n * 3), lo = this.tlo = new Float32Array(n * 3), hi = this.thi = new Float32Array(n * 3);
    for (const t of L) for (let k = 0; k < 3; k++) { const a = P[I[t * 3] * 3 + k], b = P[I[t * 3 + 1] * 3 + k], d = P[I[t * 3 + 2] * 3 + k]; lo[t * 3 + k] = Math.min(a, b, d); hi[t * 3 + k] = Math.max(a, b, d); c[t * 3 + k] = (a + b + d) / 3; }
    this.box = []; this.kid = []; this.from = []; this.to = []; if (m) this.build(0, m);
    this.box = Float32Array.from(this.box); this.stack = new Int32Array(128);
  }
  build(a, b) {
    const id = this.kid.length, B = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9], O = this.order; for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { B[k] = Math.min(B[k], this.tlo[O[i] * 3 + k]); B[k + 3] = Math.max(B[k + 3], this.thi[O[i] * 3 + k]); }
    this.box.push(...B); this.kid.push(-1); this.from.push(a); this.to.push(b); if (b - a <= 6) return id;
    let ax = 0, w = -1; const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const v = this.cen[O[i] * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } for (let k = 0; k < 3; k++) if (hi[k] - lo[k] > w) { w = hi[k] - lo[k]; ax = k; } if (w <= 0) return id;
    const mid = (lo[ax] + hi[ax]) / 2; let i = a, j = b - 1; while (i <= j) { if (this.cen[O[i] * 3 + ax] < mid) i++; else { const q = O[i]; O[i] = O[j]; O[j] = q; j--; } } if (i === a || i === b) { i = (a + b) >> 1; }
    this.build(a, i); this.kid[id] = this.build(i, b); return id;       // the first child follows at once, the second is noted
  }
  /* the nearest point of the surface: its distance and triangle */
  near(x, y, z, most = 9e9) {
    let best = most * most, tri = -1; const B = this.box, S = this.stack, P = this.P, I = this.I; let n = 0; if (!this.n) return null; S[n++] = 0;
    while (n) { const id = S[--n], o = id * 6; let d = 0; for (let k = 0; k < 3; k++) { const v = k === 0 ? x : k === 1 ? y : z, e = Math.max(B[o + k] - v, 0, v - B[o + 3 + k]); d += e * e; } if (d >= best) continue;
      if (this.kid[id] < 0) { for (let i = this.from[id]; i < this.to[id]; i++) { const t = this.order[i], q = toTri(P, I[t * 3] * 3, I[t * 3 + 1] * 3, I[t * 3 + 2] * 3, x, y, z); if (q < best) { best = q; tri = t; } } } else { S[n++] = this.kid[id]; S[n++] = id + 1; } }
    return tri < 0 ? null : { d: Math.sqrt(best), t: tri };
  }
  /* how often a line from here leaves the solid more than it enters it: 1 or more inside, 0 outside */
  wind(x, y, z, dx, dy, dz) {
    const B = this.box, S = this.stack, P = this.P, I = this.I, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let n = 0, w = 0; if (!this.n) return 0; S[n++] = 0;
    while (n) { const id = S[--n], o = id * 6, a = (B[o] - x) * ix, b = (B[o + 3] - x) * ix, c = (B[o + 1] - y) * iy, d = (B[o + 4] - y) * iy, e = (B[o + 2] - z) * iz, f = (B[o + 5] - z) * iz, lo = Math.max(Math.min(a, b), Math.min(c, d), Math.min(e, f)), hi = Math.min(Math.max(a, b), Math.max(c, d), Math.max(e, f)); if (hi < 0 || lo > hi) continue;
      if (this.kid[id] >= 0) { S[n++] = this.kid[id]; S[n++] = id + 1; continue; }
      for (let i = this.from[id]; i < this.to[id]; i++) { const t = this.order[i] * 3, p = I[t] * 3, q = I[t + 1] * 3, r = I[t + 2] * 3, ux = P[q] - P[p], uy = P[q + 1] - P[p + 1], uz = P[q + 2] - P[p + 2], vx = P[r] - P[p], vy = P[r + 1] - P[p + 1], vz = P[r + 2] - P[p + 2], hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, k = ux * hx + uy * hy + uz * hz; if (k > -1e-14 && k < 1e-14) continue;
        const g = 1 / k, sx = x - P[p], sy = y - P[p + 1], sz = z - P[p + 2], A = g * (sx * hx + sy * hy + sz * hz); if (A < 0 || A > 1) continue; const jx = sy * uz - sz * uy, jy = sz * ux - sx * uz, jz = sx * uy - sy * ux, C = g * (dx * jx + dy * jy + dz * jz); if (C < 0 || A + C > 1) continue; if (g * (vx * jx + vy * jy + vz * jz) > 0) w += k < 0 ? 1 : -1; } }
    return w;
  }
  inside(x, y, z) { let n = 0; for (const [a, b, c] of RAYS) if (this.wind(x, y, z, a, b, c) > 0) n++; return n >= 2; }
  /* how deep inside a point is, or null. One line first: most points lie plainly outside */
  deep(x, y, z, least) {
    const w = q => this.wind(x, y, z, q[0], q[1], q[2]) > 0; if (!w(RAYS[0])) return null; const n = this.near(x, y, z); return n && n.d >= least && (w(RAYS[1]) || w(RAYS[2])) ? n : null;
  }
  /* the first surface straight below, no lower than `most` */
  below(x, y, z, most) { let best = null; const B = this.box, S = this.stack, P = this.P, I = this.I; let n = 0; if (!this.n) return null; S[n++] = 0;
    while (n) { const id = S[--n], o = id * 6; if (x < B[o] || x > B[o + 3] || z < B[o + 2] || z > B[o + 5] || B[o + 1] > y || B[o + 4] < y - most) continue; if (this.kid[id] >= 0) { S[n++] = this.kid[id]; S[n++] = id + 1; continue; }
      for (let i = this.from[id]; i < this.to[id]; i++) { const t = this.order[i] * 3, p = I[t] * 3, q = I[t + 1] * 3, r = I[t + 2] * 3, x0 = P[p], z0 = P[p + 2], x1 = P[q] - x0, z1 = P[q + 2] - z0, x2 = P[r] - x0, z2 = P[r + 2] - z0, k = x1 * z2 - x2 * z1; if (Math.abs(k) < 1e-12) continue; const u = ((x - x0) * z2 - x2 * (z - z0)) / k, v = (x1 * (z - z0) - (x - x0) * z1) / k; if (u < 0 || v < 0 || u + v > 1) continue; const h = P[p + 1] + u * (P[q + 1] - P[p + 1]) + v * (P[r + 1] - P[p + 1]); if (h <= y && h >= y - most && (best === null || h > best)) best = h; } } return best; }
}
const RAYS = [[.531, .817, .226], [-.713, .311, .628], [.219, -.402, -.889]];
function toTri(P, a, b, c, x, y, z) { // the square of the distance from a point to a triangle (Ericson)
  const ax = P[a], ay = P[a + 1], az = P[a + 2], abx = P[b] - ax, aby = P[b + 1] - ay, abz = P[b + 2] - az, acx = P[c] - ax, acy = P[c + 1] - ay, acz = P[c + 2] - az, apx = x - ax, apy = y - ay, apz = z - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;
  const bpx = x - P[b], bpy = y - P[b + 1], bpz = z - P[b + 2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz; const vc = d1 * d4 - d3 * d2; let u, w;
  const at = (s, t) => { const ex = apx - s * abx - t * acx, ey = apy - s * aby - t * acy, ez = apz - s * abz - t * acz; return ex * ex + ey * ey + ez * ez; }; if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const cpx = x - P[c], cpy = y - P[c + 1], cpz = z - P[c + 2], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return at(1 - w, w); } const k = va + vb + vc; if (!(k > 0)) return apx * apx + apy * apy + apz * apz; u = vb / k; w = vc / k; return at(u, w);
}

/* ---------- a shape of its own: a hat, a chair, a whole room. Measured once, wherever it stands ---------- */
const shapes = new WeakMap();
export function shape(g) {
  let s = shapes.get(g); if (s) return s; const p = g.attributes.position, n = p.count, P = new Float32Array(n * 3), I = g.index ? Int32Array.from(g.index.array) : Int32Array.from({ length: n }, (_, i) => i); for (let i = 0; i < n; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); }
  /* thin: cloth made from the skin itself, a thumb's breadth further out (Impostor's costumes). It has no inside, and it is new in every picture: whether anything
     is in it isn't asked, only whether fur or a thing covers it. That was a quarter of an hour for one place, so nobody asked (30 Dec 2026) */
  if (g.userData.thin) { const B = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { B[k] = Math.min(B[k], P[i * 3 + k]); B[k + 3] = Math.max(B[k + 3], P[i * 3 + k]); } s = { P, I, B, thin: true, solid: null, get all() { return this._t || (this._t = new Tree(P, I)); } }; shapes.set(g, s); return s; }
  const m = I.length / 3 | 0, u = new Int32Array(n), f = x => { while (u[x] !== x) x = u[x] = u[u[x]]; return x; }, at = new Map(), one = new Int32Array(n), B = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { B[k] = Math.min(B[k], P[i * 3 + k]); B[k + 3] = Math.max(B[k + 3], P[i * 3 + k]); }
  const grain = Math.max(B[3] - B[0], B[4] - B[1], B[5] - B[2]) * 2e-5 || 1e-6; for (let i = 0; i < n; i++) { u[i] = i; const k = Math.round(P[i * 3] / grain) + "," + Math.round(P[i * 3 + 1] / grain) + "," + Math.round(P[i * 3 + 2] / grain), q = at.get(k); if (q === undefined) { at.set(k, i); one[i] = i; } else { one[i] = q; u[f(i)] = f(q); } }
  for (let t = 0; t < m; t++) { u[f(I[t * 3])] = f(I[t * 3 + 1]); u[f(I[t * 3])] = f(I[t * 3 + 2]); }
  /* closed: hardly an edge that belongs to one triangle only */
  const E = new Map(); for (let t = 0; t < m; t++) for (let k = 0; k < 3; k++) { const a = one[I[t * 3 + k]], b = one[I[t * 3 + (k + 1) % 3]]; if (a === b) continue; const q = a < b ? a * n + b : b * n + a; E.set(q, (E.get(q) || 0) + 1); }
  const open = new Map(), all = new Map(); for (const [q, c] of E) { const r = f(Math.floor(q / n)); all.set(r, (all.get(r) || 0) + 1); if (c === 1) open.set(r, (open.get(r) || 0) + 1); }
  const shut = new Uint8Array(m); let some = 0; for (let t = 0; t < m; t++) { const r = f(I[t * 3]); if ((open.get(r) || 0) <= (all.get(r) || 0) * .04) { shut[t] = 1; some++; } }
  s = { P, I, B, all: new Tree(P, I), solid: some ? new Tree(P, I, t => shut[t]) : null }; shapes.set(g, s); return s;
}

/* ---------- somebody: the skin as it stands now ---------- */
const GROUP = n => /^(fingers|index|thumb|hand|fan)/.test(n) ? "hand" + side(n) : /^fore/.test(n) ? "forearm" + side(n) : /^arm/.test(n) ? "arm" + side(n) : /^ear/.test(n) ? "ear" : /^crest/.test(n) ? "crest" : n === "jaw" ? "jaw" : n === "head" ? "head" : n === "neck" ? "neck" : /^leg/.test(n) ? "leg" : /^foot|^toe/.test(n) ? "foot" : /^tail/.test(n) ? "tail" : "trunk", side = n => /R$/.test(n) ? "R" : "L";
const entries = new WeakMap(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), v1 = new T.Vector3();
export function skin(mesh) {
  const g = mesh.geometry; let e = entries.get(g);
  if (!e) { const names = mesh.skeleton.bones.map(b => b.name), p = g.attributes.position, s = shape(g), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = p.count, bone = new Uint16Array(n * 4), wt = new Float32Array(n * 4), of = new Array(n);
    for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = wt[i * 4 + k] = sw.getComponent(i, k); bone[i * 4 + k] = si.getComponent(i, k); if (q > w) { w = q; b = bone[i * 4 + k]; } } of[i] = GROUP(names[b]); }
    /* the fin on a dolphin's head stands out of the skull like an ear */
    const fin = /^finn/.test(mesh.name); if (fin) for (let i = 0; i < n; i++) if (of[i] === "head" && s.P[i * 3 + 2] * 2.2 < -.1 && s.P[i * 3 + 1] * 2.2 > 1.909) of[i] = "crest";
    const I = s.I, tri = new Array(I.length / 3); for (let t = 0; t < tri.length; t++) { const a = of[I[t * 3]], b = of[I[t * 3 + 1]], c = of[I[t * 3 + 2]]; tri[t] = b === c ? b : a; } e = { s, bone, wt, of, tri, n }; entries.set(g, e); }
  if (Object.hasOwn(mesh.skeleton, "update")) mesh.skeleton.update(); // a skeleton that moves by itself (the monocle's chain): the browser asks it before every picture, so here too
  const P0 = e.s.P, P = new Float32Array(P0.length), M = mesh.skeleton.bones.map((b, i) => new T.Matrix4().multiplyMatrices(mesh.matrixWorld, m1.copy(mesh.bindMatrixInverse).multiply(m2.multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[i])).multiply(mesh.bindMatrix)).elements);
  const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < e.n; i++) { const x = P0[i * 3], y = P0[i * 3 + 1], z = P0[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = e.wt[i * 4 + k]; if (!w) continue; const m = M[e.bone[i * 4 + k]]; X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]); } P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; if (X < lo[0]) lo[0] = X; if (Y < lo[1]) lo[1] = Y; if (Z < lo[2]) lo[2] = Z; if (X > hi[0]) hi[0] = X; if (Y > hi[1]) hi[1] = Y; if (Z > hi[2]) hi[2] = Z; }
  return { P, I: e.s.I, of: e.of, tri: e.tri, n: e.n, lo, hi, get tree() { return this._t || (this._t = new Tree(P, e.s.I)); }, part(name, keep) { const k = "_" + name; return this[k] || (this[k] = new Tree(P, e.s.I, t => keep(e.tri[t]))); } };
}
/* ---------- what is in a picture ---------- */
const plain = m => m && !m.transparent && m.visible !== false && m.colorWrite !== false && m.side !== T.BackSide && !(m.opacity < .98);
export const solid = o => o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position && (Array.isArray(o.material) ? o.material.some(plain) : plain(o.material));
/* points of a shape in the world: its corners, and more where a triangle is large; only those within a box */
export function points(o, lo, hi, step, each) {
  const s = shape(o.geometry), e = o.matrixWorld.elements, P = s.P, I = s.I, W = new Float32Array(P.length), n = P.length / 3; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; W[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
  const had = new Uint8Array(n), into = (x, y, z) => x >= lo[0] && x <= hi[0] && y >= lo[1] && y <= hi[1] && z >= lo[2] && z <= hi[2];
  if (s.thin) { for (let i = 0; i < n; i += 3) if (into(W[i * 3], W[i * 3 + 1], W[i * 3 + 2])) each(W[i * 3], W[i * 3 + 1], W[i * 3 + 2]); return; }
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; let far = false; for (let k = 0; k < 3; k++) if (Math.min(W[a + k], W[b + k], W[c + k]) > hi[k] || Math.max(W[a + k], W[b + k], W[c + k]) < lo[k]) { far = true; break; } if (far) continue;
    for (const q of [a, b, c]) if (!had[q / 3]) { had[q / 3] = 1; if (into(W[q], W[q + 1], W[q + 2])) each(W[q], W[q + 1], W[q + 2]); }
    const l = Math.max(Math.hypot(W[a] - W[b], W[a + 1] - W[b + 1], W[a + 2] - W[b + 2]), Math.hypot(W[b] - W[c], W[b + 1] - W[c + 1], W[b + 2] - W[c + 2]), Math.hypot(W[c] - W[a], W[c + 1] - W[a + 1], W[c + 2] - W[a + 2])), k = Math.min(60, Math.ceil(l / step)); if (k > 1) for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { if ((i === 0 && j === 0) || i === k || j === k) continue; const u = i / k, v = j / k, w = 1 - u - v, x = W[a] * w + W[b] * u + W[c] * v, y = W[a + 1] * w + W[b + 1] * u + W[c + 1] * v, z = W[a + 2] * w + W[b + 2] * u + W[c + 2] * v; if (into(x, y, z)) each(x, y, z); } }
}
export const boxOf = o => { const s = shape(o.geometry).B, e = o.matrixWorld.elements, lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let c = 0; c < 8; c++) { const x = s[c & 1 ? 3 : 0], y = s[c & 2 ? 4 : 1], z = s[c & 4 ? 5 : 2]; for (let k = 0; k < 3; k++) { const v = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); } } return [lo, hi]; };
export const meet = (a, b, c, d) => a[0] <= d[0] && c[0] <= b[0] && a[1] <= d[1] && c[1] <= b[1] && a[2] <= d[2] && c[2] <= b[2];

/* what is drawn as many of one kind (InstancedMesh) is left out above. Here each named one of them stands for itself, so that it is measured like the rest.
   Desks and stools of Stamp and all of Impostor's stools went unseen for that reason (27 and 30 Dec 2026) */
const split = new WeakMap();
export function singles(S, names) { const L = []; S.traverseVisible(q => { if (q.isInstancedMesh && names.test(q.name) && plain(q.material)) L.push(q); }); return L.flatMap(q => { let R = split.get(q); if (R) return R; const geo = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry; split.set(q, R = []);
  for (let i = 0; i < q.count; i++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial()); q.getMatrixAt(i, m.matrix); m.matrixAutoUpdate = false; m.name = q.name; q.parent.add(m); m.updateMatrixWorld(true); R.push(m); } return R; }); }

/* ---------- the measuring itself ---------- */
/* everything that goes into something else, as { a, b, deep, at }: a, b are names such as "finn hat" or "handL"; deep in the character's
   own size (Finn is about 1.9 high), however small they stand in the picture */
const bodies = s => { const L = []; s.traverseVisible(o => { if (o.isSkinnedMesh && /-body$/.test(o.name)) L.push(o); }); return L; };
export const under = (o, root) => { for (; o; o = o.parent) if (o === root) return true; return false; };
export class Look {
  constructor(o = {}) { this.found = new Map(); this.frames = 0; this.pairs = 0; this.name = o.name || (() => ""); this.least = o.least || .012; this.sheet = new Map(); }
  put(who, a, b, deep, at, say) { if (deep < this.least) return; const k = who + "|" + a + "|" + b, q = this.found.get(k); if (!q || q.deep < deep) this.found.set(k, { who, a, b, deep, at: at.map(v => +v.toFixed(3)), say }); }
  missing(text) { this.found.set(text, { who: 'NOT MEASURED', a: text, b: 'the list', deep: 9, at: [0, 0, 0], say: 'see the file' }); }
  scene(S, say, o = {}) {
    this.frames++; S.updateMatrixWorld(true); const A = bodies(S).map(m => this.somebody(m));
    for (const a of A) { this.self(a, say); for (const w of a.worn) this.worn(a, w, say); if (!o.alone) this.pieces(a, say); }
    if (o.alone) return A;
    const things = []; S.traverseVisible(q => { if (solid(q) && !q.isSkinnedMesh && !A.some(a => under(q, a.root))) things.push(q); });
    for (const q of things) { const [lo, hi] = boxOf(q); for (const a of A) { if (meet(lo, hi, a.s.lo, a.s.hi)) this.thing(a, q, say); for (const w of a.worn) if (meet(lo, hi, w.box[0], w.box[1])) this.two(a, w.name, w.o, this.name(q) || q.name || "thing", q, say); } }
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (meet(A[i].s.lo, A[i].s.hi, A[j].s.lo, A[j].s.hi)) this.others(A[i], A[j], say);
    if (o.feet !== false && !this.sitting) for (const a of A) this.feet(a, things, say);
    return A;
  }
  /* only what somebody wears against what else they wear: the body itself was measured with each piece alone */
  together(S, say) { this.frames++; S.updateMatrixWorld(true); const A = bodies(S).map(m => this.somebody(m, false)); for (const a of A) this.pieces(a, say); return A; }
  somebody(m, body = true) { const root = m.parent, worn = []; root.traverseVisible(q => { if (q !== m && solid(q) && q.name !== 'lining' && !/-(body|coat)$/.test(q.name) /* coat: the fur as it is drawn from afar, the body once more */) worn.push(q); });
    return { m, root, id: m.name.replace("-body", ""), k: root.getWorldScale(new T.Vector3()).x, s: body ? skin(m) : null, worn: worn.map(q => { const o = q.isSkinnedMesh ? stiff(q) : q; return { o, name: this.name(q, root) || piece(q, root), box: o.userData.box || boxOf(o) }; }) }; }
  /* the first body in a scene, as scene() measures it: for air() */
  body(S) { const m = bodies(S)[0]; return { m, root: m.parent, id: m.name.replace("-body", ""), k: m.parent.getWorldScale(new T.Vector3()).x, s: skin(m) }; }
  /* points of a shape inside the skin, and points of the skin inside the shape */
  touch(a, q, name, say, skip) {      // a hat with an opening (geometry.userData.cut) is cloth: only its own points count, not the room in it
    const s = a.s, [lo, hi] = [s.lo, s.hi], step = .035 * a.k, few = this.least * a.k, best = new Map(); this.pairs++;
    points(q, lo, hi, step, (x, y, z) => { const n = s.tree.deep(x, y, z, few); if (!n) return; const g = s.tri[n.t]; if (skip && skip(g)) return; const b = best.get(g); if (!b || b.d < n.d) best.set(g, { d: n.d, at: [x, y, z] }); });
    const sh = shape(q.geometry); if (sh.solid && !q.geometry.userData.cut && !q.userData.cloth) { const e = q.matrixWorld, inv = m1.copy(e).invert().elements, k = Math.cbrt(Math.abs(e.determinant())), B = sh.B; for (let i = 0; i < s.n; i++) { const g = s.of[i]; if (skip && skip(g)) continue; const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2], u = inv[0] * x + inv[4] * y + inv[8] * z + inv[12]; if (u < B[0] || u > B[3]) continue; const v = inv[1] * x + inv[5] * y + inv[9] * z + inv[13]; if (v < B[1] || v > B[4]) continue; const w = inv[2] * x + inv[6] * y + inv[10] * z + inv[14]; if (w < B[2] || w > B[5]) continue; const m = sh.solid.deep(u, v, w, few / k); if (!m) continue; const d = m.d * k, b = best.get(g); if (!b || b.d < d) best.set(g, { d, at: [x, y, z] }); } }
    for (const [g, b] of best) this.put(a.id, g, name, b.d / a.k, b.at, say);
  }
  worn(a, w, say) { this.touch(a, w.o, w.name, say); }
  thing(a, q, say) { this.touch(a, q, this.name(q) || q.name || "thing", say); }
  /* a hand or a forearm in the rest of the body */
  self(a, say) { const s = a.s; for (const [S, R] of [["L", "R"], ["R", "L"]]) { const mine = new Set(["hand" + S, "forearm" + S, "arm" + S]), rest = s.part("not" + S, g => !mine.has(g)), best = new Map(); if (!rest.n) continue;
    for (let i = 0; i < s.n; i++) { const g = s.of[i]; if (g !== "hand" + S && g !== "forearm" + S) continue; const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2]; const n = rest.deep(x, y, z, this.least * a.k); if (!n) continue; const k = g + "|" + s.tri[n.t], b = best.get(k); if (!b || b.d < n.d) best.set(k, { d: n.d, at: [x, y, z] }); }
    for (const [k, b] of best) this.put(a.id, ...k.split("|"), b.d / a.k, b.at, say); } }
  /* two pieces of the same character */
  pieces(a, say) { const W = a.worn; for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) if (W[i].name !== W[j].name && meet(...W[i].box, ...W[j].box)) this.two(a, W[i].name, W[i].o, W[j].name, W[j].o, say); }
  two(a, an, p, bn, q, say) { this.pairs++; let best = 0, at = null; for (const [x, y] of [[p, q], [q, p]]) { const s = shape(y.geometry); if (!s.solid) continue; const inv = new T.Matrix4().copy(y.matrixWorld).invert(), e = inv.elements, k = Math.cbrt(Math.abs(y.matrixWorld.determinant())), [lo, hi] = boxOf(y); points(x, lo, hi, .035 * a.k, (X, Y, Z) => { const u = e[0] * X + e[4] * Y + e[8] * Z + e[12], v = e[1] * X + e[5] * Y + e[9] * Z + e[13], w = e[2] * X + e[6] * Y + e[10] * Z + e[14]; const m = s.solid.deep(u, v, w, Math.max(best, this.least * a.k) / k); if (!m) return; const d = m.d * k; if (d > best) { best = d; at = [X, Y, Z]; } }); } if (at) this.put(a.id, an, bn, best / a.k, at, say); }
  /* the other half: does what somebody wears sit on them, or is there air under it? For each piece how far its middle stands off the skin, or,
     where it goes round (a brim, a cord), the widest gap that isn't just one spot. The smaller of the two counts: a pendant hangs on its cord,
     a cup stands on its foot. (The owner, 27 Dec 2026: "the flower looks slightly detached from wally?" Only a leaf's edge touched the head.) */
  seats(a, say) { const by = new Map(); for (const w of a.worn) { if (!by.has(w.name)) by.set(w.name, []); by.get(w.name).push(w.o); } for (const [name, L] of by) { const v = this.air(a, L); if (v) this.put(a.id, "stands off", name, v.d / a.k, v.at, say); } }
  air(a, L) { const P = [], c = [0, 0, 0], lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const o of L) { const s = grains(shape(o.geometry)), e = o.matrixWorld.elements, step = Math.max(1, Math.ceil(s.length / 3 / 5000)); for (let i = 0; i < s.length; i += 3 * step) { const x = s[i], y = s[i + 1], z = s[i + 2], q = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; P.push(q); for (let k = 0; k < 3; k++) { c[k] += q[k]; lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } } }
    if (!P.length) return null; this.pairs++; for (let k = 0; k < 3; k++) c[k] /= P.length; const R = Math.max(...P.map(q => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]))), tree = a.s.tree, off = q => { const n = tree.near(q[0], q[1], q[2], .4 * a.k), d = n ? n.d : .4 * a.k; return d > .004 * a.k && tree.inside(q[0], q[1], q[2]) ? 0 : d; };
    /* one corner that touches isn't a seat: a twenty-fifth of the middle has to be that near */
    const inner = P.filter(q => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < R * .5), most = Math.ceil(inner.length * .04), near = []; for (const q of inner) { near.push(off(q)); if (near.length >= most && near.filter(d => d < this.least * a.k).length >= most) return null; } const mid = near.length ? near.sort((p, q) => p - q)[most - 1] : 9;
    const sec = new Array(24).fill(9), x0 = (lo[0] + hi[0]) / 2, z0 = (lo[2] + hi[2]) / 2; for (const q of P) { const g = Math.floor((Math.atan2(q[0] - x0, q[2] - z0) / Math.PI + 1) * 12) % 24; if (sec[g] > .008 * a.k) sec[g] = Math.min(sec[g], off(q)); }
    const round = !sec.includes(9) ? sec.slice().sort((p, q) => q - p)[2] : 9, d = Math.min(mid, round); return d < 9 ? { d, at: c } : { d: Math.min(...P.map(off)), at: c }; }
  /* somebody on a seat: neither above it nor sunk into it, straight up and down. Soft fur and feathers give a little (about .045).
     Asked wherever somebody sits in a picture of ours: Stamp's stools, Impostor's chairs, the places to rest in 13 Overworld. touch() alone doesn't do:
     it was told "down there nobody sees it", and Wommy sat .13 deep in the stool (30 Dec 2026) */
  sits(a, seats, name, say) { const s = a.s, k = a.k, W = seats.map(q => world(q, s.lo, s.hi, k)), legs = s.of.includes("leg"), on = legs ? /^(trunk|leg)$/ : /^(trunk|tail)$/ /* Finn sits on his tail */, mid = legs ? "trunk" : "tail"; let deep = 0, gap = 9, at = [0, 0, 0], mids = [];
    const under = (x, y, z) => { let h = null; for (const w of W) { const g = w.below(x, y + .25 * k, z, .9 * k); if (g !== null && (h === null || g > h)) h = g; } return h; };
    for (let i = 0; i < s.n; i++) { const g = s.of[i]; if (!/^(trunk|leg|foot|tail)$/.test(g)) continue; const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2], h = under(x, y, z); if (g === mid) mids.push([y, h !== null]); if (h === null) continue; const d = (h - y) / k; if (on.test(g)) gap = Math.min(gap, -d) /* a foot that touches carries nobody */; if (d > deep) { deep = d; at = [x, y, z]; } }
    /* what is lowest in the middle has to be over the seat, most of it: a broad tail begins behind it */ const low = Math.min(...mids.map(q => q[0])) + .06 * k, lows = mids.filter(q => q[0] < low), beside = lows.filter(q => q[1]).length < lows.length * .4;
    this.sat = { deep, gap, beside }; if (beside) this.put(a.id, "sits beside", name, 1, at, say); else if (gap > .015) this.put(a.id, "sits in the air above", name, gap, at, say); else this.put(a.id, "sits deep in", name, deep, at, say); return this.sat; }
  others(a, b, say) { this.pairs++; const best = new Map(); for (const [p, q] of [[a, b], [b, a]]) for (let i = 0; i < p.s.n; i++) { const x = p.s.P[i * 3], y = p.s.P[i * 3 + 1], z = p.s.P[i * 3 + 2]; if (x < q.s.lo[0] || x > q.s.hi[0] || y < q.s.lo[1] || y > q.s.hi[1] || z < q.s.lo[2] || z > q.s.hi[2] || false) continue; const n = q.s.tree.deep(x, y, z, this.least * a.k); if (!n) continue; const k = p.s.of[i] + "|" + q.id + " " + q.s.tri[n.t], c = best.get(p.id + "|" + k); if (!c || c.d < n.d) best.set(p.id + "|" + k, { d: n.d, at: [x, y, z] }); } for (const [k, c] of best) this.put(...k.split("|"), c.d / a.k, c.at, say); }
  /* a foot stands on what is under it: neither in it nor above it. flying: somebody may be in the air just now; sitting: their feet stand nowhere */
  feet(a, things, say) { const s = a.s, k = a.k, own = new Set(); for (const g of new Set(s.of)) if (g === "foot") own.add(g); if (!own.size) return; const half = [[], []]; for (let i = 0; i < s.n; i++) if (s.of[i] === "foot") { v1.set(s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]); const q = a.root.worldToLocal(v1.clone()); half[q.x > 0 ? 0 : 1].push(i); }
    const near = things.filter(q => { const [lo, hi] = boxOf(q); return lo[0] <= s.hi[0] && hi[0] >= s.lo[0] && lo[2] <= s.hi[2] && hi[2] >= s.lo[2] && hi[1] >= s.lo[1] - .8 * k && lo[1] <= s.lo[1] + .5 * k; }), W = near.map(q => world(q, s.lo, s.hi, k)), gaps = [];
    for (const [n, F] of half.entries()) { if (!F.length) continue; let low = 9e9; for (const i of F) low = Math.min(low, s.P[i * 3 + 1]); let gap = 9e9, sink = 0, at = null; for (const i of F) { const y = s.P[i * 3 + 1]; if (y > low + .05 * k) continue; const x = s.P[i * 3], z = s.P[i * 3 + 2]; let h = null; for (const w of W) { const g = w.below(x, low + .28 * k, z, 1.2 * k); if (g !== null && (h === null || g > h)) h = g; } if (h === null) continue; gap = Math.min(gap, y - h); if (h - y > sink) { sink = h - y; at = [x, y, z]; } } if (gap < 9e8) gaps.push(gap / k); if (at) this.put(a.id, "foot in the ground", "ground", sink / k, at, say); }
    if (gaps.length) this.stand = Math.min(...gaps); if (gaps.length && !this.flying && Math.min(...gaps) > .02) this.put(a.id, "feet above the ground", "ground", Math.min(...gaps), [0, 0, 0], say); }
}
/* what bends with the body (a cape, a staff on the back) as it stands just now: a plain shape in the world. (Until 29 Dec 2026 these were left out, and nobody noticed.) */
const stiff = q => { const s = skin(q), g = new T.BufferGeometry(); g.userData.thin = q.userData.thin; g.setAttribute("position", new T.BufferAttribute(s.P, 3)); g.setIndex(new T.BufferAttribute(Uint32Array.from(s.I), 1)); const o = new T.Mesh(g, q.material); o.name = q.name; o.userData = { ...q.userData, box: [s.lo, s.hi] }; o.matrixAutoUpdate = false; return o; };
/* corners and, where a shape has few, points in between */
const dust = new WeakMap(), grains = s => { let d = dust.get(s); if (d) return d; const L = Array.from(s.P), P = s.P, I = s.I; if (P.length < 18000) for (let t = 0; t < I.length; t += 3) for (const [u, v, w] of [[.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.34, .33, .33]]) for (let k = 0; k < 3; k++) L.push(P[I[t] * 3 + k] * u + P[I[t + 1] * 3 + k] * v + P[I[t + 2] * 3 + k] * w); dust.set(s, d = Float32Array.from(L)); return d; };
const worlds = new WeakMap(); function world(q, lo, hi, k) { const key = q.matrixWorld.elements.join(), h = worlds.get(q); if (h && h.key === key) return h.w; const s = shape(q.geometry), P = new Float32Array(s.P.length), e = q.matrixWorld.elements; for (let i = 0; i < P.length; i += 3) { const x = s.P[i], y = s.P[i + 1], z = s.P[i + 2]; P[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } const w = new Tree(P, s.I); worlds.set(q, { key, w }); return w; }
const piece = (q, root) => { for (let p = q; p && p !== root; p = p.parent) if (p.userData && (p.userData.place || p.userData.spot)) return p.userData.place || p.userData.spot; for (let p = q; p && p !== root; p = p.parent) if (p.isBone) return "clothes on the " + p.name; return q.name || "worn"; };
