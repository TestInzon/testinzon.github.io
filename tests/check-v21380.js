// check-v21380 — two teams in Fast & Victorious, and the last round of Stamp
// the Word that starts with the words you missed (25 Dec 2026). Fails if:
//  1 teams aren't even, or two pages work out different seats
//  2 a round isn't the better average, somebody who left drags their team
//    down, or somebody who is there and types nothing doesn't count
//  3 an old match's rounds count in a new one
//  4 the last round brings back anything but the player's own missed words
//  5 missing a word on purpose pays (30 for the verse, a first stamp)
//  6 an honest score in that round is cut down, or a made-up one isn't
//  7 a line has no Korean
// It runs the pages' own functions. node tests/check-v21380.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── teams ──
const T = {}; { const m = { exports: {} }; new Function("module", read("teams.js"))(m); Object.assign(T, m.exports.TPTeams); }
const room = (n, over) => { const players = {}; for (let i = 0; i < n; i++) players["p" + i] = { joinedAt: i + 1, online: true }; return Object.assign({ teams: true, status: "lobby", players, round: 1, matchRound: 1, session: {} }, over || {}); };
const seat = r => { const s = T.need(r); Object.keys(s).forEach(id => r.players[id].team = s[id]); return s; };
const sizes = r => [T.side(r, 1).length, T.side(r, 2).length];
for (let n = 2; n <= 10; n++){ const r = room(n); seat(r); const s = sizes(r); check(n + " players are split evenly", Math.abs(s[0] - s[1]) <= 1 && s[0] + s[1] === n); check(n + ": nobody is left to seat", eq(T.need(r), {})); }
{ const a = room(5), b = room(5); b.players = Object.fromEntries(Object.entries(b.players).reverse()); check("every page works out the same seats", eq(Object.entries(T.need(a)).sort(), Object.entries(T.need(b)).sort())); }
{ const r = room(3); r.players.p0.team = r.players.p1.team = r.players.p2.team = 1; const s = T.need(r); check("an empty team gets the newest player", eq(s, { p2: 2 })); }
check("no teams, no seats", eq(T.need(room(4, { teams: undefined })), {}));
{ const r = room(6); seat(r); [90, 85, 60, 55, 30, 25].forEach((x, i) => { r.session.acc = r.session.acc || {}; r.session.acc["p" + i] = { s: x * 2, n: 2 }; });
  let worst = 0, same = 0, now = Object.keys(r.players).map(id => r.players[id].team).join("");
  for (let k = 0; k < 60; k++){ const d = T.deal(r), g = { 1: [], 2: [] }; Object.keys(d).forEach(id => g[d[id]].push(r.session.acc[id].s / 2));
    const m = x => x.reduce((a, b) => a + b, 0) / x.length; worst = Math.max(worst, Math.abs(m(g[1]) - m(g[2])));
    const key = Object.keys(d).map(id => d[id]).join(""), flip = key.replace(/./g, c => 3 - c); if (key === now || flip === now) same++; }
  check("evening up uses how people did (" + worst.toFixed(1) + " apart at worst)", worst <= 6); check("and never hands back the same teams", same === 0); }
{ const r = room(5); const d = T.deal(r); check("evening up works before anybody has played", [2, 3].includes(Object.values(d).filter(x => x === 1).length) && Object.keys(d).length === 5); }
const e = (id, pct, correct) => ({ playerId: id, pct, correct: correct === undefined ? pct : correct });
{ const r = room(5); ["p0", "p1", "p2"].forEach(id => r.players[id].team = 1); ["p3", "p4"].forEach(id => r.players[id].team = 2);
  let v = T.roundOf(r, [e("p0", 100), e("p1", 50), e("p2", 30), e("p3", 70), e("p4", 60)]);
  check("a round is the average, so three can play two", v.a === 60 && v.b === 65);
  r.players.p2.online = false;
  check("somebody who left isn't counted against their team", T.roundOf(r, [e("p0", 100), e("p1", 50), e("p2", 0), e("p3", 70), e("p4", 60)]).a === 75);
  check("what they had finished still counts", T.roundOf(r, [e("p0", 100), e("p1", 50), e("p2", 30), e("p3", 70), e("p4", 60)]).a === 60);
  r.players.p2.online = true;
  check("somebody who is there and types nothing does count", T.roundOf(r, [e("p0", 100), e("p1", 50), e("p2", 0), e("p3", 70), e("p4", 60)]).a === 50);
  r.players.p2.heldOut = true;
  check("somebody who came in the middle of a match doesn't", T.roundOf(r, [e("p0", 100), e("p1", 50), e("p2", 0), e("p3", 70), e("p4", 60)]).a === 75); }
{ const r = room(2, { round: 4, matchRound: 1 }); seat(r);
  T.award(r.session, r, [e("p0", 80), e("p1", 60)]); check("a round's winner", T.round(r).win === r.players.p0.team);
  r.round = 5; r.matchRound = 2; T.award(r.session, r, [e("p0", 40), e("p1", 90)]);
  const m = T.match(r); check("the match is the average of its rounds", m.rounds === 2 && m.win === r.players.p1.team && Math.max(m.a, m.b) === 75);
  check("everybody's own average is kept for evening up", r.session.acc.p0.s === 120 && r.session.acc.p0.n === 2);
  r.round = 6; r.matchRound = 1; check("a new match starts at nothing", T.match(r) === null && T.round(r) === null);
  T.award(r.session, r, [e("p0", 70), e("p1", 70)]); check("equal is a draw", T.match(r).win === 0 && T.match(r).rounds === 1);
  const off = room(2); off.teams = undefined; T.award(off.session, off, [e("p0", 80), e("p1", 60)]); check("without teams nothing is written about teams", !off.session.teams && T.match(off) === null); }
// "if the team loses, the team loses. And the team wins, the team wins"
{ const r = room(4); seat(r); const was = { p0: { points: 50, wins: 2, titleKey: "star", fits: "star" } };
  const s = { players: { p0: { points: 180, wins: 3, lastPoints: 130, titleKey: "perfect", fits: "perfect,noAddSubtract,haste,star,growing,seed" }, p1: { points: 30, wins: 0, lastPoints: 30, titleKey: "pressed", fits: "pressed" } } };
  T.award(s, r, [e("p0", 100), e("p1", 40)], { players: was });
  check("a round in teams ranks nobody", s.players.p0.points === 50 && s.players.p0.wins === 2 && s.players.p1.points === 0 && s.players.p0.lastPoints === 0 && s.players.p0.titleKey === "" && s.players.p1.titleKey === "");
  check("what was earned against yourself still counts", s.players.p0.fits === "perfect,seed" && s.players.p1.fits === "pressed");
  const o = { players: { p0: { points: 180, wins: 3, titleKey: "perfect", fits: "perfect,star" } } }, off = room(4, { teams: undefined }); T.award(o, off, [e("p0", 100)], { players: was });
  check("without teams it is as it was", o.players.p0.points === 180 && o.players.p0.titleKey === "perfect"); }
check("a narrow win never reads as a draw", eq(T.shown({ a: 88.3, b: 87.9, win: 1 }), ["88.3", "87.9"]) && eq(T.shown({ a: 88, b: 84, win: 1 }), ["88", "84"]) && eq(T.shown({ a: 88, b: 88, win: 0 }), ["88", "88"]));
const fv = read("fast-victorious.html");
check("the round's teams go in with its points", /TPTeams\.award\(sessionAwardRound\(/.test(fv));
const has = (re, n) => check(n, re.test(fv));
has(/table\.leaderboard"\)\.hidden = TPTeams\.live\(room\);[\s\S]{0,120}TPTeams\.live\(room\) \? "" : entries\.map/, "with teams: no table of players");
has(/\$\("recapBoardWrap"\)\.hidden = united;/, "with teams: no board of players in the recap");
has(/anyPoints = !TPTeams\.on\(room\) && /, "with teams: no leaderboard in the lobby");
has(/if \(fp && !TPTeams\.live\(room\)\) RRG\.toast/, "with teams: nobody is called out as first");
has(/TPTeams\.live\(mpState\.room\) \? RRG\.t\("tm\.forTeam"\)/, "with teams: the finish has no place in it");
check("with teams: no crown, no number and no streak in the race", /\|\| !!r\.team;/.test(read("race-bar.js")) && /const tag = r\.team \? "" : pc/.test(read("race-bar.js")) && /page\.united\(room\(\)\)\) return "type"/.test(read("live.js")));
check("the page loads both files", /src="teams\.js\?v=/.test(fv) && /href="teams\.css\?v=/.test(fv));

// ── win back your words ──
const st = read("stamp.html");
const fn = name => { const i = st.indexOf("\nfunction " + name + "("); if (i < 0) return ""; const j = st.indexOf("\n}", i), one = st.slice(i + 1, st.indexOf("\n", i + 1)); return /\}\s*$/.test(one) ? "\n" + one : st.slice(i, j + 2); };
const c = { RRG: { t: k => k }, stTokensFor: (v, ch, ve) => [ch + ":" + ve], out: null }; vm.createContext(c);
vm.runInContext(["stBackOn", "stStillMissed", "stPlayBack", "stMergeRounds"].map(fn).join("\n"), c);
check("only the last of several timed rounds", c.stBackOn({ roundsTotal: 3 }, 3) && !c.stBackOn({ roundsTotal: 3 }, 2) && !c.stBackOn({ roundsTotal: 1 }, 1) && !c.stBackOn({ roundsTotal: 3, whole: true }, 3));
const v = (ch, ve, m, h, clean, b) => ({ c: ch, v: ve, k: ch + ":" + ve, m, h, clean, b: b || 0 });
const missed = c.stStillMissed([[v(1, 2, [3], [], [1]), v(1, 1, [4, 2], [5], [])], [v(1, 1, [], [], [4])]]);
check("missed and hinted words come back, in the passage's order", eq(missed.map(x => [x.c, x.v, x.mask]), [[1, 1, [2, 5]], [1, 2, [3]]]));
check("one put right since doesn't", missed[0].mask.indexOf(4) < 0);
{ const p = c.stPlayBack({ verses: [{ v: 9 }], masks: [[0]], back: 0, backWords: 0 }, missed, "niv2011");
  check("they stand in front of the round's verses", p.back === 2 && p.backWords === 3 && p.verses.length === 3 && eq(p.masks, [[2, 5], [3], [0]]) && p.verses[2].v === 9);
  const q = { verses: [1], masks: [[0]], back: 0 }; check("nothing missed, nothing added", c.stPlayBack(q, [], "x").back === 0 && q.verses.length === 1); }
{ const m = c.stMergeRounds([[v(1, 1, [4, 2], [], [1])], [v(1, 1, [2], [], [4], 1)]]).find(x => x.k === "1:1");
  check("a word won back turns from missed to won", eq(m.won, [4]) && eq(m.m, [2])); }
{ const s = { stPlay: { back: 1, verses: [1, 2], masks: [[0], [0]], points: 0, verseIdx: 0, wordIdx: 1, streak: 0, finished: false }, claims: [] };
  const src = fn("stCompleteVerse"); check("no 30 and no first stamp for a verse won back", /if \(doneIdx >= stPlay\.back\)\{[^}]*ST_SCORES\.verse;\s*stClaimFirst\(doneIdx - stPlay\.back\);\s*\}/.test(src) && (src.match(/stClaimFirst\(/g) || []).length === 1); }
check("both ways to play it use the same rule", /stPlayBack\(stPlay, stStillMissed\(stSolo\.log\)/.test(st) && /stPlayBack\(stPlay, stStillMissed\(before\.map/.test(st));

// Others see how far you are in the shared verses: below 0 while still in your own.
check("nobody is drawn at a word they aren't at", /stVerse: stPlay\.verseIdx - stPlay\.back/.test(fn("stWriteProgress")) && /stInBack\(\)\) return \[\]/.test(st) && /=== stPlay\.verseIdx - stPlay\.back && blanks/.test(st));

// ── fair.js ──
{ const F = {}; const m = { exports: {} }; new Function("module", "window", read("fair.js") + "\nmodule.exports.f = (typeof window !== 'undefined' && window.TPFair) || module.exports.TPFair;")(m, undefined); const f = m.exports.f || m.exports.TPFair;
  const mk = (back, words, pts, mr) => ({ status: "playing", startedAt: 0, matchRound: mr, stampRound: { masks: [[1, 2, 3], [1, 2]] }, players: { a: { stBackW: back, stWords: words, stRound: pts, stVerse: 0 } } });
  const o = { points: () => 20, verse: 60, now: 60000 };
  check("an honest last round keeps its words and points", eq(f.stamps(mk(5, 9, 120, 2), o).players.a, { stBackW: 5, stWords: 9, stRound: 120, stVerse: 0 }));
  const big = f.stamps(mk(9999, 9999, 99999, 2), o).players.a; check("a made-up number of missed words doesn't count", big.stBackW === 0 && big.stWords === 5 && big.stRound < 500);
  check("nor in a first round", f.stamps(mk(5, 9, 90, 1), o).players.a.stWords === 5); }

// ── words ──
{ const app = read("app-common.js"), keys = [...app.matchAll(/"((?:tm\.\w+|race\.team\w+)|st\.(?:back\w+|wonBack|oneRoundNote|words(?:All|Key)Won))":\s*(\{.*\})/g)];
  check("both features' lines are there (" + keys.length + ")", keys.length >= 41);
  keys.forEach(k => check(k[1] + " in English and Korean", /en: "[^"]+"/.test(k[2]) && /ko: "[^"]*[가-힣%][^"]*"/.test(k[2]))); }

console.log("check-v21380: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
