// tests/moves.mjs — (v2.212.0, the owner, 25 December 2026, on a video about animation:
// "see what you can learn from here and implement to 13 pages"). On Home, in a real browser
// with the network off: taps each game's tile, holds its flying picture still at many
// moments, closes the card, presses Play in the middle of a flight, and steps to other pages.
// Fails if: the picture doesn't start on its tile or end on the card, jumps, or is left
// behind; Play can't be pressed while it flies; a page changes with a hard cut; a tap on
// the new page is lost while the old one fades; or less motion gets any of it.
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("moves: NOT RUN, no browser here. After a change to Home's game cards or motion.css, open and close each card slowed down."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = []; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function home(o){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: o.w, height: o.h, isMobile: o.w < 800, hasTouch: o.w < 800 });
  if (o.calm) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.evaluateOnNewDocument((l, t) => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); localStorage.setItem("rrgGuestProfile", '{"name":"Guest","avatarId":"turtle","description":""}'); } catch (e){}
    addEventListener("pagereveal", e => { window.TPV = { ran: !!e.viewTransition }; if (e.viewTransition) e.viewTransition.ready.then(() => { TPV.ready = true; }, x => { TPV.skip = String(x); }); });
    addEventListener("click", e => { window.TPC = e.target.tagName + "." + e.target.className; if (sessionStorage.tpOnlyLook){ e.preventDefault(); e.stopImmediatePropagation(); } }, true); }, o.ko ? "ko" : "en", o.dark ? "dark" : "light");
  await p.goto(base + "/home.html", { waitUntil: "load" }); await sleep(900); return p;
}
// in the page: tap, hold, look at every moment
const film = (sel, back) => { const tile = document.querySelector(sel), pic = tile.querySelector(".tile-visual"); const door = t => t.matches("a") ? t : t.querySelector('a[href="origin.html"]'); const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  if (back) document.getElementById("tcClose").click(); else { tile.scrollIntoView({ block: "center" }); door(tile).click(); }
  const f = document.querySelector(".tc-flyer"); if (!f) return { none: true }; const a = f.getAnimations()[0], D = a.effect.getTiming().duration, at = []; a.pause(); for (let t = 0; t <= D; t += 20){ a.currentTime = Math.min(t, D - .01); at.push(box(f)); }
  const cover = document.getElementById("tcCover"), q = document.elementFromPoint(innerWidth / 2, box(cover)[1] + 20);
  const out = { D, at, tile: box(pic), card: box(cover), hidden: getComputedStyle(cover).visibility, through: !q || !q.closest(".tc-flyer") }; a.play(); return out; };
const far = (a, c) => Math.max(...a.map((v, i) => Math.abs(v - c[i])));
await Promise.all([{ n: "phone, Korean, dark", w: 390, h: 844, ko: 1, dark: 1 }, { n: "computer", w: 1280, h: 800 }, { n: "small phone", w: 320, h: 568 }].map(async o => {
  const p = await home(o), tiles = await p.evaluate(() => [...document.querySelectorAll(".game-tile.has-cover")].map((t, i) => { t.id = t.id || "tpTile" + i; return "#" + t.id; }));
  check(o.n + ": the games are there", tiles.length === 4, tiles);
  for (const t of tiles) for (const back of [false, true]){
    const f = await p.evaluate(film, t, back), n = o.n + " " + t + (back ? " closes" : " opens"); if (f.none){ check(n + ": it flies", false); continue; }
    const from = back ? f.card : f.tile, to = back ? f.tile : f.card, way = far(from, to); let step = 0; for (let i = 1; i < f.at.length; i++) step = Math.max(step, far(f.at[i], f.at[i - 1]));
    check(n + ": starts on one picture, ends on the other", far(f.at[0], from) < 1.6 && far(f.at.at(-1), to) < 1.6, [f.at[0], from, f.at.at(-1), to]);
    check(n + ": no jump", step <= Math.max(14, way * .3), [step, way]); check(n + ": one picture at a time, and taps go through it", f.hidden === "hidden" && f.through); check(n + ": short", f.D <= 400, f.D);
    // a busy computer may take longer, but it must end by itself
    await p.waitForFunction(k => { const e = document.getElementById("gameCard"); return !document.querySelector(".tc-flyer") && e.hidden === k && !e.querySelector(".tc-body").getAnimations().length; }, { timeout: 6000 }, back).catch(() => 0);
    const l = await p.evaluate(() => { const e = document.getElementById("gameCard"); return { fly: document.querySelectorAll(".tc-flyer").length, on: e.classList.contains("tc-flying"), hid: e.hidden, see: getComputedStyle(document.getElementById("tcCover")).visibility, word: getComputedStyle(e.querySelector(".tc-body")).opacity }; });
    check(n + ": nothing left behind", !l.fly && !l.on && l.hid === back && l.see === "visible" && l.word === "1", l);
  }
  // Play in the middle of the flight: no waiting, and the game opens through a fade
  await p.evaluate(t => document.querySelector(t).click(), tiles.at(-1)); const r = await p.evaluate(() => { const c = document.getElementById("tcPlay").getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; });
  const go = p.waitForNavigation({ waitUntil: "load" }); await p.mouse.click(...r); await go; await sleep(700);
  const v = await p.evaluate(() => ({ url: location.pathname, v: window.TPV, open: document.documentElement.classList.contains("game-opening") }));
  check(o.n + ": Play works mid-flight and the page fades in", !/home/.test(v.url) && v.v && v.v.ready && !v.open, v);
  // and from page to page; a tap while the old page still fades reaches the new one
  await p.evaluate(() => { sessionStorage.tpOnlyLook = 1; });
  for (const u of ["/settings.html", "/home.html", "/friends.html"]){ await Promise.all([p.waitForNavigation({ waitUntil: "domcontentloaded" }), p.evaluate(x => { location.href = x; }, u)]); await p.waitForFunction(() => window.TPV && (TPV.ready || TPV.skip || !TPV.ran), { timeout: 4000 }).catch(() => 0);
    await p.mouse.click(o.w / 2, o.h / 2); const s = await p.evaluate(() => ({ v: window.TPV, c: window.TPC })); check(o.n + ": " + u + " fades in and takes a tap at once", s.v && s.v.ready && !!s.c, s); if (s.v && s.v.ready) await sleep(300); }
  await p.close();
}));
{ const p = await home({ w: 390, h: 844, calm: 1 }); const f = await p.evaluate(film, "a.game-tile.has-cover", false); check("less motion: the card just opens", f.none === true); await Promise.all([p.waitForNavigation({ waitUntil: "load" }), p.evaluate(() => document.getElementById("tcPlay").click())]); check("less motion: the page just changes", await p.evaluate(() => window.TPV && !TPV.ran)); await p.close(); }
{ const p = await home({ w: 1280, h: 800 }); const f = await p.evaluate(() => { RRG.openGameCard("stamp"); return [document.querySelectorAll(".tc-flyer").length, document.getElementById("gameCard").classList.contains("show"), document.getElementById("gameCard").classList.contains("tc-flying")]; }); check("opened from the menu, with no tile: the card fades as before", f[0] === 0 && f[1] && !f[2], f); await p.close(); }
await b.close(); srv.close();
if (bad.length){ console.log("moves: " + bad.length + " wrong\n  " + bad.join("\n  ")); process.exit(1); }
console.log("moves: " + pass + "/" + pass);
