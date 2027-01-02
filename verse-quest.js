/* verse-quest.js — v2.720.0 · a verse to say in the world of 13 Pages, and the shells for it: one part for fishing and for the quest of every place
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026, fishing: "they have to recite a random verse in Revelation, and that verse will be in 20% hidden, stamp the word style". The quests: "every part
   of the 15 areas, do some sort of gimmick where they can receive shells for reciting a verse", "amongst the verse list I gave you, plus randomize like any verses I didn't
   give you", "Testing at least 50% of that verse".

     TPQuest.ask({ kind, place, … }) → Promise of { ok, paid, left, verse }
        kind   "quest": half of a verse is hidden, six shells, once a day in each place      "fish": a fifth is hidden, six shells, ten a day (fishing.js calls it)
               "two": what two do together (two.js): half hidden, once a day in each place, six shells with the helper, eight with a friend (friend: true)
        place  one of the fifteen: village, harvest, circuit, beach, outback, camp, bridge, city, study, train, mountain, lodge, blossom, library, lake
        title  [EN, KO] what stands over the verse; without it "Complete this verse, and 6 shells are yours."      after  [EN, KO] the line under a verse that was missed
        hide   more than the kind's own share, never less      side  false: in the middle; else beside the picture where there is room       face  a picture, or none
        ok     true: said right · false: missed · null: closed before an answer        keep  the place whose keepsake came with it, the first time, or ""        paid  the shells it brought, 0 when the day had its share, -1 when they come later (no line)
     TPQuest.left(kind, place) → how often it still pays today: 0 or 1 for a quest, 0 to 10 for fish      TPQuest.verse(kind, place) → the verse that waits there
   Which verses it asks is one setting of the player's (verse-source.js, TPVerses, which the page loads before this): the study plan's, chosen ones, or all of
   Revelation, and only then the shares of KINDS count. A line on the verse says which, and one tap changes it. Each of the three keeps its own waiting verse, so
   nobody changes back and forth until a short one comes. The plan's own Bible version is asked, unless another is picked in the window.
   A tap is no verse learned: for the plan it counts once it has been typed whole, which the window offers after a right answer (whole, in world-verse.js).
   A miss costs nothing. The same verse then waits with other gaps, on this device, so nobody closes the window until a short one comes. What is paid and how often a day is
   decided in shells.js alone (P.quest, P.fish, P.fishDay). The window is world-verse.js's, which the page loads before this, and review.js for the verses.
   Checked by tests/check-v2-fish.js. */
(function(root){
"use strict";
//__QUEST_START__
var KINDS = { fish: { hide: 20, list: 0 }, quest: { hide: 50, list: .5 }, two: { hide: 50, list: .5 } };      // list: how often it comes from the owner's own list; else from all the rest
var COUNT = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21], ALL = [];
COUNT.forEach(function(n, i){ for (var v = 1; v <= n; v++) ALL.push(i + 1 + ":" + v); });
function pick(kind, mine, last, rand){ // any verse but the last few: the owner's list half of the time for a quest, else the others
  rand = rand || Math.random; var K = KINDS[kind] || KINDS.quest, own = {}, from; (mine || []).forEach(function(k){ own[k] = 1; });
  from = K.list && (mine || []).length ? rand() < K.list ? ALL.filter(function(k){ return own[k]; }) : ALL.filter(function(k){ return !own[k]; }) : ALL;
  var L = from.filter(function(k){ return (last || []).indexOf(k) < 0; }); if (!L.length) L = from; return L[Math.floor(rand() * L.length)];
}
function share(kind, more){ var h = (KINDS[kind] || KINDS.quest).hide; return Math.min(100, Math.max(h, +more || 0)); }
var CORE = { KINDS: KINDS, ALL: ALL, pick: pick, share: share };
//__QUEST_END__
root.TPQuestCore = CORE; if (typeof module !== "undefined") module.exports = CORE;
if (typeof document === "undefined") return;

var W = {
  from: { plan: ["The world asks your study plan: {r}", "어디서나 공부 계획: {r}"], pick: ["The world asks the ones you chose: {r}", "어디서나 고른 구절: {r}"], all: ["The world asks all of Revelation", "어디서나 요한계시록 전체"] }, soon: { plan: ["From the next verse on, the world asks {r}", "다음 구절부터 어디서나 {r}"], all: ["From the next verse on, the world asks all of Revelation", "다음 구절부터 어디서나 요한계시록 전체"] },
  /* on a small phone one line, so that the verse has the room (the owner's picture of 2 Jan 2027 showed barely three lines of it) */ small: { plan: ["Your study plan", "공부 계획"], pick: ["Your chosen ones", "고른 구절"], all: ["All of Revelation", "계시록 전체"], next: ["From the next one on", "다음 구절부터"] },
  to: { plan: ["Use my study plan", "공부 계획으로 하기"], pick: ["Use my chosen ones", "고른 구절로 하기"], all: ["Use all of Revelation", "계시록 전체로 하기"] },
  plan: ["Study plan: {n} of {t} verses learned · until {d}", "공부 계획: {t}절 중 {n}절 외움 · {d}까지"], whole: ["Type it all from memory", "모두 기억해서 써 보기"], wholeP: ["Then it counts for your study plan.", "그러면 공부 계획에 더해져요."],
  quest: ["Complete this verse, and {n} are yours.", "이 말씀을 완성하면 {n}를 드려요."], again: ["Complete this verse once more.", "이 말씀을 다시 한번 완성해 보세요."],
  done: ["Well done!", "참 잘했어요!"], miss: ["Not quite yet", "조금 아쉬워요"], after: ["It costs nothing. Next time other words will be hidden.", "잃는 것은 없어요. 다음에는 다른 말이 가려져요."],
  crate: ["Into the crate for the big order: {n} so far.", "대량 주문 상자에 넣었어요. 지금까지 {n}마리예요."],
  bag: ["In your bag. A merchant gives you {n} for it.", "가방에 넣었어요. 상인이 {n}를 줄 거예요."],
  got: ["{n} for you", "{n}를 받았어요"], had: ["You already had today’s shells here. Come back tomorrow!", "오늘 여기 조가비는 이미 받았어요. 내일 또 오세요!"], keep: ["{what} is yours. It’s in My house.", "{what}, 이제 내 거예요. 내 집에 있어요."], neck: ["And a milk and honey necklace to wear.", "젖과 꿀 목걸이도 받았어요."], late: ["No connection just now. Your shells come as soon as you’re back online.", "지금은 연결이 끊겼어요. 다시 연결되면 조가비가 들어와요."]
};
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function l(p, o){ return p[ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return o && o[x] !== undefined ? o[x] : m; }); }
function who(){ try { return typeof RRG !== "undefined" && RRG.user ? RRG.user.uid : "guest"; } catch(e){ return "guest"; } }
function mem(v){ var k = "tp_quest|" + who(); try { if (v) localStorage.setItem(k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch(e){} return {}; }
function mine(){ var C = root.TPWorld && TPWorld.core, o = []; if (C) C.LIST.forEach(function(e){ o = o.concat(C.versesOf(e[0])); }); return o; }
/* where they come from just now; without verse-source.js, all of Revelation */
function source(){ return root.TPVerses ? TPVerses.now() : { m: "all", keys: ALL }; }
function slot(kind, place){ var m = source().m; return (kind === "fish" ? "fish" : kind === "two" ? "two-" + place : place) + (m === "all" ? "" : "|" + m); }
function verse(kind, place){ var m = mem(), s = slot(kind, place), e = m[s], from = source(); if (e && from.keys.indexOf(e.k) >= 0) return e.k; m[s] = { k: from.m === "all" ? pick(kind, mine(), m.had) : TPVerses.next(m.had) }; mem(m); return m[s].k; }
function left(kind, place){ var w = root.TPShells && TPShells.world(); if (!w) return 0; return kind === "fish" ? Math.max(0, w.most - w.fish) : (kind === "two" ? w.twos : w.quests)[place] ? 0 : 1; }
/* the keepsake of a place, the first time its quest is done (KEEPS in shells.js) */
function keepsake(p){ var C = root.TPShellsCore, k = C && C.KEEPS && C.KEEPS[p]; return k ? '<div class="wv-got wv-keep"><img src="assets/house/things/keep' + p + '.webp?v=4" alt="" width="130" height="95"><p role="status">' + escapeHTML(l(W.keep, { what: k[ko() ? 3 : 2] })) + (p === "lodge" && C.WORLD && C.WORLD.milkhoney ? "<small>" + escapeHTML(l(W.neck)) + "</small>" : "") + "</p></div>" : ""; }
/* how it stands in the window: the shell and how many. A line that is gone: they are on their way (shells.js keeps what waits) */
function brings(n, more){ return '<div class="wv-got wv-shells">' + (n > 0 ? TPShells.icon("big") : "") + '<p role="status">' + escapeHTML(n > 0 ? l(W.got, { n: TPShells.amount(n) }) : l(n < 0 ? W.late : W.had)) + (more ? "<small>" + escapeHTML(more) + "</small>" : "") + "</p></div>"; }
/* the line on the verse: where it comes from, and the other one a tap away. Nothing for whoever has neither a plan nor chosen verses. begun: a word is in already, so
   this verse stays and the next one follows the new choice */
function line(then, small){
  var V = root.TPVerses, s = V && V.now(), o = V && V.other(); if (!V || (s.m === "all" && !o)) return ""; var to = s.m === "all" ? o.m : "all", words = small ? then ? W.small.next : W.small[s.m] : then ? W.soon[s.m === "all" ? "all" : "plan"] : W.from[s.m];
  return '<span>' + escapeHTML(l(words, { r: V.name(s) })) + '</span><button type="button" data-wv="from">' + escapeHTML(l(W.to[to])) + "</button>";
}
/* how far along the plan is, under a right answer */
function far(){ var p = root.TPVerses && TPVerses.progress(); if (!p) return ""; return '<div class="wv-plan"><p>' + escapeHTML(l(W.plan, { n: p.n, t: p.t, d: TPVerses.date(p.end) })) + '</p><span class="wv-bar" aria-hidden="true"><i style="width:' + (100 * p.n / p.t).toFixed(1) + '%"></i></span></div>'; }
function whole(k){ var p = root.TPVerses && TPVerses.progress(); return !p || p.has[k] ? "" : '<button type="button" class="wv-whole" data-wv="whole"><b>' + escapeHTML(l(W.whole)) + "</b><small>" + escapeHTML(l(W.wholeP)) + "</small></button>"; }
/* a version picked in the window while the plan asks stays with that plan, on this device */
function version(v){ var g = root.TPVerses && TPVerses.now().goal, m = mem(); if (!g) return ""; if (v){ m.tr = {}; m.tr[g.id] = v; mem(m); } return (m.tr || {})[g.id] || g.tr; }
/* a fish that went into the bag: what a merchant gives for it */
function bagged(n, more, crate){ return '<div class="wv-got wv-shells">' + TPShells.icon("big") + '<p role="status">' + escapeHTML(crate ? l(W.crate, { n: crate }) : l(W.bag, { n: TPShells.amount(n) })) + (more ? "<small>" + escapeHTML(more) + "</small>" : "") + "</p></div>"; }
function ask(o){
  o = o || {}; var kind = KINDS[o.kind] ? o.kind : "quest", place = o.place || "", out = { ok: null, paid: 0, left: left(kind, place), verse: "" }, free = out.left > 0;
  return (root.TPVerses ? TPVerses.fresh(900) : Promise.resolve()).then(function(){ return asked(o, kind, place, out, free); });
}
function asked(o, kind, place, out, free){
  var k = "", s = "", from = ""; function set(){ from = source().m; k = out.verse = verse(kind, place); s = slot(kind, place); var last = {}, e = mem()[s] || {}; if (e.last) last[k] = e.last; return { keys: [k], last: last, tr: version() }; } set();
  if (!root.TPWorld || !TPWorld.recite || !root.TPShells) return Promise.resolve(out);
  return new Promise(function(done){
    var d = set(); TPWorld.recite({ keys: d.keys, tr: d.tr, last: d.last, hide: share(kind, o.hide), side: o.side !== false, f: o.f, face: o.face, tries: o.tries, go: o.go ? function(){ return l(o.go); } : null,
      from: root.TPVerses ? { html: line, ver: version, tap: function(begun, last){ TPVerses.choose("back"); if (begun) return null; if (last){ var m = mem(); if (m[s]) m[s].last = last[k]; mem(m); } return set(); } } : null,
      title: function(at){ return at === "whole" ? l(W.whole) : at === "done" ? l(W.done) : at === "miss" ? l(o.missed || W.miss) : o.title ? l(o.title) : l(free ? W.quest : W.again, { n: TPShells.amount(kind === "two" ? TPShells.world()[o.friend ? "twoFriend" : "two"] : TPShells.world().quest) }); }, after: function(){ return l(o.after || W.after); },
      right: function(){
        out.ok = true; var n = mem(); delete n[s]; n.had = (n.had || []).concat(k).slice(-40); mem(n);
        if (!free) return (o.brings ? o.brings(0, "") : brings(0)) + far() + whole(k);
        var went = kind === "fish" ? TPShells.fish(o.fish || {}) : kind === "two" ? TPShells.two(place, !!o.friend) : TPShells.quest(place), slow = new Promise(function(ok){ setTimeout(function(){ ok("slow"); }, 3500); });
        return Promise.race([went, slow]).then(function(r){ if (r && r.kept){ out.kept = r.kept; out.left = left(kind, place); return bagged(r.kept, o.more ? o.more(out) : "", r.crate) + far() + whole(k); } out.paid = r === "slow" ? -1 : r ? r.parts.reduce(function(a, x){ return x.k === kind ? a + x.n : a; }, 0) : navigator.onLine === false ? -1 : 0; out.left = left(kind, place); out.keep = r && r.keep || ""; return keepsake(out.keep) + brings(out.paid, o.more && out.paid ? o.more(out) : "") + far() + whole(k); });
      },
      typed: function(tr){ if (root.TPVerses) TPVerses.learnt([k], tr); return far(); },
      done: function(ok, last){ if (ok === false) out.ok = false; if (!out.ok){ var n = mem(); n[s] = { k: k, last: (last || {})[k] }; mem(n); } done(out); }
    }).then(function(open){ if (open === false && out.ok === null && !TPWorld.shown()) done(out); });
  });
}
/* a place whose quest is something else than one asked verse (the field in Harvest, field.js): once a day the first right one pays what the quest pays. → a promise of html, "" when the day had its share */
function pays(place){ if (!left("quest", place)) return Promise.resolve(""); var slow = new Promise(function(ok){ setTimeout(function(){ ok("slow"); }, 3500); }); return Promise.race([TPShells.quest(place), slow]).then(function(r){ var n = r === "slow" || !r ? -1 : r.parts.reduce(function(a, x){ return x.k === "quest" ? a + x.n : a; }, 0); return keepsake(r && r.keep || "") + brings(n); }, function(){ return ""; }); }
root.TPQuest = { core: CORE, ask: ask, line: line, left: left, verse: verse, pays: pays };
})(typeof window !== "undefined" ? window : globalThis);
