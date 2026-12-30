/* beach.js · the beach road: a verse in the wet sand, and each wave leaves less of it, until one writes the whole of it from memory
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026, on "Should I build the beach road next?": thumbs up. The plan, and the study behind it: 13pages/friends-together/world/beach/PLAN.md. How it looks: world-beach.js.

     TPBeach.open({ V, B, land, near, host, ver, calm, play, clip, ride, wet })  → a promise of { C, go, step, end }
   At the board beside the page of sand one picks a verse: what is ready today in Your verses first, then what is young there, then short ones (TPCircuitCore.order).
   A new one     it stands there whole and is read. A wave takes some of its words, one puts them back; the next leaves the first letter of each; the last one takes those too, and one writes all of it.
   A known one   the sand is smooth, one writes it as it is remembered.
   Only what was written whole from memory counts for Your verses (review.js), as everywhere. A slip costs nothing: the verse stands there again, and the same wave comes once more.
   Once a day it pays what the quest of every place pays (TPQuest.pays). */
(function(root){
"use strict";
var W = {
  desk: ["Write in the sand", "모래에 쓰는 말씀"], desk2: ["What do you still know\nwhen the waves have been?", "파도가 지나간 뒤에도\n기억하나요?"], take: ["Write in the sand", "모래에 말씀 쓰기"],
  fresh: ["Read it a few times, aloud if you like. Then the waves take it, little by little.", "소리 내어 몇 번 읽어 보세요. 그러면 파도가 조금씩 지워 가요."], had: ["You have learned this one. Is it still there?", "이미 배운 말씀이에요. 아직 기억하나요?"],
  other: ["Another", "다른 구절"], go: ["I’m ready", "준비됐어요"], write: ["Write it", "써 보기"],
  learn: ["Put back what the wave took", "파도가 가져간 말씀을 되돌려요"], know: ["Do you still know it?", "아직 기억하나요?"], learned: ["No wave takes this one away!", "이제 파도도 지울 수 없어요!"], rightAll: ["You know it!", "기억하고 있어요!"], nearly: ["Nearly all of it!", "거의 다 맞았어요!"], miss: ["Not today", "오늘은 아쉬워요"], missL: ["Here it is again", "말씀이 다시 나타났어요"], missP: ["Read it once more in the sand.", "모래에 적힌 말씀을 한 번 더 읽어 보세요."], ok: ["Done", "완료"],
  off: ["No connection just now, so no verse to write.", "지금은 연결이 끊겨 구절을 불러올 수 없어요."]
};
var SAND = '<path d="M4 20l1.2-4.6L15.6 5a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L8.600 18.800z"/><path d="M13 20.500c1.400 0 1.400-1 2.800-1s1.400 1 2.800 1 1.400-1 2.400-1"/>';
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function t(k){ return W[k][ko() ? 1 : 0]; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

root.TPBeach = { W: W, open: async function(o){
  var M = await import("./world-beach.js" + (o.ver || "")), V = o.V, land = o.land, near = o.near, dead = false, busy = false, F = null, pick = null, shown = false;
  var C = await M.beach3d({ B: o.B, V: V, land: land, calm: o.calm, clock: function(){ return RRG.serverNow(); }, words: { board: function(){ return [t("desk"), t("desk2")]; } } }); if (!C || dead) return null;
  var P = C.page, R = function(){ return root.TPReview; }, me = function(){ return V.G.me; }, Z = function(){ var J = o.ride && o.ride(); return J && J.R ? J.R.Z : null; }, D = land.w.park.desk[0], T = { tokens: [], ref: "" };
  function hold(on){ var z = Z(); if (z && z.halt) z.halt(on); }
  /* the words as the sand shows them */
  function whole(text){ return text.split(/\s+/).filter(Boolean).map(function(w){ return { w: w, k: 1 }; }); }
  function wave(L, ref){ o.play("seaWave"); return P.wave(L, ref); }

  /* ── the window ── it floats beside the page; the eye goes to where one can read the whole of it, on every screen */
  function talk(){ var f = root.TPFloat && TPFloat({ V: V, host: o.host, at: P.at, high: .2, near: 34, calm: o.calm, play: o.play, label: t("desk"), quiet: true, still: true, view: function(k){ var n = k.w < .62; if (P.narrow !== n) P.narrow = n; return P.eye(k); }, done: function(){ busy = false; F = null; hold(false); P.lay(null); } }); return f; }
  function go(){
    if (busy || !R()) return; busy = true; near.drop("sand"); var m = me(); if (m && !m.riding){ if (V.G.doing("me") === "sit") V.G.stop("me"); V.G.to(P.stand[0], P.stand[1], P.stand[2]); } shown = false; hold(true); o.play("tap"); F = talk(); if (!F){ busy = false; hold(false); return; } var f = F;
    R().load().then(function(r){ if (dead || F !== f) return; var today = R().day(Date.now()), L = TPCircuitCore.order(r.store, today, R().portion(r.store, today).now, root.TPVerses ? TPVerses.now() : null); if (!L.length) L = TPCircuitCore.FIRST.slice(); pick = { L: L, i: 0, store: r.store, owner: r.owner, today: today }; card(f); }, function(){ lost(f); });
  }
  function lost(f){ near.say(W.off, { of: "beach", rank: 1, ms: 5200 }); f.leave(); }
  function card(f, came){
    var k = pick.L[pick.i % pick.L.length], had = !!pick.store.r[k], tr = R().trOf(pick.store, k); R().loadText(tr).then(function(ch){ if (dead || F !== f) return; var text = R().verseText(ch, k), ref = RRG.refText("Revelation " + k), e = document.createElement("div"); e.className = "wv-in bs-pick";
      T = { k: k, tr: tr, had: had, text: text, ref: ref }; var L = had ? [] : whole(text); if (came) wave(L, ref); else P.lay(L, ref);
      e.innerHTML = '<div class="wv-head"><h2 tabindex="-1">' + esc(ref) + '</h2><button type="button" class="wv-x" data-bs="x" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + '</button></div><p class="wv-say">' + esc(t(had ? "had" : "fresh")) + "</p>" + (had ? "" : '<p class="bs-read">' + esc(text) + "</p>") + '<div class="wv-two"><button type="button" data-bs="other">' + esc(t("other")) + '</button><button type="button" class="primary" data-bs="go">' + esc(t(had ? "write" : "go")) + "</button></div>";
      e.addEventListener("click", function(x){ var b = x.target.closest("[data-bs]"); if (!b) return; var w = b.getAttribute("data-bs"); o.play("tap"); if (w === "x") return f.leave(); if (w === "other"){ pick.i++; return card(f, true); } say(f); });
      f.show(e, { label: t("desk"), gone: function(){} }); }, function(){ lost(f); });
  }
  /* what one does not see any more, one writes */
  function say(f){
    var k = T.k, had = T.had, today = pick.today, due = had && R().portion(pick.store, today).now.indexOf(k) >= 0, how = null, res = null; if (!root.TPWorld || !TPWorld.recite) return;
    TPWorld.recite({ keys: [k], f: f, tr: T.tr, sand: !had || undefined, learn: !had || undefined, know: had || undefined, hide: had ? 100 : undefined, tries: had ? false : undefined,
      title: function(at){ return t(at === "done" ? how === "near" ? "nearly" : had ? "rightAll" : "learned" : at === "miss" ? had ? "miss" : "missL" : had ? "know" : "learn"); }, after: function(){ return t("missP"); }, go: function(){ return t("ok"); },
      on: function(e){ var L = e.plain && e.state !== "done" && e.state !== "miss" ? [] : e.words, ref = e.ref; T.ref = ref; if (e.step && !had) return wave(L, ref); P.lay(L, ref); },
      judged: had ? function(j){ if (res) return; how = !j ? false : j.ok ? true : j.look ? "near" : false; res = {}; if (due) res = R().said(pick.store, pick.owner, k, how, how === true ? j.tr : R().trOf(pick.store, k), !!j && (how === true || R().tried(j.grade))); } : undefined,
      right: function(tr){ if (!had && root.TPVerses) TPVerses.learnt([k], tr); o.play("goalDone"); near.did("beach"); document.dispatchEvent(new CustomEvent("tp-did", { detail: { what: "sand" } })); return !had || how === true ? TPQuest.pays("beach") : ""; },
      done: function(){ if (F === f) f.leave(); } }).then(function(r){ if (r === false && !TPWorld.shown() && F === f) lost(f); }, function(){ if (F === f) lost(f); });
  }

  /* ── the button ── */
  function off(){ var m = me(); return m ? Math.min(Math.hypot(m.x - D[0], m.z - D[1]), Math.hypot(m.x - P.at[0], m.z - P.at[1]) - 3) : 99; }
  function offer(){ near.add({ id: "sand", at: function(){ var m = me(); return m && Math.hypot(m.x - D[0], m.z - D[1]) > 6 ? P.at : [D[0], D[1]]; }, far: off, r: 6.5, in: false, icon: SAND, word: W.take, can: function(){ return !busy && !(o.wet && o.wet()); }, go: go }); }
  var turn = document.documentElement.getAttribute("lang"); function lang(){ var n = document.documentElement.getAttribute("lang"); if (n !== turn){ turn = n; C.write(); } }
  var tick = 0;
  function step(dt){ if (dead) return; C.step(dt); if ((tick -= dt) > 0) return; tick = .3; lang(); var on = C.on && !busy; if (on !== shown){ shown = on; if (on) offer(); else near.drop("sand"); } }
  return { C: C, page: P, go: go, step: step, get busy(){ return busy; }, end: function(){ dead = true; near.drop("sand"); if (F) F.end(); C.end(); } };
} };
})(window);
