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
     TPTail.over(y, m)                         where the foot of that bubble belongs: y the top of the head, m the mouth
     TPTail.path(w, h, r, point, most, wide, out)   the shape alone, for the checks → { d, tip: [x, y], root: [x, y], side } or null: the point lies in or right at the bubble

   Short, broad where it grows out of the nearest side, nearly straight sides, one sharp point. It was long, hollow and ended in a round knob, which looked like a drip, not like a pointer (the owner, 2 Jan 2027: "Emote
   textbox's pointer to the character looks weird and not pointy"). When it can't reach, the bubble comes nearer (float.js), the tail never gets longer.
   Colours: --tail, --tail-lip, --tail-rim (visit.css, cosy.css). Checked by tests/check-v2-tail.js. */
(function(root){
"use strict";
var NS = "http://www.w3.org/2000/svg", clamp = function(x, a, b){ return b < a ? (a + b) / 2 : Math.min(b, Math.max(a, x)); }, f = function(x){ return Math.round(x * 10) / 10; }, OUT = .8 /* how far outwards at least: 37 degrees to the side at most */, FOOT = 5, TIP = 1.2, RIM = 2;
function path(w, h, r, m, most, wide, out){
  out = out || 0; var ox = Math.max(-m[0], m[0] - w, 0), oy = Math.max(-m[1], m[1] - h, 0), side = !ox && !oy ? "" : oy >= ox ? (m[1] < 0 ? "up" : "down") : m[0] < 0 ? "left" : "right"; if (!side) return null;
  var flat = side === "up" || side === "down", n = side === "up" ? [0, -1] : side === "down" ? [0, 1] : side === "left" ? [-1, 0] : [1, 0], a = flat ? [1, 0] : [0, 1], long = flat ? w : h; r = Math.min(r, w / 2, h / 2); var k = Math.min(wide, long / 2 - 4), off = Math.min(r * .9 + k, long / 2), slip = m[3] || 0;
  var R = flat ? [clamp(m[0] + slip, off, w - off), side === "up" ? -out : h + out] : [side === "left" ? -out : w + out, clamp(m[1] + slip, off, h - off)], X = m[0] - R[0], Y = m[1] - R[1], far = Math.hypot(X, Y), len = Math.min(most, far - (m[2] || 0)); if (len < 7) return null;
  /* never along the edge: always well outwards, or the tail would lie on its own bubble */
  var ux = X / far, uy = Y / far, o = ux * n[0] + uy * n[1]; if (o < OUT){ var s = (flat ? Math.sign(ux) : Math.sign(uy)) || 1, q = Math.sqrt(1 - OUT * OUT); ux = flat ? s * q : n[0] * OUT; uy = flat ? n[1] * OUT : s * q; }
  var T = [R[0] + ux * len, R[1] + uy * len], foot = out ? 7 : FOOT, at = flat ? R[0] : R[1], S = function(p){ return f(p[0]) + " " + f(p[1]); };
  /* the edge falls back where the corner begins: a small round bubble is nothing but corners */
  function sink(e){ var x = Math.min(at + e, long - at - e); return out ? Math.max(0, Math.abs(e) - k) * .62 /* a wavy edge falls back a little everywhere: the foot runs out into its next hollow */ : x >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - x) * (r - x))); }
  function P(e, deep){ return [R[0] + a[0] * e - n[0] * deep, R[1] + a[1] * e - n[1] * deep]; }
  /* two nearly straight sides from a broad foot to one sharp point, and a small round where each leaves the edge: it grows out of the bubble. thin: how much smaller, for the light rim round it */
  function shape(thin, flat_){
    var A = [P(-k, sink(-k)), P(k, sink(k))], V = T;
    if (thin){ var L = A.map(function(p, i){ var x = T[0] - p[0], y = T[1] - p[1], l = Math.hypot(x, y), q = [-y / l, x / l]; if (q[0] * (R[0] - p[0]) + q[1] * (R[1] - p[1]) < 0) q = [-q[0], -q[1]]; return [p[0] + q[0] * thin, p[1] + q[1] * thin, x / l, y / l]; }), c = L[0][2] * L[1][3] - L[0][3] * L[1][2], t = ((L[1][0] - L[0][0]) * L[1][3] - (L[1][1] - L[0][1]) * L[1][2]) / c; V = [L[0][0] + L[0][2] * t, L[0][1] + L[0][3] * t]; A = L; }
    var g = A.map(function(p, i){ var z = i ? 1 : -1, x = V[0] - p[0], y = V[1] - p[1], l = Math.hypot(x, y), e = Math.min(foot, l * .3); x /= l; y /= l; var M = [(p[0] + V[0]) / 2, (p[1] + V[1]) / 2], c = [(R[0] + V[0]) / 2 - M[0], (R[1] + V[1]) / 2 - M[1]];
      return { deep: P(z * (k - 2) * (out ? .5 : 1), 12 + out), from: e ? P(z * (k + e), sink(z * (k + e))) : p, a: p, on: [p[0] + x * e, p[1] + y * e], by: [M[0] + c[0] * .1, M[1] + c[1] * .1], end: [V[0] - x * TIP, V[1] - y * TIP] }; }), l = g[0], b = g[1];
    return "M" + (flat_ ? "" : S(l.deep) + "L") + S(l.from) + "Q" + S(l.a) + " " + S(l.on) + "Q" + S(l.by) + " " + S(l.end) + "Q" + S(V) + " " + S(b.end) + "Q" + S(b.by) + " " + S(b.on) + "Q" + S(b.a) + " " + S(b.from) + (flat_ ? "" : "L" + S(b.deep)) + "Z";
  }
  return { rim: shape(0), d: shape(RIM), lip: shape(0, !!out) /* the edge below it: over a wavy edge only outside the bubble */, tip: T, root: R, half: k, side: side };
}
root.TPTail = function(el, o){
  o = o || {}; var most = o.most || 28, wide = o.wide || 13, S = document.createElementNS(NS, "svg"), was = ""; S.setAttribute("class", "say-tail"); S.setAttribute("aria-hidden", "true"); S.setAttribute("width", 1); S.setAttribute("height", 1); el.insertBefore(S, o.before || el.firstChild);
  function put(P){ var key = P.map(function(p){ return p.rim; }).join("|"); if (key === was) return P; was = key; S.innerHTML = P.map(function(p){ return (p.side === "up" ? "" : '<path class="lip" d="' + p.lip + '"/>'); }).join("") + P.map(function(p){ return '<path class="rim" d="' + p.rim + '"/><path class="body" d="' + p.d + '"/>'; }).join(""); return P; }
  /* several who share one bubble and stand close together: their tails grow out side by side, never through each other */
  function apart(w, h, r, L){
    var D = L.filter(function(m){ return m[1] > h && Math.max(-m[0], m[0] - w, 0) <= m[1] - h; }).sort(function(a, b){ return a[0] - b[0]; }), gap = wide * 2 + FOOT, off = Math.min(Math.min(r, w / 2, h / 2) * .9 + wide, w / 2), X = D.map(function(m){ return clamp(m[0] + (m[3] || 0), off, w - off); }), i, n; if (D.length < 2) return L; gap = Math.min(gap, (w - 2 * off) / (D.length - 1));
    for (n = 0; n < 12; n++) for (i = 1; i < X.length; i++){ var d = gap - (X[i] - X[i - 1]); if (d > .1){ X[i - 1] = Math.max(off, X[i - 1] - d / 2); X[i] = Math.min(w - off, X[i] + d / 2); } }
    return L.map(function(m){ var i = D.indexOf(m); return i < 0 ? m : [m[0], m[1], m[2], X[i] - m[0]]; });
  }
  function lead(w, h, L, x){ x = x || {}; var r = x.r || 18; return put(apart(w, h, r, L).map(function(m){ return path(w, h, r, [Math.round(m[0]), Math.round(m[1]), m[2], m[3]], most, wide, x.out); }).filter(Boolean)); }
  return { el: S, aim: lead, away: function(w, h, side, up, x){ return lead(w, h, [[side < 0 ? 18 : w - 18, up ? -(20 + (x && x.out || 0)) : h + 20 + (x && x.out || 0), 0, side < 0 ? 34 : -34]], x); }, none: function(){ put([]); }, get shown(){ return !!was; } };
};
/* over a head: the tag (the bubble's parent) stands with the middle of its foot at a point. Where the bubble lies in it is measured only when its words have changed (b._t = null) */
root.TPTail.head = function(b, at, L, W, out){
  var t = b._tail; if (!t){ t = b._tail = root.TPTail(b, { most: 17, wide: 9 }); t.r = parseFloat(getComputedStyle(b).borderBottomLeftRadius) || 20; /* its real corner: the tail's foot follows it */ } var g = b.parentNode, M = b._t = b._t || [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight, g.offsetWidth, g.offsetHeight], l = at[0] - M[4] / 2 + M[0], y = at[1] - M[5] + M[1];
  if (out){ var q = L[0]; t.away(M[2], M[3], q.back ? q.side : q.x < W / 2 ? -1 : 1, false, { r: t.r }); } else t.aim(M[2], M[3], L.filter(Boolean).map(function(m){ var x = m[0] - l; return [x, m[1] - y, m[2], 0]; }), { r: t.r }); return t;
};
/* how low such a bubble may hang: y is the top of the head, m the mouth. Close up a head is large and so is the air over it, and the point would end far above */
root.TPTail.over = function(y, m){ return y - 5 + (m ? clamp((m[1] - y) * .07, 0, 12) : 0); };
root.TPTail.path = path;
})(typeof window !== "undefined" ? window : globalThis);
