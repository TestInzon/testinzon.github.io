// check-v21020.js — v2.102.0 · Fast & Victorious plays like a film.
// Fails if: a scene has no sound file, or the page asks for a scene that does
// not exist; the podium's sounds give the winner away early, play late, or
// play twice; a clip starts with effects off, on a hidden tab or before a
// touch, or runs on after they are switched off; the layer can take a tap;
// a scene outlives a cut; the count hides behind reduced motion; a line is in
// one language; the clock's own hand-in cheers you home.
// node tests/check-v21020.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fv = read("fast-victorious.html"), cine = read("fv-cine.js"), css = read("fv-cine.css"), sfxSrc = read("sfx.js"), common = read("app-common.js");
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0, j = s.indexOf("{", s.indexOf(")", i)); for (let k = j; k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };

// ── the scenes, run in a small stand-in page ──
function node(){ const n = { style: {}, attrs: {}, kids: [], _h: "", classList: { s: new Set(), add(c){ this.s.add(c); }, remove(c){ this.s.delete(c); }, contains(c){ return this.s.has(c); }, toggle(c, v){ v ? this.s.add(c) : this.s.delete(c); } },
  offsetHeight: 200, offsetWidth: 400, children: [], textContent: "", setAttribute(k, v){ n.attrs[k] = v; }, removeAttribute(k){ delete n.attrs[k]; }, appendChild(c){ n.kids.push(c); }, remove(){}, querySelector: () => node(), querySelectorAll: () => [],
  animate(){ made.push(1); return { cancel(){ cancelled++; } }; } };
  Object.defineProperty(n, "innerHTML", { get: () => n._h, set: v => { n._h = v; } }); return n; }
let made = [], cancelled = 0, clips = [], timers = [], calm = false;
const page = {}; const box = { console, Math, Date, Object, String, Array, performance: { now: () => 0 }, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout(){}, requestAnimationFrame(){},
  document: { createElement: () => node(), body: { appendChild(n){ if (n.id) page[n.id] = n; } }, getElementById: () => null },
  sdReducedMotion: () => calm, avatarById: () => ({ id: "koala", src: "avatars/koala.png" }), DEFAULT_AVATAR_ID: "koala", nameHTML: r => r.name, SD_VEHICLE_OF: {}, sdVehicleKey: () => "", avatarSrc: () => "avatars/koala.png", sdVehicleHTML: () => '<img class="rb-av" alt="">' };
box.window = box; box.innerWidth = 390; box.innerHeight = 844; box.TPSfx = { clip: (n, o) => clips.push(n), stopClip: n => clips.push("stop " + (n || "all")), play(){} };
vm.createContext(box); vm.runInContext(cine, box); const C = box.FVCine;
const used = [...new Set([...fv.matchAll(/FVCine\.(\w+)/g)].map(m => m[1]))];
check("every scene the page asks for exists", used.length > 8 && used.every(k => k in C));
const G = { ready: "Get ready…", ref: "Revelation 1:1", left: 4800, racers: [{ name: "<b>x</b>", avatarId: "koala", me: true }, { name: "y", avatarId: "koala" }] };
C.count("ready", G); check("the grid opens with its engines", C.scene() === "count" && clips.join() === "grid" && /cn-lights/.test(page.fvCine.innerHTML));
C.count(3, null); C.count(2, null); check("a hit on every number", clips.join() === "grid,boom,boom");
C.go("GO!"); check("GO! stops the revving and launches", clips.slice(3).join() === "stop grid,launch" && C.scene() === "go");
const last = Math.max(...timers.map(t => t[1])); check("the page is clear within a second of GO!", last <= 900);
cancelled = 0; C.clear(); check("a cut leaves nothing: no scene, no pieces, every movement stopped, sound too", C.scene() === "" && page.fvCine.innerHTML === "" && !("data-on" in page.fvCine.attrs) && cancelled > 5 && clips.at(-1) === "stop all");
C.cross({ big: "<i>FINISH!", sub: "x", avatarId: "koala" }); check("names and words are escaped", !page.fvCine.innerHTML.includes("<i>FINISH"));
let shown = false; C.after(() => shown = true); check("a winner waits for your own finish line", !shown);
clips = []; C.clear(); C.cross({ big: "TIME'S UP!", late: true }); check("time's up has no flag and no flyby", !clips.includes("cross") && !/cn-pass/.test(page.fvCine.innerHTML)); C.clear();
calm = true; made = []; C.count("ready", G); C.count(3, null); C.go("GO!"); C.clear(); C.cross({ big: "F", avatarId: "koala" }); C.clear();
check("reduced motion: every scene still shows and nothing moves", made.length === 0 && /cn-kart/.test(cine)); calm = false;

// ── sound files ──
C.CLIPS.forEach(n => { const f = path.join(root, "assets/sfx/" + n + ".mp3"); const b = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(0);
  check("assets/sfx/" + n + ".mp3 is there, a real mp3, and light", b.length > 4000 && b.length < 140000 && (b.toString("latin1", 0, 3) === "ID3" || b[0] === 255)); });
check("every clip the game plays is in the list it loads early", [...(cine + fv).matchAll(/(?:snd\("clip", |\.clip\()"([a-z]+)"/g)].every(m => C.CLIPS.includes(m[1]) || (fv.match(/TPSfx\.preload\(\[([^\]]*)\]\)/) || ["", ""])[1].includes('"' + m[1] + '"')));

// ── the podium's cues ──
const heard = []; const p = vm.createContext({ window: { TPSfx: { clip: (n, o) => heard.push(n) } }, Date, mpServerNow: () => 0 });
vm.runInContext(fn(fv, "sdRecapSounds"), p);
const sched = { revealAt: { 1: 5400, 2: 2800, 3: 1000 } }; let plan = { startAt: 0 };
const at = {}; for (let e = 0; e < 10000; e += 16){ const n = heard.length; p.sdRecapSounds(plan, sched, e, false); heard.slice(n).forEach(x => (at[x] = at[x] || []).push(e)); }
check("the drum roll ends on the winner (its crash is 2.6 s in)", at.roll.length === 1 && Math.abs(at.roll[0] + 2600 - 5400) < 40);
check("fanfare and crowd once, and not before the winner stands", at.fanfare.length === 1 && at.cheer.length === 1 && at.fanfare[0] >= 5400);
check("a hit under 3rd and 2nd", at.boom.length === 2);
heard.length = 0; plan = { startAt: 0 }; p.sdRecapSounds(plan, sched, 9000, false); check("someone who arrives after the reveal hears none of it late", heard.length === 0);
check("the match's winner has no sound before the podium", !/sfx\(top\.playerId === mpState\.playerId/.test(fn(fv, "sdAnnounceResults")));

// ── sfx.js clips ──
function sfxRig(o){ let started = 0, stopped = 0; const store = o.off ? { tpSfxEnabled: "0" } : {}, L = {};
  const par = () => ({ value: 0, setValueAtTime(){}, setTargetAtTime(){}, exponentialRampToValueAtTime(){}, linearRampToValueAtTime(){} });
  const gn = () => ({ gain: par(), connect(){}, threshold: par(), knee: par(), ratio: par(), attack: par(), release: par() });
  class AC { constructor(){ this.currentTime = 0; this.state = "running"; this.destination = {}; } createGain(){ return gn(); } createDynamicsCompressor(){ return gn(); } createBufferSource(){ return { connect(){}, start(){ started++; }, stop(){ stopped++; } }; } decodeAudioData(b, ok){ ok({ duration: 5 }); } }
  const urls = []; const d = { hidden: false, addEventListener(n, f){ (L["d" + n] = L["d" + n] || []).push(f); } };
  const w = { AudioContext: AC, addEventListener(n, f){ (L[n] = L[n] || []).push(f); }, document: d, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => store[k] = v }, setTimeout: () => 0, clearTimeout(){}, Date, Math, parseFloat, isFinite, String, Object, performance: { now: () => 0 },
    fetch: u => { urls.push(u); return { then(f){ f({ ok: true, arrayBuffer: () => new ArrayBuffer(8) }); return { then(g){ g(new ArrayBuffer(8)); return { catch(){} }; } }; } }; } };
  w.window = w; vm.createContext(w); vm.runInContext(sfxSrc, w); return { T: w.TPSfx, d, L, urls, n: () => started, s: () => stopped, touch: () => (L.pointerdown || []).forEach(f => f()) }; }
let r = sfxRig({}); r.T.preloadClips(["roll", "../bad"]); check("clips load from assets/sfx, and only by a plain name", r.urls.length === 1 && /^assets\/sfx\/roll\.mp3\?v=/.test(r.urls[0]));
r.T.clip("roll"); check("no clip before the first touch", r.n() === 0); r.touch(); r.T.clip("roll", { at: 1 }); check("a clip plays after it", r.n() === 1);
r.T.set({ enabled: false }); check("switching effects off stops it midway", r.s() === 1); r.T.clip("roll"); check("and none starts while they are off", r.n() === 1);
r = sfxRig({}); r.T.preloadClips(["roll"]); r.touch(); r.T.clip("roll"); r.d.hidden = true; r.L.dvisibilitychange.forEach(f => f()); check("leaving the tab stops it", r.s() === 1); r.T.clip("roll"); check("none starts on a hidden tab", r.n() === 1);
check("the announcer still loads from its own folder", (r.T.preloadVoice("ko"), r.urls.some(u => /^assets\/announcer\/ko-go\.mp3\?v=/.test(u))));

// ── the page ──
check("the layer never takes a tap", /#fvCine\{[^}]*pointer-events:none/.test(css) && /#fvEdge\{[^}]*pointer-events:none/.test(css) && /#fvTag\{[^}]*pointer-events:none/.test(css) && /#fvConfetti\{[^}]*pointer-events:none/.test(css));
check("reduced motion has its own rules for the podium", /prefers-reduced-motion: reduce\)\{[\s\S]*fv-spot/.test(css));
check("the final board is hidden at once, so it can't give the winner away", /#recapBoardWrap\.pre\{ transition:none; \}/.test(css));
["sd.cnFinish","sd.cnPlace","sd.cnTime","sd.cnLast","sd.cnWinner","sd.cheer100","sd.cheer80","sd.cheer50","sd.cheer1"].forEach(k => { const m = common.match(new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)" \\}')); check(k + " is in both languages", m && /[가-힣]/.test(m[2]) && !/[가-힣]/.test(m[1])); });
const nth = vm.createContext({ sfxLang: () => "en" }); vm.runInContext(fn(fv, "sdNth"), nth); check("1st 2nd 3rd 4th 10th", [1, 2, 3, 4, 10].map(nth.sdNth).join() === "1st,2nd,3rd,4th,10th"); nth.sfxLang = () => "ko"; check("Korean counts in words", [1, 2, 3, 10].map(nth.sdNth).join() === "첫,두,세,열");
check("the clock's hand-in says so", /showResult\(grade, text, true\);/.test(fn(fv, "mpAutoSubmit")));
check("a scene is cleared when the count is called off, and on the way back to the lobby", /d\.stage !== "countdown" && \/\^\(count\|fly\)\$\/\.test\(FVCine\.scene\(\)\)\) FVCine\.clear\(\)/.test(fv) && /d\.stage === "pregame" && prevStage !== "pregame"\) FVCine\.clear\(\)/.test(fv));
check("what leaves the screen steps out of the column", /st\.position = "absolute"/.test(fn(fv, "sdApplyStage")) && /#stageMain\{ position:relative; \}/.test(css));
check("the page loads the layer after the karts it uses", fv.indexOf('src="race-bar.js') < fv.indexOf('src="fv-cine.js') && fv.indexOf('src="fv-cine.js') > 0 && /href="fv-cine\.css/.test(fv));
console.log("check-v21020: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
