/* field-core.js · the field in Harvest, in numbers: a bed for each of Revelation's 404 verses, and how far each has grown
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "Research a bit more and if you think you can really fill it up with a purpose that makes it interactive and useful for sealing the Word go for it".
   Why it is as it is, and what the studies say: 13pages/friends-together/world/harvest/PLAN.md.
   There is no second memory of verses here: a bed only shows the record of Your verses (review.js), and saying a verse at its bed is its review.
     stage  0 not learned (wheat like all round it)   1 sown   2 the blade   3 the ear   4 the full grain in the ear   5 harvested, a sheaf stands there      (Mark 4:28-29)
     TPFieldCore.stage(record)   the farthest it ever came: nothing here withers, and nothing gets smaller
     TPFieldCore.look(record, due, lit)  → { stage, tired, due, lit }     tired: the last answer was a miss, so it leans until it is right again; lit: a light stands over it
     TPFieldCore.pour(…)         one watering of the field everybody grows (field-net.js)      TPFieldCore.no("5:9") → 91, ref(91) → "5:9"
     TPFieldCore.beds(book)      → [{ k: "5:9", c, v, x, z }] from the land's file (tools/world/harvestland.py: a strip for each chapter on either side of the road, like an open book)
     TPFieldCore.lights(source, due, now)  → { due: { k: 1 }, lit: { k: 1 }, own: n }     which beds can be said today, and which of them shine: the chosen verses before all others
     TPFieldCore.toward(beds, x, z, mine)  the bed somebody in the plain wheat is shown the way to
     TPFieldCore.at(beds, x, z)  the bed one stands at, or null        TPFieldCore.next(source, store, n)  the verses with a bag of seed on their bed
   Checked by tests/check-v2-field.js. */
(function(root){
"use strict";
//__FIELD_START__
var LAST = 5, DAYS = [1, 3, 7, 14, 30], WIDE = 1.05, DEEP = .62;
function log(r){ return String(r && r.h || "").split(",").map(function(s){ return (/^\d+([pmn])/.exec(s) || [])[1]; }).filter(Boolean); }
function stage(r){
  if (!r) return 0; var b = 1, top = 1; log(r).forEach(function(w){ b = w === "p" ? Math.min(LAST, b + 1) : w === "m" ? 1 : b; top = Math.max(top, b); });
  return Math.max(top, Math.min(LAST, r.b || 1));
}
/* shared: how far everybody together has grown it (field-net.js). One sees whichever is farther, so nobody's own field ever looks smaller than it was; own: my part of it, and mine my marker on it */
function look(r, due, lit, shared){ var own = stage(r), all = Math.max(own, shared || 0); return { stage: all, own: own, mine: shared !== undefined && own > 0, tired: !!(r && r.n) && own === all, due: !!(r && due), lit: !!(r && (lit === undefined ? due : lit)) }; }
/* ── the field everybody grows ── the verses are counted through: 1:1 is 1, 22:21 is 404 */
var COUNT = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21], GROW = 72e6 /* ms, 20 hours: a bed grows by one step at most in that time, whoever waters it */;
function no(k){ var m = /^(\d+):(\d+)$/.exec(k || ""); if (!m || !(+m[2] >= 1) || !(+m[2] <= COUNT[m[1] - 1])) return 0; for (var i = 0, n = +m[2]; i < m[1] - 1; i++) n += COUNT[i]; return n; }
function ref(n){ n = +n; if (!(n >= 1 && n <= 404) || n % 1) return ""; for (var i = 0; i < 22; i++){ if (n <= COUNT[i]) return i + 1 + ":" + n; n -= COUNT[i]; } return ""; }
/* one watering as Firebase wants it, everything together or nothing. s: the bed's stage, w: who stands on its sign, both as just read; named: may my name stand there; TS: the server's own time */
function pour(n, s, w, uid, named, now, TS){
  var up = {}, W = "w/" + n + "/", grew = s < LAST && (!w || now - (+w.d || 0) > GROW + 500); up["by/" + uid + "/t"] = TS; up[W + "t"] = TS; up[W + "n"] = (w ? +w.n || 0 : 0) + 1; up[W + (w ? "w" : "p")] = named ? uid : "";
  if (grew){ up[W + "d"] = TS; up["s/" + n] = s + 1; } return { up: up, grew: grew, sown: !w, s: grew ? s + 1 : s };
}
function beds(book){
  var o = []; (book.strips || []).forEach(function(s){ for (var v = 0; v < s[4]; v++) o.push({ k: s[0] + ":" + (v + 1), c: s[0], v: v + 1, x: s[1] + s[3] * book.x * Math.floor(v / 2), z: s[2] + book.z * (v % 2) }); }); return o;
}
/* where one stands counts from the bed's edge, so that a long bed isn't harder to reach at its ends */
function off(b, x, z){ return Math.hypot(Math.max(0, Math.abs(x - b.x) - WIDE), Math.max(0, Math.abs(z - b.z) - DEEP)); }
function at(L, x, z, reach){ var best = null, d = reach === undefined ? 1.1 : reach; L.forEach(function(b){ if (Math.abs(b.x - x) > 4 || Math.abs(b.z - z) > 4) return; var e = off(b, x, z) + Math.hypot(b.x - x, b.z - z) * .02; if (e < d){ d = e; best = b; } }); return best; }
/* with a plan or chosen verses: the next ones there that aren't learned, in their order. Else three short ones near the road for whoever has nothing yet, and for the others the verse after the newest */
var FIRST = ["2:29", "3:22", "5:14", "13:9", "14:5", "22:21"];
function next(source, store, n){
  var r = store && store.r || {}, free = function(k){ return !r[k]; }, had = Object.keys(r); n = n || 3;
  if (source && source.m !== "all" && source.keys) return source.keys.filter(free).slice(0, n);
  if (!had.length) return FIRST.slice(0, n);
  var all = source && source.keys || [], last = had.reduce(function(m, k){ return m && (r[m].d - DAYS[(r[m].b || 1) - 1]) > (r[k].d - DAYS[(r[k].b || 1) - 1]) ? m : k; }, ""), i = all.indexOf(last);
  return all.slice(i + 1).concat(all.slice(0, i + 1)).filter(free).slice(0, n);
}
/* What shines today. The owner, 2 Jan 2027, to "light up your chosen verses first": "yes". due: every verse whose day has come, the oldest first; now: today's ten at most (Your verses' own number).
   With verses chosen at the book quokka, or a study plan, those of them that are ready shine alone, as many as the day still asks for; once they are said the others light up. Without a light a
   bed of today's ten can still be said: nothing is taken away */
function lights(source, due, now){ var o = { due: {}, lit: {}, own: 0 }, mine = {}; now.forEach(function(k){ o.due[k] = 1; }); if (source && source.m !== "all" && source.keys) source.keys.forEach(function(k){ mine[k] = 1; });
  var L = due.filter(function(k){ return mine[k]; }).slice(0, now.length); o.own = L.length; (L.length ? L : now).forEach(function(k){ o.lit[k] = o.due[k] = 1; }); return o; }
/* from the plain wheat to the beds (the owner, 2 Jan 2027: "Are all harvests interactable?", and to a button that shows the nearest bed: "Yes, add the hint"). Which bed it leads to: one with a light,
   then one that is ready, then one of mine that I can go on with today (mine(k) says so), then the nearest nobody has sown, last any. Of each kind the nearest. → { b, why: "ready", "mine", "free" or "any" } */
function toward(L, x, z, mine){
  var best = null, r = 9, d = 0; L.forEach(function(b){ var l = b.look, q = l.lit ? 0 : l.due ? 1 : l.own && mine && mine(b.k) ? 2 : !l.stage ? 3 : 4, e = Math.hypot(b.x - x, b.z - z); if (q < r || q === r && e < d){ r = q; d = e; best = b; } });
  return best && { b: best, why: r < 2 ? "ready" : r < 3 ? "mine" : r < 4 ? "free" : "any" };
}
/* how many stand at each stage, of a chapter or of all: { n: verses, 1: …, 5: … } */
function sum(L, store, c){ var o = { n: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; L.forEach(function(b){ if (c && b.c !== c) return; o.n++; var s = stage(store.r[b.k]); if (s) o[s]++; }); return o; }
/* where one stands while saying it: on the grass beside the bed, never in it. A chapter's strip is two beds deep, so the grass lies before its odd verses and behind its even ones */
function beside(b, x){ return [Math.max(b.x - WIDE * .55, Math.min(b.x + WIDE * .55, x)), b.z + (b.v % 2 ? -1 : 1) * (DEEP + .52)]; }
var CORE = { beside: beside,  LAST: LAST, DAYS: DAYS, FIRST: FIRST, stage: stage, look: look, beds: beds, off: off, at: at, toward: toward, next: next, lights: lights, sum: sum, no: no, ref: ref, pour: pour, GROW: GROW };
//__FIELD_END__
root.TPFieldCore = CORE; if (typeof module !== "undefined") module.exports = CORE;
})(typeof window !== "undefined" ? window : globalThis);
