// tests/round-rows.mjs: in a round every part stands in its own row, at every width.
// Why (January 2, 2027, seen while playing three together): on a tablet held upright the verse in Stamp the Word stood 162 px too low
// and lay over all the words to tap. Its "top" was meant for phones, where the verse stays in sight while one scrolls; wider, it was pushed down by it.
//   node tests/round-rows.mjs [stamp | fast-victorious]   SAVE=<dir> keeps the pictures. Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), SAVE = process.env.SAVE;
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("round-rows: NOT RUN, no browser here. After a change to a round, look at Stamp and Fast & Victorious 820 px wide."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port, nap = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + (typeof x === "string" ? x : JSON.stringify(x)))); };

async function page(o){ const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: o.w, height: o.h, isMobile: o.w < 1100, hasTouch: o.w < 1100 }); if (o.still) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.evaluateOnNewDocument(o => { const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(k){ return /webgl/.test(k) ? null : gc.apply(this, arguments); };
    const into = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function(x){ into.call(this, Object.assign({}, x, { behavior: "instant" })); };
    localStorage.setItem("tp_lang", o.lang); localStorage.setItem("tp_theme", o.theme); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: o.name || "Mia", avatarId: "turtle", description: "" }));
    localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })); }, o); return p; }
const until = async (p, f, ms) => { try { await p.waitForFunction(f, { timeout: ms, polling: 50 }); } catch (e){} };
const race = game => async o => { const p = await page(o); await p.evaluateOnNewDocument(pretendFirebase); await p.goto(base + "/" + game + ".html", { waitUntil: "load" }); await until(p, () => window.TPTimer && document.getElementById("modeMultiBtn"), 20000); await nap(700);
  await p.evaluate(() => { const set = (i, v) => { const e = document.getElementById(i); if (e){ e.value = String(v); e.dispatchEvent(new Event("change", { bubbles: true })); } }; document.getElementById("modeMultiBtn").click(); set("chapterSel", 1); set("endChapterSel", 1); set("fromSel", 1); set("toSel", 3); });
  await until(p, () => mpState.enabled && mpState.serverOffsetMs !== null, 15000); await nap(300); await p.evaluate(() => document.getElementById("mpCreateBtn").click()); await until(p, () => mpState.active && mpState.room, 10000); await nap(300);
  await p.evaluate(() => mpAddBot("easy")); await nap(400); await p.evaluate(() => document.getElementById("mpStartBtn").click()); await until(p, () => /^(round|recite)$/.test(document.getElementById("stageRoot").dataset.stage), 45000); await nap(900); return p; };

// what one looks at and presses in the round: no part over another, nothing moved out of its row, every button and word to tap free where a finger lands
const ROWS = () => { const o = [], seen = e => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && e.getBoundingClientRect().height > 1, name = e => e.id || e.className.toString().split(" ")[0] || e.tagName;
  const panel = document.getElementById("testPanel"), kids = [...panel.children].filter(seen).filter(e => !/^(absolute|fixed)$/.test(getComputedStyle(e).position)), q = e => e.getBoundingClientRect();
  for (const e of panel.querySelectorAll("*")) if (seen(e)){ const c = getComputedStyle(e); if (c.position === "relative" && ((parseFloat(c.top) || 0) > 12 || (parseFloat(c.top) || 0) < -12)) o.push(name(e) + " moved by " + c.top); }
  kids.forEach((a, i) => { const A = q(a); kids.slice(i + 1).forEach(b => { const B = q(b), x = Math.min(A.right, B.right) - Math.max(A.left, B.left), y = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top); if (x > 4 && y > 6 && getComputedStyle(a).position !== "sticky") o.push(name(b) + " over " + name(a) + " by " + Math.round(y)); }); if (A.bottom > q(panel).bottom + 4) o.push(name(a) + " runs out of the card by " + Math.round(A.bottom - q(panel).bottom)); });
  let n = 0; for (const e of document.querySelectorAll("#stBank button, #typeInput, #testPanel button, #closeGameBtn, #endRoundBtn")) if (seen(e) && !e.disabled){ n++; let t; const free = ["end", "center", "start"].some(block => { e.scrollIntoView({ block }); const r = q(e); t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && (e.contains(t) || t.contains(e)); }); if (!free) o.push(JSON.stringify(e.innerText.slice(0, 14) || name(e)) + " lies under " + (t ? name(t) : "nothing")); }
  /* the line over the round is never cut off, and a name in the race stands on the road or beside it, never across its edge (Jan 2, 2027: both seen in pictures of this very check) */
  const l = document.getElementById("roundLabel"); if (l && seen(l) && l.scrollWidth > l.clientWidth + 1) o.push("cut off: " + l.textContent); for (const t of document.querySelectorAll(".rb-track")) if (seen(t)) for (const e of t.querySelectorAll(".rb-name")) if (seen(e) && !(+e.dataset.row)){ const r = q(e), R = q(t); if (r.bottom > R.bottom + 1 && r.top < R.bottom - 1) o.push("the name " + e.textContent + " hangs over the road's edge by " + Math.round(r.bottom - R.bottom)); }
  window.scrollTo(0, 0); return { n, o: [...new Set(o)] }; };
const SIZES = [[320, 568], [360, 740], [390, 844], [412, 960], [599, 900], [601, 900], [640, 960], [700, 860], [744, 1133], [768, 1024], [820, 1180], [853, 1280], [884, 1104], [960, 800], [1024, 768], [1104, 884], [1280, 720], [1440, 900]];
const GAMES = ["stamp", "fast-victorious"].filter(g => !process.argv[2] || g === process.argv[2]);
// a page keeps its kind, by finger or by mouse: changing that opens it again
for (const [g, lang, mouse] of GAMES.flatMap(g => [[g, "en"], [g, "ko"], [g, "en", true], [g, "ko", true]])) try {
  const p = await race(g)({ w: mouse ? 1280 : 820, h: mouse ? 800 : 1180, lang, theme: lang === "ko" ? "dark" : "light" });
  await p.evaluate(() => mpState.roomRef.child("stampRound/endsAt").set((mpServerNow() || Date.now()) + 9e5)); await nap(2500);
  for (const [w, h] of SIZES.filter(z => !!mouse === z[0] >= 1100)){ await p.setViewport({ width: w, height: h, isMobile: !mouse, hasTouch: !mouse }); await nap(900); const r = await p.evaluate(ROWS), me = `${g} ${lang} ${w}x${h}`; check(me + ": in a round", r.n > 0, r.n); check(me + ": every part in its own row, everything to press is free", !r.o.length, r.o.slice(0, 5)); if (SAVE) await p.screenshot({ path: path.join(SAVE, me.replace(/\W+/g, "-") + ".png") }); }
  await p.close(); } catch (e){ bad.push(g + " " + lang + " broke: " + e.message); }
await b.close(); console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\nround-rows: ${pass} passed, ${bad.length} failed, FAILED` : `round-rows: all ${pass} passed (Stamp and Fast & Victorious in a round, ${SIZES.length} sizes, English and Korean)`); process.exit(bad.length ? 1 : 0);
