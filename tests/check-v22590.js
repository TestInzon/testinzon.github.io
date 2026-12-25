// check-v22590: the results stay until everyone is ready (the owner, 25 Dec 2026: "the post round screen changed too
// quickly", "allow us to still gander at the screen", and yes to Ready; 26 Dec: no time limit).
// Fails when a room could move on before everybody is ready or somebody who may presses on, when nobody could press on, when it waits for a bot or for someone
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
{ const pl = { a: P({ rd: 3 }), b: P({}), bot: P({ isBot: true }), gone: P({ online: false, offlineSince: 80000 }), old: P({ rd: 2 }) };
  let s = R.state(room(pl), 90000); check("bots and people whose line dropped aren't waited for", s.need.join() === "a,b,old"); check("a refresh or a short drop is waited for: ten seconds", R.state(room(pl), 89999).need.join() === "a,b,gone,old"); check("a Ready from an earlier round doesn't count", s.ready.join() === "a" && !s.all);
  s = R.state(room(pl), 90000, id => id === "b" ? 5000 : id === "old" ? 4999 : 0); check("someone away for five seconds isn't, a glance elsewhere is", s.need.join() === "a,old");
  check("everybody ready", R.state(room({ a: P({ rd: 3 }), b: P({ rd: 3 }), bot: P({ isBot: true }) })).all); check("an empty room is never ready", !R.state(room({ bot: P({ isBot: true }) })).all && !R.state(null).all); }

// 2. No limit (v2.272.0, the owner, 26 Dec 2026: "remove the 45 second timer, leave it to host / cohost to press on"); after the last round the podium first.
const DAY = 86400000;
{ const two = room({ a: {}, b: {} }), one = room({ a: {} }), r = R.stamp(two, false, 1000), f = R.stamp(two, true, 1000), o = R.stamp(one, true, 1000);
  check("a page from before v2.272.0 in the same room won't cut the results short: the time it reads is a day ahead", r.beatEndsAt === 1000 + DAY && r.recapEndsAt === null); check("the podium first", f.recapEndsAt === 14200 && f.beatEndsAt === 14200 + DAY); check("a room of one has no podium", o.recapEndsAt === null && o.beatEndsAt === 1000 + DAY);
  const s = R.span(Object.assign({}, two, r), false), g = R.span(Object.assign({}, two, f), true); check("the board moves at the pace it had, from the round's end", s.startAt === 1000 && s.windowMs === 8000); check("the podium's timing is what it was", g.startAt === 1000 && g.windowMs === 13200);
  const old = R.span(Object.assign({}, two, { beatEndsAt: 46000, beatWindowMs: 45000 }), false); check("a round ended by an older page still plays right", old.startAt === 1000 && old.windowMs === 8000); }

// 3. When it is due: a moment after the last Ready, and never by itself.
{ const T = load(), r = (a, b) => room({ a: P({ rd: a }), b: P({ rd: b }) }, { beatEndsAt: 50000 });
  check("nobody ready, or not everybody: never, however long it takes", T.due(r(), 1000) === Infinity && T.due(r(3), 2000) === Infinity && T.due(r(3), 9e12) === Infinity); check("all ready: a moment later, and the moment stands", T.due(r(3, 3), 5000) === 5700 && T.due(r(3, 3), 5400) === 5700);
  check("taken back: it stays", T.due(r(3), 5500) === Infinity && T.due(r(3, 3), 8000) === 8700); check("a time set by an older page cuts nothing short", T.due(r(3), 89000) === Infinity && T.due(r(3, 3), 90000) === 90700);
  check("the next round starts afresh", T.due(Object.assign(r(3, 3), { round: 4, beatEndsAt: 90000 }), 60000) === Infinity); check("results not in yet: nothing is due", T.due(room({ a: P({ rd: 3 }) }), 1) === Infinity); }
check("a page nobody is looking at moves nobody on", /return document\.hidden \? Infinity : at;/.test(js));
check("no clock, no countdown and no limit left in either game", !/45000|45 seconds at most|LAST_MS|READ_MS|rdClock|beatLine"|lobbyIn"/.test(js) && ![fv, st].some(s => /rdClock|45\s+seconds|TPReady\.READ/.test(s.replace(/\n\s*\/\/ /g, " "))) && !/"sd\.(beatLine|lobbyIn)"/.test(app) && !/by itself|저절로/.test((app.match(/"sd\.roundsNote":[^\n]*/) || [""])[0]));

// 3b. Nobody waits for a host who isn't there: ten seconds gone, or a minute without a sign, and whoever is Ready gets the button.
{ const o = (aw, sg, since) => ({ away: id => (aw || {})[id] || 0, sign: id => (sg || {})[id] || 0, since: since || 0 }), at = (pl, opt, now, T) => (T || load()).atHand(Object.assign(room(pl), { hostId: "h" }), Object.assign(opt, { server: now }), now), S = 1000;
  const h = P({}), g = P({}), c = P({ isCoHost: true });
  check("a host reading is there, for a minute", at({ h, g }, o(), 59 * S) && !at({ h, g }, o(), 60 * S)); check("a tap or a pointer is a sign", at({ h, g }, o({}, { h: 50 * S }), 100 * S));
  check("off the page: ten seconds", at({ h, g }, o({ h: 9 * S }), 20 * S) && !at({ h, g }, o({ h: 10 * S }), 20 * S)); check("a co-host who is there is enough", at({ h, g, c }, o({ h: 99 * S }), 20 * S) && !at({ h, g, c }, o({ h: 99 * S, c: 99 * S }), 20 * S));
  { const T = load(), off = { h: P({ online: false }), g }; check("line dropped: ten seconds from when it is seen, and back again", at(off, o(), 5 * S, T) && at(off, o(), 14 * S, T) && !at(off, o(), 15 * S, T) && at({ h, g }, o({}, { h: 15 * S }), 16 * S, T)); }
  { const T = load(); at({ h, g }, o(), 1 * S, T); check("their Ready, or taking it back, is a sign", at({ h: P({ rd: 3 }), g }, o(), 90 * S, T) && !at({ h: P({ rd: 3 }), g }, o(), 151 * S, T)); }
  check("a host who has left the room isn't there, and a bot never is", !at({ g, b: P({ isBot: true, isCoHost: true }) }, o(), 1)); }
check("only somebody who is Ready gets it, never while the host is there", /return !!page && !!room && lost\(room\) && \(\(room\.players \|\| \{\}\)\[page\.me\(\)\] \|\| \{\}\)\.rd === \(room\.round \|\| 1\)/.test(js) && /!page\.manage\(\) && shown\.open && !atHand\(/.test(js));
check("both games take that press", /if \(!mpMayPress\(room\) && !mpCanAdvance\(/.test(fn(fv, "mpNextRound")) && /if \(!mpMayPress\(room\) && !mpCanAdvance\(/.test(fn(fv, "mpAutoReturnLobby")) && /mpCanManage\(\) \|\| TPReady\.stand\(room\)/.test(fn(fv, "mpMayPress")) && /mpCanManage\(\) \|\| TPReady\.stand\(mpState\.room\)\)\) stAdvanceRound/.test(st) && /stAutoReturnLobby\(mpState\.room, TPReady\.stand\(mpState\.room\)\)/.test(st));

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
for (const k of new Set([...js.matchAll(/"(rd\.\w+|imp\.ready\w+)"/g)].map(m => m[1]).concat("rd.toLobby"))){ const w = word(k); check(k + " is there in both languages, with the same numbers", w && /[가-힣]/.test(w[1]) && [...w[0].matchAll(/\{\w+\}/g)].sort().join() === [...w[1].matchAll(/\{\w+\}/g)].sort().join()); }
console.log(`check-v22590: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
