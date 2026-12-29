/* goods.js · what everything that costs shells is called, [EN, KO, line EN, line KO]: the characters' own pieces, their colours, the colours of their skin, and the paints for what they ride.
   Read by My house (house.js) and by the merchants in the world (merchant.js). Furnishings and vehicles are named in things.js, the world's pieces in world-names.js.
   What there is and what it costs: shells.js. */
(function(root){
  "use strict";
  // what each character has always worn
  var PIECE = { dolphin: ["Neckerchief", "스카프"], wombat: ["Leaf", "나뭇잎"], turtle: ["Hibiscus", "히비스커스 꽃"], cockatoo: ["Scarf", "스카프"], koala: ["Bucket hat", "벙거지 모자"], platypus: ["Goggles", "물안경"], kookaburra: ["Bow tie", "나비넥타이"], kangaroo: ["Headband", "머리띠"], wallaby: ["Wattle flower", "와틀 꽃"], magpie: ["Beret", "베레모"] };
  // the other pieces, with a line of their own
  var ACC = {
    necklace: ["Shell necklace", "조가비 목걸이", "Every shell is from another beach, and Finn remembers each one.", "조가비마다 다른 바닷가에서 왔어요. 핀은 하나하나 다 기억해요."],
    ring: ["Little swim ring", "작은 튜브", "Finn swims perfectly well. It just looks good.", "수영이라면 걱정 없지만, 그냥 멋으로 써요."],
    cap: ["Gumnut cap", "유칼립투스 열매 모자", "It fell from a gum tree and fitted on the first try.", "나무에서 톡 떨어졌는데, 써 보니 딱 맞았어요."],
    lamp: ["Burrow headlamp", "굴 탐험 헤드램프", "For finding the biscuits at the very back of the burrow.", "굴 맨 안쪽에 둔 과자를 찾을 때 켜요."],
    garland: ["Flower garland", "꽃목걸이", "It smells of the whole island. The bees come along.", "섬 전체의 향기가 나요. 꿀벌들이 졸졸 따라다녀요."],
    sunhat: ["Woven sun hat", "밀짚 햇빛 모자", "Shade for one turtle, or for two very good friends.", "거북이 한 마리가 쉴 그늘이에요. 친한 친구라면 둘도 돼요."],
    binoculars: ["Binoculars", "쌍안경", "Sunny saw you coming an hour ago.", "써니는 한 시간 전부터 다 보고 있었어요."],
    raincoat: ["Raincoat", "비옷", "Rain on the birdhouse roof sounds lovely from in here.", "새집 지붕에 떨어지는 빗소리가 참 예뻐요."],
    crown: ["Gum-leaf crown", "유칼립투스 잎 왕관", "Half crown, half snack.", "반은 왕관, 반은 간식이에요."],
    beanie: ["Pompom beanie", "방울 털모자", "There was wool left over, so it got a pompom.", "털실이 조금 남아서 방울까지 달았어요."],
    boater: ["Boater hat", "납작 밀짚모자", "For long, slow afternoons on the river.", "강물 위의 느긋한 오후를 위한 모자예요."],
    lily: ["Water lily", "수련꽃", "It came floating by and decided to stay.", "둥둥 떠내려오다가, 여기가 좋아서 눌러앉았어요."],
    flyscarf: ["Flying scarf", "비행 목도리", "One end is always flying, even when Kiki isn't.", "키키가 가만히 있어도 한쪽 끝은 늘 날고 있어요."],
    bell: ["Golden bell", "금빛 방울", "It rings when Kiki laughs, so it rings all day.", "키키가 웃을 때마다 울려요. 그러니까 하루 종일이요."],
    bushhat: ["Wide bush hat", "챙 넓은 모자", "Wide enough for the whole outback sun.", "아웃백의 뜨거운 해도 다 가려 줘요."],
    bandana: ["Dotted bandana", "물방울무늬 두건", "Dust on the road? Roo is ready.", "길에 먼지가 날려도 루는 끄떡없어요."],
    bottlebrush: ["Bottlebrush crown", "병솔꽃 화관", "A few bottlebrush flowers and one jealous bee.", "병솔꽃 몇 송이에, 부러워하는 꿀벌 한 마리."],
    daisy: ["Daisy chain", "데이지 목걸이", "Made one daisy at a time, on a very good day.", "아주 좋은 날, 데이지를 한 송이씩 엮었어요."],
    paperhat: ["Folded paper hat", "종이접기 모자", "Folded from yesterday's sketch. It was a good sketch.", "어제 그린 그림으로 접었어요. 꽤 잘 그린 그림이었는데요."],
    scarf: ["Artist's scarf", "화가 목도리", "Long enough to wipe a brush on. Don't tell anyone.", "붓을 닦아도 될 만큼 길어요. 비밀이에요."],
    // v2.547.0: fifty-four more, built in Blender: two for each place
    coral: ["Coral crown", "산호 왕관", "It grew by itself. Finn only had to hold still for a while.", "저절로 자랐어요. 핀은 한참 가만히 있기만 했어요."],
    fishhat: ["Fish hat", "물고기 모자", "Lunch got its own back.", "점심거리의 귀여운 복수예요."],
    net: ["Fisher's net", "어부의 그물", "Cast it on the other side of the boat, and see.", "배 오른편에 던져 보세요. 놀라운 일이 생길 거예요."],
    lifevest: ["Life vest", "구명조끼", "The best swimmer in the bay. Safety first, though.", "바다에서 수영을 제일 잘하지만, 안전이 먼저예요."],
    starfish: ["Starfish clip", "불가사리 핀", "It holds on very, very well.", "한번 붙으면 절대 안 떨어져요."],
    headphones: ["Sonar headphones", "음파 헤드폰", "Finn can hear a sandwich from two bays away.", "바다 건너 샌드위치 소리도 들려요."],
    clover: ["Clover necklace", "토끼풀 목걸이", "Four leaves on every one. It took all spring.", "전부 네잎클로버예요. 봄 내내 찾았어요."],
    key: ["Burrow key", "굴집 열쇠", "It opens every room in the burrow.", "굴집의 모든 방을 열 수 있는 열쇠예요."],
    dungarees: ["Dungarees", "멜빵바지", "The front pocket is for biscuits.", "앞주머니는 과자 자리예요."],
    builder: ["Builder's vest", "공사 조끼", "Three garages are planned. The digging is going very well.", "차고를 세 개나 지을 계획이에요. 땅은 벌써 다 팠어요."],
    ladybird: ["Ladybird", "무당벌레", "It moved in last spring. Nobody minds.", "지난봄에 이사 왔어요. 다들 반가워해요."],
    pencil: ["Builder's pencil", "귀에 꽂은 연필", "Wommy has been looking for it all day.", "워미가 하루 종일 찾던 바로 그 연필이에요."],
    teacup: ["Teacup hat", "찻잔 모자", "Tea is always on.", "언제든 차 한 잔 하실래요?"],
    watch: ["Pocket watch", "회중시계 목걸이", "It runs a little slow. So does Lumi.", "조금 느리게 가요. 루미처럼요."],
    apron: ["Tea-time apron", "티타임 앞치마", "There is always room for one more guest.", "손님이 한 분 더 오셔도 괜찮아요."],
    satchel: ["Biscuit bag", "과자 가방", "The house is on the back already. The bag is for biscuits.", "집은 벌써 등에 있으니, 가방에는 과자만 넣었어요."],
    pearl: ["Pearl shell", "진주조개 핀", "One pearl, worth everything you have.", "가진 것을 다 주어도 아깝지 않은 진주 하나예요."],
    snail: ["Little snail", "꼬마 달팽이", "They race sometimes. It's always very close.", "가끔 달리기 시합을 해요. 늘 막상막하예요."],
    star: ["Morning star band", "샛별 머리띠", "The star that shines when the night is almost over.", "밤이 거의 끝날 때 가장 밝게 빛나는 별이에요."],
    rollers: ["Hair rollers", "헤어롤", "The crest takes forty minutes. Every morning.", "볏 손질에는 아침마다 사십 분이 걸려요."],
    ruff: ["Grand ruffled collar", "주름 깃", "This is what Sunny wears on ordinary days.", "써니는 평범한 날에도 이렇게 입어요."],
    jumper: ["Seaside jumper", "바닷가 스웨터", "Ships have started to wave.", "지나가는 배들이 손을 흔들기 시작했어요."],
    sunflower: ["Sunflower clip", "해바라기 핀", "It always turns towards the light.", "언제나 빛을 향해 고개를 돌려요."],
    comb: ["Golden comb", "금빛 빗", "Never more than a wing away.", "언제나 날개 닿는 곳에 있어요."],
    moon: ["Sleepy moon necklace", "잠자는 달 목걸이", "It comes up whenever Koda lies down.", "코다가 누우면 달이 떠요."],
    pillow: ["Travel pillow", "목베개", "Ready for any flight, any train and any chair.", "비행기든 기차든 의자든, 언제라도 잘 수 있어요."],
    blanket: ["Patchwork cape", "조각보 망토", "One square from every friend.", "친구마다 한 조각씩 보태 주었어요."],
    pyjamas: ["Day pyjamas", "낮에 입는 잠옷", "The night ones are in the wash.", "밤에 입는 잠옷은 지금 빨래 중이에요."],
    gumflower: ["Gum blossom", "유칼립투스 꽃", "It opened while Koda was asleep. Most things do.", "코다가 자는 동안 피었어요. 늘 그렇지만요."],
    sign: ["Do-not-disturb sign", "깨우지 마세요", "Nobody has dared to test it yet.", "아직 아무도 깨워 볼 용기를 못 냈어요."],
    duck: ["Rubber duck", "고무 오리", "The duck thinks Paddy is the boat.", "오리는 패디가 배인 줄 알아요."],
    stones: ["Five smooth stones", "매끄러운 돌 다섯 개", "From the stream. One was enough.", "시냇가에서 골랐어요. 하나면 충분했지요."],
    whistle: ["Lifeguard's whistle", "안전요원 호루라기", "No running by the river, please.", "강가에서는 뛰지 말아 주세요."],
    fishvest: ["Fishing vest", "낚시 조끼", "A snack in every pocket. The fish are quite safe.", "주머니마다 간식이 들었어요. 물고기는 안심해도 돼요."],
    wetsuit: ["Diver's suit", "잠수복", "Paddy is waterproof already. This is just to be sure.", "털도 물에 안 젖지만, 혹시 모르니까요."],
    dragonfly: ["Dragonfly", "잠자리", "It only stopped for a second. That was in March.", "잠깐 앉은 줄 알았는데, 벌써 몇 달째예요."],
    tophat: ["Top hat", "신사 모자", "It holds exactly one joke.", "농담이 딱 하나 들어가요."],
    partyhat: ["Party hat", "고깔모자", "Whose birthday is it? Doesn't matter.", "누구 생일이냐고요? 그건 중요하지 않아요."],
    waistcoat: ["Showtime waistcoat", "무대 조끼", "The buttons are polished before every show.", "공연 전마다 단추를 반짝반짝 닦아요."],
    sash: ["Sash of smiles", "웃음 어깨띠", "First prize for laughing, every single year.", "해마다 웃기 대회 일등이에요."],
    butterfly: ["Butterfly", "나비", "It came for one joke and stayed for all of them.", "농담 하나 들으러 왔다가 눌러앉았어요."],
    mic: ["Stage microphone", "무대 마이크", "As if Kiki needed one.", "사실 키키한테는 필요 없지만요."],
    laurel: ["Runner's wreath", "승리의 월계관", "For those who run to win the crown that lasts for ever.", "영원히 시들지 않는 관을 바라보며 달려요."],
    towel: ["Corner towel", "수건", "Round two starts right after a snack.", "간식 먹고 바로 2라운드예요."],
    robe: ["Champion's robe", "챔피언 가운", "It goes swoosh. That is half the match.", "펄럭 소리가 나요. 그걸로 절반은 이긴 거예요."],
    pouch: ["Spare pouch", "예비 주머니", "One pouch is never enough.", "주머니 하나로는 늘 모자라요."],
    desertpea: ["Desert flower", "사막 꽃", "The first one after the rain.", "비가 온 뒤 제일 먼저 피었어요."],
    plaster: ["Sticking plaster", "반창고", "You should see the punching bag.", "샌드백은 더 많이 다쳤어요."],
    helmet: ["Bicycle helmet", "자전거 헬멧", "In spring, everybody needs one. Maggie knows why.", "봄이 오면 다들 써야 해요. 이유는 매기가 잘 알아요."],
    spoon: ["Silver spoon necklace", "은수저 목걸이", "On loan from the museum.", "박물관에서 잠깐 빌려 왔어요."],
    smock: ["Painter's smock", "화가 작업복", "The spots are part of the work.", "물감 자국까지 작품이에요."],
    buttons: ["Button waistcoat", "단추 조끼", "Everybody is missing one button. Nobody knows why.", "다들 단추가 하나씩 없어졌대요. 이상한 일이지요."],
    jewels: ["Jewel clip", "보석 핀", "Jasper, sapphire, emerald. Maggie knows all twelve by heart.", "벽옥, 남보석, 녹보석. 매기는 열두 보석을 다 외워요."],
    ticket: ["Museum ticket", "박물관 입장권", "Admits one. Maggie checks it twice.", "한 분 입장이요. 매기가 두 번 확인해요."],
    // and Wally's six, for the Wally of the new sheet
    pot: ["Flowerpot hat", "화분 모자", "Something is coming up.", "뭔가 쑥쑥 자라고 있어요."],
    strawberry: ["Strawberry necklace", "딸기 목걸이", "One is missing. Nobody saw anything.", "하나가 없어졌어요. 아무도 못 봤대요."],
    bee: ["Honorary bee jumper", "명예 꿀벌 스웨터", "The bees voted. It wasn't even close.", "꿀벌들이 투표로 뽑아 준 명예 꿀벌이에요."],
    runner: ["Number 13 vest", "13번 달리기 조끼", "Hop, skip and jump. Mostly hop.", "폴짝, 깡충, 껑충! 거의 폴짝이에요."],
    olive: ["Olive sprig", "올리브 가지", "A fresh green leaf. The water has gone down.", "싱싱한 새 잎이에요. 물이 빠졌다는 소식이에요."],
    pinwheel: ["Pinwheel", "바람개비", "One hop, and round it goes.", "폴짝 뛰면 빙글빙글 돌아요."]
  };
  var COLOUR = { own: ["Its own colour", "원래 색"], sky: ["Sky blue", "하늘색"], mint: ["Mint", "민트색"], sun: ["Sunny yellow", "노란색"], coral: ["Coral", "산호색"], rose: ["Rose pink", "분홍색"], lav: ["Lavender", "연보라색"], navy: ["Navy", "남색"], cream: ["Cream", "크림색"] };
  // v2.667.0: the colours of the skin (shells.js, SKINS), and a line for each kind (SKIN_KINDS)
  var SKIN = {
    ocean: ["Ocean", "바다"], river: ["River dolphin", "강돌고래"], mist: ["Morning mist", "아침 안개"], panda: ["Panda dolphin", "판다 돌고래"], deep: ["Deep sea", "깊은 바다"], sunset: ["Sunset", "노을"],
    earth: ["Red earth", "붉은 흙"], opal: ["Opal", "오팔"], sand: ["Sand", "모래"], berry: ["Blueberry", "블루베리"], burrow: ["Night burrow", "밤의 굴"], melon: ["Watermelon", "수박"],
    grass: ["Sea grass", "바다풀"], stars: ["Starlit sea", "별빛 바다"], glass: ["Sea glass", "바다 유리"], paint: ["Painted turtle", "비단거북"], kelp: ["Kelp forest", "해초 숲"], coral: ["Coral garden", "산호 정원"],
    cream: ["Cream", "크림"], galah: ["Galah", "갈라앵무"], snow: ["Fresh snow", "눈송이"], camp: ["Campfire", "모닥불"], midnight: ["Midnight", "한밤"], sherbet: ["Sherbet", "셔벗"],
    cloud: ["Cloud", "구름"], gum: ["Gumleaf", "유칼립투스"], frost: ["Frost", "서리"], candy: ["Cotton candy", "솜사탕"], storm: ["Storm", "먹구름"], mango: ["Mango", "망고"],
    bank: ["River bank", "강가"], glow: ["Night glow", "야광"], stone: ["River stone", "조약돌"], koi: ["Koi", "비단잉어"], pool: ["Deep pool", "깊은 물"], rasp: ["Berry ice cream", "베리 아이스크림"],
    bush: ["Bushland", "숲속"], wing: ["Blue wing", "푸른 날개"], honey: ["Honey", "꿀"], maple: ["Maple", "단풍"], wood: ["Walnut", "호두나무"], grape: ["Grape soda", "포도 소다"],
    gold: ["Golden grass", "금빛 초원"], flyer: ["Blue flyer", "푸른 질주"], moon: ["Moonlight", "달빛"], mint: ["Mint chip", "민트 초코"], dusk: ["Dusk", "땅거미"], bolt: ["Lightning", "번개"],
    rock: ["Red rock", "붉은 바위"], climb: ["Rock climber", "바위 타기"], wheat: ["Wheat field", "밀밭"], jaca: ["Jacaranda", "자카란다"], ember: ["Ember", "잉걸불"], spr: ["Sprinkles", "스프링클"],
    bw: ["Black and white", "흑백"], kka: ["Korean magpie", "까치"], first: ["First snow", "첫눈"], jumper: ["Stripy jumper", "줄무늬 스웨터"], ink: ["Starling", "찌르레기"], plum: ["Plum blossom", "매화"] };
  var KIND = { soft: ["Lighter or darker than usual. It still turns heads.", "원래 색보다 밝거나 어두워요. 은근히 눈길을 끌어요."], wild: ["Borrowed from another animal, with a polite thank you.", "다른 동물에게서 빌려 온 색이에요. 고맙다는 인사도 했어요."],
    play: ["You won't meet this one in nature.", "자연에서는 만날 수 없는 색이에요."] };
  // paint for what they ride
  var COAT = { own: ["Its usual colours", "원래 색"], cherry: ["Cherry red", "체리색"], tangerine: ["Tangerine", "귤색"], sunshine: ["Sunshine yellow", "햇살색"], meadow: ["Meadow green", "풀빛"],
    mint: ["Mint", "민트색"], midnight: ["Midnight blue", "밤하늘색"], grape: ["Grape", "포도색"], bubblegum: ["Bubblegum pink", "풍선껌색"] };
  function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
  function parts(item){ return /^([achpsvw])-([a-z]+)(?:-([a-z]+))?$/.exec(String(item)) || []; }
  function said(item){ var m = parts(item), T = root.TPThings || {}; return m[1] === "a" ? ACC[m[3]] : m[1] === "w" ? (root.TPWorldNames || {})[m[2]] : m[1] === "h" ? (T.thing || {})[m[2]] : m[1] === "v" ? (T.ride || {})[m[2]] : null; }
  /* What an item of the purse is called: "a-koala-crown", "w-pumpkin", "v-glider", "h-beanbag", and with whose it is "c-koala-sky", "p-car-mint" */
  function name(item){
    var m = parts(item), T = root.TPThings || {}, i = ko() ? 1 : 0, l = function(a){ return a ? a[i] : ""; };
    if (m[1] === "p") return l(COAT[m[3]]) + ", " + l((T.ride || {})[m[2]]);
    if (m[1] === "c") return l(COLOUR[m[3]]);
    if (m[1] === "s") return l(SKIN[m[3]]);
    return l(said(item));
  }
  function line(item){ var m = parts(item), a = said(item); if (m[1] === "s") return (KIND[root.TPShellsCore.skinKind(m[3])] || ["", ""])[ko() ? 1 : 0]; return a ? a[ko() ? 3 : 2] || "" : ""; }
  root.TPGoods = { piece: PIECE, acc: ACC, colour: COLOUR, skin: SKIN, kind: KIND, coat: COAT, parts: parts, name: name, line: line };
})(window);
