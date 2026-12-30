// tests/speaker.mjs — v2.428.0 (the owner, 26 December 2026, on the speaker in the lobby's bar: "users can select to mute/unmute
// background OR sfx") Presses the speaker in a real round of Fast & Victorious and Stamp the Word, alone, on small phones and
// a computer: the window with its three switches stands whole on the screen, clear of its bar and of every word of the round,
// each switch works by itself, whoever types goes on typing, and it goes by itself.
//   node tests/speaker.mjs   Needs a browser, as tests/center.mjs does; tests/run-all.sh runs it.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("speaker: NOT RUN, no browser here. After a change to sound.js or a round's bar, press the speaker in a round of each game."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const look = () => { const m = document.getElementById("tpSoundMenu"), r = e => { const x = e.getBoundingClientRect(); return { l: x.left, t: x.top, r: x.right, b: x.bottom }; }; if (!m || !TPSoundMenu.isOpen()) return null; const k = r(m), hit = q => [...document.querySelectorAll(q)].filter(e => e.checkVisibility()).map(r).filter(x => x.r > x.l && x.r > k.l && x.l < k.r && x.b > k.t && x.t < k.b).length;
  return { ...k, rows: [...m.querySelectorAll(".snd-row")].map(e => ({ h: r(e).b - r(e).t, cut: e.scrollWidth > e.clientWidth })), over: ["#reciteRef", "#targetBar", "#recitation", "#testPanel textarea", "#stVerse", "#stBank", "#stClock", "#roundExitBtn", "#roundClock"].filter(hit), m: TPSound.music(), s: TPSound.sfx() }; };
try { for (const g of ["fast-victorious", "stamp"]) for (const [lang, w, h, theme] of [["en", 320, 640, "light"], ["ko", 344, 882, "dark"], ["en", 844, 390, "dark"], ["ko", 1280, 800, "light"]]){
  const phone = w < 900, ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = [], say = `${g} ${lang} ${w}: `; await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone }); p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
  await p.evaluateOnNewDocument(pretendFirebase); await p.evaluateOnNewDocument((l, t) => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); } catch(e){} }, lang, theme);
  await p.goto(base + "/" + g + ".html", { waitUntil: "load" }); await p.waitForFunction(() => typeof mpState !== "undefined" && !!window.TPSoundMenu, { timeout: 20000 }); await sleep(400);
  await p.evaluate(() => document.querySelector("#modeSoloBtn").click()); await sleep(500); await p.evaluate(() => { ["chapterSel", "endChapterSel", "fromSel"].forEach(i => rrgSetControl(document.getElementById(i), 1)); rrgSetControl(document.getElementById("toSel"), 3); document.getElementById("soloBtn").click(); });
  await p.waitForFunction(() => /round|recite/.test(document.getElementById("stageRoot").dataset.stage) && document.getElementById("roundMuteBtn").checkVisibility(), { timeout: 40000 }); await sleep(900);
  const mid = q => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q), press = async q => { const [x, y] = await mid(q); await p.mouse.click(x, y); await sleep(260); };
  const box = g[0] === "f" ? "#testPanel textarea" : ""; if (box){ await p.focus(box); await p.keyboard.type("ab"); await p.evaluate(() => scrollTo(0, 0)); await sleep(150); }
  await press("#roundMuteBtn"); let k = await p.evaluate(look); check(say + "a press opens it", !!k);
  if (k){ check(say + "whole on the screen", k.l >= 0 && k.t >= 0 && k.r <= w && k.b <= h, k); check(say + "rows for a thumb, nothing cut", k.rows.length === 3 && k.rows.every(x => x.h >= 44 && !x.cut), k.rows); check(say + "no word of the round under it", !k.over.length, k.over);
    await press("#tpSoundMenu .snd-row:nth-child(1)"); k = await p.evaluate(look); check(say + "Music off by itself", k && !k.m && k.s, k); await press("#tpSoundMenu .snd-row:nth-child(2)"); k = await p.evaluate(look); check(say + "Sound effects too, and the speaker is crossed out", k && !k.m && !k.s && await p.evaluate(() => document.getElementById("roundMuteBtn").classList.contains("lv3-ic-mute")), k);
    if (box){ await p.keyboard.type("cd"); check(say + "typing goes on under it", await p.evaluate(q => document.activeElement === document.querySelector(q) && /abcd$/i.test(document.activeElement.value), box), await p.evaluate(() => document.activeElement.id + ":" + document.activeElement.value)); }
    await p.mouse.move(3, h - 3); await sleep(3000); check(say + "it goes by itself after a choice", !(await p.evaluate(look))); }
  check(say + "no errors", !errs.length, errs); await ctx.close(); } }
catch (e){ bad.push("stopped: " + (e.stack || e)); }
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  " + x)); console.log(`speaker: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
