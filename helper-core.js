/* helper-core.js — v2.713.0 · how a helper walks beside its player
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: a helper "who follows them around", for whoever is on their own; "you can summon them and make them disappear at once as well".
   Each page works this out for itself, for its own helper and for everybody else's: nothing of it goes over the wire (HELPER.md in the project's notes).
   A helper keeps a friendly distance, goes where its player has gone, stands aside, and never stands in a doorway, in the narrow of a path or before
   the camera. Whoever is left far behind says so (step answers "lost"), and comes back in a puff of sparkles: helper3d.js.
     const B = TPHelperCore.brain({ free(x, z), y(x, z), passes(x0, z0, x1, z1), route(x0, z0, x1, z1), near(x, z), shy: [[x, z, metres], …], side: 1 | -1 })
     B.put(x, z, q)          it stands there now
     B.step(dt, me, o)       me = { x, z, y, q, vx, vz } its player; o = { cam: the angle from the player to the camera, folk: [[x, z], …], go: [x, z] walk
                             just there, near: metres it may stay away, still: stay where you are,
                             room: how near it may come, for a high five }   →  "", "lost", or "there" once at o.go
     B.spot(me, o)           a good place to stand beside somebody: [x, z]
     B.x .z .q .vx .vz .going
   No page, no 3D in here: tests/check-v2-helper.js walks it through a thousand turns as it is. */
(function(root){
"use strict";
var BACK = .3 /* beside, hardly behind: behind somebody is where the camera is */, SIDE = 1.75, NEAR = 1.3, FAR = 2.7, LOST = 17, TOP = 5.2, STEP = .30, ROOM = 1.56 /* two heads and two pairs of arms side by side: nearer than that and they would go into each other */;
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
function turn(a, b){ var d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }
function brain(o){
  var B = { x: 0, z: 0, q: 0, vx: 0, vz: 0, going: false, side: o.side || 1, wide: 0 /* a lantern at a wing's tip needs this much more room */ }, trail = [], seat = null, stood = 0, stuck = 0, best = 1e9, way = null, wayAt = 0, t = 0, head = null, asked = null, shy = o.shy || [], blind = 0;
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
  B.put = function(x, z, q){ B.x = x; B.z = z; if (q != null) B.q = q; B.vx = B.vz = 0; B.going = false; trail = []; way = null; seat = [x, z]; stood = 0; stuck = 0; best = 1e9; asked = null; };
  function plan(x, z){ if (way && t < wayAt && Math.hypot(way.to[0] - x, way.to[1] - z) < .8) return; wayAt = t + .7; way = o.passes(B.x, B.z, x, z) ? null : o.route(B.x, B.z, x, z); if (way && !way.length) way = null; if (way){ way = { L: way, to: [x, z] }; } }
  B.step = function(dt, me, q){
    q = q || {}; t += dt; var say = "", v = Math.hypot(me.vx, me.vz), on = v > .3, d = Math.hypot(me.x - B.x, me.z - B.z), last = trail[trail.length - 1], tx, tz, stop = 0;
    if (!last || Math.hypot(me.x - last[0], me.z - last[1]) > .45){ trail.push([me.x, me.z]); if (trail.length > 90) trail.shift(); }
    if (on){ var h = Math.atan2(me.vx, me.vz); if (stood > .3 || head == null){ head = h; var si = (B.x - me.x) * Math.cos(h) - (B.z - me.z) * Math.sin(h); if (Math.abs(si) > .2) B.side = si > 0 ? 1 : -1; /* off together on the side where it stands, not across behind them */ } head += turn(head, h) * (1 - Math.exp(-dt * 3)); stood = 0; seat = null; } else { stood += dt; }
    if (q.go){ if (asked !== q.go && (!asked || Math.hypot(asked[0] - q.go[0], asked[1] - q.go[1]) > .3)){ best = 1e9; stuck = 0; } asked = q.go; tx = q.go[0]; tz = q.go[1]; }
    else if (q.still){ tx = B.x; tz = B.z; }
    else if (on){
      /* on the way: a little behind and to the side, where there is room for two; else in the player's own footsteps */
      var s = Math.sin(head), c = Math.cos(head), k = B.side, a = me.x - s * BACK + c * (SIDE + B.wide) * k, b = me.z - c * BACK - s * (SIDE + B.wide) * k, e = me.x - s * BACK - c * (SIDE + B.wide) * k, f = me.z - c * BACK + s * (SIDE + B.wide) * k;
      if (free(a, b) && o.passes(me.x, me.z, a, b)){ tx = a; tz = b; blind = 0; } else if (free(e, f) && o.passes(me.x, me.z, e, f)){ blind += dt; tx = e; tz = f; if (blind > .8){ B.side = -k; blind = 0; } }
      else { var i = trail.length - 1; while (i > 0 && Math.hypot(trail[i][0] - me.x, trail[i][1] - me.z) < (ROOM + B.wide)) i--; tx = trail[i][0]; tz = trail[i][1]; }
      /* they are coming straight at me: aside, at once */
      var ax = B.x - me.x, az = B.z - me.z, ahead = (ax * me.vx + az * me.vz) / (v * (d || 1)); if (d < 1.7 && ahead > .55){ var g = (ax * me.vz - az * me.vx) >= 0 ? 1 : -1, nx = me.vz / v * g, nz = -me.vx / v * g; if (!free(B.x + nx * .8, B.z + nz * .8)){ nx = -nx; nz = -nz; } tx = B.x + nx * 1.1; tz = B.z + nz * 1.1; stop = 1.9; }
    } else {
      /* they stand: a moment later I have found my own place, and there I stay as long as it is a good one */
      if (seat && (Math.hypot(seat[0] - me.x, seat[1] - me.z) > (q.near || FAR) + .7 || Math.hypot(seat[0] - me.x, seat[1] - me.z) < .9 || crowd(q.folk, seat[0], seat[1]) > .5)) seat = null;
      if (!seat && stood > .35) seat = B.spot(me, q); if (seat){ tx = seat[0]; tz = seat[1]; } else { tx = d > (ROOM + B.wide) ? me.x + (B.x - me.x) / d * (ROOM + B.wide) : B.x; tz = d > (ROOM + B.wide) ? me.z + (B.z - me.z) / d * (ROOM + B.wide) : B.z; }
    }
    var far = Math.hypot(tx - B.x, tz - B.z), gx = tx, gz = tz; if (far > .5 && !stop){ plan(tx, tz); if (way){ while (way.L.length > 1 && (Math.hypot(way.L[0][0] - B.x, way.L[0][1] - B.z) < .35 || o.passes(B.x, B.z, way.L[1][0], way.L[1][1]))) way.L.shift(); if (Math.hypot(way.L[0][0] - B.x, way.L[0][1] - B.z) < .2 && way.L.length < 2) way = null; else { gx = way.L[0][0]; gz = way.L[0][1]; } } } else way = null;
    /* somebody between me and where I am going: round them, on the side that is nearer */
    if (!q.still){ var wx = gx - B.x, wz = gz - B.z, wl = Math.hypot(wx, wz), who = [[me.x, me.z]].concat(q.folk || []); if (wl > .3) for (var u = 0; u < who.length; u++){ var fx = who[u][0] - B.x, fz = who[u][1] - B.z, along = (fx * wx + fz * wz) / wl, off = (fx * wz - fz * wx) / wl; if (along < .05 || along > Math.min(wl, 3.2) || Math.abs(off) > Math.min((ROOM + B.wide), q.room || 9) - .04) continue;
      var sd = off > 0 ? -1 : 1, hit = false; for (var z2 = 0; z2 < 2 && !hit; z2++, sd = -sd){ var rx = who[u][0] + wz / wl * sd * ((ROOM + B.wide) + .16), rz = who[u][1] - wx / wl * sd * ((ROOM + B.wide) + .16); if (free(rx, rz) && o.passes(B.x, B.z, rx, rz)){ gx = rx; gz = rz; hit = true; } } break; } }
    var l = Math.hypot(gx - B.x, gz - B.z), want = far < .09 ? 0 : stop || clamp(on && !q.go ? v + (far - .35) * 1.5 : .35 + far * 1.35, .5, on ? Math.min(TOP, v * 1.45 + .9) : 3.2), ux = l > .01 ? (gx - B.x) / l * want : 0, uz = l > .01 ? (gz - B.z) / l * want : 0, kk = 1 - Math.exp(-dt * (want > Math.hypot(B.vx, B.vz) ? 6 : 10));
    if (far < .5 && !on) { var m = far * 3.4; if (want > m){ ux *= m / want; uz *= m / want; } }
    B.vx += (ux - B.vx) * kk; B.vz += (uz - B.vz) * kk;
    var x0 = B.x, z0 = B.z, n = Math.max(1, Math.ceil(Math.hypot(B.vx, B.vz) * dt / .06)); for (var j = 0; j < n; j++){ var yy = o.y(B.x, B.z), px = B.x + B.vx * dt / n, pz = B.z + B.vz * dt / n; if (free(px, pz, yy)){ B.x = px; B.z = pz; } else if (free(px, B.z, yy)){ B.x = px; B.vz *= .5; } else if (free(B.x, pz, yy)){ B.z = pz; B.vx *= .5; } else { B.vx = B.vz = 0; break; } }
    /* and never into its player: whoever walks at me moves me along, straight away or to one side, wherever there is room */
    if (!q.still){ var ex = B.x - me.x, ez = B.z - me.z, el = Math.hypot(ex, ez), room = Math.min((ROOM + B.wide), q.room || 9); if (el < room){ if (el < .02){ ex = Math.cos(me.q); ez = -Math.sin(me.q); el = 1; } var push = Math.min(room - el, 6 * dt), ey = o.y(B.x, B.z), base = Math.atan2(ex, ez); for (var r2 = 0; r2 < 5; r2++){ var ra = base + [0, .7, -.7, 1.4, -1.4][r2], qx = B.x + Math.sin(ra) * push, qz = B.z + Math.cos(ra) * push; if (free(qx, qz, ey)){ B.x = qx; B.z = qz; break; } } } }
    var w = Math.hypot(B.x - x0, B.z - z0) / Math.max(dt, .001); B.going = w > .18; if (B.going) B.q += turn(B.q, Math.atan2(B.x - x0, B.z - z0)) * (1 - Math.exp(-dt * 9));
    else if (!q.go){ /* at rest: half towards whoever I am with, half where they look */ var to = Math.atan2(me.x - B.x, me.z - B.z), way2 = me.q + turn(me.q, to) * .45; if (Math.abs(turn(B.q, way2)) > .5 || B.settling){ B.settling = Math.abs(turn(B.q, way2)) > .06; B.q += turn(B.q, way2) * (1 - Math.exp(-dt * 4)); } }
    /* no nearer for a while: something is in the way that has no way round */
    if (far < best - .12 || far < .5){ best = far; stuck = 0; } else if (!q.still) stuck += dt; if (on && !q.go) best = Math.max(best, far); if (q.go && far < .28) say = "there"; else if (d > LOST || stuck > 3.5 && far > 1){ say = "lost"; stuck = 0; best = 1e9; }
    return say;
  };
  return B;
}
root.TPHelperCore = { brain: brain, LOST: LOST, NEAR: NEAR };
if (typeof module !== "undefined") module.exports = root.TPHelperCore;
})(typeof window !== "undefined" ? window : globalThis);
