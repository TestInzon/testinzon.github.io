/* fresh.js — v2.200.0 · the fresh start before Live
   ─────────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "before we do go live, let's ensure to reset
   everyone's achievements", and the saved progress behind them.
   SWITCHED OFF until that is done: it acts only for an account that holds
   users/<uid>/freshStart (the moment of the reset, server time in ms).
   No account has one yet, and one made after the reset never gets one.

   The reset clears the accounts in one go. This file keeps the past from
   coming back out of a browser: Origin's chapters, words not yet sent,
   personal bests, a half-played passage. The first time a browser meets the
   moment, what it kept from before goes, whoever's it is. Whatever carries a
   later time stays, so nothing earned after the reset is ever cleared. What
   a guest made stays too, unless an account takes it over (Origin's chapters).
   A page that stands open hears of it at once (hear), and lets go of what
   it holds in memory.

     TPFresh.check(db, uid)      before a page uses its copies; a promise
     TPFresh.hear(uid, value)    the account's freshStart, listened to
     TPFresh.old(time)           is this from before the reset?
     TPFresh.moment()            when that was, server time; 0: never     */
(function(){
  "use strict";
  var MET_KEY = "tp_fresh", WAIT_MS = 6000;
  var FIRSTS = ["worldGuideMet", "worldPostieMet", "worldCoachMet", "worldRaceMet", "worldFolkMet", "worldSongsMet", "worldLyleMet"];      // whom one has spoken to for the first time: the book quokka (guide.js), the postie (jobs.js), Coach Hup (met.js). The reset script has the same names
  var known = {}, offset = 0, at = 0, timed = false;

  function moment(v){ return typeof v === "number" && isFinite(v) && v > 0 ? v : 0; }
  // Times on this device's things are by its own clock: so is the comparison.
  function old(t){ return !!at && !(moment(t) >= at - offset); }
  function read(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }
  function write(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  function each(prefix, f){
    var ks = [];
    try { for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if (k && k.indexOf(prefix) === 0) ks.push(k); } } catch(e){}
    ks.forEach(f);
  }
  function drop(k){ try { localStorage.removeItem(k); } catch(e){} }

  // Origin's place: the chapters' blanks and reveals go, the reading settings stay.
  function origin(k){
    var d = read(k), cut = false;
    if (!d || typeof d !== "object") return;
    ["states", "chapters"].forEach(function(f){ if (d[f]){ delete d[f]; cut = true; } });
    Object.keys(d.s || {}).forEach(function(tk){
      Object.keys(d.s[tk] || {}).forEach(function(c){ if (old((d.s[tk][c] || {}).a)){ delete d.s[tk][c]; cut = true; } });
    });
    if (cut) write(k, d);
  }
  function clean(){
    origin("thirteenPages"); origin("heavenlyExamBuddy");
    each("tpWordsPending", function(k){ var o = read(k); if (o && typeof o.owner === "string" && o.owner !== "guest" && old(o.at)) drop(k); });
    each("tpWordsRevealed:", function(k){ if (k !== "tpWordsRevealed:guest") drop(k); });
    each("tp_pb|", function(k){ if (old((read(k) || {}).at)) drop(k); });
    each("tp_ghosts", function(k){ var m = read(k) || {}, cut = false; Object.keys(m).forEach(function(g){ Object.keys(m[g] || {}).forEach(function(v){ if (k !== "tp_ghosts_guest" && old((m[g][v] || {}).at)){ delete m[g][v]; cut = true; } }); }); if (cut) write(k, m); });   // the runs one races against (ghost.js); a guest's old ones stay behind when they sign up
    var half = read("stWholeKeep"); if (half && half.o && old(half.at)) drop("stWholeKeep");
    each("rrgAccountCache", function(k){ var c = read(k); if (c && c.stats && old(c.savedAt)){ c.stats = null; write(k, c); } });
    each("tp_kept|", drop);   // rounds still on their way (app-common.js)
    each("tp_house|", drop); drop("tp_house_pic");   // shells, and what they got (shells.js)
    var gh = read("tp_house_guest"); if (gh && !(gh.born && !old(gh.born))) drop("tp_house_guest");   // a guest's shells would go along into a new account
    each("rrgAccountCache", function(k){ var c = read(k), l = c && c.profile && c.profile.look; if (c && c.profile && (c.profile.home || c.profile.waves || c.profile.jobs || c.profile.cheers)){ delete c.profile.home; delete c.profile.waves; delete c.profile.jobs; delete c.profile.cheers; write(k, c); } if (l && (l.col || l.ride || l.paint || l.acc || l.off || l.skin)){ delete l.col; delete l.ride; delete l.paint; delete l.acc; delete l.off; delete l.skin; write(k, c); } });   // the eye colour stays, like the name
    // The village and the world: a page or a watering still on its way, verses that wait, pearls found, merchants met, jobs under way (jobs.js, world-verse.js,
    // tree-net.js, verse-quest.js, reef.js, verse-source.js). By account; what a guest found stays with the guest, like their chapters
    ["tp_world_due|", "tp_world_met|", "tp_world_rv|", "tp_tree_due|", "tp_field_due|", "tp_quest|", "tp_reef|", "tp_bottles|", "tp_verses_plan|", "tp_jobs|"].forEach(function(k){ each(k, function(q){ if (q !== k + "guest" && q !== k) drop(q); }); });
    var spot = read("tp_sq_at"); if (spot && old(spot.t)) drop("tp_sq_at");   // where one stood in 13 Overworld (TPSpot in leave-seat.js): everybody begins in Village Square
    each("tp_circuit_", function(k){ if (k !== "tp_circuit_race") drop(k); });   // the circuit's best laps and the verses driven (circuit.js lays the device's and the account's together, so a copy left here would bring them back; a guest's goes too, it joins whoever signs in). How one likes to race stays
    drop("tp_skip_best");   // the stone skipped furthest (world-finds.js)
    drop("tp_today");   // the verses card as Home drew it the last time (review.js)
    drop("tp_owed");   // a choice still on its way is from before, too (leave-seat.js)
    FIRSTS.forEach(function(k){ drop("tp_acct_" + k); });   // everybody meets the village's people anew; a copy left here would be written back to the account (rrgPrefAdopt)
    ["tp_folk_did", "tp_coach", "tp_race_how", "tp_race_alone"].forEach(drop);   // what goes with those first meetings on this device: tips the villagers left out (folk.js), the guide's word about Coach Hup (coach.js), the race's first hints (circuit-race.js)
    drop("tp_acct_backdrop");   // the 3D backgrounds are locked again, and their news comes anew (backdrop.js)
    try { localStorage.setItem(MET_KEY, String(at)); } catch(e){}
  }
  function met(){ try { return Number(localStorage.getItem(MET_KEY)) || 0; } catch(e){ return 0; } }

  window.TPFresh = {
    // Resolves to the moment if something had to be cleaned here, else 0.
    check: function(db, uid){
      if (!timed){ timed = true; try { db.ref(".info/serverTimeOffset").on("value", function(s){ offset = Number(s.val()) || 0; }); } catch(e){} }
      var asked, late = false;
      try { asked = db.ref("users/" + uid + "/freshStart").once("value"); } catch(e){ return Promise.resolve(0); }
      asked = asked.then(function(s){
        if (late) return 0;   // the page went on without the answer: hear() has it now
        var t = known[uid] = moment(s.val());
        if (!t) return 0;
        at = t;
        if (met() === t) return 0;
        clean();
        return t;
      }).catch(function(){ return 0; });
      return Promise.race([asked, new Promise(function(r){ setTimeout(function(){ late = true; r(0); }, WAIT_MS); })]);
    },
    // True when the reset has just happened under this page.
    hear: function(uid, value){
      var t = moment(value);
      if (!t || known[uid] === t) return false;
      var news = known[uid] === 0 || met() !== t;
      known[uid] = t; at = t;
      if (news){ clean(); if (window.TPSpot && TPSpot.rest) TPSpot.rest(); }   // this page is drawn anew in a moment: where one stands until then is no spot to come back to
      return news;
    },
    old: old, clean: clean, moment: function(){ return at; }   // 0 while there was none
  };
})();
