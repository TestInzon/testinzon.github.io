// tests/check-v2-where-teams.js · teams in "What's that verse again?" (the owner, 28 December 2026: "Teams in Whats that verse again"), as in the
// games: "Everything about teams is to be united", "Let's not highlight star players". Fails when the page no longer uses the games' own
// teams, when a team's score is anything but its people's average verse by verse, when somebody who went or came too late pulls it down,
// or when a person's points, place or miss is shown to others while there are teams.   node tests/check-v2-where-teams.js
"use strict";
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8"); let bad = 0, n = 0; const check = (t, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + t + (x === undefined ? "" : "\n      " + JSON.stringify(x))); } };
const T = (() => { const m = { exports: {} }; new Function("module", "RRG", "escapeHTML", read("teams.js"))(m, { t: (k, v) => k + (v ? JSON.stringify(v) : "") }, String); return m.exports.TPTeams; })(), W = read("where-together.js"), H = read("where.html"), S = read("study-room.js");
// the page's own part, run with a pretend room
const src = W.slice(W.indexOf("function teamRoom(){"), W.indexOf("TM.page("));
const make = o => { const env = { TM: T, strong: {}, strongOf: "", room: () => o.room, run: () => o.x, keys: x => x.k.split(","), pts: x => x.w === "pts", set: () => ({ w: "pts" }), raw: i => (o.a[i] || {}), ans: i => { const r = {}; Object.keys(o.a[i] || {}).forEach(k => r[k] = o.a[i][k].v || o.a[i][k]); return r; }, solo: () => false, seats: () => Object.keys(o.room.players), players: () => o.room.players, away: (x, id) => o.room.players[id].out === x.id, right: v => /\+$/.test(v || ""),
    sums: (x, ids) => { const r = {}; ids.forEach(id => r[id] = { gain: ((o.a[x.i] || {})[id] || {}).g || 0 }); return r; }, played: x => x.k.split(",").slice(0, x.i + (x.open ? 1 : 0)), TPStudy: { now: () => 5000 }, me: () => "a" };
  const names = Object.keys(env); return new Function(...names, src + "; return { teamRoom, united, averages, learn, strong: () => strong };")(...names.map(k => env[k])); };
const P = (team, more) => Object.assign({ name: "x", team, online: true, joinedAt: 1 }, more);
{ const room = { teams: true, players: { a: P(1), b: P(1), c: P(2), gone: P(2, { online: false }), out: P(1, { out: "r" }), late: P(2, { joinedAt: 900 }), slow: P(2) } }, x = { id: "r", k: "1:1,2:2", i: 0, w: "pts", t: { 0: 100 } }, a = { 0: { a: { v: "1:1+", g: 100 }, b: { v: "2", g: 0 }, c: { v: "1:1+", g: 90 } } }, p = make({ room, x, a });
  check("points: the average of who was there; nobody pays for who went, stepped out or came later, but who sits still counts", JSON.stringify(p.averages(x)) === JSON.stringify({ a: 50, b: 45 }), p.averages(x));
  const y = { id: "r", k: "1:1,2:2", i: 0, w: "calm", t: { 0: 100 } }, q = make({ room, x: y, a: { 0: { a: "1:1+", b: "2", c: "1:1+", slow: "-" } } }); check("calm: how many of the team found it", JSON.stringify(q.averages(y)) === JSON.stringify({ a: 50, b: 50 }), q.averages(y));
  const z = Object.assign({}, x, { i: 1, open: 1, over: 9, tm: [{ a: 50, b: 45 }, { a: 20, b: 80 }] }), r = make({ room, x: z, a: { 0: a[0], 1: { a: { v: "2:2+", g: 100 }, c: { v: "1", g: 0 } } } }), m = T.final(r.teamRoom()); check("the round is the average of its verses", m.a === 35 && m.b === 62.5 && m.win === 2, m); check("and it is this verse's score that stands beside it", T.round(r.teamRoom()).b === 80);
  r.learn(z); check("even teams next time go by how each one did", r.strong().a.s === 200 && r.strong().a.n === 2 && r.strong().c.s === 90, r.strong());
  const one = make({ room: { teams: true, players: { a: P(1), c: P(2, { online: false }) } }, x, a: { 0: { a: { v: "1:1+", g: 100 } } } }); check("nobody to compare with: no score is written", one.averages(x) === null); check("one person alone is no team match", !make({ room: { teams: true, players: { a: P(1) } }, x, a: { 0: { a: { v: "1:1+", g: 9 } } } }).united()); }
check("the games' own teams, on the page before it needs them", /teams\.css/.test(H) && /big-room\.css/.test(H) && /big-room\.js[\s\S]*teams\.js[\s\S]*where-together\.js/.test(H) && /TM\.page\(\{ room: teamRoom/.test(W) && /TM\.list\(/.test(W) && /TM\.paint\(/.test(W));
check("the room's part about teams arrives", /KEYS = \[[^\]]*"teams", "teamsN"[^\]]*\]/.test(S));
check("written once, with the verse, by whoever opens it", /if \(tm\)\{ c\.tm = c\.tm \|\| \{\}; c\.tm\[c\.i\] = tm; \}/.test(W));
check("whoever comes in the middle has a team at once", /if \(x && TM\.on\(room\(\)\)\) TM\.seat\(teamRoom\(\)\);/.test(W));
check("in teams: no table of people, no place, no miss on a friend's face", /if \(on\) return sideScore\(x\); score\(/.test(W) && /var every = on \? ""/.test(W) && /on && id !== me\(\) \? said\[id\] \? "has" : "wait"/.test(W));
console.log("check-v2-where-teams: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
