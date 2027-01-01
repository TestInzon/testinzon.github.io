/* rest-core.js · where one rests in 13 Overworld: a campfire, billy tea, a pit stop with a drinks cooler at the race track, a warm spring. What stands there, who sits where, and in which places. No page, no picture: rest3d.js draws it,
   energy.js has the buttons and what a rest gives, tests/check-v2-energy.js counts
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Campfires around the map?", "Or similar to campfire". 2 Jan 2027: "I don't think there are usually campfires on racing maps":
   what one rests at belongs to its place (SUITS, tests/check-v2-energy.js).
     TPRest.KINDS       { campfire: { name, sit, pieces, seats, fire, solid, … } }      angles in degrees from the front (q), clockwise seen from above; r in metres from the middle
     TPRest.HOME        the ones in the village, at the lake and on the Mountain: [{ id, land, kind, x, z, q }]
     TPRest.of(w)       those of a land of tools/world: its head's stand.rest = [[x, z, q, kind], …]. A new place writes one line there and has one: no code
     TPRest.SUITS       which kinds stand in which land; a land that isn't named may have any
     TPRest.logs(s)     the three logs or planks round the middle, [{ id, at, q, h, half, front, open: true }]: benches for two without a back, room() in together-moves.js says where on one there is room
     TPRest.seats(s)    [{ id, at: [x, z], q, h, front, ground }] every other seat, for one: the stones of the spring; the ground between the logs (ground), once those are taken. h: how high one sits, in centimetres
     TPRest.solids(s)   [{ x, z, r, high }] what one walks round          TPRest.put(s, r, a)  → [x, z] */
(function(root){
"use strict";
var RAD = Math.PI / 180, STAY = 5000 /* so long one sits until one is energised, ms */, LOGS = [60, 180, 300], RING = 2.3 /* from the fire to the middle of a log */, HALF = 1.25 /* half as long as a log is: a bench's own length (world-ground.js), for two of any of the ten beside each other */,
    LIP = .115 /* one sits a little before the middle, so that knees and feet hang down in front, as on a bench */, GAPS = [120, 240, 0].map(function(a){ return [RING + .4, a, 0]; });
function round(name, r){ return LOGS.map(function(a){ return [name, r, a, a + 180]; }); }
/* the pit stop's planks stand in a U, open to the track: [how far, where, which way one looks] */
var PITS = [[1.95, 180, 0], [2.639, 80.2, 270], [2.639, 279.8, 90]];
/* the benches of a kind, in the same words */
function benches(K){ return K.planks || (K.bench ? LOGS.map(function(a){ return [K.bench, a, a + 180]; }) : []); }
var KINDS = {
  campfire: { name: ["Campfire", "모닥불"], sit: ["Rest by the fire", "모닥불 쬐기"], pieces: [["hearth", 0, 0, 0]].concat(round("seatlog", RING), [["wood", 3.5, 60, 240]]), seats: GAPS, high: 44, fire: { y: .16, s: 1 }, soil: 3.2, solid: [[0, 0, .84, 1.1], [3.5, 60, .42, .5]], bench: RING, sound: ["w-fire", .62, 12] },
  billy: { name: ["Billy tea", "빌리 티"], sit: ["Have some billy tea", "빌리 티 마시기"], pieces: [["hearth", 0, 0, 0], ["billy", 0, 0, 30]].concat(round("seatlog", RING)), seats: GAPS, high: 44, fire: { y: .14, s: .66 }, steam: [.90, .10], soil: 3.3, solid: [[0, 0, .86, 1.9], [1.36, 120, .24, .4]], bench: RING, sound: ["w-fire", .5, 12] },
  pitstop: { name: ["Pit stop", "피트 쉼터"], sit: ["Take a pit stop", "피트에서 쉬어 가기"], pieces: [["awning", 0, 0, 0], ["cooler", 0, 0, 0]].concat(PITS.map(function(e){ return ["tyreseat"].concat(e); })), walls: "awning" /* its posts and its canvas are felt as they are drawn */, seats: [[2.53, 29.6, 0], [2.53, 330.4, 0], [2.75, 0, 0]], high: 47, planks: PITS, steam: [.84, .22] /* cold mist off the ice */, light: { y: 2.3, s: .8 }, lamps: [[.19, 180, 2.42, .95]], solid: [[.28, 90, .36, .82], [.28, 270, .36, .82], [.74, 90, .18, .5], [.74, 270, .18, .5]], puff: 1.05 },
  spring: { name: ["Warm spring", "따뜻한 샘"], sit: ["Dip your feet", "발 담그기"], pieces: [["spring", 0, 0, 0]], seats: [30, 330, 90, 270, 150, 210].map(function(a){ return [1.77, a, 42]; }) /* the stones' middle is at 1.84 */, steam: [.36, 1.35], lamps: [[2, 120, .75], [2, 300, .75]], ledge: 3.9, solid: [0, 60, 120, 180, 240, 300].map(function(a){ return [1.96, a, .38, .55]; }), outside: true, sound: ["w-brook", .34, 9] }
};
var HOME = [
  { id: "square", land: "village", kind: "campfire", x: 15.8, z: -24.6, q: -1.9 },
  { id: "lake", land: "lake", kind: "campfire", x: -188, z: -67, q: 1.2 },
  { id: "mountain", land: "mountain", kind: "spring", x: -145.33, z: -201.71, q: -.662, at: 111.31 }
];
/* what belongs where: no fire on a race track, no spring out of the tarmac */
var SUITS = { circuit: ["pitstop"], harvest: ["billy", "campfire"], mountain: ["spring"], beach: ["campfire"], lake: ["campfire"], village: ["campfire"] };
function of(w){ return ((w && w.stand || {}).rest || []).map(function(e, i){ return { id: w.name + (i || ""), land: w.name, kind: e[3], x: e[0], z: e[1], q: e[2] }; }).filter(function(s){ return KINDS[s.kind]; }); }
function put(s, r, a){ var t = s.q + a * RAD; return [s.x + Math.sin(t) * r, s.z + Math.cos(t) * r]; }
function seats(s){ var K = KINDS[s.kind]; return K.seats.map(function(e, i){ var t = s.q + e[1] * RAD, q = t + Math.PI, n = Math.sin(q), c = Math.cos(q), x = s.x + Math.sin(t) * e[0], z = s.z + Math.cos(t) * e[0], f = K.outside ? -1.15 : .95; return { id: "rest:" + s.id + ":" + i, at: [x, z], q: Math.atan2(n, c), h: e[2], front: [x + n * f, z + c * f], ground: !e[2] }; }); }
function logs(s){ var K = KINDS[s.kind]; return benches(K).map(function(e, i){ var t = s.q + e[2] * RAD, n = Math.sin(t), c = Math.cos(t), p = put(s, e[0], e[1]); return { id: "rest:" + s.id + ":log" + i, rest: true, open: true, half: HALF, at: [p[0] + n * LIP, p[1] + c * LIP], q: Math.atan2(n, c), h: K.high, front: [p[0] + n * 1.2, p[1] + c * 1.2] }; }); }
function solids(s){ var K = KINDS[s.kind], L = K.solid.map(function(e){ var p = put(s, e[0], e[1]); return { x: p[0], z: p[1], r: e[2], high: e[3] }; }); var B = benches(K); if (B.length) B.forEach(function(e){ var p = put(s, e[0], e[1]), t = s.q + e[2] * RAD; [-1, -.5, 0, .5, 1].forEach(function(k){ L.push({ x: p[0] + Math.cos(t) * k, z: p[1] - Math.sin(t) * k, r: .34, high: .45, stand: true }); }); }); else L.forEach(function(e){ e.stand = true; }); return L; }
var TPRest = { STAY: STAY, KINDS: KINDS, HOME: HOME, SUITS: SUITS, of: of, put: put, logs: logs, seats: seats, solids: solids };
root.TPRest = Object.assign(root.TPRest || {} /* rest.js has this name too, for when the next picture is due: put in its place, every window in 13 Overworld stopped with an error (tests/check-v2-one-name.js) */, TPRest); if (typeof module !== "undefined") module.exports = TPRest;
})(typeof window !== "undefined" ? window : globalThis);
