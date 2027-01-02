/* world-settings.js · the Settings of 13 Universe: what the world looks like, sounds like and how it is played, in one window of its own, the bag's sister (world-screen.js: in: "set")
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "separate the Bag and a Settings page for the overworld". Until then Graphics, Sound, Change view, Who sees me, Go home and "Create an account" stood in the bag among what one carries.
   Nothing of it has gone, and each line does what it did; new are Controls, the two volumes and the way to the settings of the whole site.
     TPWorldSet({ host, X, l, lang, play, touch, view: { on(), turn() }, map: { turns(), set(v) }, go(url), leave(), graphics: { side, page }, see: TPSee's line, join: { gone, go } })   lays the lines into X
     TPWorldSet.KEYS     what the page "Controls" says, [keys, EN, KO] for a computer, TPWorldSet.HANDS for a finger: whoever builds something with a key of its own adds a line here (tests/world-settings.mjs reads the page)
   Every choice is one that the site has already, kept where it is kept (tp_gfx, TPSound, tp_map_north, prefs/see): what is changed here is changed in Settings too, and the other way round. */
(function(root){
"use strict";
var W = {
  sound: ["Sound", "소리"], on: ["On", "켜짐"], off: ["Off", "꺼짐"], music: ["Music", "음악"], sfx: ["Sound effects", "효과음"], voice: ["Voices", "목소리"], musicVol: ["Music volume", "음악 크기"], sfxVol: ["Volume of effects and voices", "효과음과 목소리 크기"],
  view: ["View", "시점"], back: ["From behind", "뒤에서"], eyes: ["My own eyes", "내 눈으로"], controls: ["Controls", "조작 방법"], turns: ["The round map turns with me", "작은 지도가 나와 함께 돌아요"], all: ["All settings", "전체 설정"], home: ["Go home", "집으로"], join: ["Create an account to meet the others here", "계정을 만들면 여기서 다른 사람들을 만날 수 있어요"]
};
var KEYS = [
  ["W A S D", "Walk, or drive", "걷기, 운전하기"], ["Shift", "Run, or boost in the air and on wheels", "달리기, 하늘과 탈것에서는 부스트"], ["Space", "Jump", "점프"], ["Space", "Held in a bend, drift", "커브에서 누르고 있으면 드리프트"], ["Space", "On the hoverboard: twice, a spin; held, float", "호버보드: 두 번은 회전, 누르고 있으면 떠오르기"], ["1 2 3", "In a race, the words that come next", "경주에서 다음 말씀 고르기"], ["Q", "My own move", "내 특기"], ["Z", "Fly and land", "날기, 착륙하기"], ["E", "What the blue button says", "파란 버튼 누르기"], ["F", "The next thing here", "그다음 할 일"], ["X", "Everything there is to do here", "여기서 할 수 있는 것 모두"],
  ["G", "Show how I feel", "마음 나누기"], ["R", "Call my ride", "내 탈것 부르기"], ["H", "Call my helper", "도우미 부르기"], ["B", "Bag", "가방"], [["Hold Bag", "가방 길게"], "Ride, camera or telescope, straight out of it", "탈것, 카메라, 망원경 바로 쓰기"], ["Y", "Join whoever is calling", "부르는 사람과 함께하기"], ["M", "Map", "지도"], ["C", "Camera", "카메라"], ["T", "Telescope", "망원경"], ["J", "My book", "나의 책"], ["K", "As Paddy, copy a move you sense", "패디로 감지한 동작 따라 하기"], ["V", "Change view", "시점 바꾸기"], ["O", "Settings", "설정"]
], MOUSE = [[["Drag", "끌기"], "Look around", "둘러보기"], [["Wheel", "휠"], "Closer and farther", "가까이, 멀리"], [["Click", "클릭"], "Walk there, or meet somebody", "그리로 걷기, 사람 만나기"]];
var HANDS = [
  [["Stick", "스틱"], "Walk or drive. At its edge you run", "걷기, 운전하기. 끝까지 밀면 달려요"], [["Drag", "끌기"], "Look around", "둘러보기"], [["Two fingers", "두 손가락"], "Closer and farther. All the way in: my own eyes", "가까이, 멀리. 끝까지 당기면 내 눈으로 봐요"], [["Jump", "점프"], "Again as you land: higher", "내려오자마자 또 누르면 더 높이"], [["Boost", "부스트"], "Faster, in the air and on wheels", "하늘과 탈것에서 더 빨리"], [["Jump", "점프"], "Held in a bend you drift", "커브에서 누르고 있으면 드리프트해요"], [["Jump", "점프"], "On the hoverboard: twice, a spin; held, float", "호버보드: 두 번은 회전, 누르고 있으면 떠오르기"],
  [["Face", "얼굴"], "Hold it and slide to show how you feel", "누른 채 밀어서 마음 나누기"], [["Bag", "가방"], "Hold it and slide to your ride, camera or telescope", "누른 채 밀어서 탈것, 카메라, 망원경 바로 쓰기"], [["Somebody", "사람"], "Tap them to wave, meet or play", "누르면 인사하거나 함께 놀아요"], [["Blue button", "파란 버튼"], "What you can do right here", "지금 여기서 할 수 있는 것"]
];
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
root.TPWorldSet = function(o){
  var X = o.X, l = o.l, el = o.host, dead = false, held = false, S = function(){ return root.TPSound; };
  function sw(k, word, on){ return '<label class="switch-row ws-sw"><span>' + esc(l(word)) + '</span><input type="checkbox" role="switch" data-sfx-quiet data-wset="' + k + '"' + (on ? " checked" : "") + "></label>"; }
  function level(k, word, v, off){ return '<label class="ws-vol' + (off ? " off" : "") + '">' + RRG.ic(v > 0 && !off ? "sound" : "mute") + '<input type="range" min="0" max="100" step="1" data-wset="' + k + '" value="' + Math.round(v * 100) + '" aria-label="' + esc(l(word)) + '"></label>'; }
  function soundPage(){ var s = S(), v = s.level(); return '<div class="ws-set-in">' + sw("music", W.music, s.music()) + level("musicVol", W.musicVol, v.music, !s.music()) + sw("sfx", W.sfx, s.sfx()) + sw("voice", W.voice, s.voice()) + level("sfxVol", W.sfxVol, v.sfx, !s.sfx() && !s.voice()) + "</div>"; }
  function line(k, en, ko){ var w = typeof k === "string" ? k.split(" ").map(function(x){ return "<kbd>" + esc(x) + "</kbd>"; }).join("") : "<em>" + esc(l(k)) + "</em>"; return "<li><span>" + w + "</span><b>" + esc(l([en, ko])) + "</b></li>"; }
  function controlsPage(){ var L = o.touch() ? HANDS : KEYS.slice(0, 4).concat(MOUSE, KEYS.slice(4)); return '<div class="ws-set-in">' + (o.map ? sw("turns", W.turns, o.map.turns()) : "") + '<ul class="ws-keys' + (o.touch() ? " hands" : "") + '">' + L.map(function(x){ return line(x[0], x[1], x[2]); }).join("") + "</ul></div>"; }
  function row(t){ t.in = "set"; X.row(t); }
  row(Object.assign({ id: "graphics", icon: "<path d='M12 3l8 4.500v9L12 21l-8-4.500v-9z'/><path d='M4.200 7.600L12 12l7.800-4.400M12 12v8.800'/>", word: ["Graphics", "그래픽"], at: 10 }, o.graphics));
  row({ id: "sound", icon: "sound", word: W.sound, at: 20, side: function(){ return l(S().on() ? W.on : W.off); }, page: soundPage });
  row({ id: "view", icon: "eye", word: W.view, key: "KeyV", at: 30, side: function(){ return l(o.view.on() ? W.eyes : W.back); }, go: o.view.turn });
  row({ id: "controls", icon: "<path d='M7.500 7h9a5 5 0 0 1 4.800 6.200l-.7 2.900a2.300 2.300 0 0 1-4 .9L14.800 15H9.200l-1.800 2a2.300 2.300 0 0 1-4-.9l-.7-2.900A5 5 0 0 1 7.500 7z'/><path d='M8.300 9.700v3M6.800 11.200h3M15.300 10.400v.1M17.300 12.200v.1'/>", word: W.controls, at: 40, page: controlsPage });
  row(o.see); row({ id: "all", icon: "gear", word: W.all, at: 78, half: true, go: function(){ o.go("settings.html"); } }); row({ id: "join", icon: "userplus", word: W.join, at: 70, gone: o.join.gone, go: o.join.go }); row({ id: "home", icon: "garage", word: W.home, at: 80, half: true, go: o.leave });

  /* ── hands ── a switch and a slider tell the site's own setting; what it says comes back by "tp-sound-change" and is drawn then */
  function mine(e){ return e.target && e.target.getAttribute && e.target.getAttribute("data-wset"); }
  function changed(e){ var k = mine(e), p = {}; if (!k) return; if (/Vol$/.test(k)){ held = false; slid(e); X.paint(); if (k === "sfxVol") o.play("tap"); return; } if (k === "turns") o.map.set(e.target.checked); else { p[k] = e.target.checked; S().set(p); } o.play(e.target.checked ? "toggleOn" : "toggleOff"); X.paint(); }
  function slid(e){ var k = mine(e), p = {}; if (!/Vol$/.test(k || "")) return; p[k] = e.target.value / 100; S().set(p); }
  function down(e){ if (/Vol$/.test(mine(e) || "")) held = true; } function up(){ if (held){ held = false; X.paint(); } }
  function heard(){ if (!dead && !held && (X.card === "sound" || X.card === "set")) X.paint(); }
  el.addEventListener("change", changed); el.addEventListener("input", slid); el.addEventListener("pointerdown", down, true); root.addEventListener("pointerup", up); document.addEventListener("tp-sound-change", heard);
  return { end: function(){ dead = true; el.removeEventListener("change", changed); el.removeEventListener("input", slid); el.removeEventListener("pointerdown", down, true); root.removeEventListener("pointerup", up); document.removeEventListener("tp-sound-change", heard); } };
};
root.TPWorldSet.W = W; root.TPWorldSet.KEYS = KEYS; root.TPWorldSet.HANDS = HANDS; root.TPWorldSet.MOUSE = MOUSE;
if (typeof module !== "undefined") module.exports = { W: W, KEYS: KEYS, HANDS: HANDS, MOUSE: MOUSE };
})(typeof window !== "undefined" ? window : globalThis);
