/* slow.js: when a device can't keep up with the 3D, a small notice offers Ultra low (v2.659.0).
   The owner, 28 Dec 2026: "add a checker that if user FPS is lagging and making whole game lag they can get a notification to go ultra low and they can get 2D
   version of the races (allow this in settings too)".

   It comes with the first 3D picture of a page (TPGL.awake in app-common.js), so a page without 3D never fetches it.
   HOW IT JUDGES. While 3D runs, one second out of every four is counted: how many pictures does this page manage? Under twenty is a bad second, and then the
   next one is counted at once. Seven bad ones of ten, and somebody is really playing a slide show. A phone that saves power (30 a second) or a page at rest
   never gets there: what is counted is what the page could draw, not what it chose to. Not counted: the first three seconds of a scene, a page out of sight, and
   everything before Auto took a step: as long as Auto (app-common.js) still has something lighter it goes first, unless the lag stays for twenty-five seconds
   without a step, which means that it isn't the chip. A scene that gave up by itself says so ("tp-gave-up"): that is proof enough.
   HOW IT ASKS. Over the picture that lags, never over anything pressed, typed or written, never with the focus, a sound or a stop. Full screen scenes come first.
   A page can say when not to (TPSlowWait); Impostor's goes by the part of the round alone, the same for everybody. "Not now" is for the whole day, and so is
   Undo. Not answered twice is a no as well. It is this device's choice, not the account's. */
(function(){
  "use strict";
  if (!window.TPGL || !TPGL.flat || window.TPSlow) return;
  var KEY = "tp_slow", SRC = document.currentScript ? document.currentScript.src : "slow.js", BAD = 20, MOST = 25, STAY = 20000, UNDO = 8000;
  var canvas = null, from = 0, seen = 0, looks = [], step = -1, looking = false, due = "", box = null, spot = null, mode = "", until = 0, beat = null, back = "auto", since = 0, again = 0;
  function now(){ return performance.now(); }
  function T(k){ return typeof rrgT === "function" ? rrgT(k) : k; }
  function day(){ var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function said(){ try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); return s && s.d === day() ? s.n | 0 : 0; } catch(e){ return 0; } }
  function say(n){ try { localStorage.setItem(KEY, JSON.stringify({ d: day(), n: n })); } catch(e){} }
  function done(){ return now() < again || said() >= 2 || TPGL.gfx().pick === "ultra" || TPGL.gfx().fixed; }

  /* every scene asks TPGL.awake before each picture */
  var was = TPGL.awake;
  TPGL.awake = function(r){ drew(r && r.domElement); return was.apply(this, arguments); };
  function drew(c){
    var t = now(); if (c !== canvas && t - seen < 2000) return;      // two at once: the first one is watched
    if (c !== canvas || t - seen > 2000){ canvas = c; from = t; looks = []; } seen = t;
    if (!looking && !box && !due && !done()){ looking = true; setTimeout(look, 3000); }
  }
  function runs(){ return now() - seen < 700; }
  function look(){
    if (!runs() || done() || due || box){ looking = false; return; }
    var t0 = now(), n = 0, over = false, off = false, hide = function(){ off = true; };
    document.addEventListener("visibilitychange", hide);
    function end(){
      if (over) return; over = true; document.removeEventListener("visibilitychange", hide); var t = now() - t0, g = TPGL.gfx();
      if (g.step !== step){ step = g.step; looks = []; from = Math.max(from, now() - 2000); }      // Auto has just taken a step: that has to show first
      var ok = !off && !document.hidden && runs() && t0 - from >= 3000 && t < 6000, bad = ok && n * 1000 / t < BAD; if (ok){ looks.push(bad ? 1 : 0); if (looks.length > MOST) looks.shift(); if (lags(g)) want("lag"); }
      setTimeout(look, bad ? 0 : ok && looks.indexOf(1) >= 0 ? 1000 : 3000);
    }
    requestAnimationFrame(function first(){ t0 = now(); requestAnimationFrame(function f(){ n++; if (now() - t0 >= 1000) end(); else requestAnimationFrame(f); }); }); setTimeout(end, 5000);
  }
  function lags(g){ var need = g.pick === "auto" && g.step < 4 ? MOST : 10, l = looks.slice(-need); return l.length >= need && l.reduce(function(a, b){ return a + b; }, 0) >= need * .7; }
  if (TPGL.gave && !done()) setTimeout(function(){ want("gave up"); }, 1500);      // before this file was here
  document.addEventListener("tp-gave-up", function(){ if (!done()) want("gave up"); });
  document.addEventListener("tp-gfx", function(){ if (mode === "ask" && TPGL.gfx().pick === "ultra") close(); });      // picked in Settings meanwhile

  /* ---------- asking ---------- */
  function want(why){ if (due || box) return; due = why; since = now(); css(tick); }
  function tick(){
    clearTimeout(beat); if (!due && !box) return;
    if (mode === "ask" && now() > until && !box.contains(document.activeElement) && !box.matches(":hover")){ say(said() + 1); again = now() + 3e5; close(); return; }      // nobody answered: not again for five minutes
    if (mode === "done" && now() > until && !box.contains(document.activeElement)){ close(); return; }
    if (due && (done() || now() - since > 180000)){ due = ""; looks = []; return; }
    var free = !document.hidden && !waits();
    if (due && free) show("ask"); else if (box) put(free || mode === "done");
    beat = setTimeout(tick, busy ? 30 : 400);
  }
  function waits(){
    try { if (window.TPSlowWait && TPSlowWait()) return true; if (window.FVCine && FVCine.scene && FVCine.scene()) return true; if (window.TPFloat && TPFloat.now) return true; /* somebody of the village is talking to me (v2.797.0) */ if (document.querySelector(".ar.big")) return true; /* the stamp of a place one comes to for the first time (arrive.js): the notice had covered it */ } catch(e){}
    return Array.prototype.some.call(document.querySelectorAll("dialog[open], [aria-modal='true'], .sc[data-mode='film'], .sc[data-mode='pic']"), function(e){ return e.getClientRects().length && getComputedStyle(e).visibility !== "hidden"; });
  }
  var PRESS = "a, button, input, textarea, select, summary, label, [contenteditable='true'], [role='button'], [role='dialog'], [tabindex='0'], video";
  function seenPart(){      // what is on the screen, without a phone's keyboard
    var v = window.visualViewport, x = v ? v.offsetLeft : 0, y = v ? v.offsetTop : 0; return { l: x, t: y, r: x + (v ? v.width : innerWidth), b: y + (v ? v.height : innerHeight) };
  }
  function over(){      // the picture that lags; once it is gone, where it was
    var s = seenPart(), c = canvas && canvas.isConnected && canvas.getClientRects().length ? canvas.getBoundingClientRect() : null, a = c && c.width > 60 ? { l: c.left, t: c.top, r: c.right, b: c.bottom } : null;
    if (!a && !spot){ var b = Array.prototype.filter.call(document.querySelectorAll(".racebar .rb-track"), function(e){ return e.getClientRects().length; })[0]; if (b) a = b.getBoundingClientRect(), a = { l: a.left, t: a.top - (parseFloat(getComputedStyle(b).marginTop) || 0), r: a.right, b: a.bottom }; }      // the race went on in 2D before anything was seen of it here
    else if (a) spot = a; else a = spot; if (!a) return null;
    return { l: Math.max(a.l, s.l) + 8, t: Math.max(a.t, s.t) + 8, r: Math.min(a.r, s.r) - 8, b: Math.min(a.b, s.b) - 8 };
  }
  /* is there nothing to press, to type or to read here? how: "picture": this has to be the picture that lags itself, and nothing of the page over it;
     "gone": the picture has made way for a drawn one; "page": anywhere else */
  function clear(x, y, w, h, how, anyhow){
    if (keys.some(function(e){      // the edge of a button is enough, if it can be seen there
      var q = e.getBoundingClientRect(), l = Math.max(q.left, x), t = Math.max(q.top, y), r = Math.min(q.right, x + w), b = Math.min(q.bottom, y + h); if (q.width < 2 || r - l < 1 || b - t < 1) return false;
      var a = document.elementsFromPoint((l + r) / 2, (t + b) / 2).filter(function(k){ return !box || !box.contains(k); })[0]; return !!a && (a === e || e.contains(a));
    })) return false;
    for (var i = 0; i <= 6; i++) for (var j = 0; j <= 8; j++){
      var at = document.elementsFromPoint(x + 1 + (w - 2) * i / 6, y + 1 + (h - 2) * j / 8);
      for (var k = 0; k < at.length; k++){
        var e = at[k]; if (box && box.contains(e)) continue; if (how === "picture" ? e.contains(canvas) : how === "gone" && e.matches("canvas")) break; if (e.closest(PRESS)) return false;
        if (!anyhow && Array.prototype.some.call(e.childNodes, function(q){ return q.nodeType === 3 && q.nodeValue.trim(); }) || how === "page" && e.matches("img, canvas")) return false;
        var c = getComputedStyle(e).backgroundColor; if (c === "rgba(0, 0, 0, 0)" || /^rgba\(.*, 0?\.\d+\)$/.test(c)) continue;      // what is under a solid thing can't be seen
        if (how === "picture") return false; break;
      }
    }
    return true;
  }
  function how(){ return canvas && canvas.isConnected && canvas.getClientRects().length ? "picture" : "gone"; }
  /* words that let a finger through (the name of a house, names over heads) aren't found that way. Better not over them, but rather there than nowhere */
  var ghosts = [], keys = [], lookedAt = -1e9;
  function words(){
    if (now() - lookedAt < 3000) return; lookedAt = now(); ghosts = []; keys = Array.prototype.filter.call(document.querySelectorAll(PRESS), function(e){ return e.getClientRects().length && !e.closest(".tp-slow, [inert]") && !(canvas && e.contains(canvas)); }); var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), e;
    while (w.nextNode()){ e = w.currentNode.parentElement; if (e && w.currentNode.nodeValue.trim() && e.getClientRects().length && ghosts.indexOf(e) < 0 && !e.closest("script, style, .tp-slow, .sr-only, .i3-tags, .r3d-host, .rb-track") && getComputedStyle(e).pointerEvents === "none" && getComputedStyle(e).visibility !== "hidden") ghosts.push(e); }
  }
  function ghost(x, y, w, h){ return ghosts.some(function(e){ var q = e.getBoundingClientRect(); return q.width > 1 && q.left < x + w && q.right > x && q.top < y + h && q.bottom > y; }); }
  /* the look for a free place is the dearest thing here, and it runs on the very devices that are slow: half a second in one go in a full lobby (2 Jan 2027). So it stops after a few places and goes on
     where it was with the next picture; busy says that it isn't done yet */
  var far = null, busy = false, none = {} /* where there was no place a moment ago there is none now */;
  function find(w, h){
    var key = w + "," + h; if (now() - none[key] < 400) return null; var k0 = far && far.key === key && now() - far.at < 3000 ? far : { key: key, n: 0, j: 0, i: 0, at: now() }, t0 = now(), did = 0; far = null;
    var s = seenPart(), all = [over(), { l: s.l + 10, t: s.t + 64, r: s.r - 10, b: s.b - 10 }];
    words(); for (var n = k0.n; n < 3; n++){      // the picture, then a free part of the page; then the picture again, over names if need be. Else it waits
      var a = all[n % 2]; if (!a || a.r - a.l < w || a.b - a.t < h) continue; var m = (a.l + a.r - w) / 2, X = [m, a.r - w, a.l], Y = [a.t, a.b - h];
      for (var d = 56; a.t + d + h <= a.b; d += 56) Y.push(a.t + d, a.b - h - d);
      for (var j = n === k0.n ? k0.j : 0; j < Y.length; j++) for (var i = n === k0.n && j === k0.j ? k0.i : 0; i < 3; i++){
        if (did && now() - t0 > 6){ far = { key: key, n: n, j: j, i: i, at: k0.at }; busy = true; return null; }
        did = 1; if (!(n < 2 && ghost(X[i], Y[j], w, h)) && clear(X[i], Y[j], w, h, n % 2 ? "page" : how(), n === 2)) return [Math.round(X[i]), Math.round(Y[j])];
      }
    }
    none[key] = now(); return null;
  }
  var stood = null;
  function put(may){ busy = false;       // where it stands is looked at again and again: the page under it lives on
    words(); var a = over(), wide = a && a.r - a.l >= 230 ? Math.min(innerHeight <= 480 ? 560 : 330, a.r - a.l) : 0, fits = wide ? Math.floor(wide) + "px" : "", w, h, p = null; if (box.style.maxWidth !== fits) box.style.maxWidth = fits;
    for (var k = 0; may && k < 2 && !p && !busy; k++){      // no room for it whole: then without its second line
      if (k) box.classList.toggle("tiny"); w = box.offsetWidth; h = box.offsetHeight;
      p = stood && (clear(stood[0], stood[1], w, h, how(), true) && inside(stood, w, h) || onScreen(stood, w, h) /* where a screen has just been folded nothing at all is found, which looked like a free place: half of it hung outside (Jan 2, 2027) */ && !ghost(stood[0], stood[1], w, h) && clear(stood[0], stood[1], w, h, "page")) ? stood : find(w, h);
    }
    if (p){ if (!stood || p[0] !== stood[0] || p[1] !== stood[1]){ box.style.left = p[0] + "px"; box.style.top = p[1] + "px"; } stood = p; }
    var on = !!p; if (on !== box.classList.contains("on")){ box.classList.toggle("on", on); box.inert = !on; if (on){ box.classList.add("new"); setTimeout(function(){ if (box) box.classList.remove("new"); }, 500); } } if (!on && !busy) until += 400;
    return on;
  }
  function onScreen(p, w, h){ var s = seenPart(); return p[0] >= s.l && p[1] >= s.t && p[0] + w <= s.r && p[1] + h <= s.b; }
  function inside(p, w, h){ var a = over() || seenPart(); return p[0] >= a.l - 9 && p[1] >= a.t - 9 && p[0] + w <= a.r + 9 && p[1] + h <= a.b + 9; }
  function button(cls, key, press){ var b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = T(key); b.addEventListener("click", press); return b; }
  function show(what){
    if (!box){ box = document.createElement("div"); box.className = "tp-slow"; box.inert = true; box.innerHTML = '<p role="status"><b></b><small></small></p><div></div>';
      box.addEventListener("pointerdown", function(e){ if (e.pointerType === "mouse") e.preventDefault(); }); box.addEventListener("mousedown", function(e){ e.preventDefault(); });      // whoever is typing goes on typing
      document.body.appendChild(box); }
    mode = what; var ask = what === "ask", row = box.lastChild, had = box.contains(document.activeElement);
    box.querySelector("b").textContent = T(ask ? "slow.ask" : "slow.done"); box.querySelector("small").textContent = T(ask ? "slow.askIs" : "slow.doneIs");
    row.replaceChildren.apply(row, ask ? [button("tp-slow-yes", "slow.yes", go), button("tp-slow-no", "slow.no", function(){ say(9); close(); })] : [button("tp-slow-no", "slow.undo", undo)]);
    if (had) row.firstChild.focus({ preventScroll: true });
    if (ask && !put(true)){ box.remove(); box = null; mode = ""; stood = null; return; }      // no room just now: it is asked again in a moment
    if (ask) due = ""; else put(true); until = now() + (ask ? STAY : UNDO);
  }
  function go(){ back = TPGL.gfx().pick; over(); mode = "going"; TPGL.setGfx("ultra"); show("done"); }
  function undo(){ say(9); TPGL.setGfx(back); close(); }
  function close(){ due = ""; mode = ""; looks = []; stood = spot = null; if (box) box.remove(); box = null; clearTimeout(beat); }
  function css(then){      // its looks come with it
    var c = document.getElementById("tpSlowCss"); if (c && c.ready) return then();
    if (!c){ c = document.createElement("link"); c.id = "tpSlowCss"; c.rel = "stylesheet"; c.href = SRC.replace("slow.js", "slow.css"); document.head.appendChild(c); }
    c.addEventListener("load", function(){ c.ready = true; then(); }, { once: true }); c.addEventListener("error", function(){ due = ""; c.remove(); }, { once: true });
  }
  document.addEventListener("tp-lang-change", function(){ if (box) show(mode); });
  addEventListener("scroll", function(){ if (box) put(mode === "done" || !waits()); }, { passive: true, capture: true });
  window.TPSlow = { looks: function(){ return looks.slice(); }, state: function(){ return { mode: mode, due: due, on: !!box && box.classList.contains("on"), step: step }; }, want: want };
})();
