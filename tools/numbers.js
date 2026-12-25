/* tools/numbers.js — v2.240.0 · what a phone says about its own screen, in one screenshot.
   Open any page with ?numbers at the end of its address, for instance fast-victorious.html?numbers.
   Loaded by keyboard.js, only then. It sends nothing anywhere and shows nothing about the player.
   Two columns: the last time no box had the focus, and now. The first line says whether the page
   got shorter for the keyboard (cure 1) or slid (cure 2 paints the strip). */
(function(){
  var box = document.createElement("pre"), rest = {}, brave = "no", vk = navigator.virtualKeyboard, ver = ((document.querySelector('script[src*="keyboard.js"]') || {}).src || "").split("v=")[1] || "?";
  box.style.cssText = "position:fixed;left:4px;top:0;margin:0;padding:4px 7px;z-index:99999;pointer-events:none;font:10px/1.22 monospace;color:#fff;background:rgba(120,0,90,.92);border-radius:0 0 8px 8px;white-space:pre";
  if (navigator.brave){ brave = "yes"; try { navigator.brave.isBrave().then(function(b){ brave = b ? "yes, says so" : "no?"; }); } catch(e){ brave = "yes, silent"; } }
  var probe = document.createElement("div"); probe.style.cssText = "position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none";
  function unit(u){ probe.style.height = "100" + u; return Math.round(probe.getBoundingClientRect().height); }
  function env(n){ probe.style.height = "env(" + n + ", 0px)"; return Math.round(probe.getBoundingClientRect().height); }
  function n(x){ return x === undefined || x === null ? "-" : Math.round(x * 10) / 10; }
  function read(){
    var v = window.visualViewport || {}, d = document.documentElement, bg = document.querySelector(".game-bg"), r = bg && bg.getBoundingClientRect(), k = vk && vk.boundingRect;
    return { "page": window.innerWidth + "x" + window.innerHeight, "seen": n(v.width) + "x" + n(v.height), "slid by": n(v.offsetTop), "zoom": n(v.scale), "lvh svh dvh": unit("lvh") + " " + unit("svh") + " " + unit("dvh"),
      "wallpaper": r ? n(r.top) + " to " + n(r.bottom) : "-", "scrolled": n(window.scrollY) + " of " + (d.scrollHeight - window.innerHeight), "window": window.outerWidth + "x" + window.outerHeight, "keyboard": k ? n(k.height) : "-", "safe bottom": env("safe-area-inset-bottom"), "marks": (d.classList.contains("typing") ? "typing " : "") + (d.classList.contains("kb-open") ? "kb-open" : "") || "-" };
  }
  /* Fast & Victorious only (typed.js, v2.369.0): how the last changes in the box came, never what they said.
     Newest first: words and letters more or less, * while a word is being put together, OUT when it stayed out. */
  function came(){
    var l = window.TPTyped ? TPTyped.log().reverse().slice(0, 8) : [], t = l.length ? l[0][5] : 0;
    return l.map(function(x){ return ((t - x[5]) / 1000).toFixed(1) + "s " + x[0] + (x[3] ? "* " : " ") + x[1] + "w " + x[2] + "l" + (x[4] ? " OUT" : ""); });
  }
  function show(){
    if (!document.body) return;
    if (!box.parentNode){ document.body.appendChild(probe); document.body.appendChild(box); }
    var now = read(), focus = document.documentElement.classList.contains("typing"); if (!focus || !rest.page) rest = now;
    var m = (document.querySelector('meta[name="viewport"]') || {}).content || "", a = parseFloat(rest.page.split("x")[1]), b = window.innerHeight, slid = parseFloat(now["slid by"]) || 0;
    var pad = function(s, l){ s = String(s); while (s.length < l) s += " "; return s; };
    box.textContent = [ "v" + ver + "  " + (!focus ? "tap the typing box" : a - b > 120 ? "page got SHORTER by " + (a - b) : slid > 0 || now.seen !== rest.seen ? "page SLID" : "no keyboard seen"),
      "Brave: " + brave + "   Android: " + (/Android/.test(navigator.userAgent) ? "yes" : "no") + "   Chrome " + ((navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1] || "-") + (/EdgA/.test(navigator.userAgent) ? " Edge" : ""),
      "line: " + (/interactive-widget=([\w-]+)/.exec(m) || [0, "none"])[1] + "   touch: " + (window.matchMedia("(pointer:coarse)").matches ? "yes" : "no"),
      "screen " + window.screen.width + "x" + window.screen.height + " @" + n(window.devicePixelRatio) + (window.viewport && window.viewport.segments ? "  parts " + window.viewport.segments.length : ""),
      pad("", 12) + pad("before", 15) + "now" ].concat(Object.keys(now).map(function(k){ return pad(k, 12) + pad(rest[k], 15) + now[k]; })).concat(came()).join("\n");
    box.style.transform = "translateY(" + ((window.visualViewport || {}).offsetTop || 0) + "px)";
  }
  setInterval(show, 300); show();
})();
