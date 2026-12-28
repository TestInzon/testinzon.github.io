/* world-day.js — v2.723.0 · day and night in the world
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026 (on a call): "let's do a day and night cycle. Which can also change what activities are available."; "every 30 minutes it changes";
   "according to Australian Eastern Standard Time"; "And every 12 a.m. is nighttime."
   Night begins with every full hour and day with every half hour, at the same moment for everybody: it is reckoned from the server's clock and nothing of it
   goes over the wire. Sydney is a whole number of hours away from UTC in summer and in winter, so the minute of the hour is the same there.
     TPDay.now(t)      { light: 0 night to 1 day, dark: true from :00 to :30, part: "night" "dawn" "day" "dusk", till: ms until dark changes }     t: ms, now without it
     TPDay.on(f)       f(now) whenever dark changes; answers a function that ends it          TPDay.hold(light)  for pictures and tests; null lets go again
   Dawn and dusk take three minutes each, half before and half after the change. Pure reckoning: tests/check-v2-day.js runs it without a page. */
(function(root){
"use strict";
var H = 3600e3, M = 60e3, TURN = 1.5, held = null, L = [], was = null, clock = 0;
function time(){ return typeof RRG !== "undefined" && RRG.serverNow ? RRG.serverNow() || Date.now() : Date.now(); }   // RRG is a const: it never stands on window
function ease(x){ x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
function now(t){
  if (held !== null && t === undefined) return { light: held, dark: held < .5, part: held < .5 ? "night" : "day", till: 30 * M };
  var at = t === undefined ? time() : t, m = ((at % H) + H) % H / M, dark = m < 30, to = dark ? 30 : 60, a = Math.min(Math.abs(m - 30), 60), d0 = Math.min(m, 60 - m);
  var light = a < TURN ? ease((m - 30 + TURN) / (2 * TURN)) : d0 < TURN ? 1 - ease(((m > 30 ? m - 60 : m) + TURN) / (2 * TURN)) : dark ? 0 : 1;
  return { light: light, dark: dark, part: a < TURN ? "dawn" : d0 < TURN ? "dusk" : dark ? "night" : "day", till: Math.max(0, Math.round((to - m) * M)) };
}
function tick(){ var n = now(); if (was !== null && was !== n.dark) L.slice().forEach(function(f){ f(n); }); was = n.dark; }
function on(f){ L.push(f); if (was === null) was = now().dark; if (!clock) clock = setInterval(tick, 1000); return function(){ L = L.filter(function(g){ return g !== f; }); if (!L.length){ clearInterval(clock); clock = 0; } }; }
root.TPDay = { now: now, on: on, hold: function(x){ held = x === null || x === undefined ? null : Math.min(1, Math.max(0, +x)); tick(); } };
if (typeof module !== "undefined") module.exports = root.TPDay;
})(typeof window !== "undefined" ? window : globalThis);
