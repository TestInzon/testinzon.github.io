/* impostor-ears.js — what a line in Impostor's chat means, so that a bot can answer it.
   ─────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "should we let bots to respond to the chat in impostor,
   responses depend on what was said in the chat". Read here, on the host's own page,
   with word lists and rules; no line is sent anywhere or kept.

   ImpEars.hear(text, view) → { act, who, clueOf, to }
     act     one of ACTS below. "none": nothing a bot in this game could answer.
     who     the players it is about (ids), by name, by "you", or by the clue it speaks of
     by      how they were meant: "name", "you", "clue", "them" or ""
     human   the people named in it (ids), so bots stay out of talk between friends
     q       whether it asks something;  named: every player named;  reason: whether it gives one
     heavy   grief, illness, prayer: nothing for a bot to answer
     part    with askpart, asksaw and claim: "guard", "watch" or "" (any);  bad: what a claim says of somebody, true = impostor, false = clean
   view = { me, players: [{ id, name, bot }], clues: { id: [texts] }, words: [board words, both
            languages], last: { id, about } the bot that spoke just before, phase }

   Unsure is "none". A bot that says nothing is better than one that talks nonsense.
   The words behind it were first written down as a dozen kinds of people type them, and tried on
   lines nobody had looked at (tests/impostor-lines.json, tests/check-v2-bot-talk.js).            */
(function(root){
"use strict";
var ACTS = ["accuse", "trust", "selfdefend", "vote", "askwho", "askrole", "askclue", "why", "askword", "agree", "disagree", "unsure",
  "askpart", "asksaved", "asksaw", "claim", "plead", "greet", "bye", "thanks", "sorry", "laugh", "praise", "howareyou", "tease", "askbot", "ready", "again", "help", "call", "none"];
var HAN = /[가-힣]/;

/* ── Names ── */
var KO_NAMES = { ezra: "에스라 에즈라", lydia: "리디아 루디아", barnabas: "바나바 바르나바", silas: "실라 사일러스", priscilla: "브리스길라 브리스가 프리실라 브리스킬라",
  aquila: "아굴라 아퀼라", apollos: "아볼로 아폴로", phoebe: "뵈뵈 피비", timothy: "디모데 티모시", cornelius: "고넬료 코넬리우스", tabitha: "다비다 타비타",
  deborah: "드보라 데보라", caleb: "갈렙 케일럽", ruth: "룻 루스", josiah: "요시야", miriam: "미리암", hezekiah: "히스기야", titus: "디도 타이터스 티투스",
  eunice: "유니게 유니스", nehemiah: "느헤미야", esther: "에스더", boaz: "보아스", gideon: "기드온", hannah: "한나", nathan: "나단 네이선", joel: "요엘 조엘",
  anna: "안나 애나", simeon: "시므온", martha: "마르다 마사",
  daniel: "다니엘", mia: "미아", grace: "그레이스", joy: "조이", david: "다윗 데이비드 데이빗", john: "요한 존", james: "야고보 제임스", peter: "베드로 피터",
  mary: "마리아 메리", sarah: "사라 세라", sara: "사라", hanna: "한나", noah: "노아", luke: "누가 루크", mark: "마가 마크", eli: "엘리 일라이", samuel: "사무엘", joseph: "요셉 조셉",
  joshua: "여호수아 조슈아", emily: "에밀리", emma: "엠마", jacob: "야곱 제이콥", isaac: "이삭 아이작", leo: "레오", lucas: "루카스", michael: "마이클", andrew: "앤드류", kevin: "케빈",
  jenny: "제니", amy: "에이미", rachel: "라헬 레이첼", rebecca: "리브가 레베카", ben: "벤", sam: "샘", alex: "알렉스", chris: "크리스", eric: "에릭", stella: "스텔라", claire: "클레어" };
var CHO = "g kk n d tt r m b pp s ss  j jj ch k t p h".split(" "), JUNG = "a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i".split(" "),
  JONG = " k k k n n n t l k m l l l p l m p p t t ng t t k t p t".split(" ");
function roman(s){
  return Array.from(s).map(function(c){ var n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] + JUNG[Math.floor(n % 588 / 28)] + JONG[n % 28] : c; }).join("");
}
function near(a, b, max){   /* letters missing, added, changed or swapped */
  if (Math.abs(a.length - b.length) > max) return false;
  var d = [], i, j;
  for (i = 0; i <= a.length; i++){ d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
    i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : 99) : j; }
  return d[a.length][b.length] <= max;
}
function set(s){ var o = Object.create(null); s.split(/\s+/).forEach(function(w){ if (w) o[w] = true; }); return o; }
/* Everyday words that are never a misspelled name ("this" for Titus, "any" for Anna). */
var COMMON = set("a about above actually after again all already also always am an and annoying another answer any anybody anyone anything are around as ask at away back bad be because been before being best better between big bit both bright but by bye call came can cant case change clear clue clues come could cute day definitely did didnt different do does doesnt doing done dont down each easy either else end enough even ever every everybody everyone exactly explain fact fair feel few find fine first fit fits for forgot from fun funny game gave get give go god going gone good got great guess guys had hard has have he heart hello help her here hers high him hint his holy home honest hope how i idea if im impostor in innocent into is isnt it its job join just keep kind king know last late later least left less let lets letter letters lie light like line little lol long look looks lost lot love lying made make makes many match matter may maybe me mean means might mine minute more morning most much must my name need never new next nice night no nobody none normal not nothing now obviously of off oh ok okay old on once one ones only open or other our out over own part people person pick picked place play played player please point possible pretty probably put quick quiet quite random ready real really reason remember right round safe said same saw say saying says see seem seems seen sense shall she should show sing sky so some somebody someone something song soon sorry sounds star stars start started still stop strange such sure sus suspicious take talk talking tell than thank thanks that thats the their them then there theres these they thing things think this those though thought time to today together told too totally town true trust truth try turn two type under understand until up us use very vote voted voting wait want was wasnt way we weird well went were what whats when where which while who whoever whole whos why will win wins with without word words work works would write wrong yes yet you your yours yourself name names team tears title hands hand paper dinner truth youth ruthless noise jewel join joke liar loyal lady media idea eyes ears extra zebra case cable male marsh march month panda manna hannahs summon simon simple");
function aliases(p){
  var n = String(p.name || "").normalize("NFC").toLowerCase().trim(), out = {}, add = function(a, kind){ if (a && (HAN.test(a) ? a.length >= 1 : a.length >= 2) && !out[a]) out[a] = kind; };
  if (!n) return out;
  var parts = n.split(/[\s_\-]+/).filter(Boolean).map(function(x){ return x.replace(/^\d+|\d+$/g, "") || x; });
  add(n.replace(/[^a-z0-9가-힣]/g, ""), "full"); parts.forEach(function(x){ if (x.length > 2 || HAN.test(x) || parts.length === 1) add(x, "part"); });
  parts.concat(n).forEach(function(x){
    (KO_NAMES[x] || "").split(" ").forEach(function(k){ add(k, "ko"); });
    if (HAN.test(x)){
      if (x.length === 3 && parts.length === 1 && x === n) add(x.slice(1), "ko");   /* 김민수 is called 민수 */
      if (x.length >= 2){ add(roman(x), "part"); if (x.length === 3) add(roman(x.slice(1)), "part"); }
      Object.keys(KO_NAMES).forEach(function(e){ if (KO_NAMES[e].split(" ").indexOf(x) !== -1) add(e, "part"); });
    }
  });
  return out;
}

/* ── Tidying what thumbs type ── */
var SLANG = { whoisit: "who is it", whosit: "who is it", mr: "mister", beleive: "believe", belive: "believe", u: "you", ya: "you", yu: "you", ye: "yes", ur: "your", youre: "your", r: "are", y: "why", n: "and", d: "the", da: "the", dat: "that", dis: "this", dem: "them", wat: "what", wut: "what", whut: "what", wht: "what", wha: "what",
  wdym: "what do you mean", wdyt: "what do you think", wbu: "what about you", hbu: "what about you", idk: "i dont know", dunno: "i dont know", idek: "i dont know", dk: "dont know", ik: "i know", ikr: "i know right", iirc: "", imo: "", imho: "", tbh: "", ngl: "", tho: "though",
  thx: "thanks", thnx: "thanks", thanx: "thanks", ty: "thanks", tysm: "thanks", tyy: "thanks", tq: "thanks", tnx: "thanks", thankyou: "thanks", sry: "sorry", srry: "sorry", soz: "sorry", sori: "sorry", pls: "please", plz: "please", plss: "please", plis: "please",
  imposter: "impostor", imp: "impostor", impo: "impostor", imposta: "impostor", inposter: "impostor", impster: "impostor", impostors: "impostor", imposters: "impostor", abt: "about", bout: "about", cuz: "because", coz: "because", cos: "because", bc: "because", bcs: "because", bcoz: "because", cause: "because",
  smth: "something", sth: "something", sumthing: "something", def: "definitely", defo: "definitely", defs: "definitely", deffo: "definitely", definetly: "definitely", defiantly: "definitely", definately: "definitely", prob: "probably", probs: "probably", prolly: "probably", prly: "probably", obv: "obviously", obvs: "obviously",
  wanna: "want to", gonna: "going to", gotta: "got to", hafta: "have to", lemme: "let me", gimme: "give me", rn: "now", nvm: "", ofc: "of course", ppl: "people", peeps: "people", every1: "everyone", any1: "anyone", some1: "someone", no1: "nobody", sum1: "someone", yall: "you all",
  susp: "suspicious", susss: "sus", suss: "sus", sussy: "sus", suspisious: "suspicious", suspicous: "suspicious", susy: "sus", kinda: "kind of", sorta: "sort of", dnt: "dont", dosnt: "doesnt", dosent: "doesnt", doesent: "doesnt", doesn: "doesnt", didn: "didnt", dident: "didnt", isn: "isnt", aint: "isnt", don: "dont", cud: "could", wud: "would", shud: "should",
  hv: "have", hav: "have", kno: "know", kniw: "know", knw: "know", noe: "know", thik: "think", thnk: "think", tink: "think", im: "im", iam: "im", hiiii: "hi", helo: "hello", hallo: "hello", hullo: "hello", hay: "hey", heya: "hey", hiya: "hi", gm: "good morning", yas: "yes", yass: "yes", ye: "yes", yea: "yes", yeah: "yes", yeh: "yes", yep: "yes", yup: "yes", yh: "yes", aye: "yes", ok: "ok", okay: "ok", okey: "ok", okie: "ok", okk: "ok", kk: "ok", k: "ok", nope: "no", nah: "no", naw: "no", nuh: "no", nop: "no", noo: "no", nooo: "no", naur: "no",
  gl: "good luck", glhf: "good luck", hf: "good luck", ggs: "gg", ggwp: "gg", wp: "gg", gud: "good", gd: "good", gooood: "good", nite: "night", l8r: "later", ltr: "later", cya: "bye", cu: "bye", byee: "bye", bai: "bye", g2g: "gtg", ttyl: "bye", 2: "to", 4: "for", w: "with", wth: "what", btw: "", rly: "really", rlly: "really", srsly: "seriously", vry: "very", tmr: "tomorrow", tmrw: "tomorrow", tht: "that", thts: "thats", whos: "who is", whose: "whose", hows: "how is", whats: "what is", wheres: "where is", theres: "there is", its: "its", itz: "its", hes: "he is", shes: "she is", theyre: "they are", lets: "lets", hint: "clue", hints: "clue", clues: "clue", klue: "clue", clu: "clue", wrd: "word", wrod: "word", rdy: "ready", doin: "doing", bein: "being", sayin: "saying", lyin: "lying", actin: "acting", nxt: "next", cmon: "come on", probly: "probably", deff: "definitely", srs: "serious", whys: "why is", wheni: "when i", dw: "dont worry", votes: "vote", voting: "vote", voted: "vote", vot: "vote" };
var VOCAB = "impostor suspicious innocent because definitely clue vote trust explain nothing something doesnt anyone everyone guilty answer lying random strange probably".split(" ");
var KEEP2 = set("good food look too see been need week keep free feel cool room soon book mood proof");
function tidyEn(raw){
  var s = raw.replace(/(?:\u{1F602}|\u{1F923}|\u{1F606}|\u{1F639}|\u{1F480}|\u{2620}\u{FE0F}|\u{1F62D}{3,})+/gu, " haha ").replace(/\u{1F44B}/gu, " hello ").replace(/\u{1F44D}|\u{1F4AF}/gu, " agreed ").replace(/\u{1F914}|\u{1F9D0}/gu, " hmm ").replace(/\u{1F44F}|\u{1F3C6}|\u{1F389}/gu, " bravo ").replace(/['’‘`´]/g, "").replace(/!\?|\?!/g, "? ").replace(/임포스터|임포(?!스)/g, " impostor ").replace(/^\s*w\s+(\S+)[\s!]*$/, "bravo $1").replace(/\u{1F644}|\u{1F612}/gu, " eyeroll ").replace(/\u{1F525}|\u{1F4AA}/gu, " fire ")
    .replace(/([a-z])\1{2,}/g, function(all, c){ return /[oe]/.test(c) ? c + c : c; }).replace(/\bw\//g, "with ").replace(/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ? ]+/g, " ").replace(/\?+/g, " ? ");
  return s.split(/\s+/).filter(Boolean).map(function(t, i, all){
    if (/^\d$/.test(t) && (/^\d/.test(all[i - 1] || "") || /^\d/.test(all[i + 1] || ""))) return t;
    if (Object.prototype.hasOwnProperty.call(SLANG, t)) return SLANG[t];
    if (HAN.test(t) || t === "?") return t;
    var one = t.replace(/([a-z])\1+/g, "$1");
    if (!COMMON[t] && !KEEP2[t] && one !== t){ if (Object.prototype.hasOwnProperty.call(SLANG, one)) return SLANG[one]; if (COMMON[one] && one.length > 1) return one; }
    if (t.length >= 6 && !COMMON[t]) for (var i = 0; i < VOCAB.length; i++) if (VOCAB[i][0] === t[0] && near(t, VOCAB[i], t.length >= 8 ? 2 : 1)) return VOCAB[i];
    return t;
  }).join(" ").replace(/ +/g, " ").trim();
}
/* Korean spacing is loose on a phone, so it is read without spaces. */
function tidyKo(raw){
  return raw.replace(/[?？]+/g, "?").replace(/오ㅐ/g, "왜").replace(/왤|웰케/g, "왜").replace(/웨(?=[^이딩])/g, "왜").replace(/([가-힣])ㅋ+/g, "$1").replace(/ㅇㅙ|왱(?!왱)/g, "왜").replace(/것갓|거갓/g, "것같").replace(/갓아/g, "같아").replace(/머(?=[야임지냐]|에요|예요|때|땜|가|라고|했|$)/g, "뭐").replace(/먼(?=데|가|뜻|소리)/g, "뭔").replace(/ㅎ(?=ㅇ|ㅍ)/g, "흐").replace(/[ㅋㅎㅠㅜㅏㅑㅓㅗㅣㅡ~!.,…^;:"'”“\u{2661}\u{2665}]+/g, " ").replace(/흐(?=ㅇ|ㅍ)/g, "ㅎ")
    .replace(/임포스터|임포스타|임포스트|임포|imposter|impostor/g, "임포").replace(/힌트|단서/g, "단서").replace(/\s+/g, "");
}

/* ── Clues: whose is it when somebody writes "letters???" ── */
var SMALL = set("the a an of in on at to for and or is it its his her my your with from by up down one that this who not no can be as are was 것 수 의 이 그 저 보여 보인다 보이는 보인다고 있어 있는 있는거 있다 하다 이다");
function stem(t){ return HAN.test(t) ? t.replace(/(이에요|예요|입니다|이다|에서|으로|까지|부터|한다|하다|있다|는다|았다|었다|은|는|이|가|을|를|의|에|로|와|과|도|만|다)$/, "") || t : t.length > 5 ? t.replace(/(ing|ed|es|s)$/, "") : t.length > 3 ? t.replace(/s$/, "") : t; }
function wordsOf(s){ return String(s || "").normalize("NFC").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9가-힣]+/g, " ").trim().split(" ").filter(function(t){ return t && !SMALL[t]; }); }
/* 빛난다 is asked about as 빛나는데, 반짝반짝 as 반짝이지 */
function open(w){
  var h = w.length >= 4 && w.length % 2 === 0 && w.slice(0, w.length / 2) === w.slice(w.length / 2) ? w.slice(0, w.length / 2) : w, n = h.charCodeAt(h.length - 1) - 0xAC00;
  return h === w && n >= 0 && n % 28 === 4 ? h.slice(0, -1) + String.fromCharCode(0xAC00 + n - 4) : h;
}
function clueOwners(raw, view){
  var said = wordsOf(raw).map(stem), flat = raw.replace(/\s+/g, ""), hits = {};
  Object.keys(view.clues || {}).forEach(function(id){
    (view.clues[id] || []).forEach(function(c){
      var ws = wordsOf(c), st = ws.map(stem), low = String(c).toLowerCase();
      if (!st.length) return;
      var got = st.filter(function(w){ return said.indexOf(w) !== -1 || (HAN.test(w) && w.length >= 2 && (flat.indexOf(w) !== -1 || flat.indexOf(open(w)) !== -1)); }).length, whole = low.replace(/\s+/g, "").length > 2 && flat.indexOf(low.replace(/\s+/g, "")) !== -1;
      var s = whole ? 2 + st.length : got / st.length;
      if (HAN.test(low)) said.forEach(function(w){ if (w.length >= 2 && low.replace(/\s+/g, "").indexOf(w) !== -1) s = Math.max(s, .6); });
      if (s >= 0.5) hits[id] = Math.max(hits[id] || 0, s + got * .1);
    });
  });
  var ids = Object.keys(hits), top = Math.max.apply(null, ids.map(function(i){ return hits[i]; }));
  return ids.filter(function(i){ return hits[i] > top - .05; });
}
/* half a word of the board: "어린양이네", "the lion?" */
function boardPart(raw, view){
  var said = wordsOf(raw).map(stem), flat = raw.replace(/\s+/g, "");
  return (view.words || []).some(function(w){ return wordsOf(w).map(stem).concat(HAN.test(w) ? [wordsOf(w).slice(-2).join("")] : []).some(function(x){ return HAN.test(x) ? x.length >= 2 && !/^(하나님|예수|유대|지파)/.test(x) && flat.indexOf(x) !== -1 : x.length >= 4 && said.indexOf(x) !== -1; }); });
}
function boardWord(raw, view){
  var said = wordsOf(raw).map(stem), flat = raw.replace(/\s+/g, "");
  return (view.words || []).some(function(w){
    var ws = wordsOf(w), st = ws.map(stem), joined = ws.join("");
    return (joined.length >= (HAN.test(joined) ? 2 : 4) && flat.indexOf(joined) !== -1) || (st.length > 1 && st.every(function(x){ return said.indexOf(x) !== -1; }));
  });
}

/* ── Who is named ── */
var KO_TAIL = /^(?:이|가|은|는|님|씨|야|아|을|를|랑|이랑|하고|도|만|의|한테|에게|네|임|누나|언니|형|오빠|선생|양반|이누나|이언니|이형|이오빠|이가|이는|이도|이야|니|나|냐|같|맞|왜|수상|의심|거|님이|님은|찍|한표|아니|몰|단서|로|으로|다|일|부터|빼|였|보다|처럼|말|또|쪽|찐|시민|범인|믿|.{0,2}$)/;
function people(raw, view){
  var found = [], text = raw.toLowerCase(), toks = text.replace(/([a-z])\1{2,}/g, "$1").replace(/['’]s?\b/g, " ").replace(/[^a-z0-9가-힣]+/g, " ").trim().split(" ");
  var orig = raw.replace(/[^A-Za-z0-9가-힣]+/g, " ").trim().split(" "), shout = raw === raw.toUpperCase();
  view.players.forEach(function(p){
    var al = aliases(p), at = -1;
    Object.keys(al).forEach(function(a){
      if (at === 0) return;
      toks.forEach(function(t, i){
        if (at !== -1 && at <= i) return;
        if (HAN.test(a)){
          if (t.indexOf(a) !== 0 && !(a.length >= 3 && t.indexOf(a) > 0)) return;
          var rest = t.slice(t.indexOf(a) + a.length);
          if (a.length === 1 ? /^(님|씨|이|은|을|아|$)/.test(rest) : a.length >= 3 || KO_TAIL.test(rest)) at = i;
          return;
        }
        /* English name with a Korean ending: "titus가" */
        var en = t.replace(/[가-힣]+$/, "") || t;
        if (en === a || en === a + "s"){ if (COMMON[a] && !HAN.test(t) && !(orig[i] && /^[A-Z]/.test(orig[i]) && !shout && i > 0) && toks.length > 1 && !(i === 0 && /^(is|did|sus|are|why|what|who|you)$/.test(toks[1]))) return; at = i; return; }
        if (en.length === 3 && a.length >= 5 && !COMMON[en] && a.indexOf(en) === 0 && !/^(han|dan|tit|sam|the|jos|jon|mar)$/.test(en) || /^(han|dan)$/.test(en) && a.length >= 5 && a.indexOf(en) === 0 && !/han solo/.test(text)){ at = i; return; }
        if (COMMON[en] || en.length < 4 || a.length < 4) return;
        if (a.length >= 5 && en.length >= 4 && a.indexOf(en) === 0){ at = i; return; }
        if (en[0] === a[0] && near(en, a, a.length >= 7 ? 2 : 1)) at = i;
      });
    });
    if (at !== -1) found.push({ id: p.id, at: at, bot: !!p.bot });
  });
  return found.sort(function(a, b){ return a.at - b.at; });
}

/* ── What is said ── Each line is tried on both readings: en = tidied English with names as "@", ko = Korean without spaces. */
var OFF_EN = /\b(dinner|lunch|breakfast|pizza|chicken|chikin|food|hungry|starving|straving|eat|eating|cook|snack|homework|school|class|exam|test tomorrow|teacher|mum|mom|dad|sister|brother|sleepover|church|service|sermon|choir|practice|rehearsal|sunday school|bible study|bus|train|car|traffic|parking|door|dog|cat|phone|battery|charger|wifi|wi fi|internet|lag|lagging|lags|laggy|screen|mic|mute|unmute|headphones|volume|keyboard|password|weather|raining|snow|cold|hot outside|movie|video|picture|photo|pic|send me|call me|text me|tomorrow|tonight|weekend|monday|tuesday|wednesday|thursday|thurs|friday|saturday|sunday|birthday|shopping|money|tired of work|zoom|link|toilet|bathroom|shower|baby|kids|football|soccer|concert|wrong chat|oclock|pm)\b/;
var OFF_KO = /저녁|점심|아침밥|밥(?!값)|배고|치킨|떡볶이|피자|라면|간식|먹고|먹자|먹을|숙제|학교|학원|시험|수업|선생님|엄마|아빠|교회|예배|찬양|구역|주일|성경공부|수련회|연습|모임|버스|지하철|택시|운전|주차|충전|배터리|와이파이|인터넷|렉|화면|멈췄|튕|마이크|소리안|이어폰|자판|키보드|글씨|비번|비밀번호|날씨|비온|눈온|추워|더워|영화|사진|단톡|카톡|전화|내일|모레|이번주|다음주|토욜|토요일|일요일|월요일|생일|고양이|강아지|화장실|샤워|아기|축구|야구|캐릭터|택배|잠시만|방이름|어디쯤|어디야|집에|우리집|졸려|피곤|올거임|올거야/;
var NEG_EN = /\b(sus|suspicious|suspect|suspects|suspecting|impostor|liar|lying|lies|lied|weird|odd|off|strange|fishy|shady|sketchy|guilty|fake|faking|bluff|bluffing|acting|hiding|nervous|scared|faker|traitor|every (single )?word|literally anything|anything really|money (is )?on|could (literally )?be (a |an |any)|quiet|silent|blam\w+|sneaky|dodgy|fishy|panick\w*|wolf|killer|bad clue|random|vague|general|broad|generic|doesnt (fit|match|make|belong|add|know|work|sound)|dont (fit|match|make sense|trust|believe|buy)|didnt (know|answer|say|get|even|have)|no idea what|not (right|normal|matching|fitting|it)|makes no sense|no sense|nothing to do|anything to do|too (easy|quick|fast|quiet|safe|obvious|different|simple)|so fast|copied|copying|copy|got you|caught|gotcha|dont like|bothers|not convinced|not buying|clueless|has no clue|have no clue)\b/;
var POS_EN = /\b(safe|clear|cleared|clean|innocent|good|trust|trusted|believe|fits|fit|matches|match|makes? sense|legit|fine|solid|ok|right|civilian|civ|civi|town|townie|crewmate|with us|on our side|not (the |an )?(impostor|sus|suspicious|guilty|lying)|perfect|spot on|wouldnt lie|would never lie|never lie|off the list|off the list|not lying|hes not|too good to be|get what @|great clue|love|like)\b/;
var NEG_KO = /아니지않|대충|수상|의심|이상|임포|범인|거짓(?!말(을|은|도)?(못|안))|구라|뻥|뻔한|안맞|안어울|안믿|못믿|어색|애매|몰라서|모르는|모르니까|모르고|묻어가|티나|티난|냄새|짰|쫄|조용|말이없|말없|말안|침묵|스파이|늑대|가짜|수상쩍|찜찜|걸려|쎄한|쎄해|쎄함|쎄하|느낌이안|상관없|뜬금|엉뚱|넓|두루뭉|아무거나|아무단어|아무데|다맞잖|한두개|베꼈|따라한|따라했|들켰|걸렸|딱걸|떨고|당황|급하게|눈치|횡설|발뺌|시치미/;
var POS_KO = /클린|쉴드|이해됨|이해됐|빼고생각|빼자|단어(를)?아는사람|ㄱㅊ|거짓말(을|은|도)?(못|안)|건들지|건드리지|우리편|같은편|믿|시민|아닌듯|아닌거같|아닌것같|아닐듯|아닐거|아닐껄|아님|아니야|아니에요|아니지|아닌데|아니잖|괜찮|맞는듯|맞는거|맞는것|맞아보|맞음|찐|(단서|빛|딱).{0,6}맞지|확실히아|결백|그럴듯|좋은단서|좋네|몰아가지|억울|확신|안전|통과|제외|무죄|딱맞|말이돼|말되|이해돼|이해되|정답이지|인정/;
function hear(text, view){
  var raw = String(text == null ? "" : text).normalize("NFC").trim(), low = raw.toLowerCase(), out = { act: "none", who: [], by: "", human: [], named: [], reason: false, heavy: false, q: /[?？]/.test(raw) };
  if (!raw) return out;
  view = Object.assign({ players: [], clues: {}, words: [], phase: "debate" }, view || {});
  var named = people(raw, view), me = view.me, last = view.last || null, others = named.filter(function(n){ return n.id !== me; });
  var enRaw = low; view.players.forEach(function(p){ /* names out of the sentence, so "Grace" or "Mark" isn't read as a word */
    Object.keys(aliases(p)).sort(function(a, b){ return b.length - a.length; }).forEach(function(a){ if (!HAN.test(a) && named.some(function(n){ return n.id === p.id; })) enRaw = enRaw.replace(new RegExp("(^|[^a-z0-9])" + a + "(?:['’]?s)?(?![a-z0-9])", "g"), "$1 qqname "); });
  });
  var en = tidyEn(enRaw);
  if (named.length && en.indexOf("qqname") === -1) en = en.split(" ").map(function(t){ return !COMMON[t] && !HAN.test(t) && t.length > 3 && people(t, view).length ? "qqname" : t; }).join(" ");
  en = en.replace(/qqname/g, "@");
  var koRaw = low; named.forEach(function(n){ var p = view.players.filter(function(x){ return x.id === n.id; })[0]; Object.keys(aliases(p)).sort(function(a, b){ return b.length - a.length; }).forEach(function(a){ if (a.length > 1) koRaw = koRaw.split(a).join("@"); }); });
  koRaw = koRaw.replace(/@(이)?(님|씨|형제님?|자매님?|집사님?|누나|언니|형|오빠|선생님?|양반|아|야)(?=[\s가-힣,?!]|$)/g, "@ ").replace(/@\s*(이|가|은|는|이가|이는|도)(?=\s|$)/g, "@ ");
  var ko = HAN.test(raw) || /[ㄱ-ㅎ]/.test(raw) ? tidyKo(koRaw) : "", E = function(re){ return re.test(en); }, K = function(re){ return !!ko && re.test(ko); };
  var laugh = /[ㅋㅎㅊ]ㄷ[ㅋㅎㅊ]ㄷ|ㅋ{2,}|ㅎ{2,}|ㅋ$|푸하|핰|킄|캬캬/.test(low) || E(/\b(ha(ha)+|ha ha|haha\w*|hehe\w*|lol|lolol|lmao+|rofl|xd|hihi|ja(ja)+|haha)\b/);
  var clue = clueOwners(low, view), myClue = clue.indexOf(me) !== -1 && clue.length === 1, theirs = clue.filter(function(id){ return id !== me; });
  var you = E(/\b(you|your|yours|yourself)\b/) && !E(/\b(you all|you guys|did you see)\b/) || K(/(^|[^ㄱ-ㅣ])(너|넌|네가|니가|너가|당신|그쪽|자네|본인)(?!무|희|네집)|^니(?!은)|왜자꾸/);
  var iAm = E(/\b(i|im|me|my|mine|myself)\b/) || K(/(^|[^가-힣])(나|난|내|저|전|제)(?=[^중대]|$)|나는|저는|나도|저도|제가|내가|나를|저를|난진|나진|나임|왜나|날(?!씨|개)/);
  var q = out.q || E(/^(@ )?(who|what|why|how|where|when|which|can|could|would|any)\b|^(is|are|do|does|did|should)\b|\b(are|is) (some|any|all|these|they|you) \w+/) || K(/(까요|나요|가요|은가|는가|인가|냐|니|누구|뭐|왜|언제|어디|어떻게|무슨|할래|콜)$|누구|뭐|무슨|왜|어째|어떻/);
  var tokens = en.replace(/[?@]/g, "").trim().split(" ").filter(Boolean).length, short = tokens <= 3 && ko.length <= 6;
  var ids = others.map(function(n){ return n.id; }), set1 = function(act, who, by){ out.act = act; out.who = (who || []).filter(function(x, i, a){ return x && a.indexOf(x) === i; }); out.by = by || (ids.length && out.who.length && out.who[0] === ids[0] ? "name" : ""); return out; };
  var lastId = last && last.id !== me ? last.id : null, lastAbout = last && last.about || null;
  /* whom it is about: a name, else "you" = the bot that just spoke, else the owner of the clue it speaks of */
  var aim = function(noYou){ out.by = ""; if (ids.length) return ids; if (you && lastId && !noYou) { out.by = "you"; return [lastId]; } if (theirs.length && theirs.length <= 2){ out.by = "clue"; return theirs; } return []; };
  var give = function(act, who){ var by = out.by, r = set1(act, who, ""); if (!r.by) r.by = by; if (!r.who.length) r.by = ""; return r; };
  out.human = others.filter(function(n){ return !n.bot; }).map(function(n){ return n.id; });

  out.named = ids; out.q = q;
  out.reason = E(/\bbecause\b|\bclue\b|\bsince\b|\bfits?\b|\bword\b/) || theirs.length > 0 || K(/단서|때문|니까|거든|잖아|단어/);
  /* a hard moment or a matter of faith is for people: bots keep still */
  out.heavy = /\b(suicid\w*|kill my ?self|want to die|wanna die|hurt my ?self|self harm|depress\w*|cancer|funeral|passed away|died|pray|prayer|praying)\b/.test(low) || /죽고싶|죽고 싶|자살|자해|우울|암이|장례|돌아가셨|기도해|기도 좀|기도제목/.test(low);
  if (out.heavy) return out;
  if (ids.length === 1 && /^@ ?(\? ?)*$/.test(en) && ko.replace(/[@?]/g, "").length === 0) return give("call", ids);
  /* nothing for a bot */
  if (!/[a-z0-9가-힣ㄱ-ㅎ?]/.test(low) && !/\u{1F602}|\u{1F923}|\u{1F480}|\u{1F44B}|\u{1F44D}|\u{1F914}|\u{1F44F}/u.test(raw)) return out;
  if (/^(asdf|sdf|qwer|zxcv|ㅁㄴㅇ|ㅂㅈㄷ)/.test(low)) return out;
  /* the Guardian and the Watchman, where they play (view.roles) */
  if (view.roles){
    var G = E(/\b(gua?r[dt]\w*n|gaurd\w*|guard|guards|protector|doctor|doc|medic|healer)\b/) && !E(/\b(on|off|your|my) guard\b|\bguard (duty|dog)\b/) || K(/수호자|수호천사|수호신|가디언|가디안|의사(?!소통|표시)|힐러/), W = E(/\b(watch ?m[ae]n\w*|watcher|lookout|sheriff|detective|seer|cop)\b/) || K(/파수[꾼군]|파숫[꾼군]|워치맨|감시자|망꾼|경찰|탐정(?!님들)/);
    var saves = E(/\b(sav(e|es|ed|ing)|rescu(e|ed|es)|protect(ed|s|ing)?|heal(ed|s)?|shield(ed)?)\b/) || K(/살(려|렸|린|릴|리)|구해|구했|구한|지켜(?!보|봐|봤|볼)|지켰|지킨|지킬|보호|막아(줬|준|줘)|세이브/), saw = E(/\b(see|saw|seen|found|find|check|checked|checking|look|looked|watch|watched|learn|learned|learnt|investigate|investigated|result|results|info|know|got|catch|caught)\b/) || K(/봤|봣|보셨|보았|확인|찾았|알아냈|알아낸|조사|지켜봤|결과|본사람|뭐나왔|뭐나옴|누구봄|누구본/);
    q = q || E(/\b(did|have|are) (you|@)\b/); out.q = q;
    var role = G ? "guard" : W ? "watch" : "", talk = function(act, who, part, bad){ var r = give(act, who); r.part = part || ""; if (bad !== undefined) r.bad = bad; return r; }, addressed = ids.length ? ids : (you || E(/\b(you|u)\b/) && !E(/\bif (you|your|you are)\b/) || K(/널|넌|너|어제|어젯|밤에|했어요|나왔어요/)) && lastId && !role ? [lastId] : [], asked = ids.length ? ids : (you || E(/\b(you|u)\b/) && !E(/\bif (you|your|you are)\b/)) && lastId ? [lastId] : [];
    var not = E(/\b(im|i am|i) (really |definitely )?(not|isnt|never|aint|wasnt|dont)\b/) || K(/(수호자|파수꾼|가디언|의사)(는|은|가)?(아니|아님|아닌|ㄴㄴ)/);
    var mineIs = role && !not && !E(/\b(if|when|wish|were|suppose|say|think|thought|let) (im|i am|i|me)\b|\b(do|should|can) i\b/) && (E(/\b(im|i am|its me|me)\b,?( \w+){0,3} (gua?r[dt]\w*n|gaurd\w*|guard|protector|doctor|doc|medic|healer|watch ?m[ae]n|watcher|lookout|sheriff|detective|seer|cop)\b/) || E(/^(guardian|watchman|doctor|sheriff) here\b|\b(as|speaking as) the (guardian|watchman|doctor|sheriff)\b|^i (have|got|was given|drew) the (guardian|watchman)\b|\bmy role is\b|\b(guardian|watchman|doctor|sheriff) is me\b|\bbeing the (guardian|watchman) i\b/) ||
      K(/(^|[^가-힣])(나|난|내|제|저|전|사실|솔직히).{0,8}(수호자|가디언|의사|파수[꾼군]|워치맨|감시자|경찰)(임|이야|야|이에|예요|에요|입니다|다|인데|이거|라고|이라|이다|거든|$)|^(수호자|가디언|의사|파수[꾼군]|경찰)(인데|입니다|이에요|예요|임$|나(야|임|에요|예요|다)|저(예요|에요|입니다))/)) && !(q && E(/^(am i|do)\b/)) && !K(/(나|저|제|내)(를|을|좀)/);
    var checked = !q && theirs.length === 0 && (E(/\bi (checked|watched|saw|looked at|looked into|investigated|found out|looked)\b/) && (E(NEG_EN) || E(POS_EN)) && ids.length && !E(/\bclue\b/) || K(/(확인|조사|지켜)(했|봤|해봤|해보)|(밤|어제|어젯).{0,14}봤(는데|더니|어|습니다)/) && (K(NEG_KO) || K(POS_KO) || K(/깨끗/)) && ids.length && !K(/단서|누구|\?/));
    if (mineIs || checked){ var clean = K(/믿어도/) || E(/\b(not|isnt|never|cant be)( the| an| a)? (impostor|sus|bad|guilty)\b/) || K(/임포(는|가)?아니|임포아님/), bad = !clean && (E(/\b(impostor|bad|guilty|liar|lying|sus|wolf|evil|got (him|her|them))\b/) || K(/임포|범인|나쁜|늑대|거짓/)), good = clean || E(/\b(clean|clear|innocent|civilian|civ|safe|good|fine|ok|town)\b/) || K(/시민|결백|깨끗|아니|아님|안전|착한/);
      return talk("claim", ids, role || "watch", !ids.length ? undefined : bad ? true : good ? false : undefined); }
    if (saves && !K(/살려(줘|주세|주십)|살려달/) && (E(/\bwho\b/) || K(/누가|누구(야|지|\?|$|세요|신|실|예요|에요)|누군/)) && !E(/\bwho (should|do we|will|would|to|can)\b/) && !K(/누구(를|)?(살려야|지켜야|살릴|지킬)/) || saves && !role && E(/\b(how|why) (did|do|were|are) (you|@)( get)?\b/) || !saves && K(/(어떻게|왜|어케|어떠케)(안죽|살아났|살았|살아남|버텼)/) || E(/\bhow (did |are |is |do )?(you|@)( are| is| still)* (survive|survived|here|in|alive|make it|made it|not out)\b/) || saves && E(/^whoever\b/)) return talk("asksaved", addressed, "guard");
    if (saves && ((E(/\b(did|have|was it|were) (you|u|@)\b/) || K(/누구(를)?(지켜|살려|구해)(줬|주셨|봤)|누구(를)?(살렸|지켰|구했)/)) || K(/(너|네|니|님|당신|@).{0,6}(살렸|지켰|구했|살린|지킨|구한).{0,4}(\?|야|어|죠|지|냐|나)/)) && q) return talk("askpart", asked.length ? asked : addressed, "guard");
    if (W && saw && (q || E(/\b(who|what|tell|speak|anything|share|report)\b/) || K(/누구|뭐|말해|알려|나와/)) || !role && E(/\b(who|what|whom) ((did|have|d) )?(you|u|@|the watchman) (check|checked|investigate|investigated|inspect|inspected)\b|\b(who|what|whom) (did|have|d) (you|u|@|the watchman) (see|saw|find|found|watch|watched|look|learn)\b.*\b(night|last|yesterday|dark|find out)\b/) || !role && K(/밤에.*(봤|봣|확인|조사|지켜봤)|누구(를)?(확인|조사)|(확인|조사).*(결과|나왔)/) && q || W && (E(/\b(speak|say something|come out|come forward|step up|step forward|report|any news|anything|tell us|claim|time to say|say it)\b/) || K(/나와|나오|나서|말(좀)?해|알려|얘기|이야기|밝혀|정보|결과/))) return talk("asksaw", addressed, "watch");
    if ((saves && !E(/\b(what a|praise|good|great|nice|well)\b/) || G && (E(/\bkeep @|\bplease\b|\bon me\b/) || K(/부탁/))) && (G || E(/\b(please|tonight|me|keep @|if)\b/) || K(/부탁|제발|오늘|밤|나좀|저좀|저를|나를|살려|지켜(줘|주)/)) && !E(/\bwho\b/)) return talk("plead", ids, "guard");
    if (role && !E(/\bwho should\b/) && (q || E(/\bwho\b|\bcome (out|forward)\b|\bspeak up\b|\bhands? up\b|\bany(one|body)\b|\barent you\b/) || K(/누구|누군|나와|나오|밝혀|손(들|$|ㅋ)|(수호자|가디언|의사|파수[꾼군])(지|죠|맞)/) || ids.length && short)) return talk("askpart", asked, role);
    if (!role && (E(/\b(what|whats|which|tell|have|has|got|any) .*\brole\b|\byour role\b/) || K(/(역할|직업|롤).*(뭐|있|알려|말해|\?)|무슨(역할|직업)/))) return talk("askpart", asked, "");
    if (not && role) return give("selfdefend", [me]);
    if (role && !ids.length) return out;   /* talk about a role that asks nothing of anybody */
    if (role && ids.length && !not && !E(NEG_EN) && !K(NEG_KO)) return give("trust", ids);   /* "@ is the Guardian" */
  }
  var sorry = (E(/\b(sorry|my bad|forgive|apolog\w*)\b/) && !E(/\bsorry but\b|\bwrong\b/) || K(/미안|죄송|ㅈㅅ|쏘리|용서|ㅁㅇ|사과(드|할)|잘못했|내탓|제탓/)) && !K(/임포|범인|수상/);
  if (E(/\b(hey|ok) (siri|google)\b|^alexa\b|\bset a timer\b|\bthis song\b|\blove your (hat|shirt|name|avatar|hair|outfit|picture)\b|\bnew hat\b/) || K(/시리야|빅스비/)) return out;
  var game = E(/\b(impostor|sus|suspicious|vote|clue|word|innocent|round|game|play|playing|trust|not me|i swear|@ or @|lying|liar)\b/) || K(/임포|범인|단서|투표|시민|의심|수상|단어|제시어|게임|한판|찍/);
  if ((E(OFF_EN) || K(OFF_KO)) && !game && !(others.some(function(n){ return n.bot; }) && (E(NEG_EN) || E(POS_EN) || K(NEG_KO) || K(POS_KO))) && !(theirs.length && (ids.length || q) && !E(OFF_EN))){
    if (E(/\b(bye|gtg|got to go|have to go|see you|good night|im off|(go|going) (to )?(sleep|bed)|farewell|bedtime)\b/) || K(/여기까지|주일에(봬|뵈|봐)|ㅂㅂ|ㅃ|안녕히|들어가|들어갑|끄래|갈게|가볼게|가야|봬요|봐요$|내일봐/)) return give("bye", []);
    if (E(/^(hi|hello|hey|yo|good (morning|evening))\b/) && !ids.length) return give("greet", []);
    if (E(/\bhow (is|are) (everyone|everybody|you|yall|things)\b|\bhow was your\b/) || K(/컨디션|잘지냈|잘지내|기분은/)) return give("howareyou", ids);
    if (/\u{1F602}|\u{1F923}/u.test(raw) && short) return give("laugh", []);
    return out;
  }
  if (sorry && !E(/\bclue\b/)) return give("sorry", ids.length ? ids : lastId ? [lastId] : []);
  if (lastId && !ids.length && E(/^(no )?(your|you are|thats) wrong\b|\bin what world\b|\bdoes not follow\b|\bdoesnt follow\b|\brespectfully\b|\b(see|think) (it )?(another way|differently)\b|\bdont buy (it|that)\b|^(it )?(cant be|doesnt fit at all)\b/) || lastId && K(/생각이좀다른|반댈|^음?글쎄요?전?아닌거같|^전혀|^응?아니야$|무리가있|하나도안|동의하기|생각이달/)) return give("disagree", lastAbout ? [lastAbout] : []);
  /* a bot or a person? */
  if (E(/\b(bot|bots|robot|robots|ai|npc|chatgpt|gpt|computer|real (person|human|player|people)|human|humans)\b/) && (q || E(/\b(are you|you a|is @|@ is|you (type|talk|sound|write)|hand up|hands up|raise|some of)\b/) || ids.length && short) || E(/^@ (are you|is) real\b|\bare you (even |an? )?(real|actual)\b|\bnpcs\b|\bactual (person|human)\b/) || K(/지피티|gpt|ai(도|지|야|냐|니|임|인)|말투가|실제(사람|교인|인간|유저)|봇(이|인|임|아|들|맞|$|\?)|로봇|컴터|컴퓨터|컴이|인공지능|진짜사람|사람(이|맞|인|임)|사람이야/) && !K(/사람이야정답|별이야/) && !(boardWord(low, view) || K(/정답|단어|제시어|그거/))){
    if (E(/\b(bad|dumb|dumber|toaster|stupid|suck|sucks|useless|slow|terrible|trash|worst|boring|cant play)\b/) || K(/못해|못하|멍청|바보|답답|느려|허접|별로|노답|수준|별거아|별거없/)) return give("tease", aim());
    return give("askbot", aim());
  }
  /* the word: asked for, or tried out */
  var knows = K(/단어(를|는|도|은)?(진짜|제대로)?(알|아|모르|몰|받|봤|못)|제시어(를|는)?(알|아|모르|몰|받|봤|못)/) || E(/\b(know|knows|knew|got|get|see|seen|saw|have|has|had) (the|our|your|a|that|his|her) word\b|\bdont know (the|your) word\b/);
  if (E(/\bword\b/) || K(/단어|제시어|정답|첫글자|몇글자|글자수|(^|그래서|근데|나만)답(이|은|을)?(뭐|알려|좀|모)/) || E(/\bfinal answer\b/) || E(/\b(on|get on|got on) your card\b|\bgive (me|us) (a )?clue\b/)){
    var forgot = E(/\b(forgot|forget|forgotten|remind)\b/) || K(/잊|까먹|다시알려|다시말|기억안/);
    if (theirs.length && (E(/\b(relate|relates|related|mean|to do with|connect\w*|link)\b/) || K(/상관|관련|연결|무슨뜻/))) return give("askclue", ids.length ? ids : theirs);
    if (K(/묻어가|아무단어|모르니까|몰라서/) || E(/\bno idea what\b|\bevery (single )?word\b/)) return give("accuse", aim());
    if (knows && !forgot && !E(/\b(what|whats|tell|type|say)\b/)){
      if ((ids.length || you) && !E(/^(no )?(i|im)\b/)) return give(q || you ? "askrole" : K(/아는(사람|듯|거|것)|알고있/) || E(/@ (definitely |obviously |clearly )?(knows|knew|has|got) the word\b/) ? "trust" : "accuse", aim());
      if (iAm || E(/^i\b/)) return give("selfdefend", [me]);
      return give(q ? "askrole" : "accuse", aim());
    }
    if (E(/\b(do i|should i|can i|are we)\b.*\b(write|type|say|use)\b/) || K(/단어를?(써|적|말)(야|도|면)|단어(써|쓰)(야|면|는)|단어로만|적어야/) || E(/\bword (the )?same\b|\bsame word\b.*\b(everyone|everybody|all)\b/)) return give("help", []);
    if (E(/\byour card\b|\bfinal answer\b/) || K(/답(이|은|을)?(뭐|알려|좀|모)/) || E(/\b(what|whats|which|tell|type|say|give|spell|first letter|letter|letters|whisper|please|share|drop|remind|forgot|forgotten|is it|its)\b/) && !E(/\b(any|every|other|many|all) (\w+ )?word\b/) || K(/(단어|제시어|정답|글자).*(뭐|머|무엇|알려|말해|가르|좀|귓속|인가|이야|야\?|줘|주|몇|첫|맞|시작)|(뭐|몇글자|귓속말|알려).*(단어|제시어|정답)|몇글자|첫글자/) && !K(/아무단어|다맞잖|묻어가/)) return give("askword", ids.length ? ids : you && lastId ? [lastId] : []);
  }
  if (E(/\b(start|starts|begin|begins|end|ends) with\b|\bhow many (letters|words)\b|\bfirst letter\b/)) return give("askword", ids);
  if (boardWord(low, view) && (!ids.length || q || short || E(/\b(right|its|is it|gotta be|must be|word)\b/) || K(/맞지|맞죠|이지|이죠|맞아|인가|아냐|정답|아닌지|인지/)) && !(ids.length && NEG_EN.test(en))) return give("askword", ids);
  if (!ids.length && (!theirs.length || boardWord(low, view)) && boardPart(low, view) && (q || E(/\b(right|its|clue)\b/) || K(/같은데|같아|이네|맞|이지|관련|인가|계시/))) return give("askword", []);
  if (K(/(그거|그게|이거|저거|정답).{0,3}(별|사람|동물|물건|장소|먹는|색|나무|돌|나라).{0,3}(야|이야|임|인가|냐|에요|예요|맞|\?)/) || E(/\bis it (a|an) \w+( or (a |an )?\w+)? ?\??$/) && !E(/\b(impostor|girl|boy|bot|person|guy|lie|trick|joke)\b/) || E(/^is (it|the word) \w+ \?$/) && !ids.length && !E(/\b(you|him|her|me|them|over|time|ok|fine|vote|done|true|good|bad|my)\b/)) return give("askword", ids);
  if (E(/\bwho (are|r|were|did|do|would|will) (you|u|yall) (going to |gonna )?(vot|pick|think|suspect|accus|kick|choos)/)) return give("askwho", ids.length ? ids : lastId ? [lastId] : []);
  if (E(/\b(was|is) it (really )?you\b|\bwere you (it|the one|the impostor)\b/) || K(/너(였|야\?|였지)|본인이었|님이었(어|나|죠|지)/) && q) return give("askrole", ids.length ? ids : lastId ? [lastId] : []);
  /* how the game goes */
  if (E(/\bhow (do|does|to|can|is)\b.*\b(play|work|works|this|game|win|vote)\b|\b(what|wat) (am i|do i|are we|do we|should i|should we)\b.*\b(do|doing|write|supposed)\b|\bwhat do we do\b|\bfirst time (playing|here)|\bmeant to (write|do|say|type)\b|\bdo i (write|type|say)\b|\bdont (get|understand) (this|the|it|how|what)( game| rules)?\b(?!.*clue)|\bwhat is (an? |the )?(impostor|debate|night|game about|rules)\b|\b(rules|explain the game|im new|new here|never played)\b|\bwhat did i miss\b|\bwhat is (going on|happening)\b|\bwhere (can )?(do )?i (can )?(see|find)\b|\bdo we (pick|vote|talk|write|choose)\b.*\b(now|first|or)\b|\bwhat happens (if|when|now|next)\b/) && !(ids.length && E(/\bclue\b/)) ||
      K(/(이거|게임|이게임|여기)?.*(어떻게|어케|어떡).*(하는|함|해요|해야|하지|하면|되는거|플레이|투표|이기)|처음이라|처음인데|처음해|뭐하는(거|시간|게임|건)|뭘?해야|뭐해야|뭐하면|룰이|룰을|규칙|무슨게임|임포가뭐|임포(스터)?는단어(를|도)?|임포뭐|이해못|뭘눌러|뭐눌러|어디눌러|이해를못|이해가안|지금뭐|시민이뭐|게임방법|설명좀해|뭐(를)?써(야|요)/) && !(theirs.length || ids.length && K(/단서/)))
    return give(K(/투표언제/) ? "vote" : "help", ids);
  /* another round, or the first */
  if (!E(/^(hello|hi|hey)\b/) && E(/\b(gtg|bye|farewell|bedtime|night night|(go|going) (to )?(sleep|bed))\b/) && !ids.length || K(/자러(가|갈)|굿밤|안녕히(계|가)|들어가보|들어갑니|들어가겠|여기까지|주일에(봬|뵈|봐)|담에봐|다음에(봬|봐)/) && !ids.length) return give("bye", []);
  if (E(/\b(rematch|best of \d|(?<!for )one more|once more|run it back|play again|another (one|round|game)|again again|next round|1 more|best of three|go again)\b/) || E(/^(please )?again\b(?! @)/) && !E(/\bwhy\b|\bimpostor again\b/) || K(/한판더|한번더|한판만|하나더|또하|또해|또할|복수전|다시하|재대결|한겜더|한게임더|재도전|더하자|더해요|더할|막판|다시합|리벤지|게임만더|ㅎㅍㄷ|ㅎㅈㄷ/)) return give("again", ids);

  if (lastAbout && !ids.length && E(/\b(no|not|never)\b.*\bnot (him|her|them|that one)\b/)) return give("disagree", [lastAbout]);
  var no = E(/\bnot\b|\bisnt\b|\bdont think\b|\bcant be\b|\bwasnt\b|\bno way\b|\bnever\b/), clueWord = E(/\bclue\b/) || K(/단서/);
  /* the writer speaks for themselves */
  var meNot = E(/\b(its |it is |it was )?(isnt|not|wasnt|never) (me|mine|the impostor|an impostor|impostor|guilty|lying)\b/) && !(ids.length && !E(/\bme\b/)) && !E(/\b(you|he|she|they|@) (are|is|isnt|arent)? ?not\b/) && !(E(/\b(why|dont|think)\b/) && !iAm) || E(/\bwhy would i be\b|\bi didnt do (anything|nothing)\w*\b|\bhow am i (sus|suspicious|the impostor|impostor|weird)\b|\bpick(ing)? on me\b|\bthe only normal\b|\b(im|i am|i) (so |really |literally |100 |totally |just |an? |a |the |completely )*(innocent|clean|safe|clear|civilian|civ|good|not (it|the (one|impostor)|an?|lying|guilty|impostor|sus)|legit|town|telling the truth)\b(?! (sure|good at|ready))/) && !E(/\b(im|i am) (not|so not) (sure|convinced|buying|voting|ready|good|getting|even)\b/) || E(/\b(trust|believe) me\b|\bi swear\b|\bme no impostor\b|\b(pick|vote|vote for|kick|choose) me\b.*\b(lose|regret|wrong|mistake)\b|^mine (was|is|means|meant)\b|\bi promise\b|\bwasnt me\b|\bwhy would i\b|\bi know the word\b|\bmy clue (was|is|fits|means|meant|makes)\b|\bthats why i\b|\bi (meant|wrote|said|put|chose) (it|that|this|bright)?.*(because|cause|since)\b|\bstop (looking|blaming|accusing|voting)( at)? me\b|\bleave me alone\b|\bdont (vote|pick|blame|look at) (for )?me\b/) ||
    K(/(^|[^가-힣음요])(나|난|전|저|나는|저는|나진짜|저진짜|진짜나|전진짜|난진짜)(는|은)?(진짜|절대|정말|ㄹㅇ)?(로)?(아니|아님|아닌|안그|결백|시민|찐|ㄴㄴ|임포아니|무죄|억울)|(나|내|저|제|난).{0,4}(시민|결백|억울|무죄)|억까|^(헉|헐|엥|네|아니)?(저요|저라고요|나라고|나\?|저\?).{0,4}(아니|아닌|ㄴㄴ)|억울하네|거짓말못한다|나뽑으면|나찍으면|저뽑으면|저찍으면|내가임포면|맹세코|사람잘못(봤|찍|골)|번지수|쓴거뿐|애매하긴|이상하긴|(나|저|전|난)는?임포(가|는)?아니|^억울|나를$|무슨거짓말을|내단서(는|가|도|맞)|제단서(는|가|도|맞)|(나|저|날)(좀)?믿어|(나|저|날|절)(를)?(왜)?(의심|찍|몰|뽑)(하지|지마|지말)|나(말고|아니라)|저말고|일부러(돌려|쉽게|어렵|애매)/);
  if (meNot && !(ids.length && K(/믿/) && !K(/나믿|날믿|저믿/)) && !(E(/^(why|who|everyone|everybody)\b/) && !E(/\bi\b.*\bme\b/)) && !(lastId && E(/^right\b/))) return give("selfdefend", [me]);
  if (myClue && (q || iAm || K(/고$|데$/) || E(/\b(because|its|thats|means|cause|just)\b/) || K(/니까|그럼|라서|거든|잖아|했지|거임|왜|이지/)) && !ids.length) return give("selfdefend", [me]);

  /* "is it you?" */
  if (E(/\b(are you|r you|you are|your|you) (the |an |a |not )?(the )?impostor\b.*\?|\bare you (the |an |a )?(impostor|sus|lying|innocent|guilty|sure|serious|hiding|bluffing)\b|\bis it you\b|\bnot you is it\b|\bits you (isnt|right|huh)?.*\?|\bis @ (the |an )?impostor \?|^@ (are you|is it you|you)\b.*(impostor|innocent|sure|guilty)|\b(fess up|confess|admit|own up|prove it|prove|swear on|promise us|be honest|honestly answer|tell the truth|just say it|blink)\b|\bconvince (me|us)\b|\bwhat (an |the )?impostor would say\b|^(everyone|everybody|all|lets all) say\b|\byou sure\b|^@ sure\b/) && !E(/\bi (swear|admit|confess|promise)\b|\bwho (is|are)\b/) ||
      !K(/(나|저|전|난)는?임포(스터)?가?아니|맹세코/) && K(/그러는(너|넌)|이실직고|찔리는|정직하게|해명|임포인사람|손들어|시민이야아니야|ㅇㅍ|너아니지|증명하|(너|네가|니가|당신|본인)(가)?(임포|범인|지\?|야\?|임\?|냐|맞지|아니야\?|아냐|시민|이지)|임포(야|지|죠|냐|임|맞|이세요|세요|스|인가|아니|아냐)[^!]{0,4}\?|임포(냐|세요|이세요|이신가|신가|신지|맞지|맞죠|지$)|솔직히(말|얘)|자백|실토|고백해|증거(대|를대|있)|증명해|결백증명|맹세|눈보고말|단어알긴|너지|너맞|너구나/)){
    if (K(/증거/) && lastId && !ids.length && lastAbout && lastAbout !== lastId) return give("why", [lastId]);
    return give("askrole", ids.length ? ids : lastId && (you || short || K(/증거|증명|너/) || E(/\bwould say\b/)) ? [lastId] : theirs.length === 1 && ids.length === 0 && you ? theirs : []);
  }
  /* why, and why that clue */
  var whyish = E(/\bwhy\b|\bhow come\b|\breason\b|\bbased on\b|\bbasis\b|\bwhat makes you\b|\bwhat did (i|he|she|they|@) do\b|\bproof\b|\bevidence\b|\bwhere did you get\b|\baccording to\b|\bsays who\b|\bbecause (of )?what\b|\bhow (do|did|would|can) you (know|figure|tell)\b|\bsource\b|^because( \?)?$|\bhow you know\b|\bhow (did|do|does|would) (\w+ ){1,2}(know|figure|work|guess|come up with|get (@|that|there|to))|\bhow tho(ugh)?\b|\bwhyd\b|\bwhy did\b|\bexplain (yourself|why)\b|\bon what\b|\bcare to explain\b/) || K(/왜|어째|이유|근거|증거|뭐(때|땜)|무엇때문|뭘어쨌|뭘했|어디가|어떤점|뭘보고|어떻게알|까닭|이유를|확신해|갑자기$|갑자기\?|뭔소리/);
  if (whyish && !(K(/왜(이렇게|케|캐|이리|이래|저래)/) && !K(/왜나|왜날|왜저|확신|의심/))){
    var aboutClue = clueWord || theirs.length === 1 || E(/\bwhy (did you |would you )?(say|write|put|choose|pick|give|type)\b/) || K(/왜(그렇게|그런|그걸|이걸|이렇게)?(썼|쓴|적|써)|왜그(단서|런단서)/) || K(/쓴건데|쓴거야|쓰신/);
    if (aboutClue && !E(/\bvote\b/) && !(lastId && !theirs.length && !ids.length && !E(/\byour clue\b/) && !K(/너단서|네단서|니단서|본인단서/) && E(/\bme\b/))) if (!(lastId && lastAbout && !ids.length && !E(/\byour clue\b/))) return give("askclue", aim());
    if (NEG_EN.test(en) && ids.length > 1) return give("why", [ids[0]]);
    return give("why", ids.length && !(lastId && ids.length === 1 && ids[0] === lastAbout) ? [ids[0]] : lastId ? [lastId] : []);
  }
  /* about a clue */
  var asksClue = E(/\b(mean|means|meaning|meant|explain|elaborate|clarify|expand|more about|talk about|describe|as in|referring|related|got to do|to do with|have to do|connection|like how|what kind|which|what is|what was|tell us about|what about)\b/) || K(/어쩌다|풀이|쓴건데|무슨|뭔|뭐|뜻|의미|자세|설명|상관|관련|어디|어떤|연결|풀어/);
  if (E(/\bwhat (was |were |is |are )?(you |@ )?(was |were )?thinking\b.*\b(write|wrote|clue|put)\b/) || K(/쓴건데|무슨생각으로/) || ids.length && (E(/\b(mean|meaning)\b/) && (q || E(/\b(what|tell)\b/)) || E(/\bwhat is your one\b|\bwhat is yours\b|\b(yours|your one) (say|mean)/))) return give("askclue", ids.length ? ids : lastId ? [lastId] : theirs);
  if (theirs.length && (E(/\b(is|was|like) (a |an |in |the |about |as )?.*\b(or|right \?)/) || E(/^which\b|\bwhich of you\b/)) && !NEG_EN.test(en) && !E(/\bword\b/)) return give("askclue", ids.length ? ids : theirs);
  if ((clueWord && !E(/\bword\b/) && (asksClue || q) || theirs.length && (asksClue || q)) && !E(/\bwho\b/) && !K(/누구/) && !(iAm && E(/\bdo i\b/)) && !(NEG_EN.test(en) && !q && !E(/\b(explain|mean|elaborate)\b/)) && !(K(NEG_KO) && !K(/뜻|의미|설명|자세|상관이|상관있/)) && !(E(/\b(fits?|makes sense|good|match(es)?|fine)\b/) && !E(/\b(how|why|does|what|explain)\b/))) return give("askclue", aim().length ? out.by === "you" && theirs.length ? theirs : aim() : lastId ? [lastId] : []);
  if (E(/^(please )?(explain|elaborate|what do you mean)\b/) || E(/\bwhat do you mean\b/) || E(/^@ (please )?explain\b/)) return give(lastAbout && lastAbout !== lastId ? "why" : "askclue", ids.length ? ids : lastId ? [lastId] : []);

  /* who could it be */
  if (E(/\bwho\b/) && !E(/\bwho (knows|cares|wants|ate|took|has|have|brought|needs|farted|made)\b/) && !E(/\bwhoever\b/) && (E(/\b(impostor|sus|suspicious|think|thinking|vote|pick|guess|guessing|lying|liar|faker|fake|traitor|wolf|odd one|bad|kick|accuse|suspect|suspects|you all|we|dont know|didnt get|doesnt know|could|is it|it is|it was|was it)\b/) || tokens <= 3 && !E(/\bwho (is|are|r) (you|that|this|there|here|coming|online)\b/)) ||
      E(/\b(what do (you|we|yall|everyone|u)( all| guys)? think|any (ideas?|thoughts|guess(es)?|suspects?|suspicions?|theories|clue who|sus)|\b(give me|give us|say|name|pick) (just )?(one|a|someone) ?(name|person)?\b|\bwhich (person|one of (you|us)|player) (is|looks)\b|just (say|name|pick) (one|someone|a name)|\b(had to|have to|gotta) (pick|choose|guess)\b|anyone (sus|suspicious|have|got|acting|weird)|anybody (sus|have|got)|thoughts|opinions|your (guess|pick|take|vote|read)|what about you|ideas|suspects|any leads|help me decide|whats the plan|talk to me|discuss)\b/) ||
      ids.length > 1 && E(/@ (or|vs) (its )?@/) && !E(/\b(vote|its|deff?|either)\b/) || ids.length > 1 && K(/아니면|냐.*냐|둘중|vs|골라/) && !NEG_KO.test(ko) ||
      K(/누구(야|임|지|일|같|인|냐|에요|예요|라고|찍|뽑|의심|누|죠|였|신|$|\?)|누군|누굴|누가(임포|범인|수상|의심|거짓|제일|젤|모르|이상)|범인(ㄴㄱ|누|은|이누)|ㄴㄱ|임포(ㄴㄱ|누)|의견|어느분|누구를|용의자|발표좀|너(는|넌)?어떻게봐|넌어떻게|촉(오|이|와)|감잡|골라|이상한사람말|다들어떻게생각|어떻게생각|어케생각|생각은|짐작|감오|감와|추리|수상한사람|의심가는|의심되는사람|힌트더|말좀해|얘기해|토론|어떤거같|어떤것같/)){
    if (E(/\bdidnt get the word|who (is|are) you\b(?! (\w+ing|gonna|on about|after)\b)/)) return give("askrole", ids);
    return give("askwho", ids.length ? ids : you && lastId ? [lastId] : []);
  }
  /* votes */
  if (E(/\bvote\b|\bvote out\b|\bkick\b|\beliminate\b|\bthrow out\b|\bget (@|him|her|them|you) out\b|\block in\b|\b(im |lets |just )?(going|go) (for |with )?@|\b(putting|put) @ (down|in)\b|^(ok )?(3 2 1|1 2 3) @|@ (down|out) (now|everyone|all)\b|\bpass (this|on this)\b|\b(clicking|click|pick|choose|choosing|picking|tap|press) @|@ out\b(?! of)|\b(waste|use) your vote\b|\beveryone (on )?@|\ball (on|in on) @|\bskip\b|\bbanish\b|\blets decide\b|\bin favou?r of @|\btime to choose\b/) && !E(/\bvote (was|is) (weird|sus)\b/) || K(/투표|찍|뽑|몰표|한표|스킵|건너뛰|내보내|쫓아|보내자|보내버|잡자|결정하|추방|저격|ㄱ표|ㅌㅍ|몰아주|눌러|통일|표갈|한명으로|기권|표는|표를|@ㄱ+$|@(으)?로(정했|가|결정|몰|간다|갑|감)/) && !K(/몰아가지|(찍|뽑)지(마|말)|투표당하|통과|레디|준비|뭘눌러|뭐눌러|어디눌러/)){
    if (ids.length && (E(/\b(waste)\b|\b(not|dont|never|no) (\w+ )?(vote|kick|skip) (\w+ )?@/) || K(/안(찍|뽑)|(찍|뽑)지(마|말|않)/))) return give("trust", ids);
    if (E(/\bwhy\b/) || K(/왜/)) return give("why", ids.length ? [ids[0]] : lastId ? [lastId] : []);
    return give("vote", aim(E(/\b(can|did|have|are|if) you\b/)));
  }
  /* he, she, them: whoever the last bot spoke of */
  var them = E(/\b(him|her|he|she|them|they|that one|this one|that guy)\b/) || K(/걔|쟤|얘|그사람|저사람|그분|저분/);
  var target = aim(); if (!target.length && them && lastAbout){ target = [lastAbout]; out.by = "them"; } if (!target.length && them && theirs.length) target = theirs;
  /* small talk that carries a word from the lists below ("good game", "not bad") */
  var praise = E(/\b(splendid|brilliant|excellent|fire|gg|well played|good (game|games|job|one|round|play|work|match)|great (game|job|round|one)|nice (one|game|job|round|play|try|work)|nicely done|bravo|well done|amazing|awesome|impressive|genius|smart|clever|so good|too good|good at|goat|goated|legend|respect|you got me|you had me|got me|fooled me|fooled us|you got us|so smooth|fooled|what a (game|round|play)|best (player|game|round|bot)|love this game|that was (so )?(fun|good|great|close|awesome|cool)|so fun|w @|@ w|mvp|big brain|congrats|congratulations)\b/) || K(/잘했|잘하|잘한|잘해(요|$)|수고|(^|[^ㄱ])ㅅㄱ|잘들하|훌륭|고생|대박|똑똑|굿|최고|ㅊㅋ|축하|멋지|멋져|멋있|재밌|재미있|재밋|즐거|ㄷㄷ|미쳤|연기.{0,4}(무엇|잘|좋|쩐|대단|굿)|천재|쩐다|쩔|완전속|속았|속아|나이스|ㄴㅇㅅ|눈치(가)?(백단|빠르|좋)|^캬|맞추네|맞히네|명탐정|예리|센스|감탄|대단|ㅈㅈ/) && !/[ㅋㅎ]ㄷ[ㅋㅎ]ㄷ/.test(low);
  var bad = E(NEG_EN) && !E(/\boff (the|my|our) list\b|\btoo good to be\b|\bhes not\b|\bnot lying\b/) && !E(/\bnot (sus|suspicious|the impostor|impostor|an impostor|guilty|lying)\b|\bisnt (sus|suspicious|the impostor|impostor|lying|guilty)\b|\bdont (suspect|think)\b/) || K(NEG_KO) && !K(/안수상|수상하지않|의심안|의심하지|의심할필요|이상하지않|이상할게|안이상|임포아니|임포는아니|임포아닌|범인아니|범인은아니|아닌듯|아닌거같|아닌것같/) || K(/못믿|안믿|믿을수없|믿음이안|안괜찮|안맞/) || E(/\b(dont|cant|do not) (trust|believe|buy)\b|\bnot (safe|clear|innocent|good|trusting)\b/);
  var notThem = E(/\b(not|isnt|cant be|wasnt|arent|never|dont think)( \w+){0,2} @|@ (is |was )?(not|isnt|wasnt|cant be|never|didnt do|no)\b/) && !E(/\bnot (sure|convinced)\b/), good = E(POS_EN) || K(POS_KO) || notThem;
  if (bad && E(/\b(sorry|my bad)\b/) || K(/미안|죄송|ㅈㅅ|쏘리|용서/) && !K(/임포|범인/)) return give("sorry", ids.length ? ids : lastId && you ? [lastId] : []);
  if (view.phase === "results" && praise) return give("praise", ids.length ? ids : you && lastId ? [lastId] : []);
  if (target.length && K(/똥촉|발연기|눈치없/)) return give("tease", target);
  if (target.length && E(/\beyeroll\b/)) return give("tease", target);
  if (target.length){
    var point = E(/\b(its|it is|it was|is it|got to be|has to be|have to be|must be|might be|could be|maybe|probably|definitely|say|saying|think|thinking|bet|obviously|clearly|100|guess|feel|feeling|sure|either|blame|suspecting|on to|onto|watching|eyes on|looking at) (\w+ ){0,3}@|@ (is|its|it is|for sure|100|definitely|again|obviously|all day|no doubt|hands down)( it)?( \?)?$|^@ (\?)?$|\bnot (sure|convinced) about @|\bsomething about @|\bits you\b|\bcaught you\b|\bit was you\b/) || K(/(네|임|인듯|인거|인것|같아|같은|같다|같음|같네|같은데|이다|이지|이죠|이여|여|이야|다|인가|각|이라고|이라니까|라니까|맞네|맞지|확실|100|백퍼|백프로|에한표|이네|인데|요|잖아|이구만|구만|일듯|일거|일것)$/) && !K(/아닌|아니|안그|않/);
    if (E(/\bblam\w+\b/) && you && lastId) return give("accuse", [lastId]);
    if (E(/\bcouldnt (spot|find|guess)\b|\b(caught|out|wrong) again\b/) && view.phase !== "debate") return give("tease", target);
    if (praise && K(/눈치/) && K(/백단|빠르|좋/)) return give("praise", target);
    if (bad && !(no && E(/\b(impostor|sus|suspicious)\b/) && E(/\bnot (the |an )?(impostor|sus|suspicious)|\bisnt\b|\bdont think\b|\bcant be\b/))) return give("accuse", target);
    if (E(/\b(stupid|dumb|noob|loser|trash|useless|suck|sucks|terrible|worst|clown|skill issue|slow|boring|lame|cringe|embarrassing|bad at|so bad|easy)\b/) || K(/바보|멍청|못해|못하|허접|노답|발컨|쪼렙|졌|느려|답답|똥촉|발연기|눈치없|어휴|한심|초보|쉽네|하수|메롱|졸고|실력|못맞|수준/) || E(/\b(plays? like|toaster|my (nan|grandma|dog|cat) (could|would|plays)|couldnt (spot|find|guess)|guessed better|caught again|better than you|rehearse\w*)\b/)) return give("tease", target);
    if (K(/ㅎㅇ|안녕|반가|왔다|왔어|왔네|하이$/) && !clueWord || E(/^(hi|hello|hey|yo|sup|welcome|good morning)( there)? @|^@ (hi|hello|hey)|\bwelcome (back )?@/) && tokens <= 4) return give("greet", ids);
    if (E(/\bhow (are|is|have|do) (you|it|things|life)\b|\bhow you (doing|been)\b|\byou (good|ok|alright)\b|\bhow is it going\b|\bwhat is up\b|\b(nice|good|great) (day|week|weekend)\b|\bhow (is|was) your\b/) || K(/잘지|어떻게지|건강|기분|요즘|별일|안부|하루어땠|하루는어|뭐하고있|괜찮으세요|몸은|오랜만|컨디션/)) return give("howareyou", target);
    if (E(/\b(thanks|thank|appreciate|cheers|obliged|grateful|merci|arigato|gamsa\w*|gomawo\w*)\b/) || K(/고마|고맙|감사|캄사|ㄳ|ㄱㅅ|땡큐|쌩유/)) return give("thanks", target);
    if (praise && !(clueWord && !E(/\b(genius|clever|smart)\b/)) && !E(/\bfits?\b/)) return give("praise", target);
    if (good && !(point && !no && !E(POS_EN) && !K(POS_KO))) return give("trust", target);
    if (point && (view.phase !== "lobby")) return give("accuse", target);
    if (E(/\b(bye|good night|see you)\b/) || K(/잘가|안녕히|ㅂㅂ|ㅃ|바이/)) return give("bye", target);
    if (E(/\b(sorry|my bad)\b/)) return give("sorry", target);
    if (E(/\bagree\w*\b/) || K(/동의|말이맞|말에/)) return give(no ? "disagree" : "agree", target);
    if (laugh && short) return give("laugh", target);
    if (E(/\bhello\b/)) return give("greet", target);
    if (ids.length && tokens <= 1 && ko.length <= 7) return give("call", ids);
  }
  /* no one named */
  if (bad && !target.length && lastId && (short || E(/\b(question|answer|you|that)\b/)) && !E(/^(thats|that is|youre|your) (wrong|right)|\bwrong\b/) && !/^(ok|yes)/.test(en) && E(/\b(shady|fishy|sus|suspicious|weird|liar|lying|dodgy|sketchy|didnt)\b/)) return give("accuse", [lastId]);
  if (!E(/^(hello|hi|hey)\b/) && E(/\b(gtg|bye|goodbye|see you|got to go|have to (go|leave)|need to go|im off|im out|good ?night|night all|last one for me|farewell|bedtime|go(ing)? (to )?(sleep|bed)|leaving|later( guys| all)?$|take care|heading (off|out))\b/) && !E(/\bnot (going|leaving)\b/) || K(/ㅂㅂ|ㅃㅇ|ㅃㅃ|ㅃ2|빠이|바이|잘가|안녕히|들어갑|들어가볼|들어갈게|가볼게|가봐야|가야(돼|해|겠|함|됨)|갈게|나갈게|나간다|간다$|이만|자러|잘자|굿밤|끄래|끌게|다음에(봐|또|봬)|내일봐|또봐|또만나|퇴장/)) return give("bye", ids);
  if (E(/\b(thanks|thank|appreciate|cheers|obliged|grateful|merci|arigato|gamsa\w*|gomawo\w*)\b/) || K(/고마|고맙|감사|캄사|ㄳ|ㄱㅅ|땡큐|쌩유/)) return give("thanks", ids.length ? ids : lastId ? [lastId] : []);
  if (E(/\b(sorry|my bad|oops|apolog\w+|mb|forgive)\b/) || K(/미안|죄송|ㅈㅅ|쏘리|잘못했|잘못눌|용서/)) return give("sorry", ids.length ? ids : lastId ? [lastId] : []);
  if (E(/\bhow (are|is|have) (you|it|things|life|everyone|everybody)\b|\bhow you (doing|been)\b|\byou (all |guys )?(doing )?(good|ok|alright) \?|\bhow is it going\b|\bwhat is up\b|\bhows? (everyone|everybody|yall)\b|\bwhats? up\b|\b(everyone|everybody) (doing |feeling )?(ok|well|good|alright|fine)\b|\bhow (was|is) (\w+ )?your\b|\bhow is (everyone|everybody|yall|all)\b|\b(keeping|doing) well\b|\bhow you guys\b/) || K(/오랜만|컨디션|잘지|어떻게지|건강|기분(은|이|어)|요즘(어|은|다들)|별일|안부|다들(어때|괜찮)/)) return give("howareyou", you && lastId ? [lastId] : []);
  if (E(/\b(stupid|dumb|dumber|toaster|know it all|noob|noobs|loser|losers|trash|useless|suck|sucks|terrible|clown|clowns|skill issue|boring|lame|embarrassing|easy win|too easy|bad at this|so bad)\b/) || K(/바보|멍청|못해|못하네|허접|노답|발컨|쪼렙|답답|한심|하수|껌이|쉽네|너무쉬/)) return give("tease", you && lastId ? [lastId] : []);
  if (E(/^(hi|hello|hey|heyy|yo|yoo|sup|hai|howdy|morning|greetings|good (morning|evening|afternoon|day)|welcome|annyeong\w*|shalom|im (back|here)|back)\b|\bhas arrived\b/) && !E(/\b(who|vote|why|clue)\b/) || K(/다들반가|^(안녕|안뇽|안냥|하이|ㅎㅇ|하잉|하위|헬로|반가|샬롬|방가|굿모닝|좋은아침|좋은저녁)|안녕하|안뇽|평안|인사|반갑|저왔|나왔|왔습니다|왔어요|돌아왔|샬롬|하이여러|하이루|하이하이/)) return give("greet", ids);
  if (praise) return give("praise", ids.length ? ids : lastId && you ? [lastId] : []);
  if (E(/\b(ready|everyone set|all set|start|starting|begin|lets go|lets play|lets start|shall we|go go|good luck)\b/) || K(/시작|준비|레디|ㄱㄱ|고고|ㄱ$|가즈아|가자|출발|빨리하|스타트|ㄹㄷ/)) return give("ready", []);
  if (E(/\b(could be any(one|body)|50 50|fifty fifty|faintest|change my mind|(brain|head|mind) is (so )?(empty|blank)|i dont know|no idea|no clue|not (so |really |very |too )?sure|cant tell|hard to (say|tell)|cant decide|stumped|아이고|can not decide|any of (them|you|us)|all (the )?clue(s)? (is|are) (similar|the same|fine|good)|tough one|confus\w+|torn|hm+|hmm\w*|umm*|erm|unsure|lost|molla|tricky|everyone (seems|looks|sounds) (fine|ok|good|innocent))\b/) || K(/모르겠|몰라|몰겠|모르게|ㅁㄹ|글쎄|헷갈|헛갈|흠|음$|감이.{0,3}안|감안|긴가민가|어렵구|어려운|어렵네|어렵다|어려워|애매|아리송|갸우뚱|다맞는거|다맞는것|다비슷/)) return give("unsure", lastAbout ? [lastAbout] : []);
  if (E(/^(yes|same|agreed?|i agree|true|right|exactly|facts?|fr|for real|real|this|ok|sure|of course|totally|definitely|absolutely|makes sense|good point|fair|fair enough|i believe you( \w+)?$|i know right|yes same|me too|thats (true|right|fair)|100|indeed|correct|great point)\b/) && !E(/\bbut\b/) && tokens <= 7 || E(/\b(what @ said|my opinion (also|too|exactly)|exactly what i|i agree|agreed|good point|i think so too|same here|with you)\b/) && !no || K(/동감|나두|그생각했|듣고보니|^내말이|^콜$|그렇네$|^(ㅇㅇ|ㅇㅈ|ㅇㅋ|ㄹㅇ|인정|맞아|맞음|맞습|맞는말|맞네|맞지|마자|마쟈|마즘|그러게|그니까|그러니까|그치|그쵸|그렇지|그렇네|그렇죠|동의|나도|저도|옳|응|웅|넵|넹|네$|네네|예$|오케이|좋아|좋습|당연|격공|공감|그런거같|그런것같|그럼|찬성|일리)/)) return give("agree", lastAbout ? [lastAbout] : ids);
  if (E(/^(no|disagree|i disagree|wrong|not really|cap|doubt|no way|nuh uh|dont think so|i dont think so|i doubt|your wrong|thats (wrong|not|cap)|not true|false|hmm no)\b/) || E(/\b(disagree|dont agree|dont think so|not true|your wrong|you are wrong)\b/) || K(/^(ㄴㄴ|ㄴ$|노노|노$|아닌데|아니야|아니거든|아니다|아니에요|아닙|아냐|아니$|반대|에이|그건아|그건좀|틀렸|설마|말도안|무슨소리|뭔소리|절대아)|반대|동의(하기어|못|안)|그건아니|아닌거같|아닌것같|아닌듯|그건좀/)) return give("disagree", lastAbout ? [lastAbout] : ids);
  if (E(/\bi (think|am|m)\b.*\b(impostor|sus)\b/) && lastId && you) return give("accuse", [lastId]);
  if (laugh || E(/\b(funny|hilarious|im (dying|crying|dead))\b/) || K(/웃겨|웃기|빵터|웃음|죽겠네/)) return give("laugh", []);
  if (lastId && en === "?" || /^\?+$/.test(raw)) return give("why", lastId ? [lastId] : []);
  if (lastId && !out.human.length && q && short && E(/^(really|seriously|for real|what|huh)\b/) || K(/^(진짜|진짜루|진짜로|정말|정말요|정말로|ㄹㅇ|레알|엥|응)\?$/) && lastId) return give("why", [lastId]);
  if (E(/\b(someone|somebody|one of (you|us)|theres an? impostor|whoever)\b.*\b(lying|liar|impostor|admit|sus|quiet)\b/)) return give("askrole", []);
  return out;
}
var api = { hear: hear, ACTS: ACTS, people: people };
if (typeof module === "object" && module.exports) module.exports = api; else root.ImpEars = api;
})(typeof window !== "undefined" ? window : globalThis);
