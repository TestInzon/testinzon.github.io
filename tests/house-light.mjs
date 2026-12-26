// tests/house-light.mjs — nobody stands in the dark at their own party. (The owner, 26 Dec 2026, on a picture of the
// hang glider's show: "koda looks dark in the 3rd and 4th photos".) In a real browser with the network off: buys nothing,
// but plays My house's show for a colour, an accessory, all four vehicles and a car's new paint with all ten characters, stops it again
// and again and measures what was drawn: how bright the face is, beside the same face in the house on an ordinary day, and
// beside what stands around it. The character is found by drawing it once more alone, in white.
//   node tests/house-light.mjs [koala,magpie] [lite] [wide]     TP_SAY=1 says every figure, TP_KEEP=<folder> keeps the pictures
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), ARG = process.argv.slice(2), LITE = ARG.includes("lite"), WIDE = ARG.includes("wide");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("house-light: NOT RUN, no browser here. After a change to the show's light, look at a dark and a light character with every kind of purchase."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url).split("?")[0]); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const ALL = ["koala", "wombat", "kangaroo", "platypus", "turtle", "cockatoo", "magpie", "kookaburra", "dolphin", "wallaby"], WHO = (ARG.find(a => a.split(",").every(x => ALL.includes(x))) || ALL.join()).split(",");
const VER = /house\.js(\?v=[\d.]+)/.exec(fs.readFileSync(path.join(root, "house.html"), "utf8"))[1], KEEP = process.env.TP_KEEP; if (KEEP) fs.mkdirSync(KEEP, { recursive: true });
async function some(list){
  const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] }), out = [];
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 200))); await p.evaluateOnNewDocument(pretendFirebase);
  await p.goto(base + "/house.html", { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => window.TPShellsCore && window.TPGL, { timeout: 30000 });
  for (const av of list){
    try { out.push(await p.evaluate(async (av, LITE, WIDE, KEEP, Q) => {
      const m = await import("/house3d.js" + Q), g = await import("/house-show3d.js" + Q), X = await import("/vendor/three-0.160.0.module.min.js");
      const [w, h] = WIDE ? [360, 200] : [180, 300], cv = document.createElement("canvas"), H = await m.open(cv, { id: av, still: true, lite: LITE, badges: 3 }); H.size(w, h);
      const two = document.createElement("canvas"); two.width = w; two.height = h; const x = two.getContext("2d", { willReadFrequently: true }), grab = () => { x.drawImage(cv, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
      const white = new X.MeshBasicMaterial({ color: "#ffffff", side: X.DoubleSide }), v = new X.Vector3();
      const cut = (S, C, R, o) => { const L = []; o.traverse(q => { if (q.isMesh && !q.layers.isEnabled(3)){ q.layers.enable(3); L.push(q); } }); const bg = S.background, sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; S.background = new X.Color("#000000"); S.overrideMaterial = white; C.layers.set(3); R.render(S, C); const d = grab(); C.layers.set(0); S.overrideMaterial = null; S.background = bg; R.shadowMap.autoUpdate = sh; L.forEach(q => q.layers.disable(3)); return d; };
      const look = () => { H.draw(); const s = H.stage(), { S, C, R, who, car } = s, a = Uint8ClampedArray.from(grab()), pic = KEEP ? two.toDataURL("image/jpeg", .9) : "", me = Uint8ClampedArray.from(cut(S, C, R, who.root)), it = s.spin ? Uint8ClampedArray.from(cut(S, C, R, car.g)) : me;
        v.set(0, .32, .1).applyMatrix4(who.bones.head.matrixWorld); const far = v.distanceTo(C.position); v.project(C); const cx = (v.x + 1) / 2 * w, cy = (1 - v.y) / 2 * h, r = .56 / (far * Math.tan(C.fov * Math.PI / 360)) * h / 2;
        let f = 0, fn = 0, b = 0, bn = 0, burnt = 0, all = 0;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){ const k = (j * w + i) * 4, y = .299 * a[k] + .587 * a[k + 1] + .114 * a[k + 2], d = Math.hypot(i - cx, j - cy) / r; if (it[k] < 128){ all++; if (a[k] > 248 && a[k + 1] > 248 && a[k + 2] > 225) burnt++; } if (d < 1 && me[k] > 128){ f += y; fn++; } else if (d < 2.6 && it[k] < 128){ b += y; bn++; } }
        const to = new X.Vector3(0, 0, 1).applyQuaternion(who.bones.head.getWorldQuaternion(new X.Quaternion())), eye = C.position.clone().sub(new X.Vector3().setFromMatrixPosition(who.bones.head.matrixWorld)).normalize();
        let side = 0; for (let j = 0; j < h; j++) for (const i of [0, w - 1]) if (me[(j * w + i) * 4] > 128 && Math.hypot(i - cx, j - cy) < r) side++; let over = 0; for (let i = 0; i < w; i++) if (me[i * 4] > 128 && Math.hypot(i - cx, cy) < r) over++;
        // what stands out in the garden must not come between: a post hid the face, and the light alone nearly let it pass (v2.561.0)
        const out = S.getObjectByName("outside"), ray = new X.Raycaster(); let hid = 0; if (out) for (const [i, j] of [[0, 0], [-.7, 0], [.7, 0], [0, .7], [0, -.7], [-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]]){ ray.setFromCamera(new X.Vector2((cx + i * r) / w * 2 - 1, 1 - (cy + j * r) / h * 2), C); ray.far = far - .5; if (ray.intersectObjects(out.children.filter(q => q.name !== "grass" || q.visible), false).length) hid++; }
        return { hid, side: Math.max(side, over) / (2 * r), away: to.dot(eye) < .35, face: fn ? f / fn : 0, n: fn, round: bn ? b / bn : 0, burnt: all ? burnt / all : 0, pic }; };
      const P = TPShellsCore.pieces(av), acc = P.find(q => q !== "own"), col = (TPShellsCore.COLS[av] || []).find(Boolean), r = { av, kinds: {} };
      for (const kind of ["col", "acc", "skateboard", "hoverboard", "motorbike", "glider", "car"]){      // a car is there already: its new thing is its paint
        const ride = kind === "car" || kind.length > 3, W = g.WHEN[ride ? "ride" : kind], lk = kind === "col" ? { col: "c-" + av + "-" + col } : kind === "acc" ? { acc: { ["a-" + av + "-" + acc]: "own" } } : {};
        await H.show({ ride: ride ? kind : "car", paint: kind === "car" ? TPShellsCore.PAINTS.sunshine : "", look: lk, close: !ride }); for (let i = 0; i < 20; i++) H.step(.05, i * .05); const day = look();
        const G = g.stage(H), big = { glider: 3, motorbike: 2 }[kind] || 1; G.show({ kind: ride ? "ride" : kind, col: "#f7c531", piece: kind === "acc" ? { i: 0 } : null, big }); const L = []; let t = 0;
        for (const at of [ride ? null : W.land * .6, W.land + .1, W.land + .35, ...Array.from({ length: 20 }, (_, i) => W.land + .7 + i * (KEEP ? .35 : .7))].filter(q => q !== null && q < W.end - .05)){ while (t < at){ t = Math.min(at, t + .09); G.at(t); H.step(.045, 1 + t); H.step(.045, 1 + t); } L.push({ t: +(at - W.land).toFixed(2), ...look() }); }
        G.stop(); G.end(); for (let i = 0; i < 20; i++) H.step(.05, 9 + i * .05); r.kinds[kind] = { day, L, back: look() }; }
      H.end(); return r; }, av, LITE, WIDE, !!KEEP, VER)); } catch (e){ out.push({ av, err: String(e.message || e).slice(0, 300) }); } }
  if (p.errs.length) out.push({ av: list.join(), err: p.errs[0] }); await b.close(); return out;
}
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + ": " + x); };
const parts = [[], [], []]; WHO.forEach((a, i) => parts[i % 3].push(a)); const n0 = v => Math.round(v);
for (const r of (await Promise.all(parts.filter(l => l.length).map(some))).flat()){
  if (r.err){ check(r.av + " can be drawn", false, r.err); continue; }
  for (const [kind, k] of Object.entries(r.kinds)){ const say = [];
    for (const q of k.L){ if (q.away){ say.push(q.t + ': turned away'); continue; } const as = q.face / k.day.face, where = `${r.av}, ${kind}, ${q.t}s after the light comes on`;
      say.push(`${q.t}: ${n0(q.face)} (x${as.toFixed(2)}) round ${n0(q.round)} burnt ${Math.round(q.burnt * 100)}%`);
      if (KEEP) fs.writeFileSync(path.join(KEEP, `${r.av}_${kind}_${String(k.L.indexOf(q)).padStart(2, "0")}.jpg`), Buffer.from(q.pic.split(",")[1], "base64"));
      if (q.t < 0){ check(where + ": waiting in the dark, its face can be seen", as > .42, `x${as.toFixed(2)} of an ordinary day`); continue; }
      check(where + ": its face is as bright as on an ordinary day", as > .93 || q.face > 160, `x${as.toFixed(2)}, ${n0(q.face)} beside ${n0(k.day.face)}`);
      const burst = q.t < .5 || kind.length > 2 && q.t > 3.4 && q.t < 4; check(where + ": what stands round it doesn't outshine it", q.round < Math.max(q.face * (burst ? 1.18 : 1.12), burst ? 150 : 140), `${n0(q.round)} round a face of ${n0(q.face)}`);
      check(where + ": nothing stands before its face", !q.hid, `${q.hid} of 9 places`);
      check(where + ": its face isn't cut off at the edge", q.side < .4, `${Math.round(q.side * 100)}% of its height`);
      check(where + ": nothing is burnt out to white", q.burnt < (q.t < .5 ? .06 : .03), `${Math.round(q.burnt * 100)}% of the picture`); }
    check(`${r.av}, ${kind}: afterwards the house is as light as before`, Math.abs(k.back.face - k.day.face) < 4 && Math.abs(k.back.round - k.day.round) < 6, [k.day.face, k.back.face, k.day.round, k.back.round].map(n0).join(" "));
    if (KEEP) fs.writeFileSync(path.join(KEEP, `${r.av}_${kind}_day.jpg`), Buffer.from(k.day.pic.split(",")[1], "base64"));
    if (process.env.TP_SAY) console.log(r.av, kind, "day", n0(k.day.face), "|", say.join(" | ")); } }
bad.slice(0, process.env.TP_SAY ? 60 : 12).forEach(x => console.log("  " + x));
console.log(bad.length ? `house-light: ${pass} passed, ${bad.length} failed, FAILED` : `house-light: ${pass} checks, every face is well lit in its show, passed`);
srv.close(); process.exit(bad.length ? 1 : 0);
