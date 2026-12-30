/* circuit-core.js · the race day circuit in numbers: a verse cut into pieces for its arches, which arch holds what, how far round somebody is, and one's own best lap
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026, on "Should I build the race day circuit next?" (one's own best lap, driving through a verse's words in the right order): thumbs up.
   Why it is as it is: 13pages/friends-together/world/circuit/PLAN.md. Reading arches that already stand in order would only be reading. So every arch asks "what comes next?", and what stands
   beside the right piece is another piece of the same verse: one has to call up its order, at speed.
     TPCircuitCore.legs(text)                    a long verse is driven in parts: [text, …], each short enough for one lap
     TPCircuitCore.pieces(text, most)            → ["To him who", "sits on the throne", …] one to four words each, cut where the sentence breathes
     TPCircuitCore.twice(pieces)                 → { parts, once }: a short verse goes round twice in one lap
     TPCircuitCore.arches(parts, lanes, rand)    → [{ right: 1, words: ["…", "…"] }, …] one for each piece; two lanes the first time, three after a clean lap
     TPCircuitCore.spots(lap, n, keep, hard)     where along the lap they stand (metres), away from the places in `keep` [[at, room]]
     TPCircuitCore.round(line, half)             → { at(x, z), step(x, z, t) }: the line is a point a metre, the first one lies on the start
         step → { s, side, off, u, on, start, lap, lost }     u: metres since the start; start / lap: true in the step that crosses the line; lost: that lap no longer counts (a corner was cut)
     TPCircuitCore.lane(side, lanes, half)       which arch somebody drove through, 0 is the left one
     TPCircuitCore.clean(right, n)               a clean lap: at most one in six wrong
     TPCircuitCore.order(store, today, due, source)    the verses to offer, the most useful first
     TPCircuitCore.time(ms)                      "0:47.3"
   Checked by tests/check-v2-circuit.js. */
(function(root){
"use strict";
//__CIRCUIT_START__
var MOST = 9, FIRST = ["2:29", "3:22", "5:14", "13:9", "14:5", "22:21"], OFF = 15;
function words(s){ return String(s || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean); }
function bare(s){ return String(s).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").trim(); }
function ends(w){ return /[.;:!?]["'”’)]*$/.test(w) ? 2 : /[,–—]["'”’)]*$/.test(w) ? 1 : 0; }
/* the cheapest way to cut n words into runs of 1 to `big`, about `per` each: a run ends gladly where the sentence breathes, and never holds the end of one sentence and the start of the next */
function runs(W, per, big){
  var n = W.length, C = [0], B = [0]; /* and it doesn't end on a word that belongs to the next */ var loose = function(w){ return /^(the|a|an|of|to|and|or|but|in|on|at|by|for|from|with|who|whom|whose|which|that|his|her|its|their|your|my|our|is|was|were|are|will|be|as|when|because|into|he|she|they|you|i|not|no|every|each|한|두|그|이|저|또|각|내|네|온|큰|세|네|일곱)$/i.test(bare(w)); }; for (var i = 1; i <= n; i++){ C[i] = 1e9; for (var l = 1; l <= big && l <= i; l++){ var c = C[i - l] + (l - per) * (l - per) + .35; for (var k = i - l; k < i - 1; k++) c += ends(W[k]) * 2.2; c -= ends(W[i - 1]) * .8; if (i < n && loose(W[i - 1]) && !ends(W[i - 1])) c += 1.7; if (l === 1 && n > 3) c += .4; if (c < C[i]){ C[i] = c; B[i] = l; } } }
  var o = []; for (i = n; i > 0; i -= B[i]) o.unshift(W.slice(i - B[i], i).join(" ")); return o;
}
function pieces(text, most){ var W = words(text); most = most || MOST; if (W.length <= 7) return W.length < 6 ? W : runs(W, 1.4, 2); var want = Math.min(most, Math.max(6, Math.round(W.length / 2.4))), last = null; for (var per = 1.3; per < 9; per += .15){ var o = runs(W, per, Math.max(2, Math.ceil(per) + 1)); if (o.length <= want) return last && last.length <= most && last.length - want < want - o.length ? last : o; last = o; } return runs(W, 9, 12); }
/* a short verse is driven twice in the same lap, or the arches would stand lonely: [first, …, first, …], and how many make it once */
function twice(P){ return P.length < 6 ? { parts: P.concat(P), once: P.length } : { parts: P, once: P.length }; }
var LEG = 38; function legs(text){ var W = words(text); if (W.length <= LEG) return [W.join(" ")]; var n = Math.ceil(W.length / LEG), o = []; W = W.slice(); while (n > 1){ var aim = W.length / n, best = 0, c = 1e9; for (var i = Math.floor(aim * .7); i <= Math.min(W.length - 6, Math.ceil(aim * 1.3)); i++){ var e = Math.abs(i - aim) - ends(W[i - 1]) * 6; if (e < c){ c = e; best = i; } } o.push(W.splice(0, best).join(" ")); n--; } o.push(W.join(" ")); return o; }
/* what stands beside the right piece: first pieces that still come, near ones before far ones, never the same words, and none that begins alike when another will do */
function arches(P, lanes, rand){
  rand = rand || Math.random; return P.map(function(p, i){
    var me = bare(p), seen = {}, L = P.map(function(q, j){ return { q: q, j: j, b: bare(q) }; }).filter(function(e){ if (e.j === i || e.b === me || seen[e.b]) return false; seen[e.b] = 1; return true; });
    L.forEach(function(e){ e.c = (e.j > i ? e.j - i : (i - e.j) * 1.5 + (e.j === i - 1 ? 9 : 4)) + (e.b.split(" ")[0] === me.split(" ")[0] ? 6 : 0) + rand() * 5; }); L.sort(function(a, b){ return a.c - b.c; });
    var W = [p].concat(L.slice(0, lanes - 1).map(function(e){ return e.q; })), r = W.length > 1 ? Math.floor(rand() * W.length) : 0, o = W.slice(1); o.splice(r, 0, p); return { right: r, words: o };
  });
}
function spots(lap, n, keep, hard){ /* hard(s): how bent the road is there; an arch stands where one can choose, not in the middle of a turn */
  var a = Math.min(62, lap / 6) /* time to read the first ones: 5.6 s after the start in a race */, z = lap - 24, gap = n > 1 ? (z - a) / (n - 1) : 0, o = []; for (var i = 0; i < n; i++){ var s = a + gap * i; if (hard){ var best = 1e9, at = s, r = Math.min(16, gap * .2, Math.max(2, (gap - 48) / 2)) /* never so near to the one before that there is no time to read */; for (var d = -r; d <= r; d += 1){ var p = Math.max(a - 6, Math.min(z + 6, s + d)), c = 0; for (var k = -14; k <= 6; k += 4) c += hard(p + k); c = c / 6 * 40 + Math.abs(d) * .02; if (c < best){ best = c; at = p; } } s = at; }
    (keep || []).forEach(function(k){ var d = s - k[0]; if (Math.abs(d) < k[1]) s = k[0] + (d < 0 ? -k[1] : k[1]); }); o.push(s); } return o;
}
function lane(side, lanes, half){ return Math.max(0, Math.min(lanes - 1, Math.floor((side + half) / (2 * half) * lanes))); }
function round(line, half){
  var n = line.length, k = -1, u = 0, run = false, was = null, out = 0, T = 0;
  /* the nearest place on the line; from one step to the next it is looked for near by, so that two pieces of road side by side are never taken for each other */
  function at(x, z, near){ var best = 1e9, j = 0, i, d, from = near === undefined ? 0 : near - 14, to = near === undefined ? n : near + 15; for (i = from; i < to; i++){ var q = line[(i % n + n) % n]; d = (q[0] - x) * (q[0] - x) + (q[1] - z) * (q[1] - z); if (d < best){ best = d; j = (i % n + n) % n; } }
    var a = line[(j - 1 + n) % n], b = line[(j + 1) % n], c = line[j], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; var al = (x - c[0]) * tx + (z - c[1]) * tz, sd = (z - c[1]) * tx - (x - c[0]) * tz; return { s: (j + Math.max(-1, Math.min(1, al)) + n) % n, side: sd, off: Math.sqrt(best), tx: tx, tz: tz }; }
  return { at: at, n: n, get u(){ return run ? u : 0; }, get on(){ return run; }, stop: function(){ run = false; },
    step: function(x, z, t){
      var p = was ? at(x, z, Math.round(was.s)) : at(x, z); if (p.off > OFF){ var q = at(x, z); if (q.off < p.off - 2) p = q; } var d = was ? ((p.s - was.s + n * 1.5) % n) - n / 2 : 0, o = { s: p.s, side: p.side, off: p.off, start: false, lap: false, lost: false, tx: p.tx, tz: p.tz }, dt = Math.max(0, t - T); T = t;
      if (run){ u += d; if (p.off > half + 7) out += dt; if (Math.abs(d) > 24 || p.off > OFF * 2.4 || out > 5000 || u < -12){ run = false; o.lost = true; } }
      /* over the line, forwards, on the road */
      if (was && was.s > n - 30 && p.s < 30 && d > 0 && p.off < half + 2){ if (run && u > n - 14 && u < n + 14) o.lap = true; run = true; o.start = true; u = p.s; out = 0; }
      was = p; o.u = run ? u : 0; o.on = run; return o; } };
}
function clean(right, n){ return n > 0 && n - right <= Math.floor(n / 6); }
/* what is ready today, then what is still young or was missed last, then what comes next in the plan; for whoever has nothing yet, short ones. Never more than twelve */
/* the player's one setting for the world (verse-source.js) holds here too: with a study plan or chosen verses only those come, what is due first */
function order(store, today, due, source){
  if (source && source.m !== "all" && source.keys && source.keys.length){ var own = {}, s = store && store.r || {}, L = []; source.keys.forEach(function(k){ own[k] = 1; }); [due || [], source.keys.filter(function(k){ return s[k] && (s[k].n || (s[k].b || 1) < 4); }), source.keys.filter(function(k){ return !s[k]; }), source.keys].forEach(function(K){ K.forEach(function(k){ if (own[k] && L.indexOf(k) < 0) L.push(k); }); }); return L.slice(0, 12); }
  var r = store && store.r || {}, had = Object.keys(r), o = [], put = function(k){ if (o.indexOf(k) < 0) o.push(k); }; (due || []).forEach(put);
  had.filter(function(k){ return r[k].n || (r[k].b || 1) < 4; }).sort(function(a, b){ return (r[b].n ? 1 : 0) - (r[a].n ? 1 : 0) || (r[a].b || 1) - (r[b].b || 1); }).forEach(put);
  if (o.length < 4) FIRST.filter(function(k){ return !r[k]; }).forEach(put); if (o.length < 3) had.forEach(put); return o.slice(0, 12);
}
function time(ms){ var t = Math.round(ms / 100), m = Math.floor(t / 600), s = Math.floor(t % 600 / 10); return m + ":" + (s < 10 ? "0" : "") + s + "." + t % 10; }
/* the record: { b: my best plain lap (ms), v: my best with a verse, k: { "5:9": 2 } clean laps with each }. Two devices: the better time, the more laps */
function lay(a, b){ a = a || {}; b = b || {}; var o = {}, low = function(p, q){ return p && q ? Math.min(p, q) : p || q || 0; }; ["b", "v", "w"].forEach(function(n){ var x = low(a[n], b[n]); if (x) o[n] = x; }); var K = {}; [a.k || {}, b.k || {}].forEach(function(m){ Object.keys(m).forEach(function(k){ K[k] = Math.max(K[k] || 0, m[k]); }); }); if (Object.keys(K).length) o.k = K; return o; }
var CORE = { MOST: MOST, FIRST: FIRST, words: words, bare: bare, legs: legs, pieces: pieces, twice: twice, arches: arches, spots: spots, lane: lane, round: round, clean: clean, order: order, time: time, lay: lay };
//__CIRCUIT_END__
root.TPCircuitCore = CORE; if (typeof module !== "undefined") module.exports = CORE;
})(typeof window !== "undefined" ? window : globalThis);
