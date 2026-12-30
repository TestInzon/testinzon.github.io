// check-v24280: one state for all sound (the owner, 26 Dec 2026, on the speaker crossed out over two switches that were on: "the
// sound button that appears at the top there should share state as the sound in the top right pill's modal").
// Same day, on the speakers in the lobby and in Impostor: "users can select to mute/unmute background OR sfx". As painted: tests/speaker.mjs.
// sfx.js runs here with a store shared by two tabs; the pages are read. Windows that scroll: tests/scrollers.mjs.
//   node tests/check-v24280.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), sfx = read("sfx.js"), app = read("app-common.js"), org = read("origin.html"), set = read("settings.html");
const fn = (s, n) => { const i = s.indexOf("function " + n + "("); let d = 0, j = s.indexOf("{", i); for (let k = j; k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };

const tabs = [];
function tab(ls, o){
  o = o || {}; const on = {}, saved = [], told = [], add = (e, f) => (on[e] = on[e] || []).push(f), fire = (e, x) => (on[e] || []).slice().forEach(f => f(x || {}));
  const w = { localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); tabs.forEach(t => t.ls === ls && t.w !== w && t.fire("storage", { key: k })); }, removeItem: k => { delete ls[k]; } },
    document: { readyState: "complete", hidden: false, addEventListener: add, dispatchEvent: e => { told.push(e.type); fire(e.type, e); } }, addEventListener: add, CustomEvent: function(t){ this.type = t; }, setTimeout: (f, ms) => { if (!ms) f(); else w.wait = f; return 1; }, clearTimeout(){ w.wait = null; }, console, Date, JSON, Math };
  w.window = w; if (!o.origin) w.rrgSavePref = (k, v) => saved.push([k, JSON.parse(JSON.stringify(v))]); else { w.tpSavePref = (k, v) => saved.push([k, JSON.parse(JSON.stringify(v))]); w.tpMusicPrefNow = () => ({ enabled: ls.rrgMusicEnabled !== "0" }); }
  vm.createContext(w); if (!o.origin) vm.runInContext(["lsGetX"].map(() => "function lsGet(k){return localStorage.getItem(k)} function lsSet(k,v){localStorage.setItem(k,v)}").join("") + ["musicPrefEnabled", "musicPrefTrack", "musicPrefVolume", "musicPrefSet"].map(n => fn(app, n)).join("\n"), w);
  vm.runInContext(sfx, w); const t = { w, ls, saved, told, fire, S: w.TPSound, st: () => [w.TPSound.on(), w.TPSound.music(), w.TPSound.sfx()].map(Number).join("") }; tabs.push(t); return t;
}

// 1. The two switches
let t = tab({}); check("at first everything is on", t.st() === "111");
t.S.set({ music: false }); check("music off alone: effects stay, the speaker isn't crossed out", t.st() === "101" && t.ls.rrgMusicEnabled === "0" && !("tpSfxEnabled" in t.ls)); check("and the account hears of the music only", t.saved.map(s => s[0] + s[1].enabled).join() === "musicfalse", t.saved);
t.S.set({ sfx: false }); check("both off: crossed out", t.st() === "000"); t.S.set({ music: true }); check("either brings it back", t.st() === "110"); const n = t.saved.length; t.S.set({ music: true }); check("the same again writes nothing", t.saved.length === n);
// Dec 30, 2026: Voices, a switch of its own (the owner, 30 Dec 2026: recorded voices). Untouched it goes with the effects, as before
t = tab({}); t.S.set({ sfx: false }); check("untouched, the voices go with the effects", !t.S.voice() && !("tpVoiceOn" in t.ls) && !("voice" in t.saved[0][1])); t.S.set({ sfx: true }); check("and come back with them", t.S.voice());
t.S.set({ voice: false }); check("voices off alone: effects and music stay", !t.S.voice() && t.st() === "111" && t.ls.tpVoiceOn === "0"); check("the account hears of it", t.saved[t.saved.length - 1][0] === "sfx" && t.saved[t.saved.length - 1][1].voice === false && t.saved[t.saved.length - 1][1].enabled === true, t.saved);
t.S.set({ sfx: false, music: false, voice: true }); check("voices alone: the speaker isn't crossed out", t.S.voice() && t.st() === "100"); t.S.set({ voice: false }); check("all three off: crossed out", t.st() === "000");

// 2. The slider at nought
t = tab({ rrgMusicVol: "0", tpSfxVol: "0", rrgMusicEnabled: "0", tpSfxEnabled: "0" }); t.S.set({ music: true, sfx: true }); check("on is heard: a slider left at nought comes back at the usual level", t.ls.rrgMusicVol === "0.5" && t.ls.tpSfxVol === "0.6", t.ls);
{ const ask = vm.runInNewContext("(" + fn(set, "volumeAsks") + ")"); check("Settings: pushed up it's on, at nought it's off, else as it was", ask(.3, .2, false) === true && ask(0, .2, true) === false && ask(.1, .2, false) === false && ask(.1, .2, true) === true); }
check("Settings: both sliders and all switches go through the one state, and a sample stops with the music", (set.match(/volumeAsks\(v, /g) || []).length === 3 && (set.match(/TPSound\.set\(/g) || []).length === 5 && /!\$\("setMusicEnabled"\)\.checked && setState\.previewId\) stopPreview\(\)/.test(set));

// 3. Another tab, and a page that slept
{ const ls = {}, a = tab(ls), b = tab(ls); a.S.set({ music: false, sfx: false }); check("another open tab changes at once", b.st() === "000" && b.told.length > 0); check("and writes nothing to the account itself", !b.saved.length); b.S.set({ sfx: true }); check("and back the other way", a.st() === "101"); }
{ const a = tab({}); a.told.length = 0; a.fire("pageshow", { persisted: true }); check("a page gone back to looks again", a.told.length === 1); }

// 4. Who had the music muted with the old speaker
t = tab({ rrgMusicMuted: "1" }); check("the music stays silent, now with its switch off, effects as they were", t.st() === "101" && !("rrgMusicMuted" in t.ls), t.ls); check("the account is told, or it would bring the music back", t.saved.some(s => s[0] === "music" && s[1].enabled === false), t.saved); t.S.set({ music: true }); check("its switch brings it back", t.st() === "111");
t = tab({ rrgMusicMuted: "", rrgMusicEnabled: "1" }); check("nobody else notices", t.st() === "111" && !t.saved.length && !("rrgMusicMuted" in t.ls));
{ const o = tab({ rrgMusicMuted: "1" }, { origin: true }); check("in Origin too", o.st() === "101" && o.saved[0][0] === "music", o.saved); }

// 5. The pages: nobody keeps a mute of their own, every speaker is drawn from the one state
const pages = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f));
check("the old mute is gone from every file but the one that clears it", pages.filter(f => /rrgMusicMuted|musicPrefMuted|muteAria/.test(read(f))).join() === "sfx.js", pages.filter(f => /rrgMusicMuted|musicPrefMuted|muteAria/.test(read(f))));
check("nobody writes a switch past TPSound, but the account's own answer", pages.filter(f => f !== "sfx.js" && /TPSfx\.set\(\{ enabled|musicPrefSet\(\{ enabled/.test(read(f))).length === 0);
const opens = /data-sound-open(="over")? aria-haspopup="dialog" aria-expanded="false" aria-label="Sound" data-i18n-aria="sound\.btn"/;
for (const p of ["fast-victorious.html", "stamp.html", "impostor.html", "origin.html"]){ const s = read(p), code = s + (p[0] === "i" ? read("impostor-cine.js") : ""), ids = [...s.matchAll(/<button[^>]*id="(\w*MuteBtn|tbMusicBtn)"[^>]*>/g)];
  check(p + ": its speakers open the small window, and say so", ids.length === (p[0] === "o" ? 1 : 2) && ids.every(m => opens.test(m[0]) && !/aria-pressed/.test(m[0])), ids.map(m => m[0])); check(p + ": and has it", /<script src="sound\.js\?v=/.test(s) && /<link rel="stylesheet" href="sound\.css\?v=/.test(s));
  if (p[0] !== "o") check(p + ": the speaker stays while the music is off", /RRG\.musicTop\((musicInContext|plays)\(\)\)/.test(code)); }
const shows = pages.filter(f => /\.js$/.test(f) && f !== "app-common.js" && /RRG\.musicTop\(/.test(read(f)));
for (const p of pages.filter(f => /\.html$/.test(f) && (/RRG\.musicTop\(|id="tbMusicBtn"/.test(read(f)) || shows.some(j => read(f).includes('src="' + j + "?"))))) check(p + " can show a speaker, so it has the window", /<script src="sound\.js\?v=/.test(read(p)) && /href="sound\.css\?v=/.test(read(p)));
check("My house's speaker stays while the music is off", /RRG\.musicTop\(on\);/.test(read("house.js")));
check("one window for all: nobody presses a speaker of their own", pages.filter(f => /(MuteBtn|tbMusicBtn|musBtn)[^\n]{0,40}addEventListener\("click"|TPSound\.toggle/.test(read(f))).length === 0);
const snd = read("sound.js"), css = read("sound.css"), cine = read("impostor-cine.css");
check("the window: three switches, each its own", /p\[k\] = e\.target\.checked; TPSound\.set\(p\)/.test(snd) && /ROWS = \["music", "sfx", "voice"\]/.test(snd) && /role="switch"/.test(snd)); check("in both languages", /music: \["Music", "음악"\], sfx: \["Sound effects", "효과음"\], voice: \["Voices", "목소리"\]/.test(snd));
check("it follows a change made anywhere else", /addEventListener\("tp-sound-change", draw\)/.test(snd)); check("it leaves whoever types their box", /if \(speaker\(e\) \|\| \(box && box\.contains\(e\.target\)\)\) e\.preventDefault\(\)/.test(snd)); check("a row is as high as a thumb", +(css.match(/\.snd-row\{[^}]*min-height:(\d+)px/) || [])[1] >= 44);
check("Impostor's window knows nothing of the round", !/imp[A-Z]|role ===|RRG|mpState/.test(snd.replace(/\/\*[\s\S]*?\*\//g, "")));
check("Impostor's speaker: round, inside the picture, one gap from both edges", /button#impMuteBtn\.round-exit\{[^}]*width:44px[^}]*border-radius:50%/.test(cine) && /\.i3-win > button#impMuteBtn\.round-exit\{ top:(\d+)px; right:\1px; \}/.test(cine) && /never under the round's speaker/.test(read("impostor-3d/game.js")));
check("the shared shell draws all four and the panel's switches, whenever it changes", /\["tbMusicBtn", "mpMuteBtn", "roundMuteBtn", "impMuteBtn"\]\.forEach/.test(app) && /addEventListener\("tp-sound-change", RRG\.soundPaint\)/.test(app) && /m\.checked = TPSound\.music\(\)/.test(app) && /o\.checked = TPSound\.voice\(\)/.test(app));
check("Origin: speaker, switches, and there while a tune is picked", /TPSound\.set\(\{ music: t\.checked \}\)/.test(org) && /TPSound\.set\(\{ sfx: t\.checked \}\)/.test(org) && /TPSound\.set\(\{ voice: t\.checked \}\)/.test(org) && /btn\.hidden = !pick;/.test(org));
for (const [f, s] of [["app-common.js", app], ["origin.html", org]]) check(f + ": the words, English and Korean", /"sound\.btn": +\{ en: "Sound", ko: "소리" \}/.test(s) && /"sound\.btnOff": +\{ en: "Sound, all off", ko: "소리, 모두 꺼짐" \}/.test(s));
check("a voice, a clip and the place fall silent at the press", /if \(voiceNow\)\{ try \{ voiceNow\.s\.stop/.test(sfx) && /setTargetAtTime\(0, ctx\.currentTime, 0\.015\)/.test(sfx) && /ambLoop\.sync\(\); closeLoop\.sync\(\);\n  \}/.test(sfx));

// 6. A window with round corners that scrolls says how round (its bar keeps inside)
for (const f of fs.readdirSync(root).filter(f => /\.css$/.test(f)).concat("origin.html")){ const css = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) if (/overflow(-y)?:\s*(hidden )?(auto|scroll)/.test(m[2]) && /(^|[;\s])border-radius:/.test(m[2])) check(f + ": " + m[1].trim() + " sets --scroll-in", /--scroll-in/.test(m[2])); }
console.log(`check-v24280: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
