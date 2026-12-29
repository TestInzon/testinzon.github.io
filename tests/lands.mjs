// tests/lands.mjs — (the owner, 25 December 2026: the badge under a name "looks like it's
// placing itself there … multiple times before settling"). A room tells its page about
// every little thing that happens, and a list drawn again plays its entrances again. This
// opens the real pages with the network off, hands them a made-up room, stirs it several
// times a second (somebody's line drops, a note is written, the points arrive late), and
// fails when anything that lands does so twice, or when somebody's badge doesn't land at all.
// tests/run-all.sh runs it. Needs a browser like tests/center.mjs; says NOT RUN without one.
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("lands: NOT RUN, no browser here. After a change to a list that is drawn again, run this where there is one."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 900000 /* the patient clock below makes ten seconds long on a busy computer */, args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0, fail = 0; const check = (n, ok, x = "") => { if (ok) pass++; else { fail++; console.log("  ✗ " + n + " " + x); } };
const open = async (f, w, still) => { const c = await b.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: w, height: 844, isMobile: w < 800, hasTouch: w < 800 }); if (still) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  // A patient clock: a computer too busy to draw for a while loses no time by it, so the page's own moments come one after the other as on a phone.
  await p.evaluateOnNewDocument(() => { const real = Date.now.bind(Date), run = performance.now.bind(performance); let lost = 0, last = run(); const tick = () => { const t = run(); if (t - last > 90) lost += t - last - 50; last = t; };
    Date.now = () => { tick(); return Math.round(real() - lost); }; performance.now = () => { tick(); return last - lost; }; setInterval(tick, 20); });
  await p.evaluateOnNewDocument(() => { localStorage.setItem("tp_lang", "en"); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "dolphin", description: "" })); });
  await p.goto(base + "/" + f, { waitUntil: "load" }); await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(() => { window.__l = {}; document.addEventListener("animationstart", e => { const a = e.target.getAnimations({ subtree: true }).find(a => a.animationName === e.animationName); if (a && a.effect.getTiming().iterations === Infinity) return;
      const o = e.target.closest("[data-title-for],[data-pid],[data-player-row],[title],tr,[id]"), at = o && (o.getAttribute("data-title-for") || o.getAttribute("data-pid") || o.getAttribute("data-player-row") || o.title || (o.tagName === "TR" ? "row" + o.rowIndex + e.target.cellIndex : o.id)), k = e.animationName + " on " + (o && o.closest("#recapYou") ? "you:" : "") + at; __l[k] = (__l[k] || 0) + 1; }, true);
    window.__ref = new Proxy(function(){}, { get: (t, k) => k === "then" ? undefined : k === Symbol.toPrimitive ? () => "a seat" : ["set", "update", "remove", "push", "transaction", "once", "get", "cancel"].includes(k) ? () => Object.assign(Promise.resolve({ val: () => null, exists: () => false, committed: false }), { key: "k" }) : k === "key" ? "k" : k === "root" || k === "parent" || k === "ref" ? __ref : () => __ref, apply: () => __ref }); });
  return p; };

// 1. Fast & Victorious, the scoreboard after a round: 2, 5 and 10 seats, me in the middle of a full room too.
const board = async ([seats, w, me, still]) => {
  const p = await open("fast-victorious.html", w, still), tag = `${seats} players, ${w} px${still ? ", less movement" : ""}`;
  const r = await p.evaluate(async (seats, me) => {
    const now = Date.now(), players = {}, submissions = {}, award = {}, keys = ["star", "sowed"];
    for (let i = 0; i < seats; i++){ const id = "p" + i; players[id] = { name: "Name" + i, avatarId: "dolphin", online: true, isHost: i === 0, joinedAt: now + i };
      submissions[id] = { playerId: id, name: "Name" + i, avatarId: "dolphin", pct: 90 - i * 5, correct: 50 - i, total: 55, missed: i + 5, wrong: 0, misspelt: 0, durationMs: 30000 + i * 900 };
      award[id] = { points: 100 - i * 8, wins: i ? 0 : 1, bestPct: 90 - i * 5, lastPoints: 100 - i * 8, titleKey: keys[i ? 1 : 0], titleRound: 1, rounds: 1 }; }
    const room = { status: "finished", round: 1, matchRound: 1, matchRounds: 2, hostId: "p0", players, submissions, version: "niv2011", passage: { ver: "niv2011", chapter: 1, from: 1, endChapter: 1, to: 3, label: "Revelation 1:1–3" }, finishedAt: now, beatEndsAt: now + 10000, beatWindowMs: 10000 };
    Object.assign(mpState, { active: true, roomCode: "TESTER", playerId: "p" + me, isHost: false, serverOffsetMs: 0, roomRef: __ref, submitted: true });
    const snap = () => mpOnRoomValue({ val: () => JSON.parse(JSON.stringify(room)), exists: () => true, key: "TESTER" }), nap = ms => new Promise(f => setTimeout(f, ms)), errs = [];
    let pointsOver = 0, seenAt = null;
    for (let i = 0; Date.now() - now < 9600; i++){ if (i === 3) room.session = { lastRound: 1, players: award };
      room.stir = i; const q = players["p" + (seats - 1)]; if (i % 5 === 4) q.online = !q.online; try { snap(); } catch (e){ errs.push(e.message); } await nap(170);
      if (seenAt === null && document.querySelector(".bdg.land")) seenAt = Date.now() - now;
      const L = document.querySelector("#recapBoard .bdg.land"); if (L){ const w = L.querySelector(".bdg-w").getBoundingClientRect(), t = L.closest("li").querySelector(".recap-total").getBoundingClientRect(); if (w.right > t.left + 1) pointsOver++; } }
    const vis = e => e.checkVisibility({ checkVisibilityCSS: true });
    return { l: __l, errs: [...new Set(errs)].slice(0, 3), seenAt, pointsOver, shown: [...document.querySelectorAll("#recapBoard .bdg")].filter(vis).length, table: [...document.querySelectorAll("#leaderboardBody .bdg")].filter(e => getComputedStyle(e).visibility === "visible").length, you: !!document.querySelector("#recapYou .bdg"), youIn: !document.querySelector("#recapYou .wait"), sdLayer: document.getElementById("sdAnnounce").hidden };
  }, seats, me);
  const twice = Object.entries(r.l).filter(x => x[1] > 1), landed = Object.keys(r.l).filter(k => /^bdgSign on p/.test(k)).length;
  check(tag + ": nothing lands twice", !twice.length, twice.map(x => x.join(" x")).slice(0, 6).join(", ")); check(tag + ": the room is read without an error", !r.errs.length, r.errs.join(" | "));
  check(tag + ": " + (still ? "the badges are simply there" : "everybody's badge lands"), landed === (still ? 0 : seats) && r.shown === seats, landed + " landed, " + r.shown + " shown"); check(tag + ": the table below shows them too", r.table === seats, String(r.table));
  if (!still){ check(tag + ": after the points", r.seenAt > 3000 && r.seenAt < 8000, String(r.seenAt)); check(tag + ": never over the points", !r.pointsOver); }
  if (seats === 10) check(tag + ": my row is off the screen, so mine lands beside my words", r.you && r.youIn && r.l["bdgSign on you:recapYou"] === 1); else check(tag + ": my row is in sight, so mine lands there only", !r.you);
  await p.close(); };
await Promise.all([[[2, 390, 0], [5, 390, 0, true]], [[5, 1280, 1]], [[10, 390, 8]]].map(async l => { for (const j of l) await board(j); }));

// 1b. Stamp the Word, the same board (round-badges.js): between rounds, and after the podium.
const stamped = async ([seats, w, me, final, still]) => {
  const p = await open("stamp.html", w, still), tag = `Stamp, ${seats} players, ${w} px${final ? ", the match's end" : ""}${still ? ", less movement" : ""}`;
  const r = await p.evaluate(async (seats, me, final) => {
    const now = Date.now(), players = {}, totals = {}, roundScores = {}, by = {}, words = {}, all = TPStampTitles.LIST;
    for (let i = 0; i < seats; i++){ const id = "p" + i; players[id] = { name: "Name" + i, avatarId: "dolphin", online: true, isHost: i === 0, joinedAt: now + i, stWords: 40 - i, stVerse: 3, stRound: 400 - i * 30 }; totals[id] = 900 - i * 40; roundScores[id] = 400 - i * 30; by[id] = all[i % 12]; words[id] = 40 - i; }
    const film = final ? 300 : 0, show = RRG.recapMs, room = { status: final ? "finished" : "scoreboard", round: 1, matchRound: final ? 2 : 1, hostId: "p0", players, settings: { roundsTotal: 2, hidePct: 30, roundLenSec: 60 }, passage: { ver: "niv2011", chapter: 1, from: 1, endChapter: 1, to: 3, label: "Revelation 1:1–3" } };
    Object.assign(mpState, { active: true, roomCode: "TESTER", playerId: "p" + me, isHost: false, serverOffsetMs: 0, roomRef: __ref });
    if (window.StampCine) StampCine.finale = () => false;
    const snap = () => mpOnRoomValue({ val: () => JSON.parse(JSON.stringify(room)), exists: () => true, key: "TESTER" }), nap = ms => new Promise(f => setTimeout(f, ms)), errs = []; let over = 0, was = 0, stall = 0;
    requestAnimationFrame(function step(t){ if (was && Date.now() - now > 3000) stall = Math.max(stall, t - was); was = t; requestAnimationFrame(step); });   // a computer too busy to draw for that long shows a badge standing
    for (let i = 0; Date.now() - now < (final ? show + 1500 : 10500); i++){ if (i === 3) Object.assign(room, { totals, roundScores, stBadges: { round: 1, by, words }, beatWindowMs: final ? show : TPReady.OPEN_MS, recapEndsAt: final ? now + film + show : null, beatEndsAt: now + film + TPReady.OPEN_MS + (final ? show : 0) });
      room.stir = i; const q = players["p" + (seats - 1)]; if (i % 5 === 4) q.online = !q.online; try { snap(); } catch (e){ errs.push(e.message); } await nap(170);
      const L = document.querySelector("#recapBoard .bdg.land"); if (L){ const a = L.querySelector(".bdg-w").getBoundingClientRect(), t = L.closest("li").querySelector(".recap-total").getBoundingClientRect(); if (a.right > t.left + 1 && a.bottom > t.top && a.top < t.bottom) over++; } }
    const vis = e => e.checkVisibility({ checkVisibilityCSS: true }); return { l: __l, errs: [...new Set(errs)].slice(0, 3), over, stall: Math.round(stall), shown: [...document.querySelectorAll("#recapBoard .bdg")].filter(vis).length, you: !!document.querySelector("#recapYou .bdg"), wide: document.documentElement.scrollWidth - innerWidth };
  }, seats, me, !!final);
  const twice = Object.entries(r.l).filter(x => x[1] > 1 && /bdg/.test(x[0])), landed = Object.keys(r.l).filter(k => /^bdgSign on p/.test(k)).length;
  check(tag + ": no badge lands twice", !twice.length, twice.map(x => x.join(" x")).slice(0, 6).join(", ")); check(tag + ": the room is read without an error", !r.errs.length, r.errs.join(" | "));
  check(tag + ": " + (still ? "the badges are simply there" : "everybody's badge lands"), r.shown === seats && landed === (still ? 0 : seats), landed + " landed, " + r.shown + " shown, longest pause " + r.stall + " ms"); check(tag + ": never over the points", !r.over, String(r.over)); check(tag + ": no wider than the screen", r.wide <= 0, String(r.wide));
  if (!final) check(tag + ": mine beside my words only when my row is off the screen", r.you === (seats === 10), String(r.you));
  await p.close(); };
await Promise.all([[[2, 390, 0], [5, 1280, 1, true]], [[10, 390, 8], [5, 390, 0, false, true]]].map(async l => { for (const j of l) await stamped(j); }));

// 2. Impostor: a face pops when it is done, not when the next one is.
{ const p = await open("impostor.html", 390); const r = await p.evaluate(async () => { const e = document.getElementById("impClueSeats"); for (let k = e; k && k !== document.body; k = k.parentElement){ k.hidden = false; k.classList.remove("hidden"); if (getComputedStyle(k).display === "none") k.style.setProperty("display", "block", "important"); }
    const room = { round: 1, imp: { day: 1 }, players: {} }, ids = ["a", "b", "c", "d"]; ids.forEach(i => { room.players[i] = { name: i, avatarId: "dolphin" }; });
    for (let n = 1; n <= 4; n++){ for (let k = 0; k < 3; k++){ impPaint("impClueSeats", impSeatsHTML(room, ids, x => ids.indexOf(x) < n, "imp.wroteMark")); await new Promise(f => setTimeout(f, 150)); } } return Object.entries(__l).filter(x => /cinePop/.test(x[0])); });
  check("Impostor: four done faces pop once each", r.length === 4 && r.every(x => x[1] === 1), JSON.stringify(r)); await p.close(); }

// 3. Stamp's count shakes the panel three times; the panel's own entrance must not come back after each.
{ const p = await open("stamp.html", 390); const r = await p.evaluate(async () => { const e = document.getElementById("countdownPanel"); for (let k = e; k && k !== document.body; k = k.parentElement){ k.hidden = false; k.classList.remove("hidden"); if (getComputedStyle(k).display === "none") k.style.setProperty("display", "block", "important"); }
    e.classList.add("stage-enter"); for (let i = 0; i < 3; i++){ await new Promise(f => setTimeout(f, 900)); StampFilm.count(); } await new Promise(f => setTimeout(f, 900)); return Object.entries(__l).filter(x => /^sdRise on countdownPanel/.test(x[0])); });
  check("Stamp: a shaken panel doesn't come in again", r.length === 1 && r[0][1] === 1, JSON.stringify(r)); await p.close(); }
await b.close(); srv.close(); console.log(fail ? `lands: ${pass} passed, ${fail} failed, FAILED` : `lands: ${pass} checks, everything lands once, passed`); process.exit(fail ? 1 : 0);
