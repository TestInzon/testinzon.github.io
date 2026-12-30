/* folk-lake.js · who strolls by the lake at the Mountain's foot, and what they say. How such a file is written: folk-village.js */
(function(root){
"use strict";
var L = root.TPFolkPlaces = root.TPFolkPlaces || {};
L.lake = [
  { id: "bibi", name: ["Bibi", "비비"], body: "bilby", wear: "bilby-wear", size: 1, pace: 1,
    home: [-189.6, -97.2], into: [-192, -98.5], spots: [{ sit: [-192.7, -75.5] }, { sit: [-205, -114.6] }, { at: [-193.2, -88.6], see: [-238, -92] }, { at: [-183.6, -103.4], see: [-117, -250] }, { at: [-172, -62.4], see: [0, 0] }],
    hello: [["Oh, {name}! These ears heard you coming.", "아, {name} 님! 이 귀로 오시는 소리 다 들었어요."], ["{name}! Come and look at the water with me.", "{name} 님! 같이 호수 좀 봐요."]],
    story: [
      [["Do you know those nights that eat everything? In the evening I had all of chapter 4. Every word.", "밤이 다 먹어 버리는 날, 있으시죠? 저녁에는 4장을 통째로 외웠거든요. 한 글자도 안 빼고요."],
       ["In the morning: “After this I looked…” And I looked. At the wall.", "아침에 일어나서 “이 일 후에 내가 보니…” 했는데, 보니까 벽이더라고요."]],
      [["With ears like mine, everybody thinks I catch every word. I do! It just doesn’t stay.", "귀가 이렇게 크니까 다들 제가 뭐든 잘 외우는 줄 알아요. 듣기는 잘 듣죠! 남아 있지를 않아서 그렇지."],
       ["Twenty-four elders, seven lamps, four living creatures. By breakfast they had all moved out.", "이십사 장로, 일곱 등불, 네 생물. 아침 먹을 때쯤이면 모두 이사 가고 없었어요."]],
      [["So I wrote “I can’t do this” on a card and put it under my pillow.", "그래서 카드에 “나는 못 하겠다”라고 써서 베개 밑에 넣어 두었어요."],
       ["And you know what’s unfair? That one I still knew in the morning.", "그런데 억울한 게 뭔지 아세요? 그건 아침에도 기억나더라고요."]],
      [["My friend Tam laughed so much that we both had to sit down. Then: “Tell me what’s left. Only what’s left.”", "제 친구 탐이 얼마나 웃던지, 둘 다 주저앉고 말았어요. 그러더니 이러는 거예요. “남은 것만 말해 봐. 남은 것만.”"],
       ["Two lines were left. The next morning, three. Tam just listened, every day, and now Tam knows chapter 4 as well.", "두 줄이 남아 있었어요. 다음 날 아침에는 세 줄이요. 탐은 날마다 듣기만 했는데, 이제는 탐도 4장을 다 외워요."]],
      [["Some of it still slips away at night. But it comes back sooner than it used to.", "지금도 밤새 조금씩 빠져나가요. 그래도 예전보다 빨리 돌아와요."],
       ["And I say it out loud now, all by myself by the lake. It began with this one.", "그리고 이제는 호숫가에서 혼자서도 소리 내어 읽어요. 이 구절부터였어요."], "verse"]],
    verse: "1:3",
    after: [["What’s left from yesterday? Two lines? That was a good night!", "어제 외운 것 중에 뭐가 남았어요? 두 줄이요? 잘 주무셨네요!"], ["If you ever need somebody to listen, I’ve got two big ears.", "들어 줄 사람이 필요하면 말해요. 귀라면 큰 걸로 두 개 있거든요."], ["Tam and I are at chapter 5 now. Don’t tell the wall.", "탐이랑 저는 이제 5장이에요. 벽한테는 말하지 마세요."]] },

  { id: "lifeguard", voice: "bondi", name: ["Bondi", "본다이"], body: "bilby", wear: "guard-wear", coat: [1.12, .95, .74], size: 1.04, pace: 1.3,
    home: [-196.6, -65.6], into: [-198.6, -67.4], spots: [{ at: [-195.4, -73], see: [-238, -92] }, { at: [-194.2, -80], see: [-238, -92] }, { at: [-200.4, -103.6], see: [-238, -92] }, { at: [-212, -62.6], see: [-238, -92] }],
    hello: [["Hi, {name}! The water’s lovely today.", "{name} 님, 안녕하세요! 오늘 물이 참 좋아요."], ["{name}! Everything all right?", "{name} 님! 별일 없으시죠?"]],
    after: [["You know these waters as well as I do now. Enjoy them!", "이제 이 물가를 저만큼 잘 아시네요. 마음껏 즐기세요!"]],
    tips: [
      { id: "swim", done: "find:swim", say: ["You can swim from any shore here. Nobody sinks, I’ve checked.", "여기서는 어느 물가에서든 헤엄칠 수 있어요. 가라앉는 사람은 없어요. 제가 확인했어요."] },
      { id: "dive", done: "find:dive", say: ["Where it’s deep you can press Dive. If you need a helmet, it’s on your head before you’ve thought of it.", "깊은 곳에서는 ‘잠수하기’를 누를 수 있어요. 헬멧이 필요하면 어느새 머리에 씌워져 있을 거예요."] },
      { id: "boat", done: "find:boat", say: ["The boats cost nothing. When you’ve finished, just leave yours. It finds its own way home.", "배는 공짜예요. 다 탔으면 그냥 두고 가세요. 혼자서 제자리로 돌아가거든요."] }
    ] }
];
if (typeof module !== "undefined" && module.exports) module.exports = L;
})(typeof window !== "undefined" ? window : globalThis);
