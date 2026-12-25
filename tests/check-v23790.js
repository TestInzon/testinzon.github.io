// check-v23790: a page that was away only writes what is still true, and a room is never left between two stages (games
// stress test, 26 Dec 2026). A host whose line dropped in the 3, 2, 1 used to open the round once more on the way back:
// the results everybody read became a round again, for good. And a Stamp page that closed between its two writes left
// the others on a stage without an end.      node tests/check-v23790.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const live = read("live.js"), conn = read("conn.js"), st = read("stamp.html"), fv = read("fast-victorious.html"), im = read("impostor.html");
const fn = (s, name) => { const i = s.search(new RegExp("\\n(async )?function " + name + "\\(")); if (i < 0) return ""; const line = s.slice(i + 1, s.indexOf("\n", i + 1)); return /\}\s*$/.test(line) ? line : s.slice(i, s.indexOf("\n}", i) + 2); };

(async () => {
  // ── 1. live.js: known, still, when, run as shipped with a pretend clock and a pretend server ──
  let now = 1e6, ticks = [], sets = [], late = [], news = 0;
  const tick = ms => { for (let t = 0; t < ms; t += 500){ now += 500; ticks.forEach(f => f()); late.forEach((l, i) => { if (l && l.at <= now){ late[i] = null; l.f(); } }); } }, turn = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  const part = live.slice(live.indexOf("var AWAY_GAP_MS"), live.indexOf("window.TPLive = {"));
  check("the part of live.js that knows how old the page's news is", part.length > 500);
  const ref = { child: p => ({ toString: () => p, set: () => new Promise((yes, no) => sets.push({ p, yes, no })) }) };
  const c = { TPConn: { again: () => { news++; }, lastInput: () => now }, Date: { now: () => now }, setInterval: f => ticks.push(f), document: { hidden: true }, window: { TPConn: { again: () => { news++; }, lastInput: () => now } }, setTimeout: (f, ms) => { if (ms < 1000){ f(); return 0; } late.push({ f, at: now + ms }); return late.length; }, clearTimeout: n => { if (late[n - 1]) late[n - 1] = null; }, Promise, String, firebase: { database: { ServerValue: { TIMESTAMP: 1 } } },
    mpState: { roomCode: "ABC", playerId: "me", roomRef: ref, room: { status: "starting", round: 2 } } };
  vm.createContext(c); vm.runInContext(part + "\nthis.L = { known, still, when, doubt };", c); const L = c.L, mp = c.mpState;
  tick(5000); check("a page that runs without a gap knows", L.known());
  now += 20000; check("a page that slept 20 seconds doesn't", !L.known()); tick(3000); check("…and waking up alone doesn't change that", !L.known());
  let said = []; L.still().then(v => said.push(v)); L.still().then(v => said.push(v)); await turn();
  check("it asks once, by a mark in its own seat", sets.length === 1 && sets[0].p === "players/me/tk", sets.length);
  check("and says nothing before the server has answered", said.length === 0);
  mp.room = { status: "finished", round: 2 }; sets[0].yes(); await turn();
  check("the room went on meanwhile: no", said.join() === "false,false", said); check("from then on it knows", L.known());
  L.doubt(); check("a line that dropped counts as away", !L.known());
  said = []; let did = 0; L.when(() => did++); L.still().then(v => said.push(v)); await turn(); sets[1].yes(); await turn();
  check("the same room, round and stage: yes, and what waited is done once", said.join() === "true" && did === 1, [said, did]);
  L.when(() => did++); check("with fresh news it is done at once", did === 2);
  L.doubt(); said = []; L.still().then(v => said.push(v)); await turn(); for (let i = 2; i < 12 && sets[i]; i++){ sets[i].no(); await turn(); }
  check("a seat that is gone (removed meanwhile): no", said.join() === "false" && sets.length <= 9, [said, sets.length]);
  // a line that died without a word: asked now and then, a new line when nobody answers, never for a page out of sight
  sets.length = 0; news = 0; now += 60000; mp.room = { status: "playing", round: 2 }; L.still(); await turn(); sets[0].yes(); await turn(); sets.length = 0;
  tick(15000); check("a page out of sight doesn't ask by itself", sets.length === 0); c.document.hidden = false; tick(1000); await turn(); check("in a match it asks by itself", sets.length === 1, sets.length);
  tick(5000); check("six seconds without an answer: not yet a new line", news === 0); tick(2000); check("…then a new one", news === 1); tick(10000); check("the next one waits longer, a slow line is left alone", news === 1); tick(6000); check("…and then once more", news === 2);
  sets[0].yes(); await turn(); check("an answer from before a nap is asked for again", sets.length <= 2); if (sets[1]){ sets[1].yes(); await turn(); } c.document.hidden = true; tick(40000); const n0 = news; check("answered: no more new lines for that one", n0 >= 2);
  sets.length = 0; L.doubt(); L.still(); await turn(); now += 9000; ticks.forEach(f => f()); if (sets[0]) sets[0].yes(); await turn(); check("asleep between question and answer: asked again", sets.length === 2, sets.length); if (sets[1]) sets[1].yes(); await turn();
  mp.room = { status: "lobby" }; sets.length = 0; c.document.hidden = false; tick(12000); check("a lobby asks less often", sets.length === 0, sets.length); c.document.hidden = true;
  check("conn.js takes the new line only when the old one looks alive", /again: function\(\)\{ if \(online && connected\)/.test(conn));
  mp.leaving = true; check("someone who is leaving writes nothing", (await L.still()) === false); mp.leaving = false;
  check("conn.js tells it when the line drops", /if \(!connected && window\.TPLive && TPLive\.doubt\) TPLive\.doubt\(\);/.test(conn));

  // ── 2. every write that moves a room on asks first ──
  // Any function that sets a room's stage: it asks, or it is the second half of one that has asked, or it makes the room.
  // Fast & Victorious asks the server for a claim first, and then looks whether it is still the same round.
  const asked = /TPLive\.(known|still|when)\(|mpClaimFlip\(key\)[^]*?\(mpState\.room\.round \|\| 1\) !== \(room\.round \|\| 1\)/, second = { "stamp.html": ["mpStartWrite", "stAgainWrite", "stBankWrite", "stAdvanceWrite", "stMatchReset", "mpCreateRoom", "mpCreateMatch", "mpGateHold"], "fast-victorious.html": ["sdMatchReset", "mpCreateRoom", "mpCreateMatch", "mpGateHold"] };
  for (const [name, s] of [["stamp.html", st], ["fast-victorious.html", fv]]){
    const names = [...s.matchAll(/\n(?:async )?function (\w+)\(/g)].map(m => m[1]), bad = names.filter(n => { const f = fn(s, n); return (/child\("status"\)\.transaction|status: "(lobby|starting|playing|scoreboard|finished)"/.test(f)) && !asked.test(f) && !second[name].includes(n); });
    check(name + ": whatever moves the room on asks first when the page was away", bad.length === 0, bad);
    ["mpLateAlone", "mpSweepOffline", "mpEndRound", "mpCloseGame", "mpStartMatch", "mpCompleteStart", "mpCancelStart", "mpSetLobbyPassage", "botTick"].forEach(n => check(name + ": " + n + " asks", asked.test(fn(s, n)))); }
  ["stBankRound", "stAdvanceRound", "stPlayAgain", "stAutoReturnLobby", "stMaybeAllDone", "stWriteProgress", "stWriteSetting", "mpSkipFilm"].forEach(n => check("Stamp: " + n + " asks", asked.test(fn(st, n))));
  ["mpSkipFlight", "mpSubmitResult", "mpAutoSubmitAbsent"].forEach(n => check("F&V: " + n + " asks", asked.test(fn(fv, n))));
  check("Impostor: the host's page looks again before it moves anybody on", asked.test(fn(im, "impHostWatch")));

  // ── 3. nothing is written from inside Firebase's own word on the time (sent before the new line is signed in, so refused) ──
  for (const [name, s, f] of [["stamp.html", st, "mpTuneClock"], ["fast-victorious.html", fv, "mpTuneClock"], ["impostor.html", im, "impTuneClock"]]){
    const i = s.indexOf('ref(".info/serverTimeOffset").on('), body = s.slice(i, i + 1400);
    check(name + ": the clock is set a moment after the line is back", i > 0 && new RegExp("setTimeout\\(" + f + ", 0\\)").test(body) && !new RegExp("\\b" + f + "\\(\\)").test(body)); }

  // ── 4. Stamp: a move that stopped halfway is seen and finished ──
  const h = { stRoomSettings: r => r.settings, mpNowEst: () => 100000 }; vm.createContext(h); vm.runInContext(fn(st, "stHalf") + "\nthis.f = stHalf;", h);
  const R = o => Object.assign({ status: "playing", round: 3, matchRound: 1, settings: { roundsTotal: 2 } }, o);
  [["results without an end", { status: "scoreboard" }, "bank"], ["the last results without an end", { status: "finished", matchRound: 2 }, "bank"], ["a next round without a start", { status: "starting", beatEndsAt: 5 }, "next"],
   ["the match again without a start", { status: "starting", matchRound: 2 }, "again"], ["a count that ran out with its lock taken", { status: "starting", startAt: 90000, startLock: 3 }, "start"], ["a lobby with a round left in it", { status: "lobby", stampRound: {} }, "lobby"],
   ["results as they should be", { status: "scoreboard", beatEndsAt: 5 }, ""], ["a count under way", { status: "starting", startAt: 99000, startLock: 3 }, ""], ["a count nobody has locked", { status: "starting", startAt: 90000 }, ""], ["a plain lobby", { status: "lobby" }, ""], ["a round", {}, ""]
  ].forEach(([n, o, want]) => check("halfway: " + n, h.f(R(o)) === want, h.f(R(o))));
  const w = fn(st, "stHalfWatch"); check("each second half is the very one the first half uses", ["stBankWrite", "stAdvanceWrite", "stAgainWrite", "mpStartWrite"].every(n => w.includes(n + "(") && (st.match(new RegExp("await " + n + "\\(", "g")) || []).length === 1));
  check("it waits, lets the host go first, and asks", /ST_HALF_MS \+ stStepInDelay\(room\)/.test(w) && asked.test(w) && /setInterval\(stHalfWatch, 1000\)/.test(st));
  // ── 5. Impostor: a vote thrown away by a dropping line is cast again, but only into the same vote ──
  { let rejects = 2, casts = [], waits = []; const v = { impDayKey: r => r.round + "." + r.imp.day, setTimeout: f => waits.push(f), impState: { room: { round: 1, imp: { phase: "vote", day: 1 }, players: { b: {} } }, roomRef: { child: p => ({ transaction: f => { casts.push([p, f(null), f("x")]); return rejects-- > 0 ? Promise.reject(new Error("disconnect")) : Promise.resolve({ committed: true }); } }) } } };
    vm.createContext(v); vm.runInContext(fn(im, "impVoteWrite") + "\nthis.f = impVoteWrite;", v); v.f("b", "z", 0); await turn(); waits.splice(0).forEach(f => f()); await turn(); waits.splice(0).forEach(f => f()); await turn();
    check("Impostor: a vote thrown away twice is cast a third time", casts.length === 3 && casts.every(c => c[0] === "imp/votes/b" && c[1] === "z" && c[2] === undefined) && !waits.length, casts);
    rejects = 1; casts = []; v.f("b", "z", 0); await turn(); v.impState.room = { round: 1, imp: { phase: "vote", day: 2 }, players: { b: {} } }; waits.splice(0).forEach(f => f()); await turn(); check("…but never into the next vote", casts.length === 1, casts);
    check("both people and bots vote that way", (im.match(/impVoteWrite\((impState\.playerId, targetPid|botId, target), 0\)/g) || []).length === 2 && !/child\("imp\/votes\/" \+ (impState\.playerId|botId)\)\.transaction/.test(im)); }
  // ── 6. the game's own chat lines are drawn once more when the room arrives, so a bot keeps its robot after a refresh ──
  for (const [name, s] of [["stamp.html", st], ["fast-victorious.html", fv]]) check(name + ": the chat's lines again with the room's first word", /const first = !mpState\.room;\n  mpRenderRoom\([^\n]*\n  if \(first\) chatSayAgain\(\);/.test(fn(s, "mpOnRoomValue")) && (s.match(/chatSayAgain\(\);/g) || []).length === 2);
  check("impostor.html: the chat's lines again with the room's first word, once the chat is there", /const first = !impState\.room;\n  impState\.room = room;/.test(fn(im, "impOnRoomValue")) && /impRenderRoom\(\);\n[^\n]*\n  if \(first && impStage\.chatPrimed\) impChatRender\(room\.chat \|\| \{\}\);/.test(fn(im, "impOnRoomValue")));
  console.log((fail ? "FAILED " : "OK ") + "check-v23790: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
