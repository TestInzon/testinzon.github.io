/* glide.js · what changes within a page moves there, it doesn't jump.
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

   Two ways to use it:
   1. TPGlide.run(opts, change), for a card whose parts turn into others: the
      parts are named by hand (profile.html, Edit mode). See "parts" below.
   2. <main data-glide>, for everything else. The owner, 25 Dec 2026: "let's
      implement this smooth switch where we can and is appropriate", and then:
      "only consider it for ui that doesn't introduce layers on top". A press
      in there that opens, closes or swaps something IN the page: what is new
      opens like a drawer, what goes closes, and all below glides along. Found
      by itself, by comparing the page before the press and before it is next
      drawn. Whatever stands ON the page (position fixed or absolute: cards,
      menus, sheets) is never touched. TPGlide.say(line, words) and
      TPGlide.around(element, change) do the same for a change that comes later,
      such as "Saved." after the server's answer.
      Not for: a game while it is played, changes other players make, words
      being hidden or typed. data-glide="off" keeps a part inside out of it.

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
  var cur = null, inside = false, quiet = null;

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
    if (!quiet){ quiet = document.createElement("style"); quiet.textContent = "[data-glide-copy],[data-glide-copy] *{ animation:none !important; }"; document.head.appendChild(quiet); }   // a picture doesn't enter anew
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
    c.boxes.forEach(function(b){ b.style.position = b.style.overflow = ""; });
    if (c.wrap) c.wrap.style.minHeight = "";
    document.documentElement.style.overflowAnchor = "";
  }

  function run(o, change){
    if (still()){ stop(); return change(); }
    if (before){ letGo(before); before = null; }   // this one knows its parts by name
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
    inside = true; var out; try { out = change(); } finally { inside = false; }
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
    cur = { anims: anims, copies: copies, placed: placed, styled: styled, boxes: [box], wrap: wrap, timer: setTimeout(stop, MS + 400) };
    var mine = cur; if (anims.length) anims[anims.length - 1].onfinish = function(){ if (cur === mine) stop(); }; else stop();
    return out;
  }

  // ── 2. A page's own changes ──
  var OPEN = 300, CLOSE = 240, SOFT = "cubic-bezier(.22,.61,.21,1)", WHOLE = "inset(0px -9px 0px -9px)", SHUT = "inset(0px -9px 100% -9px)";
  var before = null;
  // Was the page scrolling by itself (smooth) when the press came? On a slow phone
  // it runs far on within one frame. That isn't "the page went elsewhere" (play()
  // lets go of such a page, and then all of the change jumped: v2.254.0).
  var rolled = -1e4;
  function rolls(){ rolled = performance.now(); }
  window.addEventListener("scroll", rolls, { passive: true });

  function rect(e){ var r = e.getBoundingClientRect(); return r.width < 1 || r.height < 1 ? null : { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height }; }
  // does it come in with a movement of its own?
  function enters(e){ return e.getAnimations().some(function(a){ var f = a.effect; return f && f.getTiming().iterations !== Infinity && f.getKeyframes().some(function(k){ return "opacity" in k || "transform" in k; }); }); }
  function words(e){ var t = ""; for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) t += n.data.trim(); return t; }
  // Everything that has a place on the page now, from the root down. It goes no
  // deeper than it has to, which a slow phone feels: not into what is closed, far
  // off the screen, on a layer, inside a button or a drawing (those are "shut").
  // kids = children, seen through wrappers that have no box of their own.
  function walk(root){
    var m = new Map(), lo = window.scrollY - window.innerHeight * .6, hi = window.scrollY + window.innerHeight * 1.6;
    function under(e, v, up){
      v.kids = [];
      for (var k = e.firstElementChild; k; k = k.nextElementSibling){
        if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(k.tagName) || k.hasAttribute("data-glide-copy")) continue;
        var n = rect(k);
        if (!n){ if (k.firstElementChild && !k.getClientRects().length && getComputedStyle(k).display === "contents"){ var w = { kids: [] }; under(k, w, up); v.kids.push.apply(v.kids, w.kids); continue; } n = {}; }
        n.up = up; v.kids.push(k); m.set(k, n);
        if (!n.w) continue;
        var c = getComputedStyle(k), pos = c.position;
        n.over = pos === "fixed" || pos === "absolute"; n.flat = c.display === "inline" || k.getAttribute("data-glide") === "off"; n.words = !!words(k);
        if (c.display === "inline" && k.textContent.trim()) v.words = true;   // words in a span can't be moved alone: their line goes
        if (!k.firstElementChild) n.says = k.textContent;
        if (cur){ if (c.opacity !== "1") n.o = +c.opacity; if (c.clipPath !== "none") n.clip = c.clipPath; }
        n.shut = n.over || n.flat || n.y > hi || n.y + n.h < lo || k.namespaceURI !== root.namespaceURI || k.tagName === "BUTTON" || k.tagName === "SELECT";
        if (!n.shut) under(k, n, k);
      }
    }
    var v = rect(root) || {}; m.set(root, v); under(root, v, root); return m;
  }
  function shotOf(root){
    var was = walk(root);
    if (cur && cur.gone) cur.gone.forEach(function(g, e){ if (g.isConnected && was.get(e) && !was.get(e).w){ var c = getComputedStyle(g); was.get(e).ghost = { o: +c.opacity, clip: c.clipPath }; } });
    // the page keeps its height till it is measured again, and nothing "anchors" the scroll
    var h = document.body.getBoundingClientRect().height, tall = document.body.style.minHeight, y = window.scrollY;
    document.documentElement.style.overflowAnchor = "none"; document.body.style.minHeight = h + "px";
    return { root: root, was: was, y: y, rolling: performance.now() - rolled < 250, tall: tall, foot: foot(root, was) };
  }
  // where the last thing that stands in the page's own flow ends
  function foot(root, at){ var y = 0; at.get(root).kids.forEach(function(k){ var v = at.get(k); if (v.w && !v.over) y = Math.max(y, v.y + v.h); }); return y; }
  function letGo(b){ document.body.style.minHeight = b.tall; document.documentElement.style.overflowAnchor = ""; }
  function play(b, area){
    var root = b.root, was = b.was, anims = [], placed = [], boxes = [], gone = new Map(), jobs = [], late = [], grew = 0;
    stop();
    if (!root.isConnected) return letGo(b);
    // soft.js scrolled so that the pressed button stays under the finger: what was seen is seen from there
    if (b.kept){ b.y += b.kept; was.forEach(function(v){ if (v.w) v.y += b.kept; }); }
    var now = walk(root), dirty = new Set();
    // the place itself is gone (a match begins, another step), or the page went elsewhere: nothing to
    // follow. (A page still gliding to its place is fine: all is measured from its top.)
    if (!now.get(root).w || !was.get(root).w || (area && !area.getClientRects().length) || Math.abs(window.scrollY - b.y) > window.innerHeight * (b.rolling ? 1 : .6)) return letGo(b);
    var ids = {}, near = function(m, up){ return up && m.has(up) && !m.get(up).shut; };
    was.forEach(function(v, e){ if (v.w && e.id && !e.isConnected) ids[e.id] = v; });
    now.forEach(function(n, e){ if (e.id && !was.has(e) && ids[e.id]){ was.set(e, ids[e.id]); ids[e.id].again = true; } });
    function soil(e){ for (; e && !dirty.has(e); e = now.get(e) && now.get(e).up){ dirty.add(e); if (e === root) break; } }
    now.forEach(function(n, e){ var a = was.get(e); if (!a && !near(was, n.up)) return; if (!a || !a.w !== !n.w || (n.w && (Math.abs(a.w - n.w) > 1 || Math.abs(a.h - n.h) > 1))) soil(e); });
    was.forEach(function(a, e){ if (a.w && !now.has(e) && near(now, a.up)) soil(a.up); });
    // what goes another way than the thing it stands in (a button that sticks to the screen's edge)
    now.forEach(function(n, e){ var a = was.get(e), u = n.up && now.get(n.up), v = n.up && was.get(n.up); if (a && a.w && n.w && u && u.w && v && v.w && !n.over && (Math.abs(a.y - n.y - v.y + u.y) > 1 || Math.abs(a.x - n.x - v.x + u.x) > 1)) soil(n.up); });
    if (!dirty.size) return letGo(b);
    grew = foot(root, now) - b.foot;
    var lo = window.scrollY - 160, hi = window.scrollY + window.innerHeight * 1.5,   // further down than up: a page may bring up what opened
      sight = function(v){ return v.w && v.y < hi && v.y + v.h > lo; };
    var over = function(e){ var v = now.get(e); return v.over || v.flat; };
    function shift(e, dx, dy, base){ if (Math.abs(dx - base[0]) > .5 || Math.abs(dy - base[1]) > .5) jobs.push([e, [{ transform: "translate(" + (dx - base[0]).toFixed(2) + "px," + (dy - base[1]).toFixed(2) + "px)" }, { transform: "none" }]]); }
    function edged(c){ return parseFloat(c.borderTopWidth) > 0 || c.backgroundImage !== "none" || !/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(c.backgroundColor); }
    function line(e){ return now.get(e).words || !e.children.length || e.matches("button,select,label"); }
    // a line of words that holds something which comes or goes: that part does open
    function opens(e, a){ var f = function(k){ var p = was.get(k), q = now.get(k); if (!p && a.shut) return false; return !(p && p.w) !== !(q && q.w) && !(p && p.over) && !(q && q.w && over(k)); }; return !e.matches("button,select") && ((a.kids || []).some(f) || (now.get(e).kids || []).some(f)); }
    // Cards that grow or shrink do so by their height, keeping their place in the
    // page. What stands in the middle of such a card moves with that, so the
    // starting places are measured with every card at its old height.
    var tall = new Map(), first = now;
    dirty.forEach(function(e){ var a = was.get(e), n = now.get(e); if (e === root || !a || !a.w || !n.w || Math.abs(a.h - n.h) <= 1 || (line(e) && !opens(e, a)) || over(e) || Math.min(a.y + a.h, n.y + n.h) > hi + 200) return;
      var c = getComputedStyle(e); if (!edged(c)) return; var mb = parseFloat(c.marginBottom) || 0; tall.set(e, [{ height: a.h + "px", marginBottom: mb + n.h - a.h + "px" }, { height: n.h + "px", marginBottom: mb + "px" }]); });
    if (tall.size){
      tall.forEach(function(k, e){ e.style.setProperty("height", k[0].height, "important"); e.style.setProperty("margin-bottom", k[0].marginBottom, "important"); });
      first = new Map(); now.forEach(function(n, e){ first.set(e, n.w && dirty.has(n.up) && e !== root ? rect(e) || {} : n); });
      tall.forEach(function(k, e){ e.style.removeProperty("height"); e.style.removeProperty("margin-bottom"); });
    }
    function visit(e, base){
      var a = was.get(e), n = now.get(e), z = first.get(e).w ? first.get(e) : n, dx = a.x - z.x, dy = a.y - z.y;
      if (e !== root && (!dirty.has(e) || a.shut || n.shut)){ if (sight(a) || sight(n)) shift(e, dx, dy, base); return; }
      var c = getComputedStyle(e), box = e !== root && edged(c);
      if (e !== root && line(e) && !opens(e, a)){ var mid = dx + (a.w - z.w) / 2, far = dx + a.w - z.w; if (Math.abs(mid) < Math.abs(dx)) dx = mid; if (Math.abs(far) < Math.abs(dx)) dx = far; shift(e, dx, dy, base); return; }   // a line of words: it goes along, its words are simply the new ones
      if (box || (e !== root && line(e))){
        shift(e, dx, dy, base); base = [dx, dy];
        if (tall.has(e)){ boxes.push(e); jobs.push([e, tall.get(e)]); }
      }
      // All of it drawn anew, in the same place: one fades into the other
      var had = (a.kids || []).filter(function(k){ var p = was.get(k); return p && p.w && !p.over; }), kids = n.kids || [], has = kids.filter(function(k){ return now.get(k).w && !over(k); });
      // (a list with as many items as before, such as the seats, is the same list:
      // each goes to its new place with what it says now)
      var kind = function(k){ return k.tagName + (k.classList[0] || ""); };
      // (and so is a shorter one whose rows say who they are: a friend, a seat)
      var who = function(k){ return k.tagName === "LI" ? "li" : Object.keys(k.dataset).map(function(x){ return k.dataset[x]; }).join(); };
      if (had.length && had.length === has.length && has.every(function(k, i){ return (!was.get(k) || !was.get(k).w) && !(now.get(had[i]) || {}).w && kind(k) === kind(had[i]) && (had.length > 2 && kind(k) === kind(has[0]) || who(k) && who(k) === who(had[i])); }))
        return has.forEach(function(k, i){ var p = was.get(had[i]), q = first.get(k).w ? first.get(k) : now.get(k); if (sight(p) || sight(q)) shift(k, p.x - q.x, p.y - q.y, base);
          // (a row that has a line more or less than before stands otherwise inside, so it can't just go along: one fades into the other)
          if (Math.abs(p.h - q.h) > 12 && k.textContent !== had[i].textContent && sight(p)){ late.push([e, had[i], base, null]); jobs.push([k, [{ opacity: 0, offset: 0 }, { opacity: 1, offset: .7 }, { opacity: 1, offset: 1 }], 1]); } });
      if (had.length && has.length && !has.some(function(k){ return was.get(k) && was.get(k).w; }) && !had.some(function(k){ return (now.get(k) || {}).w; })){
        var html = function(l){ return l.map(function(k){ return k.outerHTML; }).join(""); };
        if (html(had) === html(has)) return has.forEach(function(k, i){ var o = was.get(had[i]).o; if (o != null) jobs.push([k, [{ opacity: o }, { opacity: 1 }], 1]); });   // the same words again
        if (has.some(function(k){ return enters(k); })) return;   // a step that slides in by itself
        had.forEach(function(k){ if (sight(was.get(k))) late.push([e, k, base, null]); });
        has.forEach(function(k){ if (sight(now.get(k)) && !enters(k)){ jobs.push([k, [{ transform: "translate(0,0)" }, { transform: "none" }]]); jobs.push([k, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: .3 }, { opacity: 1, offset: .85 }, { opacity: 1, offset: 1 }], 1]); } });
        return;
      }
      // Down the children: "at" is the edge where something opens or closes
      var at = { was: a.y, now: n.y };
      kids.forEach(function(k){
        var p = was.get(k) || {}, q = now.get(k); if (!q || !q.w || over(k)) return;
        if (p.w){ visit(k, base); if (q.y + q.h > at.now){ at = { was: p.y + p.h, now: q.y + q.h }; } return; }
        if (!sight(q) || enters(k)) return;
        var row = q.y < at.now - 4 && at.now > n.y, g = p.ghost;
        jobs.push([k, row ? [{ transform: "none" }, { transform: "none" }] : [{ transform: "translateY(" + (at.was - (first.get(k).w ? first.get(k) : q).y - base[1]).toFixed(2) + "px)", clipPath: g && g.clip !== "none" ? g.clip : SHUT }, { transform: "none", clipPath: WHOLE }]]);
        jobs.push([k, [{ opacity: g ? g.o : 0, offset: 0 }, { opacity: g ? g.o : 0, offset: .08 }, { opacity: 1, offset: .75 }, { opacity: 1, offset: 1 }], 1]);
      });
      at = { was: a.y, now: n.y };
      (a.kids || []).forEach(function(k){
        var p = was.get(k), q = now.get(k) || {}; if (!p || !p.w) return;
        if (p.again) return;
        if (q.w){ if (p.y + p.h > at.was) at = { was: p.y + p.h, now: q.y + q.h }; return; }
        if (sight(p) && !p.over) late.push([e, k, base, p.y < at.was - 4 && at.was > a.y ? null : at.now]);
      });
    }
    // What is gone: its picture closes upwards to the edge "to", or only fades.
    // All pictures are put in first and measured together, so the page is laid out once.
    function leave(){
      late.forEach(function(l){
        var e = l[0], k = l[1], p = was.get(k), m = copyOf(k, p), A = [k].concat(Array.prototype.slice.call(k.querySelectorAll("*"))), B = [m].concat(Array.prototype.slice.call(m.querySelectorAll("*")));
        // words that were emptied in the same moment are put back in the picture
        A.forEach(function(x, i){ var v = was.get(x); if (v && v.says && !x.firstElementChild && x.textContent !== v.says) B[i].textContent = v.says; });
        m.classList.remove("hidden"); m.hidden = false; m.setAttribute("data-of", k.id || "");
        // the copy is placed from its own parent's corner: once that one moves it is the corner anyway
        if (getComputedStyle(e).position === "static" && boxes.indexOf(e) < 0){ boxes.push(e); l.pin = true; }
        l.m = m; l.p = p; placed.push(m); gone.set(k, m);
      });
      late.forEach(function(l){ if (l.pin) l[0].style.position = "relative"; l[0].appendChild(l.m); });
      late.forEach(function(l){ l.none = getComputedStyle(l.m).display === "none"; });
      late.forEach(function(l){ if (l.none) l.m.style.setProperty("display", "block", "important"); });
      late.forEach(function(l){
        // cut out of the page, the space above its first child no longer runs into its own
        var c1 = l.m.firstElementChild, k1 = l.p.kids && l.p.kids[0] && was.get(l.p.kids[0]), n1 = c1 && k1 && k1.w && rect(c1), r = l.r = rect(l.m) || l.p;
        var pad = n1 ? n1.y - r.y - (k1.y - l.p.y) : 0; if (pad > 1) l.pad = parseFloat(getComputedStyle(c1).marginTop) - pad;
      });
      late.forEach(function(l){
        var e = l[0], base = l[2], to = l[3], p = l.p, r = l.r, m = l.m; if (l.pad != null) m.firstElementChild.style.marginTop = l.pad + "px";
        var z = first.get(e).w ? first.get(e) : now.get(e), x = p.x - r.x - (z.x - now.get(e).x) - base[0], y = p.y - r.y - (z.y - now.get(e).y) - base[1], here = "translate(" + x + "px," + y + "px)";
        m.style.transform = here;
        jobs.push([m, to === null ? [{ transform: here }, { transform: here }] : [{ transform: here, clipPath: p.clip || WHOLE }, { transform: "translate(" + x + "px," + (to - r.y) + "px)", clipPath: SHUT }]]);
        jobs.push([m, [{ opacity: p.o == null ? 1 : p.o, offset: 0 }, { opacity: 0, offset: to === null ? .38 : .62 }, { opacity: 0, offset: 1 }], 1]);
      });
    }
    visit(root, [0, 0]); leave();
    if (!jobs.length) return letGo(b);
    var ms = grew < 0 ? CLOSE : OPEN;
    tall.forEach(function(k, x){ x.style.overflow = "clip"; });
    jobs.forEach(function(j){ anims.push(j[0].animate(j[1], { duration: ms, easing: j[2] ? "linear" : SOFT })); });
    // a page that got shorter lets go of its height along the way
    var held = parseFloat(document.body.style.minHeight);
    if (grew < -1) anims.push(document.body.animate([{ minHeight: held + "px" }, { minHeight: held + grew + "px" }], { duration: ms, easing: SOFT }));
    document.body.style.minHeight = b.tall;
    cur = { anims: anims, copies: {}, placed: placed, styled: [], boxes: boxes, wrap: null, gone: gone, timer: setTimeout(stop, ms + 400) };
    var mine = cur; anims[anims.length - 1].onfinish = function(){ if (cur === mine) stop(); };
  }
  // data-glide="#wider": presses in here also move what stands around it, up to #wider
  function rootOf(area){ var v = area && area.getAttribute("data-glide"); return !area || v === "off" ? null : v ? area.closest(v) : area; }
  function around(node, change){
    var area = node && node.closest && node.closest("[data-glide]"), root = rootOf(area);
    if (!root || still() || before || inside) return change();
    var b = shotOf(root), out;
    try { out = change(); } finally { play(b, area); }
    return out;
  }
  function say(line, msg){ if (line && line.textContent !== (msg || "")) around(line, function(){ line.textContent = msg || ""; }); }
  // A press: looked at before anything answers it, and again just before the
  // page is next drawn, so the half-way state is never seen.
  function pressed(ev){
    var t = ev.target, area = t && t.closest && t.closest("[data-glide]"), root = rootOf(area);
    if (before || !root || still()) return;
    for (var k = t; k && k !== area; k = k.parentElement){ var p = getComputedStyle(k).position; if (p === "fixed" || p === "absolute" && k.matches("[role=menu],[role=dialog],[class*=pop],[class*=menu]")) return; }   // on a layer
    if (!t.closest("button,a,input,select,label,summary,[role=button],[role=switch]")) return;
    var b = before = shotOf(root);
    requestAnimationFrame(function(){ if (before !== b) return; before = null; play(b, area); });
  }
  document.addEventListener("click", pressed, true);
  document.addEventListener("change", pressed, true);

  return { run: run, stop: stop, still: still, around: around, say: say, rolls: rolls, busy: function(){ return !!cur; }, kept: function(d){ if (before) before.kept = d; }, MS: MS, OPEN: OPEN };
})();
