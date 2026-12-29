/* garage-visit.js — v2.441.0 · a friend's garage (the owner, 25 Dec 2026: "also have a feature to look around the house, and see
   friend's houses by viewing their profiles"). house.html#visit shows it in the place of your own: their character as it is
   dressed, what they ride, what they bought, and their badges if they show them. Nothing here can change anything of theirs.
   Whose: kept on this device only (tp_visit), never in the address. What is known of them: their profile, which friends read
   anyway (app-common.js, friendInfo). A wave is a note on your OWN profile that they read: RRG.wave. */
(function(){
  "use strict";
  if (!window.TPVisit) return;
  var W = {
    of: ["{name}'s garage", "{name}님의 차고"], look: ["Drag the picture to look around. Tap things to see what they do.", "그림을 밀면 둘러볼 수 있어요. 물건을 톡 건드려 보세요."], bare: ["{name} hasn't furnished yet. It's still a nice garage.", "{name}님은 아직 꾸미지 않았어요. 그래도 멋진 차고예요."],
    wave: ["Wave to {name}", "{name}님에게 손 흔들기"], waved: ["You waved today", "오늘 인사했어요"], told: ["{name} will see it in the bell.", "{name}님의 알림에 보여요."], fail: ["That didn't go through. Please try again.", "처리하지 못했어요. 다시 시도해 주세요."],
    mine: ["Back to my garage", "내 차고로 가기"], get: ["I want one, {n}", "나도 갖기, {n}개"], shelf: ["In the garage", "차고에 있는 것"],
    only: ["You can visit the garages of your friends.", "친구의 차고에 놀러 갈 수 있어요."], friends: ["My friends", "내 친구"]
  };
  var $ = function(id){ return document.getElementById(id); }, uid = window.TPVisit, C = window.TPShellsCore, N = window.TPHouseNames, H3 = null, shown = "", pick = "", said = "", busy = false, html = "", since = Date.now(), room = "";
  var VER = N.ver, esc = escapeHTML;
  function ko(){ return RRG.langPref() === "ko"; }
  function l(p){ return p[ko() ? 1 : 0]; }
  function t(k, p){ var s = l(W[k]); return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
  function info(){ return (RRG.friends || {})[uid] ? (RRG.friendInfo || {})[uid] : null; }
  function avatar(i){ var a = avatarById(i.avatarId); return a ? a.id : DEFAULT_AVATAR_ID; }
  function home(i){ return C.roomOf(i.home || {}, "", true); }      // [["cloud"], ["beanbag", -271, 30, 43]]
  function ride(i){ return avatarRide({ look: i.look || {} }) || "car"; }
  var give = window.TPStickerGive ? TPStickerGive({ uid: uid, name: function(){ return (info() || {}).name || ""; }, who: function(){ return avatar(info() || {}); }, paint: function(){ paint(); } }) : null;      // v2.697.0: stickers and verses on their walls (sticker-give.js)
  function scene(){ var i = info(), k = pick, s = { ride: ride(i), paint: avatarPaint({ look: i.look || {} }) || "", look: i.look || {}, home: home(i), at: k }; return give ? give.scene(s, k) : s; }
  function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  var look = window.TPLookRound && TPLookRound({ view: $("hsView"), host: $("hsOver"), out: true, photo: function(){ var i = info() || {}; return { id: avatar(i), name: i.name, look: i.look || {}, me: false, badges: RRG.achievementsVisibleFor(i) ? Math.min(5, Object.keys(i.achievements || {}).length) : 0 }; }, h3: function(){ return $("hsView").classList.contains("is-3d") ? H3 : null; }, size: function(){ size(); } });
  if (window.TPWayOut) TPWayOut.button($("hsOver"));      // out of the door from a friend's garage too (way-out.js)
  function size(){ var v = $("hsView"), f = TPHouseFrame.set(); if (look){ look.paint(); if (look.on()) f = { l: 0, t: 0, r: 0, b: 0 }; } if (live()) f = undefined; if (H3) H3.size(v.clientWidth, v.clientHeight, f); }
  var laid = !!(window.TPGL && TPGL.flat && TPGL.flat()); document.addEventListener("tp-gfx", function(){ if (!window.TPGL || !TPGL.flat || TPGL.flat() === laid) return; laid = !laid; if (!room) return; room = ""; if (look && look.on()) look.stop(); $("hsView").classList.remove("no-3d"); open(); paint(); });      // Ultra low
  function live(){ return !!(window.TPVisitLive && TPVisitLive.on()); }      // together in it just now (visit-live.js): the room is theirs
  function show(){ if (!H3 || !info() || live()) return; var s = scene(), k = JSON.stringify(s); if (k === shown) return; shown = k; H3.show(s); }
  function open(){
    var i = info(), who = avatar(i), badge = RRG.achievementsVisibleFor(i);
    if (live() || room === who || (badge && !i.achievements && Date.now() - since < 1800)) return;      // their badges a moment later: they stand on the shelf
    room = who; if (H3){ H3.end(); H3 = null; var c = $("hsCanvas"), n = c.cloneNode(); c.replaceWith(n); $("hsView").classList.remove("is-3d"); }
    var lite = Math.min(window.innerWidth, window.innerHeight) < 700 && (navigator.hardwareConcurrency || 4) <= 4;
    TPGarage.solid(VER).then(function(m){ return m.open($("hsCanvas"), { id: who, calm: calm(), lite: lite, badges: badge ? Math.min(5, Object.keys(i.achievements || {}).length) : 0, touched: touched, looked: function(){ if (look) look.used(); } }); }).then(function(h){
      if (room !== who){ h.end(); return; } H3 = h; size(); shown = JSON.stringify(scene());
      return h.show(scene()).then(function(){ if (H3 !== h) return; size(); h.start(); h.react("hello"); requestAnimationFrame(function(){ requestAnimationFrame(function(){ $("hsView").classList.add("is-3d"); size(); }); }); });
    }).catch(function(e){ if (e) console.warn("visit", e); $("hsView").classList.add("no-3d"); paint(); });
  }
  // the tune of whoever lives here, as in your own (house.js)
  var heard = "";
  function music(){
    var on = !!info() && !!room; if (on && !heard && TPSfx.wake){ heard = room; TPSfx.wake(function(){ TPMusic.apply(); }); }
    TPMusic.now(on ? { of: "house", scene: "calm", map: room } : null); RRG.musicTop(on);
  }
  window.__rrgPanelMusicName = function(){ return "♪ " + (musicPrefEnabled() ? TPMusic.title(TPMusic.track("house")) : RRG.t("sd.offInSettings")); };
  window.__rrgPanelMusicHTML = function(){ return '<div class="pp-music-row"><span class="track-sub">' + esc(window.__rrgPanelMusicName()) + "</span></div>" + '<a class="pp-action" href="settings.html?music=house">' + RRG.ic("music") + esc(RRG.t("sd.chooseMusic")) + "</a>"; };
  window.__rrgPanelMusicApply = function(){ music(); };
  function touched(k){ if (give && give.on() && /^stuck:/.test(k)) return; if (window.TPSfx) TPSfx.play(N.sound(k)); if (/^stuck:/.test(k)) TPHouseFrame.fold(false); if (pick !== k){ pick = k; said = ""; paint(); } }
  function body(i, name){
    var have = home(i), L = have.map(function(e){ return e[0]; }), waved = RRG.wavedToday(uid), h = "", r = ride(i);
    if (give && give.on()) return give.body();
    var hung = give ? give.cards(pick) : [], sees = give && give.card(pick); if (pick && L.indexOf(pick) < 0 && !sees) pick = "";
    if (L.length || hung.length) h += '<div class="hs-roll"><div class="hs-shelf' + (L.length + hung.length < 4 ? " few" : "") + '" role="group" aria-label="' + esc(t("shelf")) + '">' + L.map(function(k){ return '<button type="button" class="hs-card' + (k === pick ? " on" : "") + '" aria-pressed="' + (k === pick) + '" data-vs-pick="' + k + '"><img src="assets/house/things/' + k + '.webp?v=4" alt="" width="130" height="95"><b>' + esc(l(N.thing[k])) + "</b></button>"; }).concat(hung).join("") + "</div></div>";
    h += '<div class="hs-info" aria-live="polite"><h2>' + esc(sees ? sees.h : pick ? l(N.thing[pick]) : i.name || name) + "</h2><p>" + esc(sees ? sees.p : pick ? N.thing[pick][ko() ? 3 : 2] : L.length || hung.length ? t("look") : t("bare", { name: name })) + "</p>" + (sees && sees.v || "") + "</div>";
    var door = window.TPVisitLive && !pick ? TPVisitLive.panel(uid, name) : null; if (door && (L.length || hung.length)) h = h.replace(/<div class="hs-info"[^]*$/, ""); if (door) h += door.h;
    var own = pick && !sees && TPShells.owned("h-" + pick);
    h += '<div class="hs-go vs-go">' + (door ? door.b : "") + (pick && !sees && !own ? '<button type="button" data-vs="get">' + TPShells.icon() + esc(t("get", { n: C.price("h-" + pick) })) + "</button>" : "") +
      (door && door.only ? "" : waved ? '<p class="hs-now">' + RRG.ic("check") + esc(t("waved")) + "</p>" : '<button type="button"' + (door && door.first ? "" : ' class="primary"') + ' data-vs="wave"' + (busy ? " disabled" : "") + ">" + esc(t("wave", { name: name })) + "</button>") + (give && !(door && door.only) ? give.button() : "") + "</div>";
    return h + '<p class="hs-said" role="status">' + esc(said) + '</p><div class="hs-note"><button type="button" class="ob-textbtn" data-vs="mine">' + esc(t("mine")) + "</button></div>";
  }
  function paint(){
    var ready = RRG.ready && RRG.user && RRG._friendsLoaded !== false, i = info(), late = Date.now() - since > 6000;
    if (!i || !i.name){
      if (!(RRG.ready && (!RRG.user || late))) return;
      $("houseLoading").classList.add("hidden"); $("houseWrap").classList.remove("hidden"); $("hsView").classList.add("hidden");
      var g = '<p class="hs-line">' + esc(t("only")) + '</p><div class="hs-go"><button type="button" class="primary" data-vs="friends">' + esc(t("friends")) + "</button></div>"; if (g !== html){ html = g; $("hsBody").innerHTML = g; } return;
    }
    $("hsView").classList.remove("hidden"); $("houseLoading").classList.add("hidden"); $("houseWrap").classList.remove("hidden");
    var name = i.name, who = avatar(i), title = t("of", { name: name }), h1 = document.querySelector(".house-page h1"); if (h1.textContent !== title) h1.textContent = title;
    document.title = title; $("hsName").textContent = title; $("hsView").setAttribute("role", "img"); $("hsView").setAttribute("aria-label", title);
    var src = "assets/house/" + who + (ride(i) !== "car" ? "-on-" + ride(i) : "") + ".webp"; TPHouseFrame.still(src); TPGarage.foot(who);
    RRG.friendMore(uid); var b = $("hsBody"), h = body(i, name), sh = b.querySelector(".hs-shelf"), at = sh ? sh.scrollLeft : 0, f = document.activeElement, keep = f && b.contains(f) ? f.getAttribute("data-vs-pick") || f.getAttribute("data-vs-give") || f.getAttribute("data-vs-who") || f.getAttribute("data-vs") : "";
    if (h !== html){ html = h; var kept = TPHouseFrame.lay(b, h); sh = b.querySelector(".hs-shelf"); if (sh){ if (window.TPRow) TPRow.mind(sh, { on: ".on", all: 84, min: 92 }); if (!kept) sh.scrollLeft = at; var on = sh.querySelector(".on"); if (!kept && on && b._on !== pick) sh.scrollTo({ left: on.offsetLeft - sh.clientWidth / 2 + on.offsetWidth / 2, behavior: calm() ? "auto" : "smooth" }); b._on = pick; }
      if (keep){ var to = b.querySelector('[data-vs-pick="' + keep + '"], [data-vs-give="' + keep + '"], [data-vs-who="' + keep + '"], [data-vs="' + keep + '"]'); if (to) to.focus({ preventScroll: true }); } }
    if (give) give.flat(pick); show(); open(); music(); if (room !== who) setTimeout(paint, 500);
  }
  document.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest("[data-vs-pick], [data-vs-give], [data-vs-who], [data-vs]"); if (!b || b.disabled) return; var k = b.getAttribute("data-vs-pick"), a = b.getAttribute("data-vs");
    if (k){ pick = pick === k ? "" : k; said = ""; paint(); return; }
    if (a === "knock"){ TPVisitLive.knock(uid); return; } if (a === "unknock"){ TPVisitLive.unknock(); return; }
    if (give && (/^give/.test(a || "") || b.hasAttribute("data-vs-give") || b.hasAttribute("data-vs-who"))){ said = ""; if (a === "give") pick = ""; give.act(b.hasAttribute("data-vs-give") ? "pick" : b.hasAttribute("data-vs-who") ? "who" : a, b.getAttribute("data-vs-give") || b.getAttribute("data-vs-who"), function(k, text){ pick = k; said = text; if (H3) H3.react("got"); paint(); }); return; }
    if (a === "friends") rrgGo("friends.html", true);
    if (a === "mine" || a === "get"){ location.hash = a === "get" ? "thing-" + pick : ""; location.reload(); }      // the same page, now as your own
    if (a === "wave"){ busy = true; paint(); RRG.wave(uid).then(function(ok){ busy = false; said = ok ? t("told", { name: (info() || {}).name || "" }) : t("fail"); if (ok && H3) H3.react("got"); if (ok && window.TPSfx) TPSfx.play("reveal"); paint(); }); }
  });
  document.documentElement.classList.add("is-visit"); $("hsTabs").remove(); $("hsHave").remove(); $("hsChange").remove(); $("hsPose").remove();
  if (window.ResizeObserver) new ResizeObserver(size).observe($("hsView")); TPHouseFrame.onChange(size);
  document.addEventListener("tp-lang-change", function(){ RRG.applyI18n(document); html = ""; paint(); });
  renderShell(); RRG.applyI18n(document); RRG.init(); RRG.onChange(function(){ renderShell(); paint(); }); setTimeout(paint, 6500); paint();
  if (window.TPVisitLive) (function(){ var on = false; function go(){ if (!on && RRG.ready && RRG.user && info() && info().name){ on = true; TPVisitLive.page({ own: false, owner: uid, h3: function(){ return $("hsView").classList.contains("is-3d") ? H3 : null; }, size: size, bare: function(){ pick = ""; return H3 && H3.show(scene()); }, info: info, paint: paint, flat: function(){ return !!(window.TPGL && TPGL.flat && TPGL.flat()) || $("hsView").classList.contains("no-3d"); }, picture: function(){ return "assets/house/empty/" + avatar(info()) + ".webp"; }, back: function(){ shown = ""; html = ""; paint(); } }); } } RRG.onChange(go); go(); })();
  window.TPVisiting = { state: function(){ return { uid: uid, three: !!H3, pick: pick, h3: H3 }; } };
})();
