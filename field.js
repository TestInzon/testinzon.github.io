/* field.js · the field in Harvest: one learns a verse there, and it grows as one still knows it
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "… really fill it up with a purpose that makes it interactive and useful for sealing the Word go for it". The plan and what the studies say:
   13pages/friends-together/world/harvest/PLAN.md. In numbers: field-core.js. How it looks: world-field.js. The verse's window: world-verse.js (learn, know).

     TPField.open({ V, B, land, near, host, ver, calm, play, free, net, now, shared, named, plain, lead, job })  → a promise of { F, key, step, draw, end }
        bread(k)  a harvested verse gives a loaf to share        free()  on foot, dry, not seated       shared  everybody's field      named()  my name may stand on a sign      plain(x, z)  wheat stands there      lead()  way-lead.js      job(id)  the way to a job again      net()  the wire, for a cheer the others see       now(name)  words of the page
   Sow     at a bed nobody has sown: the verse is read, its words go away step by step, and typed whole from memory it is learned. RRG.versesLearned puts it into Your verses for tomorrow.
   Say     at a bed that is ready today (the soft light, ten at most, as in Your verses): it is typed or spoken into the keyboard. TPReview.said makes that its review: right and it grows.
   Harvest the fourth later day it is right: a sheaf stands on its bed, and stays.
   A miss takes nothing away: the bed leans until it is right again, tomorrow. Being away takes nothing away either, and nobody is told how many wait.
   Everybody  (the owner, 2 Jan 2027: "let others see it", "a marker on the ones you planted", "see who planted or watered which one") one sees what all have grown together, or what is one's own where that
           is farther. Learning a verse plants its bed or waters it, saying it right waters it, also one somebody else has planted; a bed grows a step a day at most. A flag stands on one's own. Over
           the bed one stands at is written who planted it and who watered it last, and a tap on that shows more. Your verses, their days and the harvest stay one's own. The wire: field-net.js;
           off in one step: S.FIELD_SHARED = false in square.js, or as long as Firebase doesn't know the field.
   Plain wheat  (the owner, 2 Jan 2027: "Are all harvests interactable?") looks like the beds and is only wheat. Whoever stops in it for a moment gets one button, "Nearest bed: 5:9", and the way there as the map
           shows it (way-lead.js). Never beside another button, gone as one walks on, three times at most for whoever comes in, once for somebody who has used a few beds already.
   The first right one of a day pays what the quest of every place pays (TPQuest.pays), a review what it pays anywhere. */
(function(root){
"use strict";
var W = {
  sow: ["Sow {r}", "{r} 심기"], say: ["Say {r}", "{r} 암송하기"], reap: ["Harvest {r}", "{r} 추수하기"], look: ["{r}: {s}", "{r}: {s}"],
  s: [["", "sown", "the blade", "the ear", "full grain", "harvested"], ["", "심었어요", "싹", "이삭", "충실한 곡식", "추수했어요"]],
  learn: ["Sow this verse", "이 구절 심기"], know: ["Do you still know it?", "아직 기억하나요?"], knowReap: ["It’s ripe. Do you still know it?", "다 익었어요. 아직 기억하나요?"],
  learned: ["It’s in you now!", "이제 마음에 심었어요!"], right: ["You still know it!", "아직 기억하고 있어요!"], near: ["Nearly all of it!", "거의 다 맞았어요!"], miss: ["Not today", "오늘은 아쉬워요"],
  sown: ["{r} is sown. Come back tomorrow and see if you still know it.", "{r} 말씀을 심었어요. 내일 다시 와서 아직 기억하는지 보세요."],
  grew: [["", "", "First the blade! {r} is ready again in {n} days.", "Then the ear! {r} is ready again in {n} days.", "The full grain in the ear! In {n} days {r} can be harvested.", "{r} is harvested. It stays in your field."], ["", "", "처음에는 싹이요! {r} 말씀은 {n}일 뒤에 다시 만나요.", "다음에는 이삭이요! {r} 말씀은 {n}일 뒤에 다시 만나요.", "이삭에 충실한 곡식이라! {n}일 뒤에 {r} 말씀을 추수해요.", "{r} 말씀을 추수했어요. 이제 내 밭에 늘 서 있어요."]],
  again: ["Still yours. {r} is ready again in {n} days.", "아직 내 것이에요. {r} 말씀은 {n}일 뒤에 다시 만나요."], nearly: ["A slip or two. {r} is ready again in {n} days.", "한두 군데 틀렸어요. {r} 말씀은 {n}일 뒤에 다시 만나요."],
  missed: ["Nothing is lost. {r} waits for you tomorrow.", "잃은 것은 없어요. {r} 말씀이 내일 다시 기다려요."], missP: ["Read it once more. Tomorrow it’s ready again.", "한 번 더 읽어 보세요. 내일 다시 할 수 있어요."],
  back1: ["Ready again tomorrow.", "내일 다시 만나요."], backN: ["Ready again in {n} days.", "{n}일 뒤에 다시 만나요."], ok: ["Done", "완료"],
  first: ["Every bed is a verse of Revelation. The ones with a bag of seed are a good start.", "밭 한 자리가 계시록의 한 구절이에요. 씨앗 자루가 있는 곳부터 해 보세요."], light: ["The beds with a light are ready today.", "빛나는 곳은 오늘 다시 할 수 있어요."],
  lightOwn: ["The verses you chose light up first.", "내가 고른 구절이 먼저 빛나요."], ownDone: ["All the verses you chose are done for today. Now the others light up.", "내가 고른 구절은 오늘 다 했어요. 이제 다른 구절이 빛나요."],
  water: ["Water {r}", "{r} 물 주기"], learnToo: ["Learn {r}", "{r} 배우기"], watering: ["Water this verse", "이 구절에 물 주기"], watered: ["{r} has water, and it’s yours now too. Come back tomorrow and see if you still know it.", "{r} 말씀에 물을 줬어요. 이제 내 말씀이기도 해요. 내일 다시 와서 아직 기억하는지 보세요."],
  planted: ["You planted {r} in everybody’s field! Come back tomorrow and see if you still know it.", "모두의 밭에 {r} 말씀을 심었어요! 내일 다시 와서 아직 기억하는지 보세요."], drank: ["{r} has water. Thank you!", "{r} 말씀이 물을 마셨어요. 고마워요!"],
  by: ["Planted by {n}", "{n}님이 심었어요"], byMe: ["Planted by you", "내가 심었어요"], last: ["Last watered by {n}", "{n}님이 마지막으로 물을 줬어요"], lastMe: ["Last watered by you", "내가 마지막으로 물을 줬어요"], some: ["Somebody", "누군가"], someBy: ["Planted by somebody", "누군가 심었어요"], someLast: ["Last watered by somebody", "누군가 마지막으로 물을 줬어요"],
  both: ["Planted and watered by {n}", "{n}님이 심고 물을 줬어요"], bothMe: ["Planted and watered by you", "내가 심고 물을 줬어요"],
  you: ["You", "나"], more: ["Who grows {r}", "{r} 말씀을 키우는 사람들"], guest: ["Sign in to see who grows it with you.", "로그인하면 누가 함께 키우는지 볼 수 있어요."], yours: ["Yours too", "내 말씀"], mineOnly: ["Only you see this one so far. Say it on its next day and it grows in everybody’s field.", "아직은 나에게만 보여요. 다시 할 수 있는 날에 암송하면 모두의 밭에서도 자라요."], give: ["Say it and water it", "암송하고 물 주기"], all: ["Everybody grows this field together. The flags show which verses are yours.", "모두가 함께 키우는 밭이에요. 깃발이 있는 곳이 내 말씀이에요."],
  toReady: ["Ready bed: {r}", "오늘 할 자리: {r}"], toMine: ["My bed: {r}", "내 자리: {r}"], toFree: ["Nearest bed: {r}", "가까운 자리: {r}"],
  off: ["No connection just now, so your field can’t be read. It’s all still there.", "지금은 연결이 끊겨 밭을 불러올 수 없어요. 모두 그대로 있어요."]
};
var SEED = '<path d="M12 21v-8M12 13c0-4 3-6.5 7-6.5 0 4.2-2.8 6.5-7 6.5zM12 16c0-3-2.4-5-6-5 0 3.4 2.2 5 6 5z"/>', DROP = '<path d="M12 3.500c3.400 4 5.600 6.900 5.600 10a5.600 5.600 0 0 1-11.200 0c0-3.100 2.200-6 5.600-10z"/>', EAR = '<path d="M12 21V9M12 9c-1.8-1.2-1.8-4 0-6 1.8 2 1.8 4.8 0 6zM12 13.5c-2.6 .2-4.3-1.2-4.5-3.8 2.6 0 4.3 1.3 4.5 3.8zM12 13.5c2.6 .2 4.3-1.2 4.5-3.8-2.6 0-4.3 1.3-4.5 3.8zM12 18c-2.6 .2-4.3-1.2-4.5-3.8 2.6 0 4.3 1.3 4.5 3.8zM12 18c2.6 .2 4.3-1.2 4.5-3.8-2.6 0-4.3 1.3-4.5 3.8z"/>';
var PIN = '<path d="M12 20.500s6-5.600 6-10.500a6 6 0 0 0-12 0c0 4.900 6 10.500 6 10.500z"/><circle cx="12" cy="10" r="2.200"/>';
var STILL = 1.4, PAUSE = 25, TIMES = 3, KNOWS = 4, USED_KEY = "tp_field_beds"; /* the way from the plain wheat: seconds one has stood, seconds between two, how often, and after how many beds one knows them */
function svg(d){ return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; }
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function both(k, p){ return (Array.isArray(k) ? k : W[k]).map(function(s){ return s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] !== undefined ? Array.isArray(p[x]) ? "\u0001" + x : p[x] : m; }); }).map(function(s, i){ return s.replace(/\u0001(\w+)/g, function(m, x){ return p[x][i]; }); }); }
function t(k, p){ return both(k, p || {})[ko() ? 1 : 0]; }
function pairOf(L, i){ return [L[0][i], L[1][i]]; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
/* what one reads: "5:9", as on the posts */
function html(s){ return '<div class="wv-got"><p role="status">' + esc(s) + "</p></div>"; }

root.TPField = { W: W, open: async function(o){
  var C = root.TPFieldCore, M = await import("./world-field.js" + (o.ver || "")), V = o.V, dead = false, F = M.field3d({ B: o.B, V: V, land: o.land, calm: o.calm }), store = null, owner = "", busy = false, shown = "", wait = 0, today = 0, told = false, inside = false, light = { due: {}, lit: {}, own: 0 }, said_ = 0, N = null, tag = null, at_ = null, whos = { k: "", is: null }, v_ = null;
  var R = function(){ return root.TPReview; }, me = function(){ return V.G.me; };
  function all(){ return !!N && N.known && !N.off; } function grown(k){ return all() ? N.s[C.no(k)] || 0 : undefined; }
  function look(k, due, lit){ return C.look(store && store.r[k], due, lit, grown(k)); }
  function sees(){ return typeof RRG !== "undefined" && !!RRG.user && all(); }
  if (o.shared && root.TPFieldNet && typeof RRG !== "undefined" && RRG._db) N = root.TPFieldNet.open({ db: RRG._db, uid: function(){ return RRG.user ? RRG.user.uid : ""; }, named: function(){ return !o.named || o.named(); }, clock: function(){ return RRG.serverNow(); }, live: function(){ return !!RRG.user; },
    on: function(L){ if (dead) return; if (!L || busy || !store){ if (!busy) paint(); return; } L.forEach(function(n){ var k = C.ref(n), b = F.by.get(k), m = me(); if (!b) return; var now = look(k, light.due[k], !!light.lit[k]); if (now.stage > b.look.stage && m && Math.hypot(m.x - b.x, m.z - b.z) < 40) F.grow(k, now, 1500); else F.set(k, now); }); shown = ""; } });
  /* a verse was learned or said right here: its bed gets water, in everybody's field */
  function tend(k){ if (!N) return; N.water(C.no(k)); }
  function source(){ return root.TPVerses ? TPVerses.now() : null; }
  /* the store of Your verses, read when one comes near and whenever something in it may have changed */
  var reading = null; function read(){ if (dead || !R() || typeof RRG === "undefined" || !RRG.ready) return Promise.resolve(); if (reading) return reading; return reading = R().load().then(function(r){ reading = null; if (dead) return; store = r.store; owner = r.owner; paint(); }, function(){ reading = null; if (!store && inside && !told){ told = true; o.near.say(W.off, { of: "field", rank: 1, ms: 5200 }); } }); }
  function paint(){ if (!store) return; today = R().day(Date.now()); var was = light.own, src = source(); light = C.lights(src, R().dueKeys(store, today), R().portion(store, today).now); F.all(function(k){ return look(k, light.due[k], !!light.lit[k]); });
    /* the last of the chosen ones is said, and the others light up: said once, and only to whoever has just done it */ if (was && !light.own && Date.now() - said_ < 4000 && Object.keys(light.lit).length){ var d = said_; setTimeout(function(){ if (!dead && !busy && d === said_) say("ownDone", {}, 4600); }, 6200); } F.bags(C.next(source(), store, 3)); shown = ""; }
  function days(k){ return Math.max(1, store.r[k].d - today); }
  function say(w, p, ms){ o.near.say(both(w, p), { of: "field", rank: 2, ms: ms || 5200 }); }

  /* ── the button ── the bed one stands at; its words change with what it is */
  function offer(b){
    var L = b.look, k = b.k, w = !L.own ? both(!L.stage ? "sow" : sees() ? "water" : "learnToo", { r: k }) : L.due ? both(L.own === 4 && store.r[k].b === 4 ? "reap" : "say", { r: k }) : both("look", { r: k, s: pairOf(W.s, L.stage) });
    o.near.add({ id: "field", at: [b.x, b.z], far: function(){ var m = me(); return m ? C.off(b, m.x, m.z) : 99; }, r: 1.15, icon: L.stage ? EAR : SEED, word: w, can: function(){ return !busy && !!store && o.free(); }, go: function(){ go(b); } });
  }
  function draw(){ var m = me(), b = m && inside && !busy ? C.at(F.beds, m.x, m.z) : null, s = b && store ? b.k + "|" + b.look.stage + b.look.own + b.look.due + b.look.tired + sees() : ""; at_ = s ? b : null; if (s === shown) return; shown = s; if (s) offer(b); else o.near.drop("field"); }
  function turn(b){ var m = me(), e = C.beside(b, m.x); if (V.G.to) V.G.to(e[0], e[1], Math.atan2(b.x - e[0], b.z - e[1])); }      // onto the grass, facing it: nothing passes through anybody while the verse is said
  function talk(b, label){ if (!root.TPFloat) return null; turn(b); return TPFloat({ V: V, host: o.host, at: [b.x, b.z], high: Math.max(.35, M.HIGH[b.look.stage] * .7), tall: Math.max(.5, M.HIGH[b.look.stage]), near: 7, calm: o.calm, play: o.play, label: label, quiet: true }); }
  function go(b){ if (busy || !store || !root.TPWorld || !TPWorld.recite) return; used(1); if (!b.look.own) sow(b); else if (b.look.due) recall(b); else peek(b); }

  /* it grows while the window is still there and the eye sees the bed from the side; afterwards one's own back would hide it */
  function seen(f){ setTimeout(function(){ if (!dead) f(); }, o.calm() ? 0 : 650); }

  /* ── sow ── */
  function sow(b){
    var k = b.k, src = source(), had = b.look.stage > 0, f = talk(b, t(had ? "watering" : "learn")), ok = false; busy = true; o.near.drop("field"); shown = ""; o.play("tap");
    TPWorld.recite({ keys: [k], learn: true, f: f || undefined, tr: src && src.goal && src.keys.indexOf(k) >= 0 ? src.goal.tr : "", title: function(at){ return t(at === "done" ? "learned" : had && sees() ? "watering" : "learn"); },
      right: function(tr){ ok = true; document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "sow" } })); /* the noticeboard (jobs.js) */ if (root.TPVerses) TPVerses.learnt([k], tr); if (!store.r[k]) store.r[k] = { b: 1, d: today + 1, n: false, l: 0, t: 0 }; tend(k); seen(function(){ act("sow", b); F.grow(k, look(k, false), 1700); o.play("treeUp"); }); return TPQuest.pays("harvest"); },
      done: function(){ busy = false; shown = ""; if (!ok) return; F.bags(C.next(source(), store, 3)); say(sees() ? had ? "watered" : "planted" : "sown", { r: k }, 6000); setTimeout(read, 2500); }
    }).then(function(r){ if (r === false && !TPWorld.shown()) free(f); }, function(){ free(f); });
  }
  function free(f){ busy = false; shown = ""; if (f) f.leave(); }
  /* ── say it again ── */
  function recall(b){
    var k = b.k, L = b.look, ripe = L.own === 4 && store.r[k].b === 4, f = talk(b, t(ripe ? "knowReap" : "know")), res = null, how = null; busy = true; o.near.drop("field"); shown = ""; o.play("tap");
    TPWorld.recite({ keys: [k], hide: 100, know: true, tries: false, f: f || undefined, tr: R().trOf(store, k), title: function(at){ return t(at === "done" ? how === "near" ? "near" : "right" : at === "miss" ? "miss" : ripe ? "knowReap" : "know"); }, after: function(){ return t("missP"); }, go: function(){ return t("ok"); },
      judged: function(j){ if (res) return; how = !j ? false : j.ok ? true : j.look ? "near" : false; res = R().said(store, owner, k, how, how === true ? j.tr : R().trOf(store, k), !!j && (how === true || R().tried(j.grade))); if (how === true) tend(k); },
      right: function(){ if (res && !res.early) seen(function(){ var now = look(k, false), up = now.own > L.own; if (up) act(now.own === 5 ? "reap" : "grow", b); F.grow(k, now, up ? 1500 : 700); o.play(now.own === 5 && up ? "goalDone" : up ? "treeUp" : "correct"); }); return how === true ? TPQuest.pays("harvest") : ""; },
      done: function(){ busy = false; shown = ""; if (!res || res.early) return; var was = L.own, now = look(k, false), n = days(k); if (how === false){ F.set(k, now); say("missed", { r: k }); return refresh(); }
        if (now.own > was) say(pairOf(W.grew, now.own), { r: k, n: n }, now.own === 5 ? 4200 : 6000); else say(how === "near" ? "nearly" : "again", { r: k, n: n }); said_ = Date.now(); refresh(); if (now.own > was && now.own === 5 && o.bread) setTimeout(function(){ if (!dead) o.bread(k); }, 4600); }
    }).then(function(r){ if (r === false && !TPWorld.shown()) free(f); }, function(){ free(f); });
  }
  function refresh(){ setTimeout(function(){ if (!dead && !busy) paint(); }, 1800); }      // the next one may have become ready; what just grew is seen to grow first
  /* ── saying it on a day that isn't its own, or somebody else's bed once more ── only the water counts: Your verses and its days stay as they are */
  function give(b){
    var k = b.k, f = talk(b, t("know")), ok = false; busy = true; shown = ""; o.near.drop("field"); o.play("tap");
    TPWorld.recite({ keys: [k], hide: 100, know: true, tries: false, f: f || undefined, tr: R().trOf(store, k), title: function(at){ return t(at === "done" ? "right" : at === "miss" ? "miss" : "know"); }, go: function(){ return t("ok"); },
      right: function(){ ok = true; tend(k); seen(function(){ act("grow", b); F.grow(k, look(k, light.due[k], !!light.lit[k]), 700); o.play("treeUp"); }); return ""; }, done: function(){ busy = false; shown = ""; if (ok) say("drank", { r: k }, 4200); refresh(); }
    }).then(function(r){ if (r === false && !TPWorld.shown()) free(f); }, function(){ free(f); });
  }
  /* ── who ── planted it, and watered it last: one line over the bed one stands at, and with a tap the verse and both of them */
  function name(p){ return p.me ? t("you") : p.name || t("some"); }
  function line(p, what){ return p.me ? t(what + "Me") : p.name ? t(what, { n: p.name }) : t(what === "by" ? "someBy" : "someLast"); }
  function face(p){ var i = p.me ? RRG.identity() || {} : p; return i.avatarId ? avatarHTML(p.me ? i : { avatarId: p.avatarId }) : '<span class="fd-some" aria-hidden="true">' + RRG.ic("user") + "</span>"; }
  function asked(k){ if (whos.k === k || !N || k && !sees()) return; var w = whos = { k: k, is: null }; if (!k) return N.watch(0); N.watch(C.no(k), function(x){ if (whos === w) w.is = x; }); }
  function sign(wide, high, box, hush, room){
    var b = at_, w = b && whos.k === b.k ? whos.is : null, on = !!(w && w.p && !busy && !hush && sees()); if (!busy) asked(b ? b.k : ""); if (!on){ if (tag) tag.classList.remove("on"); return; }
    if (!tag){ tag = document.createElement("button"); tag.type = "button"; tag.className = "fd-tag"; tag.addEventListener("click", function(e){ e.stopPropagation(); if (at_ && !busy) peek(at_); }); box.appendChild(tag); }
    var same = w.w && w.w.uid && w.w.uid === w.p.uid, h = '<span class="fd-by">' + svg(SEED) + "<b>" + esc(name(w.p)) + "</b></span>" + (w.w && !same ? '<span class="fd-by">' + svg(DROP) + "<b>" + esc(name(w.w)) + "</b></span>" : same ? '<span class="fd-by">' + svg(DROP) + "</span>" : ""), key = b.k + h + ko(); if (tag._h !== key){ tag._h = key; tag.innerHTML = h; tag.setAttribute("aria-label", b.k + ": " + line(w.p, "by") + (w.w ? ". " + line(w.w, "last") : "")); tag._w = 0; }
    v_ = v_ || V.cam.position.clone(); V.ground.show(b.x, b.y + Math.max(.9, M.HIGH[b.look.stage] + .35), b.z, v_); v_.project(V.cam); var x = (v_.x + 1) / 2 * wide, y = (1 - v_.y) / 2 * high; if (!tag._w || tag._W !== wide){ tag._W = wide; tag._w = tag.offsetWidth; tag._H = tag.offsetHeight; }
    /* never over my own face: it stands above my head then */ var m = me(), hd = m && V.headOf && V.headOf(m); if (hd){ V.ground.show(hd[0], hd[1], hd[2], v_); v_.project(V.cam); var hx = (v_.x + 1) / 2 * wide, hy = (1 - v_.y) / 2 * high, size = tag._H * 1.5; if (v_.z < 1 && Math.abs(hx - x) < tag._w / 2 + size * .6 && y > hy - 8 && y - tag._H < hy + size * 2.4){ x = hx; y = hy - 10; } V.ground.show(b.x, b.y + .9, b.z, v_); v_.project(V.cam); }
    var p = v_.z < 1 && x > 0 && x < wide && y > 60 && y < high * .9 ? room ? room("field", x, y, tag._w, tag._H) : [x, y] : null; tag.classList.toggle("on", !!p); if (p) tag.style.transform = "translate(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px) translate(-50%,-100%)";
  }
  /* ── what stands here ── the verse to read, who grows it, and when it comes back */
  function peek(b){
    var k = b.k, own = !!store.r[k], tr = own ? R().trOf(store, k) : R().defaultTr(), f = talk(b, k); if (!f) return; busy = true; shown = ""; o.near.drop("field"); o.play("tap");
    Promise.all([R().loadText(tr), sees() && grown(k) ? N.who(C.no(k)) : null]).then(function(L){
      if (dead) return; var ch = L[0], w = L[1], e = document.createElement("div"), n = own ? days(k) : 0, ready = own && b.look.due, now = RRG.serverNow(), last = w && (w.w || w.p), fresh = !!(last && last.me && now - w.t < C.GROW), row = function(p, what){ return p ? '<li>' + face(p) + "<span>" + esc(line(p, what)) + "</span></li>" : ""; };
      e.className = "wv-in fd-look"; e.innerHTML = '<div class="wv-head"><h2 tabindex="-1">' + esc(RRG.refText("Revelation " + k)) + '</h2><button type="button" class="wv-x" data-fd="x" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + '</button></div><p class="fd-stage">' + esc(pairOf(W.s, b.look.stage)[ko() ? 1 : 0].replace(/^./, function(c){ return c.toUpperCase(); })) + '</p><div class="wv-verse is-read" tabindex="0"><span class="wv-w">' + esc(R().verseText(ch, k)) + "</span></div>" +
        (w ? '<ul class="fd-who">' + (w.w && w.w.uid && w.w.uid === w.p.uid ? row(w.p, "both") : row(w.p, "by") + row(w.w, "last")) + "</ul>" : all() && !RRG.user && grown(k) ? '<p class="wv-say">' + esc(t("guest")) + "</p>" : "") + (own && !ready ? '<p class="wv-say">' + esc(t(n === 1 ? "back1" : "backN", { n: n })) + "</p>" : "") +
        (!own || ready ? '<button type="button" class="primary wv-go" data-fd="go">' + esc(both(!own ? sees() ? "water" : "learnToo" : "say", { r: k })[ko() ? 1 : 0]) + "</button>" : sees() && !fresh ? '<button type="button" class="wv-go" data-fd="give">' + esc(t("give")) + "</button>" : "");
      var then = ""; e.addEventListener("click", function(x){ var q = x.target.closest("[data-fd]"); if (!q) return; then = q.getAttribute("data-fd"); f.leave(); }); f.show(e, { label: k, gone: function(){ busy = false; shown = ""; if (!dead && then === "go") go(b); else if (!dead && then === "give") give(b); } }); }, function(){ free(f); });
  }
  /* ── from the plain wheat to a bed ── */
  var way = { on: null, to: "", job: "", still: 0, x: 1e9, z: 0, n: 0, rest: 0, far: true };
  function used(add){ var n = 0; try { n = +localStorage.getItem(USED_KEY) || 0; if (add && n < 99) localStorage.setItem(USED_KEY, n += add); } catch(e){} return n; }
  /* one of mine I could go on with just now: everybody's field takes its water, and I haven't said it today */
  function goOn(k){ var r = store.r[k]; return sees() && !!r && look(k).own < 5 && Date.now() - (+r.t || 0) > C.GROW; }
  function hideWay(){ if (way.on){ way.on = null; o.near.drop("fieldway"); } }
  function lead(){ return o.lead && o.lead(); } function led(){ var l = lead(), n = l && l.now; return !!n && n.id === "bed:" + way.to; }
  function endWay(stop){ if (!way.to) return; if (stop && led()) lead().stop(); var l = lead(), j = way.job; way.to = way.job = ""; if (j && o.job && l && !l.now) o.job(j); /* whoever was on the way to a job is led there again */ }
  function toBed(w){ var l = lead(), n = l && l.now, b = w.b; way.job = n && n.kind === "job" ? n.id : ""; hideWay(); way.to = b.k; way.n = 9; l.follow({ kind: "place", id: "bed:" + b.k, at: [b.x, b.z], name: [b.k, b.k], icon: b.look.stage ? EAR : SEED, near: 1.7 }); }
  function plain(m, dt, near_){
    if (way.to && (!led() || at_ && at_.k === way.to)) endWay(true); if (way.far !== !near_){ way.far = !near_; if (near_) way.n = 0; else endWay(true); } way.rest -= dt;
    var d = Math.hypot(m.x - way.x, m.z - way.z); if (way.on ? d > 1.2 : d > .06){ way.x = m.x; way.z = m.z; way.still = 0; hideWay(); return; } way.still += dt; if (way.on || !near_ || !o.plain || !store || way.still < STILL) return;
    var l = lead(), n = l && l.now; if (!l || busy || way.rest > 0 || way.n >= (used() >= KNOWS ? 1 : TIMES) || n && n.kind !== "job" || o.near.now || !o.free() || !o.plain(m.x, m.z) || C.at(F.beds, m.x, m.z)) return;
    var w = C.toward(F.beds, m.x, m.z, goOn); if (!w) return; way.on = w; way.n++; way.rest = PAUSE; o.near.add({ id: "fieldway", far: function(){ return 0; }, last: true, icon: PIN, word: both({ ready: "toReady", mine: "toMine" }[w.why] || "toFree", { r: w.b.k }), can: function(){ return way.on === w && !busy && o.free() && (!o.near.now || o.near.now === "fieldway"); }, go: function(){ toBed(w); } });
  }

  /* what the others see, and one's own hands */
  function act(what, b){ var m = me(); if (!m || !m.w || !m.w.gesture || o.calm()) return; m.w.gesture(what === "sow" ? "point" : "pray"); setTimeout(function(){ if (!dead && m.w) m.w.gesture(null); }, what === "sow" ? 1300 : 1000); if (what === "reap"){ setTimeout(function(){ if (dead) return; V.G.act && V.G.act("me", "cheer"); var n = o.net && o.net(); if (n && n.act) n.act("cheer", RRG.serverNow()); }, 900); } }

  var mid = [o.land.w.mid[0], o.land.w.mid[1] - 70];
  function step(dt){ if (dead) return; F.step(dt); wait -= dt; if (wait > 0) return; wait = .15; var m = me(); if (!m) return; var d = Math.hypot(m.x - mid[0], m.z - mid[1]), was = inside; plain(m, .15, d < 175); inside = d < 95; if (N) N.near(d < 150); if (inside && !was) read(); if (!inside){ at_ = null; if (shown){ shown = ""; o.near.drop("field"); } return; }
    if (store && R().day(Date.now()) !== today) paint(); draw(); if (store && d < 58 && !busy) { var any = Object.keys(light.lit).length > 0; o.near.say(any ? light.own ? W.lightOwn : W.light : W.first, { hint: any ? light.own ? "fieldOwn" : "fieldLight" : "field", rank: 3 }); if (all()) o.near.say(W.all, { hint: "fieldAll", rank: 3 }); } }
  var again = function(){ if (!busy) read(); }, langs = function(){ shown = ""; }, acc = "";
  document.addEventListener("tp-review-closed", again); document.addEventListener("tp-verses-added", again); document.addEventListener("tp-verses-change", paint); document.addEventListener("tp-lang-change", langs);
  if (typeof RRG !== "undefined" && RRG.onChange) RRG.onChange(function(){ if (dead) return; var w = (RRG.ready ? 1 : 0) + "|" + (RRG.user ? RRG.user.uid : ""); if (w !== acc){ acc = w; store = null; if (N) N.forget(); whos.k = ""; read(); } });
  read();
  return { F: F, N: N, sign: sign, peek: peek, step: step, go: go, read: read, get store(){ return store; }, get busy(){ return busy; }, end: function(){ dead = true; if (N) N.end(); if (tag) tag.remove(); o.near.drop("field"); hideWay(); endWay(true); document.removeEventListener("tp-review-closed", again); document.removeEventListener("tp-verses-added", again); document.removeEventListener("tp-verses-change", paint); document.removeEventListener("tp-lang-change", langs); F.end(); } };
} };
})(typeof window !== "undefined" ? window : globalThis);
