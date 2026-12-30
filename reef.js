/* reef.js — v2.766.0 · diving for pearls, the page's part: down into the water and out again, the air, the pearls, the gate and its verse
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "maybe have some fish … swimming in the sea", those without fins get a helmet; twelve pearls make somebody's gate (Revelation 21:21), and half a
   verse or more is said for it. Numbers and the sea floor: reef-core.js. The picture: reef3d.js. Where one goes in: square-water.js.
     const X = TPDive({ V, host, v, lang, calm, day(), near, play, say(words, ms), began(), ended() })
        X.go()      down                    X.on       down there just now        X.out()   out again          X.end()
   Two hands do: the page's own stick (or the keys that walk) swims, the round button (Space) goes up. Nobody loses anything: what was found stays found on this device,
   also after the page was closed. The button "Climb out" shows whenever the head is over the water. Escape and the phone's back button climb out too.
   Checked by tests/check-v2-reef.js. */
(function(root){
"use strict";
var ME = (document.currentScript || {}).src || "", VER = (/[?&]v=[\d.]+/.exec(ME) || [""])[0], loading = null;
var W = {
  up: ["Up", "위로"], out: ["Climb out", "물 밖으로"], air: ["Air", "공기"], pearls: ["{n} of 12 pearls", "진주 12개 중 {n}개"], key: ["Space", "스페이스"], verse: ["Say the verse", "말씀 완성하기"],
  lent: ["Paddy lends you a helmet. Find the twelve pearls!", "패디가 헬멧을 빌려줬어요. 진주 열두 개를 찾아보세요!"], own: ["Take a deep breath. Find the twelve pearls!", "숨을 크게 쉬고, 진주 열두 개를 찾아보세요!"], more: ["{n} pearls are still waiting for you.", "진주 {n}개가 아직 기다리고 있어요."], one: ["One last pearl is waiting for you.", "마지막 진주 하나가 기다리고 있어요."],
  first: ["A pearl! Bring it to the white gate.", "진주예요! 하얀 문으로 가져가세요."], low: ["Time for a breath! Go up when you like.", "숨 쉴 때가 됐어요! 위로 올라가요."], empty: ["Up you float for a breath. Your pearls stay with you.", "숨 쉬러 둥실 떠올라요. 진주는 그대로 있어요."], full: ["All twelve! Bring them to the gate.", "열두 개 모두 찾았어요! 문으로 가져가세요."],
  whole: ["The twelve gates were twelve pearls!", "열두 문은 열두 진주예요!"], shines: ["The gate shines! New pearls will be there next time.", "문이 빛나요! 다음에 오면 새 진주가 있어요."], later: ["The gate waits for you. Come back to it any time.", "문이 기다리고 있어요. 언제든 다시 오세요."], fail: ["The reef didn't load. Please try once more.", "산호초를 불러오지 못했어요. 다시 해 보세요."]
};
var IC = { up: "<path d='M12 20V6M6.500 11.200L12 5.600l5.500 5.600'/><circle cx='5' cy='18.500' r='1.300'/><circle cx='19' cy='16.500' r='1.300'/><circle cx='18' cy='21' r='.8'/>", out: "<path d='M4 18.500c1.400 1 2.600 1 4 0s2.600-1 4 0 2.600 1 4 0 2.600-1 4 0'/><path d='M12 14V4M8 8l4-4 4 4'/>", air: "<circle cx='9' cy='14.500' r='5'/><circle cx='17.500' cy='7' r='3'/><circle cx='18' cy='17.500' r='1.700'/>", pearl: "<circle cx='12' cy='12' r='7.500'/><path d='M8.600 10.200a4 4 0 0 1 3-2.400'/>", way: "<path d='M12 3.500l6.500 16L12 16l-6.500 3.500z' fill='currentColor'/>" };
function svg(i){ return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + i + "</svg>"; }
function who(){ try { return typeof RRG !== "undefined" && RRG.user ? RRG.user.uid : "guest"; } catch(e){ return "guest"; } }
/* what was found, kept on this device */
function kept(s){ var k = "tp_reef|" + who(); try { if (s){ localStorage.setItem(k, JSON.stringify(s)); return s; } var o = JSON.parse(localStorage.getItem(k) || "{}") || {}, L = function(a){ return Array.isArray(a) ? a.filter(function(n, i){ return n >= 0 && n < 12 && n === Math.floor(n) && a.indexOf(n) === i; }) : []; }, set = L(o.set); return o.done ? { has: [], set: [], done: false } : { has: L(o.has).filter(function(n){ return set.indexOf(n) < 0; }), set: set, done: false }; } catch(e){ return s || { has: [], set: [], done: false }; } }
var NOTE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 3.75, 4];      // each pearl in the gate rings a step higher
root.TPDive = function(o){
  var V = o.V, host = o.host, D = null, st = null, box = null, veil = null, raf = 0, last = 0, on = false, busy = false, dead = false, saved = null, pushed = false, hooks = [], asking = false, told = {}, aim = 0;
  function ko(){ return o.lang() === "ko"; } function l(p, x){ return p[ko() ? 1 : 0].replace("{n}", x == null ? "" : x); }
  function script(f){ return new Promise(function(ok, no){ var e = document.createElement("script"); e.src = f + VER; e.onload = ok; e.onerror = no; document.head.appendChild(e); }); }
  function fetched(){ return loading || (loading = Promise.all([root.TPReef ? 1 : script("reef-core.js"), document.querySelector('link[href^="reef.css"]') ? 1 : new Promise(function(ok){ var e = document.createElement("link"); e.rel = "stylesheet"; e.href = "reef.css" + VER; e.onload = e.onerror = ok; document.head.appendChild(e); })]).then(function(){ return import("./reef3d.js" + VER); }).catch(function(e){ loading = null; throw e; })); }
  function wait(ms){ return new Promise(function(ok){ setTimeout(ok, o.calm() ? Math.min(ms, 200) : ms); }); }
  /* the water closes over the picture, and opens again on the other side */
  function cover(yes, up){ if (!veil){ veil = document.createElement("div"); veil.className = "re-veil"; veil.setAttribute("aria-hidden", "true"); veil.innerHTML = "<i></i><i></i><i></i><i></i><i></i><i></i><i></i>"; host.appendChild(veil); void veil.offsetWidth; } veil.classList.toggle("fall", !!up); void veil.offsetWidth; veil.classList.toggle("on", yes); return wait(yes ? 620 : 700); }
  async function go(){
    if (busy || on || dead) return; busy = true; var me = V.G.me; if (!me){ busy = false; return; } o.began(); o.play("diveIn"); o.say("");
    try {
      var M, both = await Promise.all([fetched(), document.querySelector('link[href^="reef.css"]') && document.querySelector(".re-veil") ? cover(true) : fetched().then(function(){ return cover(true); })]); M = both[0]; if (dead) return;
      V.stop(); st = kept(); var K = V.look, w = me.w; saved = { yaw: K.to.yaw, pitch: K.to.pitch, k: K.to.k, eyes: K.eyes, stick: V.stick, parent: w.root.parent, pos: w.root.position.clone(), q: w.root.quaternion.clone(), pose: w.poseName, face: w.expression }; if (K.eyes) V.view(false); K.yaw = K.to.yaw = 0; K.pitch = K.to.pitch = .16; K.k = K.to.k = 1;
      D = await M.reef({ gl: V.gl, look: K, who: w.id, w: w, light: V.light, calm: o.calm(), day: o.day, has: st.has, set: st.set }); if (dead){ leave(true); return; }
      D.on.set = function(i){ o.play("diveSet", { rate: NOTE[Math.min(11, i)] }); paint(); }; D.on.breath = function(){ o.play("diveBreath"); };
      V.stick = function(x, y){ D.want.x = x; D.want.z = y; }; hands(true); on = true; host.classList.add("diving"); draw(); try { history.pushState({ dive: 1 }, ""); pushed = true; } catch(e){}
      D.blind = true; D.step(.016); await TPGL.ready(V.gl, D.S, D.C, null, 4000, function(){ return dead; }); /* its drawings and pictures on the side, behind the water that closes (v2.798.0) */ if (dead) return; D.blind = false; size(); D.step(.016); if (dead){ return; }
      last = performance.now(); raf = requestAnimationFrame(loop); if (root.TPSfx && TPSfx.amb) TPSfx.amb("k-dive-sea", .5, 12); var n = 12 - st.has.length - st.set.length; o.say(n === 12 ? l(D.helm ? W.lent : W.own) : n === 1 ? l(W.one) : n ? l(W.more, n) : l(W.full), 5600); await cover(false);
    } catch(e){ console.warn("reef", e); leave(true); await cover(false); o.say(l(W.fail), 5000); }
    busy = false;
  }
  function size(){ var a = host.clientWidth, b = host.clientHeight, r = Math.min(root.devicePixelRatio || 1, V.light ? 1.1 : 1.75) * TPGL.dots(), c = V.gl.domElement; if (!a || !b || Math.abs(c.width - Math.floor(a * r)) < 2 && Math.abs(c.height - Math.floor(b * r)) < 2) return; V.gl.setPixelRatio(r); V.gl.setSize(a, b, false); }
  function loop(n){
    if (!on || dead) return; raf = requestAnimationFrame(loop); if (document.hidden || asking && V.light && root.TPWorld && TPWorld.shown && TPWorld.shown() && n - last < 60){ if (document.hidden) last = n; return; } if (n - last < 14 || !TPGL.awake(V.gl, 17)) return; var dt = Math.min(.06, (n - last) / 1000); last = n; size(); if (o.near) o.near.step(dt); if (air_) air_.also.slice().forEach(function(f){ f(dt); }); D.step(dt).forEach(happened); if ((aim -= dt) < 0){ aim = .1; paint(); }
  }
  function keep(){ st.has = D.m.has.slice(); st.set = D.m.set.slice(); kept(st); }
  function happened(e){
    if (e[0] === "pearl"){ document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "pearl" } })); /* the noticeboard counts them (jobs.js) */ o.play("divePearl"); D.w.express("excited", { hold: 1.4 }); keep(); if (!told.first && !D.m.set.length && D.m.has.length === 1){ told.first = 1; o.say(l(W.first), 4600); } }
    else if (e[0] === "set") keep(); else if (e[0] === "low"){ told.air = 1; o.play("diveLow"); o.say(l(W.low), 4200); host.classList.add("re-low"); } else if (e[0] === "out") o.say(l(W.empty), 3800);
    else if (e[0] === "surface"){ o.play("diveUp"); if (told.air){ told.air = 0; o.say(""); } host.classList.remove("re-low"); } else if (e[0] === "under"){ if (told.under) o.play("diveIn", { soft: true }); told.under = 1; } else if (e[0] === "full") o.say(l(W.full), 4600); else if (e[0] === "done") setTimeout(function(){ if (on) ask(true); }, 1500); paint();
  }
  /* the verse floats beside whoever dives (float.js), the gate behind them: down here it is told of the reef's own picture in place of the village's */
  var air_ = null; function talk(){
    if (!root.TPFloat) return null; var none = function(){}, m = D.m, L = { yaw: V.look.yaw, to: { yaw: V.look.to.yaw }, in: 1, view: null };
    air_ = { cam: D.C, time: V.time, look: L, also: [], G: { me: { get x(){ return m.x; }, get z(){ return m.z; }, tall: 1.4 } }, tall: function(){ return -99; }, map: { height: function(){ return m.y; }, free: function(){ return true; } }, ground: { flat: { clearViewOffset: none, setViewOffset: none }, show: function(x, y, z, v){ return v.set(x, y, z); } } };
    var f = TPFloat({ V: air_, host: host, at: function(){ return [m.x, m.z]; }, high: .5, calm: o.calm, play: o.play, label: l(W.verse) }); f.firm = true; return f;
  }
  /* the gate is whole: its verse. A miss leaves it as it stands, and the verse can be said again there, or another day */
  function ask(first){
    if (asking || !on || st.done || D.m.set.length < 12) return; asking = true; D.hold = true; D.want.x = D.want.z = 0; if (first){ D.glad = true; o.play("diveGate"); D.w.express("cheering", { hold: 3 }); o.say(l(W.whole), 2600); }
    setTimeout(function(){ if (!on){ asking = false; return; } 
      TPQuest.ask({ f: talk(), kind: "quest", place: "reef" }).then(function(r){
        asking = false; if (!on) return; D.hold = false; D.want.x = D.want.z = 0; if (r.ok){ st.done = true; kept(st); D.glad = true; D.w.express("happy"); for (var i = 0; i < 6; i++) D.blow(TPReef.GATE.at[0] + (i - 2.5) * .7, TPReef.floor(TPReef.GATE.at[0], TPReef.GATE.at[1]) + .3, TPReef.GATE.at[1], .05, 6, .5); o.play("diveGate"); o.say(l(W.shines), 5200); } else { D.glad = false; o.say(l(W.later), 4600); } paint(); }, function(){ asking = false; if (D) D.hold = false; }); }, first ? 1900 : 0);
  }
  /* ── what lies over the picture ── */
  function draw(){
    box = document.createElement("div"); box.className = "re"; box.innerHTML = '<div class="re-pill re-air" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="' + l(W.air) + '">' + svg(IC.air) + '<span class="re-bar"><i></i></span></div><div class="re-pill re-pearls" role="status">' + svg(IC.pearl) + "<b></b><span class='re-way' aria-hidden='true'>" + svg(IC.way) + '</span></div><div class="ws-row"><button type="button" class="ws-b ws-jump re-up">' + svg(IC.up) + "<span>" + l(W.up) + '</span><kbd aria-hidden="true">' + l(W.key) + '</kbd></button></div><div class="nr"><button type="button" class="nr-go re-out" hidden></button></div>';
    host.appendChild(box); var u = box.querySelector(".re-up"), g = box.querySelector(".re-out"); u.addEventListener("pointerdown", function(e){ e.preventDefault(); try { u.setPointerCapture(e.pointerId); } catch(x){} rise(true); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(n){ u.addEventListener(n, function(){ rise(false); }); }); u.addEventListener("contextmenu", function(e){ e.preventDefault(); }); g.addEventListener("click", main); paint();
  }
  function rise(yes){ if (!D) return; D.want.up = yes; box.querySelector(".re-up").classList.toggle("down", yes); }
  function at(){ return !D ? "" : !st.done && D.m.set.length >= 12 && !asking && Math.hypot(D.m.x - TPReef.GATE.at[0], D.m.z - TPReef.GATE.at[1]) < 4.2 ? "verse" : D.m.top && !asking ? "out" : ""; }
  function main(){ var k = at(); if (k === "verse") ask(); else if (k === "out") out(); }
  function paint(){
    if (!box || !D) return; var m = D.m, a = m.air / m.full, bar = box.querySelector(".re-air"), n = m.has.length + m.set.length, k = at(), g = box.querySelector(".re-out"), way = box.querySelector(".re-way"); box.querySelector(".re-bar i").style.transform = "scaleX(" + a.toFixed(3) + ")"; bar.setAttribute("aria-valuenow", Math.round(a * 100)); bar.classList.toggle("low", m.air <= TPReef.N.low && !m.top);
    var b = box.querySelector(".re-pearls b"), t = n + " / 12"; if (b.textContent !== t){ if (b.textContent && !o.calm()){ var p = box.querySelector(".re-pearls"); p.classList.remove("hop"); void p.offsetWidth; p.classList.add("hop"); } b.textContent = t; box.querySelector(".re-pearls").setAttribute("aria-label", l(W.pearls, n)); }
    if (g._k !== k + ko()){ g._k = k + ko(); g.hidden = !k; if (k) g.innerHTML = '<span class="nr-ic">' + svg(IC[k === "out" ? "out" : "pearl"]) + "</span><b>" + l(W[k]) + "</b><kbd aria-hidden='true'>E</kbd>"; }
    /* the small arrow: to the nearest pearl, and to the gate once all are found */
    var to = null, d = 1e9; if (m.set.length < 12) if (n >= 12 || m.has.length >= 6) to = TPReef.GATE.at; else TPReef.CLAMS.forEach(function(c, i){ if (m.has.indexOf(i) >= 0 || m.set.indexOf(i) >= 0) return; var e = Math.hypot(c[0] - m.x, c[1] - m.z); if (e < d){ d = e; to = c; } }); way.hidden = !to; if (to) way.style.transform = "rotate(" + (V.look.yaw + Math.PI - Math.atan2(to[0] - m.x, to[1] - m.z)).toFixed(3) + "rad)";
  }
  /* ── keys and the way back ── the letters that open the bag, the map and the rest sleep down here */
  function key(e){ if (!on || e.altKey || e.ctrlKey || e.metaKey || asking) return; var c = e.code; if (/^(Key[WASD]|Arrow\w+|Shift\w+|Tab)$/.test(c)) return; if (c === "Space"){ if (e.target && e.target.closest && e.target.closest("button:not(.re-up)")) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) rise(true); return; } if (c === "KeyE" || c === "Escape"){ e.stopImmediatePropagation(); if (c === "Escape") out(); else main(); return; } if (/^Key/.test(c)) e.stopImmediatePropagation(); }
  function keyUp(e){ if (on && e.code === "Space") rise(false); }
  function back(){ if (!pushed || history.state && history.state.dive) return; pushed = false; out(); }
  function hands(yes){ var f = yes ? "addEventListener" : "removeEventListener"; root[f]("keydown", key, true); root[f]("keyup", keyUp, true); root[f]("popstate", back); root[f]("blur", blurred); }
  function blurred(){ rise(false); if (D) D.want.x = D.want.z = 0; }
  async function out(){ if (!on || busy) return; busy = true; o.say(""); o.play("diveUp"); try { await cover(true, true); } catch(e){} leave(); if (!dead) await cover(false, true); busy = false; }
  /* everything as it was: the same place, the same look round */
  function leave(failed){
    cancelAnimationFrame(raf); if (air_ && root.TPFloat && TPFloat.now) TPFloat.now.end(); air_ = null; if (on) hands(false); on = false; asking = false; host.classList.remove("diving", "re-low"); if (box){ box.remove(); box = null; } if (root.TPSfx && TPSfx.amb) TPSfx.amb(null, 0); if (D && !failed) keep(); var w = V.G.me && V.G.me.w; if (D){ D.end(); D = null; }
    if (saved){ if (w){ (saved.parent || V.S).add(w.root); w.root.position.copy(saved.pos); w.root.quaternion.copy(saved.q); w.pose(saved.pose === "stand" ? "stand" : "stand"); w.express("happy", { hold: 2 }); } var K = V.look; K.yaw = K.to.yaw = saved.yaw; K.pitch = K.to.pitch = saved.pitch; K.k = K.to.k = saved.k; V.stick = saved.stick; V.stick(0, 0); if (saved.eyes) V.view(true); saved = null; }
    if (pushed){ pushed = false; try { history.back(); } catch(e){} } if (!dead) V.go(); o.ended();
  }
  return { go: go, out: out, tick: function(dt){ if (on){ D.step(dt).forEach(happened); paint(); } }, get on(){ return on || busy; }, get down(){ return on; }, get D(){ return D; }, ask: ask, end: function(){ if (dead) return; if (on || D) leave(true); dead = true; if (veil) veil.remove(); } };
};
root.TPDive.W = W;
})(window);
