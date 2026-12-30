/* hint.js — v2.404.0 · a button's explanation, for whoever asks for it
   ─────────────────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026, on two lines that said what a button does: "remove both
   but maybe able to show when users long press or have a prolonged hover over a
   related existing button?" So the words live in a small card, the same card and
   the same hold as an achievement's (.ach-pop, app-common.js):
     a finger held on the button (.45 s), and letting go then presses nothing;
     a mouse resting on it (.7 s); the keyboard's focus resting on it as long.
   It closes with a touch anywhere, Escape, scrolling, or when the mouse or the
   focus leaves. A normal tap is as quick as ever. Never while a round is played.
   Screen readers get the words with the button (aria-describedby), always.
   MOST PEOPLE NEVER HOLD A BUTTON: nothing somebody needs in order to play may
   be said only here.
     <button data-hint="name">         name: a key of the site's words, or
     TPHint.words(name, function(){})  a sentence that changes ("" = no hint now), or lines
                                       with a name in front of each: [["13 Pages", "…"], …]
     TPHint.paint()                    after such a sentence has changed */
(function(root){
"use strict";
var HOLD_MS = 450, REST_MS = 700, SLIP = 10;
var said = {}, card = null, on = null, wait = null, swallow = null, over = null, at = { x: -1, y: -1 }, tab = 0, down = 0;
function text(b){ var n = b.getAttribute("data-hint"), v = ""; try { v = said[n] ? said[n]() : RRG.t(n); } catch(e){} return !v || v === n ? "" : Array.isArray(v) ? v : String(v); }   /* a page still opening has nothing to say yet */
function plain(v){ return Array.isArray(v) ? v.map(function(l){ return l[0] + ": " + l[1]; }).join(" ") : v; }
function fill(v){ card.textContent = ""; if (!Array.isArray(v)){ card.textContent = v; return; } v.forEach(function(l){ var p = document.createElement("p"), b = document.createElement("b"); b.textContent = l[0]; p.appendChild(b); p.appendChild(document.createTextNode(l[1])); card.appendChild(p); }); }
function playing(){ var s = document.getElementById("stageRoot"); return !!s && s.dataset.stage === "round"; }
function of(e){ return e.target && e.target.closest ? e.target.closest("[data-hint]") : null; }
function drop(){ if (wait) clearTimeout(wait.timer); wait = null; }
function close(){ drop(); on = null; if (card) card.classList.remove("show"); }
/* above the button; without room there, below it, clear of the finger that holds it */
function spot(r, w, h, vw, vh, touch){
  var left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8)), top = r.top - h - 8;
  if (top < 8) top = r.bottom + (touch ? 30 : 8);
  return { left: Math.round(left), top: Math.round(Math.max(8, Math.min(top, vh - h - 8))) };
}
/* a choice in a list: beside the whole list, so that no other choice is covered. For a finger first above, where the hand isn't.
   No room anywhere: null, and it goes as with any button */
function beside(m, w, h, vw, vh, touch){
  var x = Math.max(8, Math.min(m.left + m.width / 2 - w / 2, vw - w - 8)), y = Math.max(8, Math.min(m.bottom - h, vh - h - 8));
  var up = { left: x, top: m.top - h - 8 }, down_ = { left: x, top: m.bottom + 8 };
  var p = (touch ? [up, down_] : [down_, up]).concat([{ left: m.left - w - 8, top: y }, { left: m.right + 8, top: y }]).filter(function(p){ return p.left >= 8 && p.top >= 8 && p.left + w <= vw - 8 && p.top + h <= vh - 8; })[0];
  return p ? { left: Math.round(p.left), top: Math.round(p.top) } : null;
}
function open(b, touch){
  drop();
  if (!b.isConnected || !b.offsetWidth || playing()) return false;
  var words = text(b); if (!words) return false;
  if (!card){ card = document.createElement("div"); card.className = "ach-pop tp-hint"; card.setAttribute("aria-hidden", "true"); document.body.appendChild(card); }
  fill(words); card._words = plain(words); card.classList.toggle("lines", Array.isArray(words));
  var W = card.offsetWidth, H = card.offsetHeight, m = b.closest("[role=menu], [role=radiogroup], [role=listbox]"), p = m && beside(m.getBoundingClientRect(), W, H, root.innerWidth, root.innerHeight, touch) || spot(b.getBoundingClientRect(), W, H, root.innerWidth, root.innerHeight, touch);
  card.style.left = p.left + "px"; card.style.top = p.top + "px";
  card.classList.add("show"); on = b;
  (function look(){ if (on !== b) return; if (!b.isConnected || !b.offsetWidth || playing()) close(); else setTimeout(look, 250); })();
  return true;
}
function soon(b, ms, touch, x, y){
  drop();
  var w = wait = { b: b, x: x, y: y, touch: touch };
  w.timer = setTimeout(function(){ if (wait === w && open(b, touch) && touch) swallow = b; }, ms);
}
/* the words for screen readers, beside the page */
function paint(){
  var box = document.getElementById("tpHints");
  if (!box){ box = document.createElement("div"); box.id = "tpHints"; box.hidden = true; document.body.appendChild(box); }
  [].forEach.call(document.querySelectorAll("[data-hint]"), function(b, i){
    var id = b._hint || (b._hint = "tpHint" + i + "-" + b.getAttribute("data-hint").replace(/\W/g, "")), s = document.getElementById(id), words = plain(text(b));
    if (!s){ s = document.createElement("span"); s.id = id; box.appendChild(s); }
    if (s.textContent !== words) s.textContent = words;
    if (words && words !== b.getAttribute("aria-label")) b.setAttribute("aria-describedby", id); else b.removeAttribute("aria-describedby");
  });
  if (on){ var w = plain(text(on)); if (!w) close(); else if (card._words !== w) open(on); }
}
document.addEventListener("pointerdown", function(e){
  var b = of(e); swallow = null; close(); over = b; down = e.timeStamp;
  if (b && e.pointerType !== "mouse" && e.isPrimary !== false) soon(b, HOLD_MS, true, e.clientX, e.clientY);
}, true);
document.addEventListener("pointermove", function(e){
  if (e.pointerType !== "mouse"){ if (wait && wait.touch && (Math.abs(e.clientX - wait.x) > SLIP || Math.abs(e.clientY - wait.y) > SLIP)) drop(); return; }
  if (e.clientX === at.x && e.clientY === at.y) return;   /* the page moved, not the mouse */
  at.x = e.clientX; at.y = e.clientY;
  var b = of(e); if (b === over || e.buttons) return;
  over = b; if (on && on !== b || wait) close();
  if (b) soon(b, REST_MS, false);
}, { passive: true });
["pointerup", "pointercancel"].forEach(function(n){ document.addEventListener(n, function(e){ if (e.pointerType === "mouse") return; drop();
  if (swallow && e.timeStamp - down < HOLD_MS){ swallow = null; close(); } }, true); });   /* a quick tap on a busy page: the clock ran on while the finger was long gone, so it is a tap and presses */
document.addEventListener("pointerout", function(e){ if (e.pointerType === "mouse" && !e.relatedTarget){ over = null; close(); } });
/* the press that ends a hold */
document.addEventListener("click", function(e){ if (!swallow) return; var b = swallow; swallow = null; if (of(e) === b){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
document.addEventListener("contextmenu", function(e){ if (of(e) && (swallow || wait && wait.touch)) e.preventDefault(); });
document.addEventListener("focusin", function(e){ var b = of(e); if (b && Date.now() - tab < 300) soon(b, REST_MS, false); });
document.addEventListener("focusout", function(){ if (!swallow) close(); });
document.addEventListener("keydown", function(e){ if (on || wait) close(); if (e.key === "Tab"){ tab = Date.now(); over = null; } }, true);   /* a page that puts the focus somewhere by itself asks for nothing */
root.addEventListener("scroll", function(){ if (on || wait) close(); over = null; }, { capture: true, passive: true });   /* the next movement of the mouse starts anew */
root.addEventListener("resize", close);
document.addEventListener("tp-lang-change", paint);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paint); else paint();
root.TPHint = { words: function(n, f){ said[n] = f; paint(); }, paint: paint, close: close, spot: spot, beside: beside, rest: function(b){ close(); if (b.hasAttribute("data-hint")) soon(b, REST_MS, false); } };      // rest: a list that moves the focus by its own keys (status.js)
})(window);
