/* grand.js — v2.46.6 · the hero's dot grid moves like the page's dots
   ─────────────────────────────────────────────────────────────────
   The owner, 23 Dec 2026: "make the dot matrix behind the hero logo bounce a
   bit like the other dot matrix?". Loaded by home.html and origin.html
   (body.grand). It replaces v2.46.4's static CSS dot grid with a canvas
   that runs the SAME travelling wave as the page background (app-common.js
   rrgStartProjectBg: the same three phases, the same 0.18 × spacing lift and
   0.09 × spacing sway, the same size and brightness crests), drawn in soft
   white over the blue and faded out with it by the CSS mask in grand.css.
   Origin does not load app-common.js, so this file stands alone.
   - Reduced motion: one still frame, as the background does.
   - It stops drawing when the hero is scrolled out of view or the tab is
     hidden, and draws at ~30 fps, as the background does. */
(function(){
  "use strict";
  var host = document.body;
  if (!host || !host.classList.contains("grand")) return;
  var canvas = document.createElement("canvas");
  canvas.className = "grand-dots";
  canvas.setAttribute("aria-hidden", "true");
  host.insertBefore(canvas, host.firstChild);
  var ctx;
  try { ctx = canvas.getContext("2d"); } catch(e){ return; }
  if (!ctx) return;
  host.classList.add("grand-dots-on");   // retires the CSS fallback grid

  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reduced(){ return !!(mq && mq.matches); }
  function isDark(){ return document.documentElement.getAttribute("data-theme") === "dark"; }

  var W = 0, H = 0, spacing = 24, ampY = 0, ampX = 0, dots = [];
  var raf = null, running = false, startT = 0, lastDraw = -100, visible = true;

  function build(){
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth || window.innerWidth || 0;
    H = canvas.clientHeight || 0;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The page background's grid for this window, so the two line up in rhythm.
    var vw = window.innerWidth || W, vh = window.innerHeight || 600;
    spacing = Math.max(24, Math.ceil(Math.sqrt((vw * vh) / 4200)));
    ampY = spacing * 0.18;
    ampX = spacing * 0.09;
    dots = [];
    for (var y = spacing / 2; y < H + spacing; y += spacing){
      for (var x = spacing / 2; x < W + spacing; x += spacing) dots.push({ x: x, y: y });
    }
  }

  function draw(t){
    ctx.clearRect(0, 0, W, H);
    var base = isDark() ? 0.16 : 0.24;   // white over the blue, as the v2.46.4 grid
    for (var i = 0; i < dots.length; i++){
      var d = dots[i];
      var phA = d.x * 0.011 - t * 0.00042;
      var phB = d.y * 0.013 + t * 0.00031;
      var phD = (d.x + d.y) * 0.005 - t * 0.00021;
      var sA = Math.sin(phA), sB = Math.sin(phB), sD = Math.sin(phD);
      var n = (sA + sB + sD + 3) / 6;              // 0..1, the same crest as the background
      var a = base * (0.45 + 0.55 * n);
      var dy = ampY * (0.55 * sD + 0.45 * sA);      // |dy| ≤ 0.18 × spacing
      var dx = ampX * Math.sin(phB + 1.3);          // |dx| ≤ 0.09 × spacing
      ctx.beginPath();
      ctx.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")";
      ctx.arc(d.x + dx, d.y + dy, 0.7 + n * 1.5, 0, 6.2831853);
      ctx.fill();
    }
  }

  function frame(now){
    if (!running) return;
    if (!startT) startT = now;
    if (now - lastDraw >= 33){ draw(now - startT); lastDraw = now; }
    raf = window.requestAnimationFrame(frame);
  }
  function start(){
    if (running || reduced() || document.hidden || !visible) return;
    running = true;
    raf = window.requestAnimationFrame(frame);
  }
  function stop(){
    running = false;
    if (raf !== null && window.cancelAnimationFrame) window.cancelAnimationFrame(raf);
    raf = null;
  }
  function still(){ stop(); draw(1400); }

  build();
  if (reduced()) still(); else { draw(0); start(); }

  var rt = null, builtW = W;
  window.addEventListener("resize", function(){
    if (rt) clearTimeout(rt);
    rt = setTimeout(function(){
      if ((canvas.clientWidth || 0) === builtW) return;   // ignore phone toolbar height jitter
      build(); builtW = W;
      if (reduced()) draw(1400);
    }, 250);
  }, { passive: true });
  document.addEventListener("visibilitychange", function(){ if (document.hidden) stop(); else start(); });
  if (mq){
    var onMq = function(){ if (reduced()) still(); else start(); };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onMq);
    else if (typeof mq.addListener === "function") mq.addListener(onMq);
  }
  if (window.IntersectionObserver){
    new IntersectionObserver(function(entries){
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }).observe(canvas);
  }
  window.__grandDots = { draw: draw, dots: function(){ return dots; }, spacing: function(){ return spacing; } };
})();
