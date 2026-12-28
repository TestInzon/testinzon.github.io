// tests/stops.mjs — Impostor never holds the page: how long does the longest piece of work take, while friends come in, a place is picked and a round begins?
// The owner, 28 Dec 2026: "Animation in the impostor and what not lags on my friend's computer". The five longest stops there were a quarter of a second to
// almost a whole one: each time the 3D table was made anew, in one go. Now it is made in small pieces (filmed in impostor-3d/film.js, TPGL.breather),
// and the one that runs goes on meanwhile. Weight alone (tests/light.mjs) doesn't show that, so this measures the page's own work, piece by piece.
// Our computer draws 3D without a chip: nothing is drawn here, and what the page only waits for (the pretend chip) is taken off. The times are laid
// against a sum this computer does first, so a slow or busy one doesn't fail it.
//   node tests/stops.mjs          SHOW=1 lists the longest pieces with whose work they are. Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
// the longest piece of work, in ms on a computer that does the sum below in UNIT ms. The first film of a visit has more to do: the still picture of the place stands there until it is ready
const MOST = { first: 330, later: 200 }, UNIT = 100;
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("stops: NOT RUN, no browser here. After a change to how Impostor's 3D table is made, let bots come in one by one and pick another place: the page must never stand still."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function visit(){
const p = await (await b.createBrowserContext()).newPage(), errs = []; await p.setViewport({ width: 1206, height: 730, deviceScaleFactor: 1 }); p.on("pageerror", e => errs.push(e.message.slice(0, 200))); p.on("console", m => { if (/^imp3d/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await p.evaluateOnNewDocument(pretendFirebase);
await p.evaluateOnNewDocument(() => {
  try { localStorage.setItem("tp_one", "0"); localStorage.setItem("tp_lang", "en"); localStorage.setItem("tp_acct_tips", "false"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "koala", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: 1e9 } })); } catch(e){}
  const S = window.STOPS = { step: "", all: [], held: [] }, hold = (o, n) => { const f = o[n]; if (f) o[n] = function(){ const t = performance.now(), r = f.apply(this, arguments), d = performance.now() - t; if (d > 1) S.held.push([t, d]); return r; }; };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) P[n] = function(){};
  for (const n of Object.getOwnPropertyNames(P)){ const d = Object.getOwnPropertyDescriptor(P, n); if (typeof d.value === "function") hold(P, n); }      // whatever is asked of the chip: here the processor answers for it
  hold(HTMLCanvasElement.prototype, "getContext"); for (const k of ["width", "height"]){ const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k); Object.defineProperty(HTMLCanvasElement.prototype, k, { configurable: true, enumerable: true, get: d.get, set(v){ const t = performance.now(); d.set.call(this, v); const x = performance.now() - t; if (x > 1) S.held.push([t, x]); } }); }
  new PerformanceObserver(l => l.getEntries().forEach(e => e.scripts.forEach(s => { const from = s.startTime, to = from + s.duration, off = S.held.reduce((a, h) => h[0] >= from - .1 && h[0] < to ? a + h[1] : a, 0); S.all.push({ step: S.step, ms: s.duration - off, all: s.duration, by: s.sourceURL.split("/").pop().split("?")[0] + " " + (s.sourceFunctionName || s.invoker).slice(-60) }); }))).observe({ type: "long-animation-frame" });
});
const until = async (n, f, ms) => check(n, await p.waitForFunction(f, { timeout: ms, polling: 100 }).then(() => true, () => false)), step = n => p.evaluate(n => { STOPS.step = n; }, n), quiet = () => p.waitForFunction(() => Imp3D.film && !Imp3D.film.cold && !Imp3D.making, { timeout: 60000, polling: 100 }).catch(() => {});
await p.goto(base + "/impostor.html?3d=always&film=full", { waitUntil: "load" }); await until("the page is there", () => typeof impState !== "undefined" && impState.db && RRG.ready, 20000); await sleep(600);
const unit = () => p.evaluate(() => { let best = 1e9; for (let k = 0; k < 5; k++){ const t = performance.now(), m = new Map(), l = []; for (let i = 0; i < 9e4; i++){ m.set(i * 7 % 65537 + ":" + (i & 63), i); l.push([Math.sqrt(i), i]); } l.sort((a, b) => a[0] * 13 % 7 - b[0] * 13 % 7); best = Math.min(best, performance.now() - t); } return best; });
const u1 = await unit(); await step("first"); await p.evaluate(() => document.getElementById("impCreateBtn").click()); await until("the table is there", () => window.Imp3D && Imp3D.film && !Imp3D.film.cold, 90000); await sleep(900);
for (let i = 1; i < 7; i++){ await step("friend " + i); await p.evaluate(() => impAddBot("medium")); if (i === 1 || i === 6){ await sleep(300); await p.waitForFunction(n => Imp3D.film && !Imp3D.film.cold && !Imp3D.making && Imp3D.film.N === n, { timeout: 60000, polling: 100 }, i + 1).then(() => pass++, () => bad.push("friend " + i + " sits at the table")); await sleep(500); } else await sleep(150); }
await p.evaluate(() => { const f = Imp3D.film; window.RAN = 0; const s = f.show; f.show = function(){ RAN++; return s.apply(f, arguments); }; });
await step("another place"); await p.evaluate(() => document.querySelector("#imp3dVote [data-place=village]").click()); await until("the other place is there", () => Imp3D.place === "village" && Imp3D.film && !Imp3D.film.cold && !Imp3D.making, 60000); check("the film that runs goes on while the next one is made", await p.evaluate(() => RAN) > 0); await sleep(500);
await step("a round"); await p.evaluate(() => document.getElementById("mpStartBtn").click()); await until("a round begins", () => impState.room.status === "playing", 60000); await sleep(9000); const u = Math.min(u1, await unit()), scale = Math.max(1, u / UNIT);
const all = await p.evaluate(() => STOPS.all), per = {}; for (const x of all.sort((a, b) => b.ms - a.ms)) (per[x.step] = per[x.step] || []).push({ ...x, ms: x.ms / scale });
check("no fault on the way", !errs.length, errs.join("; ")); await p.close();
if (process.env.SHOW){ console.log("the sum: " + Math.round(u) + " ms"); for (const k in per) console.log(k + "\n" + per[k].slice(0, +process.env.SHOW > 1 ? +process.env.SHOW : 4).map(x => "  " + Math.round(x.ms) + " ms (" + Math.round(x.all) + " with the waiting) " + x.by).join("\n")); }
return per;
}
const over = (k, x) => x.ms > (MOST[k] || MOST.later);
let per = await visit(); /* somebody else on this computer can take the processor away in the middle of a piece: what was too long is done once more, and the better one counts */
if (Object.keys(per).some(k => k && over(k, per[k][0]))){ const again = await visit(); for (const k in per) if (again[k] && again[k][0].ms < per[k][0].ms) per[k] = again[k]; }
let long = 0; for (const k in per) if (k){ const x = per[k][0]; if (k !== "first") long = Math.max(long, x.ms); check(k + ": no piece of work holds the page longer than " + (MOST[k] || MOST.later) + " ms", !over(k, x), Math.round(x.ms) + " ms, " + x.by); }
await b.close(); srv.close();
bad.forEach(x => console.log("FAIL  stops: " + x)); console.log("stops: " + pass + "/" + (pass + bad.length) + ", the longest " + Math.round(long) + " ms (most " + MOST.later + ")"); process.exit(bad.length ? 1 : 0);
