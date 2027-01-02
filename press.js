/* press.js — v2.252.0 — how anything you can press answers a finger, on every page (with press.css).
   The owner, 25 Dec 2026, on a player's card in a lobby: "a blue rectangular overlay appears over
   it". That was the browser's own tap mark: a square, whatever the shape of the thing under it.
   v2.2.0 had switched it off for a list of things (buttons, links …), and a card that is a list
   item wasn't on the list. So nothing here is a list: whatever shows a hand is pressable.
   As a finger or the mouse goes down, the thing under it is marked (data-press) and its own hard
   shadow is measured. While it is held (data-held), press.css shows it in the thing's own shape: it
   goes down into its shadow by exactly the shadow's length and takes a light tint. A finger counts
   as holding after 60 ms, or at once when it lifts, so one that only scrolls past leaves no flash.
   (Not :active: browsers differ on when a finger sets it, and our own browser can't show it.)
   A new thing to press needs cursor:pointer (or to be a button or a link), nothing more.
   v2.796.0, a list that still glides. The owner, 29 Dec 2026, on the shop in the garage: "not able to press buttons", "It was while scrolling
   through the shopping options". Phones use the first tap on a gliding list to stop it, and the button under the finger never hears of it,
   although it went down like any other. Now such a tap presses too, once the list has slowed down enough to aim (AIM). Quicker than that it only
   stops the list, and then nothing goes down either, so a thing that looks pressed always is. */
(function(){
  "use strict";
  var NATIVE = "button, a[href], summary, label, select, [role=button], [role=switch], [role=tab], [role=option], [role=menuitem], [role=menuitemradio], [role=radio], [role=checkbox], [tabindex='0']", last = null;
  function hand(el){ return getComputedStyle(el).cursor === "pointer"; }
  // from what was touched up to the thing it belongs to: the nearest button or link, or else the whole of what shows a hand
  function pressable(el){
    var found = null;
    for (; el && el.nodeType === 1 && el !== document.body; el = el.parentElement){
      if (el.disabled) return null;
      if (/^(TEXTAREA|OPTION)$/.test(el.tagName) || (el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|file)$/.test(el.type))) return null;
      if (hand(el)) found = el; else if (found) return found;
      if (el.matches(NATIVE) && (found || el.matches("a, button, summary, [role=button]"))) return el;
    }
    return found;
  }
  // has it a face of its own: a ground, a line, a shadow or round corners?
  function face(el){
    var c = getComputedStyle(el), clear = /, 0\)$|transparent/;
    return !clear.test(c.backgroundColor) || c.backgroundImage !== "none" || (parseFloat(c.borderTopWidth) > 0 && !clear.test(c.borderTopColor)) || c.boxShadow !== "none" || (c.display !== "inline" && parseFloat(c.borderTopLeftRadius) > 0);
  }
  function clipped(el){ var c = getComputedStyle(el.parentElement); return c.overflowX !== "visible" && parseFloat(c.borderTopLeftRadius) > 0; } // half of a pill: the pill cuts it to shape
  function bare(c){ var clear = /, 0\)$|transparent/; return clear.test(c.backgroundColor) && c.backgroundImage === "none" && !(parseFloat(c.borderTopWidth) > 0 && !clear.test(c.borderTopColor)) && c.boxShadow === "none"; }
  // the one thing seen in a bare button: a painted child in its middle, at least half as wide. A sign is a mask, never a ground; in a row of words the row itself is pressed
  function core(el){
    if (!bare(getComputedStyle(el))) return null; var R = el.getBoundingClientRect(), best = null, most = 0;
    for (var i = 0; i < el.children.length; i++){ var k = el.children[i], r = k.getBoundingClientRect(); if (k.matches("svg, img, .tp-ic") || (r.width < R.width * .5 || Math.abs(r.left + r.right - R.left - R.right) > 4) && !k.matches(".ws-disc") /* on a phone on its side the map's name stands beside it, with Friends between the two */ || r.width * r.height <= most || bare(getComputedStyle(k)) || getComputedStyle(k).display === "inline") continue; best = k; most = r.width * r.height; }
    return best;
  }
  function mark(el, how){
    var words = !!el && !face(el) && !clipped(el), in1 = words && el.children.length === 1 && el.children[0];
    if (in1 && face(in1) && in1.offsetWidth > el.offsetWidth * .7){ el = in1; words = false; } // a link round a button's face
    /* a button that is only a frame nobody sees, round something with a shape of its own (the round map, a colour, an eye): that goes down, not the frame. Its tint used to fill the frame, a square shadow behind a round map (the owner, 2 Jan 2027) */
    if (el && !words){ var seen = core(el); if (seen) el = seen; }
    if (last){ last.removeAttribute("data-press"); last.removeAttribute("data-held"); ["--press-x", "--press-y", "--press-rest", "--press-tr", "--press-ink"].forEach(function(k){ last.style.removeProperty(k); }); if (!last.getAttribute("style")) last.removeAttribute("style"); }
    last = el; if (!el) return;
    /* it stands on an edge that it knows itself (--raised, cosy.css): it goes down onto it by its own rules. Measuring it here froze the look of the moment before: pressed while see-through, its paper came back
       nine times slower than its sign, and it was pushed down twice (the feelings button, 30 Dec 2026) */
    if (getComputedStyle(el).getPropertyValue("--raised")) return el.setAttribute("data-press", "raised");
    var own = el.style.transition; el.style.transition = "none"; // measure it at rest, not halfway back from the last press
    var c = getComputedStyle(el), x = 0, y = 0, rest = [];
    (c.boxShadow === "none" ? [] : c.boxShadow.split(/,(?![^(]*\))/)).forEach(function(s){
      var px = (s.replace(/\([^)]*\)/g, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
      if (!x && !y && !/inset/.test(s) && px[2] === 0 && (px[0] || px[1])){ x = Math.max(-8, Math.min(8, px[0])); y = Math.max(-8, Math.min(8, px[1])); } // the hard shadow: what it is pressed into
      else rest.push(s.trim());
    });
    el.style.transition = own; var tr = getComputedStyle(el).transition;
    var s = el.style; s.setProperty("--press-x", x + "px"); s.setProperty("--press-y", y + "px"); s.setProperty("--press-rest", rest.length ? rest.join(", ") : "0 0 0 0 transparent"); s.setProperty("--press-tr", tr);
    var g = (c.backgroundColor.match(/[\d.]+/g) || []).map(Number); // a dark ground takes a light tint, a light one a dark tint; see-through: as the page (press.css)
    if (g.length >= 3 && /^rgb/.test(c.backgroundColor) && (g.length < 4 || g[3] > .6)) s.setProperty("--press-ink", g[0] * .3 + g[1] * .59 + g[2] * .11 > 110 ? "rgba(16,19,26,.13)" : "rgba(255,255,255,.2)");
    el.setAttribute("data-press", words ? "words" : how);
  }
  var wait = 0, off = 0, since = 0, X = 0, Y = 0, down = false;
  function hold(){ clearTimeout(wait); wait = 0; clearTimeout(off); if (last){ since = Date.now(); last.setAttribute("data-held", ""); } }
  function free(){ clearTimeout(off); if (last) last.removeAttribute("data-held"); }
  function up(){ // a quick tap is seen too: it stays down for a moment
    if (!down) return; down = false;
    if (wait) hold();
    clearTimeout(off); off = setTimeout(free, Math.max(0, 120 - (Date.now() - since)));
  }
  // How fast does what lies under the finger glide, in px/ms? A list within the page may be quicker than the page itself, where a stop is more often only a stop
  var AIM = { list: .5, page: .12 }, runs = new WeakMap(), glide = 0, tap = null;
  function ran(ev){ var e = ev.target === document ? document.scrollingElement : ev.target, n = performance.now(), r; if (!e || e.nodeType !== 1) return; r = runs.get(e); var x = e.scrollLeft, y = e.scrollTop; if (r && n - r.t < 1000){ if (n - r.t < 4) return; r.v = Math.hypot(x - r.x, y - r.y) / (n - r.t); } else { r = { v: 0 }; runs.set(e, r); } r.x = x; r.y = y; r.t = n; }
  function speed(el, at){ // 0: it stands, and has for a while · 1: slow enough to aim, or only just come to rest · 2: too quick
    var most = 0; for (; el && el.nodeType === 1; el = el.parentElement){ var r = runs.get(el), ago = r ? at - r.t : 1e4; if (ago < 600) most = Math.max(most, ago < 120 && r.v > (el === document.scrollingElement ? AIM.page : AIM.list) ? 2 : 1); } return most;
  }
  function late(ev){ // the finger is up again: did the browser keep the press for itself?
    var t = tap; if (!t || ev.pointerId !== t.id || ev.timeStamp - t.at > 500 || !last || last.matches("select")) { tap = null; return; }
    setTimeout(function(){ if (tap !== t || t.heard || !t.on.isConnected) return; t.given = true; t.on.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: t.x, clientY: t.y })); }, 40);
  }
  function gone(){ down = false; clearTimeout(wait); wait = 0; free(); }
  function start(el, how, x, y){ gone(); mark(el, how); down = !!el; X = x; Y = y; if (el){ if (glide === 2) return; if (how === "touch") wait = setTimeout(hold, 60); else hold(); } }
  function on(k, f){ window.addEventListener(k, f, { capture: true, passive: true }); }
  on("scroll", ran);
  window.addEventListener("click", function(ev){ var t = tap; if (!t || !ev.isTrusted) return; if (t.given){ ev.preventDefault(); ev.stopImmediatePropagation(); } t.heard = true; if (glide === 2 && last && last.contains(ev.target)){ hold(); off = setTimeout(free, 120); } }, true); // the browser's own came after all: once is enough
  on("pointerdown", function(ev){ if (ev.isPrimary !== false && !ev.button){ glide = ev.pointerType === "mouse" || !ev.target || ev.target.nodeType !== 1 ? 0 : speed(ev.target, ev.timeStamp); tap = glide ? { id: ev.pointerId, at: ev.timeStamp, on: ev.target, x: ev.clientX, y: ev.clientY } : null; } if (ev.isPrimary !== false && !ev.button) start(ev.target && ev.target.nodeType === 1 ? pressable(ev.target) : null, ev.pointerType === "mouse" ? "mouse" : "touch", ev.clientX, ev.clientY); });
  on("pointermove", function(ev){ if (down && ev.isPrimary !== false && (ev.pointerType === "mouse" ? !(last && last.contains(ev.target)) : Math.abs(ev.clientX - X) + Math.abs(ev.clientY - Y) > 12)){ gone(); if (ev.pointerType !== "mouse") tap = null; } });
  on("pointerup", function(ev){ if (glide === 1) late(ev); up(); }); on("pointercancel", function(){ tap = null; gone(); }); window.addEventListener("blur", function(ev){ if (ev.target === window) gone(); }); /* the window's own, never the button that had the focus before: a press on a computer ended at once */
  on("keydown", function(ev){ if (ev.key === " " && !ev.repeat && ev.target.matches && ev.target.matches("button, summary") && !ev.target.disabled) start(ev.target, "mouse", 0, 0); });
  on("keyup", function(ev){ if (ev.key === " ") up(); });
})();
