/* cosy.js · the warm look of the world and of My house: paper, wood, cloth and wax out of our own village (cosy.css holds the colours and shapes)
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026, with a picture of the bag: "Make the UI style of My House and Overworld like this AC style (suggest changes to make unique or better), but still
   fading to transparency when it can be like mid overworld".

   · ON = false takes all of it back at once: without the class "cosy" on <html> not one line of cosy.css counts, and no edge is drawn.
   · TPCosy.seal(el)   draws the edge of a large window behind its words: soft uneven lobes, like the wax on a sealed letter, for the site is about the Word being sealed.
       el must be positioned and must not cut what stands out by 10 px (cut what is inside it in a child). It follows the size by itself and costs nothing while that stays.
       A sheet that lies against the screen's edge goes on past it: --seal-x at both sides, --seal-y at the foot (cosy.css).
       --seal-lobe and --seal-up make smaller waves (a talk's bubble); call it again when they change.
       What friends say over their heads, buttons and rows stay smooth.
   How to use the rest: 13pages/friends-together/cosy-screen/COSY.md. Checked by tests/check-v2-cosy.js. */
(function(root){
"use strict";
/* a tab that opened a page with ?cosy=0 sees the world as it was before, to compare (?cosy=1 ends it) */
function plain(){ try { var m = /[?&]cosy=([01])\b/.exec(location.search); if (m) sessionStorage.setItem("tp_cosy", m[1]); return sessionStorage.getItem("tp_cosy") === "0"; } catch(e){ return false; } }
var ON = true && !plain(), OUT = 18, N = 0, NS = "http://www.w3.org/2000/svg";
/* the edge as one path. A walk round a rectangle with round corners, cut into lobes of about 54 px, no two beside each other alike; the same size always gives the same edge */
function edge(w, h, r, pad, lobe, up_){
  r = Math.min(r, w / 2, h / 2); var a = w - 2 * r, b = h - 2 * r, q = Math.PI * r / 2, all = 2 * (a + b) + 4 * q, n = Math.max(6, Math.round(all / (lobe = lobe || 54))), f = function(x){ return Math.round((x + pad) * 10) / 10; };
  function at(s, up){      // a point on the way round, so far outside it
    s = (s % all + all) % all; var L = [a, q, b, q, a, q, b, q], i = 0, X, Y, t; while (i < 7 && s >= L[i]){ s -= L[i]; i++; }
    if (i === 0){ X = r + s; Y = -up; } else if (i === 2){ X = w + up; Y = r + s; } else if (i === 4){ X = w - r - s; Y = h + up; } else if (i === 6){ X = -up; Y = h - r - s; }
    else { t = (i === 1 ? -Math.PI / 2 : i === 3 ? 0 : i === 5 ? Math.PI / 2 : Math.PI) + (r ? s / r : 0); X = (i === 1 || i === 3 ? w - r : r) + Math.cos(t) * (r + up); Y = (i === 3 || i === 5 ? h - r : r) + Math.sin(t) * (r + up); }
    return f(X) + " " + f(Y);
  }
  var cut = [], i, seed = 7, rnd = function(){ seed = (seed * 73 + 41) % 1009; return seed / 1009; }; for (i = 0; i < n; i++) cut.push((i + (i % 2 ? .06 : -.04) + (rnd() - .5) * .1) * all / n + r * .35); cut.push(cut[0] + all);
  var d = "M" + at(cut[0] + 2, 1); for (i = 0; i < n; i++){ var A = cut[i] + 2, B = cut[i + 1] - 2, up = (up_ || 8.6) * (1 + rnd() * .3 + (B - A - lobe + 6) * .009) * 1.34, k = (B - A) * .22; d += "C" + at(A + k, up) + " " + at(B - k, up) + " " + at(B, 1) + "Q" + at(cut[i + 1], -.6) + " " + at(cut[i + 1] + 2, 1); }
  return d + "z";
}
function seal(el){
  if (!ON || !el) return null; var had = el.querySelector(":scope > .cosy-seal"); if (had){ had.draw(); return had; }
  if (/auto|scroll|hidden|clip/.test(getComputedStyle(el).overflowY)) return null;      // it would be cut off: a window that scrolls as a whole stays smooth
  var s = document.createElementNS(NS, "svg"), was = "", id = "cosySeal" + ++N; s.setAttribute("class", "cosy-seal"); s.setAttribute("aria-hidden", "true"); s.innerHTML = '<clipPath id="' + id + '"><path/></clipPath><path class="lip"/><path class="wax"/><g clip-path="url(#' + id + ')"><path class="s1"/><path class="s2"/><path class="s3"/></g>' /* a soft shade inside the edge and a light rim: thick, like wax, without a filter */; el.insertBefore(s, el.firstChild);
  function draw(){ var c = getComputedStyle(s), q = function(n){ return parseFloat(c.getPropertyValue(n)) || 0; }, X = q("--seal-x"), w = el.offsetWidth + 2 * X, h = el.offsetHeight + q("--seal-y"), lobe = q("--seal-lobe"), up = q("--seal-up"), k = [w, h, lobe, up].join(); if (!el.offsetWidth || !el.offsetHeight || k === was) return; was = k; s.style.marginLeft = -X + "px"; s.setAttribute("width", w + 2 * OUT); s.setAttribute("height", h + 2 * OUT + 6); var d = edge(w, h, q("--seal-r") || 30, OUT, lobe, up); [].forEach.call(s.querySelectorAll("path"), function(p){ p.setAttribute("d", d); }); }
  s.draw = draw; draw(); if (root.ResizeObserver) new ResizeObserver(draw).observe(el); return s;
}
if (typeof document !== "undefined" && ON) document.documentElement.classList.add("cosy");
root.TPCosy = { ON: ON, seal: seal, edge: edge };
})(typeof window !== "undefined" ? window : globalThis);
