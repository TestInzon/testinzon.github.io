/* stamp-film.js — v2.101.0 · Stamp the Word as a film
   ─────────────────────────────────────────────────────
   The owner, 24 Dec 2026: "always … satisfying start and end … satisfying
   sound … triple AAA animation", "cinematic … Apply this mindset to all
   the games". The heavy moments of a round, each a stamp landing:
   · the title card and the count (wide-screen bars, stamp-film.css);
   · every word: an ink ring, its points rising;
   · 5, 10 and 20 in a row; a finished verse sealed and sent off;
   · the last ten seconds; time up; the score landing; a new best.
   Rules it keeps: it never holds up play (the next verse is live under
   the sealed one, nothing here takes a tap), it moves only transform and
   opacity, every piece removes itself, and with reduced motion the words
   show without moving and nothing shakes. The page works without it. */
(function(){
"use strict";
if (typeof document === "undefined" || !document.createElement) return;
var layer = null, lastSec = 0;
function calm(){ try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }
function sound(name, o){ try { if (window.TPSfx) window.TPSfx.play(name, o); } catch(e){} }
function make(cls, parent, text){
  var el = document.createElement("div");
  el.className = cls;
  if (text !== undefined) el.textContent = text;
  parent.appendChild(el);
  return el;
}
function gone(el, ms){ setTimeout(function(){ if (el.parentNode) el.parentNode.removeChild(el); }, ms); }
function L(){
  if (layer) return layer;
  layer = make("sf-layer", document.body);
  layer.setAttribute("aria-hidden", "true");
  make("sf-bar sf-top", layer); make("sf-bar sf-bottom", layer); make("sf-edge", document.body).setAttribute("aria-hidden", "true");
  return layer;
}
function again(el, cls){ if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function shake(el, hard){
  if (!el || calm()) return;
  var cls = hard ? "sf-shake-hard" : "sf-shake";
  el.classList.remove("stage-enter");   // v2.273.0: or the panel comes in once more each time the shake lets go of it
  again(el, cls);
  setTimeout(function(){ el.classList.remove(cls); }, 420);
}
function centre(el){ var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
function at(el, x, y){ el.style.left = Math.round(x) + "px"; el.style.top = Math.round(y) + "px"; return el; }
function ring(x, y, big){
  if (calm()) return;
  gone(at(make("sf-ring" + (big ? " sf-big" : ""), L()), x, y), big ? 700 : 460);
}
/* Flecks of ink and gold thrown out by a heavy stamp. */
function flecks(x, y, n, spread){
  if (calm()) return;
  for (var i = 0; i < n; i++){
    var f = at(make("sf-fleck", L()), x, y), a = Math.PI * 2 * (i / n) + Math.random() * 0.5, d = spread * (0.55 + Math.random() * 0.6);
    f.setAttribute("data-f", String(i % 4));
    f.style.setProperty("--dx", Math.round(Math.cos(a) * d) + "px");
    f.style.setProperty("--dy", Math.round(Math.sin(a) * d * 0.8) + "px");
    f.style.setProperty("--r", Math.round(Math.random() * 360) + "deg");
    gone(f, 760);
  }
}
/* v2.213.0: what is slammed or sealed first touches its place about 55 ms after it
   starts (stamp-film.css); its recording hits then, and so do the ring, the ink and the
   shake. They used to come up to a tenth of a second behind. tests/beats.mjs measures it. */
var LANDS = 55;
/* A word slammed on the middle of the screen. */
function slam(text, opts){
  opts = opts || {};
  var hold = opts.hold || 900;
  var old = L().querySelector(".sf-slam");
  if (old) old.parentNode.removeChild(old);
  var el = make("sf-slam" + (opts.cls ? " " + opts.cls : ""), L());
  make("sf-slam-in", el, text);
  sound(opts.sound || "stSlam");
  setTimeout(function(){
    if (!el.parentNode) return;
    var c = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    ring(c.x, c.y, true); flecks(c.x, c.y, 18, Math.min(320, window.innerWidth * 0.42));
    shake(opts.shake, true);
  }, LANDS);
  setTimeout(function(){ el.classList.add("sf-out"); }, hold);
  gone(el, hold + 260);
}
/* A round seal pressed onto something. */
function seal(parent, text, gold){
  var s = make("sf-seal" + (gold ? " sf-gold" : ""), parent);
  make("sf-seal-in", s, text);
  return s;
}
window.StampFilm = {
  /* the title card, as the first count begins */
  title: function(fresh){ if (fresh) sound("stOpen"); },
  count: function(){
    var n = document.getElementById("countNum");
    sound("stSlam", { soft: true });
    if (!n || calm()) return;
    var c = centre(n);
    setTimeout(function(){ ring(c.x, c.y, true); shake(document.getElementById("countdownPanel")); }, LANDS);
  },
  go: function(text){ slam(text, { hold: 520, cls: "sf-go", sound: "stSlam" }); },
  /* one word stamped: el is the word in the verse */
  word: function(el, points, heat){
    if (!el) return;
    var c = centre(el);
    if (!c.w) return;
    ring(c.x, c.y);
    var p = at(make("sf-pts" + (heat ? " sf-hot" : ""), L(), "+" + points), c.x, c.y - c.h / 2);
    gone(p, 760);
    if (heat > 1) flecks(c.x, c.y, 5, 46);
  },
  /* 5, 10 or 20 in a row, called out over the verse's edge. The verse itself stays still
     (v2.409.0, the owner, 26 Dec 2026: "the board with the blanks … should just remain
     still"). It used to shake here, and when the shake let go of it, it slid in once more. */
  streak: function(text, box, level){
    if (!box) return;
    if (level > 1) sound("stHeat");
    var c = centre(box), el = at(make("sf-call", L(), text), c.x, c.y - c.h / 2);
    el.setAttribute("data-level", String(level));
    gone(el, 1050);
  },
  /* A finished verse: a copy of it is sealed and lifted away while the
     next one is already in play underneath, and so nothing shakes but after the last. */
  sealed: function(box, text, last){
    if (!box) return;
    sound("stSeal");
    var r = box.getBoundingClientRect();
    if (!r.width) return;
    var g = box.cloneNode(true);
    g.removeAttribute("id"); g.removeAttribute("data-heat");
    g.className = "st-verse sf-ghost" + (last ? " sf-stay" : "");
    g.style.left = r.left + "px"; g.style.top = r.top + "px"; g.style.width = r.width + "px"; g.style.height = r.height + "px";
    L().appendChild(g);
    seal(g, text);
    var ms = calm() ? 420 : last ? 1250 : 640;
    setTimeout(function(){ if (!calm()) flecks(r.left + r.width / 2, r.top + r.height / 2, 12, 150); if (last) shake(document.getElementById("testPanel")); }, LANDS);
    gone(g, ms);
  },
  /* the last ten seconds: once a second; 0 puts everything back */
  last: function(sec){
    if (sec === lastSec) return;
    lastSec = sec;
    document.body.classList.toggle("sf-last", sec > 0);
    if (!sec) return;
    sound("stTock", { hi: sec <= 3 });
    if (!calm()) again(document.getElementById("stClock"), "sf-beat");
  },
  over: function(text, sealedAll){
    this.last(0);
    document.body.classList.add("sf-wide");
    setTimeout(function(){ document.body.classList.remove("sf-wide"); }, 1250);
    slam(text, { hold: 950, sound: sealedAll ? "win" : "stTime", shake: document.getElementById("testPanel") });
  },
  /* the score counts up and lands */
  score: function(el, n){
    if (!el) return;
    el.classList.remove("sf-landed");
    var run = el._sfRun = (el._sfRun || 0) + 1;
    var land = function(){
      el.textContent = String(n);
      el.classList.add("sf-landed");
      sound("stSlam");
      if (calm()) return;
      var c = centre(el);
      if (c.w){ ring(c.x, c.y, true); flecks(c.x, c.y, 14, 130); }
    };
    if (calm() || n <= 0){ land(); return; }
    var t0 = performance.now(), ms = Math.min(1100, 450 + n), shown = -1;
    el.textContent = "0";
    var step = function(now){
      if (el._sfRun !== run) return;
      var k = Math.min(1, Math.max(0, (now - t0) / ms)), v = Math.round(n * (1 - Math.pow(1 - k, 3)));
      if (v !== shown){ shown = v; el.textContent = String(v); sound("tick"); }
      if (k < 1) requestAnimationFrame(step); else land();
    };
    requestAnimationFrame(step);
    /* A page in the background gets no frames: the number still lands. */
    setTimeout(function(){ if (el._sfRun === run && !el.classList.contains("sf-landed")){ el._sfRun++; land(); } }, ms + 600);
  },
  best: function(host, text){
    if (!host || host.querySelector(".sf-seal")) return;
    // v2.103.2: it stays on the page, so it follows a change of language.
    seal(host, text, true).firstChild.setAttribute("data-i18n", "st.newBest");
    sound("stBest");
    if (calm()) return;
    setTimeout(function(){ var s = host.querySelector(".sf-seal"); if (s){ var c = centre(s); flecks(c.x, c.y, 20, 170); } }, LANDS);
  },
  /* a podium place landing */
  place: function(el, place){
    if (!el || calm()) return;
    sound("stSlam", { soft: place > 1 });
    var c = centre(el);
    if (c.w){ ring(c.x, c.y, true); if (place === 1) flecks(c.x, c.y, 20, 180); }
  },
  /* leaving a round by any door: nothing of it may stay on screen */
  clear: function(){
    this.last(0);
    document.body.classList.remove("sf-wide");
    if (layer) Array.prototype.slice.call(layer.querySelectorAll(".sf-ghost, .sf-call, .sf-pts")).forEach(function(n){ n.parentNode.removeChild(n); });
  }
};
if (document.body) try { L(); } catch(e){}
/* its recorded sounds, fetched once the page is up, so the first stamp has them */
function early(){ try { if (window.TPSfx && TPSfx.preload) TPSfx.preload(["stamp", "stampBad", "stSlam", "stSeal", "stOpen", "stTime", "stTock", "stTockHi", "stBest", "stPage"]); } catch(e){} }
if (document.readyState === "complete") early(); else window.addEventListener("load", early);
})();
