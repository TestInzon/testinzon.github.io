// check-v23310: two teams in Stamp the Word (the owner, 26 Dec 2026: "can we put team mode in stamp as well?"), on the
// rules Fast & Victorious has (teams.js; tests/check-v21380.js, check-v22480.js). Runs the page's own functions: the sums
// after a round, the results, the podium, the menu, and who sits where in the hall.      node tests/check-v23310.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } }, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const st = read("stamp.html"), fv = read("fast-victorious.html"), app = read("app-common.js"), css = read("teams.css");
const fn = (name, s = st) => { const i = s.search(new RegExp("\\n(async )?function " + name + "\\(")); return i < 0 ? "" : s.slice(i, s.indexOf("\n}", i) + 2); };
const words = lang => (k, v) => { const m = app.match(new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "((?:[^"\\\\]|\\\\.)*)", ko: "([^"]*)"')); let s = m ? m[lang === "ko" ? 2 : 1] : "??" + k; Object.keys(v || {}).forEach(x => s = s.split("{" + x + "}").join(v[x])); return s; };
const say = { t: words("en") }, chat = [], page = { RRG: { t: (k, v) => say.t(k, v), recapMs: 10500, podiumAt: () => ({ 1: 5000 }), ic: () => "", badge: () => "" }, escapeHTML: String, chatPushEventT: (k, v) => chat.push([k, v]) };
const TPLate = (() => { const m = { exports: {} }; new Function("module", read("late.js"))(m); return m.exports.TPLate; })();
const load = unit => { const m = { exports: { TPLate } }; new Function("module", "RRG", "escapeHTML", "chatPushEventT", read("teams.js").replace('if (typeof document !== "undefined") wire();', ""))(m, page.RRG, String, page.chatPushEventT); if (unit !== undefined) m.exports.TPTeams.unit = unit; return m.exports.TPTeams; };
page.TPBig = (() => { const m = { exports: {} }; new Function("module", read("big-room.js"))(m); return m.exports.TPBig; })();   // as it is for ten or fewer: nothing changes
const T = load(""), S = require(path.join(root, "stamp-titles.js")).TPStampTitles;
// a, b, c in Blue; d and e in Gold; e a computer player
const room = (pts, over) => { const players = {}; "abcde".split("").forEach((id, i) => players[id] = { name: "Name" + id.toUpperCase(), joinedAt: i + 1, online: true, team: i < 3 ? 1 : 2, stRound: pts[i], stWords: Math.round(pts[i] / 10), stVerse: 2, stF: "1.0.4.0", isBot: id === "e" || null }); return Object.assign({ teams: true, status: "playing", players, round: 1, matchRound: 1, settings: { roundsTotal: 3 }, passage: { ver: "niv2011" }, stampRound: { start: 0, verses: [{}, {}, {}] } }, over || {}); };
async function bank(r){ let wrote = null; const c = Object.assign({}, page, { TPTeams: T, TPLate, TPStampTitles: S, mpServerNow: () => 1000, TPLive: { known: () => true }, TPReady: { stamp: () => ({ beatEndsAt: 1 }) }, stRoomSettings: x => x.settings, stNextStart: () => 0,
    mpState: { roomCode: "R", room: r, roomRef: { child: () => ({ transaction: async f => ({ committed: f("playing") !== undefined }) }), update: async u => { wrote = u; } } } });
  vm.createContext(c); vm.runInContext(fn("stBankWrite") + fn("stBankRound") + "\nthis.f = stBankRound;", c); await c.f(r); return wrote; }
const next = (r, u, over) => { const q = JSON.parse(JSON.stringify(r)); Object.assign(q, { totals: u.totals, roundScores: u.roundScores, session: u.session, stBadges: u.stBadges, beatEndsAt: 5 }, over); return q; };
const view = (r, me = "a") => { const els = {}, $ = id => els[id] || (els[id] = { h: "", cls: new Set(), get textContent(){ return this.h; }, set textContent(v){ this.h = String(v); }, get innerHTML(){ return this.h; }, set innerHTML(v){ this.h = v; }, classList: { add(){}, remove(){}, toggle(c, on){ on ? $(id).cls.add(c) : $(id).cls.delete(c); } } });
  const c = Object.assign({}, page, { $, document: { querySelector: () => $("table") }, TPTeams: T, TPLate, StampCine: undefined, stBadges: { line: () => "" }, stBadgeOf: (x, id) => ((x.stBadges || {}).by || {})[id] || "", stRecap: {}, mpState: { playerId: me, roomCode: "R" }, mpServerNow: () => 1e6, mpCanManage: () => true, stNum: String, avatarHTML: () => "", acctAddButtonHTML: () => "", stRoomSettings: x => Object.assign({}, x.settings), stRoundName: (s, x) => "Round " + x, TPReady: { span: () => ({ startAt: 0 }) },
    mpPlayerEntries: x => Object.keys(x.players).map(id => Object.assign({ playerId: id }, x.players[id])) });
  vm.createContext(c); vm.runInContext(["stRenderScoreboard", "stRecapData", "stRecapBannerHeld"].map(n => fn(n)).join("\n") + "\nthis.r = stRenderScoreboard; this.d = stRecapData;", c); return { els, board(x){ c.r(x); return els; }, data: x => c.d(x) }; };
(async () => {
  // ── the sums ──
  const r1 = room([300, 200, 100, 240, 220]), u1 = await bank(r1);
  check("a round is the average of each team's points, so three and two are fair", eq(u1.session.teams.r.r1, { a: 200, b: 230 }), u1.session);
  check("how strong everybody is goes by the round's best, for even teams", eq(Object.keys(u1.session.acc).map(k => Math.round(u1.session.acc[k].s)), [100, 67, 33, 80, 73]));
  check("one badge, the same for everybody, computer players too", new Set(Object.values(u1.stBadges.by)).size === 1 && Object.keys(u1.stBadges.by).length === 5 && ["voice", "stones", "cord"].includes(u1.stBadges.by.a));
  check("only the room's own places are written to", Object.keys(u1).every(k => ["totals", "roundScores", "stNext", "stampRound", "claims", "beatEndsAt", "recapEndsAt", "session", "stBadges"].includes(k)), Object.keys(u1));
  check("the chat says the round's score, no name in it", chat.length === 2 && chat[1][0] === "tm.chatGold" && !/Name/.test(JSON.stringify(chat)) && chat[1][1].a === "230", chat);
  const alone = await bank(Object.assign(room([300, 200, 100, 240, 220]), { teams: undefined })); check("without teams everybody has their own badge and no team score is kept", !alone.session.teams && Object.values(alone.stBadges.by).every(k => !["voice", "stones", "cord"].includes(k)) && !!alone.session.acc.a);
  // ── between rounds ──
  for (const lang of ["en", "ko"]){ say.t = words(lang); const q = next(r1, u1, { status: "scoreboard" }), e = view(q).board(q), said = e.winnerBanner.h + e.leaderboardBody.h;
    check(lang + ": the line names the team and the averages, nobody else (" + said + ")", /230/.test(said) && /200/.test(said) && !/Name|\?\?/.test(said) && said.includes(say.t("tm.gold")) && e.winnerBanner.cls.has("tm-2") && e.table.hidden === true);
    check(lang + ": the box says it too, without a percent sign", /230/.test(T.boxHTML(q, 1)) && !/\d%</.test(T.boxHTML(q, 1).replace(/style="[^"]*"/g, ""))); }
  say.t = words("en");
  { const F = load(), q = { teams: true, round: 1, matchRound: 1, players: r1.players, session: { teams: { from: 1, r: { r1: { a: 80, b: 90 } } } } }; check("Fast & Victorious keeps its percent", />80%<|80%/.test(F.scoreHTML(F.round(q), 1)) && F.roundLine(q, []) === "Gold team wins the round, 90% to 80%", F.roundLine(q, [])); }
  // ── the end ──
  const late = (a, b) => { const q = next(r1, u1, { round: 2, matchRound: 2, status: "finished", settings: { roundsTotal: 2 } }); q.session.teams.r = { r1: { a: 200, b: 230 }, r2: { a, b } }; return q; };
  { const d = view().data(late(300, 210)); check("the match goes to the better average of its rounds, a whole team on each step", d.teams.win === 1 && eq(d.groups.map(g => [g.place, g.team, g.rows.map(x => x.id).join("")]), [[1, 1, "abc"], [2, 2, "de"]]) && d.groups[0].total === "250 points on average", d.groups.map(g => g.total));
    check("one badge for all, none beside a name", !!d.one && d.rows.every(x => x.titleKey === "")); }
  { const q = late(240, 210), d = view().data(q), e = view(q).board(q); check("level: a true draw, everybody on one step", d.teams.win === 0 && d.groups.length === 1 && d.groups[0].rows.length === 5 && e.winnerBanner.h === "The match is a draw!" && e.winnerBanner.cls.has("tm-0")); }
  { const q = late(300, 210); delete q.players.a; delete q.players.b; delete q.players.c; const d = view(null, "d").data(q); check("a team that has gone isn't crowned over those who stayed", d.teams.win === 0 && d.teams.together === true && d.groups.length === 1); }
  { const q = room([300, 200, 100, 0, 0]); delete q.players.d; delete q.players.e; const u = await bank(q), x = next(q, u, { status: "scoreboard" }), e = view(x).board(x); check("a whole team left in a round: no winner and no name", !u.session.teams && !/Name|\d/.test(e.winnerBanner.h) && e.winnerBanner.h.length > 5 && e.leaderboardBody.h === "", e.winnerBanner.h); }
  check("a win is the whole team's; a best is one's own points", /won: tm \? TPTeams\.won\(tm, TPTeams\.of\(room, mpState\.playerId\)\)/.test(fn("stRoomMatchEnd")) && T.won({ a: 5, b: 3, win: 1 }, 1) && !T.won({ a: 5, b: 3, win: 1 }, 2) && !T.won({ a: 5, b: 5, win: 0 }, 1) && /points: pts/.test(fn("stRoomMatchEnd")));
  // ── nobody's own number, nobody singled out ──
  check("the seats, the board in the lobby, the first stamp and the pointers know of teams", /else if \(united\)\{ state = ""; \}/.test(st) && /const any = !TPTeams\.on\(room\) &&/.test(fn("mpRenderSessionBoard")) && /RRG\.t\("tm\.first"/.test(fn("stWatchClaims")) && /united: function\(room\)\{ return TPTeams\.live\(room\); \}/.test(st) && /TPTeams\.live\(room\) \? TPTeams\.of\(room, p\.playerId\) : 0/.test(fn("stRaceRows")));
  { const c = {}; vm.createContext(c); vm.runInContext(fn("mpMenuActions") + "\nthis.f = mpMenuActions;", c); const q = Object.assign(room([0, 0, 0, 0, 0]), { status: "lobby", hostId: "a" }); q.players.b.isCoHost = true;
    const can = (me, id) => c.f(q, me, id, false).includes("moveTeam"); check("the host and a co-host can move anybody, a computer player too, and only in the lobby", can("a", "c") && can("b", "e") && !can("c", "d") && !(q.status = "playing", can("a", "c")) && !(q.status = "lobby", q.teams = null, can("a", "c"))); }
  check("nobody is moved while the results are up", eq(T.need(Object.assign(room([1, 1, 1, 1, 1]), { status: "scoreboard", players: { a: { team: 1, joinedAt: 1 }, b: { team: 1, joinedAt: 2 } } })), {}));
  // ── one copy, both pages ──
  check("both pages have the same lobby parts, and the code for them once", [fv, st].every(s => ["teamBar", "teamMine", "teamSwitchBtn", "teamDealBtn", "teamNote", "lobbyTeams", "teamLine", "recapTeams"].every(id => (s.match(new RegExp('id="' + id + '"', "g")) || []).length === 1) && !/teamDealBtn"\)\.addEventListener/.test(s)) && /TPTeams\.unit = ""/.test(st));
  check("a team's colour in both games", /:is\(\.fv-page, \.stamp-page, \.where-page\) \.winner-banner\.tm-1/.test(css) && !/body\.fv-page \./.test(css));
  // ── the hall ──
  const src = read("stamp-cine3d.js"), i = src.indexOf("export function seating("), seat = new Function("IDS", src.slice(i, src.indexOf("\n}", i) + 2).replace("export ", "") + "\nreturn seating;")(["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "wallaby", "magpie"]);
  const people = (n, me) => Array.from({ length: n }, (_, k) => ({ id: "p" + k, name: "N" + k, avatarId: ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "wallaby", "magpie"][k], me: k === me, team: k % 2 ? 2 : 1 }));
  let odd = []; [2, 3, 5, 7, 10].forEach(n => [0, 1].forEach(me => [true, false].forEach(tall => { const s = seat(people(n, me), tall).seats, mine = s.filter(x => x.team), b = mine.filter(x => x.team === 1 && !x.me).map(x => x.x), g = mine.filter(x => x.team === 2 && !x.me).map(x => x.x);
    if (!s[0].me || mine.length !== n || new Set(s.map(x => x.id)).size !== s.length || (b.length && g.length && Math.max(...b) > Math.min(...g) + 2.5) || (b.length && g.length && b.reduce((p, q) => p + q, 0) / b.length >= g.reduce((p, q) => p + q, 0) / g.length)) odd.push([n, me, tall]); })));
  check("in the hall a team sits together, Blue on the left and Gold on the right, me in front", !odd.length, odd);
  check("without teams everybody sits as before", eq(seat(people(5, 2).map(p => Object.assign(p, { team: 0 })), true).seats.slice(0, 5).map(s => s.id), ["p2", "p0", "p1", "p3", "p4"]));
  console.log(`check-v23310: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
