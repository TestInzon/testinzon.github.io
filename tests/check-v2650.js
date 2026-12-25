// check-v2650 — the race announcer on the countdown (v2.65.0).
// The owner, 23 Dec 2026: an announcer voiced in ElevenLabs; English plays with
// English, Korean with Korean; a pause before 3-2-1 so "Racers, are you
// ready?" (about 2 seconds) fits. This check RUNS the code (v2.64.2 lesson:
// reading a file is not running it).
// Fails if: a clip is missing or empty, or one language lacks a line the
// other has; sfx.js speaks before the first touch, with effects off, or in
// the wrong language; the count stops being READY + 3-2-1, says a line out
// of time after a refresh, or either game loses "Go!"; Stamp's solo count
// differs from a room's.
// node tests/check-v2650.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function sliceFn(src, name){ const i = src.indexOf("function " + name + "("); if (i < 0) return ""; let depth = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") depth++; else if (src[j] === "}" && --depth === 0) break; } return src.slice(i, j + 1); }

// 1 · The ten clips: both languages, every line, real MP3 data.
const LINES = ["ready", "3", "2", "1", "go"];
for (const lang of ["en", "ko"]) for (const l of LINES){
  const f = path.join(root, "assets/announcer", lang + "-" + l + ".mp3");
  let b = null; try { b = fs.readFileSync(f); } catch(e){}
  const mp3 = b && b.length > 3000 && ((b[0] === 0xFF && (b[1] & 0xE0) === 0xE0) || b.slice(0, 3).toString() === "ID3");
  check("clip " + lang + "-" + l + ".mp3 is there and is MP3 audio", !!mp3);
}
const sums = new Set(LINES.flatMap(l => ["en", "ko"].map(g => { try { return require("crypto").createHash("md5").update(fs.readFileSync(path.join(root, "assets/announcer", g + "-" + l + ".mp3"))).digest("hex"); } catch(e){ return Math.random(); } })));
check("all ten clips are different recordings", sums.size === 10);

// 2 · sfx.js, run in a fake browser.
function sfxWorld(opts){
  const listeners = {}, fetched = [], started = [];
  const store = Object.assign({}, opts.store || {});
  const doc = { hidden: false, prerendering: false, addEventListener(){} };
  function AC(){ this.state = "running"; this.currentTime = 1; this.destination = {}; }
  const param = () => ({ value: 1, setValueAtTime(){}, setTargetAtTime(){}, exponentialRampToValueAtTime(){} });
  AC.prototype.createGain = function(){ return { gain: param(), connect(){} }; };
  AC.prototype.createDynamicsCompressor = function(){ return { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect(){} }; };
  AC.prototype.createBufferSource = function(){ const s = { connect(){}, start(){ started.push(s.buffer); }, stop(){} }; return s; };
  AC.prototype.decodeAudioData = function(ab, ok){ ok({ decodedFrom: ab.key }); };
  AC.prototype.resume = function(){};
  const win = {
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    document: doc, AudioContext: AC, performance: { now: () => 0 },
    addEventListener(ev, fn){ (listeners[ev] = listeners[ev] || []).push(fn); },
    setTimeout: (f) => { f(); return 1; }, clearTimeout(){},
    fetch(url){ fetched.push(url); const key = url.replace(/^.*\//, "").replace(/\.mp3.*$/, ""); return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ key, slice(){ return { key }; } }) }); },
    Math, Date, Object, Promise
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(read("sfx.js"), win, { filename: "sfx.js" });
  return { win, fetched, started, touch(){ (listeners.pointerdown || []).forEach(f => f({})); } };
}
const tick = () => new Promise(r => setImmediate(r));
(async function(){
  const w = sfxWorld({});
  check("sfx.js offers say, preloadVoice and the five lines", typeof w.win.TPSfx.say === "function" && typeof w.win.TPSfx.preloadVoice === "function" && w.win.TPSfx.voiceLines().join() === LINES.join());
  check("nothing is spoken before the player touches the page", w.win.TPSfx.say("ready", "en") === false && w.started.length === 0);
  w.win.TPSfx.preloadVoice("ko"); await tick(); await tick();
  check("Korean preload fetches the five Korean clips only", w.fetched.length === 5 && w.fetched.every(u => /assets\/announcer\/ko-(ready|3|2|1|go)\.mp3\?v=/.test(u)));
  w.touch(); await tick();
  check("a Korean line plays the Korean clip", w.win.TPSfx.say("3", "ko") === true && w.started.pop().decodedFrom === "ko-3");
  w.win.TPSfx.preloadVoice("en"); await tick(); await tick();
  check("an English line plays the English clip", w.win.TPSfx.say("go", "en") === true && w.started.pop().decodedFrom === "en-go");
  check("any other language falls back to English", w.win.TPSfx.say("1", "fr") === true && w.started.pop().decodedFrom === "en-1");
  check("an unknown line says nothing", w.win.TPSfx.say("four", "en") === false);
  w.win.document.hidden = true;
  check("nothing is spoken while the tab is hidden", w.win.TPSfx.say("2", "en") === false);
  w.win.document.hidden = false;
  w.win.TPSfx.set({ enabled: false });
  check("nothing is spoken with sound effects switched off", w.win.TPSfx.say("2", "en") === false && w.started.length === 0);

  // 3 · The countdown in both games, driven by a fake clock.
  for (const page of ["fast-victorious.html", "stamp.html"]){
    const s = read(page);
    const consts = s.slice(s.indexOf("const MP_COUNTDOWN_BEAT_MS"), s.indexOf("function mpStartAtNow"));
    const said = [], beeps = [];
    const num = { textContent: "", classList: { set: new Set(), add(c){ this.set.add(c); }, remove(c){ this.set.delete(c); } }, offsetWidth: 0 };
    const c = { said, beeps, num, now: 0, sdCineGrid: () => ({}), FVCine: { count(){}, scene(){ return ""; } },
      $: id => id === "countNum" ? num : { textContent: "" },
      RRG: { refText: x => x }, sdCloudBurst(){}, stFilm(){}, sdFlight(){}, sfx: n => beeps.push(n), sfxSay: l => said.push(l),
      sdStage: { cdShown: null }, mpState: { room: { startAt: 10000, passage: { label: "Rev 1" } } }, stSolo: null, mpCountOverdue(){}, Math };
    c.mpServerNow = () => c.now; c.Date = { now: () => c.now };
    vm.createContext(c);
    vm.runInContext(consts + "\n" + sliceFn(s, "sdCountdownTick") + "\nthis.MS = MP_COUNTDOWN_MS; this.NUM = MP_COUNTDOWN_NUM_MS; this.READY = MP_COUNTDOWN_READY_MS;", c);
    check(page + ": the count is a 2.1s READY beat (v2.131.0; 2.4 before, the line is 2.06) + 3-2-1 at 800ms", c.MS === 4500 && c.NUM === 2400 && c.READY === 2100);
    const run = (from, to) => { for (c.now = from; c.now <= to; c.now += 100) vm.runInContext("sdCountdownTick()", c); };
    run(10000 - 4800, 10000 - 1);
    check(page + ": READY then Three, Two, One are spoken in order", said.join() === "ready,3,2,1");
    check(page + ": the numeral is held back in the READY beat and shown for 3-2-1", num.textContent === "1" && !num.classList.set.has("cd-wait"));
    check(page + ": the count beep still plays on each numeral, not on READY", beeps.join() === "count,count,count");
    // A refresh (or a late join) part-way through: no line out of time.
    said.length = 0; c.sdStage.cdShown = null; run(10000 - 3500, 10000 - 1900);
    check(page + ": joining mid-READY skips the ready line; Three still lands on its beat", said.join() === "3");
    said.length = 0; c.sdStage.cdShown = null; run(10000 - 1300, 10000 - 1);
    check(page + ": joining mid-Two stays quiet until One", said.join() === "1");
    said.length = 0; c.sdStage.cdShown = null; c.now = 10000 - 4400; vm.runInContext("sdCountdownTick()", c);
    check(page + ": the READY beat hides the numeral", num.classList.set.has("cd-wait") && said.join() === "ready");
    const go = sliceFn(s, "sdMaybeGo");
    check(page + ": Go! is spoken with the go sound", /sfx\("go"\);.{0,70} (sdAnnounce\(RRG\.t\("sd\.go"\), null, 650\)|FVCine\.go\(RRG\.t\("sd\.go"\)\)); sfxSay\("go"\);/.test(go) && (go.match(/sfxSay\("go"\)/g) || []).length === (go.match(/sfx\("go"\)/g) || []).length);
    check(page + ": the voice follows the language the page shows", /function sfxLang\(\)\{[\s\S]*?rrgLangDrawn\(\)[\s\S]*?=== "ko" \? "ko" : "en"/.test(s) && /tp-lang-change", function\(\)\{ setTimeout\(sfxVoicePreload, 0\); \}/.test(s));
    // v2.65.1: the page's ?v= follows every release (check-v2462 pins it to
    // the newest CHANGELOG entry); only the clips' own VOICE_V stays at 2.65.0.
    check(page + ": loads sfx.js (current ?v=) and the 2.65.0 announcer clips", /sfx\.js\?v=\d+\.\d+\.\d+/.test(s) && /VOICE_V = "2\.65\.0"/.test(read("sfx.js")));
  }
  const st = read("stamp.html");
  // v2.66.1: round 1 is READY + 3-2-1 and later rounds 3-2-1 (check-v2661 runs it).
  check("stamp.html: the solo count is the same READY + 3-2-1 as a room", /stSolo\.startAt = Date\.now\(\) \+ cdMs;/.test(st) && /setTimeout\(stSoloBegin, cdMs\)/.test(st) && !/stSolo\.startAt = Date\.now\(\) \+ 3000/.test(st));
  check("app.css: the waiting numeral keeps its space", /\.cd-num\.cd-wait\{ visibility:hidden; \}/.test(read("app.css")));
  console.log("check-v2650: " + pass + "/" + (pass + fail));
  process.exit(fail ? 1 : 0);
})();
