/* ride-ui.js — v2.731.0 · one stick and a button or two: riding with a thumb, or with the keys
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "make sure the controls are also really easy to use", "allow them to brake", "in case they forget where their vehicle is, they can
   recall it back to them", "allow first person and third person view", and for a bump "an indicator saying like, hey, be careful, not to stumble each other".
     const U = TPRideUI({ host, view, Z, lang, foot, own, typing })
       host    where the buttons go (it fills the picture)      view    what a finger or the mouse drags to look round (the picture)
       Z       rides() of ride3d.js                             lang()  "en" or "ko"
       foot(x, y, run)   the stick or the keys while nobody rides: right and ahead, -1 to 1. The place walks (together3d.js, push)
       own     false: the place has a stick of its own and tells U.stick(x, y); then none stands here
       say(words, ms)    the place's own line at the top, so that never two stand there      warn([EN, KO], icon)  the place's own way to say "Do not make each other stumble!"      typing()  true while somebody writes to the others: the keys are theirs then
     U.frame()   once a picture      U.happened(what, o)   from rides(): the sign, the first hints      U.paint()   after a change of language      U.end()
       near      the world's own list of things nearby (near.js: add, drop): then Get on, Get off, Ride along and Fly stand on ITS blue button, none is drawn here, and of the keys
                 only the ones that steer are listened to: the others belong to the world's buttons
       big       true: the world draws the large button too, and asks U.big() what it does while riding: { id, word: [EN, KO], icon, down(), up() } or null
   As the plan for the world's screen has it (the owner, 28 Dec 2026, "All of it."): never a row of buttons. The stick goes where the thumb goes (pull it back: brake,
   then backwards). The large button is what the ride can do just now: Brake, Land; it isn't there on foot. The blue one above it is the one thing that is here: Get on,
   Ride along, Fly, Get off. On a computer W A S D or the arrows, Space, E, R to call, V for the view; the finger's way to call and to the view is the place's (its bag). */
(function(){
"use strict";
var W = {
  car: ["Call my car", "내 차 부르기"], motorbike: ["Call my motorbike", "오토바이 부르기"], hoverboard: ["Call my hoverboard", "호버보드 부르기"], skateboard: ["Call my skateboard", "스케이트보드 부르기"], glider: ["Call my hang glider", "행글라이더 부르기"],
  call: ["Call", "부르기"], on: ["Get on", "타기"], off: ["Get off", "내리기"], coming: ["Coming", "오는 중"], brake: ["Brake", "브레이크"], jump: ["Jump", "점프"], land: ["Land", "착륙"], fly: ["Fly", "날기"], rise: ["Up", "위로"], onward: ["Fly", "날기"], sail: ["Hang glider", "행글라이더"], loose: ["Own wings", "내 날개로"], boost: ["Boost", "부스트"], follow: ["Fly along", "나란히 날기"], alone: ["Fly on my own", "혼자 날기"], wings: ["Fly", "날기"], along: ["Ride along", "같이 타기"], stick: ["Stick to ride with", "운전 스틱"],
  sign: ["Do not make each other stumble!", "서로 부딪히지 않게 주의하세요!"],
  hPlayT: ["Steer with the stick. Boost makes you faster, Jump jumps.", "스틱으로 운전해요. 부스트로 빨라지고, 점프로 뛰어요."], hPlayK: ["Drive with W A S D. Shift boosts, Space jumps.", "W A S D로 운전해요. Shift는 부스트, 스페이스는 점프예요."],
  hSlideT: ["Hold Jump in a bend and you drift. Let go for a push!", "커브에서 점프를 누르고 있으면 드리프트해요. 손을 떼면 쭉 나가요!"], hSlideK: ["Hold Space in a bend and you drift. Let go for a push!", "커브에서 스페이스를 누르고 있으면 드리프트해요. 손을 떼면 쭉 나가요!"],
  hCarT: ["Push the stick where you want to go. Pull it back to slow down.", "스틱을 가고 싶은 쪽으로 미세요. 뒤로 당기면 느려져요."], hCarK: ["Drive with W A S D or the arrow keys, brake with Space.", "W A S D나 화살표 키로 움직이고, 스페이스로 멈춰요."],
hAirT: ["Tap Fly: you run, your hang glider opens, and the wind lifts you.", "날기를 누르면 달리면서 행글라이더가 펴지고, 바람이 올려 줘요."], hAirZ: ["Press Z: you run, your hang glider opens, and the wind lifts you.", "Z를 누르면 달리면서 행글라이더가 펴지고, 바람이 올려 줘요."], hAirK: ["Press E: you run, your hang glider opens, and the wind lifts you.", "E를 누르면 달리면서 행글라이더가 펴지고, 바람이 올려 줘요."],
  hGuestT: ["You're riding along. Drag to look around, and give a wave!", "같이 타고 있어요. 화면을 밀어 둘러보고, 인사도 해 보세요!"], hGuestK: ["You're riding along. Drag to look around, press E to get off.", "같이 타고 있어요. 화면을 끌어 둘러보고, E를 누르면 내려요."],
  with: ["{name} is riding along with you!", "{name}님이 같이 타요!"], tight: ["{name} would like to ride along. Move on a little, there's no room here.", "{name}님이 같이 타고 싶어 해요. 여기는 좁으니 조금만 앞으로 가 주세요."],
  full: ["Somebody already rides along with {name}.", "{name}님 옆자리에는 이미 다른 사람이 있어요."], going: ["{name} was already on the way. Ask again when they stop.", "{name}님이 벌써 출발했어요. 멈추면 다시 눌러 보세요."], away: ["{name} is away from the screen just now.", "{name}님은 지금 화면 앞에 없어요."], again: ["That took too long. Press Ride along once more.", "시간이 너무 걸렸어요. 같이 타기를 한 번 더 눌러 보세요."], later: ["You can get off once you've landed.", "착륙한 다음에 내릴 수 있어요."],
  hFlyT: ["Stick up to stay high, down to dive. Jump lets go, Land lands.", "스틱을 밀면 높이를 지키고, 당기면 내려가요. 점프하면 뛰어내려요."], hFlyK: ["W to stay high, S to dive. Space lets go, Z sets you down.", "W로 높이를 지키고, S로 내려가요. 스페이스는 뛰어내리기, Z는 바로 착륙이에요."],
  hFlyPT: ["Stick up to stay high, down to dive. Land sets you both down.", "스틱을 밀면 높이를 지키고, 당기면 내려가요. 착륙을 누르면 둘이 같이 내려요."], hFlyPK: ["W to stay high, S to dive. Z sets you both down.", "W로 높이를 지키고, S로 내려가요. Z를 누르면 둘이 같이 내려요."],
  hAirBT: ["Tap Fly for your own wings. The hang glider goes farther.", "날기를 누르면 내 날개로 날아요. 행글라이더는 더 멀리 가요."], hAirBK: ["Press Z for your own wings, or E for the hang glider.", "Z를 누르면 내 날개로, E를 누르면 행글라이더로 날아요."],
  hOwnT: ["Hold Up to rise, let go to glide. Land sets you down right there.", "위로를 누르고 있으면 올라가고, 착륙을 누르면 바로 그 자리에 내려요."], hOwnK: ["Hold Space to rise, let go to glide. Z sets you down right there.", "스페이스를 누르고 있으면 올라가고, Z를 누르면 바로 착륙해요."],
  spent: ["The wind has lifted you already. Walk up higher first, or glide down.", "바람이 이미 한 번 올려 줬어요. 더 높이 걸어 올라가거나 아래로 날아가세요."],
  shore: ["Only the hoverboard and the hang glider cross deep water.", "깊은 물 위는 호버보드와 행글라이더만 건널 수 있어요."],
  pair: ["You fly beside {name}. Steer, and you are on your own again.", "{name}님 옆에서 날고 있어요. 방향을 바꾸면 다시 혼자 날아요."],
  noshore: ["Ride to the shore first, then get off.", "먼저 물가로 가서 내리세요."]
};
/* small drawings, 24 x 24, in the lines of icons.css; only this page needs them */
var IC = {
  car: "<path d='M3 15.5V13a2 2 0 0 1 2-2h1.6l2-4h6l3 4H19a2.2 2.2 0 0 1 2.2 2.2v2.3h-2'/><circle cx='7.4' cy='16' r='2.4'/><circle cx='16.8' cy='16' r='2.4'/><path d='M9.8 15.5h4.6'/>",
  motorbike: "<circle cx='5.6' cy='16' r='3.4'/><circle cx='18.4' cy='16' r='3.4'/><path d='M5.6 16l4-5h5.6l3.2 5M9.6 11L8 9H5.4M15.2 11l-1.6-4h2.8'/>",
  hoverboard: "<path d='M3 10.5h18l-2.4 3.2H5.4z'/><path d='M7.5 17.2h2.4M14.1 17.2h2.4M10.8 20h2.4'/>",
  skateboard: "<path d='M2.8 9.5l2.6 2.6h13.2l2.6-2.6'/><circle cx='7.6' cy='16' r='1.9'/><circle cx='16.4' cy='16' r='1.9'/>",
  glider: "<path d='M2.5 9.5L12 4.5l9.5 5L12 8.6z'/><path d='M8 9.2L9.6 17h4.8L16 9.2'/>",
  wings: "<path d='M10.800 17.500C10.800 11 8 6 2 4.500c.1 2.600.9 4.500 2.300 5.800l-1.200.2c.6 2 1.700 3.300 3.200 4l-1 .5c1.200 1.600 3 2.500 5.500 2.500z'/><path d='M13.200 17.500C13.200 11 16 6 22 4.500c-.1 2.600-.9 4.500-2.300 5.800l1.200.2c-.6 2-1.700 3.300-3.200 4l1 .5c-1.200 1.600-3 2.500-5.500 2.500z'/>",
  off: "<path d='M12 4v9M8 9.5l4 4 4-4'/><path d='M4.5 19.5h15'/>", brake: "<circle cx='12' cy='12' r='6.4'/><path d='M12 9v3.6M12 15.2h.01M4.6 6a9.6 9.6 0 0 0 0 12M19.4 6a9.6 9.6 0 0 1 0 12'/>",
  jump: "<path d='M12 14V4.5M8 8.2l4-4 4 4'/><path d='M4.5 19.5h4l1.6-2h3.8l1.6 2h4'/>", boost: "<path d='M5 5.500l6.500 6.500L5 18.500M12.500 5.500l6.500 6.500-6.500 6.500'/>", rise: "<path d='M6 12.500l6-6 6 6M6 19l6-6 6 6'/>", land: "<path d='M4 6.5l9 6.5M13 8v5H7.8'/><path d='M4.5 19.5h15'/>",
  along: "<circle cx='8.4' cy='7.6' r='3.2'/><path d='M2.6 19.5v-.9a5.8 5.8 0 0 1 11.6 0v.9'/><path d='M18.6 9.2v6.4M15.4 12.4h6.4'/>",
  steps: "<path d='M8 3.5c1.9 0 2.8 2 2.6 4.3-.1 1.6-.8 2.7-.9 4.2H5.9C5.6 10.4 5 9.3 5.1 7.4 5.2 5 6.3 3.5 8 3.5z'/><path d='M6 14.8h3.6V16a1.8 1.8 0 0 1-3.6 0z'/><path d='M16 7.2c-1.9 0-2.8 2-2.6 4.3.1 1.6.8 2.7.9 4.2h3.8c.3-1.6.9-2.7.8-4.6-.1-2.4-1.2-3.9-2.9-3.9z'/><path d='M14.4 18.5H18v1.2a1.8 1.8 0 0 1-3.6 0z'/>"
};
function ic(n){ return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + IC[n] + "</svg>"; }
function clip(x, a, b){ return x < a ? a : x > b ? b : x; }
function el(tag, cls, to){ var e = document.createElement(tag); if (cls) e.className = cls; if (to) to.appendChild(e); return e; }
var GO = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d", ShiftLeft: "shift", ShiftRight: "shift" };

window.TPRideUI = function(o){
  var Z = o.Z, dead = false, jumps = false, keys = {}, thumb = { x: 0, y: 0, on: false }, pressed = false, tapped = false, sig = "", hush = 0, setT = 0, told = {}, wasNear = false;
  var box = el("div", "ride-ui", o.host), pad = el("div", "ride-pad", box), knob = el("i", "", pad), right = el("div", "ride-right", box), say = el("p", "ride-say", box), sign = el("p", "ride-sign", box);
  function btn(cls, to){ var b = el("button", "ride-b " + cls, to); b.type = "button"; b.innerHTML = "<span class='ride-ic'></span><b></b><kbd></kbd>"; return b; }
  var off = btn("act", right), main = btn("main", right), now = null, listed = "", listed2 = "", N = o.near || null; say.setAttribute("role", "status"); sign.setAttribute("role", "status"); pad.setAttribute("role", "img");
  // they turn see-through after a while, like everywhere one walks (quiet.js): the place runs that once for all its buttons, or with quiet: true it is run here
  [off, main].forEach(function(b){ b.setAttribute("data-fades", ""); }); pad.setAttribute("data-fades", "stick"); var quiet = o.quiet && window.TPQuiet ? TPQuiet({ view: box, busy: function(){ return say.classList.contains("on") || sign.classList.contains("on"); } }) : null; if (quiet) quiet.start();
  function T(k){ return W[k][o.lang && o.lang() === "ko" ? 1 : 0]; }
  function touch(){ return !!(window.matchMedia && matchMedia("(any-pointer: coarse)").matches); }
  function set(b, icon, word, key, full){ var h = icon + word + key; if (b._h === h) return; b._h = h; b.children[0].innerHTML = ic(icon); b.children[1].textContent = word; b.children[2].textContent = key; b.setAttribute("aria-label", full || word); }

  /* ── the stick ── */
  var id = 0; function lift(e){ if (!id || e && (e.pointerId || 1) !== id) return; id = 0; thumb.x = thumb.y = 0; thumb.on = false; pad.classList.remove("held"); knob.style.transform = ""; pad.style.setProperty("--push", 0); }
  function move(e){ var b = pad.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left) / r - 1, y = (e.clientY - b.top) / r - 1, l = Math.hypot(x, y) || 1, m = Math.min(1, l / .92); knob.style.transform = "translate(" + x / l * m * r * .56 + "px," + y / l * m * r * .56 + "px)"; pad.style.setProperty("--push", m.toFixed(2)); thumb.x = x / l * m; thumb.y = -y / l * m; thumb.on = true; }
  pad.addEventListener("pointerdown", function(e){ e.preventDefault(); if (id) return; id = e.pointerId || 1; pad.classList.add("held"); try { pad.setPointerCapture(e.pointerId); } catch(x){} move(e); }); pad.addEventListener("pointermove", function(e){ if (id && (e.pointerId || 1) === id) move(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(n){ pad.addEventListener(n, lift); }); pad.addEventListener("contextmenu", function(e){ e.preventDefault(); });

  /* ── the buttons ── the large one works as long as it is held, so a brake is a brake */
  function down(e){ if (e.button) return; e.preventDefault(); if (Z.mine.riding){ pressed = true; main.classList.add("held"); press(); try { main.setPointerCapture(e.pointerId); } catch(x){} } }
  function up(){ pressed = false; main.classList.remove("held"); }
  main.addEventListener("pointerdown", down); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(n){ main.addEventListener(n, up); }); main.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  main.addEventListener("click", function(e){ if (!Z.mine.riding) onOff(); else if (!e.pointerType && !e.detail) press(true); });      // a click without a pointer: Enter, or a screen reader
  off.addEventListener("click", doIt);
  function press(once){ var m = Z.mine; if (!m.riding) return; if (m.kind === "glider"){ if (m.air){ if (!m.down) tapped = true; var at = m.state ? m.state.fl : 0; if (!m.down || at - setT > .7){ Z.land(!m.down); setT = at; } /* a hurried second tap is no change of mind */ } else Z.push({ jump: true }); } else if (m.kind === "wings"){ if (m.air) Z.land(); } else if (once) { pressed = true; setTimeout(up, 900); } }
  /* the one thing that is here */
  function here(){ var m = Z.mine; if (o.wet && o.wet()) return null; /* in a boat, or with the rod out */ if (m.foot){ if (m.join) return { id: "along", icon: "along", who: m.join.name, at: m.join.id, go: function(){ var j = Z.mine.join; if (j) Z.join(j.id); } }; if (!m.worn && m.near && !m.air) return { id: "on", icon: m.own || "car", go: function(){ Z.on(); } }; return m.worn && (m.bird || !o.big) ? { id: m.bird ? "sail" : "fly", icon: "glider", go: function(){ Z.fly(); } } : null; } if (m.riding && !m.guest && m.air && m.mate && !m.mate.on) return { id: "follow", icon: "along", who: m.mate.name, at: m.mate.id, go: function(){ var j = Z.mine.mate; if (j) Z.follow(j.id); } }; if (m.riding && m.kind === "glider" && !m.guest && m.air && m.bird && !m.with) return { id: "loose", icon: "wings", go: function(){ Z.loose(); } }; if (m.riding && !m.guest && m.air && m.mate) return { id: "alone", icon: "wings", go: function(){ Z.follow(null); } }; if (m.riding && m.kind === "wings") return null; if (m.riding) return m.kind === "glider" && !m.guest || m.off ? null : { id: "off", icon: "off", go: function(){ Z.off(); } }; if (m.wait) return null; if (m.join) return { id: "along", icon: "along", who: m.join.name, at: m.join.id, go: function(){ var j = Z.mine.join; if (j) Z.join(j.id); } };
    if (m.worn && (m.bird || !o.big)) return { id: m.bird ? "sail" : "fly", icon: "glider", go: function(){ Z.fly(); } }; if (m.near) return { id: "on", icon: m.kind || "car", go: function(){ Z.on(); } }; if (N) return null; return m.coming ? { id: "coming", icon: m.kind || "car", go: function(){} } : m.none ? null : { id: "call", icon: m.kind || "car", full: m.kind || "car", go: function(){ Z.call(); } }; }
  /* beside a friend's car stands my own, or I carry the glider: that one can be had as well, it only comes after */
  function also(h){ var m = Z.mine; if (!h || h.id !== "along" || m.riding) return null; return m.near ? { id: "on", icon: (m.foot ? m.own : m.kind) || "car", go: function(){ Z.on(); } } : m.worn && (m.bird || !o.big) ? { id: m.bird ? "sail" : "fly", icon: "glider", go: function(){ Z.fly(); } } : null; }
  function doIt(){ var h = here(); if (h && !Z.busy) h.go(); }
  function onOff(){ doIt(); }
  /* Fly: a button of its own beside Jump, for the birds' wings and for whoever owns the hang glider (the owner, 29 Dec 2026: "Allow bird characters do the same jumping acrobatics as others on top of their flying button";
     30 Dec: "Separate the fly and special ability button"). Pressed it is off, from the ground or out of any jump or fall. In the air Land stands there, on the way down Fly again. Up there Jump's place is Up for the
     birds, held it rises, and on the glider still Jump: one lets go of it */
  /* a car, a motorbike, a skateboard or a hoverboard: Jump stands where Brake did (pulling back, or S, slows down anyway), held in a bend it drifts. Nothing of it while a race drives (Z.drive), unless it drives with these very controls (Z.wheel: then every vehicle has them, circuit-wheel.js); Z.may says what else it wants (T.PLAY in ride-core.js) */
  function plays(m){ var V = window.TPRide.KINDS[m.kind]; return m.riding && !m.guest && !m.foot && V && (Z.wheel || V.play && !Z.drive) ? Z.may || window.TPRide.PLAY : null; }
  function fly(){ if (Z.wheel) return null; var m = Z.mine, up_ = m.riding && !m.foot && /^(wings|glider)$/.test(m.kind); if (m.guest || m.wait) return null;
    if (up_ && m.air && !m.down) return { id: "land", icon: "land", word: W.land, down: function(){ Z.land(); } };
    if (up_ && m.kind === "wings" && m.air) return null; /* coming down on their own wings: Up in Jump's place is all it takes to fly on, a Fly beside it did the very same */
    if (up_ ? m.kind === "wings" : m.bird && (!m.riding || m.foot)) return { id: "wings", icon: "wings", word: W.fly, down: function(){ Z.flap(true); }, up: function(){ Z.flap(false); } };
    return up_ || (m.worn || m.bag) && (!m.riding || m.foot) ? { id: "soar", icon: "glider", word: W.fly, down: function(){ Z.soar(); } } : null; }
  /* Boost: the sprint of whatever one rides (the owner, 2 Jan 2027: "allow birds to have a boost button (functions like sprint)"). One button and one key for all of them, Shift: a tap keeps it on, held it lasts as long as it is
     held (sprint.js). o.sprint(down) is that key, o.fast() says whether it is on just now. Which ride has one is said here, and nowhere else; Z.noBoost: a race without it */
  function boost(){ var m = Z.mine; if (!o.sprint || Z.noBoost || !m.riding || m.guest || m.foot) return null; if (!Z.wheel && m.kind === "wings" && m.air && !m.down) return { id: "boost", icon: "boost", word: W.boost, down: function(){ o.sprint(true); }, up: function(){ o.sprint(false); }, on: function(){ return !!(o.fast && o.fast()); } };
    var M = plays(m); return M && M.boost !== false ? { id: "boost", icon: "boost", word: W.boost, down: function(){ o.sprint(true); }, up: function(){ o.sprint(false); }, on: function(){ return !!(o.fast && o.fast()); }, ring: function(){ var s = Z.mine.state; return s && s.fuel != null ? s.fuel : 1; } } : null; }
  function big(){ var m = Z.mine; if (!m.riding || m.guest) return null; if (Z.wheel) return { id: "hop", icon: "jump", word: W.jump, down: function(){ pressed = true; Z.push({ jump: true }); }, up: up }; if (m.foot) return { id: "jump", icon: "jump", word: W.jump, down: function(){ jumps = true; Z.push({ jump: true }); }, up: function(){ jumps = false; Z.push({ jump: false }); } };
    if (m.kind === "wings") return m.air ? { id: "rise", icon: "rise", word: W.rise, down: function(){ Z.flap(true); }, up: function(){ Z.flap(false); }, ring: function(){ return Z.mine.puff; } } : null;
    if (m.kind === "glider"){ var k = m.air && !m.down ? "land" : "fly"; if (!o.big) return { id: m.down ? "onward" : k, icon: k === "fly" ? "glider" : k, word: W[k], down: function(){ pressed = true; press(); }, up: up }; return !m.air || m.with /* nobody jumps off and leaves whoever comes along hanging there: Land is Fly's place already, and once is enough (the owner, 1 Jan 2027: "Why there are Two land buttons while on hang glider") */ ? null : { id: "leap", icon: "jump", word: W.jump, down: function(){ Z.leap(); } }; }
    var M = plays(m); if (M && M.jump !== false) return { id: "hop", icon: "jump", word: W.jump, down: function(){ pressed = true; Z.push({ jump: true }); }, up: up };
    return { id: "brake", icon: "brake", word: W.brake, down: function(){ pressed = true; press(); }, up: up }; }
  function eyes(){ Z.view.first = !Z.view.first; sig = ""; }

  /* ── keys ── by where they lie, so they work with a Korean keyboard too */
  function free(e){ var t = e.target; return !(o.typing && o.typing()) && !(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) && !e.ctrlKey && !e.metaKey && !e.altKey; }
  function keyDown(e){ if (dead || !free(e)) return; var g = GO[e.code]; if (g){ keys[g] = true; if (e.code.slice(0, 5) === "Arrow") e.preventDefault(); return; } if (N) return; if (e.repeat){ if (e.code === "Space") e.preventDefault(); return; } var m = Z.mine; if (e.code === "Space"){ if (!m.riding && (!m.worn || o.jumps) || m.guest || e.target && e.target.closest && e.target.closest("button, a") && e.target !== main) return; e.preventDefault(); if (!m.riding){ onOff(); return; } keys.space = true; press(); } else if (e.code === "KeyE"){ doIt(); } else if (e.code === "KeyR"){ if (!m.riding && !m.coming && !m.near && !m.worn && !m.wait) Z.call(); } else if (e.code === "KeyV"){ eyes(); } }
  function keyUp(e){ var g = GO[e.code]; if (g) keys[g] = false; if (e.code === "Space") keys.space = false; }
  function drop(){ keys = {}; up(); lift(); } addEventListener("keydown", keyDown); addEventListener("keyup", keyUp); addEventListener("blur", drop); document.addEventListener("visibilitychange", drop);

  /* ── a look round ── where the finger or the mouse goes the eyes go, never the other way round */
  var look = null, V = o.view; function lookDown(e){ if (look || e.button) return; look = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; } function lookMove(e){ if (!look || e.pointerId !== look.id) return; if (e.pointerType === "mouse" && !(e.buttons & 1)){ look = null; Z.view.hold(false); return; } var dx = e.clientX - look.x, dy = e.clientY - look.y; look.far += Math.abs(dx) + Math.abs(dy); look.x = e.clientX; look.y = e.clientY; if (look.far > 7) Z.view.hold(true); if (look.far > 7) Z.view.look(-dx * .0062, -dy * .0042); } function lookUp(e){ if (look && e.pointerId === look.id){ look = null; Z.view.hold(false); } }
  if (V){ V.addEventListener("pointerdown", lookDown); addEventListener("pointermove", lookMove); addEventListener("pointerup", lookUp); addEventListener("pointercancel", lookUp); }

  /* ── words ── */
  function tell(x, ms){ if (o.say){ o.say(x, ms || 6500); return; } say.textContent = x; say.classList.add("on"); clearTimeout(hush); hush = setTimeout(function(){ say.classList.remove("on"); }, ms || 6500); }
  function hide(){ if (N && N.did) N.say("", { of: "rideHint" }); if (o.say) o.say(""); else say.classList.remove("on"); }
  /* a hint: in the world the one place for words looks after it (near.js): a few seconds, never two together, none at speed, and gone for good once somebody has done it */
  var knows = {}; function did(k){ if (knows[k]) return; knows[k] = 1; if (N && N.did) N.did("ride-" + k); }
  function once(k, x, by){ if (N && N.did){ var was = 0; try { was = +localStorage.getItem("tp_ride_" + k) || 0; } catch(e){} told[k] = 1; if (was < 2) N.say(x, { hint: "ride-" + k, of: "rideHint", by: by || "" }); return; } var n = 0; try { n = +localStorage.getItem("tp_ride_" + k) || 0; localStorage.setItem("tp_ride_" + k, n + 1); } catch(e){} if (n < 2 && !told[k]){ told[k] = 1; tell(x); } }
  var signT = 0; function stumble(){ if (o.warn){ hide(); o.warn(W.sign, IC.steps); return; } sign.innerHTML = ic("steps") + "<span></span>"; sign.lastChild.textContent = T("sign"); sign.classList.add("on"); clearTimeout(signT); signT = setTimeout(function(){ sign.classList.remove("on"); }, 3400); hide(); }

  function paint(){ sig = ""; listed = listed2 = "~"; frame(); }
  function frame(){
    if (dead) return; var m = Z.mine, t = touch(), x = thumb.on ? thumb.x : (keys.d ? 1 : 0) - (keys.a ? 1 : 0), y = thumb.on ? thumb.y : (keys.w ? 1 : 0) - (keys.s ? 1 : 0), wet = !!(o.wet && o.wet()); if (wet) x = y = 0;
    if (m.guest){ if (o.foot) o.foot(0, 0); } else if (m.riding){ // where the thumb goes the ride goes; right back is the brake, and backwards once it stands
      var back = y < -.35 && Math.abs(y) > Math.abs(x) * .8, go = thumb.on ? back ? y : clip(Math.max(y, Math.abs(x) * .62), 0, 1) : y, turn = Math.sign(x) * Math.pow(Math.abs(x), 1.35), hold = pressed || keys.space, air = m.air && !Z.wheel, M = plays(m), hops = !!M && M.jump !== false;
      if (thumb.on && Math.hypot(x, y) < .14) go = turn = 0; if (m.foot){ Z.push({ fwd: Math.hypot(x, y) < .14 ? 0 : y, side: Math.hypot(x, y) < .14 ? 0 : x, fast: !thumb.on ? !!keys.shift || !!(o.fast && o.fast()) : Math.hypot(x, y) > .9 }); } if (o.foot) o.foot(0, 0); Z.push({ go: air && m.kind !== "wings" ? 0 : go, turn: turn, up: air ? Math.abs(y) > .3 ? y : 0 : 0, brake: m.kind === "glider" || m.kind === "wings" || hops ? false : !!hold, boost: !!(o.fast && o.fast()) && !!boost() }); if (M) Z.push({ jump: hops && !!hold }); if (!hold) tapped = false; /* a tap shorter than a picture still counts */ }
    else if (o.foot) o.foot(x, y, !!keys.shift || thumb.on && Math.hypot(x, y) > .9);
    if (m.riding && !m.guest && !m.foot){ if (!m.air){ if (Math.abs(m.v) > 2 && m.kind !== "glider") did("car"); } else { did("air"); if (m.kind === "wings"){ if (m.state && m.state.h > 1.5 && m.state.vy < -.2) did("own"); } else if (y < -.3 || tapped) did("fly"); } }
    if (m.worn && !m.riding && !told.air && (!N || N.now === "ride" || o.big && !m.bird)) once("air", T("hAir" + (m.bird ? "B" : "") + (t ? "T" : o.big && !m.bird ? "Z" : "K")), t || o.big && !m.bird ? "fly" : m.bird ? "" : "go"); /* only where the blue button says Fly just now */
    var s = [m.riding, m.bird, m.foot, m.with, m.kind, m.worn, m.near, m.coming, m.air, t, m.guest, m.off, m.wait, wet, m.down, m.riding && !!Z.hovering(), m.join ? m.join.id : "", o.lang && o.lang(), Z.busy && !m.riding].join(); if (s === sig) return; sig = s;
    box.classList.toggle("riding", m.riding); box.classList.toggle("keyed", !t); pad.hidden = !t || o.own === false || !!m.guest; pad.setAttribute("aria-label", T("stick")); box.dataset.kind = m.kind || "";
    var h = now = here(), B = big(), sp = o.lang && o.lang() === "ko" ? "스페이스" : "Space";
    if (N){ var key = h ? h.id + "|" + (h.at || "") + (m.riding && Z.hovering() ? "|water" : "") : ""; off.hidden = true; if (key !== listed){ listed = key; if (N.drop) N.drop("ride"); /* on my vehicle Get off comes before everything; a glider on the back can wait until there is nothing else */ if (h) N.add({ id: "ride", air: true, in: !!m.riding, last: h.id === "fly" || h.id === "sail" || h.id === "off" && !!Z.hovering(), far: function(){ var q = Z.mine; return q.riding ? Z.hovering() ? 9 : 0 : q.worn && !q.join ? 0 : q.join ? q.join.far : q.far; }, idle: h.id === "on", at: h.id === "on" ? function(){ return Z.mine.at || null; } : null, r: 9, icon: IC[h.icon], word: W[h.id], go: doIt }); } var h2 = also(h), k2 = h2 ? h2.id : ""; if (k2 !== listed2){ listed2 = k2; if (N.drop) N.drop("ride2"); if (h2) N.add({ id: "ride2", air: h2.id !== "on", last: h2.id !== "on", idle: h2.id === "on", far: function(){ return h2.id === "on" ? Z.mine.far : 0; }, at: h2.id === "on" ? function(){ return Z.mine.at || null; } : null, r: 9, icon: IC[h2.icon], word: W[h2.id], go: function(){ if (!Z.busy) h2.go(); } }); } }
    else { off.hidden = !h; if (h){ set(off, h.icon, T(h.id), h.id === "call" ? "R" : h.id === "coming" ? "" : h.id === "fly" && !o.jumps ? sp : "E", h.full ? T(h.full) : h.who ? T(h.id) + ", " + h.who : null); off.classList.toggle("wait", h.id === "coming"); off.classList.toggle("quiet", h.id === "call" || h.id === "coming"); } }
    main.hidden = !B || !!o.big; if (B && !o.big) set(main, B.icon, T(B.id), sp);
  }
  /* what happened to my own ride */
  function happened(what, x){ var t = touch() && !(keys.w || keys.a || keys.d); if (what === "bump" && x.sign) stumble(); else if (what === "on"){ if (x.kind !== "glider" && x.kind !== "wings") { if (plays(Z.mine)) once("play", T("hPlay" + (t ? "T" : "K"))); else once("car", T("hCar" + (t ? "T" : "K")), t ? "stick" : ""); } else hide(); } else if (what === "along"){ if (!x.mine) return; if (x.on === (Z.here || {}).id) { if (x.name) tell(T("with").replace("{name}", x.name), 3200); } else once("guest", T("hGuest" + (t ? "T" : "K")), t ? "" : "go"); } else if (what === "tight") tell(T("tight").replace("{name}", x.name || ""), 5000); else if (what === "full" || what === "going" || what === "away" || what === "again" || what === "later") tell(T(what).replace("{name}", x.name || ""), 4200); else if (what === "jump"){ var mw = Z.mine; if (mw.kind === "wings") once("own", T("hOwn" + (t ? "T" : "K")), "jump"); else once("fly", T("hFly" + (mw.with || window.TPHelper && TPHelper.kept && TPHelper.kept().on /* my helper is about to get on */ ? "P" : "") + (t ? "T" : "K"))); } else if (what === "hop") did("play"); else if (what === "push") did("slide"); else if (what === "down" && x.mine && !told.slide && plays(Z.mine) && (Z.may || {}).drift !== false) once("slide", T("hSlide" + (t ? "T" : "K")), "jump"); else if (what === "spent" || what === "shore" || what === "noshore") tell(T(what), 3600); else if (what === "pair") tell(T("pair").replace("{name}", x.name || ""), 4200); else if (what === "loose"){ hide(); once("own", T("hOwn" + (t ? "T" : "K")), "jump"); } else if (what === "off") hide(); }
  frame();
  return { box: box, big: big, fly: fly, boost: boost, here: here, paint: paint, frame: frame, happened: happened, tell: tell, stick: function(x, y){ thumb.x = x; thumb.y = y; thumb.on = !!(x || y); }, end: function(){ dead = true; if (N && N.drop){ N.drop("ride"); N.drop("ride2"); } if (quiet) quiet.stop(); removeEventListener("keydown", keyDown); removeEventListener("keyup", keyUp); removeEventListener("blur", drop); document.removeEventListener("visibilitychange", drop); if (V){ V.removeEventListener("pointerdown", lookDown); removeEventListener("pointermove", lookMove); removeEventListener("pointerup", lookUp); removeEventListener("pointercancel", lookUp); } clearTimeout(hush); clearTimeout(signT); box.remove(); } };
};
window.TPRideUI.IC = IC; window.TPRideUI.W = W;
})();
