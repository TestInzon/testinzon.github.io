// check-v2-silenced: one dramatic mark for a silenced player, the same everywhere.
// node tests/check-v2-silenced.js — runs the page's own functions and reads its files.
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL " + n); } }
const html = read("impostor.html"), rounds = read("impostor-rounds.js"), cine = read("impostor-cine.js"), css = read("impostor-cine.css"), film = read("impostor-3d/film.js"), game = read("impostor-3d/game.js"), app = read("app-common.js");
const fn = (src, name) => { const i = src.indexOf("function " + name + "("); if (i < 0) return ""; const l = src.slice(i, src.indexOf("\n", i)); return /\}\s*$/.test(l) ? l : src.slice(i, src.indexOf("\n}", i) + 2); };
const words = lang => (key, p) => { const m = app.match(new RegExp('"' + key.replace(/\./g, "\\.") + '":\\s*\\{ en: ("(?:[^"\\\\]|\\\\.)*"), ko: ("(?:[^"\\\\]|\\\\.)*") \\}')); return m ? JSON.parse(m[lang === "ko" ? 2 : 1]).replace(/\{(\w+)\}/g, (_, k) => (p || {})[k]) : key; };
function page(lang, me){
  const S = { impState: { playerId: me }, painted: {}, RRG: { t: words(lang), ic: n => "<svg " + n + ">" }, escapeHTML: s => String(s), avatarHTML: p => '<img class="avatar-img" alt="' + p.name + '">', nameHTML: p => p.name, nameSigned: s => s, isBotSeat: () => false,
    TPLobby: { badgeHTML: () => "", setCount(){}, openSeatsHTML: () => "" }, IMP_MAX_PLAYERS: 10, impPlayerOrder: r => Object.keys(r.players), impPlayerName: (r, p) => r.players[p].name, impNameHTML: (r, p) => r.players[p].name, impWatching: (r, p) => !!(r.imp.out || {})[p],
    impReadyState: () => ({ ready: [] }), impVoterIds: r => Object.keys(r.players), impServerNow: () => 0, impCanManage: () => false, impMarkable: () => false, impMarkKnown: () => true, impMarkHTML: () => "", impPaint: (id, h) => { S.painted[id] = h; }, impSeatedIds: r => Object.keys(r.players), performance, console };
  vm.createContext(S);
  vm.runInContext(["impDayKey", "impIsOut", "impAliveIds", "impSilenced", "impHushed", "impGone", "impFace", "impHushStamp", "impOutStamp", "impInFirst"].map(n => fn(rounds, n)).join("\n") + "\n" + ["impBareTag", "impRenderPlayers", "impWithHushed", "impSeatsHTML"].map(n => fn(html, n)).join("\n"), S);
  return S;
}
const room = (phase, extra) => ({ status: "playing", round: 1, players: { a: { name: "Ann" }, b: { name: "Ben" }, c: { name: "Cy" }, d: { name: "Di" } }, imp: Object.assign({ phase, day: 2, silenced: "b", out: { d: { day: 1 } } }, extra) });
for (const lang of ["en", "ko"]){
  const S = page(lang, "a"), word = lang === "ko" ? "침묵" : "Silenced", rows = (r, lobby) => { S.impRenderPlayers(r, r.imp, lobby); return S.painted.mpPlayerList.split("<li ").slice(1); };
  const day = rows(room("debate"), false);
  check(lang + ": the silenced row has the night, the sign over the face and the stamped word", /is-hushed/.test(day[1]) && /hush-face.*hush-sign/.test(day[1]) && day[1].includes('hush-stamp">' + word + "<") && day[1].includes("Ben"));
  check(lang + ": nobody else has any of it, and Out keeps its own look", [0, 2, 3].every(i => !/hush/.test(day[i])) && /is-out/.test(day[3]) && /out-stamp/.test(day[3]) && !/is-out/.test(day[1]));
  check(lang + ": it is gone at night, in the results and in the lobby", ["night", "results"].every(p => !rows(room(p), false).join("").includes("hush")) && !rows(Object.assign(room("debate"), { status: "lobby" }), true).join("").includes("hush"));
  const off = room("debate"); off.players.b.online = false; const l = rows(off, false)[1];
  check(lang + ": someone who lost the connection reads as offline, once", !/hush-stamp/.test(l) && /pill-off/.test(l));
  const r = room("debate"), seats = S.impSeatsHTML(r, S.impWithHushed(r, ["a", "c"]), () => false, "imp.readyMark");
  check(lang + ": in the row of faces they stand at the end with the mark, said aloud too", /hush-face.*Ben.*hush-sign/.test(seats.split("imp-seat").pop()) && seats.includes("Ben, " + word) && (seats.match(/hush-face/g) || []).length === 1);
  check(lang + ": and they are not counted twice, nor when they are out", S.impWithHushed(r, ["a", "b"]).length === 2 && S.impWithHushed(room("debate", { out: { b: { day: 2 } } }), ["a"]).length === 1);
}
// Every other place uses the same two helpers.
const uses = [["the vote tiles", "impRenderVote"], ["the clue board", "impRenderClues"], ["the clue shown large", "impRenderSpot"], ["their own page", "impRenderStanding"]];
uses.forEach(u => check(u[0] + " show the mark", /impHushStamp\(\)/.test(fn(html, u[1])) && /impFace\(|hush-sign/.test(fn(html, u[1]))));
check("the names to suspect, the closed panel, the chat and the results too", /impFace\(room, pid\)/.test(fn(html, "impRenderQuick")) && /impFace\(impState\.room, pid\)/.test(html) && /from-hushed/.test(fn(html, "impMarkChat")) && /impMarkChat\(\)/.test(fn(html, "impRenderChatGate")) && /hush-sign/.test(fn(html, "impVotedForHTML")));
check("a mark in the page never moves: only the morning's scene does", !/\.hush-(stamp|sign|face)[^{]*\{[^}]*animation/.test(css.replace(/\.cine-hush[^}]*\}/g, "")) && /\.cine-hush \.hush-stamp\{[^}]*hushSlam/.test(css));
// The morning: one beat, one sound, for everyone.
const dawn = cine.slice(cine.indexOf("const DAWN_ASKS"), cine.indexOf("// ── 3. The count"));
check("the word lands with the bubble of the 3D film, whenever the words before it have been read", /hit: dawnHit\(\)/.test(cine) && /const DAWN_HIT = dawnHit\(\)/.test(dawn) && /hit: \(d\.hit \|\| 2100\) \/ 1000/.test(game) && /hh = hq \? hq\.at \+ \(hq\.hit \|\| 2\.1\)/.test(film));
check("one sound, on that beat, and none from the film", (dawn.match(/sfx\(/g) || []).length === 1 && dawn.indexOf('sfx("sus")') > dawn.indexOf("at: DAWN_HIT") && !/play\(/.test((game.match(/\n  morning\(d\)[^\n]*/) || [""])[0]));
check("nothing in the mark or the morning asks for a role", ![dawn, fn(rounds, "impFace"), fn(rounds, "impHushed"), fn(rounds, "impHushStamp"), fn(html, "impWithHushed")].some(s => /role|myReveal|impostorId|partners/.test(s.replace(/\/\/[^\n]*/g, "").replace(/role="/g, ""))));
check("whoever comes in later sees the bubble too", /quiet >= 0\) l\.push\(\{ k: 'silenced'/.test(game));
check("each scene starts clean, so an opening left early never hides the words of the next", /sceneEl\(\)\.className = "cine-scene";[^\n]*\n\s*sceneEl\(\)\.innerHTML = scene\.html;/.test(cine));
// Only impostors silence (the owner, 26 Dec 2026): the page's own night, many times over, with everybody picking.
(async () => {
  const pure = html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0];
  const S = { console, Math, window: {}, impState: {}, impIsHost: () => true, impSaveDeal(){}, impSeatedIds: r => Object.keys(r.players), impDawn: u => u, ImpCine: { dawns: () => 0 }, impPlayerName: (r, p) => p, impUnseal: async (p, i, box) => box, TWO: 0 };
  vm.createContext(S);
  vm.runInContext(read("impostor-bank.js") + "\n" + pure + "\n" + ["impTwoHidden", "impByWhom", "impClears", "impDayKey", "impIsOut", "impAliveIds"].map(n => fn(rounds, n)).join("\n") + "\nasync " + fn(rounds, "impNightPicks") + "\nasync " + fn(rounds, "impNightOver"), S);
  const n = { nights: 0, silenced: 0, own: 0, nobody: 0, wrong: 0, imp: 0, late: 0, words: 0 }, any = a => a[Math.floor(Math.random() * a.length)];
  for (let k = 0; k < 6000; k++){
    const size = 5 + k % 6, ids = [...Array(size)].map((_, i) => "p" + i), two = size >= 7 && k % 2 === 1, wolves = [any(ids)]; if (two) wolves.push(any(ids.filter(x => x !== wolves[0])));
    const players = {}, night = {}, deal = { impostorIds: wolves, out: {}, botPick: {}, lastSilenced: k % 3 ? any(ids) : null };
    ids.forEach(p => { players[p] = { isBot: Math.random() < .5 }; });
    if (two && k % 4 === 1) deal.out[wolves[1]] = { day: 1, role: "impostor" };
    const picksOf = {};
    ids.filter(p => !deal.out[p]).forEach(p => { const wolf = wolves.includes(p), to = any(ids.filter(x => x !== p)); if (wolf && k % 5 === 0) return;   // an impostor who picked nobody in time
      if (wolf){ picksOf[p] = to; if (players[p].isBot){ deal.botPick[p] = to; return; } } night[p] = { p: 1, i: 1, a: { to } }; });
    let sent = null, line = null; S.impState.room = { status: "playing", round: 1, players, imp: { phase: "night", day: 2, count: wolves.length, out: deal.out, night } };
    S.impState.roomRef = { update: u => { sent = u; } }; S.impChatPushEventT = key => { line = key; };
    await S.impNightOver(S.impState.room, deal);
    const to = sent["imp/silenced"]; n.nights++;
    if (!Object.keys(picksOf).length){ n.late++; if (to) n.wrong++; }
    if (to){ n.silenced++; if (!Object.values(picksOf).includes(to)) n.own++; if (wolves.includes(to)) n.imp++; if (line !== (wolves.filter(w => !deal.out[w]).length > 1 ? "imp.eventSilenced" : "imp.eventSilencedOne")) n.words++; } else n.nobody++;
  }
  check("in " + n.nights + " nights with everybody picking, only an impostor's pick silenced anyone (" + n.silenced + " silenced)", n.silenced > 2000 && n.own === 0);
  check("when no impostor picked in time (" + n.late + " nights), nobody was silenced", n.late > 500 && n.wrong === 0);
  check("and never an impostor", n.imp === 0);
  check("the chat says one or two impostors, as many as are still hidden", n.words === 0);
  for (const lang of ["en", "ko"]){
    const t = words(lang), notes = [1, 2, 3, 4].map(n => [t("imp.cardImpNight" + n), t("imp.cardWordNight" + n)]);
    check(lang + ": the night asks everybody one question, and nothing under it speaks of silencing", !/silen|침묵/i.test(["imp.nightAsk", "imp.nightNote", "imp.nightNoted", "imp.pickedMark", "imp.nightCount"].map(k => t(k)).join()));
    check(lang + ": what a pick does stands on the card, an impostor's says silenced, nobody else's does", notes.every(([a, b]) => (lang === "ko" ? /밤에 고른 사람은 .*침묵해요/ : /Your pick at night is silenced/).test(a) && (lang === "ko" ? /밤에는 의심스러운/ : /At night, pick who you suspect/).test(b) && !/silen|침묵/i.test(b)));
    check(lang + ": the morning, the chat and the notes say who did it", ["imp.cineDawnWho", "imp.eventSilenced", "imp.hushYou", "imp.hushOther"].every(k => (lang === "ko" ? /^임포스터가 .*침묵시켰어요/ : /^The impostors silenced /).test(t(k, { name: "Mia" })) && (lang === "ko" ? /^임포스터가 / : /^The impostor silenced /).test(t(k + "One", { name: "Mia" }))));
  }
console.log("check-v2-silenced: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
})();
