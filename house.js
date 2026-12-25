/* house.js — v2.279.0 · My house: what your character wears and rides, and what shells can get.
   The owner, 25 Dec 2026: "different versions of an avatar's special accessory", "different colours",
   "a preview like in their appropriately themed garage depending on the avatar chosen",
   "vehicle should be available to all avatars once purchased", "only through spending shells".
   Trying is free. Shells leave the purse only after a second press that names the price.
   What things cost and what is owned: shells.js. The drawing: house3d.js. */
(function(){
  "use strict";
  var W = {
    garage: ["Garage", "차고"], wardrobe: ["Wardrobe", "옷장"], badges: ["Badges", "배지"],
    car: ["Your own car", "내 자동차"], skateboard: ["Skateboard", "스케이트보드"], hoverboard: ["Hoverboard", "호버보드"], motorbike: ["Motorcycle", "오토바이"], glider: ["Hang glider", "행글라이더"],
    fun: ["Fun", "신나는"], wow: ["Wow", "놀라운"], epic: ["Epic", "굉장한"],
    yours: ["Yours", "내 것"], on: ["In use", "사용 중"], onWear: ["Wearing it", "쓰는 중"],
    carP: ["{who}'s very own. It never costs a thing.", "{who}만의 자동차예요. 언제나 무료예요."],
    // v2.296.0: each vehicle has a line of its own, like the car; who may ride it and how fast stands by the price
    skateboardP: ["Four little wheels, and no brakes to speak of. {who} has never been happier.", "작은 바퀴 네 개와 {who}. 그거면 충분해요."],
    hoverboardP: ["It never touches the ground. Puddles are somebody else's problem.", "바닥에 닿는 법이 없어요. 물웅덩이는 남의 일이지요."],
    motorbikeP: ["You hear it before you see it. The whole street knows {who} is home.", "모습보다 소리가 먼저 와요. {who}의 집은 조용할 날이 없어요."],
    gliderP: ["No engine and no wheels, only wind. The best view of the whole race.", "엔진도 바퀴도 없이 바람으로만 날아요. 경주에서 전망이 가장 좋아요."],
    allP: ["For all your characters. Every vehicle goes the same speed.", "내 캐릭터 모두가 탈 수 있어요. 속도는 모두 같아요."],
    wearP: ["Only for {who}, in your picture and games.", "{who}만 쓸 수 있어요. 사진과 게임에서 보여요."],
    ownP: ["The colour {who} always had.", "{who}의 원래 색이에요."],
    ride: ["Ride this", "이걸 타기"], wear: ["Wear this", "이걸로 하기"],
    get: ["Get it for {n}", "{n}개로 받기"], getFor: ["Get for {who}, {n}", "{n}개로 {who}에게 주기"],
    ask: ["Spend {n} shells?", "조가비 {n}개를 쓸까요?"], yes: ["Yes, spend {n}", "네, {n}개 쓰기"], no: ["Not yet", "아직이요"],
    left: ["You'll have {n} left.", "{n}개가 남아요."],
    need: ["You have {a} of {b} shells.", "조가비 {b}개 중 {a}개를 모았어요."],
    how: ["How to get shells", "조가비 모으는 방법"], howT: ["How shells work", "조가비 이야기"], ok: ["Got it", "알겠어요"],
    guest: ["Sign in to get it", "로그인하고 받기"], guestP: ["Your shells come along when you make an account on this device.", "이 기기에서 계정을 만들면 조가비도 함께 가져가요."],
    got: ["It's yours!", "이제 내 거예요!"], fail: ["That didn't go through. Your shells are safe, try again.", "처리하지 못했어요. 조가비는 그대로 있으니 다시 해 보세요."],
    try3: ["Turn it with a finger", "손가락으로 돌려 보세요"], change: ["Change character", "캐릭터 바꾸기"],
    guestB: ["Sign in to collect achievements.", "로그인하면 업적을 모을 수 있어요."],
    have: ["You have {n} shells", "조가비 {n}개가 있어요"], close: ["Close", "닫기"]
  };
  var HOME = { dolphin: ["Finn's boathouse", "핀의 보트 창고"], wombat: ["Wommy's burrow", "워미의 굴집"], turtle: ["Lumi's lagoon hut", "루미의 바닷가 오두막"], cockatoo: ["Sunny's lighthouse", "써니의 등대"], koala: ["Koda's tree house", "코다의 나무집"],
    platypus: ["Paddy's river shed", "패디의 강가 창고"], kookaburra: ["Kiki's little hangar", "키키의 작은 격납고"], kangaroo: ["Roo's outback garage", "루의 아웃백 차고"], wallaby: ["Wally's wattle greenhouse", "월리의 온실"], magpie: ["Maggie's art studio", "매기의 화실"] };
  var PIECE = { dolphin: ["Neckerchief", "스카프"], wombat: ["Leaf", "나뭇잎"], turtle: ["Hibiscus", "히비스커스 꽃"], cockatoo: ["Scarf", "스카프"], koala: ["Bucket hat", "벙거지 모자"], platypus: ["Goggles", "물안경"], kookaburra: ["Bow tie", "나비넥타이"], kangaroo: ["Headband", "머리띠"], wallaby: ["Wattle flower", "와틀 꽃"], magpie: ["Beret", "베레모"] };
  var COLOUR = { own: ["Its own colour", "원래 색"], sky: ["Sky blue", "하늘색"], mint: ["Mint", "민트색"], sun: ["Sunny yellow", "노란색"], coral: ["Coral", "산호색"], rose: ["Rose pink", "분홍색"], lav: ["Lavender", "연보라색"], navy: ["Navy", "남색"], cream: ["Cream", "크림색"] };
  var RIDES = ["car", "skateboard", "hoverboard", "motorbike", "glider"];
  var $ = function(id){ return document.getElementById(id); }, C = window.TPShellsCore, T = window.TPShells;
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  function ko(){ return RRG.langPref() === "ko"; }
  function l(p){ return p[ko() ? 1 : 0]; }
  function t(k, p){ var s = l(W[k]); return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
  var esc = escapeHTML;

  var tab = "garage", who = "", pick = { garage: "", wardrobe: "" }, asking = "", said = "", painted = "", routed = false, H3 = null, opening = "", shown = "";
  function me(){ return RRG.identity() || rrgCachedIdentity() || {}; }
  function avatar(){ var a = avatarById(me().avatarId); return a ? a.id : DEFAULT_AVATAR_ID; }
  function name(){ return RRG.t("avatar." + who); }
  function look(){ return T.look(who); }
  function wornRide(){ return (look().ride || "").slice(2) || "car"; }
  function wornCol(){ return (look().col || "").split("-")[2] || "own"; }
  function item(){ return tab === "wardrobe" ? (pick.wardrobe === "own" ? "" : "c-" + who + "-" + pick.wardrobe) : pick.garage === "car" ? "" : "v-" + pick.garage; }

  // ── What stands in the room now: what is being tried ──
  function scene(){
    var ride = pick.garage, col = pick.wardrobe;
    if (tab !== "garage") ride = wornRide();
    if (tab !== "wardrobe") col = wornCol();
    return { ride: ride, look: { col: col === "own" ? "" : "c-" + who + "-" + col, eye: (me().look || {}).eye || "" }, close: tab !== "garage" };
  }
  function show(){
    var s = scene(), key = who + JSON.stringify(s), st = $("hsStill"), src = "assets/house/" + who + (tab === "garage" && s.ride !== "car" ? "-on-" + s.ride : "") + ".webp";   // for a device without 3D
    if (st.getAttribute("src") !== src) st.setAttribute("src", src);
    if (!H3 || key === shown) return;
    shown = key; H3.show(s); snap();
  }
  // Home's door shows your own room: your character as dressed, with what it rides (kept on this device only)
  var snapT = 0;
  function snap(){
    clearTimeout(snapT);
    snapT = setTimeout(function(){
      if (!H3 || tab !== "garage" || pick.garage !== wornRide() || document.hidden) return;
      T.picture(H3.picture());
    }, 3600);
  }
  function lite(){ return Math.min(window.innerWidth, window.innerHeight) < 700 && (navigator.hardwareConcurrency || 4) <= 4; }
  function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function size(){ var v = $("hsView"); if (H3) H3.size(v.clientWidth, v.clientHeight); }
  function open(){
    if (opening === who) return;
    opening = who; shown = "";
    if (H3){ H3.end(); H3 = null; var c = $("hsCanvas"), n = c.cloneNode(); c.replaceWith(n); }
    $("hsView").classList.remove("is-3d");
    var mine = who;
    import("./house3d.js" + VER).then(function(m){ return m.open($("hsCanvas"), { id: mine, calm: calm(), lite: lite(), badges: Math.min(5, Object.keys(RRG.achievements || {}).length) }); }).then(function(h){
      if (who !== mine){ h.end(); return; }
      H3 = h; size(); shown = JSON.stringify(who + JSON.stringify(scene())); var s = scene(); shown = who + JSON.stringify(s);
      return h.show(s).then(function(){ if (H3 !== h) return; size(); h.start(); snap(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ $("hsView").classList.add("is-3d"); }); }); });
    }).catch(function(e){ console.warn("house", e); if (opening === mine) opening = mine; });   // no 3D here: the picture of the garage stays
  }
  if (window.ResizeObserver) new ResizeObserver(size).observe($("hsView"));

  // ── The page ──
  function cards(list, on, pic, label, sub){
    return '<div class="hs-shelf" role="listbox" aria-label="' + esc(t(tab)) + '">' + list.map(function(k){
      return '<button type="button" class="hs-card' + (k === on ? " on" : "") + '" role="option" aria-selected="' + (k === on) + '" data-hs-pick="' + k + '">' + pic(k) + "<b>" + esc(label(k)) + "</b><span>" + sub(k) + "</span></button>"; }).join("") + "</div>";
  }
  function costHTML(n){ return T.icon() + T.fmt(n); }
  function bodyHTML(){
    if (tab === "badges") return RRG.user ? '<div id="hsBadges"></div>' : '<p class="hs-line">' + esc(t("guestB")) + '</p><div class="hs-go"><button type="button" class="primary" data-hs="signin">' + RRG.label("panel.signin") + "</button></div>";
    var g = tab === "garage", on = pick[tab], it = item(), owned = !it || T.owned(it), worn = on === (g ? wornRide() : wornCol()), cost = C.price(it), have = T.have(), h;
    h = g ? cards(RIDES, on, function(k){ return '<img src="assets/house/' + who + "-" + k + '.webp" alt="" width="130" height="95">'; }, function(k){ return t(k); }, function(k){ return k === wornRide() ? esc(t("on")) : k === "car" || T.owned("v-" + k) ? esc(t("yours")) : costHTML(C.price("v-" + k)); })
          : cards(["own"].concat(C.COLS[who]), on, function(k){ return '<img class="round" src="' + avatarSrc({ avatarId: who, look: { col: k === "own" ? "" : "c-" + who + "-" + k, eye: (me().look || {}).eye || "" } }) + '" alt="" width="74" height="74">'; },
              function(k){ return l(COLOUR[k]); }, function(k){ return k === wornCol() ? esc(t("onWear")) : k === "own" || T.owned("c-" + who + "-" + k) ? esc(t("yours")) : costHTML(40); });
    var lv = g && C.RIDES[on] ? C.RIDES[on].level : "";
    h += '<div class="hs-info" aria-live="polite"><h2>' + esc(g ? t(on) : l(PIECE[who]) + ", " + l(COLOUR[on]).toLowerCase()) + (lv ? ' <span class="hs-tag ' + lv + '">' + esc(t(lv)) + "</span>" : "") + "</h2>";
    if (asking !== it || !it) h += "<p>" + esc(g ? t(on + "P", { who: name() }) : t(on === "own" ? "ownP" : "wearP", { who: name() })) + "</p>";
    var go = "";
    if (owned) go = worn ? '<p class="hs-now">' + RRG.ic("check") + esc(t(g ? "on" : "onWear")) + "</p>" : '<button type="button" class="primary" data-hs="use">' + esc(t(g ? "ride" : "wear")) + "</button>";
    else if (have < cost){
      h += '<div class="hs-bar"><i style="width:' + Math.round(1000 * have / cost) / 10 + '%"></i></div><p>' + esc(t("need", { a: T.fmt(have), b: T.fmt(cost) })) + "</p>";
      go = '<button type="button" class="primary" data-hs="how">' + esc(t("how")) + "</button>";
    }
    else if (T.guest()){ h += "<p>" + esc(t("guestP")) + "</p>"; go = '<button type="button" class="primary" data-hs="signin">' + esc(t("guest")) + "</button>"; }
    else if (asking === it){
      h += '<p class="hs-ask"><b>' + esc(t("ask", { n: T.fmt(cost) })) + "</b> " + esc(t("left", { n: T.fmt(have - cost) })) + "</p>";
      go = '<button type="button" data-hs="no">' + esc(t("no")) + '</button><button type="button" class="primary" data-hs="yes">' + T.icon() + esc(t("yes", { n: T.fmt(cost) })) + "</button>";
    }
    else go = '<button type="button" class="primary" data-hs="get">' + T.icon() + esc(t(g ? "get" : "getFor", { n: T.fmt(cost), who: name() })) + "</button>";
    return h + '</div><div class="hs-go">' + go + '</div><p class="hs-said" role="status">' + esc(said) + '</p>' + (g && it && !owned && !said ? '<p class="hs-note">' + esc(t("allP")) + "</p>" : "") + '<div class="hs-more"><button type="button" data-hs="how">' + esc(t("howT")) + '</button><a href="profile.html#edit">' + esc(t("change")) + "</a></div>";
  }
  function paint(){
    if (!RRG.identity() && !rrgCachedIdentity()) return;
    if (avatar() !== who){ who = avatar(); pick = { garage: "", wardrobe: "" }; asking = ""; }
    if (!pick.garage) pick.garage = wornRide();
    if (!pick.wardrobe) pick.wardrobe = wornCol();
    $("houseLoading").classList.add("hidden"); $("houseWrap").classList.remove("hidden");
    $("hsName").textContent = l(HOME[who]);
    $("hsView").setAttribute("role", "img"); $("hsView").setAttribute("aria-label", l(HOME[who]) + ". " + t("try3"));
    var n = T.icon() + "<b>" + T.fmt(T.have()) + "</b>", hv = $("hsHave");
    if (hv._h !== n){ hv._h = n; hv.innerHTML = n; hv.setAttribute("aria-label", t("have", { n: T.fmt(T.have()) })); }
    var tabs = ["garage", "wardrobe", "badges"].map(function(k){ return '<button type="button" role="tab" aria-selected="' + (k === tab) + '" class="' + (k === tab ? "active" : "") + '" data-hs-tab="' + k + '">' + esc(t(k)) + "</button>"; }).join("");
    if ($("hsTabs")._h !== tabs){ $("hsTabs")._h = tabs; $("hsTabs").innerHTML = tabs; }
    var html = bodyHTML(), b = $("hsBody"), f = document.activeElement, keep = f && b.contains(f) ? f.getAttribute("data-hs-pick") || f.getAttribute("data-hs") : "";
    if (painted !== html){
      var sh = b.querySelector(".hs-shelf"), at = sh && sh._tab === tab ? sh.scrollLeft : null;
      painted = html; b.innerHTML = html; sh = b.querySelector(".hs-shelf");
      if (sh){ sh._tab = tab; var c = sh.querySelector(".on"); var mid = c ? c.offsetLeft - sh.clientWidth / 2 + c.offsetWidth / 2 : 0;
        sh.scrollLeft = at != null ? at : mid; if (at != null) sh.scrollTo({ left: mid, behavior: calm() ? "auto" : "smooth" }); }
      if (keep){ var n2 = b.querySelector('[data-hs-pick="' + keep + '"]') || b.querySelector('[data-hs="' + keep + '"]') || b.querySelector(".hs-go button:not(:disabled)"); if (n2) n2.focus({ preventScroll: true }); }
    }
    if (tab === "badges" && $("hsBadges")){ var a = RRG.achievementsHTML(RRG.achievements); if ($("hsBadges")._h !== a){ $("hsBadges")._h = a; $("hsBadges").innerHTML = a; if (RRG.enhanceAchievements) RRG.enhanceAchievements($("hsBadges")); } }
    show(); open();
  }

  function use(h){   // what has been picked goes on
    if (tab === "garage"){ if (pick.garage === "car") delete h.ride; else h.ride = pick.garage; }
    else { h.worn = h.worn || {}; if (pick.wardrobe === "own") delete h.worn[who]; else h.worn[who] = { col: pick.wardrobe }; }
  }
  function done(got){
    asking = ""; said = got ? t("got") : ""; if (window.TPSfx) TPSfx.play(got ? "reveal" : "toggleOn");
    if (H3 && got) H3.react("got");
    if (window.TPLook) TPLook.sync();
    paint(); snap(); if (got){ $("hsView").classList.remove("hs-hooray"); void $("hsView").offsetWidth; $("hsView").classList.add("hs-hooray"); }
  }
  function howPop(){
    var el = document.createElement("div"), back = document.activeElement; el.className = "tc-backdrop sh-pop sh-howpop";
    el.innerHTML = '<div class="tc-card" role="dialog" aria-modal="true" aria-labelledby="hsHowT"><div class="tc-body">' + T.icon("sh-mid") + '<h2 class="tc-title" id="hsHowT">' + esc(t("howT")) + "</h2>" + T.howHTML() + '<div class="sh-btns"><button type="button" class="tc-play">' + esc(t("ok")) + "</button></div></div></div>";
    var end = function(){ document.removeEventListener("keydown", key); el.classList.remove("show"); document.documentElement.classList.remove("tc-open"); document.body.classList.remove("tc-open"); setTimeout(function(){ el.remove(); if (back && document.contains(back)) back.focus({ preventScroll: true }); }, 200); };
    var key = function(e){ if (e.key === "Escape") end(); else if (e.key === "Tab"){ e.preventDefault(); el.querySelector("button").focus(); } };
    el.addEventListener("click", function(e){ if (e.target === el || e.target.closest("button")) end(); }); document.addEventListener("keydown", key);
    document.body.appendChild(el); document.documentElement.classList.add("tc-open"); document.body.classList.add("tc-open"); void el.offsetWidth; el.classList.add("show"); el.querySelector("button").focus({ preventScroll: true });
  }
  document.addEventListener("click", function(ev){
    var q = function(s){ return ev.target.closest && ev.target.closest(s); }, b;
    if ((b = q("[data-hs-tab]"))){ tab = b.getAttribute("data-hs-tab"); asking = said = ""; pick = { garage: wornRide(), wardrobe: wornCol() }; paint(); return; }
    if ((b = q("[data-hs-pick]"))){
      var k = b.getAttribute("data-hs-pick"), other = pick[tab] !== k;
      pick[tab] = k; asking = said = ""; paint();
      if (tab === "garage" && other && window.TPSfx) TPSfx.play("ride" + k.charAt(0).toUpperCase() + k.slice(1));   // heard as well as seen, before anything is spent
      return;
    }
    if (!(b = q("[data-hs]")) || b.disabled) return;
    var a = b.getAttribute("data-hs"), it = item();
    if (a === "how") howPop();
    else if (a === "signin") RRG.goSignIn();
    else if (a === "get"){ asking = it; said = ""; paint(); }
    else if (a === "no"){ asking = ""; paint(); }
    else if (a === "use") T.wear(use).then(function(r){ if (r) done(false); else { said = t("fail"); paint(); } });
    else if (a === "yes"){
      if (asking !== it) return; b.disabled = true;
      T.buy(it, use).then(function(r){ if (r) done(true); else { asking = ""; said = t("fail"); paint(); } });
    }
  });

  function guard(){
    if (!RRG.ready || routed) return !routed;
    if (RRG.user ? RRG.profileComplete() : guestComplete()){ try { sessionStorage.removeItem("rrgNoAutoHome"); } catch(e){} return true; }
    routed = true; try { sessionStorage.setItem("rrgNoAutoHome", "1"); } catch(e){} rrgGo("index.html"); return false;
  }
  function all(){ renderShell(); if (guard()) paint(); }
  T.onChange(function(){ if (who) paint(); });
  document.addEventListener("tp-lang-change", function(){ RRG.applyI18n(document); painted = ""; paint(); });
  renderShell(); RRG.applyI18n(document);
  if (rrgCachedIdentity() || guestComplete()) paint();
  RRG.init(); RRG.onChange(all);
  window.TPHouse = { state: function(){ return { tab: tab, who: who, pick: pick, three: !!H3 }; } };
})();
