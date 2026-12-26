/* impostor-cine.js — Impostor's film: scenes, suspense and sound.
   ─────────────────────────────────────────────────────────────
   The owner, 24 Dec 2026: the journey should stay "concise, enjoyable, starts
   and ends satisfyingly, and uses satisfying sound… and triple AAA
   animation", and the game should be "cinematic in approach".

   The page (impostor.html) decides what is true; this file only decides
   how it is shown. The page calls ImpCine.sync(room) after every draw,
   and this file compares it with the last one:
     a round starts   → the deal: your card, face down, tap to turn it
     night, morning   → a title card, and in the morning who was silenced
     a clue is shown  → its sound (the page itself draws it large)
     someone is out   → the count, then who they were, and the round goes on
     debate, vote     → a title card that never takes a tap
     a tied vote      → the clash: the tied players face off, and the draw
     the vote is over → the count, then the verdict: the room's choice, the wolf
     a last guess     → the guess, then the word
     the results      → the points count up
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
    try { document.fonts.load("40px " + getComputedStyle(document.documentElement).getPropertyValue("--font-comic"), t("imp.outTag") + t("imp.silencedTag") + "OUTSILENCED").catch(function(){}); } catch(e){}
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
    const part = ["night", "clues", "reveal", "debate"].indexOf(phase) !== -1 ? "play" : phase === "vote" || phase === "steal" ? "vote" : plays() ? "calm" : "";
    const behind = (now && !now.soft) || !!(window.ImpNarrator && ImpNarrator.speaking()) || podium();
    TPMusic.now(part ? { of: "impostor", scene: part, behind: behind } : null);
  }
  // Not now for the 3D background's news (backdrop.js): only outside a round, or
  // once its results stand and the podium is over. It says nothing about roles.
  window.__tpPrizeWait = function(){
    const room = impState.room; if (!room) return false;
    return !!now || podium() || room.status === "starting" || (room.status === "playing" && ((room.imp || {}).phase !== "results" || impState.bankKey !== impState.code + ":" + room.round));
  };
  // Called once, when the page is ready: did they come by Play?
  function arrive(){
    if (window.TPMusic && TPMusic.arrive()) playNow = true;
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
  let now = null, waiting = [];
  function play(scene){
    // A game ended early or a fast bot can bring the next scene while one
    // is on: it waits its turn.
    if (now){ waiting.push(scene); return; }
    el();
    now = scene;
    scene.timers = []; scene.next = 0;
    // Fast mode: the same scenes, cut quicker. The card still waits for its tap.
    if (!scene.paced && scene.tone !== "deal" && impState.room && !impCinematic(impState.room)) scene.steps.forEach(function(st){ st.at = Math.round(st.at * .62); });
    scene.paced = true;
    root.className = "cine" + (scene.soft ? " soft" : " solid") + (scene.tone ? " " + scene.tone : "") + (still() ? " still" : "");
    sceneEl().className = "cine-scene";   // an opening left early must not hide the next scene's words
    sceneEl().innerHTML = scene.html;
    root.hidden = false;
    if (!scene.soft && document.activeElement && document.activeElement.blur && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) document.activeElement.blur();
    schedule(scene, 0);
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
  function cue(fn){ if (!now && !waiting.length) fn(); else waiting.push({ cue: fn }); }

  // The 3D film (impostor-3d/game.js), when this device shows it, plays behind
  // these scenes. They leave it a little more time, and tell it what is next.
  function film(){ return !still() && window.Imp3D && window.Imp3D.live() ? window.Imp3D : null; }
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
        { at: wait + 900, fn: function(){ const b = part("cine-deal"); if (b){ b.classList.add("ready"); try { b.focus({ preventScroll: true }); } catch(e){} } } },
        { at: wait + 20000, key: true, fn: function(){ close(); } }   // left alone: the board still has "Show my card"
      ],
      tap: function(e){
        if (!scene.opened){
          if (scene.next < 2){ run(scene, 0); run(scene, 1); schedule(scene, wait); return; }   // straight to the card
          if (scene.next >= 3 || still()) open();
          return;
        }
        // v2.255.0: a tap on the card turns it over and back, so nobody beside you reads it; a tap anywhere else goes on.
        if (e && e.target && e.target.closest && e.target.closest(".cine-deal")){
          const down = part("cine-card").classList.toggle("is-open") === false;
          sfx("flip"); label(down); return;
        }
        if (performance.now() > scene.openedAt + 700) close();
      }
    };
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
      if (b) b.setAttribute("aria-label", down ? s : (part("cine-role").textContent || "") + " " + s);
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
      else box.innerHTML = '<p class="imp-card-text">' + impCardHTML(impCardText(impState.room, mine)) + "</p>";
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
    // the first round of a room begins with a line on how it is played, the second with the private marks: the same for everybody
    const turn = tipped.indexOf(impState.code) === 0 ? tipped.slice(impState.code.length) : "";
    if (turn.length < 2 && window.TPTips){ tipped = impState.code + turn + "1"; TPTips.show("impostor", { two: imp.count > 1, again: turn === "1" }); }
    play(scene);
  }

  // ── 2. Title cards: over the board, never in the way of a tap ──
  function title(line, sub, sound, tone){
    impRestTaps(1400);   // a vote locks at once, so no tap lands on a board nobody can see
    play({
      soft: true, tone: tone,
      html: '<p class="cine-line big cine-in">' + botWords(line) + '</p><p class="cine-sub cine-in">' + esc(sub) + "</p>",
      steps: [ { at: 0, fn: function(){ sfx(sound); } }, { at: 1500, key: true, fn: function(){ close(); } } ]
    });
  }

  // ── 2a. Morning: who was silenced (v2.471.0) ──
  // Nothing says who until the film's camera is on them (impostor-3d/film.js hangs its bubble up
  // 2.1 s in); then the night falls on their face and the word comes down like a stamp. One sound,
  // on that beat, on every device. The same for every role: an impostor is never the one.
  const DAWN_HIT = 2100;
  function dawn(room, pid){
    impRestTaps(DAWN_HIT + 1500);
    play({
      soft: true, tone: "sealed",   // the board underneath already knows who: nothing shines through before the hit
      html: '<p class="cine-line big cine-in">' + esc(t("imp.cineDawnComes")) + '</p><div class="cine-hush" hidden>' + impHushed(avatarHTML((room.players || {})[pid] || {})) + impHushStamp() + '</div><p class="cine-sub cine-in">' + esc(t("imp.cineDawnMissing")) + "</p>",
      steps: [
        { at: DAWN_HIT, key: true, fn: function(){
          root.classList.remove("sealed");
          const who = part("cine-line"); who.innerHTML = botWords(t(impByWhom(room.imp, "imp.cineDawnWho", "imp.cineDawnWhoOne"), { name: impPlayerName(room, pid) })); who.classList.remove("big"); part("cine-hush").hidden = false;
          sfx("sus"); again(sceneEl(), "shake"); say("cine-sub", t("imp.cineDawnSub"));
        } },
        { at: DAWN_HIT + 1900, key: true, fn: function(){ close(); } }
      ]
    });
  }

  // ── 3. The count: who voted for whom, one face at a time ──
  function tally(room){
    const imp = room.imp || {}, votes = imp.votes || {}, seats = impSeatedIds(room), by = {}, owed = seats.filter(function(v){ return votes[v] || !(((imp.out || {})[v] || {}).day < (imp.day || 1) || imp.silenced === v); }).length;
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
    steps.push({ at: end, key: true, fn: function(){
      const box = part("cine-tally");
      if (box) box.classList.add("settled");
      el().querySelectorAll(".is-accused").forEach(function(top){ top.classList.add("top"); });
      sfx("sus");
    } });
    steps.push({ at: end + 1000, key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 700, steps: steps,
      html: '<p class="cine-line cine-in">' + esc(t("imp.cineVoteIn")) + '</p><div class="cine-tally">' + rows.map(function(id){
        return '<div class="cine-tally-row' + ((tied ? tied.indexOf(id) !== -1 : id === accused) ? " is-accused" : "") + '">' + avatarHTML((room.players || {})[id] || {}) + "<b>" + impNameHTML(room, id) + '</b><span class="cine-tally-votes">' +
          by[id].map(function(v){ return '<span data-voter="' + order.indexOf(v) + '" role="img" aria-label="' + esc(impPlayerName(room, v) + (isBotSeat(v) ? ", " + t("sd.botSign") : "")) + '">' + avatarHTML((room.players || {})[v] || {}) + "</span>"; }).join("") + "</span></div>";
      }).join("") + "</div>" + (cast < owed ? '<p class="cine-sub">' + esc(t("imp.cineTallyNone", { n: owed - cast })) + "</p>" : "")
    });
    if (tied) clash(room, tied, accused);
  }
  // ── 3a. A tie: they face off, the light jumps between them, and stops on
  // one. The draw was made before this started and is the same everywhere;
  // both sides look alike, so nothing here says who they are. The 3D scene can
  // take its place: it gets the same three things from the "tie" moment.
  function clash(room, tied, pick){
    const n = tied.length, order = tied.slice(), base = Math.max(8, n * 3), hops = base - base % n + order.indexOf(pick), steps = [];
    const light = function(i){ el().querySelectorAll(".cine-duel > span").forEach(function(x, k){ x.classList.toggle("lit", k === i); }); };
    let at = 950;
    steps.push({ at: 0, fn: function(){ sfx("sting"); impMoment("tie", { pids: order, pick: pick, ms: untilFlip() }); } });
    for (let i = 0; i <= hops; i++){
      const k = i % n;
      steps.push({ at: Math.round(at), fn: function(){ light(k); sfx("tick"); } });
      at += 70 + 210 * Math.pow(i / hops, 2.4);
    }
    steps.push({ at: Math.round(at + 80), key: true, flip: true, fn: function(){
      light(order.indexOf(pick)); const d = part("cine-duel"); if (d) d.classList.add("done");
      again(part("cine-flash"), "on"); again(sceneEl(), "shake"); sfx("unmask");
      say("cine-sub", t("imp.cineDrawn", { name: impPlayerName(room, pick) }));
    } });
    steps.push({ at: Math.round(at + 1300), key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 700, steps: steps,
      html: '<p class="cine-line cine-in">' + esc(t("imp.cineTie")) + '</p><div class="cine-duel' + (n === 2 ? " two" : "") + '">' + order.map(function(pid){
        return "<span>" + avatarHTML((room.players || {})[pid] || {}) + "<b>" + impNameHTML(room, pid) + "</b></span>";
      }).join("") + '</div><p class="cine-sub"></p>'
    });
  }

  // The last moment before the card turns: not a sound, and the light on one face. The same for whoever it is.
  function hold(){ const c = part("cine-card"); if (c) c.classList.remove("tremble"); root.classList.add("held"); }

  // ── 3b. Someone is out, and the round goes on (two impostors) ──
  function banish(room, last){
    const more = film() ? 900 : 0, pid = last.accusedId, name = impPlayerName(room, pid), wolf = last.role === "impostor", left = (room.imp || {}).phase !== "results";
    const beat = function(){ sfx("heart"); again(part("cine-card"), "beat"); }, wait = more ? 1900 : 750;   // until the seat is empty
    play({
      restUntil: performance.now() + 700,
      html: '<p class="cine-line cine-in"></p>' + cardHTML(wolf ? wolfHTML() : '<div class="cine-role cine-clear">' + avatarHTML((room.players || {})[pid] || {}) + "</div>", wolf ? "" : "role") + '<div class="cine-plate"></div><div class="cine-exit" hidden>' + impGone(avatarHTML((room.players || {})[pid] || {})) + impOutStamp() + '</div><p class="cine-sub"></p>',
      steps: [
        { at: 0, fn: function(){ sfx("hush"); } },
        { at: 60, fn: function(){ say("cine-line", t("imp.cineChose", { name: name })); part("cine-plate").innerHTML = plateHTML(pid); again(part("cine-plate"), "cine-pop"); beat(); impMoment("chosen", { pid: pid, ms: untilFlip() }); } },
        { at: 1000, fn: function(){ part("cine-card").classList.add("tremble"); beat(); } },
        { at: 1500 + more, fn: hold },
        { at: 2100 + more, key: true, flip: true, fn: function(){
          root.classList.remove("held"); impMoment(wolf ? "was-impostor" : "was-innocent", { pid: pid });
          if (wolf) flip(t("imp.cineOutImp", { name: name }), "hot");
          else { const c = part("cine-card"); c.classList.remove("tremble"); c.classList.add("is-open"); sfx("flip"); setTimeout(function(){ sfx("away"); }, 300); say("cine-line", t("imp.cineInnocent", { name: name }), "cold"); }
        } },
        // The exit: they get up and go, the seat stays empty, and the word comes down on it.
        { at: 3300 + more, key: true, fn: function(){ if (!left) return; root.classList.add("exit"); part("cine-exit").hidden = false; if (more) impMoment("out", { pid: pid }); say("cine-sub", t(wolf ? "imp.cineOutImpSub" : (Object.keys((room.imp || {}).out || {}).some(function(o){ return room.imp.out[o].role === "impostor"; }) ? "imp.cineOutInnocentSub1" : "imp.cineOutInnocentSub"))); } },
        { at: 3300 + more + wait, key: true, fn: function(){ if (!left) return; part("cine-exit").classList.add("hit"); sfx("out"); again(sceneEl(), "shake"); if (pid === impState.playerId) say("cine-sub", t("imp.cineOutYou")); } },
        { at: 3300 + more + (left ? wait + 1400 : 1400), key: true, fn: function(){ close(); } }
      ]
    });
  }
  // The end of a round the impostors won: both faces.
  function theyWin(room, done){
    const r = (room.imp || {}).result || {}, ids = impImpostorIds(r), names = ids.map(function(p){ return impPlayerName(room, p); }).join(t("imp.nameAnd"));
    play({
      restUntil: performance.now() + 700, done: done,
      html: '<p class="cine-line cine-in">' + esc(t("imp.cineTheyWere")) + "</p>" + cardHTML(wolfHTML()) + '<div class="cine-plate"></div><p class="cine-sub"></p>',
      steps: [
        { at: 0, fn: function(){ sfx("hush"); impMoment("hunt"); } },
        { at: 900, fn: function(){ part("cine-card").classList.add("tremble"); sfx("heart"); } },
        { at: 1900, key: true, fn: function(){ impMoment("unmasked", { pids: ids }); part("cine-plate").innerHTML = ids.map(plateHTML).join(""); again(part("cine-plate"), "cine-pop"); flip(names, "hot"); } },
        { at: 3000, fn: function(){ say("cine-sub", t("imp.cineAway")); sfx("away"); impMoment("impostors-win"); } },
        { at: film() ? 6400 : 4800, key: true, fn: function(){ close(); } }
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
    const steps = [{ at: 0, fn: function(){ sfx("hush"); } }];
    // The count has just been shown: straight to the name.
    const counted = !!r.accusedId && Object.keys((room.imp || {}).votes || {}).length > 0;
    let at = counted ? 60 : 900;
    const beat = function(){ sfx("heart"); again(part("cine-card"), "beat"); };
    if (r.accusedId){
      steps.push({ at: at, fn: function(){
        say("cine-line", t("imp.cineChose", { name: impPlayerName(room, r.accusedId) }));
        part("cine-plate").innerHTML = plateHTML(r.accusedId); again(part("cine-plate"), "cine-pop"); beat(); impMoment("chosen", { pid: r.accusedId, ms: untilFlip() });
      } });
      at += 1100 + (film() ? 1500 : 0);
      if (away){
        steps.push({ at: at - 550, fn: hold });
        steps.push({ at: at, key: true, flip: true, fn: function(){
          root.classList.remove("held"); say("cine-line", t("imp.cineInnocent", { name: impPlayerName(room, r.accusedId) }), "cold");
          part("cine-plate").classList.add("gone"); sfx("streakLost"); impMoment("was-innocent", { pid: r.accusedId });
        } });
        steps.push({ at: at + 650, fn: function(){ part("cine-plate").insertAdjacentHTML("beforeend", impOutStamp()); sfx("out"); } });
        at += 1700;
        steps.push({ at: at, fn: function(){ say("cine-line", t("imp.cineImpWas")); beat(); impMoment("hunt"); } });
        at += 1000;
      } else {
        steps.push({ at: at, fn: function(){ part("cine-card").classList.add("tremble"); beat(); } });
        steps.push({ at: at + 450, fn: hold });
        at += 1000;
      }
    }
    steps.push({ at: at, key: true, flip: true, fn: function(){
      root.classList.remove("held");
      if (away){ part("cine-plate").innerHTML = plateHTML(impId); again(part("cine-plate"), "cine-pop"); }
      flip(t(two ? "imp.cineOutImp" : "imp.cineWas", { name: name }), "hot");
      impMoment(away ? "impostors-win" : "was-impostor", { pid: impId });
    } });
    steps.push({ at: at + 1100, fn: function(){ say("cine-sub", t(away ? "imp.cineAway" : "imp.cineLast", { name: name })); if (away) sfx("away"); } });
    steps.push({ at: at + (away && film() ? 5400 : 2700), key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 700, done: done, steps: steps,
      html: '<p class="cine-line cine-in">' + (counted ? "" : esc(t("imp.cineVoteIn"))) + "</p>" + cardHTML(wolfHTML()) +
        '<div class="cine-plate"></div><p class="cine-sub"></p>'
    });
  }

  // ── 5. The last guess ──
  function lastGuess(room, done){
    const r = room.imp.result, picks = (r.stealPicks || []).map(impWordLabel), who = r.accusedId || r.impostorId, name = impPlayerName(room, who);
    const word = impWordLabel(r.word);
    const steps = [
      { at: 0, fn: function(){ sfx("hush"); } },
      { at: 700, fn: function(){ 
        const g = part("cine-guess");
        g.innerHTML = picks.length ? picks.map(function(p, i){ return '<span class="' + (p === word ? "is-it" : "") + impWordSize(p) + '">' + esc(p) + "</span>"; }).join("") : "<span>" + esc(t("imp.cineNoGuess")) + "</span>";
        again(g, "cine-in"); sfx("stamp"); } },
      { at: 1500, fn: function(){ sfx("heart"); } },
      { at: 2300, key: true, fn: function(){
        const g = part("cine-guess"); if (r.stealSuccess) impMoment("guess-right");
        if (r.stealSuccess){ g.classList.add("right"); root.classList.add("danger"); say("cine-line", t("imp.cineRight"), "hot"); again(part("cine-flash"), "on"); sfx("unmask"); }
        else { g.classList.add(picks.length ? "wrong" : "gone"); again(sceneEl(), "shake"); say("cine-line", t(picks.length ? "imp.cineWrong" : "imp.cineNoGuess"), "good"); sfx("stampBad"); }
      } }
    ];
    if (r.stealSuccess) steps.push({ at: 4300, key: true, fn: function(){ close(); } });
    else {
      steps.push({ at: 3300, key: true, fn: function(){ say("cine-line", t("imp.cineWordWas")); say("cine-word", word, impWordSize(word).trim()); sfx("caught"); impMoment("guess-wrong"); } });
      steps.push({ at: 5200, key: true, fn: function(){ close(); } });
    }
    play({
      restUntil: performance.now() + 500, done: done, steps: steps,
      html: '<div class="cine-plate">' + plateHTML(who) + '</div><p class="cine-line cine-in">' + botWords(t("imp.cineGuess", { name: name })) + "</p>" +
        '<p class="cine-guess"></p><p class="cine-word"></p>'
    });
  }

  // ── 6. The results: rows rise, points count, then the last note ──
  function results(room){
    const r = (room.imp || {}).result || {}, area = document.getElementById("impResultArea");
    if (!area || r.voided) return;
    const me = impState.playerId, won = impImpostorIds(r).indexOf(me) !== -1 ? (!r.caught || r.stealSuccess) : r.caught && !r.stealSuccess;
    const rows = area.querySelectorAll(".imp-res-pts");
    const seat = (r.points || {})[me] !== undefined;
    if (!still()) again(area, "cine-rise");
    rows.forEach(function(n, i){
      const to = Number(n.getAttribute("data-pts")) || 0, final = n.textContent;
      if (still() || !to) return;
      const begin = performance.now() + 250 + i * 110, len = 520;
      n.textContent = t("imp.resultPts", { n: 0 });
      const step = function(at){
        if (!n.isConnected) return;
        const k = Math.min(1, Math.max(0, (at - begin) / len));
        if (k >= 1){ n.textContent = final; again(n, "cine-pop"); sfx("tick"); return; }
        n.textContent = t("imp.resultPts", { n: Math.round(to * (1 - Math.pow(1 - k, 3))) });
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const banner = document.getElementById("impResultBanner");
    setTimeout(function(){
      if (!impState.room || (impState.room.imp || {}).phase !== "results") return;
      sfx(r.caught && !r.stealSuccess ? "win" : "finish");   // v2.466.0: how the round ended, the same on every phone. It went by who had won, and whoever tapped the film away first was heard before the others had seen it.
      if (r.caught) impMoment("innocents-win");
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
  function sync(room){
    if (!room || room.status === "closed") return;
    if (!ticking) ticking = setInterval(tick, 125);
    if (!loadedSounds && window.TPSfx && window.TPSfx.preloadClips){ loadedSounds = true; warmStamps(); window.TPSfx.preloadClips(Object.keys(CLIPS).map(function(k){ return CLIPS[k][0]; })); if (window.TPMusic) ["play", "vote"].forEach(function(p){ TPMusic.ready("impostor", p); }); }
    bed();
    const was = last && last.code === impState.code ? last : null, is = last = snap(room), imp = room.imp || {};
    if (window.ImpCount && was && was.phase === "vote" && is.phase !== "vote") ImpCount.over();
    // the timer of a moment that is over closes before the next scene begins
    if (window.TPTimer && was && (was.phase !== is.phase || was.day !== is.day || was.round !== is.round)) TPTimer.over({ key: [was.code, was.round, was.day, was.phase].join(":"), stay: /^(night|clues|debate|vote|steal)$/.test(is.phase) });
    setMood(is.phase === "night" ? "night" : is.phase === "vote" ? "vote" : is.phase === "steal" ? "steal" : "");
    if (now && now.refresh) now.refresh();
    if (!was) return;   // the first draw is never a scene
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
      waiting = [];
      impMoment("deal");
      if (impWatching(room, impState.playerId)) title(t("imp.cineRoundOnly", { round: room.round }), impCategoryLabel(imp.categoryId, imp.categoryName), "deal");
      else deal(room);
      if (is.phase === "night") nightfall(room, true);
      return;
    }
    endTitle();
    // A new day in a round with two impostors: first how the last one ended.
    if (is.day !== was.day && imp.last){
      const past = Object.assign({}, room, { imp: Object.assign({}, imp, { day: imp.last.day, silenced: imp.last.silenced || null, votes: imp.last.votes || {}, result: { accusedId: imp.last.accusedId, tied: imp.last.tied || null } }) });
      tally(past);
      if (imp.last.accusedId){ impMoment("banished", { pid: imp.last.accusedId }); banish(room, imp.last); } else title(t("imp.cineNobodyOut"), "", "hush");
      if (is.phase === "night") nightfall(room); else cue(function(){ impMoment("clues"); });
      return;
    }
    if (is.phase === "clues"){
      const pid = imp.silenced;
      impMoment(pid ? "morning" : "morning-quiet", pid ? { pid: pid } : {});
      if (pid) dawn(room, pid); else title(t("imp.cineDawnQuiet"), t("imp.cineDawnQuietSub"), "reveal");
      cue(function(){ impMoment("clues"); });
      if (impCanWrite(room)) yourTurn(pid ? DAWN_HIT + 1700 : 1700);
    }
    else if (is.phase === "debate"){ impMoment("debate"); title(t("imp.cineDebate"), t("imp.cineDebateSub"), "debate"); }
    else if (is.phase === "vote"){ impMoment(is.day > 1 && is.day === imp.days ? "vote-last" : "vote"); title(t(impTwoHidden(imp) ? "imp.voteH2" : "imp.voteH"), t("imp.cineVoteSub"), "sting", "danger"); }
    else if (is.phase === "steal"){ impMoment("banished", { pid: (imp.result || {}).accusedId }); if (was.phase === "vote") tally(room); verdict(room); cue(function(){ impMoment("guess"); }); }
    else if (is.phase === "results"){
      const r = imp.result || {}, two = impImpostorIds(r).length > 1;
      if (r.voided){ reset(true); sfx("leave"); return; }
      // Points wait under the film, and count once it has gone.
      const show = function(){ if (impState.room && (impState.room.imp || {}).phase === "results") results(impState.room); };
      if (was.phase === "steal") lastGuess(room, show);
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
    cue(function(){ impMoment("night", { quiet: !!imp.quiet, first: !!first, from: imp.nightFrom || 0 }); });
    title(t("imp.cineNight"), t(imp.quiet ? "imp.nightQuiet" : "imp.cineNightSub", { min: IMP_SILENCE_MIN }), "debate");
  }
  function endTitle(){
    waiting = waiting.filter(function(s){ return !s.soft; });   // a title for a screen that is already gone
    if (now && (now.soft || now.tone === "deal")) close(true);
  }
  function yourTurn(ms){
    setTimeout(function(){
      if (!impState.room || !impCanWrite(impState.room)) return;
      sfx("confirm"); again(document.getElementById("impClueRow"), "cine-spot");
      if (impIsDesktop() && !now) document.getElementById("impClueInput").focus({ preventScroll: true });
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
    if (msgs.some(function(m){ return !m.event && m.from !== impState.playerId && typeof m.at === "number" && at - m.at < 6000; })) sfx(msgs.some(function(m){ return m.key === "imp.qSuspect" || /^imp\.botSuspect/.test(m.key || ""); }) ? "sus" : "chat");
  }
  // A clue goes up: the page has drawn it, this gives it its sound.
  function clue(pid, n, total){
    sfx("clue");
    again(document.querySelector("#impSpot .imp-spot-face"), "cine-pop"); again(document.querySelector("#impSpot .imp-spot-clue"), "cine-in");
    const li = document.querySelectorAll("#impClueList li"); if (li.length) again(li[li.length - 1], "cine-land");
    impMoment("clue", { pid: pid, n: n, total: total });
  }
  window.ImpCine = { sync: sync, clue: clue, reset: reset, chat: chat, sfx: sfx, bed: bed, arrive: arrive, busy: function(){ return !!now && !now.soft; } };
})();
