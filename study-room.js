/* study-room.js · friends study together, in one room
   ─────────────────────────────────────────────────────────────────
   The owner, 23 Dec 2026: friends study Origin together, "seeing each other's
   cursors". 25 Dec: "you should be able to have a host and co-host. No matter what
   game it is", "Or study activity"; people "visible to each other". 27 Dec: "allow to
   toggle seeing friend cursors (it also hides them from friends if disabled)", and
   the same room for "What's that verse again?", "up to 10 as well"; 28 Dec: "sometimes have department games with 20+
   people", so that one holds 30 (the table in leave-seat.js).

   One room for everything people study together. It is the games' own kind of room
   (rooms/CODE, the same rules, no change to them), so what the games have holds here
   too: one lobby at a time (one-lobby.js), a host who leaves hands over, one page a
   seat and signing out (leave-seat.js), Host menu (host-menu.js), a room nobody is
   active in closes after 15 minutes (still-here.js), pointers (live.js), invites and
   the bell. There is no round: the room stays in its lobby, and everybody studies.

     rooms/CODE = { game, hostId, status: "lobby", round: 1, createdAt, quiet, closing,
                    players: { ID: { name, avatarId, look, isHost, isCoHost, online, …,
                               at: where they are, nc: true = their pointer is off } },
                    put: { ID: true } who the host took out, play: the activity's own }

   A friend can never touch what somebody has learned: a page writes its own progress
   from its own presses only, and nothing that comes from a room is saved.

   What goes over the wire: each person takes one of the 100 places while they are in a
   room; a pointer is sent at most every 0.8 to 2.7 seconds (live.js), where somebody
   is at most every 4 seconds. Each part of the room is listened to by itself.

     TPStudy.setup({ game, at(), where(at), go(at, player), seat(), make(), changed(room, was),
                     inRoom(room, first), out(), zone(room), spotOf(el, x, y), find(key, id), spots })
     TPStudy.open(button)  the window      TPStudy.join(code, byLink)      TPStudy.back()  after a refresh
     setup also takes share: { on(), set(on), leads() } where a room can share one page (Origin: study-share.js)
     TPStudy.room() .me() .code() .isHost() .manages() .ref() .now() .write(updates) .moved()
   Checked by tests/check-v2-study-room.js and tests/study.mjs. */
(function(root){
"use strict";
var CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", GRACE_MS = 60000, LOOK_MS = 15000, AT_MS = 4000, SAY_MS = 5000;
function which(){ return page.game === "origin" ? "origin" : "where"; }
function most(){ return TPSeat.ROOMS[which()].most; }   // how many a room holds: the table in leave-seat.js
var KEYS = ["hostId", "status", "round", "game", "createdAt", "closing", "closeReason", "quiet", "players", "put", "play", "teams", "teamsN", "open"];
var HUB = typeof RRG !== "undefined";   // Origin loads no app-common.js and hands over what is needed (window.TPOrigin)
var W = {
  "st.title": ["Study together", "함께 공부하기"],
  "st.lead": ["Study together and see where everyone is.", "함께 공부하면서 서로 어디를 보는지 알 수 있어요."],
  "st.leadPlain": ["Study together, each on your own device.", "각자 자기 기기에서 함께 공부해요."],
  "st.start": ["Start a room", "방 만들기"],
  "st.code": ["Or join a friend with their code", "친구에게 받은 코드로 참가하기"],
  "st.join": ["Join", "참가하기"],
  "st.who": ["First, who are you?", "먼저 이름과 캐릭터를 정해 주세요"],
  "st.whoP": ["Your friends see this name and character.", "친구들에게 이 이름과 캐릭터가 보여요."],
  "st.name": ["Your name", "이름"],
  "st.pick": ["Your character", "캐릭터"],
  "st.next": ["Go on", "계속하기"],
  "st.creating": ["Creating your room…", "방을 만드는 중…"],
  "st.joining": ["Joining the room…", "방에 들어가는 중…"],
  "st.leaving": ["Leaving the room…", "방에서 나가는 중…"],
  "st.room": ["Room code", "방 코드"],
  "st.share": ["Share the link", "링크 보내기"],
  "st.copied": ["Link copied", "링크를 복사했어요"],
  "st.invite": ["Invite friends", "친구 초대하기"],
  "st.inviteP": ["They get the invite in their bell.", "친구의 알림 종에 초대가 떠요."],
  "st.inviteBtn": ["Invite", "초대하기"],
  "st.invited": ["Invited", "초대했어요"],
  "st.inHere": ["Here already", "이미 여기 있어요"],
  "st.noFriends": ["You have no friends here yet. Share the link instead.", "아직 친구가 없어요. 링크를 보내 주세요."],
  "st.cur": ["Friends' cursors", "친구들의 커서"],
  "st.curP": ["Turn this off and they can't see yours either.", "끄면 친구들도 내 커서를 볼 수 없어요."],
  "st.curOff": ["Cursors are off. Your friends don't see yours either.", "커서를 껐어요. 친구들도 내 커서를 볼 수 없어요."],
  "st.curOn": ["Cursors are on. You and your friends see each other's.", "커서를 켰어요. 친구들과 서로 커서를 볼 수 있어요."],
  "st.page": ["One shared page", "함께 보는 페이지"],
  "st.pageP": ["You turn the page for everyone. A word one friend opens is open for all.", "내가 모두를 위해 페이지를 넘겨요. 한 친구가 연 단어는 모두에게 열려요."],
  "st.pageWaits": ["Your own page waits for you.", "내 페이지는 그대로 기다리고 있어요."],
  "st.pageOn": ["Everyone shares one page now.", "이제 모두 한 페이지를 함께 봐요."],
  "st.pageOnMine": ["Everyone shares one page now, and you turn it.", "이제 모두 한 페이지를 함께 보고, 내가 넘겨요."],
  "st.pageOff": ["Everyone is back on their own page.", "모두 다시 자기 페이지로 돌아왔어요."],
  "st.pageTurns": ["{name} turns the page for everyone.", "페이지는 {name}님이 모두를 위해 넘겨요."],
  "st.pageSets": ["{name} chooses this for everyone.", "이건 {name}님이 모두를 위해 정해요."],
  "st.pageLater": ["{name} turned the page. You follow once you finish typing.", "{name}님이 페이지를 넘겼어요. 입력을 마치면 따라가요."],
  "st.pageOnLater": ["{name} started one shared page. You follow once you finish typing.", "{name}님이 페이지를 함께 보기 시작했어요. 입력을 마치면 따라가요."],
  "st.leadLost": ["{name} lost the connection. Someone else can turn the page in a moment.", "{name}님의 연결이 끊겼어요. 잠시 뒤에 다른 사람이 페이지를 넘길 수 있어요."],
  "st.noLine": ["The connection is gone. You can turn the page once it's back.", "연결이 끊겼어요. 다시 연결되면 페이지를 넘길 수 있어요."],
  "st.leads": ["{name} leads", "{name}님이 이끌어요"],
  "st.leadsN": ["{name} and {n} more lead", "{name}님 외 {n}명이 이끌어요"],
  "st.youLead": ["You lead", "내가 이끌어요"],
  "st.youLeadN": ["You and {n} more lead", "나와 {n}명이 함께 이끌어요"],
  "st.people": ["Here together", "함께 있는 사람"],
  "st.you": ["You", "나"],
  "st.hidden": ["cursor off", "커서 꺼짐"],
  "st.away": ["away", "자리 비움"],
  "st.lost": ["connecting again", "다시 연결하는 중"],
  "st.goTo": ["Go to {name}", "{name}님에게 가기"],
  "st.outside": ["{name} is in a chapter your level doesn't cover. Pick another level to go there.", "{name}님은 지금 레벨에 없는 장에 있어요. 다른 레벨을 고르면 갈 수 있어요."],
  "st.takeOut": ["Take {name} out", "{name}님 내보내기"],
  "st.takeOutQ": ["Take {name} out of the room?", "{name}님을 방에서 내보낼까요?"],
  "st.takeOutP": ["They can't come back into this room.", "이 방에는 다시 들어올 수 없어요."],
  "st.takeOutYes": ["Take out", "내보내기"],
  "st.wasOut": ["The host took you out of the room.", "호스트가 방에서 내보냈어요."],
  "st.alone": ["Only you so far. Share the link and your friends can come in.", "아직 혼자예요. 링크를 보내면 친구들이 들어올 수 있어요."],
  "st.here": ["You're studying with {name}.", "{name}님과 함께 공부해요."],
  "st.hereN": ["You're studying with {name} and {n} more.", "{name}님 외 {n}명과 함께 공부해요."],
  "st.dock": ["Study together, room {code}, {n} here", "함께 공부하기, {code} 방, {n}명"],
  "st.full": ["That room is full. It has {n} people already.", "그 방은 가득 찼어요. 이미 {n}명이 있어요."],
  "st.again": ["Try again", "다시 시도하기"],
  "sd.connecting": ["Connecting…", "연결하는 중…"],
  "sd.enterCode": ["Please enter the six-character room code exactly as the host gave it to you.", "호스트가 알려 준 여섯 자리 방 코드를 정확히 입력해 주세요."],
  "sd.codeNotFound": ["That room code was not found. Check the code and try again.", "그 방 코드를 찾을 수 없어요. 코드를 확인하고 다시 시도해 주세요."],
  "imp.roomClosed": ["That room has closed.", "그 방은 닫혔어요."],
  "sd.joinFailed": ["That room could not be joined just then. Please check the code and your connection, then try again.", "방금 그 방에 들어가지 못했어요. 코드와 연결을 확인하고 다시 시도해 주세요."],
  "sd.createFailed": ["A room could not be created just then. Please check your connection and try again.", "방금 방을 만들지 못했어요. 연결을 확인하고 다시 시도해 주세요."],
  "sd.guestLimit": ["Too many new players joined from this network in the last hour. Switch from Wi-Fi to mobile data, or the other way round, and try again. If you have an account, sign in.", "지난 한 시간 동안 이 네트워크에서 새로 들어온 사람이 너무 많아요. 와이파이는 모바일 데이터로, 모바일 데이터는 와이파이로 바꿔서 다시 시도해 주세요. 계정이 있으면 로그인하세요."],
  "sd.joinedRoom": ["{name} joined the room", "{name}님이 방에 들어왔어요"],
  "sd.leftRoom": ["{name} left the room", "{name}님이 방을 나갔어요"],
  "sd.nowHost": ["{name} is now the host", "{name}님이 이제 호스트예요"],
  "sd.hostGone": ["The host has gone, so you are now the host.", "호스트가 나갔어요 — 이제 내가 호스트예요."],
  "sd.menuPromoteHost": ["Promote to Host", "호스트로 승격"],
  "sd.leaveRoom": ["Leave room", "방 나가기"],
  "sd.leaveRoomAsk": ["Leave this room?", "이 방을 나갈까요?"],
  "sd.hostClosed": ["The host closed the room. Thanks for studying together!", "호스트가 방을 닫았어요. 함께 공부해 줘서 고마워요!"],
  "host.menu": ["Host menu", "호스트 메뉴"],
  "host.roles": ["Host and co-hosts", "호스트와 공동 호스트"],
  "host.onlyHost": ["Only the host can change who hosts.", "호스트와 공동 호스트는 호스트만 바꿀 수 있어요."],
  "host.nobody": ["Nobody else is here yet. Once a friend joins, you can share the hosting.", "아직 다른 사람이 없어요. 친구가 들어오면 호스트를 함께 맡을 수 있어요."],
  "host.closeNote": ["Everyone goes, and the room ends. To go on your own, press Leave.", "모두 나가고 방이 끝나요. 나만 나가려면 나가기를 누르세요."],
  "imp.youTag": [" · You", " · 나"],
  "common.close": ["Close", "닫기"],
  "sess.back": ["Back", "뒤로"],
  "still.title": ["Still here?", "아직 계세요?"],
  "still.body": ["13 Pages is full and someone is waiting to get in. Your place goes to them in {n}s.", "13 Pages가 꽉 차서 기다리는 분이 있어요. {n}초 뒤에 자리를 내어 드려요."],
  "still.yes": ["I'm here", "네, 있어요"],
  "still.freedTitle": ["Your place was freed", "자리를 내어 드렸어요"],
  "still.freed": ["13 Pages was full while you were away, so someone waiting got your place in room {code}. You can go back with the same code.", "자리를 비우신 사이 13 Pages가 꽉 차서 기다리던 분께 {code} 방의 자리를 내어 드렸어요. 같은 코드로 다시 들어갈 수 있어요."],
  "still.closed": ["13 Pages was full while you were away, so someone waiting got your place. Nobody else was in room {code}, so it closed.", "자리를 비우신 사이 13 Pages가 꽉 차서 기다리던 분께 자리를 내어 드렸어요. {code} 방에는 아무도 없어서 방을 닫았어요."],
  "still.rejoin": ["Go back to {code}", "{code} 방으로 돌아가기"],
  "still.ok": ["OK", "확인"],
  "quiet.title": ["Is anybody here?", "아무도 안 계세요?"],
  "quiet.body": ["Nobody has done anything here for a while, so this room closes in {n}s. Tap or move and it stays open for everyone.", "한동안 아무 움직임이 없어서 {n}초 뒤에 방이 닫혀요. 누르거나 움직이면 모두에게 계속 열려 있어요."],
  "quiet.stay": ["Keep it open", "계속 열어 두기"],
  "quiet.endedTitle": ["The room closed", "방이 닫혔어요"],
  "quiet.again": ["Start a new room", "새 방 만들기"],
  "seat.elsewhere": ["You opened room {code} in another tab or on another device, so it closed here.", "{code} 방을 다른 탭이나 다른 기기에서 열어서, 여기서는 닫혔어요."],
  "seat.moved": ["You went on to another lobby, so you left room {code}.", "다른 로비로 가서 {code} 방에서 나왔어요."],
  "seat.signedOut": ["You're signed out, so you left the room.", "로그아웃되어 방에서 나왔어요."],
  "seat.switched": ["You switched accounts, so you left the room.", "계정을 바꿔서 방에서 나왔어요."],
  "seat.signedIn": ["You signed in, so you left the room as a guest. To go back in, join with the code {code}.", "로그인해서 게스트로는 방에서 나왔어요. 다시 들어가려면 코드 {code}로 참가하세요."],
  "val.choose": ["Please choose a username.", "사용자 이름을 정해 주세요."],
  "val.min": ["Your username needs at least 2 characters.", "사용자 이름은 2자 이상이어야 해요."],
  "val.max": ["Your username can be at most 20 characters.", "사용자 이름은 20자까지 가능해요."],
  "val.chars": ["Usernames can use English or Korean letters, numbers, spaces, _ and - only.", "사용자 이름에는 한글, 영문, 숫자, 공백, _와 -만 쓸 수 있어요."],
  "val.taken": ["That username is taken — please choose another.", "이미 쓰이고 있는 이름이에요 — 다른 이름을 정해 주세요."],
  "val.notAllowed": ["That name isn’t allowed — please choose another.", "사용할 수 없는 이름이에요 — 다른 이름을 정해 주세요."]
};

/* ── what the page hands over ── */
var O = HUB ? {
  t: function(k, p){ return RRG.t(k, p); }, lang: function(){ return (document.documentElement.lang || "").indexOf("ko") === 0 ? "ko" : "en"; },
  auth: function(){ return RRG._auth; }, db: function(){ return RRG._db; }, uid: function(){ return RRG.user ? RRG.user.uid : null; },
  me: function(){ return RRG.identity(); }, face: function(p){ return avatarHTML(p); }, src: function(id, look){ return avatarSrc({ avatarId: id, look: look }); },
  faces: HUB ? AVATARS.map(function(a){ return a.id; }) : [], faceName: function(id){ return avatarName(avatarById(id)); }, pill: function(){},
  guest: function(g){ guestSet(g); return RRG.saveProfile({ username: g.name, avatarId: g.avatarId }); },
  friends: function(){
    return !RRG.user ? [] : Object.keys(RRG.friends || {}).map(function(f){ var i = RRG.friendInfo[f] || {}; return { id: f, name: i.name || t("shell.player"), info: i, st: RRG.statusOf(i) }; })
      .sort(function(a, b){ return (a.st === "offline" ? 1 : 0) - (b.st === "offline" ? 1 : 0) || a.name.localeCompare(b.name); });
  }
} : root.TPOrigin;
var page = null, S = fresh(), el = null, dock = null, say = null, view = "", sig = "", note = null, busy = "", wants = null, asked = {}, who = "", openAt = 0, by = null;
function fresh(){ return { on: false, code: "", ref: null, me: "", name: "", room: null, raw: {}, off: [], left: false, seen: {}, atWas: "", atAt: 0, atTimer: 0, got: 0, taking: false, back: false }; }

function $(id){ return document.getElementById(id); }
function ko(){ return O.lang() === "ko"; }
function fill(s, p){ return s.replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] != null ? p[x] : ""; }); }
function t(k, p){
  var core = root.TPRoomsCore;
  if (core && core.STUDY[k]) return core.study(k, p);
  return W[k] ? fill(W[k][ko() ? 1 : 0], p) : O.t(k, p);
}
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
function ic(n){ return '<span class="tp-ic tp-ic-' + n + '" aria-hidden="true"></span>'; }
function sound(n){ try { if (root.TPSfx) TPSfx.play(n); } catch(e){} }
function get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function put(k, v){ try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch(e){} }
function json(k){ try { return JSON.parse(get(k) || "null"); } catch(e){ return null; } }
function timed(p, ms){ return Promise.race([Promise.resolve(p), new Promise(function(r){ setTimeout(function(){ r(null); }, ms); })]); }
function now(){ return S.alone ? Date.now() : root.TPConn && TPConn.serverNow ? TPConn.serverNow() : null; }
function clock(){ return now() || Date.now(); }
function players(){ return (S.room && S.room.players) || {}; }
function mine(){ return players()[S.me] || {}; }
function isHost(){ return !!S.room && S.room.hostId === S.me; }
function manages(){ return !!S.room && (isHost() || !!mine().isCoHost); }
function named(p){ return (p && p.name) || t("shell.player"); }
/* me first, then the host, the co-hosts, the others as they came */
function people(){
  var p = players(), r = function(id){ return id === S.me ? 0 : S.room.hostId === id ? 1 : p[id].isCoHost ? 2 : 3; };
  return Object.keys(p).filter(function(id){ return p[id] && p[id].name; }).sort(function(a, b){ return r(a) - r(b) || (p[a].joinedAt || 0) - (p[b].joinedAt || 0) || (a < b ? -1 : 1); });
}
function list(){   // for the page: everybody with a seat, the host first, then as they came
  var p = players(); return people().map(function(id){ var x = p[id]; return { id: id, name: x.name, avatarId: x.avatarId || "", look: x.look || null, uid: x.uid || "", isBot: !!x.isBot, difficulty: x.difficulty || "", isHost: S.room.hostId === id, isCoHost: !!x.isCoHost, online: x.online !== false, joinedAt: x.joinedAt || 0 }; })
    .sort(function(a, b){ return b.isHost - a.isHost || a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1); });
}
function others(){ return people().filter(function(id){ return id !== S.me; }); }

/* What the shared files ask of app-common.js, on a page without it. */
if (!HUB) root.TPRoomHub = {
  t: t, toast: function(words){ tell(words); }, identity: function(){ return O.me(); }, face: function(p){ return O.face(p || {}); }, get user(){ return O.uid() ? { uid: O.uid() } : null; },
  clearGameInvitesForRoom: function(code){ uninvite(code); }, leftWords: leftWords
};
function leftWords(why, code){ return t(/^(signedIn|switched|moved|left|elsewhere)$/.test(why) ? "seat." + why : "seat.signedOut", { code: code }); }
function uninvite(code){ if (O.uid() && root.TPSeat) TPSeat.uninvite(code); }

/* ── the switch for pointers ── one choice for seeing and being seen. It is the person's own:
   kept on this device, and with an account on all of theirs (users/<uid>/prefs/studyCursors). */
var CUR = "tp_study_cursors", hidden = get(CUR) === "off", adopted = "";
function adopt(){
  var uid = O.uid(); if (!uid || adopted === uid) return;
  adopted = uid;
  var owed = TPSeat.owed("studyCursors");
  if (owed) return save(owed.v);
  O.db().ref("users/" + uid + "/prefs/studyCursors").once("value").then(function(s){ var v = s.val(); if (O.uid() === uid && !TPSeat.owed("studyCursors") && (v === "on" || v === "off")) set(v === "off"); }).catch(function(){});
}
function save(v){
  var uid = O.uid(); if (!uid) return;
  TPSeat.owe("studyCursors", v);
  O.db().ref("users/" + uid + "/prefs/studyCursors").set(v).then(function(){ TPSeat.paid("studyCursors", v); }).catch(function(){});
}
function set(off){
  if (hidden === off) return;
  hidden = off; put(CUR, off ? "off" : "on");
  /* at once, both ways: mine goes from their screens with this write, theirs from mine now */
  if (S.on && S.ref) S.ref.child("players/" + S.me).update({ nc: off ? true : null, lv: null }).catch(function(){});
  TPLive._out.sent = TPLive._out.want = ""; TPLive.refresh(); paint();
}
function flip(){ var off = !hidden; set(off); save(off ? "off" : "on"); sound(off ? "toggleOff" : "toggleOn"); tell(t(off ? "st.curOff" : "st.curOn")); }

/* ── getting in ── */
async function seatId(){
  await TPSeat.settled();
  var u = O.auth().currentUser; if (u) return u.uid;
  S.limit = false;
  try { var r = await timed(O.auth().signInAnonymously(), 8000); return r && r.user ? r.user.uid : ""; }
  catch(e){ S.limit = /too-many|quota/.test(String(e && e.code)); return ""; }   // Firebase gives one network 100 new ids an hour
}
function failed(k){ return t(S.limit && !O.uid() ? "sd.guestLimit" : k); }
/* No place free, or no line: the page says why, and a press that waits goes on by itself
   once there is one, unless they have pressed something else since. */
var waiting = null;
async function ready(again){
  if (waiting) waiting();
  TPConn.need(60000);
  if (TPConn.state().connected) return true;
  var slow = setTimeout(function(){ wait(t("sd.connecting")); }, 700), early = setTimeout(function(){ if (!TPConn.state().connected) seatId(); }, 3000);
  var ok = await TPConn.open();
  clearTimeout(slow); clearTimeout(early);
  if (ok) return true;
  stop(TPConn.says());
  var since = Date.now(), last = since, moved = function(e){ var b = e.target && e.target.closest && e.target.closest("button, a, input, select"); if (b && !b.closest(".tpc-note")) waiting(); };
  var tick = setInterval(function(){
    if (Date.now() - since > 15 * 60000) return waiting();
    if (document.hidden) return;
    if (TPConn.state().connected){ waiting(); again(); } else if (Date.now() - last > 20000){ last = Date.now(); TPConn.need(60000); }
  }, 400);
  waiting = function(){ waiting = null; clearInterval(tick); document.removeEventListener("click", moved, true); };
  setTimeout(function(){ if (waiting) document.addEventListener("click", moved, true); }, 0);
  return false;
}
function person(){ var i = O.me(); return i && i.name && i.avatarId ? i : null; }
/* A profile that is still loading is waited for; somebody without a name is asked for one. */
async function known(go){
  await TPSeat.settled();
  for (var i = 0; i < 40 && !person() && O.uid(); i++) await new Promise(function(r){ setTimeout(r, 100); });
  if (person()) return true;
  wants = go; show("who"); return false;
}
function seat(host){
  var i = person(), o = { name: String(i.name).slice(0, 40), avatarId: i.avatarId || "", isHost: !!host, online: true, joinedAt: clock(), at: page.at() || "" };
  if (i.look) o.look = i.look;
  if (O.uid()) o.uid = O.uid();
  if (hidden) o.nc = true;
  return Object.assign(o, page.seat ? page.seat() : {});
}
function make6(){ var a = new Uint32Array(6), s = ""; root.crypto.getRandomValues(a); for (var i = 0; i < 6; i++) s += CHARS[a[i] % CHARS.length]; return s; }

async function create(){
  if (busy || S.on) return;
  if (!(await known(create))) return;
  wait(t("st.creating"));
  if (!(await ready(create))) return;
  if (!(await TPRooms.move("", function(w){ stop(w); }))){ if (busy) stop(""); return; }
  var id = await seatId(), done = false;
  if (!id){ stop(failed("sd.createFailed")); return TPRooms.stranded(); }
  for (var n = 0; n < 8 && !done; n++){
    var code = make6(), ref = O.db().ref("rooms/" + code), room = { createdAt: Date.now(), hostId: id, status: "lobby", round: 1, game: page.game, players: {} };
    room.players[id] = seat(true);
    if (page.make){ var play = page.make(); if (play) room.play = play; }
    try { var r = await ref.transaction(function(cur){ return cur === null ? room : undefined; }, undefined, false); done = !!(r && r.committed); } catch(e){}
    if (done) attach(ref, code, id, true);
  }
  if (!done){ stop(failed("sd.createFailed")); return TPRooms.stranded(); }
  busy = ""; note = null; sound("join"); if (page.says){ hide(); page.says("", false); } else show("room");
}
async function join(code, byLink){
  code = String(code || "").trim().toUpperCase();
  if (!(/^[A-Z2-9]{6}$/.test(code) && code.split("").every(function(c){ return CHARS.indexOf(c) >= 0; }))){ if (byLink) return linkDone(); note = { words: t("sd.enterCode"), bad: true }; return draw(); }
  if (busy) return;
  if (S.on && S.code === code){ linkDone(); return; }
  var again = function(){ join(code, byLink); };
  if (!(await known(again))) return;
  wait(t("st.joining"), code);
  if (!(await ready(again))) return;
  linkDone();
  try {
    var id = await seatId(), ref = O.db().ref("rooms/" + code); if (!id) throw 0;
    var room = (await ref.once("value")).val(), game = room && root.TPRoomsCore.GAMES[room.game];
    if (!room) return stop(t("sd.codeNotFound"));
    if (room.game !== page.game){ stop(""); location.href = ((game || root.TPRoomsCore.GAMES.showdown).at) + "?code=" + code; return; }   // another activity's code opens that one
    var no = shut(room, code, id); if (no !== "") return stop(no);
    if (!(await TPRooms.move(code, function(w){ stop(w); }))){ if (busy) stop(""); return; }
    var me = seat(false), had = room.players[id];
    var res = await ref.child("players/" + id).transaction(function(cur){ return cur || me; });
    if (!res || !res.committed) throw 0;
    room = (await ref.once("value")).val();
    no = shut(room, code, id) || (over(room.players, id) ? t("st.full", { n: most() }) : "");
    if (no !== ""){ try { await ref.child("players/" + id).remove(); } catch(e){} stop(no); return TPRooms.stranded(); }
    if (had) ref.child("players/" + id).update({ online: true, offlineSince: null, nc: hidden ? true : null, at: me.at }).catch(function(){});
    attach(ref, code, id, room.hostId === id, !!had);
    busy = ""; note = null; hide(); if (page.says) page.says("", false); sound("join");
  } catch(e){ stop(failed("sd.joinFailed")); if (!S.on) TPRooms.stranded(); }
}
/* why nobody gets into this room: words, "" when they do, null when it has been said */
function shut(room, code, id){
  if (TPSeat.over(room)) return TPHost.late(room, code) ? null : t("imp.roomClosed");
  if ((room.put || {})[id]) return t("st.wasOut");
  if (root.TPOpen && TPOpen.shut(room)) return TPOpen.shut(room);      // open to everyone: accounts only (open-lobby.js)
  return Object.keys(room.players || {}).length >= most() && !room.players[id] ? t("st.full", { n: most() }) : "";
}
function over(pl, id){   // more people than seats: the latest to sit down gives way
  var ids = Object.keys(pl || {}); if (ids.length <= most()) return false;
  return ids.sort(function(a, b){ return (pl[a].joinedAt || 0) - (pl[b].joinedAt || 0) || (a < b ? -1 : 1); }).indexOf(id) >= most();
}
function linkDone(){
  try { var u = new URL(location.href); if (!u.searchParams.has("code")) return; u.searchParams.delete("code"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch(e){}
}
/* A page that sat in a room is refreshed: back into its own seat. Another tab's seat is left alone. */
async function back(){
  if (root.TPRooms && TPRooms.brings && TPRooms.brings(page.game) && !S.on && !busy) return create();      // friends come along from a garage (visit-live.js): their room, at once
  var s = json("rrgActiveSession"), tok = null;
  try { tok = JSON.parse(sessionStorage.getItem("rrgSeatToken")); } catch(e){}
  if (!s || s.game !== page.game || S.on || !tok || tok.code !== s.code || tok.token !== s.seat) return;
  TPConn.need(60000); await TPSeat.settled();
  if (!TPSeat.mine() || !(await TPConn.open())) return;
  var ref = O.db().ref("rooms/" + s.code), room = null;
  try { room = (await ref.once("value")).val(); } catch(e){ return; }
  if (S.on || busy) return;
  if (TPSeat.over(room)){ TPSeat.clear(); if (!room || !TPHost.late(room, s.code)) tell(t("sess.gone")); return; }
  if (!(room.players || {})[s.playerId]) return (room.put || {})[s.playerId] ? TPSeat.clear() : join(s.code, true);
  attach(ref, s.code, s.playerId, room.hostId === s.playerId, true);
}

/* ── in the room ── */
function attach(ref, code, id, host, returning){
  if (S.on) letGo();
  var token = "seat_" + make6() + Date.now().toString(36);
  S = Object.assign(fresh(), { on: true, code: code, ref: ref, me: id, back: !!returning, start: Date.now() });
  S.name = person() ? person().name : "";
  try { sessionStorage.setItem("rrgSeatToken", JSON.stringify({ code: code, playerId: id, token: token })); } catch(e){}
  put("rrgActiveSession", JSON.stringify({ code: code, playerId: id, name: S.name, isHost: !!host, ts: Date.now(), seat: token, game: page.game, who: TPSeat.who() }));
  TPRooms.sat(code, page.game);
  TPLive.reset(); lineDrop(); TPSeat.sit(ref.child("players/" + id));
  var mineS = S;
  KEYS.forEach(function(k){
    var r = ref.child(k), f = function(s){ if (S !== mineS || S.left) return; if (!(k in S.raw)) S.got++; S.raw[k] = s.val(); soon(); };
    r.on("value", f, function(){}); S.off.push(function(){ r.off("value", f); });
  });
  S.beat = setInterval(look, LOOK_MS);
  O.pill();
}
/* Alone with bots (the owner, 28 Dec 2026: "Allow bots in single player and multiplayer"): the same room, in the page's own memory (alone.js,
   store). It takes none of the 100 places, nobody can come in, and it isn't a lobby to be asked about or to go back to. */
function alone(o){
  if (S.on) letGo();
  S = Object.assign(fresh(), { on: true, alone: true, code: o.code, ref: o.ref, me: o.me, back: true, start: Date.now() });
  var mineS = S;
  KEYS.forEach(function(k){ var r = o.ref.child(k), f = function(s){ if (S !== mineS || S.left) return; if (!(k in S.raw)) S.got++; S.raw[k] = s.val(); soon(); }; r.on("value", f); S.off.push(function(){ r.off("value", f); }); });
}
function live(){ return S.on && !S.left && !S.alone; }
function lineDrop(){ try { S.drop = S.ref.child("players/" + S.me); S.drop.onDisconnect().update({ online: false, offlineSince: firebase.database.ServerValue.TIMESTAMP }); } catch(e){} }
var due = 0;
function soon(){ if (due || S.got < KEYS.length) return; due = setTimeout(function(){ due = 0; arrived(); }, 20); }
function arrived(){
  if (!S.on || S.left) return;
  var r = {}, was = S.room, code = S.code;
  KEYS.forEach(function(k){ if (S.raw[k] !== null && S.raw[k] !== undefined) r[k] = S.raw[k]; });
  if (!r.play) r.play = {};
  if (r.players) r.players = JSON.parse(JSON.stringify(r.players));   // live.js lifts the pointers out
  if (!r.hostId || !r.status){   // the room is gone
    reset();
    TPRooms.why(code, t("sd.hostClosed"), function(w){ if (!S.on) TPHost.gone(w, code); });
    return;
  }
  S.room = r; if (!was && S.back) S.first = r;   // after a refresh nothing is announced again
  if (S.alone){ if (page.changed) page.changed(r, was); if (!was && page.inRoom) page.inRoom(r, false); return; }
  if (TPHost.closed(r) || TPSeat.passed(r)) return;
  if (r.status === "closed"){ reset(); return TPHost.gone(t("sd.hostClosed"), code); }
  if (!(r.players || {})[S.me]){   // my seat went: taken out, or cleared while this device slept
    if (!was && Date.now() - S.start < 3000) return;
    var out = (r.put || {})[S.me]; reset();
    if (out){ tell(t("st.wasOut")); sound("leave"); } else TPRooms.goneFrom(code).catch(function(){ return ""; }).then(function(why){ if (why) tell(leftWords(why, code)); else if (!S.on) join(code, true); });
    return;
  }
  if (TPLive.take(r)) return;   // only somebody's pointer moved
  if (mine().online === false) heal();
  news(was, r);
  if (page.changed) page.changed(r, was);
  if (!was){ if (page.inRoom) page.inRoom(r, !S.back); welcome(); moved(); }
  paint(); TPHost.tick(); TPLive.refresh();
  if (!r.players[r.hostId]) look();
}
/* The drop was only the line: my own mark says so at once, before anybody clears the seat. */
function heal(){
  var ref = S.ref.child("players/" + S.me);
  ref.child("online").transaction(function(c){ return c === false ? true : undefined; }).then(function(r){ if (r && r.committed) return ref.child("offlineSince").remove(); }).catch(function(){});
  lineDrop();
}
/* Who came, who went: one calm line, never while I look at the window that shows it. */
function news(was, r){
  if (!was) return;
  var a = was.players || {}, b = r.players || {}, came = Object.keys(b).filter(function(id){ return !a[id] && b[id].name; }), went = Object.keys(a).filter(function(id){ return !b[id] && a[id].name; });
  if (was.hostId !== r.hostId && r.hostId === S.me) tell(t(b[was.hostId] && b[was.hostId].online !== false ? "sd.nowHost" : "sd.hostGone", { name: named(b[S.me]) }));
  else if (was.hostId !== r.hostId && b[r.hostId]) tell(t("sd.nowHost", { name: named(b[r.hostId]) }));
  else if (came.length && !page.news){ tell(t("sd.joinedRoom", { name: named(b[came[0]]) })); sound("join"); }
  else if (went.length && !page.news) tell(t("sd.leftRoom", { name: named(a[went[0]]) }));
  if (page.news){   // a page with a lobby of its own has it among the lines of its chat, as the games do
    came.forEach(function(id){ page.news("sd.joinedRoom", { name: named(b[id]) }); }); if (came.length) sound(came.every(function(id){ return b[id].isBot; }) ? "bot" : "join");
    went.forEach(function(id){ page.news("sd.leftRoom", { name: named(a[id]) }); });
    if (was.hostId !== r.hostId && b[r.hostId]) page.news("sd.nowHost", { name: named(b[r.hostId]) });
  }
}
function welcome(){
  if (S.back || page.news || page.share && page.share.on()) return;   // onto a shared page: the line about that says enough
  var o = others(); if (!o.length) return;
  var host = o.indexOf(S.room.hostId) >= 0 ? S.room.hostId : o[0], p = players()[host];
  tell(t(o.length > 1 ? "st.hereN" : "st.here", { name: named(p), n: o.length - 1 }), page.go && p.at && p.at !== page.at() ? { words: t("st.goTo", { name: named(p) }), go: function(){ goTo(host); } } : null);
}
function goTo(id){ var p = players()[id]; if (!p || !page.go) return; var no = page.go(p.at, p); if (no) tell(no); }

/* Where I am, for the others: when it has changed and the page has come to rest. */
function moved(){
  if (!S.on || S.left || S.atTimer) return;
  S.atTimer = setTimeout(function(){
    S.atTimer = 0;
    var at = page.at() || ""; if (!S.on || S.left || at === S.atWas) return;
    S.atWas = at; S.atAt = Date.now();
    S.ref.child("players/" + S.me + "/at").set(at).catch(function(){});
  }, Math.max(700, S.atAt + AT_MS - Date.now()));
}

/* ── a seat whose page is gone, a host who doesn't come back ── the games' own way (v2.13.3, v2.22.2,
   v2.203.0): a minute's grace by the server's clock, seen twice, and the server decides who takes over */
function stale(p){ var n = now(); return !!p && p.online === false && typeof p.offlineSince === "number" && n !== null && n - p.offlineSince > GRACE_MS; }
function twice(id, stamp){ if (S.seen[id] === stamp) return true; S.seen[id] = stamp; return false; }
async function look(){
  var s = S, r = S.room; if (!s.on || s.left || !r || s.taking) return;
  if (!TPLive.known()){ TPLive.still(); return; }
  var pl = r.players || {}, host = pl[r.hostId];
  s.taking = true;
  try {
    if (r.hostId === s.me){
      if (!pl[s.me].isHost) await settle(s, Object.keys(pl).filter(function(id){ return id !== s.me && pl[id].isHost; })[0], false);
      for (var id in pl){
        if (id === s.me) continue;
        var p = pl[id], ref = s.ref.child("players/" + id);
        if (p.online === false && typeof p.offlineSince !== "number") await ref.child("offlineSince").set(firebase.database.ServerValue.TIMESTAMP);
        else if (stale(p) && twice(id, p.offlineSince)) await ref.transaction(function(c){ return stale(c) ? null : undefined; });
      }
    } else if ((!host || stale(host) && twice(r.hostId, host.offlineSince)) && TPSeat._heirOf(r, r.hostId) === s.me){
      var old = r.hostId, got = await s.ref.child("hostId").transaction(function(c){ return c === old || c === null ? s.me : undefined; }, undefined, false);
      if (got && got.committed) await settle(s, host ? old : "", true);
    }
  } catch(e){}
  s.taking = false;
}
function settle(s, old, gone){
  var up = {}, me = "players/" + s.me + "/";
  up[me + "isHost"] = true; up[me + "isCoHost"] = false; up[me + "coHostSince"] = null;
  if (old) up["players/" + old + (gone ? "" : "/isHost")] = gone ? null : false;
  return s.ref.update(up);
}

/* ── out of the room ── */
function letGo(){
  S.left = true; S.off.forEach(function(f){ try { f(); } catch(e){} }); S.off = [];
  clearInterval(S.beat); clearTimeout(S.atTimer);
  try { if (S.drop && !S.keep) S.drop.onDisconnect().cancel(); } catch(e){}
}
function reset(){
  if (!S.on) return;
  if (S.alone){ letGo(); S = fresh(); if (page.out) page.out(true); return; }
  var code = S.code, s = json("rrgActiveSession");
  letGo(); S = fresh(); TPLive.reset();
  try { sessionStorage.removeItem("rrgSeatToken"); } catch(e){}
  if (s && s.code === code) TPSeat.clear();
  if (dock) dock.hidden = true;
  TPHost.close(false); hide();
  if (page.out) page.out();
  O.pill(); mark();
}
/* A host hands over, the last one out closes the door (TPSeat._changes: the games' own order). */
async function leave(){
  if (!S.on || !S.ref || S.alone){ reset(); return; }
  var ref = S.ref, id = S.me, code = S.code, room = S.room;
  letGo();
  try {
    for (var i = 0; i < 4; i++){
      var snap = await timed(ref.once("value"), 3000), r = snap ? snap.val() : room;
      if (!r || !(r.players || {})[id]) break;
      var up = TPSeat._changes(r, id);
      try { if (up) await timed(ref.update(up), 5000); else { await timed(ref.remove(), 5000); uninvite(code); } break; } catch(e){ if (i === 3) await ref.child("players/" + id).remove(); }
    }
  } catch(e){}
  reset();
}

/* ── the window ── the look of the host's menu (host-menu.css); in and out: motion.css, .peek-overlay */
function build(){
  if (el) return;
  el = document.createElement("div"); el.id = "studySheet"; el.className = "peek-overlay hm-sheet st-sheet"; el.hidden = true;
  el.innerHTML = '<div class="peek-card hm-card" role="dialog" aria-modal="true" aria-labelledby="stT"><div class="hm-head"><button type="button" class="hm-x st-back" data-st="back" hidden>' + ic("left") +
    '</button><h2 id="stT" tabindex="-1"></h2><button type="button" class="hm-x" data-st="x">' + ic("x") + '</button></div><div class="hm-body"></div><div class="hm-foot"></div></div>';
  document.body.appendChild(el);
  el.addEventListener("click", function(e){
    if (e.target === el){ if (Date.now() - openAt > 400) hide(true); return; }
    var b = e.target.closest && e.target.closest("[data-st]"); if (b && !b.disabled) press(b.getAttribute("data-st"), b.getAttribute("data-id"), b);
    if (e.target.closest && e.target.closest("[data-host-open]")) hide();
  });
  el.addEventListener("submit", function(e){ e.preventDefault(); press(view === "who" ? "named" : "join"); });
  el.addEventListener("input", function(e){
    if (e.target.id === "stCode"){ var v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6); if (v !== e.target.value) e.target.value = v; }
    if (note && note.bad){ note = null; var n = el.querySelector(".hm-note"); if (n) n.remove(); }
  });
  el.addEventListener("keydown", function(e){
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation();   // the page behind has keys of its own (Origin turns verses)
    if (e.key === "Escape"){ e.preventDefault(); return hide(true); }
    if (e.key !== "Tab") return;
    var bs = [].filter.call(el.querySelectorAll("button, input"), function(b){ return !b.disabled && b.tabIndex >= 0 && b.getClientRects().length; }), i = bs.indexOf(document.activeElement);
    if (!bs.length) return;
    e.preventDefault(); bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus();
  });
}
function btn(a, words, cls, icon, id){ return '<button type="button" data-st="' + a + '"' + (id ? ' data-id="' + esc(id) + '"' : "") + (cls ? ' class="' + cls + '"' : "") + ">" + (icon ? ic(icon) : "") + "<span>" + esc(words) + "</span></button>"; }
function said(){ return note ? '<p class="hm-note' + (note.bad ? " bad" : "") + '" role="' + (note.bad ? "alert" : "status") + '">' + esc(note.words) + "</p>" : ""; }
function where(id, p){
  if (p.online === false) return t("st.lost");
  var parts = [], w = p.at && page.where ? page.where(p.at) : "";
  if (w) parts.push(w);
  if (id !== S.me && TPLive.away(id)) parts.push(t("st.away"));
  if (p.nc && pointers()) parts.push(t("st.hidden"));
  return parts.join(" · ");
}
function row(id){
  var p = players()[id], me = id === S.me, badge = S.room.hostId === id ? "host" : p.isCoHost ? "cohost" : "", can = !me && page.go && p.at && p.online !== false;
  var inner = '<span class="hm-face">' + O.face(p) + '</span><span class="st-t"><span class="st-n"><b>' + esc(named(p)) + "</b>" + (me ? "<small>" + esc(t("st.you")) + "</small>" : "") +
    (badge ? '<span class="seat-badge is-' + badge + '">' + esc(t("sd.lv." + badge)) + "</span>" : "") + '</span><small class="st-at">' + esc(where(id, p)) + "</small></span>";
  return '<li class="st-row' + (p.online === false ? " is-off" : "") + '">' + (can ? '<button type="button" class="st-go" data-st="go" data-id="' + esc(id) + '" aria-label="' + esc(t("st.goTo", { name: named(p) }) + ", " + where(id, p)) + '">' + inner + ic("right") + "</button>" : '<div class="st-go">' + inner + "</div>") +
    (isHost() && !me ? '<button type="button" class="st-x" data-st="out" data-id="' + esc(id) + '" aria-label="' + esc(t("st.takeOut", { name: named(p) })) + '" title="' + esc(t("st.takeOut", { name: named(p) })) + '">' + ic("x") + "</button>" : "") + "</li>";
}
/* A page where a pointer could give an answer away has none, and no switch for them (cursors: false). */
function pointers(){ return page.cursors !== false; }
function sw(){
  return !pointers() ? "" : '<button type="button" class="st-switch" role="switch" aria-checked="' + !hidden + '" data-st="cur"><span class="st-cur-ic" aria-hidden="true"></span><span class="st-t"><b>' + esc(t("st.cur")) + "</b><small>" + esc(t("st.curP")) + '</small></span><span class="st-knob" aria-hidden="true"></span></button>';
}
/* One page for everybody in the room: a switch for whoever leads, for the others a word on who does (page.share: { on(), set(on), leads() }, study-share.js). */
function one(){
  var s = page.share; if (!s || !manages() && !s.on()) return "";
  var inner = ic("book") + '<span class="st-t"><b>' + esc(t("st.page")) + "</b><small>" + esc(manages() ? t("st.pageP") : s.leads() + ". " + t("st.pageWaits")) + "</small></span>";
  return manages() ? '<button type="button" class="st-switch st-one" role="switch" aria-checked="' + s.on() + '" data-st="page">' + inner + '<span class="st-knob" aria-hidden="true"></span></button>' : '<div class="st-switch st-one">' + inner + "</div>";
}
function html(){
  var h = { head: t("st.title"), body: "", foot: "", back: "" };
  if (view === "wait"){ h.body = '<p class="hm-ask st-wait" role="status">' + esc(busy) + "</p>"; return h; }
  if (view === "who"){
    h.head = t("st.who"); h.body = '<p class="hm-ask">' + esc(t("st.whoP")) + "</p>" + said() + '<form class="st-form" novalidate><label for="stName">' + esc(t("st.name")) + '</label><input id="stName" type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" value="' + esc(draft.name) + '">' +
      '<p class="st-l" id="stPick">' + esc(t("st.pick")) + '</p><div class="st-faces" role="radiogroup" aria-labelledby="stPick">' + O.faces.map(function(f){ var on = f === draft.face;
        return '<button type="button" role="radio" aria-checked="' + on + '" data-st="face" data-id="' + f + '" aria-label="' + esc(O.faceName(f)) + '" title="' + esc(O.faceName(f)) + '">' + O.face({ avatarId: f }) + "</button>"; }).join("") + "</div></form>";
    h.foot = btn("named", t("st.next"), "primary"); return h;
  }
  if (!S.on || !S.room){
    h.body = '<p class="hm-ask">' + esc(t(pointers() ? "st.lead" : "st.leadPlain")) + '</p><p class="how-many">' + TPSeat.manyHTML(which()) + "</p>" + said() + btn("make", t("st.start"), "primary st-main", "plus") +
      '<form class="st-form" novalidate><label for="stCode">' + esc(t("st.code")) + '</label><div class="st-line"><input id="stCode" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" value="' + esc(draft.code) + '"><button type="submit" data-st="join"><span>' + esc(t("st.join")) + "</span></button></div></form>" + sw();
    return h;
  }
  if (view === "leave" || view === "out"){
    var core = root.TPRoomsCore, c = core.cost(S.room, S.me, TPSeat._heirOf), heir = isHost() ? TPSeat._heirOf(S.room, S.me) : "";
    h.head = view === "out" ? t("st.takeOutQ", { name: named(players()[who]) }) : t("sd.leaveRoomAsk");
    h.body = '<p class="hm-ask">' + esc(view === "out" ? t("st.takeOutP") : c ? core.say(c, { name: heir ? named(players()[heir]) : "" }) : t("sess.stays")) + "</p>" + said();
    h.foot = '<div class="hm-two">' + (view === "out" ? btn("outYes", t("st.takeOutYes"), "danger") : btn("leaveYes", t("sd.lv.leave"), "primary")) + btn("back", t("still.later")) + "</div>"; h.ask = true; return h;
  }
  if (view === "invite"){
    var list = O.friends(), sent = json("rrgSentInvites") || {};
    h.head = t("st.invite"); h.back = "1";
    h.body = said() + (list.length ? '<p class="hm-ask">' + esc(t("st.inviteP")) + '</p><ul class="hm-list">' + list.map(function(f){
      var here = !!players()[f.id], did = sent[f.id + "|" + page.game] === S.code;
      return '<li class="st-row"><div class="st-go"><span class="hm-face">' + O.face(f.info) + '</span><span class="st-t"><b>' + esc(f.name) + "</b>" + (f.st !== "offline" && root.TPStatus ? "<small>" + esc(TPStatus.seenLabel(f.st, O.lang(), "")) + "</small>" : "") + "</span></div>" +
        (here || did ? '<span class="st-did">' + ic("check") + esc(t(here ? "st.inHere" : "st.invited")) + "</span>" : btn("ask", t("st.inviteBtn"), "st-small", "", f.id)) + "</li>"; }).join("") + "</ul>" : '<p class="hm-ask">' + esc(t("st.noFriends")) + "</p>");
    return h;
  }
  var ids = people();
  h.body = said() + '<div class="st-code"><span>' + esc(t("st.room")) + "</span><b>" + esc(S.code) + '</b></div><div class="st-ways">' + btn("share", copiedAt > Date.now() - 2500 ? t("st.copied") : t("st.share"), ids.length < 2 ? "primary" : "", copiedAt > Date.now() - 2500 ? "check" : "share") +
    (O.uid() ? btn("invite", t("st.invite"), "", "userplus") : "") + "</div>" + one() + sw() + "<h3>" + esc(t("st.people")) + " · " + ids.length + '</h3><ul class="hm-list">' + ids.map(row).join("") + "</ul>" + (ids.length < 2 ? '<p class="hm-say">' + esc(t("st.alone")) + "</p>" : "");
  h.foot = '<div class="hm-two">' + (manages() ? '<button type="button" data-host-open="lobby">' + ic("crown") + "<span>" + esc(t("host.menu")) + "</span></button>" : "") + btn("leave", t("sd.leaveRoom"), "", "signout") + "</div>";
  return h;
}
var draft = { name: "", face: "", code: "" }, copiedAt = 0;
function keepDraft(){ var a = $("stName"), b = $("stCode"); if (a) draft.name = a.value; if (b) draft.code = b.value; }
function draw(){
  if (!el || el.hidden || !view) return;
  if (S.on && S.room && /^(start|wait)$/.test(view) && !busy) view = "room";
  if (!S.on && /^(room|invite|leave|out)$/.test(view)) view = "start";
  if (view === "out" && !(isHost() && players()[who])) view = "room";
  keepDraft();
  var h = html(), s = JSON.stringify([view, h, busy]); if (s === sig) return; sig = s;
  var f = el.contains(document.activeElement) ? document.activeElement : null, key = f && (f.id ? "#" + f.id : f.getAttribute("data-st") ? '[data-st="' + f.getAttribute("data-st") + '"]' + (f.getAttribute("data-id") ? '[data-id="' + f.getAttribute("data-id") + '"]' : "") : ""), body = el.querySelector(".hm-body"), top = body.scrollTop, sel = f && f.selectionStart;
  el.dataset.view = view; el.querySelector("h2").textContent = h.head;
  el.querySelector('[data-st="x"]').setAttribute("aria-label", t("common.close"));
  var bk = el.querySelector(".st-back"); bk.hidden = !h.back; bk.setAttribute("aria-label", t("sess.back"));
  body.innerHTML = h.body; el.querySelector(".hm-foot").innerHTML = h.foot; el.querySelector(".hm-foot").hidden = !h.foot; body.scrollTop = top;
  if (f && !document.contains(f)){ var same = key && el.querySelector(key); (same || el.querySelector("h2")).focus({ preventScroll: true }); if (same && sel != null) try { same.setSelectionRange(sel, sel); } catch(e){} }
}
function show(v, from){
  build(); if (from !== undefined) by = from;
  var was = !el.hidden; view = v; sig = "";
  if (v === "who" && !draft.face){ var g = json("rrgGuestProfile") || {}; draft.name = draft.name || g.name || ""; draft.face = O.faces.indexOf(g.avatarId) >= 0 ? g.avatarId : O.faces[Math.floor(Math.random() * O.faces.length)]; }
  if (v === "who" && !root.TPNames) names();
  el.hidden = false; if (!was) openAt = Date.now(); draw(); if (!was || v !== "room") el.querySelector(".hm-body").scrollTop = 0;
  var first = /^(leave|out)$/.test(v) ? el.querySelector('.hm-foot [data-st="back"]') : v === "who" && !matchMedia("(hover: none)").matches ? $("stName") : el.querySelector("h2");
  if (first) first.focus({ preventScroll: true });
}
function hide(giveBack){
  if (!el || el.hidden) return;
  if (busy && giveBack) return;   // on the way in: a moment, and it goes by itself
  keepDraft(); el.hidden = true; view = ""; sig = ""; note = null; wants = null;
  if (giveBack && by && by.isConnected && by.getClientRects().length) try { by.focus({ preventScroll: true }); } catch(e){}
}
/* The window says what is going on. A link shows it too, so nobody wonders. */
function wait(words){ busy = words; note = null; if (page.says){ if (el && !el.hidden) hide(); return page.says(words, false); } if (!el || el.hidden) show("wait"); else { view = "wait"; draw(); } }
function stop(words){
  busy = "";
  if (page.says){ note = null; hide(); return page.says(words || "", !!words); }
  if (words === null || words === "" ){ note = null; if (words === null || !S.on && view === "wait") hide(); return; }
  note = { words: words, bad: true }; show(S.on ? "room" : "start");
}
/* names are checked by the same rule as everywhere; its list is fetched only here */
function names(){
  if (root.TPNames) return Promise.resolve();
  return new Promise(function(yes, no){ var s = document.createElement("script"), me = document.querySelector('script[src*="study-room.js"]'), v = me ? me.getAttribute("src").split("?")[1] || "" : ""; s.src = "name-words.js" + (v ? "?" + v : ""); s.onload = yes; s.onerror = no; document.head.appendChild(s); });
}
/* An account's name is that person's own; the list of them is open to read (app-common.js, usernameTakenByOther). */
async function taken(name){
  try { var u = new URL(O.db().ref("usernames/" + name.toLowerCase()).toString()); u.pathname += ".json"; var r = await timed(fetch(u.href), 3000); return !!(r && r.ok && await r.json()); } catch(e){ return false; }
}
/* what the host does to a seat, also from a page's own lobby */
function takeOut(id){ var up = {}; up["put/" + id] = true; up["players/" + id] = null; return S.ref.update(up); }
function cohost(id, on){ var up = TPSeat.sharing(S.room, S.me, id, on); return up ? S.ref.update(up) : Promise.reject(); }
function give(id){ var up = TPSeat.giving(S.room, S.me, id); return up ? S.ref.update(up) : Promise.reject(); }
async function press(a, id, b){
  if (a === "x") return hide(true);
  if (a === "back"){ note = null; return show("room"); }
  if (a === "cur") return flip();
  if (a === "make") return create();
  if (a === "join"){ keepDraft(); return join(draft.code); }
  if (a === "face"){ keepDraft(); draft.face = id; return draw(); }
  if (a === "named"){
    keepDraft();
    try { await names(); } catch(e){ note = { words: t("sd.joinFailed"), bad: true }; return draw(); }
    var n = TPNames.tidy(draft.name), no = TPNames.wrong(n), go = wants;
    if (!no && await taken(n)) no = "val.taken";
    if (view !== "who") return;
    if (no){ note = { words: t(no), bad: true }; draw(); $("stName").focus(); return; }
    await O.guest(Object.assign(json("rrgGuestProfile") || {}, { name: n, avatarId: draft.face, description: (json("rrgGuestProfile") || {}).description || "" }));
    note = null; if (go) go(); else show("start"); return;
  }
  if (!S.on) return;
  if (a === "share") return share();
  if (a === "page"){ var was = page.share.on(); page.share.set(!was); return sound(was ? "toggleOff" : "toggleOn"); }
  if (a === "invite" || a === "leave"){ note = null; return show(a); }
  if (a === "leaveYes"){ var code = S.code; busy = t("st.leaving"); view = "wait"; draw(); await leave(); busy = ""; hide(); tell(t("seat.left", { code: code })); return sound("leave"); }
  if (a === "go"){ hide(); return goTo(id); }
  if (a === "out"){ who = id; note = null; return show("out"); }
  if (a === "outYes"){ b.disabled = true;
    return takeOut(who).then(function(){ show("room"); }, function(){ note = { words: t("host.failed"), bad: true }; sig = ""; draw(); }); }
  if (a === "ask"){ b.disabled = true; return invite(id).then(function(ok){ if (!ok) note = { words: t("host.failed"), bad: true }; else sound("confirm"); sig = ""; draw(); }); }
}
function link(){ return location.origin + location.pathname.replace(/[^\/]*$/, "") + root.TPRoomsCore.GAMES[page.game].at + "?code=" + S.code; }
async function share(){
  var core = root.TPRoomsCore, p = { code: S.code, game: core.studied(page.game).name }, one = core.study("line1", p), url = link(), words = one + "\n" + url + "\n\n" + core.study("line2", p);   // the games' own shape (app-common.js, inviteText)
  if (navigator.share && matchMedia("(hover: none)").matches){ try { await navigator.share({ title: t("st.title"), text: one, url: url }); return; } catch(e){ if (e && e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(words); } catch(e){
    var x = document.createElement("textarea"); x.value = words; x.setAttribute("readonly", ""); x.style.cssText = "position:fixed;top:0;left:0;opacity:0"; el.appendChild(x); x.select(); document.execCommand("copy"); x.remove(); }
  copiedAt = Date.now(); sound("confirm"); draw(); setTimeout(draw, 2600);
}
/* the games' own invite (app-common.js, writeGameInvite): one per friend and activity, noted so that it goes with the room */
async function invite(f){
  if (HUB && RRG.writeGameInvite) return RRG.writeGameInvite(f, page.game, S.code);
  var key = f + "|" + page.game, was = (json("rrgSentInvites") || {})[key], sent, db = O.db(), me = person();
  try {
    if (was && was !== S.code) await db.ref("users/" + f + "/invites/" + was).remove().catch(function(){});
    await db.ref("users/" + f + "/invites/" + S.code).set({ from: me ? me.name : "", fromUid: O.uid(), game: page.game, code: S.code, ts: Date.now() });
  } catch(e){ return false; }
  sent = json("rrgSentInvites") || {}; sent[key] = S.code; put("rrgSentInvites", JSON.stringify(sent)); return true;
}

/* ── the dock ── who is here, and the switch, at the page's left edge as the text size stands at its right */
function paint(){ mark(); drawDock(); draw(); }
function mark(){ if (S.alone) return; var b = $("studyOpen"); if (b) b.classList.toggle("is-on", S.on); document.body.classList.toggle("studying", S.on); }
function drawDock(){
  if (!live() || !S.room) return;
  if (!dock){
    dock = document.createElement("div"); dock.id = "studyDock"; dock.className = "st-dock"; dock.hidden = true;
    dock.innerHTML = '<button type="button" class="st-who" aria-haspopup="dialog"></button><button type="button" class="st-page" aria-haspopup="dialog" hidden>' + ic("book") + '</button><button type="button" class="st-cur" role="switch"><span class="st-cur-ic" aria-hidden="true"></span></button>';
    var after = $("floatCluster"), inn = typeof page.dock === "function" ? page.dock() : page.dock;   // a page may give it a place of its own: then it lies in the page, a row
    if (inn){ dock.classList.add("is-in"); inn.appendChild(dock); } else if (after) after.insertAdjacentElement("afterend", dock); else document.body.appendChild(dock);
    dock.lastChild.hidden = !pointers();
    dock.firstChild.addEventListener("click", function(){ show("room", dock.firstChild); });
    dock.lastChild.addEventListener("click", flip); dock.children[1].addEventListener("click", function(){ show("room", dock.children[1]); });
  }
  var o = others(), pl = players(), few = o.slice(0, o.length > 3 ? 2 : 3);
  var h = few.length ? few.map(function(id){ return '<span class="st-f' + (pl[id].online === false ? " is-off" : "") + '">' + O.face(pl[id]) + "</span>"; }).join("") + (o.length > few.length ? '<span class="st-more">+' + (o.length - few.length) + "</span>" : "") : ic("userplus");
  if (dock._h !== h){ dock._h = h; dock.firstChild.innerHTML = h; }
  dock.firstChild.setAttribute("aria-label", t("st.dock", { code: S.code, n: o.length + 1 })); dock.firstChild.title = t("st.title");
  var one = dock.children[1], on = !!page.share && page.share.on(); one.hidden = !on; if (on){ one.title = t("st.page") + ", " + page.share.leads(); one.setAttribute("aria-label", one.title); }
  dock.lastChild.setAttribute("aria-checked", String(!hidden)); dock.lastChild.setAttribute("aria-label", t("st.cur")); dock.lastChild.title = t("st.cur");
  if (dock.hidden){ dock.hidden = false; if (page.docked) page.docked(); }
}

/* ── one line by itself ── */
var sayTimer = 0;
function tell(words, act){
  if (!words) return;
  if (document.hidden){ document.addEventListener("visibilitychange", function back(){ document.removeEventListener("visibilitychange", back); tell(words, act); }); return; }
  if (!say){ say = document.createElement("div"); say.id = "studySay"; say.className = "st-say"; say.setAttribute("role", "status"); document.body.appendChild(say);
    say.addEventListener("click", function(e){ var b = e.target.closest("button"); if (b && say._go){ var g = say._go; hush(); g(); } }); }
  say._go = act && act.go; say.innerHTML = "<span>" + esc(words) + "</span>" + (act ? '<button type="button">' + esc(act.words) + "</button>" : "");
  say.classList.remove("on"); void say.offsetWidth; say.classList.add("on");
  clearTimeout(sayTimer); sayTimer = setTimeout(hush, act ? 2 * SAY_MS : SAY_MS);
}
function hush(){ clearTimeout(sayTimer); if (say){ say.classList.remove("on"); say._go = null; } }

/* ── the shared files ── */
function wire(){
  var room = function(){ return live() ? S.room : null; };
  TPLive.attach({
    always: true, fade: 60000, me: function(){ return S.me; }, room: room, ref: function(){ return S.ref; },
    zone: function(r){ return !pointers() ? "off" : page.zone ? page.zone(r) : "free"; }, quiet: function(r, id){ return hidden || id !== S.me && !!((r.players || {})[id] || {}).nc; },
    spots: pointers() && page.spots || [], spotOf: page.spotOf, find: page.find, src: function(p){ return O.src(p.avatarId, p.look); },
    here: function(){ return room() ? { ref: S.ref.child("players/" + S.me + "/tk"), lobby: true, at: S.code + "|" + S.room.status } : null; }
  });
  TPHost.setup({ t: t, room: room, me: function(){ return S.me; }, code: function(){ return S.code; }, manage: manages, place: function(){ return !live() ? "" : page.place ? page.place() : "lobby"; }, hand: function(){ return live() && !!S.room; }, now: clock,
    face: function(p){ return O.face(p); }, name: function(p){ return esc(named(p)); }, out: reset, fresh: function(){}, stay: function(){},
    cohost: cohost, give: give });
  TPStill.watch({ t: t, inLobby: function(){ return !!room(); }, room: room, ref: function(){ return S.ref; }, code: function(){ return S.code; }, playerId: function(){ return S.me; }, me: function(){ return room() ? mine() : person(); },
    leave: leave, create: create, onClosed: uninvite, rejoin: function(code){ return join(code, true); } });
  TPSeat.page({ id: function(){ return live() ? S.me : ""; }, code: function(){ return S.code; }, leave: leave, say: function(){}, quiet: function(){ S.left = true; S.off.forEach(function(f){ f(); }); S.off = []; },
    reset: function(why, code, keep){ S.keep = keep; reset(); tell(leftWords(why, code)); sound("leave"); } });
  var held = root.__tpConnHold; root.__tpConnHold = function(){ return S.on && !S.alone || !!(held && held()); };
  document.addEventListener("tp-lang-change", function(){ sig = ""; if (live()) paint(); else draw(); });
  document.addEventListener("tp-friends-change", draw);
  setInterval(function(){ if (el && !el.hidden) draw(); if (O.uid()) adopt(); }, 1000);
}
root.TPStudy = {
  setup: function(p){ page = p; wire(); adopt(); },
  open: function(b){ note = null; show(S.on ? "room" : busy ? "wait" : "start", b || null); }, close: hide, isOpen: function(){ return !!el && !el.hidden; },
  join: join, back: back, create: create, alone: alone, isAlone: function(){ return S.on && !!S.alone; }, leave: leave, tell: tell, hush: hush, most: most, cohost: cohost, give: give, takeOut: takeOut, others: others, invited: function(){ return { code: S.code, game: page.game }; }, moved: moved, t: t,
  room: function(){ return S.on && !S.left ? S.room : null; }, me: function(){ return S.me; }, code: function(){ return S.code; }, isHost: isHost, manages: manages, people: list, ref: function(){ return S.ref; }, now: clock,
  write: function(up){ return S.on && !S.left ? S.ref.update(up) : Promise.reject(); }, hidden: function(){ return hidden; }, _S: function(){ return S; }
};
})(window);
