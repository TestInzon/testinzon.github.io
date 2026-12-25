// tests/ending.mjs — every game's ending is seen whole (the owner's stress test of team matches, 25 Dec 2026: on the
// smallest phones the Leave button stood on "We are one!"). In a real browser with the network off: puts each game's page
// at its results, with the 3D podium's frame and with the drawn one, on twelve screens in both languages, lets
// RRG.showEnding do its work and measures. Fails if the podium or its last line lies under the bar at the top, the
// Leave button, the chat button or the edge of the screen; if somebody who scrolls is pulled back; or if a page opens
// a podium without RRG.showEnding. tests/run-all.sh runs it; without a browser it says NOT RUN.
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("ending: NOT RUN, no browser here. After a change to the results, look at the podium on a small phone and on one held sideways."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZES = [[320, 568], [360, 640], [375, 667], [360, 780], [390, 844], [412, 915], [568, 320], [844, 390], [768, 1024], [1024, 768], [1280, 720], [1440, 900]];
// the page as it stands at the results: the panels in their column, the floating buttons on
const stand = (solid) => {
  const q = i => document.getElementById(i), imp = !q("gameRecap"); window.scrollTo(0, 0);
  const show = e => { for (let n = e; n && n !== document.body; n = n.parentElement){ n.hidden = false; n.classList.remove("hidden"); if (getComputedStyle(n).display === "none") n.style.setProperty("display", "block", "important"); } };
  if (!imp && !q("stageMain").contains(q("recapPanel"))) q("stageMain").appendChild(q("recapPanel"));
  const host = imp ? q("impPodium") : q("gameRecap"); show(host); document.querySelectorAll(".p3").forEach(e => e.remove()); host.classList.toggle("p3-on", solid);
  if (!imp) [["leaveWrap"], ["sdChatPill"]].forEach(([i]) => { const e = q(i); if (e.parentElement !== document.body && !q("stageMain").contains(e)) q("stageMain").appendChild(e); e.hidden = false; show(e.parentElement === document.body ? e : e.parentElement); });
  if (q("rdBar")){ const n = q("rdBar"); n.hidden = !n.dataset.on; n.dataset.on = n.dataset.on ? "" : 1; }   // with the bar that holds Ready, and without
  if (solid){ host.insertAdjacentHTML("beforeend", '<div class="p3 p3-ready"><div class="p3-one on">We are one</div></div>'); }
  else if (!imp){ host.classList.add("risen", "won"); q("recapPodium").innerHTML = [2, 1, 3].map(p => '<div class="podium-block revealed" data-place="' + p + '"><div class="podium-top"><span class="podium-avatars"><img alt=""></span><span class="podium-names">Hezekiah</span><span class="podium-total">240 points</span></div><div class="podium-step"><span class="podium-place">' + p + "</span></div></div>").join(""); }
  if (document.body.scrollHeight < innerHeight * 3) document.body.insertAdjacentHTML("beforeend", '<div style="height:200vh"></div>');
  window.END = () => solid ? host.querySelector(".p3") : host; RRG.showEnding(window.END);
};
const look = () => { const B = e => { const r = e.getBoundingClientRect(); return r.width && r.height ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; }, s = B(window.END()), one = document.querySelector(".p3-one"), l = one && B(one);
  const over = [...document.querySelectorAll(".leave-wrap, .sd-chat-pill, .rd-bar, .topbar")].map(B).filter(Boolean).filter(p => [s, l].some(x => x && p[0] < x[2] && x[0] < p[2] && p[1] < x[3] && x[1] < p[3]));
  return { stage: s, line: l, over, out: s[1] < 0 || s[3] > innerHeight, floats: document.querySelectorAll(".leave-wrap:not([hidden]), .sd-chat-pill:not([hidden]), .rd-bar:not([hidden])").length }; };
const jobs = []; for (const f of ["fast-victorious.html", "stamp.html", "impostor.html"]) for (const solid of f[0] === "i" ? [true] : [true, false]) for (const lang of ["en", "ko"]) jobs.push([f, solid, lang]);
await Promise.all([...Array(4)].map(async () => { let j; while ((j = jobs.shift())){ const [f, solid, lang] = j, c = await b.createBrowserContext(), p = await c.newPage(); 
  await p.evaluateOnNewDocument(l => { localStorage.setItem("tp_lang", l); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", '{"name":"Guest","avatarId":"turtle","description":""}'); }, lang);
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await p.goto(base + "/" + f, { waitUntil: "load" }); await sleep(900);
  for (const [w, h] of SIZES){ await p.setViewport({ width: w, height: h, isMobile: w < 1100, hasTouch: w < 1100 }); await p.evaluate(stand, solid); await sleep(850); const r = await p.evaluate(look), n = f + " " + lang + (solid ? " 3D " : " drawn ") + w + "x" + h; check(n, !r.over.length && !r.out, r); if (f[0] !== "i") check(n + ": the floating buttons were there", r.floats >= 1, r.floats); }
  // turned while it stands; and a hand that has scrolled is left alone
  await p.setViewport({ width: 360, height: 640, isMobile: true, hasTouch: true }); await p.evaluate(stand, solid); await sleep(700); await p.setViewport({ width: 640, height: 360, isMobile: true, hasTouch: true }); await sleep(700); let r = await p.evaluate(look); check(f + " " + lang + ": turned sideways", !r.over.length && !r.out, r);
  await p.setViewport({ width: 360, height: 640, isMobile: true, hasTouch: true }); await p.evaluate(stand, solid); const y = await p.evaluate(() => { window.dispatchEvent(new Event("touchmove")); window.scrollTo(0, 333); return scrollY; }); await sleep(800); check(f + " " + lang + ": whoever scrolls is left alone", await p.evaluate(() => scrollY) === y);
  // a place shared by several: every face stands on its own step, none on the neighbour's, none outside the card
  if (!solid) for (const w of [320, 344, 390, 768]) for (const shared of [[1, 3, 1], [3, 1, 1], [2, 3, 2], [1, 1, 5]]){
    await p.setViewport({ width: w, height: 844, isMobile: true, hasTouch: true });
    const t = await p.evaluate((shared, card) => { const P = document.getElementById("recapPodium");
      P.innerHTML = [2, 1, 3].map(k => '<div class="podium-block revealed" data-place="' + k + '"><div class="podium-top"><span class="podium-avatars">' + '<img alt="">'.repeat(shared[k - 1]) + '</span><span class="podium-names">' + Array(shared[k - 1]).fill("Tabitha").join(" &\u00a0") + '</span><span class="podium-total">240</span></div><div class="podium-step"><span class="podium-place">' + k + "</span></div></div>").join("");
      const F = [...P.children].map(b => [...b.querySelectorAll("img")].map(i => i.getBoundingClientRect())), hit = [], C = P.getBoundingClientRect();
      F.forEach((a, i) => F.forEach((z, j) => { if (j > i) a.forEach(x => z.forEach(y => { if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom && y.top < x.bottom) hit.push([i, j]); })); }));
      return { hit: hit.length, out: F.flat().filter(r => r.left < Math.max(0, C.left - 2) || r.right > Math.min(innerWidth, C.right + 2)).length }; }, shared);
    check(f + " " + lang + " " + w + ": a place shared by " + shared.join(","), !t.hit && !t.out, t); }
  await c.close(); } }));
for (const f of fs.readdirSync(root).filter(f => /\.html$/.test(f))){ const s = fs.readFileSync(path.join(root, f), "utf8"), n = (s.match(/Podium3D\.(recap|round|open)\(/g) || []).length; if (n) check(f + ": every podium is shown whole", (s.match(/RRG\.showEnding\(/g) || []).length >= n); }
bad.slice(0, 25).forEach(x => console.log("FAIL  ending: " + x)); console.log("ending: " + pass + "/" + (pass + bad.length));
await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
