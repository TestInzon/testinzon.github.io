/* folk-circuit.js · who works and strolls at the race day circuit, and what they say. How such a file is written: folk-village.js */
(function(root){
"use strict";
var L = root.TPFolkPlaces = root.TPFolkPlaces || {};
L.circuit = [
  { id: "zuzu", name: ["Zuzu", "주주"], body: "lizard", wear: "lizard-wear", size: 1.04, pace: 1.5,
    home: [210, 232.4], into: [212.5, 229.5], spots: [{ at: [196, 238], see: [208, 228] }, { at: [175, 249.6], see: [169, 253.4] }, { at: [152, 248.4], see: [151, 262] }, { at: [203.4, 244], see: [215, 262] }, { at: [189.6, 231], see: [199, 236] }],
    hello: [["Whoa, {name}! You made my frill go up!", "와, {name} 님! 깜짝 놀라서 목도리가 펴졌잖아요!"], ["{name}! Fast or slow today?", "{name} 님! 오늘은 빠르게요, 느리게요?"]],
    /* getting about, everywhere in 13 Overworld */
    after: [["There’s nothing left I could teach you. You’re quicker than my frill!", "더 가르쳐 드릴 게 없어요. 제 목도리가 펴지는 것보다 빠르시네요!"]],
    tips: [
      { id: "thrice", done: "did:again", say: ["Jump, and jump again the moment you land, and once more. The third one is a real whopper!", "점프하고, 땅에 닿자마자 또 점프, 한 번 더! 세 번째가 제일 높아요!"] },
      { id: "climb", done: "did:climb", say: ["A wall is only a road standing up. Jump at it, keep pushing, and up you go.", "벽은 서 있는 길이에요. 벽으로 점프하고 계속 밀면 올라가요."] },
      { id: "slide", done: "did:slide", say: ["On top of the Mountain there’s a gate, and behind it a slide all the way down. My frill still hasn’t recovered.", "산꼭대기 문을 지나면 맨 아래까지 가는 미끄럼틀이 있어요. 제 목도리는 아직도 정신을 못 차렸어요."] },
      { id: "verse", done: "find:drive", say: ["Take a verse along at the red board. At every arch, drive through the words that come next.", "빨간 게시판에서 말씀 한 구절을 골라 보세요. 문마다 다음에 올 말씀 쪽으로 달리면 돼요."] },
      { id: "race", done: "find:race", say: ["You can race your friends here. Three laps, and with every lap more of the verse is gone. From the board, not from your head!", "여기서 친구들과 경주할 수 있어요. 세 바퀴를 도는 동안 말씀이 점점 사라져요. 머릿속에서 말고 길에서요!"] },
      { id: "bots", done: "find:race", say: ["No friends about? Bots race too. They never mind losing. I’ve asked.", "같이 달릴 친구가 없나요? 봇도 경주해요. 져도 괜찮대요. 제가 물어봤어요."] },
      { id: "along", done: "find:along", say: ["If a friend’s vehicle has room, go up to it and press “Ride along”. Then you can look around instead of steering.", "친구 탈것에 자리가 있으면 다가가서 ‘같이 타기’를 눌러 보세요. 운전 대신 구경을 할 수 있어요."] },
      { id: "view", done: "find:view", say: ["“Change view” is in your bag. Through your own eyes everything goes twice as fast. It doesn’t really. But whoa.", "가방에 ‘시점 바꾸기’가 있어요. 내 눈으로 보면 두 배는 빠른 것 같아요. 진짜로 빨라지는 건 아니지만, 우아."] },
      { id: "photo", done: "find:photo", say: ["There’s a camera in your bag. Please take my left side. Or my right. Take both.", "가방에 카메라가 있어요. 저는 왼쪽으로 찍어 주세요. 오른쪽도 괜찮고요. 둘 다 찍어요."] }
    ] },
  { id: "rusty", name: ["Rusty", "러스티"], body: "quoll", wear: "mechanic-wear", coat: [.50, .50, .56], size: 1, pace: .9,
    home: [138, 245], into: [138, 239], spots: [{ at: [130, 247.4], see: [130, 240] }, { at: [145.4, 247.4], see: [141, 240] }, { at: [120, 249], see: [120, 262] }, { at: [184, 247.6], see: [184, 262] }],
    hello: [["{name}! Don’t shake hands, I’m all oil.", "{name} 님! 악수는 다음에요. 손이 기름투성이라서요."], ["Hop off a minute, {name}!", "{name} 님, 잠깐 쉬었다 가세요!"]],
    after: [["You’ve done it all. I’ll go and talk to my engine, then.", "다 해 보셨네요. 그럼 저는 엔진이랑 이야기나 할게요."]],
    tips: [
      { id: "light", done: "find:lap", say: ["Drive over the chequered line and your lap begins. The light ahead of you is your own best one.", "체크무늬 선을 지나면 한 바퀴가 시작돼요. 앞에서 달리는 불빛은 내 최고 기록이에요."] },
      { id: "wrong", done: "find:drive", say: ["Took the wrong arch? The engine coughs, and on you go. Mine coughs all day.", "문을 잘못 골랐나요? 엔진이 한 번 쿨럭하고 계속 가요. 제 엔진은 온종일 쿨럭거려요."] },
      { id: "foot", done: "find:lap", say: ["No vehicle? The arches work on foot as well. It’s good for the engine. Yours, I mean.", "탈것이 없나요? 걸어서도 문을 지날 수 있어요. 엔진에 좋거든요. 내 몸 엔진이요."] }
    ] }
];
if (typeof module !== "undefined" && module.exports) module.exports = L;
})(typeof window !== "undefined" ? window : globalThis);
