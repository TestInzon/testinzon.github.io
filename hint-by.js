/* hint-by.js · a hint that speaks of a button stands beside that button and points to it
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "on desktop “Everything you carry is in here” appeared at the top of the screen, is it meant to show up at the bottom where “bag” is?" It was: every hint stood at the top of the
   picture, wherever the button was that it spoke of.

   Whoever gives a hint says which button it is about, nothing else:      near.say(words, { hint: "rides", by: "bag" })      (near.js)
     by: "bag" "set" (Settings) "map" "jump" "own" (the character's own move) "fly" "stick" "face" (feelings) "pals" (my friends) "go" (the blue button)      world-screen.js, X.spot, knows where they are
   Words that speak of no button, or of several at once ("W A S D to drive, Space to brake"), stay at the top without it. While the button isn't there the hint waits, and it goes when the button goes.

     TPHintBy.find({ W, H, w, h, t: [l, t, r, b], B: [[l, t, r, b], …], over })   the sums: where the words go so that they lie on nothing that can be pressed, and how the way from them to the button runs
                                                                                 → { x, y, side, from: [x, y], to: [x, y], c: [x, y], far }, without a way { x, y, side, bare: true }, or null. over: how far something stands out of the words' top (the dove)
     const H = TPHintBy.on(host, line, { spot(by), blocks() })      H.at(by) beside that button, H.at("") back to the top; H.step() now and then: the row of buttons may have changed; H.goes() the arrow goes at once, the words fade where they stand
   Checked by tests/check-v2-hint-by.js (every hint in every file that speaks of a button) and tests/hint-by.mjs (each of them at seven sizes, EN and KO). */
(function(root){
"use strict";
var EDGE = 10, AIR = 7, WAY = 5;      // px: from the picture's edge; round the words; round the arrow
function clamp(x, a, b){ return b < a ? (a + b) / 2 : Math.min(b, Math.max(a, x)); }
function hits(a, b, r){ return a[0] < b[2] + r && a[2] > b[0] - r && a[1] < b[3] + r && a[3] > b[1] - r; }
/* buttons are round or pills: how far a point is from one, as they are drawn */
function inside(p, b, r){ var k = Math.min(b[2] - b[0], b[3] - b[1]) / 2; return Math.hypot(Math.max(b[0] + k - p[0], 0, p[0] - b[2] + k), Math.max(b[1] + k - p[1], 0, p[1] - b[3] + k)) < k + r; }
function within(p, b){ return p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]; }
function bend(a, c, b, t){ var u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }
function find(o){
  var t = o.t, w = o.w, h = o.h, over = o.over || 0, mx = (t[0] + t[2]) / 2, my = (t[1] + t[3]) / 2, B = o.B || [], best = null, plain = null;
  /* the button's own edge, where an arrow may end: middle of each side, and a little beside it. They are round or pills, so never in a corner */
  var q = Math.min(t[2] - t[0], t[3] - t[1]) * .2, ends = [[mx, t[1]], [mx - q, t[1] + 2], [mx + q, t[1] + 2], [t[0], my], [t[0] + 2, my - q], [t[2], my], [t[2] - 2, my - q], [mx, t[3]], [mx - q, t[3] - 2]];
  function trial(side, x, y, cost){
    x = clamp(x, EDGE, o.W - EDGE - w); var R = [x, y - over, x + w, y + h]; if (R[1] < EDGE || R[3] > o.H - EDGE || best && cost >= best.cost) return; if (hits(R, t, 8) || B.some(function(b){ return hits(R, b, AIR); })) return; if (!plain || cost < plain.cost) plain = { x: Math.round(x), y: Math.round(y), side: side, cost: cost, bare: true };
    var S = side === "up" || side === "down" ? [.5, .25, .75, .12, .88].map(function(k){ return [x + w * k, side === "up" ? y + h : y]; }).concat([[clamp(mx, x + 26, x + w - 26), side === "up" ? y + h : y]]) : [.5, .3, .7].map(function(k){ return [side === "left" ? x + w : x, y + h * k]; });
    S.forEach(function(s){ if (over && side === "down" && s[0] > x + w - 62) return; /* not out of the dove */ ends.forEach(function(e){ var dx = e[0] - s[0], dy = e[1] - s[1], far = Math.hypot(dx, dy); if (far < 9) return; var n = [-dy / far, dx / far]; [0, .14, -.14, .28, -.28, .45, -.45].forEach(function(k){
      var all = cost + far * 1.1 + Math.abs(k) * 60; if (best && all >= best.cost) return; var c = [(s[0] + e[0]) / 2 + n[0] * far * k, (s[1] + e[1]) / 2 + n[1] * far * k];
      for (var i = 1; i < 16; i++){ var p = bend(s, c, e, i / 16); if (p[0] < 9 || p[0] > o.W - 9 || p[1] < 9 || p[1] > o.H - 9 || inside(p, t, -1) || i > 1 && within(p, [x, y, x + w, y + h]) || B.some(function(b){ return inside(p, b, far < 34 ? 1 : WAY); })) return; }
      best = { x: Math.round(x), y: Math.round(y), side: side, from: s, to: e, c: c, far: far, cost: all };
    }); }); });
  }
  for (var g = 17; g < 330; g += g < 60 ? 6 : 12){ [.5, .68, .32, .85, .15, 1.05, -.05].forEach(function(k, i){ trial("up", mx - w * k, t[1] - g - h, g + i * 3); trial("down", mx - w * k, t[3] + g + over, g + 8 + i * 3); }); if (g < 140) [.5, .8, .2].forEach(function(k, i){ trial("left", t[0] - g - w, my - h * k, g + 14 + i * 4); trial("right", t[2] + g, my - h * k, g + 14 + i * 4); }); }
  return best || plain;      /* bare: no way for an arrow between all the others, so the words stand as near as they can and the ring says the rest */
}
root.TPHintBy = { find: find, on: function(host, line, o){
  var by = "", was = null, lit = null, arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg"); arrow.setAttribute("class", "hint-arrow"); arrow.setAttribute("aria-hidden", "true"); arrow.innerHTML = "<path class='rim'/><path class='way'/><path class='rim tip'/><path class='way tip'/>"; host.appendChild(arrow);
  function f(n){ return Math.round(n * 10) / 10; }
  function rect(e, B){ var r = e.getBoundingClientRect(); return [r.left - B.left, r.top - B.top, r.right - B.left, r.bottom - B.top]; }
  function light(e){ if (e === lit) return; if (lit) lit.classList.remove("hinted"); lit = e; if (e) e.classList.add("hinted"); }
  function off(){ was = null; light(null); if (line.classList.contains("by")){ line.style.transition = "none"; line.classList.remove("by"); void line.offsetWidth; line.style.transition = ""; } arrow.classList.remove("on"); ["left", "top", "width", "max-width"].forEach(function(k){ line.style.removeProperty(k); }); }
  function put(){
    var e = o.spot(by); if (!e) return off(); var B = host.getBoundingClientRect(), t = rect(e, B), L = o.blocks().filter(function(x){ return x !== e && x !== line && !x.contains(e); }).map(function(x){ return rect(x, B); }), key = [B.width, B.height, line.textContent].concat(t, [].concat.apply([], L)).map(function(n){ return typeof n === "number" ? Math.round(n) : n; }).join();
    light(e); if (key === was) return; was = key; var first = !line.classList.contains("by"); if (first) line.style.transition = "none" /* from the top to its button it doesn't fly across the picture */; line.classList.add("by"); 
    /* three widths are tried: a narrow one often finds room right beside the button where a wide one doesn't. As wide as the words really are, without the empty rest of a balanced line */
    var P = null, wide = 0, seen = {}; [300, 224, 168].forEach(function(m, i){ line.style.width = ""; line.style.maxWidth = Math.min(m, B.width - 2 * EDGE) + "px"; var r = document.createRange(); r.selectNodeContents(line); var w = Math.ceil(r.getBoundingClientRect().width / (line.getBoundingClientRect().width / line.offsetWidth || 1) + 41), p; if (seen[w] || w > B.width - 2 * EDGE) return; seen[w] = 1; line.style.maxWidth = "none"; line.style.width = w + "px"; p = find({ W: B.width, H: B.height, w: w, h: line.offsetHeight, t: t, B: L, over: 24 }); if (p){ p.cost += i * 12 + (p.bare ? 1e4 : 0); if (!P || p.cost < P.cost){ P = p; wide = w; } } });
    line.style.width = P ? wide + "px" : ""; line.style.maxWidth = P ? "none" : "";
    if (!P){ line.style.transition = ""; line.classList.remove("by"); ["left", "top", "width", "max-width"].forEach(function(k){ line.style.removeProperty(k); }); arrow.classList.remove("on"); return; }      // no room beside it at all: the words stay at the top, and the button is lit
    line.style.setProperty("left", P.x + "px", "important"); line.style.setProperty("top", P.y + "px", "important"); if (first){ void line.offsetWidth; line.style.transition = ""; } if (P.bare){ arrow.classList.remove("on"); line.dataset.side = P.side; return; } if (first && line.animate && !(root.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches)) line.animate([{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.18,.9,.28,1)" }); line.style.transformOrigin = f(P.from[0] - P.x) + "px " + f(P.from[1] - P.y) + "px"; line.dataset.side = P.side;
    /* the arrow begins under the words' edge and ends a little before the button */
    var d = [P.to[0] - P.c[0], P.to[1] - P.c[1]], l = Math.hypot(d[0], d[1]) || 1, u = [d[0] / l, d[1] / l], T = [P.to[0] - u[0] * 4, P.to[1] - u[1] * 4], a = Math.min(9, P.far * .45), z = [T[0] - u[0] * a, T[1] - u[1] * a], way = "M" + f(P.from[0]) + " " + f(P.from[1]) + "Q" + f(P.c[0]) + " " + f(P.c[1]) + " " + f(z[0]) + " " + f(z[1]), k = a * .82, tip = "M" + f(T[0]) + " " + f(T[1]) + "L" + f(z[0] - u[1] * k) + " " + f(z[1] + u[0] * k) + "L" + f(z[0] + u[1] * k) + " " + f(z[1] - u[0] * k) + "Z";
    [way, way, tip, tip].forEach(function(x, i){ arrow.children[i].setAttribute("d", x); }); arrow.classList.add("on");
  }
  /* is there room right now for words beside it, with an arrow? A hint waits for that (near.js, there) */
  function room(k){ var e = o.spot(k); if (!e) return false; if (k === by) return true; var B = host.getBoundingClientRect(), t = rect(e, B), L = o.blocks().filter(function(x){ return x !== e && x !== line; }).map(function(x){ return rect(x, B); }); return [[230, 64], [170, 86]].some(function(s){ var p = find({ W: B.width, H: B.height, w: s[0], h: s[1], t: t, B: L, over: 24 }); return !!p && !p.bare; }); }
  return { room: room, get by(){ return by; }, at: function(k){ by = k || ""; if (by) put(); else off(); }, step: function(){ if (by) put(); }, goes: function(){ by = ""; light(null); arrow.classList.remove("on"); }, end: function(){ off(); arrow.remove(); } };
} };
if (typeof module !== "undefined") module.exports = { find: find };
})(typeof window !== "undefined" ? window : globalThis);
