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
var S = root.TPSquare = { ON: root.TP_SQUARE !== false, WHO: "everyone", RIDES: true };
var SAYS = S.SAYS = [["Hello!", "안녕하세요!"], ["Nice to meet you!", "만나서 반가워요!"], ["This way!", "이쪽이에요!"], ["Wait for me!", "같이 가요!"], ["What a view!", "경치가 정말 좋네요!"], ["Shall we play?", "같이 할까요?"], ["Yes, let's!", "네, 좋아요!"], ["Maybe later", "다음에 해요"], ["Well done!", "정말 잘했어요!"], ["Thank you!", "고마워요!"], ["Haha!", "하하하!"], ["Peace be with you!", "평안하세요!"], ["See you soon!", "또 만나요!"]];
var HOUSES = ["showdown", "stamp", "impostor", "where", "origin"], OPENS = { showdown: 1, stamp: 1, where: 1 }, SHOPS = { ride: "garage", wear: "wardrobe", home: "garage" };
var W = {
  leave: ["Leave", "나가기"], title: ["Village square", "마을 광장"], you: ["You", "나"], close: ["Close", "닫기"],
  say: ["Say", "말하기"], photo: ["Photo", "사진"], play: ["Play", "활동"],
  waits: ["{name} is waiting", "{name}님이 기다리고 있어요"], waitsMore: ["{name} and {n} more are waiting", "{name}님 외 {n}명이 기다리고 있어요"], seats: ["{n} of {m} places taken", "{m}자리 중 {n}자리 찼어요"], joinIn: ["Join", "함께하기"], moreWait: ["and {n} more lobbies", "다른 로비 {n}개 더"], nobody: ["Nobody is waiting here just now.", "지금은 여기서 기다리는 사람이 없어요."],
  openIt: ["Wait here for others", "여기서 사람들 기다리기"], waiting: ["{n} waiting", "{n}명 대기 중"],
  ring: ["Ring the bell", "종 울리기"], fast: ["Push the stick to its edge to sprint", "스틱을 끝까지 밀면 달려요"], fastKeys: ["Tap Shift to sprint", "Shift를 톡 누르면 달려요"],
  how: ["Push the stick to walk", "스틱을 밀어서 걸어 보세요"], howKeys: ["Walk with W A S D, drag to look around", "W A S D로 걷고, 끌어서 둘러보세요"], inBag: ["Everything you carry is in here.", "가지고 있는 건 모두 여기 들어 있어요."],
  sit: ["Sit down", "앉기"], camera: ["Camera", "카메라"], tele: ["Telescope", "망원경"], view: ["Change view", "시점 바꾸기"], jump: ["Jump", "점프"], rise: ["Stand up", "일어나기"], sound: ["Sound", "소리"], goHome: ["Go home", "집으로"], look: ["Have a look", "구경하기"], more: ["More", "더 보기"],
  down: ["Put it down", "내리기"], shoot: ["Take the photo", "사진 찍기"], zoom: ["How near", "얼마나 가까이"], who: ["Who's waiting to play", "같이할 사람을 기다려요"], nobodyYet: ["Nobody yet", "아직 없어요"], rides: ["My rides", "내 탈것"], rideNow: ["Call it", "부르기"], rideWorn: ["On your back", "등에 메고 있어요"], setDown: ["Set down here", "여기서 내려 주기"], rideGd: ["Get off your vehicle first, then come over to talk.", "먼저 탈것에서 내린 뒤 다가가서 이야기해 보세요."], rideTo: ["Ride up to it and get off at the door.", "문 앞까지 타고 가서 내리세요."], rideBag: ["Your vehicle comes when you call it from the bag.", "가방에서 부르면 탈것이 와요."], dusk: ["Night falls. The lamps go on.", "밤이 되었어요. 등불이 켜져요."], dawn: ["Good morning! The sun is coming up.", "좋은 아침이에요! 해가 떠올라요."], toNight: ["Night in {n} min", "{n}분 뒤 밤"], toDay: ["Day in {n} min", "{n}분 뒤 낮"], youHere: ["You are here", "지금 여기예요"], shore: ["Fishing and boats", "낚시와 배"],
  pick: ["What would you like to do?", "무엇을 해 볼까요?"], pickP: ["Every house in the village is one of our activities.", "마을의 집마다 활동이 하나씩 있어요."], go: ["Go in", "들어가기"], walk: ["Walk there", "걸어서 가기"],
  ride: ["The workshop", "탈것 가게"], rideP: ["Cars, motorbikes and everything that rolls or flies.", "자동차, 오토바이, 구르고 나는 모든 것."], wear: ["The clothes stall", "옷 가게"], wearP: ["Hats, scarves and more for your character.", "내 캐릭터의 모자, 목도리와 여러 가지."], home: ["The home stall", "살림 가게"], homeP: ["Things that make your garage a home.", "차고를 집처럼 꾸며 줄 물건들."], see: ["See what there is", "구경하기"],
  save: ["Save", "저장하기"], share: ["Share", "공유하기"], again: ["Once more", "한 번 더 찍기"], photoOf: ["Your photo", "내 사진"], photoAt: ["In the village", "마을에서"],
  flat: ["This device shows the village as a picture. The houses are open all the same.", "이 기기에서는 마을을 그림으로 보여 줘요. 집들은 그대로 열려 있어요."], noway: ["There's no way to walk there", "거기로 가는 길이 없어요"], noroom: ["There's too little room here. Take a few steps and try again.", "여기는 자리가 좁아요. 조금 걸어가서 다시 해 보세요."],
  here: ["{n} here", "{n}명 있어요"], five: ["High five", "하이파이브"], hello: ["Say hello", "인사하기"], add: ["Add as a friend", "친구 추가"], asked: ["Friend request sent", "친구 요청을 보냈어요"], isFriend: ["Your friend", "내 친구"], met: ["Walking through the village", "마을을 거닐고 있어요"], block: ["Block", "차단하기"], blockAsk: ["Block {name}? You won't see each other any more, and {name} isn't told.", "{name}님을 차단할까요? 서로 보이지 않게 되고, {name}님에게는 알리지 않아요."], blockYes: ["Block", "차단하기"], no: ["Not now", "나중에"],
  fiveAsk: ["{name} wants a high five!", "{name}님이 하이파이브하재요!"], fiveGo: ["High five!", "하이파이브!"], fiveSent: ["Waiting for {name}'s hand…", "{name}님의 손을 기다리는 중…"],
  gfxHigh: ["Everything: shadows, clear water, every detail.", "그림자, 맑은 물, 세밀한 표현까지 모두 보여줘요."], gfxMedium: ["Simpler shadows and water, a little less sharp.", "그림자와 물이 단순해지고 살짝 덜 선명해요."],
  gfxLow: ["No fur, and fewer pictures a second. Easier on this device.", "털이 없고 화면이 조금 덜 부드럽게 움직여요. 기기가 더 편해요."], gfxUltra: ["The lightest village. Games and races turn 2D.", "가장 가벼운 마을이에요. 게임과 경주는 2D로 바뀌어요."],
  alone: ["Create an account to meet the others here", "계정을 만들면 여기서 다른 사람들을 만날 수 있어요"], full: ["The village is full just now, so you walk on your own.", "지금은 마을이 꽉 차서 혼자 거닐어요."], tab: ["You're in the village on another page", "다른 페이지에서 마을에 있어요"], lost: ["The line is gone. Connecting again…", "연결이 끊어졌어요. 다시 연결하는 중…"],
  doze: ["You dozed off. Tap to wake up.", "깜빡 졸았어요. 누르면 깨어나요."], out: ["You were away for a while", "한동안 자리를 비우셨어요"], outP: ["So your place went to somebody else. The village is still there.", "그래서 자리를 다른 사람에게 내주었어요. 마을은 그대로 있어요."], back: ["Back to the village", "마을로 돌아가기"]
};
S.W = W; if (!document.getElementById("sq")) return;
var $ = function(id){ return document.getElementById(id); }, VER = (/[?&]v=[\d.]+/.exec((document.currentScript || {}).src || "") || [""])[0], esc = function(x){ return escapeHTML(String(x == null ? "" : x)); };
function ko(){ return RRG.langPref() === "ko"; }
function l(p){ return p[ko() ? 1 : 0]; }
function w(k, p){ var s = l(W[k]); return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
function calm(){ return !!(root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
var X = null, near = null, walked = 0, stageT = 0, S_at = null;
function play(k, o){ if (root.TPSfx) TPSfx.play(k, o); }
function game(g){ return g === "where" || g === "origin" ? RRG.gameName(g === "where" ? "written" : "origin") || RRG.GAME_CARDS[g].title : RRG.gameName(g); }
function btn(a, ic, words, cls, more){ return '<button type="button" data-sq="' + a + '"' + (more || "") + (cls ? ' class="' + cls + '"' : "") + ">" + (ic ? RRG.ic(ic) : "") + "<span>" + esc(words) + "</span></button>"; }
var V = null, me = null, ME = "me", open_ = "", door = "", says = {}, tags = {}, signs = {}, photo = null, photoUrl = "", snapT = [], lineT = 0, routed = false, opening = false, flat = false, moved = false, crowd = 1, ways = {}, fiveFrom = "", fiveTo = "", asked = {}, last = Date.now(), dozing = false; S.people = {};
var el = $("sq"), over = $("sqOver");
S.state = function(){ return { V: V, open: open_, door: door, flat: flat }; }; S.over = function(k){ overDraw(k); };

/* day and night: world-day.js, the same for everybody. ?day=0 to 1 holds it for a picture */
if (/[?&]day=[\d.]/.test(location.search)) TPDay.hold(/[?&]day=([\d.]+)/.exec(location.search)[1]); function day(){ return TPDay.now().light; }

function who(){ var i = RRG.identity() || rrgCachedIdentity(); return i && i.avatarId ? { name: i.name || "", avatarId: i.avatarId, look: i.look || null } : null; }
function guard(){
  if (!S.ON){ rrgGo("home.html"); return false; }
  if (!RRG.ready || routed) return !routed; if (RRG.user ? RRG.profileComplete() : guestComplete()) return true;
  routed = true; try { sessionStorage.setItem("rrgNoAutoHome", "1"); } catch(e){} rrgGo("index.html"); return false;
}
/* where I stood, for the way back: TPSpot (leave-seat.js) has the rule. Into a house: one comes out of it looking the other way */
var kept_ = false; function keep(into){ var p = V && V.G.me, R = J && J.riding && J.R.ui && J.R.ui.big(); if (!p || kept_) return; TPSpot.keep({ in: "village", x: +p.x.toFixed(2), z: +p.z.toFixed(2), q: +(p.q + (into && door ? Math.PI : 0)).toFixed(2), r: riding() && !/^v-glider/.test((me.look || {}).ride || "") && !(R && R.id === "wings") ? 1 : 0 }); }
/* that spot, or the nearest where one can stand: whoever left in a boat, in the air or down at the reef is on firm ground */
function back(k){ for (var r = 0; r < 90; r += .5) for (var i = 0, n = Math.max(1, Math.ceil(r * 5)); i < n; i++){ var a = i / n * Math.PI * 2, x = k.x + Math.sin(a) * r, z = k.z + Math.cos(a) * r; if (V.map.free(x, z)) return [x, z, k.q]; } return null; }

/* until the village and what stands in it are here, nothing else is fetched ahead (ahead.js); half a minute at most */
var since = Date.now(); root.TPComing = function(){ return !S.whole && !flat && Date.now() - since < 30000; };
async function enter(){
  if (opening || V || flat) return; opening = true;      // Ultra low walks here too, in a plainer village (the owner, 28 Dec 2026: "so that slow devices don't miss out on the experience"); the picture is only for a device without any 3D
  try {
    var small = Math.min(innerWidth, innerHeight) < 700, weak = small && (navigator.hardwareConcurrency || 4) <= 4, light = TPGL.flat() || TPGL.eased() >= 2 || weak && TPGL.gfx().pick === "auto", M = await import("./square-walk.js" + VER);
    V = await M.village({ spied: spied, box: $("sqView"), mine: (who() || {}).avatarId, clock: function(){ return RRG.serverNow(); }, said: function(m){ if (S.net && !(S.water && S.water.steers)) S.net.way(m); }, steps: steps, waded: function(){ play("rideSplash", { soft: true }); }, calm: calm(), light: light, weak: weak, level: function(low){ if (low) return; S.many = 16; if (S.net && !dozing) S.net.near(16); /* a lower level never sends away whoever is seen already */ }, tap: tap, door: atDoor, drawn: tagsDraw });
    var k = /[?&]with=/.test(location.search) ? null : TPSpot.get(), at = k && k.in === "village" && back(k) || arrive(); me = who(); V.day(day()); await V.G.add(ME, { avatarId: me.avatarId, look: me.look, me: true, at: at, name: me.name });
    screen(); var laid_ = water().then(guide, guide), rest = [wheels().then(function(){ if (k && k.r && J && !riding()) J.R.Z.call(); }), laid_, two(), tree(laid_)]; meet(); V.look.to.yaw = V.look.yaw = at[2] + Math.PI; V.step(0); V.go(); el.classList.add("open"); paint(); if (root.TPQuiet) TPQuiet({ view: el, busy: function(){ return !!(open_ || U && U.open || root.TPFloat && TPFloat.now || X && (X.card || X.nudged || near && near.words.now) || V && V.spying || dozing || el.classList.contains("snap") || el.querySelector(".vl-ask")); } }).start(); rest.push(V.more().then(trader, trader)); if (S.BEYOND !== false) S.wide = rest[rest.length - 1].then(function(){ return V && V.outside(); }).then(function(B){ if (B && V && near) B.benches.forEach(function(b){ V.benches.push(b); seat_(b); }); }) /* the land round the village, the lake, the Mountain (world-beyond.js); S.BEYOND = false and the village ends at its fence */; Promise.all(rest.map(function(p){ return Promise.resolve(p).catch(function(){}); })).then(function(){ S.whole = true; feels(); setTimeout(portraits, 2500); }); music(); if (root.TPHelper && TPHelper.ON && TPHelper.kept().on) aide();
    setInterval(function(){ if (V && !document.hidden){ V.day(day()); brook(); } }, 250); TPDay.on(function(n){ if (V && !document.hidden) near.say(n.dark ? W.dusk : W.dawn, { hint: n.dark ? "dusk" : "dawn", rank: 2, ms: 4500 }); if (X) X.paint(); });
  } catch(e){ console.warn("village", e); dry(); if (S.tree){ S.tree.end(); S.tree = null; } if (U){ U.end(); U = null; } if (X){ X.end(); near.end(); X = near = null; } if (S.guide){ S.guide.end(); S.guide = null; } if (S.trader){ S.trader.end(); S.trader = null; } if (V){ V.end(); V = null; } laid(); }
}
/* the river through the village, heard the nearer one stands: a loop like the race maps' places, on the effects' switch and volume */
function brook(){ var B = V.water && V.water.stream, m = V.G.me; if (!B || !m || !root.TPSfx || !TPSfx.amb) return; var d = Math.max(0, B.near(m.x, m.z)), k = .40 * Math.pow(Math.max(0, 1 - d / 24), 2.4); TPSfx.amb(k > .012 ? "w-brook" : null, Math.round(k * 40) / 40, 20); }
/* ── the water ── fishing and the rental boats (square-water.js). Anew once I have a seat, or have lost it: then everybody's boats are the same ones, or only mine */
var wetN = 0; function dry(){ wetN++; var W0 = S.water; S.water = null; if (W0) W0.end(); }
/* down at the reef (reef.js) this picture rests; a seat that is found or lost meanwhile waits until one has climbed out */
function diving(){ return !!(S.water && S.water.dive && S.water.dive.on); }
/* One set of water at a time. Twice at once (the line comes back while the first is still loading) the one that is thrown away took the other's pose and buttons with it: the rod lay on the ground and nobody could fish any more.
   And a rod that is out stays out: whoever has a fish on the line fishes on, the new water comes once it is packed up */
var laying = null; function water(){ if (laying){ laying.again = true; return laying.is; } var me_ = laying = { again: false }; return me_.is = lay().then(function(){ laying = null; if (me_.again) return water(); }); }
function dryLater(){ if (S.later) return; S.later = setInterval(function(){ if (S.water && S.water.W.fishing.on) return; clearInterval(S.later); S.later = 0; if (V) water(); }, 400); }
async function lay(){ if (S.WATER === false || !V || !near) return; if (diving()){ S.anew = true; return; } if (S.water && S.water.W.fishing.on) return dryLater(); dry(); var n = wetN; try { if (!root.TPSquareWater) await new Promise(function(ok, no){ var e = document.createElement("script"); e.src = "square-water.js" + VER; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
  if (n !== wetN || !V) return; var W1 = await TPSquareWater({ V: V, el: el, X: X, net: S.net && S.net.id && TPSee.now() === "all" ? S.net : null, near: shore(near), line: line, busy: function(){ return !!(open_ || X.card || V.spying || dozing || el.classList.contains("snap")); }, play: play, calm: calm(), lang: function(){ return RRG.langPref(); }, riding: riding, dive: function(on){ if (on){ if (X.card) X.shut(); return; } S._d = null; if (S.anew){ S.anew = false; setTimeout(water, 0); } } }); if (n !== wetN || !V) return W1.end(); S.water = W1; if (root.TPHelper && TPHelper.rides) TPHelper.rides(seats); } catch(e){ console.warn("water", e); } }
/* the water's own buttons, for whoever rides: none, but a hoverboard that stands still over water may fish there (the owner: "You can fish from the hoverboard"). It holds still as long as the rod is out */
function shore(n){ return Object.assign(Object.create(n), { add: function(e){ var inn = e.in, go = e.go, may = function(){ return !riding() || e.id === "fish" && !!J.R.hovering(); }; n.add(Object.defineProperties(Object.assign({}, e, { can: function(){ return may() && (!e.can || e.can()); }, go: function(){ if (e.id === "fish" && riding()) { S.rod = J.R.hold(true) || true; line("", 1, 2, "ride"); } go(); } }), { in: { get: function(){ return inn || riding(); } } })); } }); }
/* the second place beside somebody, for a helper: in a boat, or on their vehicle */
var seats = { room: function(id){ var b = S.water && S.water.W.boats.rides.room(id); return b || (J ? J.R.room(id) : null); }, along: function(id, h){ var b = S.water && S.water.W.boats.rides; if (h) return !!(b && b.along(id, h)) || (J ? J.R.along(id, h) : false); if (b) b.along(id, null); if (J) J.R.along(id, null); } };
/* ── the guide beside the village tree ── (guide.js, guide3d.js) asks which verses the world is to ask. It stands there whether or not there is water */
var guiding = false; async function guide(){ if (S.guide || guiding || !V || !near) return; guiding = true; try { var L = { TPReview: "review.js", TPGoals: "goals.js", TPVerses: "verse-source.js", TPGuide: "guide.js" }; for (var n in L) if (!root[n]) await new Promise(function(ok, no){ var e = document.createElement("script"); e.src = L[n] + VER; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
  if (V && near) S.guide = TPGuide({ V: V, v: VER, host: el, near: near, calm: calm(), play: play, go: go, riding: riding }); if (X) X.paint(); } catch(e){ console.warn("guide", e); } guiding = false; }
/* ── the merchant of the village ── (merchant.js; the bubble and the window float in the world: float.js) between the fountain and the way in, a little aside. S.TRADER = null and nobody stands there */
if (S.TRADER === undefined) S.TRADER = [1.1, 7.6, -.12]; var trades = false; async function trader(){ if (!S.TRADER || S.trader || trades || !V || !near) return; trades = true; try {
  ["float.css", "world-verse.css", "merchant.css"].forEach(function(f){ if (document.querySelector('link[href^="' + f + '"]')) return; var e = document.createElement("link"); e.rel = "stylesheet"; e.href = f + VER; document.head.appendChild(e); });
  var L = { TPThings: "things.js", TPGoods: "goods.js", TPWorldNames: "world-names.js", TPFloat: "float.js", TPMerchant: "merchant.js" }; for (var n in L) if (!root[n]) await new Promise(function(ok, no){ var e = document.createElement("script"); e.src = L[n] + VER; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
  if (V && near) S.trader = TPMerchant.stand({ V: V, v: VER, near: near, host: el, place: "village", at: S.TRADER, calm: calm(), riding: riding }); if (X) X.paint(); } catch(e){ console.warn("merchant", e); } trades = false; }
function wet(k){ var W0 = S.water; return !!(W0 && W0[k]); }
/* ── things for two ── the mill's gate (two.js), fetched once one stands in the village; S.TWO = false and it isn't there */
async function two(){
  if (S.TWO === false || !V || !near) return; try { var e = document.createElement("link"); e.rel = "stylesheet"; e.href = "two.css" + VER; document.head.appendChild(e);
    for (var f of "two-core.js two.js".split(" ")) await new Promise(function(ok, no){ var j = document.createElement("script"); j.src = f + VER; j.onload = ok; j.onerror = no; document.head.appendChild(j); }); if (!V) return;
    S.two = TPTwo.open({ V: V, near: shore(near), host: el, place: "village", ver: VER, calm: calm(), lang: function(){ return RRG.langPref(); }, clock: function(){ return RRG.serverNow(); }, dark: function(){ return TPDay.now().dark; }, net: function(){ return S.net; }, play: play, say: function(t, ms){ near.say(t, { of: "two", ms: ms }); }, name: function(id){ var p = S.people[id]; return p ? p.name : ""; },
      helper: root.TPHelper && TPHelper.ON ? { on: function(){ return TPHelper.here(); }, call: function(){ if (!TPHelper.here()) hp("go"); } } : null }); if (S.two) V.first.push(S.two.step); } catch(x){ console.warn("two", x); }
}
/* ── the village's own tree ── everybody waters it with a verse (tree.js); S.TREE = false and it isn't there */
var TREE = null; async function tree(before){
  if (S.TREE === false || S.tree || !(V || flat)) return; var A = V; try { if (!TREE) TREE = (async function(){ var e = document.createElement("link"); e.rel = "stylesheet"; e.href = "tree.css" + VER; document.head.appendChild(e);
    for (var f of "tree-core.js tree-net.js tree.js".split(" ")) await new Promise(function(ok, no){ var j = document.createElement("script"); j.src = f + VER; j.onload = ok; j.onerror = no; document.head.appendChild(j); }); })(); await TREE; if (V !== A || S.tree) return;
    S.tree = TPTree.open({ V: V, host: el, before: before, stands: [[3.5, -9.3]] /* the guide */, near: near && shore(near), ver: VER, calm: calm(), lang: function(){ return RRG.langPref(); }, clock: function(){ return RRG.serverNow(); }, play: play, net: function(){ return S.net; }, blocked: blockedNames, look: function(n, a){ if (!n) return null; if (me && n === RRG.username()) return me.avatarId === a ? me.look : null; var k = Object.keys(S.people).filter(function(i){ return S.people[i].name === n; })[0]; return k && S.people[k].avatarId === a ? S.people[k].look : null; }, join: function(){ go("index.html"); }, open: function(k){ if (V) overDraw(k); else { S.leaf = k; paint(); } },
      draw: function(){ if (!V) return paint(); if (open_.indexOf("tree") !== 0) return; var c = over.querySelector(".tr-card"), y = c ? c.scrollTop : 0; overDraw(open_); c = over.querySelector(".tr-card"); if (c && y) c.scrollTop = y; } }); S._u = RRG.user ? RRG.user.uid : ""; paint(); } catch(x){ console.warn("tree", x); }
}
/* ── the helper ── (helper.js: who it is, helper3d.js: how one sees it) fetched the first time somebody has one */
var aiding = null; S.helper = function(){ return aide(); }; function aide(){
  if (!root.TPHelper || !TPHelper.ON || !V) return Promise.resolve(null); return aiding || (aiding = import("./helper3d.js" + VER).then(function(M){
    var g = V.ground, H = M.helpers({ G: V.G, S: V.S, C: g.flat, view: V.cam, map: V.map, near: g.near, passes: g.passes, tall: g.tall, eye: g.eye, aim: g.aim, put: g.put, show: g.show, doors: V.doors.concat(V.shops).map(function(d){ return d.front; }), place: "village", benches: V.benches, been: function(p){ return p === "village"; },
      day: function(){ return V.time; }, clock: function(){ return RRG.serverNow(); }, lang: function(){ return RRG.langPref(); }, calm: calm(), lite: V.light, shot: function(){ return V.look.shot ? V.look : null; }, busy: function(){ return !!(open_ || dozing || document.hidden || says[ME]); },
      words: function(id, t, ms){ speak(id, t, ms); }, sound: function(k){ play(k === "come" ? "helperCome" : "helperGo"); } });
    V.aid = H; TPHelper.rides(seats); TPHelper.join(H, { me: function(){ return me; }, told: function(a){ if (S.net) S.net.dress({ h: a || null }); S.h = a; }, paint: function(){ if (X) X.paint(); }, line: line, ic: function(i){ return X.ic(i); }, doing: function(){ return riding() ? "ride" : V.G.doing(ME); } });
    Object.keys(S.people).forEach(function(id){ theirs(id); }); return H;
  }).catch(function(e){ aiding = null; console.warn("helper", e); line(w("noway")); return null; }));
}
function theirs(id){ var p = S.people[id], h = p && p.h || ""; if (!h && !aiding) return; aide().then(function(H){ if (!H) return; p = S.people[id]; h = p && p.h || ""; if (H.avatar(id) !== h){ if (h) H.call(id, h); else H.send(id); } }); }
/* where my helper stands, for a picture of the two */ function pair(){ var h = V && V.aid && V.aid.all.get("me"); return h && h.p && !h.seat ? [h.p.x, h.p.z] : null; }
/* the two of us in the picture for as long as it lasts */
function both(h, what){ var K = V.look, k = K.to.k, n = 0, on; clearInterval(both.on); on = both.on = setInterval(function(){ if (V && (h.meeting || V.G.doing(ME) === what || ++n < 6 && what !== "five")) return; clearInterval(on); if (!V || K.shot) return; K.mid = null; if (what === "five") K.to.k = k; }, 400); K.mid = pair; if (what === "five") K.to.k = Math.max(k, .85); }
/* its card floats in the world beside it (float.js), and my friend's helper says in a bubble whose it is. Nobody there yet: it opens where the helper will come */
var hpF = null, hpE = null; function hpShut(){ if (hpF && hpF.open) hpF.leave(); }
function hpOpen(what){
  if (!root.TPFloat || !V || !V.G.me) return; var whose = what.indexOf("theirs:") === 0 ? what.slice(7) : "", who = whose || "me", body = function(){ var h = V && V.aid && V.aid.all.get(who); return h && h.p && !h.p.gone ? h.p : null; }, q = whose && S.people[whose], here_ = body(), m = V.G.me; if (whose && (!q || !here_)) return; overDraw("");
  var spot = V.ground.near(m.x + Math.cos(m.q) * 1.4, m.z - Math.sin(m.q) * 1.4) || [m.x, m.z + 1], at = function(){ var b = body(); return b ? [b.x, b.z] : here_ ? null : spot; };
  if (!hpF || !hpF.open || hpF.who !== who || hpF.had !== !!here_){ hpF = TPFloat({ V: V, host: el, at: at, high: here_ ? here_.tall * .86 : .9, near: whose ? 7 : 6, calm: calm(), play: play, label: whose ? TPHelper.name(q.name) : TPHelper.name(), done: function(){ var h = V && V.aid && V.aid.all.get(who); if (h) h.heed(false); hpE = null; if (X) X.paint(); } }); hpF.who = who; hpF.had = !!here_; if (here_){ V.aid.all.get(who).heed(true); if (!whose && !riding() && !V.G.doing(ME) && !m.going) V.G.to(m.x, m.z, Math.atan2(here_.x - m.x, here_.z - m.z)); } }
  if (whose) return hpF.say(TPHelper.says(q.name), []);
  if (hpE && hpF.holds(hpE)){ hpE.innerHTML = TPHelper.card(what); hpF.lay(); return; } hpE = document.createElement("div"); hpE.className = "hp-win"; hpE.innerHTML = TPHelper.card(what); hpF.show(hpE, { label: TPHelper.name() });
}
/* what my helper is asked to do with me: a high five, a dance, sitting down side by side, a photo. My friends see me do it and my helper with me, for it does on every page what I do */
function hp(a){ if (/^(five|photo|dance|sit)$/.test(a)){ overDraw(""); hpShut(); if (a === "photo") return snap(); return aide().then(function(H){ var h = H && H.all.get("me"), up = seated(); if (!h || riding()) return; if (a !== "five") play("tap");
    if (a === "sit"){ if (up) return rise(); if (V.G.doing(ME)) V.G.stop(ME); var m = V.G.me, b = V.benches.filter(function(b){ return Math.hypot(b.at[0] - m.x, b.at[1] - m.z) < 4 && V.map.free(m.x, m.z) && !taken(b); }).sort(function(p, q){ return Math.hypot(p.at[0] - m.x, p.at[1] - m.z) - Math.hypot(q.at[0] - m.x, q.at[1] - m.z); })[0]; if (b) sitOn(b); else does("sit", "0"); return both(h, "sit"); }
    if (a === "dance" && V.G.doing(ME) === "dance"){ if (S.net) S.net.act("dance", RRG.serverNow(), "off"); return V.G.stop(ME); } if (up) rise();
    setTimeout(function(){ if (!V || !V.G.me) return; if (a === "dance"){ var m1 = V.G.me; V.G.to(m1.x, m1.z, V.look.yaw); setTimeout(function(){ if (V && V.G.me && !V.G.me.going) does("dance"); }, 260); return both(h, "dance"); } if (!h.high(function(){ play("clap"); })) return line(w("noroom")); if (S.net) S.net.act("five", RRG.serverNow(), "helper"); both(h, "five"); }, up ? 700 : 0); }); }
  aide().then(function(H){ if (!H) return; var r = TPHelper.press(a); if (r === ""){ overDraw(""); hpShut(); } else if (r) hpOpen(r); if (r !== "") play("tap"); }); }
/* ── the vehicles ── (square-ride.js; the owner: "allow people to use their vehicles anywhere") fetched once the village stands. One switch: RIDES */
var J = null; async function wheels(){
  if (!S.RIDES || J || !V || !root.TPRide || !root.TPRideUI) return; var A = V, M; try { M = await import("./square-ride.js" + VER); if (V !== A || J) return;
    J = await M.rides(A, { box: $("sqRide"), lang: function(){ return ko() ? "ko" : "en"; }, light: A.light, calm: calm(), clock: function(){ return RRG.serverNow(); }, near: near, big: true, jumps: true, runs: function(){ R.run(); }, fast: function(){ return R.on; }, wet: function(){ return wet("on") || !!V && V.G.doing(ME) === "two"; }, kind: function(x, z){ return S.water ? S.water.kind(x, z) : V.map.kind(x, z); }, hulls: function(){ return S.water ? S.water.hulls() : []; }, friend: function(id){ return !!S.people[id] && friend(S.people[id].name); }, name: function(id){ return (S.people[id] || {}).name || ""; }, away: function(id){ return !!(S.people[id] || {}).doze; },
      line: function(l){ moved = true; if (S.net) S.net.line("w", l); }, stands: function(l){ if (S.net) S.net.line("v", l || ""); }, act: function(what, id){ if (S.net) S.net.act(what, RRG.serverNow(), id); }, say: function(words, ms){ line(words, ms, 2, "ride"); }, warn: function(words, icon){ warns = icon; line(l(words), 3400, 1, "stumble"); }, typing: function(){ return !!(X.card || V.spying || open_ && open_.indexOf("at:") !== 0); },
      changed: function(on){ if (J){ if (stick_) (on ? J : V).stick(stick_[0], stick_[1], stick_[2]); else if (!on) push(); } if (on){ if (did && S.net) S.net.act(did, RRG.serverNow(), "off"); did = ""; overDraw(""); S.want = ""; } } });
    S.J = J; if (root.TPHelper && TPHelper.rides) TPHelper.rides(seats); if (S.net) J.seat(S.net.id); Object.keys(rode).forEach(function(id){ if (S.people[id]) J.told(id, rode[id]); }); Object.keys(parked).forEach(function(id){ if (S.people[id]) J.stands(id, parked[id]); });
    X.tile({ id: "rides", icon: "car", word: W.rides, key: "KeyR", at: 2, page: ridesPage, gone: function(){ return riding() || wet("on"); } }); X.fresh("rides"); setTimeout(function(){ if (V && !riding() && X && X.stage() > 1) near.say(W.rideBag, { hint: "rides", ms: 5000 }); }, 14000); setTimeout(function(){ if (V && canFeel() && !shared) near.say(touch() ? TPFeel.W.hint : TPFeel.W.hintKeys, { of: "feelHint", hint: "feel", ms: 6000 }); }, 24000);
  } catch(e){ console.warn("rides", e); J = null; }
}
var rode = {}, parked = {}, warns = "", did = "", riding = function(){ return !!(J && J.riding); }, upon = function(){ return riding() && !!J.R.mine.foot; }  /* on their own feet on a roof, in a tree, in the water: ride3d.js moves them there */;
/* what I own; a press calls it here. Another one than the last: it is mine from now on, as in My house */
function ridesPage(){ var h = root.TPShells && TPShells.house && TPShells.house() || {}, now = (/^v-([a-z]+)$/.exec((me.look || {}).ride || "") || [])[1] || "car", U = root.TPRideUI.W, names = { car: ["Car", "자동차"], skateboard: ["Skateboard", "스케이트보드"], hoverboard: ["Hoverboard", "호버보드"], motorbike: ["Motorbike", "오토바이"], glider: ["Hang glider", "행글라이더"] };
  return '<div class="ride-list">' + Object.keys(names).filter(function(k){ return k === "car" || (h.owned || {})["v-" + k]; }).map(function(k){ return '<button type="button" data-sq="ride" data-g="' + k + '" aria-pressed="' + (k === now) + '" aria-label="' + esc(l(U[k])) + '"><img src="assets/house/' + me.avatarId + "-" + k + '.webp" alt="" width="260" height="190"><span>' + esc(l(names[k])) + "</span><small>" + esc(w(k === "glider" && k === now ? "rideWorn" : "rideNow")) + "</small></button>"; }).join("") + "</div>"; }
function callRide(k){ var now = (/^v-([a-z]+)$/.exec((me.look || {}).ride || "") || [])[1] || "car"; if (riding() || wet("on")) return; if (seated()) rise(); if (k === now){ if (k !== "glider") J.R.Z.call(); return; }
  TPShells.wear(function(h){ if (k === "car") delete h.ride; else h.ride = k; }); if (k === "glider") return; var n = 0; (function there(){ if (!V || !J || riding()) return; var p = V.G.me, r = p && (p.info.look || {}).ride || ""; if ((r ? r.replace(/^v-/, "") : "car") === k && !J.R.Z.busy){ J.R.Z.call(); return; } if (n++ < 60) setTimeout(there, 100); })(); }
/* Jump's place is what my body can do just now: Brake on a vehicle, Land in the air, nothing beside a friend */
var able = ""; function abilities(){ var U = J && J.R.ui, b = U && U.big(), k = b && b.id === "wings" && !seated() ? "wings" : riding() ? b ? b.id : "none" : "jump"; if (k === "wings" && X && able === k) X.ring(); if (k === able || !X) return; able = k; S._d = null; X.jump(k !== "jump" && b ? { icon: root.TPRideUI.IC[b.icon], word: b.word, go: b.down, up: b.up, ring: b.ring } : { icon: "jump", word: W.jump, go: hop }); }
/* not everybody on one stone: somewhere on the south side, turned to the fountain. Whoever left a garage together (way-out.js, ?with=SEED.N) stands side by
   side: the same seed finds the same free row of six on every page, and N is one's own place in it, from the middle outwards */
function arrive(){
  var T = /[?&]with=([0-9a-z]{6,11})\.([0-5])(?:&|$)/.exec(location.search), s = T ? parseInt(T[1], 36) % 2147483646 + 1 : 0, R = T ? function(){ s = s * 16807 % 2147483647; return s / 2147483647; } : Math.random, some = null, n = T ? +T[2] : 0; if (T) for (var j = 0; j < 9; j++) R();
  function side(i, x, z, q){ var d = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 1.35; return [x + Math.cos(q) * d, z - Math.sin(q) * d]; }
  for (var i = 0; i < 160; i++){ var a = (R() - .5) * 2.2, r = 8 + R() * 6, x = Math.sin(a) * r, z = Math.cos(a) * r, q = Math.atan2(-x, -z); if (T ? ![0, 1, 2, 3, 4, 5].every(function(k){ var p = side(k, x, z, q); return V.map.free(p[0], p[1]); }) : !V.map.free(x, z)) continue; if (T){ var me_ = side(n, x, z, q); some = some || [me_[0], me_[1], q]; if (V.roomy(x, z, q)) return [me_[0], me_[1], q]; } else { some = [x, z, q]; if (V.roomy(x, z, q)) break; } }
  return some || [0, 12, Math.PI];
}
function laid(){ flat = true; document.body.classList.add("is-flat"); $("sqFlat").classList.remove("hidden"); paint(); tree(); }
/* ── what lies over it ── (world-screen.js, near.js; the plan: SCREEN.md) */
function screen(){
  var n = 0; try { n = +localStorage.getItem("tp_sq_how") || 0; localStorage.setItem("tp_sq_how", n + 1); } catch(e){} $("sqStick").firstChild.innerHTML = RRG.ic("walk");
  X = S.X = TPScreen({ host: el, stick: $("sqStick"), lang: function(){ return RRG.langPref(); }, play: play, place: function(){ var see = TPSee.now(), off = see === "off"; return { words: w("title"), see: see, mark: TPSee.icon(see || "all"), n: off ? 1 : crowd > 1 || see === "friends" ? crowd : 0, says: off ? l(TPSee.W.off) : (crowd > 1 ? w("here", { n: crowd }) : "") + (see === "friends" ? (crowd > 1 ? ", " : "") + l(TPSee.W.friends) : "") }; }, map: map, shells: shells,
    float: function(node, x){ return floats(node, { of: "me" }, x); },
    busy: function(k){ return !!(V.spying || root.TPFloat && TPFloat.now && !fl && !X.card || dozing || wet("fishing") || open_ === "out" || el.classList.contains("snap") || el.querySelector(".vl-ask") && k !== "bag" && k !== "map"); }, opening: function(){ if (open_) overDraw(""); } });
  near = S.near = TPNear({ host: el, me: function(){ return V && V.G.me; }, yaw: function(){ return V.look.yaw; }, lang: function(){ return RRG.langPref(); }, night: function(){ return TPDay.now().dark; }, clock: function(){ return RRG.serverNow(); }, line: shown, play: play, high: high, busy: function(){ return !!(open_ || X.card || root.TPFloat && TPFloat.now || wet("fishing") || S.tree && S.tree.watering || X.stage() < 1 || V.spying || dozing || el.classList.contains("snap") || el.querySelector(".vl-ask")); } });
  X.tile({ id: "moves", icon: TPFeel.FACE, word: TPFeel.W.title, at: 1, page: function(){ return U ? U.page() : ""; } }); X.tile({ id: "says", icon: "chat", word: TPFeel.W.say, gone: function(){ return true; }, page: saysPage }); U = S.U = TPFeel.ui({ host: el, X: X, lang: function(){ return RRG.langPref(); }, play: play, can: canFeel, wants: function(){ shared = true; near.say("", { of: "feelHint" }); /* they have found it: how it works needs no telling, nor later on */ portraits(); }, send: share, feel: tryOn }); X.tile({ id: "camera", icon: "camera", word: W.camera, key: "KeyC", at: 3, gone: function(){ return wet("on"); }, go: snap }); X.tile({ id: "tele", icon: "telescope", word: W.tele, key: "KeyT", at: 4, go: spy });
  X.tile({ id: "view", icon: "eye", word: W.view, key: "KeyV", at: 6, go: function(){ el.classList.toggle("in-eyes", V.view(!V.eyes)); } });
  X.row({ id: "join", icon: "userplus", word: W.alone, at: 1, gone: function(){ return !RRG.ready || !!RRG.user; }, go: function(){ go("index.html"); } });
  X.row({ id: "see", get icon(){ return TPSee.icon(); }, word: TPSee.W.title, at: 12, gone: function(){ return !RRG.user || !TPSee.now(); }, side: function(){ return l(TPSee.word()); }, page: function(){ return TPSee.page(X, l); } });
  if (root.TPHelper && TPHelper.ON) X.row({ id: "helper", at: 10, key: "KeyH", html: function(){ return TPHelper.row(); }, go: function(){ hp("go"); } });
  /* the owner, 28 Dec 2026: "in the bag allow to change graphics settings" (v2.777.0). The same setting as in Settings, kept on this device; square-walk.js changes the village at once */
  X.row({ id: "graphics", icon: "<path d='M12 3l8 4.500v9L12 21l-8-4.500v-9z'/><path d='M4.200 7.600L12 12l7.800-4.400M12 12v8.800'/>", word: ["Graphics", "그래픽"], at: 88, side: function(){ var g = TPGL.gfx(); return (g.pick === "auto" ? RRG.t("gfx.auto") + ": " : "") + RRG.t("gfx." + g.now); }, page: gfxPage });
  X.row({ id: "sound", icon: "sound", word: W.sound, at: 90, half: true, attr: ' data-sound-open' }); X.row({ id: "home", icon: "garage", word: W.goHome, at: 91, half: true, go: leave });
  X.jump({ icon: "jump", word: W.jump, go: hop });
  V.doors.forEach(function(d){ near.add({ id: "door:" + d.id, at: d.front, r: 2.4, icon: X.icons.door, word: W.go, go: function(){ overDraw("at:" + d.id); } }); }); V.shops.forEach(function(d){ near.add({ id: "shop:" + d.id, at: d.front, r: 2.4, icon: "search", word: W.look, go: function(){ overDraw("at:" + d.id); } }); });
  V.benches.forEach(seat_); if (V.bell) near.add({ id: "bell", at: V.bell.hand, r: 2.3, icon: "bell", word: W.ring, can: function(){ return V.bell.may(RRG.serverNow()) && !seated() && !wet("on"); }, go: function(){ rung(ME, RRG.serverNow()); if (S.net) S.net.act("bell", RRG.serverNow()); lookUp(); } });
  if (V.onBell) V.onBell(function(n, loud){ var m = V.G.me, b = V.bell.hand; if (m) play("chapelBell", { loud: loud * Math.max(.10, 1 - Math.hypot(m.x - b[0], m.z - b[1]) / 75) }); });
  near.add({ id: "rise", in: true, icon: X.icons.stand, word: W.rise, can: seated, go: rise });
  if (n) return; X.stage(0); walked = 0; setTimeout(function(){ if (X.stage() === 0) if (touch()) X.nudge(w("how")); else line(w("howKeys"), 9e5, 3, "how"); }, 900);
}
function touch(){ return matchMedia("(pointer: coarse)").matches; }
function gfxPage(){ var g = TPGL.gfx(), P = ["auto", "high", "medium", "low", "ultra"]; return '<div class="tp-seg wide ws-gfx" role="group" aria-label="' + esc(RRG.t("gfx.label")) + '">' + P.map(function(k){ return '<button type="button" data-sq="gfx" data-g="' + k + '" class="' + (k === g.pick ? "on" : "") + '" aria-pressed="' + (k === g.pick) + '">' + esc(RRG.t("gfx." + k)) + "</button>"; }).join("") + '</div><p class="ws-note" role="status">' + esc(g.pick === "auto" ? RRG.t("gfx.autoIs", { name: RRG.t("gfx." + g.now) }) : w("gfx" + g.pick.charAt(0).toUpperCase() + g.pick.slice(1))) + "</p>"; }
document.addEventListener("tp-gfx", function(){ if (X && (X.card === "bag" || X.card === "graphics")) X.paint(); });      // Auto chose another one meanwhile
/* the first minute: the stick alone; three metres on, Jump; half a minute later the bag */
function grow(){ if (!sprinted && walked > 9 && X.stage() > 0 && !riding() && !X.card && !open_ && V.G.me && V.G.me.going){ sprinted = 1; try { localStorage.setItem("tp_sq_sprint", "1"); } catch(e){} line(w(touch() ? "fast" : "fastKeys"), 5500, 3, "fast"); }
  if (X.stage() === 0 && (walked > 3 || riding())){ X.nudge(""); line("", 0, 3, "how"); X.stage(1); stageT = Date.now(); } else if (X.stage() === 1 && Date.now() - stageT > 26000 && !X.card){ X.stage(2); play("shell"); line(w("inBag"), 5000); } }
function shells(){ var h = root.TPShells; try { return h && h.known() ? h.icon() + h.fmt(h.have()) : ""; } catch(e){ return ""; } }
function saysPage(){ return '<div class="ws-says">' + SAYS.map(function(s, i){ return '<button type="button" data-sq="line" data-i="' + i + '">' + esc(l(s)) + "</button>"; }).join("") + "</div>"; }
/* ── the map ── the village from above (assets/square/village-map.webp, MAP: what of it), the houses to press, everybody who is heard, and who waits to play */
var NEAR = { x: 0, z: -14, r: 40, img: "village-map" }, WIDE = { x: 0, z: 0, r: 106, img: "village-map-wide" }, MAP = S.MAP = NEAR; function mapOf(){ var m = V.G.me; return m && (Math.abs(m.x) > 38 || Math.abs(m.z + 14) > 38) ? WIDE : NEAR; }      // further out than the square and its park: the whole village
function mapAt(x, z){ return "left:" + ((x - MAP.x) / MAP.r * 50 + 50).toFixed(2) + "%;top:" + ((z - MAP.z) / MAP.r * 50 + 50).toFixed(2) + "%"; }
function map(){
  MAP = S.MAP = mapOf(); var n = TPDay.now(); return '<div class="ws-plan' + (MAP === WIDE ? " wide" : "") + '"><img class="' + (n.dark ? "night" : "") + '" src="assets/square/' + MAP.img + '.webp" alt="" width="900" height="900"><p class="ws-time">' + RRG.ic(n.dark ? "moon" : "sun") + esc(w(n.dark ? "toDay" : "toNight", { n: Math.max(1, Math.ceil(n.till / 60000)) })) + '</p><div class="ws-dots"></div>' + V.doors.map(function(d){ var c = crowdAt(d.id); return '<button type="button" data-sq="house" data-g="' + d.id + '" style="' + mapAt(d.x, d.z) + '" aria-label="' + esc(game(d.id)) + '"><img src="' + RRG.GAME_CARDS[d.id].icon + '" alt="">' + (c ? "<em>" + c + "</em>" : "") + "</button>"; }).join("") + V.shops.map(function(d){ return '<button type="button" data-sq="house" data-g="' + d.id + '" style="' + mapAt(d.x, d.z) + '" aria-label="' + esc(w(d.id)) + '"><i>' + X.ic({ ride: "car", wear: "user", home: "garage" }[d.id]) + "</i></button>"; }).join("") + (S.water ? '<button type="button" data-sq="shore" style="' + mapAt(24, -47) + '" aria-label="' + esc(w("shore")) + '"><i>' + X.ic(S.water.icon) + "</i></button>" : "") + (S.guide ? S.guide.pin(mapAt) : "") + (S.trader ? '<button type="button" class="gd-pin" data-sq="trade" style="' + mapAt(S.TRADER[0], S.TRADER[1]) + '" aria-label="' + esc(S.trader.name()) + '"><img src="assets/merchants/village.webp?v=1" alt=""></button>' : "") + (S.tree ? '<button type="button" data-sq="toTree" class="ws-tree" style="' + mapAt(TPTree.AT[0], TPTree.AT[1]) + '" aria-label="' + esc(l(TPTree.W.title)) + '"><i>' + X.ic(S.tree.icon) + "</i></button>" : "") + "</div>" +
    '<div class="ws-wait"><h3>' + esc(w("who")) + "</h3>" + HOUSES.map(function(g){ var c = crowdAt(g); return '<button type="button" data-sq="house" data-g="' + g + '"><img src="' + RRG.gameCover(RRG.GAME_CARDS[g]) + '" alt=""><span>' + esc(game(g)) + "<small" + (c ? ' class="on"' : "") + ">" + esc(c ? w("waiting", { n: c }) : w("nobodyYet")) + "</small></span>" + RRG.ic("right") + "</button>"; }).join("") + "</div>";
}
function mapDraw(){ var e = X.sheet.querySelector(".ws-dots"), m = V.G.me; if (!e || !m) return; if (mapOf() !== MAP) return X.paint(); put(e, Object.keys(S.people).map(function(id){ var q = V.G.place(id); return q ? '<span class="ws-dot' + (friend(S.people[id].name) ? " friend" : "") + '" style="' + mapAt(q.x, q.z) + '"></span>' : ""; }).join("") + '<svg class="ws-me" viewBox="0 0 24 24" role="img" aria-label="' + esc(w("youHere")) + '" style="' + mapAt(m.x, m.z) + ";transform:rotate(" + (180 - m.q * 57.2958).toFixed(0) + 'deg)"><path d="M12 2.5l7.5 18L12 16.4 4.5 20.500z" fill="#0A62D0" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>'); }
/* ── what my body can do ── */
function hop(){ var a = V.G.doing(ME); if (a === "hop" || seated() || riding()) return; does("hop"); }
/* up in the air or on a roof nothing down there is near: no "Go in" forty metres above a door */
function high(){ var r = V && V.G.me && V.G.me.riding; return !!r && r.h > 1.6; }
function seat_(b){ near.add({ id: b.id, at: b.at, r: 2.1, icon: X.icons.seat, word: W.sit, can: function(){ return !seated() && !wet("on") && V.map.free(V.G.me.x, V.G.me.z) && !taken(b); }, go: function(){ sitOn(b); } }); }      // a bench, in the village or out by the lake and up the Mountain
function seated(){ return !!V && V.G.doing(ME) === "sit"; }
function taken(b){ return Object.keys(S.people).some(function(id){ var q = V.G.place(id); return q && Math.hypot(q.x - b.at[0], q.z - b.at[1]) < .95; }); }
var sitT = 0; function sitOn(b){ var s = Math.sin(b.q), c = Math.cos(b.q), at = V.aid ? V.aid.place(b) : [b.at[0] + s * .5, b.at[1] + c * .5], me_ = V.G.me, L = V.ground.passes(me_.x, me_.z, b.front[0], b.front[1]) ? null : V.map.way(me_.x, me_.z, b.front[0], b.front[1]), T = V.G.seat(at[0], at[1], b.q, L ? L.slice(1) : (me_.x - at[0]) * s + (me_.z - at[1]) * c < 0 ? [b.front] : []), n = 0; V.look.to.yaw = V.look.yaw + turned(V.look.yaw, b.q + (b.view ? Math.PI - .28 : .5)) /* where one sits for the view, one sees the view */; clearTimeout(sitT); (function there(ms){ sitT = setTimeout(function(){ if (!V || !V.G.me) return; var m = V.G.me; if (Math.hypot(m.x - at[0], m.z - at[1]) > .2 || m.going){ if (n++ < 12) there(150); return; } if (!seated()) does("sit", String(b.h)); }, ms); })(T * 1000 + 60); }
function turned(a, b){ var d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }
function rise(){ var m = V.G.me; V.G.stop(ME); if (S.net) S.net.act("sit", RRG.serverNow(), "off"); if (!V.map.free(m.x, m.z) && m.front) V.G.to(m.front[0], m.front[1]); }
/* ── the telescope ── (the owner: "allow everyone like telescope an adjustable telescope") */
function spy(){
  if (V.spying) return; V.spy(3); var e = document.createElement("div"); e.className = "ws-tele"; e.innerHTML = '<div><label>' + RRG.ic("search") + '<input type="range" min="0" max="100" step="1" aria-label="' + esc(w("zoom")) + '"><output></output></label><p>' + btn("spyShot", "", w("photo"), "", ' aria-label="' + esc(w("shoot")) + '"').replace("<span>", X.ic("camera") + "<span>") + btn("spyDown", "", w("down")) + "</p></div>"; el.appendChild(e); el.classList.add("spying");
  var i = e.querySelector("input"); i.addEventListener("input", function(){ V.spy(Math.exp(i.value / 100 * Math.log(12))); }); spied(V.spying); play("open");
}
function spied(z){ var e = el.querySelector(".ws-tele"); if (!e) return; var i = e.querySelector("input"); if (document.activeElement !== i || Math.abs(Math.exp(i.value / 100 * Math.log(12)) - z) > .2) i.value = Math.log(z) / Math.log(12) * 100; e.querySelector("output").textContent = z.toFixed(1) + "×"; }
function spyDown(){ var e = el.querySelector(".ws-tele"); if (e) e.remove(); el.classList.remove("spying"); if (V) V.spy(0); play("close"); }
function spyShot(){ var pic = V.photo(); el.classList.add("flash"); play("shutter"); setTimeout(function(){ el.classList.remove("flash"); spyDown(); framed(pic); }, 700); }
function music(){ if (TPSfx.wake) TPSfx.wake(function(){ TPMusic.apply(); }); TPMusic.now({ of: "house", scene: "calm", map: me.avatarId }); }
var stepAt = 0; function steps(mine){ var n = performance.now(); if (n - stepAt < 90) return; stepAt = n; if (mine && V && V.wades && V.wades()) return play("wade", { soft: true }); play("walkOut", { soft: !mine }); }

/* ── the others ── (square-net.js); without an account, or before the rules for it are in force, one walks about alone */
function meet(){
  if (S.net || !V || !RRG.user || !root.TPSquareNet) return; var names = blockedNames(), see = TPSee.now(); if (!see || see === "off") return;      // hidden: not a word goes out, and nobody is listened to
  S.net = TPSquareNet.join({ db: RRG._db, uid: RRG.user.uid, near: V.light ? 10 : 16, seat: { n: RRG.username(), a: me.avatarId, l: me.look ? JSON.stringify(me.look) : null, h: S.h || null }, blocked: names, see: see, friends: friends(), may: function(n){ return S.WHO !== "friends" && see !== "friends" || friend(n); }, on: {
    in: function(id, p, f){ S.people[id] = p; V.G.add(id, { avatarId: p.avatarId, look: p.look, at: [f[0], f[1], 0], way: ways[id], name: p.name }).then(function(){ if (!S.people[id]) return; if (ways[id]) V.G.told(id, ways[id]); if (J){ J.stands(id, parked[id] || ""); J.came(id); } theirs(id); }).catch(function(){}); },
    out: function(id){ if (V.aid) V.aid.send(id); delete S.people[id]; delete ways[id]; delete rode[id]; delete parked[id]; if (J) J.gone(id); if (S.water) S.water.out(id); if (S.two) S.two.out(id); V.G.leave(id); if (open_ === "who:" + id) overDraw(""); if (fiveFrom === id || fiveTo === id){ fiveFrom = fiveTo = ""; sheet(); } }, dress: function(id, p){ var was = S.people[id] || {}, same = was.avatarId === p.avatarId && JSON.stringify(was.look) === JSON.stringify(p.look); S.people[id] = p; if (same) return theirs(id); if (J) J.gone(id); Promise.resolve(V.G.dress(id, p)).then(function(){ if (J && S.people[id] && rode[id]) J.told(id, rode[id]); }); theirs(id); },
    /* a line that is no walk and no act: a ride, a seat beside somebody, an empty vehicle, a bump (square-ride.js) */
    line: function(id, key, l){ if (key === "v"){ parked[id] = l; if (J && S.people[id]) J.stands(id, l); return; } if (key === "d" && /^water\|/.test(l)){ if (S.tree && S.people[id]) S.tree.heard(id, l); return; } if (key === "d"){ var b = /^(bump|knock)\|[0-9a-z]+\|(.*)$/.exec(l); if (b){ if (J) J.act(id, b[1], b[2]); } else if (S.water) S.water.heard(id, key, l); return; } if (/^(r[a-z][.|]|o\|)/.test(l)){ rode[id] = l; if (J) J.told(id, l); return; } if (key === "w" && rode[id]){ delete rode[id]; if (J) J.told(id, l); } if (S.water) S.water.heard(id, key, l); },
    way: function(id, m){ ways[id] = m; if (rode[id]){ delete rode[id]; if (J) J.told(id, TPWay.write(m)); } V.G.told(id, m); }, act: acted, count: function(n){ if (n !== crowd){ crowd = n; paint(); } }, seated: function(){ if (J) J.seat(S.net.id); var p = V.G.me; if (p){ S.net.here(p.x, p.z); if (!riding() && !(S.water && S.water.steers)) S.net.way(p.going ? p.way : TPWay.stands(p.x, p.z, p.q, RRG.serverNow())); } water(); },      /* where I stand, to the centimetre: whoever came with me stands beside me before either has taken a step */
    back: function(){ if (J) J.seat(S.net.id); if (S.water) S.water.W.boats.back(); var p = V.G.me; if (p) S.net.here(p.x, p.z); if (did) S.net.act(did, RRG.serverNow()); },
    alone: function(why){ S.net = null; S.why = why; if (why === "full") line(w("full"), 6000, 0); }, end: function(why){ S.net = null; gather(); if (why === "line") return meet(); water(); if (why === "tab") line(w("tab"), 6000, 0); } } });
  if (!S.unwatch && root.TPOpen) S.unwatch = TPOpen.watch(RRG._db, blockedNames, atDoors);
  if (V.G.me) S.net.here(V.G.me.x, V.G.me.z);      // known before I sit down, or the others first see me at the fountain
  S.net.where = function(id){ var q = V && V.G.place(id); return q ? [q.x, q.z] : null; };
}
function friends(){ var m = {}, F = RRG.friendInfo || {}, b = RRG.blocked || {}; Object.keys(RRG.friends || {}).forEach(function(u){ if (!b[u]) m[u] = (F[u] || {}).name || (RRG.friends[u] || {}).name || ""; }); return m; }
/* chosen anew, here or on another device: out of the village as I was, and in again as I am now. Where I stand, ride or fish stays as it is */
var seen_ = ""; TPSee.on(function(){ var k = TPSee.now(); if (!V){ seen_ = k; return; } var was = seen_ || "all"; seen_ = k; if (S.net){ S.net.leave(); S.net = null; } gather(); if (k !== was){ if (X) X.paint(); line(l(TPSee.said()), 3600, 2, "see"); } meet(); if (k === "off") water(); });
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
function gather(){ Object.keys(S.people).forEach(function(id){ if (V && V.aid) V.aid.send(id); delete S.people[id]; delete rode[id]; delete parked[id]; if (J) J.gone(id); if (V) V.G.leave(id); }); ways = {}; crowd = 1; paint(); }
function friend(n){ var F = RRG.friendInfo || {}; return Object.keys(RRG.friends || {}).some(function(u){ return ((F[u] || {}).name || (RRG.friends[u] || {}).name) === n; }); }
/* the chapel's bell: whoever pulls the rope is heard by all who are near, at the same moment */
function lookUp(){      // the picture looks up at it and at the doves for a moment, unless one walks on
  var K = V.look, m = V.G.me, b = V.bell, B = b.group.position, l = Math.hypot(b.foot[0] - b.hand[0], b.foot[1] - b.hand[1]), n = [(b.foot[0] - b.hand[0]) / l, (b.foot[1] - b.hand[1]) / l], x = m.x, z = m.z, t0 = RRG.serverNow(), y = V.map.height(m.x, m.z); if (calm() || K.view || riding()) return;
  var e = [m.x + n[0] * 8.6 + n[1] * 1.6, y + 1.5, m.z + n[1] * 8.6 - n[0] * 1.6], a = [(m.x + B.x) / 2, y + 5.5, (m.z + B.z) / 2]; var had = K.view; K.view = function view(){ if (Math.abs(RRG.serverNow() - t0) > 6200 || Math.hypot(m.x - x, m.z - z) > .5 || root.TPFloat && TPFloat.now){ if (K.view === view) K.view = had; return null; } return { eye: e, at: a }; };
}
function rung(id, at){ if (!V || !V.bell || Math.abs(RRG.serverNow() - at) > 9000) return; V.G.do(id, "pull", at, { rope: V.bell.hand }); if (V.bell.may(at)) V.bell.ring(at + 260); }
function acted(id, what, at, x){
  var p = S.people[id], mine = S.net && S.net.id, to = x === mine ? ME : x; if (!p) return;
  if (what === "feel") return feltBy(id, String(x).split(":")[0], at); if (what === "sit" && x !== "off" && V.G.doing(id) === "sit") return;      // said once more after a feeling (square-net.js)
  if (what === "say"){ var s = SAYS[+x]; if (s){ if (F3) F3.end(id); speak(id, l(s)); if (!V.G.doing(id)) V.G.do(id, "talk", RRG.serverNow()); } return; } if (what === "ask"){ if (x === "five:" + mine){ fiveFrom = id; sheet(); play("bell"); setTimeout(function(){ if (fiveFrom === id){ fiveFrom = ""; sheet(); } }, 9000); } return; }
  if (what === "five" && x === "helper"){ var hh = V.aid && V.aid.all.get(id); if (hh) hh.high(); return; } if (what === "five"){ V.G.do(id, "five", at, { to: to }); V.G.do(to, "five", at, { to: id }); if (to === ME){ fiveTo = ""; sheet(); setTimeout(function(){ play("clap"); }, Math.max(0, at - RRG.serverNow())); } return; }
  if (what === "two"){ if (S.two) S.two.told(id, x, at); return; }
  if (what === "bell") return rung(id, at); if (what === "doze"){ p.doze = x !== "off"; return; } if ((what === "dance" || what === "sit") && x === "off"){ V.G.stop(id); return; } V.G.do(id, what, at, { to: to });
}
function five(id){ fiveTo = id; S.net.act("ask", RRG.serverNow(), "five:" + id); V.G.near(id); overDraw(""); sheet(); setTimeout(function(){ if (fiveTo === id){ fiveTo = ""; sheet(); } }, 9500); }
function fiveYes(){ var id = fiveFrom, far = V.G.beside(id); fiveFrom = ""; sheet(); if (far === false) V.G.near(id); setTimeout(function(){ if (!S.people[id] || !S.net) return; var at = RRG.serverNow() + 800; S.net.act("five", at, id); V.G.do(ME, "five", at, { to: id }); V.G.do(id, "five", at, { to: ME }); setTimeout(function(){ play("clap"); }, 800); }, (far === false ? .9 : far) * 1000 + 250); }
var askF = null;
/* somebody asks for a high five: a bubble at their head, wherever they stand (float.js). Whatever is open already stays: then the small strip as before */
function sheet(){
  var id = fiveFrom, a = S.people[id], b = a && V && V.G.people.get(id); if (!a && askF){ var g = askF; askF = null; g.leave(); }
  if (a && askF) return; if (b && root.TPFloat && !TPFloat.now && X && !X.card && !open_){
    var f = askF = TPFloat({ V: V, host: el, at: function(){ var q = V && V.G.place(id) || b; return [q.x, q.z]; }, high: (b.tall || 1.1) * .86, near: 1e9, cam: false, noBack: true, calm: calm(), play: function(){}, label: a.name, done: function(){ if (askF === f){ askF = null; if (fiveFrom === id) fiveFrom = ""; } } });
    f.say(w("fiveAsk", { name: a.name }), [{ word: w("no"), go: function(){ play("tap"); fiveFrom = ""; } }, { word: w("fiveGo"), icon: RRG.ic("hand"), main: true, go: fiveYes }]); return; }
  if (fiveTo && S.people[fiveTo] && !fiveFrom) line(w("fiveSent", { name: S.people[fiveTo].name }), 9000, 2, "five"); else line("", 0, 0, "five");
  var e = el.querySelector(".vl-ask"), p = a, h = ""; if (p) h = '<div class="vl-head">' + (fiveFrom ? '<span class="vl-face">' + avatarHTML(p) + "</span>" : '<span class="vl-spin" aria-hidden="true"></span>') + "<div><h2>" + esc(w(fiveFrom ? "fiveAsk" : "fiveSent", { name: p.name })) + "</h2></div></div>" + (fiveFrom ? '<div class="vl-two">' + btn("fiveNo", "", w("no")) + btn("fiveYes", "hand", w("fiveGo"), "primary") + "</div>" : "");
  if (!h){ if (e) e.remove(); return; } if (!e){ e = document.createElement("div"); e.className = "vl-ask in"; e.setAttribute("role", "alertdialog"); el.appendChild(e); requestAnimationFrame(function(){ e.classList.add("on"); }); } put(e, h);
}
/* ── gone quiet ── (the owner: "if they've been gone for a while, even though they're in the village, they can be kicked out") five minutes: dozing, nothing more
   is listened to; fifteen: out, and the place is free for somebody else. One press brings one back */
var pals = "", DOZE = 5 * 60000, OUT = 15 * 60000;
function awake(){ last = Date.now(); if (dozing){ dozing = false; el.classList.remove("doze"); line("", 0, 0, "doze"); if (S.net){ S.net.near(S.many); S.net.act("doze", RRG.serverNow(), "off"); } if (V && !diving()) V.go(); } if (S.net) S.net.alive(); }
function quietly(){ var q = Date.now() - last; if (!V || open_ === "out") return; if (q > DOZE && diving()){ S.water.dive.out(); return; } if (q > OUT){ if (S.net){ S.net.leave(); S.net = null; gather(); } V.stop(); overDraw("out"); return; } if (q > DOZE && !dozing){ dozing = true; el.classList.add("doze"); if (S.net){ S.net.act("doze", RRG.serverNow()); S.net.near(0); } line(w("doze"), OUT, 0, "doze"); V.stop(); } }
["pointerdown", "pointermove", "keydown", "wheel"].forEach(function(n){ root.addEventListener(n, function(){ if (open_ !== "out") awake(); }, { passive: true, capture: true }); });
setInterval(function(){ quietly(); if (S.net && V){ var f = Object.keys(friends()).sort().join(); if (f !== pals){ pals = f; S.net.friends(friends()); } } if (S.net && V && !dozing){ var p = V.G.me; if (p) S.net.here(p.x, p.z); } }, 2500);

/* ── what lies over it ── */
function put(e, h){ if (e._h !== h){ e._h = h; e.innerHTML = h; } }
function paint(){
  if (X) X.paint(); overDraw(open_);
  if (flat) put($("sqFlat"), '<img src="assets/square/village-square.webp" alt="" width="1600" height="900"><p>' + esc(w("flat")) + '</p><div class="vl-games">' + HOUSES.map(function(g){ return '<a href="' + RRG.GAME_CARDS[g].url + '"><img src="' + RRG.gameCover(RRG.GAME_CARDS[g]) + '" alt="" width="640" height="360"><span>' + esc(game(g)) + "</span></a>"; }).join("") + "</div>" + (S.tree ? S.tree.flat(S.leaf ? S.leaf.slice(5) : "") : ""));
}
$("sqFlat").addEventListener("click", function(e){ var b = e.target.closest('[data-sq="tree"]'); if (b && S.tree) S.tree.press(b.getAttribute("data-t"), b); else if (e.target.closest('[data-sq="shut"]')){ S.leaf = ""; paint(); } });
/* one place for words, one after the other (near.js, near.say): rank 0 the connection, 1 a kind warning, 2 what just happened, 3 a hint */
function line(words, ms, rank, of){ if (near) near.say(words, { ms: ms, rank: rank === undefined ? 2 : rank, of: of || "" }); }
function shown(words){ var e = $("sqLine"), kind = !!words && !!near && !!near.words.now && near.words.now.of === "stumble"; if (words){ if (kind) e.innerHTML = X.ic(warns) + "<span>" + esc(words) + "</span>"; else e.textContent = words; e.classList.toggle("kind", kind); } e.classList.toggle("on", !!words); }
/* ── what floats beside whom ── (float.js, SCREEN.md) people turn into the picture with me (the helper and the quokka bring their own, helper.js, guide.js); for a door, a stall, my own bag, and
   while riding, the camera stays and only the picture moves over. Far away it hangs on the thing all the same, its tip towards it */
var fl = null, flOf = "", flBox = null;
function beside(what){
  var m = V.G.me, k = what.split(":"), id = k.slice(1).join(":"), who = k[0] === "who" || k[0] === "block" ? V.G.people.get(id) : null, d = k[0] === "at" ? V.doors.concat(V.shops).filter(function(x){ return x.id === id; })[0] : null;
  if (who && who !== m) return { at: function(){ return [who.x, who.z]; }, high: who.tall * .8, face: true };
  if (d) return { at: function(){ return [d.x + (d.front[0] - d.x) * .3, d.z + (d.front[1] - d.z) * .3]; }, high: SHOPS[id] ? 1.5 : 2.1 }; return { at: function(){ var p = V.G.me; return [p.x, p.z]; }, high: m.tall * .5 };
}
function floats(node, s, x){
  if (!root.TPFloat || !V || !V.G.me) return null; if (s.of === "me") s = beside("me"); var m = V.G.me, p = s.at(), d = Math.hypot(m.x - p[0], m.z - p[1]), near_ = d < 4.2;
  var f = TPFloat({ V: V, host: el, at: s.at, high: s.high, near: near_ && s.face ? 5.4 : 1e9, cam: !!s.face && near_ && !riding() && !wet("on"), noBack: x.noBack !== false, calm: calm(), play: function(n){ if (n !== "close") play(n); }, label: x.label, back: x.back, done: x.done }); f.show(node, { label: x.label }); return f;
}
function hang(h, what){
  var of = what.replace(/^block:/, "who:"), f; if (fl && (!h || flOf !== of)){ f = fl; fl = null; if (h) f.end(); else f.leave(); } if (!h) return true; if (fl){ put(flBox, h); return true; }
  var b = document.createElement("div"); b.className = "sq-float"; put(b, h); var c = b.querySelector("[aria-label]"); f = floats(b, beside(what), { label: c ? c.getAttribute("aria-label") : "", noBack: false, done: function(){ if (fl === f){ fl = null; overDraw(""); } } }); if (!f) return false; fl = f; flOf = of; flBox = b; return true;
}
function overDraw(what){
  if (what && X && X.card) X.shut(); if (what !== open_) S.more = false; open_ = what; var h = "", x = btn("shut", "x", "", "vl-shut", ' aria-label="' + esc(w("close")) + '"');
  if (what.indexOf("at:") === 0){ var g = what.slice(3), far = door !== g, some = lobbies(g).length;
    if (SHOPS[g]) h = '<div class="vl-card sq-door plain" role="dialog" aria-label="' + esc(w(g)) + '">' + x + "<h2>" + esc(w(g)) + "</h2><p>" + esc(w(g + "P")) + "</p>" + btn("shop", "", w("see"), "primary wide", ' data-g="' + g + '"') + "</div>";
    else h = '<div class="vl-card sq-door" role="dialog" aria-label="' + esc(game(g)) + '">' + x + '<img src="' + RRG.gameCover(RRG.GAME_CARDS[g]) + '" alt="" width="640" height="360"><h2>' + esc(game(g)) + "</h2><p>" + esc(RRG.t("game." + g + ".desc")) + "</p>" + whoWaits(g) + (far ? '<div class="vl-two">' + btn("walk", "", w("walk"), "", ' data-g="' + g + '"') + btn("in", "", w("go"), some ? "" : "primary", ' data-g="' + g + '"') + "</div>" : btn("in", "", w("go"), some ? "wide" : "primary wide", ' data-g="' + g + '"')) + "</div>"; }
  if (what.indexOf("who:") === 0){ var q = S.people[what.slice(4)]; if (!q) return overDraw(""); var fr = friend(q.name);
    h = '<div class="vl-card" role="dialog" aria-label="' + esc(q.name) + '">' + x + btn("more", "dots", "", "vl-shut sq-more", ' aria-label="' + esc(w("more")) + '" aria-expanded="' + !!S.more + '"') + '<div class="vl-head"><span class="vl-face">' + avatarHTML(q) + "</span><div><h2>" + esc(q.name) + "</h2><p>" + esc(w(fr ? "isFriend" : "met")) + '</p></div></div><div class="vl-two">' + btn("hello", "chat", w("hello")) + btn("five", "hand", w("five")) + "</div>" + (riding() && J.R.mine.with === q.id ? btn("setDown", "", w("setDown"), "wide") : "") + (fr ? "" : asked[q.name] ? '<p class="sq-asked">' + RRG.ic("check") + esc(asked[q.name]) + "</p>" : btn("add", "userplus", w("add"), "primary wide")) + (S.more ? btn("block", "", w("block"), "vl-quiet") : "") + "</div>"; }
  if (what.indexOf("block:") === 0){ var z = S.people[what.slice(6)]; if (!z) return overDraw(""); h = '<div class="vl-card" role="alertdialog"><p class="sq-ask">' + esc(w("blockAsk", { name: z.name })) + '</p><div class="vl-two">' + btn("shut", "", w("no")) + btn("blockYes", "", w("blockYes"), "danger") + "</div></div>"; }
  if (what.indexOf("tree") === 0) h = S.tree ? S.tree.card(what.slice(5)) : "";
  if (what === "out") h = '<div class="vl-veil"></div><div class="vl-card sq-out" role="dialog"><h2>' + esc(w("out")) + "</h2><p>" + esc(w("outP")) + "</p>" + btn("back", "", w("back"), "primary wide") + "</div>";
  if (what === "photo") h = (V && root.TPFloat ? "" : '<div class="vl-veil" data-sq="shut"></div>') + '<div class="vl-pick vl-photo" role="dialog" aria-label="' + esc(w("photoOf")) + '">' + x + "<h2>" + esc(w("photoOf")) + '</h2><img src="' + photoUrl + '" alt=""><div class="vl-two">' + btn("photo", "repeat", w("again")) + (navigator.canShare && photo && navigator.canShare({ files: [new File([photo], "a.jpg", { type: "image/jpeg" })] }) ? btn("share", "share", w("share")) : "") + btn("save", "download", w("save"), "primary") + "</div></div>";
  var up = /^(at:|who:|block:|photo$)/.test(what) && h && V && hang(h, what); if (!up){ if (fl) hang("", ""); }
  put(over, up ? "" : h); over.classList.toggle("on", !up && !!h);
}
function whoWaits(g){
  if (!OPENS[g] || !S.net) return ""; var L = lobbies(g); if (!L.length) return '<div class="sq-waits none"><p>' + esc(w("nobody")) + "</p>" + btn("openIt", "users", w("openIt"), "wide", ' data-g="' + g + '"') + "</div>";
  return '<div class="sq-waits">' + L.slice(0, 3).map(function(o){ var n = o.n - 1; return '<button type="button" data-sq="joinIn" data-g="' + g + '" data-code="' + esc(o.code) + '"><span class="sq-faces">' + o.people.slice(0, 3).map(function(p){ return avatarHTML(p); }).join("") + "</span><span><b>" + esc(w(n ? "waitsMore" : "waits", { name: o.people[0].name, n: n })) + "</b><small>" + esc(w("seats", { n: o.n, m: o.m })) + "</small></span><em>" + esc(w("joinIn")) + "</em></button>"; }).join("") + (L.length > 3 ? "<p>" + esc(w("moreWait", { n: L.length - 3 })) + "</p>" : "") + "</div>";
}
/* in front of a door: whoever waits there waves. Its card opens at the blue button, or by itself when one pressed the house from afar and has walked there */
function atDoor(id){ door = id; if (!id){ if (open_.indexOf("at:") === 0) overDraw(""); return; } hail(id); if (S.want === id){ S.want = ""; if (!open_ && !X.card) overDraw("at:" + id); } }
function measured(t){ t._w = t.offsetWidth; t._h = t.offsetHeight; }
/* names over the heads, what they say above, and the houses' names as one comes near */
function tagsDraw(dt){
  if (!V || !X || el.classList.contains("snap")) return; var W0 = el.clientWidth, H0 = el.clientHeight, box = $("sqTags"), now = performance.now(), seen = {}, ln = $("sqLine"), lid = ln.classList.contains("on") ? Math.max(64, ln.offsetTop + ln.offsetHeight + 8) : 64;   // no name on a line at the top
  /* the nearest first: whoever stands behind has the name a little higher, so no two lie on each other */
  var put_ = [], heads = V.heads(W0, H0), rings = circles(), top_ = {}, told_ = 0; heads.slice().reverse().forEach(function(q, k){ var i = heads.length - 1 - k;
    if (q.id === ME && !says[ME]){ /* nothing over my own head */ if (tags[ME]) tags[ME].hidden = true; return; } seen[q.id] = 1; var t = tags[q.id]; if (!t){ t = tags[q.id] = document.createElement("div"); t.className = "vl-tag"; t.innerHTML = '<div class="vl-says" hidden></div><div class="vl-name"></div>'; box.appendChild(t); }
    var s = says[q.id], b = t.firstChild, n = t.lastChild, aid = V.aid && q.id.charAt(0) === "~" ? V.aid.ownerOf(q.id) : "", name = q.id === ME ? "" : aid ? TPHelper.tag(aid === "me" ? me.name : (S.people[aid] || {}).name) : esc((S.people && S.people[q.id] || (waiting[q.id] || {}).p || {}).name || ""); if (n._n !== name){ n._n = name; n.innerHTML = name; } if (n.hidden !== !name) n.hidden = !name; if (rings.of[q.id]){ if (!q.away && !(q.id !== ME && q.far > 34)) (top_[rings.all.indexOf(rings.of[q.id])] = top_[rings.all.indexOf(rings.of[q.id])] || []).push(q.id); s = null; } t.classList.toggle("bot", !!aid); t.classList.toggle("away", !!(S.people[q.id] || {}).doze); if (s && s.end < now){ delete says[q.id]; s = null; }
    /* how wide and high a name is, is asked only when it has changed (and every few seconds, letters may have come late): asking for each one in every picture made the browser lay the page out again for each, a third of a phone's whole work with ten people (v2.771.0) */
    if (b.hidden !== !s) b.hidden = !s; if (s){ var hs = s.feel ? feelSays(s, q.id, q.id !== ME && ++told_ > (W0 < 640 ? 4 : 8)) : esc(s.t); if (b._h !== hs){ b._h = hs; b.innerHTML = hs; b.classList.toggle("fe", !!s.feel); t._k = ""; } } var gone = q.away || (q.id !== ME && q.far > 34); if (t.hidden !== gone) t.hidden = gone; if (gone) return; var key = name + "|" + (s ? s.t : "") + "|" + t.className + W0; if (t._k !== key || now > t._t){ t._k = key; t._t = now + 4000 + 2000 * Math.random(); t._w = t.offsetWidth; t._h = t.offsetHeight; }
    var half = t._w / 2 + 6, x = Math.max(half, Math.min(W0 - half, q.x)), th = q.id === ME && !s ? 0 : t._h, y = Math.max(lid + th, q.y); if (th){ for (var c = 0; c < 4; c++){ var on = put_.filter(function(o){ return Math.abs(o.x - x) < o.w + half - 8 && y > o.y - o.h - 3 && y - th < o.y + 3; })[0]; if (!on) break; y = on.y - on.h - 4; } y = Math.max(lid + th, y); put_.push({ x: x, y: y, w: half - 6, h: th }); }
    var at = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-100%)", tip = Math.max(28 - t._w / 2, Math.min(t._w / 2 - 28, q.x - x)).toFixed(0) + "px"; t._y = y; if (t._at !== at) t.style.transform = t._at = at; if (t._tip !== tip) b.style.setProperty("--tip", t._tip = tip); if (t._z !== i){ t._z = i; t.style.zIndex = i + 5; }
  });
  /* those who feel the same share one bubble, over the middle of them */
  rings.all.forEach(function(c, i){ var L = top_[i]; if (!L) return; var id = "+" + c.ids[0], t = tags[id]; if (!t){ t = tags[id] = document.createElement("div"); t.className = "vl-tag"; t.innerHTML = '<div class="vl-says fe with"></div>'; box.appendChild(t); } seen[id] = 1; var b = t.firstChild, h = circleSays(c); if (b._h !== h){ b._h = h; b.innerHTML = h; measured(t); }
    var x = 0, y = 1e9, half = t._w / 2 + 6; L.forEach(function(k){ var e = tags[k], q = heads.filter(function(z){ return z.id === k; })[0]; x += q.x / L.length; y = Math.min(y, (e && !e.hidden && e._y != null && k !== ME ? e._y - e._h : q.y) - 4); }); var X0 = Math.max(half, Math.min(W0 - half, x)); y = Math.max(lid + t._h, y); for (var n = 0; n < 4; n++){ var on = put_.filter(function(o){ return Math.abs(o.x - X0) < o.w + half - 8 && y > o.y - o.h - 3 && y - t._h < o.y + 3; })[0]; if (!on) break; y = on.y - on.h - 4; } y = Math.max(lid + t._h, y);
    t.style.transform = "translate(" + X0.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-100%)"; b.style.setProperty("--tip", Math.max(32 - t._w / 2, Math.min(t._w / 2 - 32, x - X0)).toFixed(0) + "px"); t.style.zIndex = 60; });
  if (U) U.sync();
  Object.keys(tags).forEach(function(id){ if (!seen[id] && id !== ME){ tags[id].remove(); delete tags[id]; } });   // whoever has gone takes the name along
  V.signs(W0, H0).forEach(function(q){ var t = signs[q.id]; if (!t){ t = signs[q.id] = document.createElement("div"); t.className = "sq-sign"; t.innerHTML = '<img src="' + RRG.GAME_CARDS[q.id].icon + '" alt=""><span></span>'; box.appendChild(t); } var c = crowdAt(q.id), nm = game(q.id) + (c ? " · " + w("waiting", { n: c }) : ""); if (t.lastChild.textContent !== nm) t.lastChild.textContent = nm; var on = !q.away && q.far < 34 && q.far > 5 && open_ !== "at:" + q.id && q.y > 70; t.classList.toggle("on", on); if (on || t._on){ t.style.transform = "translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px) translate(-50%,-100%)"; } t._on = on; });
  var m = V.G.me, d = V.G.doing(ME); if (m){ if (S_at) walked += Math.min(1, Math.hypot(m.x - S_at[0], m.z - S_at[1])); S_at = [m.x, m.z]; if (R.on) { if (riding() && !upon() || V.spying || V.G.doing(ME)) R.stop(); else { var ps = V.G.pushed; R.moving(ps === null ? m.going : ps); } } } abilities(); var with_ = riding() && !!J.R.mine.guest, f = wet("fishing"), b = wet("aboard"), g = d + f + b + wet("steers") + with_; if (S.rod && !f){ S.rod = false; if (J) J.R.hold(false); }
  if (S._d !== g){ S._d = g; X.away({ jump: d === "sit" || d === "two" || f || b || with_, stick: f || with_ || b && !wet("steers"), bag: f, map: f }); }
  if (S.guide) S.guide.draw(W0, H0, box, !!(open_ || X.card || V.spying || f || root.TPFloat && TPFloat.now)); near.step(dt || .016); grow(); if (X.card === "map" && now - (S._m || 0) > 200){ S._m = now; mapDraw(); }
}

/* ── what I feel ── (feelings.js: the buttons, feelings3d.js: how a character shows it; the owner, 29 Dec 2026, liked the picture of it: 13pages/friends-together/emotions/EMOTIONS.md)
   Over whatever one is at: walking, sitting, riding, in a boat. A bubble at the head says it in the reader's own language; a tap on it joins in, and whoever feels the same within
   eight metres shares one gold bubble. Sad isn't given back: the answer to it is "With you" */
var U = null, F3 = null, F3is = null, feelT = 0, shared = false /* once they have, nobody tells them how */, TOGETHER = 8;
function canFeel(){ return !!V && !!X && X.stage() > 1 && !X.card && !open_ && !(root.TPFloat && TPFloat.now) && !V.spying && !dozing && !diving() && !el.classList.contains("snap") && !el.querySelector(".vl-ask"); }
function feels(){ return F3is || (F3is = import("./feelings3d.js" + VER).then(function(M){ S.F3 = M; return F3 = M.feelings({ G: V.G, clock: function(){ return RRG.serverNow(); }, calm: calm() }); }).catch(function(e){ F3is = null; console.warn("feelings", e); return null; })); }
/* on their feet and standing: they turn to whoever is nearest, else to the eye, so that somebody sees the face */
function faceTo(to){ var m = V.G.me, best = null, d = 7, q; if (!m || m.going || riding() || m.act || wet("aboard") || V.eyes) return null; if (to && (q = V.G.place(to))) return Math.atan2(q.x - m.x, q.z - m.z); Object.keys(S.people).forEach(function(id){ var p = V.G.place(id), r = p ? Math.hypot(p.x - m.x, p.z - m.z) : 99; if (r < d){ d = r; best = p; } }); return best ? Math.atan2(best.x - m.x, best.z - m.z) : V.look.yaw; }
function tryOn(k){ if (!V || !V.G.me) return; feels().then(function(F){ if (!F || !V) return; if (k && k !== "dance" && k !== "sit"){ if (F.of(ME)) F.end(ME); F.show(ME, k, RRG.serverNow(), { q: faceTo(), till: RRG.serverNow() + 9000 }); } else F.end(ME); }); }
function share(k, to){
  if (!V || !V.G.me) return; shared = true; clearTimeout(feelT); if (k === "dance" || k === "sit") return bodily(k); var n = TPFeel.pace(Date.now()); if (n < 0){ tryOn(""); return line(l(TPFeel.W.rest), 2600, 2, "feel"); } if (n){ feelT = setTimeout(function(){ share(k, to); }, n + 20); return; }
  var at = RRG.serverNow(), q = faceTo(to), m = V.G.me; moved = true; if (did === "dance") did = ""; if (q != null && Math.abs(turned(m.q, q)) > .12) V.G.to(m.x, m.z, q); if (S.net) S.net.act("feel", at, k + (to ? ":" + to : "")); feltBy(ME, k, at, q);
}
/* dancing and sitting down go on until one has had enough */
function bodily(k){ var was = V.G.doing(ME); if (riding() || wet("on")) return line(l(TPFeel.W.busy), 3200, 2, "feel"); play("tap"); if (k === "sit") return seated() ? rise() : does("sit", "0"); if (was === "dance"){ did = ""; if (S.net) S.net.act("dance", RRG.serverNow(), "off"); return V.G.stop(ME); } if (seated()) rise(); does("dance"); }
var kin = function(k){ return k === "hug" ? "sad" : k }, apart = function(a, b){ var p = V.G.place(a), q = V.G.place(b); return p && q ? Math.hypot(p.x - q.x, p.z - q.z) : 99; };
function feltBy(id, k, at, q){
  if (!TPFeel.LIST[k]) return; feels().then(function(F){ if (!F || !V || !V.G.people.get(id)) return; var many = id !== ME && TPFeel.much(id, k, Date.now()), end = F.show(id, k, at, { q: id === ME ? q : null }), h = V.aid && V.aid.all.get(id === ME ? "me" : id); if (!end) return; if (h && h.feel) h.feel(k, S.F3.FEEL[k].face.call ? "happy" : S.F3.FEEL[k].face); if (many) return;
    var left = Math.max(1200, end - RRG.serverNow() + 900), till = performance.now() + left, with_ = Object.keys(says).filter(function(o){ var s = says[o]; return o !== id && s.feel && kin(s.feel) === kin(k) && s.end > performance.now() && apart(o, id) < TOGETHER; }); says[id] = { feel: k, t: k, end: till };
    with_.forEach(function(o){ if (says[o].end < till) says[o].end = till; F.till(o, end); }); var d = id === ME ? 0 : apart(ME, id); if (d < 16) play(with_.length ? "feWith" : SOUND[k] || "feHello", { soft: id !== ME && d > 5 }); });
}
var SOUND = { hello: "feHello", joy: "feJoy", laugh: "feLaugh", thanks: "feThanks", wow: "feWow", go: "feGo", sad: "feSoft", pray: "feSoft", love: "feLove", hmm: "feHello", hug: "feLove" };
/* a tap on somebody's bubble: the same, together with them */
function joinIn(id){ var s = says[id]; if (s && s.feel) share(kin(s.feel) === "sad" ? "hug" : s.feel, id); }
/* who feels the same beside each other: { id: the group's first }, and the groups themselves */
function circles(){ var L = Object.keys(says).filter(function(id){ return says[id].feel && says[id].end > performance.now(); }), of = {}, all = []; if (L.length < 2) return { of: of, all: all }; L.sort(); L.forEach(function(id){ var g = all.filter(function(c){ return c.k === kin(says[id].feel) && c.ids.some(function(o){ return apart(o, id) < TOGETHER; }); })[0]; if (g) g.ids.push(id); else all.push({ k: kin(says[id].feel), ids: [id] }); });
  all = all.filter(function(c){ return c.ids.length > 1; }); all.forEach(function(c){ c.ids.forEach(function(id){ of[id] = c; }); }); return { of: of, all: all }; }
function feelSays(s, id, small){ var k = s.feel, x = TPFeel.LIST[k], too = id !== ME && !(says[ME] && says[ME].feel && kin(says[ME].feel) === kin(k)); return '<span class="fe-in"' + (too ? ' data-sq="feelToo" data-g="' + esc(id) + '" title="' + esc(l(kin(k) === "sad" ? TPFeel.W.hug : TPFeel.W.too)) + '"' : "") + ">" + TPFeel.sign(k, 28) + (small ? "" : "<b>" + esc(l(x.word)) + "</b>") + "</span>"; }
S.felt = function(id, k, ms){ feltBy(id, k, RRG.serverNow()); if (ms) setTimeout(function(){ if (says[id]){ says[id].end += ms; F3.till(id, RRG.serverNow() + ms); } }, 60); };      // for the checks and the pictures: somebody feels it, that much longer

function whoIs(id){ return id === ME ? me : S.people[id] || {}; }
function circleSays(c){ var k = c.k === "sad" ? "hug" : c.k, mine = c.ids.indexOf(ME) >= 0, other = c.ids.filter(function(i){ return i !== ME; })[0], n = c.ids.length; return '<span class="fe-in"' + (mine ? "" : ' data-sq="feelToo" data-g="' + esc(other) + '" title="' + esc(l(c.k === "sad" ? TPFeel.W.hug : TPFeel.W.too)) + '"') + ">" + TPFeel.sign(k, 32) + "<b>" + esc(l(TPFeel.LIST[k].word)) + "</b><em>" + c.ids.slice(0, 4).map(function(i){ return avatarHTML(whoIs(i)); }).join("") + (n > 4 ? "<i>+" + (n - 4) + "</i>" : "") + "</em></span>"; }
/* one's own character on the buttons, made once with the village's own chip while nobody walks, and kept on this device. Until then, and on Ultra low, the coloured signs stand there */
var picsOf = "", picsN = 0, PICS_KEY = "tp_fe_pics"; function portraits(){
  if (!V || !U || !me || TPGL.flat()) return; var key = "1|" + me.avatarId + "|" + JSON.stringify(me.look || 0); if (picsOf === key) return; picsOf = key; var n = ++picsN, had = null; try { had = JSON.parse(localStorage.getItem(PICS_KEY) || "null"); } catch(e){} if (had && had.k === key){ Object.keys(had.p).forEach(function(k){ U.pic(k, had.p[k]); }); if (Object.keys(had.p).length === TPFeel.ALL.length) return; } else had = { k: key, p: {} };
  var A = V, gone = function(){ return V !== A || n !== picsN || !U; }; feels().then(function(F){ if (!F || gone()) return; return S.F3.pictures({ gl: V.gl, avatarId: me.avatarId, look: me.look, list: TPFeel.ALL.filter(function(k){ return !had.p[k]; }), dead: gone, ready: function(o, c, s){ return TPGL.ready(V.gl, o, c, s, 5000, gone); }, draw: function(f){ return new Promise(function(go){ if (gone()) return go(); if (A.job === undefined) A.first.push(function(){ var j = A.job; A.job = null; if (j) j(); }); A.job = function(){ if (!gone()) f(); go(); }; }); },
    idle: function(){ return new Promise(function(go){ var t = 0; (function look(){ if (gone() || !document.hidden && !V.look.shot && V.G.me && (U.open || V.G.people.size < 7 /* a full village has enough to draw: then once they open it */ && (!V.G.me.going && !riding() || ++t > 60))) return setTimeout(go, U && U.open ? 30 : 220); setTimeout(look, 250); })(); }); },
    then: function(k, c){ var u = c.toDataURL("image/webp", .86); if (gone()) return; had.p[k] = u; U.pic(k, u); try { localStorage.setItem(PICS_KEY, JSON.stringify(had)); } catch(e){} } }); }).catch(function(e){ console.warn("feelings", e); });
}

/* ── what I do ── */
function does(what, x, late){ if (/^(sit|dance)$/.test(what)) did = what; var at = RRG.serverNow() + (late || 0); moved = true; if (S.net) S.net.act(what, at, x || ""); V.G.do(ME, what, at, { to: x }); }
function speak(id, words, ms){ says[id] = { t: words, end: performance.now() + (ms || 4200) }; }
function to(id){ if (riding()){ line(w("rideTo"), 4000); return; } S.want = id; if (V.toDoor(id) === false){ S.want = ""; line(w("noway")); } }
function tap(p){
  if (root.TPFloat && TPFloat.now){ if (!TPFloat.now.firm) TPFloat.now.leave(); return; }      // a tap beside what floats shuts it, on the sky as well; firm: a fish or a gate waits on it, only its own cross does
  if (!p || el.classList.contains("snap") || V.spying || wet("fishing")) return; if (X.card){ X.shut(); return; } if (open_){ overDraw(""); return; } S.want = "";
  if (S.trader && p.thing === S.trader.id && !riding()){ if (near.now === S.trader.id) S.trader.talk(); else S.trader.walk(); play("tap"); return; }
  if (p.thing === "guide" && S.guide && !riding()){ if (near.now === "guide") S.guide.talk(); else S.guide.walk(); play("tap"); return; }
  if (riding() && !(p.id && (S.people[p.id] || p.id.charAt(0) === "~"))) return; if (p.id && waiting[p.id]) p = { house: waiting[p.id].g, x: p.x, z: p.z };
  if (p.house || p.shop){ var id = p.house || p.shop; if (door === id) overDraw("at:" + id); else to(id); play("tap"); return; }
  if (p.id && p.id.charAt(0) === "~"){ var hw = V.aid ? V.aid.ownerOf(p.id) : ""; if (hw) hpOpen(hw === "me" ? "card" : "theirs:" + hw); play("tap"); return; }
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
function go(url){ keep(true); kept_ = true; if (S.net) S.net.leave(); rrgGo(url, true); }
/* out of the boat first, while my seat in the world still stands: after it the database takes no word from me, and an empty place at the wheel would look taken */
function ashore(){ try { if (S.water) S.water.W.boats.leave(); } catch(e){} }
function leave(){ play("leave"); keep(); kept_ = true; ashore(); if (S.net) S.net.leave(); if (/[?&]from=visit\b/.test(location.search)) return rrgGo("house.html", true);      // out of a friend's door: home is still my own
  if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) history.back(); else rrgGo("home.html", true); }

/* ── hands ── */
el.addEventListener("click", function(e){
  var hb = e.target.closest("[data-hp]"); if (hb){ var ha = hb.getAttribute("data-hp"); if (V) X.shut(function(){ hp(ha); }, true); return; }
  if (e.target.closest('[data-sq="trade"]') && S.trader){ X.shut(function(){ if (riding()) line(w("rideGd"), 4000); else if (S.trader.walk() === false) line(w("noway")); }, true); return; }
  if (e.target.closest(".gd-pin") && S.guide){ X.shut(function(){ if (riding()) line(w("rideGd"), 4000); else if (S.guide.walk() === false) line(w("noway")); }, true); return; }
  var b = e.target.closest("[data-sq]"), a = b && b.getAttribute("data-sq"), g = b && b.getAttribute("data-g"); if (!b || !V) return; if (a === "tree") return S.tree && S.tree.press(b.getAttribute("data-t"), b); if (a === "toTree") return X.shut(function(){ if (riding()) line(w("rideTo"), 4000); else if (S.tree) S.tree.go(); }, true); if (e.detail > 0) b.blur(); if (a === "back") return location.reload(); if (a === "setDown"){ overDraw(""); if (J) J.R.Z.down(); return; } if (a === "gfx"){ if (TPGL.gfx().pick !== g){ play("tap"); TPGL.setGfx(g); X.paint(); } var on = X.sheet.querySelector('[data-sq="gfx"][data-g="' + g + '"]'); if (on && e.detail === 0) on.focus(); return; } if (a === "see"){ if (TPSee.set(g)) play("tap"); X.paint(); return; } if (a === "ride"){ X.shut(function(){ callRide(g); }, true); return; } if (a === "spyDown") return spyDown(); if (a === "spyShot") return spyShot();
  if (a === "shut") return overDraw(""); if (a === "more"){ S.more = !S.more; return overDraw(open_); }
  if (a === "feelToo") return joinIn(g); if (a === "line"){ var i = +b.getAttribute("data-i"); X.shut(function(){ play("tap"); if (a === "line"){ if (F3) F3.end(ME); speak(ME, l(SAYS[i])); if (!V.G.doing(ME)) V.G.do(ME, "talk", RRG.serverNow()); if (S.net) S.net.act("say", RRG.serverNow(), i); } }, true); return; }
  if (a === "shore") X.shut(function(){ if (riding()) line(w("rideTo"), 4000); else if (V.walk(24, -51.6) === false) line(w("noway")); }, true); if (a === "photo") snap(); if (a === "save") save(false); if (a === "share") save(true); if (a === "house") X.shut(function(){ overDraw("at:" + g); }, true); if (a === "walk"){ overDraw(""); to(g); } if (a === "in") go(RRG.GAME_CARDS[g].url); if (a === "joinIn") go(RRG.GAME_CARDS[g].url + "?code=" + b.getAttribute("data-code")); if (a === "openIt"){ TPOpen.make(g); go(RRG.GAME_CARDS[g].url); } if (a === "shop") go("house.html#" + SHOPS[g]);
  var id = /^(who|block):/.test(open_) ? open_.slice(open_.indexOf(":") + 1) : "", q = S.people[id]; if (a === "fiveYes" && S.net) fiveYes(); if (a === "fiveNo"){ fiveFrom = ""; sheet(); } if (!q || !S.net) return;
  if (a === "five") five(id); if (a === "hello"){ V.G.near(id); overDraw(""); does("wave", id); speak(ME, l(SAYS[0])); setTimeout(function(){ if (S.net) S.net.act("say", RRG.serverNow(), 0); }, 400); } if (a === "add"){ b.disabled = true; RRG.sendFriendRequestByName(q.name).then(function(o){ asked[q.name] = o.msg; if (open_ === "who:" + id) overDraw(open_); }); }
  if (a === "block") overDraw("block:" + id); if (a === "blockYes"){ var nm = q.name; overDraw(""); RRG._db.ref("usernames/" + nm.toLowerCase()).once("value").then(function(v){ return RRG.block(v.val(), { name: nm }); }).then(function(o){ if (o.ok && S.net) S.net.hide(nm); line(o.msg); }).catch(function(){}); }
});
var stick_ = null, keys = {}, WAY = { KeyW: "u", KeyS: "d", KeyA: "l", KeyD: "r", ArrowUp: "u", ArrowDown: "d", ArrowLeft: "l", ArrowRight: "r" };
/* sprinting (sprint.js): Shift tapped or held, or the stick at its edge; over as soon as they stand, sit, fish, ride or look through the telescope */
var R = root.TPSprint({ changed: function(on){ $("sqStick").classList.toggle("fast", on); if (V) V.sprint(on); if (on && !sprinted) { sprinted = 1; try { localStorage.setItem("tp_sq_sprint", "1"); } catch(e){} } push(); } }), sprinted = 0; try { sprinted = +localStorage.getItem("tp_sq_sprint") || 0; } catch(e){}
function push(){ if (V && !V.spying && !riding() && !$("sqStick").classList.contains("held")) V.stick((keys.r ? 1 : 0) - (keys.l ? 1 : 0), (keys.u ? 1 : 0) - (keys.d ? 1 : 0), R.on); }
document.addEventListener("keydown", function(e){ if (!V || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.key === "Escape"){ if (V.spying) spyDown(); else if (open_ && open_ !== "out") overDraw(""); return; } if ((!riding() || upon()) && !V.spying && !open_) R.key(e, true); var k = WAY[e.code]; if (k && (!open_ || open_.indexOf("at:") === 0) && !(e.target.closest && e.target.closest("button") && /^Arrow/.test(e.code) && open_)){ keys[k] = 1; e.preventDefault(); } push(); });
document.addEventListener("keyup", function(e){ R.key(e, false); var k = WAY[e.code]; if (k) keys[k] = 0; push(); });
function still(){ keys = {}; R.stop(); push(); } root.addEventListener("blur", still); document.addEventListener("visibilitychange", function(){ if (document.hidden) still(); });
(function(){ var s = $("sqStick"), i = s.firstChild, id = null; function at(e){ s.classList.add("held"); var r = s.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46, far = Math.hypot(x, y), d = Math.max(1, far), fast = (!riding() || upon()) && R.stick(far); x /= d; y /= d; i.style.transform = "translate(" + x * 36 + "px," + y * 36 + "px)"; stick_ = [Math.abs(x) < .12 ? 0 : x, Math.abs(y) < .12 ? 0 : -y, fast ? true : null]; if (riding()) J.stick(x, -y); else if (V) V.stick(stick_[0], stick_[1], stick_[2]); }
  s.addEventListener("pointerdown", function(e){ id = e.pointerId; s.setPointerCapture(id); at(e); e.preventDefault(); }); s.addEventListener("pointermove", function(e){ if (e.pointerId === id) at(e); }); function off(e){ if (e.pointerId !== id) return; id = null; s.classList.remove("held"); R.stick(0); stick_ = null; i.style.transform = ""; if (J) J.stick(0, 0); if (V) V.stick(0, 0); } s.addEventListener("pointerup", off); s.addEventListener("pointercancel", off); })();

/* ── the page ── */
function all(){ renderShell(); if (!guard()) return; var n = who(); if (n) enter(); meet(); if (S.tree && S._u !== (RRG.user ? RRG.user.uid : "")){ S._u = RRG.user ? RRG.user.uid : ""; S.tree.changed(); } if (V && n && me && JSON.stringify(n) !== JSON.stringify(me)){ me = n; portraits(); V.G.dress(ME, n); if (S.net) S.net.dress({ a: n.avatarId, l: n.look ? JSON.stringify(n.look) : null }); } if (flat) paint(); }
document.addEventListener("tp-lang-change", function(){ RRG.applyI18n(document); document.title = "13 Pages — " + w("title"); paint(); });
root.addEventListener("pageshow", function(){ kept_ = false; }); document.addEventListener("visibilitychange", function(){ if (document.hidden) keep(); });
root.addEventListener("pagehide", function(){ keep(); kept_ = true; ashore(); if (S.net) S.net.leave(); });
root.addEventListener("pageshow", function(e){ if (e.persisted) location.reload(); });
renderShell(); RRG.applyI18n(document); paint(); if (S.ON && (rrgCachedIdentity() || guestComplete())) enter(); RRG.init(); RRG.onChange(all);
})(window);
