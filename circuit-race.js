/* circuit-race.js · friends and bots race at the race day circuit, and seal the verse they raced
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "should we allow actual racing at the racing?", "But the racing should incorporate sealing somehow." The plan: 13pages/friends-together/world/circuit/RACE.md.
   In numbers, the same on every page: circuit-race-core.js. The road and the arches: world-circuit.js. Laps alone, the verse said at the end: circuit.js.

     TPCircuitRace.open({ V, B, land, near, host, ver, calm, play, clip, ride, net, people, may, circuit, music, lang })  → { step, told, screen, on, name, end }
        ride()   everybody's vehicles (square-ride.js)      net()  the wire (square-net.js) or null       people()  { s12: { name, avatarId, look } }       circuit  what TPCircuit.open answers
        may()    false: something else has the floor         music(scene)  "calm", "play", "last", or "" for the world's own
        told(id, at, x)  a racer's act has come              screen()  { stick, jump, bag, map } for world-screen.js, null: no race       name(id)  a bot's name, as html
   A race is a moment on the clock, not somebody's page: whoever opened it may leave, and nothing changes. Three can be on the road at once (SLOTS); each page shows the arches of its own.
   On the wire: world/t/race10 { s, v, t, c } and race11 { c }, as the rules allow it for boats; and each racer's own act "race". Without a seat in the world one races against bots.
   Off in one step: TPSquare.RACE = false in square.js. */
(function(root){
"use strict";
var W = {
  race: ["Race", "경주하기"], join: ["Join the race", "경주에 끼기"], title: ["Race and seal", "달리고 인치기"], how: ["Three laps, and the verse fades as you go.", "세 바퀴를 도는 동안 말씀이 점점 사라져요."],
  other: ["Another verse", "다른 구절"], line: ["Line up", "출발선으로"], bots: ["Bots", "봇"], fewer: ["One bot fewer", "봇 하나 빼기"], more: ["One bot more", "봇 하나 더하기"], none: ["None", "없음"], e: ["Easy", "쉬움"], m: ["Medium", "보통"], h: ["Hard", "어려움"], x: ["Mixed", "섞어서"],
  read: ["Read it together", "함께 읽어요"], ready: ["I’m ready", "준비됐어요"], waits: ["Waiting for the others", "다른 사람을 기다려요"], set: ["Everybody’s ready!", "모두 준비됐어요!"], steer: ["Steer left and right, or tap the words. The road does the rest.", "왼쪽, 오른쪽으로만 움직이거나 말씀을 누르세요. 나머지는 길이 알아서 해요."], steerK: ["Steer with A and D, or press 1, 2 or 3. The road does the rest.", "A와 D로 움직이거나 1, 2, 3을 누르세요. 나머지는 길이 알아서 해요."],
  leave: ["Leave the race", "경주에서 나가기"], lap: ["Lap {i} of {n}", "{n}바퀴 중 {i}바퀴"], lap2: ["Lap 2: some words are gone", "2바퀴: 몇 단어가 사라졌어요"], lap3: ["Last lap: first letters only", "마지막 바퀴: 첫 글자만 남았어요"], next: ["What comes next?", "다음 말씀은?"], first: ["How does it begin?", "어떻게 시작할까요?"], home: ["Now to the line!", "이제 결승선으로!"],
  won: ["First home!", "1등으로 들어왔어요!"], in: ["You’re home!", "잘 달렸어요!"], right: ["{r} of {n} arches right", "문 {n}개 중 {r}개 맞았어요"], seal: ["Seal it", "말씀 인치기"], sealP: ["Now say it from memory. That seals it.", "이제 외워서 말해 보세요. 그러면 인쳐져요."], sealed: ["Sealed", "인쳤어요"], road: ["Still racing", "아직 달리는 중"], still: ["Everybody seals it in their own time.", "저마다 자기 속도로 인치고 있어요."],
  tryIt: ["Try once more, step by step", "차근차근 다시 해 보기"], again: ["Race again", "다시 달리기"], done: ["Done", "완료"], one: ["We are one!", "우리는 하나!"], oneP: ["Everybody has sealed {v}.", "모두 함께 {v} 말씀을 인쳤어요."],
  calls: ["{name} is lining up for a race. Come along!", "{name} 님이 경주를 준비하고 있어요. 함께 달려요!"], came: ["{name} is in!", "{name} 님이 왔어요!"], full: ["The road is full just now. It’s free again in a moment.", "지금은 길이 가득 찼어요. 잠시 뒤에 다시 비어요."], late: ["That race has just set off. Open the next one!", "그 경주는 방금 출발했어요. 다음 경주를 열어 보세요!"], off: ["No connection just now, so no verse. Try again in a moment.", "지금은 연결이 끊겨 구절을 불러올 수 없어요. 잠시 뒤에 다시 해 보세요."],
  alone: ["You race against bots here. With an account that everyone can see, friends can join in.", "지금은 봇과 달려요. 모두에게 보이는 계정이면 친구도 함께할 수 있어요."], me: ["You", "나"], track: ["Where everybody is", "모두 어디쯤 있는지"], close: ["Close", "닫기"]
};
var FLAG = '<path d="M5 21V4M5 5h14v9H5M9.7 5v9M14.3 5v9M5 9.5h14"/>', CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.6"/></svg>';
var SLOTS = [1, 2, 3], NAMES = ["Ezra", "Lydia", "Silas", "Priscilla", "Apollos", "Phoebe", "Timothy", "Tabitha", "Caleb", "Ruth", "Josiah", "Miriam", "Titus", "Eunice", "Esther", "Boaz", "Gideon", "Hannah", "Joel", "Simeon"], FACES = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "magpie", "kangaroo", "wallaby"];
var BOT_SEATS = [1, 2, 3, 7, 6, 5, 4], SEAT_ORDER = [0, 4, 5, 6, 7, 3, 2, 1], SHUT = 5000 /* nobody joins in the last seconds */, LIGHTS = root.TPCountIn.LONG /* "Racers, are you ready? 3, 2, 1", count-in.js */, ZONE = 175, FLY = 1.9 /* how high a glider flies over the road: its rider's feet above the seats of the others */;
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function fill(s, p){ return s.replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] !== undefined ? p[x] : m; }); }
function both(k, p){ return W[k].map(function(s){ return fill(s, p); }); }
function t(k, p){ return both(k, p)[ko() ? 1 : 0]; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
function turnTo(a, b){ var d = b - a; return d - Math.round(d / 6.283185307) * 6.283185307; }
function mix(a, b, k){ return a + (b - a) * k; }

/* the bots of a race: who they are comes out of its number, so every page sees the same ones */
function botsOf(info){
  var K = root.TPCircuitRaceCore, r = K.dice(info.seed ^ 0x51f15e), F = FACES.slice(), N = NAMES.slice(), P = {}, o = []; [F, N].forEach(function(L){ for (var i = L.length - 1; i > 0; i--){ var j = Math.floor(r() * (i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; } });
  info.bots.split("").forEach(function(l, i){ var id = "racebot" + i, look = root.TPShellsCore ? root.TPShellsCore.botLook(P, F[i], r) : {}; P[id] = { avatarId: F[i], look: look, isBot: true }; o.push({ bot: true, isBot: true, id: id, seat: BOT_SEATS[i], level: l, name: N[i], avatarId: F[i], look: look }); }); return o;
}

root.TPCircuitRace = { W: W, open: function(o){
  var K = root.TPCircuitRaceCore, V = o.V, X_ = o.circuit, C = X_.C, N = C.N, land = o.land, near = o.near, dead = false, T = { N: N, half: C.HALF, end: N * K.LAPS, bend: function(u){ return C.bend[((Math.round(u) % N) + N) % N]; } };
  var Z = function(){ var J = o.ride && o.ride(); return J && J.R ? J.R.Z : null; }, me = function(){ return V.G.me; }, now = function(){ return RRG.serverNow(); }, Rv = function(){ return root.TPReview; };
  var R = null /* my race */, busy = false, inside = false, D0 = land.w.park.desk[0], fields = {} /* what one sees of each race: its bots */, tag = 0;

  /* ── the wire ── */
  var wire = { X: {}, at: null, seat: "", off: null };
  function net(){ var n = o.net && o.net(); return n && n.id && n.id.charAt(0) === "s" && n.on() && RRG._db ? n : null; }
  function listen(){
    var n = inside && !dead ? net() : null, seat = n ? n.id.slice(1) : ""; if (seat === wire.seat) return; if (wire.off){ wire.off(); wire.off = null; } wire.seat = seat; wire.X = {}; if (!seat) return;
    wire.at = RRG._db.ref("world/t"); var q = wire.at.orderByKey().startAt("race").endAt("race~"), cb = q.on("value", function(s){ var all = s.val() || {}, was = wire.X; wire.X = {}; Object.keys(all).forEach(function(k){ if (/^race[1-3][01]$/.test(k)) wire.X[k] = all[k]; }); void was; look(); }, function(){}); wire.off = function(){ q.off("value", cb); };
  }
  function quiet(p){ return p.then(function(){ return true; }, function(){ return false; }); }
  function stamp(){ return root.firebase.database.ServerValue.TIMESTAMP; }
  function present(s){ return !!s && (s === wire.seat || !!(o.people()["s" + s])); }
  /* race i: its line, and which seat of the world sits on which of its eight places */
  function slot(i){ var a = wire.X["race" + i + "0"] || {}, b = wire.X["race" + i + "1"] || {}, info = K.read(a.v), c = [], held = []; for (var k = 0; k < K.SEATS; k++){ var s = k < 6 ? (a.c || {})[k] : (b.c || {})[k - 6]; held.push(s != null && s !== ""); c.push(s != null && s !== "" && present(String(s)) ? String(s) : ""); } return { i: i, info: info, seats: c, held: held /* also by somebody not seen here yet */, who: a.s ? String(a.s) : "", t: +a.t || 0 }; }
  function lines(){ return SLOTS.map(slot); }
  function open_(s){ return !!s.info && now() < s.info.t - SHUT && s.seats.some(Boolean) && s.held.some(function(x){ return !x; }); }
  function place(i, k){ return wire.at.child("race" + i + (k < 6 ? "0/c/" + k : "1/c/" + (k - 6))); }
  function sit(i, seat){ var p = place(i, seat); return quiet(p.set(wire.seat)).then(function(ok){ if (ok) p.onDisconnect().remove(); return ok; }); }
  function rise(){ if (!R || R.slot == null || !R.seated || !wire.at) return; R.seated = false; var p = place(R.slot, R.me.seat); p.onDisconnect().cancel(); quiet(p.remove()); if (R.opened){ R.opened = false; var s = wire.at.child("race" + R.slot + "0/s"); s.onDisconnect().cancel(); quiet(s.set("")); } }
  function say(x){ var n = net(); if (n && R && R.slot != null) n.act("race", now(), x); }

  /* what has changed on the wire: somebody lines up, somebody joins my race, its start comes sooner */
  var called = {}; function look(){
    if (dead) return; var L = lines(); if (R && R.slot != null){ var s = L[R.slot - 1]; if (s.info && s.info.seed === R.info.seed && (R.phase === "line" || R.phase === "run" && now() < R.info.t + 9000)){ if (R.phase === "line" && s.info.t !== R.info.t) R.info.t = s.info.t; roster(s); paint(); } }
    if (!R && inside && !busy) L.forEach(function(s){ if (!open_(s) || called[s.info.seed]) return; called[s.info.seed] = 1; var p = o.people()["s" + (s.who || s.seats.filter(Boolean)[0])]; if (p) near.say(both("calls", { name: p.name }), { of: "race", rank: 2, ms: 5200 }); });
  }
  function joinable(){ if (R) return null; var L = lines().filter(open_); return L.sort(function(a, b){ return a.info.t - b.info.t; })[0] || null; }

  /* ── who is in it ── */
  function racer(x){ return Object.assign({ marks: [], a: 0, u: K.grid(x.seat).u, home: 0, right: 0, sealed: false, gone: false, ready: !!x.bot }, x); }
  function roster(s){
    var have = {}, came = []; s.seats.forEach(function(q, seat){ if (!q) return; if (q === wire.seat && seat !== R.me.seat) return; have[seat] = 1; if (q === wire.seat) return; var id = "s" + q, p = o.people()[id], old = R.all.filter(function(x){ return x.id === id; })[0]; if (old){ old.seat = seat; old.gone = false; return; } var x = racer({ id: id, seat: seat, name: p.name, avatarId: p.avatarId, look: p.look, person: true }); R.all.push(x); came.push(x); });
    have[R.me.seat] = 1; R.all.forEach(function(x){ if (x.person && !have[x.seat] && R.phase === "line") x.gone = true; }); R.all = R.all.filter(function(x){ return !(x.bot && have[x.seat]) && !(x.gone && R.phase === "line"); }); hears();
    if (came.length && R.told){ near.say(both("came", { name: came[0].name }), { of: "race", rank: 2, ms: 2600 }); o.play("join"); } R.told = true;
  }
  function hears(){ var n = o.net && o.net(); if (n && n.keep) n.keep(R ? R.all.filter(function(x){ return x.person && !x.gone; }).map(function(x){ return x.id; }) : []); }
  function who(id){ return R && R.all.filter(function(x){ return x.id === id; })[0]; }
  function told(id, at, x){ var w = who(id), m = K.told(String(x || "")); if (!w || !m || at < R.info.t - 60000) return; if (w.gone && m.what !== "gone"){ w.gone = false; w.lost = 0; paint(); } /* back on the line */ if (m.what === "ready"){ w.ready = true; early(); } else if (m.what === "gone") w.gone = true; else if (m.what === "arch"){ if (m.i < w.a && R.phase === "line") return; w.a = Math.max(w.a, m.i + 1); w.marks[m.i] = m.ok; w.sign = at; } else if (m.what === "home"){ if (!w.home) w.home = m.ms; w.right = m.right; } else if (m.what === "sealed"){ if (!w.home) w.home = at - R.info.t; w.sealed = true; } paint(); }

  /* ── bots, as everybody near the circuit sees them ── */
  function field(key, info, seats){
    var A = arches(info), F = { key: key, info: info, bots: [], end: function(){ F.over = true; F.bots.forEach(function(b){ var z = Z(); if (z) z.gone(b.pid); V.G.leave(b.pid); }); F.bots = []; } };
    botsOf(info).forEach(function(b){ if (seats[b.seat]) return; b.pid = "race" + key + "-" + b.id; b.run = K.bot(info.seed, b.seat, b.level, T, A); b.off = b.back = 0; F.bots.push(b); });
    F.bots.forEach(function(b, i){ var g = K.grid(b.seat), p = C.place(g.u, g.side), d = C.spot(g.u), q = Math.atan2(d.tx, d.tz), kind = String((b.look || {}).ride || "v-car").slice(2); b.kind = root.TPRide.KINDS[kind] ? kind : "car";
      setTimeout(function(){ if (F.over || dead) return; V.G.add(b.pid, { avatarId: b.avatarId, look: b.look, at: [p[0], p[1], q], detail: "light", name: b.name }).then(function(x){ if (!x) return; if (F.over || dead){ V.G.leave(b.pid); return; } b.here = true; seat(b); }).catch(function(){}); }, i * 60); }); return F;
  }
  function kindOf(b){ return b.kind === "glider"; }
  function seat(b){ var z = Z(); if (!z) return; var s = shown(b, now()), m = root.TPRide.start(b.kind, s.x, s.z, s.q, 0); m.v = s.v; if (kindOf(b)){ m.air = true; m.h = FLY; m.alt = s.h; } z.told(b.pid, root.TPRide.write(m, now())); var a = z.all.get(b.pid); if (a && a.on) a.on = { m: a.on.m, at: function(ms){ return shown(b, ms + 160); } }; }
  /* a spot on the road as the vehicles want it: x, z, which way, how fast */
  function pose(u, side, v, vs, fly){ var p = C.place(u, side), d = C.spot(u), q = Math.atan2(d.tx, d.tz) - (v > .4 ? Math.atan2(vs, Math.max(3, v)) : 0); return { x: p[0], z: p[1], q: q, v: Math.min(16.9, Math.hypot(v, vs)), h: fly ? land.ground(p[0], p[1]) + FLY : null }; }
  function shown(b, ms){ var f = b.run.at(ms - b.info_t), s = pose(f.u + b.back, clamp(f.side + b.off, -T.half + .8, T.half - .8), f.v, f.vs, kindOf(b)), g = b.run.at(ms - b.info_t + 120), e = pose(g.u + b.back, g.side, g.v, g.vs); s.w = turnTo(s.q, e.q) / .12; return s; }
  /* a lane full of vehicles: nobody stands in anybody. Whoever is a bot or a friend moves aside, or hangs back a little where the road is full, only to the eye; when it is home, counts as before.
     The sums, and how big everybody is: circuit-race-core.js, apart */
  function apart(F, dt){
    var n = now() - F.info.t, L = [], mine = !!(R && R.info.seed === F.info.seed), z = Z(), B = K.BODY; if (mine && R.s) L.push({ u: R.s.u, f: R.s.side, nf: R.s.side + R.s.vs * .4, nu: R.s.u + R.s.v * .8, k: B[(z && z.state || {}).kind] || B.car, me: 1 });
    if (mine) R.all.forEach(function(x){ if (!x.person || x.gone || !x.at || x.home) return; if (x.off == null) x.off = x.back = 0; L.push({ b: x, u: x.u, f: x.at.side, k: B[((z && z.all.get(x.id) || {}).ride || {}).kind] || B.car }); });
    F.bots.forEach(function(b){ var f = b.run.at(n), e = b.run.at(n + 800); L.push({ b: b, u: f.u, f: f.side, nu: e.u, nf: e.side, k: B[b.kind] || B.car, last: f.u > T.end - 25 }); }); K.apart(L, dt, T.half); if (n < 0) F.bots.forEach(function(b){ b.off = b.back = b.vo = b.vb = 0; });
  }
  /* a friend moved aside to the eye: their line on the wire stays as it is, only where it is drawn is shifted */
  function moved(x){ var z = Z(), a = z && z.all.get(x.id); if (!a || !a.on || a.on.race) return; var on = a.on, to = Object.create(on); to.race = 1; to.at = function(ms){ var s = on.at(ms); if (!x.off && !x.back || !R) return s; var d = C.spot(x.u), l = Math.hypot(d.tx, d.tz) || 1, p = C.place(x.u, 0), q = C.place(x.u, 1); return Object.assign({}, s, { x: s.x + (q[0] - p[0]) * x.off + d.tx / l * x.back, z: s.z + (q[1] - p[1]) * x.off + d.tz / l * x.back }); }; a.on = to; }
  function arches(info){ if (info.A) return info.A; var S = root.TPCircuitCore.spots(N, info.n, land.w.track.keep || [], function(s){ return Math.abs(T.bend(s)); }); return info.A = K.plan(info.seed, info.n).map(function(A){ return Object.assign(A, { u: S[A.i] + A.lap * N }); }); }

  /* ── the board: which verse, which bots ── */
  var pick = null; function kept(x){ try { if (x){ localStorage.setItem("tp_circuit_race", JSON.stringify(x)); return x; } x = JSON.parse(localStorage.getItem("tp_circuit_race") || "null") || {}; } catch(e){ x = {}; } return { n: clamp(x.n == null ? V.light ? 3 : 5 : Math.floor(+x.n) || 0, 0, 7), l: /^[emhx]$/.test(x.l) ? x.l : "m" }; }
  function verses(store){ var today = Rv().day(Date.now()), src = root.TPVerses ? TPVerses.now() : null, L = X_.core.order(store, today, Rv().portion(store, today).now, src), all = src && src.keys || [], S = all.slice().sort(function(){ return Math.random() - .5; }); if (src && src.m !== "all"){ var own = L.filter(function(k){ return all.indexOf(k) >= 0; }); L = own.concat(S.slice(0, 12)); } else L = L.concat(S.slice(0, 12)); L = L.concat(X_.core.FIRST).filter(function(k, i, a){ return K.many(k) && a.indexOf(k) === i; }); return L; }
  function desk(){
    if (busy || R || !Rv() || !root.TPFloat) return; var j = joinable(); if (j) return join(j); busy = true; X_.hold(true); o.play("tap"); var m = me(), f = TPFloat({ V: V, host: o.host, at: [D0[0], D0[1]], high: 1.7, tall: 2.2, near: 16, cam: m && m.riding ? false : undefined, calm: o.calm, play: o.play, label: t("title"), done: function(){ busy = false; X_.hold(false); } });
    Rv().load().then(function(r){ if (dead) return; if (!pick) pick = { i: 0 }; pick.store = r.store; pick.L = verses(r.store); card(f); }, function(){ f.leave(); near.say(W.off, { of: "race", rank: 1, ms: 4600 }); });
  }
  function card(f){
    var k = pick.L[pick.i % pick.L.length], tr = Rv().trOf(pick.store, k); Rv().loadText(tr).then(function(ch){ if (dead) return; var e = document.createElement("div"), text = Rv().verseText(ch, k), c = kept(); e.className = "wv-in cr-desk";
      e.innerHTML = '<div class="wv-head"><h2 tabindex="-1">' + esc(t("title")) + '</h2><button type="button" class="wv-x" data-cr="x" aria-label="' + esc(t("close")) + '">' + RRG.ic("x") + '</button></div><p class="wv-say">' + esc(t("how")) + '</p><div class="wv-line"><b class="wv-ref">' + esc(RRG.refText("Revelation " + k)) + '</b><button type="button" class="cr-other" data-cr="other">' + RRG.ic("repeat") + "<span>" + esc(t("other")) + '</span></button></div><div class="wv-verse is-read cr-verse" tabindex="0"><span class="wv-w">' + esc(text) + '</span></div><div class="cr-bots"></div><button type="button" class="primary wv-go" data-cr="line">' + esc(t("line")) + "</button>";
      function bots(){ c = kept(c); var b = e.querySelector(".cr-bots"); b.innerHTML = '<div class="cr-many"><span>' + esc(t("bots")) + '</span><button type="button" data-cr="less" aria-label="' + esc(t("fewer")) + '"' + (c.n ? "" : " disabled") + ">" + RRG.ic("minus") + "</button><output>" + c.n + '</output><button type="button" data-cr="more" aria-label="' + esc(t("more")) + '"' + (c.n < 7 ? "" : " disabled") + ">" + RRG.ic("plus") + '</button></div><div class="tp-seg cr-level" role="group"' + (c.n ? "" : " hidden") + ">" + "emhx".split("").map(function(l){ return '<button type="button" data-cr="l' + l + '" aria-pressed="' + (c.l === l) + '"' + (c.l === l ? ' class="on"' : "") + ">" + esc(t(l)) + "</button>"; }).join("") + "</div>"; } bots();
      e.addEventListener("click", function(x){ var b = x.target.closest("[data-cr]"); if (!b || b.disabled) return; var w = b.getAttribute("data-cr"); o.play("tap"); if (w === "x") return f.leave(); if (w === "other"){ pick.i++; return card(f); } if (w === "less" || w === "more"){ c.n = clamp(c.n + (w === "more" ? 1 : -1), 0, 7); bots(); var g = e.querySelector('[data-cr="' + w + '"]'); if (g) g.focus({ preventScroll: true }); return; } if (/^l[emhx]$/.test(w)){ c.l = w.charAt(1); bots(); return; } if (w === "line"){ f.leave(); start(k, tr, text, c); } });
      f.show(e, { label: t("title"), gone: function(){ busy = false; X_.hold(false); } }); }, function(){ f.leave(); near.say(W.off, { of: "race", rank: 1, ms: 4600 }); });
  }

  /* ── a race begins ── */
  function start(k, tr, text, c){
    if (R || !K.many(k)) return; var mine = me().info.avatarId, info, r, n = 0; do { var seed = 1 + Math.floor(Math.random() * 2147483000); r = K.dice(seed + 5); info = { t: now() + K.wait(K.words(text).length) + 3000, k: k, seed: seed, n: K.many(k), bots: "" }; for (var i = 0; i < c.n; i++) info.bots += c.l === "x" ? "emh".charAt(Math.floor(r() * 3)) : c.l; } while (++n < 40 && botsOf(info).some(function(b){ return b.avatarId === mine; }));
    if (!wire.seat) return begin(info, null, 0, tr, text);
    var free = lines().filter(function(s){ return !(s.info && s.seats.some(Boolean) && now() < s.info.t + 6000) && (!s.who || s.who === wire.seat || !present(s.who) || now() - s.t > 121000); })[0]; if (!free) return near.say(W.full, { of: "race", rank: 1, ms: 4200 });
    var up = {}, at = "race" + free.i + "0/"; up[at + "s"] = wire.seat; up[at + "v"] = K.write(info); up[at + "t"] = stamp(); up[at + "c/0"] = wire.seat; quiet(wire.at.update(up)).then(function(ok){ if (dead || R) return; if (!ok) return begin(info, null, 0, tr, text); wire.at.child(at + "s").onDisconnect().set(""); wire.at.child(at + "c/0").onDisconnect().remove(); begin(info, free.i, 0, tr, text, true); });
  }
  function join(s){
    if (R || busy) return; busy = true; o.play("tap"); var taken = {}, bots = {}; botsOf(s.info).forEach(function(b, i){ bots[b.seat] = i + 1; }); s.held.forEach(function(q, k){ if (q) taken[k] = 1; }); var L = SEAT_ORDER.filter(function(k){ return !taken[k]; }).sort(function(a, b){ return (bots[a] ? 100 - bots[a] : 0) - (bots[b] ? 100 - bots[b] : 0); });
    Rv().load().then(function(r){ var tr = Rv().trOf(r.store, s.info.k); return Rv().loadText(tr).then(function(ch){ return [tr, Rv().verseText(ch, s.info.k)]; }); }).then(function(v){
      var go = function(i){ if (dead || i >= Math.min(4, L.length) || now() > s.info.t - SHUT + 800){ busy = false; near.say(W.late, { of: "race", rank: 1, ms: 4200 }); return; } sit(s.i, L[i]).then(function(ok){ if (!ok) return go(i + 1); busy = false; begin(s.info, s.i, L[i], v[0], v[1], false); }); }; go(0);
    }, function(){ busy = false; near.say(W.off, { of: "race", rank: 1, ms: 4600 }); });
  }
  async function begin(info, i, seat, tr, text, opened){
    var m = me(), z = Z(), g = K.grid(seat); if (!z || !m) return; near.drop("racego"); near.drop("racejoin"); on_ = ""; X_.quiet(true); var who_ = { id: m.id, seat: seat, name: t("me"), avatarId: m.info.avatarId, look: m.info.look, me: true, ready: false };
    R = { info: info, slot: i, seated: i != null, opened: !!opened, phase: "line", tr: tr, text: text, parts: K.cut(text, info.n), A: arches(info), me: racer(who_), all: [], a: 0, said: [], since: performance.now(), fade: 1 }; R.all = [R.me].concat(botsOf(info).map(racer)); if (i != null) roster(slot(i)); else hears(); o.play("start"); show(); curtain(true); scene("calm");
    await new Promise(function(ok){ setTimeout(ok, o.calm && o.calm() ? 0 : 240); }); if (!R || dead) return; var mine = R, p = C.place(g.u, g.side), d = C.spot(g.u), q = Math.atan2(d.tx, d.tz);
    try { await mount(z, m, p, q); } catch(e){ console.warn("race", e); } if (R !== mine || dead) return; R.s = K.start(seat); R.clock = info.t; z.drive = drive; R.hint = hinted() ? "" : touch() ? "steer" : "steerK"; cam(true); curtain(false); paint();  if (o.sound) o.sound(); fieldsNow();  if (!wire.seat && i == null && !quietly()) near.say(W.alone, { of: "race", rank: 2, ms: 5600 });
  }
  function touch(){ return !!(root.matchMedia && matchMedia("(any-pointer: coarse)").matches); }
  function hinted(){ var n = 0; try { n = +localStorage.getItem("tp_race_how") || 0; localStorage.setItem("tp_race_how", n + 1); } catch(e){} return n > 2; }
  function quietly(){ var n = 0; try { n = +localStorage.getItem("tp_race_alone") || 0; localStorage.setItem("tp_race_alone", n + 1); } catch(e){} return n > 0; }
  /* onto the grid: whoever rides goes there as they are; whoever is on foot gets their own vehicle there and is on it */
  async function mount(z, m, p, q){
    if (z.state && z.state.kind !== "feet" && m.riding){ z.enter(p[0], p[1], q); return; } if (m.act) m.stop(); z.enter(p[0], p[1], q); m.way = root.TPWay.stands(p[0], p[1], q, now()); m.vx = m.vz = 0; await z.put(p[0], p[1], q); m.x = p[0] + Math.cos(q) * 1.2; m.z = p[1] - Math.sin(q) * 1.2; m.way = root.TPWay.stands(m.x, m.z, q, now()); if (m.set) m.set();
    for (var i = 0; i < 40 && !(z.state && m.riding); i++){ if (!z.busy && !z.state) await z.on(); await new Promise(function(ok){ setTimeout(ok, 50); }); if (dead || !R) return; }
  }

  /* ── my own drive ── instead of the vehicle's own ways (ride-core.js): in a race all move by the same numbers, told by the server's clock, so a slow phone loses nothing */
  function drive(st, I, dt){
    if (!R || !R.s) return; var s = R.s, n = now(), g = st.kind === "glider"; if (n < R.info.t){ R.clock = R.info.t; s.v = s.vs = 0; } else { var left = Math.min(150, (n - R.clock) / 1000), turn = Math.abs(I.turn || 0) > .12 ? I.turn : 0; R.clock = n; R.gap = left > .9; /* the phone was asleep: it drove on by itself */ if (turn) R.aim = null; while (left > 0){ var h = Math.min(left, .05); K.rail(s, R.gap && left > .9 ? 0 : R.aim != null ? K.to(s, R.aim) : turn, h, T); left -= h; if (R.phase === "line") set("run"); arch(); } R.gap = false; }
    var u = s.u, x = pose(u, s.side, s.v, s.vs, g), w = dt > 0 ? turnTo(st.q, x.q) / dt : 0; st.w += (clamp(w, -3, 3) - st.w) * Math.min(1, dt * 10); if (n < R.info.t) st.w = 0; st.a = dt > 0 ? st.a + ((x.v - st.v) / dt - st.a) * Math.min(1, dt * 6) : st.a; st.x = x.x; st.z = x.z; st.q = x.q; st.v = x.v; st.mean = st.w; st.turn = clamp(-st.w / 1.6, -1, 1); st.sl = st.kx = st.kz = 0; st.said.length = 0; st.gy = land.ground(x.x, x.z); st.slope = 0; st.ground = "road"; st.wait = 0; st.near = 99; st.earn = st.gy; st.hx = null; st.t += dt;
    if (g){ st.air = true; st.alt = x.h; st.h = FLY; st.aim = st.goal = x.h; st.vy = 0; st.fl = 9; st.down = false; st.free = true; st.sp = Math.max(5, x.v); st.gam = 0; }
  }
  function arch(){
    var s = R.s; R.me.u = s.u; while (R.a < R.A.length && s.u >= R.A[R.a].u) through(R.A[R.a]); if (!R.me.home && s.u >= T.end){ R.me.home = Math.round(s.t * 1000); home(); }
    var l = clamp(Math.floor(s.u / N), 0, K.LAPS - 1); if (l !== R.lap && R.phase === "run"){ var was = R.lap; R.lap = l; if (was !== undefined){ R.said = []; near.say(W["lap" + (l + 1)], { of: "race", rank: 1, ms: 3000 }); o.play("milestone"); if (l === K.LAPS - 1) scene("last"); } paint(); }
  }
  function through(A){
    var s = R.s, x = K.lane(s.side, A.lanes, T.half), ok = x === A.right; if (ok || !R.gap) K.push(s, ok); /* nobody is slowed down for an arch they couldn't see */ R.me.marks[R.a] = ok; if (ok) R.me.right++; R.said.push({ w: R.parts[A.i], ok: ok }); C.passed(R.a % 2, x, true); R.a++; R.me.a = R.a; R.aim = null; say("a" + (R.a - 1) + "." + (ok ? 1 : 0)); R.up = R.a + 1; var m = me();
    if (ok){ R.run = (R.run || 0) + 1; o.play("correct", { step: Math.min(4, (R.run - 1) % 5) }); C.cheer(m.x, (m.y || 0) + 1.5, m.z, .34); } else { R.run = 0; if (!R.gap) o.play("wrong"); } paint();
  }
  function rise_(){ if (R.up == null || R.up >= R.A.length || C.arches[R.up % 2].now !== null) return; var A = R.A[R.up]; if (A.u - R.s.u > N * .9) return; C.arch(R.up % 2, { s: A.u, words: signs(R.up), right: A.right }); R.up = null; }
  function signs(i){ return (R.signs = R.signs || {})[i] || (R.signs[i] = K.signs(R.parts, R.A[i], R.info.seed)); }

  /* ── its moments ── */
  function set(ph){ if (!R || R.phase === ph) return; R.phase = ph; if (ph === "run"){ R.lap = 0; C.clear(); C.arch(0, { s: R.A[0].u, words: signs(0), right: R.A[0].right }); C.arch(1, { s: R.A[1].u, words: signs(1), right: R.A[1].right }); o.play("go"); o.clip("cheer", .3); scene("play"); if (R.seated) setTimeout(rise, 9000); } paint(); }
  /* everybody who is there has read it: it need not wait */
  function strangers(){ var a = wire.X["race" + R.slot + "0"] || {}, b = wire.X["race" + R.slot + "1"] || {}, n = 0; [a.c, b.c].forEach(function(c){ Object.keys(c || {}).forEach(function(k){ var s = String(c[k]); if (s && s !== wire.seat && !who("s" + s)) n++; }); }); return n; } // somebody has just taken a place and isn't known here yet
  function early(){ if (!R || R.phase !== "line") return; var L = R.all.filter(function(x){ return !x.bot && !x.gone; }); if (!L.every(function(x){ return x.ready; }) || R.info.t - now() < 5200) return; if (R.slot != null && (!R.opened || strangers())) return; R.info.t = now() + 4600; if (R.slot != null){ var up = {}, at = "race" + R.slot + "0/"; up[at + "s"] = wire.seat; up[at + "v"] = K.write(R.info); up[at + "t"] = stamp(); quiet(wire.at.update(up)); } paint(); }
  function ready(){ if (!R || R.me.ready) return; R.me.ready = true; say("r"); early(); paint(); }
  function home(){
    var m = R.me; R.homeAt = performance.now(); C.clear(); say("f" + m.home.toString(36) + "." + m.right); var first = !R.all.some(function(x){ return x !== m && !x.gone && (x.home && x.home < m.home || x.bot && x.run && x.run.home < m.home); }); R.first = first; set("home"); scene("calm"); o.clip("cheer", first ? .6 : .45); o.play(first ? "win" : "finish"); var g = C.spot(4); C.cheer(g.x, land.ground(g.x, g.z) + 4.4, g.z, first ? 1.35 : 1);
    if (root.TPShells){ var P = R.all.filter(function(x){ return x.person && !x.gone; }), F = RRG.friendInfo || {}, uid = function(x){ return Object.keys(RRG.friends || {}).filter(function(u){ return ((F[u] || {}).name || (RRG.friends[u] || {}).name) === x.name; })[0]; }; TPShells.round({ key: "circuit-" + R.info.seed.toString(36), pct: Math.round(100 * m.right / R.A.length), words: m.right, verses: [R.info.k], people: P.map(function(x){ return uid(x) || "w-" + x.name; }), friends: P.map(uid).filter(Boolean) }); }
  }
  function seal(again){
    if (!R || R.sealing) return; R.sealing = true; paint(); var mine = R; X_.say({ k: R.info.k, tr: R.tr, again: !!again }, { right: function(){ if (R !== mine) return; R.me.sealed = true; say("s"); C.cheer(me().x, (me().y || 0) + 2, me().z, 1); }, over: function(){ if (R !== mine) return; R.sealing = false; R.missed = !R.me.sealed; paint(); } });
  }
  function all(){ var L = R.all.filter(function(x){ return !x.gone; }); return L.every(function(x){ return x.sealed; }); }
  function one(){ R.one = performance.now(); o.clip("fanfare", .5); setTimeout(function(){ if (!dead) o.clip("cheer", .6); }, 350); var n = 0, mine = R, t0 = setInterval(function(){ if (dead || R !== mine || ++n > 5) return clearInterval(t0); var p = C.place(T.end + 30 + n * 5, n % 2 ? 4 : -4); C.cheer(p[0], land.ground(p[0], p[1]) + 3, p[1], 1.2); }, 900); R.all.forEach(function(x){ var id = x.bot ? x.pid : x.id; if (V.G.has(id)) V.G.do(id, "cheer", now() + 200); }); paint(); }
  function leave(){
    if (!R) return; var r = R; unveil(); say("x"); rise(); R = null; var z = Z(); if (z && z.drive === drive){ z.drive = null; var st = z.state; if (st){ st.said.length = 0; st.pull = 0; if (st.kind === "glider"){ st.down = true; st.fl = 9; } } } cam(false); C.clear(); hears(); X_.quiet(false); if (r.phase === "line" || r.phase === "run") o.play("leave"); scene(""); curtain(false); paint(); fieldsNow(); near.say("", { of: "race" });
  }
  function scene(k){ if (o.music) o.music(k); }

  /* ── the camera ── before the start it looks along the faces on the grid, then it swings behind; at the end it comes round to the front */
  var hold = null, was = "", kind = "", since = 1, cs = 0, back = 0; function cam(on){ var L = V.look; if (on){ if (L.view === view) return; hold = L.view; L.view = view; kind = was = ""; since = 1; cs = R.s ? R.s.side : 0; back = 0; } else if (L.view === view){ L.view = me() && me().riding ? hold : null; hold = null; } }
  function still(){ return !!(o.calm && o.calm()); }
  function which(){ var n = now() - R.info.t; return R.one && !R.oneOver ? "one" : R.phase === "line" && n < -LIGHTS - 700 ? "grid" : R.phase === "line" || R.phase === "run" ? "chase" : "home"; }
  var SHOTS = {
    grid: function(tall, far){ if (tall) far = 2; var k = still() ? 0 : Math.sin((performance.now() - R.since) / 5200); return look_(6.2 * far, k * 4.2, 1.55 + .5 * far, -6, k * (tall ? 3.6 : .8), tall ? .1 : .75); },
    /* behind and above, along the road and not along the vehicle: the road ahead and its arches stay in sight, and it never swings */
    chase: function(tall){ var s = R.s, g = flies() ? 1 : 0, low = short(), d = (tall ? 9.4 : low ? 7.2 : 6.6) + g * 1.5 + back, k = tall ? .7 : .45, l = look_(s.u - d, cs * .9, (tall ? 5.2 : 3.4) + g * 1.1, s.u + 8, cs * .7, 0), p = C.place(s.u, s.side); l.at = [mix(l.at[0], p[0], k), land.ground(p[0], p[1]) + (tall ? .9 : low ? 2.0 : 1.35) + g * (low ? 1 : .8), mix(l.at[2], p[1], k)]; return l; },
    home: function(tall, far){ var h = (performance.now() - R.homeAt) / 1000, s = R.s, g = flies() ? 1 : 0, c = tall && R.cardUp ? 1 : 0; return look_(s.u + (7.4 - Math.min(1.6, h * .3) + g * 1.4) * (c ? 1.7 : far), s.side + Math.sin(h * .10 + .5) * 3.4, 2.0 + c * .8, s.u, s.side, (tall ? .3 : 1.0) + g * .8 - c * 1.7); },
    one: function(){ var j = Math.min(1, (performance.now() - R.one) / 6000); return look_(T.end + (V.cam.aspect < 1 ? 70 : 60) - 5 * j, 5.5 - 5 * j, 2.8 + 1.7 * j, T.end + 41, 0, V.cam.aspect < 1 ? 2.2 : 1.6); }
  };
  /* from behind somebody to before them the eye goes round them, never over their head */
  function swing(b, a, e){ var p = C.place(R.s.u, R.s.side), pol = function(q){ var x = q[0] - p[0], z = q[2] - p[1]; return [Math.atan2(x, z), Math.hypot(x, z)]; }, s = pol(b.eye), t = pol(a.eye), d = t[0] - s[0]; d -= Math.round(d / 6.283185307) * 6.283185307; var q1 = C.place(R.s.u, R.s.side + 1), nx = q1[0] - p[0], nz = q1[1] - p[1], lat = function(g){ return Math.sin(g) * nx + Math.cos(g) * nz; }; if (Math.abs(d) > 2.2 && (lat(s[0] + d / 2) > 0) === (R.s.side > 0)) d -= (d > 0 ? 1 : -1) * 6.283185307; /* on the side with more road */ var g = s[0] + d * e, r = mix(s[1], t[1], e) + 1.2 * Math.sin(3.14159265 * e), h = mix(b.eye[1], a.eye[1], e), k = Math.min(1, e * 2.2), l = [p[0], a.at[1], p[1]], m = b.at.map(function(x, i){ return mix(x, l[i], k); }), c = Math.max(0, e * 2 - 1); var o_ = lat(g) * r, to_ = clamp(o_, -T.half - R.s.side, T.half - R.s.side) - o_; /* over the road, never into the grandstand */ return { eye: [p[0] + Math.sin(g) * r + nx * to_, h, p[1] + Math.cos(g) * r + nz * to_], at: m.map(function(x, i){ return mix(x, a.at[i], c); }) }; }
  function flies(){ var z = Z(); return !!(z && z.state && z.state.kind === "glider"); }
  function look_(u, side, h, u1, s1, h1){ var a = C.place(u, side), b = C.place(u1, s1); return { eye: [a[0], land.ground(a[0], a[1]) + h, a[1]], at: [b[0], land.ground(b[0], b[1]) + h1, b[1]] }; }
  /* the card takes the right half (at the end on every wide screen, on a phone held sideways always), so the eye looks a little to the right and those it looks at stand in the left half */
  function short(){ var h = o.host; return h.clientHeight <= 520 && h.clientWidth > h.clientHeight; }
  function beside(s, k){ var h = o.host; if (!(k === "grid" && short() || k === "home" && R.cardUp && !R.sealing && h.clientWidth > h.clientHeight)) return s; var a = .3, x = s.at[0] - s.eye[0], z = s.at[2] - s.eye[2]; return { eye: s.eye, at: [s.eye[0] + x * Math.cos(a) - z * Math.sin(a), s.at[1], s.eye[2] + x * Math.sin(a) + z * Math.cos(a)] }; }
  function view(C_, p, dt, k){
    if (!R || !R.s || k && k.shot) return hold && hold !== view ? hold(C_, p, dt, k) : null; var tall = V.cam.aspect < 1, far = tall ? 1.5 : 1, w = which(), key = w + (w === "home" && R.cardUp && !R.sealing ? "+" : ""); cs += (R.s.side - cs) * (1 - Math.exp(-dt * 3.4)); back += ((R.phase === "run" ? R.s.kt > 0 ? R.s.k > 1 ? 1.1 : -.7 : 0 : 0) - back) * (1 - Math.exp(-dt * 2.2));
    if (key !== kind){ was = kind; kind = key; since = was && !still() ? 0 : 1; } since = Math.min(1, since + dt / (w === "chase" ? 1.3 : 1.1)); function of(q){ var c = q.replace("+", ""), up = R.cardUp, s; if (c === "home") R.cardUp = q !== c; s = beside(SHOTS[c](tall, far), c); R.cardUp = up; return s; }
    var a = of(kind); if (!(since >= 1 || !was || !R.homeAt && was.indexOf("home") === 0)){ var b = of(was), e = since * since * (3 - 2 * since), round = kind.indexOf("home") === 0 && was === "chase" ? swing(b, a, e) : null; a = round || { eye: a.eye.map(function(x, i){ return mix(b.eye[i], x, e); }), at: a.at.map(function(x, i){ return mix(b.at[i], x, e); }) }; } eye = a.eye; return a;
  }
  /* whoever drives between the eye and me, or right before the eye, would fill the picture and hide the next arch: they turn see-through until there is room again.. Each piece of theirs is mixed with what
     is behind it at the moment it is drawn (blending with a constant): no material has to be made anew, nothing has to be sorted, and it costs a weak device nothing */
  var veiled = {}, eye = null, seen = new WeakMap(); function see(root_, k){ if (!root_) return; var e = seen.get(root_); if (!e){ if (k >= 1) return; seen.set(root_, e = { k: 1, t: 0, L: [], done: new WeakSet() }); } var was = e.k; e.k = k; if (k >= 1){ if (was < 1) e.L.forEach(function(x){ x[0].renderOrder = x[1]; }); return; }
    if (performance.now() - e.t > 400){ e.t = performance.now(); root_.traverse(function(m){ if (!m.isMesh || e.done.has(m)) return; e.done.add(m); e.L.push([m, m.renderOrder]); var a = m.onBeforeRender, b = m.onAfterRender, old = null; m.renderOrder += 40;
      m.onBeforeRender = function(r, S, c, g, q){ a.apply(this, arguments); if (e.k >= 1 || !q || q.blending !== 1 || q.transparent || r.getRenderTarget() && r.getRenderTarget().depthTexture && !r.getRenderTarget().samples) return; old = [q.blending, q.blendSrc, q.blendDst, q.blendAlpha]; q.blending = 5; q.blendSrc = 213; q.blendDst = 214; q.blendAlpha = e.k; };
      m.onAfterRender = function(r, S, c, g, q){ b.apply(this, arguments); if (old){ q.blending = old[0]; q.blendSrc = old[1]; q.blendDst = old[2]; q.blendAlpha = old[3]; old = null; } }; }); }
    if (was >= 1) e.L.forEach(function(x){ x[0].renderOrder = x[1] + 40; }); }
  function unveil(){ Object.keys(veiled).forEach(function(id){ var p = V.G.people && V.G.people.get(id), z = Z(), a = z && z.all.get(id), w = p && p.w && p.w.root; if (w){ see(w, 1); w.visible = true; } if (a && a.ride) see(a.ride.root, 1); }); veiled = {}; }
  function veil(dt){
    var L = {}, m = me(), z = Z(), c = eye; if (R && R.s && c && (kind === "chase" || kind.indexOf("home") === 0)) R.all.forEach(function(x){ var id = x.pid || x.id, p = !x.me && V.G.place(id); if (!p) return; var dx = m.x - c[0], dz = m.z - c[2], l = Math.hypot(dx, dz) || 1, f = ((p.x - c[0]) * dx + (p.z - c[2]) * dz) / l, a = Math.abs((p.x - c[0]) * dz - (p.z - c[2]) * dx) / l, fly = ((z && z.all.get(id) || {}).ride || {}).kind === "glider", r = veiled[id] < 1 ? .4 : 0, tall = V.cam.aspect < 1;
      if (f > -3 - (fly ? 1.6 : 0) && f < (fly ? l - .6 : Math.min(l - 1.2, tall ? 7.6 : 5.3)) + r && a < (fly ? 2.1 : 1.6) + r) L[id] = f < 2.6 || fly ? 0 : .2; else if (f > -2 && f < Math.min(l - .6, tall ? 7.6 : 5.3) + r && a < Math.max(1.6, f * V.cam.aspect * .52) + 1 + r) L[id] = f < 2.6 || fly && f < 4 ? 0 : .45; });
    Object.keys(Object.assign({}, veiled, L)).forEach(function(id){ var to = L[id] == null ? 1 : L[id], k = veiled[id] == null ? 1 : veiled[id]; k = to < k ? Math.max(to, k - dt * 3.2) : Math.min(to, k + dt * 2.4); var p = V.G.people && V.G.people.get(id), a = z && z.all.get(id), w = p && p.w && p.w.root, v = a && a.ride && a.ride.root; if (!p && !a || k >= 1){ delete veiled[id]; k = 1; } else veiled[id] = k; see(w, k); see(v, k); if (w) w.visible = k > .04; if (v && k <= .04) v.visible = false; });
  }

  /* ── the screen ── */
  var el = document.createElement("div"); el.className = "cr"; el.hidden = true; el.innerHTML = '<div class="cr-curtain" aria-hidden="true"></div><div class="rc cr-top" hidden><div class="rc-top"><b class="rc-ref"></b><span class="rc-n"></span><span class="rc-t" aria-hidden="true"></span><button type="button" class="rc-x" data-cr="leave"></button></div><p class="rc-so" aria-live="polite"></p><div class="rc-next"></div><div class="cr-track" role="img"><i></i></div></div><div class="cr-lights" aria-live="assertive" hidden><i></i><i></i><i></i><b></b></div><section class="cr-card" hidden></section><p class="cr-one" role="status" hidden></p>'; o.host.appendChild(el);
  var q = function(s){ return el.querySelector(s); }; q(".rc-x").innerHTML = RRG.ic("x");
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-cr]"); if (!b || b.disabled) return; var k = b.getAttribute("data-cr"); if (/^p\d$/.test(k)) return aim(+k.charAt(1)); o.play("tap"); if (k === "ready") ready(); if (k === "leave" || k === "done") leave(); if (k === "seal") seal(false); if (k === "retry") seal(true); if (k === "again"){ leave(); if (pick) pick.i++; setTimeout(desk, 250); } });
  function aim(i){ if (!R || R.phase !== "run" || R.a >= R.A.length) return; var A = R.A[R.a]; if (i < A.lanes){ R.aim = K.middle(i, A.lanes, T.half); el.querySelectorAll(".rc-next [data-cr]").forEach(function(b, j){ b.classList.toggle("is-aim", j === i); }); } }
  function key(e){ if (!R || R.phase !== "run" || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; var m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code); if (m){ e.preventDefault(); aim(m[1] - 1); } } addEventListener("keydown", key);
  function show(){ el.hidden = !R; o.host.classList.toggle("cr-on", !!R); }
  function curtain(on){ q(".cr-curtain").classList.toggle("on", !!on); if (R) el.hidden = false; }
  function put(e, h){ if (e._h !== h){ e._h = h; e.innerHTML = h; return true; } return false; }
  function face(x, more){ return '<span class="cr-face' + (x.me ? " is-me" : "") + (more || "") + '">' + avatarHTML(x) + (x.ready && R.phase === "line" || x.sealed ? '<em class="' + (x.sealed ? "is-sealed" : "") + '">' + CHECK + "</em>" : "") + "</span>"; }
  function named(x){ return x.me ? esc(t("me")) : x.bot ? esc(x.name) + '<span class="tp-bot" role="img" aria-label="' + esc(RRG.t("sd.botSign")) + '"></span>' : esc(x.name); }
  function paint(){
    show(); if (!R){ put(q(".cr-card"), ""); q(".cr-card").hidden = q(".cr-top").hidden = q(".cr-lights").hidden = q(".cr-one").hidden = true; return; } var ph = R.phase, top = q(".cr-top"), card_ = q(".cr-card"), n = now() - R.info.t, L = R.all.filter(function(x){ return !x.gone; });
    q(".rc-x").setAttribute("aria-label", t("leave")); top.hidden = ph !== "run"; card_.hidden = !(ph === "line" && n < -LIGHTS - 600 || (ph === "home" || ph === "after") && R.cardUp && !R.sealing && !(R.one && performance.now() - R.one < 5200)); card_.className = "cr-card is-" + ph;
    if (ph === "line") put(card_, '<div class="cr-head"><h2>' + esc(t("read")) + '</h2><b class="cr-count" aria-hidden="true"></b></div><p class="cr-text"><b>' + esc(RRG.refText("Revelation " + R.info.k)) + "</b> " + esc(R.text) + "</p>" + (R.hint ? '<p class="cr-sub cr-how">' + esc(t(R.hint)) + "</p>" : "") + '<div class="cr-faces">' + L.map(function(x){ return face(x); }).join("") + '</div><div class="wv-two"><button type="button" data-cr="leave">' + esc(t("leave")) + '</button>' + (R.me.ready ? '<p class="cr-set">' + CHECK + "<span>" + esc(t(L.every(function(x){ return x.bot || x.ready; }) ? "set" : "waits")) + "</span></p>" : '<button type="button" class="primary" data-cr="ready">' + esc(t("ready")) + "</button>") + "</div>");
    if (ph === "run"){
      q(".rc-ref").textContent = RRG.refText("Revelation " + R.info.k); q(".rc-n").textContent = t("lap", { i: (R.lap || 0) + 1, n: K.LAPS }); var S = R.said.slice(-3); put(q(".rc-so"), S.length ? (R.said.length > 3 ? "… " : "") + S.map(function(s, i){ return i === S.length - 1 ? '<mark class="' + (s.ok ? "" : "is-no") + '">' + esc(s.w) + "</mark>" : esc(s.w); }).join(" ") : "<span>" + esc(t(R.a % R.info.n ? "next" : "first")) + "</span>");
      put(q(".rc-next"), R.a >= R.A.length ? "<i>" + esc(t("home")) + "</i>" : signs(R.a).map(function(w, i){ return '<button type="button" data-cr="p' + i + '" style="--rc:' + o.lanes[i] + '"><span>' + esc(w) + "</span></button>"; }).join("")); }
    if (ph === "home" || ph === "after"){ var O = K.order(L), sealed = R.me.sealed; put(card_, '<div class="cr-head"><h2>' + esc(R.one ? t("one") : R.first ? t("won") : t("in")) + "</h2><b>" + esc(root.TPCircuitCore.time(R.me.home)) + '</b></div><p class="cr-sub">' + esc(sealed ? R.one ? t("oneP", { v: RRG.refText("Revelation " + R.info.k) }) : t("still") : t("right", { r: R.me.right, n: R.A.length })) + '</p><ol class="cr-order">' + O.map(function(x, i){ return '<li class="' + (x.me ? "is-me" : "") + (x.home ? "" : " is-out") + '"><i>' + (x.home ? i + 1 : "") + "</i>" + face(x) + '<span class="cr-name">' + named(x) + "</span><small>" + esc(x.sealed ? t("sealed") : x.home ? "" : t("road")) + "</small></li>"; }).join("") + "</ol>" + (sealed ? "" : '<p class="cr-sub">' + esc(t("sealP")) + "</p>") + '<div class="wv-two">' + (sealed ? '<button type="button" data-cr="done">' + esc(t("done")) + '</button><button type="button" class="primary" data-cr="again">' + esc(t("again")) + "</button>" : '<button type="button" data-cr="done">' + esc(t("done")) + '</button><button type="button" class="primary" data-cr="' + (R.missed ? "retry" : "seal") + '">' + esc(t(R.missed ? "tryIt" : "seal")) + "</button>") + "</div>"); }
    var ones = q(".cr-one"), up = !!R.one && performance.now() - R.one < 5200; if (up) put(ones, "<b>" + esc(t("one")) + "</b><span>" + esc(t("oneP", { v: RRG.refText("Revelation " + R.info.k) })) + "</span>"); ones.hidden = !up;
  }
  /* what moves all the time, without the rest being drawn anew: the clock, the small faces along the track */
  var count = root.TPCountIn.open({ host: o.host, play: o.play, calm: o.calm, left: function(){ return R && R.s && (R.phase === "line" || R.phase === "run") ? R.info.t - now() : null; }, ref: function(){ return R ? RRG.refText("Revelation " + R.info.k) : ""; } });
  var beat = 0, shownT = ""; function ticks(){
    var n = now() - R.info.t, s = Math.ceil(-n / 1000); if (R.phase === "line"){ var c = q(".cr-count"); if (c){ var x = String(Math.max(0, s)); if (c.textContent !== x) c.textContent = x; } }     if (R.phase === "run"){ var tm = root.TPCircuitCore.time(R.s.t * 1000).replace(/\.\d$/, ""); if (tm !== shownT) q(".rc-t").textContent = shownT = tm; var tr = q(".cr-track"); tr.setAttribute("aria-label", t("track")); R.all.forEach(function(x){ if (!x.dot){ x.dot = document.createElement("span"); x.dot.className = "cr-dot" + (x.me ? " is-me" : ""); x.dot.innerHTML = avatarHTML(x); tr.appendChild(x.dot); } x.dot.hidden = x.gone; var f = clamp((R.s.u + (x.u - R.s.u) * 4) / T.end, 0, 1); /* who is ahead and who behind is drawn four times as far apart, or all faces would lie on one another */ if (x.me) f = clamp(x.u / T.end, 0, 1); if (Math.abs(f - (x.f_ || -1)) > .002){ x.f_ = f; x.dot.style.left = (f * 100).toFixed(1) + "%"; x.dot.style.zIndex = x.me ? 99 : Math.round(f * 90); } }); }
  }

  /* ── every picture ── */
  var slow = 0, on_ = ""; function fieldsNow(){ // which races one sees the bots of: my own, else those on the road or lining up
    var want = {}; if (R) want["m"] = [R.info, R.all]; else if (inside && !V.light) lines().forEach(function(s){ var n = s.info ? now() - s.info.t : 0; if (s.info && n < 1000 * 135 && (s.seats.some(Boolean) || fields["w" + s.i] && n > -2000)) want["w" + s.i] = [s.info, s.seats]; });
    Object.keys(fields).forEach(function(k){ var w = want[k]; if (!w || w[0].seed !== fields[k].info.seed){ fields[k].end(); delete fields[k]; } });
    Object.keys(want).forEach(function(k){ if (fields[k] || want[k][0].bots === "") return; var taken = {}; if (k === "m") R.all.forEach(function(x){ if (!x.bot) taken[x.seat] = 1; }); else want[k][1].forEach(function(s, i){ if (s) taken[i] = 1; }); var F = fields[k] = field(k + ++tag, want[k][0], taken); F.bots.forEach(function(b){ Object.defineProperty(b, "info_t", { get: function(){ return F.info.t; } }); if (R && k === "m"){ var x = R.all.filter(function(y){ return y.id === b.id; })[0]; if (x){ x.run = b.run; x.pid = b.pid; } } }); });
    if (R && fields.m) fields.m.bots.slice().forEach(function(b){ if (!R.all.some(function(x){ return x.id === b.id; })){ var z = Z(); if (z) z.gone(b.pid); V.G.leave(b.pid); fields.m.bots.splice(fields.m.bots.indexOf(b), 1); } });
  }
  function follow(dt){
    var n = now() - R.info.t; R.all.forEach(function(x){
      if (x.bot && x.run){ var f = x.run.at(n); x.u = f.u; if (!x.home && n >= x.run.home){ x.home = x.run.home; x.right = x.run.right; x.new = true; } if (!x.sealed && n >= x.run.sealed){ x.sealed = true; x.new = true; } if (x.new){ x.new = false; paint(); } }
      else if (x.person){ if (!o.people()[x.id]){ if (!x.lost) x.lost = performance.now(); if (!x.gone && performance.now() - x.lost > 9000){ x.gone = true; paint(); } return; } x.lost = 0; var p = V.G.place(x.id); if (!p) return; moved(x); var a = X_.R.at(p.x, p.z), base = x.a ? R.A[x.a - 1].u - 8 : -40, u = a.s + Math.ceil((base - a.s) / N) * N; if (x.off){ a = Object.assign({}, a, { side: a.side - x.off, s: a.s - (x.back || 0) }); } u = a.s + Math.ceil((base - a.s) / N) * N; x.at = a; if (a.off < 12 && u - base < N * .8) x.u = x.home ? Math.max(T.end, u) : Math.min(u, T.end + 60); }
    });
    if (R.phase === "run" && n > 4000 && !R.overs) R.overs = {}; if (R.overs && R.phase === "run") R.all.forEach(function(x){ if (x.me || x.gone) return; var d = R.me.u > x.u + 1.5 ? 1 : R.me.u < x.u - 1.5 ? -1 : 0; if (d && R.overs[x.id] === -d && d > 0) o.play("racePass"); if (d) R.overs[x.id] = d; });
    if (R.phase === "home"){ var h = performance.now() - R.homeAt; if (!R.cardUp && h > 3400){ R.cardUp = true; paint(); } if (!R.one && R.cardUp && !R.sealing && R.me.sealed && all()) one(); if (R.one && !R.oneOver && performance.now() - R.one > 5200){ R.oneOver = true; paint(); } }
    /* somebody opened it and has gone, or nobody of them came: the start stands all the same */ if (R.phase === "line" && R.s && !Z()) leave();
  }
  function offer(){
    var j = joinable(), k = R || busy ? "" : j ? "join" + j.i : "race"; if (k === on_) return; on_ = k; near.drop("racego"); near.drop("racejoin"); if (!k) return;
    if (j) near.add({ id: "racejoin", at: null, far: function(){ return inside ? 0 : 99; }, r: 1, icon: FLAG, word: W.join, can: function(){ return inside && !busy && !R && o.may() && !!joinable(); }, go: function(){ var s = joinable(); if (s) join(s); } });
    else near.add({ id: "racego", at: [D0[0], D0[1]], far: function(){ var m = me(); return m ? Math.hypot(m.x - D0[0], m.z - D0[1]) : 99; }, r: 7.5, icon: FLAG, word: W.race, can: function(){ return !busy && !R && !X_.busy && !X_.run && o.may(); }, go: desk });
  }
  function step(dt){
    if (dead) return; var m = me(); if (!m) return; inside = Math.hypot(m.x - land.w.mid[0], m.z - land.w.mid[1]) < ZONE;
    if ((slow -= dt) <= 0){ slow = .4; listen(); if (R && R.slot != null && R.s){ look(); early(); } /* somebody's name and face may come later than their place on the grid */ fieldsNow(); offer(); if (R && R.slot != null && !net() && R.phase === "line" && !R.solo){ R.solo = true; } }
    for (var k in fields) apart(fields[k], dt); if (count.step() === "ready") paint(); if (!R) return; if (R.s && !me().riding && R.phase !== "line" && !R.sealing && performance.now() - R.since > 8000 && !(Z() || {}).state) return leave();
    if (R.phase === "run" && R.s) rise_(); follow(dt); veil(dt); if (R && (beat -= dt) <= 0){ beat = .08; ticks(); }
  }
  var langs = function(){ [".cr-card", ".rc-so", ".rc-next", ".cr-one"].forEach(function(s){ q(s)._h = null; }); if (R && Rv()) paint(); on_ = ""; }; document.addEventListener("tp-lang-change", langs);
  return { step: step, told: told, desk: desk, leave: leave, ready: ready, seal: seal, el: el, wire: wire, lines: lines, fields: fields, start: start, core: K, T: T, get R(){ return R; }, get on(){ return !!R; }, get busy(){ return busy; },
    screen: function(){ return !R ? null : R.phase === "run" ? { stick: false, jump: true, bag: true, map: true } : { stick: true, jump: true, bag: true, map: true }; },
    veils: function(){ return veiled; }, veiled: function(id){ return veiled[id] < .6; },
    name: function(id){ if (R && (R.phase === "run" || which() === "chase" || which() === "one")) return ""; /* on the road the faces are enough: only people wear their names */ for (var k in fields){ var b = fields[k].bots.filter(function(x){ return x.pid === id; })[0]; if (b) return named(b); } return ""; },
    end: function(){ if (R) leave(); dead = true; count.end(); if (wire.off) wire.off(); Object.keys(fields).forEach(function(k){ fields[k].end(); }); near.drop("racego"); near.drop("racejoin"); removeEventListener("keydown", key); document.removeEventListener("tp-lang-change", langs); el.remove(); o.host.classList.remove("cr-on"); } };
} };
})(typeof window !== "undefined" ? window : globalThis);
