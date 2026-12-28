// check-v21000 — Impostor's film (impostor-cine.js), run for real on a
// made-up clock, in English and Korean. Takes over check-v2900 (the card's
// pictures) and the reveal part of check-v2947.
// Fails if: a scene plays on a first draw; the role or the word is in the
// page before the player taps, or stays after; the wolf turns before the
// room's choice is shown; an innocent is unmasked; a tap can't move a film
// on; a fast bot's guess cuts the verdict short; the points never count;
// a sound or a line it asks for doesn't exist; or a title card lets a vote
// through unseen.
// node tests/check-v21000.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const code = read("impostor-cine.js"), css = read("impostor-cine.css").replace(/\/\*[\s\S]*?\*\//g, ""), html = read("impostor.html"), app = read("app-common.js"), sfxjs = read("sfx.js");
const word = (key, lang, p) => {
  const m = app.match(new RegExp('"' + key.replace(/\./g, "\\.") + '":\\s*\\{([^\\n]*)\\}'));
  const v = m && m[1].match(new RegExp("\\b" + lang + ': "((?:[^"\\\\]|\\\\.)*)"'));
  return v ? v[1].replace(/\\"/g, '"').replace(/\{(\w+)\}/g, (_, k) => (p || {})[k] === undefined ? "{" + k + "}" : p[k]) : "MISSING " + key;
};
function stage(lang, opt){
  opt = opt || {};
  let clock = 1000; const q = []; let id = 0;
  const log = [], sounds = [], handlers = {};
  const node = cls => {
    const set = new Set(), n = { cls: set, children: [], style: {}, attrs: {}, on: {}, _h: "", _t: "", isConnected: true, offsetWidth: 1, hidden: false,
      classList: { add: (...c) => c.forEach(x => set.add(x)), remove: (...c) => c.forEach(x => set.delete(x)), toggle: (c, on) => on ? set.add(c) : set.delete(c), contains: c => set.has(c) },
      setAttribute(k, v){ n.attrs[k] = v; }, getAttribute(k){ return n.attrs[k] === undefined ? null : n.attrs[k]; },
      addEventListener(e, f){ n.on[e] = f; }, focus(){}, blur(){}, appendChild(){}, querySelectorAll: () => opt.rows || [],
      insertAdjacentHTML: (w, h) => log.push({ cls, html: h }), querySelector: s => n.parts[s] || (n.parts[s] = node(s)), parts: {} };
    Object.defineProperty(n, "className", { get: () => [...set].join(" "), set: v => { set.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => set.add(x)); } });
    Object.defineProperty(n, "innerHTML", { get: () => n._h, set: v => { n._h = v; log.push(/^\.?cine-(line|sub|word)$/.test(cls) ? { at: clock, cls, text: v } : { at: clock, cls, html: v }); } });
    Object.defineProperty(n, "textContent", { get: () => n._t, set: v => { n._t = v; log.push({ at: clock, cls, text: v }); } });
    return n;
  };
  const body = [], els = {}, moments = [];
  const ctx = vm.createContext({
    console, performance: { now: () => clock }, Date, Math, Number, String, Object, Infinity,
    setTimeout: (f, ms) => { q.push({ at: clock + (ms || 0), f, id: ++id }); return id; }, clearTimeout: i => { const k = q.findIndex(x => x.id === i); if (k >= 0) q.splice(k, 1); },
    setInterval: () => 1, requestAnimationFrame: f => { q.push({ at: clock + 16, f: () => f(clock), id: ++id }); return id; },
    Image: function(){}, window: {}, 
    document: { hidden: false, activeElement: null, createElement: () => node("root"), body: { appendChild: n => body.push(n) }, addEventListener: (e, f) => { handlers[e] = f; },
      getElementById: i => els[i] || (els[i] = node(i)), querySelectorAll: () => [] },
    RRG: { t: (k, p) => word(k, lang, p), both: (k, p) => [word(k, "en", p), word(k, "ko", p)], ic: () => "" }, escapeHTML: s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"),
    $: i => els[i] || (els[i] = node(i)), avatarHTML: p => "<img " + (p.name || "") + ">",
    impReducedMotion: () => !!opt.still, impIsDesktop: () => false, impNowMs: () => clock, impServerNow: () => clock, impRestTaps: ms => { ctx.rested = ms; }, musicPrefMuted: () => !!opt.muted, musicPrefEnabled: () => true, musicPrefVolume: () => .5,
    impSeatedIds: r => Object.keys(r.players), encodeURIComponent, botWords: s => ctx.escapeHTML(s), isBotSeat: () => false, impNameHTML: (r, pid) => ctx.escapeHTML(ctx.impPlayerName(r, pid)),
    impPlayerName: (r, pid) => (r.players[pid] || {}).name || "?", impWordLabel: w => w, impKo: () => lang === "ko", IMP_HANGUL: /[\uAC00-\uD7A3]/, impSeatedIds: r => Object.keys(r.players), impPartsOf: () => ({ guardian: true, watchman: true }), impBankEntry: () => null, IMPOSTOR_BANK: null, impWordSize: () => "", impCategoryLabel: i => "CAT", impWatching: (r, pid) => !!opt.watching,
    impGone: s => s, impOutStamp: () => "OUT", 
    impState: { code: "ABC", playerId: "me", room: null, myReveal: null },
    impMoment: n => moments.push(n), impWinners: r => r.voided || !r.impostorId ? "" : r.caught && !r.stealSuccess ? "civilians" : "impostors", impCinematic: r => ((r || {}).imp || {}).cinematic !== false, impCanWrite: () => false, impTwoHidden: i => (i || {}).count > 1, impLong: i => ((i || {}).days || 1) > 1, impByWhom: (i, a, b) => (i || {}).count > 1 ? a : b, impPartsOf: r => ({ guardian: ((r.imp || {}).size || 0) >= 4, watchman: ((r.imp || {}).size || 0) >= 7 }), impNightCalls: () => [], impNightQuietSay: () => "QUIET", IMP_GUARD_MIN: 4, impNoteLine: n => (n && (n.text || n.key)) || "", impStandPid: r => (((r || {}).imp || {}).stand || {}).pid || "", impStandSays: () => "", IMP_DAYS: 5
  });
  vm.runInContext(["impImpostorIds", "impWide", "impCardHTML", "impCardGoal", "impCardText", "impCardFit", "impWordIs", "impCardsOf", "impCardSay", "impSameSize", "impTwoRows"].map(n => html.slice(html.indexOf("function " + n + "("), html.indexOf("\n}", html.indexOf("function " + n + "(")) + 2).replace(/^(function impImpostorIds.*)[\s\S]*$/, "$1")).join("\n"), ctx);
  ctx.window.TPSfx = { play: (n) => { sounds.push({ at: clock, n }); } };
  vm.runInContext(code, ctx); { const was = ctx.document.addEventListener; ctx.document.addEventListener = () => {}; vm.runInContext(read("impostor-scenes.js"), ctx); ctx.document.addEventListener = was; ctx.ImpScenes = ctx.window.ImpScenes; }   // the mornings are played there
  const cine = ctx.window.ImpCine;
  return { ctx, cine, moments, log, sounds, handlers, els, get root(){ return body[0]; }, get clock(){ return clock; },
    draw(room){ ctx.impState.room = room; cine.sync(room); },
    run(ms){ const end = clock + ms; for (;;){ q.sort((a, b) => a.at - b.at || a.id - b.id); if (!q.length || q[0].at > end) break; const j = q.shift(); clock = Math.max(clock, j.at); j.f(); } clock = end; },
    tap(){ body[0].on.click({}); }, ready(){ body[0].on.click({ target: { closest: q => q === ".cine-go" ? {} : null } }); }, lines: () => log.filter(l => l.text !== undefined).map(l => l.text), shown: () => log.map(l => l.html || l.text || "").join("\n") };
}
const P = { me: { name: "Mia" }, a: { name: "Nathan", isBot: true }, b: { name: "Joel", isBot: true } };
const lobby = { status: "lobby", round: 0, players: P, imp: {} };
const at = (phase, more, round) => ({ status: "playing", round: round || 1, players: P, imp: Object.assign({ phase, turnPid: "a", categoryId: "c" }, more) });
const RES = (r) => Object.assign({ word: "Immanuel", impostorId: "a", accusedId: "a", caught: true, stealSuccess: false, stealPicks: [], points: { me: 40, a: 0, b: 30 } }, r);

for (const lang of ["en", "ko"]){
  const L = lang + ": ", T = (k, p) => word(k, lang, p);
  // the deal
  let s = stage(lang); s.draw(lobby);
  check(L + "nothing plays on the first draw", !s.root && !s.sounds.length || s.root.hidden);
  s.ctx.impState.myReveal = { round: 1, role: "faithful", word: "Immanuel" };
  s.draw(at("clues")); s.run(1500);
  check(L + "a round opens on the deal", !s.root.hidden && s.shown().includes(T("imp.cineOne")) && s.sounds.some(x => x.n === "deal"));
  check(L + "the word is not in the page before the tap", !s.shown().includes("Immanuel"));
  s.tap(); s.run(500);
  check(L + "a tap turns the card to the word", s.root.parts[".cine-card"].cls.has("is-open") && s.shown().includes("Immanuel"));
  s.run(600); s.tap(); s.run(500); check(L + "a tap beside the card leaves it there", !s.root.hidden && s.root.parts[".cine-card"].cls.has("is-open"));
  s.ready(); s.run(500);
  check(L + "\"I'm ready\" goes to the board, and the word leaves the page", s.root.hidden && s.root.parts[".cine-scene"].innerHTML === "");
  s = stage(lang); s.draw(lobby); s.ctx.impState.myReveal = { round: 1, role: "impostor" }; s.draw(at("clues")); s.run(1500);
  check(L + "nor is the role", !s.shown().replace(/\n/g, " ").includes(T("imp.cardBlend")));
  s.tap(); s.run(500);
  check(L + "the impostor turns over the same card as everyone, and is told in words", !s.shown().includes("back-wolf") && !s.root.cls.has("danger") && s.shown().replace(/\n/g, " ").includes(T("imp.cardBlend")) && s.sounds.some(x => x.n === "hush"));   // v2.221.0: the same sound as for everyone, check-v22210
  s.ctx.document.hidden = true; s.handlers.visibilitychange();
  check(L + "switching tabs hides it", s.root.hidden && s.root.parts[".cine-scene"].innerHTML === "");
  s = stage(lang); s.draw(lobby); s.draw(at("clues")); s.run(1500); s.tap(); s.run(100);
  check(L + "a card still on its way says so, then lands", s.shown().includes(T("imp.cardOnWay")));
  s.ctx.impState.myReveal = { round: 1, role: "faithful", word: "Immanuel" }; s.draw(at("clues"));
  check(L + "… and lands", s.shown().includes("Immanuel"));
  s = stage(lang, { watching: true }); s.draw(lobby); s.draw(at("clues")); s.run(300);
  check(L + "a spectator gets a title, never a card", s.root.cls.has("soft") && !s.shown().includes("cine-deal"));

  // titles
  s = stage(lang); s.draw(at("debate")); s.draw(at("vote")); s.run(100);
  check(L + "the vote's title rests taps for as long as it hides the board", s.root.cls.has("soft") && s.ctx.rested >= 1400);
  s.run(3500); check(L + "and leaves by itself", s.root.hidden);

  // caught
  s = stage(lang); s.draw(at("vote")); s.draw(at("steal", { result: { accusedId: "a" } })); s.run(2200);
  const order = () => ["cineChose", "cineInnocent", "cineImpWas", "cineWas"].map(k => s.lines().findIndex(x => x === T("imp." + k, { name: k === "cineInnocent" ? "Joel" : "Nathan" }) || x === T("imp." + k, { name: "Joel" })));
  check(L + "caught: the choice shows before the wolf", order()[0] >= 0 && !s.root.parts[".cine-card"].cls.has("is-open"));
  s.run(3400);
  check(L + "caught: then the wolf, with its hit", s.root.parts[".cine-card"].cls.has("is-open") && order()[3] > order()[0] && order()[1] < 0 && s.sounds.some(x => x.n === "unmask"));
  // a bot guesses while the verdict is still on
  s.draw(at("results", { result: RES({ stealPicks: ["Veil"] }) }));
  check(L + "a fast guess waits for the verdict to end", !s.shown().includes("cine-guess"));
  s.run(8500);
  check(L + "then the guess plays, with no look at the board between", s.shown().includes(">Veil<") && !s.root.hidden);
  s.run(16000);
  const sh = s.shown(), g = sh.indexOf(">Veil<"), w = sh.indexOf(T("imp.cineWrong"), g);
  check(L + "a wrong guess, then the word", g > 0 && w > g && sh.indexOf("Immanuel", w) > w);
  check(L + "it ends on the results, with the winner's sound", s.root.hidden && s.sounds.some(x => x.n === "win"));
  s = stage(lang); s.draw(at("steal", { result: { accusedId: "a" } })); s.draw(at("results", { result: RES({ stealPicks: ["Immanuel"], stealSuccess: true }) })); s.run(15000);
  check(L + "a right guess says so, and the room doesn't win", s.lines().includes(T("imp.cineRight")) && s.sounds.some(x => x.n === "finish") && !s.sounds.some(x => x.n === "win"));

  // not caught
  s = stage(lang); s.draw(at("vote")); s.draw(at("results", { result: RES({ accusedId: "b", caught: false }) })); s.run(2400);
  check(L + "an innocent is named first, not unmasked", order()[0] >= 0 && !s.root.parts[".cine-card"].cls.has("is-open"));
  s.run(20000); const o = order();
  check(L + "not caught: chosen, innocent, the impostor is, the wolf", o[0] < o[1] && o[1] < o[2] && o[2] < o[3] && s.lines().includes(T("imp.impostorWins")));
  // v2.133.0: a tie is drawn, and shown as a clash between the count and the verdict
  for (const [pick, ends] of [["a", "steal"], ["b", "results"]]){
    const r = ends === "steal" ? { accusedId: "a", tied: ["a", "b"] } : RES({ accusedId: "b", caught: false, tied: ["a", "b"] });
    s = stage(lang); s.draw(at("vote", { votes: { me: "a", a: "b" } })); s.draw(at(ends, { votes: { me: "a", a: "b" }, result: r })); s.run(26000);
    const say = [T("imp.cineTie"), T("imp.cineDrawn", { name: P[pick].name }), T("imp.cineChose", { name: P[pick].name })].map(x => s.shown().indexOf(x));
    check(L + "a tie: the clash, the draw, then the verdict (" + ends + ")", say.every(x => x >= 0) && say[0] < say[1] && say[1] < say[2] && s.moments.indexOf("tie") >= 0);
    check(L + "the clash never says who the impostor is (" + ends + ")", !/back-wolf|impostor/i.test(s.shown().slice(say[0], say[1]).replace(/임포스터/g, "impostor")));
  }
  // taps
  s = stage(lang); s.draw(at("vote")); s.draw(at("results", { result: RES({ accusedId: "b", caught: false }) })); s.run(100); s.tap();
  check(L + "the tap that voted doesn't skip the film", !s.lines().includes(T("imp.cineInnocent", { name: "Joel" })));
  let taps = 0; s.run(700); while (!s.root.hidden && taps < 6){ s.tap(); taps++; s.run(500); }
  check(L + "three or four taps run through it (" + taps + ")", taps >= 2 && taps <= 4 && s.lines().includes(T("imp.cineWas", { name: "Nathan" })));
  // void and reduced motion
  s = stage(lang); s.draw(at("clues")); s.draw(at("results", { result: { voided: "few" } })); s.run(3000);
  check(L + "a round that doesn't count has no film", !s.root || s.root.hidden);
  s = stage(lang, { still: true }); s.draw(at("vote")); s.draw(at("steal", { result: { accusedId: "a" } })); s.run(6500);
  check(L + "reduced motion: the wolf still comes", s.root.cls.has("still") && s.root.parts[".cine-card"].cls.has("is-open"));
  check(L + "every line it asks for exists", !s.shown().includes("MISSING") && [...new Set([...code.matchAll(/"(imp\.[A-Za-z0-9]+)"/g)].map(m => m[1]))].every(k => !word(k, lang).startsWith("MISSING")));
}
// sounds exist; pictures exist, sharp and light
const asked = [...new Set([...code.matchAll(/sfx\((?:[^()"]*\? )?"([a-zA-Z]+)"(?: : "([a-zA-Z]+)")?/g)].flatMap(m => [m[1], m[2]]).filter(Boolean).concat("debate", "sting", "reveal", "stamp", "tick"))];
const book = sfxjs.slice(sfxjs.indexOf("var BOOK = {"), sfxjs.indexOf("var lastAt"));
// v2.130.0: or a recording of its own, with a drawn sound to stand in until it has loaded
const inBook = n => new RegExp("\\b" + n + ":\\s*\\[").test(book), clips = {};
for (const m of code.slice(code.indexOf("const CLIPS"), code.indexOf("const BEDS")).matchAll(/(\w+): \["([a-z-]+)", [.\d]+(?:, "(\w+)")?\]/g)) clips[m[1]] = [m[2], m[3] || m[1]];
check("every sound it plays is in the sound book, or a file with a stand-in there (" + asked.length + ")", asked.length > 12 && Object.keys(clips).length > 10 &&
  asked.every(n => clips[n] ? inBook(clips[n][1]) && fs.statSync(path.join(root, "assets/sfx/" + clips[n][0] + ".mp3")).size > 2000 : inBook(n)));
for (const f of ["assets/cards/impostor-front-accessories.webp", "assets/cards/impostor-back-wolf-smirk.webp"]){
  const b = fs.readFileSync(path.join(root, f)), i = b.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
  const w = b.readUInt16LE(i + 3) & 0x3fff, h = b.readUInt16LE(i + 5) & 0x3fff;
  check(f + " is used, light, sharp and card-shaped", code.includes(f) && b.length < 120 * 1024 && w >= 464 && Math.abs(w / h - 118 / 158) < 0.005);
}
// motion: transform and opacity only
const moved = [...css.matchAll(/@keyframes \w+\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)].flatMap(m => [...m[1].matchAll(/([a-z-]+):/g)].map(x => x[1]));
check("animations move transform and opacity only", moved.length > 20 && moved.every(p => p === "transform" || p === "opacity"));
check("reduced motion switches every one off", /\.cine\.still, \.cine\.still \*, \.cine\.still::after\{ animation:none !important; transition:none !important; \}/.test(css));
check("a film catches taps, a title doesn't", /\.cine\.soft\{[^}]*pointer-events:none/.test(css) && !/\.cine\.solid\{[^}]*pointer-events:none/.test(css));
check("the page loads both files with its version", /impostor-cine\.css\?v=[\d.]+"/.test(html) && /impostor-cine\.js\?v=[\d.]+"/.test(html));
check("the first night, or the first clue, gets its time back after the deal", /impDayOpen\(updates, room, IMP_DEAL_MS, seated\.length, 1\)/.test(html));
console.log("check-v21000: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
