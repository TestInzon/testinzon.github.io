// check-v2500 — sound effects (v2.50.0). node tests/check-v2500.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const src = read("sfx.js");

function world(store){
  store = store || {};
  const freqs = [], started = [], listeners = {};
  let clock = 1000;
  const param = () => ({ value: 0, setValueAtTime(v){ this.value = v; }, exponentialRampToValueAtTime(){}, setTargetAtTime(){}, cancelScheduledValues(){} });
  function AC(){ this.state = "running"; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; }
  AC.prototype.createGain = function(){ return { gain: param(), connect(){} }; };
  AC.prototype.createDynamicsCompressor = function(){ return { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect(){} }; };
  AC.prototype.createOscillator = function(){ const f = param(); return { type: "", frequency: { setValueAtTime(v){ freqs.push(v); }, exponentialRampToValueAtTime(){} }, connect(){}, start(){ started.push("osc"); }, stop(){} }; };
  AC.prototype.createBiquadFilter = function(){ return { type: "", frequency: param(), Q: param(), connect(){} }; };
  AC.prototype.createBuffer = function(c, n){ return { getChannelData: () => new Float32Array(n) }; };
  AC.prototype.createBufferSource = function(){ return { buffer: null, connect(){}, start(){ started.push("noise"); }, stop(){} }; };
  const win = {
    AudioContext: AC,
    addEventListener(ev, fn){ (listeners["w:" + ev] = listeners["w:" + ev] || []).push(fn); },
  };
  const doc = { hidden: false, addEventListener(ev, fn){ (listeners["d:" + ev] = listeners["d:" + ev] || []).push(fn); } };
  const timers = [];
  // v2.56.6: window IS the global object, as in a browser — so a script
  // that reads window.X for a `const X` fails here exactly as it would there.
  const ctx = Object.assign(win, { document: doc, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); } },
    performance: { now: () => clock }, Date, Math, isFinite, parseFloat, String,
    setTimeout: (fn) => { timers.push(fn); return timers.length; }, clearTimeout: (id) => { timers[id - 1] = null; } });
  ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return { S: win.TPSfx, freqs, started, store, listeners, timers, tick(ms){ clock += ms; }, unlock(){ (listeners["w:pointerdown"] || []).forEach(f => f()); },
    flush(){ while (timers.length){ const f = timers.shift(); if (f) f(); } }, doc };
}
let w = world();
check("nothing plays before the player touches the page", w.S.play("confirm") === false);
w.unlock();
check("on by default", w.S.enabled() === true);
check("60% by default", w.S.volume() === 0.6);
check("plays once touched", w.S.play("confirm") === true);
w.tick(1000);
w.S.set({ enabled: false });
check("off means silent", w.S.play("confirm") === false);
w.S.set({ enabled: true, volume: 0 });
w.tick(1000);
check("volume 0 means silent", w.S.play("confirm") === false);
w.S.set({ volume: 0.6 });
// Rate limits keep frequent sounds from piling up.
w = world(); w.unlock();
check("key plays", w.S.play("key"));
w.tick(10);
check("a second key within 35ms is dropped", w.S.play("key") === false);
w.tick(40);
check("…and plays again after", w.S.play("key"));
// Hidden tab: silent.
w.doc.hidden = true; w.tick(100);
check("silent while the tab is hidden", w.S.play("key") === false);
// Every sound in the book makes sound, and stays in C major pentatonic (oscillators).
w = world(); w.unlock();
const names = w.S.names();
check("the book covers every planned moment", ["tap","toggleOn","toggleOff","open","close","error","confirm","copy","join","leave","bot","ready","chat","start","count","go","key","correct","wrong","streak","warn","handin","tick","win","finish","stamp","stampBad","streakLost","flick","seal","milestone","achievement"].every(n => names.includes(n)));
// v2.410.0: the bell's two are recordings alone, nothing is made in their place (what they play: check-v24100)
const recordedOnly = names.filter(n => w.S.recorded()[n] && new RegExp("(?:\\n   |,) " + n + ": +\\[\\d+, null\\]").test(fs.readFileSync(path.join(__dirname, "..", "sfx.js"), "utf8")));
// The village has many of its own (water, riding, the mill, the tree, the reef and whatever comes next): they are fetched there, so a recording alone will do, as long as no other page plays them.
const elsewhere = (() => { const rt = path.join(__dirname, ".."), t = f => fs.readFileSync(path.join(rt, f), "utf8"), own = new Set(); for (const h of fs.readdirSync(rt).filter(f => /\.html$/.test(f) && f !== "square.html")) for (const m of t(h).matchAll(/<script src="([\w./-]+\.js)/g)) if (m[1] !== "sfx.js") own.add(m[1]); return [...own].filter(f => fs.existsSync(path.join(rt, f))).map(t).join("\n"); })(), COMMON = ["bell", "bellOff", "knock", "doorUp", "clap", "shutter"], odd = recordedOnly.filter(n => !COMMON.includes(n) && new RegExp("[\"']" + n + "[\"']").test(elsewhere));
check("only the bell's two sounds, the four of a visit and those of the village are recordings alone", COMMON.every(n => recordedOnly.includes(n)) && !odd.length, odd);
let allMade = true;
names.forEach(n => { w.tick(2000); const before = w.started.length; w.S.play(n, { step: 2, level: 2 }); if (!recordedOnly.includes(n) && w.started.length === before) allMade = false; });
check("every sound makes sound", allMade);
const pent = [0, 2, 4, 7, 9];   // C D E G A in semitones
const inKey = w.freqs.every(f => { const semi = 12 * Math.log2(f / 261.63); const r = Math.round(semi); const ok = Math.abs(semi - r) < 0.4 || Math.abs(12 * Math.log2(f / 392) - Math.round(12 * Math.log2(f / 392))) < 0.4; return ok && (pent.includes(((r % 12) + 12) % 12) || ((r % 12) + 12) % 12 === 7 + 0); });
check("every note is in C major pentatonic (±2% wobble)", inKey);
// A tap is dropped when a more specific sound plays for the same press.
w = world(); w.unlock();
const clickCap = w.listeners["d:click"][0];
const btn = { disabled: false, id: "x", closest: () => btn };
clickCap({ target: { closest: () => btn } });
w.S.play("copy");
const before = w.started.length; w.flush();
check("tap is skipped when the press already made its own sound", w.started.length === before);
w.tick(500);
clickCap({ target: { closest: () => btn } });
const b2 = w.started.length; w.flush();
check("a plain button press plays the tap", w.started.length > b2);

// Hooks in the pages
const fv = read("fast-victorious.html"), st = read("stamp.html"), o = read("origin.html"), ac = read("app-common.js"), se = read("settings.html");
const pages = ["index.html","home.html","friends.html","profile.html","settings.html","origin.html","fast-victorious.html","stamp.html"];
check("sfx.js loads on all 8 pages", pages.every(p => /<script src="sfx\.js\?v=[\d.]+"><\/script>/.test(read(p))));
for (const [n, s] of [["F&V", fv], ["Stamp", st]]){
  check(n + ": countdown ticks and GO", /numEl\.textContent = String\(n\);\s*(FVCine\.count\([^\n]+\s*)?(if \(!cine\) )?sfx\("count"\);/.test(s) && /sfx\("go"\);.{0,70} (sdAnnounce|FVCine\.go)\(RRG\.t\("sd\.go"\)/.test(s));
  check(n + ": lobby joins and leaves", /mpState\.room = room;\s*sfxLobby\(room\);/.test(s));
  check(n + ": chat from others, not history", /chat\.seen\[key\] = true;\s*msg = TPOpen\.heard\([^\n]+\s*if \(!msg\) return;\s*sfxChat\(msg\);/.test(s) && /now - msg\.at < 6000/.test(s));
  check(n + ": invite copied", /function mpCopyInvite\(\)\{\s*sfx\("copy"\);/.test(s));
  check(n + ": the winner hears win, the rest finish", /sfx\(\w+(\[0\])?\.playerId === mpState\.playerId \? "win" : "finish"\);/.test(s) || /FVCine\.winner\(\{[\s\S]{0,300}me: top\.playerId === mpState\.playerId/.test(s));
}
check("F&V: words settle right or wrong, streaks at 5/10/20", /function sdSfxLiveGrade\(\)/.test(fv) && /streak === 5 \|\| streak === 10 \|\| streak === 20/.test(fv) && /sdSettledText\(inp\.value\)/.test(fv));
check("F&V: the last ten seconds are struck by the big clock (timer.js), for those racing and those home", /TPTimer\.show\(\{ key: key, ends: room\.graceEndsAt/.test(fv) && !/sfx\("warn"\)/.test(fv));
check("F&V: hand-in, then a solo result", /sfx\("handin"\);\s*sdCineCross\(grade, !!late\);\s*sdCineResult\(grade\);/.test(fv) && /sfx\(grade\.pct >= 80 \? "win" : "finish"\);/.test(fv));
check("F&V and Stamp: each badge lands with a soft stamp (v2.273.0; round-badges.js since v2.304.0)", /S\.clip\("stamp", \{ gain: gain \}\)/.test(read("round-badges.js")) && /stamp\(me \? \.5 : \.28\)/.test(read("round-badges.js")) && [fv, read("stamp.html")].every(h => /TPBadges\.make\(/.test(h)));
check("Stamp: stamp, wrong stamp and a broken run", /else sfx\("stamp"\);/.test(st) && /sfx\(stSfx\.run >= 5 \? "streakLost" : "stampBad"\);/.test(st));
check("Origin: quiet flick and verse chime", /TPSfx\.play\(verseDone \? "seal" : "flick"\)/.test(o));
check("Origin: milestones and achievements", /TPSfx\.play\(list\.every\(function\(x\)\{ return x\.milestone; \}\) \? "milestone" : "achievement"\)/.test(o));
check("hub achievements chime", /window\.TPSfx\.play\("achievement"\);\s*\/\/ v2\.50\.0/.test(ac));
check("Settings: own switch and volume, apart from music", /id="setSfxEnabled"/.test(se) && /id="setSfxVolume"/.test(se) && /TPSound\.set\(\{ sfx:/.test(se));
check("profile panel switch on hub pages and Origin", /id="ppSfxEnabled"/.test(ac) && /id="ppSfxEnabled"/.test(o));
console.log("check-v2500: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
