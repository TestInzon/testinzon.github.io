/* still-here.js — v2.110.0 · "Still here?" in a lobby
   ─────────────────────────────────────────────────────────────────
   The owner, 24 Dec 2026. The free plan allows 100 live connections. A
   lobby stays open for as long as anyone is in it, lunch included
   (the 30-minute limit that closed it on everyone is gone). Only when
   the site is full and someone is waiting to get in does a place go to
   them, from whoever has been away longest, 15 minutes at least
   (conn.js decides all of that). In a lobby that player is asked here
   first: no answer within a minute and they leave the room, told why,
   with one tap to go back.
   · Moving the mouse, touching, scrolling, chatting and changing the
     game settings all answer it, or keep it from coming up at all.
   · Lobbies only: a countdown or a match puts the question away. So
     does the person waiting getting in some other way.
   · Judged by the clock, never by counting ticks (a hidden tab runs
     its timers slowly).
   Shared by Stamp the Word, Fast & Victorious and Impostor:
     TPStill.watch({ inLobby, ref, code, playerId, me, leave, rejoin,
                     onClosed, setStatus }) */
(function(){
  "use strict";
  var ANSWER_MS = 60 * 1000;
  var opts = null, asked = null, askedAt = 0, shownLeft = -1, busy = false;
  var el = null, title = "", hideTimer = null, back = null;

  function now(){ return Date.now(); }
  function t(k, p){ return RRG.t(k, p); }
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
    el.querySelector(".still-yes").addEventListener("click", function(){ if (el.dataset.mode === "asked") rejoin(); else answer(); });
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
    var me = opts.me && opts.me();
    if (me) el.querySelector(".still-av").innerHTML = avatarHTML(me);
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

  function paint(){
    var left = Math.max(0, Math.ceil((askedAt + ANSWER_MS - now()) / 1000));
    if (left === shownLeft) return;
    shownLeft = left;
    words(t("still.title"), t("still.body", { n: left }), t("still.yes"));
    el.querySelector(".still-n").textContent = left;
    el.querySelector(".still-ring").style.strokeDashoffset = 100 - left * 100000 / ANSWER_MS;
    el.classList.toggle("late", left <= 10);
    if (left <= 10 && left > 0) sound("tick");
  }
  /* conn.js asks. a = { still: is their place still needed?, no: they are
     here, done: they have left } */
  function ask(a){
    if (busy || askedAt || !opts.inLobby()){ a.no(); return; }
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
      if (!room || room.status === "closed") return true;
      if (people(room).length || room.hostId !== me) return false;
      return ref.remove().then(function(){ return true; });
    });
    return !!(await Promise.race([look, new Promise(function(ok){ setTimeout(ok, 8000); })]));
  }
  async function rejoin(){
    var code = el.dataset.code;
    hide();
    if (code) await opts.rejoin(code);
  }

  function tick(){
    if (!opts || busy) return;
    if (el && !el.hidden && el.dataset.mode === "asked" && opts.inLobby()) hide();
    if (!askedAt) return;
    if (!opts.inLobby()){ askedAt = 0; asked.no(); hide(); }
    else if (TPConn.lastInput() > askedAt) answer();
    else if (!asked.still()){ askedAt = 0; asked.no(); hide(); }
    else if (now() - askedAt >= ANSWER_MS) free();
    else paint();
  }
  window.TPStill = { watch: function(o){ if (opts) return; opts = o; TPConn.lobby({ here: o.inLobby, ask: ask }); setInterval(tick, 500); document.addEventListener("visibilitychange", tick); } };
})();
