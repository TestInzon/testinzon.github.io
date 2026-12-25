// check-v23680: every race track plays its own version of Race Day (the owner, 25 Dec 2026: "Yes each different race day").
// The same tune and the same length on every map, by other players; the circuit is its home and keeps the original.
// Only the map that is raced is fetched, a tune picked in Settings wins, and a map's loops leave memory when another is raced.
//   node tests/check-v23680.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), M = read("music.js"), sfx = read("sfx.js"), fv = read("fast-victorious.html"), track = read("race-track.js"), tool = read("tools/race-day-maps.py");

// A page with nothing but music.js; what it plays, fetches, opens and puts away is written down
function page(ls){
  const beds = [], got = [], opened = [], away = [], w = { localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem(k, v){ ls[k] = String(v); } }, sessionStorage: { getItem: () => null, removeItem(){} }, navigator: {}, console, Date,
    document: { hidden: false, documentElement: { getAttribute: () => "en" }, addEventListener(){} }, setInterval: () => 1, clearInterval(){}, Audio: function(){ return { paused: true, addEventListener(){}, play(){}, pause(){} }; },
    TPSfx: { bed: (n, v, s, how) => beds.push({ n, v, s, how }), wake(){}, preloadClips: a => got.push(...a), open: a => opened.push(...a), letGo: a => away.push(...a) } };
  w.window = w; vm.runInNewContext(M, w); return { T: w.TPMusic, got, opened, away, last: () => beds[beds.length - 1], play: (map, scene, of) => { w.TPMusic.now({ of: of || "showdown", scene, map }); return beds[beds.length - 1]; } };
}
const ids = JSON.parse(/var LIST = (\[[^\]]+\])/.exec(track)[1]), own = page({}).T.byId("own-race");

// 1. Every track of the game has its version, and no version is left over
check("the page's tracks were found", ids.length >= 7 && ids.includes("circuit"), ids);
check("every track but the circuit has a version of its own", ids.filter(i => i !== "circuit").sort().join() === own.maps.slice().sort().join(), [ids, own.maps]);
const f = n => path.join(root, "assets/sfx", n + ".mp3"), sum = n => crypto.createHash("md5").update(fs.readFileSync(f(n))).digest("hex"), all = [];
for (const m of own.maps) for (const [s, base] of [["play", "fv2-race"], ["last", "fv2-last"]]){
  const n = base + "-" + m, there = fs.existsSync(f(n)); check(n + ": the file is there, as long to the byte as the original", there && fs.statSync(f(n)).size === fs.statSync(f(base)).size); if (there) all.push(sum(n));
  const a = page({}).play("circuit", s), b = page({}).play(m, s);
  check(n + ": plays on its map, as long and as loud as the original", b.n === n && a.n === base && b.s === a.s && b.v === a.v, [a, b]);
  check(n + ": tools/race-day-maps.py can make it again", tool.includes('fv2-%s-' + m) || tool.includes(n) || new RegExp("\\b" + m + "\\b").test(tool.slice(tool.indexOf("PARTS"))));
}
check("no two of them are the same file", new Set(all.concat(sum("fv2-race"), sum("fv2-last"))).size === all.length + 2);
check("no file of a track that isn't there", fs.readdirSync(path.join(root, "assets/sfx")).filter(x => /^fv2-(race|last)-/.test(x)).every(x => own.maps.includes(x.replace(/^fv2-\w+-|\.mp3$/g, ""))));

// 2. When it plays
{ const p = page({}); check("before the race every map has the same lobby tune", p.play("beach", "calm").n === "fv2-pit");
  check("a map we don't know, or none: the original", p.play("moon", "play").n === "fv2-race" && p.play(undefined, "last").n === "fv2-last");
  p.play("city", "play"); check("the last stretch still comes in on a bar", p.play("city", "last").n === "fv2-last-city" && p.last().how.bar === 1.6);
  p.T.sample(p.T.byId("own-race")); check("the sample in Settings is the original", p.last().n === "fv2-race"); }
{ const p = page({ tp_acct_musicFor: '{"showdown":"bitquest"}' }); p.play("beach", "play"); p.T.ready("showdown", "play", "beach"); check("a tune picked in Settings wins on every map, and no version is fetched", p.last().n === "" && !p.got.length, [p.last(), p.got]); }
{ const p = page({ tp_acct_musicFor: '{"showdown":"own-stamp"}' }); check("another game's tune picked for the race stays itself", p.play("beach", "play").n === "st2-play"); }
{ const p = page({ tp_acct_musicFor: '{"stamp":"own-race"}' }); check("Race Day picked for another game is the original", p.play(undefined, "play", "stamp").n === "fv2-race"); }

// 3. Only the raced one is fetched, before the count; the ones raced before are put away
{ const p = page({}); p.T.ready("showdown", "play", "beach"); p.T.ready("showdown", "last", "beach"); check("one track's two files and no others", p.got.join() === "fv2-race-beach,fv2-last-beach", p.got);
  check("they are open, ready for the beat of GO!", p.opened.join() === p.got.join()); check("every other version may leave memory, the raced one stays", !p.away.some(n => /-beach$/.test(n)) && ["fv2-race", "fv2-last", "fv2-race-city", "fv2-last-mountain"].every(n => p.away.includes(n)), p.away);
  const q = page({}); q.T.ready("showdown", "play", "circuit"); check("on the circuit the original stays", !q.away.includes("fv2-race") && q.away.includes("fv2-race-beach")); }
check("the page says which map", /return \{ of: "showdown", scene: scene, map: RaceTrack\.now\(\)\.id,/.test(fv) && /TPMusic\.ready\("showdown", w\.scene === "calm" \? "play" : "last", w\.map\)/.test(fv));
check("ahead.js fetches both parts once the track is settled", /\["play", "last"\]\.forEach\(function\(s\)\{ TPMusic\.ready\(of, s, track\); \}\)/.test(read("ahead.js")));
check("what was put away isn't opened again by any tap", /if \(!voiceBuf\[k\] && !shut\[k\]\) voiceDecode\(k\)/.test(sfx) && /delete voiceBuf\[k\]; shut\[k\] = 1;/.test(sfx) && /voiceBusy\[key\] = true; delete shut\[key\];/.test(sfx));
console.log(`check-v23680: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
