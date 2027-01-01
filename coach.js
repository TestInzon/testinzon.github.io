/* coach.js · v2.987.0 · the emu who coaches on the village's grass: tells everybody what their own avatar can do best, and shows it
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "It will be good if every avatar has a shstick of their own, not just birds and water dwellers", and then "Maybe a quirky villager can inform
   about what each avatar can do? As their specialty moves".
   Enormously keen, never stands still, and can't do a single one of the ten moves himself. He laughs about himself, never about a player or their avatar, and he is neat: "He should be a neat fella"
   (the owner): after every try he brushes his feathers and pulls his towel straight.

     const c = TPCoach({ V, v, host, near, go, play, calm, riding, who })     square.js makes it once one stands in the village
        near  the blue button (near.js)     go(url)  leaves the village for a page     who()  { avatarId, look }: me, as I am just now
     c.talk()     speaks with whoever stands there            c.name(), c.waits(), c.at   for the map     c.walk()   goes to it          c.end()
     c.tip()      one line for the guide, once and only to somebody who hasn't met the coach yet; else ""

   What the moves are called, what they do and how one does them stands in own-moves.js, for everybody who speaks of them; here is only what he says about them. Its when() tells
   of a move that somebody has done: after "Let me try" he cheers at it. A move that can't be done in the world yet is shown all the same, with the word that it comes soon. His body and the ten showings: coach3d.js.
   The talk floats in the world (float.js), so Escape, the phone's back button, a tap beside it or walking away end it at any moment. Checked by tests/check-v2-coach.js. */
(function(root){
"use strict";
var AT = [10.4, -27.4, -2.45], REACH = 3,      // on the open grass behind the square, turned to the foot of the stairs, nothing between it and whoever looks from there
   TOLD_KEY = "tp_coach", MET = "worldCoachMet", IDS = ["kangaroo", "wallaby", "koala", "wombat", "cockatoo", "kookaburra", "magpie", "dolphin", "turtle", "platypus"];
var W = {
  hello: ["Meet the coach", "코치 만나기"], name: ["Coach Hup", "으쌰 코치"],
  show: ["Show me", "보여 주세요"], mine: ["Let me try", "해 볼래요"], ten: ["All ten moves", "열 가지 기술"], back: ["Back", "뒤로"], again: ["Show me again", "다시 보기"],
  soon: ["Very soon you can do it yourself.", "곧 직접 해 볼 수 있어요."],
  late: ["Coming very soon.", "곧 나와요."],
  watch: ["Now watch somebody who can!", "자, 이번엔 진짜 실력이에요!"], after: ["And that is how it’s done!", "바로 이렇게 하는 거예요!"], off: ["The show needs the internet. Come back in a moment!", "인터넷이 연결되면 보여 줄게요. 조금 뒤에 다시 와요!"],
  try_: ["Go for it! {h}!", "해 봐요! {h}!"], yes: ["YES! That’s the one! Hup, hup!", "바로 그거예요! 으쌰, 으쌰!"],
  tenH: ["Which one shall we look at?", "누구의 기술을 볼까요?"], you: ["You", "나"], change: ["Change in My house", "내 집에서 아바타 바꾸기"],
  tip: ["The emu on the grass behind the square knows what {a} does best.", "광장 뒤 잔디밭의 에뮤가 {a}의 특기를 알려 줄 거예요."]
};
/* what he says about each: the greeting, before his own try, after it */
var SAYS = {
  kangaroo:   { hey: ["A kangaroo! Nobody springs like you!", "캥거루다! 높이뛰기는 역시 캥거루죠!"], go: ["My turn! Deep breath, and… up!", "제 차례! 숨 크게 쉬고… 점프!"], oh: ["Did you see that? A whole finger high!", "봤어요? 손가락 한 마디나 떴어요!"] },
  wallaby:    { hey: ["A wallaby! Zig, zag, and gone!", "왈라비다! 이쪽 폴짝, 저쪽 폴짝, 벌써 없네!"], go: ["Left, right, left, right, left…", "왼쪽, 오른쪽, 왼쪽, 오른쪽…"], oh: ["Which of these legs is the left one?", "그런데 어느 다리가 왼쪽이죠?"] },
  koala:      { hey: ["A koala! Nobody climbs like you!", "코알라다! 나무 타기는 역시 코알라죠!"], go: ["Watch me climb! Up, up, up!", "올라갑니다! 영차, 영차!"], oh: ["The nap at the end, that I can do.", "마지막 낮잠은 저도 잘해요."] },
  wombat:     { hey: ["A wombat! In over here, out over there!", "웜뱃이다! 여기로 쏙, 저기로 뿅!"], go: ["Digging is easy. Beak first!", "땅 파기쯤이야! 부리부터 갑니다!"], oh: ["My head was in. The rest had other plans.", "머리는 들어갔는데 몸이 안 따라오네요."] },
  cockatoo:   { hey: ["A cockatoo! Crest up, and round you go!", "유황앵무다! 볏을 세우고 빙그르르!"], go: ["One loop, coming up!", "공중 한 바퀴, 갑니다!"], oh: ["Half a loop! Why is the sky down there?", "반 바퀴 성공! 그런데 왜 하늘이 발밑에 있죠?"] },
  kookaburra: { hey: ["A kookaburra! You swoop, you laugh, we all laugh!", "쿠카부라다! 휙 내려와 웃으면 다 같이 웃죠!"], go: ["Is the runway clear? Here I go!", "활주로 비었죠? 출발합니다!"], oh: ["I ran as fast as I could, all the way to here.", "있는 힘껏 달렸는데, 제자리네요."] },
  magpie:     { hey: ["A magpie! Tap, tap, tap, and out comes a song!", "까치다! 톡톡톡 누르면 노래가 나오죠!"], go: ["Ahem. La, la, laaa…", "흠흠. 라, 라, 라아…"], oh: ["That note was higher than I am.", "저 음은 제 키보다 높네요."] },
  dolphin:    { hey: ["A dolphin! Up, over, splash!", "돌고래다! 휙, 빙글, 첨벙!"], go: ["Into the water I go. One toe first…", "물에 들어갑니다. 발가락부터…"], oh: ["It’s wet! Nobody said it would be wet!", "앗, 차가워! 물이 젖어 있잖아요!"] },
  turtle:     { hey: ["A turtle! The best seat in the whole world!", "거북이다! 세상에서 제일 좋은 자리죠!"], go: ["All aboard! I’m very strong!", "모두 타세요! 저 힘세거든요!"], oh: ["Nobody was on yet. I checked.", "아직 아무도 안 탔는데 말이죠."] },
  platypus:   { hey: ["A platypus! Nothing hides from your bill!", "오리너구리다! 그 부리 앞에선 못 숨죠!"], go: ["Shh. I feel something… over there!", "쉿, 뭔가 느껴져요… 저기다!"], oh: ["It was my own foot.", "제 발이었네요."] }
};
function ko(){ return RRG.langPref() === "ko"; }
function l(p, o){ return p[ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return o && o[x] !== undefined ? o[x] : m; }); }
function kept(n){ try { if (n) localStorage.setItem(TOLD_KEY, n); return +localStorage.getItem(TOLD_KEY) || 0; } catch(e){ return 2; } }      // 1: the guide has told of the coach, 2: they have met. On this device only, nothing hangs on it
/* the avatars he has already spoken about, "koala,wombat": the golden mark waits over his head until the first talk, and comes back once whenever somebody arrives as another one. Kept with the account */
function heard(){ var v = rrgPrefGet(MET, ""); return typeof v === "string" && v ? v.split(",") : []; }
function hear(id){ var L = heard(); if (L.indexOf(id) >= 0) return; rrgPrefSet(MET, L.concat(id).join(",")); if (here) here.marked(); }
function wrap(a){ return Math.atan2(Math.sin(a), Math.cos(a)); }
function esc(x){ return escapeHTML(String(x)); }
if (typeof module !== "undefined" && module.exports) module.exports = { W: W, SAYS: SAYS, IDS: IDS };
if (typeof document === "undefined") return;
var here = null; rrgWatchPref(MET, function(v){ if (rrgPrefAdopt(MET, v) && here) here.marked(); });

root.TPCoach = function(o){
  var V = o.V, M = null, dead = false, t = 0, f = null, F = null, stage = "", run = 0, clocks = [], seen = "", wait = null, y = V.map.height(AT[0], AT[1]), sn = Math.sin(AT[2]), cs = Math.cos(AT[2]), v = null;
  function out(x, z){ return [AT[0] + x * cs + z * sn, AT[1] - x * sn + z * cs]; }      // metres round its feet, out in the village
  /* from afar he is one small picture (villager-far.js); the real one is fetched when somebody comes up, and takes over a little nearer */
  var H = null, P = null, S3 = !V.light, SEE = S3 ? 15 : 13, coming = false;
  import("./villager-far.js" + o.v).then(function(D){ return D.far({ src: "assets/square/coach-far" + (S3 ? "" : "-light") + ".webp" + o.v, cell: [1.5, 2.4], light: !S3 }); })
  .then(function(p){ if (dead) return p.end(); P = p; H = p.root.clone(false); H.name = "coach"; H.add(p.root); V.ground.put(H, AT[0], y, AT[1], AT[2]); V.map.block(AT[0], AT[1], .45); TPMet.told(); })
  .catch(function(e){ console.warn("coach", e); });
  function real(){ if (coming || M || !H) return; coming = true;
    import("./coach3d.js" + o.v).then(function(D){ return D.coach({ light: V.light, calm: o.calm, shadows: S3, now: RRG.serverNow() / 1000, floor: function(x, z){ var p = out(x, z); return V.map.height(p[0], p[1]) - y; },
      sound: function(n){ if (!near(14)) return; if (/^sing\d$/.test(n)){ if (root.TPSfx && TPSfx.sing) TPSfx.sing("coach", +n.charAt(4), .55); } else o.play(n); }, dust: function(x, h, z, kind){ if (o.calm || !V.puff) return; var p = out(x, z); V.puff(p[0], y + h, p[1], AT[2] + Math.random() * 6, kind === "dirt" ? "sand" : kind); }, shadow: function(g, on){ if (on) V.shadow(g, { foot: [.42, .42], high: .8 }); } }); })
    .then(function(m){ if (dead) return m.dispose(); m.root.visible = false; H.add(m.root); M = m; marked(); }).catch(function(e){ console.warn("coach", e); setTimeout(function(){ coming = false; }, 8000); }); }
  function waits(){ return heard().indexOf(me().avatarId) < 0; }
  function marked(){ if (M) M.mark(waits()); TPMet.told(); }
  function near(d){ var m = V.G.me; return !!m && Math.hypot(m.x - AT[0], m.z - AT[1]) < d; }
  var step = function(dt){ if (!H) return; var m = V.G.me, e = V.ground.eye(), d = Math.hypot(e[0] - AT[0], e[2] - AT[1]); var there = d < (H.parent ? 39 : 37); if (there !== !!H.parent){ if (there){ V.S.add(H); V.shadow(H, { foot: [.8, .75], high: 2.1, tap: "coach" }); } else H.removeFromParent(); /* its shadow goes with it (square-walk.js) */ } if (!there) return; if (d < SEE + 4){ if (!M && !coming && root.TPWorldVoice) TPWorldVoice.ready("coach"); real(); } var on = !!M && d < SEE + (M.root.visible ? 2 : 0); P.root.visible = !on; if (M) M.root.visible = on;
    if (!on){ var dx = e[0] - AT[0], dz = e[2] - AT[1]; P.step([dx * cs - dz * sn, dx * sn + dz * cs], V.time, waits()); t = 0; return; }
    t += dt; var a = m ? Math.hypot(m.x - AT[0], m.z - AT[1]) : 99, p = null; if (a < 8){ p = v = v || M.root.position.clone(); V.ground.show(m.x, m.y + 1.2, m.z, p); } M.look(p); M.update(Math.min(t, .1)); t = 0; };
  V.also.push(step);
  o.near.add({ id: "coach", at: [AT[0], AT[1]], r: REACH, icon: "chat", word: W.hello, who: W.name, can: function(){ return !!M && !(o.riding && o.riding()); }, go: function(){ talk(); } });

  function me(){ var i = o.who() || {}; return SAYS[i.avatarId] ? i : { avatarId: "koala", look: null }; }
  function move(id){ return root.TPOwnMoves && TPOwnMoves.of(id) || { name: ["", ""], line: ["", ""], button: ["", ""], how: { touch: ["", ""], keys: ["", ""] }, icon: "", ready: false }; }
  function way(m){ return m.how[root.matchMedia && matchMedia("(hover:hover) and (pointer:fine)").matches ? "keys" : "touch"]; }
  function ic(x){ return /^</.test(x) ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + x + "</svg>" : RRG.ic(x); }
  function later(ms, go){ var n = run; clocks.push(setTimeout(function(){ if (n === run && f && f.open) go(); }, ms)); }
  function fresh(){ run++; clocks.forEach(clearTimeout); clocks = []; }

  /* ── where one stands ── at his side, half turned to him, so that the coach has the ground before it for itself and is seen from the front */
  function aside(){
    var m = V.G.me, a = Math.atan2(m.x - AT[0], m.z - AT[1]), b = wrap(a - AT[2]), d = Math.hypot(m.x - AT[0], m.z - AT[1]), s = b < 0 ? -1 : 1; if (Math.abs(b) > 1.05 && Math.abs(b) < 1.75 && d > 1.75 && d < 2.6) return a;
    [[s * 1.3, 2.1], [s * 1.5, 2.2], [s * 1.1, 2.2], [-s * 1.3, 2.1], [-s * 1.5, 2.2]].some(function(k){ var q = AT[2] + k[0], x = AT[0] + Math.sin(q) * k[1], z = AT[1] + Math.cos(q) * k[1]; if (!V.map.free(x, z) || Math.abs(V.map.height(x, z) - V.map.height(m.x, m.z)) > .6 || V.G.to(x, z, Math.atan2(AT[0] - x, AT[1] - z)) === false) return false; a = q; return true; }); return a;
  }
  function stage_(id){
    /* a picture held upright has no room for me beside the showing: I step back out of it, in the same direction */
    if (id && F && o.host.clientHeight > o.host.clientWidth){ var m = V.G.me, a = Math.atan2(m.x - AT[0], m.z - AT[1]); if (Math.hypot(m.x - AT[0], m.z - AT[1]) < 2.8) [3.2, 3].some(function(r){ var x = AT[0] + Math.sin(a) * r, z = AT[1] + Math.cos(a) * r; return V.map.free(x, z) && V.G.to(x, z, Math.atan2(AT[0] - x, AT[1] - z)) !== false; }); }
    if (id === "magpie" && root.TPSfx && TPSfx.preload) TPSfx.preload(["mvSing"]); if (F) F.stage = id ? { wide: ({ kookaburra: 4.2, magpie: 4.4, turtle: 4 })[id] || 3.7, tall: Math.max(2.9, M && M.reach ? M.reach(id) : 3) } : null; }
  function talk(){
    if (f || !M) return; var i = me(), side = aside(); kept(2); wait = null; hear(i.avatarId);
    F = { V: V, host: o.host, at: [AT[0], AT[1]], high: 1.5, tall: 2.35, near: 5.5, angle: function(){ return wrap(AT[2] + (wrap(side - AT[2]) < 0 ? .22 : -.22) - side); }, calm: o.calm, play: o.play, label: l(W.name), who: l(W.name), back: function(){ if (stage === "ask") return false; ask(); return true; }, done: over };
    var w = root.TPWorldVoice && TPWorldVoice.say("coach"); f = TPFloat(F); M.talk(true); M.hello(!!(w && w.heard)); ask(w ? l(w.words) + " " : "");   // his voice (world-voice.js), its words first in the bubble; whoever hears it needs no whistle as well
  }
  /* ── my own avatar first: who I am, what I can, which button ── */
  function ask(first){
    var id = me().avatarId, m = move(id); fresh(); M.still(); stage_(""); stage = "ask"; M.say(1.6);
    f.say((typeof first === "string" ? first : "") + l(SAYS[id].hey), [{ word: l(W.show), icon: ic("eye"), go: function(){ show(id); } }].concat(m.ready ? [{ word: l(W.mine), icon: ic(m.icon || "play"), go: function(){ mine(id); } }] : []).concat([{ word: l(W.ten), icon: ic("grid"), go: ten }]), l(m.line) + " " + how(m));
  }
  function how(m){ return m.ready ? l(way(m)) + "." : l(W.soon); }
  /* ── the coach tries, and then somebody who can ── */
  function show(id){
    fresh(); stage = "show"; var back = [{ word: l(W.back), icon: ic("left"), go: ask }], s = M.tries(id); stage_(id); M.say(1.4); f.say(l(SAYS[id].go), back);
    later(Math.max(700, s * 1000 - 900), function(){ M.say(1.2); f.say(l(SAYS[id].oh), back); });
    later(s * 1000 + 1300, function(){ f.say(l(W.watch), back); double(id, function(){ stage = "after"; stage_(""); M.glad(); var m = move(id); f.say(l(W.after), (m.ready ? [{ word: l(W.mine), icon: ic(m.icon || "play"), main: true, go: function(){ mine(id); } }] : []).concat([{ word: l(W.again), icon: ic("restart"), go: function(){ show(id); } }, { word: l(W.ten), icon: ic("grid"), go: ten }]), m.ready ? how(m) : ""); }); });
  }
  function double(id, then){
    var n = run, i = me(), all = function(){ if (n === run && f && f.open && then) then(); };
    M.show(id, { look: i.avatarId === id ? i.look : null, done: all }).catch(function(){ if (n !== run || !f || !f.open) return; if (stage === "ten") tell(id, l(W.off)); else { stage = "after"; f.say(l(W.off), [{ word: l(W.back), icon: ic("left"), go: ask }]); } });
  }
  /* ── off you go: he stands and waits for my first one ── */
  function mine(id){ var m = move(id); f.leave(); wait = { id: id, till: Date.now() + 120000 }; M.hello(true); o.near.say([0, 1].map(function(i){ return W.try_[i].replace("{h}", way(m)[i]); }), { of: "coach", rank: 2, ms: 4200 }); }
  function did(e){ if (!wait || Date.now() > wait.till || e.avatar !== wait.id || !near(60)) return; wait = null; if (M) M.glad(true); o.near.say(W.yes, { of: "coach", rank: 2, ms: 3600 }); }
  var deaf = root.TPOwnMoves ? TPOwnMoves.when(did) : null;
  /* ── all ten ── a row of faces under the open sky: a tap says what that one does and shows it */
  var box = null;
  function ten(){
    fresh(); M.still(); stage = "ten"; var i = me(); stage_(i.avatarId); box = document.createElement("div"); box.className = "co-win";
    box.innerHTML = '<h2>' + esc(l(W.tenH)) + '</h2><div class="co-row" role="group" aria-label="' + esc(l(W.ten)) + '">' + IDS.map(function(id){ var own = id === i.avatarId; return '<button type="button" class="co-face" data-co="' + id + '" aria-pressed="false" aria-label="' + esc(avatarName({ id: id })) + '">' + avatarHTML({ avatarId: id, look: own ? i.look : null }) + (own ? "<i>" + esc(l(W.you)) + "</i>" : "") + "</button>"; }).join("") +
      '</div><p class="co-line" role="status"></p><div class="co-foot"><button type="button" data-co-go="back">' + RRG.ic("left") + "<span>" + esc(l(W.back)) + '</span></button><button type="button" data-co-go="house">' + RRG.ic("garage") + "<span>" + esc(l(W.change)) + "</span></button></div>";
    box.addEventListener("click", function(e){ var b = e.target.closest("[data-co]"), g = e.target.closest("[data-co-go]"); if (b){ o.play("tap"); pick(b.getAttribute("data-co")); } if (g){ o.play("tap"); if (g.getAttribute("data-co-go") === "back") ask(); else o.go("house.html"); } });
    tell(i.avatarId); f.show(box, { label: l(W.ten), gone: function(){ box = null; } }); var b = box.querySelector('[data-co="' + i.avatarId + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function tell(id, x){ var m = move(id), p = box && box.querySelector(".co-line"); if (!p) return; [].forEach.call(box.querySelectorAll(".co-face"), function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-co") === id ? "true" : "false"); }); p.innerHTML = "<b>" + esc(avatarName({ id: id })) + " · " + esc(l(m.name)) + "</b> " + esc(x || l(m.line) + (m.ready ? "" : " " + l(W.late))); }
  function pick(id){ fresh(); hear(id); tell(id); stage_(id); double(id, function(){ M.glad(); }); }
  function over(){ fresh(); f = F = null; stage = ""; box = null; if (M){ M.still(); M.talk(false); } }

  here = { at: AT, marked: marked, talk: talk, made: function(){ return M; }, get stands(){ return !!H; }, get stage(){ return stage; },
    name: function(){ return l(W.name); }, waits: waits,
    walk: function(){ var p = out(.35, 1.9); return V.walk(p[0], p[1], AT[2] + Math.PI); },
    tip: function(){ if (!H || kept() || heard().length) return ""; kept(1); return l(W.tip, { a: ko() ? avatarSpecies({ id: me().avatarId }) : "a " + avatarSpecies({ id: me().avatarId }).toLowerCase() }); },
    end: function(){ dead = true; fresh(); if (deaf) deaf(); if (f) f.end(); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); o.near.drop("coach"); if (M) M.dispose(); if (P) P.end(); if (H) H.removeFromParent(); M = P = H = null; here = null; TPMet.drop("coach"); } };
  TPMet.add({ id: "coach", at: [AT[0], AT[1]], name: function(){ return l(W.name); }, waits: function(){ return !!H && waits(); } }); return here;
};
})(typeof window !== "undefined" ? window : globalThis);
