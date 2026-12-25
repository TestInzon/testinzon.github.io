/* impostor-cine.js — Impostor's film: scenes, suspense and sound.
   ─────────────────────────────────────────────────────────────
   The owner, 24 Dec 2026: the journey should stay "concise, enjoyable, starts
   and ends satisfyingly, and uses satisfying sound… and triple AAA
   animation", and the game should be "cinematic in approach".

   The page (impostor.html) decides what is true; this file only decides
   how it is shown. The page calls ImpCine.sync(room) after every draw,
   and this file compares it with the last one:
     a round starts   → the deal: your card, face down, tap to turn it
     debate, vote, tie → a title card that never takes a tap
     the vote is over → the count, then the verdict: the room's choice, the wolf
     a last guess     → the guess, then the word
     the results      → the points count up
   Rules it keeps:
     · it never starts on a first draw (a refresh or a late joiner lands
       straight on the board), and a round is never held up by it: the
       board underneath is already live, and any tap moves a scene on;
     · the role and the word are drawn only after the player's own tap,
       and go away when the tab is hidden;
     · motion is transform and opacity only, and reduced motion gets the
       same scenes as clean cuts;
     · every sound goes through sfx.js, so its switch and volume hold.  */
(function(){
  "use strict";
  const IMP_CARD_FRONT = "assets/cards/impostor-front-group.webp";
  const IMP_CARD_BACK = "assets/cards/impostor-back-wolf-smirk.webp";
  [IMP_CARD_FRONT, IMP_CARD_BACK].forEach(function(src){ const img = new Image(); img.src = src; });

  // Its own recordings (v2.130.0, the owner: suspicious sounds, "detective
  // vibes", "hiding vibes"), made for this game by code. Until one has
  // loaded, the drawn sound of the same moment plays instead.
  const CLIPS = { deal: ["imp-deal", .8], flip: ["imp-flip", .8], reveal: ["imp-word", .7], sting: ["imp-sting", .8], debate: ["imp-debate", .8], hush: ["imp-hush", .75],
    unmask: ["imp-unmask", .95], heart: ["imp-heart", .8], clue: ["imp-clue", .6, "stamp"], sus: ["imp-sus", .75, "sting"], vote: ["imp-vote", .7, "stamp"], ready: ["imp-ready", .7, "ready"], away: ["imp-away", .8, "streakLost"], caught: ["imp-caught", .8, "win"] };
  // Each loop's length in seconds, exactly as made (tools/impostor-sounds.py).
  const BEDS = { "imp-bed": 20, "imp-bed-vote": 12 };
  let loadedSounds = false;
  function sfx(name, opts){
    const S = window.TPSfx, c = CLIPS[name]; if (!S) return;
    try {
      if (c && S.clipReady && S.clipReady(c[0])) S.clip(c[0], { gain: c[1] * (opts && opts.soft ? .6 : 1) });
      else S.play((c && c[2]) || name, opts);
    } catch(e){}
  }
  // The suspense under a round: tiptoe and plucked bass while the clues and
  // the debate run, a clock and a low string while the room votes. It steps
  // back behind a scene.
  function bed(){
    const S = window.TPSfx, btn = document.getElementById("impMuteBtn");
    const muted = musicPrefMuted() || !musicPrefEnabled();
    if (btn){ btn.setAttribute("aria-pressed", muted ? "true" : "false"); btn.classList.toggle("hidden", !musicPrefEnabled()); }
    if (!S || !S.bed) return;
    const room = impState.room, phase = room && room.status === "playing" ? (room.imp || {}).phase : "";
    const name = phase === "clues" || phase === "debate" ? "imp-bed" : phase === "vote" || phase === "steal" ? "imp-bed-vote" : "";
    S.bed(name, muted ? 0 : musicPrefVolume() * (now && !now.soft ? .12 : .35), BEDS[name]);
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
    n.textContent = text; n.className = cls + (tone ? " " + tone : "");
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
    return avatarHTML(p) + "<b>" + esc(impPlayerName(impState.room, pid)) + "</b>";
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
    root.className = "cine" + (scene.soft ? " soft" : " solid") + (scene.tone ? " " + scene.tone : "") + (still() ? " still" : "");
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
    // Straight into the next film: the board between them would give it away.
    if (!quick && waiting.length){ after(scene, false); return; }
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
    if (!quick && waiting.length && !now) play(waiting.shift());
  }

  // ── 1. The deal ──
  function deal(room){
    const imp = room.imp || {}, first = imp.turnPid === impState.playerId;
    const scene = {
      tone: "deal", opened: false,
      html: '<p class="cine-kicker">' + esc(t("imp.cineRound", { round: room.round, name: impCategoryLabel(imp.categoryId, imp.categoryName) })) + '</p>' +
        '<p class="cine-line">' + esc(t("imp.cineOne")) + '</p>' +
        '<button type="button" class="cine-deal" aria-label="' + esc(t("imp.showCard").replace(/<[^>]*>/g, "")) + '">' + cardHTML('<div class="cine-role"></div>', "role") + '</button>' +
        '<div class="cine-under"><p class="cine-hint">' + esc(t("imp.cineTap")) + '</p></div>',
      steps: [
        { at: 0, fn: function(){ sfx("deal"); } },
        { at: 900, fn: function(){ const b = part("cine-deal"); if (b){ b.classList.add("ready"); try { b.focus({ preventScroll: true }); } catch(e){} } } },
        { at: 20000, key: true, fn: function(){ close(); } }   // left alone: the board still has "Show my card"
      ],
      tap: function(){
        if (!scene.opened){ if (scene.next >= 2 || still()) open(); return; }
        if (performance.now() > scene.openedAt + 700) close();
      }
    };
    function open(){
      scene.opened = true; scene.openedAt = performance.now();
      paint();
      part("cine-card").classList.add("is-open");
      sfx("flip");
    }
    function paint(){
      const rev = impState.myReveal, box = part("cine-role"), under = part("cine-under");
      if (!box || !scene.opened) return;
      const mine = rev && rev.round === (impState.room || {}).round ? rev : null;
      const key = mine ? mine.role + (mine.word || "") : "";
      if (scene.painted === key) return;
      scene.painted = key;
      const wolf = !!mine && mine.role === "impostor";
      part("back").className = "cine-face back role" + (wolf ? " wolf" : "");
      root.classList.toggle("danger", wolf);
      if (!mine) box.innerHTML = "<p>" + esc(t("imp.cardOnWay")) + "</p>";
      else if (mine.role === "locked") box.innerHTML = "<p>" + esc(t("imp.cardLocked")) + "</p>";
      else if (wolf) box.innerHTML = wolfHTML();
      else box.innerHTML = t("imp.theWordIs") + '<p class="cine-word">' + esc(impWordLabel(mine.word)) + "</p>";
      if (mine && mine.role !== "locked") setTimeout(function(){ if (now === scene) sfx(wolf ? "sting" : "reveal"); }, still() ? 0 : 340);
      under.innerHTML = (wolf ? t("imp.youAreImpRole") + t("imp.youAreImpNote") : mine && mine.role === "faithful" ? t("imp.faithfulNote") : "") +
        '<p class="cine-turn">' + esc(turnLine()) + '</p><button type="button" class="primary cine-go">' + esc(t("imp.cineReady")) + "</button>";
      again(under, "cine-in");
    }
    function turnLine(){
      const i = (impState.room || {}).imp || {};
      if (i.phase !== "clues" || !i.turnPid) return "";
      if (i.turnPid !== impState.playerId) return t("imp.cineFirst", { name: impPlayerName(impState.room, i.turnPid) });
      return t(first ? "imp.cineYouFirst" : "imp.cineYouNow");
    }
    // The card can land, or the turn come round, while the scene is on.
    scene.refresh = function(){ paint(); const n = part("cine-turn"); if (n) n.textContent = turnLine(); };
    scene.hide = function(){ close(true); };
    scene.done = function(){
      const i = (impState.room || {}).imp || {};
      if (i.phase === "clues" && i.turnPid === impState.playerId){ yourTurn(0); if (impIsDesktop()) $("impClueInput").focus({ preventScroll: true }); }
    };
    play(scene);
  }

  // ── 2. Title cards: over the board, never in the way of a tap ──
  function title(line, sub, sound, tone){
    impRestTaps(1400);   // a vote locks at once, so no tap lands on a board nobody can see
    play({
      soft: true, tone: tone,
      html: '<p class="cine-line big cine-in">' + esc(line) + '</p><p class="cine-sub cine-in">' + esc(sub) + "</p>",
      steps: [ { at: 0, fn: function(){ sfx(sound); } }, { at: 1500, key: true, fn: function(){ close(); } } ]
    });
  }

  // ── 3. The count: who voted for whom, one face at a time ──
  function tally(room){
    const imp = room.imp || {}, votes = imp.votes || {}, seats = impSeatedIds(room), by = {};
    seats.forEach(function(v){ if (votes[v]) (by[votes[v]] = by[votes[v]] || []).push(v); });
    const rows = Object.keys(by).sort(function(a, b){ return by[b].length - by[a].length || seats.indexOf(a) - seats.indexOf(b); });
    const cast = rows.reduce(function(n, id){ return n + by[id].length; }, 0), accused = (imp.result || {}).accusedId;
    if (!cast) return;
    // Seat order, not row by row: the lead can change hands as they land.
    const order = seats.filter(function(v){ return votes[v]; }), gap = Math.min(330, 2300 / cast);
    const steps = [{ at: 0, fn: function(){ sfx("hush"); } }];
    order.forEach(function(v, i){
      steps.push({ at: 500 + i * gap, fn: function(){
        const n = el().querySelector('[data-voter="' + i + '"]'); if (n) n.classList.add("on");
        sfx("vote");
      } });
    });
    const end = 500 + cast * gap + 250;
    steps.push({ at: end, key: true, fn: function(){
      const box = part("cine-tally"), top = el().querySelector(".is-accused");
      if (box) box.classList.add("settled"); if (top) top.classList.add("top");
      sfx("sus");
    } });
    steps.push({ at: end + 1000, key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 700, steps: steps,
      html: '<p class="cine-line cine-in">' + esc(t("imp.cineVoteIn")) + '</p><div class="cine-tally">' + rows.map(function(id){
        return '<div class="cine-tally-row' + (id === accused ? " is-accused" : "") + '">' + avatarHTML((room.players || {})[id] || {}) + "<b>" + esc(impPlayerName(room, id)) + '</b><span class="cine-tally-votes">' +
          by[id].map(function(v){ return '<span data-voter="' + order.indexOf(v) + '" role="img" aria-label="' + esc(impPlayerName(room, v)) + '">' + avatarHTML((room.players || {})[v] || {}) + "</span>"; }).join("") + "</span></div>";
      }).join("") + "</div>" + (cast < seats.length ? '<p class="cine-sub">' + esc(t("imp.cineTallyNone", { n: seats.length - cast })) + "</p>" : "")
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
    const impId = r.impostorId || r.accusedId, name = impPlayerName(room, impId);
    const steps = [{ at: 0, fn: function(){ sfx("hush"); } }];
    // The count has just been shown: straight to the name.
    const counted = !!r.accusedId && Object.keys((room.imp || {}).votes || {}).length > 0;
    let at = counted ? 60 : 900;
    const beat = function(){ sfx("heart"); again(part("cine-card"), "beat"); };
    if (r.accusedId){
      steps.push({ at: at, fn: function(){
        say("cine-line", t("imp.cineChose", { name: impPlayerName(room, r.accusedId) }));
        part("cine-plate").innerHTML = plateHTML(r.accusedId); again(part("cine-plate"), "cine-pop"); beat();
      } });
      at += 1100;
      if (away){
        steps.push({ at: at, key: true, fn: function(){
          say("cine-line", t("imp.cineInnocent", { name: impPlayerName(room, r.accusedId) }), "cold");
          part("cine-plate").classList.add("gone"); sfx("streakLost");
        } });
        at += 1500;
        steps.push({ at: at, fn: function(){ say("cine-line", t("imp.cineImpWas")); beat(); } });
        at += 1000;
      } else {
        steps.push({ at: at, fn: function(){ part("cine-card").classList.add("tremble"); beat(); } });
        at += 900;
      }
    }
    steps.push({ at: at, key: true, fn: function(){
      if (away){ part("cine-plate").innerHTML = plateHTML(impId); again(part("cine-plate"), "cine-pop"); }
      flip(t("imp.cineWas", { name: name }), "hot");
    } });
    steps.push({ at: at + 1100, fn: function(){ say("cine-sub", t(away ? "imp.cineAway" : "imp.cineLast", { name: name })); if (away) sfx("away"); } });
    steps.push({ at: at + 2700, key: true, fn: function(){ close(); } });
    play({
      restUntil: performance.now() + 700, done: done, steps: steps,
      html: '<p class="cine-line cine-in">' + (counted ? "" : esc(t("imp.cineVoteIn"))) + "</p>" + cardHTML(wolfHTML()) +
        '<div class="cine-plate"></div><p class="cine-sub"></p>'
    });
  }

  // ── 5. The last guess ──
  function lastGuess(room, done){
    const r = room.imp.result, picks = (r.stealPicks || []).map(impWordLabel), name = impPlayerName(room, r.impostorId);
    const word = impWordLabel(r.word);
    const steps = [
      { at: 0, fn: function(){ sfx("hush"); } },
      { at: 700, fn: function(){ 
        const g = part("cine-guess");
        g.innerHTML = picks.length ? picks.map(function(p, i){ return '<span class="' + (p === word ? "is-it" : "") + '">' + esc(p) + "</span>"; }).join("") : "<span>" + esc(t("imp.cineNoGuess")) + "</span>";
        again(g, "cine-in"); sfx("stamp"); } },
      { at: 1500, fn: function(){ sfx("heart"); } },
      { at: 2300, key: true, fn: function(){
        const g = part("cine-guess");
        if (r.stealSuccess){ g.classList.add("right"); root.classList.add("danger"); say("cine-line", t("imp.cineRight"), "hot"); again(part("cine-flash"), "on"); sfx("unmask"); }
        else { g.classList.add(picks.length ? "wrong" : "gone"); again(sceneEl(), "shake"); say("cine-line", t(picks.length ? "imp.cineWrong" : "imp.cineNoGuess"), "good"); sfx("stampBad"); }
      } }
    ];
    if (r.stealSuccess) steps.push({ at: 4300, key: true, fn: function(){ close(); } });
    else {
      steps.push({ at: 3300, key: true, fn: function(){ say("cine-line", t("imp.cineWordWas")); say("cine-word", word); sfx("caught"); } });
      steps.push({ at: 5200, key: true, fn: function(){ close(); } });
    }
    play({
      restUntil: performance.now() + 500, done: done, steps: steps,
      html: '<div class="cine-plate">' + plateHTML(r.impostorId) + '</div><p class="cine-line cine-in">' + esc(t("imp.cineGuess", { name: name })) + "</p>" +
        '<p class="cine-guess"></p><p class="cine-word"></p>'
    });
  }

  // ── 6. The results: rows rise, points count, then the last note ──
  function results(room){
    const r = (room.imp || {}).result || {}, area = document.getElementById("impResultArea");
    if (!area || r.voided) return;
    const me = impState.playerId, won = me === r.impostorId ? (!r.caught || r.stealSuccess) : r.caught && !r.stealSuccess;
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
      sfx(seat && won ? "win" : "finish");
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
  // heart beats at the start and again in the last ten seconds. ──
  let heartAt = 0, beats = 0, warnedAt = 0, bedOn = false;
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
    const ends = phase === "vote" ? (imp.tie && !imp.tiePick ? imp.tie.endsAt : imp.voteEndsAt) : phase === "steal" ? imp.stealEndsAt : phase === "clues" ? imp.turnEndsAt : imp.debateEndsAt;
    const left = typeof ends === "number" ? ends - at : Infinity, last = left > 0 && left <= 10000;
    if (mood) mood.classList.toggle("fast", last);
    if (now && !now.soft) return;   // a scene has its own sound
    if (phase === "vote" || phase === "steal"){
      const every = last ? 620 : 1150, t0 = performance.now();
      if (t0 - heartAt >= every && (last || beats < (phase === "steal" ? 8 : 5))){ heartAt = t0; beats++; sfx("heart", { soft: !last }); }
      return;
    }
    // Your own clock, and the debate's: one tick a second at the end.
    const s = Math.ceil(left / 1000), mine = phase === "debate" || (phase === "clues" && imp.turnPid === impState.playerId);
    if (mine && last && s !== warnedAt){ warnedAt = s; sfx("warn"); }
  }
  let ticking = null;

  // ── What changed since the last draw ──
  let last = null;
  function snap(room){
    const imp = room.imp || {}, lobby = room.status === "lobby";
    return { code: impState.code, lobby: lobby, round: room.round || 0, phase: lobby ? "lobby" : imp.phase || "clues",
      players: Object.keys(room.players || {}), turn: lobby ? "" : imp.turnPid || "",
      clues: lobby ? 0 : Object.keys(imp.clues || {}).length, votes: lobby ? 0 : Object.keys(imp.votes || {}).length, tie: !lobby && !!imp.tie && !imp.tiePick,
      myVote: !lobby && !!(imp.votes || {})[impState.playerId], ready: lobby ? 0 : Object.keys(imp.ready || {}).length };
  }
  function sync(room){
    if (!room || room.status === "closed") return;
    if (!ticking) ticking = setInterval(tick, 125);
    if (!loadedSounds && window.TPSfx && window.TPSfx.preloadClips){ loadedSounds = true; window.TPSfx.preloadClips(Object.keys(CLIPS).map(function(k){ return CLIPS[k][0]; }).concat(Object.keys(BEDS))); }
    bed();
    const was = last && last.code === impState.code ? last : null, is = last = snap(room), imp = room.imp || {};
    setMood(is.phase === "vote" ? "vote" : is.phase === "steal" ? "steal" : "");
    if (now && now.refresh) now.refresh();
    if (!was) return;   // the first draw is never a scene
    // who came and went
    const joined = is.players.filter(function(id){ return was.players.indexOf(id) < 0 && id !== impState.playerId; });
    const left = was.players.some(function(id){ return is.players.indexOf(id) < 0; });
    if (joined.length) sfx(room.players[joined[0]].isBot ? "bot" : "join"); else if (left) sfx("leave");
    if (is.phase === was.phase && is.round === was.round){
      if (is.clues > was.clues){
        sfx("clue");
        const li = document.querySelectorAll("#impClueList li:not(.imp-pending)");
        if (li.length) again(li[li.length - 1], "cine-land");
      }
      if (is.votes > was.votes) sfx(is.myVote && !was.myVote ? "vote" : "tick");
      if (is.ready > was.ready) sfx("ready");
      if (is.tie && !was.tie) title(t("imp.cineTie"), room.hostId === impState.playerId ? t("imp.cineTieYou") : t("imp.cineTieHost", { name: impPlayerName(room, room.hostId) }), "sting", "danger");
      if (is.turn !== was.turn && is.turn === impState.playerId) yourTurn(350);
      return;
    }
    // a new screen
    if (is.phase === "lobby"){ reset(true); sfx("open"); return; }
    if (is.round !== was.round || was.lobby){
      waiting = [];
      if (impWatching(room, impState.playerId)) title(t("imp.cineRoundOnly", { round: room.round }), impCategoryLabel(imp.categoryId, imp.categoryName), "deal");
      else deal(room);
      return;
    }
    endTitle();
    if (is.phase === "debate") title(t("imp.cineDebate"), t("imp.cineDebateSub"), "debate");
    else if (is.phase === "vote") title(t("imp.voteH"), t("imp.cineVoteSub"), "sting", "danger");
    else if (is.phase === "steal"){ if (was.phase === "vote") tally(room); verdict(room); }
    else if (is.phase === "results"){
      const r = imp.result || {};
      if (r.voided){ reset(true); sfx("leave"); return; }
      // Points wait under the film, and count once it has gone.
      const show = function(){ if (impState.room && (impState.room.imp || {}).phase === "results") results(impState.room); };
      if (r.caught) lastGuess(room, show); else { if (was.phase === "vote") tally(room); verdict(room, show); }
    }
  }
  function endTitle(){ if (now && (now.soft || now.tone === "deal")) close(true); }
  function yourTurn(ms){
    setTimeout(function(){
      const imp = (impState.room || {}).imp || {};
      if (imp.phase !== "clues" || imp.turnPid !== impState.playerId) return;
      sfx("confirm"); again(document.getElementById("impClueRow"), "cine-spot");
    }, ms);
  }
  function reset(keep){
    waiting = [];
    if (now) close(true);
    if (!keep){ last = null; if (root) setMood(""); }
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
  window.ImpCine = { sync: sync, reset: reset, chat: chat, sfx: sfx, bed: bed, busy: function(){ return !!now && !now.soft; } };
})();
