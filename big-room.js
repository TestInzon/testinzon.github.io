/* big-room.js — v2.652.0 · rooms of up to thirty, in Fast & Victorious and Stamp the Word
   ─────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026, on department games: "suggest the activities we can allow
   up to 30 users", then "do all". Everything that is different in a room of more than
   ten asks here, and a room of up to ten is as it was.

   THE WAY BACK, in one step: put 10 beside showdown and stamp in the table of leave-seat.js
   (TPSeat.ROOMS), where the size of every room stands. Then both games take ten again, every text says so, nothing below is ever used, and a room that is already larger
   plays on until it empties.
   Tried by tests/check-v2-big-room.js, which runs the pages both ways.

     big(room)     more than ten people and bots are in it
     pace(room)    how often a player's place on the road may be told, in ms. Every such
                   line goes to everybody, so thirty people are nine times the traffic of
                   ten. The road glides between two of them (race-motion.js).
     cast(rows, n, me, was)   whom a scene shows when it can't show all: the racers nearest
                   to `me`, and whoever was in it a moment ago stays while it's close
     few(list, n, side)       whom a picture shows: me, then one of each team in turn
     stage(data, me)          results: the first three, and my own only for me
     seats(list, room)        the lobby's list knows that it is a long one */
(function(root){
  "use strict";
  var SMALL = 10, STEP = 700, NEAR = 8;
  function size(room){ return Object.keys((room && room.players) || {}).length; }
  function big(room){ return size(room) > SMALL; }
  function pace(room){ var n = size(room); return n <= SMALL ? STEP : Math.min(2000, Math.round(STEP * n / SMALL)); }
  // rows: { id, p, me }. The order they came in is kept, so nobody changes lanes.
  function cast(rows, n, id, was){
    if (!rows || rows.length <= n) return rows;
    var me = rows.filter(function(r){ return id ? r.id === id : r.me; })[0] || rows.slice().sort(function(a, b){ return b.p - a.p; })[0], in_ = {};
    rows.map(function(r, i){ return { id: r.id, i: i, d: r === me ? -1 : Math.max(0, Math.abs(r.p - me.p) - (was && was[r.id] ? .03 : 0)) }; })
      .sort(function(a, b){ return a.d - b.d || a.i - b.i; }).slice(0, n).forEach(function(x){ in_[x.id] = true; });
    return rows.filter(function(r){ return in_[r.id]; });
  }
  // side(x) = the team of x, or 0; mine first, then round and round the teams.
  function few(list, n, side, isMe){
    if (list.length <= n) return list;
    var me = list.filter(isMe || function(x){ return x.me; })[0], of = side || function(){ return 0; }, by = {}, order = [], out = me ? [me] : [];
    if (me) order.push(of(me));
    list.forEach(function(x){ var s = of(x); if (order.indexOf(s) < 0) order.push(s); if (x !== me) (by[s] = by[s] || []).push(x); });
    if (me && order.length > 1) order.push(order.shift());   // my own team has me already
    for (var i = 0, idle = 0; out.length < n && idle < order.length; i++){ var l = by[order[i % order.length]]; if (l && l.length){ out.push(l.shift()); idle = 0; } else idle++; }
    return list.filter(function(x){ return out.indexOf(x) >= 0; });
  }
  // The results of thirty: the board is the first three and me, with my true place; the podium
  // holds ten at most. data is what the pages' recaps work from; everybody stays in data.everybody.
  function stage(data, me){
    if (!data || data.rows.length <= SMALL) return data;
    var mine = function(r){ return r.id === me; }, top = data.groups.filter(function(g){ return g.place <= 3; }), shown = {}, board = {};
    var caps = data.teams ? (top.length < 2 ? [10] : top.length < 3 ? [5, 5] : [4, 3, 3]) : [4, 3, 3], left = 10;
    if (!top.some(function(g){ return g.rows.some(mine); })) caps = [4, 2, 2];   // room for me and one more beside it
    data.groups = top.map(function(g, i){
      var rows = few(g.rows, Math.min(caps[i] || 1, left), null, mine); left -= rows.length;
      rows.forEach(function(r){ shown[r.id] = r; });
      return Object.assign({}, g, { rows: rows, more: g.rows.length - rows.length });
    });
    var rest = data.rows.filter(function(r){ return !shown[r.id] && !data.groups.some(function(g){ return g.more && top.some(function(t){ return t.place === g.place && t.rows.indexOf(r) >= 0; }); }); });
    var side = few(rest, Math.max(rest.some(mine) ? 1 : 0, left), null, mine);
    if (side.length && (left > 0 || side.some(mine))) data.groups.push({ place: 99, rows: side.forEach(function(r){ shown[r.id] = r; }) || side });
    data.newOrder.slice(0, 3).concat(data.rows.filter(mine)).forEach(function(r){ board[r.id] = 1; });
    var on = function(r){ return board[r.id]; };
    data.everybody = data.rows; data.big = true;
    data.cast = data.rows.filter(function(r){ return shown[r.id]; });
    data.rows = data.rows.filter(on); data.oldOrder = data.oldOrder.filter(on); data.newOrder = data.newOrder.filter(on); data.landings = data.landings.filter(on);
    return data;
  }
  function seats(list, room){ if (list) list.classList.toggle("is-big", big(room)); }
  root.TPBig = { SMALL: SMALL, STEP: STEP, NEAR: NEAR, size: size, big: big, pace: pace, cast: cast, few: few, stage: stage, seats: seats };
})(typeof window !== "undefined" ? window : module.exports);
