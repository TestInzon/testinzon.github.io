// tests/furnish-fit.mjs — no furnishing cuts into a home, or into another furnishing. (Seen on a picture of nine garages,
// 26 Dec 2026: Roo's ropes ran through the alarm clock; measured, the bathtub and the beanbag stood in the wall of seven homes.)
// In a real browser with the network off: furnishes every home with all eighteen things in four sets, then sends every edge
// of the room and of the other things against the faces of each thing, and of each thing against the room's. A usual place may only be
// moved in furnish3d.js (SPOTS, HOMES). Then as somebody would arrange it (v2.558.0): twelve things let go anywhere, by chance, as often as
// it takes until room-map.js says that they fit, three garages for each home, read back from the line an account keeps.
//   node tests/furnish-fit.mjs [koala,magpie]
//   TP_ROOM="cloud beanbag.-271.30.43" node tests/furnish-fit.mjs koala     one saved garage, as in users/<uid>/house/rooms
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), ARG = process.argv.slice(2);
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("furnish-fit: NOT RUN, no browser here. After moving a furnishing or changing a home, look at every place close up."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url).split("?")[0]); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const ALL = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "magpie", "wallaby"], WHO = ARG[0] ? ARG[0].split(",") : ALL;
const VER = /house\.js(\?v=[\d.]+)/.exec(fs.readFileSync(path.join(root, "house.html"), "utf8"))[1];
async function some(list){
  const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] }), out = [];
  const p = await b.newPage(); await p.evaluateOnNewDocument(pretendFirebase); await p.goto(base + "/house.html", { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => window.TPShellsCore && window.TPGL, { timeout: 30000 });
  for (const av of list) try { out.push(await p.evaluate(async (av, Q, ONE) => {
    const m = await import("/house3d.js" + Q), F = await import("/furnish3d.js" + Q).catch(() => null) || await import("/furnish3d.js"), X = await import("/vendor/three-0.160.0.module.min.js"), V = () => new X.Vector3();
    const by = {}; for (const [k, t] of Object.entries(F.THINGS)) (by[t.at] = by[t.at] || []).push(k); const most = Math.max(...Object.values(by).map(l => l.length)), found = []; let pairs = 0;
    const H = await m.open(document.createElement("canvas"), { id: av, still: true, lite: true, badges: 5 }); H.size(64, 48);
    const C = window.TPShellsCore, sets = [], all = Object.keys(F.THINGS); let seed = 7 + av.length * 31 + av.charCodeAt(1); const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    if (ONE) sets.push(C.parseRoom(ONE)); else {
      for (let n = 0; n < most; n++) sets.push(Object.values(by).map(l => [l[n % l.length]]));
      for (let n = 0; n < 3; n++){ const names = [...all].sort(() => rnd() - .5).slice(0, 12), L = []; await H.show({ ride: "car", paint: "", look: {}, home: [], at: "" }); const T = H.stage().things; await Promise.all(names.map(F.thing));
        for (const k of names){ const m = await F.thing(k), kind = F.KIND[F.THINGS[k].at], here = Object.values(T.here), B = T.one(here); let p = null; for (let i = 0; i < 400 && !p; i++) p = T.put(k, m, /wall|garland/.test(kind) ? { w: rnd() * 3 | 0, a: rnd() * 7 - 3.5, y: .5 + rnd() * 3 } : { x: rnd() * 7.4 - 3.7, z: rnd() * 5.2 - 2.9, q: rnd() * 6.28, y: kind === "lamp" ? 3.22 : kind === "rug" ? .004 : 0 }, here, B, 0); if (p){ L.push([k, ...p.at]); await H.show({ ride: "car", paint: "", look: {}, home: L.slice(), at: "" }); } }
        const line = C.sayRoom(L); if (line.length > 480) found.push("a full garage takes " + line.length + " letters"); if (L.length < (/koala|wallaby|wombat/.test(av) ? 4 : 7)) found.push("only " + L.length + " of 12 found a place"); sets.push(C.parseRoom(line)); sets.at(-1).line = line; } }
    for (const home of sets){ await H.show({ ride: "car", paint: "", look: {}, home: [], at: "" });
      await H.show({ ride: "car", paint: "", look: {}, home, at: "" }); for (let i = 0; i < 3; i++) H.step(.05, i * .05); const s = H.stage(); s.S.updateMatrixWorld(true); const say = home.line || ONE ? " in " + (home.line || ONE) : ""; if (say && C.sayRoom(home) !== C.sayRoom(Object.values(s.things.here).map(t => t.at ? [t.name, ...t.at] : [t.name])).split(" ").sort((a, b) => home.findIndex(e => a.startsWith(e[0])) - home.findIndex(e => b.startsWith(e[0]))).join(" ")) found.push("read back, it stands elsewhere: " + Object.values(s.things.here).map(t => [t.name, ...(t.at || [])].join(".")).join(" ") + say);
      const seen = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }, solid = o => { const L = []; o.traverse(q => { if (q.isMesh && !q.material.transparent && seen(q)){ q.material.side = X.DoubleSide; L.push(q); } }); return L; };
      const view = q => q.geometry.parameters && q.geometry.parameters.widthSegments === 3, inCar = q => { for (; q; q = q.parent) if (q === s.car.g) return true; return false; };
      const room = solid(s.room.group).filter(q => !view(q) && !inCar(q)), T = Object.values(s.things.here).map(t => ({ name: t.name, place: t.place, L: solid(t.inner) })), ray = new X.Raycaster(), a = V(), b = V(), d = V(), bb = new X.Box3();
      const cuts = (one, many) => { const box = new X.Box3(); for (const q of many) box.expandByObject(q); let c = 0, at = ""; const P = one.geometry.attributes.position, I = one.geometry.index, had = new Set(), N = I ? I.count : P.count;
        for (let i = 0; i < N; i += 3) for (let k = 0; k < 3; k++){ const x = I ? I.getX(i + k) : i + k, y = I ? I.getX(i + (k + 1) % 3) : i + (k + 1) % 3, key = Math.min(x, y) * 65536 + Math.max(x, y); if (had.has(key)) continue; had.add(key);
          a.fromBufferAttribute(P, x).applyMatrix4(one.matrixWorld); b.fromBufferAttribute(P, y).applyMatrix4(one.matrixWorld); bb.makeEmpty().expandByPoint(a).expandByPoint(b); if (!bb.intersectsBox(box)) continue; const l = a.distanceTo(b); if (l < 1e-4) continue;
          ray.set(a, d.copy(b).sub(a).normalize()); ray.near = 0; ray.far = l; if (!ray.ray.intersectsBox(box)) continue; const h = ray.intersectObjects(many, false)[0]; if (h && h.point.y > .035){ c++; at = h.point.toArray().map(v => v.toFixed(2)).join(" "); } }
        return [c, at]; };
      /* the room's faces near a thing, for the thing's own edges */
      const close = box => { const out = []; for (const q of room){ const P = q.geometry.attributes.position, I = q.geometry.index, L = [], v = [V(), V(), V()], bb = new X.Box3(); for (let i = 0, N = I ? I.count : P.count; i < N; i += 3){ bb.makeEmpty(); for (let k = 0; k < 3; k++) bb.expandByPoint(v[k].fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(q.matrixWorld)); if (bb.intersectsBox(box)) for (const u of v) L.push(u.x, u.y, u.z); } if (L.length){ const g = new X.BufferGeometry(); g.setAttribute("position", new X.Float32BufferAttribute(L, 3)); const e = new X.Mesh(g, new X.MeshBasicMaterial({ side: X.DoubleSide })); e.updateMatrixWorld(true); out.push(e); } } return out; };
      T.forEach((t, i) => { let c = 0, w = ""; for (const q of room){ const r = cuts(q, t.L); if (r[0]){ c += r[0]; w = (q.name || "room") + " at " + r[1]; } } const N = close(new X.Box3().setFromObject(s.things.here[t.name].inner)); if (N.length) for (const q of t.L){ const r = cuts(q, N); c += r[0]; if (r[0]) w = r[1] + ", its own edge"; } pairs++; if (c > 2) found.push(`${t.name} cuts into the home ${c} times, ${w}${say}`);
        T.forEach((u, j) => { if (j <= i || t.place === "rug" || u.place === "rug") return; let c = 0, w = ""; for (const q of u.L){ const r = cuts(q, t.L); c += r[0]; w = r[1] || w; } pairs++; if (c) found.push(`${t.name} and ${u.name} cut into each other ${c} times, at ${w}${say}`); }); });      // what stands on a rug may press into it
    }
    H.end(); return { av, pairs, found }; }, av, VER, process.env.TP_ROOM || "")); } catch (e){ out.push({ av, pairs: 0, found: [String(e.message || e).slice(0, 200)] }); }
  await b.close(); return out;
}
const parts = [[], [], []]; WHO.forEach((a, i) => parts[i % 3].push(a)); let pairs = 0; const bad = [];
for (const r of (await Promise.all(parts.filter(l => l.length).map(some))).flat()){ pairs += r.pairs; for (const f of r.found) bad.push(r.av + ": " + f); }
srv.close(); for (const b of bad) console.log("  \u2717 " + b);
console.log(bad.length ? `furnish-fit: ${pairs} looked at, ${bad.length} failed, FAILED` : `furnish-fit: ${pairs} looked at, nothing cuts into anything, passed`); process.exit(bad.length ? 1 : 0);
