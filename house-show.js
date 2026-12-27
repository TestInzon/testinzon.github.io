/* house-show.js — v2.416.0 · My house: a show for whatever has just been bought, and silly poses at a press.
   The owner, 25 Dec 2026: "when the user purchases something, there can be an animation where it showcases and celebrates
   the new purchase? with music and all", "and maybe a funny showcase button where the user poses with their new stuff?"
     TPHouseShow.play(o)    house.js calls it once the purchase is in the account, never before; o: who, kind (col, acc, ride, thing),
                            say, name, tag, dye, big, go, view, canvas, h3, piece, still (pictures for a device without 3D), done
     TPHouseShow.pose(o)    who, h3, view
     TPHouseShow.ready(h3)  fetched and drawn once out of sight, so that a press is answered at once
   Nothing here buys, owns or keeps anything: whoever closes the page in the middle has it all the same.
   A picture of a pose to save or send is not built; the button's row has room for it. */
(function(){
  "use strict";
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  var BEAT = 60 / 104, WHEN = { col: [BEAT, 3.3, 3.6], acc: [2 * BEAT, 4.9, 5.2], ride: [3 * BEAT, 6.1, 7.4], thing: [2 * BEAT, 4.9, 5.2] };   // the light comes on, the house comes back, the music is over (seconds; house-show3d.js has the same)
  var mod = null, G = null, of = null, cur = null, poseT = 0, flat = 0, asked = 0;
  function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function sting(who, kind, gain){ return !!window.TPSfx && TPSfx.clip("hs-" + who + (kind ? "-" + (kind === "thing" ? "acc" : kind) : ""), { gain: gain || 0.95 }); }
  function hush(who){ if (window.TPSfx) ["pose", "col", "acc", "ride"].forEach(function(k){ TPSfx.stopClip("hs-" + who + "-" + k); }); }
  function ready(h3){
    if (!h3) return Promise.resolve(null);
    if (of === h3 && G) return Promise.resolve(G);
    mod = mod || import("./house-show3d.js" + VER).catch(function(e){ mod = null; throw e; });
    return mod.then(function(m){ if (of !== h3 || !G){ var g = m.stage(h3); of = h3; G = g; g.warm().catch(function(){}); } return G; });
  }
  function soon(p, ms){ return Promise.race([p, new Promise(function(ok){ setTimeout(function(){ ok(null); }, ms); })]).catch(function(e){ console.warn("house show", e); return null; }); }
  function sounds(){ return !!window.TPSfx && TPSfx.enabled(); }

  function play(o){
    if (cur) cur.end(true);
    poseEnd();
    var el = document.createElement("div"), back = o.canvas && o.canvas.nextSibling, home = o.canvas && o.canvas.parentNode, W = WHEN[o.kind], over = false, begun = 0, T = [], still = calm();
    el.className = "hs-show"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", o.say + " " + o.name);
    if (o.dye) el.style.setProperty("--hs-col", o.dye);
    el.innerHTML = '<div class="hs-flat" aria-hidden="true"></div><div class="hs-show-flash" aria-hidden="true"></div><div class="hs-show-name"><small>' + escapeHTML(o.say) + "</small><b>" + (o.dye ? '<i class="hs-show-dye"></i>' : "") + escapeHTML(o.name) + "</b>" +
      (o.tag ? '<span class="hs-tag ' + o.tag[0] + '">' + escapeHTML(o.tag[1]) + "</span>" : "") + '</div><button type="button" class="hs-show-go">' + escapeHTML(o.go) + "</button>";
    document.body.appendChild(el); document.documentElement.classList.add("hs-showing");
    el.lastChild.focus({ preventScroll: true });
    function size(){ if (el.classList.contains("is-3d")) o.h3.size(el.clientWidth, el.clientHeight); }
    function end(early){
      if (over) return; over = true; T.forEach(clearTimeout); window.removeEventListener("resize", size); document.removeEventListener("keydown", key, true);
      if (G && of === o.h3) G.stop();
      if (el.classList.contains("is-3d") && home){ home.insertBefore(o.canvas, back && back.parentNode === home ? back : null); }
      el.classList.add("out"); document.documentElement.classList.remove("hs-showing"); cur = null;
      setTimeout(function(){ el.remove(); }, still ? 0 : 360);
      if (early) hush(o.who), TPSfx && TPSfx.stopClip("hs-grand");
      o.done(early ? 0 : Math.max(0, (W[2] - W[1]) * 1000));   // the last of the music may ring over the house
    }
    function key(ev){ if (ev.key === "Tab"){ ev.preventDefault(); return; } if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.repeat) return; if (/^(Escape|Enter| |Spacebar)$/.test(ev.key)){ ev.preventDefault(); ev.stopPropagation(); press(); } }
    // the press that bought it may be a double one: the first half second belongs to the show
    function press(){ if (begun && Date.now() - begun > 550) end(true); }
    el.addEventListener("click", function(ev){ ev.stopPropagation(); press(); });
    document.addEventListener("keydown", key, true); window.addEventListener("resize", size);
    cur = { end: end };
    function begin(g){
      if (over) return; begun = Date.now(); var land = still ? 0 : W[0] * 1000;
      if (g){ el.insertBefore(o.canvas, el.firstChild); el.classList.add("is-3d"); size();
        try { g.show({ kind: o.kind, col: o.dye, piece: o.piece, big: o.big, place: o.place, thing: o.thing }); } catch(e){ console.warn("house show", e); g.stop(); home.insertBefore(o.canvas, back); el.classList.remove("is-3d"); g = null; } }
      if (!g){ el.classList.add("is-flat"); paper(el.querySelector(".hs-flat"), o); }
      if (!sting(o.who, o.kind) && sounds()) TPSfx.play("reveal"); if (o.big > 2) TPSfx && TPSfx.clip("hs-grand", { gain: 0.6 });
      T.push(setTimeout(function(){ el.classList.add("lit"); if (o.lit) o.lit(); }, land), setTimeout(function(){ end(false); }, W[1] * 1000));
    }
    (o.h3 ? soon(ready(o.h3).then(function(g){ return Promise.resolve(o.h3.stage().ready).then(function(){ return o.h3.stage().who ? g : null; }); }), 1200) : Promise.resolve(null)).then(begin);
    return el;
  }
  // no 3D: the picture of it with paper flying from behind
  function paper(box, o){
    var h = "", C = [o.dye || "#ffd23f", "#ffffff", "#f4695c", "#4fcfa0", "#4aa8ec", "#ffd23f"]; if (o.dye) C = [o.dye, "#ffffff", o.dye, "#ffd23f"];
    for (var i = 0; i < 34; i++){ var a = i / 34 * 6.283 + (i % 3) * 0.2, d = 34 + i * 7 % 30; h += '<i style="background:' + C[i % C.length] + ";--x:" + Math.round(Math.cos(a) * d) + "vmax;--y:" + Math.round(Math.sin(a) * d * 0.8 + 12) + "vmax;--r:" + (i * 97 % 900) + "deg;--d:" + (i % 5) * 0.05 + 's"></i>'; }
    box.innerHTML = h + '<div class="hs-flat-pic ' + (o.kind === "ride" ? "wide" : o.kind === "thing" ? "thing" : "round") + '"></div>'; var pic = box.lastChild;
    o.still.forEach(function(src){ var m = new Image(); m.alt = ""; m.src = src; pic.appendChild(m); });
  }

  // ── A pose ──
  function poseEnd(){ clearTimeout(poseT); poseT = 0; if (G && G.on() && !cur) G.stop(); }
  function snap(view){ var f = view.querySelector(".hs-snap"); if (!f){ f = document.createElement("div"); f.className = "hs-snap"; f.setAttribute("aria-hidden", "true"); view.appendChild(f); } f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); }
  function pose(o){
    if (cur) return; var n = ++asked, still = calm();
    clearTimeout(poseT);
    function go(g){
      if (n !== asked || cur) return;      // pressed again meanwhile: only the last one counts
      hush(o.who); var got = sting(o.who, "pose", 0.9); if (!got && sounds()) TPSfx.play("toggleOn");
      if (g) g.pose(); else { var k; do { k = 1 + Math.floor(Math.random() * 5); } while (k === flat); flat = k; o.view.setAttribute("data-flat", k); }
      if (!still) setTimeout(function(){ if (n === asked) snap(o.view); }, BEAT / 2 * 1000 - 60);
      poseT = setTimeout(function(){ poseT = 0; if (n !== asked) return; o.view.removeAttribute("data-flat"); if (o.done) o.done(); }, 2700);
    }
    if (o.h3 && of === o.h3 && G) go(G); else if (o.h3) soon(ready(o.h3), 2500).then(go); else go(null);
  }
  window.TPHouseShow = { play: play, pose: pose, poseEnd: poseEnd, ready: ready, on: function(){ return !!cur; }, posing: function(){ return !!poseT; } };
})();
