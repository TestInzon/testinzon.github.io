/* device.js: the page's side of the files that stay on the device (sw.js), on every page.
   ─────────────────────────────────────────────────────────────────
   · Lets the worker in once the page is quiet, and hands it what this page has already fetched, so nothing comes twice.
   · In quiet moments, never in a count or a round: first what a release has changed of the files this device has, then
     every script and page of the release, so that an open page never needs one that is no longer on the server.
     Nothing by itself with data saver on or on a 2G line; on mobile data only what has changed, and little of it.
   · "Download everything" (the button is in Settings: download.js). It goes on while the player walks through the site,
     rests in every round, and begins again where it was after a closed page or a lost line.
   · Asks now and then, while the page is in front, whether there is a newer release. The next page is then the new one by
     itself. A page of a release that can no longer share a room (release.js, plays_with) says so in the lobby and offers Refresh.

     TPDevice.release          this page's release, "2.540.0"
     TPDevice.newest()         the newest known, or ""
     TPDevice.on(what, f)      "new": a newer release is out. "change": the download has moved on
     TPDevice.fresh()          true if a newer release is out than this page's
     TPDevice.all              the download: state(), start(), pause(), stop(), drop(), look()                                */
(function(){
  "use strict";
  var w = window, d = document, n = w.navigator || {}, ON = false;
  var release = (function(){ var s = d.currentScript, m = s && /\?v=(\d+\.\d+\.\d+)/.exec(s.src || ""); return m ? m[1] : ""; })();
  var newest = "", oldest = "", ears = { "new": [], change: [] };
  function say(k, x){ ears[k].slice().forEach(function(f){ try { f(x); } catch(e){} }); }
  function later(a, b){ a = String(a).split("."); b = String(b).split("."); for (var i = 0; i < 3; i++) if (+a[i] !== +b[i]) return +a[i] > +b[i]; return false; }
  function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  function get(k){ try { return JSON.parse(w.localStorage.getItem(k) || "null"); } catch(e){ return null; } }
  function set(k, v){ try { if (v === null) w.localStorage.removeItem(k); else w.localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }

  /* Our own test computers ask for it by name (window.TP_FILES), or every check would play against a store. */
  var local = /^(localhost|127\.|\[::1\])/.test(w.location.hostname);
  var can = !!(n.serviceWorker && w.caches && w.crypto && w.crypto.subtle && w.isSecureContext && w.MessageChannel && w.TextDecoder && w.fetch) && (!local || w.TP_FILES === true);

  /* ---------- talking to the worker ---------- */
  function worker(){ return can && n.serviceWorker.controller; }
  function ask(m, ms){
    return new Promise(function(done){
      var c = worker(); if (!c) return done({});
      var line = new MessageChannel(), t = setTimeout(function(){ done({}); }, ms || 8000);
      line.port1.onmessage = function(e){ clearTimeout(t); done(e.data || {}); };
      try { c.postMessage(m, [line.port2]); } catch(e){ clearTimeout(t); done({}); }
    });
  }
  function hear(r){
    if (!r) return; if (r.plays_with) oldest = r.plays_with;
    if (r.mode){ var was0 = off; off = r.mode !== "on"; if (off !== was0) change(); }
    if (r.v && r.v !== newest){ var was = newest; newest = r.v; if (release && later(newest, release) && newest !== was) say("new", newest); }
    old();
  }
  if (can){
    n.serviceWorker.addEventListener("message", function(e){
      var m = e.data || {};
      if (m.tp === "new"){ hear({ v: m.v }); soon(); } else if (m.tp === "full"){ full = true; change(); } else if (m.tp === "off"){ off = true; change(); }
    });
    n.serviceWorker.addEventListener("controllerchange", function(){ if (worker()) hello(); });
    if (worker()) hello();
  }
  var up = false, off = false, full = false;
  function hello(){ ask({ tp: "hi", v: release, up: up }).then(hear).then(function(){ if (wants.length) wants.splice(0).forEach(function(f){ f(); }); }); }
  var wants = [];   // asked for before the worker was in

  /* ---------- a page that doesn't finish opening ---------- */
  var OPEN = "tp_opening";
  if (can && ON && worker() && !d.prerendering){
    var times = (+get(OPEN) || 0) + 1; set(OPEN, times);
    if (times > 3){ ask({ tp: "drop", code: true }); set(OPEN, null); }   // the kept scripts go, the next page takes them from the line
  }

  /* ---------- may we, and is it quiet? ---------- */
  function line(){ return n.connection || {}; }
  function allowed(){ var c = line(); return !c.saveData && !/2g/.test(c.effectiveType || ""); }
  function mobile(){ return line().type === "cellular"; }
  function thrifty(){ var c = line(); return mobile() || c.effectiveType === "3g" || !!(w.TPAhead && w.TPAhead.thrifty && w.TPAhead.thrifty()); }
  function playing(){ return !!(w.TPAhead && w.TPAhead.playing && w.TPAhead.playing()); }
  function busy(){ if (!w.TPAhead || !w.TPAhead.state) return false; var s = w.TPAhead.state(); return s.going || s.waiting > 0; }   // what the next page needs goes first (ahead.js)
  function quiet(all){ return d.readyState === "complete" && !d.prerendering && !playing() && n.onLine !== false && (all || (!d.hidden && !busy())); }
  function calm(all){ return new Promise(function(go){ (function look(){ if (quiet(all)) go(); else setTimeout(look, 700); })(); }); }

  /* ---------- fetching in the background ---------- */
  var KEY = "tp_everything";   // { on: 1, paused: 0, mobile: 1 } while somebody wants everything
  function want(){ var o = get(KEY); return o && o.on ? o : null; }
  var plan = null, going = false, again = false, tell = 0;
  function change(){ var t = Date.now(); clearTimeout(tell); tell = setTimeout(function(){ say("change", state()); }, 60); }
  function look(){ if (can && ON && !worker()) return new Promise(function(go){ wants.push(function(){ go(look()); }); }); return ask({ tp: "plan" }, 20000).then(function(p){ if (p && p.v){ plan = p; note(); } change(); return plan; }); }
  function note(){ var o = want(), a = plan && !plan.need.length ? plan.all : 0; if (o && (o.done || 0) !== a){ o.done = a; set(KEY, o); } }   // so that Settings says at once, on the next opening, that all is here
  function held(){ var o = want(); return !o || o.paused || off || full ? true : mobile() && !o.mobile; }
  function soon(){ again = true; if (!going) run(); }
  function run(){
    going = true; again = false;
    return calm(!!want()).then(function(){ return sleep(want() ? 0 : 1500); }).then(function(){
      if (off || !worker()) return;
      return look().then(function(p){
        if (!p || !p.v) return;
        var all = want() && !held(), l = [];
        if (all) l = p.need.slice(); else if (allowed()){ l = p.news.slice(); if (thrifty()) l = cap(l, 1500000); else l = l.concat(p.code.filter(function(x){ return !p.news.some(function(y){ return y[0] === x[0]; }); })); }
        if (!p.news.length) ask({ tp: "whole", v: p.v });
        if (!l.length) return ask({ tp: "tidy" }, 20000);
        l.sort(function(a, b){ return rank(a) - rank(b); });
        var news = p.news.map(function(x){ return x[0]; });
        return lanes(l, all).then(function(){ if (plan && plan.v === p.v && !plan.need.some(function(x){ return news.indexOf(x[0]) >= 0; })) return ask({ tp: "whole", v: p.v }); }).then(function(){ if (!again) return ask({ tp: "tidy" }, 20000); }).then(look);
      });
    }).catch(function(){}).then(function(){ going = false; change(); if (again) run(); });
  }
  function cap(l, most){ var s = 0; return l.filter(function(x){ return (s += x[1]) <= most; }); }
  function rank(x){ return /\.(html|js|css|json|webmanifest)$/.test(x[0]) ? 0 : /^music\//.test(x[0]) ? 3 : x[1] > 400000 ? 2 : 1; }   // pages first, the long tunes last
  function lanes(l, all){
    var end = false, fails = 0;
    function lane(){
      if (end || !l.length || again || (all ? held() : !allowed())) return;
      return calm(all).then(function(){
        var x = l.shift(); if (!x || end || (all && held())) return;
        return ask({ tp: "get", path: x[0] }, 280000).then(function(r){
          if (r.ok){ fails = 0; if (plan){ plan.have += x[1]; plan.need = plan.need.filter(function(y){ return y[0] !== x[0]; }); } change(); return; }
          if (r.full){ full = true; end = true; change(); return; }
          if (++fails > 6){ end = true; if (all) setTimeout(soon, 20000); return; }   // the line is gone, or the site is being laid out anew: a little later
          return sleep(800);
        });
      }).then(lane);
    }
    return Promise.all((all ? [1, 2, 3, 4, 5, 6] : [1, 2, 3]).map(lane));
  }
  /* What this page fetched before there was a worker: it asks the browser for it again, which still has it. */
  function handOver(){
    var l = []; try { l = w.performance.getEntriesByType("resource").map(function(e){ return e.name; }); } catch(e){}
    var base = new URL("./", d.baseURI).href; l.push(base + (w.location.pathname.split("/").pop() || "index.html"));
    l = l.filter(function(u, i, a){ return u.indexOf(base) === 0 && a.indexOf(u) === i; });
    return l.reduce(function(p, u){ return p.then(function(){ var q = u.slice(base.length).split("#")[0].split("?"); return calm().then(function(){ return ask({ tp: "get", path: decodeURIComponent(q[0]), q: q[1] ? "?" + q[1] : "" }, 30000); }); }); }, Promise.resolve());
  }

  /* ---------- Download everything ---------- */
  function state(){
    var o = want(), was = !plan && o && o.done, p = plan || { all: was || 0, have: was || 0, need: [], news: [] };
    return { shut: off || !ON, able: can && ON, can: can && ON && !off && !!worker(), known: !!(plan || was), on: !!o, paused: !!(o && o.paused), full: full, line: n.onLine !== false, resting: playing(), mobile: mobile(), waits: !!(o && !o.paused && mobile() && !o.mobile),
      all: p.all, have: p.have, left: p.need.reduce(function(s, x){ return s + x[1]; }, 0), files: p.need.length, done: !!(plan || was) && !p.need.length };
  }
  var all = {
    state: state, look: look,
    start: function(){
      full = false; set(KEY, { on: 1, mobile: mobile() ? 1 : 0 });
      /* so that the phone doesn't clear it when room gets short. Firefox would ask with a window of its own: there it stays as it is. */
      try { if (n.storage && n.storage.persist && !/firefox/i.test(n.userAgent)) n.storage.persist(); } catch(e){}
      soon(); change();
    },
    pause: function(){ var o = want(); if (o){ o.paused = 1; set(KEY, o); } ask({ tp: "stop" }); change(); },
    stop: function(){ set(KEY, null); ask({ tp: "stop" }); change(); },   // what has come stays
    drop: function(){ set(KEY, null); full = false; return ask({ tp: "stop" }).then(function(){ return ask({ tp: "drop" }, 30000); }).then(look).then(function(){ setTimeout(soon, 4000); }); },
    room: function(){ return n.storage && n.storage.estimate ? n.storage.estimate().then(function(e){ return e.quota - e.usage; }, function(){ return Infinity; }) : Promise.resolve(Infinity); }
  };

  /* ---------- a room with people on a release that no longer fits ---------- */
  var told = false;
  function old(){
    if (told || !oldest || !release || !later(oldest, release) || d.hidden) return;
    var room = null; try { room = typeof impState !== "undefined" ? impState.room : typeof mpState !== "undefined" && mpState.active ? mpState.room : null; } catch(e){}
    if (!room || playing()) return; told = true;
    var ko = /^ko/.test(d.documentElement.lang || ""), box = d.createElement("div"), b = d.createElement("button");
    box.id = "tpOldRelease"; box.setAttribute("role", "status");
    box.style.cssText = "position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;margin:0 auto;max-width:420px;padding:14px 18px;border-radius:18px;background:#194990;color:#fff;font:500 16px/1.45 Lexend,'Noto Sans KR',system-ui,sans-serif;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.28)";
    box.textContent = ko ? "13 Pages가 새로워졌어요. 모두 같은 버전으로 함께하도록 새로고침해 주세요. 자리는 그대로 있어요." : "13 Pages has been updated. Refresh so that everybody here plays the same version. Your seat stays yours.";
    b.type = "button"; b.textContent = ko ? "새로고침" : "Refresh";
    b.style.cssText = "display:block;margin:12px auto 0;padding:10px 22px;min-height:44px;border:0;border-radius:999px;background:#fff;color:#194990;font:inherit;font-weight:700;cursor:pointer";
    b.addEventListener("click", function(){ w.location.reload(); }); box.appendChild(b); d.body.appendChild(box);
  }

  /* ---------- while the page is open ---------- */
  var asked = Date.now();
  function check(){
    if (d.hidden || n.onLine === false) return; asked = Date.now();
    if (worker()) return void ask({ tp: "ask" }).then(hear);
    if (local && !can) return;
    w.fetch("release.js", { cache: "no-store" }).then(function(r){ return r.ok ? r.text() : ""; }).then(function(t){   // a browser without workers is told, too
      hear({ v: (/\?v=(\d+\.\d+\.\d+)/.exec(t) || [])[1], plays_with: (/plays_with:\s*"([\d.]+)"/.exec(t) || [])[1] }); }).catch(function(){});
  }
  d.addEventListener("visibilitychange", function(){ if (!d.hidden && Date.now() - asked > 60000) check(); });
  setInterval(function(){ if (Date.now() - asked > 5 * 60000) check(); else old(); }, 15000);
  w.addEventListener("online", function(){ if (want() && !held()) soon(); });
  w.addEventListener("storage", function(e){ if (e.key === KEY) { change(); if (want() && !held()) soon(); } });

  /* ---------- letting the worker in, or out ---------- */
  function ours(r){ var k = r.active || r.waiting || r.installing; return !!k && /\/sw\.js$/.test(k.scriptURL); }
  function begin(){
    up = true; set(OPEN, null);
    if (!can) return;
    if (!ON){ n.serviceWorker.getRegistrations().then(function(l){ l.filter(ours).forEach(function(r){ r.unregister(); }); }).catch(function(){}); ["tp-files", "tp-files-meta"].forEach(function(k){ w.caches.delete(k).catch(function(){}); }); return; }
    var first = !worker(); hello();
    calm().then(function(){ return sleep(first ? 1500 : 0); }).then(function(){ return n.serviceWorker.register("sw.js", { updateViaCache: "none" }); }).then(function(){
      if (!first) return; return new Promise(function(go){ (function wait(i){ if (worker() || i > 60) go(); else setTimeout(function(){ wait(i + 1); }, 250); })(0); }).then(function(){ return worker() && allowed() ? handOver() : 0; });
    }).then(function(){ if (worker()) soon(); }).catch(function(){});
  }
  function whole(){ (function look(i){ if (w.__tpWhole || i > 20) begin(); else setTimeout(function(){ look(i + 1); }, 250); })(0); }   // every script came (the snippet "A file that didn't come")
  if (d.readyState === "complete") whole(); else w.addEventListener("load", whole);
  w.addEventListener("pageshow", function(e){ if (e.persisted){ hello(); check(); } });

  w.TPDevice = { release: release, newest: function(){ return newest; }, on: function(k, f){ if (ears[k]) ears[k].push(f); }, fresh: function(){ return !!(newest && release && later(newest, release)); }, all: all, check: check };
})();
