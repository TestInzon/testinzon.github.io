/* ready.js — v2.259.0, v2.272.0 · the results stay until everyone has seen enough
   ─────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "the post round screen changed too quickly after the
   fast and victorious round. what do you suggest we can do to allow us to still
   gander at the screen? should we even put a limit on there?" It was 4 seconds a
   player and never more than 10. Now, in Fast & Victorious and Stamp the Word:
   · everyone presses Ready when they've seen enough, and can take it back; small
     faces with ticks show who is; once the last one is, the room moves on;
   · the host and co-hosts can move everyone on at any time;
   · after the last round the podium plays to its end first.
   v2.272.0, the owner, 26 Dec 2026: "remove the 45 second timer, leave it to host /
   cohost to press on". No limit and no clock any more: only a press moves a room on.
   So that nobody is left waiting for someone who isn't there: when the host and every
   co-host have been gone for ten seconds, or have given no sign for a minute, whoever is
   Ready gets their button (stand). A page nobody is looking at never moves a room on.
   Bots are never waited for, nor is anyone whose line has been down for ten seconds
   (a refresh is quicker) or who has been away from the page for five. One person with bots just presses Ready.

   A mark is the round's number in the player's own seat (rooms/CODE/players/ID/rd),
   so one from an earlier round never counts and nothing has to be cleared. The
   Firebase rules in force let each player write their own seat: no change there.
   The two pages keep their own way of moving a room on (one client, once); this
   file says when it is due, and draws the bar. Checked by tests/check-v22590.js. */
(function(root){
"use strict";
/* OPEN_MS isn't a limit: nothing here acts on it. The room still carries a time
   (beatEndsAt) as the sign that its results are in, and a page opened before
   v2.272.0 would move the room on at that time, so it lies a day ahead. */
var OPEN_MS = 86400000, SETTLE_MS = 700, GUARD_MS = 1000, AWAY_MS = 5000, GONE_MS = 10000, QUIET_MS = 60000;
var page = null, all = { key: "", at: 0 }, shown = { key: "", open: false, at: 0 }, was = -1, wasKey = "", signs = {}, lines = {};
function $(id){ return document.getElementById(id); }
function t(k, p){ return (page && page.t && page.t(k, p)) || RRG.t(k, p); }   /* a page may have its own words for some: verses instead of rounds */

/* How long this player's line has been down, in ms (now: the server's time). A
   refresh or a weak line takes a few seconds: they are still waited for then. */
function down(p, id, now){
  if (p.online !== false){ delete lines[id]; return 0; }
  if (typeof p.offlineSince === "number") return Math.max(1, now - p.offlineSince);
  return Math.max(1, now - (lines[id] || (lines[id] = now)));
}
/* ── who the results wait for ── */
function state(room, now, away){
  var pl = (room && room.players) || {}, need = Object.keys(pl).filter(function(id){
    return pl[id] && !pl[id].isBot && !(root.TPLate && root.TPLate.is(room, id)) && down(pl[id], id, now) < GONE_MS && !(away && away(id) >= AWAY_MS);
  });
  var ready = need.filter(function(id){ return pl[id].rd === (room.round || 1); });
  return { need: need, ready: ready, all: need.length > 0 && ready.length === need.length };
}
/* What the round's end writes. A final with two or more in the room has its podium
   first (recapEndsAt, as before). film: how long the match's ending is shown before
   all that (Stamp the Word); everybody's results and podium come that much later. */
function stamp(room, final, now, film){
  var n = (root.TPLate ? root.TPLate.ids(room) : Object.keys((room && room.players) || {})).length, podium = final && n >= 2, show = RRG.recapMs, from = now + (final && film || 0);
  return { beatWindowMs: podium ? show : OPEN_MS, recapEndsAt: podium ? from + show : null, beatEndsAt: from + OPEN_MS + (podium ? show : 0) };
}
/* The scoreboard's own movements keep the pace they had (RRG.beatMs), from the
   moment the round ended; then the board stands. */
function span(room, game){
  var total = typeof room.beatWindowMs === "number" ? room.beatWindowMs : game ? RRG.recapMs : RRG.beatMs(Object.keys(room.players || {}).length);
  var end = game ? room.recapEndsAt : room.beatEndsAt;
  return { deadline: end, startAt: end - total, windowMs: game ? total : Math.min(total, RRG.beatMs(Object.keys(room.players || {}).length)) };
}
/* When the room moves on by everyone's Ready: a moment after the last one (its tick
   is seen, and it can still be taken back). Never by itself. In the server's time. */
function due(room, now, away){
  if (!room || typeof room.beatEndsAt !== "number") return Infinity;
  var key = room.beatEndsAt + "|" + (room.round || 1);
  if (all.key !== key) all = { key: key, at: 0 };
  if (!state(room, now, away).all) all.at = 0; else if (!all.at) all.at = now;
  return all.at ? all.at + SETTLE_MS : Infinity;
}
/* Is anyone there who may press on? o: { away(id), sign(id), since, server }: how long they
   have been off the page, when they last did something, when Ready came. A sign is
   anything the others would see: Ready, a tap, a pointer, a line in the chat. */
function atHand(room, o, now){
  return Object.keys((room && room.players) || {}).some(function(id){
    var p = room.players[id];
    if (!p || p.isBot || !(p.isCoHost || id === room.hostId)) return false;
    var s = signs[id] || (signs[id] = { rd: p.rd, at: 0 });
    if (s.rd !== p.rd){ s.rd = p.rd; s.at = now; }
    if (p.online === false) return down(p, id, o.server) < GONE_MS;
    if (o.away(id)) return o.away(id) < GONE_MS;
    return now - Math.max(s.at, o.sign(id), o.since) < QUIET_MS;
  });
}

/* ── the bar at the bottom of the results ── */
function away(id){ return root.TPLive && root.TPLive.away && id !== page.me() ? root.TPLive.away(id) : 0; }
function sign(id){ return root.TPLive && root.TPLive.sign ? root.TPLive.sign(id) : 0; }
/* Nobody who may press on is there. Said to all; the button goes to those who are Ready. */
function lost(room){
  return !!page && !page.manage() && shown.open && !atHand(room, { away: away, sign: sign, since: shown.at, server: page.now() }, Date.now());
}
function stand(room){ return !!page && !!room && lost(room) && ((room.players || {})[page.me()] || {}).rd === (room.round || 1); }
function waits(room, st){
  var left = st.need.filter(function(id){ return st.ready.indexOf(id) === -1; });
  return t(left.length > 1 ? "rd.waitMore" : "rd.wait", { name: (room.players[left[0]] || {}).name || t("shell.player"), n: left.length - 1 });
}
function set(el, prop, v){ if (el && el[prop] !== v) el[prop] = v; }
function html(el, v){ if (el && el._rd !== v){ el._rd = v; el.innerHTML = v; } }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
function faces(room, st){
  // v2.652.0: of more than ten, those we still wait for, me first, eight at most: the line above has the count
  var list = st.need, more = 0;
  if (list.length > 10){ list = list.filter(function(id){ return st.ready.indexOf(id) < 0; }).sort(function(a, b){ return (b === page.me() ? 1 : 0) - (a === page.me() ? 1 : 0); }); more = Math.max(0, list.length - 8); list = list.slice(0, 8); }
  return list.map(function(id){
    var p = room.players[id], is = st.ready.indexOf(id) !== -1, name = (p.name || t("shell.player")) + (RRG.isBot(p) ? ", " + t("sd.botSign") : ""), label = esc(is ? name + ": " + t("imp.readyMark") : name);
    return '<span class="rd-seat' + (is ? " done" : "") + '" role="img" aria-label="' + label + '" title="' + label + '">' + page.face(p) + (is ? '<span class="rd-tick">' + RRG.ic("check") + "</span>" : "") + "</span>";
  }).join("") + (more ? '<b class="rd-more">+' + more + "</b>" : "");
}
function lift(){   /* what else stands at the bottom goes above the bar */
  var bar = $("rdBar"), on = !!bar && !bar.hidden;
  document.body.classList.toggle("rdbar-on", on);
  var btn = $("rdBtn"), b = document.body;
  var h = on ? bar.offsetHeight + "px" : "", foot = on ? (btn.offsetHeight ? bar.offsetHeight - btn.offsetTop - btn.offsetHeight : bar.offsetHeight + 10) + "px" : "";
  if (b._rdH === h + foot) return;
  b._rdH = h + foot;
  if (on){ b.style.setProperty("--rd-h", h); b.style.setProperty("--rd-b", foot); } else { b.style.removeProperty("--rd-h"); b.style.removeProperty("--rd-b"); }
}
function hide(){ signs = {}; lines = {}; var bar = $("rdBar"); if (bar && !bar.hidden){ bar.hidden = true; lift(); } shown.open = false; shown.key = ""; }
/* Draws the bar and answers when the room is due to move on. */
function tick(room){
  if (!page || !$("rdBar")) return Infinity;
  var now = page.now(), me = page.me(), on = !!room && /^(finished|scoreboard)$/.test(room.status) && typeof room.beatEndsAt === "number" && !!(room.players || {})[me];
  if (!on){ hide(); return Infinity; }
  var at = due(room, now, away), st = state(room, now, away), final = page.final(room);
  var open = !page.hold(room, now), manage = page.manage(), mine = (room.players[me] || {}).rd === (room.round || 1);
  var solo = !!(page.alone && page.alone());   /* v2.398.0, alone with bots (alone.js): nobody to be ready for, so the buttons say what they do */
  var alone = !solo && st.need.length === 1 && st.need[0] === me, key = room.beatEndsAt + "|" + (room.round || 1);
  if (shown.key !== key || shown.open !== open){ shown = { key: key, open: open, at: Date.now() }; if (root.TPHint) root.TPHint.paint(); }
  /* whoever waits for the next match has nothing to be ready for (late.js) */
  if (root.TPLate && root.TPLate.is(room, me) && !manage){ hide(); return at; }
  var bar = $("rdBar");
  bar.classList.toggle("podium", !open);
  bar.classList.toggle("alone", alone);
  bar.classList.toggle("final", final);
  bar.classList.toggle("solo", solo);
  var btn = $("rdBtn");
  set(btn, "hidden", !open || solo);
  set($("rdTop"), "hidden", !open);
  html(btn, RRG.label(mine ? "imp.readyUndo" : "rd.btn"));
  btn.setAttribute("aria-pressed", mine ? "true" : "false");
  btn.classList.toggle("primary", !mine);
  html($("rdSeats"), alone || solo ? "" : faces(room, st));
  /* The host's button: the host's and co-hosts', or with none of them there, that of
     whoever is Ready. Once Ready is pressed it is the one that stands out. */
  var gone = !st.all && lost(room), may = manage || (gone && mine);
  [].forEach.call($("rdHost").querySelectorAll(".rd-now"), function(b){
    b.classList.toggle("hidden", !may || b.hasAttribute("data-final") !== final);
    b.classList.toggle("primary", solo ? !final : open && mine);
    if (final && b.hasAttribute("data-final")){ var k = solo ? "sd.changeVerses" : "rd.toLobby"; if (b.getAttribute("data-i18n") !== k){ b.setAttribute("data-i18n", k); b.textContent = t(k); } }
  });
  [].forEach.call($("rdHost").querySelectorAll("button:not(.rd-now)"), function(b){ b.classList.toggle("primary", solo); });   /* Play again from the beginning */
  set($("rdNote"), "textContent", solo ? "" : st.all ? t(alone ? (final ? "rd.goLobby" : "rd.goNext") : "rd.all") :
    alone ? t(final ? "rd.aloneLobby" : "rd.aloneNext") :
    gone ? t("rd.hostAway") : mine ? waits(room, st) : t(final ? "rd.countLobby" : "rd.countNext", { n: st.ready.length, total: st.need.length }));
  set(bar, "hidden", !open && !manage);
  lift();
  /* the others' Ready is heard, softly; one's own at the press */
  if (wasKey === key && st.ready.length > was && open && root.TPSfx && root.TPSfx.clip) root.TPSfx.clip("imp-ready", { gain: .5 });
  was = st.ready.length; wasKey = key;
  return document.hidden ? Infinity : at;
}
/* A second tap meant for the round's last button can't fall through. */
function early(){ return !shown.key || Date.now() - shown.at < GUARD_MS; }
function press(){
  var room = page && page.room(), ref = page && page.ref(), me = page && page.me();
  if (!room || !ref || early() || !(room.players || {})[me] || page.hold(room, page.now())) return;
  var on = room.players[me].rd !== (room.round || 1);
  ref.child("players/" + me + "/rd").set(on ? room.round || 1 : null).catch(function(){});
}
function setup(p){
  /* alone there is only this button: what it does is its hint, not a line beside it (v2.404.0) */
  if (root.TPHint) root.TPHint.words("nextRound", function(){ return p.alone && p.alone() ? t("rd.aloneNext") : ""; });
  page = p;
  $("rdBtn").addEventListener("click", press);
  $("rdHost").addEventListener("click", function(e){ if (early()){ e.stopPropagation(); e.preventDefault(); } }, true);
  root.addEventListener("resize", lift);
}
root.TPReady = { OPEN_MS: OPEN_MS, SETTLE_MS: SETTLE_MS, GUARD_MS: GUARD_MS, AWAY_MS: AWAY_MS, GONE_MS: GONE_MS, QUIET_MS: QUIET_MS,
  state: state, stamp: stamp, span: span, atHand: atHand, stand: stand,
  on: function(room){ return !!room && /^(finished|scoreboard)$/.test(room.status); }, due: function(room, now){ return due(room, now, page ? away : null); }, tick: tick, hide: hide, setup: setup };
})(typeof window !== "undefined" ? window : this);
