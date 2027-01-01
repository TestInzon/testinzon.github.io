/* field.js · the field in Harvest: one learns a verse there, and it grows as one still knows it
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "… really fill it up with a purpose that makes it interactive and useful for sealing the Word go for it". The plan and what the studies say:
   13pages/friends-together/world/harvest/PLAN.md. In numbers: field-core.js. How it looks: world-field.js. The verse's window: world-verse.js (learn, know).

     TPField.open({ V, B, land, near, host, ver, calm, play, free, net, now })  → a promise of { F, key, step, draw, end }
        bread(k)  a harvested verse gives a loaf to share        free()  on foot, dry, not seated       net()  the wire, for a cheer the others see       now(name)  words of the page
   Sow     at a bed nobody has sown: the verse is read, its words go away step by step, and typed whole from memory it is learned. RRG.versesLearned puts it into Your verses for tomorrow.
   Say     at a bed that is ready today (the soft light, ten at most, as in Your verses): it is typed or spoken into the keyboard. TPReview.said makes that its review: right and it grows.
   Harvest the fourth later day it is right: a sheaf stands on its bed, and stays.
   A miss takes nothing away: the bed leans until it is right again, tomorrow. Being away takes nothing away either, and nobody is told how many wait.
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
  off: ["No connection just now, so your field can’t be read. It’s all still there.", "지금은 연결이 끊겨 밭을 불러올 수 없어요. 모두 그대로 있어요."]
};
var SEED = '<path d="M12 21v-8M12 13c0-4 3-6.5 7-6.5 0 4.2-2.8 6.5-7 6.5zM12 16c0-3-2.4-5-6-5 0 3.4 2.2 5 6 5z"/>', EAR = '<path d="M12 21V9M12 9c-1.8-1.2-1.8-4 0-6 1.8 2 1.8 4.8 0 6zM12 13.5c-2.6 .2-4.3-1.2-4.5-3.8 2.6 0 4.3 1.3 4.5 3.8zM12 13.5c2.6 .2 4.3-1.2 4.5-3.8-2.6 0-4.3 1.3-4.5 3.8zM12 18c-2.6 .2-4.3-1.2-4.5-3.8 2.6 0 4.3 1.3 4.5 3.8zM12 18c2.6 .2 4.3-1.2 4.5-3.8-2.6 0-4.3 1.3-4.5 3.8z"/>';
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function both(k, p){ return (Array.isArray(k) ? k : W[k]).map(function(s){ return s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] !== undefined ? Array.isArray(p[x]) ? "\u0001" + x : p[x] : m; }); }).map(function(s, i){ return s.replace(/\u0001(\w+)/g, function(m, x){ return p[x][i]; }); }); }
function t(k, p){ return both(k, p || {})[ko() ? 1 : 0]; }
function pairOf(L, i){ return [L[0][i], L[1][i]]; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
/* what one reads: "5:9", as on the posts */
function html(s){ return '<div class="wv-got"><p role="status">' + esc(s) + "</p></div>"; }

root.TPField = { W: W, open: async function(o){
  var C = root.TPFieldCore, M = await import("./world-field.js" + (o.ver || "")), V = o.V, dead = false, F = M.field3d({ B: o.B, V: V, land: o.land, calm: o.calm }), store = null, owner = "", busy = false, shown = "", wait = 0, today = 0, told = false, inside = false, light = { due: {}, lit: {}, own: 0 }, said_ = 0;
  var R = function(){ return root.TPReview; }, me = function(){ return V.G.me; };
  function source(){ return root.TPVerses ? TPVerses.now() : null; }
  /* the store of Your verses, read when one comes near and whenever something in it may have changed */
  var reading = null; function read(){ if (dead || !R() || typeof RRG === "undefined" || !RRG.ready) return Promise.resolve(); if (reading) return reading; return reading = R().load().then(function(r){ reading = null; if (dead) return; store = r.store; owner = r.owner; paint(); }, function(){ reading = null; if (!store && inside && !told){ told = true; o.near.say(W.off, { of: "field", rank: 1, ms: 5200 }); } }); }
  function paint(){ if (!store) return; today = R().day(Date.now()); var was = light.own, src = source(); light = C.lights(src, R().dueKeys(store, today), R().portion(store, today).now); F.all(function(k){ return C.look(store.r[k], light.due[k], !!light.lit[k]); });
    /* the last of the chosen ones is said, and the others light up: said once, and only to whoever has just done it */ if (was && !light.own && Date.now() - said_ < 4000 && Object.keys(light.lit).length){ var d = said_; setTimeout(function(){ if (!dead && !busy && d === said_) say("ownDone", {}, 4600); }, 6200); } F.bags(C.next(source(), store, 3)); shown = ""; }
  function days(k){ return Math.max(1, store.r[k].d - today); }
  function say(w, p, ms){ o.near.say(both(w, p), { of: "field", rank: 2, ms: ms || 5200 }); }

  /* ── the button ── the bed one stands at; its words change with what it is */
  function offer(b){
    var L = b.look, k = b.k, w = !L.stage ? both("sow", { r: k }) : L.due ? both(L.stage === 4 && store.r[k].b === 4 ? "reap" : "say", { r: k }) : both("look", { r: k, s: pairOf(W.s, L.stage) });
    o.near.add({ id: "field", at: [b.x, b.z], far: function(){ var m = me(); return m ? C.off(b, m.x, m.z) : 99; }, r: 1.15, icon: L.stage ? EAR : SEED, word: w, can: function(){ return !busy && !!store && o.free(); }, go: function(){ go(b); } });
  }
  function draw(){ var m = me(), b = m && inside && !busy ? C.at(F.beds, m.x, m.z) : null, s = b && store ? b.k + "|" + b.look.stage + b.look.due + b.look.tired : ""; if (s === shown) return; shown = s; if (s) offer(b); else o.near.drop("field"); }
  function turn(b){ var m = me(), e = C.beside(b, m.x); if (V.G.to) V.G.to(e[0], e[1], Math.atan2(b.x - e[0], b.z - e[1])); }      // onto the grass, facing it: nothing passes through anybody while the verse is said
  function talk(b, label){ if (!root.TPFloat) return null; turn(b); return TPFloat({ V: V, host: o.host, at: [b.x, b.z], high: Math.max(.35, M.HIGH[b.look.stage] * .7), tall: Math.max(.5, M.HIGH[b.look.stage]), near: 7, calm: o.calm, play: o.play, label: label, quiet: true }); }
  function go(b){ if (busy || !store || !root.TPWorld || !TPWorld.recite) return; if (!b.look.stage) sow(b); else if (b.look.due) recall(b); else peek(b); }

  /* it grows while the window is still there and the eye sees the bed from the side; afterwards one's own back would hide it */
  function seen(f){ setTimeout(function(){ if (!dead) f(); }, o.calm() ? 0 : 650); }

  /* ── sow ── */
  function sow(b){
    var k = b.k, src = source(), f = talk(b, t("learn")), ok = false; busy = true; o.near.drop("field"); shown = ""; o.play("tap");
    TPWorld.recite({ keys: [k], learn: true, f: f || undefined, tr: src && src.goal && src.keys.indexOf(k) >= 0 ? src.goal.tr : "", title: function(at){ return t(at === "done" ? "learned" : "learn"); },
      right: function(tr){ ok = true; document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "sow" } })); /* the noticeboard (jobs.js) */ if (root.TPVerses) TPVerses.learnt([k], tr); if (!store.r[k]) store.r[k] = { b: 1, d: today + 1, n: false, l: 0, t: 0 }; seen(function(){ act("sow", b); F.grow(k, C.look(store.r[k], false), 1700); o.play("treeUp"); }); return TPQuest.pays("harvest"); },
      done: function(){ busy = false; shown = ""; if (!ok) return; F.bags(C.next(source(), store, 3)); say("sown", { r: k }, 6000); setTimeout(read, 2500); }
    }).then(function(r){ if (r === false && !TPWorld.shown()) free(f); }, function(){ free(f); });
  }
  function free(f){ busy = false; shown = ""; if (f) f.leave(); }
  /* ── say it again ── */
  function recall(b){
    var k = b.k, L = b.look, ripe = L.stage === 4 && store.r[k].b === 4, f = talk(b, t(ripe ? "knowReap" : "know")), res = null, how = null; busy = true; o.near.drop("field"); shown = ""; o.play("tap");
    TPWorld.recite({ keys: [k], hide: 100, know: true, tries: false, f: f || undefined, tr: R().trOf(store, k), title: function(at){ return t(at === "done" ? how === "near" ? "near" : "right" : at === "miss" ? "miss" : ripe ? "knowReap" : "know"); }, after: function(){ return t("missP"); }, go: function(){ return t("ok"); },
      judged: function(j){ if (res) return; how = !j ? false : j.ok ? true : j.look ? "near" : false; res = R().said(store, owner, k, how, how === true ? j.tr : R().trOf(store, k), !!j && (how === true || R().tried(j.grade))); },
      right: function(){ if (res && !res.early) seen(function(){ var now = C.look(store.r[k], false), up = now.stage > L.stage; if (up) act(now.stage === 5 ? "reap" : "grow", b); F.grow(k, now, up ? 1500 : 700); o.play(now.stage === 5 && up ? "goalDone" : up ? "treeUp" : "correct"); }); return how === true ? TPQuest.pays("harvest") : ""; },
      done: function(){ busy = false; shown = ""; if (!res || res.early) return; var was = L.stage, now = C.look(store.r[k], false), n = days(k); if (how === false){ F.set(k, now); say("missed", { r: k }); return refresh(); }
        if (now.stage > was) say(pairOf(W.grew, now.stage), { r: k, n: n }, now.stage === 5 ? 4200 : 6000); else say(how === "near" ? "nearly" : "again", { r: k, n: n }); said_ = Date.now(); refresh(); if (now.stage > was && now.stage === 5 && o.bread) setTimeout(function(){ if (!dead) o.bread(k); }, 4600); }
    }).then(function(r){ if (r === false && !TPWorld.shown()) free(f); }, function(){ free(f); });
  }
  function refresh(){ setTimeout(function(){ if (!dead && !busy) paint(); }, 1800); }      // the next one may have become ready; what just grew is seen to grow first
  /* ── what stands here ── the verse to read, and when it comes back */
  function peek(b){
    var k = b.k, tr = R().trOf(store, k), f = talk(b, k); if (!f) return; busy = true; shown = ""; o.near.drop("field"); o.play("tap");
    R().loadText(tr).then(function(ch){ if (dead) return; var e = document.createElement("div"), n = days(k); e.className = "wv-in fd-look"; e.innerHTML = '<div class="wv-head"><h2 tabindex="-1">' + esc(RRG.refText("Revelation " + k)) + '</h2><button type="button" class="wv-x" data-fd="x" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + '</button></div><p class="fd-stage">' + esc(pairOf(W.s, b.look.stage)[ko() ? 1 : 0]) + '</p><div class="wv-verse is-read" tabindex="0"><span class="wv-w">' + esc(R().verseText(ch, k)) + '</span></div><p class="wv-say">' + esc(t(n === 1 ? "back1" : "backN", { n: n })) + "</p>";
      e.addEventListener("click", function(x){ if (x.target.closest("[data-fd]")) f.leave(); }); f.show(e, { label: k, gone: function(){ busy = false; shown = ""; } }); }, function(){ free(f); });
  }
  /* what the others see, and one's own hands */
  function act(what, b){ var m = me(); if (!m || !m.w || !m.w.gesture || o.calm()) return; m.w.gesture(what === "sow" ? "point" : "pray"); setTimeout(function(){ if (!dead && m.w) m.w.gesture(null); }, what === "sow" ? 1300 : 1000); if (what === "reap"){ setTimeout(function(){ if (dead) return; V.G.act && V.G.act("me", "cheer"); var n = o.net && o.net(); if (n && n.act) n.act("cheer", RRG.serverNow()); }, 900); } }

  var mid = [o.land.w.mid[0], o.land.w.mid[1] - 70];
  function step(dt){ if (dead) return; F.step(dt); wait -= dt; if (wait > 0) return; wait = .15; var m = me(); if (!m) return; var d = Math.hypot(m.x - mid[0], m.z - mid[1]), was = inside; inside = d < 95; if (inside && !was) read(); if (!inside){ if (shown){ shown = ""; o.near.drop("field"); } return; }
    if (store && R().day(Date.now()) !== today) paint(); draw(); if (store && d < 58 && !busy) { var any = Object.keys(light.lit).length > 0; o.near.say(any ? light.own ? W.lightOwn : W.light : W.first, { hint: any ? light.own ? "fieldOwn" : "fieldLight" : "field", rank: 3 }); } }
  var again = function(){ if (!busy) read(); }, langs = function(){ shown = ""; }, acc = "";
  document.addEventListener("tp-review-closed", again); document.addEventListener("tp-verses-added", again); document.addEventListener("tp-verses-change", paint); document.addEventListener("tp-lang-change", langs);
  if (typeof RRG !== "undefined" && RRG.onChange) RRG.onChange(function(){ if (dead) return; var w = (RRG.ready ? 1 : 0) + "|" + (RRG.user ? RRG.user.uid : ""); if (w !== acc){ acc = w; store = null; read(); } });
  read();
  return { F: F, step: step, go: go, read: read, get store(){ return store; }, get busy(){ return busy; }, end: function(){ dead = true; o.near.drop("field"); document.removeEventListener("tp-review-closed", again); document.removeEventListener("tp-verses-added", again); document.removeEventListener("tp-verses-change", paint); document.removeEventListener("tp-lang-change", langs); F.end(); } };
} };
})(typeof window !== "undefined" ? window : globalThis);
