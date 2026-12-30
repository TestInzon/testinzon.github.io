/* sound.js — v2.428.0 · the small window at every speaker: Music, Sound effects and (Dec 30, 2026) Voices
   ─────────────────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026, on the speaker in the lobby's bar: "Maybe when selecting
   it, users can select to mute/unmute background OR sfx", and on Impostor's: "Same
   with this speaker button". So a press opens this window, the same one at every
   speaker: the top bar, the lobby's bar, a round, Origin.
     <button data-sound-open>   is all a page writes; the icon and the words on it
                                are drawn by whoever owns the button.
   Its switches are the ones in the panel and in Settings: one state, TPSound
   (sfx.js), so whatever changes shows here at once, and the other way round.
   A ROUND GOES ON UNDER IT. It is one low strip, its switches side by side (two rows on a narrow phone), so it
   hides no word and no face; it takes no focus from a box somebody types in, and
   so leaves a phone's keyboard where it is. It closes with a press elsewhere,
   Escape, the speaker again, or by itself a moment after a choice.
   In Impostor it is the same for everybody: it knows nothing of the round. */
(function(){
  "use strict";
  var WORDS = { group: ["Sound", "소리"], music: ["Music", "음악"], sfx: ["Sound effects", "효과음"], voice: ["Voices", "목소리"] }, ROWS = ["music", "sfx", "voice"];
  var AFTER_MS = 2600, GAP = 8, EDGE = 12, ROOF = 6;
  var box = null, by = null, done = null, going = null, over = false, keys = false;
  function t(k){ return WORDS[k][/^ko/i.test(document.documentElement.lang) ? 1 : 0]; }
  function shown(e){ return !!(e && e.isConnected && e.getClientRects().length); }
  function row(k){ return box.querySelector('[data-sound="' + k + '"]'); }
  function make(){
    box = document.createElement("div");
    box.className = "snd-menu"; box.id = "tpSoundMenu"; box.hidden = true;
    box.setAttribute("role", "dialog");
    box.innerHTML = ROWS.map(function(k){
      return '<label class="switch-row snd-row"><span class="snd-name"></span><input type="checkbox" role="switch" data-sfx-quiet data-sound="' + k + '"></label>';
    }).join("");
    document.body.appendChild(box);
    /* it stands outside every panel, so its presses stay with it */
    ["pointerdown", "click"].forEach(function(n){ box.addEventListener(n, function(e){ e.stopPropagation(); }); });
    /* a press on a row's words switches it without taking the focus, as a label's own way would */
    box.addEventListener("click", function(e){
      if (e.target.tagName === "INPUT") return;
      var r = e.target.closest(".snd-row"); e.preventDefault(); if (r) r.querySelector("input").click();
    });
    box.addEventListener("change", function(e){
      var k = e.target.getAttribute("data-sound"), p = {}; if (!k) return;
      p[k] = e.target.checked; TPSound.set(p);
      if (window.TPSfx) TPSfx.play(e.target.checked ? "toggleOn" : "toggleOff");
      soon();
    });
    box.addEventListener("pointerenter", function(e){ if (e.pointerType === "mouse"){ over = true; clearTimeout(done); } });
    box.addEventListener("pointerleave", function(e){ if (over){ over = false; soon(); } });
  }
  /* a moment after a choice; never under a resting mouse, nor while the keyboard is in it */
  function soon(){ clearTimeout(done); if (!over && !keys) done = setTimeout(function(){ close(false); }, AFTER_MS); }
  function draw(){
    if (!box) return;
    box.setAttribute("aria-label", t("group"));
    ROWS.forEach(function(k){
      var i = row(k), n = i.previousSibling;
      if (n.textContent !== t(k)) n.textContent = t(k);
      if (i.checked !== TPSound[k]()) i.checked = TPSound[k]();
    });
  }
  /* Beside its speaker, over it when that stands low on the screen (over the whole bar,
     clear of Start round), under it when it stands high. A picture of a round (data-sound-open="over") is never covered while
     there is room above it. Always whole on the screen. */
  function place(){
    if (!shown(by)){ close(false); return; }
    var r = by.getBoundingClientRect(), vv = window.visualViewport, vw = document.documentElement.clientWidth;
    var top = (vv ? vv.offsetTop : 0) + EDGE, bottom = (vv ? vv.offsetTop + vv.height : window.innerHeight) - EDGE;
    if (r.bottom < top || r.top > bottom){ close(false); return; }
    var h = box.offsetHeight, w = box.offsetWidth, low = by.getAttribute("data-sound-open") === "over" || (r.top + r.bottom) / 2 > (top + bottom) / 2;
    var bar = low && by.closest(".pg-bar"), roof = bar ? bar.getBoundingClientRect().top : r.top, up = low && roof - GAP - h >= top - EDGE + ROOF;
    var y = up ? roof - GAP - h : Math.min(r.bottom + GAP, bottom - h);
    var x = Math.max(EDGE, Math.min(r.left + r.width / 2 - w / 2, vw - EDGE - w));
    box.style.left = Math.round(x) + "px"; box.style.top = Math.round(Math.max(top - EDGE + ROOF, y)) + "px";
    box.style.transformOrigin = Math.round(r.left + r.width / 2 - x) + "px " + (up ? "100%" : "0");
  }
  function covered(b){ var r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && !b.contains(e) && !box.contains(e); }
  function isOpen(){ return !!by; }
  function open(b, byKey){
    if (!window.TPSound) return;
    if (!box) make();
    if (by && by !== b) by.setAttribute("aria-expanded", "false");
    clearTimeout(going); clearTimeout(done);
    by = b; over = false; keys = !!byKey;
    draw(); box.hidden = false; box.classList.remove("open");
    b.setAttribute("aria-expanded", "true");
    place(); if (!by) return;
    void box.offsetWidth; box.classList.add("open");
    if (byKey) row("music").focus({ preventScroll: true });
    /* the page may move under it, its speaker leave with the screen, or another window come over both */
    (function look(){ if (by !== b) return; if (covered(b)) return close(false); place(); if (by === b) setTimeout(look, 250); })();
  }
  function close(back){
    if (!by) return;
    var b = by; by = null; clearTimeout(done);
    b.setAttribute("aria-expanded", "false");
    if ((back || box.contains(document.activeElement)) && shown(b)) b.focus({ preventScroll: true });
    box.classList.remove("open");
    going = setTimeout(function(){ if (!by) box.hidden = true; }, 180);
  }
  function speaker(e){ return e.target && e.target.closest ? e.target.closest("[data-sound-open]") : null; }
  document.addEventListener("click", function(e){
    var b = speaker(e); if (!b || b.disabled) return;
    if (by === b) close(false); else open(b, e.detail === 0);
  });
  window.addEventListener("pointerdown", function(e){ if (by && !box.contains(e.target) && !by.contains(e.target)) close(false); }, true);
  /* whoever types goes on typing: the press leaves the box its focus */
  window.addEventListener("mousedown", function(e){
    var a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA)$/.test(a.tagName) || a.type === "checkbox") return;
    if (speaker(e) || (box && box.contains(e.target))) e.preventDefault();
  }, true);
  window.addEventListener("keydown", function(e){
    if (!by) return;
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); close(keys); return; }
    if (!box.contains(e.target)) return;
    keys = true; clearTimeout(done);
    if (e.key === "Enter"){ e.preventDefault(); e.target.click(); }
    else if (e.key === "Tab" || /^Arrow/.test(e.key)){
      var back = e.shiftKey || e.key === "ArrowLeft" || e.key === "ArrowUp", to = row(ROWS[ROWS.indexOf(document.activeElement.getAttribute("data-sound")) + (back ? -1 : 1)]);
      e.preventDefault(); if (to) to.focus(); else if (e.key === "Tab") close(true);
    }
  }, true);
  window.addEventListener("scroll", function(){ if (by) place(); }, true);
  window.addEventListener("resize", function(){ if (by) place(); });
  document.addEventListener("tp-sound-change", draw);
  window.TPSoundMenu = { open: open, close: function(){ close(false); }, isOpen: isOpen };
})();
