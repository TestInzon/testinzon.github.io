/* reef-core.js — v2.766.0 · diving for pearls: the numbers, the sea floor, and how somebody swims over it. No picture and no page in here
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "those who can dive would be like um, Finn and Platypus … They would not have unlimited dive because they have lungs" (the others borrow a
   helmet), "when you dive underwater, make the ground underneath feel like there's like troughs that it goes down". Twelve pearls make a gate: "the twelve gates were
   twelve pearls" (Revelation 21:21). They are brought to it, a verse is said, six shells. Out of air one floats up; nothing is ever lost.
   Metres of its own: x to the right, z towards the beach, y 0 the surface.
     TPReef.floor(x, z)   how high the ground lies there        TPReef.solids   what nobody swims through: [x, y, z, r]
     m = TPReef.start(who)  →  TPReef.step(m, { x, z, up }, dt) → what happened: ["pearl", 3], ["set", 3], ["low"], ["out"], ["surface"], ["under"], ["full"]
        x, z    the way one wants to go, in the reef's own metres, at most 1 long        m.has, m.set  which pearls are with me and in the gate already
   Checked by tests/check-v2-reef.js. */
(function(root){
"use strict";
var N = {
  air: { finn: 110, paddy: 80, helmet: 60 }, low: 12,           // seconds under water; from when the last ones are shown
  speed: { finn: 3.5, paddy: 3.1, helmet: 2.7 }, rise: 2.5, float: 3.4, sink: 1.9, over: 1.15,      // metres a second; how high one keeps over the ground
  body: .7, top: -.55, fill: 60,        // how wide a swimmer is; the head is out of the water from here; how fast the lungs fill up there, seconds of air in a second
  opens: 3.6, takes: 1.35, gate: 3.4, pearls: 12, beat: .34       // a shell opens to whoever comes this near; the pearl is theirs; so near the gate they fly into it, one after the other
};
var SHORE = 13;
/* the channels: { at: [x, z], r, deep }, wide enough for three side by side. The world's own list has the same form (WORLD.md, troughs) */
var TROUGHS = [{ at: [-19, -16], r: 6.5, deep: 9.5 }, { at: [-14, -19.5], r: 6.5, deep: 11 }, { at: [-8, -22], r: 6.6, deep: 12.2 }, { at: [-2, -23], r: 6.6, deep: 12.8 }, { at: [4, -22.5], r: 6.6, deep: 12.6 }, { at: [10, -24.5], r: 6.8, deep: 13.2 }, { at: [14.5, -29], r: 7.2, deep: 13.6 }, { at: [16, -35], r: 7.4, deep: 13.8 }, { at: [-20, -31], r: 6, deep: 10.5 }, { at: [-16.5, -26], r: 5, deep: 9.8 }];
/* stones: [which, x, z, how large, which way]; their round parts are the ones of tools/blender/reef/reef.py */
var ROUND = { a: [[0, .3, 0, 1.0], [.9, .2, .3, .75], [-.7, .15, .5, .7], [.1, .9, -.2, .62], [-.3, .2, -.8, .6]], b: [[0, .5, 0, .8], [.1, 1.4, .1, .66], [-.1, 2.2, 0, .50], [.7, .3, .2, .6], [-.6, .2, -.3, .55]],
  arch: [[-3.3, .3, 0, 1.25], [-3.25, 1.7, .1, 1.0], [-2.85, 3.0, 0, .92], [-1.9, 4.05, -.1, .88], [-.6, 4.6, 0, .86], [.75, 4.6, .1, .88], [2.0, 4.0, .05, .92], [2.95, 2.9, 0, .98], [3.35, 1.6, -.1, 1.05], [3.4, .3, 0, 1.35], [-4.3, .1, .6, .9], [4.4, .1, -.5, .9]] };
var ROCKS = [["arch", 1, -22.8, 1.12, Math.PI / 2], ["a", -11, -8.5, 1.25, .4], ["b", -9.2, -9.8, 1.1, 1.9], ["a", 11.5, -9, 1.5, 2.2], ["b", 13.6, -8.2, 1.0, .3], ["a", 21, -20, 1.4, 1.1], ["b", 5.5, -14.2, 1.15, 2.8], ["a", 7.3, -13.4, .95, 4], ["a", -25, -23, 1.5, .8], ["b", -4.5, -33, 1.4, 1.2], ["a", -6.5, -34, 1.2, 2.9], ["a", 3.5, -36, 1.3, 5], ["b", 24, -31, 1.25, 2], ["a", -11.5, -31.5, 1.1, .2], ["b", -23.5, -9.5, 1.05, 2.4], ["a", 22.5, -7, 1.0, 1.5]];
/* the clams: [x, z, which way the mouth looks]. The first four lie on the sand, the next on the reef, the last down in the channels */
var CLAMS = [[-6.5, -1.5, .3], [7, -4, -.5], [-15.5, -5, .9], [16.5, -4.5, -.8], [-7, -13.6, 2.6], [10.5, -15, -2.4], [-20.5, -16.6, 1.2], [-1, -31.5, 2.9], [-9, -22, 1.4], [5.5, -23.2, -1.2], [15.4, -33.5, -.4], [-19.6, -30, .5]];
var GATE = { at: [0, -5.4], q: 0, holds: [[-1.32,.62],[-1.32,1.2],[-1.32,1.78],[-1.189,2.646],[-.823,3.036],[-.294,3.252],[.294,3.252],[.823,3.036],[1.189,2.646],[1.32,1.78],[1.32,1.2],[1.32,.62]] }, START = [0, -.2];
function soft(a, b, x){ var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function wave(x, z){ return Math.sin(x * .31 + 1.3) * Math.cos(z * .27 - .6) + .5 * Math.sin(x * .63 - z * .41 + 2.1); }
function bank(x, z){ var d = SHORE - z + 1.1 * Math.sin(x * .16 + .7); return d < 0 ? -d * .16 : d < 8 ? -1.6 * d / 8 : d < 20 ? -1.6 - 3.4 * soft(6, 21.5, d) / soft(6, 21.5, 20) + 3.4 * soft(6, 21.5, 8) / soft(6, 21.5, 20) * (1 - (d - 8) / 12) : -5 - 1.9 * soft(20, 44, d); }
function floor(x, z){
  var h = bank(x, z), k = 0, w = 0, deep = 0; for (var i = 0; i < TROUGHS.length; i++){ var T = TROUGHS[i], q = 1 - soft(T.r * .34, T.r, Math.hypot(x - T.at[0], z - T.at[1])); if (q <= 0) continue; k = Math.max(k, q); w += q * q; deep += q * q * T.deep; }
  h += .22 * wave(x, z) * soft(9, 20, SHORE - z) * (1 - .6 * k); if (k) h += (-deep / w - h) * k; return h;
}
function depth(x, z){ return -floor(x, z); }
var solids = []; ROCKS.forEach(function(R){ var c = Math.cos(R[4]), s = Math.sin(R[4]), y = under(R); ROUND[R[0]].forEach(function(b){ solids.push([R[1] + (b[0] * c + b[2] * s) * R[3], y + b[1] * R[3], R[2] + (-b[0] * s + b[2] * c) * R[3], b[3] * R[3] * 1.06]); }); });
/* a stone stands on the lowest ground under it, the arch with both feet on the sides of the channel */
function under(R){ if (R[0] !== "arch") return floor(R[1], R[2]) - .15 * R[3]; var c = Math.cos(R[4]), s = Math.sin(R[4]), a = floor(R[1] - 3.35 * c * R[3], R[2] + 3.35 * s * R[3]), b = floor(R[1] + 3.35 * c * R[3], R[2] - 3.35 * s * R[3]); return Math.min(a, b) - .1; }
/* the gate's two posts and its arch */
[-1, 1].forEach(function(s){ for (var y = .3; y < 2.2; y += .6) solids.push([GATE.at[0] + s * 1.32, floor(GATE.at[0], GATE.at[1]) + y, GATE.at[1], .30]); }); GATE.holds.slice(3, 9).forEach(function(h){ solids.push([GATE.at[0] + h[0], floor(GATE.at[0], GATE.at[1]) + h[1], GATE.at[1], .28]); });
var EDGE = { x: 29, near: 2.4, far: -41 };
function kind(who){ return who === "finn" || who === "paddy" ? who : "helmet"; }
function start(who, has, set){ var k = kind(who); return { who: k, x: START[0], z: START[1], y: N.top, vx: 0, vy: 0, vz: 0, air: N.air[k], full: N.air[k], up: false, top: true, tired: false, low: false, has: (has || []).slice(), set: (set || []).slice(), t: 0, next: 0 }; }
function step(m, want, dt){
  var out = [], sp = N.speed[m.who], l = Math.hypot(want.x || 0, want.z || 0), k = l > 1 ? 1 / l : 1, a = 1 - Math.exp(-dt * 2.6); m.t += dt;
  m.vx += ((want.x || 0) * k * sp - m.vx) * a; m.vz += ((want.z || 0) * k * sp - m.vz) * a; var g = floor(m.x, m.z), low = g + N.over, rise = m.tired || want.up;
  /* up as long as one holds the button; else down to a little over the ground, gently as one comes near it */
  var vy = rise ? (m.tired ? N.float : N.rise) : m.y > low ? -Math.min(N.sink, (m.y - low) * 1.8 + .05) : Math.min(3, (low - m.y) * 4); m.vy += (vy - m.vy) * (1 - Math.exp(-dt * (rise ? 3 : 4)));
  m.x += m.vx * dt; m.z += m.vz * dt; m.y += m.vy * dt;
  if (m.x > EDGE.x) m.x = EDGE.x; if (m.x < -EDGE.x) m.x = -EDGE.x; if (m.z > EDGE.near) m.z = EDGE.near; if (m.z < EDGE.far) m.z = EDGE.far;
  for (var n = 0; n < 3; n++) solids.forEach(function(s){ var x = m.x - s[0], y = m.y - s[1], z = m.z - s[2], d = Math.sqrt(x * x + y * y + z * z), r = s[3] + N.body; if (d < r && d > 1e-6){ var q = (r - d) / d; m.x += x * q; m.y += y * q; m.z += z * q; var v = (m.vx * x + m.vy * y + m.vz * z) / d; if (v < 0){ m.vx -= v * x / d; m.vy -= v * y / d; m.vz -= v * z / d; } } });
  g = floor(m.x, m.z) + .55; if (m.y < g){ m.y = g; if (m.vy < 0) m.vy = 0; }
  if (m.y > N.top){ m.y = N.top; if (m.vy > 0) m.vy = 0; }
  var top = m.y > N.top - .12; if (top !== m.top){ m.top = top; out.push([top ? "surface" : "under"]); }
  if (top){ m.air = Math.min(m.full, m.air + N.fill * dt); if (m.tired && m.air >= m.full * .5) m.tired = false; if (m.air > N.low) m.low = false; }
  else { m.air = Math.max(0, m.air - dt); if (m.air <= N.low && !m.low){ m.low = true; out.push(["low"]); } if (m.air <= 0 && !m.tired){ m.tired = true; out.push(["out"]); } }
  CLAMS.forEach(function(c, i){ if (m.has.indexOf(i) >= 0 || m.set.indexOf(i) >= 0) return; if (near(m, c) < N.takes){ m.has.push(i); out.push(["pearl", i]); if (m.has.length + m.set.length === N.pearls) out.push(["full"]); } });
  if (m.has.length && m.t >= m.next && Math.hypot(m.x - GATE.at[0], m.z - GATE.at[1]) < N.gate){ var p = m.has.shift(); m.set.push(p); m.next = m.t + N.beat; out.push(["set", p, m.set.length]); if (m.set.length === N.pearls) out.push(["done"]); }
  return out;
}
/* how far somebody is from a clam's pearl */
function near(m, c){ return Math.hypot(m.x - c[0] - Math.sin(c[2]) * .25, (m.y - .1 - floor(c[0], c[1]) - .55) * .8, m.z - c[1] - Math.cos(c[2]) * .25); }
root.TPReef = { N: N, TROUGHS: TROUGHS, ROCKS: ROCKS, CLAMS: CLAMS, GATE: GATE, START: START, EDGE: EDGE, SHORE: SHORE, solids: solids, floor: floor, depth: depth, under: under, kind: kind, start: start, step: step, near: near };
if (typeof module !== "undefined") module.exports = root.TPReef;
})(typeof window !== "undefined" ? window : globalThis);
