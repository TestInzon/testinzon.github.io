/* soft.js · two small movements that every page shares, and phone's back.
   ─────────────────────────────────────────────────────────────────────
   1. The chosen side slides. The owner, 25 Dec 2026: "transitioning from
      "Timed rounds" to "Whole passage" can be a smoother transition rather than
      instant". Works for every frame with the class "tp-seg" (selector.css) by
      itself, whoever or whatever changes the choice: the page only moves .active
      or .on, as before, and the choice counts from that moment. For a quarter of
      a second a picture of the frame, drawn as if every side were chosen, lies
      over it and shows through a hole of the pill's size that slides across. So
      a label changes colour exactly where the pill is. A new choice on the way
      starts from where the pill is then.
   2. What opens on top of a page (a sheet, card, menu) fades and rises a little
      in motion.css. Here only what CSS can't do: gone(), for something that is
      taken out of the page; fill(), when an open sheet gets another card.
   3. A phone's back button closes the sheet that is open, not the page, in
      browsers that can tell us (CloseWatcher: Chrome, Brave, Edge, Samsung).
   4. With a window open over the whole page the page's own endless movement rests
      (html.is-veiled: the dots, the shine on the pills). Behind the blur nobody sees
      it, but each move made the browser blur the whole screen anew, and everything in
      the window stuttered, a hover colour first (the owner, 26 Dec 2026, on Reviews).
      A new window over the whole page: its class goes into VEIL.
   5. Pressed or by the keyboard: html.by-hand. A list to pick from (select) counts for the browser as something one types in, so its
      frame for the keyboard stayed after a press too. With this the sheets can tell (the owner, 26 Dec 2026, on a frame that stayed).
   Fewer movements asked for, or a page out of sight: only the change. */
window.TPSoft = (function(){
  "use strict";
  var MS = 260, SOFT = "cubic-bezier(.22,.61,.21,1)", known = new WeakMap();
  function still(){ try { return document.hidden || !Element.prototype.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return true; } }
  function on(b){ return b.classList.contains("active") || b.classList.contains("on"); }
  function sides(seg){ return Array.prototype.filter.call(seg.children, function(b){ return b.tagName === "BUTTON"; }); }
  function chosen(seg){ return sides(seg).filter(on)[0] || null; }
  // Which frame it is: its id and what its sides stand for, never how many there are or where it stands. "How many verses" and "Version"
  // have three sides each, one above the other; by place, a page drawn anew handed the pill to the wrong one, and a choice nobody had
  // touched slid there and back (the owner, 28 Dec 2026: "the above options to twitch their selection"; tests/twitch.mjs).
  function side(b){ var d = b.dataset, k = Object.keys(d).filter(function(n){ return !/^(i18n|hint)/.test(n); }).sort(); return b.id || k.map(function(n){ return n + "=" + d[n]; }).join() || b.textContent; }
  function who(seg){ return seg.id + "|" + sides(seg).map(side).join("|"); }
  function twin(name, box, far, fresh){   // the same frame, drawn anew: of two alike (the language in the panel and in Settings) the nearest
    var near = function(e){ var q = e.getBoundingClientRect(); return q.width && Math.abs(q.left - box.left) < far && Math.abs(q.top - box.top) < 160 ? Math.abs(q.top - box.top) + Math.abs(q.left - box.left) : Infinity; };
    return Array.prototype.filter.call(document.querySelectorAll(".tp-seg"), function(e){ return !(fresh && known.has(e)) && !e.closest("[data-glide-copy]") && near(e) < Infinity && who(e) === name; }).sort(function(a, b){ return near(a) - near(b); })[0];
  }
  // the pill's hole, measured from the frame's inside
  function hole(seg, b){
    var s = seg.getBoundingClientRect(), r = b.getBoundingClientRect(), x = r.left - s.left - seg.clientLeft, y = r.top - s.top - seg.clientTop;
    return "inset(" + [y, seg.clientWidth - x - r.width, seg.clientHeight - y - r.height, x].map(function(n){ return n.toFixed(2) + "px"; }).join(" ") + " round " + getComputedStyle(b).borderTopLeftRadius + ")";
  }
  // One clock for every pill. A page that changes its colours or all its words in the same moment draws nothing
  // for a while; a movement on the wall clock would be over by then (the owner, 25 Dec 2026: "maybe apply the
  // sliding to the light dark auto selector. to the EN to KR language selector": they did slide, unseen). So the
  // pill goes on by what has been drawn: a late picture takes it one step further, not to the end.
  var STEP = 22, live = [], clock = 0;
  function tick(now){
    clock = 0;
    live.slice().forEach(function(st){
      if (!st.seg.isConnected) return moved(st);
      st.t += st.now ? Math.min(STEP, now - st.now) : 0; st.now = now;
      if (st.t >= st.ms) return end(st);
      st.anims.forEach(function(a){ a.currentTime = st.t; }); if (st.over.isConnected) st.hole = getComputedStyle(st.over).clipPath;
    });
    if (live.length) go();
  }
  function go(){ if (!clock) clock = requestAnimationFrame(tick); }
  // drawn anew on the way (the panel, when the account answers): the new frame takes the pill over where it is
  function moved(st){
    var at = st.hole, left = st.ms - st.t, name = who(st.seg), box = st.box; end(st);
    var t = twin(name, box, 40);
    if (t && chosen(t) && !still()) slide(watch(t, true), null, chosen(t), at, Math.max(120, left));
  }
  function end(st){ if (!st.over) return; clearTimeout(st.timer); live = live.filter(function(x){ return x !== st; }); st.anims.forEach(function(a){ a.cancel(); }); st.over.remove(); if (st.lip) st.lip.remove(); st.over = st.lip = null; st.seg.style.position = ""; if (st.t >= st.ms) st.held = null; }
  // Something big that belongs to the choice (all words of the page, another language) waits until the pill is there,
  // so the press answers at once. The last choice counts; nothing to slide, nothing to wait for.
  var later = null;
  function after(which, change){
    var seen = !still() && Array.prototype.some.call(document.querySelectorAll(which), function(e){ return e.getClientRects().length; });
    if (!seen){ later = null; return change(); }
    var first = !later, from = performance.now(); later = change; if (!first) return;
    requestAnimationFrame(function wait(){ if (later && live.length && performance.now() - from < 1500) return requestAnimationFrame(wait); var f = later; later = null; if (f) f(); });
  }
  function slide(st, from, to, at, ms){
    var seg = st.seg, start = at || (st.over ? (st.over.isConnected ? getComputedStyle(st.over).clipPath : st.hole) : hole(seg, from)), all = sides(seg);
    end(st);
    var ink = "var(--seg-on-ink)", off = "var(--seg-ink)", over = document.createElement("span");
    over.setAttribute("aria-hidden", "true"); over.setAttribute("data-glide-copy", ""); over.className = "tp-seg-pill";
    over.style.cssText = "position:absolute;inset:0;pointer-events:none;background:var(--seg-on)";   // by name: light and dark change on the way
    all.forEach(function(b){
      var c = getComputedStyle(b), t = document.createElement("span"); t.innerHTML = b.innerHTML;
      Array.prototype.forEach.call(t.querySelectorAll("[id]"), function(e){ e.removeAttribute("id"); });
      // the computed size, not offsetWidth: rounded down by half a pixel, a word broke onto a second line on the way
      t.style.cssText = "position:absolute;display:flex;align-items:center;justify-content:center;box-sizing:border-box;margin:0;left:" + (b.offsetLeft - (seg.offsetParent === b.offsetParent ? seg.offsetLeft + seg.clientLeft : 0)) + "px;top:" + (b.offsetTop - (seg.offsetParent === b.offsetParent ? seg.offsetTop + seg.clientTop : 0)) + "px;width:" + c.width + ";height:" + c.height + ";color:" + ink + ";";
      ["font", "letterSpacing", "textAlign", "textTransform", "whiteSpace", "wordBreak", "padding", "gap", "opacity"].forEach(function(k){ t.style[k] = c[k]; });
      over.appendChild(t);
    });
    var goal = hole(seg, to), o = { duration: ms || MS, easing: SOFT, fill: "forwards" };
    // its edge, the same shape a little lower, goes the same way: the edge of the chosen side itself stood at the goal at once while the pill was still on its way (the owner, 30 Dec 2026)
    var lift = parseFloat(getComputedStyle(seg).getPropertyValue("--seg-lift")) || 0, lip = null; if (lift){ lip = document.createElement("span"); lip.setAttribute("aria-hidden", "true"); lip.setAttribute("data-glide-copy", ""); lip.className = "tp-seg-lip"; lip.style.cssText = "position:absolute;inset:0;pointer-events:none;background:var(--seg-lip);transform:translateY(" + lift + "px)"; }
    seg.style.position = "relative"; if (lip) seg.appendChild(lip); seg.appendChild(over); st.over = over; st.lip = lip;
    // Under the picture nothing is chosen yet. Only what the pill leaves and reaches (and, on a quick second press, what it was still leaving):
    // held plain, any other side lost its hover colour under the mouse and got it back at a stroke when the pill had arrived.
    var plain = { backgroundColor: "transparent", color: off, boxShadow: "none" }, held = [from, to].concat(st.held || []).filter(function(b, i, l){ return b && l.indexOf(b) === i; }); st.held = held;
    st.anims = held.map(function(b){ return b.animate([plain, plain], o); });
    [over, lip].forEach(function(e){ if (e) st.anims.push(e.animate([{ clipPath: start }, { clipPath: goal }], o)); }); st.anims.forEach(function(a){ a.pause(); a.currentTime = 0; });
    st.ms = o.duration; st.t = 0; st.now = 0; st.box = seg.getBoundingClientRect(); st.hole = start; live.push(st); go();
    st.timer = setTimeout(function(){ end(st); }, 2500);   // a page out of sight draws nothing
  }
  function watch(seg, seen){
    var st = known.get(seg); if (st){ if (seen) st.seen = true; return st; }
    st = { seg: seg, last: chosen(seg), at: sides(seg).indexOf(chosen(seg)), who: who(seg), seen: !!seen, over: null, anims: [] }; known.set(seg, st);
    new MutationObserver(function(){
      var was = st.last, now = chosen(seg), all = sides(seg), i = all.indexOf(now), old = st.at, same = st.who; if (now === was) return;
      st.last = now; st.at = i; st.who = who(seg);
      if (was && !was.isConnected && same === st.who){ if (i === old) return st.over ? slide(st, null, now, st.hole, Math.max(120, st.ms - st.t)) : undefined; was = all[old]; }   // its sides were written anew (My house's tabs)
      if (!now || !was || !st.seen || !was.isConnected || !seg.getClientRects().length || still()) return end(st);
      slide(st, was, now);
    }).observe(seg, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    // only what somebody could see slides: not a choice restored while the page opens
    if (window.IntersectionObserver) new IntersectionObserver(function(l){ st.seen = l[l.length - 1].isIntersecting; }).observe(seg); else st.seen = true;
    return st;
  }
  function all(){ Array.prototype.forEach.call(document.querySelectorAll(".tp-seg"), function(s){ watch(s); }); }
  // A frame drawn after the page opened is watched from the first touch. One that is
  // drawn anew by the very press (the study plan): its pill comes from the old place.
  document.addEventListener("pointerdown", function(ev){ var s = ev.target && ev.target.closest && ev.target.closest(".tp-seg"); if (s) watch(s, true); }, true);
  document.addEventListener("click", function(ev){
    var s = ev.target && ev.target.closest && ev.target.closest(".tp-seg"); if (!s) return;
    var st = watch(s, true), i = sides(s).indexOf(chosen(s)), r = s.getBoundingClientRect(), name = who(s);
    requestAnimationFrame(function(){
      if (s.isConnected || still()) return;
      var t = twin(name, r, 40, true);
      if (!t) return;
      var t2 = watch(t, true), now = chosen(t), was = sides(t)[i]; if (now && was && now !== was) slide(t2, was, now);
    });
  }, true);

  // ── what somebody touches stays under the finger ──
  // Near the foot of a page, a choice that needs fewer settings makes the page
  // shorter, and the browser then pulls everything down, the pressed button too.
  // So the room below stays until it is scrolled out of sight.
  var room = 0;
  function spare(px){ room = Math.max(0, Math.ceil(px)); document.body.style.paddingBottom = ""; if (room) document.body.style.paddingBottom = (parseFloat(getComputedStyle(document.body).paddingBottom) || 0) + room + "px"; }
  // the page's own height, without the room and without what glide.js holds up during a press
  function foot(){ var b = document.body.style, tall = b.minHeight; b.minHeight = ""; var h = document.documentElement.scrollHeight - room; b.minHeight = tall; return h; }
  window.addEventListener("click", function(ev){
    var s = ev.target && ev.target.closest && ev.target.closest(".tp-seg"); if (!s || !s.getClientRects().length) return;
    var top = window.scrollY, y = s.getBoundingClientRect().top;
    requestAnimationFrame(function(){   // before glide.js looks at the page again, and before the browser pulls
      if (!s.isConnected) return;
      // a line above it that became shorter or longer moves it too
      var to = Math.max(0, s.getBoundingClientRect().top + window.scrollY - y), need = to + window.innerHeight - foot();
      if (Math.abs(to - top) < 1) to = top;
      if (need > 0 || room) spare(need);
      if (window.scrollY !== to) window.scrollTo({ top: to, behavior: "instant" });
      if (window.scrollY !== top && window.TPGlide) window.TPGlide.kept(window.scrollY - top);
    });
  }, true);
  window.addEventListener("scroll", function(){ if (room && !(window.TPGlide && window.TPGlide.busy())){ var need = window.scrollY + window.innerHeight - foot(); if (need < room) spare(need); } }, { passive: true });
  var touched = null, at = 0;
  document.addEventListener("pointerdown", function(ev){ touched = ev.target; at = Infinity; }, true);
  ["pointerup", "pointercancel"].forEach(function(n){ document.addEventListener(n, function(){ at = Date.now(); }, true); });
  function held(){
    var f = document.activeElement; if (f && f.matches && f.matches("input:not([type=checkbox]),textarea,select")) return f;
    return touched && touched.isConnected && Date.now() - at < 900 ? touched : null;
  }
  // A change that somebody else made (the host in a lobby): it moves as gently as
  // your own, unless that would carry off what you have under your finger or type in.
  // Then it is made at once and the page follows, so that thing stays where it is.
  function steady(node, change){
    var h = held(), r = h && h.getBoundingClientRect(), y = r && r.top > 0 && r.top < window.innerHeight ? r.top : null;
    if (y !== null && node && node.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING){ change(); var d = h.getBoundingClientRect().top - y; if (Math.abs(d) > .5) window.scrollBy({ top: d, behavior: "instant" }); return; }
    if (window.TPGlide) window.TPGlide.around(node, change); else change();
  }

  // ── what opens on top ──
  function gone(el){
    if (!el || still() || !el.getClientRects().length) return;
    var r = el.getBoundingClientRect(), c = el.cloneNode(true);
    [c].concat(Array.prototype.slice.call(c.querySelectorAll("*"))).forEach(function(e){ e.removeAttribute("id"); });
    c.setAttribute("aria-hidden", "true"); c.setAttribute("inert", ""); c.setAttribute("data-glide-copy", "");
    c.style.cssText += ";position:fixed;margin:0;right:auto;bottom:auto;box-sizing:border-box;pointer-events:none;animation:none;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px;";
    document.body.appendChild(c);
    var a = c.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-4px)" }], { duration: 160, easing: "ease-in" }), out = function(){ c.remove(); };
    a.onfinish = out; setTimeout(out, 500);
  }
  // A sheet that is open and gets another card (the text has arrived, the next
  // verse): the card stays where it is, opens to its new height, and what is on
  // it fades in. A sheet that is still shut just gets its card.
  function fill(el, html){
    var old = el.firstElementChild, open = el.isConnected && !el.classList.contains("hidden") && old && old.getClientRects().length && el.__tpUp;
    if (!open){
      var shut = !old || !old.getClientRects().length || el.classList.contains("hidden");
      el.classList.remove("is-in"); el.innerHTML = html;
      if (shut) el.__tpUp = false;
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.__tpUp = !el.classList.contains("hidden"); }); });
      return;
    }
    var was = old.offsetHeight, y = getComputedStyle(old).transform;
    el.classList.add("is-in"); el.innerHTML = html;
    var card = el.firstElementChild; if (!card || still()) return;
    var h = card.offsetHeight, o = { duration: MS, easing: SOFT };
    if (y !== "none") card.animate([{ transform: y }, { transform: "none" }], o);
    Array.prototype.forEach.call(card.children, function(k, i){   // what says the same as before stays as it is
      var p = old.children[i]; if (p && p.tagName === k.tagName && p.className === k.className && p.textContent === k.textContent) return;
      k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MS, easing: "ease-out" });
    });
    if (Math.abs(h - was) < 2) return;
    card.style.overflow = "clip";
    var a = card.animate([{ height: was + "px", minHeight: 0, boxSizing: "border-box" }, { height: h + "px", minHeight: 0, boxSizing: "border-box" }], o);
    a.onfinish = a.oncancel = function(){ card.style.overflow = ""; };
  }

  // ── a phone's back ──
  var BACK = [["#ownSheet", ".ol-x"], ["#hostSheet", ".hm-x"], ["#characterSheet", ".cp-x"], ["#handbookSheet", ".hb-x"], ["#peekOverlay", "#peekCloseBtn"], [".rv-sheet", ".rv-close"], ["#gameCard", "#tcClose"], ["#friendProfileModal", "#fpClose"], ["#flSheet", "#flClose"], ["#cheerSheet", "#cheerX"], ["#sdSheet", "#sheetCloseBtn"], ["#impSheet", "#impSheetCloseBtn"], ["#lvInvitePop", "#lvInviteClose"]];
  function back(el, btn){
    if (!window.CloseWatcher || el.__tpBack) return; el.__tpBack = true;
    var w = null, open = function(){ return el.isConnected && !el.hidden && !el.classList.contains("hidden"); };
    var look = function(){
      if (open() && !w) try { w = new CloseWatcher(); w.onclose = function(){ w = null; var b = open() && el.querySelector(btn); if (b) b.click(); setTimeout(look, 0); }; } catch(e){ w = null; }
      else if (!open() && w){ var x = w; w = null; x.onclose = null; x.destroy(); }
    };
    new MutationObserver(look).observe(el, { attributes: true, attributeFilter: ["hidden", "class"] }); look();
  }
  function backs(){ BACK.forEach(function(b){ Array.prototype.forEach.call(document.querySelectorAll(b[0]), function(e){ back(e, b[1]); }); }); }
  // ── what moves behind a window rests ──
  var VEIL = ".tc-backdrop, .peek-overlay, .rv-sheet, .cp-sheet, .hb-sheet, .still-ask, .bdv, .pc-veil", veils = [];
  function veiled(){
    veils = veils.filter(function(e){ return e.isConnected; });
    var on = veils.some(function(e){ return !e.hidden && !e.classList.contains("hidden") && (!e.classList.contains("tc-backdrop") || e.classList.contains("show")); });
    document.documentElement.classList.toggle("is-veiled", on); if (on && window.TPRest) TPRest.hush();      // the shine that is on its way
  }
  var veilEye = null;
  function lookVeils(){ if (!veilEye) veilEye = new MutationObserver(veiled); Array.prototype.forEach.call(document.querySelectorAll(VEIL), function(e){ if (veils.indexOf(e) < 0){ veils.push(e); veilEye.observe(e, { attributes: true, attributeFilter: ["hidden", "class"] }); } }); veiled(); }
  // ── pressed, or by the keyboard ──
  function byHand(yes){ return function(e){ if (yes || !/^(Shift|Control|Alt|Meta)$/.test(e.key)) document.documentElement.classList.toggle("by-hand", yes); }; }
  window.addEventListener("pointerdown", byHand(true), { capture: true, passive: true }); window.addEventListener("keydown", byHand(false), { capture: true, passive: true });
  // ── a list that goes on says so ── (app.css, .goes-on)
  var LONG = ".sd-rail-players, .imp-quick";
  function goesOn(e){ e.classList.toggle("goes-on", e.scrollHeight - e.clientHeight - e.scrollTop > 6 && /auto|scroll/.test(getComputedStyle(e).overflowY)); }
  function lists(){ Array.prototype.forEach.call(document.querySelectorAll(LONG), function(e){
    var due = 0, look = function(){ if (!due) due = requestAnimationFrame(function(){ due = 0; goesOn(e); }); };
    e.addEventListener("scroll", look, { passive: true }); if (window.ResizeObserver) new ResizeObserver(look).observe(e); new MutationObserver(look).observe(e, { childList: true, subtree: true });
  }); }
  function start(){ all(); backs(); lookVeils(); lists(); new MutationObserver(function(){ backs(); lookVeils(); }).observe(document.body, { childList: true }); }   // cards made when first needed
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  return { MS: MS, after: after, gone: gone, fill: fill, steady: steady, watch: watch };
})();
