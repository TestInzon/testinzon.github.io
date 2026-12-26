// tests/check-v2-stand-round.js: on the stand, and the last note (26 Dec 2026).
//
// The owner, about two ideas: "Let's do first two but make it epic!" Whoever has the most votes speaks, then everybody
// else chooses, send away or stay; and everybody has one small private note that opens when they are out.
// Fails when:
//   somebody is sent away by half or less, or a missing answer counts as anything but Stay
//   an answer can be read in the room before all are in, or one answer is longer than another
//   who chooses, when, or what is asked looks at a role
//   the note leaves the device while it is written, or opens for somebody who is still in
//   Fast mode has a speech, or the accused has a say in their own verdict
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); } };
const html = read("impostor.html"), rounds = read("impostor-rounds.js"), app = read("app-common.js"), css = read("impostor-scenes.css"), cine = read("impostor-cine.js"), scenes = read("impostor-scenes.js");
const plain = s => s.replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1");
const fn = (src, n) => { const i = src.search(new RegExp("(async )?function " + n + "\\(")); if (i < 0) throw new Error("no " + n); const l = src.slice(i, src.indexOf("\n", i)); return plain(/\}\s*(\/\/.*)?$/.test(l) ? l : src.slice(i, src.indexOf("\n}", i) + 2)); };
const word = (k, lang) => (new RegExp('"' + k.replace(/\./g, "\\.") + '": *\\{ en: "([^"]*)", ko: "([^"]*)"').exec(app) || [])[lang === "ko" ? 2 : 1] || "";
const pure = html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0];
function world(me, cinematic){
  const kept = {}, S = { console, Math, window: {}, document: { dispatchEvent(){}, getElementById: () => null }, CustomEvent: function(){}, setTimeout: (f, ms) => { S.later.push([S.now + (ms || 0), f]); }, later: [], impState: { playerId: me, code: "AB", hostProcessed: {} }, sessionStorage: { getItem: k => kept[k] || null, setItem: (k, v) => { kept[k] = v; } }, kept, now: 1e6,
    impNowMs: () => S.now, impServerNow: () => S.now, impSubtle: () => ({}), impIsHost: () => true, impSaveDeal(){}, impSeatedIds: r => Object.keys(r.players), impPlayerName: (r, p) => p, impWatching: (r, p) => !!(r.imp.out || {})[p], impCinematic: () => cinematic, impAbsentPastGrace: p => !!p.gone, impVoteRequiredIds: (r, ids) => ids.filter(p => !r.players[p].gone),
    ImpCine: { called: () => 4000, sfx(){}, busy: () => false }, ImpTalk: {}, impBotSends: 0, impBotSendsAway: () => S.botSays(), botSays: () => false, impRenderStand(){}, impRenderNote(){}, containsProfanity: t => /badword/.test(t), impChatNamesWord: (r, t) => /manna/i.test(t), impChatPushEventT: (k, p) => { S.said.push([k, p]); }, said: [], impBotSays: (id, n, k) => { S.spoken.push([id, k, S.now]); }, spoken: [],
    impUnseal: async (p, i, box) => JSON.parse(box), impSeal: async (v, n, keys) => { S.sealed.push({ v, n }); return { p: "p", i: "i", boxes: keys.map(() => JSON.stringify(v)) }; }, sealed: [], impVoteOver: (...a) => { S.over = a; } };
  S.writes = []; const ref = at => ({ child: k => ref(at + "/" + k), set: async v => { S.writes.push([at.slice(1), v]); }, update: async u => { Object.keys(u).forEach(k => S.writes.push([k, u[k]])); } }); S.impState.roomRef = ref("");
  vm.createContext(S); vm.runInContext((pure + "\n" + rounds).replace(/^(async )?function (impUnseal|impSeal|impSubtle|impVoteOver|impCinematic|impAbsentPastGrace|impVoteRequiredIds)\(/gm, "$1function old_$2("), S); return S;
}
const V = (S, k) => vm.runInContext(k, S);
(async () => {
  // 1. The verdict, for every number of people and every number of votes.
  let wrong = [], late = [], who = [];
  for (let n = 3; n <= 10; n++) for (let k = 0; k <= n - 1; k++) for (const silent of [0, 1, 2]) for (const gone of [0, 1]){
    if (k + silent + gone > n - 1) continue;
    const ids = [...Array(n)].map((_, i) => "p" + i), S = world("p1", true), players = {}, choice = {}; ids.forEach((p, i) => { players[p] = { cardKey: "k", name: p, isBot: i === 1 }; });
    const judges = ids.slice(1), deal = { impostorIds: ["p0"], out: {}, votes: [], choice: { day: 2 } };
    judges.forEach((p, i) => { const away = i < k; if (i >= n - 1 - gone){ players[p].gone = true; return; } if (i >= n - 1 - gone - silent) return; if (players[p].isBot){ deal.choice[p] = away; choice[p] = { d: 1 }; } else choice[p] = { p: 1, i: 1, a: JSON.stringify({ v: away ? 1 : 0 }) }; });
    if (players.p1.gone || !choice.p1){ players.p1.gone = false; }
    S.impState.room = { status: "playing", round: 1, hostId: "p1", players, imp: { phase: "decide", day: 2, days: 3, out: {}, choice, stand: { pid: "p0" }, will: { p: 1, i: 1, a: JSON.stringify({ n: "Watch p2." }) } } };
    await S.impDecided(S.impState.room, deal); const counted = n - 1 - gone, away = k * 2 > counted, said = deal.said;
    if (said.away !== away || (S.over[3] === "p0") !== away) wrong.push([n, k, silent, gone, said.away]);
    const note = (said.also || {})["imp/notes/p0"]; if (away ? !note || note.text !== "Watch p2." : !!said.also) late.push([n, k]);
    if (said.order.some(a => a.pid === "p0") || said.order.length !== counted) who.push([n, k, said.order.length]);
    const last = said.order[said.order.length - 1]; if (last && said.order.some(a => a.away === away) && last.away !== away) who.push("last");
  }
  check("more than half send somebody away; a draw, or no answer, is Stay", !wrong.length, wrong.slice(0, 5));
  check("the note opens exactly when its writer is sent away", !late.length, late.slice(0, 5));
  check("everybody but the accused is counted, once, and the answer that settles it comes last", !who.length, who.slice(0, 5));

  // 2. What an answer looks like in the room.
  for (const [me, away] of [["p2", true], ["p2", false]]){ const S = world(me, true); S.impState.room = { status: "playing", round: 1, hostId: "p1", players: { p0: {}, p1: { cardKey: "k" }, p2: {}, p3: {} }, imp: { phase: "decide", day: 1, days: 3, out: {}, stand: { pid: "p0" }, decideFrom: 0, decideEndsAt: 2e6 } };
    S.impChoose(away); await new Promise(r => setImmediate(r)); const w = S.writes[0] || []; check("my answer goes locked, one size for both", w[0] === "imp/choice/p2" && Object.keys(w[1]).sort().join() === "a,i,p" && S.sealed[0].n === V(S, "IMP_CHOICE_BYTES"), w);
    S.impState.playerId = "p0"; S.writes = []; S.impChoose(true); await new Promise(r => setImmediate(r)); check("the accused has no answer to give", !S.writes.length); }
  check("without the locks of an old browser it still can be given, and nobody's page shows it", /Object\.keys\(choice\)|choice\[x\]/.test(fn(html, "impRenderStand")) && !/choice\[x\]\.v|\.choice\[[^\]]+\]\.v/.test(plain(html) + plain(cine) + plain(scenes)));

  // 3. The way there: with a speech, and in Fast mode without.
  for (const c of [true, false]){ const S = world("p1", c); S.impState.room = { status: "playing", round: 1, hostId: "p1", players: { p0: {}, p1: {}, p2: {}, p3: {} }, imp: { phase: "vote", day: 1, days: 3, out: {} } }; S.impCallStand(S.impState.room, "p0", null); const u = Object.fromEntries(S.writes);
    check(c ? "Cinematic: fifteen seconds to speak" : "Fast mode: straight to the choice", c ? u["imp/phase"] === "stand" && u["imp/standEndsAt"] - u["imp/standFrom"] === 15000 : u["imp/phase"] === "decide" && !("imp/standFrom" in u) && u["imp/decideEndsAt"] - u["imp/decideFrom"] === 10000, u); }
  { const S = world("p1", true), base = { status: "playing", round: 1, hostId: "p1", players: { p0: {}, p1: {}, p2: {}, p3: {} } }, r = (more, players) => S.impState.room = Object.assign({}, base, players ? { players } : {}, { imp: Object.assign({ phase: "stand", day: 1, days: 3, out: {}, stand: { pid: "p0" }, standFrom: 1e6, standEndsAt: 1015e3 }, more) });
    S.now = 1010e3; S.impStandHost(r({}), { out: {} }); check("nobody is cut off", !S.writes.length); S.impStandHost(r({ stand: { pid: "p0", done: true } }), { out: {} }); check("“That's all” ends it early", Object.fromEntries(S.writes)["imp/phase"] === "decide");
    S.impState.hostProcessed = {}; S.over = null; S.impStandHost(r({}, { p1: {}, p2: {}, p3: {} }), { out: {} }); check("whoever leaves the room on the stand is not judged: the round goes on", S.over && S.over[3] === null); }

  // 4. No role in any of it.
  const asked = ["impStandPid", "impDeciders", "impCallStand", "impStandHost", "impAnswersInOrder", "impDecided", "impMyChoice", "impChoose", "impChoiceWrite", "impStandSays", "impSpeak", "impSpoken", "impBotSpeaks", "impBotChooses", "impNoteMine", "impNoteWrong", "impNoteOf", "impNoteOpens", "impWillBeat", "impNotesOpenAll"].map(n => [n, fn(rounds, n)]).concat([["impRenderStand", fn(html, "impRenderStand")], ["impRenderNote", fn(html, "impRenderNote")]]);
  const role = asked.filter(([, s]) => /impostorId|guardianId|watchmanId|myReveal|\.role\b|\.job\b|deal\.word/.test(s)).map(a => a[0]); check("nothing about the stand or the note looks at a role", !role.length, role);
  check("when a bot answers has only chance in it", /1200 \+ Math\.random\(\) \* 4300/.test(fn(rounds, "impBotChooses")));

  // 5. The note stays here while it is written.
  const typed = fn(html, "impNoteTyped"); check("writing a note sends nothing and shows nobody", !/roomRef|TPLive|update\(|\.set\(|typing/.test(typed), typed);
  check("live.js is not told that somebody writes one", !/impNote/.test(read("live.js")));
  { const S = world("p2", true), room = S.impState.room = { status: "playing", round: 1, hostId: "p1", players: { p0: {}, p1: {}, p2: {} }, imp: { phase: "clues", day: 1, out: {} } };
    S.impNotes(room).last = "Hello all"; check("mine is mine", S.impNoteMine(room) === "Hello all"); S.impNotes(room).last = "It is manna"; check("a word on the board stays out of it", S.impNoteMine(room) === ""); S.impNotes(room).last = "you badword"; check("and unkind words", S.impNoteMine(room) === "");
    S.impNotes(room).last = "x".repeat(400); check("it is never longer than it may be", S.impNoteMine(room).length === V(S, "IMP_NOTE_MAX")); const u = {}; S.impNoteOpens(u, room, "p0", ""); check("no note is no note", u["imp/notes/p0"] === null); }
  check("the longest note, in Korean, fits its box beside a choice", Buffer.byteLength(JSON.stringify({ to: "x".repeat(40), n: "가".repeat(140) })) <= +/IMP_PICK_BYTES = (\d+)/.exec(rounds)[1], Buffer.byteLength(JSON.stringify({ to: "x".repeat(40), n: "가".repeat(140) })));
  check("each has the same button for it, whatever their card says", (html.match(/id="impNoteBtn"/g) || []).length === 1 && !/impNoteBtn[^\n]*role/.test(html));

  // 6. Kind words, both languages.
  const keys = [...new Set([...app.matchAll(/"(imp\.(?:stand|decide|note|hStand|botNote|sc|event(?:Stand|Stays))[A-Za-z0-9]*)":/g)].map(m => m[1]))]; check("there are words for it", keys.length > 25, keys.length);
  // 4. The one just sent away hasn't left: the round's end comes from the vote, once, with who it was in it.
  { const S = world("p1", true); S.ends = []; vm.runInContext("impFinishRound = function(){ ends.push([].slice.call(arguments, 3)); }", S); const at = out => ({ round: 1, players: { p0: {}, p1: {}, p2: {}, p3: {} }, imp: { phase: "decide", day: 2, days: 3, out } }), deal = { impostorIds: ["p1"], out: { p2: { day: 1, role: "innocent", night: true }, p0: { day: 2, role: "innocent" } }, votes: [] };
    let r = at({ p2: deal.out.p2 }); check("sent away a moment ago and not yet in the room: the watch for leavers keeps still", S.impLeavers(r, r.imp, deal) === false && !S.ends.length, S.ends);
    r = at({ p2: deal.out.p2 }); delete r.players.p3; check("but somebody who really leaves ends it", S.impLeavers(r, r.imp, { impostorIds: ["p1"], out: { p2: deal.out.p2 }, votes: [] }) === true && S.ends.length === 1 && S.ends[0][2] === "equal", S.ends); }

  const harsh = keys.filter(k => /\b(kill|dead|die|trial|guilty|execut|hang|murder)/i.test(word(k, "en")) || /죽|처형|유죄|살인|사형/.test(word(k, "ko"))); check("nobody is killed, tried or hanged", !harsh.length, harsh);
  check("each in both languages", keys.every(k => word(k, "en") && /[가-힣]/.test(word(k, "ko"))), keys.filter(k => !/[가-힣]/.test(word(k, "ko"))));
  check("a missing note has its own kind line", !!word("imp.scNoNote", "en"));
  console.log((fail ? "FAILED" : "ok") + " check-v2-stand-round: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
