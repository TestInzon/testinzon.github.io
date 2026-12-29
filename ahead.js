/* ahead.js: what comes next is fetched while the page is quiet, so that little or
   nothing is left to download once a round is on. The owner, 26 Dec 2026: "from the homescreen should the
   site start pre-loading some of the game so less downloading and lagging mid round", "or even from sign up".
   ────────────────────────────────────────────────────────────────────────────
     sign-in page   Home's own files and covers, once the page works
     Home           what all three games share, then the game played last
     a game's card  that game, from the moment its card opens (TPAhead.game)
     set-up, lobby  what the round, the results and the podium need (at the foot of this file)
   How it behaves
   · It only puts files into the browser's own store. The pages ask for them as they always did, under the
     same address, so a file is used and not fetched twice. Where the worker is in (sw.js, device.js) the
     file stays on the device until a release changes it; elsewhere the browser keeps it for ten minutes and
     then asks whether it is still the same one.
   · One queue, in order: small files up to four at a time, big ones one by one. It waits while somebody
     taps, types or scrolls, while the page is still loading or hidden, and through every count and round.
   · Nothing at all with the browser's data saver on, or on a 2G line. On mobile data or a slow line, Home
     fetches only what every game needs.
   · It opens no line to Firebase, runs nothing it fetches, and asks the same for everybody: nothing here
     knows or may ask who the impostor is.
   Which files: a page's scripts and styles are read from the page itself, and a script's own imports from
   the script, so a new file there needs nothing here. Sounds, pictures and scripts that are only asked for
   later stand in GAMES below. tests/ahead.mjs plays each game and fails when a count or a round downloads
   something that wasn't there; tests/check-v23160.js reads the lists.                                    */
(function(){
  "use strict";
  if (typeof document === "undefined" || !window.fetch || !window.Promise) return;
  var VER = (function(){ var s = document.currentScript, m = s && /\?v=[\d.]+/.exec(s.src || ""); return m ? m[0] : ""; })();
  function lang(){ return /^ko/.test(document.documentElement.lang || "") ? "ko" : "en"; }
  function ls(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function heads(){ return typeof AVATARS === "undefined" ? [] : AVATARS.map(function(a){ return a.src; }); }   // the ten a player can pick (app-common.js)
  function soft(of){ try { return (JSON.parse(ls("tp_acct_backdrop") || "null") || {})[of] === "soft"; } catch(e){ return false; } }   // backdrop.js

  /* What every game draws with: three.js, the characters' own code, the podium. Their imports come along. */
  var ENGINE = ["characters3d.js", "podium3d-scene.js"];
  function engine(){ return ENGINE.reduce(function(p, u){ return p.then(function(){ return imports(u + VER, {}); }); }, bring("vendor/three-0.160.0.RoundedBoxGeometry.js")).then(function(){ return []; }); }
  /* mods: scripts a page only asks for later (their imports come along). back: the name of its background.
     music: its own music on the first page. says: words written large as a round goes on (their letters, in Korean). */
  var GAMES = {
    showdown: { page: "fast-victorious.html", back: "fv", music: "fv2-pit", mods: [], says: /^rd\.go/ },
    stamp:    { page: "stamp.html", back: "stamp", music: "st2-calm", mods: ["stamp-cine3d.js"], says: /^st\.(sealed|allSealed|time)$|^rd\.go/ },
    origin:   { page: "origin.html" },
    where:    { page: "where.html", music: "wh-calm", pics: ["assets/backdrops/bg-where.webp"] },
    impostor: { page: "impostor.html", back: "impostor", music: "imp-bed-lobby", mods: ["impostor-3d/film.js", "impostor-3d/kit.js"], says: /^imp\.(cine|ready|night|bot|clue|vote)/, pics: ["assets/cards/impostor-front-accessories.webp", "assets/cards/impostor-back-wolf-smirk.webp"] }
  };
  /* Somebody who has music off, or picked another track, never hears a game's own. */
  function hears(of){
    if (ls("rrgMusicEnabled") === "0") return false;
    try { var p = JSON.parse(ls("tp_acct_musicFor") || "null") || {}; if (typeof p[of] === "string") return !p[of]; } catch(e){}
    return of === "impostor" || !ls("rrgMusicTrack");
  }
  function backdrop(of){ return "assets/backdrops/bg-" + GAMES[of].back + (soft(of) ? "-soft-" : "-inked-") + lang() + ".webp"; }

  /* ---------- may we, and is it quiet? ---------- */
  function line(){ return navigator.connection || {}; }
  function allowed(){ var c = line(); return !c.saveData && !/2g/.test(c.effectiveType || ""); }
  var slow = false;   // found out along the way: under about 1.5 Mbit/s
  function thrifty(){ var c = line(); return slow || c.type === "cellular" || c.effectiveType === "3g"; }
  var touched = 0;
  ["pointerdown", "keydown", "input", "scroll", "touchmove"].forEach(function(n){ window.addEventListener(n, function(e){ var t = Date.now() + (/key|input/.test(e.type) ? 2500 : 900); if (t > touched) touched = t; }, { capture: true, passive: true }); });
  /* a count or a round is on: the line and the device belong to it */
  function playing(){
    try {
      if (typeof impState !== "undefined") return !!(impState.room && impState.room.status === "playing");
      if (typeof mpState !== "undefined" && mpState.active && mpState.room && /starting|playing/.test(mpState.room.status)) return true;
    } catch(e){}
    var s = document.getElementById("stageRoot"); return !!s && /countdown|round/.test(s.dataset.stage || "");
  }
  /* a page that is still bringing its own place says so (window.TPComing, square.js): what may come next waits, or five covers and a song share the line with the village (v2.771.0) */
  function coming(){ try { return !!(window.TPComing && window.TPComing()); } catch(e){ return false; } }
  function quiet(now){ return document.readyState === "complete" && !coming() && !document.hidden && !document.prerendering && !playing() && (now || Date.now() > touched); }

  /* ---------- the queue ---------- */
  var KEEP_MS = 8 * 60000, jobs = [], going = false, got = {}, log = [];
  try { got = JSON.parse(sessionStorage.getItem("tpAhead") || "{}") || {}; } catch(e){}
  function full(u){ return new URL(u, document.baseURI).href; }
  function fresh(u){ return got[u] && Date.now() - got[u] < KEEP_MS; }
  function wait(now){ return new Promise(function(go){ (function look(){ if (quiet(now)) go(); else setTimeout(look, 300); })(); }); }
  /* one file into the browser's store. It is read to its end, or the browser wouldn't keep it. */
  function bring(u, text){
    u = full(u);
    if (!text && fresh(u)) return Promise.resolve("");
    var t = Date.now();
    return fetch(u, { priority: "low" }).then(function(r){ if (!r.ok) throw 0; return text ? r.text() : r.arrayBuffer(); }).then(function(b){
      var n = b.length || b.byteLength || 0, ms = Date.now() - t; got[u] = Date.now();
      if (!text && n > 60000 && ms > 30) slow = n * 8 / ms < 1500;
      log.push(u); try { sessionStorage.setItem("tpAhead", JSON.stringify(got)); } catch(e){}
      return text ? b : "";
    }).catch(function(){ return ""; });
  }
  var BIG = /\.(html|mp3|png|webp|gz)(\?|$)|three-0|app-common/;
  function several(list, now){
    var small = list.filter(function(u){ return !BIG.test(u); }), big = list.filter(function(u){ return BIG.test(u); });
    function lane(l){ return l.length ? wait(now).then(function(){ var u = l.shift(); return u && bring(u); }).then(function(){ return lane(l); }) : null; }
    return Promise.all([1, 2, 3, 4].map(function(){ return lane(small); })).then(function(){ return lane(big); });
  }
  function next(){
    if (going || !jobs.length) return;
    going = true; var j = jobs.shift();
    Promise.resolve(wait(j.now)).then(function(){ return j.what(); }).then(function(l){ return l && several(l.filter(Boolean).filter(function(u, i, a){ return a.indexOf(u) === i && !fresh(full(u)); }), j.now); })
      .catch(function(){}).then(function(){ going = false; next(); });
  }
  /* what: a list of files, or a function that gives one (or a promise of one), or does something itself */
  function add(what, how){
    if (!allowed()) return;
    var j = { what: typeof what === "function" ? what : function(){ return what; }, now: !!(how && how.now) };
    if (how && how.first) jobs.unshift(j); else jobs.push(j);
    next();
  }

  /* ---------- reading a page and its scripts ---------- */
  var read = {};
  function imports(u, map){   // a script and everything it imports from the start
    u = full(u); if (read[u]) return Promise.resolve([]); read[u] = 1;
    return bring(u, true).then(function(src){
      var l = [], m, re = /(?:^|[;\n])\s*(?:import|export)\s[^;'"]*?from\s*['"]([^'"]+)['"]/g;
      while ((m = re.exec(src))) if (/^\.{0,2}\//.test(m[1])){ var x = new URL(m[1], u).href; l.push(map[x] || x); }
      return l.reduce(function(p, x){ return p.then(function(){ return imports(x, map); }); }, Promise.resolve());
    });
  }
  /* a page of ours, its styles and scripts, and those it asks for later */
  function page(name, mods, now){
    return bring(name, true).then(function(html){
      var l = [], late = [], map = {}, m, re = /<(script|link)\b[^>]*>/g, im = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html);
      if (im) try { var q = JSON.parse(im[1]).imports; Object.keys(q).forEach(function(k){ map[full(k)] = full(q[k]); }); } catch(e){}
      while ((m = re.exec(html))){
        var a = /\s(?:src|href)="([^"]+)"/.exec(m[0]); if (!a || /^(https?:)?\/\//.test(a[1])) continue;
        if (m[1] === "link" ? /rel="stylesheet"/.test(m[0]) : true) (/type="module"/.test(m[0]) ? late : l).push(a[1]);
      }
      return several(l.filter(function(u){ return !fresh(full(u)); }), now).then(function(){
        return late.concat(mods || []).reduce(function(p, u){ return p.then(function(){ return wait(now); }).then(function(){ return imports(map[full(u)] || u, map); }); }, Promise.resolve());
      });
    }).then(function(){ return []; });
  }

  /* ---------- what is fetched where ---------- */
  function here(){ var m = /([a-z-]+)\.html$/.exec(location.pathname); return m ? m[1] : "index"; }
  function last(){ var g = ls("tp_last_game"); return GAMES[g] ? g : ""; }
  var asked = {};
  /* the whole of one game: its card is open, so Play is a tap away */
  function game(of, now){
    var g = GAMES[of]; if (!g || asked[of] === 2 || (asked[of] && !now)) return; asked[of] = now ? 2 : 1;
    var how = { now: now, first: now };
    var parts = [function(){ return page(g.page, g.mods, now); }, function(){ return g.back ? [backdrop(of)].concat(g.pics || [], heads()) : g.pics || []; }, function(){ return g.music && hears(of) ? ["assets/sfx/" + g.music + ".mp3?v=" + (window.TPSfx && TPSfx.CLIP_V || "2.194.0")] : []; }];
    if (now) parts.reverse(); else parts.pop();   // music only once the card is open
    parts.forEach(function(p){ add(p, how); });
  }
  var at = here();
  if (at === "index"){ add(function(){ return page("home.html"); }); add(["assets/logo-wide-white.svg"]); }   // the covers follow (app-common.js, the game cards)
  else if (at === "home"){
    add(engine); add(heads);
    add(function(){ if (last() && !thrifty()) game(last()); return []; });
  }
  Object.keys(GAMES).forEach(function(k){ if (GAMES[k].page === at + ".html") try { localStorage.setItem("tp_last_game", k); } catch(e){} });

  /* ---------- on a game's own page ----------
     What the match needs first is fetched by the game itself (race-bar.js, stamp-cine.js, impostor-3d/game.js).
     Once that is in and the line has been still for a moment, the rest: what used to be asked for in the
     middle of a round, or as it ended. Everybody in the room fetches the same. */
  var stood = "", seen = "", since = 0, done = {};
  function still(ms){   // nothing has come down the line for so long
    try { var l = performance.getEntriesByType("resource"), n = l.length, end = 0; for (var i = Math.max(0, n - 40); i < n; i++) end = Math.max(end, l[i].responseEnd); return performance.now() - end > ms; } catch(e){ return true; }
  }
  function once(k, f){ if (done[k]) return false; done[k] = 1; try { f(); } catch(e){} return true; }
  /* the small pictures of what a round can earn, F&V's titles among them: they land the moment it ends */
  function badges(of){ once("badges", function(){
    if (window.TPGL && TPGL.flat && !TPGL.flat()) add(["slow.js" + VER, "slow.css" + VER]);      // asked for at a match's first 3D picture, and when a device lags: the worst moment for it (28 Dec 2026)
    var l = RRG.ACHIEVEMENT_DEFS.filter(function(d){ return d.program === of || d.program === "together"; }).map(function(d){ return d.art; });
    if (of === "stamp" && window.TPStampTitles) l = l.concat(TPStampTitles.LIST.map(function(k){ return "str_" + k; }));   // Stamp's own for a round (stamp-titles.js)
    if (window.TPIcons) add(l.map(function(a){ return (/src="([^"]+)"/.exec(TPIcons.badge(a)) || [])[1]; }));
  }); }
  /* Korean letters come in small files, each fetched the moment one of its letters is first shown. So those of this page's own
     words, hidden ones too, and of the passage or the words to be played with are asked for now. A little at a time: a page has thousands of words. */
  function letters(more){
    if (!document.fonts || !document.fonts.load) return;
    var by = {}, w = document.createTreeWalker(document.body, 4), ko = lang() === "ko", kind = null;
    function take(text, el){   // el: where it stands, or "big" or "bold"
      var h = String(text).match(/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3\u2026]/g); if (!h || !el) return;
      var c = el.nodeType ? getComputedStyle(el) : { fontWeight: 700, fontFamily: el === "big" ? "Black Han Sans" : "" }, k = /Black Han/.test(c.fontFamily) ? '400 16px "Black Han Sans"' : c.fontWeight + ' 16px "Noto Sans KR"';
      var o = by[k] = by[k] || {}; h.forEach(function(x){ o[x] = 1; });
    }
    more.forEach(function(m){ take(m[0], m[1]); });
    var says = GAMES[mine].says; if (ko && says) Object.keys(RRG.strings).forEach(function(k){ if (says.test(k)) { take(RRG.strings[k].ko, "big"); take(RRG.strings[k].ko, "bold"); } });
    (function some(){
      var end = performance.now() + 8, n;
      while (ko && performance.now() < end){ if (!(n = w.nextNode())){ ko = false; break; } if (/[\uac00-\ud7a3]/.test(n.data) && !/^(SCRIPT|STYLE|OPTION)$/.test(n.parentNode.nodeName)) take(n.data, n.parentNode); }
      if (ko) return void setTimeout(some, 60);
      Object.keys(by).forEach(function(k){ add(function(){ return document.fonts.load(k, Object.keys(by[k]).join("")).then(function(){ return []; }); }); });
    })();
  }
  function clips(l){ if (window.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(l); }
  /* the files alone: the characters for the podium are made between rounds, as before */
  function podium(ids, looks){ if (window.Podium3D && ids.length > 1) once("podium " + ids.join() + JSON.stringify(looks), function(){ Podium3D.warm(ids, function(){ return false; }, looks); }); }
  function looks(room){ var p = room.players || {}; return Object.keys(p).sort().map(function(k){ return p[k].look || null; }); }      // v2.547.0: what each wears is a file of its own
  /* somebody here wears an accessory of the other thirteen: the file they are in, before the match (its address: characters3d-own.js) */
  function worn(room){ var p = (room && room.players) || {}; if (Object.keys(p).some(function(k){ return p[k].look && p[k].look.acc && Object.keys(p[k].look.acc).length; })) once("worn", function(){ add(["characters3d-more.js?v=19"]); }); tinted(p); }
  /* v2.667.0: another skin colour is a picture of its own: the small one for the race and the scenes, before the match (the podium's own: Podium3D.warm) */
  function tinted(p){ var C = window.TPShellsCore, l = {}; if (!C || !C.skinOf) return; Object.keys(p).forEach(function(k){ var s = C.skinOf(p[k].avatarId, p[k].look); if (s) l["characters3d/skin/" + C.BODY[p[k].avatarId] + "-" + s + "-lite.webp?v=15"] = 1; }); l = Object.keys(l).sort(); if (l.length) once("skins " + l.join(), function(){ add(l); }); }
  function faces(room){ var p = room.players || {}; return Object.keys(p).sort().map(function(k){ return p[k].avatarId; }); }
  /* the track's own world, where the race is drawn in 3D: on a busy device the race asked for it only as the match began */
  function ground(id){ var R = window.Race3D, k = window.RaceTrack && RaceTrack.now(); return R && R.ok && R.want && k && k.id === id ? Promise.resolve(R.want(id, k.from, k.to)).then(function(){ return []; }) : []; }
  function typed(of){   // Fast & Victorious, Stamp the Word
    var room = roomNow(), track = window.RaceTrack ? RaceTrack.now().id : "";
    if (track && window.RacePlaces && (room || !mpState.enabled)) once("place " + track, function(){ var n = RaceTrack.needs(track); clips(n.clips); RacePlaces.ready(track); add(n.pics); add(function(){ return ground(track); }); if (window.TPMusic) ["play", "last"].forEach(function(s){ TPMusic.ready(of, s, track); }); });
    once("letters " + ["versionSel", "chapterSel", "endChapterSel", "fromSel", "toSel"].map(function(i){ return (document.getElementById(i) || {}).value; }), function(){
      var text = (getPassage().verses || []).map(function(v){ return v[1]; }).join(""), bold = document.querySelector("h1,h2,b,strong");
      if (text.length < 9000) letters([[text, document.body], [text, bold]]); });
    once("heads", function(){ add(heads()); });   // v2.368.0: a bot in other eyes or an accessory shows its plain head on the finish
    if (of === "stamp" && window.StampCine && StampCine.fetch) once("film", function(){ StampCine.fetch(add); });
    /* with others: the podium's scripts and sounds, whoever stands on it; then its characters, once the room has settled */
    if ((mpState.enabled || room) && window.Podium3D && Podium3D.ok()) once("stand", function(){ add(function(){ var map = readMap(); return imports("podium3d-scene.js" + VER, map).then(function(){ return imports("podium3d-places.js" + VER, map); }).then(function(){ clips(["roll", "boom", "fanfare", "cheer"]); }); }); });
    if (room && room.status === "lobby") podium(faces(room), looks(room));
    if (window.Podium3D && Podium3D.ok()) worn(room);
    badges(of);
    if (window.TPMusic && !track) once("last", function(){ TPMusic.ready(of, "last"); });   // Race Day has a version for every track: it comes with the place
  }
  function hidden(){   // Impostor
    var room = roomNow(), map = readMap();
    once("own", function(){ add(function(){ return GAMES.impostor.mods.reduce(function(p, u){ return p.then(function(){ return imports(map[full(u)] || u, map); }); }, Promise.resolve()).then(function(){ return GAMES.impostor.pics; }); }); });
    once("letters", function(){ var bank = JSON.stringify(window.IMPOSTOR_BANK || ""); letters([[bank, document.body], [bank, document.querySelector(".imp-card-text")]]); });
    if (!room || room.status !== "lobby") return;
    if (window.Imp3D && Imp3D.ahead) Imp3D.ahead(room);
    if (window.ImpNarrator && ImpNarrator.ahead) ImpNarrator.ahead(room);
    badges("impostor"); podium(faces(room), looks(room)); if (window.Podium3D && Podium3D.ok()) worn(room); once("podium", function(){ if (window.Podium3D && Podium3D.ok()) add(function(){ return imports("podium3d-impostor.js" + VER, map).then(function(){ return imports("podium3d-side.js" + VER, map); }); }); });
  }
  function readMap(){ var e = document.querySelector('script[type="importmap"]'), map = {}; if (e) try { var q = JSON.parse(e.textContent).imports; Object.keys(q).forEach(function(k){ map[full(k)] = full(q[k]); }); } catch(x){} return map; }
  function roomNow(){ return typeof impState !== "undefined" ? impState.room : mpState.active ? mpState.room : window.TPAlone ? TPAlone.crowd() : null; }
  var OWN = { impostor: hidden };
  var mine = Object.keys(GAMES).filter(function(k){ return GAMES[k].back && GAMES[k].page === at + ".html"; })[0];
  if (mine) setInterval(function(){
    if (!allowed() || !quiet(true)) { since = 0; return; }
    var room = roomNow(), k = !room ? "alone" : room.status + "|" + faces(room).join() + "|" + JSON.stringify([room.trackVotes, (room.imp || {}).placeVotes]);
    if (k !== stood || !since){ stood = k; since = Date.now(); return; }
    if (Date.now() - since < 3000 || going || !still(1200)) return;   // people come and go, and votes change: wait until it settles
    (OWN[mine] || typed)(mine); seen = k;
  }, 700);

  /* ready: everything for the room as it stands has been asked for, and has come */
  window.TPAhead = { ready: function(){ return !going && !jobs.length && (!mine || !!seen && seen === stood && still(1200)); }, inGame: function(){ return !!mine; }, add: add, game: game, quiet: quiet, playing: playing, allowed: allowed, thrifty: thrifty, GAMES: GAMES, ENGINE: ENGINE, backdrop: backdrop, hears: hears, page: page,
    state: function(){ return { waiting: jobs.length, going: going, slow: slow, got: log.slice() }; } };
})();
