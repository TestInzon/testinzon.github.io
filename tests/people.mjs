// tests/people.mjs — four people and bots in one room, whole rounds of Impostor with their nights (vVERSION). Each page is a
// person with an own account and an own memory; they share the pretend room (pretend-room.mjs), with a clock that runs
// six times as fast. Everybody taps, writes and votes by themselves. It fails when a round doesn't reach its end; when the
// room's data tells a role or a night's choice (words, sizes or times of what each page writes); when a role isn't on the one
// card it belongs to; when the Watchman doesn't learn in the morning what they watched, or anybody else does; when somebody
// loses their choice by opening the page anew in the night; when the round breaks as somebody, or the host, leaves in a night.
//   node tests/people.mjs [bots] [rounds] [lang]     Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), X = 6, [BOTS = 3, ROUNDS = 3, LANG = "en"] = process.argv.slice(2);
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("people: NOT RUN, no browser here. After a change to Impostor's nights, play one with four people, and look at what the room holds."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = [], seen = new Set(); let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else if (!seen.has(n)){ seen.add(n); bad.push(n + (x ? ": " + (typeof x === "string" ? x : JSON.stringify(x)).slice(0, 500) : "")); } }, tell = (...a) => { if (process.env.SHOW) console.log(...a); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const NAMES = ["Hope", "Mia", "Noah", "Ruth"], ctx = await b.createBrowserContext(), T0 = Date.now();
// what the pages ask the database without a line of their own is answered by the pretend room too
const LOOK = () => { if (window.TPSeat) TPSeat.look = (at, m, v) => { const ref = firebase.database().ref(at); return m === "DELETE" ? ref.remove().then(() => null) : m === "PATCH" ? ref.update(v).then(() => v) : ref.once("value").then(s => s.val()); }; };
async function person(i, code){
  const p = await ctx.newPage(); p.who = NAMES[i]; p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 200))); await p.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument((i, name, X, T0, lang) => {
    window.__tpUid = "pretend000000000000person" + i; window.__tpShared = true;
    const D = Date.now.bind(Date), P = performance.now.bind(performance), p0 = P(), st = window.setTimeout, si = window.setInterval; Date.now = () => T0 + (D() - T0) * X; performance.now = () => (P() - p0) * X; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / X, ...a); window.setInterval = (f, ms, ...a) => si(f, Math.max(4, (ms || 0) / X), ...a);
    for (const f of ["getItem", "setItem", "removeItem"]){ const was = Storage.prototype[f]; Storage.prototype[f] = function(k, v){ return was.call(this, "p" + i + "|" + k, v); }; }   // each person has a memory of their own
    if (!localStorage.getItem("rrgGuestProfile")){ localStorage.setItem("tp_lang", lang); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, shells: 40, log: [] })); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name, avatarId: ["turtle", "koala", "dolphin", "wombat"][i] })); }
  }, i, NAMES[i], X, T0, LANG);
  await p.evaluateOnNewDocument(pretendFirebase); await p.goto(base + "/impostor.html" + (code ? "?code=" + code : ""), { waitUntil: "load" }); await p.waitForFunction(() => typeof impState !== "undefined" && typeof RRG !== "undefined" && RRG.ready, { timeout: 30000 });
  await p.evaluate(LOOK); if (!code) await p.evaluate(() => { const e = [...document.querySelectorAll("button")].find(b => /Create a match|경기 만들기/.test(b.textContent)); e && e.click(); });
  await p.waitForFunction(() => impState.room && impState.room.players && impState.room.players[impState.playerId], { timeout: 40000 }).catch(() => check(NAMES[i] + " gets into the room", false, p.errs)); p.id = await p.evaluate(() => impState.playerId); await busy(p); return p;
}
// plays by itself: taps at its own time, writes, votes. What it writes into the room at night is noted down with the time.
const busy = p => p.evaluate(() => { if (window.__busy) return; window.__sent = []; const tap = e => e && e.click(); let due = {};
  const child = impState.roomRef.child.bind(impState.roomRef); impState.roomRef.child = k => { const c = child(k); if (!/^imp\/night\//.test(k)) return c; const set = c.set.bind(c); c.set = v => { const i = impState.room.imp; window.__sent.push([impDayKey(impState.room), Math.round((impNowMs() - i.nightFrom) / 500) / 2, JSON.stringify(v).length, Object.keys(v).join()]); return set(v); }; return c; };
  window.__busy = setInterval(() => { const r = impState.room; if (!r || r.status !== "playing" || !r.imp || !r.players[impState.playerId]) return; const i = r.imp, me = impState.playerId, key = impDayKey(r) + i.phase, others = impAliveIds(r).filter(x => x !== me), any = a => a[Math.floor(Math.random() * a.length)];
    const c = document.querySelector(".cine-deal.ready"); if (c && !c.__t){ c.__t = 1; c.click(); } const g = document.querySelector(".cine-go"); if (g && g.checkVisibility()) g.click();
    if (impIsOut(r, me)) return; due[key] = due[key] || impNowMs() + 1500 + Math.random() * 9000; if (impNowMs() < due[key]) return;
    if (i.phase === "night" && !i.quiet && impNowMs() > i.nightFrom && !(impState.nightPick && impState.nightPick.key === impDayKey(r)) && !impNotes(r).day[i.day]) tap(document.querySelector('[data-imp-night="' + (window.__aim || any(others)) + '"]'));
    if (i.phase === "clues" && impCanWrite(r) && !impState.clueSending){ document.getElementById("impClueInput").value = ["bright", "river", "morning", "deep", "far"][(i.day || 1) - 1] + " " + impPlayerName(r, me).toLowerCase(); impSubmitClue(); }
    if (i.phase === "debate" && !(i.ready || {})[me]) impToggleReady(); if (i.phase === "vote" && !(i.votes || {})[me]) impSubmitVote(any(others)); if (i.phase === "steal" && (i.result || {}).accusedId === me && !(i.stealPicks || []).length) impStealPick(any(i.grid)); }, 700); });
// the database would say it: the line is cut
const gone = async (p, live) => { const id = p.id; await p.close(); await live.find(q => !q.isClosed()).evaluate(id => impState.roomRef.child("players/" + id).update({ online: false, offlineSince: Date.now() }), id); };
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false);
const ps = [await person(0)], code = await ps[0].evaluate(() => impState.code); for (let i = 1; i < 4; i++) ps.push(await person(i, code));
await ps[0].evaluate(async n => { for (let i = 0; i < n; i++){ impAddBot(["easy", "medium", "hard"][i % 3]); await new Promise(r => setTimeout(r, 900)); } }, +BOTS); await sleep(700);
const size = 4 + +BOTS, seated = await ps[1].evaluate(() => Object.keys(impState.room.players).length); check("everybody is in one room", seated === size, [seated, size]); tell(code, size, "seats");
for (let g = 1; g <= +ROUNDS; g++){
  const t = Date.now(), live = ps.filter(p => !p.isClosed()); let host = null; for (const p of live) if (await p.evaluate(() => impIsHost())) host = p; if (!host){ check("somebody is host", false); break; }
  for (const p of live) await p.evaluate(() => { window.__sent = []; });
  await host.evaluate(() => { impState.room.status === "lobby" ? impDealRound() : impPlayAgain(); }); if (!await until(host, r => impState.room.round === r && impState.room.status === "playing" && impState.room.imp && impState.room.imp.phase !== "results", 20000, g)){ check("round " + g + " begins", false, host.errs); break; }
  await sleep(900); const deal = await host.evaluate(() => impState.deal), n = deal.guardianId, w = deal.watchmanId, now = await host.evaluate(() => Object.keys(impState.room.players).length);
  check("Guardian and Watchman by the size, civilians, and two different ones", !!n === now >= 4 && !!w === now >= 7 && !deal.impostorIds.includes(n) && !deal.impostorIds.includes(w) && (n !== w || !n), deal);
  for (const p of live){ await until(p, () => (impState.myReveal || {}).round === impState.room.round, 8000); const v = await p.evaluate(() => ({ part: impMyPart(impState.room), text: impCardText(impState.room, impState.myReveal), word: impState.myReveal.word })), want = deal.impostorIds.includes(p.id) ? "impostor" : p.id === n ? "guardian" : p.id === w ? "watchman" : "civilian"; p.part = want;
    check("each card says its own part and no other", v.part === want && (want === "impostor") === !v.word && /Guardian|수호자/.test(v.text.rest) === (want === "guardian") && /Watchman|파수꾼/.test(v.text.rest) === (want === "watchman"), [want, v]); }
  tell("round", g, now, "seats:", live.map(p => p.who + " " + p.part).join(", ")); let last = "", way = [], watched = {}, anew = false, left = false, stop = Date.now() + 240000;
  for (;;){
    const s = await live.find(p => !p.isClosed()).evaluate(() => { const r = impState.room, i = Object.assign({}, r && r.imp); return { over: !r ? "no room" : r.status !== "playing" ? r.status : "", phase: i.phase, day: i.day, quiet: i.quiet, taken: i.taken, saved: i.saved, out: i.out || {}, open: i.phase !== "night" || impNowMs() > i.nightFrom, whole: JSON.stringify(Object.assign({}, r, { chat: 0, imp: Object.assign({}, i, { out: 0, last: 0, past: 0, result: 0, grid: 0, names: 0 }) })) }; });
    if (s.over){ way.push(s.over); break; }   // the word lived on the host's page: without it the round counts for nobody, and the room waits in the lobby
    if (s.phase === "results") { way.push("results"); break; } if (Date.now() > stop){ check("round " + g + " reaches its end", false, way.join(" ")); break; }
    check("the room's data says no part, no word and no choice", !/"(role|job|word|impostorIds?|guardianId|watchmanId|partners|to|who|bad|picks)"/.test(s.whole), (s.whole.match(/.{60}"(role|job|word|impostorIds?|guardianId|watchmanId|partners|to|who|bad|picks)".{80}/) || [])[0]);
    const k = s.phase + s.day; if (k !== last){ last = k; way.push(k + (s.phase === "clues" && s.taken ? "(taken)" : s.phase === "clues" && s.saved ? "(saved)" : ""));
      if (s.phase === "clues"){ check("the first night takes nobody", s.day > 1 || !s.taken && !s.saved);
        const wp = live.find(p => !p.isClosed() && p.id === w); await sleep(500); for (const p of live) if (!p.isClosed()){ const v = await p.evaluate(d => ({ news: impNotes(impState.room).news[d], mine: impNotes(impState.room).day[d], got: !!((impState.room.imp || {}).morning || {})[impState.playerId] }), s.day);
          if (p !== wp) check("nobody but the Watchman is told anything in the morning", !v.news, [p.who, v]); else if (v.mine && v.mine !== p.id && size >= 7 && (!s.out[p.id] || s.out[p.id].day === s.day && s.out[p.id].night)) check("the Watchman is told the truth", v.news && v.news.who === v.mine && v.news.bad === deal.impostorIds.includes(v.mine), [v, deal.impostorIds]); } } }
    if (s.phase === "night" && !s.quiet && s.open && !anew && g === 1){ const p = live[1]; if (await until(p, () => !!impNotes(impState.room).day[impState.room.imp.day], 4000)){ const before = await p.evaluate(() => impNotes(impState.room).day[impState.room.imp.day]); await p.reload({ waitUntil: "load" }); await p.evaluate(LOOK).catch(() => {}); anew = true; const back = await until(p, () => impState.room && impState.room.imp && (impState.room.imp.phase !== "night" || document.querySelector("#impNightList .picked")), 15000); await busy(p).catch(() => {}); const after = await p.evaluate(d => [impState.room.imp.phase, (document.querySelector("#impNightList .picked") || { getAttribute(){} }).getAttribute("data-imp-night"), impNotes(impState.room).day[d]], s.day).catch(() => []); check("a page opened anew in the night still shows the choice", back && after[2] === before, [before, after]); tell("  opened anew:", p.who, after.join()); } }
    if (s.phase === "night" && !s.quiet && s.open && !left && g === 2){ left = true; const p = live[3]; await p.evaluate(() => { const e = document.querySelector("[data-leave], #impLeaveBtn"); window.confirm = () => true; if (typeof impLeave === "function") impLeave(); }).catch(() => {}); await gone(p, live); tell("  gone in the night:", p.who, p.part); }
    if (s.phase === "night" && !s.quiet && s.open && !left && g === 3){ left = true; await gone(host, live); tell("  the host is gone:", host.who, host.part); }
    await sleep(120);
  }
  // what each page wrote at night: the same beats, the same size, whatever their part and whenever they chose
  const sent = []; for (const p of live) if (!p.isClosed()) sent.push([p.who, p.part, await p.evaluate(() => window.__sent)]); const by = {}; sent.forEach(([who, part, l]) => l.forEach(([k, at, long, keys]) => { ((by[k] = by[k] || {})[who + " " + part] = by[k][who + " " + part] || []).push([at, long, keys].join("/")); }));
  if (g > 1 || !anew) for (const k in by){ const l = Object.values(by[k]); check("at night every page writes the same, at the same moments", l.every(x => x.length === l[0].length && x.every((y, i) => y.split("/").slice(1).join() === l[0][i].split("/").slice(1).join() && Math.abs(parseFloat(y) - parseFloat(l[0][i])) <= 2)), by[k]); }   // two seconds of this clock are a third of a real one
  if (g === 3 && left){ await sleep(1500); const at = await live.find(p => !p.isClosed()).evaluate(() => [impState.room.status, impState.room.hostId, Object.keys(impState.room.players).length]); check("the host leaves in the night: the others are in the lobby with a new host", at[0] === "lobby" && at[1] !== host.id && live.some(p => p.id === at[1]), at); tell("  " + way.join(" "), "|", at.join()); continue; }
  const r = await live.find(p => !p.isClosed()).evaluate(() => { const r = impState.room.imp.result; return { reason: r.reason, voided: r.voided, g: r.guardianId, w: r.watchmanId, text: document.getElementById("impResultBody").innerText.replace(/\s+/g, " ") }; });
  tell("  " + way.join(" "), "|", r.reason || r.voided, Math.round((Date.now() - t) / 1000) + " s", JSON.stringify(by).slice(0, 300)); if (!r.voided) check("the results say who had which part", r.g === n && (r.w || null) === (w || null) && (!n || /Guardian|수호자/.test(r.text)), r);
  await sleep(1500);
}
for (const p of ps) if (!p.isClosed()) check(p.who + ": no error", !p.errs.length, p.errs.join(" | "));
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  people: " + x)); console.log("people: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
