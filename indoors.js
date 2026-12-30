/* indoors.js · what one does in the houses of the village, and who answers when one knocks
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Start on all of it": doors that open, a reason to come in, and a kind answer at the others. village-rooms.js draws the rooms, room-core.js walks in them.
     const R = TPIndoors({ V, near, host, play, riding, seated, seat, spy, dark, calm })
        seat(bench)  registers a seat the way every bench is (square.js)     spy()  the telescope     dark()  is it night
     R.knock(i)   as if somebody pressed it there       R.verse()  which verse the open Book on the table shows       R.step(dt)  once a picture       R.end()
   In the Queenslander the Book lies open: one reads a verse and says it, from whatever the player's own setting asks (verse-source.js). In the beach box a telescope looks out over the water. In the
   homestead stands a piano: every press plays the next line of a little tune. Seats are benches like all others, so friends see one sit.
   Checked by tests/check-v2-rooms.js and tests/rooms.mjs */
(function(root){
"use strict";
var IC = { book: "<path d='M12 6.500C10 4.800 7 4.300 3.500 4.500v13.500c3.500-.2 6.500.3 8.500 2 2-1.700 5-2.200 8.500-2V4.500C17 4.300 14 4.800 12 6.500zM12 6.500V20'/>", look: "<path d='M3.500 10.500l12-4.500 2 5-12 4.500zM15.800 6.800l3.200-1.200 1.700 4.300-3.200 1.200M10.500 13.500l-2 7M11.500 13.200l3 7.300'/>", play: "<path d='M9 17.500V5.500l10-2v12'/><circle cx='6.500' cy='17.500' r='2.500'/><circle cx='16.500' cy='15.500' r='2.500'/>", knock: "<path d='M6 20.500V4.500h12v16M3.500 20.500h17M14.500 12.500v.1'/>" };
var W = {
  read: ["Read", "읽기"], look: ["Look out", "내다보기"], play: ["Play the piano", "피아노 치기"], knock: ["Knock", "노크하기"],
  open: ["The Book lies open here", "여기 말씀이 펼쳐져 있어요"], said: ["Sealed with the Word!", "말씀으로 인쳤어요!"], miss: ["Almost! Read it once more", "거의 다 됐어요! 한 번 더 읽어 봐요"],
  home: ["Nobody has to knock here. Come in!", "노크하지 않아도 돼요. 들어오세요!"]
};
/* who is home: by day and by night, the friendliest street there is */
var DAY = [
  ["“Coming! Oh, a visitor! Lovely to see you.”", "“나가요! 어머, 손님이네요! 정말 반가워요.”"],
  ["“G’day! I’m up to my elbows in dough. Come by for bread later!”", "“안녕하세요! 지금 반죽하느라 손이 바빠요. 나중에 빵 먹으러 오세요!”"],
  ["“Just a moment! … I was reading chapter 7 aloud. What a day it will be!”", "“잠깐만요! … 7장을 소리 내어 읽고 있었어요. 그날이 정말 기대돼요!”"],
  ["“Is that you? I hoped it was. Have a beautiful day out there!”", "“당신이에요? 그럴 줄 알았어요. 오늘도 좋은 하루 보내요!”"],
  ["“Hello, hello! The kettle is on. Next time bring a friend!”", "“안녕, 안녕! 물이 끓고 있어요. 다음엔 친구도 데려와요!”"],
  ["“Mind the flowers, I only watered them just now. Thank you for saying hello!”", "“꽃 조심하세요, 방금 물을 줬거든요. 인사해 줘서 고마워요!”"],
  ["“A verse a day, that’s how I learned a whole chapter. You can too!”", "“하루에 한 구절씩, 그렇게 한 장을 다 외웠어요. 당신도 할 수 있어요!”"],
  ["“Oh, I can’t open, I’m painting the ceiling! But you made me smile.”", "“천장을 칠하느라 문을 못 열어요! 그래도 덕분에 웃었어요.”"],
  ["“The Queenslander’s door is always open, go and have a look inside!”", "“계단 위 나무집은 늘 열려 있어요. 들어가서 구경해 보세요!”"],
  ["“Was that you knocking? Best sound of my morning.”", "“방금 노크했어요? 오늘 들은 소리 중에 제일 좋아요.”"]];
var NIGHT = [
  ["“Good evening! Look up before you go in, the stars are out.”", "“좋은 저녁이에요! 들어가기 전에 하늘을 봐요, 별이 떴어요.”"],
  ["“Who’s there so late? Ah, a friend. Sleep well!”", "“이렇게 늦게 누구세요? 아, 친구네요. 잘 자요!”"],
  ["“Shh, the little ones are asleep. But I’m glad you came by.”", "“쉿, 아이들이 자고 있어요. 그래도 들러 줘서 기뻐요.”"],
  ["“I leave a light on for whoever is still on their way. Good night!”", "“아직 길 위에 있는 사람을 위해 불을 켜 둬요. 잘 자요!”"],
  ["“One more verse, then bed. Which one is yours tonight?”", "“한 구절만 더 읽고 자려고요. 오늘 밤 당신의 구절은 뭐예요?”"]];
/* the piano's tune, line by line: five notes, which always sound well together */
var TUNE = [[0, 2, 3, 2, 4, 3], [3, 4, 3, 2, 0, 1, 2], [0, 2, 3, 2, 4, 3], [2, 1, 0, 1, 2, 0], [4, 4, 3, 2, 3, 4, 3], [2, 3, 2, 1, 0, 2, 0]];
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; } function t(k){ return W[k][ko() ? 1 : 0]; }
root.TPIndoors = function(o){
  var V = o.V, near = o.near, R = V.rooms, ids = [], dead = false, timers = [], book = null; if (!R) return null;
  function add(e){ ids.push(e.id); near.add(e); }
  function later(f, ms){ timers.push(setTimeout(function(){ if (!dead) f(); }, ms)); }
  function inside(e){ return function(){ return !!R.inside && R.inside === e && !o.riding() && !o.seated(); }; }
  /* ── seats ── the cushions under the window, the armchair, the kitchen chairs: each for one */
  R.list.forEach(function(e){ var r = e.r, U = "room" + e.i;
    (r.seats || []).forEach(function(s, k){ var p = e.to(s[0], s[1]), q = e.turn(s[3]), b = { id: U + "s" + k, q: q, at: [p[0], p[2]], front: null, h: s[2] * e.h.s, half: .3, room_: true, over: function(){ return b.h + "o"; }, room: function(){ var hit = false; V.G.people.forEach(function(x){ if (x && x !== V.G.me && Math.hypot(x.x - b.at[0], x.z - b.at[1]) < .5 && Math.abs(x.y - e.floor) < 1.4) hit = true; }); return hit ? null : { at: [b.at[0], b.at[1]], a: 0, by: null }; } };
      if (s.length > 4){ var f_ = e.to(s[4], s[5]); b.front = [f_[0], f_[2]]; b.side = true; }
      for (var d = .62; d < 1.5 && !b.front; d += .1){ var x = b.at[0] + Math.sin(q) * d, z = b.at[1] + Math.cos(q) * d; if (V.map.free(x, z)) b.front = [x, z]; } if (!b.front) b.front = [b.at[0], b.at[1]]; V.benches.push(b); add({ id: b.id, at: b.at, idle: true, r: 1.5, icon: o.seatIcon, word: o.sitWord, can: function(){ return inside(e)() && !!b.room(); }, go: function(){ o.seat(b); } }); });
    function thing(k, icon, word, at, go){ var p = e.to(at[0], at[1]); add({ id: U + k, at: [p[0], p[2]], r: 1.55, icon: icon, word: word, can: inside(e), go: function(){ go(e, p); } }); }
    if (r.read) thing("read", IC.book, W.read, r.read, read); if (r.look) thing("look", IC.look, W.look, r.look, look); if (r.play) thing("play", IC.play, W.play, r.play, play); });
  /* ── the Book on the table ── */
  function verse(){ if (book) return book; try { book = root.TPVerses ? TPVerses.next([], Math.random) : ""; } catch(x){} return book = book || "21:4"; }
  function read(e, p){
    if (!root.TPWorld || !TPWorld.recite) return; var k = verse(), src = null; try { src = TPVerses.now(); } catch(x){} o.play("stPage"); var f = null;
    if (root.TPFloat) f = TPFloat({ V: V, host: o.host, at: [p[0], p[2]], high: .95, near: 3, calm: o.calm, play: o.play, label: t("open"), quiet: true, cam: false, done: function(){} });
    TPWorld.recite({ keys: [k], whole: true, f: f || undefined, tr: src && src.goal && src.keys.indexOf(k) >= 0 ? src.goal.tr : "", title: function(at){ return at === "done" ? t("said") : at === "miss" ? t("miss") : t("open"); }, right: function(){ book = null; return ""; }, typed: function(tr){ if (root.TPVerses) TPVerses.learnt([k], tr); return ""; }, done: function(ok){ if (ok) near.did("readroom"); } });
  }
  /* ── the telescope ── out of the front, where the water is */
  function look(e){ var q = e.turn(0); V.look.to.yaw = V.look.yaw + turn(V.look.yaw, q + Math.PI); V.look.to.pitch = .04; o.spy(); }
  function turn(a, b){ var d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }
  /* ── the piano ── */
  var line = 0, busy = 0; function play(){ var n = performance.now(); if (n < busy) return; var L = TUNE[line++ % TUNE.length]; busy = n + L.length * 190; L.forEach(function(s, i){ later(function(){ o.play("correct", { step: s, quiet: true }); }, i * 190); }); }
  /* ── the other doors ── the nearest one that is shut, if somebody stands at it */
  var town = V.yard && V.yard.town, SHUT = town ? town.all.filter(function(h){ return !h.plan.room && h.plan.bell; }) : [], at = null, wait = 0, told = {}, said = -1;
  function knock(h){
    var L = o.dark() ? NIGHT : DAY, i; do { i = Math.floor(Math.random() * L.length); } while (L.length > 1 && L[i] === said); said = L[i]; o.play("knock"); told[h.i] = performance.now();
    later(function(){ if (o.dark() && town.night) town.night(h.i, 1); near.say(said, { of: "knock", rank: 2, ms: 5200 }); o.play("chat", { soft: true }); }, 900); }
  function door(){ var m = V.G.me, b = null, d = 3; if (m && !o.riding()) for (var i = 0; i < SHUT.length; i++){ var h = SHUT[i]; if (h.gone || Math.abs(h.x - m.x) > 9 || Math.abs(h.z - m.z) > 9) continue; var p = h.at(h.plan.bell), r = Math.hypot(p[0] - m.x, p[2] - m.z); if (r < d && Math.abs(p[1] - m.y) < 1.2){ d = r; b = h; } }
    if (b === at) return; at = b; if (!b) return near.drop("knock"); var q = b.at(b.plan.bell); near.add({ id: "knock", at: [q[0], q[2]], r: 1.7, idle: true, icon: IC.knock, word: W.knock, can: function(){ return !o.riding() && !o.seated() && performance.now() - (told[b.i] || -1e9) > 6500; }, go: function(){ knock(b); } }); }
  R.heard = function(what, x, z){ var m = V.G.me; if (!m) return; var far = Math.hypot(m.x - x, m.z - z) > 3.5; if (what === "open") o.play("doorUp", { soft: true }); else if (!far) o.play("rideKnock", { soft: true }); };
  return { knock: function(i){ var h = SHUT.filter(function(h){ return h.i === i; })[0]; if (h) knock(h); }, verse: verse, get door(){ return at; }, tune: play,
    step: function(dt){ if ((wait -= dt) > 0) return; wait = .3; door(); },
    end: function(){ dead = true; R.heard = null; timers.forEach(clearTimeout); ids.forEach(function(i){ near.drop(i); }); near.drop("knock"); V.benches = V.benches.filter(function(b){ return !b.room_; }); } };
};
root.TPIndoors.WORDS = { W: W, DAY: DAY, NIGHT: NIGHT };
})(typeof window !== "undefined" ? window : globalThis);
