/* where-score.js · what points look like in "What's that verse again?": the candle, the table, the rail beside one's best self, the
   podium. How they are counted: where-points.js. Who asks for them: where.js (alone), where-together.js (with friends).
   ─────────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "whats that verse again can be rewarded for speed", "maybe do points system. then we can also have achievements
   for it, and beating our own record". It stays in the old library: the clock is the candle one reads by. It stands still while
   there is something to read, then it burns down with the points.

   · After a verse everybody stands in the table's order, the first five and oneself, and how each face did beside it. At the end the
     games' own podium (podium3d.js, in the library: podium3d-library.js), and it ends on everybody together.
   · Alone, one's best round of the same choice goes along on the rail as "your best self", as in the races: ghost.js keeps it
     (users/<uid>/ghosts/wh/<choice>, a guest's on the device), c = points, m = how they grew verse by verse.
   TPScore.lamp .worth(n) .rows(list) .count(box) .rail(o) .card(t) .best(key) .keep(key, sums, ms, dress) .podium(host, o) .words */
(function(root){
"use strict";
if (!root.TPPoints || !root.TPWhere) return;
var K = TPWhere.kit, Q = root.TPPoints, esc = K.esc, $ = K.$, TOP5 = 5;
var S = {
  way:    { en: "How to play", ko: "방식" },
  calm:   { en: "Calm", ko: "차분하게" },
  pts:    { en: "Points", ko: "점수 모으기" },
  calmD:  { en: "No clock and no points. Take all the time you like.", ko: "시계도 점수도 없어요. 천천히 찾아보세요." },
  ptsD:   { en: "Up to {n} points a verse. Read in peace: they only fall once there's been time to read it.", ko: "한 구절에 {n}점까지. 읽을 시간이 지난 뒤에야 점수가 줄어드니 편하게 읽으세요." },
  worth:  { en: "{n} points if you find it now", ko: "지금 찾으면 {n}점" },
  reading:{ en: "Read in peace", ko: "편하게 읽으세요" },
  falling:{ en: "Find it while it burns", ko: "촛불이 꺼지기 전에 찾아요" },
  outNow: { en: "The candle is out", ko: "촛불이 꺼졌어요" },
  gain:   { en: "+{n}", ko: "+{n}" },
  pn:     { en: "{n} points", ko: "{n}점", one: "{n} point" },
  part:   { en: "The chapter was right", ko: "장은 맞혔어요" },
  row:    { en: "{n} in a row", ko: "{n}절 연속" },
  soFar:  { en: "Points so far", ko: "지금까지 점수" },
  every:  { en: "Everybody's points", ko: "모두의 점수" },
  ahead:  { en: "{n} points ahead of your best self!", ko: "최고의\u00a0나보다 {n}점 앞서요!", one: "{n} point ahead of your best self!" },
  behind: { en: "Your best self is {n} points ahead.", ko: "최고의\u00a0내가 {n}점 앞서요.", one: "Your best self is {n} point ahead." },
  level:  { en: "Side by side with your best self", ko: "최고의\u00a0나와 나란히!" },
  won:    { en: "You beat your best self!", ko: "최고의\u00a0나를 넘어섰어요!" },
  wonBy:  { en: "{n} points more than before", ko: "전보다 {n}점 더 모았어요", one: "{n} point more than before" },
  wonFast:{ en: "As many points as before, and quicker", ko: "점수는 같고 더 빨랐어요" },
  first:  { en: "Next time, your best self plays beside you", ko: "다음에는 최고의\u00a0나와 함께해요" },
  lost:   { en: "Your best self was ahead this time", ko: "이번에는 최고의\u00a0내가 앞섰어요" },
  lostBy: { en: "{n} more points and you're level.", ko: "{n}점만 더 모으면 나란해져요.", one: "{n} more point and you're level." },
  even:   { en: "Level with your best self!", ko: "최고의\u00a0나와 똑같아요!" }
};
function T(k, p){
  var row = S[k], s = row[K.ko() ? "ko" : "en"]; p = p || {};
  if (!K.ko() && row.one && Number(p.n) === 1) s = row.one;
  Object.keys(p).forEach(function(x){ s = s.split("{" + x + "}").join(p[x]); });
  return s;
}
function calm(){ return !!(root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }

/* ── The candle ── stands full while there is something to read, then goes down evenly. Its wax is one drawing that the browser
   makes smaller by itself; only the number is written, when it changes. o: { gone: ms on this screen so far, read, win, out() } */
var lit = null;
function lamp(box, o){
  dark(); if (!box) return;
  var from = performance.now() - o.gone, wait = o.read - o.gone;
  box.innerHTML = '<span class="wh-candle" aria-hidden="true"><i class="dish"></i><i class="wax"><u style="animation-duration:' + o.win + "ms;animation-delay:" + Math.round(wait) + 'ms"></u></i><i class="tip" style="animation-duration:' + o.win + "ms;animation-delay:" + Math.round(wait) + 'ms"><em></em></i></span><b></b><small></small>';
  box.hidden = false; box.setAttribute("role", "timer");
  var n = box.querySelector("b"), w = box.querySelector("small"), was = -1, st = "", me = lit = { t: 0, box: box }, tick = function(){
    if (lit !== me || !box.isConnected) return clearInterval(me.t);
    var ms = performance.now() - from, v = Q.worth(ms, o.read, o.win), s = ms < o.read ? "reading" : ms < o.read + o.win ? "falling" : "outNow", left = Math.ceil((o.read + o.win - ms) / 1000);
    if (v !== was){ was = v; n.textContent = v; box.setAttribute("aria-label", T("worth", { n: v })); }
    if (s !== st){ st = s; box.setAttribute("data-s", s); }
    if (w.textContent !== T(s)){ w.textContent = T(s); box.setAttribute("aria-label", T("worth", { n: v })); }      // the language can change while it burns
    if (s === "falling" && left <= 3 && left !== me.left){ me.left = left; K.sfx("tick"); }
    if (s === "outNow"){ dark(); if (o.out) o.out(); }
  };
  me.t = setInterval(tick, 120); tick();
}
function dark(){ if (lit){ clearInterval(lit.t); lit = null; } }
function gone(){ dark(); var b = $("whLamp"); if (b){ b.hidden = true; b.innerHTML = ""; } }

/* ── The table ── list: [{ id, place, player, me, sum, was, gain, row, st: "ok" | "no" | "" }] */
function rowHTML(x, i){
  return '<li class="recap-row wh-row' + (x.me ? " is-me" : "") + (x.gap ? " gap" : "") + '" style="--i:' + i + '" data-pid="' + esc(x.id) + '"><span class="recap-rank">' + x.place + '</span><span class="wh-face ' + (x.st || "") + '">' + avatarHTML(x.player) + (x.st ? "<em>" + (x.st === "ok" ? K.ic("check") : "·") + "</em>" : "") + '</span><span class="recap-mid"><span class="recap-name">' + RRG.nameHTML(x.player) + "</span>" + (x.row > 1 ? "<small>" + esc(T("row", { n: x.row })) + "</small>" : "") + "</span>" +
    '<span class="recap-gain">' + (x.gain ? esc(T("gain", { n: x.gain })) : "") + '</span><span class="recap-total" data-from="' + (x.was === undefined ? x.sum : x.was) + '" data-to="' + x.sum + '">' + (calm() || x.was === undefined ? x.sum : x.was) + "</span></li>";
}
// The first five, and oneself where one is further down.
function first(l, all){ var o = l.filter(function(x, i){ return all || i < TOP5 || x.me; }); o.forEach(function(x){ x.gap = false; }); if (o.length > TOP5 && !all && o[TOP5].place !== l[TOP5].place) o[TOP5].gap = true; return o; }
function rows(l){ return '<ol class="recap-board wh-table">' + l.map(rowHTML).join("") + "</ol>"; }
// The points of this verse fly in and are added: every number runs up once, all together.
function count(box, after){
  var l = [].slice.call(box.querySelectorAll("[data-to]")).filter(function(e){ return e.getAttribute("data-from") !== e.getAttribute("data-to"); }), t0 = performance.now() + (after || 0), MS = 700;
  if (!l.length || calm()){ l.forEach(function(e){ e.textContent = e.getAttribute("data-to"); }); return; }
  (function step(){ var k = Math.max(0, Math.min(1, (performance.now() - t0) / MS)), q = 1 - Math.pow(1 - k, 3); l.forEach(function(e){ var a = +e.getAttribute("data-from"), b = +e.getAttribute("data-to"), v = String(Math.round(a + (b - a) * q)); if (e.textContent !== v) e.textContent = v; }); if (k < 1 && box.isConnected) requestAnimationFrame(step); })();
}

/* ── Alone: the rail along the shelf ── o: { me, sum, best: the record or null, i: verses done, n } */
function store(){ return root.TPGhost && TPGhost.of ? TPGhost.of("wh") : null; }
function bestAt(rec, i){ var g = store(); if (!rec || !g || !i) return 0; var l = g.unpack(rec.m); return Math.round((l[Math.min(i, l.length) - 1] || 0) / 100); }
function face(p, c){ return '<span class="' + c + '">' + avatarHTML(p) + "</span>"; }
function rail(box, o){
  if (!box) return;
  var most = Q.most(o.n), b = bestAt(o.best, o.i), d = o.sum - b, at = function(n){ return Math.min(1, n / most).toFixed(4); };
  if (!box.firstChild) box.innerHTML = '<div class="wh-track" aria-hidden="true">' + (o.best ? face({ avatarId: o.best.a || o.me.avatarId, look: o.best.l || null }, "wh-self") : "") + face(o.me, "wh-meat") + '</div><p id="whRailSay" role="status"></p>';
  var m = box.querySelector(".wh-meat"), g = box.querySelector(".wh-self"); m.style.setProperty("--at", at(o.sum)); if (g) g.style.setProperty("--at", at(b));
  var say = '<b>' + esc(T("pn", { n: o.sum })) + "</b>" + (o.best && o.i ? " <span>" + esc(T(d > 0 ? "ahead" : d < 0 ? "behind" : "level", { n: Math.abs(d) })) + "</span>" : ""); if ($("whRailSay")._h !== say){ $("whRailSay")._h = say; $("whRailSay").innerHTML = say; }
}
function best(key){ var g = store(); return g ? g.best(key) : null; }
/* A whole round is done: sums, how the points grew; ms, all its times. What it was held against, for the card. */
function keep(key, sums, ms, me){
  var g = store(), was = g ? g.best(key) : null, sum = sums[sums.length - 1] || 0, rec = { c: sum, n: sums.length, ms: Math.max(1, Math.round(ms)), at: Date.now(), m: g ? g.pack(sums.map(function(x){ return x * 100; })) : "0" };
  if (me && me.avatarId) rec.a = me.avatarId; if (me && me.look && JSON.stringify(me.look).length < 400) rec.l = me.look;
  var fresh = !!g && sum > 0 && g.save(key, rec);
  return { was: was, now: me || {}, sum: sum, first: fresh && !was, won: fresh && !!was, by: was ? sum - was.c : 0, half: !!was && was.c * 2 >= was.n * Q.TOP };
}
function card(t){
  var l = t.first ? ["first", ""] : !t.was ? null : t.won ? ["won", t.by ? T("wonBy", { n: t.by }) : T("wonFast")] : t.by ? ["lost", T("lostBy", { n: -t.by })] : ["even", ""]; if (!l) return "";
  return '<div class="gh-card' + (t.won ? " gh-won" : t.first ? " gh-first" : "") + '"><span class="gh-pair" aria-hidden="true">' + (t.first ? face(t.now, "gh-then") : face({ avatarId: t.was.a, look: t.was.l }, "gh-then") + face(t.now, "gh-now")) + '</span><span class="gh-say"><b>' + esc(T(l[0])) + "</b>" + (l[1] ? "<span>" + esc(l[1]) + "</span>" : "") + "</span></div>";
}

/* ── The podium ── the games' own, in the library. o: { key, list: [{ id, place, player, me, sum }] by place, seats: ids, at: the server's time
   it began, now(), done() }. In the scene stand ten at most: the first three places, oneself, then the others by their seats; with more
   people every face stands under it. */
var pod = null, CREW = 10;
function podium(host, o){
  if (pod && pod.key === o.key && pod.host === host) return; stop();      // drawn anew, as when the language is switched: it goes on from where it was
  if (o.teams) return podiumTeams(host, o);
  var by = {}, tops = [], crew = []; o.list.forEach(function(x){ by[x.id] = x; }); [1, 2, 3].forEach(function(p){ var l = o.list.filter(function(x){ return x.place === p; }); if (l.length) tops.push({ place: p, rows: l }); });
  tops.forEach(function(g){ g.rows.forEach(function(x){ if (crew.length < CREW) crew.push(x.id); }); }); o.list.forEach(function(x){ if (x.me && crew.indexOf(x.id) < 0){ if (crew.length >= CREW) crew.pop(); crew.push(x.id); } });
  o.seats.forEach(function(id){ if (by[id] && crew.length < CREW && crew.indexOf(id) < 0) crew.push(id); });
  var into = function(l){ return l.filter(function(x){ return crew.indexOf(x.id) >= 0; }); }, groups = tops.map(function(g){ return { place: g.place, rows: into(g.rows) }; }).filter(function(g){ return g.rows.length; }), rest = into(o.list).filter(function(x){ return x.place > 3; }); if (rest.length) groups.push({ place: 4, rows: rest });
  var reveal = RRG.podiumAt(tops.map(function(g){ return g.place; })), plan = { rows: into(o.list), groups: groups, sched: { revealAt: reveal }, startAt: o.at };
  var me = pod = { key: o.key, t: 0, host: host };
  host.innerHTML = '<div class="recap-podium">' + [2, 1, 3].map(function(p){ var g = tops.filter(function(x){ return x.place === p; })[0]; return !g ? "" : '<div class="podium-block" data-place="' + p + '"><div class="podium-top"><span class="podium-avatars">' + g.rows.slice(0, 3).map(function(x){ return avatarHTML(x.player); }).join("") + '</span><span class="podium-names">' + g.rows.map(function(x){ return RRG.nameHTML(x.player); }).join(" &\u00a0") + '</span><span class="podium-total">' + esc(T("pn", { n: g.rows[0].sum })) + '</span></div><div class="podium-step"><span class="podium-place">' + p + "</span></div></div>"; }).join("") + "</div>" +
    '<p class="wh-one-line">' + esc(root.Podium3D ? Podium3D.text[K.ko() ? "ko" : "en"].one : "") + "</p>";
  play(host, o, me, plan, reveal, function(g){ return T("pn", { n: g.rows[0].sum }); });
}
/* The teams': each stands together on its step under its name, as in Fast & Victorious (teams.js: podium). A big team sends a few up, the rest cheer from below. */
function podiumTeams(host, o){
  var t = o.teams, caps = t.groups.length < 2 ? [10] : t.groups.length < 3 ? [5, 5] : [4, 3, 3], isMe = function(x){ return x.me; };
  var groups = t.groups.map(function(g, i){ return Object.assign({}, g, { rows: root.TPBig ? TPBig.few(g.rows, caps[i] || 3, null, isMe) : g.rows }); }), reveal = RRG.podiumAt(groups.map(function(g){ return g.place; })), shown = groups.reduce(function(l, g){ return l.concat(g.rows); }, []);
  var plan = { rows: shown, groups: groups, teams: t.teams, sched: { revealAt: reveal }, startAt: o.at }, me = pod = { key: o.key, t: 0, host: host };
  host.innerHTML = '<div class="recap-podium">' + [2, 1, 3].map(function(p){ var g = groups.filter(function(x){ return x.place === p; })[0]; return !g ? "" : '<div class="podium-block tm-pod tm-' + g.team + '" data-place="' + p + '"><div class="podium-top"><span class="podium-avatars">' + g.rows.map(function(x){ return avatarHTML(x.player); }).join("") + '</span><span class="podium-names">' + esc(g.name) + '</span><span class="podium-total">' + esc(g.total) + '</span></div><div class="podium-step"><span class="podium-place">' + p + "</span></div></div>"; }).join("") + "</div>" +
    '<p class="wh-one-line">' + esc(root.Podium3D ? Podium3D.text[K.ko() ? "ko" : "en"].one : "") + "</p>";
  play(host, o, me, plan, reveal, function(g){ return g.total; }, function(g){ return g.name; });
}
function play(host, o, me, plan, reveal, total, teamName){
  var over = function(){ if (me.over || pod !== me) return; me.over = true; clearInterval(me.t); [].forEach.call(host.querySelectorAll(".podium-block"), function(e){ e.classList.add("revealed"); }); host.classList.add("risen", "all"); o.done(); };
  var tick = function(){ if (pod !== me || !host.isConnected) return clearInterval(me.t); var e = o.now() - o.at; host.classList.add("risen"); Object.keys(reveal).forEach(function(p){ var b = host.querySelector('[data-place="' + p + '"].podium-block'); if (b && e >= reveal[p]) b.classList.add("revealed"); }); host.classList.toggle("all", e >= RRG.recapMs - 4000); if (e >= RRG.recapMs) over(); };
  me.t = setInterval(tick, 150); tick();
  if (calm()) setTimeout(over, 1500);
  RRG.showEnding(function(){ return host.isConnected && pod === me ? host.querySelector(".p3") || host : null; });
  if (root.Podium3D && o.now() - o.at < RRG.recapMs) Podium3D.recap(host, plan, { key: o.key, place: "library", seats: o.seats.map(function(id){ return { playerId: id }; }), me: o.me, now: o.now, total: total, teamName: teamName, sounds: true, onSkip: over });
}
function stop(){ if (!pod) return; clearInterval(pod.t); pod = null; if (root.Podium3D) Podium3D.close(); if (RRG.showEnding.stop) RRG.showEnding.stop(); }

root.TPScore = { T: T, words: S, lamp: lamp, dark: dark, gone: gone, first: first, rows: rows, count: count, rail: rail, best: best, bestAt: bestAt, keep: keep, card: card, podium: podium, stop: stop, playing: function(){ return !!pod && !pod.over; }, listen: function(){ var g = store(); if (g) g.listen(); } };
})(window);
