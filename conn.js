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
   · v2.110.0 (the owner, 24 Dec 2026): nobody loses their place for being
     away while there is room, so invites reach a quiet or hidden tab at
     once. (It let go after 2 minutes hidden or 10 idle before.) When all
     100 places are taken and someone is waiting to get in, one place is
     freed for each person waiting: from whoever has been away longest,
     away meaning 15 minutes with no mouse movement, touch, scroll, key
     or typing on any of their 13 Pages tabs. If nobody has been, the new person keeps waiting.
     In a lobby the player is asked first (still-here.js). A running
     match is never touched. (A lobby where nobody at all has been active
     for 15 minutes closes for everyone, full or not: still-here.js, v2.506.0.)
   · How a page knows: the one that can't connect keeps one of ten
     numbered notes fresh at waiting/0 to 9, with a plain web request,
     which needs no place. A note holds the server's time and, once an
     away tab has taken it on, that tab's random id: nobody's name, and
     never more than ten. Tabs whose player is away listen for notes. The
     longest away takes one on first, then checks that the site really is
     full by trying to open one more connection of its own, so a made-up
     note moves nobody. Notes go stale after 45 seconds.
   · One person's tabs share a place: a hidden tab lets go when another
     tab of the same account in this browser is connected, and comes back
     if that one closes. Two windows side by side: the one in use keeps
     it. A tab in a lobby or match always keeps its own.
   · v2.134.0: the note says which it is. A plain web request, which needs no
     place, still gets an answer when the site is only full. When it says the
     free allowance is used up (then the database is off until next month) or
     is down, the note says that instead of "busy", and "Try now" opens the
     page afresh: after such an answer Firebase's code never tries again by
     itself. Making or joining a room asks TPConn.open() first, so nobody is
     left at "Creating your room…" and no room appears minutes later.
   · v2.153.0 (the day 13 Pages is announced): signing up takes no place, and
     neither does an account's own data while the site is full (plain.js).
     So the sign-in page never connects, unless plain requests fail; a guest
     is connected at a page's start in the three games only; and the "busy"
     note is about rooms alone.
   · If a connection is wanted but hasn't come within 12 seconds while
     the device is online, a small note says so, and that solo practice and
     Origin still work. v2.249.0: it says that the site is full only when
     a plain web request found half the places or more taken (tally.js counts
     them); otherwise "Still connecting you…", because then it is this
     person's own line. The 12 seconds are counted while they are looking: a
     page back from the background, or a phone that was locked, starts afresh.
     It retries by itself (every 15s in front, every 60s behind),
     and "Try now" retries at once. Offline devices get a plain
     "you're offline" note instead. The note goes the moment the
     connection lands.
   · v2.1130.0: a site that is only full has no note at all. Everything that needs
     nobody else works without a place, so a small window says it once, a quiet
     sign stays, and a cheerful line comes when there is room: soon.js.
   No Firebase settings or rules change: this only decides when this
   page opens and closes its own connection (db.goOnline/goOffline).

   Pages call TPConn.attach(db, { wanted: fn, hold: fn, who: fn,
   token: fn }) once their database object exists (who = the signed-in
   account's id, token = a promise of the player's id token);
   TPConn.need(ms) marks a short need (e.g. a Join press); window.__tpConnHold may also return true to hold. */
(function(){
  "use strict";
  var AWAY_MS = 15 * 60 * 1000, BUSY_AFTER_MS = 12000, BOOT_GRACE_MS = 8000, NOTE_FRESH_MS = 45000, TAKEN_MS = 240000, PEER_MS = 130000;
  var dbs = [], online = true, connected = false, lastInput = Date.now(), hidden = !!document.hidden;
  /* A game may be coming back to its room; no other page needs a place before
     it is known who is there. 300 first visits in a few minutes would
     otherwise fill the site with people who are only looking. */
  var GAME = /(stamp|fast-victorious|impostor)(\.html)?$/.test((window.location && window.location.pathname) || "");
  var holdUntil = 0, needUntil = GAME ? Date.now() + BOOT_GRACE_MS : 0, wantedSince = Date.now();
  var offSince = Date.now(), plainFails = false;
  var retryTimer = null, retryStep = 0, busyShown = false, everConnected = false;
  var me = "w" + Math.random().toString(36).slice(2, 12), gaveWay = false, offset = null, lobby = null;

  function now(){ return Date.now(); }
  function anyFn(key){
    for (var i = 0; i < dbs.length; i++){ try { if (dbs[i].opts[key] && dbs[i].opts[key]()) return true; } catch(e){} }
    return false;
  }
  function holding(){
    if (now() < holdUntil) return true;
    try { if (typeof window.__tpConnHold === "function" && window.__tpConnHold()) return true; } catch(e){}
    return anyFn("hold");
  }
  function wanted(){ return holding() || now() < needUntil || anyFn("wanted"); }
  /* The sign-in page: everything there goes by plain request. */
  function plainPage(){ return !!window.TPLobbyRace /* the circuit over a lobby (over-race.js): the lobby has the connection */ || !plainFails && anyFn("plain"); }
  function shouldBeOnline(){
    if (plainPage()) return false;
    if (holding()) return true;                     /* never drop a match or lobby */
    if (!wanted()) return false;
    if (gaveWay) return false;                      /* someone waiting has the place */
    if (otherTabHasIt()) return false;
    return true;
  }
  /* ── One person's tabs (v2.110.0) ── */
  var tabs = {}, line = null, closing = false;
  function who(){
    for (var i = 0; i < dbs.length; i++){ try { var w = dbs[i].opts.who && dbs[i].opts.who(); if (w) return String(w); } catch(e){} }
    return "";
  }
  function tell(bye){
    if (!line || (closing && !bye)) return;
    try { line.postMessage({ id: me, who: who(), on: !bye && online && connected, wants: !bye && busyShown && !hidden, hidden: hidden, last: lastInput, bye: !!bye }); } catch(e){}
  }
  function others(){ return Object.keys(tabs).map(function(k){ return tabs[k]; }).filter(function(x){ return now() - x.at < PEER_MS; }); }
  function otherTabHasIt(){
    var w = who();
    if (!w) return false;
    return others().some(function(x){
      if (x.who !== w) return false;
      if (!hidden) return x.on && !x.hidden && x.last - lastInput > 60000;
      if (x.wants) return true;                     /* it is in front and can't get in: ours is theirs */
      return x.on && (!x.hidden || x.last > lastInput || (x.last === lastInput && x.id > me));
    });
  }
  /* The player's last touch, in whichever of their tabs it was. */
  function lastSeen(){ return others().reduce(function(m, x){ return Math.max(m, x.last); }, lastInput); }
  try {
    line = new BroadcastChannel("tp-tabs");
    line.onmessage = function(e){
      var m = e.data; if (!m || !m.id || m.id === me) return;
      var had = tabs[m.id];
      if (m.bye) delete tabs[m.id];
      else { m.at = now(); tabs[m.id] = m; }
      if (!had && !m.bye) tell();
      if (had && had.on && !m.on && busyShown) setTimeout(retryNow, 300);
      tick();
    };
    window.addEventListener("pagehide", function(){ closing = true; tell(true); });
    window.addEventListener("pageshow", function(){ closing = false; tell(); });
  } catch(e){ line = null; }

  /* ── Full, and someone is waiting (v2.110.0) ── */
  /* The rules in force until the tighter ones (Dec 2026) refuse a path of its
     own, so there the notes sit where a room would. */
  var PLACES = ["waiting", "rooms/-waiting"], place = 0;
  function serverNow(){ return offset === null ? null : now() + offset; }
  /* The waiting side: a small note, by plain web request. */
  var slot = null, noteAt = 0;
  async function ask(path, o){
    var tok = "";
    try { tok = (dbs[0].opts.token && await dbs[0].opts.token()) || ""; } catch(e){}
    for (;; place++){
      var u = new URL(dbs[0].db.ref(PLACES[place] + path).toString());
      u.pathname += ".json"; if (tok) u.searchParams.set("auth", tok);
      var res = await fetch(u.href, o);
      if ((res.status !== 401 && res.status !== 403) || place + 1 === PLACES.length) return res;
    }
  }
  /* The same plain web request to any path (tally.js notes a full site with it). */
  async function web(path, o){
    var u = new URL(dbs[0].db.ref(path).toString()), tok = await dbs[0].opts.token();
    u.pathname += ".json"; u.searchParams.set("auth", tok);
    return fetch(u.href, o);
  }
  /* Why can't we get in? "" = full or not known yet, "off" = this month's free
     allowance is gone, "down" = the database itself says it can't. */
  var why = "", whyAt = 0, turnedAway = false;
  /* The places really are taken (v2.249.0): crowd = half or more counted, and we
     still can't get in though plain requests are answered (reached). */
  var CROWD = 50, crowd = false, reached = false;
  var asking = Promise.resolve();
  function findWhy(){
    if (now() - whyAt < 10000 || navigator.onLine === false) return asking;
    whyAt = now();
    asking = Promise.race([look(), new Promise(function(r){ setTimeout(r, 5000); })]);
    return asking;
  }
  async function counted(){
    try {
      var res = await web("tally/seats", {}), s = res.ok && await res.json();
      return s ? Object.keys(s).filter(function(k){ return s[k]; }).length : 0;
    } catch(e){ return 0; }
  }
  async function look(){
    var w = "", many = counted(), got = false;
    try {
      var res = await ask("", {}); got = true;
      if (res.status >= 400 && res.status !== 401 && res.status !== 403){
        var said = ""; try { said = await res.text(); } catch(e){}
        w = res.status === 402 || /exceed|quota|over.{0,12}limit|bandwidth/i.test(said) ? "off" : "down";
      }
    } catch(e){}
    many = await many >= CROWD;
    if (connected){ w = ""; many = false; }
    if (w) turnedAway = true;
    if (w !== why || many !== crowd || got !== reached){ why = w; crowd = many; reached = got; setBusyText(); }
  }
  async function leaveNote(){
    if (why || hidden || navigator.onLine === false || now() - lastInput >= AWAY_MS) return;
    noteAt = now();
    try {
      var first = slot === null;
      if (first){
        var all = await (await ask("", {})).json() || {}, t = [], newest = 0;
        for (var i = 0; i < 10; i++){ t[i] = (all[i] && all[i].t) || 0; newest = Math.max(newest, t[i]); }
        var free = Object.keys(t).filter(function(k){ return !t[k] || newest - t[k] > 60000; });
        if (!free.length) free = Object.keys(t);   /* more than ten waiting share */
        if (!busyShown || slot !== null) return;
        slot = free[Math.floor(Math.random() * free.length)];
      }
      await ask("/" + slot, { method: first ? "PUT" : "PATCH", body: '{"t":{".sv":"timestamp"}}' });
      if (first && window.TPTally && slot !== null) TPTally.full(web, slot);
    } catch(e){}
  }
  function takeNoteBack(){
    if (slot === null) return;
    var k = slot; slot = null;
    ask("/" + k, { method: "PUT", body: '{"t":0}', keepalive: true }).catch(function(){});
  }
  window.addEventListener("pagehide", takeNoteBack);
  /* The away side. */
  var notes = null, notesRef = null, turnTimer = null, serving = null, passOver = {};
  function away(){ return online && connected && (!holding() || (lobby && lobby.here())) ? now() - lastSeen() : 0; }
  function fresh(n){ var s = serverNow(); return !!n && s !== null && typeof n.t === "number" && s - n.t < NOTE_FRESH_MS; }
  function open(n){ return fresh(n) && !(n.by && serverNow() - n.by.t < TAKEN_MS); }
  function listen(on){
    if (on === !!notesRef) return;
    if (!on){ notesRef.off("value", onNotes); notesRef = null; notes = null; clearTimeout(turnTimer); turnTimer = null; return; }
    notesRef = dbs[0].db.ref(PLACES[place]);
    notesRef.on("value", onNotes, function(){ notesRef = null; notes = null; if (place + 1 < PLACES.length) place++; });
  }
  function onNotes(s){
    notes = s.val() || {};
    if (serving && !fresh(notes[serving])) serving = null;   /* they got in, or left */
    if (serving || turnTimer) return;
    if (!pick()) return;
    /* The longest away goes first: 6 seconds' wait at 15 minutes, 1.5 at an hour. */
    turnTimer = setTimeout(function(){ turnTimer = null; offer(); }, 6000 * AWAY_MS / Math.max(AWAY_MS, away()) + Math.random() * 400);
  }
  function pick(){ return Object.keys(notes || {}).filter(function(k){ return open(notes[k]) && !(passOver[k] > now()); })[0]; }
  async function offer(){
    var k = away() >= AWAY_MS && pick(), ref = k && dbs[0].db.ref(PLACES[place] + "/" + k);
    if (!k) return;
    serving = k;
    try {
      var got = await ref.transaction(function(n){ if (n === null) return n; if (!open(n)) return; n.by = { id: me, t: firebase.database.ServerValue.TIMESTAMP }; return n; }, undefined, false);
      var n = got.committed && got.snapshot.val();
      if (!n || !n.by || n.by.id !== me || !(await isFull())){ passOver[k] = now() + TAKEN_MS; if (serving === k) serving = null; return; }
      if (serving !== k || away() < AWAY_MS){ giveBack(k); return; }
      if (holding()) lobby.ask({ still: function(){ return serving === k && away() >= AWAY_MS; }, no: function(){ giveBack(k); }, done: function(){ serving = null; gaveWay = true; tick(); } });
      else { serving = null; gaveWay = true; tick(); }
    } catch(e){ serving = null; passOver[k] = now() + TAKEN_MS; }   /* refused: somebody else has it */
  }
  /* Still here after all: the note is free for the next in line. */
  function giveBack(k){
    if (serving === k) serving = null;
    passOver[k] = now() + TAKEN_MS;
    if (fresh((notes || {})[k])) dbs[0].db.ref(PLACES[place] + "/" + k + "/by").remove().catch(function(){});
  }
  /* Is every place taken? One more connection of our own either opens (no)
     or doesn't (yes). It is closed again at once. */
  function isFull(){
    return new Promise(function(done){
      var app = null, t = null, over = false;
      var end = function(full){
        if (over) return; over = true; clearTimeout(t);
        try { app.database().goOffline(); app.delete(); } catch(e){}
        done(full && connected);
      };
      try {
        app = firebase.initializeApp(dbs[0].db.app.options, "tp-probe-" + now());
        app.database().ref(".info/connected").on("value", function(s){ if (s.val()) setTimeout(function(){ end(false); }, 600); });
        t = setTimeout(function(){ end(true); }, 9000);
      } catch(e){ end(false); }
    });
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
      wantedSince = now(); if (!connected) offSince = wantedSince;
      return;
    }
    clearRetry(); hideBusy();
    var go = function(){ if (gen !== releaseGen || online) return; dbs.forEach(function(d){ try { d.db.goOffline(); } catch(e){} }); };
    var p = null;
    /* A page that is closing isn't parked: its note would keep the player "Available" for ten minutes after the last page went (v2.204.0). */
    try { if (connected && !closing && window.TPStatus && TPStatus.beforeRelease) p = TPStatus.beforeRelease(); } catch(e){ p = null; }
    if (!p || typeof p.then !== "function"){ go(); return; }
    var done = false, once = function(){ if (done) return; done = true; go(); };
    p.then(once, once);
    setTimeout(once, RELEASE_WAIT_MS);
  }
  function clearRetry(){ if (retryTimer){ clearTimeout(retryTimer); retryTimer = null; } }
  function scheduleRetry(){
    if (retryTimer) return;
    var ms = (hidden || now() - lastInput >= AWAY_MS ? 60000 : 15000) + Math.floor(Math.random() * 3000);
    retryStep++;
    retryTimer = setTimeout(function(){ retryTimer = null; retryNow(); }, ms);
  }
  function retryNow(){
    clearRetry();
    if (!online || connected) return;
    if (busyShown){ findWhy(); leaveNote(); }
    dbs.forEach(function(d){ try { d.db.goOffline(); d.db.goOnline(); } catch(e){} });
    wantedSince = now();
    setBusyText();
  }
  /* Every place is taken, and nothing else is wrong: no note, one plays alone for the moment and
     hears it from a small window and a quiet sign (soon.js, v2.1130.0; the owner, 2 Jan 2027: "Yes can
     sign up and play alone even the universe, just notify them"). */
  var FULL_KEY = "tpcFull", VER = (/\?v=[\d.]+/.exec((document.currentScript || {}).src || "") || [""])[0], soonIn = null, said_ = "off";
  function full(){ return busyShown && crowd && !why && navigator.onLine !== false; }
  function wasFull(){ try { return now() - (+sessionStorage.getItem(FULL_KEY) || 0) < 5 * 60000; } catch(e){ return false; } }
  function soon(what){
    if (what === "on") try { sessionStorage.setItem(FULL_KEY, String(now())); } catch(e){}
    else if (what === "in") try { sessionStorage.removeItem(FULL_KEY); } catch(e){}
    if (what === said_) return; said_ = what;
    if (window.TPSoon){ TPSoon[what](); return; }
    if (what !== "on" || soonIn || !document.head) return;
    soonIn = new Promise(function(ok){
      var s = document.createElement("script"); s.src = "soon.js" + VER;
      s.onload = function(){ if (window.TPSoon && said_ === "on") TPSoon.on(); ok(); }; s.onerror = function(){ soonIn = null; said_ = "off"; ok(); };
      document.head.appendChild(s);
    });
  }
  /* The note: small, glassy, bottom-centre, polite to screen readers. */
  var note = null;
  function texts(){
    var ko = (document.documentElement.lang || "").indexOf("ko") === 0;
    if (navigator.onLine === false) return ko
      ? { t: "지금 오프라인이에요.", s: "혼자 플레이(봇과도 가능)와 Origin은 계속 할 수 있어요. 다시 연결되면 바로 이어져요." }
      : { t: "You're offline right now.", s: "Single player, with or without bots, and Origin still work. Everything picks up again when you're back online." };
    var solo = { en: "Single player in Stamp the Word and Fast & Victorious still works, with bots too, and so does Origin.", ko: "말씀 도장과 빠른 승리의 혼자 플레이(봇과도 가능), 그리고 Origin은 계속 할 수 있어요." };
    var alone = ko ? solo.ko : solo.en;
    /* Signed in: solo results go to the account, and can't get there. */
    var acct = !who() ? "" : ko ? "계정은 안전하지만, 그때까지의 결과와 변경은 저장되지 않아요. " : "Your account is safe, but results and changes until then won't be saved. ";
    if (why === "off") return ko
      ? { t: "이번 달에는 함께 플레이할 수 없어요. 다음 달 초에 다시 열려요.", s: "사이트가 이번 달 무료 사용량을 다 썼어요. " + acct + alone, b: "알겠어요" }
      : { t: "Playing together is closed until early next month.", s: "The site has used up this month's free allowance. " + acct + alone, b: "OK" };
    if (why === "down") return ko
      ? { t: "지금은 함께 플레이할 수 없어요. 조금 뒤에 다시 시도해 주세요.", s: acct + alone, b: "지금 다시 시도" }
      : { t: "Playing together isn't available right now. Please try again later.", s: acct + alone, b: "Try now" };
    /* Signed in, everything but rooms goes on by plain request (v2.153.0). */
    var rest = ko
      ? (who() && reached ? "혼자 플레이(봇과도 가능)와 Origin은 그대로 되고 모두 저장돼요." : "혼자 플레이(봇과도 가능)와 Origin은 할 수 있어요.")
      : (who() && reached ? "Single player, with bots too, and Origin work, and everything is saved." : "Single player, with bots too, and Origin still work.");
    return ko
      ? { t: "아직 연결하는 중이에요…", s: "인터넷이 잠시 느린 것 같아요. 계속 시도하고 있어요. " + rest, b: "지금 다시 시도" }
      : { t: "Still connecting you…", s: "Your internet may be slow right now. We keep trying for you. " + rest, b: "Try now" };
  }
  function put(el, t){ if (el && el.textContent !== t) el.textContent = t; }
  function setBusyText(){
    soon(full() ? "on" : "off");
    if (!note) return;
    if (full() || !busyShown) note.classList.remove("on"); else if (!fold()) note.classList.add("on");
    var x = full() ? { t: "", s: "" } : texts();
    put(note.querySelector(".tpc-t"), x.t);
    put(note.querySelector(".tpc-s"), x.s);
    /* A page's own "Loading your friends…" would stand there for ever. */
    if (busyShown && document.querySelectorAll){
      var cant = (document.documentElement.lang || "").indexOf("ko") === 0 ? (full() ? "자리가 나면 저절로 열려요. 저장한 내용은 그대로 있어요." : "지금은 불러올 수 없어요. 저장한 내용은 그대로 있어요.") : full() ? "This opens by itself as soon as there's room. What you've saved is safe." : "This can't load right now. What you've saved is safe.";
      Array.prototype.forEach.call(document.querySelectorAll("[data-tp-loading]"), function(el){ put(el, cant); });
    }
    var b = note.querySelector(".tpc-b");
    b.hidden = !x.b; if (x.b) b.textContent = x.b;
  }
  /* Closed for weeks: OK puts the note away until this tab is closed, or until
     they press something that needs a room. */
  function fold(on){ try { if (on === undefined) return sessionStorage.getItem("tpcFolded") === "1"; if (on) sessionStorage.setItem("tpcFolded", "1"); else sessionStorage.removeItem("tpcFolded"); } catch(e){} return false; }
  function unfold(){ fold(false); if (busyShown && note && !full()) note.classList.add("on"); }
  function showBusy(){
    if (busyShown || !document.body) return;
    busyShown = true;
    findWhy(); leaveNote(); tell();
    if (!note){
      note = document.createElement("div");
      note.className = "tpc-note"; note.setAttribute("role", "status"); note.setAttribute("aria-live", "polite");
      note.innerHTML = '<span class="tpc-dot" aria-hidden="true"></span><span class="tpc-txt"><b class="tpc-t"></b><span class="tpc-s"></span></span><button type="button" class="tpc-b"></button>';
      note.querySelector(".tpc-b").addEventListener("click", function(){ if (why === "off"){ fold(true); note.classList.remove("on"); return; } if (turnedAway){ location.reload(); return; } retryStep = 0; retryNow(); });
      document.body.appendChild(note);
    }
    setBusyText();
    if (fold()) findWhy().then(function(){ if (why !== "off") unfold(); });
  }
  function hideBusy(){ soon(connected && said_ === "on" ? "in" : "off"); busyShown = false; why = ""; whyAt = 0; crowd = false; takeNoteBack(); if (note) note.classList.remove("on"); }

  /* v2.111.0: did this page's own connection go for a while? A locked phone
     stops the clock here too, so a long gap between ticks counts. */
  var tickedAt = 0, sleptAt = 0, downAt = 0, backAt = 0;
  /* Back in front of the player: a line cut meanwhile gets its 12 seconds from
     now, and a note from before goes unless its reason was seen just now. */
  function woke(again){
    if (connected) return;
    wantedSince = now();
    if (busyShown && !((why || crowd) && now() - whyAt < 60000)) hideBusy();
    if (again) retryNow();
  }
  function tick(){
    var gap = tickedAt ? now() - tickedAt : 0;
    if (gap > 45000) sleptAt = now();
    if (gap > 15000 && !hidden) woke(true);
    tickedAt = now();
    var on = shouldBeOnline();
    setOnline(on);
    if (on && !connected && dbs.length){
      var gone = now() - wantedSince;
      var known = wasFull();      /* full a moment ago, on the page before this one: the sign is there at once */
      if (gone >= (known ? 2500 : BUSY_AFTER_MS - 5000) && !hidden) findWhy();      /* so that the note knows its reason when it comes */
      if (gone >= BUSY_AFTER_MS || known && crowd && gone >= 2500){ if (!hidden) showBusy(); scheduleRetry(); }
      if (busyShown){ setBusyText(); if (now() - noteAt >= 20000) leaveNote(); }
    }
    listen(away() >= AWAY_MS);
    if (notesRef && notes && !serving && !turnTimer && pick()) onNotes({ val: function(){ return notes; } });
    if (now() - toldAt >= 5000 || toldOn !== (online && connected)){ toldAt = now(); toldOn = online && connected; tell(); }
  }
  var toldAt = 0, toldOn = null;
  /* Only what the player does. "scroll" counted too before v2.110.0, and a
     chat line from someone else scrolls the list by itself, so a forgotten
     tab looked busy. Typing and changing a setting have their own events,
     for keyboards and pickers that send the page no key or touch. */
  function onInput(e){
    if (e && e.isTrusted === false) return;
    var was = lastInput, back = gaveWay; lastInput = now(); gaveWay = false;
    if (back || (!online && now() - was > 1000)) tick();
  }
  /* "click" for a screen reader's press, which can come with nothing before it. */
  ["pointerdown", "click", "keydown", "touchstart", "touchmove", "wheel", "input", "change"].forEach(function(ev){
    window.addEventListener(ev, onInput, { capture: true, passive: true });
  });
  /* A real movement: browsers also send one when the page moves under a
     mouse that is lying still. */
  var lastMove = 0, mouseAt = "";
  window.addEventListener("pointermove", function(e){
    var t = now(), at = e ? e.screenX + "," + e.screenY : "";
    if (e && at === mouseAt) return;
    mouseAt = at;
    if (t - lastMove > 2000){ lastMove = t; onInput(e); }
  }, { passive: true });
  document.addEventListener("visibilitychange", function(){
    hidden = !!document.hidden;
    if (!hidden){ gaveWay = false; lastInput = now(); woke(); }
    else takeNoteBack();
    tell(); tick();
  });
  if (document.prerendering) document.addEventListener("prerenderingchange", function(){ wantedSince = offSince = now(); if (GAME) needUntil = Math.max(needUntil, now() + BOOT_GRACE_MS); tick(); }, { once: true });   /* made ready beforehand: it begins now */
  window.addEventListener("online", function(){ setBusyText(); retryStep = 0; retryNow(); });
  window.addEventListener("offline", setBusyText);
  setInterval(tick, 5000);

  window.TPConn = {
    touched: function(){ onInput(); },   // somebody plays in a page of ours that lies over this one (fv-overworld.js)
    attach: function(db, opts){
      if (!db) return;
      for (var i = 0; i < dbs.length; i++) if (dbs[i].db === db) return;
      dbs.push({ db: db, opts: opts || {} });
      if (dbs.length === 1) wantedSince = now();
      /* The places taken, and when 25, 50, 75 and 100 are reached (tally.js). */
      if (window.TPTally && dbs.length === 1){ try { TPTally.attach(db); } catch(e){} }
      if (window.TPPlain) TPPlain.attach(db, {
        token: (opts || {}).token, feeds: function(){ return !plainPage() || !!window.TPLobbyRace; } /* over-race.js: no connection, but an account like any page */, only: plainPage,
        connected: function(){ return connected; }, ever: function(){ return everConnected; }, since: function(){ return offSince; },
        works: function(){ if (plainFails && !connected && !turnedAway){ plainFails = false; } }, fails: function(){ if (!plainFails){ plainFails = true; tick(); } }
      });
      online = online && shouldBeOnline();
      if (!online){ try { db.goOffline(); } catch(e){} }
      try {
        db.ref(".info/connected").on("value", function(s){
          var was = connected; connected = !!(s && s.val());
          if (was && !connected) downAt = offSince = now();
          if (!connected && window.TPLive && TPLive.doubt) TPLive.doubt();   // v2.379.0: what this page knows of its room may be old (live.js)
          if (!was && connected && downAt && (now() - downAt >= 45000 || now() - sleptAt < 90000)) backAt = now();
          if (connected){ everConnected = true; retryStep = 0; clearRetry(); hideBusy(); }
          else if (online) wantedSince = now();
          if (dbs[0].db === db){ tell(); tick(); }
        });
        db.ref(".info/serverTimeOffset").on("value", function(s){ var v = s && s.val(); offset = typeof v === "number" ? v : null; });
      } catch(e){}
      setTimeout(tick, 0);
    },
    need: function(ms){ gaveWay = false; needUntil = Math.max(needUntil, now() + (ms || 60000)); tick(); },
    lastInput: function(){ return lastInput; },
    serverNow: serverNow,   /* the server's time, or null until it is known */
    /* v2.379.0: the line looks alive but nobody answers (live.js): take a new one. */
    again: function(){ if (online && connected) dbs.forEach(function(d){ try { d.db.goOffline(); d.db.goOnline(); } catch(e){} }); },
    /* For a press that needs the database: true once we're in, false after
       BUSY_AFTER_MS without (the note is up by then, and says why). */
    open: function(){
      var until = now() + BUSY_AFTER_MS, busy = full();
      this.need(60000);
      if (busy && !connected){ retryNow(); return Promise.resolve(soonIn).then(function(){ return false; }); }      /* known to be full: nobody waits twelve seconds to hear it again. The press goes on by itself once there is room */
      return new Promise(function(done){
        (function wait(){
          if (connected) return done(true);
          if (now() < until && navigator.onLine !== false) return setTimeout(wait, 150);
          showBusy(); unfold(); findWhy().then(function(){ return soonIn; }).then(function(){ done(false); });
        })();
      });
    },
    /* The note's own first line, for the page's status line. */
    says: function(){ return full() && window.TPSoon ? TPSoon.says() : texts().t; },
    full: full,      /* every place is taken: what needs nobody else is done alone */
    /* Just back after being cut off long enough for a room to clear the seat?
       Then a missing seat means that, and not the host. Says so once. */
    cutOff: function(){ var y = now() - backAt < 60000; backAt = 0; return y; },
    holdFor: function(ms){ holdUntil = now() + ms; },
    /* A lobby page: { here: in a lobby now?, ask: put "Still here?" to them } */
    lobby: function(o){ lobby = o; },
    state: function(){ return { online: online, connected: connected, holding: holding(), wanted: wanted(), busy: busyShown, away: away(), gaveWay: gaveWay }; },
    _tick: tick
  };
})();
