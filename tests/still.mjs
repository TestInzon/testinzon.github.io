// tests/still.mjs — (the owner, 26 December 2026: "whenever I reveal a word, it can sometimes append
// the words to the next line if the word is bigger than the blank space"). A gap in Stamp the Word has
// the size of its own word. This opens the page in a browser, starts a round alone and measures the
// place of every word of a verse before and after each stamp: not one may move, on any screen.
//   every verse, every translation: nothing stamped against everything stamped, 100% hidden
//   every 13th verse: after each single stamp, with half the words hidden
//   the text made larger, the page's letters arriving late, the screen turned in the middle of a verse
//   a round as it is played ("when it hits 10 in a row … the board with the blanks … should just remain
//   still"): nothing moves the verse or the words to tap while there is a gap to fill
//   the box to type in, in Fast & Victorious
// tests/run-all.sh runs it. Needs a browser like tests/center.mjs; says NOT RUN without one.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("still: NOT RUN, no browser here. After a change to the verse of Stamp the Word, run this where there is one."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer(async (q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const LETTERS = [["lexend-latin-400-normal", 400], ["lexend-latin-700-normal", 700]], fontDir = [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean).map(d => path.join(d, "node_modules/@fontsource/lexend/files")).find(d => fs.existsSync(d));
let pass = 0, fail = 0; const check = (n, ok, x = "") => { if (ok) pass++; else { fail++; console.log("  ✗ " + n + " " + (typeof x === "string" ? x : JSON.stringify(x))); } };
const nap = ms => new Promise(r => setTimeout(r, ms));
const guest = l => { localStorage.setItem("tp_lang", l); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "dolphin", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })); };
// a round alone, begun as a player begins it
const open = async (lang, w, h, ver, late, sweep, moving) => { const c = await b.createBrowserContext(), p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e.message || e)));
  await p.setViewport({ width: w, height: h, isMobile: w < 1200 || sweep, hasTouch: w < 1200 || sweep }); await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: moving ? "no-preference" : "reduce" }]);
  await p.evaluateOnNewDocument(guest, lang);
  // the page's own letters come from Google; here from the packages next to the browser, once "late" lets them
  if (late){ await p.setRequestInterception(true); p.on("request", async q => { const u = new URL(q.url()), m = u.pathname.match(/^\/s\/([\w-]+)$/); if (u.hostname === "127.0.0.1") return q.continue();
    if (u.hostname === "fonts.googleapis.com") return q.respond({ contentType: "text/css", body: LETTERS.map(([n, w]) => `@font-face{ font-family:Lexend; font-weight:${w}; font-display:swap; src:url(https://fonts.gstatic.com/s/${n}) format("woff2"); }`).join("") });
    if (u.hostname === "fonts.gstatic.com" && m){ await late; return q.respond({ contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(path.join(fontDir, m[1] + ".woff2")) }); } q.abort(); }); }
  await p.goto(base + "/stamp.html", { waitUntil: late ? "domcontentloaded" : "load" }); await p.waitForFunction(() => typeof sdSoloStart === "function" && document.getElementById("modeSoloBtn"), { timeout: 20000 }); await nap(400);
  await p.evaluate(v => { document.getElementById("modeSoloBtn").click(); const s = document.getElementById("versionSel"); s.value = v; s.dispatchEvent(new Event("change", { bubbles: true })); }, ver); await nap(500);
  await p.evaluate(() => sdSoloStart()); await p.waitForFunction(() => stPlay && sdStage.soloPhase === "round" && document.querySelector("#stVerse .st-gap, #stVerse .st-blank"), { timeout: 30000 }); await nap(300);
  await p.evaluate(ver => {
    const all = []; for (const c of window.__TRANS_PARTS[ver]) for (const v of c.verses) all.push([c.chapter, v[0]]);
    window.__all = all; window.__token = (c, v) => stTokensFor(ver, c, v);
    window.__put = (cv, every) => { const t = __token(cv[0], cv[1]); stPlay.back = 0; stPlay.verses = [{ c: cv[0], v: cv[1], tokens: t }]; stPlay.masks = [t.map((x, i) => i).filter(i => i % every === 0)]; stPlay.verseIdx = 0; stPlay.wordIdx = 0; stPlay.bankCache = null; stPlay.lastStamp = null; stRenderVerse(); return stPlay.masks[0].length; };
    window.__at = () => { const b = document.getElementById("stVerse").getBoundingClientRect(); return [...document.querySelectorAll("#stVerse > span")].map(e => { const r = e.getBoundingClientRect(); return [r.left - b.left, r.top - b.top, r.width, r.height]; }).concat([[0, 0, b.width, b.height]]); };
    window.__moved = (x, y) => { if (x.length !== y.length) return { count: [x.length, y.length] }; for (let i = 0; i < x.length; i++) for (let k = 0; k < 4; k++) if (Math.abs(x[i][k] - y[i][k]) > .1) return { word: i, was: x[i].map(Math.round), is: y[i].map(Math.round) }; return null; };
    window.__out = () => { const b = document.getElementById("stVerse"), r = b.getBoundingClientRect(); return [...document.querySelectorAll("#stVerse > span")].some(e => { const q = e.getBoundingClientRect(); return q.right > r.right + .5 || q.left < r.left - .5; }); };
  }, ver);
  return p; };
const verses = async (p, tag) => {
  const r = await p.evaluate(() => { const bad = [], out = []; let n = 0, steps = 0;
    __all.forEach((cv, i) => { const m = __put(cv, 1), a = __at(); stPlay.wordIdx = m; stRenderVerse(); const d = __moved(a, __at()); n++; if (d) bad.push([cv.join(":"), d]); if (__out()) out.push(cv.join(":")); });
    __all.filter((x, i) => i % 13 === 0).forEach(cv => { const m = __put(cv, 2), a = __at(); for (let k = 1; k <= m; k++){ stPlay.lastStamp = stPlay.masks[0][k - 1]; stPlay.wordIdx = k; stRenderVerse(); steps++; const d = __moved(a, __at()); if (d){ bad.push([cv.join(":") + " after " + k, d]); break; } } });
    return { n, steps, bad: bad.length, first: bad.slice(0, 2), out: out.slice(0, 5) }; });
  check(tag + ": no word moves, in " + r.n + " verses and " + r.steps + " single stamps", !r.bad, r.bad + " did " + JSON.stringify(r.first)); check(tag + ": every word stays inside the verse", !r.out.length, r.out.join(", ")); total += r.steps + r.n; };
let total = 0;
// Phones, a Fold closed and open, on their side, a tablet, a computer; then the letters 130% and 200% as large
const QUICK = process.argv.includes("played");   // node tests/still.mjs played: only the letters that come late and the rounds as they are played
const SIZES = [[320, 568], [360, 640], [390, 844], [412, 915], [667, 375], [768, 1024], [884, 1104], [1280, 800]];
if (!QUICK) await Promise.all([["en", "niv2011"], ["en", "niv1984"], ["ko", "korean"], ["en", "korean"]].map(async ([lang, ver]) => {
  const p = await open(lang, 390, 844, ver, false, true);
  for (const [w, h] of ver === "niv1984" || (lang === "en" && ver === "korean") ? SIZES.filter((x, i) => i % 3 === 0) : SIZES){ await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true }); await nap(250); await verses(p, `${ver}, page in ${lang}, ${w} px`); }
  for (const z of [130, 200]){ await p.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true }); await p.evaluate(z => { document.documentElement.style.fontSize = z + "%"; }, z); await nap(150); await verses(p, `${ver}, page in ${lang}, 320 px, letters at ${z}%`); }
  await p.evaluate(() => { document.documentElement.style.fontSize = ""; });
  // turned in the middle of a verse: the words settle anew once, then stay
  const turn = await p.evaluate(() => __put([1, 5], 2)); await p.evaluate(() => { stPlay.wordIdx = 2; stRenderVerse(); }); await p.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true }); await nap(250);
  const t = await p.evaluate(n => { const a = __at(); stPlay.wordIdx = n; stRenderVerse(); return __moved(a, __at()); }, turn); check(`${ver}, page in ${lang}: turned in the middle of a verse, no word moves after it`, !t, t || "");
  const tell = await p.evaluate(() => { __put([1, 5], 1); const v = document.getElementById("stVerse"); return { text: v.innerText, said: [...v.querySelectorAll(".st-blank")].every(e => e.getAttribute("aria-label") && !e.textContent) }; });
  check(`${ver}, page in ${lang}: a gap's word can't be read, copied or heard`, tell.said && !/\S{3}/.test(tell.text.split("\n").slice(1).join(" ")), tell);
  check(`${ver}, page in ${lang}: no error`, !p.errs.length, p.errs.slice(0, 2).join(" | ")); await p.close(); }));
// the letters come late: with the stand-in letters, and with the real ones
if (!fontDir) console.log("still: letters that come late NOT RUN, the package @fontsource/lexend isn't here"); else
{ let go; const p = await open("en", 390, 844, "niv2011", new Promise(f => { go = f; }));
  const two = () => p.evaluate(() => { const m = __put([1, 5], 2), a = __at(); stPlay.wordIdx = m; stRenderVerse(); return { d: __moved(a, __at()), w: a.map(x => x[2]).reduce((x, y) => x + y) }; });
  const early = await two(); go(); await p.evaluate(() => document.fonts.ready); await nap(600); const late = await two();
  check("letters that come late: no word moves before", !early.d, early.d || ""); check("nor after", !late.d, late.d || ""); check("(the letters did come late here)", early.w !== late.w, `${early.w} ${late.w}`); await p.close(); }
// A round as it is played, with everything that moves on the site moving: 24 right words in a row, so
// past 5, 10 and 20, a wrong tap, and on into the next verse. Looked at in every picture the browser
// draws: the verse, its words and the words to tap stand where they stood. Only the word that has just
// been stamped, the chip under the finger and the chip that was wrong may move, each in its own place.
await Promise.all([["ko", "korean", 320, 700], ["ko", "korean", 390, 844], ["en", "niv2011", 360, 780], ["en", "niv2011", 844, 390], ["en", "niv2011", 884, 1104], ["en", "niv2011", 1280, 800]].map(async ([lang, ver, w, h]) => {
  const p = await open(lang, w, h, ver, false, false, true), tag = `played, ${ver}, ${w} px`;
  await p.evaluate(ver => { const long = __all.filter(cv => { const n = __token(cv[0], cv[1]).length; return n >= 26 && n <= 34; }).slice(0, 2); const t = long.map(cv => __token(cv[0], cv[1]));
    stPlay.back = 0; stPlay.verses = long.map((cv, i) => ({ c: cv[0], v: cv[1], tokens: t[i] })); stPlay.masks = t.map(x => x.map((y, i) => i)); stPlay.verseIdx = 0; stPlay.wordIdx = 0; stPlay.lastStamp = null; stPlay.bankCache = null; stRenderVerse(); }, ver);
  await nap(1300);
  await p.evaluate(() => {
    const box = document.getElementById("stVerse"), S = window.__S = { bad: [], frames: 0, verse: -1, on: true };
    const R = e => { const r = e.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height]; };
    // on a phone the verse is held at the top while the words to tap scroll by (position:sticky)
    const top = parseFloat(getComputedStyle(box).top) || 0, held = getComputedStyle(box).position === "sticky"; scrollTo(0, 0); let home = null;
    const look = () => { if (!S.on) return; requestAnimationFrame(look); if (!stPlay || !document.querySelector("#stVerse .st-gap, #stVerse .st-blank")) return;
      const b = box.getBoundingClientRect(); if (S.verse !== stPlay.verseIdx || home === null) home = R(box)[1];
      const should = held ? Math.max(home - scrollY, top) : home - scrollY;
      const now = new Map([["the verse", [b.left, b.top - should, b.width, b.height]], ["the words to tap", R(document.getElementById("stBank"))]]);
      box.querySelectorAll(":scope > span").forEach((e, i) => { if (!e.classList.contains("st-pop")) { const r = e.getBoundingClientRect(); now.set("word " + i, [r.left - b.left, r.top - b.top, r.width, r.height]); } });
      document.querySelectorAll("#stBank .st-chip:not([disabled]):not([data-held]):not([data-press]):not(.st-shake)").forEach((e, i) => { if (!document.getElementById("stBank").classList.contains("sf-deal") && !e.getAnimations().length) now.set("chip " + e.dataset.chip, R(e)); });
      if (S.verse !== stPlay.verseIdx){ S.verse = stPlay.verseIdx; S.was = new Map(); }
      S.frames++;
      now.forEach((r, k) => { const o = S.was.get(k); if (!o) return S.was.set(k, r); if (r.some((x, i) => Math.abs(x - o[i]) > .6) && S.bad.length < 6) S.bad.push([k, "after " + stSfx.run + " in a row", o.map(Math.round), r.map(Math.round)]); }); };
    look(); });
  const tap = async wrong => { const s = await p.evaluate(wrong => { const x = stExpected(); if (!x) return null; const c = [...document.querySelectorAll("#stBank .st-chip:not([disabled])")].find(c => (c.dataset.norm === x.norm) !== wrong); const r = c.getBoundingClientRect(); const under = document.getElementById("stVerse").getBoundingClientRect(); if (r.top < under.bottom + 4 && getComputedStyle(document.getElementById("stVerse")).position === "sticky" || r.top < 62 || r.bottom > innerHeight - 8) scrollTo(0, scrollY + r.bottom - innerHeight + 24); const q = c.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, !!wrong); if (!s) return false;
    if (w < 1200) await p.touchscreen.tap(s[0], s[1]); else await p.mouse.click(s[0], s[1]); return true; };
  let most = 0; for (let n = 0; n < 24; n++){ if (!await tap()) break; await nap(110); most = Math.max(most, await p.evaluate(() => stSfx.run)); }
  await tap(true); await nap(2300);
  for (let n = 0; n < 60 && await p.evaluate(() => stPlay.verseIdx === 0); n++){ await tap(); await nap(90); }
  const next = await p.evaluate(() => stPlay.verseIdx); await nap(900); for (let n = 0; n < 6; n++){ await tap(); await nap(110); }
  await nap(500); const r = await p.evaluate(() => { __S.on = false; return { frames: __S.frames, bad: __S.bad }; });
  check(tag + ": 20 in a row, a wrong tap and the next verse were played", most >= 20 && next === 1, [most, next]); check(tag + ": the verse, its words and the words to tap never moved, in " + r.frames + " pictures", r.frames > 15 && !r.bad.length, r.bad.slice(0, 3));
  check(tag + ": no error", !p.errs.length, p.errs.slice(0, 2).join(" | ")); await p.close(); }));
// Fast & Victorious: the box you type in stays where it is from the first letter on
await Promise.all([["en", 320, 568], ["ko", 360, 740], ["ko", 844, 390], ["en", 1280, 800]].map(async ([lang, w, h]) => {
  const c = await b.createBrowserContext(), p = await c.newPage(), errs = []; p.on("pageerror", e => errs.push(String(e.message || e))); await p.setViewport({ width: w, height: h, isMobile: w < 1200, hasTouch: w < 1200 }); await p.evaluateOnNewDocument(guest, lang);
  await p.goto(base + "/fast-victorious.html", { waitUntil: "load" }); await p.waitForFunction(() => typeof sdSoloStart === "function" && typeof mpState !== "undefined", { timeout: 20000 }); await nap(800);
  await p.evaluate(() => document.getElementById("modeSoloBtn").click()); await nap(600); await p.evaluate(() => document.getElementById("soloBtn").click());
  await p.waitForFunction(() => sdStage.soloPhase === "recite" && document.getElementById("typeInput").offsetWidth > 0 && !document.getElementById("typeInput").disabled, { timeout: 25000 }); await nap(700);
  await p.evaluate(() => { const i = document.getElementById("typeInput"), S = window.__S = { at: [], on: true, frames: 0 }; i.focus(); const look = () => { if (!S.on) return; requestAnimationFrame(look); S.frames++; const r = i.getBoundingClientRect(), q = [r.left + scrollX, r.top + scrollY, r.width, r.height].map(Math.round).join(); if (q !== S.at[S.at.length - 1]) S.at.push(q); }; look(); });
  const W = await p.evaluate(() => getPassage().tokens.map(t => t.raw)); let run = "", after = ""; const row = () => p.evaluate(() => { const e = document.getElementById("lgStreak"); return !e.offsetWidth ? "" : e.scrollWidth > e.clientWidth ? "cut off: " + e.textContent : e.textContent; });
  for (let k = 0; k < 24; k++){ if (k === 23) run = await row(); await p.keyboard.type((k === 1 || k === 23 ? "zz" : W[k]) + " ", { delay: 3 }); await nap(25); } await nap(400); after = await row();
  check(`Fast & Victorious, ${lang}, ${w} px: 21 right words in a row are called out, and a wrong one ends it`, /^\D{0,2}21/.test(run) && !after, [run, after]);
  const r = await p.evaluate(() => { __S.on = false; return { at: __S.at, frames: __S.frames, counts: document.getElementById("liveGrade").innerText.replace(/\s+/g, " ") }; });
  check(`Fast & Victorious, ${lang}, ${w} px: the box to type in never moved, in ${r.frames} pictures`, r.at.length === 1 && r.frames > 15 && /[1-9]/.test(r.counts), r); check(`Fast & Victorious, ${lang}, ${w} px: no error`, !errs.length, errs.slice(0, 2).join(" | ")); await c.close(); }));
// The 3D race is given up in the middle (a device too slow for it, or Ultra low picked): the flat one takes its place, and the box stays where it was. The empty picture used to stay under it and push the box out of the window (28 Dec 2026)
for (const [w, h] of [[1280, 800], [390, 844]]){ const c = await b.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: w, height: h, isMobile: w < 1200, hasTouch: w < 1200 }); await p.evaluateOnNewDocument(guest, "en"); await p.goto(base + "/fast-victorious.html?3d=always", { waitUntil: "load" });
  await p.evaluate(() => document.getElementById("modeSoloBtn").click()); await nap(1500);
  const deep = await p.waitForFunction(() => window.Race3D && Race3D.ok && Race3D.ready(rrgNextRows([rrgSoloRacer()])), { timeout: 90000 }).then(() => true, () => false);
  await p.evaluate(() => document.getElementById("soloBtn").click()); await p.waitForFunction(() => sdStage.soloPhase === "recite" && document.getElementById("typeInput").offsetWidth > 0, { timeout: 40000 }); await nap(1500);
  const at = () => p.evaluate(() => { const R = document.getElementById("raceBarRound"), H = R.querySelector(".r3d-host"); return { deep: R.classList.contains("r3d"), box: Math.round(document.getElementById("typeInput").getBoundingClientRect().top), both: !!H && H.checkVisibility() && R.querySelector(".rb-track").checkVisibility() }; });
  const was = await at(); await p.evaluate(() => { Race3D.ok = false; document.dispatchEvent(new CustomEvent("race3d-off")); }); await nap(1500);   /* as race3d.js says it (giveUp) */ const is = await at();
  check("Fast & Victorious, " + w + " px: the 3D race gives way to the flat one in the middle of a round, and the box to type in stays", deep && was.deep && !is.deep && !is.both && Math.abs(is.box - was.box) <= 1, [deep, was, is]); await c.close(); }
console.log(`still: ${total} verses and stamps measured, ` + (fail ? `${fail} FAILED, ${pass} passed` : `no word moves, passed`)); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
