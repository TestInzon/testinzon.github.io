/* folk-core.js · the villagers' day, reckoned: who is where at this moment, which part of a story comes next, which tip fits
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Random villagers as well to talk to who give tips and/or share their difficult but rewarding and hopeful journey memorising Revelation",
   "The 15 biomes should also have civilians walking around".
   Every villager comes out in the morning, strolls from spot to spot, stays a while at each and is home by dusk. The order of the spots and how long each stay lasts
   are drawn from the number of the day and the villager's name, so everybody in the world sees the same villager at the same place, and nothing of it goes over the wire.
   Pure reckoning, no page and no clock: tests/check-v2-folk.js runs it. What one sees: folk.js, folk3d.js. Who lives where and what they say: folk-<place>.js.
     TPFolkCore.day(t)                  { n: the number of the day, s: seconds since it grew light, long: how many it lasts }     s < 0 and s > long: night (world-day.js: light from the half hour to the hour)
     TPFolkCore.plan(who, n, way)       the day of one of them     way(from, to): [[x, z], …] or null
     TPFolkCore.at(plan, s)             { x, z, q, v, spot, out }      q: where they face, v: metres a second, spot: the one they stay at or null, out: false while at home
     TPFolkCore.next(story, heard)      which part comes now, 0 …, or -1 once it is told
     TPFolkCore.tip(tips, knows, last)  the tip to give, or null: never one that is done already, never the one from last time, the ones not yet given first
     TPFolkCore.read(text) / write(o)   what is remembered of all of them, as one short text: { plum: { n: 3 }, dottie: { n: 4, last: "stamp", told: ["stamp", …] } } */
(function(root){
"use strict";
var HOUR = 3600e3, LONG = 1800, OUT = 75, HOME = 100, SLOW = .92;      // seconds: by when the last one has come out, and how long before dark they are home; metres a second at pace 1
function seed(text){ var h = 2166136261; for (var i = 0; i < text.length; i++){ h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function dice(a){ return function(){ a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* how many seconds day n is light: half an hour, or longer where the night after it is left out (world-day.js, LIT) */
function light(n){ return root.TPDay ? Math.round((root.TPDay.now(n * HOUR + HOUR * .75).till + HOUR / 4) / 1000) : LONG; }
function day(t){
  var n = Math.floor((t - HOUR / 2) / HOUR), s = (t - HOUR / 2 - n * HOUR) / 1000, l = light(n), b = light(n - 1);
  if (b > LONG && s + HOUR / 1000 <= b + 600) return { n: n - 1, s: s + HOUR / 1000, long: b };      // still the long day before
  var next = s > l + 600; /* late at night it is the coming day's own number, with the seconds until it begins */ return { n: next ? n + 1 : n, s: next ? s - HOUR / 1000 : s, long: next ? light(n + 1) : l };
}
function long(P){ var l = 0, L = [0]; for (var i = 1; i < P.length; i++) L.push(l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; }
function facing(a, b){ return Math.atan2(b[0] - a[0], b[1] - a[1]); }
/* who: { id, pace, home: [x, z], into: [x, z], spots: [{ at: [x, z], see: [x, z], sit: true }] } */
function plan(who, n, way){
  var R = dice(seed(who.id + ":" + n)), v = SLOW * (who.pace || 1), S = who.spots, left = [], T = 6 + R() * (OUT - 6), G = [], here = who.home, last = -1, known = {}, l = light(n), end = l - HOME + R() * (HOME - 40);
  function route(a, b){ var k = a + ">" + b, w = known[k]; if (w === undefined){ w = way(a, b); known[k] = w = w && w.length > 1 ? w : null; } return w; }
  function walk(to, t){ var P = route(here, to); if (!P) return 0; var L = long(P), d = L[L.length - 1]; if (d < .05) return 0; G.push({ t0: t, t1: t + d / v, P: P, L: L, v: v }); return d / v; }
  function far(a){ var P = route(a, who.home); if (!P) return 9999; var L = long(P); return L[L.length - 1] / v; }
  if (who.into){ G.push({ t0: T, t1: T + 1.6 / v, P: [mid(who.into, who.home, 1.6), who.home], L: [0, 1.6], v: v }); T += 1.6 / v; }
  var start = who.into ? T - 1.6 / v : T, tries = 0;
  while (tries < 40 * l / LONG){
    if (!left.length){ left = S.map(function(x, i){ return i; }); for (var i = left.length - 1; i > 0; i--){ var j = Math.floor(R() * (i + 1)), q = left[i]; left[i] = left[j]; left[j] = q; } if (left[0] === last && left.length > 1) left.push(left.shift()); }
    var k = left.shift(), s = S[k], stay = (s.sit ? 48 : 20) + R() * (s.sit ? 44 : 34), P = route(here, s.at); tries++; if (k === last || !P) continue; var L = long(P), go = L[L.length - 1] / v; if (T + go + 12 + far(s.at) > end) break;
    T += walk(s.at, T); here = s.at; stay = Math.min(stay, end - T - far(here)); G.push({ t0: T, t1: T + stay, spot: s, k: k, q: s.see ? facing(s.at, s.see) : null }); T += stay; last = k;
  }
  T += walk(who.home, T); if (who.into){ G.push({ t0: T, t1: T + 1.6 / v, P: [who.home, mid(who.into, who.home, 1.6)], L: [0, 1.6], v: v }); T += 1.6 / v; }
  return { id: who.id, n: n, from: start, to: T, G: G };
}
/* so far into the house from its door, whichever way the house lies */
function mid(into, home, d){ var l = Math.hypot(into[0] - home[0], into[1] - home[1]) || 1; return [home[0] + (into[0] - home[0]) / l * d, home[1] + (into[1] - home[1]) / l * d]; }
function at(p, s){
  var G = p.G; if (!G.length || s < p.from || s >= p.to){ var e = G.length ? (s < p.from ? G[0].P || [G[0].spot.at] : last_(G)) : [[0, 0]]; return { x: e[s < p.from ? 0 : e.length - 1][0], z: e[s < p.from ? 0 : e.length - 1][1], q: 0, v: 0, spot: null, out: false }; }
  var a = 0, b = G.length - 1; while (a < b){ var m = a + b + 1 >> 1; if (G[m].t0 <= s) a = m; else b = m - 1; } var g = G[a];
  if (g.spot) return { x: g.spot.at[0], z: g.spot.at[1], q: g.q === null ? came(G, a) : g.q, v: 0, spot: g.spot, out: true, left: g.t1 - s };
  var d = Math.min(1, (s - g.t0) / (g.t1 - g.t0)) * g.L[g.L.length - 1], i = 1; while (i < g.L.length - 1 && g.L[i] < d) i++; var u = (d - g.L[i - 1]) / Math.max(1e-6, g.L[i] - g.L[i - 1]), A = g.P[i - 1], B = g.P[i];
  return { x: A[0] + (B[0] - A[0]) * u, z: A[1] + (B[1] - A[1]) * u, q: facing(A, B), v: g.v, spot: null, out: true };
}
function last_(G){ var g = G[G.length - 1]; return g.P || [g.spot.at]; }
function came(G, i){ for (var k = i - 1; k >= 0; k--) if (G[k].P){ var P = G[k].P; return facing(P[P.length - 2], P[P.length - 1]); } return 0; }
function next(story, heard){ return heard < story.length ? Math.max(0, heard) : -1; }
function tip(tips, knows, last, told){
  told = told || []; var L = tips.filter(function(t){ return !(t.done && knows(t.done)) && !(t.need && !knows(t.need)); }), M = L.filter(function(t){ return t.id !== last; }); if (!M.length) return null;
  M.sort(function(a, b){ return told.lastIndexOf(a.id) - told.lastIndexOf(b.id) || tips.indexOf(a) - tips.indexOf(b); }); return M[0];
}
/* "plum=3;dottie=4,commas,stamp": how many parts or tips, then the tips given, the newest last */
function read(text){ var o = {}; String(text || "").split(";").forEach(function(e){ var m = /^([a-z]+)=(\d+)((?:,[a-z]+)*)$/.exec(e); if (m) o[m[1]] = { n: +m[2], told: m[3] ? m[3].slice(1).split(",") : [] }; }); return o; }
function write(o){ return Object.keys(o).sort().map(function(k){ return k + "=" + o[k].n + (o[k].told && o[k].told.length ? "," + o[k].told.join(",") : ""); }).join(";"); }
/* two devices: whoever knows more is right */
function join(a, b){ var o = {}; [a, b].forEach(function(x){ for (var k in x) if (!o[k] || x[k].n > o[k].n) o[k] = x[k]; }); return o; }
var api = { day: day, plan: plan, at: at, next: next, tip: tip, read: read, write: write, join: join, LONG: LONG };
if (typeof module !== "undefined" && module.exports) module.exports = api; root.TPFolkCore = api;
})(typeof window !== "undefined" ? window : globalThis);
