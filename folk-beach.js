/* folk-beach.js · who works and strolls on the beach road, and what they say. How such a file is written: folk-village.js */
(function(root){
"use strict";
var L = root.TPFolkPlaces = root.TPFolkPlaces || {};
L.beach = [
  { id: "marnie", name: ["Marnie", "마니"], body: "pelican", wear: "pelican-wear", coat: [1.02, .92, .80], size: 1, pace: .7,
    home: [256.6, -28.9], into: [257.4, -26.6], spots: [{ sit: [253.8, -21.4] }, { at: [262.6, -31], see: [300, -80] }, { at: [264.5, -19], see: [250, 60] }, { at: [250.4, -29.5], see: [215, -70] }, { at: [274.6, -36.4], see: [300, -80] }],
    hello: [["Mind the wind up here, {name}!", "{name} 님, 위쪽은 바람이 세요!"], ["{name}! I saw you coming from a long way off.", "{name} 님! 멀리서 오시는 걸 다 봤어요."]],
    story: [
      [["I keep the lighthouse. It turns once, and then it’s dark for a while. All night long. It’s a quiet job.", "저는 등대를 지켜요. 빛이 한 바퀴 돌고 나면 한동안 캄캄해요. 밤새 그래요. 조용한 일이죠."],
       ["So one night I took Revelation up with me, to read by the big light. I thought I’d have it by the end of the week.", "그래서 어느 밤에 계시록을 들고 올라갔어요. 큰 등불 아래에서 읽으려고요. 한 주면 다 외울 줄 알았어요."]],
      [["Have you ever read by a lamp that keeps leaving? Half a verse, and it’s gone. Half a verse, and it’s gone.", "자꾸 가 버리는 등불 아래에서 책을 읽어 봤어요? 반 구절 읽으면 가 버리고, 또 반 구절 읽으면 가 버려요."],
       ["I scolded the lighthouse. Out loud. A ship answered.", "등대한테 큰 소리로 잔소리를 했더니, 지나가던 배가 대답하더라고요."]],
      [["After a month I had one chapter, and it had holes in it like my socks. I carried the book back down all those stairs.", "한 달이 지나도 겨우 한 장, 그것도 제 양말처럼 구멍투성이였어요. 책을 들고 그 많은 계단을 도로 내려왔죠."],
       ["Going up again that evening was a very long way.", "그날 저녁에 다시 올라가는 길은 참 멀었어요."]],
      [["Then it struck me: it’s the dark bit that helps! While it’s dark I say what comes next. When the light comes round, I look.", "그러다 알았어요. 도움이 되는 건 캄캄한 때였어요! 어두울 때 다음 말씀을 말해 보고, 빛이 돌아오면 확인하는 거예요."],
       ["Right or wrong, the light always comes round again.", "맞았든 틀렸든, 빛은 꼭 다시 돌아와요."]],
      [["Three winters now, and I’m on the last page. There’s a verse there that will put me out of work.", "겨울을 세 번 지나 이제 마지막 장이에요. 거기에 제 일자리를 없앨 구절이 하나 있어요."], "verse",
       ["No lamp needed! I’ve never looked forward to anything so much.", "등불이 필요 없대요! 이렇게 기다려지는 건 처음이에요."]]],
    verse: "22:5",
    after: [["Which verse are you carrying through the dark just now?", "요즘은 어떤 구절을 데리고 어두운 길을 걸으세요?"], ["Come back after sunset. She’s lovely when she’s lit.", "해가 지면 다시 와요. 불이 켜지면 정말 예뻐요."], ["Chapter 22, and my socks are whole again, too.", "이제 22장이에요. 양말 구멍도 다 꿰맸고요."]] },

  { id: "flip", voice: "bondi", name: ["Flip", "플립"], body: "bilby", wear: "guard-wear", coat: [.92, .80, .66], size: 1.02, pace: 1.3,
    home: [334.6, 68], into: [338, 68], spots: [{ at: [309.6, 60.2], see: [270, 60] }, { at: [310, 70.6], see: [270, 70] }, { sit: [331.31, 40] }, { at: [326.4, 71.2], see: [323.4, 73] }, { at: [318, 27.4], see: [280, 20] }],
    hello: [["{name}! Swim between the flags, and you can’t go wrong.", "{name} 님! 깃발 사이에서 헤엄치면 안심이에요."], ["Beach is open, {name}!", "{name} 님, 바다는 열려 있어요!"]],
    after: [["You could take over my tower any day. Please do. I’d love a swim.", "이제 제 감시탑을 맡기셔도 되겠어요. 꼭 좀 부탁해요. 저도 헤엄치고 싶거든요."]],
    tips: [
      { id: "sand", done: "find:sand", say: ["By the blue board, the wet sand takes your verse. Then the waves take it back, bit by bit. What’s left is what you know.", "파란 게시판 옆 젖은 모래에 말씀을 써 보세요. 파도가 조금씩 지워 가요. 끝까지 남는 게 정말 아는 거예요."] },
      { id: "again", done: "find:sand", say: ["A word wrong in the sand? No harm done. The verse comes back, and so does the wave.", "모래에서 한 단어 틀렸나요? 괜찮아요. 말씀이 다시 나타나고, 파도도 다시 와요."] },
      { id: "pier", done: "find:swim", say: ["The end of the pier is the best place to jump in. I’m supposed to say “walk, don’t run”. I run, too.", "부두 끝이 뛰어들기 제일 좋아요. “뛰지 마세요”라고 해야 하는데, 사실 저도 뛰어요."] },
      { id: "deep", done: "find:dive", say: ["Off the pier it gets deep. Press Dive, and have a look at what lives down there.", "부두 앞은 물이 깊어요. ‘잠수하기’를 누르고 물속에 누가 사는지 보고 오세요."] }
    ] },
  { id: "coco", name: ["Coco", "코코"], body: "glider", wear: "glider-wear", coat: [1.10, .90, .72], size: .76, pace: 1.6,
    home: [311.6, 110.9], into: [314, 112.3], spots: [{ at: [297.8, 113.6], see: [295.6, 111.5] }, { at: [302.2, 121.4], see: [270, 100] }, { at: [307, 104.4], see: [304.3, 98] }, { sit: [328.18, 106.77] }, { at: [299.4, 126.4], see: [298.7, 121.1] }],
    hello: [["{name}! Don’t step on my castle!", "{name} 님! 제 모래성 밟으면 안 돼요!"], ["Shh, {name}. I’m watching a crab. Now it’s watching you.", "쉿, {name} 님. 게를 보고 있었는데, 이제 게가 이쪽을 보네요."]],
    after: [["My castle has twelve gates now. It took the whole day!", "제 모래성에 이제 문이 열두 개예요. 온종일 걸렸어요!"]],
    tips: [
      { id: "castle", done: "", say: ["The sea took my castle again. So I built it again. Now I can do it without looking!", "바다가 제 모래성을 또 가져갔어요. 그래서 또 지었죠. 이제는 안 보고도 지을 수 있어요!"] },
      { id: "bottle", done: "", say: ["The quokka at the stall has a bottle with a letter in it. You get one for a verse. I’ve got sand in mine.", "가판대 쿼카한테 편지가 든 병이 있어요. 말씀을 외우면 하나 줘요. 제 병에는 모래만 들었어요."] },
      { id: "lamp", done: "", say: ["At night the lighthouse looks at everybody, one after the other. I always wave.", "밤이 되면 등대가 모두를 차례차례 비춰 줘요. 저는 꼭 손을 흔들어요."] },
      { id: "photo", done: "find:photo", say: ["Take a picture of us with your camera! Me, the castle and the crab. If the crab wants to.", "카메라로 우리 사진 찍어 주세요! 저랑 모래성이랑 게요. 게가 괜찮다고 하면요."] }
    ] }
];
if (typeof module !== "undefined" && module.exports) module.exports = L;
})(typeof window !== "undefined" ? window : globalThis);
