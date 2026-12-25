/* fair.js — v2.129.0 · a score nobody could have earned never counts.
   ─────────────────────────────────────────────────────────────────
   People in a room write their own result into it, so somebody who knows
   how to can write any number they like. There is no server to ask, but every
   other page in the room can work it out: this runs on the room as it
   arrives, before a page shows it or hands out points for it.
   · Fast & Victorious: the words a player typed travel with their result. Each
     page marks them itself, and a claim above that becomes the real mark. A
     time too short to type them in becomes the time the result arrived.
   · Stamp the Word: points can't pass what the words and verses stamped so
     far are worth at best, and words can't come faster than fingers.
   Only a claim that is too good is changed, never one that is too low, and
   nobody is accused: the board just shows what was earned.
   It can't see the difference between typing the passage and pasting it, or a
   made-up number that is still possible. The limits are far past the fastest
   people (see tests/check-v21290.js), so nobody honest meets them. */
(function(root){
  "use strict";
  var WORD_MS = 200;      /* typing: 300 words a minute, well past an average 24 to 40 */
  var STAMP_MS = 100;     /* stamping: ten words a second */
  var SLACK_MS = 3000;    /* clocks in a room can differ a little */
  var ROOM_TO_ALIGN = 3e6;   /* passage words × typed words: beyond it a phone would stall */
  var seen = {};          /* what was typed is marked once, not at every change in the room */

  function ok(v, max){ return typeof v === "number" && v <= max; }
  /* The most words that can be right, whatever their order: for passages too long to line up. */
  function atMost(tokens, said){
    var have = {}, n = 0;
    said.forEach(function(t){ have["$" + t.norm] = (have["$" + t.norm] || 0) + 1; });
    tokens.forEach(function(t){ if (have["$" + t.norm] > 0){ have["$" + t.norm]--; n++; } });
    return n;
  }
  /* o: { key, tokens, tokenise, grade, bestRun } */
  function answers(room, o){
    var subs = room && room.submissions, total = o.tokens.length;
    if (!subs || !total) return room;
    Object.keys(subs).forEach(function(id){
      var s = subs[id]; if (!s || typeof s !== "object") return;
      var text = typeof s.transcript === "string" ? s.transcript : "", key = o.key + "\n" + text, real = seen[id];
      if (!real || real.key !== key){
        var said = o.tokenise(text);
        real = seen[id] = { key: key, words: said.length };
        if (said.length * total <= ROOM_TO_ALIGN){ real.g = o.grade(o.tokens, said, "type"); real.run = o.bestRun(real.g.marks); real.correct = real.g.correct; }
        else real.correct = real.run = atMost(o.tokens, said);
      }
      var pct = Math.round(100 * real.correct / total);
      if (!ok(s.pct, pct) || !ok(s.correct, real.correct)){
        s.pct = pct; s.correct = real.correct; s.total = total;
        if (real.g){ s.misspelt = real.g.misspelt; s.wrong = real.g.wrong; s.missed = real.g.missed; }
      }
      if (real.g && !((s.correct || 0) + (s.wrong || 0) <= real.g.correct + real.g.wrong)) s.wrong = Math.max(0, real.g.correct + real.g.wrong - s.correct);
      if (s.bestRun !== undefined && !ok(s.bestRun, real.run)) s.bestRun = real.run;
      var least = real.words * WORD_MS;
      if (!(s.durationMs >= least)) s.durationMs = Math.max(least, (s.submittedAt - room.startedAt) || 0);
    });
    return room;
  }
  /* o: { points: fn(run) for one word, verse: most a finished verse can add, now: the room's clock } */
  function stamps(room, o){
    var sr = room && room.stampRound, masks = sr && sr.masks;
    if (!masks || room.status !== "playing") return room;
    var all = masks.reduce(function(n, m){ return n + (m ? m.length : 0); }, 0), verses = masks.length;
    var fast = typeof o.now === "number" && typeof room.startedAt === "number" ? Math.max(0, Math.floor((o.now - room.startedAt + SLACK_MS) / STAMP_MS)) : Infinity;
    /* v2.138.0: the last round starts with a player's own missed words; nobody
       can have missed more than the rounds before had (twice this one's, since
       rounds differ in length). */
    var before = 2 * all * Math.max(0, (room.matchRound || 1) - 1);
    Object.keys(room.players || {}).forEach(function(id){
      var p = room.players[id]; if (!p || typeof p !== "object") return;
      if (p.stBackW !== undefined && !(p.stBackW >= 0 && ok(p.stBackW, before))) p.stBackW = 0;
      var total = Math.min(all + (p.stBackW || 0), fast);
      if (p.stWords !== undefined && !ok(p.stWords, total)) p.stWords = total;
      if (p.stRound === undefined) return;
      var best = 0, done = Math.min(verses, Math.max(0, p.stVerse || 0));
      for (var i = 1; i <= (p.stWords || 0); i++) best += o.points(i);
      best += done * o.verse;
      if (!ok(p.stRound, best)) p.stRound = best;
    });
    return room;
  }
  root.TPFair = { answers: answers, stamps: stamps };
})(typeof window !== "undefined" ? window : module.exports);
