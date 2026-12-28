/* helper-words.js — v2.713.0 · what a helper says on the way, each of the ten in their own way
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "let's not make it point out objectives, or else it might take away the thrill of finding things new"; "it sees aesthetic things.
   Like what a nice view from the mountain up there. Maybe we can go there sometime. If it hasn't been there before."
   So: only what is beautiful, never a merchant, an activity, a quest or anything hidden. Written by hand, English and Korean.
     THINGS   what one can see from a place: at = where it is, one spot or several (metres of that place), from/to = how near one is, when: "day" | "night" | "dusk" | "" any
     LINES    id of the character: [thing, English, Korean]        a line that ends in "!go" is only for a place the two have not been to
     HELLO    as they arrive          BYE    as they go
   tests/check-v2-helper.js: no line names an aim, every line has its Korean, each thing stands where it is said to stand. */
(function(root){
"use strict";
var THINGS = {
  village: {
    mountain: { at: [[-117, 140, -250]], from: 60, to: 420, go: "mountain", when: "day" },
    fountain: { at: [[0, 2.6, 0]], from: 5, to: 19 },
    blossom: { at: [[-28, 1.5, -33.5], [15.5, 1.5, -31]], from: 6, to: 34, when: "day" },
    castle: { at: [[30, 13, -90]], from: 30, to: 190 },
    mill: { at: [[-47, 12, -37.4]], from: 14, to: 90 },
    river: { at: [[18, -6.2, -56], [-6, -6.2, -58], [-24, -6.2, -57]], from: 6, to: 40 },
    flags: { at: [[0, 6.1, 7.8], [11.4, 6, 11], [-11.4, 6, 11]], from: 3, to: 26, when: "day" },
    lamps: { at: [[0, 6.1, 7.8], [11.4, 6, 11], [-11.4, 6, 11]], from: 3, to: 26, when: "night" },
    stars: { sky: 1, when: "night" },
    dusk: { sky: 1, when: "dusk" }
  }
};
var LINES = {
  finn: [
    ["mountain", "Whoa, look at that mountain! It's like a wave that stopped. Let's go there sometime!", "와, 저 산 좀 봐요! 멈춰 버린 파도 같아요. 언젠가 같이 가 봐요!", "!go"],
    ["fountain", "Hear that splashing? Best music in the world.", "물 튀는 소리 들려요? 세상에서 제일 좋은 음악이에요."],
    ["river", "The water's so clear today. I could look at it for hours.", "오늘 물이 정말 맑아요. 몇 시간이고 볼 수 있겠어요."],
    ["castle", "That castle looks like somebody built it out of a sandy beach!", "저 성은 바닷가 모래로 지은 것 같아요!"],
    ["lamps", "All those little lights! Like jellyfish at night.", "작은 불빛들 좀 봐요! 밤바다 해파리 같아요."],
    ["stars", "So many stars. It's a whole ocean up there.", "별이 정말 많네요. 하늘이 온통 바다예요."],
    ["dusk", "The sky's turning orange. My favourite tide.", "하늘이 주황빛이 됐어요. 제가 제일 좋아하는 물때예요."]
  ],
  wommy: [
    ["mountain", "That's a good solid mountain. We should walk up there one day. Slowly.", "참 듬직한 산이네요. 언제 한번 같이 올라가요. 천천히요.", "!go"],
    ["fountain", "Nice stonework, that fountain. Somebody took their time.", "분수 돌이 참 곱네요. 누가 정성을 많이 들였나 봐요."],
    ["mill", "I like how the mill just keeps turning. No hurry at all.", "풍차가 그저 돌고 도는 게 좋아요. 하나도 안 급하잖아요."],
    ["blossom", "Pink trees. They make the whole hill look soft.", "분홍 나무들이네요. 언덕이 다 폭신해 보여요."],
    ["lamps", "Warm lights, good friends. That's a proper evening.", "따뜻한 불빛에 좋은 친구. 이런 게 저녁이죠."],
    ["stars", "Quiet night. You can almost hear the stars.", "조용한 밤이에요. 별 소리도 들릴 것 같아요."],
    ["dusk", "Look, the day's tucking itself in.", "봐요, 하루가 이불을 덮고 있어요."]
  ],
  lumi: [
    ["mountain", "The mountain is so still. I'd love to sit up there with you sometime.", "산이 참 고요하네요. 언젠가 저 위에 나란히 앉아 보고 싶어요.", "!go"],
    ["fountain", "Every drop falls in its own time. Isn't that lovely?", "물방울마다 자기 때에 떨어져요. 참 예쁘지 않아요?"],
    ["river", "The river never rushes, and still it gets everywhere.", "강은 서두르지 않는데도 어디든 가네요."],
    ["blossom", "Those blossoms remind me of warm tea in spring.", "저 꽃을 보니 봄날의 따뜻한 차가 생각나요."],
    ["lamps", "How gently the lights glow tonight.", "오늘 밤 불빛이 참 은은하네요."],
    ["stars", "Let's look up for a moment. There's no hurry.", "잠깐 하늘을 봐요. 서두를 것 없어요."],
    ["dusk", "What a soft sky. It feels like a blessing.", "하늘빛이 참 부드러워요. 축복 같아요."]
  ],
  koki: [
    ["mountain", "Ooh, that mountain! Imagine singing from up there! We have to go someday!", "우아, 저 산! 저 위에서 노래하면 얼마나 신날까요! 언젠가 꼭 가요!", "!go"],
    ["fountain", "The fountain is sparkling! It's nearly as shiny as my crest!", "분수가 반짝반짝해요! 제 머리 깃만큼 빛나요!"],
    ["flags", "Flags over our heads! It's like a party every single day!", "머리 위에 깃발이에요! 날마다 잔칫날 같아요!"],
    ["castle", "A castle! A real castle! With towers and everything!", "성이에요! 진짜 성! 탑도 있어요!"],
    ["lamps", "Somebody switched on the magic! Look at all the lights!", "누가 마법을 켰나 봐요! 저 불빛들 좀 봐요!"],
    ["stars", "Good evening, stars! You all look wonderful!", "별들아, 안녕! 다들 정말 멋져요!"],
    ["dusk", "The sky is putting on its best colours! Bravo!", "하늘이 제일 고운 옷을 입었어요! 브라보!"]
  ],
  koda: [
    ["mountain", "That mountain looks like a big pillow. We could go there sometime... after a nap.", "저 산은 커다란 베개 같아요. 언젠가 가 봐요... 낮잠 자고요.", "!go"],
    ["fountain", "Mmm. That water sound makes me sleepy, in a good way.", "음... 물소리를 들으니 기분 좋게 졸려요."],
    ["blossom", "Good trees, those. I can tell from here.", "좋은 나무들이네요. 여기서도 알 수 있어요."],
    ["mill", "Round and round. I could watch the mill all afternoon.", "빙글빙글. 오후 내내 풍차만 봐도 좋겠어요."],
    ["lamps", "Night lights. Just the right kind of bright.", "밤 불빛이네요. 딱 알맞게 밝아요."],
    ["stars", "I usually sleep through the stars. Glad I didn't.", "별 뜰 때면 보통 자는데, 안 자길 잘했어요."],
    ["dusk", "Yawn... even the sun is getting cosy.", "하암... 해도 이제 포근해지나 봐요."]
  ],
  paddy: [
    ["mountain", "I wonder how the air feels on that mountain. Shall we find out one day?", "저 산 위의 공기는 어떨까요? 언젠가 같이 알아볼까요?", "!go"],
    ["fountain", "See the rings on the water? No two are the same.", "물 위의 동그라미 보여요? 똑같은 게 하나도 없어요."],
    ["river", "The light goes right down into the river. Beautiful.", "빛이 강물 속까지 들어가네요. 아름다워요."],
    ["castle", "From here you could cover that castle with one paw. Funny, isn't it?", "여기서는 저 성을 발 하나로 가릴 수 있어요. 재미있죠?"],
    ["lamps", "Look closely, every lamp has a little halo.", "자세히 보면 등불마다 작은 빛 고리가 있어요."],
    ["stars", "I tried to count the stars once. I'm glad I couldn't.", "별을 세어 본 적이 있어요. 다 못 세서 오히려 좋았어요."],
    ["dusk", "Orange, then pink, then violet. Watch, it goes in order.", "주황, 분홍, 보라. 봐요, 차례대로 변해요."]
  ],
  kiki: [
    ["mountain", "That mountain is so tall, my jokes would need an echo! Let's try it sometime!", "저 산은 정말 높네요. 농담하면 메아리도 웃겠어요! 언제 가 봐요!", "!go"],
    ["fountain", "The fountain's giggling again. I didn't even say anything yet!", "분수가 또 킥킥거려요. 저 아직 아무 말도 안 했는데요!"],
    ["mill", "That mill waves at everybody. So polite! Four arms, too!", "풍차가 모두에게 손을 흔들어요. 예의 바르죠! 팔도 네 개나 돼요!"],
    ["flags", "The little flags are dancing. And nobody told them the steps!", "작은 깃발들이 춤을 춰요. 아무도 안 가르쳐 줬는데요!"],
    ["lamps", "Ha! The night has freckles!", "하하! 밤에 주근깨가 생겼어요!"],
    ["stars", "The stars are twinkling at us. I think they liked my last joke.", "별들이 우리한테 반짝여요. 제 농담이 마음에 들었나 봐요."],
    ["dusk", "The sun's blushing! What did you say to it?", "해가 얼굴을 붉혔어요! 뭐라고 했어요?"]
  ],
  maggie: [
    ["mountain", "What a nice view of the mountain up there. Maybe we can go there sometime.", "저 위의 산, 경치가 참 좋네요. 언젠가 같이 가 봐도 좋겠어요.", "!go"],
    ["fountain", "The gold on that fountain catches the light just so.", "분수의 금빛이 햇살을 딱 알맞게 받네요."],
    ["castle", "Those towers have excellent posture.", "저 탑들은 자세가 아주 훌륭해요."],
    ["river", "The river shines like polished silver.", "강이 잘 닦은 은처럼 빛나요."],
    ["lamps", "Now this is how one lights an evening.", "저녁은 바로 이렇게 밝히는 거예요."],
    ["stars", "Diamonds, everywhere. And they belong to everyone.", "온통 다이아몬드네요. 게다가 모두의 것이에요."],
    ["dusk", "Gold, rose, a touch of violet. Exquisite.", "금빛, 장밋빛, 살짝 보랏빛. 정말 곱네요."]
  ],
  roo: [
    ["mountain", "See that mountain? I bet the view's amazing. Let's take it on someday!", "저 산 보여요? 경치가 분명 굉장할 거예요. 언젠가 같이 도전해요!", "!go"],
    ["fountain", "Look how high that water jumps! And it never gets tired!", "물이 얼마나 높이 뛰는지 봐요! 지치지도 않아요!"],
    ["river", "Fresh air, open water. Take a deep breath!", "맑은 공기에 탁 트인 물. 숨을 크게 쉬어 봐요!"],
    ["castle", "That castle is a long way off, and it still looks huge!", "저 성은 저렇게 먼데도 정말 커 보여요!"],
    ["lamps", "Lights on! The evening's just warming up!", "불이 켜졌어요! 저녁은 이제 시작이에요!"],
    ["stars", "Reach up! It feels like you could touch one.", "손을 뻗어 봐요! 별에 닿을 것 같아요."],
    ["dusk", "What a finish! The sky saved its best for last.", "멋진 마무리예요! 하늘이 제일 좋은 걸 아껴 뒀네요."]
  ],
  wally: [
    ["mountain", "The mountain looks a bit big for me... but maybe we could go together sometime?", "산이 저한테는 좀 커 보여요... 그래도 언젠가 같이 가면 어떨까요?", "!go"],
    ["fountain", "Oh, there are flowers all round the fountain. How pretty.", "아, 분수 둘레에 온통 꽃이에요. 정말 예뻐요."],
    ["blossom", "I hope the pink trees know how lovely they are.", "분홍 나무들이 자기가 얼마나 예쁜지 알면 좋겠어요."],
    ["mill", "The mill is so far away, and it still says hello.", "풍차가 저렇게 먼데도 인사를 해 줘요."],
    ["lamps", "It isn't dark at all with those little lights.", "작은 불빛들이 있으니 하나도 안 어두워요."],
    ["stars", "That small star there is my favourite. It's trying so hard.", "저기 작은 별이 제일 좋아요. 정말 열심히 빛나잖아요."],
    ["dusk", "Can we stand here for a bit? The sky is so pretty.", "잠깐만 서 있어도 돼요? 하늘이 너무 예뻐요."]
  ]
};
var HELLO = {
  finn: ["Splash! Here I am!", "첨벙! 저 왔어요!"], wommy: ["Right beside you.", "바로 옆에 있을게요."], lumi: ["Hello. Let's walk together.", "안녕하세요. 같이 걸어요."], koki: ["Ta-da! It's me!", "짜잔! 저예요!"], koda: ["Mm, I'm awake. Let's go.", "음, 깼어요. 가요."],
  paddy: ["Ready when you are.", "준비됐어요. 언제든 가요."], kiki: ["Did somebody call? Ha!", "누가 불렀어요? 하하!"], maggie: ["At your side.", "곁에 있을게요."], roo: ["Ready, set, let's go!", "준비, 자, 출발!"], wally: ["Hi... I'm happy you called.", "안녕하세요... 불러 줘서 기뻐요."]
};
var BYE = { all: ["Call me any time!", "언제든 또 불러 주세요!"] };
var H = root.TPHelperWords = { THINGS: THINGS, LINES: LINES, HELLO: HELLO, BYE: BYE };
if (typeof module !== "undefined") module.exports = H;
})(typeof window !== "undefined" ? window : globalThis);
