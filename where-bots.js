/* where-bots.js · the computer's players in "What's that verse again?", alone and in a room.
   ─────────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "Allow bots in single player and multiplayer of Whats that verse again. Assume bots are for every game".
   They are the games' bots: the same three levels, names, faces and robot sign (fast-victorious.html, stamp.html).

   · A bot reads the verse, thinks, takes a book from the shelf and a number in it. It knows some places and not others; where it
     doesn't, it does what people do: the chapter next door, a verse that sounds alike, a guess, or "Not sure".
   · What it picks and when comes from the round itself (key), so every page works out the same: a host who leaves or refreshes
     changes nothing. Its time counts for its points as anybody's does (where-points.js); it gets no other points.
   · HOW GOOD (LEVEL). ch: how many chapters it knows of 100, v: how many numbers once the chapter is open; w: words read a second in
     English, ko in Korean; c, n: seconds it thinks over the chapter and over the number. The same table has PEOPLE: a beginner, an
     average and a strong player. Both are ASSUMED, nobody has been timed at this yet; what is measured is only how fast people read
     silently (238 words a minute in English, 202 in Korean, see where-points.js). Medium is the average player and Hard the strong
     one, so each is about even; Easy knows a little less than a beginner, who beats it about seven times in ten, as in the other
     games. tests/check-v2-where-bots.js plays it out. When real people have played, change the numbers here.
   TPWhereBots.answer(k, o) -> { v, ms }   .make(players, level, rand) -> a seat   .LEVELS */
(function(){
"use strict";
var LEVELS = ["easy", "medium", "hard"];
var LEVEL = {
  easy:   { ch: .25, v: .21, w: 3.0, ko: 2.5, c: 6.5, n: 7.5, pass: .16 },
  medium: { ch: .55, v: .50, w: 4.0, ko: 3.4, c: 4.0, n: 5.0, pass: .08 },
  hard:   { ch: .86, v: .80, w: 4.8, ko: 4.1, c: 2.2, n: 3.0, pass: .04 }
};
var PEOPLE = { beginner: { ch: .36, v: .32, w: 3.2, ko: 2.7, c: 6, n: 7, pass: .12 }, average: LEVEL.medium, strong: LEVEL.hard };
var FORM = .12, SPREAD = .35, TAP = 900, HARDWAY = .85, ONE = .12;   // good and bad days, scatter of the thinking, a finger's way, few words shown, one chapter chosen by oneself
var NAMES = ["Ezra", "Lydia", "Barnabas", "Silas", "Priscilla", "Aquila", "Apollos", "Phoebe", "Timothy", "Cornelius", "Tabitha", "Deborah", "Caleb", "Ruth", "Josiah", "Miriam", "Hezekiah", "Titus",
  "Eunice", "Nehemiah", "Esther", "Boaz", "Gideon", "Hannah", "Nathan", "Joel", "Anna", "Simeon", "Martha"];   // the games' own list
function dice(key){   // the same row of numbers for the same words, on every device
  var h = 2166136261; key = String(key); for (var i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return function(){ h = h + 0x6D2B79F5 | 0; var t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function bell(r){ return Math.sqrt(-2 * Math.log(1 - r() * .999999)) * Math.cos(2 * Math.PI * r()); }
function chOf(k){ return +String(k).split(":")[0]; }
function vOf(k){ return +String(k).split(":")[1]; }
// One of a row of numbers that isn't right: most often next door.
function beside(n, l, r){
  var o = l.filter(function(x){ return x !== n; }); if (!o.length) return 0;
  var w = o.map(function(x){ var d = Math.abs(x - n); return d === 1 ? 9 : d === 2 ? 4 : d === 3 ? 2 : .5; }), s = w.reduce(function(a, b){ return a + b; }, 0) * r();
  for (var i = 0; i < o.length; i++){ s -= w[i]; if (s < 0) return o[i]; } return o[o.length - 1];
}
/* k: the verse. o: { who: a level or a line of the table, key: this bot in this round, i: which verse, lv: how hard, given: the chapter is told, chs: the chapters on
   the shelf, count(ch), words: how many it has to read, tag: "k" Korean, all: every place that is right, alike(ch): verses that sound like it, the nearest first, end: ms when the candle is out, or 0 } */
function answer(k, o){
  var L = typeof o.who === "string" ? LEVEL[o.who] || LEVEL.medium : o.who, day = 1 + FORM * bell(dice(o.key)), r = dice(o.key + "|" + o.i + "|" + k), hard = o.lv === "tough" ? HARDWAY : 1;
  var knows = function(p){ return Math.max(.03, Math.min(.97, p * day * hard)); }, think = function(s, sure){ return 1000 * s * (sure ? 1 : 1.35) * Math.exp(SPREAD * bell(r)); };
  var ms = 1000 * o.words * (.75 + .25 * r()) / (o.tag === "k" ? L.ko : L.w) + 600, ch = chOf(k), end = function(v){ ms = Math.round(ms); return o.end && ms >= o.end ? { v: "!", ms: o.end } : { v: v, ms: ms }; };
  var ok = function(p){ return o.all.indexOf(p) >= 0; }, alike = o.alike ? o.alike() : [];
  if (!o.given){
    var c = r() < knows(L.ch), gives = r() < L.pass; ms += think(L.c, c) + TAP;
    if (!c && gives) return end("-");
    if (!c){
      var near = alike.map(chOf).filter(function(x){ return x !== ch && o.chs.indexOf(x) >= 0; }), n = near.length && r() < .35 ? near[0] : beside(ch, o.chs, r), luck = r() < 1 / o.chs.length;
      if (n && !luck && !o.all.some(function(p){ return chOf(p) === n; })) return end(String(n));
    }
  }
  var one = o.chs.length === 1 ? ONE : 0, sure = r() < knows(Math.min(.95, L.v + one * (1 - L.v))), stop = r() < L.pass; ms += think(L.n, sure) + TAP;
  if (sure) return end(k + "+");
  if (stop) return end("-");
  var l = []; for (var i = 1; i <= o.count(ch); i++) l.push(i);
  var same = alike.filter(function(p){ return chOf(p) === ch; }), v = same.length && r() < .35 ? vOf(same[0]) : beside(vOf(k), l, r), p = ch + ":" + (v || vOf(k));
  return end(p + (ok(p) ? "+" : ""));
}
function make(players, level, rand){
  var r = rand || Math.random, l = Object.keys(players).map(function(id){ return players[id]; }), used = l.map(function(p){ return String(p.name || "").trim().toLowerCase(); }), free = NAMES.filter(function(n){ return used.indexOf(n.toLowerCase()) < 0; });
  if (!free.length || LEVELS.indexOf(level) < 0) return null;
  var faces = AVATARS.map(function(a){ return a.id; }), left = faces.filter(function(f){ return !l.some(function(p){ return p.avatarId === f; }); }); if (!left.length) left = faces;
  var face = left[Math.floor(r() * left.length)];
  return { name: free[Math.floor(r() * free.length)], avatarId: face, isHost: false, online: true, isBot: true, difficulty: level, look: TPShellsCore.botLook(players, face) };
}
var out = { LEVELS: LEVELS, LEVEL: LEVEL, PEOPLE: PEOPLE, NAMES: NAMES, dice: dice, answer: answer, make: make };
if (typeof window === "undefined"){ if (typeof module !== "undefined") module.exports = out; return; }
window.TPWhereBots = out;
})();
