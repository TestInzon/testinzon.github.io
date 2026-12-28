/* stamp-words.js — v2.98.0 · what Stamp the Word remembers for a
   signed-in player: personal bests, and the words they missed.
   ─────────────────────────────────────────────────────
   The owner, 24 Dec 2026: "Build all concurrently if it doesn't break the
   other operations" (save results, missed words into reviews).

   Store: users/<uid>/stats/stamp, the player's own owner-only stats:
   { matches, wins, words, run, last, at,
     best: { "<setup>": points },
     miss: { "<ch:v>": { w: "3,7", tr, t } },
     back, d, dn, ch }
   · best is kept per setup (rounds, length, hide %; alone or in a room),
     since 10 long rounds always outscore 1 short one. "-b1" at its end is
     from when the word bank could be off: those bests go on.
   · miss holds the places (word numbers in that translation) missed. Stamping
     a word right clears it. At most SW_MAX verses, the oldest dropping first.
   · v2.145.0, for the achievements: back = missed words won back, dn = days with
     a whole verse stamped (d = the last one, as a day number), ch = the
     chapters with a whole verse stamped, one bit each (bit 0 = chapter 1).
   · last is the round saved last, so a refresh, or the same account in
     two tabs, never counts a round twice.
   A missed verse that is ALREADY in the player's reviews comes back
   tomorrow if it wasn't due sooner. Its box, its pass or miss record and
   the memorised count are not touched: only a review decides those. A
   verse that isn't memorised is never added to reviews (a record there
   counts it as memorised); it waits on the reviews page to be practised.
   Nothing is saved for a guest. */
(function(){
"use strict";
//__SW_PURE_START__
var SW_MAX = 60;
var SW_DAY_MS = 86400000;
// A whole passage (v2.114.0) is measured against the same passage only:
// its points grow with its length.
function swSetupKey(s, inRoom, p){
  if (s.whole) return (inRoom ? "m" : "s") + "-w" + [p.ver, p.chapter, p.from, p.endChapter || p.chapter, p.to].join("_") + "-h" + s.hidePct + "-b1";
  return (inRoom ? "m" : "s") + "-r" + s.roundsTotal + "-s" + s.roundLenSec + "-h" + s.hidePct + "-b1";
}
// The same local day number the reviews use (review.js rvDay).
function swDay(ms){ return Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / SW_DAY_MS); }
function swList(w){ return String(w === undefined || w === null ? "" : w).split(",").filter(function(x){ return /^\d+$/.test(x); }).map(Number); }
// One round (and, on a match's last round, the match) added to the
// store. Returns null when that round is already in it.
// round: { key, now, tr, words, run, verses: [{ k, miss: [], clean: [] }],
//          (full: every blank of the verse stamped, none skipped)
//          match: null | { setup, points, won },
//          redo: null | { words, match }: this round again (v2.239.0), with what
//          its last try saved; that is replaced, not added to }
function swMerge(cur, round){
  var s = JSON.parse(JSON.stringify(cur && typeof cur === "object" ? cur : {}));
  if (s.last === round.key || String(s.lk || "").split(",").indexOf(round.key) >= 0) return null;
  var out = { fixed: 0, prev: null };
  s.last = round.key; s.at = Math.max(s.at || 0, round.now);
  s.lk = [round.key].concat(String(s.lk || "").split(",").filter(Boolean)).slice(0, 12).join(",");   // the rounds before it: one that comes late (RRG.kept) is not counted twice
  s.words = Math.max(0, (s.words || 0) - (round.redo ? round.redo.words || 0 : 0)) + (round.words || 0);
  s.run = Math.max(s.run || 0, round.run || 0);
  s.miss = s.miss && typeof s.miss === "object" ? s.miss : {};
  (round.verses || []).forEach(function(v){
    var had = s.miss[v.k] && s.miss[v.k].tr === round.tr ? swList(s.miss[v.k].w) : [];
    var kept = had.filter(function(i){ return v.clean.indexOf(i) < 0 || v.miss.indexOf(i) >= 0; });
    out.fixed += had.length - kept.length;
    v.miss.forEach(function(i){ if (kept.indexOf(i) < 0) kept.push(i); });
    if (kept.length) s.miss[v.k] = { w: kept.sort(function(a, b){ return a - b; }).join(","), tr: round.tr, t: v.miss.length || !s.miss[v.k] ? round.now : (s.miss[v.k].t || round.now) };
    else if (had.length) delete s.miss[v.k];
  });
  if (out.fixed && !round.redo) s.back = (s.back || 0) + out.fixed;
  var full = (round.verses || []).filter(function(v){ return v.full; });
  if (full.length){
    if (swDay(round.now) > (s.d || 0)){ s.d = swDay(round.now); s.dn = (s.dn || 0) + 1; }
    full.forEach(function(v){ var c = parseInt(v.k, 10); if (c >= 1 && c <= SW_BOOK) s.ch = (s.ch || 0) | (1 << (c - 1)); });
  }
  var keys = Object.keys(s.miss).sort(function(a, b){ return (s.miss[b].t || 0) - (s.miss[a].t || 0); });
  keys.slice(SW_MAX).forEach(function(k){ delete s.miss[k]; });
  if (round.match){
    if (!(round.redo && round.redo.match)) s.matches = (s.matches || 0) + 1;
    if (round.match.won) s.wins = (s.wins || 0) + 1;
    s.best = s.best && typeof s.best === "object" ? s.best : {};
    out.prev = typeof s.best[round.match.setup] === "number" ? s.best[round.match.setup] : null;
    s.best[round.match.setup] = Math.max(out.prev || 0, round.match.points);
  }
  out.store = s;
  return out;
}
// v2.145.0: the achievements a player's whole record earns.
var SW_BACK = 25, SW_DAYS = 7, SW_BOOK = 22;
function swEarns(s){
  var out = [];
  if (!s) return out;
  if (s.ch === Math.pow(2, SW_BOOK) - 1) out.push("st_book");
  if ((s.dn || 0) >= SW_DAYS) out.push("st_days");
  if ((s.back || 0) >= SW_BACK) out.push("st_back");
  return out;
}
// A missed verse's review: tomorrow at the latest. undefined = leave it.
function swReviewSooner(rec, today){
  if (!rec || typeof rec !== "object" || typeof rec.d !== "number" || rec.d <= today + 1) return undefined;
  rec.d = today + 1;
  return rec;
}
// The places to hide first in a verse: the ones missed before.
function swMissedIn(store, k, tr){
  var m = store && store.miss && store.miss[k];
  return m && m.tr === tr ? swList(m.w) : [];
}
// Missed verses, newest first: [{ k, tr, w: [places] }].
function swVerses(store){
  var miss = (store && store.miss) || {};
  return Object.keys(miss).filter(function(k){ return /^\d{1,2}:\d{1,3}$/.test(k) && miss[k] && swList(miss[k].w).length; })
    .sort(function(a, b){ return (miss[b].t || 0) - (miss[a].t || 0); })
    .map(function(k){ return { k: k, tr: miss[k].tr, w: swList(miss[k].w) }; });
}
//__SW_PURE_END__
if (typeof window === "undefined"){
  if (typeof module !== "undefined") module.exports = { merge: swMerge, sooner: swReviewSooner, setupKey: swSetupKey, day: swDay, missedIn: swMissedIn, verses: swVerses, earns: swEarns, MAX: SW_MAX };
  return;
}
function swUser(){ return typeof RRG !== "undefined" && RRG && RRG.user && RRG.available && RRG._db ? RRG.user : null; }
var PRACTICE_KEY = "tpStampPractice";
window.TPStampWords = {
  setupKey: swSetupKey, missedIn: swMissedIn, verses: swVerses,
  store: function(){ return swUser() && RRG.stats && RRG.stats.stamp || null; },
  // Never rejects. Resolves { fixed, prev, sooner: [keys], earns: [ids] }, or null when
  // nothing was saved (a guest, no connection, already saved).
  save: function(round){
    var u = swUser();
    if (!u) return Promise.resolve(null);
    if (RRG.kept) RRG.kept.keep(u.uid, "stamp", "stamp|" + round.key, round);   // until the account has it (app-common.js)
    return this.send(u.uid, round);
  },
  send: function(uid, round){
    var res = null, done = function(){ if (RRG.kept) RRG.kept.done(uid, "stamp|" + round.key); };
    try {
      var base = RRG._db.ref("users/" + uid + "/stats");
      return base.child("stamp").transaction(function(cur){
        res = swMerge(cur, round);
        return res ? res.store : undefined;
      }).then(function(t){
        done();
        if (!t || !t.committed || !res) return null;
        var today = swDay(round.now), sooner = [];
        return Promise.all(round.verses.filter(function(v){ return v.miss.length; }).map(function(v){
          var ref = base.child("review/" + v.k);
          // Read first: a transaction starts from an empty guess, and a
          // verse with no record must stay without one.
          return ref.once("value").then(function(snap){
            if (swReviewSooner(snap.val(), today) === undefined) return;
            return ref.transaction(function(cur){ return cur === null ? null : swReviewSooner(cur, today); })
              .then(function(r){ if (r && r.committed && r.snapshot.val()) sooner.push(v.k); });
          }).catch(function(){});
        })).then(function(){ return { fixed: res.fixed, prev: res.prev, sooner: sooner, earns: swEarns(res.store) }; });
      }).catch(function(e){ if (/permission/i.test((e && (e.code || e.message)) || "")) done(); else if (RRG.kept) RRG.kept.later("stamp|" + round.key); return null; });
    } catch(e){ return Promise.resolve(null); }
  },
  // The reviews page hands the missed verses over once, for a solo round, with the way back to it (way-back.js).
  practise: function(tr, keys){
    try { window.sessionStorage.setItem(PRACTICE_KEY, JSON.stringify({ tr: tr, keys: keys })); } catch(e){}
    TPBack.to("stamp.html", keys);
  },
  takePractice: function(){
    try {
      var raw = window.sessionStorage.getItem(PRACTICE_KEY);
      window.sessionStorage.removeItem(PRACTICE_KEY);
      var d = JSON.parse(raw || "null");
      return d && d.tr && Array.isArray(d.keys) && d.keys.length ? d : null;
    } catch(e){ return null; }
  }
};
if (typeof RRG !== "undefined" && RRG && RRG.kept) RRG.kept.kind("stamp", function(uid, round){ return window.TPStampWords.send(uid, round); });
})();
