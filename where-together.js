/* where-together.js · "What's that verse again?" with friends, up to thirty (where.js is the game, study-room.js the room).
   ─────────────────────────────────────────────────────────────────────
   The owner, 27 Dec 2026: "allow it for friends to do together up to 10 as well", "allow cohosts as well", "allow customisation of
   the game of course". 28 Dec: "I hope we can make it more familiar to the other games because it's also lobby based. Let's allow
   users to see what they got wrong and right after they select, and if others also got it right or wrong". And from before:
   whatever people do together is to be united, "Let's not highlight star players".

   · The lobby is the games': seats with faces, code, invites, host menu, settings, chat, Start (their ids, so lobby.css, lobby.js
     and host-menu.js do the rest). The ✕ in a round goes back to it, and "Back to the round" from there, as in the games.
   · Everybody sees the same verse and has one pick. At once the book opens at the right place, with their own pick beside it, and
     every face shows who has found it and who hasn't, in the order of the seats, never best to worst. Who is still choosing sees
     that too, but never what somebody picked, and a line in the chat from somebody who knows the answer waits for them.
   · Nobody waits long: once everybody has answered, everybody presses Ready (ready.js, as after a round of the games). The host and
     co-hosts can go on at any time, and when half the room has answered, whoever has can too, twenty seconds later. Whoever's line
     is down or who stepped out to the lobby isn't waited for.
   · Everybody reads in the Bible they like. One begins with the host's choice, or, when that is in the other language, with one's own.
     An answer is judged on the device of whoever gives it, so it is the same for all.
   · Whoever comes late joins at the verse that is open. What each one learns goes into their own record (where-places.js), as alone.

   · With points, which is how a new room begins (the owner, 28 Dec 2026: "can be rewarded for speed"; where-points.js counts, where-score.js
     draws): after a pick one knows whether it was right and what the others did, but the book opens for everybody at once, when all
     have picked or the candle is out, so nobody reads the place off a friend's screen. Then the points, a short table, and at the
     end the games' podium. The calm way, without any of it, is one press away for the host.
   · Bots (the owner, 28 Dec 2026: "Allow bots in single player and multiplayer", "Assume bots are for every game"): where-bots.js says what
     each picks and when, the same on every device, and the first person in the order of the seats hands it in. Once every person has
     picked, the bots are done a moment later, each with the time it would have had. They fill a room up to ten, stand on the podium
     and in the table like anyone, and count for nothing that is about people: shells, "together you found", waiting, Ready, hosting.
     Alone with bots it is the same round, in this page's own memory (TPStudy.alone, alone.js): no code, no chat, none of the 100
     places; one's best self goes along as ever, and the way back is the set-up, with the same bots.
   · Teams (the owner, 28 Dec 2026: "Teams in Whats that verse again"), the games' own (teams.js, big-room.js): the same switch, names,
     colours, two teams or up to six in a full room, and a player may change. A team's score is the average of its people, verse by
     verse: points with the candle, how many found it without. Whoever moves the room on writes it beside the verse (run/tm), so it is
     the same everywhere and stays when somebody goes. While there are teams nobody has a place or points of their own that others
     see, a face says who found it and never who didn't, and the podium is the teams'. Whoever comes late joins the smaller team.
   · Up to thirty ("sometimes have department games with 20+ people"). So that thirty pages don't all ask the server at the same moment,
     they take turns (TURN_MS): the first seat moves the room on, the next one only if it didn't.

     rooms/CODE/play = { set: { c1, v1, c2, v2, n, lv, tr }, run: { id, k: "5:9,6:2", at, i, open, over, w: "pts", q: the settings it began with,
                          t: { i: sent out }, o: { i: opened } }, a: { i: { player: "5:9+" } } }     with points { v: "5:9+", ms, t, at } (where-points.js)
     An answer: the place, with + when it is right; "7" a wrong chapter; "-" not sure; "!" the candle went out. at: when the opening is over, open: when the
     answers were, over: when the round ended (the server's time). In a seat: rd = Ready (ready.js), out = the run they stepped out
     of. rooms/CODE/chat as in the games; v on a line = its sender knew the answer to that verse. */
(function(root){
"use strict";
if (!root.TPStudy || !root.TPWhere || !root.TPScore || !root.TPTeams || !document.getElementById("stageMain")) return;
var K = TPWhere.kit, wh = TPWhere.state, P = root.TPPlaces, B = root.TPWhereBots, Q = root.TPPoints, X = root.TPScore, TM = root.TPTeams, $ = K.$, esc = K.esc, SLOW_MS = 20000, SETTLE_MS = 700, OPEN_MS = 3800, END_MS = 4200, MAX = TPSeat.ROOMS.where.most, TURN_MS = 150, SOON_MS = 900, TABLE_MS = 2400, WIDE = 1100;
var S = {
  title:    { en: "Study lobby", ko: "공부 로비" },
  sets:     { en: "Settings", ko: "설정" },
  stHost:   { en: "Press Start when everyone is here.", ko: "모두 모이면 시작을 누르세요." },
  stAlone:  { en: "Send your friends the code, add a bot, or start on your own.", ko: "친구에게 코드를 보내거나, 봇을 추가하거나, 혼자 시작해 보세요." },
  stWait:   { en: "{name} starts when everyone is here.", ko: "모두 모이면 {name}님이 시작해요." },
  stOn:     { en: "Your friends are looking for a verse.", ko: "친구들이 지금 말씀을 찾고 있어요." },
  line:     { en: "{n} verses, {l}", ko: "{n}절, {l}" },
  done:     { en: "Done", ko: "완료" },
  verSub:   { en: "Everyone can read in their own", ko: "번역본은 각자 바꿀 수 있어요" },
  yours:    { en: "Your version", ko: "내 번역본" },
  out:      { en: "Back to the lobby", ko: "로비로 돌아가기" },
  unsure:   { en: "Not sure", ko: "모르겠어요" },
  chOn:     { en: "It's {n} chapters further on.", ko: "{n}개 장 뒤에 있어요." }, chNext: { en: "It's in the very next chapter!", ko: "바로 다음 장에 있어요!" },
  chBack:   { en: "It's {n} chapters earlier.", ko: "{n}개 장 앞에 있어요." }, chPrev: { en: "It's in the chapter right before!", ko: "바로 앞 장에 있어요!" },
  vOn:      { en: "You found the chapter! It's {n} verses further on.", ko: "장은 찾았어요! {n}개 구절 뒤에 있어요." }, vNext: { en: "So close! It's the very next verse.", ko: "아까워요! 바로 다음 구절이에요." },
  vBack:    { en: "You found the chapter! It's {n} verses earlier.", ko: "장은 찾았어요! {n}개 구절 앞에 있어요." }, vPrev: { en: "So close! It's the verse right before.", ko: "아까워요! 바로 앞 구절이에요." },
  sureNo:   { en: "Not sure is fine. Now you know it.", ko: "몰라도 괜찮아요. 이제 알게 됐어요." },
  ok:       { en: "found it", ko: "찾았어요" },
  no:       { en: "not this time", ko: "이번엔 아쉬워요" },
  look:     { en: "looking", ko: "찾는 중" },
  none:     { en: "no answer", ko: "답이 없어요" },
  soFar0:   { en: "Everybody is looking.", ko: "모두 찾고 있어요." },
  soFar:    { en: "{n} of {t} have answered.", ko: "{t}명 중 {n}명이 골랐어요." },
  all:      { en: "Everybody found it!", ko: "모두 찾았어요!" },
  some:     { en: "{n} of you found it!", ko: "{n}명이 찾았어요!", one: "One of you found it!" },
  zero:     { en: "Now you all know it.", ko: "이제 모두 알게 됐어요." },
  wait1:    { en: "Waiting for {name}.", ko: "{name}님을 기다리고 있어요." },
  waitN:    { en: "Waiting for {n} friends.", ko: "친구 {n}명을 기다리고 있어요." },
  goOn:     { en: "Go on without waiting", ko: "기다리지 않고 넘어가기" },
  countNext:{ en: "{n} of {total} ready for the next verse.", ko: "다음 구절 준비 완료: {total}명 중 {n}명" },
  countEnd: { en: "{n} of {total} ready to see how it went.", ko: "결과 볼 준비 완료: {total}명 중 {n}명" },
  goNext:   { en: "Here comes the next verse!", ko: "다음 구절로 갑니다!" },
  goEnd:    { en: "Let's see how it went!", ko: "결과를 볼까요?" },
  oneNext:  { en: "The next verse comes when you're ready.", ko: "준비되면 바로 다음 구절로 가요." },
  oneEnd:   { en: "The results come when you're ready.", ko: "준비되면 바로 결과를 보여 줘요." },
  toNext:   { en: "Next verse", ko: "다음 구절" },
  toEnd:    { en: "See how it went", ko: "결과 보기" },
  sumAll:   { en: "Together you found|every verse!", ko: "함께 모든 구절을|찾았어요!" },
  sum:      { en: "Together you found|{n} of {t}!", ko: "함께 {t}절 중|{n}절을 찾았어요!" },
  sum0:     { en: "{t} verses,|looked up together", ko: "함께 {t}절을|살펴봤어요" },
  endSub:   { en: "What one of you finds, you all have.", ko: "한 사람이 찾으면 모두가 찾은 거예요." },
  own:      { en: "You found {n} verses yourself.", ko: "{n}절은 내가 찾았어요.", one: "You found {n} verse yourself." },
  rowOk:    { en: "You found it", ko: "찾았어요" },
  rowPick:  { en: "You picked {r}", ko: "{r}{eul} 골랐어요" },
  rowPass:  { en: "You weren't sure", ko: "잘 몰랐어요" },
  rowNone:  { en: "You didn't answer", ko: "답하지 않았어요" },
  rowAll:   { en: "{n} of {t} found it", ko: "{t}명 중 {n}명이 찾았어요" },
  held:     { en: "{n} messages wait here until you've picked.", ko: "메시지 {n}개는 답을 고르면 보여요.", one: "A message waits here until you've picked." },
  shutH:    { en: "The book is still closed", ko: "책이 아직 닫혀 있어요" },
  shut:     { en: "It opens for everyone at once, when all have picked or the candle is out.", ko: "모두 고르거나 촛불이 꺼지면 다 함께 펼쳐요." },
  notThere: { en: "Not there this time", ko: "이번에는 거기가 아니에요" },
  passed:   { en: "Not sure is fine", ko: "몰라도 괜찮아요" },
  late:     { en: "The candle went out", ko: "촛불이 꺼졌어요" },
  place:    { en: "{p}, {n} points", ko: "{p}위, {n}점", one: "{p}, {n} point" },
  tmPts:    { en: "This verse, points on average", ko: "이번 구절 평균 점수" },
  tmPct:    { en: "This verse, how many found it", ko: "이번 구절을 찾은 비율" },
  has:      { en: "has picked", ko: "골랐어요" },
  tmLose:   { en: "We looked for it together. We are one!", ko: "함께 찾았어요. 우리는 하나!" },
  sent:     { en: "Invites sent.", ko: "초대를 보냈어요." },
  failed:   { en: "That didn't go through. Try once more.", ko: "전해지지 않았어요. 다시 한 번 해 주세요." }
};
function T(k, p){
  var row = S[k], s = row[K.ko() ? "ko" : "en"]; p = p || {};
  if (!K.ko() && row.one && Number(p.n) === 1) s = row.one;
  Object.keys(p).forEach(function(x){ s = s.split("{" + x + "}").join(p[x]); });
  return s;
}
// my own part of the verse that is open: what I have picked so far
var my = { key: "", step: "", ch: 0, at: 0, born: 0, base: 0 }, last = "", timer = 0, openTr = "", told = {}, film = "";
function room(){ return TPStudy.room(); }
function me(){ return TPStudy.me(); }
function may(){ return TPStudy.manages(); }
function play(){ var r = room(); return (r && r.play) || {}; }
function set(){ return play().set || {}; }
function run(){ var x = play().run; return x && x.id && typeof x.k === "string" ? x : null; }
function keys(x){ return x.k.split(",").filter(P.isKey); }
function played(x){ return keys(x).slice(0, x.i + (x.open ? 1 : 0)); }        // a round can be ended before its last verse
function players(){ return (room() || {}).players || {}; }
function seats(){ var p = players(); return Object.keys(p).filter(function(id){ return p[id] && p[id].name; }).sort(function(a, b){ return (p[a].joinedAt || 0) - (p[b].joinedAt || 0) || (a < b ? -1 : 1); }); }   // the order never changes, whoever hosts
function away(x, id){ var p = players()[id] || {}; return p.out === x.id; }     // stepped out to the lobby
function here(x){ return seats().filter(function(id){ return players()[id].online !== false && !away(x, id); }); }
function bot(id){ return !!(players()[id] || {}).isBot; }
function folk(ids){ return ids.filter(function(id){ return !bot(id); }); }      // people only
function solo(){ return TPStudy.isAlone(); }
function mineOut(){ var x = run(); return !!x && !x.over && away(x, me()); }
function raw(i){ return ((play().a || {})[i]) || {}; }
function word(v){ return v && typeof v === "object" ? String(v.v || "") : String(v || ""); }
function ans(i){ var o = {}, r = raw(i); Object.keys(r).forEach(function(id){ var w = word(r[id]); if (w) o[id] = w; }); return o; }
function pts(x){ return !!x && x.w === "pts" && !!x.t; }
function q(){ var x = run(); return x && !x.over && x.q || set(); }      // what the round that is on began with, whatever a host turns meanwhile
function sums(x, ids){ return Q.board(x, function(i, id){ return raw(i)[id]; }, ids, (x.q || set()).lv, x.q ? x.q.lv === "easy" || x.q.c1 === x.q.c2 : given()); }
/* ── Teams ── the room as teams.js reads one: a verse is its round, and the round of verses its match. */
var strong = {}, strongOf = "";      // how everybody did in the last round, for even teams
function teamRoom(){
  var r = room(), x = run(); if (!r) return null;
  var o = Object.assign({}, r, { status: !x ? "lobby" : x.over ? "finished" : "scoreboard", round: x ? x.i + 1 : 1, matchRound: x ? x.i + 1 : 1, session: { acc: strong } });
  TM.unit = (x ? pts(x) : set().w === "pts") ? "" : "%"; if (!x) return o;
  var v = {}, said = {}; keys(x).forEach(function(k, i){ if (x.tm && x.tm[i]) v["r" + (i + 1)] = x.tm[i]; Object.keys(raw(i)).forEach(function(id){ said[id] = 1; }); });
  o.submissions = said; if (Object.keys(v).length) o.session.teams = { from: 1, r: v }; return o;
}
function united(){ return !solo() && TM.live(teamRoom()); }
function sideOf(id){ return TM.of(room(), id); }
// Everybody's part in this verse: who answered, and who was there for it and didn't.
function parts(x){
  var said = ans(x.i), ids = seats().filter(function(id){ return said[id] || (players()[id].online !== false && !away(x, id) && (players()[id].joinedAt || 0) <= (x.t || {})[x.i]); }), b = pts(x) ? sums(x, ids) : null;
  return ids.map(function(id){ var v = b ? b[id].gain : right(said[id]) ? 100 : 0; return { playerId: id, pct: v, correct: v }; });
}
function averages(x){ if (!united()) return null; var now = TPStudy.now(), o = Object.assign({}, x, { open: now, o: Object.assign({}, x.o) }); o.o[x.i] = now; var a = TM.roundOf(teamRoom(), parts(o)); return Object.keys(a).filter(function(k){ return typeof a[k] === "number"; }).length > 1 ? a : null; }
function learn(x){ if (!x || strongOf === x.id) return; strongOf = x.id; played(x).forEach(function(k, i){ var y = Object.assign({}, x, { i: i, open: 1, over: 0 }), l = seats().filter(function(id){ return raw(i)[id]; }), b = pts(x) ? sums(y, l) : null; l.forEach(function(id){ var a = strong[id] || { s: 0, n: 0 }; strong[id] = { s: a.s + (b ? b[id].gain : right(ans(i)[id]) ? 100 : 0), n: a.n + 1 }; }); }); }
TM.page({ room: teamRoom, ref: function(){ return TPStudy.ref(); }, me: me, code: function(){ return TPStudy.code(); }, active: function(){ return !!room(); }, can: may, say: function(w){ status(w); }, chat: function(k, p){ say(k, p); } });
function turn(){ var x = run(), i = x ? folk(here(x)).indexOf(me()) : 0; return (i < 0 ? 8 : i) * TURN_MS; }
function right(v){ return /\+$/.test(v || ""); }
function plain(v){ return String(v || "").replace("+", ""); }
function name(id){ return (players()[id] || {}).name || RRG.t("shell.player"); }
function write(up){ return TPStudy.write(up).catch(function(){ status(T("failed")); }); }
function given(){ return q().lv === "easy" || q().c1 === q().c2; }
function chaptersOf(){ var o = []; for (var c = +q().c1; c <= +q().c2; c++) o.push(c); return o; }
function put(e, h){ if (e && e._h !== h){ e._h = h; e.innerHTML = h; return true; } return false; }      // written only when it says something new: nobody's tap makes the others' page blink
// The few words of the hard way: the same run for everybody who reads this version.
function part(x, k){ var n = 0, s = x.id + k; for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 9973; return P.part(k, Object.keys(wh.text), function(y){ return wh.text[y]; }, function(){ return n / 9973; }, wh.tr === "korean"); }
function item(x){ var k = keys(x)[x.i], a = { k: k }; if (q().lv === "tough"){ var p = part(x, k); a.say1 = p.say; a.run = p.run; } return a; }

// ── What came from the room ──
function changed(){
  if (!wh.chs) return;
  var s = set(), x = run();
  if (s.tr && !openTr && wh.tr !== s.tr && !wh.mineTr && (TPStudy.isHost() || (s.tr === "korean") === K.ko())){ openTr = s.tr; return K.load(s.tr).then(function(){ wh.tr = s.tr; openTr = ""; draw(true); }, function(){ openTr = ""; draw(); }); }
  if (wh.wantTr && wh.wantTr !== wh.tr){ var w = wh.wantTr; wh.wantTr = ""; K.load(w).then(function(){ wh.tr = w; draw(true); }, function(){}); }
  if (x && TM.on(room())) TM.seat(teamRoom());      // somebody who comes in the middle of a round has a team at once
  draw(); if (!room()) return; opened(x); step(x); beat(); bots(x);
}
/* who can come in, and what strangers may say to each other (open-lobby.js) */
function opened(x){ if (!solo()) TPOpen.room({ room: room(), code: TPStudy.code(), ref: TPStudy.ref(), me: me(), game: "written", most: MAX, going: !!(x && !x.over), box: function(){ return document.querySelector("#lobbyPanel .wh-teams"); } }); }
/* ── The bots' picks ── */
var botT = 0, rested = { k: "", at: 0 }, picks = {};
function botPick(x, id){
  var key = x.id + ":" + x.i + ":" + id; if (picks[key]) return picks[key];
  var k = keys(x)[x.i], lv = q().lv, t = Q.tag(wh.tr), a = item(x), w = Q.words(k, t), g = given(); if (lv === "tough") w = Math.min(t === "k" ? 6 : 9, w);
  if (Object.keys(picks).length > 400) picks = {};
  return picks[key] = B.answer(k, { who: players()[id].difficulty, key: x.id + id, i: x.i, lv: lv, given: g, chs: chaptersOf(), count: K.count, words: w, tag: t, all: [k].concat(K.twins(a)), end: pts(x) ? Q.read(k, t, lv) + Q.win(lv) : 0,
    alike: function(){ var me1 = wh.text[k]; return Object.keys(wh.text).filter(function(y){ return y !== k; }).map(function(y){ return [P.like(wh.text[y], me1), y]; }).filter(function(y){ return y[0] >= .34; }).sort(function(y, z){ return z[0] - y[0]; }).slice(0, 4).map(function(y){ return y[1]; }); } });
}
function bots(x){
  clearTimeout(botT); if (!x || x.over || x.open) return;
  var said = ans(x.i), l = seats().filter(function(id){ return bot(id) && !said[id]; }), us1 = folk(here(x)); if (!l.length) return;
  var key = x.id + ":" + x.i, t0 = (x.t || {})[x.i] || x.at || TPStudy.now(), now = TPStudy.now(), all = us1.length && us1.every(function(id){ return said[id]; }), up = {}, next1 = Infinity, done = seats().filter(function(id){ return bot(id) && said[id]; }).length;
  if (!all) rested = { k: "", at: 0 }; else if (rested.k !== key) rested = { k: key, at: now, n: done };
  l.map(function(id){ return { id: id, a: botPick(x, id) }; }).sort(function(a, b){ return a.a.ms - b.a.ms; }).forEach(function(y, n){
    var at = t0 + y.a.ms + turn() * 4; if (all) at = Math.min(at, rested.at + 400 + (n + done - rested.n) * Math.min(350, 2400 / (l.length + done - rested.n)) + turn() * 4);
    if (at <= now) up["play/a/" + x.i + "/" + y.id] = pts(x) ? { v: y.a.v, ms: y.a.ms, t: Q.tag(wh.tr), at: firebase.database.ServerValue.TIMESTAMP } : y.a.v; else next1 = Math.min(next1, at - now);
  });
  if (Object.keys(up).length) write(up);
  if (next1 < Infinity) botT = setTimeout(function(){ if (room()) bots(run()); }, Math.max(40, next1));
}
// Who moves it on: whoever sees that it is due; the server lets only the first one through.
function step(x){
  clearTimeout(timer);
  if (!x || x.over || x.open) return;
  var ids = here(x), a = ans(x.i);
  if (ids.length && ids.every(function(id){ return a[id]; })) timer = setTimeout(function(){ open(x); }, SETTLE_MS + turn());
  else if (pts(x)) timer = setTimeout(function(){ open(x); }, Math.max(0, x.t[x.i] + Q.limit(keys(x)[x.i], q().lv) - TPStudy.now()) + turn());      // a page that sleeps holds nobody up
  else if (a[me()]) timer = setTimeout(function(){ if (run()) draw(); }, 1000);        // half the room and twenty seconds: then a button comes
}
function move(x, fn){ var ref = TPStudy.ref(); if (!ref) return Promise.resolve(); return ref.child("play/run").transaction(function(c){ if (!c) return c; return c.id === x.id && c.i === x.i && !!c.open === !!x.open && !!c.over === !!x.over ? fn(c) : undefined; }, undefined, false).catch(function(){}); }
function open(x){ var tm = averages(x); return move(x, function(c){ c.open = TPStudy.now(); if (tm){ c.tm = c.tm || {}; c.tm[c.i] = tm; } if (c.w === "pts"){ c.o = c.o || {}; c.o[c.i] = c.open; } return c; }); }
function next(x){ return move(x, function(c){ if (c.i + 1 >= keys(c).length) c.over = TPStudy.now(); else { c.i++; c.open = 0; c.t = c.t || {}; c.t[c.i] = TPStudy.now() + (c.w === "pts" ? SOON_MS : 0); } return c; }); }
function toLobby(x){ return move(x, function(){ return null; }); }
function endNow(x){ return move(x, function(c){ if (!played(c).length) return null; c.over = TPStudy.now(); return c; }); }

function fresh(s){      // a new round's own part of the room, or null
  var l = P.round(K.pool(s), {}, K.today(), function(k){ return wh.text[k]; }, {}, Math.random, s.n);
  if (!l.length) return null;
  var at = TPStudy.now() + OPEN_MS, r = { id: Date.now().toString(36), k: l.join(","), at: at, i: 0, open: 0, q: { c1: +s.c1, c2: +s.c2, lv: s.lv }, t: { 0: at } };
  if (s.w === "pts") r.w = "pts";
  return r;
}
function begin(){ var r = fresh(set()); if (!r) return; K.sfx("confirm"); write({ "play/run": r, "play/a": null }); }

/* Ready, after every verse and at the end: the games' own bar (ready.js). It asks for a room with a round, so it gets one. */
function readyRoom(){
  var x = wh.room && room() ? run() : null; if (!x || (!x.over && !x.open) || (away(x, me()) && !x.over)) return null;
  var pl = {}, r = room(); Object.keys(r.players || {}).forEach(function(id){ if (id === me() || x.over || !away(x, id)) pl[id] = r.players[id]; });
  return { status: x.over ? "finished" : "scoreboard", round: parseInt(x.id, 36) * 16 + (x.over ? 15 : x.i), beatEndsAt: x.over || x.open, hostId: r.hostId, players: pl };
}
function beat(){
  if (!root.TPReady || !$("rdBar")) return;
  var r = readyRoom(), x = r && run(), due = TPReady.tick(r);
  if (!r) return;
  var end = x.i + 1 >= keys(x).length, k = end ? "toEnd" : "toNext";
  if ($("whNextBtn").textContent !== T(k)) $("whNextBtn").textContent = T(k);
  $("whAgainBtn").classList.toggle("hidden", !(x.over && may()));
  if (TPStudy.now() >= due + turn()){ if (x.over) toLobby(x); else next(x); }
}
if (root.TPReady && $("rdBar")){
  TPReady.setup({ room: readyRoom, ref: function(){ return TPStudy.ref(); }, me: me, now: function(){ return TPStudy.now(); }, manage: may, face: function(p){ return avatarHTML(p); }, alone: solo,
    final: function(r){ return r.status === "finished"; }, hold: function(r, now){ var x = run(); return r.status === "finished" && now < r.beatEndsAt + (podiumOf(x) && !seenOut(x) ? RRG.recapMs : END_MS) && !(podiumOf(x) && seenOut(x)); },
    t: function(k, p){ var x = run(), end = x && x.i + 1 >= keys(x).length, m = { "rd.countNext": end ? "countEnd" : "countNext", "rd.goNext": end ? "goEnd" : "goNext", "rd.aloneNext": end ? "oneEnd" : "oneNext" }[k]; return m ? T(m, p) : ""; } });
  $("whNextBtn").addEventListener("click", function(){ var x = run(); if (x && x.open && !x.over){ K.sfx("tap"); next(x); } });
  $("whLobbyBtn").addEventListener("click", function(){ var x = run(); if (x && x.over){ K.sfx("tap"); if (solo()) TPStudy.leave(); else toLobby(x); } });
  $("whAgainBtn").addEventListener("click", function(){ var x = run(); if (x && x.over && may()) begin(); });
  setInterval(beat, 400);
}

// ── Drawing ──
function draw(again){
  if (!room() || !wh.chs) return;
  var x = run(), was = last, out = mineOut();
  if (solo() && (!x || out)) return TPStudy.leave();
  // the next verse comes to everybody at the same moment: whoever hears of it sooner waits for it
  if (pts(x) && !x.over && !x.open && !out && x.i && TPStudy.now() < x.t[x.i] - 20){ clearTimeout(soon); soon = setTimeout(function(){ draw(); }, x.t[x.i] - TPStudy.now()); if (wh.view === "round") return; }
  if (!x || x.over || out || x.open) X.gone(); if (!x || !x.over) X.stop();
  last = !x || out ? "lobby" : x.id + (x.over ? "|over" : "|" + x.i + (x.open ? "o" : ""));
  var whole = again || was !== last; lines();
  if (!x || out) return lobby(whole);
  if (x.over) return over(x, whole);
  if (x.at && TPStudy.now() < x.at - 200){ if (film !== x.id || wh.view !== "count"){ film = x.id; K.film({ title: K.nameLines(), crew: here(x).map(function(id){ return players()[id]; }), till: x.at - TPStudy.now(), then: function(){ draw(true); } }); } return; }
  if (was !== last && !x.open && was && was !== "lobby") K.sfx("flick");
  book(x, whole);
}
function setLine(){ var s = set(); return K.T("bookCh", { n: s.c1 === s.c2 ? (s.v1 === 1 && s.v2 === K.count(s.c2) ? s.c1 : s.c1 + ":" + s.v1 + "–" + s.v2) : s.v1 === 1 && s.v2 === K.count(s.c2) ? s.c1 + "–" + s.c2 : s.c1 + ":" + s.v1 + "–" + s.c2 + ":" + s.v2 }); }

/* ── The lobby ── the games' own (stamp.html), with what this game asks for in its settings. */
var soon = 0, note = "", noteT = 0, editing = false, setsAre = "";
function status(words){ note = words; clearTimeout(noteT); if (words) noteT = setTimeout(function(){ note = ""; line(); }, 5000); line(); }
function line(){
  var e = $("mpGameStatus"); if (!e || !room()) return;
  var x = run(), on = x && !x.over, n = seats().length;
  e.textContent = note || T(on ? "stOn" : may() ? (n > 1 ? "stHost" : "stAlone") : "stWait", { name: name(room().hostId) }); e.setAttribute("data-kind", !on && may() && n > 1 ? "ready" : "waiting");
}
function set1(icon, label, inner, sub){ return '<div class="lv3-set wide"><span class="lv3-set-ic lv3-ic-' + icon + '" aria-hidden="true"></span><div class="lv3-set-main"><span class="lv3-set-label" id="' + label[0] + 'L">' + esc(label[1]) + "</span>" + (sub || "") + "</div>" + inner + "</div>"; }
function seg(id, l, on){ return K.seg(id, l, on).replace("tp-seg wide", "tp-seg lv3-seg"); }
function vers(id){ return seg(id, K.VERS.map(function(v){ return [v, TPReview.verName(v)]; }), wh.tr); }
function lobby(whole){
  if (whole || wh.view !== "with"){
    var i = function(k){ return esc(RRG.t(k)); };
    K.draw("with", '<div class="panel lv3" id="lobbyPanel" data-glide="body"><div class="lv3-main"><div class="lv3-title"><h2 class="px-h" id="mpLobbyTitle">' + esc(T("title")) + '</h2><button type="button" class="hm-open lv3-ic lv3-ic-crown" data-host-open="lobby" aria-haspopup="dialog" hidden>' + i("host.menu") +
      '</button><button type="button" class="hb-ask" data-handbook="where" aria-label="' + i("hb.how") + '"><span class="tp-ic tp-ic-help" aria-hidden="true"></span></button><p class="game-status" id="mpGameStatus" role="status"></p></div>' +
      '<section class="lv3-players"><div class="lv3-sec-head"><h3>' + i("sd.lv.players") + '</h3><span class="lv3-count" id="lvPlayerCount"></span><span class="lv3-spacer"></span>' + addHTML("botPanel", "mpAddBotBtn", "botDifficultyRow", "data-bot-difficulty") + '</div><div class="tm-bar" id="teamBar" hidden><span class="tm-mine" id="teamMine"></span><span class="tm-acts"><button type="button" id="teamSwitchBtn">' + i("tm.switch") + '</button><button type="button" id="teamDealBtn">' + i("tm.deal") + '</button></span><p class="note" id="teamNote"></p></div><ul class="mp-list" id="mpPlayerList"></ul><p class="note" id="botNote" hidden></p></section>' +
      '<section class="lv3-settings"><div class="lv3-sec-head"><h3>' + esc(T("sets")) + '</h3><span class="lv3-sec-sub">' + i("sd.lv.setByHost") + '</span></div><div class="lv3-setgrid" id="whSets"></div><div class="lv3-setgrid wh-teams"><div class="lobby-live-row lv3-set switch-row" id="lobbyTeamsRow"><span class="lv3-set-ic lv3-ic-user" aria-hidden="true"></span><label class="lv3-set-main" for="lobbyTeams"><span class="lv3-set-label" data-i18n="tm.set">' + i("tm.set") + '</span><span class="lv3-set-val lv3-set-small" id="teamsSub"></span></label><input type="checkbox" id="lobbyTeams"></div></div></section></div>' +
      '<div class="lv3-side"><div class="share-block lv3-code" id="shareBlock"><span class="share-label">' + i("sd.roomCode") + '</span><button type="button" class="share-code" id="roomCodeBig" aria-label="' + i("sd.copyInvite") + '">' + esc(TPStudy.code()) + '</button><p class="share-caption" id="shareCaption" role="status">' + i("sd.lv.codeCaption") +
      '</p><div class="lv3-code-btns"><button type="button" id="pgBarCopyBtn" class="lv3-ic lv3-ic-copy">' + i("sd.lv.copyInvite") + '</button><button type="button" id="lvInviteBtn" class="lv3-ic lv3-ic-userplus" aria-expanded="false" aria-controls="lvInvitePop">' + i("sd.lv.inviteFriends") + "</button></div>" +
      '<div class="lv3-pop" id="lvInvitePop" role="dialog" aria-labelledby="lvInviteTitle" hidden><div class="lv3-pop-head"><b id="lvInviteTitle">' + i("sd.lv.inviteFriends") + '</b><button type="button" class="lv3-pop-x" id="lvInviteClose" aria-label="' + i("common.close") + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button></div>' +
      '<div id="lobbyInviteArea" class="hidden"><p class="note u-flat">' + i("sd.lv.inviteNote") + '</p><div class="invite-list" id="inviteFriendsList"></div><p class="note hidden" id="inviteNoFriends"><a href="friends.html">' + i("sd.addFriendsToInvite") + '</a></p><div class="btn-row invite-send-row"><button type="button" id="inviteSendBtn" disabled>' + i("sd.lv.sendInvites") + '</button></div><p class="note" id="inviteFriendsNote" role="status"></p><div id="mpSentInvites"></div></div></div></div>' +
      '<section class="lv3-chat" id="chatHome"></section></div></div>');
    setsAre = "";
    $("roomCodeBig").onclick = $("pgBarCopyBtn").onclick = copy;
    $("mpPlayerList").onclick = seatPress; $("inviteFriendsList").onchange = ticked; $("inviteSendBtn").onclick = sendInvites;
    $("mpSentInvites").onclick = function(ev){ var b = ev.target.closest("[data-cancel-invite]"); if (!b) return; b.disabled = true; RRG.cancelGameInvite(b.getAttribute("data-cancel-invite"), "written", TPStudy.code()).then(invites); };
    addWire("botPanel", "mpAddBotBtn", "botDifficultyRow", "data-bot-difficulty", addBot); TM.wire();
    if (root.TPHost) TPHost.tick();
  }
  people(); settings(); line(); invites(); chrome();
}
/* Add bot: the games' button and its three levels, in the lobby and in the set-up of somebody alone. */
var BOTS_TO = 10;      // a room for thirty is for people; bots fill it up to ten, as in the games
function addHTML(box, btn, menu, attr){ return '<div class="lv3-addbot" id="' + box + '"><button type="button" class="lv3-ic lv3-ic-bot" id="' + btn + '" aria-haspopup="true" aria-expanded="false" aria-controls="' + menu + '">' + esc(RRG.t("sd.lv.addBot")) + '</button><div class="lv3-botmenu hidden" id="' + menu + '">' + B.LEVELS.map(function(l){ return "<button type=\"button\" " + attr + '="' + l + '"><i class="lv3-diff d-' + l + '"></i><span>' + esc(RRG.t("sd.lv." + l)) + "</span></button>"; }).join("") + "</div></div>"; }
function addMenu(btn, menu, on){ if (!$(menu)) return; $(menu).classList.toggle("hidden", !on); $(btn).setAttribute("aria-expanded", String(!!on)); if (on) TPLobby.placeBy($(menu), $(btn)); }
function addWire(box, btn, menu, attr, add){
  $(btn).onclick = function(){ addMenu(btn, menu, $(menu).classList.contains("hidden")); };
  $(menu).onclick = function(ev){ var b = ev.target.closest("[" + attr + "]"); if (b){ addMenu(btn, menu, false); add(b.getAttribute(attr)); } };
}
document.addEventListener("pointerdown", function(ev){ if (!(ev.target.closest && ev.target.closest(".lv3-addbot"))){ addMenu("mpAddBotBtn", "botDifficultyRow", false); addMenu("soloAddBotBtn", "soloBotMenu", false); } });
document.addEventListener("keydown", function(ev){ if (ev.key === "Escape") [["mpAddBotBtn", "botDifficultyRow"], ["soloAddBotBtn", "soloBotMenu"]].forEach(function(m){ if ($(m[1]) && !$(m[1]).classList.contains("hidden")){ addMenu(m[0], m[1], false); $(m[0]).focus(); } }); });
function botId(){ return "bot_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function addBot(level){
  if (!may() || (run() && !run().over)) return; if (Object.keys(players()).length >= BOTS_TO) return status(RRG.t("sd.botsTen", { n: BOTS_TO }));
  var b = B.make(players(), level), up = {}; if (!b) return status(RRG.t("sd.noBotNames"));
  b.joinedAt = TPStudy.now(); up["players/" + botId()] = b;
  TPStudy.write(up).then(function(){ status(RRG.t("sd.botInRoom", { name: b.name, label: RRG.t("sd.diff." + level) })); }, function(){ status(RRG.t("sd.botAddFailed")); });
}
function removeBot(id){ if (!may() || !bot(id)) return; var up = {}, x = run(); up["players/" + id] = null; if (x && !x.over) up["play/a/" + x.i + "/" + id] = null; K.sfx("leave"); write(up); }
function people(){
  var panel = $("botPanel"), full = Object.keys(players()).length >= BOTS_TO, going = run() && !run().over; panel.classList.toggle("hidden", !may() || !!going); $("mpAddBotBtn").disabled = full; $("botNote").hidden = !(full && may() && !going && seats().some(bot)); if (!$("botNote").hidden) $("botNote").textContent = RRG.t("sd.botsTen", { n: BOTS_TO });
  var p = players(), l = TPStudy.people(), had = $("mpPlayerList")._was;
  if (root.TPLobby) TPLobby.setCount(l.length, MAX);
  var tr = teamRoom(), lob = tr.status === "lobby", h = TM.list(tr, l.map(function(s){ return Object.assign({ playerId: s.id }, s); }), function(s){
    var q = p[s.id] || {}, mine = s.id === me(), off = !s.online, x = esc(s.id);
    return '<li data-pid="' + x + '" data-player-row="' + x + '" class="seat-card' + (off ? " is-offline" : "") + (mine ? " is-me" : "") + (had && !had[s.id] ? " row-pop" : "") + '"><span class="player-line">' + avatarHTML(q) + '<span class="seat-main"><span class="seat-name"><b>' + RRG.nameHTML(q) + "</b>" + TPLobby.badgeHTML(s) + "</span>" + TM.chip(TM.of(tr, s.id)) + (q.isBot ? '<span class="al-level"><i class="lv3-diff d-' + esc(q.difficulty) + '"></i>' + esc(RRG.t("sd.lv." + q.difficulty)) + "</span>" : "") + "</span>" +
      (off ? '<span class="seat-pill pill-off" data-pill>' + esc(RRG.t("sd.lv.offline")) + "</span>" : "") + (mine ? "" : '<button type="button" class="row-menu-btn" data-menu-for="' + x + '" aria-label="' + esc(RRG.t("sd.playerOptions")) + '"><span class="tp-ic tp-ic-dots" aria-hidden="true"></span></button>') + (q.isBot && may() ? '<button type="button" class="bot-remove" data-remove-bot="' + x + '" aria-label="' + esc(RRG.t("sd.removeBot") + ": " + q.name) + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button>' : "") + "</span></li>";
  }) + TPLobby.openSeatsHTML(l.length, Math.min(MAX, Math.max(10, l.length + 1)));      // ten seats are drawn; with more people there is always one more to invite to
  $("mpPlayerList").classList.toggle("is-big", l.length > 10);
  put($("mpPlayerList"), h); TM.paint(tr, may()); put($("teamsSub"), esc(RRG.t(set().w === "pts" ? "tm.setSubPts" : "tm.setSub"))); $("mpPlayerList")._was = l.reduce(function(o, s){ o[s.id] = 1; return o; }, {});
  if (menuOf && !p[menuOf]) shutMenu();
}
function clean(s){ return { c1: +s.c1, v1: +s.v1, c2: +s.c2, v2: +s.v2, n: +s.n, lv: s.lv, tr: s.tr, w: s.w === "pts" ? "pts" : "calm" }; }
function pick(){ return clean(Object.assign({ n: wh.n, lv: wh.lv, w: wh.rway, tr: TPStudy.isHost() ? wh.tr : set().tr }, wh.set)); }      // the version is everybody's own: only the host's is the one the room begins with
// The room's settings into this page's controls. My own are put back when I leave.
function take(s){
  if (!K.goodSet(s)) return;
  wh.set = { c1: s.c1, v1: s.v1, c2: s.c2, v2: s.v2 }; if (K.MANY.indexOf(+s.n) >= 0) wh.n = +s.n; if (K.LEVELS.indexOf(s.lv) >= 0) wh.lv = s.lv; wh.rway = s.w === "pts" ? "pts" : "calm";
}
function press1(id, v){ [].forEach.call($(id).children, function(b){ var on = b.getAttribute("data-v") === String(v); b.classList.toggle("active", on); b.setAttribute("aria-pressed", String(on)); }); }
function settings(){
  var s = set(), m = may(), is = m + wh.tr + K.ko() + TPStudy.isHost(), box = $("whSets"), changedBy = JSON.stringify(pick()) !== JSON.stringify(clean(s)); take(s);
  if (setsAre !== is){
    setsAre = is; if (!m) editing = false;
    var passage = '<div class="lv3-set wide lv3-set-passage"><span class="lv3-set-ic lv3-ic-book" aria-hidden="true"></span><div class="lv3-set-main"><span class="lv3-set-label">' + esc(RRG.t("sd.lv.passage")) + '</span><span class="lv3-set-val" id="roomPassage"></span></div>' + (m ? '<div class="lv3-set-acts"><button type="button" id="lobbyScopeBtn" class="lv3-ic lv3-ic-pencil" aria-expanded="false" aria-controls="lobbyScopeEditor">' + esc(RRG.t("sd.lv.change")) + "</button></div>" : "") + "</div>";
    var ways = set1("star", ["whWay", X.T("way")], m ? seg("whWay", K.WAYS.map(function(w){ return [w, X.T(w)]; }), wh.rway) : "", m ? '<span class="lv3-set-val lv3-set-small" id="whWayD"></span>' : '<span class="lv3-set-val" id="whWayN"></span><span class="lv3-set-val lv3-set-small" id="whWayD"></span>');
    box.innerHTML = passage + ways + (m ? '<div id="lobbyScopeEditor" class="hidden lv3-set wide lv3-scope-editor"><div class="vp" id="whVp"></div><div class="btn-row"><button type="button" class="primary" id="lobbyScopeApply">' + esc(T("done")) + "</button></div></div>" +
        set1("gauge", ["whLv", K.T("hard")], seg("whLv", K.LEVELS.map(function(l){ return [l, K.T(l)]; }), wh.lv), '<span class="lv3-set-val lv3-set-small" id="whLvD"></span>') + set1("repeat", ["whN", K.T("many")], seg("whN", K.MANY.map(function(n){ return [n, n]; }), wh.n)) +
        set1("eye", ["whVer", TPStudy.isHost() ? K.T("ver") : T("yours")], vers("whVer"), TPStudy.isHost() ? '<span class="lv3-set-val lv3-set-small">' + esc(T("verSub")) + "</span>" : "")
      : '<p class="note lv3-set wide lv3-summary" id="whLine"></p>' + set1("eye", ["whMyVer", T("yours")], vers("whMyVer")));
    if (m){ K.wireSet(); $("lobbyScopeBtn").onclick = function(){ K.sfx("tap"); edit(!editing); }; $("lobbyScopeApply").onclick = function(){ K.sfx("confirm"); edit(false); $("lobbyScopeBtn").focus({ preventScroll: true }); }; edit(editing); }
    else $("whMyVer").onclick = function(ev){ var b = ev.target.closest("button[data-v]"), v = b && b.getAttribute("data-v"); if (!v || v === wh.tr) return; K.sfx("tap"); K.load(v).then(function(){ wh.tr = v; wh.mineTr = true; setsAre = ""; draw(); }, function(){ status(T("failed")); }); };
  } else if (m && changedBy){ press1("whLv", wh.lv); press1("whN", wh.n); press1("whWay", wh.rway); wh.api.refresh(); K.told(); }      // another co-host turned it
  put($("roomPassage"), esc(setLine())); if ($("whWayN")) put($("whWayN"), esc(X.T(wh.rway))); put($("whWayD"), esc(X.T(wh.rway + "D", { n: Q.TOP }))); if ($("whLine")) put($("whLine"), esc(T("line", { n: s.n, l: K.T(s.lv || "medium") })));
}
function edit(on){ editing = on; $("lobbyScopeEditor").classList.toggle("hidden", !on); $("lobbyScopeBtn").setAttribute("aria-expanded", String(on)); }
var capT = 0;
function copy(){
  K.sfx("copy"); var code = TPStudy.code();
  copyText(RRG.inviteText("written", code)).then(function(ok){
    var c = $("shareCaption"), b = $("shareBlock"); if (!c) return; c.textContent = ok ? RRG.t("sd.copiedCode") : RRG.t("sd.copyFailed", { code: code }); b.classList.add("copied");
    if (!ok || root.innerWidth < WIDE) RRG.toast(c.textContent);
    clearTimeout(capT); capT = setTimeout(function(){ if ($("shareCaption")){ $("shareCaption").textContent = RRG.t("sd.lv.codeCaption"); $("shareBlock").classList.remove("copied"); } }, 2400);
  });
}
// Invite friends: the games' list, ticks kept while friends come and go.
function invites(){
  var area = $("lobbyInviteArea"); if (!area) return;
  area.classList.toggle("hidden", !RRG.user); $("lvInviteBtn").hidden = !RRG.user; if (!RRG.user) return;
  var list = $("inviteFriendsList"), inRoom = {}, on = {}; TPStudy.people().forEach(function(p){ if (p.uid) inRoom[p.uid] = 1; });
  [].forEach.call(list.querySelectorAll("input:checked"), function(b){ on[b.getAttribute("data-invite-friend")] = 1; });
  var l = Object.keys(RRG.friends || {}).map(function(f){ var i = RRG.friendInfo[f] || {}; return { id: f, i: i, name: i.name || RRG.t("shell.player"), st: RRG.statusOf(i), words: RRG.statusWords(i), here: inRoom[f] }; }).sort(function(a, b){ return (a.st === "offline") - (b.st === "offline") || a.name.localeCompare(b.name); });
  $("inviteNoFriends").classList.toggle("hidden", l.length > 0);
  if (put(list, l.map(function(r){ return '<label class="invite-row"><input type="checkbox" data-invite-friend="' + esc(r.id) + '"' + (r.here ? " disabled" : "") + ">" + avatarHTML(r.i) + '<span class="friend-main"><b>' + esc(r.name) + '</b> <span class="note">' + (r.here ? RRG.t("sd.alreadyInRoom") : "· " + esc(r.words)) + "</span></span></label>"; }).join("")))
    [].forEach.call(list.querySelectorAll("input:not(:disabled)"), function(b){ b.checked = !!on[b.getAttribute("data-invite-friend")]; });
  ticked();
  put($("mpSentInvites"), RRG.sentInvitesForRoom(TPStudy.code()).filter(function(e){ return e.game === "written" && !inRoom[e.friendUid]; }).map(function(e){ return '<p class="note">' + esc(RRG.t("invite.waitingFor", { name: ((RRG.friendInfo || {})[e.friendUid] || {}).name || RRG.t("invite.fromFallback") })) + ' <button type="button" class="linklike" data-cancel-invite="' + esc(e.friendUid) + '">' + esc(RRG.t("invite.cancelInvite")) + "</button></p>"; }).join(""));
}
function ticked(){ var b = $("inviteSendBtn"), any = !!$("inviteFriendsList").querySelector("input:checked:not(:disabled)"); b.classList.toggle("show", any); b.disabled = !any; }
function sendInvites(){
  var to = [].map.call($("inviteFriendsList").querySelectorAll("input:checked:not(:disabled)"), function(b){ return b.getAttribute("data-invite-friend"); }); if (!to.length) return;
  $("inviteSendBtn").disabled = true;
  Promise.all(to.map(function(f){ return RRG.writeGameInvite(f, "written", TPStudy.code()); })).then(function(ok){
    var n = ok.filter(Boolean).length; if (!$("inviteFriendsNote")) return; K.sfx(n ? "confirm" : "error");
    [].forEach.call($("inviteFriendsList").querySelectorAll("input:checked"), function(b){ b.checked = false; });
    $("inviteFriendsNote").textContent = n ? RRG.t("sd.invitesSentTo", { n: n, noun: RRG.t(n === 1 ? "sd.friendNoun1" : "sd.friendNounN") }) : T("failed"); if (n) status(T("sent")); invites();
  });
}
// Press a player: the games' small menu.
var menuOf = "";
function shutMenu(){ $("playerMenu").classList.add("hidden"); menuOf = ""; }
function seatPress(ev){
  var row = ev.target.closest("[data-player-row]"), id = row && row.getAttribute("data-player-row"), p = id && players()[id]; if (!p || ev.target.closest("a")) return;
  if (ev.target.closest("[data-tm-join]")) return;
  if (ev.target.closest("[data-remove-bot]")) return removeBot(id);
  if (menuOf === id) return shutMenu();
  var acts = []; if (p.uid || id !== me()) acts.push(["viewProfile", "home.viewProfile"]);
  if (id !== me()){ if (RRG.user && p.uid && p.friendCode && RRG.friendState(p.uid) === "stranger") acts.push(["sendFriendRequest", "fr.sendRequest"]);
    if (p.isBot){ if (may()) acts.push(["removeBot", "sd.removeBot"]); }
    else if (TPStudy.isHost()) acts.push(p.isCoHost ? ["removeCoHost", "sd.menuRemoveCoHost"] : ["makeCoHost", "sd.menuMakeCoHost"], ["promoteHost", "sd.menuPromoteHost"], ["removePlayer", "sd.menuRemovePlayer"]); }
  var tr = teamRoom(), sides = TM.on(tr) && tr.status === "lobby" && (may() || id === me()) && seats().length > 1 ? TM.moveHTML(tr, id) : "";
  var m = $("playerMenu"), from = row.querySelector(".row-menu-btn") || row, r = from.getBoundingClientRect();
  m.innerHTML = '<div class="player-menu-head">' + avatarHTML(p) + " <b>" + RRG.nameHTML(p) + "</b>" + TPLobby.badgeHTML({ isHost: room().hostId === id, isCoHost: p.isCoHost }) + "</div>" + acts.map(function(a){ return TPLobby.menuButtonHTML(a[0], RRG.t(a[1])); }).join("") + sides;
  m.classList.remove("hidden"); menuOf = id; K.sfx("tap");
  var y = r.bottom + 4; if (y + m.offsetHeight > root.innerHeight - 8) y = Math.max(8, r.top - m.offsetHeight - 4);
  m.style.left = Math.max(8, Math.min(r.right - m.offsetWidth, root.innerWidth - m.offsetWidth - 8)) + "px"; m.style.top = y + "px";
}
$("playerMenu").addEventListener("click", function(ev){
  var b = ev.target.closest("[data-menu-action]"), id = menuOf, a = b && b.getAttribute("data-menu-action"), p = players()[id]; if (!b) return; shutMenu(); if (!p) return;
  var no = function(){ status(RRG.t("sd.changeSaveFailed")); };
  if (a === "viewProfile") return RRG.openFriendProfile(p.uid || id, { actions: false, fallback: { name: p.name, avatarId: p.avatarId || "", description: p.description || "", online: null, badge: p.isBot ? RRG.t("sd.botBadge." + p.difficulty) : "", badgeIc: p.isBot && root.TPIcons ? TPIcons.forKey("sd.botBadge." + p.difficulty) : "" }, code: p.friendCode, valid: function(){ return !!players()[id]; } });
  if (a === "sendFriendRequest") return RRG.sendFriendRequest(p.friendCode).then(function(r){ status(r.msg); });
  if (a === "makeCoHost" || a === "removeCoHost") return TPStudy.cohost(id, a === "makeCoHost").then(function(){ K.sfx("confirm"); say("sd." + (a === "makeCoHost" ? "nowCoHost" : "noLongerCoHost"), { name: p.name }); }, no);
  if (a === "removeBot") return removeBot(id);
  if (a === "moveTeam") return TM.move(id, +b.getAttribute("data-team"));
  if (a === "promoteHost") return TPStudy.give(id).then(function(){ K.sfx("confirm"); }, no);
  if (a === "removePlayer") return TPStudy.takeOut(id).then(function(){ K.sfx("leave"); }, no);
});
document.addEventListener("pointerdown", function(ev){ if (menuOf && !ev.target.closest("#playerMenu") && !ev.target.closest("[data-player-row]")) shutMenu(); });
document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && menuOf) shutMenu(); });

/* ── What stands around it ── the bar at the bottom of the lobby, the chat at the side or in its sheet. */
function chrome(){
  var on = !!(wh.room && room()) && !solo(), v = wh.view, inLobby = on && v === "with", x = on && run(), going = x && !x.over, bar = $("pgBar"), wide = root.innerWidth >= WIDE;
  if (bar.hidden === inLobby){ bar.hidden = !inLobby; askLeave(false); } document.body.classList.toggle("pgbar-on", inLobby);
  $("mpStartBtn").classList.toggle("hidden", !(may() && !going)); $("mpRejoinBtn").classList.toggle("hidden", !going); $("mpCancelStartBtn").classList.toggle("hidden", !(going && may()));
  $("mpRejoinBtn").classList.toggle("primary", !!going);
  var railOn = on && wide && (v === "round" || v === "withdone"), rail = $("sdRail"); rail.hidden = !railOn;
  if (railOn){
    var shut = null; try { shut = sessionStorage.getItem("tp_rail_collapsed"); } catch(e){} shut = shut === null ? root.innerWidth < 1280 : shut === "1";
    $("stageRoot").setAttribute("data-rail", shut ? "collapsed" : "open"); put($("railToggleBtn"), RRG.ic(shut ? "left" : "right")); $("railToggleBtn").setAttribute("aria-label", RRG.t(shut ? "sd.expandRail" : "sd.collapseRail")); $("railCode").textContent = "#" + TPStudy.code();
  }
  $("stageRoot").setAttribute("data-layout", railOn ? "rail" : "single");
  var sheets = on && !wide && v !== "count"; $("sdChatPill").hidden = !sheets; if (!sheets && sheet) setSheet(false);
  var home = !on ? $("stageStore") : !wide ? $("sheetChatSlot") : inLobby ? $("chatHome") : railOn ? $("railChatSlot") : $("stageStore"), c = $("chatWrap");
  if (home && c.parentNode !== home){ home.appendChild(c); toEnd(); }
  badge();
}
wh.placed = function(){ if (wh.room) chrome(); else { $("pgBar").hidden = $("sdRail").hidden = $("sdChatPill").hidden = true; $("stageRoot").setAttribute("data-layout", "single"); document.body.classList.remove("pgbar-on"); if (sheet) setSheet(false); if (root.TPReady) TPReady.hide(); } };
function askLeave(on){ $("pgLeaveConfirm").hidden = !on; $("pgBarMain").style.display = on ? "none" : ""; if (on){ TPHost.ask($("pgLeaveConfirm"), room()); $("pgLeaveNo").focus(); } }
$("mpLeaveBtn").onclick = function(){ K.sfx("tap"); askLeave(true); };
$("pgLeaveNo").onclick = function(){ askLeave(false); $("mpLeaveBtn").focus(); };
$("pgLeaveYes").onclick = function(){ askLeave(false); TPStudy.leave(); };
TPBack.page({ room: function(){ return !!wh.room && !TPStudy.isAlone(); }, match: function(){ return !!wh.room; }, leave: function(){ if (wh.room) return TPStudy.leave(); } });      // way-back.js
$("mpStartBtn").onclick = function(){ if (may() && !(run() && !run().over)) begin(); };
$("mpRejoinBtn").onclick = function(){ K.sfx("tap"); var u = {}; u["players/" + me() + "/out"] = null; write(u); };
$("mpCancelStartBtn").onclick = function(){ var x = run(); if (x && may()){ K.sfx("tap"); endNow(x); } };
function stepOut(){ var x = run(), u = {}; if (!x) return; K.sfx("tap"); if (solo()) return TPStudy.leave(); u["players/" + me() + "/out"] = x.id; write(u); }
$("railToggleBtn").onclick = function(){ try { sessionStorage.setItem("tp_rail_collapsed", $("stageRoot").getAttribute("data-rail") !== "collapsed" ? "1" : "0"); } catch(e){} chrome(); };
$("railStripChatBtn").onclick = function(){ try { sessionStorage.setItem("tp_rail_collapsed", "0"); } catch(e){} chrome(); };
var sheet = false;
function setSheet(on){
  var s = $("sdSheet"); sheet = on;
  if (on){ s.hidden = false; requestAnimationFrame(function(){ requestAnimationFrame(function(){ s.classList.add("open"); }); }); toEnd(); } else { s.classList.remove("open"); setTimeout(function(){ if (!sheet) s.hidden = true; }, 260); }
  badge();
}
$("sdChatPill").onclick = function(){ setSheet(!sheet); }; $("sheetCloseBtn").onclick = function(){ setSheet(false); $("sdChatPill").focus(); };
(function(){ var g = $("sheetGrab"), y = null; g.addEventListener("pointerdown", function(e){ y = e.clientY; }); g.addEventListener("pointermove", function(e){ if (y !== null && e.clientY - y > 60){ y = null; setSheet(false); } }); g.addEventListener("pointerup", function(){ y = null; }); })();
root.addEventListener("resize", function(){ if (wh.room && room()) chrome(); });

/* The verse, for everybody. One pick, and the book opens at the right place, with my own pick beside it. */
function book(x, whole){
  var ks = keys(x), a = item(x), sent = ans(x.i)[me()], key = x.id + ":" + x.i, opened = !!x.open, seen = opened || !!sent, points = pts(x), knows = opened || (seen && !points);
  if (my.key !== key) my = { key: key, step: given() ? "v" : "c", ch: given() ? K.chOf(a.k) : 0, at: 0, born: 0, base: 0 };
  if (wh.lift && !seen) return;       // the book is just sliding out
  if (wh.view !== "round" || !$("whAll")){
    wh.railed = solo() && points; K.board(); wh.railed = false; $("whStop").onclick = stepOut; $("whStop").setAttribute("aria-label", solo() ? K.T("stop") : T("out"));
    $("whSay").parentNode.insertAdjacentHTML("afterend", '<div class="wh-us"><p id="whUs" role="status"></p><div class="wh-all" id="whAll"></div><div class="wh-score" id="whScore" hidden></div></div>'); document.querySelector("#stageMain .wh-bar").insertAdjacentHTML("afterend", '<p class="tm-line" id="whTeam" hidden></p>'); $("whBtns").innerHTML = ""; $("whBtns").onclick = function(ev){ var b = ev.target.closest("[data-w]"); if (b) press(b.getAttribute("data-w")); }; whole = true;
  }
  document.body.classList.toggle("wh-found", knows); document.body.classList.toggle("wh-closed", seen && !knows); document.body.classList.toggle("wh-ok", seen && right(sent));
  put($("whDots"), ks.map(function(k, i){ var o = i < x.i || (i === x.i && opened), got = found(i); return '<i class="' + (o ? got ? "ok" : "back" : "") + (i === x.i ? " now" : "") + '"></i>'; }).join(""));
  var tl = united() ? TM.lineHTML(teamRoom(), sideOf(me())) : ""; $("whTeam").hidden = !tl; put($("whTeam"), tl);
  $("whStop").setAttribute("aria-label", solo() ? K.T("stop") : T("out")); $("whDots").setAttribute("aria-label", K.T("prog", { n: x.i + 1, t: ks.length }));
  var txt = !seen && a.say1 || wh.text[a.k], v = $("whVerse"), vk = key + wh.tr + (a.say1 && seen ? "f" : "");
  v.setAttribute("lang", wh.tr === "korean" ? "ko" : "en");
  if (v.getAttribute("data-k") !== vk){ var nv = v.cloneNode(false); nv.setAttribute("data-k", vk); nv.className = "wh-verse is-" + K.size(txt, wh.tr); nv.innerHTML = "<span>" + esc(txt) + "</span>"; v.replaceWith(nv); }
  say1(x, a, sent, seen); us(x);
  var bd = $("whBoard"), sig = key + wh.tr + K.ko() + (knows ? "r" : seen ? "w" : my.step + my.ch), fresh = bd._sig !== sig;
  if (seen && !knows){ if (fresh || whole) shutBook(bd, sent); }
  else if (seen){ if (fresh || whole || !$("whRead")){ bd.className = "wh-board is-read"; K.read(bd, right(sent) ? plain(sent) : a.k); } }
  else if (fresh || whole) K.choose(bd, my.step, my.step === "c" ? chaptersOf() : K.verses(my.ch), my.ch, function(){ return { cls: "", attrs: "" }; }, fresh);
  bd._sig = sig;
  if (points) clock(x, a, seen);
  if (points && solo()) X.rail($("whRail"), { me: players()[me()], sum: sums(x, [me()])[me()].sum, best: X.best(record(x)), i: x.i + (opened ? 1 : 0), n: ks.length });
}
function record(x){ var s = set(); return [s.c1, s.v1, s.c2, s.v2].join("-") + "_" + s.n + "_" + x.q.lv; }      // the same name as alone without bots (where.js), so it is the same record
/* The candle: from the moment the verse stands on this screen. After a refresh it goes on where it was. */
var SHOWN_KEY = "tpWhereShown";
function gone(){ return my.born ? my.base + performance.now() - my.born : 0; }
function clock(x, a, seen){
  if (seen){ X.gone(); return; }
  if (my.born || my.waits) return; var k = my.key, mine = my; my.waits = true;
  requestAnimationFrame(function(){ requestAnimationFrame(function(){
    if (my !== mine || my.born) return; my.born = performance.now();
    try { var s = (sessionStorage.getItem(SHOWN_KEY) || "").split("|"); if (s[0] === k) my.base = Math.max(0, TPStudy.now() - s[1]); else sessionStorage.setItem(SHOWN_KEY, k + "|" + TPStudy.now()); } catch(e){}
    X.lamp($("whLamp"), { gone: my.base, read: Q.read(a.k, Q.tag(wh.tr), q().lv), win: Q.win(q().lv), out: function(){ var y = run(); if (my === mine && y && y.id + ":" + y.i === k) send("!", y); } });
  }); });
}
// Picked, and the book is still closed: it opens for everybody at once.
function shutBook(bd, sent){ var c = K.chOf(plain(sent)) || my.ch || 1; bd.className = "wh-board is-shut"; bd.innerHTML = '<div class="wh-shut" style="--bk:' + K.spine(c) + '"><i aria-hidden="true"></i><b>' + esc(T("shutH")) + "</b><span>" + esc(T("shut")) + "</span></div>"; }
// How far my pick was from the place, in words that say what was right about it.
function far(v, k){
  if (v === "-" || v === "!") return T("sureNo");
  var c = K.chOf(k), p = v.indexOf(":") < 0 ? +v : K.chOf(v), d = c - p, w = d ? "ch" : "v"; if (!d) d = K.vOf(k) - K.vOf(v);
  return T(w + (d === 1 ? "Next" : d === -1 ? "Prev" : d > 0 ? "On" : "Back"), { n: Math.abs(d) });
}
function rowWords(x){ if (!pts(x)) return ""; var s = sums(x, [me()])[me()]; return s.part ? "<span>" + esc(X.T("part")) + "</span>" : s.row > 1 ? "<span>" + esc(X.T("row", { n: s.row })) + "</span>" : ""; }
function place(v){ return v.indexOf(":") < 0 ? K.T("chN", { n: v }) : v; }
function say1(x, a, sent, seen){
  var box = $("whBtns"), v = plain(sent), btns = "", ids = folk(here(x)), said = ans(x.i), left = ids.filter(function(id){ return !said[id]; }), h = "";
  if (seen && pts(x) && !x.open){
    K.title(right(sent) ? K.T("yes") : T(sent === "-" ? "passed" : sent === "!" ? "late" : "notThere"));
    h = '<div class="wh-res">' + (right(sent) ? K.seal() : "") + (/\d/.test(v) ? '<div><div class="wh-pick"><span class="' + (right(sent) ? "it" : "mine") + '">' + esc(K.T("picked")) + "<b>" + esc(place(v)) + "</b></span></div></div>" : "") + "</div>"; if (!/\d/.test(v)) h = "";
    if (left.length && may()) btns = '<button type="button" data-w="open">' + esc(T("goOn")) + "</button>";
  } else if (seen){
    K.title(K.T(right(sent) ? "yes" : "here"));
    var k = right(sent) ? v : a.k, words = right(sent) || !sent ? K.T("under", { h: K.head(K.chOf(k), K.vOf(k), K.ko()) }) : far(v, k);
    h = '<div class="wh-res">' + (right(sent) ? K.seal() : "") + "<div>" + K.picks(sent && !right(sent) && /\d/.test(v) ? place(v) : "", k, pts(x) ? sums(x, [me()])[me()].gain : undefined) + rowWords(x) + "<span>" + esc(words) + "</span></div></div>";
    if (!x.open && left.length){ if (!my.at) my.at = Date.now(); if (may() || (left.length * 2 <= ids.length && Date.now() - my.at > SLOW_MS)) btns = '<button type="button" data-w="open">' + esc(T("goOn")) + "</button>"; }
  } else {
    K.title(my.step === "c" ? K.T("whichC") : K.T(given() ? "onlyC" : "whichV", { c: my.ch }));
    btns = '<button type="button" class="wh-hint" data-w="pass">' + esc(T("unsure")) + "</button>";
  }
  put($("whSay"), h); if (put(box, btns)) box._at = Date.now();
}
// Everybody, always in the order of their seats: how each one did. Only the face that has just answered moves.
function us(x){
  var said = ans(x.i), ids = seats().filter(function(id){ return said[id] || (players()[id].online !== false && !away(x, id)); }), box = $("whAll"), n = ids.length;
  var done = ids.filter(function(id){ return said[id]; }).length, left = folk(ids).filter(function(id){ return !said[id]; });
  var ppl = ids.filter(function(id){ return !bot(id); }), hit = ppl.filter(function(id){ return right(said[id]); }).length;   // the words and the shelf speak of the people, like the results; a bot's own face shows how it did
  put($("whUs"), esc(x.open ? (hit && hit === ppl.length && hit > 1 ? T("all") : hit ? T("some", { n: hit }) : T("zero")) : !done ? T("soFar0") : said[me()] ? (left.length === 1 ? T("wait1", { name: name(left[0]) }) : left.length ? T("waitN", { n: left.length }) : T("soFar", { n: done, t: n })) : T("soFar", { n: done, t: n })));
  box.style.setProperty("--n", n > 6 ? Math.ceil(n / 2) : Math.max(n, 4)); box.style.setProperty("--np", n > 5 ? 5 : Math.max(n, 4));
  // in teams each one has its own group; who found it is told, and never who didn't
  var on = united(), sides = on ? TM.table(Array.apply(null, Array(TM.count(room()))).reduce(function(o, y, i){ o["abcdef"[i]] = 0; return o; }, {})).map(function(y){ return y.team; }).filter(function(k){ return ids.some(function(id){ return sideOf(id) === k; }); }) : [0], in_ = {}, sg = String(on) + sides + K.ko();
  if (box._sides !== sg){ box._sides = sg; box.textContent = ""; box.classList.toggle("wh-sides", on); if (on) box.innerHTML = sides.map(function(k){ return '<div class="wh-side tm-' + k + '"><div class="wh-side-h">' + TM.chip(k) + (k === sideOf(me()) ? '<i class="tm-you">' + esc(RRG.t("tm.yours")) + "</i>" : "") + '</div><div class="wh-all" data-in="' + k + '"></div></div>'; }).join(""); }
  sides.forEach(function(k){ in_[k] = { e: on ? box.querySelector('[data-in="' + k + '"]') : box, n: 0 }; });
  var was = {}; [].forEach.call(box.querySelectorAll(".wh-one"), function(e){ was[e.getAttribute("data-id")] = e; });
  ids.forEach(function(id){
    var into = in_[on ? sideOf(id) : 0]; if (!into) return; var i = into.n++;
    var st = right(said[id]) ? "ok" : on && id !== me() ? said[id] ? "has" : "wait" : said[id] ? "no" : x.open ? "none" : "wait", w = T(st === "wait" ? "look" : st), p = players()[id], sig = x.i + st + !!x.open + p.name + (p.avatarId || "") + JSON.stringify(p.look || "") + K.ko(), e = was[id];
    delete was[id];
    if (!e || e._sig !== sig){
      var f = document.createElement("div"); f.className = "wh-one " + st + (e && e._st === "wait" ? " new" : "") + (id === me() ? " mine" : ""); f.setAttribute("data-id", id); f.setAttribute("role", "img"); f.setAttribute("aria-label", p.name + ": " + w); f.title = p.name + ": " + w;
      f.innerHTML = "<span>" + avatarHTML(p) + (st === "ok" ? "<em>" + K.ic("check") + "</em>" : st === "no" || st === "none" ? "<em>·</em>" : st === "has" || x.open ? "" : "<em>…</em>") + "</span><b>" + RRG.nameHTML(p) + "</b><small>" + esc(st === "wait" && x.open ? "\u00a0" : w) + "</small>";
      f._sig = sig; f._st = st; if (e){ if (e._st === "wait" && id !== me() && !x.open) K.sfx(st === "ok" ? "ready" : "flick"); e.replaceWith(f); } e = f;
    }
    if (into.e.children[i] !== e) into.e.insertBefore(e, into.e.children[i] || null);
  });
  Object.keys(was).forEach(function(id){ was[id].remove(); });
  box.classList.toggle("many", n > 10 && !on); box.classList.toggle("big", n > 10 && on); if (on) return sideScore(x); score(x, ids, said);
}
/* With points, a moment after the book has opened: the table takes the place of the faces, the first five and oneself, and whoever isn't in it
   stands below it, still with a mark for how it went. */
var tableT = 0;
function list(x, ids, said){ var b = sums(x, ids); return Q.places(b, ids).map(function(y){ var s = b[y.id]; return { id: y.id, place: y.place, player: players()[y.id] || {}, me: y.id === me(), sum: s.sum, was: s.was, gain: s.gain, row: s.ok ? s.row : 0, st: right(said[y.id]) ? "ok" : "no" }; }); }
function score(x, ids, said){
  var box = $("whScore"), on = pts(x) && x.open, key = x.id + ":" + x.i, left = on ? x.open + TABLE_MS - TPStudy.now() : 0; clearTimeout(tableT);
  if (!on || left > 0){ if (!box.hidden){ box.hidden = true; box._key = ""; } $("whAll").hidden = false; if (on) tableT = setTimeout(function(){ if (run() && $("whScore")) draw(); }, left + 20); return; }
  var l = list(x, ids, said), top = X.first(l), rest = l.filter(function(y){ return top.indexOf(y) < 0; }).sort(function(a, b){ return ids.indexOf(a.id) - ids.indexOf(b.id); }), sig = key + K.ko() + JSON.stringify(l.map(function(y){ return [y.id, y.sum, y.player.name, y.player.avatarId, y.st]; }));
  if (box._sig === sig && !box.hidden) return; var fresh = box._key !== key; box._sig = sig; box._key = key;
  $("whAll").hidden = true; box.hidden = false; box.classList.toggle("fresh", fresh);
  if (!fresh) top.forEach(function(y){ y.was = undefined; });
  box.innerHTML = "<h3>" + esc(X.T("soFar")) + "</h3>" + X.rows(top) + (rest.length ? '<div class="wh-rest">' + rest.map(function(y){ var w = (y.player.name || "") + ": " + T(y.st); return '<span class="wh-face ' + y.st + '" role="img" aria-label="' + esc(w) + '" title="' + esc(w) + '">' + avatarHTML(y.player) + "<em>" + (y.st === "ok" ? K.ic("check") : "·") + "</em></span>"; }).join("") + "</div>" : "");
  if (fresh){ X.count(box, 500); var mine = l.filter(function(y){ return y.me; })[0]; if (mine && mine.gain) setTimeout(function(){ K.sfx("confirm"); }, 500);
    var one = mine && Q.one(keys(x)[x.i], raw(x.i)[me()], x.t[x.i], (x.o || {})[x.i], q().lv, given()); if (one && one.ok && one.pts >= P.FAST_AT && !given()) P.note(["f " + plain(said[me()])], K.today()); }
}
/* In teams: this verse, side by side, and the round so far. With points a moment later, as the table comes. */
function sideScore(x){
  var box = $("whScore"), tr = teamRoom(), key = x.id + ":" + x.i, left = x.open ? x.open + (pts(x) ? 1200 : 300) - TPStudy.now() : 0; clearTimeout(tableT); $("whAll").hidden = false;
  if (!x.open || left > 0 || !TM.round(tr)){ if (!box.hidden){ box.hidden = true; box._key = box._sig = ""; } if (x.open && left > 0) tableT = setTimeout(function(){ if (run() && $("whScore")) draw(); }, left + 20); return; }
  var h = "<h3>" + esc(T(pts(x) ? "tmPts" : "tmPct")) + "</h3>" + TM.boxHTML(tr, sideOf(me())), sig = key + h; if (box._sig === sig && !box.hidden) return;
  box.classList.toggle("fresh", box._key !== key); if (box._key !== key && TM.won(TM.round(tr), sideOf(me()))) K.sfx("confirm"); box._sig = sig; box._key = key; box.hidden = false; box.innerHTML = h;
}
function press(w){
  var x = run(); if (!x || x.over || Date.now() - ($("whBtns")._at || 0) < 350) return;   // the second tap of a double one was meant for what stood there before
  if (w === "pass") return send("-", x);
  if (w === "open"){ K.sfx("tap"); return open(x); }
}
// My one pick: kept in my own record right away, shown to the room as found or not.
function send(v, x){
  if (!x || x.open || x.over || ans(x.i)[me()]) return;
  var up = {}, a = item(x), ok = right(v), key = x.id + x.i; my.at = Date.now();
  up["play/a/" + x.i + "/" + me()] = pts(x) ? { v: v, ms: Math.round(gone()), t: Q.tag(wh.tr), at: firebase.database.ServerValue.TIMESTAMP } : v; X.gone();
  if (!told[key]){ told[key] = 1; P.answer(ok ? plain(v) : a.k, ok, K.today(), given(), q().lv === "tough"); }
  if (ok){ K.sfx("correct", { step: 3 }); setTimeout(function(){ K.sfx("stSeal"); }, 260); } else K.sfx(v === "!" ? "tick" : "stPage");
  write(up); root.scrollTo(0, 0);
}
document.addEventListener("click", function(ev){
  var b = ev.target.closest && ev.target.closest("#whBoard button[data-n]"), x = b && wh.room && room() ? run() : null; if (!x || x.open || x.over || !$("whAll")) return;
  ev.stopPropagation(); if (wh.lift || ans(x.i)[me()]) return;
  var n = +b.getAttribute("data-n"), a = item(x), all = [a.k].concat(K.twins(a));
  if (my.step === "c"){
    if (!all.some(function(k){ return K.chOf(k) === n; })) return send(String(n), x);
    my.ch = n; my.step = "v"; K.sfx("stPage"); return K.lift(n, function(){ if (run()) draw(); });
  }
  var k = my.ch + ":" + n; send(k + (all.indexOf(k) >= 0 ? "+" : ""), x);
}, true);

function found(i){ var a = ans(i); return Object.keys(a).some(function(id){ return !bot(id) && right(a[id]); }); }      // by one of the people; somebody who has left since counts too
function pay(x, ks, got){
  // paid together, the same for everybody who took part: what they found as one
  var part = function(id){ return ks.filter(function(k, i){ var v = ans(i)[id]; return v && v !== "!"; }).length * 2 >= ks.length; };      // a phone left on the table finds nothing
  if (root.TPShells && ks.length && part(me()) && !told["paid" + x.id]){ told["paid" + x.id] = 1;
    TPShells.round({ key: "where-" + TPStudy.code() + x.id, pct: Math.round(100 * got.length / ks.length), words: got.length * 5, verses: ks, people: folk(here(x)).filter(function(id){ return id !== me() && part(id); }) }); }
}
function ownRows(x, ks, mine){
  var s = pts(x) ? ks.map(function(k, i){ return sums(Object.assign({}, x, { i: i, open: 1, over: 0 }), [me()])[me()].gain; }) : null, plus = function(i, more){ return s && s[i] ? X.T("gain", { n: s[i] }) + (more ? " · " : "") : ""; };
  return K.rows(ks.map(function(k, i){ var v = mine[i], p = place(plain(v)), l = ans(i), all = Object.keys(l); return { k: right(v) ? plain(v) : k, ok: right(v), say: right(v) ? T("rowOk") : !v ? T("rowNone") : v === "!" ? T("rowNone") : v === "-" ? T("rowPass") : T("rowPick", { r: p, eul: K.eul(p) }), more: all.length > 1 ? plus(i, true) + T("rowAll", { n: all.filter(function(id){ return right(l[id]); }).length, t: all.length }) : plus(i) }; }));
}
/* The end of a round with points: the podium with everybody on it at last, where one stands, the table, and each one's own list as ever. */
function took(x){ return seats().filter(function(id){ return played(x).some(function(k, i){ return raw(i)[id]; }); }); }
var ends = {};
function podiumOf(x){ if (!x || !x.over) return false; if (united()) return took(x).length > 1; if (!pts(x)) return false; if (ends[x.id] === undefined){ var ids = took(x), b = sums(x, ids); ends[x.id] = ids.length > 1 && ids.some(function(id){ return b[id].sum > 0; }); } return ends[x.id]; }
function seenOut(x){ return told["pod" + x.id] === 2; }
function ended(x, whole){
  var on = united(), tr = teamRoom(), ks = played(x), ids = took(x), b = sums(x, ids), l = Q.places(b, ids).map(function(y){ return { id: y.id, place: y.place, player: players()[y.id] || {}, me: y.id === me(), sum: y.sum, gain: 0, row: 0, st: "" }; }), mine = ks.map(function(k, i){ return ans(i)[me()]; });
  var got = ks.filter(function(k, i){ return found(i); }), own = mine.filter(right).length, i = l.filter(function(y){ return y.me; })[0], back = mine.filter(function(v){ return v && !right(v); }).length;
  document.body.classList.remove("wh-found", "wh-ok", "wh-closed"); pay(x, ks, got); learn(x);
  if (!told["pod" + x.id]){ told["pod" + x.id] = TPStudy.now() - x.over > RRG.recapMs ? 2 : 1;
    if (own >= P.ALL_MIN && own === ks.length && !(x.q.lv === "easy" || x.q.c1 === x.q.c2)) P.note(["all"], K.today());
    if (solo()) mineKept(x, ks); RRG.allTogether(folk(ids).map(function(id){ return players()[id]; }), players()[me()], Math.max(0, x.over + RRG.recapMs - TPStudy.now())); }
  if (!whole && wh.view === "withdone") return;
  /* with many people one's own list comes first: thirty rows would push it off the page */
  var tm = on ? TM.final(tr) : null, crowdOf = function(l){ return l.map(function(id){ return "<span>" + avatarHTML(players()[id]) + "<b>" + RRG.nameHTML(players()[id]) + "</b></span>"; }).join(""); };
  var crowd2 = !on ? '<div class="wh-crowd small">' + crowdOf(ids) + "</div>" : '<div class="wh-ends">' + (tm.together ? "" : '<div class="wh-ends-t"><h3 class="wh-lab">' + esc(TM.matchLine(tm)) + "</h3>" + (tm.n > 3 ? TM.scoreHTML(tm, sideOf(me())) : "") + "</div>") + Array.apply(null, Array(TM.count(tr))).map(function(y, n){ var us1 = ids.filter(function(id){ return sideOf(id) === n + 1; }); return us1.length ? '<div class="wh-side"><div class="wh-side-h">' + TM.chip(n + 1) + '</div><div class="wh-crowd small">' + crowdOf(us1) + "</div></div>" : ""; }).join("") + "</div>";
  var every = on ? "" : '<h3 class="wh-lab">' + esc(X.T("every")) + "</h3>" + X.rows(l), own2 = '<h3 class="wh-lab">' + esc(K.T("yourList")) + "</h3>" + ownRows(x, ks, mine);
  var show = !seenOut(x), heart = T(got.length === ks.length ? "sumAll" : got.length ? "sum" : "sum0", { n: got.length, t: ks.length }).split("|").join(" ");
  K.draw("withdone", '<section class="panel wh-done wh-pod' + (show ? " is-show" : "") + '" id="whPod"><div class="lv3-title wh-done-top"><h2 class="wh-head">' + esc(heart) + '</h2><button type="button" class="hm-open lv3-ic lv3-ic-crown" data-host-open="results" aria-haspopup="dialog" hidden>' + esc(RRG.t("host.menu")) + '</button></div><div id="gameRecap"></div>' +
    '<div class="wh-after">' + crowd2 + '<p class="wh-sub">' + (on ? "<b>" + esc(tm.together || tm.n > 2 && TM.tops(tm).length === TM.table(tm).length || !tm.win && !(tm.n > 2) || TM.won(tm, sideOf(me())) ? TM.oneLine(tm, sideOf(me())) : T("tmLose")) + "</b> " : i ? "<b>" + esc(T("place", { p: K.ko() ? i.place : nth(i.place), n: i.sum })) + ".</b> " : "") + esc(own ? T("own", { n: own }) : "") + (back ? " " + esc(K.T("tomN", { n: back })) : "") + '</p><p class="sh-line" data-shells-line role="status" hidden></p>' + (kept.id === x.id ? X.card(kept.t) : "") + (l.length > 10 ? own2 + every : every + own2) + "</div></section>");
  if (root.TPHost) TPHost.tick(); if (root.TPShells && TPShells.repaint) TPShells.repaint();
  if (show) X.podium($("gameRecap"), { key: x.id, list: l, seats: ids, me: me(), teams: on ? TM.podium(tr, l) : null, at: x.over, now: function(){ return TPStudy.now(); }, done: function(){ told["pod" + x.id] = 2; if ($("whPod")) $("whPod").classList.remove("is-show"); beat(); } });
}
// Alone, with bots beside: the round counts for one's own record like any other of these verses.
var kept = { id: "", t: null };
function mineKept(x, ks){
  if (ks.length !== keys(x).length) return; var s = set(), all = ks.map(function(k, i){ return sums(Object.assign({}, x, { i: i, open: 1, over: 0 }), [me()])[me()].sum; }), ms = ks.reduce(function(n, k, i){ var a = raw(i)[me()] || {}; return n + (a.ms || Q.read(k, Q.tag(wh.tr), x.q.lv) + Q.win(x.q.lv)); }, 0);
  var t = X.keep(record(x), all, ms, players()[me()]); kept = { id: x.id, t: t };
  if (!(x.q.lv === "easy" || x.q.c1 === x.q.c2) && K.pool(s).length >= P.UP_FROM && ks.length >= 5 && t.won && t.half) P.note(["up " + K.today() + " " + [s.c1, s.v1, s.c2, s.v2].join("-")], K.today());
}
function nth(n){ var t = n % 100; return n + (t > 10 && t < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); }

/* The end: what they found together, everybody at the book, and each one's own list. No ranking. */
function over(x, whole){
  if (podiumOf(x)) return ended(x, whole);
  var ks = played(x), any = found, got = ks.filter(function(k, i){ return any(i); }), at = seats();
  document.body.classList.remove("wh-found", "wh-ok", "wh-closed");
  pay(x, ks, got); learn(x);
  var sum = T(got.length === ks.length ? "sumAll" : got.length ? "sum" : "sum0", { n: got.length, t: ks.length }).split("|"), left = x.over + END_MS - TPStudy.now();
  if (left > 1200 && told["end" + x.id] !== 2){
    if (!told["end" + x.id]){ told["end" + x.id] = 1; K.sfx(got.length === ks.length ? "milestone" : "finish"); }
    if (film !== x.id + "e" || wh.view !== "count"){ film = x.id + "e"; K.film({ title: sum, sub: T("endSub"), crew: at.map(function(id){ return players()[id]; }), till: left, then: function(){ told["end" + x.id] = 2; draw(true); } }); }
    return;
  }
  if (!whole && wh.view === "withdone") return;
  var mine = ks.map(function(k, i){ return ans(i)[me()]; }), own = mine.filter(right).length, back = mine.filter(function(v){ return v && !right(v); }).length;
  K.draw("withdone", '<section class="panel wh-done"><div class="lv3-title wh-done-top"><h2 class="wh-head">' + esc(sum.join(" ")) + '</h2><button type="button" class="hm-open lv3-ic lv3-ic-crown" data-host-open="results" aria-haspopup="dialog" hidden>' + esc(RRG.t("host.menu")) + '</button></div><p class="wh-sub">' + esc(own ? T("own", { n: own }) : "") + (back ? " " + esc(K.T("tomN", { n: back })) : "") + '</p><p class="sh-line" data-shells-line role="status" hidden></p>' +
    '<div class="wh-crowd">' + at.map(function(id){ return "<span>" + avatarHTML(players()[id]) + "<b>" + RRG.nameHTML(players()[id]) + "</b></span>"; }).join("") + '</div><h3 class="wh-lab">' + esc(K.T("yourList")) + "</h3>" +
    ownRows(x, ks, mine) + "</section>");
  if (root.TPHost) TPHost.tick(); if (root.TPShells && TPShells.repaint) TPShells.repaint();
}

/* ── The talk ── the games' chat, its look, its lines and its filter. A line from somebody who has seen the answer waits for
   whoever is still choosing. */
var chat = { ref: null, cb: null, l: [], unread: 0, from: 0 };
function waits(m){ var x = run(); return !!(m.v && x && !x.open && !x.over && !mineOut() && m.v === x.id + ":" + x.i && m.from !== me() && !ans(x.i)[me()]); }
function chatOn(){
  var ref = TPStudy.ref(); chatOff(); if (!ref) return;
  chat.ref = ref.child("chat").limitToLast(50); chat.from = Date.now() + 600;
  chat.cb = function(s){ var m = s.val(); if (!m || (m.kind !== "event" && !m.text)) return; more(m); };
  chat.ref.on("child_added", chat.cb);
}
function chatOff(){ if (chat.ref) chat.ref.off("child_added", chat.cb); chat.ref = null; chat.l = []; chat.unread = 0; }
function more(m){
  if (!TPOpen.heard(m, room())) return;
  chat.l.push(m); if (chat.l.length > 60) chat.l.shift();
  if (m.kind === "msg" && Date.now() > chat.from && m.from !== me()){ if (!waits(m)) K.sfx("chat"); if (!visible()) chat.unread++; }
  lines(); badge();
}
function say(key, p){ if (TPStudy.ref()) TPStudy.ref().child("chat").push({ kind: "event", key: key, params: p || {}, text: TPOpen.was(room()) ? "" : RRG.t(key, p || {}), at: firebase.database.ServerValue.TIMESTAMP }).catch(function(){}); }
function lines(){
  var box = $("chatMessages"), held = 0; if (!box) return;
  var h = chat.l.map(function(m){
    m = TPOpen.heard(m, room()); if (!m) return "";
    if (m.kind === "event") return '<div class="chat-event">' + esc(m.key && RRG.t(m.key) !== m.key ? RRG.t(m.key, m.params || {}) : m.text || "") + "</div>";
    if (waits(m)){ held++; return ""; }
    return '<div class="chat-msg has-face">' + avatarHTML(m) + "<span>" + RRG.sayerHTML(m.name) + esc(m.text) + "</span></div>"; }).join("");
  if (put(box, h)) toEnd(); $("chatHeld").hidden = !held; if (held) put($("chatHeld"), esc(T("held", { n: held })));
}
function toEnd(){ var b = $("chatMessages"); if (!b) return; b.scrollTop = b.scrollHeight; requestAnimationFrame(function(){ b.scrollTop = b.scrollHeight; }); }
function visible(){ var p = $("chatWrap").parentNode; return p === $("chatHome") || (p === $("sheetChatSlot") && sheet) || (p === $("railChatSlot") && !$("sdRail").hidden && $("stageRoot").getAttribute("data-rail") !== "collapsed"); }
function badge(){ if (visible()) chat.unread = 0; ["railUnread", "sdChatPillCount"].forEach(function(id){ $(id).hidden = !chat.unread; $(id).textContent = chat.unread > 99 ? "99+" : chat.unread; }); }
$("chatForm").onsubmit = function(ev){
  ev.preventDefault(); var i = $("chatInput"), t = i.value.trim().replace(/\s+/g, " ").slice(0, 300), p = players()[me()], x = run(); if (!t || !p || !TPStudy.ref() || TPOpen.was(room())) return;
  if (containsProfanity(t)){ $("chatNote").textContent = RRG.t("sd.chatNotAllowed"); return; }
  $("chatNote").textContent = ""; i.value = "";
  var m = { kind: "msg", from: me(), name: p.name, avatarId: p.avatarId || "", text: t, at: firebase.database.ServerValue.TIMESTAMP }; if (x && !x.over && ans(x.i)[me()]) m.v = x.id + ":" + x.i;
  TPStudy.ref().child("chat").push(m).catch(function(){ $("chatNote").textContent = T("failed"); i.value = t; });
};

// ── In and out of the room ──
var own = null;
function goIn(){
  if (!own){ own = { set: wh.set, n: wh.n, lv: wh.lv, tr: wh.tr, rway: wh.rway }; wh.mineTr = false; }
  if (set().tr && (set().tr === "korean") !== (wh.tr === "korean") && !TPStudy.isHost() && (wh.tr === "korean") !== K.ko()) wh.wantTr = TPReview.defaultTr();
  last = ""; my.key = ""; editing = false; wh.busy = wh.told = ""; wh.room = function(){ draw(true); }; K.forget(); chatOn(); changed();
}
function goOut(quiet){
  clearTimeout(timer); clearTimeout(botT); aloneKeep(null); chatOff(); TPOpen.left(); wh.room = null; wh.step = quiet ? "solo" : "mode"; shutMenu(); document.body.classList.remove("wh-found", "wh-ok", "wh-closed"); if (root.TPReady) TPReady.hide();
  var o = own; own = null; if (!wh.chs) return; if (!o) return K.start();
  wh.set = o.set; wh.n = o.n; wh.lv = o.lv; wh.rway = o.rway; X.gone(); X.stop();
  if (o.tr !== wh.tr) K.load(o.tr).then(function(){ wh.tr = o.tr; K.start(); }, function(){ K.start(); }); else K.start();
}
// The host and co-hosts turn the page's own controls; what they choose goes to the room and not into their own settings.
wh.share = function(){ if (!wh.room) return false; if (!TPStudy.isHost() && wh.tr !== set().tr) wh.mineTr = true; if (may()) write({ "play/set": pick() }); return true; };

/* ── Alone, with bots ── the games' Players part in the set-up (alone.js), the same ids, so lobby.css does the rest. */
var mineBots = [], BOTS_KEY = "tpAloneBots:where", ALONE_KEY = "tpAlone:where", KEEP_MS = 600000, keepT = 0, mem = null;
function get(k){ try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch(e){ return null; } }
function keepIn(k, v){ try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch(e){} }
(function(){ var was = get(BOTS_KEY); if (was && was.who === TPSeat.who() && Array.isArray(was.bots)) mineBots = was.bots.filter(function(b){ return b && b.id && b.p && B.LEVELS.indexOf(b.p.difficulty) >= 0; }).slice(0, BOTS_TO - 1); })();
function crowd(){ var o = { me: RRG.identity() || {} }; mineBots.forEach(function(b){ o[b.id] = b.p; }); return o; }
function card(p, id){
  return '<li class="seat-card' + (id ? "" : " is-me") + '"><span class="player-line">' + avatarHTML(p) + '<span class="seat-main"><span class="seat-name"><b>' + RRG.nameHTML(p) + '</b></span><span class="al-level">' + (id ? '<i class="lv3-diff d-' + p.difficulty + '"></i>' + esc(RRG.t("sd.lv." + p.difficulty)) : esc(RRG.t("race.you"))) + "</span></span>" +
    (id ? '<button type="button" class="bot-remove" data-solo-remove="' + esc(id) + '" aria-label="' + esc(RRG.t("sd.removeBot") + ": " + p.name) + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button>' : "") + "</span></li>";
}
function paintBots(pop){
  var list = $("soloSeats"); if (!list) return; var i = RRG.identity() || {};
  list.innerHTML = mineBots.length ? card({ name: i.name || RRG.t("race.you"), avatarId: i.avatarId, look: i.look }, "") + mineBots.map(function(b){ return card(b.p, b.id); }).join("") : "";
  list.hidden = !mineBots.length; $("soloCount").textContent = (mineBots.length + 1) + " / " + BOTS_TO; $("soloAddBot").hidden = mineBots.length >= BOTS_TO - 1; if (pop && list.lastElementChild) list.lastElementChild.classList.add("row-pop");
}
function botsAre(l, pop){ mineBots = l; keepIn(BOTS_KEY, l.length ? { who: TPSeat.who(), bots: l } : null); if (root.TPGlide && $("setupPanel")) TPGlide.around($("soloPlayers"), function(){ paintBots(pop); }); else paintBots(pop); }
wh.bots = {
  html: function(){ return '<section class="lv3 al-players" id="soloPlayers"><div class="lv3-sec-head"><h3>' + esc(RRG.t("sd.lv.players")) + '</h3><span class="lv3-count" id="soloCount"></span><span class="lv3-spacer"></span>' + addHTML("soloAddBot", "soloAddBotBtn", "soloBotMenu", "data-solo-bot") + '</div><ul class="mp-list" id="soloSeats" hidden></ul></section>'; },
  wire: function(){
    paintBots();
    addWire("soloAddBot", "soloAddBotBtn", "soloBotMenu", "data-solo-bot", function(level){ var p = B.make(crowd(), level); if (!p || mineBots.length >= BOTS_TO - 1) return; botsAre(mineBots.concat({ id: botId(), p: p }), true); K.sfx("bot"); });
    $("soloSeats").onclick = function(ev){ var b = ev.target.closest("[data-solo-remove]"); if (!b) return; botsAre(mineBots.filter(function(x){ return x.id !== b.getAttribute("data-solo-remove"); })); K.sfx("leave"); $("soloAddBotBtn").focus({ preventScroll: true }); };
  },
  go: function(){
    if (!mineBots.length) return false;
    var s = clean(Object.assign({ n: wh.n, lv: wh.lv, w: wh.way, tr: wh.tr }, wh.set)), r = fresh(s), id = (RRG.user && RRG.user.uid) || "me", i = RRG.identity() || {}, pl = {}, at = Date.now(); if (!r) return true;
    pl[id] = { name: i.name || RRG.t("race.you"), avatarId: i.avatarId || "", look: i.look || null, isHost: true, online: true, joinedAt: at };
    mineBots.forEach(function(b, n){ pl[b.id] = Object.assign({}, b.p, { joinedAt: at + 1 + n }); });
    K.sfx("confirm"); X.listen(); sitAlone(id, { createdAt: at, hostId: id, status: "lobby", round: 1, game: "written", players: pl, play: { set: s, run: r } }); return true;
  }
};
function sitAlone(id, r){
  if (typeof firebase === "undefined") root.firebase = { database: { ServerValue: { TIMESTAMP: { ".sv": "timestamp" } } } };      // without a line there is no Firebase; its one word is needed
  mem = { id: id, store: TPAlone.store(r, function(){ if (!keepT) keepT = setTimeout(function(){ keepT = 0; aloneKeep(); }, 700); }) }; TPStudy.alone({ code: "ALONE", me: id, ref: mem.store.ref }); aloneKeep();
}
// Kept for a refresh, in this tab, for ten minutes.
function aloneKeep(no){ if (no === null){ clearTimeout(keepT); keepT = 0; mem = null; return keepIn(ALONE_KEY, null); } if (mem && solo()) keepIn(ALONE_KEY, { me: mem.id, who: TPSeat.who(), at: Date.now(), room: mem.store.read() }); }
root.addEventListener("pagehide", function(){ aloneKeep(); });
function aloneBack(){
  var s = get(ALONE_KEY), kind = ""; if (!s) return false; try { kind = performance.getEntriesByType("navigation")[0].type; } catch(e){}
  if (!(s.room && s.at > Date.now() - KEEP_MS && s.who === TPSeat.who() && /^(reload|back_forward)$/.test(kind))){ keepIn(ALONE_KEY, null); return false; }
  X.listen(); sitAlone(s.me, s.room); return true;
}
TPStudy.setup({ game: "written", cursors: false, at: function(){ return ""; }, zone: function(){ return "off"; },
  make: function(){ var s = K.goodSet(wh.set) ? wh.set : K.firstSet(); return { set: clean(Object.assign({ n: wh.n, lv: wh.lv, w: wh.rway, tr: wh.tr }, s)) }; },
  seat: function(){ var c = RRG.user && RRG.profile && RRG.profile.friendCode; return c ? { friendCode: c } : {}; },
  says: function(words, bad){
    if (wh.room) return words ? status(words) : undefined;
    wh.busy = bad ? "" : words; wh.told = bad ? words : ""; if (bad){ wh.step = "multi"; K.sfx("error"); } if (wh.chs || wh.busy) K.start(); },
  news: function(key, p){ more({ kind: "event", key: key, params: p }); },
  place: function(){ return wh.view === "with" ? "lobby" : wh.view === "withdone" ? "results" : ""; },
  inRoom: goIn, out: goOut, changed: function(){ if (wh.room) changed(); } });
RRG.onChange(function(){ if (wh.room && wh.view === "with") invites(); });
root.TPWhereTogether = { words: S, far: far, state: function(){ return { run: run(), my: my, item: run() && !run().over ? item(run()) : null }; } };
(function(){
  // by a friend's link, or by "Join" on an invite, which leaves the code in this tab
  var m = /[?&]code=([A-Z2-9]{6})(?:&|$)/i.exec(location.search), code = m ? m[1].toUpperCase() : "";
  try { code = sessionStorage.getItem("rrgJoinInvite") || code; sessionStorage.removeItem("rrgJoinInvite"); } catch(e){}
  // Not before it is known who is here: somebody signed in would be asked for a name like a stranger.
  (function go(n){ if (!RRG._authResolved && n < 80) return setTimeout(function(){ go(n + 1); }, 100); if (code) TPStudy.join(code, true); else if (TPRooms.brings("written") || !aloneBack()) TPStudy.back(); })(0);
})();
})(window);
