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
   The ending (the owner, 25 Dec 2026, yes to "back to this hall too, with
   papers marked and everyone celebrating"): six seconds between a match's
   last round and its podium, for everyone at once in the room's time too.
     StampCine.ENDING           how long it is (ms); the round's end adds it on
     StampCine.finale(o)        o = { left(), people(), may(), skip(), done() };
                                left() below nothing takes it away
     StampCine.closing()        is the ending on the screen?
   A device that can't draw it, is too slow, or hasn't loaded it yet is shown
   three pictures from the film, and without those the page's own count. */
(function(){
"use strict";
if (typeof document === "undefined" || !document.createElement) return;
var V = (function(){ var s = document.currentScript, m = s && /\?v=[\d.]+/.exec(s.src || ""); return m ? m[0] : ""; })();
var PV = "?v=7";                                                                    // the pictures' own number
var T = { river: 2700, tree: 4900, door: 6400, hall: 7300, desk: 8700, count: 10000, beat: 800, end: 12400 };   // as in stamp-cine3d.js
var E = { mark: 0, up: 2000, all: 3700, blow: 4150, end: 6000 };                                               // the ending's, as in stamp-cine3d.js
var SOUNDS = ["st-end2", "st-film", "st-press", "st-press-last"];
var CUTS = [0, T.river, T.tree, T.hall, T.desk, T.count], AHEAD = 7900, SLOW = 45;
var TX = { en: { skip: "Skip", cancel: "Cancel", ready: "Get ready…", well: "Well done!", wellAll: "Well done, everyone!" }, ko: { skip: "건너뛰기", cancel: "취소", ready: "준비하세요…", well: "참 잘했어요!", wellAll: "모두 참 잘했어요!" } };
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
  if (flat || (window.TPGL && TPGL.flat && TPGL.flat()) || calm() || (thrifty() && !forced())) return false;
  if (can !== null) return can;
  can = "noModule" in HTMLScriptElement.prototype && typeof DecompressionStream === "function" && TPGL.can(!forced());
  try { if (can && !forced() && sessionStorage.getItem("tp_cine_flat")) can = false; } catch(e){}
  return can;
}
function tooSlow(){ giveUp(); document.dispatchEvent(new Event("tp-gave-up")); }      // slow.js offers Ultra low
function giveUp(){ if (forced()) return; flat = true; try { sessionStorage.setItem("tp_cine_flat", "1"); } catch(e){} }
function lite(){
  var n = navigator; if ((window.Imp3D && Imp3D.level < 2) || (window.Race3D && !window.Race3D.ok)) return true;
  return media("(pointer: coarse)") && ((n.deviceMemory && n.deviceMemory <= 4) || ((n.hardwareConcurrency || 8) <= 4 && !/iPhone|iPad|Macintosh/.test(n.userAgent || "")));
}

/* ---------- getting it ready ---------- */
var endSoon = 0, F = null, fKey = "", slim = null, making = null, wish = null, wishAt = 0, timer = 0;
function box(){ var w = window.innerWidth, h = window.innerHeight; return { w: w, h: Math.max(160, h - 2 * bar(h)) }; }
/* what a tip under the picture (tips.js) needs beyond the bar: above the two buttons on a phone, between them on a wide screen */
function tip(){ var h = now && !now.fin && window.TPTips ? TPTips.height() : 0; return h ? TPTips.wide() ? Math.max(0, h - bar(window.innerHeight)) : h : 0; }
function bar(h){ return Math.max(44, Math.round(h * 0.065)); }
function tall(){ var b = box(); return b.w / b.h < 1; }
function keyOf(p){ return p.map(function(q){ return [q.id, q.name, q.avatarId, q.me ? 1 : 0, q.team || 0, TPShellsCore.lookKey(q.look)].join(":"); }).sort().join("|"); }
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
  pictures(); if (!endSoon) endSoon = setTimeout(function(){ pictures(true); }, 2500);
  if (window.TPSfx && TPSfx.preloadClips) TPSfx.preloadClips(SOUNDS);
  if (!ok()) return;
  var k = keyOf(people); if (!wish || keyOf(wish) !== k){ wish = people; wishAt = Date.now(); }
  if (!making && !timer) timer = setTimeout(function(){ timer = 0; prepare(); }, F ? Math.max(0, 900 - (Date.now() - wishAt)) : 0);   // once in the room, people come and go: wait until it settles
}
/* the names on the desks are drawn once, so their letters are fetched first: a Korean name in an English page's room came out thin and grey */
function letters(p){
  var all = p.map(function(q){ return q.name || ""; }).join("") + "3";
  return Promise.race([Promise.all(["60px Bangers", '60px "Black Han Sans"'].map(function(f){ return document.fonts.load(f, all); })), new Promise(function(go){ setTimeout(go, 2500); })]).catch(function(){});
}
function prepare(){
  if (making || !wish || !ok()) return;
  var p = wish, k = keyOf(p), up = tall();
  if (F && F.tall === up && fKey === k && (F.hasOut() || !needOut())) return;
  making = (document.fonts && document.fonts.load ? letters(p) : Promise.resolve()).then(function(){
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
  }).catch(function(e){ if (e === "again") return e; if (window.console && console.warn) console.warn("stamp-cine", e); giveUp(); }).then(function(r){ making = null; if (r === "again") prepare(); else if (wish && keyOf(wish) !== k) near(wish); });
}
document.addEventListener("tp-gfx", function(){ if (window.TPGL && TPGL.flat && TPGL.flat() && F && !now) drop(); });      // Ultra low: the pictures from the film from now on
function needOut(){ return !Cine.later(); }
/* too slow at full size: first a lighter picture, then a lighter world, then the pictures from the film */
function fit(f, ms){
  if (forced() || ms <= (window.TPGL && TPGL.held && TPGL.held() ? 160 : 34)) return;
  if (f.lighter()) return f.warm(true).then(function(ms2){ return ms2 <= SLOW ? undefined : fit(f, ms2); });   // first without the soft blur, then smaller, then without shadows
  if (!f.lite){ slim = true; f.dispose(); throw "again"; }
  tooSlow();
}
function drop(){ if (F){ var f = F; F = null; fKey = ""; try { f.dispose(); } catch(e){} } }

/* three pictures from the film, one set for wide screens and one for tall ones */
var pics = {};
function pictures(end){   // and two from the ending; an opened foldable is nearly square, the middle of the wide ones keeps seal, desks and carpet
  var b = box(), w = (end ? b.w / b.h < 0.72 : tall()) ? "tall" : "wide", k = w + (end ? "-end" : ""); if (pics[k]) return pics[k];
  return pics[k] = (end ? ["marked", "cheer"] : ["mountain", "tree", "hall"]).map(function(n){ var i = new Image(); i.decoding = "async"; i.alt = ""; i.src = "assets/stamp-film/" + n + "-" + w + ".webp" + PV; i.setAttribute("data-shot", n); if (i.decode) i.decode().catch(function(){}); return i; });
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
  dom.get = el("sc-get", dom.view); dom.well = el("sc-well", dom.view); dom.line = el("sc-line", dom.top);
  [dom.view, dom.top].forEach(function(n){ n.setAttribute("aria-hidden", "true"); });   // the page's own count, under it, is what is read out
  dom.cancel = el("sc-btn sc-cancel", dom.low, "", "button"); dom.skip = el("sc-btn sc-skip", dom.low, "", "button");
  dom.cancel.type = dom.skip.type = "button";
  dom.cancel.addEventListener("click", function(){ if (now && now.o.cancel) now.o.cancel(); });
  dom.skip.addEventListener("click", function(){ if (now && now.o.skip && now.o.left() > (now.fin ? 700 : 3600)) now.o.skip(); });
  return dom;
}
function show(o){
  if (now && now.fin) end(true);
  if (now) return;
  build(); clearTimeout(dom.bye);
  now = { o: o, heard: {}, mode: "", shot: -1, lang: "", at: 0, n: 0, sum: 0, lastCard: "" };
  dom.root.className = "sc" + (calm() ? " sc-calm" : ""); dom.root.hidden = false; dom.root.setAttribute("data-mode", "");
  var p = o.people(); if (p && p.length){ if (o.first) near(p); else if (ok() && !making && F && fKey !== keyOf(p)) { wish = p; } }
  if (o.first && window.TPTips) TPTips.show("stamp");
  size(); tick(); }
function size(){ if (!now) return; var b = box(), x = tip(); b.h = Math.max(160, b.h - x); dom.root.style.setProperty("--sct", x + "px"); document.documentElement.style.setProperty("--scb", bar(window.innerHeight) + "px"); if (F && (now.w !== b.w || now.h !== b.h || now.f !== F)){ now.w = b.w; now.h = b.h; now.f = F; F.resize(b.w, b.h); } }
function text(e){
  var L = lang(), o = now.o, a = o.title() || "", b = o.ref() || "", k = L + a + "|" + b;
  if (k !== now.lastCard){ now.lastCard = k; dom.cardTitle.textContent = a; dom.cardRef.textContent = b; dom.line.textContent = a && b ? a + " · " + b : a || b; dom.get.textContent = t("ready"); dom.skip.textContent = t("skip"); dom.cancel.textContent = t("cancel"); }
  if (window.TPTips && e >= T.count - 500) TPTips.leave();   // the count needs every eye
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
/* what is drawn goes with the screen's own clock and leans softly towards the room's time: when the room's clock is put right by a few
   hundredths in the middle of a flight, nobody sees a jerk. What opens or ends at a moment goes by the room's time itself */
function even(S, e, at){
  var x = S.drawn === undefined ? e : S.drawn + at - S.drawnAt; S.drawn = Math.abs(e - x) > 250 ? e : x + (e - x) * .08; S.drawnAt = at; return S.drawn;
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
      size(); F.draw(Math.max(0, even(S, e, at)));
      if (S.at && !document.hidden){ if (S.skipN > 0) S.skipN--; else { S.n++; S.sum += Math.min(400, at - S.at); if (S.n >= 14){ var ms = S.sum / S.n; S.n = S.sum = 0; if (ms > (window.TPGL && TPGL.held && TPGL.held() ? 160 : SLOW) && !forced()){ if (F.lighter()) S.skipN = 4; else if (ms > SLOW * 1.6){ S.weak = true; tooSlow(); } } } } }
      S.at = at;
    }
  } catch(x){ if (window.console && console.warn) console.warn("stamp-cine", x); S.weak = true; giveUp(); if (S.mode === "film"){ S.mode = ""; choose(T.end - S.o.left(), S.shot); } }
  if (now === S) S.raf = requestAnimationFrame(tick);
}
function flash(){ dom.flash.classList.remove("sc-go"); void dom.flash.offsetWidth; dom.flash.classList.add("sc-go"); }
function slam(){ dom.num.classList.remove("sc-slam"); void dom.num.offsetWidth; dom.num.classList.add("sc-slam"); }
function end(go){
  if (!now) return; var S = now; now = null; if (S.raf) cancelAnimationFrame(S.raf); document.body.classList.remove("sc-live"); if (window.TPTips) TPTips.over();
  if (!go && window.TPSfx && TPSfx.stopClip) SOUNDS.concat("stOpen").forEach(function(n){ TPSfx.stopClip(n); });
  if (S.fin && S.o.done) setTimeout(S.o.done, 0);
  dom.root.classList.add(go ? "sc-out" : "sc-off");
  dom.bye = setTimeout(function(){ if (now) return; dom.root.hidden = true; dom.pic.textContent = ""; if (F && F.canvas.parentNode) F.canvas.parentNode.removeChild(F.canvas); }, go && !calm() ? 380 : 200);
}
document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && now && dom && !dom.skip.hidden) dom.skip.click(); });
["resize", "tp-tip"].forEach(function(e){ window.addEventListener(e, function(){ if (now) size(); }); });

/* ---------- the ending ---------- */
function finale(o){
  if (now) return !!now.fin;
  if (!(o.left() > 900)) return false;
  build(); clearTimeout(dom.bye); pictures(true);
  now = { o: o, fin: true, heard: {}, mode: "", shot: -1, at: 0, n: 0, sum: 0 };
  /* it stands at once, whole: the results under it aren't to be seen first */
  dom.root.className = "sc sc-end" + (calm() ? " sc-calm" : ""); dom.root.hidden = false; dom.root.setAttribute("data-mode", ""); document.body.classList.add("sc-live");
  dom.pic.textContent = ""; [dom.card, dom.line, dom.get, dom.well].forEach(function(n){ n.classList.remove("sc-in"); }); dom.num.textContent = ""; dom.cancel.hidden = true;
  size(); closing(); return true;
}
/* how much of the picture's foot the words take (0 to 1), leaning as they do and with their outline: the name plates stay above it */
function wordsRoom(){
  var S = now, w = dom.well, h = dom.view.offsetHeight, k = S.k + "|" + h + "|" + dom.view.offsetWidth;
  if (S.roomKey === k || !h) return S.room;
  var q = document.createRange(), wide = 0; q.selectNodeContents(w);
  if (!w.classList.contains("sc-in")) wide = q.getBoundingClientRect().width; else wide = Math.min(w.offsetWidth, w.scrollWidth);
  S.roomKey = k; return S.room = Math.min(.4, (h - w.offsetTop + wide / 2 * .0523) / h);
}
function endPic(e){ var l = pictures(true), i = l[e < E.up ? 0 : 1]; return i.complete && i.naturalWidth ? i : null; }
function choose2(e){
  var S = now, m = F && !flat && !S.weak && !making && F.tall === tall() ? "film" : endPic(e) ? "pic" : "none";
  if (m === "film") size();
  if (m !== S.mode){ S.mode = m; dom.root.setAttribute("data-mode", m); if (m === "film" && F.canvas.parentNode !== dom.view) dom.view.insertBefore(F.canvas, dom.view.firstChild); }
  if (m === "pic"){ var p = endPic(e); if (dom.pic.firstChild !== p){ dom.pic.textContent = ""; dom.pic.appendChild(p); p.classList.remove("sc-push"); void p.offsetWidth; p.classList.add("sc-push"); } }
}
function closing(){
  if (!now || !now.fin) return; var S = now, at = performance.now(), left = S.o.left(); S.raf = 0;
  if (!(left > 0)){ if (S.e < E.end - 500 && window.TPSfx && TPSfx.stopClip) TPSfx.stopClip("st-end2"); end(true); return; }   // skipped: its sound goes with it
  var e = S.e = Math.max(0, E.end - left), i = e < E.up ? 0 : e < E.all ? 1 : 2;
  try {
    if (i !== S.shot){ S.shot = i; choose2(e); if (i < 2 && !calm()) flash(); S.at = 0; S.skipN = 3; }   // on coming in, and as the papers go up
    if (S.mode === "none" && endPic(e)) choose2(e);
    var L = lang(), many = S.o.people().length > 1; if (S.k !== L + many){ S.k = L + many; dom.well.textContent = t(many ? "wellAll" : "well"); dom.skip.textContent = t("skip"); }
    on(dom.well, "sc-in", e >= E.up + 250 || S.mode === "none"); dom.skip.hidden = !(S.o.may() && left > 700);
    if (!S.heard.end && e < E.blow - 300 && window.TPSfx && TPSfx.clipReady && TPSfx.clipReady("st-end2")) S.heard.end = clip("st-end2", 1, e / 1000);
    if (S.mode === "film" && F){
      size(); F.finale(even(S, e, at), false, S.here || (S.here = S.o.people().map(function(p){ return p.id; })), wordsRoom());
      if (S.at && !document.hidden){ if (S.skipN > 0) S.skipN--; else { S.n++; S.sum += Math.min(400, at - S.at); if (S.n >= 14){ var ms = S.sum / S.n; S.n = S.sum = 0; if (ms > (window.TPGL && TPGL.held && TPGL.held() ? 160 : SLOW) && !forced()){ if (F.lighter()) S.skipN = 4; else if (ms > SLOW * 1.6){ S.weak = true; tooSlow(); } } } } }
      S.at = at;
    }
  } catch(x){ if (window.console && console.warn) console.warn("stamp-cine", x); S.weak = true; giveUp(); if (S.mode === "film") choose2(e); }
  if (now === S) S.raf = requestAnimationFrame(closing);
}

var Cine = window.StampCine = {
  /* a room's film is as long for everyone. Alone, only a device that can draw it waits for it */
  ahead: function(alone){ return !alone || (ok() && (F || picFor(0))) ? AHEAD : 0; },
  /* v2.316.0: the film's scripts and its ten characters, fetched on the set-up page while it is quiet (ahead.js), and not all in the lobby */
  fetch: function(add){
    pictures(); pictures(true);
    if (!ok()) return;
    var mods = function(){ return Promise.all([import("./characters3d.js" + V), import("./stamp-cine3d.js" + V)]); };
    if (slim === null) slim = lite();
    add(function(){ return mods().then(function(m){ return m[1].places({ lite: slim, hand: media("(pointer: coarse)"), tall: tall() }); }); });   // the Mountain and the hall
    ["finn", "wommy", "lumi", "koki", "koda", "paddy", "kiki", "roo", "wally", "maggie"].forEach(function(id){ add(function(){ return mods().then(function(m){ return m[0].prefetch(id, true); }).then(function(){ return []; }); }); });
  },
  near: near, show: show, end: end, finale: finale, ENDING: E.end, closing: function(){ return !!now && !!now.fin; },
  /* alone, only a device with something to show waits for it */
  canEnd: function(){ return !!((F && ok()) || endPic(0)); },
  on: function(){ return !!now && now.mode !== "none" && now.mode !== ""; },
  mode: function(){ return now ? now.mode : ""; },
  ready: function(){ return !!F && !making; },
  drop: function(){ if (!now && !making){ wish = null; drop(); } },
  busy: function(){ return false; }, later: function(){ return false; },
  _f: function(){ return F; }
};
})();
