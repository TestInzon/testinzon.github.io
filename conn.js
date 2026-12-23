/* conn.js — v2.52.0 · connect to Firebase only when needed, and a kind
   "busy" note when the database can't be reached.
   ─────────────────────────────────────────────────────────────────
   The owner, 23 Dec 2026 (a thumbs-up to: connect only when needed, and a
   "13 Pages is full right now, trying again" screen). The free plan
   allows 100 live database connections at once, and every open tab
   holds one, even a forgotten one. So:
   · A tab holds a live connection only while something needs it: a
     signed-in account (profile, friends, invites, saving progress), a
     match or lobby the player is in, or the moments around creating,
     joining or restoring a room. A guest on Home or Origin, or a guest
     playing solo, holds none.
   · Even then, a tab lets go when it has been hidden for 2 minutes or
     left untouched for 10, and takes the connection back the moment
     the player returns or touches the page. Firebase keeps any save
     made in between and sends it on reconnect.
   · A tab in a match or lobby NEVER lets go (hidden or idle), so
     nobody is dropped mid-match.
   · If a connection is wanted but hasn't come within 12 seconds while
     the device is online, a small note says 13 Pages is busy and that
     it's trying again (and that solo practice and Origin still work).
     It retries by itself, slower each time (15s, 30s, then every 60s),
     and "Try now" retries at once. Offline devices get a plain
     "you're offline" note instead. The note goes the moment the
     connection lands.
   No Firebase settings or rules change: this only decides when this
   page opens and closes its own connection (db.goOnline/goOffline).

   Pages call TPConn.attach(db, { wanted: fn, hold: fn }) once their
   database object exists; TPConn.need(ms) marks a short need (e.g. a
   Join press); window.__tpConnHold may also return true to hold. */
(function(){
  "use strict";
  var HIDDEN_MS = 2 * 60 * 1000, IDLE_MS = 10 * 60 * 1000, BUSY_AFTER_MS = 12000, BOOT_GRACE_MS = 8000;
  var dbs = [], online = true, connected = false, lastInput = Date.now(), hiddenSince = null;
  var needUntil = Date.now() + BOOT_GRACE_MS, wantedSince = Date.now();
  var retryTimer = null, retryStep = 0, busyShown = false, everConnected = false;

  function now(){ return Date.now(); }
  function anyFn(key){
    for (var i = 0; i < dbs.length; i++){ try { if (dbs[i].opts[key] && dbs[i].opts[key]()) return true; } catch(e){} }
    return false;
  }
  function holding(){
    try { if (typeof window.__tpConnHold === "function" && window.__tpConnHold()) return true; } catch(e){}
    return anyFn("hold");
  }
  function wanted(){ return holding() || now() < needUntil || anyFn("wanted"); }
  function shouldBeOnline(){
    if (holding()) return true;                     /* never drop a match or lobby */
    if (!wanted()) return false;
    if (hiddenSince !== null && now() - hiddenSince >= HIDDEN_MS) return false;
    if (hiddenSince === null && now() - lastInput >= IDLE_MS) return false;
    return true;
  }
  /* v2.75.0: before an idle or hidden tab lets its connection go,
     status.js leaves a "parked" note so friends see the player as
     Away rather than Offline. The note must reach the server first
     (a write made after goOffline waits for the next connect), so the
     release waits for it, at most RELEASE_WAIT_MS. A return in the
     meantime cancels the release (releaseGen). */
  var RELEASE_WAIT_MS = 2500, releaseGen = 0;
  function setOnline(on){
    if (on === online) return;
    online = on;
    var gen = ++releaseGen;
    if (on){
      dbs.forEach(function(d){ try { d.db.goOnline(); } catch(e){} });
      wantedSince = now();
      return;
    }
    clearRetry(); hideBusy();
    var go = function(){ if (gen !== releaseGen || online) return; dbs.forEach(function(d){ try { d.db.goOffline(); } catch(e){} }); };
    var p = null;
    try { if (connected && window.TPStatus && TPStatus.beforeRelease) p = TPStatus.beforeRelease(); } catch(e){ p = null; }
    if (!p || typeof p.then !== "function"){ go(); return; }
    var done = false, once = function(){ if (done) return; done = true; go(); };
    p.then(once, once);
    setTimeout(once, RELEASE_WAIT_MS);
  }
  function clearRetry(){ if (retryTimer){ clearTimeout(retryTimer); retryTimer = null; } }
  function scheduleRetry(){
    if (retryTimer) return;
    var waits = [15000, 30000, 60000];
    var ms = waits[Math.min(retryStep, waits.length - 1)] + Math.floor(Math.random() * 3000);
    retryStep++;
    retryTimer = setTimeout(function(){ retryTimer = null; retryNow(); }, ms);
  }
  function retryNow(){
    clearRetry();
    if (!online || connected) return;
    dbs.forEach(function(d){ try { d.db.goOffline(); d.db.goOnline(); } catch(e){} });
    wantedSince = now();
    setBusyText();
  }
  /* The note: small, glassy, bottom-centre, polite to screen readers. */
  var note = null;
  function texts(){
    var ko = (document.documentElement.lang || "").indexOf("ko") === 0;
    if (navigator.onLine === false) return ko
      ? { t: "지금 오프라인이에요.", s: "혼자 연습과 Origin은 계속 할 수 있어요. 다시 연결되면 바로 이어져요." }
      : { t: "You're offline right now.", s: "Solo practice and Origin still work. Everything picks up again when you're back online." };
    return ko
      ? { t: "13 Pages가 지금 붐벼요. 다시 연결하는 중…", s: "혼자 연습과 Origin은 계속 할 수 있어요.", b: "지금 다시 시도" }
      : { t: "13 Pages is busy right now. Trying again…", s: "Solo practice and Origin still work while you wait.", b: "Try now" };
  }
  function setBusyText(){
    if (!note) return;
    var x = texts();
    note.querySelector(".tpc-t").textContent = x.t;
    note.querySelector(".tpc-s").textContent = x.s;
    var b = note.querySelector(".tpc-b");
    b.hidden = !x.b; if (x.b) b.textContent = x.b;
  }
  function showBusy(){
    if (busyShown || !document.body) return;
    busyShown = true;
    if (!note){
      note = document.createElement("div");
      note.className = "tpc-note"; note.setAttribute("role", "status"); note.setAttribute("aria-live", "polite");
      note.innerHTML = '<span class="tpc-dot" aria-hidden="true"></span><span class="tpc-txt"><b class="tpc-t"></b><span class="tpc-s"></span></span><button type="button" class="tpc-b"></button>';
      note.querySelector(".tpc-b").addEventListener("click", function(){ retryStep = 0; retryNow(); });
      document.body.appendChild(note);
    }
    setBusyText();
    note.classList.add("on");
  }
  function hideBusy(){ busyShown = false; if (note) note.classList.remove("on"); }

  function tick(){
    var on = shouldBeOnline();
    setOnline(on);
    if (on && !connected && dbs.length){
      if (now() - wantedSince >= BUSY_AFTER_MS){ showBusy(); scheduleRetry(); }
    }
  }
  function onInput(){
    var was = lastInput; lastInput = now();
    if (!online && now() - was > 1000) tick();
  }
  ["pointerdown", "keydown", "touchstart", "wheel", "scroll"].forEach(function(ev){
    window.addEventListener(ev, onInput, { capture: true, passive: true });
  });
  var lastMove = 0;
  window.addEventListener("pointermove", function(){ var t = now(); if (t - lastMove > 2000){ lastMove = t; onInput(); } }, { passive: true });
  document.addEventListener("visibilitychange", function(){
    if (document.hidden) hiddenSince = now();
    else { hiddenSince = null; lastInput = now(); tick(); }
  });
  window.addEventListener("online", function(){ setBusyText(); retryStep = 0; retryNow(); });
  window.addEventListener("offline", setBusyText);
  setInterval(tick, 5000);

  window.TPConn = {
    attach: function(db, opts){
      if (!db) return;
      for (var i = 0; i < dbs.length; i++) if (dbs[i].db === db) return;
      dbs.push({ db: db, opts: opts || {} });
      if (!online){ try { db.goOffline(); } catch(e){} }
      try {
        db.ref(".info/connected").on("value", function(s){
          connected = !!(s && s.val());
          if (connected){ everConnected = true; retryStep = 0; clearRetry(); hideBusy(); }
          else if (online) wantedSince = now();
        });
      } catch(e){}
      setTimeout(tick, 0);
    },
    need: function(ms){ needUntil = Math.max(needUntil, now() + (ms || 60000)); tick(); },
    lastInput: function(){ return lastInput; },
    state: function(){ return { online: online, connected: connected, holding: holding(), wanted: wanted(), busy: busyShown }; },
    _tick: tick
  };
})();
