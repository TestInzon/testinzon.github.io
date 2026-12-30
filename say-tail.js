/* say-tail.js · the tail of every speech bubble points at whoever speaks
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "when speaking to people, speech bubbles should properly point to that character".

   One part for everybody who says something: merchants, the doves, the book quokka, the guide, the postie, the coach, a helper and the bush phone (all through float.js), and what
   friends say over their heads (square.js, visit-live.js). Nobody draws a tail of their own.

     const t = TPTail(el, { most, wide, before })     el: the bubble itself, positioned, with nothing that cuts what stands out of it (cut what is inside in a child)
     t.aim(w, h, points, x)                   w, h: the bubble's size. points: [[x, y, gap, slip]] in the bubble's own px, one tail for each. gap: how far before the point it ends;
                                              slip: how far beside the point it grows out of the bubble, which bends it. x.r: the bubble's corners, x.out: how far a wavy edge stands out.
                                              Called with each picture it follows; written only when it has moved by a pixel
     t.away(w, h, side, up, x)                the speaker is out of the picture: the tail bends to that edge of the screen (side -1 left, 1 right; up: it grows out of the upper edge)
     t.none()                                 nobody to point at (one's own bag). A tail never points at the player who listens, and never at empty ground
     TPTail.head(b, at, L, W, out)            for a bubble over somebody's head: b the bubble, at [x, y] the foot of its tag, L their mouths as V.mouth gives them, W the picture's width,
                                              out: they are not in it, then L is the head as V.heads gives it
     TPTail.path(w, h, r, point, most, wide, out)   the shape alone, for the checks → { d, tip: [x, y], root: [x, y], side } or null: the point lies in or right at the bubble

   Short, soft and broad where it grows out of the nearest side, then it bends to the point. When it can't reach, the bubble comes nearer (float.js), the tail never gets longer.
   Colours: --tail, --tail-lip, --tail-rim (visit.css, cosy.css). Checked by tests/check-v2-tail.js. */
(function(root){
"use strict";
var NS = "http://www.w3.org/2000/svg", clamp = function(x, a, b){ return b < a ? (a + b) / 2 : Math.min(b, Math.max(a, x)); }, f = function(x){ return Math.round(x * 10) / 10; };
function path(w, h, r, m, most, wide, out){
  out = out || 0; var ox = Math.max(-m[0], m[0] - w, 0), oy = Math.max(-m[1], m[1] - h, 0), side = !ox && !oy ? "" : oy >= ox ? (m[1] < 0 ? "up" : "down") : m[0] < 0 ? "left" : "right"; if (!side) return null;
  var flat = side === "up" || side === "down", n = side === "up" ? [0, -1] : side === "down" ? [0, 1] : side === "left" ? [-1, 0] : [1, 0], a = flat ? [1, 0] : [0, 1], k = Math.min(wide, (flat ? w : h) / 2 - 4), off = Math.min(r * .72 + k, (flat ? w : h) / 2), slip = m[3] || 0;
  var R = flat ? [clamp(m[0] + slip, off, w - off), side === "up" ? -out : h + out] : [side === "left" ? -out : w + out, clamp(m[1] + slip, off, h - off)], X = m[0] - R[0], Y = m[1] - R[1], far = Math.hypot(X, Y), len = Math.min(most, far - (m[2] || 0)); if (len < 7) return null;
  /* never along the edge: always some way outwards, or the tail would lie on its own bubble */
  var ux = X / far, uy = Y / far, o = ux * n[0] + uy * n[1]; if (o < .45){ var s = (flat ? Math.sign(ux) : Math.sign(uy)) || 1, q = Math.sqrt(1 - .45 * .45); ux = flat ? s * q : n[0] * .45; uy = flat ? n[1] * .45 : s * q; }
  var T = [R[0] + ux * len, R[1] + uy * len], C = [R[0] + n[0] * len * .55, R[1] + n[1] * len * .55], P = function(e, deep){ return [R[0] + a[0] * e - n[0] * deep, R[1] + a[1] * e - n[1] * deep]; }, S = function(p){ return f(p[0]) + " " + f(p[1]); }, mix = function(p, q, t){ return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }, g = 2.6;
  /* the round tip: two points beside it, across the way it comes in */
  var vx = T[0] - C[0], vy = T[1] - C[1], v = Math.hypot(vx, vy) || 1; vx /= v; vy /= v; var z = (-vy * a[0] + vx * a[1]) >= 0 ? 1 : -1, t1 = [T[0] + vy * g * z - vx * 2, T[1] - vx * g * z - vy * 2], t2 = [T[0] - vy * g * z - vx * 2, T[1] + vx * g * z - vy * 2];
  function d(deep){ return "M" + S(P(-k, deep)) + (deep ? "L" + S(P(-k, 0)) : "") + "Q" + S(mix(P(-k * .7, 0), C, .72)) + " " + S(t1) + "Q" + S([T[0] + vx * 1.6, T[1] + vy * 1.6]) + " " + S(t2) + "Q" + S(mix(P(k * .7, 0), C, .72)) + " " + S(P(k, 0)) + (deep ? "L" + S(P(k, deep)) : ""); }
  return { d: d(10 + out), rim: d(0), tip: T, root: R, side: side };
}
root.TPTail = function(el, o){
  o = o || {}; var most = o.most || 30, wide = o.wide || 13, S = document.createElementNS(NS, "svg"), was = ""; S.setAttribute("class", "say-tail"); S.setAttribute("aria-hidden", "true"); S.setAttribute("width", 1); S.setAttribute("height", 1); el.insertBefore(S, o.before || el.firstChild);
  function put(P){ var key = P.map(function(p){ return p.d; }).join("|"); if (key === was) return P; was = key; S.innerHTML = P.map(function(p){ return (p.side === "up" ? "" : '<path class="lip" d="' + p.rim + '"/>') + '<path class="body" d="' + p.d + '"/><path class="rim" d="' + p.rim + '"/>'; }).join(""); return P; }
  function lead(w, h, L, x){ x = x || {}; return put(L.map(function(m){ return path(w, h, x.r || 18, [Math.round(m[0]), Math.round(m[1]), m[2], m[3]], most, wide, x.out); }).filter(Boolean)); }
  return { el: S, aim: lead, away: function(w, h, side, up, x){ return lead(w, h, [[side < 0 ? 18 : w - 18, up ? -(20 + (x && x.out || 0)) : h + 20 + (x && x.out || 0), 0, side < 0 ? 34 : -34]], x); }, none: function(){ put([]); }, get shown(){ return !!was; } };
};
/* over a head: the tag (the bubble's parent) stands with the middle of its foot at a point. Where the bubble lies in it is measured only when its words have changed (b._t = null) */
root.TPTail.head = function(b, at, L, W, out){
  var t = b._tail = b._tail || root.TPTail(b, { most: 26, wide: 10 }), g = b.parentNode, M = b._t = b._t || [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight, g.offsetWidth, g.offsetHeight], l = at[0] - M[4] / 2 + M[0], y = at[1] - M[5] + M[1];
  if (out){ var q = L[0]; t.away(M[2], M[3], q.back ? q.side : q.x < W / 2 ? -1 : 1, false, { r: 20 }); } else t.aim(M[2], M[3], L.filter(Boolean).map(function(m){ var x = m[0] - l; return [x, m[1] - y, m[2], x > M[2] / 2 ? -7 : 7]; }), { r: 20 }); return t;
};
root.TPTail.path = path;
})(typeof window !== "undefined" ? window : globalThis);
