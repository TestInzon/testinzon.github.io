/* fount-core.js · the drinking well on the Mountain's top: where it stands, what one walks on and round, who stands where to drink, and what a drink gives. No page, no picture: fount3d.js draws it,
   world-finds.js has the button, together-moves.js the drinking, move-core.js the speed, tests/check-v2-fount.js counts
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "Make this water basin look complete (elevated and covered). And water drinking animations, and allows user to move faster and energises".
     TPFount.AT             where it stands, in the hall's own metres (mountain-top.js): x to the right, z away from the door. Right of the way to the door, as the tree of life is left of it: in the middle its roof hid the door
     TPFount.at(M, m)       the same in the ground's metres, and how the two go together: { x, z, out(u, v), in(x, z) }      M: the Mountain (B.mountain), m: W.hall.m (world-ground.js says why they are not the same)
     TPFount.felt(M, m)     its steps, pillars, bowl and roof for land.build (world-ground.js). The bowl counts as high as the roof over it: nobody ever stands on the water
     TPFount.spots(M, m)    the six places to drink, one in each opening: [{ x, z, q }]
     TPFount.ledger()       how long whose speed lasts: { drink(id, t), left(id, t), swift(id, t), out(id) }. Drinking again begins anew and never adds up */
(function(root){
"use strict";
var AT = [8.2, 9.8], FLOOR = .32, STEPS = [[3.50, .16], [3.14, FLOOR]], POST = 2.75, N = 6, BOWL = 1.10, RIM = FLOOR + .75, WATER = FLOOR + .69, POOL = .968 /* how wide the water is */, CUP = FLOOR + 1.255, EAVE = 3.18, ROOF = 3.46 /* the edge of the blue roof */, DOME = [3.02, 1.52] /* how wide and how high it is */, TOP = 5.94,
    STAND = 1.72 /* so far from the middle one drinks */, FAST = 1.3 /* so much faster one moves afterwards */, LONG = 120000 /* and so long, ms */, SIP = 1500 /* from then on it counts, ms after one has bent down */, C = .15 /* metres a cell */;
function at(M, m){ var c = Math.cos(M.q), n = Math.sin(M.q), D; if (!m) m = [c, -n, n, c]; D = m[0] * m[3] - m[1] * m[2];
  function out(u, v){ var a = AT[0] + u, b = AT[1] + v; return [M.x + (m[3] * a - m[1] * b) / D, M.z + (m[0] * b - m[2] * a) / D]; }
  var o = out(0, 0); return { x: o[0], z: o[1], out: out, in: function(x, z){ var a = x - M.x, b = z - M.z; return [a * m[0] + b * m[1] - AT[0], a * m[2] + b * m[3] - AT[1]]; } }; }
/* how high the roof is over a place so far from the middle, 0 beside it */
function roof(r){ return r >= EAVE ? 0 : r >= DOME[0] ? ROOF : ROOF + DOME[1] * Math.sqrt(1 - r * r / (DOME[0] * DOME[0])); }
function felt(M, m){ var W = 3.75, n = Math.ceil(W * 2 / C), x0 = -n * C / 2, L = new Uint8Array(n * n), H = new Uint8Array(n * n * 2), c = at(M, m), turn = m || [Math.cos(M.q), -Math.sin(M.q), Math.sin(M.q), Math.cos(M.q)];
  for (var j = 0; j < n; j++) for (var i = 0; i < n; i++){ var x = x0 + (i + .5) * C, z = x0 + (j + .5) * C, r = Math.hypot(x, z), k = j * n + i, up = roof(r), a = Math.round(Math.atan2(x, z) / (Math.PI * 2 / N) - .5) + .5, p = a * Math.PI * 2 / N, d = Math.hypot(x - Math.sin(p) * POST, z - Math.cos(p) * POST);
    L[k] = r < STEPS[1][0] ? Math.round(STEPS[1][1] * 100) : r < STEPS[0][0] ? Math.round(STEPS[0][1] * 100) : 0; if (up) H[n * n + k] = Math.round(up * 10); if (r < BOWL + .34 || d < .42) H[k] = Math.round((up || ROOF) * 10); }
  return { x: c.x, z: c.z, q: M.q, y: M.top, m: turn, c: C, nx: n, nz: n, x0: x0, z0: x0, H: H, L: L }; }
function spots(M, m){ var c = at(M, m), S = [], i, a, p; for (i = 0; i < N; i++){ a = i * Math.PI * 2 / N; p = c.out(Math.sin(a) * STAND, Math.cos(a) * STAND); S.push({ x: p[0], z: p[1], q: Math.atan2(Math.sin(M.q + a + Math.PI), Math.cos(M.q + a + Math.PI)) }); } return S; }
function ledger(){ var T = {}; return { drink: function(id, t){ T[id] = t + LONG; }, left: function(id, t){ return Math.max(0, Math.min(LONG, (T[id] || 0) - t)); }, swift: function(id, t){ return (T[id] || 0) > t; }, out: function(id){ delete T[id]; } }; }
root.TPFount = { AT: AT, FLOOR: FLOOR, STEPS: STEPS, POST: POST, N: N, BOWL: BOWL, RIM: RIM, WATER: WATER, POOL: POOL, CUP: CUP, EAVE: EAVE, TOP: TOP, STAND: STAND, FAST: FAST, LONG: LONG, SIP: SIP, at: at, roof: roof, felt: felt, spots: spots, ledger: ledger };
if (typeof module !== "undefined") module.exports = root.TPFount;
})(typeof window !== "undefined" ? window : globalThis);
