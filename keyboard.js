/* keyboard.js — v2.236.0 · the wallpaper stays put when a phone's keyboard opens.
   The owner, 25 Dec 2026, in a race, in Brave on Android: "the wallpaper rose up too high and
   the black started showing".
   Brave hides its bottom bar while the keyboard is open but still takes the bar's height off the
   part of the page it says is visible (brave/brave-browser#60074; the same is reported for Edge).
   So the page slides up one bar too far, and at its end there is nothing left to paint: a 48 px
   strip of bare page colour, on every page with a typing box. No layer can reach that strip,
   however tall: it lies past the end of the page.
   There, and only there, we ask for the other way of making room ("resizes-content"): the page
   itself gets shorter, by the right amount. That moves nothing up, but it would shrink the
   wallpaper and lift the bars that stand at the bottom onto the keyboard. So the wallpaper keeps
   the size it had, and html.kb-open leaves those bars where they were before: out of sight.
   Every other browser is left exactly as it was. */
(function(){
  var root = document.documentElement, ua = navigator.userAgent || "";
  if (!/Android/.test(ua) || !(navigator.brave || /\bEdgA\//.test(ua))) return;
  var meta = document.querySelector('meta[name="viewport"]'); if (!meta) return;
  meta.setAttribute("content", meta.getAttribute("content") + ", interactive-widget=resizes-content");
  var W = 0, H = 0, open = false, kept = [];
  // what the wallpaper looks like with no keyboard, in plain pixels
  function look(){
    if (open) return;
    W = window.innerWidth; H = window.innerHeight;
    kept = [].map.call(document.querySelectorAll(".game-bg, #projBg"), function(el){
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
  function typing(){ var a = document.activeElement; return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)); }
  // before the keyboard comes; the resize that follows is heard before anything is painted
  document.addEventListener("focusin", look, true);
  window.addEventListener("resize", function(){
    var now = window.innerWidth === W && H - window.innerHeight > 120 && (open || typing());
    if (now !== open){ open = now; hold(now); }
  });
})();
