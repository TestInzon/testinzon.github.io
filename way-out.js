/* way-out.js — v2.732.0 · out of the door, into the village
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "walking out the door from your house will ask a question: Do you want to enter into the village square?"; "even if you're just
   visiting someone's place, and you're walking around in it and whatnot, when you try to exit their place, it also triggers asking you to leave to the
   world"; "Like as if you can go together."
   All ten homes have one large opening in the back wall: that is their door. Whoever walks into it, or presses it, is asked once; a no puts them a few
   steps back inside, and it isn't asked again until they have been away from it. The same question, words and light for my own garage, a friend's
   garage I only look at (look-around.js) and one we stand in together (visit-live.js). No button on Home (the owner: "We don't need another button in the home").
     TPWayOut.on()                    is there anywhere to go? (TP_SQUARE in leave-seat.js)
     TPWayOut.button(host)            the button in the room
     TPWayOut.aim(h3, id, use)        the opening can be pressed: H.wander.more; gives back how to end it
     TPWayOut.watch({ at, id, ask })  at(): { x, z } of whoever walks, or null; ask() as they step into the opening; gives { stop, asked }
     TPWayOut.ask({ others, mine, stay, go, along, no })   the question
     TPWayOut.go({ at, from, with, back })     the light, and out: at: where the door is in the window; with: [seed, n], side by side (square.js, arrive)
     TPWayOut.seen(C, view, id)       where the opening is in the window, for the light */
(function(root){
"use strict";
/* THE ONE PLACE for the names: the world outside has none of its own yet. Only here, in both languages */
var NAME = { place: ["Village square", "마을 광장"], to: ["the village square", "마을 광장으로"], world: ["the wide world", "넓은 세상"] };
var W = {
  out: ["Go outside", "밖으로 나가기"],
  ask: ["Go out to {to}?", "{to} 나갈까요?"], askP: ["Step through the door and into {world}.", "문만 나서면 바로 {world}!"],
  withP: ["Ask {who} along, or go by yourself.", "{who} 같이 가자고 하거나 혼자 나가도 돼요."], shuts: ["Your garage closes behind you.", "내가 나가면 차고 문이 닫혀요."],
  stayed: ["Go out by yourself?", "혼자 나갈까요?"], stayedP: ["The others are staying here for now.", "다른 친구들은 조금 더 있고 싶대요."],
  go: ["Go out", "나가기"], along: ["Ask them along", "같이 가자고 하기"], alone: ["Go by myself", "혼자 나가기"], stay: ["Stay here", "여기 있기"],
  one: ["{name}", "{name}님에게"], two: ["{name} and {other}", "{name}님과 {other}님에게"], all: ["everybody here", "여기 있는 모두에게"]
};
/* the opening of each home: its middle, half its width where one walks and where one presses, how high. From tools/blender/homes/rooms */
var DOORS = { dolphin: [0, 1.62, 1.62, 2.6], kangaroo: [0, 1.62, 1.62, 2.7], turtle: [.03, 1.58, 1.58, 2.9], platypus: [-.05, 1.5, 1.5, 2.7], koala: [-.54, 1.24, 1.24, 2.5], wallaby: [-.16, 1.3, 1.3, 2.6], wombat: [-.05, 1.15, 1.35, 2.3],
  cockatoo: [-.05, 1.1, 1.5, 2.85], kookaburra: [-.05, 1.1, 1.5, 2.85], magpie: [-.05, 1.1, 1.5, 2.85] }, WALL = -2.62, SILL = -1.72, AWAY = 2.3;
var PICTURE = "assets/square/village-square.webp?v=2", open = null, going = false;
function l(p){ return p[RRG.langPref() === "ko" ? 1 : 0]; }
function w(k, p){ return l(W[k]).replace(/\{(\w+)\}/g, function(m, x){ return NAME[x] ? l(NAME[x]) : p && p[x] != null ? p[x] : ""; }); }
function esc(x){ return escapeHTML(String(x == null ? "" : x)); }
function calm(){ return !!(root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
function play(k){ if (root.TPSfx) TPSfx.play(k); }
function on(){ return root.TP_SQUARE !== false; }
function door(id){ return DOORS[id] || DOORS.dolphin; }
function names(L){ return L.length > 2 ? w("all") : w(L.length > 1 ? "two" : "one", { name: L[0], other: L[1] }); }

function button(host, press){
  if (!host) return null; var b = document.createElement("button"); b.type = "button"; b.className = "hs-pill way-go"; b.hidden = !on(); host.appendChild(b);
  function name(){ var h = RRG.ic("outside") + "<span>" + esc(w("out")) + "</span>"; if (b._h !== h){ b._h = h; b.innerHTML = h; } }
  name(); document.addEventListener("tp-lang-change", name); b.addEventListener("click", function(){ play("tap"); (press || function(){ alone({ from: root.TPVisit ? "visit" : "house" }); })(); }); return b;
}
/* the question for one person: own garage or a friend's, nobody else in it with me */
function alone(o){ return ask({ go: function(){ go({ at: o.at && o.at(), from: o.from, back: o.back }); }, no: o.no }); }

function aim(h3, id, use){
  if (!on() || !h3 || !h3.wander || !h3.wander.more) return function(){}; var D = door(id);
  return h3.wander.more(function(ray){
    var O = ray.ray.origin, d = ray.ray.direction, t = (WALL - O.z) / d.z, x = O.x + d.x * t, y = O.y + d.y * t; if (!(t > 0) || !isFinite(t) || Math.abs(x - D[0]) > D[2] || y < .05 || y > D[3]) return null;
    return { kind: "door", key: "out", name: w("out"), far: t, use: use };
  });
}
/* once for each time they walk in: after a question they first have to have been away from the door */
function watch(o){
  var D = null, ready = false, timer = setInterval(function(){
    var p = on() && !open && !going ? o.at() : null; if (!p) return; D = door(o.id()); var far = Math.hypot(p.x - D[0], p.z - WALL);
    if (!ready){ if (far > AWAY) ready = true; return; } if (p.z > SILL || p.z < WALL - 1 || Math.abs(p.x - D[0]) > D[1]) return; ready = false; o.ask();
  }, 90);
  return { stop: function(){ clearInterval(timer); }, asked: function(){ ready = false; } };
}
/* a few steps back inside: where they go to after a no */
function inside(id, p){ return [Math.max(-2.2, Math.min(-.4, p ? p.x : door(id)[0])), -.7]; }

function ask(o){
  if (open || going) return null; var L = o.others || [], e = document.createElement("div"), was = document.activeElement, q = open = { el: e, end: end };
  function draw(){
    var p = o.stayed ? w("stayedP") : L.length ? w("withP", { who: names(L) }) : w("askP"); if (o.mine && L.length) p += " " + w("shuts");
    e.innerHTML = '<div class="wo-veil" data-wo="no"></div><div class="wo-card" role="alertdialog" aria-modal="true" aria-labelledby="woH" aria-describedby="woP"><img src="' + PICTURE + '" alt="" width="1600" height="900"><h2 id="woH">' + esc(o.stayed ? w("stayed") : w("ask")) + '</h2><p id="woP">' + esc(p) + "</p>"
      + (L.length && !o.stayed ? '<button type="button" class="primary wo-wide" data-wo="along">' + RRG.ic("users") + "<span>" + esc(w("along")) + "</span></button>" : "")
      + '<div class="wo-two"><button type="button" data-wo="no">' + esc(w("stay")) + '</button><button type="button" data-wo="go"' + (L.length && !o.stayed ? "" : ' class="primary"') + ">" + esc(L.length ? w("alone") : w("go")) + "</button></div></div>";
  }
  function end(){ if (open !== q) return; open = null; root.removeEventListener("keydown", keys, true); document.removeEventListener("tp-lang-change", draw); e.classList.remove("on"); setTimeout(function(){ e.remove(); }, calm() ? 0 : 260); if (was && was.isConnected && was !== document.body) was.focus({ preventScroll: true }); }
  function keys(k){
    if (k.key === "Escape"){ k.preventDefault(); k.stopImmediatePropagation(); end(); if (o.no) o.no(); return; }
    if (k.key === "Tab"){ var B = [].slice.call(e.querySelectorAll("button")), i = B.indexOf(document.activeElement); k.preventDefault(); k.stopImmediatePropagation(); B[i < 0 ? (k.shiftKey ? B.length - 1 : 0) : (i + (k.shiftKey ? B.length - 1 : 1)) % B.length].focus(); return; }
    k.stopPropagation(); if (/^Arrow|^ $/.test(k.key) && document.activeElement.tagName !== "BUTTON") k.preventDefault();      // whoever still holds W doesn't walk on behind the question
  }
  e.className = "wo"; draw(); if (document.pointerLockElement) document.exitPointerLock(); document.body.appendChild(e); root.addEventListener("keydown", keys, true); document.addEventListener("tp-lang-change", draw);
  e.addEventListener("click", function(x){ var b = x.target.closest("[data-wo]"), a = b && b.getAttribute("data-wo"); if (!a || open !== q) return; end(); if (a === "no"){ play("tap"); if (o.no) o.no(); } else if (a === "go"){ o.go(); } else if (a === "along"){ play("confirm"); o.along(); } });
  play("open"); void e.offsetWidth; e.classList.add("on"); (e.querySelector(".primary") || e.querySelector("button")).focus({ preventScroll: true }); return q;
}
/* the daylight of outside comes in through the door and fills the window; the village opens out of the same light */
function go(o){
  if (going) return; going = true; o = o || {}; var e = document.createElement("div"), at = o.at || [innerWidth / 2, innerHeight * .46]; e.className = "wo-light"; e.style.setProperty("--x", Math.round(at[0]) + "px"); e.style.setProperty("--y", Math.round(at[1]) + "px");
  document.body.appendChild(e); play("doorUp"); void e.offsetWidth; e.classList.add("on");
  try { sessionStorage.removeItem("tp_sq_at"); } catch(x){}      // out of the door one stands at the square, not where one was the last time
  var url = "square.html?from=" + (o.from === "visit" ? "visit" : "house") + (o.with ? "&with=" + Math.floor(o.with[0]).toString(36) + "." + o.with[1] : "");
  setTimeout(function(){ rrgGo(url, !o.back); }, calm() ? 120 : 620); setTimeout(function(){ going = false; e.remove(); }, 9000);
}
function seen(C, view, id){
  if (!C || !view) return null; var D = door(id), p = C.position.clone().set(D[0], Math.min(1.3, D[3] / 2), WALL).project(C), b = view.getBoundingClientRect(); if (p.z > 1) return null;
  return [Math.max(b.left, Math.min(b.right, b.left + (p.x + 1) / 2 * b.width)), Math.max(b.top, Math.min(b.bottom, b.top + (1 - p.y) / 2 * b.height))];
}
root.addEventListener("pageshow", function(e){ if (!e.persisted) return; going = false; [].forEach.call(document.querySelectorAll(".wo-light"), function(x){ x.remove(); }); });
root.TPWayOut = { on: on, NAME: NAME, W: W, DOORS: DOORS, PICTURE: PICTURE, name: function(){ return l(NAME.place); }, to: function(){ return l(NAME.to); }, words: w, button: button, alone: alone, aim: aim, watch: watch, inside: inside, ask: ask, go: go, seen: seen, state: function(){ return { open: open, going: going }; } };
})(window);
