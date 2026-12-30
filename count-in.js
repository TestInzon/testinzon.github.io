/* count-in.js · "Racers, are you ready? 3, 2, 1, Go!" for every race in 13 Overworld, the same as in Fast & Victorious
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Maybe the 321 in fast & victorious can match the 321 in the overworld race etc". So: the owner's own ten recordings (assets/announcer/, TPSfx.say), the
   same beats, the same three lights and gold numbers (count-in.css keeps to fv-cine.css; tests/check-v2-count-in.js holds the two together). Whoever builds a race uses this one:

     var c = TPCountIn.open({ host, left: function(){ … }, play, calm, ref: function(){ … } });
       left()  milliseconds until Go, less than nothing after it; null: nobody waits for a start. Go is left() = 0: a moment on the clock everybody shares (RRG.serverNow), never the
               moment a picture is drawn. What is judged by it (a perfect start) is judged by that same clock.
       ref()   what stands in the gold plate under "Get ready…", or ""
     c.step()  in every picture; answers "ready", 3, 2, 1 or "go" in the picture a beat begins, else ""
     c.end()   the race is off
     TPCountIn.LONG  how long before Go it begins: a start is never set nearer than this
   A beat is said only as it begins: whoever comes in the middle, or whose phone hung for a moment, hears nothing late. */
(function(root){
"use strict";
var READY = 2100, BEAT = 800, LONG = READY + 3 * BEAT, AFTER = 800 /* "Go!" stands so long */, SLAM = "cubic-bezier(.2,1.25,.35,1)", OUT = "cubic-bezier(.22,.61,.21,1)";
/* which beat it is, so many milliseconds before Go */
function beat(left){ return left == null || left > LONG || left <= -AFTER ? "" : left > 3 * BEAT ? "ready" : left > 0 ? Math.min(3, Math.ceil(left / BEAT)) : "go"; }
/* is it early enough in it to say it? */
function fresh(b, left){ return b === "ready" ? LONG - left < 600 : b === "go" ? left > -300 : b * BEAT - left < 300; }
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
var fonts = false;
function letters(){ // the comic letters of the games: fetched the first time somebody lines up, there long before the count
  if (!fonts){ fonts = true; var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Bangers&family=Black+Han+Sans&display=swap"; l.onload = letters; document.head.appendChild(l); }
  if (document.fonts && document.fonts.load) try { document.fonts.load('400 40px "Bangers"', "321Go!"); document.fonts.load('400 40px "Black Han Sans"', RRG.t("sd.getReady") + RRG.t("sd.go")); } catch(e){}
}
root.TPCountIn = { READY: READY, BEAT: BEAT, LONG: LONG, beat: beat, fresh: fresh, open: function(o){
  var el = document.createElement("div"), now = "", asked = "", dead = false; el.className = "ci"; el.hidden = true;
  el.innerHTML = '<div class="ci-shade"></div><div class="ci-stack"><div class="ci-top"><span class="ci-ready"></span><span class="ci-ref"></span></div><div class="ci-lights" aria-hidden="true"><i></i><i></i><i></i></div><div class="ci-num" aria-live="assertive"></div></div><div class="ci-flash"></div>'; o.host.appendChild(el);
  var q = function(s){ return el.querySelector(s); }, anims = [];
  function move(node, frames, opts){ if (!node || !node.animate || o.calm && o.calm()) return; frames = frames.map(function(f){ return Object.assign({ easing: opts.easing || OUT }, f); }); anims.push(node.animate(frames, Object.assign({ fill: "both" }, opts, { easing: "linear" }))); }
  function still(){ anims.forEach(function(a){ try { a.cancel(); } catch(e){} }); anims = []; }
  /* the ten recordings and the letters, as soon as somebody lines up */
  function ahead(){ var l = ko() ? "ko" : "en"; if (asked === l) return; asked = l; letters(); if (root.TPSfx){ TPSfx.preloadVoice(l); TPSfx.preload(["boom"]); } if (root.TPWorldVoice) TPWorldVoice.ready("race"); }
  function say(b, left){ if (root.TPSfx && fresh(b, left)) TPSfx.say(String(b), ko() ? "ko" : "en"); }
  function show(b){
    if (!b){ el.hidden = true; el.classList.remove("is-calm"); el.removeAttribute("data-beat"); still(); q(".ci-num").innerHTML = ""; return; } var first = el.hidden; el.hidden = false; el.setAttribute("data-beat", b); var ref = o.ref ? o.ref() : ""; q(".ci-ready").textContent = RRG.t("sd.getReady"); q(".ci-ref").textContent = ref; q(".ci-ref").hidden = !ref;
    el.querySelectorAll(".ci-lights i").forEach(function(l, i){ l.classList.toggle("on", b !== "ready" && b !== "go" && i < 4 - b); });
    if (first){ still(); move(q(".ci-shade"), [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); move(q(".ci-ready"), [{ transform: "translateX(-60vw) skewX(-20deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2,1.3,.4,1)" });
      move(q(".ci-ref"), [{ transform: "translateX(60vw) skewX(-8deg)", opacity: 0 }, { transform: "skewX(-8deg)", opacity: 1 }], { duration: 480, delay: 110, easing: "cubic-bezier(.2,1.3,.4,1)" }); move(q(".ci-lights"), [{ transform: "translate(0,-70vh)" }, { transform: "translate(0,0)" }], { duration: 560, delay: 200, easing: "cubic-bezier(.3,1.25,.5,1)" }); }
    var n = q(".ci-num"); if (b === "ready"){ n.innerHTML = ""; return; } n.innerHTML = '<span class="' + (b === "go" ? "go" : "") + '"></span>'; n.firstChild.textContent = b === "go" ? RRG.t("sd.go") : b;
    if (b !== "go") return move(n.firstChild, [{ transform: "scale(2.2) rotate(8deg)", opacity: 0, easing: SLAM }, { transform: "scale(.9) rotate(-3deg)", opacity: 1, offset: .5 }, { transform: "scale(1.05) rotate(0)", offset: .75 }, { transform: "scale(1)", opacity: 1 }], { duration: 380, easing: "ease-out" });
    el.classList.toggle("is-calm", !!(o.calm && o.calm())); // less motion: only the word stays, nothing stands before the road
    move(n.firstChild, [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1.18) rotate(-5deg)", opacity: 1, offset: .22 }, { transform: "scale(1) rotate(-3deg)", opacity: 1, offset: .68 }, { transform: "scale(1.7) rotate(-3deg)", opacity: 0 }], { duration: 760, easing: "ease-out" });
    move(q(".ci-flash"), [{ opacity: .5 }, { opacity: 0 }], { duration: 240 }); move(q(".ci-shade"), [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); move(q(".ci-top"), [{ opacity: 1 }, { opacity: 0, transform: "translateY(-40px)" }], { duration: 200 }); move(q(".ci-lights"), [{ transform: "translate(0,0)" }, { transform: "translate(0,-60vh)" }], { duration: 260, delay: 140, easing: "ease-in" }); // sooner away than in Fast & Victorious: the first arch stands behind them
  }
  return { el: el, get beat(){ return now; }, step: function(){
      if (dead) return ""; var left = o.left(); if (left == null){ asked = ""; if (now){ now = ""; show(""); } return ""; } if (left > 0) ahead(); var b = beat(left); if (b === now || b === "go" && !now /* it began without me */) return ""; now = b; show(b); if (!b) return "";
      if (b !== "ready" && b !== "go" && o.play){ o.play("count"); if (root.TPSfx) TPSfx.clip("boom", { gain: .7 }); } say(b, left); return b;
    }, end: function(){ dead = true; still(); el.remove(); } };
} };
})(typeof window !== "undefined" ? window : globalThis);
