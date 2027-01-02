/* door.js — v2.692.0 · somebody is at your door
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "a way for users to see each other and interact with each other like a visit a friend": a friend knocks, you let them in, and both
   are in your garage at the same moment (visit-live.js). This part is on every page, because a knock finds you wherever you are.

   >>> ONE SWITCH: with ON = false nobody can knock, nobody hears one and no garage opens. The visits as they were before stay. <<<

   A knock is a note where a friend's invites lie, users/<them>/invites/<a code nobody uses>, game "knock": the rules in force let a friend write it, only its
   owner read it, and whoever wrote it take it back; it goes by itself when the page that knocked goes. The answer is the same kind of note the other way,
   game "visit", with the code of the open garage. Nothing here tells a visitor why nobody came: not at home, "Not now", blocked, all look the same.

     TPDoor.take(notes)        app-common.js hands over what came; knocks and visits are taken out, so that the bell and the invites never see them
     TPDoor.can(uid)           "knock", "playing" (they are in an activity), "away" (nobody there)
     TPDoor.knock(uid, told)   told("in", code) or told("nobody"); gives back a function that stops it
     TPDoor.open(uids, code)   I have opened my garage: whom I let in or ask over gets its code
     TPDoor.over(uid)          "come over, I am in 13 Universe" (the list of friends there, pals.js): a note of the same kind, game "world"; gives back a function that takes it away. It goes with the page that asked
     TPDoor.world(f)           13 Universe answers for itself: f(uid) leads to that friend and gives true      TPDoor.over.meant()  who asked me over from another page, { uid }, once
     TPDoor.page(f)            the garage's own page answers for itself: f("let", note) or f("come", note) gives true when it takes it */
(function(root){
"use strict";
var ON = true;
var WAIT = 60000, OLD = 100000, COME = 600000, OVER = 180000, LET = "tp_let", OPEN = "tp_open", TO = "tp_over", GARAGE = "tp_garage_open";
var W = {
  knock: ["{name} is at your door", "{name}님이 문 앞에 있어요"], knockP: ["Let them in and meet in your garage.", "문을 열면 내 차고에서 만날 수 있어요."], let: ["Let them in", "들어오세요!"],
  come: ["{name} opened the garage for you", "{name}님이 차고 문을 열었어요"], comeP: ["Come over and say hello.", "놀러 가서 인사해 보세요."], go: ["Come over", "놀러 가기"], over: ["{name} asks you over", "{name}님이 불러요"], mill: ["Shall we start the mill?", "함께 물레방아를 돌릴까요?"], fire: ["Shall we rest by the campfire?", "함께 모닥불을 쬘까요?"], fish: ["Shall we catch fish for the big order?", "함께 생선 대량 주문을 채울까요?"], in_: ["I’m in!", "같이 할래요!"], overP: ["13 Universe shows you the way to them.", "13 유니버스에서 길을 안내해 드려요."], no: ["Not now", "나중에"], more: ["{n} more at the door", "문 앞에 {n}명 더 있어요"]
};
var notes = {}, hid = {}, page = null, card = null, shown = "", tick = 0, knocking = null, styled = null;
function R(){ return typeof RRG === "undefined" ? null : RRG; }
function w(k, p){ var s = W[k][R() && R().langPref() === "ko" ? 1 : 0]; return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
function esc(x){ return root.escapeHTML(String(x == null ? "" : x)); }
function get(k, at){ try { return JSON.parse((at || sessionStorage).getItem(k) || "null"); } catch(e){ return null; } }
function put(k, v, at){ try { if (v) (at || sessionStorage).setItem(k, JSON.stringify(v)); else (at || sessionStorage).removeItem(k); } catch(e){} }
function hush(p){ if (p && p.catch) p.catch(function(){}); return p; }
function now(){ return R().serverNow() || Date.now(); }
function mine(code){ return R()._db.ref("users/" + R().user.uid + "/invites/" + code); }
function gone(code){ delete notes[code]; hush(mine(code).remove()); paint(); }
/* friends one has let in lately come in by themselves again, after a game together for instance; only while one is in one's garage */
function known(uid, yes){ var L = get(LET) || {}; if (yes){ L[uid] = Date.now(); put(LET, L); } return !!L[uid] && Date.now() - L[uid] < 3 * 3600e3; }

function take(all){
  var found = {}; Object.keys(all).forEach(function(c){ var n = all[c] || {}; if (n.game === "knock" || n.game === "visit" || n.game === "world"){ found[c] = Object.assign({ code: c }, n); delete all[c]; } });
  if (!ON || !R().user){ notes = {}; return; } notes = found; Object.keys(hid).forEach(function(c){ if (!notes[c]) delete hid[c]; }); look();
}
function look(){
  Object.keys(notes).forEach(function(c){
    var n = notes[c], old = now() - n.ts; if (hid[c]) return;
    if (old > (n.game === "knock" ? OLD : n.game === "world" ? OVER : COME)) return gone(c);
    if (n.game === "visit" && knocking && knocking.uid === n.fromUid){ var k = knocking; k.stop(); gone(c); known(n.fromUid, true); k.told("in", c); return; }
    if (n.game !== "world" && page && page(n.game === "knock" ? "let" : "come", n)){ hid[c] = 1; hush(mine(c).remove()); }
  });
  paint(); if (!tick && Object.keys(notes).length) tick = setInterval(function(){ if (!Object.keys(notes).length){ clearInterval(tick); tick = 0; } look(); }, 5000);
}
/* what somebody asked over for (do-together.js): a capital letter at the code's beginning says it. A page from before shows the plain "asks you over" */
var FOR = { M: "mill", B: "fire", F: "fish" }; function wish(n){ return n && n.game === "world" && FOR[String(n.code).charAt(1)] || ""; }
function busy(){ if (root.TPSquare && TPSquare.rests && TPSquare.rests()) return true; /* in a race or a scene of 13 Universe */ if (document.documentElement.classList.contains("vl-on")) return false; return root.__rrgRoundActive === true || !!(root.TPBell && root.TPBell.quiet()) || document.documentElement.classList.contains("vl-busy"); }
function styles(){ return styled = styled || new Promise(function(ok){ if (document.querySelector('link[href^="visit.css"]')) return ok(); var l = document.createElement("link"), v = /[?&]v=([\d.]+)/.exec((document.querySelector('script[src^="door.js"]') || {}).src || ""); l.rel = "stylesheet"; l.href = "visit.css" + (v ? "?v=" + v[1] : ""); l.onload = l.onerror = ok; document.head.appendChild(l); }); }
/* the card. One at a time, the newest first; it waits while a round is played */
function paint(){
  var L = Object.keys(notes).filter(function(c){ return !hid[c]; }).map(function(c){ return notes[c]; }).sort(function(a, b){ return b.ts - a.ts; }), n = busy() ? null : L[0], more = L.length - 1;
  if (!n){ if (card){ var c = card; card = null; shown = ""; c.classList.remove("on"); setTimeout(function(){ c.remove(); }, 300); } return; }
  var info = (R().friendInfo || {})[n.fromUid] || {}, name = info.name || n.from || "", k = n.game === "knock", o = n.game === "world", key = [n.code, name, info.avatarId, more, R().langPref()].join("|"); if (key === shown) return; var fresh = !card || shown.split("|")[0] !== n.code; shown = key;
  styles().then(function(){
    if (shown !== key) return; if (!card){ card = document.createElement("div"); card.className = "vl-ask"; card.setAttribute("role", "alertdialog"); card.addEventListener("click", press); document.body.appendChild(card); }
    card.setAttribute("data-code", n.code);
    card.innerHTML = '<div class="vl-head"><span class="vl-face">' + root.avatarHTML(info.avatarId ? info : { avatarId: "" }) + "</span><div><h2>" + esc(w(o ? "over" : k ? "knock" : "come", { name: name })) + "</h2><p>" + esc(wish(n) ? w(wish(n)) : more && !o ? w("more", { n: more }) : w(o ? "overP" : k ? "knockP" : "comeP")) + '</p></div></div><div class="vl-two"><button type="button" data-door="no">' + esc(w("no")) + '</button><button type="button" class="primary" data-door="yes">' + esc(w(k ? "let" : wish(n) ? "in_" : "go")) + "</button></div>";
    card.setAttribute("aria-label", w(o ? "over" : k ? "knock" : "come", { name: name })); void card.offsetWidth; card.classList.add("on"); if (fresh && root.TPSfx) root.TPSfx.play(k ? "knock" : "bell");
  });
}
function press(ev){
  var b = ev.target.closest && ev.target.closest("[data-door]"), n = card && notes[card.getAttribute("data-code")]; if (!b || !n) return;
  if (b.getAttribute("data-door") === "no") return gone(n.code);
  if (n.game === "world"){ hid[n.code] = 1; hush(mine(n.code).remove()); paint(); if (world && world(n.fromUid, wish(n))) return; put(TO, { uid: n.fromUid, what: wish(n), at: Date.now() }); root.rrgGo("square.html", true); return; }
  if (n.game === "knock"){ known(n.fromUid, true); hid[n.code] = 1; paint(); if (page && page("let", n, true)){ hush(mine(n.code).remove()); return; }
    put(OPEN, { let: [n.fromUid], at: Date.now() }); hush(mine(n.code).remove()); root.rrgGo("house.html", true); return; }
  hid[n.code] = 1; hush(mine(n.code).remove()); paint(); known(n.fromUid, true);
  put(OPEN, { code: n.code, of: n.fromUid, at: Date.now() }); put("tp_visit", null); try { sessionStorage.setItem("tp_visit", n.fromUid); } catch(e){}
  if (document.documentElement.classList.contains("is-visit") || /house/.test(location.pathname)){ location.hash = "visit"; location.reload(); } else root.rrgGo("house.html#visit", true);
}
/* what the page was opened for: let: whom I let in, code: whose open garage I go to. Once, and only for a short while */
function meant(){ var o = get(OPEN); put(OPEN, null); return ON && o && Date.now() - o.at < 60000 ? o : null; }

function can(uid){
  if (!ON || !R().user) return "away"; var i = (R().friendInfo || {})[uid], st = i ? R().statusOf(i) : "offline", d = i && R().doingOf(i); if (st === "offline" || st === "busy") return "away";
  return d === "impostor" || d === "showdown" || d === "stamp" || d === "origin" ? "playing" : "knock";      // Origin hears no knock, and nobody is called out of a round
}
function knock(uid, told){
  if (knocking) knocking.stop(); var code = "K" + Math.random().toString(36).slice(2, 11), ref = R()._db.ref("users/" + uid + "/invites/" + code), over = false, timer = 0, me = R().identity() || {};
  var k = knocking = { uid: uid, told: told, stop: function(){ if (over) return; over = true; clearTimeout(timer); if (knocking === k) knocking = null; hush(ref.onDisconnect().cancel()); hush(ref.remove()); } };
  hush(ref.onDisconnect().remove());
  ref.set({ from: String(me.name || "").slice(0, 40), fromUid: R().user.uid, game: "knock", code: code, ts: firebase.database.ServerValue.TIMESTAMP }).catch(function(){});      // refused: no friend any more, the same to see as nobody at home
  timer = setTimeout(function(){ if (over) return; k.stop(); told("nobody"); }, WAIT);
  return k.stop;
}
/* asked over: the note lies there for three minutes at most, and goes with the page that asked */
var world = null; function over(uid, what){
  var code = "W" + (Object.keys(FOR).filter(function(c){ return FOR[c] === what; })[0] || "") + Math.random().toString(36).slice(2, 11), ref = R()._db.ref("users/" + uid + "/invites/" + code), done = false, timer = 0, me = R().identity() || {}, stop = function(){ if (done) return; done = true; clearTimeout(timer); hush(ref.onDisconnect().cancel()); hush(ref.remove()); };
  hush(ref.onDisconnect().remove()); ref.set({ from: String(me.name || "").slice(0, 40), fromUid: R().user.uid, game: "world", code: code, ts: firebase.database.ServerValue.TIMESTAMP }).catch(function(){}); timer = setTimeout(stop, OVER); return stop;
}
over.meant = function(){ var o = get(TO); put(TO, null); return ON && o && Date.now() - o.at < 90000 ? o : null; };
function open(uids, code){ return Promise.all(uids.map(function(u){ known(u, true); return R().writeGameInvite(u, "visit", code); })); }
/* my own garage that stayed open behind me (the page went before it could close it): shut, as soon as nobody is in it */
function sweep(){
  var g = get(GARAGE, localStorage); if (!g || !R().user || g.uid !== R().user.uid || Date.now() - g.at < 40000 || page) return;
  R()._db.ref("rooms/" + g.code).once("value").then(function(s){ var r = s.val(), P = r && r.players || {}; if (r && r.game === "visit" && r.hostId === R().user.uid && (now() - (r.go && r.go.ts || 0) < 120000 || Object.keys(P).some(function(id){ return id !== r.hostId && P[id].online; }))) return; if (r && r.game === "visit" && r.hostId === R().user.uid) hush(s.ref.remove()); put(GARAGE, null, localStorage); }).catch(function(){});
}
root.TPDoor = { ON: ON, styles: styles, drop: gone, take: take, can: can, knock: knock, over: over, world: function(f){ world = f; }, open: open, meant: meant, known: known, paint: paint, page: function(f){ page = f; look(); }, mine: function(code){ var g = get(GARAGE, localStorage); if (g && code && g.code !== code && g.uid === R().user.uid) hush(R()._db.ref("rooms/" + g.code).remove());      // one that stayed open behind me, when all of us went to a game
    put(GARAGE, code ? { code: code, uid: R().user.uid, at: Date.now() } : null, localStorage); }, knocking: function(){ return knocking ? knocking.uid : ""; }, notes: function(){ return notes; } };
setTimeout(function(){ if (ON && R() && R().user && R()._db) sweep(); }, 9000);
document.addEventListener("tp-lang-change", function(){ paint(); });
})(window);
