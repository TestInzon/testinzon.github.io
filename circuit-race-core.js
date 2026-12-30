/* circuit-race-core.js · a race at the race day circuit in numbers: how a verse fades from lap to lap, which arch holds what, how everybody drives, what the bots know
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "should we allow actual racing at the racing?", "But the racing should incorporate sealing somehow." The plan: 13pages/friends-together/world/circuit/RACE.md.
   Everything in here comes out the same on every page, from the race's own number (seed): so nobody has to run a race for the others, the bots drive alike everywhere, and whoever opened it may leave.
     many(key)                        into how many pieces a verse is cut for a race, the same in every Bible version; 0: too long to race
     cut(text, n)                     exactly n pieces, where the sentence breathes
     plan(seed, n)                    → [{ lap, i, lanes, right, by: [j, …] }, …]  every arch of the race, in order
     signs(parts, A, seed)            → what stands on that arch, faded as its lap has it. right words: parts[A.i]
     grid(i) park(i)                  { u, side } where one starts, and where one comes to rest
     start(i) rail(s, turn, dt, T)    one racer; T: { N, bend(u), half }.   turn -1..1: to which side      push(s, ok) after an arch
     bot(seed, i, level, T, arches)   → { at(ms) → { u, side, v, vs }, marks: [{ t, i, ok }], home, sealed }  times in ms after the start
     apart(L, dt, half)               a lane full of vehicles: moves those apart, to the eye, who would stand in each other
     order(list)                      who is where: [{ u, home }] → the list, the first one first
     write(o) read(line)              what a race says of itself: "1.start.5-9.seed.n.bots"
     wait(words)                      how long one reads together before the start, ms
   Checked by tests/check-v2-circuit-race.js. */
(function(root){
"use strict";
//__RACE_START__
var LAPS = 3, SEATS = 8, V0 = 13, LANES = [2, 3, 3], COUNT = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
/* one figure for each verse of Revelation, from the shortest of the three versions (node tools/race-many.js) */
var MANY = "87880088888878888860886686068086006808886888668660808060008806887806886088880007888887806006880688688070880867886008888880888850786686860878800888886868886888608806888860800888886808888880608808868088868080608680088888840887088888880688880060006608880886888888687868868888688868888868007888688886808868888888888860080008886888888088660788808860070688880866880880808888787076888887668808608808608688808886";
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
/* every arch of a race. The right lane is never the same one three times running; beside it stand pieces near by, those still to come before those gone by */
function plan(seed, n){
  var r = dice(seed), o = [], last = [-1, -1];
  for (var lap = 0; lap < LAPS; lap++) for (var i = 0; i < n; i++){
    var lanes = Math.min(LANES[lap], n), x = Math.floor(r() * lanes); if (x === last[0] && x === last[1]) x = (x + 1 + Math.floor(r() * (lanes - 1))) % lanes; last = [last[1], x];
    var L = []; for (var j = 0; j < n; j++) if (j !== i) L.push([j, (j > i ? j - i : (i - j) * 1.5 + 2) + (j === i - 1 ? 3 : 0) + r() * 4]); L.sort(function(a, b){ return a[1] - b[1]; }); o.push({ lap: lap, i: i, lanes: lanes, right: x, by: L.map(function(e){ return e[0]; }) });
  } return o;
}
/* what is left of a piece: lap 1 all of it, lap 2 some of its words, lap 3 the first letter of each. more: so many letters more, when two would look alike */
var HANGUL = /[가-힣]/;
function letters(w, k){ var m = /^([^\p{L}\p{N}]*)([\p{L}\p{N}'’\-]+)/u.exec(w); if (!m) return w; var s = Array.from(m[2]); return s.length <= k ? s.join("") : s.slice(0, k).join("") + "_"; }
function fade(piece, lap, seed, more){
  var W = words(piece); more = more || 0; if (!lap) return piece; if (lap > 1) return W.map(function(w){ return letters(w, 1 + more); }).join(" ");
  if (W.length < 2) return letters(W[0], Math.max(1, Math.round(bare(W[0]).length * .4)) + more); var hide = Math.max(1, Math.floor(W.length / 2) - more), r = dice(seed), L = W.map(function(w, i){ return [i, bare(w).length * (LOOSE.test(bare(w)) ? .3 : 1) + r() * 5]; }).sort(function(a, b){ return b[1] - a[1]; }), H = {}; L.slice(0, hide).forEach(function(e){ H[e[0]] = 1; });
  return W.map(function(w, i){ return H[i] ? "___" : w; }).join(" ").replace(/___(?: ___)+/g, "______");
}
function signs(parts, A, seed){
  var me = bare(parts[A.i]), seen = {}, P = [A.i]; seen[me] = 1; A.by.forEach(function(j){ var b = bare(parts[j]); if (P.length < A.lanes && !seen[b]){ seen[b] = 1; P.push(j); } });
  for (var more = 0; more < 5; more++){ var T = P.map(function(j){ return fade(parts[j], A.lap, (seed ^ (A.lap * 97 + j * 31)) >>> 0, more); }), S = {}; T.forEach(function(t){ S[t.toLowerCase()] = 1; }); if (Object.keys(S).length === T.length) break; }
  if (more === 5) T = P.map(function(j){ return parts[j]; }); while (T.length < A.lanes) T.push("");      // a verse that says the same all through: an empty arch is never the right one
  var o = T.slice(1); o.splice(A.right, 0, T[0]); return o;
}
/* ── how everybody drives ── u: metres along the road since the line, side: metres to the right of its middle, v: along, vs: to the side; k: how hard it goes just now, for kt seconds */
var PUSH = { yes: [1.24, 1.8], no: [.42, 1.3] }, H = 1 / 60, FRONT = 3, ROW = 4.4, EVEN = 60, INNER = .2;
function grid(i){ var c = i % 4; return { u: -FRONT - (i > 3 ? ROW : 0), side: [-1.35, 1.35, -4.05, 4.05][c] }; }
function park(i){ return { u: 48 - 5.4 * (i >> 1), side: i % 2 ? 2.7 : -2.7 }; }
function start(i){ var g = grid(i); return { i: i, u: g.u, side: g.side, v: 0, vs: 0, k: 1, kt: 0, t: 0, rest: 0, even: i > 3 ? (EVEN + ROW) / EVEN : 1 }; }
function push(s, ok){ var p = PUSH[ok ? "yes" : "no"]; s.k = p[0]; s.kt = p[1]; }
/* T.end: metres to the last line; behind it everybody rolls to a place of their own */
function rail(s, turn, dt, T){
  s.rest += dt; while (s.rest >= H - 1e-9){ s.rest -= H; s.t += H; one(s, Math.max(-1, Math.min(1, turn || 0)), T); } return s;
}
function one(s, turn, T){
  var home = s.u >= T.end, top = V0 * s.k, want = turn * 7.6, p; if (s.kt > 0 && (s.kt -= H) <= 0) s.k = 1;
  if (home){ p = park(s.i); var far = T.end + p.u - s.u; top = far > 0 ? Math.min(V0, Math.sqrt(2 * 3.4 * far) + .15) : 0; want = Math.max(-3, Math.min(3, (p.side - s.side) * 1.4)) * Math.min(1, s.v / 3); if (far <= .02){ s.v = s.vs = 0; return; } }
  s.v += (top - s.v) * (1 - Math.exp(-H * (top > s.v ? s.v < V0 * .9 && s.k <= 1 ? 1.5 : 3.2 : home ? 9 : 4.2)));
  s.vs += (want - s.vs) * (1 - Math.exp(-H * 6.5)); var most = T.half - .95, n = s.side + s.vs * H; if (n > most){ n = most; if (s.vs > 0) s.vs = 0; } if (n < -most){ n = -most; if (s.vs < 0) s.vs = 0; } s.side = n;
  /* the inside of a bend is a little shorter, as on every road, but never worth as much as knowing the words */ var kb = 1 / Math.max(.6, 1 - n * T.bend(s.u)); s.u += s.v * H * (1 + (kb - 1) * INNER) * (s.u < EVEN - FRONT ? s.even : 1);
}
/* the arches one has driven through since u0 */
function lane(side, lanes, half){ return Math.max(0, Math.min(lanes - 1, Math.floor((side + half) / (2 * half) * lanes))); }
function middle(x, lanes, half){ return -half + 2 * half / lanes * (x + .5); }
/* to the lane one wants: how far to turn */
function to(s, side){ return Math.max(-1, Math.min(1, (side - s.side - s.vs * .11) * .9)); }
/* ── the bots ── how sure they are in each lap, and how long they think. They drive as everybody does: only what they know makes them fast */
var KNOWS = { e: [.80, .58, .44], m: [.93, .80, .66], h: [.99, .95, .88] }, THINK = { e: [1.0, 1.9], m: [.7, 1.4], h: [.4, .9] }, SEAL = { e: [26, 52], m: [17, 34], h: [9, 20] };
function bot(seed, i, level, T, arches){
  var r = dice((seed ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0), s = start(i), P = [], marks = [], a = 0, home = 0, K = KNOWS[level] || KNOWS.m, W = THINK[level] || THINK.m, think = 1.2 + r(), pick = null, aim = s.side, me = r() * 1.5 - .75, late = r() * .16;
  function choose(){ var A = arches[a]; pick = null; if (!A) return; var ok = r() < K[A.lap]; pick = ok ? A.right : (A.right + 1 + Math.floor(r() * (A.lanes - 1))) % A.lanes; }
  choose(); s.t = -late; s.rest = 0; var t = 0; for (var n = 0; n < 16000; n++){ if (n % 6 === 0) P.push([s.u, s.side, s.v, s.vs]); t += H; if (t > late){ if (pick != null && (think -= H) <= 0) aim = middle(pick, arches[a].lanes, T.half) + me * (arches[a].lanes > 2 ? .6 : 1.4); one(s, s.u < T.end ? to(s, aim) : 0, T); }
    while (a < arches.length && s.u >= arches[a].u){ var ok = lane(s.side, arches[a].lanes, T.half) === arches[a].right; marks.push({ t: Math.round(t * 1000), i: a, ok: ok }); push(s, ok); a++; think = W[0] + r() * (W[1] - W[0]); choose(); }
    if (!home && s.u >= T.end) home = Math.round(t * 1000); if (home && s.v < .01 && n % 6 === 0 && t * 1000 > home + 3000) break; }
  P.push([s.u, s.side, 0, 0]); var Q = SEAL[level] || SEAL.m; return { level: level, marks: marks, home: home, right: marks.filter(function(m){ return m.ok; }).length, sealed: home + Math.round((Q[0] + r() * (Q[1] - Q[0])) * 1000), at: function(ms){ var f = Math.max(0, ms / 100), j = Math.min(P.length - 1, Math.floor(f)), k = Math.min(P.length - 1, j + 1), x = Math.min(1, f - j), A = P[j], B = P[k]; return { u: A[0] + (B[0] - A[0]) * x, side: A[1] + (B[1] - A[1]) * x, v: A[2] + (B[2] - A[2]) * x, vs: A[3] + (B[3] - A[3]) * x }; } };
}
/* ── side by side ── a lane full of vehicles, and nobody stands in anybody. Only to the eye: whoever is a bot or a friend is drawn a little to the side (off) or a little behind (back) of
   where they are; who is first is counted without it. BODY: half as long and half as wide as each of them is, rider and all (measured).
   L: [{ u, side f, the same .8 s from now nu nf (if known), k: BODY, b: { off, back, vo, vb } keeps what it is moved by, me: nobody moves me, last: rolling home }] */
var BODY = { car: [1.65, 1.05], motorbike: [1.5, .75], skateboard: [1.05, .65], hoverboard: [1.4, .8], glider: [1.5, 1.1] };
function apart(L, dt, half){
  L.forEach(function(x){ var b = x.b; x.o = b ? b.off || 0 : 0; x.r = b ? b.back || 0 : 0; x.x = x.y = 0; });
  for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) pair(L[i], L[j], j);
  L.forEach(function(x){ var b = x.b; if (!b) return; var s = 1 - Math.exp(-dt * 10), m = half - .9; b.vo = (b.vo || 0) + (most(x.x, 6) - (b.vo || 0)) * s; b.vb = (b.vb || 0) + (most(x.y, 5) - (b.vb || 0)) * s; b.off = Math.max(-m - x.f, Math.min(m - x.f, most(x.o * Math.exp(-dt * (x.last ? 2.6 : .5)) + b.vo * dt, 3.4))); b.back = Math.max(-9, Math.min(4, x.r * Math.exp(-dt * (x.last ? 2.6 : .15)) + b.vb * dt)); });
}
function most(x, m){ return x < -m ? -m : x > m ? m : x; }
function pair(a, c, j){
  var lx = a.k[0] + c.k[0] + .4 + (a.me && c.u + c.r < a.u ? 1.4 : 0) /* whoever is right behind me would stand between the eye and me */, wz = a.k[1] + c.k[1] + .3, du = c.u + c.r - a.u - a.r, ds = c.f + c.o - a.f - a.o, odd = j % 2 ? -1 : 1, w = a.b ? .5 : 1, au = Math.abs(du) / lx;
  if (au >= 1.5) return; var as = Math.abs(ds), sd = ds < 0 || !ds && odd < 0 ? -1 : 1, su = du < 0 || !du && odd < 0 ? -1 : 1, e = most(Math.max(0, wz * (au < 1 ? 1 : (1.5 - au) * 2) - as) * 5, 6), y = 0;
  /* they are about to cross each other's way, or to want one place: there one falls behind, in good time */
  if (a.nf != null && c.nf != null){ var nd = c.nf + c.o - a.nf - a.o; if (nd * sd < wz * .8){ y = Math.max(0, lx * 1.04 - Math.abs(du)) * 5; e *= nd * sd < 0 ? .3 : .8; } } if (as < wz && au < 1) y = Math.max(y, Math.max(0, lx - Math.abs(du)) * (as < wz * .8 ? 1.6 : .5)); y = most(y, 5);
  c.x += e * sd * w; c.y += y * su * w; if (a.b){ a.x -= e * sd * w; a.y -= y * su * w; }
}
function order(L){ return L.slice().sort(function(a, b){ return a.home && b.home ? a.home - b.home : a.home ? -1 : b.home ? 1 : b.u - a.u; }); }
function wait(n){ return Math.round(Math.max(15, Math.min(30, 9 + n * .55))) * 1000; }
/* ── what a race says of itself ── and what a racer does */
function write(o){ return "1." + Math.round(o.t).toString(36) + "." + o.k.replace(":", "-") + "." + o.seed.toString(36) + "." + o.n + "." + (o.bots || ""); }
function read(l){ var m = /^1\.([0-9a-z]{7,10})\.(\d{1,2})-(\d{1,2})\.([0-9a-z]{1,7})\.([4-8])\.([emh]{0,7})$/.exec(l || ""); if (!m) return null; var k = m[2] + ":" + m[3]; return many(k) && many(k) === +m[5] ? { t: parseInt(m[1], 36), k: k, seed: parseInt(m[4], 36) >>> 0, n: +m[5], bots: m[6] } : null; }
/* a7.1 arch 7, right · f1k2.19 home after so many ms (base 36), so many right · s sealed · r ready · x gone */
function told(x){ var m = /^a(\d{1,2})\.([01])$/.exec(x); if (m) return { what: "arch", i: +m[1], ok: m[2] === "1" }; m = /^f([0-9a-z]{1,6})\.(\d{1,2})$/.exec(x); if (m) return { what: "home", ms: parseInt(m[1], 36), right: +m[2] }; return { r: { what: "ready" }, s: { what: "sealed" }, x: { what: "gone" } }[x] || null; }
var CORE = { LAPS: LAPS, SEATS: SEATS, V0: V0, COUNT: COUNT, many: many, measure: measure, dice: dice, words: words, bare: bare, cut: cut, plan: plan, fade: fade, signs: signs, grid: grid, park: park, start: start, rail: rail, push: push, lane: lane, middle: middle, to: to, bot: bot, apart: apart, BODY: BODY, order: order, wait: wait, write: write, read: read, told: told };
//__RACE_END__
root.TPCircuitRaceCore = CORE; if (typeof module !== "undefined") module.exports = CORE;
})(typeof window !== "undefined" ? window : globalThis);
