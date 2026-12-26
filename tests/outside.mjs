// tests/outside.mjs — no home ends before the window does, and whoever lives there looks at you. (The owner, 26 Dec 2026, on two
// pictures from a phone opened wide: "On tall screens the garage seems to partly show nothing there see at the bottom?", "Wow
// wommys place looks very not filled"; and: "should the avatar be looking forward at the user instead of in another direction?")
// In a real browser with the network off: all ten homes with every vehicle, in ten windows from a small phone to a tower and a
// wide one, drawn once over a colour that is in no picture, so that the smallest hole shows.
//   node tests/outside.mjs [wombat,koala]     TP_SAY=1 says every figure, TP_KEEP=<folder> keeps the pictures
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), ARG = process.argv.slice(2);
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("outside: NOT RUN, no browser here. After a change to the garage's camera or to what lies round a home, look at every home in a tall, a wide and a small window."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url).split("?")[0]); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const ALL = ["koala", "wombat", "kangaroo", "platypus", "turtle", "cockatoo", "magpie", "kookaburra", "dolphin", "wallaby"], WHO = (ARG.find(a => a.split(",").every(x => ALL.includes(x))) || ALL.join()).split(",");
const VER = /house\.js(\?v=[\d.]+)/.exec(fs.readFileSync(path.join(root, "house.html"), "utf8"))[1], KEEP = process.env.TP_KEEP; if (KEEP) fs.mkdirSync(KEEP, { recursive: true });
// the windows, with the part of each that nothing lies over: Home beside its page, Home above it, My house with its shop at the side or below, and all of it
const SHAPES = { small: [320, 568, 0, 58, 0, 326], phone: [412, 915, 0, 58, 0, 480], fold: [704, 829, 0, 58, 402, 64], foldtall: [884, 1104, 0, 58, 456, 64], tablet: [1000, 1400, 0, 58, 0, 700], tower: [1440, 3000, 0, 58, 0, 1400], towerfull: [1440, 3000, 0, 58, 0, 64], laptop: [1280, 720, 0, 58, 564, 64], wide: [2560, 1080, 0, 58, 1100, 64], full: [1920, 1080, 0, 58, 0, 64] };
async function some(list){
  const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] }), out = [];
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 200))); await p.evaluateOnNewDocument(pretendFirebase);
  await p.goto(base + "/house.html", { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => window.TPShellsCore && window.TPGL, { timeout: 30000 });
  for (const av of list) try { out.push(...await p.evaluate(async (av, SHAPES, KEEP, Q) => {
    const m = await import("/house3d.js" + Q), X = await import("/vendor/three-0.160.0.module.min.js"), cv = document.createElement("canvas"), H = await m.open(cv, { id: av, still: true, calm: true, badges: 3 }), L = [], v = new X.Vector3();
    for (const ride of ["motorbike", "glider", "skateboard", "hoverboard", "car"]) for (const name in SHAPES){
      const [w, h, l, t, r, b] = SHAPES[name], k = Math.min(1, 420 / Math.max(w, h)), W = Math.round(w * k), HH = Math.round(h * k), two = document.createElement("canvas"); if (ride !== "motorbike" && !/fold$|tower$|full$/.test(name)) continue;
      H.size(W, HH, { l: l * k, t: t * k, r: r * k, b: b * k }); await H.show({ ride, look: {}, home: {} }); for (let i = 0; i < 12; i++) H.step(.05, 1 + i * .05);
      const s = H.stage(), { S, C, R, who } = s, x = (two.width = W, two.height = HH, two.getContext("2d", { willReadFrequently: true })), grab = () => { x.drawImage(cv, 0, 0, W, HH); return x.getImageData(0, 0, W, HH).data; };
      // where nothing at all is drawn, a colour that is in no picture shows through
      const bg = S.background; S.background = new X.Color("#ff00ff"); H.draw(); let d = grab(), none = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && d[i + 1] < 40 && d[i + 2] > 235) none++; S.background = bg; H.draw(); d = grab(); const pic = KEEP ? two.toDataURL("image/jpeg", .9) : "";
      // one flat colour: a band across the window in which hardly anything differs from what is beside it (the brown field in the owner's picture)
      let flat = 0, run = 0; const y0 = Math.round(HH * .55); for (let y = y0; y < HH; y++){ let sum = 0, up = 0; for (let i = 1; i < W; i++){ const a = (y * W + i) * 4, b = a - W * 4; sum += Math.abs(d[a] - d[a - 4]) + Math.abs(d[a + 1] - d[a - 3]); up += Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]); } if (sum / W < .25 && up / W < 1.2) flat = Math.max(flat, ++run); else run = 0; }
      // and the ground is never black: a cloth painted with its face down was (Maggie's carpet)
      let black = 0, all_ = 0; for (let y = Math.round(HH * .78); y < HH; y++) for (let i = 0; i < W; i++){ const a = (y * W + i) * 4; all_++; if (d[a] + d[a + 1] + d[a + 2] < 48) black++; } black /= all_;
      // whoever stands there: how large and where in the free part, and whether they look at whoever looks in
      let top = 9, low = -9, left = 9, right = -9; const P = who.mesh.geometry.attributes.position; who.root.updateMatrixWorld(true); for (let i = 0; i < P.count; i += 23){ who.mesh.getVertexPosition(i, v); v.applyMatrix4(who.mesh.matrixWorld).project(C); const X_ = ((v.x + 1) / 2 * W - l * k) / (W - (l + r) * k), Y_ = ((1 - v.y) / 2 * HH - t * k) / (HH - (t + b) * k); top = Math.min(top, Y_); low = Math.max(low, Y_); left = Math.min(left, X_); right = Math.max(right, X_); }
      const to = new X.Vector3(0, 0, 1).applyQuaternion(who.bones.head.getWorldQuaternion(new X.Quaternion())), eye = C.position.clone().sub(new X.Vector3().setFromMatrixPosition(who.bones.head.matrixWorld)); const off = Math.abs(Math.atan2(to.x, to.z) - Math.atan2(eye.x, eye.z)) * 57.3;
      L.push({ av, ride, name, none: none / W / HH, flat: flat / (HH - y0), black, top, low, left, right, off, aspect: (w - l - r) / (h - t - b), pic });
    }
    H.end(); return L;
  }, av, SHAPES, KEEP, VER)); } catch (e){ out.push({ av, err: e.message.slice(0, 300) }); }
  await b.close(); return out;
}
const cut = [[], [], []]; WHO.forEach((w, i) => cut[i % 3].push(w)); const all = (await Promise.all(cut.filter(l => l.length).map(some))).flat(); srv.close();
let pass = 0, fail = 0; const check = (n, ok, more) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + "  " + (more || "")); } }, pc = v => Math.round(v * 100) + "%";
for (const r of all){
  if (r.err){ check(r.av, false, r.err); continue; } const n = r.av + ", " + r.ride + ", " + r.name; if (KEEP) fs.writeFileSync(path.join(KEEP, r.av + "-" + r.ride + "-" + r.name + ".jpg"), Buffer.from(r.pic.split(",")[1], "base64"));
  if (process.env.TP_SAY) console.log(n, "none", pc(r.none), "flat", pc(r.flat), "from", pc(r.top), "to", pc(r.low), "|", pc(r.left), pc(r.right), "looks", Math.round(r.off) + "° past");
  check(n + ": something stands or lies everywhere", r.none === 0, pc(r.none) + " of the window is empty"); check(n + ": no flat colour in its lower half", r.flat < .18, pc(r.flat) + " of the rows, one after the other"); if (r.ride !== "motorbike" || !/small|laptop|phone$/.test(r.name)) check(n + ": no black patch on the ground", r.black < .02, pc(r.black) + " of the foreground is black");
  check(n + ": all of them is in sight", r.top > .01 && r.low < .99 && r.left > -.005 && r.right < 1.005, [r.top, r.low, r.left, r.right].map(pc).join(" "));
  if (r.aspect < .8) check(n + ": in the middle of a tall window, not stuck at its top", Math.abs((r.top + r.low) / 2 - .5) < .16, pc((r.top + r.low) / 2));
  check(n + ": looks at whoever looks in", r.off < (r.ride === "glider" ? 18 : 10), Math.round(r.off) + "° past them");
}
console.log("outside: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
