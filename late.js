/* late.js — v2.275.0 · whoever comes while a match is on waits in the room
   ─────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026, a thumbs-up on "Latecomers wait in the room and join when
   the match ends". Until now a code or a link to a match that had started was turned
   away. Now, in Fast & Victorious and Stamp the Word, the newcomer takes a free seat,
   watches the race and the results, chats, and plays from the next match.

   The mark is in the player's own seat (rooms/CODE/players/ID/late): the number of
   the match's first round. A match keeps that number from its first count to its last
   results, and the next one has another, so the mark is over by itself when the match
   is, also when nobody clears it. The seat is heldOut as well, which every part of a
   round already leaves alone. The Firebase rules in force let each player write their
   own seat: no change there. Checked by tests/check-v22750.js. */
(function(root){
"use strict";
var ON = /^(starting|playing|finished|scoreboard)$/, was = "";
function on(room){ return !!room && ON.test(room.status); }
function key(room){ return (room.round || 1) - (room.matchRound || 1) + 1; }
/* waits for the next match */
function seat(room, p){ return !!p && !p.isBot && on(room) && p.late === key(room); }
function is(room, id){ return seat(room, ((room && room.players) || {})[id]); }
/* the players without them: whom a match's results, teams and podium are about */
function ids(room){ return Object.keys((room && room.players) || {}).filter(function(id){ return !is(room, id); }); }
/* what a newcomer's own seat says */
function mark(room){ return on(room) ? { heldOut: true, late: key(room) } : {}; }
/* as a round starts: who sits it out (their line is down, or they wait) */
function out(room, id){ var p = (room.players || {})[id]; return (p && p.online === false) || is(room, id) ? true : null; }
/* Nobody is left who plays this match, only people who wait: they must not wait for
   ever, so one of them, whoever came first, takes the room back to the lobby. */
function alone(room, me, gone){
  if (!on(room)) return false;
  var pl = room.players || {}, real = Object.keys(pl).filter(function(id){ return pl[id] && !pl[id].isBot; });
  var waits = function(id){ return is(room, id) || (room.status === "playing" && !!pl[id].heldOut); };
  if (!real.length || real.some(function(id){ return !waits(id) && !(gone && gone(pl[id])); })) return false;
  return real.filter(function(id){ return pl[id].online !== false; }).sort(function(a, b){ return (pl[a].joinedAt || 0) - (pl[b].joinedAt || 0) || (a < b ? -1 : 1); })[0] === me;
}
/* how many rounds the match has: the two games keep it in different places */
function text(room, total){
  var x = room.matchRound || 1, n = total || 1, over = room.status === "finished" || room.status === "scoreboard";
  if (room.status === "starting") return RRG.t("late.soon", { x: x, n: n });
  if (over && x >= n) return RRG.t("late.over");
  if (n < 2) return RRG.t("late.one");
  return RRG.t(over ? "late.between" : "late.now", { x: x, n: n });
}
function set(el, v){ if (el.textContent !== v) el.textContent = v; }
/* the line at the top, for whoever waits; and a word when they are in */
function paint(room, me, total){
  var el = document.getElementById("lateNote"), yes = is(room, me);
  if (el){
    el.classList.toggle("hidden", !yes);
    var words = yes ? text(room, total) : "", b = el.querySelector("b"), s = el.querySelector("span");
    set(b, RRG.t("late.title")); set(s, words);
  }
  document.body.classList.toggle("is-late", yes);
  document.body.classList.toggle("late-count", yes && room.status === "starting");
  if (was && !yes && room && room.players && room.players[me]) RRG.toast(RRG.t(Object.keys(room.players).some(function(id){ return id !== me && !room.players[id].isBot; }) ? "late.in" : "late.alone"));
  was = yes ? "y" : "";
}
function reset(){ was = ""; paint(null, ""); }
root.TPLate = { on: on, key: key, is: is, seat: seat, ids: ids, mark: mark, out: out, alone: alone, text: text, paint: paint, reset: reset };
})(typeof window !== "undefined" ? window : module.exports);
