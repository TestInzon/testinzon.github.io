// tests/host-menu.mjs — (the owner, 26 December 2026: "allow to give hosts / cohost while in the lobby between rounds.
// and also to close the whole game itself")
// Presses the host menu in a real browser with the network off, in all three games: in the lobby and, in the two that end a
// round by a press, on the results. Fails when the button isn't there for who runs the room (or is for somebody else), when it
// stands on something or over the edge at 320 pixels, when the host doesn't change hands, when Leave doesn't offer the other
// way, or when closing leaves the page in the room or the room standing.
//   node tests/host-menu.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("host-menu: NOT RUN, no browser here. After a change to a lobby or the results, open the Host menu there in each game, hand the host over and close the game."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

async function play(game, lang){
  const I = game === "impostor", ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = [], say = game + " " + lang + ": ";
  await p.setViewport({ width: 320, height: 640, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
  await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Bartholomew", avatarId: "turtle", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ shells: 40, log: [] })); } catch(e){} }, lang);
  const until = (f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false), tap = (q, n) => p.evaluate(q => { const e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length); if (e) e.click(); return !!e; }, q).then(async ok => { check(say + (n || "there is " + q), ok); await sleep(300); });
  const LO = '[data-host-open="lobby"]', RO = '[data-host-open="results"]', seen = q => p.evaluate(q => [...document.querySelectorAll(q)].some(e => e.getClientRects().length), q);
  /* the button on nobody's toes, and the page no wider than the screen */
  const clear = async n => { const hit = await p.evaluate(() => { const b = [...document.querySelectorAll(".hm-open")].find(e => e.getClientRects().length); if (!b) return ["no button"]; const r = b.getBoundingClientRect(), hit = [];
    if (r.height < 44 || r.right > innerWidth || r.left < 0 || document.documentElement.scrollWidth > innerWidth) hit.push("size or edge");
    document.querySelectorAll("#stageMain :is(h2, h3, p, button)").forEach(e => { if (e === b || !e.getClientRects().length) return; const g = document.createRange(); g.selectNodeContents(e); for (const q of e.tagName === "BUTTON" ? [e.getBoundingClientRect()] : g.getClientRects()) if (q.width && q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1){ hit.push(e.id || e.textContent.trim().slice(0, 30)); break; } }); return hit; }); check(say + "the button stands on nothing, " + n, !hit.length, hit.join(", ")); };
  const inside = async n => check(say + "the window fits, " + n, await p.evaluate(() => { const c = document.querySelector(".hm-card").getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth && [...document.querySelectorAll(".hm-card button")].every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= c.right); }));

  await p.goto(base + "/" + game + ".html", { waitUntil: "load" }); check(say + "the page is there", await until(I => typeof TPHost !== "undefined" && (I ? typeof impState !== "undefined" && !!impState.db : typeof mpState !== "undefined" && mpState.enabled), 25000, I));
  /* a plain web request reaches the pretend database too */
  await p.evaluate(() => { TPSeat.look = (at, m, v) => { const ref = firebase.database().ref(at); return m === "DELETE" ? ref.remove().then(() => null) : m === "PATCH" ? ref.update(v).then(() => v) : ref.once("value").then(s => s.val()); }; });
  if (!I) await tap("#modeMultiBtn"); await tap(I ? "#impCreateBtn" : "#mpCreateBtn"); check(say + "a lobby", await until(I => { const s = I ? impState : mpState; return !!s.room && s.room.status === "lobby"; }, 12000, I));
  const code = await p.evaluate(I => I ? impState.code : mpState.roomCode, I), room = q => p.evaluate((c, q) => { const r = (window.__tree.rooms || {})[c]; return r ? q ? q.split("/").reduce((n, k) => n && n[k], r) : true : null; }, code, q);
  await p.evaluate(c => firebase.database().ref("rooms/" + c + "/players/two").set({ name: "Christopher Lee", avatarId: "koala", isHost: false, online: true, joinedAt: Date.now() }), code); await sleep(400);
  await clear("lobby"); await tap(LO); await inside("menu"); await tap('[data-hm="co"]'); check(say + "a co-host is made", await room("players/two/isCoHost") === true);
  await tap('[data-hm="give"]'); await inside("question"); await tap('[data-hm="giveYes"]'); check(say + "the host is handed over", await room("hostId") === "two"); check(say + "and it stays open for the co-host I am now, without the host's buttons", await seen('[data-hm="close"]') && !await seen('[data-hm="give"]'));
  const me = await p.evaluate(I => (I ? impState : mpState).playerId, I); await p.evaluate((c, me) => firebase.database().ref("rooms/" + c + "/players/" + me).update({ isCoHost: false }), code, me); await sleep(400); check(say + "somebody who runs nothing has no button, and the window went", !await seen(LO) && !await seen(".hm-card"));
  await p.evaluate((c, me) => firebase.database().ref("rooms/" + c).update({ hostId: me, ["players/" + me + "/isHost"]: true, "players/two/isHost": false }), code, me); await sleep(400);
  await tap("#mpLeaveBtn"); check(say + "Leave names who follows, and offers the other way", /Christopher/.test(await p.evaluate(() => document.querySelector("#pgLeaveConfirm span").textContent)) && await seen("#pgLeaveConfirm [data-host-close]"));
  if (I){ await tap("#pgLeaveConfirm [data-host-close]"); }
  else { await tap("#pgLeaveNo"); await tap("#mpStartBtn"); check(say + "a round", await until(() => mpState.room && mpState.room.status === "playing", 45000)); check(say + "no button in a round", !await seen(".hm-open"));
    await p.evaluate(() => { if (typeof mpEndRound === "function") return mpEndRound(); }); check(say + "the results", await until(() => /finished|scoreboard/.test((mpState.room || {}).status) && [...document.querySelectorAll('[data-host-open="results"]')].some(e => e.getClientRects().length), 30000), await p.evaluate(() => (mpState.room || {}).status)); await sleep(600);
    await clear("results"); await tap(RO); await tap('[data-hm="close"]'); }
  /* why the room is gone stands on the screen once, and its code nowhere */
  const box = I ? "#impRoomCodeInput" : "#mpRoomCodeInput", once = async (n, k) => { const s = await p.evaluate((k, box, I) => { const w = RRG.t(k); return [document.body.innerText.split(w).length - 1, document.querySelector(box).value, document.getElementById(I ? "impStatus" : "mpStatus").textContent === RRG.t(I ? "imp.ready" : "sd.mpReady")]; }, k, box, I); check(say + n, s[0] === 1 && s[1] === "" && s[2], JSON.stringify(s)); };
  await p.evaluate((q, c) => { document.querySelector(q).value = c; }, box, code);   /* as for somebody who came in with it */
  await inside("closing"); await tap('[data-hm="closeYes"]'); await sleep(500);
  check(say + "out of the room, and told so", await p.evaluate(I => !(I ? impState.code : mpState.active) && document.getElementById("rrgToast").textContent === RRG.t("host.closedMe") && !localStorage.getItem("rrgActiveSession"), I)); check(say + "the room is gone", await room() === null); await once("closed: said once, no code left", "host.closedMe");
  if (!I) await tap("#modeMultiBtn"); await tap(I ? "#impCreateBtn" : "#mpCreateBtn"); await until(I => { const s = I ? impState : mpState; return !!s.room && s.room.status === "lobby"; }, 12000, I); await sleep(500);
  await p.evaluate((q, I) => { const c = I ? impState.code : mpState.roomCode; document.querySelector(q).value = c; return firebase.database().ref("rooms/" + c).remove(); }, box, I); await sleep(900); await once("the room vanishes: said once, no code left", "sd.hostClosed");
  check(say + "nothing broke on the page", !errs.length, errs.join(" | ")); await ctx.close();
}
await Promise.all([["fast-victorious", "en"], ["stamp", "ko"], ["impostor", "en"]].map(x => play(...x).catch(e => bad.push(x + " stopped short: " + e.message.slice(0, 300)))));
await b.close(); srv.close(); console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\nhost-menu: ${pass} passed, ${bad.length} failed, FAILED` : `host-menu: ${pass} checks, handing over and closing a game, passed`); process.exit(bad.length ? 1 : 0);
