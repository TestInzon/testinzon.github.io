// tests/two-pages.mjs — one person, one room, two pages (a second tab, or the laptop after the phone).
// Until v2.494.0 both pages sat in one seat: in Impostor the host's second page ended every round after three seconds
// ("the host left"), a second page couldn't open the player's card, and in all three games two pages played one seat.
// Opens each game's room twice, with the network off, in the lobby and in the middle of a round. Fails when both pages stay
// in, when the newest isn't the one that does, when the room, the round, the cards or the clues suffer from it, when the
// older page doesn't say why or can't be played on again with one press, or when closing it marks the person as away.
//   node tests/two-pages.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("two-pages: NOT RUN, no browser here. After a change to how a room is joined, open one room in two tabs, in the lobby and in a round: the older tab must let go and say so, and the round go on."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

async function play(game, lang){
  const I = game === "impostor", ctx = await b.createBrowserContext(), errs = [], say = game + " " + lang + ": ";
  const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(say + n + (x ? ": " + x : "")); };
  const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false);
  const tap = (p, q) => p.evaluate(q => { const e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length && !e.disabled); if (e) e.click(); return !!e; }, q);
  const page = async code => {
    const p = await ctx.newPage(); await p.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
    await p.evaluateOnNewDocument(() => { window.__tpShared = true; }); await p.evaluateOnNewDocument(pretendFirebase);
    await p.evaluateOnNewDocument(l => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_house_guest", JSON.stringify({ shells: 40, log: [] })); if (!localStorage.getItem("rrgGuestProfile")) localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Bartholomew", avatarId: "turtle", description: "" })); } catch(e){} }, lang);
    await p.goto(base + "/" + game + ".html" + (code ? "?code=" + code : ""), { waitUntil: "load" });
    await until(p, I => typeof TPSeat !== "undefined" && (I ? typeof impState !== "undefined" && !!impState.db : typeof mpState !== "undefined" && mpState.enabled), 20000, I);
    await p.evaluate(() => { TPSeat.look = (at, m, v) => { const ref = firebase.database().ref(at); return m === "DELETE" ? ref.remove().then(() => null) : m === "PATCH" ? ref.update(v).then(() => v) : m === "PUT" ? ref.set(v).then(() => v) : ref.once("value").then(s => s.val()); }; });
    return p;
  };
  const at = p => p.evaluate(I => { const s = I ? impState : mpState, r = s.room; return { in: I ? !!s.code : s.active, st: r && r.status, n: r ? Object.keys(r.players).length : 0, host: !!r && r.hostId === s.playerId, on: r && ((r.players || {})[s.playerId] || {}).online, card: I && (s.myReveal || {}).role, deal: I && !!s.deal, phase: r && (r.imp || {}).phase }; }, I);
  /* the newest page is in, the older one is out, says why, and has the code in the box beside its button */
  const moved = async (n, from, to, code) => {
    const ok = await until(from, I => !(I ? impState.code : mpState.active), 40000, I), x = await at(to); check(n + ": the older page lets go", ok); check(n + ": the newest page has the seat", x.in && x.host && x.n === (I ? 3 : 2), JSON.stringify(x));
    const o = await from.evaluate((I, code) => { const i = document.getElementById(I ? "impRoomCodeInput" : "mpRoomCodeInput"), b = document.getElementById(I ? "impJoinBtn" : "mpJoinBtn"); return { box: i.value, seen: i.getClientRects().length > 0 && b.getClientRects().length > 0, said: document.getElementById("rrgToast").textContent === RRG.t("seat.elsewhere", { code }), url: location.search }; }, I, code);
    check(n + ": it says why, with the code beside Join", o.box === code && o.seen && o.said && !/code=/.test(o.url), JSON.stringify(o));
  };
  const p1 = await page(); if (!I) await tap(p1, "#modeMultiBtn"); await tap(p1, I ? "#impCreateBtn" : "#mpCreateBtn"); check("a lobby", await until(p1, I => { const s = I ? impState : mpState; return !!s.room && s.room.status === "lobby"; }, 15000, I));
  const code = await p1.evaluate(I => I ? impState.code : mpState.roomCode, I);
  for (let i = 0; i < (I ? 2 : 1); i++){ if (!(await tap(p1, '[data-bot-difficulty="hard"]'))){ await tap(p1, "#mpAddBotBtn"); await sleep(300); await tap(p1, '[data-bot-difficulty="hard"]'); } await sleep(500); }
  const p2 = await page(code); await until(p2, I => !!(I ? impState.room : mpState.room), 15000, I); await moved("in the lobby", p1, p2, code);
  const chat = await p2.evaluate(c => Object.values((__tree.rooms[c].chat) || {}).filter(m => /join/i.test(m.key || "") && (m.params || {}).name === "Bartholomew").length, code); check("nobody is said to have joined again", chat <= 1, String(chat));
  /* a round, begun on the second page and gone on with on the first */
  if (I) await p2.evaluate(() => impAsk("start", impCatNow())); else await tap(p2, "#mpStartBtn");
  check("a round", await until(p2, I => { const r = I ? impState.room : mpState.room; return r && r.status === "playing" && (!I || (impState.myReveal || {}).round === r.round); }, 60000, I));
  const was = await at(p2), round = await p2.evaluate(I => (I ? impState : mpState).room.round, I);
  if (I){ await until(p2, () => impState.room.imp.phase === "clues", 30000); await p2.evaluate(() => { document.getElementById("impClueInput").value = "gentle"; impSubmitClue(); }); await until(p2, () => !!(impState.room.imp.clues || {})[impState.playerId], 5000); }
  check("one press on Join", await tap(p1, I ? "#impJoinBtn" : "#mpJoinBtn")); await until(p1, I => !!(I ? impState.room : mpState.room), 15000, I); await moved("in a round", p2, p1, code);
  await sleep(I ? 5000 : 1500); const now = await at(p1), same = await p1.evaluate(I => (I ? impState : mpState).room.round, I);
  check("the round goes on", now.st === "playing" && same === round, JSON.stringify(now));
  if (I){
    check("with the round's cards, and mine", now.deal && now.card === was.card, JSON.stringify(now));
    check("the clue from the other page is read", await until(p1, () => { const c = (impState.room.imp.clues || {})[impState.playerId]; return impState.room.imp.phase !== "clues" && !!c && c.text === "gentle"; }, 60000));
  }
  await p2.close(); await sleep(800); check("closing the older page takes nobody away", (await at(p1)).on !== false);
  check("nothing broke on the page", !errs.length, [...new Set(errs)].join(" | ")); await ctx.close();
}
await Promise.all([["fast-victorious", "ko"], ["stamp", "en"], ["impostor", "en"]].map(x => play(...x).catch(e => bad.push(x + " stopped short: " + e.message.slice(0, 300)))));
await b.close(); srv.close(); console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\ntwo-pages: ${pass} passed, ${bad.length} failed, FAILED` : `two-pages: ${pass} checks, one room open on two pages in all three games, passed`); process.exit(bad.length ? 1 : 0);
