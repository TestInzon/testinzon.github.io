/* stamp-cine.js: Stamp the Word's opening film, on the page.
   ─────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "epic scenes like both other games, but this time
   the characters are about to start doing a test", "3D countdown and all.
   with all the characters present. sound effects and all".
   stamp-cine3d.js draws it; this file decides when it is loaded, what a
   device is shown, and takes it away in time. It only ever draws: the start
   itself belongs to the room (startAt), and what the film shows is worked out
   from how long there is until then. So everybody sees the same moment,
   whoever joins or refreshes comes in at the right one, and typing opens for
   all together whether a device shows the film, its pictures or neither.
     StampCine.ahead(alone)     how much longer a match's first count is (ms)
     StampCine.near(people)     gets it ready: [{ id, name, avatarId, me }]
     StampCine.show(o)          the count has begun. o = { left(), first, title(),
                                ref(), people(), skip, cancel, may() }
     StampCine.on()             is something of it on the screen?
     StampCine.end(go)          the round opens (go), or the start was called off
     StampCine.busy             a function of the page's: true while somebody types
   A device that can't draw it, is too slow, or hasn't loaded it yet is shown
   three pictures from the film, and without those the page's own count. */
(function(){
"use strict";
if (typeof document === "undefined" || !document.createElement) return;
var V = (function(){ var s = document.currentScript, m = s && /\?v=[\d.]+/.exec(s.src || ""); return m ? m[0] : ""; })();
var PV = "?v=1";                                                                    // the pictures' own number
var T = { river: 2700, tree: 4900, door: 6400, hall: 7300, desk: 8700, count: 10000, beat: 800, end: 12400 };   // as in stamp-cine3d.js
var SOUNDS = ["st-film", "st-press", "st-press-last"];
var CUTS = [0, T.river, T.tree, T.hall, T.desk, T.count], AHEAD = 7900, SLOW = 45;
var TX = { en: { skip: "Skip", cancel: "Cancel", ready: "Get ready…" }, ko: { skip: "건너뛰기", cancel: "취소", ready: "준비하세요…" } };
function lang(){ try { return RRG.langPref() === "ko" ? "ko" : "en"; } catch(e){ return "en"; } }
function t(k){ return TX[lang()][k]; }
function media(q){ try { return window.matchMedia(q).matches; } catch(e){ return false; } }
function calm(){ return media("(prefers-reduced-motion: reduce)"); }
function clip(n, g, at){ var S = window.TPSfx; try { return !!(S && S.clip && S.clip(n, { gain: g, at: at || 0 })); } catch(e){ return false; } }
function forced(){ return /[?&](3d|cine)=always/.test(location.search); }
var net = navigator.connection || {};
function thrifty(){ return !!net.saveData || /(^|-)2g|3g/.test(net.effectiveType || ""); }

/* ---------- what this device can do ---------- */
var can = null, flat = false;
function ok(){
  if (flat || calm() || (thrifty() && !forced())) return false;
  if (can !== null) return can;
  try { var c = document.createElement("canvas"), g = c.getContext("webgl2", forced() ? {} : { failIfMajorPerformanceCaveat: true }); can = !!g && "noModule" in HTMLScriptElement.prototype; var x = g && g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } catch(e){ can = false; }
  try { if (can && !forced() && sessionStorage.getItem("tp_cine_flat")) can = false; } catch(e){}
  return can;
}
function giveUp(){ if (forced()) return; flat = true; try { sessionStorage.setItem("tp_cine_flat", "1"); } catch(e){} }
function lite(){
  var n = navigator; if ((window.Imp3D && Imp3D.level < 2) || (window.Race3D && !window.Race3D.ok)) return true;
  return media("(pointer: coarse)") && ((n.deviceMemory && n.deviceMemory <= 4) || ((n.hardwareConcurrency || 8) <= 4 && !/iPhone|iPad|Macintosh/.test(n.userAgent || "")));
}

/* ---------- getting it ready ---------- */
var F = null, fKey = "", slim = null, making = null, wish = null, wishAt = 0, timer = 0;
function box(){ var w = window.innerWidth, h = window.innerHeight; return { w: w, h: Math.max(160, h - 2 * bar(h)) }; }
function bar(h){ return Math.max(44, Math.round(h * 0.065)); }
function tall(){ var b = box(); return b.w / b.h < 1; }
function keyOf(p){ return p.map(function(q){ return [q.id, q.name, q.avatarId, q.me ? 1 : 0].join(":"); }).sort().join("|"); }
/* between two pieces of work the page has its turn; and nothing at all is done while somebody types */
function rest(){
  return new Promise(function(go){
    (function look(){
      if (Cine.busy() || document.hidden) return setTimeout(look, 700);
      if (window.requestIdleCallback) requestIdleCallback(go, { timeout: now ? 40 : 250 }); else setTimeout(go, now ? 8 : 40);
    })();
  });
}
function near(people){
  if (!people || !people.length) return;
  pictures();
  if (window.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(SOUNDS);
  if (!ok()) return;
  var k = keyOf(people); if (!wish || keyOf(wish) !== k){ wish = people; wishAt = Date.now(); }
  if (!making && !timer) timer = setTimeout(function(){ timer = 0; prepare(); }, F ? Math.max(0, 900 - (Date.now() - wishAt)) : 0);   // once in the room, people come and go: wait until it settles
}
function prepare(){
  if (making || !wish || !ok()) return;
  var p = wish, k = keyOf(p), up = tall();
  if (F && F.tall === up && fKey === k && (F.hasOut() || !needOut())) return;
  making = (function(){
    if (F && F.tall === up){
      return F.seat(p).then(function(done){ if (!done || !F) return; fKey = k; return F.warm(needOut()); });
    }
    drop();
    if (slim === null) slim = lite();
    return Promise.all([import("./stamp-cine3d.js" + V), import("./characters3d.js" + V)]).then(function(m){
      return m[0].make({ people: p, character: m[1].loadCharacter, lite: slim, hand: media("(pointer: coarse)"), keep: forced(), tall: up, font: 'Bangers, "Black Han Sans"', rest: rest, gently: true });
    }).then(function(f){
      if (!f) return;
      var b = box(); f.resize(b.w, b.h); f.canvas.addEventListener("webglcontextlost", function(){ if (F === f){ F = null; fKey = ""; } });
      return f.warm(true).then(function(ms){ return fit(f, ms); }).then(function(){ if (!flat){ F = f; fKey = k; } else f.dispose(); });
    });
  })().catch(function(e){ if (e === "again") return e; if (window.console && console.warn) console.warn("stamp-cine", e); giveUp(); }).then(function(r){ making = null; if (r === "again") prepare(); else if (wish && keyOf(wish) !== k) near(wish); });
}
function needOut(){ return !Cine.later(); }
/* too slow at full size: first a lighter picture, then a lighter world, then the pictures from the film */
function fit(f, ms){
  if (forced() || ms <= 34) return;
  f.lighter();
  return f.warm(true).then(function(ms2){ if (ms2 <= SLOW) return; if (!f.lite){ slim = true; f.dispose(); throw "again"; } giveUp(); });
}
function drop(){ if (F){ var f = F; F = null; fKey = ""; try { f.dispose(); } catch(e){} } }

/* three pictures from the film, one set for wide screens and one for tall ones */
var pics = {};
function pictures(){
  var w = tall() ? "tall" : "wide"; if (pics[w]) return pics[w];
  return pics[w] = ["mountain", "tree", "hall"].map(function(n){ var i = new Image(); i.decoding = "async"; i.alt = ""; i.src = "assets/stamp-film/" + n + "-" + w + ".webp" + PV; i.setAttribute("data-shot", n); if (i.decode) i.decode().catch(function(){}); return i; });
}
function picFor(e){ var l = pictures(), i = l[e < T.tree ? 0 : e < T.hall ? 1 : 2]; return i.complete && i.naturalWidth ? i : null; }

/* ---------- the film ---------- */
var now = null, dom = null;
function el(cls, parent, text, tag){ var n = document.createElement(tag || "div"); n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.appendChild(n); return n; }
function build(){
  if (dom) return dom;
  var r = el("sc", document.body); r.id = "stCine"; r.hidden = true;
  dom = { root: r, view: el("sc-view", r), top: el("sc-top", r), low: el("sc-low", r) };
  dom.pic = el("sc-pic", dom.view); dom.flash = el("sc-flash", dom.view); dom.card = el("sc-card", dom.view); dom.num = el("sc-num", dom.view);
  dom.cardTitle = el("sc-card-title", dom.card); dom.cardRef = el("sc-card-ref", dom.card);
  dom.get = el("sc-get", dom.view); dom.line = el("sc-line", dom.top);
  [dom.view, dom.top].forEach(function(n){ n.setAttribute("aria-hidden", "true"); });   // the page's own count, under it, is what is read out
  dom.cancel = el("sc-btn sc-cancel", dom.low, "", "button"); dom.skip = el("sc-btn sc-skip", dom.low, "", "button");
  dom.cancel.type = dom.skip.type = "button";
  dom.cancel.addEventListener("click", function(){ if (now && now.o.cancel) now.o.cancel(); });
  dom.skip.addEventListener("click", function(){ if (now && now.o.skip && now.o.left() > 3600) now.o.skip(); });
  return dom;
}
function show(o){
  if (now) return;
  build(); clearTimeout(dom.bye);
  now = { o: o, heard: {}, mode: "", shot: -1, lang: "", at: 0, n: 0, sum: 0, eased: false, lastCard: "" };
  dom.root.className = "sc" + (calm() ? " sc-calm" : ""); dom.root.hidden = false; dom.root.setAttribute("data-mode", "");
  var p = o.people(); if (p && p.length){ if (o.first) near(p); else if (ok() && !making && F && fKey !== keyOf(p)) { wish = p; } }
  size(); tick(); }
function size(){ if (!now) return; var b = box(); dom.root.style.setProperty("--scb", bar(window.innerHeight) + "px"); if (F && (now.w !== b.w || now.h !== b.h || now.f !== F)){ now.w = b.w; now.h = b.h; now.f = F; F.resize(b.w, b.h); } }
function text(e){
  var L = lang(), o = now.o, a = o.title() || "", b = o.ref() || "", k = L + a + "|" + b;
  if (k !== now.lastCard){ now.lastCard = k; dom.cardTitle.textContent = a; dom.cardRef.textContent = b; dom.line.textContent = a && b ? a + " · " + b : a || b; dom.get.textContent = t("ready"); dom.skip.textContent = t("skip"); dom.cancel.textContent = t("cancel"); }
  on(dom.card, "sc-in", e >= 700 && e < T.tree - 250); on(dom.line, "sc-in", e >= T.tree); on(dom.get, "sc-in", e >= T.end - 4500 && e < T.count - 120);
  var may = o.may(), left = o.left(); dom.skip.hidden = !(o.skip && may && left > 3600); dom.cancel.hidden = !(o.cancel && may && left > 1700);
}
function on(n, c, y){ if (n.classList.contains(c) !== !!y) n.classList.toggle(c, !!y); }
function shotOf(e){ for (var i = CUTS.length - 1; i >= 0; i--) if (e >= CUTS[i]) return i; return 0; }
/* 3D or a picture is settled where one shot ends and the next begins, never in the middle of one */
function choose(e, i){
  var can3 = F && !flat && !now.weak && (i >= 3 || F.hasOut()) && (F.tall === tall()) && !making;
  var m = can3 ? "film" : picFor(e) ? "pic" : "none"; if (m === "film") size();
  if (m !== now.mode){ now.mode = m; dom.root.setAttribute("data-mode", m); document.body.classList.toggle("sc-live", m !== "none"); if (m === "film" && F.canvas.parentNode !== dom.view){ dom.view.insertBefore(F.canvas, dom.view.firstChild); } }
  if (m === "pic"){ var p = picFor(e); if (dom.pic.firstChild !== p){ dom.pic.textContent = ""; dom.pic.appendChild(p); dom.num.style.top = tall() ? "33%" : "25%"; p.classList.remove("sc-push"); void p.offsetWidth; p.classList.add("sc-push"); } }
}
function sounds(e){
  var h = now.heard;
  if (!h.film && e < T.count - 500 && window.TPSfx && TPSfx.clipReady && TPSfx.clipReady("st-film")) h.film = clip("st-film", 1, Math.max(0, e / 1000));
  if (!h.card && e >= 700){ h.card = 1; if (e < 1000 && window.TPSfx) TPSfx.play("stOpen", { soft: true }); }
  if (e >= T.count - 12){ var n = Math.min(2, Math.floor((e - T.count + 12) / T.beat)); if (h.n !== n){ h.n = n; if (e - T.count - n * T.beat < 260 && !clip(n === 2 ? "st-press-last" : "st-press", 1) && window.TPSfx) TPSfx.play("stSlam", { soft: true }); } }
}
function tick(){
  if (!now) return; var S = now, at = performance.now(); S.raf = 0;
  try {
    var e = T.end - S.o.left(), i = shotOf(e);
    if (i !== S.shot){ var was = S.shot, before = dom.pic.firstChild; S.shot = i; choose(e, i); if (was >= 0 && (S.mode === "film" ? i === 3 : dom.pic.firstChild !== before) && !calm()) flash(); /* through the doors, and from one still picture to the next */  S.at = 0; S.skipN = 3; if (i >= 3 && F && F.lite && F.hasOut() && S.mode === "film") setTimeout(function(){ if (F) F.endOut(); }, 30); }
    if (S.mode === "none" && picFor(e)) choose(e, i);
    text(e); sounds(e);
    var n = e >= T.count ? 3 - Math.min(2, Math.floor((e - T.count) / T.beat)) : 0; if (n !== S.num){ S.num = n; dom.num.textContent = n || ""; if (S.mode === "pic" && n) slam(); }
    /* the last picture stands: from here on the device belongs to the round that opens */
    if (S.mode === "film" && F && e < T.end - 110){
      size(); F.draw(Math.max(0, e));
      if (S.at && !document.hidden){ if (S.skipN > 0) S.skipN--; else { S.n++; S.sum += Math.min(400, at - S.at); if (S.n >= 14){ var ms = S.sum / S.n; S.n = S.sum = 0; if (ms > SLOW && !forced()){ if (!S.eased){ S.eased = true; F.lighter(); S.skipN = 4; } else if (ms > SLOW * 1.6){ S.weak = true; giveUp(); } } } } }
      S.at = at;
    }
  } catch(x){ if (window.console && console.warn) console.warn("stamp-cine", x); S.weak = true; giveUp(); if (S.mode === "film"){ S.mode = ""; choose(T.end - S.o.left(), S.shot); } }
  if (now === S) S.raf = requestAnimationFrame(tick);
}
function flash(){ dom.flash.classList.remove("sc-go"); void dom.flash.offsetWidth; dom.flash.classList.add("sc-go"); }
function slam(){ dom.num.classList.remove("sc-slam"); void dom.num.offsetWidth; dom.num.classList.add("sc-slam"); }
function end(go){
  if (!now) return; var S = now; now = null; if (S.raf) cancelAnimationFrame(S.raf); document.body.classList.remove("sc-live");
  if (!go && window.TPSfx && TPSfx.stopClip) SOUNDS.concat("stOpen").forEach(function(n){ TPSfx.stopClip(n); });
  dom.root.classList.add(go ? "sc-out" : "sc-off");
  dom.bye = setTimeout(function(){ if (now) return; dom.root.hidden = true; dom.pic.textContent = ""; if (F && F.canvas.parentNode) F.canvas.parentNode.removeChild(F.canvas); }, go && !calm() ? 380 : 200);
}
document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && now && dom && !dom.skip.hidden) dom.skip.click(); });
window.addEventListener("resize", function(){ if (now) size(); });

var Cine = window.StampCine = {
  /* a room's film is as long for everyone. Alone, only a device that can draw it waits for it */
  ahead: function(alone){ return !alone || (ok() && (F || picFor(0))) ? AHEAD : 0; },
  near: near, show: show, end: end,
  on: function(){ return !!now && now.mode !== "none" && now.mode !== ""; },
  mode: function(){ return now ? now.mode : ""; },
  ready: function(){ return !!F && !making; },
  drop: function(){ if (!now && !making){ wish = null; drop(); } },
  busy: function(){ return false; }, later: function(){ return false; },
  _f: function(){ return F; }
};
})();
