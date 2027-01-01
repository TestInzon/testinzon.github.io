/* teams.js — v2.138.0 · Two teams, in Fast & Victorious and (v2.331.0) Stamp the Word;
   since v2.652.0 two to six, for rooms of up to thirty.
   ─────────────────────────────────────────────────────
   The owner, 25 Dec 2026, on making the games more fun: "Let's do those".
   In a group of mixed levels the same person came last in every match and
   the strongest won it. In teams everyone's verses count.

   In the room (no rules change; it goes with the room):
     teams: true                      the lobby switch (host, co-hosts)
     teamsN: 3 to 6                   how many; not there means two, as before
     players/<id>/team: 1 to teamsN   who is where
     session/teams: { from, r: { r<round>: { a, b } } }   (a to f with six)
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
   TPTeams.side(room, 1|2) = the ids in Blue | Gold, in the order they came.
   With more than two teams a score is { a, b, c … , win, n }: win is 0 when the
   best ones are level, TPTeams.table(score) has the teams in their places, and
   everything asks by the team's number, never by "the other one".
   EVERYBODY (9) is the mark for a step that belongs to all, or to nobody. */
(function(root){
  "use strict";
  //__TM_PURE_START__
  // v2.275.0: whoever waits for the next match has no team in this one (late.js)
  function ids(room){ return (root.TPLate ? root.TPLate.ids(room) : Object.keys((room && room.players) || {})).sort(function(x, y){
    var a = room.players[x], b = room.players[y];
    return (a.joinedAt || 0) - (b.joinedAt || 0) || (x < y ? -1 : 1);
  }); }
  var MOST = 6, EVERYBODY = 9, KEYS = "abcdef".split("");
  function on(room){ return !!(room && room.teams === true); }
  // How many teams: two, unless the room says more.
  function count(room){ var n = room && room.teamsN; return !on(room) ? 0 : n === Math.floor(n) && n > 2 && n <= MOST ? n : 2; }
  function all(n){ return KEYS.slice(0, n).map(function(k, i){ return i + 1; }); }
  function of(room, id){
    var p = on(room) && room.players && room.players[id];
    return p && p.team === Math.floor(p.team) && p.team >= 1 && p.team <= count(room) ? p.team : 0;
  }
  function side(room, team){ return ids(room).filter(function(id){ return of(room, id) === team; }); }
  // A team match: teams are on and there is more than one of us, whoever has
  // left since included. It used to ask for somebody in BOTH teams, so when a
  // whole team left in a round the rest were ranked one by one again, with a
  // winner, points and places (v2.248.0).
  function live(room){
    if (!on(room)) return false;
    var inOne = ids(room).filter(function(id){ return of(room, id); }), who = {};
    if (!inOne.length) return false;
    inOne.concat(Object.keys(room.submissions || {}), Object.keys(room.totals || {})).forEach(function(id){ who[id] = 1; });
    return Object.keys(who).length > 1;
  }
  // Who still needs a team, and which: the smaller one, in the order people
  // came, so every page works out the same. An empty team gets the newest.
  // As a round starts, whoever is offline sits it out, so a team with only
  // them in it is empty too. While the results are up nobody is moved: those
  // are still the teams that played.
  function need(room){
    var out = {}, k = count(room), n = [], list = ids(room);
    if (!k) return out;
    var smallest = function(sizes){ var t = 1; for (var i = 2; i <= k; i++) if (sizes[i] < sizes[t]) t = i; return t; };
    var zero = function(){ var z = []; for (var i = 0; i <= k; i++) z.push(0); return z; };
    n = zero();
    list.forEach(function(id){ n[of(room, id)]++; });
    list.forEach(function(id){
      if (of(room, id)) return;
      var t = smallest(n);
      out[id] = t; n[t]++;
    });
    if (room.status === "finished" || room.status === "scoreboard") return out;
    var here = room.status === "starting" ? list.filter(function(id){ return room.players[id].online !== false; }) : list, h = zero();
    var at = function(id){ return out[id] || of(room, id); };
    here.forEach(function(id){ h[at(id)]++; });
    // An empty team gets the newest of the largest one, as long as that one keeps somebody.
    all(k).forEach(function(t){
      if (h[t]) return;
      var big = 1; for (var i = 2; i <= k; i++) if (h[i] > h[big]) big = i;
      if (h[big] < 2) return;
      var from = here.filter(function(id){ return at(id) === big; }), who = from[from.length - 1];
      out[who] = t; h[big]--; h[t]++;
    });
    return out;
  }
  // Fresh, even teams: sizes as equal as can be, averages as close as can be.
  // Nobody has played yet: at random. Never the same teams twice running
  // while another fair way exists.
  function deal(room, rand){
    var rng = rand || Math.random, all = ids(room), n = all.length, acc = (room.session && room.session.acc) || {};
    if (n < 2) return {};
    if (n > 10 || count(room) > 2) return dealMany(room, rng);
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
  // Two to six teams, or more than ten people: every way can't be tried any
  // more (thirty people have a thousand million). So: many shuffles, each one
  // evened out by swapping two people wherever that brings the averages closer,
  // and one of the best is taken. Sizes differ by one at most.
  function dealMany(room, rng){
    var list = ids(room), n = list.length, k = Math.min(count(room) || 2, n), acc = (room.session && room.session.acc) || {};
    var known = list.map(function(id){ var a = acc[id]; return a && a.n > 0 ? a.s / a.n : null; }), seen = known.filter(function(x){ return x !== null; });
    var mid = seen.length ? avg(seen) : 0, est = known.map(function(x){ return x === null ? mid : x; });
    var shuffled = function(l){ l = l.slice(); for (var i = l.length - 1; i > 0; i--){ var j = Math.floor(rng() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; };
    var now = list.map(function(id){ return of(room, id); }), ways = [];
    for (var tryNo = 0; tryNo < 24; tryNo++){
      var order = shuffled(list.map(function(id, i){ return i; })), seat = [], sum = [], num = [], names = shuffled(KEYS.slice(0, k).map(function(x, i){ return i; }));
      for (var i = 0; i < k; i++){ sum.push(0); num.push(0); }
      order.forEach(function(p, i){ var t = names[i % k]; seat[p] = t; sum[t] += est[p]; num[t]++; });
      for (var pass = 0, better = seen.length > 0; better && pass < 40; pass++){
        better = false;
        for (var x = 0; x < n; x++) for (var y = x + 1; y < n; y++){
          var tx = seat[x], ty = seat[y], d = est[y] - est[x];
          if (tx === ty || !d) continue;
          // the gap between just these two teams, before and after
          if (Math.abs((sum[tx] + d) / num[tx] - (sum[ty] - d) / num[ty]) < Math.abs(sum[tx] / num[tx] - sum[ty] / num[ty]) - 1e-9){ sum[tx] += d; sum[ty] -= d; seat[x] = ty; seat[y] = tx; better = true; }
        }
      }
      var means = sum.map(function(v, i){ return v / num[i]; });
      ways.push({ seat: seat, gap: Math.max.apply(null, means) - Math.min.apply(null, means), same: samePeople(seat, now) });
    }
    var best = ways.reduce(function(a, w){ return Math.min(a, w.gap); }, Infinity), fair = ways.filter(function(w){ return w.gap <= best + 3; }), fresh = fair.filter(function(w){ return !w.same; });
    var from = fresh.length ? fresh : fair, pick = from[Math.floor(rng() * from.length)], out = {};
    list.forEach(function(id, i){ out[id] = pick.seat[i] + 1; });
    return out;
  }
  // The same people together as now, whatever their team is called?
  function samePeople(seat, now){
    var to = {}, back = {};
    return seat.every(function(t, i){ var w = now[i]; if (to[t] === undefined && back[w] === undefined){ to[t] = w; back[w] = t; } return to[t] === w && back[w] === t; });
  }
  // How many teams suit a room: about six in each. 11 to 14 two, 15 to 20 three, 21 to 26 four, 27 to 30 five.
  function suits(n){ return Math.max(2, Math.min(MOST, Math.round(n / 6 + 0.001))); }
  function avg(list){ return list.length ? list.reduce(function(a, b){ return a + b; }, 0) / list.length : null; }
  // A round's averages. entries: [{ playerId, pct, level }]: pct is what counts, level
  // (0 to 100, pct where there is none) how strong somebody is, for even teams.
  function roundOf(room, entries){
    var k = count(room), by = {}, out = {};
    all(k).forEach(function(t){ by[t] = []; });
    entries.forEach(function(e){
      var p = (room.players || {})[e.playerId], t = of(room, e.playerId);
      if (!t || !p || p.heldOut || (p.online === false && !(e.correct > 0))) return;
      by[t].push(e.pct || 0);
    });
    all(k).forEach(function(t){ out[KEYS[t - 1]] = avg(by[t]); });
    return out;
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
    if (!r || KEYS.filter(function(x){ return typeof r[x] === "number"; }).length < 2) return session;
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
  // More than two teams: every letter that has a number, the best one wins,
  // and nobody does when the best are level.
  function resultMany(r, k, extra){
    var out = { n: k, win: 0 }, best = -Infinity, tops = [];
    all(k).forEach(function(t){ var v = r[KEYS[t - 1]]; if (typeof v !== "number") return; out[KEYS[t - 1]] = v;
      if (v > best + 1e-9){ best = v; tops = [t]; } else if (Math.abs(v - best) <= 1e-9) tops.push(t); });
    if (tops.length === 1) out.win = tops[0];
    return Object.assign(out, extra || {});
  }
  // The teams in their places: [{ team, v, place }], level teams share one.
  function table(s){
    var l = [];
    KEYS.forEach(function(x, i){ if (s && typeof s[x] === "number") l.push({ team: i + 1, v: s[x] }); });
    l.sort(function(p, q){ return q.v - p.v || p.team - q.team; });
    l.forEach(function(r){ r.place = 1 + l.filter(function(o){ return o.v > r.v + 1e-9; }).length; });
    return l;
  }
  function tops(s){ return table(s).filter(function(r){ return r.place === 1; }).map(function(r){ return r.team; }); }
  // This round's score, or null: nothing to compare.
  function round(room){
    var t = room && room.session && room.session.teams, r = t && t.from === first(room) && t.r && t.r["r" + (room.round || 1)], k = count(room);
    return !on(room) || !r ? null : k > 2 ? resultMany(r, k) : result(r.a, r.b);
  }
  // The match so far: the average of its rounds.
  function match(room){
    var t = room && room.session && room.session.teams, k = count(room);
    if (!on(room) || !t || t.from !== first(room) || !t.r) return null;
    var list = Object.keys(t.r).map(function(k){ return t.r[k]; });
    if (!list.length) return null;
    if (k > 2){
      // a team that sat a round out is counted over the rounds it was in
      var m = {};
      all(k).forEach(function(n){ var x = KEYS[n - 1], had = list.filter(function(r){ return typeof r[x] === "number"; }); if (had.length) m[x] = avg(had.map(function(r){ return r[x]; })); });
      return resultMany(m, k, { rounds: list.length });
    }
    return result(avg(list.map(function(r){ return r.a; })), avg(list.map(function(r){ return r.b; })), { rounds: list.length });
  }
  // How the match ends. When nobody had anyone to run against, or the team
  // that won has gone, there is no winner: everybody ends it together.
  function final(room){
    var m = match(room);
    if (m && (!m.win || side(room, m.win).length)) return m;
    return live(room) || m ? { a: null, b: null, win: 0, rounds: 0, together: true } : null;
  }
  // Did this team win? Level at the top with others counts for each of them where there are more than two.
  function won(s, team){ return !!(s && team && (s.win ? s.win === team : s.n > 2 && !s.together && tops(s).indexOf(team) >= 0 && tops(s).length < table(s).length)); }
  // The same for a round whose points aren't added up yet: roundOf's averages, my team among the best, somebody to beat.
  function best(avgs, team){
    var l = KEYS.filter(function(x){ return typeof avgs[x] === "number"; }), v = avgs[KEYS[team - 1]];
    return !!team && l.length > 1 && typeof v === "number" && l.every(function(x){ return v >= avgs[x]; });
  }
  function whole(n){ return n.replace(/^100\.0+$/, "100"); }      // everything right is 100, also beside a 96.5
  // 88 and 84, or 88.3 and 87.9 where whole numbers would read as a draw.
  function shown(s){
    var a = Math.round(s.a), b = Math.round(s.b);
    if (a !== b || s.win === 0) return [String(a), String(b)];
    var d = Math.abs(s.a - s.b) >= .05 ? 1 : 2;
    return [s.a.toFixed(d), s.b.toFixed(d)].map(whole);
  }
  function nums(s){ return s.n > 2 ? shownMany(s) : shown(s).map(function(n){ return n + root.TPTeams.unit; }); }
  // One text per team, by its number less one; a decimal for all where two different ones would read alike.
  function shownMany(s){
    var l = table(s), clash = function(d){ return l.some(function(r, i){ return i && l[i - 1].place !== r.place && l[i - 1].v.toFixed(d) === r.v.toFixed(d); }); }, d = !clash(0) ? 0 : !clash(1) ? 1 : 2, out = [];
    l.forEach(function(r){ out[r.team - 1] = whole(r.v.toFixed(d)) + root.TPTeams.unit; });
    return out;
  }
  //__TM_PURE_END__

  function t(key, v){ return RRG.t(key, v); }
  var NAMES = ["tm.blue", "tm.gold", "tm.green", "tm.red", "tm.purple", "tm.pink"];
  function name(team){ return t(NAMES[team - 1] || NAMES[0]); }
  // v2.652.0: with more than two, colours alone are hard to tell apart for some, so each has a shape of its own too.
  function many(){ return count(H.room()) > 2; }
  function mark(team){ return '<i class="tm-mk tm-' + team + '" aria-hidden="true"></i>'; }
  function chip(team){ return team ? '<span class="tm-chip tm-' + team + '">' + (many() ? mark(team) : "") + escapeHTML(name(team)) + "</span>" : ""; }
  // Teams level at the top: "Blue team and Green team"
  function names(list){ return list.length < 2 ? name(list[0]) : list.length > 2 ? t("tm.teamsN", { n: list.length }) : t("tm.and", { a: name(list[0]), b: name(list[1]) }); }
  // The two teams' scores side by side, one bar each.
  function scoreHTML(s, mine){
    if (s.n > 2) return manyHTML(s, mine);
    var n = nums(s), full = root.TPTeams.unit === "%" ? 100 : Math.max(s.a, s.b, 1);
    return '<div class="tm-score">' + [1, 2].map(function(k){
      var v = k === 1 ? s.a : s.b;
      return '<div class="tm-row tm-' + k + (s.win === k ? " is-win" : "") + '"><span class="tm-name">' + escapeHTML(name(k)) +
        (mine === k ? ' <i class="tm-you">' + escapeHTML(t("tm.yours")) + "</i>" : "") + '</span><span class="tm-num">' + n[k - 1] + "</span>" +
        '<span class="tm-track"><i style="width:' + Math.max(0, Math.min(100, 100 * v / full)) + '%"></i></span></div>';
    }).join("") + "</div>";
  }
  function manyHTML(s, mine){
    var l = table(s), n = nums(s), full = root.TPTeams.unit === "%" ? 100 : Math.max(l[0].v, 1);
    return '<div class="tm-score tm-many">' + l.map(function(r){
      return '<div class="tm-row tm-' + r.team + (r.place === 1 ? " is-win" : "") + (mine === r.team ? " is-mine" : "") + '"><b class="tm-place">' + r.place + '</b><span class="tm-name">' + mark(r.team) + escapeHTML(name(r.team)) +
        (mine === r.team ? ' <i class="tm-you">' + escapeHTML(t("tm.yours")) + "</i>" : "") + '</span><span class="tm-num">' + n[r.team - 1] + "</span>" +
        '<span class="tm-track"><i style="width:' + Math.max(0, Math.min(100, 100 * r.v / full)) + '%"></i></span></div>';
    }).join("") + "</div>";
  }
  // The box between rounds: this round, and the match so far.
  function boxHTML(room, mine){
    var now = round(room), so = match(room), n = so && nums(so);
    if (now.n > 2) return scoreHTML(now, mine) + (so.rounds > 1 ? '<p class="tm-cap">' + escapeHTML(t("tm.matchSoFarMany")) + '</p><p class="tm-sofar">' +
      table(so).map(function(r){ return '<span class="tm-chip tm-' + r.team + '">' + mark(r.team) + escapeHTML(name(r.team)) + " <b>" + n[r.team - 1] + "</b></span>"; }).join("") + "</p>" : "");
    return scoreHTML(now, mine) + (so.rounds > 1 ? '<p class="tm-cap">' + escapeHTML(t("tm.matchSoFar", { blue: n[0], gold: n[1] })) + "</p>" : "");
  }
  // The line over a round's results. entries: as for roundOf.
  function roundLine(room, entries){
    var r = round(room), n = r && nums(r);
    if (r && r.n > 2){ var up = tops(r); return r.win ? t("tm.roundWinMany", { team: name(r.win), a: n[r.win - 1] }) : up.length === table(r).length ? t("tm.roundDraw", { a: n[up[0] - 1] }) : t("tm.roundShare", { team: names(up), a: n[up[0] - 1] }); }
    if (r) return r.win ? t("tm.roundWin", { team: name(r.win), a: n[r.win - 1], b: n[2 - r.win] }) : t("tm.roundDraw", { a: n[0] });
    // v2.248.0: only one team was there to the end: no winner, and no player named instead
    var so = roundOf(room, entries);
    var did = all(count(room)).filter(function(k){ return so[KEYS[k - 1]] !== null; });
    return !did.length ? t("tm.oneDraw") : t("tm.alone", { team: name(did[0]) });
  }
  function matchLine(tm){
    if (tm.n > 2 && !tm.win && !tm.together && tops(tm).length < table(tm).length) return t("tm.matchShare", { team: names(tops(tm)) });
    return tm.together ? t("tm.oneDraw") : tm.win ? t("tm.matchWin", { team: name(tm.win) }) : t("tm.matchDraw");
  }
  // Won, lost or level, the last word is the team's.
  function oneLine(tm, mine){
    if (tm.n > 2 && !tm.together && tops(tm).length < table(tm).length) return t(won(tm, mine) ? "tm.oneWin" : "tm.oneLose");
    return t(!tm.win ? "tm.oneDraw" : tm.win === mine ? "tm.oneWin" : "tm.oneLose");
  }
  // The podium's steps. rows: the players', each with its id. One winning team, or a
  // true draw with everybody on one step.
  // v2.248.0: a team that has gone leaves its step empty; the players don't get steps of their own.
  function podium(room, rows){
    var tm = final(room);
    if (!tm) return null;
    if (tm.n > 2) return podiumMany(room, rows, tm);
    var n = tm.together ? ["", ""] : nums(tm), of_ = function(k){ return rows.filter(function(r){ return of(room, r.id) === k; }); };
    var pts = function(k){ return t(root.TPTeams.unit ? "tm.avg" : "tm.avgPts", { n: n[k - 1] }); };
    var groups = tm.win ? [{ place: 1, rows: of_(tm.win), name: name(tm.win), total: pts(tm.win), team: tm.win },
        { place: 2, rows: of_(3 - tm.win), name: name(3 - tm.win), total: pts(3 - tm.win), team: 3 - tm.win }] :
      [{ place: 1, rows: of_(1).concat(of_(2)), name: t(tm.together ? "tm.together" : "tm.draw"), total: tm.together ? "" : pts(1), team: EVERYBODY }];
    return { groups: groups.filter(function(g){ return g.rows.length; }), teams: tm };
  }
  // Three to six: a step for each of the first three places. Level teams stand on
  // one step under both names; a team that has gone leaves its step empty. The
  // other teams are not on it: rest has them, for the line below.
  function podiumMany(room, rows, tm){
    var l = table(tm).filter(function(r){ return rows.some(function(x){ return of(room, x.id) === r.team; }); }), n = nums(tm), groups = [];
    if (tops(tm).length === table(tm).length) return { groups: [{ place: 1, rows: rows.filter(function(r){ return of(room, r.id); }), name: t("tm.draw"), total: t(root.TPTeams.unit ? "tm.avg" : "tm.avgPts", { n: n[l[0].team - 1] }), team: EVERYBODY }], teams: tm };
    l.forEach(function(r){
      if (r.place > 3) return;
      var g = groups.filter(function(x){ return x.place === r.place; })[0], us = rows.filter(function(x){ return of(room, x.id) === r.team; });
      if (g){ g.rows = g.rows.concat(us); g.both.push(r.team); g.name = names(g.both); g.team = EVERYBODY; }
      else groups.push({ place: r.place, rows: us, name: name(r.team), total: t(root.TPTeams.unit || root.innerWidth < 700 /* three cards beside one another on a phone: "points" took a line more in each, over the people on the steps */ ? "tm.avg" : "tm.avgPts", { n: n[r.team - 1] }), team: r.team, both: [r.team] });
    });
    return { groups: groups, teams: tm, rest: l.filter(function(r){ return r.place > 3; }).map(function(r){ return { place: r.place, team: r.team, name: name(r.team), num: n[r.team - 1] }; }) };
  }
  // The round's line in the chat, once, from whoever added it up.
  function chat(room){
    var r = round(room), n = r && nums(r);
    if (r && r.n > 2){ var up = tops(r); H.chat(["tm.chatManyDraw", "tm.chatMany1", "tm.chatMany2", "tm.chatMany3", "tm.chatMany4", "tm.chatMany5", "tm.chatMany6"][r.win], { round: room.round || 1, a: n[up[0] - 1] }); return; }
    if (r) H.chat(["tm.chatDraw", "tm.chatBlue", "tm.chatGold"][r.win], { round: room.round || 1, a: n[r.win === 2 ? 1 : 0], b: n[r.win === 2 ? 0 : 1] });
  }

  // ── The lobby, and the line during a match ── the page's own mpState, mpCanManage,
  // mpSetGameStatus and chatPushEventT, which both games have under these names. A page
  // without them ("What's that verse again?") hands its own over: TPTeams.page({ … }),
  // and calls TPTeams.wire() each time it has drawn its lobby.
  var H = { room: function(){ return typeof mpState !== "undefined" ? mpState.room : null; }, ref: function(){ return mpState.roomRef; }, me: function(){ return mpState.playerId; }, code: function(){ return mpState.roomCode; },
    active: function(){ return mpState.active; }, can: function(){ return mpCanManage(); }, say: function(w){ mpSetGameStatus(w); }, chat: function(k, p){ chatPushEventT(k, p); } };
  function page(o){ H = Object.assign({}, H, o); }
  function $(id){ return document.getElementById(id); }
  function failed(){ H.say(t("sd.changeSaveFailed")); }
  function note(text){ $("teamNote").textContent = text; }
  // Every page works out the same seats for people without a team, so it
  // doesn't matter which manager's page writes them.
  function seat(room){
    if (!H.ref() || !H.can() || room.status === "playing" || room.status === "closed") return;
    var who = need(room), updates = {};
    Object.keys(who).forEach(function(id){ updates["players/" + id + "/team"] = who[id]; });
    if (Object.keys(updates).length) H.ref().update(updates).catch(function(){});
  }
  var last = { code: "", team: 0 }, pressed = 0;   // my team as last drawn; when I last pressed for a change myself
  function paint(room, canManage){
    var box = $("lobbyTeams"), bar = $("teamBar"), yes = on(room), lobby = room.status === "lobby";
    box.checked = yes;   // v2.248.0: always the room's; see TPLobby.held
    box.disabled = !(canManage && lobby);
    seat(room);
    var mine = of(room, H.me()), few = Object.keys(room.players || {}).length < 2;
    var k = count(room), wide = !!root.TPBig && TPBig.big(room), offer = wide && !yes && lobby && canManage;
    bar.hidden = !(lobby && (yes || offer));
    paintMany(room, bar, k, wide, canManage && lobby, offer);
    if (bar.hidden) note("");   // "New teams…" is old news after a match
    if (!bar.hidden){
      $("teamMine").innerHTML = mine ? t("tm.youAre", { team: chip(mine) }) : "";
      $("teamSwitchBtn").hidden = few || !yes || k > 2;   // more than two: the button is at each team's name
      $("teamDealBtn").hidden = few || !canManage || !yes;
      var say = few ? t("tm.few") : "";
      if (say || $("teamNote").dataset.k === "few") note(say);
      $("teamNote").dataset.k = say ? "few" : "";
    }
    // During the match: whose side you're on, and the match so far.
    var line = $("teamLine"), h = line ? lineHTML(room, mine) : "";
    if (line){ line.hidden = !h; if (h && line.__html !== h){ line.__html = h; line.innerHTML = h; } }
    // v2.248.0: somebody else moved me (Even up, a host's move, an empty team
    // filled as a round starts): say so, wherever on the page I am.
    var was = last;
    last = { code: H.code(), team: mine };
    if (mine && was.code === H.code() && was.team && was.team !== mine && Date.now() - pressed > 4000)
      RRG.toast(t("tm.now", { team: name(mine) }));
  }
  function lineHTML(room, mine){
    if (!live(room) || !mine) return "";
    var so = match(room), n = so ? nums(so) : null, up = so && so.n > 2 ? table(so).filter(function(r){ return r.team === mine; })[0] : null;
    return t("tm.youAre", { team: chip(mine) }) + (so && so.n > 2 ? up ? " " + escapeHTML(t("tm.soFarMany", { a: n[mine - 1], x: up.place, k: table(so).length })) : "" : n ? " " + escapeHTML(t("tm.soFar", { a: n[mine - 1], b: n[2 - mine] })) : "");
  }
  // v2.652.0: what a room of many needs besides: how many teams (host, co-hosts), and
  // before there are any, one line that offers them. Built here, the same for both pages.
  function paintMany(room, bar, k, wide, manage, offer){
    var box = $("teamMany"), show = offer || (manage && k && (k > 2 || wide)), label = document.querySelector('label[for="lobbyTeams"] .lv3-set-label');
    // the switch says "Two teams" only while it makes two
    if (label){ var key = wide || k > 2 ? "tm.setMany" : "tm.set"; if (label.getAttribute("data-i18n") !== key){ label.setAttribute("data-i18n", key); label.textContent = t(key); } }
    bar.classList.toggle("is-offer", !!offer);
    if (!show){ if (box) box.hidden = true; return; }
    if (!box){ box = document.createElement("div"); box.id = "teamMany"; box.className = "tm-many-set"; bar.insertBefore(box, $("teamNote"));
      box.addEventListener("click", function(e){ var b = e.target.closest("[data-tm-n]"); if (b) choose(+b.getAttribute("data-tm-n")); }); }
    box.hidden = false;
    var n = ids(room).length, sug = suits(n), h;
    if (offer) h = '<span class="tm-offer">' + escapeHTML(t("tm.offer", { n: n })) + '</span><button type="button" class="primary" data-tm-n="' + sug + '">' + escapeHTML(t("tm.offerBtn", { n: sug })) + "</button>";
    else { h = '<span class="tm-count-t" id="teamCountT">' + escapeHTML(t("tm.howMany")) + '</span><span class="tp-seg tm-count" role="group" aria-labelledby="teamCountT">';
      // two can always be chosen: three left over from five teams could otherwise only play each alone (28 Dec 2026)
      for (var i = 2; i <= MOST; i++) h += '<button type="button"' + (i === k ? ' class="on"' : '') + ' data-tm-n="' + i + '" aria-pressed="' + (i === k) + '"' + (i > 2 && i * 2 > n && i !== k ? " disabled" : "") + ">" + i + "</button>";
      h += "</span>"; }
    if (box.__html !== h){ box.__html = h; var had = document.activeElement && box.contains(document.activeElement) ? document.activeElement.getAttribute("data-tm-n") : ""; box.innerHTML = h;
      if (had && !offer){ var again = box.querySelector('[data-tm-n="' + had + '"]'); if (again) again.focus({ preventScroll: true }); } }
  }
  // Teams on with k of them, everybody in one, as even as can be: one press.
  function choose(k){
    var room = H.room();
    if (!room || room.status !== "lobby" || !H.can() || !H.ref() || !(k >= 2 && k <= MOST) || (on(room) && count(room) === k)) return;
    var next = Object.assign({}, room, { teams: true, teamsN: k > 2 ? k : null }), dealt = deal(next), updates = { teams: true, teamsN: k > 2 ? k : null };
    Object.keys(dealt).forEach(function(id){ updates["players/" + id + "/team"] = dealt[id]; });
    pressed = Date.now();
    H.ref().update(updates).then(function(){ note(t("tm.dealt")); H.chat(k > 2 ? "tm.chatOnMany" : "tm.chatOn", k > 2 ? { n: k } : undefined); }).catch(function(){ failed(); $("lobbyTeams").checked = on(H.room()); });   // the switch said on when nothing had been saved
  }
  // The lobby's list. Two teams: one after the other, as before. More: a card for each,
  // with its name, how many are in it, and a button to go there.
  function list(room, players, row){
    if (count(room) < 3) return (on(room) ? players.slice().sort(function(a, b){ return (of(room, a.playerId) || 3) - (of(room, b.playerId) || 3); }) : players).map(row).join("");
    var mine = of(room, H.me()), lobby = room.status === "lobby", html = "";
    var order = all(count(room)); if (!lobby && mine) order = [mine].concat(order.filter(function(k){ return k !== mine; }));   // in a round the narrow list shows my own team first
    order.concat(0).forEach(function(k){
      var us = players.filter(function(p){ return of(room, p.playerId) === k; });
      if (!k){ html += us.map(row).join(""); return; }   // a team is on its way
      html += '<li class="tm-group tm-' + k + (k === mine ? " is-mine" : "") + '"><div class="tm-head">' + chip(k) + '<b class="tm-n">' + us.length + "</b>" +
        (k === mine ? '<i class="tm-you">' + escapeHTML(t("tm.yours")) + "</i>" : lobby && mine ? '<button type="button" class="small" data-tm-join="' + k + '" aria-label="' + escapeHTML(t("tm.joinThe", { team: name(k) })) + '">' + escapeHTML(t("tm.join")) + "</button>" : "") +
        '</div><ul class="tm-seats">' + us.map(row).join("") + "</ul></li>";
    });
    return html;
  }
  // The player menu's rows: "Move to the Gold team", one for each team that isn't theirs.
  function moves(room, id){ var at = of(room, id); return all(count(room)).filter(function(k){ return k !== at; }); }
  function moveHTML(room, id){
    return moves(room, id).map(function(k){ return '<button type="button" data-menu-action="moveTeam" data-team="' + k + '" class="tm-to">' + mark(k) + escapeHTML(t("tm.move", { team: name(k) })) + "</button>"; }).join("");
  }
  // want: the team the button named. Somebody else may have made the same move
  // since the menu opened; pressing "Move to the Gold team" then undid it (v2.248.0).
  function move(id, want){
    var room = H.room();
    if (!room || room.status !== "lobby" || !on(room) || !(id === H.me() || H.can())) return;
    var from = of(room, id), k = count(room), to = k > 2 ? want : from === 1 ? 2 : 1;
    if (!from || (k > 2 ? from === want || !(want >= 1 && want <= k) : from === want)) return;
    if (id === H.me()) pressed = Date.now();
    if (side(room, from).length < 2){
      // The last one there: with one person on the other side the two swap places,
      // or two friends could never change colours.
      var other = side(room, to);
      if (other.length === 1 && H.can()){
        var u = {}; u["players/" + id + "/team"] = to; u["players/" + other[0] + "/team"] = from;
        H.ref().update(u).catch(function(){}); note(""); return;
      }
      note(t("tm.last", { team: name(from) })); return;
    }
    note(""); H.ref().child("players/" + id + "/team").set(to).catch(failed);
  }
  function wire(){
    if (!$("lobbyTeams")) return;
    $("teamSwitchBtn").addEventListener("click", function(){ move(H.me()); });
    $("teamDealBtn").addEventListener("click", function(){
      var room = H.room();
      if (!room || room.status !== "lobby" || !H.can()) return;
      var dealt = deal(room), updates = {};
      Object.keys(dealt).forEach(function(id){ updates["players/" + id + "/team"] = dealt[id]; });
      if (!Object.keys(updates).length) return;
      H.ref().update(updates).then(function(){ note(t("tm.dealt")); }).catch(failed);
    });
    $("mpPlayerList").addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-tm-join]"); if (b){ e.stopPropagation(); move(H.me(), +b.getAttribute("data-tm-join")); } });
    $("lobbyTeams").addEventListener("change", function(){
      var yes = this.checked, room = H.room();
      if (!(H.active() && H.ref() && room && room.status === "lobby" && H.can())){ this.checked = on(room); return; }
      if (yes && root.TPBig && TPBig.big(room)){ choose(suits(ids(room).length)); return; }
      var updates = { teams: yes || null, teamsN: null };
      Object.keys(room.players || {}).forEach(function(id){ if (!yes) updates["players/" + id + "/team"] = null; });
      if (yes){ var who = need(Object.assign({}, room, { teams: true })); Object.keys(who).forEach(function(id){ updates["players/" + id + "/team"] = who[id]; }); }
      H.ref().update(updates).then(function(){ H.chat(yes ? "tm.chatOn" : "tm.chatOff"); }).catch(function(){ failed(); $("lobbyTeams").checked = on(H.room()); });
    });
  }
  root.TPTeams = { unit: "%", page: page, wire: wire, lineHTML: lineHTML, seat: seat, on: on, of: of, side: side, live: live, need: need, deal: deal, roundOf: roundOf, award: award,
    round: round, match: match, final: final, shown: shown, nums: nums, name: name, chip: chip, scoreHTML: scoreHTML, boxHTML: boxHTML,
    roundLine: roundLine, matchLine: matchLine, oneLine: oneLine, podium: podium, chat: chat, paint: paint, move: move,
    MOST: MOST, EVERYBODY: EVERYBODY, count: count, table: table, tops: tops, won: won, best: best, suits: suits, choose: choose, list: list, moves: moves, moveHTML: moveHTML, mark: mark, many: many };
  if (typeof document !== "undefined") wire();
})(typeof window !== "undefined" ? window : module.exports);
