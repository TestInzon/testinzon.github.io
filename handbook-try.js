/* handbook-try.js · examples in the handbook that can be played.
   ─────────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "can we make the handbook interactive, e.g. they can
   press the buttons on handbook", "on stamp*".

   One verse of Stamp the Word, as the game plays it: a right tap stamps the word
   in and the next gap lights up; a wrong one shakes, turns red and lets the words
   rest, longer each time; the finished verse is sealed. Its rules, sounds and
   movement are the game's (stamp.html, stamp-film.js), written small because
   Origin and Home load neither: tests/check-v2-handbook.js holds the two together.

   One verse of Origin: a covered word opens when it is pressed and is covered
   again by the next press, with Origin's own looks and sounds (origin.html).

   They are only examples: they write nothing, pay nothing and know no room.
   Fetched with the handbook's texts. TPTry.stamp(box, korean) draws one. */
window.TPTry = (function(){
"use strict";
var W = {
  try: ["Try it: tap the word that belongs in the lit gap.", "해 보세요. 불이 켜진 빈칸에 알맞은 단어를 누르세요."], words: ["Words to choose from", "고를 단어"], gap: ["missing word", "빠진 단어"], next: ["next missing word", "지금 채울 빈칸"],
  notNext: ["Not this word. Look again!", "이 단어가 아니에요. 다시 보세요!"], rest: ["Take a breath, then look again.", "숨을 고르고 다시 보세요."], run: ["{n} in a row!", "{n}연속 정답!"], sealed: ["Sealed!", "도장 쾅!"],
  say: ["Say the covered word to yourself, then press it.", "가려진 단어를 속으로 말해 본 다음, 눌러 보세요."], hide: ["Press it once more to cover it.", "한 번 더 누르면 다시 가려져요."], all: ["The whole verse is uncovered. Press a word to cover it again.", "구절 전체가 드러났어요. 단어를 누르면 다시 가려져요."],
  bar: ["Covered, {n} of {m}", "가려진 단어 {n}/{m}"], open: ["{w}. Uncovered.", "{w}. 드러났어요."], shut: ["Covered.", "가려졌어요."],
  put: ["{w}, stamped in.", "{w}, 채웠어요."], done: ["In a match, that's {n} points.", "경기였다면 {n}점이에요."], again: ["Try again", "다시 해 보기"]
};
/* Revelation 3:11 whole, NIV 2011 and 개역한글. [ ] are the gaps. */
var VERSE = { ref: ["Revelation 3:11", "계시록 3:11"], text: ["I am [coming] soon. [Hold] on to what you [have,] so that no [one] will [take] your [crown.]", "내가 [속히] 임하리니 네가 [가진] 것을 [굳게] 잡아 [아무나] 네 [면류관을] [빼앗지] 못하게 하라"] };
var STAYS = 1250;   // the seal of a match's last verse, as in stamp-film.js
function N(k){ return (window.TPNumbers || {})[k]; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function calm(){ try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }
function sound(n, o){ try { if (window.TPSfx) TPSfx.play(n, o); } catch(e){} }
function pay(run){ return N("st.word") + (run >= N("st.row2") ? N("st.row2x") : run >= N("st.row1") ? N("st.row1x") : 0); }
function restMs(wrongs){ return Math.min(wrongs * N("st.rest"), N("st.restTop")) * 1000; }
function shuffled(n){
  var a = [], i, j, x; for (i = 0; i < n; i++) a.push(i);
  do { for (i = n - 1; i > 0; i--){ j = Math.floor(Math.random() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } } while (a.every(function(v, k){ return v === k; }));
  return a;
}
function stamp(box, ko){
  var L = ko ? 1 : 0, t = function(k, o){ var s = W[k][L]; Object.keys(o || {}).forEach(function(x){ s = s.replace("{" + x + "}", o[x]); }); return s; };
  var toks = VERSE.text[L].split(" ").map(function(w){ var m = /^\[(.+)\]$/.exec(w); return { w: m ? m[1] : w, gap: !!m }; }), gaps = toks.filter(function(x){ return x.gap; });
  var at, run, wrongs, till, points, tick = 0;
  if (window.TPSfx && TPSfx.preload) TPSfx.preload(["stamp", "stampBad", "stSeal", "streak"]);
  box.innerHTML = '<div class="ht-verse"><small>' + esc(VERSE.ref[L]) + '</small><p></p></div><p class="ht-say"></p><div class="ht-low"><div class="ht-bank" role="group" aria-label="' + esc(t("words")) + '"></div>' +
    '<div class="ht-end"><p>' + esc(t("done", { n: 100 })) + '</p><button type="button" class="ht-again">' + esc(t("again")) + '</button></div></div><span class="hb-live" role="status"></span>';
  var q = function(s){ return box.querySelector(s); }, verse = q(".ht-verse"), line = verse.querySelector("p"), bank = q(".ht-bank"), say = q(".ht-say"), end = q(".ht-end"), live = q(".hb-live");
  line.innerHTML = toks.map(function(x){ return x.gap ? '<span class="ht-gap" data-w="' + esc(x.w) + '"></span>' : "<span>" + esc(x.w) + "</span>"; }).join(" ");
  var spots = line.querySelectorAll(".ht-gap");
  function tell(s, rest){ say.textContent = s || t("try"); if (rest) say.insertAdjacentHTML("beforeend", '<svg class="ht-ring" style="--rest:' + rest + 'ms" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9" pathLength="100"/></svg>'); }
  function read(s){ live.textContent = ""; setTimeout(function(){ live.textContent = s; }, 40); }
  function light(){ Array.prototype.forEach.call(spots, function(g, i){ var full = i < at; g.classList.toggle("is-in", full); g.classList.toggle("is-next", i === at); g.textContent = full ? gaps[i].w : ""; if (full){ g.removeAttribute("role"); g.removeAttribute("aria-label"); } else { g.setAttribute("role", "img"); g.setAttribute("aria-label", t(i === at ? "next" : "gap")); } }); }
  function put(cls, text, over, ms){   // over the example, never in its way
    if (calm() && cls !== "ht-seal") return; var a = box.getBoundingClientRect(), b = over.getBoundingClientRect(), n = document.createElement("div"); n.className = cls; n.setAttribute("aria-hidden", "true"); n.innerHTML = "<span>" + esc(text) + "</span>";
    n.style.left = b.left + b.width / 2 - a.left + "px"; n.style.top = (cls === "ht-ink" || cls === "ht-seal" ? b.top + b.height / 2 : b.top) - a.top + "px"; box.appendChild(n); setTimeout(function(){ n.remove(); }, ms);
  }
  function start(focus){
    at = run = wrongs = points = 0; till = 0; clearTimeout(tick); box.classList.remove("is-done"); bank.classList.remove("is-resting"); bank.removeAttribute("aria-disabled");
    bank.innerHTML = shuffled(gaps.length).map(function(i){ return '<button type="button" class="ht-chip" data-i="' + i + '">' + esc(gaps[i].w.replace(/[.,!?]+$/, "")) + "</button>"; }).join("");
    Array.prototype.forEach.call(spots, function(g){ g.classList.remove("is-pop"); }); end.inert = true; bank.inert = false; tell(); light(); live.textContent = "";
    if (focus) bank.querySelector("button").focus({ preventScroll: true });
  }
  function wrong(b){
    sound(run >= N("st.row1") ? "streakLost" : "stampBad"); run = 0; var ms = restMs(++wrongs); till = performance.now() + ms;
    b.classList.remove("is-shake"); void b.offsetWidth; b.classList.add("is-shake", "is-wrong"); setTimeout(function(){ b.classList.remove("is-shake"); }, 320); clearTimeout(b._t); b._t = setTimeout(function(){ b.classList.remove("is-wrong"); }, Math.max(900, ms));
    var words = t(wrongs > 2 ? "rest" : "notNext"); tell(words, ms); read(words); bank.classList.add("is-resting"); bank.setAttribute("aria-disabled", "true");
    clearTimeout(tick); tick = setTimeout(function(){ bank.classList.remove("is-resting"); bank.removeAttribute("aria-disabled"); }, ms + 20);
  }
  function right(b, keyed){
    var g = spots[at], w = gaps[at].w, got = pay(++run), last = at === gaps.length - 1; wrongs = 0; points += got; at++; b.disabled = true; b.classList.add("is-spent");
    if (run === N("st.row1") || run === N("st.row2")) sound("streak", { level: run === N("st.row1") ? 1 : 2 }); else sound("stamp");
    light(); g.classList.remove("is-pop"); void g.offsetWidth; g.classList.add("is-pop"); put("ht-ink", "", g, 460); put("ht-pts", "+" + got, g, 760); tell();
    if (run === N("st.row1") || run === N("st.row2")) put("ht-call", t("run", { n: run }), verse, 1050);
    if (!last){ read(t("put", { w: w.replace(/[.,!?]+$/, "") })); if (keyed){ var l = Array.prototype.filter.call(bank.children, function(x){ return !x.disabled; }), n = l.filter(function(x){ return b.compareDocumentPosition(x) & 4; })[0] || l[0]; if (n) n.focus({ preventScroll: true }); } return; }
    points += N("st.verse"); var say2 = t("done", { n: points }); end.querySelector("p").textContent = say2; box.classList.add("is-done"); bank.inert = true; end.inert = false; say.textContent = "";
    sound("stSeal"); put("ht-seal", t("sealed"), verse, STAYS); read(t("sealed") + " " + say2); if (keyed) end.querySelector("button").focus({ preventScroll: true });
  }
  bank.addEventListener("click", function(ev){
    var b = ev.target.closest(".ht-chip"); if (!b || b.disabled || at >= gaps.length || performance.now() < till) return;
    if (b.textContent === gaps[at].w.replace(/[.,!?]+$/, "")) right(b, ev.detail === 0); else wrong(b);
  });
  end.querySelector("button").addEventListener("click", function(ev){ start(ev.detail === 0); });
  start(false);
}
/* Revelation 1:8 whole. [ ] are the covers; words side by side are under one, as in Origin. All of it is red there. */
var COVERS = { ref: ["Revelation 1:8", "계시록 1:8"], text: ["“I am the [Alpha] and the [Omega,”] says the [Lord God,] “who is, and who was, and who [is to come,] the [Almighty.”]", "주 [하나님이] 가라사대 나는 [알파와] 오메가라 이제도 [있고] 전에도 있었고 [장차 올] 자요 [전능한] 자라 하시더라"] };
function origin(box, ko){
  var L = ko ? 1 : 0, t = function(k, o){ var s = W[k][L]; Object.keys(o || {}).forEach(function(x){ s = s.replace("{" + x + "}", o[x]); }); return s; }, n = 0, m = COVERS.text[L].split("[").length - 1;
  box.innerHTML = '<div class="ho-verse"><small>' + esc(COVERS.ref[L]) + "</small><p>" + COVERS.text[L].split(/(\[[^\]]+\])/).map(function(x){
    return x.charAt(0) === "[" ? '<button type="button" class="ho-w" aria-label="' + esc(t("bar", { n: ++n, m: m })) + '">' + esc(x.slice(1, -1)) + "</button>" : esc(x); }).join("") + '</p></div><p class="ht-say ho-say">' + esc(t("say")) + '</p><span class="hb-live" role="status"></span>';
  var all = box.querySelectorAll(".ho-w"), say = box.querySelector(".ho-say"), live = box.querySelector(".hb-live"); if (window.TPSfx && TPSfx.preload) TPSfx.preload(["flick", "seal"]);
  Array.prototype.forEach.call(all, function(b, i){
    b.addEventListener("click", function(){
      var on = b.classList.toggle("is-seen"), left = Array.prototype.filter.call(all, function(x){ return !x.classList.contains("is-seen"); }).length, words = t(!left ? "all" : left === m ? "say" : "hide");
      b.setAttribute("aria-label", on ? b.textContent : t("bar", { n: i + 1, m: m })); sound(on && !left ? "seal" : "flick");
      say.textContent = words; live.textContent = ""; setTimeout(function(){ live.textContent = on ? t("open", { w: b.textContent.replace(/[.,”]+$/, "") }) + (left ? "" : " " + words) : t("shut"); }, 40);
    });
  });
}
return { stamp: stamp, origin: origin, COVERS: COVERS, VERSE: VERSE, words: W, pay: pay, restMs: restMs, STAYS: STAYS };
})();
