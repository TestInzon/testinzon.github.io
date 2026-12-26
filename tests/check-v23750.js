// check-CHK.js · a room never stands still because its new host missed the word that they are host.
// The host's place is claimed first and the rest of the handover follows the server's yes. If the line drops between the
// two, Firebase reports the claim as failed although it stands (cancelSentTransactions_ in its own code).
// Fails if: such a host doesn't finish the handover, the old host keeps the name of one, an Impostor round whose word is on
// nobody's device goes on, or a host with everything in order is disturbed, loses a round, or has it said twice.
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (t, n) => { const m = t.match(new RegExp("(?:async )?function " + n + "\\([^]*?\\n\\}\\n")); if (!m) { check("there is " + n, false); return ""; } return m[0]; };
const put = (room, u) => { for (const [k, v] of Object.entries(u)){ const w = k.split("/"), l = w.pop(); let o = room; for (const x of w) o = o[x] = o[x] || {}; if (v === null) delete o[l]; else o[l] = v; } };
const seats = () => ({ old: { name: "Old", isHost: true, online: true }, me: { name: "Me", isHost: false, isCoHost: true, online: true }, c: { name: "C", isHost: false, online: true }, d: { name: "D", isHost: false, online: true } });
// the claim reaches the server, its answer doesn't come back
const ref = (room, said) => ({ child: k => ({ transaction: async f => { const v = f(room[k]); if (v !== undefined) room[k] = v; throw Error("disconnect"); }, push: () => ({ set(){} }) }), update: async u => put(room, u) });

(async () => {
  for (const f of ["fast-victorious.html", "stamp.html"]) for (const status of ["lobby", "playing"]){
    const t = read(f), said = [], room = { hostId: "old", status, players: seats() }; room.players.old.online = false;
    const w = { mpState: { roomRef: ref(room), room, playerId: "me" }, mpOfflineStale: p => p.online === false, mpPickHeir: () => "me", chatPushEventT: k => said.push(k), mpSetGameStatus(){}, RRG: { t: k => k, toast(){} }, Object, Error };
    vm.runInNewContext(["mpSweepHostGone", "mpSettleHost", "mpFinishHandover"].map(n => fn(t, n)).join("\n"), w);
    await w.mpSweepHostGone(status === "lobby"); check(f + " " + status + ": the case is the one that was seen", room.hostId === "me" && !room.players.me.isHost);
    room.players.old.online = true; await w.mpFinishHandover(room);
    check(f + " " + status + ": the handover is finished", room.players.me.isHost === true && room.players.me.isCoHost === false && room.players.old && room.players.old.isHost === false && said.join() === "sd.nowHost");
    await w.mpFinishHandover(room); check(f + " " + status + ": once", said.length === 1);
    check(f + ": looked at on every sweep", /mpSweepBusy = true;\s*try \{\s*if \(iAmHost\) await mpFinishHandover\(room\);/.test(fn(t, "mpSweepOffline")));
  }
  const t = read("impostor.html");
  const world = (room, deal) => { const said = []; let now = 1e6; const w = { said, impState: { room, roomRef: ref(room), playerId: "me", takingOver: false }, impReadDeal: () => deal, impHandWaits: () => false, impIsHost: () => room.hostId === "me", impAbsentPastGrace: p => p.online === false, impServerNow: () => now, impPickSuccessor: () => "me", impPlayerName: () => "Me",
      impLobbyUpdates: () => ({ status: "lobby", "imp/phase": "lobby" }), impChatPushEventDirect: (r, k) => said.push(k), Object, Error, Date: { now: () => now } };
    vm.runInNewContext(["impWatchHost", "impHostSettle", "impHandOver"].map(n => fn(t, n)).join("\n"), w);
    w.look = async s => { for (let i = 0; i < s; i++){ now += 1000; w.impWatchHost(); await new Promise(r => setImmediate(r)); } }; return w; };
  { const room = { hostId: "old", status: "playing", round: 2, imp: { phase: "vote" }, players: seats() }; room.players.old.online = false; const w = world(room, null);
    await w.look(1); check("Impostor: the case is the one that was seen", room.hostId === "me" && !room.players.me.isHost && room.imp.phase === "vote"); room.players.old.online = true;
    await w.look(8); check("Impostor: the round goes back to the lobby", room.status === "lobby" && room.players.me.isHost === true && room.players.old.isHost === false);
    check("Impostor: said, and only once", w.said.join() === "sd.nowHost,imp.eventHostGoneRound"); }
  { const room = { hostId: "me", status: "playing", round: 2, imp: { phase: "clues" }, players: seats() }; room.players.old.isHost = false; room.players.me.isHost = true; const w = world(room, null);
    await w.look(8); check("Impostor: a host back without the round's cards doesn't hold everyone", room.status === "lobby" && w.said.join() === "imp.eventHostGoneRound"); }
  for (const [name, status, phase, deal] of [["a round", "playing", "vote", { round: 2 }], ["results without cards", "playing", "results", null], ["a lobby", "lobby", "lobby", null]]){
    const room = { hostId: "me", status, round: 2, imp: { phase }, players: seats() }; room.players.old.isHost = false; room.players.me.isHost = true; const was = JSON.stringify(room), w = world(room, deal);
    await w.look(8); check("Impostor: " + name + " in order is left alone", JSON.stringify(room) === was && !w.said.length); }
  { const room = { hostId: "me", status: "playing", round: 3, imp: { phase: "night" }, players: seats() }; room.players.me.isHost = true; room.players.old.isHost = false; let d = { round: 2 }; const w = world(room, null); w.impReadDeal = () => d;
    await w.look(2); d = { round: 3 }; await w.look(5); check("Impostor: the moment a new round begins is no lost round", room.status === "playing"); }
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
