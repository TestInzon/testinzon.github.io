/* tips.js · one quiet line of rules in the black bar under a game's opening.
   ─────────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "how the points are counted can be an inconspicuous
   hint during the cutscene which can be tapped away? like click to hide with a
   toggle to hide forever."

   · TPTips.show("stamp" | "fv" | "impostor", { alone, teams, two })
     once, as the opening begins. The film gives it room: --tip-h on the page is
     its height, and the film's lower bar grows by it, so no picture is covered.
   · A tap on the words puts it away for this match and never reaches the film.
     The switch puts tips away for good, on every device (the account's "tips");
     Settings turns them on again (handbook.js works that switch).
   · TPTips.leave() as the count begins: nothing to read then. TPTips.over() when
     the film is gone.
   In Impostor it says the same to everybody. Nothing here may ask for a role.
   Numbers come from handbook-numbers.js, never typed into a line. */
window.TPTips = (function(){
  "use strict";
  var W = {
    stamp: ["{st.word} points a word, {st.verse} a verse. From {st.row1} in a row, each word earns more.", "단어마다 {st.word}점, 구절마다 {st.verse}점이에요. 연속 {st.row1}번째부터는 더 받아요."],
    fv: ["The most right words wins. Speed only decides a tie.", "정확한 단어가 많을수록 이겨요. 똑같을 때만 빠르기로 정해요."],
    fvAlone: ["Every right word drives you forward. Commas and capitals don't count.", "단어를 맞힐 때마다 앞으로 가요. 쉼표나 대소문자는 상관없어요."],
    fvTeams: ["Every right word helps your team. The better team average wins.", "맞힌 단어 하나하나가 팀에 힘이 돼요. 평균이 높은 팀이 이겨요."],
    impostor: ["Only the impostor doesn't know the word. Hint at it, but never say it.", "임포스터만 단어를 몰라요. 단서만 주고, 단어는 말하지 마세요."],
    impostorTwo: ["Only the two impostors don't know the word. Hint at it, but never say it.", "임포스터 두 명만 단어를 몰라요. 단서만 주고, 단어는 말하지 마세요."],
    impostorMark: ["Tap a player in the list to mark them. Only you see your marks.", "플레이어 목록에서 이름을 누르면 표시할 수 있어요. 표시는 나만 볼 수 있어요."],
    impostorNote: ["Leave a last note, right under your clue. If you're out, everyone reads it.", "단서 아래에 마지막 쪽지를 써 두세요. 탈락하면 모두가 읽어요."],
    tip: ["Tip", "도움말"], hide: ["Hide this tip", "이 도움말 숨기기"], never: ["Don't show again", "다시 보지 않기"], book: ["Open the handbook", "안내서 열기"],
    off: ["Tips are off. You can turn them on again in Settings.", "도움말을 껐어요. 설정에서 다시 켤 수 있어요."]
  };
  var box = null, on = null, bye = 0, own = false;
  function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
  function t(k){ return W[k][ko() ? 1 : 0].replace(/\{([\w.]+)\}/g, function(m, n){ return (window.TPNumbers || {})[n]; }); }
  function q(s){ return box.querySelector(s); }
  function wanted(){ return typeof rrgPrefGet !== "function" || rrgPrefGet("tips", true) !== false; }
  function build(){
    if (box) return;
    box = document.createElement("div"); box.className = "tip"; box.id = "tpTip"; box.setAttribute("role", "note"); box.hidden = true;
    box.innerHTML = '<button type="button" class="tip-book" aria-label="' + t("book") + '"><span class="tp-ic tp-ic-help" aria-hidden="true"></span></button><button type="button" class="tip-say"><span class="tip-words"></span><span class="tip-x tp-ic tp-ic-x" aria-hidden="true"></span></button>' +
      '<label class="tip-never"><input type="checkbox" role="switch"><i aria-hidden="true"></i><span></span></label><span class="tip-live" role="status"></span>';
    document.body.appendChild(box);
    // whatever is pressed here is meant for the tip, not for the film behind it
    ["pointerdown", "touchstart", "mousedown", "click", "keydown"].forEach(function(e){ box.addEventListener(e, function(ev){ if (ev.key !== "Escape") ev.stopPropagation(); }, { passive: true }); });
    q(".tip-say").addEventListener("click", function(){ away(); });
    q(".tip-book").addEventListener("click", function(){ if (!on || !window.TPHandbook) return; own = true; TPHandbook.open(on.game, q(".tip-book")); });
    q("input").addEventListener("change", function(){
      var no = this.checked; if (typeof rrgPrefSet === "function") rrgPrefSet("tips", !no);
      clearTimeout(bye); words(no ? "off" : on && on.key); if (no) bye = setTimeout(away, 3200);
    });
    addEventListener("resize", function(){ if (on) fit(); });
    document.addEventListener("tp-lang-change", function(){ if (on){ paint(); fit(); } });
    document.addEventListener("tp-handbook", function(){ own = false; });
  }
  function words(k){ if (!k) return; q(".tip-words").textContent = t(k); q(".tip-say").setAttribute("aria-label", t(k) + " " + t("hide")); setTimeout(function(){ q(".tip-live").textContent = t("tip") + ": " + t(k); }, 60); }
  function paint(){ words(q("input").checked ? "off" : on.key); q(".tip-never > span").textContent = t("never"); q(".tip-book").setAttribute("aria-label", t("book")); }
  /* the room it needs stays as it was until the film is over: the picture never jumps because the words went */
  function fit(){ if (box.hidden) return; document.documentElement.style.setProperty("--tip-h", box.offsetHeight + "px"); dispatchEvent(new Event("tp-tip")); }
  function show(game, o){
    if (on || !wanted()) return; o = o || {}; build(); clearTimeout(bye);
    on = { game: game, key: game === "fv" ? (o.teams ? "fvTeams" : o.alone ? "fvAlone" : "fv") : game === "impostor" && o.again ? (o.again > 1 ? "impostorNote" : "impostorMark") : game === "impostor" && o.two ? "impostorTwo" : game };
    q("input").checked = false; box.setAttribute("data-game", game); box.classList.remove("is-out"); box.hidden = false; paint(); fit();
  }
  function away(){ if (!box || box.hidden) return; clearTimeout(bye); if (box.contains(document.activeElement)) document.activeElement.blur(); box.classList.add("is-out"); }
  function leave(){ if (!on) return; if (own && window.TPHandbook) TPHandbook.close(); away(); }
  function over(){ if (!on) return; leave(); on = null; setTimeout(function(){ if (on) return; box.hidden = true; document.documentElement.style.removeProperty("--tip-h"); }, 260); }
  return { show: show, leave: leave, over: over, height: function(){ return on ? box.offsetHeight : 0; }, wide: function(){ return innerWidth >= 760; }, words: W };
})();
