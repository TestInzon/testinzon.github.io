/* door-recite.js · Revelation is recited at the great door of Stamp's hall, one chapter at a time
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Alternate way to get 13 pages is reciting Rv 1-22 one chapter at a time in 30% while in front of the door", "Of the mountain's building";
   "these pages combine with the pages they earned in The overworld"; 22 chapters bring all 13 pages.

   The whole chapter lies there, and one goes through it verse by verse: typing with three of ten words hidden, or with half of them hidden and the word bank below, where a few words
   lie that belong to other verses. Any chapter, in any order, in one's own Bible version. Then he said: "Verse slips when doing 13 pages give them once chance more per verse. And if
   it's word bank then actually better hide 50%". So a verse one slips in comes once more at once, with the missed words and others hidden; missed again, it is shown whole and comes back
   at the end of the chapter, as often as it takes. The light comes on when every verse has been right. Nobody begins a chapter again: every verse is kept (TPWorld.said), so a call, a
   refresh or another device costs at most the verse one was in. A small slip or two in a longer verse is nearly right, as in Reviews, and spacing never counts. What it brings is worked out in world-verse.js; no shells, and nothing for Your
   verses: seven of ten words stood there to be read (reviewJoins in app-common.js, as with Stamp the Word).

     TPRecite.open({ f, on(what, x) })      f: the talk it floats in (float.js)
         on("go", c) a chapter is begun     on("word") one more word is right     on("verse", { c, v, of })     on("chapter", { c, n, page, first })  page: a page came with it     on("rest") back at the list, or shut
     TPRecite.close()   TPRecite.shown()   TPRecite.core.next({ d, at }) the chapter to go on with
   Checked by tests/check-v2-door-recite.js and tests/door-recite.mjs */
(function(root){
"use strict";
var HIDE = { type: 30, tap: 50 }, FEW = 8;
//__RECITE_START__
/* the one somebody is in the middle of comes first, else the first that isn't done */
function next(s, n){ var half = Object.keys(s.at || {}).map(Number).filter(function(c){ return s.d.indexOf(c) < 0; }).sort(function(a, b){ return a - b; }); if (half.length) return half[0]; for (var c = 1; c <= n; c++) if (s.d.indexOf(c) < 0) return c; return 0; }
/* so many letters off: two words that look alike. One for a short word, two for a long one; a very short one has to be right */
function off(a, b){ var p = [], q, i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++){ q = [i]; for (j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
function alike(said, want){ if (said === want) return true; var hangul = /[가-힣]/.test(want), l = want.length; return off(said, want) <= (hangul ? l < 3 ? 0 : 1 : l < 4 ? 0 : l < 9 ? 1 : 2); }
/* what was typed or spoken, word by word against the hidden ones: { got: how many hidden words it fills, wrong: a word that fits nowhere, rest: the word still being typed }.
   Whoever says the whole line says the words that can be read there too: they are passed over. Two Korean words written as one count as both. twins: words the other English Bible has here */
function fits(said, tokens, mask, wi, twins){
  var got = 0, wrong = "", i = 0; while (i < said.length){
    var w = said[i], want = mask[wi + got] === undefined ? null : tokens[mask[wi + got]].norm; if (want === null) break;
    if (w !== want && said[i + 1] && w + said[i + 1] === want){ got++; i += 2; continue; } if (alike(w, want)){ got++; i++; continue; }
    if (w.length > want.length && w.slice(0, want.length) === want && mask[wi + got + 1] !== undefined){ said[i] = w.slice(want.length); got++; continue; }
    if (tokens.some(function(t, k){ return mask.indexOf(k) < 0 && t.norm === w; })){ i++; continue; }
    if (twins && twins.indexOf(w) >= 0){ got++; i++; continue; }
    wrong = w; break; }
  return { got: got, wrong: wrong };
}
/* the words below: the next hidden ones, and two or three that lead astray, from other verses of the chapter and in no way right in this one. So the last word isn't given away either */
function bank(tokens, mask, other, rand, few){
  rand = rand || Math.random; var had = {}, k = mask.length < 5 || few < FEW ? 2 : 3, right = mask.slice(0, (few || FEW) - k).map(function(i){ return { raw: tokens[i].raw, norm: tokens[i].norm }; }), astray = [], n = 0; tokens.forEach(function(t){ had[t.norm] = 1; });
  while (astray.length < k && other.length && n++ < 200){ var o = other[Math.floor(rand() * other.length)]; if (had[o.norm] || !o.norm) continue; had[o.norm] = 1; astray.push({ raw: o.raw, norm: o.norm, astray: true }); }
  var L = right.concat(astray); for (var i = L.length - 1; i > 0; i--){ var j = Math.floor(rand() * (i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; } return { chips: L, next: right.length };
}
/* the second chance hides as many words as the first: the ones that were missed, and others than before */
function anew(mask, was, lost){ var out = lost.slice(0, mask.length), more = mask.filter(function(i){ return out.indexOf(i) < 0; }); return out.concat(more).slice(0, mask.length).sort(function(a, b){ return a - b; }); }
root.TPReciteCore = { bank: bank, anew: anew, next: next, alike: alike, fits: fits, HIDE: HIDE };
//__RECITE_END__
if (typeof document === "undefined") return;

var W = {
  title: ["Recite Revelation", "요한계시록 외우기"], lead: ["Any chapter, in any order. Tap with half the words hidden, or type with three of ten.", "어느 장이든 좋아요. 누르면 절반이, 쓰면 열 단어 중 세 단어가 가려져요."], two: ["All 22 chapters bring all 13 pages.", "22장을 다 외우면 책 13쪽이 모두 모여요."],
  book: ["{n} of 13 pages", "13쪽 중 {n}쪽"], chap: ["Chapter {c}", "{c}장"], doneC: ["Chapter {c}, recited", "{c}장, 다 외웠어요"], ends: ["Finish chapter {c}, {n} to come back to", "{c}장 마무리하기, {n}구절 남음"], halfC: ["Chapter {c}, {v} of {n} verses", "{c}장, {n}절 중 {v}절"], start: ["Start chapter {c}", "{c}장 시작하기"], on: ["Go on with chapter {c}, verse {v}", "{c}장 {v}절부터 이어서"], again: ["Recite chapter {c} again", "{c}장 다시 외우기"],
  of: ["Verse {v} of {n}", "{n}절 중 {v}절"], tap: ["Tap the hidden words in order.", "가려진 말을 차례로 누르세요."], type: ["Type the hidden words in order.", "가려진 말을 차례로 쓰세요."], box: ["The hidden words", "가려진 말"], fine: ["Not that one. Try once more.", "그 말이 아니에요. 한 번 더 해 보세요."], ways: ["How to recite", "외우는 방법"], wayTap: ["Tap", "누르기"], wayType: ["Type", "쓰기"], gap: ["hidden word", "가려진 말"], words: ["Words to choose from", "고를 단어"],
  miss: ["Read it once more. You have one more chance.", "한 번 더 읽어 보세요. 기회가 한 번 더 있어요."], retry: ["Try once more", "한 번 더 하기"], miss2: ["Take it in. This verse comes back at the end.", "천천히 읽어 두세요. 이 구절은 끝에 다시 나와요."], on2: ["Go on", "계속하기"], once: ["Verse {v}, once more", "{v}절, 한 번 더"], left: ["{n} to come back to", "다시 할 구절 {n}개"], list: ["All chapters", "모든 장"], ver: ["Bible version: {n}. Change it", "번역본: {n}. 바꾸기"], verPick: ["Which version?", "어느 번역본으로 할까요?"],
  done: ["Chapter {c}, by heart!", "{c}장을 외웠어요!"], page: ["That brings a page. Your book holds {n} of 13.", "한 쪽을 받았어요. 내 책에 13쪽 중 {n}쪽이 있어요."], half: ["One more chapter brings the next page.", "한 장만 더 외우면 다음 쪽을 받아요."], light: ["Its light is burning at the door now.", "문에 이 장의 불빛이 켜졌어요."], m7: ["Seven chapters! Keep going, it stays with you.", "일곱 장이에요! 말씀이 마음에 남아요."], m12: ["Twelve chapters! More than half the book is in you.", "열두 장이에요! 벌써 절반이 넘었어요."], all: ["All 22 chapters! You carried the whole book here.", "스물두 장을 모두 외웠어요! 책 전체를 마음에 담았어요."], full: ["Your book is whole. The doors are open for you!", "책이 다 모였어요. 문이 열렸어요!"], re: ["Still by heart. Well done!", "지금도 잘 외우고 있어요!"],
  go: ["On to chapter {c}", "{c}장으로 가기"], good: ["Done", "완료"], noText: ["The chapter can’t be fetched just now. Try again in a moment.", "지금은 이 장을 가져올 수 없어요. 잠시 뒤에 다시 해 보세요."], keep: ["Every verse is kept. You can stop at any time.", "한 구절씩 저장돼요. 언제든 멈춰도 돼요."] };
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function t(k, p){ return W[k][ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] !== undefined ? p[x] : m; }); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function sound(n){ try { if (root.TPSfx) TPSfx.play(n); } catch(e){} }
function bare(w){ return String(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") || String(w); }
function calm(){ try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }
function R(){ return root.TPReview; } function C(){ return root.TPWorldCore; }
function short(v){ return v === "korean" ? "개역한글" : v === "niv1984" ? "NIV 1984" : "NIV 2011"; }
var WAY_KEY = "tp_recite_way", DOWN = '<svg class="wv-down" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.300 3.300L13 5" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var el = null, X = null;
function $(q){ return el && el.querySelector(q); }
function state(){ return TPWorld.chapters(); }
function tell(what, x){ if (X && X.o.on) try { X.o.on(what, x); } catch(e){ if (root.console) console.warn("recite", e); } }

function open(o){
  if (!R() || !root.TPWorld || !root.TPShells || !o.f) return Promise.resolve(false); if (X) shut();
  el = document.createElement("div"); el.className = "wv is-afloat dr"; el.innerHTML = '<div class="wv-card"><div class="wv-in dr-in"></div></div>';
  X = { o: o, c: 0, view: "", tr: "", text: null, way: way() }; var me = X;
  el.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-dr]"); if (b && !b.disabled && X === me) press(b.getAttribute("data-dr"), b); });
  el.addEventListener("submit", function(ev){ ev.preventDefault(); typed(true); });
  o.f.show(el, { label: t("title"), tall: true, gone: function(){ if (X === me){ tell("rest"); shut(); } } }); list();
  return TPWorld.version().then(function(v){ if (X !== me) return false; me.tr = v; if (me.view === "list") list(); R().loadText(v).catch(function(){}); return true; });
}
function shut(){ X = null; el = null; }
function way(){ try { return localStorage.getItem(WAY_KEY) === "type" ? "type" : "tap"; } catch(e){ return "tap"; } }
function top(title, x){ return '<div class="wv-head dr-head"><h2 tabindex="-1">' + esc(title) + '</h2><span class="wv-ver"></span><button type="button" class="wv-x" data-dr="' + (x || "x") + '" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + "</button></div>"; }
function version(){ var e = $(".wv-ver"); if (!e || !X.tr) return; e.innerHTML = X.picking ? '<span class="wv-pick" role="group" aria-label="' + esc(t("verPick")) + '">' + R().VERSIONS.map(function(v){ return '<button type="button" data-dr="ver" data-v="' + v + '" aria-pressed="' + (v === X.tr) + '">' + esc(short(v)) + "</button>"; }).join("") + "</span>" : '<button type="button" class="wv-now" data-dr="pick" aria-label="' + esc(t("ver", { n: short(X.tr) })) + '">' + esc(short(X.tr)) + DOWN + "</button>"; el.classList.toggle("is-picking", !!X.picking); }

/* ── the list: 22 lights, and what they add up to ── */
function list(){
  var s = state(), n = C().VERSES.length, c = X.pick || next(s, n) || 1, pages = TPWorld.pages().length, done = s.d.indexOf(c) >= 0, v = s.at[c] || 0, L = (s.back || {})[c] || []; X.view = "list"; X.pick = c; X.picking = false;
  $(".dr-in").innerHTML = top(t("title")) + '<p class="wv-say"><i>' + esc(t("lead")) + "</i> " + esc(t("two")) + '</p><div class="dr-lights" role="group">' + C().VERSES.map(function(of, i){ var k = i + 1, d = s.d.indexOf(k) >= 0, h = Math.max(0, (s.at[k] || 0) - ((s.back || {})[k] || []).length * .5); return '<button type="button" data-dr="ch" data-c="' + k + '" class="' + (d ? "is-done" : h ? "is-half" : "") + '" style="--p:' + (d ? 100 : Math.round(h / of * 100)) + '%" aria-pressed="' + (k === c) + '" aria-label="' + esc(t(d ? "doneC" : h ? "halfC" : "chap", { c: k, v: h, n: of })) + '"><b>' + k + "</b></button>"; }).join("") + '</div><div class="dr-book"><span class="dr-pages" aria-hidden="true">' + C().ROAD.map(function(p, i){ return '<i class="' + (i < pages ? "is-got" : "") + '"' + (i === pages ? ' style="--p:' + Math.round(C().partFor(s.d.length) * 100) + '%"' : "") + "></i>"; }).join("") + "</span><p>" + esc(t("book", { n: pages })) + '</p></div><button type="button" class="primary wv-go" data-dr="go">' + esc(done || !v || v < C().VERSES[c - 1] ? t(done ? "again" : v ? "on" : "start", { c: c, v: v + 1 }) : t("ends", { c: c, n: L.length })) + "</button>";
  version(); X.o.f.lay(); var g = $('[data-dr="go"]'), on = $(".dr-lights [aria-pressed='true']"), box = $(".dr-in"); if (g) g.focus({ preventScroll: true }); if (on && box) box.scrollTop = Math.max(0, on.offsetTop + on.offsetHeight / 2 - (box.clientHeight - 70) / 2);
}

/* ── a chapter ── */
function begin(c){
  var s = state(), me = X; me.c = c; me.re = s.d.indexOf(c) >= 0; me.v = me.re ? 0 : s.at[c] || 0; me.back = me.re ? [] : ((s.back || {})[c] || []).slice(); me.last = {}; me.tries = 0; me.view = "wait"; me.picking = false;
  return R().loadText(me.tr).then(function(ch){ if (X !== me || me.c !== c) return; me.text = ch; lay(); tell("go", c); }, function(){ if (X === me){ list(); say(t("noText"), true); } });
}
function verses(){ return C().VERSES[X.c - 1]; }
function tokensOf(v){ return R().tokenise(R().verseText(X.text, X.c + ":" + v)); }
/* the words of verse v that are hidden, more of them with the word bank: dealt when the chapter is laid out, and anew after a miss */
function dealt(v, lost){ var k = X.way + v, T = X.tok[v] = X.tok[v] || tokensOf(v), m; if (lost || !X.last[k]){ m = C().hide(T.length, HIDE[X.way], X.last[k]); X.last[k] = lost && lost.length ? anew(m, X.last[k], lost) : m; } return X.last[k]; }
/* the verse that is asked: the next one, and after the last one those that come back */
function asked(){ return X.v < verses() ? X.v + 1 : X.back[0] || 0; }
/* words from the other verses of the chapter, for the bank */
function others(v){ var L = []; for (var i = 1; i <= verses(); i++) if (i !== v) L = L.concat(X.tok[i]); return L; }
/* what the other English Bible has in this verse and this one hasn't: whoever learned it there hasn't slipped */
function twin(v){ var o = X.tr === "niv2011" ? "niv1984" : X.tr === "niv1984" ? "niv2011" : "", me = X, c = X.c; if (!o) return []; if (X.twin && X.twin.tr === o && X.twin.c === c){ if (!X.twin.text) return []; var T = X.tok[v]; return R().tokenise(R().verseText(X.twin.text, c + ":" + v) || "").map(function(w){ return w.norm; }).filter(function(w){ return !T.some(function(k){ return k.norm === w; }); }); } X.twin = { tr: o, c: c }; R().loadText(o).then(function(x){ if (me.twin && me.twin.tr === o) me.twin.text = x; }, function(){}); return []; }
function lay(){
  X.view = "say"; X.tok = {}; var n = verses(), h = "";
  $(".dr-in").innerHTML = top(t("chap", { c: X.c }), "back") + '<div class="dr-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '"><i></i></div><div class="wv-verse dr-text" tabindex="0"></div><div class="dr-line"><p class="wv-say" role="status"></p>' + '<div class="wv-pick dr-way" role="group" aria-label="' + esc(t("ways")) + '">' + [["tap", "wayTap"], ["type", "wayType"]].map(function(e){ return '<button type="button" data-dr="way" data-v="' + e[0] + '" aria-pressed="' + (X.way === e[0]) + '">' + esc(t(e[1])) + "</button>"; }).join("") + '</div></div><div class="dr-foot"></div>';
  for (var v = 1; v <= n; v++) h += '<p data-v="' + v + '"></p>'; $(".dr-text").innerHTML = h; for (v = 1; v <= n; v++) line(v); version(); verse(true);
}
/* one verse of the text: read and right, the one that is asked, or still to come */
function line(v, how){
  var e = $('.dr-text [data-v="' + v + '"]'), T, M, said, at = asked(), passed = v <= X.v && X.back.indexOf(v) < 0; if (!e) return; T = X.tok[v] = X.tok[v] || tokensOf(v); said = (passed || v <= X.v && v !== at) && !how; M = said ? X.last[X.way + v] || [] : dealt(v); /* the words one filled stay as wide as they came: thinner again, they drew the lines after them up */ e.className = passed ? "is-done" : v === at ? "is-now" : v <= X.v ? "is-back" : "";
  e.innerHTML = "<sup>" + v + "</sup>" + T.map(function(w, i){
    var g = M.indexOf(i); if (g < 0) return '<span class="wv-w">' + esc(w.raw) + "</span>"; if (how === "miss") return '<span class="wv-w ' + (X.lost.indexOf(i) >= 0 ? "is-lost" : "is-in") + '">' + esc(w.raw) + "</span>";
    if (said || v === at && g < X.wi) return '<span class="wv-w wv-gap is-in">' + esc(w.raw) + "</span>"; return '<span class="wv-w wv-gap is-out' + (v === at && g === X.wi ? " is-now" : "") + '" role="img" aria-label="' + esc(t("gap")) + '"><i>' + esc(w.raw) + "</i></span>"; }).join(" ");
}
function verse(fresh, go_on){
  var v = asked(), n = verses(); if (!v) return finished(); if (!go_on) X.slips = 0; X.wi = 0; X.lost = []; X.state = "ask"; X.mask = dealt(v); X.tokens = X.tok[v]; X.room = C().slipsFor(X.mask.length); var b = bank(X.tokens, X.mask, others(v), null, el.closest(".fl.is-low.is-tight") || innerHeight < 640 ? 6 : FEW);
  X.chips = b.chips; X.nxt = b.next; X.cur = v; if (X.way === "type") twin(v); line(v); bar(); foot(fresh); say(X.v < n && !X.tries ? t("of", { v: v, n: n }) : t("once", { v: v }), false, X.v < n ? t(X.way) : t("left", { n: X.back.length })); var was = X.high; hold(); fresh || was !== X.high || !$(".dr-text").classList.contains("is-long") ? sized() : see(true);
}
/* the text keeps its place while the words come in: the line of help and the rows of words have the room they will need from the first word on, and keep it for the verses after */
function hold(){
  var b = $(".wv-bank"), s = $(".wv-say"); if (s) TPWorld.tallest(s, [t("fine")]); if (!b) return; var w = b.clientWidth; if (X.wide !== w){ X.wide = w; X.high = 0; } X.high = Math.max(X.high, TPWorld.rows(b, X.chips, X.tokens, X.mask, X.wi, X.nxt)); b.style.minHeight = X.high + "px"; X.o.f.lay();
}
/* whole lines only, as long as the window lets it be (world-verse.js) */
function size(){ var e = $(".dr-text"); if (!e || X.view !== "say") return; var was = e.scrollTop; e.style.height = e.style.flex = ""; e.classList.remove("is-long", "is-more"); TPWorld.lines(e); e.scrollTop = was; e._to = null; see(false); TPWorld.more(e); }
var sizeT = 0; function sized(){ clearTimeout(sizeT); size(); sizeT = setTimeout(function(){ if (X) size(); }, 380); /* the window has its size only once it lies there */ }
function anew_(){ if (X && X.view === "say" && X.state === "ask"){ X.wide = 0; hold(); sized(); } } root.addEventListener("resize", anew_); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", anew_);
function bar(){ var b = $(".dr-bar"), n = verses(), k = X.v - X.back.length + (X.state === "ask" && X.mask ? X.wi / X.mask.length : 0); if (!b) return; b.setAttribute("aria-valuenow", X.v); b.firstChild.style.width = (k / n * 100).toFixed(1) + "%"; }
/* the gap that is asked is in sight, with the line after it; the text goes on only when it must, never at every word (world-verse.js, follow) */
function see(soft){ var e = $(".dr-text"), g = e && (e.querySelector(".wv-gap.is-now") || e.querySelector("p.is-now")); if (!g) return; /* not by what it measures on the screen: the window may still be growing */ var h = parseFloat(getComputedStyle(e).lineHeight) || 30, was = soft && e._to != null ? e._to : e.scrollTop; if (soft && g.offsetTop >= was - 2 && g.offsetTop + g.offsetHeight + (e.clientHeight > h * 2.5 ? h * .9 : -2) <= was + e.clientHeight) return; var y = Math.min(e.scrollHeight - e.clientHeight, Math.max(0, Math.round(g.offsetTop / h - 1) * h)); e._to = y; if (Math.abs(y - e.scrollTop) < 2) return; if (soft && !calm() && e.scrollTo) TPWorld.soft(e, y); else e.scrollTop = y; }
function foot(fresh){
  var f = $(".dr-foot"), tap = X.way === "tap";
  if (tap) f.innerHTML = '<div class="wv-bank" role="group" aria-label="' + esc(t("words")) + '">' + X.chips.map(function(c, i){ return '<button type="button" class="wv-chip" data-dr="word" data-i="' + i + '" style="--i:' + i + '">' + esc(bare(c.raw)) + "</button>"; }).join("") + "</div>";
  else { var box = $(".dr-box"); if (!box){ f.innerHTML = '<form class="dr-form" novalidate><input class="dr-box" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" maxlength="600" aria-label="' + esc(t("box")) + '"></form>'; box = $(".dr-box"); box.addEventListener("input", function(e){ if (!e.isComposing) typed(false); }); box.addEventListener("compositionend", function(){ setTimeout(function(){ typed(false); }, 0); }); box.addEventListener("keydown", function(e){ if (e.key === "Enter" && (e.isComposing || e.keyCode === 229)) e.stopPropagation(); }); R().typed(box); } box.value = ""; box.disabled = false; if (!fresh || !matchMedia("(pointer: coarse)").matches) try { box.focus({ preventScroll: true }); } catch(e){} }
  if (tap && !matchMedia("(pointer: coarse)").matches){ var c = $(".wv-chip"); if (c) try { c.focus({ preventScroll: true }); } catch(e){} } X.o.f.lay();
}
function say(text, bad, more){ var e = $(".wv-say"); if (!e) return; e.textContent = text; if (more){ var m = document.createElement("span"); m.textContent = more; e.appendChild(m); } e.classList.toggle("is-bad", !!bad); }

/* ── one word more ── */
function right(k){
  X.wi += k; sound("stamp"); line(X.cur); var all = el.querySelectorAll(".dr-text p.is-now .wv-gap.is-in"); if (all.length) all[all.length - 1].classList.add("is-new"); bar(); tell("word");
  if (X.wi < X.mask.length){ see(true); return false; } X.state = "right"; var me = X, v = X.cur; me.tries = 0; if (me.v < verses()) me.v = v; else me.back.shift(); keep(); line(v); bar(); tell("verse", { c: X.c, v: v, of: verses() });
  if (!asked()){ setTimeout(function(){ if (X === me) finished(); }, calm() ? 0 : 420); return true; } sound("correct"); setTimeout(function(){ if (X === me && me.state === "right") verse(); }, calm() ? 120 : 420); return true;
}
/* how far one is, in the account (one who recites a chapter again has it already) */
function keep(){ if (!X.re) TPWorld.said(X.c, X.v, false, X.back); }
function slip(){
  X.slips++; if (X.lost.indexOf(X.mask[X.wi]) < 0) X.lost.push(X.mask[X.wi]); sound("stampBad"); if (X.slips <= X.room) return say(t("fine"), true);
  X.state = "miss"; X.tries++; var me = X, twice = X.tries > 1; setTimeout(function(){ if (X !== me || me.state !== "miss") return; line(me.cur, "miss"); say(t(twice ? "miss2" : "miss")); $(".dr-foot").innerHTML = '<button type="button" class="primary wv-go" data-dr="' + (twice ? "later" : "retry") + '">' + esc(t(twice ? "on2" : "retry")) + "</button>"; me.o.f.lay(); var e = $(".dr-text"), p = e.querySelector("p.is-now"); e.scrollTop = Math.max(0, p.offsetTop - 8); $(".dr-foot button").focus({ preventScroll: true }); }, 420);
}
/* missed twice: it waits behind the last verse, and so do those that come back */
function afterwards(){ var v = X.cur; X.tries = 0; dealt(v, X.lost); if (X.v < verses()) X.v = v; else X.back.shift(); X.back.push(v); keep(); line(v); verse(); }
function tapped(b){
  if (X.state !== "ask" || b.classList.contains("is-spent") || Date.now() - (b._from || 0) < 300) return; var n = +b.getAttribute("data-i"), c = X.chips[n], want = X.tokens[X.mask[X.wi]];
  if (c.norm !== want.norm){ b.classList.remove("is-wrong"); void b.offsetWidth; b.classList.add("is-wrong"); setTimeout(function(){ b.classList.remove("is-wrong"); }, 500); return slip(); }
  if (X.nxt < X.mask.length){ var w = X.tokens[X.mask[X.nxt++]]; X.chips[n] = { raw: w.raw, norm: w.norm }; b.textContent = bare(w.raw); b.classList.remove("is-fresh", "is-wrong"); void b.offsetWidth; b.classList.add("is-fresh"); b._from = Date.now(); }
  else { b.classList.add("is-spent"); b.setAttribute("aria-hidden", "true"); b.tabIndex = -1; if (document.activeElement === b){ var nx = $(".wv-chip:not(.is-spent)"); if (nx) nx.focus({ preventScroll: true }); } } right(1);
}
/* a word counts as soon as it is there; a wrong one only once it is finished, with a space or Enter */
function typed(enter){
  var box = $(".dr-box"); if (!box || X.state !== "ask") return; var said = box.value, open_ = !enter && !/\s$/.test(said), L = R().tokenise(said).map(function(w){ return w.norm; }), tail = open_ ? L.pop() : "", r = fits(L, X.tokens, X.mask, X.wi, twin(X.cur)), want = X.mask[X.wi + r.got];
  if (!r.wrong && tail && want !== undefined && tail === X.tokens[want].norm && !longer(tail)){ r.got++; tail = ""; open_ = false; }
  if (!r.got && !r.wrong) return; box.value = open_ && !r.wrong && tail ? said.trim().split(/\s+/).pop() : ""; if (r.got && right(r.got)) return; if (r.wrong){ box.classList.remove("is-wrong"); void box.offsetWidth; box.classList.add("is-wrong"); slip(); }
}
/* "the" may still become "them": then it waits for the space, if the longer word is hidden in this verse or stands in it */
function longer(w){ return X.tokens.some(function(k){ return k.norm.length > w.length && k.norm.indexOf(w) === 0; }); }

/* ── a chapter is done ── */
function finished(){
  var s, c = X.c, re = X.re, before = X.pagesWere, n, p, big; X.view = "done"; s = state(); n = s.d.length; p = TPWorld.pages().length; big = re ? "" : n === 22 ? "all" : n === 12 ? "m12" : n === 7 ? "m7" : "";
  var keys = []; for (var v = 1; v <= verses(); v++) keys.push(c + ":" + v); document.dispatchEvent(new CustomEvent("tp-said", { detail: { keys: keys } })); sound(big ? "win" : "seal"); var more = next(s, 22), page = !re && p > before, L = re ? [t("re")] : [big ? t(big) : t("light"), p >= 13 ? page ? t("full") : "" : page ? t("page", { n: p }) : t("half")];
  $(".dr-in").innerHTML = top(t("done", { c: c })) + '<div class="dr-won' + (big ? " is-big" : "") + '"><span class="dr-lamp" aria-hidden="true"><b>' + c + "</b></span>" + (page ? '<span class="wv-page" aria-hidden="true"><b>' + p + "</b></span>" : "") + '<p role="status">' + L.filter(Boolean).map(esc).join("<br>") + "</p></div>" + (more && !(page && p >= 13) ? '<div class="wv-two"><button type="button" data-dr="list">' + esc(t("list")) + '</button><button type="button" class="primary" data-dr="on" data-c="' + more + '">' + esc(t("go", { c: more })) + "</button></div>" : '<button type="button" class="primary wv-go" data-dr="x">' + esc(t("good")) + "</button>");
  X.pick = 0; X.o.f.lay(); $(".primary").focus({ preventScroll: true }); tell("chapter", { c: c, n: n, page: page, pages: p, first: !re, big: big });
}

function press(a, b){
  if (a === "x") return X.o.f.leave(); if (a === "word") return tapped(b);
  if (a === "back" || a === "list"){ sound("tap"); tell("rest"); X.pick = 0; return list(); }
  if (a === "ch"){ sound("tap"); X.pick = +b.getAttribute("data-c"); var y = b.getAttribute("data-c"), at = $(".dr-in").scrollTop; list(); $(".dr-in").scrollTop = at; var g = $('[data-c="' + y + '"]'); if (g) g.focus({ preventScroll: true }); return; }
  if (a === "go" || a === "on"){ sound("tap"); X.pagesWere = TPWorld.pages().length; return void begin(a === "on" ? +b.getAttribute("data-c") : X.pick); }
  if (a === "retry"){ sound("tap"); dealt(X.cur, X.lost); return verse(); } if (a === "later"){ sound("tap"); return afterwards(); }
  if (a === "way"){ var w = b.getAttribute("data-v"); if (w === X.way) return; sound("tap"); X.way = w; try { localStorage.setItem(WAY_KEY, w); } catch(e){} el.querySelectorAll('.dr-way button').forEach(function(q){ q.setAttribute("aria-pressed", String(q === b)); }); $(".dr-foot").innerHTML = ""; if (X.state === "miss") return press(X.tries > 1 ? "later" : "retry"); for (var i = X.v + 1; i <= verses(); i++) line(i); return verse(false, true); }
  if (a === "pick"){ X.picking = true; version(); var on = $('.wv-ver [aria-pressed="true"]'); if (on) on.focus({ preventScroll: true }); return; }
  if (a === "ver"){ var v = b.getAttribute("data-v"), me = X; X.picking = false; if (v === X.tr){ version(); return; } sound("tap"); X.tr = v; TPWorld.setVersion(v); version(); if (X.view !== "say") return; R().loadText(v).then(function(ch){ if (X === me && me.tr === v && me.view === "say"){ me.text = ch; me.last = {}; lay(); } }, function(){ if (X === me) say(t("noText"), true); }); }
}
/* back out of a chapter first, then out of the window (float.js, back) */
function back(){ if (!X) return false; if (X.picking){ X.picking = false; version(); return true; } if (X.view === "say" || X.view === "done"){ press("back"); return true; } return false; }
document.addEventListener("tp-lang-change", function(){ if (!X) return; if (X.view === "list") list(); else if (X.view === "say") lay(); });
root.TPRecite = { open: open, back: back, close: function(){ if (X) X.o.f.leave(); }, shown: function(){ return !!X; }, now: function(){ return X; }, core: root.TPReciteCore };
})(typeof window !== "undefined" ? window : globalThis);
