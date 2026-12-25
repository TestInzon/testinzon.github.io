// check-v22610: the sound of each race map (race-places.js; the owner, 25 Dec 2026: "in the maps it must be immersive",
// "in the Mountain maybe no animals"). Names, files and moments, without a loudspeaker.
//   node tests/check-v22610.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), page = read("fast-victorious.html"), tool = read("tools/race-places.py"), sfxDir = path.join(root, "assets/sfx");

const said = [], fetched = [], w = { TPSfx: { amb: (...a) => said.push(a), preloadClips: l => fetched.push(...l) } }; w.window = w; vm.runInNewContext(read("race-places.js"), w);
const RP = w.RacePlaces, last = () => said[said.length - 1], SEC = +/var SEC = (\d+)/.exec(read("race-places.js"))[1];

// 1. One file per map, small, nothing left over, and each map that can be raced has one
check("seven maps", RP.ids.length === 7, RP.ids);
for (const id of RP.ids){ const f = path.join(sfxDir, "rp-" + id + ".mp3"), kb = fs.existsSync(f) ? fs.statSync(f).size / 1024 : 0; check(id + ": a file of its own, under 250 KB", kb > 50 && kb < 250, kb); check(id + ": drawn by the tool", new RegExp("^def " + id + "\\(\\):", "m").test(tool));
  // 56 kbit a second: the length on disk says whether the loop still ends where the player ends it (.2 s before, .4 s after)
  check(id + ": as long as the player loops it", Math.abs(kb * 1024 * 8 / 56000 - (SEC + .6)) < .4, kb * 1024 * 8 / 56000); }
check("no sound of a map that isn't there", fs.readdirSync(sfxDir).filter(f => /^rp-/.test(f)).every(f => RP.has(f.slice(3, -4))));
const tracks = path.join(root, "race-tracks"); if (fs.existsSync(tracks)) for (const f of fs.readdirSync(tracks).filter(f => /^[a-z]+\.js$/.test(f))) check("race-tracks/" + f + " has a sound: draw one in tools/race-places.py, name it in race-places.js (or list a helper file here)", RP.has(f.slice(0, -3)));

for (const id of JSON.parse(/var LIST = (\[[^\]]+\])/.exec(read("race-track.js"))[1])) check("the track " + id + " can be picked, so it has a sound", RP.has(id));

// 2. What plays when
RP.now({ map: "beach", part: "race" }); const race = last(); check("the map in use plays", race[0] === "rp-beach" && race[2] === SEC, race);
RP.now({ map: "beach", part: "last" }); check("calmer in the last stretch", last()[1] < race[1]); RP.now({ map: "beach", part: "film" }); check("quieter still under the finish", last()[1] < race[1] / 2 + .01);
for (const m of [undefined, null, "", "moon", "constructor"]){ RP.now({ map: m, part: "race" }); check("no map, or one without a sound: the circuit's, as the picture does", last()[0] === "rp-circuit", m); }
RP.now(null); check("silence when there is no race", !last()[0]); RP.now({ map: "beach", part: "lobby" }); check("an unknown moment is silence", !last()[0]);
for (const id of RP.ids){ RP.now({ map: id, part: "race" }); check(id + ": well under the music", last()[1] > .2 && last()[1] < .5, last()); }
RP.ready("city"); check("fetched ahead: only the one map", fetched.join() === "rp-city", fetched); check("nothing fetches them all", !/RacePlaces\.ids/.test(page));

// 3. The page: the map is the room's, and the music's own switch and pick have no say in it
const i = page.indexOf("function racePlace(){"), fn = page.slice(i, page.indexOf("\n}", i)); check("the page asks race-track.js which place it is", i > 0 && /map = RaceTrack\.now\(\)\.id/.test(fn)); check("no word of the music switch or pick", !/musicPref|TPMusic|musicFor/.test(fn)); check("the 3, 2, 1 has the place's sound alone too (v2.370.0)", /if \(stage === "countdown"\) return \{ map: map, part: "count" \}/.test(fn)); check("alone without a race on the page: silence", /track \|\| \(room && mpPlayerEntries\(room\)\.length > 1\)/.test(fn)); check("called whenever the music is looked at", /RacePlaces\.now\(on && racePlace\(\) \|\| /.test(page) && page.indexOf('src="race-places.js') < page.indexOf("function musicApply"));

// 4. The Mountain has no animal, by the owner's word: nothing in it that draws a call, a voice or a cheer
const j = tool.indexOf("def mountain():"), mt = tool.slice(j, tool.indexOf("@place", j)); check("the Mountain has no animal and nobody calling", j > 0 && !/chirp\(|voices\(|cheer\(/.test(mt)); check("nor does its note say so by mistake", /rp-mountain[\s\S]{0,140}No animal/.test(tool));
console.log(`check-v22610: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
