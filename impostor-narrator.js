/* impostor-narrator.js — the narrator of Impostor's Cinematic mode.
   ─────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "a night and day system with like a narration…
   a mafia voice narration kind of thing"; people are taken, saved or
   banished, never killed. Voices, both from elevenlabs.io: George (English)
   and JaySeok (Korean).

   It listens to the page's "imp:moment" events (impostor-rounds.js) and
   speaks in Cinematic mode only. A line shows as a subtitle while it plays.
   Rules it keeps:
     · a line never holds a name, a clue or the word, and none spoken before
       a verdict says who is an impostor;
     · the night's line calls on nobody alone: everyone chooses at the same
       time, and it is the same whoever is out, so it tells nobody who the
       Guardian or the Watchman is (the owner, 26 Dec 2026);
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
    "night-calm": [["Somewhere in the dark, someone is still awake.", "어둠 속에, 아직 잠들지 않은 누군가가 있습니다.", 2884, 3358], ["Not everyone is sleeping tonight.", "오늘 밤, 모두가 잠든 것은 아닙니다.", 1908, 2713], ["Listen… was that a footstep?", "들어 보세요… 방금, 발소리였을까요?", 1841, 2969]],
    "night-first": [["The first night is safe. Nobody goes missing… yet.", "첫날 밤은 안전합니다. 아무도 사라지지 않습니다… 아직은요.", 3894, 4854], ["Rest easy. On the first night, nobody is taken.", "마음 놓으세요. 첫날 밤에는 아무도 사라지지 않습니다.", 3484, 3958], ["The first night. Everyone is safe… for now.", "첫날 밤입니다. 모두 안전합니다… 지금은요.", 3393, 3756]],
    "night-first-watch": [["The first night is safe. Nobody goes missing… yet. The Watchman sees more than most. Everyone, make your choice.", "첫날 밤은 안전합니다. 아무도 사라지지 않습니다… 아직은요. 파수꾼이 모두를 살핍니다. 모두 선택해 주세요.", 8477, 9003], ["Rest easy. On the first night, nobody is taken. The Watchman is at the window. Everyone, make your choice.", "마음 놓으세요. 첫날 밤에는 아무도 사라지지 않습니다. 파수꾼이 창가에 서 있습니다. 모두 선택해 주세요.", 7827, 7886], ["The first night. Everyone is safe… for now. The Watchman misses nothing. Everyone, make your choice.", "첫날 밤입니다. 모두 안전합니다… 지금은요. 파수꾼의 눈은 아무것도 놓치지 않습니다. 모두 선택해 주세요.", 7735, 8378]],
    "tonight": [["Night falls… and someone may go missing. The Guardian stands by. Everyone, make your choice.", "밤이 되었습니다… 누군가 사라질지도 모릅니다. 수호자가 곁을 지킵니다. 모두 선택해 주세요.", 7691, 7890], ["Lights out. Somebody wants to take one of us. Somebody wants to protect us. Everyone, choose.", "불이 꺼졌습니다. 누군가는 한 사람을 데려가려 합니다. 누군가는 한 사람을 지키려 합니다. 모두 선택해 주세요.", 6997, 8463], ["Hush… somebody is creeping about. The Guardian is at the door. Everyone, make your choice.", "쉿… 누군가 살금살금 돌아다닙니다. 수호자가 문 앞을 지킵니다. 모두 선택해 주세요.", 6617, 7533], ["Another long night. A seat may be empty tomorrow. The Guardian has other plans. Everyone, make your choice.", "또 긴 밤입니다. 내일은 빈자리가 생길지도 모릅니다. 수호자의 생각은 다릅니다. 모두 선택해 주세요.", 7953, 8180]],
    "tonight-watch": [["Night falls… and someone may go missing. The Guardian stands by. The Watchman sees more than most. Everyone, make your choice.", "밤이 되었습니다… 누군가 사라질지도 모릅니다. 수호자가 곁을 지킵니다. 파수꾼이 모두를 살핍니다. 모두 선택해 주세요.", 10026, 10276], ["Lights out. Somebody wants to take one of us. Somebody wants to protect us. Somebody only wants the truth. Everyone, choose.", "불이 꺼졌습니다. 누군가는 한 사람을 데려가려 합니다. 누군가는 한 사람을 지키려 합니다. 누군가는 진실을 알아내려 합니다. 모두 선택해 주세요.", 9256, 11115], ["Hush… somebody is creeping about. The Guardian is at the door. The Watchman is at the window. Everyone, make your choice.", "쉿… 누군가 살금살금 돌아다닙니다. 수호자가 문 앞을 지킵니다. 파수꾼이 창가에 서 있습니다. 모두 선택해 주세요.", 8697, 9776], ["Another long night. A seat may be empty tomorrow. The Guardian has other plans. The Watchman misses nothing. Everyone, make your choice.", "또 긴 밤입니다. 내일은 빈자리가 생길지도 모릅니다. 수호자의 생각은 다릅니다. 파수꾼의 눈은 아무것도 놓치지 않습니다. 모두 선택해 주세요.", 10036, 11105]],
    "taken": [["Morning is here. But one of us is missing.", "아침이 밝았습니다. 그런데 한 사람이 보이지 않습니다.", 3062, 4076], ["Rise and shine. There's an empty chair at breakfast.", "모두 일어나세요. 아침 식탁에 빈자리가 하나 있네요.", 3239, 3524], ["Good morning. Somebody's bed is empty… and still warm.", "좋은 아침입니다. 누군가의 침대가 비어 있네요… 아직 따뜻한데요.", 4395, 4819]],
    "saved": [["They came for one of us last night… but someone was standing guard.", "간밤에 임포스터가 한 사람을 노렸습니다… 하지만 지켜 준 이가 있었습니다.", 3654, 5055], ["That was close! Someone was kept safe.", "아슬아슬했습니다! 한 사람을 지켜 냈습니다.", 2659, 2894], ["Good news! Somebody was saved, just in time.", "좋은 소식입니다! 제때 달려온 이가 있어, 한 사람이 무사합니다.", 3288, 3792]],
    "morning-quiet": [["A peaceful night. How suspicious.", "평화로운 밤이었습니다. 어쩐지 수상하네요.", 2717, 3367], ["The sun is up. Let's find out who's hiding.", "해가 떴습니다. 누가 숨어 있는지 찾아봅시다.", 2851, 2926], ["Good morning. Everyone is here… even whoever is hiding.", "좋은 아침입니다. 모두 그대로 있네요… 숨어 있는 사람까지도요.", 4154, 4397]],
    "clues": [["One clue each. Choose your words with care.", "단서는 하나씩입니다. 신중하게 골라 주세요.", 3176, 3313], ["Write your clue. Say enough… but not too much.", "단서를 적어 주세요. 충분하게… 하지만 지나치지 않게.", 4013, 5439], ["Pens ready. What do you know?", "단서를 적을 시간입니다. 무엇을 알고 계신가요?", 1910, 3071]],
    "debate": [["The clues are out. Something doesn't fit.", "단서가 모두 나왔습니다. 어딘가 맞지 않습니다.", 2719, 3423], ["Talk it over. Somebody here is pretending.", "이야기를 나눠 보세요. 누군가는 아는 척하고 있습니다.", 2929, 3585], ["Now, who sounded a little too sure?", "자, 지나치게 자신 있어 보인 사람은 누구였나요?", 2650, 3468]],
    "vote": [["It's time to vote. Choose wisely.", "투표할 시간입니다. 현명하게 선택하세요.", 2615, 2609], ["No more talking. Cast your vote.", "이야기는 여기까지입니다. 투표해 주세요.", 2220, 2752], ["One vote each. Make it count.", "한 사람에 한 표입니다. 소중하게 써 주세요.", 2335, 2918]],
    "vote-last": [["This is the last vote. There won't be another.", "마지막 투표입니다. 다음 기회는 없습니다.", 3501, 2810], ["Last chance. Trust your clues.", "마지막 기회입니다. 단서를 믿으세요.", 2322, 2366], ["It all comes down to this vote.", "이 한 표에 모든 것이 달렸습니다.", 2212, 2263]],
    "stand": [["Step forward. This is your chance to explain.", "앞으로 나와 주세요. 이제 해명할 시간입니다.", 2925, 2946], ["All eyes on the stand. What do you say?", "모두 주목해 주세요. 하실 말씀이 있으신가요?", 2336, 2790], ["The floor is yours. Choose your words well.", "이제 말씀하실 차례입니다. 신중하게 말해 주세요.", 3099, 3107]],
    "decide": [["Time is up. Send them away, or let them stay?", "시간이 다 됐습니다. 떠나보낼까요, 남게 할까요?", 2996, 3354], ["You've heard enough. Decide together.", "충분히 들었습니다. 함께 결정해 주세요.", 3013, 2587], ["Well? Do they go, or do they stay?", "자, 어떻게 할까요? 보낼까요, 남길까요?", 2576, 3336]],
    "stays": [["They stay. Let's hope you're right.", "한 번 더 믿기로 했습니다. 옳은 선택이길 바랍니다.", 2054, 3228], ["They stay… for now.", "오늘은 남습니다… 오늘은요.", 1871, 2342], ["Mercy wins today. Or was it a mistake?", "오늘은 자비가 이겼습니다. 아니면, 실수였을까요?", 3323, 3538]],
    "tied": [["The votes are tied. We draw lots.", "표가 같습니다. 제비를 뽑겠습니다.", 2395, 2435], ["A tie. One of them takes the stand… but who?", "동점입니다. 앞으로 나올 사람은 한 명… 과연 누구일까요?", 3339, 4185], ["Nobody can agree. The lot will decide.", "의견이 갈렸습니다. 제비로 정하겠습니다.", 2901, 2603]],
    "banished": [["The group has spoken… and one of you is banished.", "모두의 뜻에 따라… 한 사람이 추방됩니다.", 3068, 2863], ["The votes are in. Someone must pack their bags.", "투표가 끝났습니다. 누군가는 짐을 싸야겠네요.", 3266, 3462], ["It's decided. One of you must leave.", "결정되었습니다. 한 사람은 떠나야 합니다.", 2925, 3193]],
    "note": [["They left a note behind. Let's read it.", "쪽지를 남기고 갔네요. 함께 읽어 봅시다.", 2207, 2653], ["A folded note. What did they want to say?", "접힌 쪽지 하나. 무슨 말을 남겼을까요?", 2463, 2745], ["Wait… they wrote something down.", "잠깐만요… 무언가를 적어 두었네요.", 1867, 2522]],
    "was-impostor": [["You were right. That was an impostor.", "맞았습니다. 임포스터였습니다.", 2512, 2280], ["Well done. The mask is off.", "훌륭합니다. 가면이 벗겨졌습니다.", 2210, 2584], ["A good eye. You caught an impostor.", "눈썰미가 좋으시네요. 임포스터를 찾아냈습니다.", 2387, 3454]],
    "was-innocent": [["Oh dear. That was no impostor.", "이런. 임포스터가 아니었습니다.", 3139, 3040], ["You sent away a friend.", "친구를 떠나보내고 말았습니다.", 1424, 2516], ["Innocent. And somebody here is smiling.", "결백했습니다. 그리고 누군가는 웃고 있습니다.", 2805, 3872]],
    "one-more": [["One impostor is caught. But one is still among you.", "임포스터 한 명을 찾았습니다. 하지만 아직 한 명이 남아 있습니다.", 3470, 4307], ["One down. One still hiding.", "한 명은 찾았습니다. 한 명은 아직 숨어 있습니다.", 2952, 3886], ["That's one. The other is closer than you think.", "한 명을 찾았습니다. 다른 한 명은 생각보다 가까이 있습니다.", 3091, 3752]],
    "innocents-win": [["Nobody is hiding any more. Sleep soundly tonight.", "이제 숨어 있는 사람은 없습니다. 오늘 밤은 푹 주무세요.", 3369, 4029], ["The truth is out. Well played, everyone.", "진실이 밝혀졌습니다. 모두 잘하셨습니다.", 2491, 3030], ["The civilians win! You stood together, and the truth came out.", "시민의 승리입니다! 함께했기에, 진실이 밝혀졌습니다.", 3999, 3661]],
    "impostors-win": [["And so, the impostors win. They were beside you all along.", "이렇게, 임포스터의 승리입니다. 내내 여러분 곁에 있었습니다.", 4191, 4644], ["Too late. The impostors have fooled you all.", "늦었습니다. 임포스터가 모두를 속였습니다.", 2911, 3139], ["The impostors win! Nobody saw it coming.", "임포스터의 승리입니다! 아무도 눈치채지 못했습니다.", 3111, 3355]],
    "impostors-win-one": [["And so, the impostor wins, right beside you all along.", null, 4008, 0], ["Too late. The impostor has fooled you all.", null, 2868, 0], ["The impostor wins! Nobody saw it coming.", null, 3209, 0]]
  };
  // The night's stories: when each sentence starts, in ms, English then Korean. The subtitle follows the voice,
  // a sentence at a time, since the whole story at once lies four lines deep over a phone's buttons.
  const STARTS = {
    "night-first-watch-1": [[0, 1787, 4299, 6638], [0, 2167, 5267, 7654]],
    "night-first-watch-2": [[0, 1201, 3897, 5975], [0, 1438, 4371, 6612]],
    "night-first-watch-3": [[0, 1366, 3804, 5885], [0, 1560, 4157, 7091]],
    "tonight-1": [[0, 3769, 5852], [0, 4324, 6540]],
    "tonight-2": [[0, 1247, 3407, 5564], [0, 1635, 4454, 7146]],
    "tonight-3": [[0, 2866, 4765], [0, 3934, 6259]],
    "tonight-4": [[0, 1769, 3889, 6103], [0, 1929, 4798, 6893]],
    "tonight-watch-1": [[0, 3769, 5848, 8187], [0, 4324, 6539, 8926]],
    "tonight-watch-2": [[0, 1247, 3407, 5558, 7822], [0, 1635, 4455, 7147, 9798]],
    "tonight-watch-3": [[0, 2866, 4768, 6845], [0, 3934, 6261, 8502]],
    "tonight-watch-4": [[0, 1769, 3889, 6105, 8185], [0, 1929, 4798, 6884, 9818]]
  };
  const PART_MS = 1700;   // a sentence shorter than this shares the subtitle with the next one
  // Read again on 26 Dec with more life in it: a changed recording needs a new name, or browsers keep the old one.
  const AGAIN = ["en-was-innocent-1", "en-vote-last-1", "en-one-more-2", "ko-was-impostor-1", "ko-was-impostor-2", "ko-was-innocent-1", "ko-was-innocent-2", "ko-vote-last-1", "ko-vote-last-2"];
  const GAIN = 1;
  const SOFT = { clues: 1, night: 1, note: 1, "innocents-win": 1, "impostors-win": 1, "impostors-win-one": 1 };   // these let the line before them finish
  const WAIT_MS = 3000, TAIL_MS = 600, BREATH_MS = 450;
  const NIGHT_MS = 7500;   // a night that is only a scene: 3.5 s to fall, 4 s of dark
  let bar = null, now = null, queued = null, watch = null, said = {};
  function lang(){ return RRG.langPref() === "ko" ? "ko" : "en"; }
  function hash(s){ let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function readMs(text, l){ return Math.max(1800, text.length * (l === "ko" ? 130 : 65) + 900); }
  function file(l, moment, i){ const k = l + "-" + moment + "-" + (i + 1); return "nar-" + k + (AGAIN.indexOf(k) === -1 ? "" : "b"); }
  // [ [ms, words], … ]: what the subtitle holds, and from when
  function parts(text, at){
    const words = at && text.match(/[^.!?]+[.!?]+/g), out = [];
    if (!words || words.length !== at.length) return [[0, text]];
    words.forEach(function(w, i){
      const last = out[out.length - 1];
      if (last && at[i] - last[0] < PART_MS) last[1] += w; else out.push([at[i], w.trim()]);
    });
    return out;
  }
  // The line of a moment: code and turn pick the version.
  function line(moment, o){
    const rows = LINES[moment]; if (!rows) return null;
    let i = (hash(String(o.code || "") + moment.replace(/-one$/, "")) + (o.turn || 0)) % rows.length;
    if (moment === "night" && o.first && i === 2) i = 0;   // "Another day ends": not on the first night
    const l = lang(), ko = l === "ko" && !rows[i][1] ? moment.replace(/-one$/, "") : moment;
    const text = l === "ko" ? LINES[ko][i][1] : rows[i][0], ms = l === "ko" ? LINES[ko][i][3] : rows[i][2];
    return { moment: moment, text: text, parts: parts(text, (STARTS[ko + "-" + (i + 1)] || [])[l === "ko" ? 1 : 0]), clip: file(l, ko, i), ms: ms || readMs(text, l), voiced: ms > 0 };
  }
  function show(text){
    if (!bar){
      bar = document.createElement("p");
      bar.id = "impNarrator"; bar.className = "imp-narrator"; bar.setAttribute("role", "status");
      document.body.appendChild(bar);
    }
    bar.textContent = text; bar.lang = lang(); bar.hidden = false;
    bar.classList.remove("on"); void bar.offsetWidth; bar.classList.add("on");
  }
  function quiet(){
    if (now){ now.timers.forEach(clearTimeout); if (window.TPSfx && TPSfx.stopClip) TPSfx.stopClip(now.clip); }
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
    quiet(); show(x.parts[0][1]);
    if (window.TPAch) TPAch.hold(x.ms + TAIL_MS);   // v2.308.0: on a phone the last line lay on "Achievement unlocked"
    now = { clip: x.clip, until: Date.now() + x.ms, timers: x.parts.slice(1).map(function(p){ return setTimeout(function(){ show(p[1]); }, p[0]); }).concat(setTimeout(quiet, x.ms + TAIL_MS)) };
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

  // Does this game have a Guardian? A quiet night may leave its list of roles empty, so the starting size answers too.
  function guarded(d, imp){
    return (d.calls || []).indexOf("guardian") !== -1 || (imp.size || 0) >= (typeof IMP_GUARD_MIN === "number" ? IMP_GUARD_MIN : 4);
  }
  function onMoment(e){
    const d = e.detail || {}, name = d.name;
    if (!d.cinematic){ if (now || queued) stop(); return; }
    const imp = (impState.room || {}).imp || {};
    const o = { code: impState.code, turn: (d.round || 0) * 5 + (d.day || 1), first: d.first }, get = function(m){ return line(m, o); };
    if (name === "deal"){ stop(); said = {}; preload(Object.assign({}, o, { first: true, watch: big(impState.room) })); return; }   // the deal opens the first day, whose night has lines of its own
    // Once a day each: the host's page can flicker back a phase and on again.
    const key = [d.round, d.day, name, d.pid || ""].join(":");
    if (said[key]) return;
    said[key] = 1;
    // A film left open can end after the room has moved on.
    if ((name === "night" || name === "clues") && imp.phase !== name) return;
    if (name === "night"){
      // d.calls: the roles of this game, by the size it started with, whoever is out by now
      const has = function(role){ return (d.calls || []).indexOf(role) !== -1; };
      o.watch = has("watchman"); preload(o);
      if (!d.quiet) say(get(d.first && o.watch ? "night-first-watch" : o.watch ? "tonight-watch" : "tonight"));
      else {   // nobody chooses: the night is only a scene
        const x = get("night"), rule = d.first && guarded(d, imp), more = get(rule ? "night-first" : "night-calm");
        const both = x.ms + BREATH_MS + more.ms <= NIGHT_MS;
        say(rule && !both ? more : x);   // that the first night is safe is a rule of the game: it is always said
        if (both) then(x, more);
      }
    }
    else if (name === "morning-taken") say(get("taken"));
    else if (name === "morning-saved") say(get("saved"));
    else if (name === "morning-quiet" || name === "stand" || name === "decide" || name === "stays" || name === "note") say(get(name));
    else if (name === "clues"){ if ((d.day || 1) === 1) say(get("clues")); }   // the first day only: after that they know
    else if (name === "debate" || name === "vote" || name === "vote-last" || name === "banished") say(get(name));
    else if (name === "tie") say(get("tied"));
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
  // Only the lines this day can use, in the page's language: about forty
  // small files, not all hundred and fifty.
  function preload(o){
    if (!window.TPSfx || !TPSfx.preloadClips) return;
    // A day that ends with someone voted out is told once the next has begun.
    const next = Object.assign({}, o, { turn: o.turn + 1 });
    const other = o.watch === undefined ? /^$/ : o.watch ? /^(tonight|night-first)$/ : /-watch$/;   // the other size's nights
    TPSfx.preloadClips(Object.keys(LINES).filter(function(m){ return !other.test(m) && (o.first || !/^(clues|night-first)/.test(m)); }).map(function(m){ return line(m, o); })
      .concat(["tied", "stand", "decide", "stays", "banished", "note", "was-impostor", "was-innocent", "one-more"].map(function(m){ return line(m, next); }))
      .filter(function(x){ return x.voiced; }).map(function(x){ return x.clip; }));
  }
  function big(room){ return Object.keys((room || {}).players || {}).length >= 7; }   // a guess, for fetching only: the night says which roles there are
  /* v2.316.0: the lines of the round to come, while everybody waits in the lobby (ahead.js). Since a round can have more than one day,
     every day's: the second day's 23 files were fetched in the middle of the round, and on a slow line a sentence came late or not at all. */
  function ahead(room){
    const turn = ((room.round || 0) + 1) * 5 + 1, days = impCountNow(room).n > 1 ? IMP_DAYS : IMP_DAYS_ONE, k = impState.code + turn + lang() + days;
    if (ahead.for === k || !impCinematic(room)) return;
    ahead.for = k; for (let d = 0; d < days; d++) preload({ code: impState.code, turn: turn + d, first: !d, watch: big(room) });
  }
  document.addEventListener("imp:moment", onMoment);
  window.ImpNarrator = { ahead: ahead, line: line, lines: function(){ return LINES; }, stop: stop, speaking: speaking };
})();
