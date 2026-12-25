// tests/moves.mjs — (v2.212.0; since v2.214.0 the other way round. The owner, 25 December 2026,
// on a cover that flew from Home into its card: "not a big fan of how it's implemented in the
// homepage when clicking one of the activities. maybe only consider it for ui that doesn't
// introduce layers on top"). In a real browser with the network off: taps each game's tile on
// Home, looks at every frame while the card opens and closes, presses Play, steps to other pages.
// Fails if: anything travels between a tile and its card or a copy of a picture appears; the
// card does more than fade and settle in its own place; Play or a page change does more than
// the plain fade; a tap on the new page is lost while the old one fades; or less motion gets it.
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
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
  await p.evaluateOnNewDocument((l, t) => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", '{"name":"Guest","avatarId":"turtle","description":""}'); } catch (e){}
    addEventListener("pagereveal", e => { window.TPV = { ran: !!e.viewTransition }; if (e.viewTransition) e.viewTransition.ready.then(() => { TPV.ready = true; TPV.parts = [...new Set(document.getAnimations().map(a => a.effect && a.effect.pseudoElement).filter(x => x && /view-transition/.test(x)))]; }, x => { TPV.skip = String(x); }); });
    addEventListener("click", e => { window.TPC = e.target.tagName + "." + e.target.className; if (sessionStorage.tpOnlyLook){ e.preventDefault(); e.stopImmediatePropagation(); } }, true); }, o.ko ? "ko" : "en", o.dark ? "dark" : "light");
  await p.goto(base + "/home.html", { waitUntil: "load" }); await sleep(900); return p;
}
// in the page: tap, and look at every frame until nothing moves
const film = async (sel, back) => { const tile = document.querySelector(sel), door = tile.matches("a") ? tile : tile.querySelector('a[href="origin.html"]');
  if (!back) tile.scrollIntoView({ block: "center" }); const pic = tile.querySelector(".tile-visual"), box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  const came = [], see = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && (n.matches("img, picture, canvas") || n.querySelector("img")) && !n.closest("#gameCard")) came.push(n.className || n.tagName); }))); const was = box(pic), at = [];
  if (back) document.getElementById("tcClose").click(); else door.click(); see.observe(document.body, { childList: true, subtree: true });
  const beside = [...document.body.children].filter(e => /fly|ghost|copy/i.test(e.className)).length, card = document.querySelector("#gameCard .tc-card"), cover = document.getElementById("tcCover"), t0 = performance.now(); let blink = 0;
  while (performance.now() - t0 < 600){ const h = document.getElementById("gameCard").hidden; if (!h){ at.push(box(card)); if (getComputedStyle(cover).visibility !== "visible") blink++; } await new Promise(requestAnimationFrame); }
  see.disconnect(); const e = document.getElementById("gameCard");
  return { at, came, beside, blink, tileMoved: Math.max(...was.map((v, i) => Math.abs(v - box(pic)[i]))), hid: e.hidden, on: e.classList.contains("show"), names: [...document.querySelectorAll("*")].filter(x => { const n = getComputedStyle(x).viewTransitionName; return n && n !== "none" && n !== "root"; }).length }; };
const mid = b => [b[0] + b[2] / 2, b[1] + b[3] / 2];
await Promise.all([{ n: "phone, Korean, dark", w: 390, h: 844, ko: 1, dark: 1 }, { n: "computer", w: 1280, h: 800 }, { n: "small phone", w: 320, h: 568 }].map(async o => {
  const p = await home(o), tiles = await p.evaluate(() => [...document.querySelectorAll(".game-tile.has-cover")].map((t, i) => { t.id = t.id || "tpTile" + i; return "#" + t.id; }));
  check(o.n + ": the games are there", tiles.length === 4, tiles);
  for (const t of tiles) for (const back of [false, true]){
    const f = await p.evaluate(film, t, back), n = o.n + " " + t + (back ? " closes" : " opens"), c = f.at.map(mid), m = f.at.map(x => x[2]), sway = c.length ? Math.max(...[0, 1].map(i => Math.max(...c.map(x => x[i])) - Math.min(...c.map(x => x[i])))) : 0;
    check(n + ": no picture travels, no copy", !f.came.length && !f.beside && !f.names, f); check(n + ": the card keeps its own place", f.at.length > 1 && sway <= 24 && Math.max(...m) - Math.min(...m) <= Math.max(...m) * .1, [sway, Math.min(...m), Math.max(...m)]);
    check(n + ": its picture stays in it, the tile's in the tile", !f.blink && f.tileMoved < 1.5, [f.blink, f.tileMoved]); check(n + ": it ends", f.hid === back && f.on === !back, f);
  }
  // Play: the page fades into the game, whole, and nothing of the card goes its own way
  await p.evaluate(t => document.querySelector(t).click(), tiles.at(-1)); const r = await p.evaluate(() => { const c = document.getElementById("tcPlay").getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; });
  const go = p.waitForNavigation({ waitUntil: "load" }); await p.mouse.click(...r); await go; await sleep(700);
  const v = await p.evaluate(() => ({ url: location.pathname, v: window.TPV, open: document.documentElement.classList.contains("game-opening") }));
  check(o.n + ": Play works at once and the page just fades", !/home/.test(v.url) && v.v && v.v.ready && !v.open && v.v.parts.length > 0 && v.v.parts.every(x => /\(root\)/.test(x)), v);
  // and from page to page; a tap while the old page still fades reaches the new one
  await p.evaluate(() => { sessionStorage.tpOnlyLook = 1; });
  for (const u of ["/settings.html", "/home.html", "/friends.html"]){ await Promise.all([p.waitForNavigation({ waitUntil: "domcontentloaded" }), p.evaluate(x => { location.href = x; }, u)]); await p.waitForFunction(() => window.TPV && (TPV.ready || TPV.skip || !TPV.ran), { timeout: 4000 }).catch(() => 0);
    await p.mouse.click(o.w / 2, o.h / 2); const s = await p.evaluate(() => ({ v: window.TPV, c: window.TPC })); check(o.n + ": " + u + " fades in and takes a tap at once", s.v && s.v.ready && !!s.c, s); if (s.v && s.v.ready) await sleep(300); }
  await p.close();
}));
{ const p = await home({ w: 390, h: 844, calm: 1 }); await p.evaluate(() => document.querySelector("a.game-tile.has-cover").click()); await sleep(100); await Promise.all([p.waitForNavigation({ waitUntil: "load" }), p.evaluate(() => document.getElementById("tcPlay").click())]); check("less motion: the page just changes", await p.evaluate(() => window.TPV && !TPV.ran)); await p.close(); }
await b.close(); srv.close();
if (bad.length){ console.log("moves: " + bad.length + " wrong\n  " + bad.join("\n  ")); process.exit(1); }
console.log("moves: " + pass + "/" + pass);
