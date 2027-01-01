/* free-net.js · nobody stays stuck, whatever the reason (the owner, 30 Dec 2026: "make it impossible to be stuck anywhere"). Our checks find the places where one could be held and those are mended; this is
   for the one nobody found. Whoever wants to get away and doesn't for a second and a half is brought, softly, to the nearest free ground on the side they push to. One part for everything that moves:
     const net = TPFree({ G(), wide, home(), said(record) })
       G      () => the ground: floor(x, z, y)  wall(x, z, y)  sea(x, z)  back(x, z)  chute     (move-ground.js; whoever has another world, the deep, gives these)
       wide   half as wide as what moves, metres (.3; a car 1)        home   () => [x, z] a place that is always free         ok(x, z, y)   more that has to hold for a place, if anything
       said   told of each time it helped; without it TPFree.note keeps it on the device (the last twelve, for a report about a fault, report.js)
     const to = net.step(dt, { x, y, z, wish: [x, z] | null, press, rises, swims, moves })      once a picture; null, or { x, y, z, why } where to go. The caller goes there in its own soft way
       wish   where they push to, 0 to 1 long, in the world's directions        press   the button is down        swims  in the water: a place in the water will do
       flies  true: only what is quite wrong counts (under the ground, no number, out of the world)               held   something keeps them on purpose just now (a seat, a scene): nothing counts
     net.good(x, y, z)   a place that was free, if the caller knows one               net.place(x, y, z, wish)   the nearest free place to there (after coming back to a spot that is built over by now), or null when it is free itself
   What it never does: help through something. The place has to be one they could have walked to from where they were last free, no higher than a step above them. And leaning on a wall is not being
   stuck: as long as there is a way back or to the side by the map, and nobody tried it in vain, it leaves them alone. Checked by tests/check-v2-free.js and, in the village itself, tests/net.mjs. */
(function(root){
"use strict";
var WAIT = 1.5, INSIDE = .6, AWAY = .45, STEP = .62, CELL = .5, ROOM = 60;
function len(a, b){ return Math.sqrt(a * a + b * b); }
function TPFree(o){
  var at = null, want = 0, dirs = null, idle = 0, low = 0, falls = 0, level = 0, pushed = 0, helped = null, goods = [], T = 0, noted = 0, wide = o.wide || .3, presses = 0, was = false, top = 0;
  function G(){ return o.G(); }
  function ground(x, z){ return G().floor(x, z, -99); }
  /* may one stand there, at that height */
  function free(x, z, y, swims){
    var g = G(), sea = g.sea ? g.sea(x, z) : null; if (sea !== null && sea !== undefined && !(g.floor(x, z, y) > sea)) return !!swims && !(g.wall(x, z, y + STEP) > y + STEP + .02); var f = g.floor(x, z, y + STEP); if (!isFinite(f) || f > y + STEP + .02 || f < y - 4) return false;
    for (var i = 0; i < 9; i++){ var a = i * .7854, r = i === 8 ? 0 : wide; if (g.wall(x + Math.sin(a) * r, z + Math.cos(a) * r, f + STEP) > f + STEP + .02) return false; } return !(o.ok && !o.ok(x, z, f));
  }
  function height(x, z, y, swims){ var g = G(), sea = g.sea ? g.sea(x, z) : null, f = g.floor(x, z, y + STEP); return swims && sea !== null && sea !== undefined && !(f > sea) ? y : f; }
  /* everything that can be walked to from there: half metres, as far as `far`, at most `most` of them */
  function flood(x, z, y, far, most, swims){
    var S = new Map(), L = [[0, 0, y]], k = function(i, j){ return i * 4096 + j; }; S.set(k(0, 0), y);
    for (var n = 0; n < L.length && S.size < most; n++){ var c = L[n]; for (var d = 0; d < 4; d++){ var i = c[0] + (d === 0) - (d === 1), j = c[1] + (d === 2) - (d === 3); if (S.has(k(i, j)) || len(i, j) * CELL > far) continue; var X = x + i * CELL, Z = z + j * CELL, half = [x + (i + c[0]) / 2 * CELL, z + (j + c[1]) / 2 * CELL]; if (!free(X, Z, c[2], swims) || G().wall(half[0], half[1], c[2] + STEP) > c[2] + STEP + .02) continue; var h = height(X, Z, c[2], swims); S.set(k(i, j), h); L.push([i, j, h]); } }
    return { size: S.size, has: function(a, b){ var i = Math.round((a - x) / CELL), j = Math.round((b - z) / CELL); for (var p = -1; p < 2; p++) for (var q = -1; q < 2; q++) if (S.has(k(i + p, j + q))) return true; return false; } };
  }
  /* the nearest free place, first on the side they push to */
  function find(x, y, z, wish, swims){
    var g = G(), l = wish ? len(wish[0], wish[1]) : 0, a0 = l > .1 ? Math.atan2(wish[0], wish[1]) : 0, base = ground(x, z), y0 = isFinite(y) ? Math.max(y, isFinite(base) ? base : y) : base, L = [], last = null, F = null;
    for (var i = goods.length - 1; i >= 0 && !last; i--) if (len(goods[i][0] - x, goods[i][2] - z) < 13 && free(goods[i][0], goods[i][2], goods[i][1], swims)) { F = flood(goods[i][0], goods[i][2], goods[i][1], 20, 5000, swims); if (F.size >= ROOM) last = goods[i]; else F = null; }
    for (var r = .5; r < 9; r += .3 + r * .05) for (var n = Math.max(12, Math.ceil(r * 7)), q = 0; q < n; q++){ var d = q / n * Math.PI * 2, X = x + Math.sin(a0 + d) * r, Z = z + Math.cos(a0 + d) * r, t = d > Math.PI ? 2 * Math.PI - d : d; L.push([r + (l > .1 ? t * 1.1 : 0), X, Z]); }
    L.sort(function(a, b){ return a[0] - b[0]; });
    for (var m = 0, tries = 0; m < L.length && tries < 40; m++){ var c = L[m]; if (!free(c[1], c[2], y0, swims)) continue; var h = height(c[1], c[2], y0, swims); if (last ? F.has(c[1], c[2]) : (tries++, flood(c[1], c[2], h, 14, ROOM + 1, swims).size >= ROOM)) return { x: c[1], y: h, z: c[2] }; }
    return null;
  }
  function back(){ for (var i = goods.length - 1; i >= 0; i--){ var q = goods[i]; if (free(q[0], q[2], q[1], q[3]) && flood(q[0], q[2], q[1], 14, ROOM + 1, q[3]).size >= ROOM) { goods.length = i; return { x: q[0], y: q[1], z: q[2] }; } } return home(); }
  function home(){ var h = o.home ? o.home() : [0, 0], y = ground(h[0], h[1]); if (free(h[0], h[1], y)) return { x: h[0], y: y, z: h[1] }; for (var r = .5; r < 40; r += .5) for (var a = 0; a < 6.28; a += .5 / r){ var X = h[0] + Math.sin(a) * r, Z = h[1] + Math.cos(a) * r, g = ground(X, Z); if (free(X, Z, g)) return { x: X, y: g, z: Z }; } return { x: h[0], y: y, z: h[1] }; }
  function inside(x, z, y){ var g = G(); return g.wall(x, z, y + STEP) > y + STEP + .3; }
  function clear(){ at = null; want = pushed = 0; dirs = null; presses = 0; }
  function help(s, why){
    var to = level === 0 && isFinite(s.x + s.z) ? find(s.x, s.y, s.z, s.wish, s.swims) : null; if (!to) to = level < 2 ? back() : home(); level = Math.min(2, level + 1); helped = { x: to.x, z: to.z, t: T }; clear(); low = falls = 0;
    to.why = why; var rec = { why: why, how: s.how || "", x: s.x, y: s.y, z: s.z, to: [to.x, to.y, to.z] }; if (o.said) o.said(rec); else TPFree.note(rec); return to;
  }
  return {
    good: function(x, y, z, swims){ goods.push([x, y, z, !!swims]); if (goods.length > 14) goods.shift(); }, get goods(){ return goods; }, clear: function(){ clear(); falls = low = 0; } /* somebody else has them: a ride, a seat */,
    place: function(x, y, z, wish){ if (isFinite(x + y + z) && free(x, z, y) && !inside(x, z, y) && flood(x, z, y, 14, ROOM + 1).size >= ROOM) return null; return isFinite(x + z) && find(x, y, z, wish) || back(); },
    step: function(dt, s){
      T += dt; if (!isFinite(s.x + s.y + s.z)) return help(s, "nowhere"); if (s.held){ clear(); return null; }
      var g = G(), l = s.wish ? len(s.wish[0], s.wish[1]) : 0; if (helped && len(s.x - helped.x, s.z - helped.z) > 2){ level = 0; helped = null; } else if (helped && T - helped.t > 20) level = 0;
      var under = ground(s.x, s.z); low = isFinite(under) && s.y < under - 1.2 ? low + dt : 0; if (low > .4) return help(s, "below"); falls = s.falls ? falls + dt : 0; if (falls > 7) return help(s, "falling"); if (s.flies){ clear(); return null; }
      /* have they got away since? */
      if (!at || len(s.x - at.x, s.z - at.z) > AWAY || Math.abs(s.y - at.y) > .9){ if (at && !s.falls && (T - noted > .5)){ noted = T; var q = goods[goods.length - 1]; if ((!q || len(q[0] - s.x, q[2] - s.z) > 1.2) && free(s.x, s.z, s.y, s.swims) && !inside(s.x, s.z, s.y)) this.good(s.x, s.y, s.z, s.swims); } clear(); at = { x: s.x, y: s.y, z: s.z }; dirs = []; }
      if (s.press && !was) presses++; was = !!s.press; var wants = l > .35 || s.press; if (!wants){ idle += dt; if (idle > 1.2) { want = pushed = 0; dirs = []; presses = 0; } return null; } idle = 0; want += dt; if (l > .35) pushed += dt;
      if (l > .35){ var a = Math.atan2(s.wish[0], s.wish[1]), i = Math.round(a / .7854 + 8) % 8; dirs[i] = (dirs[i] || 0) + dt; }
      if (want < INSIDE) return null; var within = inside(s.x, s.z, s.y); if (within) return help(s, "inside"); if (pushed < WAIT && !(presses > 2 && want > WAIT)) return null; /* a button held down in one's pocket is no wish to be off */ if (g.back && g.back(s.x, s.z)) return null; /* out at sea the current brings them home */ if (g.out && l > .35 && g.out(s.x + s.wish[0] / l, s.z + s.wish[1] / l)) return null; /* the land out there is still on its way: it holds them on purpose, for a moment */
      /* by the map: how many ways are open, and is the one they push to among them? */
      var open = 0, ahead = false; for (var d = 0; d < 8; d++){ var ok = true; for (var r = .3; r < .8 && ok; r += .22) ok = free(s.x + Math.sin(d * .7854) * r, s.z + Math.cos(d * .7854) * r, s.y, s.swims); if (ok){ open++; if (l > .35 && Math.abs(((Math.atan2(s.wish[0], s.wish[1]) - d * .7854) % 6.2832 + 9.4248) % 6.2832 - 3.1416) < .4) ahead = true; } }
      if (!open) return help(s, "shut in"); if (ahead) return help(s, "held"); if (presses > 2 && !s.moves && pushed < WAIT) return help(s, "no jump");
      /* tried all round, and nothing gave */
      var D = []; for (var e = 0; e < 8; e++) if (dirs[e] > .25) D.push(e); if (D.length > 2){ var gap = 0; for (var m = 0; m < D.length; m++) gap = Math.max(gap, (D[(m + 1) % D.length] - D[m] + 8) % 8 || 8); if (gap < 4) return help(s, "all round"); } return null;
    }
  };
}
/* what happened stays on this device: the last twelve, with the place, so that a report about a fault can carry it */
TPFree.note = function(r){ try { var L = TPFree.notes(), n = function(v){ return isFinite(v) ? +(+v).toFixed(1) : null; }; L.push({ t: Date.now(), why: r.why, how: r.how, at: [n(r.x), n(r.y), n(r.z)], to: r.to.map(n) }); root.localStorage.setItem("tp_free", JSON.stringify(L.slice(-12))); } catch(e){} };
TPFree.notes = function(){ try { var L = JSON.parse(root.localStorage.getItem("tp_free") || "[]"); return Array.isArray(L) ? L : []; } catch(e){ return []; } };
/* the same words report.js puts under a report */
TPFree.words = function(){ var L = TPFree.notes().filter(function(n){ return Date.now() - n.t < 2592e5; }); return L.length ? "freed " + L.length + "x: " + L.slice(-3).map(function(n){ return n.why + (n.how ? " (" + n.how + ")" : "") + " at " + n.at.join(", "); }).join("; ") : ""; };
root.TPFree = TPFree; if (typeof module === "object" && module.exports) module.exports = TPFree;
})(typeof window !== "undefined" ? window : globalThis);
