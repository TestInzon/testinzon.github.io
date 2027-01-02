/* circuit-wheel.js · a race at the circuit driven with the controls of 13 Universe: stick or keys, Boost, Jump and drift
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "Will driving the map be using overworld driving controls?", and a yes to the world's controls: nobody has to learn a second way to drive. So the vehicle moves by the very
   numbers of the world (ride-core.js, TPRide.step: how it bends, hops, slides and boosts), only the road under it is laid out straight: u along it, side across it, and its bends turn the
   vehicle as a bend does. What is counted (arches, gifts, ramps, who is where) stays with circuit-race-core.js, so friends and bots meet in the same race whoever drives how.
     TPCircuitWheel.ON                 false: every race is driven as before, the road carries one and one taps (circuit-race.js)
     .start(s)                         s: a racer of TPCircuitRaceCore.start → the same, with a vehicle under it (s.r)
     .drive(s, I, dt, T)               on by dt.   I: { turn -1..1 (right is +), go -1..1, boost, jump, aim: side one wants to reach (the words that were tapped) or null }
     .push(s, ok)                      after an arch: right fills the Boost (FILL, the third in a row BIG more), wrong is slow for a moment, as ever
   Who doesn't touch the stick isn't left behind: then it steers by itself, to the words that were tapped or along the road where it is, by the same wheel a hand has. Nobody has to hold "go".
   All vehicles drive alike here (KIND), as in every race. The Boost is filled by words alone, never by waiting: who knows the verse wins. Checked by tests/check-v2-circuit-wheel.js: 200 races, tapped and steered. */
(function(root){
"use strict";
var K = root.TPCircuitRaceCore || (typeof require === "function" ? require("./circuit-race-core.js") : null), P = null;
var H = 1 / 60, FILL = .46, BIG = .25, KIND = null, WIDE = 13, LEAD = 5, SLOW = [.42, 1.6], FLAT = { y: function(){ return 0; }, clear: function(){ return true; }, kind: function(){ return "road"; } }, MAY = { boost: true, jump: true, drift: true };
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
/* one vehicle for all: the car of the world, a little keener to gather speed and with better tyres, for the bends of a race track */
function kind(){ if (!KIND){ P = root.TPRide || (typeof require === "function" ? (require("./ride-core.js"), root.TPRide || require("./ride-core.js")) : null) /* the vehicles come after the race (ride.js) */; KIND = P.KINDS.race = Object.assign({}, P.KINDS.car, { most: 16.5, brake: 10, roll: .80, air: .0020, round: 3.7, spin: 0, back: 4, push: 60, drift: .12, ease: 0 /* its own numbers, whatever the world's car does (2 Jan 2027) */, top: 13.3, pick: 26, grip: 32, quick: 10, kind: 9 }); P.GROUND.road.race = [1, 1, 1]; } return KIND; }
function start(s){ kind(); s.r = P.start("race", -s.side, 0, 0, 0); s.r.fuel = s.r.hop = s.r.dr = s.r.ch = 0; s.r.may = Object.assign({}, MAY); s.keep = s.side; s.idle = 9; return s; }
/* how far the wheel has to be turned to go round with the road, or to come round by w (radians a second, to the right) */
function radius(V, v){ var wide = v * v / V.grip; return Math.pow(Math.pow(V.round, 4) + Math.pow(wide, 4), .25); }
function wheel(s, V, v, w){ var r = s.r; if (r.dr) return clamp((Math.abs(w) * (Math.sign(w) === r.dr ? 1 : -1) / (Math.max(.1, v) / Math.max(V.round * 1.3, v * v / (V.grip * 1.3))) - .78) / .44, -1, 1) * r.dr; return w * radius(V, v) / Math.max(1, v); }
function one(s, I, T){
  var r = s.r, V = KIND; if (s.u >= T.end || !r){ if (r && !s.over){ s.over = true; r.hop = r.dr = 0; r.pw = false; } K.rail(s, 0, H, T, false); return; }
  if (s.st){ s.t += H; var was = s.side; K.stunt(s, T, H); r.v = s.v; r.q = clamp(-Math.atan2((s.side - was) / H, Math.max(9, s.v)), -.7, .7); r.turn = r.hop = r.dr = 0; r.pw = s.fast = false; s.keep = s.side; if (!s.st){ r.q = 0; r.held = true; if (s.done[s.done.length - 1] === "out") boost(s, "loop"); } things(s, T); return; } /* round the loop or through the mud beside it: nobody steers there */
  s.t += H; var b = T.bend(s.u + 1.5), v = Math.max(0, r.v), off = -r.q /* how far it points to the right of the road */, most = T.half - .95, hand = Math.abs(I.turn || 0) > .12 ? I.turn : 0, slow = false;
  if (s.kt > 0){ s.kt -= H; slow = s.k < 1; if (s.kt <= 0){ s.k = 1; s.kt = 0; } } if (s.wait && !(s.kt > 0 && s.k < 1)){ var w_ = s.wait; s.wait = null; given(s, w_[1], w_[2]); }
  /* the wheel: with the road, and then to where the hand or the tapped words want it */
  V.round = r.dr ? WIDE : 3.7; /* a slide round these bends is a long one */ var want, turn; if (hand){ s.idle = 0; s.aim = null; want = hand * .62; s.keep = clamp(s.side + s.vs * .35, -most, most); } else { s.idle += H; if (I.aim != null) s.keep = I.aim; want = clamp((clamp(s.keep, -most, most) - s.side) * .25, -.6, .6); }
  var edge = Math.abs(s.side) - (most - 1.1); if (edge > 0 && want * s.side > 0) want *= clamp(1 - edge / 1.1, 0, 1); /* the soft edge: the nearer, the more it turns back along the road */
  var w = b * v + (want - off) * (hand ? 5.2 : 4.4); turn = clamp(wheel(s, V, v, w), -1, 1); if (s.air > 0) turn *= .4;
  r.x = -s.side; r.z = 0; var f0 = r.fuel, go = I.go < -.35 ? I.go : 1; r.may.boost = !slow && !(s.air > 0); r.may.jump = r.may.drift = !(s.air > 0); if (r.dry && r.fuel >= P.PLAY.least) r.dry = false;
  if (r.fuel >= .999) s.full = true; else if (r.fuel <= 0 || slow) s.full = false; /* a full one goes off by itself: who taps the words and presses nothing else loses nothing they know */
  P.step(r, { go: go, turn: turn, boost: !!I.boost || !!s.full, jump: !!I.jump }, FLAT, H); var used = r.said; for (var i = 0; i < used.length; i++) s.did.push(used[i]);
  if (r.dr) r.q += (-want - r.q) * (1 - Math.exp(-H * LEAD)); /* and in a slide one still gets to the words one wants */
  if (r.fuel > f0) r.fuel = f0; /* neither waiting nor sliding fills it: words do */ if (r.v < 0) r.v = 0; if (slow) r.v += (K.V0 * s.k - r.v) * (1 - Math.exp(-H * 4.2)) * (r.v > K.V0 * s.k ? 1 : 0);
  /* where it came to on the road */
  var side = -r.x, du = r.z, in_ = 1 / Math.max(.6, 1 - side * b); r.q += b * du; r.q = clamp(r.q, -1, 1); s.vs = (side - s.side) / H; if (Math.abs(side) > most){ var m = Math.sign(side); side = m * most; if (-r.q * m > 0) r.q *= Math.exp(-H * 9); s.vs = 0; }
  s.side = side; s.u += du * (1 + (in_ - 1) * .2) * (s.u < 57 ? s.even : 1); s.v = r.v; s.slide += ((r.dr || 0) - s.slide) * (1 - Math.exp(-H * 7)); s.bank = r.dr ? Math.min(1, r.ch / P.PLAY.full[1]) : 0; s.fast = !!r.pw;
  if (s.air > 0 && (s.air -= H) <= 0){ s.air = 0; boost(s, "ramp"); }
  things(s, T);
}
function things(s, T){
  var i, L = T.ramps; if (L && s.nr < L.length && s.u >= L[s.nr].u){ if (Math.abs(s.side - L[s.nr].side) < 1.7){ s.air = K.AIR; s.done.push("up"); } s.nr++; }
  L = T.gifts; if (L && s.ng < L.length && s.u >= L[s.ng].u){ for (i = 0; i < 3; i++) if (Math.abs(s.side - L[s.ng].sides[i]) < 1.25){ s.got = [s.ng, i]; s.done.push("got"); } s.ng++; }
}
function drive(s, I, dt, T){ s.did = s.did || []; s.wr = (s.wr || 0) + dt; while (s.wr >= H - 1e-9){ s.wr -= H; one(s, I, T); } return s; }
/* every other push of a race (a start, a ramp, a gift, from a friend): the world's own push out of a drift, as long as it was worth before */
function given(s, k, t){ if (s.kt > 0 && s.k < 1){ s.wait = ["", k, t]; return; } s.r.tb = Math.max(s.r.tb || 0, (k - 1) / (P.PLAY.more - 1) * t); }
function boost(s, name, much){ if (!s.r || s.over) return; var p = K.PUSH[name]; if (!p) return; var m = much == null ? 1 : much; given(s, 1 + (p[0] - 1) * (.45 + .55 * m), p[1] * (.45 + .55 * m)); s.done.push(name); }
function push(s, ok){ if (!ok){ s.run = 0; s.k = SLOW[0]; s.kt = SLOW[1]; s.r.tb = 0; s.done.push("no"); return "no"; } s.run++; var big = s.run >= 3; if (big) s.run = 0; if (s.k < 1){ s.k = 1; s.kt = 0; } s.r.fuel = Math.min(1, s.r.fuel + FILL + (big ? BIG : 0)); s.done.push(big ? "big" : "yes"); return big ? "big" : "yes"; }
var T_ = { ON: true, start: start, drive: drive, push: push, boost: boost, FILL: FILL, BIG: BIG, get KIND(){ return kind(); } };
if (typeof module !== "undefined" && module.exports) module.exports = T_; root.TPCircuitWheel = T_;
})(typeof window !== "undefined" ? window : globalThis);
