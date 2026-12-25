/* stamp-titles.js — v2.304.0 · the badge everybody gets after a round of Stamp the Word
   ─────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "also after each round they should receive the little badges",
   as in Fast & Victorious. Every seat gets one, the best that fits how this round went for
   that player, and there is something kind for each of them, also for a round with no word
   stamped. The same badge doesn't come twice running while another one fits. They belong to
   the evening; none of them is an achievement, so their names and drawings are their own
   (badges/str_*.svg, tools/build-badges.js).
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
var RUN = 15, SLIPS = 4, CLEAN = 8, FIRSTS = 2, STAY = 3, MANY = 100;
var LIST = ["clean", "sealed", "swift", "steps", "found", "strong", "whole", "again", "lamp", "deep", "kept", "listen", "voice", "stones", "cord"];
function facts(p){
  var a = String((p && p.stF) || "").split(".").map(Number);
  // known: a page from before v2.304.0 doesn't tell, so nothing is said of its round being faultless
  return { slips: a[0] || 0, skips: a[1] || 0, run: a[2] || 0, won: a[3] || 0, known: !!(p && p.stF) };
}
function word(f){ return [f.slips, f.skips, f.run, f.won].map(function(n){ return Math.max(0, Math.min(9999, Math.round(n) || 0)); }).join("."); }
/* o: { players, verses: how many the round had, claims: { verse: { by } }, ko, matchRound,
        share: { id: words stamped of the last round }, was: { id: badge }, teams } */
function give(o){
  var ids = Object.keys(o.players || {}), out = {}, need = function(n){ return Math.max(2, Math.round(n * (o.ko ? KO : 1))); };
  var rows = ids.map(function(id){ var p = o.players[id] || {}; return { id: id, f: facts(p), words: p.stWords || 0, verses: Math.max(0, p.stVerse || 0), out: !!p.heldOut }; });
  var pick = function(id, fits){ var was = (o.was || {})[id], other = fits.filter(function(k){ return k !== was; }); return (other.length ? other : fits)[0]; };
  if (o.teams){
    var played = rows.filter(function(r){ return !r.out; }), sum = played.reduce(function(n, r){ return n + r.words; }, 0), fits = [];
    if (played.length > 1 && played.every(function(r){ return r.words > 0; })) fits.push("voice");
    if (sum >= need(MANY)) fits.push("stones");
    fits.push("cord");
    var same = pick(ids[0], fits);
    ids.forEach(function(id){ out[id] = same; });
    return out;
  }
  var firsts = {}, most = 0, two = rows.filter(function(r){ return r.words > 0; }).length > 1;
  Object.keys(o.claims || {}).forEach(function(v){ var by = (o.claims[v] || {}).by; if (by) firsts[by] = (firsts[by] || 0) + 1; });
  ids.forEach(function(id){ most = Math.max(most, firsts[id] || 0); });
  rows.forEach(function(r){
    var l = [], f = r.f, last = (o.share || {})[r.id];
    if (r.words > 0){
      if (f.known && !f.slips && !f.skips && r.words >= need(CLEAN)) l.push("clean");
      if (o.verses > 0 && r.verses >= o.verses && f.known && !f.skips) l.push("sealed");
      if (two && most >= FIRSTS && firsts[r.id] === most) l.push("swift");
      if (f.won > 0) l.push("found");
      if (f.run >= need(RUN)) l.push("steps");
      if (typeof last === "number" && last > 0 && r.words > last) l.push("strong");
      if (f.known && !f.skips && r.verses >= 2) l.push("whole");
      if (f.slips >= SLIPS) l.push("again");
      if ((o.matchRound || 1) >= STAY) l.push("lamp");
      if ((o.matchRound || 1) === 1) l.push("deep");
      l.push("kept");
    } else l.push("listen");
    out[r.id] = pick(r.id, l);
  });
  return out;
}
root.TPStampTitles = { LIST: LIST, facts: facts, word: word, give: give,
  def: function(key){ return LIST.indexOf(key) >= 0 ? { key: key, art: "str_" + key } : null; },
  text: function(key){ return RRG.t("st.b." + key); } };
})(typeof window !== "undefined" ? window : module.exports);
