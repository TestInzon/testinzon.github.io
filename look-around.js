/* look-around.js — v2.556.0 · a good look round the garage, with nothing else in the way.
   The owner, 26 Dec 2026: "I realise having like a way to look at the room more would be nice!"
   One button in the picture (an eye). Everything else on the page steps aside; a finger or the mouse turns the view, a pinch or the
   wheel comes closer to what is under it, a tap on the character gets an answer. One small button, Escape or Back bring all of it
   back as it was. The same on Home, in My house and in a friend's garage. What the eye may see is house3d.js's business (H.wander).
     TPLookRound({ view, host, own, h3, size, after })   view: the room's element; host: where the button stands (else in view); h3(): its 3D, or
                                      null; size(free): measure again, with free the whole window; after: they came back
     own: their own garage. There they can also walk about in it, in the eyes of their character (walk3d.js; the owner, 26 Dec 2026: "can even go
     in the POV of the avatar and move around. For people viewing another person profile just the regular look around")
     .paint()   the button's words and place: after a change of language or size */
(function(){
  "use strict";
  var root = document.documentElement;
  window.TPLookRound = function(o){
    if (!o.view) return { paint: function(){}, on: function(){ return false; }, start: function(){}, stop: function(){}, used: function(){} };
    var view = o.view, on = false, hid = [], back = null, pushed = false, timer = 0, go = document.createElement("button"), bar = document.createElement("div");
    go.type = "button"; go.className = "look-go"; go.hidden = true; bar.className = "look-bar"; bar.hidden = true;
    bar.innerHTML = '<p class="look-how" role="status"></p><div class="look-row"><button type="button" class="look-walk" hidden></button><button type="button" class="look-done"></button></div>'; var how = bar.firstChild, done = bar.querySelector(".look-done"), step = bar.querySelector(".look-walk"), pad = document.createElement("div"), feet = false, busy = false, late = false, keys = {}, lids = document.createElement("div");
    lids.className = "walk-lids"; lids.hidden = true; lids.innerHTML = "<i></i><i></i>"; lids.setAttribute("aria-hidden", "true");    pad.className = "walk-pad"; pad.hidden = true; pad.innerHTML = "<i></i>"; pad.setAttribute("role", "img"); (o.host || view).appendChild(go); view.appendChild(bar); view.appendChild(pad); view.appendChild(lids);
    function paint(){
      var g = RRG.ic("eye") + "<span>" + escapeHTML(RRG.t("look.go")) + "</span>", d = RRG.ic("x") + "<span>" + escapeHTML(RRG.t("look.done")) + "</span>";
      if (go._h !== g){ go._h = g; go.innerHTML = g; go.setAttribute("aria-label", RRG.t("look.go")); go.title = RRG.t("look.go"); } if (done._h !== d){ done._h = d; done.innerHTML = d; }
      var w = RRG.ic(feet ? "eye" : "walk") + "<span>" + escapeHTML(RRG.t(feet ? "look.go" : "look.walk")) + "</span>"; if (step._h !== w){ step._h = w; step.innerHTML = w; } pad.setAttribute("aria-label", RRG.t("look.pad"));
      bar.classList.toggle("walks", on && feet); var h = o.h3(); go.hidden = on || !h; step.hidden = !(o.own && h && h.wander.walks()); pad.hidden = !(on && feet && touchy());
    }
    // everything on the page but the way down to the room; not to be pressed or read while it is away
    function clear(){
      for (var n = view; n && n !== document.body; n = n.parentNode) [].forEach.call(n.parentNode.children, function(e){ if (e !== n && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(e.tagName) && !e.contains(view)) away(e); });
      [].forEach.call(view.children, function(e){ if (e !== bar && e !== pad && e !== lids && !/^(CANVAS|IMG)$/.test(e.tagName)) away(e); });
    }
    function away(e){ hid.push([e, e.inert]); e.classList.add("look-away"); e.inert = true; }
    function touchy(){ return !!(window.matchMedia && matchMedia("(any-pointer: coarse)").matches); }
    function hint(key, a, b){ var told = 0; try { told = +localStorage.getItem(key) || 0; localStorage.setItem(key, told + 1); } catch(e){} said(told < 2 ? RRG.t(matchMedia("(pointer: coarse)").matches ? a : b) : ""); }
    // into the character's eyes and out again; the room stays, only the way of looking changes
    function walk(yes){ var h = o.h3(); if (!h || feet === yes || busy) return; busy = true; said(""); if (yes) TPSfx.preload(["walk", "walkOut"]); blink(function(){ return h.wander.walk(yes); }, function(){ busy = false; feet = yes; keys = {}; paint(); if (late){ late = false; stop(true); return; } if (yes) hint("tp_walked", "look.walkTouch", "look.walkMouse"); }); }
    // the eyes close and open again, and it is somebody else who looks: no flight through the furniture, and nobody waits while the room is measured
    function blink(then, open){
      if (matchMedia("(prefers-reduced-motion: reduce)").matches){ Promise.resolve(then()).then(open, open); return; }
      lids.hidden = false; void lids.offsetWidth; lids.classList.add("shut");
      setTimeout(function(){ Promise.resolve(then()).catch(function(){}).then(function(){ requestAnimationFrame(function(){ requestAnimationFrame(function(){ open(); lids.classList.remove("shut"); setTimeout(function(){ if (!lids.classList.contains("shut")) lids.hidden = true; }, 420); }); }); }); }, 230);
    }
    function push(){ var h = o.h3(), f = h && h.wander.legs; if (f && feet && !busy) f.push((keys.d ? 1 : 0) - (keys.a ? 1 : 0) + (keys.x || 0), (keys.w ? 1 : 0) - (keys.s ? 1 : 0) + (keys.y || 0), (keys.r ? 1 : 0) - (keys.l ? 1 : 0)); }
    function said(x){ how.textContent = x; how.classList.toggle("on", !!x); clearTimeout(timer); if (x) timer = setTimeout(function(){ how.classList.remove("on"); }, 6000); }
    function start(){
      var h = o.h3(); if (on || !h) return; on = true; back = document.activeElement; 
      clear(); root.classList.add("looking"); bar.hidden = false; go.hidden = true; paint(); o.size({ l: 0, t: 0, r: 0, b: 0 }); h.wander.on(true); if (h.rest) h.rest(false);
      hint("tp_looked", "look.touch", "look.mouse"); done.focus({ preventScroll: true });
      try { history.pushState({ look: 1 }, ""); pushed = true; } catch(e){ pushed = false; }
    }
    function stop(fromBack){
      if (!on || busy) return; if (feet){ feet = false; busy = true; blink(function(){ return o.h3() && o.h3().wander.walk(false); }, function(){ busy = false; stop(fromBack || late); late = false; }); return; }
      on = false; keys = {}; var h = o.h3(); if (h) h.wander.on(false); root.classList.remove("looking"); hid.splice(0).forEach(function(x){ x[0].classList.remove("look-away"); x[0].inert = x[1]; }); bar.hidden = true; said("");
      o.size(); if (o.after) o.after(); paint(); var b = back && back.isConnected && back !== document.body ? back : go; b.focus({ preventScroll: true }); if (pushed && !fromBack){ pushed = false; history.back(); } pushed = false;
    }
    go.addEventListener("click", start); done.addEventListener("click", function(){ stop(); }); step.addEventListener("click", function(){ walk(!feet); });
    // the round pad: how far the thumb is from its middle is how fast
    var knob = pad.firstChild; function thumb(e){ var b = pad.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left) / r - 1, y = (e.clientY - b.top) / r - 1, l = Math.hypot(x, y) || 1, m = Math.min(1, l), dead = m < .16 ? 0 : (m - .16) / .84; knob.style.transform = "translate(" + x / l * m * r * .56 + "px," + y / l * m * r * .56 + "px)"; keys.x = x / l * dead; keys.y = -y / l * dead; push(); used(); }
    function lift(){ if (!pad._id) return; pad._id = 0; pad.classList.remove("held"); knob.style.transform = ""; keys.x = keys.y = 0; push(); }
    pad.addEventListener("pointerdown", function(e){ e.preventDefault(); pad._id = e.pointerId || 1; pad.classList.add("held"); try { pad.setPointerCapture(e.pointerId); } catch(x){} thumb(e); }); pad.addEventListener("pointermove", function(e){ if (pad._id && (e.pointerId || 1) === pad._id) thumb(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(n){ pad.addEventListener(n, lift); });
    var WAY = { KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d", ArrowUp: "w", ArrowDown: "s", ArrowLeft: "l", ArrowRight: "r" };
    document.addEventListener("keyup", function(e){ var k = WAY[e.code]; if (k && keys[k]){ keys[k] = 0; push(); } }, true);
    window.addEventListener("blur", function(){ keys = {}; lift(); push(); });
    window.addEventListener("popstate", function(){ if (!on) return; pushed = false; if (busy) late = true; else stop(true); });
    // turning a phone or folding it changes the window: the room fills the new one too
    document.addEventListener("keydown", function(e){
      if (!on || e.altKey || e.ctrlKey || e.metaKey) return; var h = o.h3(), k = e.key, s = e.shiftKey ? .24 : .1; if (!h) return;
      if (feet && WAY[e.code]){ keys[WAY[e.code]] = 1; push(); e.preventDefault(); e.stopPropagation(); used(); return; }
      if (k === "Escape") stop(); else if (feet) return; else if (k === "ArrowLeft") h.wander.turn(-s, 0); else if (k === "ArrowRight") h.wander.turn(s, 0); else if (k === "ArrowUp") h.wander.turn(0, s * .7); else if (k === "ArrowDown") h.wander.turn(0, -s * .7); else if (k === "+" || k === "=") h.wander.zoom(.86); else if (k === "-" || k === "_") h.wander.zoom(1.16); else return;
      e.preventDefault(); e.stopPropagation(); used();
    }, true);
    function used(){ if (how.classList.contains("on")){ clearTimeout(timer); timer = setTimeout(function(){ how.classList.remove("on"); }, 900); } }
    document.addEventListener("tp-lang-change", paint);
    return window.TPLookRound.last = { paint: paint, on: function(){ return on; }, start: start, stop: stop, used: used, h3: o.h3 };
  };
})();
