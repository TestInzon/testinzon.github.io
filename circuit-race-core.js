/* circuit-race-core.js · a race at the race day circuit in numbers: which words stand on which arch, how the question gets harder from lap to lap, how everybody drives, what the bots know
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "should we allow actual racing at the racing?", "But the racing should incorporate sealing somehow." The plan: 13pages/friends-together/world/circuit/RACE.md.
   Everything in here comes out the same on every page, from the race's own number (seed): so nobody has to run a race for the others, the bots drive alike everywhere, and whoever opened it may leave.
     many(key)                        into how many pieces a verse is cut for a race, the same in every Bible version; 0: too long to race
     cut(text, n)                     exactly n pieces, where the sentence breathes
     plan(seed, n, laps)              → [{ lap, f, i, lanes, right, by: [j, …] }, …]  every arch of the race, in order. laps: 2, 3 or 5 (ROUNDS), three if nothing is said; f: how hard that lap asks, 0 .. 2. Every lane holds whole words in every lap
     signs(parts, A, seed)            → what stands on that arch, always whole words. right words: parts[A.i]
     question(parts, A)               → the line with the gap, { before: [words, the last one right before the gap], after: [words], shut: how many more words went before, shown as empty boxes }
     grid(i) park(i)                  { u, side } where one starts, and where one comes to rest
     start(i) rail(s, turn, dt, T, slide)   one racer; T: { N, bend(u), half, arches: [u, …], ramps: [{ u, side }], gifts: [{ u, sides }] }.   turn -1..1: to which side; slide: the drift button is held
     push(s, ok) after an arch        boost(s, kind, much)  any other push: "start", "drift", "ramp", "gift", "far", "kind"      s.done: what has just happened, for whoever draws it
     green(ms)                        pressed so many ms after the green light: "yes", "soon" or "late"
     course(spots, T)                 where the ramps and the gifts of a lap are                present(seed, j, seat, place)  what is in gift j for whoever is there as place 0 (first) .. 1 (last)
     pulls(me, others)                how much somebody close ahead (or behind) pulls me along, 0..1
     bots(seed, levels, seats, T, arches)   → for each { at(ms) → { u, side, v, vs, air 0..1, k, slide }, marks: [{ t, i, ok }], home, sealed }  times in ms after the start; they feel each other, but nobody else
     apart(L, dt, half)               a lane full of vehicles: moves those apart, to the eye, who would stand in each other
     gate(s, T, i, ok)                after arch i: where a loop waits behind it (T.loops), the right words open it; a miss takes the flat road beside it, through the mud (LOOP)
     stunt(s, T)                      one step of that, for whoever is on it: nobody steers there. s.st: { k: 1 the loop, -1 the flat road, u, p: how far round, 0..1 }
     order(list)                      who is where: [{ u, home }] → the list, the first one first
     write(o) read(line)              what a race says of itself: "1.start.5-9.seed.n.bots", and ".5" behind it when it isn't three laps
     wait(words)                      how long one reads together before the start, ms
     call({ k, people, bots, laps, stunts })  a race called from outside, by a lobby: one small object for all its pages, or null          called(call)  what is in it: verse, places, bots
     line(o) unline(text)             what each racer of such a race says of themselves, all of it in one line, so that a line missed costs nothing. Both: circuit-race.js, "from outside"
   Checked by tests/check-v2-circuit-race.js. */
(function(root){
"use strict";
//__RACE_START__
var LAPS = 3 /* unless somebody chose */, ROUNDS = [2, 3, 5], SEATS = 8, V0 = 13, LANES = [2, 3, 3], COUNT = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
/* one figure for each verse of Revelation, from the shortest of the three versions (node tools/race-many.js) */
var MANY = "87880088888878888860886686068086006808886888668660808060008806887806886088880007888887806006880688688070880867886008888880888850786686860878800888886868886888608806888860800888886808888880608808868088868080608680088888840887088888880688880060006608880886888888687868868888688868888888007888688886808868888888888860080008886888888088660888808860070688880866880880808888787076888887668808608808608688808886";
function many(k){ var m = /^(\d+):(\d+)$/.exec(k || ""), n = 0; if (!m || +m[1] < 1 || +m[1] > 22 || +m[2] < 1 || +m[2] > COUNT[m[1] - 1]) return 0; for (var c = 1; c < +m[1]; c++) n += COUNT[c - 1]; return +MANY.charAt(n + +m[2] - 1) || 0; }
function measure(least, most){ return most > 36 || least < 4 ? 0 : Math.min(least, Math.max(6, Math.min(8, Math.round(least / 1.7)))); }      // least, most: words in the shortest and the longest version
function dice(seed){ var a = seed >>> 0; return function(){ a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function words(s){ return String(s || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean); }
function bare(s){ return String(s).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").trim(); }
var LOOSE = /^(the|a|an|of|to|and|or|but|in|on|at|by|for|from|with|who|whom|whose|which|that|his|her|its|their|your|my|our|is|was|were|are|will|be|as|when|because|into|he|she|they|you|i|not|no|every|each|한|두|그|이|저|또|각|내|네|온|큰|세|일곱)$/i;
function ends(w){ return /[.;:!?]["'”’)]*$/.test(w) ? 2 : /[,–—]["'”’)]*$/.test(w) ? 1 : 0; }
/* the cheapest way to cut W into exactly n runs: alike long, ending gladly where the sentence breathes, never on a word that belongs to the next */
function cut(text, n){
  var W = words(text), L = W.length, per = L / n, big = Math.max(2, Math.ceil(per) + 2), C = [], B = []; n = Math.max(1, Math.min(n, L));
  for (var k = 0; k <= n; k++){ C.push([]); B.push([]); for (var i = 0; i <= L; i++) C[k].push(k || i ? 1e9 : 0); }
  for (k = 1; k <= n; k++) for (i = k; i <= L - (n - k); i++) for (var l = 1; l <= big && l <= i; l++){ if (C[k - 1][i - l] > 1e8) continue; var c = C[k - 1][i - l] + (l - per) * (l - per); for (var j = i - l; j < i - 1; j++) c += ends(W[j]) * 2.2; c -= ends(W[i - 1]) * .8; if (i < L && LOOSE.test(bare(W[i - 1])) && !ends(W[i - 1])) c += 1.7; if (c < C[k][i]){ C[k][i] = c; B[k][i] = l; } }
  var o = []; for (k = n, i = L; k > 0; k--){ o.unshift(W.slice(i - B[k][i], i).join(" ")); i -= B[k][i]; } return o;
}
/* every arch of a race. The right lane is never the same one three times running; beside it stand pieces near by, those still to come before those gone by. What the line of the question shows already
   (the piece just said, and in the first lap the one behind the gap) is hardly ever offered: it would look like a mistake of ours */
function rounds(x){ return ROUNDS.indexOf(+x) < 0 ? LAPS : +x; }
/* however many laps: from 0, the easiest, to 2, in even steps */
function gone(lap, laps){ return 2 * lap / (laps - 1); }
function plan(seed, n, laps){
  var r = dice(seed), o = [], last = [-1, -1]; laps = rounds(laps);
  for (var lap = 0; lap < laps; lap++) for (var i = 0; i < n; i++){
    var f = gone(lap, laps), lanes = Math.min(LANES[Math.ceil(f)], n), x = Math.floor(r() * lanes); if (x === last[0] && x === last[1]) x = (x + 1 + Math.floor(r() * (lanes - 1))) % lanes; last = [last[1], x];
    var L = []; for (var j = 0; j < n; j++) if (j !== i) L.push([j, (j > i ? j - i : (i - j) * 1.5 + 2) + (j === i - 1 || !lap && j === i + 1 ? 30 : j === i - 2 ? 9 : 0) + r() * 4]); L.sort(function(a, b){ return a[1] - b[1]; }); o.push({ lap: lap, f: f, i: i, lanes: lanes, right: x, by: L.map(function(e){ return e[0]; }) });
  } return o;
}
/* the lanes of an arch: whole words, in every lap. They had holes and first letters once, and the question stood nowhere: two riddles at once, at full speed. The owner, 2 Jan 2027, after racing
   with friends: "we don't know what the question is currently. also don't do the first letter thing, just missing words". What is missing is missing in the verse now (question), never in an answer */
function signs(parts, A){
  var seen = {}, P = [A.i]; seen[bare(parts[A.i])] = 1; A.by.forEach(function(j){ var b = bare(parts[j]); if (P.length < A.lanes && !seen[b]){ seen[b] = 1; P.push(j); } });
  var T = P.map(function(j){ return parts[j]; }); while (T.length < A.lanes) T.push("");      // a verse that says the same all through: an empty arch is never the right one
  var o = T.slice(1); o.splice(A.right, 0, T[0]); return o;
}
/* the verse round the gap. The first lap shows the words before it and the piece behind it; then only those before; five laps: a few fewer in the fourth; the last one no more than the LAST few words, and
   empty boxes for the rest. Never so few that they would fit before two gaps of the verse, with something else in each */
var LAST = 3, FEWER = 6;
function question(parts, A){
  var f = A.f == null ? A.lap : A.f, B = words(parts.slice(0, A.i).join(" ")), n = Math.min(B.length, f >= 2 ? LAST : f > 1 ? FEWER : B.length);
  while (n < B.length && unsure(parts, A.i, n)) n++; return { before: B.slice(B.length - n), after: f ? [] : words(parts[A.i + 1]), shut: B.length - n };
}
function tail(parts, i, n){ return bare(words(parts.slice(0, i).join(" ")).slice(-n).join(" ")); }
function unsure(parts, i, n){ var me = tail(parts, i, n); for (var j = 1; j < parts.length; j++) if (j !== i && bare(parts[j]) !== bare(parts[i]) && tail(parts, j, n) === me) return true; return false; }
/* ── how everybody drives ── u: metres along the road since the line, side: metres to the right of its middle, v: along, vs: to the side; k: how hard it goes just now, for kt seconds */
/* what makes one fast: how many times the usual speed, and for how many seconds. The owner, 30 Dec 2026: "Add mario kart fun and boosts?" Who knows the words gets most of them; the rest is play.
   Nothing here ever makes anybody else slower, and every push ends before the next arch (QUIET metres), so that its words can be read */
var PUSH = { yes: [1.26, 1.5], no: [.42, 1.3], big: [1.48, 2.3], start: [1.42, 1.5], drift: [1.34, 1.3], ramp: [1.30, .9], gift: [1.34, 1.4], far: [1.5, 4.4], kind: [1.34, 1.3], mine: [1.22, .8], loop: [1.5, 4.0] }, ROWOF = 3, QUIET = 17, PULL = .075, AIR = .95, SLIDE = { bend: .02, full: 1.15, least: .3 };
var H = 1 / 60, FRONT = 3, ROW = 4.4, EVEN = 60, INNER = .2, RAMP = 1.7, GIFT = 1.25;
function grid(i){ var c = i % 4; return { u: -FRONT - (i > 3 ? ROW : 0), side: [-1.35, 1.35, -4.05, 4.05][c] }; }
function park(i){ return { u: 48 - 5.4 * (i >> 1), side: i % 2 ? 2.7 : -2.7 }; }
function start(i){ var g = grid(i); return { i: i, u: g.u, side: g.side, v: 0, vs: 0, k: 1, kt: 0, t: 0, rest: 0, even: i > 3 ? (EVEN + ROW) / EVEN : 1, run: 0, pull: 0, draw: 0, slide: 0, bank: 0, air: 0, wait: null, na: 0, nr: 0, ng: 0, done: [] }; }
function quiet(s, T){ var A = T.arches; if (!A) return false; while (s.na < A.length && s.u >= A[s.na]) s.na++; return s.na < A.length && A[s.na] - s.u < QUIET; }
/* close before an arch nothing begins: it comes right after it */
function boost(s, kind, much, T){ var p = PUSH[kind], m = much == null ? 1 : much, k = 1 + (p[0] - 1) * (.45 + .55 * m), t = p[1] * (.45 + .55 * m); if (T && quiet(s, T)){ if (!s.wait || s.wait[1] * s.wait[2] < k * t) s.wait = [kind, k, t]; return false; } give(s, kind, k, t); return true; }
function give(s, kind, k, t){ if (s.k < 1 && s.kt > 0){ s.wait = [kind, k, t]; return; } if (s.kt > 0 && s.k > k) t = Math.max(s.kt, t * .7), k = s.k; s.k = k; s.kt = Math.max(s.kt, t); s.kind = kind; s.done.push(kind); }
/* right: a push, and every third one running a big one. Wrong: slow for a moment, that is all */
function push(s, ok){ if (!ok){ s.run = 0; s.k = PUSH.no[0]; s.kt = PUSH.no[1]; s.kind = "no"; s.done.push("no"); return "no"; } s.run++; var big = s.run >= ROWOF; if (big) s.run = 0; if (s.k < 1) s.kt = 0; give(s, big ? "big" : "yes", PUSH[big ? "big" : "yes"][0], PUSH[big ? "big" : "yes"][1]); return big ? "big" : "yes"; }
function green(ms){ return ms < -220 ? "soon" : ms <= 330 ? "yes" : "late"; }
function pulls(me, L){ var p = 0; for (var i = 0; i < L.length; i++){ var o = L[i], d = o.u - me.u, a = Math.abs(o.side - me.side); if (a > 1.7) continue; var w = a < 1.1 ? 1 : (1.7 - a) / .6; if (d > 2.2 && d < 12) p = Math.max(p, w * (d < 8 ? 1 : (12 - d) / 4)); else if (d < -2.2 && d > -12) p = Math.max(p, .5 * w * (d > -8 ? 1 : (12 + d) / 4)); } return p; }
/* the ramps and the gifts of a lap: each in a stretch of its own between two arches, where there is room before the next one. S: where the arches stand, metres after the line */
function course(S, T, stunts){ var c = course_(S, T), L = stunts && STUNTS ? loopsOf(S, T.N, 1) : []; if (!L.length) return c; var free = function(x){ return x.u < LOOP.u - 20 || x.u > LOOP.u + 24; }; return { ramps: c.ramps.filter(free), gifts: c.gifts.filter(free), loop: LOOP.u }; }
function course_(S, T){
  var n = S.length, N = T.N, G = S.map(function(a, i){ return { a: a, b: i + 1 < n ? S[i + 1] : S[0] + N }; }), R = [], F = [], cost = function(u){ var c = 0; for (var x = -5; x < 16; x += 3) c += Math.abs(T.bend(u + x)); return c; };
  G.forEach(function(g, i){ var best = null; for (var u = g.a + 13; u <= g.b - 14 - QUIET - 5; u++){ var x = u % N; if (x > N - 40 || x < 30) continue; /* never where the grid and the line are */ var c = cost(u); if (!best || c < best[1]) best = [u, c, i]; } if (best) R.push(best); }); R.sort(function(a, b){ return a[1] - b[1]; }); var P = []; R.forEach(function(r){ if (P.length < Math.min(3, Math.floor(n / 2)) && r[1] < .30 && P.every(function(p){ var d = Math.abs(p[0] - r[0]); return Math.min(d, N - d) > 55; })) P.push(r); });
  var used = {}; P.forEach(function(p){ used[p[2]] = 1; }); G.forEach(function(g, i){ if (used[i] || g.b - g.a < 11 + QUIET + 12) return; F.push(g.a + 11); }); while (F.length > 3) F.splice(1, 1);
  P.sort(function(a, b){ return a[0] - b[0]; }); return { ramps: P.map(function(p, i){ return { u: p[0], side: [-2.7, 2.7, 0][i % 3] }; }), gifts: F.map(function(u){ return { u: u, sides: [-3.4, 0, 3.4] }; }) };
}
/* a race's arches, ramps and gifts, all its laps, as rail wants them */
function track(T, S, laps, stunts){ var c = course(S, T, stunts), L = rounds(laps), end = T.N * L, o = { N: T.N, half: T.half, end: end, bend: T.bend, arches: [], ramps: [], gifts: [] }; for (var l = 0; l < L; l++){ S.forEach(function(a){ o.arches.push(a + l * T.N); }); c.ramps.forEach(function(x){ var u = x.u + l * T.N; if (u < end - 30) o.ramps.push({ u: u, side: x.side, n: o.ramps.length }); }); c.gifts.forEach(function(x){ var u = x.u + l * T.N; if (u < end - 30) o.gifts.push({ u: u, sides: x.sides }); }); } if (c.loop) o.loops = loopsOf(S, T.N, L); var by = function(a, b){ return a.u - b.u; }; o.ramps.sort(by); o.gifts.sort(by); return o; }
/* what is in a gift. Whoever is behind finds more in it; the first one finds the next words, or something for the friend behind */
function present(seed, j, seat, place){ var x = dice((seed ^ Math.imul(j + 3, 0x85EBCA6B) ^ Math.imul(seat + 1, 0xC2B2AE35)) >>> 0)(); return place > .55 ? x < .8 ? "far" : x < .9 ? "gift" : "peek" : place > .25 ? x < .5 ? "gift" : x < .8 ? "peek" : "kind" : x < .5 ? "peek" : x < .85 ? "kind" : "gift"; }
/* ── the loop and the mud ── the owner, 1 Jan 2027: "even possible like ramps (and even upside down ramps) and boosts and slowdowns appear?", and "a way to do with sealing the Word". So the right words open the
   loop, and nothing else does. A miss is no dead end: the flat road beside it, with a patch of mud. u: metres after the line, on the long straight, right behind the first arch of a lap; side: where it goes in and comes out;
   R, wide: how big; time: seconds round it, the same for everybody on every device; flat: the side of the other road; mud: [from, to] after u. Off in one step: STUNTS = false */
var STUNTS = true, LOOP = { u: 78, side: [3.2, -.4], R: 4.9, wide: 3.5, time: 1.5, v: 20, flat: -3.75, mud: [1, 7.5], slow: 3.8, out: 9 };
function loopsOf(S, N, laps){ var j = -1; S.forEach(function(a, i){ if (a <= LOOP.u - 12 && a >= LOOP.u - 24 && (i + 1 >= S.length || S[i + 1] > LOOP.u + 26)) j = i; }); var o = []; if (j < 0) return o; for (var l = 0; l < laps; l++) o.push({ u: LOOP.u + l * N, arch: l * S.length + j }); return o; }
function gate(s, T, i, ok){ var L = T.loops; if (!L) return; for (var j = 0; j < L.length; j++) if (L[j].arch === i){ s.st = { k: ok ? 1 : -1, u0: s.u, a: s.side, u: L[j].u, p: 0 }; s.done.push(ok ? "in" : "flat"); } }
function soft(x){ x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
function stunt(s, T, H){
  var q = s.st; if (!q) return false; var was = s.side, go = s.k < 1 && s.kt > 0 ? V0 * s.k : V0, d = s.u - q.u; if (s.kt > 0 && (s.kt -= H) <= 0){ s.kt = 0; s.k = 1; }
  if (q.k > 0 && d >= 0){ q.p += H / LOOP.time; s.side = LOOP.side[0] + (LOOP.side[1] - LOOP.side[0]) * soft(q.p); s.v = LOOP.v; s.vs = 0; if (q.p >= 1){ s.st = null; s.u = q.u + .01; s.done.push("out"); } return true; }
  if (q.k > 0) go = LOOP.v; else if (d >= LOOP.mud[0] && d < LOOP.mud[1]){ go = LOOP.slow; if (!q.wet){ q.wet = true; s.done.push("mud"); } }
  s.v += (go - s.v) * (1 - Math.exp(-H * (go < s.v ? 5 : 3))); s.u += s.v * H; var end = q.k > 0 ? q.u : q.u - 2; s.side = q.a + ((q.k > 0 ? LOOP.side[0] : LOOP.flat) - q.a) * soft((s.u - q.u0) / (end - q.u0)); s.vs = (s.side - was) / H;
  if (q.k > 0) s.u = Math.min(s.u, q.u); else if (s.u >= q.u + LOOP.out){ s.st = null; s.vs = 0; } return true;
}
/* on the line of the loop: metres along it, for whoever draws them (one behind the other): u, or beyond it how far round */
function along(u, p, T){ return p >= 0 ? T.N * Math.floor(u / T.N) + LOOP.u + p * LOOP.time * LOOP.v : u; }
function round(s){ return s.st && s.st.k > 0 && s.u >= s.st.u ? Math.min(1, Math.max(0, s.st.p)) : -1; }      // how far round the loop, or -1
/* T.end: metres to the last line; behind it everybody rolls to a place of their own */
function rail(s, turn, dt, T, slide){
  s.rest += dt; while (s.rest >= H - 1e-9){ s.rest -= H; s.t += H; one(s, Math.max(-1, Math.min(1, turn || 0)), T, slide); } return s;
}
function one(s, turn, T, slide){
  if (s.st && s.u < T.end){ s.bank = s.slide = 0; if (stunt(s, T, H)){ if (!s.st && s.done[s.done.length - 1] === "out") boost(s, "loop", 1, T); things(s, T); return; } }
  var home = s.u >= T.end, b = T.bend(s.u + 3), calm = !home && quiet(s, T); if (s.kt > 0){ s.kt -= H; if (calm && s.k > 1){ /* what is left of it comes after the arch */ if (s.kt > .25 && !s.wait) s.wait = [s.kind, s.k, s.kt]; s.kt = 0; } if (s.kt <= 0) s.k = 1; } if (home) s.k = 1; if (s.wait && !calm && !home && !(s.kt > 0 && s.k < 1)){ var w = s.wait; s.wait = null; give(s, w[0], w[1], w[2]); }
  s.pull += (s.draw - s.pull) * (1 - Math.exp(-H * (s.draw > s.pull ? 1.5 : 3))); var top = V0 * s.k * (1 + PULL * s.pull), want = turn * 7.6 * (s.air > 0 ? .5 : 1), p;
  /* a slide: as long as the button is held in a bend it charges, let go it shoots out. It costs nothing, and nobody needs it */
  if (slide && !home && s.air <= 0 && s.v > 7 && Math.abs(b) > SLIDE.bend){ if (!s.bank) s.done.push("slide"); s.bank = Math.min(1, s.bank + H / SLIDE.full); s.slide += (Math.sign(b) - s.slide) * (1 - Math.exp(-H * 7)); want -= Math.sign(b) * .7; } else { s.slide *= Math.exp(-H * 6); if (!slide && s.bank){ var c = s.bank; s.bank = 0; if (c >= SLIDE.least && !home) boost(s, "drift", (c - SLIDE.least) / (1 - SLIDE.least), T); } }
  if (home){ p = park(s.i); var far = T.end + p.u - s.u; top = far > 0 ? Math.min(V0, Math.sqrt(2 * 3.4 * far) + .15) : 0; want = Math.max(-3, Math.min(3, (p.side - s.side) * 1.4)) * Math.min(1, s.v / 3); if (far <= .02){ s.v = s.vs = 0; return; } }
  s.v += (top - s.v) * (1 - Math.exp(-H * (top > s.v ? s.v < V0 * .9 && s.k <= 1 ? 1.5 : 3.2 : home ? 9 : 4.2)));
  s.vs += (want - s.vs) * (1 - Math.exp(-H * 6.5)); var most = T.half - .95, n = s.side + s.vs * H; if (n > most){ n = most; if (s.vs > 0) s.vs = 0; } if (n < -most){ n = -most; if (s.vs < 0) s.vs = 0; } s.side = n;
  /* the inside of a bend is a little shorter, as on every road, but never worth as much as knowing the words */ var kb = 1 / Math.max(.6, 1 - n * T.bend(s.u)); s.u += s.v * H * (1 + (kb - 1) * INNER) * (s.u < EVEN - FRONT ? s.even : 1);
  if (s.air > 0 && (s.air -= H) <= 0){ s.air = 0; if (!home) boost(s, "ramp", 1, T); }
  things(s, T);
}
function things(s, T){
  var L = T.ramps; if (L && s.nr < L.length && s.u >= L[s.nr].u){ if (Math.abs(s.side - L[s.nr].side) < RAMP){ s.air = AIR; s.done.push("up"); } s.nr++; }
  L = T.gifts; if (L && s.ng < L.length && s.u >= L[s.ng].u){ for (var i = 0; i < 3; i++) if (Math.abs(s.side - L[s.ng].sides[i]) < GIFT){ s.got = [s.ng, i]; s.done.push("got"); } s.ng++; }
}
/* how high above the road, 0..1.9 m: up the ramp, a leap, and always down on the wheels */
function hop(s){ return s.air > 0 ? lift(1 - s.air / AIR) : 0; }
function lift(x){ return x <= 0 || x >= 1 ? 0 : .75 * (1 - x) + 4 * 1.5 * x * (1 - x); }
/* the arches one has driven through since u0 */
function lane(side, lanes, half){ return Math.max(0, Math.min(lanes - 1, Math.floor((side + half) / (2 * half) * lanes))); }
function middle(x, lanes, half){ return -half + 2 * half / lanes * (x + .5); }
/* to the lane one wants: how far to turn */
function to(s, side){ return Math.max(-1, Math.min(1, (side - s.side - s.vs * .11) * .9)); }
/* ── the bots ── how sure they are in each lap, and how long they think. They drive as everybody does: only what they know makes them fast */
var KNOWS = { e: [.80, .58, .44], m: [.93, .80, .66], h: [.99, .95, .88] }, THINK = { e: [1.0, 1.9], m: [.7, 1.4], h: [.4, .9] }, SEAL = { e: [26, 52], m: [17, 34], h: [9, 20] };
var PLAY = { e: [.35, .4, .6, .85], m: [.5, .55, .7, .85], h: [.7, .75, .8, .85] } /* how gladly: a perfect start, a slide in a bend, a ramp, a gift */;
function sure(K, f){ var i = Math.min(1, Math.floor(f)); return K[i] + (K[i + 1] - K[i]) * (f - i); }
function bots(seed, levels, seats, T, arches){
  var B = seats.map(function(i, k){ return driver(seed, i, levels.charAt ? levels.charAt(k) : levels[k], T, arches); }), n = 0, L = B.map(function(b){ return b.s; });
  for (; n < Math.max(13000, 4400 * T.end / T.N); n++){ if (n % 6 === 0) L.forEach(function(s, i){ s.draw = s.u < T.end ? pulls(s, L.filter(function(o){ return o !== s && o.u < T.end; })) : 0; void i; }); var open = 0; B.forEach(function(b){ if (b.step(n, L)) open++; }); if (!open) break; } return B.map(function(b){ return b.end(); });
}
function driver(seed, i, level, T, arches){
  var r = dice((seed ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0), s = start(i), P = [], marks = [], a = 0, home = 0, K = KNOWS[level] || KNOWS.m, W = THINK[level] || THINK.m, G = PLAY[level] || PLAY.m, Q = SEAL[level] || SEAL.m, think = 1.2 + r(), pick = null, aim = s.side, me = r() * 1.5 - .75, late = r() * .16, peek = false, bend = 0, hold = 0, toy = null, over = false, t = 0, wants = {};
  function choose(){ var A = arches[a]; pick = null; if (!A) return; var ok = r() < (peek ? .99 : sure(K, A.f == null ? A.lap : A.f)); peek = false; pick = ok ? A.right : (A.right + 1 + Math.floor(r() * (A.lanes - 1))) % A.lanes; }
  function play(){ /* what lies on the way to the next arch: a ramp, a gift */ var A = arches[a], x = null, near = A ? A.u - s.u : 0; [[T.ramps, s.nr, 2], [T.gifts, s.ng, 3]].forEach(function(q){ var o = q[0] && q[0][q[1]]; if (!o || o.u - s.u > 34 || o.u > (A ? A.u : T.end)) return; var key = q[2] + "." + q[1]; if (wants[key] == null) wants[key] = r() < G[q[2]] ? 1 : 0; if (wants[key]) x = o.sides ? o.sides.reduce(function(m, y){ return Math.abs(y - s.side) < Math.abs(m - s.side) ? y : m; }) : o.side; }); void near; return x; }
  choose(); s.t = -late; if (r() < G[0]) boost(s, "start", 1);
  return { s: s, got: function(what){ if (what === "peek") peek = true; }, step: function(n, L){
    if (over) return false; if (n % 6 === 0) P.push([s.u, s.side, s.v, s.vs, s.air > 0 ? 1 - s.air / AIR : 0, s.kt > 0 ? s.k : 1, s.slide, round(s)]); t += H; if (t <= late) return true;
    if (pick != null && (think -= H) <= 0) aim = middle(pick, arches[a].lanes, T.half) + me * (arches[a].lanes > 2 ? .6 : 1.4); if (n % 6 === 0) toy = play();
    var b = T.bend(s.u + 3), sl = false; if (Math.abs(b) > SLIDE.bend && s.u < T.end){ if (!bend){ bend = 1; hold = r() < G[1] ? .5 + r() * .9 : 0; } if (hold > 0){ hold -= H; sl = true; } } else bend = 0;
    one(s, s.u < T.end ? to(s, toy == null ? aim : toy) : 0, T, sl);
    while (a < arches.length && s.u >= arches[a].u){ var ok = lane(s.side, arches[a].lanes, T.half) === arches[a].right; marks.push({ t: Math.round(t * 1000), i: a, ok: ok }); push(s, ok); gate(s, T, a, ok); a++; think = W[0] + r() * (W[1] - W[0]); choose(); }
    if (s.got){ var ahead = L.filter(function(o){ return o !== s && o.u > s.u; }).length, what = present(seed, s.got[0], i, L.length > 1 ? ahead / (L.length - 1) : 0); s.got = null; if (what === "peek"){ if (pick != null && a < arches.length) pick = arches[a].right; } else if (what === "kind"){ boost(s, "mine", 1, T); var f = null; L.forEach(function(o){ if (o !== s && o.u < s.u && o.u < T.end && (!f || o.u > f.u)) f = o; }); if (f) boost(f, "kind", 1, T); } else boost(s, what, 1, T); }
    s.done.length = 0; if (!home && s.u >= T.end) home = Math.round(t * 1000); if (home && s.v < .01 && n % 6 === 0 && t * 1000 > home + 3000) over = true; return true;
  }, end: function(){ P.push([s.u, s.side, 0, 0, 0, 1, 0, -1]); return { level: level, marks: marks, home: home, right: marks.filter(function(m){ return m.ok; }).length, sealed: home + Math.round((Q[0] + r() * (Q[1] - Q[0])) * 1000), at: function(ms){ var f = Math.max(0, ms / 100), j = Math.min(P.length - 1, Math.floor(f)), k = Math.min(P.length - 1, j + 1), x = Math.min(1, f - j), A = P[j], B = P[k], g = function(i){ return A[i] + (B[i] - A[i]) * x; }; return { u: g(0), side: g(1), v: g(2), vs: g(3), air: B[4] >= A[4] ? g(4) : A[4] + (1 - A[4]) * x, k: g(5), slide: g(6), loop: A[7] >= 0 ? B[7] >= A[7] ? g(7) : Math.min(1, A[7] + x * .1 / LOOP.time) : B[7] >= 0 ? Math.max(0, B[7] - (1 - x) * .1 / LOOP.time) : -1 }; } }; } };
}
function bot(seed, i, level, T, arches){ return bots(seed, [level], [i], T, arches)[0]; }
/* ── side by side ── a lane full of vehicles, and nobody stands in anybody. Only to the eye: whoever is a bot or a friend is drawn a little to the side (off) or a little behind (back) of
   where they are; who is first is counted without it. BODY: half as long and half as wide as each of them is, rider and all (measured).
   L: [{ u, side f, the same .8 s from now nu nf (if known), k: BODY, sl: how much across they go for each metre on (if known), b: { off, back, vo, vb } keeps what it is moved by, me: nobody moves me, last: rolling home }] */
var BODY = { car: [1.65, 1.05], motorbike: [1.5, .75], skateboard: [1.05, .65], hoverboard: [1.4, .8], glider: [1.5, 1.1] };
function apart(L, dt, half){
  L.forEach(function(x){ var b = x.b; x.o = b ? b.off || 0 : 0; x.r = b ? b.back || 0 : 0; x.x = x.y = 0; /* who goes across stands across: as wide as that makes them */ x.w = x.k[1] + Math.min(.7, (x.sl || 0) * x.k[0]); });
  for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) pair(L[i], L[j], j);
  L.forEach(function(x){ var b = x.b; if (!b) return; var s = 1 - Math.exp(-dt * 10), m = half - .9; b.vo = (b.vo || 0) + (most(x.x, 6) - (b.vo || 0)) * s; b.vb = (b.vb || 0) + (most(x.y, x.way ? 9 : 5) - (b.vb || 0)) * s; b.off = Math.max(-m - x.f, Math.min(m - x.f, most(x.o * Math.exp(-dt * (x.way ? 7 : x.last ? 2.6 : .5)) + b.vo * dt, 3.4))); b.back = Math.max(x.way ? -22 : Math.min(-9, x.r) /* a queue for the loop may be longer, and closes up again by and by */, Math.min(9, x.r * Math.exp(-dt * (x.last ? 2.6 : x.way ? 0 : x.r < -5 ? .4 : .15)) + b.vb * dt)); }); firm(L, dt, half);
}
/* and where they still stand in each other after that (a whole field that wants one lane, right after the start), the sums are worked through once more as if they were solid: each pair parts the shorter way, and
   I stay where I steer. FIRM: how quickly, metres a second; BACK, SIDE: and nobody is moved faster than this, so it is a quick step and never a jump, and nobody rolls backwards. Without it a neighbour was in my
   wheel in 6 of 100 looks of the first seconds, now in fewer than one (seen in our own clip on 2 January 2027) */
var ROOM = .3, FIRM = 12, BACK = 10, SIDE = 10;
function firm(L, dt, half){
  var m = half - .9, S = L.map(function(x){ return [x.u + (x.b ? x.b.back : x.r), x.f + (x.b ? x.b.off : x.o)]; }), i, j, n;
  for (n = 0; n < 6; n++) for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++){
    var a = L[i], c = L[j], A = S[i], C = S[j]; if (a.round || c.round || a.way || c.way || !a.b && !c.b) continue; var lx = a.k[0] + c.k[0] + ROOM, wz = a.w + c.w + ROOM, du = C[0] - A[0], ds = C[1] - A[1], pu = lx - Math.abs(du), ps = wz - Math.abs(ds); if (pu <= 0 || ps <= 0) continue;
    var wa = a.b ? c.b ? .5 : 1 : 0, wc = 1 - wa, odd = j % 2 ? -1 : 1, sd = ds || odd, su = du || odd, room = sd > 0 ? wc && m - C[1] > ps * wc || wa && A[1] + m > ps * wa : wc && C[1] + m > ps * wc || wa && m - A[1] > ps * wa;
    if (room && ps < pu * .8){ sd = sd < 0 ? -ps : ps; A[1] = Math.max(-m, Math.min(m, A[1] - sd * wa)); C[1] = Math.max(-m, Math.min(m, C[1] + sd * wc)); } else { su = su < 0 ? -pu : pu; A[0] -= su * wa; C[0] += su * wc; }
  }
  L.forEach(function(x, i){ var b = x.b; if (!b) return; var r = b.back + most(S[i][0] - x.u - b.back, FIRM * dt), o = b.off + most(S[i][1] - x.f - b.off, FIRM * dt); b.back = x.r + Math.max(-BACK * dt, Math.min(12 * dt, r - x.r)); b.off = x.o + most(o - x.o, SIDE * dt); });
}
function most(x, m){ return x < -m ? -m : x > m ? m : x; }
function pair(a, c, j){
  var lx = a.k[0] + c.k[0] + .4 + (a.me && c.u + c.r < a.u ? 1.4 : 0) /* whoever is right behind me would stand between the eye and me */, wz = a.w + c.w + .3, du = c.u + c.r - a.u - a.r, ds = c.f + c.o - a.f - a.o, odd = j % 2 ? -1 : 1, w = a.b ? .5 : 1, au = Math.abs(du) / lx;
  if (!!a.round !== !!c.round && !(a.way && c.way)) return; /* one of them is up in the loop */ if (a.way && c.way){ if (au < 1){ var back = most((lx - Math.abs(du)) * 6, 9) * (du < 0 || !du && odd < 0 ? -1 : 1); c.y += back * w; if (a.b) a.y -= back * w; } return; } /* there is room for one: they go in one behind the other */
  if (au >= 1.5) return; var as = Math.abs(ds), sd = ds < 0 || !ds && odd < 0 ? -1 : 1, su = du < 0 || !du && odd < 0 ? -1 : 1, e = most(Math.max(0, wz * (au < 1 ? 1 : (1.5 - au) * 2) - as) * 5, 6), y = 0;
  /* they are about to cross each other's way, or to want one place: there one falls behind, in good time */
  if (a.nf != null && c.nf != null){ var nd = c.nf + c.o - a.nf - a.o; if (nd * sd < wz * .8){ y = Math.max(0, lx * 1.04 - Math.abs(du)) * 5; e *= nd * sd < 0 ? .3 : .8; } } if (as < wz && au < 1) y = Math.max(y, Math.max(0, lx - Math.abs(du)) * (as < wz * .8 ? 1.6 : .5)); y = most(y, 5);
  c.x += e * sd * w; c.y += y * su * w; if (a.b){ a.x -= e * sd * w; a.y -= y * su * w; }
}
function order(L){ return L.slice().sort(function(a, b){ return a.home && b.home ? a.home - b.home : a.home ? -1 : b.home ? 1 : b.u - a.u; }); }
function wait(n){ return Math.round(Math.max(15, Math.min(30, 9 + n * .55))) * 1000; }
/* ── what a race says of itself ── and what a racer does */
function write(o){ return "1." + Math.round(o.t).toString(36) + "." + o.k.replace(":", "-") + "." + o.seed.toString(36) + "." + o.n + "." + (o.bots || "") + (rounds(o.laps) === LAPS && !o.stunts ? "" : "." + rounds(o.laps) + (o.stunts ? "s" : "")); }
function read(l){ var m = /^1\.([0-9a-z]{7,10})\.(\d{1,2})-(\d{1,2})\.([0-9a-z]{1,7})\.([4-8])\.([emh]{0,7})(?:\.([235])(s)?)?$/.exec(l || ""); if (!m) return null; var k = m[2] + ":" + m[3]; return many(k) && many(k) === +m[5] ? { t: parseInt(m[1], 36), k: k, seed: parseInt(m[4], 36) >>> 0, n: +m[5], bots: m[6], laps: rounds(m[7]), stunts: !!m[8] && STUNTS } : null; }
/* p3 a push for whoever sits in place 3 · a7.1 arch 7, right · f1k2.19 home after so many ms (base 36), so many right · s sealed · r ready · x gone */
function told(x){ var m = /^a(\d{1,2})\.([01])$/.exec(x); if (m) return { what: "arch", i: +m[1], ok: m[2] === "1" }; m = /^f([0-9a-z]{1,6})\.(\d{1,2})$/.exec(x); if (m) return { what: "home", ms: parseInt(m[1], 36), right: +m[2] }; m = /^p([0-7])$/.exec(x); if (m) return { what: "push", seat: +m[1] }; return { r: { what: "ready" }, s: { what: "sealed" }, x: { what: "gone" } }[x] || null; }
/* a race called from outside (circuit-race.js, together): who is in it, on which place, and the bots with the names and faces they had in the lobby. Eight in all; people take the places the bots leave free.
   v: 1 as ever; 2 when it isn't three laps, so that a page from before laps could be chosen stays out of it instead of driving three alone */
var PLACES = [0, 4, 5, 6, 7, 3, 2, 1];
function call(o){
  var P = o && o.people || [], B = o && o.bots || []; if (!o || !many(o.k) || !P.length || P.length + B.length > SEATS) return null; function s(x){ return x == null ? "" : String(x); } function look(x){ return x ? typeof x === "string" ? x : JSON.stringify(x) : ""; }
  var laps = rounds(o.laps); return Object.assign(o.stunts && STUNTS ? { v: 3, r: laps } : laps === LAPS ? { v: 1 } : { v: 2, r: laps }, { k: o.k, seed: 1 + Math.floor(Math.random() * 2147483000), p: P.map(function(x){ return { i: s(x.id), n: s(x.name).slice(0, 40), a: s(x.avatarId), l: look(x.look) }; }), b: B.map(function(x){ var l = s(x.level).charAt(0).toLowerCase(); return { i: s(x.id), h: /[emh]/.test(l) ? l : "m", n: s(x.name).slice(0, 40), a: s(x.avatarId), l: look(x.look) }; }) });
}
function called(c){
  function list(x){ return x ? Object.keys(x).map(function(k){ return x[k]; }) : []; } function who(x){ var l = {}; try { l = JSON.parse(x.l || "{}") || {}; } catch(e){} return { id: String(x.i || ""), name: String(x.n || ""), avatarId: String(x.a || ""), look: l }; }
  var P = list(c && c.p), B = list(c && c.b), n = c ? many(c.k) : 0; if (!n || c.v !== 1 && c.v !== 2 && !(c.v === 3 && STUNTS) || !(c.seed > 0) || !P.length || P.length + B.length > SEATS) return null;
  return { k: c.k, seed: c.seed >>> 0, n: n, laps: rounds(c.v > 1 ? c.r : LAPS), stunts: c.v === 3, bots: B.map(function(b){ return /^[emh]$/.test(b.h) ? b.h : "m"; }).join(""), cast: B.map(who), people: P.map(function(x, i){ return Object.assign(who(x), { seat: PLACES[i] }); }) };
}
/* one racer's line: race; when said; seat in 13 Overworld; the start they know of; ready; arches so far, 1 right 0 not; where: u, side, speed, ms after the start; home: ms.right; sealed; push: place.how many; left */
function line(o){ var z = function(x){ return Math.max(0, Math.round(x || 0)).toString(36); }, d = o.drive; return [z(o.seed), z(o.at), o.world || "", o.t ? z(o.t) : "", o.ready ? 1 : "", o.marks || "", d ? [d.u * 10, d.side * 10, d.v * 10, d.t].map(Math.round).join(",") : "", o.home ? z(o.home) + "." + (o.right || 0) : "", o.sealed ? 1 : "", o.push || "", o.left ? 1 : ""].join(";"); }
function unline(x){
  var a = String(x || "").split(";"), n = function(s){ return /^[0-9a-z]{1,11}$/.test(s) ? parseInt(s, 36) : 0; }; if (a.length !== 11 || !n(a[0]) || !n(a[1])) return null; var d = /^(-?\d{1,6}),(-?\d{1,4}),(-?\d{1,4}),(-?\d{1,8})$/.exec(a[6]), h = /^([0-9a-z]{1,6})\.(\d{1,2})$/.exec(a[7]), p = /^([0-7])\.(\d{1,4})$/.exec(a[9]);
  return { seed: n(a[0]), at: n(a[1]), world: /^\w{1,12}$/.test(a[2]) ? a[2] : "", t: n(a[3]), ready: a[4] === "1", marks: /^[01]{0,40}$/.test(a[5]) ? a[5] : "", drive: d ? { u: d[1] / 10, side: d[2] / 10, v: d[3] / 10, t: +d[4] } : null, home: h ? parseInt(h[1], 36) : 0, right: h ? +h[2] : 0, sealed: a[8] === "1", push: p ? { seat: +p[1], n: +p[2] } : null, left: a[10] === "1" };
}
/* where somebody is of whom one only hears a word a second: on from the last word, and softly over from where they were drawn until then. d: the last word, was: where they were drawn as it came */
/* o { L, marks }: a race with loops. A loop is metres of road as well, for whoever had its words right: "far" counts them in, u doesn't */
function guess(d, was, ms, seat, o){
  var g = grid(seat), side, u, vs = 0, len = LOOP.time * LOOP.v, my = o ? o.L.filter(function(l){ return o.marks[l.arch]; }) : []; if (!d) return { u: g.u, far: g.u, side: g.side, v: 0, vs: 0, loop: -1 }; var in_ = d.v < 0, v = in_ ? LOOP.v : d.v, n0 = my.filter(function(l){ return d.u > l.u || d.u === l.u && !in_; }).length; u = d.u + n0 * len + (in_ ? (-d.v - 1) / 10 * len : 0) + v * Math.max(0, Math.min(2.5, (ms - d.t) / 1000)); side = d.side;
  if (was){ var q = Math.max(0, Math.min(1, (ms - was.t) / 700)), k = q * q * (3 - 2 * q); u = (was.u + was.v * q * .7) * (1 - k) + u * k; side = was.side + (side - was.side) * k; vs = (d.side - was.side) * 6 * q * (1 - q) / .7; }
  var far = u, p = -1, n = 0; my.some(function(l){ if (u <= l.u) { if (d.u < l.u && l.u - d.u < 20) side = d.side + (LOOP.side[0] - d.side) * soft((u - d.u) / (l.u - d.u)); return true; } if (u < l.u + len){ p = (u - l.u) / len; u = l.u; side = LOOP.side[0] + (LOOP.side[1] - LOOP.side[0]) * soft(p); vs = 0; return true; } u -= len; n++; }); if (n > n0 || in_ && p < 0) side = LOOP.side[1]; return { u: u, far: far, side: side, v: v, vs: vs, loop: p };
}
var CORE = { LAPS: LAPS, ROUNDS: ROUNDS, rounds: rounds, gone: gone, SEATS: SEATS, V0: V0, COUNT: COUNT, many: many, measure: measure, dice: dice, words: words, bare: bare, cut: cut, plan: plan, signs: signs, question: question, grid: grid, park: park, start: start, rail: rail, push: push, boost: boost, green: green, course: course, track: track, present: present, pulls: pulls, hop: hop, lift: lift, PUSH: PUSH, QUIET: QUIET, AIR: AIR, SLIDE: SLIDE, lane: lane, middle: middle, to: to, bot: bot, bots: bots, KNOWS: KNOWS, PLAY: PLAY, gate: gate, stunt: stunt, round: round, along: along, LOOP: LOOP, get STUNTS(){ return STUNTS; }, apart: apart, BODY: BODY, order: order, wait: wait, write: write, read: read, told: told, PLACES: PLACES, call: call, called: called, line: line, unline: unline, guess: guess };
//__RACE_END__
root.TPCircuitRaceCore = CORE; if (typeof module !== "undefined") module.exports = CORE;
})(typeof window !== "undefined" ? window : globalThis);
