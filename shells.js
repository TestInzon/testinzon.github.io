/* shells.js — v2.279.0 · shells (조가비): what is earned, kept and spent.
   The owner, 25 Dec 2026: "just shells (and explain the system as a popup just
   once the first time they receive it)", "incentivise multiplayer activities,
   but reward individual activities too especially streaks from Reviews", and
   for the daily gift "can go up to 12. doubled on completing a round of anything".

   · Kept at users/<uid>/house, changed only in a transaction, so two devices
     never pay twice. A guest's stay on this device and come along when they
     make an account here.
       purse  { earned, spent, today, dayAt, last }   at most DAY_CAP a day
       thanks 500: given to a tester at the opening (thankYou)
       owned  { "c-koala-sky": 40, "v-glider": 1200 } what was bought, and for how much
       worn   { koala: { col: "sky" } }, ride: "glider"   what is on now
       gift   { n, k, at, a, x }    step, day, when, how many, doubled
       rev    { n, d, nx, w, u }    review days in a row; next day with reviews; rests used
       day    { k, solo, tog, tg, verse, rv, p, done, alone }   today's counts (rv: verses reviewed; tg: shells of rounds
                together; alone: which verses the paid rounds alone were on)
       wk     { k, f }              friends met this week
       week   { <day>: 1 opened | 2 reviewed }   the row on Home
       v      { "20": bits }        verses that have paid;  ch, ach: the same
       warm   { a, s }              energised: the last time, and since when without a break (the owner, 30 Dec 2026: "increases shells earned by 1 each activity for 24 hours")
       keys   the last rounds paid (a refresh never pays twice);  owe: over the day's limit, comes tomorrow
   · Everything that decides a number is in core below, without a page or a
     clock of its own: tests/check-v22790.js runs it, and the plan's prices.
   · v2.405.0, the owner: "when users retry a round they can't keep racking up shells". Alone, the same verses pay once
     a day, in whatever game, version or settings: fresh() below. A try too low to be paid can still be made good.
   · Winning pays nothing extra. Bots are nobody. No shells for an open page.
   · v2.296.0, the owner: more shells for each the more people finish a round
     together, Reviews by how many verses are in them, Origin only for a whole
     chapter hidden and revealed, the daily gift from 5. Every number a player
     reads comes from P below: never write one into a text (the check looks).

   · v2.399.0, the owner: "Maybe shells can be automatically collected when they open up 13 pages", and seen as they come:
     "it flies over to their shells area", "increases the shells like one by one". No gift waits for a press any more.

     TPShells.round(o), verses(keys), review(o), chapter(c), badge(id), gift()
     TPShells.have(), owned(id), buy(id), wear(...), TPShells.line(el) and the news
   A page without app-common.js (Origin) hands in what is needed: TPShells.use(). */
(function(root){
  "use strict";

  // ── Numbers ── (13pages/my-house/prices.py worked them out)
  var P = {
    welcome: 35, gift: [5, 6, 7, 8, 9, 10, 12],
    /* v2.706.0, the owner, 28 Dec 2026: "we don't want things to be too hard to achieve either", "ensure shells are full numbers". A round pays a good deal more, as
       many times a day as before: alone 12 (was 5), together 20 24 27 30 (was 12 15 18 20), and a day holds 600 (was 400). The rest that one plays or learns for went up
       by a quarter, to the nearest whole shell: review 2 and 20, verse 3 and 10 a day, chapter 10, friend 5 before. What comes for coming back (gift, streak), badges and
       prices stayed. To pay more or less, change it here and nowhere else; only whole numbers (tests/check-v2-whole-shells.js), then node tools/handbook.js. */
    review: 3, reviewMax: 25, streak: 10, rest: 2,      // a verse, the most for a day's verses, the most for days in a row
    verse: 4, verseDay: 13, chapter: 13, badge: 20, one: 50,
    solo: 12, soloDay: 3, tog: [20, 24, 27, 30], togDay: 8, samePair: 5,      // tog: with one other person, two, three, four or more
    fish: 6, fishDay: 10, driver: 1, quest: 6, two: 6, twoFriend: 8,      // in the world: a fish kept, so many a day; of it to whoever steers the boat; what a place's own quest pays, once a day in each
    half: 2,      // an accessory sold back at a merchant's brings half of what was paid (sellCore)
    /* the noticeboard (jobs.js; the plan 13pages/friends-together/JOBS.md): what a job of the day pays, so many a day; one small step of "First steps", and all six of them; all 13 pages;
       a verse from every chapter. A change of the amounts is one number here, every card and every line shows the new one. What it adds up to: jobs/earnings-jobs.js beside the plan */
    job: 10, jobDay: 3, jobStep: 5, jobFirst: 30, jobPages: 130, jobVerses: 44,
    /* the job of the week with friends (jobs-week.js), once a week: what the merchant gives for each fish of the big order, how many that is for friends and for whoever is alone, from how
       many one has a share; what the other two jobs bring each */
    order: 9, orderAll: 30, orderAlone: 10, orderLeast: 3, weekJob: 40,
    friend: 6, friendWeek: 5, dayCap: 600, pct: 60, words: 5,
    warm: 1, warmFor: 24,      // energised (energy.js): so much more for each thing that pays, for so many hours. Never more than that, however often
    thanks: 500      // what a tester begins with at the opening, the first day's gift included (thankYou)
  };
  /* bag (the owner, 28 Dec 2026: "You go up to the merchant … within the UI, you can either buy or sell … amongst the things to sell … fish"): 1: a fish kept goes into the bag
     and pays when it is sold (TPShells.sell); 0: it pays at once, as it does until a merchant in the world buys. Everything that hangs on it reads it here */
  var BAG = { on: 1 };
  var JOB_FIRST = ["hello", "choose", "verse", "fish", "place", "wave"];      // the six first steps (jobs-core.js, FIRST; the check holds them together)
  var QUESTS = ["village", "harvest", "circuit", "beach", "outback", "camp", "bridge", "city", "study", "train", "mountain", "lodge", "blossom", "library", "lake", "reef"];
  var BADGES_FROM = 1798209300000;   // achievements pay since My house opened
  var DAY = 86400000, NEW_DAY = 20 * 3600000, GIFT_GAP = 6 * 3600000, KEEP = 14;
  // What can be bought. Colours and accessories belong to one character, a vehicle to all.
  var COLS = { dolphin: ["coral", "navy", "mint", "lav"], wombat: ["sun", "coral", "sky", "rose"], turtle: ["sun", "sky", "lav", "cream"], cockatoo: ["coral", "sun", "mint", "navy"],
    koala: ["sun", "sky", "coral", "navy"], platypus: ["sun", "coral", "lav", "navy"], kookaburra: ["sky", "sun", "lav", "navy"], kangaroo: ["sky", "mint", "rose", "navy"],
    wallaby: ["rose", "sky", "coral", "cream"], magpie: ["sky", "sun", "mint", "navy"] };
  var RIDES = { skateboard: { price: 300, level: "fun" }, hoverboard: { price: 600, level: "wow" }, motorbike: { price: 600, level: "wow" }, glider: { price: 1200, level: "epic" } };
  /* Paint (the owner, 26 Dec 2026: "also custom colours on the vehicles should be purchaseable"). One paint is for one
     kind of vehicle, "p-glider-mint", and stays on it whichever character rides; "p-car-mint" is for every
     character's own car. Body, darker parts, and the thin lines. A vehicle's usual colours never cost a thing. */
  var PAINT = 60, PAINTS = { cherry: ["#d8323c", "#8e1c2a", "#fff1e0"], tangerine: ["#f5822a", "#a94d12", "#fff3dc"], sunshine: ["#f7c531", "#b07f12", "#3a3f4b"], meadow: ["#4fb24f", "#2a7034", "#fdf6e0"],
    mint: ["#43cdb4", "#1f8577", "#ffffff"], midnight: ["#27407c", "#16244a", "#f7c531"], grape: ["#7d55c7", "#4a2e86", "#ffd6ef"], bubblegum: ["#f27bb0", "#b54079", "#fff6fb"] };
  /* For the garage (the owner, 25 Dec 2026: "purchase items for the house", "at least 10 items they can start to purchase
     for their garage"). Seven places, one thing to a place; what is bought comes along into every character's garage.
     The shapes: furnish3d.js. house/home keeps what stands where: { rug: "cloud" } */
  var THINGS = { beanbag: ["seat", 80], bath: ["seat", 160], alarm: ["corner", 160], lighthouse: ["corner", 160], cloud: ["rug", 80], wave: ["rug", 40], australia: ["wall", 80], singer: ["wall", 80], biscuit: ["wall", 40], rainbow: ["wall", 40],
    goldfish: ["table", 40], fruit: ["table", 40], finder: ["table", 80], books: ["table", 40], star: ["lamp", 160], doves: ["lamp", 80], lights: ["door", 40], flags: ["door", 40],
    /* What stood in the characters' own garages (the owner, 26 Dec 2026: "remove more of the existing furnishings from the rooms to encourage customisation and move those
       removed furnishings to the shop"). Everybody can buy them, for any garage. Small ones cost little, so that a new player has the first one within days */
    armchair: ["seat", 160], salonstool: ["seat", 40], cornerstool: ["seat", 40], oldclock: ["corner", 160], divinghelmet: ["corner", 160], barrow: ["corner", 160], tanks: ["corner", 80], cap: ["corner", 80], plant: ["corner", 40],
    cake: ["table", 80], popcorn: ["table", 40], tins: ["table", 40], gumleaves: ["table", 40], mushrooms: ["table", 40], nest: ["table", 40], cones: ["table", 40], weights: ["table", 40],
    clocks: ["wall", 80], porthole: ["wall", 80], mask: ["wall", 80], belt: ["wall", 80], goldkey: ["wall", 80], signs: ["wall", 40], gloves: ["wall", 40], ringbell: ["wall", 40], oars: ["wall", 40], lifering: ["wall", 40], flippers: ["wall", 40], jars: ["wall", 40], hardhats: ["wall", 40], bikehelmet: ["wall", 40],
    mirrorball: ["lamp", 160],
    /* and from Wally's, once his new character sheet was there (27 Dec 2026) */
    hedge: ["corner", 160], pogo: ["wall", 80], wattle: ["table", 40], wateringcan: ["table", 40], flowerpots: ["table", 40], basket: ["lamp", 80] };
  /* The keepsakes (the owner, 28 Dec 2026: "a sculpture that can go in their house or something", "a keepsake for the house sounds great"): one small sculpture from each
     place of the world, given the first time its quest is done (apply, "quest"), never sold: price 0, owned["h-keepvillage"] = 1. The place, and what its
     keepsake is called. Milk and honey comes with the necklace, "w-milkhoney". The shapes: furnish3d.js; made in tools/blender/furnish/keepshop.py */
  var KEEPS = { village: ["Village Square", "마을 광장", "Village bell", "마을의 종"], harvest: ["Harvest Field", "추수 들판", "Windmill and apple cart", "풍차와 사과 수레"], circuit: ["Race day circuit", "경주장", "Finish line", "결승선"],
    beach: ["Beach road", "해변 도로", "Lighthouse and a letter", "등대와 편지"], outback: ["Outback", "아웃백", "Red rock waterhole", "붉은 바위 샘"], camp: ["The forest camp", "숲속 캠프", "Campfire", "모닥불"],
    bridge: ["Harbour Bridge", "하버 브리지", "Signal flags", "신호 깃발"], city: ["Night city", "밤의 도시", "Singing tiles", "노래하는 타일"], study: ["The detective’s room", "탐정의 방", "Gramophone", "축음기"], train: ["The night train", "야간열차", "Red engine", "빨간 기관차"],
    lodge: ["The snowy lodge", "눈 내리는 산장", "Milk and honey", "젖과 꿀"], blossom: ["Blossom valley", "꽃 피는 골짜기", "Kite with a verse", "말씀을 단 연"], library: ["The old library", "오래된 도서관", "Tower of books", "책 탑"],
    lake: ["The lake", "산 아래 호수", "Paper boat", "종이배"], mountain: ["The Mountain", "산", "Way to the top", "정상으로 가는 길"] };
  Object.keys(KEEPS).forEach(function(p){ THINGS["keep" + p] = ["table", 0]; });
  function keepOf(k){ var m = /^keep([a-z]+)$/.exec(k || ""); return m && Object.prototype.hasOwnProperty.call(KEEPS, m[1]) ? m[1] : ""; }      // the place a thing is the keepsake of
  function given(h, place){ var o = h.owned = h.owned || {}, k = "h-keep" + place; if (!Object.prototype.hasOwnProperty.call(KEEPS, place) || o[k]) return ""; o[k] = 1; if (place === "lodge") o["w-milkhoney"] = 1; return place; }
  function kept(h, g){ Object.keys((g || {}).owned || {}).forEach(function(k){ if (keepOf(k.slice(2)) && k.slice(0, 2) === "h-" || k === "w-milkhoney") (h.owned = h.owned || {})[k] = 1; }); return h; }      // what a guest was given comes along
  /* What another thing has taken the place of (the owner, 26 Dec 2026). Whoever bought the old one owns the new one, and it stands where the old one stood:
     nothing in an account is written anew, the old name is only read as the new one, here and in a friend's garage. */
  var ONCE = { lighthouse: "lampstand" };
  function has(own, item){
    var a = /^a-([a-z]+)-([a-z]+)$/.exec(item); if (a && knows(WORLD, a[2])) return !!(own && ACC[a[1]] && own["w-" + a[2]]);
    var m = /^h-([a-z]+)$/.exec(item); return !!(own && (own[item] || m && knows(ONCE, m[1]) && own["h-" + ONCE[m[1]]]));
  }
  /* The accessories (v2.359.0, the owner: "allow them to have multiple accessories because some accessories take up only
     a portion of their face", "by code rather than me getting every combination possible"). Each has a place, and a
     place holds one: what sits on another place stays on. What a character always had comes back when nothing else
     is on it. In 3D they are in characters3d-more.js and characters3d-wear.js, in the pictures avatars/wear/. */
  // v2.547.0, the owner: "maybe we can give everyone at least 2 accessories per category?" Wally's six came with the new character sheet.
  var ACC = {
    dolphin: { coral: "head", fishhat: "head", necklace: "neck", ring: "neck", net: "body", lifevest: "body", starfish: "ear", headphones: "ear" },
    wombat: { cap: "head", lamp: "head", clover: "neck", key: "neck", dungarees: "body", builder: "body", ladybird: "ear", pencil: "ear" },
    turtle: { sunhat: "head", teacup: "head", garland: "neck", watch: "neck", apron: "body", satchel: "body", pearl: "ear", snail: "ear" },
    cockatoo: { star: "head", rollers: "head", binoculars: "neck", ruff: "neck", raincoat: "body", jumper: "body", sunflower: "ear", comb: "ear" },
    koala: { crown: "head", beanie: "head", moon: "neck", pillow: "neck", blanket: "body", pyjamas: "body", gumflower: "ear", sign: "ear" },
    platypus: { boater: "head", duck: "head", stones: "neck", whistle: "neck", fishvest: "body", wetsuit: "body", lily: "ear", dragonfly: "ear" },
    kookaburra: { tophat: "head", partyhat: "head", flyscarf: "neck", bell: "neck", waistcoat: "body", sash: "body", butterfly: "ear", mic: "ear" },
    kangaroo: { bushhat: "head", laurel: "head", bandana: "neck", towel: "neck", robe: "body", pouch: "body", desertpea: "ear", plaster: "ear" },
    wallaby: { bottlebrush: "head", pot: "head", daisy: "neck", strawberry: "neck", bee: "body", runner: "body", olive: "ear", pinwheel: "ear" },
    magpie: { paperhat: "head", helmet: "head", scarf: "neck", spoon: "neck", smock: "body", buttons: "body", jewels: "ear", ticket: "ear" } };
  /* The pieces of the world (the owner, 28 Dec 2026: "different accessories that only exist if you travel to that place"). Each fits all ten and is kept
     once, owned["w-pumpkin"]; it has no other colours, and bots don't wear any, so whoever has one on was there. [place, price]: price 0 is never for shells.
     The twelve blessings come from Stamp's hall, one piece of each place from its merchant for a verse (world-verse.js), the others are bought there.
     In 3D: WORLD in characters3d-wear.js, the same names. */
  var WORLD = { breadbasket: ["head", 160], bunting: ["neck", 120], fruits: ["neck", 0], cloud: ["head", 160], bigstamp: ["head", 160], waxseal: ["neck", 120], pumpkin: ["head", 160], sheaf: ["body", 0], trophy: ["head", 160], flagcape: ["body", 0], sandcastle: ["head", 160], bottle: ["neck", 0], treefruit: ["ear", 0], lifecrown: ["head", 0], lifeshield: ["body", 0], mannajar: ["neck", 0], namestone: ["neck", 0], scepter: ["body", 0], daystar: ["head", 0], whiterobe: ["body", 0], lifebook: ["neck", 0], pillar: ["body", 0], threenames: ["head", 0], throneseat: ["body", 0] };
  /* drawn and built, and waiting for their places on the road and for their profile pictures: a piece moves up into WORLD, here and in characters3d-wear.js, once all ten wear it in both */
  var SOON = { swag: ["body", 160], opal: ["neck", 0], marshmallow: ["ear", 120], fireflies: ["neck", 0], ferry: ["head", 160], sailor: ["neck", 0], umbrella: ["head", 160], citylights: ["neck", 0], quill: ["ear", 0], magnifier: ["neck", 120], funnel: ["head", 160], suitcase: ["body", 0], snowglobe: ["head", 0], earmuffs: ["ear", 120], branches: ["head", 160], petalcape: ["body", 0], openbook: ["head", 0], bookworm: ["ear", 120] };
  var OWN_AT = { dolphin: "neck", wombat: "ear", turtle: "ear", cockatoo: "neck", kookaburra: "neck", wallaby: "ear" }, PLACES = ["body", "neck", "head", "ear"], SHOWN = ["head", "neck", "body", "ear"];      // from the inside out; and as the wardrobe has them
  var CLASH = { platypus: ["own", "lily"], cockatoo: ["own", "raincoat"], wallaby: ["own", "bottlebrush"] };      // two places, and still one in the other's way
  /* Of the world's pieces: what fills the room another one needs, on everybody ("*") or on one of the ten. Putting one on takes the other off, as with two on the same
     place. Measured with tests/clip.mjs (the owner, 28 Dec 2026: "let's make sure that models don't clip other models"). */
  var CROWDS = { "*": { cloud: "quill bookworm marshmallow treefruit earmuffs", bigstamp: "quill bookworm marshmallow treefruit earmuffs", snowglobe: "earmuffs marshmallow quill", funnel: "marshmallow quill", breadbasket: "marshmallow", throneseat: "quill",
    sailor: "flagcape petalcape whiterobe raincoat jumper pyjamas blanket builder dungarees fishvest wetsuit waistcoat robe bee runner smock buttons lifevest apron" },      // a sailor's collar lies where a coat lies: cloth on cloth in one place shows through in patches
    turtle: { flagcape: "bunting citylights fruits" }, magpie: { own: "earmuffs marshmallow bookworm treefruit quill" }, koala: { own: "earmuffs" } };      // what is too much for "own" is told to the 3D characters as well: ALONE in characters3d-wear.js
  function crowd(id, p, q){ return ["*", id].some(function(w){ var c = CROWDS[w] || {}; return (" " + (c[p] || "") + " ").indexOf(" " + q + " ") >= 0 || (" " + (c[q] || "") + " ").indexOf(" " + p + " ") >= 0; }); }
  function at(id, p){ return p === "own" ? OWN_AT[id] || "head" : (ACC[id] || {})[p] || (ACC[id] && knows(WORLD, p) ? WORLD[p][0] : ""); }
  function apart(id, p, q){ var c = CLASH[id] || []; return at(id, p) !== at(id, q) && !(c.indexOf(p) >= 0 && c.indexOf(q) >= 0) && !crowd(id, p, q); }
  function pieces(id){ return Object.keys(ACC[id] || {}); }      // its own; every(id): and those of the world
  function every(id){ return ACC[id] ? pieces(id).concat(Object.keys(WORLD)) : []; }
  function knows(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
  /* What one of them costs (the owner, 29 Dec 2026: "I just worry if things are too expensive based on how much they earn", then yes to 80 in place of 120): somebody
     who comes alone for the first time goes home with about a hundred shells, so the first accessory fits into the first visit. A piece of the world fits all ten and has its own price above */
  var ACC_PRICE = 80;
  function price(item){
    var m = /^([achpsvw])-([a-z]+)(?:-([a-z]+))?$/.exec(String(item)) || [];
    if (m[1] === "a" && knows(ACC, m[2]) && knows(ACC[m[2]], m[3] || "")) return ACC_PRICE;
    if (m[1] === "w" && !m[3]) return knows(WORLD, m[2]) ? WORLD[m[2]][1] : 0;
    if (m[1] === "v" && !m[3]) return RIDES[m[2]] ? RIDES[m[2]].price : 0;
    if (m[1] === "h" && !m[3]) return knows(THINGS, m[2]) ? THINGS[m[2]][1] : 0;
    if (m[1] === "p") return (m[2] === "car" || knows(RIDES, m[2])) && knows(PAINTS, m[3]) ? PAINT : 0;
    if (m[1] === "c" && COLS[m[2]] && COLS[m[2]].indexOf(m[3]) >= 0) return 40;
    if (m[1] === "s" && skinOf(m[2], { skin: item })) return skinPrice(m[3]);
    return 0;
  }

  /* Skin colours (v2.667.0, the owner, 28 Dec 2026: "ensure each one has at least 2 exciting colours that isn’t just a modified brightness or saturation"):
     six for each. The first is the usual one: always free, and no picture of its own. In 3D: characters3d/skin/ and SKINS in characters3d.js;
     flat: avatars/wear/<id>-s-<skin>.webp, the bare head, on which everything else is laid. */
  var SKINS = { dolphin: ["ocean", "river", "mist", "panda", "deep", "sunset"], wombat: ["earth", "opal", "sand", "berry", "burrow", "melon"], turtle: ["grass", "stars", "glass", "paint", "kelp", "coral"], cockatoo: ["cream", "galah", "snow", "camp", "midnight", "sherbet"], koala: ["cloud", "gum", "frost", "candy", "storm", "mango"], platypus: ["bank", "glow", "stone", "koi", "pool", "rasp"], kookaburra: ["bush", "wing", "honey", "maple", "wood", "grape"], kangaroo: ["gold", "flyer", "moon", "mint", "dusk", "bolt"], wallaby: ["rock", "climb", "wheat", "jaca", "ember", "spr"], magpie: ["bw", "kka", "first", "jumper", "ink", "plum"] };
  /* What they cost (the owner, 29 Dec 2026: "Skins to have prices. Outlandish skins cost more", then "Half price"). By how a colour looks: soft, a little lighter or darker; wild, borrowed from
     another animal; play, nothing one would meet in nature. To change a price, change its number; to move a colour, move its name; nothing else. The wardrobe and the
     merchant have them in this order, the cheapest first */
  var SKIN_KINDS = { soft: [40, "mist deep sand burrow glass kelp snow midnight frost storm stone pool honey wood moon dusk wheat ember first"], wild: [100, "river panda paint galah camp koi wing maple flyer climb kka ink"],
    play: [200, "sunset opal berry melon stars coral sherbet gum candy mango glow rasp grape mint bolt jaca spr jumper plum"] }, SKIN_IS = {};
  Object.keys(SKIN_KINDS).forEach(function(k){ SKIN_KINDS[k][1].split(" ").forEach(function(s){ SKIN_IS[s] = k; }); });
  function skinKind(s){ return knows(SKIN_IS, s) ? SKIN_IS[s] : ""; }      // "" for a usual one
  function skinPrice(s){ return skinKind(s) ? SKIN_KINDS[skinKind(s)][0] : 0; }
  Object.keys(SKINS).forEach(function(id){ SKINS[id].sort(function(a, b){ return skinPrice(a) - skinPrice(b); }); });
  var BODY = { dolphin: "finn", wombat: "wommy", turtle: "lumi", cockatoo: "koki", koala: "koda", platypus: "paddy", kookaburra: "kiki", kangaroo: "roo", wallaby: "wally", magpie: "maggie" };      // what their 3D files are called (AVATAR_TO_CHARACTER in characters3d.js)
  function skinOf(id, look){ var m = /^s-([a-z]+)-([a-z]+)$/.exec((look || {}).skin || ""); return m && m[1] === id && SKINS[id] && SKINS[id].indexOf(m[2]) > 0 ? m[2] : ""; }

  // The picture of a character as somebody wears it, or "" for the usual one.
  // look: { col: "c-koala-sky", ride: "v-glider", eye: "hazel" }  what is not known here, or belongs to another character, is left out
  //   and acc: { "a-koala-crown": "own" | "sky" }, off: "koala" (its own hat stays at home, also when nothing else is on). col is the colour of what it always had
  var EYES = ["brown", "light", "hazel", "green", "blue", "grey"];
  function colourOf(id, look){ var m = /^c-([a-z]+)-([a-z]+)$/.exec((look || {}).col || ""); return m && m[1] === id && COLS[id] && COLS[id].indexOf(m[2]) >= 0 ? m[2] : ""; }
  function eyeOf(look){ var e = (look || {}).eye; return EYES.indexOf(e) >= 0 ? e : ""; }
  // The paint on what they ride: its name, or "" for the usual colours
  function paintOf(look){ var p = (look || {}).paint; return typeof p === "string" && knows(PAINTS, p) ? p : ""; }
  // What is on, from the inside out: [["garland", "sun"], ["own", ""]]. Never two on one place; nothing at all only for whoever took off
  // what the character always wears (the owner, 28 Dec 2026: "Add option to remove the default accessories").
  function wearing(id, look){
    var acc = (look || {}).acc || {}, on = [];
    every(id).forEach(function(p){
      var c = acc["a-" + id + "-" + p];
      if (typeof c === "string" && on.every(function(q){ return apart(id, p, q[0]); })) on.push([p, COLS[id].indexOf(c) >= 0 && !knows(WORLD, p) ? c : ""]);
    });
    if (COLS[id] && (look || {}).off !== id && on.every(function(q){ return apart(id, "own", q[0]); })) on.push(["own", colourOf(id, look)]);
    return on.sort(function(a, b){ return PLACES.indexOf(at(id, a[0])) - PLACES.indexOf(at(id, b[0])); });
  }
  function face(id, look, plain){
    var on = wearing(id, look), e = eyeOf(look), s = skinOf(id, look), c = !s && on.length === 1 && on[0][0] === "own" ? on[0][1] : null;
    if (!COLS[id]) return "";
    if (c !== null) return c || e ? "avatars/looks/" + id + (c ? "-" + c : "") + (e ? "-" + e : "") + ".webp?v=6" : "";
    var src = "avatars/" + id + ".webp?v=10#wear=" + (s ? s + "!" : "") + on.map(function(p){ return p.join("."); }).join("+") + (e ? "~" + e : "");      // no picture of its own: put together below
    return root.TPWear && !plain ? root.TPWear.src(src) : src;
  }
  function lookKey(l){ l = l || {}; var a = l.acc || {}; return [l.col || "", l.ride || "", l.eye || "", l.off || "", l.skin || "", paintOf(l)].concat(Object.keys(a).sort().map(function(k){ return k + ":" + a[k]; })).join("|").replace(/^\|+$/, ""); }
  // Dressing: w is what the house keeps for one character, { col, acc: { crown: "sky" }, off }
  function dress(w, id, p, c){
    w = copy(w); var a = w.acc = w.acc || {};
    Object.keys(a).forEach(function(q){ if (q !== p && !apart(id, p, q)) delete a[q]; });
    if (p === "own"){ delete w.off; if (c) w.col = c; else delete w.col; } else a[p] = c || "own";
    if (!Object.keys(a).length) delete w.acc;
    return w;
  }
  function undress(w, id, p){
    w = copy(w); var a = w.acc || {};
    if (p === "own") w.off = 1; else delete a[p];
    if (!Object.keys(a).length) delete w.acc;
    return w;
  }
  // Nothing on one place ("head", "neck", "body", "ear"): whatever sits there comes off, what the character always wears too
  function clearOf(w, id, place){
    return ["own"].concat(every(id)).reduce(function(v, p){ return at(id, p) === place && (p === "own" || (v.acc || {})[p]) ? undress(v, id, p) : v; }, copy(w));
  }

  // Another skin colour, or the usual one: whatever is worn stays on
  function recolour(w, id, s){ w = copy(w); if (skinOf(id, { skin: "s-" + id + "-" + s })) w.skin = s; else delete w.skin; return w; }

  // ── The core: a house in, an event, a house out ──
  function num(v){ return typeof v === "number" && isFinite(v) ? v : 0; }
  function copy(v){ return v ? JSON.parse(JSON.stringify(v)) : {}; }
  function dayNo(ms, offMin){ return Math.floor((ms - offMin * 60000) / DAY); }
  function weekNo(day){ return Math.floor((day + 3) / 7); }          // weeks begin on Monday
  // To try things before Live: shells of their own (house/test), given and counted at the Test address only
  // (the owner, 2 Jan 2027, on only13.pages.dev: "let's us start testing on it". testing.json closes it there and on Test alike, before the reset)
  var TEST_AT = ["testinzon.github.io", "testin13.pages.dev", "only13.pages.dev"];
  function onTest(){ return !!root.location && TEST_AT.indexOf(root.location.hostname) >= 0; }
  function trial(h){ return onTest() && h && h.test ? Math.max(0, num(h.test.left)) : 0; }
  function balance(h){ var p = (h && h.purse) || {}; return Math.max(0, num(p.earned) - num(p.spent)) + trial(h); }
  // Days missed, forgiven or not. Only days that had reviews waiting count, and two a week are free.
  function streakAfter(rev, day){
    var n = num(rev.n), w = num(rev.w), u = num(rev.u), from = Math.max(num(rev.d) + 1, num(rev.nx));
    if (!rev.d) return { n: 0, w: weekNo(day), u: 0 };
    if (from < day - 60) from = day - 60;
    for (var d = from; d < day; d++){
      if (weekNo(d) !== w){ w = weekNo(d); u = 0; }
      if (u < P.rest) u++; else n = Math.max(0, Math.min(n, P.streak) - 1);
    }
    if (weekNo(day) !== w){ w = weekNo(day); u = 0; }
    return { n: n, w: w, u: u };
  }
  /* v2.374.0: the day of a player's things. A flight west, or another time zone picked
     on the device, brings yesterday back: the day's counts stay the later day's, or
     every limit would begin again. A day further ahead than any place on earth can be
     came from a wrong clock, and counts for nothing. */
  function ahead(k, day){ return num(k) > day + 1; }
  function dayOf(h, day){ var k = num(((h && h.day) || {}).k); return k === day + 1 ? k : day; }
  function giftOf(h, day){ var g = (h && h.gift) || {}; return ahead(g.k, day) ? { n: num(g.n), k: day - 1, a: num(g.a) } : g; }
  function giftStep(gift, day){
    if (!gift || !gift.k) return 0;
    return Math.max(0, Math.min(P.gift.length - 1, num(gift.n) + 1) - Math.max(0, day - gift.k - 1));   // a missed day is one step back
  }
  // Is today's gift there to take, and how much is it?
  function giftNow(h, c){
    var g = giftOf(h, c.day), open = c.day > num(g.k) && c.now - num(g.at) >= GIFT_GAP;
    var step = giftStep(g, c.day), today = ((h && h.day) || {}).k === dayOf(h, c.day) && h.day.done;
    return { open: open, step: step, base: P.gift[step], n: P.gift[step] * (today ? 2 : 1), taken: num(g.k) === c.day, a: num(g.a), doubled: !!g.x, done: !!today };
  }
  // Reviews: what n more verses are worth today, on top of rv already paid. Two sittings pay what one does.
  function versesWorth(rv, n){ var top = function(x){ return Math.min(P.reviewMax, P.review * x); }; return top(num(rv) + Math.max(0, Math.floor(num(n)))) - top(num(rv)); }
  function reviewWorth(h, day, n){
    var rev = (h && h.rev) || {}, d = (h && h.day) || {};
    day = dayOf(h, day);
    return n > 0 ? versesWorth(d.k === day ? d.rv : 0, n) + (rev.d === day ? 0 : Math.min(streakAfter(rev, day).n, P.streak)) : 0;
  }
  // The verses of a round, "5:3" each, as bits by chapter: { "5": 4 }
  function bitsOf(keys){
    var o = {};
    (keys || []).forEach(function(k){ var m = /^(\d+):(\d+)$/.exec(k), b; if (!m || +m[2] > 50) return; b = Math.pow(2, +m[2] - 1); if (!hasBit(o[m[1]], b)) o[m[1]] = num(o[m[1]]) + b; });
    return o;
  }
  function hasBit(bits, bit){ return Math.floor(num(bits) / bit) % 2 === 1; }
  /* Was a round alone on something new today? At least half of its verses must not have been paid for yet. So the same
     verses again pay nothing, nor a part of them, nor the same with a few more; learning on, verse after verse, does. */
  function newToday(d, bits){
    var all = 0, old = 0, paid = list(d.alone);
    Object.keys(bits).forEach(function(c){ for (var i = 0; i < 50; i++){ var bit = Math.pow(2, i); if (!hasBit(bits[c], bit)) continue; all++; if (paid.some(function(p){ return hasBit(p[c], bit); })) old++; } });
    return !all || old * 2 <= all;
  }
  function list(v){ return (Array.isArray(v) ? v : Object.keys(v || {}).map(function(k){ return v[k]; })).filter(Boolean); }
  function togPays(others){ return P.tog[Math.min(others, P.tog.length) - 1]; }
  function mark(h, day, bit){
    var w = h.week = h.week || {};
    w[day] = num(w[day]) | bit;
    Object.keys(w).forEach(function(k){ if (+k < day - KEEP || ahead(k, day)) delete w[k]; });
  }
  /* Energised (energy.js; the owner, 30 Dec 2026: "Refreshing at a campfire increases shells earned by 1 each activity for 24 hours", "Energised gives the shell bonus",
     "Energised again refreshes the timer"). a: the last time it happened, s: since when it has gone on without a break, so that what was earned without a line and is told of
     later still counts by the moment it was earned. A moment that lies ahead (a wrong clock) counts for nothing */
  var WARM = P.warmFor * 3600000, SLIP = 300000;
  function warmAt(h, t){ var e = (h && h.warm) || {}, a = num(e.a), s = num(e.s) || a; return a > 0 && t < a + WARM && t >= s - SLIP && a - s >= 0; }
  function warmLeft(h, now){ var a = num(((h && h.warm) || {}).a); return a > 0 && a <= now + SLIP ? Math.max(0, Math.min(WARM, a + WARM - now)) : 0; }
  /* Cheering friends on from any page (the owner, 30 Dec 2026: "13 Pages main you can give encouragement to multiple friend at once to energise them and more points as they study and play as well").
     It stands on the sender's own profile, which friends hear anyway: users/<sender>/profile/cheers/<slot> = { t: when, n: which line, or "t" for a thank you, to: "*" for every friend, else the
     first five letters of each one's id, in one string }. So nobody writes into anybody else's account (no rule to change), and one sending is one write of at most 300 letters, however many
     friends. Whoever it is for is energised once they see it (bell.js). The ready-made words, in the order they are shown: the number goes over the wire, so only ever add at the end */
  var CHEERS = [["Keep going!", "힘내요!"], ["Well recited!", "말씀 정말 잘 외웠어요!"], ["You're doing great!", "정말 잘하고 있어요!"], ["One verse at a time!", "한 구절씩, 천천히!"], ["I'm cheering for you!", "제가 응원할게요!"], ["So glad you're here!", "함께라서 기뻐요!"], ["We are one!", "우리는 하나!"], ["Blessings to you!", "축복해요!"]];
  var CHEER_FOR = 7 * DAY /* it waits so long for somebody who is away */, CHEER_REST = 3600000 /* the same friend again after an hour: until then they are shown as cheered on */, SHORT = 5;
  function shortId(u){ return String(u).slice(0, SHORT); }
  function cheerTo(e, u){ var to = String((e || {}).to || ""), k = shortId(u); if (to === "*") return true; for (var i = 0; i < to.length; i += SHORT) if (to.substr(i, SHORT) === k) return true; return false; }
  // the newest of somebody's cheers that is for u, a week at most: { t, n } or null. since: when the two became friends
  function cheerFor(map, u, now, since){
    var top = null; Object.keys(map || {}).forEach(function(k){ var e = map[k] || {}, t = num(e.t); if (t > 0 && t <= now + 600000 && now - t < CHEER_FOR && t >= num(since) - 60000 && (!top || t > top.t) && (e.n === "t" || CHEERS[e.n]) && cheerTo(e, u)) top = { t: t, n: e.n }; });
    return top;
  }
  function cheerRest(map, u, now){ var e = cheerFor(map, u, now); return e && e.n !== "t" ? Math.max(0, Math.min(CHEER_REST, e.t + CHEER_REST - now)) : 0; }
  // what to write for one sending: the new one in, what is over a week old out, and whoever is cheered on now taken out of the older ones, so it never grows past the number of friends
  function cheerUp(map, ids, all, n, now, stamp){
    var up = {}, k = "c" + Math.floor(now).toString(36), gone = {}; ids.forEach(function(u){ gone[shortId(u)] = 1; }); while (map && map[k]) k += "x";
    up[k] = { t: stamp === undefined ? now : stamp, n: n, to: all ? "*" : Object.keys(gone).join("") };
    Object.keys(map || {}).forEach(function(o){ var e = map[o] || {}, to = String(e.to || ""), left = ""; if (all && n !== "t" || !(now - num(e.t) < CHEER_FOR)){ up[o] = null; return; } if (to === "*") return;
      for (var i = 0; i < to.length; i += SHORT) if (!gone[to.substr(i, SHORT)]) left += to.substr(i, SHORT); if (!left) up[o] = null; else if (left !== to) up[o + "/to"] = left; });
    return up;
  }
  var WARMS = { together: 1, solo: 1, chapter: 1, quest: 1, two: 1, job: 1 };      // what counts as something done: once for each, beside what it pays
  /* c: { now, day, account, stamp }  now and day by the server's clock; stamp: what stands for "now" in the database */
  function apply(was, ev, c){
    var h = copy(was), parts = [], note = "", gave = "";
    // Something that waited for the line counts for the day it was done, as long as nothing newer has happened (due, below)
    var on = num(ev.day);
    if (on && on < c.day && on > c.day - 8 && !(num((h.day || {}).k) > on)) c = Object.assign({}, c, { day: on });
    else c = Object.assign({}, c, { day: dayOf(h, c.day) });
    if (h.gift && ahead(h.gift.k, c.day)) h.gift = Object.assign(giftOf(h, c.day), { at: 0 });
    if (h.rev && ahead(h.rev.d, c.day)) h.rev = Object.assign({}, h.rev, { d: c.day - 1, nx: c.day, w: weekNo(c.day), u: 0 });
    var add = function(k, n, x){ if (n > 0) parts.push(Object.assign({ k: k, n: n }, x || {})); };
    var first = !h.purse;
    var d = h.day && h.day.k === c.day ? h.day : h.day = { k: c.day };
    var finished = false, bagged = 0, crated = 0, when = num(ev.t) > 0 && num(ev.t) <= c.now && c.now - num(ev.t) < 8 * DAY ? num(ev.t) : c.now, warm = warmAt(h, when) && num((h.warm || {}).a) <= c.now + SLIP, more = false;

    if (ev.type === "round"){
      h.keys = Array.isArray(h.keys) ? h.keys : [];
      if (!ev.key || h.keys.indexOf(ev.key) >= 0) return null;
      h.keys = h.keys.concat(ev.key).slice(-20);
      finished = num(ev.words) >= P.words || num(ev.pct) >= P.pct;      // v2.405.0: a round given up after a word or two is none
      var bits = bitsOf(ev.verses), people = (ev.people || []).filter(function(id, i, a){ return id && a.indexOf(id) === i; });
      if (!people.length && !newToday(d, bits)) note = "";      // the same verses once more: not a word about shells
      else if (num(ev.pct) < P.pct || num(ev.words) < P.words) note = num(ev.pct) < P.pct ? "low" : "few";      // all right in a round of four words is not "get 60% right"
      else if (people.length){
        var pair = people.length === 1 ? String(people[0]).replace(/[.#$\/\[\]]/g, "") : "";
        if (num(d.tog) >= P.togDay) note = "togDay";
        else if (pair && num((d.p || {})[pair]) >= P.samePair) note = "pair";
        else {
          d.tog = num(d.tog) + 1; d.tg = num(d.tg) + togPays(people.length);
          if (pair){ d.p = d.p || {}; d.p[pair] = num(d.p[pair]) + 1; }
          add("together", togPays(people.length), { people: people.length + 1 });
        }
        var wk = weekNo(c.day);
        if (!h.wk || h.wk.k !== wk) h.wk = { k: wk };
        (ev.friends || []).forEach(function(f){
          if (people.indexOf(f) < 0) return;
          h.wk.f = h.wk.f || {};
          if (h.wk.f[f] || Object.keys(h.wk.f).length >= P.friendWeek) return;
          h.wk.f[f] = 1; add("friend", P.friend, { who: f });
        });
      }
      else if (num(d.solo) >= P.soloDay) note = "soloDay";
      else { d.solo = num(d.solo) + 1; if (Object.keys(bits).length) d.alone = list(d.alone).concat(bits); add("solo", P.solo); }
    }
    else if (ev.type === "verses"){
      var fresh = 0;
      h.v = h.v || {};
      (ev.verses || []).forEach(function(k){
        var m = /^(\d+):(\d+)$/.exec(k); if (!m) return;
        var bit = Math.pow(2, +m[2] - 1), have = num(h.v[m[1]]);
        if (Math.floor(have / bit) % 2 === 1) return;
        if (num(d.verse) >= P.verseDay) return;      // still new tomorrow
        h.v[m[1]] = have + bit; d.verse = num(d.verse) + 1; fresh++;
      });
      if (!fresh) return null;
      add("verse", fresh * P.verse, { count: fresh });
    }
    else if (ev.type === "review"){
      // n: the verses of this sitting with a real try. all: nothing is left for today, and only then do days in a row count.
      // v2.459.0 (the owner, 26 Dec 2026): "I don't remember" pays nothing. seen: every verse answered, those included. The day
      // still counts and the row goes on, but it pays its extra, and doubles the gift, only with a real try among them.
      h.keys = Array.isArray(h.keys) ? h.keys : [];
      if (ev.key && h.keys.indexOf(ev.key) >= 0) return null;      // sent twice over a bad line
      var rev = h.rev || {}, count = Math.max(0, Math.floor(num(ev.n))), pays = versesWorth(d.rv, count), s = streakAfter(rev, c.day), done = !!ev.all && (count > 0 || num(ev.seen) > 0) && rev.d !== c.day, tried = num(d.rv) + count > 0;
      if (!done && !pays) return null;
      if (ev.key) h.keys = h.keys.concat(ev.key).slice(-20);
      if (count) d.rv = num(d.rv) + count;
      add("review", pays, { count: count }); if (pays > 0 && !d.wr && warm){ d.wr = 1; more = true; }      // a day's verses are one thing done, in however many sittings
      if (done){
        if (tried) add("streak", Math.min(s.n, P.streak), { days: s.n + 1 });
        h.rev = { n: s.n + 1, d: c.day, nx: num(ev.next) > c.day ? ev.next : c.day + 1, w: s.w, u: s.u };
        mark(h, c.day, 2); finished = tried;
      }
    }
    else if (ev.type === "chapter"){
      h.ch = h.ch || {};
      if (h.ch[ev.c]) return null;
      h.ch[ev.c] = 1; add("chapter", P.chapter, { c: ev.c });      // the one thing Origin pays for; it isn't a round
    }
    /* In the world (the owner, 28 Dec 2026: "How about six?", "you can catch 10 a day"). A fish kept after its verse: { key, f, boat }. The day's number stands here, in the
       same change that counts it, so a second page, a second device or the same line sent twice can't add an eleventh. boat: somebody else steers, and one shell is theirs */
    else if (ev.type === "fish"){
      var F = h.fish = h.fish || {}, done_ = list(F.k);
      if (!ev.key || !/^[a-z]{3,10}$/.test(ev.f || "") || done_.indexOf(ev.key) >= 0 || num(d.fish) >= P.fishDay) return null;
      if (ev.f === "bottle"){ d.fish = num(d.fish) + 1; F.k = done_.concat(ev.key).slice(-12); add("fish", P.fish, { f: "bottle" }); more = true; }      // a bottle from the sea (world-bottles.js): one of the day's ten, paid at once, and no fish: it goes into no bag and no count of them
      else {
      d.fish = num(d.fish) + 1; F.n = num(F.n) + 1; F.k = done_.concat(ev.key).slice(-12); F.s = F.s || {}; F.s[ev.f] = num(F.s[ev.f]) + 1;
      if (num(ev.cm) > num((F.cm || {})[ev.f])) (F.cm = F.cm || {})[ev.f] = Math.round(num(ev.cm));
      var worth = P.fish - (ev.boat ? P.driver : 0), C_ = (h.jobs || {}).wk; if (C_ && C_.j === "fish" && !C_.off && !C_.full && !C_.paid && num(C_.p) < P.orderAll && !Object.keys((h.jobs || {}).on || {}).some(function(k){ return /:supper$/.test(k); })){ C_.p = num(C_.p) + 1; C_.b = C_.b || {}; C_.b[ev.f] = num(C_.b[ev.f]) + 1; C_.w = num(C_.w) + worth; bagged = worth; crated = C_.p; }      // the week's big order: into its crate, so no merchant buys it by mistake
      else if (BAG.on){ F.b = F.b || {}; F.b[ev.f] = num(F.b[ev.f]) + 1; F.w = num(F.w) + worth; bagged = worth; } else add("fish", worth, { f: ev.f }); more = true;      // energised: the one more comes at once, the fish itself pays when it is sold
      }
    }
    /* The bag's fish, all of them at one tap, to a merchant: b: how many of each sort, w: what they are worth together (a fish caught aboard is worth one less, the driver has had it).
       An empty bag pays nothing, so the same sale sent twice is one */
    else if (ev.type === "sell"){
      var B_ = h.fish || {}, many = bagN(B_); if (!many || !(num(B_.w) > 0)) return null;
      add("sold", num(B_.w), { count: many }); delete B_.b; delete B_.w;
    }
    /* The driver's shell (waterside.js): the catcher's page has paid five and laid the sixth out. "d…": I steered and took it. "b…": nobody took it, so it is the
       catcher's after all. Once for each fish, and never more than five full boats in a day */
    else if (ev.type === "tip"){
      var K_ = h.fish = h.fish || {}, had_ = list(K_.t), was_ = /^d/.test(ev.key || "") ? "tip" : "";
      if (!/^[bd][0-9a-z_|]{6,40}$/.test(ev.key || "") || had_.indexOf(ev.key) >= 0 || (was_ && num(d.tip) >= P.fishDay * 5) || (!was_ && num(d.tb) >= P.fishDay)) return null;
      K_.t = had_.concat(ev.key).slice(-12); if (was_) d.tip = num(d.tip) + 1; else d.tb = num(d.tb) + 1; if (!was_ && BAG.on && num(K_.w) > 0){ K_.w = num(K_.w) + P.driver; bagged = P.driver; } else add("fish", P.driver, { t: 1 });
    }
    // The quest of a place, once a day: { place }. The first time ever it gives the place's keepsake too (given)
    else if (ev.type === "quest"){
      if (QUESTS.indexOf(ev.place) < 0 || (d.q || {})[ev.place]) return null;
      (d.q = d.q || {})[ev.place] = 1; add("quest", P.quest, { place: ev.place }); gave = given(h, ev.place);
    }
    // A thing for two (two.js), once a day in each place, beside its quest: { place, friend: with a friend, not with the helper }
    else if (ev.type === "two"){
      if (QUESTS.indexOf(ev.place) < 0 || (d.two || {})[ev.place]) return null;
      (d.two = d.two || {})[ev.place] = 1; add("two", ev.friend ? P.twoFriend : P.two, { place: ev.place });
    }
    /* The noticeboard. A job of the day: { id, k: the day it hung there }, once, today's or yesterday's (one was under way at midnight), so many for each day. fish: so many
       go out of the bag with it, in the same change, at what they are worth */
    else if (ev.type === "job"){
      var B = h.jobs = h.jobs || {}, paid = B.p = B.p || {}, k_ = Math.floor(num(ev.k)); Object.keys(paid).forEach(function(k){ if (+k < c.day - 1 || +k > c.day + 1) delete paid[k]; });
      if (!/^[a-z]{3,12}$/.test(ev.id || "") || k_ > c.day || k_ < c.day - 1 || (paid[k_] || {})[ev.id] || Object.keys(paid[k_] || {}).length >= P.jobDay) return null;
      var n_ = Math.floor(num(ev.fish)); if (n_ > 0){ var w_ = outOf(h, n_); if (w_ < 0) return null; add("sold", w_, { count: n_ }); }
      (paid[k_] = paid[k_] || {})[ev.id] = 1; if (B.on) delete B.on[k_ + ":" + ev.id]; add("job", P.job, { id: ev.id });
    }
    /* The job of the week (jobs-week.js), one at a time, in h.jobs.wk = { k: the week, j: which, of: the friend who began it, or not there, p: my part, b, w: the fish in the crate and what they are worth,
       off: new fish go into the bag, paid }. do: "take" { k, j, of }, "crate" (the bag's fish, up to n), "off" { off }, "part" { p }, "back" (it is over: fish go home), "full" (it is whole), "pay" { k, alone, n: so many share, out: without a share }  */
    else if (ev.type === "week"){
      var J_ = h.jobs = h.jobs || {}, K = J_.wk, wk_ = Math.floor(num(ev.k)), home = function(x){ if (x && x.j === "fish" && !x.paid){ inTo(h, num(x.p), num(x.w), x); } };
      if (ev.do === "take"){ if (["fish", "chapter", "letter"].indexOf(ev.j) < 0 || !(wk_ > 0) || num(J_.wd) >= wk_) return null; if (K && K.k === wk_ && K.j === ev.j){ if (K.paid || (K.of || "") === (ev.of || "")) return null; if (ev.of) K.of = String(ev.of); else delete K.of; } else { home(K); K = J_.wk = { k: wk_, j: ev.j, p: ev.j === "letter" ? {} : 0 }; if (ev.of) K.of = String(ev.of); } }
      else if (!K || K.k !== wk_ || K.paid) return null;
      else if (ev.do === "off"){ if (ev.off) K.off = 1; else delete K.off; }
      else if (ev.do === "full"){ if (K.full) return null; K.full = 1; }
      else if (ev.do === "crate"){ var c_n = Math.min(bagN(h.fish), Math.floor(num(ev.n)), P.orderAll - num(K.p)); if (K.j !== "fish" || K.full || c_n < 1) return null; K.w = num(K.w) + outOf(h, c_n, K); K.p = num(K.p) + c_n; }
      else if (ev.do === "part"){ if (K.j === "chapter"){ var bit = Math.pow(2, Math.floor(num(ev.v)) - 1); if (!(ev.v >= 1 && ev.v <= 30) || hasBit(K.p, bit)) return null; K.p = num(K.p) + bit; } else if (K.j === "letter" && /^a[0-3]$/.test(ev.v || "")){ K.p = K.p || {}; if (K.p[ev.v]) return null; K.p[ev.v] = Math.floor(num(ev.at)) || c.now; } else return null; }
      else if (ev.do === "back"){ home(K); delete J_.wk; }
      else if (ev.do === "pay"){
        if (num(J_.wd) >= wk_) return null; var got_ = P.weekJob;
        if (K.j === "fish"){ var mine_ = num(K.p); got_ = 0; if (ev.alone){ if (mine_ < P.orderAlone) return null; got_ = P.order * P.orderAlone; if (mine_ > P.orderAlone) inTo(h, mine_ - P.orderAlone, Math.round(num(K.w) * (mine_ - P.orderAlone) / mine_), K); } else if (mine_ >= P.orderLeast && !ev.out) got_ = Math.round(P.order * P.orderAll / Math.max(1, Math.min(4, Math.floor(num(ev.n))))); else inTo(h, mine_, num(K.w), K); }
        else if (K.j === "chapter" ? !(num(K.p) > 0) : !Object.keys(K.p || {}).length) got_ = 0;
        K.paid = 1; delete K.w; delete K.b; J_.wd = wk_; J_.wn = got_; add("job", got_, { id: "week" }); }
      else return null;
    }
    /* What stays on the board until it is done: { id: "first", s: one of its six }, { id: "pages" } once all 13 are there, { id: "verses", c: a chapter } */
    else if (ev.type === "road"){
      var R_ = h.jobs = h.jobs || {}, done__ = R_.done = R_.done || {};
      if (ev.id === "first"){ var s_ = R_.first = R_.first || {}; if (JOB_FIRST.indexOf(ev.s) < 0 || s_[ev.s]) return null; s_[ev.s] = 1; add("job", P.jobStep, { id: "first" }); if (!done__.first && JOB_FIRST.every(function(x){ return s_[x]; })){ done__.first = 1; add("job", P.jobFirst, { id: "first", whole: 1 }); } }
      else if (ev.id === "verses"){ var c_ = Math.floor(num(ev.c)), m_ = num(R_.ch), bit_ = Math.pow(2, c_ - 1); if (c_ < 1 || c_ > 22 || hasBit(m_, bit_)) return null; m_ = R_.ch = m_ + bit_; if (m_ === Math.pow(2, 22) - 1 && !done__.verses){ done__.verses = 1; add("job", P.jobVerses, { id: "verses" }); } }
      else if (ev.id === "pages"){ if (done__.pages || Object.keys((h.world || {}).pages || {}).length < 13) return null; done__.pages = 1; add("job", P.jobPages, { id: "pages" }); }
      else return null;
    }
    /* energised, at a fire or by somebody: the full time from now on. Told late (no line), it counts from when it was */
    else if (ev.type === "warm"){
      var from = c.now - when > 60000 ? when : c.stamp, on_ = h.warm && warmAt(h, when), had__ = num((h.warm || {}).a);
      if (on_ && had__ >= when) return null;      // something newer has said so already
      if (when + WARM <= c.now) return null;
      h.warm = { a: from, s: on_ ? num(h.warm.s) || had__ : from };
    }
    else if (ev.type === "badge"){
      h.ach = h.ach || {};
      if (h.ach[ev.id] || /^origin_/.test(ev.id)) return null;
      h.ach[ev.id] = 1; add("badge", ev.id === "all_one" ? P.one : P.badge, { id: ev.id });
    }
    else if (ev.type === "gift"){
      var g = giftNow(h, c);
      if (!g.open) return null;
      h.gift = { n: g.step, k: c.day, at: c.stamp, a: g.base };
      add("gift", g.base, { step: g.step });
      if (g.done){ h.gift.x = 1; add("double", g.base); }
      mark(h, c.day, 1);
    }
    else if (ev.type === "guest"){                     // what a guest had, brought along at sign-up
      if (!(num(ev.n) > 0)) return null;
      if (!first) return joined(h, ev, c);
      ["gift", "rev", "wk", "week", "v", "ch", "keys", "told", "day", "fish", "world", "jobs", "warm"].forEach(function(k){ if (ev.house && ev.house[k] != null) h[k] = JSON.parse(JSON.stringify(ev.house[k])); }); kept(h, ev.house);
      if (h.gift && ahead(h.gift.k, c.day)) h.gift = giftOf(h, c.day);
      if (h.gift) h.gift.at = c.stamp;
      worldOf(h, ev.house);
      add("guest", Math.min(P.dayCap, num(ev.n)));
    }
    else return null;

    if (warm && P.warm && (more || parts.some(function(x){ return WARMS[x.k] && (x.k !== "job" || ev.type === "job" || ev.type === "week"); }))){ add("warm", P.warm); d.wm = num(d.wm) + 1; }
    // "doubled on completing a round of anything": today's gift, once
    if (finished){
      d.done = 1;
      if (h.gift && h.gift.k === c.day && !h.gift.x){ h.gift.x = 1; add("double", num(h.gift.a)); }
    }
    if (first && ev.type !== "guest" && parts.length) add("welcome", P.welcome);
    var made = into(h, parts, note, first, c); if (bagged) made.kept = bagged; if (crated) made.crate = crated; if (gave) made.keep = gave; return made;      // kept: worth so much, once it is sold
  }
  /* so many fish out of the bag, of whatever there is most of; what they are worth, or -1 when there aren't so many. to: a crate { b }. inTo: back out of one */
  function outOf(h, n, to){ var F = h.fish || {}, have = bagN(F), w, todo = n; if (have < n) return -1; w = have === n ? num(F.w) : Math.min(num(F.w), Math.round(num(F.w) * n / have)); Object.keys(F.b || {}).sort(function(x, y){ return num(F.b[y]) - num(F.b[x]) || (x < y ? -1 : 1); }).forEach(function(x){ var t = Math.min(todo, num(F.b[x])); todo -= t; F.b[x] = num(F.b[x]) - t; if (!F.b[x]) delete F.b[x]; if (to && t){ to.b = to.b || {}; to.b[x] = num(to.b[x]) + t; } }); F.w = num(F.w) - w; if (have === n){ delete F.b; delete F.w; } return w; }
  function inTo(h, n, w, from){ if (!(n > 0)) return; var F = h.fish = h.fish || {}, b = (from || {}).b || {}, todo = n; F.b = F.b || {}; Object.keys(b).forEach(function(x){ var t = Math.min(todo, num(b[x])); todo -= t; if (t) F.b[x] = num(F.b[x]) + t; }); if (todo > 0) F.b.crate = num(F.b.crate) + todo; F.w = num(F.w) + w; }
  function bagN(F){ var n = 0, b = (F || {}).b || {}; Object.keys(b).forEach(function(k){ n += num(b[k]); }); return n; }
  function into(h, parts, note, first, c){
    // Shells are whole, always, whoever hands them in and however they were shared out: everything that is paid comes through here
    parts.forEach(function(x){ x.n = Math.round(x.n); }); parts = parts.filter(function(x){ return x.n > 0; });
    // Into the purse, never more than a day's worth; the rest comes with the next ones.
    var p = h.purse || { earned: 0, spent: 0, today: 0, dayAt: 0 };
    var newDay = first || (typeof p.dayAt === "number" && (c.now - p.dayAt > NEW_DAY + 5000 || p.dayAt - c.now > DAY));
    var want = parts.reduce(function(n, x){ return n + x.n; }, 0) + Math.round(num(h.owe));
    var got = Math.min(want, Math.max(0, P.dayCap - (newDay ? 0 : num(p.today))));
    if (got > 0){
      if (newDay){ p.today = got; p.dayAt = c.stamp; } else p.today = num(p.today) + got;
      p.earned = num(p.earned) + got; p.spent = num(p.spent);
      h.purse = p;
    }
    if (want > got) h.owe = want - got; else delete h.owe;
    return { h: h, parts: parts, got: got, note: note, first: first };
  }
  /* v2.399.0: a guest who signs in to an account that has shells of its own keeps what they earned as well ("Sign in to
     keep them", the page says, and until now they were dropped without a word). Nothing counts twice: no second
     welcome, no second gift for a day, no verse the account was paid for, no more than a day allows. */
  function joined(h, ev, c){
    var g = ev.house || {}, key = "guest|" + num(g.born), n = num(ev.n) - P.welcome, d = h.day, gd = g.day && g.day.k === d.k ? g.day : {}, gg = g.gift || {}, mine = h.gift || {};
    h.keys = Array.isArray(h.keys) ? h.keys : [];
    if (h.keys.indexOf(key) >= 0) return null;
    h.keys = h.keys.concat(key).slice(-20);
    if (num(gg.k) && !ahead(gg.k, c.day)){
      if (num(gg.k) === num(mine.k)) n -= num(gg.a) * (gg.x ? 2 : 1);
      else if (num(gg.k) > num(mine.k) && c.now - num(mine.at) < GIFT_GAP) n -= num(gg.a) * (gg.x ? 2 : 1);      // the account's own comes in a few hours
      else if (num(gg.k) > num(mine.k)) h.gift = Object.assign({ n: giftStep(mine, gg.k), k: gg.k, at: c.stamp, a: P.gift[giftStep(mine, gg.k)] }, gg.x ? { x: 1 } : {});
    }
    h.v = h.v || {};
    Object.keys(g.v || {}).forEach(function(k){
      for (var i = 0; i < 40; i++){ var bit = Math.pow(2, i), has = Math.floor(num(h.v[k]) / bit) % 2 === 1; if (Math.floor(num(g.v[k]) / bit) % 2 !== 1) continue; if (has) n -= P.verse; else h.v[k] = num(h.v[k]) + bit; }
    });
    var top = function(x){ return Math.min(P.reviewMax, P.review * x); };
    n -= top(num(d.rv)) + top(num(gd.rv)) - top(num(d.rv) + num(gd.rv));
    // Rounds the account had been paid for, or was not going to be paid for any more (v2.405.0: the ones together too)
    var alone = num(gd.solo), left = Math.max(0, P.soloDay - num(d.solo)), good = 0, tog = num(gd.tog);
    list(gd.alone).forEach(function(b){ alone--; if (good < left && newToday(d, b)){ good++; d.alone = list(d.alone).concat(b); } });
    var twice = num(gd.solo) - good - Math.min(Math.max(0, alone), left - good);      // things that don't count again: the one more each of them brought goes too
    n -= P.solo * twice; if (tog) twice += Math.max(0, Math.min(tog, num(d.tog) + tog - P.togDay)); if (num(d.wr) && num(gd.wr)) twice++;
    if (tog) n -= Math.ceil(num(gd.tg || tog * P.tog[0]) * Math.max(0, Math.min(tog, num(d.tog) + tog - P.togDay)) / tog);
    Object.keys(gd.p || {}).forEach(function(k){ d.p = d.p || {}; d.p[k] = num(d.p[k]) + num(gd.p[k]); });
    ["solo", "tog", "tg", "verse", "rv"].forEach(function(k){ if (num(gd[k])) d[k] = num(d[k]) + num(gd[k]); });
    // Fish and quests of the same day: together no more than a day allows
    var over = Math.max(0, num(d.fish) + num(gd.fish) - P.fishDay); var gb = copy(g.fish || {}), drop_ = Math.min(over, bagN(gb)); if (drop_){ var left_ = drop_, had = bagN(gb); Object.keys(gb.b).forEach(function(k){ var x = Math.min(left_, num(gb.b[k])); gb.b[k] = num(gb.b[k]) - x; left_ -= x; if (!gb.b[k]) delete gb.b[k]; }); gb.w = had === drop_ ? 0 : Math.max(0, num(gb.w) - drop_ * P.fish); }
    if (num(gd.fish)){ twice += over; n -= (over - drop_) * P.fish; d.fish = Math.min(P.fishDay, num(d.fish) + num(gd.fish)); }
    if (g.fish){ var gf = g.fish, mf = h.fish = h.fish || {}; mf.n = num(mf.n) + Math.max(0, num(gf.n) - over); mf.s = mf.s || {}; Object.keys(gf.s || {}).forEach(function(k){ mf.s[k] = num(mf.s[k]) + num(gf.s[k]); }); if (num(gb.w) > 0){ mf.b = mf.b || {}; Object.keys(gb.b || {}).forEach(function(k){ mf.b[k] = num(mf.b[k]) + num(gb.b[k]); }); mf.w = num(mf.w) + num(gb.w); } }
    Object.keys(gd.q || {}).forEach(function(k){ d.q = d.q || {}; if (d.q[k]){ n -= P.quest; twice++; } else d.q[k] = 1; });
    Object.keys(gd.two || {}).forEach(function(k){ d.two = d.two || {}; if (d.two[k]){ n -= P.two; twice++; } else d.two[k] = 1; });
    if (g.jobs){ var gj = g.jobs, mj = h.jobs = h.jobs || {}; mj.p = mj.p || {};      // the board: a job both have done pays once, and together no more than a day holds
      Object.keys(gj.p || {}).forEach(function(k){ var to = mj.p[k] = mj.p[k] || {}; Object.keys(gj.p[k] || {}).forEach(function(x){ if (to[x] || Object.keys(to).length >= P.jobDay){ n -= P.job; twice++; } else to[x] = 1; }); });
      mj.done = mj.done || {}; mj.first = mj.first || {}; Object.keys(gj.first || {}).forEach(function(x){ if (mj.first[x]) n -= P.jobStep; else mj.first[x] = 1; });
      if ((gj.done || {}).first){ if (mj.done.first) n -= P.jobFirst; mj.done.first = 1; } if ((gj.done || {}).pages){ if (mj.done.pages) n -= P.jobPages; mj.done.pages = 1; } if ((gj.done || {}).verses){ if (mj.done.verses) n -= P.jobVerses; mj.done.verses = 1; }
      for (var j_ = 0; j_ < 22; j_++) if (hasBit(gj.ch, Math.pow(2, j_)) && !hasBit(mj.ch, Math.pow(2, j_))) mj.ch = num(mj.ch) + Math.pow(2, j_); mj.on = Object.assign({}, gj.on, mj.on); if (!mj.way && gj.way) mj.way = gj.way; mj.seen = Math.max(num(mj.seen), num(gj.seen));
      if (gj.wd && gj.wd === mj.wd) n -= Math.min(num(gj.wn), num(mj.wn)); else if (num(gj.wd) > num(mj.wd)){ mj.wd = gj.wd; mj.wn = num(gj.wn); }      // the week's job pays once
      if (gj.wk){ if (!mj.wk || !mj.wk.paid && !mj.wk.of && mj.wk.k < gj.wk.k){ if (mj.wk && mj.wk.j === "fish") inTo(h, num(mj.wk.p), num(mj.wk.w), mj.wk); mj.wk = copy(gj.wk); } else if (gj.wk.j === "fish" && !gj.wk.paid) inTo(h, num(gj.wk.p), num(gj.wk.w), gj.wk); } }
    if (gd.done) d.done = 1; kept(h, g);
    n -= Math.min(num(gd.wm), twice) * P.warm; d.wm = num(d.wm) + num(gd.wm) - Math.min(num(gd.wm), twice); if (!d.wm) delete d.wm; if (gd.wr) d.wr = 1; warmed(h, g.warm);
    Object.keys(g.week || {}).forEach(function(k){ mark(h, +k, num(g.week[k])); });
    if (!h.rev && g.rev && !ahead(g.rev.d, c.day)) h.rev = copy(g.rev);
    worldOf(h, g);
    n = Math.max(0, Math.min(P.dayCap, n));
    return into(h, n ? [{ k: "guest", n: n }] : [], "", false, c);
  }
  // Energised as a guest and as oneself: the later of the two holds, and the two as one where they touch
  function warmed(h, e){
    var m = h.warm, a = num((e || {}).a), b = num((m || {}).a); if (!a) return h; if (!b){ h.warm = { a: a, s: num(e.s) || a }; return h; }
    var s = num(e.s) || a, t = num(m.s) || b, late = a > b, first = late ? t : s, begins = late ? s : t; h.warm = { a: Math.max(a, b), s: begins <= Math.min(a, b) + WARM ? Math.min(first, begins) : begins }; return h;
  }
  // What a guest found in the world comes along: its pieces, pages, verses said, merchants met and chapters recited. Of each only what the account hasn't got
  function worldOf(h, g){
    var w = (g || {}).world, had = (g || {}).owned || {};
    Object.keys(had).forEach(function(k){ if (/^w-[a-z]+$/.test(k)) (h.owned = h.owned || {})[k] = h.owned[k] || had[k]; });
    if (!w) return h;
    var mine = h.world = h.world || {}; ["tr", "hall"].forEach(function(k){ if (w[k] && !mine[k]) mine[k] = w[k]; });
    ["pages", "v", "q", "met", "got"].forEach(function(k){ Object.keys(w[k] || {}).forEach(function(x){ if (k === "q" && (mine.pages || {})[x]) return; (mine[k] = mine[k] || {})[x] = k === "met" ? Math.max(num(mine[k][x]), num(w[k][x])) : mine[k][x] || w[k][x]; }); });
    /* chapters recited at the great door: every one that is done on either side, and of one half done the farther place, with the verses that come back at its end */
    var rv = w.rv, own = mine.rv || {}; if (rv){ mine.rv = { d: {}, at: {}, b: {} }; [rv, own].forEach(function(a){ Object.keys(a.d || {}).forEach(function(c){ if (a.d[c]) mine.rv.d[c] = a.d[c]; }); }); [own, rv].forEach(function(a){ Object.keys(a.at || {}).forEach(function(c){ if (mine.rv.d[c] || num(a.at[c]) <= num(mine.rv.at[c])) return; mine.rv.at[c] = num(a.at[c]); if ((a.b || {})[c]) mine.rv.b[c] = a.b[c]; else delete mine.rv.b[c]; }); }); }
    return h;
  }
  function buyCore(was, item, wear){
    var h = copy(was), cost = price(item), owned = h.owned = h.owned || {};
    if (!cost || has(owned, item)) return null;
    if (balance(h) < cost) return null;
    owned[item] = cost;
    var free = Math.min(cost, trial(h));      // the shells for testing go first: earned ones stay as they are
    if (free) h.test.left = trial(h) - free;
    if (cost > free) h.purse = Object.assign({}, h.purse, { spent: num(h.purse.spent) + cost - free, last: item });
    if (wear) wear(h);
    return h;
  }
  /* Selling an accessory or a skin colour back, for half of what was really paid for it (owned/<item> is that number). Only what can be bought again with shells: what a merchant gives for a
     verse, the twelve blessings and anything else that costs none has no price, so it is never for sale, whatever comes later. It leaves the account and whoever wears it
     in one change, so a second page finds nothing left to sell. Null: nothing is changed. */
  function halfOf(h, item){ return /^[asw]-/.test(item) && price(item) && has(h && h.owned, item) ? Math.floor((evened(item) ? Math.min(num(h.owned[item]), price(item)) : num(h.owned[item])) / P.half) : 0; }
  function wearers(h, item){
    var s = /^s-([a-z]+)-([a-z]+)$/.exec(item); if (s) return ((((h || {}).worn || {})[s[1]]) || {}).skin === s[2] ? [s[1]] : [];
    var m = /^a-([a-z]+)-([a-z]+)$/.exec(item), w = /^w-([a-z]+)$/.exec(item), p = m ? m[2] : w ? w[1] : "", W = (h || {}).worn || {};
    return p ? Object.keys(ACC).filter(function(id){ return (!m || m[1] === id) && !!((W[id] || {}).acc || {})[p]; }) : [];
  }
  // Shells that come back. What the shells for testing had paid goes back to them first; then shells spent come back, so nothing of it is ever counted as earned
  function giveBack(h, left){
    var T_ = onTest() && h.test, u = h.purse = Object.assign({ earned: 0, spent: 0, today: 0, dayAt: 0 }, h.purse), n = T_ ? Math.min(left, Math.max(0, num(T_.had) - num(T_.left))) : 0;
    if (n){ T_.left = num(T_.left) + n; left -= n; }
    n = Math.min(left, num(u.spent)); u.spent = num(u.spent) - n; u.earned = num(u.earned) + left - n; return u;
  }
  /* A skin colour or an accessory bought before its price went down: the difference comes back, once, because what was paid is then the price of today. Null: there is
     nothing of the kind. Something else becomes cheaper one day: its letter goes into evened, and all of this holds for it too */
  function evened(item){ return /^[as]-/.test(item); }
  function dear(h){ var o = (h || {}).owned || {}; return Object.keys(o).reduce(function(n, i){ var c = evened(i) ? price(i) : 0; return n + (c ? Math.max(0, num(o[i]) - c) : 0); }, 0); }
  function evenOut(was){
    var n = dear(was), h; if (!n) return null; h = copy(was);
    Object.keys(h.owned).forEach(function(i){ var c = evened(i) ? price(i) : 0; if (c && num(h.owned[i]) > c) h.owned[i] = c; }); giveBack(h, n); return { h: h, got: n };
  }
  function sellCore(was, item){
    var back = halfOf(was, item); if (!back) return null;
    var h = copy((evened(item) && evenOut(was) || { h: was }).h), p = item.replace(/^(a-[a-z]+|w)-/, "");
    wearers(h, item).forEach(function(id){ var w = /^s-/.test(item) ? recolour(h.worn[id], id, "") : undress(h.worn[id], id, p); if (Object.keys(w).length) h.worn[id] = w; else delete h.worn[id]; });
    delete h.owned[item];
    giveBack(h, back).sold = item;
    return { h: h, got: back };
  }
  // What a player can sell: [[item, shells]], the character's own first (avatarId), then the world's, then the others'
  function goods(h, avatarId){
    var at_ = function(i){ return i.indexOf("a-" + avatarId + "-") === 0 || i.indexOf("s-" + avatarId + "-") === 0 ? 0 : /^w-/.test(i) ? 1 : 2; };
    return Object.keys((h || {}).owned || {}).map(function(i){ return [i, halfOf(h, i)]; }).filter(function(e){ return e[1] > 0; }).sort(function(a, b){ return at_(a[0]) - at_(b[0]) || (a[0] < b[0] ? -1 : 1); });
  }
  // The look of one character: what other people's pages are told.
  function lookOf(h, avatarId){
    var w = ((h && h.worn) || {})[avatarId] || {}, own = (h && h.owned) || {}, look = {};
    if (w.col && own["c-" + avatarId + "-" + w.col]) look.col = "c-" + avatarId + "-" + w.col;
    Object.keys(w.acc || {}).forEach(function(p){ var it = "a-" + avatarId + "-" + p; if (has(own, it) && at(avatarId, p)) (look.acc = look.acc || {})[it] = own["c-" + avatarId + "-" + w.acc[p]] ? w.acc[p] : "own"; });
    if (w.off && COLS[avatarId]) look.off = avatarId;
    if (skinOf(avatarId, { skin: "s-" + avatarId + "-" + w.skin }) && own["s-" + avatarId + "-" + w.skin]) look.skin = "s-" + avatarId + "-" + w.skin;
    if (h && h.ride && own["v-" + h.ride]) look.ride = "v-" + h.ride;
    var paint = ((h && h.paint) || {})[look.ride ? h.ride : "car"]; if (paint && own["p-" + (look.ride ? h.ride : "car") + "-" + paint]) look.paint = paint;
    return look;
  }

  /* For a day the skin colours cost nothing. One that is worn and was never bought goes back to the usual one (lookOf shows it so at once, everywhere); here it is put
     right in the house as well, and whoever it was is told so, once. Null: there is nothing of the kind. */
  function unpaid(h){ var W = (h || {}).worn || {}, own = (h || {}).owned || {}; return Object.keys(W).filter(function(id){ var s = (W[id] || {}).skin; return !!s && !own["s-" + id + "-" + s]; }); }
  function payUp(was){ var L = unpaid(was), h; if (!L.length) return null; h = copy(was); L.forEach(function(id){ var w = recolour(h.worn[id], id, ""); if (Object.keys(w).length) h.worn[id] = w; else delete h.worn[id]; }); return h; }

  // What stands in the garage: { seat: "bath" }, only what is owned and in its own place. The same for a friend's (all: nothing is asked about owning)
  function homeOf(h, all){
    var o = {}, own = (h && h.owned) || {}, home = all ? h : (h && h.home);
    Object.keys(THINGS).forEach(function(k){ var p = THINGS[k][0]; if (home && (home[p] === k || knows(ONCE, k) && home[p] === ONCE[k]) && (all || has(own, "h-" + k))) o[p] = k; });
    return o;
  }

  /* Where each thing stands (v2.558.0, the owner, 26 Dec 2026: "allowing the users a way to adjust where the furnishings go"). Every character's garage has its own
     arrangement, one short line: house/rooms/koala = "cloud beanbag.-271.30.43". A name alone stands at its usual place; the numbers are whole centimetres and
     degrees (x, z, turned; on a wall: which wall, along it, height). A garage nobody arranged yet is as it always was: what house/home says, one thing to a kind.
     What comes from an account is read strictly here, and furnish3d.js asks room-map.js whether it fits before anything is put there. */
  var MOST = 12;
  function parseRoom(s){
    var out = [], had = {}; if (typeof s !== "string" || s.length > 500) return out;
    s.split(" ").forEach(function(p){
      var m = /^([a-z]{2,20})(?:\.(-?\d{1,3})\.(-?\d{1,3})\.(\d{1,3}))?$/.exec(p); if (!m || !knows(THINGS, m[1]) || had[m[1]] || out.length >= MOST) return;
      had[m[1]] = 1; out.push(m[2] === undefined ? [m[1]] : [m[1], +m[2], +m[3], +m[4]]);
    });
    return out;
  }
  function sayRoom(list){ return (list || []).slice(0, MOST).map(function(e){ return e.join("."); }).join(" "); }
  // h: the whole house, or (all) what a friend's profile says of theirs
  function roomOf(h, avatarId, all){
    var own = (h && h.owned) || {}, r = all ? (h || {}).r : ((h || {}).rooms || {})[avatarId], o;
    if (typeof r === "string") return parseRoom(r).filter(function(e){ return all || has(own, "h-" + e[0]); });
    o = homeOf(h, all); return Object.keys(o).map(function(p){ return [o[p]]; });
  }
  function setRoom(h, avatarId, list){ h.rooms = h.rooms || {}; h.rooms[avatarId] = sayRoom(list); return h; }
  // one thing more in it, or one less. at: where it was shown while it was being tried
  function putIn(h, avatarId, k, at){ var L = roomOf(h, avatarId); if (!knows(THINGS, k) || L.length >= MOST || L.some(function(e){ return e[0] === k; })) return h; return setRoom(h, avatarId, L.concat([[k].concat(at || [])])); }
  function takeOut(h, avatarId, k){ return setRoom(h, avatarId, roomOf(h, avatarId).filter(function(e){ return e[0] !== k; })); }

  /* The owner, 25 Dec 2026: "on the accounts before we go live, give us 7000
     shells to test with. obviously part of the full reset before go live".
     Test and Live share the accounts, so three locks: the shells exist at the
     Test address only; testing.json says whether they are still given (it is
     closed before the reset, and is asked anew each time, so a page left open
     hears it too); and an account that has been reset (freshStart) never gets
     them again. No answer means no. */
  function mayTry(file){ return onTest() && !!file && !num(file.closed) && num(file.shells) > 0 ? Math.floor(num(file.shells)) : 0; }
  /* v2.645.0, the owner, 28 Dec 2026: "for the testers who helped in this work, they all start off with 500 shells when we go
     live. everyone else starts with their 40 shells". The reset before Live gives them (reset.py, outside this repo), in the same
     step that clears everything, so they are paid once whatever device or address a tester comes in by, days later too. No page
     ever gives them: this is only what the account finds, and what is said about it. The first day's gift makes it the full number,
     and today: 0 leaves the whole day to earn in. house/thanks stays, and says that it was given. */
  function thankYou(t){ return { purse: { earned: P.thanks - P.gift[0], spent: 0, today: 0, dayAt: t }, thanks: P.thanks }; }
  function thanked(h){ return h && h.purse && !h.told ? num(h.thanks) : 0; }      // given, and not told yet
  function giveTest(was, n){ if (!(n > 0) || (was && was.test)) return null; var h = copy(was); h.test = { had: n, left: n }; return h; }

  /* A bot's own look (v2.314.0, the owner: "make bots have varied accessories, eye
     colours, and vehicles", "prioritise the bots having unique vehicles"). Picked
     once, when it is added, and kept beside its seat, so every screen shows the
     same. Each bot rides something no other bot rides while there is something
     left, and the least ridden first; eyes the same way, some keep their own.
     Told nothing of its level or part, so nothing can be read from it.
     players: who sits in the room already. New vehicles join by themselves. */
  function botLook(players, id, rand){
    rand = rand || Math.random;
    var all = Object.keys(players || {}).map(function(k){ return players[k]; }).filter(Boolean), look = {};
    var least = function(list, of){
      var worth = function(x){ var n = x ? 0 : 10; all.forEach(function(p){ if (of(p) === x) n += p.isBot ? 100 : 1; }); return n; };
      var low = Math.min.apply(null, list.map(worth)), best = list.filter(function(x){ return worth(x) === low; });
      return best[Math.floor(rand() * best.length)];
    };
    var ride = least([""].concat(Object.keys(RIDES).map(function(r){ return "v-" + r; })), function(p){ return (p.look || {}).ride || ""; });
    if (ride) look.ride = ride;
    if (rand() < .65) look.eye = least(EYES, function(p){ return eyeOf(p.look); });
    // dressed as anybody could be: about one in four comes as it always was; what no other bot of its kind wears first
    var have = pieces(id), w = {}, any = function(l){ return l[Math.floor(rand() * l.length)]; }, dye = function(){ return rand() < .5 ? any(COLS[id] || [""]) : ""; };
    if (have.length && rand() < .75){
      var worn = function(p){ return all.filter(function(q){ return q.avatarId === id && ((q.look || {}).acc || {})["a-" + id + "-" + p]; }).length; }, first = have.sort(function(a, b){ return worn(a) - worn(b) || rand() - .5; })[0];
      w = dress(w, id, first, dye()); if (rand() < .4) w = undress(w, id, "own");
      have.forEach(function(p){ if (p !== first && apart(id, p, first) && Object.keys(w.acc).length < 2 && rand() < .2) w = dress(w, id, p, dye()); });      // two at most, so a full room stays quick to fetch
    }
    if (rand() < .4) w.col = any(COLS[id] || [""]);
    if (w.col) look.col = "c-" + id + "-" + w.col;
    Object.keys(w.acc || {}).forEach(function(p){ (look.acc = look.acc || {})["a-" + id + "-" + p] = w.acc[p]; });
    if (w.off) look.off = id;
    if (rand() < .4) look.paint = any(Object.keys(PAINTS));      // about two in five have painted what they ride
    return look;
  }

  // Every picture an accessory is put together from (for the checks and tools)
  var OVER = { "turtle.own": "sunhat", "cockatoo.raincoat": "binoculars", "cockatoo.binoculars": "raincoat", "platypus.lily": "boater" };   // these are cut another way where they lie over the other
  function wearFiles(){
    var out = [];
    Object.keys(COLS).forEach(function(id){
      ["wear/", "wear/big/"].forEach(function(d){
        out.push(d + id); (SKINS[id] || []).slice(1).forEach(function(s){ out.push(d + id + "-s-" + s); });
        ["own"].concat(every(id)).forEach(function(p){ ["", "2"].forEach(function(n){ if (!n || OVER[id + "." + p]) [""].concat(knows(WORLD, p) ? [] : COLS[id]).forEach(function(c){ out.push(d + id + "-" + p + n + (c ? "-" + c : "")); }); }); });
      });
      EYES.forEach(function(e){ out.push("wear/" + id + "-eye-" + e); });
    });
    return out.map(function(f){ return "avatars" + "/" + f + ".webp"; });
  }

  root.TPShellsCore = { sellCore: sellCore, warmAt: warmAt, warmLeft: warmLeft, CHEERS: CHEERS, CHEER_FOR: CHEER_FOR, CHEER_REST: CHEER_REST, cheerFor: cheerFor, cheerRest: cheerRest, cheerUp: cheerUp, goods: goods, halfOf: halfOf, wearers: wearers, bagN: bagN, wearFiles: wearFiles, ACC: ACC, WORLD: WORLD, SOON: SOON, pieces: pieces, every: every, at: at, apart: apart, CROWDS: CROWDS, wearing: wearing, lookKey: lookKey, dress: dress, undress: undress, clearOf: clearOf, SKINS: SKINS, SKIN_KINDS: SKIN_KINDS, skinKind: skinKind, unpaid: unpaid, payUp: payUp, evenOut: evenOut, BODY: BODY, skinOf: skinOf, recolour: recolour, botLook: botLook, mayTry: mayTry, giveTest: giveTest, thankYou: thankYou, thanked: thanked, P: P, BAG: BAG, COLS: COLS, EYES: EYES, face: face, colourOf: colourOf, eyeOf: eyeOf, RIDES: RIDES, ACC_PRICE: ACC_PRICE, places: function(id){ return PLACES.slice().sort(function(a, b){ return SHOWN.indexOf(a) - SHOWN.indexOf(b); }).filter(function(q){ return at(id, "own") === q || pieces(id).some(function(p){ return at(id, p) === q; }); }); }, PAINTS: PAINTS, paintOf: paintOf, THINGS: THINGS, KEEPS: KEEPS, keepOf: keepOf, homeOf: homeOf, MOST: MOST, parseRoom: parseRoom, sayRoom: sayRoom, roomOf: roomOf, setRoom: setRoom, putIn: putIn, takeOut: takeOut, price: price, apply: apply, buy: buyCore, worldOf: worldOf, newToday: newToday, bitsOf: bitsOf, lookOf: lookOf, balance: balance, giftNow: giftNow, giftStep: giftStep, streakAfter: streakAfter, reviewWorth: reviewWorth, versesWorth: versesWorth, dayNo: dayNo, weekNo: weekNo };
  if (typeof document === "undefined") return;

  /* Two pieces, or another than the usual one: such a face is put together here, once, from the pictures in
     avatars/wear/ (the bare character, each piece in each colour, each colour of eyes), and kept on this device. Until it
     is there the <img> asks for an address that ends in #wear=..., which shells.css keeps unseen: never a bare head. */
  root.TPWear = (function(){
    var FACE_KEEP = "tp_face|5|", MOST = 40, V = "?v=6", known = {}, asked = {};
    function get(k){ try { return localStorage.getItem(FACE_KEEP + k); } catch(e){ return null; } }
    function put(k, v){
      for (var tries = 0; tries < 3; tries++) try {
        var list = []; for (var i = 0; i < localStorage.length; i++) if (localStorage.key(i).indexOf(FACE_KEEP) === 0) list.push(localStorage.key(i));
        if (list.length >= MOST || tries) list.slice(0, tries ? list.length : list.length - MOST + 1).forEach(function(x){ localStorage.removeItem(x); });
        localStorage.setItem(FACE_KEEP + k, v); return;
      } catch(e){}
    }
    function pic(src){ return new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ if (!i.decode) return ok(i); i.decode().then(function(){ ok(i); }, function(){ ok(i); }); }; i.onerror = no; i.src = src; }); }      // unpacked on the side too
    function parts(src){
      var m = /avatars\/([a-z]+)\.webp[^#]*#wear=(?:([a-z]+)!)?([^~]*)(?:~([a-z]+))?$/.exec(src); if (!m) return null;
      var on = m[3].split("+").filter(Boolean).map(function(x){ return x.split("."); }), has = function(p){ return on.some(function(q){ return q[0] === p; }); };
      return [m[1] + (m[2] ? "-s-" + m[2] : "")].concat(on.map(function(q){ return m[1] + "-" + q[0] + (has(OVER[m[1] + "." + q[0]]) ? "2" : "") + (q[1] ? "-" + q[1] : ""); }), m[4] ? m[1] + "-eye-" + m[4] : []).map(function(f){ return "avatars/wear/" + f + ".webp" + V; });
    }
    function swap(from, to){ [].forEach.call(document.querySelectorAll('img[src*="#wear="]'), function(i){ if (i.getAttribute("src") === from) i.setAttribute("src", to); }); }
    function make(src){
      var key = src.split("#wear=").join("|").replace(/^.*\/|\.webp[^|]*/g, "");
      asked[src] = 1;
      Promise.all(parts(src).map(pic)).then(function(L){
        var c = document.createElement("canvas"), g; c.width = c.height = 256; g = c.getContext("2d", { willReadFrequently: true });
        L.forEach(function(i){ g.drawImage(i, 0, 0, 256, 256); });
        return new Promise(function(ok, no){      // packed on the side: as toDataURL it held the page, once for each face (v2.639.0)
          c.toBlob(function(b){ if (!b) return no(); var r = new FileReader(); r.onload = function(){ put(key, r.result); ok(r.result); }; r.onerror = no; r.readAsDataURL(b); }, "image/jpeg", .92);
        });
      }).catch(function(){ delete asked[src]; return src.split("#")[0]; }).then(function(out){      // no line just now: the usual picture
        known[src] = out; if (!asked[src]) setTimeout(function(){ delete known[src]; }, 20000);
        [0, 60, 400, 1500].forEach(function(ms){ setTimeout(function(){ swap(src, out); }, ms); });      // also those that came onto the page meanwhile
      });
    }
    // the same, large, for the close look at a face (character.js): the pictures to lay over each other, or null where the usual ones do
    function big(id, look){
      var p = parts(root.TPShellsCore.face(id, look, true)), e = eyeOf(look); if (!p) return null; if (e) p.pop();
      return p.map(function(f){ return f.replace("wear/", "wear/big/"); }).concat(e ? "avatars/big/" + id + "-e-" + e + ".webp?v=6" : []);
    }
    // always a list, also for somebody who wears only what the character always had
    function large(id, look){ var c = colourOf(id, look), e = eyeOf(look), p = "avatars/big/" + id; return big(id, look) || [p + ".webp?v=6"].concat(c ? p + "-" + c + ".webp?v=6" : [], e ? p + "-e-" + e + ".webp?v=6" : []); }
    return { parts: parts, big: big, large: large, src: function(src){
      if (known[src]) return known[src];
      var k = src.split("#wear=").join("|").replace(/^.*\/|\.webp[^|]*/g, ""), was = get(k);
      if (was && /^data:image\/jpeg;base64,[\w+\/=]+$/.test(was)) return known[src] = was;
      if (!asked[src]) make(src);
      return src;
    } };
  })();

  // ── Words ──
  var S = {
    one: { en: "{n} shell", ko: "조가비 {n}개" }, many: { en: "{n} shells", ko: "조가비 {n}개" },
    plus: { en: "+{n} shells", ko: "조가비 +{n}" },
    together: { en: "Round with {m} people {n}", ko: "{m}명이 함께한 라운드 {n}" }, togethers: { en: "Rounds together {n}", ko: "함께한 라운드 {n}" }, solo: { en: "Round alone {n}", ko: "혼자 한 라운드 {n}" },
    friend: { en: "First round with a friend this week {n}", ko: "이번 주 친구와 첫 라운드 {n}" }, verse: { en: "New verses {n}", ko: "새 구절 {n}" },
    review: { en: "Your verses {n}", ko: "내 구절 {n}" }, streak: { en: "Days in a row {n}", ko: "이어서 한 날 {n}" }, chapter: { en: "Chapter finished {n}", ko: "한 장 완료 {n}" }, badge: { en: "Achievement {n}", ko: "업적 {n}" },
    gift: { en: "Daily gift {n}", ko: "오늘의 선물 {n}" }, double: { en: "Daily gift doubled {n}", ko: "오늘의 선물 두 배 {n}" },
    welcome: { en: "Welcome gift {n}", ko: "환영 선물 {n}" }, guest: { en: "Brought from your guest play {n}", ko: "게스트 때 모은 조가비 {n}" },
    low: { en: "Get {pct}% right to earn shells for a round.", ko: "{pct}% 이상 맞히면 조가비를 받아요." },
    few: { en: "Get {words} words or more right to earn shells for a round.", ko: "{words}단어 이상 맞히면 조가비를 받아요." },
    soloDay: { en: "Rounds alone give shells {soloDay} times a day. Play with others for more.", ko: "혼자 하는 라운드는 하루 {soloDay}번까지 조가비를 받아요. 함께하면 더 받을 수 있어요." },
    togDay: { en: "That's all the shells for rounds today. More tomorrow.", ko: "오늘 라운드로 받을 조가비는 다 받았어요. 내일 또 만나요." },
    pair: { en: "Playing with only the same person gives shells {samePair} times a day. Invite somebody else too.", ko: "같은 사람과 둘이서는 하루 {samePair}번까지 조가비를 받아요. 다른 사람도 초대해 보세요." },
    warm: { en: "Energised {n}", ko: "기운 충전 {n}" }, warmTill: { en: "Energised until {when}: everything that pays shells pays {warm} more", ko: "{when}까지 기운 충전: 조가비를 받을 때마다 {warm}개씩 더 받아요" }, warmDay: { en: "today, {t}", ko: "오늘 {t}" }, warmNext: { en: "tomorrow, {t}", ko: "내일 {t}" },
    owe: { en: "{n} more tomorrow", ko: "내일 {n}개 더" },
    popT: { en: "You got {n} shells!", ko: "조가비 {n}개를 모았어요!" },
    popTx: { en: "You got {n} shells!", ko: "조가비 {n}개를 받았어요!" }, popX: { en: "Thank you for helping to test 13 Pages.", ko: "13 Pages 테스트를 도와줘서 고마워요." },
    pop1: { en: "You get shells for playing, learning and reviewing. The more people play together, the more each one gets.", ko: "게임하고, 배우고, 복습하면 조가비를 모아요. 함께하는 사람이 많을수록 저마다 더 많이 받아요." },
    pop2: { en: "Spend them in My house on new vehicles, accessories and colours.", ko: "내 집에서 새 탈것, 소품, 색깔로 바꿀 수 있어요." },
    popGo: { en: "See My house", ko: "내 집 보기" }, popLater: { en: "Later", ko: "나중에" }, popOk: { en: "Got it", ko: "알겠어요" },
    popFoot: { en: "You can read this again in My house.", ko: "내 집에서 다시 읽을 수 있어요." },
    popRoom: { en: "My house is in the menu.", ko: "내 집은 메뉴에 있어요." },
    gToday: { en: "{n} shells for today", ko: "오늘의 조가비 {n}개" }, gTaken: { en: "{n} shells today", ko: "오늘 조가비 {n}개" },
    gName: { en: "Daily gift", ko: "오늘의 선물" }, gWait: { en: "They come by themselves in a moment.", ko: "곧 저절로 들어와요." },
    gHintTaken: { en: "Finish a round today and get {n} more.", ko: "오늘 라운드를 하나 끝내면 {n}개를 더 받아요." },
    gWas2: { en: "Doubled, because you finished a round.", ko: "라운드를 끝내서 두 배가 됐어요." },
    gNext: { en: "Tomorrow: {n}.", ko: "내일은 {n}개예요." }, gSoon: { en: "Today's gift opens a little later.", ko: "오늘의 선물은 조금 뒤에 열려요." },
    rowL: { en: "This week", ko: "이번 주" },
    dOpen: { en: "opened", ko: "들어옴" }, dRev: { en: "verses typed", ko: "구절 씀" }, dNone: { en: "nothing yet", ko: "아직 없음" }, dToday: { en: "today", ko: "오늘" },
    house: { en: "My house", ko: "내 집" }, goIn: { en: "Go in", ko: "들어가기" }, have: { en: "You have {n} shells", ko: "조가비 {n}개가 있어요" },
    guestKeep: { en: "You're a guest, so your shells stay on this device. Sign in to keep them and to buy things.", ko: "지금은 게스트라서 조가비가 이 기기에만 있어요. 로그인하면 계속 모으고 쓸 수 있어요." },
    how: { en: "How shells work", ko: "조가비 이야기" },
    hJob: { en: "Do a job from the noticeboard in Village Square", ko: "마을 광장 게시판의 일 하기" }, hJobn: { en: "{job} a job, up to {jobDay} a day", ko: "한 가지에 {job}개, 하루 {jobDay}가지까지" },
    // How shells work. No figure is written here: {tog1} and the rest are P's own (NUM)
    h1: { en: "Finish a round together", ko: "함께 라운드 끝내기" }, h1n: { en: "{tog1} each with one other person, {tog2} with two, {tog3} with three, {tog4} with four or more", ko: "나 말고 한 명이면 {tog1}개씩, 두 명 {tog2}개, 세 명 {tog3}개, 네 명부터 {tog4}개" },
    h7: { en: "First round with a friend each week", ko: "매주 친구와 첫 라운드" }, h7n: { en: "{friend} more, for up to {friendWeek} friends", ko: "{friend}개 더, 친구 {friendWeek}명까지" },
    h4: { en: "Finish a round alone", ko: "혼자 라운드 끝내기" }, h4n: { en: "{solo}, up to {soloDay} times a day. The same verses count once a day", ko: "{solo}개, 하루 {soloDay}번까지. 같은 구절은 하루 한 번만" },
    h2: { en: "Do today's verses in Your verses", ko: "‘내 구절’에서 오늘 할 일 하기" }, h2n: { en: "{review} for each verse you try to type, up to {reviewMax}. Finish them days in a row for up to {streak} more", ko: "기억해서 써 본 구절마다 {review}개, {reviewMax}개까지. 여러 날 이어서 다 끝내면 {streak}개까지 더" },
    h3: { en: "Get a new verse all right in a game, every word hidden", ko: "게임에서 모든 단어를 가리고 새 구절 다 맞히기" }, h3n: { en: "{verse} a verse", ko: "구절마다 {verse}개" },
    h6: { en: "Hide every word of a chapter in Origin, then reveal them all", ko: "Origin에서 한 장의 단어를 모두 가리고 전부 드러내기" }, h6n: { en: "{chapter}, once for each chapter", ko: "{chapter}개, 장마다 한 번" },
    h5: { en: "Earn an achievement, Origin's aside", ko: "업적 얻기 (Origin 업적은 빼고)" }, h5n: { en: "{badge}, and {one} for “We are one!”", ko: "{badge}개, “우리는 하나!”는 {one}개" },
    hFish: { en: "Catch a fish and complete its verse", ko: "물고기를 낚고 그 말씀 완성하기" }, hFishn: { en: "{fish} a fish, up to {fishDay} fish a day", ko: "한 마리에 {fish}개, 하루 {fishDay}마리까지" },
    hSell: { en: "Catch a fish, complete its verse, and sell it to a merchant", ko: "물고기를 낚아 그 말씀을 완성하고 상인에게 팔기" }, hSelln: { en: "{fish} a fish, up to {fishDay} fish a day", ko: "한 마리에 {fish}개, 하루 {fishDay}마리까지" },
    hBottle: { en: "Open a bottle that drifts on the sea and complete its verse", ko: "바다에 떠 있는 병을 열어 그 말씀 완성하기" }, hBottlen: { en: "{fish} a bottle, new ones every day. With the fish, up to {fishDay} a day", ko: "하나에 {fish}개, 날마다 새 병이 떠요. 물고기와 합쳐 하루 {fishDay}번까지" },
    hSteer: { en: "Steer a boat while your friends fish", ko: "친구들이 낚시하는 동안 배 몰기" }, hSteern: { en: "{driver} of the {fish} for each fish caught aboard", ko: "배에서 낚은 한 마리마다 {fish}개 가운데 {driver}개" },
    h8: { en: "Open 13 Pages each day", ko: "매일 13 Pages 열기" }, h8n: { en: "{gift1} by themselves, up to {giftTop} for days in a row. A finished round doubles them", ko: "{gift1}개가 저절로, 여러 날 이어 오면 {giftTop}개까지. 라운드를 끝내면 두 배" },
    h4b: { en: "Finish a round with only bots", ko: "봇하고만 라운드 끝내기" }, h4bn: { en: "{solo}, up to {soloDay} times a day", ko: "{solo}개, 하루 {soloDay}번까지" },
    hWarm: { en: "Get energised: a friend encourages you, or you take a short rest at a rest spot in 13 Universe, like a campfire", ko: "기운 충전하기: 친구의 응원을 받거나 13 유니버스의 모닥불 같은 쉼터에서 쉬기" }, hWarmn: { en: "{warm} more for each round, chapter, fish, quest, job and day of verses, for {warmFor} hours", ko: "라운드, 장, 물고기, 퀘스트, 게시판 일, 하루치 구절마다 {warm}개 더, {warmFor}시간 동안" },
    hWin: { en: "Bots don't count as people, and winning gives nothing extra.", ko: "봇은 사람 수에 들어가지 않고, 이겨도 더 받지 않아요." },
    hPct: { en: "A round counts from {pct}% right.", ko: "{pct}% 이상 맞힌 라운드만 세요." }, hAll: { en: "The limits count all games together.", ko: "횟수는 모든 게임을 합쳐서 세요." },
    acts: { en: "Choose an activity", ko: "활동 고르기" }, hEvery: { en: "Whatever you do", ko: "무엇을 하든" },
    in_stamp: { en: "Stamp the Word", ko: "말씀 도장" }, in_fv: { en: "Fast & Victorious", ko: "빠른 승리" }, in_impostor: { en: "Impostor", ko: "임포스터" }, in_origin: { en: "Origin", ko: "Origin" }, in_where: { en: "What's that verse again?", ko: "그 구절이 뭐였더라?" }, in_review: { en: "Your verses", ko: "내 구절" }, in_village: { en: "13 Universe", ko: "13 유니버스" },
    tryT: { en: "{n} shells to test with. They go before 13 Pages opens.", ko: "테스트용 조가비 {n}개예요. 13 Pages를 열기 전에 사라져요." },
    hHalf: { en: "At a merchant, accessories and skin colours you bought sell for half of what you paid. What you earned with a verse stays yours.", ko: "상인에게는 조가비로 산 소품과 몸 색을 산 값의 절반에 팔 수 있어요. 말씀으로 받은 것은 언제나 내 거예요." },
    hRow: { en: "The week: a shell on each day you opened 13 Pages, a blue ring when you typed your verses.", ko: "이번 주 표시: 13 Pages를 연 날은 조가비, 구절을 쓴 날은 파란 고리예요." },
    hTry: { en: "Your {n} shells for testing go before 13 Pages opens, and so does everything you got here.", ko: "테스트용 조가비 {n}개와 여기서 받은 것은 13 Pages를 열기 전에 모두 사라져요." },
    skins: { en: "Skin colours cost shells now, so your character is back in its usual one. Trying them on in My house is still free.", ko: "이제 몸 색은 조가비로 사요. 그래서 캐릭터가 원래 색으로 돌아왔어요. 내 집에서 입어 보는 건 언제나 무료예요." },
    costsLess: { en: "Something you bought costs less now, so {n} shells came back to you.", ko: "전에 산 것의 값이 내려서 조가비 {n}개를 돌려받았어요." },
    hUse: { en: "A colour belongs to one character. A vehicle, its paint and what stands in your garage are for all your characters, and every vehicle goes the same speed.", ko: "소품 색깔과 몸 색은 한 캐릭터의 것이에요. 탈것과 그 색, 차고에 둔 물건은 내 캐릭터 모두의 것이고, 탈것의 속도는 모두 같아요." }
  };
  // Every figure a text can name, by its name in P: a price changed there is changed in every text
  var NUM = { gift1: P.gift[0], giftTop: P.gift[P.gift.length - 1] };
  Object.keys(P).forEach(function(k){ if (typeof P[k] === "number") NUM[k] = P[k]; });
  P.tog.forEach(function(n, i){ NUM["tog" + (i + 1)] = n; });
  function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
  function w(k, p){ var s = (S[k] || {})[ko() ? "ko" : "en"] || k; return s.replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] != null ? p[x] : NUM[x] != null ? NUM[x] : p ? "" : m; }); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, ","); }
  function amount(n){ return w(n === 1 ? "one" : "many", { n: fmt(n) }); }

  // ── The drawing: a round sea snail, coral with cream bands. Not a fan ──
  var ICON = (function(){
    var T = Math.PI * 2, b = .15, a = 31 / Math.exp(b * T), cx = 32.5, cy = 28.5, rot = 1.02;
    var R = function(t){ return a * Math.exp(b * t); }, pt = function(t, k){ return [cx + R(t) * (k || 1) * Math.cos(t + rot), cy + R(t) * (k || 1) * Math.sin(t + rot)]; }, f = function(p){ return p.map(function(v){ return v.toFixed(1); }).join(" "); };
    var line = function(t0, t1){ var o = []; for (var i = 0; i <= 70; i++) o.push(f(pt(t0 + (t1 - t0) * i / 70))); return o.join("L"); };
    var e = pt(T), i = pt(0), m = [(e[0] + i[0]) / 2, (e[1] + i[1]) / 2], lip = f([m[0] + 13, m[1] - 7]) + " " + f(i), outer = "M" + line(0, T) + "Q" + lip + "Z", mouth = "M" + f(e) + "Q" + lip + "Q" + f([m[0] - 7, m[1] + 5]) + " " + f(e) + "Z";
    var bands = [.2, .36, .52, .68, .84].map(function(u){ return "M" + f(pt(T * u, .92)) + "Q" + f(pt(T * u - .2, .8)) + " " + f(pt(T * u - .26, .56)); }).join("");
    return '<g stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="' + outer + '" fill="#ff8a73"/><path d="' + bands + '" stroke="#ffe0cb" stroke-width="4.6"/><circle cx="' + (cx - 1) + '" cy="' + cy + '" r="11" fill="#ffb59f"/><path d="M' + line(-T * 1.45, 0) + '" stroke="#74283a" stroke-width="3.2"/><path d="' + mouth + '" fill="#fff3e4" stroke="#74283a" stroke-width="3"/><path d="' + outer + '" stroke="#74283a" stroke-width="3.6"/></g>';
  })();
  function icon(cls){ return '<svg class="sh-ic' + (cls ? " " + cls : "") + '" viewBox="5.5 -1 64 64" aria-hidden="true">' + ICON + "</svg>"; }

  // ── Whose shells ──
  var GUEST = "tp_house_guest", CACHE = "tp_house|", me = "", house = null, heard = false, own = null, waits = [], cbs = [];
  function read(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }
  function write(k, v){ try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  function R(){ return typeof RRG !== "undefined" ? RRG : null; }
  function who(){   // { uid, db, guest, now, friends, avatarId }
    if (own) return own();
    var r = R(), boot = root.__rrgBoot || {};
    if (!r){   // before the page's own scripts: what this device remembers
      if (boot.account && boot.account.uid) return { uid: boot.account.uid, avatarId: (boot.account.profile || {}).avatarId, look: (boot.account.profile || {}).look };
      return boot.guest ? { guest: true, avatarId: (read("rrgGuestProfile") || {}).avatarId, look: (read("rrgGuestProfile") || {}).look } : null;
    }
    var idn = r.identity ? r.identity() : null, me = idn || (r._authResolved ? null : (boot.account || {}).profile) || {};      // signed in, but not heard from yet: as this device remembers them
    return { uid: r.user ? r.user.uid : !r._authResolved && boot.account ? boot.account.uid || "" : "", db: r._db, guest: !r.user && r._authResolved !== false && !!(idn && idn.guest), now: r.serverNow && r.serverNow(), friends: Object.keys(r.friends || {}), avatarId: me.avatarId, look: me.look };
  }
  function clock(){ var p = who(), now = sure(p) ? p.now : webNow(); return { now: now, day: dayNo(now, new Date(now).getTimezoneOffset()) }; }
  /* v2.405.0: the time where no line to the database tells it (a guest, or a full site) is the web server's, from the head
     of this very page, or a device set a day ahead would open the next day's gift and rounds. Less than a quarter of an
     hour off is the device's own. In between it is counted by the page's stopwatch, which no setting moves; when the two
     drift apart (the clock was set, or the device slept) it is asked for again. */
  var web = null, webAt = -1e9, webTries = 0;
  function watch(){ return root.performance ? performance.now() : 0; }
  function sure(p){ var r = R(); return !!p && !!p.now && (own ? p.sure !== false : !!r && typeof r._serverOffsetMs === "number"); }
  function webNow(){
    if (!web) return Date.now();
    var now = web.t + watch() - web.w;
    if (Math.abs(Date.now() - now - web.off) > 60000) askTime();
    return Math.abs(Date.now() - now) < 900000 ? Date.now() : now;
  }
  function askTime(){
    if (!root.fetch){ webTries = 9; return; }
    if (watch() - webAt < 5000) return; webAt = watch();
    fetch(root.location.pathname, { method: "HEAD", cache: "no-store" }).then(function(r){
      var t = Date.parse(r.headers.get("date") || "") + 1000 * (Number(r.headers.get("age")) || 0);
      if (t > 0){ web = { t: t, w: watch(), off: Date.now() - t }; tell(); } else webTries = 9;
    }).catch(function(){ webTries++; });
  }
  function timed(p){ if (sure(p) || web || webTries > 1) return true; askTime(); return webTries > 1; }      // a line that is down a while: the device's own clock, so nobody waits for ever
  function tell(){ cbs.forEach(function(f){ try { f(house); } catch(e){} }); paintGift(); }
  function mine(){   // what is known now, first from this device
    var p = who(); if (!p) return house || {};
    if (p.uid){ if (me !== p.uid){ me = p.uid; heard = false; house = read(CACHE + me); } }
    else if (p.guest){ if (me !== "guest"){ me = "guest"; heard = true; } house = (read(GUEST) || {}); }
    return house || {};
  }
  function hear(uid, v){
    me = uid; heard = true; house = v || {}; write(CACHE + uid, house);
    var g = read(GUEST);
    tryShells(uid);
    if (g && g.purse && onTest() && !hear.asked){ hear.asked = true; testing().then(function(f){   // a guest from before the reset brings nothing along
      if (!f) return; if (num(f.closed) && !(num(g.born) > num(f.closed))) write(GUEST, null); hear.sure = true; if (me === uid) hear(uid, house); }); }
    else if (g && g.purse && !hear.moved && (hear.sure || !onTest())){
      hear.moved = true; run({ type: "guest", n: balance(g), house: g }).then(function(r){
        if (r || (me === uid && (house.keys || []).indexOf("guest|" + num(g.born)) >= 0)) write(GUEST, null);      // also when it had come along already and the page was left before this
        if (r) told(r);
      });
    }
    waits.splice(0).forEach(function(f){ f(); });
    if (hear.due !== uid){ hear.due = uid; dueSend(uid); }
    if (house.purse && !house.told && !first && (!thanked(house) || hub())) first = num(house.purse.earned);   // earned before, and never told what shells are; a tester's thanks like a new player's first: not into a game
    tell(); newsSoon(); unseen(); come(); clearTimeout(backT); backT = setTimeout(skinsBack, 2500);
  }
  function known(){ mine(); return heard ? Promise.resolve() : new Promise(function(ok){ waits.push(ok); setTimeout(ok, 8000); }); }

  // ── 7,000 to test with (see mayTry) ──
  function testing(){ return fetch("testing.json?t=" + Date.now(), { cache: "no-store" }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }); }
  function hub(){ return /(^|\/)(|(home|house|profile|friends|settings|account)\.html)$/.test(root.location.pathname); }   // not over a game or a sign-in
  function tryShells(uid){
    var p = who();
    if (!hub() || !onTest() || (house && house.test) || tryShells.at === uid || !p || !p.db) return;
    tryShells.at = uid;
    Promise.all([testing(), p.db.ref("users/" + uid + "/freshStart").once("value")]).then(function(a){
      var n = mayTry(a[0]);
      if (!n || a[1].val()) return null;
      return change(function(h){ var g = me === uid ? giveTest(h, n) : null; return g && { h: g, parts: [], got: 0, note: "" }; });
    }).then(function(r){ if (r) chipShow(icon() + '<span class="sh-why"><span>' + esc(w("tryT", { n: fmt(r.h.test.had) })) + "</span></span>", 9000); }).catch(function(){});
  }

  /* The skin colours have a price now (payUp), and something bought costs less than it did (evenOut): said once, on a quiet page, when nothing else has the player */
  var backT = 0;
  function skinsBack(){
    clearTimeout(backT); var h = mine(), out = unpaid(h).length; if (!hub() || !(out || dear(h)) || !heard) return;
    if (document.hidden || taken() || (chip && chip.classList.contains("show")) || dropAt){ backT = setTimeout(skinsBack, 1500); return; }
    if (!out){ change(function(h){ return evenOut(h); }).then(function(r){ if (r) chipShow('<span class="sh-why"><span>' + esc(w("costsLess", { n: fmt(r.got) })) + "</span></span>", 9000); }); return; }
    change(function(h){ var g = payUp(h); return g && { h: g, parts: [], got: 0, note: "" }; }).then(function(r){ if (!r) return; if (root.TPLook) root.TPLook.sync(); chipShow('<span class="sh-why"><span>' + esc(w("skins")) + "</span></span>", 9000); if (dear(r.h)) backT = setTimeout(skinsBack, 3000); });
  }

  /* v2.374.0: what was earned is kept on this device until the account has it. A player
     who left the results at once, closed the page in a tunnel or stood in a line that
     never answered got nothing for the round. The next page that knows the account
     sends it again; each kind pays only once, so twice sent is once paid. */
  var DUE = "tp_house|due|", DUE_DAYS = 7, going = {}, nth = 0;
  function waiting(uid){ var l = read(DUE + uid); return Array.isArray(l) ? l.filter(function(x){ return x && x.type && Date.now() - num(x.at) < DUE_DAYS * DAY; }) : []; }
  function dueSet(uid, l){ write(DUE + uid, l.length ? l.slice(-40) : null); }
  function dueDone(uid, ref){ delete going[ref]; dueSet(uid, waiting(uid).filter(function(x){ return x.ref !== ref; })); }
  function dueSend(uid){ waiting(uid).forEach(function(x){ if (!going[x.ref] && me === uid) send(uid, x); }); }
  // One thing earned, on its way. Taken off the list only once the database has answered.
  function send(uid, ev){
    going[ev.ref] = 1;
    return pay(ev, uid, function(){ dueDone(uid, ev.ref); }).then(function(r){ delete going[ev.ref]; return r; });
  }

  // One change after the other. Resolves with what came of it, or null.
  // forWhom: only for this account; answered: told when the database has said yes or no.
  var chain = Promise.resolve();
  function change(fn, forWhom, answered){
    chain = chain.then(function(){ return known(); }).then(function(){
      mine();
      var p = who(), c = clock(), out = null;
      if (!p) return null;
      if (!p.uid){
        if (!p.guest) return null;
        out = fn(read(GUEST) || {}, { now: c.now, day: c.day, stamp: c.now });
        if (out){ house = out.h; if (!house.born) house.born = c.now; write(GUEST, house); tell(); }
        return out;
      }
      if (!p.db || !heard || (forWhom && p.uid !== forWhom)) return null;
      if ((R() || {})._leaving) return null;      // v2.431.0: the account is being deleted: no first shells for the emptied one, or they stay behind
      var stamp = typeof firebase !== "undefined" ? firebase.database.ServerValue.TIMESTAMP : { ".sv": "timestamp" };
      return p.db.ref("users/" + p.uid + "/house").transaction(function(cur){
        out = fn(cur || {}, { now: c.now, day: c.day, stamp: stamp });
        return out ? out.h : cur === null ? null : undefined;
      }, null, false).then(function(t){
        if (t && answered) answered();
        if (!t || !t.committed || !out) return null;
        var v = t.snapshot.val(); if (v && me === p.uid){ house = v; write(CACHE + me, v); tell(); }
        return out;
      }, function(e){ if (answered && /permission/i.test((e && (e.code || e.message)) || "")) answered(); return null; });
    }).catch(function(){ return null; });
    return chain;
  }
  /* the change itself; when the count grew, it comes out at the top right */
  function pay(ev, u, answered){ var was = 0; return change(function(h, c){ was = balance(h); return apply(h, ev, c); }, u, answered).then(function(r){ if (r && r.got) drop(was, balance(r.h), ev.type === "gift" ? r.got : 0); return r; }); }
  function run(ev){
    var p = who(), c = clock();
    if (!p || !p.uid || /^(gift|guest)$/.test(ev.type)) return pay(ev);
    mine();
    ev = Object.assign({ t: c.now, ref: Date.now() + "-" + (++nth) + "-" + (root.performance ? performance.now() : 0), at: Date.now(), day: c.day }, ev);
    if (ev.type === "review" && !ev.key) ev.key = "rv|" + ev.ref;
    dueSet(p.uid, waiting(p.uid).concat(ev));
    return send(p.uid, ev);
  }

  // ── The count at the top right ──
  // v2.367.0: shells earned: the total comes out under the pill for a moment, counts up and goes back in. Its home is the
  // pill's window. Once for each time, together what came together; never over a round, typing, or anything that is open.
  var due = null, dropT = 0, dropAt = null, UNSEEN_KEY = "tp_shells_unseen";
  function atHome(){ return document.body.classList.contains("house-page"); }      // there the count stands in the room
  function drop(from, to, gift){
    if (from === to || (atHome() && !gift)) return;
    due = { from: due ? due.from : from, to: to, gift: gift || (due ? due.gift : 0) };
    if (due.gift && !atHome()) seen({ who: me, at: Date.now(), from: due.from, to: to, gift: due.gift });
    if (dropAt) return; clearTimeout(dropT); dropT = setTimeout(dropTick, gift ? 500 : 1100);
  }
  // The gift is in the account at once. Whoever goes on to another page before it was shown sees it there.
  function seen(v){ try { if (v) sessionStorage.setItem(UNSEEN_KEY, JSON.stringify(v)); else sessionStorage.removeItem(UNSEEN_KEY); } catch(e){} }
  function unseen(){
    var v = null; try { v = JSON.parse(sessionStorage.getItem(UNSEEN_KEY) || "null"); } catch(e){}
    if (!v || due || dropAt) return;
    if (v.who !== me || atHome() || Date.now() - num(v.at) > 600000 || balance(mine()) < v.to) return seen(null);
    due = { from: balance(mine()) - (v.to - v.from), to: balance(mine()), gift: v.gift }; clearTimeout(dropT); dropT = setTimeout(dropTick, 1100);
  }
  function windowOpen(){ return !!document.querySelector("#characterSheet:not([hidden]), .pp-panel.pp-open:not(.hidden), .tc-open, body.sb-drawer-open, html.hs-showing") || modal(); }
  // any window somebody has open, whichever it is (28 Dec 2026: the pop-up came in under the handbook and took the keyboard's place from it)
  function modal(){ return [].some.call(document.querySelectorAll('[aria-modal="true"]'), function(e){ return e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : e.getClientRects().length > 0; }); }
  function notNow(p){
    return document.hidden || !p || !p.getClientRects().length || busy() || !!(root.TPBell && root.TPBell.calling && root.TPBell.calling()) || (first && !(house || {}).told) || !!(root.TPBell && root.TPBell.quiet()) ||
      writing() || windowOpen();
  }
  function writing(){ var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !a.readOnly && !/^(checkbox|radio|range|button)$/.test(a.type)); }      // somebody is at a box to write in, a name or a password, empty or not
  function taken(){ return !!pop || !!document.querySelector("#flowCard, #bdNews, html.rv-open, body[data-wh=round], body[data-wh=count]") || windowOpen(); }      // a card, a book or a window has the player: the bell waits too (bell.js)
  function still(){ try { return !Element.prototype.animate || root.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return true; } }
  function dropTick(){
    var p = document.getElementById("profileChipBtn"), d = due; if (!d) return;
    if (first && !(house || {}).told){ due = null; seen(null); letGo(); return; }      // the one pop-up says it
    if (notNow(p)){ if (atHome()){ due = null; letGo(); } else dropT = setTimeout(dropTick, 700); return; }
    due = null; seen(null);
    if (d.gift) return giftComes(p, d);
    var box = slideOut(p, d, still() ? d.to : d.from);
    if (!still()) count(box.querySelector("b"), d.from, d.to, 420);
    setTimeout(function(){ tuckIn(box); }, 3000);
  }
  // The count, out from under the pill and back in. One at a time: dropAt
  function slideOut(p, d, n){
    var r = p.getBoundingClientRect(), box = document.createElement("div"), up = d.to >= d.from;
    box.className = "sh-drop"; box.setAttribute("aria-hidden", "true");      // the line on the screen has said it already
    box.innerHTML = "<div>" + icon() + "<b>" + fmt(n) + "</b><i>" + (up ? "+" : "\u2212") + fmt(Math.abs(d.to - d.from)) + "</i></div>";
    box.style.top = Math.round(r.bottom + 4) + "px"; box.style.left = "0";
    document.body.appendChild(box); box.style.left = Math.round(r.right + 12 - box.offsetWidth) + "px"; dropAt = box;
    if (overTitle(box)){ box.classList.add("is-short"); box.style.left = Math.round(r.right + 12 - box.offsetWidth) + "px"; }      // on a phone: what came in, without the sum, so the page's title stays in sight
    if (!still()) box.firstChild.animate([{ transform: "translateY(-115%)" }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.22,.61,.21,1)" });
    return box;
  }
  function overTitle(box){
    if (!document.createRange) return false; var q = box.getBoundingClientRect(), R = document.createRange();
    return Array.prototype.some.call(document.querySelectorAll("h1"), function(h){ R.selectNodeContents(h); var t = R.getBoundingClientRect(); return t.width && t.right > q.left + 4 && t.left < q.right && t.bottom > q.top && t.top < q.bottom - 14; });
  }
  function tuckIn(box){
    var away = function(){ if (!box.parentNode) return; box.remove(); if (dropAt === box) dropAt = null; if (due) dropT = setTimeout(dropTick, 500); };
    if (still()) return away();
    box.firstChild.animate([{ transform: "none" }, { transform: "translateY(-115%)" }], { duration: 240, easing: "cubic-bezier(.4,0,.7,.2)", fill: "forwards" }).onfinish = away; setTimeout(away, 600);
  }
  /* v2.399.0: the day's gift as it comes. A small shell with the amount shows itself, the count slides out, the shells
     fly into it one after the other and each one makes it one more, quickly. In My house they fly into the count that
     stands there. Nothing here can be pressed or is in the way of a press; whatever opens meanwhile ends it. */
  var FLY = 460, held = null;
  function giftComes(p, d){
    var home = atHome(), token = document.createElement("div"), box = null, flying = [], over = false, calmly = still(), n = Math.max(1, Math.min(24, d.gift)), gap = Math.max(30, Math.min(75, 800 / n));
    var goal = function(){ return home ? document.getElementById("hsHave") : box; };
    var show = function(v){ var b = goal() && goal().querySelector("b"); if (b) b.textContent = fmt(v); };
    var end = function(){ if (over) return; over = true; held = null; flying.forEach(function(f){ f.remove(); }); token.remove(); show(d.to); if (dropAt === token) dropAt = null; if (box) tuckIn(box); else if (due) dropT = setTimeout(dropTick, 500); };
    var next = function(ms, f){ setTimeout(function(){ if (over) return; if (notNow(p)) return end(); f(); }, ms); };
    token.className = "sh-token"; token.setAttribute("aria-hidden", "true"); token.innerHTML = icon() + "<b>+" + fmt(d.gift) + "</b><span>" + esc(w("gName")) + "</span>";
    document.body.appendChild(token); dropAt = token; place(token, p); announce(w("gTaken", { n: d.gift }));
    if (calmly){ if (!home) box = slideOut(p, d, d.to); else letGo(); sound(); setTimeout(end, 3000); return; }
    token.animate([{ opacity: 0, transform: "translateY(12px) scale(.7)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(.2,1.25,.35,1)" });
    if (home) show(d.from);
    next(620, function(){ if (!home) box = slideOut(p, d, d.from); });
    next(1080, function(){
      var to = goal() && goal().querySelector(".sh-ic"), a = token.querySelector(".sh-ic").getBoundingClientRect(), b = to && to.getBoundingClientRect(), landed = 0;
      if (!b || !b.width || b.bottom < 0 || b.top > innerHeight) return end();      // the room has been scrolled away
      var x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
      var land = function(f){
        f.remove(); if (over) return; if (notNow(p)) return end(); landed++; show(Math.round(d.from + (d.to - d.from) * landed / n)); if (landed === 1) sound();
        to.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "none" }], { duration: 150 });
        if (landed === n) setTimeout(end, 1500);
      };
      for (var i = 0; i < n; i++) (function(i){
        var f = document.createElement("div"), path = [], cx = x * (.12 + (i % 3) * .12), cy = y - 14;      // first up, clear of the amount, then across
        for (var k = 0; k <= 8; k++){ var t = k / 8, u = 1 - t; path.push({ transform: "translate(" + (cx * 2 * u * t + x * t * t).toFixed(1) + "px," + (cy * 2 * u * t + y * t * t).toFixed(1) + "px) scale(" + (1 - .2 * t).toFixed(2) + ")", opacity: k ? 1 : 0 }); }
        f.className = "sh-fly"; f.setAttribute("aria-hidden", "true"); f.innerHTML = icon(); f.style.left = a.left + "px"; f.style.top = a.top + "px"; f.style.width = f.style.height = a.width + "px";
        flying.push(f); document.body.appendChild(f);
        f.animate(path, { duration: FLY, delay: i * gap, easing: "cubic-bezier(.45,.05,.5,.95)", fill: "both" }).onfinish = function(){ land(f); };
      })(i);
      token.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.8)" }], { duration: 220, delay: (n - 1) * gap, fill: "forwards", easing: "ease-in" });
      setTimeout(end, n * gap + FLY + 2600);      // whatever happens: nothing stays behind
    });
  }
  // Under the count it flies to, in the middle, and where no button, link or field stands
  function place(el, p){
    var room = atHome() && document.getElementById("hsOver"), v = room && room.getBoundingClientRect(), mid = v && v.width ? v.left + v.width / 2 : innerWidth / 2, top = v && v.height ? v.top + v.height * .54 : /* over the room, clear of the face */ p.getBoundingClientRect().bottom + 56, W = el.offsetWidth, H = el.offsetHeight, x = Math.round(mid - W / 2), y = top, free = function(y){
      return [[0, 0], [.5, 0], [1, 0], [0, 1], [.5, 1], [1, 1], [.5, .5]].every(function(q){ return !document.elementsFromPoint(x + W * q[0], y + H * q[1]).some(function(e){ return e.closest && e.closest("button, a, input, select, textarea, label, [role=button]"); }); }); };
    for (var i = 0; i < 16 && y + H < innerHeight * .8; i++, y += 24) if (free(y)) break;
    if (!free(y)) y = top;
    el.style.left = x + "px"; el.style.top = Math.round(y) + "px";
  }
  function announce(text){
    var el = document.getElementById("shSay"); if (!el){ el = document.createElement("div"); el.id = "shSay"; el.className = "sh-only"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = ""; setTimeout(function(){ el.textContent = text; }, 80);
  }
  // My house's own count waits until the shells are there
  function letGo(){ var l = held; held = null; (l || []).forEach(function(x){ count(x[0], x[1], x[2], 0); }); }
  // a number on its way to another one
  function count(el, from, to, wait){
    if (held && el.closest("#hsHave")){ held.push([el, from, to]); el.textContent = fmt(from); return; }
    if (still() || from === to){ el.textContent = fmt(to); return; }
    var ms = Math.min(900, 420 + Math.abs(to - from) * 6), at = 0, mine = el._go = {};
    el.textContent = fmt(from);
    setTimeout(function(){ requestAnimationFrame(function step(now){ if (el._go !== mine) return; at = at || now; var x = Math.min(1, (now - at) / ms); el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - x, 3)))); if (x < 1) requestAnimationFrame(step); }); }, wait || 0);
    setTimeout(function(){ if (el._go === mine) el.textContent = fmt(to); }, (wait || 0) + ms + 300);
  }

  // ── What a round earned, as one line on a screen that is there anyway ──
  var line = null, first = 0;
  function told(r){
    if (!r) return r;
    if (r.first && r.got > 0) first = r.got; else if (first && line && Date.now() - line.at < 20000) first += r.got;
    line = line || { parts: [], got: 0, note: "", at: 0 };
    line.parts = line.parts.concat(r.parts); line.got += r.got; if (r.note) line.note = r.note; line.owe = num(r.h.owe); line.at = Date.now();
    paintLines(true); newsSoon(); if (own && r.got > 0) floatLine();
    return r;
  }
  function lineHTML(){
    if (!line || (!line.got && !line.note)) return "";
    var by = {}, order = ["together", "solo", "review", "streak", "chapter", "friend", "verse", "warm", "double", "gift", "badge", "welcome", "guest"];
    var rounds = line.parts.filter(function(p){ return p.k === "together"; });
    line.parts.forEach(function(p){ by[p.k] = num(by[p.k]) + p.n; });
    var text = order.filter(function(k){ return by[k]; }).map(function(k){ return "<span>" + esc(w(k === "together" && rounds.length > 1 ? "togethers" : k, { n: by[k], m: (rounds[0] || {}).people }).replace(/ (?=[+\d.,]+$)/, "\u00a0")) + "</span>"; });   /* a number stays with its words: alone on a line it said nothing (phones) */
    if (line.owe) text.push("<span>" + esc(w("owe", { n: line.owe })) + "</span>");
    if (!line.got) return icon() + '<span class="sh-why"><span>' + esc(w(line.note)) + "</span></span>";
    return icon() + '<b class="sh-n">' + esc(w("plus", { n: fmt(line.got) })) + '</b><span class="sh-why">' + text.join("") + "</span>";
  }
  function paintLines(fresh){
    var html = lineHTML();
    [].forEach.call(document.querySelectorAll("[data-shells-line]"), function(el){
      if (el._sh === html) return;
      el._sh = html; el.innerHTML = html; el.hidden = !html;
      el.classList.remove("sh-new"); if (fresh && html){ void el.offsetWidth; el.classList.add("sh-new"); }
    });
    if (fresh && line && line.got && [].some.call(document.querySelectorAll("[data-shells-line]"), function(el){ return el.getClientRects().length > 0; })) sound();
  }
  // Origin has no screen of results: the line comes up for a moment at the foot of the page
  var chip = null, chipT = 0;
  function floatLine(){ chipShow(lineHTML(), 5200); }
  function chipShow(html, ms){
    if (!chip){ chip = document.createElement("div"); chip.className = "sh-line sh-float"; chip.setAttribute("role", "status"); document.body.appendChild(chip); void chip.offsetWidth; }
    chip.innerHTML = html; chip.classList.add("show"); sound(); clearTimeout(chipT);
    chipT = setTimeout(function(){ chip.classList.remove("show"); line = null; }, ms);
  }
  function clear(){ if (line){ line = null; paintLines(false); } }
  // the two typing games: a new round, an empty line
  document.addEventListener("DOMContentLoaded", function(){
    clearTimeout(backT); backT = setTimeout(skinsBack, 4000);      // a guest's house is known at once and never "heard" (hear)
    paintGift();   // from what this device remembers, before the account has loaded
    come();
    var st = document.getElementById("stageRoot");
    if (st && root.MutationObserver) new MutationObserver(function(m){ var s = st.dataset.stage || ""; if (/round|countdown/.test(s) && m[0].oldValue !== s) clear(); }).observe(st, { attributes: true, attributeOldValue: true, attributeFilter: ["data-stage"] });
  });
  function sound(){ if (root.TPSfx) root.TPSfx.play("shell"); }

  // ── The one pop-up ──
  // Once for the account: after a round, never over play or another message.
  var pop = null, popTimer = null, calm = 0, giftWait = 0;
  function newsSoon(){ if (first && !popTimer && !(house || {}).told) popTimer = setInterval(popTick, 300); }
  function busy(){
    var bd = root.TPBackdrop, d = document.documentElement;
    if (pop || document.getElementById("flowCard") || document.getElementById("bdNews") || (bd && (bd.busy() || bd.waiting()))) return true;
    if (/^(round|count)$/.test(document.body.getAttribute("data-wh"))) return true;      // an open book (where.html): an achievement can come in the middle of a round
    if (d.classList.contains("vl-on")) return true;      // friends are together in a garage (visit-live.js)
    return d.classList.contains("rv-open");      // v2.616.0: the whole review, not only while typing: it opened unseen behind the card and took the keyboard's place there
  }
  function inRoom(){
    try { if (typeof mpState !== "undefined" && mpState.roomCode) return true; } catch(e){}
    try { if (typeof impState !== "undefined" && impState.code) return true; } catch(e){}
    return false;
  }
  function popTick(){
    if (pop){ if (root.TPBackdrop && root.TPBackdrop.gone()) popClose(false); return; }
    if (!first || (house || {}).told){ clearInterval(popTimer); popTimer = null; return; }
    if (busy() || windowOpen() || document.querySelector(".sq.open, body.sq-page") || writing()){ calm = 0; return; }      // v2.399.0: nor over a window somebody has just opened; and in the world nothing covers the view, it waits until one has left (square.js)
    if (thanked(house) && giftNow(house, clock()).open && ++giftWait < 40) return;      // the first day's gift belongs to the number: a moment, never for ever
    if (!calm){ calm = Date.now(); return; }
    if (Date.now() - calm >= 1600) popShow();
  }
  function saying(){ return '<li><img src="avatars/turtle.webp?v=10" alt="" width="40" height="40"><span>' + esc(w("pop1")) + '</span></li><li><img src="avatars/looks/koala-sun.webp?v=6" alt="" width="40" height="40"><span>' + esc(w("pop2")) + "</span></li>"; }
  function popShow(){
    var room = inRoom(), el = document.createElement("div"), back = document.activeElement, thx = thanked(house);
    el.className = "tc-backdrop sh-pop"; el.id = "shPop";
    el.innerHTML = '<div class="tc-card" role="dialog" aria-modal="true" aria-labelledby="shPopT' + (thx ? " shPopX" : "") + '"><div class="tc-body">' + icon("sh-big") +
      '<h2 class="tc-title" id="shPopT">' + esc(w(thx ? "popTx" : "popT", { n: fmt(thx || first) })) + '</h2>' + (thx ? '<p class="sh-thx" id="shPopX">' + esc(w("popX")) + "</p>" : "") + '<ul class="sh-say">' + saying() + "</ul>" +
      '<div class="sh-btns">' + (room ? '<button type="button" class="tc-play" data-sh="later">' + esc(w("popOk")) + "</button>" :
        '<button type="button" class="sh-quiet" data-sh="later">' + esc(w("popLater")) + '</button><button type="button" class="tc-play" data-sh="go">' + esc(w("popGo")) + "</button>") + "</div>" +
      '<p class="note">' + esc(w(room ? "popRoom" : "popFoot")) + "</p></div></div>";
    pop = { el: el, back: back, at: Date.now() };
    el.addEventListener("click", function(ev){
      var b = ev.target.closest && ev.target.closest("[data-sh]");
      if (b){ if (b.getAttribute("data-sh") === "go" && ev.isTrusted && ev.detail && Date.now() - pop.at < 400) return; popClose(true, b.getAttribute("data-sh") === "go"); } else if (ev.target === el && Date.now() - pop.at > 600) popClose(true);      // a tap meant for the page, a moment after the window came up, leads nobody away
    });
    document.body.appendChild(el); document.documentElement.classList.add("tc-open"); document.body.classList.add("tc-open");
    void el.offsetWidth; el.classList.add("show");
    try { el.querySelector(".tc-play").focus({ preventScroll: true }); } catch(e){}
    sound();
  }
  function popClose(answered, go){
    var c = pop; if (!c || c.over) return; c.over = true;
    if (answered || Date.now() - c.at > 4000){ first = 0; change(function(h){ if (h.told || !h.purse) return null; h = copy(h); h.told = 1; return { h: h }; }); }
    c.el.classList.remove("show"); document.documentElement.classList.remove("tc-open"); document.body.classList.remove("tc-open");
    setTimeout(function(){ c.el.remove(); pop = null; calm = 0; if (!go && c.back && document.contains(c.back) && c.back !== document.body) try { c.back.focus({ preventScroll: true }); } catch(e){} }, 200);
    if (go) (root.rrgGo || function(u){ location.href = u; })("house.html", true);
  }
  document.addEventListener("keydown", function(ev){
    if (!pop) return;
    if (ev.key === "Escape") return popClose(true);
    if (ev.key !== "Tab") return;
    var b = pop.el.querySelectorAll("button"), at = [].indexOf.call(b, document.activeElement);
    ev.preventDefault(); b[(at + (ev.shiftKey ? b.length - 1 : 1)) % b.length].focus();
  });

  // ── Today's gift, the week, the way in ──
  function weekHTML(h, c){
    var mon = weekNo(c.day) * 7 - 3, week = (h && h.week) || {}, out = "";
    for (var i = 0; i < 7; i++){
      var d = mon + i, bits = num(week[d]), date = new Date(d * DAY), name = function(k){ return date.toLocaleDateString(ko() ? "ko-KR" : "en-GB", { weekday: k, timeZone: "UTC" }); };
      var says = name("long") + (d === c.day ? ", " + w("dToday") : "") + ": " + ([bits & 1 ? w("dOpen") : "", bits & 2 ? w("dRev") : ""].filter(Boolean).join(", ") || w("dNone"));
      out += '<li class="' + [bits & 1 ? "got" : "", bits & 2 ? "rev" : "", d === c.day ? "today" : d > c.day ? "ahead" : ""].join(" ").trim() + '"><i role="img" aria-label="' + esc(says) + '">' + (bits & 1 || d === c.day ? icon() : "") + '</i><span aria-hidden="true">' + esc(name("narrow")) + "</span></li>";
    }
    return '<ul class="sh-week" aria-label="' + esc(w("rowL")) + '">' + out + "</ul>";
  }
  function giftHTML(){
    var h = mine(), c = clock(), g = giftNow(h, c), next = P.gift[Math.min(P.gift.length - 1, g.step)], title, hint;
    if (g.open){ title = w("gToday", { n: g.n }); hint = w("gWait"); }
    else if (g.taken){
      title = w("gTaken", { n: g.a * (g.doubled ? 2 : 1) });
      hint = g.doubled ? w("gWas2") + " " + w("gNext", { n: next }) : w("gHintTaken", { n: g.a });
    } else { title = w("gToday", { n: g.n }); hint = w("gSoon"); }
    if (g.taken){ var up = giftStep(h.gift, c.day + 1); if (g.doubled) hint = w("gWas2") + " " + w("gNext", { n: P.gift[up] }); }
    return '<div class="sh-gift">' + icon("sh-mid") + '<div class="sh-gift-t"><h2>' + esc(title) + "</h2>" + "<p>" + esc(hint) + "</p>" + "</div>" +
      '<span class="sh-done tp-ic tp-ic-check" aria-hidden="true"' + (g.taken ? "" : " hidden") + "></span></div>" + weekHTML(h, c);
  }
  // The room on the door: the picture My house took last, as long as it still shows what is worn; else the room as it came
  var PIC = "tp_house_pic";
  // (home2: a picture kept from before the new homes gives way to the new one)
  function picKey(){ var p = who() || {}; return ["home2", p.uid || "guest", p.avatarId, JSON.stringify(lookOf(mine(), p.avatarId)) + eyeOf(p.look)].join("|"); }
  function picture(src, as){ if (/^data:image/.test(src || "")) write(PIC, { k: picKey(), as: as || "", src: src }); }      // as: how the room stood
  function pictured(as){ var own = read(PIC); return !!own && own.k === picKey() && own.as === as; }      // taken before, and nothing has changed: not again
  function doorHTML(says){      // says: what stands on it instead of "My house", where that stands over it already (universe.js)
    var h = mine(), p = who() || {}, id = COLS[p.avatarId] ? p.avatarId : "dolphin", own = read(PIC);
    return '<a class="sh-door" href="house.html"><img src="' + (own && own.k === picKey() && /^data:image\/jpeg;base64,[\w+\/=]+$/.test(own.src) ? own.src : "assets/house/" + id + ((lookOf(h, id).ride || "").replace("v-", "-on-")) + ".webp") + '" alt="" width="720" height="360"><span class="sh-door-t"><b>' + esc(says || w("house")) + '</b><span class="sh-count" aria-label="' + esc(w("have", { n: balance(h) })) + '">' + icon() + '<b data-shells-count>' + fmt(balance(h)) + "</b></span><em>" + esc(w("goIn")) + '<span class="tp-ic tp-ic-right" aria-hidden="true"></span></em></span></a>';
  }
  var taking = false;
  /* The daily card is one piece, for wherever it stands (v2.307.0, the owner: off
     Home, "a notification area that can be expanded to see this interactive view"):
       <div data-shells-day></div>          today's gift and the week
       <div data-shells-day="door"></div>   the same with My house's door: in the bell's list (bell.js, v2.318.0),
     where today's shells are said on every page. They come by themselves (v2.399.0). */
  function dayHTML(kind){
    var day = '<div class="sh-day">' + giftHTML() + "</div>";
    return kind === "door" ? day + doorHTML() : day;
  }
  function paintGift(){
    if (taking) return;
    var p = who(), boot = root.__rrgBoot || {}, on = !!(p && (p.uid || p.guest)) || !!(boot.account || boot.guest);
    [].forEach.call(document.querySelectorAll("[data-shells-day]"), function(el){
      var html = on ? dayHTML(el.getAttribute("data-shells-day")) : "";
      if (el._sh !== html){ el._sh = html; el.innerHTML = html; }
      el.hidden = !html;
    });
    [].forEach.call(document.querySelectorAll("[data-shells-count]"), function(el){ var n = fmt(balance(mine())); if (el.textContent !== n) el.textContent = n; });
    paintWarm();
  }
  /* Energised: a small flame beside the number of shells, on every page that shows it. A tap says until when, by the reader's own clock on the wall */
  function warmNow(){ var p = who() || {}, c = clock(), left = warmLeft(mine(), c.now); if (p.uid) waiting(p.uid).forEach(function(x){ if (x.type === "warm") left = Math.max(left, warmLeft({ warm: { a: num(x.t) } }, c.now)); }); return left; }
  function warmTill(){ var left = warmNow(); if (!(left > 0)) return ""; var c = clock().now, d = new Date(c + left), n = new Date(c); return w("warmTill", { when: w(d.getDate() === n.getDate() && d.getMonth() === n.getMonth() ? "warmDay" : "warmNext", { t: d.toLocaleTimeString(ko() ? "ko" : "en", { hour: "numeric", minute: "2-digit" }) }) }); }
  function paintWarm(){
    var till = warmTill();
    [].forEach.call(document.querySelectorAll(".sh-count, .hs-have"), function(el){ var f = el.querySelector(".sh-warm"); if (!till){ if (f) f.remove(); return; } if (!f){ f = document.createElement("span"); f.className = "sh-warm"; f.setAttribute("role", "img"); f.innerHTML = EMBER; el.insertBefore(f, el.firstChild); } if (f.title !== till){ f.title = till; f.setAttribute("aria-label", till); } });
  }
  var EMBER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500c.7 3.800 5.600 5.700 5.600 11.200a5.600 5.600 0 0 1-11.200 0c0-2 .9-3.400 2.100-4.600.3 1.400 1 2.100 1.800 2.300-.3-3.200 0-6.300 1.700-8.900z" fill="#FF9A2E"/><path d="M12 10.500c.3 1.900 2.600 2.700 2.600 5.100a2.600 2.600 0 0 1-5.200 0c0-1.900 1.900-2.700 2.600-5.100z" fill="#FFE08A"/></svg>';
  if (root.document) root.document.addEventListener("click", function(e){ var f = e.target.closest && e.target.closest(".sh-warm"); if (!f) return; e.preventDefault(); e.stopPropagation(); var t = warmTill(); if (t && typeof RRG !== "undefined" && RRG.toast) RRG.toast(esc(t)); }, true);
  /* v2.399.0, the owner: "automatically collected when they open up 13 pages in case they forget to like click on the
     notification and press collect". As soon as the account's own data is there (never from what the device remembers,
     so a slow line or a second device cannot pay twice or lose the days in a row), the page is looked at and nobody is
     in a round. The very first one brings the pop-up that explains shells, so that one comes on Home and the pages around it, never into a game. */
  var tries = 0, triedAt = 0, comeT = 0;
  function canCome(){
    var p = document.getElementById("profileChipBtn");
    return heard && !document.hidden && !document.prerendering && !!p && p.getClientRects().length > 0 && !(root.TPBell && root.TPBell.quiet()) && (!!(house || {}).purse && !thanked(house) || hub());
  }
  function come(){
    clearTimeout(comeT); if (taking) return;
    var p = who(), some = !!(p && (p.uid || p.guest)), h = mine();
    if (p && p.guest) timed(p);
    if (some && heard && !giftNow(h, clock()).open){ tries = 0; return; }      // here already, or not yet open: newDay looks again
    if (!some || !canCome() || !timed(p) || Date.now() - triedAt < 20000){ if (some || ++tries < 60) comeT = setTimeout(come, 1000); return; }
    taking = true; triedAt = Date.now(); if (atHome() && !still()) held = [];
    run({ type: "gift" }).then(function(r){
      taking = false;
      if (!r || r.first || !r.got) letGo();
      if (r && r.first && r.got) first = r.got;
      tell(); newsSoon();
      if (r) [].forEach.call(document.querySelectorAll(".sh-week .today i"), function(i){ i.classList.add("sh-land"); }); else come();
    });
  }
  document.addEventListener("tp-lang-change", function(){ paintLines(); paintGift(); });
  // a new day under an open page: also when the page has been in front all along (v2.374.0)
  var wasOpen = null;
  function newDay(){
    if (document.hidden || taking) return;
    var p = who(), now = !!(p && (p.uid || p.guest)) && (heard || !!house) && giftNow(mine(), clock()).open;
    if (wasOpen !== null && wasOpen !== now) tell(); else paintGift();
    wasOpen = now; come();
  }
  document.addEventListener("visibilitychange", newDay);
  setInterval(newDay, 30000); setInterval(paintWarm, 30000);

  /* How shells work, by activity (v2.427.0, the owner: "have buttons to select which activity so they can see how they
     can get shells for that activity"). The same buttons in My house and in the handbook (handbook-book.js). Each names
     only what that activity really pays: tests/check-v2-handbook.js holds PAYS against what the pages ask to be paid. */
  var PAYS = { stamp: ["h1", "h7", "h4", "h3"], fv: ["h1", "h7", "h4", "h3"], impostor: ["h1", "h7", "h4b"], origin: ["h6"], where: ["h1", "h7", "h4"], review: ["h2"], village: ["hFish", "hBottle", "hSteer", "hJob"] }, EVERY = ["h8", "h5", "hWarm"];
  var NOTES = { stamp: ["hPct", "hWin", "hAll"], fv: ["hPct", "hWin", "hAll"], impostor: ["hWin", "hAll"] };
  var act = { "stamp.html": "stamp", "fast-victorious.html": "fv", "impostor.html": "impostor", "origin.html": "origin", "where.html": "where", "review.html": "review", "square.html": "village" }[location.pathname.split("/").pop()] || "stamp";
  function lines(keys){ return keys.map(function(k){ return "<li><span>" + esc(w(k)) + "</span><b>" + esc(w(k + "n")) + "</b></li>"; }).join(""); }
  function actHTML(list, note){ return '<ul class="' + list + '">' + lines(PAYS[act].map(function(k){ return k === "hFish" && BAG.on ? "hSell" : k; })) + "</ul>" + (NOTES[act] ? '<p class="' + note + '">' + NOTES[act].map(function(k){ return esc(w(k)); }).join(" ") + "</p>" : ""); }
  function waysHTML(list, note){
    return '<div class="sh-ways" data-sh-ways="' + list + "|" + note + '"><div class="tp-seg rows" role="group" aria-label="' + esc(w("acts")) + '">' + Object.keys(PAYS).map(function(a){ return '<button type="button" data-sh-act="' + a + '" aria-pressed="' + (a === act) + '"' + (a === act ? ' class="active"' : "") + ">" + esc(w("in_" + a)) + "</button>"; }).join("") + "</div>" +
      '<div class="tp-side">' + actHTML(list, note) + "</div><h3>" + esc(w("hEvery")) + '</h3><ul class="' + list + '">' + lines(EVERY) + "</ul></div>";
  }
  document.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest("[data-sh-act]"); if (!b || b.getAttribute("data-sh-act") === act) return;
    act = b.getAttribute("data-sh-act");
    [].forEach.call(document.querySelectorAll("[data-sh-ways]"), function(e){
      var c = e.getAttribute("data-sh-ways").split("|"), side = e.querySelector(".tp-side"), now = side.cloneNode();   // a new one, so it comes in softly
      [].forEach.call(e.querySelectorAll("[data-sh-act]"), function(x){ var on = x.getAttribute("data-sh-act") === act; x.classList.toggle("active", on); x.setAttribute("aria-pressed", String(on)); });
      now.innerHTML = actHTML(c[0], c[1]); now.classList.add("is-new"); side.replaceWith(now);
    });
  });
  function howHTML(){
    return '<ul class="sh-say">' + saying() + '</ul>' + waysHTML("sh-how", "note") + '<p class="note">' + esc(w("hUse")) + '</p><p class="note">' + (BAG.on ? esc(w("hHalf")) + '</p><p class="note">' : "") + esc(w("hRow")) + "</p>" + (onTest() && mine().test ? '<p class="note">' + esc(w("hTry", { n: fmt(mine().test.had) })) + "</p>" : "");
  }

  root.TPShells = {
    use: function(f){ own = f; }, hear: hear, core: root.TPShellsCore, icon: icon, words: w, fmt: fmt, amount: amount,
    gift: function(){ var h = mine(), g = giftNow(h, clock()), p = who(); g.known = heard; return p && (p.uid || p.guest) ? g : null; },   // v2.318.0: today's, for the bell's line
    house: mine, known: function(){ mine(); return heard; }, have: function(){ return balance(mine()); }, owned: function(item){ return has(mine().owned, item); },
    guest: function(){ var p = who(); return !!(p && !p.uid && p.guest); },
    /* Energised (energy.js). energise(): from now on, the full time; more than once a minute isn't told again. energised(): how many ms are left, 0 for not. What still waits for the line counts */
    energise: function(){
      var p = who() || {}, c = clock(), h = mine(), a = num((h.warm || {}).a), w0 = p.uid ? waiting(p.uid).filter(function(x){ return x.type === "warm"; }) : []; if (a && c.now - a >= 0 && c.now - a < 60000 || w0.some(function(x){ return c.now - num(x.t) < 60000 && c.now >= num(x.t); })) return Promise.resolve(null);
      if (w0.length) dueSet(p.uid, waiting(p.uid).filter(function(x){ return x.type !== "warm" || going[x.ref]; }));      // of several that wait the newest says it all
      return run({ type: "warm" }).then(function(r){ tell(); return r; });
    },
    energised: warmNow, warmTill: warmTill, ember: EMBER,
    /* Cheer friends on: one write into one's own account. o: { db, uid, had: my own cheers so far, ids, all: every friend I have, n: which line or "t", now }. Resolves with the new list, or null when it didn't go through */
    cheer: function(o){
      if (!o.db || !o.uid || !o.ids.length || navigator.onLine === false) return Promise.resolve(null); var had = o.had || {}, now = num(o.now) || Date.now(), up = cheerUp(had, o.ids, o.all, o.n, now, firebase.database.ServerValue.TIMESTAMP);
      return Promise.race([o.db.ref("users/" + o.uid + "/profile/cheers").update(up).then(function(){ return true; }), new Promise(function(ok){ setTimeout(ok, 9000, false); })]).then(function(ok){
        if (!ok) return null; var L = {}; Object.keys(had).forEach(function(k){ if (up[k] !== null) L[k] = Object.assign({}, had[k], up[k + "/to"] ? { to: up[k + "/to"] } : {}); }); Object.keys(up).forEach(function(k){ if (up[k] && up[k].to) L[k] = Object.assign({}, up[k], { t: now }); }); return L;
      }).catch(function(){ return null; });
    },
    onChange: function(f){ cbs.push(f); },
    // o: { key, people, pct, words, verses }  people: the other real people who took part (company, below); verses: "5:3" each
    // what somebody must have got right to be company: as much as it takes to be paid oneself, so a page left idle is nobody
    company: P.words,
    round: function(o){
      if (line && Date.now() - line.at > 600000) line = null;   // what its verses gave a moment ago stays on the line
      var p = who() || {};
      return run(Object.assign({ type: "round", friends: p.friends || [] }, o)).then(told);
    },
    verses: function(keys){ return keys && keys.length ? run({ type: "verses", verses: keys }).then(told) : Promise.resolve(null); },
    // o: { n: verses of this sitting with a real try, seen: all of them, all: nothing left for today, next: the next day with reviews }
    review: function(o){ line = null; return run(Object.assign({ type: "review" }, o)).then(told); },
    chapter: function(c){ return run({ type: "chapter", c: String(c) }).then(told); },
    // In the world: resolves with what was paid, or null when the day has had its fish, or its quest there
    fish: function(o){ return run(Object.assign({ type: "fish" }, o)); }, quest: function(place){ return run({ type: "quest", place: place }); }, two: function(place, friend){ return run({ type: "two", place: place, friend: !!friend }); }, tip: function(key){ return run({ type: "tip", key: key }); },
    /* The bag of fish: what lies in it and what a merchant gives for all of it. sell(): all of it, at one tap; resolves with { n: fish, paid: shells }, or null when the bag is empty or the line is gone */
    bag: function(){
      var h = copy(mine()), p = who() || {}, c = clock(), L = waiting(p.uid || "").filter(function(x){ return x.type === "fish" || x.type === "sell" || x.type === "week"; });      // a catch or a sale still on its way counts here already
      if (BAG.on) L.forEach(function(x){ var o = apply(h, x, { now: c.now, day: c.day, stamp: c.now }); if (o) h = o.h; });
      var F = h.fish || {}, n = bagN(F); return { on: !!BAG.on, n: n, pays: n ? num(F.w) : 0, sorts: n ? Object.assign({}, F.b) : {}, waits: L.some(function(x){ return x.type === "sell"; }) };
    },
    sell: function(){ return root.TPShells.bag().n ? run({ type: "sell" }).then(function(r){ var x = r && r.parts.filter(function(p){ return p.k === "sold"; })[0]; return x ? { n: x.count, paid: x.n, got: r.got } : null; }) : Promise.resolve(null); },
    // One accessory, for half of what was paid (merchant.js). Resolves with { got: shells }, or null when nothing was changed
    sellOne: function(item){ return change(function(h){ return sellCore(h, item); }).then(function(r){ if (r && root.TPLook) root.TPLook.sync(); return r; }); },
    world: function(){ var h = mine(), c = clock(), d = (h.day || {}).k === dayOf(h, c.day) ? h.day : {}, L = waiting((who() || {}).uid || "").filter(function(x){ return num(x.day) === c.day; }), q = Object.assign({}, d.q), w = Object.assign({}, d.two); L.forEach(function(x){ if (x.type === "quest") q[x.place] = 1; if (x.type === "two") w[x.place] = 1; });
      return { fish: Math.min(P.fishDay, num(d.fish) + L.filter(function(x){ return x.type === "fish" && list((h.fish || {}).k).indexOf(x.key) < 0; }).length), most: P.fishDay, pays: P.fish, driver: P.driver, quests: q, quest: P.quest, twos: w, two: P.two, twoFriend: P.twoFriend, all: num((h.fish || {}).n), sorts: Object.assign({}, (h.fish || {}).s), day: c.day, took: list((h.fish || {}).k).concat(L.filter(function(x){ return x.type === "fish"; }).map(function(x){ return x.key; })) }; },
    /* The noticeboard (jobs.js). jobs(): what is kept of it, with what is still on its way counted in, and today's number; job(), road(): pay, once */
    job: function(o){ return run(Object.assign({ type: "job" }, o)); }, road: function(o){ return run(Object.assign({ type: "road" }, o)); }, week: function(what, o){ return run(Object.assign({ type: "week", do: what }, o)); },
    jobs: function(){ var h = copy(mine()), c = clock(), day = dayOf(h, c.day); waiting((who() || {}).uid || "").forEach(function(x){ if (x.type !== "job" && x.type !== "road" && x.type !== "week" && x.type !== "fish") return; var o = apply(h, x, { now: c.now, day: c.day, stamp: c.now }); if (o) h = o.h; }); return { day: day, house: h.jobs || {}, known: heard || !!(who() || {}).guest, pays: { job: P.job, step: P.jobStep, first: P.jobFirst, pages: P.jobPages, verses: P.jobVerses, order: P.order, orderAll: P.orderAll, orderAlone: P.orderAlone, orderLeast: P.orderLeast, week: P.weekJob } }; },
    badge: function(id){ return run({ type: "badge", id: id }).then(told); },
    // v2.374.0: the account's achievements, once a page: one that was earned and never paid (the page was left in between) is paid now, without a word
    badges: function(all){
      if (!Object.keys(all || {}).length) return;
      known().then(function(){
        var p = who(); if (!p || !p.uid || !heard) return;
        Object.keys(all).forEach(function(id){ if (!/^origin_/.test(id) && num((all[id] || {}).ts) >= BADGES_FROM && !((mine().ach || {})[id])) run({ type: "badge", id: id }); });
      });
    },
    clear: clear,
    picture: picture, pictured: pictured, door: doorHTML,
    taken: taken,
    worth: function(n){ return reviewWorth(mine(), clock().day, n); },
    buy: function(item, wear){ return change(function(h){ var n = buyCore(h, item, wear); return n ? { h: n } : null; }); },
    wear: function(fn){ return change(function(h){ h = copy(h); fn(h); return { h: h }; }); },
    room: function(avatarId){ return roomOf(mine(), avatarId); },      // what stands in that character's garage, and where
    // The whole look, for every scene: colour, accessories, vehicle, paint AND the eyes, which live with the person and not in the house (v2.519.0: Home's garage
    // forgot them and drew brown ones). eye: only from who is just trying or saving another colour; "" is the usual one.
    look: function(avatarId, eye){ var l = lookOf(mine(), avatarId), e = eyeOf(eye === undefined ? (who() || {}).look : { eye: eye }); if (e) l.eye = e; return l; },
    count: count, howHTML: howHTML, waysHTML: waysHTML, pays: PAYS, every: EVERY, repaint: function(){ mine(); paintLines(); paintGift(); }
  };
  // another character from the quick window (character.js): a picture of the room shows the new one's
  if (root.document) root.document.addEventListener("tp-character", function(){ setTimeout(root.TPShells.repaint, 0); });
})(typeof window !== "undefined" ? window : globalThis);
