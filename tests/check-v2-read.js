// check-v2-read: whoever plays Impostor for the first time can read every scene, in English and Korean, before its words are gone.
// The owner, 26 December 2026: "“points stolen back” scene can remain for a tad longer so people can register what just happened".
// Every scene is run for real on a made-up clock (check-v21000's), and somebody reads along: half a second to look at a new
// line, then 16 signs a second in English, 10 in Korean (a space or a full stop counts half), one line after the other. It fails if
//   a line is replaced or taken away before it was read, in the default mode or the fast one, with or without the 3D film,
//     with short names and long ones (20 letters, the most there can be)
//   two devices in a room move on at different times: another language, or less movement switched on
//   a scene lasts longer than the room waits for it (ImpCine.dayEnds, dawns), so somebody would lose time to write or to choose
//   an ending doesn't say which side won, or speaks of points: Impostor is won together (29 minutes past one, the same day)
//   node tests/check-v2-read.js   SHOW=1 lists every line with its time.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = process.env.TP_ROOT || path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"); let pass = 0; const bad = []; const check = (n, ok, x) => { if (ok) pass++; else bad.push("FAIL  " + n + (x ? ": " + x : "")); };
const film = fs.readFileSync(path.join(__dirname, "check-v21000.js"), "utf8"), stage = new Function("read", "vm", film.slice(film.indexOf("const code = read("), film.indexOf("const P = {")) + "\nreturn stage;")(read, vm);
const rounds = read("impostor-rounds.js");
const need = (lang, s) => 1000 * (lang === "ko" ? (s.length - (s.match(/[\s.,!?…'"]/g) || []).length / 2) / 10 : s.length / 16);
const app = read("app-common.js"), word = (k, lang) => (new RegExp('"' + k.replace(/\./g, "\\.") + '": *\\{ en: "([^"]*)", ko: "([^"]*)"').exec(app) || [])[lang === "ko" ? 2 : 1];
const NAMES = { short: ["Mia", "Ben", "Ruth", "Noah", "Joel", "Anna", "Eli"], long: ["Bartholomew the 1st A", "Bartholomew the 2nd B", "Bartholomew the 3rd C", "Bartholomew the 4th D", "Bartholomew the 5th E", "Bartholomew the 6th F", "Bartholomew the 7th G"].map(n => n.slice(0, 20)) };
function play(lang, o, from, to){
  const P = {}; ["me", "a", "b", "c", "d", "e", "f"].forEach((p, i) => { P[p] = { name: NAMES[o.names][i], isBot: p !== "me" }; });
  const s = stage(lang, { still: o.still }), room = imp => ({ status: "playing", round: 1, players: P, imp: Object.assign({ categoryId: "c", cinematic: !o.fast, count: 2, days: 4, day: 1 }, imp) }); s.ctx.impByWhom = (i, a) => a; s.ctx.requestAnimationFrame = () => 1;
  if (o.film) s.ctx.window.Imp3D = { live: () => true, opens: () => null };
  s.draw(room(from)); s.log.length = 0; const t0 = s.clock; s.draw(room(to)); s.run(60000);
  // what stood where, and for how long
  const on = {}, lines = []; let end = t0; const put = (at, slot, text) => { text = String(text).replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").trim(); if (on[slot] && on[slot].text !== text){ on[slot].to = at; delete on[slot]; } if (text && !on[slot]) lines.push(on[slot] = { slot, text, at, to: null }); };
  let at = t0; for (const l of s.log){ at = l.at === undefined ? at : l.at; const c = String(l.cls).replace(/^\./, ""); if (/^cine-scene/.test(c)){ for (const k in on){ on[k].to = at; delete on[k]; } if (l.html === "") end = at; else for (const m of l.html.matchAll(/<p class="(cine-(?:line|sub|word))[^"]*">([\s\S]*?)<\/p>/g)) put(at, m[1], m[2]); } else if (/^cine-(line|sub|word)$/.test(c)) put(at, c, l.text !== undefined ? l.text : l.html); else if (c === "cine-guess") put(at, c, l.html || ""); }
  const below = new Set(["imp.voteH", "imp.voteH2"].map(k => word(k, lang)));   // the board under the title goes on saying it
  let eye = 0; for (const l of lines){ if (below.has(l.text)) continue; eye = Math.max(eye, l.at + 500) + need(lang, l.text); l.done = eye; l.short = l.to === null ? 0 : Math.max(0, Math.round(eye - l.to)); }
  const R2 = room(to); return { lines, took: end - t0, moments: s.moments, wait: () => { s.ctx.impState.room = room(from); return to.last ? s.cine.dayEnds(R2) : s.cine.dawns(room(from), to.silenced); } };
}
const V = { me: "a", a: "b", b: "a", c: "a", d: "a", e: "a", f: "b" }, last = (role, tied) => ({ day: 1, votes: V, accusedId: role ? "a" : null, role, tied: tied || null }), R = x => Object.assign({ word: "Immanuel", impostorIds: ["a", "b"], impostorId: "a", accusedId: "a", caught: true, stealSuccess: false, stealPicks: ["Repentance"], points: {} }, x);
const SCENES = { // name: [the room before, the room after, what the room waits (a day that goes on)]
  "a civilian is sent away, night": [{ phase: "vote" }, { phase: "night", day: 2, last: last("innocent"), out: { a: { day: 1, role: "innocent" } } }, "night"], "an impostor is sent away, night": [{ phase: "vote" }, { phase: "night", day: 2, last: last("impostor"), out: { a: { day: 1, role: "impostor" } } }, "night"],
  "a tie, night": [{ phase: "vote" }, { phase: "night", day: 2, last: last("innocent", ["a", "b"]), out: { a: { day: 1, role: "innocent" } } }, "tie"], "nobody is sent away": [{ phase: "vote" }, { phase: "night", day: 2, last: Object.assign(last(null), { votes: {} }) }, "none"], "sent away, no night": [{ phase: "vote" }, { phase: "clues", day: 2, last: last("innocent"), out: { a: { day: 1, role: "innocent" } } }, "day"],
  "somebody is silenced": [{ phase: "night" }, { phase: "clues", silenced: "a" }, "dawn"], "a quiet morning": [{ phase: "night" }, { phase: "clues" }, "dawn"], "debate": [{ phase: "reveal" }, { phase: "debate" }], "vote": [{ phase: "debate" }, { phase: "vote" }],
  "the last impostor is found": [{ phase: "vote", votes: V }, { phase: "steal", votes: V, result: { accusedId: "a", impostorId: "a" } }], "a right guess": [{ phase: "steal" }, { phase: "results", result: R({ stealSuccess: true, stealPicks: ["Immanuel"] }) }, "", "wolf"], "a wrong guess": [{ phase: "steal" }, { phase: "results", result: R() }, "", "town"], "no guess": [{ phase: "steal" }, { phase: "results", result: R({ stealPicks: [] }) }, "", "town"],
  "the impostors win": [{ phase: "vote", votes: V }, { phase: "results", votes: V, out: { c: { day: 1, role: "innocent" } }, result: R({ caught: false, accusedId: "c", reason: "equal" }) }, "", "wolf"], "one impostor, never found": [{ phase: "vote", votes: V, count: 1, days: 1 }, { phase: "results", count: 1, days: 1, votes: V, result: R({ caught: false, accusedId: "b", impostorId: "a", impostorIds: ["a"] }) }, "", "wolf"] };
for (const name in SCENES) for (const fast of [false, true]) for (const names of ["short", "long"]) for (const has of [false, true]){
  const [from, to, wait, wins] = SCENES[name]; if (fast && /night|dawn|none|tie/.test(wait || "")) continue; const o = { fast, names, film: has }, w = name + (fast ? ", Fast" : "") + (has ? ", 3D" : "") + ", " + names + " names", en = play("en", o, from, to), ko = play("ko", o, from, to);
  if (process.env.SHOW && names === "short") for (const [l, r] of [["en", en], ["ko", ko]]) if (l === "en" || process.env.SHOW > 1){ console.log("\n" + w + ", " + l + ": " + (r.took / 1000).toFixed(1) + " s"); r.lines.forEach(x => console.log("   " + ((x.at - 1000) / 1000).toFixed(1).padStart(5) + " " + (x.to === null ? "stays" : ((x.to - x.at) / 1000).toFixed(1) + " s") + (x.short ? "  TOO SHORT by " + x.short + " ms" : "") + "  " + x.text)); }
  for (const [l, r] of [["en", en], ["ko", ko]]){ const s = r.lines.filter(x => x.short > 60); check(w + ", " + l + ": every line can be read", r.lines.length > 0 && !s.length, s.map(x => x.text + " " + x.short + " ms").join("; ")); }
  check(w + ": both languages move on together", en.took === ko.took, en.took + " and " + ko.took); if (!has){ const calm = play("en", Object.assign({ still: true }, o), from, to); check(w + ": and with less movement", Math.abs(calm.took - en.took) <= 260 * 5, calm.took + " and " + en.took); }
  if (wait){ const room = en.wait(); check(w + ": the room waits for it, and not much longer", en.took <= room && room - en.took < 2600, en.took + " ms, the room waits " + room); }
  if (wins){ const key = wins === "town" ? "imp.civiliansWin" : name.startsWith("one") ? "imp.impostorWins" : "imp.impostorsWin", e = word(key, "en"), k = word(key, "ko"); for (const [l, r, x] of [["en", en, e], ["ko", ko, k]]){ const z = r.lines[r.lines.length - 1]; check(w + ", " + l + ": the last thing said is which side won, and it stands", z.text === x && z.to - z.at >= 3000, z.text + " " + (z.to - z.at)); } check(w + ": nothing about points", ![en, ko].some(r => r.lines.some(x => /point|pts|점수|\d점/i.test(x.text)))); }
}
check("the host asks the scenes how long they last", /ImpCine\.dayEnds\(next\)/.test(rounds) && /ImpCine\.dawns\(now, to\)/.test(rounds));
bad.forEach(x => console.log(x)); console.log("check-v2-read: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
