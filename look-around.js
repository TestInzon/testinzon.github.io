/* look-around.js — v2.556.0 · a good look round the garage, with nothing else in the way.
   The owner, 26 Dec 2026: "I realise having like a way to look at the room more would be nice!"
   One button in the picture (an eye). Everything else on the page steps aside; a finger or the mouse turns the view, a pinch or the
   wheel comes closer to what is under it, a tap on the character gets an answer. One small button, Escape or Back bring all of it
   back as it was. The same on Home, in My house and in a friend's garage. What the eye may see is house3d.js's business (H.wander).
     TPLookRound({ view, host, own, h3, size, after })   view: the room's element; host: where the button stands (else in view); h3(): its 3D, or
                                      null; size(free): measure again, with free the whole window; after: they came back
     own: their own garage. There they can also walk about in it, in the eyes of their character (walk3d.js; the owner, 26 Dec 2026: "can even go
     in the POV of the avatar and move around. For people viewing another person profile just the regular look around")
     Walking (the owner, 27 Dec 2026: "let's include a right joy stick for phones (true direction, not inverted), and a way for desktop users to use their
     mouse/trackpad non inverted (like first person game)"): two round pads, the left one walks, the right one looks, each with its own thumb. On a computer the
     pointer goes into the room: moving it looks round with nothing held down, a press uses what the circle in the middle lies on (aim.js) or walks there, Escape gives the pointer back (then the
     buttons can be pressed; a press on the room takes it in again) and a second Escape goes out. Where a browser won't lend it, dragging looks round
     photo: a function giving { id, name, look, me, badges } of whoever lives here: then a photo can be taken (photo-cam.js); .start(true) begins with the camera
     out: true shows "Go outside" among its buttons; the door itself always asks (way-out.js)
     .paint()   the button's words and place: after a change of language or size */
(function(){
  "use strict";
  var root = document.documentElement, VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  window.TPLookRound = function(o){
    if (!o.view) return { paint: function(){}, on: function(){ return false; }, start: function(){}, stop: function(){}, used: function(){} };
    var view = o.view, on = false, hid = [], back = null, pushed = false, timer = 0, go = document.createElement("button"), bar = document.createElement("div");
    go.type = "button"; go.className = "look-go"; go.hidden = true; bar.className = "look-bar"; bar.hidden = true;
    bar.innerHTML = '<p class="look-how" role="status"></p><div class="look-row"><button type="button" class="look-walk" data-fades hidden></button><button type="button" class="look-walk look-photo" data-fades hidden></button><button type="button" class="look-walk look-out" data-fades hidden></button><button type="button" class="look-done" data-fades></button></div>'; var how = bar.firstChild, done = bar.querySelector(".look-done"), step = bar.querySelector(".look-walk"), pic = bar.querySelector(".look-photo"), outside = bar.querySelector(".look-out"), way = null, cam = null, pad = document.createElement("div"), feet = false, busy = false, late = 0 /* asked to end while the eyes are shut: 1 by the way back, 2 by the page */, keys = {}, lids = document.createElement("div"), eyes = document.createElement("div"), dot = document.createElement("div"), mine = false, freed = 0, hand = "", over = null, aim = null;
    eyes.className = "walk-pad look-pad"; eyes.hidden = true; eyes.innerHTML = "<i>" + RRG.ic("eye") + "</i>"; eyes.setAttribute("role", "img"); dot.className = "walk-dot"; dot.hidden = true; dot.innerHTML = "<p data-fades><kbd>Esc</kbd><span></span></p>";
    lids.className = "walk-lids"; lids.hidden = true; lids.innerHTML = "<i></i><i></i>"; lids.setAttribute("aria-hidden", "true");    pad.className = "walk-pad"; pad.hidden = true; pad.innerHTML = "<i>" + RRG.ic("walk") + "</i>"; pad.setAttribute("role", "img"); pad.dataset.fades = eyes.dataset.fades = "stick"; (o.host || view).appendChild(go); view.appendChild(bar); view.appendChild(pad); view.appendChild(eyes); view.appendChild(dot); view.appendChild(lids);
    // whoever never looked round yet on this device: Home says the words beside the icon until then, and a ring goes out from the button twice
    function fresh(){ try { return !+localStorage.getItem("tp_looked"); } catch(e){ return false; } }
    function paint(){
      go.classList.toggle("new", fresh());
      var g = RRG.ic("eye") + "<span>" + escapeHTML(RRG.t("look.go")) + "</span>", d = RRG.ic("x") + "<span>" + escapeHTML(RRG.t("look.done")) + "</span>";
      if (go._h !== g){ go._h = g; go.innerHTML = g; go.setAttribute("aria-label", RRG.t("look.go")); if (window.TPHint) go.setAttribute("data-hint", "look.go"); else go.title = RRG.t("look.go"); } if (done._h !== d){ done._h = d; done.innerHTML = d; }
      var w = RRG.ic(feet ? "eye" : "walk") + "<span>" + escapeHTML(RRG.t(feet ? "look.view" : "look.walk")) + "</span>"; if (step._h !== w){ step._h = w; step.innerHTML = w; } pad.setAttribute("aria-label", RRG.t("look.pad")); eyes.setAttribute("aria-label", RRG.t("look.padEyes")); dot.querySelector("span").textContent = RRG.t("look.free");
      bar.classList.toggle("walks", on && feet); var h = o.h3(); go.hidden = on || !h; step.hidden = !(o.own && h && h.wander.walks()); pic.hidden = !(o.photo && h && h.snap && !feet); var c = RRG.ic("picture") + "<span>" + escapeHTML(RRG.t("look.photo")) + "</span>"; if (pic._h !== c){ pic._h = c; pic.innerHTML = c; } outside.hidden = !(o.out && window.TPWayOut && TPWayOut.on() && !cam); if (!outside.hidden){ var u = RRG.ic("outside") + "<span>" + escapeHTML(TPWayOut.words("out")) + "</span>"; if (outside._h !== u){ outside._h = u; outside.innerHTML = u; } } pad.hidden = eyes.hidden = !(on && feet && touchy()); dot.hidden = !mine; bar.classList.toggle("mine", mine);
    }
    // the circle one points with (aim.js): in the middle for whoever walks or uses the keys, else where the mouse is. A finger needs none
    function where(){ var h = o.h3(); if (!on || busy || !h || !h.wander.at || hand === "touch") return null; if (feet) return fine() ? "middle" : null; return hand === "key" ? "middle" : over; }
    function fine(){ return !!hand || !!(window.matchMedia && matchMedia("(any-pointer: fine)").matches); }
    aim = window.TPAim ? TPAim({ view: view, own: !!o.own, place: where, find: function(x, y){ var h = o.h3(); return h ? h.wander.aimed(x, y) : null; } }) : { start: function(){}, stop: function(){}, look: function(){}, hit: function(){} };
    // the buttons turn see-through after a while (quiet.js), but never while the line on how is there to be read
    var quiet = window.TPQuiet ? TPQuiet({ view: view, busy: function(){ return busy || how.classList.contains("on"); } }) : { start: function(){}, stop: function(){}, wake: function(){} };
    aim.changed = function(t){ if (t && !how.classList.contains("on") && hand !== "touch") hint("tp_aimed", "look.use", "look.use"); };
    function told(t){ aim.hit(); if (!window.TPSfx || !window.TPThings) return; TPSfx.play(t.kind === "thing" ? TPThings.sound(t.key) : t.kind === "ride" ? TPThings.rideSound(t.key) : "tap"); }
    function pressed(at){ var h = o.h3(), t = h && (at === "middle" ? h.wander.press() : h.wander.press(at[0], at[1])); if (!t) aim.hit(); }
    view.addEventListener("pointermove", function(e){ if (!on) return; if (e.pointerType === "touch"){ if (hand !== "touch"){ hand = "touch"; aim.look(); } return; } if (mine) return; hand = "mouse"; over = /^(CANVAS|IMG)$/.test(e.target.tagName) ? [e.clientX, e.clientY] : null; view.classList.toggle("aims", !!over && !feet); if (!feet) aim.look(); });
    view.addEventListener("pointerdown", function(e){ if (on) hand = e.pointerType === "touch" ? "touch" : "mouse"; }, true);
    view.addEventListener("pointerleave", function(){ over = null; });
    // everything on the page but the way down to the room; not to be pressed or read while it is away
    function clear(){
      for (var n = view; n && n !== document.body; n = n.parentNode) [].forEach.call(n.parentNode.children, function(e){ if (e !== n && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(e.tagName) && !e.contains(view)) away(e); });
      [].forEach.call(view.children, function(e){ if (e !== bar && e !== pad && e !== eyes && e !== dot && e !== aim.el && e !== lids && !/^(CANVAS|IMG)$/.test(e.tagName)) away(e); });
    }
    function away(e){ hid.push([e, e.inert]); e.classList.add("look-away"); e.inert = true; }
    function touchy(){ return !!(window.matchMedia && matchMedia("(any-pointer: coarse)").matches); }
    function hint(key, a, b){ var told = 0; try { told = +localStorage.getItem(key) || 0; localStorage.setItem(key, told + 1); } catch(e){} said(told < 2 ? RRG.t(matchMedia("(pointer: coarse)").matches ? a : b) : ""); }
    // the camera (photo-cam.js): the same view to turn and come closer in, with a frame round what will be in the picture
    function photo(){ var h = o.h3(); if (!on || !h || feet || busy || cam || !window.TPGarage || !TPGarage.photos) return; busy = true; said(""); TPGarage.photos(VER).then(function(C){ busy = false; if (late){ var w = late; late = 0; stop(w === 1); return; } if (!on || feet || o.h3() !== h) return; root.classList.add("shooting"); cam = C.open({ view: view, h3: o.h3, what: function(){ return about(o.photo(), h, C); }, close: function(){ cam = null; root.classList.remove("shooting"); if (on){ paint(); pic.focus({ preventScroll: true }); } } }); }).catch(function(e){ busy = false; late = 0; console.warn("photo", e); }); }
    // what the photo says of this garage: what stands there now, whatever somebody has just sat down on or tried
    function about(i, h){ var C = window.TPShellsCore, s = h.stage().want, k = Object.keys(C.PAINTS).filter(function(p){ return C.PAINTS[p] === s.paint; })[0] || ""; i.place = { of: i.id, ride: s.ride || "car", paint: k, room: C.sayRoom(s.home || []), badges: i.badges || 0 }; return i; }
    // into the character's eyes and out again; the room stays, only the way of looking changes
    function walk(yes){ var h = o.h3(); if (!h || feet === yes || busy) return; busy = true; said(""); if (yes) TPSfx.preload(["walk", "walkOut"]); blink(function(){ return h.wander.walk(yes); }, function(){ busy = false; feet = yes; keys = {}; if (!yes) give(); paint(); quiet.wake(); if (late){ var w = late; late = 0; stop(w === 1); return; } if (yes) hint("tp_walked", "look.walkTouch", "look.walkMouse"); }); }
    // the eyes close and open again, and it is somebody else who looks: no flight through the furniture, and nobody waits while the room is measured
    function blink(then, open){
      if (matchMedia("(prefers-reduced-motion: reduce)").matches){ Promise.resolve(then()).then(open, open); return; }
      lids.hidden = false; void lids.offsetWidth; lids.classList.add("shut");
      setTimeout(function(){ Promise.resolve(then()).catch(function(){}).then(function(){ requestAnimationFrame(function(){ requestAnimationFrame(function(){ open(); lids.classList.remove("shut"); setTimeout(function(){ if (!lids.classList.contains("shut")) lids.hidden = true; }, 420); }); }); }); }, 230);
    }
    function push(){ var h = o.h3(), f = h && h.wander.legs, stick = keys.x || keys.y; if (!f || !feet || busy) return;
      if (stick) f.push(keys.x, keys.y, null); else f.push((keys.d ? 1 : 0) - (keys.a ? 1 : 0), (keys.w ? 1 : 0) - (keys.s ? 1 : 0), !!(fast && fast.on)); f.swing(clip((keys.r ? .8 : 0) - (keys.l ? .8 : 0) + (keys.u || 0)), keys.v || 0); }
    function clip(x){ return Math.max(-1, Math.min(1, x)); }
    // the pointer goes into the room and comes back
    function take(){ if (mine || !view.requestPointerLock) return; try { var q = view.requestPointerLock(); if (q && q.catch) q.catch(function(){}); } catch(e){} }
    function give(){ if (document.pointerLockElement === view) document.exitPointerLock(); }
    document.addEventListener("pointerlockchange", function(){ var now = document.pointerLockElement === view; if (now === mine) return; if (now && !(on && (feet || busy))){ document.exitPointerLock(); return; } mine = now; if (!now){ freed = Date.now(); if (on && feet && !busy) said(RRG.t("look.again")); } paint(); });
    document.addEventListener("mousemove", function(e){ if (!mine || !feet || busy) return; var h = o.h3(), f = h && h.wander.legs, x = e.movementX || 0, y = e.movementY || 0; if (!f || Math.abs(x) > 400 || Math.abs(y) > 400) return; f.look(-x * .0022, -y * .0022); used(); });      // now and then a browser reports one leap that nobody made
    view.addEventListener("pointerdown", function(e){ if (!on || !feet || busy || e.pointerType !== "mouse" || e.button) return; if (mine){ e.preventDefault(); e.stopPropagation(); pressed("middle"); used(); } else if (/^(CANVAS|IMG)$/.test(e.target.tagName) && document.pointerLockElement !== view)take(); }, true);
    function said(x){ how._soon = false; how.textContent = x; how.classList.toggle("on", !!x); clearTimeout(timer); if (x) timer = setTimeout(function(){ how.classList.remove("on"); }, 6000); }
    /* the door (way-out.js): pressed, or walked into. A no puts them a few steps back inside. On Home its file comes only now */
    function door(yes){
      if (way){ way.off(); way.w.stop(); way = null; } if (!yes) return;
      if (!window.TPWayOut){ if (VER && !door.asked){ door.asked = 1; var s = document.createElement("script"); s.src = "way-out.js" + VER; s.onload = function(){ if (on) door(true); }; document.head.appendChild(s); } return; }
      var h = o.h3(), id = function(){ return (o.photo && o.photo() || {}).id; }; if (!h) return;
      way = { off: TPWayOut.aim(h, id(), leave), w: TPWayOut.watch({ id: id, at: function(){ return feet && !busy && o.h3() === h && h.wander.legs ? h.wander.legs.at : null; }, ask: leave }) }; paint();
    }
    function leave(){
      var h = o.h3(), id = (o.photo && o.photo() || {}).id, f = feet && h && h.wander.legs; if (busy || cam || !h) return; keys = {}; lift(); if (f) f.push(0, 0); if (way) way.w.asked(); quiet.wake();
      TPWayOut.alone({ from: o.own ? "house" : "visit", back: pushed, at: function(){ return TPWayOut.seen(h.stage().C, view, id); }, no: function(){ if (f && feet && f.at.z < -1.1) f.go.apply(f, TPWayOut.inside(id, f.at)); } });
    }
    function start(shoot){
      var h = o.h3(); if (on || !h) return; on = true; back = document.activeElement; 
      clear(); root.classList.add("looking"); bar.hidden = false; go.hidden = true; paint(); o.size({ l: 0, t: 0, r: 0, b: 0 }); h.wander.on(true); h.wander.told = told; hand = over = null; aim.start(); quiet.start(); door(true); if (h.rest) h.rest(false);
      hint("tp_looked", "look.touch", "look.mouse"); done.focus({ preventScroll: true });
      try { history.pushState({ look: 1 }, ""); pushed = true; } catch(e){ pushed = false; } if (shoot === true) photo();
    }
    function stop(fromBack){
      if (!on) return; if (window.TPWayOut && TPWayOut.state().open) TPWayOut.state().open.end(); if (busy){ late = late || (fromBack ? 1 : 2); return; } if (feet){ feet = false; give(); busy = true; blink(function(){ return o.h3() && o.h3().wander.walk(false); }, function(){ busy = false; var w = late; late = 0; stop(fromBack || w === 1); }); return; }
      if (cam) cam.close(); on = false; door(false); keys = {}; aim.stop(); quiet.stop(); view.classList.remove("aims"); var h = o.h3(); if (h){ h.wander.on(false); h.wander.told = null; } root.classList.remove("looking"); hid.splice(0).forEach(function(x){ x[0].classList.remove("look-away"); x[0].inert = x[1]; }); bar.hidden = true; said("");
      o.size(); if (o.after) o.after(); paint(); var b = back && back.isConnected && back !== document.body ? back : go; b.focus({ preventScroll: true }); if (pushed && !fromBack){ pushed = false; history.back(); } pushed = false;
    }
    go.addEventListener("click", function(){ start(); }); pic.addEventListener("click", photo); done.addEventListener("click", function(){ stop(); }); outside.addEventListener("click", leave); step.addEventListener("click", function(e){ if (!feet && !busy && (e.pointerType ? e.pointerType === "mouse" : !matchMedia("(pointer: coarse)").matches)) take(); walk(!feet); });
    // the round pads: how far the thumb is from the middle is how fast. Each keeps its own finger, so both thumbs work at once
    var sticks = [[pad, "x", "y"], [eyes, "u", "v"]].map(function(q){ var p = q[0], knob = p.firstChild, id = 0;
      function thumb(e){ var b = p.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left) / r - 1, y = (e.clientY - b.top) / r - 1, l = Math.hypot(x, y) || 1, m = Math.min(1, l / .92); knob.style.transform = "translate(" + x / l * m * r * .56 + "px," + y / l * m * r * .56 + "px)"; p.style.setProperty("--push", m.toFixed(2)); keys[q[1]] = x / l * m; keys[q[2]] = -y / l * m; push(); used(); }
      function lift(e){ if (!id || e && (e.pointerId || 1) !== id) return; id = 0; p.classList.remove("held"); knob.style.transform = ""; p.style.setProperty("--push", 0); keys[q[1]] = keys[q[2]] = 0; push(); }
      p.addEventListener("pointerdown", function(e){ e.preventDefault(); if (id) return; id = e.pointerId || 1; p.classList.add("held"); try { p.setPointerCapture(e.pointerId); } catch(x){} thumb(e); }); p.addEventListener("pointermove", function(e){ if (id && (e.pointerId || 1) === id) thumb(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(n){ p.addEventListener(n, lift); }); p.addEventListener("contextmenu", function(e){ e.preventDefault(); });
      return lift; });
    function lift(){ sticks.forEach(function(f){ f(); }); }
    /* Shift, tapped or held (sprint.js); a tap lasts until they stand still */
    var fast = window.TPSprint({ changed: function(){ push(); } }); setInterval(function(){ if (!feet){ if (fast.on) fast.stop(); return; } fast.moving(!!(keys.w || keys.a || keys.s || keys.d)); }, 200);
    var WAY = { KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d", ArrowUp: "w", ArrowDown: "s", ArrowLeft: "l", ArrowRight: "r" };
    document.addEventListener("keyup", function(e){ fast.key(e, false); var k = WAY[e.code]; if (k && keys[k]){ keys[k] = 0; push(); } }, true);
    window.addEventListener("blur", function(){ keys = {}; fast.stop(); lift(); push(); });
    window.addEventListener("popstate", function(){ if (!on) return; pushed = false; if (cam){ cam.back(); try { history.pushState({ look: 1 }, ""); pushed = true; } catch(e){} return; } if (busy) late = 1; else stop(true); });
    // turning a phone or folding it changes the window: the room fills the new one too
    document.addEventListener("keydown", function(e){
      if (!on || e.altKey || e.ctrlKey || e.metaKey) return; var h = o.h3(), k = e.key, s = e.shiftKey ? .24 : .1; if (!h) return;
      if (feet) fast.key(e, true); if (feet && k === "Shift") return;
      if (feet && WAY[e.code]){ keys[WAY[e.code]] = 1; if (hand !== "mouse") hand = "key"; push(); e.preventDefault(); e.stopPropagation(); used(); return; }
      if (cam && (k === "Enter" || k === " " || e.code === "KeyE" || cam.el.classList.contains("shows") && k !== "Escape")) return;      // the camera's own buttons
      if (e.code === "KeyE"){ if (!e.repeat){ hand = hand === "mouse" && !feet ? hand : "key"; var at = where(); if (at){ aim.look(); pressed(at); } } e.preventDefault(); e.stopPropagation(); return; }      // for whoever uses no mouse
      if (k === "Escape"){ if (cam) cam.back(); else if (mine) give(); else if (Date.now() - freed > 350) stop(); } else if (feet) return; else if (k === "ArrowLeft") h.wander.turn(-s, 0); else if (k === "ArrowRight") h.wander.turn(s, 0); else if (k === "ArrowUp") h.wander.turn(0, s * .7); else if (k === "ArrowDown") h.wander.turn(0, -s * .7); else if (k === "+" || k === "=") h.wander.zoom(.86); else if (k === "-" || k === "_") h.wander.zoom(1.16); else return; if (k !== "Escape") hand = "key";
      e.preventDefault(); e.stopPropagation(); used();
    }, true);
    function used(){ if (how.classList.contains("on") && !how._soon){ how._soon = true;      /* once: whoever keeps steering would keep the line there for ever */ clearTimeout(timer); timer = setTimeout(function(){ how.classList.remove("on"); }, 2600); } }
    document.addEventListener("tp-lang-change", paint);
    return window.TPLookRound.last = { paint: paint, on: function(){ return on; }, start: start, stop: stop, used: used, h3: o.h3 };
  };
})();
