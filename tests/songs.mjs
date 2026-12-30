// tests/songs.mjs: the way through the open places of 13 Overworld, by ear and by eye (world-songs.js, arrive.js, music.js). node tests/songs.mjs [ko]
// Which song plays where, what pops up the first time and later, what is collected and kept, night, a pick, back to default. Real time, about a minute.
import { village } from "./village-kit.mjs";
const lang = process.argv[2] || "en", K = await village({}); if (!K){ console.log("songs: no browser here"); process.exit(0); }
/* What is fetched, and when: a song weighs 0.4 to 0.7 MB, so it comes when its place is reached (or somebody picks it), never before one can walk, and once. */
const got = [], watch = async p => { await p.evaluateOnNewDocument(() => { const add = DOMTokenList.prototype.add; DOMTokenList.prototype.add = function(){ add.apply(this, arguments); if (!window.__walks && arguments[0] === "open" && this.contains("sq")){ window.__walks = 1; fetch("/__walks").catch(() => {}); } }; }); p.on("request", q => { const m = /\/(__walks|ow-[a-z]+(-n)?)(\.mp3)?(\?|$)/.exec(q.url()); if (m) got.push(m[1]); }); };
const p = await K.open([390, 844, 0], lang, { gfx: "low", watch }), bad = [];
const R = await p.evaluate(async () => {
  const Z = n => new Promise(r => setTimeout(r, n)), out = [], S = TPSquare; await V.outside(); await V.more();
  const pref = () => (rrgPrefGet("worldSongsMet", null) || []).join(","), acct = () => { const u = Object.values(__tree.users)[0]; return Object.values((u.prefs || {}).worldSongsMet || {}).join(","); };
  const go = (x, z) => { const m = V.G.me; m.x = x; m.z = z; m.way = TPWay.stands(x, z, 0, RRG.serverNow()); };
  const seen = async (ms, want) => { const t = performance.now(), r = { pop: "", song: "", popAt: 0, songAt: 0 }; while (performance.now() - t < ms){ const e = document.querySelector(".ar"); if (e && !r.pop){ r.pop = e.classList.contains("big") ? "big" : "small"; r.word = e.querySelector(".ar-band b").textContent; r.tune = (e.querySelector(".ar-song b") || {}).textContent; r.popAt = Math.round(performance.now() - t); r.stops = getComputedStyle(e).pointerEvents; r.stamp = !!e.querySelector(".ar-stamp"); } if (TPSfx.bedName() === want && !r.songAt) r.songAt = Math.round(performance.now() - t); await Z(60); } r.song = TPSfx.bedName(); r.kept = pref(); r.acct = acct(); return r; };
  const at = { harvest: [-176, 290], circuit: [180, 250], lake: [-205, -88], mountain: [-117, -250], title: [0, 8] };
  out.push(["start", await seen(9000, "ow-village")]);
  for (const k of ["harvest", "circuit", "lake", "mountain", "title"]){ go(...at[k]); out.push([k, await seen(9000, "ow-" + (k === "title" ? "village" : k))]); }
  go(...at.lake); await Z(300); go(...at.title); out.push(["hop over a border and back", await seen(5000)]);
  TPDay.hold(0); out.push(["night", await seen(4500, "ow-village-n")]); TPDay.hold(1); out.push(["day", await seen(3500, "ow-village")]);
  S.X.open("songs"); await Z(900); const high = document.querySelector(".ws-card").getBoundingClientRect().height; if (high < 320) out.push(["the conch's window", { pop: "only " + Math.round(high) + " px high" }]); const lake = document.querySelector('[data-id="ow-lake"]'); if (!lake) return out; lake.click(); out.push(["picked the lake's", await seen(3500, "ow-lake")]); S.X.shut(); go(...at.harvest); out.push(["on to Harvest with it", await seen(5000, "ow-lake")]);
  S.X.open("songs"); await Z(300); document.querySelector('[data-so="own"]').click(); out.push(["back to default", await seen(3500, "ow-harvest")]); S.X.shut(); return out;
});
for (const [k, r] of R) console.log(k.padEnd(28), JSON.stringify(r));
const by = Object.fromEntries(R), must = (ok, what) => { if (!ok) bad.push(what); }, song = { start: "ow-village", harvest: "ow-harvest", circuit: "ow-circuit", lake: "ow-lake", mountain: "ow-mountain", title: "ow-village", night: "ow-village-n", day: "ow-village", "picked the lake's": "ow-lake", "on to Harvest with it": "ow-lake", "back to default": "ow-harvest" };
for (const k in song) must(by[k] && by[k].song === song[k], k + " plays " + (by[k] || {}).song + ", not " + song[k]);
must(by.start.kept === "village", "Village Square's song isn't there from the start"); for (const k of ["harvest", "circuit", "lake", "mountain"]) must(by[k].pop === "big" && by[k].stamp && by[k].tune && by[k].stops === "none", "the first visit isn't shown: " + k);
must(by.title.pop === "" , "Village Square again within " + 90 + " s is shown once more"); must(by["hop over a border and back"].pop === "", "a hop over a border and back shows something");
must(["village", "harvest", "circuit", "lake", "mountain"].every(x => by.mountain.kept.split(",").includes(x) && by.mountain.acct.split(",").includes(x)), "not all five are kept with the account");
must(!by["the conch's window"], "the Musical Conch opens folded up: " + JSON.stringify(by["the conch's window"]));
console.log("fetched, in order:", got.join(" ")); const songs = got.filter(x => x !== "__walks");
must(got.indexOf("__walks") >= 0 && got[0] === "__walks", "a song is fetched before one can walk: " + got.join(" ")); must(songs.join() === "ow-village,ow-harvest,ow-circuit,ow-lake,ow-mountain,ow-village-n", "songs are fetched early, twice or for nothing: " + songs.join(" "));
if (p.errs.length) bad.push("the page: " + p.errs.join(" | "));
await K.end(); if (bad.length){ console.log("✗ songs:\n  " + bad.join("\n  ")); process.exit(1); } console.log("✓ songs: every open place plays its own, is shown and collected once, night, pick and default hold"); process.exit(0);
