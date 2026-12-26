// check-v21110 — found while playing v2.110.0: a place handed back must return on any press, a
// screen reader's too; a locked phone goes back into its lobby; Impostor's lobby clears a dropped
// seat; and a first visit by link isn't "Getting your match back". node tests/check-v21110.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const conn = read("conn.js"), evs = (conn.match(/\["pointerdown"[^\]]*\]/) || [""])[0];
check("a press with nothing before it counts", /"click"/.test(evs));
check("asking for the connection takes the place back", /need: function\(ms\)\{ gaveWay = false;/.test(conn));

for (const [f, game] of [["stamp.html", "stamp"], ["fast-victorious.html", "showdown"]]){
  const s = read(f), src = s.slice(s.lastIndexOf("try {", s.indexOf("var __sdHold")), s.indexOf("} catch (e) {}", s.indexOf("var __sdHold")) + 14);
  const open = (o) => {
    const cls = new Set(), ss = o.ss || {}, win = { sessionStorage: { getItem: k => ss[k] || null }, location: { search: o.q || "" } };
    vm.runInNewContext(src, { window: win, localStorage: { getItem: () => o.session ? JSON.stringify(o.session) : null }, document: { documentElement: { classList: { add: c => cls.add(c) } } } });
    return [...cls].sort().join(" ");
  };
  const mine = { game, code: "ABC234" };
  check(f + ": a plain visit holds nothing", open({}) === "");
  check(f + ": back to a match of mine", open({ session: mine }) === "sd-restoring" && open({ session: mine, q: "?code=abc234" }) === "sd-restoring");
  check(f + ": a link, an invite, a new room", [{ q: "?code=XYZ789" }, { ss: { rrgJoinInvite: "XYZ789" } }, { ss: { rrgCreateInvite: JSON.stringify({ game }) } }, { session: mine, q: "?code=XYZ789" }].every(o => open(o) === "sd-joining sd-restoring"));
  check(f + ": both lines are there", /class="note sd-back" data-i18n="sd\.gettingMatchBack"/.test(s) && /class="note sd-in" data-i18n="sd\.openingRoom"/.test(s));
}
check("the line has English and Korean", /"sd\.openingRoom": \{ en: "[^"]+", ko: "[^"]*[가-힣]/.test(read("app-common.js")));
// a locked phone: the seat it lost, and the way back
const fn = (s, name) => { const i = s.search(new RegExp("\\n(async )?function " + name + "\\(")); return i < 0 ? "" : s.slice(i + 1, s.indexOf("\n}\n", i) + 2); };
const app = read("app-common.js"), games = ["stamp.html", "fast-victorious.html", "impostor.html"];
{
  let u = null; const c = vm.createContext({ RRG: {}, Object });
  vm.runInContext(app.slice(app.indexOf("RRG.healSeat ="), app.indexOf("RRG.seatId = function(){")), c);
  // v2.138.0: on the online mark alone; a change to the whole seat was called
  // off by the next stamped word, and the player stayed offline to the others.
  let seat = "", gone = "";
  c.RRG.healSeat({ transaction(){ seat = "whole"; return Promise.resolve({}); }, child: k => ({ transaction: f => { seat = k; u = f; return { then: g => { g({ committed: true }); return { catch(){} }; } }; }, remove: () => { gone = k; } }) });
  check("a seat comes back online, and its drop mark goes", u(false) === true && gone === "offlineSince");
  check("a stamp at that moment can't call it off", seat === "online");
  check("a seat that has gone isn't half written back", u(null) === undefined);
}
for (const f of games){
  const s = read(f);
  check(f + ": heals through that", /RRG\.healSeat\(/.test(s) && !/update\(\{ online: true, offlineSince/.test(s));
  check(f + ": a seat lost to a long drop leads back in, not to \"removed by the host\"", /again = room\.status === "lobby" && TPConn\.cutOff\(\) \?/.test(s) && /if \(again && !moved\)\{ (mp|imp)GoBackIn\(again\)/.test(s) && /rejoin: (mp|imp)GoBackIn\n/.test(s));
}
{ // conn.js: what counts as a long drop
  let T = 1e12; const ev = {}, iv = [], conned = [], win = { document: { hidden: false, documentElement: {}, addEventListener(){} }, navigator: { onLine: true }, addEventListener(){}, setTimeout: () => 0, clearTimeout(){}, setInterval: f => { iv.push(f); return 1; }, Math, Object, JSON, Promise, URL, Date: class extends Date { static now(){ return T; } } };
  win.window = win; vm.runInNewContext(conn, win); win.__tpConnHold = () => true;
  const db = { app: { options: {} }, goOnline(){}, goOffline(){}, ref: p => ({ toString: () => "https://x.test/" + p, on(e, cb){ if (p === ".info/connected") conned.push(cb); }, off(){}, remove: async () => {}, transaction: async () => ({}) }) };
  win.TPConn.attach(db, {}); const up = v => conned.forEach(f => f({ val: () => v })), run = s => { for (let i = 0; i < s; i += 5){ T += 5000; iv.forEach(f => f()); } };
  up(true); run(10); check("the first connection isn't a return", !win.TPConn.cutOff());
  up(false); run(10); up(true); check("a short drop isn't either", !win.TPConn.cutOff());
  up(false); run(60); up(true); check("a minute's drop is, once", win.TPConn.cutOff() && !win.TPConn.cutOff());
  T += 300000; iv.forEach(f => f()); up(false); T += 800; up(true); check("a locked phone, whose clock stood still too", win.TPConn.cutOff());
  up(false); run(60); up(true); run(90); check("not a minute after being back", !win.TPConn.cutOff());
}
{ // Impostor's lobby clears a seat after the grace, as the others do
  const s = read("impostor.html"), T = 1e9, gone = [], stamped = [], said = [];
  const players = { h: { isHost: true }, on: { online: true }, bot: { isBot: true, online: false, offlineSince: 1 }, fresh: { online: false, offlineSince: T - 30000 }, old: { online: false, offlineSince: T - 90000, name: "O" }, none: { online: false } };
  const state = { playerId: "h", room: { status: "lobby", hostId: "h", players }, roomRef: { child: p => ({ set: async () => { stamped.push(p); }, transaction: f => { const r = f(players[p.split("/")[1]]); if (r === null) gone.push(p); return Promise.resolve({ committed: r === null }); } }) } };
  const c = vm.createContext({ impState: state, impSweepSeen: {}, impIsHost: () => state.room.hostId === state.playerId, impServerNow: () => T, IMP_OFFLINE_GRACE_MS: 60000, firebase: { database: { ServerValue: {} } }, RRG: { t: x => x }, impChatPushEventDirect: (r, k) => said.push(k) });
  vm.runInContext(fn(s, "impAbsentPastGrace") + "\n" + fn(s, "impSweepSeats"), c);
  c.impSweepSeats(); check("impostor.html: seen once, nothing goes", !gone.length);
  c.impSweepSeats(); check("impostor.html: seen twice, only the seat past its minute goes", gone.join() === "players/old" && stamped[0] === "players/none/offlineSince");
  gone.length = 0; state.room.status = "playing"; c.impSweepSeats(); c.impSweepSeats(); state.room.status = "lobby"; state.playerId = "on"; c.impSweepSeats(); c.impSweepSeats();
  check("impostor.html: never in a round, and only by the host", !gone.length && /setInterval\(impSweepSeats, 5000\)/.test(s));
  check("impostor.html: removed, it leaves no half seat for later", /impCancelDisconnect\(\);[^\n]*\n    impLeaveLocal\(""/.test(s));
}
console.log("check-v21110: " + (fail ? fail + " failed, " : "") + pass + " passed");
process.exit(fail ? 1 : 0);
