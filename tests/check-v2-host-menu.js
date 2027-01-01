// check-v2-host-menu: the host menu, and closing a game for everybody (host-menu.js).
// The owner, 26 Dec 2026: "allow to give hosts / cohost while in the lobby between rounds. and also to
// close the whole game itself (not just a leave button that leaves the lobby and game open)".
// Runs the site's own host-menu.js and leave-seat.js's over(), and fails if:
//   · one of the three games lacks the button in its lobby, on its results or beside a Leave
//   · somewhere a room that is being closed still takes people in
//   · closing goes through the open line (where a write waits and lands in the next match), or is no request at all
//   · a co-host can't close, or somebody who runs nothing can
//   · closing leaves the room standing though the rules let it go, or touches somebody else's room
//   · the words of Leave and Close don't say who goes, or only in one language
//   · in Impostor the menu looks at more of a round than its phase
// node tests/check-v2-host-menu.js   (tests/host-menu.mjs presses all of it in a browser)
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const src = read("host-menu.js"), app = read("app-common.js"), G = ["fast-victorious.html", "stamp.html", "impostor.html"], pages = {}; G.forEach(g => { pages[g] = read(g); });
const dict = vm.runInNewContext("({" + app.split("\n").filter(l => /^  "(host|sd|imp|still|common|shell)\.[\w.]+":\s+\{ en: .*\},?( \/\/.*)?$/.test(l)).join("\n") + "})");

// ── The same three places in every game ──
for (const g of G){ const s = pages[g];
  check(g + ": the button in the lobby's title", /class="lv3-title">(?:(?!<\/div>)[\s\S])*data-host-open="lobby"/.test(s));
  check(g + ": the button on the results", /id="hostSpot"><button[^>]*data-host-open="results"/.test(s));
  check(g + ": beside every Leave question, the whole game", (s.match(/<div class="confirm-box[^"]*" id="(pgLeaveConfirm|leaveGameConfirm|impRoundLeaveAsk)"(?:(?!<\/div>)[\s\S])*data-host-close/g) || []).length === 2);
  check(g + ": each of them asks host-menu.js for its words", (s.match(/TPHost\.ask\(\$\("/g) || []).length === 2);
  check(g + ": a room that closes is let go of before it is drawn", s.indexOf("TPHost.closed(room)") > 0 && s.indexOf("TPHost.closed(room)") < s.indexOf("TPLive.take(room)"));
  check(g + ": sets it up, after each drawing it looks again", /TPHost\.setup\(\{/.test(s) && /TPHost\.tick\(\)/.test(s) && /host-menu\.css\?v=/.test(s) && /host-menu\.js\?v=/.test(s));
}
{ const s = pages["impostor.html"], set = s.slice(s.indexOf("TPHost.setup({"), s.indexOf("(function impWire(){"));
  check("Impostor: of a round only its phase is known here", !/myReveal|impostorId|role|word|deal|ghost/i.test(set.replace(/\/\/.*/g, "").replace(/words/g, "")) && !/myReveal|impostorId|\.role\b|\bdeal/i.test(src));
  check("Impostor: hands never change in the middle of a round", /function impHandsFree\(room\)\{ return !!room && \(room\.status === "lobby" \|\| \(room\.status === "playing" && \(room\.imp \|\| \{\}\)\.phase === "results"\)\); \}/.test(s) && /!impHandsFree\(room\)\) return;/.test(s)); }

// ── Nobody goes into a room that is over ──
const over = vm.runInNewContext("(function(){ var window = {}; " + read("leave-seat.js").match(/  var QUIET_MS = [\s\S]*?function over\(room\)\{[^\n]*\}/)[0] + "\nreturn over; })()");
check("over: gone, closed, being closed", over(null) && over({ status: "closed" }) && over({ status: "lobby", closing: { by: "a" } }) && !over({ status: "lobby" }) && !over({ status: "playing" }));
fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== "teams.js" && f !== "impostor-cine.js")   /* those two only look at the room the page is in */
  .forEach(f => read(f).split("\n").forEach((l, i) => {
  if (/(room|again|verifyRoom|target)\.status === "closed"\)\s*(return|\{ (rrg|mpSet|imp))/i.test(l) && !/closing/.test(l)) check(f + ":" + (i + 1) + " asks TPSeat.over, so a room being closed counts as closed: " + l.trim().slice(0, 90), false); }));
["one-lobby.js", "still-here.js", "app-common.js", "origin.html"].concat(G).forEach(f => check(f + " asks TPSeat.over", /TPSeat\.over\(/.test(read(f))));

// ── The words ──
const keys = [...new Set((src.match(/"host\.\w+"/g) || []).map(k => k.slice(1, -1)))];
check("the words are there, in both languages", keys.length > 18 && keys.concat("sd.closeGame", "sd.hostClosed").every(k => dict[k] && dict[k].en && /[가-힣]/.test(dict[k].ko)));
keys.forEach(k => { const v = s => (s.match(/\{\w+\}/g) || []).sort().join(); check(k + ": the same names in both", v(dict[k].en) === v(dict[k].ko)); });
check("Close says that everybody goes, Leave that only you do", /[Ee]very/.test(dict["host.closeNote"].en) && /모두/.test(dict["host.closeNote"].ko) && ["host.leaveHost", "host.leaveCo"].every(k => /on your own/.test(dict[k].en) && /나만/.test(dict[k].ko)));
check("a round that is stopped isn't called closing the game", !/close/i.test(dict["sd.closeGame"].en + dict["sd.closeGameAsk"].en) && !/닫/.test(dict["sd.closeGame"].ko + dict["sd.closeGameAsk"].ko));

// ── Closing, run for real against a pretend database ──
const wait = ms => new Promise(r => setTimeout(r, ms));
const seatJs = read("leave-seat.js"), endJs = seatJs.slice(seatJs.indexOf("  function shut("), seatJs.indexOf("  // Hands may change in a lobby"));
const ending = look => new Function("TPSeat", "setTimeout", endJs + "\nreturn { shut: shut, sweep: sweep };")({ look }, (f, ms) => setTimeout(f, Math.min(ms, 5)));
function site(o){   // one page; the server refuses what the rules in force refuse
  const S = { room: o.room, asked: [], out: [], me: o.me }, el = () => ({ dataset: {}, hidden: true, style: {}, _c: {}, classList: { add(){}, contains: () => false }, setAttribute(){}, addEventListener(t, f){ this["on" + t] = f; }, contains: () => false, isConnected: false, focus(){}, appendChild(){}, getClientRects: () => [], getAttribute(){ return null; }, querySelectorAll: () => [], querySelector(q){ return this._c[q] || (this._c[q] = el()); } });
  const root = el(), doc = { createElement: () => root, body: { appendChild(){} }, addEventListener(){}, querySelectorAll: () => [], contains: () => true, activeElement: null, getElementById: () => null };
  const host = () => S.room && S.room.hostId === S.me, gone = () => { const h = S.room.players[S.room.hostId]; return !h || (h.online === false && Date.now() - h.offlineSince > 45000); };
  const look = async (p, m, b) => { m = m || "GET"; S.asked.push(m + " " + p + (b ? " " + Object.keys(b).join() : "")); await wait(1); if (o.down) return undefined; const r = S.room;
    if (m === "GET") return r === null ? null : /hostId$/.test(p) ? r.hostId : JSON.parse(JSON.stringify(r));
    if (!r){ return undefined; } if (m === "DELETE"){ if (!host() && r.status !== "closed") return undefined; S.room = null; return null; }
    if (b.status === "closed" && !host() && !gone()) return undefined; S.room = Object.assign({}, r, b); return b; };
  const w = { document: doc, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 5)), Promise, Date, JSON, Object, String, Array, RRG: { t: (k, p) => { const d = dict[k]; if (!d) throw new Error("no words " + k); return d.en.replace(/\{(\w+)\}/g, (_, x) => p[x]); }, user: null, clearGameInvitesForRoom(){}, toast: x => S.out.push(x) }, TPSeat: { look, ...ending(look), _heirOf: (r, me) => Object.keys(r.players).find(x => x !== me && !r.players[x].isBot) || null }, console };
  w.window = w; vm.runInNewContext(src, w); S.w = w; let inIt = JSON.parse(JSON.stringify(o.room));
  w.TPHost.setup({ room: () => inIt, me: () => S.me, code: () => inIt ? "ABCDEF" : "", now: Date.now, manage: () => !!inIt && (inIt.hostId === S.me || !!inIt.players[S.me].isCoHost), place: () => "lobby", hand: () => true, face: () => "", name: p => p.name, cohost(){}, give(){}, stay(){}, out: () => { inIt = null; }, fresh(){ S.fresh = true; } });
  S.end = async () => { w.TPHost.open("close"); if (!w.TPHost.isOpen()) return false; root.onclick({ target: { closest: () => ({ classList: { contains: () => false }, getAttribute: a => a === "data-hm" ? "closeYes" : null }) } }); await wait(60); return true; };
  return S; }
const rm = x => Object.assign({ hostId: "a", status: "lobby", players: { a: { name: "Ann", joinedAt: 1 }, b: { name: "Ben", joinedAt: 2, isCoHost: true }, c: { name: "Cat", joinedAt: 3 } } }, x);
(async () => {
  { const S = site({ room: rm(), me: "a" }); await S.end(); check("the host closes: marked first, then gone", S.room === null && /^PATCH rooms\/ABCDEF closing,status/.test(S.asked[0]) && S.asked[1] === "DELETE rooms/ABCDEF" && S.out.join() === dict["host.closedMe"].en); }
  { const S = site({ room: rm(), me: "b" }); await S.end(); check("a co-host closes: the mark alone, the host's page does the rest", !!S.room.closing && S.room.closing.by === "b" && S.room.status === "lobby" && S.out.length === 1 && !S.asked.some(x => /DELETE/.test(x)));
    const H = site({ room: S.room, me: "a" }); check("and it does", H.w.TPHost.closed(H.room) === true && H.out.join() === "Ben closed the game. Thanks for playing!"); await wait(30); check("the room is gone", H.room === null);
    const C = site({ room: S.room, me: "c" }); C.w.TPHost.closed(C.room); await wait(30); check("a player's page only goes", C.out.length === 1 && !C.asked.some(x => !/^GET/.test(x))); }
  { const S = site({ room: rm(), me: "c" }); check("somebody who runs nothing can't", await S.end() === false && !S.asked.length); }
  { const S = site({ room: rm(), me: "a", down: true }); await S.end(); check("no line: nobody is sent away", !S.out.length && S.w.TPHost.isOpen()); }
  { const r = rm(); r.players.a = { name: "Ann", online: false, offlineSince: Date.now() - 60000 }; const S = site({ room: r, me: "b" }); await S.end(); check("the host long away: the co-host's page clears it", S.room === null); }
  { const S = site({ room: rm(), me: "b" }), p = S.end(); await wait(4); S.room = rm({ hostId: "z", players: { z: { name: "New", online: false, offlineSince: 1 } } }); await p; await wait(30); check("the code is somebody else's room by now: left alone", !!S.room); }
  { const all = ["fast-victorious.html", "stamp.html", "impostor.html"].map(f => fs.readFileSync(path.join(root, f), "utf8")); check("why somebody is out of a room is said once, never under the code and in the pop-up too", all.every(s => !/SetStatus\((\w+)\);[^\n]*RRG\.toast\(\1\)/.test(s) && !/impLeaveLocal\(words\)/.test(s)));
    check("and a room that is over takes its code along", all.every(s => /TPHost\.gone\(words, was\)/.test(s)) && /sd\.hostClosed"\), mpState\.roomCode\)/.test(all[0]) && /sd\.hostClosed"\), mpState\.roomCode\)/.test(all[1]) && /impRoomOver\("sd\.hostClosed"\)/.test(all[2])); }
  { const S = site({ room: rm(), me: "c" }); check("no mark, nothing happens", S.w.TPHost.closed(S.room) === false && !S.out.length); }
  check("it never writes a room through the open line", !/roomRef|\.ref\(/.test(src));
  { const S = site({ room: rm(), me: "a" }), q = { textContent: "", getAttribute: () => "sd.leaveRoomAsk" }, c = { hidden: true }, box = { querySelector: s => /host-close/.test(s) ? c : q }, say = (me, r) => { const X = site({ room: r, me }); X.w.TPHost.ask(box, r); return q.textContent + "|" + c.hidden; };
    check("Leave for the host: who follows", say("a", rm()) === "Leave on your own? Ben becomes the host.|false"); check("for a co-host", /^Leave on your own\? The game goes on/.test(say("b", rm())) && !c.hidden); check("for a player: no closing there", /The game goes on without you\.\|true$/.test(say("c", rm())));
    check("Impostor's host in a round", /This round ends for everyone, and Ben/.test(say("a", rm({ status: "playing", imp: { phase: "clue" } })))); check("the last one", /it closes\.\|/.test(say("a", rm({ players: { a: { name: "Ann" } } })))); }
  { const css = require("fs").readFileSync(require("path").join(__dirname, "../host-menu.css"), "utf8"); check("on a phone the lobby's title ends before the Host menu button, whatever it says", /max-width:699px\)\{[^}]*has\(> \.hm-open:not\(\[hidden\]\)\) h2#mpLobbyTitle\{ padding-right:190px/.test(css) && /font-size:1\.25rem; padding-right:152px/.test(css)); }
  console.log("check-v2-host-menu: " + (fail ? fail + " failed, " : "all ") + pass + " passed"); process.exit(fail ? 1 : 0);
})();
