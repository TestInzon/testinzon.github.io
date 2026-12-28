// tests/race-names.mjs — in the flat race no name lies on another while the cars drive (seen on Test on 28 Dec 2026: "Te|Grace", one name half under
// the next). check-v2592 holds how a name finds its place; this looks at it sixty times a second: a real match alone with bots, 3D off, my own car driving at a
// person's pace, phone, open Fold and computer, English and Korean. Names of one side that show may touch for a glimpse, not longer, and mine always shows.
//   node tests/race-names.mjs   Needs a browser, as tests/center.mjs does.  tests/run-all.sh runs it.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("race-names: NOT RUN, no browser here. After a change to race-bar.js watch a flat race (Settings, Graphics, Ultra low) with bots."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

const stage = () => document.getElementById("stageRoot").dataset.stage, PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, DESK = { width: 1280, height: 800 };

const VIEW = { phone: { width: 360, height: 740, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, fold: { width: 704, height: 829, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, desk: { width: 1280, height: 800 } };
async function race(game, lang, view, bots){
  const p = await (await b.createBrowserContext()).newPage(), say = game + " " + lang + " " + view + ", " + bots + " bots: "; await p.setViewport(VIEW[view]); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_tips", "off"); localStorage.setItem("tp_gfx", "ultra"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Bartholomew", avatarId: "turtle", description: "" })); } catch(e){} }, lang);
  const until = (f, ms) => p.waitForFunction(f, { timeout: ms, polling: 60 }).then(() => true, () => false);
  await p.goto(base + "/" + (game === "stamp" ? "stamp" : "fast-victorious") + ".html", { waitUntil: "load" }); if (!await until(() => typeof mpState !== "undefined" && !!window.TPAlone && mpState.enabled, 20000)){ check(say + "the page is there", false); return; } await sleep(400);
  await p.evaluate(async (g, n) => { document.getElementById("modeSoloBtn").click(); const f = (i, v, k) => { const e = document.getElementById(i); if (!e) return; e.value = String(v); e.dispatchEvent(new Event(k || "change", { bubbles: true })); };
    f("chapterSel", 1); f("endChapterSel", 1); f("fromSel", 1); f("toSel", 2); f("fromSel", 1); f(g === "stamp" ? "stRoundsRange" : "soloRoundsRange", 1, "input"); await new Promise(r => setTimeout(r, 500));
    for (let i = 0; i < n; i++){ document.getElementById("soloAddBotBtn").click(); await new Promise(r => setTimeout(r, 60)); document.querySelector('#soloBotMenu [data-solo-bot="' + ["medium", "medium", "hard", "easy"][i % 4] + '"]').click(); await new Promise(r => setTimeout(r, 60)); } document.getElementById("soloBtn").click(); }, game, bots);
  await sleep(500); await p.evaluate(() => typeof mpSkipFilm === "function" ? mpSkipFilm() : mpSkipFlight());
  if (!await until(() => document.getElementById("stageRoot").dataset.stage === "round" && mpState.room && mpState.room.status === "playing" && !mpState.room.gate, 25000)){ check(say + "the round opens", false); return; }
  const R = await p.evaluate(async g => { let n = 0; const go = setInterval(() => { try { if (g === "stamp"){ const x = stPlay && !stPlay.finished && stExpected(), c = x && [...document.querySelectorAll("#stBank [data-chip]")].find(c => !c.disabled && c.dataset.norm === x.norm); if (c) c.click(); }
      else { const i = document.getElementById("typeInput"), w = getPassage().tokens.map(t => t.raw); if (n < w.length && !mpState.submitted){ n++; i.value = w.slice(0, n).join(" ") + " "; i.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: " " })); } } } catch(e){} }, 1300);
    const t0 = performance.now(), run = {}, long = {}; let frames = 0, seen = 0, gone = 0, last = t0;
    while (performance.now() - t0 < 17000){ await new Promise(r => requestAnimationFrame(r)); const now = performance.now(), dt = now - last; last = now;
      const bar = [...document.querySelectorAll(".racebar:not(.rb-slim)")].find(e => e.offsetParent); if (!bar) continue; frames++;
      const L = [...bar.querySelectorAll(".rb-marker")].filter(m => m.style.visibility !== "hidden").map(m => { const e = m.querySelector(".rb-name"), r = e.getBoundingClientRect(); return { n: e.textContent, me: m.classList.contains("is-me"), a: m.classList.contains("lane-a"), on: e.style.visibility !== "hidden", l: r.left, r: r.right, t: r.top, b: r.bottom }; });
      const N = L.filter(x => x.on), hit = {}; seen += N.length; if (L.some(x => x.me && !x.on)) gone++;
      for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++){ const p = N[i], q = N[j], w = Math.min(p.r, q.r) - Math.max(p.l, q.l), h = Math.min(p.b, q.b) - Math.max(p.t, q.t); if (w > 5 && h > 3) hit[p.n + " / " + q.n] = Math.round(w); }
      for (const k in hit){ run[k] = (run[k] || 0) + dt; if (run[k] > (long[k] || 0)) long[k] = Math.round(run[k]); } for (const k in run) if (!hit[k]) run[k] = 0; }
    clearInterval(go); return { frames, seen: +(seen / frames).toFixed(1), gone, long: Object.entries(long).filter(x => x[1] > 450) }; }, game);
  if (process.env.TP_SAY) console.log(say, JSON.stringify(R)); check(say + "the flat race was there to look at", R.frames > 100, JSON.stringify(R)); check(say + "no name lies on another for longer than a glimpse", !R.long.length, JSON.stringify(R)); check(say + "my own name always shows", !R.gone, JSON.stringify(R));
  await p.browserContext().close();
}
await Promise.all([race("fast-victorious", "en", "desk", 3), race("fast-victorious", "ko", "phone", 5)]); await Promise.all([race("stamp", "ko", "fold", 7), race("stamp", "en", "desk", 5)]);
console.log(bad.length ? bad.map(x => "  \u2717 " + x).join("\n") : ""); console.log("race-names: " + pass + "/" + (pass + bad.length)); await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
