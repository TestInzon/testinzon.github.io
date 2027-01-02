/* handbook-book.js: what the handbook says. Fetched when somebody first opens it (handbook.js).
   ─────────────────────────────────────────────────────────────────────────────
   Written for somebody of any age who has never played: short sentences, one
   thing in each, English and Korean with the same meaning.
   · NO NUMBER IS TYPED INTO A TEXT. {st.word} and the like come from
     handbook-numbers.js, which tools/handbook.js reads out of the games.
   · What a part says about shells is shells.js's own "How shells work".
   · Changed a rule? Change its part here in the same commit, then run
     node tools/handbook.js read <part>. tests/check-v2-handbook.js asks for it.
   A part: { id, icon, name, pic, lead, blocks }. Blocks:
     steps  numbered, one after another      tiles  a big number and what it is for
     rows   a sign, a bold name, a line      show   a small picture of the real thing
     doors  into other parts                 shells the selector and lines of shells.js
     play   an example to press (handbook-try.js)
     sides  a selector: one side of a game at a time
   **bold** is the one mark a text may use. */
window.TPBook = (function(){
"use strict";
var COVER = function(n){ return function(ko){ return "assets/covers/cover-" + n + "-accessories" + (ko ? "" : "-en") + ".webp"; }; };
var PARTS = [
  { id: "start", icon: "home", name: ["Where to start", "어디서 시작할까요"],
    lead: ["Five ways into the book of Revelation. Begin with the one that looks fun.", "요한계시록으로 들어가는 다섯 가지 길이에요. 재미있어 보이는 것부터 해 보세요."],
    blocks: [
      { doors: [
        ["impostor", ["Find who doesn't know the word. There's nothing to learn first.", "단어를 모르는 사람을 찾아요. 미리 외울 것은 없어요."]],
        ["stamp", ["Tap the words that are missing from a verse.", "구절에서 빠진 단어를 눌러요."]],
        ["fv", ["Type verses by heart and race the others.", "외운 구절을 입력하며 함께 달려요."]],
        ["origin", ["Read, hide words and learn at your own pace.", "읽고, 단어를 가리며 내 속도로 익혀요."]],
        ["where", ["See a verse and find its chapter and number.", "말씀을 보고 몇 장 몇 절인지 찾아요."]] ] },
      { h: ["Good to know", "알아 두면 좋아요"], rows: [
        ["user", ["Guests can play", "게스트도 할 수 있어요"], ["With an account, what you learn and earn follows you to every device.", "계정이 있으면 외운 것과 모은 것이 어느 기기에서나 이어져요."]],
        ["globe", ["Two languages", "두 가지 언어"], ["Change the language in the window behind your picture. The Bible version is picked in each game.", "언어는 내 사진을 누르면 나오는 창에서 바꿔요. 번역본은 게임마다 따로 골라요."]] ] }
    ] },
  { id: "impostor", icon: "mask", name: ["Impostor", "임포스터"], pic: COVER("impostor"), go: "impostor.html",
    lead: ["Everyone knows the secret word but the impostor(s). Find who's pretending.", "임포스터(들)만 비밀 단어를 몰라요. 아는 척하는 사람을 찾아내세요."],
    blocks: [
      { sides: [
        { id: "civilian", name: ["Civilian", "시민"], lead: ["You know the word. Show it without saying it, and find who doesn't.", "단어를 알아요. 말하지 않고 보여 주면서, 모르는 사람을 찾으세요."], steps: [
          [["Look at your card", "카드를 보세요"], ["It shows the secret word. Keep it to yourself.", "비밀 단어가 나와요. 나만 보세요."]],
          [["Write a clue", "단서를 쓰세요"], ["Show that you know the word, but don't make it easy for the impostor. Never write the word or a part of it.", "단어를 안다는 걸 보여 주되, 임포스터가 쉽게 알아채지 못하게 쓰세요. 단어나 그 일부는 쓰지 마세요."]],
          [["Talk it over", "이야기하세요"], ["Whose clue doesn't fit? Ask them about it.", "누구의 단서가 어색한가요? 그 사람에게 물어보세요."]],
          [["Vote", "투표하세요"], ["Pick the one who's only pretending to know the word.", "단어를 아는 척하는 사람을 고르세요."]],
          [["Hear them, then decide", "말을 듣고 결정하세요"], ["Whoever has the most votes explains. Then you choose: send them away, or let them stay?", "표를 가장 많이 받은 사람이 해명해요. 그다음 내보낼지 남길지 고르세요."]] ],
          foot: ["You win together: find every impostor, and hope that the last guess is wrong.", "함께 이겨요. 임포스터를 모두 찾고, 마지막 추측이 틀리면 시민의 승리예요."] },
        { id: "impostor", name: ["Impostor", "임포스터"], lead: ["You don't know the word. Blend in, and work out what it is.", "단어를 몰라요. 티 내지 말고, 무엇인지 알아내세요."], steps: [
          [["Look at your card", "카드를 보세요"], ["It says that you're the impostor, but not what the word is. Let nobody notice.", "내가 임포스터라고 알려 줘요. 단어는 나오지 않아요. 티 내지 마세요."]],
          [["Write a clue", "단서를 쓰세요"], ["Look at the board and write something that fits several of its words.", "판을 보고, 여러 단어에 어울리는 단서를 쓰세요."]],
          [["Talk it over", "이야기하세요"], ["The others' clues lead you to the word. Ask questions too, as if you knew it.", "다른 사람들의 단서를 보면 단어를 짐작할 수 있어요. 아는 사람처럼 질문도 하세요."]],
          [["Vote", "투표하세요"], ["Vote like everyone else, and choose with them who is sent away.", "다른 사람들처럼 투표하고, 누구를 내보낼지 함께 고르세요."]],
          [["If they pick you", "내가 뽑히면"], ["You have {imp.stand} seconds on the stand. If no more than half send you away, you stay.", "{imp.stand}초 동안 해명할 수 있어요. 나를 내보내려는 사람이 절반을 넘지 않으면 남아요."]],
          [["A last guess", "마지막 추측"], ["The last one caught may guess the word: once, in {imp.guess} seconds ({imp.guessAll} when every topic is in play), without the clues. It decides the round.", "마지막에 잡힌 임포스터는 단어를 한 번 맞혀 볼 수 있어요. 단서 없이 {imp.guess}초(모든 주제로 할 때는 {imp.guessAll}초) 안에 골라야 하고, 그걸로 승부가 나요."]] ],
          foot: ["Impostors win together too: stay hidden, or name the word at the end.", "임포스터도 함께 이겨요. 끝까지 숨거나, 마지막에 단어를 맞히세요."] } ] },
      { h: ["The same for everyone", "모두에게 똑같아요"], rows: [
        ["book", ["The board", "단어 판"], ["The secret word is one of the words on it. Everybody sees the board.", "비밀 단어는 판에 있는 단어 중 하나예요. 판은 모두에게 보여요."]],
        ["pencil", ["Clues", "단서"], ["Everyone writes at once: up to {imp.words} words, in {imp.clue} seconds. Then the clues come up one by one.", "모두 동시에 써요. {imp.clue}초 안에 {imp.words}단어까지예요. 그다음 단서가 하나씩 나와요."]],
        ["hourglass", ["Talking", "이야기"], ["The debate takes up to {imp.debate} seconds. The chat is open all round, but the words on the board stay out of it until the results.", "토론은 최대 {imp.debate}초예요. 채팅은 라운드 내내 열려 있지만, 단어 판의 단어는 결과가 나올 때까지 쓸 수 없어요."]],
        ["eye", ["Private marks", "나만 보는 표시"], ["In a round, tap a player to mark them with an eye or a shield. Only you see your marks, and the results tell you how many were right.", "라운드 중에 플레이어를 누르면 눈이나 방패로 표시할 수 있어요. 표시는 나만 보고, 몇 개 맞았는지는 결과에서 알려 줘요."]],
        ["users", ["Won together", "함께 이겨요"], ["Either the civilians win or the impostors win. Nobody gets points, and the room counts the rounds each side has won.", "시민이 이기거나 임포스터가 이겨요. 개인 점수는 없고, 각 편이 이긴 라운드만 세요."]],
        ["chat", ["On the stand", "해명 시간"], ["Whoever has the most votes speaks for {imp.stand} seconds. Then the others choose in secret: send away or stay. Sending away takes more than half.", "표를 가장 많이 받은 사람이 {imp.stand}초 동안 해명해요. 그다음 나머지가 비밀로 내보낼지 남길지 골라요. 절반이 넘어야 내보내요."]],
        ["pencil", ["Your last note", "마지막 쪽지"], ["Write it whenever you like. Only you can see it, until you're out: then everyone reads it.", "언제든 써 두세요. 나만 볼 수 있고, 내가 탈락하면 모두가 읽어요."]],
        ["dice", ["A tie", "동점"], ["If two or more get the most votes, one of them is drawn at random.", "표를 가장 많이 받은 사람이 여럿이면, 그중 한 명을 무작위로 뽑아요."]] ] },
      { h: ["More ways to play", "다르게 즐기기"], rows: [
        ["grid", ["Random and All", "무작위와 전체"], ["Random draws a category for every round. With All, any word can be the secret one, and only the results say which category it was from.", "무작위는 라운드마다 카테고리를 새로 뽑아요. 전체를 고르면 모든 단어 중 하나가 비밀 단어가 되고, 어느 카테고리였는지는 결과에서 알려 줘요."]],
        ["pencil", ["Your own words", "내 단어로 하기"], ["Make a list of {imp.ownMin} to {imp.ownMax} words on My profile, or under Your lists in the lobby. Bots don't know the words you type. Shells and badges count from {imp.ownPeople} people.", "내 프로필이나 로비의 '내 단어 목록'에서 단어 {imp.ownMin}개에서 {imp.ownMax}개로 목록을 만드세요. 봇은 직접 쓴 단어를 몰라요. 조가비와 배지는 사람이 {imp.ownPeople}명 이상일 때 받아요."]],
        ["moon", ["Cinematic mode", "시네마틱 모드"], ["Each day begins with a night, and everyone taps one player. From {imp.guard} players the impostors take somebody out each night after the first. In fast mode there are no nights, and nobody speaks on the stand.", "하루가 밤으로 시작하고, 모두 한 명을 눌러요. {imp.guard}명부터는 둘째 밤부터 매일 밤 임포스터가 한 명을 탈락시켜요. 빠른 모드에는 밤도, 해명 시간도 없어요."]],
        ["shield", ["Guardian", "수호자"], ["A civilian who protects one player each night, themselves included. If the impostors pick the same one, everyone learns who was saved, but never by whom.", "매일 밤 한 명을 지키는 시민이에요. 자신을 지켜도 돼요. 임포스터가 같은 사람을 고르면 누가 구해졌는지 모두 알지만, 누가 지켰는지는 비밀이에요."]],
        ["eye", ["Watchman", "파수꾼"], ["From {imp.watch} players. A civilian who watches one player each night. In the morning their card tells if that player is an impostor.", "{imp.watch}명부터 있어요. 매일 밤 한 명을 지켜보는 시민이에요. 아침에 그 사람이 임포스터인지 내 카드가 알려 줘요."]],
        ["users", ["One or two impostors", "임포스터 한 명 또는 두 명"], ["Two from {imp.two} players, unless the host picks one. The two know each other, and there are up to {imp.days} votes, with one impostor up to {imp.days1}. They also win if they match the others in number.", "{imp.two}명부터 두 명이고, 호스트가 한 명으로 바꿀 수 있어요. 두 사람은 서로를 알고, 투표는 최대 {imp.days}번, 한 명일 때는 {imp.days1}번이에요. 나머지와 수가 같아져도 임포스터가 이겨요."]],
        ["eye", ["If you're out", "탈락했다면"], ["Guess in secret who the impostors are; the results open it. Then you can see who they are, and chat with the others who are out.", "임포스터가 누구인지 몰래 맞혀 보세요. 추측은 결과에서 열려요. 그다음 누구인지 볼 수 있고, 탈락한 사람끼리 채팅해요."]] ] }
    ] },
  { id: "stamp", icon: "stamp", name: ["Stamp the Word", "말씀 도장"], pic: COVER("stamp"), go: "stamp.html",
    lead: ["A verse has gaps. Tap the missing words in order, before the time is up.", "구절에 빈칸이 있어요. 시간이 끝나기 전에 빠진 단어를 순서대로 누르세요."],
    blocks: [
      { h: ["Try it", "해 보세요"], play: "stamp" },
      { h: ["How it goes", "이렇게 해요"], steps: [
        [["Find the gap that's lit", "불이 켜진 빈칸을 찾으세요"], ["The words around it help you.", "앞뒤 단어가 힌트가 돼요."]],
        [["Tap the word that belongs there", "알맞은 단어를 누르세요"], ["It's stamped in, and the next gap lights up.", "도장이 찍히고 다음 빈칸에 불이 켜져요."]],
        [["Finish the verse", "구절을 끝내세요"], ["It's sealed, and the next verse comes up.", "인이 쳐지고 다음 구절이 나와요."]] ] },
      { h: ["Points", "점수"], tiles: [
        ["{st.word}", ["for each word", "단어마다"]],
        ["{st.verse}", ["for a finished verse", "끝낸 구절마다"]],
        ["+{st.row1x}", ["a word, from {st.row1} right in a row", "연속 {st.row1}번째부터 단어마다 더"]],
        ["+{st.row2x}", ["a word, from {st.row2} in a row, instead of {st.row1x}", "연속 {st.row2}번째부터는 {st.row1x}점 대신"]],
        ["{st.first}", ["for the first in the room to finish a verse", "방에서 그 구절을 가장 먼저 끝내면"]] ] },
      { rows: [
        ["hourglass", ["A wrong tap", "잘못 누르면"], ["Your streak ends, and the words rest for {st.rest} second. Each wrong tap in a row makes the rest longer, {st.restTop} seconds at most.", "연속 기록이 끊기고, 단어가 {st.rest}초 쉬어요. 잇달아 틀릴수록 더 오래 쉬지만 길어도 {st.restTop}초예요."]],
        ["right", ["Skip verse", "구절 건너뛰기"], ["You move on. The words you left count as missed, and your streak ends.", "다음 구절로 가요. 남긴 단어는 놓친 단어가 되고, 연속 기록도 끊겨요."]] ] },
      { h: ["Two kinds of match", "두 가지 경기"], rows: [
        ["clock", ["Timed rounds", "시간 제한"], ["Each round goes on where the last one stopped. The last round begins with the words you missed. The most points over all rounds wins.", "라운드마다 지난번에 멈춘 곳에서 이어져요. 마지막 라운드는 놓친 단어부터 시작해요. 모든 라운드의 점수를 더해 가장 많은 사람이 이겨요."]],
        ["book", ["Whole passage", "본문 전체"], ["Every verse once, with no time limit.", "시간 제한 없이 모든 구절을 한 번씩 해요."]] ] },
      { h: ["When you're alone", "혼자일 때"], rows: [
        ["user", ["Your best self", "최고의 나"], ["A see-through you repeats your best run on the same verses. More stamped words come first, then speed. You can switch it off before you start.", "같은 구절에서 가장 잘했던 내가 투명한 모습으로 함께 달려요. 도장을 많이 찍은 기록이 먼저고, 그다음이 빠르기예요. 시작하기 전에 끌 수 있어요."]] ] }
    ] },
  { id: "fv", icon: "gamepad", name: ["Fast & Victorious", "빠른 승리"], pic: COVER("showdown"), go: "fast-victorious.html",
    lead: ["Type the verses by heart. Every right word drives you forward.", "외운 구절을 입력하세요. 단어를 맞힐 때마다 앞으로 달려요."],
    blocks: [
      { show: "fv" },
      { h: ["Two kinds of race", "두 가지 경주"], rows: [
        ["pencil", ["Classic", "클래식"], ["Type the verse to move your car. Up to {room.showdown} players. The steps below are for this one.", "말씀을 입력하면 차가 달려요. 최대 {room.showdown}명까지 할 수 있어요. 아래 설명은 클래식이에요."]],
        ["flag", ["Universe", "유니버스"], ["Drive it yourself at the circuit of 13 Universe, up to {fv.over} players. Take the lane with the words that come next. Each right one fills your Boost. After the last lap, seal the verse.", "13 유니버스 경주장에서 직접 운전해요. 최대 {fv.over}명이에요. 다음 말씀이 있는 길로 모세요. 맞힐 때마다 부스트가 차요. 마지막 바퀴를 돈 뒤 말씀을 인쳐요."]],
        ["users", ["Lyle", "라일"], ["At the circuit’s start line he opens this lobby for you: verse, laps, bots and who may come in.", "경주장 출발선에서 이 로비를 열어 줘요. 구절, 바퀴 수, 봇, 누가 들어올지 고르면 돼요."]],
        ["repeat", ["The loop", "공중 한 바퀴"], ["Be right at the first arch of a lap and you go round it. A miss takes the muddy road beside it.", "바퀴마다 첫 문에서 맞히면 공중에서 한 바퀴 돌아요. 틀리면 옆의 진흙길로 가요."]],
        ["users", ["Choose at the top of the lobby", "로비 맨 위에서 고르세요"], ["The host or a co-host picks, and everybody goes together. Afterwards you are back in the same lobby. Alone, you choose it before you start.", "호스트나 공동 호스트가 고르면 모두 함께 가요. 끝나면 같은 로비로 돌아와요. 혼자 할 때는 시작하기 전에 골라요."]] ] },
      { h: ["How it goes", "이렇게 해요"], steps: [
        [["Choose your verses", "구절을 고르세요"], ["Read them once more under Preview passage.", "본문 미리보기에서 한 번 더 읽어 보세요."]],
        [["Type from GO", "시작하면 입력하세요"], ["Commas and capital letters don't matter. Only typed words count.", "쉼표나 대소문자는 상관없어요. 직접 입력한 말만 인정돼요."]],
        [["Reach the finish", "결승선까지"], ["Once every word is right, your round ends by itself. You can also press Finish and hand it in as it is.", "모든 단어가 맞으면 라운드가 저절로 끝나요. 완료를 누르면 지금 그대로 낼 수도 있어요."]] ] },
      { h: ["Who wins", "누가 이기나요"], rows: [
        ["check", ["Right words come first", "정확한 단어가 먼저예요"], ["The most words right wins the round. Speed only decides when two players are level.", "가장 많이 맞힌 사람이 라운드에서 이겨요. 똑같이 맞혔을 때만 빠르기로 정해요."]],
        ["clock", ["Nobody is cut off", "모두 끝까지 할 수 있어요"], ["When the first player hands in, the others still get at least {fv.grace} seconds, and always until the target time.", "첫 사람이 낸 뒤에도 나머지는 적어도 {fv.grace}초, 그리고 목표 시간까지는 계속할 수 있어요."]] ] },
      { h: ["Points for each round", "라운드 점수"], tiles: [
        ["{fv.p1}", ["for 1st place", "1등"]], ["{fv.p2}", ["for 2nd", "2등"]], ["{fv.p3}", ["for 3rd", "3등"]], ["{fv.p4}", ["for 4th", "4등"]], ["{fv.p5}", ["for 5th", "5등"]], ["{fv.rest}", ["for everyone else", "그다음 모두"]],
        ["+{fv.perfect}", ["with every word right", "모든 단어를 맞히면"]], ["+{fv.under}", ["for beating the target time", "목표 시간보다 빠르면"]] ],
        foot: ["The most points after the last round wins the match.", "마지막 라운드까지 점수가 가장 많은 사람이 경기에서 이겨요."] },
      { h: ["The race", "경주"], rows: [
        ["flag", ["{fv.tracks} tracks", "트랙 {fv.tracks}개"], ["Everyone in the room votes for one. Every lane is the same length.", "방에 있는 모두가 투표해요. 모든 레인의 길이는 같아요."]],
        ["garage", ["Any vehicle", "어떤 탈것이든"], ["A car, a skateboard or a hang glider: they all go the same speed. Only your typing moves you.", "자동차든 스케이트보드든 행글라이더든 속도는 같아요. 내가 입력한 만큼만 움직여요."]],
        ["user", ["Your best self", "최고의 나"], ["Playing alone, a see-through you repeats your best run on the same verses. More right words come first, then speed. You can switch it off before the race.", "혼자 할 때는 같은 구절에서 가장 잘했던 내가 투명한 모습으로 함께 달려요. 많이 맞힌 기록이 먼저고, 그다음이 빠르기예요. 시작하기 전에 끌 수 있어요."]] ] }
    ] },
  { id: "origin", icon: "book", name: ["Origin", "Origin"], pic: COVER("origin"), go: "origin.html",
    lead: ["All of Revelation, to read and to learn. No clock, no points, no hurry.", "요한계시록 전체를 읽고 익히는 곳이에요. 시간도 점수도 없으니 천천히 하세요."],
    blocks: [
      { h: ["Try it", "해 보세요"], play: "origin" },
      { h: ["How it goes", "이렇게 해요"], steps: [
        [["Pick a chapter and a version", "장과 번역본을 고르세요"], ["You can change them at any time.", "언제든지 바꿀 수 있어요."]],
        [["Choose how much is hidden", "얼마나 가릴지 고르세요"], ["At 0% you read. At 100% every word is covered. Levels A to G are exams on a group of chapters.", "0%는 그대로 읽기, 100%는 모든 단어를 가려요. 레벨 A부터 G까지는 여러 장을 묶은 시험이에요."]],
        [["Say it, then look", "말해 보고 확인하세요"], ["Say the covered word to yourself, then tap it to see if you were right.", "가려진 단어를 속으로 말해 본 다음, 눌러서 맞는지 보세요."]] ] },
      { h: ["The buttons", "버튼"], rows: [
        ["lock", ["Sealed", "Sealed"], ["Covers every word.", "모든 단어를 가려요."]],
        ["dice", ["Randomise", "무작위"], ["Covers other words.", "다른 단어를 가려요."]],
        ["chart", ["Word Count", "단어 수"], ["Shows how many words are under each cover.", "가려진 곳마다 단어가 몇 개인지 보여 줘요."]] ] },
      { h: ["Study together", "함께 공부하기"], rows: [
        ["users", ["Up to {room.origin} friends in one room", "한 방에 {room.origin}명까지"], ["Start a room beside the word Home and share its link. Everyone keeps their own page: own version, own level, own covered words.", "‘홈’ 옆의 버튼으로 방을 만들고 링크를 보내세요. 번역본, 레벨, 가려진 단어는 각자 자기 것 그대로예요."]],
        ["eye", ["See where your friends are", "친구가 어디를 보는지"], ["Their cursors stand on the same words on your page. Press a name to go where that friend is.", "친구의 커서가 내 화면의 같은 단어 위에 보여요. 이름을 누르면 그 친구가 있는 곳으로 가요."]],
        ["book", ["One shared page", "함께 보는 페이지"], ["The host or a co-host can switch it on. Then they turn the page for everyone, and a word one friend opens is open for all. Your own page waits for you.", "호스트나 공동 호스트가 켤 수 있어요. 그러면 모두를 위해 페이지를 넘기고, 한 친구가 연 단어는 모두에게 열려요. 내 페이지는 그대로 기다리고 있어요."]],
        ["lock", ["Friends' cursors", "친구들의 커서"], ["Turn them off at any time. Then nobody sees yours either.", "언제든지 끌 수 있어요. 그러면 내 커서도 아무에게도 안 보여요."]],
        ["heart", ["Your progress stays yours", "내 기록은 그대로"], ["Nothing a friend taps changes what you have learned.", "친구가 무엇을 눌러도 내가 익힌 기록은 바뀌지 않아요."]] ] }
    ] },
  { id: "where", icon: "search", name: ["What's that verse again?", "그 구절이 뭐였더라?"], pic: COVER("where"), go: "where.html",
    lead: ["Get to know where each verse stands: with points for being quick, or calmly, without a clock.", "말씀이 어디에 있는지 익히는 곳이에요. 빨리 찾아 점수를 모아도 되고, 시계 없이 차분하게 해도 돼요."],
    blocks: [
      { h: ["How it goes", "이렇게 해요"], steps: [
        [["Read the verse", "말씀을 읽으세요"], ["They come from the chapters you choose, {wh.round} a round unless you change it. Fewer chapters make it easier.", "내가 고른 장에서 나와요. 바꾸지 않으면 한 판은 {wh.round}절이에요. 장이 적을수록 쉬워요."]],
        [["Tap the chapter", "장을 누르세요"], ["If it isn't that one, you're told whether to look earlier or later, and what that chapter is about.", "그 장이 아니면 더 앞인지 뒤인지, 그 장이 무슨 내용인지 알려 줘요."]],
        [["Then the verse number", "그다음 절을 누르세요"], ["When it's found, the book opens at that page: the verse, and those around it. Read on as far as you like.", "찾으면 책이 그곳에서 펼쳐져요. 앞뒤 구절도 원하는 만큼 읽을 수 있어요."]] ] },
      { h: ["How hard", "난이도"], rows: [
        ["dot d-easy", ["Easy", "쉬움"], ["The chapter is given, you find the verse number.", "장은 알려 주고, 몇 절인지만 찾아요."]],
        ["dot d-medium", ["Medium", "보통"], ["You find both.", "장과 절을 모두 찾아요."]],
        ["dot d-hard", ["Hard", "어려움"], ["You see only a few words of the verse.", "구절에서 몇 단어만 보여 줘요."]] ] },
      { h: ["Points", "점수 모으기"], rows: [
        ["clock", ["Read in peace", "편하게 읽으세요"], ["The candle stands full while there's still something to read. A long verse gets more time, each of you in your own version.", "읽을 시간에는 초가 줄지 않아요. 긴 구절일수록, 각자 읽는 번역본에 맞춰 더 오래 기다려 줘요."]],
        ["star", ["Then it burns down", "그다음 초가 타요"], ["The exact place is worth {wp.top} points, and never less than {wp.half}. The right chapter with another verse number brings {wp.part}.", "정확한 자리는 {wp.top}점이에요. 늦어도 {wp.half}점은 받아요. 장만 맞으면 {wp.part}점이에요."]],
        ["plus", ["Several in a row", "연속으로 찾기"], ["Each one after the first brings {wp.run} more than the one before, up to {wp.runmax} extra. A miss takes nothing away.", "이어서 찾을 때마다 {wp.run}점씩 더 붙어요. 한 구절에 {wp.runmax}점까지예요. 틀려도 점수를 잃지 않아요."]],
        ["user", ["Your best self", "최고의 나"], ["Play alone and your own best round goes along beside you, on the same verses, just as hard.", "혼자 하면 같은 본문, 같은 난이도의 내 최고 기록이 옆에서 함께 가요."]],
        ["heart", ["The calm way", "차분하게"], ["No clock and no points. A wrong tap only shows you the way.", "시계도 점수도 없어요. 틀리면 길을 알려 줘요."]] ] },
      { h: ["With friends", "친구와 함께"], rows: [
        ["users", ["Up to {room.where} of you", "{room.where}명까지"], ["Choose Multiplayer and make a room, or join with a friend's code. Everybody gets the same verse.", "‘멀티플레이’를 골라 방을 만들거나 친구의 코드로 들어가세요. 모두 같은 말씀을 봐요."]],
        ["eye", ["One pick each", "한 번씩 골라요"], ["You see at once if you found it. A tick on a face means that friend did too. With points, the book opens for everybody together, then the table shows where you stand.", "고르면 바로 맞았는지 알 수 있어요. 얼굴에 체크가 붙으면 그 친구도 찾은 거예요. 점수를 모을 때는 책이 모두에게 함께 펼쳐지고, 이어서 점수표가 나와요."]],
        ["heart", ["Found together", "함께 찾아요"], ["What one of you finds, you all have. A round with points ends on the podium, all of you together. Everybody sees their own list.", "한 명이 찾으면 모두 찾은 거예요. 점수를 모으는 라운드는 시상대에서 모두 함께 끝나고, 각자 자기 목록을 봐요."]],
        ["bot", ["Bots play too", "봇도 함께해요"], ["Add them alone or in a room. They read first, then pick, and miss now and then.", "혼자일 때도, 방에서도 넣을 수 있어요. 봇도 먼저 읽고 골라요. 가끔 틀리기도 해요."]],
        ["crown", ["Host and co-hosts", "호스트와 공동 호스트"], ["They choose the verses, how hard it is, and points or the calm way. They start the round, and can go on if somebody is slow.", "본문과 난이도, 점수 모으기나 차분하게를 정하고 시작해요. 늦어지면 기다리지 않고 넘어갈 수도 있어요."]],
        ["heart", ["In teams", "팀으로"], ["Turn on teams in the lobby. The better average wins, by points or by how many found it. A team wins as one.", "로비에서 팀을 켜세요. 점수나 찾은 비율의 평균이 높은 팀이 이겨요. 팀은 하나로 이겨요."]],
        ["globe", ["Read in your own version", "번역본은 각자"], ["One of you can read in Korean and another in English.", "한 사람은 한국어로, 다른 사람은 영어로 읽어도 돼요."]] ] },
      { h: ["Good to know", "알아 두면 좋아요"], rows: [
        ["repeat", ["It comes back", "다시 나와요"], ["A verse you didn't find at the first tap returns a little later, and again the next day. One you did find comes back after {wh.g1}, {wh.g2}, {wh.g3}, {wh.g4} and {wh.g5} days.", "한 번에 찾지 못한 구절은 조금 뒤에, 그리고 다음 날 다시 나와요. 한 번에 찾은 구절은 {wh.g1}일, {wh.g2}일, {wh.g3}일, {wh.g4}일, {wh.g5}일 뒤에 나와요."]],
        ["trophy", ["Six achievements", "업적 여섯 가지"], ["You see how far along you are before each round. Alone and together both count.", "시작하기 전 화면에서 얼마나 왔는지 볼 수 있어요. 혼자 해도, 함께 해도 쌓여요."]],
        ["search", ["Hints", "힌트"], ["A hint leaves fewer numbers and tells you more. The verse then comes back the next day.", "힌트를 누르면 숫자가 줄고 단서가 나와요. 그 구절은 다음 날 다시 나와요."]],
        ["check", ["The same words twice", "똑같은 말씀"], ["Some verses stand in more than one place, word for word. Every one of those places is right.", "여러 곳에 똑같이 기록된 말씀이 있어요. 그중 어디를 골라도 맞아요."]],
        ["star", ["Places you know", "내가 아는 자리"], ["Each verse you find at the first tap fills its chapter a little.", "한 번에 찾은 구절마다 그 장이 조금씩 채워져요."]] ] }
    ] },
  { id: "together", icon: "users", name: ["Playing together", "함께하기"],
    lead: ["Friends in one room, each on their own device. We are one, whoever wins.", "각자 자기 기기로 한 방에 모여요. 누가 이겨도 우리는 하나예요."],
    blocks: [
      { show: "cast" },
      { h: ["Getting everyone in", "모두 모이기"], steps: [
        [["Make a room", "방을 만드세요"], ["Choose Multiplayer, then Create a match. In Impostor it's Create a room.", "멀티플레이에서 경기 만들기를 누르세요. 임포스터에서는 방 만들기예요."]],
        [["Invite", "초대하세요"], ["Send the invite, or tell friends the six letters and numbers of the room code.", "초대를 보내거나 여섯 자리 방 코드를 알려 주세요."]],
        [["Start", "시작하세요"], ["The host or a co-host starts when everyone is in.", "모두 들어오면 호스트나 공동 호스트가 시작해요."]] ] },
      { h: ["In the room", "방에서"], rows: [
        ["users", ["How many can play", "몇 명까지"], ["Up to {room.showdown} in Fast & Victorious, up to {room.stamp} in Stamp the Word, and {imp.min} to {room.impostor} in Impostor.", "빠른 승리는 {room.showdown}명까지, 말씀 도장은 {room.stamp}명까지, 임포스터는 {imp.min}명부터 {room.impostor}명까지예요."]],
        ["crown", ["Host and co-hosts", "호스트와 공동 호스트"], ["They start rounds and choose the settings. In the Host menu, the host shares the role or hands it over. If the host leaves, a co-host takes over, or else whoever has been there longest.", "라운드를 시작하고 설정을 정해요. 호스트는 호스트 메뉴에서 역할을 함께 맡기거나 넘겨줘요. 호스트가 나가면 공동 호스트가, 없으면 가장 오래 있던 사람이 이어받아요."]],
        ["signout", ["Leaving and closing", "나가기와 닫기"], ["Leave takes only you out, and the game goes on. The host or a co-host can also close the whole game: everyone leaves, and what you've earned stays.", "나가기를 누르면 나만 나가고 게임은 계속돼요. 호스트나 공동 호스트는 게임 전체를 닫을 수도 있어요. 모두 나가지만 얻은 것은 그대로 남아요."]],
        ["dots", ["From another page", "다른 페이지에서"], ["The three dots on “Return to Session” let you leave, hand over or close without going back in.", "‘세션으로 돌아가기’의 점 세 개를 누르면 방에 다시 들어가지 않고 나가거나, 호스트를 넘기거나, 닫을 수 있어요."]],
        ["clock", ["When nobody is there", "아무도 없을 때"], ["If nobody has moved, tapped or typed for {room.quiet} minutes, the lobby closes for everyone. It asks first, and any movement keeps it open. A round is never closed by this.", "{room.quiet}분 동안 아무도 움직이거나 누르거나 글자를 치지 않으면 로비가 닫혀요. 닫히기 전에 먼저 물어보고, 누구든 움직이면 계속 열려 있어요. 라운드 중에는 이 때문에 닫히지 않아요."]],
        ["hourglass", ["Coming in late", "늦게 왔다면"], ["You take a seat and watch. You play from the next match, and in Impostor from the next round.", "자리에 앉아 지켜보다가 다음 경기부터 함께해요. 임포스터는 다음 라운드부터예요."]],
        ["check", ["After a round", "라운드가 끝나면"], ["In Stamp and Fast & Victorious the results stay until everyone is ready, or the host goes on.", "말씀 도장과 빠른 승리에서는 모두 준비되거나 호스트가 넘길 때까지 결과가 그대로 있어요."]] ] },
      { h: ["Teams", "팀"], rows: [
        ["heart", ["Blue and Gold", "파랑 팀과 노랑 팀"], ["In Stamp, Fast & Victorious and “What's that verse again?”. The better average wins, so everybody counts and teams needn't be the same size. A team wins or loses as one.", "말씀 도장, 빠른 승리, ‘그 구절이 뭐였더라?’에서 할 수 있어요. 평균이 높은 팀이 이기니까 모두가 중요하고, 인원이 달라도 괜찮아요. 팀은 하나로 이기고 하나로 져요."]],
        ["users", ["Three to six teams", "세 팀에서 여섯 팀까지"], ["With more than ten in the room the lobby offers teams, and one press makes them even. The host can move anyone, and you can join another team yourself.", "방에 열 명이 넘으면 로비에서 팀을 권해요. 한 번 누르면 고르게 나뉘어요. 호스트는 누구든 옮길 수 있고, 나도 다른 팀에 들어갈 수 있어요."]] ] }
    ] },
  { id: "bots", icon: "bot", name: ["Bots", "봇"],
    lead: ["Company when friends are busy. A small robot stands beside every bot's name.", "친구들이 바쁠 때 함께해 줘요. 봇의 이름 옆에는 작은 로봇이 있어요."],
    blocks: [
      { h: ["Three levels", "세 가지 난이도"], rows: [
        ["dot d-easy", ["Easy", "쉬움"], ["A good match if you're just starting.", "이제 막 시작했다면 알맞아요."]],
        ["dot d-medium", ["Medium", "보통"], ["Plays about like an average player.", "보통 사람만큼 해요."]],
        ["dot d-hard", ["Hard", "어려움"], ["Plays about like a strong player. In Fast & Victorious it types very fast.", "잘하는 사람만큼 해요. 빠른 승리에서는 타자가 아주 빨라요."]] ] },
      { h: ["Good to know", "알아 두면 좋아요"], rows: [
        ["user", ["When you're alone", "혼자일 때"], ["Add up to {room.bots} bots without a room, in Stamp, Fast & Victorious and “What's that verse again?”", "말씀 도장, 빠른 승리, ‘그 구절이 뭐였더라?’에서는 방을 만들지 않고도 봇을 {room.bots}명까지 넣을 수 있어요."]],
        ["users", ["In a room", "방에서"], ["The host or a co-host adds them. In Impostor they can fill up a small group: a round needs {imp.min} players.", "호스트나 공동 호스트가 넣어요. 임포스터는 {imp.min}명부터라서 사람이 적을 때 도움이 돼요."]],
        ["chat", ["They talk in Impostor", "임포스터에서는 말도 해요"], ["Ask a bot about its clue, or say whom you suspect, and it answers from what was said in the round. Some say they are the Guardian or the Watchman, and not all of them are. No bot ever says the word.", "봇에게 단서를 물어보거나 누가 의심스러운지 말하면, 그 라운드에서 나온 말로 대답해요. 수호자나 파수꾼이라고 말하는 봇도 있지만, 모두 진짜는 아니에요. 봇은 단어를 절대 말하지 않아요."]],
        ["check", ["They play by the same rules", "규칙은 똑같아요"], ["They count as players, but not as people when shells are given out.", "플레이어로는 세지만, 조가비를 줄 때 사람 수에는 들어가지 않아요."]] ] }
    ] },
  { id: "review", icon: "calendar", name: ["Your verses and study plan", "내 구절과 공부 계획"], go: "review.html", there: ["Your verses", "내 구절"],
    lead: ["A verse you know by heart comes back, just before you'd forget it.", "외운 구절이 잊을 때쯤 다시 나와요."],
    blocks: [
      { h: ["Keep what you learned", "외운 구절 지키기"], steps: [
        [["Learn a verse", "구절을 외우세요"], ["Type a round from memory in Fast & Victorious, every word hidden. With every word right, its verses are added to Your verses. In 13 Universe, a verse counts too once you type all of it from memory.", "빠른 승리에서 모든 단어를 가린 채 한 라운드를 기억해서 써 보세요. 한 단어도 틀리지 않으면 그 구절이 ‘내 구절’에 더해져요. 13 유니버스에서도 말씀을 모두 기억해서 쓰면 더해져요."]],
        [["It comes back", "다시 나와요"], ["Type it from memory on the day it's due, about {rv.sit} verses a day. The rest can wait. Small spelling slips and spaces don't matter, and each of the Bible versions here counts.", "정해진 날에 기억해서 입력해요. 하루에 {rv.sit}절쯤이면 되고, 나머지는 다음에 해도 돼요. 작은 철자 실수와 띄어쓰기는 괜찮고, 여기 있는 어느 번역본으로 써도 맞아요."]],
        [["If it's nearly right", "거의 맞았다면"], ["A word or two out in a longer verse isn't a miss. It just comes back a little sooner.", "긴 구절에서 한두 단어가 다른 건 틀린 게 아니에요. 조금 더 일찍 다시 나와요."]],
        [["If you miss it", "틀렸다면"], ["No harm done. You try it once more at the end, and it comes back the next day. Trying earns shells even so; “I don't remember” shows you the verse and earns none.", "괜찮아요. 마지막에 한 번 더 해 보고, 다음 날 다시 나와요. 틀려도 써 보면 조가비를 받아요. ‘기억이 안 나요’를 누르면 구절을 보여 주고, 조가비는 없어요."]] ] },
      { h: ["Days until the next time", "다음에 다시 나올 때까지"], tiles: [
        ["{rv.g1}", ["day at first", "일, 처음에는"]], ["{rv.g2}", ["days", "일"]], ["{rv.g3}", ["days", "일"]], ["{rv.g4}", ["days", "일"]], ["{rv.g5}", ["days from then on", "일, 그 뒤로 계속"]] ], arrows: 1 },
      { h: ["The colours in a chapter", "장마다 있는 색"], rows: [
        ["check", ["Know it well", "잘 알아요"], ["Right from memory twice in a row.", "두 번 이어서 기억해 맞힌 구절이에요."]],
        ["clock", ["Getting there", "익히는 중"], ["On the way. A miss brings a verse back here, and it goes on from there.", "외우는 중이에요. 놓친 구절도 여기로 돌아와서 다시 시작해요."]] ] },
      { h: ["Study plan", "공부 계획"], rows: [
        ["flag", ["You name the passage and the date", "본문과 날짜를 정하세요"], ["Verses are shared out over your study days. Miss a day, and the plan works itself out again. If it will be tough, it says so and shows easier ways. A verse is added to Your verses once typed right.", "공부하는 날에 맞춰 구절을 나눠 줘요. 하루 빠져도 다시 맞춰 줘요. 벅찬 계획이면 알려 주고, 더 쉬운 길도 보여 줘요. 구절은 다 맞게 쓴 뒤에 ‘내 구절’에 더해져요."]],
        ["pencil", ["Or say it in your own words", "말하듯이 적어도 돼요"], ["Type which chapters, by when, how long a day and on which days into the box at the top. The plan below fills itself in, for you to check and save.", "맨 위 칸에 몇 장을 언제까지, 하루에 얼마나, 무슨 요일에 할지 적으면 아래 계획이 저절로 채워져요. 확인하고 저장하면 돼요."]],
        ["globe", ["13 Universe asks its verses", "13 유니버스에서 그 구절이 나와요"], ["With a whole chapter in your plan, 13 Universe asks its verses, from fishing to the race circuit. Change it on your plan, or with the quokka with the open book in Village Square.", "계획에 한 장이 통째로 들어 있으면 낚시부터 경주까지 13 유니버스 어디서나 그 구절이 나와요. 계획에 있는 스위치나 마을 광장에서 책을 펼친 쿼카에게서 바꿀 수 있어요."]],
        ["trophy", ["Mock tests at the end", "마지막은 모의시험"], ["In the last days you type the whole passage from memory.", "마지막 며칠은 본문 전체를 기억나는 대로 입력해요."]],
        ["turnoff", ["Only want the plan?", "계획만 보고 싶다면"], ["Switch off “Bring verses back for review” on Your verses or in Settings. What you learned is kept, and comes back when you switch it on again.", "‘내 구절’이나 설정에서 ‘외운 구절 복습하기’를 끄세요. 외운 구절은 그대로 남아 있고, 다시 켜면 또 나와요."]] ] }
    ] },
  { id: "shells", icon: "garage", name: ["Shells and My house", "조가비와 내 집"], go: "house.html", there: ["My house", "내 집"],
    lead: ["You get shells for playing, learning and coming back. Spend them in My house.", "게임하고, 배우고, 다시 오면 조가비를 모아요. 내 집에서 쓸 수 있어요."],
    blocks: [
      { show: "house" },
      { h: ["How to get shells", "조가비 모으는 방법"], shells: 1 },
      { h: ["What they're for", "어디에 쓰나요"], rows: [
        ["garage", ["Vehicles", "탈것"], ["For all your characters. They look different and go the same speed. Each has more colours to buy.", "내 캐릭터 모두가 탈 수 있어요. 모습은 달라도 속도는 같아요. 저마다 다른 색도 살 수 있어요."]],
        ["home", ["Furnishings", "꾸미기"], ["A rug, a beanbag, lights over the door. They stand in the garage of every character you play.", "러그, 빈백, 문 위의 전구. 어느 캐릭터를 고르든 그 차고에 놓여요."]],
        ["users", ["Friends' garages", "친구의 차고"], ["Open a friend's profile and visit their garage. If you wave, it shows up in their bell.", "친구 프로필을 열고 차고에 놀러 가 보세요. 손을 흔들면 친구 알림에 보여요."]],
        ["heart", ["Stickers and verses", "스티커와 말씀"], ["At a friend's garage you can leave one thing a day. What friends leave you hangs on your wall: tap it to see who and when, and keep it there, stash it or bin it.", "친구 차고에 하루에 하나씩 남길 수 있어요. 친구가 남긴 건 내 차고 벽에 붙어요. 누르면 누가 언제 줬는지 보이고, 그대로 두거나 보관하거나 버릴 수 있어요."]],
        ["heart", ["Accessories and colours", "소품과 색깔"], ["These belong to one character. Several accessories can be worn at once, and the skin has colours of its own. The wilder, the more they cost.", "한 캐릭터의 것이에요. 소품은 여러 개를 함께 할 수 있고, 몸 색도 바꿀 수 있어요. 특별한 색일수록 조가비가 더 들어요."]],
        ["repeat", ["The merchant in Village Square", "마을 광장의 상인"], ["Buys all your fish and sells what the shop has. Accessories you bought with shells can go back for half of what you paid. What you earned stays yours.", "물고기를 모두 사 주고, 가게에 있는 것도 팔아요. 조가비로 산 소품은 산 값의 절반에 되팔 수 있어요. 직접 얻은 것은 언제나 내 거예요."]],
        ["flag", ["The noticeboard in Village Square", "마을 광장의 게시판"], ["Three new jobs hang there every day, and a golden “!” floats over whoever has one for you. Take any, follow the light, and the one who asked gives you {sh.job} shells.", "날마다 새로운 일 세 가지가 붙어요. 부탁할 일이 있는 이웃 위에는 금빛 느낌표가 떠 있어요. 골라서 빛을 따라가고, 부탁한 이에게 전하면 조가비 {sh.job}개를 받아요."]],
        ["users", ["A job with friends", "친구와 함께하는 일"], ["A new one hangs there every Monday. Ask up to three friends, they can join any day of the week, and everybody gets the same. By yourself it’s a smaller one.", "월요일마다 새 일이 붙어요. 친구 세 명까지 부를 수 있고, 이번 주 언제든 함께할 수 있어요. 모두 똑같이 받아요. 혼자라면 조금만 해도 돼요."]],
        ["heart", ["Energised!", "기운 충전!"], ["A campfire, a pit stop or the well in 13 Universe does it, or a friend. Encourage yours from Home. For {sh.warmFor} hours, everything that pays shells pays {sh.warm} more. Again, and the time starts anew.", "친구의 응원을 받거나 13 유니버스의 모닥불이나 피트 같은 쉼터에서 쉬거나 산꼭대기 샘물을 마시면 돼요. 내 친구들은 홈에서 응원해요. {sh.warmFor}시간 동안 조가비를 받을 때마다 {sh.warm}개씩 더 받아요. 다시 충전하면 시간이 새로 시작돼요."]],
        ["music", ["Songs of the places", "장소의 노래"], ["Every place in 13 Universe has its own song, and reaching it for the first time makes the song yours. In your bag, the Musical Conch plays each place's own or the one you pick.", "13 유니버스는 곳곳마다 노래가 달라요. 처음 가면 그곳의 노래를 얻어요. 가방 속 노래하는 소라에서 장소마다 다른 노래를 듣거나, 하나를 골라 계속 들을 수 있어요."]],
        ["users", ["Change character", "캐릭터 바꾸기"], ["Tap your picture at the top right, then tap it once more. All {cast} are free.", "오른쪽 위 내 사진을 누르고, 한 번 더 누르세요. {cast}명 모두 무료예요."]] ] }
    ] },
  { id: "badges", icon: "medal", name: ["Badges", "배지"], go: "profile.html", there: ["your profile", "내 프로필"],
    lead: ["Small milestones for playing, learning and being together.", "게임하고, 배우고, 함께한 걸음마다 받는 작은 표시예요."],
    blocks: [
      { show: "badges" },
      { rows: [
        ["trophy", ["Achievements", "업적"], ["You earn each one once, and it stays on your profile. Hold a finger or rest the mouse on one to see how to get it.", "하나씩 한 번만 받고, 프로필에 계속 남아요. 길게 누르거나 마우스를 올리면 받는 방법이 나와요."]],
        ["medal", ["After a round", "라운드가 끝나면"], ["In Stamp and Fast & Victorious everybody gets a badge for that round, not only the winner. In a team it's the same one for all.", "말씀 도장과 빠른 승리에서는 이긴 사람만이 아니라 모두가 그 라운드의 배지를 받아요. 팀은 모두 같은 배지예요."]],
        ["star", ["A 3D background", "3D 배경"], ["Earn {bd.need} of a game's own achievements to open its 3D background. Choose it in Settings.", "게임마다 그 게임의 업적 {bd.need}개를 얻으면 3D 배경이 열려요. 설정에서 고르세요."]],
        ["heart", ["We are one!", "우리는 하나!"], ["The rarest one: finish any game with {all.people} people or more and no bots.", "가장 귀한 배지예요. 어떤 게임이든 봇 없이 {all.people}명 이상이 함께 끝까지 하세요."]] ] }
    ] }
];

function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
var ko = false;
function say(p){ return esc(p[ko ? 1 : 0]).replace(/\{([\w.]+)\}/g, function(m, k){ var n = (window.TPNumbers || {})[k]; return n === undefined ? m : n; }).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"); }
function num(s){ return say([s, s]); }
function ic(n){ var c = n.split(" "); return '<span class="hb-ic' + (c[1] ? " " + c[1] : "") + '"><span class="tp-ic tp-ic-' + c[0] + '" aria-hidden="true"></span></span>'; }
function part(id){ return PARTS.filter(function(p){ return p.id === id; })[0] || PARTS[0]; }

/* small pictures, made of what the games themselves show */
var SHOW = {
  fv: function(){
    return '<div class="hb-road">' + [["kangaroo", "motorbike", 60], ["turtle", "car", 32], ["koala", "skateboard", 6]].map(function(r){ return '<div><span style="left:' + r[2] + '%"><img src="avatars/' + r[0] + '.webp?v=10" alt="" loading="lazy"><img src="assets/house/' + r[0] + "-" + r[1] + '.webp" alt="" loading="lazy"></span></div>'; }).join("") + "</div>";
  },
  cast: function(){ return '<div class="hb-cast">' + ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "wallaby", "magpie"].map(function(a){ return '<img src="avatars/' + a + '.webp?v=10" alt="" loading="lazy">'; }).join("") + "</div>"; },
  house: function(){ return '<div class="hb-rooms">' + ["dolphin-on-skateboard", "kangaroo-on-motorbike"].map(function(a){ return '<img src="assets/house/' + a + '.webp" alt="" loading="lazy">'; }).join("") + "</div>"; },
  badges: function(){ return '<div class="hb-line hb-badges">' + ["st_first", "perfect", "imp_catch", "first_light", "all_one"].map(function(a){ return '<img src="badges/' + a + '.svg" alt="" loading="lazy">'; }).join("") + "</div>"; }
};
function block(b){ return '<section class="hb-block">' + inner(b) + "</section>"; }
function inner(b){
  var h = b.h ? "<h3>" + say(b.h) + "</h3>" : "";
  if (b.play) h += '<div class="hb-show hb-try" data-hb-try="' + b.play + '"></div>';   // handbook-try.js draws it
  if (b.show) h += '<div class="hb-show" aria-hidden="true">' + SHOW[b.show]() + "</div>";
  if (b.steps) h += '<ol class="hb-steps">' + b.steps.map(function(s){ return "<li><b>" + say(s[0]) + "</b><span>" + say(s[1]) + "</span></li>"; }).join("") + "</ol>";
  if (b.tiles) h += '<ul class="hb-tiles' + (b.arrows ? " hb-arrows" : "") + '">' + b.tiles.map(function(t){ return "<li><b>" + num(t[0]) + "</b> <span>" + say(t[1]) + "</span></li>"; }).join("") + "</ul>";
  if (b.rows) h += '<ul class="hb-rows">' + b.rows.map(function(r){ return "<li>" + ic(r[0]) + "<div><b>" + say(r[1]) + "</b><span>" + say(r[2]) + "</span></div></li>"; }).join("") + "</ul>";
  if (b.doors) h += '<ul class="hb-doors">' + b.doors.map(function(d){ var p = part(d[0]); return '<li><button type="button" data-hb-part="' + p.id + '"><img src="' + p.pic(ko) + '" alt="" loading="lazy" width="1280" height="720"><span><b>' + say(p.name) + "</b><span>" + say(d[1]) + "</span></span></button></li>"; }).join("") + "</ul>";
  if (b.shells && window.TPShells) h += window.TPShells.waysHTML("hb-pays", "hb-note");   // the buttons and the lines of My house
  // one side at a time, the first one first for everybody (the owner: "have a button for when you become impostor or civilian")
  if (b.sides) h += '<div class="tp-seg wide" role="group" aria-label="' + (ko ? "역할 고르기" : "Choose a side") + '">' + b.sides.map(function(x, i){ return '<button type="button" data-hb-side="' + x.id + '" aria-pressed="' + !i + '"' + (i ? "" : ' class="active"') + ">" + say(x.name) + "</button>"; }).join("") + "</div>" +
    b.sides.map(function(x, i){ return '<div class="tp-side" data-hb-of="' + x.id + '"' + (i ? " hidden" : "") + '><p class="hb-side">' + say(x.lead) + "</p>" + inner(x) + "</div>"; }).join("");
  if (b.foot) h += "<p>" + say(b.foot) + "</p>";
  return h;
}
return {
  PARTS: PARTS, part: part,
  list: function(k){ ko = k; return PARTS.map(function(p){ return { id: p.id, name: say(p.name), icon: ic(p.icon) }; }); },
  html: function(id, k){
    ko = k; var p = part(id);
    return (p.pic ? '<div class="hb-pic"><img src="' + p.pic(ko) + '" alt="" width="1280" height="720"></div>' : "") + '<p class="hb-lead">' + say(p.lead) + "</p>" + p.blocks.map(block).join("");
  },
  there: function(id, k){ ko = k; return say(part(id).there || part(id).name); }
};
})();
