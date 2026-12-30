/* blessings.js: Stamp's hall gives the twelve blessings of Revelation 2 and 3 (the picture: blessings3d.js).
   The owner, 28 Dec 2026: "going up to the hall and kind of like receiving the reward of the 12 blessings".
     TPBlessings.near({ id, look })          somebody with all thirteen pages is close to the hall: gets the scene ready on the side
     TPBlessings.show({ id, look, done, from })    plays it over the whole screen; done("house" | "") when the last card is shut; from "crown": only its end, for whoever has the other eleven
     TPBlessings.open()                      true when this player has the thirteen pages       TPBlessings.shown(), TPBlessings.close()
   What is given is saved before the first picture (TPWorld.hall), so whoever closes the page in the middle has all twelve; the scene can be seen again
   as often as one likes. Only "Skip" stands there, small, at the top right, after two seconds (friends-together/SCREEN.md).
   A device without 3D, on Ultra low, or somebody who asked for less movement, sees the hall as a picture and the twelve names one after another. */
(function(root){
"use strict";
var V = (/\?v=[\d.]+/.exec((document.currentScript || {}).src || "") || [""])[0], T = { stand: 4000, turn: 5000, first: 5450, each: 2000, crown: 26900, set: 30000, open: 32000, end: 40000 }, SKIP = 2000, CARD = 38600;
var ORDER = ["treefruit", "lifeshield", "mannajar", "namestone", "scepter", "daystar", "whiterobe", "lifebook", "pillar", "threenames", "throneseat", "lifecrown"];
var REF = { treefruit: "2:7", lifecrown: "2:10", lifeshield: "2:11", mannajar: "2:17", namestone: "2:17", scepter: "2:27", daystar: "2:28", whiterobe: "3:5", lifebook: "3:5", pillar: "3:12", threenames: "3:12", throneseat: "3:21" };
var W = {
  skip: ["Skip", "건너뛰기"], wait: ["The doors are opening…", "문이 열리고 있어요…"], rv: ["Rv ", "계 "],
  head: ["All twelve are yours!", "열두 가지를 모두 받았어요!"], text: ["The blessings of Revelation 2 and 3. Tap one to read about it.", "계시록 2장과 3장에 있는 복이에요. 눌러서 읽어 보세요."],
  house: ["Put them on", "내 집에서 해 보기"], good: ["Done", "완료"], again: ["Watch again", "다시 보기"], title: ["The twelve blessings", "열두 가지 복"],
  due: ["No connection just now. They’re kept here and yours as soon as you’re back online.", "지금은 연결이 끊겼어요. 여기에 남겨 두었다가 다시 연결되면 바로 드릴게요."]
};
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function t(k){ return W[k][ko() ? 1 : 0]; }
function name(p, line){ return ((root.TPWorldNames || {})[p] || [p, p, "", ""])[(line ? 2 : 0) + (ko() ? 1 : 0)]; }
function ref(p){ return t("rv") + REF[p]; }
function media(q){ try { return root.matchMedia(q).matches; } catch(e){ return false; } }
function calm(){ return media("(prefers-reduced-motion: reduce)"); }
function forced(){ return /[?&](3d|cine)=always/.test(location.search); }
function can(){ return !calm() && !!root.TPGL && !(TPGL.flat && TPGL.flat()) && "noModule" in HTMLScriptElement.prototype && typeof DecompressionStream === "function" && TPGL.can(!forced()); }
function lite(){ var n = navigator; return !!(root.TPGL && TPGL.eased && TPGL.eased() >= 5) || media("(pointer: coarse)") && ((n.deviceMemory && n.deviceMemory <= 4) || ((n.hardwareConcurrency || 8) <= 4 && !/iPhone|iPad|Macintosh/.test(n.userAgent || ""))); }
function sfx(n, o){ try { if (root.TPSfx) return o ? TPSfx.clip(n, o) : TPSfx.play(n, { soft: true }); } catch(e){} return false; }
function tall(){ return innerWidth < innerHeight; }

var film = null, key = "", making = null, el = null, X = null;
function keyOf(o){ return [o.id, JSON.stringify(o.look || {}), tall()].join("|"); }
function rest(){ return new Promise(function(go){ if (root.requestIdleCallback) requestIdleCallback(go, { timeout: X ? 40 : 250 }); else setTimeout(go, 8); }); }
function drop(){ if (film){ var f = film; film = null; key = ""; try { f.dispose(); } catch(e){} } }
function near(o){
  if (root.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(["world-blessings"]);
  if (!can()) return Promise.resolve(null); var k = keyOf(o); if (film && key === k) return Promise.resolve(film); if (making && making.k === k) return making;
  drop(); var p = Promise.all([import("./blessings3d.js" + V), import("./characters3d.js" + V)]).then(function(m){
    return m[0].make({ id: o.id, look: o.look, tall: tall(), lite: lite(), hand: media("(pointer: coarse)"), character: function(i, q){ return m[1].loadCharacter(i, q); }, rest: rest });
  }).then(function(f){ if (making !== p){ if (f) f.dispose(); return null; } making = null; film = f; key = k; return f; }).catch(function(e){ if (making === p) making = null; if (root.console) console.warn("blessings", e); return null; });
  p.k = k; making = p; return p;
}

function node(cls, parent, tag){ var n = document.createElement(tag || "div"); n.className = cls; if (parent) parent.appendChild(n); return n; }
function build(){
  if (el) return; el = node("bl", document.body); el.hidden = true; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.view = node("bl-view", el); el.say = node("bl-say", el); el.say.setAttribute("aria-live", "polite"); el.wait = node("bl-wait", el, "p"); el.skip = node("bl-skip", el, "button"); el.skip.type = "button"; el.card = node("bl-card", el);
  el.skip.addEventListener("click", function(){ if (X) toEnd(); });
  el.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-bl]"); if (!b || !X) return; var k = b.getAttribute("data-bl"); if (k === "again"){ sfx("tap"); X.o.from = ""; play(); } else if (ORDER.indexOf(k) >= 0){ sfx("tap"); read(k); } else close(k === "house" ? "house" : ""); });
  el.addEventListener("keydown", function(ev){
    if (ev.key === "Escape"){ ev.preventDefault(); ev.stopPropagation(); if (!el.card.hidden) close(""); else if (!el.skip.hidden) toEnd(); return; }
    if (ev.key !== "Tab") return; var bs = [].filter.call(el.querySelectorAll("button"), function(b){ return b.getClientRects().length; }), i = bs.indexOf(document.activeElement); ev.preventDefault(); if (bs.length) bs[(i + (ev.shiftKey ? -1 : 1) + bs.length) % bs.length].focus();
  });
  root.addEventListener("resize", function(){ if (X && film) size(); });
  document.addEventListener("visibilitychange", function(){ if (!X) return; if (document.hidden) X.away = performance.now(); else if (X.away){ X.from += performance.now() - X.away; X.away = 0; X.tune = false; } });
}
function size(){ film.resize(innerWidth, innerHeight); }
/* the twelve are in the account first, then the scene begins */
function give(){ var l = root.TPWorld; if (!l) return Promise.resolve(); X.due = false; var slow = new Promise(function(go){ setTimeout(function(){ go("slow"); }, 6000); }); return Promise.race([Promise.resolve(l.hall()), slow]).then(function(r){ if (X && r === "slow") X.due = true; }, function(){ if (X) X.due = true; }); }
function show(o){
  if (X) return; build(); X = { o: o, back: document.activeElement }; el.hidden = false; el.className = "bl is-white"; el.setAttribute("aria-label", t("title")); el.card.hidden = true; el.skip.hidden = true; el.say.textContent = ""; el.wait.textContent = t("wait"); el.wait.hidden = false; document.documentElement.classList.add("bl-on"); el.tabIndex = -1; el.focus({ preventScroll: true });
  var me = X, given = give(), late = new Promise(function(go){ setTimeout(go, 20000); });      // a device that can't get it ready in twenty seconds has the names on the picture
  Promise.race([near(o), late]).then(function(f){ return given.then(function(){ if (X !== me) return; X.film = f || null; if (f){ try { size(); f.draw(start(), true); el.view.textContent = ""; el.view.appendChild(f.gl.domElement); } catch(e){ X.film = null; } } if (!X.film) still(); play(); }); });
}
function still(){ el.view.textContent = ""; var i = node("bl-still", el.view, "img"); i.alt = ""; i.src = "assets/blessings-" + (tall() ? "tall" : "wide") + ".webp"; }
function start(){ return X.o.from === "crown" ? T.crown - 900 : 0; }
function play(){ X.from = performance.now() - start(); X.heard = {}; X.tune = false; X.over = false; X.slow = 0; X.said = ""; el.className = "bl" + (X.film ? "" : " is-still"); el.wait.hidden = true; el.card.hidden = true; el.skip.hidden = true; el.skip.textContent = t("skip"); el.focus({ preventScroll: true }); if (!X.raf) tick(); }
function at(i){ return i < 11 ? T.first + i * T.each + 450 : T.crown + 700; }
function once(k, f){ if (!X.heard[k]){ X.heard[k] = 1; f(); } }
function tick(){
  X.raf = requestAnimationFrame(function(now){
    if (!X) return; X.raf = 0; var e = document.hidden ? X.e || 0 : Math.max(0, now - X.from), was = X.last || now; X.last = now; X.e = e;
    if (X.film){ try { X.film.draw(X.over ? Math.max(e, T.end) : e); } catch(x){ if (root.console) console.warn("blessings", x); X.film = null; still(); el.classList.add("is-still"); }
      /* far too slow for a film: from here on the picture and the names */
      if (e > start() + 1500 && !document.hidden && !X.over){ X.slow = now - was > 220 ? X.slow + 1 : Math.max(0, X.slow - .5); if (X.slow > 12 && !forced()){ X.film = null; still(); el.classList.add("is-still"); document.dispatchEvent(new Event("tp-gave-up")); } } }
    if (!X.over) words(e); tick();
  });
}
/* the piece of music is as long as the scene and made to it; without it each blessing has a sound of its own */
function words(e){
  if (el.skip.hidden && e > start() + SKIP) el.skip.hidden = false;
  if (!X.tune && root.TPSfx && TPSfx.clipReady && TPSfx.clipReady("world-blessings")) X.tune = sfx("world-blessings", { gain: .8, at: e / 1000 });
  for (var i = 11; i >= 0 && e < at(i); i--); if (i >= 0){ var p = ORDER[i], out = i < 11 ? e > at(i) + 1500 : e > T.set + 1500; if (X.said !== p){ X.said = p; el.say.className = "bl-say"; void el.say.offsetWidth; el.say.innerHTML = "<b></b><span></span>"; el.say.firstChild.textContent = name(p); el.say.lastChild.textContent = ref(p); el.say.className = "bl-say is-in" + (i === 11 ? " is-crown" : ""); if (!X.tune) sfx(i === 11 ? "reveal" : "good"); } if (out && el.say.classList.contains("is-in")) el.say.classList.remove("is-in"); }
  if (e >= T.set) once("set", function(){ if (!X.tune) sfx("win"); try { if (navigator.vibrate && !calm()) navigator.vibrate(18); } catch(x){} });
  if (e >= (X.film ? CARD : T.set + 1200)) last();
}
function toEnd(){ if (!X || X.over) return; if (root.TPSfx && TPSfx.stopClip) TPSfx.stopClip("world-blessings"); if (X.film) try { X.film.draw(T.end, true); } catch(e){} X.from = performance.now() - T.end; last(); }
function last(){
  X.over = true; el.say.className = "bl-say"; el.skip.hidden = true; el.card.hidden = false;
  el.card.innerHTML = '<h2></h2><p class="bl-text"></p><div class="bl-all"></div><div class="bl-row"><button type="button" class="bl-btn is-main" data-bl="house"></button><button type="button" class="bl-btn" data-bl="again"></button><button type="button" class="bl-btn" data-bl="done"></button></div>';
  var q = function(s){ return el.card.querySelector(s); }; q("h2").textContent = t("head"); q(".bl-text").textContent = X.due ? t("due") : t("text"); q('[data-bl="house"]').textContent = t("house"); q('[data-bl="again"]').textContent = t("again"); q('[data-bl="done"]').textContent = t("good");
  Object.keys(REF).forEach(function(p){ var b = node("bl-one", q(".bl-all"), "button"); b.type = "button"; b.setAttribute("data-bl", p); b.setAttribute("aria-pressed", "false"); b.textContent = name(p); }); q('[data-bl="house"]').focus({ preventScroll: true });
}
function read(p){ var l = el.card.querySelector(".bl-text"); l.innerHTML = "<b></b> <span></span>"; l.firstChild.textContent = ref(p); l.lastChild.textContent = name(p, true); [].forEach.call(el.card.querySelectorAll(".bl-one"), function(b){ b.setAttribute("aria-pressed", String(b.getAttribute("data-bl") === p)); }); }
function close(how){ if (!X) return; var x = X; X = null; if (x.raf) cancelAnimationFrame(x.raf); if (root.TPSfx && TPSfx.stopClip) TPSfx.stopClip("world-blessings"); el.className = "bl is-out"; document.documentElement.classList.remove("bl-on"); setTimeout(function(){ if (X) return; el.hidden = true; el.view.textContent = ""; drop(); }, 320); try { if (x.back && x.back.focus) x.back.focus({ preventScroll: true }); } catch(e){} if (x.o.done) x.o.done(how || ""); }
root.TPBlessings = { near: near, show: show, close: function(){ close(""); }, shown: function(){ return !!X; }, open: function(){ return !!root.TPWorld && TPWorld.pages().length >= TPWorld.core.ROAD.length; }, ORDER: ORDER, REF: REF, T: T };
})(window);
