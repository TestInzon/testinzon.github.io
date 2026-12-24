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
// play can never sit in the bank. Lampstand is deliberately NOT
// a word here (the owner's ruling, 18 Dec 2026: the lampstands
// represent the chosen people who betrayed — refrained from in
// the Project's imagery, and kept out of the bank too).
//
// This is a STARTER bank (4 categories × 12 words). Add a word by
// adding an entry; add a category by adding to `categories`.
// The lobby offers every category here plus a random pick.
window.IMPOSTOR_BANK = {
  categories: [
    {
      id: "titles",
      name: "Names & Titles of Jesus", nameKo: "예수님의 이름과 칭호",
      words: [
        { w: "Morningstar", ko: "새벽별", tier: 2, tags: ["light", "morning", "sky", "title", "promise"],
          tagsKo: ["빛", "아침", "하늘", "칭호", "약속"],
          clues: [
            { t: "shines", k: "빛난다", s: 1 }, { t: "bright", k: "밝은 빛", s: 2 }, { t: "first light of day", k: "하루의 첫 빛", s: 2 },
            { t: "seen before sunrise", k: "해 뜨기 전에 보인다", s: 3 }, { t: "heralds the dawn", k: "동틀 때를 알린다", s: 3 }, { t: "in the sky", k: "하늘에 있다", s: 1 }
          ] },
        { w: "Alpha and Omega", ko: "알파와 오메가", tier: 1, tags: ["beginning", "end", "letters", "greek", "eternity"],
          tagsKo: ["시작", "끝", "글자", "헬라어", "영원"],
          clues: [
            { t: "eternal", k: "영원하신 분", s: 1 }, { t: "first and last", k: "처음과 나중", s: 2 }, { t: "starts and finishes", k: "시작하고 마치신다", s: 2 },
            { t: "two greek letters", k: "헬라어 두 글자", s: 3 }, { t: "from start to finish", k: "처음부터 끝까지", s: 3 }, { t: "no one before him", k: "그보다 앞선 이가 없다", s: 2 }
          ] },
        { w: "Lamb of God", ko: "하나님의 어린 양", tier: 1, tags: ["sacrifice", "animal", "passover", "gentle", "sin"],
          tagsKo: ["희생", "동물", "유월절", "온유", "죄"],
          clues: [
            { t: "meek", k: "온유하다", s: 1 }, { t: "offered up", k: "제물로 드려졌다", s: 2 }, { t: "woolly", k: "털이 있다", s: 2 },
            { t: "takes away sin", k: "세상 죄를 지고 간다", s: 3 }, { t: "led to slaughter", k: "도수장으로 끌려갔다", s: 3 }, { t: "spotless", k: "흠이 없다", s: 2 }
          ] },
        { w: "King of Kings", ko: "만왕의 왕", tier: 1, tags: ["royalty", "crown", "authority", "throne", "ruler"],
          tagsKo: ["존귀", "면류관", "권세", "보좌", "통치자"],
          clues: [
            { t: "royal", k: "존귀하다", s: 1 }, { t: "majesty", k: "위엄", s: 2 }, { t: "crowned", k: "면류관을 쓰셨다", s: 2 },
            { t: "rules over rulers", k: "통치자들을 다스리신다", s: 3 }, { t: "above every ruler", k: "모든 권세 위에 계신다", s: 3 }, { t: "on his thigh", k: "다리에 쓴 이름", s: 3 }
          ] },
        { w: "Lion of Judah", ko: "유대 지파의 사자", tier: 2, tags: ["animal", "tribe", "strength", "roar", "king"],
          tagsKo: ["동물", "지파", "힘", "포효", "왕"],
          clues: [
            { t: "fierce", k: "사납다", s: 1 }, { t: "roars", k: "울부짖는다", s: 2 }, { t: "mane", k: "갈기", s: 2 },
            { t: "king of beasts", k: "짐승의 왕", s: 2 }, { t: "of the tribe", k: "한 족속에서 나셨다", s: 3 }, { t: "can open the scroll", k: "책을 펴실 수 있다", s: 3 }
          ] },
        { w: "Bridegroom", ko: "신랑", tier: 2, tags: ["wedding", "bride", "feast", "waiting", "joy"],
          tagsKo: ["혼인", "신부", "잔치", "기다림", "기쁨"],
          clues: [
            { t: "celebration", k: "축하", s: 1 }, { t: "wedding", k: "혼인", s: 2 }, { t: "feast", k: "잔치", s: 2 },
            { t: "comes for his beloved", k: "사랑하는 이를 데리러 온다", s: 3 }, { t: "she waits for him", k: "그녀가 기다린다", s: 3 }, { t: "oil lamps ready", k: "등과 기름을 준비한다", s: 3 }
          ] },
        { w: "Root of David", ko: "다윗의 뿌리", tier: 3, tags: ["david", "root", "lineage", "plant", "king"],
          tagsKo: ["다윗", "뿌리", "혈통", "식물", "왕"],
          clues: [
            { t: "ancient", k: "오래되었다", s: 1 }, { t: "lineage", k: "혈통", s: 2 }, { t: "planted", k: "심겼다", s: 2 },
            { t: "from the king's family", k: "왕의 집안에서", s: 3 }, { t: "grows from a stump", k: "줄기에서 싹이 난다", s: 3 }, { t: "offspring", k: "자손", s: 2 }
          ] },
        { w: "The Amen", ko: "아멘", tier: 3, tags: ["prayer", "end", "agreement", "truth", "word"],
          tagsKo: ["기도", "끝", "동의", "진실", "말"],
          clues: [
            { t: "truthful", k: "진실하다", s: 1 }, { t: "agreement", k: "동의", s: 2 }, { t: "said at the end", k: "끝에 하는 말", s: 3 },
            { t: "so be it", k: "그렇게 되기를", s: 3 }, { t: "seals the prayer", k: "기도를 맺는다", s: 3 }, { t: "faithful witness", k: "충성된 증인", s: 2 }
          ] },
        { w: "Son of God", ko: "하나님의 아들", tier: 1, tags: ["son", "father", "heaven", "beloved", "divine"],
          tagsKo: ["아들", "아버지", "하늘", "사랑", "신성"],
          clues: [
            { t: "heaven", k: "하늘", s: 1 }, { t: "beloved", k: "사랑받는 분", s: 2 }, { t: "divine", k: "신성", s: 2 },
            { t: "the father's own", k: "아버지께 속한 분", s: 2 }, { t: "only begotten", k: "독생자", s: 3 }, { t: "voice from heaven", k: "하늘에서 난 소리", s: 3 }
          ] },
        { w: "Immanuel", ko: "임마누엘", tier: 2, tags: ["name", "birth", "presence", "prophecy", "hebrew"],
          tagsKo: ["이름", "탄생", "함께하심", "예언", "히브리어"],
          clues: [
            { t: "present", k: "함께 계신다", s: 1 }, { t: "hebrew", k: "히브리어", s: 2 }, { t: "name from prophecy", k: "예언에 나온 이름", s: 2 },
            { t: "god with us", k: "하나님이 우리와 함께", s: 3 }, { t: "born of a virgin", k: "처녀에게서 나셨다", s: 3 }, { t: "a sign to ahaz", k: "아하스에게 준 징조", s: 3 }
          ] },
        { w: "Word of God", ko: "하나님의 말씀", tier: 2, tags: ["word", "sword", "mouth", "name", "written"],
          tagsKo: ["말씀", "검", "입", "이름", "기록"],
          clues: [
            { t: "spoken", k: "선포된다", s: 1 }, { t: "scripture", k: "성경", s: 2 }, { t: "sharper than swords", k: "검보다 예리하다", s: 2 },
            { t: "the rider's name", k: "백마 탄 자의 이름", s: 3 }, { t: "came from his mouth", k: "그의 입에서 나온다", s: 3 }, { t: "robe dipped in blood", k: "피 뿌린 옷", s: 3 }
          ] },
        { w: "True Witness", ko: "참된 증인", tier: 3, tags: ["witness", "truth", "testimony", "faithful", "court"],
          tagsKo: ["증인", "진실", "증거", "충성", "법정"],
          clues: [
            { t: "faithful", k: "충성되다", s: 1 }, { t: "reliable", k: "믿을 만하다", s: 2 }, { t: "never lies", k: "거짓말하지 않는다", s: 2 },
            { t: "testimony", k: "증언", s: 2 }, { t: "stands and testifies", k: "서서 증거한다", s: 3 }, { t: "firstborn from the dead", k: "죽은 자들 가운데서 먼저 나셨다", s: 3 }
          ] }
      ]
    },
    {
      id: "tabernacle",
      name: "Things in the Tabernacle", nameKo: "성막 안의 것들",
      words: [
        { w: "Ark of the Covenant", ko: "언약궤", tier: 1, tags: ["box", "gold", "covenant", "carried", "holy"],
          tagsKo: ["상자", "금", "언약", "메고 감", "거룩"],
          clues: [
            { t: "sacred", k: "거룩하다", s: 1 }, { t: "golden", k: "금으로 쌌다", s: 2 }, { t: "chest", k: "상자", s: 2 },
            { t: "carried on poles", k: "채로 멘다", s: 3 }, { t: "the tablets rest inside", k: "돌판이 안에 있다", s: 3 }, { t: "never touched", k: "만지면 안 된다", s: 2 }
          ] },
        { w: "Mercy Seat", ko: "속죄소", tier: 2, tags: ["gold", "lid", "atonement", "cherubim", "blood"],
          tagsKo: ["금", "덮개", "속죄", "그룹", "피"],
          clues: [
            { t: "golden", k: "금으로 만들었다", s: 1 }, { t: "atonement", k: "죄를 덮는다", s: 2 }, { t: "lid of the ark", k: "궤의 덮개", s: 3 },
            { t: "blood sprinkled here", k: "피를 뿌리는 곳", s: 3 }, { t: "between the cherubim", k: "두 그룹 사이", s: 3 }, { t: "god spoke there", k: "하나님이 거기서 말씀하셨다", s: 2 }
          ] },
        { w: "Veil", ko: "휘장", tier: 2, tags: ["curtain", "separation", "torn", "temple", "colours"],
          tagsKo: ["커튼", "구분", "찢어짐", "성전", "색실"],
          clues: [
            { t: "curtain", k: "커튼", s: 2 }, { t: "barrier", k: "가로막는다", s: 2 }, { t: "torn in two", k: "둘로 찢어졌다", s: 3 },
            { t: "kept people out", k: "사람이 못 들어갔다", s: 2 }, { t: "blue and purple", k: "청색 자색 실", s: 3 }, { t: "thick woven work", k: "두껍게 짠 것", s: 2 }
          ] },
        { w: "Holy of Holies", ko: "지성소", tier: 2, tags: ["room", "innermost", "priest", "once", "sacred"],
          tagsKo: ["방", "가장 안쪽", "제사장", "한 번", "거룩"],
          clues: [
            { t: "sacred", k: "거룩하다", s: 1 }, { t: "hidden", k: "가려져 있다", s: 2 }, { t: "innermost room", k: "가장 안쪽 방", s: 3 },
            { t: "entered once a year", k: "일 년에 한 번", s: 3 }, { t: "high priest only", k: "대제사장만 들어간다", s: 3 }, { t: "behind the curtain", k: "커튼 뒤", s: 2 }
          ] },
        { w: "Bronze Altar", ko: "놋제단", tier: 2, tags: ["altar", "bronze", "sacrifice", "fire", "courtyard"],
          tagsKo: ["제단", "놋", "제사", "불", "뜰"],
          clues: [
            { t: "sacrifice", k: "제사", s: 1 }, { t: "fire", k: "불", s: 2 }, { t: "where offerings burned", k: "제물을 태우는 곳", s: 3 },
            { t: "stood in the courtyard", k: "뜰에 서 있다", s: 3 }, { t: "horns at its corners", k: "모퉁이마다 뿔", s: 3 }, { t: "smoke rose daily", k: "날마다 연기가 올랐다", s: 2 }
          ] },
        { w: "Altar of Incense", ko: "분향단", tier: 3, tags: ["altar", "incense", "prayer", "fragrance", "gold"],
          tagsKo: ["제단", "향", "기도", "향기", "금"],
          clues: [
            { t: "golden", k: "금으로 입혔다", s: 1 }, { t: "fragrance", k: "향기", s: 2 }, { t: "smoke", k: "연기", s: 2 },
            { t: "prayers rising", k: "기도가 올라간다", s: 2 }, { t: "burned morning and evening", k: "아침저녁으로 태운다", s: 3 }, { t: "before the veil", k: "휘장 앞", s: 3 }
          ] },
        { w: "Table of Showbread", ko: "진설병 상", tier: 3, tags: ["table", "bread", "twelve", "priests", "sabbath"],
          tagsKo: ["식탁", "떡", "열둘", "제사장", "안식일"],
          clues: [
            { t: "bread", k: "떡", s: 2 }, { t: "twelve loaves", k: "떡 열두 덩이", s: 3 }, { t: "eaten by priests", k: "제사장이 먹는다", s: 3 },
            { t: "fresh every sabbath", k: "안식일마다 새것으로", s: 3 }, { t: "stood in the holy place", k: "성소에 있다", s: 2 }, { t: "golden dishes", k: "금 그릇", s: 2 }
          ] },
        { w: "Laver", ko: "물두멍", tier: 3, tags: ["bronze", "water", "washing", "priests", "basin"],
          tagsKo: ["놋", "물", "씻음", "제사장", "대야"],
          clues: [
            { t: "water", k: "물을 담는다", s: 2 }, { t: "washing", k: "씻는다", s: 2 }, { t: "basin", k: "대야", s: 2 },
            { t: "priests washed here", k: "제사장이 씻는 곳", s: 3 }, { t: "made from mirrors", k: "거울로 만들었다", s: 3 }, { t: "hands and feet", k: "손과 발", s: 3 }
          ] },
        { w: "Aaron's Rod", ko: "아론의 지팡이", tier: 3, tags: ["rod", "almond", "budded", "aaron", "sign"],
          tagsKo: ["막대기", "살구", "싹", "아론", "표징"],
          clues: [
            { t: "staff", k: "막대기", s: 2 }, { t: "wooden", k: "나무로 되었다", s: 1 }, { t: "budded overnight", k: "하룻밤에 싹이 났다", s: 3 },
            { t: "almonds", k: "살구 열매", s: 3 }, { t: "a sign to rebels", k: "패역한 자에 대한 표징", s: 3 }, { t: "kept as a reminder", k: "간직하여 기억하게 한다", s: 2 }
          ] },
        { w: "Ten Commandments", ko: "십계명", tier: 1, tags: ["stone", "law", "moses", "tablets", "commands"],
          tagsKo: ["돌", "율법", "모세", "돌판", "명령"],
          clues: [
            { t: "law", k: "율법", s: 2 }, { t: "tablets", k: "돌판", s: 2 }, { t: "written on stone", k: "돌에 새겼다", s: 3 },
            { t: "given to moses", k: "모세가 받았다", s: 3 }, { t: "rules for life", k: "삶의 규칙", s: 2 }, { t: "finger of god", k: "하나님이 친히 쓰셨다", s: 3 }
          ] },
        { w: "Cherubim", ko: "그룹", tier: 2, tags: ["angels", "wings", "gold", "guardians", "ark"],
          tagsKo: ["천사", "날개", "금", "지킴", "궤"],
          clues: [
            { t: "angels", k: "천사", s: 1 }, { t: "wings", k: "날개", s: 2 }, { t: "golden", k: "금으로 만들었다", s: 2 },
            { t: "guard the way", k: "길을 지킨다", s: 2 }, { t: "over the ark", k: "궤 위에 있다", s: 3 }, { t: "faces turned down", k: "얼굴이 아래를 향한다", s: 3 }
          ] },
        { w: "Breastplate", ko: "흉패", tier: 3, tags: ["priest", "stones", "twelve", "chest", "gold"],
          tagsKo: ["제사장", "보석", "열둘", "가슴", "금"],
          clues: [
            { t: "jewels", k: "보석", s: 2 }, { t: "colourful", k: "알록달록하다", s: 1 }, { t: "worn by the priest", k: "제사장이 붙인다", s: 2 },
            { t: "twelve stones", k: "열두 보석", s: 3 }, { t: "over the heart", k: "가슴 위에", s: 3 }, { t: "names of the tribes", k: "지파들의 이름", s: 3 }
          ] }
      ]
    },
    {
      id: "jerusalem",
      name: "The New Jerusalem", nameKo: "새 예루살렘",
      words: [
        { w: "New Jerusalem", ko: "새 예루살렘", tier: 1, tags: ["city", "heaven", "bride", "descending", "holy"],
          tagsKo: ["성", "하늘", "신부", "내려옴", "거룩"],
          clues: [
            { t: "holy", k: "거룩하다", s: 1 }, { t: "city", k: "성", s: 2 }, { t: "comes down from heaven", k: "하늘에서 내려온다", s: 3 },
            { t: "prepared as a bride", k: "신부처럼 단장했다", s: 3 }, { t: "god dwells there", k: "하나님이 거기 거하신다", s: 2 }, { t: "no more tears", k: "눈물이 없는 곳", s: 2 }
          ] },
        { w: "Mount Zion", ko: "시온 산", tier: 2, tags: ["mountain", "city", "god", "gathering", "height"],
          tagsKo: ["산", "성", "하나님", "모임", "높음"],
          clues: [
            { t: "promised", k: "약속된 곳", s: 1 }, { t: "holy hill", k: "거룩한 언덕", s: 2 }, { t: "heights", k: "높은 곳", s: 2 },
            { t: "where god gathers his own", k: "하나님이 백성을 모으시는 곳", s: 2 }, { t: "city on a hill", k: "언덕 위의 성", s: 2 }, { t: "the lamb stands there", k: "어린 양이 서 계신다", s: 3 }
          ] },
        { w: "Tree of Life", ko: "생명나무", tier: 1, tags: ["tree", "fruit", "leaves", "healing", "river"],
          tagsKo: ["나무", "열매", "잎사귀", "치료", "강"],
          clues: [
            { t: "garden", k: "동산", s: 1 }, { t: "fruit", k: "열매", s: 2 }, { t: "by the river", k: "강가에 있다", s: 2 },
            { t: "leaves for healing", k: "잎사귀로 치료한다", s: 3 }, { t: "twelve kinds of fruit", k: "열두 가지 열매", s: 3 }, { t: "guarded by a sword", k: "화염검이 지킨다", s: 3 }
          ] },
        { w: "River of Life", ko: "생명수 강", tier: 2, tags: ["river", "water", "throne", "clear", "life"],
          tagsKo: ["강", "물", "보좌", "맑음", "생명"],
          clues: [
            { t: "living", k: "살아 있다", s: 1 }, { t: "water", k: "물이 흐른다", s: 2 }, { t: "flows from the throne", k: "보좌에서 흘러나온다", s: 3 },
            { t: "clear as crystal", k: "수정같이 맑다", s: 3 }, { t: "runs down the street", k: "길 가운데로 흐른다", s: 3 }, { t: "trees on both banks", k: "좌우에 나무가 있다", s: 2 }
          ] },
        { w: "Jasper Wall", ko: "벽옥 성곽", tier: 3, tags: ["wall", "jasper", "stone", "city", "great"],
          tagsKo: ["성벽", "벽옥", "보석", "성", "크고 높음"],
          clues: [
            { t: "shining", k: "빛난다", s: 1 }, { t: "around the city", k: "성을 두르고 있다", s: 2 }, { t: "precious stone", k: "보석", s: 2 },
            { t: "great and high", k: "크고 높다", s: 2 }, { t: "guards the city", k: "성을 지킨다", s: 2 }, { t: "measured by an angel", k: "천사가 재었다", s: 3 }
          ] },
        { w: "Sea of Glass", ko: "유리 바다", tier: 3, tags: ["sea", "glass", "throne", "fire", "standing"],
          tagsKo: ["바다", "유리", "보좌", "불", "서 있음"],
          clues: [
            { t: "still", k: "고요하다", s: 1 }, { t: "calm", k: "잔잔하다", s: 2 }, { t: "like a mirror", k: "거울 같다", s: 2 },
            { t: "before the throne", k: "보좌 앞에 있다", s: 3 }, { t: "mingled with fire", k: "불이 섞였다", s: 3 }, { t: "victors stand beside it", k: "이긴 자들이 곁에 섰다", s: 3 }
          ] },
        { w: "Twelve Gates", ko: "열두 문", tier: 2, tags: ["gates", "twelve", "angels", "tribes", "pearl"],
          tagsKo: ["문", "열둘", "천사", "지파", "진주"],
          clues: [
            { t: "each a pearl", k: "하나하나가 진주다", s: 3 }, { t: "named for the tribes", k: "지파들의 이름이 있다", s: 3 }, { t: "angels at each", k: "천사가 하나씩 있다", s: 3 },
            { t: "never shut", k: "닫히지 않는다", s: 3 }, { t: "three on each side", k: "사방에 셋씩 있다", s: 3 }, { t: "names written on them", k: "이름이 쓰여 있다", s: 2 }
          ] },
        { w: "Golden Street", ko: "황금 길", tier: 3, tags: ["street", "gold", "transparent", "city", "walking"],
          tagsKo: ["길", "금", "투명", "성", "걸음"],
          clues: [
            { t: "precious", k: "귀하다", s: 1 }, { t: "through the city", k: "성을 지나간다", s: 2 }, { t: "you walk on it", k: "그 위를 걷는다", s: 2 },
            { t: "main road of the city", k: "성의 큰 도로", s: 2 }, { t: "transparent shine", k: "투명하게 빛난다", s: 3 }, { t: "pure as glass", k: "유리같이 맑다", s: 3 }
          ] },
        { w: "Throne of God", ko: "하나님의 보좌", tier: 1, tags: ["throne", "god", "worship", "centre", "glory"],
          tagsKo: ["보좌", "하나님", "경배", "중심", "영광"],
          clues: [
            { t: "glory", k: "영광", s: 1 }, { t: "worship", k: "경배", s: 2 }, { t: "seat", k: "앉는 자리", s: 2 },
            { t: "centre of the city", k: "성의 중심", s: 2 }, { t: "the lamb is there", k: "어린 양이 계신다", s: 3 }, { t: "a rainbow around it", k: "무지개가 둘렀다", s: 3 }
          ] },
        { w: "Temple of God", ko: "하나님의 성전", tier: 2, tags: ["temple", "worship", "presence", "city", "dwelling"],
          tagsKo: ["성전", "경배", "임재", "성", "거처"],
          clues: [
            { t: "dwelling", k: "거처", s: 2 }, { t: "worship", k: "경배", s: 2 }, { t: "his presence fills it", k: "임재가 가득하다", s: 2 },
            { t: "no building needed", k: "건물이 필요 없다", s: 3 }, { t: "not seen in the city", k: "성안에 보이지 않는다", s: 2 }, { t: "the lamb is it", k: "어린 양이 바로 이것", s: 3 }
          ] },
        { w: "Twelve Foundations", ko: "열두 기초석", tier: 3, tags: ["foundations", "twelve", "apostles", "stones", "wall"],
          tagsKo: ["기초", "열둘", "사도", "보석", "성벽"],
          clues: [
            { t: "jewels", k: "보석", s: 2 }, { t: "under the wall", k: "성벽 아래", s: 2 }, { t: "precious stones", k: "귀한 돌들", s: 2 },
            { t: "names of the apostles", k: "사도들의 이름", s: 3 }, { t: "the city's base", k: "성을 받친다", s: 2 }, { t: "every kind of gem", k: "각색 보석", s: 3 }
          ] },
        { w: "The Bride", ko: "신부", tier: 2, tags: ["bride", "wife", "lamb", "prepared", "city"],
          tagsKo: ["신부", "아내", "어린 양", "단장", "성"],
          clues: [
            { t: "beloved", k: "사랑받는 이", s: 1 }, { t: "prepared", k: "단장했다", s: 2 }, { t: "wedding", k: "혼인", s: 2 },
            { t: "wife of the lamb", k: "어린 양의 아내", s: 3 }, { t: "dressed in fine linen", k: "세마포를 입었다", s: 3 }, { t: "righteous acts", k: "옳은 행실", s: 3 }
          ] }
      ]
    },
    {
      id: "signs",
      name: "Seals, Signs & Wonders", nameKo: "인과 표적과 이적",
      words: [
        { w: "Seven Seals", ko: "일곱 인", tier: 2, tags: ["seals", "scroll", "lamb", "opened", "seven"],
          tagsKo: ["인", "책", "어린 양", "떼심", "일곱"],
          clues: [
            { t: "broken", k: "떼어진다", s: 2 }, { t: "on the scroll", k: "책에 있다", s: 2 }, { t: "opened one by one", k: "하나씩 열린다", s: 3 },
            { t: "only the lamb could", k: "어린 양만 하실 수 있다", s: 3 }, { t: "each brings an event", k: "하나마다 일이 일어난다", s: 2 }, { t: "in the right hand", k: "오른손에 있다", s: 3 }
          ] },
        { w: "Seven Trumpets", ko: "일곱 나팔", tier: 2, tags: ["trumpets", "angels", "sound", "judgements", "heaven"],
          tagsKo: ["나팔", "천사", "소리", "심판", "하늘"],
          clues: [
            { t: "blast", k: "울리는 소리", s: 2 }, { t: "loud in heaven", k: "하늘에 크게 울린다", s: 2 }, { t: "sounded by angels", k: "천사들이 분다", s: 3 },
            { t: "each brings a plague", k: "하나마다 재앙이 온다", s: 3 }, { t: "after the silence", k: "고요함 뒤에", s: 3 }, { t: "woes follow them", k: "화가 뒤따른다", s: 2 }
          ] },
        { w: "Seven Bowls", ko: "일곱 대접", tier: 3, tags: ["bowls", "wrath", "poured", "angels", "plagues"],
          tagsKo: ["대접", "진노", "쏟음", "천사", "재앙"],
          clues: [
            { t: "golden", k: "금으로 되었다", s: 1 }, { t: "wrath", k: "진노", s: 2 }, { t: "poured out on the earth", k: "땅에 쏟는다", s: 3 },
            { t: "full of plagues", k: "재앙이 가득하다", s: 3 }, { t: "emptied one by one", k: "하나씩 비운다", s: 2 }, { t: "it is done", k: "다 되었다", s: 3 }
          ] },
        { w: "Two Witnesses", ko: "두 증인", tier: 2, tags: ["witnesses", "two", "prophecy", "sackcloth", "jerusalem"],
          tagsKo: ["증인", "둘", "예언", "베옷", "예루살렘"],
          clues: [
            { t: "pair", k: "한 쌍", s: 2 }, { t: "stand before the lord", k: "주 앞에 섰다", s: 2 }, { t: "prophesy in sackcloth", k: "베옷을 입고 예언한다", s: 3 },
            { t: "killed and raised", k: "죽었다가 살아났다", s: 3 }, { t: "olive trees", k: "감람나무", s: 3 }, { t: "fire from their mouths", k: "입에서 불이 나온다", s: 3 }
          ] },
        { w: "White Stone", ko: "흰 돌", tier: 2, tags: ["stone", "white", "name", "reward", "hidden"],
          tagsKo: ["돌", "흰색", "이름", "상급", "감춤"],
          clues: [
            { t: "small", k: "작다", s: 1 }, { t: "reward", k: "상급", s: 2 }, { t: "given to the overcomer", k: "이기는 자에게 준다", s: 3 },
            { t: "a new name on it", k: "새 이름이 쓰여 있다", s: 3 }, { t: "only the receiver knows", k: "받는 자만 안다", s: 3 }, { t: "with the hidden manna", k: "감추었던 만나와 함께", s: 2 }
          ] },
        { w: "Hidden Manna", ko: "감추었던 만나", tier: 2, tags: ["manna", "hidden", "food", "reward", "heaven"],
          tagsKo: ["만나", "감춤", "양식", "상급", "하늘"],
          clues: [
            { t: "bread", k: "떡", s: 2 }, { t: "sweet", k: "달다", s: 2 }, { t: "food from heaven", k: "하늘에서 온 양식", s: 2 },
            { t: "kept in secret", k: "비밀히 간직되었다", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 3 }, { t: "a golden jar held it", k: "금 항아리에 담겼다", s: 3 }
          ] },
        { w: "New Name", ko: "새 이름", tier: 3, tags: ["name", "new", "written", "forehead", "identity"],
          tagsKo: ["이름", "새것", "기록", "이마", "신분"],
          clues: [
            { t: "identity", k: "신분", s: 2 }, { t: "written on him", k: "그 위에 기록된다", s: 2 }, { t: "no one else has it", k: "다른 사람에게는 없다", s: 2 },
            { t: "given by god", k: "하나님이 주신다", s: 2 }, { t: "renamed", k: "다르게 불린다", s: 3 }, { t: "on the forehead", k: "이마에 있다", s: 3 }
          ] },
        { w: "Book of Life", ko: "생명책", tier: 1, tags: ["book", "life", "names", "lamb", "judgement"],
          tagsKo: ["책", "생명", "이름", "어린 양", "심판"],
          clues: [
            { t: "record", k: "기록", s: 2 }, { t: "names are written in it", k: "이름들이 적혀 있다", s: 2 }, { t: "opened at the judgement", k: "심판 때 펴진다", s: 3 },
            { t: "belongs to the lamb", k: "어린 양의 것이다", s: 3 }, { t: "decides who enters", k: "들어갈 자를 정한다", s: 3 }, { t: "never blotted out", k: "이름을 지우지 않는다", s: 3 }
          ] },
        { w: "Seal of God", ko: "하나님의 인", tier: 2, tags: ["seal", "forehead", "servants", "protection", "god"],
          tagsKo: ["인", "이마", "종", "보호", "하나님"],
          clues: [
            { t: "sign", k: "표시", s: 1 }, { t: "protection", k: "보호", s: 2 }, { t: "on the forehead", k: "이마에 있다", s: 3 },
            { t: "marks his servants", k: "종들에게 표한다", s: 3 }, { t: "kept from harm", k: "해를 받지 않는다", s: 2 }, { t: "before the winds blow", k: "바람이 불기 전에", s: 3 }
          ] },
        { w: "The Harvest", ko: "추수", tier: 2, tags: ["harvest", "earth", "ripe", "angels", "sickle"],
          tagsKo: ["추수", "땅", "익음", "천사", "낫"],
          clues: [
            { t: "fields", k: "밭", s: 1 }, { t: "ripe at last", k: "다 익었다", s: 2 }, { t: "sickle", k: "낫", s: 3 },
            { t: "gathered by angels", k: "천사들이 거둔다", s: 3 }, { t: "end of the age", k: "세상 끝", s: 3 }, { t: "grapes and grain", k: "포도와 곡식", s: 2 }
          ] },
        { w: "Firstfruits", ko: "처음 익은 열매", tier: 3, tags: ["firstfruits", "lamb", "redeemed", "multitude", "offering"],
          tagsKo: ["첫 소산", "어린 양", "구속", "무리", "제물"],
          clues: [
            { t: "offering", k: "제물", s: 2 }, { t: "the earliest portion", k: "가장 먼저 거둔 것", s: 2 }, { t: "redeemed from the earth", k: "땅에서 구속받았다", s: 3 },
            { t: "follow the lamb", k: "어린 양을 따른다", s: 3 }, { t: "no lie in their mouths", k: "입에 거짓말이 없다", s: 3 }, { t: "sing a new song", k: "새 노래를 부른다", s: 2 }
          ] },
        { w: "144,000", ko: "십사만 사천", tier: 2, tags: ["number", "sealed", "tribes", "multitude", "standing"],
          tagsKo: ["수", "인맞음", "지파", "무리", "서 있음"],
          clues: [
            { t: "numbered", k: "수가 정해졌다", s: 2 }, { t: "a counted multitude", k: "세어진 무리", s: 2 }, { t: "from every tribe", k: "각 지파에서", s: 3 },
            { t: "stand on mount zion", k: "시온 산에 섰다", s: 3 }, { t: "sing a new song", k: "새 노래를 부른다", s: 3 }, { t: "first to be redeemed", k: "먼저 구속받았다", s: 2 }
          ] }
      ]
    }
  ]
};
