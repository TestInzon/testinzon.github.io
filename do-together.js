/* do-together.js · one thing to do with a friend, offered in one card, and then one step at a time
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "what are the multiplayer tasks aside from the race", "it should be easier to figure out what are the multiplayer tasks", "even if spoon feed?", "and when they finish one multiplayer
   game they can be notified of a new one? Good because this isn't a game for people who play skyrim necessarily and have a lot of time to explore and find these multiplayer tasks".

     const D = TPDo({ V, X, host, near, lead, lang, play, go, pals, free, see, two, energy, jobs, lyle, fishing, away })        square.js makes it after my friends (pals.js); S.DO = false there and there is none of it
     D.step(dt)   D.start(thing, uid)   I begin it and ask them      D.join(thing, uid)   they asked me and I'm in      D.stop()   D.part()   "Do together" for the list of friends      D.run   what is under way      D.end()

   · A friend is here: one card, one thing. "Let's go" asks the friend with a card of their own (door.js) and leads me there. "Something else" opens the list.
   · Then one line at the top of the picture says the one next thing to do. What counts is what really happens in the world: nothing here pays or decides anything, each thing keeps its own rules, shells and limits.
   · When it is done, and its celebration is over, the same card brings the next thing: one not done today, a short one after a long one. "That's it for now" and it is quiet for the rest of the visit.
   · Never in a race, a talk, a verse, a boat or under water. Nothing is saved but, on this device, what was done today. Over the wire goes the one note that asks (game "world", its code says which thing).
   Checked by tests/check-v2-do.js and tests/do-together.mjs. */
(function(root){
"use strict";
/* min: minutes for two, from the offer to the last step, as two pages on our computer took them at a walk (tests/do-together.mjs, "time"); pays: shells for each, 0: none of its own */
var THINGS = {
  mill: { min: 2, pays: 8, long: false, near: 1.1 }, fire: { min: 1, pays: 0, long: false, near: 4 }, fish: { min: 6, pays: 0, long: true, near: .8 }, race: { min: 4, pays: 0, long: true }
};
var W = {
  title: ["Do together", "함께하기"], here: ["{name} is here!", "{name}님이 있어요!"], next: ["What a team! One more?", "잘했어요! 하나 더 할까요?"],
  go: ["Let’s go", "좋아요, 가요!"], other: ["Something else", "다른 것 보기"], enough: ["That’s it for now", "오늘은 여기까지"], close: ["Not now", "나중에"], stop: ["Stop", "그만하기"], min: ["About {n} min", "약 {n}분"], pays: ["{n} shells each", "조가비 {n}개씩"],
  waits: ["Waiting for {name}", "{name}님을 기다리고 있어요"], left: ["{name} isn’t around any more.", "{name}님이 지금은 여기 없어요."], quiet: ["You’ll find more under Friends.", "친구 버튼에서 언제든 다시 볼 수 있어요."], done: ["Done today", "오늘 했어요"],
  mill: ["Start the mill together?", "함께 물레방아를 돌릴까요?"], millN: ["Start the mill", "물레방아 돌리기"],
  mill1: ["Follow the light to the mill", "빛을 따라 물레방아로 가요"], mill2: ["Press the blue button at the gate", "수문에서 파란 버튼을 눌러요"], mill3: ["Press when the ring closes", "동그라미가 닫힐 때 눌러요"], mill4: ["Look, it’s running!", "와, 물레방아가 돌아가요!"], mill5: ["Complete the verse", "말씀을 완성해요"],
  fire: ["Warm up by the campfire together?", "함께 모닥불을 쬘까요?"], fireN: ["Rest by the fire", "모닥불 쬐기"], fireS: ["more shells all day", "조가비 더 받기"], fireG: ["1 extra shell each time, for a day", "하루 동안 조가비 1개씩 더"],
  fire1: ["Follow the light to the campfire", "빛을 따라 모닥불로 가요"], fire2: ["Press Rest by the fire", "모닥불 쬐기를 눌러요"], fire3: ["Rest a moment", "잠시 쉬어요"],
  fish: ["Catch fish for the big order together?", "함께 생선 대량 주문을 채울까요?"], fishN: ["The big fish order", "생선 대량 주문"], fishG: ["{n} shells to share", "조가비 {n}개를 함께 나눠요"], fishM: ["{n} of {t} so far, and on tomorrow", "{t}마리 중 {n}마리, 내일도 이어서"], fishS: ["{n} of {t} fish", "{t}마리 중 {n}마리"],
  fish1: ["Follow the light to the water", "빛을 따라 물가로 가요"], fish0: ["Step onto the jetty", "선착장 위로 올라가요"], fish2: ["Press Fish", "낚시를 눌러요"], fish3: ["Catch fish: {n} of {t}", "물고기 잡기: {t}마리 중 {n}마리"], fishX: ["The fish moved on. Try farther along", "물고기가 떠났어요. 좀 더 멀리 가 봐요"], fish4: ["Ten each! The rest tomorrow", "열 마리 완성! 나머지는 내일 잡아요"], fish5: ["Bring the crate to Harvest Field", "추수 들판으로 상자를 가져가요"],
  race: ["Race each other with Lyle?", "라일과 함께 경주할까요?"], raceN: ["A race with Lyle", "라일과 경주하기"]
};
/* which thing next. c: { can: { thing: true }, done: [things today], last: the one just finished, far: { thing: metres } }: not done today first, then a short one after a long one and the other way round, then the nearest */
function pick(c){
  var L = Object.keys(THINGS).filter(function(k){ return c.can[k] && k !== c.last; }), was = THINGS[c.last], s = function(k){ return (c.done.indexOf(k) >= 0 ? 1000 : 0) + (was && was.long === THINGS[k].long ? 300 : 0) + (!was && THINGS[k].long ? 300 : 0) /* the first one is a short one */ + Math.min(280, (c.far[k] || 0)); };
  return L.sort(function(a, b){ return s(a) - s(b) || (a < b ? -1 : 1); });
}
root.TPDoCore = { THINGS: THINGS, W: W, pick: pick };
if (typeof document === "undefined"){ if (typeof module !== "undefined") module.exports = root.TPDoCore; return; }

root.TPDo = function(o){
  var V = o.V, X = o.X, el = o.host, dead = false, T = 0, met = {}, run = null, card = null, cardOf = null, strip = null, offered = false, born = 0, didMill = 0;
  function l(p){ return p[o.lang() === "ko" ? 1 : 0]; } function t(k, m){ return l(W[k]).replace(/\{(\w+)\}/g, function(_, x){ return m && m[x] !== undefined ? m[x] : ""; }); } function esc(x){ return escapeHTML(String(x == null ? "" : x)); }
  function now(){ return RRG.serverNow() || Date.now(); }
  function day(){ return new Date(now()).toDateString(); }
  function done(){ try { var s = JSON.parse(localStorage.getItem("tp_do") || "null"); return s && s.d === day() ? s.k : []; } catch(e){ return []; } }
  function did(k){ var L = done(); if (L.indexOf(k) < 0) L.push(k); try { localStorage.setItem("tp_do", JSON.stringify({ d: day(), k: L })); } catch(e){} }
  function quiet(yes){ try { if (yes) sessionStorage.setItem("tp_do_quiet", "1"); return sessionStorage.getItem("tp_do_quiet") === "1"; } catch(e){ return false; } }
  function info(u){ return (RRG.friendInfo || {})[u] || {}; } function name(u){ return info(u).name || ""; }
  function face(u){ return '<span class="dt-face">' + avatarHTML(u ? info(u).avatarId ? info(u) : { avatarId: "" } : RRG.profile || {}) + "</span>"; }
  /* friends the village hears, who are free for it */
  function here(){ return o.pals().friends().filter(function(f){ return f.p && !f.lobby && f.st !== "busy" && f.st !== "offline"; }).sort(function(a, b){ return a.far - b.far; }); }
  function seen(){ var s = o.see(); return s === "all" || s === "friends"; }

  /* ── what there is ── at: where, can(u): is it possible now with this friend, step(): { k: words, m, n: of, done } what to do next */
  var DO = {
    mill: { at: function(r){ var D = o.two() && o.two().duo; return D ? r ? D.thing.spots[r.host ? 0 : 1].off : D.thing.middle : null; } /* each light ends at a handle of its own: both ended in the middle, and the two stood in each other (Jan 2, 2027) */, can: function(){ var n = TPDay.now(); return !!this.at() && !n.dark && n.till > 240000 && !/^(full|busy)$/.test(o.two().state()); },
      step: function(r){ var A = o.two(), s = A && A.state(); if (!A) return null; if (didMill > r.at){ return A.busy() ? { k: "mill5" } : { k: "mill4", done: true }; } if (s === "run") return { k: "mill4" }; if (s === "play") return { k: "mill3", n: A.duo.state.n, t: A.duo.thing.need }; if (s === "alone") return { k: "waits", wait: true }; if (s === "comes" || s === "walk") return { k: "mill2" }; return o.near.has("two") ? { k: "mill2" } : { k: "mill1" }; } },
    fire: { spot: function(){ var E = o.energy(), m = V.G.me; return E && m ? E.spots.filter(function(e){ return e.logs && Math.hypot(e.x - m.x, e.z - m.z) < 260; }).sort(function(a, b){ return Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z); })[0] || null : null; }, at: function(r){ var e = r && r.spot || this.spot(); if (r) r.spot = e; return e ? [e.x, e.z] : null; }, can: function(){ return !!this.spot(); },
      step: function(r){ var a = this.at(r), f = friend(r), mine = V.G.doing("me") === "sit" && far(a) < 3.4, theirs = f && f.p && V.G.doing(f.p.id) === "sit" && Math.hypot(f.p.x - a[0], f.p.z - a[1]) < 3.4; if (mine && theirs){ r.sat = r.sat || now(); return { k: "fire3", done: now() - r.sat > 6000 }; } r.sat = 0; return mine ? { k: "waits", wait: true } : o.near.has("rest:" + r.spot.id) ? { k: "fire2" } : { k: "fire1" }; } },
    fish: { week: function(){ var J = o.jobs(); return J && J.week || null; }, view: function(){ var w = this.week(); return w && w.mine && !w.mine.paid ? w.seeing : null; }, left: function(){ var s = TPShells.world ? TPShells.world() : {}; return Math.max(0, (s.most || 10) - (s.fish || 0)); }, at: function(r){ return r && r.on ? [23.87, r.host ? -49.8 : -48.5] : [24, -42.4]; } /* first to where the jetty begins, then out onto it, past the boats, where there is water on both sides: in one go the last straight stretch went through the river, and one walked on its bed under the jetty */,
      can: function(u){ var w = this.week(), K; if (!w || w.core.jobOf(w.core.weekOf(RRG.serverNow())) !== "fish" || this.left() < 1 || !RRG.user) return false; K = w.mine; return !K || !K.paid && K.j === "fish" && !(w.seeing && w.seeing.done) && (!u || w.room(u)); },
      begin: function(u, host){ var w = this.week(); return host ? w.call(u) : w.come(u); },
      step: function(r){ var v = this.view(); if (v && v.done){ if (!r.crate){ r.crate = true; o.jobs().lead("week"); } return { k: "fish5" }; } if (r.had && this.week().mine && this.week().mine.paid) return { k: "fish5", done: true }; if (this.left() < 1) return { k: "fish4", done: true }; if (v) r.had = true; var m = { n: v ? v.have : 0, t: v ? v.need : 30 }; if (o.away()) return { k: "fishX", m: m, n: m.n, t: m.t }; /* something large went by, and nothing bites within 24 metres for a while: one could wait there for ever */ if (o.fishing()) return { k: "fish3", m: m, n: m.n, t: m.t }; return o.near.has("fish") || o.near.has("fishboat") ? { k: "fish2" } : (!r.on && far(this.at()) < 1.9 && (r.on = true, way()), r.on ? { k: "fish0" } : { k: "fish1" }); } },
    race: { at: function(){ return null; }, can: function(){ return !!o.lyle(); }, now: function(u){ o.lyle()(u); } }
  };
  function far(a){ var m = V.there ? V.there(V.G.me) : V.G.me; return a && m ? Math.hypot(a[0] - m.x, a[1] - m.z) : 1e6; }
  function friend(r){ return o.pals().friends().filter(function(f){ return f.uid === r.uid; })[0] || null; }
  function moving(){ return !!(V.G.me && V.G.me.going); } /* a card comes to somebody who stands, never under a thumb that steers */
  function can(k, u){ try { return !!DO[k].can(u); } catch(e){ return false; } }
  function list(u, last){ var c = { can: {}, done: done(), last: last || "", far: {} }; Object.keys(THINGS).forEach(function(k){ c.can[k] = can(k, u); c.far[k] = DO[k].at() ? far(DO[k].at()) : 200; }); return pick(c); }
  /* can two still finish the big order today? Each catches ten a day at the most (shells.js, fishDay): as a rule it takes them some days, and then the card never speaks of the reward as if it were near */
  function near_(){ var v = DO.fish.view(), P = TPShells.jobs().pays; return (v ? v.need : P.orderAll) - (v && !v.alone ? v.have : 0) <= DO.fish.left() + (TPShells.world().most || 10); }
  function gives(k){ if (k === "fish" && !near_()){ var v = DO.fish.view(); return t("fishM", { n: v ? v.have : 0, t: v && !v.alone ? v.need : TPShells.jobs().pays.orderAll }); } return THINGS[k].pays ? t("pays", { n: THINGS[k].pays }) : W[k + "G"] ? t(k + "G", k === "fish" ? { n: TPShells.jobs().pays.orderAll * TPShells.jobs().pays.order } : null) : ""; }
  function small(k){ var v = k === "fish" && DO.fish.view(); return (t("min", { n: THINGS[k].min }) + " · " + (k === "fish" ? t("fishS", { n: v ? v.have : 0, t: v ? v.need : TPShells.jobs().pays.orderAll }) : W[k + "S"] ? t(k + "S") : gives(k) || "")).replace(/ · $/, ""); }

  /* ── the card ── the same as the one that says who is at the door (visit.css), over the buttons at the foot */
  function offer(k, u, next){
    hide(); cardOf = { k: k, u: u, next: next, at: now() }; card = document.createElement("div"); card.className = "vl-ask dt-ask"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", t(k));
    card.innerHTML = '<button type="button" class="dt-x" data-dt="close" aria-label="' + esc(t("close")) + '">' + RRG.ic("x") + '</button><div class="vl-head"><span class="vl-face">' + avatarHTML(info(u).avatarId ? info(u) : { avatarId: "" }) + "</span><div><h2>" + esc(next ? t("next") : t("here", { name: name(u) })) + "</h2><p><b>" + esc(t(k)) + "</b></p></div></div><p class='dt-how'><span>" + RRG.ic("clock") + esc(t("min", { n: THINGS[k].min })) + "</span>" + (gives(k) ? "<span>" + (k === "fish" && !near_() ? X.ic(ICON.fish) : TPShells.icon()) + esc(gives(k)) + "</span>" : "") + '</p><div class="vl-two"><button type="button" data-dt="' + (next ? "enough" : "other") + '">' + esc(t(next ? "enough" : "other")) + '</button><button type="button" class="primary" data-dt="go">' + esc(t("go")) + "</button></div>";
    card.addEventListener("click", pressed); document.body.appendChild(card); void card.offsetWidth; card.classList.add("on"); el.classList.add("dt-asks"); if (o.play) o.play("bell");
  }
  function hide(){ if (!card) return; var c = card; card = cardOf = null; el.classList.remove("dt-asks"); c.classList.remove("on"); setTimeout(function(){ c.remove(); }, 300); }
  function pressed(e){
    var b = e.target.closest("[data-dt]"), a = b && b.getAttribute("data-dt"), c = cardOf; if (!b) return; e.stopPropagation(); if (o.play) o.play(a === "go" ? "start" : "tap"); hide();
    if (a === "go" && c) return start(c.k, c.u); if (a === "other") return o.pals().open(); if (a === "enough" || a === "close"){ quiet(true); if (a === "enough") o.near.say(W.quiet, { rank: 2, ms: 3600, of: "do", by: "pals" }); }
  }
  /* ── under way ── */
  function start(k, u){ if (!DO[k] || !can(k, u)) return false; if (DO[k].now) return DO[k].now(u), true; begin(k, u, true); return true; }
  function join(k, u){ if (!DO[k] || DO[k].now || dead) return false; if (run && run.k === k && run.uid === u) return true; begin(k, u, false); return true; }
  function begin(k, u, host){
    stop(true); hide(); offered = true; run = { k: k, uid: u, name: name(u), host: host, at: now(), gone: 0, call: host ? TPDoor.over(u, k) : null }; if (DO[k].begin) Promise.resolve(DO[k].begin(u, host)).then(way, way); else way();
  }
  function way(){ if (!run) return; var r = run, a = DO[r.k].at(r); if (!a || far(a) < (r.on ? 1.5 : 9)) return; o.lead.follow({ kind: "place", id: "do:" + r.k + (r.on ? "2" : ""), at: a, name: t(r.k + "N"), icon: ICON[r.k], near: THINGS[r.k].near }); /* so near that the blue button is there */ }
  function stop(silent){ if (!run) return; if (run.call) run.call(); var n = o.lead.now; if (n && String(n.id).indexOf("do:") === 0) o.lead.stop(); run = null; if (strip){ var s = strip; strip = null; s.classList.remove("on"); setTimeout(function(){ s.remove(); }, 260); } el.classList.remove("dt-on"); if (!silent && o.play) o.play("tap"); }
  function say(s){
    if (!strip){ strip = document.createElement("div"); strip.className = "dt-strip"; strip.setAttribute("role", "status"); el.appendChild(strip); strip.addEventListener("click", function(e){ if (e.target.closest("[data-dt=stop]")){ e.stopPropagation(); stop(); } }); el.classList.add("dt-on"); var q = strip; requestAnimationFrame(function(){ q.classList.add("on"); }); }
    var words = s.k === "waits" ? t("waits", { name: run.name }) : t(s.k, s.m), h = '<span class="dt-two">' + face("") + face(run.uid) + "</span><p><b>" + esc(words) + "</b>" + (s.t ? '<i class="dt-bar"><u style="width:' + Math.round(100 * Math.min(1, s.n / s.t)) + '%"></u></i>' : "") + '</p><button type="button" class="dt-x" data-dt="stop" aria-label="' + esc(t("stop")) + '">' + RRG.ic("x") + "</button>"; if (strip._h !== h){ strip._h = h; RRG.draw(strip, h); }
  }
  function guide(){
    var r = run, s = DO[r.k].step(r), f = friend(r); if (!s) return stop(true); if (f && f.p) r.gone = 0; else if (!r.gone) r.gone = now(); if (r.seen && now() - r.gone > 25000 && r.gone){ o.near.say([W.left[0].replace("{name}", r.name), W.left[1].replace("{name}", r.name)], { rank: 2, ms: 3600, of: "do" }); return stop(true); } if (f && f.p) r.seen = true;
    if (root.TPDoor.notes) Object.keys(TPDoor.notes()).forEach(function(c){ var n = TPDoor.notes()[c]; if (n.game === "world" && n.fromUid === r.uid) TPDoor.drop(c); }); /* both pressed at the same time: they are in, no second card */
    say(s); if (s.done && !r.end){ r.end = now(); did(r.k); } if (r.end && now() - r.end > 3600 && o.free() && !moving()){ var k = r.k, u = r.uid; stop(true); if (quiet()) return; var L = here().some(function(x){ return x.uid === u; }) ? list(u, k) : []; if (L.length) offer(L[0], u, true); }
  }
  var ICON = { mill: "<circle cx='12' cy='12' r='7.200'/><circle cx='12' cy='12' r='1.600'/><path d='M12 4.800v14.400M4.800 12h14.400M6.900 6.900l10.200 10.200M17.100 6.900L6.900 17.100'/>", fire: "<path d='M12 3.500c.8 3.200 4.800 5 4.800 9.300a4.800 4.800 0 0 1-9.600 0c0-2 1-3.200 2-4.200.2 1.200.8 1.900 1.500 2.200C10.400 8 10.800 5.500 12 3.500z'/><path d='M6 20.500l12-2M18 20.500l-12-2'/>", fish: "<path d='M3.500 12c3-4.500 9-5.500 13-1.500l4-3v9l-4-3c-4 4-10 3-13-1.500z'/><circle cx='8.200' cy='11.300' r='.9'/>", race: "<path d='M5.500 21V3.500M5.500 4.500h13v8.500h-13M10 4.500V13M14.300 4.500V13M5.500 8.800h13'/>" };
  /* ── in the list of friends ── what can be done just now, the best first */
  function part(){
    if (!seen()) return ""; var H = here(), u = H.length ? H[0].uid : "", L = list(u), D = done(); if (!u) return ""; if (!L.length) return "";
    return '<section class="pl-part dt-part"><h3>' + esc(t("title")) + "</h3>" + L.map(function(k){ return '<div class="pl-row"><span class="dt-ic k-' + k + '">' + X.ic(ICON[k]) + "</span><p><b>" + esc(t(k + "N")) + "</b><small>" + esc((D.indexOf(k) >= 0 ? t("done") + " · " : "") + small(k)) + '</small></p><button type="button" class="pl-do" data-pals="do" data-g="' + k + '" data-u="' + esc(u) + '">' + esc(t("go")) + "</button></div>"; }).join("") + "</section>";
  }
  function onDid(e){ if (e.detail && e.detail.what === "mill") didMill = now(); } document.addEventListener("tp-did", onDid);
  function step(dt){
    if (dead || (T += dt) < .5) return; var d = T; T = 0; if (!RRG.user) return; if (run) return guide(); if (!card && (offered || quiet())) return; /* nothing left to offer: no work either */ var H = here(), ok = o.free(); if (card){ if (!ok || now() - cardOf.at > 30000 /* nobody answers: it makes room, the list has it still */ || !H.some(function(f){ return cardOf && f.uid === cardOf.u; })) hide(); return; } if (!ok) return; born += d;
    if (offered || quiet() || !seen() || born < 5 /* the first look at the world is one's own */) return; var f = H[0]; if (!f) return; met[f.uid] = (met[f.uid] || 0) + d; if (met[f.uid] < 2.5 || moving() || (o.lead.now || {}).kind === "friend" /* somebody asked me over, and I am on my way */) return; var L = list(f.uid); if (!L.length) return; offered = true; offer(L[0], f.uid);
  }
  return { step: step, hide: hide, start: start, join: join, stop: stop, part: part, offer: offer, list: list, get run(){ return run; }, /* what the mill itself would say: the line at the top says it already */ says: function(s){ var w = root.TPTwo && TPTwo.W; return !!run && !!w && run.k === "mill" && [w.need, w.needOnly, w.mill.how, w.mill.done].some(function(p){ return p && p.indexOf(s) >= 0; }); }, get card(){ return cardOf; }, end: function(){ dead = true; stop(true); hide(); document.removeEventListener("tp-did", onDid); } };
};
})(typeof window !== "undefined" ? window : globalThis);
