// check-v21100 — a lobby passes on when its host drops, and a quiet player is
// asked "Still here?" instead of a lobby closing on everyone after 30 minutes.
// node tests/check-v21100.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function fn(s, name){ const m = s.match(new RegExp("\\n(async )?function " + name + "\\(")); if (!m) return ""; return s.slice(m.index + 1, s.indexOf("\n}\n", m.index) + 2); }
const GAMES = ["stamp.html", "fast-victorious.html"];

(async () => {
// ── 1 · one order of inheritance, however the host goes ──
for (const f of GAMES){
  const s = read(f), c = vm.createContext({});
  vm.runInContext(fn(s, "mpPickHeir"), c);
  const P = o => ({ hostId: "h", players: Object.assign({ h: { isHost: true, joinedAt: 1 } }, o) });
  check(f + ": co-host there longest", c.mpPickHeir(P({ a: { joinedAt: 2 }, b: { joinedAt: 5, isCoHost: true, coHostSince: 6 }, c: { joinedAt: 3, isCoHost: true, coHostSince: 9 } }), "h") === "c");
  check(f + ": no co-host, the player there longest", c.mpPickHeir(P({ a: { joinedAt: 7 }, b: { joinedAt: 5 } }), "h") === "b");
  check(f + ": never a bot or a dropped seat", c.mpPickHeir(P({ a: { joinedAt: 2, isBot: true }, b: { joinedAt: 3, online: false, isCoHost: true }, c: { joinedAt: 9 } }), "h") === "c");
  check(f + ": nobody here, nobody inherits", c.mpPickHeir(P({ a: { joinedAt: 2, isBot: true }, b: { joinedAt: 3, online: false } }), "h") === null);
  check(f + ": no second picker with an order of its own", (s.match(/function mpPick\w*(Heir|Successor)/g) || []).length === 1);
  // the takeover itself, on a server's copy
  for (const status of ["lobby", "starting", "playing", "finished"].concat(f === "stamp.html" ? "scoreboard" : [])) for (const me of ["a", "b"]) for (const seat of [true, false]){
    const room = P({ a: { joinedAt: 2, name: "A" }, b: { joinedAt: 5, name: "B", isCoHost: true } });
    room.status = status; if (seat) room.players.h.online = false; else delete room.players.h;   // handed to someone just leaving
    let out, quiet; const said = [];
    const k = vm.createContext({ mpOfflineStale: p => !!p && p.online === false, mpSetGameStatus(){}, chatPushEventT: x => said.push(x),
      RRG: { t: x => x, toast(){} }, mpState: { playerId: me, room: room, roomRef: {
        // v2.203.0: the claim is on the host's place alone, and the page mustn't believe it before the server does
        child: at => ({ transaction: async (u, done, locally) => { quiet = at === "hostId" && locally === false; const v = u(room[at]); if (v === undefined) return { committed: false }; room[at] = v; out = room; return { committed: true }; } }),
        update: async ups => { for (const x in ups){ const way = x.split("/"), last = way.pop(), o = way.reduce((r, q) => r[q], room); if (ups[x] === null) delete o[last]; else o[last] = ups[x]; } } } } });
    vm.runInContext(["mpPickHeir", "mpSweepHostGone", "mpSettleHost"].map(n => fn(s, n)).join("\n"), k);
    await k.mpSweepHostGone(status === "lobby");
    if (me === "a") check(f + " " + status + ": only the heir takes over", !out);
    else check(f + " " + status + ": the room passes on and stays open", out && out.hostId === "b" && out.status === status && out.players.b.isHost && !out.players.b.isCoHost && said[0] === "sd.nowHost" && quiet &&
      (status === "lobby" || !seat ? !out.players.h : out.players.h.isHost === false));
    k.mpStaleConfirmed = () => false; vm.runInContext(fn(s, "mpHostLost"), k); if (!seat) check(f + ": a missing host is noticed at once", k.mpHostLost({ hostId: "h", players: { a: {} } }) === true && k.mpHostLost({ hostId: "a", players: { a: {} } }) === false);
  }
}

// ── 2 · the 30-minute limit is gone everywhere ──
GAMES.concat("impostor.html").forEach(f => {
  const s = read(f);
  check(f + ": no lobby deadline is written or read", !/lobbyStamp|lobbyExpiresAt|LOBBY_TTL|ExpireLobby|LobbyExpired/.test(s));
  check(f + ": asks the quiet instead", /<script src="still-here\.js\?v=/.test(s) && /<link rel="stylesheet" href="still-here\.css\?v=/.test(s) && /TPStill\.watch\(\{/.test(s));
  check(f + ": in the lobby, and in the two games' results, which have no time limit (v2.272.0)", f === "impostor.html" ? /inLobby: function\(\)\{[^}]*\.status === "lobby"; \}/.test(s) : /inLobby: function\(\)\{[^}]*\(TPReady\.on\(mpState\.room\) \|\| mpState\.room\.status === "lobby"\); \}/.test(s));
});

{ // The room must have been told before the connection goes: Impostor's seat stayed behind once.
  const s = read("impostor.html"), c = vm.createContext({ Promise, impChatPushEventDirect(){}, impPlayerName: () => "", impHandOver: async () => { await null; } });
  vm.runInContext(fn(s, "impPickSuccessor") + "\n" + fn(s, "impDepartSeat"), c);
  let gone = 0; const ref = { child: () => ({ remove: async () => { for (let i = 0; i < 5; i++) await null; gone++; } }), update: async () => { await null; gone++; }, remove: async () => { for (let i = 0; i < 5; i++) await null; gone++; } };
  const room = { hostId: "h", players: { h: { joinedAt: 1 }, a: { joinedAt: 2 } } };
  for (const pid of ["h", "a"]){ gone = 0; await c.impDepartSeat(ref, room, pid).told; check("impostor.html: leaving waits until the seat is really gone (" + pid + ")", gone === 1); }
  gone = 0; await c.impDepartSeat(ref, { hostId: "h", players: { h: {} } }, "h").told; check("impostor.html: the last to leave takes the room away", gone === 1);
  check("impostor.html: Leave hands that on", /return told;/.test(fn(s, "impLeaveRoom")) && /leave: impLeaveRoom\b/.test(s));
}

// ── 3 · conn.js + still-here.js, many pages against one server with few places ──
const connSrc = read("conn.js"), stillSrc = read("still-here.js"), heirSrc = fn(read("stamp.html"), "mpPickHeir");
const overSrc = "const TPSeat = { over: " + read("leave-seat.js").match(/function over\(room\)\{[^\n]*\}/)[0].replace("function over", "function").replace(" || quiet(room)", "") + " };\n";   // still-here.js asks it whether a room is over (v2.467.0)
function el(){ const e = { hidden: false, dataset: {}, style: {}, textContent: "", innerHTML: "", _c: {}, _l: {}, _cls: new Set(), isConnected: true, focus(){}, setAttribute(){},
  addEventListener(t, h){ this._l[t] = h; }, querySelectorAll(){ return []; }, querySelector(q){ return this._c[q] || (this._c[q] = el()); }, appendChild(){} };
  e.classList = { add: x => e._cls.add(x), remove: x => e._cls.delete(x), contains: x => e._cls.has(x), toggle: (x, on) => on ? e._cls.add(x) : e._cls.delete(x) }; return e; }
const clone = x => x === undefined || x === null ? null : JSON.parse(JSON.stringify(x));
function site(places, rules){
  const S = { t: 1e12, places, open: new Set(), notes: {}, rooms: {}, timers: [], pages: [], most: 0, at: rules === "old" ? "rooms/-waiting" : "waiting" };
  S.fix = v => { if (v && typeof v === "object"){ if (v[".sv"]) return S.t; for (const k in v) v[k] = S.fix(v[k]); } return v; };
  S.changed = () => S.pages.forEach(p => p.watch.forEach(cb => cb({ val: () => clone(S.notes) })));
  S.connect = c => { if (S.open.has(c)) return true; if (S.open.size >= S.places) return false; S.open.add(c); S.most = Math.max(S.most, S.open.size); return true; };
  const sleep = async () => { for (let i = 0; i < 30; i++) await null; };
  S.run = async (sec, each) => { const end = S.t + sec * 1000; for (;;){ let n = null; S.timers.forEach(x => { if (x.fn && x.at <= end && (!n || x.at < n.at)) n = x; }); if (!n) break; S.t = Math.max(S.t, n.at); const f = n.fn; if (n.every) n.at += n.every; else { n.fn = null; } f(); if (each) each(); await sleep(); if (S.timers.length > 400) S.timers = S.timers.filter(x => x.fn); } S.t = end; };
  S.page = (o) => {
    const P = Object.assign({ who: "", room: null, watch: new Set(), left: 0, status: "", rejoined: "", dead: false }, o);
    const lis = {}, dl = {};
    const on = (l, ev, f) => (l[ev] = l[ev] || []).push(f);
    const doc = { hidden: false, title: "Stamp the Word", activeElement: null, documentElement: { lang: "en" }, addEventListener: (e, f) => on(dl, e, f), createElement: () => { const x = el(); (P.els = P.els || []).push(x); return x; }, body: { appendChild(){} } };
    const mk = tag => { const c = { tag, cbs: [], up: false };
      const say = v => { if (c.up !== v){ c.up = v; c.cbs.slice().forEach(f => f({ val: () => v })); } };
      c.db = { app: { options: {} }, goOnline(){ if (!P.dead && S.connect(c)) say(true); }, goOffline(){ S.open.delete(c); say(false); },
        ref(p){ return { toString: () => "https://db.test/" + p,
          on(ev, cb, no){ if (p === ".info/connected"){ c.cbs.push(cb); cb({ val: () => c.up }); if (!c.up) S.timers.push({ at: S.t + 50, fn: () => { if (c.want !== false) c.db.goOnline(); } }); } else if (p === ".info/serverTimeOffset") cb({ val: () => 0 }); else if (p !== S.at){ if (no) S.timers.push({ at: S.t + 20, fn: no }); } else { P.watch.add(cb); cb({ val: () => clone(S.notes) }); } },
          off(ev, cb){ P.watch.delete(cb); },
          remove: async () => { const k = p.slice(S.at.length + 1).split("/"); if (S.notes[k[0]]) delete S.notes[k[0]][k[1]]; S.changed(); },
          transaction: async u => { S.tries = (S.tries || 0) + 1; if (S.refuse) throw new Error("permission_denied"); const k = p.slice(S.at.length + 1); const cur = clone(S.notes[k]); const r = u(cur); if (r === undefined) return { committed: false, snapshot: { val: () => clone(S.notes[k]) } }; if (r === null) delete S.notes[k]; else S.notes[k] = S.fix(clone(r)); S.changed(); return { committed: true, snapshot: { val: () => clone(S.notes[k]) } }; } }; } };
      return c; };
    const main = mk("main"); let probes = 0;
    const win = { document: doc, navigator: { onLine: true }, Math, Promise, Object, JSON, URL, Date: class extends Date { static now(){ return S.t; } },
      addEventListener: (e, f) => on(lis, e, f), avatarHTML: () => "", RRG: { t: (k, p) => k + (p ? JSON.stringify(p) : "") },
      setTimeout: (f, ms) => { const x = { at: S.t + (ms || 0), fn: () => { if (!P.dead) f(); } }; S.timers.push(x); return x; }, clearTimeout: x => { if (x) x.fn = null; },
      setInterval: (f, ms) => { S.timers.push({ at: S.t + ms, every: ms, fn: () => { if (!P.dead) f(); } }); return 1; },
      BroadcastChannel: class { constructor(){ this.b = P.browser; (S.bus = S.bus || []).push(this); this.P = P; } postMessage(m){ S.bus.forEach(x => { if (x !== this && x.b && x.b === this.b && !x.P.dead) x.onmessage({ data: clone(m) }); }); } },
      firebase: { database: { ServerValue: { TIMESTAMP: { ".sv": "timestamp" } } }, initializeApp: () => { P.probes = ++probes; const c = mk("probe"); return { database: () => c.db, delete(){ c.want = false; S.open.delete(c); } }; } },
      fetch: async (u, o) => { const x = decodeURIComponent(new URL(u).pathname).slice(1).replace(".json", ""), ok = x === S.at || x.startsWith(S.at + "/"), k = x.slice(S.at.length + 1);
        if (!ok) return { status: 401, json: async () => ({ error: "Permission denied" }) };
        if (o.method){ const v = S.fix(JSON.parse(o.body)); S.notes[k] = o.method === "PATCH" ? Object.assign(S.notes[k] || {}, v) : v; S.changed(); }
        return { status: 200, json: async () => clone(S.notes) }; } };
    win.window = win; const c = vm.createContext(win);
    vm.runInContext(overSrc + connSrc + "\n" + heirSrc + "\n" + stillSrc, c);
    win.__tpConnHold = () => !!P.room;
    if (P.game !== false) win.TPStill.watch({ room: () => null /* as if the others kept it open: tests/check-v2-quiet.js has a lobby nobody is active in */, inLobby: () => !!P.room && P.room.status === "lobby", ref: () => ({ once: async () => ({ val: () => clone(S.room) }), remove: async () => { S.room = null; } }),
      code: () => "ABC234", playerId: () => P.id, me: () => null, setStatus: s => { P.status = s; }, rejoin: async x => { P.rejoined = x; },
      leave: async () => { P.left++; if (P.leave) P.leave(); else if (S.room) delete S.room.players[P.id]; P.room = null; } });
    win.TPConn.attach(main.db, { wanted: () => !!P.who, who: () => P.who });
    P.on = () => main.up; P.T = win.TPConn; P.doc = doc;
    P.do = ev => (lis[ev] || []).forEach(f => f({ isTrusted: true, screenX: S.t, screenY: 1 }));
    P.hide = h => { doc.hidden = h; (dl.visibilitychange || []).forEach(f => f()); };
    P.close = () => { P.do("pagehide"); P.dead = true; main.want = false; S.open.delete(main); };
    P.card = m => (P.els || []).find(x => x._cls.has("on") && x.dataset.mode === m);
    P.asking = () => !!P.card("asking"); P.freed = () => P.card("asked"); P.busy = () => win.TPConn.state().busy;
    S.pages.push(P); return P;
  };
  return S;
}
const lobby = o => ({ status: "lobby", hostId: "h", players: Object.assign({ h: { isHost: true, joinedAt: 1 }, a: { joinedAt: 2 }, b: { joinedAt: 3 } }, o) });

const live = S => Object.values(S.notes).filter(n => S.t - n.t < 45000).length;

// Room to spare: nobody ever loses a place.
let S = site(5); S.room = lobby();
let A = S.page({ who: "u1" }), B = S.page({ id: "b", room: S.room }); A.hide(true);
await S.run(4 * 3600);
check("hours away with places free: nobody lets go, nobody is asked", A.on() && B.on() && !B.els && !B.left && S.open.size === 2);
check("and nobody opens a second connection to look", !A.probes && !B.probes);

// Full, one waiting: the longest away gives way, alone.
S = site(3); const P1 = S.page({ who: "u1" }); await S.run(600); const P2 = S.page({ who: "u2" }), P3 = S.page({ who: "u3" }); await S.run(1200);
P3.do("pointermove"); await S.run(60);
let W = S.page({ who: "u4" }); await S.run(17); check("the new person is told it's busy and leaves a note", W.busy() && live(S) === 1);
await S.run(60); check("the longest away gives their place", !P1.on() && W.on() && P1.T.state().gaveWay);
check("nobody else does", P2.on() && P3.on() && S.most === 3); check("the note is gone once they're in", live(S) === 0);
P1.do("pointermove"); await S.run(20); check("back at a full site, they wait like anyone", !P1.on() && P1.busy());
await S.run(60); check("and get the next free place", P1.on() && !P2.on());

// Nobody away 15 minutes: the new person keeps waiting.
S = site(2); const Q1 = S.page({ who: "u1" }), Q2 = S.page({ who: "u2" }); await S.run(840); W = S.page({ who: "u3" }); await S.run(40);
check("14 minutes away: both keep their places", Q1.on() && Q2.on() && W.busy() && !Q1.probes);
for (let i = 0; i < 40; i++){ W.do("keydown"); Q1.do("pointermove"); Q2.do("change"); await S.run(60); } check("a mouse movement or a changed setting a minute keeps a place for good", Q1.on() && Q2.on() && W.busy());

// Two waiting: two places, no more.
S = site(4); for (let i = 1; i <= 4; i++) S.page({ who: "u" + i }); await S.run(1000); const W1 = S.page({ who: "w1" }), W2 = S.page({ who: "w2" }); await S.run(90);
check("two waiting: two places freed, not four", W1.on() && W2.on() && S.pages.slice(0, 4).filter(p => p.on()).length === 2);

// A made-up note moves nobody.
S = site(9); const F1 = S.page({ who: "u1" }); S.room = lobby(); const F2 = S.page({ id: "b", room: S.room }); await S.run(1000);
for (let i = 0; i < 30; i++){ S.notes[3] = Object.assign(S.notes[3] || {}, { t: S.t }); S.changed(); await S.run(20); }
check("a made-up note while there is room moves nobody", F1.on() && F2.on() && !F2.els && !F2.left);
check("a note is a time and an away tab's random id, nothing else", Object.values(S.notes).every(n => Object.keys(n).every(k => k === "t" || k === "by") && (!n.by || (Object.keys(n.by).sort().join() === "id,t" && /^w\w{1,12}$/.test(n.by.id)))));
S = site(12); for (let i = 1; i <= 12; i++) S.page({ who: "u" + i }); await S.run(1000); for (let i = 1; i <= 12; i++) S.page({ who: "w" + i }); await S.run(30); check("more than ten waiting share ten notes", Object.keys(S.notes).length <= 10 && Object.keys(S.notes).every(k => /^\d$/.test(k))); await S.run(1800, () => S.pages.slice(12).forEach(p => p.do("keydown")));
check("and all get in, one place freed for each", S.pages.slice(12).every(p => p.on()) && S.most === 12);
S = site(2, "old"); S.page({ who: "u1" }); S.page({ who: "u2" }); await S.run(1000); W = S.page({ who: "u3" }); await S.run(90); check("the rules in force today, which refuse the note its own path: it works there too", W.on() && S.pages.slice(0, 2).filter(p => p.on()).length === 1);

// In a lobby: asked first.
function full(o){ const s = site(2); s.room = lobby(o); s.b = s.page({ id: "b", room: s.room }); s.other = s.page({ who: "u9" }); return s; }
async function toAsk(s, each){ await s.run(1000, each || (() => {})); s.other.do("keydown"); s.w = s.page({ who: "w" }); for (let i = 0; i < 60 && !s.b.asking(); i++){ s.other.do("pointermove"); await s.run(1); } }
S = full(); await toAsk(S); check("full and waiting: the away player in a lobby is asked", S.b.asking() && /still\.title/.test(S.b.doc.title) && S.b.on());
await S.run(50); check("and has a minute", S.b.asking() && !S.b.left);
await S.run(25); check("then their place goes", S.b.left === 1 && !!S.b.freed() && /^still\.freed/.test(S.b.status) && S.b.doc.title === "Stamp the Word" && !S.b.on());
await S.run(20); check("to the person waiting", S.w.on() && S.most === 2);
check("the others keep the room", S.room && S.room.players.h && S.room.players.a && !S.room.players.b);
S.b.freed()._c[".still-yes"]._l.click(); await S.run(1); check("one tap goes back with the same code", S.b.rejoined === "ABC234");
S = full(); await toAsk(S); S.b.do("pointermove"); await S.run(2); check("a mouse movement answers it", !S.b.asking() && !S.b.left && S.b.on()); await S.run(120, () => S.other.do("keydown")); check("and it doesn't come back at once", !S.b.asking() && !S.b.left);
S = full(); await S.run(1000); S.other.do("keydown"); S.w = S.page({ who: "w" }); for (let i = 0; i < 40; i++){ S.other.do("keydown"); S.w.do("keydown"); S.b.do("input"); await S.run(30); } check("someone chatting is never asked", !S.b.els && !S.b.left && S.b.on());
S = full(); await toAsk(S); S.w.close(); S.other.do("keydown"); await S.run(4); check("the person waiting leaves: the question goes away", !S.b.asking() && !S.b.left && S.b.on());
S = full(); await toAsk(S); S.room.status = "starting"; await S.run(2); check("a game starting puts it away", !S.b.asking()); await S.run(900, () => { S.other.do("keydown"); S.w.do("keydown"); }); check("and a match is never touched", S.b.on() && !S.b.left && !S.b.asking());
S = full(); S.tab2 = null; S.b.browser = S.other.browser = "one"; S.b.close(); S.other.close(); S = site(2); S.room = lobby(); S.b = S.page({ id: "b", room: S.room, browser: "one" }); S.other = S.page({ who: "u9", browser: "one" }); await S.run(1000, () => S.other.do("pointermove")); S.w = S.page({ who: "w" }); await S.run(120, () => S.other.do("pointermove"));
check("busy in another of their tabs: not away", S.b.on() && !S.b.left && !S.b.asking());
S = site(1); S.room = { status: "lobby", hostId: "h", players: { h: { joinedAt: 1 }, x: { isBot: true, joinedAt: 2 }, y: { online: false, joinedAt: 3 } } }; S.b = S.page({ id: "h", room: S.room }); await S.run(1000); S.w = S.page({ who: "w" }); await S.run(120);
check("nobody left but bots: the room is removed, and it says so", S.room === null && /^still\.closed/.test(S.b.status) && S.b.freed()._c[".still-no"].hidden && S.w.on());
S = full(); S.b.leave = () => { delete S.room.players.b; S.room.players = { x: { isBot: true } }; S.room.hostId = "b"; }; await toAsk(S); await S.run(80);
check("handed a room in the moment of leaving it: an empty one is removed", S.room === null);

// One person, many tabs, one place.
S = site(9); const T1 = S.page({ who: "u1", browser: "one", game: false }); await S.run(20); T1.hide(true); await S.run(5); check("a hidden tab on its own stays connected", T1.on());
const T2 = S.page({ who: "u1", browser: "one", game: false }); await S.run(6); check("a second tab takes over the place", T2.on() && !T1.on() && S.open.size === 1);
const T3 = S.page({ who: "u2", browser: "one", game: false }); await S.run(6); check("another account in the same browser has its own", T3.on() && T2.on());
T2.hide(true); T1.hide(false); await S.run(6); check("back on the first tab: it has the place again", T1.on() && !T2.on());
T1.close(); await S.run(6); check("that tab closed: the other takes the place back", T2.on());
await S.run(1800); check("and keeps it for as long as there is room", T2.on());
S = site(1); const U1 = S.page({ who: "u1", browser: "one", game: false }); await S.run(5); U1.hide(true); const U2 = S.page({ who: "u1", browser: "one", game: false }); await S.run(25);
check("full: a person's own hidden tab gives its place to the one in front", U2.on() && !U1.on());

// ── a refused note, and rooms left behind ──
S = site(1); S.refuse = true; const R1 = S.page({ who: "u1" }); await S.run(1000); W = S.page({ who: "u2" }); await S.run(200, () => W.do("keydown"));
check("a page whose take-on is refused does nothing", R1.on() && !R1.probes && !R1.T.state().gaveWay && S.tries >= 1 && S.tries < 4);
{ const app = read("app-common.js"), a = app.indexOf("const RRG_HOSTED_KEY"), src = app.slice(a, app.indexOf("RRG.seatId = function(){")), DAY = 24 * 3600e3;
  const run = async (rooms, list, me, o) => { o = o || {}; const T = 1.8e12, gone = [], ls = { tp_rooms_hosted: JSON.stringify(list) };
    const c = vm.createContext({ URL, Object, JSON, Date: class extends Date { static now(){ return o.local || T; } }, setTimeout, localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; }, removeItem: k => { delete ls[k]; } },
      RRG: { _db: { ref: p => ({ toString: () => "https://db.test/" + p }) }, _auth: { currentUser: null } },
      fetch: async (u, q) => { if (u === "safe.js") return { headers: { get: () => o.noDate ? null : new Date(T).toUTCString() } }; const k = u.split("/").pop().replace(".json", ""); if (o.refuse) return { ok: false }; if (q && q.method === "DELETE"){ gone.push(k); delete rooms[k]; } return { ok: true, json: async () => rooms[k] || null }; } });
    vm.runInContext(src, c); await c.RRG.clearHostedRooms(); return { gone, list: JSON.parse(ls.tp_rooms_hosted || "{}"), T, c }; };
  const T = 1.8e12, P = (h, o) => ({ hostId: h, status: "lobby", chat: {}, players: o }), off = d => ({ online: false, offlineSince: T - d * DAY }), L = { AAAAAA: { id: "me", at: T - 3 * DAY } };
  check("a day with nobody in it: the host's next visit clears the room", (await run({ AAAAAA: P("me", { me: off(2), x: off(1.5), b: { isBot: true, online: true } }) }, L)).gone.join() === "AAAAAA");
  for (const [n, rooms, list, o] of [
    ["somebody was there within the day", { AAAAAA: P("me", { me: off(2), x: off(0.5) }) }, L],
    ["somebody is there now", { AAAAAA: P("me", { me: off(2), x: { online: true } }) }, L],
    ["somebody else hosts it now", { AAAAAA: P("x", { me: off(2), x: off(2) }) }, L],
    ["it was hosted today", { AAAAAA: P("me", { me: off(2) }) }, { AAAAAA: { id: "me", at: T - 0.5 * DAY } }],
    ["a seat with no time on it", { AAAAAA: P("me", { me: off(2), x: { online: false } }) }, L],
    ["the site's own time isn't known", { AAAAAA: P("me", { me: off(2) }) }, L, { noDate: 1 }],
    ["a room this device never hosted", { BBBBBB: P("me", { me: off(9) }) }, L]]) check("kept: " + n, (await run(rooms, list, 0, o)).gone.length === 0);
  check("a device clock that is wrong by a year changes nothing", (await run({ AAAAAA: P("me", { me: off(0.2) }) }, { AAAAAA: { id: "me", at: T } }, 0, { local: T + 365 * DAY })).gone.length === 0);
  check("a refused look is tried again another day", !!(await run({}, L, 0, { refuse: 1 })).list.AAAAAA);
  check("cleared or gone: off the list", !(await run({}, L)).list.AAAAAA && !(await run({ AAAAAA: P("me", { me: off(2) }) }, L)).list.AAAAAA);
  GAMES.forEach(f => check(f + ": remembers the rooms it hosts", /if \(mpState\.isHost && !mpState\.alone\) RRG\.hostedRoom\(mpState\.roomCode, mpState\.playerId\);/.test(read(f)))); check("impostor.html: remembers the rooms it hosts", /RRG\.hostedRoom\(impState\.code, impState\.playerId\)/.test(read("impostor.html")));
}

// ── 4 · what counts as activity ──
const conn = connSrc, evs = (conn.match(/\["pointerdown"[^\]]*\]/) || [""])[0];
check("typing and changing a setting count", /"keydown"/.test(evs) && /"input"/.test(evs) && /"change"/.test(evs) && /"touchmove"/.test(evs));
check("a list scrolling by itself doesn't", !/"scroll"/.test(evs) && /isTrusted === false/.test(conn));

// ── 5 · words ──
const app = read("app-common.js"), used = [...new Set(read("still-here.js").match(/"still\.\w+"/g))].map(x => x.slice(7, -1));
check("words found: " + used.join(" "), used.length >= 9);
used.forEach(k => { const m = app.match(new RegExp('"still\\.' + k + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); check("still." + k + " has English and Korean", !!m && /[가-힣]/.test(m[2])); });
console.log("check-v21100: " + (fail ? fail + " failed, " : "") + pass + " passed");
process.exit(fail ? 1 : 0);
})();
