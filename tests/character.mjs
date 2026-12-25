// tests/character.mjs — changing the character without leaving the page, seeing its face close, and Edit mode from what
// is tapped on Profile (the owner, 25 Dec 2026). In a real browser with the network off, as a guest, English and Korean,
// light and dark, from a small phone to a computer.
// Fails if: the photo in the panel at the top right doesn't open the window; the window is cut off or its button out of
// reach; closing or looking changes anything; choosing doesn't change the picture at the top right; the close look isn't
// sharp, shows another colour or stays in the way; a tap on Profile doesn't land on what was tapped; marking words counts as a tap.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("character: NOT RUN, no browser here. After a change, press the photo in the panel at the top right on a phone."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = [], sleep = ms => new Promise(r => setTimeout(r, ms));
async function open(url, o){
  const c = await b.createBrowserContext(), p = await c.newPage(); p.shut = () => c.close().catch(() => 0); p.errs = []; p.on("pageerror", e => p.errs.push(String(e).slice(0, 160)));
  await p.setViewport({ width: o.w, height: o.h, isMobile: o.w < 900, hasTouch: o.w < 900 }); if (o.calm) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.evaluateOnNewDocument((l, t, a) => { try { if (localStorage.seeded) return; localStorage.seeded = 1; localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Guest", avatarId: a, description: "" })); } catch (e){} }, o.ko ? "ko" : "en", o.dark ? "dark" : "light", o.is || "turtle");
  await p.goto(base + "/" + url, { waitUntil: "load" }); await p.waitForFunction(() => { const c = document.getElementById("profileChipBtn"); return c && c.getClientRects().length && window.TPCharacter; }, { timeout: 20000 }); await sleep(700);
  p.hit = async s => { const at = await p.evaluate(async s => {   // a finger waits until the thing stands still, however busy the computer
    const place = () => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, till = performance.now() + 5000; let was = place(), same = 0;
    while (was && same < 4 && performance.now() < till){ await new Promise(f => requestAnimationFrame(f)); const now = place(); same = now && Math.abs(now[0] - was[0]) < .5 && Math.abs(now[1] - was[1]) < .5 ? same + 1 : 0; was = now; }
    return was;
  }, s); if (!at) throw new Error("no " + s); if (o.w < 900) await p.touchscreen.tap(...at); else await p.mouse.click(...at); };
  p.till = (f, ...a) => p.waitForFunction(f, { timeout: 8000, polling: 50 }, ...a).then(() => true, () => false);
  p.settled = () => p.till(() => { const n = document.querySelector("#characterSheet .car-near"); return !!n && ![n, n.querySelector(".car-big")].some(e => e.getAnimations().some(a => a.playState === "running")); });   // grown all the way, however busy the computer
  return p;
}
const OLD = /chick|eagle|lion|sheep|tiger/, pic = () => (document.querySelector("#profileChipBtn img") || {}).src || "", mine = () => localStorage.rrgGuestProfile;
async function quick(url, o){
  const p = await open(url, o), n = url + " " + o.w + "x" + o.h + (o.ko ? " KO" : " EN") + (o.dark ? " dark" : "") + (o.calm ? " calm" : ""), check = (w, ok, x) => { if (ok) pass++; else bad.push(n + ": " + w + (x === undefined ? "" : " " + JSON.stringify(x))); };
  try {
    const was = await p.evaluate(mine), pill = await p.evaluate(pic);
    await p.hit("#profileChipBtn"); await p.till(() => document.getElementById("ppPhotoBtn") && document.getElementById("ppPhotoBtn").getClientRects().length); await sleep(350); check("who you are stands in the panel once", await p.evaluate(() => { const b = document.getElementById("ppPhotoBtn").closest("[role=dialog],.profile-panel,.pp-panel") || document.getElementById("ppPhotoBtn").parentNode.parentNode; return b.querySelectorAll("a[href*='profile.html']").length; }) === 1); await p.hit("#ppPhotoBtn");
    check("the photo opens the window", await p.till(() => { const s = document.getElementById("characterSheet"); return s && !s.hidden; })); await sleep(450);
    const see = () => p.evaluate(() => {
      const q = s => document.querySelector("#characterSheet " + s), R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, c = R(q(".cp-card")), y = R(q(".cp-yes")), x = R(q(".cp-x")), at = document.elementFromPoint((y[0] + y[2]) / 2, (y[1] + y[3]) / 2);
      return { inside: c[0] >= 0 && c[1] >= 0 && c[2] <= innerWidth && c[3] <= innerHeight, reach: y[1] >= 0 && y[3] <= innerHeight && x[1] >= 0, wide: q(".cp-card").scrollWidth > q(".cp-card").clientWidth, ids: [...document.querySelectorAll("#characterSheet .car-card")].map(e => e.dataset.avatar), front: q(".car-card.front").dataset.avatar, gaps: [...document.querySelectorAll("#characterSheet .car-card img")].filter(i => i.closest(".car-card").style.visibility !== "hidden" && !(i.complete && i.naturalWidth)).length, yes: q(".cp-yes").textContent, off: q(".cp-yes").classList.contains("off"), top: !!at && !!at.closest(".cp-go"), focus: q(".cp-card").contains(document.activeElement), eyes: document.querySelectorAll("#characterSheet .eye-opt").length };
    });
    let s = await see(); check("whole on the screen, its button in reach", s.inside && s.reach && !s.wide && s.top, s); check("ten characters, none of the first five, no gaps", s.ids.length === 10 && !s.ids.some(i => OLD.test(i)) && !s.gaps, s); check("today's in the middle, nothing to press yet, the keyboard inside", s.front === (o.is || "turtle") && s.off && s.focus && s.eyes === 7, s);
    // the face close by
    await p.hit("#characterSheet .car-card.front .car-face"); check("a tap on the one in front brings its face close, sharp", await p.till(() => { const i = [...document.querySelectorAll("#characterSheet .car-near .car-big span img")]; return i.length && i.every(x => x.naturalWidth === 768); })); await p.settled();
    const near = () => p.evaluate(() => { const c = document.querySelector("#characterSheet .car-near"); if (!c) return null; const r = c.getBoundingClientRect(), t = c.parentNode.getBoundingClientRect(), i = c.querySelector(".car-big").getBoundingClientRect(), f = document.querySelector("#characterSheet .car-face").getBoundingClientRect(); return { fills: Math.abs(r.width - t.width) < 2 && Math.abs(r.height - t.height) < 2 && i.width >= r.width - 1 && i.height >= r.height - 1, big: r.width / f.width, src: [...c.querySelectorAll("span img")].map(x => x.src.split("/").pop().split("?")[0]), focus: c.contains(document.activeElement), said: c.querySelector("button").getAttribute("aria-label") }; });
    let c = await near(); check("it fills the ring's place, and the keyboard is on the way back", c && c.fills && c.focus && c.said.length > 6, c);
    await p.keyboard.press("Escape"); check("Escape goes back out, the window stays", await p.till(() => !document.querySelector("#characterSheet .car-near") && !document.getElementById("characterSheet").hidden && document.activeElement.classList.contains("front")));
    await p.hit('#characterSheet .eye-opt[data-eye="green"]'); await p.till(() => [...document.querySelectorAll('#characterSheet .car-near span img')].some(i => /-e-green/.test(i.src))); await p.settled(); c = await near(); check("another eye colour comes close by itself, in that colour", c && c.src.some(x => /-e-green/.test(x)), c); s = await see(); check("and can be taken, still in reach", !s.off && s.reach && s.top && s.yes.length > 3, s);
    await p.hit("#characterSheet .car-far"); check("a tap goes back out", await p.till(() => !document.querySelector("#characterSheet .car-near"))); check("looking saves nothing", (await p.evaluate(mine)) === was);
    await p.evaluate(() => document.querySelector("#characterSheet .cp-x").click()); await sleep(200); check("closing changes nothing, and the keyboard is back at the top right", (await p.evaluate(mine)) === was && (await p.evaluate(pic)) === pill && (await p.evaluate(() => document.getElementById("characterSheet").hidden && document.activeElement !== document.body)));
    // another character
    await p.evaluate(() => TPCharacter.open({ from: document.getElementById("profileChipBtn") })); await p.till(() => !document.getElementById("characterSheet").hidden); await sleep(300); await p.evaluate(() => document.querySelector("#characterSheet [data-car-next]").click()); await sleep(450); s = await see(); check("turned to the next one, and it can be taken", s.front !== (o.is || "turtle") && !s.off && s.reach, s); const next = s.front;
    if (o.w < 900){ await p.hit("#characterSheet .car-card.front .car-face"); await p.till(() => !!document.querySelector("#characterSheet .car-near")); await p.settled(); const r = await p.evaluate(() => { const r = document.querySelector("#characterSheet .car-near").getBoundingClientRect(); return [r.left + r.width * .7, r.top + r.height / 2]; }), d = await p.createCDPSession(), t = (type, x) => d.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: r[1] }] }); await t("touchStart", r[0]); for (let i = 1; i <= 5; i++) await t("touchMove", r[0] - i * 18); await t("touchEnd"); await p.till(() => !document.querySelector("#characterSheet .car-near")); s = await see(); check("a swipe on the close face goes to the next one", s.front !== next && !(await near()), s); await p.evaluate(() => document.querySelector("#characterSheet [data-car-prev]").click()); await sleep(400); }
    await p.hit("#characterSheet .cp-yes"); check("taken: kept, and the picture at the top right is the new one", await p.till(id => { const i = document.querySelector("#profileChipBtn img"); return JSON.parse(localStorage.rrgGuestProfile).avatarId === id && i && i.src.includes(id); }, next), next); check("and the window goes by itself", await p.till(() => document.getElementById("characterSheet").hidden));
    // and once more on the same page: whatever the last time left behind, it answers again
    await p.evaluate(() => TPCharacter.open({ from: document.getElementById("profileChipBtn") })); await p.till(() => !document.getElementById("characterSheet").hidden); await sleep(300); check("opened again, the keyboard is in the ring", await p.evaluate(() => document.activeElement.classList.contains("front")));
    await p.hit("#characterSheet [data-car-prev]"); check("and it turns again", await p.till(id => document.querySelector("#characterSheet .car-card.front").dataset.avatar !== id, next)); await p.evaluate(() => document.querySelector("#characterSheet .cp-x").click());
    check("no errors", !p.errs.length, p.errs);
  } catch (e){ check("broke: " + e.message.slice(0, 160), false); } await p.shut();
}
async function taps(o){
  const n = "profile taps " + o.w + (o.ko ? " KO" : " EN"), check = (w, ok, x) => { if (ok) pass++; else bad.push(n + ": " + w + (x === undefined ? "" : " " + JSON.stringify(x))); }; let p;
  try {
    for (const [q, to] of [["#profileAvatar", ".car-card.front"], ["#profileName", "input"], ["#profileDesc", "input, textarea"]]){
      p = await open("profile.html", o); check(q + " says it can be pressed", await p.evaluate(q => { const e = document.querySelector(q); return e.getAttribute("role") === "button" && e.tabIndex === 0 && (e.getAttribute("aria-label") || "").length > 3 && getComputedStyle(e).cursor === "pointer"; }, q));
      if (q === "#profileName" && o.w >= 900){ const r = await p.evaluate(q => { const g = document.createRange(); g.selectNodeContents(document.querySelector(q)); const r = g.getBoundingClientRect(); return [r.left + 2, r.right - 2, r.top + r.height / 2]; }, q); await p.mouse.move(r[0], r[2]); await p.mouse.down(); await p.mouse.move(r[1], r[2], { steps: 6 }); await p.mouse.up(); await sleep(300); check("marking the words isn't a tap", await p.evaluate(() => !prof.editing)); await p.evaluate(() => getSelection().removeAllRanges()); }
      await p.hit(q); check(q + " turns on Edit mode and lands there", await p.till(to => prof.editing && document.activeElement.matches(to), to), await p.evaluate(() => [prof.editing, document.activeElement.id, document.activeElement.className])); await sleep(700);
      check(q + ": what it landed on is on the screen", await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })); check(q + ": no errors", !p.errs.length, p.errs); await p.shut();
    }
  } catch (e){ check("broke: " + e.message.slice(0, 160), false); if (p) await p.shut(); }
}
const only = process.argv[2], jobs = [["home.html", { w: 390, h: 844 }], ["home.html", { w: 320, h: 568, ko: 1, dark: 1, is: "koala" }], ["origin.html", { w: 1440, h: 900, ko: 1, is: "cockatoo" }], ["origin.html", { w: 360, h: 640, dark: 1, is: "dolphin" }], ["stamp.html", { w: 884, h: 1104, ko: 1, is: "magpie" }], ["friends.html", { w: 667, h: 375, dark: 1, is: "wallaby" }], ["house.html", { w: 800, h: 360, ko: 1 }], ["settings.html", { w: 390, h: 844, ko: 1, calm: 1, is: "kangaroo" }]].filter(j => !only || j[0].startsWith(only)).map(j => () => quick(...j));
if (!only || /^profile/.test(only)) jobs.push(() => taps({ w: 390, h: 844 }), () => taps({ w: 1440, h: 900, ko: 1 }));
await Promise.all([...Array(+process.env.CH_N || 3)].map(async () => { let j; while ((j = jobs.shift())) await j(); }));
bad.slice(0, 25).forEach(x => console.log("FAIL  character: " + x)); console.log("character: " + pass + "/" + (pass + bad.length));
await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
