/* goals.js — v2.206.0 · study goals (since v2.70.0)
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
   · Learning comes first. Learning days are the chosen weekdays from
     today up to the day before the first mock-test day. The mock tests
     start on the day the player chose (target date − mock days), or
     later when the learning needs those days (gPace below).
   · v2.206.0 (the owner, 25 Dec 2026: "is there a way we can still let
     users Save Plan even though their plan seems unrealistic?"): any
     passage with a date from tomorrow on is a plan. A short one keeps
     the date and moves the mock tests, down to the date itself. It keeps
     up to a quarter of its days for them while it is on schedule. When
     none of the chosen weekdays come before the date, every day left is
     a learning day.
   · The verses not learned yet are shared out in Bible order over the
     learning days left, as evenly as possible, earlier days taking any
     extra one. Missed days need nothing special: the plan is worked out
     again from what is still to learn and the days still left.
   · Today's verses are kept once shown (goal.today), so learning some
     of them doesn't change today's list.
   · A verse counts as learned once it has a review record (it was
     memorised at least once; review.js keeps it strong after that).
     With goal.again the player learns the whole passage again: then only
     the verses in goal.re count, recited with every word right in Fast &
     Victorious since the plan was made, in the plan's version
     (rrgGoalRelearn in app-common.js writes them). Reviews, counts and
     achievements are never touched.
   · v2.644.0 (the owner, 28 Dec 2026: "5 mins a verse is good. but if it's
     growing to memorise like 3 verses, rather than 15 mins it could take
     18 mins?"): the first new verse of a day is about 5 minutes, each one
     after it a minute more (5, 6, 7, 8, 9), and from 5 again after five,
     because a round holds five at most (gMinutes). It is the estimate
     behind "this needs about N minutes a day" and behind how many verses
     fit in a day (gFit). A plan made or changed since then has pace: 1.
     One saved before keeps its days and its verses a day, as it was
     paced then: 5 minutes for every verse.
   · v2.646.0 (the owner, 28 Dec 2026: "it needs to be more emphasised when
     the user's plan is unrealistic so the user can be aware their
     current plan will be tough (though not impossible)"): how tough a
     plan is, from the minutes an average study day needs beside the
     minutes chosen (gTough): up to a quarter more is only a little over,
     more than that is tough, more than double is very tough. It says so
     and offers ways out (review-page.js); it never stops a save.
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
     tests: "day:passed/total,…", done: day passed (0 = not yet),
     again: 1 when learned verses are learned again, re: "1:4,1:5",
     pace: 1 when it was made or changed since v2.644.0 (gCap) } */
(function(){
"use strict";
//__GOAL_ENGINE_START__
var G_MIN_FIRST = 5;    // minutes for the first new verse of a round…
var G_MIN_MORE = 1;     // …and how many more for each one after it
var G_RUNUPS = [3, 7, 14];
var G_MINUTES = [10, 15, 20, 30, 45, 60];
var G_MOCK_MAX = 365;   // the most days before the date for "Other"
var G_FAR = 3650;       // the latest date: about ten years on
var G_ROUND = 5;        // new verses handed to Fast & Victorious at a time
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
function gMade(goal, today){ return typeof goal.made === "number" ? Math.min(goal.made, today) : today; }
function gMock(goal){ return Math.max(0, Math.floor(+goal.mock) || 0); }
// The first mock-test day the player chose (never before the plan began).
function gMockStart(goal){ return Math.max(goal.end - gMock(goal), typeof goal.made === "number" ? goal.made : -Infinity); }
// The chosen weekdays from `from` up to the day before `stop`
// (all = true: every day).
function gLearnDays(goal, from, stop, all){
  var out = [], wd = String(goal.wd || "");
  if (typeof stop !== "number") stop = gMockStart(goal);
  for (var d = from; d < stop; d++) if (all || wd.indexOf(String(gWeekday(d))) >= 0) out.push(d);
  return out;
}
// About how many minutes n new verses take, round by round: 5, 11, 18, 26, 35, 40…
function gMinutes(n){
  var sum = 0;
  for (var i = 0; i < n; i++) sum += G_MIN_FIRST + (i % G_ROUND) * G_MIN_MORE;
  return sum;
}
// The other way round: how many new verses fit in so many minutes (one at least).
function gFit(min){ var n = 1; while (gMinutes(n + 1) <= min) n++; return n; }
// How many new verses fit in the minutes the player chose, by the rule the plan was made with.
function gCap(goal){ return goal.pace ? gFit(goal.min) : Math.max(1, Math.floor(goal.min / G_MIN_FIRST)); }
// How tough a plan is that holds more a day than fits the minutes chosen: 0 = not, 1 = a little
// over (18 minutes for 15), 2 = tough, 3 = very tough. Over real plans (one chapter to the whole
// book, one week to a year, 15 or 30 minutes a day) a quarter over is one verse a day too many.
var G_TOUGH = 1.25, G_VERY = 2;
function gTough(need, min){ return need > min * G_VERY ? 3 : need > min * G_TOUGH ? 2 : need > min ? 1 : 0; }
// The learning days for n verses from `today`, and the day the mock tests
// start: the chosen day when the learning fits before it, else as soon as
// it does fit. A tight plan keeps up to a quarter of its days for mock
// tests while it holds its own first pace; once it is later than that,
// learning may run up to the date itself.
function gPace(goal, today, n){
  var want = gMockStart(goal), made = gMade(goal, today);
  if (!n) return { start: want, days: gLearnDays(goal, today, want), all: false };
  var last = goal.end - Math.min(gMock(goal), Math.floor((goal.end - made) / 4));
  var all = false, days = gLearnDays(goal, today, goal.end);
  if (!days.length){ all = true; days = gLearnDays(goal, today, goal.end, true); }
  if (!days.length) return { start: goal.end, days: [], all: false };
  // The mock tests start the day after the last learning day that is used.
  var need = Math.ceil(n / gCap(goal)), start = Math.max(want, days[days.length - 1] + 1);
  var fits = days.length >= need ? Math.max(want, days[need - 1] + 1) : Infinity;
  if (fits <= last) start = fits;
  else {
    var before = days.filter(function(d){ return d < last; });
    if (before.length){
      var first = gLearnDays(goal, made, last, all).length;
      if (Math.ceil(n / before.length) <= Math.ceil(gKeys(goal).length / Math.max(1, first))) start = Math.max(want, before[before.length - 1] + 1);
    }
  }
  return { start: start, days: days.filter(function(d){ return d < start; }), all: all };
}
// The first date that gives n verses the minutes a day and the mock-test
// days the player chose. 0 = none within G_FAR.
function gBetterEnd(goal, today, n){
  var need = Math.ceil(n / gCap(goal)), wd = String(goal.wd || ""), d = today - 1;
  while (need > 0 && d < today + G_FAR){ d++; if (wd.indexOf(String(gWeekday(d))) >= 0) need--; }
  var end = Math.max(d + 1 + gMock(goal), today + 1);
  return need > 0 || end > today + G_FAR ? 0 : end;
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
// What counts as learned for this plan: every verse with a review record,
// or, when the player chose to learn them again, only the ones since.
function gLearned(goal, store){
  var out = {};
  if (goal && goal.again) String(goal.re || "").split(",").forEach(function(k){ if (k) out[k] = true; });
  else Object.keys((store && store.r) || {}).forEach(function(k){ out[k] = true; });
  return out;
}
function gPlan(goal, today, learned){
  var keys = gKeys(goal), total = keys.length, at = {};
  keys.forEach(function(k){ at[k] = true; });
  var isL = function(k){ return !!(learned && learned[k]); };
  var rem = keys.filter(function(k){ return !isL(k); });
  var snap = goal.today && goal.today.d === today && today < goal.end
    ? String(goal.today.k || "").split(",").filter(function(k){ return at[k]; }) : [];
  var inSnap = {};
  snap.forEach(function(k){ inSnap[k] = true; });
  var future = rem.filter(function(k){ return !inSnap[k]; });
  // Paced on the day's whole list, so learning some of it moves nothing today.
  var pace = gPace(goal, today, snap.length + future.length);
  var mockStart = pace.start, plan;
  if (!rem.length || goal.done || today > goal.end) mockStart = gMockStart(goal);
  if (snap.length && (future.length || rem.length)){
    var after = pace.days.filter(function(d){ return d > today; });
    plan = after.length ? [{ d: today, keys: snap }].concat(gSpread(future, after)) : [{ d: today, keys: snap.concat(future) }];
  } else if (snap.length) plan = [{ d: today, keys: snap }];
  else plan = gSpread(rem, pace.days);
  plan = plan.filter(function(p){ return p.keys.length > 0; });
  var todayKeys = plan.length && plan[0].d === today ? plan[0].keys : [];
  // The most and the fewest new verses on a day, and the minutes an average study day needs:
  // 71 verses over 17 days are 4 or 5 a day, about 28 minutes.
  var perDayMax = 0, perDayMin = 0, sum = 0, studyDays = 0;
  plan.forEach(function(p){
    // Today's kept list may be partly learned already; count what's left.
    var left = p.d === today ? p.keys.filter(function(k){ return !isL(k); }).length : p.keys.length;
    if (left > perDayMax) perDayMax = left;
    if (left){ if (!perDayMin || left < perDayMin) perDayMin = left; sum += gMinutes(left); studyDays++; }
  });
  // Behind: the verses the first plan had learned by now, minus the
  // verses actually learned.
  var orig = gSpread(keys, gPace(goal, gMade(goal, today), total).days);
  var expected = 0;
  orig.forEach(function(p){ if (p.d < today) expected += p.keys.length; });
  var learnedN = total - rem.length;
  var behind = Math.max(0, expected - learnedN);
  var status;
  if (goal.done) status = "done";
  else if (today > goal.end) status = "past";
  else if (!rem.length) status = today >= mockStart ? "mock" : "learned";
  else if (today >= goal.end) status = "mockGaps";
  else if (perDayMax > gCap(goal)) status = "tight";
  else if (behind > 0) status = "behind";
  else status = "onTrack";
  // v2.85.0 (the owner, 23 Dec 2026: "All yes" to marking spare days): the
  // study days from today with no new verses planned are catch-up days,
  // room to absorb a missed day (the plan is worked out again from what
  // is left, so a missed day's verses move along into them). Only while
  // verses are still to learn.
  var need = studyDays ? Math.round(sum / studyDays) : 0, used = {};
  plan.forEach(function(p){ used[p.d] = true; });
  var spare = rem.length ? pace.days.filter(function(d){ return !used[d]; }) : [];
  return { keys: keys, total: total, learned: learnedN, remaining: rem.length, mockStart: mockStart, plan: plan, spare: spare,
    todayKeys: todayKeys, perDayMax: perDayMax, perDayMin: perDayMin, minutesNeeded: need, tough: status === "tight" ? gTough(need, goal.min) : 0, behind: behind,
    mockDays: goal.end - mockStart, fitted: rem.length > 0 && !goal.done && today <= goal.end && goal.end - mockStart < gMock(goal), everyDay: rem.length > 0 && pace.all,
    status: status, testOpen: status !== "done" && status !== "past" && (!rem.length || today >= gMockStart(goal)) };
}
// Why a goal can't be a plan yet ("" = it can). Only what leaves nothing to
// plan with stops a save. A short time never does (v2.206.0).
function gProblem(goal, today){
  if (!goal || !(goal.c1 >= 1) || !(goal.v1 >= 1) || !(goal.c2 >= goal.c1)) return "passage";
  if (goal.c1 === goal.c2 && goal.v2 < goal.v1) return "passage";
  if (!gKeys(goal).length) return "passage";
  if (typeof goal.end !== "number" || !isFinite(goal.end)) return "noEnd";
  if (!(goal.end > today)) return "endPast";
  if (goal.end > today + G_FAR) return "endFar";
  if (!String(goal.wd || "").length) return "noDays";
  return "";
}
// The next verses for one round of Fast & Victorious: unlearned neighbours
// in the passage, G_ROUND at most, because a round counts only when every
// word of it is right.
function gNextRound(goal, keys, learned){
  var left = {}, out = [], all = gKeys(goal);
  (keys || []).forEach(function(k){ if (!(learned && learned[k])) left[k] = true; });
  for (var i = 0; i < all.length && out.length < G_ROUND; i++){
    if (left[all[i]]) out.push(all[i]); else if (out.length) break;
  }
  return out;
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
  MIN_FIRST: G_MIN_FIRST, MIN_MORE: G_MIN_MORE, ROUND: G_ROUND, minutes: gMinutes, fit: gFit, RUNUPS: G_RUNUPS, MINUTES: G_MINUTES, MOCK_MAX: G_MOCK_MAX, FAR: G_FAR,
  weekday: gWeekday, keys: gKeys, mockStart: gMockStart, learnDays: gLearnDays, spread: gSpread, betterEnd: gBetterEnd, nextRound: gNextRound, learned: gLearned,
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
  // v2.371.0: a plan removed in another tab or on another device stays removed.
  if (!RRG.user){ var g = guestAll(); if (g[goal.id]){ Object.assign(g[goal.id], fields); guestPut(g); } return Promise.resolve(goal); }
  var at = ref(RRG.user.uid).child(goal.id);
  return at.child("id").once("value").then(function(sn){ return sn.exists() ? at.update(fields) : null; }).then(function(){ return goal; });
};
TPGoals.remove = function(id){
  if (!RRG.user){ var g = guestAll(); delete g[id]; guestPut(g); return Promise.resolve(); }
  return ref(RRG.user.uid).child(id).remove();
};
TPGoals.newId = function(){ return "g" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); };
// Hands a passage to Fast & Victorious's pickers (it reads this once on
// load) and opens the game. A goal with an id is a study plan; without one the
// verse comes from the Today card (v2.633.0), and the game must not speak of a plan.
// v2.676.0: with the way back to the page it was pressed on (way-back.js).
TPGoals.studyIn = function(goal, keys){
  if (!keys || !keys.length) return;
  var a = keys[0].split(":"), b = keys[keys.length - 1].split(":");
  try {
    window.sessionStorage.setItem("tpStudyPassage", JSON.stringify({ ver: goal.tr, chapter: +a[0], from: +a[1], endChapter: +b[0], to: +b[1], plan: !!goal.id }));
  } catch(e){}
  TPBack.to("fast-victorious.html", keys);
};
})();
