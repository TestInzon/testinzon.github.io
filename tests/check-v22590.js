// check-v22590: the results stay until everyone is ready (the owner, 25 Dec 2026: "the post round screen changed too
// quickly", "allow us to still gander at the screen", and yes to Ready with a limit of 45 seconds).
// Fails when a room could move on before everybody is ready or the limit has passed, when it waits for a bot or for someone
// who has gone, when an old Ready counts, when the podium can be cut short, when the board's movements stretch to fill the
// time, or when the two games stop sharing one Ready.
//   node tests/check-v22590.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), fv = read("fast-victorious.html"), st = read("stamp.html"), app = read("app-common.js"), js = read("ready.js"), css = read("ready.css");
const fn = (s, n) => { const i = s.search(new RegExp("\\n(async )?function " + n + "\\(")); return i < 0 ? "" : s.slice(i, s.indexOf("\n}", i) + 2); };
const RRG = { recapMs: 13200, beatMs: n => Math.min(10, 4 * Math.max(1, n)) * 1000 }, load = () => { const c = vm.createContext({ RRG, Date, Math, Infinity, console }); vm.runInContext(js.replace('typeof window !== "undefined" ? window : this', "globalThis"), c); return c.TPReady; };
const R = load(), P = o => o, room = (players, more) => Object.assign({ round: 3, status: "finished", players }, more);

// 1. Who is waited for.
{ const pl = { a: P({ rd: 3 }), b: P({}), bot: P({ isBot: true }), gone: P({ online: false }), old: P({ rd: 2 }) };
  let s = R.state(room(pl)); check("bots and people whose line dropped aren't waited for", s.need.join() === "a,b,old"); check("a Ready from an earlier round doesn't count", s.ready.join() === "a" && !s.all);
  s = R.state(room(pl), id => id === "b" ? 5000 : id === "old" ? 4999 : 0); check("someone away for five seconds isn't, a glance elsewhere is", s.need.join() === "a,old");
  check("everybody ready", R.state(room({ a: P({ rd: 3 }), b: P({ rd: 3 }), bot: P({ isBot: true }) })).all); check("an empty room is never ready", !R.state(room({ bot: P({ isBot: true }) })).all && !R.state(null).all); }

// 2. How long: 45 seconds after a round; after the last one the podium first.
{ const two = room({ a: {}, b: {} }), one = room({ a: {} }), r = R.stamp(two, false, 1000), f = R.stamp(two, true, 1000), o = R.stamp(one, true, 1000);
  check("45 seconds after a round, no podium", r.beatEndsAt === 46000 && r.recapEndsAt === null); check("the podium first, then 45 seconds", f.recapEndsAt === 14200 && f.beatEndsAt === 59200); check("a room of one has no podium", o.recapEndsAt === null && o.beatEndsAt === 46000);
  const s = R.span(Object.assign({}, two, r), false), g = R.span(Object.assign({}, two, f), true); check("the board moves at the pace it had, from the round's end", s.startAt === 1000 && s.windowMs === 8000); check("the podium's timing is what it was", g.startAt === 1000 && g.windowMs === 13200);
  const old = R.span(Object.assign({}, two, { beatEndsAt: 9000, beatWindowMs: 8000 }), false); check("a round ended by an older page still plays right", old.startAt === 1000 && old.windowMs === 8000); }

// 3. When it is due: the limit, or a moment after the last Ready; taken back, it is the limit again.
{ const T = load(), r = (a, b) => room({ a: P({ rd: a }), b: P({ rd: b }) }, { beatEndsAt: 50000 });
  check("nobody ready: the limit", T.due(r(), 1000) === 50000 && T.due(r(3), 2000) === 50000); check("all ready: a moment later, and the moment stands", T.due(r(3, 3), 5000) === 5700 && T.due(r(3, 3), 5400) === 5700);
  check("taken back: the limit again", T.due(r(3), 5500) === 50000 && T.due(r(3, 3), 8000) === 8700); check("never past the limit", T.due(r(3, 3), 49900) <= 50000);
  check("the next round starts afresh", T.due(Object.assign(r(3, 3), { round: 4, beatEndsAt: 90000 }), 60000) === 90000); check("no deadline yet: nothing is due", T.due(room({ a: P({ rd: 3 }) }), 1) === Infinity); }

// 4. Both games use it, and nothing else decides.
for (const [page, s, end, watch, next] of [["F&V", fv, null, fn(fv, "sdBeatArm"), "mpNextRound"], ["Stamp", st, fn(st, "stBankRound"), fn(st, "stBeatTick"), "stAdvanceRound"]]){
  check(page + ": loads ready.js and ready.css", /<script src="ready\.js\?v=/.test(s) && /href="ready\.css\?v=/.test(s));
  check(page + ": the round's end is stamped by it", (s.match(/TPReady\.stamp\(room, /g) || []).length === 1 && !/beatEndsAt = (?!null)|RRG\.beatMs\((players|Object)\S*\.length\);/.test(s.replace(/hold = Math\.max[^\n]*/, "")));
  check(page + ": the watcher asks it when to go", /TPReady\.tick\(r(oom)?\)/.test(watch) && watch.includes(next));
  check(page + ": the recap takes its pace from it", /Object\.assign\(plan, TPReady\.span\(room, mode === "game"\)\)/.test(s));
  check(page + ": Ready waits for the podium unless it was skipped", /now < room\.recapEndsAt && !sdReducedMotion\(\) && !\((sd|st)Recap\.plan && \1Recap\.plan\.snapped\)/.test(s));
  check(page + ": the bar goes with the results", /if \(d\.stage !== "results"\) TPReady\.hide\(\)/.test(fn(s, "sdSyncStageChrome")));
  const bar = s.slice(s.indexOf('<div id="rdBar"'), s.indexOf('<div class="panel hidden" id="leaderboardPanel">')); check(page + ": Ready first, then Next round, Play again and the lobby", [...bar.matchAll(/<button id="(\w+)"/g)].map(m => m[1].replace(/^(mp|st)/, "")).join() === "rdBtn,NextRoundBtn,PlayAgainBtn,ToLobbyBtn"); }
const bars = [fv, st].map(s => s.slice(s.indexOf('<div id="rdBar"'), s.indexOf('<div class="panel hidden" id="leaderboardPanel">')).replace(/"(mp|st)(\w+Btn)"/g, '"$2"').replace(/(sd|st)\.nextRound/, "nextRound")); check("the bar is the same in both games", bars[0] === bars[1] && bars[0].length > 400);
check("moving on early asks when the room is due", (fv.match(/mpCanAdvance\(room, mpNow\(\) - TPReady\.due\(room, mpNow\(\)\)\)/g) || []).length === 2);
check("the mark goes in the player's own seat, where the rules let them write", /ref\.child\("players\/" \+ me \+ "\/rd"\)/.test(js) && !/\.update\(|roomRef/.test(js));

// 5. The bar: no press falls through, everything at the bottom of the screen makes room, and the words.
check("a tap in the first second is not a Ready, nor a host's button", /early\(\)/.test(js.slice(js.indexOf("function press"), js.indexOf("function setup"))) && /"rdHost"\)\.addEventListener\("click", function\(e\)\{ if \(early\(\)\)/.test(js) && R.GUARD_MS >= 800);
check("Leave, the chat, messages and invites stand clear of the bar", [".leave-wrap", ".sd-chat-pill", ".rrg-toast", ".invite-banner"].every(c => new RegExp("body\\.rdbar-on \\" + c + "\\{[^}]*--rd-h").test(css)) && /html\.kb-open body\.game-page \.rd-bar,/.test(read("app.css")));
check("badges flying in can't make the page wider than the phone", /:is\(#recapPanel, #leaderboardPanel\)\{ overflow-x:clip; \}/.test(css));
const word = k => { const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)" \\}')); return m && [m[1], m[2]]; };
for (const k of new Set([...js.matchAll(/"(rd\.\w+|sd\.lobbyIn|sd\.beatLine|imp\.ready\w+)"/g)].map(m => m[1]).concat("rd.toLobby"))){ const w = word(k); check(k + " is there in both languages, with the same numbers", w && /[가-힣]/.test(w[1]) && [...w[0].matchAll(/\{\w+\}/g)].sort().join() === [...w[1].matchAll(/\{\w+\}/g)].sort().join()); }
console.log(`check-v22590: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
