/* where-places.js · what somebody knows about where a verse stands (What's that verse again?, where.html; Reviews shows it too).
   ─────────────────────────────────────────────────────────────────────
   The owner, 27 Dec 2026: "I also need one more item on the study section other than Origin", and of three ideas this one.

   · It fits in with Reviews: the same gaps (1, 3, 7, 14, 30 days), a miss brings a verse back tomorrow, being late never
     fades it. It is a record of its own, because saying a verse and knowing its place are two things: nothing here
     touches a review, a count or a study plan.
   · A verse's record is one short text, "2.20453.0.20450": how many times in a row it was found (up to 5), the day it is due,
     1 when it was missed last time, the day of the last answer. Days are Reviews' own (local calendar days since 1970).
     Signed in at users/<uid>/stats/where/<ch:v>, which today's rules allow; a guest's stay on the device.
   · The first answer of a day counts. Found again before it is due changes nothing, so practice is free; a miss always counts.
   · An answer waits on the device until the account has it (RRG.kept), also while the account is still loading.
     Sent twice, or from two devices on one day, it is counted once.
   · Asked the easy way (the chapter was given), a found verse comes back after three days at the most: half of its place is known.
   · Three achievements come out of the same record (whEarns), so they count alone and in a room, on every device, and nothing
     new is kept but one line, "hard": the different verses found in a row the hard way, "5:9,2:17". Only an answer that counts
     for its verse counts here, so the same few verses again, on the same day or before they are due, never bring one closer.
   · Three more come out of a round with points (where-points.js; the owner, 28 Dec 2026: "then we can also have achievements for it, and
     beating our own record"), and only where the chapter had to be found too, so the easy way brings none of them. Kept beside
     the verses: "fast" the different verses found while they were worth FAST_AT or more, "all" a round of ALL_MIN with none missed, "up" the days
     and passages one's own best was beaten on. note(["f 5:9", "all", "up 20450 1-1-3-22"], today).
   TPPlaces.store(), answer(key, ok, today, easy, hard), note(list, today), due(store, today), known(store), progress(store), who() */
(function(){
"use strict";
//__WH_PURE_START__
var WH_GAPS = [1, 3, 7, 14, 30], WH_ROUND = 7, WH_AGAIN = 5, WH_LIKE = 0.55, WH_EASY = 2;
function whKey(k){ return /^\d{1,2}:\d{1,2}$/.test(String(k)); }
function whRead(s){
  var m = /^([0-5])\.(\d{1,6})\.([01])\.(\d{1,6})$/.exec(String(s));
  return m ? { b: +m[1], d: +m[2], n: m[3] === "1", a: +m[4] } : null;
}
function whSay(r){ return r.b + "." + r.d + "." + (r.n ? 1 : 0) + "." + r.a; }
// One answer onto one record. Gives the record back as it was when the answer changes nothing.
function whApply(was, ok, today, easy){
  var r = whRead(was), top = easy ? Math.max(WH_EASY, r ? r.b : 0) : WH_GAPS.length;
  if (r && r.a >= today) return was;                 // answered today already, here or on another device
  if (r && ok && r.d > today) return was;            // found again before its day: practice
  var b = ok ? Math.min((r ? r.b : 0) + 1, top) : 0;
  return whSay({ b: b, d: today + (ok ? WH_GAPS[b - 1] : WH_GAPS[0]), n: !ok, a: today });
}
function whOrder(a, b){ var x = a.split(":"), y = b.split(":"); return x[0] - y[0] || x[1] - y[1]; }
// What is ready to be found again, the oldest first.
function whDue(store, today){
  return Object.keys(store).filter(function(k){ var r = whRead(store[k]); return whKey(k) && r && r.d <= today; })
    .sort(function(a, b){ return whRead(store[a]).d - whRead(store[b]).d || whOrder(a, b); });
}
// ── The three achievements ── known for good: found on two different days, one after the other, without a miss between them
var WH_SURE = 2, WH_ROW = 10, WH_VERSES = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
function whRow(s){ return String(s || "").split(",").filter(whKey).slice(0, WH_ROW); }
function whHard(s, k, ok){ var l = whRow(s); if (!ok) return ""; if (l.length < WH_ROW && l.indexOf(k) < 0) l.push(k); return l.join(","); }
/* How far along: land { n, once } of 22 chapters, city the chapter nearest to whole { c, n, once, t }, or null, place { n } of ten.
   "once" is what was found one time: it needs one more day. */
function whProgress(store){
  var sure = {}, once = {}, land = { n: 0, once: 0, t: WH_VERSES.length }, city = null, best = 0;
  Object.keys(store).forEach(function(k){ var r = whRead(store[k]), c = k.split(":")[0], v = +k.split(":")[1]; if (!whKey(k) || !r || r.n || !r.b || !(v >= 1 && v <= WH_VERSES[c - 1])) return; var on = r.b >= WH_SURE ? sure : once; on[c] = (on[c] || 0) + 1; });
  WH_VERSES.forEach(function(t, i){
    var c = i + 1, n = sure[c] || 0, o = once[c] || 0, far = (2 * n + o) / (2 * t);
    if (n) land.n++; else if (o) land.once++;
    if (far > best){ best = far; city = { c: c, n: n, once: o, t: t }; }
  });
  return { land: land, city: city, place: { n: whRow(store.hard).length, once: 0, t: WH_ROW }, all: { n: store.all ? 1 : 0, once: 0, t: 1 }, fast: { n: whFast(store.fast).length, once: 0, t: WH_FAST }, up: { n: whUps(store.up).length, once: 0, t: WH_UPS } };
}
function whEarns(store){
  var p = whProgress(store), out = [];
  if (p.place.n >= p.place.t) out.push("wh_place");
  if (p.land.n >= p.land.t) out.push("wh_land");
  if (p.city && p.city.n >= p.city.t) out.push("wh_city");
  ["all", "fast", "up"].forEach(function(k){ if (p[k].n >= p[k].t) out.push("wh_" + k); });
  return out;
}
// What a round with points brought: true when k was such a note. Each counts once, however often it arrives.
var WH_FAST = 20, WH_FAST_AT = 90, WH_ALL_MIN = 7, WH_UPS = 5, WH_UP_FROM = 20;
function whList(s, re, most){ return String(s || "").split(",").filter(function(x, i, l){ return re.test(x) && l.indexOf(x) === i; }).slice(0, most); }
function whFast(s){ return whList(s, /^\d{1,2}:\d{1,2}$/, WH_FAST); }
function whUps(s){ return whList(s, /^\d{1,6} [\d-]{7,15}$/, WH_UPS); }
function whNote(onto, k){
  if (k === "all"){ onto.all = 1; return true; }
  if (/^f \d/.test(k)){ var l = String(onto.fast || ""); onto.fast = whFast(l + "," + k.slice(2)).join(","); return true; }
  if (/^up \d/.test(k)){ onto.up = whUps(String(onto.up || "") + "," + k.slice(3)).join(","); return true; }
  return false;
}
function whKnown(store){ return Object.keys(store).filter(function(k){ var r = whRead(store[k]); return whKey(k) && r && !r.n && r.b > 0; }); }

// ── Words that read alike ── the same kind of words as in the games, without marks and capitals
function whWords(s){ return String(s).toLowerCase().split(/[\s\-–—]+/).map(function(w){ return w.replace(/[^\p{L}\p{N}]/gu, ""); }).filter(Boolean); }
function whSame(a, b){ return whWords(a).join(" ") === whWords(b).join(" "); }
// How much two verses share, in order: 1 the same words, 0 none.
function whLike(a, b){
  var x = whWords(a), y = whWords(b), d = [], i, j, up, t;
  if (!x.length || !y.length) return 0;
  for (j = 0; j <= y.length; j++) d.push(0);
  for (i = 1; i <= x.length; i++) for (up = 0, j = 1; j <= y.length; j++){ t = d[j]; d[j] = x[i - 1] === y[j - 1] ? up + 1 : Math.max(d[j], d[j - 1]); up = t; }
  return 2 * d[y.length] / (x.length + y.length);
}
/* The verses of a round. First what is ready to be found again, five at most while there is something new; then new ones, those
   the player has learned by heart before the others; then what is known already, the next one due first. Never the same words twice.
   pool: keys, text(key), heart: { "5:9": true }, rand: 0 to 1 */
function whRound(pool, store, today, text, heart, rand, size){
  size = size || WH_ROUND;
  var mix = function(l){ l = l.slice(); for (var i = l.length - 1; i > 0; i--){ var j = Math.floor(rand() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; };
  var inPool = {}; pool.forEach(function(k){ inPool[k] = 1; });
  var due = whDue(store, today).filter(function(k){ return inPool[k]; });
  var fresh = mix(pool.filter(function(k){ return !whRead(store[k]); }));
  fresh = fresh.filter(function(k){ return heart[k]; }).concat(fresh.filter(function(k){ return !heart[k]; }));
  var rest = mix(pool.filter(function(k){ var r = whRead(store[k]); return r && r.d > today; })).sort(function(a, b){ return whRead(store[a]).d - whRead(store[b]).d; });
  var out = [], said = {};
  var take = function(list, most){ list.some(function(k){ if (most <= 0 || out.length >= size) return true; var w = whWords(text(k)).join(" "); if (!w || said[w] || out.indexOf(k) >= 0) return false; said[w] = 1; out.push(k); most--; return false; }); };
  take(due, WH_AGAIN); take(fresh, size); take(due, size); take(rest, size);
  return mix(out);
}
/* The hard way shows a few words out of the verse. The run that fewest other verses have, so there is one place to find; where
   several verses hold it all the same, each of them is right. { say, run }: as it is shown, and the bare words. */
function whHolds(text, run){ return (" " + whWords(text).join(" ") + " ").indexOf(" " + run + " ") >= 0; }
function whPart(k, keys, text, rand, few){
  var raw = String(text(k)).split(/\s+/).filter(Boolean), n = raw.length, len = Math.max(few ? 3 : 5, Math.min(few ? 6 : 9, Math.round(n * 0.35))), best = 1e9, at = [];
  if (n <= len + 2) return { say: raw.join(" "), run: whWords(raw.join(" ")).join(" ") };
  var others = keys.filter(function(x){ return x !== k; }).map(function(x){ return " " + whWords(text(x)).join(" ") + " "; });
  for (var i = 0; i + len <= n; i++){
    var run = " " + whWords(raw.slice(i, i + len).join(" ")).join(" ") + " ", m = others.filter(function(o){ return o.indexOf(run) >= 0; }).length;
    if (m < best){ best = m; at = [i]; } else if (m === best) at.push(i);
  }
  var s = at[Math.floor(rand() * at.length)], cut = raw.slice(s, s + len).join(" ");
  return { say: (s ? "… " : "") + cut + (s + len < n ? " …" : ""), run: whWords(cut).join(" ") };
}
//__WH_PURE_END__
var pure = { progress: whProgress, earns: whEarns, hard: whHard, note1: whNote, FAST: WH_FAST, FAST_AT: WH_FAST_AT, ALL_MIN: WH_ALL_MIN, UPS: WH_UPS, UP_FROM: WH_UP_FROM, VERSES: WH_VERSES, ROW: WH_ROW, GAPS: WH_GAPS, ROUND: WH_ROUND, AGAIN: WH_AGAIN, LIKE: WH_LIKE, read: whRead, apply: whApply, due: whDue, known: whKnown, same: whSame, like: whLike, words: whWords, round: whRound, part: whPart, holds: whHolds, order: whOrder, isKey: whKey };
if (typeof window === "undefined"){ if (typeof module !== "undefined") module.exports = pure; return; }

// ── Whose, and where it is kept ──
var GUEST_KEY = "rrgGuestWhere";
function has(){ return typeof RRG !== "undefined" && !!RRG; }
// "" for a guest, a uid, or that of whoever this device remembers while the account loads
function who(){
  var boot = (window.__rrgBoot || {}).account;
  if (has() && RRG.user) return RRG.user.uid;
  return has() && !RRG._authResolved && boot && boot.uid ? boot.uid : "";
}
function guest(){ try { var s = JSON.parse(localStorage.getItem(GUEST_KEY) || "null"); return s && s.r && typeof s.r === "object" ? s.r : {}; } catch(e){ return {}; } }
// What waits here for the account: one entry a day, { d: day, a: { "5:9": 1, … } } (0 missed, 1 found, 2 found the easy way, 3 found the hard way, 4 the hard way with the chapter given, false missed the hard way), so a long evening never pushes a game's result out of the list.
function waiting(uid){ return has() && RRG.kept ? RRG.kept.of(uid, "where").filter(function(x){ return x.data && x.data.a; }) : []; }
function lay(onto, data){
  Object.keys(data.a).forEach(function(k){
    if (whNote(onto, k) || !whKey(k)) return;
    var a = data.a[k], was = onto[k]; onto[k] = whApply(was, !!a, data.d, a === 2 || a === 4);
    if (onto[k] !== was && (a === false || a >= 3)) onto.hard = whHard(onto.hard, k, !!a);
  });
  return onto;
}
// Everything known now: what the account says, and on top what is still on its way there.
function store(){
  var uid = who(); if (!uid) return guest();
  var st = has() && RRG.user ? RRG.stats : ((window.__rrgBoot || {}).account || {}).stats, out = {}, of = (st || {}).where || {};
  Object.keys(of).forEach(function(k){ if (whKey(k) && whRead(of[k])) out[k] = of[k]; });
  ["hard", "fast", "up"].forEach(function(k){ if (typeof of[k] === "string") out[k] = of[k]; }); if (of.all) out.all = 1;
  waiting(uid).forEach(function(x){ lay(out, x.data); });
  return out;
}
var going = {};
function send(uid, data, ref){
  if (going[ref]) return Promise.resolve();
  going[ref] = true;
  // the account has answered, yes or no: what was answered here meanwhile is still owed
  var over = function(){
    delete going[ref];
    var now = waiting(uid).filter(function(x){ return x.ref === ref; })[0], left = {}, more = false;
    Object.keys(now ? now.data.a : {}).forEach(function(k){ if (!(k in data.a)){ left[k] = now.data.a[k]; more = true; } });
    if (!more) return RRG.kept.done(uid, ref);
    var rest = { d: data.d, a: left };
    RRG.kept.keep(uid, "where", ref, rest);
    return send(uid, rest, ref);
  }, wait = function(){ delete going[ref]; RRG.kept.later(ref); };
  try {
    return RRG._db.ref("users/" + uid + "/stats/where").transaction(function(cur){ return lay(Object.assign({}, cur), data); })
      .then(over, function(e){ if (/permission/i.test((e && (e.code || e.message)) || "")) return over(); wait(); });
  } catch(e){ wait(); return Promise.resolve(); }
}
if (has() && RRG.kept) RRG.kept.kind("where", send);
// What the record has earned goes to the account, or tells a guest once that an account keeps it. Asked again it does nothing.
function award(was){
  if (!has() || !RRG.unlockAchievement || (who() && !RRG.user)) return;      // the account is still loading: asked again once it is there
  whEarns(store()).forEach(function(id){ if (RRG.user || (was && was.indexOf(id) < 0)) RRG.unlockAchievement(id); });
}
function answer(key, ok, today, easy, hard){
  var uid = who(), now = store(), to = whApply(now[key], ok, today, easy);
  if (to === now[key]) return whRead(to);
  var had = whEarns(now);
  if (!uid){
    var g = guest(); g[key] = to; if (hard) g.hard = whHard(g.hard, key, ok);
    try { localStorage.setItem(GUEST_KEY, JSON.stringify({ v: 1, r: g })); } catch(e){}
  } else {
    var more = {}; more[key] = ok ? (hard ? 3 : 1) + (easy ? 1 : 0) : hard ? false : 0; owe(uid, today, more);
  }
  award(had);
  return whRead(to);
}
// Today's entry for the account, with this too.
function owe(uid, today, more){
  var ref = "where|" + today, was = waiting(uid).filter(function(x){ return x.ref === ref; })[0], data = { d: today, a: Object.assign({}, was && was.data.a, more) };
  RRG.kept.keep(uid, "where", ref, data);
  if (RRG.user && RRG._db) send(uid, data, ref); else RRG.kept.later(ref);      // the account hasn't loaded yet: it is sent as soon as it has
}
function note(list, today){
  var uid = who(), now = store(), had = whEarns(now), to = Object.assign({}, now), more = {};
  list.forEach(function(k){ whNote(to, k); more[k] = 1; });
  if (["fast", "up", "all"].every(function(k){ return to[k] === now[k]; })) return;
  if (!uid){ var g = guest(); list.forEach(function(k){ whNote(g, k); }); try { localStorage.setItem(GUEST_KEY, JSON.stringify({ v: 1, r: g })); } catch(e){} } else owe(uid, today, more);
  award(had);
}
window.TPPlaces = Object.assign(pure, { award: award, who: who, store: store, answer: answer, note: note, GUEST: GUEST_KEY });
})();
