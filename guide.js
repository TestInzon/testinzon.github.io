/* guide.js — v2.746.0 · the guide in the village square: whoever comes to it says which verses the world asks
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "put a noticeable NPC in the village square that … put some sort of annotation in front on his head to let known to speak to him at least
   once, and then the annotation will disappear, and that NPC will tell you if you want the world to ask you revelation verses based on a specific set of chapters or
   verses, or based on your current study plan. Or go off of all of Revelation 1 to 22."
   Nobody has to: without a word from it the plan or all of Revelation holds (verse-source.js, the one setting this only shows and changes).

     const g = TPGuide({ V, el, near, go, say, play, calm, open })     square.js makes it once one stands in the village
        near  the blue button (near.js)      go(url)  leaves the village for a page      say(words)  the page's one line      open(yes)  its card is to be drawn, or shut
     g.card()       the card's html, for overDraw("guide")         g.wire(box)   once it stands there          g.press(what)  one of its buttons, data-gd
     g.pin(at)      its place on the map                           g.draw(w, h)  the sign over its head, once a picture         g.walk()   goes to it         g.end()
   Spoken to once is kept with the account ("worldGuideMet"; a guest's on the device): then the golden mark and the sign are gone for good, on every device.
   Its body: guide3d.js. Without 3D there is no village to walk in; there the study plan has the switch. */
(function(root){
"use strict";
var AT = [3.5, -9.3, .16], REACH = 2.7, MET = "worldGuideMet";      // beside the village tree (0, -11.4), clear of its bed and of the river to come (tree/RIVER.md), turned to the fountain
var W = {
  hey: ["Talk to me!", "말 걸어 주세요!"], hello: ["Say hello", "인사하기"], name: ["The verse guide", "말씀 길잡이"],
  first: ["Welcome! The verses you say here come out of my book. Which ones would you like?", "어서 오세요! 여기서 나오는 말씀은 제가 책에서 찾아 드려요. 어떤 구절이 좋으세요?"],
  back: ["Good to see you! Which verses would you like?", "또 만나서 반가워요! 어떤 구절이 좋으세요?"],
  plan: ["My study plan", "내 공부 계획"], planP: ["{r}, until {d}", "{r}, {d}까지"], planNo: ["You don’t have one yet. Make one", "아직 없어요. 만들어 보세요"],
  pick: ["Chapters or verses I choose", "내가 고르는 장이나 구절"], pickP: ["Just the ones you want to know", "외우고 싶은 구절만"], all: ["All of Revelation", "요한계시록 전체"], allP: ["Chapters 1 to 22", "1장부터 22장까지"],
  pickH: ["Which ones would you like?", "어떤 구절로 할까요?"], use: ["Use these verses", "이 구절로 하기"], few: ["With so few, the same ones come back often.", "구절이 적으면 같은 구절이 자주 나와요."], prev: ["Back", "뒤로"], close: ["Close", "닫기"],
  ok: { plan: ["Your study plan it is: {r}!", "좋아요, 공부 계획대로 {r}!"], pick: ["{r} it is!", "좋아요, {r}!"], all: ["All of Revelation it is!", "좋아요, 요한계시록 전체!"] }
};
function ko(){ return RRG.langPref() === "ko"; }
function l(p, o){ return p[ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return o && o[x] !== undefined ? o[x] : m; }); }
function met(){ return rrgPrefGet(MET, false) === true; }
var here = null; rrgWatchPref(MET, function(v){ if (rrgPrefAdopt(MET, v) && here) here.marked(); });
root.TPGuide = function(o){
  var V = o.V, M = null, dead = false, picking = null, pickBox = null, sign = null, t = 0, open = false, y = V.map.height(AT[0], AT[1]);
  function esc(x){ return escapeHTML(String(x)); }
  function made(){ return M; }
  import("./guide3d.js" + o.v).then(function(D){ return D.guide({ light: V.light, calm: o.calm, shadows: !V.light, now: RRG.serverNow() / 1000 }); }).then(function(m){
    if (dead) return m.dispose(); M = m; V.S.add(M.root); V.ground.put(M.root, AT[0], y, AT[1], AT[2]); V.shadow(M.root, { foot: [.8, .75], high: 1.4, tap: "guide" }); V.map.block(AT[0], AT[1], .5); M.mark(!met());
  }).catch(function(e){ console.warn("guide", e); });
  var step = function(dt){ if (!M) return; t += dt; var m = V.G.me, d = m ? Math.hypot(m.x - AT[0], m.z - AT[1]) : 99, p = null; if (d < 7){ p = step.p = step.p || M.root.position.clone(); V.ground.show(m.x, m.y + 1.2, m.z, p); } if (d > 45 && t < .1) return; M.look(p); M.update(t); t = 0; };
  V.also.push(step);
  o.near.add({ id: "guide", at: [AT[0], AT[1]], r: REACH, icon: "chat", word: W.hello, can: function(){ return !(o.riding && o.riding()); }, go: function(){ talk(); } });
  /* while they talk one sees both from the side, away from the tree: the guide in the free part of the window, above the card or beside it */
  var had = null, side = 0; function view(C, m){
    if (!open) return null; var a = Math.atan2(m.x - AT[0], m.z - AT[1]) + side, tall = C.aspect < 1, r = tall ? 3.9 : 3.3, w = tall ? 0 : Math.min(.95, C.aspect * .42), n = Math.sin(a), c = Math.cos(a);
    return { eye: [AT[0] + n * r, y + 1.35, AT[1] + c * r], at: [AT[0] + c * w, y + (tall ? -.05 : .82), AT[1] - n * w] };
  }
  function redraw(){ if (open) o.open(true); } document.addEventListener("tp-verses-change", redraw); TPVerses.fresh(4000);
  function talk(){ if (open) return; if (!met()) rrgPrefSet(MET, true); marked(); picking = null; open = true; TPVerses.fresh(900).then(redraw); var me = V.G.me; side = me && Math.atan2(me.x - AT[0], me.z - AT[1]) > AT[2] + .3 ? -1.1 : 1.1; if (V.look.view !== view){ had = V.look.view; V.look.view = view; } o.open(true); if (M){ M.talk(true); M.hello(); } o.play("open"); }
  function marked(){ if (M) M.mark(!met()); if (met() && sign){ var s = sign; sign = null; s.classList.remove("on"); setTimeout(function(){ s.remove(); }, 400); } }
  function row(m, ic, sub, on, more){ return '<button type="button" class="gd-row' + (on ? " on" : "") + '" data-gd="' + m + '" aria-pressed="' + !!on + '">' + RRG.ic(ic) + "<span><b>" + esc(l(W[m])) + "</b><small>" + esc(sub) + "</small></span>" + RRG.ic(on ? "check" : "right") + "</button>"; }
  function card(){
    var s = TPVerses.now(), g = TPVerses.plan(), p = TPVerses.pref(), was = p.m === "pick" ? p : p.was && p.was.m === "pick" ? p.was : null, x = '<button type="button" class="vl-shut" data-gd="shut" aria-label="' + esc(l(W.close)) + '">' + RRG.ic("x") + "</button>";
    if (picking) return '<div class="vl-card gd rv-card" role="dialog" aria-label="' + esc(l(W.pickH)) + '">' + x + "<h2>" + esc(l(W.pickH)) + '</h2><div class="vp gd-pick"></div><p class="gd-few" role="status" hidden>' + esc(l(W.few)) + '</p><div class="vl-two"><button type="button" data-gd="prev">' + esc(l(W.prev)) + '</button><button type="button" class="primary" data-gd="use">' + esc(l(W.use)) + "</button></div></div>";
    return '<div class="vl-card gd" role="dialog" aria-label="' + esc(l(W.name)) + '">' + x + '<div class="vl-head"><img src="assets/square/guide.webp" alt="" width="128" height="128"><div><h2>' + esc(l(W.name)) + "</h2></div></div><p class=\"gd-says\">" + esc(l(talk.again ? W.back : W.first)) + '</p><div class="gd-rows">' +
      row("plan", "calendar", g ? l(W.planP, { r: TPReview.goalPassage(g), d: TPVerses.date(g.end) }) : l(W.planNo), s.m === "plan") + row("pick", "pencil", was ? TPVerses.name({ m: "pick", r: was }) : l(W.pickP), s.m === "pick") + row("all", "book", l(W.allP), s.m === "all") + "</div></div>";
  }
  function wire(box){
    var host = box.querySelector(".gd-pick"); if (!host || host === pickBox) return; pickBox = host; var C = TPVerses.core.COUNT, few = box.querySelector(".gd-few"), tell = function(){ few.hidden = TPVerses.core.keysOf(picking).length > 3; };
    RRG.versePicker({ host: host, chapters: function(){ return C.map(function(n, i){ return i + 1; }); }, verses: function(c){ return Array.from({ length: C[c - 1] }, function(x, i){ return i + 1; }); }, get: function(){ return picking; }, set: function(r){ picking = { c1: r.c1, v1: r.v1, c2: r.c2, v2: r.v2 }; tell(); } }).refresh(); tell();
  }
  function chose(v){ var s = TPVerses.choose(v), n = v.m; picking = null; o.play("correct"); o.open(false); if (M) M.glad(); o.say([0, 1].map(function(i){ return W.ok[n][i].replace("{r}", n === "all" ? "" : TPVerses.name(s)); })); }
  function press(a){
    if (a === "shut") return o.open(false); if (a === "all") return chose({ m: "all" }); if (a === "prev"){ picking = pickBox = null; o.play("tap"); return o.open(true); }
    if (a === "plan"){ if (TPVerses.plan()) return chose({ m: "plan" }); return o.go(TPBack.on("review.html#new")); }
    if (a === "pick"){ var p = TPVerses.pref(), w = p.m === "pick" ? p : p.was && p.was.m === "pick" ? p.was : null; picking = w ? { c1: w.c1, v1: w.v1, c2: w.c2, v2: w.v2 } : { c1: 1, v1: 1, c2: 1, v2: TPVerses.core.COUNT[0] }; pickBox = null; o.play("tap"); return o.open(true); }
    if (a === "use") return chose({ m: "pick", c1: picking.c1, v1: picking.v1, c2: picking.c2, v2: picking.v2 });
  }
  /* shut by whatever way */ function shut(){ if (!open) return; open = false; talk.again = true; if (V.look.view === view) V.look.view = had; picking = pickBox = null; if (M) M.talk(false); }
  function draw(wide, high, box, busy){
    if (!M || met() || !V.G.me) return; if (!sign){ sign = document.createElement("div"); sign.className = "gd-sign"; sign.innerHTML = "<span></span>"; box.appendChild(sign); } var txt = l(W.hey); if (sign.firstChild.textContent !== txt) sign.firstChild.textContent = txt;
    var v = draw.v = draw.v || M.root.position.clone(); V.ground.show(AT[0], y + 2.06, AT[1], v); var far = v.distanceTo(V.cam.position); v.project(V.cam); var x = (v.x + 1) / 2 * wide, yy = (1 - v.y) / 2 * high, on = v.z < 1 && Math.abs(v.x) < .98 && yy > -80 && yy < high && far < 40 && !busy; yy = Math.max(104, yy); sign.classList.toggle("on", on); if (on) sign.style.transform = "translate(" + x.toFixed(1) + "px," + yy.toFixed(1) + "px) translate(-50%,-100%) scale(" + Math.max(.82, Math.min(1, 13 / far)).toFixed(3) + ")";
  }
  var G = { at: AT, card: card, wire: wire, press: press, shut: shut, draw: draw, marked: marked, talk: talk, made: made, pin: function(at){ return '<button type="button" class="gd-pin' + (met() ? "" : " new") + '" data-gd="walk" style="' + at(AT[0], AT[1]) + '" aria-label="' + esc(l(W.name)) + '"><img src="assets/square/guide.webp" alt=""></button>'; },
    walk: function(){ var n = Math.sin(AT[2]), c = Math.cos(AT[2]); return V.walk(AT[0] + n * 1.7, AT[1] + c * 1.7, AT[2] + Math.PI); },
    end: function(){ dead = true; here = null; if (V.look.view === view) V.look.view = had; document.removeEventListener("tp-verses-change", redraw); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); o.near.drop("guide"); if (sign) sign.remove(); if (M) M.dispose(); } };
  talk.again = met(); return here = G;
};
})(window);
