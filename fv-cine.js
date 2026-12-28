/* fv-cine.js — v2.102.0 · Fast & Victorious plays like a film (the owner, 24 Dec
   2026: "the game is cinematic in approach", "starts and ends
   satisfyingly"). One layer over the page, fv-cine.css; it never takes a tap,
   never moves the page and never holds anyone up: a new scene cuts the last.
   window.FVCine:
     count(n, o)  n = "ready" | 3 | 2 | 1; o = { ref, left, racers }
     go()         lights green, the grid launches, the picture opens
     cross(o)     you hand in: { big, sub, avatarId, late }
     winner(o)    a round's winner: { pre, name, sub, avatar }, a team: { avatars, team }
     score(el, pct, done)   the number runs up and lands
     lastStretch(text), edge(kind), rain(), after(fn), clear()
   Needs race-bar.js (the karts) and, for sound, sfx.js clips. With reduced
   motion every scene is a still card, and nothing runs, shakes or flashes. */
(function(){
  "use strict";
  function still(){ return typeof sdReducedMotion === "function" ? sdReducedMotion() : !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function snd(k, a, b){ try { if (window.TPSfx && TPSfx[k]) return TPSfx[k](a, b); } catch(e){} }
  function esc(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  var deep = false;   // the count is played by the real cars in 3D (race3d.js, grid)
  var root = null, scene = "", timers = [], anims = [], busyUntil = 0, waiting = [];
  function el(){
    if (root) return root;
    root = document.createElement("div");
    root.id = "fvCine"; root.setAttribute("aria-hidden", "true");
    document.body.appendChild(root);
    return root;
  }
  function q(s){ return root && root.querySelector(s); }
  function later(fn, ms){ timers.push(setTimeout(fn, ms)); }
  var SLAM = "cubic-bezier(.2,1.25,.35,1)";   // how a slammed thing falls, as in Stamp the Word
  /* Every movement goes through here, so a cut stops all of them. */
  function move(node, frames, opts){
    if (!node || !node.animate || still()) return null;
    // A scene with marks (offset) keeps to them: the easing goes on each step,
    // not over the whole, which would play the marks early.
    var EASE = "cubic-bezier(.22,.61,.21,1)", marked = frames.some(function(f){ return f.offset !== undefined; });
    if (marked) frames = frames.map(function(f){ return Object.assign({ easing: (opts && opts.easing) || EASE }, f); });
    var a = node.animate(frames, Object.assign({ fill: "both", easing: EASE }, opts, marked ? { easing: "linear" } : null));
    anims.push(a); return a;
  }
  function cut(){
    if (deep){ deep = false; try { Race3D.lineEnd(); } catch(e){} }
    if (scene === "fly") RaceTrack.land();
    timers.forEach(clearTimeout); timers = [];
    anims.forEach(function(a){ try { a.cancel(); } catch(e){} }); anims = [];
    if (root){ root.innerHTML = ""; root.removeAttribute("data-deep"); root.removeAttribute("data-on"); root.removeAttribute("data-scene"); }
    scene = "";
  }
  function open(name, html){
    cut(); el().innerHTML = html; root.setAttribute("aria-hidden", "true"); root.setAttribute("data-on", ""); root.setAttribute("data-scene", name); scene = name;
  }
  /* What must not talk over a scene waits for it (the winner after your own
     finish line). */
  function hold(ms){ busyUntil = Date.now() + ms; setTimeout(flush, ms + 10); }
  function flush(){ if (Date.now() < busyUntil) return; var w = waiting; waiting = []; w.forEach(function(f){ f(); }); }
  function after(fn){ if (Date.now() >= busyUntil) fn(); else waiting.push(fn); }

  function kart(r){
    var rec = (typeof avatarById === "function") && (avatarById(r.avatarId) || avatarById(DEFAULT_AVATAR_ID));
    var html = sdVehicleHTML(sdVehicleKey(r));
    return '<span class="rb-rig">' + html.replace('<img class="rb-av" alt="">', '<img class="rb-av" alt="" src="' + (rec ? avatarSrc(r) : "") + '">') + "</span>";
  }
  function spin(k, ms){ Array.prototype.forEach.call(k.querySelectorAll(".rb-w"), function(w){ move(w, [{ transform: "rotate(0)" }, { transform: "rotate(1440deg)" }], { duration: ms, easing: "ease-in" }); }); }

  /* ── The flight ──
     v2.290.0 (the owner, 25 Dec 2026: "B rolls with the map", "dramatic camera
     angles"): before a match's first race, a few seconds over the track that is
     about to be raced on. race-track.js flies it (land() ends it); here are its
     name, the bars and Skip. o = { id, name, left(), long, may(), skip() } */
  function fly(o){
    open("fly", '<div class="cn-cam"><div class="cn-fly"></div></div><div class="cn-bar t"></div><div class="cn-bar b"></div><div class="cn-title"><span>' + esc(o.ask) + "</span><b>" + esc(o.name) + "</b></div>");
    var b = document.createElement("button"); b.type = "button"; b.className = "cn-skip"; b.textContent = o.skipText; b.addEventListener("click", o.skip); root.appendChild(b);
    root.removeAttribute("aria-hidden"); root.querySelectorAll(":scope > :not(.cn-skip)").forEach(function(n){ n.setAttribute("aria-hidden", "true"); });
    (function may(){ if (scene !== "fly") return; b.hidden = !(o.may() && o.left() > 700); later(may, 200); })();
    if (window.TPTips && o.tip) TPTips.show("fv", o.tip);
    RaceTrack.fly(q(".cn-fly"), o.id, o.left, o.long);
    if (still()) root.querySelectorAll(".cn-bar").forEach(function(x){ x.style.transform = "none"; });
    move(q(".cn-bar.t"), [{ transform: "translateY(-101%)" }, { transform: "none" }], { duration: 420 });
    move(q(".cn-bar.b"), [{ transform: "translateY(101%)" }, { transform: "none" }], { duration: 420 });
    move(q(".cn-title span"), [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 120 });
    move(q(".cn-title b"), [{ transform: "scale(1.9)", opacity: 0, easing: SLAM }, { transform: "scale(.95)", opacity: 1, offset: .5 }, { transform: "scale(1)", opacity: 1 }], { duration: 420, delay: 330 });
    if (o.long - o.left() < 700) later(function(){ snd("clip", "boom", { gain: .5 }); }, 380);
  }

  /* ── The grid ── */
  /* The real cars, if they are ready. If they only become ready while "Get
     ready…" still stands, they take the flat grid's place then. */
  function deepen(o, left){
    root.setAttribute("data-deep", "");
    try { deep = !!(window.Race3D && Race3D.ok && Race3D.grid && o.racers && Race3D.grid({ box: q(".cn-deep"), rows: o.racers, left: Math.max(600, left),
      lights: function(){ return q(".cn-lights").getBoundingClientRect(); } })); } catch(e){ deep = false; }
    if (!deep) root.removeAttribute("data-deep");
    return deep;
  }
  var opened = null;
  if (document.addEventListener) document.addEventListener("race3d-line", function(){
    if (scene !== "count" || deep || !opened || q(".cn-num").firstChild) return;
    var left = opened.left - (performance.now() - opened.at);
    if (left > 2400 && deepen(opened.o, left)){ move(q(".cn-deep"), [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "linear" }); root.querySelectorAll(".cn-kart").forEach(function(k){ k.remove(); }); }
  });
  function grid(o){
    var rs = (o.racers || []).slice(0, 10), W = window.innerWidth, H = window.innerHeight;
    // my own kart on the front row, the rest in seat order behind it
    rs.sort(function(a, b){ return (b.me ? 1 : 0) - (a.me ? 1 : 0); });
    open("count",
      '<div class="cn-cam"><div class="cn-bg"></div><div class="cn-deep"></div><div class="cn-shade"></div><div class="cn-lines"></div>' +
      '<div class="cn-road"><div class="cn-startline"></div></div></div>' +
      '<div class="cn-stack"><div class="cn-top"><span class="cn-ready">' + esc(o.ready) + '</span><span class="cn-ref">' + esc(o.ref) + "</span></div>" +
      '<div class="cn-lights"><i></i><i></i><i></i></div><div class="cn-num"></div></div>' +
      '<div class="cn-bar t"></div><div class="cn-bar b"></div><div class="cn-flash"></div>');
    if (o.map){ var cam = q(".cn-cam"); cam.classList.add("at"); cam.setAttribute("data-map", o.map);   // v2.659.0: without 3D too you start at the track that was voted for
      cam.style.setProperty("--cn-pic", 'url("' + new URL(o.pic, document.baseURI).href + '")'); }
    opened = { o: o, left: o.left || 0, at: performance.now() };
    deepen(o, opened.left);
    var road = q(".cn-road"), rh = road.offsetHeight, rw = road.offsetWidth, rows = rs.length > 1 ? 2 : 1, cols = Math.ceil(rs.length / rows);
    var bar = q(".cn-bar.b").offsetHeight, laneH = (rh - bar - 14) / rows;
    var s = Math.min(laneH / (rows === 1 ? 46 : 52), (rw * .8) / (cols * 60 + 34), 3.4);
    if (!deep) rs.forEach(function(r, i){
      var k = document.createElement("div"); k.className = "cn-kart" + (r.me ? " me" : "") + (r.ghost ? " ghost" : "");
      var lane = rows === 1 ? 0 : (i % 2 ? 0 : 1), col = Math.floor(i / rows);
      k.innerHTML = '<i class="cn-puff"></i>' + kart(r) + ((r.me && rs.length > 1) || rs.length <= 4 && rs.length > 1 ? "<b>" + nameHTML(r) + "</b>" : "");
      k.style.left = (rw * .87 - (col + 1) * 60 * s - (lane ? 0 : 20 * s) + 26 * s - 26) + "px";
      k.style.bottom = (bar + (rows === 1 ? (laneH - 36 * s) / 2 : (1 - lane) * laneH + 13 * s)) + "px";
      k.style.transform = "scale(" + s.toFixed(3) + ")"; k._s = s; k.style.zIndex = lane ? 2 : 1;
      road.appendChild(k);
      // the engine shakes the body on its wheels, each kart in its own time
      move(k.querySelector(".rb-body"), [{ transform: "translate(0,0)" }, { transform: "translate(.5px,-1px) rotate(-.6deg)" }, { transform: "translate(-.4px,0) rotate(.4deg)" }], { duration: 95 + i * 9, iterations: Infinity, easing: "linear" });
      if (!r.ghost) move(k.querySelector(".cn-puff"), [{ transform: "translate(0,0) scale(.4)", opacity: .9 }, { transform: "translate(-16px,-9px) scale(1.7)", opacity: 0 }], { duration: 620 + i * 47, iterations: Infinity, easing: "ease-out", fill: "none" });
    });
    // the picture closes in until GO!
    var left = Math.max(600, o.left || 0);
    move(q(".cn-bg"), [{ transform: "scale(1)" }, { transform: "scale(1.2)" }], { duration: left, easing: "ease-in" });
    move(q(".cn-bar.t"), [{ transform: "translateY(-101%)" }, { transform: "none" }], { duration: 420 });
    move(q(".cn-bar.b"), [{ transform: "translateY(101%)" }, { transform: "none" }], { duration: 420 });
    move(q(".cn-ready"), [{ transform: "translateX(-60vw) skewX(-20deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2,1.3,.4,1)" });
    move(q(".cn-ref"), [{ transform: "translateX(60vw) skewX(-8deg)", opacity: 0 }, { transform: "skewX(-8deg)", opacity: 1 }], { duration: 480, delay: 110, easing: "cubic-bezier(.2,1.3,.4,1)" });
    if (!deep) move(q(".cn-lights"), [{ transform: "translate(0,-70vh)" }, { transform: "translate(0,0)" }], { duration: 560, delay: 200, easing: "cubic-bezier(.3,1.25,.5,1)" });
    if (still()) root.querySelectorAll(".cn-bar").forEach(function(b){ b.style.transform = "none"; });
    snd("clip", "grid", { gain: .42, at: Math.max(0, 5 - left / 1000) });
  }
  function count(n, o){
    if (scene !== "count") grid(o);
    if (n === "ready") return;
    if (window.TPTips) TPTips.leave();
    root.querySelectorAll(".cn-lights i").forEach(function(l, i){ l.classList.toggle("on", i < 4 - n); });
    q(".cn-num").innerHTML = "<span>" + n + "</span>";
    if (deep) try { Race3D.beat(n); } catch(e){}
    snd("clip", "boom", { gain: .7 });
    // v2.213.0: it touches down with the hit in the recording, and the camera with it
    move(q(".cn-num span"), [{ transform: "scale(2.2) rotate(8deg)", opacity: 0, easing: SLAM }, { transform: "scale(.9) rotate(-3deg)", opacity: 1, offset: .5 },
      { transform: "scale(1.05) rotate(0)", offset: .75 }, { transform: "scale(1)", opacity: 1 }], { duration: 380, easing: "ease-out" });
    move(q(".cn-cam"), [{ transform: "scale(1.05) rotate(" + (n % 2 ? .5 : -.5) + "deg)" }, { transform: "none" }], { duration: 420, delay: 45, fill: "none" });
    move(q(".cn-lines"), [{ opacity: .5, transform: "scale(.8)" }, { opacity: 0, transform: "scale(1.15)" }], { duration: 500, delay: 45 });
    root.querySelectorAll(".cn-kart").forEach(function(k, i){   // every kart strains at the line
      move(k.querySelector(".rb-rig"), [{ transform: "none" }, { transform: "translateX(3px) rotate(-3deg)", offset: .3 }, { transform: "none" }], { duration: 420, delay: 60 + i * 22, fill: "none" });
    });
  }
  function go(text){
    if (window.TPTips) TPTips.over();
    snd("stopClip", "grid"); snd("clip", "launch", { gain: .75 });
    if (scene !== "count"){ open("count", '<div class="cn-cam"><div class="cn-lines"></div></div><div class="cn-stack"><div class="cn-num"></div></div><div class="cn-flash"></div>'); }
    root.setAttribute("data-scene", "go"); scene = "go";
    if (deep){ try { Race3D.launch(); } catch(e){} move(q(".cn-deep"), [{ opacity: 1 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: 360, easing: "linear" }); later(function(){ if (deep){ deep = false; try { Race3D.lineEnd(); } catch(e){} } }, 380); }
    q(".cn-num").innerHTML = '<span class="go">' + esc(text) + "</span>";
    // a still card, but never in front of the box: only the word stays
    if (still()){ root.querySelectorAll("#fvCine > :not(.cn-stack), .cn-top, .cn-lights").forEach(function(c){ c.style.display = "none"; }); later(cut, 650); return; }
    move(q(".cn-num span"), [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1.18) rotate(-5deg)", opacity: 1, offset: .22 }, { transform: "scale(1) rotate(-3deg)", opacity: 1, offset: .68 }, { transform: "scale(1.7) rotate(-3deg)", opacity: 0 }], { duration: 760, easing: "ease-out" });
    move(q(".cn-flash"), [{ opacity: .6 }, { opacity: 0 }], { duration: 240 });
    move(q(".cn-lines"), [{ opacity: .9, transform: "scale(.7)" }, { opacity: .7, offset: .5 }, { opacity: 0, transform: "scale(1.6)" }], { duration: 620 });
    root.querySelectorAll(".cn-kart").forEach(function(k, i){
      var far = window.innerWidth * 1.25;
      move(k, [{ transform: "scale(" + k._s + ")" }, { transform: "translateX(-" + 7 * k._s + "px) scale(" + k._s * 1.04 + "," + k._s * .94 + ")", offset: .16 }, { transform: "translateX(" + far + "px) scale(" + k._s * 1.12 + "," + k._s * .95 + ")" }], { duration: 560, delay: i * 26, easing: "cubic-bezier(.6,0,.9,.6)" });
      spin(k, 500);
    });
    // The round is on already: the box behind this can be typed in from the
    // first instant and seen within a third of a second.
    move(q(".cn-bg"), [{ transform: "scale(1.2)", opacity: 1 }, { transform: "scale(1.65)", opacity: 0 }], { duration: 340, delay: 40, easing: "ease-in" });
    move(q(".cn-shade"), [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
    move(q(".cn-top"), [{ opacity: 1 }, { opacity: 0, transform: "translateY(-40px)" }], { duration: 200 });
    move(q(".cn-lights"), [{ transform: "translate(0,0)" }, { transform: "translate(0,-60vh)" }], { duration: 380, delay: 200, easing: "ease-in" });
    move(q(".cn-road"), [{ transform: "none" }, { transform: "translateY(110%)" }], { duration: 300, delay: 420, easing: "ease-in" });
    move(q(".cn-bar.t"), [{ transform: "none" }, { transform: "translateY(-101%)" }], { duration: 320, delay: 60 });
    move(q(".cn-bar.b"), [{ transform: "none" }, { transform: "translateY(101%)" }], { duration: 320, delay: 60 });
    later(cut, 790);
  }

  /* ── The finish line ── */
  function cross(o){
    var ms = o.late ? 1000 : 1250;
    if (tag){ clearTimeout(tagT); tag.style.visibility = "hidden"; }
    open("cross", '<div class="cn-dim"></div><div class="cn-lines"></div><div class="cn-slash"></div>' +
      '<div class="cn-words"><div><span class="cn-big">' + esc(o.big) + "</span>" + (o.sub ? '<span class="cn-sub">' + esc(o.sub) + "</span>" : "") + "</div></div>" +
      (o.late ? "" : '<div class="cn-pass"><div class="cn-kart">' + kart({ avatarId: o.avatarId, me: true }) + "</div></div>"));
    hold(ms);
    if (!o.late) snd("clip", "cross", { gain: .8 });
    if (still()){ q(".cn-dim").style.opacity = 1; var pk = q(".cn-pass"); if (pk) pk.remove(); later(cut, ms); return; }
    move(q(".cn-dim"), [{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .74 }, { opacity: 0, offset: .94 }, { opacity: 0 }], { duration: ms, easing: "linear" });
    move(q(".cn-slash"), [{ transform: "translateX(-112%) rotate(-4deg)" }, { transform: "rotate(-4deg)", offset: .2 }, { transform: "rotate(-4deg)", offset: .8, easing: "ease-in" }, { transform: "translateX(112%) rotate(-4deg)" }], { duration: ms });
    move(q(".cn-words"), [{ transform: "scale(2.6)", opacity: 0, offset: 0 }, { transform: "scale(2.6)", opacity: 0, offset: .25 }, { transform: "scale(.94)", opacity: 1, offset: .4 }, { transform: "scale(1)", opacity: 1, offset: .5 }, { transform: "scale(1.03)", opacity: 1, offset: .82, easing: "ease-in" }, { transform: "translateX(70vw)", opacity: 0 }], { duration: ms });
    move(q(".cn-lines"), [{ opacity: 0 }, { opacity: .5, transform: "scale(.9)", offset: .3 }, { opacity: 0, transform: "scale(1.4)" }], { duration: ms });
    var k = q(".cn-pass .cn-kart");
    if (k){
      var s = Math.min(6, Math.max(3.2, window.innerHeight / 170)), w = window.innerWidth;
      k.style.left = "0"; k.style.top = "0";
      move(k, [{ transform: "translate(-" + 60 * s + "px,-60%) scale(" + s + ")" }, { transform: "translate(" + (w + 60 * s) + "px,-60%) scale(" + s + ")" }], { duration: 620, delay: 40, easing: "cubic-bezier(.4,.1,.7,.9)" });
      spin(k, 620);
    }
    later(cut, ms);
  }

  /* ── A round's winner ── */
  function winner(o){
    after(function(){
      var ms = 1700;
      open("winner", '<div class="cn-dim"></div><div class="cn-lines"></div><div class="cn-slash ' + (o.team ? "tm-" + o.team : "gold") + '"></div><div class="cn-words' + (o.team ? " tm-" + o.team : "") + '"><div><div class="cn-who' + (o.avatars && o.avatars.length > 1 ? " many" : "") + '"><span class="cn-faces">' + (o.avatars || [o.avatar]).map(function(a){ return '<img alt="" src="' + esc(a) + '">'; }).join("") + '</span><span><span class="cn-pre">' +
        esc(o.pre) + '</span><span class="cn-big' + (String(o.name).length > 9 ? " long" : "") + '">' + esc(o.name) + (o.sign || "") + '</span><span class="cn-sub">' + esc(o.sub) + "</span></span></div></div></div>");
      hold(ms);
      if (o.me){ snd("clip", "fanfare", { gain: .7 }); snd("clip", "cheer", { gain: .45 }); rain(); }
      else snd("play", "finish");
      if (still()){ q(".cn-dim").style.opacity = 1; later(cut, ms); return; }
      move(q(".cn-dim"), [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: ms, easing: "linear" });
      move(q(".cn-lines"), [{ opacity: 0 }, { opacity: .55, transform: "scale(.9)", offset: .2 }, { opacity: .25, transform: "scale(1.1) rotate(5deg)", offset: .8 }, { opacity: 0, transform: "scale(1.3) rotate(6deg)" }], { duration: ms });
      move(q(".cn-slash"), [{ transform: "translateX(-112%) rotate(-4deg)" }, { transform: "rotate(-4deg)", offset: .16 }, { transform: "rotate(-4deg)", offset: .86, easing: "ease-in" }, { transform: "translateX(112%) rotate(-4deg)" }], { duration: ms });
      move(q(".cn-who img"), [{ transform: "scale(0) rotate(-40deg)", offset: 0 }, { transform: "scale(0) rotate(-40deg)", offset: .1 }, { transform: "scale(1.16) rotate(6deg)", offset: .26 }, { transform: "none", offset: .34 }, { transform: "scale(1.04)" }], { duration: ms });
      move(q(".cn-who > span"), [{ transform: "translateX(60vw)", opacity: 0, offset: 0 }, { transform: "translateX(60vw)", opacity: 0, offset: .12 }, { transform: "none", opacity: 1, offset: .3 }, { transform: "translateX(-8px)", opacity: 1 }], { duration: ms });
      move(q(".cn-words"), [{ opacity: 1, transform: "none", offset: 0 }, { opacity: 1, transform: "none", offset: .86 }, { opacity: 0, transform: "translateX(60vw)", offset: 1 }], { duration: ms, easing: "ease-in" });
      later(cut, ms);
    });
  }

  /* ── The score runs up and lands ── */
  var run = 0;
  function score(node, pct, done){
    var my = ++run, end = function(){ node.textContent = pct + "%"; node.removeAttribute("aria-label"); if (done) done(); };
    if (still() || !(pct > 0)){ end(); return; }
    node.setAttribute("aria-label", pct + "%"); node.textContent = "0%";
    after(function(){
      var t0 = performance.now(), ms = 350 + pct * 6.5, shown = 0, tickAt = 0;
      (function step(now){
        if (my !== run) return;
        var f = Math.min(1, Math.max(0, (now - t0) / ms)), v = Math.round(pct * (1 - Math.pow(1 - f, 2.2)));
        if (v !== shown){ shown = v; node.textContent = v + "%"; if (now - tickAt > 48){ tickAt = now; snd("play", "tick"); } }
        if (f < 1){ requestAnimationFrame(step); return; }
        end(); snd("clip", "boom", { gain: .5 });
        if (node.animate) node.animate([{ transform: "scale(1.55) rotate(-5deg)", easing: SLAM }, { transform: "scale(.95)" , offset: .5, easing: "ease-out" }, { transform: "none" }], { duration: 340 });
      })(t0);
    });
  }
  function scoreStop(){ run++; }

  /* ── The last stretch ── */
  var tag = null, edgeEl = null, tagT = 0;
  function edge(kind){
    if (!edgeEl){ if (!kind) return; edgeEl = document.createElement("div"); edgeEl.id = "fvEdge"; edgeEl.setAttribute("aria-hidden", "true"); document.body.appendChild(edgeEl); }
    edgeEl.classList.toggle("on", !!kind); edgeEl.classList.toggle("hot", kind === "hot");
  }
  function lastStretch(text){
    if (!tag){ tag = document.createElement("div"); tag.id = "fvTag"; tag.setAttribute("aria-hidden", "true"); document.body.appendChild(tag); }
    tag.textContent = text; tag.style.visibility = "visible"; clearTimeout(tagT); edge("gold");
    snd("clip", "stretch", { gain: .45 });
    if (tag.animate && !still()) tag.animate([{ transform: "translateX(-50%) translateX(-80vw) skewX(-20deg)" }, { transform: "translateX(-50%) skewX(-8deg)", offset: .16 }, { transform: "translateX(-50%) skewX(-8deg)", offset: .85, easing: "ease-in" }, { transform: "translateX(-50%) translateX(90vw) skewX(-20deg)" }], { duration: 1700, easing: "cubic-bezier(.2,1.2,.4,1)" });
    tagT = setTimeout(function(){ tag.style.visibility = "hidden"; }, 1690);
  }

  /* ── Paper over the whole screen: one canvas, one loop, gone when it lands ── */
  var rainRun = 0;
  function rain(){
    if (still()) return;
    var my = ++rainRun, cv = document.getElementById("fvConfetti") || document.createElement("canvas"), W = window.innerWidth, H = window.innerHeight;
    cv.id = "fvConfetti"; cv.setAttribute("aria-hidden", "true"); cv.width = W; cv.height = H; document.body.appendChild(cv);
    var c = cv.getContext("2d"); if (!c){ cv.remove(); return; }
    var col = ["#FFC21A", "#E8352B", "#1450C8", "#FFFFFF", "#38B26A"], N = W < 700 ? 90 : 170, p = [], i;
    for (i = 0; i < N; i++){ var L = i % 2;   // two cannons, from the lower corners
      p.push({ x: L ? -10 : W + 10, y: H * (.72 + Math.random() * .2), vx: (L ? 1 : -1) * (W * (.25 + Math.random() * .75)), vy: -H * (.75 + Math.random() * .75), s: 6 + Math.random() * 8, r: Math.random() * 6, w: (Math.random() - .5) * 14, c: col[i % 5], d: Math.random() * .25 }); }
    var last = performance.now(), t = 0;
    (function f(now){
      if (my !== rainRun) return;
      var dt = Math.min(.04, Math.max(0, (now - last) / 1000)); last = now; t += dt; c.clearRect(0, 0, W, H);
      if (t > 3.6){ cv.remove(); return; }
      p.forEach(function(q){ if (t < q.d) return; q.vx *= 1 - 1.5 * dt; q.vy = Math.min(H * .34, q.vy + H * 1.25 * dt); q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.w * dt;
        c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.scale(1, Math.cos(q.r * 1.7)); c.globalAlpha = Math.min(1, (3.6 - t) / .8); c.fillStyle = q.c; c.fillRect(-q.s / 2, -q.s / 3, q.s, q.s * .66); c.restore(); });
      requestAnimationFrame(f);
    })(last);
  }
  function rainStop(){ rainRun++; var cv = document.getElementById("fvConfetti"); if (cv) cv.remove(); }

  function clear(){
    if (window.TPTips) TPTips.over();
    cut(); scoreStop(); rainStop(); edge(""); waiting = []; busyUntil = 0;
    if (tag){ clearTimeout(tagT); tag.style.visibility = "hidden"; }
    snd("stopClip");
  }
  window.FVCine = { fly: fly, count: count, go: go, cross: cross, winner: winner, score: score, scoreStop: scoreStop, lastStretch: lastStretch, edge: edge, rain: rain, after: after, clear: clear, scene: function(){ return scene; },
    CLIPS: ["grid", "boom", "launch", "stretch", "cross", "roll", "fanfare", "cheer", "fly-sweep", "fly-pass-1"] };
})();
