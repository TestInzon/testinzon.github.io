/* two-core.js — v2.727.0 · things that need two: the beat they share, and the line that says who is at which handle
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "activities that can only be done with two people"; whoever is alone does them with the helper. All of them play the same way
   (13pages/friends-together/FOR-TWO.md): two hands on one thing, one button, one beat. Whoever presses on the beat has done their half; what counts is a beat both
   have hit. No clock, no losing: a press beside the beat only makes something funny happen.
   Nobody is the host. Each page works out the same from the two lines, on the server's clock:
     "mill:0:qx3f1a.2k"     the thing, my side, the beat I count from and which beats after it I have hit (as bits)
     "mill:0h:qx3f1a.2k"    the same, and my helper holds the other side: it is on every beat I am on
     "mill:off"             I have let go
   It goes over the wire as an act (square-net.js, "two"), at most 24 letters, only when somebody presses.
     C.write(L) C.read(text)      C.start(side, helper, t)      C.press(L, t) → "hit", "slip" or "twice"      C.common(A, B) → [beat, …]      C.run(A, B) → { n, at, last }
   No page and no 3D: tests/check-v2-two.js plays it. */
(function(root){
"use strict";
var BEAT = 1100 /* ms, a calm swing of the arms */, EASY = 320 /* so far beside the beat still counts */, NEED = 5, KEEP = 40 /* beats one line can hold */;
var LINE = /^([a-z]{2,5}):(?:off|([01])(h?):([0-9a-z]{1,8})\.([0-9a-z]{1,9}))$/; /* a thing's name has five letters at the most, or a line gets longer than 24 */
function beat(t){ return Math.round(t / BEAT); }
function start(thing, side, helper, t){ return { thing: thing, side: side, helper: !!helper, base: beat(t), hits: [] }; }
function write(L){ if (!L || L.off) return (L ? L.thing : "") + ":off"; var b = 0; L.hits.forEach(function(n){ var i = n - L.base; if (i >= 0 && i < KEEP) b += Math.pow(2, i); }); return L.thing + ":" + L.side + (L.helper ? "h" : "") + ":" + L.base.toString(36) + "." + b.toString(36); }
function read(s){
  var m = LINE.exec(String(s || "")); if (!m) return null; if (m[2] === undefined) return { thing: m[1], off: true };
  var L = { thing: m[1], side: +m[2], helper: !!m[3], base: parseInt(m[4], 36), hits: [] }, b = parseInt(m[5], 36); for (var i = 0; i < KEEP && b >= 1; i++){ if (b % 2 === 1) L.hits.push(L.base + i); b = Math.floor(b / 2); } return L;
}
function press(L, t){
  var n = beat(t), d = t - n * BEAT; if (Math.abs(d) > EASY) return "slip"; if (L.hits.indexOf(n) >= 0) return "twice";
  if (n < L.base) L.base = n; L.hits.push(n); if (n - L.base >= KEEP){ L.base = n - KEEP + 1; L.hits = L.hits.filter(function(x){ return x >= L.base; }); } return "hit";
}
function common(A, B){ if (!A || A.off) return []; if (A.helper && !B) return A.hits.slice(); if (!B || B.off) return []; return A.hits.filter(function(n){ return B.hits.indexOf(n) >= 0; }); }
/* n: how far it is; at: the moment it is done (the beat after the last one), 0 before that; last: the newest beat both have hit */
function run(A, B, need){ var L = common(A, B).sort(function(a, b){ return a - b; }); need = need || NEED; return { n: Math.min(need, L.length), at: L.length >= need ? (L[need - 1] + 1) * BEAT : 0, last: L.length ? L[L.length - 1] * BEAT : 0 }; }
root.TPTwoCore = { BEAT: BEAT, EASY: EASY, NEED: NEED, KEEP: KEEP, beat: beat, start: start, write: write, read: read, press: press, common: common, run: run };
if (typeof module !== "undefined") module.exports = root.TPTwoCore;
})(typeof window !== "undefined" ? window : globalThis);
