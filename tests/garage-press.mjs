// tests/garage-press.mjs: nothing in the garage holds the page (v2.1157.0; the owner, 2 Jan 2027: "the garage froze when pressing on any of the keepsakes", "for my fast mac,
// it also held for around 6 seconds after that freeze"). My house opened afresh, as at a first visit, on a processor slowed four times: every kind of thing is pressed in the
// list, keepsakes first, then the garage is arranged: a piece is picked up, dragged, turned and put away. Every stop of the page is measured. Fails when a press holds
// the page too long, when a thing doesn't come, or when a drag works on more than one place for each picture.
// The chip here is pretend, and waiting for it isn't the page's work: a stop is counted without it, and what made it is named.
//   node tests/garage-press.mjs [all] [koala]      all: every one of the things (five minutes). Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), ARG = process.argv.slice(2), ALL = ARG.includes("all"), WHO = ARG.find(a => a !== "all") || "platypus", sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0;
const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + (typeof x === "string" ? x : JSON.stringify(x)).slice(0, 400))); };
let puppeteer, chromium; for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){ try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch(e){ puppeteer = null; } }
if (!puppeteer || !chromium){ console.log("garage-press: NOT RUN, no browser here. After a change to furnish3d.js, room-map.js or arrange3d.js press a keepsake in My house in a fresh private window."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port, SLOW = 4, LONG = 260;      // ms the page's own work may take in one go, four times slowed: about 65 on a usual computer
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const p = await b.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message.slice(0, 160))); await p.setViewport({ width: 900, height: 640 }); await p.evaluateOnNewDocument(pretendFirebase);
await p.evaluateOnNewDocument(who => {
  localStorage.setItem("tp_lang", "en"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: who, description: "" })); const owned = {}; "cloud beanbag goldfish alarm australia star lights books fruit plant keepvillage".split(" ").forEach(k => { owned["h-" + k] = 1; });
  localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, owned, home: {}, purse: { earned: 900, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } }));
  /* every wait for the chip, so that it can be taken off */
  const P = WebGL2RenderingContext.prototype; window.__chip = []; for (const k of ["getProgramParameter", "getProgramInfoLog", "getShaderParameter", "readPixels", "texImage2D", "texSubImage2D", "texStorage2D", "generateMipmap", "getUniformLocation", "getActiveUniform", "getActiveAttrib", "getSyncParameter", "getParameter", "getError", "drawElements", "bufferData", "compileShader", "linkProgram"]){ const f = P[k]; if (f) P[k] = function(...a){ const t = performance.now(), r = f.apply(this, a), d = performance.now() - t; if (d > 2) __chip.push([t, d]); return r; }; }
  window.__stops = []; new PerformanceObserver(l => l.getEntries().forEach(e => __stops.push([e.startTime, e.duration]))).observe({ type: "longtask" });
}, WHO);
await p.goto(base + "/house.html", { waitUntil: "domcontentloaded", timeout: 180000 }); await p.waitForFunction(() => document.querySelector(".is-3d") && TPGarage.now(), { timeout: 120000 });
const c = await p.createCDPSession(); await c.send("Emulation.setCPUThrottlingRate", { rate: SLOW });
/* the longest stop since t, without the chip's part */
const stops = async t => p.evaluate(t => Math.round(Math.max(0, ...__stops.filter(s => s[0] + s[1] > t).map(([a, d]) => d - __chip.filter(x => x[0] >= a - 1 && x[0] < a + d).reduce((n, x) => n + x[1], 0)))), t);
const areas = () => p.evaluate(() => document.querySelectorAll(".hs-areas [role=tab]").length);
await p.evaluate(() => document.querySelector("[data-hs-part=things]").click()); await sleep(900);
/* a first visitor is quick: the keepsakes are pressed before anything was measured beforehand */
const pressed = async (k, first) => {
  let on = -1, n = await areas(); while (!(await p.evaluate(k => !!document.querySelector(`[data-hs-pick="${k}"]`), k)) && ++on < n){ await p.evaluate(i => document.querySelectorAll(".hs-areas [role=tab]")[i].click(), on); await sleep(500); }
  const t = await p.evaluate(k => { const e = document.querySelector(`[data-hs-pick="${k}"]`); if (!e) return 0; const t = performance.now(); e.click(); return t; }, k); if (!t) return check(k + " has a card in the list", false);
  const at = await p.waitForFunction(k => { const h = TPGarage.now(), T = h && h.stage().things; return T && T.here[k] && performance.now(); }, { timeout: 60000, polling: 30 }, k).then(h => h.jsonValue(), () => 0); await sleep(500); const s = await stops(t);
  check(`${k}: a press holds the page (${SLOW} times slowed)`, s < LONG + (first ? 120 : 0), s + " ms"); check(k + " comes", at, at ? "" : "never"); };
const names = await p.evaluate(() => Object.keys(TPShellsCore.THINGS)), some = ["keepvillage", "keepharvest", "keepmountain", "cloud", "beanbag", "oldclock", "lighthouse", "mirrorball", "goldfish", "flags", "jars"];
for (const [i, k] of (ALL ? names : some).entries()) await pressed(k, !i);
/* a garage of eleven, arranged */
await p.evaluate(() => { window.__chip.length = 0; const h = JSON.parse(localStorage.getItem("tp_house_guest")); void h; });
const full = "cloud beanbag goldfish.-300.-60.30 alarm australia star lights books.-300.130.29 fruit.250.60.0 plant.290.-120.0 keepvillage.-180.130.0";
await p.evaluate(async full => { const C = TPShellsCore; await TPGarage.now().show(TPGarage.scene(TPGarage.now().stage().id, { home: C.parseRoom(full), at: "" })); window.__told = 0; const H = TPGarage.now(), s = TPGarage.scene(H.stage().id, { home: C.parseRoom(full), at: "" }); s.arrange = true; await H.show(s); window.__A = await H.arrange((w, k) => { if (w === "move") __told++; }); }, full).catch(e => bad.push("arranging did not begin: " + e.message.slice(0, 200)));
if (!bad.some(x => /did not begin/.test(x))){
  await sleep(600); let t = await p.evaluate(() => performance.now()); const at = await p.evaluate(() => { const k = TPGarage.now().stage().things.here.keepvillage ? "keepvillage" : Object.keys(TPGarage.now().stage().things.here)[0]; __A.pick(k); const w = __A.where(), r = document.getElementById("hsCanvas").getBoundingClientRect(); return [r.left + (w.l + w.r) / 2, r.top + (w.t + w.b) / 2]; }); await sleep(500); let s = await stops(t); check("a piece picked up holds the page", s < LONG, s + " ms");
  t = await p.evaluate(() => { __told = 0; window.__pics = 0; (function f(){ __pics++; requestAnimationFrame(f); })(); return performance.now(); }); await p.mouse.move(at[0], at[1]); await p.mouse.down(); for (let i = 0; i < 140; i++) await p.mouse.move(at[0] + 90 + Math.cos(i * .09) * 150, at[1] - 10 + Math.sin(i * .12) * 70); const [told, pics] = await p.evaluate(() => [__told, __pics]); await p.mouse.up(); await sleep(700); s = await stops(t);
  check("a drag holds the page", s < LONG, s + " ms"); check("a drag looks for a place more than once for each picture", told <= pics + 2 && told > 0, [told, pics]);
  t = await p.evaluate(() => { const t = performance.now(); __A.turn(); return t; }); await sleep(500); s = await stops(t); check("a turn holds the page", s < LONG, s + " ms"); }
check("no mistakes on the page", !errs.length, errs); await b.close(); srv.close();
console.log(bad.length ? "garage-press:\n  " + bad.join("\n  ") : `garage-press: ${pass} looked at, nothing in the garage holds the page, passed`); process.exit(bad.length ? 1 : 0);
