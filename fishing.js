/* fishing.js — v2.720.0 · fishing, for whoever holds the rod: the button, the tug, the verse and what a fish brings
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "a little mini game where they have to tug a fish, then they have to recite a random verse in Revelation"; six shells, ten a day; "we don't want
   things to be too hard to achieve". One button for all of it: throw, pull when it bites, hold to wind in, let go while the fish pulls. Nothing can be lost.
     const A = TPFishing({ F, me, place, ground, host, clock, lang, calm, send, busy })
        F       fishes() of fish3d.js         me()  my own person of company()        place  "village" …       ground  the place's map (WORLD.md)       host  where the buttons go
        send(line, how)   my line for the others ("" when packed up): four or five for a fish       from()  { x, z, q } where I throw from, for a boat; else where I stand
        rider() true: somebody else steers the boat I am in, so one shell of a fish is theirs       mood(x, z)  how the water is there: "rich", "john", "none" or ""
     A.step(dt)  once a picture       A.near  may one fish here       A.on  is the rod out       A.view(C, me, dt)  the camera meanwhile, or null       A.start()  A.stop()  A.end()
   Rules and numbers: fish-core.js. Shells: shells.js. The verse: verse-quest.js. */
(function(root){
"use strict";
var W = {
  fish: ["Fish here", "낚시하기"], cast: ["Cast", "던지기"], wait: ["Wait…", "기다려요"], pull: ["Pull!", "당겨요!"], hold: ["Hold", "꾹 누르기"], reel: ["Reeling in", "감는 중"], let: ["Let go!", "놓아요!"], stop: ["Stop fishing", "그만하기"], easy: ["Easy reel", "쉽게 감기"],
  sIn: ["No fish in here! Your rod is ready again outside.", "여기엔 물고기가 없어요! 밖에 나가면 다시 낚시할 수 있어요."],
  sWait: ["Wait until the float goes under.", "찌가 물속으로 쏙 들어갈 때까지 기다려요."], sEarly: ["Not yet. Wait until the float goes under.", "아직이에요. 찌가 쏙 들어갈 때까지 기다려요."], sBite: ["A bite! Pull!", "물었어요! 당겨요!"],
  sHold: ["Hold to reel it in.", "꾹 눌러서 감아 올려요."], sLet: ["It’s pulling. Let go!", "물고기가 당겨요. 놓아 주세요!"], sSlip: ["It got some line back. Keep going!", "줄이 조금 풀렸어요. 계속해요!"], sEasy: ["Your hands know what to do. Just enjoy it.", "손이 알아서 감아요. 편하게 즐기세요."],
  over: ["Other side", "반대편에서"], sOver: ["Somebody on the shore calls: “Try the other side of the boat!”", "물가에서 누가 외쳐요. “배 반대편에 던져 보세요!”"], sJohn: ["They’re all on this side!", "물고기가 다 이쪽에 있었어요!"], sNone: ["Nothing is biting here just now. Try another spot.", "지금은 여기서 물지 않아요. 다른 데로 가 봐요."], sFast: ["Cast when the boat is slower.", "배가 천천히 갈 때 던져 봐요."], sLeft: ["The boat moved on. Cast again!", "배가 지나왔어요. 다시 던져 봐요!"],
  sLate: ["It took the bait and swam off. Cast again!", "미끼만 먹고 갔어요. 다시 던져 봐요!"], sFar: ["The water is too far away here.", "여기서는 물이 너무 멀어요."], sFun: ["You’ve had your ten for today, so this one swims home. See you tomorrow!", "오늘 열 번을 다 채웠어요. 이 친구는 집으로 돌아가요. 내일 또 만나요!"], sMiss: ["It swam off, and it will be back. Cast again!", "헤엄쳐 갔지만 또 올 거예요. 다시 던져 봐요!"],
  title: ["Complete this verse, and {f} is yours.", "이 말씀을 완성하면 {f} 잡을 수 있어요."], missed: ["It wriggled free", "물고기가 빠져나갔어요"], after: ["It costs nothing. Cast again: the same verse comes back with other words hidden.", "잃는 것은 없어요. 다시 던지면 같은 말씀이 다른 말을 가린 채 나와요."],
  again: ["Cast again", "다시 던지기"], day: ["{n} of {m} catches today", "오늘 {m}번 중 {n}번"], fun: ["Fishing for fun", "재미로 낚시"], cm: ["{f}, {n} cm", "{f}, {n} cm"], shared: ["Catch {n} of {m} today. One shell goes to whoever steers.", "오늘 {m}번 중 {n}번째예요. 조가비 하나는 배를 모는 친구에게 가요."], first: ["Your first one!", "처음 잡았어요!"], more: ["Catch {n} of {m} today", "오늘 {m}번 중 {n}번째"], meter: ["How close the fish is", "물고기가 얼마나 가까이 왔는지"]
};
var IC = {
  rod: "<path d='M4 20.5L18.5 4'/><path d='M18.5 4c1.6 3 1.7 6.8 1.7 10.2'/><path d='M20.2 14.2v2.4a2 2 0 0 1-4 .2'/><circle cx='8.3' cy='17.4' r='1.9'/>",
  float: "<path d='M12 3v5'/><circle cx='12' cy='12.5' r='4.5'/><path d='M7.5 12.5h9'/><path d='M3 19.5c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0 3 1 4.5 0'/>",
  fish: "<path d='M3 12c2.5-4 5.8-5.7 9-5.7 3 0 5.4 1.7 7 4.2l2.5-2.7v8.4L19 13.5c-1.6 2.5-4 4.2-7 4.2-3.2 0-6.5-1.7-9-5.7z'/><path d='M7.7 11.2h.01'/>",
  hand: "<path d='M8 12.5V6.2a1.5 1.5 0 0 1 3 0V11M11 10.5V4.7a1.5 1.5 0 0 1 3 0v5.8M14 10.7V6.5a1.5 1.5 0 0 1 3 0V14a6.5 6.5 0 0 1-6.5 6.5c-2.6 0-4-1.2-5.2-3.3L3.7 14a1.5 1.5 0 0 1 2.6-1.5L8 14.5'/>",
  swap: "<path d='M4 8.5h14M14.5 5l3.5 3.5-3.5 3.5M20 15.5H6M9.5 12L6 15.5 9.5 19'/>",
  wind: "<path d='M20 12a8 8 0 1 1-2.5-5.8'/><path d='M20.5 3.5v4h-4'/><circle cx='12' cy='12' r='2'/>", stop: "<path d='M6 6l12 12M18 6L6 18'/>", easy: "<path d='M12 3.5l2 5.2 5.5.3-4.3 3.5 1.5 5.4L12 14.8l-4.7 3.1 1.5-5.4L4.5 9l5.5-.3z'/>"
};
function ic(n){ return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + IC[n] + "</svg>"; }
function el(tag, cls, to){ var e = document.createElement(tag); if (cls) e.className = cls; if (to) to.appendChild(e); return e; }
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
root.TPFishing = function(o){
  var T = root.TPFish, S = "off", t0 = 0, m = null, tug = null, held = false, near = null, look = 0, dead = false, slips = 0, sayT = 0, sig = "", catchName = "", hinted = 0, k = 0, kept = null, funny = false, easy = false, vq = 0, turn = -1, aside = 0, low = 0, hint = 0, wind = 0;
  try { easy = localStorage.getItem("tp_fish_easy") === "1"; } catch(e){}
  var box = el("div", "fi", o.host), say = el("p", "fi-say", box), day = el("div", "fi-day", box), name = el("div", "fi-name", box), foot = el("div", "fi-foot", box), meter = el("div", "fi-meter", foot), keys = el("div", "fi-keys", foot), stop = btn("stop", keys), main = btn("main", keys), calm = btn("easy", keys);
  meter.innerHTML = "<i class='fi-line'></i><span class='fi-in'>" + ic("fish") + "</span>"; meter.setAttribute("role", "img"); say.setAttribute("role", "status"); name.setAttribute("role", "status"); box.dataset.s = "off";
  function btn(c, to){ var b = el("button", "fi-b " + c, to); b.type = "button"; b.innerHTML = "<span class='fi-ic'></span><b></b><kbd></kbd>"; return b; }
  function l(p, x){ return p[o.lang() === "ko" ? 1 : 0].replace(/\{(\w+)\}/g, function(q, i){ return x && x[i] !== undefined ? x[i] : q; }); }
  function set(b, icon, word, key){ var h = icon + word + key; if (b._h === h) return; b._h = h; b.children[0].innerHTML = ic(icon); b.children[1].textContent = word; b.children[2].textContent = key || ""; }
  function tell(x, ms){ if (o.say) return o.say(x, ms || 4200); clearTimeout(sayT); say.textContent = x; say.classList.add("on"); sayT = setTimeout(function(){ say.classList.remove("on"); }, ms || 4200); }
  function hush(){ if (o.say) return o.say(""); clearTimeout(sayT); say.classList.remove("on"); }
  function snd(n, x){ if (o.sound) o.sound(n, x); }
  function buzz(p){ try { if (navigator.vibrate && !o.calm()) navigator.vibrate(p); } catch(e){} }
  function world(){ return root.TPShells ? TPShells.world() : { fish: 0, most: 10, pays: 6, driver: 1, all: 0, sorts: {} }; }
  function fname(f){ var F = T.FISH[f]; return F ? o.lang() === "ko" ? F.ko : F.en : ""; }
  function to(s){ S = s; t0 = o.clock(); sig = ""; box.dataset.s = s; box.classList.toggle("on", s !== "off"); if (o.shown) o.shown(s !== "off"); }
  function line(x){ m = x; o.F.told(o.me().id, x); if (o.send) o.send(T.write(x)); }
  function from(){ var p = o.me(); return o.from ? o.from() : { x: p.x, z: p.z, q: p.q, y: p.y }; }
  /* the water one throws into: the nearest, looked for from where one faces. Only some directions are tried, so after turning round on the same spot the same water could be missed, and Fish, just offered, said "too far": water found from here stays good as long as the way to it is free */
  var last = null;
  function where(){ var f = from(), t = T.shore(o.ground, f.x, f.z, f.q, f.y); if (t){ last = { x: f.x, z: f.z, y: f.y, t: t }; return t; } if (!last || Math.hypot(f.x - last.x, f.z - last.z) > .6 || (f.y === undefined) !== (last.y === undefined) || Math.abs((f.y || 0) - (last.y || 0)) > .6 || indoors() || !T.deep(o.ground, last.t.x, last.t.z) || !T.open(o.ground, f.x, f.z, last.t.x, last.t.z, f.y)) return null; return last.t; }
  /* stands somebody indoors or under a roof? a rod there went through the wall (fish-core.js) */
  /* where the eyes find room behind whoever fishes: over the shoulder, over the other one, from the side; nearer only if a house stands all round. They were put behind a wall, which then opened round one like a room (the owner's picture, 2 Jan 2027) */
  var room = null; function free(p, q, n, c, wide){
    if (room && room.s === (m && m.s) && room.w === wide && Math.hypot(room.x - p.x, room.z - p.z) < .6) return room.e; var A = wide ? [-2.09, 2.09, -1.5, 1.5] : [-2.74, 2.74, -2.1, 2.1, -1.5, 1.5], R = wide ? 3.45 : 5.7, H = wide ? 1.95 : 2.7, G = o.ground, best = [A[0], R, H], most = 0;
    if (G.top && from().y !== undefined) for (var i = 0; i < A.length && most < R; i++){ var X = n * Math.cos(A[i]) + c * Math.sin(A[i]), Z = c * Math.cos(A[i]) - n * Math.sin(A[i]), d = .5; while (d < R && G.top(p.x + X * (d + .3), p.z + Z * (d + .3)) < p.y + .9 + (H - .9) * d / R) d += .25; d = Math.min(d, R); if (d > most + .6){ most = d; best = [A[i], Math.max(d, 1.9), H + (R - d) * .12]; } }
    room = { s: m && m.s, w: wide, x: p.x, z: p.z, e: best }; return best; }
  function indoors(){ var f = from(); return f.y !== undefined && !!o.ground.roofed && o.ground.roofed(f.x, f.z, f.y); }

  function cast(){ if (o.steady && !o.steady()){ tell(l(W.sFast)); return false; } var a = where(); if (!a){ tell(l(indoors() ? W.sIn : W.sFar)); return false; } hush(); var s = (Math.random() * 4294967296) >>> 0, g = o.mood ? o.mood(a.x, a.z) : ""; line({ k: "c", t: o.clock() + 900, x: a.x, z: a.z, s: s, f: "", mood: g }); hint = 0; name.classList.remove("on"); kept = null; to("wait"); snd("cast"); if (hinted < 3){ hinted++; tell(l(W.sWait), 5200); } return true; }
  function hook(){ var f = T.pick(T.water(o.place), m.s, T.night(o.clock())); if (!f) return; var john = m.mood === "john"; tug = T.tug(m.s, f, easy); slips = 0; line({ k: "h", t: o.clock(), x: m.x, z: m.z, s: m.s, f: f, T: tug }); to("tug"); tell(l(easy ? W.sEasy : W.sHold), 3000); snd("hook"); buzz(40); if (john) tell(l(W.sJohn), 3000); }
  function out(){ var one = o.F.of(o.me().id); line({ k: "g", t: o.clock(), x: one ? one.x : m.x, z: one ? one.z : m.z, s: m.s, f: m.f }); held = false; to("got"); hush(); var cm = T.cm(m.f, m.s), w = world(); funny = w.fish >= w.most;
    name.innerHTML = "<b></b><span></span>"; name.children[0].textContent = l(W.cm, { f: fname(m.f), n: cm }); name.children[1].textContent = w.sorts[m.f] ? "" : l(W.first); name.classList.add("on"); snd("out"); if (!w.sorts[m.f]) document.dispatchEvent(new CustomEvent("tp-win", { detail: { much: 1, still: true } })); buzz([30, 40, 60]); }
  function verse(){
    var w = world(), mine = m, cm = T.cm(m.f, m.s), key = Math.round(m.t).toString(36) + "|" + (m.s >>> 0).toString(36); to("ask"); name.classList.remove("on"); var g = ++vq, by = !!(o.rider && o.rider());
    root.TPQuest.ask({ f: o.talk ? o.talk() : null, kind: "fish", tries: false, title: l2(W.title, { f: 0 }, mine.f), missed: W.missed, after: W.after, go: W.again, fish: { key: key, f: mine.f, cm: cm, boat: by }, more: function(){ var n = world(); return l(by ? W.shared : W.more, { n: n.fish, m: n.most }); } }).then(function(r){
      if (dead || g !== vq || S !== "ask") return;
      if (r.ok){ r.key = key; r.boat = by; line({ k: "y", t: o.clock(), x: mine.x, z: mine.z, s: mine.s, f: mine.f }); kept = r; to("kept"); snd("kept"); if (o.kept) o.kept(mine, r); netted(); } else back(r.ok === false ? W.sMiss : W.sMiss);
    });
  }
  /* The badge "The net held!" (fi_net, John 21:11): 153 fish whose verse was right, over all days, as the account has counted them */
  function netted(){ if (typeof RRG === "undefined" || !RRG.user || (RRG.achievements || {}).fi_net) return; if (world().all >= 153) RRG.unlockAchievement("fi_net"); }
  function l2(p, x, f){ var F = T.FISH[f]; return [p[0].replace("{f}", (F.named ? "" : "the ") + F.en), p[1].replace("{f}", F.ko + ((F.ko.charCodeAt(F.ko.length - 1) - 44032) % 28 ? "을" : "를"))]; }
  function back(why){ line({ k: "n", t: o.clock(), x: m.x, z: m.z, s: m.s, f: m.f }); to("miss"); name.classList.remove("on"); tell(l(why), 5200); snd("back"); }
  function start(){ if (S !== "off" || dead) return false; return cast(); }
  function pack(quiet){ if (S === "off") return; if (S === "ask" && root.TPWorld) TPWorld.close(); vq++; held = false; hush(); name.classList.remove("on"); var id = o.me().id; to("off"); if (!quiet) o.F.told(id, { k: "e", t: o.clock() }); if (o.send) o.send(""); m = tug = null; }

  function down(){ held = true; main.classList.add("held"); if (S === "wait"){ var n = o.clock() - m.t - T.N.fly, w = T.waits(m.s, m.mood); if (n >= w.bite) hook(); else if (n > 0) { tell(l(W.sEarly), 2600); held = false; } } else if (S === "miss" || S === "kept" || S === "late"){ if (o.clock() - t0 > 500) cast(); held = false; } else if (S === "off") start(); }
  function up(){ held = false; main.classList.remove("held"); }
  main.addEventListener("pointerdown", function(e){ if (e.button) return; e.preventDefault(); try { main.setPointerCapture(e.pointerId); } catch(x){} down(); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(n){ main.addEventListener(n, up); }); main.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  main.addEventListener("click", function(e){ if (!e.pointerType && !e.detail && S !== "tug"){ down(); up(); } else if (!e.pointerType && !e.detail) { held = !held; } });      // Enter or a screen reader: one press holds, the next lets go
  stop.addEventListener("click", function(){ pack(); }); calm.addEventListener("click", function(){ if (S === "wait" && o.over){ if (o.over() !== false){ hush(); S = "miss"; t0 = 0; setTimeout(function(){ if (!dead && S === "miss") cast(); }, 420); } return; } easy = !easy; try { localStorage.setItem("tp_fish_easy", easy ? "1" : "0"); } catch(e){} if (tug) tug.easy = easy; if (easy) tell(l(W.sEasy), 3000); sig = ""; });
  function typing(e){ var t = e.target; return o.busy && o.busy() || S === "ask" || t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) || e.ctrlKey || e.metaKey || e.altKey; }
  function kd(e){ if (dead || S === "off" || typing(e)) return; if (e.code === "Space"){ if (e.target && e.target !== main && e.target.closest && e.target.closest("button, a")) return; e.preventDefault(); if (!e.repeat) down(); } else if (e.code === "Escape"){ e.preventDefault(); pack(); } }
  function ku(e){ if (e.code === "Space") up(); }
  addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", up);

  function paint(){
    var t = !!(root.matchMedia && matchMedia("(any-pointer: coarse)").matches), w = world(), n = o.clock(), D = tug && S === "tug" ? tug.dart ? 2 : tug.warn ? 1 : 0 : 0, bite = S === "wait" && n - m.t - T.N.fly >= T.waits(m.s, m.mood).bite, x = [S, D, bite, held, w.fish, w.most, o.lang(), t, easy].join(); if (x !== sig){ sig = x; box.classList.toggle("keyed", !t); var sp = o.lang() === "ko" ? "스페이스" : "Space";
      if (S === "wait") set(main, bite ? "rod" : "float", l(bite ? W.pull : W.wait), bite ? sp : ""); else if (S === "tug") set(main, D === 2 ? "hand" : "wind", l(easy ? W.reel : D === 2 ? W.let : held ? W.reel : W.hold), easy ? "" : sp); else set(main, "rod", l(W.cast), sp);
      main.classList.toggle("now", bite || S === "tug" && D === 0 && !easy && !held); main.classList.toggle("off_", S === "tug" && D === 2 && !easy); set(stop, "stop", l(W.stop), "Esc"); if (S === "wait" && o.over) set(calm, "swap", l(W.over)); else set(calm, "easy", l(W.easy)); calm.setAttribute("aria-pressed", S === "wait" && o.over ? "false" : easy); calm.hidden = S !== "tug" && S !== "wait"; main.hidden = S === "got" || S === "ask"; stop.hidden = S === "ask" || S === "got";
      day.innerHTML = ic("fish") + "<span></span>"; day.lastChild.textContent = w.fish >= w.most ? l(W.fun) : l(W.day, { n: w.fish, m: w.most }); }
    if (S === "tug" && tug){ meter.style.setProperty("--k", tug.left.toFixed(3)); meter.style.setProperty("--s", clamp(tug.strain, 0, 1).toFixed(2)); meter.classList.toggle("dart", tug.dart); meter.setAttribute("aria-label", l(W.meter) + ": " + Math.round((1 - tug.left) * 10) * 10 + "%"); }
  }
  return {
    get on(){ return S !== "off"; }, get state(){ return S; }, get near(){ return !!near; }, get tug(){ return tug; }, start: start, stop: pack, can: function(x, z, y){ return T.shore(o.ground, x, z, 0, y); }, down: down, up: up, paint: function(){ sig = ""; paint(); },
    left: function(){ if (S !== "off") pack(true); },      // walked away: the pose has ended by itself
    step: function(dt){
      if (dead) return; if (S === "off"){ if ((look += dt) > .3){ look = 0; near = where(); } return; }
      if ((look += dt) > .3){ look = 0; if (S !== "ask" && S !== "got" && indoors()){ pack(); tell(l(W.sIn), 4600); return; } }
      var n = o.clock(), one = o.F.of(o.me().id); if (!one && n > t0 + 300 && S !== "ask") return pack(true);
      if ((S === "wait" || S === "tug") && o.from){ var fr = o.from(), fa = Math.hypot(fr.x - m.x, fr.z - m.z); if (fa > 13){ back(W.sLeft); return; } }
      if (S === "wait" && m.mood === "none" && !hint && n - m.t > (o.over ? 9000 : 6500)){ hint = 1; tell(l(o.over ? W.sOver : W.sNone), 7000); snd("call"); } if (S === "wait" && m.mood === "john" && !hint && n - m.t > T.N.fly + 300){ hint = 1; }
      if (S === "wait"){ var w = T.waits(m.s, m.mood), a = n - m.t - T.N.fly; if (a >= w.bite && k !== m.s){ k = m.s; tell(l(W.sBite), 2600); snd("bite"); buzz(80); } if (a > w.gone){ line({ k: "n", t: n, x: m.x, z: m.z, s: m.s, f: "" }); to("late"); tell(l(W.sLate), 5000); } }
      else if (S === "tug"){ var was = tug.dart; if ((held || easy) && !tug.dart && (wind += dt) > .12){ wind = 0; snd("tick", { soft: true }); } tug.step(Math.min(dt, .1), held); if (tug.dart && !was){ snd("pull"); if (!easy && tug.i < 2) tell(l(W.sLet), 1500); } else if (was && !tug.dart && !easy && tug.i < 3) tell(l(W.sHold), 1500); if (tug.slips > slips){ slips = tug.slips; tell(l(W.sSlip), 2200); snd("slip"); buzz(30); } if (tug.done) out(); }
      else if (S === "got" && n - t0 > 2300){ if (funny) back(W.sFun); else verse(); }
      paint();
    },
    /* the eyes: over the shoulder with the water in front; once the fish is out, from the water, so that both faces are seen, with room beside them for the verse */
    view: function(C, p, dt){
      if (S === "off"){ turn = -1; return null; } var one = o.F.of(p.id), q = one && one.q != null ? one.q : p.q, n = Math.sin(q), c = Math.cos(q), wide = C.aspect > 1.15, front = S === "got" || S === "ask" || S === "kept" || S === "miss" && o.clock() - t0 < 1500, ask = S === "ask", afloat = !!(root.TPFloat && TPFloat.now);      /* what floats shifts the picture itself; upright the eyes only step back a little for it */
      turn = turn < 0 ? front ? 1 : 0 : clamp(turn + (dt || .016) / (o.calm() ? .01 : .95) * (front ? 1 : -1), 0, 1); aside = aside + ((ask && wide && !afloat ? 1 : 0) - aside) * (1 - Math.exp(-(dt || .016) * 5)); low = low + ((ask && !wide ? 1 : 0) - low) * (1 - Math.exp(-(dt || .016) * 5));
      var u = turn * turn * (3 - 2 * turn), mix = function(a, b){ return a + (b - a) * u; }, e = free(p, q, n, c, wide), a = mix(e[0], wide ? .25 : .2), r = mix(e[1], wide ? 3.6 : 4.4 + (afloat ? 2.3 : 1.1) * low), L = Math.sin(a) * r, d = Math.cos(a) * r, al = mix(0, 1.25 * aside), ad = mix((wide ? 1.7 : 2.9) * (Math.abs(e[0]) < 1.8 ? .15 : wide || Math.abs(e[0]) > 2.5 ? 1 : .35), 0);
      return { eye: [p.x + n * d + c * L, p.y + mix(e[2], 1.5), p.z + c * d - n * L], at: [p.x + n * ad + c * al, p.y + mix(wide ? .72 : .55, .9 - (afloat ? .12 : 1.05) * low), p.z + c * ad - n * al] };
    },
    end: function(){ if (dead) return; pack(); dead = true; removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", up); clearTimeout(sayT); box.remove(); }
  };
};
/* ── the bag of fish ── its line and its page in the world's bag, and what a merchant's window needs to say (BAG.md): what lies in it, by sort, and what is given for all of it */
var BAG = { word: ["Fish", "물고기"], gives: ["A merchant gives you {n} for all of them.", "상인에게 가져가면 모두 {n}를 줘요."], one: ["A merchant gives you {n} for it.", "상인에게 가져가면 {n}를 줘요."], more: ["Up to {m} more today.", "오늘 {m}마리까지 더 잡을 수 있어요."], full: ["That’s all for today. New fish tomorrow!", "오늘은 다 잡았어요. 내일 또 만나요!"], net: ["{n} of 153 fish for “The net held!”", "“그물이 찢어지지 않았다!”까지 153마리 중 {n}마리"] };
root.TPFishing.bag = { word: BAG.word, icon: IC.fish, on: function(){ var b = root.TPShells && TPShells.bag ? TPShells.bag() : null; return !!b && b.n > 0; }, side: function(){ return String(TPShells.bag().n); },
  list: function(ko){ var b = TPShells.bag(), F = root.TPFish.FISH; return Object.keys(b.sorts).filter(function(k){ return F[k] && b.sorts[k] > 0; }).sort(function(x, y){ return b.sorts[y] - b.sorts[x] || (x < y ? -1 : 1); }).map(function(k){ return { f: k, name: ko ? F[k].ko : F[k].en, n: b.sorts[k], pic: "fish/" + k + ".webp" }; }); },
  page: function(ko){ var b = TPShells.bag(), w = TPShells.world(), i = ko ? 1 : 0, left = w.most - w.fish; return '<ul class="fi-bag">' + root.TPFishing.bag.list(ko).map(function(x){ return '<li><img src="' + x.pic + '" alt="" width="63" height="41"><span>' + escapeHTML(x.name) + "</span><b>" + x.n + "</b></li>"; }).join("") + '</ul><p class="fi-worth">' + TPShells.icon() + "<span>" + escapeHTML(BAG[b.n > 1 ? "gives" : "one"][i].replace("{n}", TPShells.amount(b.pays))) + " <small>" + escapeHTML(left > 0 ? BAG.more[i].replace("{m}", left) : BAG.full[i]) + "</small></span></p>" + (typeof RRG !== "undefined" && RRG.user && !(RRG.achievements || {}).fi_net && w.all < 153 ? '<p class="fi-net"><img src="badges/fi_net.svg" alt="" width="30" height="30"><span>' + escapeHTML(BAG.net[i].replace("{n}", w.all)) + "</span></p>" : ""); } };
})(window);
