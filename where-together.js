/* where-together.js · "Where is it written?" with friends, up to ten (where.js is the game, study-room.js the room).
   ─────────────────────────────────────────────────────────────────────
   The owner, 27 Dec 2026: "allow it for friends to do together up to 10 as well", "allow cohosts as well", "allow customisation of
   the game of course". And from before: whatever people do together is to be united, "Let's not highlight star players".

   · Everybody sees the same verse, talks about it if they like, and says where it stands. The answers open together, once
     everybody has said something. Not sure is an answer too. Nobody's answer is shown to the others: only how many found it.
   · What one of them finds, all have found: one row of lights, one count, no ranking and no points.
   · Nobody waits long: the host and co-hosts can open the answers at any time; and once half the room has answered, everybody who
     has can, twenty seconds later. Whoever's line is down isn't waited for. After the answer everybody presses Ready; the host can go on.
   · Everybody reads in the Bible they like. One begins with the host's choice, or, when that is in the other language, with one's own. An answer is judged on the device of
     whoever gives it, so the count is the same for all.
   · Whoever comes late joins at the verse that is open. What each one learns goes into their own record (where-places.js), as alone.

     rooms/CODE/play = { set: { c1, v1, c2, v2, n, lv, tr }, run: { id, k: "5:9,6:2", i, open, over }, a: { i: { player: "5:9+" } }, rd: { player: "id:i" } }
     An answer: the place, with + when it is right; "-" for not sure. rooms/CODE/chat as in the games. */
(function(root){
"use strict";
if (!root.TPStudy || !root.TPWhere) return;
var K = TPWhere.kit, wh = TPWhere.state, P = root.TPPlaces, $ = K.$, esc = K.esc, SLOW_MS = 20000, SETTLE_MS = 700, HELD_MS = 10000;
var S = {
  setBy:    { en: "The host chooses the verses. You can read in the version you like.", ko: "호스트가 본문을 정해요. 번역본은 각자 고를 수 있어요." },
  line:     { en: "{n} verses, {l}", ko: "{n}절, {l}" },
  go:       { en: "Start together", ko: "함께 시작" },
  goWait:   { en: "The host starts when everyone is here.", ko: "모두 모이면 호스트가 시작해요." },
  room:     { en: "Invite, or leave", ko: "초대하기, 나가기" },
  yours:    { en: "Your version", ko: "내 번역본" },
  lead:     { en: "You all see the same verse. Say where it stands, and the answers open together.", ko: "모두 같은 말씀을 봐요. 어디에 있는지 각자 고르면 답이 함께 열려요." },
  unsure:   { en: "Not sure", ko: "모르겠어요" },
  said:     { en: "You said Rv {r}.", ko: "내 답은 계 {r}." },
  saidNo:   { en: "Not sure is fine. You'll see it together.", ko: "몰라도 괜찮아요. 함께 볼 거예요." },
  wait1:    { en: "Waiting for {name}.", ko: "{name}님을 기다리고 있어요." },
  waitN:    { en: "Waiting for {n} friends.", ko: "친구 {n}명을 기다리고 있어요." },
  change:   { en: "Change", ko: "바꾸기" },
  open:     { en: "Open the answer", ko: "답 열기" },
  all:      { en: "Rv {r}. Everybody found it!", ko: "계 {r}. 모두 찾았어요!" },
  some:     { en: "Rv {r}. {n} of you found it!", ko: "계 {r}. {n}명이 찾았어요!", one: "Rv {r}. One of you found it!" },
  none:     { en: "Rv {r}. Now you all know.", ko: "계 {r}. 이제 모두 알겠죠?" },
  mine:     { en: "You found it.", ko: "나도 찾았어요." },
  mineCh:   { en: "You said Rv {r}: the right chapter.", ko: "내 답은 계 {r}. 장은 맞았어요." },
  mineNo:   { en: "You said Rv {r}.", ko: "내 답은 계 {r}." },
  ready:    { en: "Ready", ko: "준비 완료" },
  undo:     { en: "Wait, not yet", ko: "잠깐, 아직이에요" },
  on:       { en: "Go on", ko: "넘어가기" },
  sum:      { en: "You found {n} of {t} together", ko: "함께 {t}절 중 {n}절을 찾았어요" },
  sumAll:   { en: "You found every verse together!", ko: "함께 모든 구절을 찾았어요!" },
  sum0:     { en: "You went through {t} verses together", ko: "함께 {t}절을 살펴봤어요" },
  foundH:   { en: "Found together", ko: "함께 찾은 구절" },
  nextH:    { en: "To look for again", ko: "다시 찾아볼 구절" },
  tomH:     { en: "Back tomorrow, for you", ko: "내일 나에게 다시 나올 구절" },
  more:     { en: "Another round", ko: "한 판 더" },
  change2:  { en: "Change what you look for", ko: "본문 바꾸기" },
  hostMore: { en: "The host starts the next round.", ko: "다음 판은 호스트가 시작해요." },
  chat:     { en: "Talk about it", ko: "함께 이야기해요" },
  chatPh:   { en: "Message", ko: "메시지" },
  failed:   { en: "That didn't go through. Try once more.", ko: "전해지지 않았어요. 다시 한 번 해 주세요." }
};
function T(k, p){
  var row = S[k], s = row[K.ko() ? "ko" : "en"]; p = p || {};
  if (!K.ko() && row.one && Number(p.n) === 1) s = row.one;
  Object.keys(p).forEach(function(x){ s = s.split("{" + x + "}").join(p[x]); });
  return s;
}
// my own part of the verse that is open: what I have picked so far
var my = { key: "", step: "", ch: 0, sent: "", edit: false, at: 0 }, last = "", mySet = "", timer = 0, openTr = "", told = {};
function room(){ return TPStudy.room(); }
function play(){ var r = room(); return (r && r.play) || {}; }
function set(){ var s = play().set; return s || {}; }
function run(){ var x = play().run; return x && x.id && typeof x.k === "string" ? x : null; }
function keys(x){ return x.k.split(",").filter(P.isKey); }
function here(){ var pl = (room() || {}).players || {}; return Object.keys(pl).filter(function(id){ return pl[id] && pl[id].online !== false; }); }   // whoever's line is down isn't waited for
function ans(i){ return ((play().a || {})[i]) || {}; }
function right(v){ return /\+$/.test(v || ""); }
function plain(v){ return String(v || "").replace("+", ""); }
function name(id){ return (((room() || {}).players || {})[id] || {}).name || RRG.t("shell.player"); }
function write(up){ return TPStudy.write(up).catch(function(){ TPStudy.tell(T("failed")); }); }
function given(){ return set().lv === "easy" || set().c1 === set().c2; }
function chaptersOf(){ var o = []; for (var c = set().c1; c <= set().c2; c++) o.push(c); return o; }
// The few words of the hard way: the same run for everybody who reads this version.
function part(x, k){ var n = 0, s = x.id + k; for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 9973; return P.part(k, Object.keys(wh.text), function(y){ return wh.text[y]; }, function(){ return n / 9973; }, wh.tr === "korean"); }
function item(x){ var k = keys(x)[x.i], a = { k: k }; if (set().lv === "tough"){ var p = part(x, k); a.say1 = p.say; a.run = p.run; } return a; }

// ── What came from the room ──
function changed(){
  if (!wh.chs){ return; }
  var s = set(), x = run();
  if (s.tr && !openTr && wh.tr !== s.tr && !wh.mineTr && (TPStudy.manages() || (s.tr === "korean") === K.ko())){ openTr = s.tr; return K.load(s.tr).then(function(){ wh.tr = s.tr; openTr = ""; draw(true); }, function(){ openTr = ""; draw(); }); }
  if (wh.wantTr && wh.wantTr !== wh.tr){ var w = wh.wantTr; wh.wantTr = ""; K.load(w).then(function(){ wh.tr = w; draw(true); }, function(){}); }
  draw(); step(x);
}
// Who moves it on: whoever sees that it is due; the server lets only the first one through.
function step(x){
  clearTimeout(timer);
  if (!x || x.over) return;
  var ids = here(), a = ans(x.i), rd = play().rd || {};
  if (!x.open){ if (ids.length && ids.every(function(id){ return a[id]; })) timer = setTimeout(function(){ open(x); }, SETTLE_MS); else if (a[TPStudy.me()]) timer = setTimeout(function(){ if (run()) draw(); }, 1000); }
  else if (ids.length && ids.every(function(id){ return rd[id] === x.id + ":" + x.i; })) timer = setTimeout(function(){ next(x); }, SETTLE_MS);
}
function move(x, fn){ var ref = TPStudy.ref(); if (!ref) return; return ref.child("play/run").transaction(function(c){ if (!c) return c; return c.id === x.id && c.i === x.i && !!c.open === !!x.open && !c.over ? fn(c) : undefined; }, undefined, false).catch(function(){}); }
function open(x){ return move(x, function(c){ c.open = TPStudy.now(); return c; }); }
function next(x){ return move(x, function(c){ if (c.i + 1 >= keys(c).length) c.over = true; else { c.i++; c.open = 0; } return c; }); }

function begin(){
  var s = set(), l = P.round(K.pool(s), {}, K.today(), function(k){ return wh.text[k]; }, {}, Math.random, s.n);
  if (!l.length) return;
  K.sfx("confirm");
  write({ "play/run": { id: Date.now().toString(36), k: l.join(","), i: 0, open: 0 }, "play/a": null, "play/rd": null });
}

// ── Drawing ──
function draw(again){
  if (!room() || !wh.chs) return;
  var x = run(), was = last; last = (x ? x.id + (x.over ? "|over" : "|" + x.i + (x.open ? "o" : "")) : "lobby");
  if (!x) return lobby(again || was !== last);
  if (x.over) return over(x, again || was !== last);
  if (was !== last && x.open){ var m = ans(x.i)[TPStudy.me()]; K.sfx("correct", { step: right(m) ? 3 : 1 }); }
  else if (was !== last && !x.open && was && was !== "lobby") K.sfx("flick");
  book(x, again || was !== last);
}
function faces(ids, done){ var pl = (room() || {}).players || {}; return '<span class="rd-seats">' + ids.map(function(id){ var n = esc(name(id)), d = done(id); return '<span class="rd-seat' + (d ? " done" : "") + '" role="img" aria-label="' + n + '" title="' + n + '">' + avatarHTML(pl[id]) + (d ? '<span class="rd-tick">' + K.ic("check") + "</span>" : "") + "</span>"; }).join("") + "</span>"; }
function setLine(){ var s = set(); return RRG.refText ? K.T("bookCh", { n: s.c1 === s.c2 ? (s.v1 === 1 && s.v2 === K.count(s.c2) ? s.c1 : s.c1 + ":" + s.v1 + "–" + s.v2) : s.v1 === 1 && s.v2 === K.count(s.c2) ? s.c1 + "–" + s.c2 : s.c1 + ":" + s.v1 + "–" + s.c2 + ":" + s.v2 }) : ""; }

function lobby(whole){
  var may = TPStudy.manages(), key = "lobby" + may, s = set();
  if (!whole && wh.view === "with" && mySet === key){   // only somebody came or went, or a co-host turned a wheel
    if (may && P && JSON.stringify(pick()) !== JSON.stringify(clean(s))){ take(s); } else if (!may) $("whLine").innerHTML = lineHTML();
    return people();
  }
  mySet = key; take(s, true);
  K.draw("with", '<div class="col"><section class="panel wh-choose"><p class="wh-lead">' + esc(T("lead")) + '</p><div class="wh-here" id="whHere"></div>' +
    (may ? '<div class="btn-row wh-goes"><button type="button" class="primary wh-go" id="whGoAll">' + esc(T("go")) + "</button></div>" + K.setHTML()
      : '<p class="wh-count">' + esc(T("goWait")) + '</p><p class="wh-line" id="whLine">' + lineHTML() + '</p><div class="rv-card wh-pick">' + verHTML() + '<p class="note">' + esc(T("setBy")) + "</p></div>") +
    '</section></div><div class="col">' + chatHTML() + "</div>");
  if (may){ K.wireSet(); $("whGoAll").onclick = begin; } else wireVer();
  people(); chatDraw();
}
function lineHTML(){ var s = set(); return "<b>" + esc(setLine()) + "</b> · " + esc(T("line", { n: s.n, l: K.T(s.lv || "medium") })); }
function people(){
  var e = $("whHere"), h = room() && faces(Object.keys(room().players || {}), function(){ return false; }); if (!e || e._h === h + TPStudy.code()) return; e._h = h + TPStudy.code();
  e.innerHTML = h + '<button type="button" id="whRoom">' + K.ic("users") + "<b>" + esc(TPStudy.code()) + "</b> " + esc(T("room")) + "</button>"; $("whRoom").onclick = function(){ TPStudy.open($("whRoom")); };
}
function clean(s){ return { c1: +s.c1, v1: +s.v1, c2: +s.c2, v2: +s.v2, n: +s.n, lv: s.lv, tr: s.tr }; }
function pick(){ return clean(Object.assign({ n: wh.n, lv: wh.lv, tr: wh.tr }, wh.set)); }
// The room's settings into this page's controls. My own are put back when I leave.
function take(s, quiet){
  if (!K.goodSet(s)) return;
  wh.set = { c1: s.c1, v1: s.v1, c2: s.c2, v2: s.v2 }; if (K.MANY.indexOf(+s.n) >= 0) wh.n = +s.n; if (K.LEVELS.indexOf(s.lv) >= 0) wh.lv = s.lv;
  if (!quiet){ mySet = ""; lobby(true); }
}
function verHTML(){ return '<span class="rv-label" id="whMyVerL">' + esc(T("yours")) + '</span><div class="tp-seg wide" role="group" aria-labelledby="whMyVerL" id="whMyVer">' + K.VERS.map(function(v){ return '<button type="button" data-v="' + v + '" class="' + (v === wh.tr ? "active" : "") + '" aria-pressed="' + (v === wh.tr) + '">' + esc(TPReview.verName(v)) + "</button>"; }).join("") + "</div>"; }
function wireVer(){ $("whMyVer").onclick = function(ev){ var b = ev.target.closest("button[data-v]"), v = b && b.getAttribute("data-v"); if (!v || v === wh.tr) return; K.sfx("tap"); K.load(v).then(function(){ wh.tr = v; wh.mineTr = true; draw(true); }); }; }

/* The verse, for everybody. Before the answers open: my own pick, and how many have answered. After: the page around it. */
function book(x, whole){
  var ks = keys(x), a = item(x), me = TPStudy.me(), said = ans(x.i), sent = said[me], key = x.id + ":" + x.i, opened = !!x.open, may = TPStudy.manages();
  if (my.key !== key) my = { key: key, step: given() ? "v" : "c", ch: given() ? K.chOf(a.k) : 0, edit: false, at: 0 };
  if (wh.view !== "round" || !$("whChat")){ K.board(); $("whMain").insertAdjacentHTML("beforeend", chatHTML()); chatDraw(); $("whStop").onclick = function(){ TPStudy.open($("whStop")); }; $("whStop").innerHTML = K.ic("users"); $("whStop").setAttribute("aria-label", TPStudy.t("st.title")); $("whMain").classList.add("with"); whole = true; }
  document.body.classList.toggle("wh-found", opened);
  $("whDots").innerHTML = ks.map(function(k, i){ var o = i < x.i || (i === x.i && opened), got = Object.keys(ans(i)).some(function(id){ return right(ans(i)[id]); }); return '<i class="' + (o ? got ? "ok" : "back" : "") + (i === x.i ? " now" : "") + '"></i>'; }).join("");
  $("whDots").setAttribute("aria-label", K.T("prog", { n: x.i + 1, t: ks.length }));
  var txt = !opened && a.say1 || wh.text[a.k], v = $("whVerse"), vk = key + wh.tr + (a.say1 && opened ? "f" : "");
  v.setAttribute("lang", wh.tr === "korean" ? "ko" : "en");
  if (v.getAttribute("data-k") !== vk){ var nv = v.cloneNode(false); nv.setAttribute("data-k", vk); nv.className = "wh-verse is-" + K.size(txt, wh.tr); nv.innerHTML = "<span>" + esc(txt) + "</span>"; v.replaceWith(nv); }
  var waiting = !opened && sent && !my.edit, c = opened ? K.chOf(a.k) : waiting && plain(sent) !== "-" ? K.chOf(plain(sent)) : my.ch, n = opened ? K.vOf(a.k) : waiting && plain(sent) !== "-" ? K.vOf(plain(sent)) : 0;
  put($("whSlots"), "<span>" + esc(K.T("book")) + '</span><i class="' + (c ? "set" : waiting ? "" : "now") + '">' + (c || (waiting ? "" : "?")) + '</i><b>:</b><i class="' + (n ? "set" : waiting ? "" : my.step === "v" ? "now" : "") + '">' + (n || (!waiting && my.step === "v" ? "?" : "")) + "</i>");
  say(x, a, sent, opened, waiting, may);
  var bd = $("whBoard");
  if (opened){ if (whole || !$("whRead")){ bd.className = "wh-board is-read"; K.read(bd, a.k); record(x, a, sent); } }
  else if (waiting){ bd.className = "wh-board is-wait"; bd.innerHTML = ""; }
  else {
    var list = my.step === "c" ? chaptersOf() : K.verses(my.ch), sig = my.step + my.ch + key;
    if (whole || bd._sig !== sig || !bd.firstChild){ bd.className = "wh-board" + (list.length < 7 ? " few" : ""); bd.setAttribute("role", "group"); bd.setAttribute("aria-label", my.step === "c" ? K.T("whichC") : K.T("whichV", { c: my.ch }));
      bd.innerHTML = (my.step === "v" && !given() ? '<button type="button" class="wh-on wh-back" id="whBack">' + K.ic("left") + esc(K.T("whichC")) + "</button>" : "") + list.map(function(q){ return '<button type="button" data-n="' + q + '" aria-label="' + esc(K.T(my.step === "c" ? "chN" : "vN", { n: q })) + '">' + q + "</button>"; }).join("");
      if ($("whBack")) $("whBack").onclick = function(){ my.step = "c"; my.ch = 0; K.sfx("tap"); book(x); }; }
    bd._sig = sig;
  }
  if (opened || waiting) bd._sig = "";
}
// Written only when it says something new: nobody's tap makes the others' page blink or its words be read out again. Of the faces,
// only the one that has just answered moves.
function put(e, h, seats){
  if (e._h === h) return;
  var ticked = function(){ return [].map.call(e.querySelectorAll(".rd-seat.done"), function(s){ return s.getAttribute("aria-label"); }); }, was = seats ? ticked() : [];
  e._h = h; e.innerHTML = h;
  if (seats) [].forEach.call(e.querySelectorAll(".rd-seat.done"), function(s){ if (was.indexOf(s.getAttribute("aria-label")) >= 0) s.style.animation = "none"; });
}
function waitWords(ids){ return ids.length === 1 ? T("wait1", { name: name(ids[0]) }) : T("waitN", { n: ids.length }); }
function say(x, a, sent, opened, waiting, may){
  var big = "", small = "", ids = here(), btns = [], me = TPStudy.me(), rd = play().rd || {}, key = x.id + ":" + x.i, said = ans(x.i), row = "";
  if (opened){
    var got = Object.keys(said).filter(function(id){ return right(said[id]); }).length, all = Object.keys(said).length;
    big = got && got === all && all > 1 ? T("all", { r: a.k }) : got ? T("some", { r: a.k, n: got }) : T("none", { r: a.k });
    small = right(sent) ? T("mine") : sent && plain(sent) !== "-" ? T(K.chOf(plain(sent)) === K.chOf(a.k) ? "mineCh" : "mineNo", { r: plain(sent) }) : K.T("under", { h: K.head(K.chOf(a.k), K.vOf(a.k), K.ko()) });
    var mine = rd[me] === key, left = ids.filter(function(id){ return rd[id] !== key; });
    btns.push(["rdy", mine ? T("undo") : T("ready"), mine ? "" : "primary"]);
    if ((may || (mine && !boss())) && left.length && (left.length > 1 || left[0] !== me)) btns.push(["on", T("on"), mine ? "primary" : ""]);
    if (mine && left.length) small = waitWords(left);
    row = faces(ids, function(id){ return rd[id] === key; });
  } else {
    var none = ids.filter(function(id){ return !said[id]; });
    if (waiting){
      if (!my.at) my.at = Date.now();
      big = plain(sent) === "-" ? T("saidNo") : T("said", { r: plain(sent) }); small = none.length ? waitWords(none) : "";
      btns.push(["edit", T("change"), "wh-hint"]);
      if (none.length && (may || (none.length * 2 <= ids.length && Date.now() - my.at > SLOW_MS))) btns.push(["open", T("open"), "primary"]);
    } else {
      big = my.step === "c" ? K.T("whichC") : K.T(given() ? "onlyC" : "whichV", { c: my.ch });
      btns.push(["pass", T("unsure"), "wh-hint"]);
    }
    row = faces(ids, function(id){ return !!said[id]; });
  }
  put($("whSay"), "<b>" + esc(big) + "</b>" + (small ? "<span>" + esc(small) + "</span>" : ""));
  var fc = $("whFaces"); if (!fc){ fc = document.createElement("div"); fc.id = "whFaces"; $("whSay").parentNode.insertAdjacentElement("afterend", fc); } put(fc, row, true);
  var box = $("whBtns"); if (!box){ box = document.createElement("div"); box.id = "whBtns"; box.className = "wh-btns"; $("whBtn").replaceWith(box); box.onclick = function(ev){ var b = ev.target.closest("[data-w]"); if (b) press(b.getAttribute("data-w")); }; }
  var h = btns.map(function(b){ return '<button type="button" data-w="' + b[0] + '" class="' + b[2] + '">' + esc(b[1]) + "</button>"; }).join("");
  if (box._h !== h + key){ box._h = h + key; box._at = Date.now(); box.innerHTML = h; }
}
// Is anybody there who may go on for everyone?
function boss(){ var r = room(), pl = r.players || {}; return Object.keys(pl).some(function(id){ var p = pl[id]; return (id === r.hostId || p.isCoHost) && (p.online !== false || TPStudy.now() - (p.offlineSince || TPStudy.now()) < HELD_MS); }); }
function press(w){
  var x = run(), me = TPStudy.me(); if (!x || x.over) return;
  if (Date.now() - ($("whBtns")._at || 0) < 350) return;   // the second tap of a double one was meant for what stood there before
  if (w === "pass") return send("-");
  if (w === "edit"){ my.edit = true; my.step = given() ? "v" : "c"; my.ch = given() ? K.chOf(keys(x)[x.i]) : 0; my.at = 0; K.sfx("tap"); var up = {}; up["play/a/" + x.i + "/" + me] = null; write(up); return draw(true); }
  if (w === "open"){ K.sfx("tap"); return open(x); }
  if (w === "on"){ K.sfx("tap"); return next(x); }
  if (w === "rdy"){ var o = {}, on = (play().rd || {})[me] !== x.id + ":" + x.i; o["play/rd/" + me] = on ? x.id + ":" + x.i : null; K.sfx(on ? "confirm" : "tap"); write(o); }
}
function send(v){ var x = run(), up = {}; if (!x || x.open || x.over) return; up["play/a/" + x.i + "/" + TPStudy.me()] = v; my.edit = false; my.at = Date.now(); K.sfx("confirm"); write(up); }
document.addEventListener("click", function(ev){
  var b = ev.target.closest && ev.target.closest("#whBoard button[data-n]"), x = b && room() ? run() : null; if (!x || x.open || x.over || !$("whBtns")) return;
  ev.stopPropagation();
  var n = +b.getAttribute("data-n");
  if (my.step === "c"){ my.ch = n; my.step = "v"; K.sfx("tap"); return book(x); }
  var a = item(x), k = my.ch + ":" + n, ok = k === a.k || K.twins(a).indexOf(k) >= 0;
  send(k + (ok ? "+" : ""));
}, true);
// My own record, as alone: what I found, or what comes back to me tomorrow. Whoever came after the answer opened has none for it.
function record(x, a, sent){ if (!sent || told[x.id + x.i]) return; told[x.id + x.i] = 1; P.answer(a.k, right(sent), K.today(), given(), set().lv === "tough"); }

function over(x, whole){
  if (!whole && wh.view === "withdone") return people();
  var ks = keys(x), me = TPStudy.me(), any = function(i){ return Object.keys(ans(i)).some(function(id){ return right(ans(i)[id]); }); };
  var got = ks.filter(function(k, i){ return any(i); }), rest = ks.filter(function(k, i){ return !any(i); }), mine = ks.filter(function(k, i){ return ans(i)[me] && !right(ans(i)[me]); }), may = TPStudy.manages();
  document.body.classList.remove("wh-found"); $("whMain").classList.remove("with");
  // paid together, the same for everybody who took part: what they found as one
  var part = function(id){ return ks.filter(function(k, i){ return ans(i)[id]; }).length * 2 >= ks.length; };
  if (root.TPShells && part(me) && !told["paid" + x.id]){ told["paid" + x.id] = 1;
    TPShells.round({ key: "where-" + TPStudy.code() + x.id, pct: Math.round(100 * got.length / ks.length), words: got.length, verses: ks, people: here().filter(function(id){ return id !== me && part(id); }) }); }
  K.draw("withdone", '<div class="col"><section class="panel wh-done"><h2>' + esc(got.length === ks.length ? T("sumAll") : got.length ? T("sum", { n: got.length, t: ks.length }) : T("sum0", { t: ks.length })) + '</h2><p class="sh-line" data-shells-line role="status" hidden></p>' +
    (got.length ? '<p class="rv-label">' + esc(T("foundH")) + "</p>" + K.chips(got.slice().sort(P.order), "ok") : "") + (rest.length ? '<p class="rv-label">' + esc(T("nextH")) + "</p>" + K.chips(rest.slice().sort(P.order), "back") : "") +
    (mine.length ? '<p class="rv-label">' + esc(T("tomH")) + "</p>" + K.chips(mine.slice().sort(P.order), "back") : "") +
    (may ? '<div class="btn-row"><button type="button" class="primary wh-go" id="whMoreAll">' + esc(T("more")) + '</button><button type="button" id="whSetAll">' + esc(T("change2")) + "</button></div>" : '<p class="wh-count">' + esc(T("hostMore")) + "</p>") +
    '<div class="wh-here" id="whHere"></div></section></div><div class="col">' + chatHTML() + "</div>");
  if (may){ $("whMoreAll").onclick = begin; $("whSetAll").onclick = function(){ K.sfx("tap"); write({ "play/run": null, "play/a": null, "play/rd": null }); }; }
  if (root.TPShells && TPShells.repaint) TPShells.repaint();
  people(); chatDraw(); if (whole) K.sfx(got.length === ks.length ? "milestone" : "finish");
}

// ── The talk ── the games' chat, its look, its lines and its filter
var chat = { ref: null, cb: null, l: [] };
function chatHTML(){ return '<section class="panel wh-chat" id="whChat" data-glide="off"><h2>' + esc(T("chat")) + '</h2><div class="chat-box" id="whLines" role="log"></div><form class="chat-row" id="whForm"><input type="text" id="whText" maxlength="300" autocomplete="off" aria-label="' + esc(T("chat")) + '" placeholder="' + esc(T("chatPh")) + '"><button type="submit">' + esc(RRG.t("msg.send")) + '</button></form><p class="note" id="whNote" role="alert"></p></section>'; }
function chatOn(){
  var ref = TPStudy.ref(); chatOff(); chat.l = []; if (!ref) return;
  chat.ref = ref.child("chat").limitToLast(50); var from = Date.now() + 600;
  chat.cb = function(s){ var m = s.val(); if (!m || m.kind !== "msg" || !m.text) return; chat.l.push(m); if (chat.l.length > 60) chat.l.shift(); chatDraw(); if (Date.now() > from && m.from !== TPStudy.me()) K.sfx("chat"); };
  chat.ref.on("child_added", chat.cb);
}
function chatOff(){ if (chat.ref) chat.ref.off("child_added", chat.cb); chat.ref = null; chat.l = []; }
function chatDraw(){
  var box = $("whLines"), f = $("whForm"); if (!box) return;
  box.innerHTML = chat.l.map(function(m){ return '<div class="chat-msg has-face">' + avatarHTML(m) + "<span>" + RRG.sayerHTML(m.name) + esc(m.text) + "</span></div>"; }).join(""); box.scrollTop = box.scrollHeight;
  if (!f.onsubmit) f.onsubmit = function(ev){
    ev.preventDefault(); var i = $("whText"), t = i.value.trim().replace(/\s+/g, " ").slice(0, 300), r = room(), p = r && r.players[TPStudy.me()]; if (!t || !p) return;
    if (containsProfanity(t)){ $("whNote").textContent = RRG.t("sd.chatNotAllowed"); return; }
    $("whNote").textContent = ""; i.value = "";
    TPStudy.ref().child("chat").push({ kind: "msg", from: TPStudy.me(), name: p.name, avatarId: p.avatarId || "", text: t, at: firebase.database.ServerValue.TIMESTAMP }).catch(function(){ $("whNote").textContent = T("failed"); i.value = t; });
  };
}

// ── In and out of the room ──
var own = null;
function goIn(){ if (!own){ own = { set: wh.set, n: wh.n, lv: wh.lv, tr: wh.tr }; wh.mineTr = false; } if (set().tr && (set().tr === "korean") !== (wh.tr === "korean") && !TPStudy.manages() && (wh.tr === "korean") !== K.ko()) wh.wantTr = TPReview.defaultTr(); last = ""; mySet = ""; my.key = ""; wh.room = function(again){ draw(again !== undefined || true); }; K.forget(); chatOn(); changed(); }
function goOut(){
  clearTimeout(timer); chatOff(); wh.room = null; document.body.classList.remove("wh-found"); $("whMain").classList.remove("with");
  var o = own; own = null; if (!o){ return K.start(); }
  wh.set = o.set; wh.n = o.n; wh.lv = o.lv;
  if (o.tr !== wh.tr) K.load(o.tr).then(function(){ wh.tr = o.tr; K.start(); }, K.start); else K.start();
}
// The host and co-hosts turn the page's own controls; what they choose goes to the room and not into their own settings.
wh.share = function(){ if (!wh.room) return false; if (TPStudy.manages()) write({ "play/set": pick() }); return true; };
TPStudy.setup({ game: "written", cursors: false, at: function(){ return ""; }, zone: function(){ return "off"; },
  make: function(){ var s = K.goodSet(wh.set) ? wh.set : K.firstSet(); return { set: clean(Object.assign({ n: wh.n, lv: wh.lv, tr: wh.tr }, s)) }; },
  inRoom: goIn, out: goOut, changed: function(){ if (wh.room) changed(); } });
root.TPWhereTogether = { words: S, state: function(){ return { run: run(), my: my, item: run() && !run().over ? item(run()) : null }; } };
(function(){
  // by a friend's link, or by "Join" on an invite, which leaves the code in this tab
  var m = /[?&]code=([A-Z2-9]{6})(?:&|$)/i.exec(location.search), code = m ? m[1].toUpperCase() : "";
  try { code = sessionStorage.getItem("rrgJoinInvite") || code; sessionStorage.removeItem("rrgJoinInvite"); } catch(e){}
  // Not before it is known who is here: somebody signed in would be asked for a name like a stranger.
  (function go(n){ if (!RRG._authResolved && n < 80) return setTimeout(function(){ go(n + 1); }, 100); if (code) TPStudy.join(code, true); else TPStudy.back(); })(0);
})();
})(window);
