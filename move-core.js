/* move-core.js · running, jumping and climbing on foot, worked out in small even steps
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "Walking running jumping mechanics … to make movements satisfying and without limit", "travelling satisfyingly and addictingly easy".
   One stick and one button do all of it, and nobody can be hurt or lose:
     run        speed builds up, stays through turns and landings, grows downhill and in a good rhythm, and fades slowly
     jump       held longer it goes higher. Again right after landing, on the run: a second one, higher, and a third, highest of all, with a somersault
     leap       the button again in the air: flat and far, once in each jump (from a stand: a twirl that hangs a moment)
     wall       the button beside a wall: off it and up again, as often as there are walls
     climb      walk or jump against a wall, a trunk or a cliff and push on: up it goes, as high as it is. The button there: a spurt upwards; the stick let go: one holds on; pulled away: down
     ledge      hands find an edge by themselves and pull up; a low thing in the way of a runner is taken in the stride
     skid       turned round at full speed the feet slide; a jump out of that goes high, over one's own back
     slide      whatever is too steep to stand on is slid down, with steering, and a jump out of it at any time
     swim       deep water carries; the button is a stroke, and near the bank or a boat a leap out
     dive       under the water, wherever it is deep enough (I.under begins it): one glides along a little over the bed, the button held goes up, and on top one swims on
     bounce     what is soft throws one up again, higher for whoever holds the button
     chute      the long slide down the Mountain (mountain-slide.js): it carries, the stick steers, the button hops
   Pressed a little too early or too late still counts (EARLY, LATE).
   No page, no 3D, no Firebase: tests/check-v2-move.js runs it as it is. Every device works in steps of 1/60 s whatever its pictures a second, so all move alike, and a
   page that hears a line of this (write) goes on from there with the very same sums (seen): a whole jump is one line.
     G    { bed(x, z): how high the bed lies under the water there, also below a bridge, or -99, level(x, z): the water's surface,
            floor(x, z, y): how high whoever is at y stands there, wall(x, z, y): how high what is in the way there reaches, kind(x, z, y), sea(x, z): the water's surface where one swims or null,
            out(x, z): beyond the end of the land, back(x, z): far out at sea, which way the current carries one home, or null, who(x, z): somebody or something that nobody climbs by just pushing, soft(x, z, y): 0 to 1, how much it throws back,
            chute(x, z, y), ride(s, I, dt): a slide there and one step on it }
     TPMove.start(x, y, z, q)     s, all there is to know         TPMove.step(s, I, G, dt)     I = { x, z: which way and how far the stick is pushed, 0 to 1, run, down: the button }
     s.did = [[what, how strong], …]     what happened in this step: jump, land, skid, leap, kick, climb, spurt, grab, over, splash, stroke, bounce, slide, chute, hop, fly; of one's own moves nap, crouch, spring, zig, dig, pop, ball, race, flip, joy, float, reach; of tapping on: spin, paddle, more, boing, snug
     s.who   whose own move it is ("roo", "wally", "koda", "wommy"; own-moves.js), with I.own: that button is held; s.tap: how often it was tapped since the last step.
       Every tap counts (the owner, 30 Dec 2026: "so I can spam "spring" or "zigzag" etc."): on the ground it is their move, in the air the dive that Jump has, then somersaults, in the water a spurt. Nothing of it
       gives height without ground, a wall or the water beneath: a dive once in each jump, a somersault none at all
     TPMove.write(s, t, I) / .read(line)      TPMove.seen(m, G).at(now)      TPMove.off(a, b)                  no page trusts a line: read() gives null for anything else */
(function(root){
"use strict";
var DT = 1 / 60, TAU = Math.PI * 2;
var M = {
  walk: 3.0, brisk: 3.9, run: 6.0, most: 8.6, swift: 1.3 /* so much faster after a drink at the well (fount-core.js) */,      /* m/s: a stroll at the stick's half, who keeps walking gets brisk, a sprint, and what a hill, a leap and a good rhythm add at most */
  quick: 26, gather: 9.5, stop: 15, fade: 1.5,     /* m/s2: up to a walk, from there to a run, nobody pushes, and how slowly what is above a run fades */
  up: 20, cut: 2.7, down: 27, fall: 17,            /* gravity while the button is held, how many times that once it's let go, and coming down; m/s at most */
  high: [1.75, 2.5, 3.8], side: 3.1, kick: 2.3,    /* metres, held to the end */
  leap: 2.4, leapUp: 3.4, leapG: 15, away: 4.6,    /* a leap adds speed and floats; off a wall */
  step: .5,  r: .22, hands: 1.55,                  /* goes up without noticing, half as wide as somebody is, how high above the feet the hands find an edge */
  steep: 1.32, late: .13, early: .16, rhythm: .24, /* rise a metre that nobody stands on; seconds */
  climb: 2.5, dash: 3.7, spurt: 6.2,               /* m/s up a wall, sprinting, and what the button adds for a moment */
  swim: 2.3, dive: 5.2, fins: 5.2, chin: 1.0, room: 1.9, sink: 2.1, lift: 2.8, /* so deep the water has to be to dive in it; m/s down and up */                 /* m/s in the water; Lumi, Paddy and Finn, on top and under it, in the reef too; how deep one lies in it */
};
/* born in the water (the owner, 29 Dec 2026: "Allow swimmers like lumi paddy and finn to swim faster and dive without helmet") */
var FINS = { finn: 1, paddy: 1, lumi: 1 };
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
function turnTo(a, b){ var d = b - a; return d - Math.round(d / TAU) * TAU; }
function up(h, g){ return Math.sqrt(2 * (g || M.up) * h); }
function start(x, y, z, q){ return { x: x, y: y, z: z, vx: 0, vy: 0, vz: 0, q: q || 0, on: true, mode: "ground", kind: "", n: 0, t: 0, air: 0, since: 9, press: 9, was: false, held: false, leapt: false, warm: 0, off: 0, wall: 9, wx: 0, wz: 0, grab: null, soft: 0, fin: false, rest: 0, off_: 0, op: 9, owns: false, tap: 0, as: "", mp: 0, tp: 9, wh: 0, pd: 9, who: "", ex: 0, ez: 0, turned: 0, hill: 0, hop: 0, bank: 0, fall: 0, lay: 0, got: 9, gx: 9, gz: 0, push: 0, sg: 0, nt: 9, out: false, did: [] }; }
/* how the ground leans where somebody stands: [rise a metre to the east, to the south] */
function lean(s, G){ var d = .24, a = G.floor(s.x + d, s.z, s.y), b = G.floor(s.x - d, s.z, s.y), c = G.floor(s.x, s.z + d, s.y), e = G.floor(s.x, s.z - d, s.y), h = s.y; function m(p, n){ var u = (p - h) / d, v = (h - n) / d; if (Math.abs(u - v) > 1.5) return Math.abs(u) < Math.abs(v) ? u : v; /* an edge beside the feet is no slope */ if (Math.abs(u) > 4 && Math.abs(v) > 4) return 0; if (Math.abs(u) > 4) return v; if (Math.abs(v) > 4) return u; return (u + v) / 2; } return [m(a, b), m(c, e)]; }
var RING = []; for (var i_ = 0; i_ < 12; i_++) RING.push([Math.sin(i_ * TAU / 12), Math.cos(i_ * TAU / 12)]);
/* is something in the way at x, z for whoever is at y? and which way it pushes back */
function hit(G, x, z, y, r, n){ var sx = 0, sz = 0, k = 0, top = -99, i, w; if (G.out(x, z)) { var l = Math.hypot(x, z) || 1; if (n){ n.x = -x / l; n.z = -z / l; n.top = 99; n.end = true; } return true; } if (n) n.end = false; w = G.wall(x, z, y); if (w > y){ k = 9; top = w; }
  for (i = 0; i < 12; i++){ w = G.wall(x + RING[i][0] * r, z + RING[i][1] * r, y); if (w > y){ k++; sx -= RING[i][0]; sz -= RING[i][1]; if (w > top) top = w; } }
  if (n) n.deep = k > 18; if (k && n){ var q = Math.hypot(sx, sz); if (q > .01){ n.x = sx / q; n.z = sz / q; } else n.x = n.z = 0; n.top = top; } return k > 0; }
function set(s, mode){ s.mode = mode; s.t = 0; }
function spd(s){ return Math.hypot(s.vx, s.vz); }
function push(s, k){ var v = spd(s); if (v > .01){ s.vx *= k / v; s.vz *= k / v; } }
function told(s, what, n){ s.did.push([what, n || 0]); }
function rise(s, kind, h, n){ s.vy = up(h); s.kind = kind; s.n = n || 0; s.on = false; s.air = 0; s.held = true; s.leapt = false; s.press = 9; s.off = 9; s.wall = 9; s.off_ = 0; set(s, "air"); told(s, "jump", n || 0); }
/* the jump that fits just now */
function jump(s, I){
  var v = spd(s), l = Math.hypot(I.x, I.z);
  if (s.mode === "skid" || s.mode === "ground" && s.turned > 0){ s.vx = I.x / (l || 1) * 2.6; s.vz = I.z / (l || 1) * 2.6; if (l > .1) s.q = Math.atan2(I.x, I.z); rise(s, "side", M.side, 1); return; }
  var n = s.mode === "slide" ? 0 : s.since < M.rhythm && v > 2.2 ? Math.min(2, s.n + 1) : 0; if (s.n === 2 || s.kind === "side" || s.kind === "over") n = Math.min(n, 0);
  if (n === 2 && v < 3.2) n = 1; rise(s, n === 2 ? "third" : n === 1 ? "second" : "first", M.high[n] + clamp(v - 3, 0, 5) * .05, n);
  if (n && v > 3) push(s, Math.min(M.most, v + .35));      // a good rhythm is faster than running alone
}
/* the hands look for an edge ahead: [x, z, how high] or null */
function edge(s, G, dx, dz, reach){ var i, d, h, best = null; for (d = .30; d <= .62; d += .08){ var x = s.x + dx * d, z = s.z + dz * d; h = G.wall(x, z, s.y); if (h < s.y + .30 || h > s.y + reach) continue; if (G.out(x, z)) return null; var a = x + dx * .22, b = z + dz * .22; if (G.wall(a, b, h + .05) > h + M.step) continue; /* it goes on up: no edge yet */ var f = G.floor(a, b, h + .1); if (Math.abs(f - h) > .5 || f < s.y + .25) { a = x; b = z; f = h; } if (G.wall(a, b, f + .05) > f + M.step) continue; best = [a, b, f]; break; } return best; }
function pull(s, e, fast){ var h = e[2] - s.y; s.grab = { x0: s.x, y0: s.y, z0: s.z, x: e[0], y: e[2], z: e[1], T: (fast ? .13 + .09 * Math.max(0, h) : .20 + .13 * h) + .05 * Math.max(0, Math.hypot(e[0] - s.x, e[1] - s.z) - 1.6), v: fast ? spd(s) : Math.max(1.6, spd(s) * .55), dx: 0, dz: 0 }; var l = Math.hypot(e[0] - s.x, e[1] - s.z) || 1; s.grab.dx = (e[0] - s.x) / l; s.grab.dz = (e[1] - s.z) / l; s.on = false; s.kind = fast ? "over" : "ledge"; set(s, fast ? "over" : "ledge"); told(s, fast ? "over" : "grab", h); }
/* one step through the air or over the ground, as far as it goes; slides along what is in the way. Answers the wall it met, or null */
var N_ = { x: 0, z: 0, top: 0 }, N2 = { x: 0, z: 0, top: 0 };
function go(s, G, y, dt){
  var d = spd(s) * dt, k = Math.max(1, Math.ceil(d / .11)), i, met = null; for (i = 0; i < k; i++){ var ax = s.vx * dt / k, az = s.vz * dt / k, x = s.x + ax, z = s.z + az;
    if (!hit(G, x, z, y, M.r, N_)){ s.x = x; s.z = z; continue; }
    if (hit(G, s.x, s.z, y, M.r, N2)){ /* stands in something already: out of it, whatever it takes, never deeper */ var b = ax * N2.x + az * N2.z; if (b > 0 || N2.deep || !N2.x && !N2.z /* deep in it: whichever way one pushes */ || !hit(G, x, z, y, .1, null) && b > -1e-3){ s.x = x; s.z = z; } s.x += N2.x * .02; s.z += N2.z * .02; met = met || { x: N2.x, z: N2.z, top: N2.top, end: N2.end }; continue; }
    if (!N_.x && !N_.z){ var l_ = Math.hypot(ax, az) || 1; N_.x = -ax / l_; N_.z = -az / l_; } /* between two things: straight back */ met = { x: N_.x, z: N_.z, top: N_.top, end: N_.end }; var p = ax * met.x + az * met.z; if (p < 0){ ax -= met.x * p * 1.02; az -= met.z * p * 1.02; } x = s.x + ax; z = s.z + az; if (!hit(G, x, z, y, M.r, null)){ s.x = x; s.z = z; } else if (Math.abs(ax) > Math.abs(az) * .4 && !hit(G, s.x + ax, s.z, y, M.r, null)) s.x += ax; else if (Math.abs(az) > Math.abs(ax) * .4 && !hit(G, s.x, s.z + az, y, M.r, null)) s.z += az; else { /* a corner, a post beside the shoulder: past it, but not round whatever one runs straight into */ if (Math.hypot(ax, az) > d / k * .35) for (var u = .035; u < .15; u += .035){ x = s.x + ax * .7 + met.x * u; z = s.z + az * .7 + met.z * u; if (!hit(G, x, z, y, M.r, null)){ s.x = x; s.z = z; break; } } } }
  return met;
}
function against(s, w){ var p = s.vx * w.x + s.vz * w.z; if (p < 0){ s.vx -= w.x * p; s.vz -= w.z * p; } return -p; }
function uphill(I, g, st){ return I.x * g[0] + I.z * g[1] > .3 * st; }
/* onto the long slide, from wherever: with the speed one has */
function chute(s, G, room){ var c = G.chute && G.chute(s.x, s.z, s.y, room); if (!c || c.left < (s.on ? 1.5 : 3) || c.u < 2.2 && s.on && s.vx * c.tx + s.vz * c.tz < .2) return false; s.on = true; s.kind = ""; s.n = 0; s.air = 0; s.leapt = false; s.hop = 0; s.grab = null; if (s.y < c.h) s.y = c.h; set(s, "chute"); told(s, "chute", spd(s)); return true; }
function land(s, G, y, I){
  var hard = -s.vy; if (G.chute){ s.y = y; if (chute(s, G, .6)){ s.vy = 0; return; } } s.y = y; s.soft = 0; var b = G.soft ? G.soft(s.x, s.z, y) : 0; if (b > 0 && hard > 2){ s.vy = up((s.down ? 4.4 : 3.0) * b); s.kind = "bounce"; s.n = 1; s.leapt = false; s.held = true; s.air = 0; set(s, "air"); told(s, "bounce", b); return; }
  s.vy = 0; s.on = true; s.since = 0; s.air = 0; s.leapt = false; s.wall = 9; var g = lean(s, G), st = Math.hypot(g[0], g[1]); told(s, "land", hard); s.hard = hard;
  if (st > M.steep && s.kind !== "stand" && !uphill(I, g, st)){ s.vx += -g[0] / st * hard * .4; s.vz += -g[1] / st * hard * .4; if (spd(s) > 9) push(s, 9); set(s, "slide"); return; } if (s.kind === "plop"){ sits(s, hard); return; } set(s, "ground");
}
/* ── what only one of them can do ── (own-moves.js; the owner, 29 Dec 2026: "It will be good if every avatar has a shstick of their own") with the button beside Jump, I.own. For everybody else one line says
   which it is, by its mode or its kind, and the sums go on as here */
/* how high Finn's somersaults go, out of the water and (n: 1) off the ground, and how far through them somebody is, 0 to 1, by nothing but how fast they rise or fall: so everybody sees the same */
var FLIP = 4.6, TUMBLE = 2.1; function flipped(vy, n){ var h = n === 1 ? TUMBLE : FLIP; return clamp(vy > 0 ? .5 * (1 - vy / up(h)) : .5 - .5 * vy / Math.min(M.fall, up(h, M.down)), 0, 1); }
var OWNK = { spring: 1, zig: 1, pop: 1, flip: 1, joy: 1, float: 1, reach: 1 };
/* off the ground with a move of one's own */
function off_(s, kind, h, n){ s.op = 9; s.vy = up(h); s.kind = kind; s.n = n || 0; s.on = false; s.held = false; s.leapt = false; s.air = 0; s.off = 9; s.wall = 9; set(s, "air"); told(s, kind, 1); return true; }
/* the dive out of a jump, once in each: flat and far, from a stand a twirl that hangs a moment */
function leap(s, ix, iz, l){ var v = spd(s); s.leapt = true; s.press = s.op = 9; s.held = true; if (l || v > 1.5){ var lx = l ? ix : s.vx / v, lz = l ? iz : s.vz / v, f = Math.min(M.most, Math.max(v, 3.4) + M.leap); s.vx = lx * f; s.vz = lz * f; s.q = Math.atan2(lx, lz); s.vy = Math.max(s.vy * .5, M.leapUp); s.kind = "leap"; s.n = 0; } else { s.vy = Math.max(s.vy, up(.75)); s.kind = "twirl"; } s.air = Math.max(s.air, .2); set(s, "air"); told(s, "leap", v); }
/* tapped on: one more turn over, two at most wait their turn. wh: how many are still to come, so a turn added never jumps */
function whirl(s, what){ var new_ = s.kind !== "spin" || !s.wh; s.op = 9; if (s.kind !== "spin") s.wh = 0; s.kind = "spin"; s.wh = Math.min(2, s.wh + 1); told(s, new_ ? what : "more", s.wh); }
/* in the water: a spurt with a roll in it; not faster than fins are at a sprint, however often */
function paddle(s, ix, iz, l){ spurt(s, ix, iz, l); whirl(s, "paddle"); }
function spurt(s, ix, iz, l){ if (s.pd > .2){ s.pd = 0; var a = l ? Math.atan2(ix, iz) : s.q, top = Math.max(spd(s), s.fin ? M.fins * 1.25 : M.swim * 1.6); s.vx += Math.sin(a) * 2.4; s.vz += Math.cos(a) * 2.4; if (spd(s) > top) push(s, top); } }
function own(s, I, G, ix, iz, l){
  var w = s.who, on = s.on && (s.mode === "ground" || s.mode === "skid" || s.mode === "slide"), tapped = s.op < M.early, new_ = tapped || s.on && s.since < .12, v = spd(s);
  /* Maggie: each tap a note of a tune (sing-core.js). On the ground and in the water she goes on as she was; in the air each of the first six is a soft lift, smaller every time, and she hangs on her song. sg: how many since she stood */
  if (w === "maggie"){ if (!tapped) return false; s.op = 9; s.nt = 0; told(s, "note", 1); if (s.mode === "swim") spurt(s, ix, iz, l); if (s.mode === "air" && s.air > .06){ s.sg++; if (s.sg < 7) s.vy = Math.max(s.vy, up(.62 * Math.pow(.74, s.sg - 1))); s.kind = "float"; s.held = false; s.air = Math.max(.08, Math.min(s.air, .9)); told(s, "lilt", s.sg); } return false; }
  if (on && (w === "wally" || s.kind === "zig" && I.own)){ s.op = 9; zig(s, ix, iz, l); return true; }
  /* Finn: shoots out of the water, higher than any leap, and turns somersaults till the nose is down again */
  if (s.mode === "swim"){ if (w === "finn" && tapped && s.t > .12){ s.vx += (l ? ix : Math.sin(s.q)) * 1.6; s.vz += (l ? iz : Math.cos(s.q)) * 1.6; if (spd(s) > M.most) push(s, M.most); return off_(s, "flip", FLIP, 0); } if (w !== "finn" && tapped) paddle(s, ix, iz, l); return false; }
  if (w === "roo" && on && new_){ s.op = 9; s.kind = ""; set(s, "crouch"); told(s, "crouch", 1); return true; }
  if (w === "wommy" && on && new_){ s.op = 9;
    if (v < 4.2 && soft_(G, s.x, s.z, s.y)){ s.kind = ""; s.n = 0; s.ex = s.x; s.ez = s.z; set(s, "dig"); told(s, "dig", 1); return true; }
    told(s, "ball", 1); if (v < 5.5){ s.vx = (l ? ix : Math.sin(s.q)) * 5.5; s.vz = (l ? iz : Math.cos(s.q)) * 5.5; } s.kind = "ball"; set(s, "ball"); return true; }
  /* Lumi with nobody near to carry: down on her shell and round like a top, on and on across the square; tapped again a hop. (With a friend beside her: shell-ride.js) */
  if (w === "lumi" && on && new_){ s.op = 9; told(s, "ball", 1); if (v < 5){ s.vx = (l ? ix : Math.sin(s.q)) * 5; s.vz = (l ? iz : Math.cos(s.q)) * 5; } s.kind = "ball"; set(s, "ball"); return true; }
  if (w === "koda" && on && tapped && G.kind(s.x, s.z, s.y) === "leaves"){ s.kind = ""; s.n = 0; s.op = 9; set(s, "nap"); told(s, "nap", 1); return true; }
  if (w === "koda" && (on || s.mode === "air" && s.kind !== "race") && tapped){ var b = null, n = 99; for (var i = 0; i < 16; i++){ var a = s.q + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .3927, x = Math.sin(a), z = Math.cos(a); if (l && x * ix + z * iz < -.2) continue; /* never to one they are walking away from */ for (var d = .3; d < 2.1; d += .15) if (G.wall(s.x + x * d, s.z + z * d, s.y + .6) > s.y + 1.9){ if (!(G.who && G.who(s.x + x * d, s.z + z * d)) && d + i * .06 < n){ n = d + i * .06; b = [x, z, d]; } break; } }
    if (b){ s.q = Math.atan2(b[0], b[1]); s.vx = b[0] * 5.5; s.vz = b[1] * 5.5; s.vy = up(.9); s.kind = "race"; s.on = false; s.air = 0; s.off = 9; s.leapt = true; s.op = 9; set(s, "air"); told(s, "race", 1); return true; }
    if (on){ s.op = 9; s.kind = ""; s.n = 0; s.vx = s.vz = s.vy = 0; s.on = false; set(s, "sprout"); told(s, "sprout", 0); return true; } }      /* no tree here: one grows, right under him */
  /* Paddy feels about with his bill (sense3d.js) and goes on as he was; in the water and in the air the tap is a stroke or a turn as well */
  if (w === "paddy" && s.as && tapped && (on || s.mode === "air" && !s.leapt && s.air > .06) && mimes(s, ix, iz, l)) return true;
  if (w === "paddy" && on && tapped){ s.op = 9; told(s, "sense", 1); return false; }
  /* on foot and small, what they do big in the sky or in the water */
  if (on && tapped){ if (w === "finn" || w === "koki") return off_(s, "flip", TUMBLE, 1); if (w === "kiki") return off_(s, "joy", 1.7, 0); }
  /* in the air: the dive, then turn upon turn; just above the ground the tap waits for the landing */
  if (s.mode === "air" && tapped && s.air > .06){ var room = s.y - G.floor(s.x, s.z, s.y); if (s.vy < 0 && room < -s.vy * M.early + .1){ if (!s.op) told(s, "more", 0); return false; } if (s.kind === "race"){ s.op = 9; told(s, "more", 0); return false; }
    if (w === "wally" && s.wall < .15){ s.kind = "zig"; s.op = 9; told(s, "more", 0); return false; }      /* beside a wall: up it, left and right */
    if (s.kind === "ball"){ s.op = 9; if (!s.leapt){ s.leapt = true; if (v > .2 && v < M.most) push(s, Math.min(M.most, v + 1.4)); told(s, "leap", v); } else told(s, "more", 1); return false; }
    if (!s.leapt) leap(s, ix, iz, l); else whirl(s, "spin"); }
  return false;
}
/* ── Paddy's copies ── (the owner, 1 Jan 2027: "for sense, he can also copy a fellow nearby player's ability with a negative caveat to it (like can't fly that far obviously but cartoonishly trying)") Nine of them, each with a flaw of its
   own; what they look like: mime3d.js. s.as: whose move he has copied. Mode "mime", the kind says which; every one ends on the ground by itself, with him sitting there ("sit") and laughing. Nobody is held up by it: Jump ends it at
   once, the stick soon. Tapped again meanwhile, he keeps trying a little longer, twice at most.
     T     how long it takes     h(t)  how high he is over the ground     f(t), g(t)  how fast ahead and to the side     air  it goes up by itself, from a jump too, and ends in a fall     say  [[when, what]] is heard or flies about then     again  [from, to] where a further tap sets in
     flap  Kiki's flying: two fans of leaves, soon they are off       loop  Sunny's: upside down he is, and there he stays       song  Maggie's: quacks, and the notes drop to the ground       coil  Roo's: on a spring that won't stop
     dizzy Wally's zigzag: until his feet are crossed       cling Koda's climbing: a sapling too thin for him       stuck Wommy's digging: only the head fits       hoop  Finn's somersault: half of it, onto a swimming ring       pot   Lumi's shell ride: on a cooking pot */
var CLIMB = .84, hop_ = function(t, a, T, h){ var u = (t - a) / T; return u > 0 && u < 1 ? 4 * h * u * (1 - u) : 0; }, tilt_ = function(t){ var u = clamp((t - 1.70) / .85, 0, 1); return 1.38 * u * u; };
var TRY = {
  flap: { air: 1, T: 2.55, top: 1.75, again: [.25, 1.75], say: [[.05, "flaps"]] },
  loop: { air: 1, T: 2.15, top: .62, again: [.9, 2.05], say: [[.05, "loops"], [.72, "huh"]] },
  song: { T: 2.95, again: [.35, 2.1], h: function(t){ return hop_(t, 2.62, .33, .16); }, f: function(t){ return t > 2.62 ? -2.0 : 0; }, say: [[.30, "quack"], [.68, "quack"], [1.06, "quack"], [1.34, "quack"], [1.62, "quack"], [1.90, "quack"], [2.50, "honk"]] },
  coil: { T: 2.75, again: [.9, 2.5], h: function(t){ if (t < .55) return .40 * Math.min(1, t / .12) - .26 * clamp((t - .15) / .36, 0, 1); var u = t - .55; return .60 + Math.exp(-u * .55) * .58 * Math.sin(u * TAU * 1.36 - .93); }, end: "plop", say: [[.05, "creak"], [.55, "sproing"], [1.29, "twang"], [2.02, "twang"]] },
  dizzy: { T: 2.50, again: [.3, 1.5], h: function(t){ return t < 1.6 ? .24 * Math.abs(Math.sin(t / .27 * Math.PI)) : 0; }, f: function(t){ return t < 1.6 ? 1.5 : .3; }, g: function(t){ return t < 1.6 ? (Math.floor(t / .27) % 2 ? -1 : 1) * 3.3 * (1 - t / 2.6) : 0; }, say: [[.05, "zigs"], [.54, "zigs"], [1.08, "zigs"], [1.62, "whirls"]] },
  cling: { T: 2.60, again: [1.0, 1.68], h: function(t){ return CLIMB * clamp((t - .50) / .85, 0, 1) * Math.cos(tilt_(t)); }, f: function(t){ return t > 1.70 && t < 2.55 ? CLIMB * Math.cos(tilt_(t)) * 1.38 * 2 * (t - 1.70) / .7225 : 0; }, say: [[.05, "sprouts"], [1.66, "bends"], [2.56, "whips"]] },
  stuck: { T: 2.60, again: [.6, 2.0], h: function(t){ return hop_(t, 0, .30, .28) + hop_(t, 2.12, .48, .50); }, f: function(t){ return t > 2.12 ? -1.1 : 0; }, say: [[.05, "digs"], [.30, "digs"], [.75, "digs"], [1.20, "digs"], [1.65, "digs"], [2.12, "pops"]] },
  hoop: { T: 2.75, again: [1.4, 2.0], h: function(t){ return hop_(t, .40, .80, 1.35) + hop_(t, 1.20, .48, .46) + hop_(t, 1.68, .34, .20); }, f: function(t){ return t < .40 ? 0 : t < 2.02 ? 1.7 : 1.0; }, say: [[.05, "puffs"], [.40, "leaps"], [1.20, "flops"], [1.68, "flops"], [2.02, "hisses"]] },
  pot: { T: 3.10, again: [.8, 1.8], h: function(){ return 0; }, f: function(t){ return t > .45 && t < 2.0 ? .8 * (2.0 - t) : 0; }, say: [[.05, "clangs"], [.50, "rattles"], [1.30, "rattles"]] }
};
var SITS = 1.25, MIMES = { kiki: "flap", koki: "loop", maggie: "song", roo: "coil", wally: "dizzy", koda: "cling", wommy: "stuck", finn: "hoop", lumi: "pot" }, FLAP_ = 4.6;
function mimes(s, ix, iz, l){ var k = MIMES[s.as], v = spd(s), K = TRY[k], a = l ? Math.atan2(ix, iz) : s.q; if (!K || !K.air && !s.on) return false; s.op = 9; s.kind = k; s.n = 0; s.on = false; s.leapt = true; s.held = false; s.mp = 0; s.q = K.air ? s.q : a; var f = K.air ? clamp(v, 1.4, 3.4) : 0; s.vy = K.air ? 1.6 : 0; s.vx = Math.sin(a) * f; s.vz = Math.cos(a) * f; set(s, "mime"); told(s, "try", 0); return true; }
function falls(s){ s.kind = "plop"; s.vy = -.6; s.held = false; s.air = .2; s.on = false; set(s, "air"); told(s, "plop", 0); }
function sits(s, n){ s.kind = "sit"; s.on = true; s.vy = 0; set(s, "mime"); told(s, "sit", n); }
function mime(s, I, G, ix, iz, l){
  if (s.kind === "sit"){ var v0 = spd(s); push(s, Math.max(0, v0 - 9 * DT)); if (v0 > .05) go(s, G, s.y + M.step, DT); follow(s, G, s.y, 1.9); if (!s.on) return; if (s.op < M.early && s.t > .15 && mimes(s, ix, iz, l)) return; if (s.t > SITS || s.t > .25 && (l > .3 || s.press < M.early)){ s.kind = ""; s.since = 9; set(s, "ground"); } return; }
  var K = TRY[s.kind], t = s.t, sea = G.sea(s.x, s.z), v, w, f, i; if (!K){ s.kind = ""; s.on = true; set(s, "ground"); return; } s.air = .2; s.mp = l > .5 ? (s.mp || 0) + DT : 0;
  if (!s.op){ s.op = 9; if (t > K.again[0] && t < K.again[1] && s.n < 2){ s.n++; s.t = t = Math.max(K.again[0], t - .6); told(s, "try", s.n); if (s.kind === "flap") told(s, "flaps", s.n); } else told(s, "more", 0); }
  for (i = 0; i < K.say.length; i++) if (t > K.say[i][0] && t - DT <= K.say[i][0]) told(s, K.say[i][1], i); /* here and not at the press: friends hear it too, their sums begin just after that */
  if (s.press < M.early && t > .12){ s.kind = ""; s.air = .2; if (K.air || K.h(t) > .25) leap(s, ix, iz, l); else { s.on = true; set(s, "ground"); jump(s, I); } return; }
  if (!K.air){
    var g = K.g ? K.g(t) : 0, n = Math.sin(s.q), c_ = Math.cos(s.q), y0 = s.y - K.h(Math.max(0, t - DT)), h = K.h(t); f = K.f ? K.f(t) : 0; if (K.g && l) s.q += turnTo(s.q, Math.atan2(ix, iz)) * (1 - Math.exp(-DT * 6)); if (s.mp > .8 && !K.g){ if (h > .3) falls(s); else { s.kind = ""; s.on = true; s.y = y0; s.since = 9; set(s, "ground"); } return; }
    s.vx = n * f + c_ * g; s.vz = c_ * f - n * g; w = spd(s) > .01 ? go(s, G, s.y + .2, DT) : null; if (w) against(s, w); var b = G.floor(s.x, s.z, y0 + .5); if (sea !== null && b < sea - .6){ wet(s, sea); return; } if (b < y0 - .6){ falls(s); return; } b = y0 + clamp(b - y0, -.12, .12); s.vy = (b + h - s.y) / DT; if (s.vy > 0 && h > .2 && !clear_(G, s.x, s.z, s.y + .95)){ falls(s); return; } s.y = b + h;
    if (t >= K.T){ push(s, Math.min(spd(s), 1.2)); if (K.end === "plop") falls(s); else { s.y = b; sits(s, 5); } } return; }
  if (t >= K.T){ falls(s); return; }
  if (s.kind === "flap") if (t < K.top) s.vy = 1.28 * (1 - t / 2.3) + Math.sin(t * TAU * FLAP_) * 1.15; else s.vy += (-.10 - s.vy) * (1 - Math.exp(-DT * 14)); else if (t < K.top) s.vy = 3.0 * (1 - t / K.top) + .2; else s.vy += (Math.sin(t * 5) * .12 - s.vy) * (1 - Math.exp(-DT * 9));
  if (s.vy > 0 && !clear_(G, s.x, s.z, s.y + .95)) s.vy = 0; v = spd(s); var want = t < K.top ? l ? 1.2 + 1.8 * l : 1.5 : .35; if (l && t < K.top){ s.vx += ix * l * 9 * DT; s.vz += iz * l * 9 * DT; v = spd(s); s.q += turnTo(s.q, Math.atan2(ix, iz)) * (1 - Math.exp(-DT * 5)); } if (v > .01) push(s, v + (want - v) * (1 - Math.exp(-DT * 5)));
  w = go(s, G, s.y + .2, DT); if (w) against(s, w); s.y += s.vy * DT; f = G.floor(s.x, s.z, s.y + .3); if (s.y < f + .03){ s.y = f + .03; if (s.vy < 0) s.vy = 0; } if (sea !== null && s.y < sea - .95) wet(s, sea); }
/* Koda's own gum tree (the owner, 30 Dec 2026: every move must say what it is; "Climb" with no tree near was a stretch on the toes). It shoots up out of the ground with him on it: three metres, tapped again four and a half,
   then six; tapped once more it bends and throws him off. The stick or Jump: off he leaps. Left alone it sinks back after a while, with him. It belongs to him alone, nobody meets it and it blocks no way.
   n: how tall it wants to be. Under a roof it stops below it */
var TALL = [3, 4.5, 6], STAYS = 5;
function sprout(s, I, G, ix, iz, l){
  var base = G.floor(s.x, s.z, s.y + .05), goal = s.t > STAYS ? base : base + TALL[s.n]; s.vx = s.vz = 0; s.on = false; s.air = .2; s.since = 9;
  if (!s.op && s.t > .04){ s.op = 9; if (s.n < 2){ s.n++; s.t = .001; told(s, "sprout", s.n); goal = base + TALL[s.n]; } else { hopOff(s, 2.4, l ? 6 : 3.4, ix, iz, l); told(s, "whip", 1); return; } }
  if (s.press < M.early || l && s.t > .55){ var hi = s.press < M.early; hopOff(s, hi ? 1.5 : .8, l ? 5.6 : 2.6, ix, iz, l); told(s, "whip", 0); return; }
  if (l) s.q += turnTo(s.q, Math.atan2(ix, iz)) * (1 - Math.exp(-DT * 12));
  if (s.y < goal && !clear_(G, s.x, s.z, s.y + .95)) goal = Math.min(goal, s.y);
  s.vy += ((goal - s.y) * 62 - s.vy * 11.5) * DT; if (s.t > STAYS) s.vy = Math.max(s.vy, -3.4); s.y += s.vy * DT; if (s.y <= base){ s.y = base; if (s.t > STAYS){ s.vy = 0; s.on = true; s.since = 9; set(s, "ground"); told(s, "land", 2); } else s.vy = Math.max(0, s.vy); }
}
function hopOff(s, h, v, ix, iz, l){ var a = l ? Math.atan2(ix, iz) : s.q; s.q = a; s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; s.vy = up(h); s.press = s.op = 9; s.kind = "second"; s.n = 1; s.held = true; s.leapt = false; s.on = false; s.air = .05; s.off = s.wall = 9; set(s, "air"); }
/* where one sleeps up there: in the middle of the crown, over the trunk, and not on its last thin leaves (Koda sat there with nothing under him). T: how long it takes to get there; 0: right here */
function nest(s, G){
  var t = G.tree && G.tree(s.x, s.z), h; if (!t || Math.hypot(t.x - s.x, t.z - s.z) < .12) return { T: 0 }; h = t.y; if (h < s.y - .6 || h > s.y + 3.4 || G.wall(t.x, t.z, h + .6) > h + .7) return { T: 0 };
  return { x0: s.x, y0: s.y, z0: s.z, x: t.x, y: h - .36 /* down among the leaves */, z: t.z, T: .30 + .16 * Math.hypot(t.x - s.x, h - s.y, t.z - s.z) };
}
/* earth, grass, sand, a paved square: Wommy gets through; not through planks, roofs and water */
function soft_(G, x, z, y){ var k = G.kind(x, z, y); return Math.abs(G.floor(x, z, -99) - y) < .35 && k !== "wood" && k !== "roof" && k !== "water" && k !== "leaves" && G.sea(x, z) === null && !(G.out(x, z)); }
function clear_(G, x, z, y){ for (var i = 0; i < 9; i++){ var r = i === 8 ? 0 : .32; if (G.wall(x + Math.sin(i * .7854) * r, z + Math.cos(i * .7854) * r, y + .62) > y + .64) return false; } return true; }
/* quick hops, one to the left, one to the right; without the stick on the spot */
function zig(s, ix, iz, l){ s.n = s.n === 1 ? 0 : 1; var a = l ? Math.atan2(ix, iz) : s.q, o = (s.n ? 1 : -1) * (l ? .60 : 1.57), v = l ? 5 + 2.8 * l : 2.1; s.vx = Math.sin(a + o) * v; s.vz = Math.cos(a + o) * v; s.q += turnTo(s.q, a) * .7; s.vy = up(l ? .36 : .30); s.kind = "zig"; s.on = false; s.air = 0; s.off = 9; s.leapt = false; s.held = true; set(s, "air"); told(s, "zig", s.n); }
/* down low, and up the higher the longer: a tap is a good jump, three quarters of a second the highest there is */
function crouch(s, I, G, ix, iz, l){
  var y = s.y, u, w; if (s.press < M.early){ s.kind = ""; set(s, "ground"); jump(s, I); return; } push(s, Math.max(0, spd(s) - 12 * DT)); if (l) s.q += turnTo(s.q, Math.atan2(ix, iz)) * (1 - Math.exp(-DT * 12)); w = go(s, G, s.y + M.step, DT); if (w) against(s, w); follow(s, G, y, 2.6); if (!s.on) return;
  if (!I.own && s.t > .10 || s.op < M.early && s.op < s.t && s.t > .05){ s.op = 9; u = clamp(s.t / .75, 0, 1); rise(s, "spring", 2.2 + 3.9 * u, 0); s.did.pop(); told(s, "spring", u); if (l){ s.vx = ix * (3.4 + 3.2 * u); s.vz = iz * (3.4 + 3.2 * u); } }
}
/* rolls on as a ball: faster downhill, wide bends, back off walls; let go it runs on */
function ball(s, I, G, ix, iz, l){
  var y = s.y, v = spd(s), g = lean(s, G), w, sea = G.sea(s.x, s.z), a = v > .2 ? Math.atan2(s.vx, s.vz) : s.q, d; if (s.press < M.early){ s.kind = ""; set(s, "ground"); jump(s, I); return; } if (l){ d = turnTo(a, Math.atan2(ix, iz)); a += clamp(d, -2.9 * DT, 2.9 * DT); }
  v += -(g[0] * Math.sin(a) + g[1] * Math.cos(a)) * 12 * DT; v += (Math.min(v, 7.4) - v) * DT * .5 + (l && v < 7.4 ? 5 * DT : l ? 0 : -1.6 * DT); v = clamp(v, 0, 12); s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; s.q = a;
  w = go(s, G, s.y + M.step + Math.min(Math.hypot(g[0], g[1]), 2) * .3, DT); if (w){ d = against(s, w); if (d > 1.5){ s.vx += w.x * d * .55; s.vz += w.z * d * .55; if (spd(s) > .2) s.q = Math.atan2(s.vx, s.vz); told(s, "bump", d); } } follow(s, G, y, 3); if (!s.on){ s.kind = "ball"; s.air = .2; return; } if (sea !== null && s.y < sea - .95){ wet(s, sea); return; }
  if (s.op < M.early && s.t > .08){ off_(s, "ball", .7, 0); s.did.pop(); s.air = .1; told(s, "boing", v); return; }      /* tapped: it bounces */
  if (!I.own && s.t > 1.15 || v < 1.2 && s.t > .5){ if (spd(s) > M.most) push(s, M.most); s.kind = ""; s.since = 9; set(s, "ground"); told(s, "unroll", 1); }
}
/* under the ground: under fences, benches and houses, and up only where there is room for somebody */
function dig(s, I, G, ix, iz, l){
  var u = Math.min(1, s.t / .3), a = l ? Math.atan2(ix, iz) : s.q, v = 6.2 * u * (l || .8), x, z, h; s.q += turnTo(s.q, a) * (1 - Math.exp(-DT * 9)); s.vx = Math.sin(s.q) * v; s.vz = Math.cos(s.q) * v; x = s.x + s.vx * DT; z = s.z + s.vz * DT; h = G.floor(x, z, -99);
  if (u && soft_(G, x, z, h) && Math.abs(h - s.y) < .16){ s.x = x; s.z = z; s.y = h; } else if (u) s.vx = s.vz = 0; s.on = true;
  if (s.t > .3) s.n = 1; /* deep enough: the line says so */ if (!s.op && s.t > .02){ s.gone_ = true; told(s, "more", 1); } /* tapped down there: out at once */ if (s.t < .02) s.gone_ = false; if (!(I.own && s.t < 2.8) && s.t > .55 || s.gone_ && s.t > .32){ var ok = clear_(G, s.x, s.z, s.y); /* right beside a wall: a step to the side, where there is room */ for (var r_ = .3; r_ < 1.6 && !ok; r_ += .3) for (var j_ = 0; j_ < 12 && !ok; j_++){ var X_ = s.x + RING[j_][0] * r_, Z_ = s.z + RING[j_][1] * r_, H_ = G.floor(X_, Z_, -99); if (Math.abs(H_ - s.y) < .3 && soft_(G, X_, Z_, H_) && clear_(G, X_, Z_, H_)){ s.x = X_; s.z = Z_; s.y = H_; ok = true; } } if (!ok && s.t > 6){ s.x = s.ex; s.z = s.ez; s.y = G.floor(s.x, s.z, -99); ok = true; } if (ok){ s.n = 0; s.op = 9; rise(s, "pop", 1.7, 0); s.did.pop(); s.vx *= .5; s.vz *= .5; s.leapt = false; told(s, "pop", 1); } }
}
function one(s, I, G){ if (G.side) G.side(s);
  var dt = DT, l = Math.hypot(I.x, I.z), ix = 0, iz = 0; if (l > 1){ ix = I.x / l; iz = I.z / l; l = 1; } else { ix = l > .01 ? I.x / l : 0; iz = l > .01 ? I.z / l : 0; } if (l < .06) l = 0;
  s.down = !!I.down; if (I.down && !s.was) s.press = 0; else s.press += dt; s.was = !!I.down; s.t += dt; s.since += dt; if (!I.down) s.held = false; s.off += dt; s.wall += dt; if (s.out && (l || !s.vx && !s.vz)) s.out = false; if (s.turned > 0) s.turned -= dt;
  var v = spd(s), want, w, y, g, st, e, i, sw = I.swift ? M.swift : 1; if (s.tap > 0 || I.own && !s.owns){ s.op = s.tp = 0; if (s.tap > 0) s.tap--; } else { s.op += dt; s.tp += dt; } s.owns = !!I.own; s.pd += dt; s.nt += dt; if (s.kind === "spin"){ var wet_ = s.mode === "swim" || s.mode === "dive"; if (!wet_ && s.mode !== "air") s.wh = 0; s.wh = Math.max(0, s.wh - dt * (s.wh > 1 ? 3.6 : 2.5)); if (!s.wh) s.kind = wet_ ? "swim" : ""; } else s.wh = 0;
  if (s.on || s.mode !== "air") s.sg = 0;
  if (s.mode === "ledge" || s.mode === "over"){      /* hands on the edge, feet follow; whoever presses meanwhile jumps off the top of it */
    if (!s.op) told(s, "more", 0); /* up first, then in: together they led through the corner of the roof */ var q = s.grab, u = clamp(s.t / q.T, 0, 1), a = clamp(u / .58, 0, 1), b = clamp((u - .48) / .52, 0, 1); if (s.mode === "over"){ a = Math.sin(Math.min(1, u * 1.6) * Math.PI / 2); b = u; } s.y = q.y0 + (q.y - q.y0) * a * (2 - a); s.x = q.x0 + (q.x - q.x0) * b; s.z = q.z0 + (q.z - q.z0) * b; s.q += turnTo(s.q, Math.atan2(q.dx, q.dz)) * .3;
    if (u >= 1){ s.y = q.y; s.vx = q.dx * q.v; s.vz = q.dz * q.v; s.vy = 0; s.on = true; s.since = 0; s.grab = null; s.leapt = false; var o_ = s.op < s.t + .05; set(s, "ground"); if (s.press < s.t + M.early) { s.n = 0; jump(s, I); } else if (o_) s.op = 0; } return;
  }
  if (s.mode === "climb"){ if (s.who === "koda" && I.own && s.kind !== "race"){ s.kind = "race"; s.op = 9; told(s, "race", 1); } else if (!s.op){ s.op = 9; if (s.who === "koda"){ s.vy = 8.6; told(s, "spurt", 1); } else if (s.who === "maggie") told(s, "note", 1); else s.press = 0; } climb(s, I, G, ix, iz, l); return; }
  if (s.mode === "nap"){ if (!s.op && s.t <= .3) told(s, "more", 0); push(s, 0); s.on = true; var N = s.nest || (s.nest = nest(s, G)); if (N.T){ u = clamp(s.t / N.T, 0, 1); a = u * u * (3 - 2 * u); s.x = N.x0 + (N.x - N.x0) * a; s.z = N.z0 + (N.z - N.z0) * a; s.y = N.y0 + (N.y - N.y0) * a + Math.sin(u * Math.PI) * .22; if (u === 1) s.nest = { T: 0 }; else return; } if (l || s.press < M.early){ s.nest = null; s.since = 9; s.op = 9; set(s, "ground"); if (s.press < M.early) jump(s, I); } else if (!s.op && s.t > .3){ s.n = s.n ? 0 : 1; told(s, "snug", 1); } /* tapped: over onto the other side */ return; }      /* asleep in the branches, until they want something else */
  if (s.mode === "sprout"){ sprout(s, I, G, ix, iz, l); return; } if (s.mode === "crouch"){ crouch(s, I, G, ix, iz, l); return; } if (s.mode === "dig"){ dig(s, I, G, ix, iz, l); return; } if (s.mode === "ball"){ ball(s, I, G, ix, iz, l); return; }
  if (s.kind === "ball" && s.on && s.mode === "ground") set(s, "ball"); if (s.mode === "ball"){ ball(s, I, G, ix, iz, l); return; }
  if (s.mode === "mime"){ mime(s, I, G, ix, iz, l); return; }
  if ((I.own || s.op < M.early) && s.mode !== "chute" && s.mode !== "dive" && own(s, I, G, ix, iz, l)) return;
  if (s.mode === "chute"){
    e = G.ride ? G.ride(s, { x: ix * l, z: iz * l, down: !!I.down, hop: s.press < M.early || !s.op }, dt) : "out"; s.on = e !== "out" && e !== "end"; v = spd(s); s.since = 0; if (e === "hop"){ s.press = 9; s.held = true; told(s, "hop", v); } if (e === "down") told(s, "land", 5);
    if (v > .5 && s.on) s.q += turnTo(s.q, Math.atan2(s.vx, s.vz)) * (1 - Math.exp(-dt * 10)); if (!s.on){ s.air = .2; s.off = 0; s.press = 9; s.leapt = false; s.held = false; s.n = 0; s.kind = e === "end" ? "fly" : ""; set(s, "air"); if (e === "end") told(s, "fly", v); } return;
  }
  var sea = G.sea(s.x, s.z);
  if (s.mode === "dive"){ if (!s.op){ if (s.who === "maggie"){ spurt(s, ix, iz, l); told(s, "note", 1); } else paddle(s, ix, iz, l); } dive(s, I, G, sea, ix, iz, l); return; }
  if (s.mode === "swim" && I.under && sea !== null && deep(G, s.x, s.z) > M.room){ s.press = 9; s.vy = -2.4; s.on = false; s.kind = "swim"; s.lay = 0; set(s, "dive"); told(s, "under", 1); return; }
  if (s.mode === "swim"){
    if (sea === null){ y = G.floor(s.x, s.z, s.y + .5); s.on = true; s.y = Math.max(y, s.y); s.vy = 0; set(s, "ground"); s.since = 9; s.n = 0; s.kind = ""; return; }
    want = l * (s.fin ? M.fins : M.swim) * (I.run ? 1.25 : 1) * sw; var grip = s.fin ? l ? 4.2 : 1.7 : 2.6; /* fins bite at once and glide on */ s.vx += (ix * want - s.vx) * (1 - Math.exp(-dt * grip)); s.vz += (iz * want - s.vz) * (1 - Math.exp(-dt * grip)); var line = sea - M.chin; s.vy += ((line - s.y) * 26 - s.vy * 5) * dt; s.y += s.vy * dt; if (l) s.q += turnTo(s.q, Math.atan2(ix, iz)) * (1 - Math.exp(-dt * 5));
    if (e = G.back && G.back(s.x, s.z)){ s.vx += (e.x * 5 - s.vx) * dt * 1.6; s.vz += (e.z * 5 - s.vz) * dt * 1.6; } /* far out the current brings everybody home, there is no wall */
    w = go(s, G, sea - .1, dt); if (w || s.press < M.early){ var dx = l ? ix : Math.sin(s.q), dz = l ? iz : Math.cos(s.q), y0 = s.y; s.y = sea - .75; e = (w && l || s.press < M.early) && edge(s, G, dx, dz, 1.75); if (e && (l || s.press < M.early)){ pull(s, e, false); return; } s.y = y0; }
    if (w && !w.end && l && w.top > sea + .8 && -(ix * w.x + iz * w.z) > .6 && s.press < M.early){ hang(s, w); s.vy = M.spurt; return; } if (w && wants(s, G, w, ix, iz, l, false)) return; if (!w) s.lay = 0; if (w) against(s, w); if (s.press < M.early && s.t > (s.fin ? .12 : .3)){ v = spd(s); s.press = 9; s.vx += (l ? ix : Math.sin(s.q)) * 2.2; s.vz += (l ? iz : Math.cos(s.q)) * 2.2; if (spd(s) > M.most) push(s, M.most); s.vy = up((l ? 1.9 : 1.6) + (s.fin ? clamp(v - 2, 0, 4.5) * .42 : 0)); /* a dolphin's leap: the faster, the higher */ s.kind = "stroke"; s.n = 0; s.on = false; s.held = true; s.leapt = false; s.air = 0; set(s, "air"); told(s, "stroke", 1); } return;
  }
  if ((s.mode === "ground" || s.mode === "slide" || s.mode === "skid") && G.chute && chute(s, G)) return;
  if (s.mode === "slide"){
    g = lean(s, G); st = Math.hypot(g[0], g[1]); if (st > .01){ s.vx -= g[0] / st * Math.min(st, 2) * 9 * dt; s.vz -= g[1] / st * Math.min(st, 2) * 9 * dt; } s.vx += ix * l * 7 * dt; s.vz += iz * l * 7 * dt; v = spd(s); if (l && ix * g[0] + iz * g[1] > .3 * st) push(s, v = Math.max(0, v - (9 * Math.min(st, 2) + 11) * dt)); /* whoever holds against it stops, and goes on up */ if (v > 9) push(s, 9); if (v > .4) s.q += turnTo(s.q, Math.atan2(s.vx, s.vz)) * .2;
    if (s.press < M.early){ jump(s, I); return; } y = s.y; w = go(s, G, s.y + M.step + Math.min(st, 2) * .3, dt); if (w) against(s, w); s.on = true; follow(s, G, y, 2.6); if (s.on && st < .75 && s.t > .12){ s.since = 0; set(s, "ground"); } if (s.on && (s.t > 2.5 && v < .5 || s.t > .1 && l && ix * g[0] + iz * g[1] > .3 * st && v < 1.5)) set(s, "ground"); return;
  }
  if (s.mode === "ground" || s.mode === "skid"){
    if (s.press < M.early){ jump(s, I); return; }
    g = lean(s, G); st = Math.hypot(g[0], g[1]); s.hill += ((l && st > 1.05 && ix * g[0] + iz * g[1] > .5 * st ? 1 : 0) - s.hill) * .12; if (st > M.steep && s.kind !== "stand" && s.t > .1 && !(l && ix * g[0] + iz * g[1] > .3 * st)){ set(s, "slide"); told(s, "slide", st); return; }      /* whoever pushes uphill goes up, slowly, however steep */
    var fast = !!I.run && l > .5, dir = v > .3 ? (s.vx * ix + s.vz * iz) / v : 1; s.warm = l && v > 2 ? Math.min(1, s.warm + dt / 1.6) : Math.max(0, s.warm - dt / .5);
    if (s.mode === "skid"){ push(s, Math.max(0, v - 30 * dt)); if (spd(s) < 1.2 || s.t > .3 || dir > .2){ s.turned = .12; s.vx = ix * 2.4; s.vz = iz * 2.4; set(s, "ground"); } s.q += turnTo(s.q, Math.atan2(ix || Math.sin(s.q), iz || Math.cos(s.q))) * (1 - Math.exp(-dt * 11)); }
    else if (l && v > 3.7 && dir < -.45){ set(s, "skid"); told(s, "skid", v); s.warm = 0; }
    else if (l){
      want = fast ? M.run : l < .98 ? M.brisk * Math.pow(l, 1.35) : M.walk + (M.brisk - M.walk) * s.warm; var down = v > .3 ? -(g[0] * s.vx + g[1] * s.vz) / v : 0;      /* downhill along the way */
      if (down < -.3) want = Math.min(want, (3.8 + 2.7 / (1 - (down + .3) * 1.6)) / Math.sqrt(1 + down * down)); /* uphill the way gets longer, not the steps slower */ want *= sw;
      if (v < want) v = Math.min(want, v + (v < M.walk ? M.quick : M.gather) * dt); else v = Math.max(want, v - (down < -.3 ? 20 : fast ? M.fade : 9) * dt); if (fast && down > .12) v = Math.min(M.most, v + Math.min(1, down) * 5 * dt);
      /* the way one goes turns, the speed stays: at a walk at once, at a run in a curve */
      var a0 = spd(s) > .3 ? Math.atan2(s.vx, s.vz) : Math.atan2(ix, iz), d0 = turnTo(a0, Math.atan2(ix, iz)), m0 = (v < 2.2 ? 30 : 15 - (Math.min(v, 7) - 2.2) * 1.5) * dt, a1 = a0 + clamp(d0, -m0, m0); if (Math.abs(d0) > 1.2) v = Math.max(1.6, v - 12 * dt); s.vx = Math.sin(a1) * v; s.vz = Math.cos(a1) * v; s.q += turnTo(s.q, a1) * (1 - Math.exp(-dt * 16));
    } else { v = Math.max(0, v - (s.out && v > 1 ? 7 : M.stop) * dt); /* out: just down from the air */ push(s, v); if (v < .05) s.vx = s.vz = 0; }
    var x0 = s.x, z0 = s.z; y = s.y; w = spd(s) > .001 ? go(s, G, s.y + M.step + Math.min(st, M.steep) * .3, dt) : null; if (w){ var hard = against(s, w); if (l && ix * w.x + iz * w.z < -.55 && w.top < s.y + 1.32 && hard > 2.6){ s.vx -= w.x * hard; s.vz -= w.z * hard; e = edge(s, G, ix, iz, 1.32); if (e){ pull(s, e, true); return; } against(s, w); } if (wants(s, G, w, ix, iz, l, fast)) return; } else s.lay = s.got < .8 ? Math.max(0, s.lay - DT * .5) : 0; s.gx += ((s.x - x0) / dt - s.gx) * .12; s.gz += ((s.z - z0) / dt - s.gz) * .12; s.got = Math.hypot(s.gx, s.gz); /* how far one really gets, trembling left out */
    follow(s, G, y, 1.9); if (s.on && sea !== null && s.y < sea - .95) wet(s, sea); return;
  }
  /* in the air */
  s.air += dt; if (s.kind === "float" && s.air > 2.1) s.kind = ""; var gone = s.kind === "leap" || s.kind === "fly" ? M.leapG : s.kind === "float" && s.vy <= 0 ? Math.max(0, (s.vy + 1.7) * 9) : s.vy > 0 ? s.held || OWNK[s.kind] || s.kind === "bounce" && s.air < .1 ? M.up : M.up * M.cut : M.down; if (s.kind === "third" && s.vy > 0 && !s.held) gone = M.up * 1.8; if (Math.abs(s.vy) < 1.3 && s.held) gone *= .62;      /* a held jump hangs a moment at its top */
  s.vy = Math.max(-M.fall, s.vy - gone * dt);
  if (l && s.kind !== "zig" && !(s.kind === "race" && s.air < .4)){ var top = Math.max(v, (I.run ? M.run : M.brisk) * sw), nx = s.vx + ix * l * 15 * dt, nz = s.vz + iz * l * 15 * dt, nv = Math.hypot(nx, nz); if (nv > top){ nx *= top / nv; nz *= top / nv; } s.vx = nx; s.vz = nz; if (s.kind !== "side" || s.air > .45) if (v > .8 && s.kind !== "kick") s.q += turnTo(s.q, Math.atan2(s.vx, s.vz)) * (1 - Math.exp(-dt * 7)); } else if (v > 0 && s.kind !== "zig" && s.kind !== "race") push(s, Math.max(0, v - 2.2 * dt));
  if (s.press < .001 || s.press < M.early){      /* the button, up here */
    if (s.kind === "" && s.air < M.late){ jump(s, I); return; }      /* a moment past the edge still counts */
    if (s.wall < M.late + .04 && s.off > .16){ kick(s); return; }
    if (s.press < .001 && !s.leapt && s.air > .06){ var room = s.y - G.floor(s.x, s.z, s.y); if (!(s.vy < 0 && room < -s.vy * M.early + .1)){ leap(s, ix, iz, l); } }
  }
  var rock = s.kind === "zig" && (I.own || s.tp < .4); if (rock && s.wall < .5){ e = s.vx * s.wx + s.vz * s.wz; s.vx -= s.wx * (2.4 + e); s.vz -= s.wz * (2.4 + e); } /* stays on the rock */ w = go(s, G, s.y + (s.vy > 0 ? .1 : .22), dt); s.push = 0;
  if (w){ var into = against(s, w), toward = l ? -(ix * w.x + iz * w.z) : 0; if (w.top > s.y + .9){ s.wall = 0; s.wx = w.x; s.wz = w.z; } if ((toward > .35 || into > 1.5) && s.vy < 4.5){ e = edge(s, G, -w.x, -w.z, M.hands); if (e){ pull(s, e, e[2] - s.y < .75 && spd(s) + into > 3); return; } } if (s.kind === "race" && !w.end && w.top > s.y + 1){ hang(s, w); s.kind = "race"; s.vy = 4; return; } if (rock && toward > .2 && !w.end && s.vy < 1 && w.top > s.y + .5){ /* up steep rock, left and right */ s.n = s.n === 1 ? 0 : 1; var z_ = s.n ? 3.2 : -3.2; s.vx = -w.z * z_ - w.x * 2.4; s.vz = w.x * z_ - w.z * 2.4; s.vy = up(1.2); s.air = 0; told(s, "zig", s.n); return; } if (toward > .5 && !rock && s.vy < 2.4 && s.air > .12 && s.off > .3 && !w.end && w.top > s.y + 1){ hang(s, w); return; } }
  y = G.floor(s.x, s.z, s.y); var ny = s.y + s.vy * dt; sea = G.sea(s.x, s.z);
  if (sea !== null && ny < sea - .5 && s.vy < 0){ s.y = ny; wet(s, sea); return; }
  if (s.vy <= 0 && ny <= y){ if (y - s.y > .6 && y - s.y < 50){ /* came down inside something: up onto it, softly */ s.y += Math.min(y - s.y, 9 * dt + s.off_); s.vy = 0; if (s.y >= y - .01) land(s, G, y, I); return; } land(s, G, y, I); if (s.on && s.press < M.early) jump(s, I); return; }
  s.y = ny; if (s.y < -40){ s.y = y; s.vy = 0; }
}
/* whoever keeps pushing straight at what stands in the way wants to get up there: no button needed. Along a wall, past it or up to a person nothing of the kind happens */
function wants(s, G, w, ix, iz, l, run){ var x = s.x - w.x * (M.r + .15), z = s.z - w.z * (M.r + .15), top = Math.max(w.top, G.wall(x, z, s.y), G.wall(s.x - w.x * .62, s.z - w.z * .62, s.y)); if (!w || w.end || l < .6 || -(ix * w.x + iz * w.z) < (s.got < .8 ? .3 : .85) /* in a corner, however one stands */ || top < s.y + .5 || G.who && G.who(x, z, s)){ s.lay = Math.max(0, s.lay - DT); return false; } s.lay += DT; if (s.lay < (run ? .20 : .34)) return false; s.lay = 0; var e = edge(s, G, -w.x, -w.z, M.hands); if (e) pull(s, e, false); else if (top > s.y + 1){ hang(s, w); s.vy = 2.2; } else return false; return true; }
/* on a wall: hands and feet on it, up as long as somebody pushes */
function hang(s, w){ s.wx = w.x; s.wz = w.z; s.vx = s.vz = 0; s.vy = Math.max(0, Math.min(s.vy, 2.4)); s.on = false; s.kind = ""; s.n = 0; s.leapt = false; set(s, "climb"); told(s, "climb", 1); }
function climb(s, I, G, ix, iz, l){
  var dt = DT, n = N_, side, into, e, up_, y; if (!s.wx && !s.wz){ if (!hit(G, s.x, s.z, s.y + .3, M.r + .2, n)){ s.air = .2; set(s, "air"); return; } s.wx = n.x; s.wz = n.z; }
  into = -(ix * s.wx + iz * s.wz) * l; side = (ix * -s.wz + iz * s.wx) * l; var race = s.kind === "race"; if (race && into < -.45){ s.kind = ""; race = false; } if (race) into = 1; /* the fastest up a tree there is, once begun all the way up, unless they pull away or jump */
  if (s.press < M.early){ if (s.t < .16 || into < .25){ kick(s); return; } s.press = 9; s.vy = M.spurt; told(s, "spurt", 1); }
  if (into < -.45){ s.vx = s.wx * 2.4; s.vz = s.wz * 2.4; s.vy = 0; s.air = .2; s.off = 0; s.kind = ""; set(s, "air"); return; }
  up_ = into > .2 ? race ? 6.6 : into * (I.run ? M.dash : M.climb) : into < -.15 ? into * 4 : 0; if (s.vy > up_ + .05) s.vy = Math.max(up_, s.vy - 13 * dt); else s.vy += (up_ - s.vy) * (1 - Math.exp(-dt * 14));
  if (Math.abs(side) < .25) side = 0; var ax = -s.wz * side * 2.1 * dt, az = s.wx * side * 2.1 * dt; if (!hit(G, s.x + ax, s.z + az, s.y + .25, M.r - .06, null)){ s.x += ax; s.z += az; } s.y += s.vy * dt; s.vx = -s.wz * side * 2.1; s.vz = s.wx * side * 2.1;
  var near = hit(G, s.x - s.wx * .14, s.z - s.wz * .14, s.y + .25, M.r, n); if (!near && into > .2 && hit(G, s.x - s.wx * .34, s.z - s.wz * .34, s.y + .45, M.r, n) && !n.end){ s.x -= s.wx * .06; s.z -= s.wz * .06; near = true; } /* a cliff that leans back is followed */
  if (!near){ /* past its top or its side */ e = edge(s, G, -s.wx, -s.wz, M.hands); if (e){ pull(s, e, false); return; } if (into > .2 && s.vy > .1){ s.vx = -s.wx * 2.6; s.vz = -s.wz * 2.6; s.vy = 4.4; s.held = false; } s.air = .2; s.off = .1; s.kind = ""; set(s, "air"); return; }
  if (n.end){ s.vx = n.x; s.vz = n.z; s.air = .2; set(s, "air"); return; } var k = 1 - Math.exp(-dt * 10), wx = s.wx + (n.x - s.wx) * k, wz = s.wz + (n.z - s.wz) * k, q = Math.hypot(wx, wz) || 1; s.wx = wx / q; s.wz = wz / q; if (hit(G, s.x, s.z, s.y + .25, M.r - .05, n)){ s.x += n.x * .02; s.z += n.z * .02; } s.q += turnTo(s.q, Math.atan2(-s.wx, -s.wz)) * .25;
  if (into > .2 && (e = edge(s, G, -s.wx, -s.wz, M.hands))){ pull(s, e, false); return; }
  y = G.floor(s.x, s.z, s.y); if (s.y <= y + .01 && s.vy <= .01){ s.y = y; s.vy = 0; s.on = true; s.since = 9; set(s, "ground"); }
  var sea = G.sea(s.x, s.z); if (sea !== null && s.y < sea - M.chin) wet(s, sea);
}
/* ── under the water ── the same as in the reef (reef-core.js): down to a little over the bed by itself, up as long as the button is held. The bed carries one over its
   own slopes, so nobody hangs on a bank; where it gets shallow one is on top again. Out of breath (s.tired) one drifts up, and goes on steering */
function deep(G, x, z){ var b = G.bed ? G.bed(x, z) : -99; return b < -90 ? 0 : G.level(x, z) - b; }
function dive(s, I, G, sea, ix, iz, l){
  var dt = DT, b = G.bed ? G.bed(s.x, s.z) : -99, top = (sea === null ? b < -90 ? s.y + M.chin : G.level(s.x, s.z) : sea) - M.chin, low = b + .2, up_ = !!I.down || !!s.tired, e;
  if (b < -90 || low > top - .3){ s.y = Math.max(s.y, Math.min(top, low)); s.kind = "swim"; set(s, "swim"); told(s, "surface", 1); return; }      /* no water to dive in any more */
  s.held = up_; var want = l * (s.fin ? M.dive : M.swim) * (I.run ? 1.25 : 1) * (I.swift ? M.swift : 1), a = 1 - Math.exp(-dt * 2.6); s.vx += (ix * want - s.vx) * a; s.vz += (iz * want - s.vz) * a; if (l) s.q += turnTo(s.q, Math.atan2(ix, iz)) * (1 - Math.exp(-dt * 5));
  if (e = G.back && G.back(s.x, s.z)){ s.vx += (e.x * 5 - s.vx) * dt * 1.6; s.vz += (e.z * 5 - s.vz) * dt * 1.6; }
  e = go(s, G, Math.max(s.y, low) + .7, dt); if (e) against(s, e);
  var vy = up_ ? M.lift : s.y > low ? -Math.min(M.sink, (s.y - low) * 1.8 + .05) : Math.min(3.4, (low - s.y) * 5); s.vy += (vy - s.vy) * (1 - Math.exp(-dt * (up_ ? 3 : 4))); s.y += s.vy * dt; if (s.y < low - .25){ s.y = low - .25; if (s.vy < 0) s.vy = 0; }
  if (s.y >= top){ s.y = top; if (sea === null){ if (s.vy > 0) s.vy = 0; } /* below a bridge: on, and up behind it */ else if (up_ || s.t > .5){ s.press = 9; set(s, "swim"); told(s, "surface", 1); } }
}
function kick(s){ var v = Math.max(M.away, Math.min(6, spd(s))), tx = s.vx - (s.vx * s.wx + s.vz * s.wz) * s.wx, tz = s.vz - (s.vx * s.wx + s.vz * s.wz) * s.wz; s.vx = s.wx * v + tx * .6; s.vz = s.wz * v + tz * .6; s.q = Math.atan2(s.vx, s.vz); s.vy = up(M.kick); s.kind = "kick"; s.n = 1; s.held = true; s.press = 9; s.wall = 9; s.off = 0; s.leapt = false; s.air = 0; set(s, "air"); told(s, "kick", v); }
function wet(s, sea){ told(s, "splash", Math.max(1, -s.vy)); s.vy = Math.max(-5, s.vy * .45); s.on = false; s.kind = "swim"; s.n = 0; push(s, Math.min(spd(s), s.fin ? M.fins * 1.25 : 3)); set(s, "swim"); }
/* feet stay on the ground over bumps and down slopes; past an edge one falls */
function follow(s, G, was, most){ var y = G.floor(s.x, s.z, s.y), d = y - s.y; if (d < -Math.max(.16, spd(s) * DT * most + .05)){ s.on = false; s.air = 0; s.vy = 0; if (s.mode !== "slide") s.kind = ""; s.off = 0; s.leapt = false; s.held = false; set(s, "air"); return; } /* a step is taken softly. What goes up evenly is no step: whoever ran up a slope ran a quarter of a metre inside it, and down it above it */ var g_ = s.gr || 0; s.gr = clamp(g_ + (d - g_) * (d * g_ <= 0 || Math.abs(d) < Math.abs(g_) ? .6 /* the slope ends: at once, or one runs on into the flat */ : .14), -.14, .14); s.soft = clamp((s.soft || 0) - d + s.gr, -.5, .5); s.y = y; }
/* in a room (room-core.js) one's head stops at the ceiling */
function under(s, G){ if (G.side) G.side(null); if (s.on || !G.roof) return; var c = G.roof(s.x, s.z, s.y) - 1.25; if (s.y > c){ s.y = c; if (s.vy > 0) s.vy = 0; } }
function tick(s, I, G){ s.ox = s.x; s.oy = s.y + (s.on ? s.soft || 0 : 0); s.oz = s.z; s.oq = s.q; one(s, I, G); under(s, G); s.soft *= .80; s.nx = s.x; s.ny = s.y; s.nz = s.z; }
/* what is drawn: the sums go in steps of a sixtieth, pictures come whenever the screen wants one, a hair sooner or later. Without this one picture showed no step and the next one two: a runner stood still
   and went twice as fast in turn, on every screen. So the picture shows the way between the last two steps; whoever was set down elsewhere since is there at once */
function shown(s){ var y = s.y + (s.on ? s.soft || 0 : 0), k = s.part == null ? 1 : s.part; if (k >= 1 || s.nx !== s.x || s.ny !== s.y || s.nz !== s.z || Math.hypot(s.x - s.ox, s.y - s.oy, s.z - s.oz) > 1) return { x: s.x, y: y, z: s.z, q: s.q }; return { x: s.ox + (s.x - s.ox) * k, y: s.oy + (y - s.oy) * k, z: s.oz + (s.z - s.oz) * k, q: s.q - turnTo(s.oq, s.q) * (1 - k) }; }
function step(s, I, G, dt){ s.did.length = 0; s.rest += Math.min(dt, .25); var n = 0; while (s.rest >= DT - 1e-9){ s.rest -= DT; tick(s, I, G); if (++n > 40) { s.rest = 0; break; } } s.part = clamp(s.rest / DT, 0, 1); return s; }
/* does anybody still have to work it out: is somebody moving or going to */
function still(s, I){ return s.on && s.mode === "ground" && !s.vx && !s.vz && !(Math.hypot(I.x, I.z) > .05) && !I.down && !I.own && s.press > M.early && !s.tap && s.op > M.early && s.nt > .8; }

/* ── for the others ── "m|t|x,z,y|vx,vz,vy|ix,iz|q|MKNF": the moment, where, how fast, which way the stick is pushed, which way they face; how (a letter), which jump (a letter), the rhythm's
   number, what is pressed: 1 sprint, 2 the button, 4 leapt already, 8 a swimmer born, and when the button was let go again, in fiftieths of a second, if that is known already */
var MODE = { ground: "g", air: "a", skid: "k", slide: "s", swim: "w", ledge: "l", over: "o", climb: "c", chute: "h", dive: "d", crouch: "q", dig: "t", ball: "b", nap: "e", sprout: "p", mime: "m" }, KIND = { "": "n", first: "f", second: "s", third: "t", side: "b", leap: "l", twirl: "w", kick: "k", bounce: "u", ledge: "e", over: "o", stroke: "r", swim: "m", fly: "y", spring: "p", zig: "z", pop: "j", ball: "v", race: "h", flip: "i", spin: "x", float: "a", joy: "c", reach: "d", plop: "P", sit: "S", flap: "F", loop: "L", song: "Q", coil: "C", dizzy: "Z", cling: "T", stuck: "D", hoop: "H", pot: "O" }, MB = {}, KB = {}; for (var k1 in MODE) MB[MODE[k1]] = k1; for (var k2 in KIND) KB[KIND[k2]] = k2;
function c(x){ return Math.round(x * 100); }
/* quick after a drink: the stick's own numbers say so, as they can't be longer than one otherwise (1.5 to 1.9); a page from before 2 Jan 2027 takes them for a full stick */
function write(s, t, I, rel){ var l = Math.hypot(I.x, I.z), k = l < .01 ? 1 : (I.swift ? 1.5 + .4 * Math.min(1, l) : Math.min(1, l)) / l, L = ["m", Math.round(t).toString(36), c(s.x) + "," + c(s.z) + "," + c(s.y), c(s.vx) + "," + c(s.vz) + "," + c(s.vy), Math.round(I.x * k * 50) + "," + Math.round(I.z * k * 50), c(turnTo(0, s.q)), (MODE[s.mode] || "g") + (KIND[s.kind] || "n") + s.n + ((I.run ? 1 : 0) + (s.held ? 2 : 0) + (s.leapt ? 4 : 0) + (s.fin ? 8 : 0)).toString(16) + (rel >= 0 ? Math.min(35, Math.round(rel * 50)).toString(36) : "")]; if (s.mode === "mime") L.push(c(s.t) + ",0,0"); /* how far he is in it */ else if (s.grab) L.push(c(s.grab.x) + "," + c(s.grab.z) + "," + c(s.grab.y)); return L.join("|"); }
function three(p, a, b){ var L = String(p).split(",").map(function(e){ return /^-?\d{1,6}$/.test(e) ? +e / 100 : NaN; }); return L.length === 3 && (Math.abs(L[0]) <= a && Math.abs(L[1]) <= a || a > 100 && L[0] > 4950 && L[0] < 5050 && Math.abs(L[1]) < 50 /* in Stamp's hall (planet3d.js, ROOM) */) && Math.abs(L[2]) <= b ? L : null; }
function read(line){ if (typeof line !== "string" || line.length > 120) return null; var p = line.split("|"), t, a, v, d, q, h, g = null; if (p[0] !== "m" || p.length < 7 || p.length > 8 || !/^[0-9a-z]{6,9}$/.test(p[1])) return null; t = parseInt(p[1], 36); a = three(p[2], 900, 400); v = three(p[3], 18, 20); d = /^-?\d{1,2},-?\d{1,2}$/.test(p[4]) ? p[4].split(",").map(function(e){ return +e / 50; }) : null; q = /^-?\d{1,3}$/.test(p[5]) ? +p[5] / 100 : NaN; h = /^([gakswlochdqtbepm])([nfstblwkueormypzjvhixacdPSFLQCZTDHO])([0-2])([0-9a-f])([0-9a-z]?)$/.exec(p[6]);
  if (!a || !v || !d || !isFinite(q) || !h) return null; if (p.length === 8 && !(g = three(p[7], 900, 400))) return null; var f = parseInt(h[4], 16), l = Math.hypot(d[0], d[1]), sw = l > 1.47 && l < 1.95; if (l > 1) d = d.map(function(e){ return e / l * (sw ? clamp((l - 1.5) / .4, .06, 1) : 1); }); return { k: "m", t: t, x: a[0], z: a[1], y: a[2], vx: v[0], vz: v[1], vy: v[2], ix: d[0], iz: d[1], q: q, mode: MB[h[1]], kind: KB[h[2]], n: +h[3], run: !!(f & 1), held: !!(f & 2), leapt: !!(f & 4), fin: !!(f & 8), swift: sw, rel: h[5] ? parseInt(h[5], 36) / 50 : 9, grab: g }; }
/* what everybody else sees: from that line on with the same sums. After HOLD without news nobody pushes any more, and they come to a halt */
var HOLD = 2.2;
function seen(m, G){
  var s = start(m.x, m.y, m.z, m.q), I = { x: m.ix, z: m.iz, run: m.run, down: m.held, swift: !!m.swift }, T = 0, done = []; s.vx = m.vx; s.vy = m.vy; s.vz = m.vz; s.mode = m.mode; s.kind = m.kind; s.n = m.n; s.held = s.was = m.held; s.leapt = m.leapt; s.fin = m.fin; s.on = m.mode === "ground" || m.mode === "skid" || m.mode === "slide" || m.mode === "chute" || m.mode === "crouch" || m.mode === "dig" || m.mode === "ball" || m.mode === "nap" || m.kind === "sit"; if (m.mode === "mime") s.t = m.grab ? clamp(m.grab[0], 0, 5) : 0; I.own = s.owns = /^(crouch|dig|ball)$/.test(m.mode) || /^(zig|race|ball)$/.test(m.kind); s.ex = m.x; s.ez = m.z; if (m.mode === "dig") s.t = m.n ? .3 : Math.min(.3, Math.hypot(m.vx, m.vz) / 6.2 / (Math.hypot(m.ix, m.iz) > .06 ? Math.min(1, Math.hypot(m.ix, m.iz)) : .8) * .3); s.air = m.mode === "air" ? .2 : 0; if (m.kind === "spin") s.wh = 1; s.warm = m.run ? 1 : .5;
  if (m.mode === "ledge" || m.mode === "over"){ if (m.grab){ s.grab = null; pull(s, [m.grab[0], m.grab[1], m.grab[2]], m.mode === "over"); s.did.length = 0; } else { s.mode = "air"; s.on = false; } }
  return { m: m, s: s, I: I, did: done, at: function(now){ var to = Math.min((now - m.t) / 1000, 14); done.length = 0; while (T + DT <= to){ T += DT; if (T >= m.rel) I.down = false; if (T > HOLD && s.mode !== "crouch") I.own = false; if (T > HOLD){ I.x = I.z = 0; I.run = I.down = false; if (T > HOLD + 1 && still(s, I)){ T = to; break; } } s.did.length = 0; tick(s, I, G); if (to - T < .3) for (var i = 0; i < s.did.length; i++) done.push(s.did[i]); } s.part = clamp((to - T) / DT, 0, 1); return s; } };
}
function off(a, b){ return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }
root.TPMove = { flipped: flipped, deep: deep, M: M, FINS: FINS, DT: DT, HOLD: HOLD, start: start, step: step, shown: shown, still: still, TRY: TRY, MIMES: MIMES, lean: lean, hit: hit, pull: pull, write: write, read: read, seen: seen, off: off, up: up };
if (typeof module === "object" && module.exports) module.exports = root.TPMove;
})(typeof window !== "undefined" ? window : globalThis);
