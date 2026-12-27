// tests/origin-light.mjs — Origin opens with one chapter made and three laid out, never with the whole book at once.
// Until v2.600.0 all 22 chapters, more than 10,000 words, were made and laid out twice before the first picture: half a second in which nothing moved.
// Fails when more than one chapter has its words as the page opens, when more than three are laid out, when a chapter comes into sight empty (by arrow,
// by a jump, by a swipe), when the others don't follow in quiet moments, or when a chapter's words, hidden words or count are not what its state says.
//   node tests/origin-light.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("origin-light: NOT RUN, no browser here. After a change to Origin, open it, jump to chapter 22, swipe, change the Bible: no chapter may come up empty."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
for (const [lang, pct] of [["en", "30"], ["ko", "100"], ["en", "exam:B"]]){
  const say = lang + " " + pct + ": ", errs = [], p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: 704, height: 829, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); p.on("pageerror", e => errs.push(e.message.slice(0, 160)));
  await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(l => { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_one", "0"); localStorage.setItem("tp_acct_tips", "false"); localStorage.setItem("tp_house_guest", JSON.stringify({ told: 1, purse: { earned: 0, spent: 0 } })); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "koala", description: "" })); window.requestIdleCallback = f => { (window.__quiet = window.__quiet || []).push(f); return 1; }; }, lang);      // quiet moments come when this check says so
  try {
    await p.goto(base + "/origin.html", { waitUntil: "load" }); await p.waitForSelector("#panel-0 .verse"); await sleep(500);
    const now = () => p.evaluate(() => ({ made: panels.map((x, i) => x.querySelector(".verse") ? i : -1).filter(i => i >= 0), laid: panels.map((x, i) => getComputedStyle(x).contentVisibility !== "hidden" ? i : -1).filter(i => i >= 0), at: currentChapterIdx }));
    let o = await now(); check(say + "one chapter made as it opens", o.made.length === 1 && o.made[0] === o.at, JSON.stringify(o)); check(say + "no more than three laid out", o.laid.length <= 3, JSON.stringify(o));
    await p.evaluate(v => { const e = document.getElementById("globalPct"); e.value = v; e.onchange({ target: e }); }, pct); await sleep(200);
    const [lo, hi] = await p.evaluate(() => [chapterBounds().min, chapterBounds().max]);
    const seen = () => p.evaluate(() => { const x = panels[currentChapterIdx], r = x.getBoundingClientRect(); return !!x.querySelector(".verse") && Math.abs(r.x + r.width / 2 - innerWidth / 2) < 3 && x.innerText.length > 200; });
    for (const n of [lo + 1, hi]){ await p.evaluate(n => goChapter(n, true), n); check(say + "chapter " + (n + 1) + " has its words as the slide begins", await p.evaluate(() => !!panels[currentChapterIdx].querySelector(".verse"))); await sleep(450); check(say + "and stands on screen", await seen()); }
    if (hi - 1 >= lo){ const c = await p.createCDPSession(), t = (type, x) => c.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: 600 }] }); await t("touchStart", 150); for (let x = 180; x <= 520; x += 34) await t("touchMove", x); check(say + "a swipe brings a chapter with words", await p.evaluate(() => !!panels[currentChapterIdx - 1].querySelector(".verse"))); await t("touchEnd"); await sleep(600); o = await now(); check(say + "and lands on it", o.at === hi - 1 && await seen(), JSON.stringify(o)); }
    for (let i = 0; i < 60; i++){ await p.evaluate(() => { const l = window.__quiet || []; window.__quiet = []; l.forEach(f => f({ timeRemaining: () => 10, didTimeout: false })); }); if ((await now()).made.length === 22) break; await sleep(45); }
    o = await now(); check(say + "all 22 follow in quiet moments", o.made.length === 22, JSON.stringify(o.made)); check(say + "still no more than three laid out", o.laid.length <= 3, JSON.stringify(o.laid));
    const wrong = await p.evaluate(() => panels.map((x, ci) => { const s = st()[ci], hid = new Set(); let n = 0, all = 0; x.querySelectorAll(".blank").forEach(w => { const k = w.dataset.words ? w.dataset.words.split(",") : [w.dataset.v + "-" + w.dataset.w]; all += k.length; if (!w.classList.contains("not-hidden")){ n++; k.forEach(z => hid.add(z)); } }); const want = chs()[ci].verses.reduce((a, v) => a + tokenize(v[1]).filter(t => t.t === "w").length, 0), said = +(x.querySelector(".ch-score").textContent.match(/\/\s*(\d+)/) || [])[1];
      return all === want && hid.size === s.hiddenSet.size && [...hid].every(k => s.hiddenSet.has(k)) && said === n && x.querySelectorAll(".verse").length === chs()[ci].verses.length ? "" : "chapter " + (ci + 1) + " " + [all, want, hid.size, s.hiddenSet.size, said, n]; }).filter(Boolean));
    check(say + "every chapter holds what its state says", !wrong.length, wrong.slice(0, 3).join("; "));
  } catch(e){ bad.push(say + String(e.message).slice(0, 200)); }
  check(say + "no fault on the way", !errs.length, errs[0]); await p.close();
}
await b.close(); srv.close();
if (bad.length){ console.log("origin-light: " + bad.length + " wrong\n  " + bad.join("\n  ")); process.exit(1); }
console.log("origin-light: " + pass + " passed");
