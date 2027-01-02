/* screen-more.js · four small helps over the world: who one plays with, calls wherever one is, the Bag held and slid, and calmer buttons on a computer
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "make suggestions on how to make the overworld ui better", and to the four that came back: "All four". How they stand on the screen: 13pages/friends-together/SCREEN.md, "Four helps".
     1  mates   the faces of the friends one plays with, beside the round map, each with how far and which way. A tap shows the way there, another one stops it
     2  calls   "Joy is starting a race", with Join beside it, wherever in 13 Universe one is. One at a time, seldom, never in the middle of something
     3  slide   the Bag held: ride, camera and telescope come out round it, and the finger slides onto one. A tap opens the Bag as ever
     4  short   on a computer a button that somebody knows by now keeps its sign and lays its word aside. Pointed at, or reached with Tab, it says it again
   ONE PLACE TO SWITCH THEM OFF: TPMore.ON below, each by itself, for everybody. Each player has the same four in Settings, "On the screen" (kept as prefs/screen: the letters of those that are off).

     const M = TPMore({ V, X, near, lead, host, l, lang, play, calm, touch, folk, friend, lobbies, game, free, mayCall, join, ride, face })       square.js, S.more_
        folk()      everybody heard: [{ id, name, x, z, near, friend, face, busy }]       friend(name)
        lobbies()   the lobbies open to everyone: [{ code, g, n, m, people: [{ name, avatarId, look }] }]       game(g) its name       race(o) true: that one races at the circuit       join(o)
        reach(name)  may I go straight to that friend: null no (I haven't found that place yet), { why } not just now, in words, { place: [EN, KO], go() } yes: to that place's main area, never beside them
        free(own)      nothing else has the picture just now (own: I ask for it myself, so the stamp of arriving is no reason to wait)       mayCall() "all", "friends" or "": whose calls I may hear       ride() my ride comes
     M.step(dt)   once a picture       M.add(name)   that friend and I play together (asked over, invited)       M.mates   their names       M.page()   the four switches       M.corner()   where the faces end       M.end()

   WHO COUNTS AS SOMEBODY I PLAY WITH: a friend, and nobody else (only friends have a face on the map). Eight seconds side by side are enough, or one of us is led to the other, or asks them over. They stay until
   they leave 13 Universe, or until we have done nothing together for ten minutes. Nothing of it goes over the wire or into an account: it is worked out here from what the village hears anyway, so whoever hides, is blocked
   or is seen by friends only is treated here as everywhere else. On this tab alone it is kept through a race and back (sessionStorage).
   CALLS DON'T NAG: each lobby calls once. Between two calls of friends a minute, of others five. "Not now" to somebody who is no friend: no more of those for half an hour. None while "Busy" is one's status. */
(function(root){
"use strict";
var ON = { mates: true, calls: true, slide: true, short: true }, KEY = "screen", LETTER = { mates: "m", calls: "c", slide: "s", short: "b" };
var SIDE = 14, TIME = 8, STAY = 10 * 60000, GONE = 20, MOST = 3;      // metres that count as side by side, seconds of it, how long one stays without it, seconds a broken line may take, faces at once
var STANDS = 12, FRIENDS = 60000, OTHERS = 300000, REST = 30 * 60000, FIRST = 9;      // a call stands so many seconds; between two calls; after "Not now"; seconds after arriving
var SHOWS = 9;      // seconds "Go there" stands beside a friend's face
var HOLD = 210, FAR = 12, USES = 3, AGAIN = 14 * 864e5;      // ms the Bag is held, px slid; how often a button is used before its word goes, and after how long unused it comes back
var W = {
  title: ["On the screen", "화면 표시"], mates: ["Friends I play with, beside the map", "함께하는 친구를 지도 옆에"], calls: ["Calls to races and games", "경주와 게임 초대"], slide: ["Hold the Bag for a shortcut", "가방을 길게 눌러 바로 쓰기"], short: ["Only the sign on buttons I know", "익숙한 버튼은 그림만"],
  way: ["{name}, {n} m away. Show me the way", "{name}님, {n} m 거리. 길 안내 받기"], by: ["{name} is right here", "{name}님이 바로 곁에 있어요"], stop: ["{name}, {n} m away. Stop showing the way", "{name}님, {n} m 거리. 길 안내 끄기"], go: ["Go to {place}", "바로 가기: {place}"], goTo: ["Go to {place}, where {name} is", "{name}님이 있는 곳으로 바로 가기: {place}"], more: ["{n} more on the map", "지도에서 {n}명 더 보기"], m: ["{n} m", "{n} m"], group: ["Friends I play with", "함께하는 친구"],
  race: ["{name} is starting a race", "{name}님이 경주를 시작해요"], play: ["{name} is waiting to play", "{name}님이 함께할 사람을 기다려요"], seats: ["{n} of {m} are in", "{m}명 중 {n}명이 모였어요"], join: ["Join", "함께하기"], no: ["Not now", "다음에"],
  ride: ["My ride", "내 탈것"], camera: ["Camera", "카메라"], tele: ["Telescope", "망원경"], quick: ["Straight out of the Bag", "가방에서 바로"], hint: ["Hold the Bag and slide to your ride, camera or telescope", "가방을 누른 채 밀면 탈것, 카메라, 망원경을 바로 써요"], back: ["Point at a button and it says its word again", "버튼에 마우스를 올리면 이름이 다시 보여요"]
};
/* the sums, without a page (tests/check-v2-screen-more.js) */
/* the next call: the friends' first, then the fullest. L: the open lobbies, S: { said: { code: 1 }, friendAt, otherAt, rest }, now: ms, who: "all" | "friends" */
function pick(L, S, now, who, friend){
  var best = null; L.forEach(function(o){ if (!o || S.said[o.code] || !(o.people || []).length || o.n >= o.m) return; var f = o.people.filter(function(p){ return friend(p.name); })[0], p = f || o.people[0]; if (!f && (who !== "all" || now < S.rest || now - S.otherAt < OTHERS) || now - Math.max(S.friendAt, S.otherAt) < FRIENDS) return; var k = (f ? 1000 : 0) + o.n; if (!best || k > best.k) best = { o: o, p: p, friend: !!f, k: k }; }); return best;
}
/* who of the friends near me has become somebody I play with, and who is no longer. K: { name: { s: seconds side by side, at: the last time, on, gone } } */
function keep(K, L, dt, now){
  var here = {}; L.forEach(function(p){ here[p.name] = 1; var k = K[p.name] = K[p.name] || { s: 0, at: 0, on: false, gone: 0 }; k.gone = 0; if (p.far < SIDE && !p.busy){ k.s = Math.min(TIME, k.s + dt); if (k.s >= TIME || k.on){ k.on = true; k.at = now; } } else { k.s = Math.max(0, k.s - dt / 2); if (k.on && now - k.at > STAY) k.on = false; } });
  Object.keys(K).forEach(function(n){ if (here[n]) return; K[n].gone += dt; if (K[n].gone > GONE) delete K[n]; }); return Object.keys(K).filter(function(n){ return K[n].on; });
}
/* where the three stand round the Bag: px from its middle. across: the Bag lies in one row with the others (a computer), so nothing may lie on that row */
function fan(n, across, r){ var from = across ? 40 : 92, to = across ? 140 : 180; return Array.apply(null, { length: n }).map(function(_, i){ var a = (n < 2 ? (from + to) / 2 : to - (to - from) * i / (n - 1)) * Math.PI / 180; return [Math.cos(a) * r, -Math.sin(a) * r]; }); }
/* does somebody know this button: used so often, and lately */
function knows(u, now){ return !!u && u[0] >= USES && now - u[1] < AGAIN; }
var CORE = { pick: pick, keep: keep, fan: fan, knows: knows, W: W, SIDE: SIDE, TIME: TIME, STAY: STAY, GONE: GONE, FRIENDS: FRIENDS, OTHERS: OTHERS, REST: REST, USES: USES, AGAIN: AGAIN, MOST: MOST };
if (typeof module !== "undefined" && module.exports) module.exports = CORE;
if (typeof document === "undefined") return;

var here = null; function off(){ var v = rrgPrefGet(KEY, ""); return typeof v === "string" ? v : ""; }
function on(k){ return ON[k] && off().indexOf(LETTER[k]) < 0; }
rrgWatchPref(KEY, function(v){ if (rrgPrefAdopt(KEY, v) && here) here.changed(); });
function read(at, key, none){ try { return JSON.parse(at.getItem(key) || "null") || none; } catch(e){ return none; } }
function write(at, key, v){ try { at.setItem(key, JSON.stringify(v)); } catch(e){} }

function TPMore(o){
  var V = o.V, X = o.X, el = o.host, D = document, dead = false, l = o.l, off_ = [];
  function t(k, p){ return l(W[k]).replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] != null ? p[x] : ""; }); }
  function put(e, h){ if (e._h !== h){ e._h = h; e.innerHTML = h; } } function word(e, s){ if (e.textContent !== s) e.textContent = s; } function say(e, s){ if (e.getAttribute("aria-label") !== s) e.setAttribute("aria-label", s); }
  function make(tag, cls, more){ var e = D.createElement(tag); e.className = cls; Object.keys(more || {}).forEach(function(k){ e.setAttribute(k, more[k]); }); el.appendChild(e); return e; }
  function listen(at, n, f, c){ at.addEventListener(n, f, c); off_.push(function(){ at.removeEventListener(n, f, c); }); }
  function me(){ var m = V.G.me; return m && V.there ? V.there(m) : m; }

  /* ── 1 the friends I play with ── */
  var box = make("div", "mt", { role: "group" }), K = {}, faces = {}, shown = [], mt = 0; box.hidden = true;
  (function(){ var was = read(sessionStorage, "tp_mates", {}), n = Date.now(); Object.keys(was).forEach(function(k){ if (n - was[k] < STAY) K[k] = { s: 0, at: was[k], on: true, gone: 0 }; }); })();
  function add(name){ K[name] = { s: TIME, at: Date.now(), on: true, gone: 0 }; }
  function face(name){ var b = D.createElement("button"); b.type = "button"; b.className = "mt-b"; b.setAttribute("data-mt", name); b.innerHTML = '<i class="mt-to"></i><span class="mt-face"></span><b></b>'; box.appendChild(b); return faces[name] = { b: b, to: b.firstChild, face: b.children[1], far: b.lastChild, a: null }; }
  /* the friends' button (pals.js) and the faces are one group: where there is height they hang under it, on a phone they stand beside the map over it. As many as there is room for, three at most */
  function room(){ var h = el.getBoundingClientRect(), col = el.clientWidth > 640 && el.clientHeight > 480, pal = el.querySelector(".pl-btn"), p = pal && !pal.hidden && pal.offsetWidth ? pal.getBoundingClientRect() : null; box.style.setProperty("--under", col && p ? Math.round(p.bottom - h.top + 16) + "px" : ""); if (!p) box.style.removeProperty("--under");
    var was = box.hidden; box.hidden = false; var b = box.getBoundingClientRect(), end = el.querySelector(col ? ".fe-btn:not(.ws-b)" : ".ws-cog"), e = end && !end.hidden && end.offsetWidth ? end.getBoundingClientRect() : null, slot = col ? 83 : el.clientWidth <= 360 ? 48 : 60, free = col ? (e ? e.top : h.bottom - 90) - b.top : (e ? e.left : h.right - 66) - b.left; box.hidden = was; return Math.max(1, Math.min(MOST, Math.floor((free + 4) / slot))); }
  function mates(dt){
    var m = me(); if (!m) return; mt += dt; var look = mt > .25, L = mates.L || []; if (look){ L = mates.L = on("mates") ? o.folk().filter(function(p){ return p.friend && o.friend(p.name); }).map(function(p){ p.far = Math.hypot(p.x - m.x, p.z - m.z); return p; }) : []; var now = o.lead && o.lead.now; if (now && now.kind === "friend" && L.some(function(p){ return p.name === now.id; })) add(now.id);
      var N = keep(K, L, mt, Date.now()); mt = 0; if (N.join("|") !== mates.was){ mates.was = N.join("|"); var S = {}; N.forEach(function(n){ S[n] = K[n].at; }); write(sessionStorage, "tp_mates", S); }
      /* their order stays as they came, so that no face slips away under a finger */ shown = shown.filter(function(n){ return N.indexOf(n) >= 0; }); N.forEach(function(n){ if (shown.indexOf(n) < 0 && L.some(function(p){ return p.name === n; })) shown.push(n); });
      var P = shown.map(function(n){ return L.filter(function(p){ return p.name === n; })[0]; }).filter(Boolean), most = room(), top = P.slice(0, P.length > most ? Math.max(1, most - 1) : most), rest = P.length - top.length; box.hidden = !P.length; say(box, t("group")); Object.keys(faces).forEach(function(n){ if (!top.some(function(p){ return p.name === n; })){ faces[n].b.remove(); delete faces[n]; } });
      top.forEach(function(p){ var f = faces[p.name] || face(p.name), far = o.lead ? o.lead.round(p.far) : Math.round(p.far), by = p.far < SIDE && !p.busy, fo = !!now && now.kind === "friend" && now.id === p.name; put(f.face, '<img alt="" draggable="false" src="' + escapeHTML(p.face) + '">'); f.p = p; f.b.classList.toggle("by", by); f.b.classList.toggle("follow", fo); f.b.setAttribute("aria-pressed", fo); word(f.far, by ? "" : t("m", { n: far })); var s = t(fo ? "stop" : by ? "by" : "way", { name: p.name, n: far }); say(f.b, s); f.b.setAttribute("data-tip", p.name); });
      var x = box.querySelector(".mt-more"); if (rest > 0){ if (!x){ x = D.createElement("button"); x.type = "button"; x.className = "mt-b mt-more"; x.setAttribute("data-mt-more", ""); } box.appendChild(x); word(x, "+" + rest); say(x, t("more", { n: rest })); } else if (x) x.remove(); }
    /* which way, as one looks just now: up is straight ahead */
    if (box.hidden) return; var e = V.ground.eye(), a = V.ground.aim(), q = Math.atan2(e[0] - a[0], e[2] - a[2]), s = Math.sin(q), c = Math.cos(q); Object.keys(faces).forEach(function(n){ var f = faces[n], x = f.p.x - m.x, z = f.p.z - m.z, to = Math.atan2(x * c - z * s, -(x * s + z * c)); if (f.a === null || o.calm) f.a = to; else { var d = to - f.a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; f.a += d * (1 - Math.exp(-dt * 10)); } var low = Math.max(0, -Math.cos(f.a)), r = "rotate(" + f.a.toFixed(2) + "rad) translateY(" + (-20 * low * low).toFixed(1) + "px)"; /* behind me: out from under the words, not hidden by them */ if (f.r !== r) f.to.style.transform = f.r = r; });
  }
  /* to the place a friend is in (the owner, 2 Jan 2027: "allow users to go to their friends if they've already discovered that place", "but only to main areas . so people can't cheat their way into the middle of your mountain climb"): a tap shows the way as ever, and for a while "Go to the Mountain" stands beside it. From its main area the way leads on, on foot. Never by itself, never at the first tap */
  var jump = make("button", "mt-go", { type: "button" }), J = null; jump.hidden = true;
  function offer(n){ J = null; var r = n && o.reach && o.reach(n); if (r){ J = { n: n, left: SHOWS }; var at = { name: n, place: l(r.place) }; put(jump, "<span>" + escapeHTML(t("go", at)) + "</span>"); say(jump, t("goTo", at)); } jump.hidden = !J; if (J){ stand(); jump.classList.remove("in"); void jump.offsetWidth; jump.classList.add("in"); } }
  function stand(){ var f = J && faces[J.n]; if (!f) return; var h = el.getBoundingClientRect(), b = f.b.getBoundingClientRect(), col = getComputedStyle(box).flexDirection === "column"; jump.style.left = col ? Math.round(b.right - h.left + 12) + "px" : Math.round(Math.min(Math.max(b.left - h.left + b.width / 2 - jump.offsetWidth / 2, box.offsetLeft), h.width - jump.offsetWidth - 10)) + "px"; jump.style.top = Math.round(col ? b.top - h.top + b.height / 2 - 24 : b.bottom - h.top + 12) + "px"; }
  function jumps(dt){ if (!J) return; var now = o.lead && o.lead.now; if (!faces[J.n] || box.hidden || C || !now || now.id !== J.n || !o.free(true)) return offer(""); if (!jump.matches(":hover, :focus-visible") && (J.left -= dt) <= 0) return offer(""); }
  listen(jump, "click", function(){ if (!J) return; var n = J.n, r = o.reach(n); offer(""); if (!r) return; if (r.why){ o.play("tap"); if (o.near) o.near.say(r.why, { rank: 1, of: "go" }) /* an answer to a press: over any hint */; return; } o.play("start"); r.go(); /* the way to them goes on from there */ });
  listen(box, "click", function(e){ var b = e.target.closest("button"); if (!b) return; if (e.detail > 0) b.blur(); if (b.hasAttribute("data-mt-more")) return X.open("map"); var n = b.getAttribute("data-mt"), now = o.lead && o.lead.now; if (!o.lead) return; if (now && now.kind === "friend" && now.id === n) o.lead.stop(); else if (!b.classList.contains("by")) { o.lead.follow({ kind: "friend", id: n }); setTimeout(function(){ if (!dead) offer(n); }, 0); } else if (o.wave) o.wave(n); mt = 1; });

  /* ── 2 calls, wherever one is ── */
  var call = make("div", "cl", { role: "status" }), C = null, S = { said: {}, friendAt: -1e9, otherAt: -1e9, rest: 0 }, up = 0, ct = 0; call.hidden = true;
  Object.keys(read(sessionStorage, "tp_called", {})).forEach(function(k){ S.said[k] = 1; });
  function ask(x){
    C = { o: x.o, friend: x.friend, left: STANDS, at: performance.now() }; S.said[x.o.code] = 1; write(sessionStorage, "tp_called", S.said); S[x.friend ? "friendAt" : "otherAt"] = Date.now(); var race = o.race(x.o);
    C.draw = function(){ put(call, '<span class="cl-face"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" pathLength="100"/></svg><img alt="" src="' + escapeHTML(o.face(x.p)) + '"></span><p><b>' + escapeHTML(t(race ? "race" : "play", { name: x.p.name })) + "</b><small>" + escapeHTML((race ? "" : o.game(C.o.g) + " · ") + t("seats", { n: C.o.n, m: C.o.m })) + '</small></p><button type="button" class="cl-go" data-cl="join">' + escapeHTML(t("join")) + "<kbd aria-hidden='true'>Y</kbd></button>" + '<button type="button" class="cl-x" data-cl="no" aria-label="' + escapeHTML(t("no")) + '">' + RRG.ic("x") + "</button>"); }; C.draw(); call.hidden = false; call.classList.remove("out"); void call.offsetWidth; call.classList.add("on"); el.classList.add("cl-on"); o.play("bell");
  }
  function hush(){ if (!C) return; C = null; call.classList.remove("on"); call.classList.add("out"); el.classList.remove("cl-on"); setTimeout(function(){ if (!C && !dead){ call.hidden = true; put(call, ""); } }, o.calm ? 0 : 260); }
  function answer(k){ if (!C || performance.now() - C.at < 450 /* it came in under the finger: that press was for something else */) return; var c = C; hush(); if (k === "join"){ o.play("start"); o.join(c.o); } else { o.play("tap"); if (!c.friend) S.rest = Date.now() + REST; } }
  function calls(dt){
    var free = o.free(); up += dt; if (C){ call.classList.toggle("wait", !free); if (!on("calls")) return hush(); if ((ct += dt) > .25){ ct = 0; var n = o.lobbies().filter(function(q){ return q.code === C.o.code; })[0]; if (!n || n.n >= n.m) return hush(); C.o = n; C.draw(); } if (free && !(C.held = call.matches(":hover") || call.contains(D.activeElement))) C.left -= dt; call.style.setProperty("--left", Math.max(0, C.left / STANDS * 100).toFixed(1)); if (C.left <= 0) hush(); return; }
    if ((ct += dt) < 1 || up < FIRST || !free || !on("calls")) return; ct = 0; var who = o.mayCall(); if (!who) return; var x = pick(o.lobbies(), S, Date.now(), who, o.friend); if (x) ask(x);
  }
  listen(call, "click", function(e){ var b = e.target.closest("[data-cl]"); if (b) answer(b.getAttribute("data-cl")); });

  /* ── 3 the Bag, held ── */
  var ring = make("div", "bs", { role: "group" }), bag = el.querySelector(".ws-carry"), H = null, over = "", skip = 0; ring.hidden = true;
  function things(){ return [["ride", "rides"], ["camera", "camera"], ["tele", "tele"]].filter(function(x){ return X.has(x[1]); }); }
  function show(){ var L = things(); if (!L.length || dead) return false; var b = bag.getBoundingClientRect(), h = el.getBoundingClientRect(), row = bag.offsetWidth - bag.offsetHeight > 2 || !o.touch(), R = el.clientWidth < 340 ? 100 : 112, P = fan(L.length, row, row ? 104 : R); ring.style.left = b.left - h.left + b.width / 2 + "px"; ring.style.top = b.top - h.top + b.height / 2 + "px"; say(ring, t("quick"));
    ring.innerHTML = L.map(function(x, i){ return '<button type="button" class="bs-b ' + x[0] + '" data-bs="' + x[1] + '" style="--x:' + P[i][0].toFixed(1) + "px;--y:" + P[i][1].toFixed(1) + "px;--i:" + i + '"><i></i><span>' + escapeHTML(t(x[0])) + "</span></button>"; }).join(""); ring.hidden = false; over = ""; el.classList.add("bs-open"); o.play("open"); if (o.near) o.near.did("bagSlide"); return true; }
  function shut(){ if (ring.hidden) return; ring.hidden = true; ring.innerHTML = ""; over = ""; el.classList.remove("bs-open"); }
  function under(e){ var a = null, d = 46; ring.querySelectorAll(".bs-b").forEach(function(b){ var r = b.getBoundingClientRect(), n = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); if (n < d){ d = n; a = b; } }); return a ? a.getAttribute("data-bs") : ""; }
  function mark(k){ if (k === over) return; over = k; ring.querySelectorAll(".bs-b").forEach(function(b){ b.classList.toggle("pick", b.getAttribute("data-bs") === k); }); if (k){ o.play("tick"); try { if (navigator.vibrate) navigator.vibrate(8); } catch(e){} } }
  function take(k){ shut(); if (!k) return; if (k === "rides"){ o.play("tap"); o.ride(); } else X.use(k, "press"); }
  function open_(){ if (!H || H.up) return; if (o.free(true) && on("slide") && show()) H.up = true; }
  if (bag){
    listen(bag, "pointerdown", function(e){ if (e.button > 0 || !on("slide")) return; if (!ring.hidden){ shut(); skip = performance.now(); return; } skip = 0; H = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false, up: false }; H.t = setTimeout(open_, HOLD); try { bag.setPointerCapture(e.pointerId); } catch(x){} });
    listen(bag, "pointermove", function(e){ if (!H || H.id !== e.pointerId) return; if (Math.hypot(e.clientX - H.x, e.clientY - H.y) > FAR){ H.far = true; if (!H.up && (e.pointerType !== "mouse" || e.buttons)) open_(); } if (H.up && H.far) mark(under(e)); });
    listen(bag, "pointerup", function(e){ var h = H; if (!h || h.id !== e.pointerId) return; clearTimeout(h.t); H = null; if (!h.up) return; skip = performance.now(); if (h.far) take(under(e)); /* held and let go again in the same place: they stay, a tap picks one */ });
    listen(bag, "pointercancel", function(e){ if (!H || H.id !== e.pointerId) return; clearTimeout(H.t); H = null; shut(); }); listen(bag, "contextmenu", function(e){ e.preventDefault(); });
    listen(el, "click", function(e){ if (e.target.closest(".ws-carry") && e.detail > 0 && performance.now() - skip < 500){ e.stopPropagation(); e.preventDefault(); bag.blur(); } }, true);      /* the click that follows a hold is no tap on the Bag */
  }
  listen(ring, "pointermove", function(e){ mark(under(e)); }); listen(ring, "click", function(e){ var b = e.target.closest("[data-bs]"); if (b) take(b.getAttribute("data-bs")); });
  listen(root, "pointerdown", function(e){ if (ring.hidden || H || ring.contains(e.target) || bag.contains(e.target)) return; shut(); if (el.contains(e.target) && !e.target.closest(".sq-stick")){ e.stopPropagation(); e.preventDefault(); } }, true);

  /* ── 4 calmer buttons on a computer ── a word is laid aside only while nobody is at the buttons, never under the mouse or right after a press */
  var fine = root.matchMedia ? matchMedia("(hover:hover) and (pointer:fine)") : { matches: false }, used = read(localStorage, "tp_ws_used", {}), last = 0, st = 0, told = false, CODE = { KeyB: ".ws-carry", KeyO: ".ws-cog", Space: ".ws-jump:not(.ws-second, .ws-fly, .ws-boost)", KeyQ: ".ws-second", KeyZ: ".ws-fly", ShiftLeft: ".ws-boost", ShiftRight: ".ws-boost", KeyG: ".fe-btn" };
  function buttons(){ return el.querySelectorAll(".ws-row > button, .ws-cog"); } function name(b){ var s = b.querySelector(":scope > span:not(.tp-ic)"); return s ? s.textContent : ""; }
  function did(b){ var n = b && !b.hidden && name(b); if (!n) return; last = performance.now(); var u = used[n] || [0, 0]; if (Date.now() - u[1] > AGAIN) u = [0, 0]; used[n] = [Math.min(99, u[0] + 1), Date.now()]; write(localStorage, "tp_ws_used", used); }
  function shorts(dt){ if ((st += dt) < .12) return; st = 0; var yes = fine.matches && on("short"), quiet = performance.now() - last > 1800 && !el.querySelector(".ws-row:hover, .ws-cog:hover"); buttons().forEach(function(b){ var n = name(b), is = b.classList.contains("ws-short"), to = yes && knows(used[n], Date.now()) && (is && b._n === n || quiet); if (to){ var k = b.querySelector("kbd"); b._n = n; b.setAttribute("data-tip", n + (k ? "  " + k.textContent : "")); } if (to === is) return; var a = b.offsetWidth; b.classList.toggle("ws-short", to); var z = b.offsetWidth; if (!o.calm && a && z && a !== z && b.animate) b.animate([{ width: a + "px" }, { width: z + "px" }], { duration: 320, easing: "cubic-bezier(.3,.9,.3,1)" }); if (to && !told){ told = true; if (o.near) setTimeout(function(){ if (!dead) o.near.say(W.back, { hint: "shortWords", by: "bag" }); }, 700); } }); }
  listen(el, "pointerdown", function(e){ var b = e.target.closest(".ws-row > button, .ws-cog"); if (b && !e.button) did(b); }, true);
  function typing(e){ var q = e.target; return e.repeat || e.ctrlKey || e.metaKey || e.altKey || q && (/^(INPUT|TEXTAREA|SELECT)$/.test(q.tagName) || q.isContentEditable) || !!D.querySelector("[aria-modal='true']"); }
  listen(root, "keydown", function(e){ if (dead || typing(e)) return; if (e.key === "Escape" && !ring.hidden){ e.preventDefault(); e.stopPropagation(); return shut(); } if (e.code === "KeyY" && C && !call.classList.contains("wait")){ e.preventDefault(); return answer("join"); } if (CODE[e.code]) did(el.querySelector(CODE[e.code])); }, true);

  /* ── the four switches ── a page of Settings */
  function page(){ return '<div class="ws-set-in">' + ["mates", "calls", "slide", "short"].filter(function(k){ return ON[k] && (k !== "short" || fine.matches); }).map(function(k){ return '<label class="switch-row ws-sw"><span>' + escapeHTML(t(k)) + '</span><input type="checkbox" role="switch" data-sfx-quiet data-more="' + k + '"' + (on(k) ? " checked" : "") + "></label>"; }).join("") + "</div>"; }
  listen(el, "change", function(e){ var k = e.target.getAttribute && e.target.getAttribute("data-more"); if (!k) return; var s = off().split("").filter(function(c){ return c !== LETTER[k]; }); if (!e.target.checked) s.push(LETTER[k]); rrgPrefSet(KEY, s.sort().join("")); o.play(e.target.checked ? "toggleOn" : "toggleOff"); changed(); });
  function changed(){ mt = st = 1; if (!on("slide")) shut(); if (X.card === "screen") X.paint(); }
  X.row({ id: "screen", in: "set", icon: "<rect x='3.500' y='5' width='17' height='14' rx='3'/><circle cx='8' cy='9.500' r='1.700'/><path d='M12 9.500h5M12 15.500h5M7 15.500h2'/>", word: W.title, at: 35, page: page });
  if (o.near && ON.slide) setTimeout(function(){ if (!dead && on("slide") && o.touch()) o.near.say(W.hint, { hint: "bagSlide", by: "bag", can: function(){ return !X.card && things().length > 1; } }); }, 70000);

  here = { step: function(dt){ if (dead) return; mates(dt); jumps(dt); calls(dt); shorts(dt); if (!ring.hidden && !o.free(true)) shut(); }, add: function(n){ if (o.friend(n)) add(n); }, get mates(){ return shown.slice(); }, get call(){ return C && C.o.code; }, ask: ask, page: page, changed: changed, open: show, shut: shut, el: box,
    corner: function(){ if (box.hidden || !box.offsetParent) return null; return [box.offsetLeft + box.offsetWidth + 4, box.offsetTop + box.offsetHeight + 4]; },
    end: function(){ dead = true; shut(); if (H) clearTimeout(H.t); off_.forEach(function(f){ f(); }); [box, call, ring, jump].forEach(function(e){ e.remove(); }); el.classList.remove("cl-on", "bs-open"); here = null; } };
  return here;
}
root.TPMore = TPMore; TPMore.ON = ON; TPMore.W = W; TPMore.core = CORE; TPMore.on = on;
})(typeof window !== "undefined" ? window : globalThis);
