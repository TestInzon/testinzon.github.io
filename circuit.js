/* circuit.js · race day: one drives a verse round the circuit, and at every arch one has to know which of its words come next
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026, on "Should I build the race day circuit next?" (one's own best lap, driving through a verse's words in the right order): thumbs up. The plan, and what the study behind
   it says: 13pages/friends-together/world/circuit/PLAN.md. In numbers: circuit-core.js. How it looks: world-circuit.js.

     TPCircuit.open({ V, B, land, near, host, ver, calm, play, clip, ride, net, night })  → a promise of { C, step, desk, end, told }
        ride()  everybody's vehicles (square-ride.js) or null      net()  the wire      clip(name, gain)  a recorded sound
   Free lap   over the line, once round, over the line: one's own time. A light runs one's best lap ahead. Nobody else's times are shown anywhere.
   With a verse   at the red board before the line one reads a verse and takes it along. At each arch two pieces of that same verse stand beside each other (three, once a lap with it was clean):
              only one comes next. Right: a push. Wrong: the engine drops for a moment, the right piece lights up, and the verse goes on. Nothing ever stops the car, nothing is taken away.
   After it   "Say it from memory": the whole verse, typed or spoken. Only that counts for Your verses (a new one is learned, a due one reviewed); arches never do.
   The first clean lap or the first verse said here in a day pays what the quest of every place pays (TPQuest.pays). On foot it works too. */
(function(root){
"use strict";
var W = {
  gantry: ["RACE DAY", "경주하는 날"], mine: ["My laps", "나의 기록"], best: ["Best lap", "가장 빠른 한 바퀴"], bestV: ["With a verse", "말씀과 함께"], bestOld: ["Verse, before the boosts", "말씀과 함께 (예전)"], home_: ["You’re home!", "잘 달렸어요!"], laps: ["Verses driven clean", "틀리지 않고 달린 구절"], none: ["Your first lap goes here", "첫 기록이 여기에 남아요"],
  desk: ["Drive a verse", "말씀과 달리기"], desk2: ["Which words come next?", "다음 말씀은 무엇일까요?"], take: ["Drive a verse", "말씀과 달리기"], go: ["Drive this verse", "이 구절로 달리기"], other: ["Another", "다른 구절"], with: ["{n} is driving this one. Go together!", "{n}님이 이 구절로 달리고 있어요. 함께 달려 보세요!"],
  how: ["Read it once. On the road, take the arch with the words that come next.", "한 번 읽어 보세요. 길에서는 다음에 올 말씀이 적힌 문으로 지나가세요."], how3: ["You know it well: three arches this time.", "잘 알고 있어요. 이번에는 문이 세 개예요."],
  line: ["Cross the line and it begins", "출발선을 지나면 시작해요"], next: ["What comes next?", "다음 말씀은?"], first: ["How does it begin?", "어떻게 시작할까요?"], part: ["part {i} of {n}", "{n}부분 중 {i}"], twice: ["And again from the start!", "처음부터 한 번 더!"], home: ["Now to the line!", "이제 결승선으로!"],
  clean: ["Every word in its place!", "말씀이 모두 제자리에!"], right: ["{r} of {n} right.", "{n}개 중 {r}개 맞았어요."], almost: ["Nearly all of it!", "거의 다예요!"], lap: ["Your lap", "이번 바퀴"], newBest: ["Your best lap!", "나의 최고 기록!"], bestIs: ["best {t}", "최고 {t}"], again: ["Once more", "한 번 더"], say: ["Say it from memory", "외워서 말하기"], stop: ["Put the verse back", "구절 내려놓기"],
  lost: ["Off the road. Cross the line to start again.", "길을 벗어났어요. 출발선부터 다시 달려 보세요."], air: ["Laps count on the road, not in the air.", "바퀴는 땅에서 달릴 때만 세요."],
  learn: ["Do you know it by heart?", "이제 외울 수 있나요?"], know: ["Do you still know it?", "아직 기억하나요?"], learned: ["It’s in you now!", "이제 마음에 새겼어요!"], rightAll: ["You know it!", "기억하고 있어요!"], nearly: ["Nearly all of it!", "거의 다 맞았어요!"], miss: ["Not today", "오늘은 아쉬워요"], missP: ["Read it once more, or drive it again.", "한 번 더 읽거나 다시 달려 보세요."], ok: ["Done", "완료"],
  flag: ["Wave the flag", "깃발 흔들기"], hint: ["Cross the chequered line for a lap, or take a verse along at the red board.", "체크무늬 선을 지나 한 바퀴 달리거나, 빨간 게시판에서 구절을 골라 보세요."], off: ["No connection just now, so no new verse. A free lap still works.", "지금은 연결이 끊겨 새 구절을 불러올 수 없어요. 그냥 달리는 것은 할 수 있어요."]
};
var ROAD = '<path d="M5 21V4M5 5h13l-2.5 4L18 13H5"/>', FLAG = '<path d="M6 21V4M6 5c4-2 7 2 12 0v8c-5 2-8-2-12 0M10 4.6v7.8M14 5.6v7.8M6 9c4-2 7 2 12 0"/>';
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function fill(s, p){ return s.replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] !== undefined ? p[x] : m; }); }
function both(k, p){ return W[k].map(function(s){ return fill(s, p); }); }
function t(k, p){ return both(k, p)[ko() ? 1 : 0]; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

root.TPCircuit = { W: W, open: async function(o){
  var C0 = root.TPCircuitCore, M = await import("./world-circuit.js" + (o.ver || "")), V = o.V, land = o.land, dead = false, time = C0.time, HIGH = 2.6 /* higher over the road than this one is flying */;
  var KEY = function(){ var u = typeof RRG !== "undefined" && RRG.user; return "tp_circuit_" + (u && !u.isAnonymous ? u.uid : "guest"); }, rec = {}, way = {}, owner = null;
  var C = await M.circuit3d({ B: o.B, V: V, land: land, calm: o.calm, clock: function(){ return RRG.serverNow(); }, words: { gantry: function(){ return t("gantry"); }, desk: function(){ return [t("desk"), t("desk2")]; },
    board: function(){ var n = Object.keys(rec.k || {}).length, L = [[t("mine"), null, true]]; if (rec.b) L.push([t("best"), time(rec.b)]); if (rec.w) L.push([t("bestV"), time(rec.w)]); if (rec.v) L.push([t(rec.w || o.fast ? "bestOld" : "bestV"), time(rec.v)]); if (n) L.push([t("laps"), String(n)]); if (L.length === 1) L.push([t("none"), ""]); return L; } } }); if (!C || dead) return null;
  var N = C.N, R = C0.round(C.L, C.HALF), me = function(){ return V.G.me; }, Z = function(){ var J = o.ride && o.ride(); return J && J.R ? J.R.Z : null; }, R_ = function(){ return root.TPReview; };

  /* ── one's own record ── on the device, and for whoever is signed in at users/<uid>/stats/circuit: the better time, the more laps, whichever device they were driven on */
  function kept(k){ try { return JSON.parse(localStorage.getItem(k) || "null") || {}; } catch(e){ return {}; } }
  function keep(k, x){ try { localStorage.setItem(k, JSON.stringify(x)); } catch(e){} }
  function whose(){ var k = KEY(); if (k === owner) return; var was = owner; owner = k; rec = C0.lay(kept(k), {}); way = kept(k + "_way"); if (was === "tp_circuit_guest" && k !== was){ rec = C0.lay(rec, kept(was)); keep(k, rec); } C.write(); if (k === "tp_circuit_guest" || !RRG._db) return;
    var uid = RRG.user.uid; (root.TPFresh ? TPFresh.check(RRG._db, uid) : Promise.resolve(0)).then(function(){ if (owner === k){ rec = C0.lay(kept(k), {}); way = kept(k + "_way"); } return RRG._db.ref("users/" + uid + "/stats/circuit").once("value"); }) /* asked first: laps from before the fresh start (fresh.js) are no longer on the device then, and can't go back into the account */.then(function(s){ if (dead || owner !== k) return; var far = s.val() || {}, sum = C0.lay(rec, far); if (JSON.stringify(sum) !== JSON.stringify(C0.lay(far, {}))) send(); rec = sum; keep(k, rec); C.write(); }).catch(function(){}); }
  function send(){ var k = owner; keep(k, rec); C.write(); if (k === "tp_circuit_guest" || !RRG._db) return; var mine = rec; RRG._db.ref("users/" + RRG.user.uid + "/stats/circuit").transaction(function(cur){ return C0.lay(cur, mine); }).catch(function(){}); }

  /* ── the strip at the top ── the verse so far, and what the next arch asks, in the arches' own colours and order. Words over a road are small on a phone; here they are large */
  var el = document.createElement("div"); el.className = "rc"; el.hidden = true; el.setAttribute("data-fades", "new"); el.innerHTML = '<div class="rc-top"><b class="rc-ref"></b><span class="rc-n"></span><span class="rc-t" aria-hidden="true"></span><button type="button" class="rc-x" data-rc="stop"></button></div><p class="rc-so" aria-live="polite"></p><div class="rc-next"></div><div class="rc-end" hidden></div>'; o.host.appendChild(el);
  var q = function(s){ return el.querySelector(s); }, shownT = ""; q(".rc-x").innerHTML = RRG.ic("x");
  function show(on){ if (el.hidden === !on) return; el.hidden = !on; o.host.classList.toggle("rc-on", !!on); }
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-rc]"); if (!b) return; var k = b.getAttribute("data-rc"); o.play("tap"); if (k === "stop") put(null); if (k === "again") again(); if (k === "say") say(); });

  /* ── the verse one drives ── */
  var run = null /* { k, tr, legs, leg, parts, lanes, arches, spots, i, right, all, from } */, lap = null /* the running lap: { t0, path, verse } */, last = null, ended = 0, lastU = 0, busy = false, inside = false, wait = 0, clockT = 0, warned = 0, still = false /* a race has the road (circuit-race.js) */;
  function set(k, tr, text){ var lanes = (rec.k || {})[k] ? 3 : 2; run = { k: k, tr: tr, text: text, legs: C0.legs(text), leg: 0, lanes: lanes, right: 0, all: 0, live: false }; leg(); C.clear(); paint(); }
  function leg(){ var P = C0.pieces(run.legs[run.leg]), T = C0.twice(P); run.parts = T.parts; run.once = T.once; run.arches = C0.arches(P, run.lanes); if (T.parts.length > P.length) run.arches = run.arches.concat(C0.arches(P, run.lanes)); run.spots = C0.spots(N, run.parts.length, land.w.track.keep || [], function(s){ return Math.abs(C.bend[((Math.round(s) % N) + N) % N]); }); run.i = 0; run.said = []; }
  /* where there is racing (circuit-race.js) a verse is driven on the race's own road rules, alone: pushes, slides, ramps, and the answers under one's thumb. x: what that lap needs */
  function lone(k, tr, text){ var lanes = (rec.k || {})[k] ? 3 : 2, legs = C0.legs(text).map(function(l){ var P = C0.pieces(l), T = C0.twice(P), A = C0.arches(P, lanes); if (T.parts.length > P.length) A = A.concat(C0.arches(P, lanes)); return { parts: T.parts, arches: A, spots: C0.spots(N, T.parts.length, land.w.track.keep || [], function(s){ return Math.abs(C.bend[((Math.round(s) % N) + N) % N]); }) }; });
    return { k: k, tr: tr, text: text, legs: legs, ghost: legs.length === 1 && way.w && way.w.length > 8 ? way.w.slice() : null, again: function(){ return lone(k, tr, text); }, home: function(x){ var r = driven({ k: k, right: x.right, all: x.all, ms: x.ms, path: x.path, one: legs.length === 1, key: "w", wrong: x.all - x.right }); return { clean: r.clean, title: t(x.right === x.all ? "clean" : r.clean ? "almost" : "home_"), note: r.best ? t("newBest") : legs.length === 1 && rec.w && rec.w < Math.round(x.ms) ? t("bestIs", { t: time(rec.w) }) : "", pay: r.pay }; } }; }
  /* a verse driven to its end: the record, the noticeboard, the day's pay. key: "v" without pushes, "w" with them: two tables, because the two aren't the same race */
  function driven(e){ var clean = C0.clean(e.right, e.all), best = false; if (e.one && (!rec[e.key] || e.ms < rec[e.key])){ best = !!rec[e.key]; rec[e.key] = Math.round(e.ms); way[e.key] = e.path; keep(owner + "_way", way); } if (clean){ rec.k = rec.k || {}; rec.k[e.k] = Math.min(99, (rec.k[e.k] || 0) + 1); } send();
    document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "drive" } })); /* the noticeboard (jobs.js) */ if (!e.wrong) document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "lap" } })); return { clean: clean, best: best, pay: clean && root.TPQuest ? TPQuest.pays("circuit") : null }; }
  function put(x){ run = x; last = null; ended = 0; C.clear(); if (!x){ lap = null; R.stop(); C.ghost(null); } paint(); }
  function again(){ var r = run || last; if (!r) return; last = null; ended = 0; set(r.k, r.tr, r.text); }
  function up(i){ if (run && run.live && i < run.arches.length) C.arch(i % 2, { s: run.spots[i], words: run.arches[i].words, right: run.arches[i].right }); }

  function paint(){
    var e = q(".rc-end"), nx = q(".rc-next"), so = q(".rc-so"); q(".rc-x").setAttribute("aria-label", t("stop")); e.hidden = !last; nx.hidden = !run || !run.live || !!last; if (!run && !last && !lap && !ended){ show(false); return; } show(true); el.classList.toggle("is-free", !run && !last); el.classList.toggle("is-end", !!last); q(".rc-x").hidden = !run && !last;
    if (last){ q(".rc-ref").textContent = RRG.refText("Revelation " + last.k); q(".rc-n").textContent = ""; tick(last.ms); so.innerHTML = "<strong>" + esc(last.right === last.all ? t("clean") : t("right", { r: last.right, n: last.all }) + (last.clean ? " " + t("almost") : "")) + "</strong>" + (last.best ? " <em>" + esc(t("newBest")) + "</em>" : ""); e.innerHTML = (last.pay || "") + '<div class="rc-two"><button type="button" data-rc="again">' + esc(t("again")) + '</button><button type="button" class="primary" data-rc="say">' + esc(t("say")) + "</button></div>"; return; }
    if (!run){ q(".rc-ref").textContent = lap ? t("lap") : ended ? time(ended.ms) : ""; q(".rc-n").textContent = ended && !lap ? "" : rec.b ? t("bestIs", { t: time(rec.b) }) : ""; so.innerHTML = ended && ended.best ? "<em>" + esc(t("newBest")) + "</em>" : ""; if (!lap && ended) q(".rc-t").textContent = shownT = ""; return; }
    q(".rc-ref").textContent = RRG.refText("Revelation " + run.k) + (run.legs.length > 1 ? " · " + t("part", { i: run.leg + 1, n: run.legs.length }) : ""); q(".rc-n").textContent = run.live ? Math.min(run.i + 1, run.parts.length) + " / " + run.parts.length : "";
    if (!run.live){ so.innerHTML = "<span>" + esc(t("line")) + "</span>"; q(".rc-t").textContent = shownT = ""; return; }
    var S = run.said.slice(-3), fresh = run.i === run.once && run.i < run.parts.length; so.innerHTML = fresh ? '<mark class="' + (S[S.length - 1].ok ? "" : "is-no") + '">' + esc(S[S.length - 1].w) + "</mark> <span>" + esc(t("twice")) + "</span>" : S.length ? (run.said.length > 3 ? "… " : "") + S.map(function(s, i){ return i === S.length - 1 ? '<mark class="' + (s.ok ? "" : "is-no") + '">' + esc(s.w) + "</mark>" : esc(s.w); }).join(" ") : "<span>" + esc(t("first")) + "</span>";
    if (run.i >= run.arches.length) nx.innerHTML = "<i>" + esc(t("home")) + "</i>"; else nx.innerHTML = run.arches[run.i].words.map(function(w, i){ return '<b style="--rc:' + M.LANES[i] + '"><span>' + esc(w) + "</span></b>"; }).join("");
  }
  function tick(ms){ var s = time(ms); if (s !== shownT){ shownT = s; q(".rc-t").textContent = s; } }

  /* ── over the line ── */
  function begin(at){ lap = { t0: at, path: [], v: !!run, wrong: 0 }; if (run && !run.live){ run.live = true; last = null; } else if (run){ last = null; } ended = 0; if (run){ C.clear(); up(0); up(1); } o.play("go"); near.did("circuit"); paint(); }
  var near = o.near;
  function finish(ms){
    var L = lap, m = me(), g = C.spot(0), best = false; lap = null; if (!L) return;
    if (run && run.live){ if (run.leg < run.legs.length - 1){ run.leg++; leg(); o.play("correct", { step: 4 }); return; }
      var r_ = driven({ k: run.k, right: run.right, all: run.all, ms: ms, path: L.path, one: run.legs.length === 1, key: "v", wrong: L.wrong }), clean = r_.clean; best = r_.best;
      last = { k: run.k, tr: run.tr, text: run.text, right: run.right, all: run.all, clean: clean, ms: ms, best: best, pay: "" }; run = null; C.clear(); if (r_.pay) r_.pay.then(function(h){ if (h && last){ last.pay = h; paint(); } }); o.clip("cheer", clean ? .5 : .3); o.play(clean ? "goalDone" : "correct", { step: 4 }); C.cheer(g.x, C.land.ground(g.x, g.z) + 4.6, g.z, clean ? 1.25 : .8);
    } else { document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "lap" } })); best = !rec.b || ms < rec.b; var was = rec.b; ended = { ms: ms, best: best && !!was, at: Date.now() }; if (best){ rec.b = Math.round(ms); way.b = L.path; keep(owner + "_way", way); send(); o.play("goalDone"); if (was) C.cheer(g.x, C.land.ground(g.x, g.z) + 4.6, g.z, 1); o.clip("cheer", was ? .45 : .28); } else o.play("correct", { step: 2 }); }
    paint(); void m;
  }
  function through(p){
    var a = run.arches[run.i], x = Math.abs(p.side) > C.HALF + .5 ? -1 : C0.lane(p.side, a.words.length, C.HALF), ok = x === a.right, z = Z(); run.all++; if (ok) run.right++; if (run.i === run.once) run.said = []; run.said.push({ w: run.parts[run.i], ok: ok }); C.passed(run.i % 2, x); if (lap && !ok) lap.wrong++;
    if (ok){ o.play("correct", { step: Math.min(4, run.i % 5) }); if (z && z.nudge) z.nudge(1.16); var m = me(); if (m) C.cheer(m.x, (m.y || 0) + 1.6, m.z, .42); } else { o.play("wrong"); if (z && z.nudge) z.nudge(.42); }
    run.i++; run.wait = run.i + 1; paint();
  }

  /* ── every picture ── */
  function step(dt){
    if (dead) return; C.step(dt); if (still) return; var m = me(); if (!m) return; var d = Math.hypot(m.x - land.w.mid[0], m.z - land.w.mid[1]); inside = d < 175; if (!inside){ if (lap || run || last || ended){ put(null); ended = 0; show(false); } return; }
    whoseNow(dt); var now = performance.now(), h = (m.y == null ? 0 : m.y - land.ground(m.x, m.z)), p = R.step(m.x, m.z, now);
    if (h > HIGH && R.on){ R.stop(); if (lap){ stopped("air"); } } else if (p.lost){ if (lap) stopped("lost"); }
    if (p.start && h <= HIGH){ var v = Math.max(1, Math.hypot(m.x - (step.x || m.x), m.z - (step.z || m.z)) / Math.max(.001, dt)), at = now - p.s / v * 1000; if (p.lap && lap) finish(at - lap.t0); else if (lap) lap = null; if (!busy && !(last && !run && R.stopNow)) begin(at); lastU = 0; }
    step.x = m.x; step.z = m.z;
    if (lap && R.on){ var u = p.u, T = now - lap.t0; if (run && run.live && run.i < run.arches.length && u >= run.spots[run.i] && lastU < run.spots[run.i] + 6) through(p); if (run && run.wait && C.arches[run.wait % 2].now === null){ up(run.wait); run.wait = 0; } lastU = u; if (!last) tick(T); clockT += dt; if (clockT > .25){ clockT = 0; if (lap.path.length < 1600) lap.path.push(Math.round(u * 10), Math.round(p.side * 10)); }
      var G = way[lap.v ? "v" : "b"] || way.b; if (G && G.length > 8 && !last){ var f = T / 250 - 1, j = Math.floor(f); if (j < 0) C.ghost(null); else if (j * 2 + 3 < G.length){ var a = f - j; C.ghost([(G[j * 2] + (G[j * 2 + 2] - G[j * 2]) * a) / 10, (G[j * 2 + 1] + (G[j * 2 + 3] - G[j * 2 + 1]) * a) / 10]); } else C.ghost(null); } } else C.ghost(null);
    if (ended && !lap && Date.now() - ended.at > 7000){ ended = 0; paint(); } if (ended && lap && !run && Date.now() - ended.at > 3500){ ended = 0; paint(); }
    if ((wait -= dt) > 0) return; wait = .3; if (d < 150 && !run && !lap && !last && !busy) near.say(W.hint, { hint: "circuit", rank: 3 });
  }
  function stopped(why){ lap = null; C.ghost(null); if (run && run.live){ var r = run; set(r.k, r.tr, r.text); } if (performance.now() - warned > 9000){ warned = performance.now(); near.say(W[why], { of: "circuit", rank: 2, ms: 4200 }); } paint(); }
  var ownT = 0; function whoseNow(dt){ if ((ownT -= dt) > 0) return; ownT = 2; if (typeof RRG !== "undefined" && RRG.ready) whose(); }

  /* ── the red board before the line ── one reads the verse whole, and takes it along. Also from the saddle: nobody has to get off */
  var pick = null, friend = null;
  function talk(label, at, high){ if (!root.TPFloat) return null; var m = me(); return TPFloat({ V: V, host: o.host, at: at, high: high, tall: 2.2, near: 16, cam: m && m.riding ? false : undefined, calm: o.calm, play: o.play, label: label, quiet: true, done: function(){ busy = false; hold(false); } }); }
  function hold(on){ var z = Z(); if (z && z.halt) z.halt(on); }
  function desk(){
    if (busy || !R_()) return; busy = true; near.drop("race"); shown = false; var G = land.w.park.desk[0], f = talk(t("desk"), [G[0], G[1]], 1.7), store = null; if (!f){ busy = false; return; } hold(true); o.play("tap");
    R_().load().then(function(r){ if (dead) return; store = r.store; var today = R_().day(Date.now()), src = root.TPVerses ? TPVerses.now() : null, L = C0.order(store, today, R_().portion(store, today).now, src); if (friend && Date.now() - friend.t < 240000){ L = [friend.k].concat(L.filter(function(k){ return k !== friend.k; })); } else friend = null; if (!L.length) L = C0.FIRST.slice(); pick = { L: L, i: 0, store: store }; card(f); }, function(){ near.say(W.off, { of: "circuit", rank: 1, ms: 5200 }); f.leave(); busy = false; hold(false); });
  }
  function card(f){
    var k = pick.L[pick.i % pick.L.length], tr = R_().trOf(pick.store, k); R_().loadText(tr).then(function(ch){ if (dead) return; var e = document.createElement("div"), text = R_().verseText(ch, k), three = !!(rec.k || {})[k]; e.className = "wv-in rc-desk";
      e.innerHTML = '<div class="wv-head"><h2 tabindex="-1">' + esc(RRG.refText("Revelation " + k)) + '</h2><button type="button" class="wv-x" data-rd="x" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + "</button></div>" + (friend && friend.k === k ? '<p class="wv-say rc-with">' + esc(t("with", { n: friend.n })) + "</p>" : "") + '<div class="wv-verse is-read" tabindex="0"><span class="wv-w">' + esc(text) + '</span></div><p class="wv-say">' + esc(t(three ? "how3" : "how")) + '</p><div class="wv-two"><button type="button" data-rd="other">' + esc(t("other")) + '</button><button type="button" class="primary" data-rd="go">' + esc(t("go")) + "</button></div>";
      e.addEventListener("click", function(x){ var b = x.target.closest("[data-rd]"); if (!b) return; var w = b.getAttribute("data-rd"); o.play("tap"); if (w === "x") return f.leave(); if (w === "other"){ pick.i++; return card(f); } f.leave(); var fast_ = api_ && api_.fast && api_.fast(); if (fast_ && fast_.start && !fast_.on) fast_.start(lone(k, tr, text)); else set(k, tr, text); var n = o.net && o.net(); if (n && n.act) n.act("lap", RRG.serverNow(), k); });
      f.show(e, { label: t("desk"), gone: function(){ busy = false; hold(false); } }); }, function(){ near.say(W.off, { of: "circuit", rank: 1, ms: 5200 }); f.leave(); busy = false; hold(false); });
  }
  /* somebody close by has taken a verse along: it lies on top at the board, so that two can drive the same one side by side */
  function told(name, k){ if (/^\d{1,2}:\d{1,2}$/.test(k || "") && inside) friend = { n: name, k: k, t: Date.now() }; }

  /* ── and now without arches ── */
  /* x { k, tr, again }: the verse of a race (circuit-race.js), again: once more step by step; and h { right(), over() } */
  function say(x, h){
    var L = x || last, told_ = false; if (!L || busy || !root.TPWorld || !TPWorld.recite) return; busy = true; lap = null; R.stop(); C.ghost(null); hold(true); var f = talk(t("know"), function(){ var m = me(); return [m.x, m.z]; }, 1.2), res = null, how = null, ok = false, store, own_;
    R_().load().then(function(r){ store = r.store; own_ = r.owner; var today = R_().day(Date.now()), k = L.k, had = !!store.r[k] && !(x && x.again), due = had && R_().portion(store, today).now.indexOf(k) >= 0; last = null; if (!x) paint();
      return TPWorld.recite({ keys: [k], hide: had ? 100 : undefined, know: had || undefined, learn: had ? undefined : true, tries: had ? false : undefined, f: f || undefined, tr: L.tr, title: function(at){ return t(at === "done" ? how === "near" ? "nearly" : had ? "rightAll" : "learned" : at === "miss" ? "miss" : had ? "know" : "learn"); }, after: function(){ return t("missP"); }, go: function(){ return t("ok"); },
        judged: had ? function(j){ if (res) return; how = !j ? false : j.ok ? true : j.look ? "near" : false; res = {}; if (due) res = R_().said(store, own_, k, how, how === true ? j.tr : R_().trOf(store, k), !!j && (how === true || R_().tried(j.grade))); } : undefined,
        right: function(tr){ ok = true; if (h && (!had || how !== false)) h.right(); if (!had && root.TPVerses) TPVerses.learnt([k], tr); o.play("goalDone"); return !had || how === true ? TPQuest.pays("circuit") : ""; },
        done: function(){ busy = false; hold(false); if (x) end(); else paint(); } }); }).then(function(r){ if (r === false && !TPWorld.shown()){ free(f); end(); } }, function(){ free(f); end(); }); void ok; function end(){ if (x && h && !told_){ told_ = true; h.over(); } }
  }
  function free(f){ busy = false; hold(false); if (f) f.leave(); }

  /* ── the button ── */
  var D0 = land.w.park.desk[0], S0 = land.w.stand.flag, shown = false, off = function(e){ var m = me(); return m ? Math.hypot(m.x - e[0], m.z - e[1]) : 99; };
  function offer(){ near.add({ id: "race", at: [D0[0], D0[1]], far: function(){ return off(D0); }, r: 7.5, in: false, icon: ROAD, word: W.take, can: function(){ return !still && !busy && !run && !(o.wet && o.wet()); }, go: desk }); }
  offer(); if (S0) near.add({ id: "raceflag", at: [S0[0], S0[1]], r: S0[3] + .6, icon: FLAG, word: W.flag, can: function(){ var m = me(); return !busy && m && !m.riding; }, go: function(){ var m = me(), n = o.net && o.net(); if (V.G.act) V.G.act("me", "cheer"); if (n && n.act) n.act("cheer", RRG.serverNow()); C.cheer(m.x, (m.y || land.ground(m.x, m.z)) + 1.9, m.z, .8); o.clip("cheer", .35); } });
  var langs = function(){ C.write(); paint(); }; document.addEventListener("tp-lang-change", langs); whoseNow(9);
  var api_ = { fast: null, lone: lone, C: C, R: R, step: function(dt){ step(dt); if (!busy && !shown){ shown = true; offer(); } }, desk: desk, set: set, told: told, get run(){ return run; }, get lap(){ return lap; }, get last(){ return last; }, get rec(){ return rec; }, get busy(){ return busy; }, core: C0, hold: hold, quiet: function(on){ if (still === !!on) return; still = !!on; if (still){ put(null); ended = 0; show(false); near.say("", { of: "circuit" }); near.did("circuit"); } }, get racing(){ return !!(run && run.live); }, say: say, el: el, ready: true,
    end: function(){ dead = true; near.drop("race"); near.drop("raceflag"); document.removeEventListener("tp-lang-change", langs); el.remove(); o.host.classList.remove("rc-on"); C.end(); } }; return api_;
} };
})(typeof window !== "undefined" ? window : globalThis);
