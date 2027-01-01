/* my-book.js · "My book" in the bag: the thirteen pages of the road, the twelve blessings, the keepsakes, and what still pays today
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026 (on a call): the 13 pages are the book of Revelation; a merchant gives one for a verse, all of them open Stamp's hall.
     TPMyBook.tile(X)            puts it into the bag (world-screen.js), once there is something in it or a place on the road is open
     TPMyBook.html()             the page itself    TPMyBook.full()  is there anything to show yet?
     TPMyBook.open = ["harvest"]  the places on the road one can reach already (the world sets it); a page of another one says that it opens later
   Everything comes from the account through world-verse.js and shells.js; nothing is kept or asked for here. */
(function(root){
"use strict";
// the names stand in shells.js (KEEPS), with the keepsakes
function name(p){ return ((TPShellsCore.KEEPS || {})[p] || [p, p])[ko() ? 1 : 0]; }
var W = {
  word: ["My book", "나의 책"], pages: ["{n} of 13 pages", "13장 중 {n}장"], first: ["Merchants on the road keep one page each. Or recite Revelation at the great door on the Mountain.", "길에서 만나는 상인이 한 장씩 갖고 있어요. 산 위 큰 문 앞에서 요한계시록을 외워도 받아요."],
  has: ["{p}: this page is yours.", "{p}: 이 장을 받았어요."], told: ["{p}: you recited this page at the great door.", "{p}: 큰 문 앞에서 말씀을 외워 받은 장이에요."], ask: ["{p}: the merchant there keeps this page. Reciting at the great door fills it too.", "{p}: 이 장은 그곳 상인이 갖고 있어요. 큰 문 앞에서 말씀을 외워도 채워져요."], later: ["{p}: this place opens later. Reciting at the great door fills its page too.", "{p}: 이곳은 나중에 열려요. 큰 문 앞에서 말씀을 외워도 이 장이 채워져요."],
  doors: ["All 13 pages open the doors of Stamp’s hall.", "13장을 다 모으면 인쳐라 전당의 문이 열려요."], open: ["All 13 pages! The doors of Stamp’s hall are open.", "13장을 다 모았어요! 인쳐라 전당의 문이 열렸어요."], blessed: ["The twelve blessings are yours.", "열두 가지 복을 받았어요."],
  keeps: ["Keepsakes", "기념품"], ofK: ["{n} of 15", "15개 중 {n}개"], noKeep: ["Each place gives one, the first time you help there.", "곳마다 처음 도와주면 하나씩 받아요."], today: ["Still today", "오늘 남은 것"], fish: ["Catch {n} more fish for shells.", "조개를 주는 물고기가 {n}마리 남았어요."], enough: ["Today’s fish are all caught.", "오늘 물고기는 다 잡았어요."] };
function ko(){ return typeof RRG !== "undefined" && RRG.langPref() === "ko"; } function t(k, m){ return W[k][ko() ? 1 : 0].replace(/\{(\w)\}/g, function(_, x){ return m[x]; }); }
// a page that came from reciting shows the open book, not the merchant one hasn't met yet
var RECITED = '<svg class="mb-told" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.200C10 4.600 7.200 4.200 3.500 4.500v14c3.700-.3 6.500.1 8.500 1.700 2-1.600 4.800-2 8.500-1.700v-14c-3.700-.3-6.500.1-8.500 1.700zM12 6.200v14"/></svg>';
// The last tap: which page somebody asked about
var asked = "";
function state(){
  var C = root.TPWorldCore, S = root.TPShells, own = function(i){ return !!(S && S.owned(i)); }, pages = root.TPWorld ? TPWorld.pages() : [], told = root.TPWorld && TPWorld.told ? TPWorld.told() : [], d = S && S.world ? S.world() : null;
  return { road: C.ROAD, pages: pages, told: told, blessed: C.BLESSINGS.every(function(b){ return own("w-" + b); }), keeps: C.PLACES.filter(function(p){ return own("h-keep" + p); }), fish: d ? Math.max(0, d.most - d.fish) : 0 };
}
function full(s){ s = s || state(); return !!(s.pages.length || s.keeps.length || s.blessed || (TPMyBook.open || []).length); }
function line(s){ var p = asked; return !p ? t(s.pages.length === 13 ? s.blessed ? "blessed" : "open" : s.pages.length ? "doors" : "first") : t((s.told || []).indexOf(p) >= 0 ? "told" : s.pages.indexOf(p) >= 0 ? "has" : (TPMyBook.open || []).indexOf(p) >= 0 ? "ask" : "later", { p: name(p) }); }
function html(s){
  s = s || state(); var e = escapeHTML;
  return '<div class="mb"><p class="mb-n">' + e(t("pages", { n: s.pages.length })) + '</p><div class="mb-book">' + s.road.map(function(p, i){ var got = s.pages.indexOf(p) >= 0; return '<button type="button" data-mb="' + p + '" class="' + (got ? "got" : "") + (asked === p ? " on" : "") + '" aria-pressed="' + (asked === p) + '" aria-label="' + e(name(p)) + '">' + (got && (s.told || []).indexOf(p) >= 0 ? RECITED : got ? '<img src="assets/merchants/' + p + '.webp" alt="" width="96" height="96" decoding="async">' : "<i>" + (i + 1) + "</i>") + "</button>"; }).join("") + "</div>" +
    '<p class="mb-line" role="status">' + e(line(s)) + "</p><h3>" + e(t("keeps")) + "<span>" + e(t("ofK", { n: s.keeps.length })) + "</span></h3>" + (s.keeps.length ? '<div class="mb-keeps" tabindex="0">' + s.keeps.map(function(p){ return '<img src="assets/house/things/keep' + p + '.webp" alt="' + e(name(p)) + '" width="130" height="95" loading="lazy" decoding="async">'; }).join("") + "</div>" : '<p class="mb-small">' + e(t("noKeep")) + "</p>") +
    "<h3>" + e(t("today")) + "</h3><p class=\"mb-small\">" + e(s.fish ? t("fish", { n: s.fish }) : t("enough")) + "</p></div>";
}
/* a tap on one of the thirteen says what it is, wherever the book lies: in the bag, or on 13 Universe's own page (universe.js) */
function listen(){ if (listen.on) return; listen.on = true; document.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-mb]"); if (!b) return; asked = asked === b.dataset.mb ? "" : b.dataset.mb; var box = b.closest(".mb"); box.querySelectorAll("[data-mb]").forEach(function(x){ var on = x.dataset.mb === asked; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); box.querySelector(".mb-line").textContent = line(state()); }); }
function tile(X){
  if (!full()) return false; X.tile({ id: "book", icon: "<path d='M12 6.2C10 4.6 7.200 4.200 3.500 4.500v14c3.700-.3 6.500.1 8.500 1.700 2-1.600 4.800-2 8.500-1.700v-14c-3.700-.3-6.500.1-8.500 1.700zM12 6.200v14'/>", word: W.word, key: "KeyJ", at: 5, page: function(){ return html(); } });
  listen();
  return true;
}
root.TPMyBook = { tile: tile, listen: listen, html: html, full: full, state: state, open: [] };
})(typeof window !== "undefined" ? window : globalThis);
