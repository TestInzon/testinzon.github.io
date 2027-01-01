/* universe.js · 13 Universe's own page (universe.html): everything there is out there, before one goes in
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "make a 13 Universe landing page with all things 13 Universe including the Garage. In the top left pill just name as “Universe”".

   What stands here, and where each part comes from. Nothing is counted or kept here, so nothing can differ from the world:
     the way in        to one's spot or to Village Square, in the same words as on Home (TPSpot, leave-seat.js)        friends out there   status.js, "world"
     today             the noticeboard's three jobs, which of them one has taken or done (jobs-core.js, TPShells.jobs)
     places            every open place with its postage stamp (TPSongs, TPMusic.SONGS) and what one has from there: song, page, keepsake, and whether shells wait there today
     my house          the same door as in the bell's list, with the picture My house took last (TPShells.door)         my book             the page out of the bag (TPMyBook)
   The picture behind is the one the world opens with (square.html, TP_STILL): whoever goes in sees no other one, and it changes with the world's day and night.
   A NEW PLACE comes by itself once it has its song (music.js) and its name (KEEPS in shells.js). A place with a quest of its own for every day: also into QUEST here, as in DAILY in square.js.
   Checked by tests/check-v2-universe.js and tests/universe.mjs. */
(function(root){
"use strict";
var QUEST = { harvest: 1, circuit: 1, beach: 1 }, $ = function(i){ return document.getElementById(i); }, esc = function(x){ return escapeHTML(String(x)); };
var W = {
  today: ["On the noticeboard today", "오늘 게시판에 걸린 일"], board: ["To the noticeboard", "게시판으로"], done: ["Done", "완료"], on: ["Under way", "하는 중"],
  places: ["Places", "장소"], found: ["{n} of {m} found", "{m}곳 중 {n}곳"], song: ["Song", "노래"], page: ["Page", "책 한 장"], keep: ["Keepsake", "기념품"], has: ["{x}: yours", "{x}: 받았어요"], not: ["{x}: not yet", "{x}: 아직 없어요"], waits: ["{n} shells wait here today", "오늘 여기서 조가비 {n}개를 받을 수 있어요"],
  more: ["More places are still being built.", "다른 곳도 아직 짓고 있어요."], book: ["My book", "나의 책"], photos: ["Photos", "사진"], garage: ["My garage", "내 차고"], alone: ["Create an account to meet the others there", "계정을 만들면 그곳에서 다른 사람들을 만날 수 있어요"]
};
function ko(){ return RRG.langPref() === "ko"; } function l(p){ return p[ko() ? 1 : 0]; } function t(k, m){ return l(W[k]).replace(/\{(\w)\}/g, function(_, x){ return m[x]; }); }
function name(p){ return l((TPShellsCore.KEEPS || {})[p] || [p, p]); }
var TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
function shell(n){ return '<span class="jb-p">' + TPShells.icon() + "<b>" + n + "</b></span>"; }
function head(id, words, side){ return '<div class="un-h"><h2 id="' + id + '">' + esc(words) + "</h2>" + (side ? "<span>" + esc(side) + "</span>" : "") + "</div>"; }
function link(href, icon, words){ return '<a class="pp-action un-row" href="' + href + '">' + RRG.ic(icon) + "<span>" + esc(words) + "</span>" + RRG.ic("right") + "</a>"; }
/* straight to Village Square, also for whoever stood somewhere else */
function town(){ var F = TPSpot.far(); return "square.html" + (F ? "?village=" + F.t.toString(36) : ""); }

/* ── the way in ── going in and out again is no detour: the world's own "Go home" and the menu lead out, so its name board gets no way back (data-no-back, way-back.js) */
function goHTML(){
  var far = TPSpot.far(), b = function(href, icon, key, main){ return '<a class="' + (main ? "primary" : "") + '" href="' + href + '" data-no-back="">' + RRG.ic(icon) + "<span>" + esc(RRG.t(key)) + "</span></a>"; };
  return (far ? b("square.html", "outside", "shell.spot", true) : "") + b(town(), far ? "village" : "signpost", "shell.toVillage", !far);
}
function whoHTML(){
  if (!RRG.user) return !RRG.ready && !guestComplete() /* a guest is known before the account is asked */ ? "" : '<a class="un-join" href="index.html">' + RRG.ic("userplus") + "<span>" + esc(t("alone")) + "</span></a>";
  var L = Object.keys(RRG.friends || {}).filter(function(u){ return !(RRG.blocked || {})[u] && RRG.doingOf(RRG.friendInfo[u]) === "world"; }).map(function(u){ var i = RRG.friendInfo[u] || {}; return { u: u, i: i, n: i.name || (RRG.friends[u] || {}).name || "" }; }).sort(function(a, b){ return a.n.localeCompare(b.n) || (a.u < b.u ? -1 : 1); });
  return !L.length ? "" : '<span class="wc-faces" aria-hidden="true">' + L.slice(0, 4).map(function(f){ return avatarHTML(f.i); }).join("") + "</span><span>" + esc(L.length === 1 && L[0].n ? RRG.t("home.worldOne", { name: L[0].n }) : RRG.t("home.worldMany", { n: L.length })) + "</span>";
}

/* ── today ── the three jobs, and one of yesterday's that is still under way, as on the board itself (jobs.js) */
var FACE = { guide: "assets/square/guide.webp", trader: "assets/merchants/village.webp", mountain: "assets/merchants/lake.webp" };
function taken(J){ var a = null; try { a = JSON.parse(localStorage.getItem("tp_jobs|" + (RRG.user ? RRG.user.uid : "guest")) || "null"); } catch(e){} var h = J.house; return TPJobsCore.fresh((a && (a.at || 0) >= (h.at || 0) ? a : h).on, J.day); }
function todayHTML(){
  var J = TPShells.jobs(), C = TPJobsCore, on = taken(J), ids = Object.keys(on).filter(function(k){ return C.of(k).day < J.day; }).concat(C.today(J.day).map(function(id){ return C.key(J.day, id); }));
  return head("unTodayT", t("today")) + '<div class="un-jobs">' + ids.map(function(k){
    var x = C.of(k), j = x.job, done = !!((J.house.p || {})[x.day] || {})[x.id], s = !done && on[k], step = s && C.step(x.id, s);
    return '<div class="jb-c ' + ({ errand: "b", fun: "g" }[j.kind] || "") + (done ? " done" : s ? " on" : "") + '"><img src="' + (FACE[j.by] || "assets/merchants/" + j.by + ".webp") + '?v=1" alt="" width="50" height="50" decoding="async"><p>' + esc(l(j.name)) + "<small>" + esc(l(step ? step.tell : j.what)) + "</small></p>" +
      (done ? '<i class="jb-stamp">' + TICK + "<b>" + esc(t("done")) + "</b></i>" : shell(J.pays.job)) + (s ? '<em class="jb-new">' + esc(t("on")) + "</em>" : "") + "</div>"; }).join("") + "</div>" + link(town(), "signpost", t("board")).replace("<a ", '<a data-no-back="" ');
}

/* ── places ── */
function placesHTML(){
  var L = TPMusic.SONGS, found = TPSongs.found(), d = TPShells.known() ? TPShells.world() : null, road = TPWorldCore.ROAD;
  function bit(k, yes){ return '<li class="' + (yes ? "got" : "") + '" aria-label="' + esc(t(yes ? "has" : "not", { x: t(k) })) + '">' + (yes ? TICK : "<i></i>") + "<span>" + esc(t(k)) + "</span></li>"; }
  return head("unPlacesT", t("places"), t("found", { n: found.length, m: L.length })) + '<ul class="un-stamps">' + L.map(function(s){
    var p = s.song, has = found.indexOf(p) >= 0, keep = TPShells.owned("h-keep" + p), lead = TPSongs.LEAD[p], waits = has && d && QUEST[p] && !d.quests[p];
    return '<li class="' + (has ? "has" : "") + '">' + (has ? '<span class="wso-stamp"><img alt="" src="' + esc(s.art) + '" width="150" height="100" decoding="async"></span>' : '<span class="wso-stamp empty">' + TPSongs.sings() + "</span>") + "<b>" + esc(name(p)) + "</b>" +
      (has ? '<ul class="un-has">' + bit("song", true) + (road.indexOf(p) >= 0 ? bit("page", TPWorld.pages().indexOf(p) >= 0) : "") + (keep || QUEST[p] ? bit("keep", keep) : "") + "</ul>" : "<small>" + esc(lead ? l(lead) : "") + "</small>") +
      (waits ? '<span class="un-waits" role="img" title="' + esc(t("waits", { n: d.quest })) + '" aria-label="' + esc(t("waits", { n: d.quest })) + '">' + shell(d.quest) + "</span>" : "") + "</li>"; }).join("") + "</ul>" + (TPSongs.ALL > L.length ? '<p class="un-small">' + esc(t("more")) + "</p>" : "");
}

/* ── my house, my book ── */
function houseHTML(){ return head("unHouseT", RRG.t("nav.house")) + TPShells.door(t("garage")) + link("photos.html", "picture", t("photos")); }
function bookHTML(){ return head("unBookT", t("book")) + TPMyBook.html(); }

/* ── drawn ── whatever comes from the account changes only what differs (RRG.draw): nothing blinks, and no card changes its place */
function put(id, html){ RRG.draw($(id), html); }
var routed = false;
function may(){      // somebody without a name goes to the first page, as from Home and My house
  if (!RRG.ready || routed) return !routed; if (RRG.user ? RRG.profileComplete() : guestComplete()) return true;
  routed = true; try { sessionStorage.setItem("rrgNoAutoHome", "1"); } catch(e){} rrgGo("index.html"); return false;
}
function paint(){
  put("unGo", goHTML()); put("unWho", whoHTML()); put("unToday", todayHTML()); put("unPlaces", placesHTML()); put("unHouse", houseHTML());
  /* the book answers to a finger (my-book.js) and keeps what was asked, so it is drawn anew only when something in it is new */
  var s = JSON.stringify(TPMyBook.state()) + ko(); if (paint.book !== s){ paint.book = s; $("unBook").innerHTML = bookHTML(); } seals();
}
function seals(){ if (root.TPCosy) [].forEach.call(document.querySelectorAll(".un-sign, .un-card"), function(e){ TPCosy.seal(e); }); }
/* the picture goes with the world's clock and with the window */
function still(n){ var s = "assets/square/open-" + (innerWidth / innerHeight < .6 ? "tall" : "wide") + "-" + ((n || TPDay.now()).dark ? "night" : "day") + ".webp?v=2", i = $("unStill"); if (i.getAttribute("src") === s) return; i.src = s; i.classList.toggle("dark", /night/.test(s)); }

if (!$("unMain")) return;
if (root.TP_SQUARE === false){ rrgGo("home.html"); return; }
TPMyBook.open = TPMusic.SONGS.map(function(s){ return s.song; }).filter(function(p){ return TPWorldCore.ROAD.indexOf(p) >= 0; }); TPMyBook.listen();
renderShell(); RRG.applyI18n(document); paint(); TPDay.on(still); addEventListener("resize", function(){ still(); });
TPSpot.on(paint); TPSongs.on(paint); TPShells.onChange(paint); document.addEventListener("tp-lang-change", function(){ RRG.applyI18n(document); renderShell(); paint(); });
RRG.init(); RRG.onChange(function(){ renderShell(); if (may()) paint(); });
})(window);
