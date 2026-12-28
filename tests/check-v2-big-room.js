// check-v2-big-room — rooms of up to thirty in Fast & Victorious and Stamp the Word (28 Dec 2026).
// Fails if:
//  1 the way back to ten isn't one number any more: a page with its own limit, or TPBig used where ten are in a room
//  2 a room of up to ten hears, sends or shows anything else than before (pace, cast, teams, open seats, results)
//  3 three to six teams come out uneven, change places by themselves, or count another way than by the average
//  4 more than eight cars, ten on the podium or ten in the hall are ever asked of a device, or I am not among them
//  5 the road's cast changes by more than one at a time, or a lane is given twice
//  6 a team's colour, name or shape is missing somewhere, in one of the languages
// node tests/check-v2-big-room.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const app = read("app-common.js"), most = g => +new RegExp("\\n    " + g + ":\\s+\\{ fewest: \\d+, most: (\\d+) \\}").exec(read("leave-seat.js"))[1], SEATS = most("stamp");
const B = (() => { const m = { exports: {} }; new Function("module", read("big-room.js"))(m); return m.exports.TPBig; })(), fv = read("fast-victorious.html"), st = read("stamp.html"), css = read("teams.css");
const T = (() => { const m = { exports: {} }; new Function("module", "RRG", "escapeHTML", read("teams.js"))(m, { t: (k, v) => k + (v ? JSON.stringify(v) : "") }, String); return m.exports.TPTeams; })();
const seats = (n, over) => { const p = {}; for (let i = 0; i < n; i++) p["p" + String(i).padStart(2, "0")] = Object.assign({ name: "N" + i, joinedAt: i + 1, online: true }, over ? over(i) : {}); return p; };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ── 1 · one number ──
for (const [n, s] of [["Fast & Victorious", fv], ["Stamp the Word", st]]){
  check(n + ": the limit is the table's (leave-seat.js)", /const MP_MAX_PLAYERS = TPSeat\.ROOMS\.(showdown|stamp)\.most;/.test(s) && (s.match(/MP_MAX_PLAYERS = /g) || []).length === 1);
  check(n + ": big-room.js comes before what asks it", s.indexOf('src="big-room.js') > 0 && s.indexOf('src="big-room.js') < s.indexOf('src="teams.js') && s.indexOf('src="big-room.js') < s.indexOf("const MP_MAX_PLAYERS"));
  check(n + ": 'the room is full' says the number", !/roomFull"\)/.test(s) && /\{max\} players/.test((app.match(/"sd\.roomFull":.*/) || [""])[0]));
  check(n + ": the computer's players fill a room to ten only", (s.match(/Math\.min\(TPBig\.SMALL, MP_MAX_PLAYERS\)/g) || []).length === 2);
}
check("Impostor and Origin together stay at ten", most("impostor") === 10 && most("origin") === 10);
check("both games take the same, ten to thirty: 10 and 10 is the way back", most("showdown") === SEATS && SEATS >= 10 && SEATS <= 30);

// ── 2 · up to ten nothing changes ──
for (let n = 1; n <= 10; n++){ const r = { players: seats(n) }; check(n + " in the room: not a big one, told every 0.7 s", !B.big(r) && B.pace(r) === 700); }
{ const rows = Array.from({ length: 10 }, (_, i) => ({ id: "a" + i, p: i / 10, me: i === 3 })), d = { rows, groups: [], newOrder: rows };
  check("ten racers, ten cars, ten on the podium", B.cast(rows, 8, "").length === 8 && B.few(rows, 10).length === 10 && B.stage(d, "a3") === d && !d.big);
  const w = { window: {}, document: undefined }; const src = read("lobby.js"); const f = new Function("t", src.slice(src.indexOf("function openSeatsHTML"), src.indexOf("// ── A pop-over opens")) + "return openSeatsHTML;")(k => k), count = h => (h.match(/<li/g) || []).length;
  for (let n = 1; n <= 10; n++) check(n + " in a room for ten: the open seats as ever", count(f(n, 10)) === 10 - n);
  check("a room for thirty draws no wall of empty seats", count(f(3, 30)) === 7 && count(f(10, 30)) === 1 && count(f(29, 30)) === 1 && count(f(30, 30)) === 0); }
check("the paces grow with the room and stay under two seconds", B.pace({ players: seats(11) }) > 700 && B.pace({ players: seats(20) }) === 1400 && B.pace({ players: seats(30) }) <= 2000);
check("both games keep that pace", /TPBig\.pace\(/.test(fv) && /TPBig\.pace\(/.test(st));

// ── 3 · teams ──
for (const n of [11, 14, 15, 20, 21, 26, 27, 30]) check(n + " people: " + T.suits(n) + " teams of four to seven", (() => { const k = T.suits(n); return k >= 2 && k <= 6 && n / k >= 4 && n / k <= 7.01; })());
for (const [n, k] of [[11, 2], [12, 3], [17, 4], [23, 5], [30, 5], [30, 6], [30, 2], [7, 3]]){
  const acc = {}, r = { teams: true, teamsN: k > 2 ? k : undefined, status: "lobby", players: seats(n) }; Object.keys(r.players).forEach((id, i) => { if (i % 4) acc[id] = { s: 20 + (i * 37) % 80, n: 1 }; }); r.session = { acc };
  let worst = 0; for (let x = 0; x < 6; x++){ const d = T.deal(r, rnd), size = {}, sum = {}, mid = Object.values(acc).reduce((a, b) => a + b.s, 0) / Object.keys(acc).length; Object.keys(d).forEach(id => { size[d[id]] = (size[d[id]] || 0) + 1; sum[d[id]] = (sum[d[id]] || 0) + (acc[id] ? acc[id].s : mid); });
    const s = Object.values(size); check(n + " in " + k + ": everybody has one, sizes differ by one at most", Object.keys(d).length === n && s.length === k && Math.max(...s) - Math.min(...s) <= 1);
    const m = Object.keys(size).map(t => sum[t] / size[t]); worst = Math.max(worst, Math.max(...m) - Math.min(...m)); }
  check(n + " in " + k + ": as strong as each other (" + worst.toFixed(1) + " apart)", worst <= (n / k < 3 ? 16 : 7)); }
{ const r = { teams: true, teamsN: 5, status: "lobby", players: seats(12, i => ({ team: i % 5 + 1 })) }; r.players.z = { joinedAt: 99, online: true };
  check("whoever comes later joins the smallest team", T.need(r).z === 3 && Object.keys(T.need(r)).length === 1);
  const q = { teams: true, teamsN: 4, status: "starting", players: seats(12, i => ({ team: i % 3 + 1 })) }, moved = T.need(q); check("an empty team gets one from the largest as the round starts", eq(Object.values(moved), [4]) && Object.keys(moved)[0] === "p09");
  check("nobody is moved while results are up", eq(T.need(Object.assign({}, q, { status: "finished" })), {}));
  check("a number no team has counts as none", T.of({ teams: true, teamsN: 3, players: { a: { team: 5 } } }, "a") === 0 && T.of({ teams: true, players: { a: { team: 3 } } }, "a") === 0); }
{ const r = { teams: true, teamsN: 4, status: "playing", round: 1, matchRound: 1, players: seats(13, i => ({ team: i % 4 + 1 })) }, pts = { 1: 90, 2: 70, 3: 90, 4: 50 }, e = Object.keys(r.players).map(id => ({ playerId: id, pct: pts[r.players[id].team], correct: 5 }));
  r.session = T.award({ players: {} }, r, e, null); const s = T.round(r);
  check("the average counts, not how many are in a team", s.a === 90 && s.b === 70 && s.c === 90 && s.d === 50);
  check("two level at the top share it", s.win === 0 && eq(T.tops(s), [1, 3]) && T.won(s, 1) && T.won(s, 3) && !T.won(s, 2) && eq(T.table(s).map(x => x.place), [1, 1, 3, 4]));
  r.status = "finished"; const rows = Object.keys(r.players).map(id => ({ id })), p = T.podium(r, rows); check("they share the step, the fourth is told beside it", p.groups.length === 2 && p.groups[0].team === T.EVERYBODY && p.groups[0].rows.length === 7 && p.groups[1].place === 3 && p.rest[0].team === 4);
  e.forEach(x => { x.pct = 40 + r.players[x.playerId].team; }); r.status = "playing"; r.round = 2; r.matchRound = 2; r.session = T.award(r.session, r, e, null); check("the match is the average of its rounds", T.match(r).rounds === 2 && Math.abs(T.match(r).b - (70 + 42) / 2) < 1e-9 && T.match(r).win === 3);
  check("nobody gets points of their own in teams", eq(r.session.players, {})); }
check("a room that got smaller can always go back to two teams; three and more want two in each", (() => { const m = /for \(var i = 2; i <= MOST; i\+\+\) h \+= .*?" aria-pressed="' \+ \(i === k\) \+ '"' \+ \((.+?) \? " disabled" : ""\)/.exec(read("teams.js")); if (!m) return false;
  const off = new Function("i", "n", "k", "return " + m[1]); return [2, 3, 5, 12].every(n => !off(2, n, 5)) && off(3, 5, 5) && !off(3, 6, 5) && off(6, 11, 5) && !off(5, 3, 5); })());
check("a draw's mark isn't a team's number", T.EVERYBODY > T.MOST && !/tm-3 \.podium-names\{ background:#FFFDF4/.test(css) && /data-team="9"/.test(read("podium3d.css")));

// ── 4 · what is asked of a device ──
{ const people = Array.from({ length: 30 }, (_, i) => ({ id: "x" + i, team: i % 5 + 1, me: i === 27 })), f = B.few(people, 8, p => p.team), n = {}; f.forEach(p => { n[p.team] = (n[p.team] || 0) + 1; });
  check("eight for the road: me and some of every team", f.length === 8 && f.some(p => p.me) && Object.keys(n).length === 5 && Math.max(...Object.values(n)) <= 2);
  for (const k of [0, 2, 3, 5]) for (const mine of [0, 13, 29]){
    const rows = people.map((p, i) => ({ id: p.id, newRank: i + 1, oldRank: 30 - i, gained: 1 })), of = i => i % (k || 1), groups = k ? [0, 1, 2].filter(g => g < k).map(g => ({ place: g + 1, team: g + 1, rows: rows.filter((r, i) => of(i) === g) })) : rows.map((r, i) => ({ place: i + 1, rows: [r] }));
    const d = B.stage({ rows, groups, newOrder: rows.slice(), oldOrder: rows.slice().reverse(), landings: rows.slice(), teams: k ? {} : undefined }, "x" + mine), on = d.groups.reduce((a, g) => a.concat(g.rows), []);
    check(k + " teams, me the " + mine + ".: ten on the podium at most, and I am there or my team is", on.length <= 10 && on.length === d.cast.length && new Set(on.map(r => r.id)).size === on.length && (on.some(r => r.id === "x" + mine)));
    check(k + " teams, me the " + mine + ".: the board is the first three and me", d.rows.length <= 4 && d.rows.some(r => r.id === "x" + mine) && d.everybody.length === 30); } }
check("the hall and the start line ask too", /TPBig\.few\(mpPlayerEntries\(room\)/.test(st) && /rrgCast\(racers\.map/.test(fv) && /plan\.cast \|\| plan\.rows/.test(read("podium3d.js")));

// ── 5 · the road's cast ──
{ const src = read("race-bar.js"), cut = src.slice(src.indexOf("const RB_CAST"), src.indexOf("/* Everybody, as small faces")); let now = 0;
  const c = { TPBig: B, window: {}, mpState: { room: { status: "playing" } }, performance: { now: () => now }, rrgRaceKey: () => "r1" }; vm.createContext(c); vm.runInContext(cut + ";this.go = rrgCast;", c);
  const run = Array.from({ length: 30 }, (_, i) => ({ id: "x" + i, p: 0, me: i === 4, team: i % 5 + 1, v: .3 + rnd() * .7 })); let was = null, most = 0, twice = 0, swaps = 0, last = -9999, soon = 0;
  for (now = 0; now < 90000; now += 500){ run.forEach(r => { r.p = Math.min(1, r.p + r.v / 120 * rnd()); }); const cast = c.go(run), ids = cast.map(r => r.id);
    if (new Set(cast.map(r => r.slot)).size !== 8 || ids.length !== 8 || !ids.includes("x4")) twice++;
    if (was){ const came = ids.filter(id => !was.includes(id)).length; most = Math.max(most, came); if (came){ swaps++; if (now - last < 1200) soon++; last = now; } } was = ids; }
  check("always eight, me among them, a lane each", twice === 0); check("one at a time, never within a second (" + swaps + " in a race)", most === 1 && soon === 0 && swaps > 3);
  const me = run[4], near = run.slice().sort((a, b) => Math.abs(a.p - me.p) - Math.abs(b.p - me.p)).slice(0, 5).map(r => r.id); check("and the nearest are on it", near.filter(id => was.includes(id)).length >= 4); }

// ── 6 · colours, names, shapes ──
const names = ["blue", "gold", "green", "red", "purple", "pink"];
names.forEach((n, i) => { const k = i + 1, m = app.match(new RegExp('"tm\\.' + n + '":\\s*\\{ en: "([^"]+) team", ko: "([^"]+ 팀)"')), c = app.match(new RegExp('"tm\\.chatMany' + k + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"'));
  check("team " + k + " has its names and its line in the chat", !!m && !!c && c[1].includes(m[1] + " team") && c[2].includes(m[2]));
  check("team " + k + " has its colour everywhere it stands", new RegExp("\\.tm-" + k + "\\{ --tm:").test(css) && new RegExp('data-team="' + k + '"').test(read("podium3d.css")) && new RegExp("[{ ]" + k + ": \\['#").test(read("stamp-hall.js")) && new RegExp("img\\.t" + k + "\\{").test(read("race3d.js")));
  if (k > 1) check("team " + k + " has a shape", new RegExp("\\.tm-mk\\.tm-" + k + "\\{ clip-path").test(css)); });
{ const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  for (const m of read("podium3d.css").matchAll(/data-team="(\d)"\]\{ background:(?:var\([^,]+, )?(#\w{6})\)?; color:(#\w{3,6})/g)) check("team " + m[1] + "'s name reads on its colour", con(m[2], m[3].length === 4 ? "#" + m[3].slice(1).split("").map(x => x + x).join("") : m[3]) >= 4.5); }

{ // the end of a Stamp round: every "I'm in" draws everybody's page again, and no drawing may say it a second time
  const st = read("stamp.html"), i = st.indexOf("\nfunction stWriteFinal("), code = st.slice(i, st.indexOf("\n}", i) + 2); let now = 1e6, sets = 0, told = 0, late = [];
  const me = {}, c = { mpState: { playerId: "me", room: { round: 1, players: { me } }, roomRef: { child: () => ({ set: () => { sets++; return Promise.resolve(); } }) } }, stPlay: {}, Date: { now: () => now }, Math, stWriteProgress: () => { told++; }, setTimeout: f => late.push(f) };
  vm.createContext(c); vm.runInContext(code, c); const run = () => { c.stWriteFinal(); late.splice(0).forEach(f => f()); };
  for (let k = 0; k < 30; k++) run(); check("thirty drawings, one write", sets === 1 && told === 1);
  now += 1000; run(); check("it didn't arrive: said once more", sets === 2); me.stFin = 1; now += 5000; run(); check("it arrived: silence", sets === 2);
  c.mpState.room.round = 2; run(); check("the next round says it anew", sets === 3); }

console.log(fail ? fail + " failed" : "check-v2-big-room: " + pass + " passed"); process.exit(fail ? 1 : 0);
