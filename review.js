/* review.js — v2.52.0 · spaced review for memorised verses
   ─────────────────────────────────────────────────────
   The owner, 23 Dec 2026: a verse counts as memorised only while it stays
   strong in review, and fades back to "needs review" if it is missed.
   Then "do as you suggest" to the two choices:
   · a review PASSES when every word is there and in order; small
     misspellings (the game's orange marks) are allowed, extra words
     are ignored (the same as the game's 100%);
   · guests keep their reviews on their own device between visits
     (localStorage "rrgGuestReview"), replacing the 16 Dec one-session
     rule for reviews only.

   The schedule (a simple Leitner box system):
   · A newly memorised verse enters box 1 and is due the next day.
   · A pass moves it up one box; the next review comes after
     1, 3, 7, 14 or 30 days for boxes 1–5, and box 5 repeats every
     30 days. So: 1 → 3 → 7 → 14 → 30 → 30 …
   · A miss marks it "needs review" (not counted as memorised), puts
     it back in box 1 and brings it back the next day. Its next pass
     makes it memorised again and moves it on to the 3-day gap.
   · v2.626.0, nearly (rvNearly): a slip or two in a long verse. The verse
     keeps its box and comes back after the same days once more, 2 in
     box 1 and 14 in box 5: later than a miss, sooner than a pass.
     (Anki's "Hard" does the same: about the same gap again.)
   · v2.626.0, ten at a time (rvPortion): a sitting is ten verses and has
     an end; what else is due can wait. Three more join if that empties
     the pile. With more waiting, half are verses missed last time, the
     newest first, so a few are worked at until they hold; the other
     half are the oldest, so none is left behind.
   · v2.626.0: what was missed comes once more at the end of the sitting.
     That helps the learner (successive relearning) and changes nothing
     in the record: the first try, made after days, says what is known.
   · Being late never fades a verse: an overdue verse simply waits.
   · Verses that join in one go (the first visit after this ships,
     or a big passage) are spread at 10 a day from tomorrow, in Bible
     order, so nobody opens Home to 100 reviews. Since v2.616.0 a verse
     joins as it is learned (reviewJoin in app-common.js); here only
     what was learned before that.

   Days are this device's LOCAL calendar days (a day number counted
   from 1 Jan 1970 local time), so "tomorrow" means after midnight
   where the player is.

   Record per verse ("chapter:verse"): { b: box 1–5, d: due day,
   n: true while it needs review, l: misses so far, t: last review ms,
   h: how the last ones went (rvLogStr) }.
   Store: { v: 1, r: { "<ch:v>": record } }.

   Signed-in players (v2.55.0, the owner's "yes", 23 Dec 2026): their
   reviews live in Firebase at users/<uid>/stats/review/<ch:v>, the
   player's own owner-only stats. Data is only ADDED there: memorised
   verses (stats.versesMemorised) are read, never changed; a verse
   joins with one update() of new children; a review writes its one
   verse's record in a transaction. Nothing else in the account is
   written, and guest reviews on the device are never merged into an
   account (the v2.48.0 rule: guest progress stays separate).

   The grader between the PURE markers is a byte-for-byte copy of
   Fast & Victorious's (tests/check-v2520.js keeps the two identical),
   so a review marks words exactly the way the game does. */
(function(){
"use strict";
var RV_CLOUD = true;
//__PURE_START__
function normWord(w){
  return w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}
function tokeniseWords(text){
  // v2.5.18 (the owner, 17 Dec 2026 — standing rule): a word counts as
  // correct as long as it is included in what is written, so a
  // dash-joined token counts as its separate words — "saw—that" in
  // the text is the two words "saw" + "that", and a player who
  // writes "saw that" has them both. The split happens here, in the
  // ONE tokeniser, so it applies to both sides (the passage and the
  // player's typing/speech transcript) and to every counter fed by
  // these tokens. Split characters: hyphen-minus, en dash, em dash.
  const tokens = [];
  text.split(/\s+/).forEach(function(w){
    w.split(/[-–—]+/).forEach(function(part){
      const t = { raw: part, norm: normWord(part) };
      if (t.norm.length > 0) tokens.push(t);
    });
  });
  return tokens;
}
function lev(a, b){
  const n = a.length, m = b.length;
  if (!n) return m; if (!m) return n;
  let prev = new Array(m + 1), cur = new Array(m + 1);
  for (let j = 0; j <= m; j++) prev[j] = j;
  for (let i = 1; i <= n; i++){
    cur[0] = i;
    for (let j = 1; j <= m; j++){
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i-1] === b[j-1] ? 0 : 1));
    }
    const t = prev; prev = cur; cur = t;
  }
  return prev[m];
}
function isMisspelt(targetNorm, saidNorm){
  if (targetNorm === saidNorm) return false;
  const d = lev(targetNorm, saidNorm);
  const limit = targetNorm.length <= 4 ? 1 : (targetNorm.length <= 8 ? 2 : 3);
  return d <= limit;
}
function alignWords(targetNorms, saidNorms){
  const n = targetNorms.length, m = saidNorms.length;
  const dp = [];
  for (let i = 0; i <= n; i++){ dp.push(new Array(m + 1).fill(0)); dp[i][0] = i; }
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++){
    for (let j = 1; j <= m; j++){
      const cost = targetNorms[i-1] === saidNorms[j-1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i-1][j-1] + cost, dp[i-1][j] + 1, dp[i][j-1] + 1);
    }
  }
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0){
    if (i > 0 && j > 0){
      const cost = targetNorms[i-1] === saidNorms[j-1] ? 0 : 1;
      if (dp[i][j] === dp[i-1][j-1] + cost){
        ops.push(cost === 0 ? { type: "match", t: i-1, s: j-1 } : { type: "sub", t: i-1, s: j-1 });
        i--; j--; continue;
      }
    }
    if (i > 0 && dp[i][j] === dp[i-1][j] + 1){ ops.push({ type: "miss", t: i-1 }); i--; continue; }
    ops.push({ type: "extra", s: j-1 }); j--;
  }
  return ops.reverse();
}
function gradeRecitation(targetTokens, saidTokens, mode){
  const ops = alignWords(targetTokens.map(t => t.norm), saidTokens.map(t => t.norm));
  const marks = targetTokens.map(function(){ return { status: "missed", said: null }; });
  const extras = [];
  let correct = 0, misspelt = 0, wrong = 0;
  ops.forEach(function(op){
    if (op.type === "match"){ marks[op.t] = { status: "correct", said: null }; correct++; }
    else if (op.type === "sub"){
      const tw = targetTokens[op.t].norm, sw = saidTokens[op.s].norm;
      if (mode === "type" && isMisspelt(tw, sw)){ marks[op.t] = { status: "misspelt", said: saidTokens[op.s].raw }; misspelt++; }
      else { marks[op.t] = { status: "wrong", said: saidTokens[op.s].raw }; wrong++; }
    }
    else if (op.type === "extra"){ extras.push(saidTokens[op.s].raw); }
  });
  const total = targetTokens.length;
  const missed = total - correct - misspelt - wrong;
  const pct = total ? Math.round(100 * correct / total) : 0;
  return { marks: marks, extras: extras, correct: correct, misspelt: misspelt, wrong: wrong, missed: missed, total: total, pct: pct };
}
//__PURE_END__
//__RV_ENGINE_START__
var RV_GAPS = [1, 3, 7, 14, 30];
var RV_SPREAD_PER_DAY = 10;
var RV_DAY_MS = 86400000;
function rvDay(ms){
  var d = new Date(ms);
  return Math.floor((ms - d.getTimezoneOffset() * 60000) / RV_DAY_MS);
}
function rvDayToDate(day){
  // Noon local on that day number, so a DST change can't tip it a day.
  var guess = new Date(day * RV_DAY_MS + 12 * 3600000);
  return new Date(guess.getTime() + guess.getTimezoneOffset() * 60000);
}
function rvKeyParts(k){
  var p = String(k).split(":");
  return [parseInt(p[0], 10) || 0, parseInt(p[1], 10) || 0];
}
function rvSortKeys(keys){
  return keys.slice().sort(function(a, b){
    var x = rvKeyParts(a), y = rvKeyParts(b);
    return x[0] - y[0] || x[1] - y[1];
  });
}
function rvValidKey(k){ return /^\d{1,2}:\d{1,2}$/.test(String(k)); }
function rvEmpty(){ return { v: 1, r: {} }; }
// v2.57.0 (the owner, 23 Dec 2026): a verse is reviewed in the version it
// was learned in, kept on its record as tr; the player can switch it.
var RV_VERSIONS = ["niv2011", "niv1984", "korean"];
function rvValidTr(t){ return RV_VERSIONS.indexOf(t) >= 0; }
// The version a verse was learned in, from the account's recent games
// (stats.history, newest first): the newest 100% game whose passage
// covers the verse. null when none is known.
function rvLearnedIn(history, key){
  var list = Array.isArray(history) ? history : (history && typeof history === "object" ? Object.keys(history).sort().map(function(k){ return history[k]; }) : []);
  var kp = rvKeyParts(key), at = kp[0] * 1000 + kp[1];
  for (var i = 0; i < list.length; i++){
    var h = list[i], ps = h && h.passage;
    if (!ps || !(h.pct >= 100) || !rvValidTr(ps.translation)) continue;
    var r = String(ps.verses || "").split("-"), from = parseInt(r[0], 10), to = parseInt(r[1] || r[0], 10);
    var c1 = parseInt(ps.chapter, 10), c2 = parseInt(ps.endChapter || ps.chapter, 10);
    if (!from || !to || !c1 || !c2) continue;
    if (at >= c1 * 1000 + from && at <= c2 * 1000 + to) return ps.translation;
  }
  return null;
}
function rvNormalise(store){
  if (!store || typeof store !== "object" || !store.r || typeof store.r !== "object") return rvEmpty();
  return store;
}
// Every memorised verse without a record joins box 1, spread at 10 a
// day from tomorrow in Bible order. Returns how many joined.
function rvEnrol(store, memorisedKeys, today, trFor){
  var fresh = rvSortKeys((memorisedKeys || []).filter(function(k){
    return rvValidKey(k) && !store.r[k];
  }));
  // v2.616.0: the ones still waiting for their first review count too, as in reviewJoin (app-common.js).
  var on = {}, day = today + 1;
  Object.keys(store.r).forEach(function(k){ var r = store.r[k]; if (r && !r.t && r.d > today) on[r.d] = (on[r.d] || 0) + 1; });
  fresh.forEach(function(k){
    while ((on[day] || 0) >= RV_SPREAD_PER_DAY) day++;
    on[day] = (on[day] || 0) + 1;
    store.r[k] = { b: 1, d: day, n: false, l: 0, t: 0 };
    // Only a known version is stored (Firebase refuses undefined).
    var tr = trFor ? trFor(k) : null;
    if (rvValidTr(tr)) store.r[k].tr = tr;
  });
  return fresh.length;
}
// Due today or overdue, oldest first, then Bible order.
function rvDueKeys(store, today){
  return Object.keys(store.r).filter(function(k){ return store.r[k].d <= today; }).sort(function(a, b){
    var d = store.r[a].d - store.r[b].d;
    if (d) return d;
    var x = rvKeyParts(a), y = rvKeyParts(b);
    return x[0] - y[0] || x[1] - y[1];
  });
}
// How much a day asks for, and what can wait. more: the player wants another ten.
var RV_PORTION = 10, RV_PORTION_OVER = 3;
function rvDoneToday(store, today){ return Object.keys(store.r).filter(function(k){ var t = store.r[k].t; return !!t && rvDay(t) === today; }).length; }
function rvPortion(store, today, more){
  var due = rvDueKeys(store, today), left = more ? RV_PORTION : Math.max(0, RV_PORTION - rvDoneToday(store, today));
  if (due.length <= left + RV_PORTION_OVER) return { now: due, wait: 0 };
  var missed = due.filter(function(k){ return store.r[k].n && store.r[k].t; }).sort(function(a, b){ return store.r[b].t - store.r[a].t; }),
      others = due.filter(function(k){ return missed.indexOf(k) < 0; }), now = [];
  while (now.length < left){
    var from = (now.length % 2 ? missed : others).length ? (now.length % 2 ? missed : others) : (now.length % 2 ? others : missed);
    now.push(from.shift());
  }
  return { now: now, wait: due.length - now.length };
}
// v2.633.0: what the days after today ask for, { day: [verses] }, for the card and the calendar. A day asks for ten: what waits
// today goes on to tomorrow, and so on, the oldest first. Only a verse's next time is sure, so no guesses at the ones after.
function rvAhead(store, today){
  var now = rvPortion(store, today).now, rest = rvDueKeys(store, today).filter(function(k){ return now.indexOf(k) < 0; }), at = {}, out = {}, day = today + 1;
  var later = Object.keys(store.r).filter(function(k){ return store.r[k].d > today; }).sort(function(a, b){ return store.r[a].d - store.r[b].d || rvKeyParts(a)[0] - rvKeyParts(b)[0] || rvKeyParts(a)[1] - rvKeyParts(b)[1]; });
  later.forEach(function(k){ (at[store.r[k].d] = at[store.r[k].d] || []).push(k); });
  for (var left = later.length; left || rest.length; day++){
    var due = at[day] || []; left -= due.length; rest = rest.concat(due);
    if (rest.length) out[day] = rest.splice(0, rest.length <= RV_PORTION + RV_PORTION_OVER ? rest.length : RV_PORTION);
  }
  return out;
}
// v2.633.0, three plain levels in place of "holding strong", "getting shaky" and "needs review": "well" is right on two days in a
// row, "there" is learned and on its way (also after a miss), "" isn't learned yet.
var RV_WELL = 3;
function rvLevel(r){ return !r ? "" : !r.n && (r.b || 1) >= RV_WELL ? "well" : "there"; }
function rvNextDay(store, today){
  var best = null;
  Object.keys(store.r).forEach(function(k){
    var d = store.r[k].d;
    if (d > today && (best === null || d < best)) best = d;
  });
  return best;
}
// What counts as a pass (the owner, 23 Dec 2026): every word present and
// in order; misspellings allowed; extra words ignored.
function rvPassed(grade){
  return !!grade && grade.total > 0 && grade.wrong === 0 && grade.missed === 0;
}
// v2.459.0: was it a real try? Three words of the verse, or half of a very short one; a small slip counts as right. Only a
// real try pays shells, and pressing "I don't remember", or Check on an empty box, isn't one. It costs nothing either.
function rvTried(grade){
  if (!grade || !(grade.total > 0)) return false;
  var right = grade.marks.filter(function(m){ return m.status === "correct" || m.status === "misspelt"; }).length;
  return right >= Math.min(3, Math.ceil(grade.total / 2));
}
// v2.70.0 (the owner, 23 Dec 2026: the Today card opens a summary of how
// reviews went in the past): each record keeps its recent results as
// h, a short string of entries "<day><p|m><version>" joined by commas
// (p = passed, m = missed; a = NIV 2011, b = NIV 1984, k = 개역한글),
// newest last, at most RV_LOG_MAX; since v2.626.0 n = nearly, which an older page skips. A record from before v2.70.0 has no
// h; its last review (t, and n for how it went) becomes the first entry.
var RV_LOG_MAX = 40;
var RV_TR_CODE = { niv2011: "a", niv1984: "b", korean: "k" };
var RV_CODE_TR = { a: "niv2011", b: "niv1984", k: "korean" };
function rvLogStr(r){
  if (!r) return "";
  if (typeof r.h === "string") return r.h;
  return r.t ? rvDay(r.t) + (r.n ? "m" : "p") + (RV_TR_CODE[r.tr] || "") : "";
}
function rvLog(r){
  return rvLogStr(r).split(",").map(function(s){
    var m = /^(\d+)([pmn])([abk]?)$/.exec(s);
    return m ? { d: +m[1], ok: m[2] === "p", near: m[2] === "n", tr: RV_CODE_TR[m[3]] || null } : null;
  }).filter(Boolean);
}
// passed: true, false, or "near".
function rvApply(store, key, passed, today, nowMs, tr){
  var r = store.r[key] || { b: 1, d: today, n: false, l: 0, t: 0 };
  var log = rvLogStr(r).split(",").filter(Boolean);
  log.push(today + (passed === "near" ? "n" : passed ? "p" : "m") + (RV_TR_CODE[tr] || RV_TR_CODE[r.tr] || ""));
  r.h = log.slice(-RV_LOG_MAX).join(",");
  if (passed === "near"){
    r.b = Math.min(r.b || 1, RV_GAPS.length - 1);
    r.d = today + Math.max(2, RV_GAPS[r.b - 1]);
  } else if (passed){
    r.b = Math.min((r.b || 1) + 1, RV_GAPS.length);
    r.n = false;
    r.d = today + RV_GAPS[r.b - 1];
  } else {
    r.b = 1;
    r.n = true;
    r.l = (r.l || 0) + 1;
    r.d = today + RV_GAPS[0];
  }
  r.t = nowMs || 0;
  if (rvValidTr(tr)) r.tr = tr;
  store.r[key] = r;
  return r;
}
// Memorised = has a record and isn't marked "needs review".
function rvCounts(store, today){
  var memorised = 0, needs = 0, due = 0;
  Object.keys(store.r).forEach(function(k){
    var r = store.r[k];
    if (r.n) needs++; else memorised++;
    if (r.d <= today) due++;
  });
  return { memorised: memorised, needsReview: needs, due: due };
}
/* v2.626.0, the achievement "True Grit!" (the owner, 28 Dec 2026: "memorising 3 chapters in a row"): every verse of three chapters
   that follow each other, each passed on two different days. Nearly doesn't count, and neither does the second try of a sitting; a
   miss later takes nothing away. Read from each verse's own log, so it is the same on every device. The three chapters shown are
   those that are furthest along: { c first chapter, t verses, n sure, once passed on one day so far }. */
var RV_VERSES = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
var RV_GRIT_CHAPTERS = 3, RV_GRIT_DAYS = 2;
function rvGrit(store){
  var ch = RV_VERSES.map(function(t){ return { t: t, n: 0, once: 0, has: 0 }; }), best = null, far = -1;
  Object.keys(store.r).forEach(function(k){
    var p = rvKeyParts(k), c = ch[p[0] - 1], days = {};
    if (!c || !(p[1] >= 1 && p[1] <= c.t)) return;
    rvLog(store.r[k]).forEach(function(e){ if (e.ok) days[e.d] = 1; });
    var n = Object.keys(days).length;
    c.has++;
    if (n >= RV_GRIT_DAYS) c.n++; else if (n) c.once++;
  });
  for (var i = 0; i + RV_GRIT_CHAPTERS <= ch.length; i++){
    var w = { c: i + 1, t: 0, n: 0, once: 0 }, has = 0;
    for (var j = i; j < i + RV_GRIT_CHAPTERS; j++){ w.t += ch[j].t; w.n += ch[j].n; w.once += ch[j].once; has += ch[j].has; }
    var f = (2 * w.n + w.once + has / 1000) / w.t;
    if (f > far + 1e-9){ far = f; best = w; }
  }
  return best;
}
function rvGritDone(store){ var g = rvGrit(store); return g.n >= g.t; }
//__RV_ENGINE_END__
//__RV_JUDGE_START__
/* v2.626.0: how a review judges what was typed (the owner's yes, 28 Dec 2026, to five changes). The marker itself stays Fast &
   Victorious's, word for word; this stands around it:
   · Spacing alone never makes a miss: "하나님의말씀" and "하나님의 말씀" are the same words (rvRespace cuts what was typed where
     the verse is cut, before it is marked).
   · A verse typed right in any of the three versions is right. The closest version marks it.
   · Nearly: a slip or two in a long verse isn't a miss. How many grows with the length (people keep the meaning and lose single
     words): one for every 12 words in English, every 7 in Korean, where a word holds more; three at most, none in a very short
     verse. What turns the meaning round is never nearly: a "not" or a number that is missing, new or another one, and one
     being, place or opposite in place of another (the Lamb and the beast, first and last). */
var RV_RUN = 8, RV_CUT = 4;   // up to eight words run together, or one cut into four
function rvRespace(target, said){
  var n = target.length, m = said.length, T = target.map(function(t){ return t.norm; }), S = said.map(function(s){ return s.norm; });
  if (!n || !m) return said;
  if (T.join("") === S.join("")) return target;      // typed without any space at all
  var best = [], from = [], i, j, a, b;
  for (i = 0; i <= n; i++){ best.push([]); from.push([]); for (j = 0; j <= m; j++){ best[i][j] = i && j ? 1e9 : i + j; from[i][j] = i ? (j ? null : [1, 0]) : [0, 1]; } }
  for (i = 1; i <= n; i++) for (j = 1; j <= m; j++){
    var put = function(c, f){ if (c < best[i][j]){ best[i][j] = c; from[i][j] = f; } };
    put(best[i-1][j-1] + (T[i-1] === S[j-1] ? 0 : isMisspelt(T[i-1], S[j-1]) ? .5 : 1), [1, 1]);
    put(best[i-1][j] + 1, [1, 0]);
    put(best[i][j-1] + 1, [0, 1]);
    for (a = 1; a <= RV_RUN && a <= i; a++) for (b = 1; b <= RV_CUT && b <= j; b++){
      if (a === 1 && b === 1) continue;
      var t = T.slice(i - a, i), s = S.slice(j - b, j).join("");
      if (s.length !== t.join("").length) continue;
      var off = 0, at = 0;
      t.forEach(function(w){ var x = s.slice(at, at + w.length); at += w.length; if (x !== w) off += isMisspelt(w, x) ? .5 : 9; });
      if (off <= .5) put(best[i-a][j-b] + .01 + off, [a, b, s]);
    }
  }
  var out = [];
  for (i = n, j = m; i > 0 || j > 0;){
    var f = from[i][j];
    if (f[2] !== undefined){
      var end = f[2].length;
      for (a = 0; a < f[0]; a++){ var w = T[i - 1 - a]; out.push({ raw: f[2].slice(end - w.length, end), norm: f[2].slice(end - w.length, end) }); end -= w.length; }
    } else if (f[1]) out.push(said[j-1]);
    i -= f[0]; j -= f[1];
  }
  return out.reverse();
}
var RV_NOT = /^(not|no|never|neither|nor|none|nothing|nobody|without|cannot|(do|does|did|is|are|was|were|has|have|had|ca|wo|would|could|should|must)nt)$|않|못|없|아니|말라|말고|말지/;
var RV_NUMBER = /^(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|forty|hundred|thousands?|million|half|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|twice|double)$|^(한|두|둘|세|셋|네|넷|열|십|백|천|만|반|배나)$|^(다섯|여섯|일곱|여덟|아홉|열두|열둘|열한|이십|사십|육백|이백|일백|천이백|일천|이천|십사만|만만|천천|이만만|첫째|둘째|셋째|넷째|삼분|사분)/;
var RV_WHO = /^(god|gods|lord|jesus|christ|spirits?|lamb|lion|satan|devil|dragon|beasts?|serpent|angels?|demons?|john|babylon|jerusalem|jezebel|balaam|michael|abaddon|death|hades|life|living|dead|alive|heaven|heavens|earth|sea|first|last|beginning|end|alpha|omega|east|west|north|south|right|left|white|black|red|green|hot|cold|lukewarm|day|night|light|darkness|open|opened|shut|before|after|old|new|holy|unclean|evil|good|righteous|wicked|blessed|woe|worthy|unworthy|true|false|king|kings|priests?|prophets?|prostitute|bride|men|women|man|woman|great|small|free|slave|slaves|love|hate|win|lose|saved?|lost)s?$|^(하나님|주|예수|그리스도|성령|어린|사자|사단|마귀|짐승|뱀|천사|귀신|요한|바벨론|예루살렘|사망|음부|생명|산|죽|살|하늘|땅|바다|처음|나중|시작|끝|알파|오메가|동|서|남|북|오른|왼|흰|검은|붉은|청황|차|덥|더웁|미지근|낮|밤|빛|어두|열|닫|옛|새|거룩|더러|악|선|의로|불의|복|화|합당|참|거짓|왕|제사장|선지자|음녀|신부|남자|여자|큰|작은|자유|종|사랑|미워|이기)/;
function rvNot(w){ return RV_NOT.test(w); }
function rvSameRoot(a, b){
  var n = 0, short = Math.min(a.length, b.length); while (n < short && a[n] === b[n]) n++;
  return /[가-힣]/.test(a + b) ? n >= Math.min(2, short) && n * 2 >= short : n >= 4 || n >= short && short >= 3;
}
function rvAllowance(words, ko){ return words < (ko ? 4 : 6) ? 0 : Math.min(3, Math.max(1, Math.floor(words / (ko ? 7 : 12)))); }
// The words to look at again when a try was nearly right; null when it was right, or a miss.
function rvNearly(target, grade, ko){
  if (!grade || rvPassed(grade) || !(grade.total > 0)) return null;
  var room = rvAllowance(grade.total, ko); if (!room) return null;
  var extra = grade.extras.map(normWord).filter(Boolean), pool = extra.slice(), look = [], slips = 0, moved = 0, ok = true;
  grade.marks.forEach(function(m){ if (m.status === "wrong") pool.push(normWord(m.said)); });
  var wrote = grade.marks.map(function(m){ return m.said ? normWord(m.said) : ""; });
  grade.marks.forEach(function(m, i){
    if (m.status !== "missed" && m.status !== "wrong") return;
    var t = target[i].norm, s = m.status === "wrong" ? normWord(m.said) : "", at = pool.indexOf(t);
    look.push(target[i].raw);
    if (at >= 0){ pool.splice(at, 1); moved++; return; }      // there, but in another place
    if (rvNot(t) || RV_NUMBER.test(t)) ok = false;
    else if (s && target.every(function(x){ return x.norm !== s; })){
      if (rvNot(s) || RV_NUMBER.test(s)) ok = false;
      else if ((RV_WHO.test(t) || RV_WHO.test(s)) && !rvSameRoot(t, s)) ok = false;
    }
    slips++;
  });
  var nots = function(l){ return l.filter(rvNot).length; };
  if (nots(extra) > nots(look.map(normWord))) ok = false;      // a "not" that isn't in the verse
  slips += Math.ceil(moved / 2);
  return ok && slips <= room ? look : null;
}
// texts: { version: the verse }, own first. { tr, target, grade, ok, look }: look holds the words of a nearly.
function rvJudge(typed, texts, own){
  var said = tokeniseWords(typed), best = null;
  [own].concat(Object.keys(texts).filter(function(t){ return t !== own; })).forEach(function(tr){
    if (!texts[tr]) return;
    var target = tokeniseWords(texts[tr]), grade = gradeRecitation(target, said, "type");
    if (!rvPassed(grade)) grade = gradeRecitation(target, rvRespace(target, said), "type");
    var ok = rvPassed(grade), look = ok ? null : rvNearly(target, grade, tr === "korean");
    var share = (ok ? 2 : look ? 1 : 0) + (grade.correct + grade.misspelt) / Math.max(1, grade.total);
    if (!best || share > best.share) best = { tr: tr, target: target, grade: grade, ok: ok, look: look, share: share };
  });
  return best;
}
//__RV_JUDGE_END__

if (typeof window === "undefined" || typeof document === "undefined") return;

// ── Storage ──
var RV_GUEST_KEY = "rrgGuestReview";
function rvGuestLoad(){
  try { return rvNormalise(JSON.parse(window.localStorage.getItem(RV_GUEST_KEY) || "null")); }
  catch(e){ return rvEmpty(); }
}
function rvGuestSave(store){
  try { window.localStorage.setItem(RV_GUEST_KEY, JSON.stringify(store)); } catch(e){}
}
// A guest's verses memorised in this session (app-common's
// sessionStorage list) join the review store on device.
function rvGuestSessionKeys(){
  try { return typeof guestVersesGet === "function" ? Object.keys(guestVersesGet()) : []; } catch(e){ return []; }
}

// app-common.js declares RRG with a top-level const, which is a global
// binding but NOT a window property: window.RRG is always undefined in
// the browser (v2.55.2 root cause: the card never booted). Test the
// binding itself.
function rvHasRRG(){ return typeof RRG !== "undefined" && !!RRG; }

// ── Strings ──
var RV_STR = {
  todayH:      { en: "Today", ko: "오늘" },
  // v2.633.0: Today's card, the same on Home and on "Your verses". One thing to do now, with its button.
  tType:       { en: "Type {n} verses from memory", ko: "외운 구절 {n}개 기억해서 쓰기", one: "Type {n} verse from memory" },
  tTypeS:      { en: "So you don’t forget them. About 1 minute each, stop any time.", ko: "그래야 잊지 않아요. 한 절에 1분쯤, 언제든 멈춰도 돼요.", one: "So you don’t forget it. About 1 minute." },
  tTypeWait:   { en: "About 1 minute each. The others can wait.", ko: "한 절에 1분쯤 걸려요. 나머지는 다음에 해도 돼요." },
  tBack:       { en: "Welcome back! Type {n} verses from memory", ko: "다시 만나서 반가워요! 외운 구절 {n}개 기억해서 쓰기", one: "Welcome back! Type {n} verse from memory" },
  tStart:      { en: "Start", ko: "시작" },
  tLearn:      { en: "Learn {n} new verses", ko: "새 구절 {n}개 외우기", one: "Learn {n} new verse" },
  tLearnB:     { en: "Learn them", ko: "외우기", one: "Learn it" },
  tTest:       { en: "Take a mock test", ko: "모의시험 보기" },
  tTestS:      { en: "{passage}, all of it from memory.", ko: "{passage} 전체를 기억해서 써요." },
  tTestB:      { en: "Mock test", ko: "모의시험" },
  tDone:       { en: "Done for today", ko: "오늘은 다 했어요" },
  tDoneS:      { en: "You typed {n} verses.", ko: "구절 {n}개를 썼어요.", one: "You typed {n} verse." },
  tDoneWait:   { en: "You typed {n} verses. The others can wait.", ko: "구절 {n}개를 썼어요. 나머지는 다음에 해도 돼요.", one: "You typed {n} verse. The others can wait." },
  tNewS:       { en: "You learned {n} new verses. They come back tomorrow.", ko: "새 구절 {n}개를 외웠어요. 내일 다시 나와요.", one: "You learned {n} new verse. It comes back tomorrow." },
  tNone:       { en: "Nothing to type today", ko: "오늘은 쓸 구절이 없어요" },
  tRest:       { en: "Nothing new today", ko: "오늘은 새 구절이 없어요" },
  offH:        { en: "Reviews are off", ko: "복습이 꺼져 있어요" },
  offS:        { en: "The verses you learn are still kept. Turn reviews on and they come back, about {n} a day.", ko: "외운 구절은 그대로 남아 있어요. 복습을 켜면 하루에 {n}개쯤 다시 나와요." },
  offB:        { en: "Turn on reviews", ko: "복습 켜기" },
  tNextDay:    { en: "Your verses come back from {date}.", ko: "{date}부터 다시 나와요." },
  tMore:       { en: "Type {n} more", ko: "{n}개 더 쓰기" },
  tAnother:    { en: "Learn another verse", ko: "새 구절 외우기" },
  tFirst:      { en: "Learn your first verse", ko: "첫 구절 외우기" },
  tFirstS:     { en: "Pick a short one you like.", ko: "마음에 드는 짧은 구절을 골라 보세요." },
  tFirstB:     { en: "Choose a verse", ko: "구절 고르기" },
  tAhead:      { en: "Verses coming back", ko: "다시 나올 구절" },
  tDayN:       { en: "{day}: {n} verses", ko: "{day}: {n}개", one: "{day}: {n} verse" },
  tHow:        { en: "It comes back, so you don’t forget it", ko: "잊지 않도록 다시 나와요" },
  tHowDays:    { en: "{n} days", ko: "{n}일 뒤", one: "{n} day" },
  tHowWeeks:   { en: "{n} weeks", ko: "{n}주 뒤", one: "{n} week" },
  tPlanQ:      { en: "Know a whole chapter by a date you pick.", ko: "날짜를 정해 한 장을 모두 외워 보세요." },
  tPlanW:      { en: "Study plan", ko: "공부 계획" },
  tPlanB:      { en: "Make a study plan", ko: "공부 계획 만들기" },
  tPlanNew:    { en: "Make a new plan", ko: "새 계획 만들기" },
  tPlanH:      { en: "{passage} by {date}", ko: "{passage}, {date}까지" },
  tPlanN:      { en: "{n} of {t} verses learned", ko: "{t}개 중 {n}개 외움", one: "{n} of {t} verse learned", count: "t" },
  tPlanA:      { en: "{n} of {t} learned again", ko: "{t}개 중 {n}개 다시 외움" },
  tPlanNext:   { en: "Next: {refs}", ko: "다음: {refs}" },
  tPlanRest:   { en: "New verses on {date}", ko: "새 구절은 {date}에" },
  tPlanTests:  { en: "Mock tests from {date}", ko: "모의시험은 {date}부터" },
  sheetH:      { en: "Review", ko: "복습" },
  progress:    { en: "{i} of {n}", ko: "{n}개 중 {i}번째" },
  close:       { en: "Close", ko: "닫기" },
  prompt:      { en: "Type the verse from memory", ko: "기억나는 대로 구절을 입력하세요" },
  check:       { en: "Check", ko: "확인" },
  dontKnow:    { en: "I don't remember", ko: "기억이 안 나요" },
  next:        { en: "Next verse", ko: "다음 구절" },
  finish:      { en: "See results", ko: "결과 보기" },
  passed:      { en: "Passed. It comes back in {n} days.", ko: "통과했어요. {n}일 뒤에 다시 나와요.", one: "Passed. It comes back in {n} day." },
  passedIn:    { en: "Passed, in {name}. It comes back in {n} days.", ko: "{name}로 통과했어요. {n}일 뒤에 다시 나와요.", one: "Passed, in {name}. It comes back in {n} day." },
  near:        { en: "Nearly! {k} of {t} words right. It comes back in {n} days.", ko: "거의 다 맞았어요! {t}단어 중 {k}개예요. {n}일 뒤에 다시 나와요." },
  hereAgain:   { en: "Here it is. Read it once more, and try it again at the end.", ko: "이 구절이에요. 한 번 더 읽어 보고, 마지막에 다시 해 봐요." },
  missedAgain: { en: "{k} of {t} words right. Try it once more at the end.", ko: "{t}단어 중 {k}개 맞았어요. 마지막에 한 번 더 해 봐요." },
  missedVA:    { en: "This one needs review. Try it once more at the end.", ko: "이 구절은 복습이 필요해요. 마지막에 한 번 더 해 봐요." },
  againH:      { en: "Once more", ko: "한 번 더" },
  againP:      { en: "You saw this one just now. This try doesn't count, it only helps you keep it.", ko: "방금 본 구절이에요. 이번에는 점수에 들어가지 않고, 외우는 데 도움만 돼요." },
  againGo:     { en: "Try the missed one again", ko: "놓친 구절 다시 하기" },
  againGoN:    { en: "Try the missed {n} again", ko: "놓친 {n}개 다시 하기" },
  againYes:    { en: "That's it! It comes back another day.", ko: "맞았어요! 다른 날 다시 나와요." },
  againNo:     { en: "It comes back another day, so there's time.", ko: "다른 날 다시 나오니 괜찮아요." },
  wait:        { en: "The others can wait for another day.", ko: "나머지는 다음에 해도 돼요." },
  moreN:       { en: "Type {n} more", ko: "{n}개 더 쓰기" },
  dayDone:     { en: "Done for today", ko: "오늘 복습을 마쳤어요" },
  doneP:       { en: "{n} passed", ko: "통과 {n}개" },
  doneQ:       { en: "{n} nearly", ko: "거의 맞음 {n}개" },
  doneR:       { en: "{n} need review", ko: "복습 필요 {n}개", one: "{n} needs review" },
  doneAllQ:    { en: "All {n} nearly right", ko: "{n}개 모두 거의 맞았어요", one: "Nearly right" },
  doneH:       { en: "Review done", ko: "복습 완료" },
  emptyBox:    { en: "Type what you remember first.", ko: "기억나는 만큼 먼저 써 보세요." },
  rule:        { en: "Type it from memory. Small spelling slips are fine.", ko: "기억나는 대로 써 보세요. 작은 철자 실수는 괜찮아요." },
  doneAll:     { en: "All {p} passed", ko: "{p}개 모두 통과", one: "Passed", count: "p" },
  doneNone:    { en: "All {r} come back tomorrow", ko: "{r}개 모두 내일 다시 나와요", one: "It comes back tomorrow", count: "r" },
  doneNext:    { en: "Your verses come back from {date}.", ko: "{date}부터 다시 나와요." },
  backHome:    { en: "Back to Home", ko: "홈으로" },
  backHere:    { en: "Back to your verses", ko: "내 구절로" },
  loadFail:    { en: "The verses couldn't load. Check your connection and try again.", ko: "구절을 불러오지 못했어요. 연결을 확인하고 다시 해 보세요." },
  saveFail:    { en: "This review couldn't be saved. Check your connection; the verse will come back so you can try again.", ko: "이번 복습을 저장하지 못했어요. 연결을 확인해 주세요. 구절이 다시 나와서 또 해 볼 수 있어요." },
  verChange:   { en: "change", ko: "바꾸기" },
  verLabel:    { en: "Version", ko: "번역본" },
  verHint:     { en: "The version you learned it in. Right in another one counts too.", ko: "외울 때 쓴 번역본이에요. 다른 번역본으로 맞혀도 통과예요." },
  verSaved:    { en: "From now on this verse is reviewed in {name}.", ko: "이제부터 이 구절은 {name}로 복습해요." },
  loadCardFail:{ en: "Your verses couldn't load just now.", ko: "지금은 내 구절을 불러오지 못했어요." },
  retry:       { en: "Reload", ko: "다시 불러오기" },
  loadingCard: { en: "Loading your verses…", ko: "내 구절을 불러오는 중…" },
  ref:         { en: "Revelation {c}:{v}", ko: "계시록 {c}:{v}" },
  // v2.70.0: the summary page and study goals on the Today card.
  more:        { en: "Your verses", ko: "내 구절" },
  refRange:    { en: "Revelation {a}–{b}", ko: "계시록 {a}–{b}" },
  chapRange:   { en: "Revelation {a}–{b}", ko: "계시록 {a}–{b}장" },
  chapOne:     { en: "Revelation {c}", ko: "계시록 {c}장" },
  gDone:       { en: "Plan completed on {date}.", ko: "{date}에 계획을 마쳤어요." },
  gPast:       { en: "The plan's date has passed.", ko: "계획한 날짜가 지났어요." },
  gNewDate:    { en: "Set a new date", ko: "새 날짜 정하기" },
  wholeBook:   { en: "All of Revelation", ko: "요한계시록 전체" },
  legend:      { en: "Red = missed or wrong · orange = misspelt (still a pass) · tap a marked word to see what you put", ko: "빨강 = 빠졌거나 틀린 단어 · 주황 = 철자 실수 (통과로 인정) · 표시된 단어를 누르면 내가 넣은 단어가 보여요" }
};
function rvLang(){
  try { if (rvHasRRG() && typeof RRG.langPref === "function") return RRG.langPref() === "ko" ? "ko" : "en"; } catch(e){}
  return "en";
}
function rvT(key, params){
  var row = RV_STR[key] || {};
  var s = row[rvLang()] || row.en || key;
  // v2.56.7: English singular for a count of exactly 1 ("1 needs
  // review", "1 day"); Korean has no plural form.
  if (row.one && rvLang() !== "ko" && params){
    var cv = params[row.count || "n"];
    if (cv !== undefined && cv !== null && Number(String(cv).replace(/,/g, "")) === 1) s = row.one;
  }
  Object.keys(params || {}).forEach(function(p){ s = s.split("{" + p + "}").join(params[p]); });
  return s;
}
function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function rvFmtDay(day){
  try {
    // Far enough away that the year isn't plain: say it.
    var o = { weekday: "short", day: "numeric", month: "short" };
    if (Math.abs(day - rvDay(Date.now())) > 300) o.year = "numeric";
    return rvDayToDate(day).toLocaleDateString(rvLang() === "ko" ? "ko-KR" : "en-AU", o);
  } catch(e){ return String(day); }
}
function sfx(name){ try { if (window.TPSfx) window.TPSfx.play(name); } catch(e){} }

// ── Verse text (loaded only when a review starts) ──
var RV_FILES = { niv2011: "translations-niv2011.js", niv1984: "translations-niv1984.js", korean: "translations-korean.js" };
// The default when a verse's version isn't known: the site language's.
function rvTranslation(){ return rvLang() === "ko" ? "korean" : "niv2011"; }
// Version names, as Fast & Victorious shows them (proper names, so the
// same in both languages, apart from Korean's English hint).
var RV_VER_NAMES = { niv2011: { en: "NIV 2011", ko: "NIV 2011" }, niv1984: { en: "NIV 1984", ko: "NIV 1984" }, korean: { en: "개역한글 (Korean)", ko: "개역한글" } };
function rvVerName(t){ var n = RV_VER_NAMES[t] || {}; return n[rvLang()] || n.en || t; }
function rvLoadText(ver){
  return new Promise(function(resolve, reject){
    var parts = window.__TRANS_PARTS = window.__TRANS_PARTS || {};
    if (parts[ver]) return resolve(parts[ver]);
    var s = document.createElement("script");
    s.src = RV_FILES[ver] + (RV_VERSION ? "?v=" + RV_VERSION : "");
    s.onload = function(){ parts[ver] ? resolve(parts[ver]) : reject(new Error("empty")); };
    s.onerror = function(){ reject(new Error("load")); };
    document.head.appendChild(s);
  });
}
var RV_VERSION = (function(){
  try {
    var me = document.querySelector('script[src^="review.js"]');
    var m = me && me.getAttribute("src").match(/\?v=([\w.]+)/);
    return m ? m[1] : "";
  } catch(e){ return ""; }
})();
function rvVerseText(chapters, key){
  var p = rvKeyParts(key);
  var ch = (chapters || []).filter(function(c){ return c.chapter === p[0]; })[0];
  var row = ch && ch.verses.filter(function(v){ return v[0] === p[1]; })[0];
  return row ? row[1] : "";
}

// ── The Today card on Home ──
// v2.65.4: drawn icons from the site's kit (RRG.ic) in place of the
// 📅 and 💪 emoji; nothing if an older shared script lacks the kit.
function rvIc(name){ return rvHasRRG() && typeof RRG.ic === "function" ? RRG.ic(name) : ""; }
var rv = { goal: null, store: null, today: 0, queue: [], i: 0, passed: 0, failed: 0, tried: 0, paid: 0, told: 0, texts: {}, trSel: {}, checked: false, owner: null, gen: 0, saveFails: 0 };
// The version this verse is reviewed in: the player's pick in this
// sitting, else the version on its record, else the site language's.
function rvTrOf(key){
  if (rvValidTr(rv.trSel[key])) return rv.trSel[key];
  var r = rv.store && rv.store.r[key];
  if (r && rvValidTr(r.tr)) return r.tr;
  return rvTranslation();
}
function rvOwner(){ return RRG.user ? "uid:" + RRG.user.uid : "guest"; }
function rvActive(){
  if (!rvHasRRG() || !RRG.ready) return false;
  if (RRG.user) return RV_CLOUD && !!RRG.available && !!RRG._db;
  return true;
}
function rvStatsRef(uid){ return RRG._db.ref("users/" + uid + "/stats"); }
// Loads this player's store (and enrols newly memorised verses).
// Resolves { store, owner }; a signed-in load that a sign-out or
// switch overtakes rejects, so it never lands on another account.
function rvLoad(){
  rv.today = rvDay(Date.now());
  var today = rv.today;
  if (!RRG.user){
    var g = rvGuestLoad();
    if (rvEnrol(g, rvGuestSessionKeys(), today)) rvGuestSave(g);
    return Promise.resolve({ store: g, owner: "guest" });
  }
  var uid = RRG.user.uid, base = rvStatsRef(uid);
  return Promise.all([base.child("versesMemorised").once("value"), base.child("review").once("value"), base.child("history").once("value")]).then(function(sn){
    if (!RRG.user || RRG.user.uid !== uid) throw new Error("switched");
    var mem = sn[0].val() || {}, raw = sn[1].val() || {};
    var store = rvEmpty();
    Object.keys(raw).forEach(function(k){
      var r = raw[k];
      if (rvValidKey(k) && r && typeof r === "object" && typeof r.d === "number") store.r[k] = r;
    });
    var had = {};
    Object.keys(store.r).forEach(function(k){ had[k] = true; });
    var hist = sn[2].val();
    var joined = rvEnrol(store, Object.keys(mem).filter(function(k){ return mem[k]; }), today, function(k){ return rvLearnedIn(hist, k); });
    if (rvGritDone(store) && RRG.unlockAchievement) RRG.unlockAchievement("rv_grit");      // finished with the line down, or half on another device
    if (!joined) return { store: store, owner: "uid:" + uid };
    var add = {};
    Object.keys(store.r).forEach(function(k){ if (!had[k]) add[k] = store.r[k]; });
    var done = { store: store, owner: "uid:" + uid };
    // If the save is refused, still show the card (the new verses
    // aren't due until tomorrow) with the note; the next visit retries.
    return base.child("review").update(add).then(function(){ return done; }, function(){ rv.saveFails++; return done; });
  });
}
// ── Today's card (v2.633.0, the owner's yes, 28 Dec 2026: "less brain needed to understand it") ──
// The left half says the one thing to do now, with its button. The right half says what comes next: the study plan, or the next
// days, or, for somebody new, why a verse comes back. Home and "Your verses" (review-page.js) show the same card.
// c: { store, goal, today, bare: no way in to the page, id: of the main button }
var RV_AWAY = 7, RV_STRIP = 6;   // days away before it says welcome back; days shown on the right
function rvLast(store){ return Object.keys(store.r).reduce(function(m, k){ return Math.max(m, store.r[k].t || 0); }, 0); }
function rvTotal(store){ return Object.keys(store.r).length; }
// The verse after the newest one learned, else the first one not learned; "" with the whole book known.
function rvAnother(store){
  var all = [], at = -1, best = -1;
  RV_VERSES.forEach(function(n, i){ for (var v = 1; v <= n; v++) all.push((i + 1) + ":" + v); });
  all.forEach(function(k, i){ var r = store.r[k]; if (r && !r.t && r.d >= best){ best = r.d; at = i; } });
  if (at < 0) all.forEach(function(k, i){ var r = store.r[k]; if (r && r.t >= best){ best = r.t; at = i; } });
  return all.slice(at + 1).concat(all).filter(function(k){ return !store.r[k]; })[0] || "";
}
function rvNow(c){
  var st = c.store, G = window.TPGoals, g = c.goal && !c.goal.done ? c.goal : null, L = g ? G.learned(g, st) : {}, plan = g ? G.plan(g, c.today, L) : null;
  var off = !!c.off, por = off ? { now: [], wait: 0 } : rvPortion(st, c.today), did = rvDoneToday(st, c.today), last = rvLast(st), nd = rvNextDay(st, c.today);
  var next = plan ? G.nextRound(g, plan.status === "mockGaps" ? plan.keys : plan.todayKeys, L) : [];
  var tested = !!g && G.tests(g).some(function(t){ return t.d === c.today; });
  var out = { plan: plan, next: next, act: "", main: true };
  var say = function(act, big, sub, btn, quiet){ out.act = act; out.big = big; out.sub = sub; out.btn = btn; out.main = !quiet; return out; };
  if (por.now.length){
    var n = por.now.length, away = por.wait && last && c.today - rvDay(last) >= RV_AWAY;
    return say("review", rvT(away ? "tBack" : "tType", { n: n }), rvT(por.wait ? "tTypeWait" : "tTypeS", { n: n }), rvT("tStart"));
  }
  if (por.wait) return say("more", rvT("tDone"), rvT("tDoneWait", { n: did }), rvT("tMore", { n: rvPortion(st, c.today, true).now.length }), true);
  if (next.length && plan.status !== "mockGaps") return say("learn", rvT("tLearn", { n: next.length }), rvRefList(next), rvT("tLearnB", { n: next.length }));
  if (plan && plan.testOpen && !tested && (plan.status === "mock" || plan.status === "mockGaps")) return say("test", rvT("tTest"), rvT("tTestS", { passage: rvGoalPassage(g) }), rvT("tStart"));
  if (off) return !c.goal ? say("on", rvT("offH"), rvT("offS", { n: RV_PORTION }), rvT("offB")) : say("", rvT(plan && plan.todayKeys.length && plan.status !== "past" ? "tDone" : "tRest"), "", "", true);
  if (!rvTotal(st)) return say("first", rvT("tFirst"), rvT("tFirstS"), rvT("tFirstB"));
  var more = rvAnother(st), fresh = did ? 0 : rvTotal(st) - Object.keys(st.r).filter(function(k){ var r = st.r[k]; return r.t || r.d !== c.today + 1; }).length;      // never asked yet, and first asked tomorrow: learned today
  if (fresh) return say(more ? "another" : "", rvT("tDone"), rvT("tNewS", { n: fresh }), more ? rvT("tAnother") : "", true);
  return say(more ? "another" : "", rvT(did ? "tDone" : "tNone"), did ? rvT("tDoneS", { n: did }) : nd === null ? "" : rvT("tNextDay", { date: rvFmtDay(nd) }), more ? rvT("tAnother") : "", true);
}
function rvWeekday(day){ try { return rvDayToDate(day).toLocaleDateString(rvLang() === "ko" ? "ko-KR" : "en-AU", { weekday: "short" }); } catch(e){ return ""; } }
function rvAfter(c, now){
  var st = c.store, g = c.goal, G = window.TPGoals, h, i;
  var out = function(head, body, btn, act, quiet){ return { head: head, body: body, btn: btn, act: act, quiet: !!quiet }; };
  if (g){
    var plan = now.plan || G.plan(g, c.today, G.learned(g, st)), pct = plan.total ? Math.round(100 * plan.learned / plan.total) : 0, n = now.next.length, right = "", btn = "", act = "";
    if (plan.status === "done"){ pct = 100; right = rvT("gDone", { date: rvFmtDay(g.done) }); btn = rvT("tPlanNew"); act = "newplan"; }
    else if (plan.status === "past"){ right = rvT("gPast"); btn = rvT("gNewDate"); act = "edit"; }
    else if (n && now.act !== "learn"){ right = rvT("tPlanNext", { refs: rvRefList(now.next) }); btn = rvT("tLearnB", { n: n }); act = "learn"; }
    else if (plan.testOpen && now.act !== "test"){ btn = rvT("tTestB"); act = "test"; }
    else if (!plan.remaining && plan.status === "learned") right = rvT("tPlanTests", { date: rvFmtDay(plan.mockStart) });
    else if (!n && plan.plan.length && plan.plan[0].d > c.today) right = rvT("tPlanRest", { date: rvFmtDay(plan.plan[0].d) });
    var left = plan.status === "done" ? "" : rvT(g.again ? "tPlanA" : "tPlanN", { n: plan.learned, t: plan.total });
    return out(plan.status === "done" ? rvGoalPassage(g) : rvT("tPlanH", { passage: rvGoalPassage(g), date: rvFmtDay(g.end).replace(/ /g, "\u00a0") }),
      '<div><div class="td-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + plan.total + '" aria-valuenow="' + plan.learned + '" aria-label="' + esc(left || right) + '"><i style="width:' + pct + '%"></i></div>' +
      '<p class="td-pt">' + (left ? '<span>' + esc(left) + '</span>' : '') + (right ? '<b>' + esc(right) + '</b>' : '') + '</p></div>', btn, act);
  }
  if (c.off) return out(rvT("tPlanW"), '<p class="td-q">' + esc(rvT("tPlanQ")) + '</p>', rvT("tPlanB"), "newplan");
  if (!rvTotal(st)){
    h = [0].concat(RV_GAPS.slice(0, 4)).map(function(d, i){
      return '<li><b aria-hidden="true">' + (i ? RV_BACK : '') + '</b>' + esc(!i ? rvT("todayH") : d % 7 ? rvT("tHowDays", { n: d }) : rvT("tHowWeeks", { n: d / 7 })) + '</li>';
    }).join("");
    return out(rvT("tHow"), '<ol class="td-days td-how">' + h + '</ol>', rvT("tPlanB"), "newplan");
  }
  var ahead = rvAhead(st, c.today), some = false; h = "";
  for (i = 1; i <= RV_STRIP; i++){
    var k = (ahead[c.today + i] || []).length, day = rvWeekday(c.today + i);
    some = some || k > 0;
    h += '<li' + (k ? '' : ' class="none"') + ' aria-label="' + esc(rvT("tDayN", { day: day, n: k })) + '"><b aria-hidden="true">' + (k || "–") + '</b><span aria-hidden="true">' + esc(day) + '</span></li>';
  }
  return some ? out(rvT("tAhead"), '<ol class="td-days">' + h + '</ol>', rvT("tPlanB"), "newplan", now.main) : out(rvT("tPlanW"), '<p class="td-q">' + esc(rvT("tPlanQ")) + '</p>', rvT("tPlanB"), "newplan", now.main);
}
function rvTodayHTML(c){
  var n = rvNow(c), a = rvAfter(c, n), q = a.quiet ? " quiet" : "";
  return '<h2>' + rvIc("calendar") + esc(rvT("todayH")) + '</h2>' +
    (c.bare || c.off ? '' : '<button type="button" class="td-off" data-act="off" data-hint="rv.backHint" aria-label="' + esc(RRG.t("rv.backOff")) + '">' + rvIc("turnoff") + '</button>') +
    '<div class="td-a"><p class="rv-lead td-big">' + esc(n.big) + '</p>' + (n.sub ? '<p class="td-sub">' + esc(n.sub) + '</p>' : '') +
      (n.btn ? '<button type="button" class="td-go' + (n.main ? ' primary' : '') + '" id="' + (c.id || "rvStart") + '" data-act="' + n.act + '">' + esc(n.btn) + '</button>' : '') + '</div>' +
    '<p class="td-rh' + q + '">' + esc(a.head) + '</p><div class="td-b' + q + '">' + a.body + (a.btn ? '<button type="button" id="tdSide" data-act="' + a.act + '">' + esc(a.btn) + '</button>' : '') + '</div>' +
    (c.bare || !rvTotal(c.store) && !c.goal ? '' : '<a class="rv-more td-more" href="review.html">' + esc(rvT("more")) + RV_CHEVRON + '</a>') +
    (rv.saveFails ? '<p class="note rv-save-fail td-note" role="alert">' + esc(rvT("saveFail")) + '</p>' : '');
}
// What the card's buttons do. own: what the page does itself (Home goes there for it).
function rvTodayWire(panel, c, own){
  var G = window.TPGoals, go = function(h){ window.location.href = "review.html" + h; };
  var acts = {
    review: function(){ rvOpen(); }, more: function(){ rvOpen(true); },
    learn: function(){ var n = rvNow(c); G.studyIn(c.goal, n.next); },
    first: function(){ G.studyIn({ tr: rvTranslation() }, [RV_FIRST]); },
    another: function(){ var k = rvAnother(c.store), r = c.store.r[Object.keys(c.store.r)[0]]; G.studyIn({ tr: r && rvValidTr(r.tr) ? r.tr : rvTranslation() }, [k]); },
    on: function(){ rvSwitch(true); }, off: function(){ rvSwitch(false); },
    test: function(){ go("#test"); }, edit: function(){ go("#edit"); }, newplan: function(){ go("#new"); }
  };
  panel.querySelectorAll("[data-act]").forEach(function(b){ var f = (own || {})[b.getAttribute("data-act")] || acts[b.getAttribute("data-act")]; if (f) b.onclick = f; });
}
// Short, and about keeping what one has: the verse a newcomer finds chosen in the game. Any other is a tap away there.
var RV_FIRST = "3:11";
var RV_BACK = '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M12.7 6.1A5 5 0 1 0 13 8.6M13 2.6v3.6H9.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// ── Reviews on or off (v2.650.0) ── the owner, 28 Dec 2026: "toggle the dynamic planner … or if they want to have just the planned studies. if they
// toggle off, allow briefly appearing and disappearing Undo button. Can also be toggled on somewhere. And if they have no dynamic planner or study plan, then
// the create study plan can just be appended to the right of Origin's Open Origin button". Off: the card holds the plan alone, and with no plan either
// there is no card on Home (body.no-today, home.css). On "Your verses" (review-page.js) and in Settings it is switched on again. Nothing learned is touched.
function rvOff(){ return typeof reviewsOn === "function" && !reviewsOn(); }
var rvGlides = false;   // while it glides, a card that goes keeps its words: glide.js shows a picture of it closing
function rvSwitch(on){
  var act = function(){ reviewsSet(on); if (!on) rvUndo(); else if (rvGone) rvGone(); };
  var calm = document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // On Home the shelves below glide to where they stand now, up when the card gets shorter, down again on Undo (glide.js); its presses aren't glided otherwise.
  var card = document.getElementById("todayPanel"), main = card && document.getElementById("homeMain");
  if (!calm && main && window.TPGlide){ var own = main.hasAttribute("data-glide"); if (!own) main.setAttribute("data-glide", ""); rvGlides = true; try { TPGlide.around(card, act); } finally { rvGlides = false; if (!own) main.removeAttribute("data-glide"); if (card.classList.contains("hidden")) card.innerHTML = ""; } return; }
  if (calm || !document.startViewTransition){ act(); return; }
  try { var t = document.startViewTransition(act); [t.ready, t.finished].forEach(function(q){ q.catch(function(){}); }); } catch(e){ act(); }
}
// An Undo that goes by itself: six seconds, longer while a mouse or the keyboard rests on it, twenty at most (home-room.js, the garage behind Home, uses it too).
var RV_STAY = 6000, RV_MOST = 20000, rvGone = null;
function rvWaitUndo(u, b, over){
  var t0 = performance.now(), left = RV_STAY, was = t0, U = setInterval(function(){
    var t = performance.now(), held = document.hidden || u.matches(":hover, :active") || b.matches(":focus-visible");
    if (!held) left -= Math.min(400, t - was); was = t;
    if (left <= 0 || t - t0 > RV_MOST && !document.hidden){ clearInterval(U); over(); }
  }, 100);
  return function(){ clearInterval(U); };
}
function rvUndo(){
  if (rvGone) rvGone();
  var keys = document.getElementById("homeKeys"), hr = document.getElementById("hrUndo"), row = !!keys && !document.body.classList.contains("home-page") && (!hr || hr.hidden);      // Home's own row, but not over its garage
  var foot = row ? keys : document.createElement("div"), u = document.createElement("div"), stop;
  u.className = "home-undo"; u.innerHTML = '<span role="status"></span><button type="button"></button>';
  var b = u.querySelector("button"), words = function(){ u.querySelector("span").innerHTML = "<b>" + esc(RRG.t("rv.backGone")) + "</b> <small>" + esc(RRG.t("rv.backWhere")) + "</small>"; b.textContent = RRG.t("home.roomUndo"); };
  if (row) keys.classList.add("undoing"); else { foot.className = "undo-foot" + (hr && !hr.hidden ? " over" : ""); document.body.appendChild(foot); document.body.classList.add("has-undo-foot"); }
  foot.appendChild(u); words();
  // never over the switch that was just pressed
  var sw = document.querySelector("[data-rv-back]"), low = !row && sw ? sw.closest("label").getBoundingClientRect().bottom - u.getBoundingClientRect().top + 12 : 0; if (low > 0) window.scrollBy(0, low);
  document.addEventListener("tp-lang-change", words);
  rvGone = function(){
    rvGone = null; stop(); document.removeEventListener("tp-lang-change", words);
    var had = u.contains(document.activeElement); if (row){ u.remove(); if (!hr || hr.hidden) keys.classList.remove("undoing"); } else { foot.remove(); document.body.classList.remove("has-undo-foot"); }
    if (had){ var f = document.querySelector(".td-off, [data-rv-back], .tile-plan"); if (!f || f.checkVisibility && !f.checkVisibility()) f = document.getElementById("homeMain"); if (f) f.focus({ preventScroll: true }); }
  };
  stop = rvWaitUndo(u, b, function(){ if (rvGone) rvGone(); });
  b.onclick = function(){ rvSwitch(true); };
  b.focus({ preventScroll: true });
}
window.TPUndo = { wait: rvWaitUndo };
function rvBare(none){ document.body.classList.toggle("no-today", none); try { if (none) localStorage.setItem("tp_home_bare", "1"); else localStorage.removeItem("tp_home_bare"); } catch(e){} }
function rvPaint(panel){
  var c = { store: rv.store, goal: rv.goal, today: rv.today, off: rvOff() }, none = c.off && !c.goal;
  rvBare(none);
  if (none){ panel.classList.add("hidden"); panel.classList.remove("is-held"); if (!rvGlides) panel.innerHTML = ""; return; }
  rvDraw(panel, rvTodayHTML(c));      // only what differs from the card that stands there
  panel.classList.add("td-card");
  panel.classList.remove("hidden");
  rvTodayWire(panel, c);
  if (!c.old && !rv.saveFails) try { localStorage.setItem(RV_LAST_KEY, JSON.stringify({ o: rv.owner, t: Date.now(), s: rv.owner === "guest" ? null : rv.store, g: rv.goal || null })); } catch(e){}
  if (rv.wish && !c.old){ var b = panel.querySelector('[data-act="' + rv.wish + '"]'); rv.wish = ""; panel.querySelectorAll("[aria-busy]").forEach(function(x){ x.removeAttribute("aria-busy"); }); if (b) b.click(); }
}
// ── The card as it was (the owner, 30 Dec 2026: "Ui flickering in 13 pages home") ──
// Home came back with "Loading your verses…" for two seconds, though this device had shown them a moment before. What the card was
// drawn from is kept on the device, for the account that stands in the bar and nobody else: signing out or another account drops it.
// It is drawn with today's date in the first picture, and once the account has answered only what changed is changed. A press on a button
// that needs the verses waits for them. The fresh start clears it (fresh.js).
function rvDraw(el, html){ if (RRG.draw) RRG.draw(el, html); else el.innerHTML = html; }
var RV_LAST_KEY = "tp_today";
function rvLastCard(){
  var who = RRG.bootOwner ? RRG.bootOwner() : "", was = null; if (!who) return null;
  try { was = JSON.parse(localStorage.getItem(RV_LAST_KEY) || "null"); } catch(e){}
  if (!was || was.o !== who) was = null;
  var store = who === "guest" ? rvGuestLoad() : was && was.s; if (!store || !store.r || typeof store.r !== "object") return null;
  return { owner: who, store: store, goal: was && was.g || null, today: rvDay(Date.now()), off: rvOff(), old: true };
}
function rvPaintLast(panel){
  var c = rvLastCard(); if (!c || c.off && !c.goal) return false;
  try { rvDraw(panel, rvTodayHTML(c)); } catch(e){ panel.innerHTML = ""; return false; }
  panel.classList.add("td-card"); panel.classList.remove("hidden"); rv.was = c.owner;
  var wait = {}; ["review", "more", "learn", "first", "another", "on", "off"].forEach(function(a){ wait[a] = function(){ rv.wish = a; this.setAttribute("aria-busy", "true"); }; });
  rvTodayWire(panel, c, wait); return true;
}
function rvRenderCard(){
  var panel = document.getElementById("todayPanel");
  if (!panel) return Promise.resolve();
  if (!rvActive()){
    // v2.89.0: Home holds this card's place while the account loads
    // (home.html); hide it only once we know there is no card to show.
    if (!(panel.classList.contains("is-held") && rvHasRRG() && !RRG.ready)) panel.classList.add("hidden");
    rv.owner = null; return Promise.resolve();
  }
  var owner = rvOwner(), gen = ++rv.gen;
  if (owner !== rv.owner){
    // A different player: never show the last one's numbers.
    rv.store = null; rv.saveFails = 0; rv.goal = null;
    if (rv.was !== owner){ panel.classList.remove("td-card"); rv.wish = "";
    panel.innerHTML = '<h2>' + rvIc("calendar") + esc(rvT("todayH")) + '</h2><p class="rv-counts" data-tp-loading>' + esc(rvT("loadingCard")) + '</p>'; }
    rv.was = "";
    if (!document.body.classList.contains("no-today")) panel.classList.remove("hidden");
  }
  // The plan comes with the verses, so the right half is drawn once. Without it the card still says what to do.
  var G = window.TPGoals;
  return Promise.all([rvLoad(), G ? G.load().catch(function(){ return null; }) : {}]).then(function(all){
    var res = all[0];
    if (gen !== rv.gen || res.owner !== rvOwner()) return;
    rv.store = res.store; rv.owner = res.owner;
    if (all[1]) rv.goal = G ? G.active(all[1]) : null;
    if (window.TPBell) TPBell.dues(rv.store);   // v2.318.0: how many are due, for the bell
    rvPaint(panel);
    var g = rv.goal, keep = g && G.todayToKeep(g, G.plan(g, rv.today, G.learned(g, rv.store)), rv.today);
    if (keep) G.patch(g, { today: keep }).catch(function(){});
  }).catch(function(err){
    if (gen !== rv.gen) return;
    if (rv.store && rv.owner === rvOwner()){ rvPaint(panel); return; }
    // Couldn't read this account's reviews: say so and offer a retry
    // (never show numbers we couldn't read). ?rvdebug adds the reason.
    var why = "";
    try { if (/[?&]rvdebug\b/.test(window.location.search)) why = '<p class="note rv-debug">' + esc((err && (err.code || err.message)) || String(err)) + '</p>'; } catch(e){}
    panel.innerHTML = '<h2>' + rvIc("calendar") + esc(rvT("todayH")) + '</h2><p class="rv-counts">' + esc(rvT("loadCardFail")) + '</p>' + why +
      '<div class="btn-row"><button type="button" id="rvRetry">' + esc(rvT("retry")) + '</button></div>';
    panel.classList.remove("hidden");
    var rb = document.getElementById("rvRetry");
    if (rb) rb.onclick = function(){ rv.owner = null; rvRenderCard(); };
  });
}

var RV_CHEVRON = '<svg class="rv-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// "1:4", "1:5", "1:6", "1:9" → "Revelation 1:4–6, 1:9".
function rvRefList(keys){
  var runs = [], cur = null;
  rvSortKeys(keys || []).forEach(function(k){
    var p = rvKeyParts(k);
    if (cur && ((p[0] === cur.e[0] && p[1] === cur.e[1] + 1) || (p[0] === cur.e[0] + 1 && p[1] === 1))) cur.e = p;
    else { cur = { s: p, e: p }; runs.push(cur); }
  });
  return runs.map(function(r, i){
    var a = r.s[0] + ":" + r.s[1];
    var b = r.e[0] !== r.s[0] ? r.e[0] + ":" + r.e[1] : String(r.e[1]);
    if (i) return r.e[0] === r.s[0] && r.e[1] === r.s[1] ? a : a + "–" + b;
    return r.e[0] === r.s[0] && r.e[1] === r.s[1] ? rvT("ref", { c: r.s[0], v: r.s[1] }) : rvT("refRange", { a: a, b: b });
  }).join(", ");
}
// The goal's passage: whole chapters read "Revelation 1–3".
// Revelation has 22 chapters: a plan from 1:1 to the last verse of 22 is the whole book.
var RV_BOOK_CH = 22;
function rvGoalPassage(g){
  var counts = String(g.vc || "").split(","), last = parseInt(counts[counts.length - 1], 10) || 0;
  if (g.c1 === 1 && g.v1 === 1 && counts.length === RV_BOOK_CH && g.v2 === last) return rvT("wholeBook");
  if (g.v1 === 1 && g.v2 === last) return g.c1 === g.c2 ? rvT("chapOne", { c: g.c1 }) : rvT("chapRange", { a: g.c1, b: g.c2 });
  if (g.c1 === g.c2 && g.v1 === g.v2) return rvT("ref", { c: g.c1, v: g.v1 });
  return rvT("refRange", { a: g.c1 + ":" + g.v1, b: g.c2 !== g.c1 ? g.c2 + ":" + g.v2 : String(g.v2) });
}
// ── The review sheet ──
function rvSheet(){
  var el = document.getElementById("rvSheet");
  if (el) return el;
  el = document.createElement("div");
  el.id = "rvSheet";
  el.className = "rv-sheet hidden";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "rvSheetH");
  document.body.appendChild(el);
  document.addEventListener("keydown", function(e){   // wherever the focus is, as in every sheet
    if (e.key === "Escape" && !el.classList.contains("hidden")){ e.preventDefault(); rvClose(); }
  });
  el.addEventListener("keydown", function(e){
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)){
      e.preventDefault();
      var b = document.getElementById(rv.checked ? "rvNext" : "rvCheck");
      if (b) b.click();
    }
  });
  return el;
}
// The sheet's card, new or changed: in one quiet movement (soft.js).
function rvFill(el, html){ if (window.TPSoft) TPSoft.fill(el, html); else el.innerHTML = html; }
function rvOpen(more){
  if (!rv.store) return;
  rv.today = rvDay(Date.now());
  more = more === true || !rvPortion(rv.store, rv.today).now.length;
  rv.queue = rvPortion(rv.store, rv.today, more).now;
  if (!rv.queue.length) return;
  rv.sitting = (rv.sitting || 0) + 1;
  rv.n = rv.queue.length; rv.again = []; rv.second = false;
  rv.i = 0; rv.passed = 0; rv.near = 0; rv.failed = 0; rv.tried = 0; rv.paid = 0; rv.told = 0; rv.checked = false; rv.trSel = {};
  var el = rvSheet();
  rvFill(el, '<div class="rv-card"><p class="rv-loading">…</p></div>');
  el.classList.remove("hidden");
  document.documentElement.classList.add("rv-open");
  sfx("open");
  rvText(rvTrOf(rv.queue[0])).then(function(){ rvShowVerse(); }).catch(function(){
    rvFill(el, '<div class="rv-card">' + rvTop() + '<p class="rv-lead">' + esc(rvT("loadFail")) + '</p></div>');
    rvWireClose();
  });
}
// One version's chapters, loaded once and kept for the sitting.
function rvText(tr){
  if (rv.texts[tr]) return Promise.resolve(rv.texts[tr]);
  return rvLoadText(tr).then(function(ch){ rv.texts[tr] = ch; return ch; });
}
function rvTop(i, n){
  var plain = n && !rv.second;      // while verses are asked, a bar says how far along it is
  return '<div class="rv-top"><h2 id="rvSheetH"' + (plain ? ' class="rv-vh"' : '') + '>' + esc(rvT(rv.second && n ? "againH" : "sheetH")) + '</h2>' +
    (n ? '<span class="rv-way" aria-hidden="true"><i style="width:' + Math.round(100 * i / n) + '%"></i></span><span class="rv-progress">' + esc(rvT("progress", { i: i, n: n })) + '</span>' : '') +
    '<button type="button" class="rv-close" id="rvClose" aria-label="' + esc(rvT("close")) + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button></div>';
}
function rvWireClose(){
  var c = document.getElementById("rvClose");
  if (c) c.onclick = rvClose;
}
function rvVerHTML(key){
  var cur = rvTrOf(key);
  return '<div class="rv-ver"><p class="rv-ver-line"><span id="rvVerNow">' + esc(rvVerName(cur)) + '</span> <button type="button" class="rv-ver-change" id="rvVerOpen" aria-expanded="false" aria-controls="rvVerPick">' + esc(rvT("verChange")) + '</button></p>' +
    '<div id="rvVerPick" hidden><div class="tp-seg wide" role="group" aria-label="' + esc(rvT("verLabel")) + '">' +
    RV_VERSIONS.map(function(t){
      return '<button type="button" class="rv-ver-btn' + (t === cur ? ' on' : '') + '" id="rvVer_' + t + '" data-tr="' + t + '" aria-pressed="' + (t === cur) + '">' + esc(rvVerName(t)) + '</button>';
    }).join("") + '</div>' +
    '<p class="note rv-ver-hint" id="rvVerHint">' + esc(rvT("verHint")) + '</p></div></div>';
}
function rvWireVer(key){
  var o = document.getElementById("rvVerOpen"), pick = document.getElementById("rvVerPick");
  if (o) o.onclick = function(){ pick.hidden = !pick.hidden; o.setAttribute("aria-expanded", String(!pick.hidden)); };
  RV_VERSIONS.forEach(function(t){
    var b = document.getElementById("rvVer_" + t);
    if (!b) return;
    b.onclick = function(){
      if (rv.checked) return;
      rv.trSel[key] = t;
      RV_VERSIONS.forEach(function(u){
        var x = document.getElementById("rvVer_" + u);
        if (!x) return;
        x.setAttribute("aria-pressed", String(u === t));
        x.classList.toggle("on", u === t);
      });
      var r = rv.store && rv.store.r[key];
      var was = r && rvValidTr(r.tr) ? r.tr : rvTranslation();
      var h = document.getElementById("rvVerHint");
      if (h){ h.textContent = t === was ? rvT("verHint") : rvT("verSaved", { name: rvVerName(t) }); h.classList.toggle("is-news", t !== was); }
      document.getElementById("rvVerNow").textContent = rvVerName(t);
      rvText(t).catch(function(){});
    };
  });
}
function rvShowVerse(){
  var key = rv.queue[rv.i], p = rvKeyParts(key);
  rv.checked = false;
  var el = rvSheet();
  rvFill(el, '<div class="rv-card">' + rvTop(rv.i + 1, rv.queue.length) +
    '<p class="rv-ref">' + esc(rvT("ref", { c: p[0], v: p[1] })) + '</p>' +
    (rv.second ? '<p class="note rv-again">' + esc(rvT("againP")) + '</p>' : rvVerHTML(key)) +
    '<label class="rv-label rv-vh" for="rvInput">' + esc(rvT("prompt")) + '</label>' +
    '<textarea id="rvInput" rows="5" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="' + esc(rvT("rule")) + '"></textarea>' +
    '<div id="rvResult" class="rv-result hidden" aria-live="polite"></div>' +
    '<div class="btn-row rv-actions" id="rvActions">' +
      '<button type="button" class="primary" id="rvCheck">' + esc(rvT("check")) + '</button>' +
      '<button type="button" id="rvDontKnow">' + esc(rvT("dontKnow")) + '</button>' +
    '</div></div>');
  rvWireClose();
  rvWireVer(key);
  rvText(rvTrOf(key)).catch(function(){});
  document.getElementById("rvCheck").onclick = function(){ rvCheck(false); };
  document.getElementById("rvDontKnow").onclick = function(){ rvCheck(true); };
  var t = document.getElementById("rvInput");
  rvTyped(t);
  try { t.focus(); } catch(e){}
}
// v2.397.0 (the owner, 26 Dec 2026): reviews and mock tests refuse pasted words, as a race does.
// Speaking them stays fine here: studying isn't a race.
function rvTyped(box){
  if (window.TPTyped && box) TPTyped.watch(box, function(){
    document.documentElement.style.setProperty("--rv-say", Math.round(box.getBoundingClientRect().bottom - 58) + "px");
    RRG.toast(RRG.t("sd.typedOnly"));
  }, { voice: true });
}
function rvMarksHTML(targetTokens, grade){
  return targetTokens.map(function(t, i){
    var mk = grade.marks[i];
    if (mk.status === "correct") return esc(t.raw);
    return RRG.markedWordHTML(t.raw, mk);
  }).join(" ");
}
// Saves one verse's result and returns its new record at once (the
// sheet never waits on the network). Guests: the device store, re-read
// first in case another tab reviewed. Signed in: a transaction on that
// one verse's record; if it fails, the card says so and the verse stays
// as it was on the server, so it simply comes back.
// v2.358.0: answered today already, in another tab or on another device: that
// answer stands. The second one used to move the verse up once more, so it
// came back in 7 days after one good day in place of 3.
function rvAnswered(r, today){ return !!r && typeof r.d === "number" && r.d > today && !!r.t && rvDay(r.t) === today; }
// Earned: an account gets it, a guest hears that an account keeps such things (app-common.js says it once a visit).
function rvEarn(had){ if (!had && RRG.unlockAchievement && rvGritDone(rv.store)) RRG.unlockAchievement("rv_grit"); }
function rvSave(key, ok, tr){
  var had = rvGritDone(rv.store || rvEmpty()), rec = rvSaveOne(key, ok, tr);
  rvEarn(had);
  return rec;
}
function rvSaveOne(key, ok, tr){
  var today = rvDay(Date.now()), now = Date.now();
  if (!RRG.user){
    rv.store = rvGuestLoad();
    if (rvAnswered(rv.store.r[key], today)) return rv.store.r[key];
    var rg = rvApply(rv.store, key, ok, today, now, tr);
    rvGuestSave(rv.store);
    if (window.TPBell) TPBell.dues(rv.store);
    return rg;
  }
  var uid = RRG.user.uid;
  var rec = rvApply(rv.store, key, ok, today, now, tr);
  if (window.TPBell) TPBell.dues(rv.store);
  try {
    rvStatsRef(uid).child("review/" + key).transaction(function(cur){
      var one = rvEmpty();
      if (rvAnswered(cur, today)) return cur;
      if (cur && typeof cur === "object") one.r[key] = cur;
      return rvApply(one, key, ok, today, now, tr);
    }).then(function(res){
      if (!res || !res.committed) throw new Error("not committed");
      // v2.63.0: keep the public holding-strong number in step.
      try { if (RRG.syncTrackers) RRG.syncTrackers(); } catch(e){}
    }).catch(function(){
      rv.saveFails++;
      var note = document.getElementById("rvResult");
      if (note && rv.queue[rv.i] === key) note.insertAdjacentHTML("beforeend", '<p class="note rv-save-fail" role="alert">' + esc(rvT("saveFail")) + '</p>');
    });
  } catch(e){ rv.saveFails++; }
  return rec;
}
// v2.616.0: Check on an empty box used to count as a miss, all red, and set the verse back to the first day: one slip of the
// finger. Now it asks. Mock tests do the same.
function rvEmptyBox(box){
  if (!box || tokeniseWords(box.value).length) return false;
  document.documentElement.style.setProperty("--rv-say", Math.round(box.getBoundingClientRect().bottom - 58) + "px");
  RRG.toast(rvT("emptyBox"));
  try { box.focus(); } catch(e){}
  return true;
}
function rvCheck(gaveUp){
  if (rv.checked || (!gaveUp && rvEmptyBox(document.getElementById("rvInput")))) return;
  rv.checked = true;
  var key = rv.queue[rv.i], tr = rvTrOf(key), sitting = rv.sitting, mark = function(){
    if (gaveUp || rvJudgeKey(key, tr).ok) return rvGrade(key, tr, gaveUp);
    // Not right in its own version: the other two are fetched, once, and may say otherwise. Without a line its own decides.
    var rest = RV_VERSIONS.filter(function(u){ return !rv.texts[u]; }), once = false, go = function(){ if (!once && rv.sitting === sitting){ once = true; rvGrade(key, tr, false); } };      // closed meanwhile: the verse simply stays due
    if (!rest.length) return go();
    setTimeout(go, 2500);
    Promise.all(rest.map(function(u){ return rvText(u).catch(function(){}); })).then(go);
  };
  if (rv.texts[tr]) return mark();
  rvText(tr).then(mark).catch(function(){
    rv.checked = false;
    var res = document.getElementById("rvResult");
    if (res){ res.innerHTML = '<p class="note rv-save-fail" role="alert">' + esc(rvT("loadFail")) + '</p>'; res.classList.remove("hidden"); }
  });
}
function rvJudgeKey(key, tr){
  var texts = {}; RV_VERSIONS.forEach(function(u){ if (rv.texts[u]) texts[u] = rvVerseText(rv.texts[u], key); });
  return rvJudge((document.getElementById("rvInput") || {}).value || "", texts, tr);
}
function rvWait(){ return rvPortion(rv.store || rvEmpty(), rvDay(Date.now()), true); }
function rvGrade(key, tr, gaveUp){
  var input = document.getElementById("rvInput"), second = rv.second;
  var j = gaveUp ? { tr: tr, ok: false, look: null, target: tokeniseWords(rvVerseText(rv.texts[tr], key)) } : rvJudgeKey(key, tr);
  var ok = j.ok, near = !!j.look, grade = j.grade, tried = !gaveUp && (ok || rvTried(grade)), rec = null, say;
  if (!second){
    // Right in another version: from now on it is reviewed in that one. A slip or a miss changes no version.
    rec = rvSave(key, ok || (near ? "near" : false), ok ? j.tr : tr);
    if (ok) rv.passed++; else if (near) rv.near++; else { rv.failed++; rv.again.push(key); }
    if (tried) rv.tried++;
  }
  sfx(ok ? "correct" : gaveUp || near || second ? "flick" : "wrong");   // v2.459.0: not remembering is no mistake: no buzz, no red, the verse as it is
  if (input) input.readOnly = true;
  ["rvVerOpen", "rvVerPick"].forEach(function(id){ var x = document.getElementById(id); if (x) x.hidden = true; });      // marked: it's settled now
  if (second) say = rvT(ok ? "againYes" : "againNo");
  else if (ok) say = rvT(j.tr === tr ? "passed" : "passedIn", { n: RV_GAPS[rec.b - 1], name: rvVerName(j.tr) });
  else if (near) say = rvT("near", { k: grade.correct + grade.misspelt, t: grade.total, n: rec.d - rvDay(Date.now()) });
  else say = gaveUp ? rvT("hereAgain") : tried ? rvT("missedAgain", { k: grade.correct + grade.misspelt, t: grade.total }) : rvT("missedVA");
  var soft = near || second, res = document.getElementById("rvResult");
  res.innerHTML = '<p class="rv-verdict ' + (ok ? "rv-pass" : near ? "rv-near" : gaveUp || second ? "rv-here" : "rv-miss") + '">' + esc(say) + '</p>' +
    '<p class="rv-text' + (soft ? " rv-soft" : "") + '">' + (gaveUp ? esc(j.target.map(function(t){ return t.raw; }).join(" ")) : rvMarksHTML(j.target, grade)) + '</p>' +
    (gaveUp || soft || (ok && !grade.misspelt) ? '' : '<p class="note rv-legend">' + esc(rvT("legend")) + '</p>');
  res.classList.remove("hidden");
  var last = rv.i >= rv.queue.length - 1, more = last && !second ? rv.again.length : 0;
  document.getElementById("rvActions").innerHTML =
    '<button type="button" class="primary" id="rvNext">' + esc(more ? rvT(more === 1 ? "againGo" : "againGoN", { n: more }) : last ? rvT("finish") : rvT("next")) + '</button>';
  var nb = document.getElementById("rvNext");
  nb.onclick = function(){
    if (last && !more) return rvDone();
    if (more){ rv.queue = rv.again.slice(); rv.i = 0; rv.second = true; } else rv.i++;
    var nt = rvTrOf(rv.queue[rv.i]);
    if (rv.texts[nt]) rvShowVerse(); else rvText(nt).then(rvShowVerse, rvShowVerse);
  };
  try { nb.focus(); } catch(e){}
}
// What the sitting came to, in kind words and without a 0.
function rvSum(){
  var p = rv.passed, q = rv.near, r = rv.failed;
  if (!q && !r) return rvT("doneAll", { p: p });
  if (!p && !q) return rvT("doneNone", { r: r });
  if (!p && !r) return rvT("doneAllQ", { n: q });
  return [p ? rvT("doneP", { n: p }) : "", q ? rvT("doneQ", { n: q }) : "", r ? rvT("doneR", { n: r }) : ""].filter(Boolean).join(" · ");
}
// The next day with reviews: tomorrow, while something still waits.
function rvNextOf(){ var today = rvDay(Date.now()); return rvWait().now.length ? today + 1 : rvNextDay(rv.store || rvEmpty(), today); }
function rvDone(){
  var today = rvDay(Date.now()), w = rvWait(), wait = w.now.length + w.wait, nd = rvNextOf();
  var el = rvSheet();
  rv.second = false;
  rvFill(el, '<div class="rv-card">' + rvTop() +
    '<p class="rv-ref">' + esc(rvT("doneH")) + '</p>' +
    '<p class="rv-lead">' + esc(rvSum()) + '</p>' +
    (wait ? '<p class="rv-counts">' + esc(rvT("wait", { n: wait })) + '</p>' :
      nd !== null && (rv.passed || rv.near || nd > today + 1) ? '<p class="rv-counts">' + esc(rvT("doneNext", { date: rvFmtDay(nd) })) + '</p>' : '') +
    '<p class="sh-line" data-shells-line role="status" hidden></p>' +
    '<div class="btn-row"><button type="button" class="primary" id="rvBack">' + esc(rvT(document.getElementById("todayPanel") ? "backHome" : "backHere")) + '</button>' +
      (wait ? '<button type="button" id="rvMore">' + esc(rvT("moreN", { n: w.now.length })) + '</button>' : '') + '</div></div>');
  rvWireClose();
  document.getElementById("rvBack").onclick = rvClose;
  if (wait) document.getElementById("rvMore").onclick = function(){ rvOpen(true); };
  rvPay(true, nd);
  sfx("finish");
}
// v2.983.0: one verse said out in the world, at its bed in Harvest (field.js): the same review as in Your verses, by the same rules, saved
// and paid the same way. how: true, "near" or false; tried: a real try. One that isn't due yet, or was answered today, changes nothing
// (early: true). Resolves nothing: it answers at once with { rec, was, early }.
function rvSaid(store, owner, key, how, tr, tried){
  var today = rvDay(Date.now()), was = store && store.r[key] ? JSON.parse(JSON.stringify(store.r[key])) : null;
  if (!was || owner !== rvOwner() || was.d > today) return { rec: was, was: was, early: true };
  rv.store = store; rv.owner = owner; rv.today = today;
  var rec = rvSave(key, how, tr), left = rvPortion(rv.store, today).now.length;
  if (rv.store !== store) store.r[key] = rec;      // a guest's store is read anew from the device
  if (window.TPShells) TPShells.review({ n: tried ? 1 : 0, seen: 1, all: !left, next: left ? null : rvNextOf() });
  try { document.dispatchEvent(new CustomEvent("tp-review-closed")); } catch(e){}
  return { rec: rec, was: was, early: false };
}
// Shells by the verse (shells.js): a sitting closed half way pays for what was
// done, the rest pays when it is done, and nothing is counted twice.
function rvPay(all, next){
  var seen = rv.passed + rv.near + rv.failed - rv.told, n = rv.tried - rv.paid;
  if (!window.TPShells || seen < 1) return;
  rv.told += seen; rv.paid += n; TPShells.review({ n: n, seen: seen, all: all, next: next });
}
function rvClose(){
  rv.sitting = (rv.sitting || 0) + 1;
  // Every verse has had its answer: the day's reviews are done, also when somebody leaves in the second round.
  var all = rv.n > 0 && rv.passed + rv.near + rv.failed >= rv.n;
  rvPay(all, all ? rvNextOf() : null);
  var el = document.getElementById("rvSheet");
  if (el) el.classList.add("hidden");
  document.documentElement.classList.remove("rv-open");
  rvRenderCard();
  try { document.dispatchEvent(new CustomEvent("tp-review-closed")); } catch(e){}
  var b = document.getElementById("rvStart");
  if (b) try { b.focus(); } catch(e){}
}

// Wire up once app-common is ready, and on every account change.
function rvBoot(){
  if (!rvHasRRG() || typeof RRG.onChange !== "function") return;
  var held = document.getElementById("todayPanel");
  if (held && !held.innerHTML && !rvPaintLast(held) && held.classList.contains("is-held"))
    held.innerHTML = '<h2>' + rvIc("calendar") + esc(rvT("todayH")) + '</h2><p class="rv-counts" data-tp-loading>' + esc(rvT("loadingCard")) + '</p>';
  // v2.70.2: RRG.onChange also fires for presence, friends and invites;
  // redraw only when the player or whether reviews apply changes (the
  // same fix as the summary page's in v2.70.1). Reviews, the day and
  // other tabs still redraw through the listeners below.
  var lastKey = null;
  RRG.onChange(function(){
    if (RRG.ready && !RRG.user) try { if (/"o":"uid:/.test(localStorage.getItem(RV_LAST_KEY) || "")) localStorage.removeItem(RV_LAST_KEY); } catch(e){}
    var key = (rvActive() ? "on|" : "off|") + (RRG.ready ? rvOwner() : "");
    if (key === lastKey) return;
    lastKey = key;
    rvRenderCard();
  });
  document.addEventListener("tp-lang-change", rvRenderCard);
  document.addEventListener("tp-reviews-change", function(){ var p = document.getElementById("todayPanel"); if (p && rv.store && rv.owner === rvOwner()) rvPaint(p); });
  // A new day (or another tab's review) while Home stays open.
  document.addEventListener("visibilitychange", function(){ if (!document.hidden) rvRenderCard(); });
  window.addEventListener("storage", function(e){ if (e.key === RV_GUEST_KEY) rvRenderCard(); });
  // v2.70.0 (the owner, 23 Dec 2026): the card opens the summary page; its
  // own buttons and links keep their jobs.
  var panel = document.getElementById("todayPanel");
  if (panel) panel.addEventListener("click", function(e){
    var t = e.target;
    if (!rv.store && !rv.was || !t || !t.closest || t.closest("button, a")) return;
    window.location.href = "review.html";
  });
}
// v2.70.0: what the summary page (review-page.js) reuses.
window.TPReview = {
  GAPS: RV_GAPS, SPREAD: RV_SPREAD_PER_DAY, VERSIONS: RV_VERSIONS, CHEVRON: RV_CHEVRON,
  day: rvDay, dayToDate: rvDayToDate, keyParts: rvKeyParts, sortKeys: rvSortKeys, counts: rvCounts, dueKeys: rvDueKeys, portion: rvPortion, grit: rvGrit, ahead: rvAhead, level: rvLevel, VERSES: RV_VERSES, todayHTML: rvTodayHTML, todayWire: rvTodayWire, judge: rvJudge,
  nextDay: rvNextDay, log: rvLog, passed: rvPassed, tokenise: tokeniseWords, grade: gradeRecitation,
  T: rvT, lang: rvLang, esc: esc, fmtDay: rvFmtDay, verName: rvVerName, defaultTr: rvTranslation, refList: rvRefList,
  goalPassage: rvGoalPassage, loadText: rvLoadText, verseText: rvVerseText, marksHTML: rvMarksHTML, typed: rvTyped, emptyBox: rvEmptyBox,
  off: rvOff, switchTo: rvSwitch, said: rvSaid, tried: rvTried,
  hasRRG: rvHasRRG, active: rvActive, owner: rvOwner, load: function(){ return rvLoad().then(function(res){ if (window.TPBell) TPBell.dues(res.store); return res; }); },
  // The summary page starts a review with the store it loaded; closing
  // the sheet tells it to read the store again ("tp-review-closed").
  openReview: function(store, owner, more){ if (!store) return; rv.store = store; rv.owner = owner; rvOpen(more === true); },
  trOf: function(store, key){ var r = store && store.r[key]; return r && rvValidTr(r.tr) ? r.tr : rvTranslation(); }
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", rvBoot);
else rvBoot();
})();
