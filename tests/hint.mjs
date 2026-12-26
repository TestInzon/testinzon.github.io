// tests/hint.mjs — v2.404.0 (the owner, 26 December 2026: "maybe able to show when users long press or have a prolonged
// hover over a related existing button?") Holds, taps, drags, rests a mouse on and tabs to every button of the set-up that
// has a hint (hint.js), in a real browser with the network off. Fails when a hold presses the button, when a tap has become
// slower or shows the card, when the card stands off the screen or under the finger, when it stays, or when a screen reader
// doesn't get the words.   node tests/hint.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("hint: NOT RUN, no browser here. After a change to hint.js, hold and hover Timed rounds, Whole passage and Auto in Stamp the Word."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

const card = () => { const e = document.querySelector(".tp-hint"); if (!e || !e.classList.contains("show")) return null; const r = e.getBoundingClientRect(); return { say: e.textContent, l: r.left, t: r.top, r: r.right, b: r.bottom, w: innerWidth, h: innerHeight }; };
for (const [lang, w, h] of [["en", 344, 882], ["ko", 390, 664], ["en", 844, 390], ["ko", 1280, 800]]){
  const phone = w < 900, ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = [], say = `${lang} ${w}: `; await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone }); p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
  await p.evaluateOnNewDocument(pretendFirebase); await p.evaluateOnNewDocument(l => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); } catch(e){} }, lang);
  await p.goto(base + "/stamp.html", { waitUntil: "load" }); await p.waitForFunction(() => typeof mpState !== "undefined" && !!window.TPHint && mpState.enabled, { timeout: 20000 }); await sleep(400);
  await p.evaluate(() => document.querySelector("#modeSoloBtn").click()); await sleep(600);
  const c = await p.createCDPSession(), kind = () => p.evaluate(() => document.querySelector("#stKindModes .active").dataset.stKind);
  const mid = async q => { await p.evaluate(q => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), q); await sleep(150); return p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: r.top, b: r.bottom }; }, q); };
  const inside = k => k.l >= 0 && k.t >= 0 && k.r <= k.w && k.b <= k.h;
  check(say + "a screen reader has the words with the button", await p.evaluate(() => ["timed", "whole", "auto"].every(n => { const e = document.querySelector(`#stSettings [data-hint="${n}"]`), s = document.getElementById(e.getAttribute("aria-describedby")); return s && s.textContent.length > 15; })));
  if (phone) for (const n of ["whole", "auto", "timed"]){ const q = `#stSettings [data-hint="${n}"]`, was = await kind(), at = await mid(q);
    await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: at.x, y: at.y }] }); await sleep(250); const early = await p.evaluate(card); await sleep(450); const k = await p.evaluate(card); await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(250);
    check(say + n + ": a hold shows it, not sooner", !early && !!k && k.say.length > 15, JSON.stringify(k)); if (!k) continue;
    check(say + n + ": on the screen, clear of the finger", inside(k) && (k.b <= at.t || k.t >= at.b + 20), JSON.stringify([k, at])); check(say + n + ": letting go presses nothing, and the words stay to be read", await kind() === was && !!(await p.evaluate(card)));
    const o = n === "whole" ? "timed" : "whole", z = await mid(`#stSettings [data-hint="${o}"]`); await p.touchscreen.tap(z.x, z.y); await sleep(120); check(say + o + ": a tap chooses at once and shows no card", await kind() === o && !(await p.evaluate(card))); await sleep(600); check(say + "nor later", !(await p.evaluate(card)));
    const y = await mid(q); await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: y.x, y: y.y }] }); await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: y.x, y: y.y - 40 }] }); await sleep(600); check(say + n + ": a finger that scrolls shows nothing", !(await p.evaluate(card))); await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(100); }
  else { const q = '#stSettings [data-hint="timed"]', at = await mid(q); await p.mouse.move(at.x, at.y); await sleep(350); check(say + "a passing mouse shows nothing", !(await p.evaluate(card))); await sleep(550); const k = await p.evaluate(card); check(say + "a resting mouse shows it, on the screen, off the button", !!k && inside(k) && (k.b <= at.t || k.t >= at.b), JSON.stringify(k));
    await p.mouse.move(at.x, at.y - 220); await sleep(120); check(say + "it goes with the mouse", !(await p.evaluate(card)));
    { const z = await mid(q); await p.mouse.move(z.x, z.y); await sleep(150); await p.evaluate(() => window.dispatchEvent(new Event("scroll"))); await sleep(300); await p.mouse.move(z.x + 3, z.y); await sleep(900); check(say + "a page that moved under the mouse still shows it with the next movement", !!(await p.evaluate(card))); await p.mouse.move(z.x, z.y - 220); await sleep(120); }
    check(say + "the next setting keeps its distance from Match", await p.evaluate(() => document.querySelector("#stSettings label[for=stHideRange], #stHideRange").getBoundingClientRect().top - document.getElementById("stKindModes").getBoundingClientRect().bottom >= 10));
    await p.evaluate(q => document.querySelector(q).focus(), q); await sleep(900); check(say + "a focus set by the page shows nothing", !(await p.evaluate(card))); await p.keyboard.press("Tab"); await sleep(900); check(say + "Tab and rest shows the next one's", !!(await p.evaluate(card))); await p.keyboard.press("Escape"); await sleep(100); check(say + "Escape closes it", !(await p.evaluate(card)));
    await p.keyboard.press("Enter"); await sleep(100); check(say + "Enter still chooses", await kind() === "whole"); }
  check(say + "no error on the page", !errs.length, errs[0]); await ctx.close();
}
await b.close(); srv.close(); bad.forEach(x => console.log("  \u2717 " + x)); console.log(`hint: ${pass} checks, ` + (bad.length ? bad.length + " FAILED" : "a held or hovered button explains itself, passed")); process.exit(bad.length ? 1 : 0);
