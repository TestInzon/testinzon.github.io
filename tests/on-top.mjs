// tests/on-top.mjs — nothing that floats lies on a button when a screen opens (found in the stress test of 28 Dec 2026: on a
// small phone "Leave game" in the corner covered the left end of "Try again" after a round alone; every check before looked at
// the panel's height, none at what lies over it). In a real browser with the network off: both races, alone, at the
// set-up and at the result with everything a result can hold (best self, new verses, a badge), and at the result with bots,
// nine sizes, English and Korean. Every button that is whole in the window as the screen opens must be the thing one touches,
// from its left end to its right. Fails too if the way out is missing, or if on a wide screen it left its corner.
// The small message of a lobby ("You're in the Purple team now.") must stand above the bar with Leave and Start.
// tests/run-all.sh runs it; without a browser it says NOT RUN.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("on-top: NOT RUN, no browser here. After a change to a result, look at it on a small phone (360 x 640): does anything that floats lie on a button?"); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZES = [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [768, 1024], [884, 900], [1280, 720], [1440, 900]];
// every button that is whole in the window: what is touched along it? (Below, the row of buttons is pushed down bit by bit, as badges and new verses do.)
const look = () => {
  const out = [];
  document.querySelectorAll("#stageMain button").forEach(x => {
    const r = x.getBoundingClientRect(); if (!r.width || !x.checkVisibility() || r.top < 0 || r.bottom > innerHeight) return;
    for (const f of [.04, .25, .5, .75, .96]){ const e = document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2); if (!e || x.contains(e) || e.contains(x)) continue;
      let n = e; while (n && n !== document.body && getComputedStyle(n).position !== "fixed") n = n.parentElement; if (!n || n === document.body || n.contains(x) || n.classList.contains("topbar")) continue;
      out.push((x.id || x.textContent.trim().slice(0, 24)) + " under " + (n.id || n.className)); break; } });
  return out;
};
const jobs = []; for (const g of ["fast-victorious", "stamp"]) for (const lang of ["en", "ko"]) jobs.push([g, lang]);
await Promise.all(jobs.map(async ([g, lang]) => {
  const p = await (await b.createBrowserContext()).newPage(), errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 200)));
  await p.evaluateOnNewDocument(l => { try { localStorage.tp_lang = l; localStorage.tp_theme = "light"; localStorage.tp_tips = "off"; const D = new Date(); localStorage.tp_slow = JSON.stringify({ d: D.getFullYear() + "-" + (D.getMonth() + 1) + "-" + D.getDate(), n: 2 });   /* the notice for a slow device finds its own free place (tests/slow-notice.mjs) */ localStorage.rrgGuestProfile = JSON.stringify({ name: "Ruth", avatarId: "koala", description: "" }); localStorage.tp_house_guest = JSON.stringify({ born: 1, told: 1, shells: 40, log: [] }); } catch(e){} }, lang);
  await p.setViewport({ width: 360, height: 640 }); await p.goto(base + "/" + g + ".html", { waitUntil: "load" }); await p.waitForFunction(() => typeof sdApplyStage === "function" && !document.documentElement.classList.contains("sd-restoring"), { timeout: 20000 });
  await p.addStyleTag({ content: "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}" });
  for (const st of ["choose", "result"]) for (const [w, h] of SIZES){
    await p.setViewport({ width: w, height: h });
    const way = await p.evaluate(async s => { sdStage.soloPhase = s; if (s === "choose") sdSetChooseStep("solo"); else { const R = document.getElementById("resultPanel"); R.classList.remove("hidden"); if (!document.getElementById("tPush")){ const d = document.createElement("div"); d.id = "tPush"; R.querySelector(".after-row").before(d); } } sdStage.key = ""; sdApplyStage(); await new Promise(r => setTimeout(r, 180)); scrollTo(0, 0);
      const L = document.getElementById("leaveWrap"), r = L.getBoundingClientRect(); return { on: !L.hidden && L.checkVisibility(), corner: getComputedStyle(L).position === "fixed", row: !!L.closest(".after-row"), b: r.bottom }; }, st);
    if (st === "result"){ check([g, lang, w + "x" + h].join(" ") + ": the way out is there", way.on, way); check([g, lang, w + "x" + h].join(" ") + ": " + (w < 1100 ? "under the other ways on" : "in its corner"), w < 1100 ? way.row && !way.corner : way.corner, way); }
    const found = new Set();
    for (const push of st === "result" ? [0, 40, 80, 120, 160, 200, 240, 300, 360, 420] : [0]){
      await p.evaluate(async n => { const d = document.getElementById("tPush"); if (d) d.style.height = n + "px"; await new Promise(r => requestAnimationFrame(r)); }, push);
      (await p.evaluate(look)).forEach(x => found.add(x));
    }
    check([g, lang, st, w + "x" + h].join(" ") + ": nothing floats over a button", !found.size, [...found]);
  }
  // the small message ("You're in the Purple team now.") comes above the lobby's bar, and is at the foot again without one
  for (const [w, h] of SIZES){ await p.setViewport({ width: w, height: h });
    const r = await p.evaluate(async () => { const b = document.getElementById("pgBar"); document.body.appendChild(b); for (let i = 0; i < 20; i++){ b.hidden = false; RRG.toast("Bartholomew, you're in the Purple team now."); await new Promise(r => setTimeout(r, 60)); if (!b.hidden) break; }   // without a lobby the page itself puts the bar away again when it next looks: then once more
      const t = document.getElementById("rrgToast").getBoundingClientRect(), f = b.getBoundingClientRect(); b.hidden = true; RRG.toast("Copied"); await new Promise(r => setTimeout(r, 60)); return { over: t.bottom - f.top, bar: f.height, foot: innerHeight - (innerWidth < 1100 && document.querySelector(".leave-wrap:not([hidden])") ? 64 : 0) - document.getElementById("rrgToast").getBoundingClientRect().bottom, in: t.left >= 0 && t.right <= innerWidth && t.top > 0 }; });
    check([g, lang, "lobby", w + "x" + h].join(" ") + ": a small message stands above the bar", r.bar > 40 && r.over <= 0 && r.in, r); check([g, lang, w + "x" + h].join(" ") + ": and at the foot without one, above Leave game", r.foot >= 0 && r.foot < 40, r);
    // the bar can come while a message or an invite is up (back from a match with an achievement in the air): both climb above it
    const c = await p.evaluate(async () => { const b = document.getElementById("pgBar"), wait = n => new Promise(r => setTimeout(r, n)), o = {}; RRG.toast("Achievement: Faithful witness", 9000); const i = document.createElement("div"); i.className = "invite-banner show"; i.innerHTML = '<div class="ib-text">Bartholomew invited you</div><div class="ib-actions"><button>Join</button><button>Not now</button></div>'; document.body.appendChild(i); rrgAboveBar(i);
      for (let n = 0; n < 20; n++){ b.hidden = false; await wait(80); if (!b.hidden) break; } const f = b.getBoundingClientRect(); o.toast = Math.round(document.getElementById("rrgToast").getBoundingClientRect().bottom - f.top); o.invite = Math.round(i.getBoundingClientRect().bottom - f.top); o.bar = f.height; b.hidden = true; i.remove();
      // and while "Leave game?" is asked at the foot, a message keeps off its answers
      const L = document.getElementById("leaveWrap"), q = L && L.querySelector(".confirm-box"); if (q && L.checkVisibility()){ const was = q.hidden; q.hidden = false; RRG.toast("Achievement: Faithful witness"); await wait(80); const t = document.getElementById("rrgToast").getBoundingClientRect(), k = q.getBoundingClientRect(); o.asked = !(t.bottom <= k.top || t.top >= k.bottom || t.right <= k.left || t.left >= k.right); q.hidden = was; } return o; });
    check([g, lang, "lobby", w + "x" + h].join(" ") + ": what was up before the bar came climbs above it", c.bar > 40 && c.toast <= 0 && c.invite <= 0, c); check([g, lang, w + "x" + h].join(" ") + ": a message keeps off Leave game's answers", c.asked === false, c); }
  check(g + " " + lang + ": nothing broke", !errs.length, errs.slice(0, 3)); await p.close();
}));
await b.close(); srv.close();
if (bad.length){ console.log("on-top: " + bad.length + " FAILED\n  " + bad.slice(0, 40).join("\n  ")); process.exit(1); }
console.log("on-top: all " + pass + " passed (both races alone, set-up and result, a lobby's small message, nine sizes, English and Korean)");
