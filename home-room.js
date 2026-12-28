/* home-room.js — v2.476.0, v2.598.0 · your garage behind Home, for who wants it there (the owner, 26 Dec 2026: "yes … a large pane for the garage people will like").
   Your character stands in its home, dressed as it is, beside its vehicle, and fills the window behind the page; what there is to
   do lies over it, beside it on a wide window and below it on a phone (home.css). First a soft picture, then the same room in 3D
   once the page has come to rest (house3d.js, as in My house); where there is no 3D the large picture stays. It rests while it is
   covered or the page is hidden, and draws at most thirty pictures a second: it is a view, not a game.
   Since v2.598.0 it is a choice, and away until somebody makes it (the owner, 27 Dec 2026: "make it toggleable to hide and show the garage in the
   homescreen. make without garage the default"). The choice belongs to the account and goes to every device; a guest's stays on the device. Without
   the garage nothing of it is fetched or drawn, and the page is laid out for the whole window (home.css, .home without .home-page).
   Shown again in My house (house.js) or in Settings, no longer here (the owner, 28 Dec 2026: "hide "Show garage" button elsewhere other than home", "to make
   the home page cleaner and less cluttery").
     TPHomeRoom.show(true|false)   as the switches do      TPHomeRoom.on()
   My house itself is in the menu and in the window behind the photo (the owner, 28 Dec 2026: "we don't need “My house” pill at the bottom left of home"). */
(function(){
  "use strict";
  var v = document.getElementById("homeRoom"); if (!v || !window.TPShells) return;
  var $ = function(id){ return document.getElementById(id); }, T = window.TPShells, H3 = null, room = "", shown = "", lost = false, quiet = false, still = false, with_ = document.body.classList.contains("home-page"), body = document.body;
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
    if (!with_) return;
    if (look && look.on() && !(all && all.l === 0)){ all = { l: 0, t: 0, r: 0, b: 0 }; } if (all && all.l === 0 && all.b === 0){ if (H3) H3.size(v.clientWidth, v.clientHeight, all); return; }
    var f = free(), p = $("hrStill").style; p.objectPosition = TPGarage.middle($("hrStill"), (window.innerWidth - f.l - f.r) / Math.max(1, v.clientHeight - f.b)); p.left = f.l + "px"; p.width = window.innerWidth - f.l - f.r + "px"; p.height = v.clientHeight - (f.b > 150 ? f.b - 82 : 0) + "px";
    place(f); if (H3){ H3.size(v.clientWidth, v.clientHeight, TPGarage.start() || f); once(); } rest();
  }
  // the eye and the switch, icons alone, at the right end, over the card's edge or up to the cards beside the room
  // (the owner, 28 Dec 2026: "The look around button can just be the icon. Move that and the hide button to the right end")
  function place(f){
    var g = v.querySelector(".look-go"), s = $("hrSwitch"), m = $("homeMain"), x = f.l + 12, up = (f.b - 48) + "px"; if (g) look.paint();
    s.classList.add("short"); if (g) g.classList.toggle("short", !g.classList.contains("new"));      // its words stay until somebody has looked round once
    var wide = 0, away = g && g.hidden; if (g){ g.hidden = false; wide = g.offsetWidth; g.hidden = away; }      // measured before it shows as well: else it comes in over its neighbour
    var end = f.r ? window.innerWidth - f.r - 4 : Math.round(m.getBoundingClientRect().right - parseFloat(getComputedStyle(m).paddingRight));
    s.style.left = Math.max(x + (g ? wide + 8 : 0), end - 44) + "px"; s.style.bottom = up; if (g){ g.style.left = Math.max(x, end - 52 - wide) + "px"; g.style.bottom = up; }
  }
  var look = window.TPLookRound && TPLookRound({ view: v, own: true, photo: function(){ var i = RRG.identity(); return { id: avatar(), name: i.name, look: TPShells.look(avatar()), me: true, badges: TPGarage.badges() }; }, h3: function(){ return v.classList.contains("is-3d") && !still ? H3 : null; }, size: size, after: function(){ rest(); } });
  // too slow a device to go on drawing (house3d.js measures it): the room stays as a picture, drawn anew only when something about it changes
  function once(){ if (H3 && still && v.classList.contains("is-3d")){ H3.step(1, 0); H3.draw(); } }
  function tired(){ still = true; keep(); once(); }
  // what it looked like here last time, at this size, with this on: kept on this device only
  var KEY = "tp_home_room";
  function name(){ var f = free(); return [VER, window.innerWidth, v.clientHeight, f.l, f.r, Math.round(f.b), avatar(), JSON.stringify(scene())].join("|"); }
  function kept(){ var e = $("hrKept"), k = null; if (!e || lost) return; if (TPGarage.laid()){ e.hidden = true; return; } try { k = JSON.parse(localStorage.getItem(KEY) || "null"); } catch(x){} var ok = !!k && k.n === name(); if (ok && e.getAttribute("src") !== k.d) e.src = k.d; e.hidden = !ok; }
  function keep(){ if (!H3 || quiet || document.hidden || !v.classList.contains("is-3d")) return; var d = H3.shot(1280); if (d) try { localStorage.setItem(KEY, JSON.stringify({ n: name(), d: d })); } catch(x){} }
  // covered all but a strip of it (a phone, scrolled down): nobody sees it move
  function rest(){ if (!with_ || look && look.on()) return; var m = $("homeMain").getBoundingClientRect(), hid = m.left < 60 && m.top < 90 && m.height > 200; if (hid !== quiet){ quiet = hid; if (H3 && !still) H3.rest(hid); } }
  function label(){
    var s = $("hrSwitch"), w = RRG.t("home.roomHide"), u = RRG.ic("pictureoff") + "<span>" + escapeHTML(w) + "</span>"; if (s._h !== u){ s._h = u; s.innerHTML = u; s.setAttribute("aria-label", w); }
  }
  /* Hidden or shown. Home changes at once and softly, with nothing loaded again: the browser fades from the page as it was to the page as it is */
  function wants(){ return rrgPrefGet("homeRoom", false) === true; }
  function change(on, back){
    var at = $("hrSwitch").getBoundingClientRect(); with_ = on; body.classList.toggle("home-page", on); TPHomeMenu(); if (!on && !back) close(); if (on) settle(false); label(); window.scrollTo(0, 0); if (back) offer(at);
    if (on){ size(); paint(); size(); later(); } else TPGarage.foot(false); document.dispatchEvent(new CustomEvent("tp-home-room", { detail: { on: on } }));
  }
  var aim = with_;      // where it is going: the page follows a moment later, and the account answers in between
  function show(on, quietly, back){
    on = !!on; if (on === aim) return; aim = on; if (look && look.on()) look.stop();
    if (quietly || !document.startViewTransition || TPGarage.calm() || document.hidden){ change(on, back); return; }
    try { var t = document.startViewTransition(function(){ change(on, back); }); [t.ready, t.finished].forEach(function(q){ q.catch(function(){}); }); } catch(e){ if (with_ !== on) change(on, back); }
  }
  /* Undo, for a while after somebody put the garage away (the owner, 28 Dec 2026: "Once they hide it, show a temporary Undo button"). It stands at
     the foot, right under where the switch was pressed and over nothing else, and says where the garage can be had back later. Six seconds,
     longer while a mouse or the keyboard rests on it, twenty at most. Until then the garage only sleeps, so it is back as it was, with nothing built again. */
  var U = null;
  function offer(at){
    if (room && !H3 && !lost) close(); else { quiet = true; if (H3 && !still) H3.rest(true); }      // still on its way: it begins anew
    var k = $("homeKeys"), u = $("hrUndo"), b = u.querySelector("button"); k.classList.add("undoing"); u.hidden = false; words();
    u.style.marginRight = ""; var r = u.getBoundingClientRect(), gap = Math.min(r.right - at.right, r.left - 12); if (gap > 0) u.style.marginRight = Math.round(gap) + "px";
    if (U) U(); U = TPUndo.wait(u, b, function(){ settle(true); }); b.focus({ preventScroll: true });
  }
  // over: the garage is back, or it goes for good
  function settle(gone){ if (!U) return; U(); U = null; var u = $("hrUndo"), had = u.contains(document.activeElement); $("homeKeys").classList.remove("undoing"); u.hidden = true; if (gone) close(); if (had) $(with_ ? "hrSwitch" : "homeMain").focus({ preventScroll: true }); }
  function words(){ var u = $("hrUndo"); u.querySelector("span").innerHTML = "<b>" + escapeHTML(RRG.t("home.roomGone")) + "</b> <small>" + escapeHTML(RRG.t("home.roomBack")) + "</small>"; u.querySelector("button").textContent = RRG.t("home.roomUndo"); }
  // all of it goes: the drawing, the memory it took, and its pictures
  function close(){
    room = shown = ""; quiet = still = lost = false; if (H3){ H3.end(); H3 = null; var c = $("hrCanvas"), n = c.cloneNode(); c.replaceWith(n); } v.classList.remove("is-3d", "no-3d"); $("hrKept").hidden = true; ["hrBack", "hrStill", "hrKept"].forEach(function(i){ $(i).removeAttribute("src"); });
  }
  function paint(){
    label(); if (!with_) return; var who = avatar(), s = scene(), src = "assets/house/" + (lost ? "big/" : "") + who + (s.ride !== "car" ? "-on-" + s.ride : "") + ".webp", a = $("hrBack"), b = $("hrStill"), small = src.replace("big/", "");
    if (a.getAttribute("src") !== small) a.setAttribute("src", small); if (b.getAttribute("src") !== src) b.setAttribute("src", src);
    kept(); if (H3 && room === who){ var k = JSON.stringify(s); if (k !== shown){ shown = k; var h = H3; Promise.resolve(h.show(s)).then(function(){ if (h === H3) once(); }); } }
    else if (H3) open();
  }
  function open(){
    var who = avatar(); if (!with_ || lost || room === who) return; room = who;
    if (H3){ H3.end(); H3 = null; var c = $("hrCanvas"), n = c.cloneNode(); c.replaceWith(n); v.classList.remove("is-3d"); }
        import("./house3d.js" + VER).then(function(m){ return m.open($("hrCanvas"), { id: who, calm: TPGarage.calm(), lite: TPGarage.lite(), slow: true, from: function(){ return TPGarage.brought(who); },      // from My house: it begins as it stood there
      tired: window.TPHome3D ? null : tired, badges: TPGarage.badges(), touched: function(){}, looked: function(){ if (look) look.used(); } }); }).then(function(h){
      if (room !== who){ h.end(); return; } H3 = h; quiet = still = false; size(); shown = JSON.stringify(scene());
      return h.show(scene()).then(function(){ if (H3 !== h) return; size(); h.start(); if (!TPGarage.laid()) h.react("hello"); requestAnimationFrame(function(){ requestAnimationFrame(function(){ v.classList.add("is-3d"); TPGarage.came(size); size(); }); }); setTimeout(keep, 5200); });
    }).catch(function(e){ console.warn("home room", e); if (room !== who) return; lost = true; v.classList.add("no-3d"); $("hrKept").hidden = true; paint(); TPGarage.came(); });
  }
  /* the page comes first: the 3D (1 to 2 MB, kept by the browser afterwards) waits until everything else is there and nobody is just pressing something; with the phone's data saver on, the picture is enough */
  // a device that draws 3D with its processor would spend all of it on a view: there the picture stays (a check that wants the 3D sets TPHome3D)
  function able(){ return !!window.TPHome3D || (window.TPGL ? TPGL.can(true) : false); }
  // Ultra low picked, or taken back, while the garage is here: the large picture, or the 3D again
  document.addEventListener("tp-gfx", function(){ if (!with_ || !window.TPGL || !TPGL.flat || window.TPHome3D) return; var f = TPGL.flat(); if (f === later.flat || f === !H3 && f === lost) return; later.flat = f; if (look && look.on()) look.stop(); close(); paint(); later(); });
  function later(){
    later.flat = !!(window.TPGL && TPGL.flat && TPGL.flat());
    if (!with_){ TPGarage.came(); return; }
    var n = navigator.connection || {}; if (n.saveData || /2g/.test(n.effectiveType || "") || !able()){ lost = true; v.classList.add("no-3d"); paint(); TPGarage.came(); return; }
    var go = function(){ if (document.hidden){ document.addEventListener("visibilitychange", go, { once: true }); return; } open(); }; setTimeout(function(){ (window.requestIdleCallback || function(f){ setTimeout(f, 200); })(go, { timeout: 2500 }); }, 350);
  }
  if (window.ResizeObserver){ var o = new ResizeObserver(size); o.observe(v); o.observe($("homeMain")); }
  window.addEventListener("resize", size); window.addEventListener("scroll", rest, { passive: true });
  var down = false; document.addEventListener("pointerdown", function(){ down = true; }, true); ["pointerup", "pointercancel"].forEach(function(n){ document.addEventListener(n, function(){ setTimeout(function(){ if (down){ down = false; if (moved){ moved = false; size(); } } }, 60); }, true); });
  // the menu goes at a press beside it: what is under the finger stays there until the press has landed
  var moved = false; new MutationObserver(function(){ if (down){ moved = true; return; } size(); setTimeout(size, 240); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });      // the menu comes or goes
  if (RRG.onChange) RRG.onChange(paint); T.onChange(paint); document.addEventListener("tp-lang-change", function(){ paint(); size(); if (U) words(); });
  document.addEventListener("tp-character", function(){ setTimeout(paint, 0); });      // another character or other eyes, from the window behind the photo: at once
  TPGarage.from({ canvas: "#hrCanvas", h3: function(){ return with_ && v.classList.contains("is-3d") ? H3 : null; }, who: avatar, size: size, on: function(){ if (H3 && !still) H3.rest(quiet); } });
  $("hrSwitch").addEventListener("click", function(){ if (!aim) return; show(false, false, true); rrgPrefSet("homeRoom", false); });
  $("hrUndo").querySelector("button").addEventListener("click", function(){ clearInterval(U); show(true); rrgPrefSet("homeRoom", true); });
  window.addEventListener("resize", function(){ $("hrUndo").style.marginRight = ""; });
  rrgWatchPref("homeRoom", function(x){ rrgPrefAdopt("homeRoom", x); show(wants()); });      // chosen on another device, or by who is signed in here now
  window.addEventListener("pageshow", function(e){ if (e.persisted) show(wants(), true); });      // back from My house or Settings to the page as it was kept
  if (wants() !== with_) show(wants(), true); label(); if (!with_) TPGarage.foot(false);
  size(); paint(); if (document.readyState === "complete") later(); else window.addEventListener("load", later);
  window.TPHomeRoom = { on: function(){ return with_; }, show: show, state: function(){ return { h3: H3, free: free(), quiet: quiet, lost: lost, still: still }; } };
})();
