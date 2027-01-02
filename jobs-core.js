/* jobs-core.js · the noticeboard's jobs: what they are, which hang there on a day, how far one is, and which way there
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: a noticeboard with "job listings on there for shells etc (or like the mission to collect the 13 pages)", one gets "objectives if they choose
   to accept", "a way point also appears for them on the map and on their hud", "They should be able to select which place to go to first", and a task is redeemed "in a
   way that makes sense when they finish that task". The plan, every job and every word: 13pages/friends-together/JOBS.md.

   Sums and lists only, no page and no clock: tests/check-v2-jobs.js runs all of it. What it looks like is jobs.js; what a job pays stands in shells.js alone (P.job and
   its neighbours), so an amount is changed there, in one place, and every card says the new one.

   A job:  { kind: "verse" | "errand" | "fun", by: who asks, need: [lands it needs], name, what (the card's one line), why (what the asker says), thanks, steps }
   A step: { at: ["a", "b"]   where, by name (jobs.js knows the spots: SPOT)      one: true  any one of them, else all of them, in any order
             go: [EN, KO]     the blue button there        or        see: "fish"  something the world itself tells (jobs.js, sees), n: how often
             tell: [EN, KO]   what is to be done, on the card and right after the step before      say: [EN, KO] what is said once it is done
             each: true       what the world tells counts once at each of its places        close: 6.5  and only so near one of them
             carry: "bread"   what is in one's paws during it      rough: 40  a hidden thing: only a wide ring on the map, no light inside it
             when: "night" }
   How far one is, kept with the account (house/jobs): on["20816:bread"] = { i: the step, g: { a: 1 } or n, t: since when }. The number in front is the day it hung there:
   whoever is under way at midnight still hands it in the next day, and it counts for the day it came from. */
(function(root){
"use strict";
var KINDS = ["verse", "errand", "fun"];
var J = {
  letter: { kind: "verse", by: "postie", name: ["The faded letter", "글씨가 번진 편지"], what: ["Fill in the lost words, then deliver it", "지워진 말씀을 채워 전해 주기"],
    why: ["Rain got into my satchel, and some words are gone. Can you put them back?", "가방에 비가 들이쳐서 글씨가 지워졌어요. 채워 주실 수 있나요?"], steps: [
      { at: ["postie"], go: ["Mend the letter", "편지 채우기"], act: "verse", tell: ["Mend the letter with the postie", "집배원과 함께 편지 채우기"] },
      { at: ["guide", "trader"], one: true, carry: "letter", go: ["Give the letter", "편지 전하기"], act: "read", tell: ["Bring it to one of the two", "둘 중 한 이웃에게 전하기"] }] },
  bread: { kind: "errand", by: "trader", need: ["harvest"], name: ["Special delivery", "따끈한 배달"], what: ["Bring warm bread to Harvest Field", "따뜻한 빵을 추수 들판에 갖다주기"],
    why: ["My friend at Harvest Field has been up since dawn. A warm loaf would be just the thing!", "추수 들판의 친구가 새벽부터 일하고 있어요. 따뜻한 빵 하나면 힘이 날 거예요!"], steps: [
      { at: ["stall"], go: ["Take the bread", "빵 받기"], tell: ["Fetch the bread at the stall", "가판대에서 빵 받기"], say: ["Still hot! Off you go.", "아직 뜨끈해요! 다녀오세요."] },
      { at: ["harvest"], carry: "bread", go: ["Give the bread", "빵 전하기"], tell: ["Bring it to Harvest Field", "추수 들판에 갖다주기"], say: ["Mmm, fresh bread! That gives me strength for the whole field. Thank you!", "음, 갓 구운 빵이네요! 온 밭을 다 돌볼 힘이 나요. 고마워요!"] }] },
  doors: { kind: "errand", by: "postie", name: ["Three letters, three doors", "편지 세 통"], what: ["Post them in any order you like", "순서는 마음대로, 세 집에 넣기"],
    why: ["A full satchel, and such short legs. Would you take three of these?", "가방은 꽉 찼는데 다리는 짧네요. 세 통만 부탁해도 될까요?"], steps: [
      { at: ["door:0", "door:1", "door:2"], carry: "letter", go: ["Post the letter", "편지 넣기"], tell: ["Post a letter at three doors", "세 집에 편지 넣기"], say: ["All delivered! You’re quicker than I am.", "다 전했네요! 저보다 빠르네요."] }] },
  supper: { kind: "errand", by: "trader", name: ["Supper for Village Square", "마을 광장의 저녁거리"], what: ["Bring three fish", "물고기 세 마리 가져오기"],
    why: ["Guests tonight! Three fish would do. I’ll buy them from you as always, and there’s a little extra.", "오늘 저녁에 손님이 와요! 물고기 세 마리면 돼요. 늘 드리던 값에 조금 더 얹어 드릴게요."], steps: [
      { at: ["jetty"], see: "bag", n: 3, tell: ["Catch three fish, in any water", "아무 물가에서 물고기 세 마리 낚기"] },
      { at: ["trader"], go: ["Give three fish", "세 마리 전하기"], act: "fish", tell: ["Bring them to the merchant", "상인에게 가져가기"], say: ["What a catch! Supper is saved.", "싱싱하네요! 덕분에 저녁상이 푸짐해요."] }] },
  pearls: { kind: "fun", by: "lake", need: ["lake"], name: ["Three pearls", "진주 세 개"], what: ["Dive for them off the jetty", "선착장 앞바다에서 찾아오기"],
    why: ["They shine so nicely down there. Would you show me three?", "물속에서 얼마나 예쁘게 빛나는지 몰라요. 세 개만 보여 주실래요?"], steps: [
      { at: ["jetty"], see: "pearl", n: 3, rough: 34, tell: ["Dive off the jetty and find three pearls", "선착장에서 잠수해 진주 세 개 찾기"] },
      { at: ["lake"], carry: "pearl", go: ["Show the pearls", "진주 보여 주기"], tell: ["Show them to the dove by the lake", "호숫가 비둘기에게 보여 주기"], say: ["Oh, how they glow! Keep them for the gate. Seeing them was all I wished for.", "와, 정말 반짝이네요! 문에 달 수 있게 가져가세요. 보기만 해도 기뻐요."] }] },
  express: { kind: "fun", by: "mountain", need: ["mountain"], name: ["Express post", "산에서 온 급한 편지"], what: ["Slide down with it, from top to end", "미끄럼틀로 끝까지 내려오기"],
    why: ["This can’t wait for the road. The slide is much quicker!", "길로 가면 늦어요. 미끄럼틀이 훨씬 빨라요!"], steps: [
      { at: ["mountain"], go: ["Take the letter", "편지 받기"], tell: ["Fetch the letter on the Mountain", "산 위에서 편지 받기"], say: ["Hold on tight, and mind the bends!", "꼭 잡고, 굽은 곳을 조심하세요!"] },
      { at: ["slide"], see: "slide", n: 1, carry: "letter", tell: ["Slide down, all the way", "미끄럼틀을 끝까지 타고 내려가기"] },
      { at: ["postie"], carry: "letter", go: ["Give the letter", "편지 전하기"], tell: ["Bring it to the postie", "집배원에게 전하기"], say: ["Already here? That was express!", "벌써 왔어요? 정말 특급이네요!"] }] },
  skips: { kind: "fun", by: "lake", need: ["lake"], name: ["Five skips", "물수제비 다섯 번"], what: ["Make one stone jump five times", "돌 하나를 다섯 번 튕기기"],
    why: ["Nobody believes a stone can hop five times. I’ll count along!", "돌이 다섯 번이나 튄다고 하면 아무도 안 믿어요. 제가 세어 볼게요!"], steps: [
      { at: ["stones"], see: "skip", n: 1, tell: ["Skip a stone five times by the water", "물가에서 돌 하나를 다섯 번 튕기기"] },
      { at: ["lake"], go: ["Tell the dove", "비둘기에게 알리기"], tell: ["Tell the dove by the lake", "호숫가 비둘기에게 알리기"], say: ["One, two, three, four, five! I saw every single one.", "하나, 둘, 셋, 넷, 다섯! 전부 봤어요."] }] },
  tree: { kind: "verse", by: "guide", name: ["Water for the tree", "나무에 물 주기"], what: ["Say a whole verse at the big tree", "큰 나무 앞에서 한 구절 외우기"],
    why: ["It hasn’t rained for days. A verse at the tree, and it drinks.", "며칠째 비가 안 왔어요. 나무 앞에서 말씀을 외우면 나무가 물을 마셔요."], steps: [
      { at: ["tree"], see: "tree", n: 1, tell: ["Water the tree with a verse", "말씀으로 나무에 물 주기"] },
      { at: ["guide"], go: ["Tell the guide", "길잡이에게 알리기"], tell: ["Tell the verse guide", "말씀 길잡이에게 알리기"], say: ["I heard you from here! See how green it looks already?", "여기까지 들렸어요! 벌써 푸릇푸릇해 보이죠?"] }] },
  sow: { kind: "verse", by: "harvest", need: ["harvest"], name: ["Something new in the field", "밭에 새 말씀 심기"], what: ["Learn one new verse at its bed", "밭에서 새 구절 하나 외우기"],
    why: ["One bed is still bare, and it looks a little lonely. What shall we sow?", "아직 비어 있는 밭이 하나 있어요. 무엇을 심어 볼까요?"], steps: [
      { at: ["field"], see: "sow", n: 1, tell: ["Learn a new verse in the field", "밭에서 새 구절 외우기"] },
      { at: ["harvest"], go: ["Tell them", "상인에게 알리기"], tell: ["Tell the merchant at Harvest Field", "추수 들판의 상인에게 알리기"], say: ["Sown and watered! Come by in a few days and see how it grows.", "잘 심었네요! 며칠 뒤에 얼마나 자랐는지 보러 오세요."] }] },
  drive: { kind: "verse", by: "circuit", need: ["circuit"], name: ["Words on the road", "길 위의 말씀"], what: ["Drive a verse’s words in order", "말씀을 순서대로 지나며 달리기"],
    why: ["A letter came apart on race day. Bring its words back in order!", "경주하는 날에 편지가 흩어졌어요. 말씀을 순서대로 모아 주세요!"], steps: [
      { at: ["desk"], see: "drive", n: 1, tell: ["Take a verse at the red board, once round", "빨간 게시판에서 구절을 골라 한 바퀴"] },
      { at: ["circuit"], go: ["Tell them", "상인에게 알리기"], tell: ["Tell the circuit’s merchant", "경주장의 상인에게 알리기"], say: ["Every word back in its place. Beautifully driven!", "말씀이 모두 제자리로 돌아왔어요. 멋진 운전이었어요!"] }] },
  sand: { kind: "verse", by: "beach", need: ["beach"], name: ["Before the wave comes", "파도가 오기 전에"], what: ["Write a verse in the sand", "모래에 말씀 한 구절 쓰기"],
    why: ["The sand is as smooth as paper this morning. It would be a shame to leave it empty!", "오늘 아침 모래가 종이처럼 매끈해요. 비워 두기엔 아깝잖아요!"], steps: [
      { at: ["sand"], see: "sand", n: 1, tell: ["Write a verse at the blue board on the beach", "해변의 파란 게시판 옆에서 말씀 쓰기"] },
      { at: ["beach"], go: ["Tell them", "상인에게 알리기"], tell: ["Tell the merchant on the beach road", "해변 도로의 상인에게 알리기"], say: ["The wave took the sand, but not the verse. You still have it!", "파도가 모래는 가져갔지만 말씀은 못 가져갔네요. 그대로 간직하고 있잖아요!"] }] },
  game: { kind: "verse", by: "trader", name: ["News from the games", "경기 소식"], what: ["Play one round of any game", "어떤 게임이든 한 판 하기"],
    why: ["Everybody asks me who’s playing. Play a round, and tell me how it was!", "다들 게임 소식을 궁금해해요. 한 판 하고 어땠는지 들려주세요!"], steps: [
      { at: ["door:0", "door:1", "door:2"], one: true, see: "round", n: 1, tell: ["Play one round, alone or together", "혼자든 함께든 한 판 하기"] },
      { at: ["trader"], go: ["Tell them", "상인에게 알리기"], tell: ["Tell the merchant how it was", "어땠는지 상인에게 들려주기"], say: ["That sounds like fun! I’ll pass it on to everybody.", "정말 재미있었겠네요! 모두에게 전해 줄게요."] }] },
  straw: { kind: "errand", by: "lake", need: ["harvest", "lake"], name: ["Straw for a nest", "둥지에 쓸 짚"], what: ["Carry a bundle from Harvest Field to the lake", "추수 들판에서 호수로 짚 나르기"],
    why: ["My nest is a bit draughty. Harvest Field has the softest straw!", "둥지에 바람이 솔솔 들어와요. 추수 들판의 짚이 제일 폭신해요!"], steps: [
      { at: ["harvest"], go: ["Take the straw", "짚 받기"], tell: ["Fetch the straw at Harvest Field", "추수 들판에서 짚 받기"], say: ["Here, the softest bundle of all. Say hello to the dove!", "자, 제일 폭신한 짚이에요. 비둘기에게 안부 전해 주세요!"] },
      { at: ["lake"], carry: "straw", go: ["Give the straw", "짚 전하기"], tell: ["Bring it to the dove by the lake", "호숫가 비둘기에게 가져가기"], say: ["Oh, so soft! Tonight nobody here will be cold.", "와, 폭신해요! 오늘 밤은 아무도 춥지 않겠어요."] }] },
  bucket: { kind: "errand", by: "mountain", need: ["mountain"], name: ["Don’t spill it!", "물을 쏟지 마세요"], what: ["Carry well water up the Mountain", "우물물을 산 위까지 나르기"],
    why: ["Travellers come up here thirsty. Big drops spill it, but half a bucket will do.", "산에 오르면 목이 말라요. 높은 데서 뛰면 쏟아지지만, 반만 남아도 충분해요."], steps: [
      { at: ["well"], go: ["Fill the bucket", "물 긷기"], tell: ["Fill the bucket at the well", "우물에서 물 긷기"] },
      { at: ["mountain"], carry: "bucket", spill: true, go: ["Give the water", "물 전하기"], tell: ["Bring it to the dove on the Mountain", "산 위의 비둘기에게 가져가기"], say: ["Full to the brim! Not a drop spilled.", "가득 찼네요! 한 방울도 안 쏟았어요."], less: ["That’s plenty. Everybody gets a sip!", "이만하면 충분해요. 모두 한 모금씩 마실 수 있어요!"] }] },
  flour: { kind: "errand", by: "trader", name: ["Flour for the baker", "빵집에 줄 밀가루"], what: ["Run the mill by day, bring the sack", "낮에 방아를 돌리고 자루 나르기"],
    why: ["No flour, no bread! The mill needs two. Alone? Your helper comes along.", "밀가루가 떨어졌어요! 방아는 둘이 돌려요. 혼자라면 도우미가 와 줘요."], steps: [
      { at: ["mill"], see: "mill", n: 1, tell: ["Turn the gate at the mill, by day", "낮에 물레방아에서 수문 돌리기"] },
      { at: ["mill"], go: ["Take the sack", "자루 들기"], tell: ["Take the sack of flour", "밀가루 자루 들기"] },
      { at: ["stall"], carry: "sack", go: ["Put it down", "자루 내려놓기"], tell: ["Bring it to the bread stall", "빵 가판대로 가져가기"], say: ["Fresh flour! Tomorrow it’ll smell of bread all over Village Square.", "갓 빻은 밀가루네요! 내일은 마을 광장 가득 빵 냄새가 나겠어요."] }] },
  kite: { kind: "fun", by: "harvest", need: ["harvest"], name: ["The lost kite", "잃어버린 연"], what: ["It’s on a roof somewhere", "어느 지붕 위에 있어요"],
    why: ["The wind took my kite over to Village Square. It must be on a roof!", "바람이 제 연을 마을 광장으로 데려갔어요. 어느 지붕 위에 있을 거예요!"], steps: [
      { at: ["kite"], rough: 26, go: ["Take the kite", "연 줍기"], tell: ["Find the kite on a roof in Village Square", "마을 광장의 지붕 위에서 연 찾기"], say: ["There it is, and not a scratch on it!", "찾았다! 긁힌 데도 없어요!"] },
      { at: ["harvest", "postie"], one: true, carry: "kite", go: ["Give the kite", "연 돌려주기"], tell: ["Bring it to Harvest Field, or to the postie", "추수 들판이나 집배원에게 가져가기"], say: ["The kite is back! Up on the roofs, were you? How brave.", "연이 돌아왔어요! 지붕까지 올라갔다니, 용감하네요."] }] },
  photo: { kind: "fun", by: "postie", name: ["A picture for the board", "게시판에 걸 사진"], what: ["Take one at a place you choose", "고른 곳에서 사진 찍기"],
    why: ["The board looks a little bare. Would you take a picture for it? Only you will see it.", "게시판이 조금 허전해요. 걸어 둘 사진을 찍어 줄래요? 나한테만 보여요."], steps: [
      { at: ["tree", "lake", "harvest", "mountain", "circuit", "beach"], one: true, see: "photo", n: 1, close: 34, tell: ["Take a photo at one of these places", "이 가운데 한 곳에서 사진 찍기"] },
      { at: ["postie"], go: ["Show the photo", "사진 보여 주기"], tell: ["Show it to the postie", "집배원에게 보여 주기"], say: ["Oh, that’s a good one! It hangs on your board now.", "와, 잘 나왔네요! 이제 게시판에 걸려 있어요."] }] },
  lap: { kind: "fun", by: "circuit", need: ["circuit"], name: ["One clean lap", "깔끔한 한 바퀴"], what: ["Once round without leaving the road", "길을 벗어나지 않고 한 바퀴"],
    why: ["I bet it can be done without touching the grass. On foot counts too!", "잔디를 안 밟고도 한 바퀴 돌 수 있을까요? 걸어서 돌아도 돼요!"], steps: [
      { at: ["line"], see: "lap", n: 1, tell: ["Cross the chequered line, once round", "체크무늬 선에서 출발해 한 바퀴"] },
      { at: ["circuit"], go: ["Tell them", "상인에게 알리기"], tell: ["Tell the circuit’s merchant", "경주장의 상인에게 알리기"], say: ["Not a blade of grass bent. I saw it all!", "풀잎 하나 안 다쳤네요. 다 봤어요!"] }] },
  washed: { kind: "errand", by: "beach", need: ["beach"], name: ["Washed ashore", "떠내려온 편지"], what: ["Bring a letter from the beach to the postie", "해변에 떠내려온 편지를 집배원에게 갖다주기"],
    why: ["The tide left a bottle, and there’s a letter in it! The postie will know whose it is.", "밀물이 병 하나를 두고 갔는데, 안에 편지가 있어요! 집배원은 누구 건지 알 거예요."], steps: [
      { at: ["beach"], go: ["Take the letter", "편지 받기"], tell: ["Fetch the letter on the beach road", "해변 도로에서 편지 받기"], say: ["It’s nearly dry. Mind the corners!", "거의 다 말랐어요. 모서리를 조심하세요!"] },
      { at: ["postie"], carry: "letter", go: ["Give the letter", "편지 전하기"], tell: ["Bring it to the postie", "집배원에게 전하기"], say: ["Such round letters! I know who writes like that. I’ll take it there myself.", "이 동글동글한 글씨! 누구 건지 알겠어요. 제가 직접 갖다줄게요."] }] },
  cheer: { kind: "fun", by: "guide", name: ["Cheer somebody up", "기운 북돋우기"], what: ["Share a feeling with three neighbours", "이웃 셋에게 기분 나누기"],
    why: ["A long day for everybody. A smile goes a long way, and so does a wave!", "모두에게 긴 하루였어요. 웃는 얼굴 하나, 손 인사 한 번이면 힘이 나요!"], steps: [
      { at: ["postie", "guide", "trader"], see: "feel", each: true, close: 6.5, tell: ["Share a feeling beside three neighbours", "세 이웃 곁에서 기분 나누기"], say: ["Everybody’s smiling now. You did that!", "이제 모두 웃고 있어요. 덕분이에요!"] }] },
  bell: { kind: "fun", by: "postie", name: ["The evening bell", "저녁 종 울리기"], what: ["Ring it once it’s dark", "어두워지면 종 울리기"],
    why: ["When it’s dark, the bell shows everybody the way home. Will you ring it?", "어두워지면 종소리를 듣고 모두 집을 찾아와요. 울려 주실래요?"], steps: [
      { at: ["bell"], see: "ring", n: 1, when: "night", tell: ["Ring the bell at night", "밤에 종 울리기"], say: ["Everybody heard it. Good night, Village Square!", "모두 들었어요. 잘 자요, 마을 광장!"] }] }
};
/* what hangs there: the same three for everybody on the same day, one of each kind, and never the same as the day before (each list has two or more). A job is hung up by its name standing here */
var LISTS = { verse: ["letter", "tree", "drive", "sow", "game", "sand"], errand: ["bread", "bucket", "doors", "straw", "supper", "flour", "washed"], fun: ["pearls", "photo", "express", "cheer", "bell", "kite", "skips", "lap"] };
function today(day){ return KINDS.map(function(k){ var L = LISTS[k]; return L[((day % L.length) + L.length) % L.length]; }); }
/* the long road: these stay until they are done. first: six small stamps in any order. pages: the book of the 13. verses: one of every chapter, said anywhere in the world */
var FIRST = ["hello", "choose", "verse", "fish", "place", "wave"];
var ROAD = {
  first: { by: "postie", name: ["First steps", "첫걸음"], what: ["Six small things to get to know Village Square", "마을 광장과 친해지는 여섯 가지"], why: ["Pick any of them, in any order. Leave out what you don’t fancy.", "순서는 마음대로예요. 내키지 않는 건 안 해도 괜찮아요."],
    parts: { hello: [["Say hello to the postie", "집배원에게 인사하기"], "postie"], choose: [["Tell the verse guide which verses you’d like", "말씀 길잡이에게 원하는 구절 말하기"], "guide"], verse: [["Say one verse, anywhere", "어디서든 말씀 한 구절 외우기"], "tree"], fish: [["Catch a fish", "물고기 한 마리 낚기"], "jetty"], place: [["Visit a place outside Village Square", "마을 광장 밖의 한 곳에 가 보기"], "harvest"], wave: [["Share a feeling with somebody", "누군가에게 기분 나누기"], ""] } },
  pages: { by: "guide", name: ["The 13 pages", "13장 모으기"], why: ["Each merchant on the road keeps one page. Reciting at the great door brings them too.", "길 위의 상인마다 한 장씩 가지고 있어요. 큰 문 앞에서 말씀을 외워도 받아요."] },
  verses: { by: "guide", name: ["A verse from every chapter", "장마다 한 구절"], what: ["One from each of the 22, said anywhere in the world", "이 세계 어디서든, 22장에서 한 구절씩 외우기"], why: ["Revelation has 22 chapters. Say one verse from each, wherever you like.", "요한계시록은 22장이에요. 어디서든 장마다 한 구절씩 외워 보세요."] }
};
/* the three houses of the three letters: others every day */
function doors(day, houses){ var n = houses.length, a = ((day % n) + n) % n; return [0, 1, 2].map(function(i){ return houses[(a + i * 2) % n]; }); }

/* ── how far one is ── s: { i, g, n, t } or nothing yet. Every answer is a new one */
function key(day, id){ return day + ":" + id; }
function of(k){ var m = /^(\d+):([a-z]+)$/.exec(k || ""); return m && Object.prototype.hasOwnProperty.call(J, m[2]) ? { day: +m[1], id: m[2], job: J[m[2]] } : null; }
function step(id, s){ var L = (J[id] || {}).steps || []; return L[(s && s.i) || 0] || null; }
function left(id, s){ var p = step(id, s); if (!p) return []; return p.at.filter(function(a){ return !((s && s.g) || {})[a]; }); }      // where one still has to go in this step
/* one of its places is done, or the world told something: { s, next: the step is over, over: the job is, too } */
function did(id, s, what, now, place){
  var p = step(id, s); if (!p) return null; var o = { i: (s && s.i) || 0, g: Object.assign({}, s && s.g), n: (s && s.n) || 0, t: (s && s.t) || now }, whole;
  if (p.each){ if (what !== p.see || p.at.indexOf(place) < 0 || o.g[place]) return null; o.g[place] = 1; whole = p.at.every(function(a){ return o.g[a]; }); }
  else if (p.see){ if (what !== p.see) return null; o.n++; whole = o.n >= (p.n || 1); } else { if (p.at.indexOf(what) < 0 || o.g[what]) return null; o.g[what] = 1; whole = !!p.one || p.at.every(function(a){ return o.g[a]; }); }
  if (!whole) return { s: o, next: false, over: false }; if (o.i + 1 >= J[id].steps.length) return { s: null, next: true, over: true }; return { s: { i: o.i + 1, g: {}, n: 0, t: now }, next: true, over: false };
}
/* what is kept of the jobs under way: those of today and yesterday, no others */
function fresh(on, day){ var o = {}; Object.keys(on || {}).forEach(function(k){ var x = of(k); if (x && x.day >= day - 1 && x.day <= day && step(x.id, on[k])) o[k] = on[k]; }); return o; }

/* ── the way there ── the roads as lines of points [x, z]: those of the village, read off its map (assets/square/village-map-wide.webp), and those every land brings along.
   net(lines) knots them together where they meet; way(net, from, to) is the walk along them, as points, or straight across where that is not much longer */
var VILLAGE = [ // the square itself, round the fountain, and its four ways out
  [[0, 17], [3.9, 32.7], [2.9, 48], [7.7, 67.4], [9, 86.7], [5.8, 106], [0, 128]], [[-18, -4], [-29, -8], [-48, -13.5], [-67.5, -7.3], [-83, -5.4], [-100, -10.6]], [[18, -4], [40.5, -6.7], [60, -10], [85, -12], [106, -9]],
  [[0, -13], [0, -26], [4.8, -36.6], [9.3, -44], [9.3, -70], [12, -86], [22, -90]], [[4.8, -36.6], [-8, -45], [-24, -40], [-46, -33]], [[42, -6], [44, -18], [40, -30], [33, -40], [24, -43]],
  [[0, 17], [8, 8], [9, 0], [8, -8], [0, -13], [-8, -8], [-9, 0], [-8, 8], [0, 17]], [[9, 0], [18, -4]], [[-9, 0], [-18, -4]] ];
function dist(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function net(lines){
  var P = [], E = []; function link(a, b){ var d = dist(P[a], P[b]); E[a].push([b, d]); E[b].push([a, d]); }
  lines.forEach(function(L){ var was = -1, first = P.length; L.forEach(function(p, i){ if (was >= 0 && i < L.length - 1 && dist(P[was], p) < 6) return; P.push([p[0], p[1]]); E.push([]); if (was >= 0) link(was, P.length - 1); was = P.length - 1; });
    [first, P.length - 1].forEach(function(e){ var best = -1, d = 26; for (var j = 0; j < P.length; j++){ if (j >= first && Math.abs(j - e) < 4) continue; var q = dist(P[e], P[j]); if (q < d){ d = q; best = j; } } if (best >= 0) link(e, best); }); });
  /* a line's end may meet one that came later in the list */
  for (var i = 0; i < P.length; i++) if (E[i].length < 2) for (var j = 0; j < P.length; j++) if (i !== j && dist(P[i], P[j]) < 9 && !E[i].some(function(e){ return e[0] === j; })) link(i, j);
  return { P: P, E: E };
}
function close(N, p){ var b = -1, d = 1e9; N.P.forEach(function(q, i){ var x = dist(p, q); if (x < d){ d = x; b = i; } }); return b; }
/* off: how dear a step beside the road is against one on it; more for what lies high up, where the road winds */
function way(N, from, to, off){ off = off || 3;
  var straight = dist(from, to); if (straight < 45 || !N.P.length) return [from, to]; var a = close(N, from), b = -1, D = N.P.map(function(){ return 1e9; }), W = [], done = [], i, k; D[a] = 0;
  for (;;){ k = -1; for (i = 0; i < D.length; i++) if (!done[i] && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; done[k] = true; N.E[k].forEach(function(e){ var d = D[k] + e[1]; if (d < D[e[0]]){ D[e[0]] = d; W[e[0]] = k; } }); }
  var least = 1e9; for (i = 0; i < D.length; i++) if (D[i] < 1e9 && D[i] + off * dist(N.P[i], to) < least){ least = D[i] + off * dist(N.P[i], to); b = i; }      // off the road at the best place
  if (b < 0 || D[b] + dist(from, N.P[a]) + dist(to, N.P[b]) > straight * (off + 1)) return [from, to]; var L = [to]; for (i = b; i !== undefined; i = W[i]) L.unshift(N.P[i]);
  while (L.length > 2 && dist(from, L[1]) < dist(L[0], L[1]) + 4 && dist(from, L[0]) < 30) L.shift();      // not back to the last corner first
  L.unshift(from); return L;
}
function long(L){ var n = 0; for (var i = 1; i < L.length; i++) n += dist(L[i - 1], L[i]); return n; }
/* the next place to walk to: along the way, up to `most` metres on, but not round a corner: there the light stands in the bend */
function ahead(L, most){
  var gone = 0, at = L[0], a0 = null; for (var i = 1; i < L.length; i++){ var d = dist(L[i - 1], L[i]); if (d < .01) continue; var a = Math.atan2(L[i][0] - L[0][0], L[i][1] - L[0][1]); if (gone > 26 && a0 !== null && Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))) > .45) return at; if (gone + d >= most){ var k = (most - gone) / d; return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k]; } gone += d; at = L[i]; if (gone > 9) a0 = Math.atan2(at[0] - L[0][0], at[1] - L[0][1]); }
  return at;
}
/* who offers what: every open job of that day stands with whoever asks for it, in the day's order: { trader: [key …], … }. on: what I have taken, paid: what has paid (house/jobs/p). The same key as on the board, so it is the same job */
function offers(day, on, paid){ var o = {}; today(day).forEach(function(id){ var k = key(day, id); if ((on || {})[k] || ((paid || {})[day] || {})[id]) return; (o[J[id].by] = o[J[id].by] || []).push(k); }); return o; }
var CORE = { offers: offers, JOBS: J, LISTS: LISTS, KINDS: KINDS, ROAD: ROAD, FIRST: FIRST, today: today, doors: doors, key: key, of: of, step: step, left: left, did: did, fresh: fresh, VILLAGE: VILLAGE, net: net, way: way, long: long, ahead: ahead };
root.TPJobsCore = CORE; if (typeof module !== "undefined") module.exports = CORE;
})(typeof window !== "undefined" ? window : globalThis);
