/* check-v2-night.js: the night takes somebody out, a Guardian saves, a Watchman sees (v2.537.0).
   The owner, 26 December 2026: "Saving someone from being out is much more dramatic"; the first night is safe; everybody
   sees who was saved; the Guardian "can save the same person infinite times even if themselves", "Guardians cannot be
   impostors"; "no one is meant to know who is the guardian while they're having their time to choose who to guard or else
   impostor will know. Same for Watchman". It plays thousands of the page's own nights and fails when
     somebody is out in the first night, or somebody saved, or an impostor, or by any pick but an impostor's;
     a room's data, the time of a write or its size differs by part, or a night ends sooner because all have chosen;
     the Watchman's answer is wrong, late, missing after they were taken out, or something only they are sent;
     a word speaks of killing, or a save says who the Guardian is.
   How it looks and sounds from the four seats: tests/hidden.mjs and tests/heard.mjs.   node tests/check-v2-night.js */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); } };
const html = read("impostor.html"), rounds = read("impostor-rounds.js"), cine = read("impostor-cine.js"), app = read("app-common.js"), css = read("impostor-cine.css");
const fn = (src, n) => { const i = src.search(new RegExp("(async )?function " + n + "\\(")); if (i < 0) throw new Error("no " + n); const l = src.slice(i, src.indexOf("\n", i)); return /\}\s*(\/\/.*)?$/.test(l) ? l : src.slice(i, src.indexOf("\n}", i) + 2); };
const word = (k, lang) => (new RegExp('"' + k.replace(/\./g, "\\.") + '": *\\{ en: "([^"]*)", ko: "([^"]*)"').exec(app) || [])[lang === "ko" ? 2 : 1] || "MISSING";
const pure = html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0], any = a => a[Math.floor(Math.random() * a.length)];
function world(me){
  const S = { console, Math, ImpTalk: {}, window: {}, document: { dispatchEvent(){} }, CustomEvent: function(){}, setTimeout, impState: { playerId: me, code: "AB", hostProcessed: {} }, sessionStorage: { getItem: () => null, setItem(){} }, now: 0, impNowMs: () => S.now, impSubtle: () => ({}), impIsHost: () => true, impSaveDeal(){}, impSeatedIds: r => Object.keys(r.players), ImpCine: { dawns: () => 5000, sfx(){} }, impPlayerName: (r, p) => p, impWatching: (r, p) => !!(r.imp.out || {})[p],
    impUnseal: async (p, i, box) => JSON.parse(box), impSeal: async (v, n, keys) => { const s = JSON.stringify(v); S.sealed.push({ v, n, long: Buffer.byteLength(s) }); return { p: "p", i: "i", boxes: keys.map(() => s) }; }, sealed: [], impRenderRound(){}, impRenderNight(){}, impBotPoints: (r, d, id, only) => any(only), impFinishRound: (...a) => { S.finished = a; }, impChatPushEventT: k => { S.said.push(k); }, said: [] };
  vm.createContext(S); vm.runInContext(read("impostor-bank.js") + "\n" + pure + "\n" + rounds.replace(/^(async )?function (impUnseal|impSeal|impSubtle|impFinishRound)\(/gm, "$1function old_$2("), S);
  return S;
}
(async () => {
  // 1. Many nights, all sizes, everybody choosing whatever they like.
  const n = { nights: 0, taken: 0, saved: 0, first: 0, wrong: 0, imp: 0, own: 0, seen: 0, lies: 0, missing: 0, sizes: new Set(), chat: 0, ended: 0, odd: 0 };
  for (let k = 0; k < 6000; k++){
    const size = 4 + k % 7, ids = [...Array(size)].map((_, i) => "p" + i), mix = ids.slice().sort(() => Math.random() - .5), wolves = mix.slice(0, size >= 7 ? 2 : 1), guard = mix[2], watch = size >= 7 ? mix[3] : null, S = world(ids[0]), day = 1 + k % 3, players = {}, night = {}, want = {};
    ids.forEach(p => { players[p] = { isBot: Math.random() < .4, cardKey: "key-" + p, name: p }; });
    const deal = { impostorIds: wolves, guardianId: guard, watchmanId: watch, out: {}, votes: [], ghostKey: "k" };
    if (k % 5 === 0 && size >= 6) deal.out[mix[size - 1]] = { day: 1, role: "innocent" }; if (k % 7 === 0) deal.out[guard] = { day: 1, role: "innocent" };
    const alive = ids.filter(p => !deal.out[p]);
    alive.forEach(p => { if (players[p].isBot) return; const to = Math.random() < .1 ? "" : any(alive); night[p] = { p: 1, i: 1, a: JSON.stringify({ to }) }; want[p] = to; });
    S.impState.room = { status: "playing", round: 1, hostId: ids[0], players, imp: { phase: "night", day, days: 5, size, count: wolves.length, out: deal.out, night, quiet: false } };
    let sent = null; S.impState.roomRef = { update: u => { sent = u; } };
    await S.impNightOver(S.impState.room, deal); if (S.finished){ sent = S.finished[8] || S.finished[7]; n.ended++; } n.nights++;
    const taken = sent["imp/taken"], saved = sent["imp/saved"], picks = Object.assign({}, deal.botNight || {}, want);
    if (day === 1 && (taken || saved)) n.first++;
    if (taken){ n.taken++; if (wolves.includes(taken)) n.imp++; if (!wolves.some(w => !deal.out[w] && picks[w] === taken)) n.own++; if (picks[guard] === taken && !(deal.out[guard] || {}).day === false && !((deal.out[guard] || {}).day && !(deal.out[guard] || {}).night)) n.wrong++; }
    if (saved){ n.saved++; if (picks[guard] !== saved || deal.out[guard]) n.wrong++; if (deal.out[saved]) n.wrong++; }
    if (S.said.length !== (taken || saved ? 1 : 0)) n.chat++;
    // the morning's word: everybody who was in and can open one gets one, all of one size
    const got = Object.keys(sent).filter(x => /^imp\/morning\//.test(x)).map(x => x.slice(12)), people = alive.filter(p => !players[p].isBot); if (got.sort().join() !== people.sort().join()) n.missing++;
    if (new Set(S.sealed.map(x => x.n)).size > 1 || S.sealed.some(x => x.long > x.n)) n.sizes.add("size");
    got.forEach(p => { const v = JSON.parse(sent["imp/morning/" + p].box); if (p !== watch && Object.keys(v).join() !== "d") n.odd++; if (p === watch && v.who){ n.seen++; if (!!v.bad !== wolves.includes(v.who) || v.who !== want[p]) n.lies++; } if (p === watch && want[p] && want[p] !== p && !v.who) n.lies++; });
  }
  check("over " + n.nights + " nights the first takes nobody (" + n.taken + " taken, " + n.saved + " saved later)", n.first === 0 && n.taken > 1200 && n.saved > 80, n);
  check("never an impostor, and only by an impostor's pick", n.imp === 0 && n.own === 0, [n.imp, n.own]);
  check("the Guardian's own pick saves, whoever it is, and nobody else's", n.wrong === 0, n.wrong);
  check("the Watchman hears the truth about whom they watched, also when they were taken that night (" + n.seen + " times)", n.seen > 600 && n.lies === 0, n.lies);
  check("everybody gets a morning's word at the same moment, all as long, and only the Watchman's says something", n.missing === 0 && n.odd === 0 && !n.sizes.size, [n.missing, n.odd, [...n.sizes]]);
  check("the chat tells it once", n.chat === 0, n.chat); check("a night can end the round", n.ended > 0);

  // 2. Four seats, one night: what the room can see of each, beat by beat.
  const trail = {};
  for (const [who, tap] of [["impostor", 900], ["guardian", 14000], ["watchman", null], ["civilian", 4000]]){
    const S = world("me"), sent = []; S.impState.myReveal = { round: 1, role: who === "impostor" ? "impostor" : "faithful", job: /impostor|civilian/.test(who) ? "" : who };
    S.impState.roomRef = { child: p => ({ set: v => { sent.push([S.now, p, Object.keys(v).join(), S.sealed[S.sealed.length - 1].n]); return Promise.resolve(); } }) };
    S.impState.room = { status: "playing", round: 1, hostId: "h", players: { me: {}, h: { cardKey: "x" }, a: {}, b: {} }, imp: { phase: "night", day: 2, size: 7, nightFrom: 1000, nightEndsAt: 21000 } };
    for (S.now = 0; S.now < 21000; S.now += 250){ if (S.now >= 1000 && tap !== null && S.now - 1000 >= tap && !S.impState.nightPick) S.impNightPick("a"); S.impNightBeat(S.impState.room); await 0; await 0; await 0; await 0; }
    trail[who] = JSON.stringify(sent); if (who === "impostor") check("a box goes out on fixed beats, the last just before the end", sent.length === 4 && sent[3][0] >= 19500, sent);
  }
  check("the four parts leave the same trail in the room: times, places, sizes, picked early, late or never", new Set(Object.values(trail)).size === 1, trail);
  check("no tap is written, and nobody is told who has chosen", !/roomRef|impSeal/.test(fn(rounds, "impNightPick")) && !/imp\.night\)|night\[/.test(fn(html, "impRenderNight").replace(/ghostNight/g, "")));
  const host = fn(rounds, "impNightHost"); check("the night ends by the clock alone", /if \(now >= imp\.nightEndsAt \+ \(imp\.quiet \? 0 : IMP_BEAT_LATE_MS\) && impOnce\(/.test(host) && !/impAliveIds|\.every\(|\.night\b/.test(host), host);
  const Z = world("me"); check("as long whatever happened before: by the size at the start, never by who is still in", Z.impNightMs(6) === 15000 && Z.impNightMs(7) === 20000 && /impNightMs\(size\)/.test(fn(rounds, "impDusk")) && [4, 6, 7, 10].every(s => Z.impNightCalls(Z.impParts(s, true), 2).length === (s < 7 ? 2 : 3)));
  // 3. Who can be what.
  const dealt = fn(html, "impDealRound"); check("Guardian and Watchman are dealt among the civilians, never the same one", /guardianId/.test(dealt) && /watchmanId/.test(dealt) && /indexOf\(pid\) === -1/.test(dealt)); check("Fast mode has no nights, so no roles", !Z.impParts(9, false).guardian && !Z.impParts(9, false).watchman && Z.impParts(4, true).guardian && !Z.impParts(3, true).guardian && Z.impParts(7, true).watchman && !Z.impParts(6, true).watchman);
  // 4. Words.
  const keys = [...new Set((app.match(/"imp\.[A-Za-z0-9]+": *\{ en/g) || []).map(x => x.slice(1, x.indexOf('"', 1))))];
  for (const lang of ["en", "ko"]){
    const bad = keys.filter(k => (lang === "ko" ? /죽|살해|사망|처형|침묵/ : /\b(kill|killed|dead|die[ds]?|murder|hang|execut|silenc)\w*/i).test(word(k, lang))); check(lang + ": nobody is killed or silenced, they are taken, saved or out", !bad.length, bad);
    check(lang + ": a save names who was saved, never the Guardian", ["imp.scSaved", "imp.eventSaved"].every(k => (word(k, lang).match(/\{/g) || []).length === 1 && /\{name\}/.test(word(k, lang))) && ["imp.scSavedSub", "imp.eventSaved"].every(k => (lang === "ko" ? /수호자/ : /Guardian/).test(word(k, lang)))); }
  check("the morning tells nobody's part", !/role ===|myReveal|guardianId|watchmanId|partners/.test((x => x.slice(x.indexOf("function morning("), x.indexOf("/* ── The stand without")))(read("impostor-scenes.js"))));
  console.log("check-v2-night: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
