/* hall-inside.js · in and out of Stamp's hall, and the twelve golden accessories taken from their places
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Users who have 13 pages can go in and out of the building freely. Those without cannot go inside yet"; "they can enter and the door opens to collect the accessories".

     const I = TPHallInside({ V, near, host, ver, calm, riding, me, down, act, door })      door: hall-door.js, whose doorstep it is; down([x, z, q]) sets me down somewhere (square.js)
     I.ready()      gets the room ready on the side, once somebody with all thirteen pages is near
     I.enter()      through the light to the inside       I.leave()  and out again       I.in  am I inside       I.step(dt)       I.end()
   One walks in and out through the doorway itself, or with the button. Ten blessings stand along the sides, the seat on the throne and the crown of life on the great stone; each is taken with one
   button and is in the account at once (TPWorld.take). The crown comes last: with it the film goes on from where the crown comes down (blessings.js). Whoever took one finds its light there and can
   read about it again. The picture and the ground: world-hall.js. Checked by tests/check-v2-door-recite.js and tests/hall-inside.mjs */
(function(root){
"use strict";
var FAR = 5000, OUT = 18.55, ICONS = { take: "<path d='M12 3.500l1.900 5 5.300.3-4.200 3.300 1.400 5.200L12 14.300l-4.400 3 1.400-5.200-4.200-3.300 5.300-.3zM6 20.500h12'/>", read: "<path d='M12 6.500C10 4.800 7 4.300 3.500 4.500v13.500c3.500-.2 6.500.3 8.500 2 2-1.700 5-2.200 8.500-2V4.500C17 4.300 14 4.800 12 6.500zM12 6.500V20'/>", out: "<path d='M6 20.500V7.500a6 6 0 0 1 12 0v13M3.500 20.500h17M9.500 13h7M13.500 10l3 3-3 3'/>" };
var W = { take: ["Take it", "받기"], crown: ["The crown", "면류관 받기"], read: ["Read about it", "읽어 보기"], again: ["Watch it again", "다시 보기"], out: ["Go out", "나가기"],
  first: ["Twelve golden blessings are waiting for you. Take each one from its place!", "금빛 열두 가지 복이 기다리고 있어요. 제자리에서 하나씩 받으세요!"],
  visit: ["Test visit: take all twelve! Nothing is kept, so you can try it again.", "시험 방문이에요. 열두 가지를 모두 받아 보세요! 저장되지 않아서 다시 해 볼 수 있어요."],
  some: ["Welcome back! {n} are still waiting for you.", "다시 왔네요! 아직 {n}개가 기다리고 있어요."], one: ["Welcome back! One is still waiting for you.", "다시 왔네요! 하나가 아직 기다리고 있어요."],
  last: ["Only the crown is left, up there before the window.", "이제 창 앞의 면류관만 남았어요."], wait: ["The crown comes last. {n} more to go!", "면류관은 맨 마지막이에요. {n}개 남았어요!"], wait1: ["The crown comes last. One more to go!", "면류관은 맨 마지막이에요. 하나 남았어요!"],
  stuck: ["The doors are stuck. Try again in a moment.", "문이 잘 안 열려요. 잠시 뒤에 다시 해 보세요."] };
function l(e){ return e[(document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0 ? 1 : 0]; }
function both(k, n){ return W[k].map(function(s){ return s.replace("{n}", n); }); }
function play(n, x){ try { if (root.TPSfx) TPSfx.play(n, x); } catch(e){} }
function pause(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
root.TPHallInside = function(o){
  var V = o.V, H = null, making = null, moving = false, dead = false, t = 0, armed = true, lifted = 0, B = root.TPBlessings;
  function free(){ return !moving && !o.riding() && !(root.TPFloat && TPFloat.now) && !B.shown(); }
  function inside(){ var m = V.G.me; return !!m && m.x > 4000; }
  function got(){ return root.TPWorld ? TPWorld.got() : {}; } function left(){ var g = got(); return B.ORDER.filter(function(p){ return !g[p]; }); }
  function drop(){ if (H){ if (V.hall === H) V.hall = null; H.end(); H = null; } making = null; }
  /* the room with the twelve as my character wears them; another character meanwhile: made anew */
  function ready(){
    var m = o.me(), id = m && m.avatarId; if (!id || dead) return Promise.reject(new Error("nobody")); if (H && H.id !== id) drop(); if (making && making.id === id) return making;
    var p = import("./world-hall.js" + o.ver).then(function(M){ return M.inside({ id: id, light: V.light, rest: root.TPGL.breather(V.light ? 3 : 5), order: B.ORDER, refs: B.REF, gl: V.gl, people: function(){ return V.G.people.values(); } }).then(function(h){ if (dead || making !== p){ h.end(); throw new Error("gone"); } h.id = id; h.ground = M.ground(); h.M = M; return V.warm(h).then(function(){ if (dead || making !== p){ h.end(); throw new Error("gone"); } H = h; V.hall = h; H.set(got()); return h; }); }); });
    p.id = id; making = p; p.catch(function(){ if (making === p) making = null; }); return p;
  }
  /* through the light: the page turns white for a moment, and behind it one stands on the other side */
  function through(f){
    if (moving || dead) return Promise.resolve(false); moving = true; var e = document.createElement("div"); e.className = "sq-light"; o.host.appendChild(e); void e.offsetWidth; e.classList.add("on"); play("doorUp");
    function off(){ moving = false; e.classList.remove("on"); setTimeout(function(){ e.remove(); }, 420); }
    return Promise.all([Promise.race([ready(), pause(20000).then(function(){ throw new Error("late"); })]), pause(o.calm ? 60 : 380)]).then(function(){ if (dead) return false; f(); return pause(120).then(function(){ off(); return true; }); }).catch(function(x){ console.warn("hall", x); off(); if (!dead) o.near.say(W.stuck, { of: "hall", rank: 1 }); return false; });
  }
  function clear(x, z){ var ok = true; V.G.people.forEach(function(p){ if (p && p !== V.G.me && Math.hypot(p.x - x, p.z - z) < .8) ok = false; }); /* and who is there but isn't drawn yet, roughly */ var N = root.TPSquare && TPSquare.net; if (N && N.crowd) N.crowd().forEach(function(p){ if (Math.hypot(p.x - x, p.z - z) < 1) ok = false; }); return ok; }
  function enter(){
    if (!free() || inside()) return Promise.resolve(false);
    return through(function(){ var d = H.M.DOOR.in, x = [0, -.95, .95, -1.9, 1.9].filter(function(a){ return clear(FAR + a, d[1]); })[0] || 0; o.down([FAR + x, d[1], Math.PI]); armed = false; }).then(function(ok){ if (!ok) return false; var n = left().length; play("chapelBell", { soft: true }); if (n) o.near.say(TPWorld.visits && TPWorld.visits() ? W.visit : n === 12 ? W.first : n === 1 ? W.one : both("some", n), { of: "hall", ms: 5200 }); return true; });
  }
  function leave(){ if (!free() || !inside()) return Promise.resolve(false); return through(function(){ var a = o.door.out(0, 3.2) /* on the flat before the steps, turned aside along the front: straight on the eye would stand in the wall behind me */; o.door.opens(); o.down([a[0], a[1], o.door.q - 1.25]); armed = false; }); }

  /* ── the twelve ── */
  function about(p){ var N = root.TPWorldNames[p], r = B.REF[p]; return [N[0] + ", Rv " + r + ". " + N[2], N[1] + ", 계 " + r + ". " + N[3]]; }
  function tell(p){ o.near.say(about(p), { of: "hall", ms: 6500 }); }
  function take(p){
    var m = V.G.me, q = H && H.spots[p], i = B.ORDER.indexOf(p), at = H && H.M.PLACE(i); if (!q || got()[p]) return tell(p);
    V.G.to(m.x, m.z, Math.atan2(FAR + at.x - m.x, at.z - m.z)); if (!H.take(p, function(){ var g = V.G.me; return [g.x - FAR, g.y + (g.tall || 1.2) * .62, g.z]; }, function(){ play("good"); tell(p); var n = left(); if (n.length === 1) setTimeout(function(){ if (!dead && inside() && left().length === 1) o.near.say(W.last, { of: "hall", ms: 4500 }); }, 6700); })) return;
    play("reveal"); TPWorld.take(p); try { if (navigator.vibrate && !o.calm) navigator.vibrate(12); } catch(e){}
  }
  function crown(){
    var n = left(), m = o.me(); if (n.length > 1){ play("tap"); return o.near.say(n.length === 2 ? W.wait1 : both("wait", n.length - 1), { of: "hall", ms: 4200 }); }
    B.show({ id: m.avatarId, look: m.look, from: n.length ? "crown" : "", done: function(how){ if (dead) return; if (H) H.set(got()); if (how === "house") rrgGo("house.html", true); } });
  }
  function at(p){ return function(){ var q = H && H.spots[p]; return q ? [FAR + q[0], q[1]] : [1e6, 0]; }; }
  B.ORDER.forEach(function(p, i){ var last = i === 11; [0, 1].forEach(function(had){ o.near.add({ id: (had ? "gold-read:" : "gold:") + p, at: at(p), r: i < 10 ? 1.7 : 2.3, icon: had ? ICONS.read : ICONS.take, word: had ? last ? W.again : W.read : last ? W.crown : W.take, get first(){ return !had && !last || last && !left().filter(function(k){ return k !== p; }).length; },
    can: function(){ return inside() && free() && !!got()[p] === !!had; }, go: last ? crown : function(){ if (had){ play("tap"); tell(p); } else take(p); } }); }); });
  o.near.add({ id: "hall-out", at: function(){ return [FAR, 18.2]; }, r: 2.4, icon: ICONS.out, word: W.out, can: function(){ return inside() && free(); }, go: leave });

  function step(dt){
    if (dead) return; if ((t += dt) < .05) return; t = 0; var m = V.G.me; if (!m || moving) return;
    if (inside()){ /* right after the door one sees the throne and the crown at the far end; before the great stone the eye looks up to what stands on it, and comes down again after */ var K = V.look, up = Math.cos(m.q) > .3 ? 0 : m.z < -1.4 ? 2 : m.z > 9 ? 1 : 0; if (up !== lifted && K.held > .4){ lifted = up; K.to.pitch = [.27, .09, -.02][up]; }
      if (m.z < OUT - .5) armed = true; else if (armed && m.z > OUT && Math.abs(m.x - FAR) < 1.5 && free()){ armed = false; leave(); } return; }
    var p = o.door.inn(m.x, m.z), low = Math.abs(m.y - o.door.high) < .9; if (p[1] > 1.7 || Math.abs(p[0]) > 2) armed = true; else if (armed && o.door.mine && low && p[1] < .86 && p[1] > -.6 && Math.abs(p[0]) < 1.05 && o.door.wide > .7 && free()){ armed = false; enter(); }
  }
  function again(){ if (H && !B.shown()) H.set(got()); } if (root.TPShells && TPShells.onChange) TPShells.onChange(again);
  return { ready: ready, enter: enter, leave: leave, step: step, take: take, crown: crown, left: left, get in(){ return inside(); }, get busy(){ return moving; }, get room(){ return H; },
    end: function(){ dead = true; B.ORDER.forEach(function(p){ o.near.drop("gold:" + p); o.near.drop("gold-read:" + p); }); o.near.drop("hall-out"); drop(); } };
};
})(typeof window !== "undefined" ? window : globalThis);
