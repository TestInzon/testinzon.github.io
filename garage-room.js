/* garage-room.js — v2.531.0 · the garage, one and the same on Home and in My house.
   The owner, 26 Dec 2026: "make home match the garage so that when entering garage it's a smooth transition".
   Two pages, one room. What stands in it is worked out here for both (scene), and whoever goes from one page to the other takes the
   view along: the picture as it is at that moment, and how the camera, the plate and the character stand in it. The next page shows
   that picture from its very first frame, in the same place; its own 3D begins exactly there, comes in over it unseen, and only then
   moves softly to its own angle. Nothing is waited for: without the picture, or without 3D, the pages change as they always did.
     TPGarage.photos(ver)       a promise of the camera, photo-cam.js
     TPGarage.scene(who, x)     what house3d.js shows; x: what is being tried instead (My house)
     TPGarage.lay(view)         right after the room in the page: the picture that was brought along, if there is one
     TPGarage.brought(who)      how the 3D begins: house3d.js, from
     TPGarage.start()           the part left free as it was on the page before, for this window; null: there is none
     TPGarage.came(then)        the 3D is there, or never will be: the picture goes, then() lets the camera move
     TPGarage.from(o)           this page's own room: o.h3() is what may be taken along, o.who() whose it is, o.size() measures the page, o.on() goes on
                                when somebody stays after all
   Loaded in the head, so that the picture is ready before the page is drawn. tests/smooth.mjs films it, both ways. */
(function(){
  "use strict";
  var KEY = "tp_garage_over", page = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, ""), OTHER = { home: "house", house: "home" }[page], root = document.documentElement, got = null, img = null, view = null, mine = null, going = 0, put = 0;
  function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  /* the garage's own light version: no fur, no shadows, no blades of grass, a third of the dots. For a small weak phone, and since v2.1163.0 for whoever has Graphics at Low, or whose
     device settled there by itself: until then that changed nothing here (the owner, 2 Jan 2027: "for slower devices this game MUST be optimised") */
  function lite(){ return Math.min(window.innerWidth, window.innerHeight) < 700 && (navigator.hardwareConcurrency || 4) <= 4 || !!(window.TPGL && TPGL.eased && TPGL.eased() >= 4); }

  // The strip a phone paints under the site goes on in the ground's colour where the room reaches the bottom of the window (homescreen.js)
  var GROUND = { dolphin: "#E0C690", wombat: "#A9CE77", turtle: "#FDDE89", cockatoo: "#A0D47A", koala: "#6B944A", platypus: "#92C26D", kookaburra: "#9EAD63", magpie: "#D9A07A", kangaroo: "#C57D52", wallaby: "#93D169" }, footOf = "";
  // Home has the garage only for who wants it there (home-room.js)
  function athome(){ try { return localStorage.getItem("tp_acct_homeRoom") === "true"; } catch(e){ return false; } }
  function foot(who){ footOf = who === false ? "" : who || footOf; if (window.TPBar) TPBar.ground(window.matchMedia && matchMedia("(min-aspect-ratio:5/6) and (min-width:640px)").matches && footOf ? GROUND[footOf] : ""); }
  window.addEventListener("resize", function(){ if (footOf) foot(); });

  // ── what stands in it ──
  function scene(who, x){
    var T = window.TPShells, C = window.TPShellsCore, look = T.look(who), ride = (look.ride || "").slice(2) || "car", at = function(r){ var p = (T.house().paint || {})[r]; return p && T.owned("p-" + r + "-" + p) && C.PAINTS[p] ? C.PAINTS[p] : ""; };
    var s = { ride: ride, paint: "", home: T.room(who), at: undefined, fresh: "", look: look, close: false }; if (x) Object.keys(x).forEach(function(k){ if (x[k] !== undefined) s[k] = x[k]; });
    if (!x || x.paint === undefined) s.paint = at(s.ride); if (window.TPStickers) s.stuck = TPStickers.mine(who); foot(who); return s;
  }
  // how many of your badges stand on the shelf: from the account, and until it has answered as many as last time
  function badges(){ var r = typeof RRG === "undefined" ? null : RRG, a = r && r.user ? r.achievements : r && r.ready ? {} : null, k = "tp_garage_badges", n = a ? Math.min(5, Object.keys(a).length) : 0; try { if (a) localStorage.setItem(k, n); else n = Math.min(5, +localStorage.getItem(k) || 0); } catch(e){} return n; }

  // ── coming in ──
  function read(){
    var v = null; try { v = JSON.parse(sessionStorage.getItem(KEY) || "null"); sessionStorage.removeItem(KEY); } catch(e){}
    if (page === "home" && !athome()) return;
    if (!v || v.to !== page || Math.abs(Date.now() - v.t) > 12000 || v.iw !== window.innerWidth || /^#visit/.test(location.hash) || !/^data:image\/jpeg;base64,[\w+\/=]+$/.test(v.pic || "")) return;
    got = v; img = new Image(); img.className = "room-over"; img.alt = ""; img.decoding = "sync"; img.src = got.pic; img.style.cssText = "left:" + got.x + "px;top:" + got.y + "px;width:" + got.w + "px;height:" + got.h + "px"; root.classList.add("from-room"); clearTimeout(read.t); read.t = setTimeout(function(){ came(); }, 15000); set();
  }
  function set(){ if (img && view) view.insertBefore(img, view.querySelector("canvas")); }
  function lay(id){ view = document.getElementById(id); set(); }
  /* The browser may have prepared this page beforehand, or kept it from last time: then the picture comes only as the page is shown. Its 3D, if it
     is there already, steps back to where the other page left off, and goes on from there */
  function late(){ read(); if (!got) return; root.classList.add("room-late"); setTimeout(function(){ root.classList.remove("room-late"); }, 600); var h = mine && mine.h3(); if (!h || got.id !== mine.who()) return; var o = got; mine.size(); if (!calm()) h.begin(o); h.draw(); img.remove(); requestAnimationFrame(function(){ came(mine.size); }); }
  if (document.prerendering) document.addEventListener("prerenderingchange", late, { once: true }); else read();
  function start(){      // the free part keeps its place on the glass, whatever size this page's room has
    if (!got || !got.free || !view || calm()) return null; var r = view.getBoundingClientRect(), f = got.free; return { l: got.x + f.l - r.left, t: got.y + f.t - r.top, r: r.right - (got.x + got.w - f.r), b: r.bottom - (got.y + got.h - f.b), nl: f.nl || 0, nr: f.nr || 0 };
  }
  function came(then){
    var i = img; img = null; if (!i){ got = null; if (then) then(); return; } clearTimeout(read.t);
    setTimeout(function(){ got = null; if (then) then(); }, 300);
    var own = view && view.classList.contains("is-3d"); if (!own) i.classList.add("out"); setTimeout(function(){ i.remove(); }, own ? 420 : 320); setTimeout(function(){ root.classList.remove("from-room"); }, 900);
  }

  // ── going out ──
  function pack(){
    if (OTHER === "home" && !athome()) return false; var h = mine && mine.h3(), v = h && h.take && h.take(true); if (!v || !v.pic) return false; var r = document.querySelector(mine.canvas).getBoundingClientRect();
    try { sessionStorage.setItem(KEY, JSON.stringify(Object.assign(v, { to: OTHER, t: Date.now(), iw: window.innerWidth, x: r.left, y: r.top, w: r.width, h: r.height }))); } catch(e){ return false; } put = Date.now(); return true;
  }
  function drop(){ if (!put) return; put = 0; try { sessionStorage.removeItem(KEY); } catch(e){} }
  function there(u){ try { var a = new URL(u, location.href); return a.origin === location.origin && a.pathname.split("/").pop().replace(/\.html$/, "") === OTHER && !/^#visit/.test(a.hash); } catch(e){ return false; } }
  function link(e){ var a = e.target.closest && e.target.closest("a[href]"); return !!a && (!a.target || a.target === "_self") && there(a.href); }
  function stay(){ clearTimeout(going); going = 0; drop(); if (mine) mine.on(); }
  // the room stands still from the press on, so that what was taken along is what is seen last. Somebody who doesn't go after all has it moving again
  function hold(){ if (going) return; if (!pack()) return; mine.h3().rest(true); going = setTimeout(stay, 1600); }
  if (OTHER){
    document.addEventListener("pointerdown", function(e){ if (!e.button && link(e)) hold(); }, true);
    document.addEventListener("pointercancel", function(){ if (going) stay(); }, true);
    document.addEventListener("click", function(e){ if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || !link(e)) return; hold(); }, true);
    window.addEventListener("pageswap", function(e){ var a = e.activation, u = a && a.entry && a.entry.url; if (!u) return; if (!there(u)) drop(); else if (!put || Date.now() - put > 1500) pack(); });      // the back button and a swipe too
    window.addEventListener("pageshow", function(e){ if (e.persisted){ var v = sessionStorage.getItem(KEY); stay(); if (v){ try { sessionStorage.setItem(KEY, v); } catch(x){} late(); } } });
  }
  // no 3D here and a narrow, tall part free: the picture shows whoever lives there whole, not the gap between them and the car
  function middle(img, r){ return r < .8 ? (/-on-/.test(img.getAttribute("src") || "") ? "46%" : "13%") + " 62%" : ""; }
  // the 3D of the room, or nothing where Ultra low is picked (v2.659.0): then the page shows its picture
  function solid(ver){ return window.TPGL && TPGL.flat && TPGL.flat() ? Promise.reject(null) : import("./house3d.js" + ver); }
  // the camera and the photos (photo-cam.js): fetched when somebody first wants one
  var photos_ = null;
  function photos(ver){ return photos_ || (photos_ = (function(){ var css = new Promise(function(ok){ var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "photos.css" + ver; l.onload = l.onerror = ok; document.head.appendChild(l); }), go = css; ["photo-core.js", "photo-store.js", "photo-cam.js"].forEach(function(f){ var p = new Promise(function(ok, no){ var s = document.createElement("script"); s.src = f + ver; s.async = false; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); go = Promise.all([go, p]); }); return go.then(function(){ return window.TPCamera; }, function(e){ photos_ = null; throw e; }); })()); }
  window.TPGarage = { solid: solid, photos: photos, foot: foot, middle: middle, scene: scene, badges: badges, calm: calm, lite: lite, lay: lay, start: start, came: came, brought: function(who){ return got && got.id === who && !calm() ? got : null; }, laid: function(){ return !!img; }, from: function(o){ mine = o; }, now: function(){ return mine && mine.h3(); } };
})();
