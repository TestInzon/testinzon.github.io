/* verse-quest.js — v2.720.0 · a verse to say in the world of 13 Pages, and the shells for it: one part for fishing and for the quest of every place
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026, fishing: "they have to recite a random verse in Revelation, and that verse will be in 20% hidden, stamp the word style". The quests: "every part
   of the 15 areas, do some sort of gimmick where they can receive shells for reciting a verse", "amongst the verse list I gave you, plus randomize like any verses I didn't
   give you", "Testing at least 50% of that verse".

     TPQuest.ask({ kind, place, … }) → Promise of { ok, paid, left, verse }
        kind   "quest": half of a verse is hidden, six shells, once a day in each place      "fish": a fifth is hidden, six shells, ten a day (fishing.js calls it)
               "two": what two do together (two.js): half hidden, once a day in each place, six shells with the helper, eight with a friend (friend: true)
        place  one of the fifteen: village, harvest, circuit, beach, outback, camp, bridge, city, study, train, mountain, lodge, blossom, library, hall
        title  [EN, KO] what stands over the verse; without it "Complete this verse, and 6 shells are yours."      after  [EN, KO] the line under a verse that was missed
        hide   more than the kind's own share, never less      side  false: in the middle; else beside the picture where there is room       face  a picture, or none
        ok     true: said right · false: missed · null: closed before an answer        paid  the shells it brought, 0 when the day had its share, -1 when they come later (no line)
     TPQuest.left(kind, place) → how often it still pays today: 0 or 1 for a quest, 0 to 10 for fish      TPQuest.verse(kind, place) → the verse that waits there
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
  quest: ["Complete this verse, and {n} are yours.", "이 말씀을 완성하면 {n}를 드려요."], again: ["Complete this verse once more.", "이 말씀을 다시 한번 완성해 보세요."],
  done: ["Well done!", "참 잘했어요!"], miss: ["Not quite yet", "조금 아쉬워요"], after: ["It costs nothing. Next time other words will be hidden.", "잃는 것은 없어요. 다음에는 다른 말이 가려져요."],
  bag: ["In your bag. A merchant gives you {n} for it.", "가방에 넣었어요. 상인이 {n}를 줄 거예요."],
  got: ["{n} for you", "{n}를 받았어요"], had: ["You already had today’s shells here. Come back tomorrow!", "오늘 여기 조가비는 이미 받았어요. 내일 또 오세요!"], late: ["No connection just now. Your shells come as soon as you’re back online.", "지금은 연결이 끊겼어요. 다시 연결되면 조가비가 들어와요."]
};
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function l(p, o){ return p[ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return o && o[x] !== undefined ? o[x] : m; }); }
function who(){ try { return typeof RRG !== "undefined" && RRG.user ? RRG.user.uid : "guest"; } catch(e){ return "guest"; } }
function mem(v){ var k = "tp_quest|" + who(); try { if (v) localStorage.setItem(k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch(e){} return {}; }
function mine(){ var C = root.TPWorld && TPWorld.core, o = []; if (C) C.LIST.forEach(function(e){ o = o.concat(C.versesOf(e[0])); }); return o; }
function slot(kind, place){ return kind === "fish" ? "fish" : kind === "two" ? "two-" + place : place; }
function verse(kind, place){ var m = mem(), s = slot(kind, place), e = m[s]; if (e && ALL.indexOf(e.k) >= 0) return e.k; m[s] = { k: pick(kind, mine(), m.had) }; mem(m); return m[s].k; }
function left(kind, place){ var w = root.TPShells && TPShells.world(); if (!w) return 0; return kind === "fish" ? Math.max(0, w.most - w.fish) : (kind === "two" ? w.twos : w.quests)[place] ? 0 : 1; }
/* how it stands in the window: the shell and how many. A line that is gone: they are on their way (shells.js keeps what waits) */
function brings(n, more){ return '<div class="wv-got wv-shells">' + (n > 0 ? TPShells.icon("big") : "") + '<p role="status">' + escapeHTML(n > 0 ? l(W.got, { n: TPShells.amount(n) }) : l(n < 0 ? W.late : W.had)) + (more ? "<small>" + escapeHTML(more) + "</small>" : "") + "</p></div>"; }
/* a fish that went into the bag: what a merchant gives for it */
function bagged(n, more){ return '<div class="wv-got wv-shells">' + TPShells.icon("big") + '<p role="status">' + escapeHTML(l(W.bag, { n: TPShells.amount(n) })) + (more ? "<small>" + escapeHTML(more) + "</small>" : "") + "</p></div>"; }
function ask(o){
  o = o || {}; var kind = KINDS[o.kind] ? o.kind : "quest", place = o.place || "", k = verse(kind, place), m = mem(), s = slot(kind, place), out = { ok: null, paid: 0, left: left(kind, place), verse: k }, free = out.left > 0;
  if (!root.TPWorld || !TPWorld.recite || !root.TPShells) return Promise.resolve(out);
  return new Promise(function(done){
    TPWorld.recite({ keys: [k], hide: share(kind, o.hide), last: (m[s] || {}).last ? (function(x){ x[k] = m[s].last; return x; })({}) : {}, side: o.side !== false, face: o.face, tries: o.tries, go: o.go ? function(){ return l(o.go); } : null,
      title: function(at){ return at === "done" ? l(W.done) : at === "miss" ? l(o.missed || W.miss) : o.title ? l(o.title) : l(free ? W.quest : W.again, { n: TPShells.amount(kind === "two" ? TPShells.world()[o.friend ? "twoFriend" : "two"] : TPShells.world().quest) }); }, after: function(){ return l(o.after || W.after); },
      right: function(){
        out.ok = true; var n = mem(); delete n[s]; n.had = (n.had || []).concat(k).slice(-40); mem(n);
        if (!free) return o.brings ? o.brings(0, "") : brings(0);
        var went = kind === "fish" ? TPShells.fish(o.fish || {}) : kind === "two" ? TPShells.two(place, !!o.friend) : TPShells.quest(place), slow = new Promise(function(ok){ setTimeout(function(){ ok("slow"); }, 3500); });
        return Promise.race([went, slow]).then(function(r){ if (r && r.kept){ out.kept = r.kept; out.left = left(kind, place); return bagged(r.kept, o.more ? o.more(out) : ""); } out.paid = r === "slow" ? -1 : r ? r.parts.reduce(function(a, x){ return x.k === kind ? a + x.n : a; }, 0) : navigator.onLine === false ? -1 : 0; out.left = left(kind, place); return brings(out.paid, o.more && out.paid ? o.more(out) : ""); });
      },
      done: function(ok, last){ if (ok === false) out.ok = false; if (!out.ok){ var n = mem(); n[s] = { k: k, last: (last || {})[k] }; mem(n); } done(out); }
    }).then(function(open){ if (open === false && out.ok === null && !TPWorld.shown()) done(out); });
  });
}
root.TPQuest = { core: CORE, ask: ask, left: left, verse: verse };
})(typeof window !== "undefined" ? window : globalThis);
