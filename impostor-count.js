/* impostor-count.js — v2.232.0 · the last seconds of Impostor's vote.
   The owner, 25 Dec 2026: "countdown before the voting finish on imposter
   should have an epic animation as well !"
   Ten strikes once and says it is the last chance. Then the room only
   breathes faster. Five and four land; three, two and one come harder each
   time while the dark closes in; at zero two walls slam shut, and they open
   on the count of the votes. Fast mode: three, two, one and the walls.
   Rules it keeps:
     · it looks at the room's own clock (impNowMs), so every device strikes
       at the same moment; whoever joins late or comes back to the tab gets
       the number that is on, without its slam;
     · it takes no tap, and a number stands in the empty part beside the
       names, on the page itself, so scrolling can't carry it over a name;
     · everyone has voted early: it goes at once, and no wall falls;
     · only transform and opacity move, reduced motion gets still numbers,
       and there is one flash, at zero;
     · it knows nothing about roles: the same for everyone.
   Told by impostor-cine.js: tick() eight times a second, over() when the
   vote is done. */
(function(){
  "use strict";
  var FORCE = { 10: .62, 5: .5, 4: .6, 3: .78, 2: .9, 1: 1 };          // how big, of the room there is
  var NEAR = { 10: .22, 9: .26, 8: .3, 7: .34, 6: .4, 5: .5, 4: .6, 3: .74, 2: .87, 1: 1 };   // how far the dark has come
  var TILT = { 10: -4, 5: 4, 4: -4, 3: 5, 2: -5, 1: 3 };
  var SPARKS = [[8, -30, -70], [16, -46, 88], [27, -18, -120], [36, -26, 104], [45, 6, -150], [55, 10, 140], [63, 24, -112], [72, 20, 96], [84, 44, -90], [92, 34, 68]].map(function(s){ return '<i class="vc-spark" style="--x:' + s[0] + '%;--dx:' + s[1] + 'px;--dy:' + s[2] + 'px"></i>'; }).join("");
  var WALL = 120, HOLD = 520, LATE = 260;
  var key = "", ends = 0, o = null, drawn = -1, due = -1, timers = [], near = null, box = null, wall = null, wallAt = 0, struck = [];
  function t(k){ return RRG.t(k); }
  function node(cls, parent){ var e = document.createElement("div"); e.className = cls; e.setAttribute("aria-hidden", "true"); (parent || document.body).appendChild(e); return e; }
  function later(fn, ms){ var id = setTimeout(function(){ timers = timers.filter(function(x){ return x !== id; }); fn(); }, Math.max(0, ms)); timers.push(id); }
  function sound(name, soft){ var S = window.TPSfx; if (S && S.play) try { S.play(name, { soft: soft }); } catch(e){} }
  function clip(name, gain){ var S = window.TPSfx; if (S && S.clip) try { S.clip(name, { gain: gain }); } catch(e){} }

  // The largest empty part of the screen beside the names: under them, over
  // them, or, if they fill it all, the middle of the top bar.
  function room(){
    var W = document.documentElement.clientWidth, H = window.innerHeight, top = Math.max(74, window.TPTimer ? TPTimer.foot() : 0), end = H - 10, a = 0, b = 0, x = W / 2, panel = document.getElementById("impVoteArea");
    if (panel){ var r = panel.getBoundingClientRect(); if (r.width) x = r.left + r.width / 2; }
    ["impVoteH", "impVoteList", "impVoteSeats"].forEach(function(id){ var e = document.getElementById(id), r = e && e.getBoundingClientRect(); if (r && r.height > 4){ a = a ? Math.min(a, r.top) : r.top; b = Math.max(b, r.bottom); } });
    var under = { y: Math.max(top, b + 10), e: end }, over = { y: top, e: Math.min(end, a - 6) }, best = under.e - under.y >= Math.min(150, over.e - over.y) ? under : over;
    if (best.e - best.y < 74) return { x: W / 2, y: 2, h: 66, W: W, from: 0, to: 70, stays: true };
    // not lower than the eye goes: a tall empty part is used from its top
    var h = Math.min(best.e - best.y, 300); return { x: x, y: best.y, h: h, W: W, from: best === over ? 0 : best.y, to: best === over ? best.e : H };
  }
  function edge(n, hit){
    if (!near) near = node("vc-near");
    near.style.opacity = NEAR[n]; near.style.transform = "scale(" + (1.5 - .5 * NEAR[n]).toFixed(3) + ")";
    if (hit && !o.still && near.animate) near.animate([{ opacity: Math.min(1, NEAR[n] + .3) }, { opacity: NEAR[n] }], { duration: n > 5 ? 520 : 760, easing: "ease-out" });
  }
  function number(n, hit){
    var was = box, q = room(); if (q.stays && window.TPTimer && TPTimer.on()){ if (was){ box = null; gone(was); } return; }   // the names fill it all: the clock at the top strikes alone
    var f = FORCE[n], size = Math.min(q.h * .92, q.W * .58, 290) * f, line = n === 10 && q.h > 120;
    if (line) size = Math.min(size, q.h - 62);
    box = node("vc"); box.setAttribute("data-n", n);
    // what flies off a number is cut only where the names begin
    if (q.stays) box.style.position = "fixed";
    box.style.top = (q.from + (q.stays ? 0 : window.pageYOffset)) + "px"; box.style.height = (q.to - q.from) + "px";
    box.innerHTML = '<div class="vc-in"><i class="vc-dark"></i><i class="vc-ring"></i>' + (n < 3 ? '<i class="vc-ring two"></i>' : "") + '<b class="vc-num"></b>' + (line ? '<span class="vc-line"><span></span></span>' : "") + "</div>";
    var in_ = box.firstChild; in_.style.left = q.x + "px"; in_.style.top = (q.y - q.from + q.h / 2 - (line ? 20 : 0)) + "px"; in_.style.fontSize = Math.round(size) + "px"; in_.style.setProperty("--tilt", TILT[n] + "deg"); in_.style.setProperty("--s", Math.round(size) + "px");
    box.querySelector(".vc-num").textContent = n; if (line) box.querySelector(".vc-line span").textContent = t("imp.voteLast");
    if (hit && !o.still) box.classList.add("hit");
    if (was) gone(was);
    if (n === 10) (function(me){ later(function(){ if (box === me){ box = null; gone(me); } }, 1900); })(box);
  }
  function gone(e){
    if (!e.animate || !o || o.still){ e.remove(); return; }
    e.classList.add("out"); setTimeout(function(){ e.remove(); }, 200);
  }
  function beat(n, hit){
    if (document.hidden || !o) return;
    drawn = n; if (hit) struck.push([n, Math.round(ends - impNowMs())]);
    if (n > 0 && n <= (o.fast ? 3 : 10)) edge(n, hit);
    if (FORCE[n] && !(o.fast && n > 3)) number(n, hit);
    if (hit && n > 0){
      o.heart(n > 5 && n < 10);
      if (n === 5 || n === 4) sound("stTockHi"); else if (n === 10) sound("stSlam", true); else if (n <= 3) sound("stSlam", n === 3);
    }
    if (n === 0 && hit) shut();
  }
  // Zero: the walls.
  function shut(){
    if (wall) return;
    if (box){ gone(box); box = null; }
    wall = node("vc-wall" + (o.still ? " still" : "")); wallAt = performance.now();
    wall.innerHTML = '<i class="vc-half up"></i><i class="vc-half down"></i><i class="vc-seam"></i>' + SPARKS + '<b class="vc-time"></b><i class="vc-flash"></i>';
    wall.querySelector(".vc-time").textContent = t("sd.cnTime");
    setTimeout(function(){ clip("boom", .85); }, WALL - 12);   // as the walls meet
    var me = wall; setTimeout(function(){ if (wall === me) open(); }, 4200);   // nobody closed the vote (a host who dropped): the board comes back
  }
  function open(){
    var me = wall; if (!me) return; wall = null;
    if (near){ near.remove(); near = null; }
    if (me.classList.contains("still")){ me.remove(); return; }
    me.classList.add("open"); setTimeout(function(){ me.remove(); }, 380);
  }
  function clear(){
    timers.forEach(clearTimeout); timers = []; due = -1; drawn = -1;
    if (box){ gone(box); box = null; }
    if (near){ var n = near; near = null; n.style.opacity = 0; setTimeout(function(){ n.remove(); }, 260); }
  }
  // s: { key, ends, fast, still, heart }
  function tick(s){
    if (s.key !== key || s.ends !== ends){ if (key) clear(); key = s.key; ends = s.ends; struck = []; }
    o = s; if (document.hidden || wall) return;
    var left = ends - impNowMs(), from = s.fast ? 3 : 10, cur = Math.ceil(left / 1000), next = cur - 1;
    if (left <= 0){ if (drawn > 0 && left > -LATE) beat(0, true); return; }
    // the dark edge stands ready, unseen, two seconds early: a slow phone doesn't draw a whole screen for the first time as a number lands
    if (!near && left < (from + 2) * 1000) near = node("vc-near");
    // came in the middle of a second: the number that is on, without its slam
    if (cur <= from && drawn !== cur && due !== cur){ beat(cur, cur * 1000 - left < LATE && drawn > cur); }
    if (next <= from && due !== next && left - next * 1000 < 180){ due = next; later(function(){ beat(next, true); }, left - next * 1000); }
    if (!s.fast && !s.still && left < 2400 && left > 2184 && due !== -9 && !tick.rise){ tick.rise = key; later(function(){ if (!wall) clip("i3-rise", .4); }, left - 2184); }
    if (left > 3000) tick.rise = "";
  }
  // The vote is done: at zero the walls open on what comes next, before it nothing is left.
  function over(){
    if (!key) return;
    var left = ends - impNowMs(); key = "";
    if (!wall && o && drawn > 0 && drawn <= 1 && left < 400 && !document.hidden){ timers.forEach(clearTimeout); timers = []; shut(); }
    if (wall){ setTimeout(open, Math.max(0, WALL + HOLD * (o.fast ? .6 : 1) - (performance.now() - wallAt))); timers.forEach(clearTimeout); timers = []; drawn = due = -1; return; }
    clear();
  }
  function stop(){ if (!key && !wall && !box && !near) return; key = ""; if (wall){ wall.remove(); wall = null; } clear(); }
  document.addEventListener("visibilitychange", function(){ if (document.hidden){ var k = key; clear(); key = k; if (wall){ wall.remove(); wall = null; } } });
  window.ImpCount = { tick: tick, over: over, stop: stop, shut: function(){ return !!wall; }, struck: function(){ return struck.slice(); } };
  if (window.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(["boom", "i3-rise", "stSlam", "stTockHi"]);
})();
