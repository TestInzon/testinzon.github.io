/* music.js · v2.238.0 · the music of every activity, in one place.
   The owner, 25 Dec 2026: Impostor's own music is liked, "can you make a custom
   one for Fast & Victorious and Stamp the Word?", and the older tracks are "just
   options users can select and for which Activity to override the default music".

   · Every game has its OWN music: loops, one for each part of the game, played
     without a gap by sfx.js. Origin has none. v2.247.0: Race Day and Stamp by Stamp
     are written anew, for recorded instruments (tools/race-day.py, stamp-by-stamp.py,
     played by band.py). Impostor's is drawn by code (tools/impostor-sounds.py,
     tools/impostor-lobby.py).
   · The six tracks by Kevin MacLeod are extras. In Settings a player picks one
     for an activity; it then plays all the way through there.
   · The pick is kept per activity: tp_acct_musicFor on the device, prefs/musicFor
     on the account. The one pick for everything from before (rrgMusicTrack,
     prefs/music.track) still counts where it used to play, Fast & Victorious and
     Stamp the Word, until that activity gets a pick here. An older page that saves
     the old shape writes prefs/music alone, so it can't wipe these.
   Needs nothing of app-common.js: Origin loads this file only when somebody
   picked music for reading.

     TPMusic.now({ of, scene, behind, soft, hit, map, night })   what should sound now, or null
        of      showdown, stamp, impostor, origin, where, house, world (13 Overworld; map: the place one is in)
        scene   calm (first page, lobby, results), play, last, vote
        behind  something else has the floor: 3, 2, 1, a voice, the podium
        soft    lower all through: under reading, in Origin
        hit     start on the beat of this very moment (GO!)
        map     the race map (RaceTrack.now().id): a tune with maps plays its version for it. In My house, whose home it is
        still    sent away for a moment, all of it: a show has music of its own (My house)
     TPMusic.sample(track)   a taste of it in Settings, or null
     TPMusic.arrive()    once per page: did they come by the press on Play?
     TPMusic.track(of), choice(of), choose(of, id)                             */
(function(){
  "use strict";
  var TRACKS = [
    { id: "own-race", of: "showdown", title: "Race Day", ko: "경주하는 날", mood: "Drums, guitars and brass, played differently on every track, faster on the last stretch", moodKo: "트랙마다 다르게 연주해요. 드럼과 기타, 금관악기, 막판엔 더 빨라져요", art: "music/art/own-race.png",
      bar: 1.6,   // the last stretch is faster, so it comes in on the race's next bar (seconds)
      loops: { calm: ["fv2-pit", 320 / 7, 1.2], play: ["fv2-race", 64, 0.95], last: ["fv2-last", 240 / 7, 1] },
      /* v2.368.0, the owner, 25 Dec 2026: "Yes each different race day". The same tune on every race map, by other
         players: fv2-race-<map>, fv2-last-<map> (tools/race-day-maps.py), as long and as loud. The circuit is its
         home and has the two above. */
      maps: ["mountain", "outback", "beach", "harvest", "city", "blossom"] },
    { id: "own-stamp", of: "stamp", title: "Stamp by Stamp", ko: "꾹꾹 도장", mood: "Trumpets, harp and bells over a clapping crowd", moodKo: "트럼펫과 하프, 종소리에 관중의 박수까지", art: "music/art/own-stamp.png",
      loops: { calm: ["st2-calm", 160 / 3, 1.3], play: ["st2-play", 2400 / 29, 1.05] } },
    { id: "own-hush", of: "impostor", title: "Who Is It?", ko: "누구일까?", mood: "Tiptoe bass on a night street", moodKo: "밤거리를 살금살금 걷는 베이스", art: "music/art/own-hush.png",
      loops: { calm: ["imp-bed-lobby", 64, 1.3], play: ["imp-bed", 20, 1.1], vote: ["imp-bed-vote", 12, 1.1] } },
    /* v2.416.0, the owner, 25 Dec 2026: "maybe the my house should have a background music?", "based on the avatar's
       theme". One tune, played by another band in each of the ten homes: hs-<avatar> (tools/house-tune.py), all of
       them as long and as fast, so when another character comes in its band goes on where the last one stopped. */
    { id: "own-house", of: "house", title: "Home Sweet Shell", ko: "조가비 우리 집", mood: "One tune, ten bands: every character's home plays it its own way", moodKo: "한 곡을 열 가지로, 캐릭터마다 자기 집답게 연주해요", art: "music/art/own-house.png",
      along: true, loops: { calm: ["hs", 720 / 13, 1.05], play: ["hs", 720 / 13, 1.05] },
      homes: ["koala", "kangaroo", "cockatoo", "kookaburra", "magpie", "platypus", "turtle", "dolphin", "wombat", "wallaby"] },
    /* 28 Dec 2026, the owner: "change the style of it so it looks as exciting as the other 4 activities". tools/library-tune.py */
    { id: "own-library", of: "where", title: "Top Shelf", ko: "책장 맨 위 칸", mood: "A light walk along the shelves, quieter while you look for a verse", moodKo: "책장 사이를 가볍게 걷다가, 구절을 찾는 동안에는 조용해져요", art: "music/art/own-library.png",
      loops: { calm: ["wh-calm", 720 / 13, 1.1], play: ["wh-play", 480 / 13, 1] } },
    /* 30 Dec 2026, the owner: "Biome theme songs". Every place of 13 Overworld plays its own song (SONGS below); this is all of them together. */
    { id: "own-world", of: "world", title: "Every place its own song", ko: "장소마다 다른 노래", mood: "The song changes as you travel, and grows quiet at night", moodKo: "걸어가는 곳마다 노래가 바뀌고, 밤에는 잔잔해져요", art: "assets/world/song-village.webp", loops: {}, lands: true },
    // Kevin MacLeod (incompetech), CC BY 4.0: credited at the foot of settings.html
    { id: "pixelland", title: "Pixelland", by: "Kevin MacLeod", mood: "Whimsical · retro-game chiptune", moodKo: "엉뚱하고 신나는 옛날 게임 음악", src: "music/pixelland.mp3", art: "music/art/pixelland.png" },
    { id: "bitquest", title: "Bit Quest", by: "Kevin MacLeod", mood: "Bouncy · 8-bit adventure", moodKo: "통통 튀는 8비트 모험", src: "music/bit-quest.mp3", art: "music/art/bit-quest.png" },
    { id: "fluffingduck", title: "Fluffing a Duck", by: "Kevin MacLeod", mood: "Silly · the famous duck strut", moodKo: "우스꽝스러운 오리 걸음", src: "music/fluffing-a-duck.mp3", art: "music/art/fluffing-a-duck.png" },
    { id: "bitshift", title: "Bit Shift", by: "Kevin MacLeod", mood: "Happy · swingin' 8-bit bleeps", moodKo: "흥겨운 8비트 스윙", src: "music/bit-shift.mp3", art: "music/art/bit-shift.png" },
    { id: "kawaikitsune", title: "Kawai Kitsune", by: "Kevin MacLeod", mood: "Cute · gentle bleeps and bloops", moodKo: "귀엽고 부드러운 소리", src: "music/kawai-kitsune.mp3", art: "music/art/kawai-kitsune.png" },
    { id: "blipstream", title: "Blip Stream", by: "Kevin MacLeod", mood: "Playful · a stream of 8-bit blips", moodKo: "장난스러운 8비트 물결", src: "music/blip-stream.mp3", art: "music/art/blip-stream.png" }
  ];
  /* The songs of 13 Overworld, one for each place that is open (tools/overworld-songs.py; world-songs.js has who found which). By day
     ow-<place>, by night ow-<place>-n: the same bars at the same speed, played by a few. One that was found can be picked for the whole
     world, or for any activity, like every other track. [place, English, Korean, seconds, how loud: all
     about -18.5 LUFS, as the games' own music while one plays, the nights 1.5 softer, what one hears, the same in Korean] */
  var SONGS = [
    ["village", "Morning on the Square", "광장의 아침", 1920 / 29, 1.18, "A clarinet out for a stroll, plucked strings and a squeezebox", "클라리넷이 산책하듯, 통통 튕기는 현과 손풍금"],
    ["harvest", "Golden Fields", "황금 들판", 1280 / 21, 1.13, "A fiddle, a banjo and boots on the woolshed floor", "바이올린과 밴조, 마룻바닥을 구르는 장화 소리"],
    ["circuit", "One More Lap", "한 바퀴 더", 384 / 7, 1.06, "Guitars, bright brass and a running bass", "기타와 금관악기, 달리는 베이스"],
    ["beach", "Salt and Sunshine", "바다와 햇살", 720 / 13, 1.12, "A steel pan, a marimba and hand drums by the sea", "바닷가에 울리는 스틸팬과 마림바, 손북 소리"],
    ["lake", "Beside Still Waters", "쉴 만한 물가", 72, 1.26, "A flute and a harp over quiet water", "잔잔한 물 위로 흐르는 플루트와 하프"],
    ["mountain", "Up to the Light", "빛을 향해 오르는 길", 1440 / 23, 1.13, "Horns, running strings and a choir in the clouds", "호른과 달리는 현악기, 구름 속의 합창"]
  ].map(function(x){ return { id: "ow-" + x[0], of: "world", song: x[0], title: x[1], ko: x[2], mood: x[5], moodKo: x[6], art: "assets/world/song-" + x[0] + ".webp", loops: { play: ["ow-" + x[0], x[3], x[4]] } }; });
  var PLACES = ["showdown", "stamp", "impostor", "origin", "where", "house", "world"], BEFORE = { showdown: 1, stamp: 1 };   // where the one pick from before played
  var BEHIND = 0.35, SOFT = 0.6, LOOP_FADE = 2.5, SWITCH_FADE = 1, FADE_IN = 2000;

  function get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function put(k, v){ try { localStorage.setItem(k, v); } catch(e){} }
  function song(place){ return SONGS.filter(function(t){ return t.song === place; })[0] || null; }
  function byId(id){ return TRACKS.concat(SONGS).filter(function(t){ return t.id === id; })[0] || null; }
  function own(of){ return TRACKS.filter(function(t){ return t.of === of; })[0] || null; }
  function enabled(){ return get("rrgMusicEnabled") !== "0"; }
  function volume(){ var v = parseFloat(get("rrgMusicVol")); return isNaN(v) ? 0.5 : Math.min(1, Math.max(0, v)); }

  // ── Who plays what ──
  function picks(){
    if (window.TPSeat && TPSeat.ofOther && TPSeat.ofOther("musicFor")) return {};
    try { var v = JSON.parse(get("tp_acct_musicFor") || "null"); return v && typeof v === "object" ? v : {}; } catch(e){ return {}; }
  }
  /* "" is the activity's own music (Origin: none). A track that is no longer there counts as that too. */
  function choice(of){
    var p = picks(), id = typeof p[of] === "string" ? p[of] : BEFORE[of] ? get("rrgMusicTrack") || "" : "", t = byId(id);
    return other(t, of) ? id : "";
  }
  /* a pick is another track than the activity's own; one song for the whole world is a pick too */
  function other(t, of){ return !!t && (t.of !== of || !!t.song); }
  function choose(of, id){
    if (PLACES.indexOf(of) < 0) return;
    var p = Object.assign({}, picks()), t = byId(id);
    p[of] = other(t, of) ? id : "";
    if (window.TPSeat && TPSeat.claim) TPSeat.claim("musicFor");
    put("tp_acct_musicFor", JSON.stringify(p));
    if (typeof rrgSavePref === "function") rrgSavePref("musicFor", p); else if (window.tpSavePref) window.tpSavePref("musicFor", p);
  }
  function track(of){ return byId(choice(of)) || own(of); }

  // ── The player ──
  // An extra: two audio elements that hand over to each other, so the end of a
  // track runs into its start. Volume is always level × share, so volume and
  // mute hold in the middle of a crossfade too.
  var E = { els: [null, null], shares: [1, 0], at: 0, cross: null, crossT: null, level: 0, levelT: null, id: "", ears: [] };
  var want = null, unlocked = false, heardAs = "";
  /* The site as one app (one-app.js): a track that plays is handed over to the next page and plays on there, or fades out if that page has no music */
  var stay = window.TPStay || null; if (stay && ((stay.ctx && stay.ctx.state === "running") || stay.extra)) unlocked = true;
  function take(){
    var x = stay && !document.prerendering && !E.id && stay.extra; if (!x) return; stay.extra = null;
    ["els", "shares", "at", "level", "goal", "id"].forEach(function(k){ E[k] = x[k]; }); E.got = E.had = Date.now(); unlocked = true; [0, 1].forEach(hear); mix();
  }
  if (stay) stay.hand(function(){
    if (!E.id || !E.els[E.at] || E.els[E.at].paused) return;
    [E.levelT, E.crossT, roomT].forEach(clearInterval); if (E.cross) halt(E.els[E.cross.from]); room = 1; E.shares = [0, 0]; E.shares[E.at] = 1; mix();
    E.els.forEach(function(el, i){ if (el) (E.ears[i] || []).forEach(function(f){ el.removeEventListener(f[0], f[1]); }); });
    stay.extra = { els: E.els, shares: E.shares, at: E.at, level: E.level, goal: E.goal, id: E.id };
    E.els = [null, null]; E.cross = E.crossT = E.levelT = null; E.level = 0; E.id = ""; want = null;
  });
  function mix(){
    for (var i = 0; i < 2; i++){ var el = E.els[i]; if (!el) continue;
      el.volume = Math.min(1, Math.max(0, E.level * E.shares[i] * room));
    }
  }
  /* v2.449.0: makes room for a moment, so that the bell's chord is heard alone (sfx.js calls it; a game's own loops step back there) */
  var room = 1, roomT = null;
  function stepBack(){
    if (!E.id) return; clearInterval(roomT); room = 0.04; mix(); var t0 = Date.now();
    roomT = setInterval(function(){ var k = (Date.now() - t0 - 420) / 360; if (k <= 0) return; room = Math.min(1, 0.04 + 0.96 * k); mix(); if (k >= 1){ clearInterval(roomT); roomT = null; } }, 30);
  }
  function levelTo(target, ms, done){
    if (E.levelT) clearInterval(E.levelT);
    var from = E.level, t0 = Date.now(), dur = Math.max(30, ms || 240);
    E.levelT = setInterval(function(){
      var k = Math.min(1, (Date.now() - t0) / dur); E.level = from + (target - from) * k; mix();
      if (k >= 1){ clearInterval(E.levelT); E.levelT = null; if (done) done(); }
    }, 30);
  }
  function start(el){ if (!unlocked || !el) return; var p = window.HTMLMediaElement ? HTMLMediaElement.prototype.play.call(el) : el.play();   // this page's own play: it knows to stop when the page is left (homescreen.js)
    if (p && p.catch) p.catch(function(){}); }
  function halt(el){ if (el) try { el.pause(); } catch(e){} }
  function ensure(){
    [0, 1].forEach(function(i){ if (E.els[i]) return; var el = E.els[i] = stay ? new stay.Audio() : new Audio(); el.preload = "auto"; hear(i); });
  }
  function hear(i){
    var el = E.els[i]; if (!el || !el.addEventListener) return;
    E.ears[i] = [["error", function(){ inOne(i); }], ["timeupdate", function(){ nearEnd(i); }], ["ended", function(){ if (E.cross || i !== E.at || !E.id) return; try { el.currentTime = 0; } catch(e){} start(el); }]];   // the second: a tab whose timers were held back
    E.ears[i].forEach(function(f){ el.addEventListener(f[0], f[1]); });
  }
  /* An iPhone asks for a song in pieces and refuses it when the whole file comes, as Cloudflare Pages sends it. sw.js cuts the
     pieces; where it isn't at work (the very first page, a private window) the song is fetched here in one and played from memory. */
  function inOne(i){
    var el = E.els[i], src = el && el.getAttribute("src"); if (!src || /^blob:/.test(src) || !window.fetch) return;
    (stay && stay.whole ? stay.whole(el.src) : fetch(el.src).then(function(r){ if (!r.ok) throw 0; return r.blob(); }).then(function(b){ return URL.createObjectURL(b); })).then(function(u){
      if (E.els[i] !== el || el.getAttribute("src") !== src){ URL.revokeObjectURL(u); return; }
      var done = function(){ if (el.getAttribute("src") === u) return; URL.revokeObjectURL(u); el.removeEventListener("loadstart", done); };
      el.src = u; el.addEventListener("loadstart", done); if (E.id && (i === E.at || E.cross)) start(el);
    }).catch(function(){});
  }
  function crossTo(src, sec){
    ensure(); var to = 1 - E.at, el = E.els[to]; halt(el); el.src = src; try { el.currentTime = 0; } catch(e){} start(el);
    E.cross = { from: E.at, to: to, t0: Date.now(), dur: Math.max(200, sec * 1000) }; E.at = to;
    if (E.crossT) clearInterval(E.crossT); E.crossT = setInterval(crossTick, 50); crossTick();
  }
  function crossTick(){
    var c = E.cross; if (!c){ clearInterval(E.crossT); E.crossT = null; return; }
    var k = Math.min(1, (Date.now() - c.t0) / c.dur); E.shares[c.from] = 1 - k; E.shares[c.to] = k; mix();
    if (k >= 1){ halt(E.els[c.from]); E.cross = null; clearInterval(E.crossT); E.crossT = null; }
  }
  function nearEnd(i){
    if (E.cross || i !== E.at) return; var el = E.els[i], d = el.duration, t = byId(E.id); if (!d || !isFinite(d) || !t) return;
    var left = d - el.currentTime, fade = Math.min(LOOP_FADE, d / 3); if (left <= fade && left > 0) crossTo(t.src, fade);
  }
  function extraStop(){
    if (!E.id && E.level === 0) return;
    if (E.got && !want && document.readyState !== "complete" && Date.now() - E.had < 8000) E.got = Date.now();      // still being read, on a slow phone
    if (E.got && !want && Date.now() - E.got < 1200){ setTimeout(apply, 1220 - (Date.now() - E.got)); return; }   // just handed over: this page may still say what it plays
    levelTo(0, 450, function(){ halt(E.els[0]); halt(E.els[1]); E.cross = null; if (E.crossT){ clearInterval(E.crossT); E.crossT = null; } E.shares = [1, 0]; E.at = 0; E.id = ""; });
  }
  function extra(t, vol){
    ensure(); var silent = !E.id && E.level === 0;
    if (E.id !== t.id){
      var el = E.els[E.at], on = !!E.id && !!el && !el.paused; E.id = t.id;
      if (on || (E.cross && unlocked)) crossTo(t.src, SWITCH_FADE);
      else { E.shares = [0, 0]; E.shares[E.at] = 1; el.src = t.src; try { el.currentTime = 0; } catch(e){} start(el); }
    } else if (!E.cross && E.els[E.at].paused) start(E.els[E.at]);
    if (E.levelT && E.goal === vol) return;
    if (E.goal !== vol || E.level !== vol || silent){ E.goal = vol; levelTo(vol, silent ? (want.sample ? 300 : FADE_IN) : 240); } else mix();
  }
  /* On an iPhone with its ring switch off, sounds drawn by a page are silent
     while a track isn't. Background music has always been a track here, so the
     page says it is playing one for as long as music sounds. */
  function session(on){ try { var s = (stay ? stay.navigator : navigator).audioSession; if (s && s.type !== (on ? "playback" : "auto")) s.type = on ? "playback" : "auto"; } catch(e){} }
  /* whose home: the one that is shown; anywhere else (Settings, a game that borrowed the tune) the player's own */
  function home(t, id){
    if (t.homes.indexOf(id) >= 0) return id;
    var me = null; try { me = typeof RRG !== "undefined" && RRG.identity && RRG.identity() || typeof rrgCachedIdentity === "function" && rrgCachedIdentity(); } catch(e){}
    return me && t.homes.indexOf(me.avatarId) >= 0 ? me.avatarId : t.homes[0];
  }
  /* one part of a game's own tune, in the map's version where there is one */
  function part(t, scene, map){
    /* 13 Overworld: the song of the place one is in, by night its quiet version. A place whose song isn't written yet plays Village Square's */
    if (t.lands) t = song(map) || SONGS[0];
    if (t.song){ var w = t.loops.play; return want && want.night ? [w[0] + "-n", w[1], 1.25] : w; }
    var l = t.loops[scene];
    if (l && t.homes) return [l[0] + "-" + home(t, map), l[1], l[2]];
    if (!l || !t.maps || scene === "calm" || t.maps.indexOf(map) < 0) return l;
    return [l[0] + "-" + map, l[1], l[2]];
  }
  /* A loop lies open in memory at about 25 MB: the maps that were raced before make room. */
  function tidy(t, map){
    if (t.song || t.lands){ var on = part(t, "play", map)[0], S = window.TPSfx; if (S && S.letGo) S.letGo(SONGS.reduce(function(l, x){ return l.concat(x.id, x.id + "-n"); }, []).filter(function(n){ return n !== on && n !== S.bedName(); })); return; }
    if (t.homes && window.TPSfx && TPSfx.letGo){ var h = home(t, map); TPSfx.letGo(t.homes.filter(function(m){ return m !== h; }).map(function(m){ return "hs-" + m; })); return; }
    if (!t.maps || !window.TPSfx || !TPSfx.letGo) return;
    TPSfx.letGo([""].concat(t.maps).filter(function(m){ return m !== (t.maps.indexOf(map) < 0 ? "" : map); }).reduce(function(l, m){ return l.concat(["play", "last"].map(function(s){ return part(t, s, m)[0]; })); }, []));
  }
  function apply(){
    if (stay) take(); if (E.id && want) E.got = 0;
    var S = window.TPSfx, t = want ? want.sample || (enabled() ? track(want.of) : null) : null, vol = volume() * (want && want.still ? 0 : want && want.behind ? BEHIND : want && want.soft ? SOFT : 1);
    session(!!t && vol > 0 && !document.hidden);
    if (t && t.loops && S && S.bed){
      extraStop();
      var l = part(t, want.scene, want.map) || (want.scene === "calm" ? null : part(t, "play", want.map));
      S.bed(l[0], vol * l[2], l[1], { hit: !!want.hit, bar: want.scene === "last" && t.bar || 0, along: !!t.along, blend: t.song || t.lands ? 3.2 : 0, tune: t.song || t.lands ? l[0].replace(/-n$/, "") : "" });
      if (l[0] !== heardAs && /^ow-/.test(l[0])) setTimeout(function(){ if (heardAs === l[0] && S.bedName() === l[0]) tidy(t, want && want.map); }, 9000);
      heardAs = l[0];
    } else {
      if (S && S.bed) S.bed("");
      if (t && t.src) extra(t, vol); else extraStop();
      heardAs = t && t.src ? t.id : "";
    }
  }
  function now(w){ want = w || null; apply(); }
  /* The next part's files, fetched early: GO! can't wait for a download. */
  function ready(of, scene, map){
    var t = enabled() && track(of), l = t && t.loops && part(t, scene, map);
    if (l && window.TPSfx && TPSfx.preloadClips){ if (map) tidy(t, map); TPSfx.preloadClips([l[0]]); if (TPSfx.open) TPSfx.open([l[0]]); }
  }
  /* again: a page made ready before the press on Play asks once more as it is shown */
  function arrive(again){
    var came = false;
    if (document.prerendering){ if (again) document.addEventListener("prerenderingchange", function(){ again(); }, { once: true }); return false; }
    try { if (window.sessionStorage.getItem("rrgMusicPlayNow") === "1"){ window.sessionStorage.removeItem("rrgMusicPlayNow"); came = true; } } catch(e){}
    if (came){ unlocked = true; if (window.TPSfx && TPSfx.wake) TPSfx.wake(apply); }
    return came;
  }
  /* A finger counts for the browser only once it lifts, and Safari doesn't take
     the press on Home as one for the next page. So any touch that finds a track
     due but standing still starts it, softly. */
  function touched(){
    var el = E.els[E.at], due = !unlocked || (!!E.id && !!el && el.paused && !E.cross);
    if (!due) return;
    var again = unlocked; unlocked = true;
    if (again && E.id){ E.level = 0; E.goal = -1; mix(); }
    apply();
  }
  ["pointerdown", "keydown", "pointerup", "touchend", "click"].forEach(function(ev){ document.addEventListener(ev, touched); });
  document.addEventListener("visibilitychange", function(){ if (want) apply(); });
  document.addEventListener("tp-sound-change", function(){ if (want) apply(); });

  function ko(){ return document.documentElement.getAttribute("lang") === "ko"; }
  window.TPMusic = { TRACKS: TRACKS, SONGS: SONGS, song: song, PLACES: PLACES, byId: byId, own: own, track: track, choice: choice, choose: choose, now: now, apply: apply, ready: ready, arrive: arrive, stepBack: stepBack,
    title: function(t){ return t ? (ko() && t.ko) || t.title : ""; }, mood: function(t){ return ((ko() && t.moodKo) || t.mood).replace(/-/g, "\u2060-\u2060"); /* "8-bit" stays on one line */ },
    sample: function(t){ now(t ? { sample: t, scene: "play" } : null); },   // Settings: the round's part of a game's own
    state: function(){ return { want: want, heard: heardAs, level: E.level }; } };
})();
