// check-v22380: every game has music of its own, and a player picks another track for one activity at a time (the owner,
// 25 Dec 2026: "I like that background music for impostor actually ! can you make a custom one for Fast & Victorious and
// Stamp the Word?", "make the other background music just options users can select and for which Activity to override the
// default music"). The catalogue, the choices and the player are music.js; the tunes come from tools/game-music.py.
//   node tests/check-v22380.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), M = read("music.js"), sfx = read("sfx.js"), app = read("app-common.js"), org = read("origin.html"), set = read("settings.html");

// A page with nothing but music.js, a store, two audio elements and the loops' player written down.
function page(ls, o){
  o = o || {}; const on = {}, beds = [], els = [], saved = [], timers = [];
  const w = { localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } }, sessionStorage: { getItem: () => (o.came ? "1" : null), removeItem(){ o.came = false; } }, navigator: { audioSession: { type: "auto" } }, console, Date: { now: () => w.clock }, clock: 0,
    document: { hidden: false, documentElement: { getAttribute: () => o.lang || "en" }, addEventListener: (e, f) => (on[e] = on[e] || []).push(f) },
    setInterval: f => { timers.push(f); return timers.length; }, clearInterval: i => { timers[i - 1] = null; }, Audio: function(){ const e = { paused: true, volume: 1, muted: false, src: "", currentTime: 0, addEventListener(){}, play(){ e.paused = false; }, pause(){ e.paused = true; } }; els.push(e); return e; },
    TPSfx: { bed: (n, v, s, how) => beds.push({ n, v, s, how }), wake(){}, preloadClips: a => (w.fetched = (w.fetched || []).concat(a)) } };
  if (o.save) w.rrgSavePref = (k, v) => saved.push([k, JSON.parse(JSON.stringify(v))]);
  if (o.other) w.TPSeat = { ofOther: () => true, claim(){} };
  w.window = w; vm.runInNewContext(M, w); const T = w.TPMusic;
  return { T, w, ls, saved, els, fire: e => (on[e] || []).forEach(f => f({})), last: () => beds[beds.length - 1], wait: ms => { for (let i = 0; i < ms; i += 30){ w.clock += 30; timers.slice().forEach(f => f && f()); } },
    heard: () => els.filter(e => !e.paused && e.volume > 0 && !e.muted).map(e => e.src) };
}

// 1. The catalogue
const T = page({}).T, OWN = { showdown: "own-race", stamp: "own-stamp", impostor: "own-hush" }, extras = T.TRACKS.filter(t => t.by);
check("each game has one tune of its own, Origin none", T.PLACES.every(p => (T.own(p) || {}).id === OWN[p]) && T.PLACES.join() === "showdown,stamp,impostor,origin");
check("six more to pick from, by Kevin MacLeod, and none of ours carries a name to credit", extras.length === 6 && extras.every(t => t.by === "Kevin MacLeod" && fs.existsSync(path.join(root, t.src))) && T.TRACKS.length === 9 && T.TRACKS.filter(t => t.of).every(t => !t.by && !t.src));
check("every title we made, and every mood, in Korean too", T.TRACKS.every(t => /[가-힣]/.test(t.moodKo) && (t.by || /[가-힣]/.test(t.ko))) && page({}, { lang: "ko" }).T.title(T.byId("own-race")) !== T.title(T.byId("own-race")));
check("every track has its picture", T.TRACKS.every(t => fs.existsSync(path.join(root, t.art))));

// 2. The files: exactly as long as the page loops them, light, and as loud as they were measured
// Bytes at a fixed rate are the length: the sound, plus the two tenths of a second either side that loopfile() adds.
const mp3 = f => { const b = fs.readFileSync(path.join(root, "assets/sfx", f + ".mp3")); let i = b.toString("latin1", 0, 3) === "ID3" ? 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | b[9] & 127) : 0, n = 0, sr = 0;
  for (; i < b.length - 4;){ if (b[i] !== 255 || (b[i + 1] & 224) !== 224){ i++; continue; } const v = b[i + 1] >> 3 & 3, br = (v === 3 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[b[i + 2] >> 4]; sr = [44100, 48000, 32000][b[i + 2] >> 2 & 3] / (v === 3 ? 1 : 2); n += v === 3 ? 1152 : 576; i += Math.floor((v === 3 ? 144 : 72) * br * 1000 / sr) + (b[i + 2] >> 1 & 1); }
  return { sec: n / sr, size: b.length }; };
const maker = read("tools/game-music.py");
T.TRACKS.filter(t => t.of).forEach(t => Object.keys(t.loops).forEach(k => { const l = t.loops[k], m = mp3(l[0]);
  check(l[0] + ": long enough for its loop of " + l[1].toFixed(2) + " s", m.sec >= l[1] + 0.4 && m.sec < l[1] + 1.2, m);
  check(l[0] + ": light enough for a phone", m.size > 60000 && m.size < 700000, m.size); check(l[0] + ": level between .9 and 1.5", l[2] >= .9 && l[2] <= 1.5); }));
const total = o => Object.values(T.own(o).loops).reduce((a, l) => a + mp3(l[0]).size, 0);
check("a whole game's music is lighter than the one track it had (2.7 MB at least)", ["showdown", "stamp", "impostor"].every(o => total(o) < 1500000), ["showdown", "stamp", "impostor"].map(total));
const R = T.own("showdown").loops; check("the race and its last stretch share one beat: 135 a minute, 128 and 64 beats", Math.abs(R.play[1] * 135 / 60 - 128) < 1e-9 && Math.abs(R.last[1] * 135 / 60 - 64) < 1e-9);
check("the tunes are made here, by code, from nobody's recording", /from tune_kit import/.test(maker) && !/\.(wav|mp3|ogg)["']\s*,\s*["']r|open\(|requests|urllib/.test(maker.replace(/loopfile\([^)]*\)/g, "")));

// 3. Who hears what
check("nobody picked: each game's own, Origin silent", T.PLACES.every(p => T.choice(p) === "") && T.track("origin") === null && T.track("stamp").id === "own-stamp");
let p = page({ rrgMusicTrack: "pixelland" }); check("the pick from before counts where it played, and only there", p.T.choice("showdown") === "pixelland" && p.T.choice("stamp") === "pixelland" && p.T.choice("impostor") === "" && p.T.choice("origin") === "");
p.T.choose("stamp", ""); check("one activity back to its own music: the others keep theirs", p.T.choice("stamp") === "" && p.T.choice("showdown") === "pixelland", p.ls);
p.T.choose("impostor", "bitquest"); p.ls.rrgMusicTrack = ""; p.ls.rrgMusicVol = "0.9"; check("an older page saving the old way wipes no choice", p.T.choice("impostor") === "bitquest" && p.T.choice("stamp") === "");
p = page({}, { save: true }); p.T.choose("origin", "kawaikitsune"); check("a pick goes to the account, only what was picked", JSON.stringify(p.saved) === '[["musicFor",{"origin":"kawaikitsune"}]]', p.saved);
p.T.choose("nowhere", "bitquest"); p.T.choose("stamp", "no-such"); check("nonsense is not kept", !("nowhere" in JSON.parse(p.ls.tp_acct_musicFor)) && p.T.choice("stamp") === "");
check("a track that is gone, a broken store, another account's copy: the game's own", page({ rrgMusicTrack: "gone" }).T.choice("stamp") === "" && page({ tp_acct_musicFor: "{" }).T.choice("stamp") === "" && page({ tp_acct_musicFor: '["x"]' }).T.choice("stamp") === "" && page({ tp_acct_musicFor: '{"stamp":"bitquest"}' }, { other: true }).T.choice("stamp") === "");
p = page({}); p.T.choose("stamp", "own-stamp"); check("a game's own tune picked for itself is its own", p.T.choice("stamp") === "" ); p.T.choose("stamp", "own-race"); check("another game's tune can be picked", p.T.track("stamp").id === "own-race");
check("the choice follows the account to every page, Origin too", /rrgWatchPref\("musicFor", function\(v\)\{\s*if \(rrgPrefAdopt\("musicFor", v\)\)[^\n]*tp-sound-change/.test(app) && /prefs\/musicFor"\)\.once[\s\S]{0,400}tpReadingMusic\(\)/.test(org) && /addEventListener\("tp-sound-change"/.test(M));

// 4. What sounds
p = page({}); p.T.now({ of: "showdown", scene: "play", hit: true }); check("the race's own tune, on the beat of GO!", p.last().n === "fv-race" && p.last().how.hit === true && Math.abs(p.last().v - .55) < 1e-9, p.last());
p.T.now({ of: "showdown", scene: "last" }); check("the last stretch comes in step", p.last().n === "fv-last" && p.last().how.along === true); const loud = p.last().v; p.T.now({ of: "showdown", scene: "last", behind: true }); check("behind a voice or the podium it steps back", p.last().v < loud * .4 && p.last().v > 0);
p.T.now({ of: "stamp", scene: "vote" }); check("a part a tune hasn't got plays the round's", p.last().n === "st-desk");
p.ls.rrgMusicMuted = "1"; p.T.apply(); check("muted: nothing", p.last().v === 0); p.T.sample(T.byId("own-stamp")); check("but a sample in Settings sounds all the same", p.last().v > .3); p.ls.rrgMusicMuted = "0"; p.ls.rrgMusicEnabled = "0"; p.T.now({ of: "stamp", scene: "play" }); check("Music off: nothing", p.last().n === "");
p = page({ tp_acct_musicFor: '{"impostor":"bitquest"}' }); p.fire("click"); p.T.now({ of: "impostor", scene: "calm" }); p.wait(2400); const A = p.heard().join(); p.T.now({ of: "impostor", scene: "vote" }); p.wait(300);
check("an extra is one track all the way through", A === "music/bit-quest.mp3" && p.heard().join() === A && p.els.length === 2 && p.last().n === "", [A, p.heard()]);
const v0 = p.els.find(e => !e.paused).volume; p.T.now({ of: "impostor", scene: "vote", behind: true }); p.wait(400); const v1 = p.els.find(e => !e.paused).volume; check("and steps back for the narrator too", Math.abs(v0 - .5) < .01 && Math.abs(v1 - .175) < .01, [v0, v1]);
p.T.now(null); p.wait(700); check("then it ends", p.heard().length === 0); p.T.now({ of: "impostor", scene: "calm" }); p.wait(2400); p.w.document.hidden = true; check("while music sounds an iPhone is told so, and not after", (() => { p.w.document.hidden = false; p.T.apply(); const a = p.w.navigator.audioSession.type; p.T.now(null); return a === "playback" && p.w.navigator.audioSession.type === "auto"; })());
p = page({ tp_acct_musicFor: '{"stamp":"bitquest"}' }); p.T.now({ of: "stamp", scene: "calm" }); check("before a touch nothing is started behind the browser's back", p.els.every(e => e.paused)); p.fire("pointerup"); p.wait(100); check("a lifted finger starts it", p.els.some(e => !e.paused));

// 5. The loops' player: the old part goes on until the new one is here, and the new one starts in step
check("sfx.js keeps playing until the next part has loaded", /if \(on && w && w\.name !== on\.name && !voiceBuf\[clipKey\(w\.name\)\]\)[^\n]*return; \}/.test(sfx));
check("in step means: as far in as the one before, by its own length", /if \(w && w\.how\.along\) step = \(ctx\.currentTime - old\.t0 \+ old\.off\) % w\.sec/.test(sfx) && /s\.start\(c\.currentTime, 0\.2 \+ step\)/.test(sfx));

// 6. The pages say when. The lift is read from the room, so it is the same moment for all and names nobody.
for (const [f, of] of [["stamp.html", "stamp"], ["fast-victorious.html", "showdown"]]){ const s = read(f), b = s.slice(s.indexOf("// ── Background music (music.js) ──"), s.indexOf("function musicOnLeaveRoom"));
  check(f + ": plays through music.js alone", s.includes('src="music.js') && b.includes('of: "' + of + '"') && !/new Audio\(|MUSIC_TRACKS|bit-quest/.test(s)); check(f + ": the count, the podium and the finish have the floor", /behind: count \|\|/.test(b) && /Podium3D\.active\(\)/.test(b)); check(f + ": its panel leads to its own music in Settings", s.includes("settings.html?music=" + of)); }
{ const s = read("fast-victorious.html"), i = s.indexOf("function musicLastStretch"), f = s.slice(i, s.indexOf("\n}\n", i) + 3), run = (room, total) => vm.runInNewContext(f + ";musicLastStretch(room)", { room, sdRaceTotal: () => total, mpPlayerEntries: r => Object.values(r.players || {}) });
  const R = (a, b, x) => Object.assign({ players: { a: { progressWords: a }, b: { progressWords: b } } }, x);
  check("no lift at 84 of 100, a lift at 85, whoever's it is", !run(R(84, 10), 100) && run(R(85, 10), 100) && run(R(10, 85), 100)); check("a lift when somebody is home", run(R(10, 10, { submissions: { a: {} } }), 100) && run(R(1, 1, { graceEndsAt: 5 }), 100)); check("a very short passage waits for the first one home", !run(R(9, 1), 10));
  check("a player held out doesn't count, and the lift stays for the round", !run({ players: { a: { progressWords: 99, heldOut: true } } }, 100) && /music\.lastFor !== key/.test(s)); check("the lift knows nobody: it never looks at who I am", !/playerId|\.me\b/.test(f)); }

// 7. Origin loads nothing for whoever picked nothing
const tags = [...org.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]); check("Origin's page asks for no music file", !tags.some(t => /music\.js/.test(t)) && !/music\/[a-z-]+\.mp3/.test(org) && /if \(pick && on && !window\.TPMusic\)/.test(org)); check("and names the version its other files have", /s\.src = "(music\.js\?v=[\d.]+)"/.test(org) && tags.includes(/s\.src = "(music\.js\?v=[\d.]+)"/.exec(org)[1].replace("music.js", "sfx.js")));
check("under reading it is softer", /soft: true/.test(org) && /want && want\.soft \? SOFT/.test(M) && +/SOFT = ([\d.]+)/.exec(M)[1] < 1);

// 8. Settings: the four activities, one list, every new word in both languages
check("Settings lists all four, and reads the catalogue", T.PLACES.every(o => set.includes('of: "' + o + '"')) && /TPMusic\.TRACKS/.test(set) && /TPMusic\.choose\(setState\.of/.test(set));
for (const k of ["set.musicNote", "set.musicFor", "set.ownMusic", "set.noMusic", "set.noMusicSub", "set.trackSaved", "set.yours"]) check(k + " has English and Korean", new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app));
console.log(`check-v22380: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
