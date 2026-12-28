/* sticker-give.js · leaving a sticker or a verse in a friend's garage, and looking at what hangs there (garage-visit.js, house.html#visit; the owner,
   28 Dec 2026). What may be left, how often and where it is kept: stickers.js. Everything is chosen, nothing is typed.
     TPStickerGive(o)   o: uid, name(), who() the avatar who lives there, paint(), three()  ->  { on(), body(), button(), cards(), card(id), scene(s, pick), flat(pick), act(what, value) } */
(function(){
  "use strict";
  if (!window.TPStickers) return;
  var K = TPStickers, W = {
    go: ["Leave a sticker or a verse", "스티커나 말씀 남기기"], title: ["Something for {name}", "{name}님에게 남기기"], stk: ["Stickers", "스티커"], v: ["Verses", "말씀"], who: ["Which character", "어떤 캐릭터"], back: ["Back", "뒤로"],
    leave: ["Leave this one", "이걸로 남기기"], pick: ["Pick one. {name} will see it's from you.", "하나 골라 주세요. {name}님에게 보낸 사람이 보여요."], pickV: ["Pick a verse to encourage {name}.", "{name}님에게 힘이 될 말씀을 골라 주세요."],
    left: ["It's on the wall! {name} will see it in the bell.", "벽에 붙였어요! {name}님의 알림에 보여요."], stash: ["Left for {name}! The wall is full, so it waits in their stash.", "{name}님에게 남겼어요! 벽이 꽉 차서 보관함에서 기다려요."], today: ["You left something today. Come back tomorrow!", "오늘은 벌써 남겼어요. 내일 또 만나요!"], waiting: ["{name} hasn't seen your last ones yet.", "{name}님이 지난 선물을 아직 못 봤어요."],
    fail: ["That didn't go through. Please try again.", "처리하지 못했어요. 다시 시도해 주세요."], mine: ["You left this", "내가 남겼어요"], theirs: ["From a friend of {name}", "{name}님의 친구가 남겼어요"]
  };
  window.TPStickerGive = function(o){
    var open = false, part = "stk", who = "", pick = "", busy = false, just = "", said = "", esc = escapeHTML;
    function t(k){ return W[k][RRG.langPref() === "ko" ? 1 : 0].replace("{name}", o.name()); }
    function all(){ return K.at(o.uid, o.who()); }
    function tab(k, on, label, more){ return '<button type="button" role="tab" aria-selected="' + on + '" class="' + (on ? "active" : "") + '" data-vs="' + k + '"' + (more || "") + ">" + label + "</button>"; }
    function card(k){ return '<button type="button" class="hs-card' + (k === pick ? " on" : "") + '" aria-pressed="' + (k === pick) + '" data-vs-give="' + k + '">' + K.html(k) + "<b>" + esc(K.name(k)) + "</b></button>"; }
    var G = {
      on: function(){ return open; },
      body: function(){
        if (!who){ var a = avatarById((RRG.identity() || {}).avatarId); who = a && K.WHO.indexOf(a.id) >= 0 ? a.id : K.WHO[0]; }
        var L = part === "v" ? K.VERSES : K.MOODS.map(function(m){ return who + "-" + m; });
        return '<div class="tp-seg wide hs-places" role="tablist" aria-label="' + esc(t("title")) + '">' + tab("give-stk", part === "stk", esc(t("stk"))) + tab("give-v", part === "v", esc(t("v"))) + "</div>" +
          (part === "stk" ? '<div class="stk-who" role="group" aria-label="' + esc(t("who")) + '">' + K.WHO.map(function(id){ return '<button type="button" class="' + (id === who ? "on" : "") + '" aria-pressed="' + (id === who) + '" data-vs-who="' + id + '" aria-label="' + esc(RRG.t("avatar." + id)) + '"><img src="' + avatarSrc({ avatarId: id }) + '" alt="" width="44" height="44"></button>'; }).join("") + "</div>" : "") +
          '<div class="hs-roll"><div class="hs-shelf hs-stk' + (part === "stk" ? " six" : "") + '" role="group" aria-label="' + esc(t(part)) + '">' + L.map(card).join("") + "</div></div>" +
          '<div class="hs-foot"><div class="hs-info" aria-live="polite"><h2>' + esc(pick ? K.name(pick) : t("title")) + "</h2><p>" + esc(pick && K.isVerse(pick) ? K.text(pick) : t(part === "v" ? "pickV" : "pick")) + "</p></div>" +
          '<div class="hs-go"><button type="button" data-vs="give-back">' + esc(t("back")) + "</button>" + (pick ? '<button type="button" class="primary" data-vs="give-leave"' + (busy ? " disabled" : "") + ">" + esc(t("leave")) + "</button>" : "") + '</div></div><p class="hs-said" role="status">' + esc(said) + "</p>";
      },
      button: function(){ var m = K.may(o.uid); return m ? '<p class="hs-note stk-note">' + esc(t(m)) + "</p>" : '<button type="button" data-vs="give">' + RRG.ic("heart") + esc(t("go")) + "</button>"; },
      cards: function(now){ return all().map(function(e){ return '<button type="button" class="hs-card' + (now === "stuck:" + e.id ? " on" : "") + '" aria-pressed="' + (now === "stuck:" + e.id) + '" data-vs-pick="stuck:' + esc(e.id) + '" aria-label="' + esc(K.name(e.k) + ", " + (e.mine ? t("mine") : t("theirs")) + ", " + K.when(e.t)) + '">' + K.html(e.k) + "<b>" + esc(K.name(e.k)) + "</b></button>"; }); },
      card: function(now){ var e = all().filter(function(e){ return "stuck:" + e.id === now; })[0]; return e ? { h: K.isVerse(e.k) ? K.name(e.k) : e.mine ? t("mine") : t("theirs"), p: (K.isVerse(e.k) ? K.text(e.k) + " " : "") + (K.isVerse(e.k) ? (e.mine ? t("mine") : t("theirs")) + ", " : "") + K.when(e.t, true) } : null; },
      scene: function(s, now){ s.stuck = K.theirs(o.uid, o.who(), just); if (open) s.gaze = ""; else if (/^stuck:/.test(now || "")){ s.gaze = now.slice(6); s.at = ""; } return s; },
      flat: function(now){ var el = document.getElementById("hsStuck"), h = all().map(function(e){ return '<span class="' + ("stuck:" + e.id === now ? "on" : "") + '">' + K.html(e.k) + "</span>"; }).join(""); if (el && el._h !== h){ el._h = h; el.innerHTML = h; } },
      act: function(a, v, done){
        said = ""; if (a === "who"){ who = v; pick = pick && !K.isVerse(pick) ? v + "-" + pick.split("-")[1] : ""; }
        else if (a === "pick"){ pick = pick === v ? "" : v; if (window.TPSfx) TPSfx.play("tap"); }
        else if (a === "give"){ open = true; pick = ""; }
        else if (a === "give-back"){ open = false; pick = ""; }
        else if (a === "give-stk" || a === "give-v"){ part = a === "give-v" ? "v" : "stk"; pick = ""; }
        else if (a === "give-leave" && pick && !busy){
          var full = all().length >= K.MOST; busy = true; K.give(o.uid, pick).then(function(id){ busy = false; if (!id){ said = t("fail"); o.paint(); return; } just = id; open = false; pick = ""; if (window.TPSfx) TPSfx.play("reveal"); done(full ? "" : "stuck:" + id, t(full ? "stash" : "left")); });
        }
        o.paint();
      }
    };
    K.onChange(function(){ o.paint(); }); return G;
  };
})();
