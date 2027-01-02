/* square-open.js · what one sees while 13 Overworld opens: a picture of Village Square as it is right now, by day or by night, and a bar that tells how far it really is
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Redo loading page with loading bar and the screenshot bc the 3d logo was updated".
   · The picture is taken in the real world from EYE, by tools/square-picture.mjs. The world opens at that very spot and then glides over to whoever plays (V.from in square-walk.js), so nothing jumps.
   · The bar: FILES are the files the world opens with and their weight in KB on the way here (written by the same command). Whatever has come counts (LINE of the whole bar), and three steps that need no line:
     the page's own parts are read, the place is built, one stands in it, the stalls and trees stand too (STEP). It never goes back, and between two of them it goes on more and more slowly.
     It moves on the screen's own clock (an animation of transform), so it doesn't stand still while the place is being built.
     TPOpening.step("read" "made" "me" "full")      TPOpening.done(f)   full; f() runs as it gets there      TPOpening.say(words)   a line under it; "" takes it away      TPOpening.end()
   Checked by tests/check-v2-square-picture.js (is the picture still today's?) and tests/world-opening.mjs (the bar, the change into the world). */
(function(root){
"use strict";
var EYE = [[7.6, 5.6, 11.5], [-.6, 1.1, -1]], FRIENDS = [["koala", .25, 3.3, .73], ["turtle", 2.9, 1.55, .44], ["cockatoo", 5.9, -.1, .15], ["wombat", 2.15, -3.6, .3]], /* where the sheet with the bar lies on the pictures, of all sizes of screen together: from left, from above, to right. There only paving is to be seen (the main chat, 30 Dec 2026: it had lain over a villager, and his feet looked out below) */ FREE = { wide: [.2, .755, .8], tall: [.08, .755, .92] };
/*FILES*/var FILES = {"square.w3d.gz":860,"homes.gz":391,"app-common.js":211,"village-things.gz":182,"three-0.160.0.module.min.js":164,"me.glb.gz":148,"me.webp":120,"open.webp":75,"square.js":69,"strokes.webp":68,"app.css":62,"shells.js":50,"trees.gz":45,"characters3d.js":32,"ride-core.js":28,"square-walk.js":26,"characters3d-own.js":23,"bell.js":20,"sfx.js":19,"move-core.js":18,"float.js":16,"world-map.js":16,"square-move.js":16,"house-show3d.js":16,"cosy.css":16,"character.js":15,"status.js":15,"walk3d.js":15,"leave-seat.js":13,"square3d.js":13,"world-still.js":13,"world-shadow.js":12,"together3d.js":12,"ride-ui.js":11,"world.js":11,"characters3d-wear.js":11,"one-app.js":10,"conn.js":10,"world-water.js":10,"music.js":9,"near.js":9,"world-screen.js":9,"painted3d.js":9,"square-net.js":8,"world-ground.js":8,"ahead.js":8,"soft.js":7,"one-lobby.js":7,"session-menu.js":7,"way-back.js":7,"way-lead.js":7,"feelings.js":7,"energy.js":7,"together-moves.js":7,"village-painted.js":7,"world-weather.js":7,"world-screen.css":7,"shell-pills.css":7,"backdrop.js":6,"device.js":6,"open-lobby.js":6,"own-moves.js":6,"mountain-slide.js":6,"village-houses.js":6,"icons.css":6,"visit.css":6,"square.css":6,"handbook.js":5,"homescreen.js":5,"world-songs.js":5,"lens.js":5,"podium3d-kit.js":5,"characters3d-fur.js":5,"world-life.js":5,"status.css":5,"character.css":5,"handbook.css":5,"world-map.css":5,"world-songs.css":5};/*END*/
var LINE = .78, STEP = { read: .03, made: .07, me: .04, full: .06 }, W = { name: ["13 Universe", "13 유니버스"], busy: ["Opening", "여는 중"], slow: ["Taking a little longer this time. It opens much faster the next time.", "이번에는 조금 더 걸려요. 다음에는 훨씬 빨리 열려요."] };
/* one name for the same thing on every level of graphics, and for whichever of the ten one plays */
function key(u){ return u.replace(/[?#].*$/, "").replace(/^.*\/characters3d\/[a-z]+(-lite)?\.(glb\.gz|webp)$/, "me.$2").replace(/^.*\//, "").replace(/-(light|lite|s)(?=\.)/, "").replace(/-(wide|tall)-(day|night)(?=\.)/, ""); }
/* the whole bar: all files are here once the place is built, whatever this device didn't need */ function much(names, F, when){ var p = LINE * (when.made ? 1 : weigh(names, F)); Object.keys(STEP).forEach(function(k){ if (when[k]) p += STEP[k]; }); return p; }
/* how much of the files is here: 0 to 1, by weight */
function weigh(names, F){ var all = 0, has = 0, seen = {}; names.forEach(function(n){ seen[key(n)] = 1; }); Object.keys(F).forEach(function(k){ all += F[k]; if (seen[k]) has += F[k]; }); return all ? has / all : 0; }
if (typeof module !== "undefined"){ module.exports = { EYE: EYE, FRIENDS: FRIENDS, FREE: FREE, FILES: FILES, STEP: STEP, LINE: LINE, much: much, W: W, key: key, weigh: weigh }; return; }

var el = document.getElementById("sqOpen"), img = document.getElementById("sqStill"); if (!el || !img){ root.TPOpening = { EYE: EYE, when: {}, step: function(){}, done: function(f){ f(); }, say: function(){ return false; }, end: function(){}, now: function(){ return 1; } }; return; }
var names = [], when = {}, at = 0, over = false, run = null, slow = 0, said = "", calm = !!(root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
function ko(){ try { var r = typeof RRG !== "undefined"; return (r ? RRG.langPref() : localStorage.getItem("tp_lang")) === "ko" || !r && document.documentElement.lang === "ko"; } catch(e){ return document.documentElement.lang === "ko"; } }
function l(p){ return p[ko() ? 1 : 0]; }
var still = root.TP_STILL || "assets/square/open-wide-day.webp?v=2"; img.src = still; if (/night/.test(still)) img.classList.add("dark");      // chosen and asked for in the page's head already
var bar = el.querySelector(".so-bar"), fill = el.querySelector(".so-go"), face = el.querySelector(".so-me"), line = el.querySelector(".so-say");
function words(){ el.querySelector("b").textContent = l(W.name); bar.setAttribute("aria-label", l(W.busy)); line.textContent = said && (Array.isArray(said) ? l(said) : said); }
/* from where it stands to `to`, and on from there ever more slowly towards `on` */
function go(to, on, ms){ var long = when.made ? 5000 : 20000;      // the last steps are short ones
  var x = run ? now() : 0; to = Math.max(to, x, at); at = to; bar.setAttribute("aria-valuenow", Math.round(to * 100)); if (run) run.forEach(function(a){ a.cancel(); });
  var K = [{ transform: "translateX(" + (x - 1) * 100 + "%)", easing: "cubic-bezier(.3,.6,.4,1)" }, { transform: "translateX(" + (to - 1) * 100 + "%)", offset: on > to ? ms / long : 1, easing: "cubic-bezier(.12,.32,.6,.88)" }]; if (on > to) K.push({ transform: "translateX(" + (on - 1) * 100 + "%)" });
  run = [fill, face].map(function(e){ return e.animate(K, { duration: on > to ? long : ms, fill: "forwards" }); });
}
function now(){ var m = /matrix\(([^)]+)\)/.exec(getComputedStyle(fill).transform), w = fill.offsetWidth; return m && w ? Math.max(0, Math.min(1, 1 + parseFloat(m[1].split(",")[4]) / w)) : at; }
function count(){ if (over) return; var p = much(names, FILES, when); if (p > at + .004) go(p, p + (1 - p) * (when.made ? .75 : .4), 420); }
function saw(L){ L.forEach(function(e){ names.push(e.name); }); count(); }
var eyes = null; try { eyes = new PerformanceObserver(function(l){ saw(l.getEntries()); }); eyes.observe({ type: "resource", buffered: true }); } catch(e){ saw(performance.getEntriesByType("resource")); }
function me(){ if (face.dataset.me || typeof RRG === "undefined" || !root.rrgCachedIdentity) return; var i = RRG.identity() || rrgCachedIdentity(); if (!i || !i.avatarId) return; face.dataset.me = 1; face.firstElementChild.innerHTML = avatarHTML(i); }
function end(){ if (!el.isConnected) return; over = true; clearTimeout(slow); if (eyes) eyes.disconnect(); document.removeEventListener("tp-lang-change", words); el.classList.add("off"); setTimeout(function(){ el.remove(); }, calm ? 0 : 420); }
words(); go(0, .12, 1); document.addEventListener("tp-lang-change", words); document.addEventListener("DOMContentLoaded", function(){ words(); me(); }); if (root.TPCosy) TPCosy.seal(el);
slow = setTimeout(function(){ if (!over && !said){ said = W.slow; words(); } }, 9000);
root.TPOpening = {
  EYE: EYE, when: when, step: function(k){ if (over) return; me(); when[k] = performance.now(); count(); },
  done: function(f){ if (over) return void f(); over = true; go(1, 1, calm ? 1 : 260); var g = false, h = function(){ if (!g){ g = true; f(); } }; run[0].finished.then(h, h); setTimeout(h, 700); },
  say: function(t){ if (!el.isConnected || el.classList.contains("off")) return false; said = t; words(); return true; }, end: end, now: function(){ return el.isConnected ? now() : 1; }
};
})(typeof window !== "undefined" ? window : globalThis);
