/* where.js · "What's that verse again?" (where.html), beside Origin in Study.
   ─────────────────────────────────────────────────────────────────────
   The owner, 27 Dec 2026: "I also need one more item on the study section other than Origin", then "let's do 1": you see a
   verse and find its place, first the chapter, then the verse number. 28 Dec: its name ("usually when we're forgetting a verse
   but vaguely remember its existence, we say What"), "more familiar to the other games", "as exciting as the other 4 activities".
   So it is the old library of the owner's cover: the chapters are books on a shelf, the one that is picked opens at its verse
   numbers, and what is found lights up on its page. Frame, set-up, lobby and results are the games' own files. (Its files, its
   address and what an account keeps are still called "where".)

   · A wrong tap teaches: is it earlier or later, and what does stand where you tapped. The numbers on the wrong side go out.
     After three wrong taps the right one glows, so nobody is ever stuck. Nothing runs against a clock. With friends one pick
     counts and the book opens at once (where-together.js), so these hints are for studying alone.
   · Verses with the very same words count wherever they stand (2:29, 3:6, 3:13, 3:22); nearly the same words: "almost", no mark.
   · A verse not found at the first tap comes once more two or three verses later, and again tomorrow (where-places.js).
   · With points (the owner, 28 Dec 2026: "can be rewarded for speed", "beating our own record"; where-points.js counts, where-score.js
     draws) one pick counts here too, a candle burns down once there was time to read, and one's best round goes along on a rail.
     The calm way stays what one begins with alone.
   · Everything is saved as it is tapped; the round itself waits in this tab, so a refresh goes on where it was.
   Alone, on the device: none of the 100 places. Shells: a round pays what a round alone pays (shells.js).
   The headings are Origin's, word for word: tests/check-v2-where.js compares them. */
(function(){
"use strict";
//__WH_PAGE_START__
var HEADINGS = {
  1: {1:"Prologue",4:"Greetings and Doxology",9:"John\u2019s Vision of Christ"},
  2: {1:"To the Church in Ephesus",8:"To the Church in Smyrna",12:"To the Church in Pergamum",18:"To the Church in Thyatira"},
  3: {1:"To the Church in Sardis",7:"To the Church in Philadelphia",14:"To the Church in Laodicea"},
  4: {1:"The Throne in Heaven"},
  5: {1:"The Scroll and the Lamb"},
  6: {1:"The Seals",9:"The Fifth Seal",12:"The Sixth Seal"},
  7: {1:"144,000 Sealed",9:"The Great Multitude in White Robes"},
  8: {1:"The Seventh Seal and the Golden Censer",6:"The Trumpets"},
  9: {1:"The Fifth Trumpet",13:"The Sixth Trumpet"},
  10: {1:"The Angel and the Little Scroll"},
  11: {1:"The Two Witnesses",15:"The Seventh Trumpet"},
  12: {1:"The Woman and the Dragon",7:"Satan Thrown Out of Heaven"},
  13: {1:"The Beast out of the Sea",11:"The Beast out of the Earth"},
  14: {1:"The Lamb and the 144,000",6:"The Three Angels",14:"Harvesting the Earth and Trampling the Winepress"},
  15: {1:"Seven Angels With Seven Plagues"},
  16: {1:"The Seven Bowls of God\u2019s Wrath",17:"The Seventh Bowl"},
  17: {1:"Babylon, the Prostitute on the Beast"},
  18: {1:"Lament Over Fallen Babylon",9:"Threefold Woe Over Babylon\u2019s Fall"},
  19: {1:"Threefold Hallelujah Over Babylon\u2019s Fall",6:"The Wedding Supper of the Lamb",11:"The Heavenly Warrior Defeats the Beast"},
  20: {1:"The Thousand Years",7:"The Judgment of Satan",11:"The Judgment of the Dead"},
  21: {1:"A New Heaven and a New Earth",9:"The New Jerusalem, the Bride of the Lamb"},
  22: {1:"Eden Restored",6:"John and the Angel"}
};
var HEADINGS_KO = {
  1: {1:"서문",4:"인사와 송영",9:"요한이 본 그리스도"},
  2: {1:"에베소 교회에",8:"서머나 교회에",12:"버가모 교회에",18:"두아디라 교회에"},
  3: {1:"사데 교회에",7:"빌라델비아 교회에",14:"라오디게아 교회에"},
  4: {1:"하늘의 보좌"},
  5: {1:"책과 어린 양"},
  6: {1:"인",9:"다섯째 인",12:"여섯째 인"},
  7: {1:"인 맞은 십사만 사천",9:"흰 옷 입은 큰 무리"},
  8: {1:"일곱째 인과 금 향로",6:"나팔"},
  9: {1:"다섯째 나팔",13:"여섯째 나팔"},
  10: {1:"천사와 작은 책"},
  11: {1:"두 증인",15:"일곱째 나팔"},
  12: {1:"여자와 용",7:"하늘에서 쫓겨난 사단"},
  13: {1:"바다에서 나온 짐승",11:"땅에서 올라온 짐승"},
  14: {1:"어린 양과 십사만 사천",6:"세 천사",14:"땅의 추수와 포도주 틀"},
  15: {1:"일곱 재앙을 가진 일곱 천사"},
  16: {1:"하나님의 진노의 일곱 대접",17:"일곱째 대접"},
  17: {1:"짐승을 탄 음녀 바벨론"},
  18: {1:"무너진 바벨론을 위한 애가",9:"바벨론의 멸망과 세 번의 화"},
  19: {1:"바벨론의 멸망과 세 번의 할렐루야",6:"어린 양의 혼인 잔치",11:"짐승을 이긴 하늘의 용사"},
  20: {1:"천 년",7:"사단의 심판",11:"죽은 자들의 심판"},
  21: {1:"새 하늘과 새 땅",9:"어린 양의 신부 새 예루살렘"},
  22: {1:"회복된 에덴",6:"요한과 천사"}
};
// The heading a verse stands under, and all of a chapter's.
function whHeads(ch, ko){ var h = (ko ? HEADINGS_KO : HEADINGS)[ch] || {}; return Object.keys(h).map(function(v){ return h[v]; }); }
function whHead(ch, v, ko){
  var h = (ko ? HEADINGS_KO : HEADINGS)[ch] || {}, at = Object.keys(h).map(Number).filter(function(n){ return n <= v; });
  return at.length ? h[Math.max.apply(null, at)] : "";
}
// The numbers that stay lit after a wrong one: all on the right side of it.
function whLeft(open, tapped, goals){
  return open.filter(function(n){ return n !== tapped && goals.some(function(g){ return g > tapped ? n > tapped : n < tapped; }); });
}
// A hint leaves five, the right ones among them, and never says which end it is on.
function whNarrow(open, goals, rand){
  if (open.length <= 5) return open;
  var i = open.indexOf(goals[0]), from = Math.max(0, Math.min(open.length - 5, i - Math.floor(rand() * 5)));
  return open.slice(from, from + 5);
}
//__WH_PAGE_END__
if (typeof window === "undefined"){ if (typeof module !== "undefined") module.exports = { HEADINGS: HEADINGS, HEADINGS_KO: HEADINGS_KO, heads: whHeads, head: whHead, left: whLeft, narrow: whNarrow }; return; }

// ── Words, English and Korean together ──
var S = {
  lead:     { en: "You see a verse. Tap its chapter, then its verse number.", ko: "말씀이 나오면 몇 장인지, 그다음 몇 절인지 눌러 보세요." },
  chooseH:  { en: "2 · Choose your verses", ko: "2 · 본문을 고르세요" },
  orMake:   { en: "Or make a room of your own", ko: "아니면 내 방을 만들어요" },
  make:     { en: "Create a room", ko: "방 만들기" },
  loading:  { en: "Opening the book…", ko: "책을 펴는 중…" },
  loadFail: { en: "The verses couldn't load just now.", ko: "지금은 말씀을 불러오지 못했어요." },
  retry:    { en: "Reload", ko: "다시 불러오기" },
  pass:     { en: "Verses from", ko: "본문" },
  many:     { en: "How many verses", ko: "구절 수" },
  hard:     { en: "How hard", ko: "난이도" },
  easy:     { en: "Easy", ko: "쉬움" }, medium: { en: "Medium", ko: "보통" }, tough: { en: "Hard", ko: "어려움" },
  easyD:    { en: "The chapter is given. You find the verse number.", ko: "장은 알려 줘요. 몇 절인지만 찾아요." },
  oneLead:  { en: "You see a verse. Tap its verse number.", ko: "말씀이 나오면 몇 절인지 눌러 보세요." },
  oneD:     { en: "Only one chapter is chosen, so you find just the verse number.", ko: "한 장만 골랐으니 몇 절인지만 찾아요." },
  mediumD:  { en: "You find the chapter and the verse number.", ko: "몇 장인지, 몇 절인지 모두 찾아요." },
  toughD:   { en: "You see only a few words of the verse.", ko: "구절에서 몇 단어만 보여 줘요." },
  ver:      { en: "Version", ko: "번역본" },
  start:    { en: "Start", ko: "시작" },
  due:      { en: "{n} verses are ready to be found again.", ko: "다시 찾아볼 구절이 {n}개 있어요.", one: "{n} verse is ready to be found again." },
  dueGo:    { en: "Find them", ko: "찾아보기", one: "Find it" },
  mapH:     { en: "Places you know", ko: "내가 아는 자리" },
  mapNone:  { en: "Find a verse at the first tap and its chapter starts to fill.", ko: "한 번에 찾은 구절이 생기면 그 장이 채워지기 시작해요." },
  mapN:     { en: "{n} of {t} verses", ko: "{t}절 중 {n}절", one: "{n} of {t} verses" },
  mapCh:    { en: "Chapter {c}, {n} of {t} verses known. Choose this chapter", ko: "{c}장, {t}절 중 {n}절을 알아요. 이 장 고르기" },
  aimPlace: { en: "{n} of {t} in a row", ko: "연달아 {t}절 중 {n}절" },
  aimLand:  { en: "{n} of {t} chapters", ko: "{t}장 중 {n}장" },
  aimCity:  { en: "Chapter {c}: {n} of {t} verses", ko: "{c}장: {t}절 중 {n}절" },
  aimAll:   { en: "{n} of {t} rounds", ko: "{t}판 중 {n}판" },
  aimFast:  { en: "{n} of {t} verses", ko: "{t}절 중 {n}절" },
  aimUp:    { en: "{n} of {t} times", ko: "{t}번 중 {n}번" },
  aimOnce:  { en: ", {n} found once", ko: ", 한 번 찾은 곳 {n}" },
  whichC:   { en: "Which chapter?", ko: "몇 장일까요?" },
  whichV:   { en: "Chapter {c}. Which verse?", ko: "{c}장이에요. 몇 절일까요?" },
  onlyC:    { en: "It stands in chapter {c}. Which verse?", ko: "{c}장에 있어요. 몇 절일까요?" },
  again:    { en: "Once more:", ko: "한 번 더:" },
  chN:      { en: "Chapter {n}", ko: "{n}장" },
  vN:       { en: "Verse {n}", ko: "{n}절" },
  laterC:   { en: "It comes later than chapter\u00a0{n}.", ko: "{n}장보다 뒤에 있어요." },
  earlierC: { en: "It comes earlier than chapter\u00a0{n}.", ko: "{n}장보다 앞에 있어요." },
  laterV:   { en: "It comes later than verse\u00a0{n}.", ko: "{n}절보다 뒤에 있어요." },
  earlierV: { en: "It comes earlier than verse\u00a0{n}.", ko: "{n}절보다 앞에 있어요." },
  chIs:     { en: "Chapter {n}: {h}", ko: "{n}장: {h}" },
  vIs:      { en: "Verse {n}: “{w}”", ko: "{n}절: “{w}”" },
  near:     { en: "Almost! Nearly the same words are in Rv {r}.", ko: "아까워요! 계 {r}에 거의 같은 말씀이 있어요." },
  glow:     { en: "Tap the one that glows.", ko: "빛나는 숫자를 눌러 보세요." },
  hint:     { en: "Hint", ko: "힌트" },
  show:     { en: "Show me", ko: "알려 주세요" },
  hintC:    { en: "This part is called “{h}”.", ko: "이 부분의 제목은 “{h}”이에요." },
  hintV:    { en: "This stands right before it:", ko: "바로 앞에 이 말씀이 있어요." },
  hintV1:   { en: "Nothing stands before it in this chapter.", ko: "이 장에서 이 구절 앞에는 아무것도 없어요." },
  yes:      { en: "You found it!", ko: "찾았어요!" },
  here:     { en: "Here it is!", ko: "여기 있어요!" },
  yesAg:    { en: "Now you know it!", ko: "이제 알겠죠?" },
  seal:     { en: "Found|it!", ko: "찾았|어요!" },
  picked:   { en: "You picked", ko: "내가 고른 곳" },
  isHere:   { en: "It is here", ko: "말씀의 자리" },
  back1:    { en: "It comes back tomorrow.", ko: "내일 다시 나와요." },
  same:     { en: "The very same words are in Rv {r} too.", ko: "계 {r}에도 똑같은 말씀이 있어요." },
  under:    { en: "Under “{h}”", ko: "“{h}” 부분" },
  before:   { en: "Read on before", ko: "앞 구절 더 보기" },
  after:    { en: "Read on after", ko: "뒤 구절 더 보기" },
  bookCh:   { en: "Revelation {n}", ko: "요한계시록 {n}장" },
  asked:    { en: "The verse you looked for", ko: "찾은 구절" },
  next:     { en: "Next", ko: "다음" },
  finish:   { en: "Finish", ko: "마치기" },
  stop:     { en: "Stop this round", ko: "이번 판 그만하기" },
  prog:     { en: "Verse {n} of {t}", ko: "{t}절 중 {n}번째" },
  progAg:   { en: "Once more", ko: "한 번 더" },
  doneAll:  { en: "You found every verse!", ko: "모든 구절을 찾았어요!" },
  doneN:    { en: "You found {n} of {t}!", ko: "{t}절 중 {n}절을 찾았어요!" },
  done0:    { en: "You went through {t} verses", ko: "{t}절을 살펴봤어요" },
  tomN:     { en: "{n} come back tomorrow.", ko: "{n}절은 내일 다시 나와요.", one: "One comes back tomorrow." },
  rowOk:    { en: "At the first tap", ko: "한 번에 찾았어요" },
  rowPick:  { en: "You picked {r} first", ko: "처음에 {r}{eul} 골랐어요" },
  rowNo:    { en: "Not found this time", ko: "이번에는 못 찾았어요" },
  rowHint:  { en: "With a hint", ko: "힌트를 봤어요" },
  yourList: { en: "Your verses", ko: "내 구절" },
  more:     { en: "Another round", ko: "한 판 더" },
  choose:   { en: "Choose verses", ko: "본문 고르기" },
  unsure:   { en: "Not sure", ko: "모르겠어요" },
  sumPts:   { en: "{n} points!", ko: "{n}점!", one: "{n} point!" },
  guest:    { en: "As a guest, this is kept on this device only.", ko: "게스트의 기록은 이 기기에만 저장돼요." }
};
var R, X = null, P = window.TPPlaces, WHERE_KEEP = "tpWhereRound", VERS = ["niv2011", "niv1984", "korean"], MANY = [5, 7, 10], LEVELS = ["easy", "medium", "tough"], AROUND = 2, MORE = 5, OPEN_MS = 2800, LIFT_MS = 340;
var wh = { view: "", step: "mode", busy: "", told: "", tr: "", n: P.ROUND, lv: "medium", way: "calm", rway: "pts", set: null, chs: null, text: {}, r: null, api: null, mem: null, touched: false, open: null, owner: null };
function $(id){ return document.getElementById(id); }
function ko(){ return R.lang() === "ko"; }
function T(k, p){
  var row = S[k], s = row[ko() ? "ko" : "en"]; p = p || {};
  if (!ko() && row.one && Number(p.n) === 1) s = row.one;
  Object.keys(p).forEach(function(x){ s = s.split("{" + x + "}").join(p[x]); });
  return s;
}
function esc(s){ return R.esc(s); }
function ic(n){ return typeof RRG.ic === "function" ? RRG.ic(n) : ""; }
function sfx(n, o){ try { if (window.TPSfx) window.TPSfx.play(n, o); } catch(e){} }
function today(){ return R.day(Date.now()); }
function chOf(k){ return +k.split(":")[0]; }
function vOf(k){ return +k.split(":")[1]; }
function short(s, n){ s = String(s).replace(/^[“"‘\s]+|[”"’\s]+$/g, ""); if (s.length <= n) return s; var cut = s.slice(0, n), at = cut.lastIndexOf(" "); return (at > n * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.–—-]+$/, "") + "…"; }
function count(ch){ var c = (wh.chs || []).filter(function(x){ return x.chapter === ch; })[0]; return c ? c.verses.length : 0; }
function chapters(){ return (wh.chs || []).map(function(c){ return c.chapter; }); }
function inSet(k, s){ var c = chOf(k), v = vOf(k); return (c > s.c1 || (c === s.c1 && v >= s.v1)) && (c < s.c2 || (c === s.c2 && v <= s.v2)); }
function pool(s){ return Object.keys(wh.text).filter(function(k){ return inSet(k, s); }).sort(P.order); }

// ── The verses of a version ──
function load(tr){
  return R.loadText(tr).then(function(chs){
    wh.chs = chs; wh.text = {};
    chs.forEach(function(c){ c.verses.forEach(function(v){ wh.text[c.chapter + ":" + v[0]] = String(v[1]); }); });
  });
}
// What the player has by heart, or is reviewing: those verses come first among the new ones.
function byHeart(){
  var out = {}, st = (RRG.user ? RRG.stats : P.who() ? (((window.__rrgBoot || {}).account || {}).stats) : null) || {};
  if (!P.who()) try { st = { review: (JSON.parse(localStorage.getItem("rrgGuestReview") || "null") || {}).r }; } catch(e){}
  [st.versesMemorised, st.review].forEach(function(m){ Object.keys(m || {}).forEach(function(k){ if (P.isKey(k)) out[k] = true; }); });
  return out;
}
// Where to begin when nothing was chosen yet: the passage of the study plan, else the chapters known by heart, else the first three.
function firstSet(){
  var g = null, st = (P.who() ? (RRG.user ? RRG.stats : (((window.__rrgBoot || {}).account || {}).stats)) : null) || {}, all = st.goals;
  if (!P.who()) try { all = (JSON.parse(localStorage.getItem("rrgGuestGoals") || "null") || {}).g; } catch(e){}
  Object.keys(all || {}).forEach(function(i){ var x = all[i]; if (x && x.c1 && x.c2 && !x.done && x.end >= today() && (!g || x.end < g.end)) g = x; });
  if (g) return { c1: g.c1, v1: g.v1 || 1, c2: g.c2, v2: g.v2 || count(g.c2) };
  var has = {}; Object.keys(byHeart()).forEach(function(k){ has[chOf(k)] = 1; });
  var c = Object.keys(has).map(Number).sort(function(a, b){ return a - b; });
  if (c.length && c[c.length - 1] - c[0] < 6) return { c1: c[0], v1: 1, c2: c[c.length - 1], v2: count(c[c.length - 1]) };
  return { c1: 1, v1: 1, c2: 3, v2: count(3) };
}
function goodSet(s){ return !!s && s.c1 >= 1 && s.c2 <= 22 && (s.c1 < s.c2 || (s.c1 === s.c2 && s.v1 <= s.v2)) && s.v1 >= 1 && s.v1 <= count(s.c1) && s.v2 >= 1 && s.v2 <= count(s.c2); }

// ── Choosing ──
// Which of the games' stages a view stands on (app.css, lobby.css and the bell go by it).
var STAGE = { "with": "pregame", round: "round", count: "countdown", done: "results", withdone: "results" };
function draw(view, html){
  var at = view === "start" ? "start " + wh.step : view, changed = wh.at !== at; wh.view = view; wh.at = at;      // each question of the way in is a view of its own
  document.body.setAttribute("data-wh", view);
  var m = $("stageMain"), chat = $("chatWrap"); if (chat && m.contains(chat)) $("stageStore").appendChild(chat);      // the chat is one and the same, wherever it stands
  $("stageRoot").setAttribute("data-stage", STAGE[view] || "setup"); $("sdHero").hidden = view !== "start";
  m.innerHTML = html;
  if (changed){ [].forEach.call(m.children, function(e){ e.classList.add("wh-in"); }); window.scrollTo(0, 0); }      // another view comes in softly
  if (wh.placed) wh.placed();
  TPBack.paint();
  tunes();
}
/* The music of the library (music.js): in a room, in a round and at its end, and from the first page on for whoever came by Play.
   Quieter while somebody looks for a verse, and out of the way of 3, 2, 1. */
var came = false;
function tunes(){
  if (!window.TPMusic) return;
  var v = wh.view, on = came || !!wh.room || /^(round|count|done)$/.test(v);
  RRG.musicTop(on && v !== "with"); if (RRG.soundPaint) RRG.soundPaint();
  TPMusic.now(on ? { of: "where", scene: v === "round" ? "play" : "calm", behind: v === "count" } : null);
  if (on && v !== "round") TPMusic.ready("where", "play");
}
window.__rrgPanelMusicName = function(){ return "♪ " + (musicPrefEnabled() ? TPMusic.title(TPMusic.track("where")) : RRG.t("sd.offInSettings")); };
window.__rrgPanelMusicHTML = function(){ return '<div class="pp-music-row"><span class="track-sub">' + esc(window.__rrgPanelMusicName()) + '</span></div><a class="pp-action" href="settings.html?music=where">' + RRG.ic("music") + esc(RRG.t("sd.chooseMusic")) + "</a>"; };
// ── The library ── a chapter is a book: its colour and its height are its own, always the same, so people know it again.
var SPINES = ["#2F4C86", "#7A2B2B", "#35603F", "#8A5A1E", "#5C3A78", "#1F6470", "#93432A", "#3D4F8F"], TALL = [88, 96, 82, 92, 86, 98, 84, 94, 90];
function spine(n){ return SPINES[(n * 5 + (n >> 2)) % 8]; }
function per(){ return window.innerWidth < 560 ? 6 : 8; }
function shelf(list, f, cls){
  var p = per(), o = list.map(function(n){ var x = f(n); return '<button type="button" class="wh-bk' + (x.cls || "") + '"' + x.attrs + ' style="--c:' + spine(n) + ";--h:" + TALL[(n * 4) % 9] + "%" + (x.style || "") + '"><span>' + n + "</span></button>"; });
  for (var i = list.length; i % p; i++) o.push('<i class="wh-bk dim" aria-hidden="true" style="--c:' + SPINES[(i * 3) % 8] + ";--h:" + TALL[(i * 7) % 9] + '%"><span></span></i>');
  return '<div class="wh-shelf' + (list.length <= p ? " one" : "") + (cls || "") + '" style="--per:' + p + '">' + o.join("") + "</div>";
}
// The book that was picked, open at its verse numbers.
function nums(ch, list, f){ return '<div class="wh-open" style="--bk:' + spine(ch) + '"><h3>' + esc(T("bookCh", { n: ch })) + '</h3><div class="wh-nums">' + list.map(function(n){ var x = f(n); return '<button type="button" data-n="' + n + '" aria-label="' + esc(T("vN", { n: n })) + '"' + x + ">" + n + "</button>"; }).join("") + "</div></div>"; }
var ROUGH = (function(){ var d = ""; for (var i = 0; i < 36; i++){ var a = i * Math.PI / 18, r = i % 2 ? 50 : 58; d += (i ? "L" : "M") + (60 + r * Math.cos(a)).toFixed(1) + " " + (60 + r * Math.sin(a)).toFixed(1); } return d + "Z"; })();
function seal(){ return '<div class="wh-seal" aria-hidden="true"><svg viewBox="0 0 120 120"><path d="' + ROUGH + '" fill="#B3202C" stroke="#0A0D16" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="60" r="42" fill="#D22F3A" stroke="#7E121B" stroke-width="3"/><path d="M26 48a36 36 0 0 1 40-24" stroke="#FF9AA0" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/></svg><b>' + esc(T("seal")).replace("|", "<br>") + "</b></div>"; }
// What was picked, and the right place beside it. No red, no cross.
function picks(mine, k, gain){ return '<div class="wh-pick">' + (mine ? '<span class="mine">' + esc(T("picked")) + "<b>" + esc(mine) + '</b></span><i aria-hidden="true">→</i>' : "") + '<span class="it">' + esc(T("isHere")) + "<b>" + k + "</b></span>" + (!gain ? "" : '<strong class="wh-gain">' + esc(X.T("gain", { n: gain })) + "</strong>") + "</div>"; }
// One's own verses of a round, one a line: [{ k, ok, say, more }]
function rows(l){ return '<ul class="wh-list">' + l.map(function(x){ return '<li class="' + (x.ok ? "ok" : "no") + '"><b>' + x.k + "</b><span>" + (x.ok ? ic("check") : "") + esc(x.say) + "</span>" + (x.more ? "<small>" + esc(x.more) + "</small>" : "") + "</li>"; }).join("") + "</ul>"; }
// 5 를, 7 을: the object marker after a number as it is read
function eul(s){ s = String(s).slice(-1); return (/[가-힣]/.test(s) ? (s.charCodeAt(0) - 44032) % 28 : "013678".indexOf(s) >= 0) ? "을" : "를"; }

/* The opening and the ending: the lamp goes up in the library, everybody who is there comes to the book. A few seconds, once a
   round; alone a press ends it. o: { title: [first line, second line], sub, crew: [player], till: ms from now, count, then } */
var filmT = 0;
function film(o){
  clearInterval(filmT);
  var end = Date.now() + o.till, still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, was = -1;
  draw("count", '<div class="wh-film' + (o.sub ? " is-end" : "") + '" id="whFilm"><h2>' + esc(o.title[0]) + (o.title[1] ? " <em>" + esc(o.title[1]) + "</em>" : "") + "</h2>" + (o.sub ? '<p class="wh-film-sub">' + esc(o.sub) + "</p>" : '<b class="wh-film-n" id="whFilmN" aria-hidden="true"></b>') +
    '<div class="wh-crew' + (o.crew.length < 4 ? " few" : o.crew.length > 10 ? " many" : "") + '" style="--n:' + (o.crew.length > 6 ? Math.ceil(o.crew.length / 2) : o.crew.length) + '">' + o.crew.map(function(p, i){ return '<span style="--i:' + i + '">' + avatarHTML(p) + "<b>" + esc(p.name || "") + "</b></span>"; }).join("") + "</div></div>");
  var over = function(){ clearInterval(filmT); filmT = 0; o.then(); }, tick = function(){
    if (!$("whFilm")){ clearInterval(filmT); filmT = 0; return; }
    var left = end - Date.now(), n = Math.ceil(left / 800); if (left <= 0) return over();
    if ($("whFilmN") && n <= 3 && n !== was){ was = n; $("whFilmN").textContent = n; if (!still){ $("whFilmN").classList.remove("pop"); void $("whFilmN").offsetWidth; $("whFilmN").classList.add("pop"); } sfx("count"); }
  };
  filmT = setInterval(tick, 50); tick();
  if (o.skip) $("whFilm").onclick = over;
}
function me(){ var i = RRG.identity ? RRG.identity() : null; return i || { name: "", avatarId: "" }; }
function nameLines(){ var s = RRG.t("where.title"), at = ko() ? s.lastIndexOf(" ") : s.indexOf(" ", s.indexOf(" ") + 1); return [s.slice(0, at), s.slice(at + 1)]; }
// Signed in, and the account hasn't said yet what it knows: no numbers until then, or what is earned would read as nothing for a moment.
function late(){ if (!P.who() && !RRG._authResolved && RRG.bootOwner && RRG.bootOwner() !== "guest") return true; /* nobody knows yet whether there is an account: say nothing that must be taken back */
  return !!P.who() && !(RRG.user && RRG._statsOf === RRG.user.uid && RRG.achievements); }
function mapHTML(fresh){
  var st = P.store(), n = {}, all = 0, sum = 0, lit = {};
  P.known(st).forEach(function(k){ n[chOf(k)] = (n[chOf(k)] || 0) + 1; all++; });
  (fresh || []).forEach(function(k){ lit[chOf(k)] = 1; });
  var tiles = shelf(chapters(), function(c){ var t = count(c), k = Math.min(t, n[c] || 0); sum += t;
    return { cls: " wh-ch" + (k ? " has" : "") + (k === t ? " all" : "") + (lit[c] ? " lit" : ""), attrs: ' data-ch="' + c + '" aria-label="' + esc(T("mapCh", { c: c, n: k, t: t })) + '"', style: ";--fill:" + Math.round(100 * k / t) + "%" }; }, " small");
  return '<section class="panel wh-map"><h2>' + esc(T("mapH")) + '</h2><p class="wh-count">' + esc(all ? T("mapN", { n: all, t: sum }) : late() ? "\u00a0" : T("mapNone")) + '</p>' + tiles +
    (P.who() ? "" : '<p class="note">' + esc(T("guest")) + "</p>") + "</section>";
}
// The achievements of this page and how far along they are: gold is known for good, pale is found once and wants another day.
function aimsHTML(){
  var wait = late(), st = P.store(), p = P.progress(st), got = RRG.achievements || {}, city = p.city || { c: (wh.set || {}).c1 || 1, n: 0, once: 0, t: count((wh.set || {}).c1 || 1) };
  return '<section class="panel wh-aims"' + (wait ? ' aria-busy="true"' : "") + "><h2>" + esc(RRG.t("ach.title")) + "</h2><ul>" + [["wh_place", p.place, T("aimPlace", p.place)], ["wh_land", p.land, T("aimLand", p.land)], ["wh_city", city, T("aimCity", city)], ["wh_all", p.all, T("aimAll", p.all)], ["wh_fast", p.fast, T("aimFast", p.fast)], ["wh_up", p.up, T("aimUp", p.up)]].map(function(x){
    var id = x[0], a = x[1], on = !!got[id], pc = function(n){ return Math.min(100, Math.round(100 * n / a.t)); };
    return '<li class="wh-aim' + (on ? " got" : "") + '">' + RRG.badge(id) + "<div><b>" + esc(RRG.t("ach." + id + ".name")) + "</b><span>" + esc(RRG.t("ach." + id + ".howto")) + "</span>" +
      (on ? '<em><span class="tp-ic tp-ic-check" aria-hidden="true"></span> ' + esc(RRG.t("ach.earned")) + "</em>"
        : '<i style="--sure:' + pc(a.n) + "%;--once:" + pc(a.n + a.once) + '%"></i><em>' + esc(wait ? "\u00a0" : x[2] + (a.once ? T("aimOnce", { n: a.once }) : "")) + "</em>") + "</div></li>"; }).join("") + "</ul></section>";
}
function wireMap(){ [].forEach.call($("stageMain").querySelectorAll("[data-ch]"), function(b){ b.onclick = function(){
  var c = +b.getAttribute("data-ch"); wh.set = { c1: c, v1: 1, c2: c, v2: count(c) }; wh.touched = true; saveSet(); sfx("tap");
  if (wh.view === "start" && wh.step !== "mode"){ if (wh.api) wh.api.refresh(); say(); } else { wh.step = "solo"; start(); } }; }); }
// What there is to find, in words that stay true: with one chapter chosen, or the easy way, only the number is asked.
function told(){
  var on = wh.set || {}, one = on.c1 === on.c2;
  if ($("whWayD")) $("whWayD").textContent = X.T(way() + "D", { n: TPPoints.TOP });
  if ($("whLvD")) $("whLvD").textContent = T(one && wh.lv === "medium" ? "oneD" : wh.lv + "D");
  if ($("whLead")) $("whLead").textContent = T(one || wh.lv === "easy" ? "oneLead" : "lead");
}
function say(){ told(); var on = wh.set; [].forEach.call($("stageMain").querySelectorAll("[data-ch]"), function(b){ var c = +b.getAttribute("data-ch"); b.classList.toggle("in", c >= on.c1 && c <= on.c2); }); }
/* The games' own way in, one question at a time: alone or with friends, then the verses. */
var MC = ['<svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="7.5" r="3.6"/><path d="M4.5 20.5c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7"/></svg>', '<svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.6 2.9-6.2 6.5-6.2s6.5 2.6 6.5 6.2"/><circle cx="16.5" cy="7" r="2.7"/><path d="M15.2 13.3c.4-.1.9-.1 1.3-.1 3 0 5.5 2.2 5.5 5.3"/></svg>'];
function start(step){
  if (wh.room){ forget(); return wh.room(); }
  if (wh.busy || !wh.chs) return draw("load", '<p class="note u-center wh-wait" role="status">' + esc(wh.busy || T("loading")) + "</p>");
  forget(); if (typeof step === "string") wh.step = step; step = wh.step;
  if (!goodSet(wh.set)) wh.set = firstSet();
  var due = P.due(P.store(), today()).filter(function(k){ return wh.text[k]; }), back = '<button type="button" class="change-step" id="whBackStep">' + esc(RRG.t("common.back")) + "</button>";
  document.body.setAttribute("data-step", step);
  if (step === "mode"){
    draw("start", '<div class="panel" id="modePanel"><h2 class="px-h">' + esc(RRG.t("sd.modeH")) + '</h2><p class="how-many">' + TPSeat.manyHTML("where") + '</p><div class="mode-choices"><button type="button" class="mode-choice" id="modeSoloBtn">' + MC[0] + "<span>" + esc(RRG.t("sd.modeSolo")) + "</span></button>" +
      (window.TPStudy ? '<button type="button" class="mode-choice" id="modeMultiBtn">' + MC[1] + "<span>" + esc(RRG.t("sd.modeMulti")) + '</span></button>' : "") + "</div>" +
      (due.length ? '<div class="wh-due"><span>' + esc(T("due", { n: due.length })) + '</span><button type="button" class="primary" id="whDue">' + esc(T("dueGo", { n: due.length })) + "</button></div>" : "") +
      '<button type="button" class="hb-open" data-handbook="where"><span class="tp-ic tp-ic-help" aria-hidden="true"></span><span>' + esc(RRG.t("hb.how")) + "</span></button></div>" + mapHTML() + aimsHTML());
    $("modeSoloBtn").onclick = function(){ sfx("tap"); start("solo"); };
    if ($("modeMultiBtn")) $("modeMultiBtn").onclick = function(){ sfx("tap"); start("multi"); };
    if ($("whDue")) $("whDue").onclick = function(){ begin(due, true); };
    return wireMap();
  }
  if (step === "multi"){
    draw("start", '<div class="panel" id="setupPanel" data-glide="body">' + back + '<h2 class="px-h">' + esc(RRG.t("sd.modeMulti")) + '</h2><p class="how-many">' + TPSeat.manyHTML("where") + '</p><form class="join-first" id="whJoin" novalidate><label for="whCode" class="setup-ask">' + esc(RRG.t("sd.joinH")) + '</label><div class="join-row"><input type="text" id="whCode" maxlength="6" placeholder="ABC234" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="submit">' + esc(RRG.t("sd.joinWithCode")) + '</button></div><p class="note" id="whStatus" role="alert">' + esc(wh.told || "") + '</p></form><p class="setup-ask">' + esc(T("orMake")) + "</p>" +
      setHTML() + '<div class="btn-row setup-go"><button type="button" class="primary" id="whMake">' + esc(T("make")) + "</button></div></div>");
    $("whJoin").onsubmit = function(ev){ ev.preventDefault(); TPStudy.join($("whCode").value); };
    $("whMake").onclick = function(){ TPStudy.create(); };
  } else {
    draw("start", '<div class="panel" id="setupPanel" data-glide="body">' + back + '<h2 class="px-h">' + esc(T("chooseH")) + '</h2><p class="wh-lead" id="whLead">' + esc(T("lead")) + "</p>" + (wh.bots ? wh.bots.html() : "") + setHTML() +
      '<div class="btn-row setup-go"><button type="button" class="primary arc-btn arc-start" id="whGo">' + esc(T("start")) + "</button></div></div>" + mapHTML());
    $("whGo").onclick = function(){ if (!(wh.bots && wh.bots.go())) begin(pool(wh.set)); }; if (wh.bots) wh.bots.wire(); wireMap();
  }
  $("whBackStep").onclick = function(){ sfx("tap"); wh.told = ""; start("mode"); };
  wireSet(); say();
}
// The settings, with the controls the games have: what to draw from, how hard, how many, which Bible.
function seg(id, items, on){ return '<div class="tp-seg wide" role="group" aria-labelledby="' + id + 'L" id="' + id + '">' + items.map(function(x){ return '<button type="button" data-v="' + x[0] + '" class="' + (String(x[0]) === String(on) ? "active" : "") + '" aria-pressed="' + (String(x[0]) === String(on)) + '">' + esc(x[1]) + "</button>"; }).join("") + "</div>"; }
// How it is played: alone it begins calm, in a room with points. Each keeps its own.
var WAYS = ["pts", "calm"];
function way(){ return wh.room || wh.step === "multi" ? wh.rway : wh.way; }
function lab(id, k){ return '<span class="wh-lab" id="' + id + 'L">' + esc(T(k)) + "</span>"; }
function setHTML(){
  return '<div class="wh-set"><span class="wh-lab" id="whWayL">' + esc(X.T("way")) + "</span>" + seg("whWay", WAYS.map(function(w){ return [w, X.T(w)]; }), way()) + '<p class="note" id="whWayD"></p>' + lab("whVp", "pass") + '<div class="vp" id="whVp"></div>' +
    lab("whLv", "hard") + seg("whLv", LEVELS.map(function(l){ return [l, T(l)]; }), wh.lv) + '<p class="note" id="whLvD"></p>' +
    '<div class="wh-two"><div>' + lab("whN", "many") + seg("whN", MANY.map(function(n){ return [n, n]; }), wh.n) + "</div><div>" +
    lab("whVer", "ver") + seg("whVer", VERS.map(function(v){ return [v, R.verName(v)]; }), wh.tr) + "</div></div></div>";
}
function wireSet(){
  wh.api = RRG.versePicker({ host: $("whVp"), chapters: chapters, verses: function(ch){ var o = []; for (var i = 1; i <= count(ch); i++) o.push(i); return o; },
    get: function(){ return wh.set; }, set: function(r){ wh.set = { c1: r.c1, v1: r.v1, c2: r.c2, v2: r.v2 }; wh.touched = true; saveSet(); say(); },
    words: function(){ return pool(wh.set).reduce(function(n, k){ return n + P.words(wh.text[k]).length; }, 0); } });
  wh.api.refresh(); told();
  var on = function(id, f){ if ($(id)) $(id).onclick = function(ev){ var b = ev.target.closest("button[data-v]"); if (!b || b.classList.contains("active")) return;
    [].forEach.call($(id).children, function(x){ x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", String(x === b)); }); wh.touched = true; f(b.getAttribute("data-v")); }; };
  on("whWay", function(v){ if (wh.room || wh.step === "multi") wh.rway = v; else wh.way = v; told(); saveSet(); });
  on("whLv", function(v){ wh.lv = v; told(); saveSet(); });
  on("whN", function(v){ wh.n = +v; saveSet(); });
  on("whVer", function(v){ version(v, true); });
}
function version(tr, theirs){
  if (theirs) wh.touched = true;
  return load(tr).then(function(){ wh.tr = tr; if (theirs) saveSet(); if (wh.view === "round") return;
    if (theirs && !wh.room && wh.view === "start" && $("whVer") && wh.api){ wh.api.refresh(); return say(); }   // only the count of words speaks of the version: the other choices stay as they stand
    start(); }, fail);
}
function saveSet(){ if (wh.share && wh.share()) return; if (wh.mem) wh.mem.save(); }
function fail(){
  draw("fail", '<div class="panel wh-fail" id="setupPanel"><p>' + esc(T("loadFail")) + '</p><div class="btn-row"><button type="button" class="primary" id="whRetry">' + esc(T("retry")) + "</button></div></div>");
  $("whRetry").onclick = function(){ draw("load", '<p class="note u-center wh-wait" role="status">' + esc(T("loading")) + "</p>"); version(wh.tr); };
}

// ── A round ──
function begin(keys, ripe){
  var picked = P.round(keys, P.store(), today(), function(k){ return wh.text[k]; }, byHeart(), Math.random, wh.n);
  if (!picked.length) return;
  var ask = {}; keys.concat(picked).forEach(function(k){ ask[chOf(k)] = 1; });
  // verses that came back stand in any chapter: with only one or two of them, some neighbours stand beside the right one
  if (ripe) picked.forEach(function(k){ [-2, -1, 1, 2].forEach(function(d){ if (count(chOf(k) + d)) ask[chOf(k) + d] = 1; }); });
  wh.r = { id: Date.now(), who: P.who(), day: today(), tr: wh.tr, lv: wh.lv, keys: picked, chs: Object.keys(ask).map(Number).sort(function(a, b){ return a - b; }), q: picked.map(item), at: 0, res: {}, ripe: !!ripe };
  if (!ripe && wh.way === "pts"){ var s = wh.set; wh.r.pts = { key: [s.c1, s.v1, s.c2, s.v2].join("-") + "_" + wh.n + "_" + wh.lv, sums: [], ms: 0, row: 0, big: pool(s).length >= P.UP_FROM, id: [s.c1, s.v1, s.c2, s.v2].join("-") }; X.listen(); }
  sfx("confirm"); keep();
  film({ title: nameLines(), crew: [me()], till: OPEN_MS, skip: true, then: ask1 });
}
function item(k){ var a = { k: k }; if (wh.lv === "tough"){ var p = P.part(k, Object.keys(wh.text), function(x){ return wh.text[x]; }, Math.random, wh.tr === "korean"); a.say1 = p.say; a.run = p.run; } return a; }
function keep(){ try { sessionStorage.setItem(WHERE_KEEP, JSON.stringify(wh.r)); } catch(e){} }
function forget(){ wh.r = null; if (X) X.gone(); try { sessionStorage.removeItem(WHERE_KEEP); } catch(e){} }
// Where else the shown words stand: the whole verse word for word, or, the hard way, the few words of it.
function twins(a){ return Object.keys(wh.text).filter(function(x){ return x !== a.k && (a.run ? P.holds(wh.text[x], a.run) : P.same(wh.text[x], wh.text[a.k])); }).sort(P.order); }
function given(r){ return r.lv === "easy" || r.chs.length === 1; }
// The numbers that are right at this step.
function goals(){
  var r = wh.r, a = r.q[r.at], same = [a.k].concat(twins(a));
  if (a.step === "c") return same.map(chOf).filter(function(c, i, l){ return l.indexOf(c) === i && r.chs.indexOf(c) >= 0; });
  return same.filter(function(k){ return chOf(k) === a.ch; }).map(vOf);
}
function verses(ch){ var o = []; for (var i = 1; i <= count(ch); i++) o.push(i); return o; }
function track(){ var r = wh.r, p = r.pts; if (p) X.rail($("whRail"), { me: me(), sum: p.sums[p.sums.length - 1] || 0, best: X.best(p.key), i: p.sums.length, n: r.keys.length }); }
function ask1(){
  var r = wh.r, a = r.q[r.at];
  if (!a.step){ a.miss = 0; a.near = []; if (given(r)){ a.step = "v"; a.ch = chOf(a.k); a.open = verses(a.ch); } else { a.step = "c"; a.open = r.chs.slice(); } }
  wh.asked = Date.now(); if (!$("whBoard")) board();
  if (r.pts && a.step !== "f" && !a.born) a.born = Date.now();
  paint();
  if (r.pts){ track();
    if (a.step !== "f") X.lamp($("whLamp"), { gone: Date.now() - a.born, read: TPPoints.read(a.k, TPPoints.tag(r.tr), r.lv), win: TPPoints.win(r.lv), out: function(){ if (wh.r === r && r.q[r.at] === a && a.step !== "f") settle(a, false, ""); } }); else X.gone(); }
}
/* With points: one pick, or the candle is out, and the book opens. pick: "" none, "-" not sure */
function settle(a, ok, pick){
  var r = wh.r, ms = Date.now() - a.born, p = r.pts, part = !ok && !given(r) && /:/.test(pick), base = ok ? TPPoints.worth(ms, TPPoints.read(a.k, TPPoints.tag(r.tr), r.lv), TPPoints.win(r.lv)) : part ? TPPoints.PART : 0;
  X.gone(); if (wh.lift){ clearTimeout(wh.lift); wh.lift = 0; }
  p.row = ok ? p.row + 1 : 0; var more = ok ? Math.min(TPPoints.RUN_MAX, TPPoints.RUN * (p.row - 1)) : 0, was = p.sums[p.sums.length - 1] || 0;
  p.sums.push(was + base + more); p.ms += ms; a.step = "f"; a.t = Date.now(); a.slip = !ok; a.first = ok ? "" : /^\d+$/.test(pick) ? T("chN", { n: pick }) : /:/.test(pick) ? pick : ""; a.gain = base + more; a.row = p.row; a.part = part;
  r.res[a.k] = { ok: ok, right: ok, pick: a.first, gain: a.gain };
  P.answer(a.k, ok, today(), given(r), r.lv === "tough"); if (ok && base >= P.FAST_AT && !given(r)) P.note(["f " + a.k], today());
  if (ok){ sfx("correct", { step: 2 + (r.at % 3) }); setTimeout(function(){ sfx("stSeal"); }, 260); } else sfx("stPage");
  paint(); track();
  window.scrollTo(0, 0); var b = $("whBtn"); if (b) b.focus({ preventScroll: true });
}
function board(){
  draw("round", '<section class="panel wh-round" data-glide="off"><div class="wh-bar"><h2 id="whTitle" aria-live="polite"></h2><div class="wh-dots" id="whDots" role="img"></div><button type="button" class="wh-stop" id="whStop" aria-label="' + esc(T("stop")) + '">' + ic("x") + '</button></div>' + ((wh.r && wh.r.pts) || wh.railed ? '<div class="wh-rail" id="whRail"></div>' : "") +
    '<div class="wh-pages"><div class="wh-left"><div class="wh-lamp" id="whLamp" hidden></div><p class="wh-verse" id="whVerse" lang="' + (wh.tr === "korean" ? "ko" : "en") + '"></p>' +
    '<div class="wh-say"><div class="wh-words" id="whSay" role="status"></div><div class="wh-btns" id="whBtns"><button type="button" id="whBtn"></button></div></div></div>' +
    '<div class="wh-right"><div class="wh-board" id="whBoard"></div></div></div></section>');
  $("whStop").onclick = function(){ sfx("tap"); start("solo"); };
  $("whBtn").onclick = function(){ var a = wh.r.q[wh.r.at]; if (a.step === "f"){ if (Date.now() - (a.t || 0) > 350) next(); } else if (Date.now() - wh.asked > 600){ if (wh.r.pts) settle(a, false, "-"); else help(); } };      // "Next" has just stood where "Hint" stands now: a second press on it asks for nothing
  $("whBoard").addEventListener("click", function(ev){ var b = ev.target.closest("button[data-n]"); if (b && !b.disabled && !wh.lift) tap(+b.getAttribute("data-n"), b); });
  $("whBoard").addEventListener("keydown", arrows);
}
// Arrow keys go over the numbers that are still lit, up and down by rows.
function arrows(ev){
  var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key], on = document.activeElement;
  if (!d || !on || !on.hasAttribute("data-n")) return;
  var l = [].filter.call($("whBoard").querySelectorAll("button[data-n]"), function(b){ return !b.disabled; }), i = l.indexOf(on), go = null;
  ev.preventDefault();
  if (d[0]) go = l[i + d[0]];
  else { var a = on.getBoundingClientRect(), best = 1e9; l.forEach(function(b){ var r = b.getBoundingClientRect(), dy = (r.top - a.top) * d[1]; if (dy < 4) return; var far = dy * 10 + Math.abs(r.left - a.left); if (far < best){ best = far; go = b; } }); }
  if (go) go.focus();
}
function verseSize(s, tr){ var n = String(s).length * (tr === "korean" ? 1.75 : 1); return n < 110 ? "s" : n < 200 ? "m" : n < 290 ? "l" : "xl"; }
function paint(){
  var r = wh.r, a = r.q[r.at], found = a.step === "f", txt = !found && a.say1 || wh.text[a.k], g = found ? [] : goals();
  document.body.classList.toggle("wh-found", found);
  document.body.classList.toggle("wh-ok", found && !a.slip);
  // how far
  $("whDots").innerHTML = r.keys.map(function(k){ var x = r.res[k], now = k === a.k; return '<i class="' + (x ? (x.ok ? "ok" : "back") : "") + (now ? " now" : "") + '"></i>'; }).join("");
  $("whDots").setAttribute("aria-label", a.again ? T("progAg") : T("prog", { n: r.keys.indexOf(a.k) + 1, t: r.keys.length }));
  var v = $("whVerse"), key = a.k + "|" + (a.again ? 1 : 0) + (a.say1 && found ? "f" : "");
  if (v.getAttribute("data-k") !== key){ var nv = v.cloneNode(false); nv.setAttribute("data-k", key); nv.className = "wh-verse is-" + verseSize(txt, r.tr); nv.innerHTML = '<span>' + esc(txt) + "</span>"; v.replaceWith(nv); }
  var words = sayOf(a, found, g); title(words.big); $("whSay").innerHTML = words.html;
  var btn = $("whBtn"); btn.className = found ? "primary" : "wh-hint"; btn.textContent = found ? T(r.at >= r.q.length - 1 ? "finish" : "next") : r.pts ? T("unsure") : T(a.hint ? "show" : "hint"); btn.hidden = !found && !!a.shown;
  var bd = $("whBoard"), sig = a.k + a.step + (a.ch || "") + (a.again ? 1 : 0), fresh = bd._sig !== sig; bd._sig = sig;
  if (found){ if (fresh || !$("whRead")){ bd.className = "wh-board is-read"; read(bd, a.k); } }
  else {
    var was = document.activeElement && document.activeElement.getAttribute("data-n"), out = function(n){ return a.open.indexOf(n) < 0 ? " disabled" : ""; }, glow = function(n){ return a.shown && g.indexOf(n) >= 0 ? " glow" : ""; };
    choose(bd, a.step, a.step === "c" ? r.chs : verses(a.ch), a.ch, function(n){ return { cls: glow(n), attrs: out(n) }; }, fresh);
    if (was){ var f = bd.querySelector('button[data-n="' + was + '"]:not(:disabled)') || bd.querySelector("button:not(:disabled)"); if (f) f.focus({ preventScroll: true }); }
  }
  keep();
}
function title(words){ var h = $("whTitle"); if (h.textContent !== words) h.textContent = words; }
// The shelf, or the open book with its numbers. f(n): { cls, attrs } of one of them.
function choose(bd, step, list, ch, f, fresh){
  bd.className = "wh-board" + (fresh ? " fresh" : ""); bd.setAttribute("role", "group"); bd.setAttribute("aria-label", step === "c" ? T("whichC") : T("whichV", { c: ch }));
  bd.innerHTML = step === "c" ? shelf(list, function(n){ var x = f(n); return { cls: x.cls, attrs: ' data-n="' + n + '" aria-label="' + esc(T("chN", { n: n })) + '"' + x.attrs }; }) : nums(ch, list, function(n){ var x = f(n); return (x.cls ? ' class="' + x.cls.trim() + '"' : "") + x.attrs; });
}
// The right book slides out and lights up, then it lies open.
function lift(n, then){
  var b = $("whBoard").querySelector('.wh-bk[data-n="' + n + '"]');
  if (!b || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return then();
  b.classList.add("on"); clearTimeout(wh.lift); wh.lift = setTimeout(function(){ wh.lift = 0; if ($("whBoard")) then(); }, LIFT_MS);
}
function sayOf(a, found, g){
  var r = wh.r, big = "", small = "", ask = (a.again ? T("again") + " " : "") + (a.step === "c" ? T("whichC") : T(given(r) ? "onlyC" : "whichV", { c: a.ch }));
  if (found){
    var tw = twins(a), ok = !a.again && !a.slip;
    big = T(a.again ? "yesAg" : ok ? "yes" : "here");
    small = tw.length ? T("same", { r: tw.join(", ") }) : T("under", { h: whHead(chOf(a.k), vOf(a.k), ko()) });
    return { big: big, html: '<div class="wh-res">' + (ok ? seal() : "") + "<div>" + picks(a.again ? "" : a.first, a.k, r.pts ? a.gain : undefined) + "<span>" + esc(small) + "</span>" + (r.pts ? (a.part ? "<span>" + esc(X.T("part")) + "</span>" : a.row > 1 ? "<span>" + esc(X.T("row", { n: a.row })) + "</span>" : "") : "") + (a.slip && !a.again ? "<span>" + esc(T("back1")) + "</span>" : "") + "</div></div>" };
  } else if (a.say){
    var s = a.say, c = s.c;
    if (s.near) big = T("near", { r: s.near });
    else if (s.hint) big = s.step === "c" ? T("hintC", { h: whHead(chOf(a.k), vOf(a.k), ko()) }) : T(vOf(a.k) > 1 ? "hintV" : "hintV1");
    else if (s.step === "c"){ big = T(s.later ? "laterC" : "earlierC", { n: s.n }); small = T("chIs", { n: s.n, h: whHeads(s.n, ko()).join(" · ") }); }
    else { big = T(s.later ? "laterV" : "earlierV", { n: s.n }); small = T("vIs", { n: s.n, w: short(wh.text[a.ch + ":" + s.n], 90) }); }
    if (s.hint && s.step === "v" && vOf(a.k) > 1) small = "“" + short(wh.text[chOf(a.k) + ":" + (vOf(a.k) - 1)], 110) + "”";
    if (a.shown) small = T("glow");
  }
  return { big: ask, html: big ? "<b>" + esc(big) + "</b>" + (small ? "<span>" + esc(small) + "</span>" : "") : "" };      // the question stays as it is, so nothing moves under the finger
}
/* Found: the book opens at that page. The verse in its place, two before it (one on a phone, so that it stands on the screen at once) and two after, over the edge of a chapter too, and
   as many more as somebody wants to read. The owner, 27 Dec 2026: "when revealing the answer, show the verse and verses around
   it to help the user get context". Nothing is cut short, and it stays until Next is pressed. */
function read(bd, k){
  var all = Object.keys(wh.text).sort(P.order), i = all.indexOf(k), from = Math.max(0, i - (per() < 8 ? 1 : AROUND)), to = Math.min(all.length - 1, i + AROUND);
  var verse = function(x, first){
    var c = chOf(x), v = vOf(x), h = (ko() ? HEADINGS_KO : HEADINGS)[c][v], o = "";
    if (first || v === 1) o += '<h3>' + esc(T("bookCh", { n: c })) + "</h3>";
    if (h) o += '<h4 lang="' + (ko() ? "ko" : "en") + '">' + esc(h) + "</h4>";
    return o + '<p' + (x === k ? ' class="me" aria-label="' + esc(T("asked")) + '"' : "") + '><sup>' + v + "</sup><span>" + esc(wh.text[x]) + "</span></p>";
  };
  var body = function(){ var o = ""; for (var j = from; j <= to; j++) o += verse(all[j], j === from); return o; };
  bd.innerHTML = '<button type="button" class="wh-on" id="whBefore">' + ic("left") + esc(T("before")) + '</button><div class="wh-read" id="whRead" lang="' + (wh.tr === "korean" ? "ko" : "en") + '">' + body() + '</div><button type="button" class="wh-on" id="whAfter">' + ic("right") + esc(T("after")) + "</button>";
  var ends = function(){ $("whBefore").hidden = from === 0; $("whAfter").hidden = to === all.length - 1; }; ends();
  // What they were reading stays under their eyes. Where the page ends too soon for that, it gets the missing room at its foot, and gives it back as verses come below.
  var room = function(){ return bd.querySelector(".wh-room"); }, tall = function(){ return document.documentElement.scrollHeight; };
  $("whBefore").onclick = function(){
    var at = function(){ return $("whRead").querySelector(".me").getBoundingClientRect().top; }, was = at(), r = room(), off;
    from = Math.max(0, from - MORE); sfx("flick"); $("whRead").innerHTML = body(); ends(); if (r) r.style.height = "0px"; window.scrollBy(0, at() - was);
    if ((off = at() - was) > 0){ if (!r){ r = document.createElement("i"); r.className = "wh-room"; r.setAttribute("aria-hidden", "true"); bd.appendChild(r); } r.style.height = Math.ceil(off) + "px"; window.scrollBy(0, at() - was); }
  };
  $("whAfter").onclick = function(){ var h = tall(), r = room(); to = Math.min(all.length - 1, to + MORE); sfx("flick"); $("whRead").innerHTML = body(); ends(); if (r) r.style.height = Math.max(0, r.offsetHeight - Math.max(0, tall() - h)) + "px"; };
}
// The first miss or hint on a verse: it comes back tomorrow, also when the page is closed right now.
function slip(a){ if (a.again || a.slip) return; a.slip = true; P.answer(a.k, false, today(), false, wh.r.lv === "tough"); }
function tap(n){
  var r = wh.r, a = r.q[r.at], g = goals();
  if (g.indexOf(n) >= 0){
    a.say = null;
    if (a.step === "c"){ a.ch = n; a.step = "v"; a.open = verses(n); a.miss2 = 0; a.shown = false; a.hint = 0; sfx("stPage"); return lift(n, paint); }
    if (r.pts){ if (a.ch + ":" + n !== a.k) moveTo(a, a.ch + ":" + n); return settle(a, true, ""); }
    return got(a, n);
  }
  if (r.pts) return settle(a, false, a.step === "c" ? String(n) : a.ch + ":" + n);
  // nearly the same words where they tapped: say so, and count nothing
  var near = Object.keys(wh.text).filter(function(k){ return (a.step === "c" ? chOf(k) === n : chOf(k) === a.ch && vOf(k) === n) && P.like(wh.text[k], wh.text[a.k]) >= P.LIKE; }).sort(P.order);
  if (near.length && a.near.length < 3){
    a.near.push(n); a.open = a.open.filter(function(x){ return x !== n; }); a.say = { near: near.join(", ") }; sfx("tap");
    return paint();
  }
  slip(a); a.miss++; if (!a.first) a.first = a.step === "c" ? T("chN", { n: n }) : a.ch + ":" + n;
  var later = g.every(function(x){ return x > n; }) || (!g.every(function(x){ return x < n; }) && chOf(a.k) > n);
  a.open = whLeft(a.open, n, g); a.say = { step: a.step, n: n, later: later };
  a.wrong = (a.wrong || {}); a.wrong[a.step] = (a.wrong[a.step] || 0) + 1;
  if (a.wrong[a.step] >= 3){ a.shown = true; a.helped = true; }
  sfx("wrong"); paint();
}
function help(){
  var a = wh.r.q[wh.r.at], g = goals(); slip(a); sfx("tap");
  if (!a.hint){ a.hint = 1; a.open = whNarrow(a.open, g, Math.random); a.say = { hint: true, step: a.step }; }
  else { a.shown = true; a.helped = true; a.say = a.say || { hint: true, step: a.step }; }
  paint();
  if ($("whBtn").hidden){ var b = $("whBoard").querySelector(".glow"); if (b) b.focus({ preventScroll: true }); }
}
function moveTo(a, there){ var k = a.k; wh.r.keys = wh.r.keys.map(function(x){ return x === k ? there : x; }); a.k = there; }   // the same words, found where the player knows them
function got(a, n){
  var r = wh.r, k = a.k, there = a.ch + ":" + n;
  if (there !== k && !a.again){ moveTo(a, there); k = there; }
  a.step = "f"; a.t = Date.now();
  if (!a.again){
    var ok = !a.slip; r.res[k] = { ok: ok, right: !a.helped, pick: a.first || "" };
    if (ok) P.answer(k, true, today(), given(r), r.lv === "tough");
    else { var to = Math.min(r.at + 3, r.q.length); if (to > r.at + 1) r.q.splice(to, 0, { k: k, again: true, say1: a.say1, run: a.run }); }
  }
  sfx("correct", { step: a.again ? 1 : 2 + (r.at % 3) }); if (!a.again && !a.slip) setTimeout(function(){ sfx("stSeal"); }, 260);
  paint(); window.scrollTo(0, 0); var b = $("whBtn"); if (b) b.focus({ preventScroll: true });
}
function next(){ var r = wh.r; r.at++; if (r.at >= r.q.length) return done(); sfx("flick"); ask1(); window.scrollTo(0, 0); }
function done(quiet){
  var r = wh.r, first = r.keys.filter(function(k){ return r.res[k].ok; }), back = r.keys.length - first.length, right = r.keys.filter(function(k){ return r.res[k].right; }).length, t = r.keys.length;
  // shells.js asks for five words right at least; here a whole verse is right, so four of five found is far more than that (it said "Get 60% right" to them)
  if (!r.paid && window.TPShells){ r.paid = true; TPShells.round({ key: "where-" + r.id, pct: Math.round(100 * right / t), words: right * 5, verses: r.keys, people: [] }); }
  var p = r.pts, sum = p ? p.sums[p.sums.length - 1] || 0 : 0;
  if (p && !p.told){ X.gone(); p.told = X.keep(p.key, p.sums, p.ms, me()); var up = [], fair = !given(r);
    if (fair && t >= P.ALL_MIN && first.length === t) up.push("all"); if (fair && p.big && t >= 5 && p.told.won && p.told.half) up.push("up " + today() + " " + p.id); if (up.length) P.note(up, today()); }
  r.over = true; keep(); document.body.classList.remove("wh-found", "wh-ok");
  var big = p ? T("sumPts", { n: sum }) + " " + (first.length === t ? T("doneAll") : first.length ? T("doneN", { n: first.length, t: t }) : "") : first.length === t ? T("doneAll") : first.length ? T("doneN", { n: first.length, t: t }) : T("done0", { t: t });
  draw("done", '<section class="panel wh-done"><h2 class="wh-head">' + esc(big) + '</h2>' + (back ? '<p class="wh-sub">' + esc(T("tomN", { n: back })) + "</p>" : "") +
    (p ? X.card(p.told) : "") + '<p class="sh-line" data-shells-line role="status" hidden></p><h3 class="wh-lab">' + esc(T("yourList")) + "</h3>" +
    rows(r.keys.map(function(k){ var x = r.res[k]; return { k: k, ok: x.ok, say: x.ok ? T("rowOk") : x.pick ? T("rowPick", { r: x.pick, eul: eul(x.pick) }) : r.pts ? T("rowNo") : T("rowHint"), more: r.pts ? X.T("gain", { n: x.gain }) : "" }; })) +
    '<div class="btn-row setup-go" data-back-row><button type="button" class="primary arc-btn arc-start" id="whMore">' + esc(T("more")) + '</button><button type="button" id="whChoose">' + esc(T("choose")) + "</button></div></section>" + mapHTML(first) + aimsHTML());
  if (window.TPShells && TPShells.repaint) TPShells.repaint();
  wireMap();
  $("whMore").onclick = function(){ begin(pool(wh.set)); }; $("whChoose").onclick = function(){ sfx("tap"); start("solo"); };
  if (quiet) return;
  $("whMore").focus({ preventScroll: true });
  sfx(p && p.told.won ? "stBest" : first.length === t ? "milestone" : "finish");
}
// A round this tab still holds: the same player, the same day.
function held(){
  try { var r = JSON.parse(sessionStorage.getItem(WHERE_KEEP) || "null"); return r && r.q && r.q[r.at < r.q.length ? r.at : 0] && !r.over && r.who === P.who() && r.day === today() && VERS.indexOf(r.tr) >= 0 ? r : null; } catch(e){ return null; }
}

// ── The page ──
function boot(){
  R = window.TPReview;
  X = window.TPScore;
  if (!R || !P || !X || typeof RRG === "undefined") return;
  if (window.TPMusic){ var arrived = function(){ if (TPMusic.arrive(arrived)) came = true; if (wh.view) tunes(); }; arrived(); }
  wh.owner = P.who(); wh.tr = R.defaultTr();
  wh.mem = rrgSetupMemory("whereSetup", { canApply: function(){ return true; },
    read: function(){ return wh.set ? Object.assign({ tr: wh.tr, n: wh.n, lv: wh.lv, way: wh.way, rway: wh.rway }, wh.set) : null; },
    apply: function(v){
      if (wh.touched) return;
      wh.set = { c1: +v.c1, v1: +v.v1, c2: +v.c2, v2: +v.v2 };
      if (MANY.indexOf(+v.n) >= 0) wh.n = +v.n;
      if (LEVELS.indexOf(v.lv) >= 0) wh.lv = v.lv; if (WAYS.indexOf(v.way) >= 0) wh.way = v.way; if (WAYS.indexOf(v.rway) >= 0) wh.rway = v.rway;
      var tr = VERS.indexOf(v.tr) >= 0 ? v.tr : wh.tr;
      if (!wh.chs) wh.tr = tr; else if (wh.view === "start"){ if (tr !== wh.tr) version(tr); else start(); }
    } });
  var r = held(); if (r) wh.tr = r.tr;
  load(wh.tr).then(function(){ if (wh.room) wh.room(); else if (r){ wh.r = r; ask1(); } else start(); }, fail);
  // somebody else is here now, or the account's own numbers have come
  var sig = "";
  RRG.onChange(function(){
    var o = P.who(), now = JSON.stringify(P.store()) + Object.keys(RRG.achievements || {}).filter(function(id){ return /^wh_/.test(id); }) + late(), busy = document.querySelector(".wh-aims[aria-busy]");
    if (busy && !late()) busy.outerHTML = aimsHTML();
    if (RRG.user && now !== sig) P.award();      // found on another device, or before the account was there
    if (wh.room){ sig = now; wh.owner = o; return; }
    // signed in, and only now known: a round already begun goes on, and is theirs
    if (o && !wh.owner && wh.r && wh.view === "round"){ wh.owner = wh.r.who = o; sig = now; keep(); return; }
    if (o !== wh.owner){ wh.owner = o; wh.set = null; wh.touched = false; sig = now; if (wh.chs){ if (wh.mem) wh.mem.restore(); start(); } return; }
    if (now === sig) return; sig = now;
    if (wh.view === "start" && wh.step !== "multi" && !(wh.api && $("whVp") && $("whVp").querySelector('[aria-expanded="true"]'))) start();
  });
  document.addEventListener("tp-lang-change", function(){ if (wh.room) wh.room(true); else if (wh.view === "round"){ if ($("whBoard")){ $("whStop").setAttribute("aria-label", T("stop")); if ($("whRead")) $("whBoard")._sig = ""; track(); } paint(); } else if (wh.view === "done") done(true); else if (wh.view === "count" || wh.view === "load") return; else if (wh.view === "start"){ if (!wh.touched && !rrgPrefGet("whereSetup", null)) version(R.defaultTr()); else start(); } else if (wh.view === "fail") fail(); });
}
// What where-together.js draws with: the same book, the same settings, the same page around a verse.
window.TPWhere = { boot: boot, state: wh, words: S, kit: { $: $, T: T, esc: esc, ic: ic, sfx: sfx, ko: ko, today: today, chOf: chOf, vOf: vOf, count: count, verses: verses, pool: pool, goodSet: goodSet, firstSet: firstSet, draw: draw, board: board, arrows: arrows,
  size: verseSize, read: read, setHTML: setHTML, seg: seg, wireSet: wireSet, told: told, load: load, forget: forget, start: start, mapHTML: mapHTML, wireMap: wireMap, head: whHead, twins: twins, way: way, WAYS: WAYS, MANY: MANY, LEVELS: LEVELS, VERS: VERS,
  title: title, spine: spine, choose: choose, lift: lift, seal: seal, picks: picks, rows: rows, eul: eul, film: film, nameLines: nameLines } };
  // turned, folded open, another width: the shelf is set out again
  var wide = per(); window.addEventListener("resize", function(){ if (per() === wide) return; wide = per(); if (wh.room) return wh.room(true); if (wh.view === "round" && wh.r && !wh.lift){ $("whBoard")._sig = ""; paint(); } else if (wh.view === "start") start(); else if (wh.view === "done") done(true); });
})();
