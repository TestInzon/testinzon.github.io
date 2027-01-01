// tests/origin-glide.mjs — Origin lets go of the page once a revealed word is in its place (found on Jan 2, 2027: after a few words by the
// arrows the page was held at one spot for good. The glide asked the page where it stood and lost half a pixel each time, so it never arrived:
// the scroll bar and the keys sprang back, and the next chapter opened halfway down).
// A small phone, a large phone, an open Fold and a computer, at their own pixel densities, English and Korean, as a guest: words are revealed by the
// key, then the page is moved by somebody else and must stay there, then the next chapter must open at its top.
//   node tests/origin-glide.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("origin-glide: NOT RUN, no browser here. After a change to Origin, reveal twenty words with the arrows, scroll up, go to the next chapter: it must open at its top."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const SIZES = [[360, 640, 2], [412, 915, 2.625], [884, 1104, 2.25], [1280, 720, 1], [1440, 900, 1.5]];
await Promise.all(SIZES.map(async ([w, h, dpr], n) => {
  const lang = n % 2 ? "ko" : "en", say = lang + " " + w + "x" + h + " at " + dpr + ": ", errs = [], p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr }); p.on("pageerror", e => errs.push(e.message.slice(0, 160)));
  await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(l => { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_one", "0"); localStorage.setItem("tp_acct_tips", "false"); localStorage.setItem("tp_house_guest", JSON.stringify({ told: 1, purse: { earned: 0, spent: 0 } })); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Esther", avatar: "", gid: "g1" })); }, lang);
  try {
    await p.goto(base + "/origin.html", { waitUntil: "load" }); await p.waitForSelector("#panel-0 .verse"); await sleep(600);
    await p.evaluate(() => { const e = document.getElementById("globalPct"); e.value = "100"; e.onchange({ target: e }); }); await sleep(300);
    const at = () => p.evaluate(() => ({ y: Math.round(scrollY), open: document.querySelectorAll("#panel-" + currentChapterIdx + " .blank.revealed").length, ch: currentChapterIdx }));
    for (let round = 1; round <= 3; round++){
      const a = await at(); for (let i = 0; i < 18; i++){ await p.keyboard.press("ArrowRight"); await sleep(12); }
      await sleep(900); const c = await at(); check(say + "words are revealed, round " + round, c.open >= a.open + 15, [a, c]);
      const to = Math.max(0, c.y - 150 - round * 37); await p.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), to); await sleep(350);
      const d = await at(); check(say + "the page stays where it is put, round " + round, Math.abs(d.y - to) <= 2, { put: to, now: d.y });
    }
    const low = await at(); check(say + "one had really gone down the page", low.y > 60, low);
    await p.evaluate(() => goChapter(currentChapterIdx + 1)); await sleep(1800); const e = await at();
    check(say + "the next chapter opens at its top", e.ch === low.ch + 1 && e.y < 8, e);
  } catch(e){ bad.push(say + String(e.message).slice(0, 200)); }
  check(say + "no fault on the way", !errs.length, errs[0]); await p.close();
}));
await b.close(); srv.close();
if (bad.length){ console.log("origin-glide: " + bad.length + " wrong\n  " + bad.join("\n  ")); process.exit(1); }
console.log("origin-glide: " + pass + " passed");
