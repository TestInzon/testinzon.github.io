/* house.js — v2.279.0 · My house: what your character wears and rides, and what shells can get.
   The owner, 25 Dec 2026: "different versions of an avatar's special accessory", "different colours",
   "a preview like in their appropriately themed garage depending on the avatar chosen",
   "vehicle should be available to all avatars once purchased", "only through spending shells".
   Trying is free. Shells leave the purse only after a second press that names the price.
   What things cost and what is owned: shells.js. The drawing: house3d.js. */
(function(){
  "use strict";
  var W = {
    photoNo: ["The garage doesn't show in 3D here, so no photo can be taken.", "여기서는 차고가 3D로 보이지 않아서 사진을 찍을 수 없어요."],
    garage: ["Garage", "차고"], wardrobe: ["Wardrobe", "옷장"], badges: ["Badges", "배지"], shells: ["Shells", "조가비"],
    fun: ["Fun", "신나는"], wow: ["Wow", "놀라운"], epic: ["Epic", "굉장한"],
    yours: ["Yours", "내 것"], on: ["In use", "사용 중"], onWear: ["Wearing it", "쓰는 중"],
    carP: ["{who}'s very own. It never costs a thing.", "{who}만의 자동차예요. 언제나 무료예요."],
    // v2.296.0: each vehicle has a line of its own, like the car; who may ride it and how fast stands by the price
    skateboardP: ["Four little wheels and a quiet motor. {who} has never been happier.", "작은 바퀴 네 개와 조용한 모터, 그리고 {who}. 그거면 충분해요."],
    hoverboardP: ["It never touches the ground. Puddles are somebody else's problem.", "바닥에 닿는 법이 없어요. 물웅덩이는 남의 일이지요."],
    motorbikeP: ["You hear it before you see it. The whole street knows {who} is home.", "모습보다 소리가 먼저 와요. {who}의 집은 조용할 날이 없어요."],
    gliderP: ["No engine and no wheels, only wind. The best view of the whole race.", "엔진도 바퀴도 없이 바람으로만 날아요. 경주에서 전망이 가장 좋아요."],
    allP: ["For all your characters. Every vehicle goes the same speed.", "내 캐릭터 모두가 탈 수 있어요. 속도는 모두 같아요."],
    wearP: ["Only for {who}. A colour fits everything {who} wears.", "{who}만 쓸 수 있어요. 색깔은 {who}의 모든 소품에 어울려요."],
    ownP: ["Together since the very first day.", "처음 만난 날부터 늘 함께였어요."],
    paintP: ["For this vehicle, whichever character rides it. Its usual colours are always free.", "이 탈것에 칠해요. 어느 캐릭터가 타도 그대로예요. 원래 색은 언제나 무료예요."],
    carPaintP: ["For the car of every character you play. The usual colours are always free.", "내 캐릭터 모두의 자동차에 칠해요. 원래 색은 언제나 무료예요."],
    rides: ["Vehicles", "탈것"], things: ["Furnishings", "꾸미기"],
    // v2.697.0: what friends left (stickers.js)
    stickers: ["Stickers", "스티커"], stUp: ["On the wall", "벽"], stIn: ["Stash", "보관함"], stT: ["From your friends", "친구들이 준 선물"], stP: ["Tap one to see who gave it to you. Drag it to move it.", "누르면 누가 줬는지 보여요. 끌면 자리를 옮길 수 있어요."], stPF: ["Tap one to see who gave it to you.", "누르면 누가 줬는지 볼 수 있어요."],
    stInP: ["Kept safe here until you put them up again.", "다시 붙일 때까지 여기에 잘 보관해요."], stFrom: ["From {name}", "{name}님이 줬어요"], stSome: ["From a friend", "친구가 줬어요"], stNew: ["New", "새 선물"], stDown: ["Stash it", "보관하기"], stBin: ["Bin it", "버리기"], stPut: ["Put it up", "벽에 붙이기"], stMove: ["Move it", "자리 옮기기"], stAll: ["See them all", "모두 보기"],
    stTen: ["Characters so far: {n} of {m}", "모은 캐릭터: {m}명 중 {n}명"],
    stNone: ["Nothing on the wall yet", "아직 벽이 비어 있어요"], stNoneP: ["Friends who visit your garage can leave you a sticker or a verse here.", "차고에 놀러 온 친구가 스티커나 말씀을 남길 수 있어요."], stEmpty: ["Your stash is empty", "보관함이 비어 있어요"], stEmptyP: ["Take something off the wall and it's kept here.", "벽에서 떼면 여기에 보관돼요."], stFriends: ["Visit a friend", "친구 차고에 가기"],
    stFull: ["{n} are up already. Take one down to make room.", "벽에 벌써 {n}개가 있어요. 하나를 떼면 자리가 나요."], stTight: ["No free place in this garage just now. It shows once there is room.", "지금은 이 차고에 자리가 없어요. 자리가 나면 보여요."], stGone: ["Binned.", "버렸어요."], stKept: ["It's in your stash.", "보관함에 넣었어요."], stBack: ["It's back.", "다시 가져왔어요."], stOn: ["It's on the wall.", "벽에 붙였어요."], undo: ["Undo", "되돌리기"], stGuest: ["Sign in and add friends to get stickers from them.", "로그인하고 친구를 추가하면 스티커를 받을 수 있어요."],
    failS: ["That didn't go through. Please try again.", "처리하지 못했어요. 다시 시도해 주세요."], look: ["Make it yours", "나만의 차고로"], lookF: ["Tap a thing to see it from close up.", "물건을 누르면 가까이 볼 수 있어요."], lookP: ["Tap a thing to see it in your garage. Drag the picture to look around.", "물건을 누르면 차고에 놓인 모습이 보여요. 그림을 밀면 둘러볼 수 있어요."],
    put: ["Put it here", "여기에 두기"], stands: ["In your garage", "차고에 있어요"], away: ["Put it away", "치우기"], thingP: ["Yours for every garage. Each character's keeps its own arrangement.", "모든 차고에서 쓸 수 있어요. 차고마다 따로 꾸며요."],
    arrange: ["Arrange", "배치하기"], full: ["{n} things stand here already. Put one away to make room.", "벌써 {n}개가 있어요. 하나를 치우면 자리가 나요."], tight: ["No free place for it just now. Move something with Arrange.", "지금은 놓을 자리가 없어요. 배치하기로 자리를 만들어 보세요."], lookL: ["Furnishings", "차고 꾸미기"],
    usePaint: ["Use this colour", "이 색으로 바꾸기"],
    offT: ["Take it off", "벗기"], none: ["None", "없음"], noneOn: ["Chosen", "선택함"], noneF: ["Free", "무료"], noneNow: ["Nothing on here", "비워 뒀어요"], skin: ["Skin", "몸 색"], skinGo: ["Use this colour", "이 색으로 하기"], skinNow: ["Your colour now", "지금 이 색이에요"], skinOn: ["In use", "사용 중"], skinP: ["{who}'s very own colour. It's always free.", "{who}의 원래 색이에요. 언제나 무료예요."], skinN: ["Only for {who}. It goes with every accessory.", "{who}만의 색이에요. 어떤 소품과도 잘 어울려요."],
    noneP: ["Nothing here, just {who}. Put something on again whenever you like.", "여기는 비워 두고 {who} 모습 그대로 둬요. 언제든 다시 꾸밀 수 있어요."], getCol: ["Get this colour, {n}", "{n}개로 이 색 받기"], colours: ["Colour", "색깔"],
    floor: ["Floor", "바닥"], wall: ["Wall", "벽"], rugs: ["Rugs", "러그"], over: ["Overhead", "천장"], keeps: ["Keepsakes", "기념품"], keepQ: ["For a quest", "퀘스트 선물"], keepP: ["{place}: do its quest and it's yours. It's never sold.", "{place}의 퀘스트를 마치면 받아요. 팔지는 않아요."], keepN: ["{n} of {m} found. Every place in the world gives one.", "{m}개 중 {n}개를 받았어요. 세계의 곳곳에서 하나씩 줘요."],
    head: ["Head", "머리"], neck: ["Neck", "목"], body: ["Body", "몸"], ear: ["Ear", "귀"], side: ["Side", "머리 옆"], sideL: ["Beside the head", "머리 옆"], where: ["Where it goes", "어디에 할까요"], onHere: ["wearing something", "쓰는 중"],
    ride: ["Ride this", "이걸 타기"], wear: ["Wear this", "이걸로 하기"],
    get: ["Get it for {n}", "{n}개로 받기"], getFor: ["Get for {who}, {n}", "{n}개로 {who}에게 주기"],
    ask: ["Spend {n} shells?", "조가비 {n}개를 쓸까요?"], yes: ["Yes, spend {n}", "네, {n}개 쓰기"], no: ["Not yet", "아직이요"],
    left: ["You'll have {n} left.", "{n}개가 남아요."],
    need: ["You have {a} of {b} shells.", "조가비 {b}개 중 {a}개를 모았어요."],
    how: ["How to get shells", "조가비 모으는 방법"], howT: ["How shells work", "조가비 이야기"],
    slow: ["The connection is slow. One moment…", "연결이 느려요. 잠시만요…"],
    guest: ["Sign in to get it", "로그인하고 받기"], guestP: ["Your shells come along when you make an account on this device.", "이 기기에서 계정을 만들면 조가비도 함께 가져가요."],
    got: ["It's yours!", "이제 내 거예요!"], fail: ["That didn't go through. Your shells are safe, try again.", "처리하지 못했어요. 조가비는 그대로 있으니 다시 해 보세요."],
    try3: ["Turn it with a finger", "손가락으로 돌려 보세요"], change: ["Change character", "캐릭터 바꾸기"], comes: ["Your {what} comes along.", "{what}도 함께 가요."],
    guestB: ["Sign in to collect achievements.", "로그인하면 업적을 모을 수 있어요."],
    have: ["You have {n} shells", "조가비 {n}개가 있어요"], close: ["Close", "닫기"],
    pose: ["Strike a pose!", "포즈 잡기"], poseS: ["Pose!", "포즈 잡기"], on2: ["Tap to go on", "눌러서 계속하기"]
  };
  var HOME = { dolphin: ["Finn's boathouse", "핀의 보트 창고"], wombat: ["Wommy's dig site", "워미의 땅굴 공사장"], turtle: ["Lumi's tea hut", "루미의 찻집"], cockatoo: ["Sunny's crest salon", "써니의 볏 미용실"], koala: ["Koda's tree house", "코다의 나무집"],
    platypus: ["Paddy's dive shop", "패디의 다이빙 가게"], kookaburra: ["Kiki's comedy box", "키키의 웃음 극장"], kangaroo: ["Roo's boxing shed", "루의 복싱 체육관"], wallaby: ["Wally's wattle greenhouse", "월리의 온실"], magpie: ["Maggie's shiny museum", "매기의 반짝이 박물관"] };
  var PIECE = TPGoods.piece;
  var HUE = { river: "#ffa3b9", mist: "#cbdafa", panda: "#6c6e74", deep: "#4568a7", sunset: "#ab71d9", opal: "#9be7e1", sand: "#f3b475", berry: "#7485e0", burrow: "#8a6552", melon: "#86db5b", stars: "#4e6fd1", glass: "#b5dbcf", paint: "#d9b13c", kelp: "#46a05c", coral: "#bc9ae0", galah: "#f0687e", snow: "#e8f1fa", camp: "#f65b3b", midnight: "#eabf46", sherbet: "#f19d88", gum: "#a6dc6f", frost: "#cfdaf0", candy: "#f49ac1", storm: "#6c7ba0", mango: "#fb8a38", glow: "#6b52e0", stone: "#abbccb", koi: "#ee5839", pool: "#8a6e64", rasp: "#fd5c82", wing: "#3f86e0", honey: "#f1c46c", maple: "#e0622f", wood: "#a07a5f", grape: "#b78be0", flyer: "#8ab4f3", moon: "#f3e6cf", mint: "#8ff0c0", dusk: "#b0614e", bolt: "#7b62f0", climb: "#ed8f3b", wheat: "#e6ac5d", jaca: "#a986f1", ember: "#f07a34", spr: "#fda6c0", kka: "#3f7be0", first: "#dfe6f2", jumper: "#4a62b0", ink: "#3f8f8a", plum: "#c24a78" };      // what sparkles when it is bought
  var SKIN = TPGoods.skin;      // the colours of the skin; what there is and what they cost: shells.js
  // v2.359.0: the twenty the owner agreed and drew ("alternate accessories", two for each), and a line of their own for each
  var ACC = TPGoods.acc;
  var OWN = { own: { dolphin: "#f2c743", wombat: "#8cc63a", turtle: "#f0507c", cockatoo: "#2f86d0", koala: "#a88dbd", platypus: "#1fb0a8", kookaburra: "#d2391f", kangaroo: "#fb7220", wallaby: "#f0b41e", magpie: "#bb2a22" },
    necklace: "#f2938a", ring: "#e2342b", cap: "#7f946c", lamp: "#2fb7c6", garland: "#f0708f", sunhat: "#f0695a", binoculars: "#1f7f93", raincoat: "#d8322a", crown: "#fff3da", beanie: "#5ea6dc", boater: "#2456b8", lily: "#f59bb0", flyscarf: "#7db9e2", bell: "#cf3a24", bushhat: "#2f6b45", bandana: "#c8281f", bottlebrush: "#ee6a86", daisy: "#fffaf0", paperhat: "#a9cfe4", scarf: "#dfa02a",
    coral: "#f2776b", fishhat: "#f59042", net: "#4fbfa8", lifevest: "#ff8a34", starfish: "#ff8f6b", headphones: "#3d6fd1", clover: "#63b14b", key: "#c9453c", dungarees: "#5b86c4", builder: "#f6e04a", ladybird: "#ee4b3c", pencil: "#f6b63c", teacup: "#6fb7e0", watch: "#2f9c8d", apron: "#f7a8b8", satchel: "#c98a4e", pearl: "#f7b7c2", snail: "#f2a65a", star: "#3d5fa8", rollers: "#ee7fae", ruff: "#e2564c", jumper: "#3f5f96", sunflower: "#ffc531", comb: "#f291b8", moon: "#f7d46a", pillow: "#7f93d6", blanket: "#5b86b8", pyjamas: "#a9c8f0", gumflower: "#ff7f8e", sign: "#4c78c4", duck: "#f8cd35", stones: "#8a5a34", whistle: "#e0493b", fishvest: "#b9a36c", wetsuit: "#22b8a6", dragonfly: "#2aa7c9", tophat: "#d8453a", partyhat: "#4aa3df", waistcoat: "#7d4fb0", sash: "#f8c640", butterfly: "#ff9f43", mic: "#3a4050", laurel: "#8fae45", towel: "#3f8fd6", robe: "#d9443c", pouch: "#57b38c", desertpea: "#f0413a", plaster: "#f7c9a0", helmet: "#36a3d9", spoon: "#2f8fa8", smock: "#f6ead6", buttons: "#3f8f94", jewels: "#3f74d8", ticket: "#ffe3a6", pot: "#efa583", strawberry: "#e8393f", bee: "#f9c433", runner: "#38a9b8", olive: "#6c8f2f", pinwheel: "#9067dc" };
  var DYE = { sky: "#4aa8ec", mint: "#4fcfa0", sun: "#f7c531", coral: "#f4695c", rose: "#f291b8", lav: "#9d84d8", navy: "#33508f", cream: "#f6ead6" };
  var COLOUR = TPGoods.colour;
  /* v2.411.0: paint for what they ride (the owner: "custom colours on the vehicles should be purchaseable"). Its colours: shells.js, PAINTS */
  var COAT = TPGoods.coat;
  // the usual colours, as each character has them (race3d.js, house3d.js)
  var USUAL = { dolphin: "#2fa8ec", wombat: "#3f7d3a", turtle: "#27b3a6", cockatoo: "#2d92ce", koala: "#7aa37a", platypus: "#3b7fa6", kookaburra: "#a0522d", kangaroo: "#c8552b", wallaby: "#e2a33b", magpie: "#c22f2a" };
  var THING = TPThings.thing;      // things.js: the names and a line of its own for everything that can stand here
  var RIDES = ["car", "skateboard", "hoverboard", "motorbike", "glider"];
  // A friend's garage stands on this page too: garage-visit.js shows it, with these words
  window.TPVisit = /^#visit$/.test(location.hash) ? (function(){ try { return sessionStorage.getItem("tp_visit") || ""; } catch(e){ return ""; } })() : "";
  Object.keys(TPThings.ride).forEach(function(k){ W[k] = TPThings.ride[k]; });
  /* v2.463.0: the room fills the window, the choices lie over it. This measures which part stays free (for the camera and for what stands on the
     picture), and folds the choices away for a look at the whole garage. A friend's garage uses the same. */
  window.TPHouseFrame = (function(){
    var $ = function(id){ return document.getElementById(id); }, side = document.querySelector(".hs-side"), wax = window.TPCosy && TPCosy.seal(side) /* its edge (cosy.js) */, folded = false, told = function(){}, drag = null, shift = 0;
    if (!side || !$("hsFold")) return { lay: function(b, h){ b.innerHTML = h; }, set: function(){}, still: function(){}, fold: function(){}, sheet: function(){ return false; }, onChange: function(){} };
    function sheet(){ return getComputedStyle(side).getPropertyValue("--lay").trim() === "sheet"; }
    function say(){ var k = RRG.langPref() === "ko" ? 1 : 0, b = $("hsFold"), t = folded ? ["Open the panel", "창 열기"][k] : ["See the whole garage", "차고 전체 보기"][k], h = RRG.ic(folded ? "left" : "right") + "<i></i>"; if (b._h !== h){ b._h = h; b.innerHTML = h; } b.setAttribute("aria-label", t); b.title = t; b.setAttribute("aria-expanded", String(!folded)); if ($("hsGrip")) $("hsGrip").setAttribute("aria-label", ["How wide the panel is", "창의 너비"][k]); }
    function peek(){ return sheet() ? parseFloat(getComputedStyle(side).getPropertyValue("--peek")) || 84 : 0; }
    function free(){
      var W = innerWidth, H = $("hsView").clientHeight, low = Math.min(H, innerHeight), s = sheet(), w = side.offsetWidth, h = side.offsetHeight, gap = parseFloat(getComputedStyle(side).right) || 0, f = { l: 0, t: 58, r: 0, b: H - low };
      if (folded && !(drag && drag.on)){ if (s) f.b += peek(); } else if (s) f.b += h - shift; else f.r = Math.max(0, w + gap - shift);
      return f;
    }
    // what stands on the picture keeps to the free part; the camera leaves a little more, for the buttons below the feet
    function set(){
      var f = free(), o = $("hsOver").style, s = sheet(); if (!o.bottom){ o.transition = "none"; setTimeout(function(){ o.transition = ""; }, 60); } /* the first time it stands there at once, tests/loading.mjs */ o.left = f.l + "px"; o.top = f.t + "px"; o.right = f.r + "px"; o.bottom = f.b + "px";
      var p = $("hsStill").style; p.objectPosition = TPGarage.middle($("hsStill"), (innerWidth - f.l - f.r) / Math.max(1, $("hsView").clientHeight - f.b)); p.left = f.l + "px"; p.width = innerWidth - f.l - f.r + "px"; p.height = $("hsView").clientHeight - (s && !folded ? f.b - 24 : 0) + "px";
      $("hsOver").classList.toggle("low", $("hsView").clientHeight - f.t - f.b < 230);      // little of the garage left: the character matters more than the name on the door
      var n = $("hsName"), v = $("hsHave"); return { l: f.l, r: f.r, t: f.t, b: f.b + (s ? $("hsOver").classList.contains("low") ? 26 : 42 : 46), nl: n && n.offsetWidth ? n.offsetWidth + 24 : 0, nr: v && v.offsetWidth ? v.offsetWidth + 24 : 0 };      // and no head stands behind the name or the shells
    }
    // the picture while the 3D is on its way, and in its place where there is none: then the large one (assets/house/big). Softly behind it, the same
    function still(src){
      var st = $("hsStill"), bk = $("hsBack"), go = $("hsView").classList.contains("no-3d") ? src.replace("house/", "house/big/") : src;
      if (st.getAttribute("src") !== go) st.setAttribute("src", go); if (bk.getAttribute("src") !== src) bk.setAttribute("src", src); set();
    }
    function fold(on){ if (folded === on) return; folded = on; document.body.classList.toggle("hs-folded", on); $("hsBody").inert = on; if ($("hsTabs")) $("hsTabs").inert = on && !sheet(); say(); told(); if (window.TPSfx) TPSfx.play("tap"); }
    /* As large as somebody likes it (the owner, 26 Dec 2026: "maybe a resizable pane? like if they want it smaller"): the edge goes with the
       finger or the mouse and settles at the nearest of up to three sizes; pulled in further than the smallest, the panel is away. Arrow keys do
       the same. The size stays with the account, one for windows with the panel at the side and one for the sheet. The garage always keeps its part. */
    var grip = $("hsGrip"), hold = $("hsFold"), size = {};
    function sizes(){
      var s = sheet(), W = innerWidth, H = innerHeight, c = function(a, x, b){ return Math.round(Math.max(a, Math.min(x, b))); }, m = s ? c(246, H * .54, 460) : c(300, W * .33, 460), l = Math.round(s ? Math.min(H * .74, H - 58 - 170, H - 58 - H * .28) : Math.min(W * .5, W - 344, 660)), a = [["m", m]];
      if (m - (s ? 246 : 300) >= 36) a.unshift(["s", s ? 246 : 300]); if (l - m >= 36) a.push(["l", l]); return a;
    }
    function stop(){ var k = size[sheet() ? "sheet" : "side"], a = sizes(); return a.filter(function(q){ return q[0] === k; })[0] || a.filter(function(q){ return q[0] === "m"; })[0]; }
    function put(v){      // v: how large just now, under a finger; without it, the size that was chosen
      var s = sheet(), a = sizes(), o = side.style, at = v === undefined ? stop()[1] : Math.max(a[0][1], Math.min(v, a[a.length - 1][1])), m = a.filter(function(q){ return q[0] === "m"; })[0][1];
      o.width = s ? "" : at + "px"; o.height = s ? at + "px" : ""; shift = v !== undefined && v < a[0][1] ? a[0][1] - v : 0; o.transform = drag ? "translate" + (s ? "Y(" : "X(") + shift + "px)" : "";
      side.classList.toggle("hs-tall", s && at > m + 30); say();
      if (grip){ grip.hidden = s; grip.setAttribute("aria-valuemin", a[0][1]); grip.setAttribute("aria-valuemax", a[a.length - 1][1]); grip.setAttribute("aria-valuenow", at); }
    }
    function choose(k){ size[sheet() ? "sheet" : "side"] = k; put(); told(); if (typeof rrgPrefSet === "function") rrgPrefSet("housePane", { side: size.side || "m", sheet: size.sheet || "m" }); }
    function by(n){ var a = sizes(), i = a.map(function(q){ return q[0]; }).indexOf(stop()[0]) + n; if (folded){ if (n > 0) fold(false); return; } if (i < 0) fold(true); else if (a[i]) choose(a[i][0]); }
    function pull(el){
      el.addEventListener("pointerdown", function(e){ if (el === hold) hold._moved = 0; if (el === hold && !sheet() || e.button) return; drag = { s: sheet(), at: sheet() ? e.clientY : e.clientX, from: folded ? peek() : sheet() ? side.offsetHeight : side.offsetWidth, now: 0, el: el, t: e.timeStamp }; try { el.setPointerCapture(e.pointerId); } catch(x){} });
      el.addEventListener("pointermove", function(e){ if (!drag || drag.el !== el) return; var d = drag.at - (drag.s ? e.clientY : e.clientX); if (!drag.on && Math.abs(d) < 6) return; if (!drag.on){ drag.on = true; document.body.classList.add("hs-pulling"); } drag.now = Math.max(drag.s ? peek() : 0, drag.from + d); put(drag.now); told(); });
      function drop(e){
        if (!drag || drag.el !== el) return; var d = drag; drag = null; document.body.classList.remove("hs-pulling"); if (!d.on) return;
        if (e.type === "pointerup" && el === hold && e.timeStamp - d.t < 350 && Math.abs(d.at - (d.s ? e.clientY : e.clientX)) < 15){ hold._moved = Date.now(); put(); fold(!folded); return; }      // a tap whose finger slipped a little is a tap: some browsers send its click, some don't
        hold._moved = Date.now();
        var a = sizes(), least = a[0][1], away = e.type === "pointercancel" ? folded : folded ? d.now < peek() + 34 : d.now < least - Math.min(70, (least - peek()) / 2);
        if (away) put(); else choose(a.reduce(function(b, q){ return Math.abs(q[1] - d.now) < Math.abs(b[1] - d.now) ? q : b; })[0]);
        if (away === folded) told(); else fold(away);
      }
      el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop);
      ["mousedown", "dragstart"].forEach(function(n){ el.addEventListener(n, function(e){ e.preventDefault(); }); });      // no text is marked and nothing is dragged along: the browser would take the finger away
      el.addEventListener("keydown", function(e){ var n = sheet() ? { ArrowUp: 1, ArrowDown: -1 }[e.key] : { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (n){ e.preventDefault(); by(n); } else if (el === grip && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); fold(!folded); hold.focus(); } });
    }
    pull(hold); if (grip){ pull(grip); grip.addEventListener("dblclick", function(){ choose("m"); }); }
    hold.addEventListener("click", function(){ if (Date.now() - (hold._moved || 0) > 700) fold(!folded); });      // the click that may still follow a pull says nothing new; a new finger starts afresh
    function took(){ size = Object.assign({}, typeof rrgPrefGet === "function" ? rrgPrefGet("housePane", null) : null); if (!drag){ put(); told(); } }
    if (typeof rrgWatchPref === "function") rrgWatchPref("housePane", function(v){ if (rrgPrefAdopt("housePane", v)) took(); });
    took();
    if ($("hsTabs")) $("hsTabs").addEventListener("click", function(){ fold(false); });
    document.addEventListener("tp-lang-change", say);
    if (window.ResizeObserver) new ResizeObserver(function(){ told(); }).observe(side);
    window.addEventListener("resize", function(){ put(); told(); });
    /* The panel's new words come in, and the list of tiles stays the same piece of the page as long as it holds the same tiles: only what is
       different on a tile changes. Drawn anew it lost its glide, and the press of whoever had a finger on it just then (the owner, 29 Dec 2026:
       "not able to press buttons", "It was while scrolling through the shopping options") */
    function lay(b, html){
      var n = document.createElement("div"), TILE = ".hs-shelf > .hs-card", was = b.querySelector(":scope > .hs-roll"), a = was ? [].slice.call(was.querySelectorAll(TILE)) : [], now, c, same; n.innerHTML = html; now = n.querySelector(":scope > .hs-roll"); c = now ? now.querySelectorAll(TILE) : [];
      function name(e){ return e.getAttribute("data-hs-pick") || e.getAttribute("data-hs-stick") || e.getAttribute("data-vs-pick"); }
      same = a.length > 0 && a.length === c.length && a.every(function(e, i){ return name(e) === name(c[i]); }) && was.querySelector(".hs-shelf").className === now.querySelector(".hs-shelf").className;
      if (!same){ b.innerHTML = html; return false; }
      a.forEach(function(e, i){ var t = c[i]; e.classList.toggle("on", t.classList.contains("on")); ["aria-selected", "aria-label"].forEach(function(k){ var v = t.getAttribute(k); if (v !== null && e.getAttribute(k) !== v) e.setAttribute(k, v); });
        var x = e.children, y = t.children; if (x.length !== y.length){ e.innerHTML = t.innerHTML; return; } [].slice.call(y).forEach(function(q, j){ if (!x[j].isEqualNode(q)) x[j].replaceWith(q.cloneNode(true)); }); });
      while (was.previousSibling) was.previousSibling.remove(); while (was.nextSibling) was.nextSibling.remove();
      var before = true; [].slice.call(n.childNodes).forEach(function(e){ if (e === now){ before = false; return; } if (before) b.insertBefore(e, was); else b.appendChild(e); }); return true;
    }
    return { lay: lay, set: set, still: still, fold: fold, sheet: sheet, sizes: sizes, choose: choose, onChange: function(f){ told = f; } };
  })();
  window.TPHouseNames = { home: HOME, thing: THING, sound: TPThings.sound, ver: (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })() };
  window.addEventListener("hashchange", function(){ if (window.TPVisit ? !/^#visit$/.test(location.hash) : /^#(stickers|thing-)/.test(location.hash)) location.reload(); });      // the bell, on this very page: to my own wall
  if (window.TPVisit) return;
  var $ = function(id){ return document.getElementById(id); }, C = window.TPShellsCore, T = window.TPShells;
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  function ko(){ return RRG.langPref() === "ko"; }
  function l(p){ return p[ko() ? 1 : 0]; }
  function t(k, p){ var s = l(W[k]); return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : p[x]; }) : s; }
  var esc = escapeHTML, K = window.TPStickers || null, shelf = "up", stuck = "", was = null;      // shelf: the wall or the stash; stuck: the one in the hand; was: what Undo brings back

  var tab = "", tight = false, who = "", pick = { garage: "", wardrobe: "", col: "", paint: "", thing: "" }, part = "rides", asking = "", said = "", painted = "", routed = false, H3 = null, opening = "", shown = "", still = false;
  function me(){ return RRG.identity() || rrgCachedIdentity() || {}; }
  function avatar(){ var a = avatarById(me().avatarId); return a ? a.id : DEFAULT_AVATAR_ID; }
  function name(){ return RRG.t("avatar." + who); }
  function look(){ return T.look(who); }
  function wornRide(){ return (look().ride || "").slice(2) || "car"; }
  // The garage: pick.garage is what they would ride, pick.paint its colour
  function paintOn(ride){ var p = (T.house().paint || {})[ride]; return p && T.owned("p-" + ride + "-" + p) && C.PAINTS[p] ? p : "own"; }
  function furn(){ return tab === "garage" && part === "things"; }
  function stick(){ return tab === "garage" && part === "stickers" && !!K; }
  function placeOf(k){ return C.THINGS[k][0]; }
  function home(k){ var L = T.room(who); return k && L.length < C.MOST && !L.some(function(e){ return e[0] === k; }) ? L.concat([[k]]) : L; }      // what stands there, with this one tried: it finds a free place by itself
  function spot(k){ var h = H3 && H3.things.here[k]; return h && h.at || []; }      // and there it stays
  var rode = ""; function roll(ride){ rode = wornRide(); pick.garage = ride; pick.paint = paintOn(ride); }
  // The wardrobe: pick.wardrobe is the piece in the hand, pick.col its colour. On at once in the picture and in the room; bought or put on by the button.
  function wornCol(p){ return C.wearing(who, look()).reduce(function(c, q){ return q[0] === p ? q[1] || "own" : c; }, ""); }      // "" when it isn't on
  // The owner, 28 Dec 2026: "Add option to remove the default accessories". Every place has a None of its own, "no-head": free, and what the character always wears goes too
  function none(p){ return /^no-/.test(p) ? p.slice(3) : ""; }
  function skinIn(p){ return /^s-/.test(p) ? p.slice(2) : ""; }      // "s-frost": a colour of the skin is chosen the same way, on a place of its own
  function mySkin(){ return C.skinOf(who, look()) || C.SKINS[who][0]; }
  function lastCol(p){ return none(p) || skinIn(p) ? "own" : wornCol(p) || (p === "own" ? (look().col || "").split("-")[2] : "") || "own"; }
  function top(){ return C.wearing(who, look()).map(function(q){ return q[0]; }).pop() || "no-" + spotOf("own"); }
  function kept(){ return (T.house().worn || {})[who] || {}; }
  function hold(p, c){ pick.wardrobe = p; pick.col = c || lastCol(p); }
  // v2.547.0: with eight for each, the wardrobe goes by where a piece sits. Whoever has no ears to see has a "side" of the head
  var NO_EARS = { dolphin: 1, turtle: 1, cockatoo: 1, kookaburra: 1, magpie: 1 };
  function worldly(p){ return Object.prototype.hasOwnProperty.call(C.WORLD, p); }      // found in the world: shown here once it is theirs, in its one colour
  function said4(p){ return ACC[p] || TPWorldNames[p]; }
  function spotOf(p){ return skinIn(p) ? "skin" : none(p) || C.at(who, p) || "head"; }
  function wornAt(pl){ return pl === "skin" ? "s-" + mySkin() : C.wearing(who, look()).reduce(function(c, q){ return spotOf(q[0]) === pl ? q[0] : c; }, ""); }
  function inPlace(pl){ return pl === "skin" ? C.SKINS[who].map(function(s){ return "s-" + s; }) : ["no-" + pl, "own"].concat(C.pieces(who), C.every(who).filter(function(p){ return worldly(p) && mineP(p); })).filter(function(p){ return spotOf(p) === pl; }); }
  function here(pl){ return wornAt(pl) || "no-" + pl; }      // what is on there now
  function mineP(p){ return p === "own" || !!none(p) || (skinIn(p) ? skinIn(p) === C.SKINS[who][0] || T.owned(skinItem(p)) : T.owned("a-" + who + "-" + p)); }
  function skinItem(p){ return "s-" + who + "-" + skinIn(p); }      // as the purse calls it: "s-koala-frost"
  function tried(p, c){      // the character with that piece on, beside what it wears anyway
    var w = skinIn(p) ? C.recolour(kept(), who, skinIn(p)) : none(p) ? C.clearOf(kept(), who, none(p)) : C.dress(kept(), who, p, c === "own" ? "" : c), l = { eye: look().eye || "", col: w.col ? "c-" + who + "-" + w.col : "" };
    if (w.acc){ l.acc = {}; Object.keys(w.acc).forEach(function(q){ l.acc["a-" + who + "-" + q] = w.acc[q]; }); } if (w.off) l.off = who; if (w.skin) l.skin = "s-" + who + "-" + w.skin;
    return l;
  }
  // The line under a character in the quick window: its home, and that what you ride comes along (v2.362.0)
  function comes(id){ var r = wornRide(); return l(HOME[id]) + (r === "car" ? "" : ". " + t("comes", { what: t(r).toLowerCase() })); }
  function pieceName(p){ return skinIn(p) ? l(SKIN[skinIn(p)]) : none(p) ? t("none") : p === "own" ? l(PIECE[who]) : l(said4(p)); }
  function item(){
    if (furn()) return pick.thing ? "h-" + pick.thing : "";
    if (tab !== "wardrobe") return pick.garage !== "car" && !T.owned("v-" + pick.garage) ? "v-" + pick.garage : pick.paint === "own" ? "" : "p-" + pick.garage + "-" + pick.paint;
    if (skinIn(pick.wardrobe)) return mineP(pick.wardrobe) ? "" : skinItem(pick.wardrobe);
    return !mineP(pick.wardrobe) ? "a-" + who + "-" + pick.wardrobe : pick.col === "own" ? "" : "c-" + who + "-" + pick.col;
  }

  // ── What stands in the room now: what is being tried ──
  function scene(){
    var f = furn(), g = tab === "garage" && !f && !stick(), x = { close: tab === "wardrobe" || tab === "badges", low: tab === "wardrobe" && /^(body|skin)$/.test(spotOf(pick.wardrobe)), side: tab === "wardrobe" && spotOf(pick.wardrobe) === "ear" };
    if (g){ x.ride = pick.garage; x.paint = C.PAINTS[pick.paint] || ""; } if (f){ x.home = home(pick.thing); x.at = pick.thing; x.fresh = pick.thing; } if (tab === "wardrobe") x.look = tried(pick.wardrobe, pick.col);
    if (stick() && !flat()) x.gaze = shelf === "up" && stuck && K.one(stuck) ? stuck : "";
    return TPGarage.scene(who, x);      // the same as on Home, but for what is being tried (garage-room.js)
  }
  /* The tile takes its frame first, then the room makes what is tried on: that can hold a phone for a tenth of a second or more, and a press has to
     be seen at once. Of several presses in a row only the last one is made */
  var due = null;
  function seen(f){ return document.hidden ? Promise.resolve(f()) : new Promise(function(ok){ if (due) due(true); var t = setTimeout(go, 160); due = go; function go(no){ if (due !== go) return; due = null; clearTimeout(t); ok(no === true ? null : f()); } requestAnimationFrame(function(){ setTimeout(go, 0); }); }); }
  function show(){
    if (TPArrange.on() || live()) return;      // the pieces are in somebody's hands
    var s = scene(), key = who + JSON.stringify(s), src = "assets/house/" + who + ((tab === "garage" && !furn() && !stick() || tab === "shells") && s.ride !== "car" ? "-on-" + s.ride : "") + ".webp";   // for a device without 3D
    TPHouseFrame.still(src); face(s.look);
    if (!H3 || key === shown || TPHouseShow.on()) return;      // the show has the room: afterwards everything is looked at again
    TPHouseShow.poseEnd(); shown = key; var h = H3; seen(function(){ return h === H3 && key === shown && !TPHouseShow.on() && !TPArrange.on() && !live() ? h.show(s) : null; }).then(function(r){ if (r === null) return; var no = furn() && !!pick.thing && !!H3 && H3.things.left.indexOf(pick.thing) >= 0; if (no !== tight){ tight = no; paint(); } else if (stick()) paint(); }); snap();
  }
  // ── v2.416.0: music for My house. One tune, played by this home's own band (music.js, "own-house") ──
  var heard = "";
  function music(){
    var on = !!who; if (on && !heard && TPSfx.wake) TPSfx.wake(function(){ TPMusic.apply(); });      // whoever pressed My house on the page before hears it at once, where the browser allows
    TPMusic.now(on ? { of: "house", scene: "calm", map: who, still: still } : null);
    RRG.musicTop(on);      // the same speaker as in the games, and it stays when the music is off (v2.428.0)
    if (heard !== who && TPSfx.preloadClips){ heard = who; setTimeout(function(){ if (heard === who) TPSfx.preloadClips(["pose", "col", "acc", "ride"].map(function(k){ return "hs-" + heard + "-" + k; }).concat("hs-grand")); }, 2500); }      // its short pieces, once the tune is on its way
  }
  var hushT = 0;
  function hush(on, ms){ clearTimeout(hushT); if (on && !TPSfx.enabled()) on = false; if (!on && ms){ hushT = setTimeout(function(){ hush(false); }, ms); return; } if (still !== on){ still = on; music(); } }
  window.__rrgPanelMusicName = function(){ return "♪ " + (musicPrefEnabled() ? TPMusic.title(TPMusic.track("house")) : RRG.t("sd.offInSettings")); };   // drawn again whenever a switch moves (RRG.soundPaint)
  window.__rrgPanelMusicHTML = function(){
    return '<div class="pp-music-row"><span class="track-sub">' + esc(window.__rrgPanelMusicName()) + "</span></div>" + '<a class="pp-action" href="settings.html?music=house">' + RRG.ic("music") + esc(RRG.t("sd.chooseMusic")) + "</a>";
  };
  window.__rrgPanelMusicApply = function(){ music(); };
  // No 3D here (v2.362.0): the wardrobe shows the face large, with what is being tried
  function face(look){
    var f = $("hsFace"), on = tab === "wardrobe" && $("hsView").classList.contains("no-3d"), list = on ? TPWear.large(who, look) : [], key = list.join();
    if (!on) f.classList.remove("on"); else if (f._ready === key) f.classList.add("on"); if (!on || f._key === key) return; f._key = key;
    Promise.all(list.map(function(s){ return new Promise(function(ok, no){ var i = new Image(); i.alt = ""; i.onload = function(){ ok(i); }; i.onerror = no; i.src = s; }); })).then(function(L){
      if (f._key !== key) return; f.textContent = ""; L.forEach(function(i){ f.appendChild(i); }); f._ready = key; if (tab === "wardrobe") f.classList.add("on");      // the room gives way only once the face is there
    }).catch(function(){ if (f._key === key) f._key = ""; });
  }
  // Home's door shows your own room: your character as dressed, with what it rides (kept on this device only)
  var snapT = 0;
  function snap(){
    clearTimeout(snapT);
    snapT = setTimeout(function(){
      if (!H3 || (tab !== "garage" && tab !== "shells") || furn() || stick() || pick.garage !== wornRide() || pick.paint !== paintOn(pick.garage) || document.hidden) return;
      var h = H3, as = VER + who + JSON.stringify(scene()); if (T.pictured(as)) return; Promise.resolve(h.picture()).then(function(d){ if (d && h === H3) T.picture(d, as); });
    }, 3600);
  }
  function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  var eye_ = window.TPLookRound && !/^#visit/.test(location.hash) ? TPLookRound({ view: $("hsView"), own: true, out: true, photo: function(){ var i = RRG.identity(); return { id: who, name: i.name, look: T.look(who), me: true, badges: TPGarage.badges() }; }, host: $("hsOver"), h3: function(){ return $("hsView").classList.contains("is-3d") && !TPHouseShow.on() ? H3 : null; }, size: function(f){ size(f); } }) : null;      // an eye above "Change character" (look-around.js)
  if (window.TPWayOut && !window.TPVisit) TPWayOut.button($("hsOver"));      // the way into the village (way-out.js)
  var WHOLE = { l: 0, t: 0, r: 0, b: 0 };
  function live(){ return !!(window.TPVisitLive && TPVisitLive.on()); }      // friends are in the garage just now (visit-live.js): nothing in it changes meanwhile
  function size(){ var v = $("hsView"), f = TPHouseFrame.set(); if (live()){ if (H3) H3.size(v.clientWidth, v.clientHeight); return; } if (eye_){ eye_.paint(); if (eye_.on()){ if (H3) H3.size(v.clientWidth, v.clientHeight, WHOLE); return; } } if (H3 && !TPHouseShow.on()) H3.size(v.clientWidth, v.clientHeight, TPGarage.start() || f); }      // from Home: as it was free there, until this page's own 3D has taken over
  // a finger on a thing in the room: it answers, and while furnishing the shelf goes to it
  function flat(){ return $("hsView").classList.contains("no-3d"); }
  function touched(k){
    if (/^stuck:/.test(k)){ k = k.slice(6); var same = stick() && shelf === "up" && stuck === k; tab = "garage"; part = "stickers"; shelf = "up"; stuck = same ? "" : k; asking = said = ""; was = null; roll(wornRide()); if (window.TPSfx) TPSfx.play("tap"); TPHouseFrame.fold(false); paint(); return; }
    if (window.TPSfx) TPSfx.play(TPThings.sound(k));
    if (furn() && pick.thing !== k){ pick.thing = k; asking = said = ""; paint(); }
  }
  function open(){
    if (opening === who || TPHouseShow.on() || live()) return; TPArrange.stop();
    opening = who; shown = "";
    if (H3){ H3.end(); H3 = null; var c = $("hsCanvas"), n = c.cloneNode(); c.replaceWith(n); }
    $("hsView").classList.remove("is-3d", "no-3d");
    var mine = who;
    TPGarage.solid(VER).then(function(m){ return m.open($("hsCanvas"), { id: mine, calm: calm(), lite: TPGarage.lite(), from: function(){ return TPGarage.brought(mine); }, badges: TPGarage.badges(), touched: touched, stuckTo: function(id, at){ if (K) K.place(id, who, at); if (window.TPSfx) TPSfx.play("shell"); }, looked: function(){ if (eye_) eye_.used(); } }); }).then(function(h){
      if (who !== mine){ h.end(); return; }
      H3 = h; size(); shown = JSON.stringify(who + JSON.stringify(scene())); var s = scene(); shown = who + JSON.stringify(s);
      return h.show(s).then(function(){ if (H3 !== h) return; size(); h.start(); snap(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ $("hsView").classList.add("is-3d"); TPGarage.came(size); size(); }); }); setTimeout(function(){ if (H3 === h) h.stage().things.soon().then(function(){ return H3 === h && TPHouseShow.ready(h); }).catch(function(){}); }, 1600);  if (/^#photo$/.test(location.hash) && eye_){ try { history.replaceState(history.state, "", location.pathname + location.search); } catch(e){} setTimeout(function(){ if (H3 === h && !live()) eye_.start(true); }, 700); } });      // soon(): the room measured, so that the first piece knows its place at once. #photo: from the album, straight to the camera
    }).catch(function(e){ if (e) console.warn("house", e); if (who === mine){ if (/^#photo$/.test(location.hash)){ try { history.replaceState(history.state, "", location.pathname + location.search); } catch(x){} RRG.toast(t("photoNo")); } $("hsView").classList.add("no-3d"); TPGarage.came(); TPHouseFrame.still($("hsBack").getAttribute("src") || ""); face(scene().look); if (furn()) paint(); } });   // no 3D here: the picture of the garage stays
  }
  // Ultra low picked, or taken back, while this page is open: the picture of the garage, or the 3D again
  var laid = !!(window.TPGL && TPGL.flat && TPGL.flat()); document.addEventListener("tp-gfx", function(){ if (!window.TPGL || !TPGL.flat || TPGL.flat() === laid) return; laid = !laid; if (!opening) return; opening = ""; if (eye_ && eye_.on()) eye_.stop(); open(); paint(); });
  if (window.ResizeObserver) new ResizeObserver(size).observe($("hsView")); TPHouseFrame.onChange(size);

  // ── The page ──
  function cards(list, on, pic, label, sub){
    return '<div class="hs-roll"><div class="hs-shelf' + (list.length < 4 ? " few" : list.length === 4 ? " four" : tab === "wardrobe" && list.length === 6 ? " six" : "") + '" role="listbox" aria-label="' + esc(t(tab)) + '">' + list.map(function(k){
      return '<button type="button" class="hs-card' + (k === on ? " on" : "") + '" role="option" aria-selected="' + (k === on) + '" data-hs-pick="' + k + '">' + pic(k) + "<b>" + esc(label(k)) + "</b><span>" + sub(k) + "</span></button>"; }).join("") + "</div></div>";
  }
  // The colours of the piece or the vehicle in the hand; a shell stands by those not yet bought
  function dots(list, on, called, has, colour, cost){
    return '<div class="hs-dots" role="listbox" aria-label="' + esc(t("colours")) + '">' + list.map(function(k){
      return '<button type="button" class="hs-dot' + (k === on ? " on" : "") + '" role="option" aria-selected="' + (k === on) + '" data-hs-col="' + k + '" aria-label="' + esc(called(k) + (has(k) ? "" : ", " + T.amount(cost))) + '" title="' + esc(called(k)) + '"><i style="background:' + colour(k) + '"></i>' + (has(k) ? "" : T.icon()) + "</button>"; }).join("") + "</div>";
  }
  function small(ride, coat){ return "assets/house/" + (coat === "own" ? who + "-" + ride : "paint/" + (ride === "car" ? who + "-" : "") + ride + "-" + coat) + ".webp"; }
  function placesHTML(on){
    return '<div class="tp-seg wide hs-places" role="tablist" aria-label="' + esc(t("where")) + '">' + ["skin"].concat(C.places(who)).map(function(pl){
      var side = pl === "ear" && NO_EARS[who], w = pl === "skin" ? C.skinOf(who, look()) : wornAt(pl);
      return '<button type="button" role="tab" aria-selected="' + (pl === on) + '" class="' + (pl === on ? "active" : "") + '" data-hs-place="' + pl + '" aria-label="' + esc(t(side ? "sideL" : pl) + (w ? ", " + t("onHere") : "")) + '">' + esc(t(side ? "side" : pl)) + (w ? '<i class="hs-wears"></i>' : "") + "</button>"; }).join("") + "</div>";
  }
  // The furnishings, by where they go: what stands on the floor, hangs on a wall, lies there, or hangs overhead
  var AREA = { seat: "floor", corner: "floor", table: "floor", wall: "wall", rug: "rugs", lamp: "over", door: "over" }, area = "floor";
  function areaOf(k){ return C.keepOf(k) ? "keeps" : AREA[C.THINGS[k][0]]; }
  function areasHTML(have){
    return '<div class="tp-seg wide hs-places hs-areas" role="tablist" aria-label="' + esc(t("where")) + '">' + ["floor", "wall", "rugs", "over", "keeps"].map(function(a){
      var w = Object.keys(have).some(function(k){ return areaOf(k) === a; });
      return '<button type="button" role="tab" aria-selected="' + (a === area) + '" class="' + (a === area ? "active" : "") + '" data-hs-area="' + a + '" aria-label="' + esc(t(a) + (w ? ", " + t("stands") : "")) + '">' + esc(t(a)) + (w ? '<i class="hs-wears"></i>' : "") + "</button>"; }).join("") + "</div>";
  }
  function costHTML(n){ return T.icon() + T.fmt(n); }
  function bodyHTML(){
    if (TPArrange.on()) return TPArrange.html();
    if (tab === "shells") return '<div class="hs-roll"><div class="hs-day" data-shells-day></div><h2 class="hs-how">' + esc(t("howT")) + "</h2>" + T.howHTML() + "</div>";
    if (tab === "badges") return RRG.user ? '<div class="hs-roll"><div id="hsBadges"></div></div>' : '<p class="hs-line">' + esc(t("guestB")) + '</p><div class="hs-go"><button type="button" class="primary" data-hs="signin">' + RRG.label("panel.signin") + "</button></div>";
    if (tab === "garage") return '<div class="tp-seg wide hs-part" role="tablist" aria-label="' + esc(t("garage")) + '">' + ["rides", "things"].concat(K ? ["stickers"] : []).map(function(k){ return '<button type="button" role="tab" aria-selected="' + (k === part) + '" class="' + (k === part ? "active" : "") + '" data-hs-part="' + k + '">' + esc(t(k)) + (k === "stickers" && K.news().length ? '<i class="hs-wears"></i>' : "") + "</button>"; }).join("") + "</div>" + (stick() ? stickersHTML() : furn() ? thingsHTML() : shopHTML()) + homeHTML();
    return shopHTML();
  }
  // the garage behind Home is switched on here, where their garage is, and in Settings (home-room.js; the owner, 28 Dec 2026: not on Home itself)
  function homeHTML(){ return '<label class="switch-row hs-home"><span>' + esc(RRG.t("home.roomOn")) + '</span><input type="checkbox" data-hs-home></label>'; }
  function homeOn(){ var c = document.querySelector("[data-hs-home]"); if (c) c.checked = rrgPrefGet("homeRoom", false) === true; }
  document.addEventListener("change", function(e){ if (e.target.hasAttribute && e.target.hasAttribute("data-hs-home")) rrgPrefSet("homeRoom", e.target.checked); });
  rrgWatchPref("homeRoom", function(x){ rrgPrefAdopt("homeRoom", x); homeOn(); });
  function goHTML(it, cost, label){      // what the button at the foot says for something not yet owned: enough shells, a guest, the second press
    var have = T.have(), h = "", go;
    if (have < cost){
      h = '<div class="hs-bar"><i style="width:' + Math.round(1000 * have / cost) / 10 + '%"></i></div><p>' + esc(t("need", { a: T.fmt(have), b: T.fmt(cost) })) + "</p>";
      go = '<button type="button" class="primary" data-hs="how">' + esc(t("how")) + "</button>";
    }
    else if (T.guest()){ h = "<p>" + esc(t("guestP")) + "</p>"; go = '<button type="button" class="primary" data-hs="signin">' + esc(t("guest")) + "</button>"; }
    else if (asking === it) go = '<p class="hs-ask"><b>' + esc(t("ask", { n: T.fmt(cost) })) + "</b> " + esc(t("left", { n: T.fmt(have - cost) })) + "</p>" + '<button type="button" data-hs="no">' + esc(t("no")) + '</button><button type="button" class="primary" data-hs="yes">' + T.icon() + esc(t("yes", { n: T.fmt(cost) })) + "</button>";
    else go = '<button type="button" class="primary" data-hs="get">' + T.icon() + esc(label) + "</button>";
    return [h, go];
  }
  function thingsHTML(){
    var k = pick.thing, it = item(), have = {}, owned = k && T.owned(it), L = T.room(who), full = L.length >= C.MOST, can = !!H3 && !flat() && L.length > 0, cost = C.price(it), go = ["", ""], stands, arr = function(main){ return can ? '<button type="button"' + (main ? ' class="primary"' : "") + ' data-hs="arrange">' + RRG.ic("hand") + esc(t("arrange")) + "</button>" : ""; };
    L.forEach(function(e){ have[e[0]] = 1; }); stands = k && have[k]; if (k) area = areaOf(k);
    var h = areasHTML(have) + cards(Object.keys(C.THINGS).filter(function(x){ return areaOf(x) === area; }), k, function(x){ return '<img src="assets/house/things/' + x + '.webp?v=4" alt="" width="130" height="95">'; }, function(x){ return l(THING[x]); }, function(x){ return have[x] ? esc(t("stands")) : T.owned("h-" + x) ? esc(t("yours")) : C.keepOf(x) ? esc(t("keepQ")) : costHTML(C.price("h-" + x)); });
    if (k){
      if (!owned && C.keepOf(k)) go[0] = '<p class="hs-gift">' + esc(t("keepP", { place: l(C.KEEPS[C.keepOf(k)]) })) + "</p>";      // looked at, never bought
      else if (!owned) go = goHTML(it, cost, t("get", { n: T.fmt(cost) }));
      else go[1] = stands ? '<button type="button" data-hs="off">' + esc(t("away")) + "</button>" + (arr(true) || '<p class="hs-now">' + RRG.ic("check") + esc(t("stands")) + "</p>") : full || tight ? arr(true) : '<button type="button" class="primary" data-hs="use">' + esc(t("put")) + "</button>";
    }
    else go[1] = arr(true);
    return h + '<div class="hs-foot"><div class="hs-info" aria-live="polite"><h2>' + esc(k ? l(THING[k]) : t("look")) + "</h2>" + (asking !== it || !it ? "<p>" + esc(k ? THING[k][ko() ? 3 : 2] : t(flat() ? "lookF" : "lookP")) + "</p>" : "") + go[0] + "</div>" + (go[1] ? '<div class="hs-go">' + go[1] + "</div>" : "") + "</div>" + '<p class="hs-said" role="status">' + esc(said) + "</p>" + (area === "keeps" && !said && !(k && owned) ? '<p class="hs-note">' + esc(t("keepN", { n: Object.keys(C.KEEPS).filter(function(p){ return T.owned("h-keep" + p); }).length, m: Object.keys(C.KEEPS).length })) + "</p>" : k && !said ? '<p class="hs-note">' + esc(t(!stands && full ? "full" : !stands && tight ? "tight" : "thingP", { n: C.MOST })) + "</p>" : "");
  }
  /* What friends left (stickers.js): on the wall or in the stash. Who gave it and when is said once it is in the hand */
  function tenHTML(){ var M = K.met(); return M && M.length ? '<p class="hs-ten"><b>' + esc(t("stTen", { n: M.length, m: K.WHO.length })) + '</b><span aria-hidden="true">' + K.WHO.map(function(w){ return '<img src="' + avatarSrc({ avatarId: w }) + '" alt="" width="26" height="26"' + (M.indexOf(w) < 0 ? ' class="not"' : "") + ">"; }).join("") + "</span></p>" : ""; }      // on the way to "Every good gift!"
  function stickersHTML(){
    if (!RRG.user) return '<div class="hs-foot"><div class="hs-info"><h2>' + esc(t("stT")) + "</h2><p>" + esc(t("stGuest")) + '</p></div><div class="hs-go"><button type="button" class="primary" data-hs="signin">' + RRG.label("panel.signin") + "</button></div></div>";
    var up = K.wall(), box = K.stash(), L = shelf === "up" ? up : box, on = L.filter(function(e){ return e.id === stuck; })[0], h, go = "", undo = was ? '<button type="button" data-hs="st-undo">' + RRG.ic("undo") + esc(t("undo")) + "</button>" : "";
    if (!on) stuck = "";
    h = '<div class="tp-seg wide hs-places" role="tablist" aria-label="' + esc(t("stT")) + '">' + [["up", up], ["in", box]].map(function(p){ var nw = p[1].some(function(e){ return e.w; }); return '<button type="button" role="tab" aria-selected="' + (p[0] === shelf) + '" class="' + (p[0] === shelf ? "active" : "") + '" data-hs-shelf="' + p[0] + '">' + esc(t(p[0] === "up" ? "stUp" : "stIn")) + (p[1].length ? " " + p[1].length : "") + (nw ? '<i class="hs-wears"></i>' : "") + "</button>"; }).join("") + "</div>";
    if (L.length) h += '<div class="hs-roll"><div class="hs-shelf hs-stk' + (L.length < 4 ? " few" : L.length === 4 ? " four" : "") + '" role="listbox" aria-label="' + esc(t(shelf === "up" ? "stUp" : "stIn")) + '">' + L.map(function(e){ return '<button type="button" class="hs-card' + (e.id === stuck ? " on" : "") + '" role="option" aria-selected="' + (e.id === stuck) + '" data-hs-stick="' + esc(e.id) + '" aria-label="' + esc(K.name(e.k) + ", " + (e.n ? t("stFrom", { name: e.n }) : t("stSome")) + ", " + K.when(e.t)) + '">' + K.html(e.k) + "<b>" + esc(e.n || t("stSome")) + "</b><span>" + (e.w ? esc(t("stNew")) : esc(K.when(e.t))) + "</span></button>"; }).join("") + "</div></div>";
    var left = H3 && H3.stuck && !flat() ? H3.stuck.left : [];
    if (on){
      h += '<div class="hs-foot"><div class="hs-info" aria-live="polite"><h2>' + esc(on.n ? t("stFrom", { name: on.n }) : t("stSome")) + "</h2><p>" + esc(K.when(on.t, true)) + "</p>" + (K.isVerse(on.k) ? '<p class="hs-verse"><b>' + esc(K.ref(on.k)) + "</b> " + esc(K.text(on.k)) + "</p>" : "") + "</div>";
      go = shelf === "up" ? '<button type="button" data-hs="st-bin">' + esc(t("stBin")) + "</button>" + (H3 && !flat() && left.indexOf(on.id) < 0 ? '<button type="button" data-hs="st-move">' + RRG.ic("hand") + esc(t("stMove")) + "</button>" : "") + '<button type="button" class="primary" data-hs="st-down">' + esc(t("stDown")) + "</button>"
        : '<button type="button" data-hs="st-bin">' + esc(t("stBin")) + "</button>" + (up.length < K.MOST ? '<button type="button" class="primary" data-hs="st-up">' + esc(t("stPut")) + "</button>" : "");
    }
    else {
      h += '<div class="hs-foot"><div class="hs-info" aria-live="polite"><h2>' + esc(t(L.length ? "stT" : shelf === "up" ? "stNone" : "stEmpty")) + "</h2><p>" + esc(t(L.length ? shelf === "up" ? flat() ? "stPF" : "stP" : "stInP" : shelf === "up" ? "stNoneP" : "stEmptyP")) + "</p>" + tenHTML() + "</div>";
      go = undo || (!L.length && shelf === "up" && Object.keys(RRG.friends || {}).length ? '<button type="button" class="primary" data-hs="st-friends">' + esc(t("stFriends")) + "</button>" : "");
    }
    return h + (go ? '<div class="hs-go">' + go + "</div>" : "") + "</div>" + '<p class="hs-said" role="status">' + esc(said) + "</p>" + (on && !said ? shelf === "in" && up.length >= K.MOST ? '<p class="hs-note">' + esc(t("stFull", { n: K.MOST })) + "</p>" : shelf === "up" && left.indexOf(on.id) >= 0 ? '<p class="hs-note">' + esc(t("stTight")) + "</p>" : "" : "");
  }
  // without 3D they lie on the picture of the garage
  function stuckFlat(){ var o = $("hsStuck"), L = K && !stick() || K && shelf === "up" ? K.wall() : [], h = L.map(function(e){ return '<span class="' + (e.id === stuck ? "on" : "") + '">' + K.html(e.k) + "</span>"; }).join(""); if (o && o._h !== h){ o._h = h; o.innerHTML = h; } }
  function stickers(a){
    var id = stuck, one = K.one(id); if (a === "st-friends"){ rrgGo("friends.html", true); return; }
    if (a === "st-undo"){ var w = was; was = null; if (!w) return; said = t("stBack"); shelf = w.had.s; K.back(w.id, w.had).then(function(ok){ if (!ok){ said = t("failS"); paint(); } }); if (window.TPSfx) TPSfx.play("reveal"); paint(); return; }
    if (!one) return; var had = JSON.parse(JSON.stringify(one)); delete had.id; delete had.w;
    if (a === "st-move"){ var at = H3 && H3.stuck ? H3.stuck.next(id) : ""; if (at){ K.place(id, who, at); if (window.TPSfx) TPSfx.play("shell"); } return; }
    if (a === "st-up"){ said = t("stOn"); shelf = "up"; was = null; } else { was = { id: id, had: had }; said = t(a === "st-bin" ? "stGone" : "stKept"); stuck = ""; }
    if (window.TPSfx) TPSfx.play(a === "st-up" ? "reveal" : a === "st-bin" ? "toggleOff" : "shell");
    (a === "st-up" ? K.up(id) : a === "st-bin" ? K.bin(id) : K.down(id)).then(function(ok){ if (!ok){ said = t("failS"); paint(); } }); paint();
  }
  function shopHTML(){
    var g = tab === "garage", on = pick[tab], it = item(), owned = !it || T.owned(it), no = !g && !!none(on), sk = !g && !!skinIn(on), worn = g ? on === wornRide() && pick.paint === paintOn(on) : no ? !wornAt(none(on)) : sk ? wornAt("skin") === on : pick.col === wornCol(on), cost = C.price(it), h;
    h = g ? cards(RIDES, on, function(k){ return '<img src="' + small(k, k === on ? pick.paint : paintOn(k)) + '" alt="" width="130" height="95">'; }, function(k){ return t(k); }, function(k){ return k === wornRide() ? esc(t("on")) : k === "car" || T.owned("v-" + k) ? esc(t("yours")) : costHTML(C.price("v-" + k)); })
          : placesHTML(spotOf(on)) + cards(inPlace(spotOf(on)), on, function(k){ return '<img class="round" src="' + avatarSrc({ avatarId: who, look: tried(k, k === on ? pick.col : lastCol(k)) }) + '" alt="" width="74" height="74">'; },
              pieceName, function(k){ return skinIn(k) ? wornAt("skin") === k ? esc(t("skinOn")) : mineP(k) ? esc(t("yours")) : costHTML(C.price(skinItem(k))) : none(k) ? esc(t(wornAt(none(k)) ? "noneF" : "noneOn")) : wornCol(k) ? esc(t("onWear")) : mineP(k) ? esc(t("yours")) : costHTML(C.price("a-" + who + "-" + k)); });
    var lv = g && C.RIDES[on] ? C.RIDES[on].level : "";
    h += '<div class="hs-info" aria-live="polite"><h2>' + esc(g ? t(on) : pieceName(on)) + (!g && pick.col !== "own" ? " <small>" + esc(l(COLOUR[pick.col])) + "</small>" : g && pick.paint !== "own" ? " <small>" + esc(l(COAT[pick.paint])) + "</small>" : "") + (lv ? ' <span class="hs-tag ' + lv + '">' + esc(t(lv)) + "</span>" : "") + "</h2>";
    if (g) h += dots(["own"].concat(Object.keys(C.PAINTS)), pick.paint, function(k){ return l(COAT[k]); }, function(k){ return k === "own" || T.owned("p-" + on + "-" + k); }, function(k){ return k !== "own" ? C.PAINTS[k][0] : on === "car" && who === "magpie" ? "#2b2f36" : USUAL[who]; }, C.price("p-car-mint"));
    else if (!no && !sk && !worldly(on)) h += dots(["own"].concat(C.COLS[who]), pick.col, function(k){ return l(COLOUR[k]); }, function(k){ return k === "own" || T.owned("c-" + who + "-" + k); }, function(k){ return k !== "own" ? DYE[k] : on === "own" ? OWN.own[who] : OWN[on]; }, 40);
    if (asking !== it || !it) h += "<p>" + esc(g ? t(on + "P", { who: name() }) : no ? t("noneP", { who: name() }) : sk ? TPGoods.line(skinItem(on)) || t("skinP", { who: name() }) : on === "own" ? t("ownP") : said4(on)[ko() ? 3 : 2]) + "</p>";
    var go = "";
    if (owned) go = worn ? '<p class="hs-now">' + RRG.ic("check") + esc(t(g ? "on" : no ? "noneNow" : sk ? "skinNow" : "onWear")) + "</p>" + (!g && !no && !sk ? '<button type="button" data-hs="off">' + esc(t("offT")) + "</button>" : "") : '<button type="button" class="primary" data-hs="use">' + esc(t(no ? "offT" : sk ? "skinGo" : !g ? "wear" : on === wornRide() ? "usePaint" : "ride")) + "</button>";
    else { var gh = goHTML(it, cost, t(/^[cps]-/.test(it) ? "getCol" : g ? "get" : "getFor", { n: T.fmt(cost), who: name() })); h += gh[0]; go = gh[1]; }
    return h + '</div><div class="hs-go">' + go + '</div><p class="hs-said" role="status">' + esc(said) + '</p>' + (it && !owned && !said ? '<p class="hs-note">' + esc(t(sk ? "skinN" : !g ? "wearP" : !/^p-/.test(it) ? "allP" : on === "car" ? "carPaintP" : "paintP", { who: name() })) + "</p>" : "");
  }
  function paint(){
    if (!RRG.identity() && !rrgCachedIdentity()) return;
    if (avatar() !== who){ TPArrange.stop(); who = avatar(); pick = { garage: "", wardrobe: "", col: "", paint: "", thing: "" }; asking = ""; }
    if (K && /^#stickers$/.test(location.hash)){ tab = "garage"; part = "stickers"; history.replaceState(history.state, "", location.pathname + location.search); } if (/^#things$/.test(location.hash)){ tab = "garage"; part = "things"; history.replaceState(history.state, "", location.pathname + location.search); } /* the home stall at Village Square */ if (!tab) tab = /^#(garage|wardrobe|badges|shells)$/.test(location.hash) ? location.hash.slice(1) : "garage";
    if (!pick.garage || pick.garage === rode && rode !== wornRide()) roll(wornRide());      // the account came later than the page: what they really ride
    var wish = /^#thing-([a-z]+)$/.exec(location.hash); if (wish){ if (C.THINGS[wish[1]]){ tab = "garage"; part = "things"; pick.thing = wish[1]; } history.replaceState(history.state, "", location.pathname + location.search); }      // seen at a friend's
    if (!pick.wardrobe) hold(top());
    $("houseLoading").classList.add("hidden"); $("houseWrap").classList.remove("hidden");
    $("hsName").textContent = l(HOME[who]);
    var held = $("hsHeld"), hold_ = tab === "garage" && furn() && pick.thing ? "assets/house/things/" + pick.thing + ".webp?v=4" : ""; if (held._k !== hold_){ held._k = hold_; if (hold_) held.src = hold_; held.classList.toggle("on", !!hold_); }      // without 3D the thing they tapped lies on the picture of the garage
    $("hsView").setAttribute("role", "img"); $("hsView").setAttribute("aria-label", l(HOME[who]) + ". " + t("try3"));
    var n = T.icon() + "<b>" + T.fmt(T.have()) + "</b>", hv = $("hsHave");
    if (hv._h !== n){ var had = hv._k ? hv._n : undefined; hv._h = n; hv._n = T.have(); hv.innerHTML = n; if (had !== undefined) T.count(hv.lastChild, had, hv._n); hv.setAttribute("aria-label", t("have", { n: T.fmt(T.have()) })); } hv._k = T.known();
    var pb = $("hsPose"), pt = RRG.ic("star") + "<span>" + esc(t("pose")) + '</span><span class="hs-short">' + esc(t("poseS")) + "</span>"; if (pb._h !== pt){ pb._h = pt; pb.innerHTML = pt; pb.setAttribute("aria-label", t("pose")); } pb.classList.toggle("hidden", stick() && !flat());      // the eye is on the wall, and whoever would pose has stepped aside
    var cb = $("hsChange"), ct = RRG.ic("users") + "<span>" + esc(t("change")) + "</span>"; if (cb._h !== ct){ cb._h = ct; cb.innerHTML = ct; }
    var tabs = ["garage", "wardrobe", "badges", "shells"].map(function(k){ return '<button type="button" role="tab" aria-selected="' + (k === tab) + '" class="' + (k === tab ? "active" : "") + '" data-hs-tab="' + k + '">' + esc(t(k)) + "</button>"; }).join("");
    if ($("hsTabs")._h !== tabs){ $("hsTabs")._h = tabs; $("hsTabs").innerHTML = tabs; }
    var html = bodyHTML(), b = $("hsBody"), f = document.activeElement, keep = f && b.contains(f) ? f.getAttribute("data-hs-pick") || f.getAttribute("data-hs-stick") || f.getAttribute("data-hs-shelf") || f.getAttribute("data-arr-pick") || f.getAttribute("data-arr") || f.getAttribute("data-hs-place") || f.getAttribute("data-hs-col") || f.getAttribute("data-hs") || f.getAttribute("data-sh-act") || (f.hasAttribute("data-hs-home") ? "home" : "") : "";
    if (painted !== html){
      var sh = b.querySelector(".hs-shelf"), at = sh && sh._tab === tab + (tab === "wardrobe" ? spotOf(pick.wardrobe) : furn() ? area : stick() ? shelf : "") ? sh.scrollLeft : null, list = b.querySelector(".hs-roll"), down = list && b._of === tab + part + area + shelf + TPArrange.on() ? [list.scrollTop, b.scrollTop] : [0, 0]; b._of = tab + part + area + shelf + TPArrange.on();
      painted = html; var kept = TPHouseFrame.lay(b, html); if (tab === "shells") T.repaint(); sh = b.querySelector(".hs-shelf");
      if (sh){ sh._tab = tab + (tab === "wardrobe" ? spotOf(pick.wardrobe) : furn() ? area : stick() ? shelf : ""); if (window.TPRow) TPRow.mind(sh, { on: ".on", all: 84, min: 92 }); var c = sh.querySelector(".on"); var mid = c ? c.offsetLeft - sh.clientWidth / 2 + c.offsetWidth / 2 : 0;
        var of_ = sh._tab + part + (c ? c.getAttribute("data-hs-pick") || c.getAttribute("data-hs-stick") : ""), other = b._on !== of_; b._on = of_;      // painted again for another reason: the row stays where it was pushed
        if (!kept){ sh.scrollLeft = at != null ? at : mid; if (at != null && other) sh.scrollTo({ left: mid, behavior: calm() ? "auto" : "smooth" }); } }      // the same tiles: row.js brings the chosen one in if it was cut off, and else the row stands still for the next press
      if ((list = b.querySelector(".hs-roll"))){ if (!kept){ list.scrollTop = down[0]; b.scrollTop = down[1]; } var on = list.querySelector(".hs-card.on"); if (on && list.scrollHeight > list.clientHeight + 4){ var y = on.offsetTop, far = y + on.offsetHeight - list.clientHeight; if (list.scrollTop > y || list.scrollTop < far) list.scrollTo({ top: Math.max(0, y - (list.clientHeight - on.offsetHeight) / 2), behavior: calm() || !down[0] ? "auto" : "smooth" }); } }
      if (keep === "home") b.querySelector("[data-hs-home]") && b.querySelector("[data-hs-home]").focus({ preventScroll: true }); else if (keep){ var n2 = b.querySelector('[data-hs-pick="' + keep + '"], [data-hs-stick="' + keep + '"], [data-hs-shelf="' + keep + '"], [data-arr-pick="' + keep + '"], [data-arr="' + keep + '"]') || b.querySelector('[data-hs-place="' + keep + '"]') || b.querySelector('[data-hs-col="' + keep + '"]') || b.querySelector('[data-hs="' + keep + '"]') || b.querySelector('[data-sh-act="' + keep + '"]') || b.querySelector(".hs-go button:not(:disabled)"); if (n2) n2.focus({ preventScroll: true }); }
    }
    homeOn(); waits();
    if (tab === "badges" && $("hsBadges")){ var a = RRG.achievementsHTML(RRG.achievements); if ($("hsBadges")._h !== a){ $("hsBadges")._h = a; $("hsBadges").innerHTML = a; if (RRG.enhanceAchievements) RRG.enhanceAchievements($("hsBadges")); } }
    if (stick() && stuck && RRG.user) K.seen(stuck); if (K) stuckFlat();
    show(); open(); music();
  }

  /* What the account has to answer first: the button says that it is on its way, and after a while the line below says why it takes so long.
     Without it a press on a slow line looked like none (the owner, 29 Dec 2026: "not able to press buttons") */
  var wait = null;
  function waits(){ var b = wait && wait.p.still() && document.querySelector('#hsBody [data-hs="' + wait.a + '"]'); if (b){ b.classList.add("waits"); b.setAttribute("aria-busy", "true"); } }
  function ask(a, p, line){
    var w = wait = { a: a, p: p }; waits(); w.t = setTimeout(function(){ if (wait !== w) return; w.slow = true; if (p.still()){ said = t("slow"); paint(); } }, 3500);
    return line.then(function(r){ clearTimeout(w.t); if (wait === w) wait = null; if (w.slow && said === t("slow")) said = ""; return r; });
  }
  // What was in the hand when the button was pressed. The answer may come a moment later, when the finger is on something else already.
  function press(){
    var p = { tab: tab, who: who, ride: pick.garage, piece: pick.wardrobe, col: pick.col, paint: pick.paint, thing: furn() ? pick.thing : "", spot: furn() && pick.thing ? spot(pick.thing) : [], item: item(), key: hand() };
    var put = function(h, w){ h.worn = h.worn || {}; if (Object.keys(w).length) h.worn[p.who] = w; else delete h.worn[p.who]; };
    p.on = function(h){
      if (p.thing){ C.putIn(h, p.who, p.thing, p.spot); return; }
      if (p.tab === "garage"){
        if (p.ride === "car") delete h.ride; else h.ride = p.ride;
        h.paint = h.paint || {}; if (p.paint === "own") delete h.paint[p.ride]; else if ((h.owned || {})["p-" + p.ride + "-" + p.paint]) h.paint[p.ride] = p.paint;
        if (!Object.keys(h.paint).length) delete h.paint;
      }
      else if (skinIn(p.piece)) put(h, C.recolour((h.worn || {})[p.who], p.who, skinIn(p.piece)));
      else if (none(p.piece)) put(h, C.clearOf((h.worn || {})[p.who], p.who, none(p.piece)));
      else put(h, C.dress((h.worn || {})[p.who], p.who, p.piece, p.col === "own" || !(h.owned || {})["c-" + p.who + "-" + p.col] ? "" : p.col));
    };
    p.off = function(h){ if (p.thing){ C.takeOut(h, p.who, p.thing); return; } put(h, C.undress((h.worn || {})[p.who], p.who, p.piece)); };
    p.still = function(){ return hand() === p.key; };
    return p;
  }
  function hand(){ return [tab, who, pick.garage, pick.wardrobe, pick.col, pick.paint, part, pick.thing].join("|"); }
  function failed(p){
    if (p.item && T.owned(p.item)){ if (p.still()) asking = ""; paint(); return; }      // pressed twice on a slow line: the first press got it
    if (p.still()) asking = ""; said = t("fail"); paint();
  }
  function done(got, p){
    if (p.still()){ asking = ""; said = got ? t("got") : ""; }
    if (window.TPSfx && !got) TPSfx.play("toggleOn");
    if (window.TPLook) TPLook.sync();
    paint(); snap(); if (got) showOff(p);
  }
  // v2.416.0: it is theirs now, so it gets its moment (house-show.js). The account has it already; the show can be left, missed or closed.
  function showOff(p){
    var coat = p.item.charAt(0) === "p", kind = p.thing ? "thing" : coat || p.item.charAt(0) === "v" ? "ride" : /^[cs]/.test(p.item) ? "col" : "acc", here = p.who === who && !!H3, L = T.look(p.who), sk = p.item.charAt(0) === "s", dye = sk ? HUE[skinIn(p.piece)] : kind === "col" ? DYE[p.item.split("-")[2]] : "", accs = Object.keys(L.acc || {}), at = accs.indexOf(kind === "acc" ? p.item : "a-" + p.who + "-" + p.piece), lv = kind === "ride" && !coat ? C.RIDES[p.ride].level : "";
    var after = function(){ size(); shown = "-"; paint(); var v = $("hsView"); v.classList.remove("hs-hooray"); void v.offsetWidth; v.classList.add("hs-hooray"); var f = document.querySelector('.hs-side [aria-selected="true"]'); if (f) f.focus({ preventScroll: true }); };
    if (here){ var on = kind === "ride" ? p.ride : wornRide(), s = p.thing ? scene() : TPGarage.scene(who, { ride: on, look: L, close: kind !== "ride" }), k = who + JSON.stringify(s); if (k !== shown){ shown = k; H3.show(s); } }
    hush(true); if (due) due();      // what paint() has just asked for, before the show takes the room
    TPHouseShow.play({ who: p.who, kind: kind, say: t("got"), name: p.thing ? l(THING[p.thing]) : coat ? t(p.ride) + ", " + l(COAT[p.paint]) : kind === "ride" ? t(p.ride) : kind === "col" && !sk ? l(COLOUR[p.col]) : pieceName(p.piece), tag: lv ? [lv, t(lv)] : null, dye: dye, big: lv === "epic" ? 3 : lv === "wow" ? 2 : 1, go: t("on2"), h3: here ? H3 : null, canvas: $("hsCanvas"),
      piece: at >= 0 ? { i: at } : null, place: p.thing ? placeOf(p.thing) : "", thing: p.thing, still: p.thing ? ["assets/house/things/" + p.thing + ".webp?v=4"] : coat ? [small(p.ride, p.paint)] : kind === "ride" ? ["assets/house/" + p.who + "-on-" + p.ride + ".webp"] : TPWear.large(p.who, L), done: function(ms){ hush(false, ms); after(); } });
  }
  /* Every piece where they want it (arrange.js): the shop steps aside for as long as it lasts */
  function arrange(){
    if (!H3 || TPArrange.on()) return; var mine = who, h3 = H3; TPHouseShow.poseEnd(); asking = said = ""; pick.thing = ""; TPHouseFrame.fold(false);
    var sc = function(list){ var s = TPGarage.scene(mine, { home: list, at: "" }); s.arrange = true; return s; };
    TPArrange.start({ h3: h3, who: mine, list: T.room(mine), names: THING, owned: function(k){ return T.owned("h-" + k); }, pic: function(k){ return "assets/house/things/" + k + ".webp?v=4"; }, paint: paint, show: function(list){ return h3.show(sc(list)); },
      save: function(list, then){ T.wear(function(h){ C.setRoom(h, mine, list); }).then(function(r){ if (r && window.TPLook) TPLook.sync(); then(!!r); }, function(){ then(false); }); },
      done: function(){ shown = "-"; paint(); snap(); var b = document.querySelector('[data-hs="arrange"]'); if (b) b.focus({ preventScroll: true }); } });
    paint(); if (window.TPSfx) TPSfx.play("toggleOn"); var g = document.querySelector('[data-arr="ok"]'); if (g) g.focus({ preventScroll: true });
  }
  document.addEventListener("click", function(ev){
    var q = function(s){ return ev.target.closest && ev.target.closest(s); }, b;
    if ((b = q("[data-hs-tab]"))){ tab = b.getAttribute("data-hs-tab"); asking = said = stuck = ""; was = null; roll(wornRide()); hold(top()); paint(); return; }
    if ((b = q("[data-hs-part]"))){ part = b.getAttribute("data-hs-part"); asking = said = ""; pick.thing = stuck = ""; was = null; roll(wornRide()); paint(); return; }
    if ((b = q("[data-hs-shelf]"))){ var sf = b.getAttribute("data-hs-shelf"); if (sf !== shelf){ shelf = sf; stuck = said = ""; was = null; paint(); } return; }
    if ((b = q("[data-hs-stick]"))){ var sk = b.getAttribute("data-hs-stick"); stuck = stuck === sk ? "" : sk; said = ""; was = null; paint(); return; }
    if ((b = q("[data-hs-area]"))){ var to = b.getAttribute("data-hs-area"); if (to !== area){ area = to; asking = said = ""; pick.thing = ""; paint(); } return; }
    if ((b = q("[data-hs-place]"))){ var pl = b.getAttribute("data-hs-place"); if (pl !== spotOf(pick.wardrobe)){ hold(here(pl)); asking = said = ""; paint(); } return; }
    if ((b = q("[data-hs-col]"))){ pick[tab === "garage" ? "paint" : "col"] = b.getAttribute("data-hs-col"); asking = said = ""; paint(); return; }
    if ((b = q("[data-hs-pick]"))){
      var k = b.getAttribute("data-hs-pick"), other = pick[tab] !== k;
      if (furn()){ pick.thing = pick.thing === k ? "" : k; asking = said = ""; paint(); return; }
      if (tab === "garage"){ if (other) roll(k); } else if (other) hold(k); asking = said = ""; paint();
      if (tab === "garage" && other && window.TPSfx) TPSfx.play("ride" + k.charAt(0).toUpperCase() + k.slice(1));   // heard as well as seen, before anything is spent
      return;
    }
    if (!(b = q("[data-hs]")) || b.disabled || b.classList.contains("waits")) return;
    var a = b.getAttribute("data-hs"), it = item();
    if (a === "pose"){ hush(true); TPHouseShow.pose({ who: who, h3: H3 && $("hsView").classList.contains("is-3d") ? H3 : null, view: $("hsView"), done: function(){ hush(false); } }); }
    else if (/^st-/.test(a)) stickers(a);
    else if (a === "change") TPCharacter.open({ from: b, scene: function(id){ return { src: "assets/house/" + id + ".webp", line: comes(id) }; }, onDone: function(){ asking = said = ""; if (who) paint(); } });
    else if (a === "how"){ tab = "shells"; asking = said = ""; paint(); var hw = document.querySelector("#hsBody .hs-how"); if (hw) hw.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); }
    else if (a === "signin") RRG.goSignIn();
    else if (a === "arrange") arrange();
    else if (a === "get"){ asking = it; said = ""; paint(); }
    else if (a === "no"){ asking = ""; paint(); }
    else if (a === "off") { let p = press(); p.item = ""; ask(a, p, T.wear(p.off)).then(function(r){ if (!r) return failed(p); if (p.still()){ if (p.thing) pick.thing = ""; else hold(here(spotOf(p.piece))); p.key = hand(); } done(false, p); }); }
    else if (a === "use") { let p = press(); p.item = ""; ask(a, p, T.wear(p.on)).then(function(r){ if (r) done(false, p); else failed(p); }); }
    else if (a === "yes"){
      if (asking !== it) return; let p = press();
      ask(a, p, T.buy(it, p.on)).then(function(r){ if (r) done(true, p); else failed(p); });
    }
  });

  function guard(){
    if (!RRG.ready || routed) return !routed;
    if (RRG.user ? RRG.profileComplete() : guestComplete()){ try { sessionStorage.removeItem("rrgNoAutoHome"); } catch(e){} return true; }
    routed = true; try { sessionStorage.setItem("rrgNoAutoHome", "1"); } catch(e){} rrgGo("index.html"); return false;
  }
  function all(){ renderShell(); if (guard()) paint(); }
  T.onChange(function(){ if (who) paint(); }); if (K) K.onChange(function(){ if (who) paint(); });
  document.addEventListener("tp-lang-change", function(){ RRG.applyI18n(document); painted = ""; paint(); });
  renderShell(); RRG.applyI18n(document);
  if (rrgCachedIdentity() || guestComplete()) paint();
  RRG.init(); RRG.onChange(all);
  // friends come over (door.js, visit-live.js)
  if (window.TPVisitLive && !window.TPVisit) (function(){
    var on = false, b = document.createElement("button"); b.type = "button"; b.className = "hs-pill hs-guests"; b.id = "hsGuests"; b.hidden = true; b.setAttribute("data-hs", "guests"); $("hsOver").appendChild(b);
    function name(){ var h = RRG.ic("userplus") + "<span>" + escapeHTML(RRG.t("house.guests")) + "</span>"; if (b._h !== h){ b._h = h; b.innerHTML = h; b.setAttribute("aria-label", RRG.t("house.guests")); if (window.TPHint) b.setAttribute("data-hint", "house.guests"); } b.hidden = !(TPDoor.ON && RRG.user && Object.keys(RRG.friends || {}).length); }
    function go(){ name(); if (on || !RRG.ready || !RRG.user || !who) return; on = true;
      TPVisitLive.page({ own: true, owner: RRG.user.uid, h3: function(){ TPHouseShow.poseEnd(); TPArrange.stop(); return $("hsView").classList.contains("is-3d") && !TPHouseShow.on() ? H3 : null; }, size: size, bare: function(){ return H3 && H3.show(TPGarage.scene(who)); }, info: function(){ return RRG.identity(); }, paint: paint, flat: flat, picture: function(){ return "assets/house/empty/" + who + ".webp"; }, back: function(){ shown = ""; paint(); show(); } }); }
    b.addEventListener("click", function(){ if (!on) return; pick.garage = pick.wardrobe = pick.col = pick.paint = pick.thing = ""; asking = said = ""; paint(); show(); TPVisitLive.host([]); });
    RRG.onChange(go); go(); document.addEventListener("tp-lang-change", name);
  })();
  TPGarage.from({ canvas: "#hsCanvas", h3: function(){ return $("hsView").classList.contains("is-3d") && !TPHouseShow.on() ? H3 : null; }, who: function(){ return who; }, size: size, on: function(){ if (H3) H3.rest(false); } });
  window.TPHouse = { state: function(){ return { tab: tab, who: who, pick: pick, three: !!H3 }; } };
})();
