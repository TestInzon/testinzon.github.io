// tests/quiet.mjs — (the owner, 26 December 2026: "when a lobby hasn't had activity in the past 15 minutes … please close the
// lobby and announce the lobby was closed due to inactivity")
// Leaves a lobby alone in a real browser with the network off, in all three games, and puts the page's clock forward instead of
// waiting. Fails when the warning doesn't come (in the lobby, and on the results of the two games that have them by a press), when
// it or the closing window goes over the edge at 320 pixels, when a touch anywhere doesn't keep the lobby open, or when the
// closing doesn't say why, says it twice, leaves the code standing, or doesn't lead to a new lobby.
// The rules themselves, with up to ten pages: tests/check-v2-quiet.js.
//   node tests/quiet.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("quiet: NOT RUN, no browser here. After a change to a lobby or the results, leave a lobby of each game alone for 15 minutes and look at the warning and at the closing."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });


async function play(game, lang){
  const I = game === "impostor", ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = [], say = game + " " + lang + ": ";
  await p.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
  await p.evaluateOnNewDocument(() => { const real = Date.now.bind(Date); window.__ahead = 0; Date.now = () => real() + window.__ahead; });
  await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Bartholomew", avatarId: "turtle", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ shells: 40, log: [] })); } catch(e){} }, lang);
  const until = (f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false), tap = (q, n) => p.evaluate(q => { const e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length); if (e) e.click(); return !!e; }, q).then(async ok => { check(say + (n || "there is " + q), ok); await sleep(300); });
  const card = m => until(m => !!document.querySelector('.still-ask.on[data-mode="' + m + '"]'), 9000, m), none = () => until(() => !document.querySelector(".still-ask.on"), 4000), on = min => p.evaluate(m => { window.__ahead += m * 60000; }, min);
  const lobby = () => until(I => { const s = I ? impState : mpState; return !!s.room && s.room.status === "lobby" && !!s.room.quiet; }, 12000, I);
  /* the window whole on the smallest phone, nothing cut, its buttons a finger high */
  const fits = async n => { await sleep(450); const x = await p.evaluate(() => { const c = document.querySelector(".still-card"), r = c.getBoundingClientRect(), bs = [...c.querySelectorAll("button")].filter(b => !b.hidden); return [r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, c.scrollHeight <= c.clientHeight + 1 || c.scrollHeight, bs.length > 0 && bs.every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height >= 44), !/quiet\.|\{|undefined|NaN/.test(c.innerText)]; }); check(say + "the window fits, " + n, x.every(v => v === true), JSON.stringify(x)); };

  await p.goto(base + "/" + game + ".html", { waitUntil: "load" }); check(say + "the page is there", await until(I => typeof TPHost !== "undefined" && (I ? typeof impState !== "undefined" && !!impState.db : typeof mpState !== "undefined" && mpState.enabled), 25000, I));
  if (!I) await tap("#modeMultiBtn"); await tap(I ? "#impCreateBtn" : "#mpCreateBtn"); check(say + "a lobby, and since when somebody is active in it", await lobby());
  const code = await p.evaluate(I => I ? impState.code : mpState.roomCode, I);
  await p.evaluate(c => firebase.database().ref("rooms/" + c + "/players/two").set({ name: "Christopher Lee", avatarId: "koala", isHost: false, online: true, joinedAt: Date.now() }), code); await sleep(300);
  await on(13.8); await sleep(1500); check(say + "before 14 minutes nothing", await p.evaluate(() => !document.querySelector(".still-ask.on")));
  await on(0.3); check(say + "asked in the last minute", await card("quiet")); await fits("asking"); await p.touchscreen.tap(12, 300); check(say + "a touch anywhere closes it", await none()); await sleep(700); check(say + "and the lobby stands", await p.evaluate((c, I) => (I ? impState.code : mpState.roomCode) === c && !window.__tree.rooms[c].closing, code, I));
  if (!I){
    await tap("#mpStartBtn"); check(say + "a round", await until(() => mpState.room && mpState.room.status === "playing", 45000)); await on(2); await sleep(1200); check(say + "a round isn't asked", await p.evaluate(() => !document.querySelector(".still-ask.on")));
    await p.evaluate(() => { if (typeof mpEndRound === "function") return mpEndRound(); }); check(say + "the results", await until(() => /finished|scoreboard/.test((mpState.room || {}).status) && !!mpState.room.quiet && mpState.room.quiet.in.indexOf(mpState.room.status) === 0, 30000)); await sleep(800);
  }
  await on(14.1); check(say + (I ? "asked again" : "asked on the results"), await card("quiet")); await on(1); check(say + "closed, and told why", await card("ended")); await fits("closed");
  const box = I ? "#impRoomCodeInput" : "#mpRoomCodeInput", said = await p.evaluate((box, I, c) => { const w = RRG.t("quiet.ended", { code: c, min: 15 }), r = window.__tree.rooms[c]; return [document.querySelector(".still-p").textContent === w, document.body.innerText.split(w).length - 1 === 1, !document.querySelector(".rrg-toast.show"), document.querySelector(box).value === "", !(I ? impState.code : mpState.active), !localStorage.getItem("rrgActiveSession"), !!r && !!r.closing && r.closing.why === "quiet" && !r.chat]; }, box, I, code);
  check(say + "said once, out of the room, no code left, the mark stays", said.every(Boolean), JSON.stringify(said));
  await tap(".still-no"); await none(); if (!I && !(await p.evaluate(() => document.querySelector("#mpJoinBtn").getClientRects().length))) await tap("#modeMultiBtn");
  await p.evaluate((q, c) => { document.querySelector(q).value = c; document.querySelector(".still-av").innerHTML = ""; /* as on a page that was only just opened */ }, box, code); await tap(I ? "#impJoinBtn" : "#mpJoinBtn"); check(say + "its code says the same later", await card("ended") && await p.evaluate(I => !(I ? impState.code : mpState.active), I));
  check(say + "with the reader's own face, though they have no seat", await p.evaluate(() => { const i = document.querySelector(".still-av img"); return !!i && /turtle/.test(i.src); }));
  await tap(".still-yes"); check(say + "one press, and there is a new lobby", await lobby() && await p.evaluate((c, I) => (I ? impState.code : mpState.roomCode) !== c, code, I)); check(say + "the window is gone", await none());
  check(say + "nothing broke on the page", !errs.length, errs.join(" | ")); await ctx.close();
}
await Promise.all([["fast-victorious", "ko"], ["stamp", "en"], ["impostor", "ko"]].map(x => play(...x).catch(e => bad.push(x + " stopped short: " + e.message.slice(0, 300)))));
await b.close(); srv.close(); console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\nquiet: ${pass} passed, ${bad.length} failed, FAILED` : `quiet: ${pass} checks, a lobby nobody is active in, passed`); process.exit(bad.length ? 1 : 0);
