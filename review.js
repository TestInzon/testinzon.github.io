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
   n: true while it needs review, l: misses so far, t: last review ms }.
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
// newest last, at most RV_LOG_MAX. A record from before v2.70.0 has no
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
    var m = /^(\d+)([pm])([abk]?)$/.exec(s);
    return m ? { d: +m[1], ok: m[2] === "p", tr: RV_CODE_TR[m[3]] || null } : null;
  }).filter(Boolean);
}
function rvApply(store, key, passed, today, nowMs, tr){
  var r = store.r[key] || { b: 1, d: today, n: false, l: 0, t: 0 };
  var log = rvLogStr(r).split(",").filter(Boolean);
  log.push(today + (passed ? "p" : "m") + (RV_TR_CODE[tr] || RV_TR_CODE[r.tr] || ""));
  r.h = log.slice(-RV_LOG_MAX).join(",");
  if (passed){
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
//__RV_ENGINE_END__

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
  dueOne:      { en: "1 verse to review today", ko: "오늘 복습할 구절 1개" },
  dueMany:     { en: "{n} verses to review today", ko: "오늘 복습할 구절 {n}개" },
  caughtUp:    { en: "All caught up. Your next review is on {date}.", ko: "모두 마쳤어요. 다음 복습은 {date}에 있어요." },
  nothingYet:  { en: "Score 100% on a verse in Fast & Victorious, and it comes back here the next day for a quick review, so it stays memorised.", ko: "빠른 승리에서 구절을 100% 맞히면, 다음 날 여기에서 짧게 복습해서 계속 외운 상태로 남아요." },
  // v2.63.0: Home counts the verses holding strong, the same number
  // and name as Profile's second count (Profile's "memorised" is every
  // verse ever memorised).
  nothingDue:  { en: "Nothing to review today. Your next review is on {date}.", ko: "오늘은 복습할 구절이 없어요. 다음 복습은 {date}에 있어요." },
  counts:      { en: "{m} holding strong · {r} need review", ko: "굳건한 구절 {m}개 · 복습 필요 {r}개", one: "{m} holding strong · {r} needs review", count: "r" },
  countsNone:  { en: "{m} holding strong", ko: "굳건한 구절 {m}개" },
  device:      { en: "Your reviews are kept on this device.", ko: "복습 기록은 이 기기에 저장돼요." },
  start:       { en: "Start review", ko: "복습 시작" },
  playFv:      { en: "Play Fast & Victorious", ko: "빠른 승리 플레이" },
  sheetH:      { en: "Review", ko: "복습" },
  progress:    { en: "{i} of {n}", ko: "{n}개 중 {i}번째" },
  close:       { en: "Close", ko: "닫기" },
  prompt:      { en: "Type the verse from memory", ko: "기억나는 대로 구절을 입력하세요" },
  check:       { en: "Check", ko: "확인" },
  dontKnow:    { en: "I don't remember", ko: "기억이 안 나요" },
  next:        { en: "Next verse", ko: "다음 구절" },
  finish:      { en: "See results", ko: "결과 보기" },
  passed:      { en: "Passed. It comes back in {n} days.", ko: "통과했어요. {n}일 뒤에 다시 나와요.", one: "Passed. It comes back in {n} day." },
  hereItIs:    { en: "Here it is. Read it once more, and it comes back tomorrow.", ko: "이 구절이에요. 한 번 더 읽어 보세요. 내일 다시 나와요." },
  missedV:     { en: "This one needs review. It comes back tomorrow.", ko: "이 구절은 복습이 필요해요. 내일 다시 나와요." },
  doneH:       { en: "Review done", ko: "복습 완료" },
  missedN:     { en: "{k} of {t} words right. It comes back tomorrow.", ko: "{t}단어 중 {k}개 맞았어요. 내일 다시 나와요." },
  emptyBox:    { en: "Type what you remember first.", ko: "기억나는 만큼 먼저 써 보세요." },
  rule:        { en: "Every word counts. Small spelling slips are fine.", ko: "모든 단어가 맞아야 해요. 작은 철자 실수는 괜찮아요." },
  doneAll:     { en: "All {p} passed", ko: "{p}개 모두 통과", one: "Passed", count: "p" },
  doneNone:    { en: "All {r} come back tomorrow", ko: "{r}개 모두 내일 다시 나와요", one: "It comes back tomorrow", count: "r" },
  doneLine:    { en: "{p} passed · {r} need review", ko: "통과 {p}개 · 복습 필요 {r}개", one: "{p} passed · {r} needs review", count: "r" },
  doneNext:    { en: "Your next review is on {date}.", ko: "다음 복습은 {date}에 있어요." },
  backHome:    { en: "Back to Home", ko: "홈으로" },
  backHere:    { en: "Back to your reviews", ko: "복습 현황으로" },
  loadFail:    { en: "The verses couldn't load. Check your connection and try again.", ko: "구절을 불러오지 못했어요. 연결을 확인하고 다시 해 보세요." },
  saveFail:    { en: "This review couldn't be saved. Check your connection; the verse will come back so you can try again.", ko: "이번 복습을 저장하지 못했어요. 연결을 확인해 주세요. 구절이 다시 나와서 또 해 볼 수 있어요." },
  verLabel:    { en: "Version", ko: "번역본" },
  verHint:     { en: "The version you learned it in. Tap another if you remember it in a different one.", ko: "외울 때 쓴 번역본이에요. 다른 번역본으로 기억하면 눌러서 바꾸세요." },
  verSaved:    { en: "From now on this verse is reviewed in {name}.", ko: "이제부터 이 구절은 {name}(으)로 복습해요." },
  loadCardFail:{ en: "Your reviews couldn't load just now.", ko: "지금은 복습을 불러오지 못했어요." },
  retry:       { en: "Reload", ko: "다시 불러오기" },
  loadingCard: { en: "Loading your reviews…", ko: "복습을 불러오는 중…" },
  ref:         { en: "Revelation {c}:{v}", ko: "계시록 {c}:{v}" },
  // v2.70.0: the summary page and study goals on the Today card.
  more:        { en: "See your progress", ko: "복습 현황 보기" },
  refRange:    { en: "Revelation {a}–{b}", ko: "계시록 {a}–{b}" },
  chapRange:   { en: "Revelation {a}–{b}", ko: "계시록 {a}–{b}장" },
  chapOne:     { en: "Revelation {c}", ko: "계시록 {c}장" },
  gCardH:      { en: "Study plan: {passage} by {date}", ko: "공부 계획: {date}까지 {passage}" },
  gNewToday:   { en: "New today: {refs}", ko: "오늘 새로 외울 구절: {refs}" },
  gNewDone:    { en: "{n} of {t} learned", ko: "{t}개 중 {n}개 외움" },
  gLearn:      { en: "Learn them in Fast & Victorious", ko: "빠른 승리에서 외우기" },
  gLearnNext:  { en: "Learn the next {n} in Fast & Victorious", ko: "빠른 승리에서 다음 {n}개 외우기", one: "Learn the next one in Fast & Victorious" },
  gRestDay:    { en: "No new verses today. The next ones are on {date}.", ko: "오늘은 새 구절이 없어요. 다음 구절은 {date}에 있어요." },
  gAllLearned: { en: "Every verse is learned. Mock tests start on {date}.", ko: "모든 구절을 외웠어요. 모의시험은 {date}에 시작해요." },
  gAllLearnedD:{ en: "Every verse is learned. The mock test is on {date}.", ko: "모든 구절을 외웠어요. 모의시험은 {date}에 있어요." },
  gMockDay:    { en: "Mock test time: type the whole passage from memory.", ko: "모의시험 기간이에요. 본문 전체를 기억나는 대로 입력하세요." },
  gMockGaps:   { en: "Today is the date, with {n} verses still to learn.", ko: "오늘이 정한 날짜예요. 아직 외울 구절이 {n}개 있어요.", one: "Today is the date, with {n} verse still to learn." },
  gTakeTest:   { en: "Take the mock test", ko: "모의시험 보기" },
  gDone:       { en: "Plan completed on {date}.", ko: "{date}에 계획을 마쳤어요." },
  gPast:       { en: "The plan's date has passed.", ko: "계획한 날짜가 지났어요." },
  gNewDate:    { en: "Set a new date", ko: "새 날짜 정하기" },
  wholeBook:   { en: "All of Revelation", ko: "요한계시록 전체" },
  gTight:      { en: "That's more than you planned for a day, so go as far as you can.", ko: "계획한 하루 분량보다 많으니 할 수 있는 만큼 하세요." },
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
var rv = { goal: null, goalHTML: "", store: null, today: 0, queue: [], i: 0, passed: 0, failed: 0, tried: 0, paid: 0, told: 0, texts: {}, trSel: {}, checked: false, owner: null, gen: 0, saveFails: 0 };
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
    if (!joined) return { store: store, owner: "uid:" + uid };
    var add = {};
    Object.keys(store.r).forEach(function(k){ if (!had[k]) add[k] = store.r[k]; });
    var done = { store: store, owner: "uid:" + uid };
    // If the save is refused, still show the card (the new verses
    // aren't due until tomorrow) with the note; the next visit retries.
    return base.child("review").update(add).then(function(){ return done; }, function(){ rv.saveFails++; return done; });
  });
}
// What the button is still worth today. The shells of the sitting just closed
// arrive after the card is drawn, so the number is drawn again with them.
function rvWorth(due){
  var n = window.TPShells ? TPShells.worth(due) : 0;
  return n ? '<span class="sh-count sh-worth" role="img" aria-label="' + esc(TPShells.words("plus", { n: n })) + '">' + TPShells.icon() + '<b aria-hidden="true">+' + n + '</b></span>' : "";
}
function rvWorthAgain(){
  var b = document.getElementById("rvStart"), was = b && b.parentNode.querySelector(".sh-worth"), now;
  if (!b || !rv.store) return;
  now = rvWorth(rvCounts(rv.store, rv.today).due);
  if ((was ? was.outerHTML : "") === now) return;
  if (was) was.outerHTML = now;
  else b.insertAdjacentHTML("afterend", now);
}
function rvPaint(panel, store){
  var c = rvCounts(store, rv.today);
  var total = c.memorised + c.needsReview;
  // v2.307.0: no verse learned yet and no plan: nothing for today, so no card
  if (!total && !rv.goalHTML && !rv.saveFails){ panel.innerHTML = ""; panel.classList.add("hidden"); return; }
  var html = '<h2>' + rvIc("calendar") + esc(rvT("todayH")) + '</h2>';
  if (!total){
    html += '<p class="rv-lead">' + esc(rvT("nothingYet")) + '</p>' +
      '<div class="btn-row"><a class="rv-link" href="fast-victorious.html">' + esc(rvT("playFv")) + '</a></div>';
  } else {
    if (c.due){
      html += '<p class="rv-lead rv-due">' + esc(c.due === 1 ? rvT("dueOne") : rvT("dueMany", { n: c.due })) + '</p>';
    } else {
      var nd = rvNextDay(store, rv.today);
      html += '<p class="rv-lead">' + esc(rvT(c.needsReview ? "nothingDue" : "caughtUp", { date: nd === null ? "" : rvFmtDay(nd) })) + '</p>';
    }
    html += '<p class="rv-counts">' + rvIc("shield") + esc(c.needsReview ? rvT("counts", { m: c.memorised, r: c.needsReview }) : rvT("countsNone", { m: c.memorised })) + '</p>';
    if (c.due) html += '<div class="btn-row"><button type="button" class="primary" id="rvStart">' + esc(rvT("start")) + '</button>' +
      rvWorth(c.due) + '</div>';
    if (!RRG.user) html += '<p class="note rv-device">' + esc(rvT("device")) + '</p>';
  }
  if (rv.saveFails) html += '<p class="note rv-save-fail" role="alert">' + esc(rvT("saveFail")) + '</p>';
  // v2.70.0: a study goal's line for today, then the way into the
  // summary page (the whole card opens it too).
  html += '<div class="rv-goal-slot" id="rvGoalSlot">' + (rv.goalHTML || "") + '</div>' +
    '<a class="rv-more" href="review.html">' + esc(rvT("more")) + RV_CHEVRON + '</a>';
  panel.innerHTML = html;
  rvWireGoal();
  panel.classList.remove("hidden");
  var b = document.getElementById("rvStart");
  if (b) b.onclick = rvOpen;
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
    rv.store = null; rv.saveFails = 0; rv.goal = null; rv.goalHTML = "";
    panel.innerHTML = '<h2>' + rvIc("calendar") + esc(rvT("todayH")) + '</h2><p class="rv-counts" data-tp-loading>' + esc(rvT("loadingCard")) + '</p>';
    panel.classList.remove("hidden");
  }
  return rvLoad().then(function(res){
    if (gen !== rv.gen || res.owner !== rvOwner()) return;
    rv.store = res.store; rv.owner = res.owner;
    if (window.TPBell) TPBell.dues(rv.store);   // v2.318.0: how many are due, for the bell
    rvPaint(panel, rv.store);
    rvLoadGoal(gen);
  }).catch(function(err){
    if (gen !== rv.gen) return;
    if (rv.store && rv.owner === rvOwner()){ rvPaint(panel, rv.store); return; }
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

// ── A study goal's line on the card (v2.70.0, goals.js) ──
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
function rvGoalCardHTML(g, store, today){
  var G = window.TPGoals, learned = G.learned(g, store), plan = G.plan(g, today, learned);
  var h = '<p class="rv-goal-h">' + esc(rvT("gCardH", { passage: rvGoalPassage(g), date: rvFmtDay(g.end) })) + '</p>', btn = "";
  if (plan.status === "done") h += '<p class="rv-counts">' + esc(rvT("gDone", { date: rvFmtDay(g.done) })) + '</p>';
  else if (plan.status === "past"){
    h += '<p class="rv-counts">' + esc(rvT("gPast")) + '</p>';
    btn = '<button type="button" id="rvGoalDate">' + esc(rvT("gNewDate")) + '</button>';
  }
  else if (plan.status === "mock" || plan.status === "mockGaps"){
    h += '<p class="rv-counts">' + esc(plan.remaining ? rvT("gMockGaps", { n: plan.remaining }) : rvT("gMockDay")) + '</p>';
    btn = '<button type="button" class="primary" id="rvGoalTest">' + esc(rvT("gTakeTest")) + '</button>';
  } else if (plan.status === "learned") h += '<p class="rv-counts">' + esc(rvT(plan.mockDays > 0 ? "gAllLearned" : "gAllLearnedD", { date: rvFmtDay(plan.mockStart) })) + '</p>';
  else if (plan.todayKeys.length){
    var done = plan.todayKeys.filter(function(k){ return learned[k]; }).length;
    h += '<p class="rv-counts">' + esc(rvT("gNewToday", { refs: rvRefList(plan.todayKeys) })) +
      ' <span class="rv-goal-n">' + esc(rvT("gNewDone", { n: done, t: plan.todayKeys.length })) + '</span></p>';
    if (done < plan.todayKeys.length){
      var next = G.nextRound(g, plan.todayKeys, learned).length;
      btn = '<button type="button" id="rvGoalLearn">' + esc(next < plan.todayKeys.length - done ? rvT("gLearnNext", { n: next }) : rvT("gLearn")) + '</button>';
    }
  } else if (plan.plan.length) h += '<p class="rv-counts">' + esc(rvT("gRestDay", { date: rvFmtDay(plan.plan[0].d) })) + '</p>';
  if (plan.status === "tight" && plan.todayKeys.length) h += '<p class="note">' + esc(rvT("gTight")) + '</p>';
  return { html: h + (btn ? '<div class="btn-row">' + btn + '</div>' : ''), plan: plan };
}
function rvLoadGoal(gen){
  var G = window.TPGoals;
  if (!G || typeof G.load !== "function") return;
  var owner = rv.owner;
  G.load().then(function(map){
    if (gen !== rv.gen || owner !== rv.owner || !rv.store) return;
    var g = G.active(map);
    rv.goal = g; rv.goalHTML = "";
    var slot = document.getElementById("rvGoalSlot");
    if (!g){ if (slot) slot.innerHTML = ""; return; }
    var today = rvDay(Date.now()), out = rvGoalCardHTML(g, rv.store, today);
    rv.goalHTML = out.html;
    if (!slot){ var card = document.getElementById("todayPanel"); if (card && rv.store) rvPaint(card, rv.store); }
    else { slot.innerHTML = out.html; rvWireGoal(); }
    var keep = G.todayToKeep(g, out.plan, today);
    if (keep) G.patch(g, { today: keep }).catch(function(){});
  }).catch(function(){});
}
function rvWireGoal(){
  var tb = document.getElementById("rvGoalTest");
  if (tb) tb.onclick = function(){ window.location.href = "review.html#test"; };
  var db = document.getElementById("rvGoalDate");
  if (db) db.onclick = function(){ window.location.href = "review.html#edit"; };
  var b = document.getElementById("rvGoalLearn");
  if (!b || !rv.goal) return;
  b.onclick = function(){
    var G = window.TPGoals, L = G.learned(rv.goal, rv.store), plan = G.plan(rv.goal, rvDay(Date.now()), L);
    G.studyIn(rv.goal, G.nextRound(rv.goal, plan.todayKeys, L));
  };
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
function rvOpen(){
  if (!rv.store) return;
  rv.today = rvDay(Date.now());
  rv.queue = rvDueKeys(rv.store, rv.today);
  if (!rv.queue.length) return;
  rv.i = 0; rv.passed = 0; rv.failed = 0; rv.tried = 0; rv.paid = 0; rv.told = 0; rv.checked = false; rv.trSel = {};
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
  return '<div class="rv-top"><h2 id="rvSheetH">' + esc(rvT("sheetH")) + '</h2>' +
    (n ? '<span class="rv-progress">' + esc(rvT("progress", { i: i, n: n })) + '</span>' : '') +
    '<button type="button" class="rv-close" id="rvClose" aria-label="' + esc(rvT("close")) + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button></div>';
}
function rvWireClose(){
  var c = document.getElementById("rvClose");
  if (c) c.onclick = rvClose;
}
function rvVerHTML(key){
  var cur = rvTrOf(key);
  return '<div class="rv-ver"><span class="rv-label" id="rvVerL">' + esc(rvT("verLabel")) + '</span>' +
    '<div class="tp-seg wide" role="group" aria-labelledby="rvVerL">' +
    RV_VERSIONS.map(function(t){
      return '<button type="button" class="rv-ver-btn' + (t === cur ? ' on' : '') + '" id="rvVer_' + t + '" data-tr="' + t + '" aria-pressed="' + (t === cur) + '">' + esc(rvVerName(t)) + '</button>';
    }).join("") + '</div>' +
    '<p class="note rv-ver-hint" id="rvVerHint">' + esc(rvT("verHint")) + '</p></div>';
}
function rvWireVer(key){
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
    rvVerHTML(key) +
    '<label class="rv-label" for="rvInput">' + esc(rvT("prompt")) + '</label>' +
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
function rvSave(key, ok, tr){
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
  var key = rv.queue[rv.i], tr = rvTrOf(key);
  if (rv.texts[tr]) return rvGrade(key, tr, gaveUp);
  rvText(tr).then(function(){ rvGrade(key, tr, gaveUp); }).catch(function(){
    rv.checked = false;
    var res = document.getElementById("rvResult");
    if (res){ res.innerHTML = '<p class="note rv-save-fail" role="alert">' + esc(rvT("loadFail")) + '</p>'; res.classList.remove("hidden"); }
  });
}
function rvGrade(key, tr, gaveUp){
  var text = rvVerseText(rv.texts[tr], key);
  var input = document.getElementById("rvInput");
  var typed = gaveUp ? "" : (input ? input.value : "");
  var target = tokeniseWords(text);
  // The same grader mode ("type") as Fast & Victorious, in every version.
  var grade = gradeRecitation(target, tokeniseWords(typed), "type");
  var ok = !gaveUp && rvPassed(grade);
  var rec = rvSave(key, ok, tr);
  if (ok) rv.passed++; else rv.failed++;
  if (!gaveUp && (ok || rvTried(grade))) rv.tried++;
  sfx(ok ? "correct" : gaveUp ? "flick" : "wrong");   // v2.459.0: not remembering is no mistake: no buzz, no red, the verse as it is
  if (input) input.readOnly = true;
  RV_VERSIONS.forEach(function(u){ var x = document.getElementById("rvVer_" + u); if (x) x.disabled = true; });
  var res = document.getElementById("rvResult");
  res.innerHTML = '<p class="rv-verdict ' + (ok ? "rv-pass" : gaveUp ? "rv-here" : "rv-miss") + '">' +
      esc(ok ? rvT("passed", { n: RV_GAPS[rec.b - 1] }) : gaveUp ? rvT("hereItIs") : rvTried(grade) ? rvT("missedN", { k: grade.correct + grade.misspelt, t: grade.total }) : rvT("missedV")) + '</p>' +
    '<p class="rv-text">' + (gaveUp ? esc(target.map(function(t){ return t.raw; }).join(" ")) : rvMarksHTML(target, grade)) + '</p>' +
    (gaveUp || (ok && !grade.misspelt) ? '' : '<p class="note rv-legend">' + esc(rvT("legend")) + '</p>');
  res.classList.remove("hidden");
  var last = rv.i >= rv.queue.length - 1;
  document.getElementById("rvActions").innerHTML =
    '<button type="button" class="primary" id="rvNext">' + esc(last ? rvT("finish") : rvT("next")) + '</button>';
  var nb = document.getElementById("rvNext");
  nb.onclick = function(){
    if (last) return rvDone();
    rv.i++;
    var nt = rvTrOf(rv.queue[rv.i]);
    if (rv.texts[nt]) rvShowVerse(); else rvText(nt).then(rvShowVerse, rvShowVerse);
  };
  try { nb.focus(); } catch(e){}
}
function rvDone(){
  var store = rv.store || rvEmpty(), today = rvDay(Date.now());
  var nd = rvNextDay(store, today);
  var el = rvSheet();
  rvFill(el, '<div class="rv-card">' + rvTop() +
    '<p class="rv-ref">' + esc(rvT("doneH")) + '</p>' +
    '<p class="rv-lead">' + esc(rvT(!rv.failed ? "doneAll" : !rv.passed ? "doneNone" : "doneLine", { p: rv.passed, r: rv.failed })) + '</p>' +
    (nd !== null && (rv.passed || nd > today + 1) ? '<p class="rv-counts">' + esc(rvT("doneNext", { date: rvFmtDay(nd) })) + '</p>' : '') +
    '<p class="sh-line" data-shells-line role="status" hidden></p>' +
    '<div class="btn-row"><button type="button" class="primary" id="rvBack">' + esc(rvT(document.getElementById("todayPanel") ? "backHome" : "backHere")) + '</button></div></div>');
  rvWireClose();
  document.getElementById("rvBack").onclick = rvClose;
  rvPay(true, nd);
  sfx("finish");
}
// Shells by the verse (shells.js): a sitting closed half way pays for what was
// done, the rest pays when it is done, and nothing is counted twice.
function rvPay(all, next){
  var seen = rv.passed + rv.failed - rv.told, n = rv.tried - rv.paid;
  if (!window.TPShells || seen < 1) return;
  rv.told += seen; rv.paid += n; TPShells.review({ n: n, seen: seen, all: all, next: next });
}
function rvClose(){
  rvPay(false, null);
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
  if (held && held.classList.contains("is-held") && !held.innerHTML)
    held.innerHTML = '<h2>' + rvIc("calendar") + esc(rvT("todayH")) + '</h2><p class="rv-counts" data-tp-loading>' + esc(rvT("loadingCard")) + '</p>';
  // v2.70.2: RRG.onChange also fires for presence, friends and invites;
  // redraw only when the player or whether reviews apply changes (the
  // same fix as the summary page's in v2.70.1). Reviews, the day and
  // other tabs still redraw through the listeners below.
  var lastKey = null;
  RRG.onChange(function(){
    var key = (rvActive() ? "on|" : "off|") + (RRG.ready ? rvOwner() : "");
    if (key === lastKey) return;
    lastKey = key;
    rvRenderCard();
  });
  document.addEventListener("tp-lang-change", rvRenderCard);
  if (window.TPShells) TPShells.onChange(rvWorthAgain);
  // A new day (or another tab's review) while Home stays open.
  document.addEventListener("visibilitychange", function(){ if (!document.hidden) rvRenderCard(); });
  window.addEventListener("storage", function(e){ if (e.key === RV_GUEST_KEY) rvRenderCard(); });
  // v2.70.0 (the owner, 23 Dec 2026): the card opens the summary page; its
  // own buttons and links keep their jobs.
  var panel = document.getElementById("todayPanel");
  if (panel) panel.addEventListener("click", function(e){
    var t = e.target;
    if (!rv.store || !t || !t.closest || t.closest("button, a")) return;
    window.location.href = "review.html";
  });
}
// v2.70.0: what the summary page (review-page.js) reuses.
window.TPReview = {
  GAPS: RV_GAPS, SPREAD: RV_SPREAD_PER_DAY, VERSIONS: RV_VERSIONS, CHEVRON: RV_CHEVRON,
  day: rvDay, dayToDate: rvDayToDate, keyParts: rvKeyParts, sortKeys: rvSortKeys, counts: rvCounts, dueKeys: rvDueKeys,
  nextDay: rvNextDay, log: rvLog, passed: rvPassed, tokenise: tokeniseWords, grade: gradeRecitation,
  T: rvT, lang: rvLang, esc: esc, fmtDay: rvFmtDay, verName: rvVerName, defaultTr: rvTranslation, refList: rvRefList,
  goalPassage: rvGoalPassage, loadText: rvLoadText, verseText: rvVerseText, marksHTML: rvMarksHTML, typed: rvTyped, emptyBox: rvEmptyBox,
  hasRRG: rvHasRRG, active: rvActive, owner: rvOwner, load: function(){ return rvLoad().then(function(res){ if (window.TPBell) TPBell.dues(res.store); return res; }); },
  // The summary page starts a review with the store it loaded; closing
  // the sheet tells it to read the store again ("tp-review-closed").
  openReview: function(store, owner){ if (!store) return; rv.store = store; rv.owner = owner; rvOpen(); },
  trOf: function(store, key){ var r = store && store.r[key]; return r && rvValidTr(r.tr) ? r.tr : rvTranslation(); }
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", rvBoot);
else rvBoot();
})();
