/* verse-source.js — v2.746.0 · which verses the world of 13 Pages asks: one setting, seen in four places
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026, with a study plan for Revelation 1 to 3 in mind: "a setting where my Revelation verse challenges are just Revelation 1 to 3 …
   that would allow me to attain my goals"; "if a person has a study plan for one chapter or more, automatically change the verse challenges to those
   verses"; "Still implement a switch in the study plan"; and somebody in the village who asks for it: "a specific set of chapters or verses, or based on
   your current study plan. Or go off of all of Revelation 1 to 22".

   Seen in: the line on the verse itself (verse-quest.js, world-verse.js), the switch in the study plan (review-page.js), the guide in the village
   (guide.js). It holds for whatever asks through TPQuest: fishing, the quests, the tree. The merchants of the road keep their own list.

   Kept as the choice "worldVerses" with the account like every other (a guest's on the device), always one of these:
     nothing, or { m: "auto" }      by itself: the plan, once it holds a whole chapter (the same measure as for "Kept my word!"), else all of Revelation
     { m: "plan" }                  chosen: the plan, however short; without one that runs, all of Revelation until there is one again
     { m: "pick", c1, v1, c2, v2 }  chosen chapters or verses
     { m: "all", was }              chosen: all of Revelation. was: what it was before, for the way back
   What somebody chose stands until they change it. A plan that is done, past its date or deleted asks nothing any more, without anything being changed.

     TPVerses.now()                 → { m: "plan" | "pick" | "all", by: "auto" | "hand", goal, r, keys }      what holds, from what is known here
     TPVerses.fresh(ms)             → a promise of the same, once the plan has been read again (at most ms, then what is known)
     TPVerses.choose(v)             v as above; "back": the other one, as on the verse's line
     TPVerses.next(had, rand)       → the verse to ask now                TPVerses.name(s) → "Revelation 1–3"
     TPVerses.progress()            → { n, t, end } of the plan that is asked, or null            TPVerses.learnt(keys)  they were typed whole just now
     document hears "tp-verses-change"
   Checked by tests/check-v2-verse-source.js. */
(function(root){
"use strict";
//__SOURCE_START__
var COUNT = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
function keysOf(r){ var out = []; for (var c = r.c1; c <= r.c2; c++) for (var v = c === r.c1 ? r.v1 : 1, to = c === r.c2 ? Math.min(r.v2, COUNT[c - 1]) : COUNT[c - 1]; v <= to; v++) out.push(c + ":" + v); return out; }
var ALL = keysOf({ c1: 1, v1: 1, c2: 22, v2: 21 });
function range(v){ // a passage as somebody picked it, or null when it can't be one
  var n = v && ["c1", "v1", "c2", "v2"].map(function(k){ return Math.floor(+v[k]); }); if (!n || n.some(function(x){ return !(x >= 1); })) return null;
  if (n[0] > 22 || n[2] > 22 || n[2] < n[0] || n[1] > COUNT[n[0] - 1] || n[3] > COUNT[n[2] - 1] || (n[0] === n[2] && n[3] < n[1])) return null; return { c1: n[0], v1: n[1], c2: n[2], v2: n[3] };
}
function clean(v){ // what is kept, whatever stands there
  var m = v && v.m, r; if (m === "plan") return { m: "plan" }; if (m === "pick" && (r = range(v))) return { m: "pick", c1: r.c1, v1: r.v1, c2: r.c2, v2: r.v2 };
  if (m === "all"){ var w = clean(v.was); return w.m === "plan" || w.m === "pick" ? { m: "all", was: w } : { m: "all" }; } return { m: "auto" };
}
function runs(goal, day){ return !!goal && !goal.done && day <= goal.end; }
/* G: goals.js      day: today as review.js counts */
function source(pref, goal, day, G){
  var p = clean(pref), run = runs(goal, day), all = { m: "all", by: p.m === "all" ? "hand" : "auto", goal: null, r: null, keys: ALL };
  if (p.m === "pick") return { m: "pick", by: "hand", goal: null, r: range(p), keys: keysOf(p) };
  if (run && (p.m === "plan" || (p.m === "auto" && G.hasWholeChapter(goal)))){ var k = G.keys(goal).filter(function(x){ return ALL.indexOf(x) >= 0; }); if (k.length) return { m: "plan", by: p.m === "plan" ? "hand" : "auto", goal: goal, r: null, keys: k }; }
  return all;
}
/* what is kept once somebody has chosen v. All of Revelation with no plan running is no word against a plan: the next one still comes by itself */
function chosen(v, pref, goal, day, G){
  var c = clean(v), s = source(pref, goal, day, G), p = clean(pref); if (c.m !== "all") return c; if (c.was) return c;
  var was = s.m === "pick" ? p : s.m === "plan" ? { m: "plan" } : p.was; if (!was && !runs(goal, day)) return { m: "auto" }; return was ? { m: "all", was: was } : { m: "all" };
}
/* the other one, one tap away: from the plan or the pick to all of Revelation, and back. Null when there is no other */
function other(pref, goal, day, G){
  var s = source(pref, goal, day, G), p = clean(pref); if (s.m !== "all") return chosen({ m: "all" }, pref, goal, day, G);
  if (p.was && (p.was.m === "pick" || runs(goal, day))) return p.was; return runs(goal, day) ? { m: "plan" } : null;
}
/* Which verse comes next. By chance, but what helps the plan comes sooner: what is due for review and today's new verses first, then those still to
   learn, the next ones of the plan before the later; what is known well now and then. The more often one was asked lately, the later it comes, and the
   last few never: [due, today, still to learn at most, known]. had: the verses said lately, the newest last */
var PULL = { due: 6, today: 6, learn: 4, known: 1 };
function next(s, o){
  var keys = s.keys, had = o.had || [], rand = o.rand || Math.random, rest = Math.min(8, Math.floor((keys.length - 1) / 2)), late = rest > 0 ? had.slice(-rest) : [], n = {}, at = 0, sum = 0; had.forEach(function(k){ n[k] = (n[k] || 0) + 1; });
  var L = keys.filter(function(k){ return late.indexOf(k) < 0; }), W = L.map(function(k){
    var w = 1; if (s.m === "plan"){ var r = (o.r || {})[k]; w = r && r.d <= o.day ? PULL.due : (o.learned || {})[k] ? PULL.known : (o.today || []).indexOf(k) >= 0 ? PULL.today : Math.max(PULL.known, PULL.learn * Math.pow(.93, at++)); }
    w /= 1 + 2 * (n[k] || 0); sum += w; return w;
  });
  var x = rand() * sum; for (var i = 0; i < L.length; i++){ x -= W[i]; if (x < 0) return L[i]; } return L[L.length - 1];
}
var CORE = { COUNT: COUNT, ALL: ALL, PULL: PULL, keysOf: keysOf, range: range, clean: clean, runs: runs, source: source, chosen: chosen, other: other, next: next };
//__SOURCE_END__
root.TPVersesCore = CORE; if (typeof module !== "undefined") module.exports = CORE;
if (typeof document === "undefined") return;

var PREF = "worldVerses", OLD = 10 * 60000, plan = null, store = null, of = "", readAt = 0, storeAt = 0, storeDay = 0;
function R(){ return root.TPReview; }
function G(){ return root.TPGoals; }
function me(){ try { return RRG.user ? RRG.user.uid : "guest"; } catch(e){ return "guest"; } }
function day(){ return R().day(Date.now()); }
function pref(){ return rrgPrefGet(PREF, null); }
function told(){ document.dispatchEvent(new CustomEvent("tp-verses-change")); }
/* the plan as it was read last stays on the device, so that without a line, or in the first second, nobody is asked something else */
function kept(v){ var k = "tp_verses_plan|" + me(); try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch(e){} return null; }
function mine(){ if (of !== me()){ of = me(); plan = kept(); store = null; readAt = storeAt = 0; } return plan; }
function now(){ return source(pref(), mine(), day(), G()); }
var going = null, goingOf = "";
function read(){
  mine(); var who = me(); if (!RRG.ready) return Promise.resolve(); if (going && goingOf === who) return going; goingOf = who;
  var p = G().load().then(function(map){
    if (me() !== who) return; var was = JSON.stringify(plan); plan = G().active(map); kept(plan); readAt = Date.now(); if (was !== JSON.stringify(plan)) told();
    if (now().m !== "plan" || (store && storeDay === day() && Date.now() - storeAt < OLD)) return;
    return R().load().then(function(d){ if (me() === who){ store = d.store; storeAt = Date.now(); storeDay = day(); } });
  }).catch(function(){}).then(function(){ if (going === p) going = null; });
  return going = p;
}
function fresh(ms){ return Promise.race([read(), new Promise(function(ok){ setTimeout(ok, ms || 1200); })]).then(now); }
function known(s){ return G().learned(s.goal, store || { r: {} }); }
function pickNext(had, rand){ var s = now(), o = { had: had, rand: rand, day: day() }; if (s.m === "plan" && store){ o.r = store.r; o.learned = known(s); o.today = G().plan(s.goal, o.day, o.learned).todayKeys; } return next(s, o); }
function progress(){ var s = now(); if (s.m !== "plan" || !store) return null; var L = known(s); return { n: s.keys.filter(function(k){ return L[k]; }).length, t: s.keys.length, end: s.goal.end, has: L }; }
function choose(v){
  var p = pref(), g = mine(), c = v === "back" ? other(p, g, day(), G()) : chosen(v, p, g, day(), G()); if (!c) return now();
  if (JSON.stringify(c) !== JSON.stringify(clean(p))) rrgPrefSet(PREF, c); told(); return now();
}
/* typed whole just now: the account is told elsewhere (RRG.versesLearned), here it only shows at once */
function learnt(keys, tr){ if (!store) return; keys.forEach(function(k){ if (!store.r[k]) store.r[k] = { d: day() + 1 }; }); var g = plan; if (g && g.again && tr === g.tr){ var re = String(g.re || "").split(",").filter(Boolean); keys.forEach(function(k){ if (re.indexOf(k) < 0) re.push(k); }); g.re = re.join(","); } }
function name(s){ s = s || now(); return s.m === "all" ? R().goalPassage({ c1: 1, v1: 1, c2: 22, v2: 21, vc: COUNT.join(",") }) : R().goalPassage(s.goal || Object.assign({ vc: COUNT.slice(s.r.c1 - 1, s.r.c2).join(",") }, s.r)); }
rrgWatchPref(PREF, function(v){ if (rrgPrefAdopt(PREF, v)) told(); });
root.TPVerses = { core: CORE, now: now, fresh: fresh, choose: choose, pref: function(){ return clean(pref()); }, plan: function(){ var g = mine(); return runs(g, day()) ? g : null; }, other: function(){ return other(pref(), mine(), day(), G()); }, next: pickNext, progress: progress, learnt: learnt, name: name,
  date: function(d){ return R().dayToDate(d).toLocaleDateString(R().lang() === "ko" ? "ko-KR" : "en-AU", { day: "numeric", month: "short" }); },
  /* the study plan was made, changed or taken away on this page */ told: function(g){ mine(); plan = g || null; kept(plan); store = null; storeAt = 0; told(); } };
})(typeof window !== "undefined" ? window : globalThis);
