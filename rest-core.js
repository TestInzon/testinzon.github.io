/* rest-core.js · where one rests in 13 Overworld: a campfire, billy tea, the pits' brazier, a warm spring. What stands there, who sits where, and in which places. No page, no picture: rest3d.js draws it,
   energy.js has the buttons and what a rest gives, tests/check-v2-energy.js counts
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Campfires around the map?", "Or similar to campfire".
     TPRest.KINDS       { campfire: { name, sit, pieces, seats, fire, solid, … } }      angles in degrees from the front (q), clockwise seen from above; r in metres from the middle
     TPRest.HOME        the ones in the village, at the lake and on the Mountain: [{ id, land, kind, x, z, q }]
     TPRest.of(w)       those of a land of tools/world: its head's stand.rest = [[x, z, q, kind], …]. A new place writes one line there and has one: no code
     TPRest.seats(s)    [{ id, at: [x, z], q, h, front, ground }] for sitOn() of square.js: h is how high one sits, in centimetres; ground: beside the logs, once those are taken
     TPRest.solids(s)   [{ x, z, r, high }] what one walks round          TPRest.put(s, r, a)  → [x, z] */
(function(root){
"use strict";
var RAD = Math.PI / 180, STAY = 5000 /* so long one sits until one is energised, ms */, LOGS = [60, 180, 300], GAPS = [120, 240, 0];
function pairs(r, h){ var L = []; [-1, 1].forEach(function(s){ LOGS.forEach(function(a){ L.push([r, a, h, s * .44]); }); }); GAPS.forEach(function(a){ L.push([r - .10, a, 0, 0]); }); return L; }
function round(name, r){ return LOGS.map(function(a){ return [name, r, a, a + 180]; }); }
var KINDS = {
  campfire: { name: ["Campfire", "모닥불"], sit: ["Rest by the fire", "모닥불 쬐기"], pieces: [["hearth", 0, 0, 0]].concat(round("seatlog", 2.02), [["wood", 3.05, 116, 200]]), seats: pairs(2.02, 44), fire: { y: .16, s: 1 }, soil: 3.2, solid: [[0, 0, .84, 1.1], [3.05, 116, .42, .5]], bench: 2.02, sound: ["w-fire", .62, 12] },
  billy: { name: ["Billy tea", "빌리 티"], sit: ["Have some billy tea", "빌리 티 마시기"], pieces: [["hearth", 0, 0, 0], ["billy", 0, 0, 30]].concat(round("seatlog", 2.06)), seats: pairs(2.06, 44), fire: { y: .14, s: .66 }, steam: [.90, .10], soil: 3.3, solid: [[0, 0, .86, 1.9], [1.36, 120, .24, .4]], bench: 2.06, sound: ["w-fire", .5, 12] },
  brazier: { name: ["Pit fire", "피트 화로"], sit: ["Warm up", "불 쬐기"], pieces: [["brazier", 0, 0, 0]].concat(round("tyreseat", 1.96)), seats: pairs(1.96, 47), fire: { y: .74, s: .74 }, solid: [[0, 0, .52, 1.1]], bench: 1.96, sound: ["w-fire", .55, 12] },
  spring: { name: ["Warm spring", "따뜻한 샘"], sit: ["Dip your feet", "발 담그기"], pieces: [["spring", 0, 0, 0]], seats: [30, 330, 90, 270, 150, 210].map(function(a){ return [1.84, a, 42, 0]; }), steam: [.36, 1.35], lamps: [[2, 120, .75], [2, 300, .75]], ledge: 3.9, solid: [0, 60, 120, 180, 240, 300].map(function(a){ return [1.96, a, .38, .55]; }), outside: true, sound: ["w-brook", .34, 9] }
};
var HOME = [
  { id: "square", land: "village", kind: "campfire", x: 15.8, z: -24.6, q: -1.9 },
  { id: "lake", land: "lake", kind: "campfire", x: -188, z: -67, q: 1.2 },
  { id: "mountain", land: "mountain", kind: "spring", x: -145.33, z: -201.71, q: -.662, at: 111.31 }
];
function of(w){ return ((w && w.stand || {}).rest || []).map(function(e, i){ return { id: w.name + (i || ""), land: w.name, kind: e[3], x: e[0], z: e[1], q: e[2] }; }).filter(function(s){ return KINDS[s.kind]; }); }
function put(s, r, a){ var t = s.q + a * RAD; return [s.x + Math.sin(t) * r, s.z + Math.cos(t) * r]; }
function seats(s){ var K = KINDS[s.kind]; return K.seats.map(function(e, i){ var t = s.q + e[1] * RAD, q = t + Math.PI, n = Math.sin(q), c = Math.cos(q), x = s.x + Math.sin(t) * e[0] + c * e[3], z = s.z + Math.cos(t) * e[0] - n * e[3], f = K.outside ? -1.15 : .95; return { id: "rest:" + s.id + ":" + i, at: [x, z], q: Math.atan2(n, c), h: e[2], front: [x + n * f, z + c * f], ground: !e[2] }; }); }
function solids(s){ var K = KINDS[s.kind], L = K.solid.map(function(e){ var p = put(s, e[0], e[1]); return { x: p[0], z: p[1], r: e[2], high: e[3] }; }); if (K.bench) LOGS.forEach(function(a){ var p = put(s, K.bench, a), t = s.q + a * RAD + Math.PI; [-.56, 0, .56].forEach(function(k){ L.push({ x: p[0] + Math.cos(t) * k, z: p[1] - Math.sin(t) * k, r: .34, high: .45, stand: true }); }); }); else L.forEach(function(e){ e.stand = true; }); return L; }
var TPRest = { STAY: STAY, KINDS: KINDS, HOME: HOME, of: of, put: put, seats: seats, solids: solids };
root.TPRest = Object.assign(root.TPRest || {} /* rest.js has this name too, for when the next picture is due: put in its place, every window in 13 Overworld stopped with an error (tests/check-v2-one-name.js) */, TPRest); if (typeof module !== "undefined") module.exports = TPRest;
})(typeof window !== "undefined" ? window : globalThis);
