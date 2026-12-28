/* backdrop-view.js — v2.291.0 · a background, big (Settings, Backgrounds).
   The owner, 25 Dec 2026: "in the background selector in settings allow to
   preview the pictures bigger".

   · A tap on a small picture opens it as large as the screen allows. Nothing is
     chosen by that; choosing is its own button, here and on the page.
   · Swipe, arrows or arrow keys go through all six: 2D and 3D of each game.
   · "In the game" puts the picture behind the game's first screen: the game's
     own style files in a frame of its own (no script runs in it), so the crop,
     the dimming and the card are the real ones on this very screen.
   · A 3D one still locked can be looked at too: it is what the achievements
     are for. It says how many are left and leads to them.
   · Only the picture looked at is fetched big, and only once somebody has
     stopped on it; until then the small one, already here, stands in its place.
   · Closed by the button, a tap beside the picture, Escape or the phone's back.

     TPBackdropView.open(of, "soft" | "", use)   use(of, look): the player chose
     TPBackdropView.refresh()                    achievements or the pick changed */
(function(){
  "use strict";
  var V = (/[?&]v=[^&]*/.exec((document.currentScript && document.currentScript.src) || "") || [""])[0].replace(/^&/, "?");
  var B = window.TPBackdrop, root = document.documentElement, view = null;
  var LIST = [].concat.apply([], B.GAMES.map(function(of){ return [{ of: of, look: "" }, { of: of, look: "soft" }]; }));
  // the first screen of each game: check-v22910 holds these against the pages
  var PAGE = { showdown: "fv-page gs", stamp: "stamp-page gs", impostor: "imp-page gs" };
  var STYLES = ["app", "icons", "game-frame", "comic", "selector", "shell-pills"], OWN = { impostor: ["impostor-cine", "game-surface"], showdown: ["fv-cine", "game-surface"], stamp: ["stamp-film", "game-surface"] };
  var FONTS = "https://fonts.googleapis.com/css2?family=Lexend:wght@300..800&family=Noto+Sans+KR:wght@400..700&family=Bangers&family=Black+Han+Sans&display=swap";

  function t(k, p){ return RRG.t(k, p); }
  function esc(s){ return escapeHTML(s); }
  function still(){ return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function q(s){ return view.el.querySelector(s); }
  function slide(i){ return view.el.querySelectorAll(".bdv-slide")[i]; }

  // ── The game's first screen, for "In the game" ──
  var ONE = '<svg class="mc-ico" viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="3.6"/><path d="M4.5 20.5c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7"/></svg>';
  var TWO = '<svg class="mc-ico" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.6 2.9-6.2 6.5-6.2s6.5 2.6 6.5 6.2"/><circle cx="16.5" cy="7" r="2.7"/><path d="M15.2 13.3c.4-.1.9-.1 1.3-.1 3 0 5.5 2.2 5.5 5.3"/></svg>';
  function first(of){
    if (of !== "impostor")
      return '<div class="panel" id="modePanel"><h2 class="px-h">' + esc(t("sd.modeH")) + '</h2><p class="how-many">' + TPSeat.manyHTML(of) + '</p><div class="mode-choices">' +
        '<button type="button" class="mode-choice">' + ONE + "<span>" + esc(t("sd.modeSolo")) + '</span></button><button type="button" class="mode-choice">' + TWO + "<span>" + esc(t("sd.modeMulti")) + "</span></button></div></div>";
    return '<div class="panel" id="impSetupPanel"><h2 class="px-h">' + esc(t("imp.setupH")) + '</h2><p class="how-many">' + TPSeat.manyHTML(of) + '</p><div class="join-first"><span class="setup-ask">' + esc(t("sd.joinH")) + '</span><div class="join-row"><input type="text" placeholder="ABC234"><button type="button">' + esc(t("sd.joinWithCode")) + "</button></div></div>" +
      '<p class="setup-ask">' + esc(t("sd.orMake")) + '</p><div class="btn-row"><button type="button" class="primary">' + esc(t("imp.createRoom")) + "</button></div>" +
      '<ol class="imp-how">' + ["imp.how1", "imp.how2", "imp.how3", "imp.how4"].map(function(k){ return "<li>" + esc(t(k)) + "</li>"; }).join("") + "</ol></div>";
  }
  function game(of, look){
    var link = function(h){ return '<link rel="stylesheet" href="' + h + '">'; }, a = root.getAttribute("data-theme");
    return '<!doctype html><html lang="' + esc(root.getAttribute("lang") || "en") + '"' + (a ? ' data-theme="' + esc(a) + '"' : "") + (look ? ' data-backdrop="' + look + '"' : "") + '><head><meta charset="utf-8">' +
      link(FONTS) + STYLES.concat(OWN[of] || []).map(function(f){ return link(f + ".css" + V); }).join("") +
      "<style>html,body{overflow:hidden!important;scrollbar-gutter:auto!important}body.game-page .game-bg{animation:none!important}</style></head>" +
      '<body class="game-page ' + PAGE[of] + '" inert><div class="game-bg"></div><div id="sdHero"><div class="logo-band with-word"><span class="logo-band-word">' + esc(RRG.gameName(of)) + '</span></div></div>' +
      '<div id="stageRoot" data-stage="setup" data-layout="single"><div id="stageMain">' + first(of) + "</div></div></body></html>";
  }

  // ── One picture: the small one at once, the big one when it is here ──
  function load(i){
    if (!view || i !== view.i) return;
    var s = slide(i), it = LIST[i], big = s.querySelector(".bdv-big"), ready = function(){ if (view && !view.over && view.game && !s.querySelector("iframe")) frame(s, it); };
    if (big.classList.contains("here")) return ready();
    if (big.src) return;
    big.onload = function(){ (big.decode ? big.decode().catch(function(){}) : Promise.resolve()).then(function(){ big.classList.add("here"); ready(); }); };
    big.onerror = function(){ big.removeAttribute("src"); };   // the small one stays; the next visit tries again
    big.src = B.picture(it.of, it.look, false);
  }
  function frame(s, it){
    var f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-same-origin"); f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.title = "";
    f.onload = function(){ requestAnimationFrame(function(){ f.classList.add("here"); }); };
    f.srcdoc = game(it.of, it.look);
    s.appendChild(f);
  }

  // ── What stands around it ──
  function label(it){ return RRG.gameName(it.of) + ", " + (it.look ? "3D" : "2D"); }
  function dress(){
    if (!view) return;
    var it = LIST[view.i], st = B.now(it.of), has = !it.look || st.open, on = has && st.look === it.look, me = RRG.user, n = Math.min(B.NEED, B.count(it.of)), wait = st.wait && !has;
    var name = esc(RRG.gameName(it.of)) + ' <span class="bdv-look"><b>' + (it.look ? "3D" : "2D") + "</b>" + (has || wait ? "" : '<span class="tp-ic tp-ic-lock" aria-hidden="true"></span>') + "</span>";
    var act = wait ? "" : has
      ? '<button type="button" class="bdv-use' + (on ? " on" : "") + '" data-bdv="use" aria-pressed="' + on + '">' + (on ? '<span class="tp-ic tp-ic-check" aria-hidden="true"></span>' : "") + esc(t(on ? "bd.on" : "bd.useThis")) + "</button>"
      : '<div class="bdv-left"><span>' + esc(me ? t(n === B.NEED - 1 ? "bd.leftOne" : "bd.left", { n: B.NEED - n }) : t("bd.guest")) + "</span>" + (me ? B.stepsHTML(n) : "") + "</div>" +
        '<a class="bdv-use" data-bdv="way" href="' + B.way(it.of) + '">' + esc(t(me ? "bd.seeLeft" : "signin.signInH")) + "</a>";
    if (view.name !== name){ view.name = name; q(".bdv-name").innerHTML = name; }
    if (view.act !== act){
      var had = document.activeElement && q(".bdv-act").contains(document.activeElement);
      view.act = act; q(".bdv-act").innerHTML = act;
      if (had) focus(q(".bdv-act .bdv-use") || q("[data-bdv=close]"));
    }
    [["prev", 0], ["next", LIST.length - 1]].forEach(function(p){
      var b = q("[data-bdv=" + p[0] + "]"), end = view.i === p[1];
      if (end && document.activeElement === b) focus(q("[data-bdv=" + (p[0] === "prev" ? "next" : "prev") + "]"));
      b.disabled = end;
    });
    q("[data-bdv=pic]").classList.toggle("on", !view.game); q("[data-bdv=pic]").setAttribute("aria-pressed", !view.game);
    q("[data-bdv=game]").classList.toggle("on", view.game); q("[data-bdv=game]").setAttribute("aria-pressed", view.game);
    view.el.classList.toggle("in-game", view.game);
    LIST.forEach(function(x, i){ slide(i).setAttribute("aria-hidden", i !== view.i); });
  }
  function focus(e){ try { e && e.focus({ preventScroll: true }); } catch(x){} }

  // ── From one to the next ──
  function go(i, now){
    i = Math.max(0, Math.min(LIST.length - 1, i));
    var tr = q(".bdv-track"); view.to = i;
    tr.scrollTo({ left: i * tr.clientWidth, behavior: now || still() ? "instant" : "smooth" });
    if (now) at(i);
  }
  function at(i){
    if (i !== view.i){ view.i = i; dress(); }
    clearTimeout(view.rest); view.rest = setTimeout(function(){ load(i); }, 140);   // passing by fetches nothing
  }
  function scrolled(){
    if (!view || view.over || !view.w) return;
    var tr = q(".bdv-track"); if (tr.clientWidth !== view.w) return;   // turning or folding: turned() puts it right
    at(Math.max(0, Math.min(LIST.length - 1, Math.round(tr.scrollLeft / view.w))));
  }
  function turned(){ if (!view || view.over || view.w === q(".bdv-track").clientWidth) return; view.w = q(".bdv-track").clientWidth; go(view.i, true); }

  function open(of, look, use){
    if (view) return;
    var i = LIST.findIndex(function(x){ return x.of === of && x.look === look; }); if (i < 0) return;
    var el = document.createElement("div");
    el.className = "bdv"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "bdvName");
    el.innerHTML = '<div class="bdv-track" tabindex="-1">' + LIST.map(function(it){
        return '<div class="bdv-slide"><div class="bdv-pic"><img class="bdv-small" src="' + B.picture(it.of, it.look, true) + '" alt="' + esc(label(it)) + '" draggable="false"><img class="bdv-big" alt="" draggable="false"></div></div>'; }).join("") + "</div>" +
      '<div class="bdv-top"><h2 class="bdv-name" id="bdvName" aria-live="polite"></h2><button type="button" class="bdv-round" data-bdv="close" aria-label="' + esc(t("common.close")) + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button></div>' +
      '<div class="bdv-foot"><button type="button" class="bdv-round bdv-prev" data-bdv="prev" aria-label="' + esc(t("bd.prev")) + '"><span class="tp-ic tp-ic-left" aria-hidden="true"></span></button>' +
      '<div class="tp-seg bdv-seg" role="group"><button type="button" data-bdv="pic">' + esc(t("bd.viewPic")) + '</button><button type="button" data-bdv="game">' + esc(t("bd.viewGame")) + "</button></div>" +
      '<button type="button" class="bdv-round bdv-next" data-bdv="next" aria-label="' + esc(t("bd.next")) + '"><span class="tp-ic tp-ic-right" aria-hidden="true"></span></button>' +
      '<div class="bdv-act"></div></div>';
    view = { el: el, i: i, use: use, game: false, back: { of: of, look: look } };
    document.body.appendChild(el); root.classList.add("tc-open"); document.body.classList.add("tc-open");
    dress(); turned();
    var tr = q(".bdv-track");
    tr.addEventListener("scroll", scrolled, { passive: true });
    el.addEventListener("click", press);
    if (window.ResizeObserver){ view.ro = new ResizeObserver(turned); view.ro.observe(tr); } else window.addEventListener("resize", turned);
    var me = view; setTimeout(function(){ if (view === me && !me.over) strip(true); }, still() ? 0 : 210);
    void el.offsetWidth; el.classList.add("show");
    focus(q("[data-bdv=close]"));
    try { history.pushState({ bdv: 1 }, ""); view.pushed = true; } catch(e){}
  }
  function press(ev){
    if (!view || view.over) return;
    var b = ev.target.closest && ev.target.closest("[data-bdv]"), k = b && b.getAttribute("data-bdv"), it = LIST[view.i];
    if (!k){ if (!view.game && ev.target.closest(".bdv-slide") && !ev.target.closest(".bdv-pic")) close(); return; }
    if (k === "close") close();
    else if (k === "prev" || k === "next") go((view.to == null ? view.i : view.to) + (k === "next" ? 1 : -1));
    else if (k === "pic" || k === "game"){ view.game = k === "game"; dress(); load(view.i); }
    else if (k === "use" && B.choice(it.of) !== it.look && B.choose(it.of, it.look)){ dress(); if (view.use) view.use(it.of, it.look); }
  }
  // Closed by a button: the step the phone's back would have taken is taken too.
  function close(){ if (!view || view.over) return; var p = view.pushed; shut(); if (p) history.back(); }
  function shut(){
    var v = view; if (!v || v.over) return;
    v.over = true; clearTimeout(v.rest); window.removeEventListener("resize", turned); if (v.ro) v.ro.disconnect(); strip(false);
    v.el.classList.remove("show"); root.classList.remove("tc-open"); document.body.classList.remove("tc-open");
    var b = document.querySelector('[data-bd-see="' + v.back.of + '"][data-bd-pic="' + v.back.look + '"]'); focus(b);
    setTimeout(function(){ v.el.remove(); if (view === v) view = null; }, still() ? 0 : 200);
  }
  // The strip a computer keeps free for its scroll bar would stay light beside the
  // dark layer: it is given back once the layer covers the page.
  function strip(on){ root.style.scrollbarGutter = on ? "auto" : ""; }
  window.addEventListener("popstate", function(){ shut(); });
  document.addEventListener("keydown", function(ev){
    if (!view || view.over) return;
    if (ev.key === "Escape"){ ev.preventDefault(); return close(); }
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight"){ ev.preventDefault(); return go((view.to == null ? view.i : view.to) + (ev.key === "ArrowRight" ? 1 : -1)); }
    if (ev.key !== "Tab") return;
    var b = view.el.querySelectorAll("button:not(:disabled), a[href]"), n = [].indexOf.call(b, document.activeElement);
    ev.preventDefault(); focus(b[(n + (ev.shiftKey ? b.length - 1 : 1) + (n < 0 && ev.shiftKey ? 1 : 0)) % b.length]);
  });
  window.TPBackdropView = { open: open, refresh: function(){ if (view && !view.over) dress(); } };
})();
