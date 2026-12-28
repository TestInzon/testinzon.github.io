// tests/glide.mjs — (the owner, 25 December 2026: "smoothen the transition when clicking
// Edit mode so as if the elements move to their new spots"). Opens Profile in a real
// browser with the network off, presses Edit mode, the character picker, Save, Cancel and
// Escape, holds the movement still at many moments and compares neighbours.
// Fails if: anything visible jumps (moves far between two moments, or stands elsewhere
// before the first or after the last), something fades the wrong way, a copy, style or
// animation is left behind, the page scrolls by itself, typing or a second press during
// the movement is lost, or a person who asked for less motion gets any.
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("glide: NOT RUN, no browser here. After a change to Profile's card or glide.js, watch Edit mode open and close, slowed down."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = []; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Runs in the page: what is on screen now, and one held movement.
const kit = () => {
  window.G = {
    ids: () => CARD_PARTS.map(p => p.id).concat("statsPanel"),
    // where a part's picture stands: itself or its copy, whichever is stronger
    see(){ const out = {}, sx = scrollX, sy = scrollY; const put = (id, e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return; const o = +getComputedStyle(e).opacity; if (!out[id] || out[id].o < o) out[id] = { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height, o }; };
      G.ids().forEach(id => put(id, document.getElementById(id))); document.querySelectorAll("[data-glide-copy][data-of]").forEach(e => put(e.dataset.of, e)); const p = document.getElementById("profilePanel").getBoundingClientRect(); out.panel = { x: p.left, y: p.top + sy, w: p.width, h: p.height, o: 1 }; return out; },
    anims: () => document.getAnimations().filter(a => a.effect && a.effect.getTiming().duration === TPGlide.MS),
    hold(){ const so = window.setTimeout, real = Element.prototype.animate; window.setTimeout = (f, ms, ...a) => ms === TPGlide.MS + 400 ? 0 : so(f, ms, ...a); Element.prototype.animate = function(){ const a = real.apply(this, arguments); a.pause(); return a; }; return () => { window.setTimeout = so; Element.prototype.animate = real; }; },
    left: () => document.querySelectorAll("[data-glide-copy]").length + G.anims().length + G.ids().filter(id => document.getElementById(id).style.transformOrigin).length + ["position", "overflow", "height"].filter(k => document.getElementById("profilePanel").style[k]).length + (document.getElementById("profileWrap").style.minHeight ? 1 : 0) + (document.documentElement.style.overflowAnchor ? 1 : 0),
    // press, held; then every moment in turn, then let go
    film(sel){ const sy = scrollY, before = G.see(), free = G.hold(); document.querySelector(sel).click(); free(); const n = G.anims().length, shots = []; for (let t = 0; t <= TPGlide.MS; t += 20){ G.anims().forEach(a => { a.currentTime = Math.min(t, TPGlide.MS - .01); }); shots.push(G.see()); } const copies = [...document.querySelectorAll("[data-glide-copy]")].filter(e => e.dataset.of), dead = copies.every(e => e.inert && e.getAttribute("aria-hidden") === "true" && !e.id && getComputedStyle(e).pointerEvents === "none"); TPGlide.stop(); return { before, shots, after: G.see(), n, dead, copies: copies.length, left: G.left(), scrolled: scrollY - sy, h: innerHeight }; }
  };
};
function judge(name, f, dir){
  check(name + ": it moves", f.n > 5, f.n); check(name + ": nothing left behind", !f.left, f.left); check(name + ": copies can't be pressed or read out", f.dead);
  const far = (a, c) => Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y)), jumps = [];
  for (const id in f.shots[0]) if (f.before[id] && f.shots[0][id].o > .05 && !(id === "statsPanel" && Math.min(f.before[id].y, f.after[id].y) > f.h * 1.5) && // far under the screen it is spared
     far(f.before[id], f.shots[0][id]) > 2) jumps.push([id, "starts elsewhere", far(f.before[id], f.shots[0][id])]);
  for (const id in f.before) if (f.before[id].o > .5 && !(f.shots[0][id] && f.shots[0][id].o > .5)) jumps.push([id, "vanishes at once"]);
  for (const id in f.after){ const e = f.shots.at(-1)[id]; if (!e || far(e, f.after[id]) > 1.5 || Math.abs(e.o - f.after[id].o) > .06 || Math.abs(e.h - f.after[id].h) > 1.5) jumps.push([id, "jumps at the end"]); if (!f.before[id] && f.shots[0][id] && f.shots[0][id].o > .05) jumps.push([id, "appears at once"]); }
  // in 20 ms nothing may cover more than a fifth of its whole way (12 px always may)
  const way = {}; for (const id in f.shots[0]) if (f.shots.at(-1)[id]) way[id] = far(f.shots[0][id], f.shots.at(-1)[id]);
  const longest = Math.max(...Object.values(way), Math.abs(f.before.panel.h - f.after.panel.h), 60);
  for (let i = 1; i < f.shots.length; i++) for (const id in f.shots[i]){ const a = f.shots[i - 1][id], c = f.shots[i][id]; if (a && Math.min(a.o, c.o) > .15 && far(a, c) > Math.max(12, longest * .2)) jumps.push([id, i * 20, Math.round(far(a, c))]); }
  for (let i = 1; i < f.shots.length; i++) if (Math.abs(f.shots[i].panel.h - f.shots[i - 1].panel.h) > Math.max(12, longest * .2)) jumps.push(["the card's edge", i * 20]);
  check(name + ": no jump anywhere", !jumps.length, jumps.slice(0, 4));
  check(name + ": the page doesn't scroll by itself", !f.scrolled, f.scrolled);
  // one direction: the hint and the character button come down on the way in, go up on the way out
  const ys = f.shots.map(s => s.editHint).filter(s => s && s.o > .02).map(s => s.y); if (dir) check(name + ": fades " + (dir > 0 ? "downwards" : "upwards"), ys.length > 3 && (ys.at(-1) - ys[0]) * dir > 3, ys.slice(0, 2));
}
async function open(w, h, lang, theme, hash = "", calm = false){
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e).slice(0, 160)));
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 800, hasTouch: w < 800 }); if (calm) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.evaluateOnNewDocument((l, t) => { localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace of long names", avatarId: "koala", description: "Reads before sunrise, and once more after the last bus home, most days of the week" })); localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); }, lang, theme);
  await p.goto(base + "/profile.html" + hash, { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => typeof CARD_PARTS !== "undefined" && document.getElementById("profileName").textContent !== "Player", { timeout: 9000, polling: 100 }); await sleep(500); await p.evaluate(kit); return p;
}
async function walk(w, h, lang, theme){
  const p = await open(w, h, lang, theme), n = `${w}x${h} ${lang} ${theme}`;
  judge(n + " on", await p.evaluate(() => G.film("#editModeToggle")), 1);
  judge(n + " picker opens", await p.evaluate(() => { const s = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = () => {}; const f = G.film("#edCharBtn"); Element.prototype.scrollIntoView = s; return f; }), 0);
  judge(n + " picker closes", await p.evaluate(() => G.film("#edCharBtn")), 0);
  await p.evaluate(() => { document.querySelector("#edCharBtn").click(); TPGlide.stop(); }); await sleep(500); await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await sleep(60);
  judge(n + " cancel with the picker open", await p.evaluate(() => G.film("#edCancelBtn")), -1);
  await p.evaluate(() => { document.querySelector("#editModeToggle").click(); TPGlide.stop(); scrollTo({ top: 60, behavior: "instant" }); }); await sleep(60);
  judge(n + " off, page scrolled", await p.evaluate(() => G.film("#editModeToggle")), -1);
  // turned back half-way: it goes on from what is on screen
  const back = await p.evaluate(() => { const out = []; for (const at of [60, 150, 260]){ const free = G.hold(); document.querySelector("#editModeToggle").click(); G.anims().forEach(a => { a.currentTime = at; }); const a = G.see(); document.querySelector("#editModeToggle").click(); G.anims().forEach(a => { a.currentTime = 0; }); const c = G.see(); free(); for (const id in a) if (a[id].o > .3 && (!c[id] || Math.abs(a[id].y - c[id].y) > 2 || Math.abs(a[id].x - c[id].x) > 2 || Math.abs(a[id].o - c[id].o) > .08)) out.push([at, id, a[id], c[id]]); TPGlide.stop(); if (document.querySelector("#editModeToggle").checked) out.push("still on"); } return out; });
  check(n + ": turned back half-way, nothing jumps", !back.length, back.slice(0, 2));
  // at full speed: type at once, press at once, press like mad
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.click("#editModeToggle"); await p.focus("#edNameInput"); await p.keyboard.type("!"); check(n + ": typing in the first moments counts", await p.evaluate(() => document.activeElement.id === "edNameInput" && /!/.test(document.activeElement.value) && prof.editing), await p.evaluate(() => document.querySelector("#edNameInput").value));
  await p.evaluate(() => { const e = document.querySelector("#edNameInput"); e.value = "Ruth"; }); await p.keyboard.press("Enter"); await sleep(700);
  await p.waitForFunction(() => !TPGlide.busy(), { timeout: 4000 }).catch(() => 0);   // "Saved" opens its own line a moment later
  const saved = await p.evaluate(() => ({ e: prof.editing, name: document.querySelector("#profileName").textContent, left: G.left(), said: document.querySelector("#profileStatus").textContent, h: document.querySelector("#profileName").getClientRects().length })); check(n + ": Enter saves during or after it", !saved.e && saved.name === "Ruth" && !saved.left && saved.said && saved.h, saved);
  await p.evaluate(async () => { const t = document.querySelector("#editModeToggle"); for (let i = 0; i < 9; i++){ t.click(); await new Promise(r => setTimeout(r, [0, 30, 90, 200][i % 4])); } }); await sleep(1000);
  check(n + ": nine quick presses end where the switch says", await p.evaluate(() => { const t = document.querySelector("#editModeToggle").checked; return t && prof.editing && document.querySelector("#edNameInput").getClientRects().length > 0 && !document.querySelector("#profileName").getClientRects().length && !G.left(); }));
  await p.focus("#edDescInput"); await p.keyboard.press("Escape"); await sleep(700); check(n + ": Escape cancels and leaves nothing", await p.waitForFunction(() => !prof.editing && !G.left(), { timeout: 8000, polling: 100 }).then(() => true, () => false));
  check(n + ": no wider than the screen, no errors", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !p.errs.length, p.errs); await p.close();
}
async function others(){
  const c = await open(390, 844, "en", "light", "", true); const r = await c.evaluate(() => { document.querySelector("#editModeToggle").click(); const a = [G.anims().length, G.left(), prof.editing]; document.querySelector("#edCancelBtn").click(); return a.concat(G.left(), prof.editing); }); check("less motion asked for: a plain change", r.join() === "0,0,true,0,false", r); await c.close();
  const e = await open(390, 844, "en", "light", "#edit"); const v = await e.evaluate(() => ({ on: prof.editing, t: document.querySelector("#editModeToggle").checked, y: document.querySelector("#profilePanel").getBoundingClientRect().top, left: G.left(), hash: location.hash })); check("an arrival at #edit lands, open and still", v.on && v.t && v.y >= 60 && v.y < 150 && !v.left && !v.hash, v); await e.close();
  const s = await open(320, 568, "en", "light"); await s.evaluate(() => { for (const q of ["#editModeToggle", "#edCharBtn"]){ document.querySelector(q).click(); TPGlide.stop(); } }); await sleep(700); await s.evaluate(() => document.querySelector("#edSaveBtn").scrollIntoView({ block: "center", behavior: "instant" })); await sleep(80);
  await s.evaluate(() => document.querySelector("#edSaveBtn").click()); await sleep(1300); const c2 = await s.evaluate(() => ({ y: Math.round(document.querySelector("#profileButtons").getBoundingClientRect().top), h: innerHeight, left: G.left() })); check("saved from far down: the card is on screen after", c2.y >= 80 && c2.y < c2.h && !c2.left, c2); await s.close();
}
await Promise.all([walk(390, 844, "en", "light"), walk(320, 568, "ko", "dark"), walk(1440, 900, "ko", "light"), walk(844, 390, "en", "dark"), others()]);
console.log(`glide: ${pass}/${pass + bad.length}` + (bad.length ? "\n  " + bad.join("\n  ") : "")); await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
