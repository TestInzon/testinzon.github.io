/* look-around.js — v2.556.0 · a good look round the garage, with nothing else in the way.
   The owner, 26 Dec 2026: "I realise having like a way to look at the room more would be nice!"
   One button in the picture (an eye). Everything else on the page steps aside; a finger or the mouse turns the view, a pinch or the
   wheel comes closer to what is under it, a tap on the character gets an answer. One small button, Escape or Back bring all of it
   back as it was. The same on Home, in My house and in a friend's garage. What the eye may see is house3d.js's business (H.wander).
     TPLookRound({ view, host, h3, size, after })   view: the room's element; host: where the button stands (else in view); h3(): its 3D, or
                                      null; size(free): measure again, with free the whole window; after: they came back
     .paint()   the button's words and place: after a change of language or size */
(function(){
  "use strict";
  var root = document.documentElement;
  window.TPLookRound = function(o){
    if (!o.view) return { paint: function(){}, on: function(){ return false; }, start: function(){}, stop: function(){}, used: function(){} };
    var view = o.view, on = false, hid = [], back = null, pushed = false, timer = 0, go = document.createElement("button"), bar = document.createElement("div");
    go.type = "button"; go.className = "look-go"; go.hidden = true; bar.className = "look-bar"; bar.hidden = true;
    bar.innerHTML = '<p class="look-how" role="status"></p><button type="button" class="look-done"></button>'; var how = bar.firstChild, done = bar.lastChild; (o.host || view).appendChild(go); view.appendChild(bar);
    function paint(){
      var g = RRG.ic("eye") + "<span>" + escapeHTML(RRG.t("look.go")) + "</span>", d = RRG.ic("x") + "<span>" + escapeHTML(RRG.t("look.done")) + "</span>";
      if (go._h !== g){ go._h = g; go.innerHTML = g; go.setAttribute("aria-label", RRG.t("look.go")); go.title = RRG.t("look.go"); } if (done._h !== d){ done._h = d; done.innerHTML = d; }
      go.hidden = on || !o.h3();
    }
    // everything on the page but the way down to the room; not to be pressed or read while it is away
    function clear(){
      for (var n = view; n && n !== document.body; n = n.parentNode) [].forEach.call(n.parentNode.children, function(e){ if (e !== n && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(e.tagName) && !e.contains(view)) away(e); });
      [].forEach.call(view.children, function(e){ if (e !== bar && !/^(CANVAS|IMG)$/.test(e.tagName)) away(e); });
    }
    function away(e){ hid.push([e, e.inert]); e.classList.add("look-away"); e.inert = true; }
    function said(x){ how.textContent = x; how.classList.toggle("on", !!x); clearTimeout(timer); if (x) timer = setTimeout(function(){ how.classList.remove("on"); }, 6000); }
    function start(){
      var h = o.h3(); if (on || !h) return; on = true; back = document.activeElement; 
      clear(); root.classList.add("looking"); bar.hidden = false; go.hidden = true; paint(); o.size({ l: 0, t: 0, r: 0, b: 0 }); h.wander.on(true); if (h.rest) h.rest(false);
      var touch = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches), told = 0; try { told = +localStorage.getItem("tp_looked") || 0; localStorage.setItem("tp_looked", told + 1); } catch(e){}
      said(told < 2 ? RRG.t(touch ? "look.touch" : "look.mouse") : ""); done.focus({ preventScroll: true });
      try { history.pushState({ look: 1 }, ""); pushed = true; } catch(e){ pushed = false; }
    }
    function stop(fromBack){
      if (!on) return; on = false; var h = o.h3(); if (h) h.wander.on(false); root.classList.remove("looking"); hid.splice(0).forEach(function(x){ x[0].classList.remove("look-away"); x[0].inert = x[1]; }); bar.hidden = true; said("");
      o.size(); if (o.after) o.after(); paint(); var b = back && back.isConnected && back !== document.body ? back : go; b.focus({ preventScroll: true }); if (pushed && !fromBack){ pushed = false; history.back(); } pushed = false;
    }
    go.addEventListener("click", start); done.addEventListener("click", function(){ stop(); });
    window.addEventListener("popstate", function(){ if (on) stop(true); });
    // turning a phone or folding it changes the window: the room fills the new one too
    document.addEventListener("keydown", function(e){
      if (!on || e.altKey || e.ctrlKey || e.metaKey) return; var h = o.h3(), k = e.key, s = e.shiftKey ? .24 : .1; if (!h) return;
      if (k === "Escape") stop(); else if (k === "ArrowLeft") h.wander.turn(-s, 0); else if (k === "ArrowRight") h.wander.turn(s, 0); else if (k === "ArrowUp") h.wander.turn(0, s * .7); else if (k === "ArrowDown") h.wander.turn(0, -s * .7); else if (k === "+" || k === "=") h.wander.zoom(.86); else if (k === "-" || k === "_") h.wander.zoom(1.16); else return;
      e.preventDefault(); e.stopPropagation(); used();
    }, true);
    function used(){ if (how.classList.contains("on")){ clearTimeout(timer); timer = setTimeout(function(){ how.classList.remove("on"); }, 900); } }
    document.addEventListener("tp-lang-change", paint);
    return window.TPLookRound.last = { paint: paint, on: function(){ return on; }, start: start, stop: stop, used: used, h3: o.h3 };
  };
})();
