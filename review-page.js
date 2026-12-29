/* review-page.js — v2.70.0 · the review summary page (review.html)
   ─────────────────────────────────────────────────────
   The owner, 23 Dec 2026: "the review card will be good if it can be clicked
   so the user can see a summary of their performance in the past,
   current, and what's the future plans for what will be tested next",
   with a thumbs-up to: a page of its own; Past = how reviews went over
   time, the hit rate, verses that slipped and came back; Now = holding
   strong, due today, getting shaky; Next = a calendar of upcoming
   reviews, which verse on which day, in which version. Study goals
   (goals.js) live at the top of the page.

   The numbers come from review.js's records (window.TPReview) and the
   goal from goals.js (window.TPGoals); nothing here writes reviews.
   The pure parts sit between the PAGE_PURE markers so
   tests/check-v2690.js can run them. */
(function(){
"use strict";
//__PAGE_PURE_START__
var PG_WEEKS = 8;        // weeks in the Past chart
var PG_CAL_WEEKS = 5;    // weeks in the Next calendar…
var PG_CAL_MAX = 12;     // …or up to the goal's date, at most this many
function pgWeekday(day){ return ((day + 4) % 7 + 7) % 7; }
function pgMonday(day){ return day - (pgWeekday(day) + 6) % 7; }
function pgSort(keys){
  return keys.slice().sort(function(a, b){
    var x = a.split(":"), y = b.split(":");
    return (+x[0]) - (+y[0]) || (+x[1]) - (+y[1]);
  });
}
// v2.633.0: the verses in three plain groups (review.js, rvLevel): known well, on the way, and for each chapter begun its map.
function pgLevels(store, level){
  var out = { well: [], there: [] };
  pgSort(Object.keys(store.r)).forEach(function(k){ var l = level(store.r[k]); if (l) out[l].push(k); });
  return out;
}
// The chapters begun, the one worked at last first, the others in their order: { c, cells: ["well", "there", ""…] }.
function pgChapters(store, level, counts, goalCh){
  var on = {}, top = 0, when = -1;
  Object.keys(store.r).forEach(function(k){
    var c = +k.split(":")[0], r = store.r[k];
    if (!(c >= 1 && c <= counts.length)) return;
    on[c] = true;
    if ((r.t || 0) > when || ((r.t || 0) === when && c < top)){ when = r.t || 0; top = c; }
  });
  if (goalCh && on[goalCh]) top = goalCh;
  return Object.keys(on).map(Number).sort(function(a, b){ return (b === top) - (a === top) || a - b; }).map(function(c){
    var cells = [];
    for (var v = 1; v <= counts[c - 1]; v++) cells.push(level(store.r[c + ":" + v]));
    return { c: c, cells: cells };
  });
}
// Past: every logged review, the hit rate, the last PG_WEEKS weeks
// (Monday first) and the verses that slipped and came back (missed at
// least once, holding strong now).
function pgPast(store, today, logOf){
  var reviews = 0, passes = 0, nearly = 0, first = null;
  var start = pgMonday(today) - (PG_WEEKS - 1) * 7;
  var weeks = [];
  for (var w = 0; w < PG_WEEKS; w++) weeks.push({ start: start + w * 7, p: 0, q: 0, m: 0 });
  var cameBack = [];
  pgSort(Object.keys(store.r)).forEach(function(k){
    var r = store.r[k];
    logOf(r).forEach(function(e){
      reviews++; if (e.ok) passes++; if (e.near) nearly++;
      if (first === null || e.d < first) first = e.d;
      var i = Math.floor((e.d - start) / 7);
      if (i >= 0 && i < PG_WEEKS){ if (e.ok) weeks[i].p++; else if (e.near) weeks[i].q++; else weeks[i].m++; }
    });
    if ((r.l || 0) > 0 && !r.n) cameBack.push(k);
  });
  return { reviews: reviews, passes: passes, nearly: nearly, rate: reviews ? Math.round(100 * passes / reviews) : null, first: first, weeks: weeks, cameBack: cameBack };
}
// Next: a calendar from this week's Monday, PG_CAL_WEEKS weeks long, or
// long enough to reach the goal's date (at most PG_CAL_MAX weeks).
// Each verse sits on the day it is asked for, about ten a day.
// v2.633.0: only days that are sure. The guesses at later ones (v2.85.0) looked
// like real reviews and changed with every answer. Goal days add the new
// verses, the mock-test days and the target date; a study day with no new
// verses planned is a catch-up day (plan.spare).
// now, ahead: what today asks for, and each day after it (review.js, rvPortion and rvAhead).
function pgCalendar(today, trOf, plan, goal, now, ahead){
  var start = pgMonday(today), weeks = PG_CAL_WEEKS, cells = [], later = 0;
  if (goal && !goal.done && goal.end >= start + weeks * 7) weeks = Math.min(PG_CAL_MAX, Math.ceil((goal.end - start + 1) / 7));
  var n = weeks * 7;
  for (var i = 0; i < n; i++) cells.push({ d: start + i, rv: [], add: [], mock: false, end: false, spare: false });
  var put = function(day, keys){ if (day >= start + n) later += keys.length; else cells[day - start].rv = pgSort(keys).map(function(k){ return { k: k, tr: trOf(k) }; }); };
  put(today, now);
  Object.keys(ahead).forEach(function(d){ put(+d, ahead[d]); });
  if (plan && goal && !goal.done){
    plan.plan.forEach(function(p){ var i = p.d - start; if (i >= 0 && i < n) cells[i].add = p.keys.slice(); });
    for (var d = Math.max(plan.mockStart, today); d <= goal.end; d++){ var j = d - start; if (j >= 0 && j < n) cells[j].mock = true; }
    (plan.spare || []).forEach(function(d){ var i = d - start; if (i >= 0 && i < n) cells[i].spare = true; });
  }
  if (goal){ var e = goal.end - start; if (e >= 0 && e < n) cells[e].end = true; }
  return { start: start, cells: cells, later: later, last: start + n - 1 };
}
//__PAGE_PURE_END__
if (typeof window === "undefined" || typeof document === "undefined"){
  if (typeof module !== "undefined") module.exports = { pgLevels: pgLevels, pgChapters: pgChapters, pgPast: pgPast, pgCalendar: pgCalendar, pgMonday: pgMonday };
  return;
}

// ── Strings (English and Korean together, the owner's rule) ──
var S = {
  title:      { en: "Your verses", ko: "내 구절" },
  loading:    { en: "Loading your verses…", ko: "내 구절을 불러오는 중…" },
  loadFail:   { en: "Your verses couldn't load just now.", ko: "지금은 내 구절을 불러오지 못했어요." },
  retry:      { en: "Reload", ko: "다시 불러오기" },
  offline:    { en: "Your account's verses need a connection. Check it and try again.", ko: "계정의 구절을 보려면 연결이 필요해요. 연결을 확인하고 다시 해 보세요." },
  device:     { en: "As a guest, your verses and study plan are kept on this device only.", ko: "게스트의 구절과 공부 계획은 이 기기에만 저장돼요." },
  // Goal
  goalH:      { en: "Study plan", ko: "공부 계획" },
  goalNoneP:  { en: "Pick a passage and the date to know it by. The site plans the new verses for each study day, then the mock tests before the date.", ko: "본문과 외울 날짜를 고르면, 공부하는 날마다 새로 외울 구절과 날짜 전 모의시험을 계획해 드려요." },
  goalSet:    { en: "Make a study plan", ko: "공부 계획 만들기" },
  goalTitle:  { en: "{passage} in {ver}", ko: "{passage} ({ver} 번역본)" },
  goalBy:     { en: "Know it by {date}", ko: "{date}까지 외우기" },
  goalProg:   { en: "{n} of {t} verses learned", ko: "{t}개 중 {n}개 외움", one: "{n} of {t} verse learned", count: "t" },
  stOnTrack:  { en: "On track: {n} new verses a study day.", ko: "순조로워요. 공부하는 날마다 새 구절 {n}개예요.", one: "On track: {n} new verse a study day." },
  stBehind:   { en: "{n} verses behind the first plan, so the rest is spread over the days left.", ko: "처음 계획보다 {n}개 늦어서, 남은 구절을 남은 날에 나눴어요.", one: "{n} verse behind the first plan, so the rest is spread over the days left." },
  stTight:    { en: "A little over your {min} a day: about {time}. Go as far as you can, and what's left is spread out again each day.", ko: "고른 하루 {min}보다 조금 많아요. 하루 약 {time}이에요. 할 수 있는 만큼 하면 남은 구절은 날마다 다시 나눠요." },
  stTough:    { en: "A tough plan: about {time} a day, and you chose {min}. Go as far as you can, and what's left is spread out again each day.", ko: "쉽지 않은 계획이에요. 고른 시간은 하루 {min}인데 약 {time}이 필요해요. 할 수 있는 만큼 하면 남은 구절은 날마다 다시 나눠요." },
  stTough3:   { en: "A very tough plan: about {time} a day, and you chose {min}. Go as far as you can, and what's left is spread out again each day.", ko: "아주 벅찬 계획이에요. 고른 시간은 하루 {min}인데 약 {time}이 필요해요. 할 수 있는 만큼 하면 남은 구절은 날마다 다시 나눠요." },
  stEvery:    { en: "None of your study days are left before the date, so every day left is a study day.", ko: "날짜 전에 고른 요일이 남아 있지 않아서, 남은 날을 모두 공부하는 날로 써요." },
  stLearned:  { en: "Every verse is learned. Mock tests start on {date}, and you can take one now.", ko: "모든 구절을 외웠어요. 모의시험은 {date}에 시작하고, 지금 봐도 돼요." },
  stLearnedD: { en: "Every verse is learned. The mock test is on {date}, and you can take one now.", ko: "모든 구절을 외웠어요. 모의시험은 {date}에 있고, 지금 봐도 돼요." },
  stMock:     { en: "Mock test days: type the whole passage from memory until the date.", ko: "모의시험 기간이에요. 날짜까지 본문 전체를 기억나는 대로 입력하세요." },
  stMockGaps: { en: "Today is the date, with {n} verses still to learn. Learn what you can, take a mock test, or set a later date.", ko: "오늘이 정한 날짜예요. 아직 외울 구절이 {n}개 있어요. 할 수 있는 만큼 외우거나, 모의시험을 보거나, 날짜를 늦추세요.", one: "Today is the date, with {n} verse still to learn. Learn it, take a mock test, or set a later date." },
  stDone:     { en: "Plan completed on {date}. Well done.", ko: "{date}에 계획을 마쳤어요. 잘했어요." },
  stPast:     { en: "The date has passed. Set a new date to keep going, and everything you've learned stays.", ko: "날짜가 지났어요. 새 날짜를 정하면 외운 구절은 그대로 두고 이어 갈 수 있어요." },
  newDate:    { en: "Set a new date", ko: "새 날짜 정하기" },
  goalProgA:  { en: "{n} of {t} verses learned again", ko: "{t}개 중 {n}개 다시 외움", one: "{n} of {t} verse learned again", count: "t" },
  todayNew:   { en: "New today", ko: "오늘 새로 외울 구절" },
  gapsH:      { en: "Still to learn, next up", ko: "아직 외울 구절, 다음 차례" },
  todayNone:  { en: "No new verses today. The next ones are on {date}.", ko: "오늘은 새 구절이 없어요. 다음 구절은 {date}에 있어요." },
  learnFv:    { en: "Learn them in Fast & Victorious", ko: "빠른 승리에서 외우기" },
  learnNext:  { en: "Learn the next {n} in Fast & Victorious", ko: "빠른 승리에서 다음 {n}개 외우기", one: "Learn the next one in Fast & Victorious" },
  moreN:      { en: "Show {n} more", ko: "{n}개 더 보기" },
  factDays:   { en: "Study days", ko: "공부하는 날" },
  factTime:   { en: "Time a day", ko: "하루 시간" },
  factMin:    { en: "{n} minutes", ko: "{n}분", one: "{n} minute" },
  factHr:     { en: "{n} hours", ko: "{n}시간", one: "{n} hour" },
  worldB:     { en: "Let the whole world ask this plan’s verses", ko: "온 세상에서 이 계획의 구절로 묻기" },
  worldOn:    { en: "The village and the world around it now ask {passage}: when you fish, sow, dive, race, turn the mill or water the tree.", ko: "마을과 바깥세상에서 {passage} 말씀이 나와요. 낚시, 농장, 잠수, 경주, 물레방아, 마을 나무 모두요." },
  worldAll:   { en: "The village and the world around it now ask all of Revelation.", ko: "지금은 마을과 바깥세상에서 요한계시록 전체가 나와요." },
  worldPick:  { en: "The village and the world around it now ask the verses you chose: {passage}.", ko: "지금은 마을과 바깥세상에서 직접 고른 {passage} 말씀이 나와요." },
  factMock:   { en: "Mock tests", ko: "모의시험" },
  factMockV:  { en: "from {date}, {n} days before", ko: "{date}부터, {n}일 전", one: "from {date}, {n} day before" },
  factMockF:  { en: "from {date}, {n} days before, so there is time to learn first", ko: "먼저 외울 시간을 두려고 {date}부터, {n}일 전", one: "from {date}, {n} day before, so there is time to learn first" },
  factMockDF: { en: "on {date}, the date itself, so there is time to learn first", ko: "먼저 외울 시간을 두려고 정한 날짜인 {date}" },
  factMockD:  { en: "on {date}, the date itself", ko: "정한 날짜인 {date}" },
  everyDay:   { en: "Every day", ko: "매일" },
  takeTest:   { en: "Take a mock test", ko: "모의시험 보기" },
  testsH:     { en: "Mock tests so far", ko: "지금까지 본 모의시험" },
  testLine:   { en: "{date}: {p} of {t} verses", ko: "{date}: {t}개 중 {p}개", one: "{date}: {p} of {t} verse", count: "t" },
  testLineCh: { en: "{date}: Chapter {c}, {p} of {t} verses", ko: "{date}: {c}장, {t}개 중 {p}개", one: "{date}: Chapter {c}, {p} of {t} verse", count: "t" },
  edit:       { en: "Change plan", ko: "계획 바꾸기" },
  remove:     { en: "Remove plan", ko: "계획 삭제" },
  removeArm:  { en: "Tap again to remove", ko: "한 번 더 누르면 삭제돼요" },
  newGoal:    { en: "New study plan", ko: "새 공부 계획" },
  saveFail:   { en: "The study plan couldn't be saved. Check your connection and try again.", ko: "공부 계획을 저장하지 못했어요. 연결을 확인하고 다시 해 보세요." },
  // True Grit!
  gritN:      { en: "Chapters {a} to {b}: {n} of {t} verses", ko: "{a}~{b}장: {t}절 중 {n}절" },
  gritOnce:   { en: ", {n} passed once", ko: ", 한 번 통과한 절 {n}" },
  // Past
  pastH:      { en: "Past reviews", ko: "지난 복습" },
  tReviews:   { en: "Reviews", ko: "복습 횟수" },
  tRate:      { en: "Passed", ko: "통과율" },
  tBack:      { en: "Came back", ko: "다시 굳건해짐" },
  chartLabel: { en: "Reviews per week for the last 8 weeks: passed and missed", ko: "최근 8주 동안 주별 복습: 통과와 놓침" },
  keyPass:    { en: "Passed", ko: "통과" },
  keyNear:    { en: "Nearly", ko: "거의 맞음" },
  keyMiss:    { en: "Missed", ko: "놓침" },
  pastNone:   { en: "Your review history starts with your next review.", ko: "복습 기록은 다음 복습부터 쌓여요." },
  pastFrom:   { en: "Counted from {date}, the first review on record.", ko: "기록된 첫 복습인 {date}부터 셌어요." },
  backH:      { en: "Slipped and came back", ko: "놓쳤다가 다시 굳건해진 구절" },
  backNone:   { en: "A verse you miss and then pass again shows here.", ko: "놓쳤다가 다시 통과한 구절이 여기에 보여요." },
  // The page's parts (v2.633.0)
  nothingYet: { en: "The verses you learn stand here.", ko: "외운 구절이 여기에 보여요." },
  vVerses:    { en: "Verse list", ko: "구절 목록" },
  vCal:       { en: "Calendar", ko: "달력" },
  vGrit:      { en: "Badge: {name}", ko: "배지: {name}" },
  vGritN:     { en: "{n} of {t} verses", ko: "{t}절 중 {n}절", one: "{n} of {t} verse", count: "t" },
  chapH:      { en: "Revelation {c}", ko: "계시록 {c}장" },
  lvWell:     { en: "Know it well", ko: "잘 알아요" },
  lvThere:    { en: "Getting there", ko: "익히는 중" },
  lvNot:      { en: "Not yet", ko: "아직" },
  lvWellP:    { en: "Right from memory twice in a row.", ko: "두 번 이어서 기억해 맞힌 구절이에요." },
  lvTherePOff:{ en: "On the way.", ko: "외우는 중이에요." },
  gritOff:    { en: "It waits while reviews are off.", ko: "복습이 꺼져 있는 동안은 그대로 기다려요." },
  lvThereP:   { en: "On the way. They come back until they stay.", ko: "외우는 중이에요. 남을 때까지 다시 나와요." },
  lvNone:     { en: "None yet.", ko: "아직 없어요." },
  mapLabel:   { en: "{ch}: {w} know it well, {g} getting there, {n} not yet", ko: "{ch}: 잘 아는 구절 {w}, 익히는 중 {g}, 아직 {n}" },
  mapMore:    { en: "Show {n} more chapters", ko: "{n}장 더 보기", one: "Show {n} more chapter" },
  listNow:    { en: "For today", ko: "오늘 쓸 구절" },
  listWait:   { en: "Can wait", ko: "나중에 해도 되는 구절" },
  whereH:     { en: "What's that verse again?", ko: "그 구절이 뭐였더라?" },
  whereDue:   { en: "{n} verses are ready to be found again in the book.", ko: "책에서 다시 찾아볼 구절이 {n}개 있어요.", one: "{n} verse is ready to be found again in the book.", count: "n" },
  whereGo:    { en: "Find them", ko: "찾아보기" },
  whyMissed:  { en: "missed last time", ko: "지난번에 놓침" },
  // Next
  calLabel:   { en: "Review calendar", ko: "복습 달력" },
  dayToday:   { en: "Today, {date}", ko: "오늘, {date}" },
  dayRvN:     { en: "Reviews ({n})", ko: "복습 ({n})" },
  dayNewN:    { en: "New verses ({n})", ko: "새 구절 ({n})" },
  dayMockP:   { en: "The whole passage: {passage} in {ver}, {t} verses.", ko: "본문 전체: {passage} ({ver} 번역본), {t}개 구절.", one: "The whole passage: {passage} in {ver}, {t} verse.", count: "t" },
  dayRv:      { en: "Reviews", ko: "복습" },
  dayEnd:     { en: "Your plan's date.", ko: "계획한 날짜예요." },
  keyRv:      { en: "Reviews", ko: "복습" },
  keyNew:     { en: "New verses", ko: "새 구절" },
  keyMock:    { en: "Mock test", ko: "모의시험" },
  keySpare:   { en: "Catch-up day", ko: "보충일" },
  daySpareP:  { en: "Nothing new is planned. If you miss a study day, the plan moves along and uses this day.", ko: "새로 외울 구절이 없어요. 공부하는 날을 놓치면 계획이 하루씩 밀려 이날을 써요." },
  dayMockCh:  { en: "You can also test one chapter at a time. Kept my word! needs the whole passage in one test.", ko: "한 장씩 시험을 볼 수도 있어요. '내 말을 지켰도다!'는 본문 전체를 한 번에 통과해야 해요." },
  dayMockChP: { en: "You can also test one chapter at a time. The whole passage in one test completes the plan.", ko: "한 장씩 시험을 볼 수도 있어요. 본문 전체를 한 번에 통과하면 계획을 마쳐요." },
  later:      { en: "{n} more reviews after {date}.", ko: "{date} 이후에 복습 {n}개가 더 있어요.", one: "{n} more review after {date}." },
  // Goal editor
  edH:        { en: "Study plan", ko: "공부 계획" },
  edPassage:  { en: "Passage", ko: "본문" },
  edVer:      { en: "Version", ko: "번역본" },
  edBy:       { en: "Know it by", ko: "외울 날짜" },
  edRunup:    { en: "Start full mock tests", ko: "모의시험 시작" },
  edRunupN:   { en: "{n} days before", ko: "{n}일 전", one: "{n} day before" },
  edWeek1:    { en: "1 week before", ko: "1주 전" },
  edWeek2:    { en: "2 weeks before", ko: "2주 전" },
  edCustom:   { en: "Other", ko: "직접 입력" },
  edCustomL:  { en: "Days before the date (0 is the date itself)", ko: "날짜 며칠 전 (0은 그날)" },
  edDays:     { en: "Days you can study", ko: "공부할 수 있는 요일" },
  edMinutes:  { en: "About how long a day", ko: "하루 공부 시간" },
  edSave:     { en: "Save plan", ko: "계획 저장" },
  edReplace:  { en: "Replace plan", ko: "계획 바꾸기" },
  edReplaceN: { en: "You have one study plan at a time. Saving this replaces {passage}.", ko: "공부 계획은 한 번에 하나예요. 저장하면 지금 계획({passage})이 이 계획으로 바뀌어요." },
  edWhole:    { en: "All of Revelation", ko: "요한계시록 전체" },
  edCancel:   { en: "Cancel", ko: "취소" },
  close:      { en: "Close", ko: "닫기" },
  edPlanA:    { en: "{t} verses to learn.", ko: "외울 구절 {t}개.", one: "{t} verse to learn.", count: "t" },
  edMix:      { en: "{t} verses: {n} already learned, {r} to learn.", ko: "{t}개 구절 중 {n}개는 이미 외웠고, {r}개를 외우면 돼요.", one: "{t} verse: {n} already learned, {r} to learn.", count: "t" },
  edAllL:     { en: "You've already learned all {t} verses, so this plan goes straight to mock tests.", ko: "{t}개 구절을 이미 모두 외웠으니, 이 계획은 바로 모의시험으로 가요.", one: "You've already learned the {t} verse, so this plan goes straight to mock tests.", count: "t" },
  edAllL1:    { en: "You've already learned this verse, so this plan goes straight to mock tests.", ko: "이미 외운 구절이니, 이 계획은 바로 모의시험으로 가요." },
  edAgainA:   { en: "{t} verses to learn again.", ko: "다시 외울 구절 {t}개.", one: "{t} verse to learn again.", count: "t" },
  edAgainP:   { en: "{n} of {t} verses learned again, {r} to go.", ko: "{t}개 중 {n}개를 다시 외웠고, {r}개가 남았어요.", one: "{n} of {t} verse learned again, {r} to go.", count: "t" },
  edAgainAll: { en: "You've learned all {t} again. This plan goes straight to mock tests.", ko: "{t}개를 모두 다시 외웠어요. 바로 모의시험으로 가요.", count: "t" },
  edLearnedQ: { en: "Verses you've already learned", ko: "이미 외운 구절" },
  edSkip:     { en: "Skip them", ko: "건너뛰기" },
  edAgain:    { en: "Learn them again", ko: "다시 외우기" },
  edWhich:    { en: "Show the {n} already learned", ko: "이미 외운 {n}개 보기", one: "Show the one already learned" },
  edNeedsRv:  { en: "{n} of them need review.", ko: "그중 {n}개는 복습이 필요해요.", one: "{n} of them needs review." },
  edNeedsRv1: { en: "It needs review.", ko: "복습이 필요한 구절이에요." },
  edOtherV:   { en: "{n} of them were learned in another version. The mock tests are in {ver}.", ko: "그중 {n}개는 다른 번역본으로 외웠어요. 모의시험은 {ver} 번역본으로 봐요.", one: "{n} of them was learned in another version. The mock tests are in {ver}." },
  edOtherV1:  { en: "You learned it in another version. The mock tests are in {ver}.", ko: "다른 번역본으로 외운 구절이에요. 모의시험은 {ver} 번역본으로 봐요." },
  edAgainN:   { en: "Your reviews, counts and achievements stay as they are.", ko: "복습 기록과 외운 구절 수, 업적은 그대로 남아요." },
  edPlanB:    { en: "Over {d} study days, {n} new a day (about {time}).", ko: "공부하는 날 {d}일 동안 하루에 {n}개 (약 {time})." },
  edPlanBs:   { en: "Over {d} study days, {n} new a day.", ko: "공부하는 날 {d}일 동안 하루에 {n}개." },   // under the box that names the minutes
  edPlanB1:   { en: "One study day: {date}, about {time}.", ko: "공부하는 날은 {date} 하루, 약 {time}이에요." },
  edPlanB1s:  { en: "One study day: {date}.", ko: "공부하는 날은 {date} 하루예요." },
  edPlanC:    { en: "Mock tests from {date}, {n} days before.", ko: "모의시험은 {n}일 전인 {date}부터예요.", one: "Mock tests from {date}, {n} day before." },
  edPlanCD:   { en: "The mock test is on {date}, the date itself.", ko: "모의시험은 정한 날짜인 {date}에 있어요." },
  edPlanCT:   { en: "Mock tests from today until {date}.", ko: "모의시험은 오늘부터 {date}까지예요." },
  edFit:      { en: "Mock tests from {date}, not {n} days before, so there is time to learn first.", ko: "먼저 외울 시간을 두려고, 모의시험은 {n}일 전이 아니라 {date}부터예요.", one: "Mock tests from {date}, not {n} day before, so there is time to learn first." },
  edFitD:     { en: "The mock test is on {date} itself, not {n} days before, so there is time to learn first.", ko: "먼저 외울 시간을 두려고, 모의시험은 {n}일 전이 아니라 정한 날짜인 {date}에 봐요.", one: "The mock test is on {date} itself, not {n} day before, so there is time to learn first." },
  edEvery:    { en: "None of the days you picked come before {date}, so every day left is a study day.", ko: "고른 요일이 {date} 전에 없어서, 남은 날을 모두 공부하는 날로 써요." },
  edTight:    { en: "That's a little over the {min} a day you chose.", ko: "고른 하루 {min}보다 조금 많아요." },
  // v2.646.0: the box of a tough plan, its ways out, and what it says after one of them
  toughH2:    { en: "This plan will be tough", ko: "쉽지 않은 계획이에요" },
  toughH3:    { en: "This plan will be very tough", ko: "아주 벅찬 계획이에요" },
  toughNeed:  { en: "It needs about", ko: "필요한 시간 (약)" },
  toughHave:  { en: "You chose", ko: "고른 시간" },
  toughDay:   { en: "{time} a day", ko: "하루 {time}" },
  toughP2:    { en: "It can be done, and you can save it just like this.", ko: "해낼 수 있어요. 이대로 저장해도 돼요." },
  toughP3:    { en: "That's a lot for one day. You can still save it and go as far as you can.", ko: "하루에 하기에는 많아요. 그래도 저장하고 할 수 있는 만큼 해도 돼요." },
  toughEase:  { en: "To make it easier", ko: "더 쉽게 하려면" },
  easeEnd:    { en: "Know it by {date}", ko: "{date}까지 외우기" },
  easeMin:    { en: "Study {time} a day", ko: "하루 {time} 공부하기" },
  easeWd:     { en: "Study every day", ko: "날마다 공부하기" },
  easeSkip:   { en: "Skip the {n} you've learned", ko: "이미 외운 {n}개 건너뛰기", one: "Skip the one you've learned" },
  easedH:     { en: "This plan fits now", ko: "이제 알맞은 계획이에요" },
  easedEnd:   { en: "You have until {date}.", ko: "{date}까지 외우면 돼요." },
  easedMin:   { en: "You study {time} a day.", ko: "하루 {time} 공부해요." },
  easedWd:    { en: "You study every day.", ko: "날마다 공부해요." },
  easedSkip:  { en: "The verses you've learned are left out.", ko: "이미 외운 구절은 건너뛰어요." },
  undo:       { en: "Undo", ko: "되돌리기" },
  // v2.651.0: a plan said in plain words (plan-words.js reads it)
  sayL:       { en: "Say it in your own words", ko: "말하듯이 적어 보세요" },
  sayEx:      { en: "For example: {ex}", ko: "예: {ex}" },
  sayExE:     { en: "Revelation 1 to 3 by Easter, 20 minutes a day, not on Sundays", ko: "1장부터 3장까지, 부활절까지 하루 20분, 일요일은 빼고" },
  sayExM:     { en: "Revelation 1 to 3 by the end of {m}, 20 minutes a day, not on Sundays", ko: "1장부터 3장까지, {m} 말까지 하루 20분, 일요일은 빼고" },
  sayBy:      { en: "by {date}", ko: "{date}까지" },
  sayVerses:  { en: "{n} verses a day, about {time}", ko: "하루 {n}절 (약 {time})", one: "{n} verse a day, about {time}" },
  sayBut:     { en: "every day but {d}", ko: "{d} 빼고 매일" },
  sayWeek:    { en: "weekdays", ko: "평일" },
  sayEnds:    { en: "weekends", ko: "주말" },
  sayDaily:   { en: "every day", ko: "매일" },
  sayMock:    { en: "mock tests from {n} days before", ko: "모의시험은 {n}일 전부터", one: "mock tests from {n} day before" },
  sayMock0:   { en: "the mock test on the date itself", ko: "모의시험은 정한 날짜에" },
  sayAgain:   { en: "learned verses again", ko: "이미 외운 구절도 다시" },
  sayNoEnd:   { en: "No date in there yet, so it stays at {v}.", ko: "날짜가 아직 없어서 {v} 그대로예요." },
  sayNoPass:  { en: "No passage in there yet, so it stays at {v}.", ko: "본문이 아직 없어서 {v} 그대로예요." },
  sayKept:    { en: "You picked {v} below, so that stays.", ko: "아래에서 고른 {v} 그대로 둘게요." },
  sayStart:   { en: "A plan starts on the day you save it.", ko: "계획은 저장하는 날부터 시작해요." },
  sayPace:    { en: "The date and your study days decide how much there is each day.", ko: "하루에 얼마나 할지는 날짜와 요일에 맞춰 정해져요." },
  sayRest:    { en: "Not understood: {q}", ko: "알아듣지 못한 부분: {q}" },
  sayNone:    { en: "There is no passage, date or study day in that. Try it like the example, or fill in the plan below.", ko: "본문이나 날짜, 요일을 찾지 못했어요. 예처럼 적거나 아래에서 골라 주세요." },
  sayQ_passage_two:    { en: "Which passage?", ko: "어느 본문으로 할까요?" },
  sayQ_passage_gap:    { en: "A plan holds one passage without a gap. Which one?", ko: "계획 하나에는 끊기지 않고 이어진 본문만 담을 수 있어요. 어느 쪽으로 할까요?" },
  sayQ_passage_beyond: { en: "Revelation has {n} chapters. Pick yours below.", ko: "요한계시록은 {n}장까지예요. 아래에서 골라 주세요." },
  sayQ_passage_verses: { en: "Chapter {c} has {n} verses. Pick yours below.", ko: "{c}장은 {n}절까지예요. 아래에서 골라 주세요." },
  sayQ_passage_versesO:{ en: "Chapter {c} has {n} verses. Is it this?", ko: "{c}장은 {n}절까지예요. 이렇게 할까요?" },
  sayQ_passage_book:   { en: "A plan here is for Revelation. Pick its chapters below.", ko: "여기서는 요한계시록만 계획할 수 있어요. 아래에서 장을 골라 주세요." },
  sayQ_passage_which:  { en: "Which chapters? Name them here, or pick them below.", ko: "몇 장이에요? 여기에 적거나 아래에서 골라 주세요." },
  sayQ_passage_half:   { en: "Up to which chapter?", ko: "몇 장까지예요?" },
  sayQ_passage_scene:  { en: "Which chapters is that in? Name them here, or pick them below.", ko: "몇 장에 있는 말씀이에요? 여기에 적거나 아래에서 골라 주세요." },
  sayQ_end_two:        { en: "Which date?", ko: "어느 날짜예요?" },
  sayQ_end_past:       { en: "That date has passed. Pick a later one below.", ko: "이미 지난 날짜예요. 아래에서 앞으로의 날짜를 골라 주세요." },
  sayQ_end_noDay:      { en: "The calendar has no {q}. Pick the date below.", ko: "{q}: 달력에 없는 날짜예요. 아래에서 골라 주세요." },
  sayQ_end_when:       { en: "When is {q}? Pick the date below.", ko: "{q}: 며칠이에요? 아래에서 날짜를 골라 주세요." },
  sayQ_min_two:        { en: "How long a day?", ko: "하루에 얼마나 할까요?" },
  sayQ_min_week:       { en: "How long on one study day? Pick it below.", ko: "공부하는 날 하루에 얼마나 할까요? 아래에서 골라 주세요." },
  sayQ_min_least:      { en: "A study day has at least {n} minutes.", ko: "공부하는 날은 적어도 {n}분이에요." },
  sayQ_min_most:       { en: "A study day has at most 8 hours.", ko: "공부하는 날은 길어도 8시간이에요." },
  sayQ_days_two:       { en: "Which days?", ko: "어느 요일이에요?" },
  sayQ_days_which:     { en: "Which days? Pick them below.", ko: "무슨 요일이에요? 아래에서 골라 주세요." },
  sayQ_days_none:      { en: "That leaves no day to study. Pick your days below.", ko: "공부할 요일이 남지 않아요. 아래에서 골라 주세요." },
  sayQ_tr_two:         { en: "Which version?", ko: "어느 번역본이에요?" },
  sayQ_tr_other:       { en: "That version isn't here yet. Which one of these?", ko: "그 번역본은 아직 없어요. 이 중에서 어느 것으로 할까요?" },
  sayQ_mock_two:       { en: "When do the mock tests start?", ko: "모의시험은 언제부터 볼까요?" },
  sayQ_mock_when:      { en: "Mock tests start some days before your date. Pick how many below.", ko: "모의시험은 정한 날짜 며칠 전부터예요. 아래에서 골라 주세요." },
  edHuge:     { en: "That's more than a day can hold. You can still save it and go as far as you can.", ko: "하루에 다 하기는 어려운 양이에요. 그래도 저장하고 할 수 있는 만큼 해도 돼요." },
  edBetterP:  { en: "At {min} a day, it fits by {date}.", ko: "하루 {min}이면 {date}까지 할 수 있어요." },
  edBetterM:  { en: "With {n} days of mock tests, it fits by {date}.", ko: "모의시험을 {n}일 두면 {date}까지 할 수 있어요.", one: "With {n} day of mock tests, it fits by {date}." },
  edBetterW:  { en: "On the days you picked, it fits by {date}.", ko: "고른 요일에만 하면 {date}까지 할 수 있어요." },
  edBetter:   { en: "Use {date}", ko: "{date} 쓰기" },
  edEarly:    { en: "All learned by {date}, {n} days before the date.", ko: "{date}까지 모두 외워요. 정한 날짜 {n}일 전이에요.", one: "All learned by {date}, {n} day before the date." },
  edMinNote1: { en: "Counted at about {m} minutes a verse.", ko: "구절 하나에 약 {m}분으로 잡았어요.", one: "Counted at about {m} minute a verse.", count: "m" },
  edMinNote:  { en: "About {m} minutes for the day's first verse, and {x} more for each one after it.", ko: "하루의 첫 구절은 약 {m}분, 다음 구절부터는 {x}분씩 더 잡았어요.", one: "About {m} minute for the day's first verse, and {x} more for each one after it.", count: "m" },
  edMinNoteR: { en: "About {m} minutes for the day's first verse, and {x} more for each one after it. After {r} verses, it starts again at {m}.", ko: "하루의 첫 구절은 약 {m}분, 다음 구절부터는 {x}분씩 더 잡았어요. {r}개를 외우면 다시 {m}분부터예요.", one: "About {m} minute for the day's first verse, and {x} more for each one after it. After {r} verses, it starts again at {m}.", count: "m" },
  edLoading:  { en: "Loading the passage…", ko: "본문을 불러오는 중…" },
  pbPassage:  { en: "Choose a passage that ends after it starts.", ko: "끝이 시작보다 뒤에 오도록 본문을 고르세요." },
  pbEndPast:  { en: "Pick a date from tomorrow on, so there is at least one day to learn.", ko: "외울 날이 하루는 있도록 내일부터의 날짜를 고르세요." },
  pbNoEnd:    { en: "Pick the date to know it by.", ko: "외울 날짜를 고르세요." },
  pbFar:      { en: "Pick a date within the next 10 years.", ko: "10년 안의 날짜를 고르세요." },
  pbNoDays:   { en: "Pick at least one day you can study.", ko: "공부할 요일을 하나 이상 고르세요." },
  // Mock test
  tsH:        { en: "Mock test", ko: "모의시험" },
  tsIntro:    { en: "{t} verses in {ver}, one at a time. Every verse has to pass, as in a review. Nothing here changes your reviews.", ko: "{ver} 번역본으로 {t}개 구절을 하나씩 봐요. 복습처럼 모든 구절을 통과해야 해요. 이 시험은 복습 기록을 바꾸지 않아요.", one: "{t} verse in {ver}. It has to pass, as in a review. Nothing here changes your reviews.", count: "t" },
  tsStart:    { en: "Start the test", ko: "시험 시작" },
  tsProgress: { en: "{i} of {n}", ko: "{n}개 중 {i}번째" },
  tsPrompt:   { en: "Type the verse from memory", ko: "기억나는 대로 구절을 입력하세요" },
  tsCheck:    { en: "Check", ko: "확인" },
  tsSkip:     { en: "I don't remember", ko: "기억이 안 나요" },
  tsNext:     { en: "Next verse", ko: "다음 구절" },
  tsFinish:   { en: "See results", ko: "결과 보기" },
  tsPass:     { en: "Passed", ko: "통과" },
  tsHere:     { en: "Here it is", ko: "이 구절이에요" },
  tsMiss:     { en: "Missed", ko: "놓침" },
  tsScore:    { en: "{p} of {t} verses passed", ko: "{t}개 중 {p}개 통과", one: "{p} of {t} verse passed", count: "t" },
  tsKept:     { en: "Every verse passed. Study plan completed.", ko: "모든 구절을 통과했어요. 공부 계획을 마쳤어요." },
  tsWhat:     { en: "What to test", ko: "시험 범위" },
  tsWhole:    { en: "The whole passage ({t} verses)", ko: "본문 전체 ({t}개 구절)", one: "The whole passage ({t} verse)", count: "t" },
  tsChap:     { en: "Chapter {c} ({t} verses)", ko: "{c}장 ({t}개 구절)", one: "Chapter {c} ({t} verse)", count: "t" },
  tsWholeNote:{ en: "Passing every verse of the whole passage in one test completes the plan and earns Kept my word!", ko: "본문 전체를 한 번에 모두 통과하면 계획을 마치고 '내 말을 지켰도다!' 업적을 얻어요." },
  tsChNote:   { en: "Practice one chapter at a time. Kept my word! needs the whole passage in one test.", ko: "한 장씩 연습해요. '내 말을 지켰도다!'는 본문 전체를 한 번에 통과해야 해요." },
  // v2.190.0: a plan that holds no whole chapter completes, but doesn't earn it.
  tsPartPlan: { en: "Passing every verse in one test completes the plan. Kept my word! needs a plan with at least one whole chapter.", ko: "모든 구절을 한 번에 통과하면 계획을 마쳐요. '내 말을 지켰도다!'는 한 장 전체 이상이 든 계획이어야 얻어요." },
  tsChNoteP:  { en: "Practice one chapter at a time. The whole passage in one test completes the plan.", ko: "한 장씩 연습해요. 본문 전체를 한 번에 통과하면 계획을 마쳐요." },
  tsScoreCh:  { en: "Chapter {c}: {p} of {t} verses passed", ko: "{c}장: {t}개 중 {p}개 통과", one: "Chapter {c}: {p} of {t} verse passed", count: "t" },
  tsChPass:   { en: "Chapter {c} passed. Take the whole passage in one test to complete the plan.", ko: "{c}장을 통과했어요. 본문 전체를 한 번에 통과하면 계획을 마쳐요." },
  tsAgain:    { en: "Keep going: review the missed verses and test again.", ko: "계속해요. 놓친 구절을 복습하고 다시 시험을 보세요." },
  tsMissedH:  { en: "Missed in this test", ko: "이번 시험에서 놓친 구절" },
  tsGuestAch: { en: "Sign in to earn achievements.", ko: "로그인하면 업적을 얻을 수 있어요." },
  tsSaveFail: { en: "This result couldn't be saved. Check your connection.", ko: "이 결과를 저장하지 못했어요. 연결을 확인해 주세요." },
  tsLeave:    { en: "Stop the test? This attempt won't be saved.", ko: "시험을 그만할까요? 이번 시도는 저장되지 않아요." },
  tsBack:     { en: "Back to your verses", ko: "내 구절로" },
  refShort:   { en: "Rev {c}:{v}", ko: "계 {c}:{v}" }
};
function L(){ return R.lang(); }
function T(key, params){
  var row = S[key] || {}, s = row[L()] || row.en || key;
  if (row.one && L() !== "ko" && params && Number(params[row.count || "n"]) === 1) s = row.one;
  Object.keys(params || {}).forEach(function(p){ s = s.split("{" + p + "}").join(params[p]); });
  return s;
}
var R = null, G = null;
function esc(s){ return R.esc(s); }
function $(id){ return document.getElementById(id); }
var VER_SHORT = { niv2011: "NIV 2011", niv1984: "NIV 1984", korean: "개역한글" };

// ── Drawn icons from the site's kit (icons.css, RRG.ic), no emoji
// labels (the owner, 23 Dec 2026). ──
var IC = { shield: "shield", clock: "clock", wave: "warn", flag: "flag", check: "check", rise: "trend", cal: "calendar", scroll: "book", close: "x" };
function icon(name, cls){
  var n = IC[name] || name, h = typeof RRG !== "undefined" && RRG && typeof RRG.ic === "function" ? RRG.ic(n) : "";
  return '<span class="rs-ic' + (cls ? " " + cls : "") + '" aria-hidden="true">' + h + '</span>';
}

// ── State ──
var pg = { store: null, owner: null, goals: {}, goal: null, today: 0, gen: 0, sel: null, armRemove: false, ed: null, ts: null, saveFail: false, view: "", maps: false };
function trOf(k){ return R.trOf(pg.store, k); }
function chip(k, extra, cls){
  var p = R.keyParts(k);
  return '<span class="rs-chip' + (cls ? " " + cls : "") + '" data-k="' + esc(k) + '"><b>' + esc(T("refShort", { c: p[0], v: p[1] })) + '</b>' +
    (extra ? ' <span class="rs-chip-sub">' + esc(extra) + '</span>' : '') + '</span>';
}
// A long list shows its first verses and keeps the rest one tap away
// (a short plan can put a whole chapter, or the book, on one day).
var CHIPS_SHOWN = 24, CHIPS_FIRST = 15;
function chips(list, all){
  if (all || list.length <= CHIPS_SHOWN) return '<div class="rs-chips">' + list.join("") + '</div>';
  return '<div class="rs-chips">' + list.slice(0, CHIPS_FIRST).join("") + '</div><details class="rs-more"><summary>' + esc(T("moreN", { n: list.length - CHIPS_FIRST })) + '</summary>' +
    '<div class="rs-chips">' + list.slice(CHIPS_FIRST).join("") + '</div></details>';
}
// Minutes as people say them: past an hour and a half, in hours.
// The minutes somebody chose, as they are (timeText rounds what a plan needs to half hours).
function minText(m){ return m >= 90 && m % 30 === 0 ? timeText(m) : T("factMin", { n: m }); }
function timeText(m){ return m < 90 ? T("factMin", { n: m }) : T("factHr", { n: Math.round(m / 30) / 2 }); }
// The button that hands new verses to the game, saying how many when it
// is not all of them (one round takes a few; TPGoals.nextRound).
function learnLabel(keys, learned){
  var left = keys.filter(function(k){ return !learned[k]; }).length, n = G.nextRound(pg.goal, keys, learned).length;
  return n < left ? T("learnNext", { n: n }) : T("learnFv");
}
function mockText(plan){
  return plan.mockDays > 0 ? T(plan.fitted ? "factMockF" : "factMockV", { date: R.fmtDay(plan.mockStart), n: plan.mockDays }) : T(plan.fitted ? "factMockDF" : "factMockD", { date: R.fmtDay(plan.mockStart) });
}
function tile(ic, n, label, tone){
  return '<div class="rs-tile rs-' + tone + '">' + icon(ic) + '<span class="rs-tile-n">' + esc(n) + '</span><span class="rs-tile-l">' + esc(label) + '</span></div>';
}
function weekdayName(w, long){
  // Day 3 is Sunday 4 Jan 1970, so 3 + w has weekday w.
  try { return R.dayToDate(3 + w).toLocaleDateString(L() === "ko" ? "ko-KR" : "en-AU", { weekday: long ? "long" : "short" }); } catch(e){ return String(w); }
}
var WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
function daysText(wd){
  if (String(wd).length === 7) return T("everyDay");
  return WEEK_ORDER.filter(function(w){ return String(wd).indexOf(String(w)) >= 0; }).map(function(w){ return weekdayName(w); }).join(", ");
}

// The new verses of a study day as people say them: "4", or "4 or 5" where they don't share out evenly.
function aDay(plan){ var a = plan.perDayMin, b = plan.perDayMax; return a === b ? b : a + (L() === "ko" ? "~" : b - a === 1 ? " or " : " to ") + b; }

// ── Goal panel ──
function goalPanel(){
  var g = pg.goal;
  if (!g){
    return '<div class="panel rs-goal" id="rsGoal">' +
      '<p class="rs-lead-sm">' + esc(T("goalNoneP")) + '</p>' + planHow() +
      '<div class="btn-row"><button type="button" class="primary" id="rsGoalSet">' + esc(T("goalSet")) + '</button></div></div>';
  }
  var learned = G.learned(g, pg.store), plan = G.plan(g, pg.today, learned);
  var pct = plan.total ? Math.round(100 * plan.learned / plan.total) : 0;
  var h = '<div class="panel rs-goal" id="rsGoal">' +
    '<p class="rs-goal-title">' + esc(T("goalTitle", { passage: R.goalPassage(g), ver: R.verName(g.tr) })) + '</p>' +
    '<p class="rs-goal-by">' + icon("cal") + esc(T("goalBy", { date: R.fmtDay(g.end) })) + '</p>' +
    '<div class="rs-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + plan.total + '" aria-valuenow="' + plan.learned + '"><span style="width:' + pct + '%"></span></div>' +
    '<p class="rs-bar-l">' + esc(T(g.again ? "goalProgA" : "goalProg", { n: plan.learned, t: plan.total })) + '</p>';
  var tight = { time: timeText(plan.minutesNeeded), min: minText(g.min) }, going = T("stOnTrack", { n: aDay(plan) });
  var st = { onTrack: going, behind: T("stBehind", { n: plan.behind }),
    // v2.646.0: a tough plan keeps a quiet sign here, for whoever thinks of moving the date
    tight: plan.tough ? T(plan.tough > 2 ? "stTough3" : plan.tough > 1 ? "stTough" : "stTight", tight) : plan.behind ? T("stBehind", { n: plan.behind }) : going,
    learned: T(plan.mockDays > 0 ? "stLearned" : "stLearnedD", { date: R.fmtDay(plan.mockStart) }), mock: T("stMock"), mockGaps: T("stMockGaps", { n: plan.remaining }),
    done: T("stDone", { date: R.fmtDay(g.done) }), past: T("stPast") }[plan.status];
  // v2.206.0: a plan that is short or running late is news, not a fault:
  // no line here is red (the owner, 25 Dec 2026: an unrealistic plan is
  // still a plan).
  h += '<p class="rs-status' + (plan.status === "done" ? " rs-status-good" : plan.tough > 1 ? " rs-status-tough" : "") + '">' + (plan.tough > 1 ? icon("wave") + '<span>' + esc(st) + '</span>' : esc(st)) + '</p>';
  if (plan.everyDay && plan.status !== "past" && plan.status !== "done") h += '<p class="note">' + esc(T("stEvery")) + '</p>';
  if (plan.status === "mockGaps"){
    // The date itself with verses still to learn: the next few, ready to learn.
    var gaps = plan.keys.filter(function(k){ return !learned[k]; }).slice(0, 5);
    h += '<p class="rs-label">' + esc(T("gapsH")) + '</p>' + chips(gaps.map(function(k){ return chip(k, "", "rs-chip-new"); })) +
      '<div class="btn-row"><button type="button" class="primary" id="rsLearnGaps">' + esc(learnLabel(plan.keys, learned)) + '</button></div>';
  }
  if (plan.status === "onTrack" || plan.status === "behind" || plan.status === "tight"){
    if (plan.todayKeys.length){
      h += '<p class="rs-label">' + esc(T("todayNew")) + '</p>' + chips(plan.todayKeys.map(function(k){
        return chip(k, "", learned[k] ? "rs-chip-done" : "");
      }));
      if (plan.todayKeys.some(function(k){ return !learned[k]; }))
        h += '<div class="btn-row"><button type="button" class="primary" id="rsLearn">' + esc(learnLabel(plan.todayKeys, learned)) + '</button></div>';
    } else if (plan.plan.length) h += '<p class="note">' + esc(T("todayNone", { date: R.fmtDay(plan.plan[0].d) })) + '</p>';
  }
  if (plan.remaining && !g.again && !g.done) h += planHow();
  h += '<dl class="rs-facts">' +
    '<div><dt>' + esc(T("factDays")) + '</dt><dd>' + esc(daysText(g.wd)) + '</dd></div>' +
    '<div><dt>' + esc(T("factTime")) + '</dt><dd>' + esc(T("factMin", { n: g.min })) + '</dd></div>' +
    '<div><dt>' + esc(T("factMock")) + '</dt><dd>' + esc(mockText(plan)) + '</dd></div></dl>';
  if (plan.status !== "done" && plan.status !== "past") h += worldRow(g);
  var tests = G.tests(g);
  if (tests.length){
    h += '<p class="rs-label">' + esc(T("testsH")) + '</p><ul class="rs-tests">' + tests.slice(-5).reverse().map(function(t){
      return '<li' + (t.p === t.t ? ' class="rs-test-pass"' : '') + '>' + esc(t.c ? T("testLineCh", { date: R.fmtDay(t.d), c: t.c, p: t.p, t: t.t }) : T("testLine", { date: R.fmtDay(t.d), p: t.p, t: t.t })) + '</li>';
    }).join("") + '</ul>';
  }
  h += '<div class="btn-row">';
  if (plan.testOpen && !g.done) h += '<button type="button"' + (plan.remaining ? '' : ' class="primary"') + ' id="rsTest">' + esc(T("takeTest")) + '</button>';
  if (g.done) h += '<button type="button" class="primary" id="rsGoalSet">' + esc(T("newGoal")) + '</button>';
  else if (plan.status === "past") h += '<button type="button" class="primary" id="rsGoalEdit">' + esc(T("newDate")) + '</button><button type="button" id="rsGoalSet">' + esc(T("newGoal")) + '</button>';
  else h += '<button type="button" id="rsGoalEdit">' + esc(T("edit")) + '</button><button type="button" id="rsGoalSet">' + esc(T("newGoal")) + '</button>';
  h += '<button type="button" class="rs-quiet" id="rsGoalRemove">' + esc(pg.armRemove ? T("removeArm") : T("remove")) + '</button></div>';
  if (pg.saveFail) h += '<p class="note rv-save-fail" role="alert">' + esc(T("saveFail")) + '</p>';
  return h + '</div>';
}

// ── Past ──
function pastPanel(){
  var p = pgPast(pg.store, pg.today, R.log);
  var h = '<div class="panel rs-past">' +
    '<div class="rs-tiles">' + tile("scroll", p.reviews, T("tReviews"), "accent") +
    tile("check", p.rate === null ? "–" : p.rate + "%", T("tRate"), "good") +
    tile("rise", p.cameBack.length, T("tBack"), "accent") + '</div>';
  if (!p.reviews) h += '<p class="note">' + esc(T("pastNone")) + '</p>';
  else {
    h += chart(p.weeks, p.nearly);
    h += '<p class="note">' + esc(T("pastFrom", { date: R.fmtDay(p.first) })) + '</p>';
  }
  h += '<p class="rs-label">' + esc(T("backH")) + '</p>' +
    (p.cameBack.length ? chips(p.cameBack.map(function(k){ return chip(k, R.verName(trOf(k))); })) : '<p class="note">' + esc(T("backNone")) + '</p>');
  return h + '</div>';
}
function chart(weeks, near){
  var W = 560, H = 190, padL = 28, padB = 30, padT = 10, max = 1;
  weeks.forEach(function(w){ max = Math.max(max, w.p + w.q + w.m); });
  var step = Math.max(1, Math.ceil(max / 4)), top = step * Math.ceil(max / step);
  var bw = (W - padL) / weeks.length, inner = H - padB - padT, s = '';
  for (var y = 0; y <= top; y += step){
    var yy = padT + inner - inner * y / top;
    s += '<line class="rs-grid" x1="' + padL + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '"/><text class="rs-axis" x="' + (padL - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + y + '</text>';
  }
  weeks.forEach(function(w, i){
    var x = padL + i * bw + bw * 0.2, bwi = bw * 0.6;
    var hp = inner * w.p / top, hq = inner * w.q / top, hm = inner * w.m / top, base = padT + inner;
    if (w.p) s += '<rect class="rs-bar-p" x="' + x + '" y="' + (base - hp) + '" width="' + bwi + '" height="' + hp + '" rx="3"><title>' + esc(T("keyPass")) + ': ' + w.p + '</title></rect>';
    if (w.q) s += '<rect class="rs-bar-q" x="' + x + '" y="' + (base - hp - hq) + '" width="' + bwi + '" height="' + hq + '" rx="3"><title>' + esc(T("keyNear")) + ': ' + w.q + '</title></rect>';
    if (w.m) s += '<rect class="rs-bar-m" x="' + x + '" y="' + (base - hp - hq - hm) + '" width="' + bwi + '" height="' + hm + '" rx="3"><title>' + esc(T("keyMiss")) + ': ' + w.m + '</title></rect>';
    var lab = "";
    try { lab = R.dayToDate(w.start).toLocaleDateString(L() === "ko" ? "ko-KR" : "en-AU", { day: "numeric", month: "short" }); } catch(e){}
    if (i % 2 === 0 || weeks.length <= 6) s += '<text class="rs-axis" x="' + (x + bwi / 2) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(lab) + '</text>';
  });
  return '<figure class="rs-chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(T("chartLabel")) + '">' + s + '</svg>' +
    '<figcaption class="rs-key"><span class="rs-key-p"></span>' + esc(T("keyPass")) + (near ? '<span class="rs-key-q"></span>' + esc(T("keyNear")) : '') + '<span class="rs-key-m"></span>' + esc(T("keyMiss")) + '</figcaption></figure>';
}

// ── What stands on the page itself (v2.633.0) ──
// Today's card (review.js, the same as on Home), a small map for each chapter begun, and a way into everything else, each one press away.
var MAPS_SHOWN = 5;
// v2.644.0 (asked by the owner, 28 Dec 2026: "shows how verses appear in here"): on the page itself while the list is short, always under the verse list.
var HOW_SHORT = 10;
function howPanel(){ return '<div class="panel rs-how">' + icon("plus") + '<p>' + esc(RRG.t("rv.how")) + '</p><a class="rs-link" href="' + TPBack.href("fast-victorious.html") + '">' + esc(RRG.t("rv.howGo")) + R.CHEVRON + '</a></div>'; }
// v2.650.0: whether learned verses come back at all (review.js, rvSwitch), the same switch as in Settings.
function backPanel(){ return '<label class="panel rs-back-row switch-row">' + icon("turn") + '<span><b>' + esc(RRG.t("rv.back")) + '</b><small>' + esc(RRG.t("rv.backSub")) + '</small></span><input type="checkbox" data-rv-back' + (R.off() ? '' : ' checked') + ' aria-label="' + esc(RRG.t("rv.back")) + '"></label>'; }
// v2.746.0: which verses the village asks (verse-source.js), the same setting as on the verse itself and with the guide there. The owner, 28 Dec 2026: "Still implement a
// switch in the study plan yeah". On by itself once the plan holds a whole chapter.
function worldRow(g){
  if (!window.TPVerses) return ""; var s = TPVerses.now(), on = s.m === "plan";
  return '<label class="rs-back-row rs-world-row switch-row">' + icon("scroll") + '<span><b>' + esc(T("worldB")) + '</b><small>' + esc(on ? T("worldOn", { passage: R.goalPassage(g) }) : s.m === "pick" ? T("worldPick", { passage: TPVerses.name(s) }) : T("worldAll")) + '</small></span><input type="checkbox" data-rv-world' + (on ? ' checked' : '') + ' aria-label="' + esc(T("worldB")) + '"></label>';
}
function worldTold(){ if (window.TPVerses) TPVerses.told(pg.goal); }
function planHow(){ return '<p class="note">' + esc(RRG.t("rv.planHow")) + '</p>'; }
function todayCard(){ return { store: pg.store, goal: pg.goal, today: pg.today, bare: true, off: R.off(), id: "rsStart" }; }
function mapCard(m, key){
  var n = { well: 0, there: 0, "": 0 }, name = T("chapH", { c: m.c });
  m.cells.forEach(function(x){ n[x]++; });
  return '<a class="panel rs-map" href="#verses" aria-label="' + esc(T("mapLabel", { ch: name, w: n.well, g: n.there, n: n[""] })) + '"><h2>' + esc(name) + '</h2>' +
    '<span class="rs-cells" aria-hidden="true">' + m.cells.map(function(x, i){ return '<i' + (x ? ' class="' + x + '"' : '') + '>' + (i + 1) + '</i>'; }).join("") + '</span>' +
    (key ? '<span class="rs-map-key" aria-hidden="true"><span><i class="well"></i>' + esc(T("lvWell")) + '</span><span><i class="there"></i>' + esc(T("lvThere")) + '</span><span><i></i>' + esc(T("lvNot")) + '</span></span>' : '') + '</a>';
}
function linkRow(view, ic, label, extra){ return '<a href="#' + view + '">' + ic + '<span>' + esc(label) + '</span>' + (extra ? '<small>' + extra + '</small>' : '') + R.CHEVRON + '</a>'; }
function linksPanel(total){
  var g = R.grit(pg.store), on = !!(RRG.achievements || {}).rv_grit;
  return '<nav class="panel rs-ways" aria-label="' + esc(T("title")) + '">' +
    (pg.goal ? linkRow("plan", icon("flag"), T("goalH")) : '') +
    (total || stampVerses().length || whereDue() ? linkRow("verses", icon("scroll"), T("vVerses")) : '') +
    linkRow("calendar", icon("cal"), T("vCal")) +
    (total ? linkRow("past", icon("rise"), T("pastH")) +
      linkRow("grit", '<span class="rs-ic">' + RRG.badge("rv_grit") + '</span>', T("vGrit", { name: RRG.t("ach.rv_grit.name") }), esc(on ? RRG.t("ach.earned") : T("vGritN", { n: g.n, t: g.t }))) : '') + '</nav>';
}
function goalChapter(){
  if (!pg.goal || pg.goal.done) return 0;
  var next = G.plan(pg.goal, pg.today, G.learned(pg.goal, pg.store)).plan[0];
  return next ? R.keyParts(next.keys[0])[0] : 0;
}
function mainView(){
  var total = Object.keys(pg.store.r).length, maps = pgChapters(pg.store, R.level, R.VERSES, goalChapter()), rest = maps.length - MAPS_SHOWN;
  var show = rest > 1 && !pg.maps ? maps.slice(0, MAPS_SHOWN) : maps, links = total || pg.goal || stampVerses().length || whereDue() ? linksPanel(total) : "";
  return '<div class="rs-grid' + (show.length ? '' : ' no-map') + '"><div class="panel td-card" id="rsToday">' + R.todayHTML(todayCard()) + '</div>' +
    (show.length ? mapCard(show[0], true) : '') + links + show.slice(1).map(function(m){ return mapCard(m); }).join("") +
    (show.length < maps.length ? '<div class="btn-row rs-all"><button type="button" id="rsMaps">' + esc(T("mapMore", { n: maps.length - show.length })) + '</button></div>' : '') + (total < HOW_SHORT ? howPanel() : '') + backPanel() + '</div>';
}
function wireToday(){
  var c = todayCard(), own = { test: openTest, edit: function(){ openEditor(pg.goal); }, newplan: function(){ openEditor(null); },
    review: function(){ R.openReview(pg.store, pg.owner); }, more: function(){ R.openReview(pg.store, pg.owner, true); } };
  if ($("rsToday")) R.todayWire($("rsToday"), c, own);
}

// ── Every verse (v2.633.0) ── what is for today, then the two groups the maps show in colour
function listPanel(){
  var off = R.off(), l = pgLevels(pg.store, R.level), now = off ? [] : R.portion(pg.store, pg.today).now, wait = off ? [] : R.dueKeys(pg.store, pg.today).filter(function(k){ return now.indexOf(k) < 0; });
  var ver = function(k){ return chip(k, R.verName(trOf(k))); };
  var part = function(head, line, list){ return '<h3>' + esc(head) + ' <small>' + list.length + '</small></h3>' + (line ? '<p class="note">' + esc(line) + '</p>' : '') + (list.length ? chips(list) : '<p class="note">' + esc(T("lvNone")) + '</p>'); };
  if (!l.well.length && !l.there.length) return "";
  return '<div class="panel rs-list">' + (now.length ? part(T("listNow"), "", R.sortKeys(now).map(ver)) : '') + (wait.length ? part(T("listWait"), "", R.sortKeys(wait).map(ver)) : '') +
    part(T("lvThere"), T(off ? "lvTherePOff" : "lvThereP"), l.there.map(function(k){ return chip(k, pg.store.r[k].n ? T("whyMissed") : R.verName(trOf(k))); })) +
    part(T("lvWell"), T("lvWellP"), l.well.map(ver)) + '</div>';
}

// ── Places to find again (where.html, where-places.js) ── one line, only while something is due; a verse's place has a record of its own
function whereDue(){ var P = window.TPPlaces; return P ? P.due(P.store(), pg.today).length : 0; }
function whereLine(){
  var n = whereDue();
  return n ? '<div class="panel rs-where"><h2>' + icon("search") + esc(T("whereH")) + '</h2><p class="rs-lead-sm">' + esc(T("whereDue", { n: n })) + '</p><div class="btn-row"><a class="rs-link" href="' + TPBack.href("where.html") + '">' + esc(T("whereGo")) + R.CHEVRON + '</a></div></div>' : "";
}

// ── True Grit! (v2.626.0) ── the achievement of this page and how far along it is: green is sure, pale was passed once and wants another day
function gritPanel(){
  var g = R.grit(pg.store), on = !!(RRG.achievements || {}).rv_grit, pc = function(n){ return Math.min(100, Math.round(100 * n / g.t)); };
  return '<div class="panel rs-aim' + (on ? " got" : "") + '">' + RRG.badge("rv_grit") + '<div><h2>' + esc(RRG.t("ach.rv_grit.name")) + '</h2><p>' + esc(RRG.t("ach.rv_grit.howto")) + '</p>' +
    (on ? '<p class="rs-aim-n"><span class="tp-ic tp-ic-check" aria-hidden="true"></span> ' + esc(RRG.t("ach.earned")) + '</p>'
      : '<i style="--sure:' + pc(g.n) + '%;--once:' + pc(g.n + g.once) + '%"></i><p class="rs-aim-n">' + esc(T("gritN", { a: g.c, b: g.c + 2, n: g.n, t: g.t }) + (g.once ? T("gritOnce", { n: g.once }) : "")) + '</p>' + (R.off() ? '<p class="note">' + esc(T("gritOff")) + '</p>' : '')) + '</div></div>';
}

// ── Missed in Stamp the Word (v2.98.0, stamp-words.js) ──
// Verses with words missed there, the words marked. It sits apart from the
// reviews: a verse here may not be memorised yet.
var STAMP_SHOWN = 6;
function stampVerses(){
  var W = window.TPStampWords;
  return W ? W.verses(W.store()) : [];
}
function stampPanel(){
  var all = stampVerses();
  if (!all.length) return "";
  var shown = all.slice(0, STAMP_SHOWN);
  return '<div class="panel rs-stamp" id="rsStamp"><h2>' + icon("stamp") + esc(RRG.t("st.practiseH")) + '</h2>' +
    '<ul class="st-words">' + shown.map(function(v){
      var p = R.keyParts(v.k);
      return '<li data-k="' + esc(v.k) + '"><span class="st-verse-ref">' + esc(T("refShort", { c: p[0], v: p[1] }) + " · " + R.verName(v.tr)) + '</span> <span class="rs-stamp-t">…</span></li>';
    }).join("") + '</ul>' +
    (all.length > shown.length ? '<p class="note">' + esc(RRG.t("st.practiseMore", { n: all.length - shown.length })) + '</p>' : '') +
    '<p class="note">' + esc(RRG.t("st.practiseP")) + '</p>' +
    '<div class="btn-row"><button type="button" class="primary" id="rsStampGo">' + esc(RRG.t("st.practiseBtn")) + '</button></div></div>';
}
// The verse texts load after the page is drawn (a translation is a big file).
function wireStamp(){
  var all = stampVerses();
  if (!all.length || !$("rsStampGo")) return;
  $("rsStampGo").onclick = function(){
    // One round is one translation: the newest one's verses, in order.
    var tr = all[0].tr, keys = all.filter(function(v){ return v.tr === tr; }).slice(0, STAMP_SHOWN).map(function(v){ return v.k; });
    window.TPStampWords.practise(tr, R.sortKeys(keys));
  };
  all.slice(0, STAMP_SHOWN).forEach(function(v){
    R.loadText(v.tr).then(function(ch){
      var el = document.querySelector('#rsStamp li[data-k="' + v.k + '"] .rs-stamp-t');
      if (el) el.innerHTML = R.tokenise(R.verseText(ch, v.k)).map(function(t, i){
        return v.w.indexOf(i) >= 0 ? '<b class="st-miss">' + esc(t.raw) + '</b>' : esc(t.raw);
      }).join(" ");
    }).catch(function(){});
  });
}

// ── Next ──
function nextPanel(){
  var plan = pg.goal ? G.plan(pg.goal, pg.today, G.learned(pg.goal, pg.store)) : null;
  var cal = pgCalendar(pg.today, trOf, plan, pg.goal, R.off() ? [] : R.portion(pg.store, pg.today).now, R.off() ? {} : R.ahead(pg.store, pg.today));
  // v2.77.0 (the owner, 23 Dec): only days with something on them can be tapped.
  // The day box shows the tapped day, or else the first day from today
  // that holds something (none: no box).
  if (pg.sel === null || pg.sel < pg.today || pg.sel > cal.last || !dayHas(cal.cells[pg.sel - cal.start])){
    pg.sel = null;
    for (var s = pg.today; s <= cal.last; s++) if (dayHas(cal.cells[s - cal.start])){ pg.sel = s; break; }
  }
  var loc = L() === "ko" ? "ko-KR" : "en-AU";
  var h = '<div class="panel rs-next">' +
    '<div class="rs-cal" role="grid" aria-label="' + esc(T("calLabel")) + '"><div class="rs-cal-row rs-cal-head" role="row">' +
    WEEK_ORDER.map(function(w){ return '<span role="columnheader">' + esc(weekdayName(w)) + '</span>'; }).join("") + '</div>';
  for (var w = 0; w < cal.cells.length / 7; w++){
    h += '<div class="rs-cal-row" role="row">';
    for (var i = 0; i < 7; i++){
      var c = cal.cells[w * 7 + i], dt = R.dayToDate(c.d), past = c.d < pg.today;
      var num = dt.getDate(), mon = (num === 1 || (w === 0 && i === 0)) ? dt.toLocaleDateString(loc, { month: "short" }) : "";
      var cls = "rs-day" + (past ? " rs-past-day" : "") + (c.d === pg.today ? " rs-today" : "") + (c.d === pg.sel ? " rs-sel" : "") + (c.end ? " rs-end" : "") + (c.mock ? " rs-mockday" : "") + (c.spare ? " rs-spareday" : "");
      var marks = "";
      if (!past){
        if (c.rv.length) marks += '<span class="rs-m-rv">' + c.rv.length + '</span>';
        if (c.add.length) marks += '<span class="rs-m-new">+' + c.add.length + '</span>';
      }
      var aria = dt.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" }) +
        (past ? "" : (c.rv.length ? ", " + T("dayRv") + " " + c.rv.length : "") + (c.add.length ? ", " + T("keyNew") + " " + c.add.length : "") +
          (c.mock ? ", " + T("keyMock") : "") + (c.spare ? ", " + T("keySpare") : ""));
      var inner = '<span class="rs-dnum">' + (mon ? '<small>' + esc(mon) + '</small> ' : '') + num + '</span><span class="rs-marks">' + marks + '</span>';
      if (!past && dayHas(c)) h += '<button type="button" role="gridcell" class="' + cls + '" data-day="' + c.d + '" aria-label="' + esc(aria) + '" aria-pressed="' + (c.d === pg.sel) + '">' + inner + '</button>';
      else h += '<span role="gridcell" class="' + cls + ' rs-quiet-day" aria-disabled="true" aria-label="' + esc(aria) + '">' + inner + '</span>';
    }
    h += '</div>';
  }
  h += '</div><div class="rs-cal-key">' + (R.off() ? '' : '<span><i class="rs-k-rv"></i>' + esc(T("keyRv")) + '</span>') +
    (pg.goal ? '<span><i class="rs-k-new"></i>' + esc(T("keyNew")) + '</span>' +
      (cal.cells.some(function(c){ return c.spare; }) ? '<span><i class="rs-k-spare"></i>' + esc(T("keySpare")) + '</span>' : '') +
      '<span><i class="rs-k-mock"></i>' + esc(T("keyMock")) + '</span>' : '') + '</div>';
  pg.cal = cal;
  h += dayInfoHTML(cal);
  if (cal.later) h += '<p class="note">' + esc(T("later", { n: cal.later, date: R.fmtDay(cal.last) })) + '</p>';
  return h + '</div>';
}
// The tapped day's box under the calendar: what that day holds.
// A day with something on it: reviews, new plan verses, a mock test or the plan's date.
function dayHas(c){ return !!c && (c.rv.length > 0 || c.add.length > 0 || c.mock || c.end || !!c.spare); }
// The tapped day's panel: that day's verses with their translation, grouped
// as reviews, new verses and the mock test. v2.633.0: Today's card starts them, so no second buttons here.
function dayInfoHTML(cal){
  if (pg.sel === null) return '<div class="rs-dayinfo hidden" id="rsDayInfo"></div>';
  var c0 = cal.cells[pg.sel - cal.start], today = pg.sel === pg.today;
  var h = '<div class="rs-dayinfo" id="rsDayInfo" aria-live="polite"><p class="rs-day-h">' + icon("cal") + esc(today ? T("dayToday", { date: R.fmtDay(pg.sel) }) : R.fmtDay(pg.sel)) + '</p>';
  if (c0.end) h += '<p class="rs-status rs-status-good">' + icon("flag") + esc(T("dayEnd")) + '</p>';
  if (c0.rv.length){
    h += '<p class="rs-label">' + esc(T("dayRvN", { n: c0.rv.length })) + '</p>' + chips(c0.rv.map(function(x){ return chip(x.k, R.verName(x.tr)); }));
  }
  if (c0.add.length){
    var learned = G.learned(pg.goal, pg.store);
    h += '<p class="rs-label">' + esc(T("dayNewN", { n: c0.add.length })) + '</p>' + chips(c0.add.map(function(k){ return chip(k, R.verName(pg.goal.tr), learned[k] ? "rs-chip-done" : "rs-chip-new"); }));
  }
  if (c0.spare) h += '<p class="rs-label">' + esc(T("keySpare")) + '</p><p class="note rs-day-spare">' + esc(T("daySpareP")) + '</p>';
  if (c0.mock && pg.goal){
    h += '<p class="rs-label">' + esc(T("keyMock")) + '</p><p class="rs-day-mock">' + icon("scroll") + esc(T("dayMockP", { passage: R.goalPassage(pg.goal), ver: R.verName(pg.goal.tr), t: G.keys(pg.goal).length })) + '</p>';
    if (G.chapters(pg.goal).length > 1) h += '<p class="note">' + esc(T(G.hasWholeChapter(pg.goal) ? "dayMockCh" : "dayMockChP")) + '</p>';
  }
  return h + '</div>';
}

// ── Page ──
// v2.633.0: the page itself, and one view for each of its parts, by the address: #plan, #verses, #calendar, #past, #grit.
var VIEWS = { plan: "goalH", verses: "vVerses", calendar: "vCal", past: "pastH", grit: "vGrit" };
function viewNow(){ var v = window.location.hash.slice(1); return Object.prototype.hasOwnProperty.call(VIEWS, v) ? v : ""; }
function titleNow(){ return pg.view ? T(VIEWS[pg.view], { name: RRG.t("ach.rv_grit.name") }) : T("title"); }
function setTitle(){ var h1 = document.querySelector("[data-rs-title]"); if (h1) h1.textContent = titleNow(); }
function partView(v){
  if (v === "plan") return goalPanel();
  if (v === "calendar") return nextPanel();
  if (v === "past") return pastPanel();
  if (v === "grit") return gritPanel();
  var side = whereLine() + stampPanel(), list = listPanel();
  return (list || side ? '<div class="rs-two' + (list && side ? '' : ' one') + '">' + (list ? '<div>' + list + '</div>' : '') + (side ? '<div>' + side + '</div>' : '') + '</div>'
    : '<div class="panel"><p class="rs-lead-sm">' + esc(T("nothingYet")) + '</p></div>') + howPanel();
}
function renderPage(){
  var main = $("rsMain");
  if (!main || !pg.store) return;
  pg.today = R.day(Date.now());
  pg.view = viewNow();
  setTitle();
  var h = pg.view ? '<div class="rs-part rs-part-' + pg.view + '"><a class="rs-back" href="#now">' + BACK + esc(T("title")) + '</a>' + partView(pg.view) +
    (!RRG.user && (pg.view === "verses" || pg.view === "plan") ? '<p class="note rs-dev">' + esc(T("device")) + '</p>' : '') + '</div>' : mainView();
  main.className = "rs-main";
  main.innerHTML = h;
  // Panels rise in once, on the first paint; a redraw (language, a saved
  // plan, Remove) swaps them in place without replaying it.
  if (pg.painted) main.classList.add("rs-shown");
  pg.painted = true;
  pg.stampSig = JSON.stringify(stampVerses());
  wire();
  TPBack.show(main);   // back from a game: the verses it was about (way-back.js)
}
var BACK = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Another part of the page: from its top, and the keyboard and a screen reader follow.
function go(){
  if (!pg.store || pg.view === viewNow()) return;
  renderPage();
  window.scrollTo(0, 0);
  var h1 = document.querySelector("[data-rs-title]");
  if (h1){ h1.tabIndex = -1; try { h1.focus({ preventScroll: true }); } catch(e){} }
}
function wire(){
  var b;
  wireToday();
  if ((b = document.querySelector("[data-rv-back]"))) b.onchange = function(){ R.switchTo(this.checked); };
  if ((b = $("rsMaps"))) b.onclick = function(){ pg.maps = true; renderPage(); };
  if ((b = $("rsGoalSet"))) b.onclick = function(){ openEditor(null); };
  if ((b = $("rsGoalEdit"))) b.onclick = function(){ openEditor(pg.goal); };
  if ((b = document.querySelector("[data-rv-world]"))) b.onchange = function(){ TPVerses.choose({ m: this.checked ? "plan" : "all" }); };
  if ((b = $("rsGoalRemove"))) b.onclick = function(){
    if (!pg.armRemove){ pg.armRemove = true; this.textContent = T("removeArm"); return; }
    var id = pg.goal.id;
    pg.armRemove = false;
    G.remove(id).then(function(){ delete pg.goals[id]; pg.goal = G.active(pg.goals); pg.saveFail = false; worldTold(); renderPage(); },
      function(){ pg.saveFail = true; renderPage(); });
  };
  if ((b = $("rsLearn"))) b.onclick = function(){
    var plan = G.plan(pg.goal, pg.today, G.learned(pg.goal, pg.store)), Ls = G.learned(pg.goal, pg.store);
    G.studyIn(pg.goal, G.nextRound(pg.goal, plan.todayKeys, Ls));
  };
  if ((b = $("rsLearnGaps"))) b.onclick = function(){
    var Ls = G.learned(pg.goal, pg.store);
    G.studyIn(pg.goal, G.nextRound(pg.goal, G.keys(pg.goal), Ls));
  };
  if ((b = $("rsTest"))) b.onclick = openTest;
  wireStamp();
  var cal = document.querySelector(".rs-cal");
  if (cal) cal.onclick = function(e){
    var d = e.target && e.target.closest ? e.target.closest("[data-day]") : null;
    if (!d || d.disabled) return;
    // v2.77.0 (the owner: "the screen shakes a bit" on a date tap). The tap
    // used to redraw the whole page, and every new .panel replayed
    // grand.css's rise-in animation, so the page jumped. Now a tap only
    // moves the highlight and swaps the day's box; nothing else redraws.
    pg.sel = parseInt(d.getAttribute("data-day"), 10);
    cal.querySelectorAll(".rs-day.rs-sel").forEach(function(x){ x.classList.remove("rs-sel"); x.setAttribute("aria-pressed", "false"); });
    d.classList.add("rs-sel"); d.setAttribute("aria-pressed", "true");
    var box = $("rsDayInfo");
    if (box && pg.cal){
      box.outerHTML = dayInfoHTML(pg.cal);
      // On a phone the panel can sit below the screen: bring it up, gently.
      box = $("rsDayInfo");
      var r = box.getBoundingClientRect();
      if (r.top > window.innerHeight - 120) try { box.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } catch(err){}
    }
  };
}
function load(){
  var main = $("rsMain");
  if (!R.active()){
    if (RRG.user && main){ main.innerHTML = '<div class="panel"><p class="rs-lead-sm">' + esc(T("offline")) + '</p></div>'; }
    return;
  }
  var owner = R.owner(), gen = ++pg.gen;
  if (owner !== pg.owner){
    pg.store = null; pg.goal = null; pg.goals = {}; pg.sel = null;
    if (main) main.innerHTML = '<p class="note u-center grand-chip" data-tp-loading>' + esc(T("loading")) + '</p>';
  }
  Promise.all([R.load(), G.load().catch(function(){ return {}; })]).then(function(res){
    if (gen !== pg.gen || res[0].owner !== R.owner()) return;
    pg.store = res[0].store; pg.owner = res[0].owner; pg.goals = res[1]; pg.goal = G.active(pg.goals); worldTold();
    pg.today = R.day(Date.now());
    if (pg.goal){
      var keep = G.todayToKeep(pg.goal, G.plan(pg.goal, pg.today, G.learned(pg.goal, pg.store)), pg.today);
      if (keep) G.patch(pg.goal, { today: keep }).catch(function(){});
    }
    renderPage();
    if (window.location.hash === "#test" && pg.goal && !pg.ts){
      var plan = G.plan(pg.goal, pg.today, G.learned(pg.goal, pg.store));
      if (plan.testOpen && !pg.goal.done) openTest();
    }
    // Home's "Create study plan" lands here with #new: open the editor.
    if (window.location.hash === "#new" && !pg.ed && !pg.ts) openEditor(null);
    // Home's "Set a new date" lands here with #edit.
    if (window.location.hash === "#edit" && pg.goal && !pg.goal.done && !pg.ed && !pg.ts) openEditor(pg.goal);
  }).catch(function(){
    if (gen !== pg.gen || !main) return;
    main.innerHTML = '<div class="panel"><p class="rs-lead-sm">' + esc(T("loadFail")) + '</p><div class="btn-row"><button type="button" id="rsRetry">' + esc(T("retry")) + '</button></div></div>';
    $("rsRetry").onclick = function(){ pg.owner = null; load(); };
  });
}

// ── A sheet (the goal editor and the mock test share review.css's sheet) ──
function sheet(){
  var el = $("rsSheet");
  if (el) return el;
  el = document.createElement("div");
  el.id = "rsSheet"; el.className = "rv-sheet hidden";
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "rsSheetH");
  document.body.appendChild(el);
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && !el.classList.contains("hidden")){ e.preventDefault(); closeSheet(); } });   // wherever the focus is
  return el;
}
function openSheet(html){
  var el = sheet();
  html = '<div class="rv-card">' + html + '</div>';
  if (window.TPSoft) TPSoft.fill(el, html); else el.innerHTML = html;
  el.classList.remove("hidden");
  document.documentElement.classList.add("rv-open");
  var c = $("rsClose");
  if (c) c.onclick = closeSheet;
}
function closeSheet(){
  if (pg.ts && pg.ts.i > 0 && !pg.ts.done && !window.confirm(T("tsLeave"))) return;
  var el = $("rsSheet");
  if (el) el.classList.add("hidden");
  document.documentElement.classList.remove("rv-open");
  pg.ed = null; pg.ts = null;
  if (/^#(test|new|edit)$/.test(window.location.hash)) try { window.history.replaceState(null, "", window.location.pathname); } catch(e){}
  renderPage();
}
function top(title, extra){
  return '<div class="rv-top"><h2 id="rsSheetH">' + esc(title) + '</h2>' + (extra || "") +
    '<button type="button" class="rv-close" id="rsClose" aria-label="' + esc(T("close")) + '">' + icon("close") + '</button></div>';
}

// ── The goal editor ──
function dayToISO(day){
  var d = R.dayToDate(day), p = function(n){ return (n < 10 ? "0" : "") + n; };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function isoToDay(s){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  return m ? R.day(new Date(+m[1], +m[2] - 1, +m[3], 12).getTime()) : null;
}
function openEditor(goal){
  pg.today = R.day(Date.now());
  var g = goal || {};
  pg.ed = {
    id: g.id || null, tr: g.tr || R.defaultTr(), c1: g.c1 || 1, v1: g.v1 || 1, c2: g.c2 || 1, v2: g.v2 || 0,
    end: g.end && g.end > pg.today ? g.end : pg.today + 30, mock: typeof g.mock === "number" ? g.mock : 7,
    custom: typeof g.mock === "number" && G.RUNUPS.indexOf(g.mock) < 0, again: !!g.again, undo: null, wd: g.wd || "0123456", min: g.min || 15, chapters: null,
    say: "", hand: {}, picks: {}, base: null, told: null   // v2.651.0: what was typed, what was set by hand, what was chosen on a question
  };
  openSheet(top(T("edH")) + '<p class="rv-loading">' + esc(T("edLoading")) + '</p>');
  loadEdText();
}
function loadEdText(){
  var tr = pg.ed.tr;
  Promise.all([R.loadText(tr), edReader()]).then(function(got){
    var ch = got[0];
    if (!pg.ed || pg.ed.tr !== tr) return;
    pg.ed.chapters = ch;
    var c2 = edCount(pg.ed.c2);
    if (!pg.ed.v2 || pg.ed.v2 > c2) pg.ed.v2 = c2;
    if (pg.ed.v1 > edCount(pg.ed.c1)) pg.ed.v1 = 1;
    if (!pg.ed.base) pg.ed.base = edNow(pg.ed);
    drawEditor();
  }, function(){
    if (pg.ed) openSheet(top(T("edH")) + '<p class="rv-lead">' + esc(T("loadFail")) + '</p>');
  });
}
// One plan at a time (the owner, 23 Dec): a new plan while one exists replaces it,
// and the editor says so before Save.
function edReplacing(){ return !!(pg.ed && !pg.ed.id && pg.goal); }
// The whole book: 1:1 to the last verse of the last chapter.
function edWhole(){
  var e = pg.ed, n = (e.chapters || []).length;
  return !!n && e.c1 === 1 && e.v1 === 1 && e.c2 === n && e.v2 === edCount(n);
}
function edCount(ch){
  var c = (pg.ed.chapters || []).filter(function(x){ return x.chapter === ch; })[0];
  return c ? c.verses.length ? c.verses[c.verses.length - 1][0] : 0 : 0;
}
function edGoal(){
  var e = pg.ed, vc = [];
  for (var ch = e.c1; ch <= e.c2; ch++) vc.push(edCount(ch));
  var g = { v: 1, id: e.id || G.newId(), c1: e.c1, v1: e.v1, c2: e.c2, v2: e.v2, vc: vc.join(","), tr: e.tr,
    end: e.end, mock: e.mock, wd: e.wd, min: e.min, pace: 1, made: pg.today, at: Date.now(), tests: "", done: 0 };
  // Changing a plan keeps what still belongs to it (v2.206.0): the mock
  // tests while passage and version are the same, and the verses learned
  // again while the version is.
  var old = e.id && pg.goal && pg.goal.id === e.id ? pg.goal : null;
  if (old && old.tr === g.tr && G.keys(old).join() === G.keys(g).join()) g.tests = old.tests || "";
  if (e.again && edLearned(g).length){
    g.again = 1; g.re = "";
    if (old && old.again && old.tr === g.tr){
      var had = {};
      String(old.re || "").split(",").forEach(function(k){ had[k] = true; });
      g.re = G.keys(g).filter(function(k){ return had[k]; }).join(",");
    }
  }
  return g;
}
// The passage's verses that already have a review record.
function edLearned(g){ return G.keys(g).filter(function(k){ return !!pg.store.r[k]; }); }
// v2.114.0: the same tap picker as the games' setup (it was four
// dropdowns). The sheet is drawn anew on some taps, so the picker is made
// once per editor and moved into each new sheet, where it was.
function edPicker(){
  var e = pg.ed, slot = $("edVp"), host = e.vp;
  if (host) slot.replaceWith(host);
  else {
    host = e.vp = slot;
    host.className = "vp";
    e.vpApi = RRG.versePicker({
      host: host,
      chapters: function(){ return (e.chapters || []).map(function(c){ return c.chapter; }); },
      verses: function(ch){ var out = []; for (var i = 1; i <= edCount(ch); i++) out.push(i); return out; },
      get: function(){ return { c1: e.c1, v1: e.v1, c2: e.c2, v2: e.v2 }; },
      set: function(r){ e.hand.passage = 1; e.c1 = r.c1; e.v1 = r.v1; e.c2 = r.c2; e.v2 = r.v2; edPreview(); },
      words: edWords
    });
  }
  e.vpApi.refresh();
}
function edWords(){
  var e = pg.ed, n = 0;
  (e.chapters || []).forEach(function(c){ c.verses.forEach(function(v){
    if ((c.chapter > e.c1 || (c.chapter === e.c1 && v[0] >= e.v1)) && (c.chapter < e.c2 || (c.chapter === e.c2 && v[0] <= e.v2)))
      n += String(v[1]).split(/[\s\u2013\u2014-]+/).filter(function(w){ return /[\p{L}\p{N}]/u.test(w); }).length;
  }); });
  return n;
}
function drawEditor(){
  var e = pg.ed;
  // v2.453.0: drawn again, the picker's place stays as tall and the window where it was scrolled to: it was measured without the picker
  // for a moment, so the row somebody had just pressed jumped away from under the mouse.
  var was = $("rsSheet"), open = !!was && !was.classList.contains("hidden") && !!$("edVp"), at = open ? was.scrollTop : 0, vpTall = open ? $("edVp").offsetHeight : 0;
  var seg = function(id, items){ return '<div class="' + (id === "wd" ? "rv-ver-seg" : "tp-seg wide") + '" role="group">' + items.map(function(it){
    return '<button type="button" class="rv-ver-btn' + (it.on ? " on" : "") + '" data-' + id + '="' + it.v + '" aria-pressed="' + !!it.on + '">' + esc(it.label) + '</button>';
  }).join("") + '</div>'; };
  var h = top(T("edH")) + edSayBox(e) +
    '<span class="rv-label' + (window.TPPlanWords ? " rs-ed-gap" : "") + '">' + esc(T("edVer")) + '</span>' + seg("tr", R.VERSIONS.map(function(t){ return { v: t, label: R.verName(t), on: t === e.tr }; })) +
    '<span class="rv-label rs-ed-gap">' + esc(T("edPassage")) + '</span>' +
    '<button type="button" class="rv-ver-btn rs-ed-whole' + (edWhole() ? " on" : "") + '" id="edWhole" aria-pressed="' + edWhole() + '">' + esc(T("edWhole")) + '</button>' +
    '<div id="edVp"' + (vpTall ? ' style="min-height:' + vpTall + 'px"' : '') + '></div>' +
    '<label class="rv-label rs-ed-gap" for="edEnd">' + esc(T("edBy")) + '</label>' +
    '<input type="date" id="edEnd" value="' + (e.end === null ? "" : dayToISO(e.end)) + '" min="' + dayToISO(pg.today + 1) + '" max="' + dayToISO(pg.today + G.FAR) + '" aria-describedby="edEndWhy">' +
    '<p class="rs-ed-why hidden" id="edEndWhy"></p>' +
    '<span class="rv-label rs-ed-gap">' + esc(T("edRunup")) + '</span>' +
    seg("mock", [{ v: 3, label: T("edRunupN", { n: 3 }), on: !e.custom && e.mock === 3 }, { v: 7, label: T("edWeek1"), on: !e.custom && e.mock === 7 },
      { v: 14, label: T("edWeek2"), on: !e.custom && e.mock === 14 }, { v: "c", label: T("edCustom"), on: e.custom }]) +
    '<div id="edMockW"' + (e.custom ? '' : ' class="hidden"') + '><label class="rs-ed-sub rs-ed-custom" for="edMockN">' + esc(T("edCustomL")) + '</label><input type="number" id="edMockN" min="0" max="' + G.MOCK_MAX + '" inputmode="numeric" value="' + e.mock + '"></div>' +
    '<span class="rv-label rs-ed-gap">' + esc(T("edDays")) + '</span>' +
    seg("wd", WEEK_ORDER.map(function(w){ return { v: w, label: weekdayName(w), on: e.wd.indexOf(String(w)) >= 0 }; })) +
    '<p class="rs-ed-why hidden" id="edDaysWhy"></p>' +
    '<label class="rv-label rs-ed-gap" for="edMin">' + esc(T("edMinutes")) + '</label>' +
    '<select id="edMin">' + edMinutes(e) + '</select>' +
    '<div id="edTough" aria-live="polite"></div>' +
    '<div class="rs-ed-plan"><div id="edPlan" aria-live="polite"></div><div id="edPlanMore"></div></div>' +
    (edReplacing() ? '<p class="rs-status rs-status-warn" id="edReplaceN">' + esc(T("edReplaceN", { passage: R.goalPassage(pg.goal) })) + '</p>' : '') +
    '<div class="btn-row"><button type="button" class="primary" id="edSave">' + esc(T(edReplacing() ? "edReplace" : "edSave")) + '</button><button type="button" id="edCancel">' + esc(T("edCancel")) + '</button></div>';
  openSheet(h);
  edPicker();
  edPreview();
  edSayWire();
  var el = sheet();
  $("edVp").style.minHeight = ""; if (open && el.scrollTop !== at) el.scrollTop = at;
  el.querySelectorAll("[data-tr]").forEach(function(b){ b.onclick = function(){ e.hand.tr = 1; e.tr = this.getAttribute("data-tr");
    el.querySelectorAll("[data-tr]").forEach(function(x){ x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });   // answers at once, the text may take a moment
    e.chapters = null; loadEdText(); }; });
  el.querySelectorAll("[data-mock]").forEach(function(b){ b.onclick = function(){
    var v = this.getAttribute("data-mock");
    e.hand.mock = 1;
    if (v === "c"){ e.custom = true; } else { e.custom = false; e.mock = parseInt(v, 10); }
    // v2.453.0: only the choice moves, as with the days, never the window; the field for another number comes and goes
    edMock(e); edPreview(); edSayNow();
    if (e.custom && $("edMockN")) $("edMockN").focus();
  }; });
  el.querySelectorAll("[data-wd]").forEach(function(b){ b.onclick = function(){
    var w = this.getAttribute("data-wd");
    e.hand.days = 1;
    e.wd = e.wd.indexOf(w) >= 0 ? e.wd.replace(w, "") : (e.wd + w).split("").sort().join("");
    this.classList.toggle("on", e.wd.indexOf(w) >= 0); this.setAttribute("aria-pressed", String(e.wd.indexOf(w) >= 0));
    edPreview(); edSayNow();
  }; });
  $("edEnd").onchange = function(){ // An emptied field is no date: the plan must never show one the field doesn't.
    e.hand.end = 1; e.end = isoToDay(this.value); edPreview(); edSayNow(); };
  if ($("edMockN")){
    $("edMockN").oninput = function(){ e.hand.mock = 1; var n = parseInt(this.value, 10); e.mock = n > 0 ? Math.min(n, G.MOCK_MAX) : 0; edPreview(); };
    // On leaving it, the field shows the number the plan uses.
    $("edMockN").onchange = function(){ this.value = e.mock; edSayNow(); };
  }
  $("edMin").onchange = function(){ e.hand.min = 1; e.min = +this.value; edPreview(); edSayNow(); };
  $("edWhole").onclick = function(){ e.hand.passage = 1; var n = (e.chapters || []).length; e.c1 = 1; e.v1 = 1; e.c2 = n; e.v2 = edCount(n); drawEditor(); };
  $("edCancel").onclick = closeSheet;
  $("edSave").onclick = edSave;
}
// ── v2.651.0: a plan said in plain words (the owner, 28 Dec 2026: "can we allow plain english input that creates study
// plan according to it?", "Yes, build the reader"). plan-words.js reads the sentence; here it fills the fields below the
// box, each time from the start: what the sentence says, else what was chosen on a question, else what stood there when
// the window opened. A field somebody set by hand (e.hand) is theirs, the sentence never moves it. What was typed stays
// in this window: never saved, sent or counted. Nothing is saved before Save is pressed.
var SAY = ["passage", "end", "days", "min", "mock", "tr", "again"], SAY_FILL = 450, SAY_ASK = 1300;
// The reader's rules come with the plan's window, so Reviews itself gets no heavier. Without them (no line, never opened before) the
// window is there all the same, with its fields and without the box.
function edReader(){
  if (window.TPPlanWords) return Promise.resolve();
  return pg.reader = pg.reader || new Promise(function(ok){
    var s = document.createElement("script"), me = document.querySelector('script[src*="review-page.js"]');
    s.src = "plan-words.js" + (me ? me.getAttribute("src").replace(/^[^?]*/, "") : "");
    s.onload = ok; s.onerror = function(){ s.remove(); pg.reader = null; ok(); };
    document.head.appendChild(s); setTimeout(ok, 5000);
  });
}
function edNow(e){ return { passage: { c1: e.c1, v1: e.v1, c2: e.c2, v2: e.v2 }, end: e.end, days: e.wd, min: e.min, mock: e.mock, custom: e.custom, tr: e.tr, again: e.again }; }
function edSayKey(o){ return o.f + JSON.stringify(o.o); }
function edSayExample(){
  if (pg.sayEx && pg.sayEx.day === pg.today && pg.sayEx.l === L()) return pg.sayEx.text;
  var ex = T("sayExE"), r = edSayRead(ex, R.defaultTr()), d = r.f.end;
  // Easter while it is some weeks away, else the end of a month
  if (!d || d < pg.today + 21 || d > pg.today + 120) ex = T("sayExM", { m: R.dayToDate(pg.today + 45).toLocaleDateString(L() === "ko" ? "ko-KR" : "en-AU", { month: "long" }) });
  pg.sayEx = { day: pg.today, l: L(), text: ex };
  return ex;
}
function edSayBox(e){
  if (!window.TPPlanWords) return "";
  return '<label class="rv-label" for="edSay">' + esc(T("sayL")) + '</label>' +
    '<textarea id="edSay" class="rs-say" rows="2" maxlength="600" autocomplete="off" enterkeyhint="done" aria-describedby="edSayEx">' + esc(e.say) + '</textarea>' +
    '<p class="note rs-say-ex" id="edSayEx">' + esc(T("sayEx", { ex: edSayExample() })) + '</p>' +
    '<div class="rs-say-now" id="edSayNow" aria-live="polite" tabindex="-1"></div>';
}
function edMinutes(e){
  var list = G.MINUTES.slice();
  [e.min, e.base && e.base.min].forEach(function(m){ if (m && list.indexOf(m) < 0) list.push(m); });
  return list.sort(function(a, b){ return a - b; }).map(function(m){ return '<option value="' + m + '"' + (m === e.min ? " selected" : "") + '>' + esc(minText(m)) + '</option>'; }).join("");
}
function edMock(e){
  sheet().querySelectorAll("[data-mock]").forEach(function(b){ var on = b.getAttribute("data-mock") === (e.custom ? "c" : String(e.mock)); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  $("edMockW").classList.toggle("hidden", !e.custom);
}
function edSayRead(text, tr){
  var counts = (pg.ed.chapters || []).map(function(c){ return edCount(c.chapter); });
  return TPPlanWords.read(text, { today: pg.today, day: R.day, date: R.dayToDate, weekday: G.weekday, counts: counts, minutes: G.minutes, tr: tr });
}
// Read it and fill what it says. ask: the typing has stopped, so what is still open may be asked.
function edSayFill(ask){
  var e = pg.ed;
  if (!e || !$("edSay") || !e.chapters) return;
  pg.today = R.day(Date.now());
  var r = edSayRead(e.say, e.base.tr), said = {}, was = edNow(e), v = Object.assign({}, e.base), moved = [];
  SAY.forEach(function(k){ if (r.f[k === "days" ? "wd" : k] !== undefined) said[k] = r.f[k === "days" ? "wd" : k]; });
  r.open.forEach(function(o){ var p = e.picks[edSayKey(o)]; if (p !== undefined && said[o.f] === undefined) said[o.f] = p; });
  Object.assign(v, said);
  if (said.mock !== undefined) v.custom = G.RUNUPS.indexOf(said.mock) < 0;
  if (!e.hand.passage){ e.c1 = v.passage.c1; e.v1 = v.passage.v1; e.c2 = v.passage.c2; e.v2 = v.passage.v2; }
  if (!e.hand.end) e.end = v.end;
  if (!e.hand.days) e.wd = v.days;
  if (!e.hand.min) e.min = v.min;
  if (!e.hand.mock){ e.mock = v.mock; e.custom = v.custom; }
  if (!e.hand.tr) e.tr = v.tr;
  if (!e.hand.again) e.again = v.again;
  e.told = { r: r, said: said, ask: !!ask || !!(e.told && e.told.ask && e.told.say === e.say), say: e.say };
  var now = edNow(e);
  Object.keys(now).forEach(function(k){ if (JSON.stringify(now[k]) !== JSON.stringify(was[k])) moved.push(k); });
  if (moved.length) edShow(moved);
  edSayNow();
}
// The fields that moved show it where they stand; the window isn't drawn again, so the typing and a phone's keyboard stay.
function edShow(moved){
  var e = pg.ed, el = sheet(), glow = [], on = function(name, val){ el.querySelectorAll("[data-" + name + "]").forEach(function(b){ var y = val(b.getAttribute("data-" + name)); b.classList.toggle("on", y); b.setAttribute("aria-pressed", String(y)); }); };
  moved.forEach(function(k){
    if (k === "passage"){ e.vpApi.refresh(); glow.push($("edVp")); }
    else if (k === "end"){ $("edEnd").value = e.end === null ? "" : dayToISO(e.end); glow.push($("edEnd")); }
    else if (k === "days"){ on("wd", function(w){ return e.wd.indexOf(w) >= 0; }); glow.push(el.querySelector("[data-wd]").parentNode); }
    else if (k === "min"){ $("edMin").innerHTML = edMinutes(e); glow.push($("edMin")); }
    else if (k === "mock" || k === "custom"){ $("edMockN").value = e.mock; edMock(e); glow.push(el.querySelector("[data-mock]").parentNode); }
    else if (k === "tr"){ on("tr", function(t){ return t === e.tr; }); glow.push(el.querySelector("[data-tr]").parentNode); edSwap(e.tr); }
  });
  glow.forEach(function(x){ x.classList.remove("rs-said"); void x.offsetWidth; x.classList.add("rs-said"); });
  edPreview();
}
// Another version said: its text comes in behind the open window.
function edSwap(tr){
  var e = pg.ed;
  R.loadText(tr).then(function(ch){
    if (pg.ed !== e || e.tr !== tr) return;
    e.chapters = ch;
    e.v1 = Math.min(e.v1, edCount(e.c1)); e.v2 = Math.min(e.v2, edCount(e.c2));
    e.vpApi.refresh(); edPreview();
  }, function(){ if (pg.ed === e && e.tr === tr) loadEdText(); });
}
function edSayPassage(p){
  var vc = []; for (var c = p.c1; c <= p.c2; c++) vc.push(edCount(c));
  return R.goalPassage(Object.assign({ vc: vc.join(",") }, p));
}
// A value in words. short: alone on a button or in a sentence, else as part of the line of what was understood.
function edSayVal(k, v, short){
  if (k === "passage") return edSayPassage(v);
  if (k === "end") return short ? R.fmtDay(v) : T("sayBy", { date: R.fmtDay(v) });
  if (k === "min") return short ? minText(v) : T("toughDay", { time: minText(v) });
  if (k === "mock") return v ? T("sayMock", { n: v }) : T("sayMock0");
  if (k === "tr") return R.verName(v);
  if (k === "again") return T("sayAgain");
  var off = WEEK_ORDER.filter(function(w){ return v.indexOf(String(w)) < 0; });
  return !off.length ? T("sayDaily") : off.length === 1 ? T("sayBut", { d: weekdayName(off[0], true) }) : v === "12345" ? T("sayWeek") : v === "06" ? T("sayEnds") : daysText(v);
}
// Under the box: one line of what was understood, then what is still open, each with its choices.
function edSayNow(){
  var box = $("edSayNow"), e = pg.ed, t = e && e.told;
  if (!box) return;
  if (!t || !e.say.trim()){ box._h = box.innerHTML = ""; $("edSayEx").classList.remove("hidden"); return; }
  var r = t.r, note = function(s){ return '<p class="note">' + esc(s) + '</p>'; }, btn = function(a, label){ return '<button type="button" class="rv-ver-btn" ' + a + '>' + esc(label) + '</button>'; };
  var got = SAY.filter(function(k){ return t.said[k] !== undefined && !e.hand[k]; }).map(function(k){
    return k === "min" && r.f.verses && t.said.min === r.f.min ? T("sayVerses", { n: r.f.verses, time: minText(r.f.min) }) : edSayVal(k, t.said[k]); });
  var h = got.length ? '<p class="rs-say-got">' + icon("check") + '<span>' + got.map(function(s){ return '<span>' + esc(s) + '</span>'; }).join(" · ") + '</span></p>' : "";
  if (t.ask){
    r.open.slice().sort(function(a, b){ return SAY.indexOf(a.f) - SAY.indexOf(b.f); }).forEach(function(o){   // in the order of the fields below
      var i = r.open.indexOf(o);
      if (e.hand[o.f] || t.said[o.f] !== undefined) return;
      var ch = o.k === "other" ? R.VERSIONS : o.k === "verses" && o.o.length && edSayPassage(o.o[0]) === R.goalPassage({ c1: o.p.c, v1: o.p.n, c2: o.p.c, v2: o.p.n, vc: String(o.p.n) }) ? [] : o.o;
      var k = "sayQ_" + o.f + "_" + (o.f === "end" && o.k === "two" && !ch.length ? "past" : o.k) + (o.k === "verses" && ch.length ? "O" : "");
      h += '<div class="rs-say-q"><p>' + esc(T(k, { n: o.p.n || (o.o.length === 1 ? o.o[0] : e.chapters.length), c: o.p.c || "", q: "\u201c" + String(o.p.q || "").replace(/[\s.,!?]+$/, "") + "\u201d" })) + '</p>' +
        (ch.length ? '<div class="rv-ver-seg" role="group">' + ch.map(function(v, j){ return btn('data-say="' + i + "," + j + '"', edSayVal(o.f, v, true)); }).join("") + '</div>' : "") + '</div>';
    });
    SAY.forEach(function(k){
      if (k === "again" || !e.hand[k] || t.said[k] === undefined) return;
      var n = k === "days" ? e.wd : edNow(e)[k];
      if (n === null || n === "" || JSON.stringify(n) === JSON.stringify(t.said[k])) return;
      h += '<div class="rs-say-q"><p>' + esc(T("sayKept", { v: edSayVal(k, n, true) })) + '</p><div class="rv-ver-seg">' + btn('data-use="' + k + '"', T("edBetter", { date: edSayVal(k, t.said[k], true) })) + '</div></div>';
    });
    var asked = function(f){ return t.said[f] !== undefined || e.hand[f] || r.open.some(function(o){ return o.f === f; }); };
    if (r.any && !e.id){
      if (!asked("passage")) h += note(T("sayNoPass", { v: edSayPassage(edNow(e).passage) }));
      if (!asked("end") && e.end) h += note(T("sayNoEnd", { v: R.fmtDay(e.end) }));
    }
    if (r.start) h += note(T("sayStart"));
    if (r.pace) h += note(T("sayPace"));
    if (r.rest.length) h += note(T("sayRest", { q: r.rest.map(function(q){ return "\u201c" + q + "\u201d"; }).join(", ") }));
    if (!r.any && e.say.trim().length > 2) h += note(T("sayNone"));
  }
  $("edSayEx").classList.toggle("hidden", r.any);   // understood: what it says and asks takes the place of the example
  if (box._h === h) return;
  box._h = h; box.innerHTML = h;
  box.querySelectorAll("[data-say]").forEach(function(b){ b.onclick = function(){
    var at = this.getAttribute("data-say").split(","), o = r.open[at[0]];
    e.picks[edSayKey(o)] = (o.k === "other" ? R.VERSIONS : o.o)[at[1]];
    edSayFill(true); edSayFocus();
  }; });
  box.querySelectorAll("[data-use]").forEach(function(b){ b.onclick = function(){ delete e.hand[this.getAttribute("data-use")]; edSayFill(true); edSayFocus(); }; });
}
// The button pressed is gone: on to the next question, else to the line that says what was understood.
function edSayFocus(){ var b = $("edSayNow"); if (b) try { (b.querySelector("button") || b).focus({ preventScroll: true }); } catch(err){} }
function edSayWire(){
  var ta = $("edSay"), e = pg.ed, stop = function(){ clearTimeout(e.t1); clearTimeout(e.t2); };
  if (!ta) return;
  var settle = function(){ if (pg.ed !== e || (e.told ? e.told.ask && e.told.say === e.say : !e.say)) return; stop(); edSayFill(true); };
  ta.oninput = function(){
    e.say = this.value; stop();
    e.t1 = setTimeout(function(){ if (pg.ed === e) edSayFill(false); }, SAY_FILL);
    e.t2 = setTimeout(settle, SAY_ASK);
  };
  ta.onkeydown = function(ev){ if (ev.key === "Enter" && !ev.isComposing && ev.keyCode !== 229){ ev.preventDefault(); settle(); } };
  ta.onblur = settle;
  edSayNow();
}
var PB = { passage: "pbPassage", noEnd: "pbNoEnd", endPast: "pbEndPast", endFar: "pbFar", noDays: "pbNoDays" };
// The date that fits everything the player chose (0 = none).
function edBetterDay(g){
  var n = G.keys(g).length, L = G.learned(g, pg.store);
  n -= G.keys(g).filter(function(k){ return L[k]; }).length;
  return G.betterEnd(g, pg.today, n);
}
// v2.206.0 (the owner, 25 Dec 2026, on "0 verses to learn" for Rv 1:1-3:
// "Is there a user experience to fix here?"): every number in this box
// stands with its reason, and only a missing answer closes Save, with that
// reason beside the field too. tests/check-v22060.js holds both for every
// kind of plan.
function edPreview(){
  var box = $("edPlan"), more = $("edPlanMore"), save = $("edSave"), e = pg.ed;
  if (!box || !e) return;
  pg.today = R.day(Date.now());
  var g = edGoal(), pb = G.problem(g, pg.today), wb = $("edWhole");
  if (wb){ wb.classList.toggle("on", edWhole()); wb.setAttribute("aria-pressed", String(edWhole())); }
  [["edEndWhy", /^(noEnd|endPast|endFar)$/], ["edDaysWhy", /^noDays$/]].forEach(function(w){
    var el = $(w[0]), on = w[1].test(pb);
    if (el){ el.textContent = on ? T(PB[pb]) : ""; el.classList.toggle("hidden", !on); }
  });
  if (save) save.disabled = !!pb;
  if (pb){
    $("edTough").innerHTML = "";
    box.innerHTML = '<p>' + esc(T(PB[pb])) + '</p>';
    var use = /^end|^noEnd/.test(pb) && g.wd ? edBetterDay(Object.assign({}, g, { end: pg.today + 1 })) : 0;
    more.innerHTML = use ? edMoveBtn(use) : "";
    edWireMore();
    return;
  }
  var had = edLearned(g), plan = G.plan(g, pg.today, G.learned(g, pg.store));
  $("edTough").innerHTML = edToughBox(g, plan, had);
  box.innerHTML = edPlanText(g, plan, had);
  more.innerHTML = edPlanMore(g, plan, had);
  edWireMore();
}
function edMoveBtn(day){ return '<div class="btn-row"><button type="button" id="edMove" data-end="' + day + '">' + esc(T("edBetter", { date: R.fmtDay(day) })) + '</button></div>'; }
// v2.646.0 (the owner, 28 Dec 2026: "more emphasised when the user's plan is unrealistic so the user can be
// aware their current plan will be tough (though not impossible)"): the ways to make a plan fit, each one press. Only what
// leaves nothing over is offered, three at most: the learned verses skipped, a later date, the next longer time, every day.
function edEase(g, plan, had){
  var out = [], L = function(x){ return G.plan(x, pg.today, G.learned(x, pg.store)); }, fits = function(o){ return !L(Object.assign({}, g, o)).tough; };
  if (g.again && had.length && fits({ again: 0, re: "" })) out.push({ k: "Skip", v: 0, label: T("easeSkip", { n: had.length }) });
  var day = edBetterDay(g);
  if (day > g.end) out.push({ k: "End", v: day, label: T("easeEnd", { date: R.fmtDay(day) }) });
  var min = G.MINUTES.filter(function(m){ return m > g.min && fits({ min: m }); })[0];
  if (min) out.push({ k: "Min", v: min, label: T("easeMin", { time: timeText(min) }) });
  if (g.wd.length < 7 && fits({ wd: "0123456" })) out.push({ k: "Wd", v: "0123456", label: T("easeWd") });
  return out.slice(0, 3);
}
// The box above the summary: a tough plan in two numbers, or, after a way out, what changed and the way back.
function edToughBox(g, plan, had){
  var e = pg.ed, u = e.undo;
  if (plan.tough < 2){
    if (!u || u.now !== edSig(e) || plan.tough) return "";
    return '<div class="rs-tough rs-eased"><p class="rs-tough-h">' + icon("check") + esc(T("easedH")) + '</p><div class="rs-eased-row"><p>' +
      esc({ End: T("easedEnd", { date: R.fmtDay(g.end) }), Min: T("easedMin", { time: minText(g.min) }), Wd: T("easedWd"), Skip: T("easedSkip") }[u.k]) + '</p><button type="button" class="rs-quiet" id="edUndo">' + esc(T("undo")) + '</button></div></div>';
  }
  var very = plan.tough > 2, ways = edEase(g, plan, had), num = function(label, m, say){ return '<div><dt>' + esc(T(label)) + '</dt><dd>' + esc(T("toughDay", { time: say(m) })) + '</dd></div>'; };
  return '<div class="rs-tough' + (very ? " rs-very" : "") + '"><p class="rs-tough-h">' + icon("wave") + esc(T(very ? "toughH3" : "toughH2")) + '</p>' +
    '<dl class="rs-tough-n">' + num("toughNeed", plan.minutesNeeded, timeText) + num("toughHave", g.min, minText) + '</dl>' +
    '<p>' + esc(T(plan.minutesNeeded > 480 ? "edHuge" : very ? "toughP3" : "toughP2")) + '</p>' +
    (ways.length ? '<p class="rs-tough-l" id="edEaseL">' + esc(T("toughEase")) + '</p><div class="rs-ease" role="group" aria-labelledby="edEaseL">' + ways.map(function(w){
      return '<button type="button" data-ease="' + w.k + '" data-v="' + w.v + '">' + esc(w.label) + '</button>'; }).join("") + '</div>' : "") + '</div>';
}
// Everything a person can set, so "Undo" goes as soon as they change something themselves.
function edSig(e){ return [e.c1, e.v1, e.c2, e.v2, e.tr, e.end, e.mock, e.wd, e.min, !!e.again].join(); }
// One way out taken: the field above shows it, the box says it, Undo brings back what was there.
function edTake(k, v){
  var e = pg.ed, was = { end: e.end, wd: e.wd, min: e.min, again: e.again, hand: Object.assign({}, e.hand) };
  e.hand[{ End: "end", Min: "min", Wd: "days", Skip: "again" }[k]] = 1;
  if (k === "End") e.end = +v; else if (k === "Min") e.min = +v; else if (k === "Wd") e.wd = v; else e.again = false;
  e.undo = { k: k, was: was, now: edSig(e) };
  drawEditor();
  try { ($("edUndo") || $("edSave")).focus({ preventScroll: true }); } catch(err){}
}
// What the plan holds, in the order a person asks: how much, by when, the
// mock tests, and what is different from what they picked.
function edPlanText(g, plan, had){
  var t = plan.total, r = plan.remaining, days = plan.plan.length, p = function(s, cls){ return '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(s) + '</p>'; };
  var what = g.again ? (!r ? T("edAgainAll", { t: t }) : plan.learned ? T("edAgainP", { n: plan.learned, t: t, r: r }) : T("edAgainA", { t: t })) :
    !r ? T(t === 1 ? "edAllL1" : "edAllL", { t: t }) : had.length ? T("edMix", { t: t, n: had.length, r: r }) : T("edPlanA", { t: t });
  var h = '<p class="rs-ed-by">' + icon("cal") + esc(T("goalBy", { date: R.fmtDay(g.end) })) + '</p>' + p(what);
  if (r){
    var last = plan.plan[days - 1].d, time = timeText(plan.minutesNeeded);
    var said = plan.tough > 1;   // the box has said the minutes
    h += p(days > 1 ? T(said ? "edPlanBs" : "edPlanB", { d: days, n: aDay(plan), time: time }) : T(said ? "edPlanB1s" : "edPlanB1", { date: R.fmtDay(last), time: time }));
    if (plan.everyDay) h += p(T("edEvery", { date: R.fmtDay(g.end) }));
    if (plan.tough === 1) h += p(T("edTight", { min: minText(g.min) }));
    if (days > 1 && !plan.tough && !plan.fitted) h += p(T("edEarly", { date: R.fmtDay(last), n: g.end - last }));
  }
  var md = R.fmtDay(plan.mockStart);
  h += p(plan.fitted ? T(plan.mockDays > 0 ? "edFit" : "edFitD", { date: md, n: g.mock }) : plan.mockStart <= pg.today ? T("edPlanCT", { date: R.fmtDay(g.end) }) :
    plan.mockDays > 0 ? T("edPlanC", { date: md, n: plan.mockDays }) : T("edPlanCD", { date: md }));
  if (r && plan.tough < 2) h += p(T(plan.perDayMax < 2 ? "edMinNote1" : plan.perDayMax <= G.ROUND ? "edMinNote" : "edMinNoteR", { m: G.MIN_FIRST, x: G.MIN_MORE, r: G.ROUND }), "note");
  if (r && !g.again) h += planHow();   // learned again: they are in already
  return h;
}
// What the player can do about it: a date that fits, and the verses they
// have already learned.
function edPlanMore(g, plan, had){
  var h = "", e = pg.ed;
  if (plan.tough === 1 || plan.tough < 2 && (plan.fitted || plan.everyDay)){
    var day = edBetterDay(g);
    if (day > g.end) h += '<p class="note rs-ed-better">' + esc(plan.tough ? T("edBetterP", { date: R.fmtDay(day), min: minText(g.min) }) :
      plan.everyDay ? T("edBetterW", { date: R.fmtDay(day) }) : T("edBetterM", { date: R.fmtDay(day), n: g.mock })) + '</p>' + edMoveBtn(day);
  }
  if (!had.length) return h;
  var seg = function(on, v, label){ return '<button type="button" class="rv-ver-btn' + (on ? " on" : "") + '" data-again="' + v + '" aria-pressed="' + on + '">' + esc(label) + '</button>'; };
  var need = had.filter(function(k){ return pg.store.r[k].n; }).length;
  var other = had.filter(function(k){ var tr = pg.store.r[k].tr; return R.VERSIONS.indexOf(tr) >= 0 && tr !== g.tr; }).length;
  h += '<span class="rv-label rs-ed-gap" id="edLearnedL">' + esc(T("edLearnedQ")) + '</span><div class="tp-seg wide" role="group" aria-labelledby="edLearnedL">' + seg(!g.again, 0, T("edSkip")) + seg(!!g.again, 1, T("edAgain")) + '</div>';
  if (g.again) h += '<p class="note">' + esc(T("edAgainN")) + '</p>';
  if (need) h += '<p class="note">' + esc(T(had.length === 1 ? "edNeedsRv1" : "edNeedsRv", { n: need })) + '</p>';
  if (other) h += '<p class="note">' + esc(T(had.length === 1 ? "edOtherV1" : "edOtherV", { n: other, ver: R.verName(g.tr) })) + '</p>';
  return h + '<details class="rs-more"' + (e.which ? " open" : "") + ' id="edWhich"><summary>' + esc(T("edWhich", { n: had.length })) + '</summary>' +
    chips(had.map(function(k){ return chip(k, R.verName(trOf(k)), pg.store.r[k].n ? "rs-chip-warn" : ""); }), true) + '</details>';
}
function edWireMore(){
  var e = pg.ed, more = $("edPlanMore"), mv = $("edMove"), wh = $("edWhich");
  if (mv) mv.onclick = function(){ edTake("End", this.getAttribute("data-end")); };
  $("edTough").querySelectorAll("[data-ease]").forEach(function(b){ b.onclick = function(){ edTake(this.getAttribute("data-ease"), this.getAttribute("data-v")); }; });
  if ($("edUndo")) $("edUndo").onclick = function(){
    Object.assign(e, e.undo.was); e.undo = null;
    drawEditor();
    try { ($("edTough").querySelector("button") || $("edMove") || $("edSave")).focus({ preventScroll: true }); } catch(err){}
  };
  if (wh) wh.ontoggle = function(){ e.which = wh.open; };
  more.querySelectorAll("[data-again]").forEach(function(b){ b.onclick = function(){
    var v = this.getAttribute("data-again");
    e.hand.again = 1; e.again = v === "1";
    edPreview();
    try { more.querySelector('[data-again="' + v + '"]').focus({ preventScroll: true }); } catch(err){}
  }; });
}
function edSave(){
  pg.today = R.day(Date.now());
  var g = edGoal();
  if (G.problem(g, pg.today)){ edPreview(); return; }   // midnight passed with the sheet open
  var btn = $("edSave");
  if (btn) btn.disabled = true;
  var old = pg.goal && pg.goal.id !== g.id ? pg.goal.id : null;
  G.save(g).then(function(){
    pg.goals[g.id] = g; pg.goal = g; pg.saveFail = false; worldTold();
    // One goal at a time for now: a new goal replaces the old one.
    if (old){ delete pg.goals[old]; G.remove(old).catch(function(){}); }
    var keep = G.todayToKeep(g, G.plan(g, pg.today, G.learned(g, pg.store)), pg.today);
    if (keep) G.patch(g, { today: keep }).catch(function(){});
    closeSheet();
  }, function(){
    if (btn) btn.disabled = false;
    var box = $("edPlan");
    if (box) box.insertAdjacentHTML("beforeend", '<p class="note rv-save-fail" role="alert">' + esc(T("saveFail")) + '</p>');
  });
}

// ── The full mock test ──
// v2.85.0 (the owner, 23 Dec 2026: "All yes" to mock tests one chapter at a
// time): a plan over two chapters or more lets the player pick the whole
// passage (the default) or one chapter. Only a whole-passage test with
// every verse passed completes the plan; "Kept my word!" is for a plan with a whole chapter.
function partGoal(g, part){
  var counts = String(g.vc || "").split(","), last = part.keys[part.keys.length - 1];
  return { c1: part.c, c2: part.c, v1: R.keyParts(part.keys[0])[1], v2: R.keyParts(last)[1], vc: counts[part.c - g.c1] || "", tr: g.tr };
}
function openTest(){
  var g = pg.goal;
  if (!g) return;
  var keys = G.keys(g), parts = G.chapters(g), whole = G.hasWholeChapter(g);
  var allNote = T(whole ? "tsWholeNote" : "tsPartPlan");
  pg.ts = { keys: keys, tr: g.tr, ch: 0, i: 0, pass: 0, missed: [], text: null, checked: false, done: false };
  openSheet(top(T("tsH")) + '<p class="rv-loading">…</p>');
  R.loadText(g.tr).then(function(ch){
    if (!pg.ts) return;
    pg.ts.text = ch;
    var pick = "";
    if (parts.length > 1){
      pick = '<label class="rv-label" for="tsPart">' + esc(T("tsWhat")) + '</label><select id="tsPart" class="rs-ts-part">' +
        '<option value="0">' + esc(T("tsWhole", { t: keys.length })) + '</option>' +
        parts.map(function(pt){ return '<option value="' + pt.c + '">' + esc(T("tsChap", { c: pt.c, t: pt.keys.length })) + '</option>'; }).join("") +
        '</select><p class="note" id="tsPartNote">' + esc(allNote) + '</p>';
    }
    openSheet(top(T("tsH")) + '<p class="rv-ref" id="tsRef">' + esc(R.goalPassage(g)) + '</p>' + pick +
      '<p class="rv-lead" id="tsIntroP">' + esc(T("tsIntro", { ver: R.verName(g.tr), t: keys.length })) + '</p>' +
      (parts.length > 1 || whole ? '' : '<p class="note">' + esc(allNote) + '</p>') +
      '<div class="btn-row"><button type="button" class="primary" id="tsGo">' + esc(T("tsStart")) + '</button></div>');
    var sel = $("tsPart");
    if (sel) sel.onchange = function(){
      var c = parseInt(sel.value, 10) || 0, part = parts.filter(function(pt){ return pt.c === c; })[0];
      pg.ts.ch = part ? c : 0;
      pg.ts.keys = part ? part.keys.slice() : keys;
      $("tsRef").textContent = part ? R.goalPassage(partGoal(g, part)) : R.goalPassage(g);
      $("tsIntroP").textContent = T("tsIntro", { ver: R.verName(g.tr), t: pg.ts.keys.length });
      $("tsPartNote").textContent = part ? T(whole ? "tsChNote" : "tsChNoteP") : allNote;
    };
    $("tsGo").onclick = testVerse;
  }, function(){ openSheet(top(T("tsH")) + '<p class="rv-lead">' + esc(T("loadFail")) + '</p>'); });
}
function testVerse(){
  var ts = pg.ts, k = ts.keys[ts.i], p = R.keyParts(k);
  ts.checked = false;
  openSheet(top(T("tsH"), '<span class="rv-progress">' + esc(T("tsProgress", { i: ts.i + 1, n: ts.keys.length })) + '</span>') +
    // v2.76.0: each verse card names its translation too, not only the intro.
    '<p class="rv-ref">' + esc(R.T("ref", { c: p[0], v: p[1] })) + (ts.tr ? ' <span class="rv-ref-ver">· ' + esc(R.verName(ts.tr)) + '</span>' : '') + '</p>' +
    '<label class="rv-label" for="tsInput">' + esc(T("tsPrompt")) + '</label>' +
    '<textarea id="tsInput" rows="5" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="' + esc(R.T("rule")) + '"></textarea>' +
    '<div id="tsResult" class="rv-result hidden" aria-live="polite"></div>' +
    '<div class="btn-row rv-actions" id="tsActions"><button type="button" class="primary" id="tsCheck">' + esc(T("tsCheck")) + '</button>' +
    '<button type="button" id="tsSkip">' + esc(T("tsSkip")) + '</button></div>');
  $("tsCheck").onclick = function(){ testGrade(false); };
  $("tsSkip").onclick = function(){ testGrade(true); };
  $("tsInput").addEventListener("keydown", function(e){
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); var b = $(ts.checked ? "tsNext" : "tsCheck"); if (b) b.click(); }
  });
  R.typed($("tsInput"));
  try { $("tsInput").focus(); } catch(e){}
}
function testGrade(gaveUp){
  var ts = pg.ts;
  if (ts.checked || (!gaveUp && R.emptyBox($("tsInput")))) return;
  ts.checked = true;
  var k = ts.keys[ts.i], target = R.tokenise(R.verseText(ts.text, k)), input = $("tsInput");
  var j = gaveUp ? null : R.judge(input.value, { it: R.verseText(ts.text, k) }, "it"), grade = j && j.grade;   // as in a review: spacing alone never makes a miss
  var ok = !gaveUp && j.ok;
  if (ok) ts.pass++; else ts.missed.push(k);
  input.readOnly = true;
  var res = $("tsResult");
  res.innerHTML = '<p class="rv-verdict ' + (ok ? "rv-pass" : gaveUp ? "rv-here" : "rv-miss") + '">' + (gaveUp ? "" : icon(ok ? "check" : "wave")) + esc(gaveUp ? T("tsHere") : ok ? T("tsPass") : T("tsMiss")) + '</p>' +
    '<p class="rv-text">' + (gaveUp ? esc(target.map(function(t){ return t.raw; }).join(" ")) : R.marksHTML(target, grade)) + '</p>';   // v2.616.0: not remembering shows no red, as in a review
  res.classList.remove("hidden");
  var last = ts.i >= ts.keys.length - 1;
  $("tsActions").innerHTML = '<button type="button" class="primary" id="tsNext">' + esc(last ? T("tsFinish") : T("tsNext")) + '</button>';
  $("tsNext").onclick = function(){ if (last) return testDone(); ts.i++; testVerse(); };
  try { $("tsNext").focus(); } catch(e){}
}
function testDone(){
  var ts = pg.ts, g = pg.goal, today = R.day(Date.now()), all = ts.pass === ts.keys.length;
  // A chapter test never completes the plan; only the whole passage does.
  // v2.190.0: and "Kept my word!" asks for at least one whole chapter in it.
  var kept = all && !ts.ch, whole = G.hasWholeChapter(g);
  ts.done = true;
  G.addTest(g, today, ts.pass, ts.keys.length, ts.ch);
  var fields = { tests: g.tests, done: g.done || 0 };
  var h = top(T("tsH")) + '<p class="rv-ref">' + esc(ts.ch ? T("tsScoreCh", { c: ts.ch, p: ts.pass, t: ts.keys.length }) : T("tsScore", { p: ts.pass, t: ts.keys.length })) + '</p>' +
    '<p class="rv-lead ' + (all ? "rv-pass" : "") + '">' + esc(kept ? T("tsKept") : all ? T("tsChPass", { c: ts.ch }) : T("tsAgain")) + '</p>';
  if (ts.missed.length) h += '<p class="rs-label">' + esc(T("tsMissedH")) + '</p>' + chips(ts.missed.map(function(k){ return chip(k, "", "rs-chip-warn"); }));
  if (kept && whole && !RRG.user) h += '<p class="note">' + esc(T("tsGuestAch")) + '</p>';
  h += '<p class="note rv-save-fail hidden" id="tsSaveFail" role="alert">' + esc(T("tsSaveFail")) + '</p>' +
    '<div class="btn-row"><button type="button" class="primary" id="tsBack">' + esc(T("tsBack")) + '</button></div>';
  openSheet(h);
  $("tsBack").onclick = closeSheet;
  G.patch(g, fields).then(function(){
    if (kept && whole && RRG.user && RRG.unlockAchievement) RRG.unlockAchievement("goal_kept");
  }, function(){ var f = $("tsSaveFail"); if (f) f.classList.remove("hidden"); });
  try { if (window.TPSfx) window.TPSfx.play("finish"); } catch(e){}
}

// ── Boot ──
function boot(){
  R = window.TPReview; G = window.TPGoals;
  if (!R || !G || typeof RRG === "undefined") return;
  pg.view = viewNow();
  setTitle();
  load();
  // v2.70.1: RRG.onChange fires on every account-side update (presence,
  // friends, invites…), not only sign-in changes. Reloading on each one
  // redrew the page over and over, so buttons moved under the pointer.
  // Load again only when the player changes (or nothing is loaded yet).
  RRG.onChange(function(){ setTitle(); if (!pg.store || R.owner() !== pg.owner) load(); });
  // v2.98.0: the account's missed words can arrive after the reviews do;
  // only a change to them redraws.
  RRG.onChange(function(){
    var sig = JSON.stringify(stampVerses());
    if (!pg.store || pg.ed || pg.ts || sig === pg.stampSig) return;
    renderPage();
  });
  document.addEventListener("tp-lang-change", function(){ setTitle(); if (pg.ed) drawEditor(); else renderPage(); });
  document.addEventListener("tp-verses-change", function(){
    var b = document.querySelector("[data-rv-world]"), had = b && document.activeElement === b, row = b && b.closest("label"); if (!row || !pg.goal) return;
    row.outerHTML = worldRow(pg.goal); wire(); if (had && (b = document.querySelector("[data-rv-world]"))) b.focus({ preventScroll: true });
  });
  document.addEventListener("tp-reviews-change", function(){
    if (!pg.store) return;
    var had = document.activeElement && document.activeElement.closest && document.activeElement.closest("[data-rv-back], #rsStart");
    renderPage();
    var b = had && document.querySelector("[data-rv-back]"); if (b) b.focus({ preventScroll: true });
  });
  document.addEventListener("tp-review-closed", function(){ pg.owner = null; load(); });
  document.addEventListener("visibilitychange", function(){ if (!document.hidden && !pg.ed && !pg.ts) load(); });
  window.addEventListener("pageshow", function(e){ if (e.persisted && !pg.ed && !pg.ts) load(); });   // kept by the browser as it was: what was played since is read again
  window.addEventListener("hashchange", function(){
    if (!/^#(test|new|edit)$/.test(window.location.hash) && !pg.ed && !pg.ts) go();
    if (window.location.hash === "#test" && pg.goal && !pg.ts && G.plan(pg.goal, R.day(Date.now()), G.learned(pg.goal, pg.store)).testOpen) openTest();
    if (window.location.hash === "#new" && pg.store && !pg.ed && !pg.ts) openEditor(null);
    if (window.location.hash === "#edit" && pg.goal && !pg.goal.done && !pg.ed && !pg.ts) openEditor(pg.goal);
  });
}
window.TPReviewPage = { boot: boot };
})();
