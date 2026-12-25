/* stamp-titles.js — v2.304.0 · the badge everybody gets after a round of Stamp the Word
   ─────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "also after each round they should receive the little badges",
   as in Fast & Victorious. Every seat gets one, the best that fits how this round went for
   that player, and there is something kind for each of them, also for a round with no word
   stamped. The same badge doesn't come twice running while another one fits. They belong to
   the evening, with names and drawings of their own (badges/str_*.svg, tools/build-badges.js).
   Three of them are achievements too (v2.356.0, COUNTS), kept on the profile the first time
   a round fits them, also when a better badge landed that time: every verse without a skip,
   more words than the round before, a hundred words together in a team match. The rule is one
   and the same. Not those for being first, and not those that say what an achievement of
   Stamp the Word already says (no slip, words in a row, words won back).
   In a team match nobody is singled out ("Let's not highlight star players", "we are one"):
   everybody in the room gets the same badge, for what they did together.
   What a round was is told by the seat itself: stF = "slips.skipped.run.won": words missed
   or hinted, verses skipped, the longest run of right words, words won back. The points are
   added up on one page, which writes everybody's badge beside them (stBadges), so every
   screen shows the same ones. No Firebase change. Landing: round-badges.js.
   Checked by tests/check-v23040.js. */
(function(root){
"use strict";
var KO = .6;                         // a Korean verse has fewer, longer words (see TONGUE_RUN_KO)
var RUN = 15, SLIPS = 4, CLEAN = 8, FIRSTS = 2, STAY = 3, MANY = 100, VERSES = 3, MORE = 5;
var LIST = ["clean", "sealed", "swift", "steps", "found", "strong", "whole", "again", "lamp", "deep", "kept", "listen", "voice", "stones", "cord"];
var COUNTS = ["sealed", "strong", "stones"];   // achievements too: st_sealed, st_strong, st_stones
function facts(p){
  var a = String((p && p.stF) || "").split(".").map(Number);
  // known: a page from before v2.304.0 doesn't tell, so nothing is said of its round being faultless
  return { slips: a[0] || 0, skips: a[1] || 0, run: a[2] || 0, won: a[3] || 0, known: !!(p && p.stF) };
}
function word(f){ return [f.slips, f.skips, f.run, f.won].map(function(n){ return Math.max(0, Math.min(9999, Math.round(n) || 0)); }).join("."); }
/* o: { players, verses: how many the round had, claims: { verse: { by } }, ko, matchRound,
        share: { id: words stamped of the last round }, was: { id: badge }, teams } */
function seats(o){
  return Object.keys(o.players || {}).map(function(id){ var p = o.players[id] || {}; return { id: id, f: facts(p), words: p.stWords || 0, verses: Math.max(0, p.stVerse || 0), out: !!p.heldOut, bot: !!p.isBot }; });
}
function need(o, n){ return Math.max(2, Math.round(n * (o.ko ? KO : 1))); }
/* What the room did together, the best first. The words are people's: a computer player adds none. */
function together(o, rows){
  var played = rows.filter(function(r){ return !r.out; }), sum = played.reduce(function(n, r){ return n + (r.bot ? 0 : r.words); }, 0), l = [];
  if (played.length > 1 && played.every(function(r){ return r.words > 0; })) l.push("voice");
  if (sum >= need(o, MANY) && played.filter(function(r){ return !r.bot && r.words > 0; }).length > 1) l.push("stones");
  l.push("cord");
  return l;
}
/* What one player's round was, the best first. */
function own(o, rows, r){
  if (!r.words) return ["listen"];
  var l = [], f = r.f, last = (o.share || {})[r.id], firsts = {}, most = 0;
  Object.keys(o.claims || {}).forEach(function(v){ var by = (o.claims[v] || {}).by; if (by) firsts[by] = (firsts[by] || 0) + 1; });
  rows.forEach(function(x){ most = Math.max(most, firsts[x.id] || 0); });
  if (f.known && !f.slips && !f.skips && r.words >= need(o, CLEAN)) l.push("clean");
  if (o.verses >= VERSES && r.verses >= o.verses && f.known && !f.skips) l.push("sealed");
  if (rows.filter(function(x){ return x.words > 0; }).length > 1 && most >= FIRSTS && firsts[r.id] === most) l.push("swift");
  if (f.won > 0) l.push("found");
  if (f.run >= need(o, RUN)) l.push("steps");
  if (typeof last === "number" && last > 0 && r.words >= last + need(o, MORE)) l.push("strong");
  if (f.known && !f.skips && r.verses >= 2) l.push("whole");
  if (f.slips >= SLIPS) l.push("again");
  if ((o.matchRound || 1) >= STAY) l.push("lamp");
  if ((o.matchRound || 1) === 1) l.push("deep");
  l.push("kept");
  return l;
}
function give(o){
  var rows = seats(o), out = {}, all = o.teams ? together(o, rows) : null;
  var pick = function(id, fits){ var was = (o.was || {})[id], other = fits.filter(function(k){ return k !== was; }); return (other.length ? other : fits)[0]; };
  var same = all && rows.length ? pick(rows[0].id, all) : "";
  rows.forEach(function(r){ out[r.id] = same || pick(r.id, own(o, rows, r)); });
  return out;
}
/* The achievements in one player's round: every badge of COUNTS it fits, whichever one landed. */
function counts(o, id){
  var rows = seats(o), r = rows.filter(function(x){ return x.id === id; })[0];
  if (!r || !r.words || r.out) return [];
  var fits = own(o, rows, r).concat(o.teams ? together(o, rows) : []);
  return COUNTS.filter(function(k){ return fits.indexOf(k) >= 0; }).map(function(k){ return "st_" + k; });
}
root.TPStampTitles = { LIST: LIST, COUNTS: COUNTS, facts: facts, word: word, give: give, counts: counts,
  def: function(key){ return LIST.indexOf(key) >= 0 ? { key: key, art: "str_" + key } : null; },
  text: function(key){ return RRG.t("st.b." + key); } };
})(typeof window !== "undefined" ? window : module.exports);
