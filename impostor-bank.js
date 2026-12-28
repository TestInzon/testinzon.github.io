// impostor-bank.js — the Impostor word bank (v2.11.0; Korean added in v2.94.0).
//
// Drawn from the revealed Word, per the owner's draft
// (~/workspace/impostor/DRAFT.md). Structure per word:
//   w     — the grid word itself (the key the room stores); ko is what a
//           Korean screen shows, in the words of 개역한글 where
//           Revelation has it. nameKo, tagsKo and each clue's k match.
//   tier  — familiarity: 1 well-known, 2 mid, 3 deep-cut. The bot
//           brain uses it as its familiarity proxy (BOT-IMPOSTOR.md
//           §1a) and the steal tie-break leans on it.
//   tags  — exactly 5 attribute tags. They power the bot's decoy
//           scoring, overlap detection, voting and steal guess —
//           the shared machinery of BOT-IMPOSTOR.md §1–§2.
//   clues — at least 5 faithful clues, each with a strength:
//           s:1 generic (fits the whole category), s:2 mid (fits a
//           few grid words — the bridge clues), s:3 specific (fits
//           this word nearly alone).
//
// BANK HYGIENE RULE: no clue may contain the word itself or any
// part of it (the game's anti-giveaway rule, RESEARCH.md §2) —
// check-v2110.js validates every clue against its own word with
// the game's real validator, so a clue that would be rejected in
// play can never sit in the bank.
//
// The order here is the order in the lobby, and the first topic is the one
// a new lobby starts with: easiest first (the owner's yes, 27 Dec 2026).
// First come four for people who are new to the Bible, his ask of that day
// ("we need more categories for Impostor"): people, animals, food and drink,
// and places, where the seven churches of Revelation 2 and 3 are ("maybe the
// churches can be Places in the Bible instead?", "All seven"). Then his own
// list, "Impostor words by topic" (25 Dec 2026): 11, 14, 12 and 18, in his
// order. The Korean of the four was read verse by verse in
// 개역한글 on the Korean Bible Society's site. The lampstands
// were kept out before (his ruling of 18 Dec 2026); he has since put
// them in himself, so that ruling no longer holds. Word of God
// (하나님의 말씀) stays out: he took it out on 25 Dec 2026
// (check-v22230.js keeps it out).
// "Morningstar" (22:16, a title of Jesus) and "Morning Star" (2:28, a
// promise) are two words on purpose, in two topics; so are 새벽별 and
// 새벽 별. Look words up by their exact key, never by a cleaned-up one.
// Each clue says what the Bible says: the promises follow Rev 2 and 3,
// the tabernacle Ex 25 to 40, Lev 24, Num 17 and Heb 9.
//
// The topic ids never change ("jerusalem" is Heaven now): rooms and
// saved settings hold them. A topic that joins another goes into `moved`,
// so a room or a record that holds its id finds the words where they are
// now ("churches" is in "places"). `retired` holds the words taken off the
// list. They are never dealt; a room dealt before the change still
// shows them in both languages and its bots still have something to say.
//
//   at    — where the word stands, for whoever checks it. Never shown:
//           the owner wants no scripture behind the word in this game.
//   hint  — one short line that tells somebody who doesn't know the word what
//           it is (hintKo in Korean), for the card of those who know the word
//           and for nobody else (the owner, 27 Dec 2026). True to the text,
//           plain, and never in the words of a clue below: a player could
//           read out what a bot is about to say.
//   also  — forms that give the word away and that the validator can't
//           work out ("양떼" for 양, "wolves" for Wolf).
//
// Add a word by adding an entry; add a category by adding to
// `categories`: the lobby, Random, All, the board, the last guess and
// the bots take it from here. Then put it into LIST in
// tests/check-v22350.js, and give words that share a generic clue more
// than one to share: with one clue that fits all, an impostor hides
// behind it. Twelve words or more are fairer than seven.
window.IMPOSTOR_BANK = {
  categories: [
    {
      id: "people",
      name: "People of the Bible", nameKo: "성경 속 인물",
      words: [
        { w: "Adam", ko: "아담", at: "Gen 2:20", tier: 1, tags: ["first", "garden", "dust", "man", "names"],
          tagsKo: ["처음", "동산", "흙", "남자", "이름"],
          hint: "God made him and put him in Eden", hintKo: "하나님이 지어 에덴에 두신 사람",
          clues: [
            { t: "long ago", k: "아주 오래전 사람", s: 1 }, { t: "lived in a garden", k: "동산에 살았다", s: 2 }, { t: "the very first man", k: "첫 사람", s: 3 },
            { t: "made from dust", k: "흙으로 지어졌다", s: 3 }, { t: "named every animal", k: "짐승들의 이름을 지었다", s: 3 }, { t: "hid among the trees", k: "나무 사이에 숨었다", s: 2 }
          ] },
        { w: "Noah", ko: "노아", at: "Gen 6:9", tier: 1, tags: ["boat", "flood", "animals", "rain", "rainbow"],
          tagsKo: ["배", "홍수", "짐승", "비", "무지개"],
          hint: "He built the ark and lived through the flood", hintKo: "방주를 지어 홍수에서 살아남은 사람",
          clues: [
            { t: "obedient", k: "순종했다", s: 1 }, { t: "saved his whole family", k: "온 가족을 구원했다", s: 2 }, { t: "built a huge boat", k: "큰 방주를 지었다", s: 3 },
            { t: "animals two by two", k: "암수 둘씩 데려왔다", s: 3 }, { t: "rain for forty days", k: "사십 일 동안 비", s: 3 }, { t: "a rainbow in the clouds", k: "구름 속 무지개", s: 3 }
          ] },
        { w: "Abraham", ko: "아브라함", at: "Gen 17:5", tier: 1, tags: ["father", "nations", "stars", "promise", "son"],
          tagsKo: ["아버지", "민족", "별", "약속", "아들"],
          hint: "Isaac's father, who set out when God called him", hintKo: "하나님의 부르심에 길을 나선, 이삭의 아버지",
          clues: [
            { t: "walked by faith", k: "믿음으로 살았다", s: 1 }, { t: "left his homeland", k: "고향을 떠났다", s: 2 }, { t: "father of many nations", k: "열국의 아비", s: 3 },
            { t: "as many as the stars", k: "하늘의 별처럼 많은 자손", s: 3 }, { t: "a son at a hundred", k: "백 세에 얻은 아들", s: 3 }, { t: "called god's friend", k: "하나님의 벗이라 불렸다", s: 3 }
          ] },
        { w: "Moses", ko: "모세", at: "Ex 3:11", tier: 1, tags: ["law", "sea", "staff", "leader", "mountain"],
          tagsKo: ["율법", "바다", "지팡이", "인도자", "산"],
          hint: "He brought Israel out of slavery in Egypt", hintKo: "이스라엘을 애굽의 종살이에서 데리고 나온 사람",
          clues: [
            { t: "humble", k: "온유했다", s: 1 }, { t: "led the people out", k: "백성을 이끌어 냈다", s: 2 }, { t: "a bush on fire", k: "불붙은 떨기나무", s: 3 },
            { t: "the sea was divided", k: "바다가 갈라졌다", s: 3 }, { t: "baby in a basket", k: "갈상자 속 아기", s: 3 }, { t: "brought down the law", k: "율법을 받아 내려왔다", s: 3 }
          ] },
        { w: "David", ko: "다윗", at: "1 Sam 16:13", tier: 1, tags: ["shepherd", "giant", "king", "harp", "psalms"],
          tagsKo: ["목자", "거인", "왕", "수금", "시편"],
          hint: "The shepherd boy who defeated Goliath", hintKo: "골리앗을 쓰러뜨린 목동",
          clues: [
            { t: "brave", k: "용감했다", s: 1 }, { t: "became king", k: "왕이 되었다", s: 2 }, { t: "beat a giant", k: "거인을 이겼다", s: 3 },
            { t: "five smooth stones", k: "매끄러운 돌 다섯", s: 3 }, { t: "played the harp", k: "수금을 탔다", s: 3 }, { t: "looked after sheep", k: "양을 쳤다", s: 3 }
          ] },
        { w: "Eve", ko: "하와", at: "Gen 3:20", tier: 2, tags: ["woman", "mother", "rib", "garden", "fruit"],
          tagsKo: ["여자", "어머니", "갈빗대", "동산", "실과"], also: ["이브"],
          hint: "The first woman, Adam's wife", hintKo: "첫 여자, 아담의 아내",
          clues: [
            { t: "had a husband", k: "남편이 있었다", s: 1 }, { t: "lived in a garden", k: "동산에 살았다", s: 2 }, { t: "mother of all living", k: "모든 산 자의 어미", s: 3 },
            { t: "made from a rib", k: "갈빗대로 지어졌다", s: 3 }, { t: "ate the fruit first", k: "실과를 먼저 먹었다", s: 3 }, { t: "listened to a lie", k: "거짓말을 들었다", s: 2 }
          ] },
        { w: "Solomon", ko: "솔로몬", at: "1 Kings 3:10", tier: 2, tags: ["wisdom", "king", "temple", "riches", "proverbs"],
          tagsKo: ["지혜", "왕", "성전", "부귀", "잠언"],
          hint: "David's son, known for his great wisdom", hintKo: "지혜로 이름난, 다윗의 아들",
          clues: [
            { t: "famous far away", k: "멀리까지 소문났다", s: 1 }, { t: "became king", k: "왕이 되었다", s: 2 }, { t: "asked for wisdom", k: "지혜를 구했다", s: 3 },
            { t: "built the temple", k: "성전을 지었다", s: 3 }, { t: "three thousand proverbs", k: "잠언 삼천", s: 3 }, { t: "a queen came to visit", k: "여왕이 찾아왔다", s: 3 }
          ] },
        { w: "John the Baptist", ko: "세례 요한", at: "Mt 3:1", tier: 2, tags: ["river", "desert", "voice", "prophet", "prepare"],
          tagsKo: ["강", "들", "소리", "선지자", "준비"],
          hint: "Jesus' relative, who came just before him", hintKo: "예수님보다 조금 먼저 온 친척",
          clues: [
            { t: "god sent him", k: "하나님이 보내셨다", s: 1 }, { t: "a prophet", k: "선지자", s: 2 }, { t: "clothed in camel's hair", k: "약대 털옷을 입었다", s: 3 },
            { t: "a voice crying out", k: "외치는 자의 소리", s: 3 }, { t: "preparing the way", k: "길을 예비한다", s: 3 }, { t: "stood at the river", k: "강가에 서 있었다", s: 2 }
          ] },
        { w: "Paul", ko: "바울", at: "Acts 13:9", tier: 2, tags: ["letters", "journeys", "light", "prison", "gentiles"],
          tagsKo: ["편지", "여행", "빛", "옥", "이방인"],
          hint: "He met Jesus on the road and became an apostle", hintKo: "길에서 예수님을 만나 사도가 된 사람",
          clues: [
            { t: "fearless", k: "담대했다", s: 1 }, { t: "travelled far", k: "멀리 다녔다", s: 2 }, { t: "wrote many letters", k: "편지를 많이 썼다", s: 3 },
            { t: "blinded by a light", k: "빛에 눈이 멀었다", s: 3 }, { t: "made tents", k: "장막을 만들었다", s: 3 }, { t: "sang in prison", k: "옥에서 찬미했다", s: 3 }
          ] },
        { w: "Elijah", ko: "엘리야", at: "1 Kings 17:1", tier: 3, tags: ["prophet", "fire", "whirlwind", "drought", "altar"],
          tagsKo: ["선지자", "불", "회리바람", "가뭄", "단"],
          hint: "He stood alone against the prophets of Baal", hintKo: "바알의 선지자들과 홀로 맞선 사람",
          clues: [
            { t: "prayed earnestly", k: "간절히 기도했다", s: 1 }, { t: "a prophet", k: "선지자", s: 2 }, { t: "called down fire", k: "하늘에서 불을 내리게 했다", s: 3 },
            { t: "taken up in a whirlwind", k: "회리바람으로 올라갔다", s: 3 }, { t: "no rain for years", k: "여러 해 비가 없었다", s: 3 }, { t: "a gentle whisper", k: "세미한 소리", s: 3 }
          ] },
        { w: "Jonah", ko: "요나", at: "Jon 1:17", tier: 3, tags: ["fish", "sea", "storm", "prophet", "running"],
          tagsKo: ["물고기", "바다", "폭풍", "선지자", "도망"],
          hint: "God sent him to warn Nineveh", hintKo: "니느웨에 경고하라고 보냄받은 사람",
          clues: [
            { t: "angry", k: "성을 냈다", s: 1 }, { t: "went by ship", k: "배를 탔다", s: 2 }, { t: "ran away from god", k: "하나님을 피해 달아났다", s: 3 },
            { t: "inside a huge fish", k: "큰 물고기 배 속", s: 3 }, { t: "thrown into the sea", k: "바다에 던져졌다", s: 3 }, { t: "three days and nights", k: "삼 일 삼 야", s: 3 }
          ] },
        { w: "Judas Iscariot", ko: "가룟 유다", at: "Mt 10:4", tier: 3, tags: ["betrayal", "silver", "kiss", "disciple", "money"],
          tagsKo: ["배반", "은", "입맞춤", "제자", "돈"],
          hint: "The disciple who handed Jesus over", hintKo: "예수님을 넘겨준 제자",
          clues: [
            { t: "followed jesus", k: "예수님을 따랐다", s: 1 }, { t: "one of the twelve", k: "열둘 중 하나", s: 2 }, { t: "thirty pieces of silver", k: "은 삼십", s: 3 },
            { t: "betrayed with a kiss", k: "입맞춤으로 배반했다", s: 3 }, { t: "kept the money bag", k: "돈궤를 맡았다", s: 3 }, { t: "went out at night", k: "밤에 나갔다", s: 2 }
          ] }
      ]
    },
    {
      id: "animals",
      name: "Animals in the Bible", nameKo: "성경 속 동물",
      words: [
        { w: "Lamb", ko: "어린 양", at: "Jn 1:29", tier: 1, tags: ["young", "passover", "gentle", "wool", "spotless"],
          tagsKo: ["새끼", "유월절", "온순", "털", "흠 없음"],
          hint: "A young animal, often given as an offering", hintKo: "제물로 자주 드리던 새끼 짐승",
          clues: [
            { t: "gentle", k: "순하다", s: 1 }, { t: "woolly", k: "털이 복슬복슬하다", s: 2 }, { t: "eaten at passover", k: "유월절에 먹는다", s: 3 },
            { t: "one year old", k: "일 년 된 것", s: 3 }, { t: "without any defect", k: "흠이 없는 것", s: 3 }, { t: "its blood on the doorposts", k: "문설주에 바른 피", s: 3 }
          ] },
        { w: "Lion", ko: "사자", at: "Rv 5:5", tier: 1, tags: ["strong", "roar", "den", "mane", "wild"],
          tagsKo: ["힘", "포효", "굴", "갈기", "들짐승"],
          hint: "A wild beast, and a name for Jesus in Revelation", hintKo: "들짐승이자, 요한계시록에서 예수님을 부르는 이름",
          clues: [
            { t: "strong", k: "힘이 세다", s: 1 }, { t: "sharp teeth", k: "이빨이 날카롭다", s: 2 }, { t: "roars loudly", k: "크게 울부짖는다", s: 3 },
            { t: "the mightiest beast", k: "짐승 중에 가장 강하다", s: 3 }, { t: "daniel met some", k: "다니엘이 만났다", s: 3 }, { t: "samson killed one", k: "삼손이 맨손으로 죽였다", s: 3 }
          ] },
        { w: "Dove", ko: "비둘기", at: "Mt 3:16", tier: 1, tags: ["bird", "spirit", "leaf", "gentle", "wings"],
          tagsKo: ["새", "성령", "잎사귀", "온순", "날개"], also: ["pigeon"],
          hint: "The bird Noah sent out to look for land", hintKo: "노아가 땅을 살피려고 내보낸 새",
          clues: [
            { t: "gentle", k: "순하다", s: 1 }, { t: "has wings", k: "날개가 있다", s: 2 }, { t: "brought back an olive leaf", k: "감람 잎사귀를 물고 왔다", s: 3 },
            { t: "like the spirit descending", k: "성령이 이같이 내려오셨다", s: 3 }, { t: "sold in the temple", k: "성전에서 팔았다", s: 3 }, { t: "innocent", k: "순결하다", s: 3 }
          ] },
        { w: "Sheep", ko: "양", at: "Jn 10:11", tier: 1, tags: ["flock", "shepherd", "wool", "lost", "pasture"],
          tagsKo: ["떼", "목자", "털", "잃음", "초장"], also: ["양들", "양떼", "양털", "양우리"],
          hint: "The animal a good shepherd gives his life for", hintKo: "선한 목자가 목숨을 버려 지키는 짐승",
          clues: [
            { t: "eats grass", k: "풀을 먹는다", s: 1 }, { t: "woolly", k: "털이 복슬복슬하다", s: 2 }, { t: "follows the shepherd", k: "목자를 따라간다", s: 3 },
            { t: "one lost of a hundred", k: "백 마리 중 잃은 하나", s: 3 }, { t: "stands on the right", k: "오른편에 선다", s: 3 }, { t: "easily goes astray", k: "쉽게 길을 잃는다", s: 2 }
          ] },
        { w: "Pig", ko: "돼지", at: "Mt 7:6", tier: 1, tags: ["mud", "unclean", "herd", "pearls", "pods"],
          tagsKo: ["진창", "부정", "떼", "진주", "쥐엄 열매"],
          hint: "An animal the people of Israel did not eat", hintKo: "이스라엘 사람들이 먹지 않던 짐승",
          clues: [
            { t: "four legs", k: "다리가 넷이다", s: 1 }, { t: "unclean", k: "부정하다", s: 2 }, { t: "never throw it pearls", k: "진주를 던지지 마라", s: 3 },
            { t: "rolls in the mud", k: "진창에 뒹군다", s: 3 }, { t: "the younger son fed them", k: "둘째 아들이 쳤다", s: 3 }, { t: "a herd drowned", k: "떼가 물에 빠졌다", s: 3 }
          ] },
        { w: "Serpent", ko: "뱀", at: "Gen 3:1", tier: 2, tags: ["crafty", "garden", "belly", "bronze", "venom"],
          tagsKo: ["간교", "동산", "배", "놋", "독"], also: ["snake"],
          hint: "It tricked Eve into eating the fruit", hintKo: "하와를 속여 실과를 먹게 한 짐승",
          clues: [
            { t: "dangerous", k: "위험하다", s: 1 }, { t: "very crafty", k: "매우 간교하다", s: 2 }, { t: "crawls on its belly", k: "배로 다닌다", s: 3 },
            { t: "spoke in the garden", k: "동산에서 말했다", s: 3 }, { t: "bronze one on a pole", k: "장대에 단 놋", s: 3 }, { t: "its bite is poison", k: "물면 독이 있다", s: 3 }
          ] },
        { w: "Wolf", ko: "이리", at: "Mt 7:15", tier: 2, tags: ["fierce", "wild", "disguise", "hunter", "scatters"],
          tagsKo: ["사나움", "들짐승", "변장", "사냥", "흩음"], also: ["wolves", "늑대"],
          hint: "The hunter that comes after the sheep", hintKo: "양을 노리는 들짐승",
          clues: [
            { t: "dangerous", k: "위험하다", s: 1 }, { t: "lives in the wild", k: "들에 산다", s: 2 }, { t: "hides in another's clothing", k: "남의 옷을 입고 온다", s: 3 },
            { t: "like a false prophet", k: "거짓 선지자 같다", s: 3 }, { t: "scatters the flock", k: "무리를 헤친다", s: 3 }, { t: "hired hands flee from it", k: "삯군이 보고 달아난다", s: 3 }
          ] },
        { w: "Goat", ko: "염소", at: "Mt 25:33", tier: 2, tags: ["horns", "left", "milk", "desert", "hair"],
          tagsKo: ["뿔", "왼편", "젖", "무인지경", "털"],
          hint: "An animal kept with the sheep, then set apart", hintKo: "양과 함께 치다가 갈라 세우는 짐승",
          clues: [
            { t: "four legs", k: "다리가 넷이다", s: 1 }, { t: "has horns", k: "뿔이 있다", s: 2 }, { t: "stands on the left", k: "왼편에 선다", s: 3 },
            { t: "carried sins into the desert", k: "죄를 지고 무인지경으로 갔다", s: 3 }, { t: "hair woven for tents", k: "털로 장막을 짰다", s: 3 }, { t: "separated from the others", k: "따로 분별한다", s: 2 }
          ] },
        { w: "Donkey", ko: "나귀", at: "Mt 21:5", tier: 2, tags: ["riding", "humble", "burden", "talking", "road"],
          tagsKo: ["타는 것", "겸손", "짐", "말함", "길"],
          hint: "The work animal in the story of Balaam", hintKo: "발람 이야기에 나오는, 일하는 짐승",
          clues: [
            { t: "four legs", k: "다리가 넷이다", s: 1 }, { t: "carries a load", k: "짐을 나른다", s: 2 }, { t: "jesus rode on it", k: "예수님이 타셨다", s: 3 },
            { t: "it once talked back", k: "사람처럼 말한 적 있다", s: 3 }, { t: "saw the angel first", k: "천사를 먼저 보았다", s: 3 }, { t: "cloaks laid over it", k: "겉옷을 위에 얹었다", s: 3 }
          ] },
        { w: "Raven", ko: "까마귀", at: "Lk 12:24", tier: 3, tags: ["bird", "black", "prophet", "food", "wings"],
          tagsKo: ["새", "검정", "선지자", "음식", "날개"],
          hint: "The bird that fed Elijah by the brook", hintKo: "시냇가에서 엘리야를 먹인 새",
          clues: [
            { t: "god feeds it", k: "하나님이 기르신다", s: 1 }, { t: "has wings", k: "날개가 있다", s: 2 }, { t: "black", k: "검다", s: 3 },
            { t: "brought bread and meat", k: "떡과 고기를 가져왔다", s: 3 }, { t: "has no storeroom", k: "골방도 창고도 없다", s: 3 }, { t: "first to leave the boat", k: "방주에서 먼저 나갔다", s: 3 }
          ] },
        { w: "Sparrow", ko: "참새", at: "Mt 10:29", tier: 3, tags: ["bird", "small", "cheap", "pennies", "wings"],
          tagsKo: ["새", "작음", "값쌈", "동전", "날개"],
          hint: "A little bird that God does not overlook", hintKo: "하나님이 돌보시는 흔한 새",
          clues: [
            { t: "very small", k: "아주 작다", s: 1 }, { t: "has wings", k: "날개가 있다", s: 2 }, { t: "two for a penny", k: "한 앗사리온에 두 마리", s: 3 },
            { t: "sold very cheaply", k: "아주 싸게 팔린다", s: 3 }, { t: "not one is forgotten", k: "하나도 잊지 않으신다", s: 3 }, { t: "you are worth more", k: "너희가 더 귀하다", s: 3 }
          ] },
        { w: "Fox", ko: "여우", at: "Lk 13:32", tier: 3, tags: ["sly", "holes", "tail", "vineyard", "herod"],
          tagsKo: ["꾀", "굴", "꼬리", "포도원", "헤롯"], also: ["foxes"],
          hint: "The animal Samson caught three hundred of", hintKo: "삼손이 삼백 마리나 붙든 짐승",
          clues: [
            { t: "lives in the wild", k: "들에 산다", s: 1 }, { t: "very sly", k: "꾀가 많다", s: 2 }, { t: "has a hole to sleep", k: "쉴 굴이 있다", s: 3 },
            { t: "spoils the vineyards", k: "포도원을 허문다", s: 3 }, { t: "jesus called herod this", k: "헤롯을 이렇게 부르셨다", s: 3 }, { t: "torches on their tails", k: "꼬리에 단 횃불", s: 3 }
          ] }
      ]
    },
    {
      id: "food",
      name: "Food and Drink in the Bible", nameKo: "성경 속 음식",
      words: [
        { w: "Manna", ko: "만나", at: "Ex 16:31", tier: 1, tags: ["bread", "heaven", "morning", "sweet", "desert"],
          tagsKo: ["양식", "하늘", "아침", "단맛", "들"],
          hint: "What God fed Israel with in the wilderness", hintKo: "광야에서 하나님이 이스라엘을 먹이신 양식",
          clues: [
            { t: "god gave it", k: "하나님이 주셨다", s: 1 }, { t: "sweet", k: "달다", s: 2 }, { t: "gathered every morning", k: "아침마다 거두었다", s: 3 },
            { t: "came with the dew", k: "이슬과 함께 왔다", s: 3 }, { t: "forty years of it", k: "사십 년 동안 먹었다", s: 3 }, { t: "thin flakes like frost", k: "서리같이 세미하다", s: 3 }
          ] },
        { w: "Bread of Life", ko: "생명의 떡", at: "Jn 6:35", tier: 1, tags: ["jesus", "hunger", "heaven", "forever", "world"],
          tagsKo: ["예수님", "주림", "하늘", "영생", "세상"],
          hint: "What Jesus calls himself after feeding the crowd", hintKo: "무리를 먹이신 뒤 예수님이 자신을 부르신 말",
          clues: [
            { t: "the true one", k: "참된 것", s: 1 }, { t: "from heaven", k: "하늘에서 내려왔다", s: 2 }, { t: "jesus himself", k: "예수님 자신", s: 3 },
            { t: "never go hungry", k: "결코 주리지 않는다", s: 3 }, { t: "for the whole world", k: "온 세상을 위한 것", s: 3 }, { t: "eat it, never die", k: "먹으면 죽지 않는다", s: 3 }
          ] },
        { w: "Honey", ko: "꿀", at: "Ex 3:8", tier: 1, tags: ["sweet", "bees", "land", "comb", "golden"],
          tagsKo: ["단맛", "벌", "땅", "송이", "금빛"], also: ["꿀벌", "벌꿀", "꿀송이"],
          hint: "A treat John the Baptist found in the wild", hintKo: "세례 요한이 들에서 얻은 별미",
          clues: [
            { t: "golden", k: "금빛이다", s: 1 }, { t: "sweet", k: "달다", s: 2 }, { t: "bees make it", k: "벌이 만든다", s: 3 },
            { t: "the promised land flows", k: "약속의 땅에 흐른다", s: 3 }, { t: "samson found some", k: "삼손이 찾아냈다", s: 3 }, { t: "sticky", k: "끈적끈적하다", s: 3 }
          ] },
        { w: "Grapes", ko: "포도", at: "Num 13:23", tier: 1, tags: ["fruit", "vine", "cluster", "harvest", "press"],
          tagsKo: ["열매", "가지", "송이", "수확", "틀"], also: ["grapevine"],
          hint: "What the spies brought back from the promised land", hintKo: "정탐꾼이 약속의 땅에서 가져온 것",
          clues: [
            { t: "good to eat", k: "먹기 좋다", s: 1 }, { t: "a fruit", k: "열매", s: 2 }, { t: "grow in a cluster", k: "송이로 달린다", s: 3 },
            { t: "two men carried them", k: "두 사람이 메고 왔다", s: 3 }, { t: "not from thornbushes", k: "가시나무에서는 못 딴다", s: 3 }, { t: "trampled in the press", k: "틀에 넣고 밟는다", s: 3 }
          ] },
        { w: "Figs", ko: "무화과", at: "Mt 7:16", tier: 1, tags: ["fruit", "leaves", "tree", "summer", "branch"],
          tagsKo: ["열매", "잎", "나무", "여름", "가지"],
          hint: "The sweet fruit of a common tree in Israel", hintKo: "이스라엘에 흔한 나무의 단 열매",
          clues: [
            { t: "soft", k: "말랑하다", s: 1 }, { t: "a fruit", k: "열매", s: 2 }, { t: "leaves sewn for clothes", k: "잎을 엮어 옷을 만들었다", s: 3 },
            { t: "not from thistles", k: "엉겅퀴에서는 못 딴다", s: 3 }, { t: "its leaves say summer", k: "잎이 나면 여름이 가깝다", s: 3 }, { t: "jesus found only leaves", k: "예수님이 잎사귀만 보셨다", s: 3 }
          ] },
        { w: "Living Water", ko: "생수", at: "Jn 4:10", tier: 2, tags: ["thirst", "well", "woman", "spring", "gift"],
          tagsKo: ["목마름", "우물", "여자", "샘", "선물"],
          hint: "What Jesus offers the woman by Jacob's well", hintKo: "예수님이 야곱의 우물에서 여인에게 권하신 것",
          clues: [
            { t: "god's gift", k: "하나님의 선물", s: 1 }, { t: "something to drink", k: "마시는 것", s: 2 }, { t: "never thirst again", k: "영원히 목마르지 않는다", s: 3 },
            { t: "a talk at the well", k: "우물가의 대화", s: 3 }, { t: "a samaritan woman asked", k: "사마리아 여자가 구했다", s: 3 }, { t: "a spring inside you", k: "속에서 솟아나는 샘", s: 3 }
          ] },
        { w: "Milk", ko: "젖", at: "1 Pt 2:2", tier: 2, tags: ["white", "babies", "pure", "growth", "drink"],
          tagsKo: ["흰색", "아기", "순전", "자람", "음료"], also: ["우유", "젖먹이", "젖소"],
          hint: "A baby's first food, a picture of God's word", hintKo: "아기의 첫 음식, 말씀에 빗댄 것",
          clues: [
            { t: "something to drink", k: "마시는 것", s: 2 }, { t: "pure", k: "순전하다", s: 1 }, { t: "white", k: "희다", s: 3 },
            { t: "newborn babies long for it", k: "갓난아이들이 사모한다", s: 3 }, { t: "makes you grow", k: "자라게 한다", s: 3 }, { t: "not solid food", k: "단단한 음식이 아니다", s: 3 }
          ] },
        { w: "New Wine", ko: "새 포도주", at: "Mt 9:17", tier: 2, tags: ["skins", "bursting", "cup", "fresh", "feast"],
          tagsKo: ["부대", "터짐", "잔", "신선함", "잔치"], also: ["포도"],
          hint: "A young drink, from a saying of Jesus", hintKo: "예수님의 말씀에 나오는, 갓 담근 술",
          clues: [
            { t: "fresh", k: "신선하다", s: 1 }, { t: "poured into a cup", k: "잔에 따른다", s: 2 }, { t: "bursts old skins", k: "낡은 부대를 터뜨린다", s: 3 },
            { t: "kept in fresh skins", k: "갓 만든 부대에 넣는다", s: 3 }, { t: "would run out and spill", k: "쏟아져 버린다", s: 3 }, { t: "good for a feast", k: "잔치에 어울린다", s: 2 }
          ] },
        { w: "Locusts", ko: "메뚜기", at: "Mt 3:4", tier: 2, tags: ["insect", "swarm", "plague", "wings", "jumping"],
          tagsKo: ["곤충", "떼", "재앙", "날개", "뜀"],
          hint: "Hungry insects that ate up Egypt's crops", hintKo: "애굽의 밭을 먹어 치운 벌레",
          clues: [
            { t: "lives in the fields", k: "들에 산다", s: 1 }, { t: "has wings", k: "날개가 있다", s: 2 }, { t: "an insect", k: "곤충", s: 3 },
            { t: "jumps high", k: "높이 뛴다", s: 3 }, { t: "one of the plagues", k: "재앙 중 하나", s: 3 }, { t: "the baptizer ate them", k: "세례 주던 이가 먹었다", s: 3 }
          ] },
        { w: "Lentil Stew", ko: "팥죽", at: "Gen 25:34", tier: 3, tags: ["red", "birthright", "brothers", "hunger", "bowl"],
          tagsKo: ["붉은색", "장자", "형제", "배고픔", "그릇"],
          hint: "The meal Esau traded his future for", hintKo: "에서가 앞날과 맞바꾼 음식",
          clues: [
            { t: "warm", k: "따뜻하다", s: 1 }, { t: "eaten from a bowl", k: "그릇에 담아 먹는다", s: 2 }, { t: "red", k: "붉다", s: 3 },
            { t: "a birthright was sold", k: "장자의 명분을 팔았다", s: 3 }, { t: "jacob cooked it", k: "야곱이 쑤었다", s: 3 }, { t: "esau was so hungry", k: "배고픈 형이 먹었다", s: 3 }
          ] },
        { w: "Quail", ko: "메추라기", at: "Ex 16:13", tier: 3, tags: ["bird", "meat", "evening", "wind", "camp"],
          tagsKo: ["새", "고기", "저녁", "바람", "진"],
          hint: "What God sent when Israel asked for meat", hintKo: "이스라엘이 고기를 찾을 때 하나님이 보내신 것",
          clues: [
            { t: "god gave it", k: "하나님이 주셨다", s: 1 }, { t: "meat", k: "고기", s: 2 }, { t: "a small bird", k: "작은 새", s: 3 },
            { t: "came in the evening", k: "저녁에 왔다", s: 3 }, { t: "covered the camp", k: "진을 덮었다", s: 3 }, { t: "the wind blew them in", k: "바람이 몰아왔다", s: 3 }
          ] },
        { w: "Bitter Herbs", ko: "쓴 나물", at: "Ex 12:8", tier: 3, tags: ["passover", "night", "green", "roast", "haste"],
          tagsKo: ["유월절", "밤", "푸름", "구운 고기", "급함"],
          hint: "On the table the night Israel left Egypt", hintKo: "이스라엘이 애굽을 떠나던 밤 상에 오른 것",
          clues: [
            { t: "grows in the ground", k: "땅에서 난다", s: 1 }, { t: "green", k: "푸르다", s: 2 }, { t: "not sweet at all", k: "전혀 달지 않다", s: 2 },
            { t: "eaten at passover", k: "유월절에 먹는다", s: 3 }, { t: "goes with roasted meat", k: "구운 고기와 함께 먹는다", s: 3 }, { t: "eaten in haste", k: "급히 먹는다", s: 3 }
          ] }
      ]
    },
    {
      id: "places",
      name: "Places in the Bible", nameKo: "성경 속 장소",
      words: [
        { w: "Eden", ko: "에덴", at: "Gen 2:8", tier: 1, tags: ["garden", "first", "trees", "rivers", "guarded"],
          tagsKo: ["동산", "처음", "나무", "강", "지킴"],
          hint: "The home God gave Adam and Eve", hintKo: "하나님이 아담과 하와에게 주신 살 곳",
          clues: [
            { t: "beautiful", k: "아름답다", s: 1 }, { t: "a garden", k: "동산", s: 2 }, { t: "where people first lived", k: "사람이 처음 산 곳", s: 3 },
            { t: "one river became four", k: "강 하나가 넷으로 갈라졌다", s: 3 }, { t: "they were driven out", k: "쫓겨난 곳", s: 3 }, { t: "god walked there", k: "하나님이 거니신 곳", s: 3 }
          ] },
        { w: "Egypt", ko: "애굽", at: "Mt 2:14", tier: 1, tags: ["pharaoh", "slavery", "plagues", "foreign", "escape"],
          tagsKo: ["바로", "종살이", "재앙", "이방", "피난"], also: ["이집트"],
          hint: "The land where Israel lived as slaves", hintKo: "이스라엘이 종으로 살던 나라",
          clues: [
            { t: "a powerful nation", k: "강한 나라", s: 1 }, { t: "a foreign land", k: "이방 땅", s: 2 }, { t: "pharaoh ruled there", k: "바로가 다스렸다", s: 3 },
            { t: "slaves made bricks", k: "종들이 벽돌을 만들었다", s: 3 }, { t: "ten plagues struck it", k: "열 가지 재앙이 내렸다", s: 3 }, { t: "baby jesus was hidden there", k: "아기 예수님이 피하신 곳", s: 3 }
          ] },
        { w: "Jerusalem", ko: "예루살렘", at: "Ps 122:6", tier: 1, tags: ["city", "temple", "peace", "walls", "feasts"],
          tagsKo: ["성", "성전", "평안", "성벽", "절기"],
          hint: "The holy city, the heart of Israel", hintKo: "이스라엘의 중심이던 성",
          clues: [
            { t: "holy", k: "거룩하다", s: 1 }, { t: "people went up for feasts", k: "절기마다 올라갔다", s: 2 }, { t: "pray for its peace", k: "평안을 구하라", s: 3 },
            { t: "the temple stood there", k: "성전이 있던 곳", s: 3 }, { t: "jesus wept over it", k: "예수님이 보고 우셨다", s: 3 }, { t: "its walls were rebuilt", k: "성벽을 다시 쌓았다", s: 3 }
          ] },
        { w: "Bethlehem", ko: "베들레헴", at: "Mt 2:1", tier: 1, tags: ["birth", "star", "manger", "shepherds", "small"],
          tagsKo: ["나심", "별", "구유", "목자", "작음"],
          hint: "The town of David's family", hintKo: "다윗 집안의 고을",
          clues: [
            { t: "a small town", k: "작은 고을", s: 2 }, { t: "in judea", k: "유대 땅", s: 1 }, { t: "jesus was born there", k: "예수님이 나신 곳", s: 3 },
            { t: "the star stopped above", k: "별이 머물러 섰다", s: 3 }, { t: "a baby in the manger", k: "구유에 누인 아기", s: 3 }, { t: "no room at the inn", k: "사관에 있을 곳이 없었다", s: 3 }
          ] },
        { w: "Babylon", ko: "바벨론", at: "Rv 14:8", tier: 1, tags: ["fallen", "captives", "king", "mighty", "foreign"],
          tagsKo: ["무너짐", "포로", "왕", "큰 성", "이방"], also: ["바빌론"],
          hint: "The empire that destroyed Jerusalem", hintKo: "예루살렘을 무너뜨린 제국",
          clues: [
            { t: "a mighty city", k: "큰 성읍", s: 1 }, { t: "a foreign land", k: "이방 땅", s: 2 }, { t: "fallen, fallen", k: "무너졌도다", s: 3 },
            { t: "captives were taken there", k: "포로로 끌려간 곳", s: 3 }, { t: "they wept by its rivers", k: "그 강변에서 울었다", s: 3 }, { t: "come out of her", k: "거기서 나오라", s: 3 }
          ] },
        { w: "Nazareth", ko: "나사렛", at: "Mt 2:23", tier: 2, tags: ["town", "home", "carpenter", "childhood", "angel"],
          tagsKo: ["동네", "집", "목수", "자람", "천사"],
          hint: "A town in Galilee, the home of Mary and Joseph", hintKo: "갈릴리에 있는, 마리아와 요셉의 동네",
          clues: [
            { t: "a town", k: "동네", s: 1 }, { t: "built on a hill", k: "산 위에 세워졌다", s: 2 }, { t: "jesus grew up there", k: "예수님이 자라신 곳", s: 3 },
            { t: "the carpenter's home town", k: "목수의 고향 동네", s: 3 }, { t: "an angel visited mary", k: "천사가 마리아를 찾아왔다", s: 3 }, { t: "can anything good come", k: "선한 것이 날 수 있느냐", s: 3 }
          ] },
        { w: "Jordan River", ko: "요단강", at: "Mt 3:13", tier: 2, tags: ["water", "crossing", "baptism", "washing", "stones"],
          tagsKo: ["물", "건넘", "세례", "씻음", "돌"],
          hint: "The last border before the promised land", hintKo: "약속의 땅에 들어가기 전 마지막 경계",
          clues: [
            { t: "it flows", k: "흐른다", s: 1 }, { t: "they crossed it", k: "건너간 곳", s: 2 }, { t: "jesus was baptized there", k: "예수님이 세례받으신 곳", s: 3 },
            { t: "naaman washed seven times", k: "나아만이 일곱 번 씻었다", s: 3 }, { t: "israel walked across dry", k: "마른 땅으로 건넜다", s: 3 }, { t: "twelve stones taken from it", k: "돌 열둘을 가져왔다", s: 3 }
          ] },
        { w: "Sea of Galilee", ko: "갈릴리 바다", at: "Jn 6:1", tier: 2, tags: ["water", "fishermen", "storm", "boat", "nets"],
          tagsKo: ["물", "어부", "풍랑", "배", "그물"],
          hint: "The big lake in the north, where Peter worked", hintKo: "베드로가 일하던, 북쪽의 큰 호수",
          clues: [
            { t: "wide", k: "넓다", s: 1 }, { t: "boats go across", k: "배로 건넌다", s: 2 }, { t: "fishermen were called there", k: "어부들을 부르신 곳", s: 3 },
            { t: "jesus walked on it", k: "예수님이 위로 걸으셨다", s: 3 }, { t: "the storm went calm", k: "풍랑이 잔잔해졌다", s: 3 }, { t: "nets full of fish", k: "그물에 고기가 가득했다", s: 3 }
          ] },
        { w: "Wilderness", ko: "광야", at: "Mt 4:1", tier: 2, tags: ["dry", "forty", "tempted", "empty", "hungry"],
          tagsKo: ["메마름", "사십", "시험", "빈 들", "주림"],
          hint: "Rough land where almost nobody lives", hintKo: "사람이 거의 살지 않는 거친 땅",
          clues: [
            { t: "lonely", k: "외롭다", s: 1 }, { t: "dry and empty", k: "메마르고 비었다", s: 2 }, { t: "forty years of wandering", k: "사십 년을 다닌 곳", s: 3 },
            { t: "jesus was tempted there", k: "예수님이 시험받으신 곳", s: 3 }, { t: "bread rained from heaven", k: "하늘에서 양식이 내렸다", s: 3 }, { t: "a voice called out there", k: "외치는 소리가 난 곳", s: 3 }
          ] },
        { w: "Gethsemane", ko: "겟세마네", at: "Mt 26:36", tier: 3, tags: ["prayer", "night", "garden", "arrest", "asleep"],
          tagsKo: ["기도", "밤", "동산", "잡히심", "졸음"],
          hint: "Where Jesus prayed the night before the cross", hintKo: "십자가 전날 밤 예수님이 기도하신 곳",
          clues: [
            { t: "quiet", k: "조용하다", s: 1 }, { t: "a garden", k: "동산", s: 2 }, { t: "take this cup away", k: "이 잔을 지나가게 하소서", s: 3 },
            { t: "the disciples fell asleep", k: "제자들이 잠들었다", s: 3 }, { t: "sweat like blood", k: "땀이 피같이 되었다", s: 3 }, { t: "jesus was arrested there", k: "예수님이 잡히신 곳", s: 3 }
          ] },
        { w: "Mount of Olives", ko: "감람산", at: "Mt 24:3", tier: 3, tags: ["hill", "trees", "ascension", "teaching", "view"],
          tagsKo: ["언덕", "나무", "승천", "가르침", "맞은편"],
          hint: "The hill just east of Jerusalem", hintKo: "예루살렘 바로 동쪽에 있는 언덕",
          clues: [
            { t: "high up", k: "높다", s: 1 }, { t: "facing the temple", k: "성전 맞은편", s: 2 }, { t: "jesus was taken up", k: "예수님이 올려지신 곳", s: 3 },
            { t: "asked about the end", k: "세상 끝을 물은 곳", s: 3 }, { t: "he spent nights there", k: "밤마다 쉬신 곳", s: 3 }, { t: "beside bethany", k: "베다니 근처", s: 3 }
          ] },
        { w: "Nineveh", ko: "니느웨", at: "Jon 1:2", tier: 3, tags: ["city", "repentance", "sackcloth", "warning", "foreign"],
          tagsKo: ["성읍", "회개", "베옷", "경고", "이방"],
          hint: "The great city Jonah was sent to", hintKo: "요나가 보냄받은 큰 도시",
          clues: [
            { t: "a mighty city", k: "큰 성읍", s: 1 }, { t: "wicked at first", k: "처음에는 악했다", s: 2 }, { t: "three days to cross", k: "사흘 길이나 되었다", s: 3 },
            { t: "everyone wore sackcloth", k: "모두 베옷을 입었다", s: 3 }, { t: "forty days left", k: "사십 일이 지나면", s: 3 }, { t: "god spared it", k: "하나님이 아끼셨다", s: 3 }
          ] },
        { w: "Jericho", ko: "여리고", at: "Jos 6:20", tier: 1, tags: ["walls", "trumpets", "seven", "spies", "fallen"],
          tagsKo: ["성벽", "나팔", "일곱", "정탐", "무너짐"],
          hint: "The first city Israel took in the promised land", hintKo: "약속의 땅에서 이스라엘이 처음 차지한 성",
          clues: [
            { t: "a strong city", k: "견고한 성", s: 1 }, { t: "shut up tight", k: "굳게 닫혔다", s: 2 }, { t: "people marched around it", k: "사람들이 둘레를 돌았다", s: 3 },
            { t: "its walls came down", k: "성벽이 무너졌다", s: 3 }, { t: "seven priests blew horns", k: "일곱 제사장이 나팔을 불었다", s: 3 }, { t: "zacchaeus climbed a tree", k: "삭개오가 나무에 올랐다", s: 3 }
          ] },
        { w: "Red Sea", ko: "홍해", at: "Ex 15:4", tier: 1, tags: ["water", "crossing", "chariots", "escape", "staff"],
          tagsKo: ["물", "건넘", "병거", "피난", "지팡이"],
          hint: "God opened a way through it for Israel", hintKo: "하나님이 이스라엘에게 길을 열어 주신 물",
          clues: [
            { t: "deep", k: "깊다", s: 1 }, { t: "they crossed it", k: "건너간 곳", s: 2 }, { t: "water stood like walls", k: "물이 벽이 되었다", s: 3 },
            { t: "moses held out his hand", k: "모세가 손을 내밀었다", s: 3 }, { t: "pharaoh's army drowned", k: "바로의 군대가 잠겼다", s: 3 }, { t: "a strong east wind", k: "큰 동풍이 불었다", s: 3 }
          ] },
        { w: "Mount Sinai", ko: "시내산", at: "Ex 19:20", tier: 1, tags: ["mountain", "commandments", "smoke", "moses", "fire"],
          tagsKo: ["산", "십계명", "연기", "모세", "불"],
          hint: "Where God gave Israel his law", hintKo: "하나님이 이스라엘에게 율법을 주신 곳",
          clues: [
            { t: "high up", k: "높다", s: 1 }, { t: "moses went up", k: "모세가 올라갔다", s: 2 }, { t: "covered with smoke", k: "연기가 자욱했다", s: 3 },
            { t: "the ten commandments", k: "십계명을 받은 곳", s: 3 }, { t: "lightning and a loud trumpet", k: "번개와 큰 나팔 소리", s: 3 }, { t: "nobody could touch it", k: "아무도 손댈 수 없었다", s: 3 }
          ] },
        { w: "Rome", ko: "로마", at: "Acts 28:16", tier: 1, tags: ["city", "emperor", "prison", "letter", "soldiers"],
          tagsKo: ["성읍", "가이사", "갇힘", "편지", "군병"],
          hint: "The capital of the empire in Jesus' time", hintKo: "예수님 시대 제국의 수도",
          clues: [
            { t: "far away", k: "멀리 있다", s: 1 }, { t: "got a letter", k: "편지를 받았다", s: 2 }, { t: "the emperor lived there", k: "가이사가 살던 곳", s: 3 },
            { t: "an apostle in chains", k: "사도가 쇠사슬에 매였다", s: 3 }, { t: "preaching in a rented house", k: "셋집에서 전파했다", s: 3 }, { t: "the ship there was wrecked", k: "가던 배가 깨어졌다", s: 3 }
          ] },
        { w: "Patmos", ko: "밧모", at: "Rv 1:9", tier: 2, tags: ["island", "vision", "john", "voice", "writing"],
          tagsKo: ["섬", "계시", "요한", "음성", "기록"],
          hint: "Where John saw the visions of Revelation", hintKo: "요한이 계시를 본 곳",
          clues: [
            { t: "lonely", k: "외롭다", s: 1 }, { t: "boats go there", k: "배로 간다", s: 2 }, { t: "an island", k: "섬이다", s: 3 },
            { t: "john was there", k: "요한이 있던 곳", s: 3 }, { t: "seven letters begin there", k: "일곱 편지가 시작된 곳", s: 3 }, { t: "a voice like a trumpet", k: "나팔 같은 음성", s: 3 }
          ] },
        { w: "Euphrates", ko: "유브라데", at: "Rv 9:14", tier: 3, tags: ["river", "water", "angels", "dried", "east"],
          tagsKo: ["강", "물", "천사", "마름", "동방"],
          hint: "A river in the east, in Genesis and Revelation", hintKo: "창세기와 요한계시록에 나오는 동쪽의 강",
          clues: [
            { t: "it flows", k: "흐른다", s: 1 }, { t: "a mighty river", k: "큰 강", s: 2 }, { t: "four angels tied up there", k: "네 천사가 결박된 곳", s: 3 },
            { t: "its water dries up", k: "강물이 마른다", s: 3 }, { t: "a road for eastern kings", k: "동방 왕들의 길", s: 3 }, { t: "the fourth from the garden", k: "동산에서 나온 넷째 강", s: 3 }
          ] },
        { w: "Ephesus", ko: "에베소", at: "Rv 2:1", tier: 1, tags: ["love", "work", "endurance", "apostles", "repent"],
          tagsKo: ["사랑", "수고", "인내", "사도", "회개"],
          hint: "One of the seven churches, told to love as at first", hintKo: "처음처럼 사랑하라는 말씀을 들은, 일곱 교회 중 하나",
          clues: [
            { t: "far away", k: "멀리 있다", s: 1 }, { t: "in asia", k: "아시아에 있다", s: 2 }, { t: "left its first love", k: "처음 사랑을 버렸다", s: 3 },
            { t: "worked hard and endured", k: "수고하고 참았다", s: 3 }, { t: "magic books were burned", k: "마술 책을 불살랐다", s: 3 }, { t: "remember where you fell", k: "어디서 떨어졌는지 생각하라", s: 3 }
          ] },
        { w: "Philadelphia", ko: "빌라델비아", at: "Rv 3:7", tier: 1, tags: ["door", "key", "strength", "kept", "loved"],
          tagsKo: ["문", "열쇠", "능력", "지킴", "사랑"],
          hint: "One of the seven churches, praised for holding on", hintKo: "굳게 지켜 칭찬받은, 일곱 교회 중 하나",
          clues: [
            { t: "a city", k: "성읍", s: 1 }, { t: "no rebuke at all", k: "책망이 없다", s: 2 }, { t: "an open door", k: "열린 문", s: 3 },
            { t: "only a little strength", k: "적은 능력", s: 3 }, { t: "the one with the key", k: "열쇠를 가지신 이", s: 3 }, { t: "kept his word", k: "말씀을 지켰다", s: 3 }
          ] },
        { w: "Laodicea", ko: "라오디게아", at: "Rv 3:14", tier: 1, tags: ["lukewarm", "rich", "blind", "knocking", "gold"],
          tagsKo: ["미지근함", "부자", "눈멂", "두드림", "금"],
          hint: "One of the seven churches, called lukewarm", hintKo: "미지근하다는 말씀을 들은, 일곱 교회 중 하나",
          clues: [
            { t: "far away", k: "멀리 있다", s: 1 }, { t: "one of seven", k: "일곱 중 하나", s: 2 }, { t: "neither cold nor hot", k: "차지도 덥지도 않다", s: 3 },
            { t: "he stands and knocks", k: "서서 두드리신다", s: 3 }, { t: "thought it was rich", k: "부자라고 말했다", s: 3 }, { t: "salve for the eyes", k: "눈에 바를 안약", s: 3 }
          ] },
        { w: "Smyrna", ko: "서머나", at: "Rv 2:8", tier: 2, tags: ["poor", "suffering", "ten", "prison", "faithful"],
          tagsKo: ["궁핍", "고난", "십 일", "옥", "충성"],
          hint: "One of the seven churches, told to be faithful in suffering", hintKo: "고난 속에서도 충성하라는 말씀을 들은, 일곱 교회 중 하나",
          clues: [
            { t: "a city", k: "성읍", s: 1 }, { t: "no rebuke at all", k: "책망이 없다", s: 2 }, { t: "poor and yet rich", k: "궁핍하나 부요하다", s: 3 },
            { t: "ten days of trouble", k: "십 일 동안 환난", s: 3 }, { t: "faithful until death", k: "죽도록 충성하라", s: 3 }, { t: "some put in prison", k: "몇 사람이 옥에 갇힌다", s: 3 }
          ] },
        { w: "Sardis", ko: "사데", at: "Rv 3:1", tier: 2, tags: ["dead", "awake", "clothes", "thief", "repent"],
          tagsKo: ["죽음", "깨어남", "옷", "도적", "회개"],
          hint: "One of the seven churches, told to strengthen what is left", hintKo: "남은 것을 굳게 하라는 말씀을 들은, 일곱 교회 중 하나",
          clues: [
            { t: "far away", k: "멀리 있다", s: 1 }, { t: "told to repent", k: "회개하라 하셨다", s: 2 }, { t: "alive only in name", k: "이름만 살았다", s: 3 },
            { t: "wake up", k: "깨어나라", s: 3 }, { t: "like a thief", k: "도적같이 이르신다", s: 3 }, { t: "a few unsoiled clothes", k: "옷을 더럽히지 않은 몇 명", s: 3 }
          ] },
        { w: "Pergamum", ko: "버가모", at: "Rv 2:12", tier: 3, tags: ["satan", "throne", "antipas", "sword", "name"],
          tagsKo: ["사단", "위", "안디바", "검", "이름"],
          hint: "One of the seven churches, true to Jesus in a hard place", hintKo: "힘든 곳에서도 믿음을 지킨, 일곱 교회 중 하나",
          clues: [
            { t: "a city", k: "성읍", s: 1 }, { t: "got a letter", k: "편지를 받았다", s: 2 }, { t: "where satan lives", k: "사단이 거하는 곳", s: 3 },
            { t: "antipas died there", k: "안디바가 죽임당한 곳", s: 3 }, { t: "followed balaam's teaching", k: "발람의 교훈을 지켰다", s: 3 }, { t: "a sharp two-edged sword", k: "좌우에 날 선 검", s: 3 }
          ] },
        { w: "Thyatira", ko: "두아디라", at: "Rv 2:18", tier: 3, tags: ["jezebel", "service", "growing", "eyes", "faith"],
          tagsKo: ["이세벨", "섬김", "나아짐", "눈", "믿음"],
          hint: "One of the seven churches, warned about a false teacher", hintKo: "거짓 가르침을 조심하라는 말씀을 들은, 일곱 교회 중 하나",
          clues: [
            { t: "a city", k: "성읍", s: 1 }, { t: "in asia", k: "아시아에 있다", s: 2 }, { t: "put up with jezebel", k: "이세벨을 용납했다", s: 3 },
            { t: "doing more than before", k: "나중 행위가 더 많다", s: 3 }, { t: "eyes like blazing fire", k: "불꽃 같은 눈", s: 3 }, { t: "hometown of lydia", k: "자주 장사 루디아의 고향", s: 3 }
          ] }
      ]
    },
    {
      id: "titles",
      name: "Jesus has been referred to as…", nameKo: "예수님은 여러 이름으로 불려 왔어요…",
      words: [
        { w: "Morningstar", ko: "새벽별", tier: 2, tags: ["light", "morning", "sky", "title", "promise"],
          tagsKo: ["빛", "아침", "하늘", "칭호", "약속"],
          hint: "Jesus calls himself this at the end of Revelation", hintKo: "요한계시록 끝에서 예수님이 자신을 부르신 이름",
          clues: [
            { t: "shines", k: "빛난다", s: 1 }, { t: "bright", k: "밝은 빛", s: 2 }, { t: "first light of day", k: "하루의 첫 빛", s: 2 },
            { t: "seen before sunrise", k: "해 뜨기 전에 보인다", s: 3 }, { t: "heralds the dawn", k: "동틀 때를 알린다", s: 3 }, { t: "in the sky", k: "하늘에 있다", s: 1 }
          ] },
        { w: "Alpha and Omega", ko: "알파와 오메가", tier: 1, tags: ["beginning", "end", "letters", "greek", "eternity"],
          tagsKo: ["시작", "끝", "글자", "헬라어", "영원"],
          hint: "The A and Z of Greek, a name for Jesus", hintKo: "헬라어의 첫 글자와 끝 글자, 예수님의 이름",
          clues: [
            { t: "eternal", k: "영원하신 분", s: 1 }, { t: "first and last", k: "처음과 나중", s: 2 }, { t: "starts and finishes", k: "시작하고 마치신다", s: 2 },
            { t: "two greek letters", k: "헬라어 두 글자", s: 3 }, { t: "from start to finish", k: "처음부터 끝까지", s: 3 }, { t: "no one before him", k: "그보다 앞선 이가 없다", s: 2 }
          ] },
        { w: "Lamb of God", ko: "하나님의 어린 양", tier: 1, tags: ["sacrifice", "animal", "passover", "gentle", "sin"],
          tagsKo: ["희생", "동물", "유월절", "온유", "죄"],
          hint: "What John the Baptist called Jesus", hintKo: "세례 요한이 예수님을 부른 이름",
          clues: [
            { t: "meek", k: "온유하다", s: 1 }, { t: "offered up", k: "제물로 드려졌다", s: 2 }, { t: "woolly", k: "털이 있다", s: 2 },
            { t: "takes away sin", k: "세상 죄를 지고 간다", s: 3 }, { t: "led to slaughter", k: "도수장으로 끌려갔다", s: 3 }, { t: "spotless", k: "흠이 없다", s: 2 }
          ] },
        { w: "King of Kings", ko: "만왕의 왕", tier: 1, tags: ["royalty", "crown", "authority", "throne", "ruler"],
          tagsKo: ["존귀", "면류관", "권세", "보좌", "통치자"],
          hint: "The name of Jesus on the white horse", hintKo: "백마를 타신 예수님께 쓰인 이름",
          clues: [
            { t: "royal", k: "존귀하다", s: 1 }, { t: "majesty", k: "위엄", s: 2 }, { t: "crowned", k: "면류관을 쓰셨다", s: 2 },
            { t: "rules over rulers", k: "통치자들을 다스리신다", s: 3 }, { t: "above every ruler", k: "모든 권세 위에 계신다", s: 3 }, { t: "on his thigh", k: "다리에 쓴 이름", s: 3 }
          ] },
        { w: "Lion of Judah", ko: "유대 지파의 사자", tier: 2, tags: ["animal", "tribe", "strength", "roar", "king"],
          tagsKo: ["동물", "지파", "힘", "포효", "왕"],
          hint: "Jesus, the king promised in Jacob's blessing", hintKo: "야곱의 축복에서 약속된 왕, 예수님",
          clues: [
            { t: "fierce", k: "사납다", s: 1 }, { t: "roars", k: "울부짖는다", s: 2 }, { t: "mane", k: "갈기", s: 2 },
            { t: "king of beasts", k: "짐승의 왕", s: 2 }, { t: "of the tribe", k: "한 족속에서 나셨다", s: 3 }, { t: "can open the scroll", k: "책을 펴실 수 있다", s: 3 }
          ] },
        { w: "Bridegroom", ko: "신랑", tier: 2, tags: ["wedding", "bride", "feast", "waiting", "joy"],
          tagsKo: ["혼인", "신부", "잔치", "기다림", "기쁨"],
          hint: "The man being married, a picture of Jesus", hintKo: "결혼하는 남자, 예수님을 빗댄 말",
          clues: [
            { t: "celebration", k: "축하", s: 1 }, { t: "wedding", k: "혼인", s: 2 }, { t: "feast", k: "잔치", s: 2 },
            { t: "comes for his beloved", k: "사랑하는 이를 데리러 온다", s: 3 }, { t: "she waits for him", k: "그녀가 기다린다", s: 3 }, { t: "oil lamps ready", k: "등과 기름을 준비한다", s: 3 }
          ] },
        { w: "Root of David", ko: "다윗의 뿌리", tier: 3, tags: ["david", "root", "lineage", "plant", "king"],
          tagsKo: ["다윗", "뿌리", "혈통", "식물", "왕"],
          hint: "A name that ties Jesus to Israel's great king", hintKo: "예수님을 이스라엘의 큰 왕과 잇는 이름",
          clues: [
            { t: "ancient", k: "오래되었다", s: 1 }, { t: "lineage", k: "혈통", s: 2 }, { t: "planted", k: "심겼다", s: 2 },
            { t: "from the king's family", k: "왕의 집안에서", s: 3 }, { t: "grows from a stump", k: "줄기에서 싹이 난다", s: 3 }, { t: "offspring", k: "자손", s: 2 }
          ] },
        { w: "The Amen", ko: "아멘", tier: 3, tags: ["prayer", "end", "agreement", "truth", "word"],
          tagsKo: ["기도", "끝", "동의", "진실", "말"],
          hint: "A word from prayers, and a name for Jesus", hintKo: "기도에서 쓰는 말이자 예수님의 이름",
          clues: [
            { t: "truthful", k: "진실하다", s: 1 }, { t: "agreement", k: "동의", s: 2 }, { t: "said at the end", k: "끝에 하는 말", s: 3 },
            { t: "so be it", k: "그렇게 되기를", s: 3 }, { t: "seals the prayer", k: "기도를 맺는다", s: 3 }, { t: "faithful witness", k: "충성된 증인", s: 2 }
          ] },
        { w: "Son of God", ko: "하나님의 아들", tier: 1, tags: ["son", "father", "heaven", "beloved", "divine"],
          tagsKo: ["아들", "아버지", "하늘", "사랑", "신성"],
          hint: "Who Peter said Jesus is", hintKo: "베드로가 예수님은 누구신지 고백한 말",
          clues: [
            { t: "heaven", k: "하늘", s: 1 }, { t: "beloved", k: "사랑받는 분", s: 2 }, { t: "divine", k: "신성", s: 2 },
            { t: "the father's own", k: "아버지께 속한 분", s: 2 }, { t: "only begotten", k: "독생자", s: 3 }, { t: "voice from heaven", k: "하늘에서 난 소리", s: 3 }
          ] },
        { w: "Immanuel", ko: "임마누엘", tier: 2, tags: ["name", "birth", "presence", "prophecy", "hebrew"],
          tagsKo: ["이름", "탄생", "함께하심", "예언", "히브리어"],
          hint: "The name Isaiah gave for a child to come", hintKo: "이사야가 전한, 태어날 아기의 이름",
          clues: [
            { t: "present", k: "함께 계신다", s: 1 }, { t: "hebrew", k: "히브리어", s: 2 }, { t: "name from prophecy", k: "예언에 나온 이름", s: 2 },
            { t: "god with us", k: "하나님이 우리와 함께", s: 3 }, { t: "born of a virgin", k: "처녀에게서 나셨다", s: 3 }, { t: "a sign to ahaz", k: "아하스에게 준 징조", s: 3 }
          ] },
        { w: "True Witness", ko: "참된 증인", tier: 3, tags: ["witness", "truth", "testimony", "faithful", "court"],
          tagsKo: ["증인", "진실", "증거", "충성", "법정"],
          hint: "Jesus, who tells things as they are", hintKo: "있는 그대로 말씀하시는 예수님의 이름",
          clues: [
            { t: "faithful", k: "충성되다", s: 1 }, { t: "reliable", k: "믿을 만하다", s: 2 }, { t: "never lies", k: "거짓말하지 않는다", s: 2 },
            { t: "testimony", k: "증언", s: 2 }, { t: "stands and testifies", k: "서서 증거한다", s: 3 }, { t: "firstborn from the dead", k: "죽은 자들 가운데서 먼저 나셨다", s: 3 }
          ] }
      ]
    },
    {
      id: "tabernacle",
      name: "Inside & around the Tabernacle", nameKo: "성막 안과 주변",
      words: [
        { w: "Ark of the Covenant", ko: "언약궤", tier: 1, tags: ["box", "gold", "covenant", "carried", "holy"],
          tagsKo: ["상자", "금", "언약", "메고 감", "거룩"],
          hint: "The holiest thing in the tabernacle", hintKo: "성막에서 가장 귀하게 여긴 것",
          clues: [
            { t: "sacred", k: "거룩하다", s: 1 }, { t: "golden", k: "금으로 쌌다", s: 2 }, { t: "chest", k: "상자", s: 2 },
            { t: "carried on poles", k: "채로 멘다", s: 3 }, { t: "the tablets rest inside", k: "돌판이 안에 있다", s: 3 }, { t: "never touched", k: "만지면 안 된다", s: 2 }
          ] },
        { w: "Veil", ko: "휘장", tier: 2, tags: ["curtain", "separation", "torn", "temple", "colours"],
          tagsKo: ["커튼", "구분", "찢어짐", "성전", "색실"],
          hint: "The cloth in front of the innermost room", hintKo: "가장 안쪽 방 앞에 드리운 천",
          clues: [
            { t: "curtain", k: "커튼", s: 2 }, { t: "barrier", k: "가로막는다", s: 2 }, { t: "torn in two", k: "둘로 찢어졌다", s: 3 },
            { t: "kept people out", k: "사람이 못 들어갔다", s: 2 }, { t: "blue and purple", k: "청색 자색 실", s: 3 }, { t: "thick woven work", k: "두껍게 짠 것", s: 2 }
          ] },
        { w: "Altar of Sacrifice", ko: "번제단", tier: 2, tags: ["altar", "bronze", "offering", "fire", "courtyard"],
          tagsKo: ["제단", "놋", "제물", "불", "뜰"],
          hint: "The first thing you meet inside the tabernacle's gate", hintKo: "성막 문에 들어서면 처음 만나는 것",
          clues: [
            { t: "priests served here", k: "제사장이 섬기는 곳", s: 1 }, { t: "covered in bronze", k: "놋으로 쌌다", s: 2 }, { t: "smoke rose daily", k: "날마다 연기가 올랐다", s: 2 },
            { t: "where offerings burned", k: "제물을 태우는 곳", s: 3 }, { t: "fire never goes out", k: "불이 꺼지지 않는다", s: 3 }, { t: "stood in the courtyard", k: "뜰에 서 있다", s: 3 }
          ] },
        { w: "Altar of Incense", ko: "분향단", tier: 3, tags: ["altar", "incense", "prayer", "fragrance", "gold"],
          tagsKo: ["제단", "향", "기도", "향기", "금"],
          hint: "Where the priest made a sweet smell before God", hintKo: "제사장이 하나님 앞에 좋은 냄새를 올리던 곳",
          clues: [
            { t: "golden", k: "금으로 입혔다", s: 1 }, { t: "fragrance", k: "향기", s: 2 }, { t: "smoke", k: "연기", s: 2 },
            { t: "prayers rising", k: "기도가 올라간다", s: 2 }, { t: "burned morning and evening", k: "아침저녁으로 태운다", s: 3 }, { t: "before the veil", k: "휘장 앞", s: 3 }
          ] },
        { w: "Consecrated Bread", ko: "진설병", tier: 3, tags: ["bread", "table", "twelve", "priests", "sabbath"],
          tagsKo: ["떡", "상", "열둘", "제사장", "안식일"],
          hint: "What lay before God in the tabernacle all week", hintKo: "성막에서 한 주 내내 하나님 앞에 둔 음식",
          clues: [
            { t: "holy", k: "거룩하다", s: 1 }, { t: "on a golden table", k: "금으로 싼 상 위에", s: 2 }, { t: "set in two rows", k: "두 줄로 놓는다", s: 2 },
            { t: "twelve loaves", k: "열두 덩이", s: 3 }, { t: "eaten by priests", k: "제사장이 먹는다", s: 3 }, { t: "fresh every sabbath", k: "안식일마다 새것으로", s: 3 }
          ] },
        { w: "Aaron’s Staff", ko: "아론의 지팡이", tier: 3, tags: ["rod", "almond", "budded", "aaron", "sign"],
          tagsKo: ["막대기", "살구", "싹", "아론", "표징"],
          hint: "God made it bloom to show his chosen priest", hintKo: "하나님이 택하신 제사장을 보이려 꽃피우신 것",
          clues: [
            { t: "rod", k: "막대기", s: 2 }, { t: "wooden", k: "나무로 되었다", s: 1 }, { t: "budded overnight", k: "하룻밤에 싹이 났다", s: 3 },
            { t: "almonds", k: "살구 열매", s: 3 }, { t: "a sign to rebels", k: "패역한 자에 대한 표징", s: 3 }, { t: "kept as a reminder", k: "간직하여 기억하게 한다", s: 2 }
          ] },
        { w: "Two Tablet Stones", ko: "두 돌판", tier: 1, tags: ["law", "moses", "covenant", "stone", "commands"],
          tagsKo: ["율법", "모세", "언약", "돌", "명령"],
          hint: "What the Ten Commandments were written on", hintKo: "십계명이 적힌 것",
          clues: [
            { t: "commands to keep", k: "지켜야 할 명령", s: 1 }, { t: "law", k: "율법", s: 2 }, { t: "written on both sides", k: "양면에 글자가 있다", s: 2 },
            { t: "given to moses", k: "모세가 받았다", s: 3 }, { t: "finger of god", k: "하나님이 친히 쓰셨다", s: 3 }, { t: "kept in the ark", k: "궤 안에 있다", s: 3 }
          ] },
        { w: "Cherubim", ko: "그룹", tier: 2, tags: ["angels", "wings", "gold", "guardians", "ark"],
          tagsKo: ["천사", "날개", "금", "지킴", "궤"],
          hint: "Heavenly beings that stay close to God", hintKo: "하나님 가까이 있는 하늘의 존재",
          clues: [
            { t: "angels", k: "천사", s: 1 }, { t: "wings", k: "날개", s: 2 }, { t: "golden", k: "금으로 만들었다", s: 2 },
            { t: "guard the way", k: "길을 지킨다", s: 2 }, { t: "over the ark", k: "궤 위에 있다", s: 3 }, { t: "faces turned down", k: "얼굴이 아래를 향한다", s: 3 }
          ] },
        { w: "Water Basin", ko: "물두멍", tier: 3, tags: ["bronze", "washing", "priests", "courtyard", "water"],
          tagsKo: ["놋", "씻음", "제사장", "뜰", "물"],
          hint: "The big bowl between the altar and the tent", hintKo: "제단과 장막 사이에 둔 큰 그릇",
          clues: [
            { t: "in the courtyard", k: "뜰에 있다", s: 1 }, { t: "bronze", k: "놋으로 만들었다", s: 2 }, { t: "washing", k: "씻는다", s: 2 },
            { t: "priests washed here", k: "제사장이 씻는 곳", s: 3 }, { t: "made from mirrors", k: "거울로 만들었다", s: 3 }, { t: "hands and feet", k: "손과 발", s: 3 }
          ] },
        { w: "7 Golden Lampstands", ko: "일곱 금 촛대", tier: 2, tags: ["light", "gold", "churches", "seven", "oil"],
          tagsKo: ["빛", "금", "교회", "일곱", "기름"],
          hint: "Jesus stands in the middle of them in John's vision", hintKo: "요한의 환상에서 예수님이 그 가운데 서신 것",
          clues: [
            { t: "light", k: "빛", s: 1 }, { t: "in the holy place", k: "성소에 있다", s: 2 }, { t: "can be removed", k: "옮겨질 수 있다", s: 2 },
            { t: "the churches", k: "교회들", s: 3 }, { t: "he walks among them", k: "그 사이로 다니신다", s: 3 }, { t: "john turned and saw", k: "요한이 돌이켜 보았다", s: 3 }
          ] },
        { w: "Holy Place", ko: "성소", tier: 2, tags: ["room", "priest", "bread", "light", "sacred"],
          tagsKo: ["방", "제사장", "떡", "빛", "거룩"],
          hint: "The part of the tent where priests worked daily", hintKo: "제사장들이 날마다 일하던 장막 안",
          clues: [
            { t: "sacred", k: "거룩하다", s: 1 }, { t: "room", k: "방", s: 2 }, { t: "bread and light inside", k: "안에 떡과 빛이 있다", s: 2 },
            { t: "the first room", k: "첫 장막", s: 3 }, { t: "outside the curtain", k: "휘장 바깥쪽", s: 3 }, { t: "priests always went in", k: "제사장이 항상 들어간다", s: 3 }
          ] },
        { w: "Most Holy Place", ko: "지성소", tier: 2, tags: ["room", "innermost", "priest", "once", "sacred"],
          tagsKo: ["방", "가장 안쪽", "제사장", "한 번", "거룩"],
          hint: "The part of the tent where God himself was", hintKo: "하나님이 계시던, 장막의 깊은 곳",
          clues: [
            { t: "sacred", k: "거룩하다", s: 1 }, { t: "hidden", k: "가려져 있다", s: 2 }, { t: "innermost room", k: "가장 안쪽 방", s: 3 },
            { t: "entered once a year", k: "일 년에 한 번", s: 3 }, { t: "high priest only", k: "대제사장만 들어간다", s: 3 }, { t: "behind the curtain", k: "커튼 뒤", s: 2 }
          ] },
        { w: "Golden Jar of Manna", ko: "만나를 담은 금항아리", tier: 3, tags: ["food", "gold", "ark", "wilderness", "reminder"],
          tagsKo: ["양식", "금", "궤", "광야", "기념"],
          hint: "It showed later generations how God fed Israel", hintKo: "하나님이 어떻게 먹이셨는지 후손에게 보여 준 것",
          clues: [
            { t: "precious", k: "귀하다", s: 1 }, { t: "a reminder", k: "기억하게 한다", s: 2 }, { t: "kept for generations", k: "대대로 간수한다", s: 2 },
            { t: "bread from heaven", k: "하늘에서 내린 양식", s: 3 }, { t: "holds one omer", k: "한 오멜을 채웠다", s: 3 }, { t: "inside the ark", k: "궤 속에 있다", s: 3 }
          ] },
        { w: "God", ko: "하나님", tier: 1, tags: ["creator", "holy", "glory", "presence", "father"],
          tagsKo: ["창조주", "거룩", "영광", "임재", "아버지"],
          hint: "The One who told Moses to build the tabernacle", hintKo: "모세에게 성막을 지으라고 하신 분",
          clues: [
            { t: "holy", k: "거룩하시다", s: 1 }, { t: "father", k: "아버지", s: 2 }, { t: "creator", k: "창조하신 분", s: 2 },
            { t: "dwells among his people", k: "백성 가운데 거하신다", s: 3 }, { t: "his glory filled it", k: "영광이 가득했다", s: 3 }, { t: "spoke from above the ark", k: "궤 위에서 말하신다", s: 3 }
          ] }
      ]
    },
    {
      id: "jerusalem",
      name: "Heaven", nameKo: "천국",
      words: [
        { w: "Holy City New Jerusalem", ko: "거룩한 성 새 예루살렘", tier: 1, tags: ["city", "heaven", "bride", "descending", "glory"],
          tagsKo: ["성", "하늘", "신부", "내려옴", "영광"],
          hint: "Where God and his people live together forever", hintKo: "하나님과 그 백성이 영원히 함께 사는 곳",
          clues: [
            { t: "glorious", k: "영광스럽다", s: 1 }, { t: "god dwells there", k: "하나님이 거기 거하신다", s: 2 }, { t: "no more tears", k: "눈물이 없는 곳", s: 2 },
            { t: "comes down from heaven", k: "하늘에서 내려온다", s: 3 }, { t: "prepared as a bride", k: "신부처럼 단장했다", s: 3 }, { t: "laid out square", k: "네모가 반듯하다", s: 3 }
          ] },
        { w: "Mount Zion", ko: "시온 산", tier: 2, tags: ["mountain", "city", "god", "gathering", "height"],
          tagsKo: ["산", "성", "하나님", "모임", "높음"],
          hint: "Where the 144,000 stand in John's vision", hintKo: "요한의 환상에서 십사만 사천이 선 곳",
          clues: [
            { t: "promised", k: "약속된 곳", s: 1 }, { t: "holy hill", k: "거룩한 언덕", s: 2 }, { t: "heights", k: "높은 곳", s: 2 },
            { t: "where god gathers his own", k: "하나님이 백성을 모으시는 곳", s: 2 }, { t: "city on a hill", k: "언덕 위의 성", s: 2 }, { t: "the lamb stands there", k: "어린 양이 서 계신다", s: 3 }
          ] },
        { w: "Tree of Life", ko: "생명나무", tier: 1, tags: ["tree", "fruit", "leaves", "healing", "river"],
          tagsKo: ["나무", "열매", "잎사귀", "치료", "강"],
          hint: "It stood in Eden and stands again in the new city", hintKo: "에덴에 있었고 새 성에도 다시 있는 것",
          clues: [
            { t: "garden", k: "동산", s: 1 }, { t: "fruit", k: "열매", s: 2 }, { t: "by the river", k: "강가에 있다", s: 2 },
            { t: "leaves for healing", k: "잎사귀로 치료한다", s: 3 }, { t: "twelve kinds of fruit", k: "열두 가지 열매", s: 3 }, { t: "guarded by a sword", k: "화염검이 지킨다", s: 3 }
          ] },
        { w: "River of the Water of Life", ko: "생명수의 강", tier: 2, tags: ["river", "water", "throne", "clear", "life"],
          tagsKo: ["강", "물", "보좌", "맑음", "생명"],
          hint: "What an angel showed John in the new city", hintKo: "천사가 새 성에서 요한에게 보여 준 것",
          clues: [
            { t: "living", k: "살아 있다", s: 1 }, { t: "for the thirsty", k: "목마른 자를 위한 것", s: 2 }, { t: "flows from the throne", k: "보좌에서 흘러나온다", s: 3 },
            { t: "clear as crystal", k: "수정같이 맑다", s: 3 }, { t: "runs down the street", k: "길 가운데로 흐른다", s: 3 }, { t: "trees on both banks", k: "좌우에 나무가 있다", s: 2 }
          ] },
        { w: "Sea of Glass", ko: "유리 바다", tier: 3, tags: ["sea", "glass", "throne", "fire", "standing"],
          tagsKo: ["바다", "유리", "보좌", "불", "서 있음"],
          hint: "What spreads out in front of God in heaven", hintKo: "하늘에서 하나님 앞에 펼쳐진 것",
          clues: [
            { t: "still", k: "고요하다", s: 1 }, { t: "calm", k: "잔잔하다", s: 2 }, { t: "like a mirror", k: "거울 같다", s: 2 },
            { t: "before the throne", k: "보좌 앞에 있다", s: 3 }, { t: "mingled with fire", k: "불이 섞였다", s: 3 }, { t: "victors stand beside it", k: "이긴 자들이 곁에 섰다", s: 3 }
          ] },
        { w: "Twelve Gates", ko: "열두 문", tier: 2, tags: ["gates", "twelve", "angels", "tribes", "pearl"],
          tagsKo: ["문", "열둘", "천사", "지파", "진주"],
          hint: "The ways into the holy city", hintKo: "거룩한 성으로 들어가는 길목",
          clues: [
            { t: "each a pearl", k: "하나하나가 진주다", s: 3 }, { t: "named for the tribes", k: "지파들의 이름이 있다", s: 3 }, { t: "angels at each", k: "천사가 하나씩 있다", s: 3 },
            { t: "never shut", k: "닫히지 않는다", s: 3 }, { t: "three on each side", k: "사방에 셋씩 있다", s: 3 }, { t: "names written on them", k: "이름이 쓰여 있다", s: 2 }
          ] },
        { w: "Throne of God", ko: "하나님의 보좌", tier: 1, tags: ["throne", "god", "worship", "centre", "glory"],
          tagsKo: ["보좌", "하나님", "경배", "중심", "영광"],
          hint: "Where God rules from in heaven", hintKo: "하나님이 하늘에서 다스리시는 자리",
          clues: [
            { t: "glory", k: "영광", s: 1 }, { t: "worship", k: "경배", s: 2 }, { t: "seat", k: "앉는 자리", s: 2 },
            { t: "centre of the city", k: "성의 중심", s: 2 }, { t: "the lamb is there", k: "어린 양이 계신다", s: 3 }, { t: "a rainbow around it", k: "무지개가 둘렀다", s: 3 }
          ] },
        { w: "Temple of God", ko: "하나님의 성전", tier: 2, tags: ["temple", "worship", "presence", "city", "dwelling"],
          tagsKo: ["성전", "경배", "임재", "성", "거처"],
          hint: "Where people come to meet God", hintKo: "사람이 하나님을 만나러 가는 곳",
          clues: [
            { t: "dwelling", k: "거처", s: 2 }, { t: "worship", k: "경배", s: 2 }, { t: "his presence fills it", k: "임재가 가득하다", s: 2 },
            { t: "no building needed", k: "건물이 필요 없다", s: 3 }, { t: "not seen in the city", k: "성안에 보이지 않는다", s: 2 }, { t: "the lamb is it", k: "어린 양이 바로 이것", s: 3 }
          ] },
        { w: "Twelve Foundations", ko: "열두 기초석", tier: 3, tags: ["foundations", "twelve", "apostles", "stones", "wall"],
          tagsKo: ["기초", "열둘", "사도", "보석", "성벽"],
          hint: "What the walls of the holy city stand on", hintKo: "거룩한 성의 벽이 서 있는 것",
          clues: [
            { t: "jewels", k: "보석", s: 2 }, { t: "under the wall", k: "성벽 아래", s: 2 }, { t: "precious stones", k: "귀한 돌들", s: 2 },
            { t: "names of the apostles", k: "사도들의 이름", s: 3 }, { t: "the city's base", k: "성을 받친다", s: 2 }, { t: "every kind of gem", k: "각색 보석", s: 3 }
          ] },
        { w: "The Bride", ko: "신부", tier: 2, tags: ["bride", "wife", "lamb", "prepared", "city"],
          tagsKo: ["신부", "아내", "어린 양", "단장", "성"],
          hint: "The woman being married, a picture of God's people", hintKo: "결혼하는 여자, 하나님의 백성을 빗댄 말",
          clues: [
            { t: "beloved", k: "사랑받는 이", s: 1 }, { t: "prepared", k: "단장했다", s: 2 }, { t: "wedding", k: "혼인", s: 2 },
            { t: "wife of the lamb", k: "어린 양의 아내", s: 3 }, { t: "dressed in fine linen", k: "세마포를 입었다", s: 3 }, { t: "righteous acts", k: "옳은 행실", s: 3 }
          ] },
        { w: "New Heaven New Earth", ko: "새 하늘 새 땅", tier: 2, tags: ["creation", "promise", "sea", "righteousness", "vision"],
          tagsKo: ["창조", "약속", "바다", "의", "환상"],
          hint: "The world God makes at the end of Revelation", hintKo: "요한계시록 끝에 하나님이 만드시는 세상",
          clues: [
            { t: "promised", k: "약속된 것", s: 1 }, { t: "john saw it", k: "요한이 보았다", s: 2 }, { t: "no more death", k: "다시 사망이 없다", s: 2 },
            { t: "no more sea", k: "바다가 다시 없다", s: 3 }, { t: "the first passed away", k: "처음 것은 없어졌다", s: 3 }, { t: "righteousness dwells there", k: "의가 거하는 곳", s: 3 }
          ] },
        { w: "Barn", ko: "곳간", tier: 3, tags: ["harvest", "wheat", "storage", "parable", "gathering"],
          tagsKo: ["추수", "곡식", "저장", "비유", "모음"],
          hint: "Where a farmer keeps his crop", hintKo: "농부가 거둔 것을 두는 곳",
          clues: [
            { t: "storage", k: "모아 두는 곳", s: 1 }, { t: "harvest", k: "추수", s: 2 }, { t: "in a parable", k: "비유에 나온다", s: 2 },
            { t: "wheat is gathered in", k: "곡식을 모아 넣는다", s: 3 }, { t: "weeds are kept out", k: "가라지는 들어가지 못한다", s: 3 }, { t: "end of the age", k: "세상 끝", s: 3 }
          ] }
      ]
    },
    {
      id: "signs",
      name: "Mysteries, Plagues & Blessings", nameKo: "비밀과 재앙과 복",
      words: [
        { w: "Seven Seals", ko: "일곱 인", tier: 2, tags: ["seals", "scroll", "lamb", "opened", "seven"],
          tagsKo: ["인", "책", "어린 양", "떼심", "일곱"],
          hint: "What keeps the scroll in heaven shut", hintKo: "하늘의 책을 열지 못하게 하는 것",
          clues: [
            { t: "broken", k: "떼어진다", s: 2 }, { t: "on the scroll", k: "책에 있다", s: 2 }, { t: "opened one by one", k: "하나씩 열린다", s: 3 },
            { t: "only the lamb could", k: "어린 양만 하실 수 있다", s: 3 }, { t: "each brings an event", k: "하나마다 일이 일어난다", s: 2 }, { t: "in the right hand", k: "오른손에 있다", s: 3 }
          ] },
        { w: "Seven Trumpets", ko: "일곱 나팔", tier: 2, tags: ["trumpets", "angels", "sound", "judgements", "heaven"],
          tagsKo: ["나팔", "천사", "소리", "심판", "하늘"],
          hint: "What begins when the scroll is fully open", hintKo: "책이 다 열리면 시작되는 것",
          clues: [
            { t: "blast", k: "울리는 소리", s: 2 }, { t: "loud in heaven", k: "하늘에 크게 울린다", s: 2 }, { t: "sounded by angels", k: "천사들이 분다", s: 3 },
            { t: "each brings a plague", k: "하나마다 재앙이 온다", s: 3 }, { t: "after the silence", k: "고요함 뒤에", s: 3 }, { t: "woes follow them", k: "화가 뒤따른다", s: 2 }
          ] },
        { w: "Seven Bowls", ko: "일곱 대접", tier: 3, tags: ["bowls", "wrath", "poured", "angels", "plagues"],
          tagsKo: ["대접", "진노", "쏟음", "천사", "재앙"],
          hint: "The last plagues in Revelation", hintKo: "요한계시록의 마지막 재앙",
          clues: [
            { t: "golden", k: "금으로 되었다", s: 1 }, { t: "wrath", k: "진노", s: 2 }, { t: "poured out on the earth", k: "땅에 쏟는다", s: 3 },
            { t: "full of plagues", k: "재앙이 가득하다", s: 3 }, { t: "emptied one by one", k: "하나씩 비운다", s: 2 }, { t: "it is done", k: "다 되었다", s: 3 }
          ] },
        { w: "Right to eat from Tree of Life", ko: "생명나무의 과실을 먹을 권세", tier: 2, tags: ["fruit", "paradise", "reward", "ephesus", "promise"],
          tagsKo: ["열매", "낙원", "상급", "에베소", "약속"],
          hint: "A promise to Ephesus, about the garden of God", hintKo: "에베소가 받은, 하나님의 동산에 대한 약속",
          clues: [
            { t: "reward", k: "상급", s: 1 }, { t: "fruit", k: "열매", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 },
            { t: "in the paradise of god", k: "하나님의 낙원에 있다", s: 3 }, { t: "the church in ephesus", k: "에베소 교회", s: 3 }, { t: "for those with washed robes", k: "두루마기를 빤 자들", s: 3 }
          ] },
        { w: "Crown of Life", ko: "생명의 면류관", tier: 1, tags: ["head", "faithful", "reward", "smyrna", "promise"],
          tagsKo: ["머리", "충성", "상급", "서머나", "약속"],
          hint: "The prize promised to Smyrna", hintKo: "서머나에 약속된 상",
          clues: [
            { t: "honour", k: "영예", s: 1 }, { t: "worn on the head", k: "머리에 쓴다", s: 2 }, { t: "for the faithful", k: "충성한 자를 위한 것", s: 2 },
            { t: "faithful until death", k: "죽도록 충성한 자에게", s: 3 }, { t: "the church in smyrna", k: "서머나 교회", s: 3 }, { t: "after the trial", k: "시험을 견딘 뒤에", s: 3 }
          ] },
        { w: "Hidden Manna", ko: "감추었던 만나", tier: 2, tags: ["manna", "hidden", "food", "reward", "heaven"],
          tagsKo: ["만나", "감춤", "양식", "상급", "하늘"],
          hint: "A meal promised to Pergamum", hintKo: "버가모에 약속된 양식",
          clues: [
            { t: "bread", k: "떡", s: 2 }, { t: "sweet", k: "달다", s: 2 }, { t: "food from heaven", k: "하늘에서 온 양식", s: 2 },
            { t: "kept in secret", k: "비밀히 간직되었다", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 3 }, { t: "a golden jar held it", k: "금 항아리에 담겼다", s: 3 }
          ] },
        { w: "Not be hurt at all by the Second Death", ko: "둘째 사망의 해를 받지 아니함", tier: 3, tags: ["safety", "fire", "resurrection", "smyrna", "promise"],
          tagsKo: ["안전", "불", "부활", "서머나", "약속"],
          hint: "A promise to Smyrna about the final judgment", hintKo: "서머나가 받은, 마지막 심판에 대한 약속",
          clues: [
            { t: "safe", k: "안전하다", s: 1 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 }, { t: "the church in smyrna", k: "서머나 교회", s: 2 },
            { t: "lake of fire", k: "불못", s: 3 }, { t: "first resurrection", k: "첫째 부활", s: 3 }, { t: "no power over them", k: "그들을 다스리지 못한다", s: 3 }
          ] },
        { w: "White Stone", ko: "흰 돌", tier: 2, tags: ["stone", "white", "name", "reward", "hidden"],
          tagsKo: ["돌", "흰색", "이름", "상급", "감춤"],
          hint: "A gift promised to Pergamum", hintKo: "버가모에 약속된 선물",
          clues: [
            { t: "small", k: "작다", s: 1 }, { t: "reward", k: "상급", s: 2 }, { t: "given to the overcomer", k: "이기는 자에게 준다", s: 3 },
            { t: "a new name on it", k: "새 이름이 쓰여 있다", s: 3 }, { t: "only the receiver knows", k: "받는 자만 안다", s: 3 }, { t: "with the hidden manna", k: "감추었던 만나와 함께", s: 2 }
          ] },
        { w: "Iron Scepter", ko: "철장", tier: 2, tags: ["authority", "nations", "rule", "thyatira", "promise"],
          tagsKo: ["권세", "만국", "다스림", "두아디라", "약속"],
          hint: "A king's rod, promised to Thyatira", hintKo: "두아디라에 약속된, 왕의 지팡이",
          clues: [
            { t: "strong", k: "강하다", s: 1 }, { t: "authority", k: "권세", s: 2 }, { t: "held in the hand", k: "손에 잡는다", s: 2 },
            { t: "rules the nations", k: "만국을 다스린다", s: 3 }, { t: "breaks pottery", k: "질그릇을 깨뜨린다", s: 3 }, { t: "the church in thyatira", k: "두아디라 교회", s: 3 }
          ] },
        { w: "Morning Star", ko: "새벽 별", tier: 2, tags: ["light", "sky", "reward", "thyatira", "promise"],
          tagsKo: ["빛", "하늘", "상급", "두아디라", "약속"],
          hint: "A light promised to Thyatira", hintKo: "두아디라에 약속된 빛",
          clues: [
            { t: "shines", k: "빛난다", s: 1 }, { t: "in the sky", k: "하늘에 있다", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 },
            { t: "seen before sunrise", k: "해 뜨기 전에 보인다", s: 3 }, { t: "the church in thyatira", k: "두아디라 교회", s: 3 }, { t: "with authority over nations", k: "만국을 다스리는 권세와 함께", s: 3 }
          ] },
        { w: "Dressed in White", ko: "흰 옷을 입음", tier: 2, tags: ["clothing", "clean", "worthy", "sardis", "promise"],
          tagsKo: ["의복", "깨끗함", "합당함", "사데", "약속"],
          hint: "How the faithful in Sardis walk with Jesus", hintKo: "사데의 신실한 이들이 예수님과 다니는 모습",
          clues: [
            { t: "clean", k: "깨끗하다", s: 1 }, { t: "robe", k: "두루마기", s: 2 }, { t: "walk with him", k: "그와 함께 다닌다", s: 2 },
            { t: "never soiled", k: "더럽히지 않았다", s: 3 }, { t: "washed in the blood", k: "피에 씻었다", s: 3 }, { t: "the church in sardis", k: "사데 교회", s: 3 }
          ] },
        { w: "Name written in the Book of Life", ko: "생명책에 기록된 이름", tier: 1, tags: ["record", "lamb", "judgement", "sardis", "promise"],
          tagsKo: ["명단", "어린 양", "심판", "사데", "약속"],
          hint: "What Jesus' own people have in heaven", hintKo: "예수님께 속한 사람이 하늘에 가진 것",
          clues: [
            { t: "known in heaven", k: "하늘에서 안다", s: 1 }, { t: "belongs to the lamb", k: "어린 양에게 속한다", s: 2 }, { t: "the church in sardis", k: "사데 교회", s: 2 },
            { t: "never blotted out", k: "지워지지 않는다", s: 3 }, { t: "may enter the city", k: "성에 들어간다", s: 3 }, { t: "searched at the judgement", k: "심판 때 찾아본다", s: 3 }
          ] },
        { w: "Pillar in the Temple of God", ko: "하나님 성전의 기둥", tier: 2, tags: ["building", "strength", "overcomer", "philadelphia", "promise"],
          tagsKo: ["건물", "든든함", "이기는 자", "빌라델비아", "약속"],
          hint: "A promise to Philadelphia: a lasting place with God", hintKo: "빌라델비아가 받은, 늘 하나님 곁에 있을 약속",
          clues: [
            { t: "firm", k: "든든하다", s: 1 }, { t: "holds up a building", k: "건물을 받친다", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 },
            { t: "never goes out again", k: "다시 나가지 않는다", s: 3 }, { t: "the church in philadelphia", k: "빌라델비아 교회", s: 3 }, { t: "three names on it", k: "세 가지가 쓰인다", s: 3 }
          ] },
        { w: "Name of God, New Jerusalem, and Jesus’ new name written on him", ko: "하나님의 이름과 새 예루살렘의 이름과 예수님의 새 이름이 기록됨", tier: 3, tags: ["identity", "three", "city", "philadelphia", "promise"],
          tagsKo: ["신분", "셋", "성", "빌라델비아", "약속"],
          hint: "A promise to Philadelphia: you belong to God", hintKo: "빌라델비아가 받은, 하나님께 속한다는 약속",
          clues: [
            { t: "identity", k: "신분", s: 1 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 }, { t: "the church in philadelphia", k: "빌라델비아 교회", s: 2 },
            { t: "three of them together", k: "셋이 함께 있다", s: 3 }, { t: "given to the pillar", k: "기둥이 받는다", s: 3 }, { t: "a city coming down", k: "내려오는 성", s: 3 }
          ] },
        { w: "Right to sit on Jesus’ throne", ko: "예수님의 보좌에 함께 앉을 권세", tier: 2, tags: ["reigning", "father", "overcomer", "laodicea", "promise"],
          tagsKo: ["왕노릇", "아버지", "이기는 자", "라오디게아", "약속"],
          hint: "The last promise to the seven churches", hintKo: "일곱 교회가 받은 마지막 약속",
          clues: [
            { t: "honour", k: "영예", s: 1 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 }, { t: "reign with him", k: "그와 더불어 왕노릇", s: 2 },
            { t: "the church in laodicea", k: "라오디게아 교회", s: 3 }, { t: "just as he overcame", k: "그가 이기신 것같이", s: 3 }, { t: "as with his father", k: "아버지와 하신 것같이", s: 3 }
          ] },
        { w: "Mystery of the 7 Stars 7 Golden Lampstands", ko: "일곱 별과 일곱 금 촛대의 비밀", tier: 3, tags: ["churches", "angels", "hand", "patmos", "vision"],
          tagsKo: ["교회", "사자", "손", "밧모", "환상"],
          hint: "Jesus tells John the meaning of what he sees", hintKo: "요한이 보는 것의 뜻을 예수님이 알려 주신 것",
          clues: [
            { t: "explained", k: "풀어 주셨다", s: 1 }, { t: "john saw it", k: "요한이 보았다", s: 2 }, { t: "he walks among them", k: "그 사이로 다니신다", s: 2 },
            { t: "in his right hand", k: "오른손에 있다", s: 3 }, { t: "angels and churches", k: "사자와 교회", s: 3 }, { t: "seen on patmos", k: "밧모 섬에서 보았다", s: 3 }
          ] },
        { w: "Mystery of the Beast with 7 Heads and 10 Horns", ko: "일곱 머리와 열 뿔 가진 짐승의 비밀", tier: 3, tags: ["scarlet", "woman", "kings", "abyss", "war"],
          tagsKo: ["붉은 빛", "여자", "왕", "무저갱", "싸움"],
          hint: "An angel explains the enemy to John", hintKo: "천사가 요한에게 원수를 풀어 설명한 것",
          clues: [
            { t: "astonishing", k: "기이하다", s: 1 }, { t: "scarlet", k: "붉은 빛", s: 2 }, { t: "wars against the lamb", k: "어린 양과 싸운다", s: 2 },
            { t: "a woman rides it", k: "여자가 탔다", s: 3 }, { t: "mountains and kings", k: "산과 왕", s: 3 }, { t: "out of the abyss", k: "무저갱에서 올라온다", s: 3 }
          ] },
        { w: "Mystery of the Last 7th Trumpet", ko: "마지막 일곱째 나팔의 비밀", tier: 3, tags: ["sound", "angel", "heaven", "kingdom", "prophets"],
          tagsKo: ["소리", "천사", "하늘", "나라", "선지자"],
          hint: "God's plan, completed at the last signal", hintKo: "마지막 신호에 다 이루어지는 하나님의 뜻",
          clues: [
            { t: "sound", k: "소리", s: 1 }, { t: "an angel sounds it", k: "천사가 분다", s: 2 }, { t: "it will be accomplished", k: "이루어진다", s: 2 },
            { t: "told to the prophets", k: "선지자들에게 전하셨다", s: 3 }, { t: "loud voices in heaven", k: "하늘에 큰 음성들", s: 3 }, { t: "kingdom of our lord", k: "우리 주의 나라", s: 3 }
          ] }
      ]
    }
  ],
  // Two more choices beside the topics (the owner, 26 Dec 2026): Random draws one of
  // them when a round is dealt, All deals from every word above. Their words are
  // found by impCategoryById (impostor.html), so a new topic joins by itself.
  mix: [{ id: "random", name: "Random", nameKo: "무작위" }, { id: "all", name: "All", nameKo: "전체" }],
  moved: { churches: "places" },
  retired: [
    { w: "Mercy Seat", ko: "속죄소", tier: 2, tags: ["gold", "lid", "atonement", "cherubim", "blood"], tagsKo: ["금", "덮개", "속죄", "그룹", "피"] },
    { w: "Holy of Holies", ko: "지성소", tier: 2, tags: ["room", "innermost", "priest", "once", "sacred"], tagsKo: ["방", "가장 안쪽", "제사장", "한 번", "거룩"] },
    { w: "Bronze Altar", ko: "놋제단", tier: 2, tags: ["altar", "bronze", "sacrifice", "fire", "courtyard"], tagsKo: ["제단", "놋", "제사", "불", "뜰"] },
    { w: "Table of Showbread", ko: "진설병 상", tier: 3, tags: ["table", "bread", "twelve", "priests", "sabbath"], tagsKo: ["식탁", "떡", "열둘", "제사장", "안식일"] },
    { w: "Laver", ko: "물두멍", tier: 3, tags: ["bronze", "water", "washing", "priests", "basin"], tagsKo: ["놋", "물", "씻음", "제사장", "대야"] },
    { w: "Aaron's Rod", ko: "아론의 지팡이", tier: 3, tags: ["rod", "almond", "budded", "aaron", "sign"], tagsKo: ["막대기", "살구", "싹", "아론", "표징"] },
    { w: "Ten Commandments", ko: "십계명", tier: 1, tags: ["stone", "law", "moses", "tablets", "commands"], tagsKo: ["돌", "율법", "모세", "돌판", "명령"] },
    { w: "Breastplate", ko: "흉패", tier: 3, tags: ["priest", "stones", "twelve", "chest", "gold"], tagsKo: ["제사장", "보석", "열둘", "가슴", "금"] },
    { w: "New Jerusalem", ko: "새 예루살렘", tier: 1, tags: ["city", "heaven", "bride", "descending", "holy"], tagsKo: ["성", "하늘", "신부", "내려옴", "거룩"] },
    { w: "River of Life", ko: "생명수 강", tier: 2, tags: ["river", "water", "throne", "clear", "life"], tagsKo: ["강", "물", "보좌", "맑음", "생명"] },
    { w: "Jasper Wall", ko: "벽옥 성곽", tier: 3, tags: ["wall", "jasper", "stone", "city", "great"], tagsKo: ["성벽", "벽옥", "보석", "성", "크고 높음"] },
    { w: "Golden Street", ko: "황금 길", tier: 3, tags: ["street", "gold", "transparent", "city", "walking"], tagsKo: ["길", "금", "투명", "성", "걸음"] },
    { w: "Two Witnesses", ko: "두 증인", tier: 2, tags: ["witnesses", "two", "prophecy", "sackcloth", "jerusalem"], tagsKo: ["증인", "둘", "예언", "베옷", "예루살렘"] },
    { w: "New Name", ko: "새 이름", tier: 3, tags: ["name", "new", "written", "forehead", "identity"], tagsKo: ["이름", "새것", "기록", "이마", "신분"] },
    { w: "Book of Life", ko: "생명책", tier: 1, tags: ["book", "life", "names", "lamb", "judgement"], tagsKo: ["책", "생명", "이름", "어린 양", "심판"] },
    { w: "Seal of God", ko: "하나님의 인", tier: 2, tags: ["seal", "forehead", "servants", "protection", "god"], tagsKo: ["인", "이마", "종", "보호", "하나님"] },
    { w: "The Harvest", ko: "추수", tier: 2, tags: ["harvest", "earth", "ripe", "angels", "sickle"], tagsKo: ["추수", "땅", "익음", "천사", "낫"] },
    { w: "Firstfruits", ko: "처음 익은 열매", tier: 3, tags: ["firstfruits", "lamb", "redeemed", "multitude", "offering"], tagsKo: ["첫 소산", "어린 양", "구속", "무리", "제물"] },
    { w: "144,000", ko: "십사만 사천", tier: 2, tags: ["number", "sealed", "tribes", "multitude", "standing"], tagsKo: ["수", "인맞음", "지파", "무리", "서 있음"] }
  ]
};
// Each word, and each clue, knows its own topic: for the bots, when all the words are on the board.
window.IMPOSTOR_BANK.categories.forEach(function(c){ c.words.forEach(function(w){ w.home = c.id; w.clues.forEach(function(x){ x.home = c.id; }); }); });
