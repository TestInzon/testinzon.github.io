/* page-sign.js · whoever gives a page of the 13 pages is seen from afar, and says what they give
   ─────────────────────────────────────────────────────────────────
   The owner, 1 Jan 2027: the merchants who give the 13 pages "need to look special and noticeable so users talk to them and realise they are giving something amazing! Maybe an angel halo that appears."
     const G = TPPageSign({ V, host, ver, calm, play, spots, at })      beyond-shops.js      spots() → { place: [x, z, turned] }      at(place) → the merchant there (merchant.js), or nothing yet
        G.hide(place, yes)  its page is on the way to somebody      G.spot(place)  where it floats      G.look()  something may have changed      G.end()
     TPPageSign.words(place, name)   what they say to open a talk: [en, ko]
   From afar a column of golden light; close to them the halo appears over the head with a small chime, they wave, and a bubble says what there is to get. Each says it once as one comes, and again
   only after one was away. Once the page is mine the column is gone, and a quiet halo stays. The picture: page-sign3d.js. Checked by tests/win.mjs and tests/check-v2-win.js */
(function(root){
"use strict";
var NEAR = 15, GONE = 34, LONG = 6.5, W = {
  call:  [["I have a page of Revelation for you!", "요한계시록 한 장을 드릴게요!"], ["Page {n} of 13 is right here for you!", "13장 중 {n} 번째 장이 여기 있어요!"], ["One verse, and this page is yours!", "말씀 한 구절이면 이 장을 드려요!"]],
  callP: ["One verse, and the {p} is yours!", "말씀 한 구절이면 {p}, 바로 드려요!"],
  talk:  ["I keep page {n} of the 13 pages. Say one verse of Revelation, and it’s yours, and the {p} too!", "저는 13장 중 {n} 번째 장을 갖고 있어요. 요한계시록 한 구절을 완성하면 이 장과 함께 ‘{p}’도 드려요!"],
  talkP: ["Your book is full, well done! Say one verse of Revelation, and the {p} is yours too!", "책을 다 모았네요, 잘했어요! 요한계시록 한 구절을 완성하면 ‘{p}’도 드려요!"]
};
var NTH = ["첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "열한", "열두", "열세"];
function fill(w, v){ return w.map(function(s, i){ return s.replace(/\{(\w)\}/g, function(m, k){ var x = v[k]; return x && x.pop ? x[i] : x; }); }); }
function low(s){ return s.charAt(0).toLowerCase() + s.slice(1); }
/* what is given besides the page, in both languages: "gleaner's sheaf" in the middle of a sentence */
function piece(place){ var C = root.TPWorldCore, n = (root.TPWorldNames || {})[C && C.GIVES[place]] || ["", ""]; return [low(n[0]), n[1]]; }
function words(place, full){ var n = root.TPWorldCore.ROAD.indexOf(place) + 1; return fill(W[full ? "talkP" : "talk"], { n: [n, NTH[n - 1]], p: piece(place) }); }
/* which of the calls: another one at each place, the same one there for everybody */
function call(place, full){ var n = root.TPWorldCore.ROAD.indexOf(place) + 1; return full ? fill(W.callP, { p: piece(place) }) : fill(W.call[n % W.call.length], { n: [n, NTH[n - 1]] }); }
root.TPPageSignCore = { W: W, words: words, call: call, NEAR: NEAR, GONE: GONE }; if (typeof document === "undefined") return;
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }

root.TPPageSign = function(o){
  var V = o.V, D = null, going = false, dead = false, t = 9, key = "", said = {}, C = root.TPCallOut({ V: V, host: o.host }) /* one voice at a time (call-out.js) */, wave = 0;
  function world(){ return root.TPWorld; }
  function full(){ return world().pages().length >= root.TPWorldCore.ROAD.length; }
  function list(){ var S = o.spots() || {}, R = root.TPWorldCore.ROAD; return R.filter(function(p){ return !!S[p]; }).map(function(p){ return { place: p, at: S[p], no: R.indexOf(p) + 1, mine: world().has(p) }; }); }
  function look(){ if (!D || !world() || !root.TPShells || !TPShells.known()) return; var L = list(), k = JSON.stringify(L); if (k === key) return; key = k; D.set(L); }
  function get(){ going = true; import("./page-sign3d.js" + o.ver).then(function(m){ if (dead) return; D = m.signs({ V: V, light: V.light, calm: o.calm }); D.lit(function(p, d){ if (d < NEAR + 2) o.play("good", { soft: true }); }); look(); }).catch(function(e){ console.warn("page sign", e); setTimeout(function(){ going = false; }, 15000); }); }
  function busy(){ return !!(root.TPFloat && TPFloat.now) || (o.busy && o.busy()); }
  function mine(){ return C.now && C.now.by === "page" ? C.now : null; }
  function step(dt){
    if (dead) return; if (!D){ if (!going && V.beyond && V.beyond.ready) get(); return; } D.step(dt); if ((t += dt) > .5){ t = 0; look(); near(); }
  }
  /* who is close: they look up and wave, and say it once */
  function near(){
    var m = V.G.me, best = null; if (!m) return; D.all.forEach(function(e, p){ var d = Math.hypot(m.x - e.at[0], m.z - e.at[1]); if (d > GONE) delete said[p]; if (!e.mine && d < NEAR && (!best || d < best.d)) best = { p: p, d: d, e: e }; });
    var now = mine(), T = C.T; if (now && (!best || best.p !== now.p || T > now.till || busy())) C.hush("page"); if (!best || busy()) return; var M = o.at(best.p), K = M && M.made(); if (!K || !K.root.visible) return;
    if (!said[best.p] && Math.abs((m.y === undefined ? 0 : m.y) - V.map.height(best.e.at[0], best.e.at[1])) < 6){ said[best.p] = 1; C.say({ by: "page", p: best.p, K: K, at: best.e.at, till: T + LONG, w: call(best.p, full()) }); K.hello(); wave = T; } else if (T - wave > 7 && best.d > 3){ wave = T; K.hello(); }
  }
  V.also.push(step); function changed(){ t = 9; } if (root.TPShells && TPShells.onChange) TPShells.onChange(changed);
  return { look: changed, hide: function(p, yes){ if (D) D.hide(p, yes); }, spot: function(p){ return D && D.spot(p); }, get signs(){ return D; }, get says(){ return mine(); }, end: function(){ dead = true; var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); if (D) D.end(); C.end(); } };
};
root.TPPageSign.words = words;
})(typeof window !== "undefined" ? window : globalThis);
