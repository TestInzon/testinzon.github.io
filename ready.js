/* ready.js — v2.259.0 · the results stay until everyone has seen enough
   ─────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "the post round screen changed too quickly after the
   fast and victorious round. what do you suggest we can do to allow us to still
   gander at the screen? should we even put a limit on there?" It was 4 seconds a
   player and never more than 10. Now, in Fast & Victorious and Stamp the Word:
   · everyone presses Ready when they've seen enough, and can take it back; small
     faces with ticks show who is; once the last one is, the room moves on;
   · 45 seconds is the limit, and its clock shows for the last ten;
   · the host and co-hosts can move everyone on at any time;
   · after the last round the podium plays to its end first, and the 45 seconds
     begin there.
   Bots are never waited for, nor is anyone whose line has dropped or who has been
   away from the page for five seconds. One person with bots just presses Ready.

   A mark is the round's number in the player's own seat (rooms/CODE/players/ID/rd),
   so one from an earlier round never counts and nothing has to be cleared. The
   Firebase rules in force let each player write their own seat: no change there.
   The two pages keep their own way of moving a room on (one client, once); this
   file says when it is due, and draws the bar. Checked by tests/check-v22440.js. */
(function(root){
"use strict";
var READ_MS = 45000, LAST_MS = 10000, SETTLE_MS = 700, GUARD_MS = 1000, AWAY_MS = 5000;
var page = null, all = { key: "", at: 0 }, shown = { key: "", open: false, at: 0 }, was = -1, wasKey = "";
function $(id){ return document.getElementById(id); }
function t(k, p){ return RRG.t(k, p); }

/* ── who the results wait for ── */
function state(room, away){
  var pl = (room && room.players) || {}, need = Object.keys(pl).filter(function(id){
    return pl[id] && !pl[id].isBot && pl[id].online !== false && !(away && away(id) >= AWAY_MS);
  });
  var ready = need.filter(function(id){ return pl[id].rd === (room.round || 1); });
  return { need: need, ready: ready, all: need.length > 0 && ready.length === need.length };
}
/* What the round's end writes: until when the results may stay. A final with two
   or more in the room has its podium first (recapEndsAt, as before). */
/* film: how long the match's ending is shown before all that (Stamp the Word); everybody's results, podium and limit come that much later */
function stamp(room, final, now, film){
  var n = Object.keys((room && room.players) || {}).length, podium = final && n >= 2, show = RRG.recapMs, from = now + (final && film || 0);
  return { beatWindowMs: podium ? show : READ_MS, recapEndsAt: podium ? from + show : null, beatEndsAt: from + READ_MS + (podium ? show : 0) };
}
/* The scoreboard's own movements keep the pace they had (RRG.beatMs), from the
   moment the round ended; then the board stands. */
function span(room, game){
  var total = typeof room.beatWindowMs === "number" ? room.beatWindowMs : game ? RRG.recapMs : RRG.beatMs(Object.keys(room.players || {}).length);
  var end = game ? room.recapEndsAt : room.beatEndsAt;
  return { deadline: end, startAt: end - total, windowMs: game ? total : Math.min(total, RRG.beatMs(Object.keys(room.players || {}).length)) };
}
/* When the room moves on: a moment after the last Ready (its tick is seen, and it
   can still be taken back), or at the limit. In the server's time. */
function due(room, now, away){
  if (!room || typeof room.beatEndsAt !== "number") return Infinity;
  var key = room.beatEndsAt + "|" + (room.round || 1);
  if (all.key !== key) all = { key: key, at: 0 };
  if (!state(room, away).all) all.at = 0; else if (!all.at) all.at = now;
  return all.at ? Math.min(room.beatEndsAt, all.at + SETTLE_MS) : room.beatEndsAt;
}

/* ── the bar at the bottom of the results ── */
function away(id){ return root.TPLive && root.TPLive.away && id !== page.me() ? root.TPLive.away(id) : 0; }
function set(el, prop, v){ if (el && el[prop] !== v) el[prop] = v; }
function html(el, v){ if (el && el._rd !== v){ el._rd = v; el.innerHTML = v; } }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
function faces(room, st){
  return st.need.map(function(id){
    var p = room.players[id], is = st.ready.indexOf(id) !== -1, name = p.name || t("shell.player"), label = esc(is ? name + ": " + t("imp.readyMark") : name);
    return '<span class="rd-seat' + (is ? " done" : "") + '" role="img" aria-label="' + label + '" title="' + label + '">' + page.face(p) + (is ? '<span class="rd-tick">' + RRG.ic("check") + "</span>" : "") + "</span>";
  }).join("");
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
function hide(){ var bar = $("rdBar"); if (bar && !bar.hidden){ bar.hidden = true; lift(); } shown.open = false; shown.key = ""; }
/* Draws the bar and answers when the room is due to move on. */
function tick(room){
  if (!page || !$("rdBar")) return Infinity;
  var now = page.now(), me = page.me(), on = !!room && /^(finished|scoreboard)$/.test(room.status) && typeof room.beatEndsAt === "number" && !!(room.players || {})[me];
  if (!on){ hide(); return Infinity; }
  var at = due(room, now, away), st = state(room, away), final = page.final(room), left = Math.max(0, room.beatEndsAt - now);
  var open = !page.hold(room, now), manage = page.manage(), mine = (room.players[me] || {}).rd === (room.round || 1);
  var alone = st.need.length === 1 && st.need[0] === me, key = room.beatEndsAt + "|" + (room.round || 1);
  if (shown.key !== key || shown.open !== open) shown = { key: key, open: open, at: Date.now() };
  var bar = $("rdBar");
  bar.classList.toggle("podium", !open);
  bar.classList.toggle("alone", alone);
  bar.classList.toggle("final", final);
  var btn = $("rdBtn");
  set(btn, "hidden", !open);
  set($("rdTop"), "hidden", !open);
  html(btn, RRG.label(mine ? "imp.readyUndo" : "rd.btn"));
  btn.setAttribute("aria-pressed", mine ? "true" : "false");
  btn.classList.toggle("primary", !mine);
  html($("rdSeats"), alone ? "" : faces(room, st));
  var last = left <= LAST_MS && !st.all;
  set($("rdNote"), "textContent", st.all ? t(alone ? (final ? "rd.goLobby" : "rd.goNext") : "rd.all") :
    alone ? t(final ? "rd.aloneLobby" : "rd.aloneNext") :
    mine ? t("rd.wait", { n: st.need.length - st.ready.length }) : t(final ? "rd.countLobby" : "rd.countNext", { n: st.ready.length, total: st.need.length }));
  set($("rdClock"), "textContent", last ? t(final ? "sd.lobbyIn" : "sd.beatLine", { s: Math.ceil(left / 1000) }) : "");
  bar.classList.toggle("last", last);
  set(bar, "hidden", !open && !manage);
  lift();
  /* the others' Ready is heard, softly; one's own at the press */
  if (wasKey === key && st.ready.length > was && open && root.TPSfx && root.TPSfx.clip) root.TPSfx.clip("imp-ready", { gain: .5 });
  was = st.ready.length; wasKey = key;
  return at;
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
  page = p;
  $("rdBtn").addEventListener("click", press);
  $("rdHost").addEventListener("click", function(e){ if (early()){ e.stopPropagation(); e.preventDefault(); } }, true);
  root.addEventListener("resize", lift);
}
root.TPReady = { READ_MS: READ_MS, LAST_MS: LAST_MS, SETTLE_MS: SETTLE_MS, GUARD_MS: GUARD_MS, AWAY_MS: AWAY_MS,
  state: state, stamp: stamp, span: span, due: function(room, now){ return due(room, now, page ? away : null); }, tick: tick, hide: hide, setup: setup };
})(typeof window !== "undefined" ? window : this);
