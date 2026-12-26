/* friend-link.js · share yourself with a friend, by link or by code.
   ─────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "when pressing Copy a popup option shows if want to
   copy the code or a direct link to the user's page where they can press add
   friend (but if they dont have account brings them to sign up page)".

   The link is add.html?f=CODE at the address the page is open at, so Test
   makes links to Test and Live to Live. It carries the code and nothing else:
   a name in it could be written by anybody. add.html asks the database who the
   code belongs to, which only signed-in people may.

   Two jobs, for every page that loads it (in the head, before the page's own
   first script on index.html):
   1. The sheet: any button with data-friend-share opens it (needs app-common.js).
   2. The invite somebody opened, kept until they are signed in: in the address
      (it survives a refresh, and "open in Safari or Chrome" from inside a chat
      app) and on the device for a week (a new account through Google, a
      password, a guest's profile). An emailed link for a new password carries
      it along too. next() says where to go after signing in; add.html
      clears it once somebody signed in has it on screen. */
window.TPFriendLink = (function(){
  "use strict";
  var KEY = "tp_friend_invite", WEEK = 7 * 864e5, CODE = /^[A-Z2-9]{6}$/;
  function tidy(v){ v = String(v || "").trim().toUpperCase(); return CODE.test(v) ? v : ""; }
  function here(){ try { return tidy(new URLSearchParams(window.location.search).get("f")); } catch(e){ return ""; } }
  function keep(code){ code = tidy(code); if (code) try { window.localStorage.setItem(KEY, JSON.stringify({ f: code, at: Date.now() })); } catch(e){} }
  function clear(){ try { window.localStorage.removeItem(KEY); } catch(e){} }
  function kept(){
    try {
      var k = JSON.parse(window.localStorage.getItem(KEY) || "null"), age = k ? Date.now() - k.at : -1;
      if (k && !(age >= 0 && age < WEEK)) clear(); else if (k) return tidy(k.f);
    } catch(e){}
    return "";
  }
  function waiting(){ return here() || kept(); }
  // Where somebody goes who is signed in now: to the friend who invited them, else Home.
  function next(){ var c = waiting(); return c ? "add.html?f=" + c : back() ? "settings.html#reportPanel" : "home.html"; }
  // v2.431.0: a guest who came to sign in to report a bug goes back to it (report.js), within the hour, in this tab.
  function back(){ try { return Date.now() - Number(window.sessionStorage.getItem("tp_to_report") || 0) < 36e5; } catch(e){ return false; } }
  // The sign-in page, with the invite in its address. how: "create", "signin" or "".
  function signIn(how){ var c = waiting(); return "index.html" + (c ? "?f=" + c + (how ? "&do=" + how : "") : ""); }
  function url(code){ return new URL("add.html?f=" + code, window.location.href).href; }
  if (here()) keep(here());

  // ── The sheet ──
  var el = null, from = null, asking = false, busy = false, note = "", done = "", timer = 0, drawn = "";
  function t(k, p){ return RRG.t(k, p); }
  function mine(){ return tidy(RRG.profile && RRG.profile.friendCode); }
  // A phone's own share menu goes straight to KakaoTalk or Messages. A computer's is no help there: Copy.
  function hasMenu(){ try { return !!navigator.share && window.matchMedia("(pointer: coarse)").matches; } catch(e){ return false; } }
  function btn(what, key, cls){
    var ok = done === what;
    return '<button type="button" class="' + (cls || "") + (ok ? " is-done" : "") + '" data-fl="' + what + '"' + (mine() && !busy ? "" : " disabled") + ">" + (ok ? RRG.ic("check") + t("fl.copied") : RRG.label(key)) + "</button>";
  }
  // The whole card each time: TPSoft.fill (soft.js) keeps what says the same and opens the card to its new height.
  function card(){
    var code = mine(), link = code ? url(code) : "", menu = hasMenu(), off = busy ? " disabled" : "";
    return '<div class="peek-card" role="dialog" aria-modal="true" aria-labelledby="flTitle"><div class="peek-head"><b id="flTitle">' + t("fl.title") + '</b><button type="button" class="sd-sheet-close" id="flClose" aria-label="' + t("common.close") + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button></div>' +
      '<div class="fl-box" id="flLink">' + escapeHTML(link.replace(/^https?:\/\//, "")).replace("add.html", "<wbr>add.html") + "</div>" +
      '<div class="fl-btns">' + (menu ? btn("share", "fl.shareLink", "primary") : "") + btn("link", "fl.copyLink", menu ? "" : "primary") + "</div>" +
      '<p class="fl-or"><span>' + t("fl.or") + "</span></p>" +
      '<div class="fl-code"><span class="friend-code" id="flCode">' + (code || "······") + "</span>" + btn("code", "fl.copyCode") + "</div>" +
      '<p class="note fl-say" role="status">' + t(note || "fl.youDecide") + "</p>" +
      (asking
        ? '<div class="fl-ask"><b>' + t("fl.newAsk") + "</b><p>" + t("fl.newWhy") + '</p><div class="fl-btns"><button type="button" class="primary" data-fl="renew"' + off + ">" + t("fl.newYes") + '</button><button type="button" data-fl="keep"' + off + ">" + t("common.cancel") + "</button></div></div>"
        : '<button type="button" class="ob-textbtn" data-fl="new">' + t("fl.new") + "</button>") + "</div>";
  }
  function paint(){
    if (!el || el.hidden) return;
    var h = card(); if (h === drawn) return; drawn = h;
    var a = document.activeElement, at = a && el.contains(a) ? a.getAttribute("data-fl") || "" : null;
    if (window.TPSoft) TPSoft.fill(el, h); else el.innerHTML = h;
    if (at === null) return;
    var b = el.querySelector('[data-fl="' + ({ "new": "renew", renew: "new", keep: "new" }[at] || at) + '"]:not([disabled])') || el.querySelector("#flClose");
    b.focus({ preventScroll: true });
  }
  function make(){
    el = document.createElement("div"); el.id = "flSheet"; el.className = "peek-overlay fl-sheet"; el.hidden = true;
    document.body.appendChild(el);
    el.addEventListener("click", press);
    document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && !el.hidden) close(); });
    document.addEventListener("tp-lang-change", paint);
    RRG.onChange(paint);
  }
  function open(button){
    if (!el) make();
    from = button || null; asking = busy = false; done = drawn = note = "";
    el.hidden = false; paint();
    el.querySelector("#flClose").focus({ preventScroll: true });
  }
  function close(){ if (!el || el.hidden) return; el.hidden = true; if (from && from.isConnected) from.focus({ preventScroll: true }); }
  function copied(what, text){
    Promise.resolve(copyText(text)).then(function(ok){
      if (ok === false) return;
      done = what; note = what === "code" ? "fl.codeCopied" : "fl.linkCopied"; paint();
      clearTimeout(timer); timer = setTimeout(function(){ done = ""; if (note === "fl.linkCopied" || note === "fl.codeCopied") note = ""; paint(); }, 4000);
    });
  }
  function press(ev){
    if (ev.target === el || ev.target.closest("#flClose")) return close();
    var b = ev.target.closest("[data-fl]"), what = b && b.getAttribute("data-fl"), code = mine();
    if (!what || busy) return;
    // On a low screen the question opens under the edge, so it comes into sight once the card has opened (soft.js, MS).
    if (what === "new" || what === "keep"){ asking = what === "new"; note = ""; paint(); if (asking) setTimeout(function(){ var q = el.querySelector(".fl-ask"); if (q) q.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 280); return; }
    if (!code) return;
    if (what === "link") return copied("link", url(code));
    if (what === "code") return copied("code", code);
    if (what === "share"){
      // closed without choosing: nothing to say. Refused: the link is copied instead.
      navigator.share({ title: "13 Pages", text: t("fl.message"), url: url(code) }).catch(function(e){ if (!e || e.name !== "AbortError") copied("link", url(code)); });
      return;
    }
    busy = true; note = "fl.newBusy"; paint();
    RRG.renewFriendCode().then(function(ok){ busy = false; if (ok) asking = false; note = ok ? "fl.newDone" : "fl.newFailed"; paint(); });
  }
  document.addEventListener("click", function(ev){ var b = ev.target && ev.target.closest && ev.target.closest("[data-friend-share]"); if (b && typeof RRG !== "undefined" && RRG.user) open(b); });

  return { here: here, back: back, waiting: waiting, keep: keep, clear: clear, next: next, signIn: signIn, url: url, open: open };
})();
