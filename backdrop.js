/* backdrop.js — v2.250.0 · which picture stands behind each game: 2D or 3D.
   The owner, 25 Dec 2026: "allow one of those styles to become a reward for
   completing a certain amount of achievements", and "Yes, 3D is the prize".

   · Everybody has the drawn 2D pictures. NEED achievements of a game's own
     unlock that game's 3D picture; Settings holds the choice, one per game.
   · Loaded in the head, before the first paint: a game page names itself on
     this script's tag (data-of), and data-backdrop="soft" goes on <html> at
     once, so nobody sees the 2D picture first and only one is ever fetched.
   · Kept at prefs/backdrop on the account, tp_acct_backdrop on the device:
     { showdown: "soft", told: { showdown: true } }. told = the news was seen.
     Everyone in a room sees their own; nothing about it is in the room.
   · The pick counts only while the achievements are there. When they are
     cleared (the fresh start before Live) the game shows 2D again.
   · The news is one small card for everything that is new. It waits for the
     achievement's own message, a round, a film, the podium, another card or
     somebody typing, and it goes at once when a round starts under it.

     TPBackdrop.count(of), open(of), choice(of), choose(of, "soft" | "")
     TPBackdrop.panelHTML()          the choice, for Settings
     TPBackdrop.picture(of, look, small), way(of), stepsHTML(n), now(of)   for backdrop-view.js
     TPBackdrop.sync(), hear(uid)  called by app-common.js
     TPBackdrop.gone(), waiting()    for the shells' own card (shells.js)
     window.__tpPrizeWait            a game page's "not now", if it has one   */
(function(){
  "use strict";
  var NEED = 5, GAMES = ["showdown", "stamp", "impostor"], FILE = { showdown: "fv", stamp: "stamp", impostor: "impostor" };
  var KEY = "tp_acct_backdrop", root = document.documentElement;
  var OF = (document.currentScript && document.currentScript.getAttribute("data-of")) || "";
  var heard = false, heardFor = "", card = null, timer = null, calmAt = 0;

  function read(){
    if (window.TPSeat && TPSeat.ofOther && TPSeat.ofOther("backdrop")) return {};
    try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && typeof v === "object" ? v : {}; } catch(e){ return {}; }
  }
  function look(){ return root.getAttribute("data-backdrop") === "soft" ? "soft" : ""; }
  function put(v){ if (v) root.setAttribute("data-backdrop", v); else root.removeAttribute("data-backdrop"); }
  // before the first paint: this device's copy, if it is this person's
  if (OF && read()[OF] === "soft") put("soft");

  function R(){ return typeof RRG !== "undefined" ? RRG : null; }
  function t(k, p){ return R().t(k, p); }
  function ko(){ return (root.getAttribute("lang") || "").indexOf("ko") === 0; }
  function still(){ return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function name(of){ return t("nav." + of); }
  function picture(of, soft, little){ return "assets/backdrops/" + (little ? "small/" : "") + "bg-" + FILE[of] + (soft ? "-soft-" : "-inked-") + (ko() ? "ko" : "en") + ".webp"; }
  function small(of, soft){ return picture(of, soft, true); }
  function known(){ var r = R(); return !!(r && r.user && r.achievements); }

  // ── What is unlocked ──
  function count(of){
    var r = R(), got = (r && r.user && r.achievements) || {};
    return r && r.ACHIEVEMENT_DEFS ? r.ACHIEVEMENT_DEFS.filter(function(d){ return d.program === of && got[d.id]; }).length : 0;
  }
  function open(of){ return count(of) >= NEED; }
  function choice(of){ return open(of) && read()[of] === "soft" ? "soft" : ""; }
  function save(change){
    var v = Object.assign({}, read()); change(v);
    if (typeof rrgPrefSet === "function") rrgPrefSet("backdrop", v);
  }
  function choose(of, v){
    if (GAMES.indexOf(of) < 0 || (v && !open(of))) return false;
    save(function(p){ p[of] = v ? "soft" : ""; });
    paint();
    return true;
  }

  // ── The picture on this page ──
  // Changed while somebody looks at it, the old picture fades off the new one.
  function paint(){
    if (!OF) return;
    var r = R(); if (!r || (r.user ? !r.achievements || !heard : !r._authResolved)) return;   // not known yet: what the device said stands
    var next = choice(OF); if (next === look()) return;
    var bg = document.querySelector(".game-bg");
    if (!bg || still() || document.hidden){ put(next); return; }
    var img = new Image(), done = false;
    var go = function(){
      if (done) return; done = true;
      if (choice(OF) !== next || look() === next) return;
      var old = bg.cloneNode(false); old.classList.add("bd-was"); old.style.backgroundImage = getComputedStyle(bg).backgroundImage;
      bg.parentNode.insertBefore(old, bg.nextSibling);
      put(next);
      void old.offsetWidth; old.classList.add("go");
      setTimeout(function(){ old.remove(); }, 900);
    };
    img.onload = img.onerror = go;
    img.src = picture(OF, next, false);
  }

  // ── The news ──
  function fresh(){
    if (!known() || !heard) return [];
    var told = read().told || {};
    return GAMES.filter(function(of){ return open(of) && !told[of] && read()[of] !== "soft"; });
  }
  function busy(){
    var a = document.activeElement;
    try {
      return document.hidden || document.prerendering || gone() ||
        R()._achOnWay > 0 || !!(window.TPAch && TPAch.busy()) || !!(window.Podium3D && Podium3D.active && Podium3D.active()) ||
        root.classList.contains("tc-open") || root.classList.contains("sd-restoring") || root.classList.contains("sd-guest-setup") ||
        !!(a && a.matches && a.matches("input:not([type=checkbox]):not([type=range]), textarea, select") && a.value) ||
        [].some.call(document.querySelectorAll("#leaveRoundAsk, .still-ask:not([hidden]), .invite-banner.show, .ach-pop.show, .pp-panel.pp-open, .sb-drawer-open"), function(e){ return e.getClientRects().length > 0; }) ||
        [].some.call(document.querySelectorAll('[aria-modal="true"]'), function(e){ return e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : e.getClientRects().length > 0; });      // any window somebody has open (28 Dec 2026: the news came in under the handbook and took the keyboard's place from it)
    } catch(e){ return true; }
  }
  function tick(){
    if (card){ if (gone() || heardElsewhere()) close(false); return; }
    var list = fresh();
    if (!list.length){ clearInterval(timer); timer = null; calmAt = 0; return; }
    if (busy()){ calmAt = 0; return; }
    if (!calmAt){ calmAt = Date.now(); return; }
    if (Date.now() - calmAt >= 1000) show(list);
  }
  // A game page knows best (Impostor's results stand while its room still says
  // "playing"); the round goes on without waiting for this card.
  function gone(){ return window.__tpPrizeWait ? !!window.__tpPrizeWait() : window.__rrgRoundActive === true; }
  // answered on another device, or in another tab
  function heardElsewhere(){ var v = read(), told = v.told || {}; return heard && !!card.shownAt && card.list.every(function(of){ return told[of] || v[of] === "soft"; }); }
  function names(list){
    var n = list.map(name);
    return n.length < 2 ? n[0] : ko() ? n.join(", ") : n.slice(0, -1).join(", ") + " " + t("bd.and") + " " + n[n.length - 1];
  }
  function pic(of){
    return '<span class="bd-pic"><img src="' + small(of, false) + '" alt=""><span class="bd-wipe"><img src="' + small(of, true) + '" alt=""></span><span class="bd-shine"></span></span>';
  }
  function words(list){
    var one = list.length === 1;
    return { title: t(one ? "bd.oneT" : "bd.manyT"), text: one ? t("bd.oneD", { n: count(list[0]), game: name(list[0]) }) : t("bd.manyD", { games: names(list) }), use: t(one ? "bd.useNow" : "bd.useAll") };
  }
  function show(list){
    var w = words(list), el = document.createElement("div"), back = document.activeElement;
    el.className = "tc-backdrop bd-news"; el.id = "bdNews";
    el.innerHTML = '<div class="tc-card" role="dialog" aria-modal="true" aria-labelledby="bdTitle" aria-describedby="bdText">' +
      '<div class="bd-pics' + ["", " two", " three"][list.length - 1] + '">' + list.map(pic).join("") + "</div>" +
      '<div class="tc-body"><h2 class="tc-title" id="bdTitle"></h2><p class="tc-desc" id="bdText"></p>' +
      '<button type="button" class="tc-play" data-bd="use"></button><button type="button" class="bd-later" data-bd="later"></button>' +
      '<p class="note bd-note"></p></div></div>';
    el.querySelector("#bdTitle").textContent = w.title; el.querySelector("#bdText").textContent = w.text;
    el.querySelector("[data-bd=use]").textContent = w.use; el.querySelector("[data-bd=later]").textContent = t("bd.later"); el.querySelector(".bd-note").textContent = t("bd.where");
    card = { el: el, list: list, back: back, at: Date.now(), over: false };
    el.addEventListener("click", function(ev){
      var b = ev.target.closest && ev.target.closest("[data-bd]");
      if (b) close(true, b.getAttribute("data-bd") === "use"); else if (ev.target === el && Date.now() - card.at > 600) close(true, false);
    });
    // both pictures in hand first: a wipe over an empty box shows nothing
    var imgs = [].slice.call(el.querySelectorAll("img")), left = imgs.length, begun = false;
    var go = function(){
      if (begun || !card || card.el !== el) return; begun = true;
      if (gone() || document.getElementById("bdNews")){ card = null; calmAt = 0; return; }
      document.body.appendChild(el); root.classList.add("tc-open"); document.body.classList.add("tc-open");
      void el.offsetWidth; el.classList.add("show"); card.shownAt = Date.now();
      try { el.querySelector("[data-bd=use]").focus({ preventScroll: true }); } catch(e){}
      setTimeout(function(){ if (card && card.el === el && !card.over && window.TPSfx) TPSfx.play("milestone"); }, still() ? 0 : 420);
    };
    imgs.forEach(function(i){ i.onload = i.onerror = function(){ if (--left < 1) go(); }; });
    setTimeout(go, 4000);
  }
  // seen: the player answered it. A round that starts under it closes it; seen
  // for two seconds it has been told, else it comes back when things are calm.
  function close(answered, use){
    var c = card; if (!c || c.over) return;
    c.over = true;
    var told = answered || (c.shownAt && Date.now() - c.shownAt > 2000);
    if (told && (answered || !heardElsewhere())) save(function(p){ p.told = Object.assign({}, p.told); c.list.forEach(function(of){ p.told[of] = true; if (use) p[of] = "soft"; }); });
    c.el.classList.remove("show"); root.classList.remove("tc-open"); document.body.classList.remove("tc-open");
    setTimeout(function(){ c.el.remove(); card = null; calmAt = 0; if (c.back && document.contains(c.back) && c.back !== document.body) try { c.back.focus({ preventScroll: true }); } catch(e){} }, 200);
    if (use){
      paint();
      if (c.list.indexOf(OF) < 0) R().toast(t("bd.saved", { game: names(c.list), look: "3D" }));
    }
    document.dispatchEvent(new CustomEvent("tp-backdrop-change"));
  }
  document.addEventListener("keydown", function(ev){
    if (!card || !card.shownAt) return;
    if (ev.key === "Escape") return close(true, false);
    if (ev.key !== "Tab") return;
    var b = card.el.querySelectorAll("button"), at = [].indexOf.call(b, document.activeElement);
    ev.preventDefault(); b[(at + (ev.shiftKey ? b.length - 1 : 1)) % b.length].focus();
  });

  // ── The choice, in Settings ──
  // The picture opens big (backdrop-view.js) and chooses nothing; the button under
  // it chooses. A 3D one still locked is grey (the owner, 25 Dec 2026: "for the
  // unlockable 3d backgrounds, maybe grey it out?"): the picture alone, since all
  // of it can be pressed. Under it stands the way to it: the achievements still to
  // earn (a guest: the sign-in page). Once earned, the colour comes back in, once,
  // when the player has it in view: MARK_KEY is who saw which one grey on this device.
  var MARK_KEY = "tp_bd_grey";
  function marks(){ try { var m = JSON.parse(localStorage.getItem(MARK_KEY) || "null"); return m && (!R().user || m.uid === R().user.uid) ? m : { of: {} }; } catch(e){ return { of: {} }; } }
  function mark(of, on){
    var m = marks(); if (!known() || !!m.of[of] === on) return;
    m.uid = R().user.uid; if (on) m.of[of] = 1; else delete m.of[of];
    try { localStorage.setItem(MARK_KEY, JSON.stringify(m)); } catch(e){}
  }
  function colour(box){
    [].forEach.call(box.querySelectorAll("[data-bd-back]"), function(e){
      var of = e.getAttribute("data-bd-back"), seen = false, done = function(){
        if (!document.contains(e)) return io && io.disconnect();
        if (!seen || !known() || document.hidden || card || fresh().length) return setTimeout(done, 400);   // the news first
        if (io) io.disconnect();
        mark(of, false); e.removeAttribute("data-bd-back"); e.classList.remove("bd-grey");
      }, io = window.IntersectionObserver ? new IntersectionObserver(function(l){ var was = seen; seen = l[l.length - 1].isIntersecting; if (seen && !was) setTimeout(done, 350); }, { threshold: .7 }) : null;
      if (io) io.observe(e); else { seen = true; done(); }
    });
  }
  function way(of){ return R().user ? "profile.html#ach-" + of : "index.html"; }
  function stepsHTML(n){ return '<span class="bd-steps" aria-hidden="true">' + [0, 1, 2, 3, 4].map(function(i){ return "<i" + (i < n ? ' class="got"' : "") + "></i>"; }).join("") + "</span>"; }
  // Until the account is here, what this device last knew stands: nothing somebody
  // has earned turns up grey, or "2D" as chosen, for the first second of a page.
  function now(of){
    var r = R(), v = read(), wait = !r._authResolved || !!(r.user && !r.achievements);
    return wait ? { wait: true, open: v[of] === "soft" || !!(v.told && v.told[of]), look: v[of] === "soft" ? "soft" : "" } : { wait: false, open: open(of), look: choice(of) };
  }
  function tile(of, soft){
    var r = R(), at = now(of), has = at.open, on = soft ? at.look === "soft" : at.look !== "soft", n = Math.min(NEED, count(of)), look = soft ? "3D" : "2D", who = escapeHTML(name(of) + ", " + look);
    if (soft && !at.wait && !has) mark(of, true);
    var grey = soft && !has, back = soft && has && marks().of[of];
    if (back && on){ if (!at.wait) mark(of, false); back = false; }   // picked from the news: nothing left to reveal
    var top = '<button type="button" class="bd-see" data-bd-see="' + of + '" data-bd-pic="' + (soft ? "soft" : "") + '" aria-haspopup="dialog" aria-label="' + escapeHTML(t("bd.see", { game: name(of), look: look })) + '">' +
      '<span class="bd-pic' + (grey || back ? " bd-grey" : "") + '"' + (back ? ' data-bd-back="' + of + '"' : "") + '><img src="' + small(of, soft) + '" alt="" loading="lazy"></span><span class="bd-grow" aria-hidden="true"><span class="tp-ic tp-ic-expand"></span></span></button>';
    if (!soft || has)
      return '<div class="bd-tile' + (on ? " on" : "") + '">' + top + '<div class="bd-words"><b>' + look + '</b><button type="button" class="bd-use" data-bd-of="' + of + '" data-bd-look="' + (soft ? "soft" : "") + '" aria-pressed="' + on + '" aria-label="' + who + ": " + escapeHTML(on ? t("bd.on") : t("set.use")) + '">' +
        (on ? '<span class="tp-ic tp-ic-check" aria-hidden="true"></span>' : "") + escapeHTML(on ? t("bd.on") : t("set.use")) + "</button></div></div>";
    if (at.wait) return '<div class="bd-tile" aria-busy="true">' + top + '<div class="bd-words bd-wait"><b>3D<span class="tp-ic tp-ic-lock" aria-hidden="true"></span></b><span>&nbsp;</span>' + stepsHTML(0) + "</div></div>";
    var line = r.user ? t("bd.progress", { n: n, of: NEED }) : t("bd.guest");
    return '<div class="bd-tile">' + top + '<a class="bd-words bd-locked" href="' + way(of) + '" aria-label="' + escapeHTML(name(of) + ", 3D. " + (r.user ? t("bd.progressIn", { n: n, of: NEED, game: name(of) }) + " " + t("bd.how") : line)) + '">' +
      '<b>3D<span class="tp-ic tp-ic-lock" aria-hidden="true"></span></b><span>' + escapeHTML(line) + "</span>" + stepsHTML(n) + "</a></div>";
  }
  function panelHTML(){
    return GAMES.map(function(of){
      return '<div class="bd-game" role="group" aria-label="' + escapeHTML(name(of)) + '"><div class="bd-name">' + R().ic({ showdown: "gamepad", stamp: "stamp", impostor: "mask" }[of]) + escapeHTML(name(of)) + "</div>" + tile(of, false) + tile(of, true) + "</div>";
    }).join("");
  }

  // ── What the page tells this file ──
  function hear(uid){ heard = true; heardFor = uid || ""; sync(); }
  function sync(){
    var r = R(), me = r && r.user ? r.user.uid : "";
    if (me !== heardFor){ heard = false; heardFor = me; if (card && card.shownAt) close(false); }
    paint();
    if (!timer && fresh().length) timer = setInterval(tick, 300);
  }
  window.TPBackdrop = { NEED: NEED, GAMES: GAMES, count: count, open: open, choice: choice, choose: choose, panelHTML: panelHTML, now: now, colour: colour, stepsHTML: stepsHTML, picture: picture, way: way, hear: hear, sync: sync, busy: busy, gone: gone, waiting: function(){ return !!card || fresh().length > 0; } };
})();
