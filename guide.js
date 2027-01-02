/* guide.js — v2.746.0 · the guide in the village square: whoever comes to it says which verses the world asks
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "put a noticeable NPC in the village square that … put some sort of annotation in front on his head to let known to speak to him at least
   once, and then the annotation will disappear, and that NPC will tell you if you want the world to ask you revelation verses based on a specific set of chapters or
   verses, or based on your current study plan. Or go off of all of Revelation 1 to 22."
   Nobody has to: without a word from it the plan or all of Revelation holds (verse-source.js, the one setting this only shows and changes).

   It talks in a bubble by its head, and the chapters and verses are picked in a small window in the bubble's place; the village stays in view (float.js. The owner:
   "not break immersion by pulling up a full screen menu every time interacting with the world").

     const g = TPGuide({ V, host, near, go, play, calm, riding })     square.js makes it once one stands in the village
        host  what the village is drawn in       near  the blue button (near.js)      go(url)  leaves the village for a page
     g.talk()       speaks with whoever stands there               g.pin(at)     its place on the map
     g.draw(w, h)   the sign over its head, once a picture (waits(): true while somebody else calls)         g.walk()      goes to it         g.end()
   Spoken to once is kept with the account ("worldGuideMet"; a guest's on the device): then the golden mark and the sign are gone for good, on every device.
   Its body: guide3d.js. Without 3D there is no village to walk in; there the study plan has the switch. */
(function(root){
"use strict";
var AT = [4.7, -9.3, .16], REACH = 2.7, MET = "worldGuideMet";      // beside the village tree (0, -11.4), clear of its bed and of the river to come (tree/RIVER.md), turned to the fountain, and with no post right before its feet: at 3.5 one stood in the picture of every talk (30 Dec 2026)
var W = {
  hey: ["Talk to me!", "말 걸어 주세요!"], hello: ["Say hello", "인사하기"], job: ["Help out", "도와주기"], verses: ["Choose my verses", "말씀 고르기"], name: ["The verse guide", "말씀 길잡이"],
  /* what this changes comes first (the owner, 30 Dec 2026: "Make this clearer that this selection changes the verses tested in the overworld"). where: only what really asks through this setting */
  ask: ["Which verses should 13 Universe ask you?", "13 유니버스 어디서나 어떤 말씀을 물어볼까요?"], where: ["When you fish, sow, dive, race, turn the mill or water the tree.", "낚시, 농장, 잠수, 경주, 물레방아, 마을 나무에서 모두 이 말씀이 나와요."],
  plan: ["My study plan", "내 공부 계획"], planNo: ["Make a plan", "계획 만들기"], pick: ["I’ll choose", "내가 고르기"], all: ["All of Revelation", "요한계시록 전체"], planNoP: ["Then its verses are asked", "그러면 그 구절이 나와요"], pickP: ["Any chapters or verses", "원하는 장이나 절"], allP: ["All 22 chapters", "22장 모두"],
  pickH: ["Which ones would you like?", "어떤 구절로 할까요?"], use: ["Use these verses", "이 구절로 하기"], few: ["With so few, the same ones come back often.", "구절이 적으면 같은 구절이 자주 나와요."], prev: ["Back", "뒤로"],
  ok: ["Done! 13 Universe now asks {r}.", "됐어요! 이제 13 유니버스에서 {r} 말씀이 나와요."], whole: ["all of Revelation", "요한계시록 전체"], again: ["Come back to me any time to change it.", "바꾸고 싶으면 언제든 저에게 오세요."]
};
function ko(){ return RRG.langPref() === "ko"; }
function l(p, o){ return p[ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return o && o[x] !== undefined ? o[x] : m; }); }
function met(){ return rrgPrefGet(MET, false) === true; }
var here = null; rrgWatchPref(MET, function(v){ if (rrgPrefAdopt(MET, v) && here) here.marked(); });
root.TPGuide = function(o){
  var V = o.V, M = null, dead = false, picking = null, sign = null, called, t = 0, y = V.map.height(AT[0], AT[1]);
  function esc(x){ return escapeHTML(String(x)); }
  function made(){ return M; } function waits(){ return !!(o.waits && o.waits()); }      // one after the other: as long as the postie by the noticeboard has something to say (jobs.js), nobody else calls
  import("./guide3d.js" + o.v).then(function(D){ return D.guide({ light: V.light, calm: o.calm, shadows: !V.light, now: RRG.serverNow() / 1000 }); }).then(function(m){
    if (dead) return m.dispose(); M = m; V.S.add(M.root); V.ground.put(M.root, AT[0], y, AT[1], AT[2]); V.shadow(M.root, { foot: [.8, .75], high: 1.4, tap: "guide" }); V.map.block(AT[0], AT[1], .5); M.mark(!met() && !waits());
  }).catch(function(e){ console.warn("guide", e); });
  var step = function(dt){ if (!M) return; t += dt; var m = V.G.me, d = m ? Math.hypot(m.x - AT[0], m.z - AT[1]) : 99, p = null; M.root.visible = d < (V.spying ? 240 : 80) /* farther off the round ground hides it, and a phone needn't draw it */; if (d < 24 && !called && root.TPWorldVoice){ if (called !== 0){ called = 0; TPWorldVoice.ready("quokka"); } if (d < 6 && sign && sign.classList.contains("on") && !f){ called = 1; TPWorldVoice.say("quokka", "hello"); } }   /* the words over its head, once a visit, out loud */
    if (d < 7){ p = step.p = step.p || M.root.position.clone(); V.ground.show(m.x, m.y + 1.2, m.z, p); } if (d > 45 && t < .1) return; M.look(p); M.update(t); t = 0; };
  V.also.push(step);
  o.near.add({ id: "guide", at: [AT[0], AT[1]], r: REACH, icon: "chat", get word(){ return met() && job() ? W.job : W.hello; }, who: W.name, can: function(){ return !(o.riding && o.riding()); }, go: function(){ talk(); } });
  /* what it says stands in the world (float.js), which moves the picture too. stage: "ask", "pick" or "bye" */
  var f = null, stage = "", said = "", bye = 0;
  function job(){ return o.job && o.job("guide") || null; }
  function talk(){
    if (f) return; var old = met(); if (!old) rrgPrefSet(MET, true); marked(); picking = null; f = TPFloat({ V: V, host: o.host, at: [AT[0], AT[1]], high: .92, angle: function(a){ return a > AT[2] + .3 ? -1.1 : 1.1; } /* from the side: from behind, one's own head hides it */, calm: o.calm, play: o.play, label: l(W.name), who: l(W.name), back: function(){ if (stage !== "pick") return false; ask(); return true; }, done: over });
    TPVerses.fresh(900).then(redraw); var J = old && job(); if (J && J.say(f, function(){ return [{ word: l(W.verses), go: ask }]; })) stage = "job"; /* a job first, for whoever knows the guide already */ else ask(); if (M){ M.talk(true); M.hello(); } o.play("open");
  }
  /* what each answer brings: the plan's chapters, what was picked by hand before, all of it */
  function has(){ var g = TPVerses.plan(), p = held(); return { plan: g ? TPVerses.name({ m: "plan", goal: g }) : l(W.planNoP), pick: p ? TPVerses.name({ m: "pick", r: p }) : l(W.pickP), all: l(W.allP) }; }
  function held(){ var p = TPVerses.pref(); return p.m === "pick" ? p : p.was && p.was.m === "pick" ? p.was : null; }
  function ask(){
    var m = TPVerses.now().m, plan = !!TPVerses.plan(), h = has(); stage = "ask"; picking = null; said = m + plan + JSON.stringify(h);
    /* always in the same order, the tick in the one that holds now: it is a setting, not a question for this once */
    f.say(l(W.ask), [{ m: "plan", word: l(plan ? W.plan : W.planNo), go: function(){ if (TPVerses.plan()) chose({ m: "plan" }); else o.go(TPBack.on("review.html#new")); } }, { m: "pick", word: l(W.pick), go: pick }, { m: "all", word: l(W.all), go: function(){ chose({ m: "all" }); } }]
      .map(function(a){ a.more = h[a.m]; if (a.m === m){ a.icon = RRG.ic("check"); a.main = true; } return a; }), l(W.where));
  }
  /* the plan has only now arrived, or was changed on another device: said anew, but never while nothing is different */
  function redraw(){ if (f && f.open && stage === "ask" && said !== TPVerses.now().m + !!TPVerses.plan() + JSON.stringify(has())) ask(); }
  document.addEventListener("tp-verses-change", redraw); TPVerses.fresh(4000);
  function marked(){ if (M) M.mark(!met() && !waits()); TPMet.told(); if (met() && sign){ var s = sign; sign = null; s.classList.remove("on"); setTimeout(function(){ s.remove(); }, 400); } }
  function pick(){
    var w = held(), C = TPVerses.core.COUNT, e = document.createElement("div"); stage = "pick"; picking = w ? { c1: w.c1, v1: w.v1, c2: w.c2, v2: w.v2 } : { c1: 1, v1: 1, c2: 1, v2: C[0] };
    e.className = "gd-win rv-card"; e.innerHTML = "<h2>" + esc(l(W.pickH)) + '</h2><div class="gd-body"><div class="vp gd-pick"></div><p class="gd-few" role="status" hidden>' + esc(l(W.few)) + '</p></div><div class="gd-foot"><button type="button" data-gd="prev">' + esc(l(W.prev)) + '</button><button type="button" class="primary" data-gd="use">' + esc(l(W.use)) + "</button></div>";
    var few = e.querySelector(".gd-few"), body = e.querySelector(".gd-body"), fold = e.querySelector(".gd-pick"), tell = function(){ few.hidden = TPVerses.core.keysOf(picking).length > 3; };
    e.addEventListener("click", function(x){ var b = x.target.closest("[data-gd]"), a = b && b.getAttribute("data-gd"); if (a === "prev"){ o.play("tap"); ask(); } if (a === "use") chose({ m: "pick", c1: picking.c1, v1: picking.v1, c2: picking.c2, v2: picking.v2 }); });
    f.show(e, { label: l(W.pickH) });
    RRG.versePicker({ host: fold, chapters: function(){ return C.map(function(n, i){ return i + 1; }); }, verses: function(c){ return Array.from({ length: C[c - 1] }, function(x, i){ return i + 1; }); }, get: function(){ return picking; }, set: function(r){ picking = { c1: r.c1, v1: r.v1, c2: r.c2, v2: r.v2 }; tell(); } }).refresh(); tell();
    /* the numbers open under the two boxes: in a low window they come into sight by themselves, and the boxes again once they are shut */
    var was = null, soon = 0, aim = function(){ return was ? was.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - Math.max(0, Math.min(4, body.clientHeight - was.offsetHeight)) : 0; }, roll = function(again){ var to = Math.max(0, Math.min(aim(), body.scrollHeight - body.clientHeight)); if (Math.abs(to - body.scrollTop) > 1) body.scrollTo({ top: to, behavior: o.calm || again === 2 ? "auto" : "smooth" }); if (again !== 2) soon = setTimeout(function(){ roll((again || 0) + 1); }, 520); };      // a soft movement can be broken off while the window still grows: looked at twice more
         // once they have grown to their height (glide.js); a little air above them, but not where the last one would go under the edge for it
    new MutationObserver(function(){ var d = fold.querySelector(".vp-fold:not([hidden])"); if (d === was) return; was = d; clearTimeout(soon); soon = setTimeout(function(){ roll(0); }, d && !o.calm ? 380 : 0); }).observe(fold, { subtree: true, attributes: true, attributeFilter: ["hidden"] }); fold.querySelector("button").focus({ preventScroll: true });
  }
  /* the answer, and off one goes: it says goodbye by itself, or with any tap */
  function chose(v){ var s = TPVerses.choose(v); document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "choose" } })); picking = null; stage = "bye"; o.play("correct"); if (M) M.glad(); f.say(l(W.ok, { r: s.m === "all" ? l(W.whole) : TPVerses.name(s) }), [], o.tip && o.tip() || l(W.again)); bye = setTimeout(function(){ if (f && stage === "bye") f.leave(); }, 4600); }
  function over(){ clearTimeout(bye); f = null; stage = ""; picking = null; if (M) M.talk(false); }
  function draw(wide, high, box, busy, room){
    if (!M || met() || waits() || !V.G.me){ if (sign) sign.classList.remove("on"); /* or it stays where it was last, over whatever is there now */ return; } if (!sign){ sign = document.createElement("div"); sign.className = "gd-sign"; sign.innerHTML = "<span></span>"; box.appendChild(sign); } var txt = l(W.hey); if (sign.firstChild.textContent !== txt) sign.firstChild.textContent = txt;
    var v = draw.v = draw.v || M.root.position.clone(); V.ground.show(AT[0], y + 2.06, AT[1], v); var far = v.distanceTo(V.cam.position); v.project(V.cam); var x = (v.x + 1) / 2 * wide, yy = (1 - v.y) / 2 * high, on = v.z < 1 && Math.abs(v.x) < .98 && yy > -80 && yy < high && far < 40 && !busy; yy = Math.max(104, yy); if (on && sign._x !== sign.firstChild.textContent + wide){ sign._x = sign.firstChild.textContent + wide; sign._w = sign.offsetWidth; sign._h = sign.offsetHeight; } var k = Math.max(.82, Math.min(1, 13 / far)), at = on && (room ? room("guide", x, yy + 12 * k /* its tail */, sign._w * k, (sign._h + 17) * k /* and its little hop */) : [x, yy + 12 * k]); on = !!at; sign.classList.toggle("on", on); if (on) sign.style.transform = "translate(" + at[0].toFixed(1) + "px," + (at[1] - 12 * k).toFixed(1) + "px) translate(-50%,-100%) scale(" + k.toFixed(3) + ")";
  }
  var G = { at: AT, name: function(){ return l(W.name); }, draw: draw, marked: marked, talk: talk, made: made, get met(){ return met(); }, get sign(){ return sign && sign.classList.contains("on") ? sign : null; },
    walk: function(){ var n = Math.sin(AT[2]), c = Math.cos(AT[2]); return V.walk(AT[0] + n * 1.7, AT[1] + c * 1.7, AT[2] + Math.PI); },
    end: function(){ dead = true; here = null; TPMet.drop("guide"); if (f) f.end(); document.removeEventListener("tp-verses-change", redraw); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); o.near.drop("guide"); if (sign) sign.remove(); if (M) M.dispose(); } };
  TPMet.add({ id: "guide", at: [AT[0], AT[1]], name: G.name, waits: function(){ return !met() && !waits(); } }); return here = G;
};
})(window);
