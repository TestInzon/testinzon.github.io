// tests/merchant.mjs · buying and selling at a merchant (merchant.js) in a real browser with the network off, signed in and as a guest, in English and Korean, at four sizes.
// Fails when a sale pays twice (two pages at once, two quick taps), when a line that is gone or a page closed at once loses a fish or a shell, when an earned piece is for
// sale, when something is sold without a question, when what is sold stays on, or when anything reaches over the side, is cut or too small for a finger.
//   node tests/merchant.mjs [size]   Needs a browser, as tests/center.mjs does.   OUT=folder keeps pictures
import { CORNERS } from "./corners-kit.mjs";
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), OUT = process.env.OUT; if (OUT) fs.mkdirSync(OUT, { recursive: true });
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("merchant: NOT RUN, no browser here. After a change to merchant.* buy one thing and sell it again, and sell some fish."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = [], errs = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else { bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 400))); } };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const DAY = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
// a guest's house on the device: what is bought (accessories and the skin colour at the prices before 29 Dec 2026), what was earned, and seven fish in the bag
const HOUSE = { born: 5, told: 1, purse: { earned: 900, spent: 560, today: 0, dayAt: 1 }, gift: { n: 0, k: DAY, at: Date.now(), a: 5 }, owned: { "a-turtle-teacup": 120, "a-turtle-garland": 120, "w-breadbasket": 160, "a-koala-crown": 120, "c-turtle-sky": 40, "s-turtle-kelp": 80, "w-sheaf": 1, "w-lifecrown": 1 },
  worn: { turtle: { acc: { teacup: "own", garland: "sky" }, skin: "kelp" } }, fish: { n: 9, s: { coral: 5, ribbon: 4 }, b: { coral: 5, ribbon: 2 }, w: 41 } };
async function page(ctx, lang, w, h, dark, house){
  const p = await ctx.newPage(), phone = w < 900; await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone }); p.on("pageerror", e => errs.push(`${lang} ${w}: ${e.message.slice(0, 200)}`));
  await p.evaluateOnNewDocument((l, d, H) => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_tips", "off"); if (d) localStorage.setItem("tp_theme", "dark"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); if (H && !localStorage.getItem("tp_house_guest")) localStorage.setItem("tp_house_guest", JSON.stringify(H)); } catch (e){} }, lang, dark, house);
  await p.evaluateOnNewDocument(pretendFirebase); await p.goto(base + "/review.html", { waitUntil: "load" }); await ready(p); return p;
}
const ready = async p => { await p.waitForFunction(() => window.TPReview && window.TPShells && typeof RRG !== "undefined", { timeout: 15000 }); await p.evaluate(async () => { TPShells.core.BAG.on = true; if (window.TPMerchant) return;
  for (const f of ["world-verse.css", "merchant.css"]){ const l = document.createElement("link"); l.rel = "stylesheet"; l.href = f; await new Promise(r => { l.onload = r; document.head.append(l); }); }
  for (const f of ["things.js", "goods.js", "world-names.js", "world-verse.js", "fish-core.js", "merchant.js"]) await new Promise(r => { const s = document.createElement("script"); s.src = f; s.onload = r; document.body.append(s); }); }); };
const until = (p, f, x, ms = 9000) => p.waitForFunction(f, { timeout: ms, polling: 60 }, x).then(() => true, () => false), corners = async (p, n) => { const c = await p.evaluate(CORNERS).catch(() => []); check(n + ": every frame inside a frame is round alike (outer corner minus the gap)", !c.length, c); }, pic = async (p, n) => { await corners(p, n); if (OUT){ await sleep(350); await p.screenshot({ path: `${OUT}/${n}.png` }); } };
const open = (p, place, tab) => p.evaluate((place, tab) => TPMerchant.open({ place, tab, done: () => { window.__shut = (window.__shut || 0) + 1; } }), place, tab);
const house = p => p.evaluate(() => TPShells.house()), have = p => p.evaluate(() => TPShells.have());
const tap = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e) return "no " + q; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (!(e === t || e.contains(t))) return "something lies over " + q; e.click(); return ""; }, q).then(x => { check("can be tapped: " + q, !x, x); });
const foot = p => p.evaluate(() => document.querySelector(".mc-foot").textContent);
const fits = (p, say) => p.evaluate(() => { const out = [], c = document.querySelector(".mc-card").getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth + 1) out.push("the page is wider than the screen"); if (c.left < 0 || c.right > innerWidth + 1 || c.bottom > innerHeight + 1 || c.top < 0) out.push("the window reaches over the edge");
  const box = document.querySelector(".mc-in"); if (box.scrollWidth > box.clientWidth + 1) out.push("the list is wider than its window");
  document.querySelectorAll(".mc button:not(.tp-seg > *), .mc .tp-seg").forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; const n = e.textContent.slice(0, 24) || e.dataset.mc; if (r.height < 43.5 || r.width < 43.5) out.push("too small: " + n + " " + Math.round(r.width) + "x" + Math.round(r.height)); if (r.left < c.left - 1 || r.right > c.right + 1) out.push("over the side: " + n); if (e.scrollWidth > e.clientWidth + 2) out.push("cut: " + n); });
  document.querySelectorAll(".mc img").forEach(e => { if (e.complete && !e.naturalWidth && e.getBoundingClientRect().top < innerHeight) out.push("no picture: " + e.getAttribute("src").slice(0, 80)); }); return out; }).then(o => check(say + ": all of it on the screen, big enough for a finger", !o.length, o));

async function play([lang, w, h, dark]){
  const say = `${lang} ${w}${dark ? " dark" : ""}`, ctx = await b.createBrowserContext(), p = await page(ctx, lang, w, h, dark, HOUSE);
  // 1. the shelves: the village's, all four, and a merchant's on the road
  check(say + ": the window opens", await open(p, "village")); await sleep(900); await fits(p, say + ", buy"); await pic(p, `mc-${lang}-${w}-buy`);
  for (const s of ["colour", "ride", "home", "wear"]){ await tap(p, `[data-mc=shelf][data-i=${s}]`); await sleep(120); await fits(p, say + ", " + s); if (s !== "wear") await pic(p, `mc-${lang}-${w}-${s}`); }
  const n = await p.evaluate(() => document.querySelectorAll(".mc-item").length); check(say + ": the village has the two of its place and the character's eight", n === 10, n);
  await tap(p, '.mc-item[data-i="w-bunting"]'); await sleep(80); await fits(p, say + ", one picked"); await pic(p, `mc-${lang}-${w}-pick`); check(say + ": a guest is asked to sign in, nothing is spent", await p.evaluate(() => !!document.querySelector("[data-mc=signin]") && TPShells.have() === 340));
  await tap(p, '.mc-item[data-i="a-turtle-teacup"]'); check(say + ": what is one's own can't be bought again", await p.evaluate(() => !document.querySelector(".mc-foot button")));
  // 2. selling: the fish with one tap, twice as fast as two fingers can
  await tap(p, "[data-mc=tab][data-i=sell]"); await sleep(120); await fits(p, say + ", sell"); await pic(p, `mc-${lang}-${w}-sell`);
  const L = await p.evaluate(() => [...document.querySelectorAll(".mc-goods [data-mc=sell]")].map(e => e.dataset.i)); check(say + ": only what shells had bought is on the list", L.join() === "a-turtle-garland,a-turtle-teacup,s-turtle-kelp,w-breadbasket,a-koala-crown", L);
  await p.evaluate(() => { const e = document.querySelector("[data-mc=fish]"); e.click(); e.click(); document.querySelector("[data-mc=fish]")?.click(); }); await sleep(300); check(say + ": all fish are sold once", await have(p) === 381 && (await house(p)).fish.n === 9 && !(await house(p)).fish.b, await have(p)); await fits(p, say + ", fish sold"); await pic(p, `mc-${lang}-${w}-fish`);
  // 3. an accessory: asks, can be kept, is sold, comes off
  await tap(p, '[data-mc=sell][data-i="a-turtle-garland"]'); await sleep(260); await fits(p, say + ", the question"); await pic(p, `mc-${lang}-${w}-ask`); check(say + ": it is asked first", await have(p) === 381 && !!(await house(p)).owned["a-turtle-garland"]);
  await tap(p, "[data-mc=no]"); check(say + ": kept", await p.evaluate(() => !document.querySelector(".mc-ask") && TPShells.owned("a-turtle-garland")));
  await tap(p, '[data-mc=sell][data-i="a-turtle-garland"]'); await p.keyboard.press("Escape"); check(say + ": Escape only takes the question back", await p.evaluate(() => TPMerchant.shown() && !document.querySelector(".mc-ask")));
  await tap(p, '[data-mc=sell][data-i="a-turtle-garland"]'); await p.evaluate(() => { const e = document.querySelector("[data-mc=sold]"); e.click(); e.click(); }); await sleep(250); const H = await house(p);
  check(say + ": sold for half of today's price, once, and it came off; four things bought at the old prices bring their 40 each back", await have(p) === 581 && !H.owned["a-turtle-garland"] && JSON.stringify(H.worn.turtle) === '{"acc":{"teacup":"own"},"skin":"kelp"}', [await have(p), H.worn]); await pic(p, `mc-${lang}-${w}-sold`);
  await tap(p, '[data-mc=sell][data-i="s-turtle-kelp"]'); await sleep(200); await fits(p, say + ", a skin colour, the question"); await pic(p, `mc-${lang}-${w}-skin`); await tap(p, "[data-mc=sold]"); await sleep(250); check(say + ": a skin colour too, for half of today's price, and the usual one is back", await have(p) === 601 && JSON.stringify((await house(p)).worn.turtle) === '{"acc":{"teacup":"own"}}', [await have(p), (await house(p)).worn]);
  // 4. closed, and all of it is still so after a refresh
  await p.keyboard.press("Escape"); check(say + ": Escape closes it and the world hears of it once", await p.evaluate(() => !TPMerchant.shown() && window.__shut === 1)); await p.reload({ waitUntil: "load" }); await ready(p); check(say + ": the same after a refresh", await have(p) === 601 && !(await house(p)).owned["a-turtle-garland"]);
  // 5. a merchant on the road, with the page a verse brings on top; the verse opens from there and comes back
  await p.evaluate(() => TPMerchant.open({ place: "beach" })); await sleep(300); await fits(p, say + ", on the road"); await pic(p, `mc-${lang}-${w}-road`);
  check(say + ": a few things that suit the place", await p.evaluate(() => [...document.querySelectorAll(".mc-item")].map(e => e.dataset.i).join() === (TPShells.core.WORLD.sandcastle ? "w-sandcastle," : "") + "a-turtle-apron,a-turtle-satchel,h-wave,h-lifering"));
  await tap(p, "[data-mc=verse]"); check(say + ": the verse opens", await until(p, () => TPWorld.shown() && !TPMerchant.shown())); await p.keyboard.press("Escape"); await ctx.close();
}
/* Two pages of one browser, side by side, both with the question open: one of them sells */
async function two(){
  const ctx = await b.createBrowserContext(), p = await page(ctx, "en", 900, 700, false, HOUSE), q = await page(ctx, "en", 900, 700, false, HOUSE); for (const x of [p, q]){ await open(x, "harvest", "sell"); await x.evaluate(() => document.querySelector('[data-mc=sell][data-i="w-breadbasket"]').click()); }
  await Promise.all([p, q].map(x => x.evaluate(() => { document.querySelector("[data-mc=sold]").click(); }))); await sleep(500); check("two pages at once: sold once", await have(p) === 420 || await have(q) === 420, [await have(p), await have(q)]); await p.reload({ waitUntil: "load" }); await ready(p); check("and the purse says so", await have(p) === 420, await have(p));
  await Promise.all([p, q].map(x => x.evaluate(() => TPShells.sell()))); await sleep(400); await p.reload({ waitUntil: "load" }); await ready(p); check("the same with the fish", await have(p) === 461, await have(p)); await ctx.close();
}
const ALL = [["en", 1280, 800], ["ko", 390, 760], ["en", 320, 568, true], ["ko", 720, 800]], only = process.argv[2] ? ALL.filter(a => a.join(" ").includes(process.argv[2])) : ALL;
await Promise.all(only.map(a => play(a).catch(e => bad.push(a + " " + e.message.slice(0, 300)))).concat(process.argv[2] ? [] : two().catch(e => bad.push("two pages " + e.message.slice(0, 300))))); await b.close(); srv.close(); check("no page broke", !errs.length, errs);
bad.forEach(x => console.log("FAIL  " + x)); console.log(`${bad.length ? "FAILED" : "OK"} merchant: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
