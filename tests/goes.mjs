// tests/goes.mjs — whoever was sent away, or has left, is in none of the pictures that come after.
// The owner, 26 December 2026: "After “You sent away a friend” scene in Impostor, that character walks away, but then the
// table scene after that they are there for about a second still". Who sits at the table was asked only when the room sent
// something, so the first pictures of a new scene were drawn with last scene's people. A look at the settled picture can't
// see that, so this looks at every single picture that is drawn, from the first one of each scene on.
//   Impostor, 3D on, seven players, two impostors: a civilian is sent out, then an impostor; the scene told to its end, and
//   tapped through; the room's next word late; the page opened anew in the middle; somebody leaves while they write; the
//   round without films (less movement); Fast mode; the last vote and the end.
//   Fast & Victorious and Stamp the Word: whoever left is not in the next round's list, nor on the podium.
//   node tests/goes.mjs [story] [quick] [still] [others]   Needs a browser, as tests/center.mjs does.   SHOW=1 tells each step.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("goes: NOT RUN, no browser here. After a change to who sits at Impostor's table, send somebody out with two impostors: the very first look at the next scene has an empty seat."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const only = process.argv.slice(2), T0 = Date.now(), tell = (...a) => process.env.SHOW && console.log(Math.round((Date.now() - T0) / 1000) + " s", ...a);
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false);
async function open(file, calm){
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 200))); p.on("console", m => { if (/^imp3d/.test(m.text()) && !/the chip is slow to get ready|the characters are slow to come/.test(m.text()) /* a very busy computer: the site tries again by itself, and every picture asked for below still has to come */) p.errs.push(m.text().slice(0, 300)); });
  await p.setViewport({ width: 900, height: 700, deviceScaleFactor: 1 }); if (calm) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem("tp_lang", "en"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: 1e9 } })); } catch(e){}
    // every picture of the film: which moment, how far in, and who was in it. Asked of the figures themselves, as they were drawn.
    window.PICS = []; setInterval(() => { const f = window.Imp3D && Imp3D.film; if (!f || f.told) return; f.told = 1; const s = f.show; f.show = function(t, o){ const r = s.call(this, t, o), m = f.marks.filter(m => m.at <= t).pop(), room = impState.room, ids = impPlayerOrder(room).concat(Object.keys((room.imp || {}).names || {}));
      const cast = window.CAST || []; PICS.push({ end: f.marks.some(m => m.at <= t && (m.k === "hunt" || m.k === "after")), k: m.k, id: m.k + m.at.toFixed(3), u: +(t - m.at).toFixed(3), pid: m.pid, seat: m.seat, in: f.actors.filter(a => a.root.visible).map(a => cast[a.seat]), there: f.actors.filter(a => a.root.visible && a.C.root.visible).map(a => cast[a.seat]), cards: f.actors.filter(a => a.card && a.card.visible).map(a => cast[a.seat]) }); return r; }; }, 5); });
  await p.goto(base + "/" + file, { waitUntil: "load" }); return p;
}
// a round with seven at the table and two impostors; the others' clues and votes are written for them
async function round(p, fast){
  await until(p, () => typeof impState !== "undefined" && impState.db && RRG.ready, 20000); await p.evaluate(() => document.getElementById("impCreateBtn").click()); await until(p, () => impState.room, 20000);
  await p.evaluate(fast => { for (let i = 0; i < 6; i++) impAddBot("easy"); impState.roomRef.update({ "imp/impostors": 2, "imp/cinematic": !fast, ["imp/placeVotes/" + impState.playerId]: "village" }); }, fast);
  await until(p, () => Imp3D.film && !Imp3D.film.cold && Imp3D.film.N === 7, 240000); await p.evaluate(() => document.getElementById("mpStartBtn").click());
  const ok = await until(p, () => impState.room.status === "playing" && impHostDeal() && impState.room.imp.phase && PICS.length && PICS[PICS.length - 1].k === "write", 240000);   // past the dealing
  return ok && p.evaluate(() => { window.CAST = impPlayerOrder(impState.room); const d = impHostDeal(); window.impBotCastVote = () => {}; window.impBotSendsAway = () => true; ImpTalk.stay = () => null; ImpTalk.speech = () => [];   // whoever is voted for is sent away: that is what this looks at
    setInterval(() => { const r = impState.room, i = (r && r.imp) || {}; if (i.phase === "stand" && impNowMs() >= i.standFrom && impOnce("ENOUGH" + impDayKey(r))) impState.roomRef.child("imp/stand/done").set(true); if (i.phase === "decide" && impStandPid(r) !== impState.playerId && !impMyChoice(r)) impChoose(true); }, 200); return { me: impState.playerId, ids: CAST, wolves: d.impostorIds, two: d.impostorIds.length }; });
}
const skip = p => p.evaluate(() => { ImpCine.reset(true); });
// straight to the vote, and everybody votes for the same one; the room itself counts, decides and goes on
const send = (p, pid) => p.evaluate(async pid => { const R = impState.roomRef; ImpCine.reset(true); await R.update({ "imp/phase": "vote", "imp/voteEndsAt": Date.now() + 60000, "imp/debateEndsAt": null, "imp/turnEndsAt": null, "imp/night": null, "imp/silenced": null }); await new Promise(r => setTimeout(r, 2200)); const v = {}, ids = impVoterIds(impState.room); ids.forEach(x => { v["imp/votes/" + x] = x === pid ? ids.find(y => y !== pid) : pid; }); window.PICS = []; await R.update(v); }, pid);
// what was drawn, scene by scene: how many pictures, and whoever had no business in them
const pics = (p, gone) => p.evaluate(gone => { const by = []; for (const x of PICS){ let l = by[by.length - 1]; if (!l || l.id !== x.id) by.push(l = { id: x.id, k: x.k, n: 0, first: x.u, in: 0, late: 0, wrong: 0, cards: 0 }); l.n++; if (x.k === "leave" && x.u > (PICS.some(q => q.k === "stand") ? 2.8 : 1.95) && (x.there || []).includes(gone)){ l.late++; (l.lateAt = l.lateAt || []).push(Math.round(x.u * 100) / 100); } if (x.in.includes(gone)){ l.in++; l.wrong = x.u; } if (x.cards.includes(gone)) l.cards++; } return by; }, gone);
const NEXT = ["sleep", "wake", "silenced", "write", "clue", "say", "debate"], look = async (p, say, gone, scenes) => {
  const l = await pics(p, gone), after = l.slice(l.findIndex(x => x.k === "leave" || NEXT.includes(x.k))), next = after.filter(x => NEXT.includes(x.k)); tell(say, l.map(x => x.k + " " + x.in + "/" + x.n).join(", "));
  check(say + "the scenes were drawn", scenes.every(k => after.some(x => x.k === k)), l.map(x => x.k).join()); check(say + "they keep their seat until then", l.filter(x => ["count", "accused", "reveal"].includes(x.k)).every(x => x.in === x.n), l.map(x => x.k + " " + x.in + "/" + x.n).join(", "));
  check(say + "gone from the first picture of the next scene on", next.length && next.every(x => !x.in), next.filter(x => x.in).map(x => x.in + " of " + x.n + " pictures of " + x.k + ", up to " + x.wrong + " s in").join("; ")); check(say + "their card and slip too", next.every(x => !x.cards)); check(say + "the walk ends with the empty seat", after.every(x => !x.late), after.filter(x => x.late).map(x => x.late + " of " + x.n + " pictures of " + x.k + ", at " + x.lateAt.join()).join("; "));
};
async function story(){
  const p = await open("impostor.html?film=light&3d=always"), r = await round(p); check("a round with two impostors begins", r && r.two === 2, JSON.stringify(r)); if (!r) return p.close(); const town = r.ids.filter(x => x !== r.me && !r.wolves.includes(x)), wolf = r.wolves.find(x => x !== r.me);
  // the room's next word comes late: nothing but the film's own time may empty the seat
  await p.evaluate(() => { window.impHostWatch = (w => function(room){ if (room.imp.phase === "night" && Date.now() - (window.HELD || (window.HELD = Date.now())) < 16000) return; return w(room); })(impHostWatch); });
  await send(p, town[0]); await until(p, () => PICS.some(x => x.k === "sleep" && x.u > 2.5), 60000); await look(p, "a civilian, told to the end: ", town[0], ["sleep"]);
  // the page is opened anew in the night: it lands on the table without them
  await p.evaluate(() => { window.PICS = []; document.dispatchEvent(new Event("tp-lang-change")); }); await until(p, () => PICS.length > 3, 60000); check("the film made anew: gone from its first picture", await p.evaluate(g => PICS.length && PICS.every(x => !x.in.includes(g)), town[0]));
  // somebody leaves while they write: gone at once
  await p.evaluate(() => { window.HELD = 1; }); await until(p, () => impState.room.imp.phase === "clues", 60000); await until(p, () => PICS.length && PICS[PICS.length - 1].k === "write", 30000);
  await p.evaluate(id => { window.PICS = []; impState.roomRef.child("players/" + id).remove(); }, town[1]); await until(p, id => !impState.room.players[id] && PICS.length > 3, 20000, town[1]); check("whoever leaves is gone with the next picture", await p.evaluate(g => { const a = PICS.map(x => x.in.includes(g)); return a.indexOf(false) > -1 && a.indexOf(false) < 4 && !a.slice(a.indexOf(false)).includes(true); }, town[1]));
  // an impostor goes the same way, tapped through
  const still2 = await p.evaluate(() => impState.room.status === "playing" && impState.room.imp.phase !== "results"); if (still2 && wolf){
    await send(p, wolf); await until(p, () => PICS.some(x => x.k === "accused" || x.k === "stand"), 30000); await p.evaluate(() => { window.TAP = setInterval(() => document.getElementById("impCine").click(), 520); }); await until(p, () => PICS.some(x => x.k === "sleep" && x.u > 2 || x.k === "after"), 60000); await p.evaluate(() => clearInterval(window.TAP));
    await look(p, "an impostor, tapped through: ", wolf, []); check("the one before is in none of it", (await pics(p, town[0])).filter(x => !["hunt", "after"].includes(x.k)).every(x => !x.in || x.k === "hunt")); }
  check("no fault on the way", !p.errs.length, p.errs.join("; ").slice(0, 400)); await p.close();
}
// Fast mode has no night: the table is the next thing one sees. And the vote that ends the round: nobody is OUT before it is told.
async function quick(){
  const p = await open("impostor.html?film=light&3d=always"), r = await round(p, true); check("a fast round begins", r && r.two === 2); if (!r) return p.close(); const town = r.ids.filter(x => x !== r.me && !r.wolves.includes(x));
  await send(p, town[0]); await until(p, () => PICS.some(x => x.k === "write" && x.u > 2.5), 60000); await look(p, "fast: ", town[0], ["write"]);
  await p.evaluate(() => { if (window.Podium3D) Podium3D.round = () => false; window.EARLY = 0; new MutationObserver(() => { const s = document.querySelectorAll("#mpPlayerList .is-out").length, c = document.getElementById("impCine"); if (s > 2 && (c.hidden || c.classList.contains("soft")) && impState.room.imp.phase === "vote") window.EARLY++; }).observe(document.getElementById("mpPlayerList"), { childList: true, subtree: true, attributes: true }); });
  // three innocents have to go before two impostors are as many as the rest: seven at the table, so the second and the third
  await send(p, town[1]); await until(p, () => impState.room.imp.day === 3 || impState.room.imp.phase === "results", 30000); if (await p.evaluate(() => impState.room.imp.phase !== "results")){ await until(p, () => PICS.some(x => x.k === "write" && x.u > .5), 60000); await look(p, "fast, the second: ", town[1], ["write"]); await send(p, town[2]); }
  await until(p, () => impState.room.imp.phase === "results", 30000); await until(p, () => PICS.some(x => x.end), 90000); const l = await p.evaluate(g => { const i = PICS.findIndex(x => x.end); return { before: PICS.slice(0, i).filter(x => x.in.includes(g)).map(x => x.k), end: PICS[i].in.length }; }, town[0]);
  check("the last vote: whoever went before is in none of it", !l.before.length, [...new Set(l.before)].join()); check("and everybody is back for the last scene", l.end === 7, l.end); check("nobody is OUT in the list before it was told", !(await p.evaluate(() => window.EARLY)), await p.evaluate(() => window.EARLY));
  check("the film ends on the last scene, not on a face", await until(p, () => PICS[PICS.length - 1].k === "after" && PICS[PICS.length - 1].u > 3, 40000), await p.evaluate(() => PICS[PICS.length - 1].k)); check("fast: no fault on the way", !p.errs.length, p.errs.join("; ").slice(0, 400)); await p.close();
}
// less movement: single pictures, no walk away; the night's one shows the empty seat
async function calm(){
  const p = await open("impostor.html?film=light&3d=always", true), r = await round(p); check("a round with less movement begins", r && r.two === 2); if (!r) return p.close(); const town = r.ids.filter(x => x !== r.me && !r.wolves.includes(x));
  await send(p, town[0]); await until(p, () => PICS.some(x => x.k === "sleep"), 60000); await sleep(1500); await look(p, "less movement: ", town[0], ["sleep"]); check("less movement: no fault on the way", !p.errs.length, p.errs.join("; ").slice(0, 400)); await p.close();
}
// the other two games: whoever leaves in a round is nowhere on the page in the next one (the lists, the road, the desks and the podium are all made from these)
async function other(file){
  const p = await open(file), say = file.split(".")[0] + ", ", LEFT = "Zebedee"; await until(p, () => typeof mpState !== "undefined" && mpState.enabled && mpState.serverOffsetMs !== null, 25000); await p.evaluate(() => { const q = document.getElementById("modeMultiBtn"); if (q) q.click(); }); await sleep(700);
  await p.evaluate(() => { const set = (i, v) => { const e = document.getElementById(i); if (e){ e.value = String(v); e.dispatchEvent(new Event("change", { bubbles: true })); } }; set("chapterSel", 1); set("endChapterSel", 1); set("fromSel", 1); set("toSel", 2); document.getElementById("mpCreateBtn").click(); });
  await until(p, () => mpState.room && mpState.room.status === "lobby", 20000); await p.evaluate(async (LEFT) => { mpAddBot("easy"); await mpState.roomRef.child("players/pZ").set({ name: LEFT, avatarId: "koala", online: true, joinedAt: Date.now() }); await mpState.roomRef.update({ matchRounds: 3 }); }, LEFT); await sleep(800);
  await p.evaluate(() => document.getElementById("mpStartBtn").click()); check(say + "a match begins", await until(p, () => mpState.room.status === "playing", 90000), await p.evaluate(() => mpState.room.status)); await sleep(1500);
  // seen anywhere but in the chat, where it says that they left
  const seen = () => p.evaluate(LEFT => [...document.querySelectorAll("body *")].filter(e => !e.children.length && (e.textContent || "").includes(LEFT) && !e.closest("[id*=hat], [class*=chat], [class*=toast], [role=status], script") && e.getClientRects().length && e.checkVisibility({ checkVisibilityCSS: true })).map(e => (e.closest("[id]") || {}).id || e.className), LEFT);
  check(say + "they are in the round", (await seen()).length > 0); await p.evaluate(() => mpState.roomRef.child("players/pZ").remove()); await until(p, () => !mpState.room.players.pZ, 5000); await sleep(1200); check(say + "they leave: out of the round at once", !(await seen()).length, (await seen()).join());
  await p.evaluate(async () => { const R = mpState.roomRef, r = mpState.room; await R.update({ status: "finished" }); }); await sleep(4000); check(say + "and in no picture of the result", !(await seen()).length, (await seen()).join()); check(say + "no error on the way", !p.errs.length, p.errs.join("; ").slice(0, 300)); await p.close();
}
const go = async (n, f) => { if (!only.length || only.includes(n)) try { await f(); } catch (e){ check(n + ": the check ran to its end", false, String(e.stack || e).slice(0, 400)); } tell("done", n); };
await Promise.all([go("story", story), (async () => { await go("quick", quick); await go("still", calm); for (const f of ["fast-victorious.html", "stamp.html"]) await go("others", () => other(f)); })()]);
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  goes: " + x)); console.log("goes: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
