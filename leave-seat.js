/* leave-seat.js — v2.173.0 · signing out leaves the room, and nothing
   of the last person stays on the device
   ─────────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "I've signed out of … one of my accounts … But
   it still says at the top, return to session, even though I'm not signed
   in." The room was remembered for the DEVICE (rrgActiveSession), with no
   word of whose it was, and only leaving through the game cleared it. So
   it outlived every way of signing out, and the seat stayed in the room
   as a ghost. Now, for every page (Origin too, which has no app-common.js):
   · Whose room it is counts. "Return to Session" shows, and a game goes
     back in, only for the person whose seat it is (TPSeat.mine). A guest's
     seat has an id of its own, so guests keep theirs.
   · Whoever stops being the person on this device leaves the room first,
     by the games' own rules: the seat is freed, a host hands over, an
     empty room closes (TPSeat.leave, awaited before each sign-out).
   · A sign-out made somewhere else (another tab, a session that ended by
     itself, a guest signing in) is noticed as it happens. The last token
     the person had, kept in memory only, still opens the door to leave by.
   · Then what is theirs goes from the device (THEIRS, below). Sound, look
     and language are the device's own and stay. A new key that belongs to
     a person must be put on that list: tests/check-v21730.js fails for any
     stored key it has not been told about.
   A room is left with plain web requests, so it takes no place on the free
   plan. No Firebase settings or rules change.

     TPSeat.watch(auth, db, slot)   once, when the page's sign-in starts
     TPSeat.page({ id, code, leave, quiet, reset })   a game page
     TPSeat.leave(user, why, slot)  before a sign-out; a promise
     TPSeat.mine()                  the record, if it is this person's
     TPSeat.shows()                 may "Return to Session" show?
     TPSeat.sit(ref)                this page takes the seat (one page a seat, below)
     TPSeat.passed(room)            another page has taken it: true, and this one lets go
     TPSeat.who()                   whose copies are these: a uid, or ""
     TPSeat.ROOMS                   HOW MANY CAN PLAY, for every activity: the one place these numbers stand
     TPSeat.manyHTML(which)         the coloured line that says so ("Up to … players") */
(function(){
  "use strict";
  var KEY = "rrgActiveSession", NOTE = "tpSeatLeft", OF = "tp_of|", ID = /^[A-Za-z0-9]{28}$/;
  // What belongs to the person, by where it is kept. "x*" = every key that starts with x.
  var THEIRS = {
    // the room and the round they were in (this tab)
    room: ["rrgSeatToken", "impKey:*", "impDeal:*", "impTalk", "impMyClue", "impChoice", "impNotes", "sdRoundDraft", "sdSavedRooms", "stRoundLog", "stMatchLog", "tpWhereShown", "tpSoonRoom"],
    // a match alone with bots (alone.js), invites on their way in or out, the passage they came to study, a guest on the way to an account (this tab)
    tab: ["rrgCreateInvite", "rrgJoinInvite", "tpStudyPassage", "tpStampPractice", "rrgCementGuest", "rrgNoAutoHome", "tpAlone:*", "tpAloneBots:*", "tp_shells_unseen", "tp_bring", "tp_race", "tp_let", "tp_open", "tp_over", "tp_vl_back", "tp_photo_with", "tpRoomAgreed", "tpWhereRound", "tpGhostRun", "tp_bell_line", "tp_report_draft", "tp_errs", "tp_visit", "tpBackGo", "tpBackSeen", "tp_do_quiet"],
    // the device: the invites they sent, a half-made Google link, switches whose account copy comes back on sign-in, and which 3D pictures they saw locked, the verses card as it stood (review.js), and what the bell has shown them, and whether their name stands in the list at the village's tree
    device: ["tp_app_seat", "tp_today", "rrgSentInvites", "rrgPendingGoogleLink", "tp_show_achievements", "tp_show_status", "tp_device_notifications", "tp_owed", "tp_bd_grey", "tp_bell", "tp_bell_due", "tp_bell_rung", "tp_here", "tp_desk", "tp_mine", "tp_study_cursors", "tp_sq_how", "tp_recite_way", "tp_free", "tp_own_moves", "tp_coach", "tp_fe_pics", "tp_sq_at", "tp_sq_sprint", "tp_ws_seen", "tp_near_hints", "tp_folk_did", "tp_field_beds", "tp_circuit_race", "tp_lyle", "tp_race_how", "tp_race_alone", "tp_fish_easy", "tp_home_bare", "tp_tree_name", "tp_skip_best", "tp_do", "tp_stickers|*"]
  };
  // A choice made here that the account has not confirmed yet (OWED below) is theirs too.
  // Copies of what the account keeps: "tp_of|<name>" says whose each is.
  var COPIES = { fvBest: ["tp_pb|*"], "*": ["tp_acct_{}"] };
  var ORIGIN = "thirteenPages";   // Origin's reading place says whose it is itself (o)

  var page = null, auth = null, db = null, slot = null, known = false, seen = null, busy = {}, cbs = [], waiters = [], onWay = null;

  function get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function put(k, v){ try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch(e){} }
  function json(k){ try { return JSON.parse(get(k) || "null"); } catch(e){ return null; } }
  // The store goes by name: with storage switched off, only naming it throws.
  function drop(kind, names){
    try {
      var store = window[kind];
      names.forEach(function(n){
        if (n.slice(-1) !== "*"){ store.removeItem(n); return; }
        var all = []; for (var i = 0; i < store.length; i++) all.push(store.key(i));
        all.forEach(function(k){ if (k && k.indexOf(n.slice(0, -1)) === 0) store.removeItem(k); });
      });
    } catch(e){}
  }
  function read(){ var s = json(KEY); return s && s.code ? s : null; }
  function clear(){ if (get(KEY)) put(KEY, ""); paint(); }
  function paint(){ cbs.forEach(function(f){ try { f(); } catch(e){} }); }
  function accounts(){ var l = json("tp_accounts"); return Array.isArray(l) ? l.filter(function(e){ return e && e.uid; }) : []; }
  function activeSlot(){ return Number(get("tp_active_slot")) || 0; }
  // The same account kept in another slot has only moved there.
  function elsewhere(uid, from){ return !!uid && accounts().some(function(e){ return e.uid === uid && Number(e.slot) !== Number(from); }); }

  // ── Who is here ──
  function who(){
    if (known) return seen && !seen.guest ? seen.uid : "";
    var at = activeSlot(), e = accounts().filter(function(a){ return Number(a.slot) === at; })[0];
    return e ? e.uid : "";
  }
  // "yes", "no", or "wait" until sign-in has said who is here.
  function whose(s){
    var me = who();
    if (!ID.test(s.playerId || "")) return s.who === undefined || s.who === me ? "yes" : "no";
    if (s.playerId === (known && seen ? seen.uid : me)) return "yes";
    if (known) return "no";
    return !me && s.who === "" ? "yes" : "wait";
  }
  function mine(){ var s = read(); return s && whose(s) === "yes" ? s : null; }
  function settled(){ return known || !db ? Promise.resolve() : timed(new Promise(function(r){ waiters.push(r); }), 6000); }
  function timed(p, ms){ return Promise.race([Promise.resolve(p).catch(function(){}), new Promise(function(r){ setTimeout(r, ms); })]); }
  // Left over from before (or from a page that was closed when it ended):
  // nobody on this device owns it any more, so it goes.
  function tidy(){
    if (!known || (slot !== null && Number(slot) !== activeSlot())) return;
    var s = read(), here = accounts().map(function(e){ return e.uid; }), me = who();
    if (me) here.push(me);
    if (s && whose(s) === "no" && here.indexOf(s.playerId) < 0 && !(page && page.id())){ drop("sessionStorage", THEIRS.room); clear(); }
    copies(function(uid){ return here.indexOf(uid) < 0; });
    if (!here.length) drop("localStorage", ["rrgSentInvites"]);
  }

  // ── What is theirs goes ──
  function copies(gone){
    try {
      var marks = []; for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if (k && k.indexOf(OF) === 0) marks.push(k); }
      marks.forEach(function(m){
        if (!gone(get(m))) return;
        var name = m.slice(OF.length);
        drop("localStorage", (COPIES[name] || COPIES["*"]).map(function(n){ return n.replace("{}", name); }).concat([m]));
      });
    } catch(e){}
    var o = json(ORIGIN);
    if (o && o.o && gone(o.o)) put(ORIGIN, "");
  }
  // Whose copy is this? Taking it for someone new drops the last person's.
  function claim(name){
    var me = who(), was = get(OF + name);
    if (was && was !== me) copies(function(uid){ return uid === was; });
    put(OF + name, me);
  }
  // ── Chosen here, not yet in the account ──
  // "The account's copy wins" took a choice back whenever the account hadn't
  // heard of it: a theme picked while the account was still loading (5 of 5), a
  // game's setting changed just before leaving the page (7 of 8), blanks opened
  // in Origin's last two seconds. So each choice is noted here until the account
  // confirms it, and for an hour the note wins over an older copy.
  var OWED = "tp_owed", OWED_MS = 3600000;
  function plain(v){   // the database gives keys back sorted, and leaves out what is empty
    if (v === null || v === undefined || typeof v !== "object") return v === undefined ? null : v;
    if (Array.isArray(v)) return v.map(plain);
    var o = {}; Object.keys(v).sort().forEach(function(k){ var x = plain(v[k]); if (x !== null && !(typeof x === "object" && !Object.keys(x).length)) o[k] = x; });
    return o;
  }
  function same(a, b){ return JSON.stringify(plain(a)) === JSON.stringify(plain(b)); }
  function owe(key, value){
    var me = who(); if (!me) return;   // a guest's choices stay on the device
    var m = json(OWED) || {};
    Object.keys(m).forEach(function(k){ if (!m[k] || Date.now() - m[k].at > 24 * OWED_MS) delete m[k]; });
    m[key] = { v: value, u: me, at: Date.now() };
    put(OWED, JSON.stringify(m));
  }
  function owed(key, ms){
    var m = json(OWED), o = m && m[key];
    return o && o.u === who() && Math.abs(Date.now() - o.at) < (ms || OWED_MS) ? o : null;
  }
  function paid(key, value){
    var m = json(OWED); if (!m || !m[key] || (value !== undefined && !same(m[key].v, value))) return;
    delete m[key]; put(OWED, Object.keys(m).length ? JSON.stringify(m) : "");
  }
  function forget(uid, why){
    drop("sessionStorage", THEIRS.room);
    if (why === "signedIn") return;   // a guest with an account now: still the same person
    drop("sessionStorage", THEIRS.tab);
    drop("localStorage", THEIRS.device);
    if (uid) copies(function(u){ return u === uid; });
  }

  // ── Leaving the room ──
  // Who takes over: the same order as the game's own (mpPickHeir, impPickSuccessor).
  function heirOf(room, id){
    var ps = room.players || {}, imp = room.game === "impostor";
    var list = Object.keys(ps).filter(function(k){ return k !== id && ps[k] && !ps[k].isBot; });
    var on = list.filter(function(k){ return ps[k].online !== false; });
    if (on.length || !imp) list = on;
    return list.sort(function(a, b){
      return (ps[b].isCoHost ? 1 : 0) - (ps[a].isCoHost ? 1 : 0) || (ps[a].joinedAt || 0) - (ps[b].joinedAt || 0) || (a < b ? -1 : 1);
    })[0] || "";
  }
  // Impostor's round lives on its host's device, so it ends with them and
  // counts for nobody (impLobbyUpdates: the round's fields, cleared).
  var ROUND = ["clues", "open", "revealOrder", "revealAt", "votes", "tie", "tiePick", "ready", "result", "stealPicks", "debateEndsAt", "voteEndsAt", "turnEndsAt", "stealEndsAt", "night", "gnight", "nightFrom", "nightEndsAt", "quiet", "taken", "saved", "morning", "stand", "standFrom", "standEndsAt", "decideFrom", "decideEndsAt", "choice", "will",
    "day", "days", "count", "size", "nights", "past", "last", "out", "ghost", "gchat", "notes", "guess", "turnPid", "clueNudge", "lastImpostorId", "categoryId", "categoryName", "grid", "turnOrder", "names"];
  function changes(room, id){
    var ps = room.players || {}, imp = room.game === "impostor", up = {}, lines = [], name = String((ps[id] || {}).name || "");
    lines.push([imp ? "imp.eventLeft" : "sd.leftRoom", { name: name }, name + " left the room"]);
    if (room.hostId === id){
      var heir = heirOf(room, id);
      if (!heir) return null;   // nobody is left in it: the room closes
      if (imp && room.status === "playing" && (room.imp || {}).phase !== "results"){
        Object.assign(up, lobbyAgain(room));
        lines.push(["imp.eventHostGoneRound", {}, "The host left, so that round doesn't count."]);
      }
      up.hostId = heir;
      up["players/" + heir + "/isHost"] = true;
      up["players/" + heir + "/isCoHost"] = false;
      up["players/" + heir + "/coHostSince"] = null;
      if (imp) up["imp/ask"] = null;
      lines.push(["sd.nowHost", { name: String(ps[heir].name || "") }, (ps[heir].name || "") + " is now the host"]);
    }
    Object.keys(up).forEach(function(k){ if (k.indexOf("players/" + id + "/") === 0) delete up[k]; });
    up["players/" + id] = null;
    return told(up, room, lines);
  }
  // what everybody reads in the lobby's chat goes with the change itself
  // Friends studying together (study-room.js) have no chat: their own pages say who came and went.
  function study(game){ var g = window.TPRoomsCore && TPRoomsCore.GAMES[game]; return !!(g && g.study); }
  function told(up, room, lines){
    if (study(room.game)) return up;
    lines.forEach(function(l){
      var m = { key: l[0], params: l[1], text: l[2], at: { ".sv": "timestamp" } };
      if (room.game === "impostor"){ m.from = "system"; m.name = ""; m.event = true; } else m.kind = "event";
      up["chat/" + db.ref("rooms").push().key] = m;
    });
    return up;
  }
  function lobbyAgain(room){
    var up = { status: "lobby", reveals: null };
    ROUND.forEach(function(k){ up["imp/" + k] = null; });
    up["imp/phase"] = "lobby";
    Object.keys(room.players || {}).forEach(function(k){ if (room.players[k] && room.players[k].spectator) up["players/" + k + "/spectator"] = false; });
    return up;
  }
  // ── A lobby where nobody is active any more ── (v2.506.0)
  // The owner, 26 Dec 2026: a lobby with no activity for 15 minutes closes, and says why.
  // The room carries when somebody was last active, and at which stage: quiet = { at, in }.
  // still-here.js keeps it, warns and closes; what it means stands here, for every page:
  // a lobby or results that have stood still for so long are over, also when every page in
  // the room was asleep and nobody has closed them yet. A count or a round never is: there
  // the stage has another name, so an old time says nothing. No time yet: not over.
  var QUIET_MS = 15 * 60000;
  function stage(room){
    var st = (room || {}).status, on = room.game === "impostor" && st === "playing" && (room.imp || {}).phase === "results" ? "results" : /^(lobby|finished|scoreboard)$/.test(st) ? st : "";
    return on && on + "|" + (room.round || 0);
  }
  function quietAt(room, now){   // when it closes; 0 = not at all
    var s = room && stage(room), q = s && room.quiet, ps = (room || {}).players || {};
    if (!q || q.in !== s || typeof q.at !== "number") return 0;
    // somebody who sits down is active too, before their page has said so (a clock of their own that is wrong counts for nothing)
    return Object.keys(ps).reduce(function(m, k){ var j = ps[k] && !ps[k].isBot && ps[k].joinedAt; return typeof j === "number" && j <= now + 3000 ? Math.max(m, j) : m; }, q.at) + QUIET_MS;
  }
  function quiet(room, now){   // by the server's clock only: without it nothing is over
    if (now === undefined) now = window.TPConn && TPConn.serverNow ? TPConn.serverNow() : null;
    var at = typeof now === "number" ? quietAt(room, now) : 0;
    return !!at && now >= at;
  }
  // A room that is gone, was closed, is being closed for everybody (host-menu.js), or in
  // which nobody has been active for 15 minutes: nobody goes into it, or back into it, any
  // more. The one place that says so.
  function over(room){ return !room || room.status === "closed" || !!room.closing || quiet(room); }
  function plainWeb(token){
    return function(path, method, body){
      var u = new URL(db.ref(path).toString());
      u.pathname += ".json"; u.searchParams.set("auth", token);
      return fetch(u.href, { method: method || "GET", body: body ? JSON.stringify(body) : undefined, cache: "no-store", keepalive: !!method });
    };
  }
  // true = the seat is free (or was already). before: the room has answered, so the line holds, and the seat goes next.
  function depart(code, id, token, before){
    if (!db || !code || !token) return Promise.resolve(false);
    var ask = plainWeb(token);
    return ask("rooms/" + code).then(function(r){
      if (!r.ok) return false;
      return r.json().then(function(room){
        if (!room || !(room.players || {})[id]) return true;
        if (before) before();
        var up = changes(room, id);
        if (up) return ask("rooms/" + code, "PATCH", up).then(function(x){ return x.ok; });
        // the room closes, and its invites go with it
        return ask("rooms/" + code, "DELETE").then(function(x){ return uninvite(code, ask).then(function(){ return x.ok; }); });
      });
    }).catch(function(){ return false; });
  }
  function uninvite(code, ask){
    var sent = json("rrgSentInvites") || {};
    return Promise.all(Object.keys(sent).filter(function(k){ return sent[k] === code; }).map(function(k){
      return Promise.resolve(ask("users/" + k.split("|")[0] + "/invites/" + code, "DELETE")).catch(function(){});
    }));
  }

  // Before a sign-out, while the person may still write to their own seat.
  function leave(user, why, from){
    var uid = user ? user.uid : "", guest = !user || !!user.isAnonymous;
    if (elsewhere(uid, from === undefined ? slot : from)) return Promise.resolve();
    var s = read(), held = page ? page.id() : "", own = function(id){ return !!id && (id === uid || (!ID.test(id) && (from === undefined || Number(from) === Number(slot)))); };
    var work = Promise.resolve();
    busy[uid] = true;
    if (own(held) || (s && own(s.playerId))){
      // this person's other tabs in the room let go quietly, with the reason
      put(NOTE, JSON.stringify({ id: own(held) ? held : s.playerId, why: why || "signedOut", at: Date.now() })); put(NOTE, "");
      if (own(held)) work = timed(page.leave(), 8000);
      else {
        clear();
        if (!s.away) work = timed(Promise.resolve(user ? user.getIdToken() : "").then(function(tok){ return depart(s.code, s.playerId, tok); }), 8000);
      }
    }
    return work.then(function(){
      var left = read(); if (left && own(left.playerId)) clear();
      forget(guest ? "" : uid, why);
      setTimeout(function(){ delete busy[uid]; }, 3000);
    });
  }
  // The person is gone and this page wasn't asked first.
  function gone(was, user){
    if (busy[was.uid] || elsewhere(was.uid, slot)) return;
    var why = user && was.guest && !user.isAnonymous ? "signedIn" : user && !user.isAnonymous ? "switched" : "signedOut";
    var s = read(), held = page && page.id() === was.uid, code = held ? page.code() : s && s.playerId === was.uid ? s.code : "";
    if (code){
      if (held) page.quiet();
      if (s && s.playerId === was.uid) clear();
      if (!held && s.away) code = "";
    }
    if (code){
      var way = timed(depart(code, was.uid, was.token), 4000);
      onWay = way; way.then(function(){ if (onWay === way) onWay = null; });
      way.then(function(ok){ if (held && page.id() === was.uid) page.reset(why, code, !ok); });
    }
    forget(was.guest ? "" : was.uid, why);
    if (why !== "signedIn") try { document.dispatchEvent(new CustomEvent("tp-person-left", { detail: { why: why } })); } catch(e){}
  }
  // A session that has ended (a new password set elsewhere, the account closed)
  // must sign this page out. Firebase means to do it when a new token is refused,
  // but its compat build loses that answer, so the page went on as that person
  // until the next one. Its own renewal runs five minutes before a token ends:
  // with four left it has been refused, so ask once more and act on the answer.
  function expires(t){ try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp * 1000; } catch(e){ return 0; } }
  function ended(now){
    var u = auth && auth.currentUser, left = seen && seen.token ? expires(seen.token) - Date.now() : Infinity;
    if (!u || (!now && left > 4 * 60000)) return Promise.resolve(false);
    return u.getIdToken(true).then(function(){ return false; }, function(e){
      // user-not-found, invalid-refresh-token: the account was deleted on another device
      if (["auth/user-disabled", "auth/user-token-expired", "auth/user-not-found", "auth/invalid-refresh-token", "auth/invalid-user-token"].indexOf(e && e.code) < 0 || auth.currentUser !== u) return false;
      return auth.signOut().then(function(){ return true; });
    });
  }
  window.addEventListener("storage", function(e){
    if (e.key === KEY) paint();
    if (e.key !== NOTE || !e.newValue || !page) return;
    var n = null; try { n = JSON.parse(e.newValue); } catch(err){}
    if (n && n.id && n.id === page.id() && (!n.code || n.code === page.code())){
      var code = page.code(), s = read();
      page.quiet(); page.reset(n.why, code, false);
      if (s && s.code !== code && !read()) put(KEY, JSON.stringify(s));   // the next room is remembered already: not ours to forget
    }
  });

  // ── One page a seat ── (v2.494.0)
  // The same person can open a room twice: a second tab, or the laptop after the
  // phone. Both pages held one seat and both played it. In Impostor the host's
  // second page has no cards, took that for "the host has gone" and ended every
  // round after three seconds; a player's second page couldn't open the card; and
  // in all three games two pages ran the bots and handed in answers for one seat.
  // Now the seat says which page sits in it (players/ID/page). The newest one does.
  // The older one sees another name there, hands over what only it knows (page.hand),
  // lets go without leaving the room, and says so: its code stays in the box.
  // A page only judges once the server has its own name, so the newest never gives way.
  var sat = null;
  function sit(ref){
    var mine = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), sure: false };
    sat = mine;
    ref.child("page").set(mine.id).then(function(){ mine.sure = true; }, function(){});
  }
  function passed(room){
    var to = page && sat && sat.sure && (((room || {}).players || {})[page.id()] || {}).page;
    if (!to || to === sat.id) return false;
    var code = page.code(), s = read(), t = null;
    sat = null;
    try { t = JSON.parse(sessionStorage.getItem("rrgSeatToken")); } catch(e){}
    page.quiet();
    timed(page.hand ? page.hand(room, to) : null, 2500).then(function(){
      if (page.code() !== code) return;
      page.reset("elsewhere", code, false);
      // The device still remembers the room: "Return to Session" brings the seat back here.
      // away: another device plays it, so signing out on this one takes nobody out of it.
      if (s && s.code === code && !read()){ if (t && t.token === s.seat) s.away = true; put(KEY, JSON.stringify(s)); }
      paint();
      // The pop-up was for whoever was looking. On a device left lying about, the reason still stands there later.
      setTimeout(function(){ if (!page.id() && page.say) page.say((typeof RRG !== "undefined" ? RRG : window.TPRoomHub).leftWords("elsewhere", code)); }, 7000);
    });
    return true;
  }

  // ── For one-lobby.js ── the person's own token, plain web requests, and leaving a room for another one
  function mine28(){ var u = auth && auth.currentUser; return u ? u.uid : ""; }
  function token(){ var u = auth && auth.currentUser; return u ? timed(u.getIdToken(), 6000) : Promise.resolve(""); }
  function look(path, method, body){   // what stands there; undefined = no answer
    if (!db) return Promise.resolve(undefined);
    return timed(token().then(function(t){
      if (!t) return undefined;
      return plainWeb(t)(path, method, body).then(function(r){ return r.ok ? r.json() : undefined; });
    }), 6000);
  }
  function moveOut(code, id, why){   // why: "moved" on to another lobby, or "left" by the menu on Return to Session
    return timed(token().then(function(t){
      return depart(code, id, t, function(){ put(NOTE, JSON.stringify({ id: id, code: code, why: why || "moved", at: Date.now() })); put(NOTE, ""); });
    }), 9000).then(function(ok){
      if (!ok) return false;
      var s = read(); if (s && s.code === code) clear();
      drop("sessionStorage", ["rrgSeatToken"]);
      return true;
    });
  }

  // ── Whoever runs the room ── from inside it (host-menu.js) and from any other page (session-menu.js)
  // The words a room is closed by. Closed for pages opened before v2.467.0 too: only the host may write
  // that; handed over in the same instant, it is a co-host's word. undefined = no answer.
  function shut(code, room, id, name, still){
    var up = { closing: { by: id, name: String(name || "").slice(0, 40), at: Date.now() } };
    if (room.hostId === id){ up.status = "closed"; up.closeReason = up.closedReason = "closed"; }
    return TPSeat.look("rooms/" + code, "PATCH", up).then(function(ok){
      return ok === undefined && up.status && (!still || still()) ? TPSeat.look("rooms/" + code, "PATCH", { closing: up.closing }) : ok;
    }).then(function(ok){ return ok === undefined ? undefined : up; });
  }
  /* The room itself goes: the host's page deletes it. A moment later the closer looks once
     more: the role may have changed hands in the same instant, and with the host away for
     more than 45 seconds the rules let the others. Until then what is left is only a mark that
     lets nobody in; a host's page that comes back clears it too (hostedRoom, app-common.js). */
  var GONE_MS = 46000;
  function sweep(code, id, host, closer, now){
    var path = "rooms/" + code, wait = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }, drop = function(){ return TPSeat.look(path, "DELETE"); };
    var gone = function(room){ var h = (room.players || {})[room.hostId]; return !h ? GONE_MS : h.online === false && typeof h.offlineSince === "number" ? now() - h.offlineSince : -1; };
    var again = async function(){
      var room = await TPSeat.look(path), ms; if (!room || !room.closing) return;   // the code may be somebody else's room by now
      if (room.hostId === id) return drop();
      ms = gone(room); if (!closer || ms < 0) return;
      if (ms < GONE_MS){ await wait(GONE_MS - ms); room = await TPSeat.look(path); if (!room || !room.closing || gone(room) < GONE_MS) return; }
      await TPSeat.look(path, "PATCH", { status: "closed" }); return drop();
    };
    return Promise.resolve(host ? drop() : 0).then(function(){ return wait(1500); }).then(again).catch(function(){});
  }
  // Hands may change in a lobby and on results, never in a round: there the host's page runs it.
  function handsFree(room){ return !!room && !!stage(room); }
  // The games' own two changes of roles, line in the chat included. null = not now, or not for them.
  function sharing(room, me, id, on){
    var p = (room.players || {})[id], up = {}, name = String((p || {}).name || "");
    if (!p || p.isBot || id === me || room.hostId !== me || !!p.isCoHost === on) return null;
    up["players/" + id + "/isCoHost"] = on; up["players/" + id + "/coHostSince"] = on ? Date.now() : null;
    return told(up, room, [[on ? "sd.nowCoHost" : "sd.noLongerCoHost", { name: name }, name + (on ? " is now a co-host" : " is no longer a co-host")]]);
  }
  function giving(room, me, id){
    var p = (room.players || {})[id], up = { hostId: id }, name = String((p || {}).name || "");
    if (!p || p.isBot || p.online === false || id === me || room.hostId !== me || !handsFree(room)) return null;
    up["players/" + id + "/isHost"] = true; up["players/" + id + "/isCoHost"] = false; up["players/" + id + "/coHostSince"] = null;
    up["players/" + me + "/isHost"] = false; up["players/" + me + "/isCoHost"] = true; up["players/" + me + "/coHostSince"] = Date.now();
    if (room.game === "impostor") up["imp/ask"] = null;
    return told(up, room, [["sd.nowHost", { name: name }, name + " is now the host"]]);
  }

  // ── How many can play ──
  // The owner, 28 Dec 2026: "'up to 10 players' can be a different colour to stand out in the activity descriptions". THE ONE
  // PLACE for these numbers: the rooms themselves, Home's cards, the window behind a cover, each game's first page, "room is
  // full" and the handbook all read them here. Change one, then run node tools/handbook.js and read what it asks for.
  // Never type such a number into a sentence: tests/check-v2-how-many.js fails for it. { fewest a round needs, most a room holds }
  /* the village (square.html): the one switch. false: no way leads there any more, and the page itself goes Home */
  window.TP_SQUARE = true;
  /* where somebody stood in the world, for the way back (the owner, 29 Dec 2026: "when I go back to menu while I was in the overworld is there a button to go
     back to original spot?"; 30 Dec: "wherever a user is last, they should appear there when going back to overworld"). ONE RULE for every way out, the menu, a
     door, the garage, the phone's back button, the app put away: the spot stays until they come back, a month later too. A copy is on the device, one on the
     account (users/<uid>/prefs/worldSpot, which only its owner reads and writes), so another device knows it. The newest one counts.
       get()      { in: "village", p: the place's name in square.js, x, z, q, r: rides, t, u: whose } or null      far()   the same, but only when it is outside the village
       keep(o)    on this device, as often as one likes      send()   what the account doesn't know yet: when somebody leaves or puts the page away, never while they walk
       hear(v)    what the account says (app-common.js)      heard(ms)   a promise: it has said so, or there is no account, or ms are over
       rest()     nothing more from this page: the fresh start before Live has just come (fresh.js). A spot from before it is nobody's, and one the account had and has no more is forgotten here too
       now()      the time all of this goes by      on(f)   it changed, here or in another page of the site
     Whoever adds a place to come back to gives it its own "in"; square.html goes by it */
  window.TPSpot = (function(){
    var K = "tp_sq_at", KEY = "worldSpot", R = 104 /* the village's fence, as in world-ground.js */, L = [], sent = 0, told = false, wait = [], had = "", off = false; function tell(){ L.forEach(function(f){ f(); }); }
    function now(){ var s = window.TPConn && TPConn.serverNow ? TPConn.serverNow() : null; return s === null || s === undefined ? Date.now() : s; }
    function good(o){ return o && typeof o === "object" && isFinite(parseFloat(o.x)) && isFinite(parseFloat(o.z)) && isFinite(parseFloat(o.q)) && Math.abs(o.x) < 2000 && Math.abs(o.z) < 2000 && o.t > (window.TPFresh && TPFresh.moment ? TPFresh.moment() : 0) ? { in: String(o.in || "village"), p: String(o.p || ""), x: +o.x, z: +o.z, q: +o.q, r: o.r ? 1 : 0, t: Math.min(+o.t, now()), u: String(o.u || "") } : null; }
    /* a copy somebody else left here is nobody's: two accounts can share a device. A guest's own goes with them into their account */
    function mine(){ var o = good(json(K)); return o && (!o.u || o.u === who()) ? o : null; }
    function put_(o){ put(K, JSON.stringify(o)); tell(); }
    function get(){ return window.TP_SQUARE === false ? null : mine(); }
    function plain_(o){ return { in: o.in, p: o.p, x: o.x, z: o.z, q: o.q, r: o.r, t: o.t }; }
    return { KEY: K, NAME: KEY, told: tell, now: now, get: get, far: function(){ var o = get(); return o && o.x * o.x + o.z * o.z > R * R ? o : null; },
      rest: function(){ off = true; }, keep: function(o){ if (off) return; o.t = now(); o.u = who(); put_(o); }, clear: function(){ put(K, ""); tell(); }, on: function(f){ L.push(f); },
      /* a plain web request that outlives the page: the live line is gone by then. Without a word from the sign-in yet, the note on the device goes up the next time (hear) */
      send: function(){ var o = mine(), u = who(); if (off || !o || !u || o.t <= sent || !db || !seen || seen.uid !== u || !seen.token) return false; sent = o.t; var at = "users/" + u + "/prefs/" + KEY, no = function(){ sent = 0; }; try { plainWeb(seen.token)(at, "PUT", plain_(o)).then(function(r){ if (!r.ok) no(); }, no); } catch(e){ db.ref(at).set(plain_(o)).catch(no); } return true; },
      hear: function(v){ if (v) had = who(); else if (had && had === who()){ had = ""; put(K, ""); tell(); } var a = good(v), o = mine(); if (a) sent = Math.max(sent, a.t); if (a && (!o || a.t > o.t)){ a.u = who(); put_(a); } else if (o && (!a || o.t > a.t)){ sent = a ? a.t : 0; if (!this.send()) setTimeout(this.send, 3000); } told = true; wait.splice(0).forEach(function(f){ f(); }); },
      heard: function(ms){ return Promise.race([settled().then(function(){ return told || !who() ? 0 : new Promise(function(r){ wait.push(r); }); }), new Promise(function(r){ setTimeout(r, ms); })]); } };
  })();
  var ROOMS = {
    showdown: { fewest: 1, most: 30 },   // Fast & Victorious. Above ten: teams, one race, big-room.js. THE WAY BACK in one step: 10 here and in the next line
    stamp:    { fewest: 1, most: 30 },   // Stamp the Word
    impostor: { fewest: 3, most: 10 },
    where:    { fewest: 1, most: 30 },   // "What's that verse again?"
    origin:   { fewest: 1, most: 10 }    // studying together
  };
  function many(which){
    var r = ROOMS[which], ko = document.documentElement.getAttribute("lang") === "ko", who = which === "origin" ? " people" : " players"; if (!r) return "";
    return r.fewest > 1 ? (ko ? r.fewest + "명부터 " + r.most + "명까지" : r.fewest + " to " + r.most + who) : (ko ? "최대 " + r.most + "명" : "Up to " + r.most + who);
  }
  function manyHTML(which){ var w = many(which); return w && '<span class="tp-ic tp-ic-users" aria-hidden="true"></span><span>' + w + "</span>"; }
  // every <… class="how-many" data-players="stamp"> in the page, or in this part of it
  function manyIn(at){ [].forEach.call((at || document).querySelectorAll("[data-players]"), function(e){ var h = manyHTML(e.getAttribute("data-players")); if (e._many !== h) e.innerHTML = e._many = h; }); }

  window.TPSeat = {
    ROOMS: ROOMS, many: many, manyHTML: manyHTML, manyIn: manyIn,
    watch: function(a, database, at){
      auth = a; db = database; slot = at === undefined ? null : at;
      setInterval(ended, 60000, false);
      auth.onIdTokenChanged(function(user){
        var was = seen, uid = user ? user.uid : "";
        if (!user) seen = null;
        else {
          if (!was || was.uid !== uid) seen = { uid: uid, guest: !!user.isAnonymous, token: "" };
          var mineNow = seen;
          user.getIdToken().then(function(t){ mineNow.token = t; }).catch(function(){});
        }
        known = true;
        waiters.splice(0).forEach(function(f){ f(); });
        if (was && was.uid !== uid) gone(was, user);
        tidy(); paint();
        setTimeout(tidy, 0);   // once the page has crossed them off the device's list
      });
    },
    page: function(o){ page = o; },
    here: function(){ return page && page.id() ? { code: page.code(), playerId: page.id(), live: true } : null; },   // the room this very page sits in
    letGo: function(){ return timed(page.leave(), 8000); },
    uid: mine28, look: look, moveOut: moveOut,
    shut: shut, sweep: sweep, uninvite: function(code){ return uninvite(code, look); }, handsFree: handsFree, sharing: sharing, giving: giving, GONE_MS: GONE_MS,
    leave: leave, mine: mine, who: who, settled: settled, claim: claim, clear: clear,
    owe: owe, owed: owed, paid: paid, same: same,
    leaving: function(){ return onWay; },   // a seat being given up: the page moves on after it
    over: over, stage: stage, quiet: quiet, quietAt: quietAt, QUIET_MS: QUIET_MS, open: function(seat){ return !!seat && seat.online !== false; },   // a page sits in it right now
    sit: sit, passed: passed,
    ofOther: function(name){ var w = get(OF + name); return !!w && w !== who(); },
    shows: function(){ return !!mine(); },
    onChange: function(f){ cbs.push(f); },
    _ended: ended, _heirOf: heirOf, _changes: changes, _lobbyAgain: lobbyAgain, THEIRS: THEIRS, COPIES: COPIES
  };
})();
