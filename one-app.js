/* one-app.js: the site as one app. The owner, 26 Dec 2026: "make it so that the game runs like a seamless app instead of
   separate webpages".
   ────────────────────────────────────────────────────────────────────────────
   One page stays open from the first tap to the last and holds a frame. Every page of the site is still its own file and runs in
   that frame just as it does by itself. Going somewhere means: the next page is made ready out of sight, then the two change
   places softly. Nothing goes white, the music plays on, and the browser's address, back button and title follow along.
     outside   (the page that stays) starts here as soon as a page is opened by its address
     inside    (each page in the frame) starts here too, before anything else on it runs
   The pages know nothing of it. A page being made ready believes what a page the browser prepares in advance believes
   (document.prerendering), so everything that waits for that waits here too: Firebase, counts, sounds, films.
   ON below is the one switch: "all", "ask" (only whoever opened an address with ?one=1 once; ?one=0 ends it) or "off". Whoever is
   inside when it goes off comes out at the next page. Without it, or if anything here fails, the site is the separate pages it always was.
   For everybody who changes a page: docs/ONE-APP.md. Checks: tests/check-v2-one-app.js, tests/one-app.mjs. */
(function(){
  "use strict";
  var ON = "all";
  /* The pages that live inside. The others (sign-in with Google's own page behind it, the page an email opens) are opened as ever. */
  var PAGES = ["home", "house", "photos", "universe", "square", "profile", "friends", "settings", "account", "review", "origin", "where", "fast-victorious", "stamp", "impostor"];
  var GRAND = ["home", "origin", "review"];   // blue behind the logo (body.grand)
  var API = 1;   // raise it when inside and outside no longer understand each other: then the next page is a real load

  /* What the page that stays is made of. A page of a later release compares: only if this has changed must the page that stays be opened anew */
  var SELF = [API, PAGES, outside, ls, ss, on, name, ours, abs, bare, steps].join("\n");

  var w = window, d = document, top = null, box = null, V = (/\?v=([\d.]+)/.exec((d.currentScript || {}).src || "") || [])[1] || "";
  try { if (w.top !== w && w.top.location.origin === w.location.origin && w.top.TPOne && w.frameElement && w.frameElement.tpPage){ top = w.top.TPOne; box = w.frameElement; } } catch(e){ return; }
  function ls(k, v){ try { if (v === undefined) return w.localStorage.getItem(k); if (v === null) w.localStorage.removeItem(k); else w.localStorage.setItem(k, v); } catch(e){} return null; }
  function ss(k, v){ try { if (v === undefined) return w.sessionStorage.getItem(k); if (v === null) w.sessionStorage.removeItem(k); else w.sessionStorage.setItem(k, v); } catch(e){} return null; }
  /* An iPhone or iPad keeps the separate pages until this was seen on a real one: it doesn't make a page shorter for its keyboard, and only the page
     outside would hear of it. ?one=1 tries it there */
  var APPLE = typeof navigator.standalone === "boolean" && navigator.maxTouchPoints > 0;
  function on(){ var me = ls("tp_one"); return ON === "all" ? me === "1" || (me !== "0" && !APPLE && !(navigator.webdriver && /^(localhost|127\.)/.test(w.location.hostname))) : ON === "ask" && me === "1"; }
  function name(u){ var m = /^\/(?:([a-z-]+)(?:\.html)?)?$/.exec(u.pathname); return m ? m[1] || "index" : ""; }
  function ours(u){ return u.origin === w.location.origin && PAGES.indexOf(name(u)) >= 0; }
  function abs(u, base){ try { return new URL(u, base || w.location.href); } catch(e){ return null; } }
  function bare(u){ return u.origin + "/" + name(u) + u.search; }

  /* ═══ One step back, and never off the site ═══ (a friend of the owner's, 2 Jan 2027, had opened square.html by its address: "when he pressed "My home" it sent
     his tab to google.com"). The browser says neither where one step back leads nor whether that is ours: history.length counts whatever was open in this tab
     before, and inside the frame document.referrer is always our own address. So
       TPStep.before()         the address of the page one step back in this tab, "" when it isn't one of ours or nobody can tell
       TPStep.before("home")   is it that page?
     and history.back() from any script of ours does nothing when the step would lead off the site. The browser's own button stays as it is.
     A browser with the Navigation API knows its own steps of this site. For all others (iPhones before iOS 26.2, older Firefox) every step of ours carries
     its number and the address before it in its state (tpi, tpb); whatever isn't sure counts as the first one. tests/check-v2-steps.js, tests/steps.mjs */
  var native_ = { back: w.history.back, go: w.history.go, push: w.history.pushState, put: w.history.replaceState };
  function steps(W){
    function api(){ var n = W.navigation; try { return n && n.entries && n.currentEntry && n.currentEntry.index >= 0 ? n : null; } catch(e){ return null; } }
    function st(){ try { return W.history.state || {}; } catch(e){ return {}; } }
    /* several steps asked for at once: the browser takes them a moment later, and until then this one still stands where it stood */
    var due = 0, when = 0, stood = 0; function can(n){ var a = api(), i = a ? a.currentEntry.index : +st().tpi || 0, t = Date.now(); due = t - when > 1000 ? 0 : Math.max(0, due - Math.max(0, stood - i)); stood = i; if (i - due < n) return false; due += n; when = t; return true; }
    return { api: api, state: st, can: can, before: function(page){ var n = api(), e = n && n.entries()[n.currentEntry.index - 1], u = n ? e && e.url || "" : +st().tpi > 0 ? st().tpb || "" : ""; if (u && abs(u).origin !== W.location.origin) u = ""; return page ? !!u && name(abs(u)) === page : u; },
      /* what the next step's state carries, over what the page itself wants kept in it */
      mark: function(s, how){ if (api()) return s; var o = {}, c = st(); if (s && typeof s === "object") for (var k in s) o[k] = s[k]; else if (s !== null && s !== undefined) return s; o.tpi = (+c.tpi || 0) + (how === "pushState" ? 1 : 0); o.tpb = how === "pushState" ? W.location.href : c.tpb || ""; return o; } };
  }
  var ST = steps(box ? w.top : w); w.TPStep = { before: ST.before };

  var stays = false;      // this page is the one that stays
  if (box) inside(); else if (w.top === w) outside();
  /* Here before in this tab: nothing fades in a second time (app.css, html.came) */
  function whole(){
    var many = [].filter.call(d.images, function(i){ if (i.complete || !i.src) return false; var r = i.getBoundingClientRect(); return r.width > 0 && r.top < w.innerHeight && r.bottom > 0; }).map(function(i){ return i.decode().catch(function(){}); });
    if (d.fonts && d.fonts.ready) many.push(d.fonts.ready);
    return Promise.race([Promise.all(many), new Promise(function(r){ setTimeout(r, 350); })]);
  }
  /* A page by itself (an iPhone's) that has been here before shows its ground alone until it is whole, two and a half seconds at most (one-app's frame does the
     same, first() below). Korean waits up to four: the file says it in English first, and nobody should see it change. Otherwise a very first visit shows each piece as it comes */
  function hold(ms){
    var c = d.documentElement.classList, end = function(){ if (end){ end = null; c.remove("hold"); } }; c.add("hold"); var css = d.createElement("style"); css.textContent = "html.hold:not(.from-room) body > *{visibility:hidden}" /* from one garage to the other its picture stands there all the while (garage-room.js) */; (d.head || d.documentElement).appendChild(css); setTimeout(function(){ if (end) end(); }, ms);
    d.addEventListener("DOMContentLoaded", function(){ setTimeout(function(){ whole().then(function(){ var go = function(){ if (end) end(); }; w.requestAnimationFrame(function(){ w.requestAnimationFrame(function(){ setTimeout(go, 0); }); }); /* the page and the browser have scrolled to where one was by then */ setTimeout(go, 160); }); }, 0); });
  }
  /* a page by itself: the same, and where the browser can't tell, its step gets its number here. Come by a link of ours: one further than the page before it. In its
     place (location.replace), or anything else: the history isn't longer, and nothing is sure but that page's own number */
  if (!box && w.top === w && !stays) (function(){
    var H = w.history; H.back = function(){ if (ST.can(1)) native_.back.call(H); }; H.go = function(n){ if (!(n < 0) || ST.can(-n)) native_.go.apply(H, arguments); }; if (ST.api()) return;
    var was = null, c = ST.state(); try { was = JSON.parse(ss("tp_step") || "null"); } catch(e){} var from = d.referrer && abs(d.referrer), own = was && from && from.origin === w.location.origin && from.pathname === abs(was.u).pathname;
    if (c.tpi === undefined) try { var o = {}; for (var k in c) o[k] = c[k]; o.tpi = own && H.length === was.n + 1 ? was.i + 1 : 0; o.tpb = o.tpi ? was.u : ""; native_.put.call(H, o, ""); } catch(e){}
    ["pushState", "replaceState"].forEach(function(h, j){ H[h] = function(s, t, u){ var a = [ST.mark(s, h), t]; if (arguments.length > 2) a.push(u); return native_[j ? "put" : "push"].apply(H, a); }; });
    w.addEventListener("pagehide", function(){ ss("tp_step", JSON.stringify({ i: +ST.state().tpi || 0, n: H.length, u: w.location.href })); });
  })();
  if (!box && w.top === w && !stays){ var ko = /^ko/.test(ls("tp_lang") || navigator.language || ""); if (ko || ls("tp_came") || ls("rrgGuestProfile")) hold(ko ? 4000 : 2500); }
  try { ls("tp_came", "1"); var seen_ = " " + (ss("tp_came") || "") + " ", me_ = name(w.location) || "x"; if (seen_.indexOf(" " + me_ + " ") >= 0 && !(box && box.tpPage && !box.tpPage.shown)) d.documentElement.classList.add("came"); else if (seen_.indexOf(" " + me_ + " ") < 0) ss("tp_came", (seen_ + me_).trim()); } catch(e){}

  function off(){ var x = (ss("tp_one_off") || "").split(":"); return +x[0] >= 3 || Date.now() - (+x[1] || 0) < 3e5; }      // how often a page was lost in this tab, and when last

  // ═══ outside: the page that stays ═══
  function outside(){
    var here = abs(w.location.href), ask = /[?&]one=([01])\b/.exec(here.search);
    if (ask){ ls("tp_one", ask[1]); here = abs(here.href.replace(/([?&])one=[01]&?/, "$1").replace(/[?&](?=#|$)/, "")); try { w.history.replaceState(w.history.state, "", here.href); } catch(e){} }
    if (!on() || !ours(here) || off() || !w.history.pushState || !("inert" in d.documentElement)) return;
    stays = true; d.write('<plaintext id="tpRest" style="display:none">');      // the rest of this page's file is let through as mere text: it runs inside

    var root = d.documentElement, now = null, next = null, ahead = null, count = 0, places = {}, reduce = w.matchMedia ? w.matchMedia("(prefers-reduced-motion: reduce)") : {};
    /* The first picture (the owner, 30 Dec 2026, on Home loaded again: "Ui flickering"): this page came first, white, in dark too, then the page inside piece by
       piece. Now this one has the ground of the page that comes, light or dark, with the blue at the top where it has one (grand.css), and the page
       inside is shown once it is whole, or a moment later on a slow line (first, below) */
    var dark0 = ls("tp_theme"); if (dark0 === "dark" || dark0 !== "light" && w.matchMedia && w.matchMedia("(prefers-color-scheme: dark)").matches) root.setAttribute("data-theme", "dark");
    if (GRAND.indexOf(name(here)) >= 0){ var blue = d.createElement("link"); blue.rel = "stylesheet"; blue.href = "grand.css" + (V ? "?v=" + V : ""); blue.setAttribute("blocking", "render"); (d.head || root).appendChild(blue); }
    var css = d.createElement("style");
    css.textContent = "html,body{margin:0;height:100%;background-color:#F7FAFC;--paper:#F7FAFC}html[data-theme=dark],html[data-theme=dark] body{background-color:#0D141B;--paper:#0D141B}body.grand{position:relative;z-index:0}"
      + ".tp-page{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;z-index:1}.tp-page.wait{visibility:hidden;z-index:0;pointer-events:none}.tp-page.first{visibility:hidden}.tp-page.come{z-index:2;animation:tpCome .2s cubic-bezier(.22,.61,.21,1) both}"
      + "@keyframes tpCome{from{opacity:0}}@media (prefers-reduced-motion:reduce){.tp-page.come{animation:none}}"
      + "#tpBusy{position:fixed;left:0;top:0;height:3px;width:100%;z-index:3;pointer-events:none;background:#3B82F6;transform-origin:0 0;transform:scaleX(0);opacity:0;transition:opacity .2s}#tpBusy.on{opacity:1;transform:scaleX(.85);transition:opacity .2s,transform 6s cubic-bezier(.1,.7,.2,1)}"
      + "#tpSay{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}";
    /* The frame fills the window to the pixel and nothing here scrolls or cuts: that is what lets a phone's address bar go away as the page inside is scrolled */
    (d.head || root).appendChild(css);
    var stage = d.createElement("div"), busy = d.createElement("div"), say = d.createElement("div");
    busy.id = "tpBusy"; busy.setAttribute("aria-hidden", "true"); say.id = "tpSay"; say.setAttribute("aria-live", "polite"); stage.append(busy, say);
    if (blue && d.body) d.body.classList.add("grand");
    (d.body || root).insertBefore(stage, d.body ? d.body.firstChild : null);      // before the text let through, which the browser goes on writing
    d.addEventListener("DOMContentLoaded", function(){ var t = d.getElementById("tpRest"); if (t) t.remove(); });

    /* What a page reads as it opens and what another page may have put there since: a page made ready before is only used if it is all still so */
    var NOISE = /^(tpAhead|tp_garage_over|tp_again|rrgMusicPlayNow|tp_one|tp_app|firebase|tp_house_pic|tpHomeHold|tp_came|tp_today)/, KEEPS = /^(tp_lang|tp_theme|tp_acct_|tp_active_slot|tp_house|rrgGuest|rrgAccountCache|rrgActiveSession|rrgSidebar|rrgMusic|tpSfx|tpAlone|sd|st)/;
    function stamp(){
      var l = [], i, k; try { for (i = 0; i < w.sessionStorage.length; i++){ k = w.sessionStorage.key(i); if (!NOISE.test(k)) l.push("s" + k + "=" + w.sessionStorage.getItem(k)); }
        for (i = 0; i < w.localStorage.length; i++){ k = w.localStorage.key(i); if (KEEPS.test(k) && !NOISE.test(k)) l.push("l" + k + "=" + w.localStorage.getItem(k)); } } catch(e){}
      return l.sort().join("\n");
    }
    function frame(u, o){
      var f = d.createElement("iframe"), p = f.tpPage = { key: String(o.key || Date.now().toString(36) + (++count)), url: u.href, shown: !o.wait, how: o.how || "navigate", y: o.y || 0, alive: false, ready: false, f: f };
      f.className = "tp-page" + (o.wait ? " wait" : ""); f.title = "13 Pages"; if (o.wait) f.inert = true;
      f.src = u.href; stage.appendChild(f);
      f.addEventListener("load", function(){ var ok = false; try { ok = f.contentWindow.location.href !== "about:blank"; } catch(e){} if (!p.alive && ok !== null) lost(p); });
      return p;
    }
    /* it can't run in the frame: this tab goes back to separate pages for five minutes, and for good only after the third time. Until
       28 December 2026 one lost file, a lift or a tunnel, was enough to make every change of page slow until the app was closed */
    function room(){ try { var S = now.f.contentWindow.TPSeat; return !!(S && S.here && S.here()); } catch(e){ return false; } }
    /* A newer release needs nothing here: each page inside comes from the newest one that is all on the device (sw.js), and nobody sees the change-over.
       Until 28 December 2026 every move after a release opened the whole site anew, in the middle of using it. Only if THIS file has changed what the
       page that stays does is the next move a real one, and never out of a room or in a match */
    function old(){ try { return !!now.self && now.self !== SELF && !room(); } catch(e){ return false; } }
    function lost(p){ if (p === now || p === next){ ss("tp_one_off", ((parseInt(ss("tp_one_off"), 10) || 0) + 1) + ":" + Date.now()); w.location.replace(p.url); if (abs(p.url).hash) w.location.reload(); } }
    function real(u, replace){ if (replace) w.location.replace(u); else w.location.href = u; }
    function put(p, how, s){ var st = { tp: p.key, s: s === undefined ? null : s }; try { w.history[how](ST.mark(st, how), "", p.url); } catch(e){} }

    /* from: the page that asks. One made ready ahead asks for nothing: it is let go of, and the real move finds out by itself */
    function go(href, o, from){
      o = o || {}; var u = abs(href, now && now.url); if (!u) return;
      if (from && from !== now && from !== next){ if (from === ahead){ drop(ahead); ahead = null; } return; }
      /* Said again in our own words: anything kept here that a page inside made would keep that whole page in memory */
      o = { replace: !!o.replace, pop: !!o.pop, how: o.how ? String(o.how) : "", key: o.key, api: o.api };
      if (from && from === next) o = { replace: from.way.replace, pop: from.way.pop, how: "", key: undefined, api: o.api };
      if (!ours(u) || !on() || (o.api && o.api !== API) || (!o.pop && old())) return real(u.href, o.replace);
      if (now) places[now.key] = now.f.contentWindow.scrollY || 0;
      if (next){ drop(next); next = null; }
      var p = ahead && !o.how && ahead.url === u.href && ahead.alive && ahead.stamp === stamp() ? ahead : null;
      if (ahead && ahead !== p) drop(ahead); ahead = null;
      if (!p) p = frame(u, { wait: true, how: o.how, key: o.key, y: o.key ? places[o.key] : 0 });
      next = p; p.way = o; p.t0 = performance.now();
      setTimeout(function(){ if (next === p) busy.className = "on"; }, 400);
      if (p.ready) swap(p); else p.late = setTimeout(function(){ if (next === p && p.alive && p.f.contentDocument && p.f.contentDocument.body) swap(p); }, 1500);
    }
    function drop(p){ clearTimeout(p.late); p.f.remove(); p.show = p.leave = p.back = p.offer = null; }
    function swap(p){
      if (next !== p) return; next = null; clearTimeout(p.late); busy.className = "";
      var old = now, o = p.way || {}; now = p;
      if (old && old.leave) try { old.leave(p.url); } catch(e){}
      if (!o.pop) put(p, o.replace ? "replaceState" : "pushState");
      p.shown = true; if (p.show) try { p.show(); } catch(e){}
      p.f.classList.remove("wait"); p.f.inert = false; if (old){ p.f.classList.add("come"); old.f.inert = true; }
      heads(p); say.textContent = d.title; try { p.f.contentWindow.focus(); } catch(e){}
      API_.log.push({ to: p.url, ms: Math.round(performance.now() - p.t0), at: performance.timeOrigin + performance.now() }); if (API_.log.length > 200) API_.log.shift();
      clearTimeout(rest.t); rest.t = setTimeout(rest, 1500, 0);
      if (old) setTimeout(function(){ drop(old); p.f.classList.remove("come"); }, reduce.matches ? 0 : 230);
    }
    /* what a browser reads from the page that is open: its title, its colours, its icons */
    function heads(p){
      if (p !== now) return; var D = p.f.contentDocument; if (!D || !D.head) return;
      d.title = D.title || d.title; p.f.title = D.title || "13 Pages"; root.lang = D.documentElement.lang || "en";
      var dark = D.documentElement.getAttribute("data-theme") === "dark"; if (dark) root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
      ["meta[name=theme-color]", "link[rel=manifest]", "link[rel=apple-touch-icon]", "link[rel=icon][sizes]", "link[rel=icon][type]", "meta[name=apple-mobile-web-app-title]"].forEach(function(q){
        var a = D.querySelector(q), b = d.querySelector(q); if (!a) return; if (b && b.outerHTML === a.outerHTML) return; a = d.importNode(a, true); if (b) b.replaceWith(a); else d.head.appendChild(a); });
    }
    w.addEventListener("popstate", function(e){
      var s = e.state || {}, u = abs(w.location.href);
      if (now && s.tp === now.key){ now.url = u.href; if (now.back) now.back(u.href, s.s); return; }
      go(u.href, { pop: true, how: "back_forward", key: s.tp });
    });
    w.addEventListener("beforeinstallprompt", function(e){ e.preventDefault(); API_.offer = e; if (now && now.offer) now.offer(e); });

    /* What goes on while pages change: the speaker (sfx.js) and the track that plays (music.js). A page hands over as it goes; what the next one
       doesn't take fades out here. */
    var AC = w.AudioContext || w.webkitAudioContext;
    var stay = { AC: AC, Audio: w.Audio, navigator: w.navigator, whole: function(src){ return w.fetch(src).then(function(r){ if (!r.ok) throw 0; return r.blob(); }).then(function(b){ return w.URL.createObjectURL(b); }); },   // a song in one (music.js, inOne): its address must outlive the page
      ctx: null, floor: null, bed: null, line: null, extra: null,
      drop: function(node, ms){ setTimeout(function(){ try { node.disconnect(); } catch(e){} }, ms); } };
    function rest(late){
      if (now && !now.ready && (late || 0) < 8){ rest.t = setTimeout(function(){ rest((late || 0) + 1); }, 1000); return; }      // a slow phone: the page shown is still being read, it may want the tune
      var b = stay.bed, x = stay.extra; stay.bed = stay.extra = null;
      if (b) try { var t = stay.ctx.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, 0.25); b.s.stop(t + 1.5); stay.drop(b.g, 1700); } catch(e){}
      if (x){ var el = x.els[x.at], n = 12, v = el ? el.volume : 0, T = setInterval(function(){ if (--n <= 0){ clearInterval(T); x.els.forEach(function(a){ if (a) try { a.pause(); a.removeAttribute("src"); } catch(e){} }); } else if (el) el.volume = v * n / 12; }, 40); }
    }
    var API_ = w.TPOne = { stay: stay, v: API, log: [], offer: null,
      now: function(){ return now; }, moving: function(){ return !!next; }, stamp: stamp, go: go, heads: heads, real: real,
      keep: function(k, v){ var c = v; if (k === "bed" || k === "extra") if (v){ c = {}; for (var n in v) c[n] = v[n] && v[n].slice && v[n].map ? Array.prototype.slice.call(v[n]) : v[n]; } stay[k] = c; },      // copied: a page's own object would keep the whole page
      ready: function(p){ p.ready = true; if (p.whole) p.whole(); if (next === p) swap(p); },
      ahead: function(href, from){
        var c = navigator.connection || {}; if (from !== now || next || c.saveData || /2g/.test(c.effectiveType || "") || navigator.deviceMemory < 2) return;
        var u = abs(href, now.url); if (!u || !ours(u) || bare(u) === bare(abs(now.url))) return;
        if (ahead && ahead.url === u.href && ahead.stamp === stamp()) return; if (ahead) drop(ahead); ahead = frame(u, { wait: true }); ahead.stamp = stamp();
      },
      push: function(p, u, s){ if (p !== now) return; p.url = u; put(p, "pushState", s); }, replace: function(p, u, s){ if (p !== now) return; p.url = u; put(p, "replaceState", s); }
    };
    var kind = ""; try { kind = w.performance.getEntriesByType("navigation")[0].type; } catch(e){}
    var was = w.history.state, y = (ss("tp_one_y") || "").split(" "); ss("tp_one_y", null);      // a refresh comes back to where one had scrolled to, as in any page
    now = frame(here, { how: kind || "navigate", key: was && was.tp, y: was && was.tp && was.tp === y[0] ? +y[1] || 0 : 0 });
    first(now); function first(p){
      p.f.classList.add("first"); var t = setInterval(function(){ if (p.alive && p.f.contentDocument && p.f.contentDocument.readyState !== "loading" && performance.now() - t0 > 900 || performance.now() - t0 > 6000) p.whole(); }, 100), t0 = performance.now();
      p.whole = function(){ p.whole = null; clearInterval(t); p.f.classList.remove("first"); p.f.classList.add("come"); setTimeout(function(){ p.f.classList.remove("come"); if (d.body) d.body.classList.remove("grand"); }, 260); };
    }
    w.addEventListener("pagehide", function(){ try { ss("tp_one_y", now.key + " " + Math.round(now.f.contentWindow.scrollY || 0)); } catch(e){} });
    if (!(was && was.tp)) put(now, "replaceState");
    setTimeout(function(){ if (!now.alive && navigator.onLine !== false) lost(now); }, 20000);
  }

  // ═══ inside: a page in the frame, before anything else on it runs ═══
  function inside(){
    var p = box.tpPage, H = w.history, native = { push: H.pushState, replace: H.replaceState }, raf = w.requestAnimationFrame, caf = w.cancelAnimationFrame, gone = false, first = !p.alive;
    if (!on()){ if (p === top.now() || !p.ready){ top.real(w.location.href, true); } return; }   // switched off meanwhile
    p.alive = true; p.ready = false; p.v = V; p.self = String(SELF);
    if (p === top.now() && p.url !== w.location.href) top.replace(p, w.location.href, null);      // a browser that can't tell us beforehand that a page goes somewhere (no Navigation API): the frame went by itself
    /* What a page made ready writes down ("the last page was me") waits until somebody sees it, and is forgotten if nobody does */
    var kept = [];
    if (!p.shown) ["localStorage", "sessionStorage"].forEach(function(n){ var S; try { S = w[n]; } catch(e){ return; } kept.push({ S: S, m: Object.create(null) }); });
    if (kept.length) (function(P){
      var get = P.getItem, set = P.setItem, rem = P.removeItem;
      function mine(S, k){ var x = !p.shown && kept.find(function(x){ return x.S === S; }); return x && (k === undefined || k in x.m) ? x.m : null; }
      P.getItem = function(k){ var m = mine(this, String(k)); return m ? m[k] : get.apply(this, arguments); };
      P.setItem = function(k, v){ var m = mine(this); if (m) m[k] = String(v); else set.apply(this, arguments); };
      P.removeItem = function(k){ var m = mine(this); if (m) m[k] = null; else rem.apply(this, arguments); };
      kept.write = function(){ kept.splice(0).forEach(function(x){ for (var k in x.m) try { if (x.m[k] === null) rem.call(x.S, k); else set.call(x.S, k, x.m[k]); } catch(e){} }); };
    })(w.Storage.prototype);
    w.TPInside = { from: first && top.log.length === 0 ? w.top.document.referrer : "", standalone: w.top.navigator.standalone === true, go: function(u, replace){ top.go(u, { api: API, replace: !!replace }, p); }, ahead: function(u){ top.ahead(u, p); } };

    /* Made ready out of sight: everything a page asks about that says what it says in a page the browser prepares in advance */
    if (!p.shown){
      var held = [], id = 1e9;
      Object.defineProperty(d, "prerendering", { configurable: true, get: function(){ return !p.shown; } });
      Object.defineProperty(d, "hidden", { configurable: true, get: function(){ return !p.shown || Object.getOwnPropertyDescriptor(Document.prototype, "hidden").get.call(d); } });
      Object.defineProperty(d, "visibilityState", { configurable: true, get: function(){ return d.hidden ? "hidden" : "visible"; } });
      w.requestAnimationFrame = function(f){ if (p.shown) return raf.call(w, f); held.push([++id, f]); return id; };
      w.cancelAnimationFrame = function(n){ held = held.filter(function(h){ return h[0] !== n; }); caf.call(w, n); };
      p.show = function(){
        if (kept.write) kept.write();
        begin();
        held.splice(0).forEach(function(h){ raf.call(w, h[1]); });
        d.dispatchEvent(new Event("prerenderingchange")); d.dispatchEvent(new Event("visibilitychange")); top.heads(p);
      };
    }
    /* Fades of a page made ready out of sight. What had begun there is over. And one that begins just as the page appears can wait for ever for
       the browser's word to start (seen on Test: the games' covers on Home stayed empty, for good): whatever still hasn't begun a moment later is begun here */
    function begin(){
      if (!d.getAnimations || !w.CSSTransition) return; var before = [], n = 0;
      d.getAnimations().forEach(function(a){ if (a instanceof w.CSSTransition) try { a.finish(); } catch(e){} });
      (function look(){
        if (gone) return; var now = d.getAnimations().filter(function(a){ return a.pending && a.playState === "running"; }), t = d.timeline.currentTime;
        now.forEach(function(a){ if (t !== null && before.indexOf(a) >= 0) try { a.startTime = t; } catch(e){} });
        before = now; if (++n < 12) setTimeout(look, 300);
      })();
    }
    /* What a page asks about how it was opened: a refresh and the back button mean something to a match played alone */
    if (first && p.how !== "navigate"){ var ask = w.performance.getEntriesByType; w.performance.getEntriesByType = function(t){ var l = ask.call(w.performance, t); return t === "navigation" && l[0] ? [{ __proto__: l[0], type: p.how, toJSON: function(){ return Object.assign(l[0].toJSON(), { type: p.how }); } }] : l; }; }

    /* Leaving: the page hears what it hears when the browser closes it, once, and lets go of its place at Firebase before the next one takes it */
    ["pagehide", "beforeunload", "visibilitychange"].forEach(function(n){ (n === "visibilitychange" ? d : w).addEventListener(n, function(e){ if (gone) e.stopImmediatePropagation(); }, true); });
    var hands = [];
    w.TPStay = Object.create(top.stay, { hand: { value: function(f){ hands.push(f); } } });
    ["ctx", "floor", "bed", "line", "extra"].forEach(function(k){ Object.defineProperty(w.TPStay, k, { configurable: true, get: function(){ return top.stay[k]; }, set: function(v){ top.keep(k, v); } }); });
    p.leave = function(to){
      hands.forEach(function(f){ try { f(); } catch(e){} });
      w.dispatchEvent(new Event("beforeunload"));
      var s = new Event("pageswap"); s.activation = { entry: { url: to } }; w.dispatchEvent(s);
      w.dispatchEvent(new w.PageTransitionEvent("pagehide", { persisted: false }));
      Object.defineProperty(d, "hidden", { configurable: true, get: function(){ return true; } }); Object.defineProperty(d, "visibilityState", { configurable: true, get: function(){ return "hidden"; } });
      d.dispatchEvent(new Event("visibilitychange")); gone = true;
      try { w.firebase.apps.forEach(function(a){ a.database().goOffline(); }); } catch(e){}
    };

    /* The address, back and forward belong to the page that stays */
    var state = null;
    H.pushState = function(s, t, u){ if (gone) return; var a = abs(u === undefined || u === null ? w.location.href : u); native.replace.call(H, s, "", a.href); state = s; top.push(p, a.href, s); };
    H.replaceState = function(s, t, u){ if (gone) return; var a = abs(u === undefined || u === null ? w.location.href : u); native.replace.call(H, s, "", a.href); state = s; if (p === top.now()) top.replace(p, a.href, s); else p.url = a.href; };
    H.back = function(){ if (ST.can(1)) w.top.history.back(); }; H.forward = function(){ w.top.history.forward(); }; H.go = function(n){ if (n < 0 && !ST.can(-n)) return; if (n) w.top.history.go(n); else w.location.reload(); };
    p.back = function(u, s){
      var hash = w.location.hash; native.replace.call(H, s, "", u); state = s;
      w.dispatchEvent(new w.PopStateEvent("popstate", { state: s })); if (hash !== w.location.hash) w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    };
    w.addEventListener("hashchange", function(){ if (p === top.now() && p.url !== w.location.href) top.replace(p, w.location.href, state); });
    function same(u){ return u.pathname === w.location.pathname && u.search === w.location.search; }

    /* Every way out of a page: links, addresses set by script, reloads */
    w.addEventListener("click", function(e){
      if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var a = e.composedPath ? e.composedPath().find(function(n){ return n.tagName === "A" && n.href; }) : null; if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      var u = abs(a.href); if (!u || !/^https?:$/.test(u.protocol)) return; e.preventDefault();
      if (same(u) && u.hash){ if (u.hash === w.location.hash) return; top.push(p, u.href, null); w.location.replace(u.href); return; }
      top.go(u.href, { api: API, replace: u.href === w.location.href }, p);
    });
    if (w.navigation && w.navigation.addEventListener) w.navigation.addEventListener("navigate", function(e){
      if (e.hashChange || e.destination.sameDocument || e.downloadRequest || e.formData || !e.cancelable) return;
      if (gone){ e.preventDefault(); return; }
      e.preventDefault(); var u = e.destination.url, how = e.navigationType; setTimeout(function(){ top.go(u, { replace: how !== "push", how: how === "reload" ? "reload" : "", api: API }, p); }, 0);
    });
    /* A finger or the mouse on its way to a link: that page is made ready */
    var soon = 0;
    ["pointerover", "pointerdown"].forEach(function(n){ d.addEventListener(n, function(e){
      var a = e.target.closest && e.target.closest("a[href]"); if (n === "pointerover") clearTimeout(soon); if (!a || a.target || a.hasAttribute("download")) return;
      if (n === "pointerdown") top.ahead(a.href, p); else if (e.pointerType === "mouse") soon = setTimeout(function(){ top.ahead(a.href, p); }, 90);      // the mouse only passing over the menu makes nothing
    }, { capture: true, passive: true }); });

    p.offer = function(e){ var x = new Event("beforeinstallprompt", { cancelable: true }); x.prompt = function(){ return e.prompt(); }; x.userChoice = e.userChoice; x.platforms = e.platforms; w.dispatchEvent(x); };

    /* Ready to be seen: all of it read, its letters and what stands on the first screen there */
    d.addEventListener("DOMContentLoaded", function(){
      whole().then(function(){ if (p.y) w.scrollTo(0, p.y); top.ready(p); top.heads(p); if (p.shown && top.offer) p.offer(top.offer); });
      if (w.MutationObserver){ var o = new w.MutationObserver(function(){ top.heads(p); }); o.observe(d.head, { childList: true, subtree: true, attributes: true, characterData: true, attributeFilter: ["content", "href"] }); o.observe(d.documentElement, { attributes: true, attributeFilter: ["data-theme", "lang"] }); }
    });
  }
})();
