/* row.js — v2.513.0 · a row of tiles that goes on to the side
   ────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026, on Impostor's places on a phone: "On mobile, should we
   have an indicator showing there's more maps to the right? (And then also to the
   left when scrolled all the way to right?)" Three tiles had fitted exactly, so
   nothing said that four more follow. In every such row now:
     · tiles are as wide as the row allows, and never fit exactly: at either end
       a third of the next one looks in, on the way two thirds on both sides;
     · a round button stands on each side where something follows, and nowhere
       else. A press goes on by what is in view; a swipe works as ever;
     · the tile that is chosen is in view when the row opens or the choice changes.
   Rooms wide enough for all tiles show them all, without a button.
     TPRow.mind(scroller, { on: ".mine", all: 100, min: 112 })
        on: the chosen tile · all: tiles this wide stand side by side if all fit ·
        min: the narrowest tile in a row that goes on.   Look: selector.css (.tp-row).
   Call it again whenever the scroller is a new element. A row that scrolls to the
   side and isn't minded fails tests/rows.mjs. */
(function(root){
"use strict";
var PEEK = 1 / 3;
function calm(){ return !!(root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
/* how wide a tile is and how far in a stop lies: n whole ones (two at least, or none would be whole on the way) and a third of the next */
function size(w, gap, count, all, min){
  var t = (w - (count - 1) * gap) / count;
  if (t >= all) return { tile: t, stop: 0, all: true };
  for (var n = Math.max(2, count - 1); n > 2 && (w - n * gap) / (n + PEEK) < min; n--);
  t = (w - n * gap) / (n + PEEK);
  return { tile: t, stop: (1 - PEEK) * t + gap, all: false, n: n };
}
function mind(el, o){
  if (!el) return; if (el._row){ el._row(); return; }
  o = o || {}; var box = el.parentNode;
  if (!box.classList.contains("tp-row")){ box = document.createElement("div"); box.className = "tp-row"; el.parentNode.insertBefore(box, el); box.appendChild(el); }
  var go = [-1, 1].map(function(d){
    var b = document.createElement("button"), k = d < 0 ? "row.left" : "row.right"; b.type = "button"; b.className = "tp-row-go " + (d < 0 ? "is-left" : "is-right");
    b.setAttribute("data-i18n-aria", k); b.setAttribute("aria-label", RRG.t(k)); b.innerHTML = '<span class="tp-ic tp-ic-' + (d < 0 ? "left" : "right") + '" aria-hidden="true"></span>';
    b.addEventListener("click", function(e){ e.stopPropagation(); step(d); }); box.appendChild(b); return b; });
  var S = null, gap = 0, pad = 0, was = null, aim = null, late = 0, wide = room();
  function room(){ return el.clientWidth + getComputedStyle(el).display; }
  function most(){ return el.scrollWidth - el.clientWidth; }
  function to(x, now){ x = Math.max(0, Math.min(most(), x)); clearTimeout(late); aim = now || calm() ? null : x; late = setTimeout(free, 900); el.scrollTo({ left: x, behavior: now || calm() ? "instant" : "smooth" }); }
  function free(){ aim = null; }
  function left(k){ return k * (S.tile + gap); }      /* where tile k begins, without the row's own edge */
  function edges(){
    var more = S && !S.all, x = el.scrollLeft, end = most(), on = [more && x > 2, more && x < end - 2];
    box.classList.toggle("more-left", on[0]); box.classList.toggle("more-right", on[1]);
    go.forEach(function(b, i){ if (!on[i] && document.activeElement === b && on[1 - i]) go[1 - i].focus({ preventScroll: true }); });
  }
  function fit(){
    var c = getComputedStyle(el), w; if (c.display !== "flex" || !el.clientWidth){ S = null; el.style.removeProperty("--row-tile"); edges(); return; }
    gap = parseFloat(c.columnGap) || 0; pad = parseFloat(c.paddingLeft); w = el.clientWidth - pad - parseFloat(c.paddingRight);
    S = size(w, gap, el.children.length || 1, o.all || 100, o.min || 112);
    el.style.setProperty("--row-tile", S.tile.toFixed(2) + "px"); el.style.setProperty("--row-stop", (S.stop + pad).toFixed(2) + "px"); edges();
  }
  /* on by a windowful: what was cut on that side is the first whole one now */
  function step(d){
    if (!S || S.all) return; var x = aim === null ? el.scrollLeft : aim, w = el.clientWidth - 2 * pad, k;      /* pressed twice at once: two on */
    if (d > 0){ for (k = 0; left(k) + S.tile <= x + w + 2; k++); to(left(k) - S.stop); }
    else { for (k = el.children.length - 1; left(k) >= x - 2; k--); to(left(k + 1) - gap + S.stop - w); }
  }
  /* the chosen one, whole and with its neighbours: at once as the row opens, gently afterwards */
  function show(now){
    if (!S || S.all) return; var t = o.on && el.querySelector(o.on), k = t ? [].indexOf.call(el.children, t) : -1; if (k === was || k < 0){ if (k < 0) was = null; return; }
    var first = was === null; was = k; var x = el.scrollLeft, w = el.clientWidth - 2 * pad;
    if (left(k) < x - 2 || left(k) + S.tile > x + w + 2) to(left(k) - (w - S.tile) / 2, first || now);
  }
  function look(){ fit(); show(); }
  el._row = look; el.addEventListener("scroll", edges, { passive: true }); ["pointerdown", "wheel"].forEach(function(t){ el.addEventListener(t, free, { passive: true }); });
  if (root.MutationObserver) new MutationObserver(look).observe(el, { childList: true });
  if (root.ResizeObserver) new ResizeObserver(function(){ if (room() === wide) return; wide = room(); var k = was; fit(); if (k !== null){ was = null; show(true); } }).observe(el);
  look();
}
root.TPRow = { mind: mind, size: size };
})(typeof window !== "undefined" ? window : globalThis);
