/* lyle.js · Lyle, the lyrebird at the start line of the race day circuit: lines up a race for friends, for whoever is near and for bots
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "also let there be another character who can allow to start an actual driving racing match in the overworld's racing area, selection also how many laps and bots and settings
   like this", "players nearby or invited can participate to a host's lobby", "somehow can we introduce a way to seal the Word with it? … we can add it as alternate version of Fast & Victorious".
   So he opens no lobby of his own kind: it is the one of Fast & Victorious, set to the race at this circuit (fv-overworld.js), with its host and co-host, chat, guests, invites and bell. What was chosen here
   goes along in this tab ("tp_race"), everything is picked already, and one press is enough. A lobby for everyone stands at his side (open-lobby.js): whoever is in 13 Universe can join it here.

     const l = TPLyle({ V, v, host, land, near, go, play, calm, riding, race, lobbies, all, mute })     square.js makes it once the races stand
        race()     what TPCircuitRace.open answers        lobbies()  the open lobbies with a race, [{ code, n, m, people }]        all()  whether everyone may see me, so that I can open one for them
        mute       true: he only waves the race off (a lobby's own race, over-race.js)
     l.talk()   l.card()   l.at   l.name()   l.waits()   l.walk()   l.told(list) the open lobbies have changed   l.end()
   A lyrebird copies every sound it hears; that is his joke, and his voice is a sound we have. His body and the flag: lyle3d.js. Off in one step: S.LYLE = false in square.js. Checked by tests/check-v2-lyle.js. */
(function(root){
"use strict";
var AT = [148.2, 254.6, 1.95], MET = "worldLyleMet", REACH = 3.2, LAPS = [2, 3, 5];
var W = {
  name: ["Lyle", "라일"], hello: ["Talk to Lyle", "라일과 이야기하기"],
  first: ["I’m Lyle! I copy every sound I hear. Brrrm! That was your engine.", "저는 라일이에요! 들리는 소리는 다 따라 해요. 부르릉! 방금 그건 엔진 소리예요."],
  ask: ["Racers! Who’s driving today?", "레이서 여러분! 오늘은 누가 달릴까요?"],
  line: ["Line up a race", "경주 준비하기"], lineP: ["For friends, whoever is near, and bots", "친구, 가까이 있는 사람, 봇과 함께"],
  join: ["Join {name}’s race", "{name}님의 경주에 끼기"], joinP: ["{n} of {m} are in", "{m}명 중 {n}명이 모였어요"], joinB: ["Join the race", "경주에 끼기"],
  how: ["How does it work?", "어떻게 하나요?"], howP: ["At every arch, pick the words that come next. Know the verse and you fly! Say it at the end, and it’s sealed.", "문마다 다음에 올 말씀을 고르세요. 말씀을 알면 날아가요! 끝에 외워서 말하면 인쳐져요."], back: ["Back", "뒤로"],
  other: ["Another verse", "다른 구절"], laps: ["Laps", "바퀴 수"], who: ["Who can come in", "누가 들어올 수 있나요"], friends: ["Friends", "친구만"], everyone: ["Everyone", "모두"],
  friendsP: ["You send them a code, a link or an invite.", "코드나 링크, 초대를 보내면 돼요."], everyoneP: ["Anyone in 13 Universe can join you here.", "13 유니버스에 있는 누구나 여기서 함께할 수 있어요."],
  open: ["Open the lobby", "로비 열기"], close: ["Close", "닫기"], off: ["No connection just now, so no verse. Try again in a moment.", "지금은 연결이 끊겨 구절을 불러올 수 없어요. 잠시 뒤에 다시 해 보세요."],
  calls: ["{name} is lining up a race with Lyle. Come along!", "{name}님이 라일과 경주를 준비하고 있어요. 함께 달려요!"]
};
function ko(){ return RRG.langPref() === "ko"; }
function both(k, p){ return W[k].map(function(s){ return s.replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] !== undefined ? p[x] : m; }); }); }
function l(k, p){ return both(k, p)[ko() ? 1 : 0]; }
function clamp(x, a, b){ return Math.min(b, Math.max(a, x)); }
/* what one chose the last time, on this device */
function kept(x){ try { if (x){ localStorage.setItem("tp_lyle", JSON.stringify(x)); return x; } x = JSON.parse(localStorage.getItem("tp_lyle") || "null") || {}; } catch(e){ x = x || {}; } return { laps: LAPS.indexOf(x.laps) < 0 ? 3 : x.laps, n: clamp(x.n == null ? 3 : Math.floor(+x.n) || 0, 0, 7), l: /^[emhx]$/.test(x.l) ? x.l : "m", who: x.who === "friends" ? "friends" : "all" }; }
/* the note for the lobby's page (fv-overworld.js, noted) */
function note(k, c){ return { k: k, laps: c.laps, bots: c.n, level: c.l, ts: Date.now() }; }
if (typeof module !== "undefined" && module.exports) module.exports = { W: W, AT: AT, note: note, LAPS: LAPS, MET: MET };
if (typeof document === "undefined") return;
function met(){ return rrgPrefGet(MET, false) === true; }
var here = null; rrgWatchPref(MET, function(v){ if (rrgPrefAdopt(MET, v) && here) here.marked(); });

root.TPLyle = function(o){
  var V = o.V, M = null, dead = false, coming = false, t = 0, v = null, f = null, pick = null, stage = "", list = [], called = {}, flag = "", y = o.land.ground(AT[0], AT[1]);
  function esc(x){ return escapeHTML(String(x)); }
  /* from afar the lighter body, which looks the same there; the finest one from FINE metres on, as with every villager (folk.js, trade) */ var next = null, ready = 0, up = 0, FINE = 13;
  function real(fine){ if (coming || next || M && M.fine === fine) return; coming = true; import("./lyle3d.js" + o.v).then(function(D){ return D.lyle({ light: V.light || !fine, calm: o.calm(), shadows: !V.light, now: RRG.serverNow() / 1000 }); }).then(function(m){ if (dead) return m.dispose(); coming = false; m.fine = fine; V.S.add(m.root); V.ground.put(m.root, AT[0], y, AT[1], AT[2]); V.shadow(m.root, { foot: [1.1, .8], high: 1.5, tap: "lyle" }); if (M){ next = m; ready = 0; m.root.visible = false; } else { M = m; M.root.scale.setScalar(.001); /* he comes as a whole, once every part of him is ready: whoever arrived right here saw his cap and scarf hanging in the air for a moment */ whole = 0; } marked(); }).catch(function(e){ console.warn("lyle", e); setTimeout(function(){ coming = false; }, 8000); }); }
  var whole = 0; function all_(r){ var all = true; r.traverse(function(e){ if (e.isMesh && !e.layers.mask) all = false; }); return all; }
  function trade(dt){ next.root.visible = true; next.update(dt, 0); ready = all_(next.root) ? ready + 1 : 0; if (ready < 4) return; var old = M; M = next; next = null; if (flag === "up") M.flag("up"); if (f) M.talk(true); M.goOn(old); old.root.removeFromParent(); old.dispose(); marked(); }
  function marked(){ if (M) M.mark(!met() && !o.mute); if (!o.mute) TPMet.told(); }
  if (V.map.block) V.map.block(AT[0], AT[1], .5);
  var step = function(dt){
    var m = V.G.me; if (!m) return; var d = Math.hypot(m.x - AT[0], m.z - AT[1]); up += dt; if (!M){ if (d < 70 && up > 2 /* the land comes first */) real(false); return; } if (whole < 3 && M.root.visible){ whole = all_(M.root) ? whole + 1 : 0; if (whole === 3) M.root.scale.setScalar(1); } if (next) trade(dt); else if (!V.light){ if (d < FINE && !M.fine) real(true); else if (d > FINE + 9 && M.fine) real(false); } t += dt; M.root.visible = d < 90; if (!M.root.visible || d > 40 && t < .05) return; var p = null; if (d < 9){ p = v = v || M.root.position.clone(); V.ground.show(m.x, m.y + 1.2, m.z, p); }
    /* the flag goes up with the lights and comes down with "Go!" */
    var r = o.race && o.race(), R = r && r.R, now = R ? RRG.serverNow() - R.info.t : 0, to = R && R.phase === "line" && now > -4200 ? "up" : flag === "up" && R && R.phase === "run" ? "swish" : flag === "up" && R ? "up" : ""; if (to !== flag){ if (to) M.flag(to); else if (flag === "up") M.flag("rest"); flag = to; }
    M.look(p); M.update(Math.min(t, .1)); t = 0; };
  V.also.push(step);

  function may(){ return !!M && !(o.race() && o.race().on); }
  if (!o.mute) o.near.add({ id: "lyle", at: [AT[0], AT[1]], r: REACH, icon: "chat", word: W.hello, who: W.name, can: may, go: function(){ talk(); } });
  /* somebody waits in a lobby for everyone: it can be joined here at once */
  var shown = ""; function told(L){ list = (L || []).filter(function(x){ return x && x.people && x.people.length; }); if (o.mute) return; var a = list[0], k = a ? a.code : ""; if (k !== shown){ shown = k; o.near.drop("lyleJoin"); if (a) o.near.add({ id: "lyleJoin", at: [AT[0], AT[1]], r: 9, icon: "users", word: W.joinB, who: [a.people[0].name, a.people[0].name], can: may, go: function(){ join(a); } }); }
    var m = V.G.me, near_ = m && Math.hypot(m.x - AT[0], m.z - AT[1]) < 175; if (a && near_ && !called[a.code] && !f && may()){ called[a.code] = 1; o.near.say(both("calls", { name: a.people[0].name }), { of: "lyle", rank: 2, ms: 5200 }); } if (stage === "ask") ask(); }
  function join(a){ o.play("start"); o.go(RRG.GAME_CARDS.showdown.url + "?code=" + a.code); }

  function talk(){
    if (f || !M) return; var was = met(); if (!was) rrgPrefSet(MET, true); marked(); f = TPFloat({ V: V, host: o.host, at: [AT[0], AT[1]], high: 1.02, near: 9, cam: o.riding() ? false : undefined, calm: o.calm, play: o.play, label: l("name"), who: l("name"), back: function(){ if (stage === "ask") return false; ask(); return true; }, done: function(){ f = null; stage = ""; if (M) M.talk(false); } });
    M.talk(true); M.hello(); o.play("raceBoost", { level: 1 }); ask(!was);
  }
  function ask(first){
    stage = "ask"; f.hold(false); var L = list.slice(0, 1).map(function(a){ return { word: l("join", { name: a.people[0].name }), icon: RRG.ic("users"), go: function(){ join(a); } }; });
    f.say((first === true ? l("first") + " " : "") + l("ask"), [{ word: l("line"), icon: RRG.ic("flag"), main: true, go: card }].concat(L, [{ word: l("how"), icon: RRG.ic("help"), go: how }]), L.length ? l("joinP", { n: list[0].n, m: list[0].m }) : "");
  }
  function how(){ stage = "how"; f.say(l("howP"), [{ word: l("line"), icon: RRG.ic("flag"), main: true, go: card }, { word: l("back"), icon: RRG.ic("left"), go: ask }]); }

  /* ── the card ── all of it picked already: one press opens the lobby */
  function fail(){ if (f) f.leave(); o.near.say(W.off, { of: "lyle", rank: 1, ms: 4600 }); }
  function card(){ var Rv = root.TPReview; stage = "card"; if (!Rv) return fail(); f.hold(true) /* the verses are still on their way: without this the talk would end */; Rv.load().then(function(r){ if (dead || !f) return; if (!pick) pick = { i: 0 }; pick.store = r.store; pick.L = o.race().verses(r.store); draw(); }, fail); }
  function seg(name, label, L, on){ return '<div class="ly-row"><span id="ly-' + name + '">' + esc(label) + '</span><div class="tp-seg" role="group" aria-labelledby="ly-' + name + '">' + L.map(function(x){ return '<button type="button" data-ly="' + name + x[0] + '" aria-pressed="' + (x[0] === on) + '"' + (x[0] === on ? ' class="on"' : "") + ">" + esc(x[1]) + "</button>"; }).join("") + "</div></div>"; }
  function draw(){
    var Rv = root.TPReview, T = root.TPCircuitRace.W, i = ko() ? 1 : 0, k = pick.L[pick.i % pick.L.length], tr = Rv.trOf(pick.store, k);
    Rv.loadText(tr).then(function(ch){ if (dead || !f || !f.open || stage !== "card") return; var e = document.createElement("div"), text = Rv.verseText(ch, k), c = kept(); e.className = "wv-in cr-desk ly-card";
      e.innerHTML = '<div class="wv-head"><h2 tabindex="-1">' + esc(l("line")) + '</h2><button type="button" class="wv-x" data-ly="x" aria-label="' + esc(l("close")) + '">' + RRG.ic("x") + '</button></div><div class="ly-all"><div class="wv-line"><b class="wv-ref">' + esc(RRG.refText("Revelation " + k)) + '</b><button type="button" class="cr-other" data-ly="other">' + RRG.ic("repeat") + "<span>" + esc(l("other")) + '</span></button></div><div class="wv-verse is-read cr-verse" tabindex="0"><span class="wv-w">' + esc(text) + '</span></div><div class="ly-set"></div></div><button type="button" class="primary wv-go" data-ly="open">' + esc(l("open")) + "</button>";
      function set(focus){ c = kept(c); var b = e.querySelector(".ly-set"), all = o.all(); b.innerHTML = seg("laps", l("laps"), LAPS.map(function(x){ return [x, String(x)]; }), c.laps) +
        '<div class="cr-bots"><div class="cr-many"><span>' + esc(T.bots[i]) + '</span><button type="button" data-ly="less" aria-label="' + esc(T.fewer[i]) + '"' + (c.n ? "" : " disabled") + ">" + RRG.ic("minus") + "</button><output>" + c.n + '</output><button type="button" data-ly="more" aria-label="' + esc(T.more[i]) + '"' + (c.n < 7 ? "" : " disabled") + ">" + RRG.ic("plus") + '</button></div><div class="tp-seg cr-level" role="group"' + (c.n ? "" : " hidden") + ">" + "emhx".split("").map(function(x){ return '<button type="button" data-ly="l' + x + '" aria-pressed="' + (c.l === x) + '"' + (c.l === x ? ' class="on"' : "") + ">" + esc(T[x][i]) + "</button>"; }).join("") + "</div></div>" +
        (all ? seg("who", l("who"), [["friends", l("friends")], ["all", l("everyone")]], c.who) : "") + '<p class="ly-note">' + esc(l(all && c.who === "all" ? "everyoneP" : "friendsP")) + "</p>"; if (focus){ var g = b.querySelector('[data-ly="' + focus + '"]'); if (g && !g.disabled) g.focus({ preventScroll: true }); } } set();
      e.addEventListener("click", function(x){ var b = x.target.closest("[data-ly]"), w = b && b.getAttribute("data-ly"), m; if (!b || b.disabled) return; o.play("tap"); if (w === "x") return f.leave(); if (w === "other"){ pick.i++; return draw(); } if (w === "less" || w === "more"){ c.n = clamp(c.n + (w === "more" ? 1 : -1), 0, 7); return set(w); } if (m = /^laps(\d)$/.exec(w)){ c.laps = +m[1]; return set(w); } if (m = /^who(\w+)$/.exec(w)){ c.who = m[1]; return set(w); } if (/^l[emhx]$/.test(w)){ c.l = w.charAt(1); return set(w); } if (w === "open") lobby(k, c); });
      f.hold(false); f.show(e, { label: l("line"), tall: "all" }); }, fail);
  }
  function lobby(k, c){
    try { sessionStorage.setItem("tp_race", JSON.stringify(note(k, c))); if (o.all() && c.who === "all") root.TPOpen.make("showdown"); else sessionStorage.setItem("rrgCreateInvite", JSON.stringify({ game: "showdown", friendUid: "", together: 1, ts: Date.now() })); } catch(e){}
    if (M) M.flag("swish"); o.play("start"); o.go(RRG.GAME_CARDS.showdown.url);
  }

  /* a friend is asked to a race from the list of friends (pals.js): the lobby with what I chose the last time, and the invite goes out as it opens */
  function call(uid){ var Rv = root.TPReview; if (!Rv || !o.race()) return fail(); Rv.load().then(function(r){ if (dead) return; var c = kept(), L = o.race().verses(r.store); o.play("start"); try { sessionStorage.setItem("tp_race", JSON.stringify(note(L[0], c))); sessionStorage.setItem("rrgCreateInvite", JSON.stringify({ game: "showdown", friendUid: uid, ts: Date.now() })); } catch(e){} o.go(RRG.GAME_CARDS.showdown.url); }, fail); }
  here = { at: AT, call: call, marked: marked, talk: talk, card: function(){ if (!f) talk(); if (f) card(); }, told: told, made: function(){ return M; }, get stage(){ return stage; }, name: function(){ return l("name"); }, waits: function(){ return !met(); }, get lobby(){ return list[0] || null; },
    walk: function(){ return V.walk(AT[0] + Math.sin(AT[2]) * 1.9, AT[1] + Math.cos(AT[2]) * 1.9, AT[2] + Math.PI); },
    end: function(){ dead = true; if (f) f.end(); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); if (!o.mute){ o.near.drop("lyle"); o.near.drop("lyleJoin"); TPMet.drop("lyle"); } if (M) M.dispose(); if (next) next.dispose(); M = next = null; here = null; } };
  if (!o.mute) TPMet.add({ id: "lyle", at: [AT[0], AT[1]], name: function(){ return l("name"); }, waits: function(){ return !met(); } }); told(o.lobbies ? o.lobbies() : []); return here;
};
})(typeof window !== "undefined" ? window : globalThis);
