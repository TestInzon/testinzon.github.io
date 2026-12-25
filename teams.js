/* teams.js — v2.138.0 · Two teams, in Fast & Victorious and (v2.331.0) Stamp the Word.
   ─────────────────────────────────────────────────────
   The owner, 25 Dec 2026, on making the games more fun: "Let's do those".
   In a group of mixed levels the same person came last in every match and
   the strongest won it. In teams everyone's verses count.

   In the room (no rules change; it goes with the room):
     teams: true                      the lobby switch (host, co-hosts)
     players/<id>/team: 1 | 2         who is where
     session/teams: { from, r: { r<round>: { a, b } } }
                                      this match's average per round; `from` is
                                      the match's first round, so a new match
                                      starts at nothing
     session/acc: { <id>: { s, n } }  accuracy so far, to even up the teams
   · A round goes to the team with the better AVERAGE accuracy (in Stamp the
     Word: average points), so three can play two. The match goes to the better average of its rounds.
   · Somebody who has dropped isn't counted against their team. Somebody who
     is there and types nothing is, or sitting out would help a team.
   · Only a team's number is ever shown, never who pulled it down.
   · A team wins or loses as one: no points, places, titles or numbers per
     player while there are teams. Your own accuracy is on your page only, and
     achievements earned against yourself still count.
   · Until everybody is in, no average is shown: with each one who finishes it
     would give away how they did.
   The lobby's switch, its buttons and the line during a match are here too, the
   same for both pages. A page whose numbers aren't percent says so: TPTeams.unit.
   For a podium: TPTeams.match(room) = { a, b, win: 0|1|2, rounds } and
   TPTeams.side(room, 1|2) = the ids in Blue | Gold, in the order they came. */
(function(root){
  "use strict";
  //__TM_PURE_START__
  // v2.275.0: whoever waits for the next match has no team in this one (late.js)
  function ids(room){ return (root.TPLate ? root.TPLate.ids(room) : Object.keys((room && room.players) || {})).sort(function(x, y){
    var a = room.players[x], b = room.players[y];
    return (a.joinedAt || 0) - (b.joinedAt || 0) || (x < y ? -1 : 1);
  }); }
  function on(room){ return !!(room && room.teams === true); }
  function of(room, id){
    var p = on(room) && room.players && room.players[id];
    return p && (p.team === 1 || p.team === 2) ? p.team : 0;
  }
  function side(room, team){ return ids(room).filter(function(id){ return of(room, id) === team; }); }
  // A team match: teams are on and there is more than one of us, whoever has
  // left since included. It used to ask for somebody in BOTH teams, so when a
  // whole team left in a round the rest were ranked one by one again, with a
  // winner, points and places (v2.248.0).
  function live(room){
    if (!on(room)) return false;
    var in1 = side(room, 1), in2 = side(room, 2), all = {};
    if (!in1.length && !in2.length) return false;
    in1.concat(in2, Object.keys(room.submissions || {}), Object.keys(room.totals || {})).forEach(function(id){ all[id] = 1; });
    return Object.keys(all).length > 1;
  }
  // Who still needs a team, and which: the smaller one, in the order people
  // came, so every page works out the same. An empty team gets the newest.
  // As a round starts, whoever is offline sits it out, so a team with only
  // them in it is empty too. While the results are up nobody is moved: those
  // are still the teams that played.
  function need(room){
    var out = {}, n = [0, 0, 0], all = ids(room);
    if (!on(room)) return out;
    all.forEach(function(id){ n[of(room, id)]++; });
    all.forEach(function(id){
      if (of(room, id)) return;
      var t = n[2] < n[1] ? 2 : 1;
      out[id] = t; n[t]++;
    });
    if (room.status === "finished" || room.status === "scoreboard") return out;
    var here = room.status === "starting" ? all.filter(function(id){ return room.players[id].online !== false; }) : all, h = [0, 0, 0];
    here.forEach(function(id){ h[out[id] || of(room, id)]++; });
    if (here.length > 1 && (!h[1] || !h[2])) out[here[here.length - 1]] = h[1] ? 2 : 1;
    return out;
  }
  // Fresh, even teams: sizes as equal as can be, averages as close as can be.
  // Nobody has played yet: at random. Never the same teams twice running
  // while another fair way exists.
  function deal(room, rand){
    var rng = rand || Math.random, all = ids(room), n = all.length, acc = (room.session && room.session.acc) || {};
    if (n < 2) return {};
    var known = all.map(function(id){ var a = acc[id]; return a && a.n > 0 ? a.s / a.n : null; });
    var seen = known.filter(function(x){ return x !== null; });
    var mid = seen.length ? seen.reduce(function(a, b){ return a + b; }, 0) / seen.length : 0;
    var est = known.map(function(x){ return x === null ? mid : x; });
    var small = Math.floor(n / 2), ways = [], now = all.map(function(id){ return of(room, id); }).join("");
    for (var m = 0; m < (1 << n); m++){
      var k = 0, s = 0, o = 0;
      for (var i = 0; i < n; i++) if (m >> i & 1){ k++; s += est[i]; } else o += est[i];
      if (k !== small && k !== n - small) continue;
      var key = "", flip = "";
      for (var j = 0; j < n; j++){ key += m >> j & 1 ? 1 : 2; flip += m >> j & 1 ? 2 : 1; }
      ways.push({ m: m, gap: Math.abs(s / k - o / (n - k)), same: key === now || flip === now });
    }
    var best = ways.reduce(function(a, w){ return Math.min(a, w.gap); }, Infinity);
    var fair = ways.filter(function(w){ return w.gap <= best + 3; });
    var fresh = fair.filter(function(w){ return !w.same; });
    var pick = (fresh.length ? fresh : fair)[Math.floor(rng() * (fresh.length || fair.length))], out = {};
    all.forEach(function(id, i){ out[id] = pick.m >> i & 1 ? 1 : 2; });
    return out;
  }
  function avg(list){ return list.length ? list.reduce(function(a, b){ return a + b; }, 0) / list.length : null; }
  // A round's averages. entries: [{ playerId, pct, level }]: pct is what counts, level
  // (0 to 100, pct where there is none) how strong somebody is, for even teams.
  function roundOf(room, entries){
    var by = { 1: [], 2: [] };
    entries.forEach(function(e){
      var p = (room.players || {})[e.playerId], t = of(room, e.playerId);
      if (!t || !p || p.heldOut || (p.online === false && !(e.correct > 0))) return;
      by[t].push(e.pct || 0);
    });
    return { a: avg(by[1]), b: avg(by[2]) };
  }
  // Written with the round's points, in the same transaction.
  function award(session, room, entries, before){
    session.acc = session.acc || {};
    if (live(room)) unite(session, (before && before.players) || {}, entries);
    entries.forEach(function(e){
      var p = (room.players || {})[e.playerId];
      if (!p || (p.online === false && !(e.correct > 0))) return;
      var a = session.acc[e.playerId] || { s: 0, n: 0 };
      session.acc[e.playerId] = { s: a.s + ((e.level === undefined ? e.pct : e.level) || 0), n: a.n + 1 };
    });
    var r = on(room) ? roundOf(room, entries) : null;
    if (!r || r.a === null || r.b === null) return session;
    var from = first(room);
    if (!session.teams || session.teams.from !== from) session.teams = { from: from, r: {} };
    session.teams.r["r" + (room.round || 1)] = r;
    return session;
  }
  // The owner, 25 Dec 2026: no star players, "if the team loses, the team
  // loses. And the team wins, the team wins". So a round in teams gives nobody
  // points, a place or a title of their own to be ranked by. What each player
  // earned against themselves stays, on their own page only.
  var OWN = ["perfect", "tongue", "fruit", "race", "diligent", "rooted", "sowed", "seed", "pressed"];
  function unite(session, before, entries){
    entries.forEach(function(e){
      var rec = session.players && session.players[e.playerId], was = before[e.playerId] || {};
      if (!rec) return;
      rec.points = was.points || 0; rec.wins = was.wins || 0; rec.lastPoints = 0; rec.titleKey = "";
      rec.fits = String(rec.fits || "").split(",").filter(function(k){ return OWN.indexOf(k) >= 0; }).join(",");
    });
  }
  function first(room){ return (room.round || 1) - (room.matchRound || 1) + 1; }
  function result(a, b, extra){ return Object.assign({ a: a, b: b, win: Math.abs(a - b) < 1e-9 ? 0 : a > b ? 1 : 2 }, extra || {}); }
  // This round's score, or null: nothing to compare.
  function round(room){
    var t = room && room.session && room.session.teams, r = t && t.from === first(room) && t.r && t.r["r" + (room.round || 1)];
    return on(room) && r ? result(r.a, r.b) : null;
  }
  // The match so far: the average of its rounds.
  function match(room){
    var t = room && room.session && room.session.teams;
    if (!on(room) || !t || t.from !== first(room) || !t.r) return null;
    var list = Object.keys(t.r).map(function(k){ return t.r[k]; });
    if (!list.length) return null;
    return result(avg(list.map(function(r){ return r.a; })), avg(list.map(function(r){ return r.b; })), { rounds: list.length });
  }
  // How the match ends. When nobody had anyone to run against, or the team
  // that won has gone, there is no winner: everybody ends it together.
  function final(room){
    var m = match(room);
    if (m && (!m.win || side(room, m.win).length)) return m;
    return live(room) || m ? { a: null, b: null, win: 0, rounds: 0, together: true } : null;
  }
  // 88 and 84, or 88.3 and 87.9 where whole numbers would read as a draw.
  function shown(s){
    var a = Math.round(s.a), b = Math.round(s.b);
    if (a !== b || s.win === 0) return [String(a), String(b)];
    var d = Math.abs(s.a - s.b) >= .05 ? 1 : 2;
    return [s.a.toFixed(d), s.b.toFixed(d)];
  }
  function nums(s){ return shown(s).map(function(n){ return n + root.TPTeams.unit; }); }
  //__TM_PURE_END__

  function t(key, v){ return RRG.t(key, v); }
  function name(team){ return t(team === 2 ? "tm.gold" : "tm.blue"); }
  function chip(team){ return team ? '<span class="tm-chip tm-' + team + '">' + escapeHTML(name(team)) + "</span>" : ""; }
  // The two teams' scores side by side, one bar each.
  function scoreHTML(s, mine){
    var n = nums(s), full = root.TPTeams.unit === "%" ? 100 : Math.max(s.a, s.b, 1);
    return '<div class="tm-score">' + [1, 2].map(function(k){
      var v = k === 1 ? s.a : s.b;
      return '<div class="tm-row tm-' + k + (s.win === k ? " is-win" : "") + '"><span class="tm-name">' + escapeHTML(name(k)) +
        (mine === k ? ' <i class="tm-you">' + escapeHTML(t("tm.yours")) + "</i>" : "") + '</span><span class="tm-num">' + n[k - 1] + "</span>" +
        '<span class="tm-track"><i style="width:' + Math.max(0, Math.min(100, 100 * v / full)) + '%"></i></span></div>';
    }).join("") + "</div>";
  }
  // The box between rounds: this round, and the match so far.
  function boxHTML(room, mine){
    var now = round(room), so = match(room), n = so && nums(so);
    return scoreHTML(now, mine) + (so.rounds > 1 ? '<p class="tm-cap">' + escapeHTML(t("tm.matchSoFar", { blue: n[0], gold: n[1] })) + "</p>" : "");
  }
  // The line over a round's results. entries: as for roundOf.
  function roundLine(room, entries){
    var r = round(room), n = r && nums(r);
    if (r) return r.win ? t("tm.roundWin", { team: name(r.win), a: n[r.win - 1], b: n[2 - r.win] }) : t("tm.roundDraw", { a: n[0] });
    // v2.248.0: only one team was there to the end: no winner, and no player named instead
    var so = roundOf(room, entries);
    return so.a === null && so.b === null ? t("tm.oneDraw") : t("tm.alone", { team: name(so.a === null ? 2 : 1) });
  }
  function matchLine(tm){ return tm.together ? t("tm.oneDraw") : tm.win ? t("tm.matchWin", { team: name(tm.win) }) : t("tm.matchDraw"); }
  // Won, lost or level, the last word is the team's.
  function oneLine(tm, mine){ return t(!tm.win ? "tm.oneDraw" : tm.win === mine ? "tm.oneWin" : "tm.oneLose"); }
  // The podium's steps. rows: the players', each with its id. One winning team, or a
  // true draw with everybody on one step.
  // v2.248.0: a team that has gone leaves its step empty; the players don't get steps of their own.
  function podium(room, rows){
    var tm = final(room);
    if (!tm) return null;
    var n = tm.together ? ["", ""] : nums(tm), of_ = function(k){ return rows.filter(function(r){ return of(room, r.id) === k; }); };
    var pts = function(k){ return t(root.TPTeams.unit ? "tm.avg" : "tm.avgPts", { n: n[k - 1] }); };
    var groups = tm.win ? [{ place: 1, rows: of_(tm.win), name: name(tm.win), total: pts(tm.win), team: tm.win },
        { place: 2, rows: of_(3 - tm.win), name: name(3 - tm.win), total: pts(3 - tm.win), team: 3 - tm.win }] :
      [{ place: 1, rows: of_(1).concat(of_(2)), name: t(tm.together ? "tm.together" : "tm.draw"), total: tm.together ? "" : pts(1), team: 3 }];
    return { groups: groups.filter(function(g){ return g.rows.length; }), teams: tm };
  }
  // The round's line in the chat, once, from whoever added it up.
  function chat(room){
    var r = round(room), n = r && nums(r);
    if (r) chatPushEventT(["tm.chatDraw", "tm.chatBlue", "tm.chatGold"][r.win], { round: room.round || 1, a: n[r.win === 2 ? 1 : 0], b: n[r.win === 2 ? 0 : 1] });
  }

  // ── The lobby, and the line during a match ── the page's own mpState, mpCanManage,
  // mpSetGameStatus and chatPushEventT, which both games have under these names.
  function $(id){ return document.getElementById(id); }
  function failed(){ mpSetGameStatus(t("sd.changeSaveFailed")); }
  function note(text){ $("teamNote").textContent = text; }
  // Every page works out the same seats for people without a team, so it
  // doesn't matter which manager's page writes them.
  function seat(room){
    if (!mpState.roomRef || !mpCanManage() || room.status === "playing" || room.status === "closed") return;
    var who = need(room), updates = {};
    Object.keys(who).forEach(function(id){ updates["players/" + id + "/team"] = who[id]; });
    if (Object.keys(updates).length) mpState.roomRef.update(updates).catch(function(){});
  }
  var last = { code: "", team: 0 }, pressed = 0;   // my team as last drawn; when I last pressed for a change myself
  function paint(room, canManage){
    var box = $("lobbyTeams"), bar = $("teamBar"), yes = on(room), lobby = room.status === "lobby";
    box.checked = yes;   // v2.248.0: always the room's; see TPLobby.held
    box.disabled = !(canManage && lobby);
    seat(room);
    var mine = of(room, mpState.playerId), few = Object.keys(room.players || {}).length < 2;
    bar.hidden = !(yes && lobby);
    if (bar.hidden) note("");   // "New teams…" is old news after a match
    if (!bar.hidden){
      $("teamMine").innerHTML = mine ? t("tm.youAre", { team: chip(mine) }) : "";
      $("teamSwitchBtn").hidden = few;
      $("teamDealBtn").hidden = few || !canManage;
      var say = few ? t("tm.few") : "";
      if (say || $("teamNote").dataset.k === "few") note(say);
      $("teamNote").dataset.k = say ? "few" : "";
    }
    // During the match: whose side you're on, and the match so far.
    var line = $("teamLine"), going = live(room) && !!mine, so = going ? match(room) : null;
    line.hidden = !going;
    if (going){
      var n = so ? nums(so) : null;
      var h = t("tm.youAre", { team: chip(mine) }) + (n ? " " + escapeHTML(t("tm.soFar", { a: n[mine - 1], b: n[2 - mine] })) : "");
      if (line.__html !== h){ line.__html = h; line.innerHTML = h; }
    }
    // v2.248.0: somebody else moved me (Even up, a host's move, an empty team
    // filled as a round starts): say so, wherever on the page I am.
    var was = last;
    last = { code: mpState.roomCode, team: mine };
    if (mine && was.code === mpState.roomCode && was.team && was.team !== mine && Date.now() - pressed > 4000)
      RRG.toast(t("tm.now", { team: name(mine) }));
  }
  // want: the team the button named. Somebody else may have made the same move
  // since the menu opened; pressing "Move to the Gold team" then undid it (v2.248.0).
  function move(id, want){
    var room = mpState.room;
    if (!room || room.status !== "lobby" || !on(room) || !(id === mpState.playerId || mpCanManage())) return;
    var from = of(room, id), to = from === 1 ? 2 : 1;
    if (!from || from === want) return;
    if (id === mpState.playerId) pressed = Date.now();
    if (side(room, from).length < 2){
      // The last one there: with one person on the other side the two swap places,
      // or two friends could never change colours.
      var other = side(room, to);
      if (other.length === 1 && mpCanManage()){
        var u = {}; u["players/" + id + "/team"] = to; u["players/" + other[0] + "/team"] = from;
        mpState.roomRef.update(u).catch(function(){}); note(""); return;
      }
      note(t("tm.last", { team: name(from) })); return;
    }
    note(""); mpState.roomRef.child("players/" + id + "/team").set(to).catch(failed);
  }
  function wire(){
    if (!$("lobbyTeams")) return;
    $("teamSwitchBtn").addEventListener("click", function(){ move(mpState.playerId); });
    $("teamDealBtn").addEventListener("click", function(){
      var room = mpState.room;
      if (!room || room.status !== "lobby" || !mpCanManage()) return;
      var dealt = deal(room), updates = {};
      Object.keys(dealt).forEach(function(id){ updates["players/" + id + "/team"] = dealt[id]; });
      if (!Object.keys(updates).length) return;
      mpState.roomRef.update(updates).then(function(){ note(t("tm.dealt")); }).catch(failed);
    });
    $("lobbyTeams").addEventListener("change", function(){
      var yes = this.checked, room = mpState.room;
      if (!(mpState.active && mpState.roomRef && room && room.status === "lobby" && mpCanManage())){ this.checked = on(room); return; }
      var updates = { teams: yes || null };
      Object.keys(room.players || {}).forEach(function(id){ if (!yes) updates["players/" + id + "/team"] = null; });
      if (yes){ var who = need(Object.assign({}, room, { teams: true })); Object.keys(who).forEach(function(id){ updates["players/" + id + "/team"] = who[id]; }); }
      mpState.roomRef.update(updates).then(function(){ chatPushEventT(yes ? "tm.chatOn" : "tm.chatOff"); }).catch(function(){ $("lobbyTeams").checked = on(mpState.room); });
    });
  }
  root.TPTeams = { unit: "%", on: on, of: of, side: side, live: live, need: need, deal: deal, roundOf: roundOf, award: award,
    round: round, match: match, final: final, shown: shown, nums: nums, name: name, chip: chip, scoreHTML: scoreHTML, boxHTML: boxHTML,
    roundLine: roundLine, matchLine: matchLine, oneLine: oneLine, podium: podium, chat: chat, paint: paint, move: move };
  if (typeof document !== "undefined") wire();
})(typeof window !== "undefined" ? window : module.exports);
