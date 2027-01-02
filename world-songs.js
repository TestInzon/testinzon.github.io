/* world-songs.js · the songs of 13 Overworld: which place plays when, who has found which, and the Musical Conch they are kept in
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Biome theme songs. And when changing location biome, have an awesome popup showing where the user is now. Also a collection of the music in
   the bag or settings like an iPod they can change the music or back to default. They collect the music when they change biome".

   The tunes themselves, their names and files: SONGS in music.js (made by tools/overworld-songs.py). The popup: arrive.js.
     TPSongs.found()             the places whose song one has: ["village", "lake", …]. Village Square's is there from the start
     TPSongs.find(place)         one has come to a place: true when its song is new
     TPSongs.on(fn)              fn() after every change, here or on another device; answers with what ends it
     TPSongs.tally()             the same in one line, for Settings, Music, 13 Overworld
     TPSongs.page(o)             the Musical Conch's html, for the bag (world-screen.js draws it). o.name(place), o.here(): the place one is in
     TPSongs.press(target, o)    a press in it: true when it was one of its buttons
     TPSongs.LEAD                where a song that isn't found yet can be found
   PICKING. "Default: by place", each place its own: the pick of "world" in TPMusic is empty. One song picked plays in the whole world until one goes back. It is the
   same pick as in Settings, Music, 13 Overworld, kept like every other (prefs/musicFor).
   KEPT with the account as a list of places, "worldSongsMet" (a guest's on the device). Two devices add up: a song once found is never lost. The new start before Live
   takes it away like every other first time (names that end in "Met", app-common.js, fresh.js).
   A NEW PLACE needs one line in SONGS (music.js), one in LEAD here, its two files and its two pictures (arrive.js). */
(function(root){
"use strict";
var KEY = "worldSongsMet", FIRST = "village", F = new Set();
var W = { title: ["Musical Conch", "노래하는 소라"], own: ["Default: by place", "기본: 장소마다"], mine: ["My pick", "내가 고른 노래"], byPlace: ["By place", "장소마다"], picked: ["Your pick", "내가 고른 노래"], extra: ["Your pick from Settings", "설정에서 고른 노래예요"],
  off: ["Music is off", "음악이 꺼져 있어요"], on: ["Press play to turn it on", "재생을 누르면 켜져요"], prev: ["The song before", "이전 노래"], next: ["The next song", "다음 노래"], play: ["Play", "재생"], pause: ["Pause", "일시 정지"], count: ["{n} of {m} songs found", "노래 {m}곡 중 {n}곡을 찾았어요"], soon: ["Coming up…", "곧 나와요"], how: ["Reach a new place and its song is yours.", "새로운 곳에 가면 그곳의 노래를 얻어요."],
  more: ["{n} more songs come with the places still being built.", "아직 짓고 있는 곳이 열리면 {n}곡이 더 생겨요."], hidden: ["Not found yet", "아직 못 찾은 노래"], choose: ["Play “{song}” everywhere", "어디서나 “{song}” 듣기"], who: ["What plays", "무엇을 들을까요"] };
var LEAD = { village: ["In Village Square", "마을 광장"], harvest: ["South of Village Square, over the bridges", "마을 광장에서 남쪽으로 다리를 건너면"], circuit: ["East of Harvest Field, over the bridge", "추수 들판에서 동쪽으로 다리를 건너면"], beach: ["North of the race day circuit, over the bridge", "경주장에서 북쪽으로 다리를 건너면"], lake: ["Out of the west gate, down to the water", "서쪽 문으로 나가 물가까지"], mountain: ["Up the winding road from the lake", "호수에서 굽이진 길을 따라 위로"] };
var ALL = 15;      /* places on the road when it is finished */
function ko(){ return typeof document !== "undefined" && (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function t(k, m){ return W[k][ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(_, x){ return m[x]; }); }
function songs(){ return root.TPMusic ? TPMusic.SONGS : []; }
function open(){ return songs().map(function(s){ return s.song; }); }
/* a list from anywhere → only places there are, each once, in the road's order, Village Square always */
function clean(L, all){ L = Array.isArray(L) ? L : L && typeof L === "object" ? Object.keys(L).map(function(k){ return L[k]; }) : []; return all.filter(function(p){ return p === FIRST || L.indexOf(p) >= 0; }); }
function kept(){ return typeof rrgPrefGet === "function" ? rrgPrefGet(KEY, null) : null; }
function found(){ return clean(kept(), open()); }
function told(){ F.forEach(function(f){ try { f(); } catch(e){ console.warn("songs", e); } }); }
/* new also for Village Square, the very first time: its song was there, but nobody has been told */
function find(place){ if (open().indexOf(place) < 0) return false; var L = kept(); if (Array.isArray(L) && L.indexOf(place) >= 0) return false; L = Array.isArray(L) ? L.concat(place) : [place]; if (typeof rrgPrefSet === "function") rrgPrefSet(KEY, L); told(); return true; }
/* the account's word: what this device has found besides is added to it and sent back */
if (typeof rrgWatchPref === "function") rrgWatchPref(KEY, function(v){
  var mine = typeof TPSeat !== "undefined" && TPSeat.ofOther(KEY) ? null : kept(), more = Array.isArray(v) && Array.isArray(mine) ? mine.filter(function(p){ return v.indexOf(p) < 0; }) : [];
  if (more.length){ rrgPrefSet(KEY, v.concat(more)); return told(); } if (rrgPrefAdopt(KEY, v)) told();
});

/* ── the Musical Conch ── */
function esc(x){ return escapeHTML(String(x == null ? "" : x)); }
function ic(d, full){ return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="' + (full ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + d + "</svg>"; }
/* a conch from the side, its lip flared, and the same with a small note of its song beside it (32 x 24). No line in it may make a letter or a figure (the first one read as an acorn with a 7), and
   it must not look like the round shell one pays with */
var SHELL = "<path d='M7.300 2.300C8.700 2.900 9.700 3.900 10.200 5.200 11.900 5.700 13.100 6.800 13.600 8.300 17.300 7.700 21 9.300 21.300 11.900 21.500 15.700 16.500 19.300 11.300 21.800 10.900 19.800 9.500 18.300 7.300 17.200 4.300 15.700 3.400 13 4.400 10.600 4 9 4.500 7.300 5.900 6.200 5.700 4.700 6.200 3.300 7.300 2.300z'/><path d='M5.900 6.200C7.500 6.600 9 6.200 10.200 5.200M4.400 10.600C7.800 11.500 11.200 10.700 13.600 8.300' fill='none'/><path d='M18.300 11.500C14.600 11.800 11.800 14.300 11.300 18.300 14.900 16.700 17.700 14.300 18.300 11.500z' style='fill:currentColor'/>", SINGS = "<path d='M27.500 9V2.200c.5 1.900 3.200 2 3.200 4.700' fill='none'/><ellipse cx='25.800' cy='9.300' rx='1.900' ry='1.500' style='fill:currentColor;stroke-width:.8'/>";
function sings(){ return '<svg class="wso-sings" viewBox="0 0 32 24" aria-hidden="true">' + SHELL + SINGS + "</svg>"; }
var KEYS = { prev: "<path d='M17.500 6v12l-8.500-6zM6.500 6.500v11'/>", next: "<path d='M6.500 6v12l8.500-6zM17.500 6.500v11'/>", play: "<path d='M8 5.500v13l10.500-6.500z'/>", pause: "<path d='M8.500 6v12M15.500 6v12' stroke-width='3.600'/>" };
function pick(){ return root.TPMusic ? TPMusic.choice("world") : ""; }
/* in the bag's line: which of the two it is. A song's title was cut there on every phone ("Morning on t…") */
function side(){ return t(pick() ? "mine" : "byPlace", {}); }
function now(o){ var p = pick(), x = p ? TPMusic.byId(p) : TPMusic.song(o.here()) || songs()[0]; return x; }
function stamp(s, cls){ return '<span class="wso-stamp ' + (cls || "") + '" data-of="' + s.song + '">' + '<img alt="" src="' + esc(s.art) + '" width="150" height="100"></span>'; }
function rest_(L, list){ return [L.length < list.length ? t("how") : "", ALL > list.length ? t("more", { n: ALL - list.length }) : ""].filter(Boolean).join(" "); }
function tally(){ var L = found(), list = songs(); return t("count", { n: L.length, m: list.length }) + ". " + rest_(L, list); }      /* one line for Settings */
/* The page stands for as long as the collection and the language stay the same: whatever a press changes is told to what stands there (fill), nothing is built anew. So a button is still the same one when
   the finger comes up, whoever uses the keys keeps their place, and a slow device has next to nothing to do (the owner, 2 January 2027: "froze in my friend's device, when pressing a different song") */
var o_ = null; function page(o){
  var L = found(), list = songs(); o_ = o;
  return '<div class="wso"><div class="wso-body"><div class="wso-screen"><span class="wso-stamp big"><img alt="" width="150" height="100"></span>' +
    '<div class="wso-words" aria-live="polite"><b></b><span></span><i class="wso-line"><i></i></i></div></div>' +
    '<div class="wso-keys"><button type="button" data-so="prev" aria-label="' + esc(t("prev")) + '">' + ic(KEYS.prev, true) + '</button><button type="button" data-so="play" class="main"></button><button type="button" data-so="next" aria-label="' + esc(t("next")) + '">' + ic(KEYS.next, true) + "</button></div></div>" +
    '<div class="tp-seg wso-seg" role="group" aria-label="' + esc(t("who")) + '"><button type="button" data-so="own">' + esc(t("own")) + '</button><button type="button" data-so="mine">' + esc(t("mine")) + "</button></div>" +
    '<div class="wso-album">' + list.map(function(s){ if (L.indexOf(s.song) < 0) return '<div class="wso-none"><span class="wso-stamp empty">' + sings() + "</span><b>" + esc(o.name(s.song)) + "</b><small>" + esc(LEAD[s.song] ? LEAD[s.song][ko() ? 1 : 0] : t("hidden")) + "</small></div>";
      return '<button type="button" data-so="song" data-id="' + s.id + '" aria-label="' + esc(t("choose", { song: TPMusic.title(s) })) + '">' + stamp(s) + "<b>" + esc(TPMusic.title(s)) + "</b><small>" + esc(o.name(s.song)) + "</small></button>"; }).join("") + "</div>" +
    '<p class="wso-note"><b>' + esc(t("count", { n: L.length, m: list.length })) + "</b> <span>" + esc(rest_(L, list)) + "</span></p></div>";
}
function plays(){ var m = root.TPSound && TPSound.level ? TPSound.level().music : 1; return musicPrefEnabled() && m > 0; }
/* the chosen song isn't there yet: the one before it plays on until it is (sfx.js). Nothing is said before a third of a second, most come sooner */
var late_ = 0; function coming(x){ var S = root.TPSfx, w = TPMusic.state().want || {}; if (!x.song || !S || !S.bedName || w.of !== "world" || !plays() || S.bedName().replace(/-n$/, "") === x.id){ late_ = 0; return false; } late_ = late_ || Date.now(); return Date.now() - late_ > 330; }
function fill(card){
  var W_ = card.querySelector(".wso"), o = o_; if (!W_ || !o) return; var p = pick(), x = now(o), on = plays(), q = function(s){ return W_.querySelector(s); }, wait = coming(x), b = q('[data-so="play"]'), img = q(".big img");
  function say(e, w){ if (e.textContent !== w) e.textContent = w; } function is(e, k, v){ if (e.getAttribute(k) !== v) e.setAttribute(k, v); }
  is(W_, "data-of", x.song || ""); is(img, "src", x.art); say(q(".wso-words b"), TPMusic.title(x));
  say(q(".wso-words span"), !on ? t("off") : wait ? t("soon") : !p ? o.name(x.song) : x.song ? t("picked") : t("extra"));
  if (b._on !== on){ b._on = on; b.innerHTML = ic(KEYS[on ? "pause" : "play"], !on); is(b, "aria-label", t(on ? "pause" : "play")); }
  [["own", !p], ["mine", !!p]].forEach(function(k){ var e = q('[data-so="' + k[0] + '"]'); is(e, "aria-pressed", String(k[1])); e.classList.toggle("on", k[1]); });
  W_.querySelectorAll(".wso-album button").forEach(function(e){ var cur = e.getAttribute("data-id") === x.id; is(e, "aria-pressed", String(cur)); e.classList.toggle("on", cur); });
  /* how far the song is: its line runs by itself and is set right only when another song, or another moment of it, plays */
  var line = q(".wso-line"), at = root.TPSfx && TPSfx.bedAt && TPSfx.bedAt(), runs = on && !wait && !!at && !(TPMusic.state().want || {}).still, n = performance.now() / 1000; line.classList.toggle("waits", wait);
  line.classList.toggle("held", !on && !!line._at); if (on && line._rest) line._at = line._rest = null; if (!on) line._rest = true;
  if (runs){ var off = line._at ? Math.abs((n - line._at[1] + line._at[0] - at[0]) % at[1]) : 9; off = Math.min(off, at[1] - off); if (!line._at || off > .6){ line._at = [at[0], n]; line.style.setProperty("--sec", at[1].toFixed(2) + "s"); line.style.setProperty("--at", "-" + at[0].toFixed(2) + "s"); line.replaceChild(line.firstChild.cloneNode(), line.firstChild); } }
  line.classList.toggle("runs", runs || !on && !!line._at);      /* paused, it stays where the song stands */
}
/* the row of stamps after every drawing: it stays where it was; opened anew, or with another song on, the one that plays comes into the middle with a part of its neighbours, soft where the row goes on */
var row_ = { x: 0, id: "" }, tick_ = 0, card_ = null, for_ = ""; function whose(){ return found().join() + ko(); }
/* only what the press has changed, in the window that is open; false: something is there that wasn't (a song found), and the page has to be drawn */
function again(){ if (!card_ || !card_.isConnected || for_ !== whose()) return false; stands(card_); return true; }
function stands(card, anew){
  if (!card || !card.querySelector(".wso")) return; card_ = card; for_ = whose(); fill(card); clearInterval(tick_); tick_ = setInterval(function(){ if (!card.isConnected) return clearInterval(tick_); if (!document.hidden) fill(card); }, 250);
  var A = card.querySelector(".wso-album"), b = A && A.querySelector("button.on"), id = b ? b.getAttribute("data-id") : "", was = row_.id; if (!A) return;
  function edges(){ var x = row_.x = A.scrollLeft; A.classList.toggle("l", x > 3); A.classList.toggle("r", x < A.scrollWidth - A.clientWidth - 3); }
  var fresh = !A._on; if (fresh){ A._on = 1; A.scrollLeft = row_.x; A.addEventListener("scroll", edges, { passive: true });
  A.addEventListener("wheel", function(e){ var x = A.scrollLeft; if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; A.scrollLeft += e.deltaY; if (A.scrollLeft !== x) e.preventDefault(); }, { passive: false }); edges(); }      /* a mouse has only the one wheel */
  if (!b || !anew && !fresh && id === was) return; row_.id = id;
  /* the row is measured with the next picture, not inside the press: on a slow device that was nearly all a press cost */
  function to(smooth){ A.scrollTo({ left: b.offsetLeft - A.offsetLeft - (A.clientWidth - b.offsetWidth) / 2, behavior: smooth && !(root.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) ? "smooth" : "auto" }); }
  if (anew || fresh) to(anew === false && id !== was); else requestAnimationFrame(function(){ if (A.isConnected) to(true); });
}
/* The page answers at once, the sound follows. Whoever presses on and on hears the song they stop at: the ones in between are neither fetched nor opened (each is 25 MB in memory) */
var last_ = 0, later_ = 0; function choose(id){ TPMusic.choose("world", id); told(); clearTimeout(later_); var n = Date.now(), soon = n - last_ < 700; last_ = n; later_ = setTimeout(TPMusic.apply, soon ? 380 : 30); }
function press(target, o){
  var none = target && target.closest && target.closest(".wso-none"); if (none && none.animate){ none.animate([{ rotate: "0deg" }, { rotate: "-2.5deg" }, { rotate: "2deg" }, { rotate: "0deg" }], { duration: 260, easing: "ease-in-out" }); return false; }      /* not found yet: it says itself where its song waits */
  var b = target && target.closest && target.closest("[data-so]"); if (!b) return false; var a = b.getAttribute("data-so"), L, x = now(o), i;
  if (a === "play"){ if (plays()) TPSound.set({ music: false }); else on_(); told(); return true; }
  if (!plays()) on_();
  if (a === "own") choose(""); else if (a === "mine"){ if (!pick()) choose(x.id); } else if (a === "song") choose(b.getAttribute("data-id"));
  else { L = found(); i = L.indexOf(x.song); choose("ow-" + L[i < 0 ? 0 : (i + (a === "next" ? 1 : L.length - 1)) % L.length]); }
  return true;
}
function on_(){ TPSound.set({ music: true }); if (!plays()) TPSound.set({ musicVol: .5 }); }      /* on, with its slider at nought, is silent too */
var api = { W: W, LEAD: LEAD, ALL: ALL, KEY: KEY, SHELL: SHELL, sings: sings, clean: clean, found: found, tally: tally, find: find, now: now, side: side, page: page, stands: stands, again: again, press: press, on: function(f){ F.add(f); return function(){ F.delete(f); }; } };
if (typeof module !== "undefined" && module.exports) module.exports = api; root.TPSongs = api;
})(typeof window !== "undefined" ? window : globalThis);
