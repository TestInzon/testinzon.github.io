/* helper-core.js — v2.713.0 · how a helper walks beside its player
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: a helper "who follows them around", for whoever is on their own; "you can summon them and make them disappear at once as well".
   Each page works this out for itself, for its own helper and for everybody else's: nothing of it goes over the wire (HELPER.md in the project's notes).
   A helper keeps a friendly distance, goes where its player has gone, stands aside, and never stands in a doorway, in the narrow of a path or before
   the camera. Whoever is left far behind says so (step answers "lost"), and comes back in a puff of sparkles: helper3d.js.
     const B = TPHelperCore.brain({ free(x, z), y(x, z), passes(x0, z0, x1, z1), route(x0, z0, x1, z1), near(x, z), shy: [[x, z, metres], …], side: 1 | -1 })
     B.put(x, z, q)          it stands there now
     { deep(x, z) } beside the others: water to swim in there
     B.step(dt, me, o)       me = { x, z, y, q, vx, vz, mv: { s } how they move (move-core.js), riding } its player; o = { cam: the angle from the player to the camera, folk: [[x, z], …], go: [x, z] walk
                             just there, near: metres it may stay away, still: stay where you are,
                             room: how near it may come, for a high five }   →  "", "lost", or "there" once at o.go
     B.spot(me, o)           a good place to stand beside somebody: [x, z]
     B.x .z .q .vx .vz .going
     B.as                    null on plain ground. Else how it moves just now, in move-core's own words: { x, y, z, mode, kind, … } (over a fence, along a roof, up a wall, swimming)
   It is as fast as they are, whatever makes them so: no speed of its own stands in here but a little more to catch up with (the owner, 1 Jan 2027: "make helper match speed of user
   when running together"). Beside them where there is room for two. Where there isn't, or where they went another way than round on the ground, it goes their very way a moment behind
   them: every step of theirs is kept for the last metres (`way_`), with how they took it.
   No page, no 3D in here: tests/check-v2-helper.js walks it through a thousand turns as it is. */
(function(root){
"use strict";
var BACK = .3 /* beside, hardly behind: behind somebody is where the camera is */, SIDE = 1.75, NEAR = 1.3, FAR = 2.7, LOST = 17, STEP = .5 /* as they do, M.step */, ROOM = 1.56 /* two heads and two pairs of arms side by side: nearer than that and they would go into each other */;
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
function turn(a, b){ var d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }
/* what of their ways of going it does as well: nobody digs, rolls up or sings who isn't that one of the ten */
var MODES = { ground: 1, air: 1, swim: 1, dive: 1, climb: 1, over: 1, ledge: 1, slide: 1, skid: 1, chute: 1 }, KINDS = { first: 1, second: 1, third: 1, side: 1, leap: 1, kick: 1, bounce: 1, stroke: 1, twirl: 1 }, RESTS = { ground: 1, swim: 1, dive: 1 };
function brain(o){
  var B = { x: 0, z: 0, q: 0, vx: 0, vz: 0, going: false, side: o.side || 1, wide: 0 /* a lantern at a wing's tip needs this much more room */ }, trail = [], seat = null, stood = 0, stuck = 0, best = 1e9, way = null, wayAt = 0, t = 0, head = null, asked = null, way_ = [], on_ = null /* how far along their way it is */, aside = [0, 0], lat_ = 0 /* in the water it swims beside them, so far to the side */, plain = 0, shy = o.shy || [], blind = 0, lost_ = 0;
  function free(x, z, y){ return o.free(x, z) && (y == null || Math.abs(o.y(x, z) - y) <= STEP); }
  /* how open it is round a spot: a gate or a gangway has walls on two sides. One is never left standing there */
  function open(x, z){ var n = 0, y = o.y(x, z); for (var i = 0; i < 12; i++){ var a = i * Math.PI / 6; if (free(x + Math.cos(a) * 1.1, z + Math.sin(a) * 1.1, y)) n++; } return n / 12; }
  function shyOf(x, z){ for (var i = 0; i < shy.length; i++) if (Math.hypot(x - shy[i][0], z - shy[i][1]) < shy[i][2]) return true; return false; }
  function crowd(L, x, z){ var n = 0; for (var i = 0; L && i < L.length; i++){ var d = Math.hypot(x - L[i][0], z - L[i][1]); if (d < 1.15) n += 1.15 - d; } return n; }
  /* where to stand beside somebody who stands: as few steps as can be, not before their nose, not between them and the eye of the camera */
  B.spot = function(me, q){
    q = q || {}; var win = null, low = 1e9, y = o.y(me.x, me.z);
    for (var r = 1.85 + B.wide; r < 3.6; r += .42) { for (var i = 0; i < 20; i++){
      var a = me.q + i * Math.PI / 10, x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r; if (!free(x, z) || Math.abs(o.y(x, z) - y) > .5 || shyOf(x, z)) continue;
      var nose = Math.abs(turn(a, me.q)), eye = q.cam == null ? 9 : Math.abs(turn(a, q.cam)), air = open(x, z), w = Math.hypot(x - B.x, z - B.z) * .8 + (nose < .75 ? 3.2 : nose > 2.5 ? .5 : 0) + (eye < .62 ? 4 : eye < .9 ? 1 : 0) + (air < .7 ? 5 : air < .9 ? 1 : 0) + crowd(q.folk, x, z) * 4 + r * .5 + (o.passes(me.x, me.z, x, z) ? 0 : 3);
      if (w < low){ low = w; win = [x, z]; } } if (win && low < 3) break; }
    return win || o.near(me.x, me.z) || [me.x, me.z];
  };
  /* their way, step by step; l: how long it is up to there */
  function keep(me){ var e = way_[way_.length - 1], m = me.mv && me.mv.s, d = e ? Math.hypot(me.x - e.x, me.z - e.z) : 0, h = e ? Math.abs(me.y - e.y) : 0; if (me.riding || d > 3.5){ way_ = []; on_ = null; e = null; if (me.riding) return; } if (e && d + h < .05 && (m ? m.mode : "ground") === e.s.mode) return;
    var s = {}; if (m) for (var k in m) if (k !== "did" && k !== "part" /* what is drawn between two steps of theirs is theirs (move-core.js, shown) */ && typeof m[k] !== "function") s[k] = m[k]; if (!m || !MODES[s.mode]){ s.mode = "ground"; s.on = true; } s.kind = KINDS[s.kind] ? s.kind : ""; s.hop = s.hop || 0; way_.push({ x: me.x, y: me.y, z: me.z, s: s, l: e ? e.l + d + h * .7 : 0, flat: (!m || s.mode === "ground") && o.free(me.x, me.z) && Math.abs(o.y(me.x, me.z) - me.y) < .34 });
    while (way_.length > 400 || way_.length > 2 && way_[way_.length - 1].l - way_[0].l > 24) way_.shift(); }
  function there(l){ var a = 0, b = way_.length - 1; if (b < 0) return null; while (b - a > 1){ var m = a + b >> 1; if (way_[m].l <= l) a = m; else b = m; } var A = way_[a], E = way_[b], k = E.l > A.l ? clamp((l - A.l) / (E.l - A.l), 0, 1) : 1, n = k < .5 ? A : E, s = {}; for (var i in n.s) s[i] = n.s[i]; s.x = A.x + (E.x - A.x) * k; s.y = A.y + (E.y - A.y) * k; s.z = A.z + (E.z - A.z) * k; return { s: s, flat: A.flat && E.flat, at: n }; }
  /* onto their way: the latest step of it that one can walk straight to, else the nearest */
  function join(){ var i, near_ = null, low = 2.2; for (i = way_.length - 1; i >= 0; i -= 2){ var e = way_[i], d = Math.hypot(e.x - B.x, e.z - B.z); if (e.flat && d < 7 && (d < .5 || o.passes(B.x, B.z, e.x, e.z))) { near_ = e; break; } if (d < low && Math.abs(e.y - o.y(B.x, B.z)) < .8){ low = d; near_ = e; } } if (!near_) return false; on_ = near_.l; lat_ = 0; aside = [B.x - near_.x, B.z - near_.z]; return true; }
  /* round to where it goes or looks: gathers speed first and comes to rest softly. At full speed from one picture to the next the body jerked (tests/head-turn.mjs) */
  function round(to, k, dt){ var d = -turn(B.q, to), v = B.spin || 0, e = Math.exp(-k * dt), c = (v + k * d) * dt; B.spin = (v - k * c) * e; B.q = B.q - d + (d + c) * e; }
  /* a moment behind them on it, at their speed. Once they stand it stops where one can stand */
  function behind(dt, me, v, on){ var end = way_[way_.length - 1].l, gap = ROOM + B.wide + .12, goal, i, e, h_ = head || 0, hc = Math.cos(h_), hs = Math.sin(h_), to_ = gap * .97 * B.side, here_ = way_[way_.length - 1], m0 = there(on_).s.mode, side_ = /^(swim|dive)$/.test(here_.s.mode) && /^(swim|dive)$/.test(m0) && o.deep && o.deep(me.x + hc * to_, me.z - hs * to_) && o.deep(me.x + hc * to_ * .5, me.z - hs * to_ * .5) ? to_ : 0; lat_ += clamp(side_ - lat_, -1.7 * dt, 1.7 * dt); goal = end - Math.max(.3, Math.sqrt(Math.max(0, gap * gap - lat_ * lat_))); on_ = Math.max(on_, way_[0].l); if (!on){ var best_ = null; for (i = way_.length - 1; i >= 0 && way_[i].l >= on_; i--){ e = way_[i]; if (RESTS[e.s.mode] && (e.s.mode !== "ground" || e.s.on !== false)){ if (best_ == null || e.l >= goal) best_ = e.l; } } goal = best_ == null ? on_ : best_; if (goal < end - gap && !RESTS[there(on_).s.mode]) goal = Math.max(goal, on_); }
    var more = goal - on_, go = more <= 0 ? 0 : Math.min(more / Math.max(dt, .001), (on ? v : .4) + Math.min(more * 2.4, v * .35 + 3.2)); var l = Math.hypot(aside[0], aside[1]); if (l < .5) on_ += go * dt; /* first straight to it, then along it */ var p = there(on_), s = p.s, k = l ? Math.max(0, l - (v * .8 + 3) * dt) / l : 0, x0 = B.x, z0 = B.z; aside[0] *= k; aside[1] *= k; if (l * k < .5 && p.flat && !o.free(s.x + aside[0], s.z + aside[1])) aside = [0, 0]; s.x += aside[0] + hc * lat_; s.z += aside[1] - hs * lat_; if (l * k > .3 && p.flat) s.y = o.y(s.x, s.z);
    var w = Math.hypot(s.vx || 0, s.vz || 0); B.x = s.x; B.z = s.z; B.vx = (s.x - x0) / Math.max(dt, .001); B.vz = (s.z - z0) / Math.max(dt, .001); w = Math.hypot(B.vx, B.vz); B.going = w > .18; if (go < .05){ s.vx = s.vz = 0; if (s.mode !== "air") s.vy = 0; } else { s.vx = B.vx; s.vz = B.vz; } if (w > .5) round(Math.atan2(B.vx, B.vz), Math.min(16, 3 + w * 7), dt); s.q = B.q; B.as = p.flat && o.free(s.x, s.z) ? null : s; B.flat = p.flat; return s; }
  B.as = null;
  B.put = function(x, z, q){ way_ = []; on_ = null; B.as = null; plain = 0; B.x = x; B.z = z; if (q != null) B.q = q; B.vx = B.vz = 0; B.going = false; trail = []; way = null; seat = [x, z]; stood = 0; stuck = 0; best = 1e9; asked = null; };
  function plan(x, z){ if (way && t < wayAt && Math.hypot(way.to[0] - x, way.to[1] - z) < .8) return; wayAt = t + .7; way = o.passes(B.x, B.z, x, z) ? null : o.route(B.x, B.z, x, z); if (way && !way.length) way = null; if (way){ way = { L: way, to: [x, z] }; } }
  B.step = function(dt, me, q){
    q = q || {}; t += dt; var say = "", v = Math.hypot(me.vx, me.vz), on = v > .3, d = Math.hypot(me.x - B.x, me.z - B.z), last = trail[trail.length - 1], tx, tz, stop = 0;
    if (!last || Math.hypot(me.x - last[0], me.z - last[1]) > .45){ trail.push([me.x, me.z]); if (trail.length > 90) trail.shift(); }
    if (q.go || q.still){ if (!B.as) on_ = null; } keep(me);
    if (on){ var h = Math.atan2(me.vx, me.vz); if (stood > .3 || head == null){ head = h; var si = (B.x - me.x) * Math.cos(h) - (B.z - me.z) * Math.sin(h); if (Math.abs(si) > .2) B.side = si > 0 ? 1 : -1; /* off together on the side where it stands, not across behind them */ } head += turn(head, h) * (1 - Math.exp(-dt * 3)); stood = 0; seat = null; } else { stood += dt; }
    if (q.go){ if (asked !== q.go && (!asked || Math.hypot(asked[0] - q.go[0], asked[1] - q.go[1]) > .3)){ best = 1e9; stuck = 0; } asked = q.go; tx = q.go[0]; tz = q.go[1]; }
    else if (q.still){ tx = B.x; tz = B.z; }
    else if (on){
      /* on the way: beside them, a little behind, where there is room for two; else right behind them, and where that isn't ground to walk on, their own way */
      var s = Math.sin(head), c = Math.cos(head), k = B.side, w_ = SIDE + B.wide, gap = ROOM + B.wide + .12, m_ = me.mv && me.mv.s, own = o.free(me.x, me.z) && (!m_ || /^(ground|air|skid)$/.test(m_.mode)) && (me.y == null || Math.abs(o.y(me.x, me.z) - me.y) < (m_ && m_.mode === "air" ? 4 : .6)), at = function(a, b){ var x = me.x + s * a + c * b, z = me.z + c * a - s * b; return own && free(x, z) && o.passes(me.x, me.z, x, z) ? [x, z] : null; }, place = at(-BACK, w_ * k);
      if (place) blind = 0; else { blind += dt; var other = at(-BACK, -w_ * k); if (other && blind > .7){ B.side = -k; blind = 0; } place = other && blind === 0 ? other : at(-gap * .66, gap * .76 * k) || at(-gap * .66, -gap * .76 * k) /* half beside them, so that one still sees them */ || at(-gap, 0) || other; }
      var clear = !!place && (d < 2.4 || o.passes(B.x, B.z, place[0], place[1])); plain = clear ? plain + dt : 0;
      if (me.riding) on_ = null; else if (on_ == null){ if (!clear) { lost_ += dt; if (lost_ > .12 || !place) join(); } else lost_ = 0; } else if (plain > .22 && B.flat && o.free(B.x, B.z) && Math.hypot(aside[0], aside[1]) < .3){ on_ = null; B.as = null; lost_ = 0; }
      if (on_ != null){ behind(dt, me, v, true); return ""; }
      if (place){ tx = place[0]; tz = place[1]; } else { var i = trail.length - 1; while (i > 0 && Math.hypot(trail[i][0] - me.x, trail[i][1] - me.z) < (ROOM + B.wide)) i--; tx = trail[i][0]; tz = trail[i][1]; }
    } else if (on_ != null && !(B.flat && o.free(B.x, B.z) && o.free(me.x, me.z) && me.y != null && Math.abs(o.y(me.x, me.z) - me.y) < .5 && !(me.mv && me.mv.s && me.mv.s.mode === "air"))){ if (way_.length){ behind(dt, me, v, false); return ""; }
      tx = B.x; tz = B.z; } else { on_ = null; B.as = null;
      /* they stand: a moment later I have found my own place, and there I stay as long as it is a good one */
      if (seat && (Math.hypot(seat[0] - me.x, seat[1] - me.z) > (q.near || FAR) + .7 || Math.hypot(seat[0] - me.x, seat[1] - me.z) < .9 || crowd(q.folk, seat[0], seat[1]) > .5)) seat = null;
      if (!seat && stood > .35) seat = B.spot(me, q); if (seat){ tx = seat[0]; tz = seat[1]; } else { tx = d > (ROOM + B.wide) ? me.x + (B.x - me.x) / d * (ROOM + B.wide) : B.x; tz = d > (ROOM + B.wide) ? me.z + (B.z - me.z) / d * (ROOM + B.wide) : B.z; }
    }
    var far = Math.hypot(tx - B.x, tz - B.z), gx = tx, gz = tz; if (far > .5 && !stop){ plan(tx, tz); if (way){ while (way.L.length > 1 && (Math.hypot(way.L[0][0] - B.x, way.L[0][1] - B.z) < .35 || o.passes(B.x, B.z, way.L[1][0], way.L[1][1]))) way.L.shift(); if (Math.hypot(way.L[0][0] - B.x, way.L[0][1] - B.z) < .2 && way.L.length < 2) way = null; else { gx = way.L[0][0]; gz = way.L[0][1]; } } } else way = null;
    /* somebody between me and where I am going: round them, on the side that is nearer */
    if (!q.still){ var wx = gx - B.x, wz = gz - B.z, wl = Math.hypot(wx, wz), who = (on && !q.go ? [] : [[me.x, me.z]]).concat(q.folk || []); if (wl > .3) for (var u = 0; u < who.length; u++){ var fx = who[u][0] - B.x, fz = who[u][1] - B.z, along = (fx * wx + fz * wz) / wl, off = (fx * wz - fz * wx) / wl; if (along < .05 || along > Math.min(wl, 3.2) || Math.abs(off) > Math.min((ROOM + B.wide), q.room || 9) - .04) continue;
      var sd = off > 0 ? -1 : 1, hit = false; for (var z2 = 0; z2 < 2 && !hit; z2++, sd = -sd){ var rx = who[u][0] + wz / wl * sd * ((ROOM + B.wide) + .16), rz = who[u][1] - wx / wl * sd * ((ROOM + B.wide) + .16); if (free(rx, rz) && o.passes(B.x, B.z, rx, rz)){ gx = rx; gz = rz; hit = true; } } break; } }
    var l = Math.hypot(gx - B.x, gz - B.z), pace = on && !q.go && !stop /* with them: as fast as they are, whatever makes them so */, want = far < .09 && !pace ? 0 : stop || clamp(pace ? v + Math.max(0, far - .2) * 1.7 : .35 + far * 1.35, .5, pace ? v * 1.35 + 2.2 : on ? v * 1.35 + 2.2 : 3.2), ux = l > .01 ? (gx - B.x) / l * want : 0, uz = l > .01 ? (gz - B.z) / l * want : 0;
    /* the two go as one: their very speed, and a little of what is missing to its place. Steered at the place itself it ran past it, turned round and ran past it again */
    if (pace && gx === tx && gz === tz){ var cx = (tx - B.x) * 2.4, cz = (tz - B.z) * 2.4, cl = Math.hypot(cx, cz), cm = 1.7 + v * .3; if (cl > cm){ cx *= cm / cl; cz *= cm / cl; } ux = me.vx + cx; uz = me.vz + cz; }
    var kk = 1 - Math.exp(-dt * (pace ? 9 : want > Math.hypot(B.vx, B.vz) ? 6 : 10));
    if (far < .5 && !on) { var m = far * 3.4; if (want > m){ ux *= m / want; uz *= m / want; } }
    B.vx += (ux - B.vx) * kk; B.vz += (uz - B.vz) * kk;
    var x0 = B.x, z0 = B.z, n = Math.max(1, Math.ceil(Math.hypot(B.vx, B.vz) * dt / .06)); for (var j = 0; j < n; j++){ var yy = o.y(B.x, B.z), px = B.x + B.vx * dt / n, pz = B.z + B.vz * dt / n; if (free(px, pz, yy)){ B.x = px; B.z = pz; } else if (free(px, B.z, yy)){ B.x = px; B.vz *= .5; } else if (free(B.x, pz, yy)){ B.z = pz; B.vx *= .5; } else { B.vx = B.vz = 0; break; } }
    /* and never into its player: whoever walks at me moves me along, straight away or to one side, wherever there is room */
    if (!q.still){ var ex = B.x - me.x, ez = B.z - me.z, el = Math.hypot(ex, ez), room = Math.min((ROOM + B.wide), q.room || 9); if (el < room){ if (el < .02){ ex = Math.cos(me.q); ez = -Math.sin(me.q); el = 1; } var push = Math.min(room - el, 6 * dt), ey = o.y(B.x, B.z), base = Math.atan2(ex, ez); for (var r2 = 0; r2 < 5; r2++){ var ra = base + [0, .7, -.7, 1.4, -1.4][r2], qx = B.x + Math.sin(ra) * push, qz = B.z + Math.cos(ra) * push; if (free(qx, qz, ey)){ B.x = qx; B.z = qz; break; } } } }
    var w = Math.hypot(B.x - x0, B.z - z0) / Math.max(dt, .001); B.going = w > .18; if (B.going) round(Math.atan2(B.x - x0, B.z - z0), Math.min(14, 3 + w * 7) /* a step or two to one side: no whirling round for that */, dt);
    else if (!q.go){ /* at rest: half towards whoever I am with, half where they look */ var to = Math.atan2(me.x - B.x, me.z - B.z), way2 = me.q + turn(me.q, to) * .45; if (Math.abs(turn(B.q, way2)) > .5 || B.settling){ B.settling = Math.abs(turn(B.q, way2)) > .06; round(way2, 7, dt); } else B.spin = 0; }
    /* no nearer for a while: something is in the way that has no way round */
    if (far < best - .12 || far < .5){ best = far; stuck = 0; } else if (!q.still) stuck += dt; if (on && !q.go) best = Math.max(best, far); if (q.go && far < .28) say = "there"; else if (d > LOST || stuck > 3.5 && far > 1){ say = "lost"; stuck = 0; best = 1e9; }
    return say;
  };
  return B;
}
root.TPHelperCore = { brain: brain, LOST: LOST, NEAR: NEAR };
if (typeof module !== "undefined") module.exports = root.TPHelperCore;
})(typeof window !== "undefined" ? window : globalThis);
