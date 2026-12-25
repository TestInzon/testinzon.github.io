/* goals.js — v2.70.0 · study goals
   ─────────────────────────────────────────────────────
   The owner, 23 Dec 2026: "suggest a way for the user to pitch to the site
   that they want to study for e.g. memorising a set of 3 chapters by a
   certain date, and how they can study for that", then a thumbs-up to
   the design, then "allow the user to select when they expect
   themselves to start mocktesting the whole test by (e.g. 1 week before
   exam day, or 3 days before)".

   A goal is one passage, one version and a date to know it by. The
   player also picks which days of the week they can study, about how
   many minutes a day, and how many days before the date the full mock
   tests start (the run-up: 3 days, 1 week, 2 weeks or their own number).

   The plan (gPlan below; tests/check-v2690.js holds the date maths):
   · Every new verse is learned before the run-up starts. Learning
     days are the chosen weekdays from today up to the day before the
     first mock-test day (target date − run-up days).
   · The verses not learned yet are shared out in Bible order over the
     learning days left, as evenly as possible, earlier days taking any
     extra one. Missed days need nothing special: the plan is worked out
     again from what is still to learn and the days still left.
   · Today's verses are kept once shown (goal.today), so learning some
     of them doesn't change today's list.
   · A verse counts as learned once it has a review record (it was
     memorised at least once; review.js keeps it strong after that).
   · About 5 minutes per new verse (G_MIN_PER_VERSE) is the estimate
     behind "this needs about N minutes a day" when the pace is more
     than the minutes the player chose.
   · From the first mock-test day the plan is full mock tests: the
     whole passage, verse by verse, in the goal's version. Passing every
     verse finishes the goal and, when the passage holds at least one
     whole chapter, earns 🗝️ "Kept my word!".

   Days are review.js's local calendar day numbers (days since 1 Jan
   1970 on this device's calendar), so weekday = (day + 4) mod 7 with
   0 = Sunday (1 Jan 1970 was a Thursday).

   Record (users/<uid>/stats/goals/<id>, the player's own stats; guests:
   localStorage "rrgGuestGoals"). Everything a partner would need is in
   the record itself, so a goal can be shared later as it is:
   { v: 1, id, c1, v1, c2, v2, vc: "20,29,22" (verse counts of chapters
     c1…c2 in the goal's version), tr, end: day, mock: days, wd: "12345"
     (weekdays, 0 = Sunday), min: minutes a day, made: day the plan
     starts, at: ms created, today: { d: day, k: "1:4,1:5" },
     tests: "day:passed/total,…", done: day passed (0 = not yet) } */
(function(){
"use strict";
//__GOAL_ENGINE_START__
var G_MIN_PER_VERSE = 5;
var G_RUNUPS = [3, 7, 14];
var G_MINUTES = [10, 15, 20, 30, 45, 60];
function gWeekday(day){ return ((day + 4) % 7 + 7) % 7; }
function gCounts(goal){ return String(goal.vc || "").split(",").map(function(s){ return parseInt(s, 10) || 0; }); }
// The passage's verse keys ("ch:v"), in Bible order.
function gKeys(goal){
  var counts = gCounts(goal), keys = [];
  for (var ch = goal.c1; ch <= goal.c2; ch++){
    var n = counts[ch - goal.c1] || 0;
    var from = ch === goal.c1 ? goal.v1 : 1, to = ch === goal.c2 ? Math.min(goal.v2, n) : n;
    for (var v = from; v <= to; v++) keys.push(ch + ":" + v);
  }
  return keys;
}
// The first mock-test day.
function gMockStart(goal){ return goal.end - goal.mock; }
// Learning days: the chosen weekdays from `from` up to the day before
// the first mock-test day.
function gLearnDays(goal, from){
  var out = [], stop = gMockStart(goal), wd = String(goal.wd || "");
  for (var d = from; d < stop; d++) if (wd.indexOf(String(gWeekday(d))) >= 0) out.push(d);
  return out;
}
// Shares items out over days in order; earlier days take any extra one.
function gSpread(items, days){
  var L = days.length, n = items.length;
  if (!L) return [];
  var base = Math.floor(n / L), extra = n % L, at = 0;
  return days.map(function(d, i){
    var c = base + (i < extra ? 1 : 0), k = items.slice(at, at + c);
    at += c;
    return { d: d, keys: k };
  });
}
function gPlan(goal, today, learned){
  var keys = gKeys(goal), total = keys.length;
  var isL = function(k){ return !!(learned && learned[k]); };
  var rem = keys.filter(function(k){ return !isL(k); });
  var mockStart = gMockStart(goal), plan;
  var snap = goal.today && goal.today.d === today && today < mockStart
    ? String(goal.today.k || "").split(",").filter(function(k){ return keys.indexOf(k) >= 0; }) : null;
  if (snap && snap.length){
    var future = rem.filter(function(k){ return snap.indexOf(k) < 0; });
    plan = [{ d: today, keys: snap }].concat(gSpread(future, gLearnDays(goal, today + 1)));
  } else {
    plan = gSpread(rem, gLearnDays(goal, today));
  }
  plan = plan.filter(function(p){ return p.keys.length > 0; });
  var todayKeys = plan.length && plan[0].d === today ? plan[0].keys : [];
  var perDayMax = 0;
  plan.forEach(function(p){
    // Today's kept list may be partly learned already; count what's left.
    var left = p.d === today ? p.keys.filter(function(k){ return !isL(k); }).length : p.keys.length;
    if (left > perDayMax) perDayMax = left;
  });
  // Behind: the verses the first plan had learned by now, minus the
  // verses actually learned.
  var orig = gSpread(keys, gLearnDays(goal, goal.made));
  var expected = 0;
  orig.forEach(function(p){ if (p.d < today) expected += p.keys.length; });
  var learnedN = total - rem.length;
  var behind = Math.max(0, expected - learnedN);
  var status;
  if (goal.done) status = "done";
  else if (today > goal.end) status = "past";
  else if (today >= mockStart) status = rem.length ? "mockGaps" : "mock";
  else if (!rem.length) status = "learned";
  else if (!plan.length) status = "unrealistic";
  else if (perDayMax * G_MIN_PER_VERSE > goal.min) status = "tight";
  else if (behind > 0) status = "behind";
  else status = "onTrack";
  // v2.85.0 (the owner, 23 Dec 2026: "All yes" to marking spare days): the
  // study days from today with no new verses planned are catch-up days,
  // room to absorb a missed day (the plan is worked out again from what
  // is left, so a missed day's verses move along into them). Only while
  // verses are still to learn.
  var spare = rem.length ? gLearnDays(goal, today).filter(function(d){
    return !plan.some(function(p){ return p.d === d; });
  }) : [];
  return { keys: keys, total: total, learned: learnedN, remaining: rem.length, mockStart: mockStart, plan: plan, spare: spare,
    todayKeys: todayKeys, perDayMax: perDayMax, minutesNeeded: perDayMax * G_MIN_PER_VERSE, behind: behind,
    status: status, testOpen: status === "mock" || status === "mockGaps" || status === "learned" };
}
// What's wrong with a goal before it can be saved ("" = fine).
function gProblem(goal, today){
  if (!goal || !(goal.c1 >= 1) || !(goal.v1 >= 1) || !(goal.c2 >= goal.c1)) return "passage";
  if (goal.c1 === goal.c2 && goal.v2 < goal.v1) return "passage";
  if (!gKeys(goal).length) return "passage";
  if (!(goal.end > today)) return "endPast";
  if (!(goal.mock >= 1)) return "mockMin";
  if (!String(goal.wd || "").length) return "noDays";
  if (gMockStart(goal) <= today) return "runupTooLong";
  if (!gLearnDays(goal, today).length) return "noLearnDays";
  return "";
}
// Today's list to keep, when it isn't kept yet (null = nothing to keep).
function gTodayToKeep(goal, plan, today){
  if (!plan.todayKeys.length) return null;
  if (goal.today && goal.today.d === today) return null;
  return { d: today, k: plan.todayKeys.join(",") };
}
// v2.85.0 (the owner, 23 Dec 2026: "All yes" to mock tests one chapter at a
// time): the passage's verses grouped by chapter, in order.
function gChapters(goal){
  var out = [];
  gKeys(goal).forEach(function(k){
    var c = parseInt(k, 10), last = out[out.length - 1];
    if (last && last.c === c) last.keys.push(k); else out.push({ c: c, keys: [k] });
  });
  return out;
}
// v2.190.0 (the owner, 25 Dec 2026): "Kept my word!" needs a plan that holds
// at least one whole chapter; a plan of a verse or two is still a plan.
function gHasWholeChapter(goal){
  var counts = gCounts(goal);
  return gChapters(goal).some(function(p){ var n = counts[p.c - goal.c1] || 0; return n > 0 && p.keys.length >= n; });
}
// A test entry is "day:passed/total", with "@chapter" when only one
// chapter was tested (no "@": the whole passage).
function gTests(goal){
  return String(goal.tests || "").split(",").filter(Boolean).map(function(s){
    var m = /^(\d+):(\d+)\/(\d+)(?:@(\d+))?$/.exec(s);
    return m ? { d: +m[1], p: +m[2], t: +m[3], c: m[4] ? +m[4] : 0 } : null;
  }).filter(Boolean);
}
// Only a whole-passage test with every verse passed completes the plan
// (and, when it holds a whole chapter, earns "Kept my word!"); a chapter test is practice on the way.
function gAddTest(goal, day, passed, total, ch){
  var list = String(goal.tests || "").split(",").filter(Boolean);
  list.push(day + ":" + passed + "/" + total + (ch ? "@" + ch : ""));
  goal.tests = list.slice(-20).join(",");
  if (!ch && total > 0 && passed === total && !goal.done) goal.done = day;
  return goal;
}
//__GOAL_ENGINE_END__

var TPGoals = {
  MIN_PER_VERSE: G_MIN_PER_VERSE, RUNUPS: G_RUNUPS, MINUTES: G_MINUTES,
  weekday: gWeekday, keys: gKeys, mockStart: gMockStart, learnDays: gLearnDays, spread: gSpread,
  plan: gPlan, problem: gProblem, todayToKeep: gTodayToKeep, tests: gTests, addTest: gAddTest, chapters: gChapters, hasWholeChapter: gHasWholeChapter
};
if (typeof window === "undefined" || typeof document === "undefined") return;
window.TPGoals = TPGoals;

// ── Storage ──
var G_GUEST_KEY = "rrgGuestGoals";
function hasRRG(){ return typeof RRG !== "undefined" && !!RRG; }
function guestAll(){
  try { var s = JSON.parse(window.localStorage.getItem(G_GUEST_KEY) || "null"); return s && s.g && typeof s.g === "object" ? s.g : {}; }
  catch(e){ return {}; }
}
function guestPut(map){ try { window.localStorage.setItem(G_GUEST_KEY, JSON.stringify({ v: 1, g: map })); } catch(e){} }
function ref(uid){ return RRG._db.ref("users/" + uid + "/stats/goals"); }
function valid(g){ return !!g && typeof g === "object" && typeof g.end === "number" && typeof g.c1 === "number" && typeof g.id === "string"; }
// The player's goals as { id: goal }. Signed in: the account's own;
// guests: this device's (kept apart from any account).
TPGoals.load = function(){
  if (!hasRRG() || !RRG.ready) return Promise.resolve({});
  if (!RRG.user){
    var g = guestAll(), out = {};
    Object.keys(g).forEach(function(k){ if (valid(g[k])) out[k] = g[k]; });
    return Promise.resolve(out);
  }
  var uid = RRG.user.uid;
  return ref(uid).once("value").then(function(sn){
    if (!RRG.user || RRG.user.uid !== uid) throw new Error("switched");
    var raw = sn.val() || {}, out = {};
    Object.keys(raw).forEach(function(k){ if (valid(raw[k])) out[k] = raw[k]; });
    return out;
  });
};
// The goal to show: the newest one made.
TPGoals.active = function(map){
  var best = null;
  Object.keys(map || {}).forEach(function(k){ var g = map[k]; if (!best || (g.at || 0) > (best.at || 0)) best = g; });
  return best;
};
TPGoals.save = function(goal){
  if (!RRG.user){ var g = guestAll(); g[goal.id] = goal; guestPut(g); return Promise.resolve(goal); }
  return ref(RRG.user.uid).child(goal.id).set(goal).then(function(){ return goal; });
};
TPGoals.patch = function(goal, fields){
  Object.keys(fields).forEach(function(k){ goal[k] = fields[k]; });
  if (!RRG.user){ var g = guestAll(); g[goal.id] = goal; guestPut(g); return Promise.resolve(goal); }
  return ref(RRG.user.uid).child(goal.id).update(fields).then(function(){ return goal; });
};
TPGoals.remove = function(id){
  if (!RRG.user){ var g = guestAll(); delete g[id]; guestPut(g); return Promise.resolve(); }
  return ref(RRG.user.uid).child(id).remove();
};
TPGoals.newId = function(){ return "g" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); };
// The learned set from a review store: every verse with a record.
TPGoals.learnedFrom = function(store){
  var out = {};
  Object.keys((store && store.r) || {}).forEach(function(k){ out[k] = true; });
  return out;
};
// Hands a passage to Fast & Victorious's pickers (it reads this once on
// load) and opens the game.
TPGoals.studyIn = function(goal, keys){
  if (!keys || !keys.length) return;
  var a = keys[0].split(":"), b = keys[keys.length - 1].split(":");
  try {
    window.sessionStorage.setItem("tpStudyPassage", JSON.stringify({ ver: goal.tr, chapter: +a[0], from: +a[1], endChapter: +b[0], to: +b[1] }));
  } catch(e){}
  window.location.href = "fast-victorious.html";
};
})();
