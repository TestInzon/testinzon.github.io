/* keyboard.js — v2.240.0 · nothing bare under the wallpaper while a phone's keyboard is open.
   The owner, 25 Dec 2026, in a race, in Brave on a folding phone: "the wallpaper rose up too high
   and the black started showing", and after the first try (v2.236.0): "Still there".
   Brave hides its bottom bar while the keyboard is open but still takes the bar's height off the
   part of the page it calls visible (brave/brave-browser#60074; Edge is reported to do the same).
   The page slides up one bar too far, and past its end the browser paints one thing only: the
   page's plain background colour. No picture and no layer, however tall, can stand there.
   So there are two cures, and neither asks which browser this is:
   1. every page's viewport line says "interactive-widget=resizes-content", in the page itself
      (v2.236.0 added it by script, for Brave only, and we can't tell which half failed): Android
      makes the page shorter for the keyboard, by the right amount, and nothing slides. The
      wallpaper keeps the size it had (hold) and html.kb-open keeps what stands at the bottom of
      the screen where it was, out of sight. An iPhone leaves that line unread.
   2. where a browser slides the page all the same, html.typing gives the page the colour of the
      wallpaper's lower edge and lets the wallpaper melt into it (app.css). No hard edge, no black.
   ?numbers at the end of an address shows what the phone says about itself (tools/numbers.js). */
(function(){
  var root = document.documentElement, W = 0, H = 0, open = false, kept = [];
  if (/[?&]numbers\b/.test(window.location.search)){
    var s = document.createElement("script"); s.src = "tools/numbers.js" + (document.currentScript ? document.currentScript.src.replace(/^[^?]*/, "") : ""); document.head.appendChild(s);
  }
  /* a smoothness check is on, or asked for with ?smooth: it goes on over all pages (smooth.js) */
  var check = /[?&]smooth\b/.test(window.location.search); try { check = check || !!window.sessionStorage.getItem("tp_smooth"); } catch(e){}
  if (check && !/\/settings(\.html)?$/.test(window.location.pathname)){ var c = document.createElement("script"); c.src = "smooth.js" + (document.currentScript ? document.currentScript.src.replace(/^[^?]*/, "") : ""); document.head.appendChild(c); }
  if (!window.matchMedia || !window.matchMedia("(pointer:coarse)").matches) return;   // a finger: a phone or a tablet
  // what the wallpaper looks like with no keyboard, in plain pixels
  function look(){
    if (open) return;
    W = window.innerWidth; H = window.innerHeight;
    kept = [].map.call(document.querySelectorAll(".game-bg, #projBg, .un-back"), function(el){
      var c = getComputedStyle(el), a = el.id ? null : getComputedStyle(el, "::after");
      return { el: el, height: c.height, size: c.backgroundSize, at: c.backgroundPosition, wash: a && a.backgroundImage };
    });
  }
  function hold(on){
    kept.forEach(function(k){
      var s = k.el.style; s.height = on ? k.height : "";
      if (!k.wash) return;
      s.backgroundSize = on ? k.size : ""; s.backgroundPosition = on ? k.at : "";
      if (on) s.setProperty("--kb-wash", k.wash); else s.removeProperty("--kb-wash");
    });
    root.classList.toggle("kb-open", on);
  }
  function typing(){ var a = document.activeElement; return !!a && (a.isContentEditable || a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && !/^(checkbox|radio|range|button|submit|file|color)$/.test(a.type))); }
  function mark(){ root.classList.toggle("typing", typing()); }
  // before the keyboard comes; the resize that follows is heard before anything is painted
  document.addEventListener("focusin", function(){ look(); mark(); }, true);
  document.addEventListener("focusout", function(){ setTimeout(mark, 0); }, true);
  window.addEventListener("resize", function(){
    var now = window.innerWidth === W && H - window.innerHeight > 120 && (open || typing());
    if (now !== open){ open = now; hold(now); }
    // folded, unfolded, turned, or the keyboard closed: this is the screen to go back to now
    if (!now && (window.innerWidth !== W || window.innerHeight > H - 120)) look();
  });
})();
