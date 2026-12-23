/* liquid-glass.js — v2.49.0 · liquid glass on the corner pills (trial)
   ─────────────────────────────────────────────────────────────────
   The owner, 23 Dec 2026: "sure let's try" (an imitation of Apple's liquid
   glass on the corner pills, to compare with the plain frosted glass).
   What it does: adds a hidden SVG filter that bends what sits behind
   the pills (a soft ripple), and switches on the html class "lg-on";
   shell-pills.css then thins the glass a little, uses the filter in
   the pills' backdrop and lays a slow shine across their edge.
   Only Chromium browsers (Chrome, Edge, Opera, Samsung Internet) can
   bend a backdrop with an SVG filter. Safari and Firefox accept the
   rule but draw nothing, so this is feature-detected, not guessed:
     · the browser must report a Chromium brand (navigator.userAgentData,
       which Safari and Firefox don't have), AND
     · CSS.supports must accept backdrop-filter:url(…).
   Anywhere else nothing changes: the frosted glass stays.
   ONE-STEP REVERT to plain frosted glass: set LIQUID_GLASS to false on
   the next line (or delete this file's <script> tags). */
(function(){
  var LIQUID_GLASS = true;
  if (!LIQUID_GLASS) return;
  try {
    var uad = navigator.userAgentData;
    var chromium = !!(uad && uad.brands && uad.brands.some(function(b){ return /Chromium/i.test(b.brand); }));
    var ok = chromium && window.CSS && CSS.supports && CSS.supports("backdrop-filter", "url(#lg-warp)");
    if (!ok) return;
    var svgNS = "http://www.w3.org/2000/svg";
    function add(){
      if (document.getElementById("lg-defs")) return;
      var svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("id", "lg-defs"); svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("width", "0"); svg.setAttribute("height", "0");
      svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
      /* A low, smooth noise field, softened, used to push the backdrop's
         pixels sideways by up to ~7px: the "bent through glass" look. */
      svg.innerHTML =
        '<filter id="lg-warp" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.008 0.022" numOctaves="2" seed="7" result="n"/>' +
          '<feGaussianBlur in="n" stdDeviation="2" result="nb"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="nb" scale="14" xChannelSelector="R" yChannelSelector="G"/>' +
        '</filter>';
      document.body.appendChild(svg);
      document.documentElement.classList.add("lg-on");
    }
    if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
  } catch(e){}
})();
