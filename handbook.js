/* handbook.js · the handbook: the rules of everything, one window, the same on every page.
   ─────────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "maybe for rules like these there can be a handbook
   somewhere in the game that is constantly updated depending on the changes?"

   · Anything with data-handbook opens it: data-handbook="stamp" at that part,
     an empty one at the page's own part. #handbook=stamp in an address does too.
   · It lies on top of the page and changes nothing under it: a lobby goes on,
     and when the room moves on (a match starts) it makes way by itself.
   · What it says: handbook-book.js, with the numbers of handbook-numbers.js.
     Both are fetched the first time somebody opens it, not before.
   TPHandbook.open(part, from), .close(), .isOpen() */
window.TPHandbook = (function(){
  "use strict";
  var W = {
    title: ["Handbook", "안내서"], close: ["Close", "닫기"], list: ["Contents", "차례"], next: ["Next: {x}", "다음: {x}"], back: ["Back to contents", "차례로 돌아가기"], play: ["Go to {x}", "{x} 하러 가기"], see: ["Go to {x}", "{x} 보러 가기"],
    wait: ["Opening…", "여는 중이에요…"], fail: ["The handbook couldn't be loaded. Check your connection.", "안내서를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."], again: ["Try again", "다시 시도"]
  };
  var MINE = { "origin.html": "origin", "where.html": "where", "stamp.html": "stamp", "fast-victorious.html": "fv", "impostor.html": "impostor", "review.html": "review", "house.html": "shells", "profile.html": "badges", "friends.html": "together", "add.html": "together" };
  var VER = ((document.currentScript || {}).src || "").split("?")[1] || "", ROOT = ((document.currentScript || {}).src || "").replace(/[^\/]*$/, "");
  var sheet = null, st = null, kept = null, at = {}, tick = 0;
  function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
  function t(k, x){ return W[k][ko() ? 1 : 0].replace("{x}", x || ""); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function q(s){ return sheet.querySelector(s); }
  function page(){ return location.pathname.split("/").pop() || "index.html"; }
  function wide(){ return matchMedia("(min-width:760px)").matches; }
  function room(){
    try {
      if (typeof mpState !== "undefined" && mpState.active && mpState.room) return mpState.room.status || "room";
      if (typeof impState !== "undefined" && impState.code && impState.room) return impState.room.status || "room";
    } catch(e){}
    return "";
  }
  var book = null;
  function load(){
    if (window.TPBook && window.TPNumbers && window.TPTry) return Promise.resolve();
    return book || (book = Promise.all(["handbook-numbers.js", "handbook-try.js", "handbook-book.js"].map(function(f){
      return new Promise(function(yes, no){ var s = document.createElement("script"); s.src = ROOT + f + (VER ? "?" + VER : ""); s.onload = yes; s.onerror = function(){ s.remove(); no(); }; document.head.appendChild(s); });
    })).catch(function(e){ book = null; throw e || new Error("handbook"); }));
  }
  function build(){
    if (sheet) return;
    sheet = document.createElement("div"); sheet.className = "hb-sheet"; sheet.id = "handbookSheet"; sheet.hidden = true;
    sheet.innerHTML = '<div class="hb-card" role="dialog" aria-modal="true" aria-labelledby="hbTitle"><header class="hb-head"><button type="button" class="hb-back" aria-label="' + esc(t("back")) + '"><span class="tp-ic tp-ic-left" aria-hidden="true"></span></button><h2 id="hbTitle" tabindex="-1"></h2>' +
      '<button type="button" class="hb-x" aria-label="' + esc(t("close")) + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button></header><div class="hb-body"><nav class="hb-nav"></nav><div class="hb-page" tabindex="-1"></div></div></div>';
    document.body.appendChild(sheet);
    sheet.addEventListener("click", function(ev){
      var b = ev.target.closest("button"), p = b && b.getAttribute("data-hb-part");
      if (ev.target === sheet || b && b.classList.contains("hb-x")) close();
      else if (b && b.classList.contains("hb-back")) go("");
      else if (b && b.classList.contains("hb-again")) fetchIt();
      else if (p) go(p, true);
      else if (b && b.closest(".tp-seg")) side(b);
    });
    sheet.addEventListener("keydown", function(ev){
      ev.stopPropagation();   // a game under it hears no key
      if (ev.key === "Escape"){ ev.preventDefault(); close(); return; }
      if (ev.key !== "Tab") return;
      var f = Array.prototype.filter.call(sheet.querySelectorAll("button, a[href]"), function(b){ return b.getClientRects().length && !b.disabled && !b.closest("[inert]"); }), i = f.indexOf(document.activeElement);
      if (ev.shiftKey ? i <= 0 : i === f.length - 1){ ev.preventDefault(); f[ev.shiftKey ? f.length - 1 : 0].focus(); }
    });
    var hold = function(ev){ var c = ev.target.closest && ev.target.closest(".hb-page, .hb-nav"); if (!c || c.scrollHeight <= c.clientHeight + 1) ev.preventDefault(); };
    sheet.addEventListener("wheel", hold, { passive: false }); sheet.addEventListener("touchmove", function(ev){ if (ev.cancelable) hold(ev); }, { passive: false });
    addEventListener("resize", function(){ if (st && window.TPBook && wide() && !st.part) go("start"); });
  }
  function keep(){ if (st && st.part && st.drawn === st.part) at[st.part] = q(".hb-page").scrollTop; }
  // which part is on show; "" is the contents, which only a narrow window shows alone
  function go(id, fresh){
    if (!st) return; keep(); if (!id && wide()) id = "start";
    st.part = id ? TPBook.part(id).id : ""; if (fresh) at[st.part] = 0; draw();
    if (fresh || !id) (wide() || !st.part ? q('.hb-nav [data-hb-part="' + (st.part || st.last || "start") + '"]') : q("#hbTitle")).focus({ preventScroll: !!st.part });
    if (st.part) st.last = st.part;
  }
  function draw(){
    var k = ko(), list = TPBook.list(k), i = list.map(function(p){ return p.id; }).indexOf(st.part), pg = q(".hb-page"), next = list[i + 1], p = i >= 0 && TPBook.part(st.part);
    sheet.classList.remove("is-waiting"); sheet.classList.toggle("on-part", i >= 0);
    q("#hbTitle").innerHTML = '<span class="hb-t1">' + esc(t("title")) + "</span>" + (i >= 0 ? '<span class="hb-t2">' + list[i].name + "</span>" : "");
    q(".hb-x").setAttribute("aria-label", t("close")); q(".hb-back").setAttribute("aria-label", t("back")); q(".hb-nav").setAttribute("aria-label", t("list"));
    q(".hb-nav").innerHTML = list.map(function(x){ return '<button type="button" data-hb-part="' + x.id + '"' + (x.id === st.part ? ' aria-current="true"' : "") + ">" + x.icon + '<span class="hb-go-on tp-ic tp-ic-right" aria-hidden="true"></span><span class="hb-name">' + x.name + "</span></button>"; }).join("");
    if (i < 0){ pg.innerHTML = ""; st.drawn = ""; return; }
    // a way there, but never out of a room or a game that is going on
    var there = p.go && p.go !== page() && !room() && !document.body.classList.contains("in-round") ? '<a class="hb-go" href="' + ROOT + p.go + '">' + esc(t(/^(stamp|fv|impostor|origin)$/.test(p.id) ? "play" : "see", "\u0001")).replace("\u0001", TPBook.there(p.id, k)) + "</a>" : "";
    pg.innerHTML = '<article class="hb-part"><h2 class="hb-h">' + list[i].name + "</h2>" + TPBook.html(st.part, k) + '<footer class="hb-foot">' + there + (next ? '<button type="button" class="hb-next" data-hb-part="' + next.id + '"><span class="tp-ic tp-ic-right" aria-hidden="true"></span><span>' + esc(t("next", "\u0001")).replace("\u0001", next.name) + "</span></button>" : "") + "</footer></article>";
    Array.prototype.forEach.call(pg.querySelectorAll("[data-hb-try]"), function(e){ TPTry[e.getAttribute("data-hb-try")](e, k); });   // the example to play
    pg.scrollTop = at[st.part] || 0; st.drawn = st.part;
  }
  // a selector in a part: what stands above it stays where it is, also when the other side is shorter
  function side(b){
    var pg = q(".hb-page"), a = pg.querySelector(".hb-part"), id = b.getAttribute("data-hb-side"), top = pg.scrollTop; a.style.minHeight = a.offsetHeight + "px";
    if (id){
      Array.prototype.forEach.call(b.parentNode.children, function(x){ if (x.tagName === "BUTTON"){ x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", String(x === b)); } });
      Array.prototype.forEach.call(a.querySelectorAll("[data-hb-of]"), function(x){ var on = x.getAttribute("data-hb-of") === id; if (on && x.hidden) x.classList.add("is-new"); x.hidden = !on; });
    }
    requestAnimationFrame(function(){ if (!a.isConnected) return; a.style.minHeight = top + pg.clientHeight - a.offsetTop + pg.offsetTop + "px"; });   // the shells' own lines have changed by now (shells.js)
  }
  function plain(words, again){
    sheet.classList.add("is-waiting"); sheet.classList.remove("on-part"); q("#hbTitle").textContent = t("title"); q(".hb-x").setAttribute("aria-label", t("close")); q(".hb-nav").innerHTML = "";
    q(".hb-page").innerHTML = '<p class="hb-wait" role="status">' + esc(words) + "</p>" + (again ? '<button type="button" class="hb-again">' + esc(t("again")) + "</button>" : "");
  }
  function fetchIt(){
    var mine = st, slow = setTimeout(function(){ if (st === mine) plain(t("wait")); }, 180);
    load().then(function(){ clearTimeout(slow); if (st !== mine) return; if (st.part === null) st.part = wide() ? "start" : ""; st.part = st.part && TPBook.part(st.part).id; st.last = st.part; draw(); if (!sheet.contains(document.activeElement)) q("#hbTitle").focus({ preventScroll: true }); }, function(){ clearTimeout(slow); if (st === mine) plain(t("fail"), true); });
  }
  function open(part, from){
    if (st) return; build();
    // the part that was asked for, the page's own, or where the reader last was
    st = { part: part || MINE[page()] || kept || null, from: from || document.activeElement, room: room(), drawn: "" };
    if (!(window.TPBook && window.TPNumbers && window.TPTry)) plain("");
    fetchIt(); sheet.hidden = false; q("#hbTitle").focus({ preventScroll: true });
    clearInterval(tick); tick = setInterval(function(){ if (st && room() !== st.room) close(); }, 250);
  }
  function close(){
    if (!st) return; keep(); var was = st; st = null; kept = was.part || null; clearInterval(tick); sheet.hidden = true;
    if (/^#handbook/.test(location.hash)) try { history.replaceState(history.state, "", location.pathname + location.search); } catch(e){}
    var f = was.from; f = f && f.id && document.getElementById(f.id) || f;
    if (f && f.closest && f.closest(".sidebar") && (!f.isConnected || !document.body.classList.contains("sb-drawer-open"))) f = document.querySelector(".tb-menu");   // the menu it was opened from is shut again
    if (f && f.isConnected && f.focus) f.focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent("tp-handbook", { detail: { open: false } }));
  }
  document.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest("[data-handbook]"); if (!b) return;
    ev.preventDefault(); open(b.getAttribute("data-handbook"), b);
  });
  document.addEventListener("tp-lang-change", function(){ if (st && window.TPBook && !sheet.classList.contains("is-waiting")){ keep(); draw(); } });
  /* "Tips before a game" in Settings: the account's choice, as the switch in a tip sets it (tips.js) */
  function tips(){ Array.prototype.forEach.call(document.querySelectorAll("[data-tips-on]"), function(c){ c.checked = typeof rrgPrefGet !== "function" || rrgPrefGet("tips", true) !== false; }); }
  if (typeof rrgWatchPref === "function") rrgWatchPref("tips", function(v){ rrgPrefAdopt("tips", v); tips(); });
  document.addEventListener("change", function(ev){ if (ev.target.hasAttribute && ev.target.hasAttribute("data-tips-on")) rrgPrefSet("tips", ev.target.checked); });
  function hash(){ var m = /^#handbook(?:=(\w+))?$/.exec(location.hash); if (m) open(m[1] || ""); }
  addEventListener("hashchange", hash); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function(){ tips(); hash(); }); else { tips(); hash(); }
  return { open: open, close: close, isOpen: function(){ return !!st; } };
})();
