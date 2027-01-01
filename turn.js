/* turn.js — "Your turn", for whoever is lost in the scenes (v2.526.0). One part for all games.
   The owner, 26 Dec 2026: "sometimes in impostor rounds, the site scrolls me down somewhere, but I just want to be free and watch the
   animations", and "Maybe if Im too invested watching the scenes, I can receive a reminder to do my duty".
   So no page moves by itself in a round. Instead one small button by the picture says what is asked, and a press on it goes there:
   - at once, when what is asked lies outside the screen;
   - at half of the time, when somebody hasn't touched it yet;
   - once more for the last ten seconds (the last third of a short night), clearer: what is asked glows, one soft sound, a short buzz on phones. Not where `quiet` is set:
     in a room full of people nothing may be heard that not everybody gets.
   Never while somebody is typing it. It goes as soon as the part is done. In a tab that isn't looked at, the tab's title says it.

   TPTurn.show({ key, ends, total, now, el, say, focus, typing, quiet, once, scene, before })
     key     the moment, the same for as long as the same thing is asked
     ends, total, now   as for TPTimer; without `ends` it only shows the way
     el      function: what is asked, on the page      focus   function: what gets the cursor (the clue's box)
     say     key of the words: "Your turn: write a clue"
     typing  function: true while it is being written, then nothing is said
     scene   function: the picture; the button stands on its lower edge. Without one: at the foot of the screen
     before  function: what a press does first (close the chat's sheet)
     once    only the one at half time, wherever on the page somebody is (a debate: talking is no duty)
   TPTurn.done()  it is done, or nothing is asked.
   Nothing here may ever be told a role: tests/check-v2-turn.js. */
(function(){
  "use strict";
  var o = null, b = null, stage = 0, touched = false, tick = 0, asked = false, title = "", lit = null, frame = 0;
  function t(k){ return RRG.t(k); }
  function doc(){ return document.documentElement; }
  function el(){ return o && o.el && o.el(); }
  function seen(e){ var r = e && e.getBoundingClientRect(); return r && (r.width || r.height) ? r : null; }
  /* the part of the screen where what is asked can be seen: under the picture that stays, or under the clock */
  function top(){ var s = seen(o.scene && o.scene()), e = seen(el()), foot = parseFloat(getComputedStyle(doc()).getPropertyValue("--tt-foot")) || 60; return s && e && s.right > e.left + 20 && s.top <= foot + 2 ? Math.max(foot, s.bottom) : foot; }
  function away(){ var r = seen(el()); if (!r) return 0; if (r.bottom < top() + 24) return -1; return r.top > window.innerHeight - 40 ? 1 : 0; }
  function left(){ return o.ends ? o.ends - (o.now || Date.now)() : Infinity; }
  function make(){
    b = document.createElement("button"); b.type = "button"; b.id = "tpTurn"; b.className = "tp-turn"; b.hidden = true;
    b.innerHTML = '<span class="tp-turn-say" role="status"></span><i class="tp-turn-to" aria-hidden="true"></i>';
    b.addEventListener("click", go); document.body.appendChild(b);
  }
  function go(){
    if (!o) return; var e; asked = true; if (o.before) o.before();
    e = el(); var r = seen(e); if (!r) return;
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (away() || r.top < top()) window.scrollBy({ top: r.top - top() - 12, behavior: still ? "instant" : "smooth" });   // a person asked for it
    glow(e, 2600); var f = o.focus && o.focus(); if (f) f.focus({ preventScroll: true });
    stage = Math.max(stage, 1); draw();
  }
  function glow(e, ms){ dark(); if (!e) return; lit = e; e.classList.add("tp-turn-here"); if (ms) setTimeout(function(){ if (lit === e && stage < 2) dark(); }, ms); }
  function dark(){ if (lit) lit.classList.remove("tp-turn-here"); lit = null; }
  function name(){
    var want = o && document.hidden && left() > 0;
    if (want && !title && document.title.charAt(0) !== "●"){ title = document.title; document.title = "● " + t(o.say); }
    else if (!want && title){ if (document.title.charAt(0) === "●") document.title = title; title = ""; }
  }
  function place(){
    if (!b || b.hidden || !o) return;
    var s = seen(o.scene && o.scene()), e = seen(el()), chat = document.querySelector(".sd-sheet.open"), w = b.offsetWidth, h = b.offsetHeight, on = s && s.bottom > 90 && s.top < window.innerHeight - 60;
    var x = on ? s.left + s.width / 2 : window.innerWidth / 2, low = .42, y = on ? Math.min(s.bottom - h * low, window.innerHeight - h - 10) : window.innerHeight - h - 18;
    /* it hangs over the picture's edge only as far as no heading stands there: on a phone it lay over "Talk it over" (Jan 2, 2027) */
    if (on){ var H = o.scene().parentElement, hs = H ? H.querySelectorAll("h1,h2,h3,h4,.imp-phase > *") : []; for (var i = 0; i < hs.length; i++){ var g = document.createRange(); g.selectNodeContents(hs[i]); var q = seen(g); if (q && q.top > s.bottom - h && q.top < y + h + 2 && q.left < x + w / 2 && q.right > x - w / 2) y = Math.max(s.top, q.top - h - 3); } }
    if (chat) y = Math.min(y, chat.getBoundingClientRect().top - h - 6);   // over somebody's chat it stands on the sheet's edge
    /* and never under the narrator's words: they lay over this button where it stands low (Jan 2, 2027) */
    var sub = document.querySelector(".imp-narrator:not([hidden])"), u = seen(sub); if (u && getComputedStyle(sub).opacity > .05 && u.left < x + w / 2 && u.right > x - w / 2 && u.top < y + h && u.bottom > y) y = Math.max(8, u.top - h - 6);
    b.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2))) + "px"; b.style.top = Math.round(y) + "px";
    b.dataset.to = !e ? "down" : e.left > x + w / 2 ? "right" : e.top + Math.min(e.height, 60) / 2 < y ? "up" : "down";
  }
  function draw(){
    if (!b) make(); if (!o){ b.hidden = true; dark(); return; }
    var typing = !!(o.typing && o.typing()), far = !o.once && away() !== 0, show = !typing && left() > 0 && !!seen(el()) && (far || (stage === 2 || (stage === 1 && !asked)));
    if (show){ var say = b.querySelector(".tp-turn-say"), text = t(o.say); if (say.textContent !== text) say.textContent = text; b.classList.toggle("is-last", stage === 2); }
    if (b.hidden === show){ b.hidden = !show; }
    if (typing) dark(); place();
  }
  function beat(){
    if (!o) return; var l = left(), typing = !!(o.typing && o.typing());
    if (stage < 1 && o.total && l <= o.total / 2 && l > 0 && !touched && !typing) stage = 1;
    if (stage < 2 && !o.once && o.ends && l <= Math.min(10000, (o.total || 40000) * .3) && l > 1500 && !typing && !(l <= 0)){
      stage = 2; asked = false; glow(el());
      if (!o.quiet && !document.hidden){ if (window.TPSfx) TPSfx.play("confirm"); if (window.matchMedia("(pointer: coarse)").matches && navigator.vibrate) try { navigator.vibrate(60); } catch(e){} }
    }
    name(); draw();
  }
  function hand(ev){ var e = el(); if (o && e && e.contains(ev.target)){ touched = true; draw(); } }
  ["pointerdown", "input", "keydown"].forEach(function(k){ window.addEventListener(k, hand, { capture: true, passive: true }); });
  ["scroll", "resize"].forEach(function(k){ window.addEventListener(k, function(){ if (!o || frame) return; frame = requestAnimationFrame(function(){ frame = 0; draw(); }); }, { passive: true }); });
  document.addEventListener("visibilitychange", function(){ name(); });
  window.TPTurn = {
    show: function(x){
      var fresh = !o || o.key !== x.key; o = x;
      if (fresh){ stage = 0; touched = asked = false; dark(); }
      if (!tick) tick = setInterval(beat, 500);
      if (fresh) requestAnimationFrame(function(){ requestAnimationFrame(beat); }); else draw();
    },
    done: function(){ if (!o) return; o = null; stage = 0; clearInterval(tick); tick = 0; name(); draw(); },
    /* for the checks */ state: function(){ return { on: !!o, stage: stage, shown: !!b && !b.hidden, key: o && o.key }; }
  };
})();
