// check-v2-quiet: a lobby where nobody is active closes after 15 minutes, for everyone, and says why (v2.506.0).
// The owner, 26 Dec 2026: "ensure when a lobby hasn't had activity in the past 15 minutes (no one moving their
// mouse in it or anything) please close the lobby and announce the lobby was closed due to inactivity".
// Runs the site's own still-here.js and the part of leave-seat.js it leans on, up to ten pages against one pretend
// room, by a clock of its own, so the whole 15 minutes pass in a moment. Fails if:
//   · a quiet lobby stays open, closes early, or closes without the minute's warning
//   · one person's movement doesn't keep it open for all, or costs more than a small write in two minutes
//   · a count or a round is closed, or the wait doesn't start afresh on the results
//   · waking up brings a lobby back that was over, or a page without a line or a clock judges anything
//   · somebody who comes back later isn't told why, in any game, in English or Korean
// The same in a real browser: tests/quiet.mjs.   node tests/check-v2-quiet.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const still = read("still-here.js"), block = read("leave-seat.js").match(/  var QUIET_MS = [\s\S]*?function over\(room\)\{[^\n]*\}/)[0], clone = v => v === undefined || v === null ? null : JSON.parse(JSON.stringify(v));
const MIN = 60000;

function el(){ const e = { hidden: false, dataset: {}, style: {}, textContent: "", innerHTML: "", _c: {}, _l: {}, _on: new Set(), isConnected: true, focus(){}, addEventListener(t, f){ this._l[t] = f; }, querySelectorAll(){ return []; }, querySelector(q){ return this._c[q] || (this._c[q] = el()); }, appendChild(){} };
  e.classList = { add: x => e._on.add(x), remove: x => e._on.delete(x), contains: x => e._on.has(x), toggle: (x, on) => on ? e._on.add(x) : e._on.delete(x) }; return e; }

function site(n, o){
  const S = { t: 1.7e12, writes: 0, closes: 0, pages: [], room: Object.assign({ hostId: "p0", status: "lobby", round: 1, game: "stamp", settings: { a: 1 }, chat: { x: { text: "hi" } }, players: { bot1: { name: "Bot", isBot: true, joinedAt: 1.7e12 } } }, o) };
  S.page = (id, x) => {
    const P = Object.assign({ id, last: S.t, asleep: false, line: true, known: true, clock: true, told: "", out: false, room: null, made: 0, skew: 0 }, x), ticks = [], lis = {}, els = [];
    const doc = { hidden: false, title: "Game", activeElement: null, addEventListener: (e, f) => { lis[e] = f; }, createElement: () => { const e = el(); els.push(e); return e; }, body: { appendChild(){} } };
    const now = () => S.t + P.skew, win = { document: doc, Math, Promise, Object, JSON, avatarHTML: () => "", RRG: { t: (k, p) => k + (p ? JSON.stringify(p) : "") }, Date: class extends Date { static now(){ return now(); } },
      setTimeout: f => { P.late = f; return 1; }, clearTimeout(){}, setInterval: f => { ticks.push(f); }, TPSfx: { play(){} },
      TPConn: { lastInput: () => P.last + P.skew, serverNow: () => P.clock ? S.t : null, state: () => ({ connected: P.line }), lobby: a => { P.ask = a.ask; }, holdFor(){} }, TPLive: { known: () => P.known, still(){} } };
    win.window = win; const c = vm.createContext(win);
    vm.runInContext("(function(){" + block + "\nwindow.TPSeat = { over: over, stage: stage, quiet: quiet, quietAt: quietAt, QUIET_MS: QUIET_MS }; })();\n" + still, c);
    const at = (full) => ({ transaction: async f => { if (!P.line) throw new Error("line"); const was = full ? clone(S.room) : clone(S.room.quiet || null), v = f(was); if (v === undefined) return { committed: false }; if (full){ S.closes++; S.room = clone(v); } else { S.writes++; S.room.quiet = clone(v); } return { committed: true }; }, child: () => at(false) });
    P.T = win.TPSeat; P.TPStill = win.TPStill; P.doc = doc; P.card = m => els.find(e => e._on.has("on") && e.dataset.mode === m); P.warned = () => !!P.card("quiet"); P.ended = () => P.card("ended");
    P.do = () => { P.last = S.t; }; P.hide = h => { doc.hidden = h; if (!h) P.do(); if (lis.visibilitychange) lis.visibilitychange(); };
    P.sleep = on => { if (on){ P.hide(true); P.asleep = true; } else { P.asleep = false; P.hear(); P.hide(false); } };
    P.hear = () => { if (P.asleep || !P.line || P.out) return; const r = clone(S.room); if (r && r.closing && r.closing.why === "quiet"){ P.out = true; P.room = null; P.TPStill.ended("ABC234"); return; } P.room = r; };
    P.tick = () => { if (!P.asleep) ticks.forEach(f => f()); };
    win.TPStill.watch({ room: () => P.room, inLobby: () => !!P.room, ref: () => at(true), code: () => "ABC234", playerId: () => id, me: () => ({}), leave: async () => {}, setStatus(){}, rejoin(){}, create: () => { P.made++; } });
    S.room.players[id] = { name: id, isHost: id === S.room.hostId, online: true, joinedAt: S.t, page: "x" };
    S.pages.push(P); P.hear(); return P;
  };
  for (let i = 0; i < n; i++) S.page("p" + i);
  const calm = async () => { for (let i = 0; i < 6; i++) await null; };
  S.run = async (ms, each) => { const end = S.t + ms; while (S.t < end){ S.t += Math.min(500, end - S.t); if (each) each(S); S.pages.forEach(p => p.hear()); S.pages.forEach(p => p.tick()); await calm(); } S.pages.forEach(p => p.hear()); };
  return S;
}

(async function(){
  // ── Nobody moves ──
  for (const lobby of [{}, { game: "impostor", status: "playing", round: 2, imp: { phase: "results" } }, { game: undefined, status: "finished", round: 3 }, { status: "scoreboard", round: 2 }]){
    const n = (lobby.game === "impostor" ? "Impostor's results" : lobby.status || "lobby") + ": ", S = site(3, lobby);
    await S.run(14 * MIN - 4000); check(n + "just before 14 minutes nobody is bothered", !S.pages.some(p => p.warned()) && !S.room.closing);
    await S.run(5000); check(n + "at 14 minutes everybody is asked", S.pages.every(p => p.warned()) && S.pages.every(p => /quiet\.title/.test(p.doc.title)));
    check(n + "with a countdown", /quiet\.body\{"n":(59|60)\}/.test(S.pages[1].card("quiet")._c[".still-p"].textContent), S.pages[1].card("quiet")._c[".still-p"].textContent);
    await S.run(58000); check(n + "not a moment early", !S.room.closing); await S.run(4000);
    check(n + "at 15 minutes it is closed, once", S.closes === 1 && S.room.closing.why === "quiet" && S.room.status === "closed" && S.room.hostId === "p0");
    check(n + "everybody is told why, with the way to a new one", S.pages.every(p => p.ended() && /^quiet\.ended\{"code":"ABC234","min":15\}$/.test(p.ended()._c[".still-p"].textContent) && p.ended()._c[".still-yes"].textContent === "quiet.again"));
    check(n + "nothing private stays behind", !S.room.chat && !S.room.settings && Object.values(S.room.players).every(p => Object.keys(p).every(k => ["name", "isHost", "isBot", "online", "offlineSince", "joinedAt"].includes(k))));
    S.pages[0].ended()._c[".still-yes"]._l.click(); check(n + "one press makes a new lobby", S.pages[0].made === 1 && !S.pages[0].ended());
  }
  { const S = site(1); await S.run(15 * MIN + 3000); check("alone with a bot: a bot keeps nothing open", !!S.room.closing); }

  // ── Somebody is there ──
  { const S = site(3); let asked = 0; for (let i = 0; i < 18; i++){ await S.run(10 * MIN, () => { asked += S.pages.some(p => p.warned()); }); S.pages[2].do(); } check("one who moves every ten minutes keeps it open for hours, and nobody is asked", !S.room.closing && !asked && S.pages.every(p => p.room)); }
  { const S = site(10); await S.run(3 * MIN, () => S.pages.forEach(p => p.do())); S.writes = 0; await S.run(60 * MIN, () => S.pages.forEach(p => p.do())); check("ten people busy for an hour: at most a write in two minutes", S.writes <= 31 && S.writes >= 25, S.writes); }
  for (const who of [0, 2]){ const S = site(3); await S.run(14.5 * MIN); check("asked", S.pages.every(p => p.warned())); S.pages[who].do(); await S.run(1500); check("one movement closes the window for all, page " + who, !S.pages.some(p => p.warned()) && S.pages.every(p => p.doc.title === "Game")); await S.run(13.9 * MIN); check("and the wait starts afresh", !S.room.closing && !S.pages.some(p => p.warned())); await S.run(2 * MIN); check("then it closes", !!S.room.closing); }
  { const S = site(3); await S.run(15 * MIN - 400); S.pages[1].do(); await S.run(4000); check("a movement in the last half second counts", !S.room.closing && !S.pages.some(p => p.warned())); }
  { const S = site(3); await S.run(14.8 * MIN); S.page("p9"); await S.run(3000); check("somebody who comes in keeps it open", !S.room.closing && !S.pages.some(p => p.warned())); }
  { const S = site(3); await S.run(14.98 * MIN); S.room.players.p9 = { name: "Nine", joinedAt: S.t }; await S.run(3000); check("also before their page has said anything", !S.room.closing); }
  { const S = site(3); await S.run(14 * MIN + 5000); let no = 0; S.pages[1].ask({ no: () => { no++; }, still: () => true, done(){} }); check("\"the site is full\" doesn't ask on top of it", no === 1 && S.pages[1].warned()); }

  // ── A round ──
  { const S = site(3); await S.run(10 * MIN); S.room.status = "starting"; await S.run(6000); S.room.status = "playing"; let asked = 0; await S.run(45 * MIN, () => { asked += S.pages.some(p => p.warned()); }); check("a round of 45 minutes without a movement: never closed, nobody asked", !S.room.closing && !asked);
    S.writes = 0; await S.run(20 * MIN, () => S.pages.forEach(p => p.do())); check("and a round costs nothing", S.writes === 0, S.writes);
    S.room.status = "finished"; await S.run(13.9 * MIN); check("on the results the wait starts afresh", !S.room.closing && !S.pages.some(p => p.warned())); S.room.status = "lobby"; await S.run(13.9 * MIN); check("and in the lobby again, though the round's number is the same", !S.room.closing && !S.pages.some(p => p.warned())); await S.run(2 * MIN); check("where it closes", !!S.room.closing); }
  { const S = site(3); await S.run(15 * MIN - 200); S.pages.forEach(p => { p.hear = () => {}; }); S.room.status = "starting"; await S.run(6000); check("started in the instant it would close: the server's room decides", !S.room.closing && S.room.status === "starting"); }

  // ── Asleep, away, no line ──
  { const S = site(3); await S.run(2 * MIN); S.pages.forEach(p => p.sleep(true)); await S.run(40 * MIN); check("every page asleep: nobody could close it", !S.room.closing);
    const P = S.pages[0]; check("but for whoever looks it is over", P.T.over(S.room) && P.T.quiet(S.room)); P.sleep(false); check("waking up doesn't bring it back", P.T.over(S.room)); await S.run(3000); check("the first to wake closes it, and is told", !!S.room.closing && !!P.ended()); S.pages[1].sleep(false); await S.run(2000); check("the next one is told too", !!S.pages[1].ended()); }
  { const S = site(3); await S.run(2 * MIN); S.pages[0].sleep(true); await S.run(MIN); S.pages[1].do(); await S.run(12 * MIN); S.pages[0].sleep(false); await S.run(5 * MIN); check("back within the time: a sign of life like any other", !S.room.closing); }
  { const S = site(2); await S.run(5 * MIN); S.pages[1].do(); await S.run(3 * MIN, () => S.pages[1].do()); S.pages[1].sleep(true); await S.run(500); check("a phone being locked says when it was last used", S.t - S.room.quiet.at < 11500, S.t - S.room.quiet.at); }
  { const S = site(3); await S.run(MIN); S.pages[0].asleep = true; await S.run(15 * MIN); check("the host's page asleep: another one closes it", !!S.room.closing && S.pages[1].ended() && S.pages[2].ended()); check("and leaves the status alone, as the rules want", S.room.status === "lobby"); }
  { const S = site(3), P = S.pages[2]; await S.run(MIN); P.line = false; await S.run(13.5 * MIN); check("no line: that page asks nothing", !P.warned() && S.pages[0].warned()); await S.run(2 * MIN); P.line = true; await S.run(1000); check("back on the line it is told", !!P.ended()); }
  { const S = site(1), P = S.pages[0]; await S.run(MIN); P.line = false; await S.run(25 * MIN, () => P.do()); P.line = true; await S.run(4000); check("active without a line for 25 minutes, alone: the lobby is still theirs", !S.room.closing && !P.warned() && S.t - S.room.quiet.at < 5000); }
  { const S = site(2), P = S.pages[1]; S.pages[0].asleep = true; await S.run(MIN); P.known = false; await S.run(20 * MIN); check("a page that isn't sure of its room judges nothing", !P.warned() && !S.room.closing); }
  { const S = site(2); S.pages.forEach((p, i) => { p.skew = i ? 7 * 3600000 : -3 * 3600000; }); await S.run(14 * MIN - 4000); check("clocks hours apart: the server's counts", !S.pages.some(p => p.warned())); await S.run(MIN + 8000); check("to the second", !!S.room.closing); }

  // ── What the rest of the site may say of a room ──
  { const P = site(1).pages[0], now = 1.8e12, r = (at, x) => Object.assign({ status: "lobby", round: 1, players: {}, quiet: { at: now - at * MIN, in: "lobby|1" } }, x);
    check("14 minutes: not over; 15: over", !P.T.quiet(r(14), now) && P.T.quiet(r(15), now)); check("a time from another stage says nothing", !P.T.quiet(r(60, { status: "playing" }), now) && !P.T.quiet(r(60, { status: "finished" }), now) && !P.T.quiet(r(60, { round: 2 }), now));
    check("no time yet, or no clock: not over", !P.T.quiet({ status: "lobby" }, now) && !P.T.quiet(r(60), null) && !P.T.quiet(null, now)); check("a wrong clock of somebody's own keeps nothing open", P.T.quiet(r(20, { players: { a: { joinedAt: now + 3600000 } } }), now) && !P.T.quiet(r(20, { players: { a: { joinedAt: now - MIN } } }), now) && P.T.quiet(r(20, { players: { a: { isBot: true, joinedAt: now - MIN } } }), now)); }

  // ── The games ──
  for (const f of ["stamp.html", "fast-victorious.html", "impostor.html"]){
    const s = read(f), I = f === "impostor.html", w = s.slice(s.indexOf("TPStill.watch({"), s.indexOf("TPSeat.page({"));
    check(f + ": its room, and how to make a new one", /\n  room: function\(\)\{/.test(w) && /create: /.test(w) && (I || /!mpState\.alone \? mpState\.room : null/.test(w)));
    check(f + ": a code or link into it says why", (s.match(/if \(!TPHost\.late\((room|verifyRoom), code\)\)/g) || []).length === (I ? 1 : 2));
    const back = s.slice(s.indexOf("async function " + (I ? "impRestoreSession" : "mpRestoreSessionRun"))); check(f + ": a page that starts again says why, before it sits down", back.indexOf("TPHost.late(room, s.code)") > 0 && back.indexOf("TPHost.late(room, s.code)") < back.indexOf("AttachRoom("));
    if (!I) check(f + ": and says it once", /TPStill\.says\(\) \? ""/.test(s));
  }
  const host = read("host-menu.js"); check("the room's mark stays for whoever comes later: it isn't deleted on the spot", /why === "quiet"\)\{[\s\S]*?return;\n  \}/.test(host) && !/why === "quiet"\)\{(?:(?!return;)[\s\S])*sweep\(/.test(host));
  check("one-lobby.js goes by the same time", /LONG = 15 \* 60000/.test(read("one-lobby.js")) && /QUIET_MS = 15 \* 60000/.test(block) && /TPSeat\.over\(room\)/.test(read("one-lobby.js")));
  const app = read("app-common.js"); ["title", "body", "stay", "endedTitle", "ended", "again"].forEach(k => { const m = app.match(new RegExp('"quiet\\.' + k + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); check("quiet." + k + " in both languages, with the same fields", m && /[가-힣]/.test(m[2]) && String(m[1].match(/\{\w+\}/g) && m[1].match(/\{\w+\}/g).sort()) === String(m[2].match(/\{\w+\}/g) && m[2].match(/\{\w+\}/g).sort())); });
  check("nothing promises the old 30 minutes any more", !/within 30 minutes|30분 안에/.test(app));
  console.log(`check-v2-quiet: ${pass} passed${fail ? ", " + fail + " FAILED" : ""}`); process.exit(fail ? 1 : 0);
})();
