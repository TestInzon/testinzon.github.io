// check-v21920 — Kenney's recorded sounds come first, ours stand in.
// The owner, 25 Dec 2026: "prioritise Kenney's sounds but make sure they do
// fit the scenes". Runs sfx.js itself in a made-up browser.
// Fails if: a recorded sound has no file, is heavy, or lies there unused; a
// moment goes silent when its file is missing; two sounds play for one moment;
// the switch in Settings doesn't hold; a take repeats while others wait; or
// the page turns with no verse to turn to.
// node tests/check-v21920.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const tick = () => new Promise(r => setImmediate(r));
function world(o){
  o = o || {};
  const w = { files: [], waves: 0, urls: [], on: {}, store: o.store || {}, t: 1000 }, param = () => ({ value: 0, setValueAtTime(){}, exponentialRampToValueAtTime(){}, setTargetAtTime(){}, cancelScheduledValues(){} });
  const node = x => Object.assign({ connect(){}, gain: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), stop(){ this.stopped = true; } }, x);
  function AC(){ return { state: "running", currentTime: 0, sampleRate: 44100, destination: {}, createGain: () => node(), createDynamicsCompressor: () => node(), createBiquadFilter: () => node(),
    createBuffer: (c, n) => ({ duration: n / 44100, getChannelData: () => new Float32Array(n) }), createOscillator: () => node({ start(){ w.waves++; } }),
    createBufferSource: () => node({ start(){ if (this.buffer.file) w.files.push(this.buffer.file); else w.waves++; } }),
    decodeAudioData: (b, ok) => { ok({ duration: 1, file: b.file }); } }; }
  const doc = { hidden: false, addEventListener(){} };
  const c = { document: doc, performance: { now: () => w.t }, localStorage: { getItem: k => k in w.store ? w.store[k] : null, setItem: (k, v) => { w.store[k] = v; } }, setTimeout, clearTimeout, Math, Date, AudioContext: AC,
    addEventListener: (e, f) => { (w.on[e] = w.on[e] || []).push(f); },
    fetch: u => { const f = u.replace(/^assets\/sfx\/|\.mp3.*$/g, ""); w.urls.push(f); return o.missing && o.missing(f) ? Promise.reject(new Error("404")) : Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ file: f, slice(){ return this; } }) }); } };
  c.window = c; vm.runInNewContext(read("sfx.js"), c); w.T = c.TPSfx; w.touch = () => w.on.pointerdown.forEach(f => f());
  w.play = (n, x) => { w.t += 2000; const a = w.files.length, b = w.waves; const r = w.T.play(n, x); return { r, files: w.files.slice(a), waves: w.waves - b }; };
  w.clip = (n, x) => { w.t += 2000; const a = w.files.length, b = w.waves; const r = w.T.clip(n, x); return { r, files: w.files.slice(a), waves: w.waves - b }; };
  return w;
}
(async () => {
  const w = world(), REC = w.T.recorded(), all = [].concat(...Object.values(REC)), dir = path.join(root, "assets/sfx"), BOOK = w.T.names();
  // 1. The files
  const size = f => { try { return fs.statSync(path.join(dir, f + ".mp3")).size; } catch(e){ return 0; } }, ONCE = { "k-dive-gate": 40000, "w-bell": 30000, "w-wave": 30000 }, bad = all.filter(f => size(f) < 1500 || size(f) > (ONCE[f] || 20000));      // ONCE: the gate of twelve pearls opens at the end of a dive, 3.6 s with its echo, long after the page is there; the chapel's bell rings out for 3.4 s, in the village alone and only once somebody pulls its rope
  check("every recorded sound has its file, light enough for a phone" + (bad.length ? ": " + bad : ""), all.length > 20 && !bad.length);
  const world_ = f => /^([ke]-ride-|w-)/.test(f) && f !== "w-wave" /* one wave of five seconds, fetched only at the page of sand */, water = f => /^k-(fish|boat)-/.test(f), tree = f => /^k-tree-/.test(f), dive = f => /^k-dive-/.test(f), body_ = f => /^mv-/.test(f), coach = f => /^coach-/.test(f), step_ = f => /^k-st-/.test(f), sung = f => /^sing-\d$/.test(f), kb = L => [...new Set(L)].reduce((s, f) => s + size(f), 0) /* a file used twice is fetched once */;      // riding has its own, fetched only in the world (ride.js)
  check("all of them together stay under 260 kB", kb(all.filter(f => !world_(f) && !water(f) && !tree(f) && !dive(f) && !body_(f) && !coach(f) && !step_(f) && !sung(f) && f !== "w-wave")) < 260000); check("Maggie's seven notes (fetched only in 13 Overworld, once a magpie is about) under 45", kb(all.filter(sung)) < 45000, kb(all.filter(sung))); check("steps on stone, wood, snow and sand (fetched only in 13 Overworld) under 45", kb(all.filter(step_)) < 45000, kb(all.filter(step_))); check("the coach's (fetched only on the village's grass) under 45", kb(all.filter(coach)) < 45000, kb(all.filter(coach))); check("those of jumping and climbing in the village (fetched only there) under 40", kb(all.filter(body_)) < 40000); check("those of a dive (fetched only down there) stay under 140 kB", kb(all.filter(dive)) < 140000, kb(all.filter(dive))); check("those at the water (fetched only there) under 140", kb(all.filter(water)) < 140000); check("the two at the village's tree (fetched only there) under 40", kb(all.filter(tree)) < 40000); check("riding's own hits stay under 120 kB", kb(all.filter(world_)) < 120000, kb(all.filter(world_)));
  check("the loops of the vehicles stay under 90 kB each", ["car", "motorbike", "hoverboard", "skateboard", "glider", "water"].every(k => { const s = fs.readdirSync(dir).filter(f => f.startsWith("e-ride-" + k + "-")).reduce((n, f) => n + size(f.slice(0, -4)), 0); return s > 5000 && s < 90000; }));
  const LOOPS = new Set(fs.readdirSync(root).filter(f => /\.js$/.test(f)).flatMap(f => [...read(f).matchAll(/TPSfx\.amb\("([\w-]+)"/g)].map(m => m[1])));      // the sound of a place, which goes on and on: TPSfx.amb
  check("none lies there unused", fs.readdirSync(dir).filter(f => /^(k-|e-ride-(open|splash))/.test(f)).every(f => all.includes(f.replace(/\.mp3$/, "")) || LOOPS.has(f.replace(/\.mp3$/, ""))));
  check("each is cut by the script in tools/", all.filter(f => !/^e-ride-/.test(f)).every(f => { if (/^mv-/.test(f)) return read("tools/move-sounds.py").includes("'" + f.replace(/\d$/, "")); if (sung(f)) return read("tools/sing-sounds.py").includes("sing-"); if (/^coach-/.test(f)) return read("tools/coach-sounds.py").includes(f.replace(/\d$/, "")); if (/^w-/.test(f)) return read("tools/world-sounds.py").includes(f.replace(/-\d$/, "-")); const s = read("tools/kenney-sounds.py"); return s.includes("'" + f + "'") || s.includes("f'" + f.replace(/\d$/, "{")); }));
  // 2. Every moment still has our own sound under it
  const under = n => n === "stTockHi" ? true : BOOK.includes(n) || size(n) > 0;
  check("every moment keeps the sound we made as its stand-in", Object.keys(REC).every(under));
  // 3. Loaded: the recording plays, alone, for played sounds and for clips
  w.touch(); w.T.preload(Object.keys(REC)); for (let i = 0; i < 6; i++) await tick();
  const book = Object.keys(REC).filter(n => BOOK.includes(n)), clips = Object.keys(REC).filter(n => !BOOK.includes(n) && n !== "stTockHi");
  check("a played moment uses its recording and nothing else", book.length > 8 && book.every(n => { const r = w.play(n); return r.r && r.files.length === 1 && REC[n].includes(r.files[0]) && !r.waves; }));
  check("a clip uses its recording and nothing else", clips.length > 6 && clips.every(n => { const r = w.clip(n, { gain: .5 }); return r.r && r.files.length === 1 && REC[n].includes(r.files[0]) && !r.waves; }));
  check("the last three seconds tick higher", w.play("stTock", { hi: true }).files[0] === "k-tock-hi" && w.play("stTock").files[0] === "k-tock");
  const run = Array.from({ length: 12 }, () => w.play("stamp").files[0]);
  check("the stamp's takes go round, never the same twice running", new Set(run).size === REC.stamp.length && run.every((f, i) => !i || f !== run[i - 1]));
  check("a sound without a recording is untouched", w.play("win").files.length === 0 && w.play("win").waves > 0);
  // 4. Not loaded, or missing: ours plays
  const slow = world(); slow.touch();
  check("before the files are in, ours plays at once", (r => r.r && r.waves > 0 && !r.files.length)(slow.play("stamp")));
  const gone = world({ missing: f => /^k-/.test(f) }); gone.touch(); gone.T.preload(["stamp"]); gone.T.preloadClips(["imp-deal", "boom"]); for (let i = 0; i < 6; i++) await tick();
  check("with Kenney's files missing, ours plays", gone.play("stamp").waves > 0 && gone.clip("imp-deal").files[0] === "imp-deal" && gone.clip("boom").files[0] === "boom" && gone.T.clipReady("imp-deal"));
  const one = world({ missing: f => f === "k-stamp-2" }); one.touch(); one.T.preload(["stamp"]); for (let i = 0; i < 6; i++) await tick();
  check("one missing take is passed over", Array.from({ length: 6 }, () => one.play("stamp").files[0]).every(f => f && f !== "k-stamp-2"));
  check("asking for a game's clips fetches the recordings too", (g => { g.T.preloadClips(["imp-vote"]); return ["imp-vote", "k-vote-1", "k-vote-2", "k-vote-3"].every(f => g.urls.includes(f)); })(world()));
  // 5. The switch and the volume in Settings
  const off = world({ store: { tpSfxEnabled: "0" } }); off.touch(); off.T.preload(["stamp"]); for (let i = 0; i < 6; i++) await tick();
  check("effects off: silence", !off.play("stamp").r && !off.clip("imp-deal").r && !off.files.length && !off.waves);
  const zero = world({ store: { tpSfxVol: "0" } }); zero.touch(); zero.T.preload(["stamp"]); for (let i = 0; i < 6; i++) await tick();
  check("volume at nothing: silence", !zero.play("stamp").r && !zero.files.length);
  // 6. Stamp the Word: its sounds are fetched early, and the page turns only to another verse
  check("Stamp fetches its recordings when the page is up", Object.keys(REC).filter(n => /^st(?!ep)/.test(n)) /* a step on stone isn't Stamp's */.every(n => read("stamp-film.js").split("function early")[1].includes('"' + n + '"')));
  const src = read("stamp.html").match(/function stCompleteVerse\(\)\{[\s\S]*?\n\}/)[0];
  const verse = (n, total) => { const said = [], q = [], c = { stPlay: { verseIdx: n, back: 0, solo: true, points: 0, finished: false }, ST_SCORES: { verse: 1 }, stClaimFirst(){}, stSkipEmptyVerses(){ if (c.stPlay.verseIdx >= total) c.stPlay.finished = true; }, stWriteProgress(){}, stAfterProgress(){}, stSoloMaybeDone(){}, sfx: x => said.push(x), setTimeout: f => q.push(f) };
    vm.runInNewContext(src + "\nstCompleteVerse();", c); return { said, q, c }; };
  const mid = verse(0, 3), last = verse(2, 3), left = verse(0, 3); mid.q.forEach(f => f()); last.q.forEach(f => f()); left.c.stPlay = null; left.q.forEach(f => f());
  check("a page turns to the next verse", mid.said.filter(x => x === "stPage").length === 1);
  check("no page turns after the last verse, or once the player has left", !last.said.includes("stPage") && !left.said.includes("stPage"));
  console.log("check-v21920: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
