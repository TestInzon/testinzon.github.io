// check-v23980: bots in single player (the owner, 26 Dec 2026: "Maybe bots can be added in the single player mode as well.").
// Runs alone.js: the room in the page's own memory behaves as Firebase does where the games lean on it; the set-up's bots,
// the start, the refresh, the way back. Then reads both pages: nothing of such a match may reach Firebase or other people.
// A whole match in a real browser: tests/alone.mjs.   node tests/check-v23980.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const js = read("alone.js"), st = read("stamp.html"), fv = read("fast-victorious.html"), app = read("app-common.js"), soon = () => new Promise(r => setTimeout(r, 0));

function world(o = {}){
  const els = {}, el = id => els[id] || (els[id] = { id, attr: {}, hidden: false, textContent: "", innerHTML: "", on: {}, classList: { s: new Set(["hidden"]), add(x){ this.s.add(x); }, remove(x){ this.s.delete(x); }, toggle(x, on){ on ? this.s.add(x) : this.s.delete(x); }, contains(x){ return this.s.has(x); } }, focus(){}, lastElementChild: null, addEventListener(k, f){ this.on[k] = f; }, getAttribute(k){ return this.attr[k] === undefined ? null : this.attr[k]; }, setAttribute(k, v){ this.attr[k] = v; } });
  el("soloBtn").attr["data-i18n"] = "sd.playSolo";
  const ses = o.ses || {}, log = []; let n = 0;
  const c = { console, setTimeout, clearTimeout, Promise, JSON, Math, Date, URL, isFinite, NaN, location: { search: o.search || "" }, performance: { getEntriesByType: () => [{ type: o.nav || "navigate" }] },
    sessionStorage: { getItem: k => k in ses ? ses[k] : null, setItem: (k, v) => { ses[k] = String(v); }, removeItem: k => { delete ses[k]; } },
    document: { getElementById: el, addEventListener(){}, documentElement: { classList: { add: x => log.push("+" + x), remove: x => log.push("-" + x) } } }, addEventListener(){},
    RRG: { t: k => k, user: null }, TPSeat: { who: () => o.who || "" }, escapeHTML: s => s, avatarHTML: () => "", nameHTML: p => p.name, rrgSoloRacer: () => ({ name: "Grace", avatarId: "koala", look: null }), rrgSoloWarm(){}, rrgSessionGet: () => o.session || null,
    botPickName: used => ["Ezra", "Lydia", "Silas", "Ruth", "Joel", "Anna", "Boaz", "Titus", "Esther", "Caleb"].find(x => !used.includes(x)), botRandomAvatarId: () => "wombat", TPShellsCore: { botLook: () => ({ ride: "v-kart" }) }, mpMakeId: k => k + "_" + (++n),
    transGateBlock: () => false, makeRoomCode: () => "AB23CD", mpAccountFields: () => ({}), mpCountdownMs: () => 4500, MP_START_LEAD_MS: 1500, mpClearStartTimers(){}, mpStillStarting: () => false, mpCompleteStart(){}, mpApplyPassage: p => log.push("passage " + p.label), sdSetChooseStep: s => log.push("step " + s), sdApplyStage(){},
    mpResetLocal(m){ log.push("reset " + JSON.stringify(m)); c.mpState.active = false; c.mpState.room = null; }, mpAttachRoom(ref, code, host, name, back){ log.push("attach " + code); c.mpState.active = true; c.mpState.roomRef = ref; c.mpState.roomCode = code; ref.on("value", s => { c.mpState.room = s.val(); }); } };
  c.window = c; c.mpState = { active: false, startTimers: [], room: null }; vm.createContext(c); vm.runInContext(js, c);
  c.TPAlone.setup({ game: "stamp", room: () => ({ game: "stamp", totals: {}, passage: { label: "Rev 1:1" } }) }); return { c, els, ses, log, A: c.TPAlone };
}
(async () => {
  // ── the room in memory ──
  { const { A } = world(), said = [], S = A.store({ a: { b: 1, e: {}, z: null }, list: [1, 2, 3], five: { 0: "x", 1: "y" } }), r = S.ref; r.on("value", s => said.push(s.val())); await soon();
    check("what is empty isn't there", JSON.stringify(said[0].a) === '{"b":1}'); check("numbers in a row come back as a list", Array.isArray(said[0].list) && Array.isArray(said[0].five));
    r.child("a/b").set(2); r.update({ "a/c": 3, "p/q/r": 4 }); await soon(); check("written in one go, heard once", said.length === 2 && said[1].a.b === 2 && said[1].a.c === 3 && said[1].p.q.r === 4, said.length);
    r.child("a/b").set(2); await soon(); check("nothing new, nothing said", said.length === 2);
    const t = await r.child("a/b").transaction(v => v === 2 ? 5 : undefined), u = await r.child("a/b").transaction(v => v === 2 ? 6 : undefined); check("a claim is made once", t.committed && t.snapshot.val() === 5 && !u.committed && u.snapshot.val() === 5);
    r.update({ "p/q/r": null }); await soon(); check("a branch without leaves goes", said[said.length - 1].p === undefined && !(await r.child("p").once("value")).exists());
    const at = Date.now(); r.child("t").set({ ".sv": "timestamp" }); const v = (await r.child("t").once("value")).val(); check("the server's time is this device's", v >= at && v <= Date.now());
    said[0].a.b = 99; check("a picture handed out changes nothing in the room", (await r.child("a/b").once("value")).val() === 5);
    const kids = [], q = r.child("chat"); for (let i = 0; i < 4; i++) q.push({ n: i }); q.limitToLast(2).on("child_added", s => kids.push(s.val().n)); await soon(); q.push({ n: 9 }); await soon(); check("the last lines, then each new one", kids.join() === "2,3,9", kids);
    const f = () => said.push("late"); r.on("value", f); r.off("value", f); r.child("x").set(1); await soon(); check("who has left hears nothing", !said.includes("late")); check("a name like a method's is only a name", (await r.child("constructor").once("value")).val() === null); r.child("n").set(NaN); check("no number, nothing", (await r.child("n").once("value")).val() === null); }
  // ── the set-up ──
  { const { c, els, ses, log, A } = world(); check("no bots at first: alone as ever", A.crowd() === null && A.start() === false && els.soloBtn.attr["data-i18n"] === "sd.playSolo" && els.soloSeats.hidden && els.soloCount.textContent === "1 / 10");
    A.add("easy"); A.add("hard"); A.add("nightmare"); check("two bots, by level; a level there isn't adds none", A.bots().map(b => b.p.difficulty).join() === "easy,hard" && els.soloCount.textContent === "3 / 10" && els.soloBtn.attr["data-i18n"] === "sd.lv.start" && !els.soloSeats.hidden);
    for (let i = 0; i < 12; i++) A.add("medium"); const names = A.bots().map(b => b.p.name); check("ten at most, each its own name, and the button goes when full", A.bots().length === 9 && new Set(names).size === 9 && els.soloAddBot.hidden && els.soloNote.textContent === "sd.roomFullNote");
    check("what is got ready ahead is all of them", Object.keys(A.crowd().players).length === 10 && A.crowd().status === "lobby");
    check("started", A.start() === true); await soon(); const room = c.mpState.room; check("the match starts at its count, with everybody in it, in no lobby", c.mpState.alone && room.status === "starting" && Object.keys(room.players).length === 10 && room.matchRound === 1 && room.startAt - Date.now() > 4000);
    const hosts = Object.values(room.players).filter(p => p.isHost); check("I am the host, the bots are bots", hosts.length === 1 && !hosts[0].isBot && Object.values(room.players).filter(p => p.isBot).length === 9); check("while it is on nothing is got ready for another", A.crowd() === null);
    check("a second press starts no second match", A.start() === true && log.filter(x => /^attach/.test(x)).length === 1);
    c.mpState.roomRef.update({ status: "lobby", passageRange: { label: "Rev 1-3" } }); await soon(); A.over(c.mpState.room); A.over(c.mpState.room); await soon(); await soon();
    check("over: back in the set-up, once, with the same bots and the range drawn from", !c.mpState.alone && log.filter(x => /^reset/.test(x)).length === 1 && log.includes("step solo") && log.includes("passage Rev 1-3") && A.bots().length === 9 && !("tpAlone:stamp" in ses));
    check("nothing is said about leaving", log.includes('reset ""')); }
  // ── a refresh ──
  { const kept = (x = {}) => ({ "tpAlone:stamp": JSON.stringify(Object.assign({ code: "AB23CD", me: "me1", name: "Grace", who: "", at: Date.now() - 2000, room: { status: "playing", round: 2, players: { me1: { name: "Grace" } } } }, x)) });
    const back = (o, x) => { const w = world(Object.assign({ nav: "reload", ses: kept(x) }, o)); w.A.resume(); return w.c.mpState.alone === true && w.c.mpState.playerId === "me1"; };
    check("goes on after a refresh, and after back and forward", back({}) && back({ nav: "back_forward" })); check("a new visit starts anew", !back({ nav: "navigate" })); check("not after ten minutes", !back({}, { at: Date.now() - 11 * 60000 })); check("not for somebody else on this device", !back({ who: "u2" }));
    check("a friend's link, or a room of one's own, comes first", !back({ search: "?code=ABCDEF" }) && !back({ session: { code: "ABCDEF" } })); check("not a match that was over", !back({}, { room: { status: "lobby" } }));
    const w = world({ ses: { "tpAlone:stamp": "{broken", "tpAloneBots:stamp": "[]" } }); w.A.resume(); check("a broken note does no harm", !w.c.mpState.alone && !w.A.bots().length); }
  // ── the pages ──
  const fn = (s, n) => { const i = s.search(new RegExp("\\n(async )?function " + n + "\\(")); return i < 0 ? "" : s.slice(i, s.indexOf("\n}", i) + 2); };
  for (const [n, s] of [["Stamp", st], ["F&V", fv]]){
    check(n + ": the set-up has the lobby's own Add bot, before the verses", s.indexOf('id="soloPlayers"') > 0 && s.indexOf('id="soloPlayers"') < s.indexOf('data-i18n="sd.setupH"') && ["easy", "medium", "hard"].every(d => s.includes(`data-solo-bot="${d}"`)) && s.includes('id="soloAddBotBtn" type="button" class="lv3-ic lv3-ic-bot"'));
    check(n + ": loaded before it is used, set up before the account answers", s.indexOf('src="alone.js') > 0 && s.indexOf("TPAlone.setup(") < s.indexOf("\nRRG.init();") && s.lastIndexOf("TPAlone.resume();") > s.lastIndexOf("sdRestoreFailSafe();"));
    check(n + ": with bots a match, without them alone as ever", /if \(!TPAlone\.start\(\)\) sdSoloStart\(\);/.test(s));
    check(n + ": no chat, no session on other pages, no mark for a dropped line, no clock of the server's", /if \(!mpState\.alone\) chatAttach\(ref\)/.test(fn(s, "mpAttachRoom")) && /if \(!mpState\.alone\) rrgSessionSet/.test(fn(s, "mpAttachRoom")) && /if \(!mpState\.alone\) rrgSessionClear/.test(fn(s, "mpResetLocal")) && /\|\| mpState\.alone\) return/.test(fn(s, "mpRegisterDisconnect")) && /!mpState\.alone\)/.test(fn(s, "mpTuneClock")) && /if \(mpState\.alone\) return Date\.now\(\);/.test(fn(s, "mpServerNow")));
    check(n + ": nobody is asked whether they are still there, nobody sees a pointer, no seat is given up", /inLobby: function\(\)\{ return mpState\.active && !mpState\.leaving && !mpState\.alone/.test(s) && /room: function\(\)\{ return mpState\.active && !mpState\.leaving && !mpState\.alone \? mpState\.room : null; \}/.test(s) && /id: function\(\)\{ return mpState\.active && !mpState\.alone \?/.test(s));
    check(n + ": leaving pays a finished round, then goes to the set-up", /LeaveShells\(room\);\n  if \(mpState\.alone\)\{ TPAlone\.leave\(room\); return; \}/.test(fn(s, "mpLeaveRoom"))); check(n + ": a lobby is never shown", /if \(mpState\.alone && room\.status === "lobby"\)\{ TPAlone\.over\(room\); return; \}/.test(fn(s, "mpOnRoomValue")));
    check(n + ": no Close game, which only leads to a lobby", /!mpState\.alone && room/.test(fn(s, "sdRenderCloseGame")));
  }
  check("F&V: saved as a game alone", /recordGame\(grade, mpState\.alone \? "solo" : modePlayed/.test(fv));
  check("the results' buttons say what they do", /set\(btn, "hidden", !open \|\| solo\)/.test(read("ready.js")) && /solo \? "sd\.changeVerses" : "rd\.toLobby"/.test(read("ready.js")));
  check("a write of this page's own needs no answer from Firebase", /function known\(\)\{ if \(typeof mpState !== "undefined" && mpState\.alone\) return true;/.test(read("live.js")) && /s\.leaving \|\| s\.alone\) return null/.test(read("live.js")));
  check("signing out takes the match along", /tab: \[[^\]]*"tpAlone:\*", "tpAloneBots:\*"/.test(read("leave-seat.js")));
  const note = /"al\.note":\s*\{ en: "([^"]+)", ko: "([^"]+)"/.exec(app); check("the way to friends is said, in both languages", !!note && /Multiplayer/.test(note[1]) && /멀티플레이/.test(note[2]));
  // ── once every person is done, the bots' clock runs by ──
  { const c = { mpState: { room: { round: 1, players: { me: {}, b: { isBot: true } }, submissions: {}, graceEndsAt: 0 }, roomCode: "A", roundStartedAt: 0, bots: { b: { round: 1, durationMs: 200000 } } }, t: 10000 }; delete c.mpState.room.graceEndsAt; c.mpState.roundStartedAt = 1; c.mpNow = () => c.t; vm.createContext(c); vm.runInContext(/const BOT_REST_MS = \d+;/.exec(fv)[0] + fn(fv, "botElapsed") + "\nthis.f = botElapsed;", c);
    check("F&V: while somebody still types, a bot's time is everybody's", c.f() === 9999); c.mpState.room.submissions.me = {}; const a = c.f(); c.t += 4000; const z = c.f(); check("then the longest one is home four seconds later, by its own time", a === 9999 && Math.abs(z - 200000) < 2, [a, z]);
    c.mpState.botRest = null; c.t = 10000; c.mpState.room.graceEndsAt = 60001; c.f(); c.t += 4000; check("and no later than the clock would have let it", Math.abs(c.f() - 60000) < 2, c.f()); }
  check("Stamp: a bot gets no word it wouldn't have got before the round's end", /if \(typeof ends === "number" && sim\.due >= ends\) sim\.out = key;/.test(fn(st, "botHurry")) && /botHurry\(room\);\n    stMaybeAllDone\(room\);/.test(st));
  console.log(`check-v23980: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
