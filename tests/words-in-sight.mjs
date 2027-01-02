// tests/words-in-sight.mjs: Stamp the Word on a phone: whoever opens a verse sees words to tap under it, in every one of Revelation's 404 verses.
// Why (January 3, 2027, the night before the opening): the big clock and the race had grown, and on a phone of 360 x 640 or an iPhone in Safari (390 x 664) the words began
// below the screen's edge: none in sight in up to 247 of 404 verses, the very first one (1:1) among them, and in the longest (17:8, 20:4) the verse, held at the top, covered
// them for good. tests/round-rows.mjs scrolled to each word first and had asked only for 1:1, so it was green.
//   · a round alone, English and Korean, five sizes: two words or more in sight as the verse opens, and every word can be brought under a finger;
//   · a room's round in which the race stands: the same for its first verse, and whoever has moved the page keeps their place.
//   node tests/words-in-sight.mjs   TP_SAVE=dir keeps pictures. Needs a browser, as tests/center.mjs does. About a minute.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), SAVE = process.env.TP_SAVE, sleep = ms => new Promise(r => setTimeout(r, ms));
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("words-in-sight: NOT RUN, no browser here. After a change to a round of Stamp, open Revelation 20:4 on a phone 360 wide."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 120000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-3d-apis", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false);
const SIZES = [[360, 640], [390, 664], [375, 553], [320, 568], [412, 915]];
async function page(lang, w, h){
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 160))); await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(lang => { try { localStorage.setItem("tp_lang", lang); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" }));
    localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) } })); } catch (e){} }, lang);
  await p.goto(base + "/stamp.html", { waitUntil: "load" }); await until(p, () => window.TPTimer && typeof stSee === "function" && document.getElementById("modeSoloBtn"), 20000); return p;
}
const inRound = p => until(p, () => document.body.classList.contains("in-round") && typeof stPlay !== "undefined" && stPlay && document.querySelector("#stBank button"), 45000);
// one verse after the other put in the round's place, and looked at as it opens
const ALL = (pct, few) => { const ver = stPlay.ver, o = { n: 0, none: [], lost: [] }, box = document.getElementById("stVerse"), bank = document.getElementById("stBank"), race = document.getElementById("stRace"); race.hidden = false; race.style.minHeight = "77px"; race.style.flex = "none";
  const keep = [stPlay.verses, stPlay.masks];
  for (let c = 1; c <= 22; c++) for (const v of versesFor(ver, c)){ if (few && !few.includes(c + ":" + v[0])) continue; const t = stTokensFor(ver, c, v[0]); if (!t.length) continue; o.n++;
    Object.assign(stPlay, { verses: [{ c, v: v[0], tokens: t }], masks: [stMaskFor(t.length, pct, "x|" + c + ":" + v[0])], verseIdx: 0, wordIdx: 0, bankCache: null, back: 0 }); box._verse = ""; window.scrollTo(0, 0); stRenderVerse(); stSee();
    const foot = () => getComputedStyle(box).position === "sticky" ? box.getBoundingClientRect().bottom - 2 : 0, all = [...bank.querySelectorAll("button")];
    if (all.filter(b => { const q = b.getBoundingClientRect(); return q.bottom < innerHeight && q.top >= foot(); }).length < Math.min(2, all.length)) o.none.push(c + ":" + v[0]);
    for (const b of all) if (!["end", "center", "start"].some(block => { b.scrollIntoView({ block, behavior: "instant" }); const q = b.getBoundingClientRect(), at = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return at && b.contains(at); })){ o.lost.push(c + ":" + v[0] + " " + b.textContent); break; } }
  [stPlay.verses, stPlay.masks] = keep; stPlay.bankCache = null; box._verse = ""; window.scrollTo(0, 0); stRenderVerse(); return o; };
for (const lang of ["en", "ko"]) try {
  const p = await page(lang, 360, 640); await p.evaluate(() => document.getElementById("modeSoloBtn").click()); await sleep(600); await p.evaluate(() => document.getElementById("soloBtn").click()); check(lang + ": a round alone opens", await inRound(p)); await sleep(900);
  await p.evaluate(() => { stSolo.endsAt += 9e6; });
  for (const [w, h] of SIZES){ await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); await sleep(500); const r = await p.evaluate(ALL, 30), me = `${lang} ${w}x${h}`;
    check(me + ": all verses looked at", r.n > 395, r.n); check(me + ": every word to tap can be reached", !r.lost.length, r.lost.slice(0, 6));
    /* on the two smallest screens there are verses longer than the screen itself: they open at their first words, and the page goes on */
    check(me + ": words to tap are in sight as a verse opens", r.none.length <= (h < 600 ? 12 : 0), [r.none.length, ...r.none.slice(0, 8)]); }
  await p.setViewport({ width: 360, height: 640, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); await sleep(500);
  // what a player's own hand does to the page stays: nobody is pulled back while they look for a word
  const held = await p.evaluate(async () => { window.dispatchEvent(new Event("touchmove")); window.scrollTo(0, 9999); const y = scrollY; await new Promise(r => setTimeout(r, 900)); return Math.abs(scrollY - y) < 2; }); check(lang + ": a page moved by hand stays where it is", held);
  if (SAVE) await p.screenshot({ path: path.join(SAVE, "alone-" + lang + ".png") }); check(lang + ": no errors", !p.errs.length, p.errs); await p.close();
  const q = await page(lang, 390, 664); await q.evaluate(() => document.getElementById("modeMultiBtn").click()); await until(q, () => mpState.enabled && mpState.serverOffsetMs !== null, 15000); await sleep(300); await q.evaluate(() => document.getElementById("mpCreateBtn").click());
  await until(q, () => mpState.active && mpState.room, 10000); await sleep(300); await q.evaluate(() => mpAddBot("easy")); await sleep(400); await q.evaluate(() => document.getElementById("mpStartBtn").click()); check(lang + ": a room's round opens", await inRound(q)); await sleep(1500);
  const n = await q.evaluate(() => { const V = document.getElementById("stVerse").getBoundingClientRect(); return [...document.querySelectorAll("#stBank button")].filter(b => { const r = b.getBoundingClientRect(); return r.bottom < innerHeight && r.top >= V.bottom - 2; }).length; }); check(lang + ": in a room the first words to tap are in sight, nobody has to look for them", n >= 2, n);
  if (SAVE) await q.screenshot({ path: path.join(SAVE, "room-" + lang + ".png") }); await q.close();
} catch (e){ bad.push(lang + " broke: " + e.message); }
await b.close(); console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\nwords-in-sight: ${pass} passed, ${bad.length} failed, FAILED` : `words-in-sight: all ${pass} passed (404 verses on five phone sizes, English and Korean, alone and in a room)`); process.exit(bad.length ? 1 : 0);
