/* aim.js — v2.691.0 · the little circle one points with while looking around a garage.
   The owner, 28 Dec 2026: "at that time, people might not be having a touch screen ... they'll need like a crosshair ... so that they know what
   they're tapping on ... can you make one that's fitting to the style of this game?", and "Make sure it's translucent."
   A small, see-through white circle; over something that can be used it opens, turns to see-through gold and says the name under it. Only for a mouse,
   a trackpad or the keys: a finger needs none, and hides it. One part for everybody who points at things in a garage: look-around.js, and friends who visit.
     var A = TPAim({ view, find(x, y), place() })   view: what it lies over; find: what is there (house3d.js, H.wander.aimed), without x in the middle;
                    place(): "middle", [x, y] of the window, or null for hidden. A thing found: { kind, key } or with its own { name }
     A.start()  A.stop()   A.look()  now, not in a moment   A.hit()  something was pressed: it closes and opens again   A.on   what it lies on, or null
     A.changed = f   told when that changes */
(function(){
  "use strict";
  var asked = null;
  // On Home the names come when somebody begins to look around
  function names(){ if (window.TPThings || asked) return; asked = document.createElement("script"); asked.src = "things.js" + ((/\?v=[\d.]+/.exec(ME) || [""])[0]); asked.onerror = function(){ asked.remove(); asked = null; }; document.head.appendChild(asked); }
  var ME = document.currentScript ? document.currentScript.src : "";
  function called(t, own){
    if (!t) return ""; if (t.name) return t.name; var k = typeof RRG !== "undefined" && RRG.langPref() === "ko" ? 1 : 0, T = window.TPThings;
    if (t.kind === "who") return avatarName(avatarById(t.key)); if (!T) return "";
    return t.kind === "ride" ? t.key === "car" && !own ? ["Car", "자동차"][k] : (T.ride[t.key] || ["", ""])[k] : (T.thing[t.key] || ["", ""])[k];
  }
  window.TPAim = function(o){
    var e = document.createElement("div"), ring = document.createElement("i"), word = document.createElement("b"), timer = 0, id = "";
    e.className = "aim"; e.hidden = true; word.setAttribute("role", "status"); e.appendChild(ring); e.appendChild(word); o.view.appendChild(e);
    var A = { el: e, on: null, changed: null, start: start, stop: stop, look: look, hit: hit, say: function(t){ return called(t, o.own); } };
    function start(){ names(); if (!timer) timer = setInterval(look, 80); look(); }
    function stop(){ clearInterval(timer); timer = 0; set(null); e.hidden = true; }
    function look(){
      if (!timer) return; var at = document.hidden ? null : o.place(); e.hidden = !at; if (!at){ set(null); return; }
      var mid = at === "middle", b = o.view.getBoundingClientRect(), x = mid ? b.width / 2 : at[0] - b.left, y = mid ? b.height / 2 : at[1] - b.top;
      e.style.transform = "translate(" + x + "px," + y + "px)"; e.classList.toggle("up", y > b.height - 92);      // no room under it: the name goes above
      set(mid ? o.find() : o.find(at[0], at[1])); if (word.textContent){ var w = word.offsetWidth / 2 + 8, g = A.on && A.on.tag, q = g ? g[0] - b.left : x; word.style.setProperty("--side", Math.round(Math.max(w, Math.min(b.width - w, q)) - x) + "px"); e.classList.toggle("tagged", !!g); if (g) word.style.setProperty("--high", Math.round(Math.max(44, g[1] - b.top) - y) + "px"); }
    }
    function set(t){
      var n = called(t, o.own), k = t && n ? t.kind + " " + t.key + " " + n : ""; if (k === id){ if (k) A.on = t; return; } id = k; A.on = k ? t : null;
      e.classList.toggle("on", !!k); e.classList.toggle("who", !!k && (t.kind === "who" || t.kind === "friend")); if (k) word.textContent = n; else setTimeout(function(){ if (!id) word.textContent = ""; }, 160);
      if (A.changed) A.changed(A.on);
    }
    function hit(){ ring.classList.remove("hit"); void ring.offsetWidth; ring.classList.add("hit"); }
    ring.addEventListener("animationend", function(){ ring.classList.remove("hit"); });
    return A;
  };
})();
