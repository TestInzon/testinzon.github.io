// check-v24100 — a recorded sound is the one that plays (the owner, 26 Dec 2026: "the bell sounds eerie still when im on
// fast & victorious, different to the updated sounds of the bell in the homescreen, how did this happen?").
// It had happened because a recording could only be made ready by the first touch. On a game's page many were made ready
// together, and the press on the bell, that first touch, got the sound made in its place instead.
// Fails if:
//   · something is made in place of the bell's two recordings again, or they are asked for later than the page's start;
//   · a short recording waits for the first touch before it is made ready;
//   · a recording changes under the same name and address: a browser may go on playing the one it has kept.
// What is heard on each page: tests/bell.mjs.   node tests/check-v24100.js   (after a new recording: … --write)
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), src = read("sfx.js");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
// a page with its sounds, as shipped: what is fetched, made ready and played
function world(o = {}){
  const L = {}, log = [], ready = [], node = () => ({ gain: { setValueAtTime(){}, exponentialRampToValueAtTime(){}, setTargetAtTime(){} }, frequency: { setValueAtTime(){}, exponentialRampToValueAtTime(){} }, playbackRate: {}, Q: {}, threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect(){}, start(){ log.push(this.buffer ? this.buffer.f : "made"); }, stop(){} });
  class Dec { decodeAudioData(b, ok){ setTimeout(() => { ready.push(b.f + (this.speaker ? "" : " before a touch")); ok({ f: b.f, duration: .5 }); }, o.slow || 1); return Promise.resolve(); } }
  class AC extends Dec { constructor(){ super(); this.speaker = true; this.currentTime = 0; this.sampleRate = 44100; this.state = "running"; this.destination = {}; } resume(){ return Promise.resolve(); } createGain(){ return node(); } createDynamicsCompressor(){ return node(); } createOscillator(){ return node(); } createBiquadFilter(){ return node(); } createBufferSource(){ return node(); } createBuffer(){ return { getChannelData: () => [] }; } }
  const w = { localStorage: { getItem: () => null, setItem(){} }, document: { hidden: false, addEventListener(){}, querySelector: () => null }, addEventListener(k, f){ (L[k] = L[k] || []).push(f); }, performance: { now: () => Date.now() }, setTimeout, clearTimeout, Date, Math, Promise, JSON, isFinite, parseFloat, AudioContext: AC, OfflineAudioContext: Dec,
    fetch: u => { const f = /([\w-]+)\.mp3/.exec(u)[1]; return new Promise(r => setTimeout(() => r({ ok: true, arrayBuffer: () => Promise.resolve({ f, byteLength: o.big ? 9e5 : 6000, slice(){ return this; } }) }), o.late || 1)); } };
  w.window = w; vm.createContext(w); vm.runInContext(src, w); return { T: w.TPSfx, log, ready, touch(){ (L.pointerdown || []).forEach(f => f({})); } };
}
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let p = world(); p.T.preload(["bell", "bellOff"]); await sleep(40); check("ready before anybody has touched the page", p.ready.filter(x => /before a touch/.test(x)).length === 2, p.ready);
  p.touch(); p.T.play("bell"); check("the first touch plays the recording at once", p.log.length === 1 && p.log[0] === "k-bell-in", p.log);
  p = world({ slow: 60 }); p.touch(); check("still being made ready: said to be on its way", p.T.play("bell") === true && !p.log.length); await sleep(200); check("...and it comes a moment later, once", p.log.join() === "k-bell-in", p.log);
  p = world({ late: 600 }); p.touch(); p.T.play("bell"); await sleep(900); check("too late for this press: silence, never something made, and never out of nowhere", !p.log.length, p.log); await sleep(130); p.T.play("bell"); check("there for the next one", p.log.join() === "k-bell-in", p.log);
  p = world(); p.T.preload(["stamp", "stSlam", "stBest"]); await sleep(40); p.touch(); p.T.play("stamp"); p.T.play("stSlam"); check("a game's own recordings too: the first stamp is one", p.log.length === 2 && !p.log.includes("made"), p.log);
  p = world({ big: 1 }); p.T.preloadClips(["race-day"]); await sleep(40); check("the long ones still wait for the touch", !p.ready.length, p.ready);
  check("the bell asks for its two as the page starts, not later", /function start\(\)\{[\s\S]*?\n    if \(root\.TPSfx && TPSfx\.preload\) TPSfx\.preload\([^;\n]*\["bell", "bellOff"\]\);/.test(read("bell.js")));

  // The recordings by name, as this address (CLIP_V) has them
  const dir = path.join(root, "assets/sfx"), list = path.join(__dirname, "sounds.json"), V = (src.match(/var CLIP_V = "([\d.]+)"/) || [])[1], now = {};
  fs.readdirSync(dir).filter(f => /\.mp3$/.test(f)).sort().forEach(f => { now[f] = crypto.createHash("sha1").update(fs.readFileSync(path.join(dir, f))).digest("hex").slice(0, 10); });
  if (process.argv[2] === "--write"){ const was = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, "utf8")) : { files: {} }, k = was.v === V ? was.files : {}; fs.writeFileSync(list, JSON.stringify({ v: V, files: Object.assign({}, now, Object.fromEntries(Object.entries(k).filter(([f]) => now[f]))) }, null, 0).replace(/,"/g, ',\n"') + "\n"); }
  const known = JSON.parse(fs.readFileSync(list, "utf8")), other = known.v === V ? Object.keys(now).filter(f => known.files[f] && known.files[f] !== now[f]) : [], fresh = Object.keys(now).filter(f => !known.files[f]);
  check("no recording changed under its old name (give the new one a name of its own, or raise CLIP_V)", !other.length, other); if (fresh.length) console.log("not listed yet (node tests/check-v24100.js --write):", fresh.join(" "));
  console.log(`check-v24100: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
