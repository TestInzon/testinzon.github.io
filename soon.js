/* soon.js — v2.1130.0 · every place of the site is taken: one plays alone for the moment, and is told so kindly
   ─────────────────────────────────────────────────────────────────
   Firebase's free plan holds 100 connections (conn.js). The owner, 2 Jan 2027, about whoever comes after them: "Yes can sign up and play alone even the universe, just notify them".
   Nothing that needs nobody else needs a place: an account is read and kept by plain web requests (plain.js), 13 Universe, Origin, the single player games and studying alone go on as ever.
   So nobody is stopped and nothing sounds like a fault:
     · once a visit a small window says it, in the look of the page: many people are here, you play on your own for the moment, everything is kept, friends and lobbies open by themselves. It never covers what
       one plays with, waits for any other window, takes no key and no focus, and goes by itself;
     · a small round sign stays, at the top beside the bell (in 13 Universe under Settings). A press on it opens the window again;
     · the moment there is room: one cheerful line, and the sign goes. What was pressed meanwhile (a lobby, a friend's invite) goes on by itself (app-common.js, rrgPressAgain).
   conn.js loads this only then: TPSoon.on() full, TPSoon.off() some other cause, or nothing to say, TPSoon.in() there is room.
   Impostor alone: a round needs a room, and a room a place. TPSoon.room(db) is a database whose rooms lie in this page's own memory (alone.js, store): one's own lobby with bots, everything else goes where it
   always went. It moves up to Firebase as it stands once there is room (impostor.html, impMoveUp).      Checked by tests/check-v2-soon.js and tests/soon.mjs. */
(function(root){
"use strict";
var D = document, VER = (/\?v=[\d.]+/.exec((D.currentScript || {}).src || "") || [""])[0], TOLD_KEY = "tpSoonTold", ROOM_KEY = "tpSoonRoom", STAYS = 20000;
var W = {
  h: ["So many people are here!", "지금 정말 많은 분이 함께하고 있어요!"],
  a: ["You play on your own for the moment, and everything you do is kept.", "잠시 혼자 플레이해요. 하는 것은 모두 저장돼요."],
  b: ["Friends and lobbies open by themselves as soon as there's room.", "자리가 나면 친구와 로비가 저절로 열려요."],
  go: ["Play on", "계속하기"],
  sign: ["Playing on your own for now", "지금은 혼자 플레이하는 중"],
  yes: ["There's room! Friends and lobbies are open.", "자리가 났어요! 이제 친구와 로비가 열렸어요."],
  says: ["So many people are here! This opens by itself as soon as there's room. Until then, play on your own, with bots too.", "지금 정말 많은 분이 함께하고 있어요! 자리가 나면 저절로 열려요. 그동안 혼자서, 봇과도 플레이할 수 있어요."],
  lobby: ["Friends can join as soon as there's room.", "자리가 나면 친구들이 들어올 수 있어요."],
  need: ["Add two bots and play! Friends can join as soon as there's room.", "봇을 두 명 추가하고 시작해 보세요! 자리가 나면 친구들도 들어올 수 있어요."]
};
var ICON = "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='9.5' cy='7.5' r='3.6'/><path d='M3 19.5v-1.2A5.3 5.3 0 0 1 8.3 13H10'/><circle cx='16.5' cy='16.5' r='4.7'/><path d='M16.5 14v2.6l1.7 1'/></svg>";
var on = false, sign = null, box = null, timer = 0, calm = 0, left = 0, css = false, tight = 0;
function ko(){ return (D.documentElement.lang || "").indexOf("ko") === 0; }
function w(k){ return W[k][ko() ? 1 : 0]; }
function told(yes){ try { if (yes) sessionStorage.setItem(TOLD_KEY, "1"); return sessionStorage.getItem(TOLD_KEY) === "1"; } catch(e){ return !!told.was || (told.was = yes, false); } }
function seen(e){ return !!e && (e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : e.getClientRects().length > 0); }
function world(){ return D.querySelector(".sq.open"); }
/* somebody reads, writes, plays a round or has a window open: later */
function busy(){
  if (D.hidden || root.__rrgRoundActive === true || D.body.classList.contains("in-round") || root.TPFloat && root.TPFloat.now || root.__tpPrizeWait && root.__tpPrizeWait()) return true;
  var a = D.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !a.readOnly && !/^(checkbox|radio|range|button)$/.test(a.type)) return true;
  return [].some.call(D.querySelectorAll('[aria-modal="true"], .ar, .ach-pop'), seen);
}
function style(){ if (css) return; css = true; var l = D.createElement("link"); l.rel = "stylesheet"; l.href = "soon.css" + VER; D.head.appendChild(l); }
/* ── the sign ── the bars are drawn anew now and then: it goes back in */
function put(){
  if (!on) return;
  var sq = world(), bar = D.querySelector(".topbar"), next = null, host = sq;
  if (!sq && bar){ host = bar; next = bar.querySelector(":scope > #tbBell") || bar.querySelector(":scope > .tb-chip, :scope > .tb-signin"); }
  if (!host){ if (sign) sign.remove(); return; }
  if (!sign){
    sign = D.createElement("button"); sign.type = "button"; sign.innerHTML = ICON; sign.setAttribute("aria-haspopup", "dialog");
    sign.addEventListener("click", function(e){ e.stopPropagation(); if (box) shut(); else show(); });
  }
  sign.className = "tps-sign " + (sq ? "in-world" : "tb-bell"); if (sq) sign.setAttribute("data-fades", ""); else sign.removeAttribute("data-fades");
  if (sign.getAttribute("aria-label") !== w("sign")){ sign.setAttribute("aria-label", w("sign")); sign.title = w("sign"); }
  if (sign.parentNode !== host || !sq && next && sign.nextElementSibling !== next) host.insertBefore(sign, next);
  /* a narrow bar with one button more (My house): the sign gives way before one's own name is cut */
  var wide = D.documentElement.clientWidth, name = !sq && D.querySelector("#profileChipBtn > span:last-child");
  if (sq || tight && tight !== wide){ tight = 0; sign.classList.remove("no-room"); } if (name && !tight && name.clientWidth > 12 && name.scrollWidth > name.clientWidth + 1){ tight = wide; sign.classList.add("no-room"); } else if (tight) sign.classList.add("no-room");
}
/* ── the window ── */
function lay(){
  if (!box) return; var r = seen(sign) && sign.getBoundingClientRect(), W_ = D.documentElement.clientWidth, n = box.offsetWidth, x = r ? r.right + 10 - n : (W_ - n) / 2;
  x = Math.max(12, Math.min(W_ - n - 12, x)); box.style.left = Math.round(x) + "px"; box.style.top = Math.round(r ? r.bottom + 12 : 72) + "px";
  box.classList.toggle("has-tip", !!r); if (r) box.style.setProperty("--tps-at", Math.round(r.left + r.width / 2 - x) + "px");
}
function words(){ box.querySelector("b").textContent = w("h"); var p = box.querySelectorAll("p"); p[0].textContent = w("a"); p[1].textContent = w("b"); box.querySelector("button").textContent = w("go"); }
function show(){
  if (box || !on) return; told(true); left = STAYS;
  box = D.createElement("div"); box.className = "tps-box" + (world() ? " in-world" : ""); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "false"); box.setAttribute("aria-labelledby", "tpsH");
  box.innerHTML = '<div class="tps-who" aria-hidden="true">' + ["kangaroo", "koala", "turtle", "wombat"].map(function(a){ return '<img src="avatars/' + a + '.webp?v=10" alt="" width="44" height="44">'; }).join("") + '</div><div class="tps-say" role="status"><b id="tpsH"></b><p></p><p></p></div><button type="button" class="tc-play tps-go"></button>';
  words(); (world() || D.body).appendChild(box); lay(); box.querySelector("button").addEventListener("click", shut);
  void box.offsetWidth; box.classList.add("on"); if (sign) sign.setAttribute("aria-expanded", "true");
}
function shut(){ var b = box; if (!b) return; box = null; b.classList.remove("on"); if (sign) sign.setAttribute("aria-expanded", "false"); setTimeout(function(){ b.remove(); }, 260); }
D.addEventListener("keydown", function(e){ if (box && e.key === "Escape") shut(); });
D.addEventListener("pointerdown", function(e){ if (box && !(e.target.closest && e.target.closest(".tps-box, .tps-sign"))) left = Math.min(left, 900); }, true);      // on with the game: it goes by itself, and the press does what it always does
root.addEventListener("resize", lay);
function tick(){
  put(); if (!on) return;
  if (box){ words(); lay(); if (!D.hidden && !box.matches(":hover") && !busy()) left -= 500; if (left <= 0) shut(); return; }
  if (told()) return; if (busy()){ calm = 0; return; } if ((calm += 500) >= 1500) show();
}
function clock(yes){ clearInterval(timer); timer = yes ? setInterval(tick, 500) : 0; }
function off(){ on = false; clock(false); shut(); if (sign){ sign.remove(); } calm = 0; }

/* ── a room of one's own, without a place ── */
var loading = null;
function store_(){ if (root.TPAlone) return Promise.resolve(); return loading = loading || new Promise(function(ok, no){ var s = D.createElement("script"); s.src = "alone.js" + VER; s.onload = ok; s.onerror = function(){ loading = null; no(new Error("alone.js")); }; D.head.appendChild(s); }); }
/* db: the real one. was: what save() kept, after a refresh. → { mem: true, ref, real, read(code), up(f): f() once a line is there, end() } */
async function room(db, was){
  await store_(); var keepT = 0, last = null, line = null, ups = [], store = root.TPAlone.store(was && was.tree || null, function(){ if (last && !keepT) keepT = setTimeout(function(){ keepT = 0; keep(); }, 700); });
  function keep(){ if (last) try { sessionStorage.setItem(ROOM_KEY, JSON.stringify(Object.assign({}, last, { at: Date.now(), tree: store.read() }))); } catch(e){} }
  var here = { key: "connected", on: function(t, f){ Promise.resolve().then(function(){ f({ val: function(){ return true; }, exists: function(){ return true; } }); }); return f; }, off: function(){}, once: function(){ return Promise.resolve({ val: function(){ return true; } }); } };
  var at = db.ref(".info/connected"); at.on("value", line = function(s){ if (s && s.val()) setTimeout(function(){ ups.slice().forEach(function(f){ f(); }); }, 0); });
  root.addEventListener("pagehide", keep);
  return { mem: true, real: db, ref: function(p){ p = String(p || "").replace(/^\//, ""); return p === ".info/connected" ? here : /^rooms\//.test(p) ? store.ref.child(p) : db.ref(p); },
    read: function(code){ var t = store.read(); return JSON.parse(JSON.stringify((t.rooms || {})[code] || null)); }, up: function(f){ ups.push(f); }, save: function(o){ last = o; keep(); },
    end: function(){ last = null; clearTimeout(keepT); root.removeEventListener("pagehide", keep); at.off("value", line); ups = []; try { sessionStorage.removeItem(ROOM_KEY); } catch(e){} } };
}
/* the room this tab had a moment ago: after a refresh or back and forward, not on a new visit */
function kept(who){
  var s = null, k = ""; try { s = JSON.parse(sessionStorage.getItem(ROOM_KEY) || "null"); k = performance.getEntriesByType("navigation")[0].type; } catch(e){}
  if (s && /^(reload|back_forward)$/.test(k) && Date.now() - s.at < 600000 && s.who === who) return s;
  if (s) try { sessionStorage.removeItem(ROOM_KEY); } catch(e){} return null;
}
root.TPSoon = {
  on: function(){ if (on) return; on = true; style(); clock(true); tick(); },
  off: off,
  "in": function(){ if (!on) return; off(); if (!D.hidden && typeof RRG !== "undefined" && RRG.toast) RRG.toast(w("yes")); },
  show: show, shut: shut, says: function(){ return w("says"); }, lobby: function(need){ return w(need ? "need" : "lobby"); }, room: room, kept: kept, W: W,
  get now(){ return on; }, get open(){ return !!box; }
};
if (typeof module !== "undefined") module.exports = root.TPSoon;
})(typeof window !== "undefined" ? window : globalThis);
