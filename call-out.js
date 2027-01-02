/* call-out.js · whoever stands in the world and has something for me says so as I come near: one bubble beside the head, one voice at a time
   ─────────────────────────────────────────────────────────────────
     const C = TPCallOut({ V, host })      the same one for everybody in this world (V.callOut), whoever asks first makes it
        C.say({ by, p, K, at: [x, z], till, w: [en, ko], high })      by, p: who speaks for whom · K: the body (root, height) · till: C.T at which it goes
        C.now   who speaks just now, or null      C.hush(by)   enough; by: only if it is theirs      C.T   seconds since it was made      C.end()
   While a line of words of the world's own lies where the bubble would be ("You're there: The lake", over "Page 13 is right here for you!", 3 Jan 2027), the bubble rests and its time waits: it comes once the line has gone.
   Made from page-sign.js, where the 13 pages' merchants call (1 Jan 2027); jobs.js lets whoever has a job call the same way (2 Jan 2027). The bubble's look: visit.css. */
(function(root){
"use strict";
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
root.TPCallOut = function(o){
  var V = o.V; if (V.callOut) return V.callOut; var now = null, tag = null, T = 0, a = null, b = null, rest = false, line = null, lineT = 0;
  function hush(by){ if (now && (!by || now.by === by)){ now = null; rest = false; if (tag) tag.hidden = true; } }
  /* where the line of words lies just now, in this view, or null */
  function lying(){ var t = performance.now(); if (t - lineT < 120) return line; lineT = t; line = null; var e = o.host.querySelector(".vl-line"); if (!e || !e.classList.contains("on")) return null; var r = e.getBoundingClientRect(), h = o.host.getBoundingClientRect(); return line = r.width ? [r.left - h.left - 4, r.top - h.top - 4, r.right - h.left + 4, r.bottom - h.top + 4] : null; }
  function step(dt){ if (!rest) T += dt; if (now) draw(); }
  function draw(){
    var h = o.host, w = h.clientWidth, H = h.clientHeight, s = now.w[ko() ? 1 : 0], K = now.K, y0 = V.map.height(now.at[0], now.at[1]), tall_ = K.height || K.high || 1.2; if (!tag){ var box = h.querySelector(".vl-tags") || h; tag = document.createElement("div"); tag.className = "vl-tag speaks pg-tag"; tag.innerHTML = '<div class="vl-says"></div>'; box.appendChild(tag); }
    if (tag._s !== s){ tag._s = s; tag.firstChild.textContent = s; tag.firstChild._tail = null; tag._k = ""; } a = a || K.root.position.clone(); b = b || a.clone();
    /* beside the head and not over it: the halo, the page and the golden sign hang there */
    V.ground.show(now.at[0], y0 + tall_ * .80, now.at[1], a).project(V.cam); var x = (a.x + 1) / 2 * w, y = (1 - a.y) / 2 * H, see = a.z < 1 && x > 0 && x < w && y > 0 && y < H && V.time !== undefined; if (tag.hidden !== !see) tag.hidden = !see; if (!see){ rest = false; return; }
    V.ground.show(now.at[0], y0 + tall_ * 1.8, now.at[1], b).project(V.cam); var tall = Math.abs((1 - b.y) / 2 * H - y), side = x < w / 2 ? 1 : -1, gap = Math.max(24, Math.min(70, tall * .36)), room = (side > 0 ? w - x : x) - gap - 10, most = Math.round(Math.max(118, Math.min(250, room)) / 6) * 6;
    if (tag._k !== s + w + most){ tag._k = s + w + most; tag.firstChild.style.maxWidth = most + "px"; tag._w = tag.offsetWidth; tag._h = tag.offsetHeight; } var hw = tag._w / 2, X = Math.max(hw + 8, Math.min(w - hw - 8, x + side * (hw + gap))), Y = Math.max(70 + tag._h, y - tall * .10 + tag._h * .2);
    var li = lying(), was = rest; rest = !!li && (rest || X + hw > li[0] && X - hw < li[2] && Y > li[1] && Y - tag._h < li[3]); if (rest !== was || tag._r !== rest){ tag._r = rest; tag.classList.toggle("under", rest); }
    var q = "translate(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px) translate(-50%,-100%)"; if (tag._at !== q) tag.style.transform = tag._at = q; if (root.TPTail) TPTail.head(tag.firstChild, [X, Y], [[x, y, tall * .12]], w);
  }
  V.also.push(step);
  return V.callOut = { say: function(x){ now = x; draw(); }, hush: hush, get now(){ return now; }, get T(){ return T; }, end: function(){ hush(); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); if (tag) tag.remove(); tag = null; V.callOut = null; } };
};
})(window);
