/* check-v22190.js: every game has its music (the owner, 25 Dec 2026: "I don't hear
   the game background music … once impostor is clicked in the homepage").
   Goes by GAME_CARDS, so a game added later can't be left out. For each card:
   it says whether its page has music; if so Play passes the press on, the page
   takes it up, plays from its first page, can be muted there, and stops when the
   page is left. Impostor's loops are measured files: right length, a seam that
   can't be heard, and no quieter by accident (LEVEL). */
const fs = require("fs"), path = require("path"), vm = require("vm");
const R = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let bad = 0, n = 0; const check = (t, ok, x) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + t + (ok || x === undefined ? "" : "  " + JSON.stringify(x))); };
const app = R("app-common.js"), sfx = R("sfx.js"), cine = R("impostor-cine.js");
const cards = vm.runInNewContext("(" + /const GAME_CARDS = (\{[\s\S]*?\n\});/.exec(app)[1] + ")");
check("there are cards", Object.keys(cards).length >= 4);
const play = app.slice(app.indexOf('querySelector("#tcPlay").addEventListener'), app.indexOf("window.location.href = def.url"));
check("Play goes by the card, not by a list of names", /if \(def\.music\)\s*window\.sessionStorage\.setItem\("rrgMusicPlayNow", "1"\)/.test(play) && !/_gameKey === /.test(play));
for (const k of Object.keys(cards)){
  const c = cards[k]; check(k + ": says whether it has music", typeof c.music === "boolean", c.music);
  const html = R(c.url), code = html + [...html.matchAll(/<script src="([\w-]+\.js)\?/g)].filter(m => !/^(app-common|translations|homescreen)/.test(m[1])).map(m => R(m[1])).join("\n");
  const takes = /getItem\("rrgMusicPlayNow"\) === "1"/.test(code) && /removeItem\("rrgMusicPlayNow"\)/.test(code);
  check(k + ": its page " + (c.music ? "takes the press up, once" : "has none, so it takes nothing up"), takes === c.music);
  if (!c.music) continue;
  check(k + ": a mute button in the lobby, and one in the top bar where there is no other", /id="mpMuteBtn"/.test(html) && /RRG\.musicTop\(/.test(code) && /src="app-common\.js/.test(html));
  check(k + ": music stops with the page out of sight", /src="homescreen\.js/.test(html) || /TPSfx\.wake/.test(code));
}
{ const css = R("app.css"), w = q => new RegExp("@media \\(max-width:(\\d+)px\\)\\{[^@]*" + q), m = q => +(w(q).exec(css) || [0, 0])[1];   // widths added up as measured: menu 50 or 138 with the mark, session 136, mute 44, friends 67, picture 40, gaps 8, edges 12
  const both = "\\.topbar:has\\(\\.tb-session\\):has\\(\\.tb-music:not\\(\\[hidden\\]\\)\\) ";
  check("the top bar fits a phone with everything in it", m(both + "\\.tb-friends") >= 482 && m(both + "\\.tb-mark") >= 406 && 12 + 50 + 8 + 136 + 8 + 44 + 8 + 40 + 12 <= 320, [m(both + "\\.tb-friends"), m(both + "\\.tb-mark")]); }
check("a mute button of a page is known to the top bar", ["mpMuteBtn", "roundMuteBtn", "impMuteBtn"].every(i => app.slice(app.indexOf("function rrgMusicTopShown")).slice(0, 300).includes(i)));
{ const s = R("music.js");   // v2.238.0: one player for every game
  check("a lifted finger starts what the browser had held back", /\["pointerdown", "keydown", "pointerup", "touchend", "click"\]\.forEach\(function\(ev\)\{ document\.addEventListener\(ev, touched\)/.test(s) && /el\.paused && !E\.cross/.test(s));
  check("mute is said outright (an iPhone ignores volume)", /el\.muted = quiet\(\)/.test(s) && /function quiet\(\)\{ return muted\(\)/.test(s)); }

/* sfx.js itself, with a browser that says yes only to a lifted finger */
function room(allowed){
  const on = {}, win = {}, starts = []; let state = "suspended", ok = allowed, asked = [];
  const P = () => ({ value: 0, setValueAtTime(){}, setTargetAtTime(v){ this.value = v; }, cancelScheduledValues(){}, exponentialRampToValueAtTime(){}, linearRampToValueAtTime(){} });
  function AC(){ this.currentTime = 0; this.destination = {}; const ls = []; Object.defineProperty(this, "state", { get: () => state });
    this.addEventListener = (e, f) => ls.push(f); this.resume = () => { if (!ok) return Promise.reject(new Error("no")); if (state !== "running"){ state = "running"; ls.forEach(f => f()); } return Promise.resolve(); };
    this.createGain = () => ({ gain: P(), connect(){} }); this.createDynamicsCompressor = () => ({ threshold: P(), knee: P(), ratio: P(), attack: P(), release: P(), connect(){} });
    this.createBufferSource = () => { const s = { playbackRate: P(), connect(g){ s.g = g; }, start(){ starts.push(s); }, stop(){ s.stopped = true; } }; return s; };
    this.decodeAudioData = (b, yes) => { yes({ duration: 70 }); return Promise.resolve(); }; }
  const add = (o => (e, f) => (o[e] = o[e] || []).push(f)), doc = {}, d = { hidden: false, prerendering: false, addEventListener: add(doc), documentElement: { getAttribute(){ return null; } } };
  const w = { AudioContext: AC, addEventListener: add(win), performance: { now: () => 0 }, fetch: u => { asked.push(String(u)); return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }); } }; w.window = w;
  const c = vm.createContext(Object.assign(w, { document: d, localStorage: { getItem: () => null, setItem(){} }, setTimeout: () => 1, clearTimeout(){}, console, Promise, Date, Math })); vm.runInContext(sfx, c);
  return { S: w.TPSfx, starts, asked, d, state: () => state, let: v => { ok = v; }, touch: e => (win[e] || []).forEach(f => f({})), see: h => { d.hidden = h; (doc.visibilitychange || []).forEach(f => f()); } };
}
const rest = () => new Promise(r => setImmediate(() => setImmediate(r)));
(async () => {
  let r = room(true); r.S.wake(() => r.S.bed("imp-bed-lobby", .65, 64)); r.S.bed("imp-bed-lobby", .65, 64); await rest();
  check("after Play the loop sounds without a touch", r.starts.length === 1 && r.S.bedName() === "imp-bed-lobby" && r.starts[0].g.gain.value === .65, [r.starts.length, r.S.bedName()]);
  check("it loops exactly its length", Math.abs(r.starts[0].loopEnd - r.starts[0].loopStart - 64) < 1e-9);
  r.S.bed("imp-bed-lobby", 0, 64); check("muted: it ends", r.S.bedName() === "" && r.starts[0].stopped); r.S.bed("imp-bed-lobby", .65, 64); r.see(true); check("out of sight: it ends", r.S.bedName() === ""); r.see(false); check("back: it goes on", r.S.bedName() === "imp-bed-lobby");
  r = room(false); r.S.wake(() => r.S.bed("x", .5, 64)); r.S.bed("imp-bed-lobby", .65, 64); await rest();
  check("where the browser says no: silent, the file already fetched, nothing queued", r.starts.length === 0 && r.asked.length === 1 && r.S.clip("imp-flip") === false, r.asked);
  r.touch("pointerdown"); await rest(); check("a finger going down isn't enough for it", r.state() !== "running"); r.let(true); r.touch("pointerup"); await rest(); check("a lifted finger is", r.state() === "running" && r.S.bedName() === "imp-bed-lobby");
  r = room(true); r.S.preloadClips(["imp-bed"]); r.S.bed("imp-bed", .5, 20); r.touch("click"); await rest(); check("a loop asked for while its file is on the way starts when it lands", r.S.bedName() === "imp-bed" && r.asked.length === 1, r.asked);

  /* Impostor: which loop, when, how loud */
  const bed = cine.slice(cine.indexOf("  let playNow = false;"), cine.indexOf("  // Called once, when the page is ready")), BEDS = { "imp-bed-lobby": 64, "imp-bed": 20, "imp-bed-vote": 12 };
  const got = []; const X = { impState: { room: null }, musicPrefMuted: () => X.m, musicPrefEnabled: () => X.e, musicPrefSet: p => { X.m = p.muted; }, RRG: { musicTop: o => { X.top = o; } }, m: false, e: true, now: null, BEDS,
    document: { getElementById: () => null, addEventListener(){}, documentElement: { getAttribute: () => null }, hidden: false }, localStorage: { getItem: k => k === "rrgMusicMuted" ? (X.m ? "1" : "0") : k === "rrgMusicEnabled" ? (X.e ? "1" : "0") : null, setItem(){} }, navigator: {}, setInterval, clearInterval, window: {} };
  X.window.TPSfx = X.TPSfx = { bed: (...a) => got.push(a) }; const C = vm.createContext(X); vm.runInContext(R("music.js") + ";var TPMusic = window.TPMusic;" + bed + ";globalThis.go = (room, play) => { impState.room = room; playNow = play; bed(); }; globalThis.tap = toggleMute;", C);
  const at = (room, play) => { X.go(room, play); return got[got.length - 1]; }, R1 = ph => ({ status: "playing", imp: { phase: ph } });
  check("first page after Play", at(null, true)[0] === "imp-bed-lobby" && X.top === true); check("first page without Play: silent, as in the other games", at(null, false)[0] === "" && X.top === false);
  check("lobby", at({ status: "lobby" }, false)[0] === "imp-bed-lobby");
  const want = { night: "imp-bed", clues: "imp-bed", reveal: "imp-bed", debate: "imp-bed", vote: "imp-bed-vote", steal: "imp-bed-vote", results: "imp-bed-lobby" };
  for (const ph in want){ const g = at(R1(ph), false); check("round, " + ph, g[0] === want[ph] && g[1] > .3 && g[2] === X.BEDS[want[ph]], g); }
  X.tap(); check("the button mutes", got[got.length - 1][1] === 0); X.tap(); check("and unmutes", got[got.length - 1][1] > .3); X.e = false; check("the Music switch ends it, and the button goes", at(R1("vote"), true)[0] === "" && X.top === false);

  for (const f in X.BEDS) check(f + ".mp3 is there and small enough for a phone", (s => s > 60000 && s < 600000)(fs.statSync(path.join(__dirname, "../assets/sfx/" + f + ".mp3")).size));
  console.log("check-v22190: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
})();
