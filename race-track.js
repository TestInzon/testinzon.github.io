/* race-track.js: which track Fast & Victorious races on. Load after race-bar.js.
   The owner, 25 Dec 2026: "they can choose different race tracks", "7 maps";
   and with round after round, "they can at least progress in the map so they
   don't do the same spot … but they can eventually reach the beautiful …
   scenes".

   In a room everybody has one vote, as for Impostor's place: it stands in the
   room at trackVotes/<seat>. The most votes win; level votes, or none, are drawn
   from the room's code and round, so every page draws the same one. Whoever
   starts the match writes room.track = { id, from, to } with the start itself:
   from and to say which stretch of the map it is (0 the beginning, 1 the end).
   Several rounds share it out; the next match goes on where this one ended,
   and after the end begins anew. Alone the pick is kept with the set-up.
   The pictures only: race3d.js draws the places (race-tracks/), and which
   track it is never changes how far anybody has to go. */
window.RaceTrack = (function(){
  "use strict";
  var LIST = ["circuit", "mountain", "outback", "beach", "harvest", "city", "blossom"], STEP = 0.25;
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  function $(id){ return document.getElementById(id); }
  function t(k, p){ return RRG.t(k, p); }
  function name(id){ return t("trk." + id); }
  function known(id){ return LIST.indexOf(id) >= 0; }
  function picture(id){ return "assets/tracks/" + id + ".webp" + VER; }

  /* ── the vote ── */
  function hash(s){ var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ (h >>> 13)) >>> 0; }
  function people(room){ return Object.keys(room.players || {}).filter(function(id){ return !room.players[id].isBot; }); }
  function count(room){
    var n = {}, votes = room.trackVotes || {};
    LIST.forEach(function(id){ n[id] = []; });
    people(room).forEach(function(p){ if (n[votes[p]]) n[votes[p]].push(p); });
    return n;
  }
  function draw(room, code, round){
    var n = count(room), most = Math.max.apply(null, LIST.map(function(id){ return n[id].length; }));
    var tied = LIST.filter(function(id){ return n[id].length === most; });
    return { id: tied[hash(code + ":" + round) % tied.length], most: most, tied: tied };
  }

  /* ── the stretch ── */
  function share(words){ return Math.min(1, STEP * Math.max(1, Math.ceil(words / 128))); }   // a long passage goes the whole way
  function goOn(id, last, rounds, words, anew){
    var from = !anew && last && last.id === id && last.to < 0.99 ? last.to : 0;
    if (rounds > 1) return { id: id, from: from > 0.5 ? 0 : from, to: 1 };
    return { id: id, from: from, to: Math.min(1, from + share(words)) };
  }
  function plan(room, code, round, words, anew){ return goOn(draw(room, code, round).id, valid(room.track), room.matchRounds || 1, words, anew); }
  function valid(k){ return k && known(k.id) && k.from >= 0 && k.to > k.from && k.to <= 1 ? k : null; }
  function part(k, round, rounds){ var n = Math.max(1, rounds || 1), w = (k.to - k.from) / n, i = Math.min(n, Math.max(1, round || 1)); return { id: k.id, from: k.from + w * (i - 1), to: k.from + w * i }; }
  function words(){ return typeof sdRaceTotal === "function" && passageSource !== "random" ? sdRaceTotal() : 0; }

  /* What is raced on now, or next: between two rounds and in the lobby the
     coming one, so that it can be got ready (rrgRaceWarm). */
  var solo = null, alone = "circuit";
  function now(){
    var room = typeof mpState !== "undefined" && mpState.active ? mpState.room : null;
    if (!room){
      if (typeof soloMatch !== "undefined" && soloMatch && soloMatch.track) return part(soloMatch.track, soloMatch.round, soloMatch.total);
      return part(goOn(alone, solo, soloRounds(), words()), 1, soloRounds());
    }
    var k = valid(room.track);
    if (room.status === "starting" || room.status === "playing") return k ? part(k, room.matchRound, room.matchRounds) : { id: "circuit", from: 0, to: 1 };
    if (room.status === "finished" && k && (room.matchRound || 1) < (room.matchRounds || 1)) return part(k, (room.matchRound || 1) + 1, room.matchRounds);
    return part(plan(room, mpState.roomCode, (room.round || 1) + (room.status === "finished" ? 1 : 0), words(), room.status === "finished" && (room.matchRounds || 1) > 1), 1, room.matchRounds);
  }
  /* what has just been raced: now() is the coming one as soon as a race is over (v2.523.0: the podium asked it and stood in the next place) */
  function raced(room){ var k = valid(room && room.track); return k && part(k, room.matchRound, room.matchRounds); }
  function want(){ var k = now(); if (window.Race3D && Race3D.want) Race3D.want(k.id, k.from, k.to); }
  /* what the starter writes: with a new match, and with "from the beginning" */
  function start(room, round, anew){ return plan(room, mpState.roomCode, round, words(), anew); }
  function soloRounds(){ var e = $("soloRoundsRange"); return Math.max(1, parseInt(e && e.value, 10) || 1); }
  function soloStart(match, anew){ match.track = goOn(alone, solo, match.total, words(), anew); solo = match.track; }

  /* ── the choice ──
     The owner, 25 Dec 2026: "can we optimise where the race track selection can
     go and with previews like the imposter one?". A part of its own: the big
     window with the track that is picked, moving, and under it the seven
     pictures, each its whole map from the air. */
  var mine = "";
  function faces(room, ids){
    return ids.length ? '<span class="tk-n" aria-label="' + escapeHTML(t("trk.votes", { n: ids.length })) + '">' + ids.slice(0, 3).map(function(p){ return avatarHTML(room.players[p]); }).join("") + "<i>" + ids.length + "</i></span>" : "";
  }
  function put(el, html){
    if (el._html === html) return;
    var f = document.activeElement, k = f && el.contains(f) && f.dataset.track ? '[data-track="' + f.dataset.track + '"]' : "";
    el._html = html; el.innerHTML = html;
    if (k){ var b = el.querySelector(k); if (b) b.focus({ preventScroll: true }); }
  }
  function build(where){
    var el = $(where + "Track"); if (!el || el._win) return el;
    el.innerHTML = '<p class="tk-ask" id="' + where + 'TrackAsk"></p><div class="tk-win"><div class="tk-pics" aria-hidden="true"></div><div class="tk-film" aria-hidden="true"></div><p class="tk-plate"><b></b><small></small></p></div><div class="tk-places" id="' + where + 'TrackPick" role="group" aria-labelledby="' + where + 'TrackAsk"></div>';
    el._win = el.querySelector(".tk-win"); return el;
  }
  function cards(el, ask, chosen, votes, room){
    var p = el.querySelector(".tk-ask"); if (p.textContent !== ask) p.textContent = ask;
    put(el.querySelector(".tk-places"), LIST.map(function(id){
      return '<button type="button" class="tk-place' + (id === chosen ? " mine" : "") + '" data-track="' + id + '" aria-pressed="' + (id === chosen) + '"><img src="' + picture(id) + '" width="320" height="180" alt="" loading="lazy" decoding="async"><b>' + escapeHTML(name(id)) + "</b>" + (votes ? faces(room, votes[id]) : "") + "</button>"; }).join(""));
  }
  /* small: the line under the track's name in the window */
  function plate(el, id, small){ var b = el._win.querySelector(".tk-plate b"), s = el._win.querySelector(".tk-plate small"), n = id ? name(id) : t("trk.surprise"); if (b.textContent !== n) b.textContent = n; if (s.textContent !== small) s.textContent = small; }
  function goesOn(id, last, room){ return !!id && !!last && last.id === id && last.to < 0.99 && (!room || (room.matchRounds || 1) < 2 || last.to <= 0.5); }
  function lobby(room){
    var el = build("lobby"); if (!el) return;
    var lob = room.status === "lobby", me = (room.trackVotes || {})[mpState.playerId] || (lob ? mine : "");
    if (!lob) mine = ""; el.classList.toggle("tk-set", !lob);
    if (!lob){ var k = valid(room.track); el._say = ""; showing(el, [k ? k.id : "circuit"]); return; }
    var view = Object.assign({}, room, { trackVotes: Object.assign({}, room.trackVotes) }); if (me) view.trackVotes[mpState.playerId] = me;
    var d = draw(view, mpState.roomCode, room.round || 1), n = count(view), one = d.most && d.tied.length === 1 ? d.id : "";
    cards(el, t(me ? "trk.voted" : "trk.ask"), me, n, room);
    el._say = !d.most ? t("trk.none") : !one ? t("trk.level", { names: d.tied.map(name).join(", ") }) : me && me !== one ? t("trk.leads", { name: name(one) }) : goesOn(one, valid(room.track), room) ? t("trk.goesOn") : "";
    showing(el, me ? [me] : one ? [one] : d.tied);
  }
  function alonePaint(){
    var el = build("solo"); if (!el) return;
    cards(el, t("trk.askSolo"), alone, null, null); el._say = goesOn(alone, solo) ? t("trk.goesOn") : ""; showing(el, [alone]);
  }

  /* ── the big window ──
     race-fly.js films the track, with the cars of whoever is in the room; three
     pictures of the film where a device can't, or shouldn't: less motion asked
     for, a slow or thrifty line, too slow a device (asked again after a week).
     Several tracks (no vote yet, or level) take turns. */
  var KEY = "tp_trk3d", REST = 4600, up = { el: null, ids: [], key: "", id: "", n: 0, pic: 0, run: 0 }, fly = null, tapped = false, waits = [], air = null;
  function media(q){ try { return matchMedia(q).matches; } catch(e){ return false; } }
  function calm(){ return media("(prefers-reduced-motion: reduce)"); }
  function forced(){ return /[?&]3d=always/.test(location.search); }
  function poor(){ try { var x = (localStorage.getItem(KEY) || "").split("|"); return x[0] === "0" && Date.now() - x[1] < 6048e5; } catch(e){ return false; } }
  function can(){
    var net = navigator.connection || {}; if (!window.Race3D || !Race3D.ok || !Race3D.fly || calm()) return false;
    return forced() || !(poor() || net.saveData || /(^|-)2g|3g/.test(net.effectiveType || ""));
  }
  document.addEventListener("tp-gfx", function(){ if (!window.TPGL || !TPGL.flat || !TPGL.flat() || !up.live && !air) return; quiet(); if (fly) fly.stop(); film(null); if (up.live){ up.live = false; up.run++; up.at = Date.now(); begin(up.run); } });      // Ultra low: the pictures
  function giveUp(){ try { localStorage.setItem(KEY, "0|" + Date.now()); } catch(e){} quiet(); if (fly) fly.stop(); film(null); }
  function shots(id, tall){ return ["map", "1", "2"].map(function(k){ return "assets/tracks/" + id + "-" + k + (tall ? "-tall" : "") + ".webp" + VER; }); }
  /* a still picture that slowly moves; the one before it fades away under the new one */
  function still(box, src, quick){
    var last = box.lastElementChild; if (last && last.dataset.src === src) return;
    var i = new Image(); i.alt = ""; i.decoding = "async"; i.dataset.src = src; i.src = src; i.className = ["tk-pan0", "tk-pan1", "tk-pan2", "tk-pan3"][up.pic++ % 4];
    var show = function(){ if (box._want !== src) return; box.appendChild(i); while (box.children.length > 2) box.firstElementChild.remove(); if (last && last.animate && !quick) i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" }); };
    box._want = src; if (i.decode) i.decode().then(show, function(){ if (i.naturalWidth) show(); }); else i.onload = show;
  }
  function film(on){ [up.el && up.el._win, air && air.box.parentNode].forEach(function(w){ if (w) w.classList.toggle("tk-live", on === w); }); }
  function visible(el){ return !!el && el._seen !== false && el.getClientRects().length > 0; }
  function showing(el, ids){
    var key = el.id + ":" + ids.join(); el._ids = ids;
    if (up.key === key){ plate(el, up.id, el._say); return; }
    if (up.el && up.el !== el && visible(up.el)) return;   // the one on the page has the window
    if (el === up.el && ids.length > 1 && ids.indexOf(up.id) >= 0){ up.ids = ids; up.key = key; plate(el, up.id, el._say); return; }
    up.el = el; up.ids = ids; up.key = key; up.n = 0; turn(ids[0]);
    if (!el._watch && window.IntersectionObserver){ el._watch = true; el._seen = true; new IntersectionObserver(function(l){ el._seen = l[l.length - 1].isIntersecting; if (!el._seen) hush(); }, { rootMargin: "40px" }).observe(el._win); }
  }
  /* the window turns to a track: its picture at once, its film as soon as that is ready */
  function turn(id, live){
    var run = ++up.run; up.id = id; up.at = Date.now(); up.k = 0; plate(up.el, id, up.el._say);
    if (!live){ film(null); still(up.el._win.querySelector(".tk-pics"), shots(id)[0]); }
    // the film before this one goes once its picture has faded. Only that one: a track seen before is ready at once, and its film was stopped with it (v2.499.0)
    var old = fly && fly.on; if (!live && old && !air) setTimeout(function(){ if (!air && fly.on === old) fly.stop(); }, 460);
    up.live = false; up.bad = 0; sounds(); begin(run);
  }
  /* the race's own things come first (its cars are lent to the film); then the map is built, then it runs */
  function begin(run){
    clearTimeout(up.timer); if (run !== up.run || up.live || air) return;
    var again = function(){ up.timer = setTimeout(function(){ begin(run); }, 300); };
    if (!can() || !visible(up.el) || document.hidden) return again();
    if (Race3D.calmed && !Race3D.calmed() && Date.now() - up.at < 9000) return again();
    var el = up.el, alive = function(){ return run === up.run && !air; };
    Race3D.fly().then(function(F){ fly = F; if (!alive()) return null; return F.ready(up.id, alive); }).then(function(W){
      if (!alive()) return; if (!W) return again();
      var next = up.ids.length > 1 ? up.ids[(up.ids.indexOf(up.id) + 1) % up.ids.length] : "", roll = fly.roll(W, up.n++ % 2), turned = false; up.live = true;
      fly.play({ box: el._win.querySelector(".tk-film"), W: W, cut: cutSound, fail: giveUp, awake: function(){ return visible(el); }, on: function(){ if (alive()) film(el._win); },
        next: function(i){ if (next && i >= 3 && !turned && fly.has(next)){ turned = true; setTimeout(function(){ if (alive()) turn(next, true); }, 0); } return roll(i); } });
      if (next) setTimeout(function(){ if (alive()) fly.ready(next, alive).catch(function(){}); }, 1500);
    }).catch(function(e){ if (window.console && console.warn) console.warn("race-fly", e); if (alive()){ up.live = false; if (++up.bad < 3) again(); } });
  }
  up.bad = 0;
  /* where there is no film the pictures take turns, and so do the tracks */
  setInterval(function(){
    var el = up.el; if (!el || air || document.hidden) return;
    if (!visible(el)){ hush(); ["solo", "lobby"].some(function(w){ var e = $(w + "Track"); if (e && e !== el && e._ids && visible(e)){ up.el = null; up.key = ""; showing(e, e._ids); return true; } return false; }); return; }
    // a film that has stood still for two seconds while somebody looks starts again by itself; until it moves the pictures take turns
    if (up.live && fly && !calm() && fly.idle() > 2000){ film(null); up.at = Date.now() - REST * (up.k + 1); if (fly.held()) fly.on.shown = false; else { fly.stop(); up.live = false; begin(up.run); } }
    if (el._win.classList.contains("tk-live") || calm() && up.ids.length < 2 || Date.now() - up.at < REST * (up.k + 1)) return;
    up.k++; if (up.ids.length > 1) turn(up.ids[(up.ids.indexOf(up.id) + 1) % up.ids.length]); else still(el._win.querySelector(".tk-pics"), shots(up.id)[up.k % 3]);
  }, 500);

  /* ── its sound: the place, the cars going by, the sweep; from the first tap on a track on ── */
  function clip(n, g, at){ try { TPSfx.clip(n, { gain: g, at: at || 0 }); } catch(e){} }
  function hush(){ waits.forEach(clearTimeout); waits = []; HEARD.forEach(function(n){ try { TPSfx.stopClip(n); } catch(e){} }); }
  function quiet(){ hush(); sounds(); }
  function sounds(){ if (typeof musicApply === "function") try { musicApply(); } catch(e){} }
  function cutSound(shot, i, pass){
    hush(); var k = air ? 1.7 : 1; if (!air && !tapped) return;
    if (pass !== null && pass < shot.T){ var n = "fly-pass-" + (i % 3 + 1); if (pass >= 1) waits.push(setTimeout(function(){ clip(n, 0.2 * k); }, (pass - 1) * 1000)); else clip(n, 0.2 * k, 1 - pass); }
    else if (shot.car) clip("fly-ride-" + (i % 2 + 1), 0.13 * k);
    else if (shot.air || shot.alt) clip("fly-sweep", 0.12 * k);
  }
  /* which place is heard where a track is picked (racePlace, fast-victorious.html) */
  function looking(){ return tapped && !air && up.el && visible(up.el) && !document.hidden ? up.id : ""; }
  var HEARD = ["fly-pass-1", "fly-pass-2", "fly-pass-3", "fly-ride-1", "fly-ride-2", "fly-sweep"];
  function tap(){ if (tapped) return; tapped = true; if (window.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(HEARD); }

  /* ── the flight before a match's first race (fv-cine.js) ──
     How long it lasts is part of the count, so every screen, with film or
     without, opens the race at the same moment. */
  var FLY = 5200;
  function above(id){ return shots(id, innerHeight > innerWidth * 1.15); }
  function aloft(box, id, left, long){
    box.innerHTML = '<div class="tk-pics"></div><div class="tk-film"></div>'; tap();
    air = { box: box.querySelector(".tk-film"), id: id, over: false }; var A = air, pics = box.querySelector(".tk-pics"), l = above(id), n = -1;
    up.run++; up.live = false; sounds();
    (function step(){ if (air !== A) return; var i = calm() ? 0 : Math.min(2, Math.floor((long - left()) / long * 3)); if (i !== n){ still(pics, l[i], n < 0); n = i; } setTimeout(step, 120); })();
    if (!can() || !fly || !fly.has(id)){ if (fly) fly.stop(); return clip("fly-sweep", 0.2); }
    fly.ready(id).then(function(W){ if (air !== A || !W) return; fly.play({ box: A.box, W: W, next: fly.trip(W, long), left: left, long: long, cut: cutSound, fail: giveUp, on: function(){ if (air === A) box.classList.add("tk-live"); }, off: function(){ box.classList.remove("tk-live"); } }); }).catch(function(){});
  }
  function land(){ if (!air) return; air = null; if (fly) fly.stop(); hush(); up.run++; up.live = false; up.at = Date.now(); sounds(); }
  function vote(id){
    var room = mpState.room; if (!known(id) || !room || room.status !== "lobby" || !mpState.roomRef) return;
    mine = id; tap(); lobby(room); want(); hurry();   // the page shows it at once, the count when the room has it
    mpState.roomRef.child("trackVotes/" + mpState.playerId).set(id).catch(function(){ mine = ""; mpSetGameStatus(t("sd.changeSaveFailed")); if (mpState.room) lobby(mpState.room); });
  }
  function hurry(){ sounds(); try { if (mpState.active) rrgRaceWarm(mpState.room); else rrgSoloWarm(); } catch(e){} }
  function pick(id, quiet){ if (!known(id)) return; alone = id; alonePaint(); want(); if (!quiet){ tap(); hurry(); document.dispatchEvent(new CustomEvent("fv-track")); } }
  function wire(){
    [["lobby", vote], ["solo", pick]].forEach(function(w){ var el = build(w[0]); if (el) el.addEventListener("click", function(ev){ var b = ev.target.closest("[data-track]"); if (b) w[1](b.dataset.track); }); });
    alonePaint();
  }
  /* what the vote, the count and the flight show and play on this screen, for ahead.js (v2.316.0): the pictures' addresses, the sounds' names */
  function needs(id){ var line = id === "mountain" || id === "outback" ? "assets/tracks/" + id + "-line.webp" + VER : shots(id)[1], pics = [picture(id), shots(id)[0]].concat(above(id));   // line: the place behind the start line where there is no 3D (fv-cine.js); in the shot of these two somebody's cars drive by
    /* since v2.659.0 the 3D can go in the middle of a race where a device can't keep up: what the flat race shows then is here already, too */
    if (pics.indexOf(line) < 0) pics.push(line); pics.push("assets/tracks/" + id + "-wide.webp" + VER); return { pics: pics, clips: HEARD, start: line }; }
  return { LIST: LIST, needs: needs, count: count, draw: draw, goOn: goOn, part: part, now: now, raced: raced, want: want, start: start, soloStart: soloStart, lobby: lobby, solo: alonePaint, wire: wire,
    pick: pick, picked: function(){ return alone; }, leave: function(){ mine = ""; }, FLY: FLY, fly: aloft, land: land, looking: looking, shown: function(){ return [up.id, !!(fly && fly.on), up.ids.length]; } };
})();
