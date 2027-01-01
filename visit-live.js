/* visit-live.js — v2.692.0 · together in a garage
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "a way for users to see each other and interact with each other like a visit a friend", "tapping on them can issue starting an
   activity". Somebody knocks (door.js), the owner lets them in, and all of them stand in the same garage at the same moment: they walk, wave, dance, high
   five, take a photo, say one of the ready-made things (nobody types here), and go to a game together. Friends only; up to six.

   The room is the page's own (house.js or garage-visit.js), as in the look around view: this only takes over what moves in it and lays its own few buttons
   over it. What goes over the wire: together.js. The characters: together3d.js; where there is no 3D, together2d.js.

     TPVisitLive.page({ own, owner, h3, size, info, flat, back })     the page says what it is
     TPVisitLive.host(uids)     I open my garage and let these in          TPVisitLive.enter(code)      I go into the garage this page shows
     TPVisitLive.on()           is it open just now?                       TPVisitLive.panel(uid, name) what stands in a friend's panel: knock or wave */
(function(root){
"use strict";
var MOST = 6, MEET = 6, SAYS = [["Hello!", "안녕하세요!"], ["So good to see you!", "정말 반가워요!"], ["I love this garage!", "차고가 정말 멋져요!"], ["Thank you!", "고마워요!"], ["Well done!", "정말 잘했어요!"], ["Haha!", "하하하!"], ["Yes, let's!", "네, 좋아요!"], ["One more time!", "한 번 더요!"], ["Maybe later", "다음에 해요"], ["Peace be with you!", "평안하세요!"], ["I have to go now", "이제 가야 해요"], ["See you soon!", "또 만나요!"]];
var GAMES = ["showdown", "stamp", "impostor", "where", "origin"];
var W = {
  leave: ["Leave", "나가기"], shut: ["Close", "문 닫기"], garage: ["{name}'s garage", "{name}님의 차고"], mine: ["My garage", "내 차고"], here: ["{n} here", "{n}명 있어요"], you: ["You", "나"], invite: ["Invite friends", "친구 초대하기"],
  wave: ["Wave", "인사"], dance: ["Dance", "춤추기"], say: ["Say", "말하기"], photo: ["Photo", "사진"], play: ["Play", "함께하기"], stop: ["Stop", "그만"],
  five: ["High five", "하이파이브"], hello: ["Say hello", "인사말"], playWith: ["Play something together", "함께 할 것 고르기"], out: ["Show them out", "배웅하기"], isHome: ["This is their garage", "이 차고의 주인이에요"], isGuest: ["Visiting {name}", "{name}님 차고에 놀러 왔어요"], isMine: ["Visiting you", "내 차고에 놀러 왔어요"], look: ["See profile", "프로필 보기"],
  fiveAsk: ["{name} wants a high five!", "{name}님이 하이파이브하재요!"], fiveGo: ["High five!", "하이파이브!"], fiveSent: ["Waiting for {name}'s hand…", "{name}님의 손을 기다리는 중…"],
  pick: ["What shall we do together?", "무엇을 함께 할까요?"], pickP: ["Everybody here gets asked.", "여기 있는 모두에게 물어봐요."], pickAlone: ["You're alone here. Invite a friend first, or go ahead and play.", "지금은 혼자예요. 먼저 친구를 초대하거나 그냥 시작해도 돼요."],
  ask: ["{game} with {name}?", "{name}님과 {game}?"], askP: ["You'll both land in the same lobby.", "둘 다 같은 로비로 가요."], askN: ["You'll all land in the same lobby.", "모두 같은 로비로 가요."], go: ["Let's go!", "좋아요, 가요!"], no: ["Not now", "나중에"],
  asked: ["Asking the others…", "다른 친구들에게 물어보는 중…"], askedP: ["{game} opens as soon as everybody has answered.", "모두 대답하면 {game} 로비가 열려요."], start: ["Go now", "지금 가기"], cancel: ["Cancel", "취소"], opening: ["{name} is opening the lobby…", "{name}님이 로비를 여는 중…"], later: ["Not right now. Another time!", "지금은 어렵대요. 다음에 함께해요!"], wasOff: ["The lobby didn't open. Try again in a moment.", "로비가 열리지 않았어요. 잠시 뒤에 다시 해 보세요."],
  came: ["{name} came in", "{name}님이 들어왔어요"], left: ["{name} went home", "{name}님이 집에 갔어요"], lost: ["{name}'s line is gone", "{name}님의 연결이 끊어졌어요"], again: ["Connecting again…", "다시 연결하는 중…"], full: ["The garage is full: six friends fit in.", "차고가 꽉 찼어요. 여섯 명까지 들어와요."],
  endClosed: ["{name} closed the garage", "{name}님이 차고 문을 닫았어요"], endLost: ["{name}'s line is gone", "{name}님의 연결이 끊어졌어요"], endPut: ["The visit is over", "방문이 끝났어요"], endTab: ["You're in this garage on another page", "다른 페이지에서 이 차고에 있어요"], 
  outAsk: ["Go out together?", "같이 나갈까요?"], outAskP: ["{name} is off to {to}. You arrive side by side.", "{name}님이 {to} 나가요. 나란히 도착해요."], outShut: ["{name}'s garage closes then.", "그러면 {name}님의 차고 문이 닫혀요."], outStay: ["I'll stay", "여기 있을래요"], outYes: ["Yes, let's go!", "네, 같이 가요!"], outWait: ["Out you go in a moment…", "곧 함께 나가요…"], outWaitP: ["{name} is still asking the others.", "{name}님이 다른 친구들에게 물어보는 중이에요."], outAskedP: ["You go out as soon as everybody has answered.", "모두 대답하면 함께 나가요."],
  wentOut: ["{name} went out to {to}", "{name}님이 {to} 나갔어요"], endOut: ["{name} went out, and the garage is closed", "{name}님이 나가면서 차고 문을 닫았어요"],
  how: ["Tap the floor to walk there. Tap a friend to do something together.", "바닥을 누르면 그리로 걸어가요. 친구를 누르면 함께 할 수 있는 것이 나와요."], howKeys: ["Click the floor or use W A S D to walk. Click a friend to do something together.", "바닥을 클릭하거나 W A S D로 걸어요. 친구를 클릭하면 함께 할 수 있는 것이 나와요."],
  save: ["Save", "저장하기"], share: ["Share", "공유하기"], again2: ["Once more", "한 번 더 찍기"], photoOf: ["Our photo", "우리 사진"], photoAt: ["In {name}'s garage", "{name}님의 차고에서"], 
  knock: ["Knock on the door", "문 두드리기"], isIn: ["{name} is here right now", "{name}님이 지금 접속 중이에요"], knockP: ["Knock, and you can meet inside.", "문을 두드리면 안에서 만날 수 있어요."], knocking: ["Knocking on {name}'s door…", "{name}님의 문을 두드리는 중…"], knockingP: ["If the door opens, you go in by yourself.", "문이 열리면 저절로 들어가요."], enough: ["Stop knocking", "그만두기"], nobody: ["Nobody came to the door", "아무도 나오지 않았어요"], nobodyP: ["Wave, and {name} will know you were here.", "손을 흔들면 {name}님이 왔다 간 걸 알 수 있어요."], playing: ["{name} is in the middle of an activity", "{name}님은 지금 활동 중이에요"],
  shots: ["Photos", "사진"], shotNew: ["Take one together", "함께 한 장 찍기"], shotOld: ["Or step into one of yours together", "또는 내 사진 속으로 함께 들어가기"], shotInto: ["Step inside together", "함께 들어가 보기"], shotAlone: ["Step inside", "들어가 보기"],
  shotAsk: ["{name} opened a photo", "{name}님이 사진을 열었어요"], shotAskP: ["{place}, {day}. Step in and look around together?", "{place}, {day}. 함께 들어가 둘러볼까요?"], shotIn: ["Step in", "들어가기"], shotFlat: ["{place}, {day}. Your device shows photos as pictures, so you can't step in here.", "{place}, {day}. 이 기기에서는 사진이 그림으로만 보여서 들어갈 수 없어요."], shotGo: ["Going back to that moment…", "그 순간으로 돌아가는 중…"], shotBad: ["That photo didn't open. Please try again.", "사진이 열리지 않았어요. 다시 시도해 주세요."],
  memOut: ["Step out", "나가기"], memPlay: ["Play it", "재생"], memKeep: ["Keep it", "간직하기"], memAsked: ["Asked", "물어봤어요"], memWent: ["{name} stepped into a photo", "{name}님이 사진 속으로 들어갔어요"], memBack: ["{name} is back", "{name}님이 돌아왔어요"], memCame: ["{name} stepped in", "{name}님이 들어왔어요"], memLeft: ["{name} stepped out", "{name}님이 나갔어요"],
  keepQ: ["{name} would like to keep this photo", "{name}님이 이 사진을 간직하고 싶대요"], keepP: ["It goes to {name}'s own device, into Photos.", "{name}님 기기의 ‘사진’에 저장돼요."], keepYes: ["Yes, keep it", "네, 간직하세요"], keepWait: ["Asking {name}…", "{name}님에게 물어보는 중…"], keepGot: ["It's in your Photos now", "이제 내 사진에 있어요"], keepNo: ["{name} would rather keep this one to themselves", "{name}님이 이 사진은 혼자 간직하고 싶대요"], keepBad: ["This device couldn't keep the photo", "이 기기에 사진을 보관하지 못했어요"],
  bringP: ["Your photo opens as soon as a friend is here.", "친구가 들어오면 사진이 열려요."],
  asks: ["Who shall come over?", "누구를 초대할까요?"], none: ["No other friend is online right now.", "지금 접속한 다른 친구가 없어요."], sent: ["Invited", "초대했어요"], inviteOne: ["Invite", "초대하기"], close: ["Close", "닫기"], opened: ["Opening the door…", "문을 여는 중…"], notOpen: ["The door didn't open. Please try again.", "문이 열리지 않았어요. 다시 시도해 주세요."]
};
var P = null, L = null, knock = { uid: "", st: "" }, stopKnock = null;      // P: the page; L: the visit that goes on
var $ = function(s, at){ return (at || document).querySelector(s); }, VER = (/[?&]v=[\d.]+/.exec((document.currentScript || {}).src || "") || [""])[0], esc = function(x){ return escapeHTML(String(x == null ? "" : x)); };
function ko(){ return RRG.langPref() === "ko"; }
function l(p){ return p[ko() ? 1 : 0]; }
function w(k, p){ var s = l(W[k]); return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
/* the picture on a card that asks: an activity's cover, or the village */
function cover(g){ return g === "village" ? TPWayOut.PICTURE : RRG.gameCover(RRG.GAME_CARDS[g]); }
function known(g){ return g === "village" ? !!(window.TPWayOut && TPWayOut.on()) : !!RRG.GAME_CARDS[g]; }
function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
function play(k){ if (window.TPSfx) TPSfx.play(k); }
function gameName(g){ if (g === "village") return window.TPWayOut ? TPWayOut.name() : ""; var d = RRG.GAME_CARDS[g]; return g === "where" || g === "origin" ? (RRG.gameName(g === "where" ? "written" : "origin") || d.title) : RRG.gameName(g); }
function face(p){ return '<span class="vl-face">' + avatarHTML(p) + "</span>"; }
function btn(a, ic, words, cls){ return '<button type="button" data-vl="' + a + '"' + (cls ? ' class="' + cls + '"' : "") + ">" + (ic ? RRG.ic(ic) : "") + "<span>" + esc(words) + "</span></button>"; }

/* ── the visit begins ── */
function seat(){ var i = RRG.identity(), o = { name: String(i.name || "").slice(0, 40), avatarId: i.avatarId || DEFAULT_AVATAR_ID, joinedAt: RRG.serverNow() }; if (i.look) o.look = i.look; return o; }
async function host(uids){
  if (L) { ask(uids); return; } if (!P || !P.own) return; var me = RRG.user.uid, s = seat(), T = begin(me);
  try { var m = await TPTogether.make(RRG._db, me, s, { game: "visit" }); if (L !== T) return hushed(m.ref.remove()); T.code = m.code; T.ref = m.ref; TPDoor.mine(m.code); if (uids && uids.length) TPDoor.open(uids, m.code); await sit(T, s, true); }
  catch(e){ console.warn("visit", e); if (L === T){ finish(); RRG.toast(w("notOpen")); } }
}
async function enter(code){
  if (L || !P || P.own) return; var s = seat(), T = begin(P.owner); T.code = code; T.ref = RRG._db.ref("rooms/" + code);
  try { var r = (await T.ref.once("value")).val(), n = r && Object.keys(r.players || {}).filter(function(id){ return id !== RRG.user.uid; }).length; if (L !== T) return; if (!r || r.game !== "visit" || r.hostId !== P.owner) throw new Error("gone"); if (n >= MOST){ finish(); RRG.toast(w("full")); return; } await sit(T, s, false); }
  catch(e){ console.warn("visit", e); if (L === T){ finish(); RRG.toast(w("notOpen")); } }
}
function hushed(p){ if (p && p.catch) p.catch(function(){}); return p; }
function ask(uids){ if (L && L.code) TPDoor.open(uids, L.code); }

function begin(owner){
  var T = L = { owner: owner, me: RRG.user.uid, seats: {}, ways: {}, says: {}, tags: {}, wait: {}, card: "", G: null, N: null, off: [], at: performance.now() }, el = T.el = document.createElement("div");
  el.className = "vl"; el.setAttribute("role", "application"); el.innerHTML = '<div class="vl-door" aria-hidden="true"><p>' + esc(w("opened")) + '</p></div><div class="vl-tags" aria-hidden="true"></div><div class="vl-top"></div><p class="vl-line" role="status"></p><div class="vl-dock" role="toolbar" data-fades></div><div class="vl-over"></div><div class="vl-flash" aria-hidden="true"></div>';
  document.body.appendChild(el); document.documentElement.classList.add("vl-on"); inert(true); hands(T); knock = { uid: "", st: "" }; if (window.TPSfx) TPSfx.preload(["doorUp", "clap", "shutter", "walk", "walkOut"]); play("doorUp");
  try { history.pushState({ vl: 1 }, ""); T.pushed = true; } catch(e){} return T;
}
/* the room, measured, and everybody in it */
async function sit(T, s, own){
  var home = await stage(T); if (L !== T) return; T.home = home;
  T.N = TPTogether.join({ ref: T.ref, me: T.me, seat: s, make: own, host: own ? T.me : "", on: {
    in: function(id, p){ came(T, id, p); }, shot: function(s){ shotCame(T, s); }, seat: function(id, p, was){ if (!T.seats[id]) return; T.seats[id] = p; if (p.mem !== was.mem && id !== T.me) spaces(T, id, p, was); if (T.G && (p.avatarId !== was.avatarId || JSON.stringify(p.look) !== JSON.stringify(was.look))) T.G.dress(id, p); top(); },
    out: function(id, why){ went(T, id, why); }, way: function(id, m){ T.ways[id] = m; if (T.G) T.G.told(id, m); }, act: function(id, what, at, x){ acted(T, id, what, at, x); },
    go: function(g){ gone(T, g); }, away: function(id, since){ T.seats[id] && (T.seats[id].gone = since); }, line: function(up){ T.down = !up; line(up ? "" : w("again"), !up); }, end: function(why){ over(T, why); } } });
  await T.N.ready; if (L !== T) return T.N.leave(); paint();
}
async function stage(T){
  var h = null, t0 = performance.now(); while (L === T && !P.flat() && !(h = P.h3()) && performance.now() - t0 < 12000) await new Promise(function(r){ setTimeout(r, 120); });
  if (L !== T) return null;
  if (!h){ var M2 = await import("./together2d.js" + VER); if (L !== T) return null; T.G = M2.company({ el: T.el, picture: P.picture(), clock: RRG.serverNow, said: said(T), face: function(p){ return avatarHTML(p); }, calm: calm() }); T.flat = true; loop2(T); return null; }
  var got = await Promise.all([import("./walk3d.js" + VER), import("./together3d.js" + VER)]), st = h.stage(); if (L !== T || P.h3() !== h) return null; if (h.rest) h.rest(false); if (P.bare) await P.bare(); st = h.stage(); if (L !== T) return null;
  st.place(true, true); st.who.root.visible = false; var floor = got[0].survey(st.S, [st.who.root], 1.95, { ramp: st.room.out.ramp, wet: st.room.out.wet }), G = T.G = got[1].company({ S: st.S, C: st.C, R: st.R, floor: floor, lite: st.lite, calm: st.calm, clock: RRG.serverNow, said: said(T), stepped: steps, draw: st.draw, turn: function(){ return st.room.wide ? 1.2 : .52; } });
  st.C.fov = 34; T.h3 = h; T.st = st; T.t = 0; P.size({ l: 0, t: 0, r: 0, b: 0 });
  h.act(function(dt, now){ if (L !== T) return false; T.G.step(dt); st.things.update(dt, now); if (!st.calm) st.room.live(now); if (st.car.v) st.car.v.update({ dt: dt, t: now, v: 0, calm: st.calm }); tags(T); return true; });
  return [st.who.root.position.x, st.who.root.position.z];
}
function loop2(T){ var last = performance.now(); (function f(t){ if (L !== T) return; requestAnimationFrame(f); if (document.hidden) return; var dt = Math.min(.05, (t - last) / 1000 || .016); last = t; T.G.step(dt); tags(T); })(last); }
function said(T){ return function(m){ if (T.N) T.N.way(m); else T.first = m; }; }
var stepAt = 0; function steps(mine, v, out){ if (performance.now() - stepAt < 90) return; stepAt = performance.now(); if (window.TPSfx) TPSfx.play(out ? "walkOut" : "walk", { soft: !mine }); }

/* somebody sits down: into the room, at the place they said, or in at the door */
function hid(id){ return !!(RRG.blocked || {})[id]; }
/* somebody I blocked: out of my own garage, and in a friend's I don't see them; nobody is told why */
function blocks(){ var T = L; if (!T || !T.N) return; Object.keys(T.seats).forEach(function(id){ if (id === T.me || !hid(id)) return; if (T.owner === T.me) T.N.out(id); else if (id === T.owner) return leave(); if (L === T) went(T, id, "quiet"); }); }
function came(T, id, p){
  if (id !== T.me && hid(id)){ if (T.owner === T.me) T.N.out(id); return; }
  T.seats[id] = p; if (id !== T.me && (p.mem || "") !== memId(T)){ top(); return; } var me = id === T.me, G = T.G, old = performance.now() - T.at < 4000 || !T.open, z = T.flat ? 3.1 : 3.5, start = T.ways[id] ? null : id === T.owner ? [T.home ? T.home[0] : 0, T.home ? T.home[1] : 2.2, 0] : [2.3, z, -.6]; if (!G) return;
  G.add(id, { avatarId: p.avatarId, look: p.look, me: me, at: start || [0, 2.2, 0], way: T.ways[id], name: p.name }).then(function(o){
    if (L !== T || !o) return; if (T.ways[id]) G.told(id, T.ways[id]);
    if (me){ G.to(o.x, o.z, o.q); if (!T.open){ T.open = true; opened(T); } if (id !== T.owner) setTimeout(function(){ if (L === T && !T.moved){ G.near(T.owner); T.N.act("wave", RRG.serverNow() + 200, T.owner); G.do(T.me, "wave", RRG.serverNow() + 200, { to: T.owner }); } }, 900); }
    else if (T.withPhoto && !T.mem){ var q_ = T.withPhoto; T.withPhoto = ""; line(""); setTimeout(function(){ if (L === T) offer(T, q_); }, 1400); }
    else if (!old){ line(w("came", { name: p.name })); play("join"); }
    top();
  }).catch(function(e){ console.warn("visit", e); });
}
function went(T, id, why){ var p = T.seats[id]; delete T.seats[id]; delete T.ways[id]; if (T.G) T.G.leave(id); if (T.card === id) card(""); if (T.go && T.go.by === id && !T.going){ T.go = null; T.said = 0; } if (p && why !== "quiet") line(w(p.out ? "wentOut" : why === "lost" || p.gone ? "lost" : "left", { name: p.name, to: p.out && window.TPWayOut ? TPWayOut.to() : "" })); top(); goDraw(); }
/* The badge "Two or three gathered!" (vl_met, Matthew 18:20): somebody else stands in here with me, both lines up, for MEET seconds on end. Everybody's own
   page looks for itself, so whoever knocked and whoever let them in both get it. Asked once a second until it is had. */
function met(T){
  var one = T.open && !T.down && Object.keys(T.seats).some(function(id){ return id !== T.me && !T.seats[id].gone && T.G && T.G.place(id); }); T.met = one ? (T.met || 0) + 1 : 0;
  if (T.met >= MEET){ clearInterval(T.metI); RRG.unlockAchievement("vl_met"); }
}
/* after a while of walking about the buttons turn see-through (quiet.js); never while there is something to read or to answer */
function quiet(T){ if (!window.TPQuiet) return; var q = TPQuiet({ view: T.el, busy: function(){ return !!(T.open_ || $(".vl-ask", T.el) || $(".vl-count", T.el) || $(".vl-line.on", T.el)); } }); q.start(); T.off.push(q.stop); }
function opened(T){ if (!(RRG.achievements || {}).vl_met){ T.metI = setInterval(function(){ met(T); }, 1000); T.off.push(function(){ clearInterval(T.metI); }); } T.el.classList.add("open"); quiet(T); paint(); if (window.TPWayOut && !T.flat && T.G){ T.way = TPWayOut.watch({ id: home_, at: function(){ var me = L === T && T.steer && !T.mem && !T.go && !T.snapping && T.G && T.G.place(T.me); return me || null; }, ask: function(){ door(T); } }); T.off.push(T.way.stop); } var k = "tp_vl_how", n = 0; try { n = +localStorage.getItem(k) || 0; localStorage.setItem(k, n + 1); } catch(e){} if (n < 2) setTimeout(function(){ if (L === T) line(w(matchMedia("(pointer: coarse)").matches ? "how" : "howKeys"), false, 7000); }, 1200); }

/* ── what they do ── */
function acted(T, id, what, at, x){
  var G = T.G, p = T.seats[id]; if (!G || !p || id !== T.me && (p.mem || "") !== memId(T)) return; if (what === "again"){ if (T.mem && T.mem.X) T.mem.X.again(); return; }
  if (what === "say"){ var s = SAYS[+x]; if (s) speak(id, l(s)); return; }
  if (what === "ask"){ if (x.indexOf("five:") === 0 && x.slice(5) === T.me){ T.fiveFrom = id; T.fiveAt = at; sheet(); setTimeout(function(){ if (L === T && T.fiveFrom === id && T.fiveAt === at){ T.fiveFrom = ""; sheet(); } }, 9000); } return; }
  if (what === "five"){ if (T.seats[x]){ if (x === T.me){ T.fiveTo = ""; sheet(); } clap(at); G.do(id, "five", at, { to: x }); G.do(x, "five", at, { to: id }); } return; }
  if (what === "photo"){ if (!T.mem) photo(T, at, id, x); return; }
  if (what === "dance" && x === "off"){ G.stop(id); return; }
  G.do(id, what, at, { to: x });
}
function mineDoes(what, x, late){ var at = RRG.serverNow() + (late || 0), T = L; T.moved = true; T.N.act(what, at, x || ""); acted(T, T.me, what, at, x || ""); }
function clap(at){ setTimeout(function(){ if (L) play("clap"); }, Math.max(0, at - RRG.serverNow())); }
function speak(id, words){ var T = L; T.says[id] = { t: words, end: performance.now() + 4200 }; if (id !== T.me) play("chat"); var p = T.G && T.G.do(id, "talk", RRG.serverNow()); }
function wave(){ mineDoes("wave", nearest() || ""); play("tap"); }
function nearest(){ var a = L.G.place(L.me), b = "", d = 4; if (a) Object.keys(L.seats).forEach(function(id){ var q = id !== L.me && L.G.place(id), r = q ? Math.hypot(q.x - a.x, q.z - a.z) : 9; if (r < d){ d = r; b = id; } }); return b; }
function dance(){ if (L.G.doing(L.me) === "dance"){ L.N.act("dance", RRG.serverNow(), "off"); L.G.stop(L.me); } else mineDoes("dance"); dock(); }
/* a high five: one holds out a hand, the other takes it, and it claps when both stand close enough */
function five(id){ var T = L; T.fiveTo = id; T.steer = 0; T.N.act("ask", RRG.serverNow(), "five:" + id); T.G.near(id); card(""); sheet(); setTimeout(function(){ if (L === T && T.fiveTo === id){ T.fiveTo = ""; sheet(); } }, 9500); }
function fiveYes(){ var T = L, id = T.fiveFrom, go = T.G.beside(id); T.fiveFrom = ""; T.steer = 0; T.moved = true; sheet(); if (go === false) T.G.near(id); setTimeout(function(){ if (L === T && T.seats[id]) mineDoes("five", id, 800); }, (go === false ? .9 : go) * 1000 + 250); }

/* ── going to a game together ── */
function pickGame(g){
  var T = L, others = there(T); over_("");
  if (!others.length) return away_(g, false);
  T.go = { by: T.me, game: g, ts: RRG.serverNow(), yes: {} }; T.N.go({ name: T.seats[T.me].name, game: g }); goDraw(); clearTimeout(T.goT); T.goT = setTimeout(function(){ if (L !== T || !T.go || T.go.by !== T.me) return; var Y = T.go.yes || {}; if (Object.keys(Y).some(function(k){ return Y[k]; })) goNow(); else goOff("nobody"); }, 25000);
}
function gone(T, g){
  var was = T.go; T.go = g; if (!g){ if (was && was.by !== T.me && T.said === was.ts) T.said = 0; clearTimeout(T.goT); goDraw(); return; } if (g.by === T.me){ goDraw(); var o = Object.keys(T.seats).filter(function(id){ return id !== T.me && !T.seats[id].gone; }), Y = g.yes || {}; if (o.length && o.every(function(id){ return id in Y; }) && o.some(function(id){ return Y[id]; }) && !T.going) setTimeout(function(){ if (L === T && T.go) goNow(); }, 700); else if (o.length && o.every(function(id){ return Y[id] === false; })) setTimeout(function(){ if (L === T && T.go && T.go.ts === g.ts && !T.going) goOff("later"); }, 1100); return; }
  if (g.code && T.said === g.ts && /^[A-Z2-9]{6}$/.test(g.code)) return follow(T, g);
  if (!was || was.ts !== g.ts){ unasked(); play("bell"); } goDraw();
}
function goOff(why){ var T = L, out = T.go && T.go.game === "village"; clearTimeout(T.goT); T.go = null; T.N.go(null); sheet(); if (why && out && there(T).length) return door(T, true); if (why) line(w(why)); }
function goNow(){ var T = L; if (T.going) return; T.going = true; var Y = T.go && T.go.yes || {}, any = Object.keys(Y).some(function(k){ return Y[k]; }); away_(T.go.game, any); }
/* the activity's own page makes its lobby and lays the code here, for the others to follow (one-lobby.js, bring) */
function away_(g, together){
  if (g === "village") return outNow(L, together); var T = L, url = RRG.GAME_CARDS[g].url; back(T); if (!together){ if (T.go) hushed(T.N.go(null)); }
  if (together) try { sessionStorage.setItem("tp_bring", JSON.stringify({ room: T.code, game: g === "where" ? "written" : g, ts: Date.now() })); if (/^(showdown|stamp|impostor)$/.test(g)) sessionStorage.setItem("rrgCreateInvite", JSON.stringify({ game: g, friendUid: "", together: 1, ts: Date.now() })); } catch(e){}
  leaving(T, together); setTimeout(function(){ rrgGo(url, true); }, 60);
}
function follow(T, g){ if (T.going) return; T.going = true; if (g.game === "village") return outWith(T, g); back(T); leaving(T, false); setTimeout(function(){ var u = RRG.GAME_CARDS[g.game].url; rrgGo(u + "?code=" + g.code, true); }, 60); }
/* ── out of the door (way-out.js; the owner, 28 Dec 2026: "even if you're just visiting someone's place ... when you try to exit their place, it also
   triggers asking you to leave to the world", "Like as if you can go together") ── Whoever walks into the opening is asked: alone, or the others along.
   Who says yes to that arrives beside them; who doesn't stays. A no puts one a few steps back inside */
function unasked(){ var q = window.TPWayOut && TPWayOut.state().open; if (q) q.end(); }
function there(T){ return Object.keys(T.seats).filter(function(id){ return id !== T.me && !T.seats[id].gone; }); }
function home_(){ var i = P.info() || {}, a = avatarById(((L && L.seats[L.owner]) || i).avatarId || i.avatarId); return a ? a.id : DEFAULT_AVATAR_ID; }
function door(T, stayed){
  if (L !== T || T.going || T.go || T.mem || !window.TPWayOut || !TPWayOut.on()) return; over_(""); var o = there(T), me = T.G.place(T.me); if (T.G.push) T.G.push(0, 0); if (T.way) T.way.asked();
  TPWayOut.ask({ others: o.map(function(id){ return T.seats[id].name; }), mine: T.owner === T.me, stayed: stayed, along: function(){ if (L === T) pickGame("village"); }, go: function(){ if (L === T && !T.going){ T.going = true; outNow(T, false); } }, no: function(){ if (L === T && !T.flat && me && me.z < -1.1){ T.steer = 0; T.G.to.apply(T.G, TPWayOut.inside(home_(), me).concat(0)); } } });
}
/* I asked, and now we go: who comes along stands in the message itself, so that every page counts the same row */
function outNow(T, together){ var g = T.go; if (!together){ if (g) hushed(T.N.go(null)); return outside(T, null, T.owner === T.me); }
  var W0 = there(T).filter(function(id){ return g.yes[id]; }).sort(); T.N.go({ name: T.seats[T.me].name, game: "village", ts: g.ts, yes: g.yes, with: W0.join(","), code: "SQUARE" }); outside(T, [g.ts, 0], T.owner === T.me); }
/* I said yes. My place in the row: as the message has it, and whoever answered in the very last moment after them */
function outWith(T, g){ var L0 = String(g.with || "").split(","), i = L0.indexOf(T.me), all = [g.by].concat(L0); outside(T, [g.ts, Math.min(5, i < 0 ? L0.length + 1 : i + 1)], T.owner === T.me && there(T).every(function(id){ return all.indexOf(id) >= 0; })); }
function outside(T, with_, shut){
  T.going = true; T.N.set({ out: true }); if (T.way) T.way.stop(); T.N.leave(!!shut); if (T.owner === T.me) TPDoor.mine(""); document.documentElement.classList.add("vl-busy"); Object.keys(T.seats).forEach(function(id){ if (id !== T.me) TPDoor.known(id, true); });
  TPWayOut.go({ from: T.owner === T.me ? "house" : "visit", with: with_, back: T.pushed, at: T.st && !T.flat ? TPWayOut.seen(T.st.C, T.st.R.domElement, home_()) : null });
}
/* off to a game: the way back leads into this garage again */
function back(T, re){ try { sessionStorage.setItem("tp_vl_back", JSON.stringify({ own: T.owner === T.me, uid: T.owner, with: Object.keys(T.seats).filter(function(id){ return id !== T.me; }), at: Date.now(), re: !!re })); } catch(e){} Object.keys(T.seats).forEach(function(id){ if (id !== T.me) TPDoor.known(id, true); }); }
function leaving(T, stay){ if (!stay) T.N.leave(T.owner === T.me && !(T.go && T.go.by !== T.me)); document.documentElement.classList.add("vl-busy"); }

/* ── the photo: everybody lines up, three, two, one ── */
function photo(T, at, by, x){
  var G = T.G, ids = Object.keys(T.seats).filter(function(id){ return !T.seats[id].gone; }).sort(function(a, b){ return T.seats[a].joinedAt - T.seats[b].joinedAt || (a < b ? -1 : 1); }), c = String(x).split(",").map(function(q){ return +q / 100; }); if (!isFinite(c[0]) || !isFinite(c[1])) return;
  ids = ids.slice(Math.ceil(ids.length / 2)).reverse().concat(ids.slice(0, Math.ceil(ids.length / 2))); T.snap = at; T.steer = 0; card(""); over_(""); T.took = T.noted = ""; G.line(ids, c, at); var rec = null; if (!T.flat) roll(T, ids).then(function(R){ rec = R; if (L !== T || T.snap !== at) R.r.stop(); }, function(){}); T.el.classList.add("snap");
  [3, 2, 1].forEach(function(n){ setTimeout(function(){ if (L === T && T.snap === at){ count(n); play("tick"); } }, Math.max(0, at - RRG.serverNow() - n * 900)); });
  setTimeout(function(){ var tries = 0; (function now(){ if (L !== T || T.snap !== at) return; if (G.awake && !G.awake() && ++tries < 24) return void setTimeout(now, 25);      // nobody with half shut eyes
    count(0); var pic = G.snap ? G.snap(ids) : null; if (pic && rec) try { pic = rec.keep(at); } catch(e){ console.warn("photo", e); } if (rec) rec.r.stop(); T.el.classList.add("flash"); play("shutter"); setTimeout(function(){ T.el.classList.remove("flash", "snap"); G.shot(null); }, 900); if (pic) setTimeout(function(){ if (L === T) framed(T, pic); }, 700); })(); }, Math.max(0, at - RRG.serverNow()));
}
function count(n){ var e = $(".vl-count", L.el); if (e) e.remove(); if (n){ e = document.createElement("div"); e.className = "vl-count"; e.textContent = n; L.el.appendChild(e); } }
/* the last three seconds of everybody in the row, so that the photo is one to step back into (photo3d.js). Kept on each one's own device, under the same
   id, so that nobody ever has it twice */
function mark(s){ var a = 2166136261, b = 5381, o = ""; for (var i = 0; i < s.length; i++){ a = Math.imul(a ^ s.charCodeAt(i), 16777619) >>> 0; b = (Math.imul(b, 33) ^ s.charCodeAt(i)) >>> 0; } for (i = 0; i < 12; i++){ o += "abcdefghijklmnopqrstuvwxyz234567"[(i % 2 ? a : b) >>> 9 & 31]; a = Math.imul(a ^ b >>> 7, 16777619) >>> 0; b = Math.imul(b ^ a >>> 11, 1597334677) >>> 0; } return o; }
function roll(T, ids){ return Promise.all([TPGarage.photos(VER), import("./photo3d.js" + VER)]).then(function(k){
  var M = k[1], r = M.recorder(function(){ return ids.map(function(id){ var q = T.G.people.get(id), s = T.seats[id]; return q && s ? { w: q.w, a: s.avatarId, look: s.look || {}, name: s.name, me: id === T.me } : null; }).filter(Boolean); }); r.start();
  return { r: r, keep: function(at){
    var h = T.h3, C = T.st.C, W0 = T.el.clientWidth, H0 = T.el.clientHeight, q = Math.min(1.12, Math.max(.62, H0 / W0)), pw = Math.min(W0, H0 / q), ph = pw * q, part = { x: (W0 - pw) / 2, y: (H0 - ph) / 2, w: pw, h: ph, H: H0 }, t = r.take(), mid = 0; ids.forEach(function(id){ var p = T.G.place(id); if (p) mid += Math.hypot(C.position.x - p.x, C.position.z - p.z) / ids.length; });
    var s = h.stage().want, S = window.TPShellsCore, pk = Object.keys(S.PAINTS).filter(function(x){ return S.PAINTS[x] === s.paint; })[0] || "", a = avatarById((T.seats[T.owner] || P.info() || {}).avatarId), raw = Object.assign({ v: 1, id: mark(T.code + "|" + at), at: at }, M.garage(h, { of: a ? a.id : DEFAULT_AVATAR_ID, ride: s.ride || "car", paint: pk, room: S.sayRoom(s.home || []), badges: P.badges ? P.badges() : 0 }), { cam: M.camera(C, part, mid || 6), n: t.n, who: t.who }), pic = M.photo(h, part, T.st.lite ? 1200 : 1600, function(){ return ids.map(function(id){ var q = T.G.people.get(id); return q && q.w.root; }).filter(Boolean); });
    T.took = raw.id; TPCamera.keep(raw, t.names, pic).then(function(x){ if (L !== T || T.took !== raw.id) return; T.noted = x ? x.lasts : "no"; if (T.open_ === "photo") over_("photo"); }); return pic; } };
}); }
/* a white frame, whose garage, the day. Made on this device, sent nowhere */
function framed(T, pic){
  var c = document.createElement("canvas"), W0 = 1200, r = Math.min(1.12, Math.max(.62, pic.height / pic.width)), h = Math.round(W0 * r), M = 44, B = 150, x = c.getContext("2d"); c.width = W0 + M * 2; c.height = h + M + B;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); var k = Math.max(W0 / pic.width, h / pic.height), sw = W0 / k, sh = h / k; x.drawImage(pic, (pic.width - sw) / 2, (pic.height - sh) * .46, sw, sh, M, M, W0, h);
  x.fillStyle = "#101418"; x.font = "600 44px Lexend, 'Noto Sans KR', sans-serif"; x.textBaseline = "middle"; var o = T.seats[T.owner], y = M + h + B / 2 + 4; x.fillText(T.owner === T.me ? w("photoAt", { name: T.seats[T.me].name }) : w("photoAt", { name: o ? o.name : "" }), M + 4, y); x.fillStyle = "#5B6B7B"; x.font = "400 34px Lexend, 'Noto Sans KR', sans-serif"; x.textAlign = "right"; x.fillText("13 Pages · " + new Date(RRG.serverNow()).toLocaleDateString(ko() ? "ko" : "en", { year: "numeric", month: "short", day: "numeric" }), c.width - M - 4, y);
  c.toBlob(function(b){ if (L !== T || !b) return; T.photo = b; T.photoUrl && URL.revokeObjectURL(T.photoUrl); T.photoUrl = URL.createObjectURL(b); over_("photo"); }, "image/jpeg", .92);
}
function save(share){
  var T = L, name = "13 Pages " + new Date().toISOString().slice(0, 10) + ".jpg", f = new File([T.photo], name, { type: "image/jpeg" }); if (share && navigator.canShare && navigator.canShare({ files: [f] })){ navigator.share({ files: [f] }).catch(function(){}); return; }
  var a = document.createElement("a"); a.href = T.photoUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

/* ── into a photo together (photo-in.js; the owner, 28 Dec 2026: "so that your friend can live through that memory vicariously") ──
   Whoever opens one is in it at once, the others are asked. Who is in it has its id in their seat: only who is in the same place is seen there. */
function memId(T){ return T.mem ? T.mem.id : ""; }
function pictures(){ return TPGarage.photos(VER).then(function(){ return TPPhotos.list(); }).then(function(L){ return L.filter(function(o){ return !TPPhoto.flat(o.r); }); /* one steps into those together */ }).catch(function(){ return []; }); }
function shotsOpen(T){ if (T.flat){ snapNow(T); return; } if (T.open_ === "shots") return over_(""); pictures().then(function(A){ if (L !== T) return; if (!A.length){ snapNow(T); return; } T.album = A.slice(0, 24); (T.thumbs || []).forEach(function(u){ URL.revokeObjectURL(u); }); T.thumbs = T.album.map(function(o){ return URL.createObjectURL(o.small); }); over_("shots"); }); }
function snapNow(T){ over_(""); var q = T.G.place(T.me); if (q && !(T.snap > RRG.serverNow())) mineDoes("photo", Math.round(q.x * 100) + "," + Math.round(q.z * 100), 4200); }
function small(blob){ return createImageBitmap(blob).then(function(b){ var c = document.createElement("canvas"), k = 360 / Math.max(b.width, b.height); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .72); }).catch(function(){ return ""; }); }
/* mine, opened for everybody here: its recipe goes over the wire, never the names in it */
async function offer(T, id){
  over_(""); await TPGarage.photos(VER); var o = await TPPhotos.get(id); if (!o || L !== T || T.mem) return; var data = await TPPhoto.text(o.r); if (data.length > 30000) data = await TPPhoto.text(o.r, true); if (data.length > TPTogether.SHOT) return line(w("shotBad")); var pic = await small(o.small); if (L !== T) return;
  T.N.shot({ id: o.id, data: data, pic: pic }); stepIn(T, { id: o.id, by: T.me }, o.r, o.names);
}
function shotCame(T, s){
  var was = T.shot; T.shot = s; if (s && s.by !== T.me && (!was || was.ts !== s.ts)){ T.shotR = null; T.shotNo = 0; TPGarage.photos(VER).then(function(){ return TPPhoto.read(s.data); }).then(function(r){ if (L !== T || !T.shot || T.shot.ts !== s.ts || !r || r.id !== s.id) return; T.shotR = r; if (T.seats[s.by] && !T.mem) play("bell"); sheet(); }).catch(function(){}); }
  if (s && T.mem && T.mem.by === s.by && s.by !== T.me && T.mem.asked){ var k = s.keep[T.me]; if (k === true) kept(T); else if (k === false){ T.mem.asked = 0; T.mem.no = 1; line(w("keepNo", { name: (T.seats[s.by] || {}).name || "" })); } } dock(); sheet();
}
async function stepIn(T, s, r, names){
  if (T.mem || T.flat || !T.h3) return; var m = T.mem = { id: s.id, by: s.by, r: r, names: names || [] }; over_(""); sheet(); T.el.classList.add("in-mem"); line(w("shotGo"), true); T.moved = true; T.h3.rest(true); bare(T); paint();
  try {
    var x = await import("./photo-in.js" + VER), X = await x.enter({ at: T.el, recipe: r, me: T.me, clock: RRG.serverNow, said: function(q){ if (T.N) T.N.way(q); }, stepped: steps, calm: T.st.calm, lite: T.st.lite, still: function(){ return L === T && T.mem === m; }, drawn: function(){ if (L === T && T.mem === m) tags(T); }, walks: function(){ if (L === T && T.mem === m) paint(); } }); if (!X) return;
    m.X = X; T.homeG = T.G; T.G = X.G; X.shot.then(function(c){ m.pic = c; }); line(""); TPPhotos.get(m.id).catch(function(){ return null; }).then(function(o){ m.have = !!o; dock(); }); await X.come(T.me, Object.assign({ n: Object.keys(T.seats).sort().indexOf(T.me) }, T.seats[T.me])); if (L !== T || T.mem !== m) return;
    setTimeout(function(){ if (L === T && T.mem === m) T.N.set({ mem: m.id }); }, 380); spaces(T); paint();
  } catch(e){ console.warn("photo", e); if (L === T && T.mem === m){ stepOut(T); line(w("shotBad")); } }
}
function bare(T){ T.tags = {}; $(".vl-tags", T.el).innerHTML = ""; }
function stepOut(T){
  var m = T.mem; if (!m) return; T.mem = null; if (m.X){ T.G = T.homeG; m.X.end(); } T.el.classList.remove("in-mem"); bare(T); if (L !== T) return; T.h3.rest(false); line(""); over_(""); var g = T.G.me; if (g){ g.way = TPWay.stands(g.x, g.z, g.q, RRG.serverNow()); T.N.way(g.way); } setTimeout(function(){ if (L === T && !T.mem) T.N.set({ mem: null }); }, 380); spaces(T); paint();
}
/* who is in the place where I am, and who has gone somewhere else */
function spaces(T, id, p, was){
  if (id){ var here = (p.mem || "") === memId(T), then = (was.mem || "") === memId(T); if (here !== then) line(w(here ? T.mem ? "memCame" : "memBack" : T.mem ? "memLeft" : "memWent", { name: p.name })); sheet(); }
  if (!T.G || T.mem && !T.mem.X) return; Object.keys(T.seats).forEach(function(k){ if (k === T.me || hid(k)) return; var q = T.seats[k], want = (q.mem || "") === memId(T), has = T.G.has(k); if (!want && has) T.G.leave(k); if (!want || has) return; var i = { avatarId: q.avatarId, look: q.look, name: q.name, way: T.ways[k] };
    (T.mem ? T.mem.X.come(k, i) : T.G.add(k, Object.assign(i, { at: [2.3, 3.5, -.6] }))).then(function(){ if (L === T && T.G && T.ways[k]) T.G.told(k, T.ways[k]); }).catch(function(e){ console.warn("visit", e); }); }); top();
}
/* a friend may keep it when whoever it belongs to says yes: with a picture made anew here, and nobody's name but theirs */
function askKeep(T){ var m = T.mem; if (!m || m.by === T.me || m.asked || m.have !== false) return; m.asked = 1; T.N.keep(T.me, "ask"); line(w("keepWait", { name: (T.seats[m.by] || {}).name || "" })); dock(); setTimeout(function(){ if (L === T && T.mem === m && m.asked && !m.have){ m.asked = 0; dock(); } }, 40000); }
function kept(T){ var m = T.mem; if (!m || !m.pic || m.have) return; m.have = true; m.asked = 0; var r = JSON.parse(JSON.stringify(m.r)), by = (T.seats[m.by] || {}).name || "", n = r.who.map(function(q){ var y = q.me; delete q.me; return y ? by : ""; }); TPCamera.keep(r, n, m.pic).then(function(k){ if (L !== T) return; if (!k) m.have = false; line(w(k ? "keepGot" : "keepBad")); if (k) play("confirm"); dock(); }); dock(); }
/* from the album: "Bring a friend" (photos.js). The garage opens, and the photo with the first who comes in */
function brought(){ var id = ""; try { id = sessionStorage.getItem("tp_photo_with") || ""; sessionStorage.removeItem("tp_photo_with"); } catch(e){} return /^[a-z2-7]{12}$/.test(id) ? id : ""; }

/* ── the end ── */
function over(T, why){ if (L !== T || T.going) return; var o = T.seats[T.owner] || { name: P.info() ? P.info().name : "" }, mine = T.owner === T.me; finish(); if (why === "closed" && mine) return; RRG.toast(w(why === "closed" && o.out ? "endOut" : { closed: "endClosed", lost: "endLost", put: "endPut", tab: "endTab" }[why] || "endPut", { name: o.name })); }
function leave(){ var T = L; if (!T) return; if (T.N) T.N.leave(); else if (T.ref && T.owner === T.me) hushed(T.ref.remove()); play("leave"); finish(); }
function finish(){
  var T = L; if (!T) return; L = null; unasked(); if (T.mem){ stepOut(T); if (T.h3 && P.h3() === T.h3) T.h3.rest(false); } (T.thumbs || []).forEach(function(u){ URL.revokeObjectURL(u); }); if (T.owner === T.me) TPDoor.mine(""); clearTimeout(T.goT); T.off.forEach(function(f){ f(); }); if (T.G) T.G.end(); if (T.h3 && P.h3() === T.h3){ T.h3.act(null); T.st.who.root.visible = true; T.st.C.fov = 30; T.st.place(true); T.h3.react("hello"); } else if (T.st) T.st.who.root.visible = true;
  document.documentElement.classList.remove("vl-on", "vl-busy"); inert(false); T.el.classList.remove("open"); T.el.classList.add("bye"); setTimeout(function(){ T.el.remove(); }, 420); if (T.photoUrl) URL.revokeObjectURL(T.photoUrl); if (T.pushed){ T.pushed = false; history.back(); } P.size(); P.back(); TPDoor.paint(); RRG.inviteBannerSync();
}
/* what lies under it can't be reached with the Tab key either */
function inert(yes){ [".hs-side", ".hs-over", "#topbar", "#sidebar"].forEach(function(s){ var e = $(s); if (e) e.inert = yes; }); }

/* ── over the room ── */
function top(){
  if (!L) return; var T = L, mine = T.owner === T.me, n = Object.keys(T.seats).length, o = T.seats[T.owner] || P.info() || {}, h = btn("leave", "signout", w(mine ? "shut" : "leave"), "vl-pill vl-out") + '<p class="vl-pill vl-who"><span>' + esc(mine ? w("mine") : w("garage", { name: o.name || "" })) + '</span><b aria-label="' + esc(w("here", { n: n })) + '">' + RRG.ic(n > 1 ? "users" : "user") + n + "</b></p>" + (mine && n < MOST ? btn("invite", "userplus", w("invite"), "vl-pill vl-add") : "");
  if (T.mem){ var r = T.mem.r, here = Object.keys(T.seats).filter(function(id){ return id === T.me || T.seats[id].mem === T.mem.id; }).length; h = btn("memOut", "left", w("memOut"), "vl-pill vl-out") + '<p class="vl-pill vl-day"><span>' + esc(TPPhoto.called(r, ko()) + ", " + TPPhoto.when(r.at, ko(), true)) + "</span>" + (here > 1 ? "<b>" + RRG.ic("users") + here + "</b>" : "") + "</p>"; }
  var e = $(".vl-top", T.el); if (e._h !== h){ e._h = h; e.innerHTML = h; [].forEach.call(e.children, function(c){ c.dataset.fades = ""; }); }
}
function dock(){ if (!L) return; var on = L.G && L.G.doing(L.me) === "dance", h = btn("wave", "hand", w("wave")) + btn("dance", on ? "stop" : "music", w(on ? "stop" : "dance"), on ? "on" : "") + btn("say", "chat", w("say")) + (L.mem ? btn("memPlay", "play", w("memPlay")) + (L.mem.by !== L.me && L.mem.X && L.mem.have === false && !L.mem.no ? btn("memKeep", "heart", w(L.mem.asked ? "memAsked" : "memKeep"), "vl-play") : "") : btn("photo", "picture", w("photo")) + btn("play", "gamepad", w("play"), "vl-play")), e = $(".vl-dock", L.el); if (e._h !== h){ e._h = h; e.innerHTML = h; } }
function line(words, stay, ms){ if (!L) return; var e = $(".vl-line", L.el); clearTimeout(L.lineT); if (!words && L.down) return; e.textContent = words; e.classList.toggle("on", !!words); if (words && !stay) L.lineT = setTimeout(function(){ e.classList.remove("on"); }, ms || 3200); }
function paint(){ top(); dock(); goDraw(); if (L && L.open_) over_(L.open_); }
/* names over their heads, what they say above, in front of whoever stands behind */
function tags(T){
  var box = $(".vl-tags", T.el), w0 = T.el.clientWidth, h0 = T.el.clientHeight, seen = {}, now = performance.now();
  T.G.heads(w0, h0).forEach(function(q, i){
    var p = T.seats[q.id], t = T.tags[q.id]; if (!p) return; seen[q.id] = 1; if (!t){ t = T.tags[q.id] = document.createElement("div"); t.className = "vl-tag"; t.innerHTML = '<div class="vl-says" hidden></div><div class="vl-name"></div>'; box.appendChild(t); }
    var me = q.id === T.me, h = (q.id === T.owner ? RRG.ic("home") : "") + "<span>" + esc(me ? w("you") : p.name) + "</span>" + (p.gone ? RRG.ic("hourglass") : ""), nm = t.lastChild, s = T.says[q.id], b = t.firstChild; if (nm._h !== h){ nm._h = h; nm.innerHTML = h; nm.classList.toggle("me", me); }
    t.classList.toggle("away", !!p.gone); if (s && s.end < now){ delete T.says[q.id]; s = null; } if (s ? b.textContent !== s.t || b.hidden : !b.hidden){ b.hidden = !s; if (s){ b.textContent = s.t; b._tail = null; } t.classList.toggle("speaks", !!s); t.wide = 0; b._t = null; }
    var half = (t.wide = t.wide || t.offsetWidth) / 2 + 6, x = Math.max(half, Math.min(w0 - half, q.x)), y = Math.max(64 + t.offsetHeight, s ? TPTail.over(q.y, T.G.mouth(q.id, w0, h0)) : q.y); t.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-100%)"; if (s) TPTail.head(b, [x, y], [T.G.mouth(q.id, w0, h0)], w0); t.style.zIndex = i + 1; t.hidden = q.away;
  });
  if (T.mem && T.mem.X && T.mem.X.walking) T.mem.X.M.heads(w0, h0).forEach(function(q, i){ var id = "m" + i, t = T.tags[id], who = T.mem.r.who[i]; seen[id] = 1; if (!t){ t = T.tags[id] = document.createElement("div"); t.className = "vl-tag mem"; t.innerHTML = '<div class="vl-name">' + esc((T.mem.names[i] || (who.me ? (T.seats[T.mem.by] || {}).name : "") || TPPhoto.WHO[who.a][ko() ? 1 : 0]) + ", " + TPPhoto.when(T.mem.r.at, ko(), true)) + "</div>"; box.appendChild(t); } t.style.transform = "translate(" + q.x.toFixed(1) + "px," + Math.max(96, q.y).toFixed(1) + "px) translate(-50%,-100%)"; t.hidden = q.away; });
  Object.keys(T.tags).forEach(function(id){ if (!seen[id]){ T.tags[id].remove(); delete T.tags[id]; } });
  if (T.dancing !== (T.G.doing(T.me) === "dance")){ T.dancing = !T.dancing; dock(); }
}
/* a friend touched */
function card(id){ var T = L; if (!T) return; T.card = id && id !== T.me && T.seats[id] ? id : ""; over_(T.card ? "card" : ""); }
/* one thing at a time lies over the room: a card, the things to say, the covers, the photo, whom to invite */
function over_(what){
  var T = L; if (!T) return; T.open_ = what; var e = $(".vl-over", T.el), h = "", x = btn("shut", "x", "", "vl-shut").replace("<button", '<button aria-label="' + esc(w("close")) + '"');
  if (what === "card"){ var p = T.seats[T.card], own = T.seats[T.owner] || {}; if (!p) return over_("");
    h = '<div class="vl-card" role="dialog" aria-label="' + esc(p.name) + '">' + x + '<div class="vl-head">' + face(p) + "<div><h2>" + esc(p.name) + "</h2><p>" + esc(p.id === T.owner ? w("isHome") : T.owner === T.me ? w("isMine") : w("isGuest", { name: own.name || "" })) + '</p></div></div><div class="vl-two">' + btn("five", "hand", w("five")) + btn("say", "chat", w("hello")) + "</div>" + btn("play", "gamepad", w("playWith"), "primary wide") + (T.owner === T.me ? btn("out", "", w("out"), "vl-quiet") : "") + "</div>"; }
  if (what === "say") h = '<div class="vl-card vl-lines" role="dialog" aria-label="' + esc(w("say")) + '">' + x + "<h2>" + esc(w("say")) + '</h2><div class="vl-words">' + SAYS.map(function(s, i){ return '<button type="button" data-vl="line" data-i="' + i + '">' + esc(l(s)) + "</button>"; }).join("") + "</div></div>";
  if (what === "play"){ var n = Object.keys(T.seats).length; h = '<div class="vl-veil" data-vl="shut"></div><div class="vl-pick" role="dialog" aria-label="' + esc(w("pick")) + '">' + x + "<h2>" + esc(w("pick")) + "</h2><p>" + esc(w(n > 1 ? "pickP" : "pickAlone")) + '</p><div class="vl-games">' + GAMES.map(function(g){ return '<button type="button" data-vl="game" data-g="' + g + '"><img src="' + RRG.gameCover(RRG.GAME_CARDS[g]) + '" alt="" width="640" height="360"><span>' + esc(gameName(g)) + "</span></button>"; }).join("") + (known("village") ? '<button type="button" class="vl-way" data-vl="outside"><img src="' + cover("village") + '" alt="" width="640" height="360"><span>' + esc(gameName("village")) + "</span></button>" : "") + "</div></div>"; }
  if (what === "shots") h = '<div class="vl-card vl-shots" role="dialog" aria-label="' + esc(w("shots")) + '">' + x + '<h2 class="vl-h">' + esc(w("shots")) + "</h2>" + btn("again", "picture", w("shotNew"), "primary wide") + "<p>" + esc(w("shotOld")) + '</p><div class="vl-strip">' + T.album.map(function(o, i){ return '<button type="button" data-vl="shot" data-id="' + o.id + '" aria-label="' + esc(TPPhoto.called(o.r, ko()) + ", " + TPPhoto.when(o.at, ko(), true)) + '"><img src="' + T.thumbs[i] + '" alt=""><span>' + esc(TPPhoto.when(o.at, ko(), true)) + "</span></button>"; }).join("") + "</div></div>";
  if (what === "photo") h = '<div class="vl-veil" data-vl="shut"></div><div class="vl-pick vl-photo" role="dialog" aria-label="' + esc(w("photoOf")) + '">' + x + "<h2>" + esc(w("photoOf")) + '</h2><img src="' + T.photoUrl + '" alt="">' + (T.took && T.noted && T.noted !== "no" ? btn("shotMine", "cube", w(Object.keys(T.seats).length > 1 ? "shotInto" : "shotAlone"), "primary wide") : "") + '<div class="vl-two">' + btn("again", "repeat", w("again2")) + (navigator.canShare && T.photo && navigator.canShare({ files: [new File([T.photo], "a.jpg", { type: "image/jpeg" })] }) ? btn("share", "share", w("share")) : "") + btn("save", "download", w("save"), T.noted && T.noted !== "no" ? "" : "primary") + "</div>" + (T.noted ? TPCamera.note(T.noted) : "") + "</div>";
  if (what === "invite"){ var F = RRG.friendInfo || {}, L0 = Object.keys(RRG.friends || {}).filter(function(u){ return F[u] && !T.seats[u] && TPDoor.can(u) !== "away"; }); h = '<div class="vl-card" role="dialog" aria-label="' + esc(w("asks")) + '">' + x + '<h2 class="vl-h">' + esc(w("asks")) + "</h2>" + (L0.length ? '<div class="vl-list">' + L0.map(function(u){ return '<div class="vl-one">' + face(F[u]) + "<b>" + esc(F[u].name) + "</b>" + (T.wait[u] ? "<i>" + RRG.ic("check") + esc(w("sent")) + "</i>" : '<button type="button" data-vl="ask" data-u="' + esc(u) + '">' + esc(w("inviteOne")) + "</button>") + "</div>"; }).join("") + "</div>" : '<p class="vl-none">' + esc(w("none")) + "</p>") + "</div>"; }
  if (e._h === h) return; e._h = h; e.innerHTML = h; if (h && window.TPCosy) TPCosy.seal($(".vl-card", e)); e.classList.toggle("on", !!h); T.el.classList.toggle("over", !!h);
}
/* what is asked of me, or what I wait for, above the row: a high five, a game */
function goDraw(){ sheet(); }
function sheet(){
  var T = L; if (!T) return; var e = $(".vl-ask", T.el), g = T.go, h = "", me = T.me;
  if (g && g.by !== me && T.seats[g.by] && known(g.game)){ var n = Object.keys(T.seats).length, p = T.seats[g.by], out = g.game === "village";
    if (T.said === g.ts && out) h = '<div class="vl-head"><span class="vl-spin" aria-hidden="true"></span><div><h2>' + esc(w("outWait")) + "</h2>" + (n > 2 ? "<p>" + esc(w("outWaitP", { name: p.name })) + "</p>" : "") + '</div></div><div class="vl-two">' + btn("goNo", "", w("cancel")) + "</div>";
    else if (T.said !== -g.ts && out) h = '<img class="vl-cover" src="' + cover(g.game) + '" alt=""><div class="vl-head">' + face(p) + "<div><h2>" + esc(w("outAsk")) + "</h2><p>" + esc(w("outAskP", { name: p.name, to: TPWayOut.to() }) + (g.by === T.owner ? " " + w("outShut", { name: p.name }) : "")) + '</p></div></div><div class="vl-two">' + btn("goNo", "", w("outStay")) + btn("goYes", "", w("outYes"), "primary") + "</div>";
    else if (T.said === g.ts) h = '<div class="vl-head"><span class="vl-spin" aria-hidden="true"></span><div><h2>' + esc(w("opening", { name: p.name })) + "</h2><p>" + esc(gameName(g.game)) + '</p></div></div><div class="vl-two">' + btn("goNo", "", w("cancel")) + "</div>";
    else if (T.said !== -g.ts) h = '<img class="vl-cover" src="' + cover(g.game) + '" alt=""><div class="vl-head">' + face(p) + "<div><h2>" + esc(w("ask", { game: gameName(g.game).replace(/\?$/, ""), name: p.name })) + "</h2><p>" + esc(w(n > 2 ? "askN" : "askP")) + '</p></div></div><div class="vl-two">' + btn("goNo", "", w("no")) + btn("goYes", "", w("go"), "primary") + "</div>"; }
  else if (g && g.by === me && !T.going){ var Y = g.yes || {}, o = Object.keys(T.seats).filter(function(id){ return id !== me; }); h = '<div class="vl-head"><span class="vl-spin" aria-hidden="true"></span><div><h2>' + esc(w("asked")) + "</h2><p>" + esc(g.game === "village" ? w("outAskedP") : w("askedP", { game: gameName(g.game) })) + '</p></div></div><div class="vl-faces">' + o.map(function(id){ var y = Y[id]; return '<span class="' + (y === true ? "yes" : y === false ? "no" : "") + '">' + face(T.seats[id]) + (y === undefined ? "" : RRG.ic(y ? "check" : "x")) + "</span>"; }).join("") + '</div><div class="vl-two">' + btn("goOff", "", w("cancel")) + btn("goNow", "", w("start"), "primary") + "</div>"; }
  else if (T.shot && T.shot.by === me && T.mem && Object.keys(T.shot.keep).some(function(id){ return T.shot.keep[id] === "ask" && T.seats[id]; })){ var k = Object.keys(T.shot.keep).filter(function(id){ return T.shot.keep[id] === "ask" && T.seats[id]; })[0], kp = T.seats[k], kb = function(a, words, cls){ return btn(a, "", w(words), cls).replace("<button", '<button data-id="' + esc(k) + '"'); }; h = '<div class="vl-head">' + face(kp) + "<div><h2>" + esc(w("keepQ", { name: kp.name })) + "</h2><p>" + esc(w("keepP", { name: kp.name })) + '</p></div></div><div class="vl-two">' + kb("keepNo", "no") + kb("keepYes", "keepYes", "primary") + "</div>"; }
  else if (T.shot && T.shotR && !T.mem && T.shot.by !== me && T.shotNo !== T.shot.ts && T.seats[T.shot.by] && T.seats[T.shot.by].mem === T.shot.id){ var sp = T.seats[T.shot.by], v = { place: TPPhoto.called(T.shotR, ko()), day: TPPhoto.when(T.shotR.at, ko(), true) }; h = (T.shot.pic ? '<img class="vl-cover vl-old" src="' + T.shot.pic + '" alt="">' : "") + '<div class="vl-head">' + face(sp) + "<div><h2>" + esc(w("shotAsk", { name: sp.name })) + "</h2><p>" + esc(w(T.flat ? "shotFlat" : "shotAskP", v)) + '</p></div></div><div class="vl-two">' + btn("shotNo", "", w(T.flat ? "close" : "no")) + (T.flat ? "" : btn("shotYes", "", w("shotIn"), "primary")) + "</div>"; }
  else if (T.fiveFrom && T.seats[T.fiveFrom]) h = '<div class="vl-head">' + face(T.seats[T.fiveFrom]) + "<div><h2>" + esc(w("fiveAsk", { name: T.seats[T.fiveFrom].name })) + '</h2></div></div><div class="vl-two">' + btn("fiveNo", "", w("no")) + btn("fiveYes", "hand", w("fiveGo"), "primary") + "</div>";
  else if (T.fiveTo && T.seats[T.fiveTo]) h = '<div class="vl-head"><span class="vl-spin" aria-hidden="true"></span><div><h2>' + esc(w("fiveSent", { name: T.seats[T.fiveTo].name })) + "</h2></div></div>";
  if (!h){ if (e) e.remove(); return; } if (!e){ e = document.createElement("div"); e.className = "vl-ask in"; e.setAttribute("role", "alertdialog"); T.el.appendChild(e); requestAnimationFrame(function(){ e.classList.add("on"); }); } if (e._h !== h){ e._h = h; e.innerHTML = h; }
}

/* ── hands: a tap walks or touches somebody, a drag turns the view, two fingers come closer; keys walk ── */
function hands(T){
  var el = T.el, F = new Map(), was = 0, down = null, keys = {}, WAY = { KeyW: "u", KeyS: "d", KeyA: "l", KeyD: "r", ArrowUp: "u", ArrowDown: "d", ArrowLeft: "l", ArrowRight: "r" };
  function on(at, n, f, o){ at.addEventListener(n, f, o); T.off.push(function(){ at.removeEventListener(n, f, o); }); }
  function bare(e){ return e.target === el || e.target.classList.contains("vl-tags"); }
  var fast = window.TPSprint({ changed: function(){ push(); } }), fastI = setInterval(function(){ var m = T.G && T.G.me; if (m){ var ps = T.G.pushed; fast.moving(ps == null ? m.going : ps); } }, 200); T.off.push(function(){ clearInterval(fastI); });      // Shift, tapped or held (sprint.js)
  function push(){ if (keys.u || keys.d || keys.l || keys.r) T.steer = 1; if (T.G) T.G.push((keys.r ? 1 : 0) - (keys.l ? 1 : 0), (keys.u ? 1 : 0) - (keys.d ? 1 : 0), fast.on); if (keys.u || keys.d || keys.l || keys.r) fast.moving(true); if (keys.u || keys.d || keys.l || keys.r) T.moved = true; }
  function hit(e){ var b = el.getBoundingClientRect(); return T.G.tapAt((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); }
  on(el, "pointerdown", function(e){ if (!bare(e) || !T.G) return; F.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch(x){} down = F.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; if (F.size === 2) was = gap(); });
  function gap(){ var a = [].concat(Array.from(F.values())); return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); }
  on(el, "pointermove", function(e){ if (!T.G) return; var p = F.get(e.pointerId); if (!p){ if (e.pointerType === "mouse" && bare(e)){ var h = hit(e); el.style.cursor = h && h.id && h.id !== T.me ? "pointer" : ""; } return; } var dx = e.clientX - p[0], dy = e.clientY - p[1]; F.set(e.pointerId, [e.clientX, e.clientY]); if (F.size === 2){ var g = gap(); T.G.zoom(was / Math.max(1, g)); was = g; return; } if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.drag = true; if (down && down.drag) T.G.turn(-dx * .006, dy * .004); });
  function up(e){ if (!F.delete(e.pointerId) || !down) return; var d = down; down = null; if (e.type !== "pointerup" || d.drag || performance.now() - d.t > 700 || !T.G || !T.N) return; if (T.open_){ over_(""); return; } var h = hit(e); if (!h) return; T.moved = true; if (h.id && h.id !== T.me){ card(h.id); play("tap"); } else if (h.id) wave(); else if (T.G.to(h.x, h.z) !== false){ T.steer = 1; ring(e.clientX, e.clientY); } }
  on(el, "pointerup", up); on(el, "pointercancel", up); on(el, "wheel", function(e){ if (T.G && bare(e)){ e.preventDefault(); T.G.zoom(Math.exp(e.deltaY * .0012)); } }, { passive: false }); on(el, "contextmenu", function(e){ e.preventDefault(); });
  function ring(x, y){ var r = document.createElement("i"), b = el.getBoundingClientRect(); r.className = "vl-ring"; r.style.left = x - b.left + "px"; r.style.top = y - b.top + "px"; el.appendChild(r); setTimeout(function(){ r.remove(); }, 600); }
  on(document, "keydown", function(e){ if (L !== T || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.key === "Escape"){ if (T.open_) over_(""); e.stopPropagation(); return; } var k = WAY[e.code]; if (!T.open_) fast.key(e, true); if (k && !T.open_){ keys[k] = 1; e.preventDefault(); } push(); }, true);
  on(document, "keyup", function(e){ fast.key(e, false); var k = WAY[e.code]; if (k) keys[k] = 0; push(); }, true); on(window, "blur", function(){ keys = {}; fast.stop(); push(); });
  on(window, "popstate", function(){ if (L !== T) return; if (T.mem){ stepOut(T); try { history.pushState({ vl: 1 }, ""); } catch(e){} return; } T.pushed = false; leave(); }); on(window, "resize", function(){ P.size({ l: 0, t: 0, r: 0, b: 0 }); });
  on(window, "pagehide", function(){ if (L === T && !T.going && T.N){ back(T, true); T.N.leave(); } });      // closed or left: the others see it at once, not after the line has been missed
  on(window, "pageshow", function(e){ if (e.persisted && L === T) location.reload(); });
  on(document, "visibilitychange", function(){ if (document.hidden){ keys = {}; push(); } });
  on(el, "click", function(e){
    var b = e.target.closest && e.target.closest("[data-vl]"), a = b && b.getAttribute("data-vl"); if (!b || L !== T) return;
    if (a === "leave") return leave(); if (a === "shut") return over_(""); if (!T.N) return;
    if (a === "wave"){ over_(""); wave(); } if (a === "dance"){ over_(""); dance(); } if (a === "say") over_(T.open_ === "say" ? "" : "say"); if (a === "line"){ over_(""); mineDoes("say", b.getAttribute("data-i")); } if (a === "photo") shotsOpen(T); if (a === "again") snapNow(T); if (a === "shot") offer(T, b.getAttribute("data-id")); if (a === "shotMine") offer(T, T.took); if (a === "shotNo"){ T.shotNo = T.shot.ts; T.N.along(false); sheet(); } if (a === "shotYes"){ T.N.along(true); stepIn(T, T.shot, T.shotR); }
    if (a === "memOut"){ play("tap"); stepOut(T); return; } if (a === "memPlay" && T.mem && T.mem.X){ T.mem.X.again(); T.N.act("again", RRG.serverNow()); } if (a === "memKeep") askKeep(T); if (a === "keepYes" || a === "keepNo"){ var kid = b.getAttribute("data-id"); T.N.keep(kid, a === "keepYes"); if (T.shot) T.shot.keep[kid] = a === "keepYes"; if (a === "keepYes") play("confirm"); sheet(); }
    if (a === "play") over_(T.open_ === "play" ? "" : "play"); if (a === "game") pickGame(b.getAttribute("data-g")); if (a === "outside") door(T); if (a === "five") five(T.card); if (a === "out"){ var id = T.card; over_(""); T.N.out(id); } if (a === "invite") over_(T.open_ === "invite" ? "" : "invite"); if (a === "ask"){ var u = b.getAttribute("data-u"); T.wait[u] = 1; ask([u]); over_("invite"); play("confirm"); }
    if (a === "fiveYes") fiveYes(); if (a === "fiveNo"){ T.fiveFrom = ""; sheet(); } if (a === "goYes"){ if (!T.go) return sheet(); var out = T.go.game === "village"; T.said = T.go.ts; T.N.yes(); sheet(); play("confirm"); clearTimeout(T.goT); T.goT = setTimeout(function(){ if (L === T && T.said && !T.going){ T.said = 0; T.go = null; sheet(); line(w(out ? "notOpen" : "wasOff")); } }, 70000); } if (a === "goNo"){ if (T.go) T.said = -T.go.ts; T.N.no(); clearTimeout(T.goT); sheet(); }
    if (a === "goOff") goOff(); if (a === "goNow") goNow(); if (a === "save") save(false); if (a === "share") save(true);
  });
}

/* ── a friend's panel, before one is inside ── */
function panel(uid, name){
  if (!P || !TPDoor.ON || L) return null; var c = TPDoor.can(uid);
  if (knock.uid === uid && knock.st === "on") return { h: '<div class="vs-door is-on"><i class="vs-hand">' + RRG.ic("hand") + "</i><div><b>" + esc(w("knocking", { name: name })) + "</b><span>" + esc(w("knockingP")) + "</span></div></div>", b: '<button type="button" data-vs="unknock">' + esc(w("enough")) + "</button>", only: true };
  if (knock.uid === uid && knock.st === "nobody") return { h: '<div class="vs-door"><div><b>' + esc(w("nobody")) + "</b><span>" + esc(w("nobodyP", { name: name })) + "</span></div></div>", b: "" };
  if (c === "playing") return { h: '<div class="vs-door"><div><b>' + esc(w("playing", { name: name })) + "</b></div></div>", b: "" };
  if (c === "knock") return { h: '<div class="vs-door is-in"><div><b>' + esc(w("isIn", { name: name })) + "</b><span>" + esc(w("knockP")) + "</span></div></div>", b: '<button type="button" class="primary" data-vs="knock">' + esc(w("knock")) + "</button>", first: true };
  return null;
}
function knockNow(uid, again){
  if (L || !P || P.own) return; knock = { uid: uid, st: "on" }; play("knock"); var t = setInterval(function(){ if (knock.uid === uid && knock.st === "on" && !document.hidden) play("knock"); else clearInterval(t); }, 6000);
  stopKnock = TPDoor.knock(uid, function(what, code){ if (what === "in"){ knock = { uid: "", st: "" }; enter(code); } else { knock = { uid: uid, st: "nobody" }; } P.paint(); }); P.paint();
}
function unknock(){ if (stopKnock) stopKnock(); stopKnock = null; knock = { uid: "", st: "" }; P.paint(); }

/* ── the page is ready ── */
function page(o){
  P = o; if (!TPDoor.ON) return; RRG.onChange(blocks);
  TPDoor.page(function(what, n, pressed){ if (what === "let" && P.own){ if (L){ if (!pressed && !TPDoor.known(n.fromUid)) return false; if (Object.keys(L.seats).length >= MOST){ line(w("full")); return true; } ask([n.fromUid]); return true; } if (pressed || TPDoor.known(n.fromUid)){ host([n.fromUid]); return true; } return false; }
    if (what === "come" && !P.own && n.fromUid === P.owner && !L && knock.uid !== n.fromUid && TPDoor.known(n.fromUid)){ enter(n.code); return true; } return false; });
  var m = TPDoor.meant(), b = null; try { b = JSON.parse(sessionStorage.getItem("tp_vl_back") || "null"); sessionStorage.removeItem("tp_vl_back"); if (b && b.re && (performance.getEntriesByType("navigation")[0] || {}).type !== "reload") b = null; } catch(e){}      // re: the page was closed in the middle; only a refresh takes it up again
  var ph = P.own ? brought() : "";
  if (ph) host([]).then(function(){ if (!L) return; L.withPhoto = ph; line(w("bringP"), true); over_("invite"); });
  else if (m && m.let && P.own) host(m.let); else if (m && m.code && !P.own && m.of === P.owner) enter(m.code);
  else if (b && b.re && P.own && b.with.length && Date.now() - b.at < 60000) host(b.with);      // I refreshed my page: open again, and whoever was with me comes in again by themselves
  else if (b && Date.now() - b.at < 3 * 3600e3 && !P.own && b.uid === P.owner && TPDoor.can(P.owner) === "knock") knockNow(P.owner);      // back from the game: in again, as soon as they are at home
}
document.addEventListener("tp-lang-change", function(){ if (L) paint(); });
root.TPVisitLive = { page: page, host: host, enter: enter, leave: leave, on: function(){ return !!L; }, panel: panel, knock: knockNow, unknock: unknock, state: function(){ return L; }, SAYS: SAYS };
})(window);
