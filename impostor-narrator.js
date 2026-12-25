/* impostor-narrator.js — the narrator of Impostor's Cinematic mode.
   ─────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "a night and day system with like a narration…
   a mafia voice narration kind of thing", "silenced" and "banished", never
   killing. Voices, both from elevenlabs.io: George (English) and JaySeok
   (Korean).

   It listens to the page's "imp:moment" events (impostor-rounds.js) and
   speaks in Cinematic mode only. A line shows as a subtitle while it plays.
   Rules it keeps:
     · a line never holds a name, a clue or the word, and none spoken before
       a verdict says who is an impostor;
     · every device picks the same version of a line, and not the one used the
       time before;
     · the game never waits for a line, and a new one ends the one before,
       save for a few that may wait a moment (SOFT);
     · sound goes through sfx.js, so its switch, volume, first-touch and
       hidden-tab rules hold; the subtitle shows whatever the sound does.  */
(function(){
  "use strict";
  // moment: [ [English, Korean, English ms, Korean ms], … ]
  // A "-one" moment is for a single impostor; Korean says the same for both.
  const LINES = {
    "night": [["Night falls. Close your eyes, everyone… and no peeking.", "밤이 되었습니다. 모두 눈을 감아 주세요… 몰래 보시면 안 됩니다.", 4304, 5030], ["The lights go out. Sleep well… if you can.", "불빛이 하나둘 꺼집니다. 편히 주무세요… 그럴 수 있다면요.", 3691, 4935], ["Another day ends. Heads down, eyes closed.", "또 하루가 저물었습니다. 고개를 숙이고, 눈을 감아 주세요.", 3796, 4088], ["Hush now. The night is listening.", "쉿. 밤이 듣고 있습니다.", 2211, 2097]],
    "wake": [["Impostors, open your eyes. Who will be silent tomorrow?", "임포스터는 눈을 떠 주세요. 내일, 누구를 침묵하게 할까요?", 3940, 4720], ["Someone is still awake. Impostors, make your choice.", "아직 잠들지 않은 누군가가 있습니다. 임포스터는 선택해 주세요.", 3896, 4624]],
    "wake-one": [["Impostor, open your eyes. Who will be silent tomorrow?", null, 3851, 0], ["Someone is still awake. Impostor, make your choice.", null, 3866, 0]],
    "night-calm": [["Somewhere in the dark, someone is still awake.", "어둠 속에, 아직 잠들지 않은 누군가가 있습니다.", 2884, 3358], ["Not everyone is sleeping tonight.", "오늘 밤, 모두가 잠든 것은 아닙니다.", 1908, 2713]],
    "morning": [["Morning is here. But one of us was silenced in the night.", "아침이 밝았습니다. 그런데 간밤에, 한 사람이 침묵에 빠졌습니다.", 3529, 5262], ["Rise and shine. It's a little quieter than yesterday.", "모두 일어나세요. 어제보다 조금 조용하네요.", 3271, 3052], ["The sun is up. One voice is missing today.", "해가 떴습니다. 오늘은 목소리 하나가 들리지 않습니다.", 2971, 3881], ["Good morning. Someone has nothing to say today… and it wasn't their idea.", "좋은 아침입니다. 오늘 한 사람은 말이 없네요… 본인의 뜻은 아닙니다.", 4963, 5023]],
    "morning-calm": [["Morning is here, and every voice is safe.", "아침이 밝았습니다. 모두의 목소리가 무사합니다.", 2845, 3381], ["A peaceful night. How suspicious.", "평화로운 밤이었습니다. 어쩐지 수상하네요.", 2717, 3367], ["The sun is up. Let's find out who's hiding.", "해가 떴습니다. 누가 숨어 있는지 찾아봅시다.", 2851, 2926]],
    "clues": [["One clue each. Choose your words with care.", "단서는 하나씩입니다. 신중하게 골라 주세요.", 3176, 3313], ["Write your clue. Say enough… but not too much.", "단서를 적어 주세요. 충분하게… 하지만 지나치지 않게.", 4013, 5439], ["Pens ready. What do you know?", "단서를 적을 시간입니다. 무엇을 알고 계신가요?", 1910, 3071]],
    "debate": [["The clues are out. Something doesn't fit.", "단서가 모두 나왔습니다. 어딘가 맞지 않습니다.", 2719, 3423], ["Talk it over. Somebody here is pretending.", "이야기를 나눠 보세요. 누군가는 아는 척하고 있습니다.", 2929, 3585], ["Now, who sounded a little too sure?", "자, 지나치게 자신 있어 보인 사람은 누구였나요?", 2650, 3468]],
    "vote": [["It's time to vote. Choose wisely.", "투표할 시간입니다. 현명하게 선택하세요.", 2615, 2609], ["No more talking. Cast your vote.", "이야기는 여기까지입니다. 투표해 주세요.", 2220, 2752], ["One vote each. Make it count.", "한 사람에 한 표입니다. 소중하게 써 주세요.", 2335, 2918]],
    "vote-last": [["This is the last vote. There won't be another.", "마지막 투표입니다. 다음 기회는 없습니다.", 3007, 2787], ["Last chance. Trust your clues.", "마지막 기회입니다. 단서를 믿으세요.", 2322, 2645]],
    "tie": [["The votes are tied. We draw lots.", "표가 같습니다. 제비를 뽑겠습니다.", 2395, 2435], ["A tie. One of them must go… but who?", "동점입니다. 떠날 사람은 한 명… 과연 누구일까요?", 3376, 3824]],
    "banished": [["The group has spoken… and one of you is banished.", "모두의 뜻에 따라… 한 사람이 추방됩니다.", 3068, 2863], ["The votes are in. Someone must pack their bags.", "투표가 끝났습니다. 누군가는 짐을 싸야겠네요.", 3266, 3462], ["It's decided. One of you must leave.", "결정되었습니다. 한 사람은 떠나야 합니다.", 2925, 3193]],
    "was-impostor": [["You were right. That was an impostor.", "맞았습니다. 임포스터였습니다.", 2512, 2228], ["Well done. The mask is off.", "훌륭합니다. 가면이 벗겨졌습니다.", 2210, 2617], ["A good eye. You caught an impostor.", "눈썰미가 좋으시네요. 임포스터를 찾아냈습니다.", 2387, 3454]],
    "was-innocent": [["Oh dear. That was no impostor.", "이런. 임포스터가 아니었습니다.", 2846, 3140], ["You sent away a friend.", "친구를 떠나보내고 말았습니다.", 1424, 2100], ["Innocent. And somebody here is smiling.", "결백했습니다. 그리고 누군가는 웃고 있습니다.", 2805, 3872]],
    "one-more": [["One impostor is caught. But one is still among you.", "임포스터 한 명을 찾았습니다. 하지만 아직 한 명이 남아 있습니다.", 3470, 4307], ["One down. One still hiding.", "한 명은 찾았습니다. 한 명은 아직 숨어 있습니다.", 2232, 3886]],
    "innocents-win": [["Nobody is hiding any more. Sleep soundly tonight.", "이제 숨어 있는 사람은 없습니다. 오늘 밤은 푹 주무세요.", 3369, 4029], ["The truth is out. Well played, everyone.", "진실이 밝혀졌습니다. 모두 잘하셨습니다.", 2491, 3030]],
    "impostors-win": [["And so, the impostors win. They were beside you all along.", "이렇게, 임포스터의 승리입니다. 내내 여러분 곁에 있었습니다.", 4191, 4644], ["Too late. The impostors have fooled you all.", "늦었습니다. 임포스터가 모두를 속였습니다.", 2911, 3139]],
    "impostors-win-one": [["And so, the impostor wins, right beside you all along.", null, 4008, 0], ["Too late. The impostor has fooled you all.", null, 2868, 0]]
  };
  const GAIN = 1;
  const SOFT = { clues: 1, night: 1, "innocents-win": 1, "impostors-win": 1, "impostors-win-one": 1 };   // these let the line before them finish
  const WAIT_MS = 3000, TAIL_MS = 600, BREATH_MS = 450;
  const NIGHT_MS = 7400;   // a night that is only a scene: 3.5 s to fall, 4 s of dark
  let bar = null, now = null, queued = null, watch = null, said = {};
  function lang(){ return RRG.langPref() === "ko" ? "ko" : "en"; }
  function hash(s){ let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function readMs(text, l){ return Math.max(1800, text.length * (l === "ko" ? 130 : 65) + 900); }
  // The line of a moment: code and turn pick the version.
  function line(moment, o){
    const rows = LINES[moment]; if (!rows) return null;
    let i = (hash(String(o.code || "") + moment.replace(/-one$/, "")) + (o.turn || 0)) % rows.length;
    if (moment === "night" && o.first && i === 2) i = 0;   // "Another day ends": not on the first night
    const l = lang(), ko = l === "ko" && !rows[i][1] ? moment.replace(/-one$/, "") : moment;
    const text = l === "ko" ? LINES[ko][i][1] : rows[i][0], ms = l === "ko" ? LINES[ko][i][3] : rows[i][2];
    return { moment: moment, text: text, clip: "nar-" + l + "-" + ko + "-" + (i + 1), ms: ms || readMs(text, l), voiced: ms > 0 };
  }
  function show(x){
    if (!bar){
      bar = document.createElement("p");
      bar.id = "impNarrator"; bar.className = "imp-narrator"; bar.setAttribute("role", "status");
      document.body.appendChild(bar);
    }
    bar.textContent = x.text; bar.lang = lang(); bar.hidden = false;
    bar.classList.remove("on"); void bar.offsetWidth; bar.classList.add("on");
  }
  function quiet(){
    if (now){ clearTimeout(now.timer); if (window.TPSfx && TPSfx.stopClip) TPSfx.stopClip(now.clip); }
    now = null;
    if (bar){ bar.classList.remove("on"); bar.hidden = true; bar.textContent = ""; }
  }
  function stop(){ if (queued){ clearTimeout(queued); queued = null; } quiet(); clearInterval(watch); watch = null; }
  // Left the room, back in the lobby, or a round ended early: not a word more.
  function gone(){
    const room = impState.room, imp = (room && room.imp) || {};
    return !room || room.status !== "playing" || (imp.phase === "results" && !!(imp.result || {}).voided);
  }
  function speak(x){
    quiet(); show(x);
    if (window.TPAch) TPAch.hold(x.ms + TAIL_MS);   // v2.308.0: on a phone the last line lay on "Achievement unlocked"
    now = { clip: x.clip, until: Date.now() + x.ms, timer: setTimeout(quiet, x.ms + TAIL_MS) };
    if (x.voiced && window.TPSfx) TPSfx.clip(x.clip, { gain: GAIN });
    if (!watch) watch = setInterval(function(){ if (gone()) stop(); else if (!now && !queued){ clearInterval(watch); watch = null; } }, 250);
  }
  function say(x, after){
    if (!x) return;
    if (queued){ clearTimeout(queued); queued = null; }
    const left = speaking() ? now.until - Date.now() + BREATH_MS : 0, wait = after ? left : SOFT[x.moment] ? left : 0;
    if (!after && wait > WAIT_MS){ if (x.moment === "clues") return; }   // too much talk already: the screen says it
    if (wait > 0 && (after || wait <= WAIT_MS)) queued = setTimeout(function(){ queued = null; if (!gone()) speak(x); }, wait);
    else speak(x);
  }
  function speaking(){ return !!now && Date.now() < now.until; }

  // How many impostors are still in: voted-out ones are known to everyone.
  function hiding(d){
    const out = ((impState.room || {}).imp || {}).out || {};
    return (d.impostors || 1) - Object.keys(out).filter(function(p){ return (out[p] || {}).role === "impostor"; }).length;
  }
  function tiedVote(pid){
    const imp = (impState.room || {}).imp || {};
    return [imp.result, imp.last].some(function(r){ return !!r && r.accusedId === pid && !!r.tied; });
  }
  function onMoment(e){
    const d = e.detail || {}, name = d.name;
    if (!d.cinematic){ if (now || queued) stop(); return; }
    const imp = (impState.room || {}).imp || {};
    const o = { code: impState.code, turn: (d.round || 0) * 5 + (d.day || 1), first: d.first }, get = function(m){ return line(m, o); };
    if (name === "deal"){ stop(); said = {}; preload(Object.assign({}, o, { first: true })); return; }   // the deal opens the first day, whose night has lines of its own
    // Once a day each: the host's page can flicker back a phase and on again.
    const key = [d.round, d.day, name].join(":");
    if (said[key]) return;
    said[key] = 1;
    // A film left open can end after the room has moved on.
    if ((name === "night" || name === "clues") && imp.phase !== name) return;
    if (name === "night"){
      const x = get("night"), more = get(d.quiet ? "night-calm" : hiding(d) > 1 ? "wake" : "wake-one");
      preload(o); say(x);
      if (!d.quiet || x.ms + BREATH_MS + more.ms <= NIGHT_MS) then(x, more);
    }
    else if (name === "morning") say(get("morning"));
    else if (name === "morning-quiet") say(get("morning-calm"));
    else if (name === "clues"){ if ((d.day || 1) === 1) say(get("clues")); }   // the first day only: after that they know
    else if (name === "debate" || name === "vote" || name === "vote-last" || name === "tie") say(get(name));
    else if (name === "banished"){ if (!tiedVote(d.pid)) say(get("banished")); }   // a tie has its own line, once the draw starts
    else if (name === "was-impostor") say(get(imp.phase === "steal" || imp.phase === "results" ? "was-impostor" : "one-more"));
    else if (name === "was-innocent") say(get("was-innocent"));
    else if (name === "impostors-win") say(get(d.impostors > 1 ? "impostors-win" : "impostors-win-one"));
    else if (name === "innocents-win"){ if (!(imp.result || {}).stealSuccess) say(get("innocents-win")); }
  }
  // A second line, once the first has been said and nothing has cut in.
  function then(first, more){
    const go = function(){ if (now && now.clip === first.clip) say(more, true); };
    if (queued) setTimeout(go, WAIT_MS + 50); else go();
  }
  // Only the lines this day can use, in the page's language: about twenty
  // small files, not all ninety.
  function preload(o){
    if (!window.TPSfx || !TPSfx.preloadClips) return;
    // A day that ends with someone voted out is told once the next has begun.
    const next = Object.assign({}, o, { turn: o.turn + 1 });
    TPSfx.preloadClips(Object.keys(LINES).map(function(m){ return line(m, o); })
      .concat(["tie", "was-impostor", "was-innocent", "one-more", "banished"].map(function(m){ return line(m, next); }))
      .filter(function(x){ return x.voiced; }).map(function(x){ return x.clip; }));
  }
  /* v2.316.0: the first day's lines of the round to come, while everybody waits in the lobby (ahead.js). */
  function ahead(room){
    const turn = ((room.round || 0) + 1) * 5 + 1, k = impState.code + turn + lang();
    if (ahead.for === k || !impCinematic(room)) return;
    ahead.for = k; preload({ code: impState.code, turn: turn, first: true });
  }
  document.addEventListener("imp:moment", onMoment);
  window.ImpNarrator = { ahead: ahead, line: line, lines: function(){ return LINES; }, stop: stop, speaking: speaking };
})();
