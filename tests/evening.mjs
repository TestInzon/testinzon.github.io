// tests/evening.mjs — what a new person's first evening downloads from GitHub Pages (the owner, 28 Dec 2026: "does that include them loading the page
// and its elements?"). A visitor with nothing on the device opens the sign-in page and Home, plays a match of each of the three games with bots, 3D and
// music on, does a study activity and looks into My house, and leaves each page time to fetch what it fetches quietly. A little server behaves like
// GitHub Pages (packed texts, ten minutes, the same worker) and writes down every file it had to send; Firebase is pretended and Google's files don't count.
//   node tests/evening.mjs                      all kinds of visitor, on the screen
//   node tests/evening.mjs --write              and keeps the result in tests/evening.json, which check-v2-evening.js holds against the limits (limits.js)
//   node tests/evening.mjs mobile|iphone|desk   only that one     Needs a browser; about ten minutes for each. mobile: a phone
// that says it is on mobile data; iphone: a phone that can't say so; desk: a computer.
import http from "http"; import fs from "fs"; import path from "path"; import zlib from "zlib"; import crypto from "crypto"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), WRITE = process.argv.includes("--write"), only = process.argv.slice(2).filter(x => !x.startsWith("--"));
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("evening: NOT RUN, no browser here."); process.exit(0); }
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json; charset=utf-8", ".mp3": "audio/mpeg", ".webmanifest": "application/manifest+json" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), packed = new Map();
export const wire = f => { if (packed.has(f)) return packed.get(f); let b = fs.readFileSync(f); const x = { tag: '"' + crypto.createHash("md5").update(b).digest("hex") + '"' }; if (/\.(html|js|css|json|svg|webmanifest)$/.test(f)){ b = zlib.gzipSync(b, { level: 6 }); x.gz = true; } x.b = b; packed.set(f, x); return x; };
async function serve(){
  const list = [], srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]).slice(1) || "index.html"; let f = path.join(root, u); if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
    if (q.method === "HEAD"){ r.writeHead(200); return r.end(); } if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
    const x = wire(f), H = { "content-type": T[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600", etag: x.tag, "accept-ranges": "bytes" }, it = { p: path.relative(root, f), n: 0, at: list.at, t: Date.now() }; list.push(it);
    if (q.headers["if-none-match"] === x.tag){ r.writeHead(304, H); return r.end(); }
    if (x.gz) H["content-encoding"] = "gzip"; let b = x.b, m = !x.gz && /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ""), code = 200; if (m){ const to = m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1; H["content-range"] = `bytes ${m[1]}-${to}/${b.length}`; b = b.subarray(+m[1], to + 1); code = 206; }
    H["content-length"] = b.length; it.n = b.length; r.writeHead(code, H); r.end(b); });
  await new Promise(f => srv.listen(0, "127.0.0.1", f)); return { base: "http://127.0.0.1:" + srv.address().port, list, srv }; }
const KINDS = { mobile: { w: 390, h: 844, line: { type: "cellular", effectiveType: "4g" } }, iphone: { w: 390, h: 844, line: null }, desk: { w: 1440, h: 900, line: { type: "wifi", effectiveType: "4g" } } };
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 400000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--disable-dev-shm-usage", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const until = async (p, f, ms, ...a) => { try { await p.waitForFunction(f, { timeout: ms, polling: 150 }, ...a); return true; } catch(e){ return false; } };

async function evening(kind){
  const K = KINDS[kind], s = await serve(), ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = [], went = {}; p.on("pageerror", e => errs.push(e.message.slice(0, 160)));
  await p.setViewport({ width: K.w, height: K.h, isMobile: K.w < 900, hasTouch: K.w < 900 }); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(line => { window.TP_FILES = true; try { Object.defineProperty(Navigator.prototype, "connection", { get: () => line ? Object.assign({ addEventListener(){}, removeEventListener(){} }, line) : undefined, configurable: true }); } catch(e){}
    try { localStorage.setItem("tp_lang", localStorage.getItem("tp_lang") || "en"); } catch(e){}
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"].forEach(f => { C.prototype[f] = function(){}; }); }, K.line);   // 3D is on, but nothing is painted
  /* quiet: nothing was asked for in ten seconds and nobody has a queue. A person reads, chats and waits for friends that long. */
  const quiet = async (ms = 150000) => { const t = Date.now(); let n = -1, since = Date.now(); while (Date.now() - t < ms){ const busy = await p.evaluate(() => (window.TPAhead && !TPAhead.ready()) || false).catch(() => false); if (busy || s.list.length !== n){ n = s.list.length; since = Date.now(); } else if (Date.now() - since > 10000) return true; await sleep(300); } return false; };
  const part = async (name, f) => { s.list.at = name; let ok = false; try { ok = await f() !== false; } catch(e){ errs.push(name + ": " + e.message.slice(0, 200)); } await quiet(); went[name] = ok; console.log(`  ${kind}: ${name}${ok ? "" : " (NOT PLAYED)"} ${(s.list.filter(x => x.at === name).reduce((a, x) => a + x.n, 0) / 1e6).toFixed(2)} MB`); };
  const go = u => p.goto(s.base + "/" + u, { waitUntil: "load", timeout: 90000 }), touch = async () => { await p.mouse.click(3, 420); await sleep(300); };
  await part("sign-in page", async () => { await go("index.html"); await touch(); });
  await p.evaluate(() => { localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 500, spent: 0, today: 0, dayAt: 1 } })); });
  await part("Home", async () => { await go("home.html?3d=always"); await touch(); });
  for (const [name, page, FV] of [["Fast & Victorious", "fast-victorious", true], ["Stamp the Word", "stamp", false]]) await part(name, async () => {
    await go(page + ".html?3d=always&film=full"); await sleep(2500); await touch(); await p.evaluate(() => document.getElementById("modeMultiBtn").click()); await until(p, () => mpState.enabled && mpState.serverOffsetMs !== null, 15000); await sleep(400);
    await p.evaluate(() => { const set = (i, v) => { const e = document.getElementById(i); if (e){ e.value = String(v); e.dispatchEvent(new Event("change", { bubbles: true })); } }; set("chapterSel", 1); set("endChapterSel", 1); set("fromSel", 1); set("toSel", 2); document.getElementById("mpCreateBtn").click(); });
    if (!await until(p, () => mpState.active && mpState.room && mpState.room.status === "lobby", 20000)) return false;
    await p.evaluate(async () => { mpAddBot("hard"); await new Promise(r => setTimeout(r, 400)); mpAddBot("medium"); const r = mpState.roomRef; r.child("settings/roundLenSec").set(30); r.child("matchRounds").set(2); r.child("settings/matchRounds").set(2); }); await quiet(90000);
    await p.evaluate(() => document.getElementById("mpStartBtn").click());
    for (let r = 1; r <= 2; r++){ if (!await until(p, r => mpState.room && mpState.room.status === "playing" && (mpState.room.matchRound || 1) === r, 90000, r)) return false; await sleep(9000); await p.evaluate(() => mpEndRound()); await until(p, () => mpState.room && /scoreboard|finished/.test(mpState.room.status), 60000); await sleep(5000); if (r === 1) await p.evaluate(FV => document.getElementById(FV ? "mpNextRoundBtn" : "stNextRoundBtn").click(), FV); }
    await sleep(12000); });
  await part("Impostor", async () => {
    await go("impostor.html?3d=always&film=full"); await until(p, () => typeof impState !== "undefined" && impState.db, 15000); await sleep(1500); await touch(); await p.evaluate(() => { const i = document.getElementById("impNameInput"); if (i) i.value = "Grace"; document.getElementById("impCreateBtn").click(); });
    if (!await until(p, () => impState.room && impState.room.status === "lobby", 20000)) return false; await p.evaluate(async () => { for (const l of ["easy", "medium"]){ await impAddBot(l); await new Promise(r => setTimeout(r, 300)); } }); await quiet(90000);
    await p.evaluate(() => document.getElementById("mpStartBtn").click()); if (!await until(p, () => impState.room.status === "playing", 30000)) return false;
    await p.evaluate(() => { setInterval(() => { const r = impState.room; if (!r || r.status !== "playing" || (window.ImpCine && ImpCine.busy())) return; const m = r.imp, vis = q => [...document.querySelectorAll(q)].filter(b => b.offsetParent && !b.disabled), one = q => { const b = vis(q); if (b.length) b[0].click(); };
      try { const me = impState.myReveal; if (impCanWrite(r) && me && me.round === r.round){ const e = me.role === "faithful" ? impBankEntry(IMPOSTOR_BANK, me.word) : impPickRandom(impCategoryById(IMPOSTOR_BANK, m.categoryId).words), c = impPickRandom(impLegalClues(e, impPastClues(m))) || { t: "glory be", k: "영광" }, i = document.getElementById("impClueInput"); if (i.offsetParent){ i.value = c.t; document.getElementById("impClueBtn").click(); } } } catch(e){}
      const b = document.getElementById("impReadyBtn"); if (m.phase === "debate" && b && b.offsetParent && b.getAttribute("aria-pressed") === "false") b.click(); if (m.phase === "vote") (document.querySelector("[data-imp-vote].picked") || vis("[data-imp-vote]")[0] || b).click(); if (m.phase === "night") one("[data-imp-night]"); if (m.phase === "steal") one("[data-imp-steal]:not(.picked)"); one("[data-imp-tie]"); }, 700); });
    const ok = await until(p, () => impState.room && impState.room.imp && impState.room.imp.phase === "results", 300000); await sleep(12000); return ok; });
  await part("Origin", async () => { await go("origin.html"); await touch(); await sleep(3000); await p.evaluate(() => { for (let i = 0; i < 40; i++){ const e = document.querySelector("#swipeTrack .blank:not(.revealed):not(.not-hidden)"); if (!e) break; e.click(); } }); await sleep(3000); });
  await part("My house", async () => { await go("house.html?3d=always"); await touch(); await sleep(8000); });
  /* 13 Overworld (in here since 2 Jan 2027: until then an evening was reckoned without it): Village Square first, then once through every open place, its songs, people and things with it */
  await part("13 Overworld", async () => { await go("square.html?3d=always&day=1"); if (!await until(p, () => window.TPSquare && TPSquare.X && !!document.querySelector(".sq.open"), 150000)) return false; await touch(); await sleep(8000); });
  await part("Round the world", async () => { let ok = true; for (const at of [[-205, -88], [-117, -250], [-176, 290], [180, 250], [150, 60]]){ ok = await p.evaluate(async ([x, z]) => { const V = TPSquare.state().V, m = V && V.G.me; if (!m) return false; if (V.more) await V.more(); m.x = x; m.z = z; m.way = TPWay.stands(x, z, 0, RRG.serverNow()); return true; }, at) && ok; await sleep(4000); await quiet(60000); } return ok; });
  await part("Home again", async () => { await go("home.html?3d=always"); await touch(); await sleep(20000); });
  const all = s.list.slice(), sum = l => l.reduce((a, x) => a + x.n, 0), files = {}; all.forEach(x => { if (x.n) files[x.p] = (files[x.p] || 0) + x.n; });
  const plan = await p.evaluate(() => window.TPDevice ? TPDevice.all.look().then(x => x && { all: x.all, have: x.have, need: x.need.length, code: x.code.length }) : null).catch(() => null);
  await ctx.close(); s.srv.close();
  return { kind, mb: +(sum(all) / 1e6).toFixed(2), asked: all.length, sent: all.filter(x => x.n).length, twice: Object.entries(files).filter(([f, n]) => n > wire(path.join(root, f)).b.length * 1.5).map(([f, n]) => f + " " + (n / wire(path.join(root, f)).b.length).toFixed(1) + "x"), parts: Object.fromEntries(Object.keys(went).map(k => [k, +(sum(all.filter(x => x.at === k)) / 1e6).toFixed(2)])), missed: Object.keys(went).filter(k => !went[k]), errs, plan, files };
}
const list = only.length ? only : Object.keys(KINDS), out = {};
for (const k of list) out[k] = await evening(k); await b.close();
const kindOf = f => /^music\//.test(f) ? "music" : /\.mp3$/.test(f) ? "sounds" : /(3d\/|\.gz$|^furnish|^vendor|race-tracks)/.test(f) ? "3D" : /\.(html|js|css|json|webmanifest)$/.test(f) ? "pages and scripts" : "pictures";
for (const k of list){ const o = out[k], by = {}; Object.entries(o.files).forEach(([f, n]) => { by[kindOf(f)] = (by[kindOf(f)] || 0) + n; });
  console.log(`\n${k}: ${o.mb} MB in ${o.sent} files (${o.asked} asked for)`, JSON.stringify(o.parts), "\n   ", Object.entries(by).sort((a, b) => b[1] - a[1]).map(([x, n]) => `${x} ${(n / 1e6).toFixed(1)}`).join(", "), "\n    largest:", Object.entries(o.files).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([f, n]) => `${f} ${(n / 1e6).toFixed(2)}`).join(", "), "\n    twice:", o.twice.slice(0, 10).join(", ") || "none", "\n    missed:", o.missed.join(", ") || "none", o.errs.slice(0, 4).join(" | "), JSON.stringify(o.plan)); }
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out));
if (WRITE && !only.length && !list.some(k => out[k].missed.length)){ const at = (/\[(\d+\.\d+\.\d+)\]/.exec(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8")) || [])[1]; fs.writeFileSync(path.join(root, "tests/evening.json"), JSON.stringify({ release: at, day: new Date().toISOString().slice(0, 10), kinds: Object.fromEntries(list.map(k => [k, { mb: out[k].mb, parts: out[k].parts, files: Object.keys(out[k].files).sort() }])) }, null, 0).replace(/("kinds":|"(mobile|iphone|desk)":)/g, "\n$1") + "\n"); console.log("tests/evening.json written"); }
process.exit(0);
