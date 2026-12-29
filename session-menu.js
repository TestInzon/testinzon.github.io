/* session-menu.js — v2.528.0 · what to do with the room, without going back into it
   ─────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "Allow to close a session without re-entering it (perhaps
   like a right click on the "return to session" button opens a context menu to either
   open, give host/co-host (if applicable), leave, close, etc). And for mobile, a tap
   and hold". On every page that shows "Return to Session", Origin too:
   · Right click, tap and hold, the menu key or Shift+F10, and the three dots at the
     button's end, for whoever doesn't guess the rest. All open the same small menu.
     A plain tap goes straight back in, as ever.
   · Open; for the host, with somebody else there, Make a co-host and Hand over the
     host; Leave; for the host and co-hosts, set apart, Close the whole game.
   · It offers what is true at that moment: the room is read when it opens and every few
     seconds while it stands, and once more before anything is done. Is the room gone,
     it says so, and the button goes.

   Nothing is decided here. Leaving, closing, handing over and their lines in the lobby's
   chat are TPSeat's (leave-seat.js), what leaving costs is TPRoomsCore's (one-lobby.js),
   the words are the host menu's. All of it by plain web requests: no place of the 100 is
   taken and the seat doesn't look active. No Firebase rules change.
   In Impostor it knows nothing of the round but that one is on: no word here may depend
   on a role, on who sleeps, or on who has voted.

     TPSession.dress(slot)    after the button is drawn: the dots beside it
     TPSession.use({ face })  Origin's own faces; the other pages have avatarHTML
   Checked by tests/check-v2-session-menu.js and tests/session-menu.mjs. */
(function(root){
"use strict";
var HOLD_MS = 450, SLIP = 10, LOOK_MS = 4000, GUARD_MS = 450, SAID_MS = 3600;
var el = null, view = "", seat = null, room, who = "", note = null, busy = false, at = 0, sig = "", timer = 0, asked = 0, bye = 0, watcher = null, hand = {};

function studying(){ var g = seat && core().GAMES[seat.game]; return !!(g && g.study); }   // friends studying together: a room, not a game (one-lobby.js)
function t(k, p){ if (core().STUDY[k] && studying()) return core().study(k, p); return typeof rrgT === "function" ? rrgT(k, p) : tpT(k, p); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
function ic(n){ return '<span class="tp-ic tp-ic-' + n + '" aria-hidden="true"></span>'; }
function core(){ return root.TPRoomsCore; }
function face(p){ var f = hand.face || (typeof avatarHTML === "function" ? avatarHTML : null); return f ? f(p) : ""; }
function named(id){ return (((room || {}).players || {})[id] || {}).name || t("shell.player"); }
function pill(){ return document.querySelector(".tb-session-slot .tb-session"); }
function now(){ return (root.TPConn && TPConn.serverNow && TPConn.serverNow()) || Date.now(); }

/* ── what is true right now ── */
function inIt(){ return !!room && !TPSeat.over(room) && !!(room.players || {})[seat.playerId]; }
function host(){ return room.hostId === seat.playerId; }
function runs(){ return host() || !!room.players[seat.playerId].isCoHost; }
function people(){ return Object.keys(room.players).filter(function(id){ var p = room.players[id]; return p && !p.isBot && id !== seat.playerId; })
  .sort(function(a, b){ return (room.players[a].joinedAt || 0) - (room.players[b].joinedAt || 0) || (a < b ? -1 : 1); }); }
function heirs(){ return host() && TPSeat.handsFree(room) ? people().filter(function(id){ return room.players[id].online !== false; }) : []; }
/* a round is being played: closing now costs it (host-menu.js says the same) */
function roundOn(){ return room.status === "starting" || (room.status === "playing" && (room.imp || {}).phase !== "results"); }
function cost(){
  var c = core().cost(room, seat.playerId, TPSeat._heirOf), heir = host() ? TPSeat._heirOf(room, seat.playerId) : "";
  return c ? core().say(c, { name: heir ? named(heir) : "" }) : t("sess.stays");
}
/* why there is no room to go back to */
function lost(){
  var c = (room || {}).closing;
  if (c && c.why !== "quiet") return c.by === seat.playerId ? t("host.closedMe") : c.name ? t("host.closed", { name: c.name }) : t("sess.gone");
  if (!room) return t("sess.gone");
  return !TPSeat.over(room) ? t("sess.out", { code: seat.code }) : c || TPSeat.quiet(room) ? t("quiet.ended", { code: seat.code, min: TPSeat.QUIET_MS / 60000 }) : t("sess.gone");
}

/* ── the menu ── */
function build(){
  if (el) return;
  el = document.createElement("div"); el.id = "sessionMenu"; el.className = "pp-panel sess-pop"; el.tabIndex = -1;
  document.body.appendChild(el);
  el.addEventListener("click", press);
  el.addEventListener("contextmenu", function(e){ if (!(e.target.closest && e.target.closest("a"))) e.preventDefault(); });
  el.addEventListener("keydown", function(e){
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation();   // the page behind has keys of its own (Origin turns verses)
    var step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1, Tab: e.shiftKey ? -1 : 1 }[e.key], bs = items(), i = bs.indexOf(document.activeElement);
    if (e.key === " " && document.activeElement && document.activeElement.tagName === "A"){ e.preventDefault(); return document.activeElement.click(); }   /* a link that stands as a line of a menu */
    if (e.key === "Home" || e.key === "End"){ e.preventDefault(); if (bs.length) bs[e.key === "Home" ? 0 : bs.length - 1].focus(); return; }
    if (!step || !bs.length) return;
    e.preventDefault(); bs[i < 0 ? (step > 0 ? 0 : bs.length - 1) : (i + step + bs.length) % bs.length].focus();
  });
}
function items(){ return [].filter.call(el.querySelectorAll("a, button"), function(b){ return !b.disabled; }); }
function row(a, icon, words, cls){ return '<button type="button" role="menuitem" class="sess-row' + (cls ? " " + cls : "") + '" data-sess="' + a + '">' + ic(icon) + "<span>" + esc(words) + "</span></button>"; }
function person(a, id, does){
  var p = room.players[id];
  return '<button type="button" role="menuitem" class="sess-row sess-who" data-sess="' + a + '" data-id="' + esc(id) + '"><span class="sess-face">' + face(p) + '</span><span class="sess-t"><b>' + esc(named(id)) + "</b><small>" + esc(does) + "</small></span></button>";
}
function two(yes, words, cls){ return '<div class="sess-two"><button type="button" class="' + cls + '" data-sess="' + yes + '">' + esc(words) + '</button><button type="button" class="sess-no" data-sess="back">' + esc(t("still.later")) + "</button></div>"; }
function said(){ return note ? '<p class="sess-note' + (note.bad ? " is-bad" : "") + '" role="' + (note.bad ? "alert" : "status") + '">' + esc(note.words) + "</p>" : ""; }
function back(words){ return '<div class="sess-head has-back"><button type="button" class="sess-back" data-sess="back" aria-label="' + esc(t("sess.back")) + '">' + ic("left") + '</button><h2 id="sessT">' + esc(words) + "</h2></div>"; }
function ask(words, body){ return '<h2 id="sessT" class="sess-q">' + esc(words) + '</h2><p class="sess-p">' + esc(body) + "</p>" + said(); }
function html(){
  var href = (pill() || {}).href || "", ids;
  if (view === "said") return '<p class="sess-end" role="status">' + esc(note.words) + "</p>";
  if (view === "co"){
    return back(t("sess.co")) + said() + '<div class="sess-list" role="menu" aria-labelledby="sessT">' + people().map(function(id){ var on = !!room.players[id].isCoHost; return person(on ? "unco" : "share", id, t(on ? "sd.menuRemoveCoHost" : "sd.menuMakeCoHost")); }).join("") + '</div><p class="sess-p is-small">' + esc(t("host.rolesNote")) + "</p>";
  }
  if (view === "give") return back(t("sess.give")) + said() + '<div class="sess-list" role="menu" aria-labelledby="sessT">' + heirs().map(function(id){ return person("pick", id, t(room.players[id].isCoHost ? "sd.lv.cohost" : "shell.player")); }).join("") + "</div>";
  if (view === "giveQ") return ask(t("host.giveQ", { name: named(who) }), t("host.giveP", { name: named(who) })) + two("giveYes", t("host.giveYes"), "primary");
  if (view === "leave") return ask(t("sd.leaveRoomAsk"), cost()) + two("leaveYes", t("sd.lv.leave"), "primary");
  if (view === "close") return ask(t("host.closeQ"), (roundOn() ? t("host.closeRound") + " " : "") + t("host.closeP", { code: seat.code })) + two("closeYes", t("host.closeYes"), "danger");
  var g = core().GAMES[seat.game] || core().GAMES.showdown, ok = inIt(), badge = !ok ? "" : host() ? "host" : runs() ? "cohost" : "";
  var out = '<div class="sess-head"><h2 id="sessT">' + esc(g[document.documentElement.lang.indexOf("ko") === 0 ? "ko" : "en"]) + "</h2><p>" + esc(t("sess.room", { code: seat.code })) + (badge ? ' <span class="sess-badge">' + esc(t("sd.lv." + badge)) + "</span>" : "") + "</p></div>" + said() +
    '<div class="sess-list" role="menu" aria-labelledby="sessT">' + '<a role="menuitem" class="sess-row" data-sess="open" href="' + esc(href) + '">' + ic("play") + "<span>" + esc(t("sess.open")) + "</span></a>";
  if (!ok) return out + "</div>" + (room === undefined && !asked ? '<p class="sess-p is-wait" role="status">' + esc(t("sess.wait")) + "</p>" : '<p class="sess-p" role="status">' + esc(t("sess.noAnswer")) + "</p>" + row("again", "repeat", t("sess.again")).replace(' role="menuitem"', ""));
  ids = host() ? people() : [];
  if (ids.length) out += row("co", "users", t("sess.co"));
  if (heirs().length) out += row("give", "crown", t("sess.give"));
  out += row("leave", "signout", t("sd.leaveRoom"));
  if (runs()) out += '<div class="sess-line" role="separator"></div>' + row("close", "x", t("host.close"), "is-end");
  return out + "</div>";
}
function draw(){
  if (!el || !view) return;
  if (inIt()){   /* what the open step stands on may be gone by now */
    if (view === "co" && !(host() && people().length) || view === "give" && !heirs().length || view === "close" && !runs()) view = "menu";
    if (view === "giveQ" && heirs().indexOf(who) < 0) view = heirs().length ? "give" : "menu";
  }
  var h = html(), s = JSON.stringify([h, busy]); if (s === sig) return place();
  sig = s;
  var f = el.contains(document.activeElement) && document.activeElement !== el && document.activeElement, keep = f && [f.getAttribute("data-sess").replace("unco", "share"), f.getAttribute("data-id")], top = el.scrollTop, q = /^(giveQ|leave|close)$/.test(view);
  el.innerHTML = h; el.dataset.view = view; el.scrollTop = top;
  el.setAttribute("role", q ? "alertdialog" : "dialog"); el.toggleAttribute("aria-busy", busy); if (view === "said"){ el.removeAttribute("aria-labelledby"); el.setAttribute("aria-label", note.words); } else { el.removeAttribute("aria-label"); el.setAttribute("aria-labelledby", "sessT"); }
  [].forEach.call(el.querySelectorAll("button"), function(b){ b.disabled = busy; });
  if (f){
    var same = keep && [].filter.call(el.querySelectorAll("[data-sess]"), function(b){ return !b.disabled && b.getAttribute("data-sess").replace("unco", "share") === keep[0] && b.getAttribute("data-id") === keep[1]; })[0];
    (same || el).focus({ preventScroll: true });
  }
  place();
}
function show(v){ view = v; at = Date.now(); draw(); el.scrollTop = 0; var first = /^(giveQ|leave|close)$/.test(v) ? el.querySelector(".sess-no") : el.querySelector(".sess-list a, .sess-list button"); (first || el).focus({ preventScroll: true }); }
function place(){
  var p = pill(), w = el.offsetWidth, vw = document.documentElement.clientWidth, r = p && p.parentNode.getBoundingClientRect();
  if (r && r.width) el._r = r; else r = el._r; if (!r) return;
  el.style.left = Math.round(Math.max(12, Math.min(r.left, vw - w - 12))) + "px"; el.style.right = "auto";
  var left = document.querySelector(".topbar .tb-pill-left"), low = Math.round(Math.max(r.bottom, left ? left.getBoundingClientRect().bottom : 0) + 8);   // under everything in the bar
  el.style.top = low + "px"; el.style.maxHeight = "calc(100dvh - " + (low + 12) + "px)";
}
function open(){
  var s = root.TPSeat && TPSeat.mine(); if (!s || !pill()) return false;
  build(); clearTimeout(bye); seat = { code: s.code, playerId: s.playerId, game: core().GAMES[s.game] ? s.game : "showdown" };
  room = undefined; asked = 0; note = null; busy = false; who = ""; sig = ""; el._by = document.activeElement;
  view = "menu"; draw(); void el.offsetWidth; el.classList.add("pp-open"); show("menu"); marks();   // what is hidden takes no focus
  if (root.CloseWatcher && !watcher) try { watcher = new root.CloseWatcher(); watcher.onclose = function(){ watcher = null; close(true); }; } catch(e){ watcher = null; }   // the phone's back
  look(); clearInterval(timer); timer = setInterval(function(){ if (!busy && !document.hidden && view !== "said") look(); }, LOOK_MS);
  return true;
}
function close(back){
  if (!isOpen() || busy) return;   // a step is on its way: its answer is said here
  var inside = el.contains(document.activeElement), b = more();
  view = ""; clearInterval(timer); clearTimeout(bye); el.classList.remove("pp-open"); marks();
  if (watcher){ var x = watcher; watcher = null; x.onclose = null; try { x.destroy(); } catch(e){} }
  if (inside && back && b) b.focus({ preventScroll: true }); else if (inside) document.activeElement.blur();
}
function isOpen(){ return !!view; }
function more(){ return document.querySelector(".tb-session-slot .sess-more"); }
function marks(){ var b = more(); if (b) b.setAttribute("aria-expanded", String(isOpen())); var s = b && b.parentNode; if (s) s.classList.toggle("is-open", isOpen()); }

/* ── looking ── */
var turn = 0;
async function read(){ await TPSeat.settled(); return TPSeat.look("rooms/" + seat.code); }
async function look(){
  var n = ++turn, code = seat.code, r = await read();
  if (n !== turn || !isOpen() || seat.code !== code || view === "said" || busy) return;
  asked++;
  if (r === undefined){ if (room === undefined) draw(); return; }   // no answer: what is known stands, the step itself asks again
  room = r;
  if (!inIt()) return end(lost()); draw();
}
/* The room is over, or I'm out of it: say so, and the button goes. */
function end(words){
  if (!TPSeat.here()){
    if (room && room.closing && room.closing.why !== "quiet" && room.hostId === seat.playerId && room.closing.by !== seat.playerId) TPSeat.sweep(seat.code, seat.playerId, true, false, now);   // a co-host closed it: only the host may clear it
    var s = TPSeat.mine(); note = { words: words }; view = "said"; if (s && s.code === seat.code) TPSeat.clear();
  }
  show("said"); clearTimeout(bye); bye = setTimeout(function(){ if (view === "said") close(); }, SAID_MS);
}

/* ── doing ── the room is read once more, so nothing rests on an old picture */
async function act(step, then){
  busy = true; note = null; turn++; draw();
  var before = view === "leave" || view === "close" ? html() : "", was = room, r = await read(), ok;
  if (!isOpen()) return;
  if (r === undefined) return failed();
  room = r;
  if (!inIt()){ busy = false; return end(lost()); }
  if (before && html() !== before){ busy = false; at = Date.now(); draw(); return; }   // a match began, somebody else is next: the question says so now
  ok = await step();
  busy = false;
  if (ok === undefined || ok === false){ if (isOpen()) failed(); return; }
  if (ok === null){ note = { words: t("sess.changed"), bad: true }; if (isOpen()) show("menu"); return; }
  then(ok);
}
function failed(){ busy = false; note = { words: t("host.failed"), bad: true }; draw(); }
function write(up){ return up ? TPSeat.look("rooms/" + seat.code, "PATCH", up).then(function(x){ return x === undefined ? undefined : up; }) : Promise.resolve(null); }
function fresh(words){ note = words && { words: words }; return TPSeat.look("rooms/" + seat.code).then(function(r){ if (r) room = r; }); }
function sound(n){ try { if (root.TPSfx) TPSfx.play(n); } catch(e){} }
function press(e){
  var b = e.target.closest && e.target.closest("[data-sess]"); if (!b || b.disabled || busy) return;
  var a = b.getAttribute("data-sess"), id = b.getAttribute("data-id"), me = seat.playerId, code = seat.code;
  if (a === "open") return;   // the link itself
  if (/Yes$|^(share|unco)$/.test(a) && Date.now() - at < GUARD_MS) return;   // the second half of a double tap
  if (a === "again"){ asked = 0; look(); return draw(); }
  if (a === "back"){ note = null; return show(view === "giveQ" ? "give" : "menu"); }
  if (a === "co" || a === "give" || a === "leave" || a === "close"){ note = null; return show(a); }
  if (a === "pick"){ who = id; note = null; return show("giveQ"); }
  if (a === "share" || a === "unco") return act(function(){ return write(TPSeat.sharing(room, me, id, a === "share")); }, async function(){
    var name = named(id); sound("confirm"); await fresh(t(a === "share" ? "sd.nowCoHost" : "sd.noLongerCoHost", { name: name })); at = Date.now(); if (isOpen()) draw(); });
  if (a === "giveYes") return act(function(){ return write(TPSeat.giving(room, me, who)); }, async function(){ var name = named(who); sound("confirm"); await fresh(t("host.given", { name: name })); if (isOpen()) show("menu"); });
  if (a === "leaveYes") return act(function(){ return TPRooms.out(code, me); }, function(){ sound("leave"); end(t("seat.left", { code: code })); });
  if (a === "closeYes") return act(function(){ return TPSeat.shut(code, room, me, named(me)); }, function(up){
    TPSeat.sweep(code, me, room.hostId === me, true, now); TPSeat.uninvite(code); try { sessionStorage.removeItem("rrgSeatToken"); } catch(err){}
    sound("leave"); end(t("host.closedMe")); });
}

/* ── the button, and the ways in ── */
function dress(slot){
  var a = slot && slot.querySelector(".tb-session"), b = slot && slot.querySelector(".sess-more");
  if (!a){ if (b) b.remove(); return; }
  a.setAttribute("draggable", "false");
  if (!b){ b = document.createElement("button"); b.type = "button"; b.className = "sess-more"; b.innerHTML = ic("dots"); b.setAttribute("aria-haspopup", "dialog"); slot.appendChild(b); }
  b.setAttribute("aria-label", t("sess.menu")); b.title = t("sess.menu"); marks();
}
function on(e, what){ return e.target && e.target.closest && !e.target.closest(".tb-village") && e.target.closest(what || ".tb-session-slot .tb-session"); }
var hold = null, swallow = false, touch = false;
function held(){ drop(); if (isOpen() || open()) swallow = true; }
function drop(){ if (hold) clearTimeout(hold.timer); hold = null; }
document.addEventListener("pointerdown", function(e){
  drop(); swallow = false; touch = e.pointerType !== "mouse";
  if (isOpen() && !el.contains(e.target) && !on(e, ".tb-session-slot")) close();
  if (touch && e.isPrimary !== false && on(e)){ hold = { x: e.clientX, y: e.clientY, at: e.timeStamp }; hold.timer = setTimeout(held, HOLD_MS); }
}, true);
document.addEventListener("pointermove", function(e){ if (hold && (Math.abs(e.clientX - hold.x) > SLIP || Math.abs(e.clientY - hold.y) > SLIP)) drop(); }, { capture: true, passive: true });
["pointerup", "pointercancel"].forEach(function(n){ document.addEventListener(n, function(e){
  if (hold && n === "pointerup" && e.timeStamp - hold.at >= HOLD_MS) held();   // the page was busy: the clock comes late, the finger's own time counts
  drop(); if (swallow) setTimeout(function(){ swallow = false; }, 400); }, true); });
document.addEventListener("click", function(e){
  if (swallow && on(e)){ swallow = false; e.preventDefault(); e.stopImmediatePropagation(); return; }   /* the finger that ends a hold */
  if (on(e, ".sess-more")){ if (isOpen()) close(true); else open(); }
}, true);
/* right click, the menu key, Shift+F10; a held finger too, where the browser says so itself */
document.addEventListener("contextmenu", function(e){
  if (!on(e, ".tb-session-slot")) return;
  e.preventDefault();
  if (touch && hold){ drop(); swallow = true; }
  if (!isOpen()) open();
}, true);
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" && isOpen()){ e.preventDefault(); e.stopPropagation(); return close(true); }
  touch = false;
  if (!isOpen() && on(e, ".tb-session-slot") && (e.key === "ContextMenu" || e.key === "F10" && e.shiftKey || e.key === "ArrowDown")){ e.preventDefault(); e.stopPropagation(); open(); }
}, true);
document.addEventListener("focusin", function(e){ if (isOpen() && e.target !== document.body && !el.contains(e.target) && !on(e, ".tb-session-slot")) close(); });
root.addEventListener("resize", function(){ if (isOpen()) place(); });
document.addEventListener("tp-lang-change", function(){ if (isOpen()){ sig = ""; draw(); } });
/* left or closed in another tab while the menu stands here */
if (root.TPSeat) TPSeat.onChange(function(){ if (!isOpen() || busy || view === "said") return; var s = TPSeat.mine(); if (!s || s.code !== seat.code) look(); });
root.TPSession = { dress: dress, use: function(h){ hand = h; }, open: open, close: close, isOpen: isOpen };
})(window);
