/* quiet.js — v2.699.0 · buttons that step back while somebody walks about
   The owner, 28 Dec 2026: "maybe the buttons can turn translucent, after some time, so that it doesn't interrupt with the experience."
   Four seconds without a touch and whatever is marked with data-fades turns see-through: its own colours, a light and a dark line round it, still
   there to be pressed, and the first press on it counts (motion.css). A tap, a move of the free mouse or Tab brings all of it back at once.
   Steering is no touch: a thumb on a stick, a finger or the mouse dragging the room, the keys to walk with, the mouse while it is in the room.
   A stick (data-fades="stick") is clear while a thumb is on it. Nothing fades while something is there to read (busy), under a resting mouse, or
   for whoever goes from button to button with the Tab key. One part for every place one walks in: garages, visits, the world.
   One look for a whole race: while TPQuiet.one() is true the buttons stay see-through, whatever the mouse does. They went from cream to brown and back three times in
   one race, and that draws the eye away from the road (2 Jan 2027).
     TPQuiet({ view, busy })   view: the place; busy(): true while a line, a card or a window is open → { start, stop, wake } */
(function(){
  "use strict";
  var AFTER = 4000, tabbed = false;
  document.addEventListener("keydown", function(e){ if (e.key === "Tab") tabbed = true; }, true);
  document.addEventListener("pointerdown", function(){ tabbed = false; }, true);
  window.TPQuiet = function(o){
    var view = o.view, on = false, timer = 0, since = 0, last = null, down = null, off = [];
    function part(e){ return e.target && e.target.closest ? e.target.closest("[data-fades]") : null; }
    function one(){ var f = window.TPQuiet.one; return !!(f && f()); }
    function wake(){ since = performance.now(); view.classList.toggle("is-quiet", one()); }
    function held(){ return o.busy && o.busy() || last && last.over || tabbed && document.activeElement && !!part({ target: document.activeElement }); }
    /* data-fades="new": it came in while the others are quiet: clear for its own first four seconds, without waking them */
    function newer(){ var n = performance.now(); view.querySelectorAll('[data-fades="new"]').forEach(function(e){ var s = e.hidden ? "" : e.textContent; if (s !== e._was){ e._was = s; e._came = n; } e.classList.toggle("fresh", !!s && n - e._came < AFTER && !one()); }); }
    function tick(){ newer(); if (one() || held()) return wake(); if (performance.now() - since >= AFTER) view.classList.add("is-quiet"); }
    function listen(at, n, f){ at.addEventListener(n, f, true); off.push(function(){ at.removeEventListener(n, f, true); }); }
    function start(){ if (on) return; on = true; last = down = null; wake(); timer = setInterval(tick, 250);
      listen(view, "pointerdown", function(e){ var p = part(e); down = null; if (p){ if (p.dataset.fades !== "stick") wake(); } else if (!document.pointerLockElement) down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; if (e.pointerType !== "mouse") last = null; });
      listen(document, "pointerup", function(e){ var d = down; if (!d || e.pointerId !== d.id) return; down = null; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10 && performance.now() - d.t < 700) wake(); });
      listen(document, "pointermove", function(e){ if (e.pointerType !== "mouse" || document.pointerLockElement) return; var was = last, p = part(e); last = { x: e.clientX, y: e.clientY, over: !!p && p.dataset.fades !== "stick" }; if (!e.buttons && was && (was.x !== last.x || was.y !== last.y)) wake(); });
      listen(document, "pointerlockchange", function(){ last = null; wake(); });
      listen(document, "keydown", function(e){ if (e.key === "Tab" || e.key === "Escape") wake(); }); }
    function stop(){ if (!on) return; on = false; clearInterval(timer); off.splice(0).forEach(function(f){ f(); }); view.classList.remove("is-quiet"); }
    return { start: start, stop: stop, wake: wake };
  };
})();
