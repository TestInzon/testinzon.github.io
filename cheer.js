/* cheer.js · encourage friends, several at once, from Home and the friends list
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "13 Pages main you can give encouragement to multiple friend at once to energise them and more points as they study and play as well".
   1. The strip: any element with data-cheer-strip gets it, only while somebody is signed in and has friends. A press opens the window. So does any button with data-cheer="<friend's id>", with that friend ticked.
   2. The window: tick friends, or all of them, pick one of the ready-made lines (the same as in 13 Overworld, shells.js CHEERS), send. Whoever gets it is energised once they see it (bell.js): for a
      day 1 more shell for everything that pays shells. A friend cheered on within the hour stands there as cheered on and can be ticked again after it.
   What is written and read: RRG.cheer in app-common.js, one small write however many friends. Free texts: none, as everywhere on the site (his word on private messages). */
window.TPCheer = (function(){
  "use strict";
  var W = {
    title: ["Encourage friends", "친구들 응원하기"], sub: ["A kind word energises them", "따뜻한 한마디에 기운이 나요"],
    why: ["It energises them: for a day, everything that pays shells pays 1 more.", "응원을 받으면 기운 충전! 하루 동안 조가비를 받을 때마다 1개씩 더 받아요."],
    who: ["Who for?", "누구에게?"], all: ["All {n} friends", "친구 {n}명 모두"], both: ["Both friends", "친구 둘 다"], words: ["Which words?", "어떤 말로?"], find: ["Search friends", "친구 검색"], nobody: ["No friends match your search.", "검색과 일치하는 친구가 없어요."],
    rest: ["Encouraged. Again from {t}", "응원했어요. {t}부터 다시"], none: ["Choose who it's for", "누구에게 보낼지 골라 주세요"], one: ["Encourage {name}", "{name}님 응원하기"], many: ["Encourage {n} friends", "친구 {n}명 응원하기"], busy: ["Sending…", "보내는 중…"],
    allDone: ["You've encouraged everyone!", "모두를 응원했어요!"], sent1: ["Sent to {name}!", "{name}님에게 전했어요!"], sentN: ["Sent to {n} friends!", "친구 {n}명에게 전했어요!"], soon1: ["They're energised as soon as they see it.", "확인하는 순간 기운이 충전돼요."],
    more: ["Encourage others", "다른 친구도 응원하기"], done: ["Done", "완료"], close: ["Close", "닫기"], failed: ["That didn't go through. Please try again.", "보내지 못했어요. 다시 시도해 주세요."], offline: ["You're offline. Try again once you're back online.", "오프라인이에요. 다시 연결되면 보내 주세요."],
    noFriends: ["Add a friend first, then you can cheer them on here.", "먼저 친구를 추가하면 여기서 응원할 수 있어요."], guest: ["Sign in to have friends here and cheer them on.", "로그인하면 친구를 만들고 응원할 수 있어요."], toFriends: ["Add a friend", "친구 추가하기"], signIn: ["Sign in / create account", "로그인 / 계정 만들기"], friend: ["a friend", "친구"]
  };
  var FEW = 12;      // from so many friends on there is a search
  function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function w(k, v){ return esc(W[k][ko() ? 1 : 0]).replace(/\{(\w+)\}/g, function(m, x){ return v && v[x] != null ? esc(v[x]) : m; }); }
  function lines(){ return (window.TPShellsCore || {}).CHEERS || []; }
  function flame(){ return '<span class="cheer-flame" aria-hidden="true">' + ((window.TPShells && TPShells.ember) || "") + "</span>"; }
  function ic(n){ return '<span class="tp-ic tp-ic-' + n + '" aria-hidden="true"></span>'; }
  function still(){ try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("gfx-low"); } catch(e){ return true; } }
  function ids(){ return typeof RRG === "undefined" ? [] : Object.keys(RRG.friends || {}).filter(function(u){ return !(RRG.blocked || {})[u]; }); }
  function info(u){ return RRG.friendInfo[u] || {}; }
  function name(u){ return info(u).name || (RRG.friends[u] || {}).name || w("friend"); }
  function rest(u){ return RRG.cheerRest ? RRG.cheerRest(u) : 0; }
  function online(u){ return RRG.statusOf && RRG.statusOf(info(u)) !== "offline"; }
  // those who can be cheered on now first, among them those who are here now, then by name. The order stays while the window is open: nothing moves under a finger
  function sorted(){ return ids().map(function(u){ return [rest(u) > 0 ? 1 : 0, online(u) ? 0 : 1, name(u), u]; }).sort(function(a, b){ return a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]) || (a[3] < b[3] ? -1 : 1); }).map(function(a){ return a[3]; }); }
  function face(u){ return '<span class="cheer-face" aria-hidden="true">' + avatarHTML(info(u)) + "</span>"; }

  // ── The strip ──
  var shown = [];   // whose faces stand there: the same ones for as long as they are friends, whoever comes online meanwhile
  function strips(){
    var F = typeof RRG !== "undefined" && (RRG.user || (window.__rrgBoot || {}).account && !RRG.ready) ? RRG.friendsNow() : { friends: {}, info: {} } /* as this device knew them, until the account answers: the strip stands from the first picture */, 
      L = Object.keys(F.friends).filter(function(u){ return !(RRG.blocked || {})[u]; }).sort(function(a, b){ var x = (F.info[a] || {}).name || "", y = (F.info[b] || {}).name || ""; return x.localeCompare(y) || (a < b ? -1 : 1); });
    shown = shown.filter(function(u){ return L.indexOf(u) >= 0; }); L.forEach(function(u){ if (shown.length < 3 && shown.indexOf(u) < 0) shown.push(u); });
    var html = !L.length ? "" :
      '<button type="button" class="cheer-strip" data-cheer aria-haspopup="dialog"><span class="cheer-faces" aria-hidden="true">' + shown.map(function(u){ return avatarHTML(F.info[u] || {}); }).join("") + "</span>" +
      '<span class="cheer-t"><b>' + w("title") + "</b><span>" + w("sub") + '</span></span>' + ic("right") + "</button>";
    [].forEach.call(document.querySelectorAll("[data-cheer-strip]"), function(e){ if (e.__cheer === html) return; e.__cheer = html; if (RRG.draw) RRG.draw(e, html); else e.innerHTML = html; e.classList.toggle("hidden", !html); e.classList.remove("is-held"); e.style.minHeight = ""; });
  }

  // ── The window ──
  var el = null, from = null, order = [], tick = {}, line = 0, find = "", state = "pick", note = "", sent = [], drawn = "";
  function can(){ return order.filter(function(u){ return RRG.friends[u] && !rest(u); }); }
  function chosen(){ return can().filter(function(u){ return tick[u]; }); }
  function clock(ms){ return new Date(Date.now() + ms).toLocaleTimeString(ko() ? "ko" : "en", { hour: "numeric", minute: "2-digit" }); }
  function hit(u){ return !find || name(u).normalize("NFC").toLowerCase().indexOf(find) >= 0; }
  function rows(){
    var L = order.filter(function(u){ return RRG.friends[u] && hit(u); });
    return L.length ? L.map(function(u){
      var r = rest(u), n = '<span class="cheer-name"><b>' + esc(name(u)) + "</b>" + (r ? "<span>" + w("rest", { t: clock(Math.ceil(r / 60000) * 60000) }) + "</span>" : "") + "</span>";
      return r ? '<div class="cheer-row is-rest">' + flame() + face(u) + n + "</div>" : '<label class="cheer-row"><input type="checkbox" data-u="' + esc(u) + '"' + (tick[u] ? " checked" : "") + ">" + face(u) + n + "</label>";
    }).join("") : '<p class="note cheer-none">' + w("nobody") + "</p>";
  }
  function goWords(){ var c = chosen(); return state === "busy" ? w("busy") : !c.length ? w("none") : c.length === 1 ? w("one", { name: name(c[0]) }) : w("many", { n: c.length }); }
  function head(t){ return '<div class="peek-head"><b id="cheerT">' + t + '</b><button type="button" class="sd-sheet-close" id="cheerX" aria-label="' + w("close") + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button></div>'; }
  function card(){
    var open = '<div class="peek-card cheer-card is-' + state + '" role="dialog" aria-modal="true" aria-labelledby="cheerT">', all = order.filter(function(u){ return RRG.friends[u]; });
    if (!RRG.user || !all.length) return open + head(w("title")) + '<p class="cheer-why">' + w(RRG.user ? "noFriends" : "guest") + '</p><a class="btn-link cheer-go primary" href="' + (RRG.user ? "friends.html" : "index.html") + '">' + w(RRG.user ? "toFriends" : "signIn") + "</a></div>";
    if (state === "sent") return open + head(w("title")) + '<div class="cheer-end"><div class="cheer-crowd" aria-hidden="true">' + sent.slice(0, 8).map(function(u, i){ return '<span style="--i:' + i + '">' + avatarHTML(info(u)) + "</span>"; }).join("") + (sent.length > 8 ? "<b>+" + (sent.length - 8) + "</b>" : "") + "<i></i></div>" +
      '<h3 role="status">' + flame() + (sent.length === 1 ? w("sent1", { name: name(sent[0]) }) : w("sentN", { n: sent.length })) + '</h3><p class="cheer-said">“' + esc((lines()[line] || [])[ko() ? 1 : 0]) + '”</p><p class="note">' + w("soon1") + "</p></div>" +
      '<div class="cheer-btns">' + (can().length ? '<button type="button" data-c="more">' + w("more") + "</button>" : "") + '<button type="button" class="primary" data-c="done">' + w("done") + "</button></div></div>";
    var c = can(), n = chosen().length;
    if (!c.length) return open + head(w("title")) + '<p class="cheer-why">' + flame() + "<span>" + w("allDone") + '</span></p><div class="cheer-list">' + rows() + '</div><div class="cheer-btns"><button type="button" class="primary" data-c="done">' + w("done") + "</button></div></div>";
    return open + head(w("title")) + '<p class="cheer-why">' + flame() + "<span>" + w("why") + "</span></p>" +
      '<div class="cheer-top"><span class="cheer-h" id="cheerWho">' + w("who") + "</span>" + (c.length > 1 ? '<label class="cheer-all"><input type="checkbox" id="cheerAll"' + (n === c.length ? " checked" : "") + "><span>" + (c.length === 2 && all.length === 2 ? w("both") : w("all", { n: c.length })) + "</span></label>" : "") + "</div>" +
      (all.length > FEW ? '<input type="text" class="cheer-find" id="cheerSearch" autocomplete="off" placeholder="' + w("find") + '" aria-label="' + w("find") + '" value="' + esc(find) + '">' : "") +
      '<div class="cheer-list" role="group" aria-labelledby="cheerWho">' + rows() + "</div>" +
      '<span class="cheer-h" id="cheerWords">' + w("words") + '</span><div class="cheer-lines" role="radiogroup" aria-labelledby="cheerWords">' + lines().map(function(s, i){ return '<label class="cheer-line"><input type="radio" name="cheerLine" value="' + i + '"' + (i === line ? " checked" : "") + "><span>" + esc(s[ko() ? 1 : 0]) + "</span></label>"; }).join("") + "</div>" +
      (note ? '<p class="cheer-note" role="alert">' + w(note) + "</p>" : "") +
      '<div class="cheer-btns"><button type="button" class="primary cheer-go' + (n ? "" : " is-none") + '" data-c="send"' + (state === "busy" ? " disabled" : "") + ">" + goWords() + "</button></div></div>";
  }
  function paint(){
    if (!el || el.hidden) return; var h = card(); if (h === drawn) return; drawn = h;
    var a = document.activeElement, in_ = a && el.contains(a), q = in_ ? a.id ? "#" + a.id : a.getAttribute("data-u") ? '[data-u="' + a.getAttribute("data-u") + '"]' : a.name === "cheerLine" ? '[name="cheerLine"]:checked' : a.getAttribute("data-c") ? '[data-c="' + a.getAttribute("data-c") + '"]' : "" : "", at = in_ && a.id === "cheerSearch" ? a.selectionStart : -1, l = el.querySelector(".cheer-list"), y = l ? l.scrollTop : 0;
    if (window.TPSoft && el.__now !== state) TPSoft.fill(el, h); else el.innerHTML = h; el.__now = state;
    l = el.querySelector(".cheer-list"); if (l){ l.scrollTop = y; l.addEventListener("scroll", goes, { passive: true }); goes(); }
    if (in_){ var b = q && el.querySelector(q) || el.querySelector(".cheer-btns .primary") || el.querySelector("#cheerX"); if (b){ b.focus({ preventScroll: true }); if (at >= 0) b.setSelectionRange(at, at); } }
  }
  // more friends below: the last row fades (app.css, .goes-on)
  function goes(){ var l = el && el.querySelector(".cheer-list"); if (l) l.classList.toggle("goes-on", l.scrollHeight - l.clientHeight - l.scrollTop > 6 && getComputedStyle(l).overflowY === "auto"); }
  // a tick changes the button's words and the box for all of them, nothing else is drawn anew
  function touch(){
    var c = can(), n = chosen().length, go = el.querySelector('[data-c="send"]'), all = el.querySelector("#cheerAll"); note = ""; var x = el.querySelector(".cheer-note"); if (x) x.remove();
    if (all){ all.checked = n === c.length; all.indeterminate = n > 0 && n < c.length; } if (go){ go.textContent = ""; go.innerHTML = goWords(); go.classList.toggle("is-none", !n); } drawn = "";
  }
  function make(){
    el = document.createElement("div"); el.id = "cheerSheet"; el.className = "peek-overlay cheer-sheet"; el.hidden = true; document.body.appendChild(el);
    el.addEventListener("click", press); el.addEventListener("change", change); el.addEventListener("input", function(ev){ if (ev.target.id !== "cheerSearch") return; find = ev.target.value.normalize("NFC").trim().toLowerCase(); el.querySelector(".cheer-list").innerHTML = rows(); drawn = ""; goes(); });
    window.addEventListener("resize", goes);
    document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && !el.hidden) close(); });
    document.addEventListener("tp-lang-change", function(){ drawn = ""; paint(); });
  }
  function open(button, only){
    if (!el) make(); from = button || null; order = sorted(); tick = {}; if (only && RRG.friends[only] && !rest(only)) tick[only] = 1; find = note = drawn = ""; state = "pick"; sent = []; el.hidden = false; el.scrollTop = 0; paint();
    if (only){ var b = el.querySelector('[data-u="' + only + '"]'), l = b && b.closest(".cheer-list"); if (b) l.scrollTop = b.closest(".cheer-row").offsetTop - l.offsetTop; }
    el.querySelector("#cheerX").focus({ preventScroll: true });
  }
  function close(){ if (!el || el.hidden) return; el.hidden = true; strips(); if (from){ var b = from.isConnected ? from : document.querySelector("[data-cheer]"); if (b) b.focus({ preventScroll: true }); } }
  function change(ev){
    var t = ev.target; if (t.id === "cheerAll"){ can().forEach(function(u){ if (t.checked) tick[u] = 1; else delete tick[u]; }); [].forEach.call(el.querySelectorAll("[data-u]"), function(b){ b.checked = !!tick[b.getAttribute("data-u")]; }); touch(); }
    else if (t.hasAttribute("data-u")){ if (t.checked) tick[t.getAttribute("data-u")] = 1; else delete tick[t.getAttribute("data-u")]; touch(); }
    else if (t.name === "cheerLine"){ line = +t.value; drawn = ""; }
  }
  function press(ev){
    if (ev.target === el || ev.target.closest("#cheerX")) return close();
    var b = ev.target.closest("[data-c]"), c = b && b.getAttribute("data-c"); if (!c || state === "busy") return;
    if (c === "done") return close();
    if (c === "more"){ state = "pick"; order = sorted(); tick = {}; find = ""; return paint(); }
    var L = chosen(); if (!L.length){ var g = el.querySelector(".cheer-top"), f = el.querySelector("#cheerAll, [data-u]"); if (f) f.focus({ preventScroll: true }); if (g && g.animate && !still()) g.animate([0, 7, -6, 4, 0].map(function(x){ return { transform: "translateX(" + x + "px)" }; }), { duration: 320, easing: "ease-out" }); return; }
    if (navigator.onLine === false){ note = "offline"; return paint(); }
    state = "busy"; note = ""; paint();
    RRG.cheer(L, line).then(function(ok){
      if (ok){ sent = L; tick = {}; state = "sent"; } else { state = "pick"; note = "failed"; } paint(); if (!ok || el.hidden) return;
      if (window.TPSfx) TPSfx.play("energised", { soft: true }); sparks();
    });
  }
  // the ending: warm sparks rise round the faces, once
  function sparks(){
    var at = el.querySelector(".cheer-crowd i"); if (!at || still()) return;
    for (var n = 0; n < 18; n++){ var s = document.createElement("u"), a = (n / 18 - .5) * 2.6, far = 70 + (n * 37 % 60); s.style.left = 50 + (n / 17 - .5) * 70 + "%"; at.appendChild(s);
      s.animate([{ transform: "translate(0, 26px) scale(.4)", opacity: 0 }, { transform: "translate(" + a * 9 + "px, -8px) scale(1)", opacity: 1, offset: .25 }, { transform: "translate(" + a * 26 + "px, " + -far + "px) scale(.2)", opacity: 0 }], { duration: 1100 + (n * 53 % 600), delay: n * 29 % 260, easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" }); }
    setTimeout(function(){ if (at.isConnected) at.textContent = ""; }, 2200);
  }
  document.addEventListener("click", function(ev){ var b = ev.target && ev.target.closest && ev.target.closest("[data-cheer]"); if (b && typeof RRG !== "undefined") open(b, b.getAttribute("data-cheer")); });
  function start(){ strips(); if (typeof RRG !== "undefined" && RRG.onChange) RRG.onChange(function(){ strips(); if (el && !el.hidden && state === "pick") paint(); }); document.addEventListener("tp-lang-change", strips); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  return { open: open, close: close, words: W, paint: strips };
})();
