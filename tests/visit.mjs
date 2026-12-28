// tests/visit.mjs · two friends in one garage (visit-live.js, door.js; the owner, 28 December 2026), in a real browser with the network off and
// no 3D: two pages of one browser are the two of them. Fails when a knock doesn't reach the owner on another page; when "Let them in" doesn't bring both
// together; when they stand in different places; when a walk, a wave, a word or a photo isn't seen by the other; when a "no" to an activity
// leaves the question standing; when something reaches over the edge of the screen or can't be pressed with a finger; when leaving doesn't tell the
// other, or doesn't give the page back.   node tests/visit.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("visit: NOT RUN, no browser here. After a change to visit-live.js visit a friend's garage on a phone and on a computer."); process.exit(0); }
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x))); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--disable-webgl2", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const A = "owner000000000000000000000A1", V = "visitor0000000000000000000V1", errs = [];
/* two accounts who are friends, at home, in the pretend Firebase's memory; it stays while one page of the two is open, and a page that comes later asks for it */
function accounts(o){
  const who = { [o.A]: ["Hannah", "koala"], [o.V]: ["Benjamin", "dolphin"] }, tree = window.__tree, u = tree.users = {}, now = Date.now(); tree.presence = {};
  Object.keys(who).forEach(id => { const other = id === o.A ? o.V : o.A, w = who[id]; u[id] = { profile: { username: w[0].toLowerCase(), displayName: w[0], avatarId: w[1], description: "", friendCode: id === o.A ? "AAAA22" : "VVVV22" }, prefs: { onlineStatus: "available", showStatus: true }, friends: { [other]: { name: who[other][0], code: "x", addedAt: 1 } }, house: { born: 1, told: 1, purse: { earned: 1200, spent: 0, today: 0, dayAt: 1 } } }; tree.presence[id] = { conns: { c1: { t: now } }, lastSeen: now }; });
  const auth = firebase.auth(); auth.signInAnonymously(); const me = auth.currentUser; me.isAnonymous = false; me.displayName = who[o.me][0]; me.email = "x@example.com"; me.emailVerified = true; me.providerData = [{ providerId: "password" }];
}
async function page(ctx, me, url, lang, w, h, visit){
  const p = await ctx.newPage(), phone = w < 900; await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone }); p.on("pageerror", e => errs.push(`${lang} ${w} ${me.slice(0, 5)}: ${e.message.slice(0, 200)}`));
  await p.evaluateOnNewDocument((l, me, visit) => { try { window.__tpShared = true; window.__tpUid = me; localStorage.setItem("tp_lang", l); if (visit && !sessionStorage.__was){ sessionStorage.__was = 1; sessionStorage.setItem("tp_visit", visit); } } catch (e){} }, lang, me, visit || "");
  await p.evaluateOnNewDocument(pretendFirebase); await p.evaluateOnNewDocument(accounts, { A, V, me }); await p.goto(base + "/" + url, { waitUntil: "load" }); return p;
}
const press = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e || e.disabled) return false; e.click(); return true; }, q);
const until = async (p, f, ms = 9000, ...a) => { try { await p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a); return true; } catch (e){ return false; } };
const spot = (p, id) => p.evaluate(id => { const s = TPVisitLive.state(), q = s && s.G.place(id); return q ? [q.x, q.z] : null; }, id);
async function visit([lang, w, h]){
  const say = `${lang} ${w}: `, ctx = [await b.createBrowserContext()]; const o = await page(ctx[0], A, "settings.html", lang, w, h), v = await page(ctx[0], V, "house.html#visit", lang, w, h, A);
  check(say + "the owner is at home: one can knock", await until(v, () => !!document.querySelector('[data-vs="knock"]'), 15000), await v.evaluate(() => (document.querySelector("#hsBody") || document.body).innerText.slice(0, 300)));
  await press(v, '[data-vs="knock"]'); check(say + "the knock is heard on Settings", await until(o, () => !!document.querySelector(".vl-ask.on")));
  const nav = o.waitForNavigation({ waitUntil: "load", timeout: 15000 }).catch(() => 0); await press(o, '[data-door="yes"]'); await nav;
  const both = await Promise.all([o, v].map(p => until(p, () => window.TPVisitLive && TPVisitLive.state() && TPVisitLive.state().open && Object.keys(TPVisitLive.state().seats).length === 2, 15000)));
  check(say + "both are in the garage", both.every(Boolean), both); if (!both.every(Boolean)) return ctx[0].close(); await sleep(500);
  await v.evaluate(() => TPVisitLive.state().G.to(-1.2, 3)); await sleep(3400); let a = await spot(o, V), c = await spot(v, V); check(say + "a walk ends in the same place on both", !!a && !!c && Math.hypot(a[0] - c[0], a[1] - c[1]) < .06, [a, c]);
  check(say + "after a quiet while the buttons are see-through (quiet.js)", await until(v, () => { const e = document.querySelector(".vl"); return e.classList.contains("is-quiet") && [".vl-dock", ".vl-out"].every(q => +getComputedStyle(document.querySelector(q)).opacity < .52); }, 14000));
  await press(v, '[data-vl="wave"]'); check(say + "a wave is seen", await until(o, id => TPVisitLive.state().G.doing(id) === "wave", 3000, V));
  await press(v, '[data-vl="say"]'); await sleep(350); await press(v, '[data-vl="line"]'); check(say + "a word is heard", await until(o, () => !!document.querySelector(".vl-tags .vl-says:not([hidden])"), 3000), await o.evaluate(() => document.querySelector(".vl-tags").innerHTML.slice(0, 200)));
  await press(v, '[data-vl="play"]'); await sleep(400); check(say + "never while something is open", await v.evaluate(() => !document.querySelector(".vl").classList.contains("is-quiet")));
  const small = p => p.evaluate(() => { const r = []; document.querySelectorAll(".vl button").forEach(e => { const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).visibility === "hidden") return; if (q.left < 0 || q.right > innerWidth + .5) r.push("out: " + e.innerText); else if (q.height < 40 || q.width < 40) r.push("small: " + (e.innerText || e.getAttribute("aria-label")) + " " + Math.round(q.width) + "x" + Math.round(q.height)); else if (!(e.innerText.trim() || e.getAttribute("aria-label"))) r.push("no name"); }); return r; });
  check(say + "five things to do together", await v.evaluate(() => document.querySelectorAll(".vl-games [data-g]").length === 5)); let s = await small(v); check(say + "every button is on the screen, with a name, large enough for a finger", !s.length, s);
  await press(v, '[data-g="stamp"]'); check(say + "the other one is asked", await until(o, () => !!document.querySelector('.vl [data-vl="goNo"]'), 4000)); await sleep(300); s = await small(o); check(say + "the question as well", !s.length, s);
  await press(o, '[data-vl="goNo"]'); check(say + "a no ends it, and says so kindly", await until(v, () => !document.querySelector('.vl [data-vl="goNow"]') && document.querySelector(".vl-line").innerText.length > 8, 5000));
  await press(o, '[data-vl="photo"]'); check(say + "one photo, on both", (await Promise.all([o, v].map(p => until(p, () => !!document.querySelector(".vl-photo img") && document.querySelector(".vl-photo img").naturalWidth > 600, 12000)))).every(Boolean)); await press(v, '.vl-photo [data-vl="shut"], [data-vl="shut"]');
  check(say + "what lies under it can't be reached", await v.evaluate(() => document.querySelector("#topbar").inert === true));
  await press(v, '.vl-top [data-vl="leave"]'); check(say + "whoever leaves has the ordinary page again", await until(v, () => !TPVisitLive.on() && !document.documentElement.classList.contains("vl-on") && !document.querySelector("#topbar").inert, 5000)); check(say + "and the owner sees them go", await until(o, () => Object.keys(TPVisitLive.state().seats).length === 1, 5000));
  await press(o, '[data-vl="shut"]'); await press(o, '.vl-top [data-vl="leave"]'); check(say + "the garage closes behind the owner, and nothing of it stays", await until(o, () => !TPVisitLive.on(), 5000) && await until(o, () => !Object.values(window.__tree.rooms || {}).some(r => r.game === "visit"), 4000), await o.evaluate(() => window.__tree.rooms));
  await ctx[0].close();
}
await Promise.all([["en", 390, 760], ["ko", 320, 568], ["ko", 1280, 720]].map(j => visit(j).catch(e => bad.push(j.join(" ") + ": " + e.message.slice(0, 300)))));
check("no page stumbled", !errs.length, errs.slice(0, 6));
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  " + x)); console.log(`visit: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
