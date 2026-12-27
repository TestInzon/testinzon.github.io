/* still-here.js — v2.506.0 · "Still here?" in a lobby, and a lobby that
   closes when nobody is there any more
   ─────────────────────────────────────────────────────────────────
   1. A LOBBY WHERE NOBODY IS ACTIVE CLOSES FOR EVERYONE. The owner,
   26 Dec 2026: "ensure when a lobby hasn't had activity in the past 15
   minutes (no one moving their mouse in it or anything) please close the
   lobby and announce the lobby was closed due to inactivity". (This takes
   the place of 24 Dec, when a lobby stayed open as long as anyone sat in it.)
   · Active is any real person in the room moving the mouse, touching,
     scrolling, typing, chatting, changing a setting or coming in. One keeps
     it open for all. Bots don't count.
   · It counts in the lobby and on the results. A count or a round is never
     closed by it, and the 15 minutes start afresh when one ends.
   · In the last minute everybody sees a window with a countdown. Any
     movement, tap or key by anybody closes the window, for all.
   · Then the room is closed in one step on the server, and only if it is
     still quiet there: somebody moving, joining or starting in the same
     instant wins or loses as a whole. What stays of it is a small mark that
     says why (closing.why = "quiet"), so whoever comes back later, by code,
     link or a tab that slept, reads the same reason. The host's device
     clears it away after a day (clearHostedRooms).
   · How the pages know of each other: rooms/CODE/quiet = { at, in }, when
     somebody was last active and at which stage of the room. Each page knows
     its own last touch (conn.js); it writes only when the time standing there
     is two minutes old and it knows a newer one, so a busy lobby costs one
     small write in two minutes, however many play. No place, no Firebase rule.
   · By the server's clock, never by counting ticks. A touch counts only while
     the lobby was still open: a page that slept past the end doesn't bring it
     back by waking up (TPSeat.quiet says the same to every other page).

   2. THE SITE IS FULL. The owner, 24 Dec 2026. The free plan allows 100 live
   connections. Only when they are all taken and someone is waiting to get in
   does a place go to them, from whoever has been away longest, 15 minutes at
   least (conn.js decides all of that). In a lobby that others keep open that
   player is asked here first: no answer within a minute and they leave the
   room, told why, with one tap to go back.
   · Moving the mouse, touching, scrolling, chatting and changing the
     game settings all answer it, or keep it from coming up at all.
   · A countdown or a match puts the question away. So does the person
     waiting getting in some other way.
   Shared by Stamp the Word, Fast & Victorious and Impostor:
     TPStill.watch({ inLobby, room, ref, code, playerId, me, leave, rejoin,
                     create, onClosed, setStatus })
     TPStill.ended(code)   the window that says a lobby closed because nobody
                           was active (host-menu.js, TPHost.closed and late)
     TPStill.says()        that window is up */
(function(){
  "use strict";
  var ANSWER_MS = 60 * 1000;
  var opts = null, asked = null, askedAt = 0, shownLeft = -1, busy = false;
  var el = null, title = "", hideTimer = null, back = null;

  function now(){ return Date.now(); }
  function hub(){ return typeof RRG !== "undefined" ? RRG : window.TPRoomHub; }   /* Origin loads no app-common.js: there study-room.js stands in for it */
  function t(k, p){ return opts && opts.t ? opts.t(k, p) : hub().t(k, p); }
  function sound(n){ try { if (window.TPSfx) TPSfx.play(n); } catch(e){} }
  function here(room, id){ var p = ((room || {}).players || {})[id]; return !!p && !p.isBot && p.online !== false; }
  function people(room){ return Object.keys((room || {}).players || {}).filter(function(id){ return here(room, id); }); }

  function build(){
    if (el) return;
    el = document.createElement("div");
    el.className = "still-ask"; el.hidden = true;
    el.innerHTML =
      '<div class="still-card" role="alertdialog" aria-modal="true" aria-labelledby="stillT" aria-describedby="stillP">' +
        '<div class="still-face"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="still-track" cx="60" cy="60" r="52"/><circle class="still-ring" cx="60" cy="60" r="52" pathLength="100"/></svg><span class="still-av"></span><b class="still-n" aria-hidden="true"></b></div>' +
        '<h2 class="still-t" id="stillT"></h2><p class="still-p" id="stillP"></p>' +
        '<div class="still-btns"><button type="button" class="primary still-yes"></button><button type="button" class="still-no"></button></div>' +
      '</div>';
    document.body.appendChild(el);
    el.querySelector(".still-yes").addEventListener("click", function(){ var m = el.dataset.mode; if (m === "asked") rejoin(); else if (m === "ended"){ hide(); opts.create(); } else if (m === "quiet") quietTick(); else answer(); });
    el.querySelector(".still-no").addEventListener("click", hide);
    el.addEventListener("keydown", function(e){
      if (e.key === "Escape"){ e.stopPropagation(); hide(); }
      if (e.key === "Tab"){
        var bs = [].filter.call(el.querySelectorAll("button"), function(b){ return !b.hidden; });
        var i = bs.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
        e.preventDefault(); bs[(i + bs.length) % bs.length].focus();
      }
    });
  }
  function words(head, body, yes, no){
    el.querySelector(".still-t").textContent = head;
    el.querySelector(".still-p").textContent = body;
    el.querySelector(".still-yes").textContent = yes;
    var b = el.querySelector(".still-no"); b.hidden = !no; b.textContent = no || "";
  }
  function show(mode){
    build();
    clearTimeout(hideTimer);
    if (el.hidden){ back = document.activeElement; el.hidden = false; void el.offsetWidth; }
    el.dataset.mode = mode;
    /* whoever comes by an old link has no seat, so no player: their own face all the same */
    var me = (opts.me && opts.me()) || (hub().identity && (hub().identity() || (typeof rrgCachedIdentity === "function" && rrgCachedIdentity())));
    el.querySelector(".still-av").innerHTML = (typeof avatarHTML === "function" ? avatarHTML : hub().face)(me);
    el.classList.add("on");
    try { el.querySelector(".still-yes").focus({ preventScroll: true }); } catch(e){}
  }
  function hide(){
    if (title){ document.title = title; title = ""; }
    if (!el || el.hidden) return;
    el.classList.remove("on");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function(){ el.hidden = true; }, 220);
    try { if (back && back.isConnected) back.focus({ preventScroll: true }); } catch(e){}
    back = null;
  }
  function answer(){ if (!askedAt) return; askedAt = 0; asked.no(); hide(); sound("confirm"); }

  function paint(){ count(Math.max(0, Math.ceil((askedAt + ANSWER_MS - now()) / 1000)), ANSWER_MS, "still.title", "still.body", "still.yes"); }
  function count(left, of, head, body, yes){
    if (left === shownLeft) return;
    shownLeft = left;
    words(t(head), t(body, { n: left }), t(yes));
    el.querySelector(".still-n").textContent = left;
    el.querySelector(".still-ring").style.strokeDashoffset = 100 - left * 100000 / of;
    el.classList.toggle("late", left <= 10);
    if (left <= 10 && left > 0) sound("tick");
  }
  /* conn.js asks. a = { still: is their place still needed?, no: they are
     here, done: they have left } */
  function ask(a){
    if (busy || askedAt || !opts.inLobby() || up("quiet")){ a.no(); return; }   /* the lobby itself is about to close */
    asked = a; askedAt = now(); shownLeft = -1;
    show("asking"); paint();
    if (!title) title = document.title;
    document.title = "● " + t("still.title");
    sound("ready");
  }

  /* Their place is freed. The page's own Leave does it, so a host hands the
     room on in the usual order, and an empty room is removed. */
  async function free(){
    busy = true; askedAt = 0;
    var code = opts.code(), ref = opts.ref(), me = opts.playerId(), gone = false;
    TPConn.holdFor(20000);   /* until the room has been told */
    try {
      await Promise.race([Promise.resolve(opts.leave()), new Promise(function(r){ setTimeout(r, 8000); })]);
      gone = await tidy(ref, me);
      if (gone && opts.onClosed) opts.onClosed(code);
    } catch(e){}
    TPConn.holdFor(0); asked.done();
    var why = t(gone ? "still.closed" : "still.freed", { code: code });
    if (opts.setStatus) opts.setStatus(why);
    document.title = title || document.title; title = "";
    show("asked");
    el.classList.remove("late");
    el.querySelector(".still-n").textContent = "";
    el.dataset.code = gone ? "" : code;
    words(t("still.freedTitle"), why, gone ? t("still.ok") : t("still.rejoin", { code: code }), gone ? "" : t("still.later"));
    sound("leave");
    busy = false;
  }
  /* Is the room gone? If it was handed to us while we were leaving, and
     nobody else is here, it is ours to remove. (With people still here,
     one of them takes over: their page sees that the host's seat is gone.) */
  async function tidy(ref, me){
    if (!ref) return false;
    var look = ref.once("value").then(function(s){
      var room = s.val();
      if (TPSeat.over(room)) return true;
      if (people(room).length || room.hostId !== me) return false;
      return ref.remove().then(function(){ return true; });
    });
    return !!(await Promise.race([look, new Promise(function(ok){ setTimeout(ok, 8000); })]));
  }
  function up(mode){ return !!el && !el.hidden && el.classList.contains("on") && el.dataset.mode === mode; }

  /* ── 1 · nobody active ── */
  var WARN_MS = 60 * 1000, MARK_MS = 2 * 60 * 1000, GRACE_MS = 1000;
  var q = { code: "" };   /* key: the room's stage, last: my last touch that counts, both in the server's time */
  function stageOf(room){ return TPSeat.stage(room) || "on|" + (room.round || 0); }
  function quietTick(){
    var room = opts.room(), t0 = TPConn.serverNow();
    if (!room || TPSeat.over({ status: room.status, closing: room.closing }) || t0 === null){ if (!room) q = { code: "" }; if (up("quiet")) hide(); return; }
    var code = opts.code(), key = stageOf(room), mark = room.quiet && room.quiet.in === key ? room.quiet.at : 0, input = t0 - (now() - TPConn.lastInput());
    if (q.code !== code) q = { code: code, key: key, last: input };         /* coming in is being here */
    else if (q.key !== key){ q.key = key; q.last = mark ? 0 : t0; }         /* a round began or ended: a new wait, once for all */
    /* a touch counts if the lobby was still open then */
    if (input > q.last && input - Math.max(mark, q.last) <= TPSeat.QUIET_MS) q.last = input;
    /* a line that is down, or a picture of the room that may be old, judges nothing */
    if (!TPConn.state().connected){ if (up("quiet")) hide(); return; }
    if (window.TPLive && !TPLive.known()){ TPLive.still(); if (up("quiet")) hide(); return; }
    var shown = up("quiet"), end = TPSeat.stage(room) ? Math.max(TPSeat.quietAt(room, t0), q.last + TPSeat.QUIET_MS) : 0, left = end - t0;
    if (q.last > mark && (!mark || end && (shown || t0 - mark >= MARK_MS))) save(room, code, key, shown); else q.at = 0;
    if (!end || !mark && !q.saved || left > WARN_MS){ if (shown){ hide(); sound("confirm"); } return; }
    if (left > 0){ warn(Math.ceil(left / 1000)); return; }
    if (shown) warn(0);
    /* the host's page first, then the others one after another */
    if (-left >= GRACE_MS + 1500 * turn(room)) end_(code);
  }
  function turn(room){
    var me = opts.playerId(), ids = people(room).sort(function(a, b){ return (b === room.hostId) - (a === room.hostId) || (a < b ? -1 : 1); });
    return Math.max(0, ids.indexOf(me));
  }
  /* My last touch, for everybody. The newest one stands, whoever writes last. */
  function save(room, code, key, hurry){
    if (q.busy > now()) return;
    if (!q.at || hurry) q.at = now() + (hurry || room.hostId === opts.playerId() ? 0 : 500 + Math.random() * 2500);   /* one of ten is enough */
    if (now() < q.at) return;
    var mine = q, last = q.last, done = function(ok){ mine.busy = 0; if (ok) mine.saved = true; };
    q.at = 0; q.busy = now() + 8000;
    opts.ref().child("quiet").transaction(function(cur){
      if (cur && cur.in === key && cur.at >= last) return;
      return { at: Math.round(last), in: key };
    }, undefined, false).then(function(){ done(true); }, function(){ done(false); });
  }
  function warn(n){
    if (!up("quiet")){
      if (askedAt){ askedAt = 0; asked.no(); }
      shownLeft = -1; show("quiet"); sound("ready");
      if (!title) title = document.title;
      document.title = "● " + t("quiet.title");
    }
    count(n, WARN_MS, "quiet.title", "quiet.body", "quiet.stay");
  }
  /* The room ends for everybody, in one step: what stands on the server is looked at once
     more there. The rules let only the host write "closed"; for the pages the mark counts. */
  function end_(code){
    if (q.ending > now()) return;
    q.ending = now() + 5000;
    var me = opts.playerId();
    opts.ref().transaction(function(cur){
      if (!cur) return cur;
      if (cur.closing || cur.status === "closed" || !TPSeat.quiet(cur, TPConn.serverNow())) return;
      var left = { hostId: cur.hostId, status: cur.status, round: cur.round || 0, players: {}, quiet: cur.quiet, closing: { by: "", name: "", at: Math.round(TPConn.serverNow()), why: "quiet" } };
      ["game", "createdAt"].forEach(function(k){ if (cur[k] !== undefined) left[k] = cur[k]; });
      Object.keys(cur.players || {}).forEach(function(id){ var p = cur.players[id], s = left.players[id] = {}; ["name", "isHost", "isBot", "online", "offlineSince", "joinedAt"].forEach(function(k){ if (p[k] !== undefined) s[k] = p[k]; }); });
      if (cur.hostId === me){ left.status = "closed"; left.closeReason = left.closedReason = "closed"; }
      return left;
    }, undefined, false).catch(function(){});
    /* every page, this one too, hears of it from the room (host-menu.js, closed) */
  }
  /* A phone being locked or a tab being left: what I did last goes along now. */
  function leaving(){
    var room = opts.room();
    if (!document.hidden || !room || q.code !== opts.code() || !TPConn.state().connected) return;
    var key = stageOf(room), mark = room.quiet && room.quiet.in === key ? room.quiet.at : 0;
    quietTick();
    if (q.last > mark + 10000){ q.busy = 0; save(room, q.code, key, true); }
  }
  /* Why the lobby is gone, until they have read it, with the way to a new one. */
  function ended(code){
    askedAt = 0; q = { code: "" };
    if (title){ document.title = title; title = ""; }
    show("ended"); el.classList.remove("late"); el.querySelector(".still-n").textContent = "";
    words(t("quiet.endedTitle"), t("quiet.ended", { code: code, min: TPSeat.QUIET_MS / 60000 }), t("quiet.again"), t("still.later"));
    if (document.hidden){ title = document.title; document.title = "● " + t("quiet.endedTitle"); }
    sound("leave");
  }

  async function rejoin(){
    var code = el.dataset.code;
    hide();
    if (code) await opts.rejoin(code);
  }

  function tick(){
    if (!opts || busy) return;
    if ((up("asked") || up("ended")) && opts.inLobby()) hide();
    quietTick();
    if (!askedAt) return;
    if (!opts.inLobby()){ askedAt = 0; asked.no(); hide(); }
    else if (TPConn.lastInput() > askedAt) answer();
    else if (!asked.still()){ askedAt = 0; asked.no(); hide(); }
    else if (now() - askedAt >= ANSWER_MS) free();
    else paint();
  }
  window.TPStill = { watch: function(o){ if (opts) return; opts = o; TPConn.lobby({ here: o.inLobby, ask: ask }); setInterval(tick, 500); document.addEventListener("visibilitychange", function(){ tick(); leaving(); }); }, ended: ended, says: function(){ return up("ended"); } };
})();
