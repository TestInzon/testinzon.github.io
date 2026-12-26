/* host-menu.js — v2.467.0 · one place for whoever runs the room
   ─────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "allow to give hosts / cohost while in the lobby between
   rounds. and also to close the whole game itself (not just a leave button that leaves
   the lobby and game open)". Handing over had been there since v2.8.0, but only behind
   a press on a player's name, and nothing said so; closing the game for everybody
   wasn't there at all. Now, the same in all three games:
   · "Host menu" at the top right of the lobby's card and of the results' card, for the
     host and the co-hosts. The host makes co-hosts there and hands over; the menu on a
     player's name does the same as before.
   · "Close the whole game" at its foot, and beside every Leave: one question, then the
     room ends for everybody. Leave says next to it that only you go.
   · Everybody comes out to the game's first page with one line that says who closed it.

   HOW A ROOM ENDS. rooms/CODE/closing = { by, name, at } is the word that counts:
   every page that sees it lets go of the room, and nothing takes anybody in any more
   (TPSeat.over: codes, links, invites, the bell, Return to Session, a refresh). Then
   the room itself is deleted. The rules in force let only the host do that, so when a
   co-host closes, the host's page deletes it as it leaves (sweep). No rule changes.
   It goes by a plain web request (TPSeat.look), never through the open line: a write
   that waits for a lost line would close somebody's next match minutes later.
   In Impostor it knows nothing of the round but that one is on: no word here may
   depend on a role.

     TPHost.setup({ room, me, code, manage, place, hand, away, now, face, name, out,
                    stay, cohost(id, on), give(id) })
        place()  "lobby", "results" or "": where the button stands
        hand()   may the host's role change hands now?
        out(words)  the page lets go of the room and says why
        stay()   the page's own Leave question goes away
     TPHost.tick()          after each drawing of the room
     TPHost.closed(room)    a room arrived: is it over? Then the page is already out
    TPHost.gone(words, code)   out of a room not by choice: says why, once; code when the room is over
     TPHost.late(room, code) coming to a room by code, link or an old tab: did it close because nobody
                            was active (still-here.js)? Then that is said, and true
     TPHost.ask(box, room)  the words in a Leave question
   Checked by tests/check-v2-host-menu.js and tests/host-menu.mjs. */
(function(root){
"use strict";
var GONE_MS = 46000;   // the rules let others end a room once its host has been away for 45 seconds
var page = null, el = null, view = "", who = "", from = null, seat = "", sig = "", busy = false, note = "", at = 0;
function $(id){ return document.getElementById(id); }
function t(k, p){ return RRG.t(k, p); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
function plain(k){ var s = t(k); return root.TPLobby ? TPLobby.plainLabel(s) : s; }
function people(room){ var p = (room && room.players) || {}; return Object.keys(p).filter(function(id){ return p[id] && !p[id].isBot; }).sort(function(a, b){
  return rank(room, a) - rank(room, b) || (p[a].joinedAt || 0) - (p[b].joinedAt || 0) || (a < b ? -1 : 1); }); }
function rank(room, id){ return room.hostId === id ? 0 : room.players[id].isCoHost ? 1 : 2; }
function isHost(room){ return !!room && room.hostId === page.me(); }
function named(room, id){ return ((room.players || {})[id] || {}).name || t("shell.player"); }
/* a round is being played: closing now costs it */
function roundOn(room){ return room.status === "starting" || (room.status === "playing" && (room.imp || {}).phase !== "results"); }

/* ── the window ── */
function build(){
  if (el) return;
  el = document.createElement("div"); el.id = "hostSheet"; el.className = "peek-overlay hm-sheet"; el.hidden = true;
  el.innerHTML = '<div class="peek-card hm-card" role="dialog" aria-modal="true" aria-labelledby="hmT"><div class="hm-head"><h2 id="hmT" tabindex="-1"></h2>' +
    '<button type="button" class="hm-x" aria-label="Close" data-i18n-aria="common.close"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button></div><div class="hm-body"></div><div class="hm-foot"></div></div>';
  document.body.appendChild(el);
  el.addEventListener("click", function(e){
    if (e.target === el){ if (Date.now() - at > 400) close(true); return; }
    var b = e.target.closest && e.target.closest("button"); if (!b || b.disabled) return;
    if (b.classList.contains("hm-x")) return close(true);
    var a = b.getAttribute("data-hm"), id = b.getAttribute("data-id"), room = page.room();
    if (!a || busy || !room) return;
    note = "";
    if (a === "co" || a === "unco") act(function(){ return page.cohost(id, a === "co"); });
    else if (a === "give"){ who = id; show("give"); }
    else if (a === "giveYes") act(function(){ return page.give(who); }, function(){ note = t("host.given", { name: named(room, who) }); show("menu"); });
    else if (a === "close") show("close");
    else if (a === "closeYes") end();
    else if (a === "back"){ if (from === "leave") close(true); else show("menu"); }
  });
  el.addEventListener("keydown", function(e){
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key !== "Tab") return;
    var bs = [].filter.call(el.querySelectorAll("button"), function(b){ return !b.disabled && b.getClientRects().length; }), i = bs.indexOf(document.activeElement);
    if (!bs.length) return;
    e.preventDefault(); bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus();
  });
}
function btn(a, words, cls, id){ return '<button type="button" data-hm="' + a + '"' + (id ? ' data-id="' + esc(id) + '"' : "") + (cls ? ' class="' + cls + '"' : "") + ">" + esc(words) + "</button>"; }
function row(room, id){
  var p = room.players[id], me = id === page.me(), mine = isHost(room) && !me, gone = p.online === false;
  var badge = room.hostId === id ? "sd.lv.host" : p.isCoHost ? "sd.lv.cohost" : "";
  return '<li class="hm-row"><span class="hm-face">' + page.face(p) + '</span><span class="hm-who"><b>' + page.name(p) + "</b>" + (me ? "<small>" + esc(plain("imp.youTag")) + "</small>" : "") +
    (badge ? '<span class="seat-badge is-' + (badge === "sd.lv.host" ? "host" : "cohost") + '">' + esc(t(badge)) + "</span>" : "") + "</span>" +
    (mine ? '<span class="hm-acts">' + btn(p.isCoHost ? "unco" : "co", plain(p.isCoHost ? "sd.menuRemoveCoHost" : "sd.menuMakeCoHost"), "hm-small", id) +
      (page.hand() && !gone ? btn("give", plain("sd.menuPromoteHost"), "hm-small", id) : "") + "</span>" : "") + "</li>";
}
function draw(){
  var room = page && page.room(); if (!el || !view || !room) return;
  var host = isHost(room), ids = people(room), head, body, foot;
  if (view === "give" && (!host || !page.hand() || !room.players[who] || room.players[who].online === false)) view = "menu";   // they left, or a round began
  if (view === "menu"){
    var shown = host ? ids : ids.filter(function(id){ return rank(room, id) < 2; });
    head = t("host.menu");
    body = (note ? '<p class="hm-note" role="status">' + esc(note) + "</p>" : "") + "<h3>" + esc(t("host.roles")) + '</h3><ul class="hm-list">' + shown.map(function(id){ return row(room, id); }).join("") + "</ul>" +
      '<p class="hm-say">' + esc(t(!host ? "host.onlyHost" : ids.length < 2 ? "host.nobody" : "host.rolesNote")) + "</p>";
    foot = btn("close", t("host.close"), "hm-end") + '<p class="hm-say">' + esc(t("host.closeNote")) + "</p>";
  } else if (view === "give"){
    head = t("host.giveQ", { name: named(room, who) });
    body = '<p class="hm-ask">' + esc(t("host.giveP", { name: named(room, who) })) + "</p>";
    foot = '<div class="hm-two">' + btn("giveYes", t("host.giveYes"), "primary") + btn("back", t("still.later")) + "</div>";
  } else {
    head = t("host.closeQ");
    body = '<p class="hm-ask">' + esc((roundOn(room) ? t("host.closeRound") + " " : "") + t("host.closeP", { code: page.code() })) + "</p>" + (note ? '<p class="hm-note bad" role="alert">' + esc(note) + "</p>" : "");
    foot = '<div class="hm-two">' + btn("closeYes", t("host.closeYes"), "danger") + btn("back", t("still.later")) + "</div>";
  }
  var now = JSON.stringify([head, body, foot, busy]); if (now === sig) return;
  sig = now;
  var f = el.contains(document.activeElement) && document.activeElement, keep = f && f.getAttribute("data-hm") && [f.getAttribute("data-hm").replace("unco", "co"), f.getAttribute("data-id")], top = el.querySelector(".hm-body").scrollTop;
  el.dataset.view = view;
  el.querySelector("h2").textContent = head; el.querySelector(".hm-x").setAttribute("aria-label", t("common.close"));
  el.querySelector(".hm-body").innerHTML = body; el.querySelector(".hm-foot").innerHTML = foot; el.querySelector(".hm-body").scrollTop = top;
  [].forEach.call(el.querySelectorAll("[data-hm]"), function(b){ b.disabled = busy; });
  if (f && !document.contains(f)){   // the press went into a list drawn anew
    var same = keep && [].filter.call(el.querySelectorAll("[data-hm]"), function(b){ return b.getAttribute("data-hm").replace("unco", "co") === keep[0] && b.getAttribute("data-id") === keep[1]; })[0];
    (same || el.querySelector("h2")).focus({ preventScroll: true });
  }
}
function show(v){ view = v; sig = ""; draw(); var first = v === "menu" ? el.querySelector("h2") : el.querySelector('[data-hm="back"]'); if (first) first.focus({ preventScroll: true }); }
function open(v, by, way){
  var room = page && page.room(); if (!room || !page.manage()) return;
  build(); from = way || "button"; seat = page.code(); note = ""; busy = false; who = ""; at = Date.now(); el._by = by || null;
  el.hidden = false; show(v || "menu");
}
function close(back){
  if (!el || el.hidden) return;
  var b = el._by; el.hidden = true; view = ""; sig = ""; busy = false; el._by = null;
  if (back && b && b.isConnected && b.getClientRects().length) try { b.focus({ preventScroll: true }); } catch(e){}
}
/* A change of roles is written through the room's own line; a line that is down
   would keep it and send it into whatever is on by then, so ask it first. */
function act(f, then){
  busy = true; draw();
  var up = root.TPLive ? TPLive.still().then(function(ok){ return ok || TPLive.known(); }) : Promise.resolve(true);
  up.then(function(ok){ if (!ok) throw 0; return f(); }).then(function(){ busy = false; if (view && then) then(); else draw(); }, function(){ busy = false; note = t("host.failed"); if (view === "give") view = "menu"; sig = ""; draw(); });
}

/* ── the end ── */
async function end(){
  var room = page.room(), code = page.code(), me = page.me();
  if (!room || !code || !page.manage()){ close(true); return; }
  busy = true; note = ""; draw();
  var up = { closing: { by: me, name: String(named(room, me)).slice(0, 40), at: Date.now() } };
  /* closed for pages that were opened before v2.467.0 too; only the host may write that */
  if (isHost(room)){ up.status = "closed"; up.closeReason = up.closedReason = "closed"; }
  var ok = await TPSeat.look("rooms/" + code, "PATCH", up);
  /* handed over in the same instant: then it is a co-host's word */
  if (ok === undefined && up.status && page.code() === code) ok = await TPSeat.look("rooms/" + code, "PATCH", { closing: up.closing });
  if (page.code() !== code) return;   // this page has seen it and is out already
  if (ok === undefined){ busy = false; note = t("host.failed"); sig = ""; draw(); return; }
  leave(Object.assign({}, room, up), code, me);
}
/* everybody's way out, the closer's too */
function leave(room, code, me){
  if ((room.closing || {}).why === "quiet"){   // nobody was active (still-here.js): the mark stays, for whoever comes back later
    close(false);
    try { if (RRG.user) RRG.clearGameInvitesForRoom(code); } catch(e){}
    page.out(); late(room, code);
    return;
  }
  var by = room.closing || {}, words = by.by === me ? t("host.closedMe") : by.name ? t("host.closed", { name: by.name }) : t("sd.hostClosed");
  close(false);
  sweep(code, me, room.hostId === me, by.by === me);
  try { if (RRG.user) RRG.clearGameInvitesForRoom(code); } catch(e){}
  page.out();
  gone(words, code);
  try { if (root.TPSfx) TPSfx.play("leave"); } catch(e){}
}
/* On the game's first page after a room that was not left by choice: why, said once, in the
   pop-up. The line under the code is the page's own again. A room that is over leaves its
   code behind nowhere (code). Somebody looking elsewhere is told when they come back. */
function late(room, code){
  if (!room || !((room.closing || {}).why === "quiet" || (!room.closing && TPSeat.quiet(room)))) return false;
  gone("", code); TPStill.ended(code);
  return true;
}
function gone(words, code){
  page.fresh();
  if (code) [].forEach.call(document.querySelectorAll("#mpRoomCodeInput, #impRoomCodeInput"), function(i){ if (i.value.trim().toUpperCase() === code) i.value = ""; });
  if (!words) return;
  if (!document.hidden) return RRG.toast(words);
  document.addEventListener("visibilitychange", function back(){ document.removeEventListener("visibilitychange", back); if (!page.room()) RRG.toast(words); });
}
/* The room itself goes: the host's page deletes it. A moment later the closer looks once
   more: the role may have changed hands in the same instant, and with the host away for
   more than 45 seconds the rules let the others. Until then what is left is only a mark that
   lets nobody in; a host's page that comes back clears it too (hostedRoom, app-common.js). */
function sweep(code, me, host, closer){
  var path = "rooms/" + code, wait = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }, drop = function(){ return TPSeat.look(path, "DELETE"); };
  var now = page.now, away = function(room){ var h = (room.players || {})[room.hostId]; return !h ? GONE_MS : h.online === false && typeof h.offlineSince === "number" ? now() - h.offlineSince : -1; };
  var again = async function(){
    var room = await TPSeat.look(path), gone; if (!room || !room.closing) return;   // the code may be somebody else's room by now
    if (room.hostId === me) return drop();
    gone = away(room); if (!closer || gone < 0) return;
    if (gone < GONE_MS){ await wait(GONE_MS - gone); room = await TPSeat.look(path); if (!room || !room.closing || away(room) < GONE_MS) return; }
    await TPSeat.look(path, "PATCH", { status: "closed" }); return drop();
  };
  Promise.resolve(host ? drop() : 0).then(function(){ return wait(1500); }).then(again).catch(function(){});
}
/* Has this room been closed? Then this page lets go of it here. */
function closed(room){
  if (!page || !room || !room.closing) return false;
  leave(room, page.code(), page.me());
  return true;
}

/* ── the button, and Leave ── */
function tick(){
  if (!page) return;
  var room = page.room(), place = room && page.manage() ? page.place() : "";
  [].forEach.call(document.querySelectorAll("[data-host-open]"), function(b){ var on = place === b.getAttribute("data-host-open"); if (b.hidden === on) b.hidden = !on; });
  if (!el || el.hidden) return;
  /* no longer mine to run, another room, or a round has begun: never in its way */
  if (!room || page.code() !== seat || !page.manage() || (from === "button" && !place) || room.status === "starting"){ close(false); return; }
  draw();
}
/* Leave's own question: who goes, and what becomes of the room. Beside it, for whoever
   runs the room, the other way: close it for everybody. */
function ask(box, room){
  var q = box.querySelector("[data-i18n]"), end = box.querySelector("[data-host-close]"), all = !!room && page.manage();
  if (end) end.hidden = !all;
  if (!q) return;
  if (!room){ q.textContent = t(q.getAttribute("data-i18n")); return; }
  var me = page.me(), others = people(room).filter(function(id){ return id !== me; }), heir = isHost(room) && root.TPSeat && TPSeat._heirOf(room, me);
  q.textContent = !others.length ? t("host.leaveLast") : heir ? t(room.imp && roundOn(room) ? "host.leaveRound" : "host.leaveHost", { name: named(room, heir) }) : t(all ? "host.leaveCo" : "host.leaveJust");
}
document.addEventListener("click", function(e){
  var b = e.target && e.target.closest && e.target.closest("[data-host-open], [data-host-close]");
  if (!b || b.disabled || !page) return;
  if (b.hasAttribute("data-host-close")){ page.stay(); open("close", null, "leave"); }
  else open("menu", b);
});
document.addEventListener("tp-lang-change", function(){ sig = ""; draw(); });
root.TPHost = { setup: function(p){ page = p; }, tick: tick, closed: closed, gone: gone, late: late, ask: ask, open: open, close: close, isOpen: function(){ return !!el && !el.hidden; }, GONE_MS: GONE_MS };
})(typeof window !== "undefined" ? window : this);
