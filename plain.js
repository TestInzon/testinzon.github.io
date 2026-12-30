/* plain.js — v2.153.0 · an account works without a place.
   ─────────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "once the announcement goes up … they'll all
   start to sign up. I don't want it to be limited where only a few people
   can". Firebase's free plan holds 100 live connections at once, and signing
   up needed one: person 101 got an account and then stood at the form, and
   after a reload at "Loading…", for as long as the site was full.

   Plain web requests to the same database take no place ("It does not include
   RESTful requests", Firebase's billing page). So while this page has no live
   connection, the reads and writes that belong to an account go that way:
   users/, usernames/ and friendCodes/ (and, since v2.431.0, bug reports:
   reports/, admins/; since v2.654.0 a look at how many places are taken). The database rules check them exactly as before. Rooms, presence and anything else live still need a place.

   · Connected: nothing here runs, every call goes straight to Firebase's code.
   · v2.366.0: a page that opens while the site is full used to stand there for
     those three seconds, every page anew. Once a page of this tab has waited in
     vain, the next ones wait only SHORT_MS, until a page gets a place again or
     two minutes have passed.
   · Not connected for GRACE_MS: once() is answered by whichever way comes
     first; set, update, remove and transaction are sent by plain request, once,
     never both ways. A transaction holds the value's version (ETag), so two
     tabs or two people can't overwrite each other. on("value") is told what is
     stored now, and again after a change made here.
   · A change already handed to Firebase's code during a short drop goes first:
     a later one to the same spot follows it there, so an old value never lands
     on a newer one.
   · No answer by plain request either (offline, or the month's allowance is
     gone): the call is handed to Firebase's code, which keeps it as it always did.
   conn.js calls attach(); a page needs only this script before conn.js. */
(function(){
  "use strict";
  var GRACE_MS = 3000, SHORT_MS = 400, FULL_FOR = 120000, FULL_KEY = "tp_full_at", TRIES = 8, PATHS = /^\/(users|usernames|friendCodes|admins|reports)(\/|$)/, LOOKS = /^\/tally\/(marks|seats)$/;   // LOOKS: only looked at by once(), never written this way
  var dbs = [], listeners = [], pending = [], O = null;

  function entry(ref){ for (var i = 0; i < dbs.length; i++) if (dbs[i].db === ref.database) return dbs[i]; return null; }
  function pathOf(ref){ try { return decodeURIComponent(new URL(ref.toString()).pathname).replace(/\/+$/, "") || "/"; } catch(e){ return ""; } }
  function touches(a, b){ return a === b || a.indexOf(b + "/") === 0 || b.indexOf(a + "/") === 0; }
  function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  /* Did this tab find the site full a moment ago? (v2.366.0) */
  var grace = GRACE_MS, marked = null;
  try { if (Date.now() - Number(sessionStorage.getItem(FULL_KEY) || 0) < FULL_FOR) grace = SHORT_MS; } catch(e){}
  function mark(full){
    if (marked === full) return;
    marked = full; if (!full) grace = GRACE_MS;
    try { if (full) sessionStorage.setItem(FULL_KEY, String(Date.now())); else sessionStorage.removeItem(FULL_KEY); } catch(e){}
  }
  /* True = use Firebase's own way, false = no place, go plain. */
  function live(d){
    if (d.connected()) return true;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
    return d.only() ? false : Date.now() - d.since() >= (d.ever() ? GRACE_MS : grace) ? false : null;
  }
  async function settle(d){
    for (;;){ var l = live(d); if (l !== null){ if (!l && !d.only()) mark(true); return l; } await sleep(100); }
  }
  async function ask(d, url, method, body, headers){
    var tok = "", u = new URL(url), res;
    try { tok = (d.token && await d.token()) || ""; } catch(e){}
    u.pathname = u.pathname.replace(/\/+$/, "") + "/.json";
    u.pathname = u.pathname.replace(/([^\/])\/\.json$/, "$1.json");
    if (tok) u.searchParams.set("auth", tok);
    var text = body === undefined ? undefined : JSON.stringify(body);
    try { res = await fetch(u.href, { method: method, body: text, headers: headers || {}, cache: "no-store", keepalive: !!text && text.length < 60000 }); }
    catch(e){ throw { away: true }; }
    if (res.status === 412) return { changed: true };
    if (res.status === 401 || res.status === 403){ var no = new Error("PERMISSION_DENIED: Permission denied"); no.code = "PERMISSION_DENIED"; throw no; }
    if (!res.ok) throw { away: true };
    d.works();
    return { val: method === "GET" ? await res.json() : body, tag: res.headers.get("ETag") };
  }
  function copy(v){ return v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)); }
  function snap(ref, v){
    v = copy(v);
    return {
      key: ref.key, ref: ref, val: function(){ return copy(v); }, toJSON: function(){ return copy(v); }, exists: function(){ return v !== null; },
      child: function(p){ return snap(ref.child(p), String(p).split("/").filter(Boolean).reduce(function(x, k){ return x && typeof x === "object" && x[k] !== undefined ? x[k] : null; }, v)); },
      hasChild: function(p){ return this.child(p).exists(); },
      hasChildren: function(){ return !!v && typeof v === "object"; },
      numChildren: function(){ return v && typeof v === "object" ? Object.keys(v).length : 0; },
      forEach: function(f){ return v && typeof v === "object" ? Object.keys(v).some(function(k){ return f(snap(ref.child(k), v[k])) === true; }) : false; }
    };
  }
  /* What a listener is told while there is no place. */
  function tell(l, soon){
    clearTimeout(l.timer);
    l.timer = setTimeout(async function(){
      if (await settle(l.d) || !l.d.feeds()) return;
      try {
        var got = await ask(l.d, l.ref.toString(), "GET");
        if (listeners.indexOf(l) >= 0 && !l.d.connected()) l.cb.call(l.ctx || null, snap(l.ref, got.val));
      } catch(e){}
    }, soon ? 30 : 0);
  }
  function changed(paths){ listeners.forEach(function(l){ if (paths.some(function(p){ return touches(p, l.path); })) tell(l, true); }); }

  /* One change. paths: what it touches; theirs: Firebase's own way; ours: the plain one. */
  function write(ref, d, paths, theirs, ours){
    var keep = function(){
      var p = theirs(), mark = { paths: paths };
      if (!d.connected() && p && p.then){
        pending.push(mark);
        var done = function(){ pending = pending.filter(function(x){ return x !== mark; }); };
        p.then(done, done);
      }
      return p;
    };
    if (d.connected() || !paths.length || !paths.every(function(p){ return PATHS.test(p); })) return keep();
    if (live(d) === null && d.ever()) return keep();                    /* a short drop */
    if (pending.some(function(x){ return x.paths.some(function(a){ return paths.some(function(b){ return touches(a, b); }); }); })) return keep();
    return settle(d).then(function(l){
      if (l) return keep();
      return ours().then(function(r){ changed(paths); return r; }, function(e){
        if (!e || !e.away) throw e;
        d.fails(); return keep();
      });
    });
  }
  function called(p, cb){ if (cb) p.then(function(){ cb(null); }, function(e){ cb(e); }); return p; }

  function patch(proto){
    O = { set: proto.set, update: proto.update, remove: proto.remove, transaction: proto.transaction, once: proto.once, on: proto.on, off: proto.off };
    proto.set = function(v, cb){
      var r = this, d = entry(r); if (!d || d.connected()) return O.set.apply(r, arguments);
      return called(write(r, d, [pathOf(r)], function(){ return O.set.call(r, v); }, function(){ return ask(d, r.toString(), "PUT", v === undefined ? null : v).then(function(){}); }), cb);
    };
    proto.remove = function(cb){
      var r = this, d = entry(r); if (!d || d.connected()) return O.remove.apply(r, arguments);
      return called(write(r, d, [pathOf(r)], function(){ return O.remove.call(r); }, function(){ return ask(d, r.toString(), "PUT", null).then(function(){}); }), cb);
    };
    proto.update = function(v, cb){
      var r = this, d = entry(r); if (!d || d.connected()) return O.update.apply(r, arguments);
      var at = pathOf(r), paths = Object.keys(v || {}).map(function(k){ return (at === "/" ? "" : at) + "/" + k.replace(/^\/+/, ""); });
      return called(write(r, d, paths, function(){ return O.update.call(r, v); }, function(){ return ask(d, r.toString(), "PATCH", v).then(function(){}); }), cb);
    };
    proto.transaction = function(fn, cb, local){
      var r = this, d = entry(r); if (!d || d.connected()) return O.transaction.apply(r, arguments);
      var p = write(r, d, [pathOf(r)], function(){ return O.transaction.call(r, fn, undefined, local); }, async function(){
        for (var i = 0; i < TRIES; i++){
          var got = await ask(d, r.toString(), "GET", undefined, { "X-Firebase-ETag": "true" });
          var next = fn(copy(got.val));
          if (next === undefined) return { committed: false, snapshot: snap(r, got.val) };
          var put = await ask(d, r.toString(), "PUT", next, got.tag ? { "if-match": got.tag } : {});
          if (!put.changed) return { committed: true, snapshot: snap(r, next) };
          await sleep(50 + Math.random() * 150);
        }
        throw new Error("maxretry");
      });
      if (cb) p.then(function(x){ cb(null, x.committed, x.snapshot); }, function(e){ cb(e, false, null); });
      return p;
    };
    proto.once = function(type, cb, bad, ctx){
      var r = this, d = entry(r);
      if (!d || d.connected() || type !== "value" || !PATHS.test(pathOf(r)) && !LOOKS.test(pathOf(r))) return O.once.apply(r, arguments);
      var theirs = O.once.call(r, "value"), p = new Promise(function(done, no){
        theirs.then(done, no);
        settle(d).then(function(l){ if (!l) ask(d, r.toString(), "GET").then(function(got){ done(snap(r, got.val)); }, function(e){ if (e && e.away) d.fails(); else no(e); }); });
      });
      if (typeof cb === "function") p.then(function(s){ cb.call(ctx || (typeof bad === "object" ? bad : null), s); }, function(e){ if (typeof bad === "function") bad.call(ctx || null, e); });
      return p;
    };
    proto.on = function(type, cb, bad, ctx){
      var r = this, d = entry(r), out = O.on.apply(r, arguments);
      if (d && type === "value" && typeof cb === "function" && PATHS.test(pathOf(r))){
        var l = { ref: r, path: pathOf(r), cb: cb, ctx: ctx || (typeof bad === "object" ? bad : null), d: d, timer: null };
        listeners.push(l);
        if (!d.connected()) tell(l);
      }
      return out;
    };
    proto.off = function(type, cb){
      var r = this, at = pathOf(r);
      listeners = listeners.filter(function(l){
        var gone = l.d.db === r.database && l.path === at && (!type || type === "value") && (!cb || l.cb === cb);
        if (gone) clearTimeout(l.timer);
        return !gone;
      });
      return O.off.apply(r, arguments);
    };
    if (window.TPStatus && TPStatus.guard) TPStatus.guard(proto);      /* a ghost admin's page tells others nothing (status.js); it stands in front of both ways */
  }

  window.TPPlain = {
    /* o: { connected, since (when the line went, or the page began), ever,
       only (this page never asks for a place), feeds, token, works, fails } */
    attach: function(db, o){
      try {
        if (!O) patch(Object.getPrototypeOf(db.ref()));
        dbs.push(Object.assign({ db: db }, o));
        db.ref(".info/connected").on("value", function(s){ if (s && s.val()) mark(false); });
      } catch(e){}
    }
  };
})();
