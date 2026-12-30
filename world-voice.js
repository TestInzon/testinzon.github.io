/* world-voice.js · the recorded voices of 13 Overworld
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Anything that goes well with a recorded voice use eleven labs", and for the doors of Stamp's hall
   "13 pages! Well done". Short moments only: a hello, a last lap, a door that opens. Never a whole talk, never a verse.
   Whoever builds a talk or a moment uses this one call and nothing else:

     TPWorldVoice.ready("plum")          her recordings are fetched: call it when one comes near, so nothing is fetched while she speaks
     var w = TPWorldVoice.say("plum")    one of her hellos, never the one just heard. Answers { words: [en, ko], ms, heard }, or null
                                         when she has only just said hello: then she says nothing
     TPWorldVoice.say("race", "lastlap") a line by its name
     TPWorldVoice.words("hall", "all")   only the words, [en, ko]

   THE WORDS STAND ON THE SCREEN TOO, always: put w.words[ko ? 1 : 0] first in the bubble. heard is false when the voices are off
   (the switch Voices, sfx.js), before the first touch, or while somebody else speaks; the words are the same.
   One voice at a time: a hello waits for nobody and is left out while the announcer or a narrator speaks; a moment (race, hall) may
   wait up to a second for them, and cuts a hello short. Files: assets/sfx/vo-<en|ko>-<who>-<number>.mp3.
   Off in one step: ON = false, then everything is written and nothing is heard. */
(function(root){
"use strict";
var ON = true;
/* what is said: English, Korean, how long in ms (EN, KO), its name if it has one */
var LINES = {
  plum: [["Hello, dear.", "어서 와요.", 1170, 1070], ["There you are!", "왔군요!", 1170, 1350]],
  nilo: [["Morning! Mind the wet soil.", "안녕하세요! 흙이 젖었으니 조심하세요.", 2130, 3030], ["Ah! Good timing.", "마침 잘 오셨어요.", 1540, 1830]],
  gus: [["Ahoy!", "어서 타세요!", 910, 970], ["Fair winds today!", "오늘은 바람이 좋네요!", 1280, 1850]],
  bibi: [["Oh! These ears heard you coming.", "이 귀로 오시는 소리 다 들었어요.", 2560, 2700], ["Come and look at the water with me.", "같이 호수 좀 봐요.", 1610, 2110]],
  dottie: [["Hi! I was just writing something down.", "마침 뭘 좀 적고 있었어요.", 2550, 2120], ["I have something for you.", "알려 드릴 게 있어요.", 1350, 1440]],
  bean: [["Guess what!", "있잖아요!", 1010, 1100], ["I’m four and a half!", "저 네 살 반이에요!", 1470, 2510]],
  zuzu: [["Whoa! You made my frill go up!", "와, 깜짝 놀라서 목도리가 펴졌잖아요!", 2650, 3950], ["Fast or slow today?", "오늘은 빠르게요, 느리게요?", 1690, 2440]],
  barley: [["G’day! Mind the furrows.", "어서 오세요! 밭고랑 조심하세요.", 1910, 2450], ["Just in time for a break.", "마침 쉬려던 참이에요.", 1780, 1890]],
  rusty: [["Don’t shake hands, I’m all oil.", "악수는 다음에요. 손이 기름투성이라서요.", 2880, 4180], ["Hop off a minute!", "잠깐 쉬었다 가세요!", 1510, 1390]],
  bondi: [["Hi! The water’s lovely today.", "안녕하세요! 오늘 물이 참 좋아요.", 2520, 3020], ["Everything all right?", "별일 없으시죠?", 1050, 1070]],
  marnie: [["Mind the wind up here!", "위쪽은 바람이 세요!", 1600, 2090], ["I saw you coming from a long way off.", "멀리서 오시는 걸 다 봤어요.", 2870, 3270]],
  coco: [["Don’t step on my castle!", "제 모래성 밟으면 안 돼요!", 1770, 2270], ["Shh! I’m watching a crab.", "쉿! 게를 보고 있어요.", 2270, 2210]],
  coach: [["Hup, hup! Knees up!", "으쌰, 으쌰! 무릎 올리고!", 1620, 1970], ["Ready to move?", "자, 움직여 볼까요?", 1150, 1630]],
  postie: [["G’day!", "안녕하세요!", 720, 990], ["G’day, and welcome!", "어서 오세요, 반가워요!", 1700, 2030]],
  quokka: [["Talk to me!", "말 걸어 주세요!", 990, 1170, "hello"], ["Energised!", "기운 충전!", 1110, 1160, "energised"]],
  race: [["Last lap!", "마지막 바퀴!", 1060, 1230, "lastlap"], ["Boost!", "부스트!", 710, 750, "boost"], ["Sealed!", "인쳤어요!", 890, 930, "sealed"]],
  hall: [["The great doors are opening.", "큰 문이 열립니다.", 1760, 1450, "open"], ["13 pages! Well done!", "13장을 다 모았어요! 정말 잘했어요!", 3200, 3240, "all"]]
};
var MOMENT = { race: 1, hall: 1 }, AGAIN = 20000 /* the same one says hello again after so long */, WAIT = 1000, last = {}, when = {}, now = null, asked = 0;
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function clock(){ return root.performance ? performance.now() : Date.now(); }
function find(who, name){ var L = LINES[who] || []; for (var i = 0; i < L.length; i++) if (L[i][4] === name || i + 1 === name) return i; return -1; }
function file(who, i){ return "vo-" + (ko() ? "ko-" : "en-") + who + "-" + (i + 1); }
function on(){ return ON && !!root.TPSfx && TPSfx.voices(); }
/* it is said, or it waits a little for whoever is speaking, or it is left out */
function speak(who, i, till, mine){
  if (mine !== asked) return false;
  if (now && !MOMENT[now.who] && MOMENT[who]){ TPSfx.stopClip(now.clip); now = null; }
  else if (TPSfx.talking()){ if (MOMENT[who] && clock() < till) setTimeout(function(){ speak(who, i, till, mine); }, 60); return false; }
  var c = file(who, i); if (!TPSfx.clip(c, { gain: 1 })) return false; var me = now = { who: who, clip: c }; setTimeout(function(){ if (now === me) now = null; }, LINES[who][i][ko() ? 3 : 2] + 100); return true;
}
root.TPWorldVoice = {
  LINES: LINES,
  ready: function(who){ if (!on()) return; var L = LINES[who]; if (L) TPSfx.preloadClips(L.map(function(x, i){ return file(who, i); })); },
  words: function(who, name){ var x = (LINES[who] || [])[find(who, name)]; return x ? [x[0], x[1]] : null; },
  say: function(who, name){
    var L = LINES[who], t = clock(); if (!L) return null;
    var i = name === undefined ? (last[who] === undefined ? Math.floor(Math.random() * L.length) : (last[who] + 1) % L.length) : find(who, name); if (i < 0) return null;
    if (!MOMENT[who] && when[who] !== undefined && t - when[who] < AGAIN) return null;
    last[who] = i; when[who] = t; return { words: [L[i][0], L[i][1]], ms: L[i][ko() ? 3 : 2], heard: on() && speak(who, i, t + WAIT, ++asked) };
  }
};
})(typeof window !== "undefined" ? window : globalThis);
