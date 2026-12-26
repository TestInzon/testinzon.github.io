// tests/feet.mjs — every foot stands on what lies there. (The owner, 26 Dec 2026: "1 foot is clipping through the cloud rug.
// How can we prevent this from happening moving forward? All this clipping". The character stood at the height of the bare floor,
// whatever lay on it.) In a real browser with the network off, all ten characters:
//  · on every rug, where they usually stand and where a big thing in the corner sends them: at rest, through every pose, and in
//    the show of a new rug: no point of a sole is under the rug's face, measured on the shape itself, and at rest none floats;
//  · on every seat: both feet lie on it, to be seen, not sunk into it.
// A new rug or seat in furnish3d.js is looked at by itself.
//   node tests/feet.mjs [koala,magpie]     TP_SAY=1 says every number
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), ARG = process.argv.slice(2);
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("feet: NOT RUN, no browser here. After a change to a rug, a seat or a pose, look at every character's feet close up."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url).split("?")[0]); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const ALL = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "magpie", "wallaby"], WHO = ARG[0] ? ARG[0].split(",") : ALL, VER = /house\.js(\?v=[\d.]+)/.exec(fs.readFileSync(path.join(root, "house.html"), "utf8"))[1];
async function some(list){
  const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 400000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] }), out = [];
  const p = await b.newPage(); await p.evaluateOnNewDocument(pretendFirebase); await p.goto(base + "/house.html", { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => window.TPShellsCore && window.TPGL, { timeout: 30000 });
  for (const av of list) try { out.push(...await p.evaluate(async (av, Q) => {
    const m = await import("/house3d.js" + Q), G3 = await import("/house-show3d.js" + Q), F = await import("/furnish3d.js" + Q).then(x => x.THINGS ? x : import("/furnish3d.js")), X = await import("/vendor/three-0.160.0.module.min.js"), res = [], down = new X.Vector3(0, -1, 0), ray = new X.Raycaster(), v = new X.Vector3();
    let now = 5000; const real = performance.now; performance.now = () => now;      // the show and the poses go by the clock: here it goes a step at a time
    try {
      const H = await m.open(document.createElement("canvas"), { id: av, still: true, lite: false, badges: 0 }); H.size(64, 48); await H.show({ ride: "motorbike", paint: "", look: {}, home: {}, at: "" }); const G = G3.stage(H); let t = 0; const go = s => { for (let i = 0; i < Math.ceil(s * 20); i++){ now += 50; t += .05; H.step(.05, t); } };
      const all = Object.entries(F.THINGS), rugs = all.filter(e => e[1].at === "rug").map(e => e[0]), seats = all.filter(e => e[1].at === "seat").map(e => e[0]), big = all.find(e => e[1].at === "corner")[0];
      /* how deep the lowest skin is in that thing (over nothing: over the bare floor), and how far above it */
      const feel = (place, pick) => { const s = H.stage(), w = s.who, P = w.mesh.geometry.attributes.position, h = s.things.here[place], L = []; s.S.updateMatrixWorld(true); h.inner.traverse(q => q.isMesh && !q.material.transparent && L.push(q)); let deep = -9, at = "", low = 9;
        for (const i of pick(w)){ w.mesh.getVertexPosition(i, v); v.applyMatrix4(w.mesh.matrixWorld); const y = v.y; ray.set(new X.Vector3(v.x, 3.2, v.z), down); const hit = ray.intersectObjects(L, false)[0], top = hit ? hit.point.y : 0; if (top - y > deep){ deep = top - y; at = [v.x, y, v.z].map(n => n.toFixed(2)).join(" "); } low = Math.min(low, y - top); } return { deep, low, at }; };
      const soles = w => { if (w.under) return w.under; const P = w.mesh.geometry.attributes.position, L = []; let y = 9; for (let i = 0; i < P.count; i++) y = Math.min(y, P.getY(i)); for (let i = 0; i < P.count; i++) if (P.getY(i) < y + .035) L.push(i); const k = Math.max(1, L.length / 90 | 0); return w.under = L.filter((x, n) => n % k === 0); };
      const say = (what, r, deep, low) => res.push({ what: av + ": " + what, deep: r.deep, low: r.low, at: r.at, bad: r.deep > deep || r.low > low });
      for (const rug of rugs) for (const corner of ["", big]){
        await H.show({ ride: "motorbike", paint: "", look: {}, home: { rug, corner }, at: "" }); go(1.2); let w = { deep: -9, low: -9 }; for (let i = 0; i < 6; i++){ go(.35); const r = feel("rug", soles); w = { deep: Math.max(w.deep, r.deep), low: Math.max(w.low, r.low), at: r.at }; } say(`stands on ${rug}${corner ? ", a step aside" : ""}`, w, .012, .03);
        if (rug !== rugs[0] || corner) { await H.show({ ride: "motorbike", paint: "", look: {}, home: { rug, corner }, at: "rug" }); go(1); say(`looked at close, on ${rug}`, feel("rug", soles), .012, .03); }
      }
      for (const rug of rugs){
        await H.show({ ride: "motorbike", paint: "", look: {}, home: { rug }, at: undefined, close: true }); go(.6);
        for (const k of new Set(G.choices())){ if (k === "wommy") continue;      // it digs itself through the floor
          G.pose(k); let w = { deep: -9, low: -9 }; for (let i = 0; i < 16; i++){ go(.15); const r = feel("rug", soles); if (r.deep > w.deep) w = { ...r, low: -9, at: r.at + " at " + ((i + 1) * .15).toFixed(2) + " s" }; } say(`pose ${k} on ${rug}`, w, .016, 9); G.stop(); go(.2); }
        await H.show({ ride: "motorbike", paint: "", look: {}, home: { rug }, at: "rug", fresh: rug }); G.show({ kind: "thing", place: "rug", big: 1 }); let w = { deep: -9, low: -9 }; for (let i = 0; i < 32; i++){ go(.15); if (!H.stage().who.root.visible) continue; const r = feel("rug", soles); if (r.deep > w.deep) w = { ...r, low: -9, at: r.at + " at " + ((i + 1) * .15).toFixed(2) + " s" }; } say(`new: jumps on ${rug}`, w, .03, 9); G.stop(); go(.2);
      }
      /* beside their car, with everything there: nobody stands in a beanbag, a clock or a table (the lowest metre, turned through every pose they hold there) */
      for (const seat of seats) for (const corner of ["", big]){ await H.show({ ride: "car", paint: "", look: {}, home: { seat, corner, table: "books" }, at: undefined }); go(1.2); const st = H.stage(), w = st.who, P = w.mesh.geometry.attributes.position, step = Math.max(1, P.count / 500 | 0); let n = 0, at = ""; st.S.updateMatrixWorld(true);
        const side = new X.Vector3(1, .0173, .0119).normalize(); for (const place of ["seat", "corner", "table"]){ const h = st.things.here[place]; if (!h) continue; const L = []; h.inner.traverse(q => { if (q.isMesh && !q.material.transparent){ q.material.side = X.DoubleSide; L.push(q); } });
          for (let i = 0; i < P.count; i += step){ w.mesh.getVertexPosition(i, v); v.applyMatrix4(w.mesh.matrixWorld); if (!h.box.containsPoint(v)) continue; ray.set(v.clone(), side); if (ray.intersectObjects(L, false).length % 2){ n++; at = h.name + " " + [v.x, v.y, v.z].map(q => q.toFixed(2)).join(" "); } } }
        res.push({ what: `${av}: beside the car, ${n} of 500 points in a thing, ${seat}${corner ? " and " + corner : ""}`, deep: 0, low: 0, at, bad: n > 3 }); }
      /* sitting: a cushion gives way, but both feet are seen, not only a toe of each */
      for (const seat of seats){ await H.show({ ride: "motorbike", paint: "", look: {}, home: { seat }, at: "seat" }); go(1.5); const w = H.stage().who, N = w.skeleton.bones.map(b => b.name), I = w.mesh.geometry.attributes.skinIndex, K = w.mesh.geometry.attributes.skinWeight;
        for (const k of ["L", "R"]){ const L = []; for (let i = 0; i < I.count; i++){ let n = 0; for (let j = 1; j < 4; j++) if (K.getComponent(i, j) > K.getComponent(i, n)) n = j; if (N[I.getComponent(i, n)] === "foot" + k) L.push(i); } if (!L.length) continue; const step = Math.max(1, L.length / 80 | 0), pick = L.filter((x, n) => n % step === 0); let out = 0; for (const i of pick) if (feel("seat", () => [i]).deep < .01) out++; const share = out / pick.length; res.push({ what: `${av}: foot ${k} on ${seat}, ${Math.round(share * 100)}% of it seen`, deep: 0, low: 0, at: "", bad: share < .35 }); } }
      G.end(); H.end();
    } finally { performance.now = real; }
    return res; }, av, VER)); } catch (e){ out.push({ what: av, bad: 1, at: String(e.message || e).slice(0, 300) }); }
  await b.close(); return out;
}
const res = (await Promise.all([0, 1, 2].map(n => some(WHO.filter((a, i) => i % 3 === n))))).flat(), bad = res.filter(r => r.bad), n = x => x === undefined ? "?" : (x * 100).toFixed(1); srv.close();
for (const r of process.env.TP_SAY ? res : bad) console.log(`  ${r.bad ? "\u2717" : "\u00b7"} ${r.what}: ${n(r.deep)} cm deep, ${n(r.low)} cm above, at ${r.at}`);
console.log(bad.length ? `feet: ${res.length} looked at, ${bad.length} failed, FAILED` : `feet: ${res.length} looked at, every foot stands on what lies there, passed`); process.exit(bad.length ? 1 : 0);
