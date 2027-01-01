/* own-lists-ui.js · players' own word lists for Impostor, drawn: the panel on My profile and the window over the lobby
   ─────────────────────────────────────────────────────────────────
   own-lists.js says what a list may hold and keeps it. My profile has the lists standing in the page; in Impostor's lobby
   "Your lists" opens the same ones in a window, so nobody leaves their seat to change a word. Fetched when somebody looks.
   Everything is saved as it is done; what is taken away can be had back with one tap.

     TPOwnUI.panel(box)                       the lists, in the page
     TPOwnUI.open({ by, play, now, bots })    the window; play(id) puts a list into the room, bots() counts the room's bots
     TPOwnUI.see(topic, name, by)             the words of the room's list, for everybody in the lobby
   The window's frame is host-menu.css's. Checked by tests/check-v2-own-lists.js and tests/own-lists.mjs. */
(function(root){
"use strict";
var O = root.TPOwn, W = {
  title:   ["Your Impostor lists", "내 임포스터 단어 목록"],
  lead:    ["Play Impostor with words you choose, from a camp, your class or a verse you love.", "수련회, 우리 반, 좋아하는 말씀까지, 직접 고른 단어로 임포스터를 해 보세요."],
  ideas:   ["Start with one of these and change it as you like.", "이 중 하나로 시작해서 마음대로 바꿔 보세요."],
  start:   ["Start with \u201C{n}\u201D", "\u201C{n}\u201D 목록으로 시작하기"],
  make:    ["Make a list", "목록 만들기"],
  most:    ["{n} lists is the most. Remove one to make another.", "목록은 {n}개까지 만들 수 있어요. 하나를 지우면 새로 만들 수 있어요."],
  guest:   ["As a guest, your lists stay on this device. They come along when you make an account.", "게스트의 목록은 이 기기에만 있어요. 계정을 만들면 함께 옮겨져요."],
  counts:  ["Rounds with your own list count for shells and badges when {n} or more people play.", "내 목록으로 한 라운드는 {n}명 이상이 함께할 때 조가비와 배지에 반영돼요."],
  unnamed: ["My list", "내 목록"],
  nWords:  ["{n} words", "단어 {n}개"],
  oneWord: ["1 word", "단어 1개"],
  more:    ["{n} more to go", "{n}개 더 필요해요"],
  people:  ["for people only", "사람끼리만"],
  bots:    ["bots can play too", "봇도 함께"],
  play:    ["Play", "선택"],
  playIt:  ["Play this list", "이 목록으로 하기"],
  playing: ["Chosen", "선택됨"],
  edit:    ["Change {n}", "{n} 바꾸기"],
  newList: ["New list", "새 목록"],
  name:    ["List name", "목록 이름"],
  words:   ["Words", "단어"],
  word:    ["Type a word", "단어 쓰기"],
  add:     ["Add", "추가"],
  many:    ["Several at once? Put commas between them, or paste a list.", "여러 개는 쉼표로 나누거나 목록을 붙여 넣으세요."],
  harder:  ["With {n} or more, the last guess gets harder.", "{n}개 이상이면 마지막 추측이 더 어려워져요."],
  mixed:   ["Words you typed are for people only. Bots know our words.", "직접 쓴 단어는 사람끼리만 할 수 있어요. 봇은 13 Pages 단어만 알아요."],
  allOurs: ["Bots can play this list too.", "이 목록은 봇도 함께할 수 있어요."],
  ours:    ["Pick from our words", "13 Pages 단어에서 고르기"],
  topic:   ["Topic", "주제"],
  copy:    ["Copy this list", "목록 복사"],
  remove:  ["Remove this list", "목록 지우기"],
  done:    ["Done", "완료"],
  back:    ["Back", "뒤로"],
  undo:    ["Undo", "되돌리기"],
  copied:  ["This is the copy. Change it as you like.", "복사한 목록이에요. 마음대로 바꿔 보세요."],
  copyOf:  ["{n} 2", "{n} 2"],
  gone:    ["\u201C{n}\u201D is removed.", "\u201C{n}\u201D 단어를 뺐어요."],
  listGone:["\u201C{n}\u201D is removed.", "\u201C{n}\u201D 목록을 지웠어요."],
  drop:    ["Remove {n}", "{n} 빼기"],
  change:  ["Change {n}", "{n} 바꾸기"],
  oneIn:   ["\u201C{n}\u201D is in.", "\u201C{n}\u201D 단어를 넣었어요."],
  nIn:     ["{n} words are in.", "단어 {n}개를 넣었어요."],
  oursIn:  ["\u201C{n}\u201D is one of our words, so bots know it too.", "\u201C{n}\u201D 단어는 13 Pages에도 있어서 봇도 알아요."],
  nTwice:  ["{n} already there.", "{n}개는 이미 있어요."],
  nNot:    ["{n} can't be used.", "{n}개는 쓸 수 없어요."],
  nOver:   ["{n} didn't fit: {m} words is the most.", "{n}개는 못 넣었어요. {m}개까지 돼요."],
  empty:   ["Type a word first.", "먼저 단어를 써 주세요."],
  letters: ["Use letters or numbers, please.", "글자나 숫자로 써 주세요."],
  long:    ["That's a little long for the card. Up to {n} letters.", "카드에 쓰기에는 조금 길어요. 한글은 {k}자까지예요."],
  rude:    ["Let's choose a kinder word.", "더 고운 말로 써 주세요."],
  common:  ["That word is said all the time, so nobody could chat. Try another one.", "자주 쓰는 말이라 채팅을 할 수 없게 돼요. 다른 단어를 써 주세요."],
  twice:   ["That word is in the list already.", "이미 목록에 있는 단어예요."],
  full:    ["{n} words is the most. Remove one to add another.", "단어는 {n}개까지예요. 하나를 빼면 넣을 수 있어요."],
  few:     ["{n} more to go before you can play this list.", "{n}개를 더 넣으면 이 목록으로 할 수 있어요."],
  aWord:   ["Change the word", "단어 바꾸기"],
  theWord: ["Word", "단어"],
  inKo:    ["The same in Korean, if you like", "한국어로도 쓸 수 있어요"],
  inEn:    ["The same in English, if you like", "영어로도 쓸 수 있어요"],
  both:    ["Players see it in their own language. With one word only, everyone sees that one.", "두 언어로 쓰면 각자 자기 언어로 보여요. 하나만 쓰면 모두 그 단어를 봐요."],
  otherKo: ["Write this one in Korean.", "여기는 한국어로 써 주세요."],
  otherEn: ["Write this one in English.", "여기는 영어로 써 주세요."],
  save:    ["Save", "저장"],
  takeOut: ["Remove", "빼기"],
  botsQ:   ["Bots don't know these words", "봇은 이 단어들을 몰라요"],
  botsOne: ["You typed some of them, and bots only know ours. Take the bot out of the lobby and play this list?", "직접 쓴 단어가 있어요. 봇은 13 Pages 단어만 알아요. 봇을 내보내고 이 목록으로 할까요?"],
  botsP:   ["You typed some of them, and bots only know ours. Take the {n} bots out of the lobby and play this list?", "직접 쓴 단어가 있어요. 봇은 13 Pages 단어만 알아요. 봇 {n}명을 내보내고 이 목록으로 할까요?"],
  botsYes: ["Play without bots", "봇 없이 하기"],
  botsNo:  ["Keep bots", "봇과 계속하기"],
  seeBy:   ["{n} made this list. In the round, all of its words are on everyone's board.", "{n}님이 만든 목록이에요. 라운드에서는 모든 단어가 모두의 판에 보여요."],
  seeMine: ["You made this list. In the round, all of its words are on everyone's board.", "내가 만든 목록이에요. 라운드에서는 모든 단어가 모두의 판에 보여요."],
  failed:  ["That didn't reach the lobby. Please try again.", "로비에 전해지지 않았어요. 다시 해 주세요."]
};
/* What a list could be. Ours by their key: one that has left the bank is simply not in it. */
var IDEAS = [
  { n: ["Youth camp", "청소년 수련회"], w: [["Campfire", "모닥불"], ["Guitar", "기타"], ["Marshmallow", "마시멜로"], ["Tent", "텐트"], ["Flashlight", "손전등"], ["Choir", "성가대"], ["Snacks", "간식"], ["Sunrise", "해돋이"], ["Talent show", "장기 자랑"], ["Sleeping bag", "침낭"], ["Name tag", "이름표"], ["Bus ride", "버스 여행"]] },
  { n: ["Animals and food", "동물과 음식"], from: ["animals", "food"], each: 6 },
  { n: ["People and places", "인물과 장소"], from: ["people", "places"], each: 6 }
];
function ko(){ return typeof RRG !== "undefined" && RRG.langPref() === "ko"; }
function t(k, p){ var s = W[k][ko() ? 1 : 0]; Object.keys(p || {}).forEach(function(x){ s = s.split("{" + x + "}").join(p[x]); }); return s; }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
function ic(n){ return RRG.ic(n); }
function $(id){ return document.getElementById(id); }
function sound(n){ try { if (root.TPSfx) TPSfx.play(n); } catch(e){} }
function named(l){ return l.name || t("unnamed"); }
function said(x){ return O.label(O.entry(x), ko()) || x.t || x.b; }
function people(l){ return l.words.some(function(x){ return !O.isOurs(O.entry(x)); }); }
function nWords(n){ return n === 1 ? t("oneWord") : t("nWords", { n: n }); }
function btn(a, words, cls, icon, id, label){ return '<button type="button" data-ol="' + a + '"' + (id ? ' data-id="' + esc(id) + '"' : "") + (cls ? ' class="' + cls + '"' : "") + (label ? ' aria-label="' + esc(label) + '"' : "") + ">" + (icon ? ic(icon) : "") + (words ? "<span>" + esc(words) + "</span>" : "") + "</button>"; }

/* our words come with the bank: Impostor has it, My profile fetches it when there is something to show with it */
var bankOn = null;
function bank(){
  if (root.IMPOSTOR_BANK) return Promise.resolve(true);
  if (!bankOn) bankOn = new Promise(function(ok){
    var s = document.createElement("script"), me = document.querySelector('script[src*="own-lists-ui.js"]'); s.src = "impostor-bank.js" + (me ? me.getAttribute("src").replace(/^[^?]*/, "") : "");
    s.onload = function(){ ok(true); }; s.onerror = function(){ bankOn = null; ok(false); }; document.head.appendChild(s);
  });
  return bankOn;
}
function idea(i){
  var d = IDEAS[i], B = root.IMPOSTOR_BANK; if (d.w) return d.w.map(function(p){ var m = O.match(p[0]); return m ? { b: m.w } : { t: p[ko() ? 1 : 0], o: p[ko() ? 0 : 1] }; });
  return !B ? [] : [].concat.apply([], d.from.map(function(id){ var c = B.categories.filter(function(c){ return c.id === id; })[0]; return !c ? [] : c.words.slice().sort(function(a, b){ return a.tier - b.tier; }).slice(0, d.each).map(function(w){ return { b: w.w }; }); }));
}

/* ── the lists, in the page or in the window ── */
var box = null, el = null, opt = {}, view = "", cur = "", wid = "", draft = "", note = null, noteT = 0, openAt = 0, topic = "", last = {}, seen = null;
function row(l){
  var n = l.words.length, few = n < O.MIN, chosen = view === "lists" && opt.now && opt.now() === l.id, b = document.createElement("i"), some = l.words.slice(0, 7).map(said).join(", ");
  return '<li class="ol-row">' + '<button type="button" class="ol-go" data-ol="edit" data-id="' + esc(l.id) + '" aria-label="' + esc(t("edit", { n: named(l) }) + ", " + nWords(n)) + '"><span class="ol-t"><b>' + esc(named(l)) + "</b><small>" + esc(nWords(n) + " · " + (few ? t("more", { n: O.MIN - n }) : t(people(l) ? "people" : "bots"))) + "</small>" +
    (some ? '<small class="ol-some">' + esc(some) + "</small>" : "") + "</span>" + ic(opt.play && view === "lists" ? "pencil" : "right") + "</button>" +
    (opt.play && view === "lists" ? btn("play", t(chosen ? "playing" : "play"), "ol-small" + (chosen ? " is-now" : " primary"), chosen ? "check" : "", l.id, t(chosen ? "playing" : "playIt") + ": " + named(l)) : "") + "</li>";
}
function listsHTML(){
  var all = O.all(), h = "";
  if (!all.length){
    return '<p class="hm-ask">' + esc(t("lead")) + '</p><p class="hm-say">' + esc(t("ideas")) + '</p><ul class="ol-ideas">' + IDEAS.map(function(d, i){ var w = idea(i); return w.length < O.MIN ? "" : '<li><button type="button" data-ol="idea" data-id="' + i + '" aria-label="' + esc(t("start", { n: d.n[ko() ? 1 : 0] })) + '"><b>' + esc(d.n[ko() ? 1 : 0]) + '</b><span class="ol-few">' + w.slice(0, 5).map(function(x){ return "<i>" + esc(said(x)) + "</i>"; }).join("") + "</span>" + ic("plus") + "</button></li>"; }).join("") + "</ul>";
  }
  h += '<ul class="ol-list">' + all.map(row).join("") + "</ul>";
  return h + '<p class="hm-say">' + esc(t("counts", { n: O.COUNTS })) + "</p>";
}
function guestSay(){ return typeof RRG !== "undefined" && !RRG.user && O.known() ? '<p class="hm-say">' + esc(t("guest")) + "</p>" : ""; }
function makeHTML(){ var n = O.all().length; return n >= O.LISTS ? '<p class="hm-say">' + esc(t("most", { n: O.LISTS })) + "</p>" : btn("new", t("make"), n || view === "lists" && opt.play ? "ol-wide" : "ol-wide primary", "plus"); }
function noteHTML(){ return !note ? "" : '<p class="ol-note' + (note.bad ? " bad" : "") + '" role="' + (note.bad ? "alert" : "status") + '"><span>' + esc(note.words) + "</span>" + (note.back ? btn("undo", t("undo"), "ol-undo", "undo") : "") + "</p>"; }
function tell(words, how){ note = Object.assign({ words: words }, how || {}); clearTimeout(noteT); noteT = setTimeout(function(){ note = null; paint(); }, note.back ? 9000 : 6000); }
function hush(){ note = null; clearTimeout(noteT); }
/* only what changed is written: a tap on the way down keeps its button, a finger on the keyboard its field */
function put(e, html){ if (e && e._ol !== html){ e._ol = html; e.innerHTML = html; } }

function paintPanel(){
  if (!box) return;
  if (!box.firstChild) box.innerHTML = '<h2></h2><div class="ol-body"></div><div class="ol-made"></div><div class="ol-foot"></div>';
  var was = view, all = O.all(); view = view === "lists" ? "" : view;
  put(box.children[0], RRG.ic("mask") + esc(t("title")));
  put(box.children[1], !O.known() && !all.length ? "" : listsHTML()); put(box.children[2], el && !el.hidden ? "" : noteHTML()); put(box.children[3], !O.known() && !all.length ? "" : makeHTML() + guestSay());
  view = was; if (!all.length || all.some(function(l){ return l.words.some(function(x){ return x.b; }); })) if (!root.IMPOSTOR_BANK) bank().then(function(ok){ if (ok) paint(); });
}

/* ── the window ── */
function build(){
  if (el) return;
  el = document.createElement("div"); el.id = "ownSheet"; el.className = "peek-overlay hm-sheet ol-sheet"; el.hidden = true;
  el.innerHTML = '<div class="peek-card hm-card" role="dialog" aria-modal="true" aria-labelledby="olT"><div class="hm-head"><button type="button" class="hm-x ol-back" data-ol="back" hidden>' + ic("left") + '</button><h2 id="olT" tabindex="-1"></h2><button type="button" class="hm-x ol-x" data-ol="x">' + ic("x") + '</button></div><div class="hm-body"></div><div class="hm-foot"></div></div>';
  document.body.appendChild(el); wire(el);
  el.addEventListener("click", function(e){ if (e.target === el && Date.now() - openAt > 400) close(true); });
  el.addEventListener("keydown", function(e){
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); if (view === "word" || view === "bots") go(view === "word" ? "edit" : "lists"); else close(true); return; }
    if (e.key !== "Tab") return;
    var bs = [].filter.call(el.querySelectorAll("button, input, textarea, select"), function(b){ return !b.disabled && b.tabIndex >= 0 && b.getClientRects().length; }), i = bs.indexOf(document.activeElement);
    if (bs.length){ e.preventDefault(); bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); }
  });
}
function wire(e){
  e.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-ol]"); if (b && !b.disabled) press(b.getAttribute("data-ol"), b.getAttribute("data-id"), b); });
  e.addEventListener("submit", function(ev){ ev.preventDefault(); if (ev.target.id === "olForm") typed(true); else if (ev.target.id === "olWordForm") saveWord(); });
  e.addEventListener("keydown", function(ev){ if (ev.target.id === "olWord" && ev.key === "Enter" && !ev.shiftKey && !rrgComposing(ev)){ ev.preventDefault(); typed(true); } });
  e.addEventListener("input", function(ev){
    var id = ev.target.id;
    if (id === "olWord"){ if (/\n/.test(ev.target.value) && !ev.isComposing) typed(true); else if (note && note.bad){ hush(); paint(); } grow(ev.target); }      // a pasted list, or a phone's own Enter
    else if (id === "olName") rename(ev.target.value);
    else if (id === "olA" || id === "olB"){ if (note && note.bad){ hush(); put($("olNote"), ""); } wordLabels(); }
  });
  e.addEventListener("change", function(ev){ if (ev.target.id === "olTopic"){ topic = ev.target.value; paint(); } });
}
function grow(a){ a.style.height = ""; if (a.scrollHeight > a.clientHeight + 2) a.style.height = Math.min(120, a.scrollHeight + 2) + "px"; }
function skeleton(v){
  if (v === "edit") return '<label class="ol-l" for="olName">' + esc(t("name")) + '</label><input id="olName" type="text" maxlength="40" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(t("unnamed")) + '"><p class="ol-bad" id="olNameBad" role="alert"></p>' +
    '<label class="ol-l" for="olWord">' + esc(t("words")) + ' <span id="olCount" class="ol-count"></span></label><form id="olForm" class="ol-line" novalidate><textarea id="olWord" rows="1" maxlength="2000" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="enter" placeholder="' + esc(t("word")) + '"></textarea><button type="submit"><span>' + esc(t("add")) + '</span></button></form>' +
    '<p class="ol-hint" id="olHint"></p><ul id="olWords" class="ol-words"></ul><div id="olOurs"><label class="ol-l" for="olTopic">' + esc(t("ours")) + '</label><select id="olTopic" aria-label="' + esc(t("topic")) + '"></select><div id="olPicks" class="ol-picks"></div></div><div id="olMore" class="ol-more"></div>';
  if (v === "word") return '<form id="olWordForm" novalidate><label class="ol-l" for="olA">' + esc(t("theWord")) + '</label><input id="olA" type="text" maxlength="40" autocomplete="off" autocapitalize="words" spellcheck="false"><label class="ol-l" for="olB" id="olBL"></label><input id="olB" type="text" maxlength="40" autocomplete="off" autocapitalize="words" spellcheck="false"><p class="ol-hint">' + esc(t("both")) + "</p></form>";
  return "";
}
var lang = "";
function go(v, id){ view = v; if (id !== undefined) cur = id; hush(); draw(true); var h = $("olT"); if (h) h.focus({ preventScroll: true }); el.querySelector(".hm-body").scrollTop = 0; }
function draw(fresh){
  if (!el || el.hidden) return;
  var body = el.querySelector(".hm-body"), foot = el.querySelector(".hm-foot"), l = cur ? O.get(cur) : null;
  if (view === "edit" && cur && !l){ view = "lists"; cur = ""; if (!opt.play) return close(true); fresh = true; }      // removed on another device
  if (view === "word" && !(l && l.words.some(function(x){ return x.id === wid; }))){ view = "edit"; fresh = true; }
  el.dataset.view = view; el.querySelector(".ol-back").hidden = !(view === "word" || view === "bots" || view === "edit" && opt.play);
  el.querySelector(".ol-back").setAttribute("aria-label", t("back")); el.querySelector(".ol-x").setAttribute("aria-label", RRG.t("common.close"));
  if (fresh){ body._ol = null; body.innerHTML = skeleton(view); foot._ol = null; last = {}; }
  if (view === "lists"){ $("olT").textContent = t("title"); put(body, listsHTML()); put(foot, noteHTML() + makeHTML() + guestSay()); }
  else if (view === "see"){ $("olT").textContent = seen.name; put(body, '<p class="hm-ask">' + esc(t(seen.mine ? "seeMine" : "seeBy", { n: seen.by })) + '</p><ul class="ol-words is-seen">' + seen.words.map(function(w){ return "<li><span>" + esc(O.label(w, ko())) + "</span></li>"; }).join("") + "</ul>"); put(foot, btn("x", t("done"), "ol-wide primary")); }
  else if (view === "bots"){ var n = opt.bots(); $("olT").textContent = t("botsQ"); put(body, '<p class="hm-ask">' + esc(t(n === 1 ? "botsOne" : "botsP", { n: n })) + "</p>"); put(foot, noteHTML() + '<div class="hm-two">' + btn("botsYes", t("botsYes"), "primary") + btn("back", t("botsNo")) + "</div>"); }
  else if (view === "word"){
    var x = l.words.filter(function(x){ return x.id === wid; })[0]; $("olT").textContent = t("aWord");
    if (fresh){ $("olA").value = x.t || ""; $("olB").value = x.o || ""; } wordLabels();
    if (!foot._ol) put(foot, '<div id="olNote"></div><div class="hm-two">' + btn("saveWord", t("save"), "primary") + btn("dropWord", t("takeOut")) + "</div>"); put($("olNote"), noteHTML());
  } else drawEdit(l, fresh, foot);
}
function drawEdit(l, fresh, foot){
  var ws = l ? l.words : [], n = ws.length, B = root.IMPOSTOR_BANK;
  $("olT").textContent = l ? named(l) : t("newList");
  if (fresh){ $("olName").value = l ? l.name : draft; }
  $("olCount").textContent = n < O.MIN ? n + " / " + O.MIN + " · " + t("more", { n: O.MIN - n }) : nWords(n);
  put($("olHint"), esc(n < 3 ? t("many") : n >= O.MIN && n < 12 ? t("harder", { n: 12 }) : people(l) ? t("mixed") : n >= O.MIN ? t("allOurs") : t("many")));
  // the newest stands first, right under the field it was typed in
  var fresh2 = {}; ws.forEach(function(x){ if (last.w && !last.w[x.id]) fresh2[x.id] = 1; }); last.w = {}; ws.forEach(function(x){ last.w[x.id] = 1; });
  put($("olWords"), ws.slice().reverse().map(function(x){ var s = said(x), own = !x.b; return '<li' + (fresh2[x.id] ? ' class="is-new"' : "") + ">" + (own ? '<button type="button" class="ol-w" data-ol="word" data-id="' + esc(x.id) + '" aria-label="' + esc(t("change", { n: s })) + '">' + esc(s) + "</button>" : "<span>" + esc(s) + "</span>") + '<button type="button" class="ol-out" data-ol="drop" data-id="' + esc(x.id) + '" aria-label="' + esc(t("drop", { n: s })) + '">' + ic("x") + "</button></li>"; }).join(""));
  $("olOurs").hidden = !B;
  if (B){
    if (!B.categories.some(function(c){ return c.id === topic; })) topic = B.categories[0].id;
    put($("olTopic"), B.categories.map(function(c){ return '<option value="' + esc(c.id) + '">' + esc(ko() ? c.nameKo : c.name) + "</option>"; }).join("")); $("olTopic").value = topic;
    var has = {}; ws.forEach(function(x){ if (x.b) has[x.b] = x.id; });
    var words = B.categories.filter(function(c){ return c.id === topic; })[0].words, sig = topic + ko();
    if (last.picks !== sig){ last.picks = sig; put($("olPicks"), words.map(function(w){ return '<button type="button" data-ol="pick" data-id="' + esc(w.w) + '">' + esc(O.label(w, ko())) + "</button>"; }).join("")); }
    [].forEach.call($("olPicks").children, function(b){ b.setAttribute("aria-pressed", has[b.getAttribute("data-id")] ? "true" : "false"); });
  }
  put($("olMore"), !l || !n ? "" : (O.all().length < O.LISTS ? btn("copy", t("copy"), "ol-small", "copy") : "") + btn("remove", t("remove"), "ol-small ol-red", "trash"));
  if (!foot._ol) put(foot, '<div id="olNote"></div><div id="olEnd"></div>');
  put($("olNote"), noteHTML()); var isNow = opt.now && l && opt.now() === l.id;
  put($("olEnd"), opt.play && n >= O.MIN && !isNow ? btn("play", t("playIt"), "ol-wide primary", "play", l.id) : btn("end", t("done"), "ol-wide primary"));
}
function wordLabels(){ var a = $("olA"); if (a) $("olBL").textContent = t(O.korean(a.value) ? "inEn" : "inKo"); }
function paint(){ if (lang !== String(ko())){ lang = String(ko()); if (el && !el.hidden && (view === "edit" || view === "word")){ var keep = ["olName", "olWord", "olA", "olB"].map(function(i){ return $(i) && $(i).value; }); draw(true); ["olName", "olWord", "olA", "olB"].forEach(function(i, k){ if ($(i) && keep[k] != null) $(i).value = keep[k]; }); } } paintPanel(); draw(); }

/* ── what is pressed ── */
function press(a, id, b){
  if (a === "x" || a === "end") return close(true);
  if (a === "back") return go(view === "word" ? "edit" : "lists");
  if (a === "undo"){ var u = note && note.back; hush(); if (u) u(); return paint(); }
  if (a === "new" || a === "edit" || a === "idea"){
    if (a === "idea"){ cur = O.make(IDEAS[id].n[ko() ? 1 : 0], idea(+id)); } else cur = a === "edit" ? id : "";
    draft = ""; topic = ""; return bank().then(function(){ if (!el || el.hidden) show("edit", b); else go("edit"); });
  }
  if (a === "play") return play(id);
  if (a === "botsYes") return play(cur, true);
  if (a === "word"){ wid = id; go("word"); $("olA").focus({ preventScroll: true }); return; }
  if (a === "saveWord") return saveWord();
  if (a === "dropWord"){ var w = wid; go("edit"); return take(w); }
  if (a === "drop") return take(id);
  if (a === "pick"){
    var l = O.get(cur), has = l && l.words.filter(function(x){ return x.b === id; })[0];
    if (has) return take(has.id, true);
    var no = into({ b: id }); if (no) tell(t(no, { n: O.MAX }), { bad: true }); else { hush(); sound("tap"); } return paint();
  }
  if (a === "copy"){ var was = O.get(cur); if (!was) return; id = O.copy(cur, fit(t("copyOf", { n: named(was) }), named(was))); if (id){ go("edit", id); tell(t("copied")); paint(); } return; }
  if (a === "remove"){
    var gone = O.get(cur); if (!gone) return; O.remove(cur); cur = "";
    var back = { back: function(){ O.back(gone); } };
    if (opt.play) go("lists"); else close(true);
    tell(t("listGone", { n: named(gone) }), back); return paint();
  }
}
function fit(n, or){ return O.wrong(n, true) ? or : n; }
/* The list is made with its first word, or its name: opening the window and closing it again leaves nothing behind. */
function into(x){ if (cur) return O.add(cur, x); cur = O.make(draft, [x]); return cur ? "" : "full"; }
function take(id, quiet){
  var l = O.get(cur), x = l && l.words.filter(function(x){ return x.id === id; })[0]; if (!x) return;
  O.drop(cur, id); if (quiet) hush(); else tell(t("gone", { n: said(x) }), { back: function(){ O.back(l, x); } }); paint();
}
function rename(v){
  var bad = v.trim() ? O.wrong(v, true) : ""; put($("olNameBad"), bad ? esc(why(bad, true)) : ""); if (bad) return;
  if (cur) O.name(cur, v); else draft = O.clean(v);
}
function why(k, isName){ return t(k, { n: k === "long" ? (isName ? O.NAME_WIDE : O.WIDE) : O.MAX, k: Math.floor((isName ? O.NAME_WIDE : O.WIDE) / 1.7) }); }
function typed(){
  var a = $("olWord"), text = a.value, ws = O.split(text), one = ws.length < 2, got = 0, twice = 0, not = 0, over = 0, mine = null, bad = "";
  if (!ws.length) bad = O.wrong(text) || "letters";
  ws.forEach(function(w){
    var m = O.match(w), x = m ? { b: m.w } : { t: w }, no = m ? "" : O.wrong(w); if (!no) no = into(x);
    if (!no){ got++; if (m) mine = m; } else if (no === "twice") twice++; else if (no === "full") over++; else not++;
    if (no) bad = no;
  });
  if (one && bad) tell(why(bad), { bad: true });
  else if (one) tell(mine ? t("oursIn", { n: O.label(mine, ko()) }) : t("oneIn", { n: ws[0] }));
  else tell([got === 1 ? t("oneIn", { n: "1" }).replace(/["\u201C\u201D]/g, "") : t("nIn", { n: got }), twice && t("nTwice", { n: twice }), not && t("nNot", { n: not }), over && t("nOver", { n: over, m: O.MAX })].filter(Boolean).join(" "));
  if (!(one && bad)){ a.value = ""; if (got) sound("tap"); }
  grow(a); a.focus({ preventScroll: true }); paint();
}
function saveWord(){
  var a = $("olA").value, b = $("olB").value, no = O.wrong(a) || (b.trim() ? O.wrong(b) : ""), x;
  if (!no && b.trim() && O.korean(a) === O.korean(b)) no = O.korean(a) ? "otherEn" : "otherKo";
  if (!no){ var m = O.match(a); x = m ? { b: m.w } : b.trim() ? { t: O.clean(a), o: O.clean(b) } : { t: O.clean(a) }; no = O.set(cur, wid, x); }
  if (no){ tell(why(no), { bad: true }); return paint(); }
  go("edit"); paint();
}
function play(id, noBots){
  var l = O.get(id); if (!l || !opt.play) return; cur = id;
  if (l.words.length < O.MIN){ go("edit", id); tell(t("few", { n: O.MIN - l.words.length }), { bad: true }); return paint(); }
  if (opt.now && opt.now() === id && view === "lists") return close(true);
  if (people(l) && opt.bots && opt.bots() && !noBots) return go("bots", id);
  Promise.resolve(opt.play(id, named(l))).then(function(){ sound("confirm"); close(true); }, function(){ tell(t("failed"), { bad: true }); paint(); });
}

/* ── open and close ── */
function show(v, by){ build(); openAt = Date.now(); el._by = by || null; el.hidden = false; hush(); go(v); if (root.TPSoft && TPSoft.veils) TPSoft.veils(); }
function close(back){
  if (!el || el.hidden) return;
  if (view === "edit" && !cur && draft) O.make(draft, []);
  if (opt.left) opt.left(function(n){ return n || t("unnamed"); });      // the lobby's list may be the one that changed
  var b = el._by; el.hidden = true; view = ""; hush(); if (box) opt = {}; paintPanel();
  if (back && b) try { (b.isConnected ? b : box && box.querySelector("button") || document.body).focus({ preventScroll: true }); } catch(e){}
}
O.on(paint);
document.addEventListener("tp-lang-change", paint);

root.TPOwnUI = {
  panel: function(e){ box = e; e.classList.add("ol-panel"); wire(e); paint(); },
  open: function(o){ opt = o || {}; cur = ""; show("lists", opt.by); },
  see: function(cat, mine, name, by){ opt = {}; seen = { name: cat.name, words: cat.words, mine: mine, by: name }; show("see", by); },
  shown: function(){ return !!el && !el.hidden; }
};
})(window);
