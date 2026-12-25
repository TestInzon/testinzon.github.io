// tools/clip.mjs — measures where a 3D character runs into itself, what it wears or what it rides.
// Every pose, at many moments of its movement, with every face, every accessory and every pair of accessories, and seated on every
// vehicle: how deep a hand, an arm or a piece sits inside another part, in hundredths of the character's height (about 2 tall = 200).
//   node tools/clip.mjs [character ...] [--deep 4] [--json file]      Needs a browser, as tests/center.mjs does (TP_BROWSER).
// It names the character, the moment, the two parts and the depth, the deepest first. Two parts that grow out of each other are not compared.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), arg = process.argv.slice(2), opt = k => arg.includes(k) ? arg[arg.indexOf(k) + 1] : null, DEEP = +(opt("--deep") || 4);
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer){ console.log("clip: NOT RUN, no browser here."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/clip"){ r.writeHead(200, { "content-type": "text/html" }); return r.end("<!doctype html>"); } const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f));
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 1800000, args: ["--no-sandbox", "--no-proxy-server"] }), p = await b.newPage();
p.on("pageerror", e => console.log("page:", e.message.slice(0, 300))); await p.goto("http://127.0.0.1:" + srv.address().port + "/clip");
await p.evaluate(async () => {
  const T = await import("/vendor/three-0.160.0.module.min.js"), C3 = await import("/characters3d.js"); const S = await import("/characters3d-more.js?v=1").catch(() => null);
  const PART = n => /^(hand|fingers|index|thumb)/.test(n) ? "hand" + n.slice(-1) : /^(arm|fore|fan)/.test(n) ? "arm" + n.slice(-1) : /^(leg|foot)/.test(n) ? "leg" + n.slice(-1) : /^(head|jaw|ear|crest)/.test(n) ? "head" : /^tail/.test(n) ? "tail" : "body";
  const v = new T.Vector3(), n = new T.Vector3(), m = new T.Matrix4(), nm = new T.Matrix3();
  /* all points of a part, with the way the surface faces there */
  function skin(c){
    const g = c.mesh.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, B = c.skeleton.bones, out = {}; c.root.updateMatrixWorld(true); c.skeleton.update();
    const used = c.used || (c.used = (() => { const u = new Uint8Array(P.count); for (const i of g.index.array) u[i] = 1; return u; })());
    const M = B.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, c.skeleton.boneInverses[i]));
    for (let i = 0; i < P.count; i++){ if (!used[i]) continue; let k = 0, w = -1; const e = m.elements; e.fill(0); for (let q = 0; q < 4; q++){ const x = W.getComponent(i, q), j = I.getComponent(i, q); if (x > w){ w = x; k = j; } if (x) for (let z = 0; z < 16; z++) e[z] += M[j].elements[z] * x; }
      v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(c.mesh.bindMatrix).applyMatrix4(m); n.set(N.getX(i), N.getY(i), N.getZ(i)).transformDirection(m); const o = out[PART(B[k].name)] || (out[PART(B[k].name)] = []); o.push(v.x, v.y, v.z, n.x, n.y, n.z); }
    return out; }
  /* any other thing, dense enough that a flat board counts as well */
  function solid(root){ const o = []; root.updateMatrixWorld(true); const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), f = new T.Vector3();
    root.traverseVisible(q => { if (!q.isMesh || q.isSkinnedMesh || q.material.transparent) return; const P = q.geometry.attributes.position, I = q.geometry.index, k = I ? I.count : P.count, at = (i, t) => t.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(q.matrixWorld);
      for (let i = 0; i + 2 < k; i += 3){ at(i, a); at(i + 1, b); at(i + 2, c); f.copy(b).sub(a).cross(v.copy(c).sub(a)); if (f.lengthSq() < 1e-14) continue; f.normalize(); const s = Math.min(14, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / .05));
        for (let x = 0; x <= s; x++) for (let y = 0; x + y <= s; y++){ v.set(0, 0, 0).addScaledVector(a, x / s).addScaledVector(b, y / s).addScaledVector(c, 1 - (x + y) / s); o.push(v.x, v.y, v.z, f.x, f.y, f.z); } } }); return o; }
  const cell = .125, key = (x, y, z) => ((x + 512) << 20) | ((y + 512) << 10) | (z + 512);
  function grid(A){ const g = new Map(); for (let i = 0; i < A.length; i += 6){ const k = key(Math.floor(A[i] / cell), Math.floor(A[i + 1] / cell), Math.floor(A[i + 2] / cell)); let l = g.get(k); if (!l) g.set(k, l = []); l.push(i); } return g; }
  /* the deepest point of A inside B: behind B's surface at the nearest place of it, and facing the other way there */
  function deep(A, B, G){ let best = 0, at = null, many = 0; for (let i = 0; i < A.length; i += 6){ const x = A[i], y = A[i + 1], z = A[i + 2], a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell); let d = .06, j = -1; for (let p = -2; p < 3; p++) for (let q = -2; q < 3; q++) for (let r = -2; r < 3; r++){ const l = G.get(key(a + p, b + q, c + r)); if (l) for (const k of l){ const s = (B[k] - x) ** 2 + (B[k + 1] - y) ** 2 + (B[k + 2] - z) ** 2; if (s < d){ d = s; j = k; } } }
      if (j < 0) continue; const h = (x - B[j]) * B[j + 3] + (y - B[j + 1]) * B[j + 4] + (z - B[j + 2]) * B[j + 5]; if (h < -.012 && -h > Math.sqrt(d) * .55){ many++; if (-h > best){ best = -h; at = [x, y, z].map(q => +q.toFixed(2)); } } } return { d: Math.round(best * 100), at, many }; }
  /* parts that touch by nature */
  const near = (a, b) => { const s = a < b ? a + "|" + b : b + "|" + a, side = x => x.slice(-1); if (/^(arm|hand)/.test(a) && /^(arm|hand)/.test(b) && side(a) === side(b)) return true; return /^(arm[LR]\|body|body\|leg[LR]|body\|head|body\|tail|leg[LR]\|tail|legL\|legR)$/.test(s); };
  window.measure = async (id, DEEP) => {
    const ID = Object.keys(C3.AVATAR_TO_CHARACTER).find(k => C3.AVATAR_TO_CHARACTER[k] === id), acc = S ? Object.keys(S.PIECES).filter(k => k.startsWith(ID + "-")).map(k => "a-" + k) : [], out = new Map();
    const note = (where, a, b, r) => { if (r.d < DEEP || r.many < 3) return; const k = where + "|" + a + "|" + b, o = out.get(k); if (!o || o.d < r.d) out.set(k, { id, where, a, b, d: r.d, at: r.at }); };
    const looks = [{ n: "own piece", look: {} }, ...acc.map(k => ({ n: k.split("-")[2], look: { acc: { [k]: "own" } } }))]; if (acc.length > 1) looks.push({ n: acc.map(k => k.split("-")[2]).join(" + "), look: { acc: Object.fromEntries(acc.map(k => [k, "own"])) } });
    for (const L of looks){ const c = await C3.loadCharacter(id, { detail: "full", seed: "x", look: L.look, fur: false }), scene = new T.Scene(); scene.add(c.root); const pieces = [c.own, ...c.acc].filter(Boolean);
      for (const pose of Object.keys(C3.POSES)) for (const face of ["laughing", "worried"]) { c.pose(pose, { instant: true }); c.express(face, { instant: true }); c.animW = 1; c.animOld = c.anim;
        for (let k = 0; k < (c.anim ? 14 : 2); k++){ const t = 3 + k * .137; c.poseAt = 0; c.update(.2, t); const P = skin(c), G = {}; for (const a in P) G[a] = grid(P[a]);
          if (L === looks[0]) for (const a in P) for (const q in P) if (a < q && !near(a, q)) { const r1 = deep(P[a], P[q], G[q]), r2 = deep(P[q], P[a], G[a]); note(pose, a, q, r1.d > r2.d ? r1 : r2); }
          pieces.forEach(w => { const A = solid(w); if (!A.length) return; const nm = w === c.own ? "own piece" : L.n; for (const a in P) if (/^(hand|arm)/.test(a)) { note(pose, nm, a, deep(A, P[a], G[a])); /* a thin piece has no inside: only its points inside the arm count */ } }); } }
      c.dispose(); }
    return [...out.values()].sort((a, b) => b.d - a.d); };
});
const ids = arg.filter(a => !a.startsWith("--") && !/^\d+$/.test(a) && a !== opt("--json")), all = [];
for (const id of ids.length ? ids : ["finn", "wommy", "lumi", "koki", "koda", "paddy", "kiki", "roo", "wally", "maggie"]){ const t = Date.now(), l = await p.evaluate((i, d) => measure(i, d), id, DEEP); all.push(...l); console.log("\n" + id + ": " + l.length + " places deeper than " + DEEP + " (" + Math.round((Date.now() - t) / 1000) + " s)"); l.slice(0, 14).forEach(x => console.log("  " + String(x.d).padStart(3) + "  " + x.where + ": " + x.a + " in " + x.b + "  at " + x.at)); }
if (opt("--json")) fs.writeFileSync(opt("--json"), JSON.stringify(all, null, 1)); await b.close(); srv.close();
