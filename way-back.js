/* way-back.js: the way back to the page somebody came from.
   The owner, 28 Dec 2026, about going from the verse list into a game "because of a verse I didnt do well in the past": "after that activity there should be
   a button to go back to this page rather than me coming from my study ui and getting stuck in a game"; "This kind of practice should be implemented on the
   whole site. Thinking about the user journey".
   ────────────────────────────────────────────────────────────────────────────
   A page that sends somebody away names itself in the address: fast-victorious.html?back=verses. So the way back outlives a refresh and any number of
   rounds, and is not there when the same game is opened from Home the next time. Only the names in PLACES count; anything else in an address is nothing.
     TPBack.to(page, keys)     go there, and be brought back here; keys: the verses it is about
     TPBack.href(page)         the same for a plain link
     TPBack.on(page)           what rrgGo(page, true) asks: a step somebody pressed, with the way back where there should be one
     TPBack.page({ room, leave })   a game: is this a room with others in it, and how one leaves it (a promise, if it takes time)
     TPBack.paint()            a game, whenever its stage changes: the pill over its set-up, the button among the results' own, the one in "Leave this game?"
     TPBack.ask(box)           the question a round's ✕ asks gets the same way out
     TPBack.did(keys)          a round was played on these verses: they are the ones to look at on the way back
     TPBack.show(root)         the page one comes back to: the verses it was about come into view, once
   What the page itself offers stays as it is; this only stands beside it. Going back is the browser's own step back where the page before is the one
   meant, so that a phone's back button doesn't lead into the finished game again.
   v2.682.0, the whole site: whatever is pressed on a page and leads to another page of the site carries the way back by itself; nobody has to think of it
   when writing a link. Not the menu, the bar at the top and the panel behind the photo, which lead everywhere from everywhere (their news and "Choose
   music" do), nor what stands on Home, one press away from anywhere. tests/check-v2-way-back.js, tests/way-back.mjs */
(function(){
  "use strict";
  var PLACES = { home: "home.html", now: "review.html", plan: "review.html#plan", verses: "review.html#verses", calendar: "review.html#calendar", past: "review.html#past", grit: "review.html#grit",
    fv: "fast-victorious.html", stamp: "stamp.html", where: "where.html", impostor: "impostor.html", origin: "origin.html", house: "house.html", visit: "house.html#visit", photos: "photos.html", universe: "universe.html", square: "square.html",
    profile: "profile.html", friends: "friends.html", settings: "settings.html", account: "account.html", admin: "admin.html" };
  // its name, as the page itself is called, and the button's words. Here and not in app-common.js, because Origin has none of that
  var NAMES = {
    home: ["Home", "홈", "홈으로"], now: ["Your verses", "내 구절", "내 구절로"], plan: ["Study plan", "공부 계획", "공부 계획으로"], verses: ["Verse list", "구절 목록", "구절 목록으로"],
    calendar: ["Calendar", "달력", "달력으로"], past: ["Past reviews", "지난 복습", "지난 복습으로"], grit: ["True Grit!", "진짜 끈기!", "진짜 끈기!로"],
    fv: ["Fast & Victorious", "빠른 승리", "빠른 승리로"], stamp: ["Stamp the Word", "말씀 도장", "말씀 도장으로"], where: ["What's that verse again?", "그 구절이 뭐였더라?", "그 구절이 뭐였더라?로"],
    impostor: ["Impostor", "임포스터", "임포스터로"], origin: ["Origin", "Origin", "Origin으로"], house: ["My house", "내 집", "내 집으로"], visit: ["Friend's garage", "친구 차고", "친구 차고로"], photos: ["Photos", "사진", "사진으로"], universe: ["13 Universe", "13 유니버스", "13 유니버스로"], square: ["13 Universe", "13 유니버스", "13 유니버스로"],
    profile: ["My profile", "내 프로필", "내 프로필로"], friends: ["Friends", "친구", "친구 페이지로"], settings: ["Settings", "설정", "설정으로"], account: ["Account", "계정", "계정으로"], admin: ["Admin area", "관리자 공간", "관리자 공간으로"]
  };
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
  function ko(){ return /^ko/.test(d.documentElement.lang || ""); }
  // into the world: whoever stood outside the village comes back to that spot, or goes to the village, in the same words as on Home and at a garage's door (TPSpot, leave-seat.js)
  var SPOT = ["Your spot", "있던 자리"], TOWN = ["To Village Square", "마을 광장으로"];
  function far(){ return id === "square" && w.TPSpot ? w.TPSpot.far() : null; }
  function name(){ return (far() ? SPOT : NAMES[id])[ko() ? 1 : 0]; }
  function says(){ if (far()) return ko() ? "있던 자리로" : "Back to your spot"; return ko() ? NAMES[id][2] + " 돌아가기" : "Back to " + NAMES[id][0]; }

  // ── away ──
  function add(to, from){ var h = to.indexOf("#"), u = h < 0 ? to : to.slice(0, h); return u + (u.indexOf("?") < 0 ? "?" : "&") + "back=" + from + (h < 0 ? "" : to.slice(h)); }
  function bare(to){ return to.replace(/([?&])back=[a-z]+(&?)/, function(m, a, b){ return b ? a : ""; }); }
  function path(to){ var u; try { u = new URL(to, w.location.href); } catch(e){ return ""; } return u.origin === w.location.origin ? (u.pathname.split("/").pop() || "index.html") + u.search : ""; }
  function href(to){ var from = here(); return from ? add(to, from) : to; }
  function mark(to, k){ put(GO, { to: path(to), from: here(), at: Date.now(), keys: k || null }); }
  function to(p, k){ var u = href(p); mark(u, k); w.location.href = u; }
  /* of itself: which steps carry the way back. A page that has a name here, another one than this, not Home and not the sign-in page */
  function other(u){ var f = path(u).split("?")[0], me = file() + ".html"; if (!f || f === me || f === "home.html" || !here()) return false; for (var k in PLACES) if (PLACES[k].split("#")[0] === f) return true; return false; }
  var MENU = "#sidebar, .sidebar, #topbar, .topbar, .pp-panel, .tb-session", CALLS = ".bell-go, .hb-go, [href*='music='], [href*='backdrop=']";
  function wants(a){ if (a.target && a.target !== "_self" || a.hasAttribute("download") || a.hasAttribute("data-no-back") || a.id === "tpBack") return false; return a.matches(CALLS) || (here() !== "home" && !a.closest(MENU)); }
  function dress(e){
    var a = e.target && e.target.closest && e.target.closest("a[href]"); if (!a) return null; var h = a.getAttribute("href");
    if (/[?&]back=/.test(h) && !a.hasAttribute("data-backs")) return a;      // the page has said itself where it leads back to
    var plain = bare(h), u = other(plain) && wants(a) ? href(plain) : plain; if (u !== h) a.setAttribute("href", u); if (u !== plain) a.setAttribute("data-backs", ""); return u !== plain ? a : null;
  }
  function on(u){ if (/[?&]back=/.test(u) || !other(u) || (here() === "home" && !/#visit$/.test(u))) return u; u = href(u); mark(u); return u; }
  // dressed as soon as a finger or the mouse is on it: the page made ready beforehand (ahead.js, one-app.js) is then the right one
  ["pointerover", "pointerdown", "focusin"].forEach(function(n){ w.addEventListener(n, dress, true); });
  w.addEventListener("click", function(e){
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var a = dress(e); if (a) mark(a.getAttribute("href"));
  }, true);
  /* Arrived: this step in the browser's history knows that the one before it is the page to go back to. A page made ready beforehand waits until it is seen */
  function arrived(){
    var g = get(GO); if (!g) return; put(GO, null);
    if (!id || g.from !== id || g.to !== path(w.location.href) || !(Date.now() - g.at < 60000)) return;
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
  function go(town){
    if (going || !id) return; going = true; var F = town === true && far();
    saved().then(function(){
      put(SEEN, keys && keys.length ? { id: id, keys: keys, at: Date.now() } : null);
      var there = function(){ w.location.replace(PLACES[id] + (F ? "?village=" + F.t.toString(36) : "")); };
      if (!F && w.history.state && w.history.state.tpBack === id && (!w.TPStep || w.TPStep.before(PLACES[id].split(".")[0]))){ w.history.back(); setTimeout(function(){ if (going) there(); }, 1500); } else there();
    });
  }
  function leave(town){
    var p = null; try { p = page && page.leave ? page.leave() : null; } catch(e){}
    Promise.race([Promise.resolve(p).catch(function(){}), new Promise(function(ok){ setTimeout(ok, 1800); })]).then(function(){ go(town === true); });
  }
  w.addEventListener("pagehide", function(){ going = false; });

  // ── on a game's page ──
  var ARROW = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', pill = null, side = null;
  function button(cls, f){
    var b = d.createElement("button"); b.type = "button"; b.className = "tp-back-go" + (cls ? " " + cls : "");
    b.innerHTML = ARROW + "<span></span>"; b.lastChild.textContent = says(); b.onclick = function(){ f(); }; return b;
  }
  /* its small neighbour, for whoever stood outside the village */
  function town(cls, f){ var b = d.createElement("button"); b.type = "button"; b.className = "tp-back-town " + cls; b.innerHTML = '<span class="tp-ic tp-ic-village" aria-hidden="true"></span><span></span>'; b.lastChild.textContent = TOWN[ko() ? 1 : 0]; b.onclick = function(){ f(true); }; return b; }
  function make(cls){
    pill = d.createElement("a"); pill.className = "tp-back" + (cls ? " " + cls : ""); pill.id = "tpBack"; pill.href = PLACES[id]; pill.innerHTML = ARROW + "<span></span>"; words();
    pill.onclick = function(e){ if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (page && page.match && page.match()) leave(); else go(); }; return pill;
  }
  function words(){ if (pill){ pill.lastChild.textContent = name(); pill.setAttribute("aria-label", says()); } [].forEach.call(d.querySelectorAll(".tp-back-go > span"), function(e){ e.textContent = says(); }); [].forEach.call(d.querySelectorAll(".tp-back-town > span:last-child"), function(e){ e.textContent = TOWN[ko() ? 1 : 0]; }); }
  if (id) new MutationObserver(words).observe(d.documentElement, { attributes: true, attributeFilter: ["lang"] });
  /* A page that is no game: under its name, and it stays at hand under the bar at the top, because many of these steps lead to the middle of a long
     page. In My house it stands in the room, in Origin over "← Home", which stays. The reviews' own parts have their own (review-page.js) */
  function stand(){
    if (!id || pill || d.getElementById("stageRoot")) return;
    var home = d.querySelector("a.home-link"), room = d.getElementById("hsOver"), head = d.querySelector("body > header:not(.topbar)"), world = d.querySelector(".sq"), sign = d.getElementById("unSign");
    if (world){ make("in-world"); pill.setAttribute("data-fades", ""); (d.querySelector(".ws-place") || world).insertAdjacentElement(d.querySelector(".ws-place") ? "afterend" : "beforeend", pill); }      // beside the world's name (world-screen.js)
    else if (home){ var line = d.createElement("div"); line.className = "home-link-wrap"; make("home-link"); pill.firstChild.replaceWith("← "); line.appendChild(pill); home.parentNode.insertAdjacentElement("beforebegin", line); } else if (room) room.appendChild(make("in-house")); else if (head) head.insertAdjacentElement("afterend", make("on-page")); else if (sign) sign.insertAdjacentElement("afterbegin", make("in-sign"));      // on 13 Universe's name board (universe.js)
    if (file() === "review" && pill){ var part = function(){ pill.hidden = /^#(plan|verses|calendar|past|grit)$/.test(w.location.hash); }; part(); w.addEventListener("hashchange", part); w.addEventListener("popstate", part); }
  }
  stand(); if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", stand);      // at once where the page is already there: it may be about to scroll
  function paint(){
    if (!id) return;
    var root = d.getElementById("stageRoot"); if (!root) return;
    var st = root.getAttribute("data-stage"), room = !!(page && page.room && page.room()), busy = /^(round|recite|countdown|holding)$/.test(st);
    if (!pill){ make(); var hero = root.previousElementSibling; root.parentNode.insertBefore(pill, hero && hero.id === "sdHero" ? hero : root); }
    if (!side && far()){ side = town("by-pill", function(){ if (page && page.match && page.match()) leave(true); else go(true); }); pill.insertAdjacentElement("afterend", side); }
    pill.hidden = room || busy; if (side) side.hidden = pill.hidden; line();
    // alone with bots, the ways on stand in the bar at the bottom (ready.js), so this one does, too
    var bots = !room && !!(page && page.match && page.match());
    [].forEach.call(d.querySelectorAll("#resultPanel .after-row, [data-back-row], .rd-act"), function(row){
      var b = row.querySelector(":scope > .tp-back-go"), bar = row.className === "rd-act", out = row.querySelector(":scope > .leave-wrap");
      if (!b) b = button("", bar ? leave : go); if (b.parentNode !== row || (out && b.nextSibling !== out)) row.insertBefore(b, out);   // the last of the ways on, before Leave game
      b.hidden = room || bar !== bots; var v = row.querySelector(":scope > .tp-back-town"); if (!v && !bar && far()){ v = town("", go); row.insertBefore(v, b.nextSibling); } if (v) v.hidden = b.hidden;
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
  if (id === "square" && w.TPSpot){ w.TPSpot.on(again); w.TPSeat.onChange(again); }      // whose spot it is, and what the account says, comes a moment after the page
  function again(){ words(); paint(); }
  w.addEventListener("resize", line);
  function ask(box){ var row = id && box.querySelector(".btn-row"); if (row) row.appendChild(button("", leave)); }

  // ── on the page one comes back to ──
  function show(root){
    if (!looked){ var g = get(SEEN); if (!g) return; put(SEEN, null); if (g.id !== here() || !(Date.now() - g.at < 30000)) return; looked = { keys: g.keys, till: Date.now() + 5000, first: true }; }
    if (Date.now() > looked.till) return;
    var on = [].filter.call(root.querySelectorAll("[data-k]"), function(e){ return looked.keys.indexOf(e.getAttribute("data-k")) >= 0; }); if (!on.length) return;
    on.forEach(function(e){ var more = e.closest("details"); if (more) more.open = true; e.classList.add("tp-seen"); });
    if (looked.first){ looked.first = false; requestAnimationFrame(function(){ if (!on[0].isConnected) return; var r = on[0].getBoundingClientRect(); if (r.top < 90 || r.bottom > w.innerHeight - 40) on[0].scrollIntoView({ block: "center" }); }); }
  }

  w.TPBack = { PLACES: PLACES, NAMES: NAMES, on: on, id: function(){ return id; }, here: here, href: href, to: to, page: function(p){ page = p; paint(); }, paint: paint, ask: ask, go: go, leave: leave,
    did: function(k){ if (id && k && k.length) keys = k.slice(0, 60); }, show: show };
})();
