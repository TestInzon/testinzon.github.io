/* feelings.js: sharing how one feels with the people around, the buttons and the words of it (how a character shows it: feelings3d.js)
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "In the bag emote settings"; "Emotes is like sharing emotions to people around. Research best way to implement". He liked the picture of 29 Dec:
   a round face button above the stick (hold and slide, or tap and tap), eight at hand and the rest in the bag, a bubble over the head that a tap joins, and one gold
   bubble for all who feel the same together. The research: 13pages/friends-together/emotions/EMOTIONS.md.
     TPFeel.LIST      { joy: { word: [EN, KO] }, … }      TPFeel.sign(k, size)  its coloured sign      TPFeel.hand()  the eight at hand, in one's own order (kept with the account)
     const U = TPFeel.ui({ host, X, lang, play, can, send(k), feel(k), face(k) })
        can()     false: no button just now (a window is open, the telescope is up)       send(k)  one of them was chosen       feel(k)  tried on while the finger slides, "" is over
        U.sync()  once a picture (cheap)     U.page()  the bag's page     U.open     U.shut()     U.pic(k, url)  one's own character showing k      U.end()
     TPFeel.pace(now)  0 go ahead, else how many ms until the next one may go (never two within two seconds), -1 after five in twenty seconds: ten seconds of rest
     TPFeel.much(who, k, now)  true: that is the fourth of the same from the same person within a minute: no bubble, no sound
   Nothing here mocks anybody: no yawn, no thumb down, no slow clap. It stands in the village alone, never in a match or on its results. */
(function(root){
"use strict";
var LIST = { hello: ["Hello", "안녕"], joy: ["Happy", "기뻐요"], laugh: ["Haha", "하하하"], thanks: ["Thanks", "고마워요"], wow: ["Wow", "우와"], go: ["Keep going", "힘내요"], sad: ["Sad", "슬퍼요"], pray: ["Praying", "기도해요"], love: ["Love", "사랑해요"], hmm: ["Thinking", "생각 중"], hug: ["With you", "곁에 있어요"], dance: ["Dance", "춤추기"], sit: ["Sit down", "앉기"] };
Object.keys(LIST).forEach(function(k){ LIST[k] = { word: LIST[k] }; });
var ALL = ["hello", "joy", "laugh", "thanks", "wow", "go", "sad", "pray", "love", "hmm", "dance", "sit"], KEY = "feel", AT_HAND = 8;
var W = { title: ["Feelings", "마음 나누기"], short: ["Feelings", "마음"], show: ["Show how you feel", "마음 나누기"], hand: ["At hand", "바로 쓰기"], order: ["Drag to change the order", "끌어서 순서를 바꿔요"], more: ["More", "더 보기"], swap: ["Drag one up to swap", "위로 끌면 바뀌어요"], say: ["Say a line", "한마디 하기"],
  hint: ["Hold the face and slide to show how you feel", "얼굴 버튼을 누른 채 밀어서 마음을 나눠 보세요"], hintKeys: ["Press G to show how you feel", "G를 눌러 마음을 나눠 보세요"], rest: ["One moment, then share again", "잠깐 쉬었다가 다시 나눠요"], busy: ["Not while you're riding or sitting in a boat", "타고 있을 때는 할 수 없어요"], too: ["Tap to join in", "눌러서 함께하기"], hug: ["Tap to be there for them", "눌러서 곁에 있어 주기"] };
var SIGN = {
  hello: '<path d="M11.500 17.500V8.800a2 2 0 0 1 4 0V6.600a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v3.200a1.900 1.900 0 0 1 3.800 0V19c0 5.500-3.600 9-8.600 9-4.200 0-6.300-2-8-5.200l-3-5.300c-1.200-2.300 1.500-4 3.100-2.200z" fill="#FFB52E"/><path d="M4.500 10.500C5 8 6.300 6 8.300 4.600M27.500 24.500c-.8 2-2 3.500-3.600 4.600" fill="none" stroke="#FFB52E" stroke-width="2.300" stroke-linecap="round"/>',
  joy: '<g stroke="#FFA400" stroke-width="2.800" stroke-linecap="round"><path d="M16 2.800v3.400M16 25.800v3.400M2.800 16h3.400M25.800 16h3.400M6.700 6.700l2.400 2.400M22.900 22.900l2.400 2.400M6.700 25.300l2.400-2.400M22.900 9.100l2.400-2.400"/></g><circle cx="16" cy="16" r="7.800" fill="#FFC42B"/><path d="M12.800 17a3.700 3.700 0 0 0 6.400 0" fill="none" stroke="#7A4A00" stroke-width="1.800" stroke-linecap="round"/><circle cx="13.300" cy="14" r="1.250" fill="#7A4A00"/><circle cx="18.700" cy="14" r="1.250" fill="#7A4A00"/>',
  laugh: '<circle cx="16" cy="16" r="13" fill="#FFCB3D"/><path d="M7.800 14.300c1-2.300 4-2.300 5 0M19.200 14.300c1-2.300 4-2.300 5 0" fill="none" stroke="#6B4100" stroke-width="2.200" stroke-linecap="round"/><path d="M8.800 17.800h14.400c0 4.500-3 7.700-7.200 7.700s-7.200-3.200-7.200-7.700z" fill="#7A2E12"/><path d="M11.600 23.700c2.600-2 6.200-2 8.800 0-1.200 1.200-2.700 1.800-4.400 1.800s-3.200-.6-4.400-1.800z" fill="#FF7B72"/>',
  thanks: '<path d="M16 17v12M16 26c-3.500.3-5.500-1.200-6.200-3.900 3.300-.4 5.500 1 6.200 3.900z" fill="#37A35C" stroke="#37A35C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><g fill="#F46A9B"><circle cx="16" cy="6.700" r="4.300"/><circle cx="21" cy="10.300" r="4.300"/><circle cx="19.100" cy="16.100" r="4.300"/><circle cx="12.900" cy="16.100" r="4.300"/><circle cx="11" cy="10.300" r="4.300"/></g><circle cx="16" cy="11.800" r="3.500" fill="#FFD23F"/>',
  wow: '<path d="M16 1.800l3.500 5.700 6.500-1.600-1.600 6.500 5.800 3.600-5.800 3.500 1.600 6.600-6.500-1.700-3.500 5.800-3.500-5.800L6 26.100l1.600-6.600L1.800 16l5.800-3.600L6 5.900l6.500 1.600z" fill="#FF7F32"/><path d="M16 9.500v7.700" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/><circle cx="16" cy="22" r="1.950" fill="#fff"/>',
  go: '<path d="M8 3.500v26" stroke="#8A6A4A" stroke-width="2.800" stroke-linecap="round"/><path d="M9.400 5c5-2.600 8.600 2.200 17.200-.6.700-.2 1.200.5.800 1.100l-2.900 5 3 5.300c.3.500 0 1.100-.600 1.300-7.900 2.500-12.300-2.300-17.500.4z" fill="#EF4B45"/>',
  sad: '<path d="M16 3.200c4.600 5.900 8.700 10.400 8.700 15.700a8.700 8.700 0 0 1-17.400 0C7.300 13.600 11.400 9.100 16 3.200z" fill="#4C9BF0"/><path d="M11.500 19.300a4.500 4.500 0 0 0 3.600 4.400" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".85"/>',
  pray: '<path d="M15.300 4.200c-1.500-.9-2.800 0-3.100 1.600L10.700 14l-4.400 6.300 5 6.200 3.200-2.600c.7-.6 1-1.300 1-2.200V6z" fill="#F2B27E"/><path d="M16.700 4.200c1.500-.9 2.800 0 3.100 1.600l1.500 8.200 4.400 6.300-5 6.200-3.200-2.600c-.7-.6-1-1.300-1-2.200V6z" fill="#E89C63"/><path d="M5.300 20.600l6.500 7.300-2.300 2-6.500-7.300zM26.700 20.600l-6.500 7.300 2.300 2 6.500-7.300z" fill="#6E8FE8"/>',
  love: '<path d="M16 28C7.500 22 3 17.200 3 11.600 3 7.500 6 4.600 9.800 4.600c2.600 0 4.900 1.400 6.200 3.700 1.300-2.300 3.600-3.700 6.200-3.700 3.800 0 6.800 2.900 6.800 7C29 17.200 24.500 22 16 28z" fill="#F0476A"/><path d="M8 11.700c0-1.700 1.100-3 2.700-3.100" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".85"/>',
  hmm: '<path d="M9.500 24.500a6.500 6.500 0 0 1-1-12.900 8 8 0 0 1 15.300-1.200 7.100 7.100 0 0 1-.8 14.100z" fill="#8FA5BF"/><g fill="#fff"><circle cx="10.800" cy="17.600" r="1.900"/><circle cx="16.200" cy="17.600" r="1.900"/><circle cx="21.600" cy="17.600" r="1.900"/></g><circle cx="7.300" cy="28" r="1.900" fill="#8FA5BF"/>',
  hug: '<path d="M16 28C7.500 22 3 17.200 3 11.600 3 7.500 6 4.600 9.800 4.600c2.600 0 4.900 1.400 6.200 3.700 1.300-2.300 3.600-3.700 6.200-3.700 3.800 0 6.800 2.900 6.800 7C29 17.200 24.500 22 16 28z" fill="#F0476A"/>',
  sit: '<path d="M8.500 4.500v13" stroke="#3E9E63" stroke-width="3.400" stroke-linecap="round"/><path d="M6.500 18.500h17.500" stroke="#55BE7C" stroke-width="5" stroke-linecap="round"/><path d="M8.500 21.500v7M22.500 21.500v7" stroke="#3E9E63" stroke-width="3" stroke-linecap="round"/>',
  dance: '<path d="M12 24V7.500l13-3V21" fill="none" stroke="#8A5BE0" stroke-width="2.800" stroke-linejoin="round"/><circle cx="8.500" cy="24" r="4" fill="#8A5BE0"/><circle cx="21.500" cy="21" r="4" fill="#8A5BE0"/>'
};
var FACE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.300 14.200a4.300 4.300 0 0 0 7.400 0"/><path d="M9 9.500v.4M15 9.500v.4" stroke-width="2.800"/></svg>';
function sign(k, n){ return '<svg class="fe-sign" viewBox="0 0 32 32" width="' + n + '" height="' + n + '" aria-hidden="true">' + (SIGN[k] || "") + "</svg>"; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

/* ── which eight, and in which order ── kept with the account; whatever is missing or strange in it comes from the list */
function order(v){ var L = [], A = String(v || "").split(","); A.concat(ALL).forEach(function(k){ if (ALL.indexOf(k) >= 0 && L.indexOf(k) < 0) L.push(k); }); return L; }
function kept(){ return order(typeof rrgPrefGet === "function" ? rrgPrefGet(KEY, "") : ""); }
/* one is dragged onto another's place: within the eight the others move along; from below it changes places with the one it lands on */
function moved(L, k, to){ var a = L.indexOf(k), b = L.indexOf(to), M = L.slice(); if (a < 0 || b < 0 || a === b) return L; if (a < AT_HAND === b < AT_HAND){ M.splice(a, 1); M.splice(b, 0, k); } else { M[a] = to; M[b] = k; } return M; }

/* ── not too many ── so that nobody can flood the others: the sender's page keeps the pace, and the receiver's looks away from more of the same */
var mine = [], resting = 0, heard = {};
function pace(n){ mine = mine.filter(function(t){ return n - t < 20000; }); if (n < resting) return -1; if (mine.length && n - mine[mine.length - 1] < 2000) return 2000 - (n - mine[mine.length - 1]); if (mine.length >= 5){ resting = n + 10000; mine = []; return -1; } mine.push(n); return 0; }
function much(who, k, n){ var H = heard[who + "|" + k] = (heard[who + "|" + k] || []).filter(function(t){ return n - t < 60000; }); H.push(n); if (Object.keys(heard).length > 300) heard = {}; return H.length > 3; }

function ui(o){
  var D = document, el = o.host, X = o.X, pics = {}, open = false, dead = false, slide = null, pick = "", sig = "", held = 0, l = function(p){ return p[o.lang() === "ko" ? 1 : 0]; }, fine = root.matchMedia ? matchMedia("(hover:hover) and (pointer:fine)") : { matches: false, addEventListener: function(){} };
  var b = D.createElement("button"), pad = D.createElement("div"); b.type = "button"; b.className = "fe-btn"; b.setAttribute("data-fades", ""); b.setAttribute("aria-expanded", "false"); b.hidden = true; pad.className = "fe-pad"; pad.setAttribute("role", "group"); pad.hidden = true;
  function place(){ var row = el.querySelector(".ws-row"); if (fine.matches && row){ if (b.parentNode !== row) row.insertBefore(b, row.firstChild); } else if (b.parentNode !== el) el.appendChild(b); if (pad.parentNode !== el) el.appendChild(pad); b.classList.toggle("ws-b", !!fine.matches && !!row); }
  function art(k, n){ return pics[k] ? '<img src="' + pics[k] + '" alt="" width="88" height="88" draggable="false">' : '<i class="fe-ph">' + sign(k, n || 40) + "</i>"; }
  function cell(k, i){ return '<button type="button" class="fe-cell" data-fe="' + k + '"' + (i < AT_HAND ? ' aria-keyshortcuts="' + (i + 1) + '"' : "") + ">" + art(k) + "<span>" + esc(l(LIST[k].word)) + "</span>" + (i < AT_HAND ? "<kbd aria-hidden='true'>" + (i + 1) + "</kbd>" : "") + "</button>"; }
  function put(e, h){ if (e._h !== h){ e._h = h; e.innerHTML = h; } }
  function draw(){ put(b, FACE + "<span>" + esc(l(W.short)) + "</span><kbd aria-hidden='true'>G</kbd>"); b.setAttribute("aria-label", l(W.show)); if (open){ put(pad, kept().slice(0, AT_HAND).map(cell).join("")); pad.setAttribute("aria-label", l(W.show)); mark(pick); } }
  function mark(k){ pad.querySelectorAll(".fe-cell").forEach(function(c){ c.classList.toggle("pick", c.getAttribute("data-fe") === k); }); }
  function show(yes){ if (open === yes || dead) return; open = yes; pick = ""; pad.hidden = !yes; b.setAttribute("aria-expanded", yes); b.classList.toggle("on", yes); el.classList.toggle("fe-open", yes); if (yes){ if (o.wants) o.wants(); draw(); o.play("open"); } else { o.feel(""); slide = null; } }
  function choose(k){ show(false); if (k) o.send(k); }
  function under(e){ var c = D.elementFromPoint(e.clientX, e.clientY); c = c && c.closest && c.closest(".fe-cell"); return c && pad.contains(c) ? c.getAttribute("data-fe") : ""; }
  function over(k){ if (k === pick) return; pick = k; mark(k); o.feel(k && LIST[k] ? k : ""); if (k) o.play("tick"); }
  /* hold and slide: letting go over one sends it, beside them it is taken back. A short tap leaves them open: then a tap on one sends it */
  var touched = 0; b.addEventListener("pointerdown", function(e){ if (e.button > 0 || fine.matches && e.pointerType === "mouse") return; e.preventDefault(); touched = Date.now(); if (open) return show(false); show(true); slide = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), far: false }; try { b.setPointerCapture(e.pointerId); } catch(x){} });
  b.addEventListener("pointermove", function(e){ if (!slide || slide.id !== e.pointerId) return; if (Math.hypot(e.clientX - slide.x, e.clientY - slide.y) > 12) slide.far = true; if (slide.far) over(under(e)); });
  b.addEventListener("pointerup", function(e){ var s = slide; if (!s || s.id !== e.pointerId) return; slide = null; touched = Date.now(); if (s.far) choose(under(e)); });
  b.addEventListener("pointercancel", function(e){ if (slide && slide.id === e.pointerId) show(false); });
  b.addEventListener("click", function(e){ if (Date.now() - touched < 700) return; if (e.detail > 0) b.blur(); show(!open); });
  /* tapped open, the finger may slide on the buttons themselves, too */
  var on = 0; pad.addEventListener("pointerdown", function(e){ if (e.button > 0) return; on = e.pointerId; if (e.pointerType !== "mouse"){ over(under(e)); try { pad.setPointerCapture(on); } catch(x){} } e.preventDefault(); });
  pad.addEventListener("pointermove", function(e){ if (on === e.pointerId || e.pointerType === "mouse") over(under(e)); }); pad.addEventListener("pointerleave", function(e){ if (e.pointerType === "mouse") over(""); });
  pad.addEventListener("pointerup", function(e){ if (on !== e.pointerId) return; on = 0; var k = under(e); if (k) choose(k); else over(""); }); pad.addEventListener("pointercancel", function(){ on = 0; over(""); });
  pad.addEventListener("click", function(e){ if (e.detail) return; var c = e.target.closest(".fe-cell"); if (c) choose(c.getAttribute("data-fe")); });      // Enter on one of them
  /* a press beside them shuts them, and does nothing else */
  function beside(e){ if (!open || slide || pad.contains(e.target) || b.contains(e.target)) return; if (e.target.closest && e.target.closest(".sq-stick")) return show(false); show(false); if (el.contains(e.target)){ e.stopPropagation(); e.preventDefault(); } }
  function key(e){ var t = e.target; if (dead || e.repeat || e.ctrlKey || e.metaKey || e.altKey || t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) || D.querySelector("[aria-modal='true']")) return;
    if (e.key === "Escape" && open){ e.preventDefault(); e.stopPropagation(); return show(false); } if (b.hidden) return; if (e.code === "KeyG"){ e.preventDefault(); return show(!open); } var n = /^Digit([1-8])$/.exec(e.code); if (n){ e.preventDefault(); choose(kept()[+n[1] - 1]); } }
  addEventListener("pointerdown", beside, true); addEventListener("keydown", key, true); if (fine.addEventListener) fine.addEventListener("change", place);

  /* ── the bag's page ── the eight at hand, then the rest. A tap shows one's feeling, a drag changes the order */
  function page(){ var L = kept(); return '<div class="fe-set"><h3>' + esc(l(W.hand)) + "<small>" + esc(l(W.order)) + '</small></h3><div class="fe-grid">' + L.slice(0, AT_HAND).map(cell).join("") + "</div><h3>" + esc(l(W.more)) + "<small>" + esc(l(W.swap)) + '</small></h3><div class="fe-grid">' + L.slice(AT_HAND).map(function(k){ return cell(k, 99); }).join("") + '</div><button type="button" class="fe-line" data-fe-say>' + RRG.ic("chat") + "<span>" + esc(l(W.say)) + "</span>" + RRG.ic("right") + "</button></div>"; }
  var drag = null;
  function cellAt(x, y){ return D.elementsFromPoint(x, y).map(function(e){ return e.closest && e.closest(".fe-set .fe-cell"); }).filter(function(c){ return c && c !== (drag && drag.c); })[0] || null; }
  function grab(e){ var c = e.target.closest && e.target.closest(".fe-set .fe-cell"); if (!c || e.button > 0) return; drag = { id: e.pointerId, c: c, x: e.clientX, y: e.clientY, far: false, to: null }; }
  function pull(e){ var g = drag; if (!g || g.id !== e.pointerId) return; var dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.far && Math.hypot(dx, dy) < 8) return; if (!g.far){ g.far = true; g.c.classList.add("up"); try { g.c.setPointerCapture(g.id); } catch(x){} o.play("tick"); } e.preventDefault(); g.c.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.08)"; var t = cellAt(e.clientX, e.clientY); if (t !== g.to){ if (g.to) g.to.classList.remove("here"); g.to = t; if (t) t.classList.add("here"); } }
  function drop(e){ var g = drag; if (!g || g.id !== e.pointerId) return; drag = null; if (!g.far) return; g.c.classList.remove("up"); g.c.style.transform = ""; if (g.to) g.to.classList.remove("here"); skip = Date.now(); if (g.to && e.type === "pointerup") lay(g.c.getAttribute("data-fe"), g.to.getAttribute("data-fe")); }
  var skip = 0; function lay(k, to){ var L = kept(), M = moved(L, k, to); if (M === L) return; if (typeof rrgPrefSet === "function") rrgPrefSet(KEY, M.join(",")); o.play("toggleOn"); X.paint(); }
  function hit(e){ if (e.target.closest("[data-fe-say]")){ if (e.detail > 0) e.target.closest("button").blur(); X.open("says", "moves"); return; } var c = e.target.closest(".fe-set .fe-cell"); if (!c || Date.now() - skip < 350) return; var k = c.getAttribute("data-fe"); X.shut(function(){ o.send(k); }, true); }
  /* the same with keys: Shift and an arrow moves the one that is marked */
  function arrows(e){ var c = e.target.closest && e.target.closest(".fe-set .fe-cell"); if (!c || !e.shiftKey || !/^Arrow(Left|Right)$/.test(e.key)) return; var L = kept(), k = c.getAttribute("data-fe"), i = L.indexOf(k) + (e.key === "ArrowLeft" ? -1 : 1); if (!L[i]) return; e.preventDefault(); e.stopPropagation(); lay(k, L[i]); var n = el.querySelector('.fe-set .fe-cell[data-fe="' + k + '"]'); if (n) n.focus(); }
  el.addEventListener("pointerdown", grab, true); el.addEventListener("pointermove", pull, true); el.addEventListener("pointerup", drop, true); el.addEventListener("pointercancel", drop, true); el.addEventListener("click", hit); el.addEventListener("keydown", arrows, true);
  if (typeof rrgWatchPref === "function") rrgWatchPref(KEY, function(v){ if (typeof rrgPrefAdopt === "function") rrgPrefAdopt(KEY, v); draw(); if (X.card === "moves") X.paint(); });
  place(); draw();
  return { get open(){ return open; }, shut: function(){ show(false); }, page: page, btn: b, pad: pad,
    sync: function(){ var c = !!o.can(), s = (c ? 1 : 0) + o.lang(); if (s === sig) return; sig = s; b.hidden = !c; if (!c) show(false); draw(); },
    pic: function(k, url){ pics[k] = url; draw(); if (X.card === "moves" && !drag) X.paint(); }, art: art,
    end: function(){ if (dead) return; show(false); dead = true; removeEventListener("pointerdown", beside, true); removeEventListener("keydown", key, true); ["pointerdown", "pointermove", "pointerup", "pointercancel", "click"].forEach(function(n, i){ el.removeEventListener(n, [grab, pull, drop, drop, hit][i], i < 4); }); el.removeEventListener("keydown", arrows, true); b.remove(); pad.remove(); } };
}
root.TPFeel = { LIST: LIST, FACE: FACE.replace(/^<svg[^>]*>|<\/svg>$/g, ""), W: W, ALL: ALL, sign: sign, order: order, moved: moved, hand: function(){ return kept().slice(0, AT_HAND); }, pace: pace, much: much, ui: ui };
if (typeof module !== "undefined") module.exports = root.TPFeel;
})(typeof window !== "undefined" ? window : globalThis);
