// check-v2-one-lobby: a new lobby never takes anybody out of the one they are in without asking (v2.411.0).
// The owner, 26 Dec 2026: "when I create a lobby, ask the user that they will need to
// leave their existing lobby?" Before, the old seat went without a word, and from
// another game it stayed behind with nobody in it.
// Runs the site's own one-lobby.js and leave-seat.js against a pretend browser and
// database, and fails if:
//   · a room is made or joined in any game before that question
//   · the question is wrong about the room or about what leaving costs, or only in one language
//   · it comes up for a room that is gone, closed, left long ago, or the very one being joined
//   · staying changes anything, leaving leaves something behind, or a line that is down leaves half
//   · a page shows an invite and hands it to a game without asking first
// node tests/check-v2-one-lobby.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const seat = read("leave-seat.js"), one = read("one-lobby.js"), app = read("app-common.js");
const id = c => c.repeat(28), A = id("a"), B = id("b"), C = id("c"), wait = ms => new Promise(r => setTimeout(r, ms || 0));

function store(init){ const m = Object.assign({}, init); return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, key: i => Object.keys(m)[i] || null, get length(){ return Object.keys(m).length; } }; }
// One tab: the two scripts, a pretend page for the question, and a server that keeps what is written.
async function tab(server, o){
  o = o || {}; const local = o.local || store(), went = [], el = {}, seen = { asked: 0 };
  const node = sel => el[sel] || (el[sel] = { sel, textContent: "", innerHTML: "", hidden: false, dataset: {}, isConnected: true, listeners: {}, focus(){}, classList: { add: c => { if (c === "on") seen.asked++; }, remove(){} }, addEventListener(t, f){ this.listeners[t] = f; }, querySelector: node, querySelectorAll: () => [node("a"), node("b")] });
  const doc = { documentElement: { getAttribute: () => o.lang || "en" }, querySelector: s => /still-here/.test(s) ? {} : null, createElement: () => node("root"), body: { appendChild(){} }, head: {}, dispatchEvent(){}, activeElement: null };
  const w = { localStorage: local, sessionStorage: o.session || store(), URL, JSON, Object, Array, String, Number, Date, Promise, Infinity, setInterval(){}, atob: s => Buffer.from(s, "base64").toString("binary"), setTimeout: (f, ms) => setTimeout(f, ms > 100 ? 1e4 : 0).unref(), document: doc, location: { replace: u => went.push(u) }, addEventListener(){}, CustomEvent: function(){} };
  w.window = w;
  w.fetch = async (url, q) => {
    const p = new URL(url).pathname.replace(/^\/|\.json$/g, ""), m = (q && q.method) || "GET";
    if (o.down && o.down(m, p)) throw new TypeError("line");
    if (m === "GET") return { ok: true, json: async () => server[p] === undefined ? null : JSON.parse(JSON.stringify(server[p])) };
    if (m === "PUT") server[p] = JSON.parse(q.body); if (m === "DELETE") delete server[p];
    if (m === "PATCH") Object.entries(JSON.parse(q.body)).forEach(([k, v]) => { const ks = k.split("/"), last = ks.pop(); let at = server[p]; ks.forEach(x => { at = at[x] = at[x] || {}; }); if (v === null) delete at[last]; else at[last] = v; });
    return { ok: true, json: async () => null };
  };
  vm.createContext(w); vm.runInContext(seat, w); vm.runInContext(one, w);
  const user = { uid: o.me || A, isAnonymous: !!o.guest, getIdToken: async () => "t" }, auth = { currentUser: user, onIdTokenChanged: f => f(user) }; let n = 0;
  w.TPSeat.watch(auth, { ref: p => ({ toString: () => "https://x.test/" + p, push: () => ({ key: "k" + (++n) }) }) }, 0);
  const words = () => ({ t: node(".still-t").textContent, p: node(".still-p").textContent, yes: node(".still-yes").textContent, no: node(".still-no").textContent });
  const press = a => node("root").listeners.click({ target: { closest: () => ({ getAttribute: () => a }) } });
  return { w, local, went, seen, words, press, async move(code, a, say){ const before = seen.asked, p = w.TPRooms.move(code, say); for (let i = 0; i < 40 && seen.asked === before; i++) await wait(1); if (seen.asked > before && a) press(a); return p; } };
}
const person = (name, x) => Object.assign({ name, isHost: false, online: true, joinedAt: 1 }, x);
const room = (host, players, x) => Object.assign({ hostId: host, status: "lobby", game: "stamp", round: 1, matchRound: 1, settings: { roundsTotal: 3 }, players }, x);
const note = (game, code) => store({ rrgActiveSession: JSON.stringify({ code: code || "ABCDEF", playerId: A, name: "Ann", game, seat: "s", who: A }) });

(async function(){
  // ── What it says ──
  const two = () => ({ [A]: person("Ann", { isHost: true }), [B]: person("Ben", { joinedAt: 2 }), bot1: person("Bot", { isBot: true }) });
  const cases = [
    ["a player waiting", room(B, two()), /^Leave your other lobby\?$/, /^You're still in Stamp the Word, room ABCDEF\.$/],
    ["the host, somebody follows", room(A, two()), /lobby\?$/, /ABCDEF\. Ben becomes the host\.$/],
    ["the host, alone with a bot", room(A, { [A]: person("Ann"), bot1: person("Bot", { isBot: true }) }), /lobby\?$/, /It closes when you leave\.$/],
    ["a player mid match", room(B, two(), { status: "playing" }), /^Leave your other game\?$/, /Its match goes on without you\.$/],
    ["the host mid match", room(A, two(), { status: "starting" }), /game\?$/, /without you, and Ben becomes the host\.$/],
    ["between two rounds", room(B, two(), { status: "scoreboard", matchRound: 2, round: 2 }), /game\?$/, /without you/],
    ["the last results", room(B, two(), { status: "scoreboard", matchRound: 3, round: 3 }), /lobby\?$/, /ABCDEF\.$/],
    ["waiting for the next match", room(B, Object.assign(two(), { [A]: person("Ann", { late: 1, heldOut: true }) }), { status: "playing" }), /lobby\?$/, /ABCDEF\.$/],
    ["Fast & Victorious between rounds", room(B, two(), { game: undefined, settings: undefined, matchRounds: 3, status: "finished" }), /game\?$/, /Fast & Victorious, room ABCDEF\. Its match/],
    ["Impostor's host mid round", room(A, two(), { game: "impostor", status: "playing", imp: { phase: "clue" } }), /game\?$/, /Impostor, room ABCDEF\. Its round ends for everyone, and Ben becomes the host\.$/],
    ["Impostor's results", room(B, two(), { game: "impostor", status: "playing", imp: { phase: "results" } }), /lobby\?$/, /ABCDEF\.$/]
  ];
  for (const [n, r, t, p] of cases) for (const lang of ["en", "ko"]){
    const s = { "rooms/ABCDEF": r }, x = await tab(JSON.parse(JSON.stringify(s)), { local: note(r.game || "showdown"), lang }), before = x.words, ok = await x.move("", "close"), said = before();
    check(n + ", " + lang + ": asked, and closing it changes nothing", x.seen.asked === 1 && ok === false && x.went.length === 0 && !!x.local.m.rrgActiveSession);
    if (lang === "en") check(n + ": " + said.t + " " + said.p, t.test(said.t) && p.test(said.p) && said.no === "Leave and create"); else check(n + ": in Korean too: " + said.p, [said.t, said.p, said.yes, said.no].every(v => /[가-힣]/.test(v)) && !/\{|undefined|You|Leave/.test(Object.values(said).join()));
  }
  const S = (await tab({})).w.TPRoomsCore.S; check("every line in both languages", Object.values(S).every(v => v.en && /[가-힣]/.test(v.ko)));

  // ── When it stays quiet ──
  const quiet = async (n, server, o, code) => { const x = await tab(server, Object.assign({ local: note("stamp") }, o)); check(n + ": no question, and it goes on", await x.move(code || "") === true && x.seen.asked === 0); return x; };
  await quiet("in no other room", {}, { local: store() }); await quiet("the old room is gone", {}); await quiet("the old room is closed", { "rooms/ABCDEF": room(B, two(), { status: "closed" }) });
  await quiet("no longer in it", { "rooms/ABCDEF": room(B, { [B]: person("Ben") }) }); await quiet("the very room being joined", { "rooms/ABCDEF": room(B, two()) }, {}, "ABCDEF");
  const long = { online: false, offlineSince: Date.now() - 31 * 60000 }, sv = { "rooms/ABCDEF": room(A, { [A]: person("Ann", long), [B]: person("Ben", long) }) }; await quiet("everybody away for half an hour", sv); check("and that seat is tidied up", !((sv["rooms/ABCDEF"] || { players: {} }).players[A]));

  // ── Staying, leaving, and a line that goes ──
  { const s = { "rooms/ABCDEF": room(A, two()) }, x = await tab(s, { local: note("stamp") }); check("stay: back into the old lobby", await x.move("", "stay") === false && x.went.join() === "stamp.html?code=ABCDEF" && !!s["rooms/ABCDEF"].players[A]); }
  { const s = { "rooms/ABCDEF": room(A, two(), { game: "impostor", status: "playing", imp: { phase: "clue" } }) }, x = await tab(s, { local: note("impostor"), session: store({ rrgSeatToken: "t" }) }), ok = await x.move("NEWNEW", "go"), r = s["rooms/ABCDEF"];
    check("leave: the seat goes, the host's place passes on, once", ok && !r.players[A] && r.hostId === B && r.status === "lobby" && Object.values(r.chat).filter(m => m.key === "imp.eventLeft").length === 1);
    check("nothing of it stays on the device", !x.local.m.rrgActiveSession && !x.w.sessionStorage.m.rrgSeatToken); check("the person's other devices are told", s["users/" + A + "/seat"].from === "ABCDEF"); check("asked as a join", x.words().no === "Leave and join"); }
  { const s = { "rooms/ABCDEF": room(B, two()) }; let down = false; const x = await tab(s, { local: note("stamp"), down: () => down }); let told = ""; const p = x.w.TPRooms.move("", t => { told = t; }); for (let i = 0; i < 40 && !x.seen.asked; i++) await wait(1); down = true; x.press("go");
    check("the line drops at the answer: no new lobby, says so, still in the old one", await p === false && /ABCDEF/.test(told) && !!s["rooms/ABCDEF"].players[A] && !!x.local.m.rrgActiveSession); down = false; check("the next press works", await x.move("", "go") === true && !s["rooms/ABCDEF"].players[A]); }
  { const s = { "rooms/ABCDEF": room(B, two()) }, x = await tab(s, { local: note("stamp") }), first = x.move("", ""), second = await x.w.TPRooms.move(""); for (let i = 0; i < 40 && !x.seen.asked; i++) await wait(1); check("a second press while it asks does nothing", second === false && x.seen.asked === 1); x.press("go"); check("and the first goes on", await first === true); }
  { const s = { "rooms/ABCDEF": room(B, two()), "users/": 0 }; s["users/" + A + "/seat"] = { code: "ABCDEF", game: "stamp", at: 1 }; const x = await tab(s, { local: store() }); check("another device of the same account knows", await x.move("", "go") === true && x.seen.asked === 1 && !s["rooms/ABCDEF"].players[A]);
    const y = await tab(s, { local: store() }); check("and the first device can say why it let go", await y.w.TPRooms.goneFrom("ABCDEF") === "moved"); s["users/" + A + "/seat"] = { code: "ABCDEF", at: 1 }; check("removed by a host is not that", await y.w.TPRooms.goneFrom("ABCDEF") === ""); }
  // from a page with an invite
  { const s = { "rooms/ABCDEF": room(B, two()), "rooms/NEWNEW": room(C, { [C]: person("Cat") }) }, x = await tab(s, { local: note("stamp") }), p = x.w.TPRooms.first("NEWNEW", "stamp"); for (let i = 0; i < 40 && !x.seen.asked; i++) await wait(1); x.press("go"); check("asked where the invite is pressed", await p === true && !!s["rooms/ABCDEF"].players[A]); check("the game doesn't ask again, and leaves the old one", await x.w.TPRooms.move("NEWNEW") === true && x.seen.asked === 1 && !s["rooms/ABCDEF"].players[A]); }
  for (const [n, r, re] of [["closed", { status: "closed", players: {} }, /has closed/], ["full", room(C, Object.fromEntries([..."bcdefghijk"].map(c => [id(c), person(c)]))), /is full/]]){ const s = { "rooms/ABCDEF": room(B, two()), "rooms/NEWNEW": r }, x = await tab(s, { local: note("stamp") }); let t = ""; x.w.RRG = { toast: v => { t = v; } }; check("an invite to a lobby that is " + n + ": told, nobody leaves", await x.w.TPRooms.first("NEWNEW", "stamp") === false && re.test(t) && x.seen.asked === 0); }

  // ── Every way in asks ──
  for (const [f, make, join] of [["stamp.html", "async function mpCreateRoom(", "async function mpJoinRoom("], ["fast-victorious.html", "async function mpCreateRoom(", "async function mpJoinRoom("], ["impostor.html", "async function impCreateRoom(", "function impJoinRoomNow("]]){
    const s = read(f); for (const h of [make, join]){ const at = s.indexOf(h), body = s.slice(at, s.indexOf("\n}\n", at) + (h === "async function impCreateRoom(" ? 400 : 0)), ask = body.indexOf("await TPRooms.move("), first = body.search(/\.transaction\(|LeaveRoom\(\)|impCreateRoomNow\(/);
      check(f + " " + h + ") asks before it makes or leaves anything", at > 0 && ask > 0 && (first < 0 || ask < first)); check(f + " " + h + ") offers the way back when it fails", s.slice(at, at + 9000).includes("TPRooms.stranded()")); }
    check(f + ": a seat given up on another device is not called removed", s.includes("TPRooms.goneFrom(was)"));
  }
  fs.readdirSync(root).filter(f => /\.html$/.test(f)).forEach(f => { const s = read(f); if (/src="leave-seat\.js/.test(s)) check(f + ": has the question", /src="leave-seat\.js[^>]*><\/script>\n<script src="one-lobby\.js\?v=/.test(s));
    [...s.matchAll(/setItem\("rrg(Join|Create)Invite"/g)].forEach(m => check(f + ": an invite is handed on only after asking", s.slice(Math.max(0, m.index - 1500), m.index).includes("TPRooms.first("))); });
  [...app.matchAll(/setItem\("rrg(Join|Create)Invite"/g)].forEach(m => check("app-common.js: " + m[1] + " asks first", app.slice(Math.max(0, m.index - 1500), m.index).includes("TPRooms.first(")));
  check("the account hears of a new seat", /TPRooms\.sat\(s\.code, s\.game\)/.test(app) && /"seat\.moved":\s*\{ en: "[^"]+", ko: "[^"]*[가-힣]/.test(app));
  // ── "Return to Session" ── the owner's phone, 26 Dec 2026: in Impostor's lobby it still led to the lobby before
  { const cut = n => { const i = app.indexOf("function " + n + "("); return app.slice(i, app.indexOf("\n}\n", i) + 3); }, l = store(), slot = { innerHTML: "" }, w = { lsGet: l.getItem, lsSet: (k, v) => v ? l.setItem(k, v) : l.removeItem(k), RRG: { user: null }, JSON, rrgT: k => k, $: () => slot, rrgVerifySessionPill(){}, rrgDraw(e, h){ e.innerHTML = h; }, rrgPillComes(){}, document: { getElementById: () => slot }, here: null };
    w.window = w; w.TPSeat = { mine: () => JSON.parse(l.getItem("rrgActiveSession")), here: () => w.here }; w.TPRooms = { sat(){} }; const at = p => { w.location = { pathname: p }; w.rrgRenderSessionPill(); return slot.innerHTML; };
    vm.runInNewContext('const SESSION_KEY = "rrgActiveSession";' + cut("rrgSessionGet") + cut("rrgSessionSet") + cut("rrgSessionClear") + cut("rrgRenderSessionPill"), w);
    w.location = { pathname: "/impostor.html" }; w.rrgSessionSet({ code: "ABCDEF", game: "showdown" }); check("still in another game's lobby: the pill leads there", /fast-victorious/.test(slot.innerHTML));
    w.rrgSessionSet({ code: "NEWNEW", game: "impostor" }); check("a lobby made on this page: the pill goes at once", slot.innerHTML === "");
    check("the page opened without .html counts as the same", at("/impostor") === "" && /impostor/.test(at("/home.html"))); w.here = { code: "NEWNEW" }; check("never inside a room", at("/stamp.html") === "");
    w.rrgSessionClear("ABCDEF"); check("letting go of the old room leaves the note of the new one", JSON.parse(l.getItem("rrgActiveSession")).code === "NEWNEW"); w.rrgSessionClear("NEWNEW"); check("and of this one, clears it", !l.getItem("rrgActiveSession")); }
  for (const f of ["stamp.html", "fast-victorious.html", "impostor.html"]) check(f + ": leaving clears only its own room's note", /rrgSessionClear\(wasCode\)/.test(read(f)));
  console.log((fail ? "FAILED" : "OK") + " check-v2-one-lobby: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
