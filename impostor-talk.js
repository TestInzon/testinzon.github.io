/* impostor-talk.js — Impostor's bots join the talk.
   ─────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "should we let bots to respond to the chat in impostor,
   responses depend on what was said in the chat". No AI service: ears (impostor-ears.js)
   say what a line means, a mind per bot says what it thinks of this round, and the answer
   comes from the lines below, in every reader's own language. Only the host's page runs it.

   THE RULE THAT KEEPS THE IMPOSTOR SAFE. Three steps, and only the first knows a role:
     1. mind()  what a bot holds to be true. A civilian knows the word. An impostor doesn't:
                it takes the word that the shown clues point at for it, like a person bluffing.
     2. plan()  who answers, with what kind of line, how soon. It never sees a mind or a role.
     3. line()  the words, out of the mind. The same list of lines for both roles.
   So how often, how fast and how surely a bot answers can't tell its role, and no line holds the
   word (they carry only names and clues everybody has seen). tests/talk.mjs plays thousands of
   debates and compares the two roles; tests/check-v2-bot-talk.js reads this file for it.

   A new moment of a round (a trial, another night role) goes into QUIET with a "later" and a "help"
   line of its own; until then bots say nothing in it. A new role stays inside think().

   Bots never crowd people out: one or two answer, at most FLOOD lines a debate, none in talk
   between friends, none twice in a round. Asked whether it is a bot, a bot says yes.           */
(function(root){
"use strict";
/* TUNABLE */
var FLOOD = 14, MINE = 5, WINDOW_MS = 20000;            /* lines by all bots in one debate; by one bot of its own accord (4 more when it is named); how long a line counts as "just now" */
var THINK = [900, 2300], PER_LETTER = 36, TYPE_TOP = 3600, APART = 1500;
var QUIET = { clues: "Clues", reveal: "Clues", vote: "Vote", steal: "Steal", night: "Night" }, SOFT = 4;   /* moments in which a bot only answers whoever speaks to it, and how many lines all bots have in one of them */
var OPEN = [3000, 15000];                               /* the first word of a debate, by a bot of its own accord */

/* ── The lines ── kind: { any, easy, medium, hard }, each [English, Korean].
   {name} the player it is about, {clue} that player's clue, {mine} the bot's own, {other} somebody else. */
var LINES = {
  deny: {
    any: [["it isn't me, honest", "정말 저 아니에요"], ["not me, I promise", "저는 진짜 아니에요"]],
    easy: [["what? no! it's not me", "네? 아니에요! 저 아니에요"], ["aw, why me? I didn't do anything", "아, 왜 저예요? 저 아무것도 안 했어요"]],
    medium: [["nope, you've got the wrong one", "아니에요, 잘못 짚으셨어요"], ["me? look at the other clues again", "저요? 다른 단서도 다시 보세요"]],
    hard: [["not me. a vote on me is a vote lost", "저 아니에요. 저를 찍으면 표만 버려요"], ["wrong track. that's what the impostor is hoping for", "헛다리예요. 임포스터가 바라는 게 그거죠"]]
  },
  denyClue: {
    any: [["“{mine}” fits, think about it", "“{mine}”, 맞는 단서예요. 잘 생각해 봐요"], ["read “{mine}” again, it does fit", "“{mine}” 다시 읽어 봐요, 진짜 맞아요"]],
    easy: [["but “{mine}” is a good clue, isn't it?", "그래도 “{mine}” 괜찮은 단서 아니에요?"]],
    medium: [["I said “{mine}” and I stand by it", "“{mine}”라고 했고, 지금도 그대로예요"]],
    hard: [["put “{mine}” beside your word. it holds", "“{mine}”를 단어 옆에 놓고 보세요. 딱 맞아요"]]
  },
  denyBack: {
    any: [["not me. I'd look at {name} instead", "저 아니에요. 차라리 {name}님을 보세요"], ["it isn't me, and {name}'s clue worries me more", "저 아니에요. 저는 {name}님 단서가 더 걸려요"]],
    easy: [["nooo, not me! what about {name}?", "아니에요, 저 말고요! {name}님은요?"]],
    medium: [["no. what did you make of {name}'s clue?", "아니에요. {name}님 단서는 어떻게 보셨어요?"]],
    hard: [["not me. compare my clue with {name}'s", "저 아니에요. 제 단서랑 {name}님 단서를 견줘 보세요"]]
  },
  denyAsk: {
    any: [["why me? what bothers you about “{mine}”?", "왜 저예요? “{mine}”가 어디가 걸려요?"]],
    easy: [["huh, what did I say wrong?", "어, 제가 뭘 잘못 말했어요?"]],
    medium: [["what makes you think so?", "왜 그렇게 생각하세요?"]],
    hard: [["give me a reason and I'll answer it", "이유를 말해 주시면 답할게요"]]
  },
  denyAgain: {
    any: [["still not me", "그래도 저 아니에요"], ["I can only say it again: it isn't me", "다시 말하지만 저 아니에요"]],
    easy: [["you really don't believe me, do you", "진짜 안 믿으시네요"]],
    medium: [["you've all said that now, and it's still wrong", "다들 그러시는데, 그래도 틀렸어요"]],
    hard: [["vote for me if you must, you'll see", "정 그러면 저를 찍으세요, 곧 아실 거예요"]]
  },
  /* about somebody else, against */
  doubtOdd: {
    any: [["hmm, “{clue}” felt off to me", "흠, “{clue}”가 저는 좀 이상했어요"], ["{name}'s clue doesn't go with mine", "{name}님 단서는 제 거랑 안 맞아요"], ["I keep coming back to {name}'s “{clue}”", "{name}님의 “{clue}”가 자꾸 걸려요"]],
    easy: [["“{clue}”? I don't get that one", "“{clue}”요? 저는 잘 모르겠던데요"], ["{name} maybe? just a feeling", "혹시 {name}님? 그냥 느낌이에요"]],
    medium: [["not sure about {name}, “{clue}” didn't sit right", "{name}님은 잘 모르겠어요. “{clue}”가 마음에 걸려요"], ["{name}'s clue sounds like a guess", "{name}님 단서는 찍은 것 같아요"]],
    hard: [["put “{clue}” beside the other clues. it's the odd one out", "“{clue}”를 다른 단서들 옆에 놓아 보세요. 혼자 달라요"], ["{name}. “{clue}” points somewhere else", "{name}님이요. “{clue}”는 다른 쪽을 가리켜요"]]
  },
  doubtLoose: {
    any: [["“{clue}” could be almost anything here", "“{clue}”는 여기 거의 다 해당돼요"], ["{name}'s clue is so broad, it says nothing", "{name}님 단서는 너무 넓어서 알 수 있는 게 없어요"]],
    easy: [["“{clue}” fits everything, no?", "“{clue}”는 다 맞지 않아요?"]],
    medium: [["“{clue}” is what I'd say if I didn't know the word", "단어를 몰랐다면 저도 “{clue}”라고 했을 거예요"]],
    hard: [["“{clue}” fits half the board. that's safe, a bit too safe", "“{clue}”는 여기 단어 절반에 맞아요. 안전하죠, 너무 안전해요"]]
  },
  doubtPass: {
    any: [["{name} gave no clue at all", "{name}님은 단서를 아예 안 주셨어요"]],
    easy: [["{name} didn't write anything, did they?", "{name}님은 아무것도 안 쓰셨죠?"]],
    medium: [["no clue from {name}. I'd like to know why", "{name}님은 단서가 없네요. 왜인지 궁금해요"]],
    hard: [["{name} left the clue empty. that's my reason", "{name}님은 단서를 비워 두셨어요. 그게 제 이유예요"]]
  },
  doubtVote: {
    any: [["{name} voted for {other}, and {other} was innocent", "{name}님이 {other}님을 찍었는데, {other}님은 시민이었어요"]],
    easy: [["didn't {name} vote for {other}? that was wrong", "{name}님이 {other}님을 찍지 않았어요? 그건 틀렸잖아요"]],
    medium: [["look who {name} voted for: {other}, who was innocent", "{name}님이 누굴 찍었나 보세요. {other}님, 시민이었어요"]],
    hard: [["{name}'s vote on {other} helped the impostors", "{name}님이 {other}님에게 던진 표는 임포스터를 도왔어요"]]
  },
  /* about somebody else, for */
  fine: {
    any: [["{name}'s clue fits mine", "{name}님 단서는 제 거랑 맞아요"], ["I trust {name}", "저는 {name}님을 믿어요"], ["“{clue}” is just what I had in mind", "“{clue}”, 저도 딱 그거 생각했어요"]],
    easy: [["{name} seems nice, I believe them", "{name}님은 믿음이 가요"], ["ooh, “{clue}” is a good one", "오, “{clue}” 좋은 단서예요"]],
    medium: [["“{clue}” makes sense to me, {name} is fine", "“{clue}”는 말이 돼요. {name}님은 괜찮아요"]],
    hard: [["{name} is clear for me. “{clue}” holds up", "{name}님은 제외할게요. “{clue}”는 탄탄해요"]]
  },
  unsureOf: {
    any: [["{name}? I can't tell yet", "{name}님요? 아직 모르겠어요"], ["{name} could go either way", "{name}님은 반반이에요"]],
    easy: [["hmm, {name}... I don't know", "음, {name}님... 잘 모르겠어요"]],
    medium: [["I'm still thinking about {name}", "{name}님은 아직 생각 중이에요"]],
    hard: [["not enough on {name} yet. “{clue}” says little", "{name}님은 아직 근거가 부족해요. “{clue}”만으로는요"]]
  },
  /* somebody has spoken against, or for, a third player */
  sameDoubt: {
    any: [["same, I was thinking of {name} too", "저도 {name}님 생각하고 있었어요"], ["yes, {name}'s clue bothers me as well", "네, 저도 {name}님 단서가 걸려요"]],
    easy: [["oh good, I thought it was only me! {name}, yes", "아, 저만 그런 줄 알았어요! {name}님 맞죠"]],
    medium: [["I'm with you on {name}", "{name}님은 저도 같은 생각이에요"]],
    hard: [["agreed, {name}. “{clue}” is the weak spot", "동의해요, {name}님. “{clue}”가 약한 부분이에요"]]
  },
  change: {
    any: [["good point. maybe it's {name} after all", "듣고 보니 그러네요. {name}님일 수도 있겠어요"], ["you've got me doubting {name} now", "그 말 들으니까 {name}님이 의심스러워졌어요"]],
    easy: [["oh! I hadn't seen that. {name}, then", "아! 그건 못 봤어요. 그럼 {name}님이네요"]],
    medium: [["fair point, I'm moving to {name}", "일리 있네요, {name}님 쪽으로 바꿀게요"]],
    hard: [["that changes things. {name} it is", "그럼 얘기가 달라지네요. {name}님으로 할게요"]]
  },
  noDoubt: {
    any: [["{name}? I don't think so, “{clue}” fits", "{name}님요? 아닌 것 같아요. “{clue}”는 맞는 단서예요"], ["I wouldn't go for {name}", "저라면 {name}님은 안 찍어요"]],
    easy: [["not {name}, I like their clue", "{name}님은 아닐 거예요. 단서가 마음에 들어요"]],
    medium: [["leave {name}, the clue is all right", "{name}님은 놔두죠, 단서 괜찮아요"]],
    hard: [["{name} isn't my pick. “{clue}” is too exact for a guess", "저는 {name}님 아니에요. 찍어서 “{clue}”가 나오긴 어려워요"]]
  },
  noTrust: {
    any: [["hm, I'm not so sure about {name}", "음, 저는 {name}님은 잘 모르겠어요"]],
    easy: [["really? I had a funny feeling about {name}", "정말요? 저는 {name}님이 좀 그랬는데"]],
    medium: [["I'd still keep an eye on {name}", "저는 그래도 {name}님을 지켜볼래요"]],
    hard: [["I wouldn't clear {name} yet, “{clue}” is thin", "{name}님을 빼기엔 일러요. “{clue}”가 약해요"]]
  },
  /* who is it? */
  who: {
    any: [["I think it's {name}", "저는 {name}님 같아요"], ["my guess is {name}", "제 생각엔 {name}님이에요"]],
    easy: [["um... {name}? don't be mad", "음... {name}님? 화내지 마세요"]],
    medium: [["I'd say {name}, because of “{clue}”", "저는 {name}님요, “{clue}” 때문에요"]],
    hard: [["{name}. “{clue}” is the one that doesn't fit", "{name}님요. “{clue}”만 안 어울려요"]]
  },
  whoOpen: {
    any: [["no idea yet. {name}, maybe?", "아직 모르겠어요. {name}님일까요?"], ["hard to say, I keep looking at {name}", "어렵네요. 자꾸 {name}님한테 눈이 가요"]],
    easy: [["I really can't tell! {name}?", "진짜 모르겠어요! {name}님?"]],
    medium: [["I'm between two, but {name} first", "둘 중에 고민인데, 먼저 {name}님요"]],
    hard: [["not certain, but I'd start with {name}", "확실하진 않지만 {name}님부터 볼래요"]]
  },
  /* are you the impostor? */
  role: {
    any: [["no, I know the word", "아니에요, 저 단어 알아요"], ["nope! would I have said “{mine}” otherwise?", "아니에요! 아니면 “{mine}”라고 했겠어요?"]],
    easy: [["me? no no no", "저요? 아니에요 아니에요"]],
    medium: [["no. ask me something harder", "아니에요. 더 어려운 걸 물어보세요"]],
    hard: [["no, and the impostor would say no too. so look at the clues", "아니에요. 임포스터도 아니라고 하겠죠. 그러니 단서를 보세요"]]
  },
  /* why that clue? */
  clueLoose: {
    any: [["I kept “{mine}” open on purpose, the impostor is reading too", "“{mine}”는 일부러 넓게 썼어요. 임포스터도 보고 있잖아요"], ["any closer than “{mine}” and I'd give it away", "“{mine}”보다 더 자세하면 다 들통나요"]],
    easy: [["it was the first thing I thought of", "제일 먼저 떠오른 거예요"]],
    medium: [["it's vague, I know. I didn't want to help the impostor", "좀 막연하죠. 임포스터를 도와주기 싫었어요"]],
    hard: [["broad is safer. a clue isn't a present for the impostor", "넓게 쓰는 게 안전해요. 임포스터에게 선물할 순 없죠"]]
  },
  clueTight: {
    any: [["say “{mine}” next to your word and you'll see", "단어 옆에 “{mine}”를 붙여 보면 아실 거예요"], ["“{mine}” is meant just the way it says", "“{mine}”, 말 그대로예요"]],
    easy: [["I just wrote what came to mind", "그냥 떠오르는 대로 썼어요"]],
    medium: [["it's the part I like best about it", "제가 제일 좋아하는 부분이라서요"]],
    hard: [["if you know the word, “{mine}” needs no explaining", "단어를 아시면 “{mine}”는 설명이 필요 없어요"]]
  },
  /* why did you say that? */
  whyOdd: {
    any: [["because “{clue}” doesn't go with my word", "“{clue}”가 제 단어랑 안 맞아서요"], ["“{clue}”, that's why. it sounds like a guess", "“{clue}” 때문에요. 찍은 것처럼 들려요"]],
    easy: [["it's just a feeling, “{clue}” sounded funny", "그냥 느낌이에요. “{clue}”가 이상하게 들렸어요"]],
    medium: [["the clue. everyone else is close together, {name} isn't", "단서요. 다들 비슷한데 {name}님만 달라요"]],
    hard: [["two reasons: “{clue}” is off, and nobody has explained it", "이유는 둘이에요. “{clue}”가 어긋나고, 설명이 없었어요"]]
  },
  whyLoose: {
    any: [["because “{clue}” would fit nearly every word here", "“{clue}”는 여기 단어 거의 다에 맞으니까요"]],
    easy: [["“{clue}” is so easy to say, that's all", "“{clue}”는 누구나 할 수 있는 말이라서요"]],
    medium: [["“{clue}” tells us nothing, so I wonder", "“{clue}”로는 알 수 있는 게 없어서 의심돼요"]],
    hard: [["whoever doesn't know the word stays broad, like “{clue}”", "단어를 모르면 “{clue}”처럼 넓게 쓰거든요"]]
  },
  whyPass: { any: [["there was no clue from {name}, what else can I go by?", "{name}님은 단서가 없었어요. 그것 말고 뭘 보겠어요?"], ["no clue at all. I'd want to hear one", "단서가 아예 없잖아요. 하나라도 듣고 싶어요"]] },
  whyVote: { any: [["because of the vote for {other}, who was innocent", "{other}님을 찍었는데, {other}님은 시민이었잖아요"], ["remember who voted for {other}? {name}", "누가 {other}님을 찍었는지 기억나요? {name}님이에요"]] },
  whyNone: {
    any: [["just a feeling, really", "사실 그냥 느낌이에요"], ["I went by the clues", "단서를 보고 그랬어요"]],
    hard: [["process of elimination", "하나씩 지워 본 거예요"]]
  },
  /* the word */
  word: {
    any: [["nice try! I'm not saying it", "에이, 말 안 해요!"], ["if I say it here, the impostor wins", "여기서 말하면 임포스터가 이겨요"], ["I won't say yes or no to any word", "어떤 단어든 맞다 아니다 말 안 할래요"]],
    easy: [["hehe, that's a secret", "헤헤, 비밀이에요"], ["shh! not in the chat", "쉿! 채팅에서는 안 돼요"]],
    medium: [["it's on your card, not in the chat", "카드에 있지, 채팅엔 없어요"]],
    hard: [["who asks for the word is worth a second look", "단어를 묻는 사람은 한 번 더 봐야죠"]]
  },
  /* votes */
  voteYes: {
    any: [["okay, {name} it is", "좋아요, {name}님으로 해요"], ["I'll vote for {name} too", "저도 {name}님 찍을게요"]],
    easy: [["{name}? okay, I'm in", "{name}님요? 네, 저도요"]],
    medium: [["fine by me, {name}", "저도 좋아요, {name}님"]],
    hard: [["{name} was my pick anyway", "저도 원래 {name}님이었어요"]]
  },
  voteOther: {
    any: [["I'd rather vote for {name}", "저는 {name}님을 찍고 싶어요"], ["my vote goes to {name}", "제 표는 {name}님이에요"]],
    easy: [["can we do {name} instead?", "{name}님으로 하면 안 돼요?"]],
    medium: [["not my pick. I'm on {name}", "저는 달라요. {name}님이에요"]],
    hard: [["one moment, look at {name} before you vote", "잠깐만요, 투표 전에 {name}님을 한번 보세요"]]
  },
  voteReady: {
    any: [["ready when you are", "저는 준비됐어요"], ["okay, let's vote", "좋아요, 투표해요"]],
    easy: [["already? okay!", "벌써요? 좋아요!"]],
    medium: [["I've made up my mind", "저는 정했어요"]],
    hard: [["I've heard enough, let's vote", "들을 만큼 들었어요. 투표하죠"]]
  },
  /* the writer has spoken for themselves */
  believe: {
    any: [["I believe you, {name}", "{name}님 믿어요"], ["okay {name}, that sounds right", "네, {name}님 말이 맞는 것 같아요"]],
    easy: [["aw, I believe you {name}", "에이, {name}님 믿어요"]],
    medium: [["fair enough, {name}", "그렇군요, {name}님"]],
    hard: [["that fits “{clue}”. all right, {name}", "“{clue}”랑도 맞네요. 알겠어요, {name}님"]]
  },
  doubtYou: {
    any: [["hm, everybody says that, {name}", "음, 다들 그렇게 말해요, {name}님"], ["then tell us a bit about “{clue}”, {name}", "그럼 “{clue}” 이야기 좀 해 주세요, {name}님"]],
    easy: [["are you sure, {name}?", "정말이에요, {name}님?"]],
    medium: [["I want to believe you {name}, but “{clue}”...", "믿고 싶은데요, {name}님, “{clue}”가 좀..."]],
    hard: [["the impostor would say the same, {name}", "임포스터도 똑같이 말할걸요, {name}님"]]
  },
  hearYou: {
    any: [["okay, noted, {name}", "네, 알겠어요, {name}님"], ["maybe. what do you think of the others, {name}?", "그럴 수도요. {name}님은 다른 분들 어떻게 보세요?"]],
    hard: [["maybe so. who else, then?", "그럴 수도 있죠. 그럼 누구일까요?"]]
  },
  /* somebody trusts this bot */
  trusted: {
    any: [["thanks! it really isn't me", "고마워요! 진짜 저 아니에요"], ["finally, somebody gets it", "드디어 알아주시네요"]],
    easy: [["yay, thank you!", "와, 고마워요!"]],
    medium: [["thank you, now let's find the real one", "고마워요, 이제 진짜를 찾아봐요"]],
    hard: [["thanks. that leaves more time for the others", "고마워요. 그럼 다른 분들을 더 볼 수 있겠네요"]]
  },
  stand: {
    any: [["maybe, but I'll stay with it", "그럴 수도 있지만 전 그대로예요"], ["you may be right, I'm only going by the clues", "맞을 수도 있어요. 저는 단서만 보고 하는 말이에요"]],
    easy: [["oh. are you sure?", "어, 정말요?"]],
    hard: [["then tell me who fits better", "그럼 누가 더 의심스러운지 말해 주세요"]]
  },
  nod: { any: [["exactly", "그렇죠"], ["glad you see it too", "같은 생각이라 다행이에요"], ["right?", "그렇죠?"]] },
  musing: { any: [["it's a tricky one this time", "이번 판은 어렵네요"], ["me neither, to be fair", "사실 저도 모르겠어요"], ["let's go through the clues once more", "단서를 하나씩 다시 봐요"]] },
  /* somebody accused me and it was somebody else the bot has in mind; small talk */
  hello: {
    any: [["hi {name}!", "안녕하세요, {name}님!"], ["hello! good to see you", "안녕하세요! 반가워요"], ["hey {name}, ready to play?", "{name}님, 오셨네요! 한 판 할까요?"]],
    easy: [["hiii!", "안녕하세요오!"]], medium: [["hey there", "반가워요"]], hard: [["evening, detectives", "안녕하세요, 탐정님들"]]
  },
  howami: {
    any: [["all good here, and you?", "잘 지내요. {name}님은요?"], ["good, thanks! ready for a round", "좋아요, 고마워요! 한 판 할 준비 됐어요"]],
    easy: [["great! I love this game", "아주 좋아요! 이 게임 재밌어요"]], hard: [["can't complain. I'm here to find an impostor", "좋아요. 임포스터 찾으러 왔죠"]]
  },
  bye: { any: [["bye {name}, thanks for playing!", "잘 가요, {name}님! 같이 해서 즐거웠어요"], ["see you next time!", "다음에 또 봐요!"], ["take care!", "조심히 들어가세요!"]] },
  welcome: { any: [["you're welcome!", "천만에요!"], ["anytime", "언제든지요"], ["no worries", "별말씀을요"]] },
  noWorry: { any: [["no worries at all", "괜찮아요, 괜찮아요"], ["it happens!", "그럴 수도 있죠!"], ["all forgiven", "신경 쓰지 마세요"]] },
  haha: { any: [["haha", "하하"], ["that got me too", "저도 웃었어요"], ["hehe", "헤헤"]] },
  praised: {
    any: [["thank you! you too", "고마워요! {name}님도요"], ["thanks, that was fun", "고마워요, 재밌었어요"]],
    easy: [["aww, thank you!", "앗, 고마워요!"]], medium: [["thanks, well played yourself", "고마워요, {name}님도 잘하셨어요"]], hard: [["thank you. it was a close one", "고마워요. 아슬아슬했어요"]]
  },
  praiseAll: { any: [["good round everyone", "다들 잘했어요"], ["well played!", "잘했어요!"], ["that was a good one", "이번 판 좋았어요"]] },
  teased: {
    any: [["hey, I'm doing my best!", "저도 열심히 하고 있어요!"], ["ouch. wait for the next round", "아야. 다음 판에 두고 봐요"], ["fair, I've had better rounds", "인정해요. 더 잘한 판도 있었는데"]],
    easy: [["I'm still learning, okay?", "아직 배우는 중이라고요"]], medium: [["ha, we'll see about that", "하하, 두고 보죠"]], hard: [["bold words. let's see who gets caught", "자신 있으시네요. 누가 걸리나 볼까요"]]
  },
  bot: { any: [["yes, I'm a bot! I still want to win", "네, 저 봇이에요! 그래도 이기고 싶어요"], ["I am, that's what the little robot by my name says", "네, 이름 옆에 작은 로봇이 있잖아요"], ["a bot, yes. I only know what's on the clues, like you", "네, 봇이에요. 저도 단서만 보고 해요"]] },
  start: { any: [["ready!", "준비됐어요!"], ["let's go!", "가요!"], ["whenever you are", "언제든지요"]], easy: [["yes yes, let's start", "네네, 시작해요"]] },
  more: { any: [["yes, one more!", "좋아요, 한 판 더!"], ["I'm in", "저도 할래요"], ["sure, I want another go", "네, 저도 한 번 더 하고 싶어요"]] },
  helpDebate: { any: [["now we talk about the clues, then everyone votes for who doesn't know the word", "지금은 단서를 두고 얘기하고, 그다음에 단어를 모르는 사람을 투표로 골라요"], ["say whose clue doesn't fit your word, but don't say the word itself", "누구 단서가 단어랑 안 맞는지 말해 보세요. 단어는 말하면 안 돼요"]] },
  helpLobby: { any: [["everyone gets the same word but the impostor. write a short clue, talk, then vote", "임포스터만 빼고 모두 같은 단어를 받아요. 짧은 단서를 쓰고, 얘기하고, 투표해요"], ["give a hint about the word without saying it. “How to play” shows the rest", "단어를 말하지 않고 힌트만 주세요. 자세한 건 게임 방법에 있어요"]] },
  /* the chat is open all round long, but a debate has its own time */
  laterClues: {
    any: [["let me see all the clues first", "단서를 다 보고 나서 말할게요"], ["too early to say, the clues come first", "아직 일러요. 단서부터 봐야죠"], ["ask me again in the debate", "토론 때 다시 물어봐 주세요"]],
    easy: [["hmm, I don't know yet", "음, 아직 모르겠어요"]], medium: [["clues first, then I'll talk", "단서 먼저, 얘기는 그다음에요"]], hard: [["patience. the clues will tell", "조금만요. 단서가 말해 줄 거예요"]]
  },
  laterVote: { any: [["I've said my piece, now we vote", "할 말은 다 했어요. 이제 투표해요"], ["go with what you saw in the clues", "단서에서 본 대로 하세요"], ["let's see how the votes fall", "투표가 어떻게 되나 봐요"]] },
  laterNight: { any: [["let's talk about it in the morning", "아침에 얘기해요"], ["shh, it's night. tomorrow!", "쉿, 밤이에요. 내일요!"], ["ask me when the sun is up", "해 뜨면 물어봐 주세요"]] },
  laterSteal: { any: [["shh, let them guess first", "쉿, 먼저 맞혀 보라고 해요"], ["I can't look, it all comes down to this", "못 보겠어요. 이걸로 결판나요"], ["not a word now, they're guessing", "지금은 말 아껴요. 맞히는 중이에요"]] },
  helpClues: { any: [["write a short clue about your word, but not the word itself", "단어에 대한 짧은 단서를 써요. 단어 자체는 쓰면 안 돼요"]] },
  helpVote: { any: [["pick the one whose clue doesn't fit the word", "단서가 단어랑 안 맞는 사람을 골라요"]] },
  helpSteal: { any: [["whoever was caught gets a guess at the word. right means they win", "잡힌 사람이 단어를 맞혀요. 맞히면 그 사람이 이겨요"]] },
  helpNight: { any: [["just wait for the morning, then come new clues", "아침까지 기다리면 돼요. 그다음에 새 단서를 써요"]] },
  called: { any: [["yes? I'm here", "네? 저 여기 있어요"], ["yes, {name}?", "네, {name}님?"], ["mm? what is it?", "음? 왜요?"]] },
  lost: { any: [["sorry, I didn't get that one. I only know this game", "죄송해요, 잘 못 알아들었어요. 저는 이 게임밖에 몰라요"], ["hm, I don't know what to say to that", "음, 그건 뭐라고 해야 할지 모르겠어요"], ["I'm only good at clues, sorry", "저는 단서밖에 몰라요, 죄송해요"]] },
  /* after the round, when everybody knows */
  wasMe: { any: [["it was me, and you nearly had me", "맞아요, 저였어요. 거의 들킬 뻔했어요"], ["guilty! I was so nervous", "네, 저예요! 얼마나 떨렸는데요"]], hard: [["all part of the plan", "다 계획대로였죠"]] },
  wasntMe: { any: [["I told you it wasn't me!", "저 아니라고 했잖아요!"], ["see? innocent all along", "봤죠? 저는 처음부터 시민이었어요"]] },
  itWas: { any: [["it was {name}! I should have seen it", "{name}님이었어요! 알아챘어야 했는데"], ["{name}, all along", "처음부터 {name}님이었네요"]] },
  whyVoted: { any: [["I went by the clues, and I was wrong now and then", "단서만 보고 했어요. 틀릴 때도 있죠"], ["your clue threw me, sorry!", "단서가 헷갈렸어요, 미안해요!"]] },
  fooled: { any: [["thank you, I practised", "고마워요, 연습 많이 했어요"], ["hehe, sorry about that", "헤헤, 미안해요"]] }
};
var KEY = "imp.tk.";
function eachLine(fn){ Object.keys(LINES).forEach(function(k){ Object.keys(LINES[k]).forEach(function(v){ LINES[k][v].forEach(function(l, i){ fn(KEY + k + "." + v[0] + i, l, k, v); }); }); }); }

/* ── plan: who answers, with what, how soon. It knows nothing of roles, words or minds. ──
   T: { bots: [ids that may speak], people: n, phase, log: [{ at, from, bot, to }], spoke: { id: n }, denied: { id: n }, once: {} }
   Returns [{ pid, kind, about, sure }]: kind is what sort of line is due, about whom; the mind fills it in. */
function plan(T, h, m, rnd){
  var out = [], act = h.act, bots = T.bots.filter(function(b){ return b !== m.from; }), debate = T.phase === "debate", results = T.phase === "results";
  var may = function(p){ return rnd() < p; }, byBot = !!m.bot, busy = [];
  var put = function(pid, kind, about, how){ if (pid && bots.indexOf(pid) !== -1 && busy.indexOf(pid) === -1){ busy.push(pid); out.push({ pid: pid, kind: kind, about: about || null, sure: rnd(), luck: rnd(), named: how === "named", from: m.from }); } };
  /* whoever has said least speaks next, else by lot */
  var free = function(){ var l = bots.filter(function(b){ return busy.indexOf(b) === -1 && h.who.indexOf(b) === -1 && (T.spoke[b] || 0) < MINE; }); if (!l.length) return null;
    var least = Math.min.apply(null, l.map(function(b){ return T.spoke[b] || 0; })), pool = l.filter(function(b){ return (T.spoke[b] || 0) <= least + 1; }); return pool[Math.floor(rnd() * pool.length)]; };
  var one = function(kind, p, about, how){ if (may(p)) put(free(), kind, about, how); };   /* how "named": somebody waits for this answer, so it comes even when the bots have just talked a lot */
  var named = h.who.filter(function(id){ return bots.indexOf(id) !== -1; }), called = (h.named || []).filter(function(id){ return bots.indexOf(id) !== -1; }), about = h.who[0] || null;
  if (byBot){   /* bots talk with each other a little: one answer to being named, never an answer to an answer */
    if (debate && !m.answer && act === "accuse" && named.length && may(0.45)) put(named[0], "deny", m.from, "named");
    return out;
  }
  /* friends talking to each other */
  var folk = T.log.filter(function(x){ return !x.bot && m.at - x.at < 12000; }).map(function(x){ return x.from; }).filter(function(x, i, a){ return a.indexOf(x) === i; }).length;
  var between = h.human.length > 0 && !named.length && ["accuse", "trust", "vote", "agree", "disagree"].indexOf(act) === -1 || folk > 1 && !named.length && !called.length && ["accuse", "trust", "vote", "askwho", "askword", "help", "askbot", "tease"].indexOf(act) === -1 && !h.q;
  if (h.heavy) return out;
  if (between) return out;
  var alone = T.people <= 1, chime = alone ? 0.75 : folk > 1 ? 0.3 : 0.5;
  if (act === "none"){ if (called.length && !T.once["lost" + called[0]]) put(called[0], "lost", m.from, "named"); return out; }
  if (QUIET[T.phase]){   /* clues, vote, night: only whoever is spoken to, one answer, and nothing about who it could be */
    var told = T.phase === "steal";   /* somebody has been caught, and everybody knows who */
    var to = named[0] || called[0] || (alone && !h.human.length && (h.q || ["greet", "howareyou", "askbot", "help", "askword"].indexOf(act) !== -1) ? free() : null);
    var said = { accuse: named.length && !told ? "denyShort" : "later", askrole: told ? "later" : "role", askword: "word", trust: named.length && !told ? "trusted" : "later", call: "called", greet: "hello", howareyou: "howami", thanks: "welcome", sorry: "noWorry", askbot: "bot", tease: "teased", praise: "praised", help: "help" + QUIET[T.phase], bye: "bye", laugh: "", agree: "", disagree: "", ready: "", again: "" }[act];
    if (to) put(to, said === undefined ? "later" + QUIET[T.phase] : said === "later" ? "later" + QUIET[T.phase] : said, m.from, "named");
    out = out.filter(function(s){ return s.kind; });
    return out;
  }
  if (act === "call"){ put(named[0], "called", m.from, "named"); return out; }
  if (debate){
    if (act === "accuse" || act === "vote"){
      named.slice(0, 2).forEach(function(b){ put(b, "deny", m.from, "named"); });
      h.who.filter(function(id){ return id !== m.from; }).slice(0, 1).forEach(function(id){ one(act === "vote" ? "voteOn" : "against", named.length ? chime * 0.55 : chime, id); if (named.length !== 1) one(act === "vote" ? "voteOn" : "against", chime * 0.3, id); });
      if (act === "vote" && !h.who.length) one("voteReady", 0.6);
      if (act === "accuse" && !h.who.length) one("who", chime);
    } else if (act === "trust"){
      if (named.length) put(may(0.75) ? named[0] : null, "trusted", m.from, "named");
      if (about && about !== m.from) one("for", named.length ? chime * 0.4 : chime * 0.8, about);
    } else if (act === "selfdefend") one("onYou", chime, m.from);
    else if (act === "askwho"){ if (named.length === 1 && h.by !== "clue"){ put(named[0], "who", null, "named"); one("who", 0.25); } else if (h.who.length > 1){ one("choose", 0.95, h.who, "named"); one("choose", 0.3, h.who); } else { one("who", 0.97, null, "named"); one("who", 0.5); } }
    else if (act === "askrole"){ if (named.length) named.slice(0, 2).forEach(function(b){ put(b, "role", m.from, "named"); }); else if (!h.who.length) one("role", 0.7, m.from, "named"); }
    else if (act === "askclue"){ if (named.length) put(named[0], "clue", m.from, "named"); else if (about) one("for", chime * 0.4, about); }
    else if (act === "why"){ if (named.length) put(named[0], "why", m.from, "named"); }
    else if (act === "askword"){ if (named.length || called.length) put(named[0] || called[0], "word", m.from, "named"); else one("word", 0.9, m.from, "named"); }
    else if (act === "agree"){ if (T.last && may(0.14)) put(T.last, "nod", m.from); }
    else if (act === "disagree"){ if (T.last && m.at - T.lastAt < WINDOW_MS && may(0.55)) put(T.last, "stand", m.from); }
    else if (act === "unsure") one(may(0.5) ? "who" : "musing", chime * 0.55);
    if (out.length || ["accuse", "vote", "trust", "selfdefend", "askwho", "askrole", "askclue", "why", "askword", "agree", "disagree", "unsure"].indexOf(act) !== -1) return out;
  } else {
    if (results && ["accuse", "askrole", "trust", "selfdefend"].indexOf(act) !== -1){ if (named.length) put(named[0], "after", m.from, "named"); return out; }
    if (results && act === "askwho"){ one("itWas", 0.8); return out; }
    if (results && act === "why"){ if (named.length || h.q) put(named[0] || free(), "whyVoted", m.from, named.length ? "named" : ""); return out; }
    if (["accuse", "trust", "selfdefend", "askwho", "askclue", "why", "vote", "agree", "disagree", "unsure"].indexOf(act) !== -1){ if (named.length && h.q) put(named[0], "lost", m.from, "named"); return out; }
    if (act === "askrole"){ if (named.length) put(named[0], "start", m.from, "named"); return out; }
    if (act === "askword") return out;
  }
  /* small talk, wherever the chat is open */
  var small = { greet: ["hello", 0.95, 0.3], howareyou: ["howami", 0.95, 0.15], bye: ["bye", 0.75, 0.2], thanks: ["welcome", 0.4, 0], sorry: ["noWorry", 0.4, 0], laugh: ["haha", 0.15, 0], praise: [results || named.length ? (named.length ? "praised" : "praiseAll") : "praised", alone ? 0.85 : 0.45, 0.1],
    tease: ["teased", 0.6, 0], askbot: ["bot", 0.95, 0], ready: ["start", 0.5, 0.15], again: ["more", 0.8, 0.35], help: [debate ? "helpDebate" : "helpLobby", 1, 0] }[act];
  if (!small) return out;
  if (debate && (act === "laugh" || act === "greet" || act === "ready")) small = [small[0], small[1] * 0.6, 0];
  if (h.human.length && !named.length) return out;
  if (named.length) put(small[1] > 0.3 ? named[0] : null, small[0], m.from, "named");
  else { one(small[0], small[1], m.from, act === "help" || act === "askbot" ? "named" : ""); one(small[0], small[2], m.from); }
  return out;
}
/* Is there room for one more bot line? People come first. */
function room4(T, now, named){
  var lately = T.log.filter(function(x){ return now - x.at < WINDOW_MS; }), bots = lately.filter(function(x){ return x.bot; }).length, people = lately.length - bots;
  if (T.lines >= (T.phase === "debate" ? FLOOD : QUIET[T.phase] ? SOFT : 1e9)) return false;
  return bots < Math.max(2, people + 1) + (named ? 2 : 0);
}

/* ── line: the words, out of the mind ──
   M: { target, second, views: { id: "doubt" | "fine" | "unsure" }, level }.   P: public facts, the same for everybody:
   { name(id), clue(id) → { t, k } or null, loose(id), badVote(id) → name or "", impostors (only once shown) } */
function choose(kind, level, used, rnd){
  var set = LINES[kind], list = [];
  ["any", level].forEach(function(v){ (set[v] || []).forEach(function(l, i){ var k = KEY + kind + "." + v[0] + i; if (!used[k]){ list.push(k); if (v === level) list.push(k); } }); });   /* its own voice counts double */
  return list.length ? list[Math.floor(rnd() * list.length)] : null;
}
var TALKED = {};   /* English and Korean by key, to know whether a line needs a clue */
eachLine(function(k, l){ TALKED[k] = l; });
function against(id, P, luck){ return !P.clue(id) ? "Pass" : P.badVote(id) && luck < 0.35 ? "Vote" : P.loose(id) && luck < 0.7 ? "Loose" : "Odd"; }
/* What was said may move a bot: the better it goes with its own view, the likelier. The same chances for both roles. */
function moved(M, id, how, luck){
  if (M.target === id || how.spent) return false;   /* the same person saying it again adds nothing */
  var p = (M.views[id] === "doubt" ? 0.45 : M.views[id] === "unsure" ? 0.22 : 0.08) + (how.reason ? 0.14 : 0) + Math.max(0, how.voices - 1) * 0.14;
  return luck < p * (how.bot ? 0.35 : 1) * (M.level === "easy" ? 1.3 : M.level === "hard" ? 0.8 : 1);
}
function turn(M, id){ if (M.target !== id){ M.second = M.target; M.target = id; } M.views[id] = "doubt"; }
function line(M, step, P, used, rnd, how){
  var kind = step.kind, about = step.about, k = "", pid = step.pid, own = P.clue(pid), view = function(id){ return id === M.target ? "doubt" : M.views[id] || "unsure"; };
  how = how || { voices: 1 };
  if (kind === "denyShort") k = (how.denied || 0) > 1 ? "denyAgain" : "deny";
  else if (kind === "deny"){ var n = how.denied || 0, back = M.target && M.target !== pid ? M.target : null, l = step.luck;
    if (n > 1) k = "denyAgain"; else if (l < 0.3) k = "deny"; else if (l < 0.55 && own) k = "denyClue"; else if (l < 0.82 && back && back !== about){ k = "denyBack"; about = back; } else k = own ? "denyAsk" : "deny"; }
  else if (kind === "open"){ if (step.luck < how.doubts && M.target){ about = M.target; k = "doubt" + against(about, P, step.sure); } else { about = how.fine; k = "fine"; } }
  else if (kind === "against"){ if (M.target === about) k = step.luck < 0.5 ? "sameDoubt" : "doubt" + against(about, P, step.sure); else if (moved(M, about, how, step.luck)){ turn(M, about); k = "change"; } else k = view(about) === "fine" ? "noDoubt" : view(about) === "doubt" ? "sameDoubt" : "unsureOf"; }
  else if (kind === "for") k = view(about) === "doubt" ? "noTrust" : view(about) === "fine" ? "fine" : "unsureOf";
  else if (kind === "onYou") k = view(about) === "doubt" ? "doubtYou" : view(about) === "fine" ? "believe" : "hearYou";
  else if (kind === "who"){ about = M.target; k = !about ? "musing" : step.sure < (M.level === "easy" ? 0.55 : M.level === "medium" ? 0.35 : 0.2) ? "whoOpen" : step.luck < 0.35 ? "doubt" + against(about, P, step.sure) : "who"; }
  else if (kind === "choose"){ about = about.slice().filter(function(x){ return x !== pid; }).sort(function(a, b){ var w = { doubt: 0, unsure: 1, fine: 2 }; return (a === M.target ? -1 : w[view(a)]) - (b === M.target ? -1 : w[view(b)]); })[0]; k = view(about) === "fine" ? "noDoubt" : "who"; if (k === "who") M.views[about] = "doubt"; }
  else if (kind === "voteOn"){ if (M.target === about || moved(M, about, how, step.luck)){ turn(M, about); k = "voteYes"; } else if (M.target && M.target !== pid){ about = M.target; k = "voteOther"; } else k = "voteReady"; }
  else if (kind === "clue") k = !own ? "lost" : P.loose(pid) ? "clueLoose" : "clueTight";
  else if (kind === "why"){ var x = M.said; if (!x || x.id === step.from && !P.clue(x.id)) k = "whyNone"; else { about = x.id; k = x.for ? "whyNone" : "why" + against(about, P, step.sure); } }
  else if (kind === "after") k = (P.impostors || []).indexOf(pid) !== -1 ? "wasMe" : "wasntMe";
  else if (kind === "itWas"){ about = (P.impostors || []).filter(function(i){ return i !== pid; })[0]; k = about ? "itWas" : "wasMe"; }
  else if (kind === "praised" && (P.impostors || []).indexOf(pid) !== -1 && step.luck < 0.6) k = "fooled";
  else k = kind;
  if (/^(who|doubt|deny|sameDoubt|change|noDoubt|fine|noTrust|believe|unsure|vote|stand|nod)/.test(k) && !LINES[k]) k = "musing";
  var clue = about && typeof about === "string" ? P.clue(about) : null, tries = 0, key = null, skip = {};
  while (tries++ < 12){
    key = choose(k, M.level, Object.assign({}, used, skip), rnd);
    if (!key) return null;
    var s = TALKED[key][0] + TALKED[key][1];
    if (s.indexOf("{clue}") !== -1 && !clue || s.indexOf("{mine}") !== -1 && !own){ skip[key] = true; key = null; continue; }
    break;
  }
  if (!key) return null;
  if (/^(doubt(?!You)|sameDoubt|change|who|voteYes|voteOther|denyBack|noTrust)/.test(k)) M.said = { id: about }; else if (/^(fine|noDoubt|believe)/.test(k)) M.said = { id: about, for: true };
  var p = {}, text = TALKED[key][0] + TALKED[key][1];
  if (text.indexOf("{name}") !== -1){ p.name = P.name(about); p.pid = about; }
  if (text.indexOf("{clue}") !== -1){ p.clueT = clue.t; p.clueK = clue.k || ""; }
  if (text.indexOf("{mine}") !== -1){ p.mineT = own.t; p.mineK = own.k || ""; }
  if (text.indexOf("{other}") !== -1) p.other = P.badVote(about);
  return { key: key, params: p, kind: k, about: about };
}
/* How long a person would need: a thought, then typing it. */
function pause(length, rnd){ return Math.round(THINK[0] + rnd() * (THINK[1] - THINK[0]) + Math.min(TYPE_TOP, length * PER_LETTER * (0.8 + rnd() * 0.5))); }

/* ── A mind for one debate ── weigh: how odd each player's clue looks beside the word this bot goes by. */
function mind(o, rnd){
  var ids = Object.keys(o.weigh), noise = { easy: 2.6, medium: 1.2, hard: 0.5 }[o.level] || 1.2, views = {};
  var row = ids.map(function(id){ return { id: id, w: id === o.target ? 1e9 : o.weigh[id] + (rnd() - 0.5) * noise }; }).sort(function(a, b){ return b.w - a.w; });
  var bad = Math.max(1, Math.round(ids.length * 0.3)), good = Math.max(ids.length > 1 ? 1 : 0, Math.round(ids.length * 0.4));
  row.forEach(function(r, i){ views[r.id] = i < bad ? "doubt" : i >= row.length - good ? "fine" : "unsure"; });   /* by rank, so both roles doubt and trust as many */
  return { target: o.target, second: (row[1] || {}).id || null, views: views, level: o.level, said: null };
}
var api = { plan: plan, line: line, mind: mind, moved: moved, pause: pause, room4: room4, LINES: LINES, eachLine: eachLine, KEY: KEY, FLOOD: FLOOD, MINE: MINE, SOFT: SOFT, QUIET: QUIET, APART: APART, OPEN: OPEN };
if (typeof module === "object" && module.exports) module.exports = api; else root.ImpTalkCore = api;
if (typeof document === "undefined" || typeof RRG === "undefined") return;

/* ── On the page ── the room's own names (impState, impAliveIds, ...) come from impostor.html and impostor-rounds.js. */
eachLine(function(k, l){ RRG.strings[k] = { en: l[0], ko: l[1] }; });
var S = { round: "", day: "", minds: {}, mindsOf: "", used: {}, once: {}, denied: {}, voices: {}, pushed: {}, spoke: {}, lines: 0, log: [], last: null, claim: null, nextAt: 0 };
var rnd = Math.random;
function phaseOf(room){ return room.status === "lobby" ? "lobby" : (room.imp || {}).phase; }
function dayOf(room){ return impState.code + ":" + impDayKey(room); }
function keyOf(room){ return dayOf(room) + ":" + phaseOf(room); }
function save(){ try { sessionStorage.setItem("impTalk", JSON.stringify({ round: S.round, day: S.day, minds: S.minds, mindsOf: S.mindsOf, used: S.used, once: S.once, denied: S.denied, voices: S.voices, pushed: S.pushed, spoke: S.spoke, lines: S.lines })); } catch(e){} }
/* A round keeps what was said, a day its minds. A host who refreshes finds both again. */
function table(room){
  var round = impState.code + ":" + (room.round || 0) + (room.status === "lobby" ? "L" : phaseOf(room) === "results" ? "R" : ""), day = keyOf(room);
  if (S.round !== round){
    var kept = null; try { kept = JSON.parse(sessionStorage.getItem("impTalk")); } catch(e){}
    if (kept && kept.round === round) Object.assign(S, kept);
    else Object.assign(S, { round: round, day: "", minds: {}, mindsOf: "", used: {}, once: {}, denied: {}, voices: {}, pushed: {}, spoke: {}, lines: 0 });
  }
  if (S.day !== day){ S.day = day; S.voices = {}; S.pushed = {}; S.spoke = {}; S.lines = 0; S.denied = {}; }
  return S;
}
function speakers(room){
  return (room.status === "lobby" || phaseOf(room) === "results" ? Object.keys(room.players || {}) : impVoterIds(room)).filter(function(pid){ return (room.players[pid] || {}).isBot && !(phaseOf(room) === "steal" && ((room.imp || {}).result || {}).accusedId === pid); });
}
/* What everybody can see. */
function publicly(room){
  var imp = room.imp || {}, entries = room.status === "lobby" ? [] : impGridEntries(imp), out = imp.out || {}, past = imp.past || {};
  return {
    name: function(id){ return impPlayerName(room, id); },
    clue: function(id){ var c = room.status !== "lobby" && (imp.clues || {})[id]; return c && c.text ? { t: c.text, k: c.ko || "" } : null; },
    loose: function(id){ var c = (imp.clues || {})[id], t = c && c.text; if (!t) return false; return impLooseClue(t, entries) || entries.filter(function(e){ return impClueWordScore(t, e) > 0; }).length >= entries.length * 0.4; },
    badVote: function(id){ var hit = Object.keys(past).map(function(d){ return ((past[d] || {}).votes || {})[id]; }).filter(function(v){ return v && out[v] && out[v].role === "innocent"; })[0]; return hit ? impPlayerName(room, hit) : ""; },
    impostors: phaseOf(room) === "results" ? impImpostorIds(imp.result) : []
  };
}
/* THE ONE PLACE THAT KNOWS A ROLE. What this bot goes by: a civilian the word on its card, an
   impostor the word that the clues shown so far point at (its partner is spared a little). */
function think(room, deal, pid){
  var imp = room.imp || {}, entries = impGridEntries(imp), wolf = impImpostorIds(deal).indexOf(pid) !== -1, level = (room.players[pid] || {}).difficulty || "medium", old = S.minds[pid];
  var others = impAliveIds(room).filter(function(id){ return id !== pid; }), said = {}, weigh = {};
  others.forEach(function(id){ said[id] = ((imp.clues || {})[id] || {}).text || ""; });
  var word = entries.filter(function(e){ return e.w === deal.word; })[0];
  if (wolf){
    var heard = others.map(function(id){ return { text: said[id], by: id }; }).concat(impPastClues(imp).filter(function(c){ return c.by !== pid; })), scores = impScoreWords(entries, heard);
    word = entries.slice().sort(function(a, b){ return scores[b.w] - scores[a.w]; })[0];
  }
  others.forEach(function(id){ weigh[id] = word ? impClueSuspicion(said[id], word, entries) * (wolf && impImpostorIds(deal).indexOf(id) !== -1 ? 0.5 : 1) : 1; });
  var target = impBotPoints(room, deal, pid);
  if (old && old.target && others.indexOf(old.target) !== -1 && rnd() < 0.6) target = old.target;   /* yesterday's suspicion stays, more often than not */
  return mind({ weigh: weigh, target: target, level: level }, rnd);
}
function minds(room){
  var deal = impHostDeal();
  if (!deal || deal.round !== room.round) return false;
  var key = dayOf(room), fresh = {};
  if (S.mindsOf === key) return true;   /* made once a day; a host who refreshes finds them again */
  impAliveIds(room).forEach(function(pid){ if ((room.players[pid] || {}).isBot) fresh[pid] = think(room, deal, pid); });
  S.minds = fresh; S.mindsOf = key; save();
  return true;
}
function busyTable(room){
  var p = room.players || {};
  return { bots: speakers(room).filter(function(b){ return (S.spoke[b] || 0) < MINE + 4; }), people: Object.keys(p).filter(function(id){ return !p[id].isBot && p[id].online !== false && !impWatching(room, id); }).length, phase: phaseOf(room), log: S.log, spoke: S.spoke, once: S.once,
    last: S.last && Date.now() - S.last.at < WINDOW_MS ? S.last.id : null, lastAt: S.last ? S.last.at : 0, lines: S.lines };
}
function send(step, room, how, wait){
  var T = busyTable(room), now = Date.now(), M = S.minds[step.pid] || { target: null, views: {}, level: (room.players[step.pid] || {}).difficulty || "medium", said: null };
  if (!room4(T, now, step.named)) return;
  var said = line(M, step, publicly(room), S.used, rnd, how);
  if (!said) return;
  S.used[said.key] = 1; if (said.kind === "lost") S.once["lost" + step.pid] = 1;
  if (/^deny/.test(said.kind)) S.denied[step.pid] = (S.denied[step.pid] || 0) + 1;
  S.spoke[step.pid] = (S.spoke[step.pid] || 0) + 1; S.lines++; save();
  var length = impChatText(said.key, said.params).length, at = Math.max(now + (wait || pause(length, rnd)), S.nextAt), key = keyOf(room), ref = impState.roomRef, asked = now;
  S.nextAt = at + APART;
  var still = function(){
    var r = impState.room;
    if (!r || impState.roomRef !== ref || !impIsHost() || keyOf(r) !== key || speakers(r).indexOf(step.pid) === -1) return null;
    /* people have gone on talking: a line nobody was waiting for is left out */
    if (!step.named && S.log.filter(function(x){ return !x.bot && x.at > asked; }).length > 1) return null;
    return r;
  };
  var typing = Math.min(at - now - 300, Math.max(900, Math.min(TYPE_TOP, length * PER_LETTER)));
  setTimeout(function(){ if (still() && ["vote", "night", "steal"].indexOf(phaseOf(impState.room)) === -1) ref.child("players/" + step.pid + "/lv").set("ch." + Math.round(typing / 100) + "." + Math.floor(rnd() * 100) + "t").catch(function(){}); }, at - now - typing);
  var say = function(){ var r = still(); if (r) impBotSays(step.pid, impPlayerName(r, step.pid), said.key, said.params); };
  setTimeout(function(){ if (!root.TPLive || TPLive.known()) say(); else TPLive.still().then(function(yes){ if (yes) say(); }); }, at - now);   /* a page that has just slept asks first whether the room is still there */
}
/* The ready-made lines need no reading. */
var READY = { "imp.qSuspect": "accuse", "imp.qWhy": "askclue", "imp.qTrust": "trust", "imp.qNotMe": "selfdefend", "imp.qAgree": "agree", "imp.qVote": "vote", "imp.qPlayed": "praise", "imp.qFooled": "praise", "imp.qMore": "again" };
var BLAMES = /^imp\.tk\.(doubt(Odd|Loose|Pass|Vote)|who|whoOpen|sameDoubt|change|voteYes|voteOther|denyBack)\./;
function heard(room, m, prior){
  var to = m.params && m.params.pid ? [m.params.pid] : [];
  if (m.key) return { act: BLAMES.test(m.key) ? "accuse" : READY[m.key] || "none", who: to, by: "name", human: [], named: to, reason: false, q: m.key === "imp.qWhy" };
  var p = room.players || {}, imp = room.imp || {}, clues = {}, on = room.status !== "lobby";
  if (on) Object.keys(imp.clues || {}).forEach(function(id){ var c = imp.clues[id]; if (c && c.text) clues[id] = [c.text].concat(c.ko ? [c.ko] : []); });
  var last = prior && Date.now() - prior.at < WINDOW_MS * 1.5 ? prior : null;
  return root.ImpEars.hear(m.text, { me: m.from, players: Object.keys(p).map(function(id){ return { id: id, name: p[id].name, bot: !!p[id].isBot }; }), clues: clues, words: on ? [].concat.apply([], impGridEntries(imp).map(impWordForms)) : [], last: last, phase: phaseOf(room) });
}
function hear(msgs){
  var room = impState.room, phase = room && phaseOf(room);
  if (!room || !impIsHost() || !QUIET[phase] && ["lobby", "debate", "results"].indexOf(phase) === -1) return;
  table(room);
  if (phase === "debate" && !minds(room)) return;
  msgs.forEach(function(m){
    if (!m || m.event || m.ghost || !m.from || !(room.players || {})[m.from]) return;
    var bot = !!room.players[m.from].isBot, now = Date.now(), h = heard(room, m, S.last), claim = null;
    /* "why?", "yes", "no": about the last thing a bot claimed, not about the one who only said "not me" */
    if (!bot && S.claim && S.claim !== S.last && /^(why|agree|disagree)$/.test(h.act) && !(h.named || []).length && now - S.claim.at < WINDOW_MS){ claim = S.claim; h = heard(room, m, claim); }
    S.log = S.log.filter(function(x){ return now - x.at < 60000; }); S.log.push({ at: now, from: m.from, bot: bot });
    var about = h.who[0], blame = h.act === "accuse" || h.act === "vote";
    if (blame && about && phase === "debate"){ S.voices[about] = S.voices[about] || {}; S.voices[about][m.from] = 1; }
    var push = m.from + ">" + about, spent = blame && (S.pushed[push] || 0) >= (h.reason ? 2 : 1);
    if (blame && about) S.pushed[push] = (S.pushed[push] || 0) + 1;
    var T = busyTable(room);
    if (claim){ T.last = claim.id; T.lastAt = claim.at; }
    var steps = speakers(room).length ? plan(T, h, { from: m.from, at: now, bot: bot, answer: /denyBack/.test(m.key || "") }, rnd) : [];
    if (bot){ S.last = { id: m.from, about: about || null, at: now }; if (blame || h.act === "trust") S.claim = S.last; }
    var how = function(pid){ return { denied: S.denied[pid] || 0, voices: Object.keys(S.voices[about] || {}).length, reason: h.reason, spent: spent, bot: bot }; };
    steps.forEach(function(s){ send(s, room, how(s.pid)); });
    /* those who say nothing have heard it too */
    if (phase === "debate" && about) Object.keys(S.minds).forEach(function(pid){
      var M = S.minds[pid]; if (M.said && !M.said.for) return;   /* it has named somebody: no change of mind without saying so */
      if (pid === about || pid === m.from || steps.some(function(s){ return s.pid === pid; })) return;
      if (blame){ if (moved(M, about, how(pid), rnd() * 1.6)) turn(M, about); }
      else if (h.act === "trust" && !bot && M.target === about && M.second && M.second !== pid && rnd() < 0.18) turn(M, M.second);
    });
    save();
  });
}
/* The first words of a debate. talk: how often each level speaks and doubts, the same for both roles. */
function open(room, talk){
  table(room);
  if (!minds(room)) return;
  speakers(room).filter(function(pid){ return rnd() < (talk[(room.players[pid] || {}).difficulty] || talk.medium).speaks; }).sort(function(){ return rnd() - 0.5; }).slice(0, 3).forEach(function(pid){
    var M = S.minds[pid], fine = M && Object.keys(M.views).filter(function(id){ return M.views[id] === "fine"; }), key = keyOf(room);
    if (!M) return;
    setTimeout(function(){
      var r = impState.room;
      if (!r || !impIsHost() || keyOf(r) !== key || speakers(r).indexOf(pid) === -1 || S.spoke[pid]) return;   /* somebody has got it talking already */
      send({ pid: pid, kind: "open", about: null, sure: rnd(), luck: rnd(), from: null }, r, { doubts: (talk[M.level] || talk.medium).doubts, fine: fine.length ? fine[Math.floor(rnd() * fine.length)] : M.target, voices: 1 });
    }, OPEN[0] + rnd() * (OPEN[1] - OPEN[0]));
  });
}
/* The vote follows what was said. */
function vote(room, pid){
  var M = S.mindsOf === dayOf(room) && S.minds[pid];
  return M && M.target && M.target !== pid && impAliveIds(room).indexOf(M.target) !== -1 ? M.target : null;
}
/* A clue inside a line, in the reader's language. */
/* Korean: the ending of the word after a quoted clue goes by the clue's last sound ("왕관"이, "머리"가). */
var PAIR = { "가": "이", "는": "은", "를": "을", "와": "과", "로": "으로" };
function tidy(s){
  return impKo() ? s.replace(/([가-힣])”(가|는|를|와|로|라고)(?=[\s,.?!는])/g, function(m, end, j){ var n = (end.charCodeAt(0) - 0xAC00) % 28; return !n || j === "로" && n === 8 ? m : end + "”" + (j === "라고" ? "이라고" : PAIR[j]); }) : s;
}
function fill(p){ var ko = impKo(); if (p.clueT) p.clue = ko && p.clueK || p.clueT; if (p.mineT) p.mine = ko && p.mineK || p.mineT; return p; }
root.ImpTalk = { hear: hear, open: open, vote: vote, fill: fill, tidy: tidy, blames: function(k){ return BLAMES.test(k || ""); }, _state: S };
})(typeof window !== "undefined" ? window : globalThis);
