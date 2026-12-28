/* way-back.js: the way back to the page somebody came from.
   The owner, 28 Dec 2026, about going from the verse list into a game "because of a verse I didnt do well in the past": "after that activity there should be
   a button to go back to this page rather than me coming from my study ui and getting stuck in a game"; "This kind of practice should be implemented on the
   whole site. Thinking about the user journey".
   ────────────────────────────────────────────────────────────────────────────
   A page that sends somebody away names itself in the address: fast-victorious.html?back=verses. So the way back outlives a refresh and any number of
   rounds, and is not there when the same game is opened from Home the next time. Only the names in PLACES count; anything else in an address is nothing.
     TPBack.to(page, keys)     go there, and be brought back here; keys: the verses it is about
     TPBack.href(page)         the same for a plain link
     TPBack.page({ room, leave })   a game: is this a room with others in it, and how one leaves it (a promise, if it takes time)
     TPBack.paint()            a game, whenever its stage changes: the pill over its set-up, the button among the results' own, the one in "Leave this game?"
     TPBack.ask(box)           the question a round's ✕ asks gets the same way out
     TPBack.did(keys)          a round was played on these verses: they are the ones to look at on the way back
     TPBack.show(root)         the page one comes back to: the verses it was about come into view, once
   What the page itself offers stays as it is; this only stands beside it. Going back is the browser's own step back where the page before is the one
   meant, so that a phone's back button doesn't lead into the finished game again. tests/check-v2-way-back.js, tests/way-back.mjs */
(function(){
  "use strict";
  var PLACES = { home: "home.html", now: "review.html", plan: "review.html#plan", verses: "review.html#verses", calendar: "review.html#calendar", past: "review.html#past", grit: "review.html#grit" };
  var GO = "tpBackGo", SEEN = "tpBackSeen", w = window, d = document, page = null, going = false, keys = null, looked = null;
  function get(k){ try { return JSON.parse(w.sessionStorage.getItem(k) || "null"); } catch(e){ return null; } }
  function put(k, v){ try { if (v) w.sessionStorage.setItem(k, JSON.stringify(v)); else w.sessionStorage.removeItem(k); } catch(e){} }
  function file(){ return (w.location.pathname.split("/").pop() || "index").replace(/\.html$/, ""); }
  function has(id){ return Object.prototype.hasOwnProperty.call(PLACES, id); }
  // the name of the page that is open: a part of a page by its #, anything else after the # is the page itself
  function here(){
    var f = file() + ".html", h = w.location.hash, first = "";
    for (var id in PLACES){ if (PLACES[id] === f + h) return id; if (!first && PLACES[id] === f) first = id; }
    return first;
  }
  function came(){ var m = /[?&]back=([a-z]+)(?:&|$)/.exec(w.location.search); return m && has(m[1]) && PLACES[m[1]].split("#")[0] !== file() + ".html" ? m[1] : ""; }
  var id = came();
  function t(k){ return typeof RRG !== "undefined" && RRG.t ? RRG.t(k) : k; }

  // ── away ──
  function href(to){ var from = here(); return from ? to + (to.indexOf("?") < 0 ? "?" : "&") + "back=" + from : to; }
  function mark(to, k){ put(GO, { to: to, from: here(), at: Date.now(), keys: k || null }); }
  function to(p, k){ var u = href(p); mark(u, k); w.location.href = u; }
  d.addEventListener("click", function(e){
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href*='back=']"); if (a) mark(a.getAttribute("href"));
  }, true);
  /* Arrived: this step in the browser's history knows that the one before it is the page to go back to. A page made ready beforehand waits until it is seen */
  function arrived(){
    var g = get(GO); if (!g) return; put(GO, null);
    if (!id || g.from !== id || g.to !== file() + ".html" + w.location.search || !(Date.now() - g.at < 60000)) return;
    keys = g.keys; var s = {}, was = w.history.state; if (was && typeof was === "object") for (var k in was) s[k] = was[k];
    s.tpBack = id; s.tpKeys = keys; try { w.history.replaceState(s, "", w.location.href); } catch(e){}
  }
  if (id){ if (w.history.state && w.history.state.tpBack === id) keys = w.history.state.tpKeys || null; if (d.prerendering) d.addEventListener("prerenderingchange", arrived, { once: true }); else arrived(); }

  // ── and back ──
  /* What was just played is with the account first, or the list would still show the old state. No line: a moment, then go; it is sent later (RRG.kept) */
  function saved(){
    var end = Date.now() + 1500;
    return new Promise(function(ok){ (function look(){
      var u = typeof RRG !== "undefined" && RRG.user, open = u && RRG.kept && (RRG.kept.of(u.uid, "game").length || RRG.kept.of(u.uid, "stamp").length);
      if (!open || Date.now() > end) ok(); else setTimeout(look, 60); })(); });
  }
  function go(){
    if (going || !id) return; going = true;
    saved().then(function(){
      put(SEEN, keys && keys.length ? { id: id, keys: keys, at: Date.now() } : null);
      var there = function(){ w.location.replace(PLACES[id]); };
      if (w.history.state && w.history.state.tpBack === id){ w.history.back(); setTimeout(function(){ if (going) there(); }, 1500); } else there();
    });
  }
  function leave(){
    var p = null; try { p = page && page.leave ? page.leave() : null; } catch(e){}
    Promise.race([Promise.resolve(p).catch(function(){}), new Promise(function(ok){ setTimeout(ok, 1800); })]).then(go);
  }
  w.addEventListener("pagehide", function(){ going = false; });

  // ── on a game's page ──
  var ARROW = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', pill = null;
  function button(cls, f){
    var b = d.createElement("button"); b.type = "button"; b.className = "tp-back-go" + (cls ? " " + cls : "");
    b.innerHTML = ARROW + '<span data-i18n="back.to.' + id + '"></span>'; b.lastChild.textContent = t("back.to." + id); b.onclick = f; return b;
  }
  function paint(){
    if (!id) return;
    var root = d.getElementById("stageRoot"); if (!root) return;
    var st = root.getAttribute("data-stage"), room = !!(page && page.room && page.room()), busy = /^(round|recite|countdown|holding)$/.test(st);
    if (!pill){
      pill = d.createElement("a"); pill.className = "tp-back"; pill.id = "tpBack"; pill.href = PLACES[id]; pill.innerHTML = ARROW + '<span data-i18n="back.' + id + '"></span>';
      pill.lastChild.textContent = t("back." + id); pill.setAttribute("data-i18n-aria", "back.to." + id); pill.setAttribute("aria-label", t("back.to." + id));
      pill.onclick = function(e){ if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (page && page.match && page.match()) leave(); else go(); };
      var hero = root.previousElementSibling; root.parentNode.insertBefore(pill, hero && hero.id === "sdHero" ? hero : root);
    }
    pill.hidden = room || busy; line();
    // alone with bots, the ways on stand in the bar at the bottom (ready.js), so this one does, too
    var bots = !room && !!(page && page.match && page.match());
    [].forEach.call(d.querySelectorAll("#resultPanel .after-row, [data-back-row], .rd-act"), function(row){
      var b = row.querySelector(":scope > .tp-back-go"), bar = row.className === "rd-act", out = row.querySelector(":scope > .leave-wrap");
      if (!b) b = button("", bar ? leave : go); if (b.parentNode !== row || (out && b.nextSibling !== out)) row.insertBefore(b, out);   // the last of the ways on, before Leave game
      b.hidden = room || bar !== bots;
    });
    [["leaveGameConfirm", "leaveGameNo"], ["pgLeaveConfirm", "pgLeaveNo"]].forEach(function(x){
      var box = d.getElementById(x[0]), no = d.getElementById(x[1]); if (box && no && !box.querySelector(".tp-back-go")) box.insertBefore(button("", leave), no);
    });
  }
  // it begins where the panel under it begins, which on a wide window stands in the middle
  function line(){
    if (!pill || pill.hidden) return;
    requestAnimationFrame(function(){ var p = [].find.call(d.querySelectorAll("#stageMain > .panel"), function(e){ return e.offsetParent; }); if (!p || pill.hidden) return;
      var by = pill.parentNode, s = getComputedStyle(by); pill.style.marginLeft = Math.max(0, Math.round(p.getBoundingClientRect().left - by.getBoundingClientRect().left - parseFloat(s.paddingLeft))) + "px"; });
  }
  w.addEventListener("resize", line);
  function ask(box){ var row = id && box.querySelector(".btn-row"); if (row) row.appendChild(button("", leave)); }

  // ── on the page one comes back to ──
  function show(root){
    if (!looked){ var g = get(SEEN); if (!g) return; put(SEEN, null); if (g.id !== here() || !(Date.now() - g.at < 30000)) return; looked = { keys: g.keys, till: Date.now() + 5000, first: true }; }
    if (Date.now() > looked.till) return;
    var on = [].filter.call(root.querySelectorAll("[data-k]"), function(e){ return looked.keys.indexOf(e.getAttribute("data-k")) >= 0; }); if (!on.length) return;
    on.forEach(function(e){ var more = e.closest("details"); if (more) more.open = true; e.classList.add("tp-seen"); });
    if (looked.first){ looked.first = false; requestAnimationFrame(function(){ if (on[0].isConnected) on[0].scrollIntoView({ block: "center" }); }); }
  }

  w.TPBack = { PLACES: PLACES, id: function(){ return id; }, here: here, href: href, to: to, page: function(p){ page = p; paint(); }, paint: paint, ask: ask, go: go, leave: leave,
    did: function(k){ if (id && k && k.length) keys = k.slice(0, 60); }, show: show };
})();
