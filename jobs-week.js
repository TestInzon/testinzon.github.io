/* jobs-week.js · the noticeboard's job of the week, with friends
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "some tasks that they can invite friends to do (like get this many fish, but they invite a friend so the total is split among them before an epic notification appears
   when they complete it which then waypoints them to the merchant whos looking for the fish who will buy the fish for more than what they usually sell them for with regular merchants, and this
   mission recharges every week)". The plan: 13pages/friends-together/JOBS.md, sections 5, 6 and 9.

   · Three jobs take turns, a new one every Monday, 00:00 in Sydney for everybody: the big fish order, one chapter together, the travelling letter. Each can be done alone too, in a smaller size.
   · Whoever begins asks up to three friends. They see it on their board, in the bell and as the gold mark, and join on any day of the week. Nobody has to be there at the same time.
   · Nothing can be lost and nobody is compared: only the total is shown. A week that ends too early gives everybody their fish back. Everybody gets the same.
   · What one has done stands in the account (house/jobs/wk, shells.js "week") and is told on one's OWN profile, users/<me>/profile/jobs/w<week>, which only friends read and nobody else writes, as
     with stickers and waves (app-common.js, RRG.weekNote). So no Firebase rule had to change. Friends of the one who began it needn't be friends with each other: that one's page passes the parts on:
        who began it: { j, at, till, to: { <friend>: when asked }, p: my part, all: { <friend>: their part, as last seen }, end: { at, who: { <uid>: 1 } those who share, alone } }      a friend: { j, at, of: who began it, p }
     A part p: so many fish; the verses of the chapter as bits; { x: 1, a0: when, … } the stretches of the letter's way.
   · Off in one step: S.JOBS_TOGETHER = false in square.js. The rest of the board stays.
   The core below has no page and no clock: tests/check-v2-jobs-week.js runs it. The page: TPJobsWeek(o, H), made by jobs.js; H: what it lends. */
(function(root){
"use strict";
var DAY = 86400000, W0 = 2974 /* the week of 28 Dec 2026 */, TURN = ["fish", "chapter", "letter"], SIZE = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21], ALONE = 7;
var LONG = ["21:4", "7:17", "5:9", "21:3", "14:6", "1:3", "3:20", "22:17", "7:9", "19:7"], STOPS = ["postie", "lake", "mountain", "harvest", "circuit"], LEGS = STOPS.length - 1, FRIENDS = 3, REST = 20 * 3600000;
function num(v){ return typeof v === "number" && isFinite(v) ? v : 0; }
/* the week, counted from Mondays, by the day it is in Sydney, summer time and all; till: the moment it ends */
var said = {}; function weekOf(ms){
  var h = Math.floor(ms / 900000); if (said.h === h) return said.w; var d = {}; new Intl.DateTimeFormat("en-US", { timeZone: "Australia/Sydney", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(ms)).forEach(function(x){ d[x.type] = +x.value; });
  said = { h: h, w: Math.floor((Date.UTC(d.year, d.month - 1, d.day) / DAY + 3) / 7) }; return said.w;
}
function till(w){ var a = ((w + 1) * 7 - 3) * DAY; for (var h = 11; h > 9; h--){ var x = a - h * 3600000; if (weekOf(x) === w + 1 && weekOf(x - 1) === w) return x; } return a - 10 * 3600000; }
function turn(w, n){ return ((w - W0) % n + n) % n; }
function jobOf(w){ return TURN[turn(w, 3)]; }      function round(w){ return Math.max(0, Math.floor((w - W0) / 3)); }
function chapter(w){ return round(w) % 22 + 1; }    function verse(w){ return LONG[round(w) % LONG.length]; }
/* parts, made whole and put together: whatever was seen of one's part only ever grows */
function legs(p){ var o = {}; if (p && typeof p === "object") for (var i = 0; i < LEGS; i++) if (num(p["a" + i])) o["a" + i] = p["a" + i]; return o; }
function plain(j, p){ return j === "letter" ? legs(p) : Math.max(0, Math.floor(num(p))); }
function join(j, a, b){ a = plain(j, a); b = plain(j, b); return j === "fish" ? Math.max(a, b) : j === "chapter" ? (a | b) : Object.assign({}, b, a); }
function some(j, p){ return j === "letter" ? Object.keys(legs(p)).length > 0 : plain(j, p) > 0; }
function bits(v){ var n = 0; for (; v; v = v >>> 1) n += v & 1; return n; }
/* how far they are together. P: the amounts (shells.js) */
function whole(j, w, parts, P){
  var L = Object.keys(parts), alone = L.length < 2, have = 0, need, all = 0, by = {}; if (j === "fish"){ need = alone ? P.orderAlone : P.orderAll; L.forEach(function(u){ have += plain(j, parts[u]); }); }
  else if (j === "chapter"){ need = SIZE[chapter(w) - 1]; if (alone) need = Math.min(need, ALONE); L.forEach(function(u){ all |= plain(j, parts[u]); }); have = bits(all); }
  else { need = alone ? 2 : LEGS; L.forEach(function(u){ by = join(j, by, parts[u]); }); while (have < need && by["a" + have]) have++; }
  return { have: Math.min(have, need), need: need, done: have >= need, alone: alone, all: all, by: by };
}
function sharers(parts, P){ var o = {}; Object.keys(parts).forEach(function(u){ if (num(parts[u]) >= P.orderLeast) o[u] = 1; }); return o; }
/* all of it, as I see it. me: my uid; wk: my own (house/jobs/wk) ; notes: { uid: what stands on their profile/jobs } */
function view(me, wk, notes, P, now){
  var key = "w" + wk.k, host = wk.of || me, h = (notes[host] || {})[key] || null, j = wk.j, parts = {}, v; if (h && h.j !== j) h = null;
  if (host !== me) parts[host] = plain(j, h && h.p); else Object.keys(h && h.to || {}).forEach(add); if (h) Object.keys(h.all || {}).forEach(add);
  function add(u){ if (u === me || u === host || parts[u] !== undefined) return; var n = (notes[u] || {})[key], a = (h.all || {})[u], on = n && n.of === host && n.j === j; if (on || a !== undefined) parts[u] = join(j, on ? n.p : 0, a); }
  parts[me] = plain(j, wk.p); v = whole(j, wk.k, parts, P); v.host = host; v.mine = host === me; v.parts = parts; v.who = Object.keys(parts); v.note = h; v.end = h && h.end || null; v.sharing = v.end && v.end.who || (j === "fish" ? sharers(parts, P) : {});
  if (v.end){ v.done = true; v.alone = !!v.end.alone; if (v.alone) v.need = v.have = j === "fish" ? P.orderAlone : j === "chapter" ? ALONE : 2; else v.have = v.need; }
  v.shares = Math.max(1, Object.keys(v.sharing).length); v.out = j === "fish" && !v.alone && !v.sharing[me];      // whoever came too late, or brought too few, gets theirs back
  /* the fish are shared out the same for everybody. While one of those who were asked might still have a share that only the page of whoever began it knows of, that page has the last word; a week later it is taken as it stands */
  v.waits = v.done && !v.end && j === "fish" && !v.mine && weekOf(now) === wk.k && [host].concat(Object.keys(h && h.to || {})).some(function(u){ return u !== me && !v.sharing[u]; }); return v;
}
/* what my profile should say; null: as it stands */
function note(v, wk, was, now){
  var o; if (!v.mine) o = { j: wk.j, of: v.host, at: was && was.at || now, p: told(wk.j, wk.p) };
  else { o = { j: wk.j, at: was && was.at || now, till: till(wk.k), p: told(wk.j, wk.p) }; if (was && was.to) o.to = was.to; v.who.forEach(function(u){ if (u !== v.host) (o.all = o.all || {})[u] = told(wk.j, v.parts[u]); }); if (was && was.end) o.end = was.end; else if (v.done){ o.end = { at: now }; if (Object.keys(v.sharing).length) o.end.who = v.sharing; if (v.alone) o.end.alone = 1; } }
  return same(o, was) ? null : o;
}
function told(j, p){ return j === "letter" ? Object.assign({ x: 1 }, legs(p)) : plain(j, p); }
function same(a, b){ if (typeof a !== "object" || !a || !b || typeof b !== "object") return a === b; var k = Object.keys(a); return k.length === Object.keys(b).length && k.every(function(x){ return same(a[x], b[x]); }); }
/* who asks me: { uid: { at, j, k } }, this week's, not over yet */
function asks(me, w, notes, wk){ var o = {}; Object.keys(notes).forEach(function(u){ var n = (notes[u] || {})["w" + w]; if (u !== me && n && !n.of && num((n.to || {})[me]) && !n.end && n.j === jobOf(w) && !(wk && wk.k === w && wk.of === u)) o[u] = { at: n.to[me], j: n.j, k: w }; }); return o; }
/* may I still go over to a friend's? as long as nobody has joined mine, and it isn't handed in; what I have comes along */
function free(v, wk, w){ return !wk || wk.k !== w || !wk.paid && !v.done && v.mine && v.who.length < 2; }
/* the letter: whose turn. A stretch for each, in turns; after most of a day whoever is there may carry it on */
function mayCarry(v, me, now){ if (v.done || v.alone || !v.have) return !v.done; var a = "a" + (v.have - 1), at = num((v.parts[me] || {})[a]); return !at || now - at > REST; }
var CORE = { W0: W0, TURN: TURN, SIZE: SIZE, LONG: LONG, STOPS: STOPS, LEGS: LEGS, ALONE: ALONE, FRIENDS: FRIENDS, REST: REST, weekOf: weekOf, till: till, jobOf: jobOf, chapter: chapter, verse: verse, join: join, some: some, plain: plain, whole: whole, view: view, note: note, asks: asks, free: free, mayCarry: mayCarry, same: same };
root.TPJobsWeekCore = CORE; if (typeof module !== "undefined") module.exports = CORE; if (typeof document === "undefined") return;

var W = {
  week: ["This week with friends", "이번 주, 친구와 함께"], help: ["I’ll help", "같이 할게요"], take: ["I’ll do it", "할게요"], ask: ["Ask friends", "친구 부르기"], asked: ["Asked", "불렀어요"], in_: ["Helping", "함께하는 중"], asks: ["{name} asks for your help", "{name}님이 같이 하자고 해요"], who: ["Who shall help?", "누구와 함께할까요?"], three: ["Up to three friends. They can join any day this week.", "친구 세 명까지, 이번 주 언제든 함께할 수 있어요."],
  none: ["No friends yet. Add one with their code, then you can ask them here.", "아직 친구가 없어요. 친구 코드로 추가하면 여기서 부를 수 있어요."], guest: ["With an account you can ask friends to help.", "계정이 있으면 친구를 부를 수 있어요."], shared: ["{n} shells, shared by everybody who helps", "조가비 {n}개를 돕는 모두가 똑같이 나눠요"], split: ["{n} shells, shared out the same for everybody.", "조가비 {n}개를 모두 똑같이 나눠 가져요."], each: ["{n} shells for each of you.", "한 사람에 조가비 {n}개씩."], alone: ["By yourself, {n} are enough.", "혼자라면 {n}마리면 돼요."], alone7: ["By yourself, {n} verses are enough.", "혼자라면 {n}구절이면 돼요."], alone2: ["By yourself, two stretches are enough.", "혼자라면 두 구간이면 돼요."], least: ["Bring at least {n} fish to share in it.", "{n}마리 이상 보태면 함께 나눠요."],
  of: ["{n} of {t}", "{t} 중 {n}"], ofFish: ["{n} of {t} fish", "{t}마리 중 {n}마리"], ofVerse: ["{n} of {t} verses", "{t}구절 중 {n}구절"], ofLeg: ["{n} of {t} stretches", "{t}구간 중 {n}구간"], way: ["Show me the way", "길 안내 받기"], off: ["Stop showing the way", "길 안내 끄기"], put: ["Put it back", "돌려놓기"], done: ["Done", "완료"], old: ["From last week", "지난주부터"],
  crate: ["New fish go into the crate", "새 물고기를 상자에 넣기"], add: ["Put my {n} fish in the crate", "내 물고기 {n}마리 상자에 넣기"], hand: ["Give the crate", "상자 건네기"], read: ["Read it out", "함께 읽기"], say: ["Say a verse of it", "한 구절 외우기"], carry: ["Take the letter", "편지 들고 가기"], pass: ["Pass it on", "편지 넘겨주기"], turn: ["Your stretch is done. Now it’s a friend’s turn.", "내 구간은 끝났어요. 이제 친구 차례예요."], bring: ["Carry the letter to: {x}", "편지 전하러 갈 곳: {x}"], fetch: ["The letter waits here: {x}", "편지가 기다리는 곳: {x}"],
  added: ["{name} added {n} fish. {h} of {t}!", "{name}님이 {n}마리를 보탰어요. {t}마리 중 {h}마리!"], added1: ["{name} added a fish. {h} of {t}!", "{name}님이 한 마리를 보탰어요. {t}마리 중 {h}마리!"], saidOne: ["{name} said a verse. {h} of {t}!", "{name}님이 한 구절을 외웠어요. {t}구절 중 {h}구절!"], went: ["{name} carried the letter on.", "{name}님이 편지를 다음 곳까지 가져갔어요."], joined: ["{name} is helping!", "{name}님이 함께해요!"], some: ["A friend", "친구"],
  back: ["A new week. Your fish are back in your bag.", "새로운 한 주예요. 물고기는 가방으로 돌아왔어요."], waits: ["All there! The shares are counted once {name} has come by.", "다 모였어요! {name}님이 들르면 몫을 나눠요."], share: ["{n} shells each, the same for everybody.", "모두 똑같이 조가비 {n}개씩."], same: ["for each of you, the same for everybody", "모두 똑같이 받아요"], few: ["Sharing starts at {n} fish, so yours go back into your bag.", "{n}마리부터 함께 나눠요. 내 물고기는 가방으로 돌아와요."], share1: ["{n} shells for you.", "조가비 {n}개를 받아요."], again: ["The line is gone. Try again in a moment.", "연결이 끊겼어요. 잠시 후 다시 해 주세요."], got: ["Lovely!", "좋아요!"], close: ["Close", "닫기"],
  right: ["That verse is in!", "한 구절을 채웠어요!"], missed: ["Not quite. Have another look at it.", "조금 아쉬워요. 다시 한번 볼까요?"], fill: ["One verse for the chapter", "이 장의 한 구절"], fillL: ["Say what stands in the letter", "편지의 말씀 외우기"], here: ["The letter is here!", "편지가 도착했어요!"], crateN: ["Into the crate. {h} of {t}!", "상자에 넣었어요. {t}마리 중 {h}마리!"], rev: ["Revelation {n}", "요한계시록 {n}장"]
};
var JOB = {
  fish: { by: "harvest", home: "harvest", name: ["The big fish order", "생선 대량 주문"], what: ["{t} fish together", "다 함께 물고기 {t}마리"], why: ["A feast is coming to Harvest Field! Thirty fish, please, and I’ll pay more than anybody.", "추수 들판에 잔치가 열려요! 물고기 서른 마리를 부탁해요. 누구보다 후하게 쳐 드릴게요."], count: "ofFish",
    big: ["Thirty! We did it together.", "서른 마리! 함께 해냈어요."], big1: ["Ten! The order is ready.", "열 마리! 주문을 다 채웠어요."], next: ["Bring the crate to Harvest Field.", "추수 들판으로 상자를 가져가세요."], thx: ["What a feast this will be! Thank you, all of you.", "정말 큰 잔치가 되겠네요! 모두 고마워요."], thx1: ["What a feast this will be! Thank you.", "정말 큰 잔치가 되겠네요! 고마워요."] },
  chapter: { by: "guide", home: "guide", name: ["One chapter together", "한 장을 함께"], what: ["{c}, a verse at a time", "{c}, 한 구절씩"], why: ["Every verse of it, said by one of you. Who says which is up to you.", "이 장의 모든 구절을 나눠서 외워요. 누가 어느 구절을 할지는 마음대로예요."], count: "ofVerse",
    big: ["The whole chapter! We did it together.", "한 장을 다 외웠어요! 함께 해냈어요."], big1: ["Seven verses! Well done.", "일곱 구절! 잘하셨어요."], next: ["Read it out with my friend with the book.", "책을 펼친 친구와 함께 읽어 보세요."], thx: ["Every voice, one Word. Beautiful!", "여러 목소리, 하나의 말씀. 정말 아름다워요!"], thx1: ["What a beautiful reading. Thank you!", "정말 아름답게 읽었어요. 고마워요!"] },
  letter: { by: "postie", home: "", name: ["The travelling letter", "손에서 손으로"], what: ["Carry it a stretch, then pass it on", "한 구간씩 들고 가서 넘겨주기"], why: ["This letter has a long way to go. Everybody carries it a stretch, then the next one takes it.", "먼 길을 가야 하는 편지예요. 한 사람이 한 구간씩 들고 가서 다음 사람에게 넘겨줘요."], count: "ofLeg",
    big: ["It arrived! We did it together.", "편지가 도착했어요! 함께 해냈어요."], big1: ["It arrived! Well done.", "편지가 도착했어요! 잘하셨어요."], next: ["", ""], thx: ["From hand to hand, all the way. Thank you!", "손에서 손으로 여기까지 왔네요. 고마워요!"], thx1: ["You brought it all the way. Thank you!", "여기까지 가져다줬네요. 고마워요!"] }
};
var IC = { crate: "<path d='M4 8.500h16v10H4zM4 13.500h16M8 8.500v10M16 8.500v10'/><path d='M7.500 6c2-2 6-2 8 0-2 2-6 2-8 0z'/>", people: "<circle cx='9' cy='9' r='3.200'/><path d='M3.500 19c.6-3.400 2.800-5 5.500-5s4.900 1.600 5.500 5'/><path d='M15.500 6.200a3 3 0 0 1 0 5.600M17.300 14.300c1.900.6 3 2.200 3.300 4.700'/>" };

root.TPJobsWeek = function(o, H){
  var l = H.l, esc = H.esc, V = H.V, near = H.near, dead = false, seenP = null, epicAt = 0, gold = null, goldT = 0, lastT = 0, shown = "", asked = {}, sent = "", backed = 0;
  function t(k, m){ return l(W[k], m); } function now(){ return RRG.serverNow(); } function me(){ return RRG.user ? RRG.user.uid : "guest"; } function P(){ return TPShells.jobs().pays; } function week(){ return weekOf(now()); }
  function acct(){ return !!(RRG.user && RRG.profile); }
  function notes(){ var o_ = {}; if (!acct()) return o_; o_[me()] = RRG.profile.jobs || {}; Object.keys(RRG.friends || {}).forEach(function(u){ if ((RRG.blocked || {})[u]) return; var i = (RRG.friendInfo || {})[u]; if (i && i.jobs) o_[u] = i.jobs; }); return o_; }
  function name(u){ var i = (RRG.friendInfo || {})[u]; return i && i.name || t("some"); }      // a friend of a friend's stays "a friend"
  function face(u){ return u === me() ? avatarHTML(RRG.profile || (RRG.identity && RRG.identity()) || {}) : avatarHTML((RRG.friendInfo || {})[u] || {}); }
  /* my own: this week's, or last week's if it is full and only waits to be handed in */
  function wk(){ var k = TPShells.jobs().house.wk, w = week(); if (!k || !k.j || JOB[k.j] === undefined) return null; if (k.k === w) return k; return k.k === w - 1 && !k.paid && see(k).done ? k : null; }
  function see(k){ return view(me(), k, notes(), P(), now()); }
  function asking(){ return acct() ? asks(me(), week(), notes(), wk()) : {}; }
  /* a friend's, looked at before one has joined: as if I had, with nothing yet */
  function theirs(u){ var w = week(), v = view(me(), { k: w, j: jobOf(w), of: u, p: 0 }, notes(), P(), now()); delete v.parts[me()]; v.who = Object.keys(v.parts); return v; }
  function count(j, v){ return t(JOB[j].count, { n: v.have, t: v.need }); }
  function what(j, w, alone){ return l(JOB[j].what, { t: alone ? P().orderAlone : P().orderAll, c: t("rev", { n: chapter(w) }) }); }
  function gets(j, v){ return j !== "fish" ? P().week : v.alone ? P().order * P().orderAlone : Math.round(P().order * P().orderAll / v.shares); }
  /* the fish order's shells are for all who help together: that number never stands alone as if one got all of it (2 Jan 2027). fee: what one gets oneself, 0 when it is shared; pot: the words for what is shared */
  function fee(j){ return j === "fish" ? 0 : most(j); } function pot(j){ return j === "fish" ? t("shared", { n: most(j) }) : ""; }
  function lot(j){ return j === "fish" ? '<span class="wk-pot" role="img" aria-label="' + esc(pot(j)) + '">' + H.svg(IC.people) + H.shell(most(j)) + "</span>" : H.shell(most(j)); }
  function most(j){ return j === "fish" ? P().order * P().orderAll : P().week; }

  /* ── on the board ── */
  function row(cls, k, img, words, small, bar, side, tag){ return '<button type="button" class="jb-c g wk ' + cls + '" data-wk="open" data-k="' + esc(k) + '">' + img + "<p>" + esc(words) + "<small>" + esc(small) + "</small>" + bar + "</p>" + side + (tag ? '<em class="jb-new' + (tag[1] ? " old" : "") + '">' + esc(tag[0]) + "</em>" : "") + "</button>"; }
  function rows(){
    var K = wk(), w = week(), j = jobOf(w), A = asking(), out = "", v = K && see(K); Object.keys(A).slice(0, 3).forEach(function(u){ if (!free(v, K, w)) return; var q = theirs(u); out += row("ask", u, '<span class="wk-face">' + face(u) + "</span>", t("asks", { name: name(u) }), l(JOB[j].name) + " · " + count(j, q), H.bar(q.have, q.need), lot(j), [H.t("fresh")]); });
    if (K){ var paid = !!K.paid; out += row(paid ? "done" : "on", "", H.face(JOB[K.j]), l(JOB[K.j].name), paid || v.done ? paid ? what(K.j, K.k, v.alone) : l(JOB[K.j].next) || count(K.j, v) : count(K.j, v), paid ? "" : H.bar(v.have, v.need), paid ? stamp() : v.who.length > 1 ? faces(v, true) : H.shell(gets(K.j, v)), !paid && K.k < w ? [t("old"), 1] : null); }
    else out += row("", "", H.face(JOB[j]), l(JOB[j].name), what(j, w, false), "", lot(j), null);
    return "<h3>" + esc(t("week")) + "</h3>" + out;
  }
  function stamp(){ return '<i class="jb-stamp">' + H.svg(H.IC.tick) + "<b>" + esc(t("done")) + "</b></i>"; }
  function faces(v, small){ var L = [me()].concat(v.who.filter(function(u){ return u !== me(); })); if (v.who.indexOf(me()) < 0) L.shift(); return '<span class="wk-all' + (small ? " s" : "") + '">' + L.map(function(u){ return "<span>" + face(u) + "</span>"; }).join("") + "</span>"; }
  function big(a, words, main){ return '<button type="button" class="' + (main ? "primary" : "") + '" data-wk="' + a + '">' + words + "</button>"; }
  function win(title, back, inner, foot, name_){ H.card(make(H.head(title, back) + '<div class="jb-in">' + inner + "</div>" + (foot ? '<div class="jb-foot">' + foot + "</div>" : "")), name_ || title); }
  var make = H.make;      // what is pressed in it comes here from there
  var at = "";      // whose card is open: "" mine, or this week's; else the friend who asks
  function detail(u){
    var K = wk(), w = week(), v, h, foot = "", j; at = u || ""; if (at && (!asking()[at] || !free(K && see(K), K, w))) at = ""; H.view("week:" + at);
    if (at){ v = theirs(at); j = jobOf(w); h = say(j) + '<div class="wk-sum">' + faces(v) + "<p>" + esc(count(j, v)) + H.bar(v.have, v.need) + "</p></div>" + small(j, w, false); return win(l(JOB[j].name), true, h, big("help", "<span>" + esc(t("help")) + "</span>", true)); }
    j = K ? K.j : jobOf(w); if (!K){ h = say(j) + '<p class="jb-n">' + esc(what(j, w, false)) + "</p>" + small(j, w, true); return win(l(JOB[j].name), true, h, big("take", "<span>" + esc(t("take")) + "</span>" + (fee(j) ? H.shell(fee(j)) : ""), true)); }
    v = see(K); h = K.paid || v.done ? say(j) : ""; var lead = H.leads("week"), way = function(main){ return targets().length ? lead ? big("off", esc(t("off"))) : big("lead", esc(t("way")), main) : ""; }, bag = TPShells.bag().n;
    if (K.paid) return win(l(JOB[j].name), true, h + '<div class="jb-c done"><p>' + esc(what(j, K.k, v.alone)) + "</p>" + stamp() + "</div>" + (v.who.length > 1 ? faces(v) : ""), "");
    h += '<div class="wk-sum">' + faces(v) + "<p>" + esc(count(j, v)) + H.bar(v.have, v.need) + "</p></div>";
    if (v.done){ h += '<p class="jb-n">' + esc(l(JOB[j].next)) + '</p><p class="jb-small">' + esc(v.waits ? t("waits", { name: name(v.host) }) : v.out ? t("few", { n: P().orderLeast }) : t(v.alone ? "share1" : "share", { n: gets(j, v) })) + "</p>"; return win(l(JOB[j].name), true, h, JOB[j].home ? way(true) : big("end", esc(t("got")), true)); }
    if (j === "fish"){ h += '<button type="button" class="gm-switch" role="switch" aria-checked="' + !K.off + '" data-wk="crate"><span>' + esc(t("crate")) + "</span><i></i></button>"; if (bag) h += big("add", H.svg(IC.crate) + "<span>" + esc(t("add", { n: Math.min(bag, v.need - v.have) })) + "</span>"); }
    if (j === "letter") h += '<p class="jb-n">' + esc(!mayCarry(v, me(), now()) ? t("turn") : carrying() ? t("bring", { x: stopName(v.have + 1) }) : t("fetch", { x: stopName(v.have) })) + "</p>";
    h += small(j, K.k, v.alone); foot = (v.mine && (v.who.length <= FRIENDS || !acct()) ? big("ask", H.svg(IC.people) + "<span>" + esc(t("ask")) + "</span>", j !== "chapter" && lead) : "") + (j === "chapter" ? big("say", esc(t("say")), true) : way(true)); win(l(JOB[j].name), true, h, foot);
  }
  function say(j){ return '<div class="jb-say">' + H.face(JOB[j]) + "<p>" + esc(l(JOB[j].why)) + "</p></div>"; }
  function small(j, w, alone){ var a = [j === "fish" ? t("split", { n: most(j) }) + " " + t("least", { n: P().orderLeast }) : t("each", { n: P().week })]; if (alone) a.push(j === "fish" ? t("alone", { n: P().orderAlone }) : j === "chapter" ? t("alone7", { n: ALONE }) : t("alone2")); return '<p class="jb-small">' + esc(a.join(" ")) + "</p>"; }
  function stopName(i){ var s = H.spot(STOPS[i]); return s ? s.name : ""; }
  /* whom to ask */
  function whom(){
    H.view("week:who"); if (!acct()) return win(t("who"), true, '<p class="jb-small">' + esc(t("guest")) + "</p>", "");
    var K = wk(), v = K && see(K), to = v && v.note && v.note.to || {}, n = Object.keys(to).length, L = Object.keys(RRG.friends || {}).filter(function(u){ return !(RRG.blocked || {})[u] && (RRG.friendInfo[u] || {}).name; }).sort(function(a, b){ return !!to[b] - !!to[a] || on(b) - on(a) || name(a).localeCompare(name(b)); }); function on(u){ return RRG.statusOf && RRG.statusOf(RRG.friendInfo[u]) !== "offline" ? 1 : 0; }
    if (!L.length) return win(t("who"), true, '<p class="jb-small">' + esc(t("none")) + "</p>", ""); win(t("who"), true, '<p class="jb-small">' + esc(t("three")) + '</p><div class="jb-ways">' + L.map(function(u){ var was = !!(to[u] || asked[u]), in_ = v && v.who.indexOf(u) >= 0; return '<button type="button" class="jb-w" aria-pressed="' + was + '" data-wk="friend" data-k="' + esc(u) + '"' + (was || n >= FRIENDS ? " aria-disabled='true'" : "") + '><span class="wk-face">' + face(u) + "</span><span>" + esc(name(u)) + "</span>" + (was ? "<b>" + esc(t(in_ ? "in_" : "asked")) + "</b>" : "") + "</button>"; }).join("") + "</div>", "");
  }
  function pressed(e){
    var b = e.target.closest("[data-wk]"), a = b && b.getAttribute("data-wk"), k = b && b.getAttribute("data-k"), K = wk(), v; if (!b) return; o.play("tap");
    if (a === "open") return detail(k); if (a === "take") return take("").then(function(){ H.lead("week"); if (H.open()) detail(""); }); if (a === "help") return take(at).then(function(){ H.lead("week"); if (H.open()) detail(""); });
    if (a === "ask") return whom(); if (a === "lead"){ H.lead("week"); return H.open().leave(); } if (a === "off"){ H.lead(""); return H.open().leave(); } if (a === "say") return recite(); if (!K) return;
    if (a === "friend"){ v = see(K); var n = Object.keys(v.note && v.note.to || {}).length; if (n >= FRIENDS || asked[k] || (v.note && v.note.to || {})[k]) return; asked[k] = 1; var up = {}; up["to/" + k] = now(); tell(); return RRG.weekNote(K.k, up).then(function(ok){ delete asked[k]; if (!ok) near.say(t("again"), { rank: 1, ms: 4000 }); if (H.open() && H.view() === "week:who") whom(); }), whom(); }
    if (a === "crate") return TPShells.week("off", { k: K.k, off: !K.off }).then(redraw), redraw(); if (a === "add"){ v = see(K); return TPShells.week("crate", { k: K.k, n: v.need - v.have }).then(redraw), redraw(); } if (a === "end") return pay("");
  }
  /* whoever asks for this week's job offers it where they stand, and a friend's call for help first (jobs.js, asked). { by, u: the friend who asks, name, what, why, pay } */
  function offer(){ var K = wk(), w = week(), j = jobOf(w), A = Object.keys(asking()); if (A.length && free(K && see(K), K, w)) return { by: JOB[j].by, week: true, u: A[0], name: l(JOB[j].name), what: count(j, theirs(A[0])), why: t("asks", { name: name(A[0]) }) + "!", pay: fee(j), more: pot(j) }; return K ? null : { by: JOB[j].by, week: true, u: "", name: l(JOB[j].name), what: what(j, w, false), why: l(JOB[j].why), pay: fee(j), more: pot(j) }; }
  function calling(u, i){ return W.asks[i].replace("{name}", name(u)) + "!"; }
  function begin(n, u){ return take(u || "").then(function(){ if (dead) return; H.lead("week"); if (!H.open()) H.talk(n); detail(""); }); }
  function redraw(){ if (!dead && H.open() && H.view() === "week:" + at) detail(at); H.sync(); }
  function take(u){ var w = week(), K = wk(), p = TPShells.week("take", { k: w, j: jobOf(w), of: u }); if (K && u && K.k === w) { var up = {}; Object.keys((RRG.profile.jobs || {})["w" + w] || {}).forEach(function(x){ if (/^(to|all|end|till)$/.test(x)) up[x] = null; }); RRG.weekNote(w, up); } seenP = null; return Promise.race([p, new Promise(function(ok){ setTimeout(ok, 1500); })]).then(function(){ tell(); H.sync(); }); }

  /* asked from a card (do-together.js). room: can they do it with me; call: mine with them in it, begun if there is none; come: theirs, as soon as their page has said that they asked me. Somebody whose own order already has friends in it keeps that one: the fish are caught side by side all the same */
  function alone(K){ var v = see(K); return v.mine && v.who.length < 2 && !Object.keys(v.note && v.note.to || {}).length; }
  function room(u){ var K = wk(), v, to; if (!acct()) return false; if (!K) return true; v = see(K); to = v.note && v.note.to || {}; return v.who.indexOf(u) >= 0 || !!to[u] || v.mine && Object.keys(to).length < FRIENDS; }
  function add(u){ var K = wk(), v = K && see(K); if (!v || !v.mine || v.done || (v.note && v.note.to || {})[u] || Object.keys(v.note && v.note.to || {}).length >= FRIENDS) return Promise.resolve(false); var up = {}; up["to/" + u] = now(); tell(); return RRG.weekNote(K.k, up); }
  function call(u){ return wk() ? add(u) : take("").then(function(){ return add(u); }); }
  async function come(u){ for (var i = 0; i < 40 && !dead; i++){ var K = wk(); if (K && !alone(K)) return false; if (asking()[u]) return take(u).then(function(){ return true; }); await new Promise(function(r){ setTimeout(r, 300); }); } return wk() || dead ? false : take("").then(function(){ return true; }); }

  /* ── what one does for it ── */
  function carrying(){ var K = wk(), v = K && K.j === "letter" && !K.paid && see(K); return !!v && !v.done && H.state().leg === K.k + ":" + v.have; }
  function targets(){ var K = wk(), v = K && !K.paid && see(K); if (!v) return []; if (v.done) return JOB[K.j].home ? [JOB[K.j].home] : []; if (K.j === "fish") return ["jetty"]; if (K.j === "letter") return mayCarry(v, me(), now()) ? [STOPS[v.have + (carrying() ? 1 : 0)]] : []; return []; }
  function recite(){
    var K = wk(), v = K && see(K), c = K && chapter(K.k), n = K && SIZE[c - 1], L = [], i, s = 0; if (!v || v.done) return; for (i = 0; i < 4; i++) s = s * 31 + (me().charCodeAt(i) || 0); for (i = 0; i < n; i++){ var x = (s + i) % n; if (!(v.all & (1 << x))) L.push(x + 1); } if (!L.length) return;      // each begins somewhere else, so two at the same time seldom say the same one
    var F = H.open(), ok = false; TPWorld.recite({ keys: [c + ":" + L[0]], hide: 25, f: F, title: function(a){ return t(a === "done" ? "right" : a === "miss" ? "missed" : "fill"); }, right: function(){ ok = true; part(L[0]); return ""; }, done: function(){ if (ok) H.sync(); } }); H.view("recite");
  }
  function part(v){ var K = wk(); if (K && !K.paid) TPShells.week("part", { k: K.k, v: v, at: now() }).then(function(){ tell(); H.sync(); }); }
  /* any verse of the chapter counts, wherever in the world it is said */
  function saidSome(keys){ var K = wk(), v = K && K.j === "chapter" && !K.paid && see(K), c = K && chapter(K.k); if (!v || v.done) return; keys.forEach(function(k){ var m = /^(\d+):(\d+)$/.exec(k); if (m && +m[1] === c && !(v.all & (1 << (+m[2] - 1)))) part(+m[2]); }); }
  function act(n){
    var K = wk(), v = K && see(K); if (!v || K.paid) return; if (v.done) return pay(JOB[K.j].home); if (K.j !== "letter") return;
    if (!carrying()){ H.change(function(s){ s.leg = K.k + ":" + v.have; s.way = { k: "week", a: "" }; }); o.play("shell"); return near.say(t("bring", { x: stopName(v.have + 1) }), { of: "job", rank: 2, ms: 4200 }); }
    var ok = false, leg = v.have, F = H.talk(n); TPWorld.recite({ keys: [verse(K.k)], hide: 20 + leg * 15, f: F, title: function(a){ return t(a === "done" ? "here" : a === "miss" ? "missed" : "fillL"); }, right: function(){ ok = true; part("a" + leg); H.change(function(s){ s.leg = ""; }); return ""; }, done: function(){ if (ok) H.sync(); } });
  }
  function pay(n){
    var K = wk(), v = K && see(K); if (!v || !v.done || K.paid) return; if (v.waits) return near.say(t("waits", { name: name(v.host) }), { rank: 1, ms: 4600 }); tell(); var j = K.j, c = chapter(K.k);
    return TPShells.week("pay", { k: K.k, alone: v.alone, out: v.out, n: v.shares }).then(function(r){ if (!r && TPShells.jobs().house.wd !== K.k) return near.say(t("again"), { rank: 1, ms: 4000 }); if (H.leads("week")) H.lead(""); var got = r ? r.parts.reduce(function(a, q){ return a + q.n; }, 0) : 0, thx = l(JOB[j][v.alone ? "thx1" : "thx"]);
      if (j === "chapter" && !v.alone && root.TPReview) return TPReview.loadText(RRG.langPref() === "ko" ? "korean" : "niv2011").then(function(T){ var s = ""; for (var i = 1; i <= SIZE[c - 1]; i++) s += "<sup>" + i + "</sup>" + esc(TPReview.verseText(T, c + ":" + i) || "") + " "; if (!H.open()) H.talk(n); H.view("week:read"); win(t("rev", { n: c }), false, '<p class="wk-thx">' + esc(thx) + '</p><p class="wk-read">' + s + "</p>", big("shut", esc(t("close")) + (got ? H.shell(got) : ""), true)); H.open().el.querySelector("[data-wk=shut]").addEventListener("click", function(){ if (H.open()) H.open().leave(); }); o.play("correct"); }, function(){ H.stamped(n, l(JOB[j].name), thx, got); });
      H.stamped(n, l(JOB[j].name), thx, got); });
  }

  /* ── what friends do ── my own profile says what I have done; who began it passes the others' parts on */
  function tell(){ var K = wk(), w = week(); if (!acct() || !K) return; var was = (RRG.profile.jobs || {})["w" + K.k] || null, v = see(K), n = note(v, K, was, now()), s = n && JSON.stringify(n); if (!n || s === sent) return; sent = s; setTimeout(function(){ if (sent === s) sent = ""; }, 8000); var up = {}; Object.keys(n).forEach(function(x){ if (x !== "to" && !same(n[x], was && was[x])) up[x] = n[x]; }); if (was) Object.keys(was).forEach(function(x){ if (n[x] === undefined && x !== "to") up[x] = null; }); if (!v.mine && was && was.to) up.to = null; Object.keys(RRG.profile.jobs || {}).forEach(function(x){ if (+x.slice(1) < w - 1) up["../" + x] = null; }); RRG.weekNote(K.k, up); }
  /* a passing line when somebody adds something; the big news once it is whole */
  function watch(){
    var K = wk(), raw = TPShells.jobs().house.wk, w = week(); if (raw && raw.k < w && !raw.paid && !K && TPShells.jobs().known && (!raw.of && !acct() || acct()) && backed !== raw.k){ var had = raw.j === "fish" && raw.p > 0; if (!settled()) return; backed = raw.k; TPShells.week("back", { k: raw.k }); if (had) near.say(t("back"), { rank: 1, ms: 4800 }); return; }
    if (!K || K.paid){ seenP = null; return; } var v = see(K), key = K.k + v.host; if (v.done && K.j === "fish" && !K.full) TPShells.week("full", { k: K.k });
    if (seenP && seenP.key === key && !v.done) v.who.forEach(function(u){ if (u === me()) return; var a = seenP.parts[u], b = v.parts[u]; if (a === undefined) return near.say(t("joined", { name: name(u) }), { of: "week", rank: 2, ms: 3800 }); if (same(a, b)) return; var m = { name: name(u), h: v.have, t: v.need }; if (K.j === "fish"){ m.n = b - a; near.say(t(m.n > 1 ? "added" : "added1", m), { of: "week", rank: 2, ms: 3800 }); } else near.say(t(K.j === "chapter" ? "saidOne" : "went", m), { of: "week", rank: 2, ms: 3800 }); });
    seenP = { key: key, parts: v.parts }; if (v.done && H.state().whole !== K.k && !H.busy() && !H.open()) epic(K, v);
  }
  var came = 0; function settled(){ if (!came) came = Date.now(); return Date.now() - came > 6000; }      // friends' profiles come in after one's own
  function epic(K, v){
    H.change(function(s){ s.whole = K.k; if (JOB[K.j].home) s.way = { k: "week", a: "" }; }); tell(); var J = JOB[K.j], n = v.out ? 0 : gets(K.j, v); H.talk("", { high: 1.3 }); H.view("week:whole"); epicAt = Date.now(); document.dispatchEvent(new CustomEvent("tp-win", { detail: { much: 2 } }));
    H.card(make('<div class="wk-epic">' + faces(v) + "<h2>" + esc(l(J[v.alone ? "big1" : "big"])) + "</h2>" + (v.waits ? "" : !n ? "<p>" + esc(t("few", { n: P().orderLeast })) + "</p>" : '<p class="wk-n">' + H.shell(n) + (v.alone ? "" : "<span>" + esc(t("same")) + "</span>") + "</p>") + (l(J.next) ? '<p class="wk-next">' + esc(v.waits ? t("waits", { name: name(v.host) }) : l(J.next)) + "</p>" : "") + '</div><div class="jb-foot">' + (J.home ? big("lead", esc(t("way")), true) : big("end", esc(t("got")), true)) + "</div>"), l(J.name)); o.play("win"); if (o.glad) o.glad(); if (H.light && !gold){ gold = H.light(); goldT = 7; }
  }
  function step(dt){ if (gold){ var m = V.G.me; goldT -= dt; if (m) gold.to(m.x, m.z, goldT > 1.2); if (m) gold.step(dt, m.x + 7.6, m.z, V.time < .5); if (goldT < 0){ gold.end(); gold = null; } } lastT += dt; if (lastT < 1.5) return; lastT = 0; tell(); watch(); var K = wk(), v = K && !K.paid && see(K), now_ = v ? [K.k, v.host, v.have, v.done, v.who.length, places().map(function(p){ return p.n; })].join() : Object.keys(asking()).join(); if (now_ !== shown){ shown = now_; H.sync(); if (H.open() && H.view() === "week:" + at && K && !at) detail(""); } }
  /* the blue buttons: { at, name of the spot, word } */
  function places(){ var K = wk(), v = K && !K.paid && see(K); if (!v) return []; if (v.done) return JOB[K.j].home ? [{ n: JOB[K.j].home, word: W[K.j === "fish" ? "hand" : "read"], icon: K.j === "fish" ? IC.crate : "chat" }] : []; if (K.j !== "letter" || !mayCarry(v, me(), now())) return []; var c = carrying(); return [{ n: STOPS[v.have + (c ? 1 : 0)], word: W[c ? "pass" : "carry"], icon: H.IC.letter }]; }
  function calls(){ var A = asking(), K = wk(), s = H.state().called || ""; if (!free(K && see(K), K, week())) return false; return Object.keys(A).some(function(u){ return s.indexOf(u + A[u].at) < 0; }); }
  function seen(){ var A = asking(), L = Object.keys(A).map(function(u){ return u + A[u].at; }).join(); if (L && L !== H.state().called) H.change(function(s){ s.called = L; }); }
  return { core: CORE, offer: offer, begin: begin, calling: calling, rows: rows, pressed: pressed, detail: function(){ detail(at); }, whom: whom, places: places, act: act, targets: targets, step: step, calls: calls, seen: seen, said: saidSome, carrying: carrying, tell: tell, watch: watch, get mine(){ return wk(); }, get seeing(){ var K = wk(); return K ? see(K) : null; }, asks: asking, take: take, room: room, call: call, come: come, pay: pay, on: function(){ var K = wk(); return !!K && !K.paid; }, end: function(){ dead = true; if (gold) gold.end(); } };
};
root.TPJobsWeek.IC = IC; root.TPJobsWeek.W = W; root.TPJobsWeek.JOB = JOB;
})(typeof window !== "undefined" ? window : globalThis);
