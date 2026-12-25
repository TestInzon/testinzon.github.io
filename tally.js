/* tally.js — counts how many of the 100 places are taken, and notes the moments
   25, 50, 75 and 100 are reached (the owner, 25 Dec 2026). It uses only
   connections that are open anyway: it opens none, and shows nothing.
   · A place is one open connection of somebody with an account or a guest ID.
     While it's open it holds one of 120 numbered seats: tally/seats/57 = the
     server's time, no ID in it. The server empties the seat when the connection
     goes, the same moment it frees the place itself. So the number of seats
     taken is the number of places, and there is no counter that can go wrong.
   · tally/pass/<their id> says which seat is theirs, so that one person can't
     take more than four. Only they can read it.
   · Whoever comes in looks at the number once. If it has reached a mark that
     isn't up, they note it: the mark and the server's time, nothing about who.
     A mark comes down once the number is 5 below it, so one busy spell is one
     note, not one for each person who sees it.
   · 100: also noted by a page that is turned away because every place is taken,
     with a plain web request (guests who only look hold a place for some seconds
     while a page opens, and have no ID to be counted by).
   · A seat left behind by a crash can be emptied by anybody after a day, and the
     next page to come in does so. A page open for 20 hours takes a new seat.
   With Firebase rules that don't know tally/, it stops at the first refusal. */
(function(root){
  "use strict";
  var MARKS = [25, 50, 75, 100], DAY = 86400000, SEATS = 120, LONG = 20 * 3600000;
  function pushId(){ var s = "", a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; while (s.length < 20) s += a[Math.floor(Math.random() * a.length)]; return s; }
  /* What the number asks for: marks to note, marks to take down. */
  function due(n, up){
    up = up || {};
    return { note: MARKS.filter(function(m){ return n >= m && !up[m]; }), down: MARKS.filter(function(m){ return up[m] && n <= (m === 100 ? 85 : m - 5); }) };
  }
  /* Firebase hands numbered seats over as a list with gaps once most are taken. */
  function taken(seats){ return Object.keys(seats || {}).filter(function(k){ return seats[k]; }).length; }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  /* calm: how long a new connection is left to the page itself first, so that joining a room is never held up by the count. */
  function attach(db, SV, calm){
    if (calm === undefined) calm = 1000;
    SV = SV || root.firebase.database.ServerValue;
    var auth = db.app.auth(), base = db.ref("tally"), uid = null, live = false, line = 0, seat = null, busy = false, off = false, offset = 0, timer = null, first = null, lost = 0, tok = "";
    function soon(){ clearTimeout(first); first = setTimeout(sit, calm); }
    var read = async function(path){ return (await base.child(path).get()).val() || {}; };
    db.ref(".info/serverTimeOffset").on("value", function(s){ offset = s.val() || 0; });
    async function sit(){
      if (off || busy || seat !== null || !uid || !live) return;
      busy = true;
      for (var tries = 0; tries < 8 && live && uid && seat === null; tries++){
        var mine = line, me = uid, n = null;
        try {
          var got = await Promise.all([read("seats"), read("pass/" + me)]), seats = got[0], pass = got[1], t = Date.now() + offset;
          for (var old in seats) if (seats[old] && seats[old] < t - DAY - 60000){ base.child("seats/" + old).remove().catch(function(){}); }
          var free = [], k = [0, 1, 2, 3].filter(function(i){ return !pass[i] || seats[pass[i].n] !== pass[i].t; })[0];
          for (var i = 0; i < SEATS; i++) if (!seats[i]) free.push(i);
          if (k === undefined || !free.length || mine !== line || me !== uid) break;       /* four of theirs already */
          n = free[Math.floor(Math.random() * free.length)];
          var v = {}; v["seats/" + n] = SV.TIMESTAMP; v["pass/" + me + "/" + k] = { n: String(n), t: SV.TIMESTAMP };
          /* Asked for first, so a page closed at that very moment leaves nothing behind: the
             server empties the seat when this connection goes, whatever the reason. */
          base.child("seats/" + n).onDisconnect().remove().catch(function(){});
          await base.update(v);
          /* The line dropped meanwhile and the write went out again on a new one, or they signed out. */
          if (mine !== line || me !== uid){ base.child("seats/" + n).remove().catch(function(){}); continue; }
          seat = n; clearTimeout(timer); timer = setTimeout(function(){ stand(); sit(); }, LONG);
          await look();
        } catch(e){
          if (n === null){ if (/permission/i.test(String(e))) off = true; break; }          /* the rules don't know tally/ */
          base.child("seats/" + n).onDisconnect().cancel().catch(function(){});
          await wait(100 * (tries + 1) * (1 + Math.random()));                              /* somebody took that seat first */
        }
      }
      busy = false;
      if (seat === null && live && uid && mine !== undefined && mine !== line) sit();
      /* Four of theirs still taken (a connection that ended badly can hold on for a minute or two): look again later. */
      else if (seat === null && live && uid && !off){ clearTimeout(timer); timer = setTimeout(sit, 60000); }
    }
    /* Once they have signed out, neither this page nor the server's own clean-up may
       empty the seat any more (v2.249.0: it stood there for a day): a plain request
       with the pass they had a moment ago does. */
    function gave(n, was){
      try { var u = new URL(base.child("seats/" + n).toString()); u.pathname += ".json"; u.searchParams.set("auth", was); root.fetch(u.href, { method: "DELETE", keepalive: true }).catch(function(){}); } catch(e){}
    }
    if (auth.onIdTokenChanged) auth.onIdTokenChanged(function(u){ if (!u) return; var id = u.uid; u.getIdToken().then(function(t){ if (auth.currentUser && auth.currentUser.uid === id) tok = { id: id, t: t }; }).catch(function(){}); });
    function stand(){ if (seat === null) return; base.child("seats/" + seat).onDisconnect().cancel().catch(function(){}); base.child("seats/" + seat).remove().catch(function(){}); seat = null; clearTimeout(timer); }
    async function look(){
      for (var tries = 0; tries < 6; tries++){
        var got = await Promise.all([read("seats"), read("c/up")]), n = taken(got[0]), d = due(n, got[1]);
        /* 100 stays up for an hour unless the crowd has gone home: the rules know, so just try. */
        var later = n > 45 && d.down.indexOf(100) >= 0; if (later) d.down.pop();
        var v = { "c/now": n, "c/at": SV.TIMESTAMP };
        if (later){ var x = { "c/now": n, "c/at": SV.TIMESTAMP, "c/up/100": null }; await base.update(x).catch(function(){}); }
        if (!d.note.length && !d.down.length) return;
        d.down.forEach(function(m){ v["c/up/" + m] = null; });
        d.note.forEach(function(m){ var id = pushId(); v["marks/" + id] = { m: String(m), t: SV.TIMESTAMP }; v["c/up/" + m] = id; });
        try { await base.update(v); return; }
        catch(e){ await wait(60 + Math.random() * 240 * (tries + 1)); }                     /* the number moved, or somebody noted it */
      }
    }
    auth.onAuthStateChanged(function(u){ var id = u ? u.uid : null; if (id === uid) return; if (uid && seat !== null){ if (tok && tok.id === uid) gave(seat, tok.t); else if (live) stand(); } clearTimeout(timer); seat = null; uid = id; soon(); });
    db.ref(".info/connected").on("value", function(s){ live = !!s.val(); if (live) line++; else if (seat !== null) lost = Date.now(); seat = null; clearTimeout(timer); if (live){ if (Date.now() - lost < 60000) sit(); else soon(); } });  /* a dropped line that is back takes its place again at once */
  }
  /* Turned away, the site is full. ask(path, options) is conn.js's plain web
     request under the database, slot the number of this page's waiting note. */
  async function full(ask, slot){
    try {
      var c = await (await ask("tally/c", {})).json() || {}, n = taken(await (await ask("tally/seats", {})).json());
      if (!(n >= 50) || (c.up && c.up[100])) return false;
      var id = pushId(), sv = { ".sv": "timestamp" }, v = { "c/now": n, "c/at": sv }; v["marks/" + id] = { m: "100", t: sv, w: String(slot) }; v["c/up/100"] = id;
      return (await ask("tally", { method: "PATCH", body: JSON.stringify(v) })).ok;
    } catch(e){ return false; }
  }
  root.TPTally = { attach: attach, full: full, due: due };
})(typeof window !== "undefined" ? window : globalThis);
