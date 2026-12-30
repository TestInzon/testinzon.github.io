// check-v2-world-voice.js · the recorded voices of 13 Overworld (world-voice.js): every line has its recording in both languages, one voice at a time,
// never the same line twice, and whoever hears nothing gets the same words. Run: node tests/check-v2-world-voice.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), J = read("world-voice.js");
let ok = 0; const bad = []; const check = (n, v, x) => { if (v) ok++; else { bad.push(n); console.log("FAIL " + n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 400))); } };
/* a page made of paper: a clock, a speaker, the switch */
function page(lang, o) {
  o = o || {}; let t = 1000, jobs = []; const w = { said: [], asked: [], cut: [], busy: 0, voices: true, touched: true };
  const S = { voices: () => w.voices, talking: () => w.busy > t || w.on > t, preloadClips: L => w.asked.push(...L), stopClip: n => { w.cut.push(n); w.on = 0; }, clip: n => { if (!w.voices || !w.touched) return false; w.said.push(n); w.on = t + 900; return true; } };
  const win = { TPSfx: S, performance: { now: () => t } };
  new Function("window", "document", "TPSfx", "performance", "setTimeout", J)(win, { documentElement: { getAttribute: () => lang } }, S, win.performance, (f, ms) => jobs.push([t + ms, f]));
  w.T = win.TPWorldVoice; w.go = ms => { const end = t + ms; for (;;) { jobs.sort((a, b) => a[0] - b[0]); if (!jobs.length || jobs[0][0] > end) break; const j = jobs.shift(); t = j[0]; j[1](); } t = end; }; w.hold = ms => { w.busy = t + ms; }; return w;
}
const T = page("en").T, who = Object.keys(T.LINES);

/* the recordings */
const size = n => { const f = path.join(root, "assets/sfx", n + ".mp3"); return fs.existsSync(f) ? fs.statSync(f).size : 0; }, all = []; for (const l of ["en", "ko"]) for (const w of who) { const p = page(l); p.T.ready(w); all.push(...p.asked); check(l + " " + w + ": a recording for every line", p.asked.length === T.LINES[w].length && p.asked.every(n => size(n) > 3000), p.asked); }
const B = ["plumb", "coachb"].flatMap(w => ["en", "ko"].flatMap(l => [1, 2].map(i => `vo-${l}-${w}-${i}`))); check("the second voice of Nana Plum and Coach Hup is kept, a swap is one letter", B.every(n => size(n) > 3000) && /var PICK = \{ plum: "b?", coach: "b?" \};/.test(J));
check("small files, none over 45 KB", all.every(n => size(n) < 45000)); { const spare = fs.readdirSync(path.join(root, "assets/sfx")).filter(f => /^vo-/.test(f)).map(f => f.slice(0, -4)).filter(n => !all.includes(n) && !B.includes(n)); check("no recording that nobody plays", !spare.length, spare); }
for (const w of who) T.LINES[w].forEach((x, i) => check(`${w} ${i + 1}: English and Korean, and how long`, x[0] && /[가-힣]/.test(x[1]) && !/[가-힣]/.test(x[0]) && x[2] > 400 && x[3] > 400 && x[2] < 4500 && x[3] < 4500, x));
check("no names in what is said", who.every(w => T.LINES[w].every(x => !/Plum|Nilo|Gus|Bibi|Dottie|Bean|Zuzu|Barley|Rusty|Bondi|\{/.test(x[0])))); check("the owner's own words when the doors open", T.words("hall", "all")[0] === "13 pages! Well done!" && /^13장/.test(T.words("hall", "all")[1]));

/* how it speaks */
{ const p = page("en"), r = []; for (let i = 0; i < 12; i++) { r.push(p.T.say("bean").words[0]); p.go(21000); } check("never the same hello twice in a row", r.every((x, i) => !i || x !== r[i - 1]), r); }
{ const p = page("ko"); p.T.say("gus"); check("Korean gets the Korean recording", /^vo-ko-gus-[12]$/.test(p.said[0]), p.said); p.go(5000); check("asked again at once, the same one says no second hello", p.T.say("gus") === null && p.said.length === 1); }
{ const p = page("en"); p.hold(700); const r = p.T.say("nilo"); check("a hello keeps quiet while somebody speaks, its words are there all the same", r && !r.heard && r.words[0] && !p.said.length); p.go(3000); check("and doesn't come late", !p.said.length); }
{ const p = page("en"); p.hold(700); p.T.say("race", "boost"); p.go(1500); check("a moment of the race waits a little for the announcer", p.said.join() === "vo-en-race-2", p.said); p.go(5000); p.hold(4000); p.T.say("race", "lastlap"); p.go(6000); check("but never comes late", p.said.length === 1, p.said); }
{ const p = page("en"); p.T.say("rusty"); p.go(200); p.T.say("hall", "all"); p.go(50); check("a great moment cuts a hello short, one voice at a time", p.cut.length === 1 && p.said[1] === "vo-en-hall-2", [p.cut, p.said]); }
{ const p = page("en"); p.hold(800); p.T.say("race", "lastlap"); p.go(100); p.T.say("race", "sealed"); p.go(2000); check("of two that wait only the newest is said", p.said.join() === "vo-en-race-3", p.said); }
{ const p = page("en"); p.voices = false; p.T.ready("plum"); const r = p.T.say("plum"); check("voices off: nothing is fetched or heard, the words stay", !p.asked.length && !p.said.length && r.words[0] && r.heard === false && r.ms > 0); }
{ const p = page("en"); p.touched = false; check("before the first touch: only the words", p.T.say("race", "sealed").heard === false); check("a name nobody knows is no fault", p.T.say("nobody") === null && p.T.say("race", "x") === null && p.T.words("x", 1) === null); }
{ const w = {}; new Function("window", "document", J)(w, { documentElement: { getAttribute: () => "en" } }); check("without a speaker on the page nothing breaks", w.TPWorldVoice.say("plum").heard === false && w.TPWorldVoice.ready("plum") === undefined); }

/* who uses it */
const coach = read("coach.js"), jobs = read("jobs.js"), guide = read("guide.js"), race = read("circuit-race.js"), sq = read("square.html"), S = f => read(f).replace(/\s+/g, " ");
check("the village has it before the people come", /<script src="world-voice\.js\?v=/.test(sq)); check("the coach: what he says stands first in his bubble", /TPWorldVoice\.say\("coach"\)/.test(coach) && /l\(w\.words\) \+ " "/.test(coach));
{ const first = /first: \["([^"]*)", "([^"]*)"\]/.exec(jobs), x = T.LINES.postie[0]; check("the postie: the welcome begins with the word that is heard", /TPWorldVoice\.say\("postie", 1\)/.test(jobs) && first[1].indexOf(x[0].slice(0, 5)) === 0 && first[2].indexOf(x[1].slice(0, 5)) === 0, [first && first[1], x]); }
{ const hey = /hey: \["([^"]*)", "([^"]*)"\]/.exec(guide), x = T.words("quokka", "hello"); check("the verse guide says what stands over its head", hey[1] === x[0] && hey[2] === x[1]); }
check("the race: the last lap, a boost, sealed", ["lastlap", "boost", "sealed"].every(k => race.includes(`voice("${k}")`)) && /if \(w === "start" \|\| w === "big"\) voice\("boost"\)/.test(race)); check("its recordings come while one lines up, not in the race", /TPWorldVoice\.ready\("race"\)/.test(read("count-in.js")));
check("Impostor knows nothing of it", !/world-voice|TPWorldVoice|vo-(en|ko)/.test(read("impostor.html") + read("impostor-narrator.js")));
check("Settings has the switch, in both languages", /id="setVoiceEnabled"/.test(read("settings.html")) && /"set\.voiceOnOff": +\{ en: "[^"]+", ko: "[^"]*[가-힣]/.test(read("app-common.js")) && /"set\.voiceOnOffSub": +\{ en: "[^"]+", ko: "[^"]*[가-힣]/.test(read("app-common.js")));
console.log((bad.length ? "FAILED " : "OK ") + ok + " passed, " + bad.length + " failed"); process.exit(bad.length ? 1 : 0);
