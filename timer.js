/* timer.js — the one timer of all three games.
   The owner, 26 Dec 2026: "during voting time, timer needs to be dramatic and
   obvious! Not just in voting time but usually everywhere".
   An alarm clock at the top of the screen with the time in it, and a bar that
   closes in on it from both sides. It stands there however far the page is
   scrolled and whether a phone's keyboard is open or not. Calm and blue at
   first; at thirty seconds it jumps, turns yellow and grows; in the last ten it
   is red, bigger, rings and beats once a second; the last three are the biggest.
     TPTimer.show({ key, ends, total, now, early, intro, still, calm, room, film, slam, edge, mine })
       again and again while the moment lasts (a few times a second is right)
       key    which moment this is; another key is another timer
       ends   when it is over, on the room's own clock; now() reads that clock
       total  how long it was from the start, so that the bar begins full (left
              out: as long as it still was when this page first saw it)
       early  the words, by their key, for everybody being in before the time
       intro  the words, by their key, that it opens with where it comes in the
              middle of something ("The first one is home!"), then the number
       calm   people type or tap words now: it stays inside its strip
       room   the page makes room for it at the top (only from a moment's start)
       film   the last ten seconds have a film and sounds of their own
              (impostor-count.js): this only strikes with it, and leaves zero to it
       slam   zero alone belongs to the page (Stamp's own stamp): this just goes
       edge   false: the page has dark edges of its own for this moment
       mine   false: this person is done, or only watches, and hears nothing
     TPTimer.over({ key, stay })   the moment is over. Before time: a tick and those
              words, the bar snaps shut. At zero: "Time's up!". A show() with
              another key says the same, and so does an end that is suddenly a
              second or two away because everybody is done; the next timer waits until this one closed.
              stay: another timed moment follows, so the page keeps the room.
     TPTimer.stop()   gone at once: a room left, a round called off.
   Rules it keeps:
     · one clock for everyone: it strikes on the room's seconds, never on this
       page's own count, and whoever comes late gets the second that is on;
     · it knows no role and no name;
     · the bar is moved by the browser alone, not by this script frame by frame:
       it costs a slow phone nothing while somebody types;
     · with reduced motion it steps once a second and nothing shakes;
     · it takes no tap; screen readers hear the start, 30, 10 and the end.
   A moment with a time limit that doesn't use it fails tests/check-v2-timer.js. */
(function(){
  "use strict";
  var WARN = 30, LAST = 10, FINAL = 3, longest = 4;
  var o = null, key = "", ends = 0, shownAt = 0, sec = -1, heat = -1, tickT = 0, shutT = 0, lastEnds = 0, full = 0, closing = false, gone = "", goneEnds = 0, introT = 0, looks = 0, roomFor = "";
  var el = null, clock, inner, num, ring, edge = null, say, runs = [], anims = [], laid = 0, struck = [];
  function doc(){ return document.documentElement; }
  function t(k, p){ return RRG.t(k, p); }
  function sound(n, opt){ var S = window.TPSfx; if (S && S.play) try { S.play(n, opt); } catch(e){} }
  function still(){ if (o && typeof o.still === "boolean") return o.still; try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }
  function left(){ return ends - o.now(); }

  // Both bells stand whole on top of the box, each on its own neck, the hammer between them (the owner, 26 Dec 2026: "the alarm
  // clocks bells can at least completely show"). 100 units are the height of the box; its upper edge lies at 60.
  function line(d, w){ return '<path class="w" style="stroke-width:' + (w + 5) + '" d="' + d + '"/><path class="k" style="stroke-width:' + w + '" d="' + d + '"/>'; }
  function bell(side, x, tilt){
    var dome = "M-25 0a25 25 0 0 1 50 0z", rim = "M-29 4h58";
    return '<g class="' + side + '"><g transform="translate(' + x + ' 37)rotate(' + tilt + ')">' + line("M0 6V32", 9) + '<circle class="k" cy="-28" r="3" style="stroke:#FFF;stroke-width:11"/><path class="w" style="stroke-width:10" d="' + dome + '"/><path class="w" style="stroke-width:16" d="' + rim + '"/>' +
      '<circle cy="-28" r="6"/><path class="k g" style="stroke-width:5.5" d="' + dome + '"/><path class="o" d="M10 -20A22.5 22.5 0 0 1 22 -3H12A34 34 0 0 0 10 -20z"/><path class="s" d="M-15 -7a18 18 0 0 1 10-10"/><path class="k" style="stroke-width:11.5" d="' + rim + '"/><path class="y" d="' + rim + '"/></g></g>';
  }
  var BELLS = '<svg class="tt-bells" viewBox="0 0 190 66"><g class="h">' + line("M95 66V24", 6) + line("M85 20h20", 11) + '</g>' + bell("l", 48, -11) + bell("r", 142, 11) + '</svg>', UP = .6;   // how far they stand up, in heights of the box
  function build(){
    if (el) return;
    el = document.createElement("div"); el.className = "tt"; el.id = "tpTimer"; el.hidden = true; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="tt-bar"><span class="tt-half l"><i class="tt-fill"></i></span><span class="tt-half r"><i class="tt-fill"></i></span></div>' +
      '<div class="tt-clock"><i class="tt-ring"></i><div class="tt-in">' + BELLS + '<div class="tt-plate"><i class="tt-face"></i><span class="tt-num"></span></div></div></div>';
    clock = el.querySelector(".tt-clock"); inner = el.querySelector(".tt-in"); num = el.querySelector(".tt-num"); ring = el.querySelector(".tt-ring");
    runs = [[el.querySelector(".tt-half.l .tt-fill"), 1], [el.querySelector(".tt-half.r .tt-fill"), -1]];
    say = document.createElement("p"); say.className = "tt-say"; say.setAttribute("role", "status");
    document.body.appendChild(el); document.body.appendChild(say);
    window.addEventListener("resize", again); window.addEventListener("orientationchange", again);
    if (window.visualViewport){ visualViewport.addEventListener("resize", again); visualViewport.addEventListener("scroll", follow); }
  }

  // ── Where it stands ──
  // Between what stands left and right in the bar at the top if there is room, else in a strip of its own right under
  // that bar. With a phone's keyboard up, or a phone on its side, small and inside the bar.
  function box(e){ var r = e && e.getBoundingClientRect(); return r && r.width > 1 && r.height > 1 ? r : null; }
  function top(){
    var W = doc().clientWidth, L = 0, R = W, B = 0, bar = document.getElementById("roundbar"), round = !!box(bar), kids = [];
    if (!round) bar = document.getElementById("topbar");
    if (bar && box(bar)) kids = [].slice.call(bar.children);
    var pill = document.querySelector(round ? ".sd-chat-pill" : ".at-bell"); if (pill) kids.push(pill);
    kids.forEach(function(k){
      var r = box(k); if (!r || getComputedStyle(k).visibility === "hidden") return;   // the notification bell rests during a round: its place is free, or the chat button has it
      if (k.classList.contains("round-label")){ var q = document.createRange(); q.selectNodeContents(k); var x = q.getBoundingClientRect(); if (!x.width) return; r = { left: r.left, right: Math.min(r.right, x.right), top: r.top, bottom: r.bottom, width: x.width }; }
      else if (r.top > 80) return;   // the chat button at the foot of the page
      if (r.left + r.width / 2 < W / 2) L = Math.max(L, r.right); else R = Math.min(R, r.left);
      B = Math.max(B, r.bottom);
    });
    return { W: W, L: L, R: R, B: round ? box(bar).bottom : B, round: round };
  }
  function place(){
    if (!el || !o || el.hidden) return;
    laid = performance.now();
    var q = top(), H = window.innerHeight, small = doc().classList.contains("kb-open") || H < 430, gap = q.R - q.L, at, x0, x1, y, h, s = el.style;
    if (gap >= 380 && !(small && q.W < 700)){ at = "row"; x0 = q.L + 14; x1 = q.R - 14; var half = Math.min(q.W / 2 - x0, x1 - q.W / 2); if (half >= 170){ x0 = q.W / 2 - half; x1 = q.W / 2 + half; }   // in the middle of the page, unless what stands beside it leaves too little
      h = H < 430 ? 40 : H < 700 ? 50 : 56; y = Math.max(h * UP + 5, q.B / 2 - h * .5); }
    else if (small){ at = "slim"; h = 33; x0 = 0; x1 = q.W; y = (gap >= 104 ? Math.max(4, (q.round ? q.B : q.B + 8) / 2 - h * (1 + UP) / 2) : q.B + 6) + h * UP; s.setProperty("--ttx", (gap >= 104 ? (q.L + q.R) / 2 : q.W / 2) + "px"); s.setProperty("--ttline", (q.B - y) + "px"); }
    else { at = "own"; x0 = 12; x1 = q.W - 12; h = q.W < 700 ? 50 : 56; var free = Math.min(q.W / 2 - q.L, q.R - q.W / 2) > h * 1.1; y = q.B + (free ? h * .22 + 3 : h * UP + 6); }   // the bells reach up between the logo and the name if there is room, else they stand under both
    el.dataset.place = at; s.left = x0 + "px"; s.width = (x1 - x0) + "px"; s.top = y + "px";
    s.setProperty("--tth", h + "px"); s.setProperty("--ttb", (at === "slim" ? 9 : Math.round(h * .42)) + "px"); s.setProperty("--ttw", wide(h) + "px");   // the bar ends where the clock begins, also once that has grown
    doc().classList.add("tt-on"); doc().classList.toggle("tt-own", at === "own"); doc().style.setProperty("--tt-foot", Math.ceil(y + h * 1.14) + "px");
    make(at === "slim" ? 0 : y + h + 12);
  }
  // as wide as the longest time this moment can show, with clear space on both sides; it stays so to the end
  function wide(h){ return Math.round(h * Math.max(2.08, ((longest - 1) * .54 + .3) * .8 + .52)); }
  // the room the page makes: only what is missing between the clock and the first thing on the page
  function make(foot){
    var root = document.getElementById("stageRoot"), on = !!(o && o.room && root && foot), h = doc();
    if (!on){ if (h.classList.contains("tt-room")){ h.classList.remove("tt-room"); h.style.removeProperty("--tt-room"); } return; }
    var size = key + "|" + h.clientWidth + "x" + window.innerHeight, up = 0; for (var e = root; e; e = e.offsetParent) up += e.offsetTop;   // where it rests, not where it is while it slides in
    if (size === roomFor && h.classList.contains("tt-room") && up >= foot - 1) return;   // once made it stays: the words below may not move. Unless what stood above them has gone, as the first page does after a refresh, and the clock would lie on them
    roomFor = size;
    var had = h.classList.contains("tt-room") ? parseFloat(h.style.getPropertyValue("--tt-room")) || 0 : 0, need = Math.max(0, Math.ceil(foot - (up - had)));
    if (need !== had || !h.classList.contains("tt-room")){ h.style.setProperty("--tt-room", need + "px"); h.classList.add("tt-room"); }
  }
  var laying = 0;
  function again(){ if (laying || !o) return; laying = requestAnimationFrame(function(){ laying = 0; place(); follow(); }); }
  // an iPhone slides the page under its keyboard, and what is fixed to the top slides out with it
  function follow(){ var v = window.visualViewport; if (!el || !v) return; var y = Math.abs(v.scale - 1) < .02 ? Math.round(v.offsetTop) : 0; el.style.transform = y > 0 ? "translateY(" + y + "px)" : ""; }

  // ── The bar: from here to zero in one go, moved by the browser itself ──
  function burn(){
    anims.forEach(function(a){ a.cancel(); }); anims = [];
    var l = Math.max(0, left()), gone = Math.min(100, Math.max(0, 100 - l / Math.max(1000, o.total || full) * 100)), calm = still();
    runs.forEach(function(r){
      r[0].style.transform = "translateX(" + (gone * r[1]).toFixed(2) + "%)";
      if (!calm && r[0].animate) anims.push(r[0].animate([{ transform: "translateX(" + gone * r[1] + "%)" }, { transform: "translateX(" + 100 * r[1] + "%)" }], { duration: Math.max(1, l), fill: "forwards", easing: "linear" }));
    });
    lastEnds = performance.now() + l;
  }
  function snapShut(){
    var from = runs.map(function(r){ return getComputedStyle(r[0]).transform; }); anims.forEach(function(a){ a.cancel(); }); anims = [];
    runs.forEach(function(r, i){ r[0].style.transform = "translateX(" + 100 * r[1] + "%)"; if (!still() && r[0].animate) r[0].animate([{ transform: from[i] }, { transform: "translateX(" + 100 * r[1] + "%)" }], { duration: 240, easing: "cubic-bezier(.5,0,.9,.5)" }); });
  }

  // ── The number ──
  function asText(s){ return s >= 60 ? Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2) : String(s); }
  function figures(s){
    var txt = asText(s);
    num.innerHTML = txt.split("").map(function(c){ return c === ":" ? '<b class="c">:</b>' : "<b>" + c + "</b>"; }).join(""); num.classList.toggle("big", s < 60);
  }
  function words(text, tick){ el.classList.add("tt-words"); num.classList.remove("big"); num.innerHTML = (tick ? '<span class="tp-ic tp-ic-check"></span>' : "") + "<span></span>"; num.lastChild.textContent = text; }
  function hot(s){ return s <= FINAL ? 3 : s <= LAST ? 2 : s <= WARN && Math.max(o.total || 0, full) >= 45000 ? 1 : 0; }
  function kick(big){   // the clock is struck
    if (still() || !inner.animate) return;
    inner.animate([{ transform: "scale(" + big + ")" }, { transform: "scale(.96)", offset: .55 }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.7,.3,1)" });
  }
  function wave(){ if (!still() && ring.animate) ring.animate([{ opacity: .9, transform: "scale(.45)" }, { opacity: 0, transform: "scale(1.25)" }], { duration: 620, easing: "cubic-bezier(.15,.7,.3,1)" }); }
  function glow(s, hit){
    if (o.film || o.edge === false || s > LAST){ if (edge) edge.style.opacity = 0; return; }
    if (!edge){ edge = document.createElement("div"); edge.className = "tt-edge"; edge.setAttribute("aria-hidden", "true"); document.body.appendChild(edge); }
    var k = o.calm ? .5 : .55 + .45 * (LAST - s) / LAST; edge.style.opacity = k;
    if (hit && !still() && edge.animate) edge.animate([{ opacity: Math.min(1, k + .3) }, { opacity: k }], { duration: 700, easing: "ease-out" });
  }
  function tell(k, p){ say.textContent = ""; say.textContent = t(k, p); }
  function draw(s, hit){
    var h = hot(s), rose = h > heat && heat >= 0; sec = s; heat = h; if (!introT) figures(s); el.dataset.heat = h;
    if (still()) burn();
    glow(s, hit);
    if (!hit) return;
    struck.push([s, Math.round(left())]);
    if (rose && h === 1){ kick(1.5); wave(); tell("tm.left", { n: s }); if (o.mine !== false){ sound("stTock"); setTimeout(function(){ if (o && heat === 1) sound("stTockHi"); }, 320); } }
    else if (s <= LAST && s > 0){
      kick(o.calm ? 1.12 : s <= FINAL ? 1.3 : 1.18); if (s === LAST || s <= FINAL) wave(); if (s === LAST) tell("tm.left", { n: s });
      if (!o.film && o.mine !== false) sound(s <= FINAL ? "stTockHi" : "stTock", s <= FINAL ? {} : { soft: s > 5 });
    }
  }
  function beat(){
    clearTimeout(tickT); if (!o) return;
    var l = left(), s = Math.max(0, Math.ceil(l / 1000));
    // struck at the start of its second; whoever comes in the middle of one sees it without the blow
    if (s !== sec) draw(s, !document.hidden && sec > s && s * 1000 - l < 300);
    if (performance.now() - shownAt > 4000 && !document.hidden){ stop(); return; }   // nobody has asked for it for a while: its moment is gone
    if (performance.now() - laid > (++looks < 4 ? 700 : 5000)) place();   // what stands beside it can come a moment later
    if (l > 0) tickT = setTimeout(beat, Math.max(20, l - (s - 1) * 1000 + 4));
  }

  function show(opts){
    if (typeof opts.ends !== "number" || !document.body) return;
    build();
    if (o && opts.key !== key) over({ stay: !!opts.room });   // the next moment has begun
    if (closing || (opts.key === gone && Math.abs(opts.ends - goneEnds) < 40)) return;   // it is asked for again in a moment; one that has closed stays closed
    if (o && opts.ends < ends - 3000 && opts.ends - opts.now() > 0 && opts.ends - opts.now() < 2500){ ends = opts.ends; over({ early: true, stay: true }); return; }
    shownAt = performance.now();
    var fresh = opts.key !== key || !o;
    if (fresh && opts.ends - opts.now() <= 0) return;
    o = opts; if (!fresh && Math.abs(opts.ends - ends) < 40 && Math.abs(performance.now() + opts.ends - opts.now() - lastEnds) < 150){ el.classList.toggle("calm", !!opts.calm); return; }
    ends = opts.ends;
    var most = asText(Math.ceil(Math.max(opts.total || 0, ends - opts.now()) / 1000)).length, wider = most > longest; longest = fresh ? Math.max(4, most) : Math.max(longest, most);
    if (wider && !fresh) place();
    if (fresh){
      clearTimeout(shutT); looks = 0; key = opts.key; full = opts.ends - opts.now(); sec = heat = -1; struck = []; el.className = "tt"; el.hidden = false;
      el.classList.toggle("still", still()); el.classList.toggle("lit", opts.edge === false); el.classList.toggle("calm", !!opts.calm); place(); follow(); again();   // and once more before anything is drawn: what stands beside it is often written in the same moment
      if (!still() && el.animate) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 }), clock.animate && inner.animate([{ transform: "translateY(-60px)" }, { transform: "translateY(4px)", offset: .6 }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.3,1)" });
      tell("tm.left", { n: Math.ceil(left() / 1000) }); clearTimeout(introT); introT = 0;
      if (opts.intro && left() > 12000){ el.classList.add("say"); words(t(opts.intro)); introT = setTimeout(function(){ introT = 0; el.classList.remove("say", "tt-words"); if (o){ figures(sec); kick(1.3); } }, 1700); }
    }
    burn(); beat();
  }
  function over(opts){
    if (!o || (opts && opts.key && opts.key !== key)) return;
    var early = !!(opts && opts.early) || left() > 700, film = o.film || o.slam, watch = o.mine === false, text = early ? t(o.early || "tm.in") : t("sd.cnTime");
    if (window.TPTurn) TPTurn.done(); clearTimeout(tickT); if (edge) edge.style.opacity = 0;
    gone = key; goneEnds = ends; clearTimeout(introT); introT = 0; el.classList.remove("say", "tt-words");
    if (document.hidden || (film && !early)){ var slam = o.slam; o = null; key = ""; rest(); if (slam) shutT = setTimeout(stop, 2500); else make(0); return; }   // under the page's own hit nothing moves yet

    doc().classList.add("tt-shut");   // a film's title waits this second under the clock's last word
    snapShut(); sec = -1; el.dataset.heat = 0; el.classList.add(early ? "in" : "up");
    words(text, early); say.textContent = text;
    kick(1.35); wave(); if (!watch || early) sound(early ? "ready" : "stTime");
    o = null; key = ""; closing = true; if (!opts || !opts.stay) make(0);
    clearTimeout(shutT); shutT = setTimeout(function(){ el.classList.add("gone"); shutT = setTimeout(function(){ rest(); shutT = setTimeout(stop, 1500); }, 220); }, 1150);
  }
  function rest(){ closing = false; doc().classList.remove("tt-on", "tt-own", "tt-shut"); anims.forEach(function(a){ a.cancel(); }); anims = []; el.hidden = true; el.className = "tt"; if (edge) edge.style.opacity = 0; say.textContent = ""; }
  function stop(){
    if (window.TPTurn) TPTurn.done(); clearTimeout(tickT); clearTimeout(shutT); clearTimeout(introT); introT = 0; o = null; key = ""; sec = heat = -1;
    if (el){ rest(); make(0); }
  }
  document.addEventListener("visibilitychange", function(){ if (!document.hidden && o){ sec = heat = -1; shownAt = performance.now(); burn(); beat(); } });
  // how far down it reaches at its biggest, for whoever wants to stay clear of it
  function foot(){ if (!o || !el || el.hidden) return 0; var h = parseFloat(el.style.getPropertyValue("--tth")) || 0; return Math.ceil(parseFloat(el.style.top) + h * (el.dataset.place === "slim" ? 1 : el.dataset.place === "own" ? 1.36 : 1.6) + 8); }
  window.TPTimer = { foot: foot, show: show, over: over, stop: stop, on: function(){ return o ? key : ""; }, struck: function(){ return struck.slice(); } };
  if (window.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(["stTock", "stTockHi", "stTime"]);
})();
