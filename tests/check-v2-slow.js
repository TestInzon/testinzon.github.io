// check-v2-slow — v2.659.0 · Ultra low (2D everywhere) and the notice that offers it when a device can't keep up (slow.js).
// The owner, 28 Dec 2026: "add a checker that if user FPS is lagging and making whole game lag they can get a notification to go ultra low and they can get 2D version
// of the races (allow this in settings too)". The checker runs here with a pretend clock: a device that keeps up is never asked, however long it plays.
// node tests/check-v2-slow.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1"); let pass = 0, fail = 0; const check = (n, ok, x = "") => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x !== "" ? ": " + x : ""))); };
const S = read("slow.js"), A = read("app-common.js");
/* fps(t): pictures the page manages in second t; draws(t): does 3D run; hidden(t); step(t) and pick: what TPGL says; gives: seconds at which a scene gives up */
function run({ fps, draws = () => true, hidden = () => false, step = () => 0, pick = "auto", fixed = false, secs = 60, store = {}, gives = [], before = false, day = 0 }){
  let now = 0, timers = [], frames = [], on = {}, wasHidden = false; const W0 = 1.8e12 + day * 864e5; class Clock extends Date { constructor(...a){ super(...(a.length ? a : [W0 + now])); } static now(){ return W0 + now; } }
  const el = () => ({ classList: { add(){}, remove(){}, toggle(){}, contains: () => false }, style: {}, addEventListener(){}, appendChild(){}, isConnected: true, getClientRects: () => [1], getBoundingClientRect: () => ({ left: 0, top: 0, right: 700, bottom: 300, width: 700, height: 300 }) });
  const document = { get hidden(){ return hidden(now / 1000); }, addEventListener: (k, f) => (on[k] = on[k] || []).push(f), removeEventListener: (k, f) => { on[k] = (on[k] || []).filter(x => x !== f); }, getElementById: () => null, createElement: el, head: el(), body: el(), querySelectorAll: () => [], currentScript: { src: "https://x/slow.js?v=1" } };
  const T = { flat: () => false, gfx: () => ({ pick, step: step(now / 1000), fixed }), awake: () => true, gave: before }, canvas = el();
  const w = { TPGL: T, document, addEventListener(){}, performance: { now: () => now }, Date: Clock, JSON, Math, Array, setTimeout: (f, ms) => { const x = { at: now + (ms || 0), f }; timers.push(x); return x; }, clearTimeout: x => { timers = timers.filter(y => y !== x); }, requestAnimationFrame: f => frames.push(f),
    localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } }, innerWidth: 1280, innerHeight: 800 }; w.window = w; vm.runInNewContext(S, w);
  let next = 0; const end = secs * 1000, given = gives.map(s => s * 1000);
  while (now < end){
    now += 5; const h = hidden(now / 1000); if (h !== wasHidden){ wasHidden = h; (on.visibilitychange || []).forEach(f => f()); }
    if (given.length && now >= given[0]){ given.shift(); (on["tp-gave-up"] || []).forEach(f => f()); }
    for (const x of timers.filter(x => x.at <= now)){ timers = timers.filter(y => y !== x); x.f(); }
    if (now >= next && !h){ next = now + 1000 / fps(now / 1000); if (draws(now / 1000)) T.awake({ domElement: canvas }); for (const f of frames.splice(0)) f(now); }
    if (w.TPSlow.state().due) return now / 1000;      // it wants to ask
  }
  return 0;
}
let x = run({ fps: () => 60, secs: 3600 }); check("an hour on a device that keeps up: never asked", x === 0, x);
x = run({ fps: () => 30, secs: 900 }); check("a phone that saves power, 30 a second: never", x === 0, x);
x = run({ fps: t => t % 20 < 2 ? 4 : 60, secs: 1200 }); check("a hiccup now and then: never", x === 0, x);
x = run({ fps: t => t % 60 < 6 ? 8 : 60, secs: 1200 }); check("six bad seconds in a minute, something is being loaded: never", x === 0, x);
x = run({ fps: () => 10, draws: t => t % 9 < 2.5, secs: 600 }); check("scenes that only just begin: never", x === 0, x);
x = run({ fps: () => 10, draws: () => false, secs: 600 }); check("a page without 3D: Ultra low wouldn't help, never", x === 0, x);
x = run({ fps: () => 12, step: () => 5, hidden: t => t % 4 > 1.5, secs: 300 }); check("a page that is out of sight every other moment: never", x === 0, x);
x = run({ fps: () => 12, step: () => 5 }); check("a slide show although Auto is at its lightest: asked after 10 to 25 s", x >= 10 && x <= 25, x);
x = run({ fps: t => 9 + 9 * Math.abs(Math.sin(t)), step: () => 4 }); check("uneven, never above 18: asked too", x > 0 && x <= 30, x);
x = run({ fps: () => 12, step: t => Math.min(5, Math.floor(t / 8)), secs: 100 }); check("Auto still finds lighter steps: only once it is at Low", x >= 40, x);
x = run({ fps: () => 12, step: () => 0, secs: 100 }); check("lag without a step, so not the chip: asked, but later", x >= 25 && x <= 60, x);
x = run({ fps: () => 12, pick: "high", secs: 100 }); check("High picked by hand: asked like at Low", x >= 10 && x <= 25, x);
x = run({ fps: () => 5, pick: "ultra", secs: 200 }); check("already Ultra low: never", x === 0, x); x = run({ fps: () => 5, fixed: true, secs: 200 }); check("a step asked for in the address, for the checks: never", x === 0, x);
x = run({ fps: () => 60, gives: [20] }); check("a scene that gave up by itself: asked at once", Math.abs(x - 20) < 1, x); x = run({ fps: () => 60, before: true }); check("also when that was before this file came", x > 0 && x < 3, x);
{ const store = {}; const d = new Date(1.8e12), day = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); store.tp_slow = JSON.stringify({ d: day, n: 9 });
  x = run({ fps: () => 8, step: () => 5, secs: 600, store: { ...store }, gives: [30] }); check("Not now: quiet for the rest of the day, whatever happens", x === 0, x); x = run({ fps: () => 8, step: () => 5, store: { ...store }, day: 1 }); check("and the next day it may ask once more", x > 0, x);
  x = run({ fps: () => 8, step: () => 5, store: { tp_slow: JSON.stringify({ d: day, n: 1 }) } }); check("left unanswered once: asked once more", x > 0, x); x = run({ fps: () => 8, step: () => 5, store: { tp_slow: JSON.stringify({ d: day, n: 2 }) } }); check("left unanswered twice: a no", x === 0, x); }
// it never gets in the way, and knows nobody
const code = bare(S); check("it never takes the focus, except back to itself", (code.match(/\.focus\(/g) || []).length === 1 && /if \(had\) row\.firstChild\.focus/.test(code)); check("whoever is typing goes on typing", /"mousedown", function\(e\)\{ e\.preventDefault\(\)/.test(code));
check("no sound, no window over the page", !/TPSfx|sfx\(|showModal|new Audio/.test(code)); check("it knows no role, no room, no player and no account", !/impState|mpState|\brole\b(?!=\\?")|uid|playerId|firebase/i.test(code.replace(/role="status"|\[role='[a-z]+'\]/g, "")));
const G = read("impostor-3d/game.js"), wait = (G.match(/window\.TPSlowWait = .*/) || [""])[0]; check("Impostor says when not to, by the part of the round alone", /\(clues\|reveal\|debate\|vote\|results\)/.test(wait) && !/roles|impostor|playerId|isImp|secret/i.test(wait.replace("impState", "").replace("impCine", "")), wait.slice(0, 200));
check("nor while the stamp of a new place is there: it had covered it (2 Jan 2027)", /querySelector\("\.ar\.big"\)\) return true/.test(code) && /className = "ar big"/.test(read("arrive.js")));
// Ultra low: one switch, and everybody who draws 3D goes by it
check("the setting: five choices, each with its name in English and Korean", ["auto", "high", "medium", "low", "ultra"].every(k => read("settings.html").includes('data-gfx-value="' + k + '"') && new RegExp('"gfx\\.' + k + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(A)));
check("the notice: every line in English and Korean", ["ask", "askIs", "yes", "no", "done", "doneIs", "undo"].every(k => new RegExp('"slow\\.' + k + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(A)));
check("can this device draw 3D? At Ultra low the answer is no", /if \(pick === "ultra" && !fixed\) return false;/.test(A)); check("it is never Auto's own choice", !/pick = "ultra"/.test(bare(A)));
for (const f of ["race3d.js", "race-track.js", "impostor-3d/game.js", "stamp-cine.js", "home-room.js", "house.js", "garage-visit.js", "character.js"]) check(f + ": listens while it is open", /tp-gfx/.test(read(f)), f); check("the podium asks each time", /TPGL\.can\(|TPGL\.flat\(/.test(read("podium3d.js")));
// a real game in 2D: pictures of its own for every track and every place
const size = f => { const b = fs.readFileSync(path.join(root, f)), k = b.toString("latin1", 12, 16); return k === "VP8 " ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : k === "VP8L" ? [1 + (((b[22] & 0x3f) << 8) | b[21]), 1 + (((b[24] & 0xf) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6))] : [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; };
const tracks = fs.readdirSync(path.join(root, "race-tracks")).filter(f => /\.js$/.test(f)).map(f => f.slice(0, -3)).filter(t => fs.existsSync(path.join(root, "assets/tracks", t + ".webp"))); check("seven tracks", tracks.length >= 7, tracks.join());
for (const t of tracks){ const f = "assets/tracks/" + t + "-wide.webp"; check(t + ": what lies behind its 2D road", fs.existsSync(path.join(root, f)) && size(f).join() === "1600,320" && fs.statSync(path.join(root, f)).size < 9e4, f); check(t + ": the 2D start line has its place", fs.existsSync(path.join(root, "assets/tracks/" + t + (t === "mountain" || t === "outback" ? "-line.webp" : "-1.webp")))); }
const places = [...read("app-common.js").matchAll(/"imp3d\.place\.(\w+)"|"imp3d\.(\w+)":/g)].map(m => m[1] || m[2]).filter((p, i, a) => p && a.indexOf(p) === i && fs.existsSync(path.join(root, "assets/places", p + ".webp"))), here = fs.readdirSync(path.join(root, "assets/places")).filter(f => /^[a-z]+\.webp$/.test(f)).map(f => f.slice(0, -5));
check("Impostor's places", here.length >= 7, here.join() + " " + places.join()); for (const p of here) for (const d of ["night", "day"]) for (const [s, wh] of [["", "1280,720"], ["-tall", "720,1280"]]){ const f = "assets/places/" + p + "-" + d + s + ".webp"; check(p + " by " + d + (s ? ", upright" : ""), fs.existsSync(path.join(root, f)) && size(f).join() === wh && fs.statSync(path.join(root, f)).size < 9e4, f); }
check("Stamp the Word's stage", size("assets/stamp-film/festival.webp").join() === "1280,600");
console.log((fail ? "FAILED " : "OK ") + "check-v2-slow: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
