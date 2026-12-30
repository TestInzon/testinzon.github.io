/* one-lobby.js — v2.411.0 · one lobby at a time, and never left without being asked
   ─────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "when I create a lobby, ask the user that they will
   need to leave their existing lobby?" Until now a new lobby took you out of
   the old one without a word, and across games it didn't even do that: the old
   room kept a seat nobody sat in. Now, before a lobby is made or joined (code,
   link, a friend's invite, the bell), whoever still sits in another one is
   asked, in all three games and from every page that shows invites:
   · The question names the room, and what leaving costs only where it costs
     something: a match that is on, a room that passes on or closes.
   · Two answers. Staying leads back into the old lobby. Leaving really leaves:
     the seat, the host's place, the other tabs of the same person, and only
     when that has worked is the new lobby made.
   · Nothing is asked when the old room is gone, closed, or nobody has been
     active in it for 15 minutes (still-here.js; everybody in it away for as
     long, in a round too: then the seat is tidied up in passing).
     Nor when the lobby to join is full or closed: then nobody leaves anything.
   · Another tab knows by the device's own note (rrgActiveSession). Another
     device knows by users/<uid>/seat = { code, game, at }, which only its owner
     reads and writes: accounts only, no Firebase rules change.
   · A new lobby that can't be made after all offers the way back.

     TPRooms.move(code, say)      a game page, before it makes ("") or joins
                                  (code) a room: true = go on, the old one is left
     TPRooms.first(code, game)    a page with an invite, before it goes to the game
     TPRooms.stranded()           the new room failed: the way back to the old one
     TPRooms.sat(code, game)      a seat was taken here
     TPRooms.brings(game)         friends from a garage come along to this activity: its page makes the lobby by itself
     TPRooms.goneFrom(code)       my seat is gone: did I go myself? "moved" on to another
                                  lobby, "left" from another page or device, or ""
     TPRooms.out(code, id)        leaving from another page (session-menu.js): no question here
     TPRooms.why(code, words, say)  the same, said: that, or the page's own words */
(function(){
  "use strict";
  var AGREED_KEY = "tpRoomAgreed", LONG = 15 * 60000, FULL = 10;
  var S = {
    q: { en: "Leave your other lobby?", ko: "다른 로비에서 나갈까요?" },
    qOn: { en: "Leave your other game?", ko: "하던 게임에서 나갈까요?" },
    still: { en: "You're still in {game}, room {code}.", ko: "아직 {game} {code} 방에 있어요." },
    heir: { en: "{name} becomes the host.", ko: "{name}님이 호스트가 돼요." },
    ends: { en: "It closes when you leave.", ko: "나가면 그 방은 닫혀요." },
    on: { en: "Its match goes on without you.", ko: "경기는 나 없이 계속돼요." },
    onHeir: { en: "Its match goes on without you, and {name} becomes the host.", ko: "경기는 나 없이 계속되고, {name}님이 호스트가 돼요." },
    round: { en: "Its round ends for everyone, and {name} becomes the host.", ko: "진행 중인 라운드가 모두 끝나고, {name}님이 호스트가 돼요." },
    stay: { en: "Back to my lobby", ko: "내 로비로 돌아가기" }, stayOn: { en: "Back to my game", ko: "내 게임으로 돌아가기" }, here: { en: "Stay here", ko: "여기 있기" },
    make: { en: "Leave and create", ko: "나가고 새로 만들기" }, join: { en: "Leave and join", ko: "나가고 참가하기" },
    stuck: { en: "You couldn't be taken out of room {code} just now. Please try again.", ko: "지금은 {code} 방에서 나오지 못했어요. 다시 시도해 주세요." },
    shut: { en: "That lobby has closed, so you're still in yours.", ko: "그 로비는 닫혔어요. 지금 방에 그대로 있어요." },
    full: { en: "That lobby is full, so you're still in yours.", ko: "그 로비는 가득 찼어요. 지금 방에 그대로 있어요." },
    lost: { en: "The new lobby didn't open", ko: "새 로비가 열리지 않았어요" }, lostP: { en: "You've left room {code}, but you can still go back.", ko: "{code} 방에서는 나왔지만, 다시 들어갈 수 있어요." },
    back: { en: "Go back to {code}", ko: "{code} 방으로 돌아가기" }, no: { en: "Not now", ko: "나중에" }
  };
  // Friends studying together (study-room.js) are in a room too, but it isn't a game: the words of the
  // host's menu, of the menu on "Return to Session" and of an invite for them, on every page.
  var STUDY = {
    invited: { en: "{name} invited you to study {game} together", ko: "{name}님이 함께 공부하자고 초대했어요: {game}" },
    invitedYou: { en: "Invited you to study {game} together", ko: "함께 공부하자고 초대했어요: {game}" },
    session: { en: "Your friends are studying together. Tap to go back in", ko: "친구들이 함께 공부하고 있어요. 누르면 다시 들어가요" },
    line1: { en: "📖 Study {game} with me!", ko: "📖 {game}, 나랑 같이 공부해요!" },
    line2: { en: "🔑 Or open {game}, press Study together and enter the code {code}.", ko: "🔑 {game}에서 ‘함께 공부하기’를 누르고 코드 {code}를 입력해도 돼요." },
    "host.close": { en: "Close the room for everyone", ko: "모두의 방 닫기" },
    "host.closeQ": { en: "Close the room for everyone?", ko: "모두의 방을 닫을까요?" },
    "host.closeP": { en: "Everyone goes on studying alone, and room {code} is gone. Nobody loses any progress.", ko: "모두 혼자 공부하는 화면으로 돌아가고 {code} 방은 사라져요. 지금까지 공부한 것은 그대로 남아요." },
    "host.closeYes": { en: "Close the room", ko: "방 닫기" },
    "host.closed": { en: "{name} closed the room. Thanks for studying together!", ko: "{name}님이 방을 닫았어요. 함께 공부해 줘서 고마워요!" },
    "host.closedMe": { en: "You closed the room. Thanks for hosting!", ko: "방을 닫았어요. 진행해 줘서 고마워요!" },
    "host.rolesNote": { en: "A co-host can close the room too.", ko: "공동 호스트도 방을 닫을 수 있어요." },
    "quiet.ended": { en: "Nobody was active in room {code} for {min} minutes, so the study room closed.", ko: "{code} 방에서 {min}분 동안 아무 움직임이 없어서 함께 공부하는 방이 닫혔어요." }
  };
  // What is studied together there: { name, at, ic }, or null for a game.
  function studied(game){ var g = GAMES[game]; return g && g.study ? { name: g[lang()], at: g.at, ic: g.ic } : null; }
  function study(k, p){ return fill(STUDY[k][lang()], p); }
  var GAMES = { showdown: { en: "Fast & Victorious", ko: "빠른 승리", at: "fast-victorious.html" }, stamp: { en: "Stamp the Word", ko: "말씀 도장", at: "stamp.html" }, impostor: { en: "Impostor", ko: "임포스터", at: "impostor.html" }, origin: { en: "Origin", ko: "Origin", at: "origin.html", ic: "book", study: true }, written: { en: "What's that verse again?", ko: "그 구절이 뭐였더라?", at: "where.html", ic: "search", study: true } };

  function lang(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0 ? "ko" : "en"; }
  function fill(s, p){ return s.replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] != null ? p[x] : ""; }); }
  function w(k, p){ return fill(S[k][lang()], p); }
  function gameOf(room){ return GAMES[(room || {}).game] ? room.game : "showdown"; }
  function store(v){ try { if (v === undefined) return sessionStorage.getItem(AGREED_KEY) || ""; if (v) sessionStorage.setItem(AGREED_KEY, v); else sessionStorage.removeItem(AGREED_KEY); } catch(e){} return ""; }

  // ── What the old room is like ──
  function people(room){ var ps = room.players || {}; return Object.keys(ps).filter(function(k){ return ps[k] && !ps[k].isBot; }); }
  function away(p, now){ return p.online === false ? now - (p.offlineSince || 0) : 0; }
  // "" = not in it any more; "old" = everybody has been away for long; "in" = still in it
  function state(room, id, now){
    var ps = (room || {}).players || {};
    if (TPSeat.over(room) || !ps[id]) return "";
    return people(room).every(function(k){ return away(ps[k], now) > LONG; }) ? "old" : "in";
  }
  // Is a match on that I'd drop out of? Not while its last results stand, nor for someone waiting for the next one.
  function matchOn(room, id){
    var me = (room.players || {})[id] || {}, st = room.status, set = room.settings || {};
    if (room.game === "impostor") return st === "playing" && (room.imp || {}).phase !== "results" && !me.spectator;
    if (me.late && me.late === (room.round || 1) - (room.matchRound || 1) + 1) return false;
    if (st === "starting" || st === "playing") return true;
    return (st === "finished" || st === "scoreboard") && !set.whole && (room.matchRound || 1) < (room.matchRounds || set.roundsTotal || 1);
  }
  function cost(room, id, heirOf){
    var on = matchOn(room, id), host = room.hostId === id, heir = host ? heirOf(room, id) : "";
    if (!host) return on ? "on" : "";
    if (!heir) return "ends";
    return room.game === "impostor" && room.status === "playing" && (room.imp || {}).phase !== "results" ? "round" : on ? "onHeir" : "heir";
  }
  window.TPRoomsCore = { state: state, matchOn: matchOn, cost: cost, say: w, S: S, GAMES: GAMES, STUDY: STUDY, study: study, studied: studied, LONG: LONG };
  if (!document.body && !document.head) return;

  // ── Still in another room? ── this page's own, the device's note, the account's
  async function held(code){
    if (!window.TPSeat) return null;
    await TPSeat.settled();
    var id = TPSeat.uid(), list = [], add = function(s){ if (s && s.code && s.code !== code && !list.some(function(x){ return x.code === s.code; })) list.push({ code: s.code, playerId: s.playerId || id, live: !!s.live, far: !!s.far, game: GAMES[s.game] ? s.game : "showdown" }); };
    add(TPSeat.here()); add(TPSeat.mine());
    if (TPSeat.who()){ var far = await TPSeat.look("users/" + id + "/seat"); if (far) add({ code: String(far.code || ""), game: far.game, far: true }); }
    for (var i = 0; i < list.length; i++){
      var h = list[i], room = await TPSeat.look("rooms/" + h.code), st = room === undefined ? "in" : state(room, h.playerId, Date.now());
      if (st === "in"){
        h.room = room || null; h.game = room ? gameOf(room) : h.game;
        if (!room && h.far) continue;   // no answer, and only the account's older note says so
        return h;
      }
      if (st === "old") await TPSeat.moveOut(h.code, h.playerId);
    }
    return null;
  }

  // ── The question ── in the look of "Still here?" (still-here.css)
  var el = null, off = null, before = null;
  function sheet(){
    if (document.querySelector('link[href*="still-here.css"]')) return Promise.resolve();
    var me = document.querySelector('script[src*="one-lobby.js"]'), v = me ? (me.getAttribute("src").split("?")[1] || "") : "", l = document.createElement("link");
    l.rel = "stylesheet"; l.href = "still-here.css" + (v ? "?" + v : "");
    return new Promise(function(r){ l.onload = l.onerror = r; setTimeout(r, 2500); document.head.appendChild(l); });
  }
  function build(){
    if (el) return;
    el = document.createElement("div"); el.className = "still-ask one-ask"; el.hidden = true; el.dataset.mode = "one";
    el.innerHTML = '<div class="still-card" role="alertdialog" aria-modal="true" aria-labelledby="oneT" aria-describedby="oneP"><div class="still-face"><span class="still-av"></span></div>' +
      '<h2 class="still-t" id="oneT"></h2><p class="still-p" id="oneP"></p><div class="still-btns"><button type="button" class="primary still-yes" data-one="stay"></button><button type="button" class="still-no" data-one="go"></button></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-one]"); if (b) answer(b.getAttribute("data-one")); });
    el.addEventListener("keydown", function(e){
      if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); answer("close"); }
      if (e.key === "Tab"){ var bs = el.querySelectorAll("button"); e.preventDefault(); bs[document.activeElement === bs[0] ? 1 : 0].focus(); }
    });
  }
  function answer(a){
    if (!off) return;
    var f = off; off = null;
    el.classList.remove("on");
    setTimeout(function(){ if (!off) el.hidden = true; }, 220);
    try { if (before && before.isConnected) before.focus({ preventScroll: true }); } catch(e){}
    f(a);
  }
  async function show(words, me){
    await sheet(); build();
    el.querySelector(".still-t").textContent = words[0]; el.querySelector(".still-p").textContent = words[1];
    el.querySelector(".still-yes").textContent = words[2]; el.querySelector(".still-no").textContent = words[3]; el.querySelector(".still-no").hidden = !words[3];
    var face = el.querySelector(".still-face"), pic = me && typeof avatarHTML === "function" ? avatarHTML(me) : "";
    face.hidden = !pic; el.querySelector(".still-av").innerHTML = pic;
    before = document.activeElement; el.hidden = false; void el.offsetWidth; el.classList.add("on");
    try { el.querySelector(".still-yes").focus({ preventScroll: true }); } catch(e){}
    try { if (window.TPSfx) TPSfx.play("ready"); } catch(e){}
    return new Promise(function(r){ off = r; });
  }
  function url(h){ return GAMES[h.game].at + "?code=" + h.code; }
  function goTo(u){ if (typeof rrgGo === "function") rrgGo(u); else window.location.replace(u); }
  // "go", or "stay" (and on the way back already), or "close"
  async function ask(h, code){
    var room = h.room, id = h.playerId, me = room && room.players[id], c = room ? cost(room, id, TPSeat._heirOf) : "", on = !!room && matchOn(room, id), heir = room && room.hostId === id ? TPSeat._heirOf(room, id) : "";
    var a = await show([w(on ? "qOn" : "q"), w("still", { game: GAMES[h.game][lang()], code: h.code }) + (c ? " " + w(c, { name: heir ? room.players[heir].name || "" : "" }) : ""),
      w(h.live ? "here" : on ? "stayOn" : "stay"), w(code ? "join" : "make")], me);
    if (a === "stay" && !h.live) goTo(url(h));
    return a;
  }

  // ── Leaving the old one ──
  var last = null;
  async function leave(h, why){
    if (TPSeat.who()) await TPSeat.look("users/" + TPSeat.uid() + "/seat", "PUT", { code: "", from: h.code, why: why || "moved", at: Date.now() });   // another device in that room says why it let go
    if (h.live){ await TPSeat.letGo(); last = h; return true; }
    if (!(await TPSeat.moveOut(h.code, h.playerId, why))) return false;
    last = why ? null : h; return true;
  }
  var busy = false;
  // One question at a time: a second press while it stands does nothing.
  async function once(f){ if (busy) return false; busy = true; try { return await f(); } finally { busy = false; } }

  /* A ghost admin (status.js) can't sit in a room unseen: asked first, and going in ends it */
  async function seen(){
    if (!window.TPStatus || !TPStatus.known) return true;
    await TPStatus.known();
    return !TPStatus.ghost() || await TPStatus.ghostSays("room") === "go";
  }

  async function move(code, say){
    last = null;
    if (!(await seen())) return false;
    var h = await held(code), yes = store(); store("");
    if (!h) return true;
    if (yes !== h.code && await ask(h, code) !== "go") return false;
    if (await leave(h)) return true;
    if (say) say(w("stuck", { code: h.code }));
    return false;
  }
  // A page with an invite asks where the press was, so the invite stays when they stay.
  async function first(code, game){
    if (!(await seen())) return false;
    var h = await held(code);
    if (!h) return true;
    if (code){
      var to = await TPSeat.look("rooms/" + code), no = to === undefined ? "" : TPSeat.over(to) ? "shut" : Object.keys(to.players || {}).length >= FULL && !to.players[TPSeat.uid()] ? "full" : "";
      if (no && typeof RRG !== "undefined" && RRG.toast){ RRG.toast(w(no)); return false; }   // Origin has no such line: the game's page says it
    }
    if (await ask(h, code) !== "go") return false;
    store(h.code);
    return true;
  }

  async function stranded(){
    var h = last; last = null;
    if (!h) return;
    var room = await TPSeat.look("rooms/" + h.code);
    if (TPSeat.over(room) || !people(room).length || off) return;
    if (await show([w("lost"), w("lostP", { code: h.code }), w("back", { code: h.code }), w("no")], null) === "stay") goTo(url(h));
  }
  /* Friends who were together in a garage go on together (visit-live.js): whoever chose the activity makes its lobby, and its code goes back into the
     garage's room, where the others wait for it. note: { room, game, ts }, kept in this tab for two minutes. room "": nobody comes along */
  function brings(game){ var n = null; try { n = JSON.parse(sessionStorage.getItem("tp_bring") || "null"); } catch(e){} return n && Date.now() - n.ts < 120000 && (!game || n.game === game) ? n : null; }
  function bring(code, game){
    var n = brings(game || "showdown"); if (!n) return; try { sessionStorage.removeItem("tp_bring"); } catch(e){}
    if (/^[A-Z2-9]{6}$/.test(n.room || "")) (function again(i){ TPSeat.look("rooms/" + n.room + "/go/code", "PUT", code).then(function(ok){ if (ok === undefined && i < 3) setTimeout(function(){ again(i + 1); }, 1500); }); })(0);
  }
  function sat(code, game){
    bring(code, game);
    last = null;
    if (!TPSeat.who() || !code) return;
    TPSeat.look("users/" + TPSeat.uid() + "/seat", "PUT", { code: code, game: game || "showdown", at: Date.now() });
  }
  async function goneFrom(code){
    if (!window.TPSeat || !TPSeat.who()) return "";
    var s = await TPSeat.look("users/" + TPSeat.uid() + "/seat");
    return !s || s.code === code ? "" : s.from === code ? (s.why === "left" ? "left" : "moved") : s.code ? "moved" : "";
  }

  window.TPRooms = {
    move: function(code, say){ return once(function(){ return move(code || "", say); }); },
    first: function(code, game){ return once(function(){ return first(code || "", game); }); },
    why: function(code, words, say){ return goneFrom(code).catch(function(){ return ""; }).then(function(why){ say(why && typeof RRG !== "undefined" ? RRG.leftWords(why, code) : words); }); },
    out: function(code, id){ return leave({ code: code, playerId: id }, "left"); },
    say: function(words){ return show(words, null); },      /* the same window for another question: [title, text, stays, goes]; "" goes: only the first button */
    stranded: stranded, sat: sat, brings: brings, goneFrom: goneFrom, held: held
  };
})();
