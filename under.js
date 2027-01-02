/* under.js · diving anywhere in the world's water, the page's part: the button, the eye, the air
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "Users should never feel inhibited to do anything", "Allow swimmers like lumi paddy and finn to swim faster and dive without helmet"; the day
   before: "They would not have unlimited dive because they have lungs". So whoever swims where it is deep enough gets the blue button "Dive", no window and no question. Lumi, Paddy and
   Finn go as they are, the others with the glass helmet, which is there by itself. The round button goes up while it is held. The air lasts for minutes and is
   shown only once it runs low; without any left one drifts up and steers on. Nothing is lost.
   How one moves under water: move-core.js, mode "dive". The picture: under3d.js. The reef with its pearls is a place of its own (reef.js).
     const D = TPUnder({ V, host, near, lang, calm, play, say(words, ms), rides(), ver })       D.on  am I under water      D.step(dt)      D.end()
   Checked by tests/check-v2-dive.js and tests/dive.mjs. */
(function(root){
"use strict";
var AIR = { own: 300, helmet: 180, low: 15, fill: 200 };      // seconds, the same as in the reef (reef-core.js)
var W = { dive: ["Dive", "잠수하기"], up: ["Up", "위로"], how: ["Hold Up to rise", "위로를 누르고 있으면 올라가요"], low: ["Time for a breath! Go up when you like.", "숨 쉴 때가 됐어요! 위로 올라가요."], empty: ["Up you float for a breath.", "숨 쉬러 둥실 떠올라요."], air: ["Air", "공기"] };
var ICON = "<path d='M4 6.500c1.400 1 2.600 1 4 0s2.600-1 4 0 2.600 1 4 0 2.600-1 4 0'/><path d='M12 10.500v9M7.500 15.500l4.500 4.500 4.500-4.500'/>", RISE = "<path d='M12 20V6M6.500 11.200L12 5.600l5.500 5.600'/><circle cx='5' cy='18.500' r='1.300'/><circle cx='19' cy='16.500' r='1.300'/><circle cx='18' cy='21' r='.8'/>", BUB = "<circle cx='9' cy='14.500' r='5'/><circle cx='17.500' cy='7' r='3'/><circle cx='18' cy='17.500' r='1.700'/>";
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
function turnTo(a, b){ var d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }
root.TPUnder = function(o){
  var V = o.V, T = root.TPMove, H = V.moves.ground_, air = AIR.own, full = AIR.own, low = false, dead = false, P3 = null, getting = null, was = false, breath = 2, told = false, bar = null, helms = new Map(), M3 = null, dist = 5;
  function l(p){ return p[o.lang() === "ko" ? 1 : 0]; }
  function me(){ return V.G.me; } function mode(p){ return p && p.mv && p.mv.s ? p.mv.s.mode : ""; }
  function room(p){ return T.deep(H, p.x, p.z) > T.M.room; }
  /* the picture's part comes when somebody first swims, so it is there when they dive */
  function fetched(){ return getting || (getting = Promise.all([import("./under3d.js" + (o.ver || "")), import("./helmet3d.js" + (o.ver || ""))]).then(function(m){ if (dead) return null; M3 = m[1]; return m[0].underwater({ S: V.S, P: V.P, place: "village", u: V.shared, light: V.light, calm: o.calm(), bed: H.bed, level: H.level }); }).then(function(u){ if (!u) return null; /* its drawings are put together on the side, or the first dive would show a world half blue */ return TPGL.ready(V.gl, u.group, V.cam, V.S, 5000, function(){ return dead; }).then(function(){ return u; }, function(){ return u; }); }).then(function(u){ if (dead && u) u.end(); else P3 = u; return P3; }).catch(function(e){ console.warn("under", e); setTimeout(function(){ getting = null; }, 8000); return null; })); }
  o.near.add({ id: "under", air: true, far: function(){ return 0; }, icon: ICON, word: W.dive, can: function(){ var p = me(); return mode(p) === "swim" && !p.riding && room(p); }, go: function(){ V.moves.dive(); } });

  /* ── the eye ── behind whoever dives, below the surface as they are, over the bed; nearer where the bank would stand between */
  function view(C, p, dt, K){
    if (K.eyes || K.shot || mode(p) !== "dive" || p !== me()) { dist = 5; if (K.soon) K.soon = 0; return null; } K.soon = .5; K.held += dt; if (K.held > 1.4 && Math.hypot(p.vx, p.vz) > .8 && !o.calm()){ var e = turnTo(K.to.yaw, p.q + Math.PI); if (Math.abs(e) < 2.5) K.to.yaw += e * (1 - Math.exp(-dt * .8)); }
    var h = o.calm() ? 1 : 1 - Math.exp(-dt * 10); K.yaw += turnTo(K.yaw, K.to.yaw) * h; K.pitch += (K.to.pitch - K.pitch) * h; K.k += (K.to.k - K.k) * h;
    K.to.pitch = Math.max(K.to.pitch, -.34); /* no further than the eye goes down here, or the finger had to come all the way back */ var top = H.level(p.x, p.z) - .34, ax = p.x + (p.ax || 0), az = p.z + (p.az || 0), ay = Math.min(top - .1, (p.mv.cam == null ? p.y : p.mv.cam) + .85), want = 4.9 * clamp(K.k, .45, 2) * (C.aspect < 1 ? 1.36 : 1), y, r, b, n = Math.sin(K.yaw), c = Math.cos(K.yaw), pitch = clamp(K.pitch - .08, -.4, 1.2), cp = Math.cos(pitch), sp = Math.sin(pitch), d = want;
    for (r = .8; r < want + .3; r += .3){ b = H.bed(ax + n * cp * r, az + c * cp * r); y = Math.min(top, ay + sp * r); if (b < -90 || b + .4 > y && b + .4 > top - .3){ d = Math.max(1.3, r - .6); break; } }
    dist += (d - dist) * (1 - Math.exp(-dt * (d < dist ? 14 : 2.6))); y = ay + sp * dist; b = H.bed(ax + n * cp * dist, az + c * cp * dist); y = Math.min(top, Math.max(y, (b < -90 ? top - 1 : b) + .5)); return { eye: [ax + n * cp * dist, y, az + c * cp * dist], at: [ax, ay, az] };
  }
  if (!V.look.deep) (function(){ var before = V.look.view, L = V.look.deep = { view: null }; V.look.view = function(C, p, dt, K){ return L.view && L.view(C, p, dt, K) || (before ? before(C, p, dt, K) : null); }; })();
  V.look.deep.view = view;

  /* ── the helmet ── for everybody without fins, mine and the others', as long as they are under water; it is kept for the next time */
  function drop(id){ var h = helms.get(id); h.root.removeFromParent(); h.gone.forEach(function(x){ x.dispose(); }); helms.delete(id); }
  function helmets(){ V.G.people.forEach(function(p, id){ if (!p || !p.w) return; var h = helms.get(id), yes = mode(p) === "dive" && !p.mv.s.fin; if (h && h.w !== p.w){ drop(id); h = null; } if ((yes || p === me() && mode(p) === "swim" && !p.mv.s.fin) && !h && M3 && p.w.bones && p.w.bones.head){ var L = [], e = M3.helmet(p.w, function(x){ L.push(x); return x; }); p.w.bones.head.add(e.root); helms.set(id, h = { root: e.root, gone: L, w: p.w }); } if (h) h.root.visible = yes; }); helms.forEach(function(h, id){ if (!V.G.people.get(id)) drop(id); }); }

  /* the air, seen only when it matters */
  function meter(show){ if (!show){ if (bar) bar.hidden = true; return; } if (!bar){ bar = document.createElement("div"); bar.className = "un-air"; bar.setAttribute("role", "meter"); bar.setAttribute("aria-valuemin", "0"); bar.setAttribute("aria-valuemax", "100"); bar.innerHTML = "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' aria-hidden='true'>" + BUB + "</svg><span><i></i></span>"; o.host.appendChild(bar); } bar.hidden = false; bar.setAttribute("aria-label", l(W.air)); var a = clamp(air / 45, 0, 1); bar.querySelector("i").style.transform = "scaleX(" + a.toFixed(3) + ")"; bar.setAttribute("aria-valuenow", Math.round(air / full * 100)); bar.classList.toggle("low", air <= AIR.low); }
  function step(dt){
    if (dead) return; var p = me(); if (!p) return; var m = mode(p), on = m === "dive"; if (m === "swim" || on) fetched(); helmets();
    if (on !== was){ was = on; o.host.classList.toggle("under", on); if (on){ full = p.mv.s.fin ? AIR.own : AIR.helmet; air = Math.min(air, full); breath = .1; if (V.water && V.water.ripple) V.water.ripple(p.x, p.z, 1, 2.6); if (!told){ told = true; o.near.say(W.how, { hint: "under", by: "jump", ms: 4200, can: function(){ return was; } /* up again, the button says Jump and the words go with it */ }); } if (root.TPSfx && TPSfx.amb) TPSfx.amb("k-dive-sea", .5, 12); } else { V.moves.tired = false; if (root.TPSfx && TPSfx.amb) TPSfx.amb(null, 0); if (low){ low = false; o.say(""); } } }
    if (on){
      if (p.mv.s.y > H.level(p.x, p.z) - T.M.chin - .15) air = Math.min(full, air + AIR.fill * dt); else air = Math.max(0, air - dt); if (air <= AIR.low && !low){ low = true; o.play("diveLow"); o.say(l(W.low), 4200); } if (!air && !V.moves.tired){ V.moves.tired = true; o.say(l(W.empty), 3800); } if (V.moves.tired && air > full * .5) V.moves.tired = false; if (air > AIR.low * 2) low = false;
      if (P3 && (breath -= dt * (Math.hypot(p.vx, p.vz) > .8 ? 1.6 : 1)) < 0){ breath = 3.8; P3.blow(p.x + Math.sin(p.q) * .5, p.y + 1, p.z + Math.cos(p.q) * .5, .05, V.light ? 4 : 8, .22); o.play("diveBreath"); }
      var v = Math.hypot(p.vx, p.vz); if (P3 && !V.light && v > 1.2 && Math.random() < dt * 5) P3.blow(p.x - Math.sin(p.q) * .8, p.y + .6, p.z - Math.cos(p.q) * .8, .022, 1, .4);
    } else air = Math.min(full, air + AIR.fill * dt);
    meter(on && air < 45);
    if (P3){ var E = V.look.eye_; P3.step(dt, { eye: [E.x, E.y, E.z], cam: V.cam, at: on ? [p.x, p.y, p.z] : null, day: V.time, high: V.gl.domElement.height }); }
  }
  V.also.push(step);
  return { get on(){ return was; }, get air(){ return air; }, set air(x){ air = x; }, get P3(){ return P3; }, ready: fetched, step: step, end: function(){ if (dead) return; dead = true; var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); if (V.look.deep.view === view) V.look.deep.view = null; o.near.drop("under"); helms.forEach(function(h, id){ drop(id); }); if (P3) P3.end(); if (bar) bar.remove(); o.host.classList.remove("under"); if (was && root.TPSfx && TPSfx.amb) TPSfx.amb(null, 0); } };
};
root.TPUnder.W = W; root.TPUnder.AIR = AIR; root.TPUnder.RISE = RISE; if (typeof module !== "undefined") module.exports = { W: W, AIR: AIR };
})(typeof window !== "undefined" ? window : globalThis);
