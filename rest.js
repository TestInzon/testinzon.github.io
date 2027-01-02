/* rest.js: whatever moves by itself on a page rests in between.
   The owner, 28 Dec 2026: "finding bit of lag here and there on my fold8". Every page asked for a new picture as fast as the screen could show one, 120 times a
   second on that phone, all the time, with nobody touching it: for dots that move about one pixel a second, and for a band of light that crosses the pills once in
   seven seconds and waits out of sight for the rest. That keeps a phone warm, and a warm phone gets slow.
   ─────────────────────────────────────────────────────────────────
   1. The dots (app-common.js, grand.js, origin.html). TPRest.next(f, soon) asks for f with the next picture: at once while something glides (soon), else twelve times a
      second, all of them together. In between two of those a dot moves a seventh of a pixel. A scroll wakes them at once.
   2. The shine on the pills and on the logo (shell-pills.css, logo-shine.css have the band of light): sweep() sends it across once every seven seconds, the two taking
      turns, as before. Between two sweeps nothing runs at all.
   Something new that moves by itself: through here. Check: tests/light.mjs (what a page does while nobody touches it), tests/check-v2690.js (the two sweeps) */
(function(w){
  "use strict";
  var d = w.document, STEP = 1000 / 12, waiting = [];
  function now(){ return w.performance.now(); }
  function ask(h){ h.t = 0; h.r = w.requestAnimationFrame(function(t){ h.r = 0; h.f(t); }); }
  function next(f, soon){
    var h = { f: f, t: 0, r: 0, due: 0 }, n = now(), wait = soon ? 0 : STEP - n % STEP;      // everything that rests moves in the same picture
    if (!soon && wait < 20) wait += STEP;
    h.due = n + wait; if (soon) ask(h); else { h.t = setTimeout(function(){ waiting = waiting.filter(function(x){ return x !== h; }); ask(h); }, wait); waiting.push(h); }
    return h;
  }
  function stop(h){ if (!h) return; if (h.t) clearTimeout(h.t); if (h.r && w.cancelAnimationFrame) w.cancelAnimationFrame(h.r); h.t = h.r = 0; waiting = waiting.filter(function(x){ return x !== h; }); }
  function wake(){ var l = waiting; waiting = []; l.forEach(function(h){ clearTimeout(h.t); h.due = now(); ask(h); }); }
  w.addEventListener("scroll", wake, { passive: true });

  var TURN = 7000, SWEEP = 2660, PILLS = ".tb-bell, .tb-friends, .tb-pill-left, .tb-chip, .tb-session", LOGO = ".logo-shine", runs = [];
  function quiet(){ return d.hidden || d.documentElement.classList.contains("is-veiled") || (w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function sweep(what){
    if (quiet()) return;
    runs = Array.prototype.filter.call(d.querySelectorAll(what), function(e){ return e.animate && e.getClientRects().length; }).map(function(e){
      try { return e.animate([{ backgroundPosition: "120% 0" }, { backgroundPosition: "-20% 0" }], { duration: SWEEP, easing: "ease-in-out", pseudoElement: "::after" }); } catch(x){ return null; } }).filter(Boolean);
  }
  function every(ms, what){ setTimeout(function(){ sweep(what); every(TURN, what); }, ms); }
  every(TURN - SWEEP, PILLS); every(TURN + TURN / 2 - SWEEP, LOGO);

  w.TPRest = { next: next, stop: stop, late: function(h){ return h && now() - h.due > 60; }, STEP: STEP,
    hush: function(){ runs.splice(0).forEach(function(a){ try { a.cancel(); } catch(e){} }); } };      // a window opened over the page (soft.js)
})(window);
