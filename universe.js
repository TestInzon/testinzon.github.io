/* universe.js · 13 Universe's own page (universe.html): everything there is out there, before one goes in
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "make a 13 Universe landing page with all things 13 Universe including the Garage. In the top left pill just name as “Universe”".

   What stands here, and where each part comes from. Nothing is counted or kept here, so nothing can differ from the world:
     the way in        to one's spot or to Village Square, in the same words as on Home (TPSpot, leave-seat.js)        friends out there   status.js, "world"
     today             the noticeboard's three jobs, which of them one has taken or done (jobs-core.js, TPShells.jobs)
     places            every open place with its postage stamp (TPSongs, TPMusic.SONGS) and what one has from there: song, page, keepsake, and whether shells wait there today. Each leads there: at once to one
                       that is found, and on foot, with the way shown, to one that isn't yet (go-there.js)
     my house          the same door as in the bell's list, with the picture My house took last (TPShells.door)         my book             the page out of the bag (TPMyBook)
   The picture behind is Village Square as the world opens, by day and by night, with more paving below (tools/square-picture.mjs, ONLY=page). It is moved until everybody on it has a whole face (place).
   A NEW PLACE comes by itself once it has its song (music.js) and its name (KEEPS in shells.js). A place with a quest of its own for every day: also into QUEST here, as in DAILY in square.js.
   Checked by tests/check-v2-universe.js and tests/universe.mjs. */
(function(root){
"use strict";
var QUEST = { harvest: 1, circuit: 1, beach: 1 }, $ = function(i){ return document.getElementById(i); }, esc = function(x){ return escapeHTML(String(x)); };
var W = {
  today: ["On the noticeboard today", "오늘 게시판에 걸린 일"], board: ["To the noticeboard", "게시판으로"], done: ["Done", "완료"], on: ["Under way", "하는 중"],
  places: ["Places", "장소"], found: ["{n} of {m} found", "{m}곳 중 {n}곳"], song: ["Song", "노래"], page: ["Page", "책 한 장"], keep: ["Keepsake", "기념품"], has: ["{x}: yours", "{x}: 받았어요"], not: ["{x}: not yet", "{x}: 아직 없어요"], waits: ["{n} shells wait here today", "오늘 여기서 조가비 {n}개를 받을 수 있어요"],
  once: ["Walk to a place once, and from then on you can go straight there.", "한번 걸어서 간 곳은 다음부터 바로 갈 수 있어요."], more: ["More places are still being built.", "다른 곳도 아직 짓고 있어요."], book: ["My book", "나의 책"], photos: ["Photos", "사진"], garage: ["My garage", "내 차고"], alone: ["Create an account to meet the others there", "계정을 만들면 그곳에서 다른 사람들을 만날 수 있어요"]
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

/* ── places ── the address says when one asked for it: a spot kept later, here or on another device, goes before it (go-there.js). While the page stands the time is that of the last spot, so that nothing is drawn anew for it; a press puts in the time of the press */
function go(p){ var k = TPSpot.get(); return TPGo.link(p, k ? k.t : Date.now() - 864e5); }
["pointerdown", "click", "keydown"].forEach(function(e){ document.addEventListener(e, function(x){ var a = x.target.closest && x.target.closest("a[data-go]"); if (a) a.href = TPGo.link(a.getAttribute("data-go"), TPSpot.now()); }, true); });
function placesHTML(){
  var L = TPMusic.SONGS, found = TPSongs.found(), d = TPShells.known() ? TPShells.world() : null, road = TPWorldCore.ROAD;
  function bit(k, yes){ return '<li class="' + (yes ? "got" : "") + '" aria-label="' + esc(t(yes ? "has" : "not", { x: t(k) })) + '">' + (yes ? TICK : "<i></i>") + "<span>" + esc(t(k)) + "</span></li>"; }
  return head("unPlacesT", t("places"), t("found", { n: found.length, m: L.length })) + '<ul class="un-stamps">' + L.map(function(s){
    var p = s.song, has = found.indexOf(p) >= 0, keep = TPShells.owned("h-keep" + p), lead = TPSongs.LEAD[p], waits = has && d && QUEST[p] && !d.quests[p];
    return '<li class="' + (has ? "has" : "") + '">' + (has ? '<span class="wso-stamp"><img alt="" src="' + esc(s.art) + '" width="150" height="100" decoding="async"></span>' : '<span class="wso-stamp empty">' + TPSongs.sings() + "</span>") + "<b>" + esc(name(p)) + "</b>" +
      (has ? '<ul class="un-has">' + bit("song", true) + (road.indexOf(p) >= 0 ? bit("page", TPWorld.pages().indexOf(p) >= 0) : "") + (keep || QUEST[p] ? bit("keep", keep) : "") + "</ul>" : "<small>" + esc(lead ? l(lead) : "") + "</small>") +
      '<a class="un-there' + (has ? "" : " way") + '" data-go="' + p + '" data-no-back="" href="' + go(p) + '" aria-label="' + esc(name(p) + ": " + l(TPGo.W[has ? "go" : "way"])) + '">' + esc(l(TPGo.W[has ? "go" : "way"])) + "</a>" +
      (waits ? '<span class="un-waits" role="img" title="' + esc(t("waits", { n: d.quest })) + '" aria-label="' + esc(t("waits", { n: d.quest })) + '">' + shell(d.quest) + "</span>" : "") + "</li>"; }).join("") + "</ul>" + (found.length < L.length ? '<p class="un-small">' + esc(t("once")) + "</p>" : "") + (TPSongs.ALL > L.length ? '<p class="un-small">' + esc(t("more")) + "</p>" : "");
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
/*FACES*/var FACES = {"wide":[[185,391,234,439],[368,361,454,440],[482,343,512,393],[555,359,615,430],[620,287,666,343],[743,365,796,462],[770,291,796,324]],"tall":[[141,369,377,437],[451,355,534,397],[650,368,815,429],[833,307,961,354]]};/*END*/      // where each head is, ears and hat included, in thousandths of the picture: from left, from above, to right, to below
var SIZE = { wide: [1800, 1300], tall: [900, 2100] }, put_ = null;
/* A card that covers half a face, or an edge that cuts one (the owner, 26 Dec 2026, of Home: "I can't see all of wommys face"): the picture is moved, and if need be drawn a little larger, until whoever
   is to be seen has the whole face clear of the name board, the cards and the bar, as many of them as there is room for. Nobody at all is better than half of somebody. The name board counts as tall as it
   gets with friends and one's spot on it, so nothing moves when they come. Not done again when a phone's own bar comes and goes while one scrolls */
function place(){
  if (!$("unStill").parentNode || !$("unSign")) return;
  var i = $("unStill"), kind = /-tall-/.test(i.src) ? "tall" : "wide", W = innerWidth, H = innerHeight, full = i.parentNode.clientHeight; if (put_ && put_[0] === kind && put_[1] === W && Math.abs(put_[2] - H) < 140) return; put_ = [kind, W, H];
  var P = SIZE[kind], F = FACES[kind], off = function(e, more){ var r = e.getBoundingClientRect(), y = root.scrollY; return [r.left - 10, Math.min(r.top, more ? r.bottom - more : r.top) + y - 10, r.right + 10, r.bottom + y + 14]; };
  /* the bar at the top, wider than it is now: a name, a bell, friends may still come. The name board, as it is at its largest and, for whoever is quite hidden behind it, at its smallest */
  var sign = $("unSign"), board = off(sign, (W < 350 ? 336 : W < 640 ? 326 : 258) + ($("tpBack") ? 54 : 0)), least = [board[0], board[3] - 24 - 190, board[2], board[3]];
  var inWay = [board, [0, -99, 216, 66], [W - (W < 400 ? 150 : 236), -99, W, 66]].concat([].map.call(document.querySelectorAll(".un-card"), function(e){ return off(e); })).filter(function(r){ return r[1] < H; });
  var c = Math.max(W / P[0], full / P[1]), best = null;
  for (var k = 1; k < 1.62; k += .06){ var w = P[0] * c * k, h = P[1] * c * k; for (var a = 0; a <= 20; a++) for (var b = 0; b <= 40; b++){ var x = (w - W) * a / 20, y = (h - full) * b / 40, n = -Math.abs(a - 10) * .12 - b * .06 - (k - 1) * 9;
    for (var f = 0; f < F.length; f++){ var l = F[f][0] * w / 1000 - x, t = F[f][1] * h / 1000 - y, r = F[f][2] * w / 1000 - x, u = F[f][3] * h / 1000 - y, gone = r < 0 || l > W || u < 0 || t > H, hid = false, feet = u + (u - t) * 1.1, lone = u < 0 && feet > 0 && r > 0 && l < W, cut = l < 5 || t < 5 || r > W - 5 || u > H - 5;
      for (var q = 0; q < inWay.length; q++){ var o = inWay[q], m = q ? o : least; if (l > m[0] + 16 && r < m[2] - 16 && t > m[1] + 18 && u < m[3] - 24){ hid = true; lone = feet > o[3]; } else if (l < o[2] && r > o[0] && t < o[3] && u > o[1]) cut = true; }
      n += gone || hid ? (lone ? -14 : 0) /* a body without a head looks out */ : cut ? -60 : 10 * Math.min(1, (u - t) / 44); if (n < (best ? best[0] : -1e9) - 60) break; }
    if (!best || n > best[0]) best = [n, w, h, x, y]; if (h - full < 1) break; } }
  i.style.cssText = "width:" + best[1].toFixed(1) + "px;height:" + best[2].toFixed(1) + "px;left:" + (-best[3]).toFixed(1) + "px;top:" + (-best[4]).toFixed(1) + "px"; i.classList.add("placed");
}
function still(n){ var s = "assets/universe/page-" + (innerWidth / innerHeight < .6 ? "tall" : "wide") + "-" + ((n || TPDay.now()).dark ? "night" : "day") + ".webp?v=1", i = $("unStill"); if (i.getAttribute("src") !== s){ i.src = s; i.classList.toggle("dark", /night/.test(s)); } place(); }

if (!$("unMain")) return;
if (root.TP_SQUARE === false){ rrgGo("home.html"); return; }
TPMyBook.open = TPMusic.SONGS.map(function(s){ return s.song; }).filter(function(p){ return TPWorldCore.ROAD.indexOf(p) >= 0; }); TPMyBook.listen();
renderShell(); RRG.applyI18n(document); paint(); still(); TPDay.on(still); addEventListener("resize", function(){ still(); });
TPSpot.on(paint); TPSongs.on(paint); TPShells.onChange(paint); document.addEventListener("tp-lang-change", function(){ RRG.applyI18n(document); renderShell(); paint(); });
RRG.init(); RRG.onChange(function(){ renderShell(); if (may()) paint(); });
})(window);
