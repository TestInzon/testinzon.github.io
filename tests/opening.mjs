// tests/opening.mjs — (v2.211.0, the owner, 25 December 2026, on a video about animation:
// "see what you can learn from here and implement to 13 pages"). Opens the three games in a
// real browser with their code held back half a second, as on a slow line, and looks twice.
// Fails if: anything of the page but its backdrop is seen before its code has run (empty
// buttons, panels that vanish, the title landing twice), the page stays hidden afterwards,
// a script that never comes leaves the page hidden, or an invite link does.
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("opening: NOT RUN, no browser here. After a change to how a game's page starts, open it on a slowed-down line."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
let slow = 0, dead = "";
const srv = http.createServer((q, r) => { const u = q.url.split("?")[0], f = path.join(root, decodeURIComponent(u)); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory() || (dead && u.endsWith(dead))){ r.writeHead(404); return r.end(); } const go = () => { r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }; /* only what stands in the body: a script in the head holds back every page anyway */ slow && u.endsWith("app-common.js") ? setTimeout(go, slow) : go(); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = []; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
// what a person could see: every element with a box, painted, that isn't the backdrop
const seen = () => [...document.querySelectorAll("body *")].filter(e => { if (e.closest(".game-bg, #projBg, .un-back") || e.matches("script, style")) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && s.visibility === "visible" && s.display !== "none" && (e.textContent.trim() || e.matches("img, svg, input, button, canvas")); }).map(e => e.id || e.className || e.tagName).slice(0, 5);
const watch = () => { window.TPO = { early: [], n: 0 }; const look = () => { if (document.body && document.readyState === "loading"){ TPO.n++; const s = window.__seen(); if (s.length) TPO.early.push(...s); } if (document.readyState === "loading") setTimeout(look, 40); }; setTimeout(look, 40); };
async function open(name, url, o){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport(o.phone ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1280, height: 800 });
  await p.evaluateOnNewDocument("window.__seen=" + seen + ";(" + watch + ")();try{localStorage.setItem('tp_lang','" + (o.ko ? "ko" : "en") + "');localStorage.getItem('tp_house_guest') || localStorage.setItem('tp_house_guest', JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem('rrgGuestProfile','{\"name\":\"Guest\",\"avatarId\":\"turtle\",\"description\":\"\"}')}catch(e){}");
  await p.goto(base + url, { waitUntil: "load" }); await new Promise(r => setTimeout(r, 700));
  const s = await p.evaluate(() => ({ early: TPO.early.slice(0, 5), looks: TPO.n, on: document.documentElement.classList.contains("game-opening"), now: window.__seen().length }));
  if (!o.dead && !o.again && s.looks <= 3 && !s.early.length){ slow = 3000; await p.close(); return open(name, url, { ...o, again: 1 }); }      // a busy computer looked too seldom in half a second to say anything: once more, held back for three
  if (!o.dead) check(name + ": only the backdrop until its code has run", !s.early.length && s.looks > 3, s);
  check(name + ": then everything", !s.on && s.now > 3, s);
  await p.close();
}
slow = 500;
const G = ["stamp", "fast-victorious", "impostor"];
await Promise.all(G.map((g, i) => open(g, "/" + g + ".html", { phone: i !== 1, ko: i === 2 })));
await Promise.all(G.map((g, i) => open(g + " by invite", "/" + g + ".html?room=ABCDE", { phone: i === 1, ko: i === 0 })));
slow = 0; dead = "podium3d.js";
await Promise.all(G.map(g => open(g + " with a file missing", "/" + g + ".html", { dead: true })));
await b.close(); srv.close();
if (bad.length){ console.log("opening: " + bad.length + " wrong\n  " + bad.join("\n  ")); process.exit(1); }
console.log("opening: " + pass + "/" + pass);
