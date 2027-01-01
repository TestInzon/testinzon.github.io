/* here.js: tells the owner's own counter that somebody is here, so that the owner sees how many have 13 Pages open right now, guests and
   people who play alone included (the owner, 28 Dec 2026). Firebase counts only its own 100 places, and has nothing to do with this.
   One open line per browser for as long as 13 Pages can be seen. On it goes the single character "1" once a minute, and nothing else,
   ever: no name, account, room, page, language or device. What Settings says about it (set.hereNote) must stay true.
   · visits.js starts it, in the page that stays (one-app.js), so going from page to page never hangs up.
   · Test and Live are counted apart, by the address the page is opened at. Anywhere else, and in a test robot, nothing is sent.
   · Several tabs are one person: the browser itself keeps the turns (navigator.locks), so no id is needed.
   · Nothing waits for it and nothing shows it: the counter may be down, full, blocked or gone for good.
   The address stands here and in the policy line of every page. Never by hand: node tools/here.js wss://its.address (or: off).
   Checks: tests/check-v2-here.js. */
(function(w, d){
  "use strict";
  var COUNTER = "wss://here-6f36b990d0.pages.dev", MINUTE = 60000;
  try {
    var host = w.location.hostname, site = /^(13pages\.github\.io|only13\.pages\.dev)$/.test(host) ? "/live" : /^([a-z0-9-]+\.github\.io|testin13\.pages\.dev)$/.test(host) ? "/test" : "", nav = w.navigator;
    if (!COUNTER || !site || nav.webdriver || typeof w.WebSocket !== "function") return;
    var line = null, beat = 0, again = 0, bye = 0, away = 0, wait = MINUTE / 2, turn = null, asked = null, answered = true;

    var say = function(){
      if (!answered){ var l = line; lost(); try { l.close(); } catch(e){} return; }      // the last one got no answer: the network went without a word
      answered = false; try { line.send("1"); } catch(e){}
    };
    /* Try again after about half a minute, then twice as long each time, up to a quarter of an hour. Chance keeps everybody from coming back in the
       same second. Only an answer sets it back: a counter that takes the line and drops it isn't asked over and over */
    var lost = function(){
      clearInterval(beat); line = null; if (!turn || again) return;
      again = setTimeout(function(){ again = 0; connect(); }, wait * (0.5 + Math.random())); wait = Math.min(wait * 2, MINUTE * 15);
    };
    var connect = function(){
      if (line || !turn) return;
      clearTimeout(again); again = 0;
      try {
        var l = line = new w.WebSocket(COUNTER + site);
        l.onopen = function(){ if (l !== line) return; answered = true; beat = setInterval(say, MINUTE); };
        l.onmessage = function(){ if (l === line){ answered = true; wait = MINUTE / 2; } };
        l.onclose = function(){ if (l === line) lost(); };
      } catch(e){ lost(); }
    };
    var come = function(){
      clearTimeout(bye); if (d.visibilityState !== "visible") return;
      if (away && Date.now() - away > MINUTE) leave();      // a phone that slept: its line may be dead without knowing it
      away = 0;
      if (asked){ if (!line) connect(); return; }
      var mine = asked = nav.locks && w.AbortController ? new w.AbortController() : { abort: function(){ mine.gone = true; } };
      var start = function(){ return new Promise(function(done){ if (mine.gone || (mine.signal && mine.signal.aborted)) return done(); turn = done; connect(); }); };
      if (mine.signal) nav.locks.request("tp_here", { signal: mine.signal }, start).catch(function(){}); else start();
    };
    var leave = function(){
      clearTimeout(bye); clearTimeout(again); clearInterval(beat); again = 0;
      var l = line, t = turn, a = asked; line = turn = asked = null;
      if (a) a.abort(); try { if (l) l.close(1000); } catch(e){} if (t) t();
    };
    d.addEventListener("visibilitychange", function(){ if (d.visibilityState === "visible") return come(); away = away || Date.now(); clearTimeout(bye); bye = setTimeout(leave, MINUTE); });
    w.addEventListener("pagehide", leave);
    w.addEventListener("pageshow", function(e){ if (e.persisted) come(); });
    w.addEventListener("online", function(){ if (asked && !line) setTimeout(function(){ if (d.visibilityState === "visible") connect(); }, Math.random() * MINUTE / 12); });
    setTimeout(come, MINUTE / 12);      // five seconds: whoever is gone again by then was never here
  } catch(e){}
})(window, document);
