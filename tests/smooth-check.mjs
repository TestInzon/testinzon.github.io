// tests/smooth-check.mjs — the smoothness check a player starts in Settings (smooth.js): a minute of use, then one screen to photograph.
// First its reckoning (no browser), then the real thing: started in Settings, over several pages, as one app and with every page on its own, EN and KO,
// light and dark, both screens of a fold and a small phone. Fails when a page is missing from the result, when a stop made on purpose isn't found or
// isn't laid at the right door, when the pill takes a press while it counts, when the result doesn't fit its screen or won't close, or when a trace is left.
//   node tests/smooth-check.mjs   Needs a browser for the second part, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ reckon(); console.log(bad.length ? bad.join("\n") : "smooth-check: reckoning ok; the rest NOT RUN, no browser here. Start the check in Settings, go through a few pages, wait a minute, open the result."); process.exit(bad.length ? 1 : 0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });


function check(n, ok, x = ""){ if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); }
function reckon(){
  const T = createRequire(import.meta.url)("../smooth.js") && 0 || globalThis.TPSmooth, W = globalThis.TPSmoothWords;
  let s = T.fresh(); for (let i = 0; s.left; i++) T.add(s, i % 2 ? "home" : "house", 1000 / 120); let r = T.sum(s);
  check("a steady 120", r.hz === 120 && r.fps === 120 && r.ok === 100 && r.q.every(q => q === 120) && !s.stops.length, JSON.stringify(r));
  s = T.fresh(); for (let i = 0; s.left; i++) T.add(s, "home", i % 4 ? 1000 / 60 : 1000 / 30); r = T.sum(s); check("every fourth picture late on a 60", r.hz === 60 && (r.ok === 74 || r.ok === 75) && r.fps === 48, JSON.stringify(r));
  s = T.fresh(); for (let i = 0; s.left; i++) T.add(s, "origin", s.ran > 45000 ? 1000 / 30 : 1000 / 120); r = T.sum(s); check("slower as the phone gets warm", r.hz === 120 && r.q[0] === 120 && r.q[3] < 40, JSON.stringify(r));
  s = T.fresh(); for (let i = 0; i < 40; i++) T.add(s, "home", 50 + i); check("only the longest stops are kept", s.stops.length === 5 && s.stops[0].ms === 89, JSON.stringify(s.stops));
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36";
  check("the browser and the computer by name", T.browser(ua) === "Chrome 159, Windows" && T.browser(ua + " Edg/159.0") === "Edge 159, Windows" && T.browser("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1") === "Safari 26, iPhone or iPad", T.browser(ua));
  const chips = { "ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)": "Intel Iris Plus Graphics", "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)": "Apple M2", "ANGLE (Qualcomm, Adreno (TM) 830, OpenGL ES 3.2)": "Adreno 830", "Mali-G78": "Mali-G78" };
  for (const k in chips) check("the chip by name", T.chip(k) === chips[k] && !T.soft(k), T.chip(k)); check("drawn without a chip", T.soft("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)") && T.soft("Microsoft Basic Render Driver"));
  const leaf = (o, p) => Object.keys(o).forEach(k => o[k].en ? check("Korean for " + p + k, /\S/.test(o[k].ko) && (o[k].en.match(/\{\w+\}/g) || []).sort().join() === (o[k].ko.match(/\{\w+\}/g) || []).sort().join()) : Array.isArray(o[k]) ? check("Korean name of " + k, o[k].length === 2) : leaf(o[k], p + k + ".")); leaf(W, "");
}
reckon();

async function use(name, lang, theme, view, one){
  const p = await (await b.createBrowserContext()).newPage(), errs = [], say = name + ": "; await p.setViewport({ ...view, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); p.on("pageerror", e => errs.push(e.message.slice(0, 160)));
  await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument((l, t, one) => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); localStorage.setItem("tp_one", one); localStorage.setItem("tp_acct_tips", "false"); localStorage.setItem("tp_house_guest", JSON.stringify({ told: 1, purse: { earned: 0, spent: 0 } })); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "koala", description: "" })); } catch(e){} }, lang, theme, one);
  const inside = async () => { const h = (await p.evaluateHandle(() => window.TPOne && TPOne.now() ? TPOne.now().f : null)).asElement(); return h ? h.contentFrame() : p.mainFrame(); };
  const there = async n => { for (let i = 0; i < 300; i++){ try { const f = await inside(); if (await f.evaluate(n => location.pathname.includes(n) && document.readyState === "complete" && !(top.TPOne && top.TPOne.moving()), n)) return f; } catch(e){} await sleep(100); } throw new Error(n + " never came"); };
  try {
    await p.goto(base + "/settings.html", { waitUntil: "load" }); let f = await there("settings"); await f.waitForSelector("#smoothPanel [data-sm=start]");
    check(say + (one === "1" ? "one app" : "pages of their own"), (await p.evaluate(() => !!window.TPOne)) === (one === "1"));
    await f.evaluate(() => document.querySelector("#smoothPanel [data-sm=start]").click()); await f.waitForSelector("#tpSmoothPill"); await sleep(900);
    check(say + "the pill lets every press through while it counts", await f.evaluate(() => { const e = document.getElementById("tpSmoothPill"), r = e.getBoundingClientRect(); return !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) && /\d/.test(e.textContent); }));
    check(say + "Settings offers to stop it", await f.evaluate(() => !!document.querySelector("#smoothPanel [data-sm=stop]")));
    for (const to of ["friends", "origin", "home"]){ await f.evaluate(u => { location.href = u; }, to + ".html").catch(() => {}); f = await there(to); await f.waitForSelector("#tpSmoothPill"); await sleep(700); }
    await sleep(1500); await f.evaluate(() => { const e = document.createElement("script"); e.textContent = "function busyOnPurpose(){ const t = performance.now(); while (performance.now() - t < 1400); } setTimeout(busyOnPurpose, 30);"; document.head.appendChild(e); }); await sleep(2200);
    await f.evaluate(() => { const s = TPSmooth.state(); s.ran = 59500; s.left = 500; }); await f.waitForFunction(() => document.getElementById("tpSmoothPill").classList.contains("done"), { timeout: 8000 });
    check(say + "the result doesn't open by itself", await f.evaluate(() => !document.getElementById("tpSmoothSheet")));
    await f.evaluate(() => document.getElementById("tpSmoothPill").click()); await sleep(150); if (process.env.OUT) await p.screenshot({ path: process.env.OUT + "/smooth-" + name.replace(/\W+/g, "-") + ".png" });
    const g = await f.evaluate(() => { const e = document.getElementById("tpSmoothSheet"), s = JSON.parse(localStorage.getItem("tp_smooth_last")); return { s, hangs: e.scrollHeight - innerHeight, wide: e.scrollWidth - e.clientWidth, cut: [...e.querySelectorAll(".ts-row b,button")].filter(x => x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().right > innerWidth).length, small: [...e.querySelectorAll("button")].filter(x => x.offsetHeight < 44).length, un: /undefined|null|NaN|\{/.test(e.innerText), text: e.innerText }; });
    check(say + "every page is in it", ["settings", "friends", "origin", "home"].every(x => g.s.pages[x]), Object.keys(g.s.pages).join());
    check(say + "every change of page is timed", ["friends", "origin", "home"].every(x => g.s.moves.some(m => m.t === x && m.ms > 0)), JSON.stringify(g.s.moves));
    const hit = g.s.stops.find(x => /busyOnPurpose/.test(x.by)); check(say + "the stop made on purpose is found, with its name", hit && hit.p === "home" && hit.ms >= 1350 && hit.w === "still", JSON.stringify(g.s.stops));
    check(say + "fits its screen", view.height < 700 || g.hangs <= 0, g.hangs + " px more"); check(say + "nothing cut, nothing empty, buttons big enough", g.wide <= 0 && !g.cut && !g.small && !g.un, JSON.stringify([g.wide, g.cut, g.small, g.un]));
    check(say + "nothing about the player", !/Grace|koala/i.test(JSON.stringify(g.s) + g.text)); check(say + "its language", (lang === "ko") === /[가-힣]/.test(g.text));
    await p.keyboard.press("Escape"); await sleep(500);
    check(say + "closed, and no trace is left", await f.evaluate(() => !document.getElementById("tpSmoothSheet") && !document.getElementById("tpSmoothPill") && !sessionStorage.getItem("tp_smooth") && !TPSmooth.state()));
    check(say + "says whether it runs as one app", g.s.dev.includes(one === "1" ? "one app" : "separate pages"), g.s.dev);
    const old = x => { const s = TPSmooth.fresh(); s.left = 0; s.end = performance.timeOrigin + performance.now() - x; sessionStorage.setItem("tp_smooth", JSON.stringify(s)); };      // one that is through and was never opened
    if (one !== "1"){
      await f.evaluate(old, 700000); await f.evaluate(() => { location.href = "home.html"; }).catch(() => {}); f = await there("home"); await sleep(900);
      check(say + "ten minutes after the end its button goes by itself", await f.evaluate(() => !document.getElementById("tpSmoothPill") && !sessionStorage.getItem("tp_smooth")));
      await f.evaluate(old, 1000); await f.evaluate(() => { location.href = "home.html?smooth"; }).catch(() => {}); await sleep(300); f = await there("home"); await f.waitForSelector("#tpSmoothPill"); await sleep(500);
      check(say + "?smooth begins a new check", await f.evaluate(() => TPSmooth.state().left > 40000)); await f.evaluate(() => TPSmooth.end()); await sleep(200);
    }
    await f.evaluate(() => { location.href = "friends.html"; }).catch(() => {}); f = await there("friends"); await sleep(400); check(say + "the next page doesn't even load it", await f.evaluate(() => !window.TPSmooth && !document.getElementById("tpSmoothPill")));
  } catch(e){ bad.push(say + String(e.message).slice(0, 200)); }
  check(say + "no fault on the way", !errs.length, errs[0]); await p.close();
}
const FOLD = { width: 704, height: 829 }, COVER = { width: 475, height: 751 }, SMALL = { width: 360, height: 640 };
await Promise.all([use("fold en light", "en", "light", FOLD, "1"), use("cover ko dark", "ko", "dark", COVER, "1"), use("own pages ko light", "ko", "light", SMALL, "0")]);
await b.close(); srv.close();
if (bad.length){ console.log("smooth-check: " + bad.length + " wrong\n  " + bad.join("\n  ")); process.exit(1); }
console.log("smooth-check: " + pass + " passed");
