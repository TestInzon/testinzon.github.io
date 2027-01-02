/* world-verse.js · the merchants' verses in the world of 13 Pages
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "you have to test them. On a random verse. On Revelation. And they must get the answer right. And it
   can be like a stamp the word kind of UI"; "whenever the user retries is refreshed so it changes"; "the 13 pages ... represents
   the book of Revelation"; "they recited the verse. So they don't need to pay any shells"; "when they collect all 13 pages, they
   can go up to that hall, and receive 12 accessories ... the 12 blessings in Revelation chapter 2 to 3".

   · Fifteen places on one road (PLACES). The merchants of the 13 between the village and Stamp's hall (ROAD) each give a page
     and one piece (GIVES) for a right verse, never for shells. All 13 pages open the hall, and the hall gives the twelve
     (BLESSINGS). The other pieces of the world cost shells: WORLD in shells.js.
   · The verses are the owner's own list (LIST), some with a part of the words hidden, some typed in full. They run along the
     road in the order of the book: chapter 1 near the village, chapter 22 near the hall.
   · Kept at users/<uid>/house/world (a guest's on this device, worldOf in shells.js takes it along at sign-up), changed only in
     TPShells.wear's transaction, so nothing is given twice and a reload deals no other verse:
       tr     the version picked at a merchant's
       met    { beach: when }  merchants met: each is a save point, to come back to and to travel between. The one met last: last()
       q      { beach: "3:21" }  the verse asked for a page that isn't given yet
       pages  { beach: when }           v: { "3:21": 1 }  verses said here       hall: when the twelve were given       got: { crown: 1 }  which of the twelve were taken in the hall (hall-inside.js)
       rv     { d: { "4": when }, at: { "2": 11 }, b: { "2": "3.7" } }  recited at the great door (door-recite.js): chapters done; of one half done how many verses, and which of these come back at its end
     The owner, 30 Dec 2026: "Alternate way to get 13 pages is reciting Rv 1-22 one chapter at a time in 30% while in front of the door", "these pages combine
     with the pages they earned in The overworld", "After 22 that's 13". So the book holds the merchants' pages and, in the gaps from the front of the road, those from
     reciting (pagesFor): worked out, never written down, so a merchant's page always adds one and nothing can be counted twice.
     A piece is house/owned["w-<name>"], one for all ten characters.
   · What is right goes by Your verses' own rule (TPReview.judge): a slip or two, Korean spacing, any of the three versions.

     TPWorld.open({ place, face, name, pic, f, done })   f: a talk (float.js) it floats in; face: the merchant's picture; name, pic: the piece that comes along; done(place)
     TPWorld.has(place) this merchant gave its page and piece    TPWorld.pages() what the book holds, from merchants and from reciting    TPWorld.told() those of them that came from reciting
     TPWorld.hall() gives the twelve, TPWorld.take(piece) one of them, TPWorld.got() { piece: 1 }    TPWorld.chapters() → { d: [done], at: { 2: 11 } }    TPWorld.said(chapter, verses, of) so many verses of it are right by now    TPWorld.version()    TPWorld.core
     TPWorld.recite({ keys, hide, last, title, tries, side, right, done })   any verse for anything else in the world (verse-quest.js is what the world calls)
          keys ["5:9"] one after the other · hide: so many of a hundred words, 100 = typed · last: { "5:9": [3, 7] } hidden the last time · title(state) "ask", "miss", "done"
          tries: false: one go, then the window shows the verse and closes, go() what stands on its button · side: it stands beside the picture where there is room · face: a picture
          tr: the version to ask, else as at a merchant's · from { html(begun), tap(begun, last), ver(v) }: a line under the reference and what one tap on it does: another verse
          { keys, last, tr }, or null when this one stays; ver(v): another version was picked, kept there and not for the merchants
          typed() → html, once "data-wv=whole" in right()'s html was pressed and the same verse typed whole: that, and only that, is a verse learned
          whole: true  the whole verse, nothing given (the village's tree, tree.js): it is read first, then every word is hidden, and one taps the words in order or types it; the
          device suggests which, and the last choice is kept. A wrong tap rests as in Stamp and costs nothing else; a typed slip that Reviews calls nearly is put right on the spot
          learn: true  a verse learned from nothing (the field in Harvest, field.js): it is read, then its words go away step by step (learnSteps), a long one half by half, and at the
          end it is typed whole, every word right; one put right by its marks is written once more. A miss shows it again and goes on from the same step
          sand: true   with learn: the steps of the beach road (sandSteps), and nothing is read here first: whoever calls has shown the verse already
          on(e)        what one would see of the verse, for whoever shows it elsewhere, in the sand: { state "ask" "right" "miss" "done", ref, words: [{ w, k: 1 there, .5 its first letter, 0 gone }], step, plain }.
                       A promise from it at a new step: the words to tap come once it has passed (a wave)
          know: true   with hide: 100, a button "I don't remember" beside "Check"      judged(j)  what was typed, as TPReview.judge saw it (null: not remembered), before right() or done()
          right(tr) → html of what it brings, or a promise of it · done(ok, last) once the window has closed, ok null when it was closed before an answer
     TPWorld.meet(place) when somebody reaches a merchant, TPWorld.met() the places met in the road's order, TPWorld.last() the last one
   Everything that decides is in the core, without a page: tests/check-v2-world-verse.js. In a browser: tests/world-verse.mjs. */
(function(root){
"use strict";
//__WORLD_START__
var PLACES = ["village", "harvest", "circuit", "beach", "outback", "camp", "bridge", "city", "study", "train", "lodge", "blossom", "library", "lake", "mountain"], ROAD = PLACES.slice(1, -1);
// The owner's list, in his order of hiding: 50 or 30 = that part of the words is hidden, 100 = typed out in full
var LIST = [["1:1-3", 100], ["1:5-6", 50], ["1:12-16", 50], ["1:20", 100], ["2:7", 50], ["2:10-11", 50], ["2:17", 50], ["2:26-27", 50], ["3:5", 50], ["3:12", 50], ["3:21", 50],
  ["4:8", 100], ["5:1", 100], ["6:12-14", 30], ["7:2-4", 30], ["7:9", 50], ["8:3-4", 30], ["9:15", 50], ["10:9-11", 30], ["11:3-4", 30], ["11:15", 50], ["11:19", 30],
  ["12:1", 30], ["12:3", 30], ["12:9", 50], ["12:10-11", 30], ["13:6", 50], ["13:16-17", 30], ["13:18", 50], ["14:1", 50], ["14:3", 50], ["14:6", 50], ["14:15-16", 30],
  ["15:5", 100], ["16:1", 50], ["16:12", 50], ["16:17", 50], ["17:5", 50], ["17:7", 50], ["17:14", 50], ["18:1", 50], ["18:2-3", 30], ["18:4", 50], ["18:6", 50],
  ["18:8", 50], ["18:23", 50], ["19:1", 50], ["19:6", 50], ["19:8", 50], ["19:13", 100], ["20:2", 100], ["20:3", 50], ["20:4-6", 30], ["20:12", 50], ["20:15", 100],
  ["21:1", 100], ["21:2", 50], ["21:3-4", 30], ["21:6", 50], ["21:7", 100], ["21:8", 30], ["21:21", 50], ["22:1-2", 30], ["22:8", 50], ["22:12", 50], ["22:13", 50],
  ["22:15", 30], ["22:16", 50], ["22:17", 50], ["22:18-19", 30]];
var GIVES = { harvest: "sheaf", circuit: "flagcape", beach: "bottle", outback: "opal", camp: "fireflies", bridge: "sailor", city: "citylights", study: "quill", train: "suitcase", lodge: "snowglobe", blossom: "petalcape", library: "openbook", lake: "fruits" };
// The twelve blessings of Revelation 2 and 3, in their order there
var BLESSINGS = ["treefruit", "lifecrown", "lifeshield", "mannajar", "namestone", "scepter", "daystar", "whiterobe", "lifebook", "pillar", "threenames", "throneseat"];
function at(p){ var m = /^(\d+):(\d+)/.exec(p); return +m[1] * 100 + +m[2]; }
function inOrder(){ return LIST.slice().sort(function(a, b){ return at(a[0]) - at(b[0]); }); }
function wayOf(p){ var e = LIST.filter(function(x){ return x[0] === p; })[0]; return e ? e[1] : 0; }
function versesOf(p){ var m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(p), out = []; for (var v = +m[2]; v <= +(m[3] || m[2]); v++) out.push(m[1] + ":" + v); return out; }
// The part of the book a merchant asks from: the whole list cut into 13, one part after the other, so that all pages together are the book
function partOf(place){
  var all = inOrder().map(function(x){ return x[0]; }), n = all.length, i = ROAD.indexOf(place); if (i < 0) return [];
  var from = Math.min(n - 1, Math.floor(i * n / ROAD.length)); return all.slice(from, Math.max(from + 1, Math.floor((i + 1) * n / ROAD.length)));
}
function world(h){ return h.world = h.world || {}; }
function hasIt(h, place){ return !!(((h || {}).world || {}).pages || {})[place]; }
/* the verses of each chapter */
var VERSES = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
function chaptersOf(h){ var d = (((h || {}).world || {}).rv || {}).d || {}; return VERSES.map(function(n, i){ return i + 1; }).filter(function(c){ return !!d[c]; }); }
/* the owner, 30 Dec 2026: "Each chapter recited gives them 1.6923076923 pages. After 22 that's 13" (22 : 13 = 1.6923 chapters for a page). In whole numbers: a page with chapter 2, 4, 6, 7, 9, 11, 12, 14, 16, 17, 19, 21 and 22 */
function pagesFor(chapters){ return Math.floor(ROAD.length * chapters / VERSES.length); }
/* how much of the next page is there already, 0 to 1 */
function partFor(chapters){ return ROAD.length * chapters % VERSES.length / VERSES.length; }
function toldOf(h){ return ROAD.filter(function(p){ return !hasIt(h, p); }).slice(0, pagesFor(chaptersOf(h).length)); }
function pagesOf(h){ var t = toldOf(h); return ROAD.filter(function(p){ return hasIt(h, p) || t.indexOf(p) >= 0; }); }
/* so many verses of a chapter are right by now: kept as the most there ever was, so two devices and a line that comes back late never take anything away. True when something is new */
function say_(h, c, v, now, back){
  var of = VERSES[c - 1]; if (!of || !(v > 0) || v % 1) return false; var w = world(h), rv = w.rv = w.rv || {}, d = rv.d = plain(rv.d), at = rv.at = plain(rv.at), b = rv.b = plain(rv.b), L = later(back), was = +at[c] || 0, had = later(b[c]);
  if (d[c]){ if (at[c] === undefined && b[c] === undefined) return false; delete at[c]; delete b[c]; return true; }
  if (v >= of && !L.length){ d[c] = now; delete at[c]; delete b[c]; return true; } v = Math.min(v, of); if (v < was || v === was && L.length >= had.length) return false; at[c] = v; if (L.length) b[c] = L.join("."); else delete b[c]; return true;
}
/* Firebase hands numbered things back as a list with holes in it */
function plain(x){ var o = {}; Object.keys(x || {}).forEach(function(k){ if (x[k] !== null && x[k] !== undefined) o[k] = x[k]; }); return o; }
/* the verses that come back at the end of a chapter, "3.7" in the account */
function later(x){ var had = {}; return (Array.isArray(x) ? x : typeof x === "string" ? x.split(".") : typeof x === "number" ? [x] : []).map(Number).filter(function(v){ return v > 0 && v % 1 === 0 && !had[v] && (had[v] = 1); }); }
// The verse asked for a page: the same one until it is given
function askedFor(h, place){ var p = (((h || {}).world || {}).q || {})[place]; return p && wayOf(p) ? p : ""; }
function ask(h, place, rand){
  if (ROAD.indexOf(place) < 0 || hasIt(h, place) || askedFor(h, place)) return false;
  var w = world(h), part = partOf(place); (w.q = w.q || {})[place] = part[Math.floor((rand || Math.random)() * part.length)]; return true;
}
// A merchant met is a save point: met again, it is the last one, so whoever comes back stands there
function meet(h, place, now){ if (PLACES.indexOf(place) < 0) return false; var w = world(h); (w.met = w.met || {})[place] = Math.max(now, (w.met || {})[place] || 0); return true; }
function metOf(m){ return PLACES.filter(function(p){ return !!(m || {})[p]; }); }
function lastOf(m){ return metOf(m).sort(function(a, b){ return m[b] - m[a]; })[0] || ""; }
function own(h, piece){ (h.owned = h.owned || {})["w-" + piece] = 1; }
function seal(h, place, now){
  var p = askedFor(h, place); if (!p || hasIt(h, place)) return false;
  var w = world(h); delete w.q[place]; (w.v = w.v || {})[p] = 1; (w.pages = w.pages || {})[place] = now; own(h, GIVES[place]); return true;
}
function hall(h, now){ if (((h || {}).world || {}).hall || pagesOf(h).length < ROAD.length) return false; world(h).hall = now; BLESSINGS.forEach(function(b){ own(h, b); }); return true; }
// One of the twelve is taken from its place in the hall (hall-inside.js); with the last of them all are there. Whoever got them all at once has them all
function gotOf(h){ var w = (h || {}).world || {}, g = {}; BLESSINGS.forEach(function(b){ if (w.hall || (w.got || {})[b]) g[b] = 1; }); return g; }
function take(h, piece, now){ if (BLESSINGS.indexOf(piece) < 0 || pagesOf(h).length < ROAD.length || gotOf(h)[piece]) return false; var w = world(h); (w.got = w.got || {})[piece] = now; own(h, piece); if (Object.keys(gotOf(h)).length === BLESSINGS.length) w.hall = now; return true; }
/* Which words are hidden. Never the same ones twice in a row, and most of them others than the last time, as long as there are
   others: what was read off after a miss is no answer the next time. */
function hide(n, pct, last, rand){
  rand = rand || Math.random;
  var k = Math.min(n, Math.max(1, Math.round(n * pct / 100))), all = [], best = null, least = 1e9; last = last || [];
  for (var i = 0; i < n; i++) all.push(i);
  for (var tries = 0; tries < 24; tries++){
    var a = all.slice();
    for (i = n - 1; i > 0; i--){ var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    a = a.slice(0, k).sort(function(x, y){ return x - y; });
    var same = a.filter(function(x){ return last.indexOf(x) >= 0; }).length;
    if (same < least){ least = same; best = a; }
    if (!last.length || same <= k * .6) break;
  }
  return best;
}
// The hidden words as tiles, and never fewer than four to choose from
function tiles(tokens, mask, rand){
  var had = {}, out = mask.map(function(i){ had[tokens[i].norm] = 1; return { raw: tokens[i].raw, norm: tokens[i].norm }; });
  tokens.forEach(function(t, i){ if (out.length < 4 && !had[t.norm]){ had[t.norm] = 1; out.push({ raw: t.raw, norm: t.norm }); } });
  for (var i = out.length - 1; i > 0; i--){ var j = Math.floor((rand || Math.random)() * (i + 1)), x = out[i]; out[i] = out[j]; out[j] = x; }
  return out;
}
/* learning a verse of n words: what is hidden step by step. Help first and less of it each time holds better than reading it over and over (Finley and others 2011), and a long
   verse goes in halves, cut where a sentence breathes. { hide, a, b }: so many of a hundred words from word a to before word b; the last step is typed */
function learnSteps(tokens, long){
  var n = tokens.length, all = function(h){ return { hide: h, a: 0, b: n }; }; if (n < 5) return [all(50), { type: true }]; if (n <= long) return [all(35), all(70), { type: true }];
  var mid = Math.round(n / 2), best = mid, far = 1e9; tokens.forEach(function(w, i){ if (i < n - 1 && /[,.;:!?”’]$/.test(w.raw)){ var d = Math.abs(i + 1 - n / 2); if (d < far){ far = d; best = i + 1; } } }); if (far <= n / 5) mid = best;
  return [{ hide: 55, a: 0, b: mid }, { hide: 55, a: mid, b: n }, all(65), { type: true }];
}
/* the beach road (beach.js): a verse in the sand, and each wave leaves less of it. Some words go, then all but the first letter of each, then those too; what is left is typed. A long one goes in halves at
   first, as above. Cues that are taken away step by step help where a verse can't be called up yet (Fiechter, Benjamin 2018, "Diminishing-cues retrieval practice") */
function sandSteps(tokens, long){ var L = learnSteps(tokens, long), n = tokens.length; if (n < 5) return [{ hide: 100, a: 0, b: n, first: true }, { type: true }]; return L.slice(0, n > long ? 2 : 1).map(function(s){ return n > long ? s : { hide: 50, a: 0, b: n }; }).concat({ hide: 100, a: 0, b: n, first: true }, { type: true }); }
function slipsFor(gaps){ return gaps < 4 ? 0 : gaps < 12 ? 1 : 2; }
var CORE = { PLACES: PLACES, ROAD: ROAD, LIST: LIST, GIVES: GIVES, BLESSINGS: BLESSINGS, pagesOf: pagesOf, toldOf: toldOf, chaptersOf: chaptersOf, pagesFor: pagesFor, partFor: partFor, said: say_, later: later, plain: plain, VERSES: VERSES, meet: meet, metOf: metOf, lastOf: lastOf, hall: hall, gotOf: gotOf, take: take, wayOf: wayOf, versesOf: versesOf, partOf: partOf, has: hasIt, askedFor: askedFor, ask: ask, seal: seal, hide: hide, tiles: tiles, learnSteps: learnSteps, sandSteps: sandSteps, slipsFor: slipsFor };
//__WORLD_END__
root.TPWorldCore = CORE;
if (typeof document === "undefined") return;

var W = {
  page:    ["Get this verse right, and the page is yours.", "이 말씀을 완성하면 이 장을 드릴게요."],
  thanks:  ["Well done!", "참 잘했어요!"],
  tap:     ["Tap the hidden words in order.", "가려진 말을 차례로 누르세요."],
  type:    ["Type it from memory.", "기억해서 써 보세요."],
  of:      ["Verse {i} of {n}", "{n}절 중 {i}번째"],
  fine2:   ["Two slips are fine", "두 번까지 틀려도 괜찮아요"],
  fine1:   ["One slip is fine", "한 번은 틀려도 괜찮아요"],
  fine0:   ["No more slips now", "이제 틀리면 다시 해요"],
  firsts:  ["Only the first letters are left. Tap the words in order.", "첫 글자만 남았어요. 단어를 차례로 누르세요."],
  gap:     ["hidden word", "가려진 말"],
  words:   ["The hidden words", "가려진 말"],
  box:     ["Type the verse here", "여기에 구절을 쓰세요"],
  check:   ["Check", "확인"],
  empty:   ["Type the verse first.", "먼저 구절을 써 주세요."],
  ver:     ["Bible version: {n}. Change it", "번역본: {n}. 바꾸기"],
  verPick: ["Which version?", "어느 번역본으로 할까요?"],
  missT:   ["Read it once more", "한 번 더 읽어 보세요"],
  missTap: ["Then try again. Other words will be hidden.", "그리고 다시 해 보세요. 이번에는 다른 말이 가려져요."],
  missType:["Then type it again.", "그리고 다시 써 보세요."],
  again:   ["Try again", "다시 하기"],
  later:   ["Later", "나중에"],
  sealed:  ["Sealed!", "인 쳤어요!"],
  gotPage: ["The page is yours. You have {n} of 13.", "이 장을 받았어요. 13장 중 {n}장을 모았어요."],
  page0:   ["its accessory", "이곳의 소품"],
  full:    ["Your book is full already. Get this verse right, and {n} is yours.", "책은 이미 다 모았어요. 말씀을 완성하면 이것을 드릴게요: {n}."],
  gotOnly: ["Your book already holds all 13 pages. This one is for you: {n}.", "책에는 이미 13장이 다 있어요. 이번에는 이것을 드려요: {n}."],
  gotAll:  ["That’s all 13 pages. The doors of Stamp’s hall are open!", "13장을 다 모았어요. 인쳐라 전당의 문이 열렸어요!"],
  gotPiece:["This comes with it: {n}. Put it on in My house.", "이것도 함께 드려요: {n}. 내 집에서 해 볼 수 있어요."],
  keeps:   ["You typed it all from memory, so it comes back in Your verses.", "모두 기억해서 썼으니 ‘내 구절’에서 다시 나와요."],
  waits:   ["No connection just now. It’s kept here and yours as soon as you’re back online.", "지금은 연결이 끊겼어요. 여기에 남겨 두었다가 다시 연결되면 바로 드릴게요."],
  noText:  ["The verse can’t be fetched just now. Try again in a moment.", "지금은 구절을 가져올 수 없어요. 잠시 뒤에 다시 해 보세요."],
  good:    ["Done", "완료"],
  readIt:  ["Read it, then say it from memory.", "읽어 보고, 기억해서 말해 보세요."],
  wave:    ["Here comes a wave…", "파도가 밀려와요…"],
  know:    ["I know it", "외웠어요"],
  readOn:  ["Read again", "다시 읽기"],
  aloud:   ["Read it aloud a few times. Then its words begin to hide.", "소리 내어 몇 번 읽어 보세요. 그다음 단어가 하나씩 가려져요."],
  go:      ["I’m ready", "준비됐어요"],
  byHeart: ["Now all of it from memory. You can also say it into your keyboard’s microphone.", "이제 모두 기억해서 써 보세요. 키보드의 마이크로 말해도 돼요."],
  onceMore:["Now it’s right. Write it once more without the marks.", "이제 맞았어요. 표시 없이 한 번 더 써 보세요."],
  step:    ["Step {i} of {n}", "{n}단계 중 {i}단계"],
  forgot:  ["I don’t remember", "기억이 안 나요"],
  ways:    ["How to recite", "암송하는 방법"],
  wayTap:  ["Tap the words", "단어 누르기"],
  wayType: ["Type it", "직접 쓰기"],
  allTap:  ["Tap the words of the verse in order.", "이 구절의 단어를 차례로 누르세요."],
  notNext: ["Not that one yet", "아직 그 단어가 아니에요"],
  near1:   ["Nearly! Put one word right.", "거의 됐어요! 한 단어만 고쳐 보세요."],
  nearN:   ["Nearly! Put {n} words right.", "거의 됐어요! {n}단어만 고쳐 보세요."],
  nearS:   ["Nearly! Look at it once more.", "거의 됐어요! 한 번 더 살펴보세요."]
};
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function t(k, p){ return (W[k] || [k, k])[ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] !== undefined ? p[x] : m; }); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function sound(n){ try { if (root.TPSfx) TPSfx.play(n); } catch(e){} }
function bare(w){ return String(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") || String(w); }
function calm(){ try { return root.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }
function house(){ return root.TPShells ? TPShells.house() : {}; }
function R(){ return root.TPReview; }

/* ── the version: the one picked at a merchant's, else the one most of this player's verses were learned in, else the page's language's ── */
var most = "";
function learnedIn(){
  if (most || !R() || !R().hasRRG()) return Promise.resolve(most);
  var slow = new Promise(function(ok){ setTimeout(function(){ ok(""); }, 1500); });
  return Promise.race([slow, R().load().then(function(d){
    var n = {}, r = d.store.r; Object.keys(r).forEach(function(k){ if (R().VERSIONS.indexOf(r[k].tr) >= 0) n[r[k].tr] = (n[r[k].tr] || 0) + 1; });
    return most = Object.keys(n).sort(function(a, b){ return n[b] - n[a]; })[0] || "";
  }).catch(function(){ return ""; })]);
}
function version(){ var v = (house().world || {}).tr; return R().VERSIONS.indexOf(v) >= 0 ? v : most || R().defaultTr(); }

/* ── given without a line: kept here, and handed in as soon as the account answers ── */
var DUE = "tp_world_due|";
function mine(){ try { return typeof RRG !== "undefined" && RRG.user ? RRG.user.uid : "guest"; } catch(e){ return "guest"; } }
function due(v){ try { var k = DUE + mine(); if (v === undefined) return JSON.parse(localStorage.getItem(k) || "[]"); if (v.length) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch(e){} return []; }
function hand(e){ return TPShells.wear(function(h){ if (hasIt(h, e.place)) return; /* and it is put on at once, as what one buys is */ if (e.who && TPShellsCore.COLS[e.who]){ h.worn = h.worn || {}; h.worn[e.who] = TPShellsCore.dress(h.worn[e.who], e.who, GIVES[e.place], ""); } if (!askedFor(h, e.place)){ var w = world(h); (w.q = w.q || {})[e.place] = e.p; } seal(h, e.place, Date.now()); }); }
function without(place){ return due().filter(function(x){ return x.place !== place; }); }
// Merchants met: noted on this device at once, and in the account as soon as it answers
var MET = "tp_world_met|";
function metHere(v){ try { var k = MET + mine(); if (v) localStorage.setItem(k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch(e){} return {}; }
function metNow(){ var a = ((house() || {}).world || {}).met || {}, b = metHere(), o = {}; PLACES.forEach(function(p){ var t = Math.max(a[p] || 0, b[p] || 0); if (t) o[p] = t; }); return o; }
function metIn(){
  var a = ((house() || {}).world || {}).met || {}, b = metHere(), late = PLACES.filter(function(p){ return (b[p] || 0) > (a[p] || 0); });
  return late.length && TPShells.known() ? TPShells.wear(function(h){ late.forEach(function(p){ meet(h, p, b[p]); }); }).catch(function(){}) : Promise.resolve();
}
/* chapters recited at the great door: on this device at once, in the account as soon as it answers. Two devices: the most of both */
var TOLD = "tp_world_rv|";
function rvHere(v){ try { var k = TOLD + mine(); if (v) localStorage.setItem(k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch(e){} return {}; }
function rvBoth(h){ var o = { world: { rv: JSON.parse(JSON.stringify(((h || {}).world || {}).rv || {})) } }, b = rvHere(), news = false; Object.keys(b.d || {}).forEach(function(c){ if (say_(o, +c, 999, b.d[c])) news = true; }); Object.keys(b.at || {}).forEach(function(c){ if (say_(o, +c, b.at[c], 0, (b.b || {})[c])) news = true; }); return { rv: o.world.rv, news: news }; }
var rvBusy = false, rvWait = 0;
function rvIn(){
  if (rvBusy || !root.TPShells || !TPShells.known() || !rvBoth(house()).news) return Promise.resolve(); rvBusy = true;
  return TPShells.wear(function(h){ var b = rvBoth(h); if (b.news) world(h).rv = b.rv; }).then(function(){ rvBusy = false; }, function(){ rvBusy = false; });
}
function rvSaid(c, v, soon, back){ var o = { world: { rv: rvHere() } }; say_(o, c, v, Date.now(), back); rvHere(o.world.rv); clearTimeout(rvWait); if (soon || v >= VERSES[c - 1] && !later(back).length) return rvIn(); rvWait = setTimeout(rvIn, 12000); return Promise.resolve(); }      // a verse alone waits a little: a chapter is then two or three writes, not twenty
function rvNow(){ var b = rvBoth(house()).rv, h = { world: { rv: b } }; var L = plain(b.b); Object.keys(L).forEach(function(c){ L[c] = later(L[c]); }); return { d: chaptersOf(h), at: plain(b.at), back: L }; }
root.addEventListener("pagehide", function(){ rvIn(); }); document.addEventListener("visibilitychange", function(){ if (document.hidden) rvIn(); });
function meetNow(place){ if (PLACES.indexOf(place) < 0) return Promise.resolve(false); var m = metHere(); m[place] = Date.now(); metHere(m); return metIn().then(function(){ return true; }); }
var handing = false;
function handAll(){
  var l = due(); if (handing || !l.length || !root.TPShells || !TPShells.known()) return Promise.resolve();
  handing = true; var e = l[0];
  return hand(e).then(function(r){ handing = false; if (!r) return; due(without(e.place)); return handAll(); }, function(){ handing = false; });
}

/* ── the window ── */
var DOWN = '<svg class="wv-down" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var el = null, X = null, back = null, openAt = 0;
function $(q){ return el && el.querySelector(q); }
function build(){
  if (el) return;
  el = document.createElement("div"); el.id = "worldVerse"; el.className = "peek-overlay wv"; el.hidden = true;
  el.innerHTML = '<div class="peek-card wv-card" role="dialog" aria-modal="true" aria-labelledby="wvT"><div class="wv-in"></div></div>'; document.body.appendChild(el);
  el.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-wv]"); if (b && !b.disabled) press(b.getAttribute("data-wv"), b); });
  el.addEventListener("submit", function(ev){ ev.preventDefault(); checkTyped(); });
  el.addEventListener("keydown", function(ev){
    if (ev.key === "Escape"){ ev.preventDefault(); ev.stopPropagation(); if (X && X.picking){ X.picking = false; versionRow(); } else close(); return; }
    if (ev.key === "Enter" && ev.target.id === "wvBox" && !ev.shiftKey && !ev.isComposing && ev.keyCode !== 229){ ev.preventDefault(); checkTyped(); return; }
    if (ev.key !== "Tab") return;
    var bs = [].filter.call(el.querySelectorAll("button, textarea"), function(b){ return !b.disabled && b.getClientRects().length; }), i = bs.indexOf(document.activeElement);
    if (bs.length){ ev.preventDefault(); bs[(i + (ev.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); }
  });
}
function open(o){
  if (!R() || !root.TPShells || ROAD.indexOf(o.place) < 0 || TPWorld.has(o.place)) return Promise.resolve(false);
  build(); meetNow(o.place); back = document.activeElement;
  X = { o: o, i: 0, last: {}, p: "", tr: "", text: null, full: pagesNow().length >= ROAD.length };
  appear(o, false);
  var me = X;
  return Promise.all([learnedIn(), askedFor(house(), o.place) ? 1 : TPShells.wear(function(h){ ask(h, o.place); })]).then(function(){
    if (X !== me) return false;
    me.p = askedFor(house(), o.place); me.tr = version();
    if (!me.p){ var h = JSON.parse(JSON.stringify(house())); ask(h, o.place); me.p = askedFor(h, o.place); }      // no line: this one is asked now, and stands in the account once it is given
    me.keys = versesOf(me.p); me.way = wayOf(me.p);
    return fetchText();
  });
}
/* the whole verse: ALL of a hundred words hidden is typed, and just under it tapped */
var TAP = 99.9, WAY_KEY = "tp_whole_way", PAUSE = [1000, 2000, 3000, 4000];
function wayNow(){ var w = ""; try { w = localStorage.getItem(WAY_KEY) || ""; } catch(e){} return w === "type" ? 100 : w === "tap" ? TAP : matchMedia("(pointer: coarse)").matches ? TAP : 100; }
function recite(o){
  if (!R() || !o || !(o.keys || []).length) return Promise.resolve(false);
  build(); back = document.activeElement; X = { o: o, free: true, i: 0, last: Object.assign({}, o.last), keys: o.keys.slice(), all: !!o.whole, way: o.whole ? wayNow() : o.hide, p: o.name || o.keys[0], tr: "", text: null };
  appear(o, !!o.side);
  var me = X; return learnedIn().then(function(){ if (X !== me) return false; me.tr = o.tr || version(); return fetchText(); });
}
/* f: a talk in the world (float.js): it floats beside whoever asks, small, with them in the picture; else it lies on the page */
function appear(o, side){
  var card = el.firstChild; openAt = Date.now(); el.hidden = false; el.classList.toggle("is-side", side && !o.f); el.classList.toggle("is-afloat", !!o.f); ["role", "aria-modal", "aria-labelledby"].forEach(function(k, i){ if (o.f) card.removeAttribute(k); else card.setAttribute(k, ["dialog", "true", "wvT"][i]); });
  if (!o.f) document.documentElement.classList.add("wv-open"); $(".wv-in").innerHTML = headHTML() + '<p class="wv-say" role="status"></p>'; sound("open"); if (o.f) o.f.show(el, { label: ($("#wvT") || {}).textContent || t("page") /* what its own head says: at the tree and in the field nobody gives a page */, tall: true, gone: function(){ if (X && X.o === o) close(); } });
}
function fetchText(){
  var me = X, tr = me.tr;
  return R().loadText(tr).then(function(ch){ if (X !== me || me.tr !== tr) return false; me.text = ch; if (me.all || me.o.learn && !me.o.sand) read(); else deal(); return true; }, function(){ if (X === me) say(t("noText"), true); return false; });
}
function close(){
  if (!el || el.hidden) return; var o = X && X.o, given = X && X.given, free = X && X.free, end = X && X.state === "miss" ? false : null, last = X && X.last; X = null; el.hidden = true; document.documentElement.classList.remove("wv-open"); if (o && o.f){ el.hidden = false; if (free && o.done) o.done(given ? true : end, last); else if (given && o.done) o.done(o.place); if (o.f.open && o.f.holds(el)) o.f.leave(); return; } sound("close");
  if (back && back.isConnected) try { back.focus({ preventScroll: true }); } catch(e){}
  if (free){ if (o.done) o.done(given ? true : end, last); return; }
  if (given && o.done) o.done(o.place);
}
function headHTML(){
  var o = X.o, face = !o.f && o.face ? '<img class="wv-face" src="' + esc(o.face) + '" alt="">' : "";
  return '<div class="wv-head">' + face + '<h2 id="wvT" tabindex="-1">' + esc(X.full && X.state !== "done" ? t("full", { n: o.name || t("page0") }) : X.free ? o.title(X.whole && X.state === "ask" ? "whole" : X.state === "done" ? "done" : X.state === "miss" ? "miss" : "ask") : t(X.state === "done" ? "thanks" : "page")) + '</h2><button type="button" class="wv-x" data-wv="x" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + "</button></div>";
}
/* in the small window that floats in the world only the next few words lie there, mixed, and as one is used the word after them takes its place: nothing to scroll for */
var FEW = 8; function few(){ return innerWidth < 350 && innerHeight > innerWidth ? 5 : X && X.o.f && innerHeight < 640 ? 6 : FEW; }      // on small screens two rows of them: a third one left the verse two lines
function key(){ return X.keys[X.i]; }
function ref(){ return RRG.refText("Revelation " + key()); }
// the whole verse is read first; nothing is lost by coming back to it, one only begins again
function read(){
  X.state = "read"; $(".wv-in").innerHTML = headHTML() + '<div class="wv-line"><span class="wv-ref">' + esc(ref()) + '</span><span class="wv-ver"></span></div><div class="wv-verse is-read" tabindex="0"><span class="wv-w">' + esc(R().verseText(X.text, key())) + '</span></div><p class="wv-say" role="status">' + esc(t(X.o.learn ? "aloud" : "readIt")) + '</p><button type="button" class="primary wv-go" data-wv="know">' + esc(t(X.o.learn ? "go" : "know")) + "</button>";
  versionRow(); $(".wv-in").scrollTop = 0; el.classList.remove("is-snug"); fit(); var g = $('[data-wv="know"]'); if (g) try { g.focus({ preventScroll: true }); } catch(e){}
}
function waysHTML(){ return '<div class="wv-ways"><div class="wv-pick" role="group" aria-label="' + esc(t("ways")) + '">' + [["tap", "wayTap"], ["type", "wayType"]].map(function(e){ return '<button type="button" data-wv="way" data-v="' + e[0] + '" aria-pressed="' + ((X.way < 100) === (e[0] === "tap")) + '">' + esc(t(e[1])) + "</button>"; }).join("") + '</div><button type="button" class="wv-reread" data-wv="read">' + esc(t("readOn")) + "</button></div>"; }
// a verse is dealt: at the start, after a miss, for the next one, and when another version is picked
function deal(){
  var k = key(); X.tokens = R().tokenise(R().verseText(X.text, k)); X.wi = 0; X.slips = 0; X.missed = []; X.near = null; X.rest = 0; X.wrongs = 0; X.state = "ask"; var S = null;
  if (X.o.learn){ X.steps = (X.o.sand ? sandSteps : learnSteps)(X.tokens, X.tr === "korean" ? 13 : 24); X.at = Math.min(X.at || 0, X.steps.length - 1); S = X.steps[X.at]; X.way = S.type ? 100 : Math.min(99, S.hide); }
  if (X.way < 100){ X.mask = X.last[k] = S && S.first ? X.tokens.map(function(w, i){ return i; }) : S ? hide(S.b - S.a, S.hide, (X.last[k] || []).map(function(i){ return i - S.a; })).map(function(i){ return i + S.a; }) : hide(X.tokens.length, X.way, X.last[k]); var F_ = few(); X.chips = X.o.f && X.mask.length > F_ ? tiles(X.tokens, X.mask.slice(0, F_)) : tiles(X.tokens, X.mask); X.next = F_; X.room = slipsFor(X.mask.length); }
  X.first = !!(S && S.first); var L = X, wave = X.o.on && tell(X.state, true); if (wave && wave.then){ X.state = "wait"; var in_ = $(".wv-in"), high = in_.offsetHeight; if (high) in_.style.minHeight = high + "px"; /* the window stays as tall as it was, or all the picture would go up and down with it */ in_.innerHTML = headHTML() + '<div class="wv-line"><span class="wv-ref">' + esc(ref()) + '</span></div><p class="wv-say" role="status">' + esc(t("wave")) + "</p>"; wave.then(function(){ if (X !== L || L.state !== "wait") return; L.state = "ask"; in_.style.minHeight = ""; shown(); }); return; }
  shown();
}
function shown(){
  draw(); var f = $(X.way < 100 ? ".wv-chip" : "#wvBox"); if (f && !(X.way < 100 && matchMedia("(pointer: coarse)").matches)) try { f.focus({ preventScroll: true }); } catch(e){}
}
/* what there is to see of the verse just now */
function tell(state, step){ return X.o.on({ state: state, step: !!step, plain: X.way >= 100, ref: ref(), words: X.tokens.map(function(w, i){ var g = X.way >= 100 ? 0 : X.mask.indexOf(i), all = state === "done" || state === "miss"; return { w: w.raw, f: firstOf(w.raw), k: all || X.way < 100 && (g < 0 || g < X.wi) ? 1 : X.first ? .5 : 0 }; }) }); }
/* what is left of a word: its first letter, in Korean its first syllable, with the quotation mark before it */
function firstOf(w){ var m = /^[^\p{L}\p{N}]*[\p{L}\p{N}]/u.exec(w); return m ? m[0] : Array.from(w)[0]; }
function draw(){
  var many = X.keys.length > 1, ask = X.way < 100;
  $(".wv-in").innerHTML = headHTML() + '<div class="wv-line"><span class="wv-ref">' + esc(ref()) + '</span><span class="wv-ver"></span></div>' + (X.free && o_from() ? '<div class="wv-from">' + o_from() + "</div>" : "") +
    (X.steps ? '<div class="wv-dots" role="img" aria-label="' + esc(t("step", { i: X.at + 1, n: X.steps.length })) + '">' + X.steps.map(function(k, i){ return '<i class="' + (i < X.at ? "is-done" : i === X.at ? "is-now" : "") + '"></i>'; }).join("") + "</div>" : "") +
    (many ? '<div class="wv-dots" role="img" aria-label="' + esc(t("of", { i: X.i + 1, n: X.keys.length })) + '">' + X.keys.map(function(k, i){ return '<i class="' + (i < X.i ? "is-done" : i === X.i ? "is-now" : "") + '"></i>'; }).join("") + "</div>" : "") +
    (X.all ? waysHTML() : "") + (ask ? '<div class="wv-verse' + (X.all && !X.o.f ? " is-whole" : "") + '" aria-live="off"></div><p class="wv-say" role="status"></p><div class="wv-bank" role="group" aria-label="' + esc(t("words")) + '">' + chipsHTML() + "</div>"
      : '<form class="wv-form" novalidate><textarea id="wvBox" class="wv-box" rows="5" maxlength="1200" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" aria-label="' + esc(t("box")) + '"></textarea><p class="wv-say" role="status"></p>' + (X.o.know ? '<div class="wv-two"><button type="button" data-wv="forgot">' + esc(t("forgot")) + '</button><button type="submit" class="primary">' + esc(t("check")) + "</button></div>" : '<button type="submit" class="primary wv-go">' + esc(t("check")) + "</button>") + "</form>");
  versionRow(); if (ask) verse();
  if (X.all) say(X.o.f && X.o.f.el.classList.contains("is-tight") ? "" : t(ask ? "allTap" : "type")); else say(X.first ? t("firsts") + (X.room ? " " + t("fine" + X.room) + "." : "") : X.steps && !ask ? t(X.once ? "onceMore" : "byHeart") : ask ? t("tap") + (X.room ? " " + t("fine" + X.room) + "." : "") : t("type"));
  var box = $("#wvBox"); if (box) R().typed(box);
  $(".wv-in").scrollTop = 0; el.classList.remove("is-snug"); fit();
}
/* where the verse comes from, and the other one a tap away (verse-quest.js) */
function begun(){ return X.way < 100 && (X.wi > 0 || X.slips > 0); }
function chipsHTML(){ return X.chips.map(function(c, i){ return '<button type="button" class="wv-chip" data-wv="word" data-i="' + i + '" style="--i:' + i + '">' + esc(bare(c.raw)) + "</button>"; }).join(""); }
function small(){ return !!X.o.f && X.o.f.el.classList.contains("is-tight"); }
function o_from(then){ X.small = small(); X.then = then; return X.o.from && !X.whole ? X.o.from.html(then, X.small) : ""; }
function other(){
  var on = begun(), d = X.o.from.tap(on, X.last), e = $(".wv-from"); sound("tap"); if (!d){ if (e) e.innerHTML = o_from(true); }
  else { X.keys = d.keys; X.p = d.keys[0]; X.last = Object.assign({}, d.last); X.i = 0; X.state = "wait"; X.tr = d.tr || version(); X.text = null; fetchText().then(put); return; } put();
  function put(){ var b = $(".wv-from button"); if (b) try { b.focus({ preventScroll: true }); } catch(x){} }
}
/* the same verse once more, all of it from memory: for whoever wants it to count (right() gave its button) */
function whole(){ X.whole = true; X.way = 100; X.typed = null; X.state = "ask"; sound("tap"); deal(); }
function versionRow(){
  var e = $(".wv-ver"), P = R(); if (!e) return;
  e.innerHTML = X.picking ? '<span class="wv-pick" role="group" aria-label="' + esc(t("verPick")) + '">' + P.VERSIONS.map(function(v){ return '<button type="button" data-wv="ver" data-v="' + v + '" aria-pressed="' + (v === X.tr) + '">' + esc(short(v)) + "</button>"; }).join("") + "</span>"
    : '<button type="button" class="wv-now" data-wv="pick" aria-label="' + esc(t("ver", { n: short(X.tr) })) + '">' + esc(short(X.tr)) + DOWN + "</button>";
}
function short(v){ return v === "korean" ? "개역한글" : v === "niv1984" ? "NIV 1984" : "NIV 2011"; }
function verse(pop){
  var e = $(".wv-verse"), at = X.mask[X.wi];
  e.innerHTML = X.tokens.map(function(w, i){
    var g = X.mask.indexOf(i); if (g < 0) return '<span class="wv-w">' + esc(w.raw) + "</span>";
    if (g < X.wi) return '<span class="wv-w wv-gap is-in' + (pop && g === X.wi - 1 ? " is-new" : "") + '">' + esc(w.raw) + "</span>";
    return '<span class="wv-w wv-gap is-out' + (i === at ? " is-now" : "") + '" data-w="' + esc(w.raw.replace(/./g, "o")) + '" role="img" aria-label="' + esc(t("gap") + (X.first ? ", " + firstOf(w.raw) : "")) + '">' + (X.first ? '<b class="wv-first">' + esc(firstOf(w.raw)) + "</b>" : "") + '<i>' + esc(w.raw) + "</i></span>";
  }).join(" ");
  follow(e, pop);
}
/* The whole verse is in sight wherever there is room for it: set a little closer first, without the second half of the instruction. Is it still too long, whole lines are shown, never half of one,
   and a round arrow says that it goes on. (the first minute's film, 30 Dec 2026: "Amen!" was cut through the middle) */
var fitT = 0; function fit(){ clearTimeout(fitT); fitNow(); requestAnimationFrame(fitNow); fitT = setTimeout(fitNow, 360); /* the window has its size only once it lies there (float.js) */ }
function fitNow(){
  if (!X || !el || el.hidden) return; var e = $(".wv-in > .wv-verse:not(.is-whole, .dr-text, .wv-near), .wv-paper > .wv-verse"), box = $(".wv-in"); if (!e || !e.clientHeight) return;
  var snug = el.classList.contains("is-snug"), was = e.scrollTop, over = function(){ return e.scrollHeight > e.clientHeight + 1 || box.scrollHeight > box.clientHeight + 1; };
  still(); e.style.height = e.style.flex = ""; e.classList.remove("is-long", "is-more"); if (over() && !snug){ el.classList.add("is-snug"); if (X.state === "ask" && X.way < 100 && !X.slips && !X.steps && !X.all) say(t("tap")); }
  if (lines(e)){ e.scrollTop = was; follow(e); more(e); }
}
/* longer than its room: whole lines only, the arrow in a strip of its own beside them. The great door's chapters too (door-recite.js) */
function lines(e){
  var box = e.closest(".is-afloat .wv-in"), page = e.closest(".wv-paper"), over = function(){ return box && (box.scrollHeight > box.clientHeight + 1 || page && page.scrollHeight > page.clientHeight + 1 /* or its seal lay on the last line */); }; if (e.scrollHeight <= e.clientHeight + 1 && !over()) return false; var full = e.offsetHeight; e.classList.add("is-long"); var S = getComputedStyle(e), h = parseFloat(S.lineHeight), rim = parseFloat(S.borderTopWidth) + parseFloat(S.borderBottomWidth), n = Math.max(2, Math.floor((full - rim + .5) / h)); e.style.flex = "none"; e.style.height = n * h + rim + "px"; e._line = h; while (n > 2 && over()) e.style.height = --n * h + rim + "px"; /* its least height was more than the window had left */
  if (!e._on){ e._on = true; e.addEventListener("scroll", function(){ more(e); }, { passive: true }); } return true;
}
/* From the first word to the last the window keeps its height, so the verse in it stands still (the owner, 2 Jan 2027: "Do it like Stamp the Word"). A gap is as wide as its word already; what
   still moved the verse was what lies under it: the line of help that runs over two lines at times, and the rows of words as longer ones take the places of short ones. Both get the room they will need at most */
function still(){
  var p = $(".wv-say"), b = $(".wv-bank"); if (!b || !p || X.state !== "ask" || X.way >= 100) return;
  tallest(p, X.all ? ["", t("allTap"), t("notNext")] : Array.apply(null, Array(X.room || 0)).map(function(x, i){ return t("fine" + i) + "."; }));
  var snug = el.classList.contains("is-snug"); if (b._key === X && b._w === b.clientWidth && b._snug === snug) return; b._key = X; b._w = b.clientWidth; b._snug = snug; b.style.minHeight = ""; var high = X.o.f ? rows(b, X.chips, X.tokens, X.mask, X.wi, X.next) : b.offsetHeight, one = b.firstChild ? b.firstChild.offsetHeight : 0;
  if (X.o.f && small() && !X.wi && X.next > 3 && X.chips.length > 3 && X.next <= X.mask.length && high > one * 2.6){ X.next--; X.chips = tiles(X.tokens, X.mask.slice(0, X.next)); b.innerHTML = chipsHTML(); b._key = null; return still(); }      // small phones: a word less at a time rather than a third row, or the verse had two lines left
  b.style.minHeight = high + "px";
}
/* the room a line needs at most: with what it says now, or with one of these */
function tallest(p, says){ var now = p.innerHTML, high; p.style.minHeight = ""; high = p.offsetHeight; says.forEach(function(s){ p.textContent = s; high = Math.max(high, p.offsetHeight); }); p.innerHTML = now; p.style.minHeight = high + "px"; }
/* and the rows of words: each word still to come is put where it will lie (tapped), the same round played without being seen. The great door asks for it too (door-recite.js) */
function rows(b, chips, tokens, mask, i, next){
  var C = [].slice.call(b.children), says = C.map(function(c){ return c.textContent; }), N = chips.map(function(c){ return c.norm; }), high = b.offsetHeight;
  for (; i < mask.length && next < mask.length; i++){ var n = N.indexOf(tokens[mask[i]].norm); if (n < 0) break; var w = tokens[mask[next++]]; N[n] = w.norm; C[n].textContent = bare(w.raw); high = Math.max(high, b.offsetHeight); }
  C.forEach(function(c, j){ c.textContent = says[j]; }); return high;
}
function more(e){ if (e._line) e.classList.toggle("is-more", e.classList.contains("is-long") && e.scrollTop + e.clientHeight < e.scrollHeight - e._line * .5); }
/* A verse longer than its window stays where it is as long as the next gap is in sight with the line after it; then it goes on softly by as many lines as it can, with the line before the gap still there.
   (It went on by a line at nearly every word, which looked as if a word had pushed the others down.) glide: after a tap; at the start it simply lies there */
function follow(e, glide){
  var now = e.querySelector(".is-now"); if (!now || e.scrollHeight <= e.clientHeight + 1) return; var h = e._line, most = e.scrollHeight - e.clientHeight, y, from = e._to != null && glide ? e._to : e.scrollTop; if (!h){ e.scrollTop = Math.max(0, now.offsetTop - e.clientHeight / 2 + now.offsetHeight / 2); return more(e); }
  var n = Math.round(e.clientHeight / h), at = Math.round(now.offsetTop / h), tall = Math.max(1, Math.round(now.offsetHeight / h)), first = Math.round(from / h), last = at + tall - 1;
  if (at >= first && (last <= first + n - (n > 2 ? 2 : 1) || from >= most - 1)) y = from; else y = Math.min(most, Math.max(0, at - (n > 2 ? 1 : 0)) * h);
  e._to = y; if (Math.abs(y - e.scrollTop) > 1){ if (glide && e.scrollTo && !matchMedia("(prefers-reduced-motion:reduce)").matches) soft(e, y); else e.scrollTop = y; } more(e);
}
/* softly there; a slow device that is still on its way after a moment is simply there */
function soft(e, y){ e.scrollTo({ top: y, behavior: "smooth" }); clearTimeout(e._soon); e._soon = setTimeout(function(){ if (e._to === y && Math.abs(e.scrollTop - y) > 1) e.scrollTo({ top: y, behavior: "instant" }); }, 420); }
function anew(){ if (X && el && !el.hidden){ var b = $(".wv-bank"); if (b) b._key = null; var s = $(".wv-from"); if (s && X.small !== small()) s.innerHTML = o_from(X.then); el.classList.remove("is-snug"); fit(); } } addEventListener("resize", anew); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", anew); /* letters that arrive late are wider or narrower than those that stood in for them */
/* on a small phone the line on where the verse comes from and the line of help are one, or the verse had two lines left: it says what to know as soon as there is something (a slip) */
function say(text, bad){
  var e = $(".wv-say"), f = X && X.small && X.way < 100 && $(".wv-from span"); if (!e) return; e.textContent = text; e.classList.toggle("is-bad", !!bad);
  if (f && (X.slips || bad)){ f.setAttribute("role", "status"); f.textContent = text.replace(/\.$/, ""); }
}

function press(a, b){
  if (a === "x" || a === "later") return close();
  if (a === "pick"){ X.picking = true; versionRow(); var on = $('.wv-pick [aria-pressed="true"]'); if (on) on.focus({ preventScroll: true }); return; }
  if (a === "ver") return pickVersion(b.getAttribute("data-v"));
  if (a === "word") return tapped(b);
  if (a === "from") return X.state === "ask" ? other() : null;
  if (a === "whole") return whole();
  if (a === "forgot") return forgot();
  if (a === "again" || a === "know") return a === "know" && sound("tap"), deal();
  if (a === "read"){ sound("tap"); return read(); }
  if (a === "way"){ var v = b.getAttribute("data-v"), w = v === "tap" ? TAP : 100; if (w === X.way) return; try { localStorage.setItem(WAY_KEY, v); } catch(e){} X.way = w; sound("tap"); return deal(); }
  if (a === "good") return close();
}
/* Another version: the same verse, its words hidden anew, so the other text can't be read off. It stays picked for every merchant and
   changes nothing outside the world. */
function pickVersion(v){
  X.picking = false; if (v === X.tr || R().VERSIONS.indexOf(v) < 0){ versionRow(); var n = $(".wv-now"); if (n) n.focus(); return; }
  X.tr = v; sound("tap"); if (!(X.free && X.o.from && X.o.from.ver(v))) TPShells.wear(function(h){ world(h).tr = v; }); fetchText().then(function(){ var n = $(".wv-now"); if (n) try { n.focus({ preventScroll: true }); } catch(e){} });
}
function tapped(b){
  if (!X || X.state !== "ask" || b.classList.contains("is-spent") || X.rest > Date.now() || Date.now() - (b._from || 0) < 300) return;      // a second tap of the same finger doesn't take the word that has just come
  var c = X.chips[+b.getAttribute("data-i")], want = X.tokens[X.mask[X.wi]];
  if (c.norm === want.norm){
    X.wi++; X.wrongs = 0; if (X.all) say(""); sound("stamp"); verse(true); if (X.o.on) tell("ask");
    if (X.o.f && X.next < X.mask.length){ var w = X.tokens[X.mask[X.next++]], n = +b.getAttribute("data-i"); X.chips[n] = { raw: w.raw, norm: w.norm }; b.textContent = bare(w.raw); b.classList.remove("is-fresh", "is-wrong"); void b.offsetWidth; b.classList.add("is-fresh"); b._from = Date.now(); if (X.wi < X.mask.length) return; }
    b.classList.add("is-spent"); b.setAttribute("aria-hidden", "true"); b.tabIndex = -1;
    if (document.activeElement === b){ var nx = $(".wv-chip:not(.is-spent)"); if (nx) nx.focus({ preventScroll: true }); }
    if (X.wi >= X.mask.length) right(); return;
  }
  if (X.all){ // as in Stamp: the words rest a moment, longer with every wrong one in a row
    var ms = PAUSE[Math.min(X.wrongs++, 3)], it = X, bank = $(".wv-bank"); X.rest = Date.now() + ms; sound("stampBad"); b.classList.remove("is-wrong"); void b.offsetWidth; b.classList.add("is-wrong"); bank.classList.add("is-resting"); say(t("notNext"));
    setTimeout(function(){ b.classList.remove("is-wrong"); if (X === it && bank.isConnected){ bank.classList.remove("is-resting"); say(t("allTap")); } }, ms); return;
  }
  X.slips++; if (X.missed.indexOf(X.mask[X.wi]) < 0) X.missed.push(X.mask[X.wi]);
  sound("stampBad"); b.classList.remove("is-wrong"); void b.offsetWidth; b.classList.add("is-wrong"); setTimeout(function(){ b.classList.remove("is-wrong"); }, 500);
  if (X.slips > X.room){ X.state = "miss"; var me = X; setTimeout(function(){ if (X === me && me.state === "miss") miss(); }, 420); } else say(t("fine" + (X.room - X.slips)) + ".");
}
function checkTyped(){
  if (!X || X.state !== "ask" || X.way < 100) return;
  var box = $("#wvBox"), said = box.value, me = X, k = key(); if (!said.trim()){ say(t("empty"), true); box.focus(); return; }
  var judge = function(){ var parts = root.__TRANS_PARTS || {}, texts = {}; R().VERSIONS.forEach(function(v){ if (parts[v]) texts[v] = R().verseText(parts[v], k); }); return R().judge(said, texts, me.tr); };
  var fine = function(){ return j.ok || j.look && !me.all && !me.o.learn; }, nearly = function(){ me.state = "ask"; near(j); };
  var j = judge(); if (fine()) return right(j.tr, j); if (j.look) return nearly();
  // right in one of the other versions? Only now are they fetched
  me.state = "wait"; Promise.all(R().VERSIONS.map(function(v){ return R().loadText(v).catch(function(){}); })).then(function(){ if (X !== me) return; me.state = "ask"; j = judge(); if (fine()) right(j.tr, j); else if (j.look) nearly(); else { me.grade = j; if (me.o.judged) me.o.judged(j); miss(); } });
}
/* not remembering is no mistake: no buzz and no red, the verse as it is */
function forgot(){ var P = R(), target = P.tokenise(P.verseText(X.text, key())); X.gaveUp = true; X.grade = { target: target, grade: { marks: target.map(function(){ return { status: "correct" }; }) } }; if (X.o.judged) X.o.judged(null); miss(); }
/* nearly: what was written stays, the words that were off are shown over it, and one puts just those right */
function near(j){
  var n = (j.look || []).length, e = $(".wv-near"), box = $("#wvBox"); sound("flick"); X.near = j;
  if (!e){ e = document.createElement("div"); e.className = "wv-verse is-read wv-near"; e.tabIndex = 0; box.parentNode.insertBefore(e, box); } e.innerHTML = R().marksHTML(j.target, j.grade); say(n === 1 ? t("near1") : n ? t("nearN", { n: n }) : t("nearS")); box.focus({ preventScroll: true }); $(".wv-in").scrollTop = 0;
}
function miss(){
  X.state = "miss"; sound("flick"); if (X.o.on) tell("miss");
  var words = X.way < 100 ? X.tokens.map(function(w, i){ var g = X.mask.indexOf(i) >= 0; return '<span class="wv-w' + (X.missed.indexOf(i) >= 0 ? " is-lost" : g ? " is-in" : "") + '">' + esc(w.raw) + "</span>"; }).join(" ") : R().marksHTML(X.grade.target, X.grade.grade);
  $(".wv-in").innerHTML = headHTML() + '<div class="wv-line"><span class="wv-ref">' + esc(ref()) + "</span></div><h3>" + esc(t("missT")) + '</h3><div class="wv-verse is-read" tabindex="0">' + words + '</div><p class="wv-say" role="status">' + esc(X.free && X.o.after && !X.whole ? X.o.after() : t(X.way < 100 ? "missTap" : "missType")) +
    '</p>' + (X.free && X.o.tries === false && !X.whole ? '<button type="button" class="primary wv-go" data-wv="good">' + esc(X.o.go ? X.o.go() : t("good")) + "</button>" : '<div class="wv-two"><button type="button" data-wv="later">' + esc(t("later")) + '</button><button type="button" class="primary" data-wv="again">' + esc(t("again")) + "</button></div>");
  el.classList.remove("is-snug"); fit(); var g = $('[data-wv="again"], [data-wv="good"]'); if (g) g.focus({ preventScroll: true });
}
function right(tr, j){
  if (X.steps && X.at < X.steps.length - 1 || X.steps && X.near){ var L = X; X.state = "right"; if (X.near) X.once = true; else X.at++; sound("correct"); setTimeout(function(){ if (X === L) deal(); }, calm() ? 250 : 650); return; }
  if (j && X.o.judged) X.o.judged(j);
  X.state = "right"; if (X.way >= 100 && !X.near) (X.typed = X.typed || {})[key()] = tr || X.tr;
  if (X.i < X.keys.length - 1){ var me = X; sound("correct"); setTimeout(function(){ if (X === me){ X.i++; deal(); } }, calm() ? 250 : 650); return; }
  /* a whole answer, whoever asked: the noticeboard counts them (jobs.js) */ document.dispatchEvent(new CustomEvent("tp-said", { detail: { keys: X.keys.slice() } }));
  if (X.free){ var it = X; it.given = true; if (it.typed && typeof RRG !== "undefined" && RRG.versesLearned) RRG.versesLearned(Object.keys(it.typed), it.typed[it.keys[0]]);
    Promise.all([Promise.resolve().then(function(){ return it.whole ? it.o.typed ? it.o.typed(it.typed[it.keys[0]]) : "" : it.o.right ? it.o.right(it.tr) : ""; }).catch(function(){ return ""; }), new Promise(function(ok){ setTimeout(ok, calm() ? 0 : 350); })]).then(function(r){ if (X === it) sealed(r[0] || ""); }); return; }
  var o = X.o, e = { place: o.place, p: X.p, who: o.who || "" }; X.given = true; if (o.right) o.right(); due(without(e.place).concat(e));
  handing = true; hand(e).then(function(r){ handing = false; if (r){ due(without(e.place)); if (root.TPLook) TPLook.sync(); } else if (X && X.o === o) say(t("waits")); }, function(){ handing = false; });
  if (X.typed && typeof RRG !== "undefined" && RRG.versesLearned) RRG.versesLearned(Object.keys(X.typed), X.typed[X.keys[0]]);
  /* in the world it is celebrated out there (win.js): this window goes, and comes back only where that can't be shown */
  var self = X; setTimeout(function(){ if (X !== self) return; var ref = RRG.refText("Revelation " + self.p), full = self.full; if (o.epic && o.epic({ place: o.place, p: self.p, ref: ref, full: full, name: o.name }, function(){ if (X === self) close(); })) return; sealed(); }, calm() ? 0 : 350);
}
/* the account as it will be once everything that waits on this device has arrived */
function ahead(){ var h = house(), w = h.world || {}, p = Object.assign({}, w.pages); due().forEach(function(e){ if (!p[e.place]) p[e.place] = 1; }); return { world: { pages: p, rv: rvBoth(h).rv } }; }
function pagesNow(){ return pagesOf(ahead()); }
function sealed(brings){
  var o = X.o, n = pagesNow().length; X.state = "done"; sound("seal"); if (o.on) tell("done"); var won = X.free && o.f ? X.typed || X.whole ? 2 : 1 : 0;
  $(".wv-in").innerHTML = headHTML() + '<div class="wv-line"><span class="wv-ref">' + esc(RRG.refText("Revelation " + X.p)) + '</span></div><div class="wv-paper"><div class="wv-verse is-read" tabindex="0">' + X.keys.map(function(k){ return '<span class="wv-w">' + esc(R().verseText(X.text, k)) + "</span>"; }).join(" ") + '</div><b class="wv-seal" aria-hidden="true">' + esc(t("sealed")) + "</b></div>" + (X.free ? brings || "" : '<div class="wv-got"><span class="wv-page" aria-hidden="true"><b>' + (ROAD.indexOf(o.place) + 1) + '</b></span><p role="status">' + esc(X.full ? t("gotOnly", { n: o.name || t("page0") }) : n >= ROAD.length ? t("gotAll") : t("gotPage", { n: n })) + "</p></div>") +
    (o.name ? '<div class="wv-got">' + (o.pic ? '<img src="' + esc(o.pic) + '" alt="">' : "") + "<p>" + esc(t("gotPiece", { n: o.name })) + "</p></div>" : "") + '<p class="wv-say" role="status">' + esc(X.typed && !X.o.learn && !X.o.know ? t("keeps") : "") + '</p><button type="button" class="primary wv-go" data-wv="good">' + esc(t("good")) + "</button>";
  el.classList.remove("is-snug"); fit(); var g = $('[data-wv="good"]'); if (g) g.focus({ preventScroll: true });
  /* light and a cheer where one stands (win.js), once the window stands: a cheer may end what one was doing, and the window with it */ if (won) document.dispatchEvent(new CustomEvent("tp-win", { detail: { much: won } }));
}
document.addEventListener("tp-lang-change", function(){ if (!X || !X.text) return; if (X.state === "read") read(); else if (X.state === "ask" && !($("#wvBox") || {}).value) draw(); });
var taken = {}, again = 0; if (root.TPShells) TPShells.onChange(function(){ handAll(); fillIn(); if (Date.now() - again > 4000){ again = Date.now(); metIn(); rvIn(); } });
root.addEventListener("online", function(){ setTimeout(function(){ handAll(); metIn(); rvIn(); fillIn(); }, 1500); }); setTimeout(fillIn, 1200);
/* One testing account holds all thirteen pages (the owner, 2 Jan 2027: "let that account have all 13 pages already"). Signed in to it, the book is filled the first time the world is open, in the account
   itself, so Stamp's hall lets it in like anybody with 13. Only at these addresses, each until its moment (the one that opens to everybody: until it does, 3 January 2027, noon in Sydney). The mark is made
   of the account's id, so a new name changes nothing, and nobody can read from it who that is. Nothing else comes along: no piece from a merchant or the hall, and the noticeboard's shells for 13 pages
   count as paid. Pages it has stay as they are. */
var FULL = ["1age3gb-l00qvc"], FULL_AT = { "testinzon.github.io": Infinity, "testin13.pages.dev": Infinity, "only13.pages.dev": Date.UTC(2027, 0, 3, 1, 0) }, filling = false;
function markOf(s){ var a = 0xdeadbeef ^ s.length, b = 0x41c6ce57 ^ s.length, i, c; for (i = 0; i < s.length; i++){ c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (b >>> 0).toString(36) + "-" + (a >>> 0).toString(36); }
function filled(h, now){ if (ROAD.every(function(p){ return hasIt(h, p); })) return false; var w = world(h), j = h.jobs = h.jobs || {}; w.pages = w.pages || {}; ROAD.forEach(function(p){ if (!w.pages[p]) w.pages[p] = now; if (w.q) delete w.q[p]; }); (j.done = j.done || {}).pages = 1; return true; }
function fillIn(){
  var u = typeof RRG !== "undefined" && RRG.user, t = u && RRG.serverNow && RRG.serverNow() || Date.now(); if (filling || !u || u.isAnonymous || !(t < (FULL_AT[location.hostname] || 0)) || FULL.indexOf(markOf(u.uid)) < 0 || ROAD.every(function(p){ return hasIt(house(), p); })) return;
  filling = true; TPShells.wear(function(h){ filled(h, t); }).then(function(){ setTimeout(function(){ filling = false; }, 4000); });
}
root.TPWorld = { core: CORE, rows: rows, tallest: tallest, lines: lines, more: more, soft: soft, open: open, recite: recite, close: close, shown: function(){ return !!el && !el.hidden; }, has: function(place){ return hasIt(ahead(), place); }, pages: pagesNow, told: function(){ return toldOf(ahead()); }, chapters: rvNow, said: rvSaid, version: function(){ return learnedIn().then(version); }, setVersion: function(v){ return TPShells.wear(function(h){ world(h).tr = v; }); }, meet: meetNow, met: function(){ return metOf(metNow()); }, last: function(){ return lastOf(metNow()); },
  /* which of the twelve are taken, those on their way to the account too */ got: function(){ return Object.assign(gotOf(house()), taken); }, take: function(p){ taken[p] = 1; return Promise.all([handAll(), rvIn()]).then(function(){ return TPShells.wear(function(h){ take(h, p, Date.now()); }); }).catch(function(){ delete taken[p]; }); },
  hall: function(){ return Promise.all([handAll(), rvIn()]).then(function(){ return TPShells.wear(function(h){ hall(h, Date.now()); }); }); } };
})(typeof window !== "undefined" ? window : globalThis);
