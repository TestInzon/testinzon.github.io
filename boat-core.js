/* boat-core.js — v2.720.0 · the rental boats of the world: how they go, who sits where, where they lie, and what is told of them. Without a page
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "rental boats that just need to be returned, so to speak, or just like left alone and then it'll spawn back to its place", "people can go in as
   groups of like six or five, going around the sea and then fishing together", "some can be like the six people boat, or some can be like the three people boat, like a sailboat".
   A boat moves by the vehicles' own reckoning (ride-core.js, loaded before this): two more lines in its table, that only float.
     TPBoat.KINDS             sail for three, six for six: seats [left, ahead, which way], where one stands to fish there (which way the water is), how high the floor and the cushions are, how deep it lies
     TPBoat.sea(G)            the ground as a boat sees it: deep water is free, everything else a wall
     TPBoat.start(kind, x, z, q)   TPBoat.step(s, { go, turn, brake }, sea, dt)   TPBoat.at(boat, seat, stand) → where that seat is just now
     A boat's name says what it is: "sail3", "six12".
     THE LINES. Who steers tells where the boat is, on their own line in place of a walk's, heard by those near; who rides along moves with it and tells nothing:
        write.steer(id, s, t, offered)   "bsail3|…" as a ride's; "B…" while the wheel is offered       read(line) → { id, m, t, offered }
     Whose a boat is, who sits where and where it was left is the shared thing world/t/ID (boats.js). Left: write.rest(s, t) "x,z|q|t", read.rest(line)
     TPBoat.berths(place, L)  every berth has four boats one behind the other: while one is out the next lies there, so nobody waits
     TPBoat.home(rest, now, near)  may an empty boat go home: a minute after, and nobody within sight of it; ten minutes at the most
     TPBoat.left(rest, now)   how long it still waits at the most, in milliseconds: the same for everybody (the owner, 30 Dec 2026: "a visible timer on it showing when it's being returned to its spot")
     TPBoat.stay(rest, now)   the line for one minute more: somebody stands on it or swims beside it, so it doesn't leave under them
     TPBoat.moored(rest, berth)  it was left right where it belongs: nothing to wait for
     TPBoat.off(kind, rest, sea)  its last seconds: it turns to open water and sails off; → e => { x, z, q, v, w } for e seconds since it set out, the same on every page
   Checked by tests/check-v2-fish.js. */
(function(root){
"use strict";
var R = root.TPRide || (typeof require !== "undefined" ? (require("./ride-core.js"), globalThis.TPRide) : null);
//__BOAT_START__
var TAU = Math.PI * 2, KINDS = {
  sail: { room: 3, long: 2.6, wide: 1.06, deck: .16, pad: .48, draft: .10, low: .95, seats: [[-.42, -1.72, 0], [.52, -.42, 0], [-.52, -.42, 0]], stand: [[0, -1.08, 1.57], [.55, .30, 1.57], [-.55, .30, -1.57]] },
  six:  { room: 6, long: 3.7, wide: 1.40, deck: .16, pad: .48, draft: .12, seats: [[0, -3.12, 0], [.74, -.95, 0], [-.74, -.95, 0], [.74, .62, 0], [-.74, .62, 0], [0, 1.92, 0]], stand: [[-.78, -2.50, -1.57], [.80, -.16, 1.57], [-.80, -.16, -1.57], [.76, 1.27, 1.57], [-.76, 1.27, -1.57], [0, 2.62, 0, .66]] }
};
var AS = { sail: { top: 5.4, pick: 1.7, most: 6.0, round: 3.6, grip: 2.6, quick: 2.2, spin: .55, brake: 2.6, roll: .30, air: .010, slide: 0, back: 1.3, long: 2.6, wide: 1.06, kind: 9, wet: true },
  six: { top: 5.0, pick: 1.5, most: 5.6, round: 4.4, grip: 2.4, quick: 1.9, spin: .45, brake: 2.4, roll: .30, air: .010, slide: 0, back: 1.3, long: 3.7, wide: 1.40, kind: 9, wet: true } };
for (var k in AS){ R.KINDS[k] = AS[k]; for (var g in R.GROUND) R.GROUND[g][k] = [1, 1, 1]; }
function water(G, x, z){ return G.kind(x, z) === "water" && (G.deep ? G.deep(x, z) : !G.free(x, z)); }
function sea(G, level){ return { y: function(x, z){ return typeof level === "function" ? level(x, z) : level; }, clear: function(){ return false; }, deep: function(x, z){ return water(G, x, z); }, kind: function(){ return "water"; }, edge: G.edge, known: G.known }; }
function start(kind, x, z, q){ return R.start(kind, x, z, q); }
function step(s, I, sea, dt, near){ return R.step(s, I, sea, dt, near); }
function at(b, seat, stand){ var K = KINDS[b.kind], a = (stand ? K.stand : K.seats)[seat], n = Math.sin(b.q), c = Math.cos(b.q); return { x: b.x + a[0] * c + a[1] * n, z: b.z - a[0] * n + a[1] * c, q: b.q + a[2], y: stand ? K.deck : K.pad }; }
/* ── the lines ── */
var ID = /^(sail|six)\d{1,3}$/;
function n(x, m){ return Math.round(x * (m || 100)); }
function steer(id, s, t, offered){ var m = R.told(s, t); return (offered ? "B" : "b") + id + "|" + Math.round(t).toString(36) + "|" + n(m.x) + "," + n(m.z) + "|" + n(m.q) + (m.v || m.u || m.w ? "|" + n(m.v) + "," + n(m.u) + "|" + n(m.w, 1000) : ""); }
function kindOf(id){ var m = ID.exec(id || ""); return m ? m[1] : ""; }
function read(l){
  if (typeof l !== "string" || l.length > 80 || !/^[bB]/.test(l)) return null; var a = l.split("|"), id = a[0].slice(1), m = kindOf(id) ? R.read("rh|" + a.slice(1).join("|")) : null;
  if (!m) return null; m.kind = kindOf(id); if (Math.abs(m.v) > 6.2 || Math.abs(m.u) > 6.2) return null; return { id: id, m: m, t: m.t, offered: l[0] === "B" };
}
function rest(s, t){ return n(s.x) + "," + n(s.z) + "|" + n(s.q - Math.round(s.q / TAU) * TAU) + "|" + Math.round(t).toString(36); }
read.rest = function(l){ var m = /^(-?\d{1,5}),(-?\d{1,5})\|(-?\d{1,3})\|([0-9a-z]{6,9})$/.exec(typeof l === "string" ? l : ""); return m ? { x: m[1] / 100, z: m[2] / 100, q: m[3] / 100, t: parseInt(m[4], 36) } : null; };
/* ── where they lie ── L: [kind, x, z, q] for each berth of a place, first: the number its boats begin with */
var DEPTH = 4;
function berths(L, first){ return L.map(function(e, i){ return { kind: e[0], x: e[1], z: e[2], q: e[3], ids: Array.from({ length: DEPTH }, function(_, j){ return e[0] + ((first || 0) + i * DEPTH + j); }) }; }); }
/* which boat of a berth lies there: the first that isn't out. out(id) → true while it is under way or left somewhere */
function lies(b, out){ for (var i = 0; i < b.ids.length; i++) if (!out(b.ids[i])) return b.ids[i]; return ""; }
var ALONE = 60000, SIGHT = 32, LONG = 10 * 60000;
function home(rest, now, near){ var gone = now - rest.t; return gone > LONG || gone > ALONE && !(near < SIGHT); }
var OFF = 8000, HOLD = 6000 /* so long before it sets out it looks once more whether somebody is there */;
function left(rest, now){ return LONG - (now - rest.t); }
function stay(r, now){ return rest(r, now - LONG + ALONE + OFF); }
function moored(r, b){ return !!b && Math.hypot(r.x - b.x, r.z - b.z) < 2.5; }
function off(kind, r, sea){
  function room(q){ for (var d = 1; d < 22; d += 1) if (!sea.deep(r.x + Math.sin(q) * (d + 2), r.z + Math.cos(q) * (d + 2))) return d; return 22; }
  var best = r.q, most = -1, S = [], s, i; for (i = 0; i < 24; i++){ var q = r.q + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 24, k = room(q) - Math.abs(Math.ceil(i / 2)) * .35; if (k > most){ most = k; best = q; } }
  s = start(kind, r.x, r.z, r.q); for (i = 0; i <= OFF / 100; i++){ S.push({ x: s.x, z: s.z, q: s.q, v: s.v, w: s.w }); var d = best - s.q; d -= Math.round(d / TAU) * TAU; for (var n_ = 0; n_ < 3; n_++) step(s, { go: most < 5 ? 0 : Math.min(.5, .15 + i / 90), turn: most < 5 ? 0 : -Math.max(-1, Math.min(1, d * 1.6)), brake: false }, sea, 1 / 30, null); }
  return function(e){ var u = Math.max(0, Math.min(S.length - 1.001, e * 10)), i = Math.floor(u), a = S[i], b = S[i + 1], k = u - i; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, q: a.q + (b.q - a.q) * k, v: a.v, w: a.w }; };
}
/* words over a thing give way to other words in the picture: the place nearest to a (left, top, w, h) that keeps GAP from each of R ([left, top, right, bottom]) inside m; `was` stays while it holds, so nothing jumps to and fro. No room anywhere: a itself */
var GAP = 10;
function aside(a, R, m, was){
  function ok(x, y){ return x >= m[0] - .5 && y >= m[1] - .5 && x + a.w <= m[2] + .5 && y + a.h <= m[3] + .5 && !R.some(function(r){ return x < r[2] + GAP - .5 && x + a.w > r[0] - GAP + .5 && y < r[3] + GAP - .5 && y + a.h > r[1] - GAP + .5; }); }
  if (ok(a.x, a.y)) return { x: a.x, y: a.y }; var X = [a.x], Y = [a.y], best = null, d = 1e9; R.forEach(function(r){ X.push(r[0] - GAP - a.w, r[2] + GAP); Y.push(r[1] - GAP - a.h, r[3] + GAP); });
  X.forEach(function(x){ Y.forEach(function(y){ var k = Math.hypot(x - a.x, y - a.y) + (was ? .5 * Math.hypot(x - a.x - was.x, y - a.y - was.y) : 0); if (k < d && ok(x, y)){ d = k; best = { x: x, y: y }; } }); }); return best || { x: a.x, y: a.y };
}
/* a free seat: the wheel first if nobody has it, else the one nearest to where I stand */
function seatFor(b, taken, x, z){ if (!taken[0]) return 0; var best = -1, d = 1e9; KINDS[b.kind].seats.forEach(function(_, i){ if (!i || taken[i]) return; var a = at(b, i), r = Math.hypot(a.x - x, a.z - z); if (r < d){ d = r; best = i; } }); return best; }
/* two who took the same seat at once: whoever sat down first keeps it, the other moves on */
function yields(mine, other){ return other.t < mine.t || other.t === mine.t && other.who < mine.who; }
/* how far it is to its side, for whoever stands on a jetty */
function gap(b, x, z){ var K = KINDS[b.kind], n = Math.sin(b.q), c = Math.cos(b.q), dx = x - b.x, dz = z - b.z, u = Math.max(-K.long + K.wide, Math.min(K.long - K.wide, dx * n + dz * c)), l = dx * c - dz * n; return Math.hypot(dx * n + dz * c - u, l) - K.wide; }
var CORE = { KINDS: KINDS, water: water, sea: sea, start: start, step: step, at: at, write: { steer: steer, rest: rest }, kindOf: kindOf, read: read, berths: berths, lies: lies, home: home, seatFor: seatFor, yields: yields, gap: gap, left: left, stay: stay, moored: moored, off: off, aside: aside, SIGHT: SIGHT, ALONE: ALONE, LONG: LONG, OFF: OFF, HOLD: HOLD };
//__BOAT_END__
root.TPBoat = CORE; if (typeof module !== "undefined") module.exports = CORE;
})(typeof window !== "undefined" ? window : globalThis);
