/* world-day.js — v2.723.0 · day and night in the world
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026 (on a call): "let's do a day and night cycle. Which can also change what activities are available."; "every 30 minutes it changes";
   "according to Australian Eastern Standard Time"; "And every 12 a.m. is nighttime."
   Night begins with every full hour and day with every half hour, at the same moment for everybody: it is reckoned from the server's clock and nothing of it
   goes over the wire. Sydney is a whole number of hours away from UTC in summer and in winter, so the minute of the hour is the same there.
     TPDay.now(t)      { light: 0 night to 1 day, dark: true from :00 to :30 (but for the nights in LIT), part: "night" "dawn" "day" "dusk", till: ms until dark changes }     t: ms, now without it
     TPDay.on(f)       f(now) whenever dark changes; answers a function that ends it          TPDay.hold(light)  for pictures and tests; null lets go again
   Dawn and dusk take three minutes each, half before and half after the change. Pure reckoning: tests/check-v2-day.js runs it without a page. */
(function(root){
"use strict";
var M = 60e3, TURN = 1.5, held = null, L = [], was = null, clock = 0;
function time(){ return typeof RRG !== "undefined" && RRG.serverNow ? RRG.serverNow() || Date.now() : Date.now(); }   // RRG is a const: it never stands on window
function ease(x){ x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
/* nights that are left out: the full hour (UTC) each would have begun with. The owner, 2 Jan 2027, asked whether it should be day for the opening on Sunday 3 January, 12 noon in Sydney, when a night would just begin: "Day time".
   So it is light from 11:30 AM until 1 PM there, at the same moment for everybody wherever they are, without a dusk at noon or a dawn at 12:30, and from 1 PM on all goes as ever. It is over by itself */
var LIT = [Date.UTC(2027, 0, 3, 1)];
function night(k){ return k % 2 === 0 && LIT.indexOf(k * 30 * M) < 0; }      // k: which half hour since 1970
function now(t){
  if (held !== null && t === undefined) return { light: held, dark: held < .5, part: held < .5 ? "night" : "day", till: 30 * M };
  var at = t === undefined ? time() : t, k = Math.floor(at / (30 * M)), m = (at - k * 30 * M) / M, dark = night(k), e = k + 1; while (night(e) === dark) e++;
  /* the nearer end of this half hour: does it change there? s: minutes since (or, below nought, until) that change */
  var s = m < 15 ? m : m - 30, turn = Math.abs(s) < TURN && night(m < 15 ? k - 1 : k + 1) !== dark, up = turn && (s < 0 ? dark : !dark), x = ease((s + TURN) / (2 * TURN));
  return { light: turn ? up ? x : 1 - x : dark ? 0 : 1, dark: dark, part: turn ? up ? "dawn" : "dusk" : dark ? "night" : "day", till: Math.max(0, Math.round(e * 30 * M - at)) };
}
function tick(){ var n = now(); if (was !== null && was !== n.dark) L.slice().forEach(function(f){ f(n); }); was = n.dark; }
function on(f){ L.push(f); if (was === null) was = now().dark; if (!clock) clock = setInterval(tick, 1000); return function(){ L = L.filter(function(g){ return g !== f; }); if (!L.length){ clearInterval(clock); clock = 0; } }; }
root.TPDay = { now: now, on: on, hold: function(x){ held = x === null || x === undefined ? null : Math.min(1, Math.max(0, +x)); tick(); } };
if (typeof module !== "undefined") module.exports = root.TPDay;
})(typeof window !== "undefined" ? window : globalThis);
