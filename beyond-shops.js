/* beyond-shops.js · who stands in the land beyond the village, and the doors of Stamp's hall
   ─────────────────────────────────────────────────────────────────
   Where they stand: spots() below, in the land's own numbers (V.beyond.lake, V.beyond.mountain, V.beyond.lands, world-beyond.js). A place without a spot has nobody.
     const B = TPBeyondShops({ V, near, host, ver, calm, riding, me, act, on, opened })      on(): somebody new stands there      opened([places]): what one can reach by now (my-book.js)
        B.talk(id)  the tap on a merchant's body: true when it was one of these      B.all  { place: what TPMerchant.stand gives back }      B.end()
   It also lets the seat on the throne open under whoever wears it and stands still (the owner: "if they have an idle animation, it can open up to become like a proper throne").
   A merchant's body is fetched when somebody comes within FAR metres, and goes again beyond GONE: nobody pays for a shop on the other side of the Mountain. */
(function(root){
"use strict";
var FAR = 70, GONE = 95, LAKE = [-188.2, -95.5, 1.86], FRONT = 1.9;
function plan(spots, all, x, z){      // who comes, who goes
  var come = [], go = []; Object.keys(spots || {}).forEach(function(p){ var d = Math.hypot(spots[p][0] - x, spots[p][1] - z); if (!all[p] && d < FAR) come.push(p); else if (all[p] && d > GONE) go.push(p); }); return { come: come, go: go };
}
/* every later land (world-beyond.js, join) says in its own file where its stall is (stand.stall: x, z, turned): whoever sells stands before it, looking the way it looks. A new place needs no line here */
function beside(stand){ var a = stand && stand.stall; return a ? [a[0] + Math.sin(a[2]) * FRONT, a[1] + Math.cos(a[2]) * FRONT, a[2]] : null; }
root.TPBeyondShopsCore = { plan: plan, beside: beside, LAKE: LAKE, FAR: FAR, GONE: GONE }; if (typeof document === "undefined") return;
root.TPBeyondShops = function(o){
  var V = o.V, all = {}, t = 1, land = null, lands = 0, dead = false, door = null, signs = null;
  function files(L){ return Promise.all(L.map(function(f){ return new Promise(function(ok, no){ var css = /css$/.test(f), e = document.createElement(css ? "link" : "script"); if (document.querySelector((css ? "link[href^='" : "script[src^='") + f + "']")) return ok(); if (css){ e.rel = "stylesheet"; e.href = f + o.ver; } else e.src = f + o.ver; e.onload = ok; e.onerror = no; document.head.appendChild(e); }); })); }
  /* where they stand: beside the way along the lake, and on the Mountain's flat top, right of the hall's steps; there in the hall's own measure (mountain-top.js) */
  function spots(B){
    var m = B.mountain, c = m && Math.cos(m.q), n = m && Math.sin(m.q), up = function(x, z, a){ return [m.x + x * c + z * n, m.z - x * n + z * c, m.q + (a || 0)]; }, S = {};
    if (B.lake) S.lake = LAKE; if (m) S.mountain = up(4.6, 3.4, -.35);
    for (var k in B.lands || {}){ var L = B.lands[k], at = beside(L && L.w && L.w.stand); if (at) S[k] = at; } return { merchants: S };
  }
  function hall(){ if (door || !V.beyond.door || !V.beyond.mountain) return; door = 1; files(["hall-door.js"]).then(function(){ door = dead ? null : TPHallDoor(o); }, function(){ door = null; }); }      // the great door of Stamp's hall
  function step(dt){
    if (dead || (t += dt) < .5) return; t = 0; var g = V.G.me; if (!g || !V.beyond || !V.beyond.ready) return;
    var n = Object.keys(V.beyond.lands || {}).length; if (!land) hall(); if (!land || n !== lands){ lands = n; land = spots(V.beyond); if (o.opened) o.opened(Object.keys(land.merchants || {})); }      // the later lands come one by one
    var P = plan(land.merchants, all, g.x, g.z); P.go.forEach(function(p){ all[p].end(); delete all[p]; });
    P.come.forEach(function(p){ all[p] = TPMerchant.stand({ V: V, v: o.ver, near: o.near, host: o.host, place: p, at: land.merchants[p], calm: o.calm, riding: o.riding, win: o.win, job: o.job, signs: function(){ return signs; } }); }); if (P.come.length && o.on) o.on();
  }
  /* whoever wears the seat on the throne sits down on it after standing a while, for everybody who sees them (throne3d.js, fetched only then) */
  var seat = null;
  /* a chair is wider than whoever carries it: it opens only on level, free ground, and not into somebody or their chair */
  function room(p, T){
    var F = V.floor, s = Math.sin(p.q), c = Math.cos(p.q), a, b, x, z, k = T.big * .6; if (!F || !F.clear) return false;
    for (a = -1; a <= 1; a++) for (b = -.85; b <= .5; b += .45){ x = p.x + c * a * k + s * b * T.big; z = p.z - s * a * k + c * b * T.big; if (!F.clear(x, z) || Math.abs(F.y(x, z) - p.y) > .06) return false; }
    var ok = true; V.G.people.forEach(function(o){ if (!o || o === p) return; var U = o.w && seat(o.w), d = Math.hypot(o.x - p.x, o.z - p.z); if (d < (U && U.up ? 1.8 : 1.3)) ok = false; }); return ok;
  }
  function thrones(dt){
    if (dead) return; V.G.people.forEach(function(p){ var w = p && p.w; if (!w || !w.acc || !w.acc.some(function(q){ return /-throneseat$/.test(q.userData.key || ""); })) return;
      if (!seat){ if (seat === null){ seat = 0; import("./throne3d.js" + o.ver).then(function(m){ seat = m.throneOf; }, function(){}); } return; } var T = seat(w); if (T) T.update(dt, !p.going && !p.act && !p.riding && !p.wet && (T.up || T.still < T.wait - .3 || room(p, T))); });
  }
  V.also.push(step, thrones);
  /* whoever gives a page is seen from afar: a column of light, a halo, and what they say (page-sign.js) */
  files(["call-out.js", "page-sign.js"]).then(function(){ if (!dead) signs = root.TPPageSign({ V: V, host: o.host, ver: o.ver, calm: o.calm, busy: o.busy, play: function(k, x){ try { if (root.TPSfx) TPSfx.play(k, x); } catch(e){} }, spots: function(){ return land && land.merchants; }, at: function(p){ return all[p]; } }); }, function(){});
  return { all: all, /* where they stand, whoever is there just now or not: { place: [x, z, turned] } (jobs.js) */ spots: function(){ return land && land.merchants || {}; }, talk: function(id){ for (var p in all) if (all[p].id === id){ if (o.near.has(id)) all[p].talk(); else all[p].walk(); return true; } return false; },
    end: function(){ dead = true; [step, thrones].forEach(function(f){ var i = V.also.indexOf(f); if (i >= 0) V.also.splice(i, 1); }); for (var p in all) all[p].end(); all = {}; if (door && door.end) door.end(); if (signs) signs.end(); }, get signs(){ return signs; }, get door(){ return door; }, told: function(id, what, x){ return !!(door && door.told && door.told(id, what, x)); } };
};
})(typeof window !== "undefined" ? window : globalThis);
