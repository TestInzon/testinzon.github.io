// check-v2-cheerful (v2.449.0): what says something good sounds cheerful (the owner, 26 Dec 2026: "the bell sound sometimes plays
// a minor note, can we make sure only cheerful sound"). The bell's two notes, C and E, were major alone; over a page's
// own music half of the presses came out as a minor chord, and closing went down. Fails if:
//   · a sound for something good falls, or has a note outside the C major chord (C, E, G);
//   · one of them wobbles in pitch from play to play;
//   · the music doesn't step back for the bell and the shells, or doesn't come up again;
//   · the bell's falling pair is back. The recordings themselves are listened to in tests/bell.mjs.   node tests/check-v2-cheerful.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), src = read("sfx.js");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 300))); };
// a page with its sounds as shipped: every note with its time, every recording with its speed, what the music's own gain is told
function world(){
  const L = {}, notes = [], takes = [], music = []; let now = 0;
  const node = o => Object.assign({ gain: { value: 1, setValueAtTime(){}, exponentialRampToValueAtTime(){}, cancelScheduledValues(){}, setTargetAtTime(v, t, c){ this.told = this.told || []; this.told.push([v, t, c]); } }, Q: {}, threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, playbackRate: { value: 1 }, stop(){}, connect(d){ if (d && d.speaker && this.isGain) music.push(this); } }, o);
  class AC { constructor(){ this.sampleRate = 44100; this.state = "running"; this.destination = { speaker: 1 }; } get currentTime(){ return now / 1000; } resume(){ return Promise.resolve(); } decodeAudioData(b, ok){ ok({ f: b.f, duration: .5 }); return Promise.resolve(); }
    createGain(){ return node({ isGain: 1 }); } createDynamicsCompressor(){ return node({}); } createBiquadFilter(){ return node({ frequency: { setValueAtTime(){}, exponentialRampToValueAtTime(){} } }); } createBuffer(){ return { getChannelData: () => [] }; }
    createOscillator(){ const n = { slides: false }; return node({ frequency: { setValueAtTime(f){ n.f = f; }, exponentialRampToValueAtTime(){ n.slides = true; } }, start(t){ n.t = t; notes.push(n); } }); } createBufferSource(){ return node({ start(){ if (this.buffer.f) takes.push([this.buffer.f, this.playbackRate.value]); } }); } }
  const w = { localStorage: { getItem: () => null, setItem(){} }, document: { hidden: false, addEventListener(){}, querySelector: () => null }, addEventListener(k, f){ (L[k] = L[k] || []).push(f); }, performance: { now: () => now }, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, Promise, JSON, isFinite, isNaN, parseFloat, AudioContext: AC, OfflineAudioContext: AC,
    fetch: u => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ f: /([\w-]+)\.mp3/.exec(u)[1], byteLength: 6000, slice(){ return this; } }) }) };
  w.window = w; vm.createContext(w); vm.runInContext(src, w); (L.pointerdown || []).forEach(f => f({})); return { w, T: w.TPSfx, notes, takes, music, tick(ms){ now += ms; }, play(n, o){ now += 3000; notes.length = takes.length = 0; w.TPSfx.play(n, o); return notes.slice(); } };
}
const GOOD = ["toggleOn", "confirm", "join", "bot", "chat", "start", "go", "win", "finish", "racePass", "reveal", "seal", "milestone", "shell", "achievement"], name = f => ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"][((Math.round(12 * Math.log2(f / 261.6256)) % 12) + 12) % 12];
(async () => {
  const p = world(), book = p.T.names(); check("every one of them is in the book", GOOD.every(n => book.includes(n)));
  for (const n of GOOD){
    const l = p.play(n).filter(x => !x.slides), top = [...new Set(l.map(x => x.t))].sort((a, b) => a - b).map(t => Math.max(...l.filter(x => x.t === t && x.f < 3000).map(x => x.f)));
    check(n + ": only notes of the C major chord", l.length && l.every(x => ["C", "E", "G"].includes(name(x.f))), l.map(x => name(x.f))); check(n + ": it goes up, never down", top.every((f, i) => !i || f >= top[i - 1] - 1), top.map(Math.round));
  }
  for (const n of ["shell", "confirm", "toggleOn", "join", "chat"]){ const a = [...Array(6)].map(() => p.play(n).map(x => x.f.toFixed(3)).join()); check(n + ": the same pitch every time", new Set(a).size === 1, a); }
  p.T.preload(["bell", "bellOff"]); await new Promise(r => setTimeout(r, 20)); const speeds = []; for (let i = 0; i < 6; i++) for (const n of ["bell", "bellOff"]){ p.play(n); speeds.push(p.takes[0]); }
  check("the bell always at its true pitch", speeds.every(x => x && x[1] === 1), speeds); check("...and never the pair that fell", !/k-hello|k-bye/.test(src) && !["k-hello", "k-bye"].some(f => fs.existsSync(path.join(root, "assets/sfx/" + f + ".mp3"))) && speeds[0][0] === "k-bell-in" && speeds[1][0] === "k-bell-out");
  // the music steps back: a game's own loops, and the tracks a player picked
  p.T.bed("st2-calm", .5, 53); await new Promise(r => setTimeout(r, 20)); p.T.bed("st2-calm", .6, 53); const m = p.music.find(g => g.gain.told === undefined) || p.music[p.music.length - 1]; check("the loops go through one gain of their own", !!m);
  for (const n of ["bell", "bellOff", "shell"]){ p.music.forEach(g => { g.gain.told = []; }); p.play(n); const t = p.w.performance.now() / 1000, d = p.music.map(g => g.gain.told).find(x => x.length) || []; check(n + ": the music steps back at once, and is there again within a second", d.length === 2 && d[0][0] <= .05 && d[0][1] - t < .02 && d[0][2] <= .02 && d[1][0] === 1 && d[1][1] - t + 3 * d[1][2] < 1, d); }
  p.music.forEach(g => { g.gain.told = []; }); p.play("tap"); p.play("confirm"); check("not for every press", p.music.every(g => !g.gain.told.length));
  let told = 0; p.w.TPMusic = { stepBack(){ told++; } }; p.play("bell"); p.play("tap"); check("a picked track is told as well", told === 1);
  const els = [], q = { localStorage: { getItem: k => k === "tp_acct_musicFor" ? '{"stamp":"pixelland"}' : null, setItem(){} }, document: { hidden: false, documentElement: { getAttribute: () => "en" }, addEventListener(k, f){ if (k === "click") this.go = f; } }, navigator: {}, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, isNaN, isFinite, parseFloat, Audio: function(){ els.push(this); this.paused = true; this.addEventListener = () => 0; this.play = () => { this.paused = false; }; this.pause = () => { this.paused = true; }; } };
  q.window = q; vm.createContext(q); vm.runInContext(read("music.js"), q); q.TPMusic.now({ of: "stamp", scene: "calm" }); q.document.go({}); await new Promise(r => setTimeout(r, 2300)); const vol = () => Math.max(...els.map(e => e.volume || 0)), was = vol(); q.TPMusic.stepBack(); const low = vol(); await new Promise(r => setTimeout(r, 950));
  check("a picked track steps back and comes up again to what it was", was > .3 && low < was * .06 && Math.abs(vol() - was) < .001, [was, low, vol()]);
  console.log(`check-v2-cheerful: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
