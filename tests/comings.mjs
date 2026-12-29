// tests/comings.mjs — whoever comes, goes or is removed, the lobby keeps all of its parts, and its moving picture runs.
// The owner, 26 December 2026: "In impostor when someone joined and I removed them, the map preview disappeared and I had
// to refresh". The camera was still to greet the one who had gone, the film broke on the empty seat, and one break took
// the seven places, the vote and the picture away for the whole visit.
//   Impostor, with the 3D on: somebody joins and is removed at once, later, after a vote, from between two others, by
//   themselves; a bot; the last vote goes; the host changes; a line drops; the film breaks once, and again and again; and a
//   round begins and ends after that.
//   Fast & Victorious and Stamp the Word: somebody joins and is removed, a bot too: no part of the lobby is missing, and
//   the track's film goes on.
//   node tests/comings.mjs [impostor] [others]   Needs a browser, as tests/center.mjs does.   SHOW=1 tells each step.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("places: NOT RUN, no browser here. After a change to the vote on the place, vote for one, another and the first again at once: the picture must move."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const only = process.argv.slice(2), T0 = Date.now(), LONG = "yooooooyooooooyooooooyooo";
async function open(file){
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 200))); p.on("console", m => { if (/^imp3d|race-fly/.test(m.text())) p.errs.push(m.text().slice(0, 300)); });
  await p.setViewport({ width: 1100, height: 900, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem("tp_lang", "en"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: 1e9 } })); } catch(e){}
    const warn = console.warn; console.warn = (...a) => warn(...a.map(x => x && x.stack || x));
    // every part of the lobby one can see, by its name
    window.PARTS = () => [...document.querySelectorAll("#lobbyPanel [id]")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 20 && e.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }); }).map(e => e.id); });
  await p.goto(base + "/" + file, { waitUntil: "load" }); return p;
}
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false);
// S: the room's state, whichever game it is
const act = (p, f, ...a) => p.evaluate(`(async (...a) => { const S = typeof impState !== "undefined" ? impState : mpState, R = S.roomRef; return (${f})(S, R, ...a); })(...${JSON.stringify(a)})`);
const join = (p, id, name, face = "koala", bot) => act(p, `(S, R, id, name, face, bot) => R.child("players/" + id).set(Object.assign({ name, avatarId: face, online: true, joinedAt: Date.now() }, bot ? { isBot: true, botLevel: "easy" } : {}))`, id, name, face, bot);
const remove = (p, id) => act(p, `(S, R, id) => typeof impRemovePlayer === "function" ? impRemovePlayer(id) : typeof mpRemovePlayer === "function" ? mpRemovePlayer(id) : R.child("players/" + id).remove()`, id);
const leave = (p, id) => act(p, `(S, R, id) => R.child("players/" + id).remove()`, id);
const missing = (p, was) => p.evaluate(was => { const is = PARTS(); return was.filter(x => !is.includes(x)); }, was);

async function impostor(){
  const p = await open("impostor.html?film=light&3d=always"), say = "impostor, "; await until(p, () => typeof impState !== "undefined" && impState.db && RRG.ready, 20000);
  await p.evaluate(() => document.getElementById("impCreateBtn").click());
  // the seven places, the vote and the picture are in view, the film has everybody in it, nothing lies over it, and it goes on
  const well = (ms, n) => until(p, n => { const w = document.getElementById("imp3d"), f = window.Imp3D && Imp3D.film, here = !!w && !w.hidden && w.getBoundingClientRect().height > 100 && w.querySelectorAll("[data-place]").length === 7 && w.querySelector("[data-place]").getBoundingClientRect().height > 20;
    if (!here) window.GAPS = (window.GAPS || 0) + 1; if (!here || !f || f.cold || f.N !== n || !w.querySelector(".i3-film.on") || (w.querySelector(".i3-still") || {}).naturalWidth < 2){ window.RUN = null; return false; }
    if (!window.RUN || RUN.f !== f){ window.RUN = { f, n: 0 }; if (!f.told){ f.told = 1; const s = f.show; f.show = function(){ if (window.RUN && RUN.f === f) RUN.n++; return s.apply(this, arguments); }; } } return RUN.n >= 3; }, ms, n);
  const how = () => p.evaluate(() => JSON.stringify({ gone: !document.getElementById("imp3d") || document.getElementById("imp3d").hidden, film: !!Imp3D.film, N: Imp3D.film && Imp3D.film.N, players: Object.keys(impState.room.players).length, level: Imp3D.level, at: Imp3D.film && Imp3D.film.last && Imp3D.film.last.k }));
  const step = async (name, n, ms = 30000, guest) => { await p.evaluate(() => { window.GAPS = 0; }); const ok = await well(ms, n), gaps = await p.evaluate(() => window.GAPS); check(say + name + ": the places are there and the picture runs", ok, ok ? "" : await how() + " " + p.errs.slice(-1)); check(say + name + ": never away for a moment", !gaps, gaps + " looks without it"); if (was.length && !guest){ const m = await missing(p, was); check(say + name + ": every part of the lobby is there", !m.length, m.join()); } if (process.env.SHOW) console.log(Math.round((Date.now() - T0) / 1000) + " s", name, ok); };
  let was = []; await until(p, () => window.Imp3D && document.getElementById("imp3d"), 20000); await step("alone", 1, 60000); was = (await p.evaluate(() => PARTS())).filter(x => !/toast|tip|hint/i.test(x));
  await join(p, "pX", LONG); await step("somebody joins", 2); await remove(p, "pX"); await sleep(1500); await step("and is removed while they are greeted", 1); await sleep(5200); await step("and some seconds later", 1);
  await join(p, "pX", LONG); await act(p, `(S, R) => R.child("imp/placeVotes/pX").set("village")`); await step("somebody joins and votes", 2); await sleep(5500); await remove(p, "pX"); await sleep(1500); await step("and is removed later", 1); await sleep(4000);
  await join(p, "pA", "Noah", "wombat"); await sleep(300); await join(p, "pB", "Ruth", "magpie"); await step("two join", 3); await leave(p, "pA"); await sleep(1500); await step("the one between leaves while the other is greeted", 2);
  check(say + "the greeting stays with the one who came last", await p.evaluate(() => { const m = Imp3D.film.marks.filter(m => m.k === "hello").pop(); return !m || m.seat === impPlayerOrder(impState.room).indexOf("pB"); }));
  await act(p, `(S, R) => R.update({ hostId: "pB", host: "pB" })`); await step("the host hands over", 2, 30000, true);   await act(p, `(S, R) => R.update({ hostId: S.playerId, host: S.playerId })`); await leave(p, "pB"); await sleep(1500); await step("and gets it back, alone", 1);
  await p.evaluate(() => impAddBot("easy")); await step("a bot", 2); await p.evaluate(() => { const r = impState.room.players; impRemovePlayer(Object.keys(r).find(k => r[k].isBot)); }); await sleep(1500); await step("and it is removed", 1);
  await act(p, `(S, R) => R.child("imp/placeVotes/" + S.playerId).set("camp")`); await sleep(400); await act(p, `(S, R) => R.child("imp/placeVotes").remove()`); await step("the last vote goes", 1);
  await act(p, `(S, R) => R.child("players/" + S.playerId + "/online").set(false)`); await sleep(500); await act(p, `(S, R) => R.child("players/" + S.playerId + "/online").set(true)`); await step("a line drops and comes back", 1);
  check(say + "no fault on the way", !p.errs.length, p.errs.join("; ").slice(0, 500)); p.errs = [];
  await p.evaluate(() => { Imp3D.film.show = () => { throw new Error("a break made by this check"); }; }); await until(p, () => !Imp3D.film, 5000); await step("the film breaks once", 1);
  // it breaks again and again: the vote and a still picture stay, and it comes back once it can
  await p.evaluate(() => { window.BAD = setInterval(() => { const f = Imp3D.film; if (f && !f.bad){ f.bad = 1; f.show = () => { throw new Error("a break made by this check"); }; } }, 5); }); await sleep(6000);
  const still = await p.evaluate(() => { const w = document.getElementById("imp3d"), i = w.querySelector(".i3-still"); return !w.hidden && w.querySelectorAll("[data-place]").length === 7 && i.naturalWidth > 2 && !w.querySelector(".i3-film.on"); }); check(say + "the film breaks again and again: the vote and the still picture stay", still, await how());
  await p.evaluate(() => { clearInterval(window.BAD); }); await step("and it comes back by itself", 1, 120000);
  // a round whose film breaks three times in a row goes on without it, and the lobby after it has its picture again
  for (const l of ["easy", "easy", "easy"]) await p.evaluate(l => impAddBot(l), l); await until(p, () => Object.keys(impState.room.players).length === 4, 5000); await p.evaluate(() => document.getElementById("mpStartBtn").click());
  check(say + "a round begins", await until(p, () => impState.room.status === "playing" && !!impState.room.imp, 60000)); await p.evaluate(() => { window.BAD = setInterval(() => { const f = Imp3D.film; if (f && !f.bad){ f.bad = 1; f.show = () => { throw new Error("a break made by this check"); }; } }, 5); });
  check(say + "its film breaks again and again: the round goes on without it", await until(p, () => !Imp3D.live() && impState.room.status === "playing" && (w => !w.hidden && w.classList.contains("flat") && !w.querySelector(".i3-film.on") && w.querySelector(".i3-still").naturalWidth > 2)(document.getElementById("imp3d")) && document.documentElement.classList.contains("i3-pic") /* since v2.659.0 the place stays, as a still picture */ && !document.documentElement.classList.contains("i3") && !document.getElementById("impCine").classList.contains("film"), 240000), await how() + " " + await p.evaluate(() => JSON.stringify([Imp3D.live(), impState.room.status, (impState.room.imp || {}).phase, document.getElementById("imp3d").hidden, document.documentElement.className, document.getElementById("impCine").className]))); /* three films are made and break on the way there: minutes on a busy computer */ await p.evaluate(() => clearInterval(window.BAD));
  await act(p, `(S, R) => { R.child("imp").remove(); return R.update({ status: "lobby" }); }`); await step("back in the lobby after it", 4, 150000);
  await p.close();
}
async function other(file){
  const p = await open(file), say = file.split(".")[0] + ", "; await until(p, () => typeof mpState !== "undefined" && mpState.enabled && mpState.serverOffsetMs !== null, 25000);
  await p.evaluate(() => { const q = document.getElementById("modeMultiBtn"); if (q) q.click(); }); await sleep(700);
  await p.evaluate(() => { const set = (i, v) => { const e = document.getElementById(i); if (e){ e.value = String(v); e.dispatchEvent(new Event("change", { bubbles: true })); } }; set("chapterSel", 1); set("endChapterSel", 1); set("fromSel", 1); set("toSel", 2); document.getElementById("mpCreateBtn").click(); });
  check(say + "a lobby", await until(p, () => mpState.room && mpState.room.status === "lobby", 20000), p.errs.join()); await sleep(2500);
  const track = await p.evaluate(() => !!document.getElementById("lobbyTrack")), film = ms => until(p, () => RaceTrack.shown()[1] && !!document.querySelector("#lobbyTrack .tk-live"), ms); if (track) check(say + "the track's film runs", await film(120000), await p.evaluate(() => RaceTrack.shown().join()));
  const was = (await p.evaluate(() => PARTS())).filter(x => !/toast|tip|hint/i.test(x)); check(say + "the lobby has parts to look at", was.length > 5, was.join());
  for (const [name, come, go] of [["somebody joins and is removed", () => join(p, "pX", LONG), () => remove(p, "pX")], ["somebody joins and leaves", () => join(p, "pY", "Noah", "wombat"), () => leave(p, "pY")], ["a bot comes and goes", () => p.evaluate(() => mpAddBot("easy")), () => p.evaluate(() => { const r = mpState.room.players, k = Object.keys(r).find(k => r[k].isBot); return mpRemoveBot(k); })]]){
    await come(); check(say + name + ": two of them", await until(p, () => Object.keys(mpState.room.players).length === 2, 6000)); await sleep(700); await go(); check(say + name + ": alone again", await until(p, () => Object.keys(mpState.room.players).length === 1, 6000)); await sleep(1200);
    const m = await missing(p, was); check(say + name + ": every part of the lobby is there", !m.length, m.join()); if (track) check(say + name + ": the track's film runs", await film(90000), await p.evaluate(() => RaceTrack.shown().join())); if (process.env.SHOW) console.log(Math.round((Date.now() - T0) / 1000) + " s", say, name);
  }
  check(say + "no error on the way", !p.errs.length, p.errs.join("; ").slice(0, 400)); await p.close();
}
const go = async (n, f) => { if (!only.length || only.includes(n)) try { await f(); } catch (e){ check(n + ": the check ran to its end", false, String(e.stack || e).slice(0, 400)); } };
await go("impostor", impostor); for (const f of ["fast-victorious.html?3d=always", "stamp.html"]) await go("others", () => other(f));
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  comings: " + x)); console.log("comings: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
