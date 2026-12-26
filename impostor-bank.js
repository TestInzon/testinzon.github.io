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
// The words and topics are the owner's own list, "Impostor words by
// topic" (25 Dec 2026): 11, 14, 12 and 18, in his order. The lampstands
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
// saved settings hold them. `retired` holds the words taken off the
// list. They are never dealt; a room dealt before the change still
// shows them in both languages and its bots still have something to say.
//
// Add a word by adding an entry; add a category by adding to
// `categories`. The lobby offers every category here.
window.IMPOSTOR_BANK = {
  categories: [
    {
      id: "titles",
      name: "Jesus has been referred to as…", nameKo: "예수님은 여러 이름으로 불려 왔어요…",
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
      name: "Inside & around the Tabernacle", nameKo: "성막 안과 주변",
      words: [
        { w: "Ark of the Covenant", ko: "언약궤", tier: 1, tags: ["box", "gold", "covenant", "carried", "holy"],
          tagsKo: ["상자", "금", "언약", "메고 감", "거룩"],
          clues: [
            { t: "sacred", k: "거룩하다", s: 1 }, { t: "golden", k: "금으로 쌌다", s: 2 }, { t: "chest", k: "상자", s: 2 },
            { t: "carried on poles", k: "채로 멘다", s: 3 }, { t: "the tablets rest inside", k: "돌판이 안에 있다", s: 3 }, { t: "never touched", k: "만지면 안 된다", s: 2 }
          ] },
        { w: "Veil", ko: "휘장", tier: 2, tags: ["curtain", "separation", "torn", "temple", "colours"],
          tagsKo: ["커튼", "구분", "찢어짐", "성전", "색실"],
          clues: [
            { t: "curtain", k: "커튼", s: 2 }, { t: "barrier", k: "가로막는다", s: 2 }, { t: "torn in two", k: "둘로 찢어졌다", s: 3 },
            { t: "kept people out", k: "사람이 못 들어갔다", s: 2 }, { t: "blue and purple", k: "청색 자색 실", s: 3 }, { t: "thick woven work", k: "두껍게 짠 것", s: 2 }
          ] },
        { w: "Altar of Sacrifice", ko: "번제단", tier: 2, tags: ["altar", "bronze", "offering", "fire", "courtyard"],
          tagsKo: ["제단", "놋", "제물", "불", "뜰"],
          clues: [
            { t: "priests served here", k: "제사장이 섬기는 곳", s: 1 }, { t: "covered in bronze", k: "놋으로 쌌다", s: 2 }, { t: "smoke rose daily", k: "날마다 연기가 올랐다", s: 2 },
            { t: "where offerings burned", k: "제물을 태우는 곳", s: 3 }, { t: "fire never goes out", k: "불이 꺼지지 않는다", s: 3 }, { t: "stood in the courtyard", k: "뜰에 서 있다", s: 3 }
          ] },
        { w: "Altar of Incense", ko: "분향단", tier: 3, tags: ["altar", "incense", "prayer", "fragrance", "gold"],
          tagsKo: ["제단", "향", "기도", "향기", "금"],
          clues: [
            { t: "golden", k: "금으로 입혔다", s: 1 }, { t: "fragrance", k: "향기", s: 2 }, { t: "smoke", k: "연기", s: 2 },
            { t: "prayers rising", k: "기도가 올라간다", s: 2 }, { t: "burned morning and evening", k: "아침저녁으로 태운다", s: 3 }, { t: "before the veil", k: "휘장 앞", s: 3 }
          ] },
        { w: "Consecrated Bread", ko: "진설병", tier: 3, tags: ["bread", "table", "twelve", "priests", "sabbath"],
          tagsKo: ["떡", "상", "열둘", "제사장", "안식일"],
          clues: [
            { t: "holy", k: "거룩하다", s: 1 }, { t: "on a golden table", k: "금으로 싼 상 위에", s: 2 }, { t: "set in two rows", k: "두 줄로 놓는다", s: 2 },
            { t: "twelve loaves", k: "열두 덩이", s: 3 }, { t: "eaten by priests", k: "제사장이 먹는다", s: 3 }, { t: "fresh every sabbath", k: "안식일마다 새것으로", s: 3 }
          ] },
        { w: "Aaron’s Staff", ko: "아론의 지팡이", tier: 3, tags: ["rod", "almond", "budded", "aaron", "sign"],
          tagsKo: ["막대기", "살구", "싹", "아론", "표징"],
          clues: [
            { t: "rod", k: "막대기", s: 2 }, { t: "wooden", k: "나무로 되었다", s: 1 }, { t: "budded overnight", k: "하룻밤에 싹이 났다", s: 3 },
            { t: "almonds", k: "살구 열매", s: 3 }, { t: "a sign to rebels", k: "패역한 자에 대한 표징", s: 3 }, { t: "kept as a reminder", k: "간직하여 기억하게 한다", s: 2 }
          ] },
        { w: "Two Tablet Stones", ko: "두 돌판", tier: 1, tags: ["law", "moses", "covenant", "stone", "commands"],
          tagsKo: ["율법", "모세", "언약", "돌", "명령"],
          clues: [
            { t: "commands to keep", k: "지켜야 할 명령", s: 1 }, { t: "law", k: "율법", s: 2 }, { t: "written on both sides", k: "양면에 글자가 있다", s: 2 },
            { t: "given to moses", k: "모세가 받았다", s: 3 }, { t: "finger of god", k: "하나님이 친히 쓰셨다", s: 3 }, { t: "kept in the ark", k: "궤 안에 있다", s: 3 }
          ] },
        { w: "Cherubim", ko: "그룹", tier: 2, tags: ["angels", "wings", "gold", "guardians", "ark"],
          tagsKo: ["천사", "날개", "금", "지킴", "궤"],
          clues: [
            { t: "angels", k: "천사", s: 1 }, { t: "wings", k: "날개", s: 2 }, { t: "golden", k: "금으로 만들었다", s: 2 },
            { t: "guard the way", k: "길을 지킨다", s: 2 }, { t: "over the ark", k: "궤 위에 있다", s: 3 }, { t: "faces turned down", k: "얼굴이 아래를 향한다", s: 3 }
          ] },
        { w: "Water Basin", ko: "물두멍", tier: 3, tags: ["bronze", "washing", "priests", "courtyard", "water"],
          tagsKo: ["놋", "씻음", "제사장", "뜰", "물"],
          clues: [
            { t: "in the courtyard", k: "뜰에 있다", s: 1 }, { t: "bronze", k: "놋으로 만들었다", s: 2 }, { t: "washing", k: "씻는다", s: 2 },
            { t: "priests washed here", k: "제사장이 씻는 곳", s: 3 }, { t: "made from mirrors", k: "거울로 만들었다", s: 3 }, { t: "hands and feet", k: "손과 발", s: 3 }
          ] },
        { w: "7 Golden Lampstands", ko: "일곱 금 촛대", tier: 2, tags: ["light", "gold", "churches", "seven", "oil"],
          tagsKo: ["빛", "금", "교회", "일곱", "기름"],
          clues: [
            { t: "light", k: "빛", s: 1 }, { t: "in the holy place", k: "성소에 있다", s: 2 }, { t: "can be removed", k: "옮겨질 수 있다", s: 2 },
            { t: "the churches", k: "교회들", s: 3 }, { t: "he walks among them", k: "그 사이로 다니신다", s: 3 }, { t: "john turned and saw", k: "요한이 돌이켜 보았다", s: 3 }
          ] },
        { w: "Holy Place", ko: "성소", tier: 2, tags: ["room", "priest", "bread", "light", "sacred"],
          tagsKo: ["방", "제사장", "떡", "빛", "거룩"],
          clues: [
            { t: "sacred", k: "거룩하다", s: 1 }, { t: "room", k: "방", s: 2 }, { t: "bread and light inside", k: "안에 떡과 빛이 있다", s: 2 },
            { t: "the first room", k: "첫 장막", s: 3 }, { t: "outside the curtain", k: "휘장 바깥쪽", s: 3 }, { t: "priests always went in", k: "제사장이 항상 들어간다", s: 3 }
          ] },
        { w: "Most Holy Place", ko: "지성소", tier: 2, tags: ["room", "innermost", "priest", "once", "sacred"],
          tagsKo: ["방", "가장 안쪽", "제사장", "한 번", "거룩"],
          clues: [
            { t: "sacred", k: "거룩하다", s: 1 }, { t: "hidden", k: "가려져 있다", s: 2 }, { t: "innermost room", k: "가장 안쪽 방", s: 3 },
            { t: "entered once a year", k: "일 년에 한 번", s: 3 }, { t: "high priest only", k: "대제사장만 들어간다", s: 3 }, { t: "behind the curtain", k: "커튼 뒤", s: 2 }
          ] },
        { w: "Golden Jar of Manna", ko: "만나를 담은 금항아리", tier: 3, tags: ["food", "gold", "ark", "wilderness", "reminder"],
          tagsKo: ["양식", "금", "궤", "광야", "기념"],
          clues: [
            { t: "precious", k: "귀하다", s: 1 }, { t: "a reminder", k: "기억하게 한다", s: 2 }, { t: "kept for generations", k: "대대로 간수한다", s: 2 },
            { t: "bread from heaven", k: "하늘에서 내린 양식", s: 3 }, { t: "holds one omer", k: "한 오멜을 채웠다", s: 3 }, { t: "inside the ark", k: "궤 속에 있다", s: 3 }
          ] },
        { w: "God", ko: "하나님", tier: 1, tags: ["creator", "holy", "glory", "presence", "father"],
          tagsKo: ["창조주", "거룩", "영광", "임재", "아버지"],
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
          clues: [
            { t: "glorious", k: "영광스럽다", s: 1 }, { t: "god dwells there", k: "하나님이 거기 거하신다", s: 2 }, { t: "no more tears", k: "눈물이 없는 곳", s: 2 },
            { t: "comes down from heaven", k: "하늘에서 내려온다", s: 3 }, { t: "prepared as a bride", k: "신부처럼 단장했다", s: 3 }, { t: "laid out square", k: "네모가 반듯하다", s: 3 }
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
        { w: "River of the Water of Life", ko: "생명수의 강", tier: 2, tags: ["river", "water", "throne", "clear", "life"],
          tagsKo: ["강", "물", "보좌", "맑음", "생명"],
          clues: [
            { t: "living", k: "살아 있다", s: 1 }, { t: "for the thirsty", k: "목마른 자를 위한 것", s: 2 }, { t: "flows from the throne", k: "보좌에서 흘러나온다", s: 3 },
            { t: "clear as crystal", k: "수정같이 맑다", s: 3 }, { t: "runs down the street", k: "길 가운데로 흐른다", s: 3 }, { t: "trees on both banks", k: "좌우에 나무가 있다", s: 2 }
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
          ] },
        { w: "New Heaven New Earth", ko: "새 하늘 새 땅", tier: 2, tags: ["creation", "promise", "sea", "righteousness", "vision"],
          tagsKo: ["창조", "약속", "바다", "의", "환상"],
          clues: [
            { t: "promised", k: "약속된 것", s: 1 }, { t: "john saw it", k: "요한이 보았다", s: 2 }, { t: "no more death", k: "다시 사망이 없다", s: 2 },
            { t: "no more sea", k: "바다가 다시 없다", s: 3 }, { t: "the first passed away", k: "처음 것은 없어졌다", s: 3 }, { t: "righteousness dwells there", k: "의가 거하는 곳", s: 3 }
          ] },
        { w: "Barn", ko: "곳간", tier: 3, tags: ["harvest", "wheat", "storage", "parable", "gathering"],
          tagsKo: ["추수", "곡식", "저장", "비유", "모음"],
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
        { w: "Right to eat from Tree of Life", ko: "생명나무의 과실을 먹을 권세", tier: 2, tags: ["fruit", "paradise", "reward", "ephesus", "promise"],
          tagsKo: ["열매", "낙원", "상급", "에베소", "약속"],
          clues: [
            { t: "reward", k: "상급", s: 1 }, { t: "fruit", k: "열매", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 },
            { t: "in the paradise of god", k: "하나님의 낙원에 있다", s: 3 }, { t: "the church in ephesus", k: "에베소 교회", s: 3 }, { t: "for those with washed robes", k: "두루마기를 빤 자들", s: 3 }
          ] },
        { w: "Crown of Life", ko: "생명의 면류관", tier: 1, tags: ["head", "faithful", "reward", "smyrna", "promise"],
          tagsKo: ["머리", "충성", "상급", "서머나", "약속"],
          clues: [
            { t: "honour", k: "영예", s: 1 }, { t: "worn on the head", k: "머리에 쓴다", s: 2 }, { t: "for the faithful", k: "충성한 자를 위한 것", s: 2 },
            { t: "faithful until death", k: "죽도록 충성한 자에게", s: 3 }, { t: "the church in smyrna", k: "서머나 교회", s: 3 }, { t: "after the trial", k: "시험을 견딘 뒤에", s: 3 }
          ] },
        { w: "Hidden Manna", ko: "감추었던 만나", tier: 2, tags: ["manna", "hidden", "food", "reward", "heaven"],
          tagsKo: ["만나", "감춤", "양식", "상급", "하늘"],
          clues: [
            { t: "bread", k: "떡", s: 2 }, { t: "sweet", k: "달다", s: 2 }, { t: "food from heaven", k: "하늘에서 온 양식", s: 2 },
            { t: "kept in secret", k: "비밀히 간직되었다", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 3 }, { t: "a golden jar held it", k: "금 항아리에 담겼다", s: 3 }
          ] },
        { w: "Not be hurt at all by the Second Death", ko: "둘째 사망의 해를 받지 아니함", tier: 3, tags: ["safety", "fire", "resurrection", "smyrna", "promise"],
          tagsKo: ["안전", "불", "부활", "서머나", "약속"],
          clues: [
            { t: "safe", k: "안전하다", s: 1 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 }, { t: "the church in smyrna", k: "서머나 교회", s: 2 },
            { t: "lake of fire", k: "불못", s: 3 }, { t: "first resurrection", k: "첫째 부활", s: 3 }, { t: "no power over them", k: "그들을 다스리지 못한다", s: 3 }
          ] },
        { w: "White Stone", ko: "흰 돌", tier: 2, tags: ["stone", "white", "name", "reward", "hidden"],
          tagsKo: ["돌", "흰색", "이름", "상급", "감춤"],
          clues: [
            { t: "small", k: "작다", s: 1 }, { t: "reward", k: "상급", s: 2 }, { t: "given to the overcomer", k: "이기는 자에게 준다", s: 3 },
            { t: "a new name on it", k: "새 이름이 쓰여 있다", s: 3 }, { t: "only the receiver knows", k: "받는 자만 안다", s: 3 }, { t: "with the hidden manna", k: "감추었던 만나와 함께", s: 2 }
          ] },
        { w: "Iron Scepter", ko: "철장", tier: 2, tags: ["authority", "nations", "rule", "thyatira", "promise"],
          tagsKo: ["권세", "만국", "다스림", "두아디라", "약속"],
          clues: [
            { t: "strong", k: "강하다", s: 1 }, { t: "authority", k: "권세", s: 2 }, { t: "held in the hand", k: "손에 잡는다", s: 2 },
            { t: "rules the nations", k: "만국을 다스린다", s: 3 }, { t: "breaks pottery", k: "질그릇을 깨뜨린다", s: 3 }, { t: "the church in thyatira", k: "두아디라 교회", s: 3 }
          ] },
        { w: "Morning Star", ko: "새벽 별", tier: 2, tags: ["light", "sky", "reward", "thyatira", "promise"],
          tagsKo: ["빛", "하늘", "상급", "두아디라", "약속"],
          clues: [
            { t: "shines", k: "빛난다", s: 1 }, { t: "in the sky", k: "하늘에 있다", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 },
            { t: "seen before sunrise", k: "해 뜨기 전에 보인다", s: 3 }, { t: "the church in thyatira", k: "두아디라 교회", s: 3 }, { t: "with authority over nations", k: "만국을 다스리는 권세와 함께", s: 3 }
          ] },
        { w: "Dressed in White", ko: "흰 옷을 입음", tier: 2, tags: ["clothing", "clean", "worthy", "sardis", "promise"],
          tagsKo: ["의복", "깨끗함", "합당함", "사데", "약속"],
          clues: [
            { t: "clean", k: "깨끗하다", s: 1 }, { t: "robe", k: "두루마기", s: 2 }, { t: "walk with him", k: "그와 함께 다닌다", s: 2 },
            { t: "never soiled", k: "더럽히지 않았다", s: 3 }, { t: "washed in the blood", k: "피에 씻었다", s: 3 }, { t: "the church in sardis", k: "사데 교회", s: 3 }
          ] },
        { w: "Name written in the Book of Life", ko: "생명책에 기록된 이름", tier: 1, tags: ["record", "lamb", "judgement", "sardis", "promise"],
          tagsKo: ["명단", "어린 양", "심판", "사데", "약속"],
          clues: [
            { t: "known in heaven", k: "하늘에서 안다", s: 1 }, { t: "belongs to the lamb", k: "어린 양에게 속한다", s: 2 }, { t: "the church in sardis", k: "사데 교회", s: 2 },
            { t: "never blotted out", k: "지워지지 않는다", s: 3 }, { t: "may enter the city", k: "성에 들어간다", s: 3 }, { t: "searched at the judgement", k: "심판 때 찾아본다", s: 3 }
          ] },
        { w: "Pillar in the Temple of God", ko: "하나님 성전의 기둥", tier: 2, tags: ["building", "strength", "overcomer", "philadelphia", "promise"],
          tagsKo: ["건물", "든든함", "이기는 자", "빌라델비아", "약속"],
          clues: [
            { t: "firm", k: "든든하다", s: 1 }, { t: "holds up a building", k: "건물을 받친다", s: 2 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 },
            { t: "never goes out again", k: "다시 나가지 않는다", s: 3 }, { t: "the church in philadelphia", k: "빌라델비아 교회", s: 3 }, { t: "three names on it", k: "세 가지가 쓰인다", s: 3 }
          ] },
        { w: "Name of God, New Jerusalem, and Jesus’ new name written on him", ko: "하나님의 이름과 새 예루살렘의 이름과 예수님의 새 이름이 기록됨", tier: 3, tags: ["identity", "three", "city", "philadelphia", "promise"],
          tagsKo: ["신분", "셋", "성", "빌라델비아", "약속"],
          clues: [
            { t: "identity", k: "신분", s: 1 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 }, { t: "the church in philadelphia", k: "빌라델비아 교회", s: 2 },
            { t: "three of them together", k: "셋이 함께 있다", s: 3 }, { t: "given to the pillar", k: "기둥이 받는다", s: 3 }, { t: "a city coming down", k: "내려오는 성", s: 3 }
          ] },
        { w: "Right to sit on Jesus’ throne", ko: "예수님의 보좌에 함께 앉을 권세", tier: 2, tags: ["reigning", "father", "overcomer", "laodicea", "promise"],
          tagsKo: ["왕노릇", "아버지", "이기는 자", "라오디게아", "약속"],
          clues: [
            { t: "honour", k: "영예", s: 1 }, { t: "for the overcomer", k: "이기는 자를 위한 것", s: 2 }, { t: "reign with him", k: "그와 더불어 왕노릇", s: 2 },
            { t: "the church in laodicea", k: "라오디게아 교회", s: 3 }, { t: "just as he overcame", k: "그가 이기신 것같이", s: 3 }, { t: "as with his father", k: "아버지와 하신 것같이", s: 3 }
          ] },
        { w: "Mystery of the 7 Stars 7 Golden Lampstands", ko: "일곱 별과 일곱 금 촛대의 비밀", tier: 3, tags: ["churches", "angels", "hand", "patmos", "vision"],
          tagsKo: ["교회", "사자", "손", "밧모", "환상"],
          clues: [
            { t: "explained", k: "풀어 주셨다", s: 1 }, { t: "john saw it", k: "요한이 보았다", s: 2 }, { t: "he walks among them", k: "그 사이로 다니신다", s: 2 },
            { t: "in his right hand", k: "오른손에 있다", s: 3 }, { t: "angels and churches", k: "사자와 교회", s: 3 }, { t: "seen on patmos", k: "밧모 섬에서 보았다", s: 3 }
          ] },
        { w: "Mystery of the Beast with 7 Heads and 10 Horns", ko: "일곱 머리와 열 뿔 가진 짐승의 비밀", tier: 3, tags: ["scarlet", "woman", "kings", "abyss", "war"],
          tagsKo: ["붉은 빛", "여자", "왕", "무저갱", "싸움"],
          clues: [
            { t: "astonishing", k: "기이하다", s: 1 }, { t: "scarlet", k: "붉은 빛", s: 2 }, { t: "wars against the lamb", k: "어린 양과 싸운다", s: 2 },
            { t: "a woman rides it", k: "여자가 탔다", s: 3 }, { t: "mountains and kings", k: "산과 왕", s: 3 }, { t: "out of the abyss", k: "무저갱에서 올라온다", s: 3 }
          ] },
        { w: "Mystery of the Last 7th Trumpet", ko: "마지막 일곱째 나팔의 비밀", tier: 3, tags: ["sound", "angel", "heaven", "kingdom", "prophets"],
          tagsKo: ["소리", "천사", "하늘", "나라", "선지자"],
          clues: [
            { t: "sound", k: "소리", s: 1 }, { t: "an angel sounds it", k: "천사가 분다", s: 2 }, { t: "it will be accomplished", k: "이루어진다", s: 2 },
            { t: "told to the prophets", k: "선지자들에게 전하셨다", s: 3 }, { t: "loud voices in heaven", k: "하늘에 큰 음성들", s: 3 }, { t: "kingdom of our lord", k: "우리 주의 나라", s: 3 }
          ] }
      ]
    }
  ],
  // Two more choices beside the four (the owner, 26 Dec 2026): Random draws one of
  // them when a round is dealt, All deals from every word above. Their words are
  // found by impCategoryById (impostor.html), so a new topic joins by itself.
  mix: [{ id: "random", name: "Random", nameKo: "무작위" }, { id: "all", name: "All", nameKo: "전체" }],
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
