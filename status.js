/* status.js — v2.75.0 · the player's online status, shared by the hub
   (app-common.js) and Origin (origin.html, which loads no app-common).
   ─────────────────────────────────────────────────────────────────
   The owner, 23 Dec 2026: "allow users to change their Online status…
   Away in orange, Grey as if Offline, Red as if Busy… even if they
   are Green as in Available, and they selected Offline, they will
   actually never show up as Online or Orange or Red". Then: "when
   Busy, when popups are quiet they are still visible in home page
   and as a toast as usual".

   The four choices: available (green), away (orange), busy (red),
   offline ("Appear offline", grey). The choice lives with the
   account at users/<uid>/prefs/onlineStatus (owner-read, so it
   follows the player to every device), and is mirrored publicly at
   presence/<uid>/status for friends' clients. Appear offline also
   sets prefs/showStatus + profile/showStatus to false (the v2.21.1
   hide switch it replaces), so older clients that only know that
   switch hide the player too.

   APPEAR OFFLINE NEVER LEAKS. A page whose player chose it writes NO
   connection entry at all (presence/<uid>/conns stays empty from this
   client), and every reader goes through TPStatus.read, where any of
   status === "offline", showStatus === false or no live/parked
   connection means grey — before any colour is considered.

   AUTOMATIC AWAY (Available only; a status picked by hand never
   changes by itself). A page counts as idle after IDLE_MS without
   input. Two records carry it:
   · presence/<uid>/idle/<connId> = { at, ago } while a CONNECTED tab
     is idle (a lobby or match tab never lets its connection go).
     Removed on input; its onDisconnect removes it too.
   · presence/<uid>/parked/<connId> = { at, ago } written just BEFORE
     conn.js lets an idle or hidden tab's connection go (its saving
     rule for the free plan's 100 connections). The tab is still open
     but holds no connection, so without this record the player would
     drop straight to grey. Removed when the tab reconnects.
   at = server time of the write, ago = ms since the last input then,
   so the last input happened at (at - ago) in server time.
   The reader: any live, non-idle connection → green; live but all
   idle → orange; no live connection but a parked record younger than
   PARK_CAP_MS → green if the last input was under IDLE_MS ago, else
   orange; nothing → grey. A parked tab that is then closed cannot
   write anything (it holds no connection), so its record simply ages
   out after PARK_CAP_MS. */
(function(){
  "use strict";
  var STATUSES = ["available", "away", "busy", "offline"];
  var IDLE_MS = 10 * 60 * 1000;
  /* v2.82.0 (stale connections): a page that loaded this file writes
     its connection as { t: <server time> } and re-writes it every
     BEAT_MS while connected. A { t } entry with no check-in for
     BEAT_STALE_MS is a leftover (its page went without removing it,
     e.g. a tab whose sign-in ended elsewhere, so the database refused
     its "remove me on disconnect"), and readers ignore it. A plain
     number is a page from before this (the Live site, an old tab):
     it never checks in, so it keeps OLD_CONN_MS of grace, long enough
     that an open old-code tab is not shown offline. Nothing is
     deleted here; readers only look past leftovers. */
  var BEAT_MS = 5 * 60 * 1000, BEAT_STALE_MS = 15 * 60 * 1000, OLD_CONN_MS = 24 * 60 * 60 * 1000;
  function connLive(v, now){
    if (now === null) return true;
    if (v && typeof v === "object" && typeof v.t === "number") return now - v.t <= BEAT_STALE_MS && now - v.t >= -60000;
    if (typeof v === "number") return now - v <= OLD_CONN_MS && now - v >= -60000;
    return false;
  }
  var PARK_CAP_MS = 60 * 60 * 1000;
  var CACHE_PREFIX = "tp_online_status_";
  var STR = {
    "status.available":     { en: "Available", ko: "대화 가능" },
    "status.away":          { en: "Away", ko: "자리 비움" },
    "status.busy":          { en: "Busy", ko: "바쁨" },
    "status.offline":       { en: "Appear offline", ko: "오프라인으로 표시" },
    "status.seen.offline":  { en: "Offline", ko: "오프라인" },
    "status.sub.available": { en: "Friends see you online. After 10 minutes without activity you show as Away.", ko: "친구에게 대화 가능으로 보여요. 10분 동안 활동이 없으면 자리 비움으로 보여요." },
    "status.sub.away":      { en: "Friends see you as away until you change it.", ko: "바꿀 때까지 친구에게 자리 비움으로 보여요." },
    "status.sub.busy":      { en: "Friends see you as busy. Pop-ups stay quiet, and invites and requests still show on Home and as a toast.", ko: "친구에게 바쁨으로 보여요. 팝업은 조용해지고, 초대와 요청은 홈과 알림 메시지로 계속 보여요." },
    "status.sub.offline":   { en: "Friends always see you as offline, whatever you're doing.", ko: "무엇을 하든 친구에게 항상 오프라인으로 보여요." },
    "status.group":         { en: "Online status", ko: "온라인 상태" },
    "status.section":       { en: "Status", ko: "상태" },
    "status.saved":         { en: "Saved. Friends now see you as {status}.", ko: "저장했어요. 이제 친구에게 {status}(으)로 보여요." },
    "status.savedOffline":  { en: "Saved. Friends now always see you as offline.", ko: "저장했어요. 이제 친구에게 항상 오프라인으로 보여요." },
    /* v2.81.0: Origin's friends-online count (Origin loads no app-common). */
    "fo.title":             { en: "Friends online", ko: "온라인 친구" },
    "fo.all":               { en: "All friends", ko: "모든 친구" },
    "fo.btnLabel":          { en: "Friends online: {n}", ko: "온라인 친구: {n}명" }
  };
  function lang(l){ return l === "ko" ? "ko" : "en"; }
  function t(key, l, params){
    var e = STR[key]; if (!e) return key;
    var s = lang(l) === "ko" && e.ko ? e.ko : e.en;
    if (params) Object.keys(params).forEach(function(k){ s = s.split("{" + k + "}").join(params[k]); });
    return s;
  }
  function valid(s){ return STATUSES.indexOf(s) >= 0; }
  /* The chosen status from the two account prefs. A missing
     onlineStatus with the old hide switch off is Appear offline (the
     fold); either one saying hidden wins, so a stale or older-client
     write can only ever make the player MORE private. */
  function effective(onlinePref, showPref){
    if (onlinePref === "offline" || showPref === false) return "offline";
    return valid(onlinePref) ? onlinePref : "available";
  }
  function esc(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function keys(o){ return (o && typeof o === "object") ? Object.keys(o) : []; }
  /* THE READER RULE. raw = the presence/<uid> record; now = server
     time (null while unknown); showStatus = the profile's public
     mirror. legacyOnline = the hub's pre-v2.24.1 legacy reading of
     a record with no pv marker (passed in, so that rule stays in one
     place). Returns one of the four statuses. */
  function read(raw, now, showStatus, legacyOnline){
    if (showStatus === false) return "offline";
    if (!raw || typeof raw !== "object") return "offline";
    if (raw.status === "offline") return "offline";
    var allConns = raw.conns || {}, idle = raw.idle || {}, parked = raw.parked || {};
    var conns = keys(allConns).filter(function(k){ return connLive(allConns[k], now); });
    var mode = null; /* "active" | "idle" */
    if (conns.length){
      mode = conns.some(function(k){ return !idle[k]; }) ? "active" : "idle";
    } else {
      var best = null;
      keys(parked).forEach(function(k){
        var p = parked[k]; if (!p || typeof p.at !== "number") return;
        if (now !== null && (now - p.at > PARK_CAP_MS || now - p.at < -60000)) return;
        var la = p.at - (typeof p.ago === "number" ? p.ago : IDLE_MS);
        if (best === null || la > best) best = la;
      });
      if (best !== null) mode = (now !== null && now - best < IDLE_MS) ? "active" : "idle";
      /* The legacy reading only ever speaks for a pre-conns record (no
         pv marker); a conns-era record with no live conn is offline. */
      else if (legacyOnline && raw.pv !== 2) mode = "active";
    }
    if (mode === null) return "offline";
    if (raw.status === "busy") return "busy";
    if (raw.status === "away") return "away";
    return mode === "active" ? "available" : "away";
  }
  /* When will read() give a different answer with no new data?
     (A parked record crossing the 10-minute or the cap mark.) The
     hub re-reads its friends on a timer and redraws only on change,
     so this is informational; kept for tests. */
  function dotClass(st){ return st === "available" ? " on" : (valid(st) ? " st-" + st : ""); }
  /* v2.174.0 (the owner: the light "fades into that color"). Pages draw their
     bars and lists again whole, often right after a change, and a new dot has no
     old colour to fade from. So what each dot showed last is kept here, by name:
     "me", or the friend's uid. look() is for a dot being written as HTML, paintDot
     for one that stands there already. */
  var TURN_MS = 600, dots = {};
  function dotLook(st, key, from){
    var d = key && (dots[key] || (dots[key] = { st: st })), now = Date.now(), cls = dotClass(st);
    if (!d) return { cls: cls, style: "" };
    if (d.st !== st){ d.was = from || (valid(d.st) ? "var(--st-" + d.st + ")" : ""); d.at = now; d.st = st; }
    var gone = d.was ? now - d.at : TURN_MS;
    return gone < TURN_MS ? { cls: cls + " turn", style: "--was:" + d.was + ";animation-delay:-" + gone + "ms" } : { cls: cls, style: "" };
  }
  function paintDot(dot, st, key){
    if (!dot) return;
    if (dots[key] && dots[key].st === st && dot.classList.contains(dotClass(st).trim())) return;   /* a fade on its way isn't started over */
    var from = "", look;
    try { if (/\bpdot\b/.test(dot.className)) from = getComputedStyle(dot).backgroundColor; } catch(e){}
    look = dotLook(st, key, from);
    dot.className = "pdot"; dot.setAttribute("style", look.style);
    void dot.offsetWidth;
    dot.className = "pdot" + look.cls;
  }
  function seenLabel(st, l){ return st === "offline" ? t("status.seen.offline", l) : t("status." + st, l); }
  /* The picker, one component for every place it appears: the top-bar
     profile panel (compact) and Settings (with a line under each). */
  function pickerHTML(cur, opts){
    opts = opts || {}; var l = lang(opts.lang);
    var html = '<div class="status-pick' + (opts.compact ? " compact" : "") + '" role="radiogroup" aria-label="' + esc(t("status.group", l)) + '">';
    STATUSES.forEach(function(s){
      var on = s === cur;
      html += '<button type="button" class="sp-opt' + (on ? " sel" : "") + '" role="radio" aria-checked="' + (on ? "true" : "false") + '" data-status-pick="' + s + '">' +
        '<span class="sp-dot st-' + s + '" aria-hidden="true"></span>' +
        '<span class="sp-text"><b>' + esc(t("status." + s, l)) + "</b>" +
        (opts.compact ? "" : '<span class="sp-sub">' + esc(t("status.sub." + s, l)) + "</span>") + "</span>" +
        '<span class="sp-check" aria-hidden="true"></span></button>';
    });
    return html + "</div>";
  }
  function syncPickers(cur, root){
    try {
      (root || document).querySelectorAll(".status-pick [data-status-pick]").forEach(function(b){
        var on = b.getAttribute("data-status-pick") === cur;
        b.classList.toggle("sel", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
      });
    } catch(e){}
  }
  function cacheGet(uid){ try { var v = localStorage.getItem(CACHE_PREFIX + uid); return valid(v) ? v : null; } catch(e){ return null; } }
  function cacheSet(uid, st){ try { localStorage.setItem(CACHE_PREFIX + uid, st); } catch(e){} }

  /* ── The writer: this page's idle + parked records ── */
  var TS = function(){ return window.firebase && firebase.database ? firebase.database.ServerValue.TIMESTAMP : Date.now(); };
  var w = { db: null, uid: null, connId: null, chosen: null, registered: false, idleOn: false };
  var listeners = [];
  var localLast = Date.now();
  function lastInput(){
    try { if (window.TPConn && TPConn.lastInput) return TPConn.lastInput(); } catch(e){}
    return localLast;
  }
  function base(){ return w.db.ref("presence/" + w.uid); }
  function notify(){ listeners.forEach(function(fn){ try { fn(); } catch(e){} }); }
  function checkIdle(){
    var idle = Date.now() - lastInput() >= IDLE_MS;
    if (!w.registered || !w.db || !w.uid){ if (w.idleOn !== idle){ w.idleOn = idle; notify(); } return; }
    if (idle === w.idleOn) return;
    w.idleOn = idle;
    try {
      var ref = base().child("idle/" + w.connId);
      if (idle) ref.set({ at: TS(), ago: Date.now() - lastInput() }); else ref.remove();
    } catch(e){}
    notify();
  }
  /* Called by the page right after its connection entry is written
     (sign-in and every reconnect). */
  function onRegistered(db, uid, connId){
    w.db = db; w.uid = uid; w.connId = connId; w.registered = true; w.idleOn = false;
    try {
      var b = base();
      b.child("idle/" + connId).onDisconnect().remove();
      b.child("idle/" + connId).remove();
      b.child("parked/" + connId).remove();
      /* Tidy parked records that aged out (a parked tab that was
         closed); only our own node, which we may write. */
      b.child("parked").once("value").then(function(s){
        var v = s.val() || {}, now = Date.now();
        Object.keys(v).forEach(function(k){
          if (k !== connId && v[k] && typeof v[k].at === "number" && now - v[k].at > PARK_CAP_MS + 300000) b.child("parked/" + k).remove();
        });
      }).catch(function(){});
      tidyConns(db, b, connId);
    } catch(e){}
    checkIdle();
  }
  /* v2.83.0 (step 2, the owner's yes Dec 24): when a page registers, it
     clears its OWN player's leftover connections: the ones every
     reader already ignores (connLive false). Own node only (we may
     write it), never our own conn, never a live one. Uses server
     time so a wrong device clock can't delete a fresh entry. */
  function staleConnKeys(conns, now, ownId){
    var v = conns || {};
    return Object.keys(v).filter(function(k){ return k !== ownId && !connLive(v[k], now); });
  }
  function tidyConns(db, b, connId){
    db.ref(".info/serverTimeOffset").once("value").then(function(o){
      var off = Number(o.val()) || 0;
      return b.child("conns").once("value").then(function(s){
        var now = Date.now() + off;
        staleConnKeys(s.val(), now, connId).forEach(function(k){
          b.child("conns/" + k).remove().catch(function(){});
          b.child("idle/" + k).remove().catch(function(){});
        });
      });
    }).catch(function(){});
  }
  /* The page is going quiet (Appear offline, or sign-out): remove this
     page's idle and parked records, plus every one THIS BROWSER
     minted when prefix is given (sign-out covers its other tabs). */
  function onUnregistered(prefix){
    var b = w.db && w.uid ? base() : null;
    w.registered = false; w.idleOn = false;
    if (!b) return Promise.resolve();
    var cid = w.connId;
    try { b.child("idle/" + cid).onDisconnect().cancel(); } catch(e){}
    return b.transaction(function(cur){
      if (!cur || typeof cur !== "object") return cur;
      ["idle", "parked"].forEach(function(node){
        if (!cur[node] || typeof cur[node] !== "object") return;
        Object.keys(cur[node]).forEach(function(k){ if (k === cid || (prefix && k.indexOf(prefix) === 0)) delete cur[node][k]; });
        if (!Object.keys(cur[node]).length) delete cur[node];
      });
      return cur;
    }).catch(function(){});
  }
  /* conn.js is about to let this tab's connection go (idle or hidden):
     leave a parked record so friends see Away, not Offline. Resolves
     once the server has it (or quickly if there is nothing to say). */
  function beforeRelease(){
    if (!w.registered || !w.db || !w.uid || w.chosen === "offline") return Promise.resolve();
    try {
      return base().child("parked/" + w.connId).set({ at: TS(), ago: Date.now() - lastInput() }).catch(function(){});
    } catch(e){ return Promise.resolve(); }
  }
  function publish(db, uid, st){
    if (!db || !uid || !valid(st)) return;
    try { db.ref("presence/" + uid + "/status").set(st).catch(function(){}); } catch(e){}
  }
  /* The account write: pref, old switch + its public mirror, presence
     mirror. The page applies the choice through its own presence code. */
  function save(db, uid, st){
    if (!db || !uid || !valid(st)) return;
    var show = st !== "offline";
    cacheSet(uid, st);
    try { db.ref("users/" + uid + "/prefs/onlineStatus").set(st).catch(function(){}); } catch(e){}
    try { db.ref("users/" + uid + "/prefs/showStatus").set(show).catch(function(){}); } catch(e){}
    try { db.ref("users/" + uid + "/profile/showStatus").set(show).catch(function(){}); } catch(e){}
    publish(db, uid, st);
  }
  function selfShown(){
    if (!w.chosen) return null;
    return w.chosen === "available" && w.idleOn ? "away" : w.chosen;
  }
  var lastCheck = 0;
  function onInput(){
    localLast = Date.now();
    if (w.idleOn && Date.now() - lastCheck > 500){ lastCheck = Date.now(); setTimeout(checkIdle, 0); }
  }
  ["pointerdown", "keydown", "touchstart", "wheel", "scroll"].forEach(function(ev){
    window.addEventListener(ev, onInput, { capture: true, passive: true });
  });
  window.addEventListener("pointermove", function(){ if (w.idleOn) onInput(); else localLast = Date.now(); }, { passive: true });
  document.addEventListener("visibilitychange", function(){ if (!document.hidden){ onInput(); } });
  setInterval(checkIdle, 15000);
  /* The check-in: while this page holds a registered, connected entry,
     re-write it every BEAT_MS (one tiny write per tab per 5 minutes). */
  setInterval(function(){
    if (!w.registered || !w.db || !w.uid || w.chosen === "offline") return;
    try { if (window.TPConn && TPConn.state && !TPConn.state().connected) return; } catch(e){}
    try { base().child("conns/" + w.connId).set({ t: TS() }).catch(function(){}); } catch(e){}
  }, BEAT_MS);

  window.TPStatus = {
    STATUSES: STATUSES, IDLE_MS: IDLE_MS, PARK_CAP_MS: PARK_CAP_MS, STR: STR,
    BEAT_MS: BEAT_MS, BEAT_STALE_MS: BEAT_STALE_MS, OLD_CONN_MS: OLD_CONN_MS, connLive: connLive, staleConnKeys: staleConnKeys,
    t: t, valid: valid, effective: effective, read: read, dotClass: dotClass, dotLook: dotLook, paintDot: paintDot, seenLabel: seenLabel,
    pickerHTML: pickerHTML, syncPickers: syncPickers, cacheGet: cacheGet, cacheSet: cacheSet,
    onRegistered: onRegistered, onUnregistered: onUnregistered, beforeRelease: beforeRelease,
    publish: publish, save: save,
    setChosen: function(st){ w.chosen = valid(st) ? st : null; notify(); },
    chosen: function(){ return w.chosen; },
    selfShown: selfShown,
    idle: function(){ return w.idleOn; },
    onChange: function(fn){ listeners.push(fn); },
    _checkIdle: checkIdle
  };
})();
