/* open-lobby.js: a lobby anybody in the village can walk into
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "see who's waiting to play an activity, even if it's strangers"; "For these open lobbies, only ready made." A lobby is for friends,
   by code or invite, as it always was, until its host says "Everyone". Then whoever waits in it stands at that activity's door in the village (square.js).
     open/CODE = { g, n, m, w: { UID: { n, a, l } } }   which activity, how many are in, how many fit, and up to five of them: name, character, what it wears.
                              Written by that room's host alone, and only while the room waits in its lobby. Gone when the match starts, the room is full or
                              closed, or the host's line breaks. Firebase checks every name against the account it belongs to
     rooms/CODE/open          true: open now. false: it was. Once a room has been open, strangers may be in it, so for as long as it lives:
                              only accounts sit down, nobody shows a description, and the chat takes ready-made lines and nothing else (a line is "#7").
                              The rules refuse the rest, and a page shows nothing else either, whatever somebody sends
   Until those rules are in force (13pages/friends-together/RULES.md) Firebase answers no to the first look, and no lobby shows the choice.
     TPOpen.room({ room, code, ref, me, game, most, going, box })   a room was drawn: the choice in its settings, the line at the door, the chat's lines
     TPOpen.left()                       I'm out of the room
     TPOpen.heard(message, room)         what a page may show of a chat line: the message, or null
     TPOpen.shut(room)                   why I can't sit down in this one, or ""
     TPOpen.fit(room, seat)              my seat, without what strangers don't get
     TPOpen.make(game)                   from the village: the next lobby I make there is open from the start
     TPOpen.watch(database, blocked, f)  the village: f([{ code, g, n, m, people }]), whenever something changes. Gives back how to stop */
(function(root){
"use strict";
var LINES = [["Hi everyone!", "모두 안녕하세요!"], ["Welcome!", "어서 와요!"], ["I'm ready!", "준비됐어요!"], ["Shall we start?", "시작할까요?"], ["One moment, please", "잠깐만 기다려 주세요"], ["Let's wait for one more", "한 명만 더 기다려요"],
  ["Good luck, everyone!", "모두 힘내요!"], ["You can do it!", "할 수 있어요!"], ["That was close!", "정말 아슬아슬했어요!"], ["Well done!", "잘했어요!"], ["What a verse!", "정말 좋은 구절이에요!"], ["Once more?", "한 번 더 할까요?"], ["Thank you!", "고마워요!"], ["We are one!", "우리는 하나!"], ["I have to go. Bye!", "이제 가 볼게요. 안녕!"]];
var W = {
  who: ["Who can come in", "누가 들어올 수 있나요"], friends: ["Friends", "친구만"], all: ["Everyone", "모두"],
  friendsP: ["By code or invite", "코드나 초대로만 들어와요"], allP: ["You're waiting at this door in Village Square. The chat has ready-made lines only.", "마을 광장의 이 집 문 앞에서 기다리고 있어요. 채팅은 준비된 말로만 해요."],
  was: ["By code or invite. The chat keeps its ready-made lines.", "코드나 초대로만 들어와요. 채팅은 계속 준비된 말로만 해요."], theirs: ["Anyone in 13 Universe can come in. The chat has ready-made lines only.", "13 유니버스에 있는 누구나 들어올 수 있어요. 채팅은 준비된 말로만 해요."],
  guest: ["{name} plays without an account. In a lobby for everyone, each player needs one.", "{name}님은 계정 없이 하고 있어요. 모두에게 여는 로비에는 계정이 있어야 해요."], failed: ["That didn't work. Please try again.", "잘 안 됐어요. 다시 해 주세요."],
  need: ["This lobby is open to everyone, so it needs an account.", "모두에게 열린 로비라서 계정이 필요해요."], stand: ["You're at the door now. Everyone in 13 Universe can see you and join.", "이제 문 앞에 서 있어요. 13 유니버스에 있는 모두가 나를 보고 함께할 수 있어요."], talk: ["Pick a line", "말 고르기"] };
var FACE = /^(dolphin|wombat|turtle|cockatoo|koala|platypus|kookaburra|magpie|kangaroo|wallaby)$/, EVENTS = /^(sd\.(backToLobby|hostClosedGame|hostEndedRound|joinedRoom|joinedMany|leftRoom|matchStarted|nowCoHost|noLongerCoHost|nowHost|passageChanged|removedFromRoom|roundPoints|startCancelled|startingChatLine)|late\.joined|st\.(timeUp|kindChangedWhole|kindChangedTimed)|tm\.[A-Za-z]+|lo\.(opened|closed))$/;
var SHOWN = 5, may = null, asking = null, S = null, told = "", out = null, fresh = "", names = {}, said = 0, note = "";
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function w(k, p){ return W[k][ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] != null ? p[x] : ""; }); }
function esc(x){ return escapeHTML(String(x == null ? "" : x)); }
function hush(p){ if (p && p.catch) p.catch(function(){}); return p; }
function on(){ return root.TP_SQUARE !== false; }
function was(room){ return !!room && room.open != null; }
function account(){ return typeof RRG !== "undefined" && !!RRG.user && !RRG.user.isAnonymous; }

/* ── does Firebase know these lines yet? ── asked once, by the host of a lobby */
function ask(){
  if (may !== null || asking || !S || !account()) return;
  asking = S.ref.root.child("open/000000").once("value").then(function(){ may = true; asking = null; again(); }, function(){ may = false; asking = null; });
}
function again(){ if (S) draw(); }

/* ── the line at the door ── written by the host, and only when something in it has changed */
function line(){
  var P = S.room.players || {}, ids = Object.keys(P), w_ = {}, k = 0;
  ids.filter(function(id){ var p = P[id]; return p && !p.isBot && p.uid === id && p.online !== false && FACE.test(p.avatarId || ""); }).sort(function(a, b){ return (P[a].joinedAt || 0) - (P[b].joinedAt || 0) || (a < b ? -1 : 1); }).forEach(function(id){
    if (k++ >= SHOWN) return; var p = P[id], l = p.look ? JSON.stringify(p.look) : ""; w_[id] = { n: p.name, a: p.avatarId }; if (l && l.length <= 400 && /^[A-Za-z0-9{}\[\]":,._-]*$/.test(l)) w_[id].l = l; /* one line Firebase doesn't take refuses them all (square-net.js, fit) */ });
  return { g: S.game, n: ids.length, m: S.most, w: w_ };
}
function tell(){
  var host = S.room.hostId === S.me && may && S.room.open === true, waits = host && S.room.status === "lobby" && !S.going, l = waits ? line() : null; if (l && (l.n >= l.m || !Object.keys(l.w).length)) l = null;
  var at = S.ref.root.child("open/" + S.code), s = l ? JSON.stringify(l) : ""; if (s === told) return; var first = !told; told = s;
  if (!l){ if (out){ hush(out.onDisconnect().cancel()); out = null; } hush(at.remove()); return; }
  if (first){ out = at; hush(at.onDisconnect().remove()); }
  at.set(l).catch(function(){ if (told === s) told = ""; });
}

/* ── the choice in the lobby ── the host's; the others only read that it is open */
function row(){
  var box = S.box && S.box(), e = document.getElementById("lobbyOpenRow"), host = S.room.hostId === S.me, show = box && S.room.status === "lobby" && (host ? may : S.room.open === true);
  if (!show){ if (e) e.remove(); return; }
  if (!e || e.parentNode !== box){ if (e) e.remove(); e = document.createElement("div"); e.id = "lobbyOpenRow"; e.className = "lv3-set wide lo-row"; e.addEventListener("click", press); box.insertBefore(e, box.firstChild); }
  var open = S.room.open === true, h = '<span class="lv3-set-ic lv3-ic-user" aria-hidden="true"></span><div class="lv3-set-main"><span class="lv3-set-label" id="loL">' + esc(w("who")) + '</span><span class="lv3-set-val lv3-set-small" role="status">' + esc(note || w(!host ? "theirs" : open ? "allP" : was(S.room) ? "was" : "friendsP")) + "</span></div>" +
    (host ? '<div class="tp-seg lv3-seg" role="group" aria-labelledby="loL">' + ["friends", "all"].map(function(k){ var y = (k === "all") === open; return '<button type="button" data-lo="' + k + '" class="' + (y ? "active" : "") + '" aria-pressed="' + y + '">' + esc(w(k)) + "</button>"; }).join("") + "</div>" : '<b class="lo-all">' + esc(w("all")) + "</b>");
  if (e._h !== h) e.innerHTML = e._h = h;
}
function press(ev){ var b = ev.target.closest("[data-lo]"); if (b && S) set(b.getAttribute("data-lo") === "all"); }
function set(open){
  var r = S.room, P = r.players || {}, g = Object.keys(P).filter(function(id){ return !P[id].isBot && P[id].uid !== id; })[0]; if ((r.open === true) === open || r.hostId !== S.me) return;
  if (open && g){ note = w("guest", { name: P[g].name }); row(); return; }
  /* what friends wrote to each other is not for whoever comes in now: the talk starts anew */
  var up = { open: open }; if (open && !was(r)) up.chat = null; note = ""; if (root.TPSfx) TPSfx.play("tap");
  var ref = S.ref; ref.update(up).then(function(){ return ref.child("chat").push({ kind: "event", key: open ? "lo.opened" : "lo.closed", params: {}, text: "", at: root.firebase.database.ServerValue.TIMESTAMP }); }).catch(function(){ note = w("failed"); again(); });
}

/* ── the chat ── ready-made lines in place of the field to type in */
function aside(c, yes){ c.hidden = yes; c.style.display = yes ? "none" : ""; }
function chat(){
  var c = document.querySelector("#chatWrap .chat-row"), e = document.getElementById("loLines"), yes = was(S.room); if (!c) return; aside(c, yes); document.getElementById("chatWrap").classList.toggle("lo-chat", yes);
  if (!yes){ if (e) e.remove(); return; }
  if (!e){ e = document.createElement("div"); e.id = "loLines"; e.className = "lo-lines"; e.setAttribute("role", "group"); e.addEventListener("click", function(ev){ var b = ev.target.closest("[data-line]"); if (b) say(+b.getAttribute("data-line")); }); c.parentNode.insertBefore(e, c.nextSibling); }
  if (e._ko === ko()) return; e._ko = ko(); e.setAttribute("aria-label", w("talk")); var h = LINES.map(function(l, i){ return '<button type="button" data-line="' + i + '">' + esc(l[ko() ? 1 : 0]) + "</button>"; }).join(""); if (e._h !== h) e.innerHTML = e._h = h;
}
function say(i){
  var p = S && (S.room.players || {})[S.me], t = Date.now(); if (!p || !LINES[i] || t - said < 900) return; said = t;
  hush(S.ref.child("chat").push({ kind: "msg", from: S.me, name: p.name, avatarId: p.avatarId || "", text: "#" + i, at: root.firebase.database.ServerValue.TIMESTAMP }));
}
/* whoever sends something else with tools of their own: it isn't shown. A name in a line must belong to somebody who sat here */
function heard(m, room){
  if (!m || !was(room)) return m; var P = room.players || {}; Object.keys(P).forEach(function(id){ if (P[id].name) names[P[id].name] = 1; });
  if (m.kind !== "event"){ var x = /^#(\d{1,2})$/.exec(m.text || ""), l = x && LINES[+x[1]]; return l && !blockedName(m.name) ? Object.assign({}, m, { text: l[ko() ? 1 : 0] }) : null; }
  if (!EVENTS.test(m.key || "")) return null; var q = m.params || {}, ok = Object.keys(q).every(function(k){ var v = q[k]; if (typeof v === "number") return true; if (k === "name") return !!names[v]; if (k === "parts" || k === "label") return plain(String(v), k); return typeof v === "string" && /^[\d\s.,:%+-]*$/.test(v); });
  return ok ? m : null;
}
/* "Grace +5 · Hope +3", "Rev 3:1 to 3:22": names we know, numbers and the words for a passage, nothing else */
function plain(s, k){
  if (k === "parts") Object.keys(names).sort(function(a, b){ return b.length - a.length; }).forEach(function(n){ s = s.split(n).join(" "); }); else s = s.replace(/Revelation|Rev|Random|draw|chapters?|verses?|whole|book|and|from|to|요한계시록|요한 계시록|계시록|계|무작위|뽑기|전체|부터|까지|장|절/gi, " ");
  return !/[^\d\s.,:;·+\-–—()~]/.test(s);
}
function blockedName(n){ var B = (typeof RRG !== "undefined" && RRG.blocked) || {}; return Object.keys(B).some(function(u){ return B[u].name === n; }); }

function draw(){
  if (!on()) return; var r = S.room, me = (r.players || {})[S.me];
  if (r.hostId === S.me){ ask(); if (fresh === S.code + "|" && may && account() && !was(r) && r.status === "lobby"){ fresh = ""; set(true); if (RRG.toast) RRG.toast(w("stand")); } }
  if (r.hostId !== S.me) note = ""; if (was(r) && me && me.description) hush(S.ref.child("players/" + S.me + "/description").remove());
  row(); chat(); tell();
}
function room(o){
  if (!o.room || !o.ref || !o.code) return; if (!S || S.code !== o.code){ if (S) left(); names = {}; note = ""; }
  if (note_ && o.room.hostId && o.room.hostId === o.me && wants(o.game)) fresh = o.code + "|";
  S = o; draw();
}
function left(){
  if (!S) return; var s = S; if (told){ told = ""; if (out){ hush(out.onDisconnect().cancel()); out = null; } hush(s.ref.root.child("open/" + s.code).remove()); } S = null; names = {}; note = "";
  ["lobbyOpenRow", "loLines"].forEach(function(id){ var e = document.getElementById(id); if (e) e.remove(); }); var c = document.querySelector("#chatWrap .chat-row"); if (c){ aside(c, false); document.getElementById("chatWrap").classList.remove("lo-chat"); }
}
/* the village's "Open a lobby here" says so in the note the garage's friends use too (one-lobby.js, brings): read when this page opens, for two minutes */
var note_ = null; try { note_ = JSON.parse(sessionStorage.getItem("tp_bring") || "null"); } catch(e){}
function wants(g){ var n = note_; if (!n || !n.open || Date.now() - n.ts > 180000 || n.game !== g) return false; note_ = null; return true; }
function make(g){
  var game = g === "where" ? "written" : g; try { sessionStorage.setItem("tp_bring", JSON.stringify({ room: "", game: game, open: 1, ts: Date.now() })); if (/^(showdown|stamp|impostor)$/.test(g)) sessionStorage.setItem("rrgCreateInvite", JSON.stringify({ game: g, friendUid: "", together: 1, ts: Date.now() })); } catch(e){}
}

/* ── the village looks ── over the connection it has anyway, so that only what changes is sent */
function watch(db, blocked, f){
  var at = db.ref("open"), L = {}, live = true, t = 0;
  function told_(){ clearTimeout(t); t = setTimeout(function(){ if (live) f(Object.keys(L).map(function(k){ return L[k]; })); }, 120); }
  function take(s){
    var v = s.val(), k = s.key; delete L[k]; if (v && /^[A-Z2-9]{6}$/.test(k) && typeof v.g === "string" && v.n < v.m){
      var P = Object.keys(v.w || {}).map(function(u){ var p = v.w[u], l = null; try { l = p.l ? JSON.parse(p.l) : null; } catch(e){} return { name: String(p.n || "").slice(0, 20), avatarId: p.a, look: l && typeof l === "object" ? l : null }; }).filter(function(p){ return p.name && FACE.test(p.avatarId || ""); });
      /* somebody I blocked waits there: that lobby isn't there for me */
      if (P.length && !P.some(function(p){ return blocked()[p.name]; })) L[k] = { code: k, g: v.g === "written" ? "where" : v.g, n: +v.n, m: +v.m, people: P }; }
    told_();
  }
  function gone(s){ delete L[s.key]; told_(); }
  at.on("child_added", take, function(){ live = false; }); at.on("child_changed", take, function(){}); at.on("child_removed", gone, function(){});
  return function(){ live = false; at.off("child_added", take); at.off("child_changed", take); at.off("child_removed", gone); };
}

function shut(room){ return was(room) && !account() ? w("need") : ""; }
function fit(room, seat){ if (was(room)) delete seat.description; return seat; }
root.addEventListener("pagehide", function(){ if (S && told) hush(S.ref.root.child("open/" + S.code).remove()); });
document.addEventListener("tp-lang-change", again);
root.TPOpen = { LINES: LINES, room: room, left: left, heard: heard, shut: shut, fit: fit, make: make, watch: watch, was: was };
})(window);
