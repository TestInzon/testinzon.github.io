/* impostor-scenes.js — the stand, the answers, the way out, the last note.
   ─────────────────────────────────────────────────────────────
   The owner, 26 December 2026: "Let's do first two but make it epic!" Whoever has the most votes steps into the light,
   speaks, and the others choose: Send away or Stay. Their answers turn over one by one. Whoever is sent away walks off;
   on their empty place lies their last note, and then their card.
     · The page (impostor-rounds.js, impostor.html) decides what is true and when; this file shows it, and tells the 3D
       film (impostor-3d/) through the same moments. Without the film the same scenes play with the faces alone.
     · The way out is the same for everybody, step by step and second by second, until the card itself turns.
     · A village that decides together: no punishment is ever shown. They get up and go; a friend's chair stays empty.
   verdict(room, { pid, order: [{ pid, away }], away }, done) · stays(room, { pid }, done) ·
   away(room, { pid, wolf, note, blank, sub }, done) ·
   morning(room, { pid, kind: "taken" | "saved" | "quiet", note, first }, done) · lasts(name, room, d) → milliseconds, for the room's clock */
(function(){
  "use strict";
  const C = window.ImpCine; if (!C || !C.kit) return;
  const K = C.kit, t = function(k, p){ return RRG.t(k, p); }, esc = function(s){ return escapeHTML(s); };
  const DOOR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 6h17v36H10z" fill="currentColor"/><path d="M13 9l8 4v30l-8-3z" fill="#FFF" opacity=".85"/><path d="M27 24h15m-6-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHAIR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 6v36M13 27h21v15" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 20c-7-5-4-10 0-7 4-3 7 2 0 7z" fill="currentColor"/></svg>';
  const name = function(room, pid){ return impPlayerName(room, pid); }, face = function(room, pid){ return avatarHTML((room.players || {})[pid] || {}); };
  /* the times of the film (impostor-3d/film.js, turnAt): a beat before the first, a beat between, a breath before the last */
  const FIRST = 1000, STEP = 900, BREATH = 900, HOLD = 1050, FACE = 1650, WALK = 2750, OPEN = 2200;
  const FEW = 1400; function pace(n){ return n <= 4 ? FEW : STEP; }   // few are left, often far apart: more time for each
  function turnAt(i, n){ return FIRST + i * pace(n) + (i && i === n - 1 ? BREATH : 0); }
  // without the film: the light comes down on their face
  function light(room, pid, cls){ return '<div class="sc-light ' + (cls || "") + '"><i class="sc-beam" aria-hidden="true"></i><span class="sc-face">' + face(room, pid) + '</span><i class="sc-dais" aria-hidden="true"></i></div>'; }

  /* ── 1. The answers turn over ── */
  function verdict(room, d, done){
    const n = d.order.length, who = name(room, d.pid), said = [d.away ? "imp.scAway" : "imp.scStays", { name: who }];
    const steps = [{ at: 0, fn: function(){ K.sfx("hush"); impMoment("verdict", { pid: d.pid, order: d.order, away: d.away, step: pace(n) }); } }]; let go = 0, stay = 0;
    d.order.forEach(function(o, i){
      steps.push({ at: turnAt(i, n), fn: function(){
        const v = K.el().querySelector('[data-sc="' + i + '"]'); if (!v) return;
        if (o.away) go++; else stay++; v.classList.add("on", o.away ? "away" : "stay"); v.querySelector(".sc-sign").innerHTML = o.away ? DOOR : CHAIR; v.setAttribute("aria-label", name(room, o.pid) + ": " + t(o.away ? "imp.scSend" : "imp.scStay"));
        const c = K.el().querySelector(o.away ? ".sc-count .away" : ".sc-count .stay"); c.querySelector("b").textContent = o.away ? go : stay; K.again(c, "sc-bump");
        K.sfx("flip"); K.sfx("vote", { soft: true });
      } });
    });
    const end = n ? turnAt(n - 1, n) + HOLD : 400;
    if (n > 1) steps.push({ at: turnAt(n - 2, n) + 700, fn: function(){ K.sfx("heart"); } });
    steps.push({ at: end, key: true, turn: true, words: [said], fn: function(){ K.root().classList.add(d.away ? "sc-out" : "sc-in"); K.say("cine-line", t(said[0], said[1]), d.away ? "hot" : "good"); K.sfx(d.away ? "sus" : "reveal"); } });
    steps.push({ at: end + FACE, key: true, fn: function(){ K.close(); } });
    steps.sort(function(a, b){ return a.at - b.at; });
    K.play({ exact: true, done: done, restUntil: performance.now() + end + 600, steps: steps, words: [["imp.scAsk", { name: who }]],
      html: '<p class="cine-line cine-in">' + botWords(t("imp.scAsk", { name: who })) + "</p>" + light(room, d.pid) +
        '<div class="sc-foot"><div class="sc-votes' + (n > 6 ? " many" : "") + '">' + d.order.map(function(o, i){ return '<span class="sc-v" data-sc="' + i + '" role="img" aria-label="' + esc(name(room, o.pid)) + '"><span class="sc-who">' + face(room, o.pid) + '</span><i class="sc-sign" aria-hidden="true"></i></span>'; }).join("") + "</div>" +
        '<div class="sc-count"><span class="away">' + DOOR + "<b>0</b> " + esc(t("imp.scSend")) + '</span><span class="stay">' + CHAIR + "<b>0</b> " + esc(t("imp.scStay")) + "</span></div></div>" });
  }

  /* ── 2. Stay: the light comes back, and they take their place among the others ── */
  function stays(room, d, done){
    const a = ["imp.scStays", { name: name(room, d.pid) }], b = ["imp.scBack"];
    K.play({ done: done, tone: "sc-in", restUntil: performance.now() + 500, words: [a],
      html: '<p class="cine-line good">' + botWords(t(a[0], a[1])) + "</p>" + light(room, d.pid, "calm") + '<p class="cine-sub"></p>',
      steps: [
        { at: 0, fn: function(){ impMoment("stays", { pid: d.pid }); } },
        { at: 2400, key: true, words: [b], fn: function(){ K.say("cine-sub", t(b[0])); K.sfx("ready"); } },
        { at: 5000, key: true, fn: function(){ K.close(); } }
      ] });
  }

  /* ── 3. Sent away: they walk out of the light, their note opens on the empty place, their card turns over ──
     The same steps and the same times for everybody, whoever they were, up to the turn of the card. */
  function away(room, d, done){
    const who = name(room, d.pid), go = ["imp.scGoes", { name: who }], left = ["imp.scNote", { name: who }], none = ["imp.scNoNote", { name: who }], card = ["imp.scCard", { name: who }], was = [d.wolf ? "imp.cineOutImp" : "imp.cineInnocent", { name: who }];
    let at = 0; const steps = [], add = function(ms, o){ o.at = at; steps.push(o); at += ms; };
    add(WALK, { turn: true, words: [go], fn: function(){ impMoment("banished", { pid: d.pid }); impMoment("out", { pid: d.pid }); K.sfx("away"); K.root().classList.add("sc-go"); } });
    if (d.note){
      add(OPEN, { key: true, turn: true, words: [left], fn: function(){ K.root().classList.add("sc-empty"); K.say("cine-line", t(left[0], left[1])); impMoment("note", { pid: d.pid, open: OPEN / 1000 }); K.sfx("hush"); } });
      add(2600, { key: true, words: [d.note], air: 900, fn: function(){ const n = K.part("sc-note"); if (n){ n.hidden = false; K.again(n, "open"); } K.sfx("clue"); } });
    }
    else if (d.blank) add(1500, { key: true, turn: true, words: [none], fn: function(){ K.root().classList.add("sc-empty"); K.say("cine-line", t(none[0], none[1])); K.sfx("hush"); } });
    add(1700, { key: true, turn: true, words: [card], fn: function(){ const n = K.part("sc-note"); if (n) n.hidden = true; K.root().classList.add("sc-empty", "sc-card"); K.say("cine-line", t(card[0], card[1])); K.sfx("heart"); const c = K.part("cine-card"); if (c) c.classList.add("tremble"); impMoment("card", { pid: d.pid, ms: K.untilFlip() }); } });
    add(1500, { key: true, flip: true, turn: true, words: [was], fn: function(){
      impMoment(d.wolf ? "was-impostor" : "was-innocent", { pid: d.pid });
      if (d.wolf) K.flip(t(was[0], was[1]), "hot"); else { const c = K.part("cine-card"); if (c){ c.classList.remove("tremble"); c.classList.add("is-open"); } K.sfx("flip"); K.say("cine-line", t(was[0], was[1]), "cold"); }
    } });
    add(1700, { key: true, words: d.sub ? [d.sub] : [], fn: function(){ if (d.sub) K.say("cine-sub", t(d.sub[0], d.sub[1])); } });
    steps.push({ at: at, key: true, fn: function(){ K.close(); } });
    K.play({ done: done, restUntil: performance.now() + 500, steps: steps,
      html: '<p class="cine-line cine-in">' + botWords(t(go[0], go[1])) + "</p>" + light(room, d.pid) +
        (d.note ? '<figure class="sc-note" hidden><blockquote>' + esc(d.note) + "</blockquote><figcaption>" + botWords(who) + "</figcaption></figure>" : "") +
        K.cardHTML(d.wolf ? K.wolfHTML() : '<div class="cine-role cine-clear">' + face(room, d.pid) + "</div>", d.wolf ? "" : "role") + '<p class="cine-sub"></p>' });
  }

  /* ── 4. The morning after a night ──
     One opening for both: the sun comes up outside, a friend wakes and looks across, the picture closes, two heartbeats.
     Nobody can tell yet. Then it opens on somebody's place: empty, or safe, with the Guardian's lantern over it. */
  const SHUT = 3900, HIT = 5400;
  function morning(room, d, done){
    if (d.kind === "quiet"){ C.kit.title(["imp.cineDawnQuiet"], [d.first ? "imp.cineDawnFirstSub" : "imp.cineDawnQuietSub"], "reveal", undefined, undefined, done); if (!K.dry()) impMoment("morning-quiet", { first: !!d.first }); return; }
    const who = { name: name(room, d.pid) }, saved = d.kind === "saved", line = [saved ? "imp.scSaved" : "imp.scTaken", who], sub = [saved ? "imp.scSavedSub" : "imp.scTakenSub"], left = ["imp.scNote", who], longest = saved ? sub : ["imp.cineOutYou"];   // whoever was taken reads a line of their own: every page takes the time for the longer one
    let at = HIT; const steps = [
      { at: 0, fn: function(){ impMoment("dawn", { pid: d.pid, kind: d.kind, note: d.note ? 1 : 0, hit: HIT }); K.sfx("hush"); impRestTaps(HIT); } },
      { at: SHUT, fn: function(){ K.root().classList.add("sc-shut"); } }, { at: SHUT + 350, fn: function(){ K.sfx("heart"); } }, { at: SHUT + 1050, fn: function(){ K.sfx("heart"); } },
      { at: HIT, turn: true, words: [line, longest], fn: function(){
        K.root().classList.remove("sc-shut", "sc-early"); K.root().classList.add(saved ? "sc-safe" : "sc-missing"); K.sfx(saved ? "reveal" : "sus");
        if (!saved){ const f = K.part("sc-face"); if (f && f.insertAdjacentHTML) f.insertAdjacentHTML("beforeend", impOutStamp()); }   // the mark they carry from now on; with the film their empty place says it
        K.say("cine-line", t(line[0], line[1]), saved ? "good" : "hot"); K.say("cine-sub", t(!saved && d.pid === impState.playerId ? "imp.cineOutYou" : sub[0])); impMoment(saved ? "morning-saved" : "morning-taken", { pid: d.pid });
      } }];
    at += saved ? 4200 : d.note ? 2600 : 3400;
    if (d.note && !saved){
      steps.push({ at: at, turn: true, words: [left], fn: function(){ K.root().classList.add("sc-empty"); K.say("cine-line", t(left[0], left[1])); K.say("cine-sub", ""); impMoment("note", { pid: d.pid, open: OPEN / 1000 }); K.sfx("hush"); } }); at += OPEN;
      steps.push({ at: at, turn: true, words: [d.note], air: 900, fn: function(){ const n = K.part("sc-note"); if (n){ n.hidden = false; K.again(n, "open"); } K.sfx("clue"); } }); at += 2600;
    }
    if (d.blank && !d.note && !saved){ steps.push({ at: at, turn: true, words: [["imp.scNoNote", who]], fn: function(){ K.root().classList.add("sc-empty"); K.say("cine-line", t("imp.scNoNote", who)); K.say("cine-sub", ""); K.sfx("hush"); } }); at += 1700; }
    steps.push({ at: at, fn: function(){ K.close(); } });
    K.play({ soft: true, tone: "sc-early", done: done, steps: steps, words: [["imp.cineDawnComes"], ["imp.scNight"]],
      html: '<i class="sc-lid top" aria-hidden="true"></i><i class="sc-lid low" aria-hidden="true"></i><p class="cine-line cine-in">' + esc(t("imp.cineDawnComes")) + "</p>" + light(room, d.pid, "bed") +
        (d.note && !saved ? '<figure class="sc-note" hidden><blockquote>' + esc(d.note) + "</blockquote><figcaption>" + botWords(who.name) + "</figcaption></figure>" : "") + '<p class="cine-sub cine-in">' + esc(t("imp.scNight")) + "</p>" });
  }

  /* ── The stand without the film: the page's own picture of it, in the place of the film's window ── */
  // While the film is still on its way, too: nobody misses a word.
  let box = null, on = "";
  function drawStand(d){
    const I = window.Imp3D, live = !!(I && I.live() && (I.film === undefined || I.film && I.film.last)), room = impState.room, p = document.getElementById("impRoundPanel"); if (live || !room || !p){ if (box) box.remove(); return; }
    if (!box){ box = document.createElement("div"); box.className = "sc-stage"; }
    if (on !== d.pid){ on = d.pid; box.innerHTML = light(room, d.pid) + '<p class="sc-says" aria-live="polite"></p>'; }
    if (box.parentNode !== p) p.prepend(box);
    if (d.text !== undefined){ box.lastChild.textContent = d.text ? "“" + d.text + "”" : ""; box.lastChild.toggleAttribute("data-long", (d.text || "").length > (/[가-힣]/.test(d.text || "") ? 34 : 62)); }
  }
  document.addEventListener("imp:moment", function(e){
    const d = e.detail; if (d.name === "stand" || d.name === "decide" || d.name === "says") drawStand(d);
    else if (box && d.name !== "verdict"){ box.remove(); on = ""; }
  });

  const all = { verdict: verdict, stays: stays, away: away, morning: morning };
  // The same two signs on the buttons (impostor.html), and the picture again for whoever opens the page while somebody stands there.
  function sign(away){ return away ? DOOR : CHAIR; }
  window.ImpScenes = { sign: sign, stand: drawStand, verdict: verdict, stays: stays, away: away, morning: morning, turnAt: turnAt, lasts: function(n, room, d){ return K.lasts(function(){ all[n](room, d); }); } };
})();
