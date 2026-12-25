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
  function want(){ var k = now(); if (window.Race3D && Race3D.want) Race3D.want(k.id, k.from, k.to); }
  /* what the starter writes: with a new match, and with "from the beginning" */
  function start(room, round, anew){ return plan(room, mpState.roomCode, round, words(), anew); }
  function soloRounds(){ var e = $("soloRoundsRange"); return Math.max(1, parseInt(e && e.value, 10) || 1); }
  function soloStart(match, anew){ match.track = goOn(alone, solo, match.total, words(), anew); solo = match.track; }

  /* ── the choice: one line in the settings, and the pictures when it's pressed ── */
  var open = { lobby: false, solo: false }, mine = "";
  function faces(room, ids){
    return ids.length ? '<span class="tk-n" aria-label="' + escapeHTML(t("trk.votes", { n: ids.length })) + '">' + ids.slice(0, 3).map(function(p){ return avatarHTML(room.players[p]); }).join("") + "<i>" + ids.length + "</i></span>" : "";
  }
  function put(el, html){
    if (el._html === html) return;
    var f = document.activeElement, k = f && el.contains(f) && (f.dataset.track ? '[data-track="' + f.dataset.track + '"]' : f.dataset.tk ? "[data-tk]" : "");
    el._html = html; el.innerHTML = html;
    if (k){ var b = el.querySelector(k); if (b) b.focus({ preventScroll: true }); }
  }
  function row(el, id, small, votes, label, isOpen, can){
    put(el, '<span class="tk-pic">' + (id ? '<img src="' + picture(id) + '" width="96" height="54" alt="">' : '<span class="tk-any" aria-hidden="true">?</span>') + '</span>' +
      '<div class="lv3-set-main"><span class="lv3-set-label">' + escapeHTML(t("trk.track")) + '</span><span class="lv3-set-val">' + escapeHTML(id ? name(id) : t("trk.surprise")) + "</span>" +
      (small ? '<span class="lv3-set-val lv3-set-small">' + escapeHTML(small) + "</span>" : "") + "</div>" + votes +
      (can ? '<div class="lv3-set-acts"><span><button type="button" data-tk aria-expanded="' + isOpen + '">' + escapeHTML(label) + "</button></span></div>" : ""));
  }
  function cards(el, ask, chosen, votes, room){
    put(el, '<p class="tk-ask">' + escapeHTML(ask) + '</p><div class="tk-places" role="group" aria-label="' + escapeHTML(t("trk.track")) + '">' + LIST.map(function(id){
      return '<button type="button" class="tk-place' + (id === chosen ? " mine" : "") + '" data-track="' + id + '" aria-pressed="' + (id === chosen) + '"><img src="' + picture(id) + '" width="320" height="180" alt="" loading="lazy" decoding="async"><b>' + escapeHTML(name(id)) + "</b>" + (votes ? faces(room, votes[id]) : "") + "</button>"; }).join("") + "</div>");
  }
  function lobby(room){
    var line = $("lobbyTrackRow"), box = $("lobbyTrackPick"); if (!line) return;
    var lob = room.status === "lobby", me = (room.trackVotes || {})[mpState.playerId] || (lob ? mine : "");
    if (!lob){ mine = ""; open.lobby = false; }
    if (lob){
      var view = Object.assign({}, room, { trackVotes: Object.assign({}, room.trackVotes) }); if (me) view.trackVotes[mpState.playerId] = me;
      var d = draw(view, mpState.roomCode, room.round || 1), n = count(view), one = d.most && d.tied.length === 1 ? d.id : "";
      var last = valid(room.track), goes = one && last && last.id === one && last.to < 0.99 && ((room.matchRounds || 1) < 2 || last.to <= 0.5);
      row(line, one, !d.most ? t("trk.none") : !one ? t("trk.level", { names: d.tied.map(name).join(", ") }) : goes ? t("trk.goesOn") : "", one ? faces(room, n[one]) : "", open.lobby ? t("vp.done") : t(me ? "trk.changeVote" : "trk.vote"), open.lobby, true);
      cards(box, t(me ? "trk.voted" : "trk.ask"), me, n, room);
    } else { var k = valid(room.track); row(line, k ? k.id : "circuit", "", "", "", false, false); }
    box.hidden = !open.lobby;
  }
  function alonePaint(){
    var line = $("soloTrackRow"), box = $("soloTrackPick"); if (!line) return;
    row(line, alone, solo && solo.id === alone && solo.to < 0.99 ? t("trk.goesOn") : "", "", open.solo ? t("vp.done") : t("sd.lv.change"), open.solo, true);
    cards(box, t("trk.askSolo"), alone, null, null); box.hidden = !open.solo;
  }
  /* the pictures open under their line (data-glide moves the rest) and stay clear of the button bar at the foot of the page */
  function unfold(where, on){
    open[where] = on; if (where === "solo") alonePaint(); else if (mpState.room) lobby(mpState.room);
    if (on) setTimeout(function(){ $(where + "TrackPick").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, 60);
  }
  function vote(id){
    var room = mpState.room; if (!known(id) || !room || room.status !== "lobby" || !mpState.roomRef) return;
    mine = id; lobby(room); want();   // the page shows it at once, the count when the room has it
    mpState.roomRef.child("trackVotes/" + mpState.playerId).set(id).catch(function(){ mine = ""; mpSetGameStatus(t("sd.changeSaveFailed")); if (mpState.room) lobby(mpState.room); });
  }
  function pick(id, quiet){ if (!known(id)) return; alone = id; alonePaint(); want(); if (!quiet) document.dispatchEvent(new CustomEvent("fv-track")); }
  function wire(){
    if (!$("lobbyTrackRow")) return;
    [["lobby", "lobbyTrackRow", "lobbyTrackPick", vote], ["solo", "soloTrackRow", "soloTrackPick", pick]].forEach(function(w){
      $(w[1]).addEventListener("click", function(ev){ if (ev.target.closest("[data-tk]")) unfold(w[0], !open[w[0]]); });
      $(w[2]).addEventListener("click", function(ev){ var b = ev.target.closest("[data-track]"); if (!b) return; w[3](b.dataset.track); if (w[0] === "solo") unfold("solo", false); });
    });
    alonePaint();
  }
  return { LIST: LIST, count: count, draw: draw, goOn: goOn, part: part, now: now, want: want, start: start, soloStart: soloStart, lobby: lobby, solo: alonePaint, wire: wire,
    pick: pick, picked: function(){ return alone; }, leave: function(){ mine = ""; open.lobby = false; } };
})();
