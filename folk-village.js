/* folk-village.js · who strolls in Village Square, and what they say: words and places, nothing else (folk.js brings them to life, folk3d.js draws them)
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Random villagers as well to talk to who give tips and/or share their difficult but rewarding and hopeful journey memorising Revelation. Some
   villagers give general tips about 13 Pages and/or the 13 Pages Overworld", "The 15 biomes should also have civilians walking around".
   They are the game's own villagers: nobody real, and nothing here says that it happened to somebody real. A verse is never typed here, only named (verse): folk.js takes it, whole,
   from the site's own Bible texts, in the version one reads in. No teaching and no explaining: what a verse means to somebody is theirs to feel.
   Every line is [English, Korean]. One bubble is one line; a part of a story is two or three, and one hears one part at each meeting.
     id, name       how they are kept and called         body, wear, coat, size     folk3d.js
     hello          a greeting, {name} is whoever comes  story, verse, after        a storyteller: five parts, the verse of the last one, then one of these each time
     home, into     the door they come out of in the morning, and a point inside the house: [x east, z south], the world's flat metres
     spots          where they stroll to: { at, see } stands there and looks that way, { sit } takes the bench there. A way is looked for from spot to spot (tests/folk.mjs walks them all); never right before a door, a stall or somebody else
     tips, after    a tip-giver: { id, say, done, need }, and what they say once every tip is done       done: what shows that one has done it already (folk.js, KNOWS), so it isn't told any more */
(function(root){
"use strict";
var L = root.TPFolkPlaces = root.TPFolkPlaces || {};
L.village = [
  { id: "plum", name: ["Nana Plum", "자두 할머니"], body: "possum", wear: "possum-wear", size: .96, pace: .6,
    home: [-12.6, 27.8], into: [-16.5, 26.5], spots: [{ sit: [-4.8, 7.5] }, { sit: [-8.4, -1.2] }, { at: [-12.4, 6.8], see: [0, 0] }, { at: [-3.2, 11.6], see: [0, 0] }, { at: [-13.6, -7.8], see: [0, -11.4] }],
    hello: [["Hello, {name}, dear.", "어서 와요, {name}."], ["There you are, {name}!", "{name}, 왔군요!"]],
    story: [
      [["Sit a moment, dear. My whiskers were white before I learned my first verse of Revelation.", "잠깐 쉬었다 가요. 나는 수염이 하얗게 센 뒤에야 계시록을 외우기 시작했어요."],
       ["“Nana,” said my grandchild, “you can’t even remember where your glasses are.” They were on my nose. So I read chapter 1.", "손주가 그러더군요. “할머니, 안경 어디 뒀는지도 잊으시잖아요.” 안경은 내 코 위에 있었죠. 그래서 그길로 1장을 읽었어요."]],
      [["Then came the seven trumpets, and later the seven bowls. Earth, sea, rivers, sun: the same order both times!", "그러다 일곱 나팔이 나오고, 나중에 일곱 대접이 나왔어요. 땅, 바다, 강, 해. 순서가 똑같지 뭐예요!"],
       ["I’d start with a trumpet and end up in a bowl. My knitting went the same way: two left sleeves.", "나팔로 시작했는데 어느새 대접으로 끝나 있었죠. 뜨개질도 그 모양이라 왼쪽 소매만 두 개를 떴어요."]],
      [["One evening I shut the book and said, “That’s enough for this old head.” I put it on the shelf, behind the jam.", "어느 저녁에는 책을 덮고 말했어요. “이 늙은 머리에는 이만하면 됐다.” 그러고는 선반 위, 잼 뒤에 올려 두었죠."],
       ["And then I ate no jam for nine days, so that I wouldn’t have to look at it.", "그 책이 눈에 띌까 봐 아흐레 동안 잼도 못 먹었답니다."]],
      [["On the tenth day I wanted jam. The book came down with it.", "열흘째 되던 날, 잼이 먹고 싶더라고요. 잼을 내리면서 책도 같이 내렸어요."],
       ["I knitted a row for every trumpet: blue for the sea, yellow for the sun. When my tongue gets lost, my fingers know the way.", "그리고 나팔 하나마다 한 줄씩 떴어요. 바다는 파란 실, 해는 노란 실. 혀가 길을 잃어도 손가락은 알더군요."]],
      [["I still mix them up on Mondays. But there’s one verse I say every night, before I take my glasses off.", "월요일에는 아직도 헷갈려요. 그래도 밤마다 안경을 벗기 전에 꼭 외우는 구절이 있어요."], "verse",
       ["That one I’ve never had to look for.", "이 구절만은 한 번도 찾아 헤맨 적이 없답니다."]]],
    verse: "21:4",
    after: [["This shawl? That’s chapter 8, from beginning to end.", "이 숄이요? 8장을 처음부터 끝까지 뜬 거예요."], ["How is your chapter coming along, dear? Slowly is a speed, too.", "외우는 건 잘돼 가요? 천천히 가는 것도 가는 거예요."], ["I’ve started chapter 17. Wish my glasses luck.", "이제 17장을 시작했어요. 내 안경에게 행운을 빌어 줘요."]] },

  { id: "nilo", name: ["Nilo", "닐로"], body: "numbat", wear: "numbat-wear", size: 1, pace: 1.1,
    home: [-37.4, -7.4], into: [-36.6, -3.6], spots: [{ at: [-9.8, 10], see: [-7, 13] }, { at: [9.8, 10], see: [7, 13] }, { at: [-3.4, -8.4], see: [0, -11.4] }, { at: [10.4, -10], see: [13, -14] }, { at: [-1.4, 18.5], see: [-6, 22] }],
    hello: [["Morning, {name}! Mind the wet soil.", "{name}님, 안녕하세요! 흙이 젖었으니 조심하세요."], ["Ah, {name}! Good timing.", "아, {name}님! 마침 잘 오셨어요."]],
    story: [
      [["I look after the flower beds. It’s four hundred steps from my door to the first one. I’ve counted. I’m like that.", "저는 꽃밭을 돌봐요. 집에서 첫 꽃밭까지 딱 사백 걸음이에요. 세어 봤어요. 제가 좀 그래요."],
       ["Four hundred steps, and nothing in my head but breakfast. So one morning I took a verse along.", "사백 걸음을 걷는 동안 머릿속엔 아침밥뿐이더라고요. 그래서 어느 날부터 말씀 한 구절을 데리고 나갔어요."]],
      [["One verse a morning. It went well, right up to the twelve stones in chapter 21. Jasper, sapphire, agate, emerald…", "하루에 한 구절씩, 잘 나갔어요. 21장의 열두 보석이 나오기 전까지는요. 벽옥, 남보석, 옥수, 녹보석…"],
       ["At the fifth stone I walked into the same lamp post. Every day.", "다섯째 보석만 되면 가로등에 부딪혔어요. 날마다, 같은 가로등에요."]],
      [["After that I went the long way round for a week. No lamp post. No chapter 21 either.", "그 뒤로 일주일은 먼 길로 돌아다녔어요. 가로등도 없고, 21장도 없는 길로요."],
       ["I told everybody it was for the view. There is no view.", "다들 물으면 경치가 좋아서라고 했죠. 볼 경치는 하나도 없는데요."]],
      [["Then I had an idea: I gave every stone a flower bed of its own. Jasper by the gate, sapphire at the well.", "그러다 좋은 생각이 났어요. 보석마다 꽃밭을 하나씩 정해 준 거예요. 벽옥은 문 옆, 남보석은 우물가."],
       ["Now I don’t recite a list any more. I just go to work.", "이제는 순서를 외우지 않아요. 그냥 일하러 갈 뿐이죠."]],
      [["It took a spring and half a summer. Nobody clapped. Well, the bees made a bit of noise.", "봄 한 철에 여름 절반이 걸렸어요. 박수 쳐 주는 사람은 없었어요. 벌들이 조금 웅웅거리긴 했죠."],
       ["But the walk is never empty now. This morning it was this one.", "그래도 이제 그 길이 허전하지 않아요. 오늘 아침에 함께 걸은 말씀은 이거예요."], "verse"]],
    verse: "21:5",
    after: [["Watch out for that lamp post. It comes out of nowhere.", "저 가로등 조심하세요. 갑자기 나타난다니까요."], ["Four hundred steps. What do you take along on yours?", "사백 걸음이에요. 길을 걸을 때 무엇을 데리고 가세요?"], ["The roses like chapter 22 best. They haven’t said so, but I can tell.", "장미는 22장을 제일 좋아해요. 말은 안 해도 보면 알아요."]] },

  { id: "gus", name: ["Skipper Gus", "거스 선장"], body: "pelican", wear: "pelican-wear", size: 1.1, pace: .8,
    home: [45, -72.6], into: [48, -75.6], spots: [{ sit: [1.5, -45.1] }, { sit: [16, -40.8] }, { at: [24, -46], see: [34, -60] }, { at: [-3, -47.6], see: [-12, -62] }, { at: [9.4, -58], see: [40, -58] }],
    hello: [["Ahoy, {name}!", "{name}님, 어서 타세요!"], ["{name}! Fair winds today!", "{name}님! 오늘은 바람이 좋네요!"]],
    story: [
      [["Forty years I’ve run the little ferry. I know every rock in the bay by name.", "작은 나룻배를 몬 지 사십 년이에요. 이 앞바다 바위 이름은 모르는 게 없죠."],
       ["Then a passenger asked me for the seven churches in Revelation. I knew three. One of them was a rock.", "그런데 한 손님이 계시록의 일곱 교회를 아느냐고 묻더군요. 세 개를 댔는데, 그중 하나는 바위 이름이었어요."]],
      [["So I learned them. Ephesus, Smyrna, Pergamum, Thyatira, Sardis, Philadelphia, Laodicea. In the harbour I had them all.", "그래서 외웠죠. 에베소, 서머나, 버가모, 두아디라, 사데, 빌라델비아, 라오디게아. 항구에서는 완벽했어요."],
       ["Out on the water Sardis was gone. Every time. I even looked in the bait box.", "그런데 바다에만 나가면 사데가 사라져요. 번번이요. 미끼통 안까지 찾아봤다니까요."]],
      [["One foggy morning I got them wrong eleven times. I turned round and said, “Folks, your captain isn’t made for this.”", "안개 낀 어느 아침에는 열한 번을 틀렸어요. 그래서 뒤를 돌아보고 말했죠. “여러분, 이 선장은 이런 일에 소질이 없나 봅니다.”"],
       ["It was the quietest crossing this bay has ever had.", "이 바다에서 그렇게 조용한 뱃길은 처음이었어요."]],
      [["Then a small voice came from the back bench: “Captain, you stop at seven jetties a day. You’ve never missed one.”", "그때 뒷자리에서 작은 목소리가 들렸어요. “선장님, 날마다 선착장 일곱 곳에 서시잖아요. 한 번도 빠뜨리신 적 없어요.”"],
       ["Now every jetty has its church. At the fifth I ring the bell, and the whole boat shouts “Sardis!”", "이제는 선착장마다 교회 이름이 하나씩 있어요. 다섯 번째에서 종을 울리면 온 배가 외치죠. “사데!”"]],
      [["By now I also know what was written to each of them. It took me two winters, and I’d sail them both again.", "이제는 교회마다 어떤 편지가 갔는지도 외워요. 겨울이 두 번 지나갔지만, 다시 하라고 해도 하겠어요."],
       ["When the wind gets up, this is the one I hold on to.", "바람이 거세지면 꼭 붙드는 구절이 있어요."], "verse"]],
    verse: "3:11",
    after: [["Sardis! Sorry. Habit.", "사데! 아, 미안해요. 버릇이 돼서요."], ["Which jetty are you at just now? There’s always a next one.", "지금 어느 선착장쯤 왔어요? 다음 선착장은 늘 있답니다."], ["Smooth water today. Good weather for chapter 2.", "오늘은 물결이 잔잔하네요. 2장 외우기 딱 좋은 날이에요."]] },

  { id: "dottie", name: ["Dottie", "도티"], body: "quoll", wear: "quoll-wear", size: .95, pace: 1.2,
    home: [24.6, 16.6], into: [27.6, 15], spots: [{ at: [12.8, 8.2], see: [17, 13.2] }, { at: [-12.8, 9.6], see: [-16.8, 13] }, { at: [13.4, 4], see: [20.9, 4.2] }, { at: [-14.4, 3.2], see: [-21, 4.3] }, { at: [9.4, -4.8], see: [14.3, -1.9] }],
    hello: [["Hi, {name}! I was just writing something down.", "{name}님, 안녕하세요! 마침 뭘 좀 적고 있었어요."], ["{name}! I have something for you.", "{name}님! 알려 드릴 게 있어요."]],
    /* about 13 Pages itself */
    after: [["You’ve tried everything on my list! I’ll have to start a new one.", "제 목록에 있는 건 다 해 보셨네요! 목록을 새로 만들어야겠어요."]],
    tips: [
      { id: "stamp", done: "game:stamp", say: ["Stamp the Word is a gentle way in. The verse is there, and you tap the words that are missing.", "처음이라면 ‘말씀 도장’이 편해요. 구절이 보이고, 빠진 단어만 누르면 되거든요."] },
      { id: "origin", done: "page:origin", say: ["In Origin you choose how much of a verse is covered. No clock and no points, just you and the words.", "Origin에서는 말씀을 얼마나 가릴지 내가 정해요. 시간도 점수도 없이, 말씀만 있어요."] },
      { id: "commas", done: "game:fv", say: ["In Fast & Victorious you needn’t worry about commas or capital letters. Only the words count.", "‘빠른 승리’에서는 쉼표나 대문자를 신경 쓰지 않아도 돼요. 단어만 맞으면 돼요."] },
      { id: "where", done: "game:where", say: ["“What’s that verse again?” shows you a verse, and you find its chapter. You know more of them than you think!", "‘그 구절이 뭐였더라?’는 구절을 보고 몇 장인지 찾는 거예요. 생각보다 많이 알고 계실걸요!"] },
      { id: "plan", done: "plan", say: ["Tell your study plan which chapters, and by when. It shares the verses out over your days.", "공부 계획에 몇 장을 언제까지 외울지 적어 보세요. 날마다 외울 만큼 나누어 줘요."] },
      { id: "missed", done: "", need: "plan", say: ["Missed a day of your plan? It works itself out again. Just go on from here.", "계획을 하루 놓쳤나요? 알아서 다시 나누어 주니까, 여기서부터 이어 가면 돼요."] },
      { id: "reviews", done: "reviews", say: ["A verse you’ve typed whole from memory comes back by itself, just before you’d forget it. Look under Your verses.", "외워서 끝까지 쓴 구절은 잊을 때쯤 저절로 다시 나와요. ‘내 구절’에서 볼 수 있어요."] },
      { id: "self", done: "bestself", say: ["Playing alone? A see-through you comes along and repeats your best run. It’s very good company.", "혼자 할 때는 투명한 내가 나타나서 내 최고 기록대로 달려요. 꽤 좋은 친구예요."] },
      { id: "together", done: "", say: ["You can read in Origin with friends. Everybody keeps their own page, and you see where the others are.", "Origin은 친구와 함께 읽을 수 있어요. 각자 자기 책을 보면서, 친구가 어디를 읽는지도 보여요."] },
      { id: "impostor", done: "game:impostor", say: ["Do you have friends who’ve never opened Revelation? Try Impostor with them. There’s nothing to learn first.", "계시록을 아직 펴 보지 않은 친구가 있나요? 임포스터를 같이 해 보세요. 미리 외울 게 하나도 없어요."] },
      { id: "bots", done: "", say: ["Nobody online? Add a few bots. The hard ones type faster than I can read.", "접속한 친구가 없나요? 봇을 불러 보세요. 어려운 봇은 제가 읽는 것보다 빨리 써요."] }
    ] },

  { id: "bean", name: ["Bean", "콩이"], body: "glider", wear: "glider-wear", size: .74, pace: 1.7,
    home: [0.7, 32.4], into: [-2.8, 32.4], spots: [{ at: [4.6, 3.2], see: [0, 0] }, { at: [-11.6, -47.4], see: [-18, -56] }, { at: [-15.6, -12.6], see: [-20, -14.6] }, { at: [5.2, -14.4], see: [0, -11.4] }, { at: [2.4, 24.4], see: [6, 21] }, { at: [1.2, -30], see: [-8, -33] }],
    hello: [["{name}! {name}! Guess what!", "{name}님! {name}님! 있잖아요!"], ["Hi, {name}! I’m four and a half!", "안녕하세요, {name}님! 저 네 살 반이에요!"]],
    /* what one can find in 13 Overworld, from somebody rather small */
    after: [["You know everything I know now! Next time you tell ME something.", "이제 제가 아는 건 다 아시네요! 다음에는 저한테 알려 주세요!"]],
    tips: [
      { id: "doves", done: "find:doves", say: ["If you run at the white doves, they all fly a big round! And then they come back. They always come back.", "하얀 비둘기한테 뛰어가면 다 같이 한 바퀴 크게 날아요! 그러고 다시 와요. 꼭 다시 와요."] },
      { id: "stones", done: "find:skip", say: ["There are flat stones by the water. Press again when yours touches the water, and it hops on and on!", "물가에 납작한 돌이 있어요. 돌이 물에 닿을 때 또 누르면 계속 통통 튀어요!"] },
      { id: "spring", done: "find:spring", say: ["Right on top of the Mountain there’s a well, and you’re allowed to drink from it! Nobody caught me for two whole minutes.", "산꼭대기에 샘이 있는데요, 마셔도 된대요! 마시고 나니까 2분 동안 아무도 저를 못 잡았어요."] },
      { id: "bell", done: "find:ring", say: ["The rope by the chapel rings the bell, and everybody hears it. I’ve rung it nine times. Today.", "예배당 옆에 있는 줄을 당기면 종이 울려요. 다 들려요. 저는 아홉 번 울렸어요. 오늘만요."] },
      { id: "tree", done: "find:water", say: ["If you say a verse to the tree in Village Square, it gets water! It’s going to have twelve fruits. TWELVE.", "마을 광장 나무 앞에서 말씀을 외우면 나무가 물을 마셔요! 나중에 열매가 열두 개 열린대요. 열두 개나요!"] },
      { id: "mill", done: "find:mill", say: ["The gate at the mill is too heavy for one. If you’re alone, call your helper. The helper is in your bag. Not IN it.", "물레방아 수문은 혼자서는 무거워요. 혼자면 도우미를 부르세요. 도우미는 가방에 있어요. 진짜로 들어 있는 건 아니고요."] },
      { id: "field", done: "land:harvest", say: ["At Harvest Field every verse has its own bed. There are 404! I counted up to thirty-one.", "추수 들판에는 구절마다 밭이 하나씩 있어요. 404개나 돼요! 저는 서른하나까지 셌어요."] },
      { id: "pearls", done: "find:pearl", say: ["There are real pearls down in the sea by the jetty. You have to dive, and I have to hold somebody’s hand.", "선착장 앞바다 밑에 진짜 진주가 있어요. 잠수해야 돼요. 저는 누가 손을 잡아 줘야 되고요."] },
      { id: "feel", done: "find:feel", say: ["Press the smile, and everybody can see how you feel. I nearly always feel hungry, but that one isn’t there.", "웃는 얼굴을 누르면 내 기분을 보여 줄 수 있어요. 저는 거의 맨날 배고픈데, 그건 없더라고요."] },
      { id: "tele", done: "find:tele", say: ["There’s a telescope in your bag! From the jetty you can see the Mountain so big that you say “whoa”.", "가방에 망원경이 있어요! 선착장에서 산을 보면 엄청 커서 “우아!” 소리가 나와요."] }
    ] }
];
if (typeof module !== "undefined" && module.exports) module.exports = L;
})(typeof window !== "undefined" ? window : globalThis);
