/* move-ground.js · what somebody on foot can stand on and what is in their way, everywhere in the village: the walk map (square3d.js) and above it everything that
   reaches higher, roofs, awnings, walls, benches, crowns of trees (places3d/square-tops.json, made by tools/tops.mjs). move-core.js asks it.
     const G = moveGround({ map, tops, level, reach, more(x, z), sea(x, z) })
       map    V.map      tops  the file, or null: then only the walk map counts      level  the river's water      reach  how far out the land goes
       more   how high something stands there that came later (a parked car, a merchant), or -99
     G.floor(x, z, y)  G.wall(x, z, y)  G.kind(x, z, y)  G.sea(x, z)  G.out(x, z)  G.soft(x, z, y)      see move-core.js
     G.bed(x, z)   how high the bed lies under the water, also below a bridge, or -99       G.level(x, z)   how high the water stands
     G.roof(x, z, y)   what one's head meets in a room, Infinity anywhere else (99 was a ceiling over the Mountain, which is 159 high: a jump up there ended inside it)
     G.above(x, z)     the highest one could stand there, or -99       G.base(x, z, y)   is that the walk map's own ground? */
(function(root){
"use strict";
var NO = -99;
function unpack(f, d){ var T = new Float32Array(f.n * f.n).fill(NO), s = atob(d), i = 0, at = 0, a = 0; function two(){ var v = s.charCodeAt(i) | s.charCodeAt(i + 1) << 8; i += 2; return v; } while (i < s.length){ at += two(); for (var n = two(); n > 0; n--){ var b = s.charCodeAt(i++); a = b === 255 ? two() : a + b - 127; T[at++] = f.lo + a * f.k; } } return T; }
root.moveGround = function(o){
  /* the land and the houses as they are for whoever stands outside: the rooms (room-core.js) are asked first, below */
  var M0 = o.map, M = Object.create(M0); ["free", "height", "kind"].forEach(function(k){ M[k] = function(x, z){ return (M0.outer || M0)[k](x, z); }; });
  var OPEN = M.open || M.free, f = o.tops, T = f ? unpack(f, f.d) : null, U = f && f.e ? unpack(f, f.e) : null, n = f ? f.n : 0, c = f ? f.c : 1, X = f ? f.x : 0, Z = f ? f.z : 0, STEP = .5, more = o.more || function(){ return NO; }, R = o.reach || 104;
  var S = null; if (f && f.s){ S = new Uint8Array(n * n); var b_ = atob(o.light && f.sl || f.s), p_ = 0, v_ = 0; for (var q_ = 0; q_ < b_.length;){ var l_ = 0, h_ = 0, y_; do { y_ = b_.charCodeAt(q_++); l_ += (y_ & 127) * Math.pow(2, h_); h_ += 7; } while (y_ > 127); if (v_) S.fill(1, p_, p_ + l_); p_ += l_; v_ ^= 1; } }
  /* does something stand there at the height of a body? What only hangs above, an eave, an awning, stops nobody; from above it carries */
  function solid(x, z){ var i = Math.floor((x - X) / c), j = Math.floor((z - Z) / c); return i < 0 || j < 0 || i >= n || j >= n || S[j * n + i] === 1; }
  function below(x, z){ if (!U) return NO; var i = Math.floor((x - X) / c), j = Math.floor((z - Z) / c); return i < 0 || j < 0 || i >= n || j >= n ? NO : U[j * n + i]; }      /* a counter under its awning */
  function cell(x, z){ if (!T) return NO; var i = Math.floor((x - X) / c), j = Math.floor((z - Z) / c); return i < 0 || j < 0 || i >= n || j >= n ? NO : T[j * n + i]; }
  /* the same between four steps, so that a roof is a slope and no stairs; an edge stays an edge */
  function even(x, z, t){ var u = (x - X) / c - .5, v = (z - Z) / c - .5, i = Math.floor(u), j = Math.floor(v), S = 0, K = 0; u -= i; v -= j; for (var b = 0; b < 2; b++) for (var a = 0; a < 2; a++){ var h = i + a < 0 || j + b < 0 || i + a >= n || j + b >= n ? NO : T[(j + b) * n + i + a], w = (a ? u : 1 - u) * (b ? v : 1 - v); if (h > -90 && Math.abs(h - t) < .75){ S += h * w; K += w; } } return K > .01 ? S / K : t; }
  /* out in the world, the lake, the Mountain (world-ground.js): there the land itself knows what stands on it */
  function far(x, z){ return !!M.land && !M.home(x, z); }
  function high(x, z, y, m){ var h = M.height(x, z), t = M.top(x, z), c_ = M.crown(x, z); if (t > h && y >= t - m) h = t; return c_ > h && y >= c_ - m ? c_ : h; }
  function wood(x, z, y){ if (M.free(x, z)) return NO; var h = M.top(x, z), L = M.solids(x, z, 0), i, a, b; if (h < y) h = NO; for (i = 0; i < L.length; i++){ a = L[i].x - x; b = L[i].z - z; if (a * a + b * b < L[i].r * L[i].r && L[i].y1 > y && L[i].y0 < y + 1.2) h = Math.max(h, L[i].y1); } return h; }
  /* the open wings of Stamp's hall (hall-door.js): one can stand on them, and nobody climbs them by walking on. Without a top one fell into them and from there through the wall (tests/hall-inside.mjs) */
  function wing(x, z){ if (!M.solids || M.free(x, z)) return NO; var L = M.solids(x, z, 0), h = NO, i, a, b; for (i = 0; i < L.length; i++) if (L[i].what === "door"){ a = L[i].x - x; b = L[i].z - z; if (a * a + b * b < L[i].r * L[i].r) h = Math.max(h, L[i].y1); } return h; }
  function wet(x, z){ return M.kind(x, z) === "water" && !OPEN(x, z); }
  function sea(x, z){ if (far(x, z)) return M.deep(x, z) > 1.15 ? M.level(x, z) : null; if (!wet(x, z)) return null; var t = cell(x, z); return t > o.level - .3 || more(x, z) > o.level ? null : o.level; }
  /* the ground itself, whatever stands on it */
  function low(x, z){ if (wet(x, z)) return o.level - 2.2; var h = M.height(x, z), t; if (T && !OPEN(x, z) && (t = cell(x, z)) > -90 && t < h) h = t; /* nobody stands in the air beside a bridge */ return h; }
  function up(x, z, y, m){ var h = low(x, z), t = T ? cell(x, z) : NO; if (t > -90 && y >= t - m) return Math.max(h, even(x, z, t)); t = below(x, z); return t > h && y >= t - m ? t : h; }
  /* a trunk is as thick as it is drawn, and as high as its crown (map.trees); up there the crown carries */
  var TREES = new Map(); (M.trees || []).forEach(function(t){ if (o.light && t.rare) return; for (var i = Math.floor((t.x - .5) / 2); i <= Math.floor((t.x + .5) / 2); i++) for (var j = Math.floor((t.z - .5) / 2); j <= Math.floor((t.z + .5) / 2); j++){ var k = i * 1000 + j; if (!TREES.has(k)) TREES.set(k, []); TREES.get(k).push(t); } });
  function trunk(x, z){ var L = TREES.get(Math.floor(x / 2) * 1000 + Math.floor(z / 2)); if (L) for (var i = 0; i < L.length; i++){ var a = L[i].x - x, b = L[i].z - z; if (a * a + b * b < L[i].r * L[i].r) return L[i]; } return null; }
  /* the trunk whose crown this is: the nearest within three metres, y: how high its leaves reach over it */
  function tree(x, z){ var b = null, n = 9; for (var i = Math.floor(x / 2) - 2; i <= Math.floor(x / 2) + 2; i++) for (var j = Math.floor(z / 2) - 2; j <= Math.floor(z / 2) + 2; j++){ var L = TREES.get(i * 1000 + j); if (L) for (var k = 0; k < L.length; k++){ var a = L[k].x - x, c = L[k].z - z, d = a * a + c * c; if (d < n){ n = d; b = L[k]; } } } if (!b) return null; var h = far(b.x, b.z) ? M.crown(b.x, b.z) : Math.max(crest(b), cell(b.x, b.z)); return h > M.height(b.x, b.z) + 1.5 ? { x: b.x, z: b.z, y: h } : null; }
  /* how high the crown round a trunk is: up the trunk one comes out on its leaves */
  function crest(t){ if (t.crest_ === undefined){ var h = NO; for (var d = 0; d < 1.1; d += .35) for (var a = 0; a < 6.2; a += .785) h = Math.max(h, cell(t.x + Math.sin(a) * d, t.z + Math.cos(a) * d)); t.crest_ = h; } return t.crest_ > t.y + 2 * t.k ? t.crest_ : NO; /* lower than that it is something else that stands beside it */ }
  /* the village's river says itself how deep it is (world-water.js), once it is drawn */
  function bed(x, z){ if (far(x, z)) return M.deep(x, z) > .05 ? M.level(x, z) - M.deep(x, z) : NO; if (M.kind(x, z) !== "water") return NO; var d = o.depth ? o.depth(x, z) : 0; return o.level - (d > .05 ? d : 2.2); }
  /* what came later and grows (map.later): its ground, what of it stands in the way, its leaves */
  var LATER = M.later || [], NONE = [NO, NO, NO]; function late(x, z){ var h = NONE; for (var i = 0; i < LATER.length; i++){ var l = LATER[i], a = x - l.x, b = z - l.z; if (a * a + b * b >= l.r * l.r) continue; var t = l.at(x, z); h = h === NONE ? t : [Math.max(h[0], t[0]), Math.max(h[1], t[1]), Math.max(h[2], t[2])]; } return h; }
  function on(x, z, y, h){ if (!LATER.length) return h; var l = late(x, z); if (l[0] > h && y >= l[0] - STEP) h = l[0]; if (l[1] > h && y >= l[1] - STEP) h = l[1]; if (l[2] > h && y >= l[2] - STEP) h = l[2]; return h; }
  var G = {
    tree: tree, bed: bed, level: function(x, z){ return far(x, z) ? M.level(x, z) : o.level; },
    floor: function(x, z, y){ var m = more(x, z), h; if (far(x, z)){ h = high(x, z, y, STEP); if (M.land.step && x < 4000) h = Math.max(h, M.land.step(x, z, y)); var w_ = wing(x, z); if (w_ > h && y >= w_ - STEP) h = w_; return m > h && y >= m - STEP ? m : h; } h = up(x, z, y, STEP); if (h < y - STEP || !T) { var t = T && trunk(x, z), c_ = t ? crest(t) : NO; if (t && c_ > -90 && y >= c_ - STEP) h = c_; } h = on(x, z, y, h); return m > h && y >= m - STEP ? m : h; },
    wall: function(x, z, y){ var m = more(x, z), h, t; if (far(x, z)) return Math.max(high(x, z, y, 0), wood(x, z, y), m); if (!T) h = OPEN(x, z) || wet(x, z) ? low(x, z) : low(x, z) + 3; else { h = up(x, z, y, 0) /* y is as high as the feet reach already */; if (h <= y && solid(x, z)){ t = below(x, z); if (t > -90){ if (t > y) h = t; } else { t = cell(x, z); if (t > h) h = even(x, z, t); } } } t = trunk(x, z); if (t){ var c_ = crest(t); h = Math.max(h, c_ > -90 ? c_ : t.y + (t.fir ? 4.4 : 3.4) * t.k); } if (LATER.length){ var l = late(x, z); h = Math.max(h, l[0], l[1]); if (l[2] > h && y >= l[2]) h = l[2]; } return Math.max(h, m); },
    kind: function(x, z, y){ if (far(x, z)) return y > M.height(x, z) + .5 ? M.crown(x, z) > M.top(x, z) + .1 ? "leaves" : "stone" : M.kind(x, z); if (OPEN(x, z) && y < M.height(x, z) + .5) return M.kind(x, z); if (LATER.length && late(x, z)[2] > -90 && y > low(x, z) + 1) return "leaves"; if (cell(x, z) > -90) return M.boughs && M.boughs(x, z) ? "leaves" : y > low(x, z) + .8 ? "roof" : M.kind(x, z); return M.kind(x, z); },
    sea: sea, out: function(x, z){ return !M.land && x * x + z * z > R * R; }, back: function(x, z){ return M.land && !M.home(x, z) ? M.edge(x, z) : null; }, who: function(x, z){ return more(x, z) > -90 || far(x, z) && wing(x, z) > -90 || x > 4000 && !!M.hall && M.hall.who(x - 5000, z); }, soft: function(){ return 0; }, chute: function(x, z, y, room){ return x < 4000 && far(x, z) && M.land.chute ? M.land.chute(x, z, y, room) : null; }, ride: function(s, I, dt){ return root.TPSlide ? root.TPSlide.ride(s, I, dt) : "out"; },
    above: function(x, z){ return far(x, z) ? Math.max(M.top(x, z), M.crown(x, z)) : Math.max(cell(x, z), low(x, z), Math.max.apply(null, late(x, z))); }, base: function(x, z, y){ return M.free(x, z) && Math.abs(y - M.height(x, z)) < .3; }, cell: cell, get known(){ return !!T; }
  };
  /* the rooms one can walk into (room-core.js, village-rooms.js): in there their floor, their walls, what stands in them */
  function inside(n, last){ var was = G[n]; G[n] = function(x, z, y){ var R = M.rooms, a = R && x < 4000 ? R[n](x, z, y, was) : undefined; return a === undefined ? was(x, z, y) : a; }; } inside("floor"); inside("wall"); inside("kind"); inside("base"); G.side = function(s){ var R = M.rooms; if (R) R.side(s); };
  var who = G.who; G.who = function(x, z, s){ return who(x, z) || !!M.rooms && x < 4000 && M.rooms.who(x, z, s); }; G.roof = function(x, z, y){ return M.rooms && x < 4000 ? M.rooms.roof(x, z, y) : Infinity; };
  return G;
};
if (typeof module === "object" && module.exports) module.exports = root.moveGround;
})(typeof window !== "undefined" ? window : globalThis);
