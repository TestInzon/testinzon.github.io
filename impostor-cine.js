/* impostor-cine.js — Impostor's film: scenes, suspense and sound.
   ─────────────────────────────────────────────────────────────
   The owner, 24 Dec 2026: the journey should stay "concise, enjoyable, starts
   and ends satisfyingly, and uses satisfying sound… and triple AAA
   animation", and the game should be "cinematic in approach".

   The page (impostor.html) decides what is true; this file only decides
   how it is shown. The page calls ImpCine.sync(room) after every draw,
   and this file compares it with the last one:
     a round starts   → the deal: your card, face down, tap to turn it
     night, morning   → a title card, and in the morning who was taken out, or saved
     a clue is shown  → its sound (the page itself draws it large)
     someone is out   → the count, then who they were, and the round goes on
     debate, vote     → a title card that never takes a tap
     a tied vote      → the clash: the tied players face off, and the draw
     the vote is over → the count, then the verdict: the room's choice, the wolf
     a last guess     → the guess, then the word
     the results      → who was who comes up, side by side
   Rules it keeps:
     · it never starts on a first draw (a refresh or a late joiner lands
       straight on the board), and a round is never held up by it: the
       board underneath is already live, and any tap moves a scene on;
     · the role and the word are drawn only after the player's own tap,
       and go away when the tab is hidden;
     · until the results nothing is heard that depends on the role: people
       play in one room (check-v22210);
     · motion is transform and opacity only, and reduced motion gets the
       same scenes as clean cuts;
     · every sound goes through sfx.js, so its switch and volume hold.  */
(function(){
  "use strict";
  const IMP_CARD_FRONT = "assets/cards/impostor-front-accessories.webp";
  const IMP_CARD_BACK = "assets/cards/impostor-back-wolf-smirk.webp";
  [IMP_CARD_FRONT, IMP_CARD_BACK].forEach(function(src){ const img = new Image(); img.src = src; });

  // Its own recordings (v2.130.0, the owner: suspicious sounds, "detective
  // vibes", "hiding vibes"), made for this game by code. Until one has
  // loaded, the drawn sound of the same moment plays instead.
  const CLIPS = { deal: ["imp-deal", .8], flip: ["imp-flip", .8], reveal: ["imp-word", .7], sting: ["imp-sting", .8], debate: ["imp-debate", .8], hush: ["imp-hush", .75], secret: ["imp-hush", .75, "hush"],
    unmask: ["imp-unmask", .95], heart: ["imp-heart", .8], clue: ["imp-clue", .6, "stamp"], sus: ["imp-sus", .75, "sting"], vote: ["imp-vote", .7, "stamp"], ready: ["imp-ready", .7, "ready"], away: ["imp-away", .8, "streakLost"], out: ["k-slam", .75, "stampBad"], caught: ["imp-caught", .8, "win"] };
  let loadedSounds = false;
  // The stamped words are there at the hit: their letters are fetched before the first one falls.
  function warmStamps(){
    try { document.fonts.load("40px " + getComputedStyle(document.documentElement).getPropertyValue("--font-comic"), t("imp.outTag") + "OUT").catch(function(){}); } catch(e){}
  }
  function sfx(name, opts){
    const S = window.TPSfx, c = CLIPS[name]; if (!S) return;
    try {
      if (c && S.clipReady && S.clipReady(c[0])) S.clip(c[0], { gain: c[1] * (opts && opts.soft ? .6 : 1) });
      else S.play((c && c[2]) || name, opts);
    } catch(e){}
  }
  // The suspense. Before and after a round: slow and wide, a room at night
  // (it can stand under a long lobby). In a round: tiptoe and plucked bass
  // while the clues and the debate run, a clock and a low string while the
  // room votes. It steps back behind a scene, the narrator and the podium.
  // v2.219.0 (the owner, 25 Dec 2026: "I don't hear the game background music"):
  // it now starts with the press on Play, like the other games' music, and
  // plays on the first page, in the lobby and under the results too. The
  // levels are measured against Stamp the Word's: before, a round's music
  // was 13 dB quieter than that, next to nothing on a phone.
  // v2.238.0: the loops and their levels are in music.js, with every other game's,
  // and a player can pick another track for Impostor in Settings.
  let playNow = false;
  function plays(){ return playNow || !!impState.room; }
  function podium(){ const p = document.getElementById("impPodium"); return !!p && !p.hidden && !!(window.Podium3D && Podium3D.active && Podium3D.active()); }
  // The round's speaker sits in the picture's corner, and in the panel's while there is no picture (a phone that shows
  // none, the podium). The panel changes its height whenever one comes or goes.
  function speakerSeat(){
    const b = document.getElementById("impMuteBtn"), panel = document.getElementById("impRoundPanel"), win = panel && panel.querySelector(".i3-win");
    const to = win && win.getClientRects().length ? win : panel; if (!b || !to || b.parentNode === to) return;
    const spot = document.getElementById("hostSpot"), had = document.activeElement;   // the host menu stands beside it on the results (host-menu.css)
    to.append(b); if (spot) to.prepend(spot); if (had && had !== document.activeElement && had.isConnected) had.focus({ preventScroll: true });
  }
  if (window.ResizeObserver) document.addEventListener("DOMContentLoaded", function(){ const p = document.getElementById("impRoundPanel"); if (p) new ResizeObserver(speakerSeat).observe(p); });
  function bed(){
    if (RRG.soundPaint) RRG.soundPaint();
    if (RRG.musicTop) RRG.musicTop(plays());
    if (!window.TPMusic) return;
    const room = impState.room, phase = room && room.status === "playing" ? (room.imp || {}).phase : "";
    const part = ["night", "clues", "reveal", "debate"].indexOf(phase) !== -1 ? "play" : /^(vote|stand|decide|steal)$/.test(phase) ? "vote" : plays() ? "calm" : "";
    const behind = (now && !now.soft) || !!(window.ImpNarrator && ImpNarrator.speaking()) || podium();
    TPMusic.now(part ? { of: "impostor", scene: part, behind: behind } : null);
  }
  // Not now for the 3D background's news (backdrop.js): only outside a round, or
  // once its results stand and the podium is over. It says nothing about roles.
  window.__tpPrizeWait = function(){
    const room = impState.room; if (!room) return false;
    return !!now || (podium() && !(Podium3D.over && Podium3D.over())) || room.status === "starting" || (room.status === "playing" && ((room.imp || {}).phase !== "results" || impState.bankKey !== impState.code + ":" + room.round));
  };
  // Called once, when the page is ready: did they come by Play?
  function arrive(){
    if (window.TPMusic && TPMusic.arrive(arrive)) playNow = true;
    bed();
  }
  function t(key, p){ return RRG.t(key, p); }
  function esc(s){ return escapeHTML(s); }
  function still(){ return impReducedMotion(); }

  // ── The screen ──
  let root = null, mood = null;
  function el(){
    if (root) return root;
    root = document.createElement("div");
    root.id = "impCine"; root.className = "cine"; root.hidden = true;
    root.innerHTML = '<div class="cine-rays" aria-hidden="true"></div><div class="cine-scene" role="status"></div>' +
      '<div class="cine-flash" aria-hidden="true"></div><div class="cine-bar top" aria-hidden="true"></div><div class="cine-bar bottom" aria-hidden="true"></div>';
    document.body.appendChild(root);
    root.addEventListener("click", onTap);
    mood = document.createElement("div");
    mood.className = "cine-mood"; mood.setAttribute("aria-hidden", "true"); mood.hidden = true;
    document.body.appendChild(mood);
    return root;
  }
  function sceneEl(){ return el().querySelector(".cine-scene"); }
  function part(cls){ return el().querySelector("." + cls); }
  function again(node, cls){ if (!node) return; node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
  function say(cls, text, tone){
    const n = part(cls); if (!n) return;
    n.innerHTML = botWords(text); n.className = cls + (tone ? " " + tone : "");
    again(n, "cine-in");
  }
  function cardHTML(backHTML, backCls){
    return '<div class="cine-card"><div class="cine-card-inner">' +
      '<div class="cine-face"><img src="' + IMP_CARD_FRONT + '" width="118" height="158" alt="' + esc(t("imp.cardFrontAlt")) + '"></div>' +
      '<div class="cine-face back ' + (backCls || "") + '">' + backHTML + '</div></div></div>';
  }
  function wolfHTML(){ return '<img src="' + IMP_CARD_BACK + '" width="118" height="158" alt="' + esc(t("imp.cardBackAlt")) + '">'; }
  function plateHTML(pid){
    const p = ((impState.room || {}).players || {})[pid] || {};
    return avatarHTML(p) + "<b>" + impNameHTML(impState.room, pid) + "</b>";
  }

  // ── A scene: steps on a timeline. A tap runs on to the next key
  // step at once; a tap on the last one closes it. ──
  let now = null, waiting = [], dry = 0;   // dry: not played, only timed (lasts)
  function play(scene){
    // A game ended early or a fast bot can bring the next scene while one
    // is on: it waits its turn.
    if (dry){ pace(scene); dry += scene.steps[scene.steps.length - 1].at + 260; return; }
    if (now){ waiting.push(scene); return; }
    el();
    now = scene;
    scene.timers = []; scene.next = 0;
    pace(scene);
    root.className = "cine" + (scene.soft ? " soft" : " solid") + (scene.tone ? " " + scene.tone : "") + (still() ? " still" : "");
    sceneEl().className = "cine-scene";   // an opening left early must not hide the next scene's words
    sceneEl().innerHTML = scene.html;
    root.hidden = false;
    if (!scene.soft && document.activeElement && document.activeElement.blur && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) document.activeElement.blur();
    schedule(scene, 0);
  }
  // ── Time to read ──
  // The owner, 26 December 2026: "can remain for a tad longer so people can register what just happened". Every step says
  // which words it brings (words: the texts' names), and nothing takes words away before somebody who sees this game for the
  // first time has read them: half a second to look there, then 16 signs a second in English (about 160 words a minute), 10 in
  // Korean, where a space or a full stop counts half (subtitles: 12 for grown-ups, 9 for children). It counts the slower of the two languages and never the one on this screen, so every device in a room, with the
  // film or without it, moves on together. Fast mode cuts the waits between the words, never the words. (tests/check-v2-read.js)
  const LOOK = 500, EN = 16, KO = 10, LEAST = 1200;
  function needs(words){
    let en = 0, ko = 0;
    words.forEach(function(w){ const b = typeof w === "string" ? [w, w] : RRG.both(w[0], w[1]); en += b[0].length; ko += b[1].length - (b[1].match(/[\s.,!?…'"]/g) || []).length / 2; });
    return words.length ? Math.max(LEAST, Math.round(LOOK + 1000 * Math.max(en / EN, ko / KO))) : 0;
  }
  function pace(scene){
    if (scene.paced) return; scene.paced = true;
    if (scene.tone === "deal") return;   // it waits for its tap
    const fast = !scene.exact && !!impState.room && !impCinematic(impState.room); let late = 0, read = scene.words ? needs(scene.words) : 0;
    scene.steps.forEach(function(st, i){
      st.at = (fast ? Math.round(st.at * .62) : st.at) + late;
      const least = st.turn || i === scene.steps.length - 1 ? read + (st.air || 0) : 0;
      if (st.at < least){ late += least - st.at; st.at = least; }
      if (st.words) read = Math.max(read, st.at) + needs(st.words);
    });
  }
  function schedule(scene, from){
    scene.timers.forEach(clearTimeout); scene.timers = [];
    for (let i = scene.next; i < scene.steps.length; i++){
      const step = scene.steps[i], n = i;
      scene.timers.push(setTimeout(function(){ if (now === scene) run(scene, n); }, Math.max(0, step.at - from)));
    }
  }
  function run(scene, i){
    if (scene.next > i) return;
    scene.next = i + 1; scene.at = scene.steps[i].at;
    scene.steps[i].fn();
  }
  function onTap(e){
    const scene = now;
    if (!scene || scene.soft) return;
    if (scene.tap){ scene.tap(e); return; }
    if (performance.now() < (scene.restUntil || 0)) return;   // the tap that voted is not a tap on the film
    scene.restUntil = performance.now() + 450;
    let i = scene.next;
    if (i >= scene.steps.length) return;
    while (i < scene.steps.length - 1 && !scene.steps[i].key) i++;
    for (let k = scene.next; k <= i; k++) run(scene, k);
    if (now === scene) schedule(scene, scene.at);
  }
  function close(quick){
    const scene = now;
    if (!scene) return;
    scene.timers.forEach(clearTimeout);
    now = null;
    if (scene.tone === "deal" && window.TPTips) TPTips.over();
    // Straight into the next film: the board between them would give it away.
    if (!quick && waiting.some(function(s){ return !s.cue; })){ after(scene, false); return; }
    if (quick || still()){ root.hidden = true; after(scene, quick); return; }
    root.classList.add("out");
    if (!scene.soft) impRestTaps(400);
    setTimeout(function(){
      if (now) return;
      root.hidden = true; root.classList.remove("out");
      after(scene, false);
    }, 260);
  }
  function after(scene, quick){
    sceneEl().innerHTML = "";   // a role or a word never stays in the page
    if (!quick && scene.done) scene.done();
    if (quick) waiting = waiting.filter(function(s){ if (s.cue) s.cue(); return !s.cue; });
    else next();
  }
  function next(){
    while (waiting.length && !now){ const s = waiting.shift(); if (s.cue) s.cue(); else play(s); }
  }
  // Something for the moment the films before it are over.
  function cue(fn){ if (dry) return; if (!now && !waiting.length) fn(); else waiting.push({ cue: fn }); }

  // The 3D film (impostor-3d/game.js), when this device shows it, plays behind
  // these scenes. They leave it a little more time, and tell it what is next.
  function film(){ return dry || !still() && window.Imp3D && window.Imp3D.live() ? window.Imp3D : null; }
  function untilFlip(){ const s = now && now.steps.filter(function(x){ return x.flip && x.at > now.at; })[0]; return s ? s.at - now.at : 0; }

  // ── 1. The deal ──
  let tipped = "";
  function deal(room){
    const imp = room.imp || {}, open3d = film() ? window.Imp3D.opens() : null, wait = open3d ? open3d.ms : 0;
    const scene = {
      tone: "deal", opened: false,
      html: (open3d ? '<p class="cine-line big cine-title">' + esc(open3d.place) + "</p>" : "") + '<p class="cine-kicker">' + esc(t("imp.cineRound", { round: room.round, name: impCategoryLabel(imp.categoryId, imp.categoryName) })) + '</p>' +
        '<p class="cine-line">' + esc(t(imp.count > 1 ? "imp.cineTwo" : "imp.cineOne")) + '</p>' +
        '<button type="button" class="cine-deal" aria-label="' + esc(t("imp.showCard").replace(/<[^>]*>/g, "")) + '">' + cardHTML('<div class="cine-role"></div>', "role") + '</button>' +
        '<div class="cine-under"><p class="cine-hint">' + esc(t("imp.cineTap")) + '</p></div>',
      steps: [
        { at: open3d ? open3d.clash : 0, fn: function(){ sceneEl().classList.toggle("is-title", !!open3d); } },
        { at: wait, fn: function(){ sceneEl().classList.remove("is-title"); sfx("deal"); } },
        { at: wait + 900, fn: function(){ const b = part("cine-deal"); if (b){ b.classList.add("ready"); own = impPeek(b, shown, function(up){ if (now !== scene) return false; if (scene.opened) return turnTo(up); if (up) open(); return up; }); try { b.focus({ preventScroll: true }); } catch(e){} } } },
        { at: wait + 20000, key: true, fn: function(){ away(); } }   // left alone: the board still has "Show my card"
      ],
      tap: function(e){
        if (!scene.opened){
          if (scene.next < 2){ run(scene, 0); run(scene, 1); schedule(scene, wait); return; }   // straight to the card
          if (scene.next >= 3 || still()) open();
          return;
        }
        // v2.255.0: a tap on the card turns it over and back, so nobody beside you reads it. Only "I'm ready" goes on: a tap
        // beside the card took it away from whoever hadn't read it yet.
        const on = function(q){ return e && e.target && e.target.closest && e.target.closest(q); };
        if (on(".cine-deal")){ if (!own || !own()) turnTo(!shown()); return; }
        if (on(".cine-go")) close();
      }
    };
    let own = null;
    function shown(){ const c = part("cine-card"); return !!c && c.classList.contains("is-open"); }
    function turnTo(up){ part("cine-card").classList.toggle("is-open", up); sfx("flip"); label(!up); return true; }
    function away(){ if (now !== scene) return; const left = scene.opened ? scene.openedAt + 20000 - performance.now() : 0; if (left > 0) scene.timers.push(setTimeout(away, left)); else close(); }
    function open(){
      scene.opened = true; scene.openedAt = performance.now();
      paint();
      part("cine-card").classList.add("is-open");
      sfx("flip");
      // v2.221.0 (the owner, 25 Dec 2026: "Same for everyone"): people play in
      // one room, so what is heard can't tell who the impostor is. One held
      // breath for every card, asked for by the turn, never by what is on it.
      setTimeout(function(){ if (now === scene) sfx("secret"); }, 340);
    }
    function label(down){
      const b = part("cine-deal"), s = t(down ? "imp.showCard" : "imp.hideCard").replace(/<[^>]*>/g, "");
      if (b) b.setAttribute("aria-label", down ? s : (scene.said || "") + " " + s);
    }
    function paint(){
      const rev = impState.myReveal, box = part("cine-role"), under = part("cine-under");
      if (!box || !scene.opened) return;
      const mine = rev && rev.round === (impState.room || {}).round ? rev : null;
      const key = mine ? mine.role + (mine.word || "") : "";
      if (scene.painted === key) return;
      scene.painted = key;
      // v2.255.0 (the owner, 25 Dec 2026: "prioritise the impostors being able to keep
      // their identity hidden"): one blue card for everyone. Nothing here may depend
      // on the role but the words, which impCardText writes.
      if (!mine) box.innerHTML = "<p>" + esc(t("imp.cardOnWay")) + "</p>";
      else if (mine.role === "locked") box.innerHTML = "<p>" + esc(t("imp.cardLocked")) + "</p>";
      else box.innerHTML = '<span class="imp-card-text">' + impCardHTML(impState.room, mine) + "</span>";
      scene.said = mine && mine.role !== "locked" ? impCardSay(impState.room, mine) : box.textContent;
      under.innerHTML = (mine && mine.role !== "locked" ? impCardGoal(impState.room) + '<p class="cine-turn">' + esc(t("imp.cardTurn")) + "</p>" : "") +
        '<button type="button" class="primary cine-go">' + esc(t("imp.cineReady")) + "</button>";
      again(under, "cine-in"); label(false);
    }
    // The card can land while the scene is on.
    scene.refresh = paint;
    scene.hide = function(){ close(true); };
    scene.done = function(){
      if (impCanWrite(impState.room)) yourTurn(0);
    };
    // the first round of a room begins with a line on how it is played, the second with the private marks, the third with the last note: the same for everybody
    const turn = tipped.indexOf(impState.code) === 0 ? tipped.slice(impState.code.length) : "";
    if (turn.length < 3 && window.TPTips){ tipped = impState.code + turn + "1"; TPTips.show("impostor", { two: imp.count > 1, again: turn.length }); }
    play(scene);
  }

  // ── 2. Title cards: over the board, never in the way of a tap ──
  // line, sub: a text's name, with what goes into it. read: what has to be read here, where the board underneath goes on saying the rest.
  function title(line, sub, sound, tone, read, done){
    const say2 = function(w){ return typeof w === "string" ? w : t(w[0], w[1]); }, s = { soft: true, tone: tone, done: done, words: read || [line].concat(sub ? [sub] : []),
      html: '<p class="cine-line big cine-in">' + botWords(say2(line)) + '</p><p class="cine-sub cine-in">' + (sub ? esc(say2(sub)) : "") + "</p>",
      steps: [ { at: 0, fn: function(){ sfx(sound); impRestTaps(s.steps[1].at - 100); } }, { at: 1500, key: true, fn: function(){ close(); } } ] };   // a vote locks at once, so no tap lands on a board nobody can see
    play(s);
  }

  // ── 2a. Morning: taken, saved or a peaceful night (impostor-scenes.js) ──
  // One opening for both: nobody can tell which it is, or who, before the picture opens. The same for every role, and
  // never who the Guardian is.
  function morning(room, imp, done){
    const pid = imp.taken || imp.saved;
    ImpScenes.morning(room, { pid: pid, kind: imp.taken ? "taken" : pid ? "saved" : "quiet", note: imp.taken ? impNoteLine((imp.notes || {})[pid]) : "", blank: !!imp.taken && !(imp.notes || {})[pid], first: (imp.day || 1) === 1 }, done);
  }

  // ── 3. The count: who voted for whom, one face at a time ──
  function tally(room){
    const imp = room.imp || {}, votes = imp.votes || {}, seats = impSeatedIds(room), by = {}, owed = seats.filter(function(v){ return votes[v] || !(((imp.out || {})[v] || {}).day < (imp.day || 1) || ((imp.out || {})[v] || {}).night);  }).length;
    seats.forEach(function(v){ if (votes[v]) (by[votes[v]] = by[votes[v]] || []).push(v); });
    const rows = Object.keys(by).sort(function(a, b){ return by[b].length - by[a].length || seats.indexOf(a) - seats.indexOf(b); });
    const cast = rows.reduce(function(n, id){ return n + by[id].length; }, 0), res = imp.result || {}, accused = res.accusedId, tied = res.tied || null;
    if (!cast) return;
    // Seat order, not row by row: the lead can change hands as they land.
    const order = seats.filter(function(v){ return votes[v]; }), gap = Math.min(330, 2300 / cast);
    const steps = [{ at: 0, fn: function(){ sfx("hush"); impMoment("count", { votes: votes }); } }];
    order.forEach(function(v, i){
      steps.push({ at: 500 + i * gap, fn: function(){
        const n = el().querySelector('[data-voter="' + i + '"]'); if (n) n.classList.add("on");
        sfx("vote");
      } });
    });
    const end = 500 + cast * gap + 250;
    const none = cast < owed ? ["imp.cineTallyNone", { n: owed - cast }] : null, most = tied || [accused || rows[0]];
    steps.push({ at: end, key: true, words: most.map(function(id){ return impPlayerName(room, id); }).concat(none ? [none] : []), fn: function(){
      const box = part("cine-tally");
      if (box) box.classList.add("settled");
      el().querySelectorAll(".is-accused").forEach(function(top){ top.classList.add("top"); });
      sfx("sus");
    } });
    steps.push({ at: end + 1600, key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 700, steps: steps, words: [["imp.cineVoteIn"]],
      html: '<p class="cine-line cine-in">' + esc(t("imp.cineVoteIn")) + '</p><div class="cine-tally">' + rows.map(function(id){
        return '<div class="cine-tally-row' + ((tied ? tied.indexOf(id) !== -1 : id === accused) ? " is-accused" : "") + '">' + avatarHTML((room.players || {})[id] || {}) + "<b>" + impNameHTML(room, id) + '</b><span class="cine-tally-votes">' +
          by[id].map(function(v){ return '<span data-voter="' + order.indexOf(v) + '" role="img" aria-label="' + esc(impPlayerName(room, v) + (isBotSeat(v) ? ", " + t("sd.botSign") : "")) + '">' + avatarHTML((room.players || {})[v] || {}) + "</span>"; }).join("") + "</span></div>";
      }).join("") + "</div>" + (none ? '<p class="cine-sub">' + esc(t(none[0], none[1])) + "</p>" : "")
    });
    if (tied) clash(room, tied, accused);
  }
  // ── 3a. A tie: they face off, the light goes from one to the next, rests, and falls on one. The draw was made before this
  // started and is the same everywhere; both sides look alike, so nothing here says who they are. The 3D scene can take its
  // place: the "tie" moment gives it the same people and the same turns.
  // The turns, in seconds: one each, two when only two are tied, and the second one longer, as a wheel slows down. Nobody's is
  // under 0.9 s and everybody's is the same, whoever is drawn; from six on, neighbours share one, so it never takes for ever.
  // from: who begins, the same on every screen. quick: Fast mode, and the vote on the places.
  function tiePlan(n, from, quick){
    const order = Array.from({ length: n }, function(_, i){ return (from + i) % n; }), turns = [], each = Math.ceil(n / (quick ? 3 : 5));
    let at = .9;
    for (let lap = 0; lap < (n === 2 && !quick ? 2 : 1); lap++) for (let i = 0; i < n; i += each){ const len = (quick ? .9 : 1) + lap * .25; turns.push({ at: at, len: len, who: order.slice(i, i + each) }); at += len; }
    const hit = at + (quick ? .45 : .8);   // everybody level again, not a sound: the breath before one breaks through
    return { turns: turns, hit: hit, end: hit + .6 };
  }
  function clash(room, tied, pick){
    const order = tied.slice(), fast = !impCinematic(room), plan = tiePlan(order.length, ((room.round || 0) + ((room.imp || {}).day || 1)) % order.length, fast), steps = [];
    const light = function(who){ el().querySelectorAll(".cine-duel > span").forEach(function(x, k){ x.classList.toggle("lit", who.indexOf(k) !== -1); }); };
    const at = plan.hit * 1000;
    steps.push({ at: 0, fn: function(){ sfx("sting"); impMoment("tie", { pids: order, pick: pick, plan: plan }); } });
    plan.turns.forEach(function(q){ steps.push({ at: Math.round(q.at * 1000), fn: function(){ light(q.who); sfx("heart"); } }); });
    const lull = plan.turns[plan.turns.length - 1]; steps.push({ at: Math.round((lull.at + lull.len) * 1000), fn: function(){ light([]); } });
    steps.push({ at: Math.round(at), key: true, flip: true, turn: true, words: [["imp.cineDrawn", { name: impPlayerName(room, pick) }]], fn: function(){
      light([order.indexOf(pick)]); const d = part("cine-duel"); if (d) d.classList.add("done");
      again(part("cine-flash"), "on"); again(sceneEl(), "shake"); sfx("unmask");
      say("cine-sub", t("imp.cineDrawn", { name: impPlayerName(room, pick) }));
    } });
    steps.push({ at: Math.round(at + 1300), key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 700, steps: steps, words: [["imp.cineTie"]], exact: true,   // Fast mode has fewer turns, not quicker ones
      html: '<p class="cine-line cine-in">' + esc(t("imp.cineTie")) + '</p><div class="cine-duel' + (order.length === 2 ? " two" : "") + '">' + order.map(function(pid){
        return "<span>" + avatarHTML((room.players || {})[pid] || {}) + "<b>" + impNameHTML(room, pid) + "</b></span>";
      }).join("") + '</div><p class="cine-sub"></p>'
    });
  }

  // The last moment before the card turns: not a sound, and the light on one face. The same for whoever it is.
  function hold(){ const c = part("cine-card"); if (c) c.classList.remove("tremble"); root.classList.add("held"); }

  // ── 3b. Someone is out, and the round goes on (two impostors) ──
  function banish(room, last){
    const more = film() ? 900 : 0, pid = last.accusedId, name = impPlayerName(room, pid), wolf = last.role === "impostor", left = (room.imp || {}).phase !== "results";
    const beat = function(){ sfx("heart"); again(part("cine-card"), "beat"); }, wait = more ? 1900 : 750,   // until the seat is empty
      still2 = wolf ? "imp.cineOutImpSub" : Object.keys((room.imp || {}).out || {}).some(function(o){ return room.imp.out[o].role === "impostor"; }) ? "imp.cineOutInnocentSub1" : "imp.cineOutInnocentSub";
    play({
      restUntil: performance.now() + 700,
      html: '<p class="cine-line cine-in"></p>' + cardHTML(wolf ? wolfHTML() : '<div class="cine-role cine-clear">' + avatarHTML((room.players || {})[pid] || {}) + "</div>", wolf ? "" : "role") + '<div class="cine-plate"></div><div class="cine-exit" hidden>' + impGone(avatarHTML((room.players || {})[pid] || {})) + impOutStamp() + '</div><p class="cine-sub"></p>',
      steps: [
        { at: 0, fn: function(){ sfx("hush"); } },
        { at: 60, words: [["imp.cineChose", { name: name }]], fn: function(){ say("cine-line", t("imp.cineChose", { name: name })); part("cine-plate").innerHTML = plateHTML(pid); again(part("cine-plate"), "cine-pop"); beat(); impMoment("chosen", { pid: pid, ms: untilFlip() }); } },
        { at: 1000, fn: function(){ part("cine-card").classList.add("tremble"); beat(); } },
        { at: 1500 + more, fn: hold },
        { at: 2100 + more, key: true, flip: true, turn: true, words: [[wolf ? "imp.cineOutImp" : "imp.cineInnocent", { name: name }]], fn: function(){
          root.classList.remove("held"); impMoment(wolf ? "was-impostor" : "was-innocent", { pid: pid });
          if (wolf) flip(t("imp.cineOutImp", { name: name }), "hot");
          else { const c = part("cine-card"); c.classList.remove("tremble"); c.classList.add("is-open"); sfx("flip"); setTimeout(function(){ sfx("away"); }, 300); say("cine-line", t("imp.cineInnocent", { name: name }), "cold"); }
        } },
        // The exit: they get up and go, the seat stays empty, and the word comes down on it.
        { at: 3300 + more, key: true, words: left ? [[still2]] : [], fn: function(){ if (!left) return; root.classList.add("exit"); part("cine-exit").hidden = false; if (more) impMoment("out", { pid: pid }); say("cine-sub", t(still2)); } },
        { at: 3300 + more + wait, key: true, fn: function(){ if (!left) return; part("cine-exit").classList.add("hit"); sfx("out"); again(sceneEl(), "shake"); } },
        { at: 3300 + more + (left ? wait + 1400 : 1400), key: true, fn: function(){ close(); } }
      ]
    });
  }
  // Impostor has two sides and no points: every ending says which side won, large, and leaves it standing while the
  // picture goes over to them (the owner, 26 December 2026: "either the impostors win or the civilians win").
  const SETTLE = 1600;
  function winners(room, town){ return town ? "imp.civiliansWin" : impImpostorIds((room.imp || {}).result || {}).length > 1 ? "imp.impostorsWin" : "imp.impostorWins"; }
  // The end of a round the impostors won: both faces.
  function theyWin(room, done){
    const r = (room.imp || {}).result || {}, ids = impImpostorIds(r), names = ids.map(function(p){ return impPlayerName(room, p); }).join(t("imp.nameAnd"));
    play({
      restUntil: performance.now() + 700, done: done, words: [["imp.cineTheyWere"]],
      html: '<p class="cine-line cine-in">' + esc(t("imp.cineTheyWere")) + "</p>" + cardHTML(wolfHTML()) + '<div class="cine-plate"></div><p class="cine-sub"></p>',
      steps: [
        { at: 0, fn: function(){ sfx("hush"); impMoment("hunt"); } },
        { at: 900, fn: function(){ part("cine-card").classList.add("tremble"); sfx("heart"); } },
        { at: 1900, key: true, turn: true, words: ids.map(function(p){ return impPlayerName(room, p); }), fn: function(){ impMoment("unmasked", { pids: ids }); part("cine-plate").innerHTML = ids.map(plateHTML).join(""); again(part("cine-plate"), "cine-pop"); flip(names, "hot"); } },
        { at: 3000, words: [[winners(room)]], air: 0, fn: function(){ say("cine-sub", t(winners(room)), "big"); sfx("away"); impMoment("impostors-win"); } },
        { at: 6900, air: SETTLE, key: true, fn: function(){ close(); } }
      ]
    });
  }

  // ── 4. The verdict ──
  function flip(line, tone){
    const c = part("cine-card"); if (!c) return;
    c.classList.remove("tremble"); c.classList.add("is-open");
    sfx("flip");
    const hit = function(){
      root.classList.add("danger");
      again(part("cine-flash"), "on"); again(sceneEl(), "shake");
      sfx("unmask");
      say("cine-line", line, tone);
    };
    // Its own timer, not the timeline's: a tap must not drop the hit.
    const s = now;
    if (still()) hit(); else setTimeout(function(){ if (now === s) hit(); }, 330);
  }
  function verdict(room, done){
    const r = (room.imp || {}).result || {}, away = !!r.impostorId && r.impostorId !== r.accusedId;
    const two = (room.imp || {}).count > 1, impId = r.impostorId || r.accusedId, name = impPlayerName(room, impId);
    const steps = [{ at: 0, fn: function(){ sfx("hush"); } }], chose = ["imp.cineChose", { name: impPlayerName(room, r.accusedId) }], inno = ["imp.cineInnocent", chose[1]], was = [two ? "imp.cineOutImp" : "imp.cineWas", { name: name }];
    // The count has just been shown: straight to the name.
    const counted = !!r.accusedId && Object.keys((room.imp || {}).votes || {}).length > 0;
    let at = counted ? 60 : 900;
    const beat = function(){ sfx("heart"); again(part("cine-card"), "beat"); };
    if (r.accusedId){
      steps.push({ at: at, turn: true, words: [chose], fn: function(){
        say("cine-line", t(chose[0], chose[1]));
        part("cine-plate").innerHTML = plateHTML(r.accusedId); again(part("cine-plate"), "cine-pop"); beat(); impMoment("chosen", { pid: r.accusedId, ms: untilFlip() });
      } });
      at += 1100 + (film() ? 1500 : 0);
      if (away){
        steps.push({ at: at - 550, fn: hold });
        steps.push({ at: at, key: true, flip: true, turn: true, words: [inno], fn: function(){
          root.classList.remove("held"); say("cine-line", t(inno[0], inno[1]), "cold");
          part("cine-plate").classList.add("gone"); sfx("streakLost"); impMoment("was-innocent", { pid: r.accusedId });
        } });
        steps.push({ at: at + 650, fn: function(){ part("cine-plate").insertAdjacentHTML("beforeend", impOutStamp()); sfx("out"); } });
        at += 1700;
        steps.push({ at: at, turn: true, words: [["imp.cineImpWas"]], fn: function(){ say("cine-line", t("imp.cineImpWas")); beat(); impMoment("hunt"); } });
        at += 1000;
      } else {
        steps.push({ at: at, fn: function(){ part("cine-card").classList.add("tremble"); beat(); } });
        steps.push({ at: at + 450, fn: hold });
        at += 1000;
      }
    }
    steps.push({ at: at, key: true, flip: true, turn: true, words: [was], fn: function(){
      root.classList.remove("held");
      if (away){ part("cine-plate").innerHTML = plateHTML(impId); again(part("cine-plate"), "cine-pop"); }
      flip(t(was[0], was[1]), "hot");
      impMoment(away ? "impostors-win" : "was-impostor", { pid: impId });
    } });
    const then = away ? winners(room) : "imp.cineLast";
    steps.push({ at: at + 1100, words: [[then]], fn: function(){ say("cine-sub", t(then), away ? "big" : ""); if (away) sfx("away"); } });
    steps.push({ at: at + (away ? 5400 : 2700), air: away ? SETTLE : 0, key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 700, done: done, steps: steps, words: counted ? [] : [["imp.cineVoteIn"]],
      html: '<p class="cine-line cine-in">' + (counted ? "" : esc(t("imp.cineVoteIn"))) + "</p>" + cardHTML(wolfHTML()) +
        '<div class="cine-plate"></div><p class="cine-sub"></p>'
    });
  }

  // ── 5. The last guess ──
  // What is at stake, their word, a breath, right or wrong, and then the side that won: it stands while the picture rises to
  // them, and the celebration takes over from there.
  function lastGuess(room, done){
    const r = room.imp.result, picks = (r.stealPicks || []).map(impWordLabel), pid = r.accusedId || r.impostorId, name = impPlayerName(room, pid), right = !!r.stealSuccess;
    const word = impWordLabel(r.word), whose = ["imp.cineGuess", { name: name }], stake = [impImpostorIds(r).length > 1 ? "imp.cineStake2" : "imp.cineStake"];
    const beat = function(n){ return function(){ sfx("heart"); again(part("cine-guess"), "beat"); if (n) root.classList.add("held"); }; };
    const steps = [
      { at: 0, fn: function(){ sfx("hush"); } },
      { at: 1500, key: true, turn: true, words: picks.length ? r.stealPicks : [["imp.cineNoGuess"]], fn: function(){
        const g = part("cine-guess");
        g.innerHTML = picks.length ? picks.map(function(p){ return '<span class="' + (p === word ? "is-it" : "") + impWordSize(p) + '">' + esc(p) + "</span>"; }).join("") : "<span>" + esc(t("imp.cineNoGuess")) + "</span>";
        again(g, "cine-in"); sfx("stamp"); } }
    ];
    let at = 1500;
    if (picks.length){
      steps.push({ at: at + 700, fn: beat() }, { at: at + 1350, fn: beat() }, { at: at + 1900, fn: beat(true) });
      at += 2500;
      steps.push({ at: at, key: true, turn: true, words: [[right ? "imp.cineRight" : "imp.cineWrong"]], fn: function(){
        const g = part("cine-guess"); root.classList.remove("held"); say("cine-sub", "");
        if (right){ g.classList.add("right"); root.classList.add("danger"); say("cine-line", t("imp.cineRight"), "hot"); again(part("cine-flash"), "on"); sfx("unmask"); }
        else { g.classList.add("wrong"); again(sceneEl(), "shake"); say("cine-line", t("imp.cineWrong"), "good"); sfx("stampBad"); }
      } });
      at += 1500;
    } else at += 1200;
    if (!right){
      steps.push({ at: at, key: true, turn: true, words: [["imp.cineWordWas"], r.word], fn: function(){ part("cine-guess").classList.add("gone"); say("cine-sub", ""); say("cine-line", t("imp.cineWordWas")); say("cine-word", word, impWordSize(word).trim()); sfx("stamp"); } });
      at += 1700;
    }
    steps.push({ at: at, key: true, words: [[winners(room, !right)]], fn: function(){ say("cine-sub", t(winners(room, !right)), "big " + (right ? "hot" : "good")); sfx(right ? "away" : "caught"); impMoment(right ? "guess-right" : "guess-wrong"); } });
    steps.push({ at: at + 3900, air: SETTLE, key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 500, done: done, steps: steps, words: [whose, stake],
      html: '<div class="cine-plate">' + plateHTML(pid) + '</div><p class="cine-line cine-in">' + botWords(t(whose[0], whose[1])) + "</p>" +
        '<p class="cine-guess"></p><p class="cine-word"></p><p class="cine-sub cine-in">' + esc(t(stake[0])) + "</p>"
    });
  }

  // ── 6. The results: rows rise, then the last note ──
  function results(room){
    const r = (room.imp || {}).result || {}, area = document.getElementById("impResultArea");
    if (!area || r.voided) return;
    const side = impWinners(r), won = side === (impImpostorIds(r).indexOf(impState.playerId) !== -1 ? "impostors" : "civilians");
    const rows = area.querySelectorAll(".imp-res-list li"), seat = impSeatedIds(room).indexOf(impState.playerId) !== -1;
    if (!still()) again(area, "cine-rise");
    const banner = document.getElementById("impResultBanner");
    setTimeout(function(){
      if (!impState.room || (impState.room.imp || {}).phase !== "results") return;
      sfx(side === "civilians" ? "win" : "finish");   // v2.466.0: how the round ended, the same on every phone. It went by who had won, and whoever tapped the film away first was heard before the others had seen it.
      if (side === "civilians") impMoment("innocents-win");
      if (won && seat && !still()){ again(banner, "burst"); confetti(banner); }
    }, still() ? 0 : 420 + rows.length * 110 + 380);
  }

  function confetti(from){
    if (!from || !from.animate) return;
    const b = from.getBoundingClientRect(), colors = ["#FFD24A", "#1FA2F5", "#FFFFFF", "#E8372A", "#7DE0B1"];
    for (let i = 0; i < 34; i++){
      const n = document.createElement("i"), x = b.left + b.width * (0.15 + Math.random() * 0.7), y = b.top + b.height / 2;
      n.className = "cine-confetti"; n.setAttribute("aria-hidden", "true"); n.style.background = colors[i % colors.length];
      document.body.appendChild(n);
      const dx = (Math.random() - 0.5) * 340, up = 120 + Math.random() * 200, spin = (Math.random() - 0.5) * 900;
      n.animate([
        { transform: "translate(" + x + "px," + y + "px) rotate(0deg)", opacity: 1, easing: "cubic-bezier(.1,.7,.3,1)" },
        { transform: "translate(" + (x + dx * 0.7) + "px," + (y - up) + "px) rotate(" + spin * 0.6 + "deg)", opacity: 1, offset: 0.38, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: "translate(" + (x + dx) + "px," + (y + 240) + "px) rotate(" + spin + "deg)", opacity: 0 }
      ], { duration: 1500 + Math.random() * 700, fill: "both" }).onfinish = function(){ n.remove(); };
    }
  }

  // ── The mood under a vote and a last guess: the edges close in, and a
  // heart beats at the start. The last ten seconds belong to the timer and the vote's film. ──
  let heartAt = 0, beats = 0, bedOn = false;
  function setMood(kind){
    el();
    if (mood.getAttribute("data-mood") === (kind || "")) return;
    mood.setAttribute("data-mood", kind || "");
    mood.hidden = !kind; heartAt = 0; beats = 0;
  }
  function tick(){
    const room = impState.room, imp = (room && room.status === "playing" && room.imp) || null;
    if (!!room !== bedOn || imp){ bedOn = !!room; bed(); }
    if (!imp) return;
    const at = impNowMs(), phase = imp.phase;
    const ends = phase === "vote" ? imp.voteEndsAt : phase === "steal" ? imp.stealEndsAt : phase === "clues" ? imp.turnEndsAt : phase === "night" ? (imp.quiet ? 0 : imp.nightEndsAt) : phase === "reveal" ? 0 : imp.debateEndsAt;
    const left = typeof ends === "number" ? ends - at : Infinity, last = left > 0 && left <= 10000;
    if (mood) mood.classList.toggle("fast", last);
    if (now && !now.soft) return;   // a scene has its own sound
    // The vote's last seconds have a film and a heart of their own (impostor-count.js).
    if (phase === "vote" && typeof ends === "number" && window.ImpCount){
      ImpCount.tick({ key: impState.code + ":" + (room.round || 0) + ":" + (imp.day || 1), ends: ends, fast: !impCinematic(room), still: still(), heart: function(soft){ sfx("heart", { soft: soft }); } });
      if (left <= (impCinematic(room) ? 10200 : 3200)) return;
    }
    if (phase === "vote" || phase === "steal"){
      const every = 1150, t0 = performance.now();
      if (t0 - heartAt >= every && beats < (phase === "steal" ? 8 : 5)){ heartAt = t0; beats++; sfx("heart", { soft: true }); }
    }
    // The last seconds of every other moment are struck by the timer itself (timer.js).
  }
  let ticking = null;

  // ── What changed since the last draw ──
  let last = null;
  function snap(room){
    const imp = room.imp || {}, lobby = room.status === "lobby";
    return { code: impState.code, lobby: lobby, round: room.round || 0, phase: lobby ? "lobby" : imp.phase || "clues",
      players: Object.keys(room.players || {}), day: lobby ? 0 : imp.day || 1,
      clues: lobby ? 0 : Object.keys(imp.clues || {}).length, votes: lobby ? 0 : Object.keys(imp.votes || {}).length,
      myVote: !lobby && !!(imp.votes || {})[impState.playerId], ready: lobby ? 0 : Object.keys(imp.ready || {}).length };
  }
  // How long the scenes between two moments last, for the host's page: the room waits exactly that long before the next clock
  // starts, so nobody loses time to write or to choose, and nobody waits for nothing. On the device with the longest version.
  function lasts(go){ dry = 1; try { go(); return dry + 700; } finally { dry = 0; } }
  function dayEnds(room){ return lasts(function(){ endOfDay(room); if (room.imp.phase === "night") nightfall(room); }); }
  function dawns(room, imp){ return lasts(function(){ morning(room, imp); }); }
  // The vote is over and somebody takes the stand: the count, and the draw if two or more were level.
  function counted(room){
    const s = (room.imp || {}).stand || {};
    tally(Object.assign({}, room, { imp: Object.assign({}, room.imp, { result: { accusedId: s.pid, tied: s.tied || null } }) }));
  }
  function called(room){ return lasts(function(){ counted(room); }); }
  // What everybody answered, one by one; then they walk off, or take their place again.
  function answered(room, said, wolf, sub){
    ImpScenes.verdict(room, said);
    if (said.away) ImpScenes.away(room, { pid: said.pid, wolf: wolf, note: impNoteOf(room, said.pid), blank: !impNoteOf(room, said.pid), sub: sub ? [sub] : null }); else ImpScenes.stays(room, { pid: said.pid });
  }
  function goneSub(room, wolf){ const out = (room.imp || {}).out || {}; return wolf ? "imp.cineOutImpSub" : Object.keys(out).some(function(o){ return out[o].role === "impostor"; }) || (room.imp || {}).count < 2 ? "imp.cineOutInnocentSub1" : "imp.cineOutInnocentSub"; }
  function guessOpens(room){ return lasts(function(){ answered(room, room.imp.result.said, true, "imp.cineLast"); }); }
  // How the last day ended: the count, and whoever is sent away.
  function endOfDay(room){
    if (room.imp.last.said){ answered(room, room.imp.last.said, room.imp.last.role === "impostor", goneSub(room, room.imp.last.role === "impostor")); return; }
    const imp = room.imp, past = Object.assign({}, room, { imp: Object.assign({}, imp, { day: imp.last.day, votes: imp.last.votes || {}, result: { accusedId: imp.last.accusedId, tied: imp.last.tied || null } }) });
    tally(past);
    if (imp.last.accusedId) banish(room, imp.last); else title(["imp.cineNobodyOut"], null, "hush");
  }
  function sync(room){
    if (!room || room.status === "closed") return;
    if (!ticking) ticking = setInterval(tick, 125);
    if (!loadedSounds && window.TPSfx && window.TPSfx.preloadClips){ loadedSounds = true; warmStamps(); window.TPSfx.preloadClips(Object.keys(CLIPS).map(function(k){ return CLIPS[k][0]; })); if (window.TPMusic) ["play", "vote"].forEach(function(p){ TPMusic.ready("impostor", p); }); }
    bed();
    const was = last && last.code === impState.code ? last : null, is = last = snap(room), imp = room.imp || {};
    if (window.ImpCount && was && was.phase === "vote" && is.phase !== "vote") ImpCount.over();
    // the timer of a moment that is over closes before the next scene begins
    if (window.TPTimer && was && (was.phase !== is.phase || was.day !== is.day || was.round !== is.round)) TPTimer.over({ key: [was.code, was.round, was.day, was.phase].join(":"), stay: /^(night|clues|debate|vote|stand|decide|steal)$/.test(is.phase) });
    setMood(is.phase === "night" ? "night" : is.phase === "vote" ? "vote" : is.phase === "steal" ? "steal" : "");
    if (now && now.refresh) now.refresh();
    if (!was){ if (/^(stand|decide)$/.test(is.phase) && window.ImpScenes) ImpScenes.stand({ pid: impStandPid(room) }); return; }   // the first draw is never a scene
    // who came and went
    const joined = is.players.filter(function(id){ return was.players.indexOf(id) < 0 && id !== impState.playerId; });
    const left = was.players.some(function(id){ return is.players.indexOf(id) < 0; });
    if (joined.length) sfx(room.players[joined[0]].isBot ? "bot" : "join"); else if (left) sfx("leave");
    if (is.phase === was.phase && is.round === was.round && is.day === was.day){
      if (is.clues > was.clues && is.phase === "clues") sfx("tick");   // someone has written theirs
      if (is.votes > was.votes) sfx(is.myVote && !was.myVote ? "vote" : "tick");
      if (is.ready > was.ready) sfx("ready");
      return;
    }
    // a new screen
    if (is.phase === "lobby"){ reset(true); sfx("open"); return; }
    if (is.round !== was.round || was.lobby){
      if (!was.lobby) reset(true); waiting = [];   // a page that slept through the lobby: the last round's scene ends here, or its words ran on over the new round's film
      impMoment("deal");
      if (impWatching(room, impState.playerId)) title(["imp.cineRoundOnly", { round: room.round }], impCategoryLabel(imp.categoryId, imp.categoryName), "deal");
      else deal(room);
      if (is.phase === "night") nightfall(room, true);
      return;
    }
    endTitle();
    // A new day in a round with two impostors: first how the last one ended.
    if (is.day !== was.day && imp.last){
      if (imp.last.accusedId && !imp.last.said) impMoment("banished", { pid: imp.last.accusedId });
      endOfDay(room);
      if (is.phase === "night") nightfall(room); else cue(function(){ impMoment("clues"); });
      return;
    }
    if (is.phase === "clues"){
      morning(room, imp, function(){ if (impCanWrite(impState.room)) yourTurn(0); });
      cue(function(){ impMoment("clues"); });
    }
    else if (is.phase === "debate"){ impMoment("debate"); title(["imp.cineDebate"], ["imp.cineDebateSub"], "debate"); }
    else if (is.phase === "vote"){ impMoment(is.day > 1 && is.day === imp.days ? "vote-last" : "vote"); title([impTwoHidden(imp) ? "imp.voteH2" : "imp.voteH"], ["imp.cineVoteSub"], "sting", "danger", [["imp.cineVoteSub"]]); }
    else if (is.phase === "stand" || is.phase === "decide"){
      const pid = impStandPid(room);
      if (was.phase === "vote"){ counted(room); cue(function(){ impMoment("stand", { pid: pid }); sfx("sting"); }); }
      if (is.phase === "decide") cue(function(){ impMoment("decide", { pid: pid }); sfx("sus"); });
    }
    else if (is.phase === "steal" && (imp.result || {}).said){ answered(room, imp.result.said, true, "imp.cineLast"); cue(function(){ impMoment("guess"); }); }
    else if (is.phase === "steal"){ impMoment("banished", { pid: (imp.result || {}).accusedId }); if (was.phase === "vote") tally(room); verdict(room); cue(function(){ impMoment("guess"); }); }
    else if (is.phase === "results"){
      const r = imp.result || {}, two = impImpostorIds(r).length > 1;
      if (r.voided){ reset(true); sfx("leave"); return; }
      // The results wait under the film.
      const show = function(){ if (impState.room && (impState.room.imp || {}).phase === "results") results(impState.room); };
      if (was.phase === "night"){ if (imp.taken) morning(room, imp); theyWin(room, show); }   // the night left as many impostors as others
      else if (was.phase === "steal") lastGuess(room, show);
      else if (r.said){ answered(room, r.said, impImpostorIds(r).indexOf(r.said.pid) !== -1, null); theyWin(room, show); }
      else if (r.caught) show();   // both gone without a guess: the last one left
      else {
        if (was.phase === "vote" && r.accusedId){ impMoment("banished", { pid: r.accusedId }); }
        if (was.phase === "vote") tally(room);
        if (two){ if (r.accusedId && was.phase === "vote") banish(room, { accusedId: r.accusedId, role: ((imp.out || {})[r.accusedId] || {}).role }); theyWin(room, show); }
        else verdict(room, show);
      }
    }
  }
  function nightfall(room, first){
    const imp = room.imp || {};
    cue(function(){ impMoment("night", { quiet: !!imp.quiet, first: !!first, from: imp.nightFrom || 0, calls: impNightCalls(impPartsOf(room), imp.day || 1) }); });
    title(["imp.cineNight"], imp.quiet ? impNightQuietSay(room) : ["imp.cineNightSub"], "debate", "", [["imp.cineNight"], ["imp.cineNightSub"]]);   // why a night is quiet stays on the board
  }
  function endTitle(){
    waiting = waiting.filter(function(s){ return !s.soft; });   // a title for a screen that is already gone
    if (now && (now.soft || now.tone === "deal")) close(true);
  }
  function yourTurn(ms){
    setTimeout(function(){
      if (!impState.room || !impCanWrite(impState.room)) return;
      sfx("confirm"); again(document.getElementById("impClueRow"), "cine-spot");
      if (impIsDesktop() && !now && (document.activeElement || {}).id !== "impNoteInput") document.getElementById("impClueInput").focus({ preventScroll: true });
    }, ms);
  }
  function reset(keep){
    waiting = [];
    if (now) close(true);
    if (!keep){ last = null; if (root) setMood(""); if (window.ImpCount) ImpCount.stop(); if (window.TPTimer) TPTimer.stop(); }
    bed();
  }
  document.addEventListener("visibilitychange", function(){ if (document.hidden && now && now.hide) now.hide(); });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && now && !now.soft){ e.preventDefault(); if (now.tap) close(); else onTap(e); }
  });
  // Someone else's new message, not the history.
  function chat(msgs){
    const at = impServerNow() || Date.now();
    if (msgs.some(function(m){ return !m.event && m.from !== impState.playerId && typeof m.at === "number" && at - m.at < 6000; })) sfx(msgs.some(function(m){ return m.key === "imp.qSuspect" || ImpTalk.blames(m.key); }) ? "sus" : "chat");
  }
  // A clue goes up: the page has drawn it, this gives it its sound.
  function clue(pid, n, total){
    sfx("clue");
    again(document.querySelector("#impSpot .imp-spot-face"), "cine-pop"); again(document.querySelector("#impSpot .imp-spot-clue"), "cine-in");
    const li = document.querySelectorAll("#impClueList li"); if (li.length) again(li[li.length - 1], "cine-land");
    impMoment("clue", { pid: pid, n: n, total: total });
  }
  // What the scenes in impostor-scenes.js are made with: the same stage, the same reading times, the same sounds.
  const kit = { play: play, close: close, say: say, again: again, part: part, sfx: sfx, flip: flip, cardHTML: cardHTML, wolfHTML: wolfHTML, untilFlip: untilFlip, lasts: lasts, title: title, dry: function(){ return !!dry; }, el: el, root: function(){ return el(); } };
  window.ImpCine = { kit: kit, sync: sync, called: called, guessOpens: guessOpens, tiePlan: tiePlan, dayEnds: dayEnds, dawns: dawns, clue: clue, reset: reset, chat: chat, sfx: sfx, bed: bed, arrive: arrive, busy: function(){ return !!now && !now.soft; }, playing: function(){ return !!now; } };
})();
