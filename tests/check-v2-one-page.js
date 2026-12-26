// check-v2-one-page.js · one person, one room, one page (v2.494.0).
// The same person can open a room twice (a second tab, the laptop after the phone), and both pages sat in one seat. In
// Impostor the second page of the host took itself for a host without cards and ended every round after three seconds.
// Now the seat says which page sits in it (players/ID/page), and the older one lets go: TPSeat.sit and TPSeat.passed.
// Fails if: a game takes a seat without saying so, or looks at the room without asking whether the seat has gone to another
// page; the newest page gives way; the older one leaves the room for good, forgets the way back or signs the other one out;
// the host's page ends a round that its other page is still handing over. Played in a browser: tests/two-pages.mjs.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (t, n) => { const m = t.match(new RegExp("(?:async )?function " + n + "\\([^]*?\\n\\}\\n")); if (!m) { check("there is " + n, false); return ""; } return m[0]; };

/* every page that listens to a room: a new game is found here by itself */
const games = fs.readdirSync(root).filter(f => f.endsWith(".html") && /TPSeat\.page\(/.test(read(f)));
check("the three games are found", ["fast-victorious.html", "stamp.html", "impostor.html"].every(f => games.includes(f)));
for (const f of games){
  const t = read(f), attach = fn(t, f === "impostor.html" ? "impAttachRoom" : "mpAttachRoom"), seen = fn(t, f === "impostor.html" ? "impOnRoomValue" : "mpOnRoomValue"), reset = t.slice(t.indexOf("TPSeat.page({"), t.indexOf("});", t.indexOf("TPSeat.page({")));
  check(f + ": the seat is taken for this page, before the room is listened to", attach.indexOf("TPSeat.sit(") > 0 && attach.indexOf("TPSeat.sit(") < attach.indexOf('.on("value"'));
  check(f + ": each word from the room is asked first", seen.indexOf("TPSeat.passed(room)) return") > 0 && seen.indexOf("TPSeat.passed(room)") < seen.indexOf("TPLive.take(room)"));
  check(f + ": every seat is taken in that one place", (t.match(/TPSeat\.sit\(/g) || []).length === 1);
  check(f + ": the reason is said, and the code stays for the way back", /TPHost\.gone\(words\)/.test(reset) && /why === "elsewhere" \? code : ""/.test(reset) && /say:/.test(reset));
  check(f + ": a second tab opened by itself says how to play there", /own \? "seat\.busy" : "sd\.sessionOtherTab"/.test(t));
}
const common = read("app-common.js"); for (const k of ["seat.elsewhere", "seat.busy"]) check(k + " in both languages", new RegExp('"' + k.replace(".", "\\.") + '": *\\{ en: "[^"]*\\{code\\}[^"]*", ko: "[^"]*\\{code\\}[^"]*" \\}').test(common));
check("Return to Session leads into the room", (common.match(/class="tb-session" href="[a-z-]+\.html' \+ at \+ '"/g) || []).length === 3);

/* leave-seat.js itself, with two pages of one browser and one on another device */
const device = () => { const m = {}; return { getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, key: i => Object.keys(m)[i], get length(){ return Object.keys(m).length; } }; };
const turn = () => new Promise(r => setTimeout(r, 0));
const rooms = { AAAAAA: { hostId: "guest", players: { guest: { name: "G", isHost: true, online: true } } } }, asked = [];
function open(store, tok, away){
  const w = { localStorage: store, sessionStorage: device(), log: [], URL, Promise, JSON, Date, Math, Object, Number, String, Array, setInterval(){}, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 60)), console,
    fetch: (u, o) => { asked.push((o.method || "GET") + " " + u); return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(rooms.AAAAAA))) }); },
    document: { addEventListener(){}, dispatchEvent(){} }, CustomEvent: function(){}, atob: s => s, RRG: { leftWords: k => k } };
  w.window = w; w.addEventListener = () => {}; vm.runInNewContext(read("leave-seat.js"), w);
  w.sessionStorage.setItem("rrgSeatToken", JSON.stringify({ token: tok })); store.setItem("rrgActiveSession", JSON.stringify({ code: "AAAAAA", playerId: "guest", seat: tok, who: "" }));
  let code = "AAAAAA";
  w.TPSeat.page({ id: () => code ? "guest" : "", code: () => code, leave: () => w.log.push("left"), quiet: () => w.log.push("quiet"), hand: (r, to) => w.log.push("hand " + (to === r.players.guest.page)), say: x => w.log.push("say " + x),
    reset: (why, c, keep) => { w.log.push("reset " + why + " " + keep); code = ""; const s = JSON.parse(store.getItem("rrgActiveSession") || "null"); if (s && s.code === c) store.removeItem("rrgActiveSession"); } });
  w.sit = answer => { w.TPSeat.sit({ child: () => ({ set: v => { rooms.AAAAAA.players.guest.page = v; return answer === false ? new Promise(() => {}) : Promise.resolve(); } }) }); return turn(); };
  w.sees = () => w.TPSeat.passed(JSON.parse(JSON.stringify(rooms.AAAAAA)));
  return w;
}
(async () => {
  const laptop = device(), a = open(laptop, "a"); await a.sit(); check("alone, a page keeps its seat", a.sees() === false);
  const b = open(laptop, "b"); await b.sit(); check("the newest page keeps it", b.sees() === false); check("the older one lets go", a.sees() === true); await new Promise(r => setTimeout(r, 90));
  check("it hands over, then lets go without leaving the room", a.log.slice(0, 3).join() === "quiet,hand true,reset elsewhere false" && !a.log.includes("left"));
  check("why still stands there later", a.log[3] === "say elsewhere");
  check("the other tab's note stays", JSON.parse(laptop.getItem("rrgActiveSession") || "{}").seat === "b" && !JSON.parse(laptop.getItem("rrgActiveSession")).away);
  check("nothing more is said once it is out", a.sees() === false);
  const phone = device(), c = open(phone, "c"); await c.sit(); check("a second device takes it too", b.sees() === true && c.sees() === false); await new Promise(r => setTimeout(r, 90));
  const note = JSON.parse(laptop.getItem("rrgActiveSession") || "{}"); check("the first device keeps the way back, and knows that it is played elsewhere", note.code === "AAAAAA" && note.away === true);
  b.TPSeat.watch({ onIdTokenChanged(){} }, { ref: () => ({ toString: () => "https://x.test/rooms/AAAAAA" }) }, 0); asked.length = 0; laptop.setItem("tp_accounts", "[]");
  const s = JSON.parse(laptop.getItem("rrgActiveSession")); s.playerId = "u".repeat(28); laptop.setItem("rrgActiveSession", JSON.stringify(s));
  await b.TPSeat.leave({ uid: "u".repeat(28), getIdToken: () => Promise.resolve("t") }); check("signing out there doesn't take the other device out of the room", !asked.length && !laptop.getItem("rrgActiveSession"));
  { const p = device(), old = open(p, "o"); await old.sit(false); rooms.AAAAAA.players.guest.page = "older"; check("a page whose own word hasn't arrived yet judges nobody", old.sees() === false); }
  delete rooms.AAAAAA.players.guest.page; check("a seat without a page (a player who opened the site before) changes nothing", c.sees() === false);

  /* Impostor: the round waits for the hand-over, and only for that */
  const t = read("impostor.html"), rounds = read("impostor-rounds.js"); let now = 1e6, waits = true;
  const ended = [], room = { status: "playing", round: 2, imp: { phase: "clues" }, players: { me: { isHost: true } } };
  const w = { impState: { room, playerId: "me", roomRef: {} }, impReadDeal: () => null, impHandWaits: () => waits, impHandOver: () => ended.push(1), Object, Date: { now: () => now } }; vm.runInNewContext(fn(t, "impHostSettle"), w);
  const look = n => { for (let i = 0; i < n; i++){ now += 1000; w.impHostSettle(room); } };
  look(7); check("Impostor: no round ends while my other page hands it over", !ended.length); waits = false; look(5); check("Impostor: with nobody to hand it over it ends, as before", ended.length === 1);
  check("Impostor: what goes along is locked for the new page alone", /impSeal\(what, [^\n]*, \[pk\]\)/.test(fn(rounds, "impHand")) && !/console|localStorage/.test(fn(rounds, "impHand")));
  check("Impostor: whoever hasn't dealt sends one and the same length", /Math\.ceil\(size \/ IMP_HAND_BYTES\) \* IMP_HAND_BYTES/.test(fn(rounds, "impHand")));
  check("Impostor: a card is locked again for a player whose first device sleeps", /impCardsAgain\(room, deal\)/.test(t) && /locks\[pid\] = pk/.test(fn(rounds, "impCardsAgain")));
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
