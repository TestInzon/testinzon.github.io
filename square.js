/* square.js: the village, the page (square.html)
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: a place where people on 13 Pages meet as their characters, "let's do with everyone for now"; "something that looks really nice and
   wide and expansive. But doesn't overload weaker computers. All at once"; "all maps should be able to have a pop-up shop of every activity".
   One walks about in it, greets, and goes into one of the five houses, each an activity. The place, the camera and walking: square-walk.js.
   What people say here are ready-made lines: nobody types.
     TP_SQUARE in leave-seat.js     the one switch: false, and nothing on the site leads here any more
     TPSquare.WHO    who meets whom: "everyone" with an account, or "friends" */
(function(root){
"use strict";
var S = root.TPSquare = { ON: root.TP_SQUARE !== false, WHO: "everyone" };
var SAYS = S.SAYS = [["Hello!", "안녕하세요!"], ["Nice to meet you!", "만나서 반가워요!"], ["This way!", "이쪽이에요!"], ["Wait for me!", "같이 가요!"], ["What a view!", "경치가 정말 좋네요!"], ["Shall we play?", "같이 할까요?"], ["Yes, let's!", "네, 좋아요!"], ["Maybe later", "다음에 해요"], ["Well done!", "정말 잘했어요!"], ["Thank you!", "고마워요!"], ["Haha!", "하하하!"], ["Peace be with you!", "평안하세요!"], ["See you soon!", "또 만나요!"]];
var HOUSES = ["showdown", "stamp", "impostor", "where", "origin"], OPENS = { showdown: 1, stamp: 1, where: 1 }, SHOPS = { ride: "garage", wear: "wardrobe", home: "garage" };
var W = {
  leave: ["Leave", "나가기"], title: ["The village", "마을"], you: ["You", "나"], close: ["Close", "닫기"],
  wave: ["Wave", "인사"], dance: ["Dance", "춤추기"], say: ["Say", "말하기"], photo: ["Photo", "사진"], play: ["Play", "활동"], stop: ["Stop", "그만"],
  waits: ["{name} is waiting", "{name}님이 기다리고 있어요"], waitsMore: ["{name} and {n} more are waiting", "{name}님 외 {n}명이 기다리고 있어요"], seats: ["{n} of {m} places taken", "{m}자리 중 {n}자리 찼어요"], joinIn: ["Join", "함께하기"], moreWait: ["and {n} more lobbies", "다른 로비 {n}개 더"], nobody: ["Nobody is waiting here just now.", "지금은 여기서 기다리는 사람이 없어요."],
  openIt: ["Wait here for others", "여기서 사람들 기다리기"], waiting: ["{n} waiting", "{n}명 대기 중"],
  how: ["Tap the ground to walk there, or use the round stick. Drag to look around.", "바닥을 누르거나 둥근 스틱으로 걸어요. 화면을 밀면 둘러볼 수 있어요."], howKeys: ["Click the ground or use W A S D to walk. Drag to look around.", "바닥을 클릭하거나 W A S D로 걸어요. 화면을 끌면 둘러볼 수 있어요."],
  pick: ["What would you like to do?", "무엇을 해 볼까요?"], pickP: ["Every house in the village is one of our activities.", "마을의 집마다 활동이 하나씩 있어요."], go: ["Go in", "들어가기"], walk: ["Walk there", "걸어서 가기"],
  ride: ["The workshop", "탈것 가게"], rideP: ["Cars, motorbikes and everything that rolls or flies.", "자동차, 오토바이, 구르고 나는 모든 것."], wear: ["The clothes stall", "옷 가게"], wearP: ["Hats, scarves and more for your character.", "내 캐릭터의 모자, 목도리와 여러 가지."], home: ["The home stall", "살림 가게"], homeP: ["Things that make your garage a home.", "차고를 집처럼 꾸며 줄 물건들."], see: ["See what there is", "구경하기"],
  save: ["Save", "저장하기"], share: ["Share", "공유하기"], again: ["Once more", "한 번 더 찍기"], photoOf: ["Your photo", "내 사진"], photoAt: ["In the village", "마을에서"],
  flat: ["This device shows the village as a picture. The houses are open all the same.", "이 기기에서는 마을을 그림으로 보여 줘요. 집들은 그대로 열려 있어요."], noway: ["There's no way to walk there", "거기로 가는 길이 없어요"], noroom: ["There's too little room here. Take a few steps and try again.", "여기는 자리가 좁아요. 조금 걸어가서 다시 해 보세요."],
  here: ["{n} here", "{n}명 있어요"], five: ["High five", "하이파이브"], hello: ["Say hello", "인사하기"], add: ["Add as a friend", "친구 추가"], asked: ["Friend request sent", "친구 요청을 보냈어요"], isFriend: ["Your friend", "내 친구"], met: ["Walking through the village", "마을을 거닐고 있어요"], block: ["Block", "차단하기"], blockAsk: ["Block {name}? You won't see each other any more, and {name} isn't told.", "{name}님을 차단할까요? 서로 보이지 않게 되고, {name}님에게는 알리지 않아요."], blockYes: ["Block", "차단하기"], no: ["Not now", "나중에"],
  fiveAsk: ["{name} wants a high five!", "{name}님이 하이파이브하재요!"], fiveGo: ["High five!", "하이파이브!"], fiveSent: ["Waiting for {name}'s hand…", "{name}님의 손을 기다리는 중…"],
  alone: ["Create an account to meet the others here", "계정을 만들면 여기서 다른 사람들을 만날 수 있어요"], full: ["The village is full just now, so you walk on your own.", "지금은 마을이 꽉 차서 혼자 거닐어요."], tab: ["You're in the village on another page", "다른 페이지에서 마을에 있어요"], lost: ["The line is gone. Connecting again…", "연결이 끊어졌어요. 다시 연결하는 중…"],
  doze: ["You dozed off. Tap to wake up.", "깜빡 졸았어요. 누르면 깨어나요."], out: ["You were away for a while", "한동안 자리를 비우셨어요"], outP: ["So your place went to somebody else. The village is still there.", "그래서 자리를 다른 사람에게 내주었어요. 마을은 그대로 있어요."], back: ["Back to the village", "마을로 돌아가기"]
};
/* what the clock on this device says: bright from seven to five, dark from eight to five, and in between it turns */
S.day = function(d){ var h = d.getHours() + d.getMinutes() / 60; return h < 5 || h >= 20 ? 0 : h < 7 ? (h - 5) / 2 : h < 17 ? 1 : (20 - h) / 3; };
S.W = W; if (!document.getElementById("sq")) return;
var $ = function(id){ return document.getElementById(id); }, VER = (/[?&]v=[\d.]+/.exec((document.currentScript || {}).src || "") || [""])[0], esc = function(x){ return escapeHTML(String(x == null ? "" : x)); };
function ko(){ return RRG.langPref() === "ko"; }
function l(p){ return p[ko() ? 1 : 0]; }
function w(k, p){ var s = l(W[k]); return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
function calm(){ return !!(root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
function play(k, o){ if (root.TPSfx) TPSfx.play(k, o); }
function game(g){ return g === "where" || g === "origin" ? RRG.gameName(g === "where" ? "written" : "origin") || RRG.GAME_CARDS[g].title : RRG.gameName(g); }
function btn(a, ic, words, cls, more){ return '<button type="button" data-sq="' + a + '"' + (more || "") + (cls ? ' class="' + cls + '"' : "") + ">" + (ic ? RRG.ic(ic) : "") + "<span>" + esc(words) + "</span></button>"; }
var V = null, me = null, ME = "me", open_ = "", door = "", shutDoor = "", says = {}, tags = {}, signs = {}, photo = null, photoUrl = "", snapT = [], lineT = 0, routed = false, opening = false, flat = false, moved = false, crowd = 1, ways = {}, fiveFrom = "", fiveTo = "", asked = {}, last = Date.now(), dozing = false; S.people = {};
var el = $("sq"), over = $("sqOver");
S.state = function(){ return { V: V, open: open_, door: door, flat: flat }; };

function day(){ var m = /[?&]day=([\d.]+)/.exec(location.search); return m ? Math.min(1, +m[1]) : S.day(new Date()); }

function who(){ var i = RRG.identity() || rrgCachedIdentity(); return i && i.avatarId ? { name: i.name || "", avatarId: i.avatarId, look: i.look || null } : null; }
function guard(){
  if (!S.ON){ rrgGo("home.html"); return false; }
  if (!RRG.ready || routed) return !routed; if (RRG.user ? RRG.profileComplete() : guestComplete()) return true;
  routed = true; try { sessionStorage.setItem("rrgNoAutoHome", "1"); } catch(e){} rrgGo("index.html"); return false;
}
/* where I stood when I went into a house, for the way back */
function kept(){ try { var k = JSON.parse(sessionStorage.getItem("tp_sq_at") || "null"); return k && Date.now() - k.t < 6 * 3600e3 && isFinite(k.x) && isFinite(k.z) ? k : null; } catch(e){ return null; } }
function keep(){ var p = V && V.G.me; if (p) try { sessionStorage.setItem("tp_sq_at", JSON.stringify({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), q: +(p.q + (door ? Math.PI : 0)).toFixed(2), t: Date.now() })); } catch(e){} }

async function enter(){
  if (opening || V || flat) return; if (TPGL.flat()) return laid(); opening = true;
  try {
    var small = Math.min(innerWidth, innerHeight) < 700, light = TPGL.eased() >= 2 || (small && (navigator.hardwareConcurrency || 4) <= 4), M = await import("./square-walk.js" + VER);
    V = await M.village({ box: $("sqView"), clock: function(){ return RRG.serverNow(); }, said: function(m){ if (S.net) S.net.way(m); }, steps: steps, calm: calm(), light: light, tap: tap, door: atDoor, drawn: tagsDraw });
    var k = kept(), at = k && V.map.free(k.x, k.z) ? [k.x, k.z, k.q] : arrive(); me = who(); V.day(day()); await V.G.add(ME, { avatarId: me.avatarId, look: me.look, me: true, at: at, name: me.name });
    meet(); V.look.to.yaw = V.look.yaw = at[2] + Math.PI; V.step(0); V.go(); el.classList.add("open"); paint(); if (root.TPQuiet) TPQuiet({ view: el, busy: function(){ return !!(open_ || dozing || el.classList.contains("snap") || el.querySelector(".vl-ask, .vl-line.on")); } }).start(); V.more(); hint(); music(); if (root.TPHelper && TPHelper.ON && TPHelper.kept().on) aide();
    setInterval(function(){ if (V && !document.hidden) V.day(day()); }, 60000);
  } catch(e){ console.warn("village", e); if (V){ V.end(); V = null; } laid(); }
}
/* ── the helper ── (helper.js: who it is, helper3d.js: how one sees it) fetched the first time somebody has one */
var aiding = null; function aide(){
  if (!root.TPHelper || !TPHelper.ON || !V) return Promise.resolve(null); return aiding || (aiding = import("./helper3d.js" + VER).then(function(M){
    var g = V.ground, H = M.helpers({ G: V.G, S: V.S, C: g.flat, view: V.cam, map: V.map, near: g.near, passes: g.passes, tall: g.tall, eye: g.eye, aim: g.aim, put: g.put, show: g.show, doors: V.doors.concat(V.shops).map(function(d){ return d.front; }), place: "village", been: function(p){ return p === "village"; },
      day: function(){ return V.time; }, clock: function(){ return RRG.serverNow(); }, lang: RRG.langPref, calm: calm(), lite: V.light, shot: function(){ return V.look.shot ? V.look : null; }, busy: function(){ return !!(open_ || dozing || document.hidden || says[ME]); },
      words: function(id, t, ms){ speak(id, t, ms); }, sound: function(k){ play(k === "come" ? "helperCome" : "helperGo"); } });
    V.aid = H; TPHelper.join(H, { me: function(){ return me; }, told: function(a){ if (S.net) S.net.dress({ h: a || null }); S.h = a; }, paint: function(){ dock(); if (open_.indexOf("hp:") === 0 && !TPHelper.here() && open_ !== "hp:pick") overDraw(""); }, line: line });
    Object.keys(S.people).forEach(function(id){ theirs(id); }); return H;
  }).catch(function(e){ aiding = null; console.warn("helper", e); line(w("noway")); return null; }));
}
function theirs(id){ var p = S.people[id], h = p && p.h || ""; if (!h && !aiding) return; aide().then(function(H){ if (!H) return; p = S.people[id]; h = p && p.h || ""; if (H.avatar(id) !== h){ if (h) H.call(id, h); else H.send(id); } }); }
/* where my helper stands, for a picture of the two */ function pair(){ var h = V && V.aid && V.aid.all.get("me"); return h && h.p && !h.seat ? [h.p.x, h.p.z] : null; }
function hp(a){ if (a === "five" || a === "photo"){ overDraw(""); if (a === "photo") return snap(); return aide().then(function(H){ var h = H && H.all.get("me"); if (!h) return; if (!h.high(function(){ play("clap"); })) return line(w("noroom")); var K = V.look, k = K.to.k, on = setInterval(function(){ if (V && (h.meeting || V.G.doing(ME) === "five")) return; clearInterval(on); if (!V || K.shot) return; K.mid = null; K.to.k = k; }, 400); K.mid = pair; K.to.k = Math.max(k, .85); }); }
  aide().then(function(H){ if (!H) return; var r = TPHelper.press(a); if (r === "") overDraw(""); else if (r) overDraw("hp:" + r); play("tap"); }); }
/* not everybody on one stone: somewhere on the south side, turned to the fountain */
function arrive(){ for (var i = 0; i < 20; i++){ var a = (Math.random() - .5) * 2.2, r = 9.5 + Math.random() * 5, x = Math.sin(a) * r, z = Math.cos(a) * r; if (V.map.free(x, z)) return [x, z, Math.atan2(-x, -z)]; } return [0, 12, Math.PI]; }
function laid(){ flat = true; document.body.classList.add("is-flat"); $("sqFlat").classList.remove("hidden"); paint(); }
function hint(){ var n = 0; try { n = +localStorage.getItem("tp_sq_how") || 0; localStorage.setItem("tp_sq_how", n + 1); } catch(e){} if (n < 3) setTimeout(function(){ line(w(matchMedia("(pointer: coarse)").matches ? "how" : "howKeys"), 8000); }, 900); }
function music(){ if (TPSfx.wake) TPSfx.wake(function(){ TPMusic.apply(); }); TPMusic.now({ of: "house", scene: "calm", map: me.avatarId }); }
var stepAt = 0; function steps(mine){ var n = performance.now(); if (n - stepAt < 90) return; stepAt = n; play("walkOut", { soft: !mine }); }

/* ── the others ── (square-net.js); without an account, or before the rules for it are in force, one walks about alone */
function meet(){
  if (S.net || !V || !RRG.user || !root.TPSquareNet) return; var names = blockedNames();
  S.net = TPSquareNet.join({ db: RRG._db, uid: RRG.user.uid, near: V.light ? 10 : 16, seat: { n: RRG.username(), a: me.avatarId, l: me.look ? JSON.stringify(me.look) : null, h: S.h || null }, blocked: names, may: function(n){ return S.WHO !== "friends" || friend(n); }, on: {
    in: function(id, p, f){ S.people[id] = p; V.G.add(id, { avatarId: p.avatarId, look: p.look, at: [f[0], f[1], 0], way: ways[id], name: p.name }).then(function(){ if (S.people[id] && ways[id]) V.G.told(id, ways[id]); theirs(id); }).catch(function(){}); },
    out: function(id){ if (V.aid) V.aid.send(id); delete S.people[id]; delete ways[id]; V.G.leave(id); if (open_ === "who:" + id) overDraw(""); if (fiveFrom === id || fiveTo === id){ fiveFrom = fiveTo = ""; sheet(); } }, dress: function(id, p){ S.people[id] = p; V.G.dress(id, p); theirs(id); },
    way: function(id, m){ ways[id] = m; V.G.told(id, m); }, act: acted, count: function(n){ if (n !== crowd){ crowd = n; paint(); } }, seated: function(){ var p = V.G.me; if (p) S.net.here(p.x, p.z); },
    alone: function(why){ S.net = null; S.why = why; if (why === "full") line(w("full"), 6000); }, end: function(why){ S.net = null; gather(); if (why === "tab") line(w("tab"), 6000); } } });
  if (!S.unwatch && root.TPOpen) S.unwatch = TPOpen.watch(RRG._db, blockedNames, atDoors);
  S.net.where = function(id){ var q = V && V.G.place(id); return q ? [q.x, q.z] : null; };
}
function blockedNames(){ var names = {}; Object.keys(RRG.blocked || {}).forEach(function(u){ names[RRG.blocked[u].name] = true; }); return names; }
/* ── who waits to play ── (the owner: "see who's waiting to play an activity, even if it's strangers") A lobby its host has opened to everyone (open-lobby.js)
   stands at its activity's door: up to three of its people to the sides of it, turned to the square, and the card at the door lets one in */
S.open = {}; var waiting = {}, SPOTS = [[1.9, .5], [-1.9, .5], [2.8, .95]];
function lobbies(g){ return S.open[g] || []; }
function crowdAt(g){ return lobbies(g).reduce(function(n, o){ return n + o.n; }, 0); }
function atDoors(list){
  var by = {}, want = {}, room = V && V.light ? 4 : 10; list.forEach(function(o){ if (OPENS[o.g]) (by[o.g] = by[o.g] || []).push(o); }); S.open = by; Object.keys(by).forEach(function(g){ by[g].sort(function(a, b){ return b.n - a.n || (a.code < b.code ? -1 : 1); }); });
  /* round after round, so that no door gets all of them */
  for (var i = 0; i < SPOTS.length; i++) HOUSES.forEach(function(g){ var L = [].concat.apply([], (by[g] || []).map(function(o){ return o.people.map(function(p){ return [o, p]; }); })), e = L[i]; if (e && room-- > 0) want["w:" + g + ":" + i] = { g: g, i: i, p: e[1], key: JSON.stringify([e[1].name, e[1].avatarId, e[1].look]) }; });
  if (V) Object.keys(waiting).forEach(function(id){ if (!want[id] || want[id].key !== waiting[id].key){ delete waiting[id]; V.G.leave(id); } });
  if (V) Object.keys(want).forEach(function(id){ if (waiting[id]) return; var q = want[id], d = V.doors.filter(function(x){ return x.id === q.g; })[0], s = SPOTS[q.i]; if (!d) return; waiting[id] = q;
    var x = d.x + Math.cos(d.q) * s[0] + Math.sin(d.q) * s[1], z = d.z - Math.sin(d.q) * s[0] + Math.cos(d.q) * s[1]; V.G.add(id, { avatarId: q.p.avatarId, look: q.p.look, at: [x, z, d.q - Math.sign(s[0]) * .35], detail: "light", name: q.p.name }).catch(function(){}); });
  if (/^(at:|play)/.test(open_)) overDraw(open_);
}
function hail(g){ var id = "w:" + g + ":0"; if (V && waiting[id]) V.G.do(id, "wave", RRG.serverNow() + 200); }
function gather(){ Object.keys(S.people).forEach(function(id){ if (V && V.aid) V.aid.send(id); delete S.people[id]; if (V) V.G.leave(id); }); ways = {}; crowd = 1; paint(); }
function friend(n){ var F = RRG.friendInfo || {}; return Object.keys(RRG.friends || {}).some(function(u){ return (F[u] || RRG.friends[u] || {}).name === n; }); }
function acted(id, what, at, x){
  var p = S.people[id], mine = S.net && S.net.id, to = x === mine ? ME : x; if (!p) return;
  if (what === "say"){ var s = SAYS[+x]; if (s){ speak(id, l(s)); V.G.do(id, "talk", RRG.serverNow()); } return; } if (what === "ask"){ if (x === "five:" + mine){ fiveFrom = id; sheet(); play("bell"); setTimeout(function(){ if (fiveFrom === id){ fiveFrom = ""; sheet(); } }, 9000); } return; }
  if (what === "five"){ V.G.do(id, "five", at, { to: to }); V.G.do(to, "five", at, { to: id }); if (to === ME){ fiveTo = ""; sheet(); setTimeout(function(){ play("clap"); }, Math.max(0, at - RRG.serverNow())); } return; }
  if (what === "doze"){ p.doze = x !== "off"; return; } if (what === "dance" && x === "off"){ V.G.stop(id); return; } V.G.do(id, what, at, { to: to });
}
function five(id){ fiveTo = id; S.net.act("ask", RRG.serverNow(), "five:" + id); V.G.near(id); overDraw(""); sheet(); setTimeout(function(){ if (fiveTo === id){ fiveTo = ""; sheet(); } }, 9500); }
function fiveYes(){ var id = fiveFrom, far = V.G.beside(id); fiveFrom = ""; sheet(); if (far === false) V.G.near(id); setTimeout(function(){ if (!S.people[id] || !S.net) return; var at = RRG.serverNow() + 800; S.net.act("five", at, id); V.G.do(ME, "five", at, { to: id }); V.G.do(id, "five", at, { to: ME }); setTimeout(function(){ play("clap"); }, 800); }, (far === false ? .9 : far) * 1000 + 250); }
function sheet(){
  var e = el.querySelector(".vl-ask"), p = S.people[fiveFrom || fiveTo], h = ""; if (p) h = '<div class="vl-head">' + (fiveFrom ? '<span class="vl-face">' + avatarHTML(p) + "</span>" : '<span class="vl-spin" aria-hidden="true"></span>') + "<div><h2>" + esc(w(fiveFrom ? "fiveAsk" : "fiveSent", { name: p.name })) + "</h2></div></div>" + (fiveFrom ? '<div class="vl-two">' + btn("fiveNo", "", w("no")) + btn("fiveYes", "hand", w("fiveGo"), "primary") + "</div>" : "");
  if (!h){ if (e) e.remove(); return; } if (!e){ e = document.createElement("div"); e.className = "vl-ask in"; e.setAttribute("role", "alertdialog"); el.appendChild(e); requestAnimationFrame(function(){ e.classList.add("on"); }); } put(e, h);
}
/* ── gone quiet ── (the owner: "if they've been gone for a while, even though they're in the village, they can be kicked out") five minutes: dozing, nothing more
   is listened to; fifteen: out, and the place is free for somebody else. One press brings one back */
var DOZE = 5 * 60000, OUT = 15 * 60000;
function awake(){ last = Date.now(); if (dozing){ dozing = false; el.classList.remove("doze"); line(""); if (S.net){ S.net.near(null); S.net.act("doze", RRG.serverNow(), "off"); } if (V) V.go(); } if (S.net) S.net.alive(); }
function quietly(){ var q = Date.now() - last; if (!V || open_ === "out") return; if (q > OUT){ if (S.net){ S.net.leave(); S.net = null; gather(); } V.stop(); overDraw("out"); return; } if (q > DOZE && !dozing){ dozing = true; el.classList.add("doze"); if (S.net){ S.net.act("doze", RRG.serverNow()); S.net.near(0); } line(w("doze"), OUT); V.stop(); } }
["pointerdown", "pointermove", "keydown", "wheel"].forEach(function(n){ root.addEventListener(n, function(){ if (open_ !== "out") awake(); }, { passive: true, capture: true }); });
setInterval(function(){ quietly(); if (S.net && V && !dozing){ var p = V.G.me; if (p) S.net.here(p.x, p.z); } }, 2500);

/* ── what lies over it ── */
function put(e, h){ if (e._h !== h){ e._h = h; e.innerHTML = h; } }
function paint(){
  put($("sqTop"), btn("leave", "signout", w("leave"), "vl-pill vl-out", ' data-fades') + '<p class="vl-pill vl-who" data-fades><span>' + esc(w("title")) + "</span>" + (crowd > 1 ? '<b aria-label="' + esc(w("here", { n: crowd })) + '">' + RRG.ic("users") + crowd + "</b>" : "") + "</p>" + (RRG.ready && !RRG.user ? btn("join", "userplus", w("alone"), "vl-pill sq-join", ' data-fades') : "") + (flat ? "" : btn("view", "eye", rrgT("look.view"), "vl-pill sq-eye", ' data-fades'))); dock(); overDraw(open_);
  if (flat) put($("sqFlat"), '<img src="assets/square/village-square.webp" alt="" width="1600" height="900"><p>' + esc(w("flat")) + '</p><div class="vl-games">' + HOUSES.map(function(g){ return '<a href="' + RRG.GAME_CARDS[g].url + '"><img src="' + RRG.gameCover(RRG.GAME_CARDS[g]) + '" alt="" width="640" height="360"><span>' + esc(game(g)) + "</span></a>"; }).join("") + "</div>");
}
function dock(){ var hb = root.TPHelper && !flat ? TPHelper.button() : null, on = V && V.G.doing(ME) === "dance"; put($("sqDock"), btn("wave", "hand", w("wave")) + btn("dance", on ? "stop" : "music", w(on ? "stop" : "dance"), on ? "on" : "") + btn("say", "chat", w("say")) + (hb ? '<button type="button" data-hp="go" class="' + (hb.on ? "on" : "") + '" aria-label="' + esc(hb.full) + '">' + RRG.ic("bot") + "<span>" + esc(hb.words) + "</span></button>" : "") + btn("photo", "picture", w("photo")) + btn("play", "gamepad", w("play"), "vl-play")); }
function line(words, ms){ var e = $("sqLine"); clearTimeout(lineT); e.textContent = words; e.classList.toggle("on", !!words); lineT = setTimeout(function(){ e.classList.remove("on"); }, ms || 3000); }
function overDraw(what){
  open_ = what; var h = "", x = btn("shut", "x", "", "vl-shut", ' aria-label="' + esc(w("close")) + '"');
  if (what === "say") h = '<div class="vl-card vl-lines" role="dialog" aria-label="' + esc(w("say")) + '">' + x + "<h2>" + esc(w("say")) + '</h2><div class="vl-words">' + SAYS.map(function(s, i){ return '<button type="button" data-sq="line" data-i="' + i + '">' + esc(l(s)) + "</button>"; }).join("") + "</div></div>";
  if (what === "play") h = '<div class="vl-veil" data-sq="shut"></div><div class="vl-pick" role="dialog" aria-label="' + esc(w("pick")) + '">' + x + "<h2>" + esc(w("pick")) + "</h2><p>" + esc(w("pickP")) + '</p><div class="vl-games">' + HOUSES.map(function(g){ return '<button type="button" data-sq="house" data-g="' + g + '"><img src="' + RRG.gameCover(RRG.GAME_CARDS[g]) + '" alt="" width="640" height="360"><span>' + esc(game(g)) + "</span>" + (crowdAt(g) ? "<em>" + RRG.ic("users") + esc(w("waiting", { n: crowdAt(g) })) + "</em>" : "") + "</button>"; }).join("") + "</div></div>";
  if (what.indexOf("at:") === 0){ var g = what.slice(3), far = door !== g, some = lobbies(g).length;
    if (SHOPS[g]) h = '<div class="vl-card sq-door plain" role="dialog" aria-label="' + esc(w(g)) + '">' + x + "<h2>" + esc(w(g)) + "</h2><p>" + esc(w(g + "P")) + "</p>" + btn("shop", "", w("see"), "primary wide", ' data-g="' + g + '"') + "</div>";
    else h = '<div class="vl-card sq-door" role="dialog" aria-label="' + esc(game(g)) + '">' + x + '<img src="' + RRG.gameCover(RRG.GAME_CARDS[g]) + '" alt="" width="640" height="360"><h2>' + esc(game(g)) + "</h2><p>" + esc(RRG.t("game." + g + ".desc")) + "</p>" + whoWaits(g) + (far ? '<div class="vl-two">' + btn("walk", "", w("walk"), "", ' data-g="' + g + '"') + btn("in", "", w("go"), some ? "" : "primary", ' data-g="' + g + '"') + "</div>" : btn("in", "", w("go"), some ? "wide" : "primary wide", ' data-g="' + g + '"')) + "</div>"; }
  if (what.indexOf("who:") === 0){ var q = S.people[what.slice(4)]; if (!q) return overDraw(""); var fr = friend(q.name);
    h = '<div class="vl-card" role="dialog" aria-label="' + esc(q.name) + '">' + x + '<div class="vl-head"><span class="vl-face">' + avatarHTML(q) + "</span><div><h2>" + esc(q.name) + "</h2><p>" + esc(w(fr ? "isFriend" : "met")) + '</p></div></div><div class="vl-two">' + btn("five", "hand", w("five")) + btn("hello", "chat", w("hello")) + "</div>" + (fr ? "" : asked[q.name] ? '<p class="sq-asked">' + RRG.ic("check") + esc(asked[q.name]) + "</p>" : btn("add", "userplus", w("add"), "primary wide")) + btn("block", "", w("block"), "vl-quiet") + "</div>"; }
  if (what.indexOf("block:") === 0){ var z = S.people[what.slice(6)]; if (!z) return overDraw(""); h = '<div class="vl-card" role="alertdialog"><p class="sq-ask">' + esc(w("blockAsk", { name: z.name })) + '</p><div class="vl-two">' + btn("shut", "", w("no")) + btn("blockYes", "", w("blockYes"), "danger") + "</div></div>"; }
  if (what.indexOf("hp:") === 0) h = TPHelper.card(what.slice(3).split(":")[0], (S.people[what.split(":")[2]] || {}).name, (S.people[what.split(":")[2]] || {}).h);
  if (what === "out") h = '<div class="vl-veil"></div><div class="vl-card sq-out" role="dialog"><h2>' + esc(w("out")) + "</h2><p>" + esc(w("outP")) + "</p>" + btn("back", "", w("back"), "primary wide") + "</div>";
  if (what === "photo") h = '<div class="vl-veil" data-sq="shut"></div><div class="vl-pick vl-photo" role="dialog" aria-label="' + esc(w("photoOf")) + '">' + x + "<h2>" + esc(w("photoOf")) + '</h2><img src="' + photoUrl + '" alt=""><div class="vl-two">' + btn("photo", "repeat", w("again")) + (navigator.canShare && photo && navigator.canShare({ files: [new File([photo], "a.jpg", { type: "image/jpeg" })] }) ? btn("share", "share", w("share")) : "") + btn("save", "download", w("save"), "primary") + "</div></div>";
  put(over, h); over.classList.toggle("on", !!h);
}
function whoWaits(g){
  if (!OPENS[g] || !S.net) return ""; var L = lobbies(g); if (!L.length) return '<div class="sq-waits none"><p>' + esc(w("nobody")) + "</p>" + btn("openIt", "users", w("openIt"), "wide", ' data-g="' + g + '"') + "</div>";
  return '<div class="sq-waits">' + L.slice(0, 3).map(function(o){ var n = o.n - 1; return '<button type="button" data-sq="joinIn" data-g="' + g + '" data-code="' + esc(o.code) + '"><span class="sq-faces">' + o.people.slice(0, 3).map(function(p){ return avatarHTML(p); }).join("") + "</span><span><b>" + esc(w(n ? "waitsMore" : "waits", { name: o.people[0].name, n: n })) + "</b><small>" + esc(w("seats", { n: o.n, m: o.m })) + "</small></span><em>" + esc(w("joinIn")) + "</em></button>"; }).join("") + (L.length > 3 ? "<p>" + esc(w("moreWait", { n: L.length - 3 })) + "</p>" : "") + "</div>";
}
/* in front of a door its card comes by itself; closed, it stays closed until one comes back */
function atDoor(id){ door = id; if (!id){ shutDoor = ""; if (open_.indexOf("at:") === 0) overDraw(""); return; } if (id !== shutDoor && (!open_ || open_.indexOf("at:") === 0)){ overDraw("at:" + id); play("tap", { soft: true }); hail(id); } }
/* names over the heads, what they say above, and the houses' names as one comes near */
function tagsDraw(){
  if (!V || el.classList.contains("snap")) return; var W0 = el.clientWidth, H0 = el.clientHeight, box = $("sqTags"), now = performance.now(), seen = {}, ln = $("sqLine"), lid = ln.classList.contains("on") ? Math.max(64, ln.offsetTop + ln.offsetHeight + 8) : 64;   // no name on a line at the top
  /* the nearest first: whoever stands behind has the name a little higher, so no two lie on each other */
  var put_ = [], heads = V.heads(W0, H0); heads.slice().reverse().forEach(function(q, k){ var i = heads.length - 1 - k;
    if (q.id === ME && !says[ME]){ if (tags[ME]) tags[ME].hidden = true; return; } seen[q.id] = 1; var t = tags[q.id]; if (!t){ t = tags[q.id] = document.createElement("div"); t.className = "vl-tag"; t.innerHTML = '<div class="vl-says" hidden></div><div class="vl-name"></div>'; box.appendChild(t); }
    var s = says[q.id], b = t.firstChild, n = t.lastChild, aid = V.aid && q.id.charAt(0) === "~" ? V.aid.ownerOf(q.id) : "", name = q.id === ME ? "" : aid ? TPHelper.tag(aid === "me" ? me.name : (S.people[aid] || {}).name) : esc((S.people && S.people[q.id] || (waiting[q.id] || {}).p || {}).name || ""); if (n._n !== name){ n._n = name; n.innerHTML = name; } n.hidden = !name; t.classList.toggle("bot", !!aid); t.classList.toggle("away", !!(S.people[q.id] || {}).doze); if (s && s.end < now){ delete says[q.id]; s = null; }
    b.hidden = !s; if (s && b.textContent !== s.t) b.textContent = s.t; var half = t.offsetWidth / 2 + 6, x = Math.max(half, Math.min(W0 - half, q.x)); var th = t.offsetHeight, y = Math.max(lid + th, q.y); if (!t.hidden && th) { for (var c = 0; c < 4; c++) { var on = put_.filter(function(o){ return Math.abs(o.x - x) < o.w + half - 8 && y > o.y - o.h - 3 && y - th < o.y + 3; })[0]; if (!on) break; y = on.y - on.h - 4; } y = Math.max(lid + th, y); put_.push({ x: x, y: y, w: half - 6, h: th }); } t.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-100%)"; b.style.setProperty("--tip", (q.x - x).toFixed(0) + "px"); t.style.zIndex = i + 5; t.hidden = q.away || (q.id !== ME && q.far > 34);
  });
  Object.keys(tags).forEach(function(id){ if (!seen[id] && id !== ME){ tags[id].remove(); delete tags[id]; } });   // whoever has gone takes the name along
  V.signs(W0, H0).forEach(function(q){ var t = signs[q.id]; if (!t){ t = signs[q.id] = document.createElement("div"); t.className = "sq-sign"; t.innerHTML = '<img src="' + RRG.GAME_CARDS[q.id].icon + '" alt=""><span></span>'; box.appendChild(t); } var c = crowdAt(q.id), nm = game(q.id) + (c ? " · " + w("waiting", { n: c }) : ""); if (t.lastChild.textContent !== nm) t.lastChild.textContent = nm; var on = !q.away && q.far < 34 && q.far > 5 && open_ !== "at:" + q.id && q.y > 70; t.classList.toggle("on", on); if (on || t._on){ t.style.transform = "translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px) translate(-50%,-100%)"; } t._on = on; });
  var d = V.G.doing(ME) === "dance"; if (S._d !== d){ S._d = d; dock(); }
}

/* ── what I do ── */
function does(what, x, late){ var at = RRG.serverNow() + (late || 0); moved = true; if (S.net) S.net.act(what, at, x || ""); V.G.do(ME, what, at, { to: x }); }
function speak(id, words, ms){ says[id] = { t: words, end: performance.now() + (ms || 4200) }; }
function tap(p){
  if (!p || el.classList.contains("snap")) return; if (open_ && open_.indexOf("at:") !== 0){ overDraw(""); return; }
  if (p.id && waiting[p.id]) p = { house: waiting[p.id].g, x: p.x, z: p.z };
  if (p.house || p.shop){ var id = p.house || p.shop; shutDoor = ""; if (door === id) overDraw("at:" + id); else if (V.toDoor(id) === false) line(w("noway")); play("tap"); return; }
  if (p.id && p.id.charAt(0) === "~"){ var hw = V.aid ? V.aid.ownerOf(p.id) : ""; if (hw) overDraw(hw === "me" ? "hp:card" : "hp:theirs:" + hw); play("tap"); return; }
  if (p.id && S.people[p.id]){ overDraw("who:" + p.id); play("tap"); return; } if (V.walk(p.x, p.z) !== false) moved = true;
}
/* the camera stays where it is, so that what one was looking at is behind: whoever is in the picture turns round to it */
function snap(){
  overDraw(""); var G = V.G, p = G.me, K = V.look, was = [K.to.yaw, K.to.pitch, K.to.k]; el.classList.add("snap"); K.shot = true; K.to.yaw = K.yaw; K.to.pitch = .13; K.to.k = V.aid && V.aid.with("me") ? .8 : .68; K.mid = pair; G.to(p.x, p.z, K.yaw); setTimeout(function(){ V.G.do(ME, "pose", RRG.serverNow() + 1900, { k: 0, n: V.aid && V.aid.with("me") ? 2 : 1 }); }, 800); snapT.forEach(clearTimeout);
  snapT = [3, 2, 1].map(function(n){ return setTimeout(function(){ count(n); play("tick"); }, 2700 - n * 900 + 300); }).concat(setTimeout(function(){
    count(0); var pic = V.photo(); el.classList.add("flash"); play("shutter"); setTimeout(function(){ el.classList.remove("flash", "snap"); K.shot = K.mid = null; K.to.yaw = was[0]; K.to.pitch = was[1]; K.to.k = was[2]; G.stop(ME); }, 800); setTimeout(function(){ framed(pic); }, 650); }, 3000));
}
function count(n){ var e = el.querySelector(".vl-count"); if (e) e.remove(); if (n){ e = document.createElement("div"); e.className = "vl-count"; e.textContent = n; el.appendChild(e); } }
/* a white frame, where it was, the day. Made on this device, sent nowhere */
function framed(pic){
  var c = document.createElement("canvas"), W0 = 1200, r = Math.min(1.12, Math.max(.62, pic.height / pic.width)), h = Math.round(W0 * r), M = 44, B = 150, x = c.getContext("2d"), k = Math.max(W0 / pic.width, h / pic.height), sw = W0 / k, sh = h / k, y = M + h + B / 2 + 4; c.width = W0 + M * 2; c.height = h + M + B;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(pic, (pic.width - sw) / 2, (pic.height - sh) * .46, sw, sh, M, M, W0, h); x.fillStyle = "#101418"; x.font = "600 44px Lexend, 'Noto Sans KR', sans-serif"; x.textBaseline = "middle"; x.fillText(w("photoAt"), M + 4, y);
  x.fillStyle = "#5B6B7B"; x.font = "400 34px Lexend, 'Noto Sans KR', sans-serif"; x.textAlign = "right"; x.fillText("13 Pages · " + new Date(RRG.serverNow()).toLocaleDateString(ko() ? "ko" : "en", { year: "numeric", month: "short", day: "numeric" }), c.width - M - 4, y);
  c.toBlob(function(b){ if (!b) return; photo = b; if (photoUrl) URL.revokeObjectURL(photoUrl); photoUrl = URL.createObjectURL(b); overDraw("photo"); }, "image/jpeg", .92);
}
function save(share){ var name = "13 Pages " + new Date().toISOString().slice(0, 10) + ".jpg", f = new File([photo], name, { type: "image/jpeg" }); if (share && navigator.canShare && navigator.canShare({ files: [f] })){ navigator.share({ files: [f] }).catch(function(){}); return; } var a = document.createElement("a"); a.href = photoUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
function go(url){ keep(); if (S.net) S.net.leave(); rrgGo(url, true); }
function leave(){ play("leave"); if (S.net) S.net.leave(); try { sessionStorage.removeItem("tp_sq_at"); } catch(e){} if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) history.back(); else rrgGo("home.html", true); }

/* ── hands ── */
el.addEventListener("click", function(e){
  var hb = e.target.closest("[data-hp]"); if (hb){ if (V) hp(hb.getAttribute("data-hp")); return; }
  var b = e.target.closest("[data-sq]"), a = b && b.getAttribute("data-sq"), g = b && b.getAttribute("data-g"); if (!b) return; if (a === "leave") return leave(); if (a === "join") return go("index.html"); if (!V) return; if (a === "back") return location.reload(); if (a === "view"){ V.view(!V.eyes); el.classList.toggle("in-eyes", V.eyes); play("tap"); return; }
  if (a === "shut"){ if (open_.indexOf("at:") === 0) shutDoor = door; return overDraw(""); } if (a === "wave"){ overDraw(""); does("wave"); play("tap"); } if (a === "dance"){ overDraw(""); if (V.G.doing(ME) === "dance"){ if (S.net) S.net.act("dance", RRG.serverNow(), "off"); V.G.stop(ME); } else does("dance"); }
  if (a === "say" || a === "play") overDraw(open_ === a ? "" : a); if (a === "line"){ overDraw(""); var i = +b.getAttribute("data-i"); speak(ME, l(SAYS[i])); V.G.do(ME, "talk", RRG.serverNow()); if (S.net) S.net.act("say", RRG.serverNow(), i); }
  if (a === "photo") snap(); if (a === "save") save(false); if (a === "share") save(true); if (a === "house") overDraw("at:" + g); if (a === "walk"){ overDraw(""); if (V.toDoor(g) === false) line(w("noway")); } if (a === "in") go(RRG.GAME_CARDS[g].url); if (a === "joinIn") go(RRG.GAME_CARDS[g].url + "?code=" + b.getAttribute("data-code")); if (a === "openIt"){ TPOpen.make(g); go(RRG.GAME_CARDS[g].url); } if (a === "shop") go("house.html#" + SHOPS[g]);
  var id = /^(who|block):/.test(open_) ? open_.slice(open_.indexOf(":") + 1) : "", q = S.people[id]; if (a === "fiveYes" && S.net) fiveYes(); if (a === "fiveNo"){ fiveFrom = ""; sheet(); } if (!q || !S.net) return;
  if (a === "five") five(id); if (a === "hello"){ V.G.near(id); overDraw(""); does("wave", id); speak(ME, l(SAYS[0])); setTimeout(function(){ if (S.net) S.net.act("say", RRG.serverNow(), 0); }, 400); } if (a === "add"){ b.disabled = true; RRG.sendFriendRequestByName(q.name).then(function(o){ asked[q.name] = o.msg; if (open_ === "who:" + id) overDraw(open_); }); }
  if (a === "block") overDraw("block:" + id); if (a === "blockYes"){ var nm = q.name; overDraw(""); RRG._db.ref("usernames/" + nm.toLowerCase()).once("value").then(function(v){ return RRG.block(v.val(), { name: nm }); }).then(function(o){ if (o.ok && S.net) S.net.hide(nm); line(o.msg); }).catch(function(){}); }
});
var keys = {}, WAY = { KeyW: "u", KeyS: "d", KeyA: "l", KeyD: "r", ArrowUp: "u", ArrowDown: "d", ArrowLeft: "l", ArrowRight: "r" };
function push(){ if (V) V.stick((keys.r ? 1 : 0) - (keys.l ? 1 : 0), (keys.u ? 1 : 0) - (keys.d ? 1 : 0), !!keys.shift); }
document.addEventListener("keydown", function(e){ if (!V || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.key === "Escape"){ if (open_){ if (door) shutDoor = door; overDraw(""); } return; } if (e.key === "Shift") keys.shift = 1; if (e.code === "KeyH" && !e.repeat && (!open_ || open_.indexOf("at:") === 0)) hp("go"); var k = WAY[e.code]; if (k && (!open_ || open_.indexOf("at:") === 0) && !(e.target.closest && e.target.closest("button") && /^Arrow/.test(e.code) && open_)){ keys[k] = 1; e.preventDefault(); } push(); });
document.addEventListener("keyup", function(e){ if (e.key === "Shift") keys.shift = 0; var k = WAY[e.code]; if (k) keys[k] = 0; push(); });
function still(){ keys = {}; push(); } root.addEventListener("blur", still); document.addEventListener("visibilitychange", function(){ if (document.hidden) still(); });
(function(){ var s = $("sqStick"), i = s.firstChild, id = null; function at(e){ s.classList.add("held"); var r = s.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 40, y = (e.clientY - r.top - r.height / 2) / 40, d = Math.max(1, Math.hypot(x, y)); x /= d; y /= d; i.style.transform = "translate(" + x * 34 + "px," + y * 34 + "px)"; if (V) V.stick(Math.abs(x) < .12 ? 0 : x, Math.abs(y) < .12 ? 0 : -y); }
  s.addEventListener("pointerdown", function(e){ id = e.pointerId; s.setPointerCapture(id); at(e); e.preventDefault(); }); s.addEventListener("pointermove", function(e){ if (e.pointerId === id) at(e); }); function off(e){ if (e.pointerId !== id) return; id = null; s.classList.remove("held"); i.style.transform = ""; if (V) V.stick(0, 0); } s.addEventListener("pointerup", off); s.addEventListener("pointercancel", off); })();

/* ── the page ── */
function all(){ renderShell(); if (!guard()) return; var n = who(); if (n) enter(); meet(); if (V && n && me && JSON.stringify(n) !== JSON.stringify(me)){ me = n; V.G.dress(ME, n); if (S.net) S.net.dress({ a: n.avatarId, l: n.look ? JSON.stringify(n.look) : null }); } if (flat) paint(); }
document.addEventListener("tp-lang-change", function(){ RRG.applyI18n(document); document.title = "13 Pages — " + w("title"); paint(); });
document.addEventListener("tp-gfx", function(){ if (TPGL.flat() === flat) return; if (flat) return location.reload(); if (V){ V.end(); V = null; } laid(); });
root.addEventListener("pagehide", function(){ keep(); if (S.net) S.net.leave(); });
root.addEventListener("pageshow", function(e){ if (e.persisted) location.reload(); });
renderShell(); RRG.applyI18n(document); paint(); if (S.ON && (rrgCachedIdentity() || guestComplete())) enter(); RRG.init(); RRG.onChange(all);
})(window);
