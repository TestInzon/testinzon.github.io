/* two.js — v2.727.0 · things that need two: the button, the beat one sees and hears, the words and the verse
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "activities that can only be done with two people"; whoever is alone does them with the helper (helper.js). One each in seven places, the
   village's first: the mill's gate. The rules for all of them: 13pages/friends-together/FOR-TWO.md. One button, the world's blue one (near.js); on the beat a ring
   closes round it. No clock, no losing. After it a verse, once a day in each place: six shells with the helper, eight with a friend, and each says their own.
     const A = TPTwo.open({ V, near, net(), lang(), clock(), calm, say(words, ms), play(name, o), name(id), helper: { on(), call() → Promise }, host })
     A.told(id, text, at)  somebody's line ("two" in square-net.js)       A.out(id)       A.busy()  true: my hands are on it       A.step(dt)       A.end()
   The game itself: two-core.js, how it looks: two3d.js and a file for each thing. */
(function(root){
"use strict";
var THINGS = { village: { id: "mill", file: "two-mill3d.js", make: "mill", when: "day", place: "village" } };
var W = {
  mill: { go: ["Turn the gate", "수문 돌리기"], press: ["Turn!", "돌려요!"], how: ["Press each time the ring closes on the button.", "동그라미가 버튼에 딱 맞을 때마다 눌러요."], done: ["The mill is running!", "물레방아가 돌아가요!"], with: ["Turn it with {name}", "{name}님과 함께 돌리기"], title: ["Complete this verse, and {n} are yours.", "이 말씀을 완성하면 {n}를 드려요."] },
  need: ["This needs two. Call your helper, or wait for a friend.", "둘이 해야 해요. 도우미를 부르거나 친구를 기다려요."], needOnly: ["This needs two. Call your helper to hold the other side.", "둘이 해야 해요. 도우미를 불러 반대쪽을 맡겨요."], call: ["Call my helper", "도우미 부르기"], comes: ["Your helper is taking the other side.", "도우미가 반대쪽을 잡으러 가요."], ready: ["{name} is at the other side.", "{name}님이 반대쪽을 잡았어요."],
  slip: [["Together, on the ring!", "동그라미에 맞춰 함께!"], ["Splash! Wait for the ring.", "앗, 물이 튀었어요! 동그라미를 기다려요."]], half: ["Almost! Press at the same moment.", "거의 됐어요! 같은 순간에 눌러요."], full: ["Two are at it already.", "지금은 두 사람이 돌리고 있어요."], runs: ["It's running. Try again in a moment.", "지금 돌아가고 있어요. 잠시 뒤에 해 봐요."], far: ["There's no way to it from here", "여기서는 갈 수 없어요"], dark: ["The mill sleeps at night. Come back by day.", "물레방아는 밤에 쉬어요. 낮에 다시 와요."]
};
var ICON = "<circle cx='12' cy='12' r='7.2'/><circle cx='12' cy='12' r='1.6'/><path d='M12 4.8v14.4M4.8 12h14.4M6.9 6.9l10.2 10.2M17.1 6.9L6.9 17.1'/>", CRANK = "<circle cx='8.5' cy='14' r='4.8'/><path d='M8.5 14L15 8.5h5.2'/><circle cx='8.5' cy='14' r='1.1'/>";
root.TPTwo = { THINGS: THINGS, W: W, open: function(o){
  var K = root.TPTwoCore, E = THINGS[o.place || "village"], D = null, dead = false, ring = null, pips = null, lastBeat = 0, shown = "", told = [], hinted = false, asking = false, slips = 0, laid = 0, lone = 0, lostAt = 0; if (!E || !o.V) return null; var w = W[E.id];
  function l(p, x){ return p[o.lang() === "ko" ? 1 : 0].replace(/\{(\w+)\}/g, function(m, k){ return x && x[k] !== undefined ? x[k] : m; }); }
  function say(p, x, ms, more){ o.say(l(p, x), ms || 3600, more); }
  function night(){ var d = o.dark ? o.dark() : o.V.time < .5; return E.when === "day" ? d : E.when === "night" ? !d : false; }
  var ready = import("./two3d.js" + (o.ver || "")).then(function(M){ return import("./" + E.file + (o.ver || "")).then(function(T){ if (dead) return null; return M.duo({ V: o.V, make: T[E.make], clock: o.clock, calm: o.calm, lite: o.V.light, sound: sound, vh: o.vh, told: function(x){ var N = o.net(); if (N) N.act("two", o.clock(), x); }, on: { stand: stand, left: left, slip: slip, hit: hit, done: done } }); }); }).then(function(d){ D = d; if (!D) return null; told.splice(0).forEach(function(a){ D.told(a[0], K.read(a[1]), a[2]); }); entry(); return D; }).catch(function(e){ console.warn("two", e); return null; });
  /* ── the button ── the same one in every state; what it says is all one has to know */
  function state(){ if (!D) return ""; if (D.mine) return D.state.at ? "run" : D.ready() ? "play" : D.partner() ? "comes" : "alone"; return D.walking ? "walk" : D.state.at ? "busy" : D.side() < 0 ? "full" : "free"; }
  function entry(){
    if (!D || dead) return; var s = state(), friend = s === "free" ? waiting() : "", key = s + friend + o.lang(); if (key === shown) return; shown = key; var mid = D.thing.middle;
    if (s === "play") o.near.add({ id: "two", in: true, icon: CRANK, word: w.press, go: press });
    else if (s === "alone") o.near.add({ id: "two", in: true, icon: "bot", word: W.call, go: call, can: function(){ return !!o.helper; } });
    else if (s === "comes" || s === "run" || s === "walk") o.near.drop("two");
    else o.near.add({ id: "two", at: mid, r: 3.4, when: E.when, icon: ICON, word: friend ? [w.with[0].replace("{name}", friend), w.with[1].replace("{name}", friend)] : w.go, can: function(){ return state() === "free"; }, go: take });
  }
  function waiting(){ var s = D.state.ids.filter(function(id){ return id && id !== "me" && id[0] !== "~"; }); return s.length === 1 ? o.name(s[0]) || "" : ""; }
  function take(){ if (!D) return; if (night()) return say(W.dark); if (!D.take()) say(D.side() < 0 ? W.full : D.state.at ? W.runs : W.far); entry(); }
  function stand(){ lone = 0; slips = 0; hinted = false; view(true); if (D.partner() && D.partner() !== "helper") say(W.ready, { name: o.name(D.partner()) }, 2600); else if (o.helper && o.helper.on()){ D.helper(true); say(W.comes, null, 2600); } else say(o.net() ? W.need : W.needOnly, null, 6000); entry(); }
  function call(){ if (!o.helper || !D || !D.mine) return; D.helper(true); o.helper.call(); say(W.comes, null, 3000); entry(); }
  function left(){ view(false); rings(false); o.say("", 0); entry(); }
  function press(){ if (!D) return; var r = D.press(); if (r === "hit"){ o.play("twoTok"); tick(true); } else if (r === "twice") o.play("twoTok", { soft: true }); }
  function slip(){ slips++; o.play("twoSplash"); say(W.slip[slips % 2], null, 2200); }
  function hit(n){ if (!D || !(D.mine || near(9))) return; o.play("twoCreak"); if (pips) draw(n); if (n >= D.thing.need && D.mine){ rings(false); say(w.done, null, 3600); } }
  function near(m){ var p = o.V.G.me, a = D && D.thing.middle; return !!(p && a && Math.hypot(p.x - a[0], p.z - a[1]) < m); }
  function sound(s){ if (!near(22)) return; if (s === "water") o.play("twoWater"); else if (s === "wheel") o.play("twoWheel"); }
  /* ── the camera ── it stands where both, the gate and the wheel are in the picture, and goes back once one walks off */
  var hushed = false; function view(on){ if (on !== hushed){ hushed = on; if (o.V.aid) o.V.aid.hush(on); } var K_ = o.V.look; if (on){ K_.view = seeing; K_.to.yaw = K_.yaw + (.12 - K_.yaw) - Math.round((.12 - K_.yaw) / (2 * Math.PI)) * 2 * Math.PI; K_.to.pitch = .3; } else if (K_.view === seeing) K_.view = null; }
  function seeing(){ return D && !dead ? D.view() : null; }
  /* ── the ring ── closes on the button at every beat; five dots above it, one for each turn */
  function rings(on){
    if (!on){ if (ring){ ring.remove(); pips.remove(); ring = pips = null; } return; } if (ring) return;
    ring = document.createElement("i"); ring.className = "tw-ring"; ring.setAttribute("aria-hidden", "true"); pips = document.createElement("div"); pips.className = "tw-pips"; pips.setAttribute("role", "img"); o.host.append(ring, pips); laid = 0; draw(D.state.n); lay();
  }
  function draw(n){ var N = D.thing.need, h = ""; for (var i = 0; i < N; i++) h += "<i" + (i < n ? " class='on'" : "") + "></i>"; if (pips._h !== h){ pips._h = h; pips.innerHTML = h; pips.setAttribute("aria-label", n + " / " + N); } }
  function lay(){ var b = o.near.el; if (!b || !ring || b.hidden) return; var r = b.getBoundingClientRect(), h = o.host.getBoundingClientRect(); [ring, pips].forEach(function(e){ e.style.left = r.left - h.left + "px"; e.style.top = r.top - h.top + "px"; e.style.width = r.width + "px"; e.style.height = r.height + "px"; }); }
  function tick(mine){ if (!ring) return; ring.classList.remove("hit"); void ring.offsetWidth; if (mine) ring.classList.add("hit"); }
  /* ── the verse ── when the flour has flown: each their own. Without the verse's part on this page (or later the same day) it is for fun */
  function done(partner){ document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "mill" } })); /* the noticeboard (jobs.js) */
    var friend = !!partner && partner !== "helper", Q = root.TPQuest; asking = true; setTimeout(function(){
      if (dead) return; if (!Q || !Q.core || !Q.core.KINDS.two || !Q.left("two", E.place)){ asking = false; view(false); entry(); return; }
      /* the verse floats beside the gate, with the wheel turning behind it (float.js) */ var a = D.thing.middle, f = root.TPFloat ? TPFloat({ V: o.V, host: o.host, at: a, high: 1.1, near: 8, calm: o.calm, play: o.play, label: l(w.go), quiet: true, still: true }) : null; Q.ask({ kind: "two", place: E.place, friend: friend, title: null, f: f }).then(function(){ asking = false; view(false); entry(); });
    }, 1500);
  }
  var A = {
    ready: ready, get duo(){ return D; }, state: state, busy: function(){ return !!(D && D.mine) || asking; }, told: function(id, x, at){ var L = K.read(x); if (!L || L.thing !== E.id) return; if (D) D.told(id, L, at); else if (told.length < 40) told.push([id, x, at]); }, out: function(id){ if (D) D.away(id); told = told.filter(function(a){ return a[0] !== id; }); },
    leave: function(){ if (D) D.leave(); },
    step: function(dt){
      if (!D || dead) return; D.step(dt); entry(); var play = state() === "play"; rings(play); if (!play) return; if (!hinted){ hinted = true; say(w.how, null, 5200); }
      if ((laid += dt) < .8) lay(); /* the button is still sliding in */ var t = o.clock(), k = (t % K.BEAT) / K.BEAT, n = Math.floor(t / K.BEAT); if (n !== lastBeat){ lastBeat = n; o.play("twoBeat"); lay(); } var a = 1 - k, s = 7 + 34 * a * a; ring.style.setProperty("--g", (o.calm ? 7 : s).toFixed(1) + "px"); ring.style.opacity = (o.calm ? (k > .72 || k < .12 ? 1 : .25) : .25 + .75 * k).toFixed(2); draw(D.state.n);
      if (D.state.n < D.thing.need && D.mine.hits.length - D.state.n >= 3 && t - lostAt > 6000){ lostAt = t; say(W.half, null, 2400); }
    },
    end: function(){ dead = true; rings(false); view(false); o.near.drop("two"); if (D) D.end(); }
  };
  return A;
} };
})(typeof window !== "undefined" ? window : globalThis);
