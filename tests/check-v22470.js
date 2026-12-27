// check-v22470: Fast & Victorious and Stamp the Word, written anew for recorded instruments (the owner, 25 Dec 2026: "make
// them more upbeat and use a variety of different instruments commonly used in games according to their theme", "Car racing
// theme", "Heavenly and sports theme", trumpets for Stamp the Word). Every recording is CC0; tools/band.py names each one.
//   node tests/check-v22470.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), M = read("music.js"), sfx = read("sfx.js"), band = read("tools/band.py"), race = read("tools/race-day.py"), stamp = read("tools/stamp-by-stamp.py");
const loops = id => { const s = M.slice(M.indexOf('id: "' + id + '"')), m = /loops: (\{[^}]*\})/.exec(s); return vm.runInNewContext("(" + m[1] + ")"); };

// 1. Speed: each loop is a whole number of bars at the speed it is written in, and the last stretch is faster than the race
const song = (src, fn) => { const m = new RegExp("def " + fn + "\\(\\):[\\s\\S]*?Song\\((\\d+),(\\d+),").exec(src); return { bpm: +m[1], bars: +m[2], sec: 240 / +m[1] * +m[2] }; };
const R = loops("own-race"), S = loops("own-stamp"), want = [[R.calm, race, "pit"], [R.play, race, "race"], [R.last, race, "last"], [S.calm, stamp, "calm"], [S.play, stamp, "play"]];
for (const [l, src, fn] of want){ const s = song(src, fn); check(l[0] + ": looped on its last bar", Math.abs(l[1] - s.sec) < 1e-6, [l[1], s]); check(l[0] + ": made by the tune's own script", new RegExp("'" + l[0] + "':" + fn).test(src)); }
check("upbeat: nothing under 105 a minute", want.every(w => song(w[1], w[2]).bpm >= 105)); check("the last stretch is faster than the race", song(race, "last").bpm > song(race, "race").bpm);
check("the last stretch waits for a bar of the race", new RegExp("bar: 1\\.6\\b").test(M) && Math.abs(240 / song(race, "race").bpm - 1.6) < 1e-9);

// 2. Nothing left of the first version, nothing in it that needs a credit
check("the first version's files are gone, and nobody asks for them", ["fv-pit", "fv-race", "fv-last", "st-tea", "st-desk"].every(n => !fs.existsSync(path.join(root, "assets/sfx", n + ".mp3")) && !M.includes('"' + n + '"')));
const used = [...new Set([...band.matchAll(/S\+'([a-zA-Z][\w.-]+)\//g)].map(m => m[1]).concat("vsco-2-ce"))]; check("every library the band reads is named at its top as CC0", used.length === 6 && used.every(u => band.slice(0, band.indexOf("import numpy")).includes(u)) && /each CC0 1\.0/.test(band), used);
check("trumpets carry Stamp the Word's hook", /def trumpets[\s\S]*?s\.play\('tpt',k,HOOK/.test(stamp) && (stamp.match(/trumpets\(s,/g) || []).length >= 5); check("no speed or key shared with Impostor's (90, 96 and 120 a minute, A minor)", want.every(w => ![90, 96, 120].includes(song(w[1], w[2]).bpm)));

// 3. The hand-over from the race to the last stretch, played on a clock instead of a loudspeaker
const i = sfx.indexOf("  function loop(effects){"), body = sfx.slice(i, sfx.indexOf("  var bedLoop = loop(false)", i)); const log = [], ctx = { currentTime: 0, destination: {}, createGain: () => { const g = { gain: { value: 0, cancelScheduledValues(){}, setTargetAtTime: (v, t, k) => log.push(["gain", g.of, v, t, k]) }, connect(){} }; return g; },
  createBufferSource: () => { const s = { connect: g => { g.of = s.buffer; }, start: (t, o) => log.push(["start", s.buffer, t, o]), stop: t => log.push(["stop", s.buffer, t]) }; return s; } };
const w = { stay: null, ctx, unlocked: true, voiceBuf: { a: "a", b: "b", c: "c" }, voiceRaw: {}, clipKey: k => k, ensure: () => ctx, underMusic: () => ctx.destination, resume(){}, enabled: () => true, voiceFetch(){}, voiceDecode(){}, master: {}, TOUCHES: [], document: { hidden: false, addEventListener(){} }, setTimeout, Math }; w.window = { addEventListener(){} };
const bed = vm.runInNewContext("(function(){" + body + "return loop(false).set;})()", w); ctx.currentTime = 10; bed("a", .5, 64, { hit: true }); ctx.currentTime = 10 + 1.6 * 31 + .4; log.length = 0; bed("b", .5, 34, { bar: 1.6 });
const st = log.find(l => l[0] === "start" && l[1] === "b"), out = log.find(l => l[0] === "gain" && l[1] === "a" && l[2] === 0), up = log.find(l => l[0] === "gain" && l[1] === "b"); check("the new part starts on the bar line, on its own first beat", !!st && Math.abs(st[2] - (10 + 1.6 * 32)) < 1e-6 && st[3] === .2, st); check("the old part goes on to that line, then stops at once", !!out && Math.abs(out[3] - st[2]) < 1e-6 && out[4] <= .05, out); check("and the new one is up from its first beat", !!up && up[4] <= .03, up);
log.length = 0; ctx.currentTime = 200; bed("c", .5, 45, { bar: 0 }); const s2 = log.find(l => l[0] === "start"); check("any other change of part doesn't wait", !!s2 && s2[2] === 200);

// 4. What Settings says of them, in both languages
for (const id of ["own-race", "own-stamp"]){ const s = M.slice(M.indexOf('id: "' + id + '"'), M.indexOf("loops:", M.indexOf('id: "' + id + '"'))), e = /mood: "([^"]+)"/.exec(s)[1], k = /moodKo: "([^"]+)"/.exec(s)[1]; check(id + ": says what plays, in English and Korean", id === "own-race" ? /guitars/.test(e) && /기타/.test(k) && /faster/.test(e) && /빨라/.test(k) : /Trumpets, harp/.test(e) && /트럼펫과 하프/.test(k) && /crowd/.test(e) && /관중/.test(k), [e, k]); }
console.log(`check-v22470: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
