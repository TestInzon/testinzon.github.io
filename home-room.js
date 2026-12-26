/* home-room.js — v2.476.0 · your garage behind Home (the owner, 26 Dec 2026: "yes … a large pane for the garage people will like").
   Your character stands in its home, dressed as it is, beside its vehicle, and fills the window behind the page; what there is to
   do lies over it, beside it on a wide window and below it on a phone (home.css). First a soft picture, then the same room in 3D
   once the page has come to rest (house3d.js, as in My house); where there is no 3D the large picture stays. It rests while it is
   covered or the page is hidden, and draws at most thirty pictures a second: it is a view, not a game. */
(function(){
  "use strict";
  var v = document.getElementById("homeRoom"); if (!v || !window.TPShells) return;
  var $ = function(id){ return document.getElementById(id); }, T = window.TPShells, H3 = null, room = "", shown = "", lost = false, quiet = false, still = false;
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  function me(){ return RRG.identity() || rrgCachedIdentity() || {}; }
  function avatar(){ var a = avatarById(me().avatarId); return a ? a.id : DEFAULT_AVATAR_ID; }
  function scene(){ return TPGarage.scene(avatar()); }      // the same as in My house (garage-room.js)
  // the part of the window that nothing lies over: right of an open menu, left of the page, or above it on a phone
  function free(){
    var W = window.innerWidth, H = v.clientHeight, low = H - Math.min(H, window.innerHeight), m = $("homeMain"), s = document.querySelector(".sidebar"), a = m.getBoundingClientRect(), side = getComputedStyle(document.body).getPropertyValue("--lay").trim() !== "sheet";
    if (!side) return { l: 0, t: 58, r: 0, b: Math.max(0, H - (a.top + window.scrollY || H * .5)) + 58 };
    var open = s && s.checkVisibility && s.checkVisibility() && getComputedStyle(s).visibility !== "hidden" && !document.body.classList.contains("menu-drawer") && window.innerWidth >= 900;
    return { l: open ? Math.round(s.getBoundingClientRect().right) : 0, t: 58, r: Math.max(0, W - Math.round(a.left || W * .56)) + 8, b: low + 64 };
  }
  function size(all){
    if (look && look.on() && !(all && all.l === 0)){ all = { l: 0, t: 0, r: 0, b: 0 }; } if (all && all.l === 0 && all.b === 0){ if (H3) H3.size(v.clientWidth, v.clientHeight, all); return; }
    var f = free(), p = $("hrStill").style, d = $("hrDoor").style; p.objectPosition = TPGarage.middle($("hrStill"), (window.innerWidth - f.l - f.r) / Math.max(1, v.clientHeight - f.b)); p.left = f.l + "px"; p.width = window.innerWidth - f.l - f.r + "px"; p.height = v.clientHeight - (f.b > 150 ? f.b - 82 : 0) + "px";
    d.left = f.l + 12 + "px"; d.bottom = (f.b - 48) + "px"; place(f); if (H3){ H3.size(v.clientWidth, v.clientHeight, TPGarage.start() || f); once(); } rest();
  }
  // the eye beside the door, in one line with it
  function place(f){ var g = v.querySelector(".look-go"), d = $("hrDoor"); if (!g) return; look.paint(); g.style.left = f.l + 12 + d.offsetWidth + 8 + "px"; g.style.bottom = (f.b - 48) + "px"; g.classList.remove("short"); if (g.offsetWidth && d.offsetWidth + g.offsetWidth + 32 > window.innerWidth - f.l - f.r) g.classList.add("short"); }
  var look = window.TPLookRound && TPLookRound({ view: v, own: true, h3: function(){ return v.classList.contains("is-3d") && !still ? H3 : null; }, size: size, after: function(){ rest(); } });
  // too slow a device to go on drawing (house3d.js measures it): the room stays as a picture, drawn anew only when something about it changes
  function once(){ if (H3 && still && v.classList.contains("is-3d")){ H3.step(1, 0); H3.draw(); } }
  function tired(){ still = true; keep(); once(); }
  // what it looked like here last time, at this size, with this on: kept on this device only
  var KEY = "tp_home_room";
  function name(){ var f = free(); return [VER, window.innerWidth, v.clientHeight, f.l, f.r, Math.round(f.b), avatar(), JSON.stringify(scene())].join("|"); }
  function kept(){ var e = $("hrKept"), k = null; if (!e || lost) return; if (TPGarage.laid()){ e.hidden = true; return; } try { k = JSON.parse(localStorage.getItem(KEY) || "null"); } catch(x){} var ok = !!k && k.n === name(); if (ok && e.getAttribute("src") !== k.d) e.src = k.d; e.hidden = !ok; }
  function keep(){ if (!H3 || quiet || document.hidden || !v.classList.contains("is-3d")) return; var d = H3.shot(1280); if (d) try { localStorage.setItem(KEY, JSON.stringify({ n: name(), d: d })); } catch(x){} }
  // covered all but a strip of it (a phone, scrolled down): nobody sees it move
  function rest(){ if (look && look.on()) return; var m = $("homeMain").getBoundingClientRect(), hid = m.left < 60 && m.top < 90 && m.height > 200; if (hid !== quiet){ quiet = hid; if (H3 && !still) H3.rest(hid); } }
  function door(){ var d = $("hrDoor"), t = RRG.ic("garage") + "<span>" + escapeHTML(RRG.t("nav.house")) + "</span>"; if (d._h !== t){ d._h = t; d.innerHTML = t; } }
  function paint(){
    door(); var who = avatar(), s = scene(), src = "assets/house/" + (lost ? "big/" : "") + who + (s.ride !== "car" ? "-on-" + s.ride : "") + ".webp", a = $("hrBack"), b = $("hrStill"), small = src.replace("big/", "");
    if (a.getAttribute("src") !== small) a.setAttribute("src", small); if (b.getAttribute("src") !== src) b.setAttribute("src", src);
    kept(); if (H3 && room === who){ var k = JSON.stringify(s); if (k !== shown){ shown = k; var h = H3; Promise.resolve(h.show(s)).then(function(){ if (h === H3) once(); }); } }
    else if (H3) open();
  }
  function open(){
    var who = avatar(); if (lost || room === who) return; room = who;
    if (H3){ H3.end(); H3 = null; var c = $("hrCanvas"), n = c.cloneNode(); c.replaceWith(n); v.classList.remove("is-3d"); }
        import("./house3d.js" + VER).then(function(m){ return m.open($("hrCanvas"), { id: who, calm: TPGarage.calm(), lite: TPGarage.lite(), slow: true, from: function(){ return TPGarage.brought(who); },      // from My house: it begins as it stood there
      tired: window.TPHome3D ? null : tired, badges: TPGarage.badges(), touched: function(){}, looked: function(){ if (look) look.used(); } }); }).then(function(h){
      if (room !== who){ h.end(); return; } H3 = h; quiet = still = false; size(); shown = JSON.stringify(scene());
      return h.show(scene()).then(function(){ if (H3 !== h) return; size(); h.start(); if (!TPGarage.laid()) h.react("hello"); requestAnimationFrame(function(){ requestAnimationFrame(function(){ v.classList.add("is-3d"); TPGarage.came(size); size(); }); }); setTimeout(keep, 5200); });
    }).catch(function(e){ console.warn("home room", e); lost = true; v.classList.add("no-3d"); $("hrKept").hidden = true; paint(); TPGarage.came(); });
  }
  /* the page comes first: the 3D (1 to 2 MB, kept by the browser afterwards) waits until everything else is there and nobody is just pressing something; with the phone's data saver on, the picture is enough */
  // a device that draws 3D with its processor would spend all of it on a view: there the picture stays (a check that wants the 3D sets TPHome3D)
  function able(){ return !!window.TPHome3D || (window.TPGL ? TPGL.can(true) : false); }
  function later(){
    var n = navigator.connection || {}; if (n.saveData || /2g/.test(n.effectiveType || "") || !able()){ lost = true; v.classList.add("no-3d"); paint(); TPGarage.came(); return; }
    var go = function(){ if (document.hidden){ document.addEventListener("visibilitychange", go, { once: true }); return; } open(); }; setTimeout(function(){ (window.requestIdleCallback || function(f){ setTimeout(f, 200); })(go, { timeout: 2500 }); }, 350);
  }
  if (window.ResizeObserver){ var o = new ResizeObserver(size); o.observe(v); o.observe($("homeMain")); }
  window.addEventListener("resize", size); window.addEventListener("scroll", rest, { passive: true });
  new MutationObserver(function(){ size(); setTimeout(size, 240); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });      // the menu comes or goes
  if (RRG.onChange) RRG.onChange(paint); T.onChange(paint); document.addEventListener("tp-lang-change", function(){ paint(); size(); });
  document.addEventListener("tp-character", function(){ setTimeout(paint, 0); });      // another character or other eyes, from the window behind the photo: at once
  TPGarage.from({ canvas: "#hrCanvas", h3: function(){ return v.classList.contains("is-3d") ? H3 : null; }, who: avatar, size: size, on: function(){ if (H3 && !still) H3.rest(quiet); } });
  size(); paint(); if (document.readyState === "complete") later(); else window.addEventListener("load", later);
  window.TPHomeRoom = { state: function(){ return { h3: H3, free: free(), quiet: quiet, lost: lost, still: still }; } };
})();
