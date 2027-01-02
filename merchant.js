/* merchant.js · the merchants in the world of 13 Pages: one window to buy and to sell
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "You go up to the merchant and you have a chance to buy different goods, right? And within the UI, you can either buy or sell";
   "you can sell fish ... you can also sell existing accessories for half the price you bought them for"; "nothing that can't be reversible through getting more fish".

   · Buy: the village's merchant has everything My house's shop has, at its prices. A merchant on the road has its place's own piece and a few things that suit it (STOCK).
     What a verse brings stands on top, until the page is given: world-verse.js.
   · Sell: all fish in the bag with one tap, and accessories and skin colours bought with shells for half of what was paid. An earned piece is never on the list (halfOf in shells.js).
   · Buying and selling an accessory ask once, with the number on the button, as My house does. All sums, and that nothing pays twice: shells.js. Names: goods.js,
     things.js, world-names.js.

     TPMerchant.open({ place, face, name, pic, tab, done })   face: the merchant's picture, else assets/merchants/<place>.webp · name, pic: the piece its verse brings, else its name from world-verse.js · tab: "sell" opens there · done() once it is closed
     TPMerchant.stand({ V, near, place, at: [x, z, q], v, calm, play, riding, given })   puts the merchant into the world: its body, the blue button, a bubble that asks what one would like, and the
                                     window floating beside it (float.js). Answers { talk, walk, shut, end, made }
     TPMerchant.core.stock(place, avatarId) → [[shelf, [item …]] …]
   Checked by tests/check-v2-selling.js and, in a browser, tests/merchant.mjs. */
(function(root){
"use strict";
//__STOCK_START__
var ROAD = ["harvest", "circuit", "beach", "outback", "camp", "bridge", "city", "study", "train", "lodge", "blossom", "library", "lake"];
// each place's own pieces for shells (WORLD in shells.js), and what else suits it from the shop for the garage
var STOCK = {
  village: ["w-breadbasket", "w-bunting"], mountain: ["w-bigstamp", "w-waxseal"],
  harvest: ["w-pumpkin", "h-barrow", "h-fruit"], circuit: ["w-trophy", "h-cones", "h-flags"], beach: ["w-sandcastle", "h-wave", "h-lifering"], outback: ["w-swag", "h-australia", "h-divinghelmet"],
  camp: ["w-marshmallow", "h-lights", "h-mushrooms"], bridge: ["w-ferry", "h-oars", "h-porthole"], city: ["w-umbrella", "h-popcorn", "h-mirrorball"], study: ["w-magnifier", "h-books", "h-oldclock"],
  train: ["w-funnel", "h-clocks", "h-hardhats"], lodge: ["w-earmuffs", "h-armchair", "h-cloud"], blossom: ["w-branches", "h-plant", "h-flowerpots"], library: ["w-bookworm", "h-star", "h-goldkey"], lake: ["w-cloud", "h-doves", "h-goldfish"]
};
/* What a merchant has for whoever plays as this character: [[shelf, items] …]. The village has it all. On the road two of the character's own eight each, one after the
   other, so that a walk along the road has shown them all. The hall's merchant has the hall's two alone */
function stock(place, id, C){
  C = C || root.TPShellsCore; var own = C.pieces(id).map(function(p){ return "a-" + id + "-" + p; }), i = ROAD.indexOf(place), mine = (STOCK[place] || []).filter(function(x){ return x.charAt(0) !== "w" || C.WORLD[x.slice(2)]; });      // what is still being made isn't offered
  if (place === "village") return [["wear", mine.concat(own)], ["colour", C.SKINS[id].slice(1).map(function(s){ return "s-" + id + "-" + s; }).concat(C.COLS[id].map(function(c){ return "c-" + id + "-" + c; }))], ["ride", Object.keys(C.RIDES).map(function(r){ return "v-" + r; })], ["home", Object.keys(C.THINGS).map(function(k){ return "h-" + k; })]];
  if (i >= 0) mine = mine.filter(function(x){ return x.charAt(0) === "w"; }).concat(own[i * 2 % own.length], own[(i * 2 + 1) % own.length], mine.filter(function(x){ return x.charAt(0) !== "w"; }));
  return mine.length ? [["all", mine.filter(function(x){ return !!x; })]] : [];
}
//__STOCK_END__
var CORE = { STOCK: STOCK, ROAD: ROAD, stock: stock };
root.TPMerchantCore = CORE;
if (typeof document === "undefined") return;

var W = {
  hello:  ["Hello there!", "어서 오세요!"], ask0: ["Hello there! What would you like?", "어서 오세요! 무엇을 도와드릴까요?"], more: ["Anything else?", "더 필요한 게 있으세요?"], hi: ["Say hello", "인사하기"], gift: ["Win this page", "이 장 받기"], who: ["The merchant", "상인"], seller: ["Buy and sell", "사고팔기"], job: ["Help out", "도와주기"], jobH: ["Can I help?", "도와드릴까요?"],
  buy:    ["Buy", "사기"], sell: ["Sell", "팔기"], modes: ["Buy or sell", "사기와 팔기"],
  have:   ["You have {n}", "내 조가비 {n}개"],
  wear:   ["To wear", "꾸미기"], colour: ["Colours", "색"], ride: ["To ride", "탈것"], home: ["For the garage", "차고"], shelves: ["Shelves", "종류"],
  offer:  ["Say a verse, and this page of the book is yours. {n} comes with it.", "말씀을 완성하면 이 장을 드려요. {n}도 함께 받아요."],
  offer0: ["Say a verse, and this page of the book is yours.", "말씀을 완성하면 이 장을 드려요."],
  offerF: ["Your book is full already. Say a verse, and this is yours: {n}.", "책은 이미 다 모았어요. 말씀을 완성하면 이것을 드려요: {n}."],
  verse:  ["Say the verse", "말씀 완성하기"],
  yours:  ["Yours", "내 것"],
  pick:   ["Tap something to see it.", "마음에 드는 것을 눌러 보세요."],
  get:    ["Get it for {n}", "{n}개로 받기"],
  need:   ["You have {a} of {b} shells.", "조가비 {b}개 중 {a}개를 모았어요."],
  needF:  ["Fish and quests bring more.", "물고기와 할 일로 더 모을 수 있어요."],
  guest:  ["Sign in to get it", "로그인하고 받기"], guestP: ["Your shells come along when you make an account on this device.", "이 기기에서 계정을 만들면 조가비도 함께 가져가요."],
  ask:    ["Spend {n} shells?", "조가비 {n}개를 쓸까요?"], left: ["You'll have {n} left.", "{n}개가 남아요."], yes: ["Yes, spend {n}", "네, {n}개 쓰기"], no: ["Not yet", "아직이요"],
  got:    ["It's yours, and you're wearing it!", "이제 내 거예요. 바로 해 봤어요!"], gotR: ["It's yours, and ready to ride!", "이제 내 거예요. 바로 탈 수 있어요!"], gotH: ["It's yours! Put it up in My house.", "이제 내 거예요! 내 집에 놓아 보세요."],
  fail:   ["That didn't go through. Your shells are safe, try again.", "처리하지 못했어요. 조가비는 그대로 있으니 다시 해 보세요."],
  failS:  ["That didn't go through. Nothing was sold, try again.", "처리하지 못했어요. 아무것도 팔리지 않았으니 다시 해 보세요."],
  slow:   ["The connection is slow. One moment…", "연결이 느려요. 잠시만요…"],
  fish:   ["Your fish: {n}", "물고기 {n}마리"], fishGo: ["Sell all for {n}", "모두 {n}개에 팔기"],
  fish0:  ["No fish in your bag yet. Cast a line by the water!", "아직 가방에 물고기가 없어요. 물가에서 낚시해 보세요!"],
  mine:   ["Your accessories and skin colours", "내 소품과 몸 색"], half: ["You get back half of what you paid.", "산 값의 절반을 돌려받아요."],
  mine0:  ["Accessories and skin colours you buy with shells can be sold here.", "조가비로 산 소품과 몸 색을 여기서 팔 수 있어요."],
  keep:   ["What you earned with a verse is never for sale. It stays yours.", "말씀으로 받은 것은 팔지 않아요. 언제나 내 거예요."],
  sellN:  ["Sell {what} for {n}", "{what}, {n}개에 팔기"],
  askS:   ["Sell it for {n} shells?", "조가비 {n}개에 팔까요?"], wornMe: ["You're wearing it, so it comes off.", "지금 하고 있어서 벗게 돼요."], usual: ["{who} goes back to the usual colour.", "{who}의 색이 원래대로 돌아가요."], worn: ["{who} is wearing it, so it comes off.", "{who}에게서 벗겨져요."], back: ["You can always buy it again.", "언제든 다시 살 수 있어요."],
  yesS:   ["Sell for {n}", "{n}개에 팔기"], noS: ["Keep it", "그냥 둘래요"],
  sold:   ["Sold! {n} for you.", "팔았어요! {n}를 받았어요."], soldL: ["Sold! Your shells come as soon as you're back online.", "팔았어요! 다시 연결되면 조가비가 바로 들어와요."], soldT: ["Sold! {n} now, the rest tomorrow.", "팔았어요! 지금 {n}, 나머지는 내일 받아요."]
};
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function t(k, p){ return W[k][ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] !== undefined ? p[x] : m; }); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function sound(n){ try { if (root.TPSfx) TPSfx.play(n); } catch(e){} }
function T(){ return root.TPShells; }
function C(){ return root.TPShellsCore; }
function me(){ var id = (RRG.identity() || rrgCachedIdentity() || {}).avatarId; return C().COLS[id] ? id : "dolphin"; }
function called(id){ var a = avatarById(id); return a ? avatarName(a) : ""; }
function parts(i){ return TPGoods.parts(i); }
// whose accessory it is: nobody's in particular when it fits all ten
function whose(i){ var m = parts(i); return m[1] === "a" || m[1] === "s" ? m[2] : ""; }

/* ── pictures: the character with it on, the vehicle, the thing itself ── */
function withIt(id, p){ var h = JSON.parse(JSON.stringify(T().house() || {})), w = C().dress((h.worn || {})[id] || {}, id, p, ""), l = T().look(id); l.acc = {}; Object.keys(w.acc || {}).forEach(function(q){ l.acc["a-" + id + "-" + q] = w.acc[q]; }); if (w.off) l.off = id; else delete l.off; return l; }
function picture(i){
  var m = parts(i), id = m[1] === "a" ? m[2] : me();
  if (m[1] === "a" || m[1] === "w") return '<img class="round" src="' + esc(avatarSrc({ avatarId: id, look: withIt(id, m[1] === "a" ? m[3] : m[2]) })) + '" alt="" width="76" height="76" loading="lazy">';
  if (m[1] === "s") return '<img class="round" src="' + esc(avatarSrc({ avatarId: m[2], look: Object.assign({}, T().look(m[2]), { skin: i }) })) + '" alt="" width="76" height="76" loading="lazy">';
  if (m[1] === "c") return '<img class="round" src="' + esc(avatarSrc({ avatarId: id, look: Object.assign({}, T().look(id), { col: i, acc: {}, off: "" }) })) + '" alt="" width="76" height="76" loading="lazy">';
  return '<img src="assets/house/' + (m[1] === "v" ? me() + "-" + m[2] + ".webp" : "things/" + m[2] + ".webp?v=4") + '" alt="" width="104" height="76" loading="lazy">';
}

/* ── the window ── */
var el = null, X = null, back = null, slow = 0;
function $(q){ return el && el.querySelector(q); }
function build(){
  if (el) return;
  el = document.createElement("div"); el.id = "merchant"; el.className = "peek-overlay wv mc"; el.hidden = true;
  el.innerHTML = '<div class="peek-card wv-card mc-card" role="dialog" aria-modal="true" aria-labelledby="mcT"><div class="mc-top"></div><div class="mc-in"></div><div class="mc-foot" role="status"></div></div>'; document.body.appendChild(el);
  el.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-mc]"); if (b && !b.disabled && X) press(b.getAttribute("data-mc"), b.getAttribute("data-i")); });
  el.addEventListener("keydown", function(ev){
    if (ev.key === "Escape"){ ev.preventDefault(); ev.stopPropagation(); if (X && X.asking && !X.busy){ X.asking = ""; paint(); } else close(); return; }
    if (ev.key !== "Tab") return;
    var bs = [].filter.call(el.querySelectorAll("button, a"), function(b){ return !b.disabled && b.getClientRects().length; }), i = bs.indexOf(document.activeElement);
    if (bs.length){ ev.preventDefault(); bs[(i + (ev.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); }
  });
  T().onChange(function(){ if (X) paint(); }); document.addEventListener("tp-lang-change", function(){ if (X) paint(); });
}
function open(o){
  if (!T() || !root.TPGoods || !STOCK[(o || {}).place]) return Promise.resolve(false);
  build(); back = document.activeElement; if (root.TPWorld) TPWorld.meet(o.place);
  o = Object.assign({}, o); if (!o.face) o.face = "assets/merchants/" + (o.place === "mountain" ? "lake" : o.place) + ".webp?v=1";
  var g = root.TPWorld && TPWorld.core && TPWorld.core.GIVES[o.place]; if (g && !o.name) o.name = TPGoods.name("w-" + g);
  X = { o: o, tab: o.tab === "sell" ? "sell" : "buy", shelf: "", item: "", asking: "", said: "", busy: "" };
  /* in the world it floats beside the merchant (float.js), who is in the picture themselves; elsewhere it lies on the page */
  var card = el.firstChild; el.hidden = false; el.classList.toggle("is-afloat", !!o.f); ["role", "aria-modal", "aria-labelledby"].forEach(function(k, i){ if (o.f) card.removeAttribute(k); else card.setAttribute(k, ["dialog", "true", "mcT"][i]); });
  if (!o.f) document.documentElement.classList.add("wv-open"); sound("open"); paint(); if (o.f) o.f.show(el, { label: t("seller"), gone: function(){ if (X && X.o === o) close(true); } }); var h = $("#mcT") || $(".mc-modes .active"); if (h) h.focus({ preventScroll: true });
  return Promise.resolve(true);
}
function close(quiet){
  if (!X) return; var o = X.o; X = null; clearTimeout(slow); if (o.f){ sound("close"); if (!quiet && o.f.open && o.f.holds(el)) o.f.leave(); return; } el.hidden = true; document.documentElement.classList.remove("wv-open"); if (!quiet) sound("close");
  if (back && back.isConnected) try { back.focus({ preventScroll: true }); } catch(e){}
  if (o.done && !quiet) o.done();
}
function shells(n){ return '<span class="mc-n">' + T().icon() + "<b>" + esc(T().fmt(n)) + "</b></span>"; }
function page(){ var w = root.TPWorld; return !!(w && w.core && w.core.GIVES[X.o.place] && !w.has(X.o.place)); }
function headHTML(){
  var o = X.o, face = !o.f && o.face ? '<img class="wv-face" src="' + esc(o.face) + '" alt="">' : "", fish = T().bag().n;
  var modes = '<div class="tp-seg wide mc-modes" role="tablist" aria-label="' + esc(t("modes")) + '">' + ["buy", "sell"].map(function(k){ return '<button type="button" role="tab" aria-selected="' + (X.tab === k) + '" class="' + (X.tab === k ? "active" : "") + '" data-mc="tab" data-i="' + k + '">' + esc(t(k)) + (k === "sell" && fish ? '<i class="mc-dot">' + fish + "</i>" : "") + "</button>"; }).join("") + "</div>";
  return '<div class="wv-head">' + face + (o.f ? modes : '<h2 id="mcT" tabindex="-1">' + esc(t("hello")) + "</h2>") + '<span class="mc-have" role="img" aria-label="' + esc(t("have", { n: T().fmt(T().have()) })) + '">' + shells(T().have()) + '</span><button type="button" class="wv-x" data-mc="x" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + "</button></div>" + (o.f ? "" : modes);
}
function buyHTML(){
  var L = stock(X.o.place, me()), o = X.o, h = "", S = L.filter(function(s){ return s[0] === X.shelf; })[0] || L[0];
  if (page()) h += '<div class="mc-offer">' + (o.pic ? '<img src="' + esc(o.pic) + '" alt="" width="64" height="64">' : picture("w-" + TPWorld.core.GIVES[o.place])) + "<p>" + esc(o.name ? t(TPWorld.pages().length >= ROAD.length ? "offerF" : "offer", { n: o.name }) : t("offer0")) + '</p><button type="button" class="primary" data-mc="verse">' + esc(t("verse")) + "</button></div>";
  if (!S) return h;
  X.shelf = S[0];
  if (L.length > 1) h += '<div class="tp-seg wide mc-shelves" role="tablist" aria-label="' + esc(t("shelves")) + '">' + L.map(function(s){ return '<button type="button" role="tab" aria-selected="' + (s === S) + '" class="' + (s === S ? "active" : "") + '" data-mc="shelf" data-i="' + s[0] + '">' + esc(t(s[0])) + "</button>"; }).join("") + "</div>";
  return h + '<div class="mc-shelf">' + S[1].map(function(i){ var mine = T().owned(i); return '<button type="button" class="mc-item' + (X.item === i ? " on" : "") + (mine ? " is-mine" : "") + '" aria-pressed="' + (X.item === i) + '" data-mc="item" data-i="' + i + '">' + picture(i) + "<b>" + esc(TPGoods.name(i)) + "</b><span>" + (mine ? esc(t("yours")) : T().icon() + esc(T().fmt(C().price(i)))) + "</span></button>"; }).join("") + "</div>";
}
function row(q, buttons){ return '<div class="mc-ask"><p>' + q + '</p><div class="mc-two">' + buttons + "</div></div>"; }
function button(act, label, main, i){ return '<button type="button"' + (main ? ' class="primary"' : "") + ' data-mc="' + act + '"' + (i ? ' data-i="' + i + '"' : "") + (X.busy ? " disabled" : "") + ">" + (main ? T().icon() : "") + "<span>" + esc(label) + "</span></button>"; }
function footBuy(){
  var i = X.item, cost = i && C().price(i), have = T().have(), f = T().fmt; if (X.busy === "slow") return "<p>" + esc(t("slow")) + "</p>";
  if (X.said) return '<p class="is-good">' + esc(X.said) + "</p>";
  if (!i) return "<p>" + esc(t("pick")) + "</p>";
  var top = '<p class="mc-what"><b>' + esc(TPGoods.name(i)) + "</b> <span>" + esc(TPGoods.line(i)) + "</span></p>";
  if (T().owned(i)) return top;
  if (have < cost) return top + '<div class="mc-bar"><i style="width:' + Math.round(1000 * have / cost) / 10 + '%"></i></div><p>' + esc(t("need", { a: f(have), b: f(cost) }) + " " + t("needF")) + "</p>";
  if (T().guest()) return top + "<p>" + esc(t("guestP")) + '</p><button type="button" class="primary" data-mc="signin">' + esc(t("guest")) + "</button>";
  if (X.asking === i) return row("<b>" + esc(t("ask", { n: f(cost) })) + "</b> " + esc(t("left", { n: f(have - cost) })), button("no", t("no")) + button("yes", t("yes", { n: f(cost) }), true));
  return top + button("get", t("get", { n: f(cost) }), true);
}
function sorts(b){ var F = (root.TPFish || {}).FISH || ((root.TPFish || {}).core || {}).FISH || {}; return Object.keys(b.sorts).map(function(k){ return F[k] ? F[k][ko() ? "ko" : "en"] + " " + b.sorts[k] : ""; }).filter(function(x){ return !!x; }).join(", "); }
function sellHTML(){
  var b = T().bag(), G = C().goods(T().house(), me()), h = "";
  if (b.n) h += '<div class="mc-fish"><img src="assets/world-fish.webp?v=1" alt="" width="96" height="72"><p><b>' + esc(t("fish", { n: T().fmt(b.n) })) + "</b><small>" + esc(sorts(b)) + "</small></p>" + button("fish", t("fishGo", { n: T().fmt(b.pays) }), true) + "</div>";
  else if (b.on) h += '<div class="mc-fish is-none"><p>' + esc(t("fish0")) + "</p></div>";
  h += "<h3>" + esc(t("mine")) + '</h3><p class="mc-note">' + esc(t(G.length ? "half" : "mine0")) + "</p>";
  if (G.length) h += '<ul class="mc-goods">' + G.map(function(e){ var i = e[0], w = whose(i), n = TPGoods.name(i), f = T().fmt(e[1]);
    return '<li class="' + (X.asking === i ? "is-asking" : "") + '">' + picture(i) + "<p><b>" + esc(n) + "</b>" + (w && w !== me() ? "<small>" + esc(called(w)) + "</small>" : "") + "</p>" + (X.asking === i ? "" : '<button type="button" data-mc="sell" data-i="' + i + '" aria-label="' + esc(t("sellN", { what: n, n: f })) + '"' + (X.busy ? " disabled" : "") + ">" + T().icon() + f + "</button>") +
      (X.asking === i ? row("<b>" + esc(t("askS", { n: f })) + "</b> " + esc([off(i), t("back")].filter(function(x){ return !!x; }).join(" ")), button("no", t("noS")) + button("sold", t("yesS", { n: f }), true, i)) : "") + "</li>"; }).join("") + "</ul>";
  return h + '<p class="mc-note mc-keep">' + esc(t("keep")) + "</p>";
}
// what happens to whoever wears it
function off(i){ var l = C().wearers(T().house(), i); return !l.length ? "" : /^s-/.test(i) ? t("usual", { who: called(l[0]) }) : l.indexOf(me()) >= 0 ? t("wornMe") : t("worn", { who: l.map(called).join(", ") }); }
function footSell(){ return X.busy === "slow" ? "<p>" + esc(t("slow")) + "</p>" : X.said ? '<p class="is-good">' + esc(X.said) + "</p>" : ""; }
function put(q, html){ var e = $(q); if (e._is !== html){ e.innerHTML = html; e._is = html; return true; } }
function paint(){
  if (!X) return; var f = document.activeElement, was = el.contains(f) && f.getAttribute ? [f.getAttribute("data-mc"), f.getAttribute("data-i"), f.id] : null, body = $(".mc-in"), y = body.scrollTop;
  put(".mc-top", headHTML()); put(".mc-in", X.tab === "buy" ? buyHTML() : sellHTML()); put(".mc-foot", X.tab === "buy" ? footBuy() : footSell()); body.scrollTop = X.top ? 0 : y; X.top = false;
  $(".mc-foot").hidden = !$(".mc-foot").innerHTML;
  // whoever goes by the keyboard stays where they were, or comes to the question that has opened
  if (!el.contains(document.activeElement) || document.activeElement === document.body){
    was = was || [];
    var to = X.asking && !X.busy ? $('[data-mc="no"]') : was[2] ? $("#" + was[2]) : [].filter.call(el.querySelectorAll('[data-mc="' + was[0] + '"]'), function(b){ return (b.getAttribute("data-i") || null) === was[1]; })[0] || (X.item && X.tab === "buy" ? $(".mc-item.on") : null) || $(".mc-modes .active");
    if (!to || to.disabled) to = $(".mc-modes .active"); to.focus({ preventScroll: true });
  }
  if (X.o.f) X.o.f.hold(!!(X.asking || X.busy));
  var ask = X.asking && $(".mc-goods .is-asking"); if (ask) ask.scrollIntoView({ block: "nearest" });
}
// one thing at a time; a line that takes long says so, and what is on its way still counts when it arrives
function during(p, then){
  var me_ = X; X.busy = "on"; X.said = ""; paint(); clearTimeout(slow); slow = setTimeout(function(){ if (X === me_ && X.busy){ X.busy = "slow"; paint(); } }, 3500);
  return p.then(function(r){ return r; }, function(){ return null; }).then(function(r){ clearTimeout(slow); if (X !== me_) return; X.busy = X.asking = ""; then(r); paint(); });
}
function wearIt(i){
  var m = parts(i), id = me();
  return function(h){
    if (m[1] === "v"){ h.ride = m[2]; return; } if (m[1] === "h") return;
    h.worn = h.worn || {}; h.worn[id] = m[1] === "s" ? C().recolour(h.worn[id], id, m[3]) : m[1] === "c" ? C().dress(h.worn[id], id, "own", m[3]) : C().dress(h.worn[id], id, m[1] === "a" ? m[3] : m[2], "");
  };
}
function press(a, i){
  if (a === "x") return close();
  if (X.busy) return;
  if (a === "tab" || a === "shelf"){ if (X[a] === i) return; X[a] = i; X.asking = X.said = X.item = ""; X.top = true; sound("toggleOn"); }
  else if (a === "item"){ X.item = X.item === i ? "" : i; X.asking = X.said = ""; sound("tap"); }
  else if (a === "verse"){ var o = X.o; if (!o.f) close(true); return void TPWorld.open({ place: o.place, face: o.face, name: o.name, pic: o.pic, f: o.f, who: me(), epic: o.epic, right: o.right, done: function(){ if (!o.f) open(o); if (o.given) o.given(o.place); } }); }
  else if (a === "signin") return RRG.goSignIn();
  else if (a === "get"){ X.asking = X.item; X.said = ""; }
  else if (a === "no") X.asking = "";
  else if (a === "yes"){ var it = X.item; if (X.asking !== it) return; return void during(T().buy(it, wearIt(it)), function(r){
    if (!r && !T().owned(it)){ X.said = t("fail"); return; }      // pressed twice on a slow line: the first press got it
    X.said = t(/^v/.test(it) ? "gotR" : /^h/.test(it) ? "gotH" : "got"); if (r){ sound("shells"); document.dispatchEvent(new CustomEvent("tp-win", { detail: { much: 1 } })); if (root.TPLook) TPLook.sync(); } }); }
  else if (a === "sell"){ X.asking = i; X.said = ""; sound("tap"); }
  else if (a === "sold"){ if (X.asking !== i) return; return void during(T().sellOne(i), function(r){ if (!r && T().owned(i)){ X.said = t("failS"); return; } if (r){ X.said = t("sold", { n: T().amount(r.got) }); sound("shells"); } }); }
  else if (a === "fish"){
    var n = T().bag().pays, late = new Promise(function(ok){ setTimeout(function(){ ok("late"); }, 3500); });
    return void during(Promise.race([T().sell(), late]), function(r){ sound("shells"); X.said = !r || r === "late" ? t(T().bag().n ? "failS" : "soldL") : r.got < n ? t("soldT", { n: T().amount(r.got) }) : t("sold", { n: T().amount(n) }); });
  }
  paint();
}
/* ── in the world ── */
function stand(o){
  var V = o.V, at = o.at, y = V.map.height(at[0], at[1]), M = null, f = null, dead = false, T_ = 0, id = "m-" + o.place, me3 = null;
  /* at the race day circuit, where most stands round one: two on fine levels, as Lyle (lyle.js). From afar the light one, the fine one only for whoever comes near */
  var two = { light: null, fine: null }, coming = false, both_ = o.place === "circuit" && !V.light;
  function bring(k){ if (coming || two[k]) return; coming = true; import("./merchants3d.js" + (o.v || "")).then(function(D){ return D.merchant(o.place, { light: k === "light", calm: o.calm, shadows: !V.light, now: RRG.serverNow() / 1000 }); }).then(function(m){ coming = false;
    if (dead) return m.dispose(); two[k] = m; m.root.visible = false; V.S.add(m.root); V.ground.put(m.root, at[0], y, at[1], at[2]); V.shadow(m.root, { foot: [.8, .75], high: 1.5, tap: id }); if (!M) V.map.block(at[0], at[1], .5); if (!M || k === "fine" && !busy_()) use(m);
  }).catch(function(e){ coming = false; console.warn("merchant", e); }); }
  function busy_(){ return !!(f && f.open) || !!(o.win && o.win() && o.win().busy); }
  function use(m){ if (m === M) return; if (M){ m.root.visible = M.root.visible; M.root.visible = false; } M = m; }
  function level(d){ if (!both_ || busy_()) return; if (d < 18) two.fine ? use(two.fine) : bring("fine"); else if (d > 24) use(two.light); }
  bring(both_ || V.light ? "light" : "fine");
  // whoever is far away is not moved at all, whoever is near looks up
  var step = function(dt){ if (!M) return; T_ += dt; var m = V.G.me, d = m ? Math.hypot(m.x - at[0], m.z - at[1]) : 99, p = null; level(d); M.root.visible = d < (V.spying ? 240 : 80) /* farther off the round ground hides them */; if (d > 45 || d > 18 && T_ < .1) return; if (d < 7){ p = me3 = me3 || M.root.position.clone(); V.ground.show(m.x, m.y + 1.2, m.z, p); } M.look(p); M.update(T_); T_ = 0; };
  V.also.push(step);
  o.near.add({ id: id, at: [at[0], at[1]], r: 2.7, icon: "chat", get word(){ return verse() ? W.gift : jobs() ? W.job : W.hi; }, who: function(){ return t("who"); }, can: function(){ return !(o.riding && o.riding()); }, go: talk });
  function verse(){ var w = root.TPWorld; return !!(w && w.core && w.core.GIVES[o.place] && !w.has(o.place)); }
  function jobs(){ return o.job && o.job(o.place) || null; }
  function shelf(tab){ return function(){ open({ place: o.place, tab: tab, f: f, given: given, epic: epic, right: right }); }; }
  function talk(){
    if (f && f.open) return; if (root.TPWorld) TPWorld.meet(o.place); if (M){ M.talk(true); M.hello(); } var g = V.G.me, q = g && Math.atan2(at[0] - g.x, at[1] - g.z); if (g && Math.abs(Math.atan2(Math.sin(q - g.q), Math.cos(q - g.q))) > .4) V.G.to(g.x, g.z, q);
    f = root.TPFloat({ V: V, host: o.host, at: [at[0], at[1]], high: .92, calm: o.calm, play: function(k){ sound(k); }, label: t("who"), who: t("who"),
      back: function(){ if (X && X.asking && !X.busy){ X.asking = ""; paint(); return true; } return false; },
      done: function(){ if (M){ M.talk(false); } f = null; } });
    /* what they need a hand with comes before the shop (the owner, 2 Jan 2027: "Yes, all merchants"): jobs.js says it and takes it on, the same job as on the noticeboard */
    var J = jobs(), both = { word: t("seller"), go: shelf("buy") }, hands = function(){ return J.say(f, function(many){ return many ? [both] : [{ word: t("buy"), go: shelf("buy") }, { word: t("sell"), go: shelf("sell") }]; }); };
    sound("open"); if (J && !verse() && hands()) return; if (J) return f.say(root.TPPageSign ? TPPageSign.words(o.place, TPWorld.pages().length >= ROAD.length)[ko() ? 1 : 0] : t("ask0"), [{ word: t("verse"), main: true, go: press0 }, { word: t("jobH"), go: hands }, both]);
    f.say(verse() && root.TPPageSign ? TPPageSign.words(o.place, TPWorld.pages().length >= ROAD.length)[ko() ? 1 : 0] : t("ask0"), [verse() ? { word: t("verse"), main: true, go: function(){ press0(); } } : 0, { word: t("buy"), main: !verse(), go: shelf("buy") }, { word: t("sell"), go: shelf("sell") }].filter(function(x){ return !!x; }));
  }
  function press0(){ TPWorld.open({ place: o.place, f: f, name: TPGoods.name("w-" + TPWorld.core.GIVES[o.place]), who: me(), epic: epic, right: right, done: given }); if (o.win && o.win()) o.win().ready(); }
  /* the verse is right: the window goes and the world celebrates (win.js). Its page flies over from where it hung above this merchant */
  function right(){ var w = o.win && o.win(); if (w && w.can) w.hold(true); }      // what comes with the page is not put on before its moment
  function epic(x, shut){ var w = o.win && o.win(), ok = celebrate(w, x, shut); if (!ok && w) w.hold(false); return ok; }
  function celebrate(w, x, shut){ if (!w || !w.can || V.G.me && V.G.me.riding) return false; var from = o.signs && o.signs() && o.signs().spot(o.place); if (!w.page(Object.assign({ piece: TPWorld.core.GIVES[o.place], M: M, at: at, from: from }, x))) return false; if (o.signs && o.signs()) o.signs().hide(o.place, true); shut(); return true; }
  function given(){ if (M && !(o.win && o.win() && o.win().busy)) M.glad(); if (o.given) o.given(o.place); }
  return { talk: talk, id: id, at: at, name: function(){ return t("who"); }, made: function(){ return M; }, walk: function(){ return V.walk(at[0] + Math.sin(at[2]) * 1.7, at[1] + Math.cos(at[2]) * 1.7, at[2] + Math.PI); }, shut: function(){ if (f) f.leave(); }, end: function(){ dead = true; if (f) f.end(); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); o.near.drop(id); ["light", "fine"].forEach(function(k){ if (two[k]) two[k].dispose(); }); M = null; } };
}
root.TPMerchant = { core: CORE, withIt: withIt, stand: stand, open: open, close: close, shown: function(){ return !!X; } };
})(typeof window !== "undefined" ? window : globalThis);
