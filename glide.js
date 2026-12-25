/* glide.js · one movement between two states of the same card (profile.html).
   ─────────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "smoothen the transition when clicking Edit mode so
   as if the elements move to their new spots and other elements fade out or
   fade in from or to a certain direction". Before, the card swapped at once.

   TPGlide.run(opts, change): change() does the swap, whole and at once, as it
   always did. So the page is in its new state from the first moment: typing,
   tapping, focus and the keyboard never wait for a picture. Only then is the
   movement laid over it, with transforms and opacity:
     · what stands in both states glides from its old place to its new one
     · a line and the field that takes its place (with:) travel as one
     · the rest fades, all in ONE direction: "down" when something opens (new
       things arrive from above, old ones sink away), "up" on the way back
     · what fades travels with its neighbour (ride:), so nothing is run over
   What leaves is shown by a copy that can't be pressed or read out, gone at
   the end. A new run in the middle starts from what is on screen that moment.
   Fewer movements asked for, or a page out of sight: only the change.

   parts: [{ id, with, ride, box, text, wide, clip, drawer, solid }]
     box    meets its partner corner to corner, not letter to letter
     text   the letters grow or shrink to the partner's size
     wide   reaches the card's right side and stays there: it grows or
            narrows on its left instead of sliding out over the edge
     clip   its lower edge follows what moves away, or closes in on it
     drawer clip for something tall: it opens straight down, seen from the start
     solid  never needs a copy (long, and always there) */
window.TPGlide = (function(){
  "use strict";
  var MS = 460, SHIFT = 14, EASE = "cubic-bezier(.3,.05,.12,1)";
  var cur = null;

  function still(){
    try { return document.hidden || !Element.prototype.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    catch(e){ return true; }
  }
  // The point that has to meet its partner: where the first letter starts, on
  // the middle of its line. Everything else is held by its corner.
  function hold(p, node, cs, h){
    if (!p.with || p.box) return [0, 0];
    var n = parseFloat, top = n(cs.borderTopWidth) + n(cs.paddingTop), line = n(cs.lineHeight) || n(cs.fontSize) * 1.3;
    return [n(cs.borderLeftWidth) + n(cs.paddingLeft), node.tagName === "INPUT" ? h / 2 : top + line / 2];
  }
  // What a node looks like now, a movement under way included; null = not seen.
  function look(p, node){
    var r = node.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    var cs = getComputedStyle(node), s = cs.transform && cs.transform !== "none" ? new DOMMatrixReadOnly(cs.transform).a : 1;
    var a = hold(p, node, cs, r.height / s);
    return { x: r.left + window.scrollX + a[0] * s, y: r.top + window.scrollY + a[1] * s, a: a, s: s, w: r.width / s, h: r.height / s,
      o: parseFloat(cs.opacity), clip: cs.clipPath, fs: parseFloat(cs.fontSize), line: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3,
      says: p.solid ? "" : node.textContent + Array.prototype.map.call(node.querySelectorAll("img"), function(i){ return i.src; }).join() };
  }
  function copyOf(node, v){
    var c = node.cloneNode(true);
    [c].concat(Array.prototype.slice.call(c.querySelectorAll("*"))).forEach(function(e){ e.removeAttribute("id"); e.removeAttribute("for"); e.removeAttribute("name"); });
    c.setAttribute("aria-hidden", "true"); c.setAttribute("inert", ""); c.setAttribute("data-glide-copy", ""); c.setAttribute("data-of", node.id);
    c.style.cssText += ";position:absolute;left:0;top:0;right:auto;bottom:auto;margin:0;box-sizing:border-box;min-width:0;max-width:none;min-height:0;pointer-events:none;width:" + v.w + "px;height:" + v.h + "px;";
    return c;
  }
  // A copy goes where its original stands. If that place is closed now (a field's
  // wrapper), its wrappers are copied too, as names only (display:contents), so
  // the copy keeps its looks.
  function place(node, el){
    var host = el, out = node;
    while (!host.parentNode.getClientRects().length && host.parentNode !== document.body){
      host = host.parentNode;
      var s = host.cloneNode(false); s.removeAttribute("id"); s.classList.remove("hidden"); s.setAttribute("aria-hidden", "true"); s.setAttribute("data-glide-copy", "");
      s.style.cssText = "display:contents !important"; s.appendChild(out); out = s;
    }
    host.parentNode.insertBefore(out, host);
    return out;
  }
  function stop(){
    var c = cur; if (!c) return;
    cur = null; clearTimeout(c.timer);
    c.anims.forEach(function(a){ a.onfinish = null; a.cancel(); });
    c.placed.forEach(function(e){ e.remove(); });
    c.styled.forEach(function(e){ e.style.transformOrigin = ""; });
    c.box.style.position = c.box.style.overflow = c.wrap.style.minHeight = document.documentElement.style.overflowAnchor = "";
  }

  function run(o, change){
    if (still()){ stop(); return change(); }
    var parts = o.parts, box = o.box, wrap = o.wrap, was = {}, now = {}, by = {}, copies = {}, placed = [], anims = [], styled = [], dir = o.dir === "up" ? -SHIFT : SHIFT;
    var boxWas = box.getBoundingClientRect().height, wrapWas = wrap.getBoundingClientRect().height, old = cur ? cur.copies : {};
    var el = function(p){ return document.getElementById(p.id); };
    parts.forEach(function(p){
      by[p.id] = p;
      var node = el(p), v = look(p, node), c = old[p.id], g = c && c.isConnected && look(p, c);
      if (g && (!v || g.o > v.o)){ v = g; v.node = c; }
      if (!v) return;
      if (!v.node && !p.solid) v.node = copyOf(node, v);
      was[p.id] = v;
    });
    stop();
    // The page keeps its height while the change is made and measured, so the
    // browser never pulls the scroll along (nor "anchors" it to something).
    document.documentElement.style.overflowAnchor = "none";
    wrap.style.minHeight = wrapWas + "px";
    var out = change();
    var boxNow = box.getBoundingClientRect().height;
    parts.forEach(function(p){ var v = look(p, el(p)); if (v) now[p.id] = v; });

    var minus = function(a, b){ return [a.x - b.x, a.y - b.y]; };
    function way(id){  // how far this part travels, or whoever it rides with
      var p = by[id], q = p.with;
      if (was[id] && now[id]) return minus(now[id], was[id]);
      if (q && was[id] && now[q]) return minus(now[q], was[id]);
      if (q && now[id] && was[q]) return minus(now[id], was[q]);
      var d = p.ride ? way(p.ride) : [0, 0]; return p.drawer ? [0, d[1]] : d;
    }
    var moves = [], lay = function(p, node, base, from, to, fade, drawer){ moves.push({ p: p, node: node, base: base, from: from, to: to, fade: fade, drawer: drawer }); };
    function leave(p, a, to){
      copies[p.id] = a.node; placed.push(place(a.node, el(p)));
      lay(p, a.node, null, a, to, [[a.o, 0], [0, p.drawer ? .6 : .4], [0, 1]], p.clip && [a.clip === "none" ? "inset(0px -9px 0px -9px)" : a.clip, "inset(0px -9px 100% -9px)"]);
    }
    parts.forEach(function(p){
      var a = was[p.id], b = now[p.id], q = p.with, d;
      if (a && b){
        var wraps = !p.wide && Math.max(a.h, b.h) > 1.6 * a.line && Math.abs(a.w - b.w) > 1;
        if (p.solid || (a.says === b.says && !wraps && Math.abs(a.h - b.h) < 1)) lay(p, el(p), b, a, { x: b.x, y: b.y, s: 1 }, a.o < .99 && [[a.o, 0], [1, .7], [1, 1]], p.clip && a.clip !== "none" && [a.clip, "inset(0px -9px 0px -9px)"]);
        else {  // the same thing, worded or wrapped anew: one fades into the other on the way
          leave(p, a, { x: b.x, y: b.y, s: 1 });
          lay(p, el(p), b, { x: a.x, y: a.y, s: 1 }, { x: b.x, y: b.y, s: 1 }, [[0, 0], [0, .24], [1, .78], [1, 1]]);
        }
      } else if (a){
        if (q && now[q]) leave(p, a, { x: now[q].x, y: now[q].y, s: p.text ? now[q].fs / a.fs : 1 });
        else { d = way(p.id); leave(p, a, { x: a.x + d[0], y: a.y + d[1] + (p.clip ? 0 : dir), s: 1 }); }
      } else if (b){
        d = way(p.id);
        lay(p, el(p), b, q && was[q] ? { x: was[q].x, y: was[q].y, s: p.text ? was[q].fs / b.fs : 1 } : { x: b.x - d[0], y: b.y - d[1] - (p.clip ? 0 : dir), s: 1 },
          { x: b.x, y: b.y, s: 1 }, [[0, 0], [0, p.drawer ? .06 : q && was[q] ? .24 : .32], [1, p.drawer ? .7 : .82], [1, 1]], p.clip && ["inset(0px -9px 100% -9px)", "inset(0px -9px 0px -9px)"]);
      }
    });

    box.style.position = "relative"; box.style.overflow = "clip";
    moves.forEach(function(m){ if (!m.base) m.base = look(m.p, m.node) || m.from; });
    var opt = { duration: MS, easing: EASE };
    moves.forEach(function(m){
      var at = function(v){ return "translate(" + (v.x - m.base.x).toFixed(2) + "px," + (v.y - m.base.y).toFixed(2) + "px) scale(" + v.s.toFixed(4) + ")"; };
      var k = [{ transform: at(m.from) }, { transform: at(m.to) }];
      if (m.drawer){ k[0].clipPath = m.drawer[0]; k[1].clipPath = m.drawer[1]; }
      if (m.p.wide){ var home = m.node === copies[m.p.id] ? m.from.x : m.to.x; k[0].width = m.base.w + home - m.from.x + "px"; k[1].width = m.base.w + home - m.to.x + "px"; }
      if (k[0].transform !== k[1].transform || m.drawer || m.fade){
        m.node.style.transformOrigin = m.base.a[0] + "px " + m.base.a[1] + "px";
        styled.push(m.node);
        anims.push(m.node.animate(k, opt));
      }
      if (m.fade) anims.push(m.node.animate(m.fade.map(function(f){ return { opacity: f[0], offset: f[1] }; }), { duration: MS, easing: "linear" }));
    });
    // The card's lower edge goes with them. A page that grows has its full
    // height at once (a scroll to something new can reach it); one that
    // shrinks does so little by little, so the end is never pulled away.
    // Far below the screen in both states, nobody sees it: then the browser is
    // spared the work, which a slow phone feels.
    var top = box.getBoundingClientRect().top, seen = Math.min(boxWas, boxNow) + top < window.innerHeight * 1.6;
    if (seen && Math.abs(boxNow - boxWas) >= 1) anims.push(box.animate([{ height: boxWas + "px" }, { height: boxNow + "px" }], opt));
    wrap.style.minHeight = boxNow > boxWas && seen ? wrapWas + boxNow - boxWas + "px" : "";
    cur = { anims: anims, copies: copies, placed: placed, styled: styled, box: box, wrap: wrap, timer: setTimeout(stop, MS + 400) };
    var mine = cur; if (anims.length) anims[anims.length - 1].onfinish = function(){ if (cur === mine) stop(); }; else stop();
    return out;
  }
  return { run: run, stop: stop, still: still, busy: function(){ return !!cur; }, MS: MS };
})();
