// tests/own-colour.mjs — what a character always wears has its colour, in every colour it comes in, for all ten, near and far away (light).
// 28 Dec 2026: the skin under Sunny's scarf was evened out, and the scarf went with it: pale as the feathers for everybody (v2.653.0). Three of
// the ten pieces are painted on the same picture as the skin (Wommy's leaf, Lumi's flower, Sunny's scarf), so whoever touches a skin can lose one.
// Each is drawn with its piece and without, in a real browser: what differs is the piece, and enough of it must have the colour the shop shows.
//   node tests/own-colour.mjs     Needs a browser, as tests/center.mjs does.   SHOTS=dir keeps the pictures.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), shots = process.env.SHOTS, bad = []; let pass = 0;
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("own-colour: NOT RUN, no browser here. After a change to a character's skin (characters3d/*.webp), look at what it always wears, in every colour."); process.exit(0); }
createRequire(import.meta.url)(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, IDS = Object.keys(C.COLS);
const own = Function("return " + /var OWN = (\{[\s\S]*?\});/.exec(fs.readFileSync(path.join(root, "house.js"), "utf8"))[1])().own, DYES = Function("return " + /DYES = (\{[^}]*\})/.exec(fs.readFileSync(path.join(root, "characters3d-own.js"), "utf8"))[1])();
const T = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/own.html"){ r.writeHead(200, { "content-type": "text/html" }); return r.end("<!doctype html><title>own</title>"); } const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 400000, args: ["--no-sandbox", "--no-proxy-server", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage(); await p.goto(base + "/own.html"); const jobs = IDS.flatMap(id => ["", ...C.COLS[id]].map(c => ({ id, c, hex: c ? DYES[c] : own[id] })));
for (const light of [false, true]) for (const id of IDS){
  const L = jobs.filter(j => j.id === id), R = await p.evaluate(async (id, L, light) => {
    const T = await import("./vendor/three-0.160.0.module.min.js"), { loadCharacter } = await import("./characters3d.js"), N = 300;
    const R = window.__r = window.__r || new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(N, N); R.setClearColor("#ffffff"); const S = new T.Scene(); S.add(new T.HemisphereLight("#ffffff", "#c4bcbc", 2.4)); const key = new T.DirectionalLight("#ffffff", 1.2); key.position.set(-2, 5, 6); S.add(key);
    const draw = async look => { const c = await loadCharacter(id, { detail: light ? "light" : "full", fur: false, seed: "x", look }); S.add(c.root); c.pose("stand", { instant: 1 }); for (let i = 0; i < 8; i++) c.update(.05, 1.5); const top = c.info.height || 2, cam = new T.PerspectiveCamera(12, 1, .5, 40); cam.position.set(.6, top * .72 + 1.4, 11); cam.lookAt(0, top * .72, 0); R.render(S, cam);
      const g = document.createElement("canvas"); g.width = g.height = N; const x = g.getContext("2d"); x.drawImage(R.domElement, 0, 0); const d = x.getImageData(0, 0, N, N).data, url = g.toDataURL(); c.root.removeFromParent(); c.dispose(); return { d, url }; };
    const none = (await draw({ off: id })).d, out = []; for (const j of L){ const w = await draw(j.c ? { col: "c-" + id + "-" + j.c } : {}), h = new T.Color(j.hex).convertLinearToSRGB(), want = [h.r, h.g, h.b], top = Math.max(...want), low = Math.min(...want); let n = 0, k = 0;
      // the same colour whatever the light on it: how the three parts stand to the strongest of them
      for (let i = 0; i < none.length; i += 4){ if (Math.abs(w.d[i] - none[i]) + Math.abs(w.d[i + 1] - none[i + 1]) + Math.abs(w.d[i + 2] - none[i + 2]) < 40) continue; n++; const q = [w.d[i], w.d[i + 1], w.d[i + 2]], m = Math.max(...q, 1); if (Math.max(...want.map((v, j) => Math.abs(v / top - q[j] / m))) < .24) k++; } out.push({ c: j.c, hex: j.hex, n, share: +(k / (n || 1)).toFixed(2), url: w.url }); }
    return out; }, id, L, light);
  for (const r of R){ const say = `${id}${light ? ", light" : ""}: ${r.c || "its own colour"}`, ok = r.n > 120 && r.share > .3; if (ok) pass++; else bad.push(`${say} doesn't show (${r.hex}): ${r.n} dots of it, ${Math.round(r.share * 100)}% in that colour`); if (process.env.TP_SAY) console.log(say, r.hex, r.n, r.share); if (shots) fs.writeFileSync(path.join(shots, `${id}-${r.c || "own"}${light ? "-light" : ""}.png`), Buffer.from(r.url.split(",")[1], "base64")); }
}
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  own-colour: " + x)); console.log(`own-colour: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
