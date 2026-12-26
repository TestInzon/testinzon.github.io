// check-v22750 — whoever comes while a match is on waits in the room and plays from the next one (the owner, 25 Dec 2026,
// a thumbs-up). Runs late.js with teams.js and ready.js, and reads both pages. Fails if a latecomer is dealt into a round,
// a team, a podium or the wait for Ready; if the mark outlives its match; if somebody is left waiting for nobody; or if a
// page turns people away again. node tests/check-v22750.js
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const W = { RRG: { t: (k, v) => k + JSON.stringify(v || {}) }, addEventListener(){} };
for (const f of ["late.js", "teams.js", "ready.js"]) new Function("window", "document", read(f))(W, { getElementById: () => null, body: { classList: { toggle(){} } } });
global.RRG = Object.assign(W.RRG, { recapMs: 20000 });
const L = W.TPLate, T = W.TPTeams, R = W.TPReady, room = (o, pl) => Object.assign({ status: "playing", round: 7, matchRound: 2, matchRounds: 3, teams: true, players: pl }, o);
const P = (o) => Object.assign({ name: "x", online: true, joinedAt: 1 }, o), base = () => ({ a: P({ team: 1 }), b: P({ team: 2, joinedAt: 2 }), z: P(Object.assign({ joinedAt: 3 }, L.mark(room({}, {})))) });
let r = room({}, base());
check("the mark names the match by its first round", L.mark(r).late === 6 && L.mark(r).heldOut === true && L.is(r, "z") && !L.is(r, "a"));
check("in a lobby or a closed room a newcomer just sits down", !Object.keys(L.mark(room({ status: "lobby" }, {}))).length && !Object.keys(L.mark(room({ status: "closed" }, {}))).length);
for (const [s, round, mr] of [["scoreboard", 7, 2], ["finished", 7, 2], ["starting", 8, 3], ["playing", 8, 3], ["finished", 8, 3]]) check("still waits at " + s + " " + mr, L.is(room({ status: s, round, matchRound: mr }, base()), "z"));
check("the next match has them, also when nobody cleared the mark", !L.is(room({ status: "starting", round: 9, matchRound: 1 }, base()), "z") && !L.is(room({ status: "lobby", round: 9, matchRound: 1 }, base()), "z") && L.out(room({ status: "starting", round: 9, matchRound: 1 }, base()), "z") === null);
check("a later round leaves them out, and lets the others play", L.out(room({ status: "starting", round: 8, matchRound: 3 }, base()), "z") === true && L.out(r, "a") === null);
check("who is offline still sits out", L.out(room({}, { a: P({ online: false }) }), "a") === true);
check("a bot never waits", !L.is(room({}, { a: P({ isBot: true, late: 6 }) }), "a"));
for (const s of ["playing", "starting", "finished"]) check("no team while they wait: " + s, !("z" in T.need(room({ status: s }, base()))));
check("a team in the lobby after it", "z" in T.need(room({ status: "lobby", round: 9, matchRound: 1 }, base())));
r = room({ status: "finished", beatEndsAt: 1 }, base()); r.players.a.rd = r.players.b.rd = 7;
check("Ready doesn't wait for them", R.state(r).all && R.state(r).need.join() === "a,b");
check("one player and one who waits: no podium for one", R.stamp(room({}, { a: base().a, z: base().z }), true, 0).recapEndsAt === null && R.stamp(room({}, base()), true, 0).recapEndsAt > 0);
const only = o => { const p = base(); delete p.a; delete p.b; return room(o || {}, Object.assign(p, { y: P(Object.assign({ joinedAt: 4 }, L.mark(r))), c: P({ isBot: true }) })); };
for (const s of ["starting", "playing", "scoreboard", "finished"]) check("nobody plays any more: one of them, the first to come, opens the lobby: " + s, L.alone(only({ status: s }), "z") && !L.alone(only({ status: s }), "y"));
check("not while somebody plays, nor in a lobby", !L.alone(room({}, base()), "z") && !L.alone(only({ status: "lobby" }), "z"));
r = room({}, base()); r.players.a.online = r.players.b.online = false; check("a dropped line gets its minute first", !L.alone(r, "z", () => false) && L.alone(r, "z", p => p.online === false));
const app = read("app-common.js"), keys = [...new Set((read("late.js") + read("fast-victorious.html") + read("stamp.html")).match(/"late\.[a-z]+"/gi))].map(k => k.slice(1, -1)).filter(k => k !== "late.js" && k !== "late.css");
check("every line in both languages (" + keys.length + ")", keys.length >= 10 && keys.every(k => { const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); return m && /[가-힣]/.test(m[2]) && (m[1].match(/\{\w+\}/g) || []).sort().join() === (m[2].match(/\{\w+\}/g) || []).sort().join(); }));
check("nothing says a match can't be joined", !/alreadyStarted/.test(app + read("fast-victorious.html") + read("stamp.html")));
for (const f of ["fast-victorious.html", "stamp.html"]){ const s = read(f), join = s.slice(s.indexOf("async function mpJoinRoom("), s.indexOf("function mpClearStartTimers("));
  check(f + ": takes a seat with the mark, and marks it when the match began meanwhile", /mpAccountFields\(\), TPLate\.mark\(room\)\)/.test(join) && /update\(TPLate\.mark\(verifyRoom\)\)/.test(join) && !/unseat\(\);\s*mpSetStatus\(RRG\.t\("late/.test(join));
  check(f + ": every start asks late.js who sits out", (s.match(/\/heldOut"\] = TPLate\.out\(/g) || []).length === (f[0] === "s" ? 2 : 1) && !/heldOut"\]\s*=\s*\(/.test(s));
  check(f + ": where heldOut is cleared, so is the mark", (s.match(/\/heldOut"\] = null;/g) || []).length === (s.match(/\/late"\] = null;/g) || []).length);
  check(f + ": the count, the race and the results belong to the line at the top", /if \(room\.status === "starting"\) return TPLate\.is\(room, mpState\.playerId\) \? \{ stage: "round", beat: "waiting" \}/.test(s) && /id="lateNote" role="status"/.test(s) && /  mpLate\(room\);/.test(s) && /mpLateAlone\(mpState\.room\);/.test(s) && /TPLate\.reset\(\);/.test(s));
  check(f + ": every place where people stand together leaves them out", !/seats: mpPlayerEntries\(room\),/.test(s) && (f[0] === "f" || /TPLate\.seat\(room, p\) && \(p\.isBot \|\| p\.online !== false\)/.test(s)));
  const leave = s.slice(s.indexOf("async function mpLeaveRoom("), s.indexOf("// ── A seat given up on purpose"));
  check(f + ": who leaves hands over by the room as it is now, and tries again when the heir has gone", /ref\.once\("value"\)/.test(leave) && /for \(let i = 0; i < 4; i\+\+\)/.test(leave) && /mpDepartRemoteSeat\(ref, now, myId\)/.test(leave) && !/mpPickHeir\(room/.test(leave));
  check(f + ": a host's seat that goes during a sweep is seen at once", /if \(now && now !== room && now\.players && !now\.players\[now\.hostId\]\) mpSweepOffline\(now\);/.test(s));
  check(f + ": the watch over lost seats is always told which room", !/mpSweepOffline\(\)/.test(s));
  check(f + ": who is left alone is the host before the lobby comes", /if \(room\.hostId !== mpState\.playerId\) await mpSweepHostGone\(false\);\s*try \{ await mpState\.roomRef\.update\(/.test(s));
  check(f + ": one's own seat is always open to oneself, dropped or not", !/mineNow\.online/.test(join));
  check(f + ": a closed page's record doesn't stop the link", /sRec\.code === urlCode && (?:sRec\.game === "stamp" && )?mpSeatTokenMatches\(sRec\)/.test(s));
  check(f + ": late.js comes before what uses it", s.indexOf('src="late.js') > 0 && s.indexOf('src="late.js') < s.indexOf('src="ready.js') && s.indexOf('href="late.css') > 0); }
console.log("check-v22750: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
