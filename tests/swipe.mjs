// tests/swipe.mjs: what a newcomer tries first, a swipe, does what they expect, on the smallest phones (January 2, 2027).
// Why: a new player on a small phone "thought swiping left and right swaps avatars but it was just spinning the avatar and made it hard".
// Everybody who had tried the page here had used its buttons, or a browser without 3D, where the swipe worked. So this check has real fingers and the real 3D:
//   · signing up as somebody new: a finger right across the character brings the next one and the one before, with 3D and without, the page doesn't move with it,
//     up and down still scrolls the page, and with 3D both arrows are in the ring, on the screen, free;
//   · every row that goes on to the side (My house, Impostor's places) goes on under a finger.
//   node tests/swipe.mjs [ring | rows]   TP_SAVE=dir keeps pictures. Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv[2], SAVE = process.env.TP_SAVE, sleep = ms => new Promise(r => setTimeout(r, ms));
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("swipe: NOT RUN, no browser here. After a change, sign up on a small phone with a swipe across the character."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 120000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false);
async function page(o){
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 160))); await p.setViewport({ width: o.w, height: o.h, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(o => { window.TPRing3D = !!o.three; Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 4 }); try { localStorage.setItem("tp_lang", o.lang); if (o.guest){ localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })); } } catch (e){} }, o);
  const cdp = await p.createCDPSession(), send = (type, at) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [{ x: at[0], y: at[1], id: 1 }] : [] });
  p.swipe = async (x, y, dx, dy = 0) => { await send("touchStart", [x, y]); for (let i = 1; i <= 8; i++){ await send("touchMove", [x + dx * i / 8, y + dy * i / 8]); await sleep(16); } await send("touchEnd"); await sleep(700); };
  return p; }
const shot = async (p, n) => { if (SAVE) await p.screenshot({ path: `${SAVE}/swipe-${n.replace(/[^a-z0-9]+/gi, "-")}.png` }); };

if (only !== "rows") for (const [w, h, lang, three] of [[320, 568, "en", true], [360, 640, "ko", true], [320, 568, "ko", false]]){
  const me = `${w}x${h} ${lang} ${three ? "3D" : "pictures"}`, p = await page({ w, h, lang, three });
  try {
    await p.goto(base + "/index.html", { waitUntil: "load" }); await until(p, () => { const e = document.getElementById("choiceGuestBtn"); return !!e && e.checkVisibility(); }, 20000); await p.evaluate(() => document.getElementById("choiceGuestBtn").click()); await until(p, () => document.getElementById("pfNameInput").checkVisibility(), 9000);
    await p.type("#pfNameInput", lang === "ko" ? "하늘" : "Gracie"); await sleep(900); await p.evaluate(() => document.getElementById("pfNameNextBtn").click()); check(me + ": the characters are there", await until(p, () => { const s = document.querySelector("#pfCarousel .car-stage"); return !!s && s.checkVisibility(); }, 9000));
    if (three) check(me + ": the 3D one comes", await until(p, () => document.querySelector("#pfCarousel .is-live"), 60000)); await sleep(900); await shot(p, me);
    const at = () => p.evaluate(() => { const s = document.querySelector("#pfCarousel .car-stage"), r = s.getBoundingClientRect(); return { who: s.querySelector(".front").dataset.avatar, close: s.classList.contains("is-close") || s.classList.contains("is-near"), x: r.left + r.width / 2, y: r.top + Math.min(r.height, innerHeight - r.top) * .5, top: Math.round(scrollY) }; }), a = await at();
    if (three){ const arrows = await p.evaluate(() => [...document.querySelectorAll("#pfCarousel .car-arrow")].map(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [Math.round(r.bottom), innerHeight, !!t && e.contains(t)]; })); check(me + ": both arrows are on the screen without scrolling, and free", arrows.length === 2 && arrows.every(r => r[0] <= r[1] && r[2]), arrows); }
    await p.swipe(a.x + 40, a.y, -80); let v = await at(); check(me + ": a swipe to the left across the character brings the next one", v.who === "wombat" && a.who === "dolphin" && !v.close && v.top === a.top, [a, v]);
    if (three) await until(p, () => document.querySelector("#pfCarousel .is-live"), 30000); await p.swipe(v.x - 40, v.y, 80); v = await at(); check(me + ": and back to the one before", v.who === "dolphin" && v.top === a.top, v);
    if (three) await until(p, () => document.querySelector("#pfCarousel .is-live"), 30000); await p.swipe(v.x, v.y, 4, -90); const u = await at(); check(me + ": up and down still moves the page", u.top > a.top + 20 && u.who === "dolphin", u); check(me + ": no fault in the page", !p.errs.length, p.errs);
  } catch (e){ bad.push(me + " broke: " + e.message); } await p.browserContext().close(); }

if (only !== "ring") for (const [w, lang] of [[320, "en"], [360, "ko"]]) for (const [name, url, open] of [["My house", "house.html"], ["Impostor's places", "impostor.html", () => document.getElementById("impCreateBtn").click()]]){
  const me = `${name}, ${w} ${lang}`, p = await page({ w, h: 640, lang, guest: true });
  try {
    await p.goto(base + "/" + url, { waitUntil: "load" }); await until(p, () => window.RRG && RRG.ready !== false, 15000); await sleep(1200); if (open){ await p.evaluate(open); await sleep(1500); }
    const ROW = () => { const L = [...document.querySelectorAll("*")].filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 12 && e.children.length > 2 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); return L; };
    await p.evaluate(`window.__rows = ${ROW}`); await until(p, () => __rows().length > 0, 12000); const n = await p.evaluate(() => (window.__L = __rows()).length); check(me + ": a row that goes on is there", n > 0, n);
    for (let i = 0; i < n; i++){ const r = await p.evaluate(i => { const e = __L[i]; e.scrollIntoView({ block: "center", behavior: "instant" }); e.scrollTo({ left: 0, behavior: "instant" }); const q = e.getBoundingClientRect(); return { x: q.left + q.width * .6, y: q.top + q.height / 2, c: e.className || e.id }; }, i); await sleep(250); await p.swipe(r.x, r.y, -110); const x = await p.evaluate(i => Math.round(__L[i].scrollLeft), i); check(`${me}: a swipe moves the row (${r.c})`, x > 20, x); }
    await shot(p, me);
  } catch (e){ bad.push(me + " broke: " + e.message); } await p.browserContext().close(); }
await b.close(); srv.close(); console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\nswipe: ${pass} passed, ${bad.length} failed, FAILED` : `swipe: all ${pass} passed (signing up on the smallest phones with 3D and without, every row that goes on)`); process.exit(bad.length ? 1 : 0);
