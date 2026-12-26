// check-v2-stand: the stand, the way out, the last note and the mornings are fair, whole and long enough, in all seven places.
// The owner, 26 December 2026: "Let's do first two but make it epic!", and "Saving someone from being out is much more dramatic".
// It fails if
//   a place has no stand of its own, or no way to walk off it, or a page doesn't fetch the scenes or the film's new file;
//   anything seen, heard or felt on the way out differs between an impostor and a civilian before their card turns;
//   anything in the morning tells taken from saved before the picture opens, or anybody can press past that moment;
//   a line is gone before a first-time visitor has read it (as check-v2-read counts), or English and Korean part ways;
//   the room would wait shorter or much longer than a scene lasts (ImpScenes.lasts), or the film and the page count their beats differently;
//   the Guardian's figure is given a name, a face or a size of its own; or a word of the scenes speaks of a killing.
//   node tests/check-v2-stand.js   SHOW=1 lists every line with its time.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = process.env.TP_ROOT || path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"); let pass = 0; const bad = []; const check = (n, ok, x) => { if (ok) pass++; else bad.push("FAIL  " + n + (x !== undefined && x !== "" ? ": " + x : "")); };
const old = fs.readFileSync(path.join(__dirname, "check-v21000.js"), "utf8"), stage = new Function("read", "vm", old.slice(old.indexOf("const code = read("), old.indexOf("const P = {")) + "\nreturn stage;")(read, vm);
const need = (lang, s) => 1000 * (lang === "ko" ? (s.length - (s.match(/[\s.,!?…'"]/g) || []).length / 2) / 10 : s.length / 16);
const NAMES = { short: ["Mia", "Ben", "Ruth", "Noah", "Joel", "Anna", "Eli", "Lea", "Tom", "Ann"], long: "ABCDEFGHIJ".split("").map(c => "Bartholomew the 1st " + c).map(n => n.slice(0, 20)) }, IDS = ["me", "a", "b", "c", "d", "e", "f", "g", "h", "i"];
const NOTE = { en: "Lumi's clue would fit any of the words, and Koda never looked up once. My river was real. Play on, I love you all!", ko: "루미의 단서는 어디에나 맞는 말이었어요. 강 이야기는 진짜였고요. 끝까지 함께해 주세요, 사랑해요!" };
function play(lang, o, name, d, n){
  const s = stage(lang, { still: o.still }), P = {}; IDS.slice(0, n || 7).forEach((p, i) => { P[p] = { name: NAMES[o.names][i], avatarId: "x" }; });
  const room = { status: "playing", round: 1, players: P, imp: { categoryId: "c", count: 2, days: 4, day: 1, phase: "debate" } }; s.ctx.impState.room = room; s.ctx.requestAnimationFrame = () => 1;
  const told = []; s.ctx.impMoment = (k, x) => told.push({ at: s.clock, k, x: Object.assign({}, x) }); s.ctx.document.addEventListener = () => {};
  if (o.film) s.ctx.window.Imp3D = { live: () => true, opens: () => null }; vm.runInContext(read("impostor-scenes.js"), s.ctx); s.log.length = 0; s.sounds.length = 0; const t0 = s.clock; let end = null;
  const lasts = s.ctx.window.ImpScenes.lasts(name, room, d); s.log.length = 0; told.length = 0; s.sounds.length = 0; s.ctx.window.ImpScenes[name](room, d, () => { end = s.clock; }); if (o.tap) for (let i = 0; i < 200; i++){ s.run(50); s.tap(); } s.run(60000);
  const on = {}, lines = [], put = (at, slot, text) => { text = String(text).replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;|&#39;/g, "'").trim(); if (on[slot] && on[slot].text !== text){ on[slot].to = at; delete on[slot]; } if (text && !on[slot]) lines.push(on[slot] = { slot, text, at, to: null }); };
  let shut = end; for (const l of s.log){ const c = String(l.cls).replace(/^\./, ""); if (/^cine-scene/.test(c)){ if (l.html === ""){ shut = l.at; for (const k in on){ on[k].to = l.at; delete on[k]; } } else for (const m of l.html.matchAll(/<p class="(cine-(?:line|sub))[^"]*">([\s\S]*?)<\/p>/g)) put(l.at, m[1], m[2]); } else if (/^cine-(line|sub)$/.test(c)) put(l.at, c, l.text); }
  const first = s.log.find(l => /^\.?cine-scene/.test(l.cls) && l.html); let eye = 0; if (d.note && name !== "verdict"){ const m = told.find(x => x.k === "note"); if (m){ const from = m.at + 2200, next = lines.find(l => l.at > m.at + 100); lines.push({ slot: "note", text: d.note, at: from, to: next ? next.at : shut }); } }
  lines.sort((a, b) => a.at - b.at); for (const l of lines){ eye = Math.max(eye, l.at + 500) + need(lang, l.text); l.short = l.to === null ? 0 : Math.max(0, Math.round(eye - l.to)); }
  return { lines, took: end - t0, lasts, told, sounds: s.sounds.map(x => ({ at: x.at - t0, n: x.n })), html: first ? first.html : "", log: s.log, t0 };
}
const voters = (n, k) => IDS.slice(0, n).filter(p => p !== "a").map((pid, i) => ({ pid, away: i % 3 !== k }));
const SCENES = l => ({ "sent away, seven": ["verdict", { pid: "a", order: voters(7, 1), away: true }], "sent away, four": ["verdict", { pid: "a", order: voters(4, 1), away: true }, 4], "may stay, ten": ["verdict", { pid: "a", order: voters(10, 1).map(o => ({ pid: o.pid, away: !o.away })), away: false }, 10], "back to their seat": ["stays", { pid: "a" }],
  "a civilian leaves": ["away", { pid: "a", wolf: false, note: NOTE[l], sub: ["imp.cineOutInnocentSub"] }], "an impostor leaves": ["away", { pid: "a", wolf: true, note: NOTE[l], sub: ["imp.cineOutImpSub"] }], "no note": ["away", { pid: "a", wolf: false, note: "", sub: ["imp.cineOutInnocentSub"] }],
  "taken, with a note": ["morning", { pid: "a", kind: "taken", note: NOTE[l] }], "taken, no note": ["morning", { pid: "a", kind: "taken", note: "" }], "saved": ["morning", { pid: "a", kind: "saved" }] });
for (const nm of Object.keys(SCENES("en"))) for (const names of ["short", "long"]) for (const film of [false, true]){
  const r = {}, w = nm + (film ? ", 3D" : "") + ", " + names + " names"; for (const l of ["en", "ko"]){ const [k, d, n] = SCENES(l)[nm]; r[l] = play(l, { names, film }, k, d, n); const s = r[l].lines.filter(x => x.short > 60); check(w + ", " + l + ": every line can be read", r[l].lines.length && !s.length, s.map(x => x.text + " " + x.short + " ms").join("; ")); check(w + ", " + l + ": no text is missing", !/MISSING|\{name\}/.test(r[l].html + r[l].lines.map(x => x.text).join()), r[l].lines.map(x => x.text).join(" | "));
    check(w + ", " + l + ": the room waits for it, and not much longer", r[l].took <= r[l].lasts && r[l].lasts - r[l].took < 2600, r[l].took + " ms, the room waits " + r[l].lasts); if (process.env.SHOW && names === "short" && film){ console.log("\n" + w + ", " + l + ": " + (r[l].took / 1000).toFixed(1) + " s"); r[l].lines.forEach(x => console.log("   " + ((x.at - r[l].t0) / 1000).toFixed(1).padStart(5) + " to " + (x.to === null ? "the end" : ((x.to - r[l].t0) / 1000).toFixed(1)) + "  " + x.text)); } }
  if (!/note/.test(nm) && !/leaves/.test(nm)) check(w + ": both languages move on together", r.en.took === r.ko.took, r.en.took + " and " + r.ko.took);
  const [k, d, n] = SCENES("en")[nm], calm = play("en", { names, film, still: true }, k, d, n); check(w + ": less movement takes the same time", Math.abs(calm.took - r.en.took) <= 1300, calm.took + " and " + r.en.took);
}
// the same for everybody, up to the turn of the card
for (const l of ["en", "ko"]) for (const film of [false, true]) for (const note of [NOTE[l], ""]){
  const a = play(l, { names: "short", film }, "away", { pid: "a", wolf: true, note, sub: ["imp.cineOutImpSub"] }), b = play(l, { names: "short", film }, "away", { pid: "a", wolf: false, note, sub: ["imp.cineOutInnocentSub"] }), w = "the way out, " + l + (film ? ", 3D" : "") + (note ? "" : ", no note") + ": ";
  const at = r => (r.told.find(m => /^was-/.test(m.k)) || {}).at - r.t0, A = at(a), till = (r, t) => JSON.stringify([r.lines.filter(x => x.at - r.t0 < t).map(x => [x.text, x.at]), r.told.filter(m => m.at - r.t0 < t), r.sounds.filter(x => x.at < t)]);
  check(w + "the card turns at the same moment", A > 0 && A === at(b), A + " and " + at(b)); check(w + "the same words, sounds and pictures before it", till(a, A) === till(b, A)); const strip = h => h.replace(/<div class="cine-card[\s\S]*$/, ""); check(w + "the page is drawn the same", strip(a.html) === strip(b.html) && strip(a.html) !== a.html);
  const c = play(l, { names: "short", film, tap: true }, "away", { pid: "a", wolf: true, note, sub: ["imp.cineOutImpSub"] }), e = play(l, { names: "short", film, tap: true }, "away", { pid: "a", wolf: false, note, sub: ["imp.cineOutInnocentSub"] }); check(w + "and when somebody taps along", at(c) === at(e), at(c) + " and " + at(e));
}
// one opening for both mornings, and nobody can press past it
for (const film of [false, true]) for (const tap of [false, true]){
  const a = play("en", { names: "short", film, tap }, "morning", { pid: "a", kind: "taken", note: NOTE.en }), b = play("en", { names: "short", film, tap }, "morning", { pid: "a", kind: "saved" }), w = "the morning" + (film ? ", 3D" : "") + (tap ? ", tapped" : "") + ": ";
  const at = r => (r.told.find(m => /^morning-/.test(m.k)) || {}).at - r.t0, H = at(a), till = r => JSON.stringify([r.lines.filter(x => x.at - r.t0 < H).map(x => [x.text, x.at]), r.told.filter(m => m.at - r.t0 < H).map(m => [m.k, m.at]), r.sounds.filter(x => x.at < H)]);
  check(w + "it opens at the same moment", H === 5400 && H === at(b), H + " and " + at(b)); check(w + "nothing tells them apart before", till(a) === till(b)); if (tap){ const f = play("en", { names: "short", film }, "morning", { pid: "a", kind: "saved" }); check(w + "a tap never cuts it short", b.took === f.took, b.took + " and " + f.took); }
}
{ const v = play("en", { names: "short", tap: true }, "verdict", { pid: "a", order: voters(7, 1), away: true }), f = play("en", { names: "short" }, "verdict", { pid: "a", order: voters(7, 1), away: true }), said = x => (x.lines.find(l => /away/.test(l.text) || l.at > x.t0 + 3000) || {}).at; check("the answers can't be pressed past before all have turned", said(v) === said(f), said(v) + " and " + said(f)); }
// the page and the film go by the same beat
const film = read("impostor-3d/film.js"), stand = read("impostor-3d/stand.js"), actor = read("impostor-3d/actor.js"), game = read("impostor-3d/game.js"), scenes = read("impostor-scenes.js"), html = read("impostor.html"), css = read("impostor-scenes.css");
const T = Object.fromEntries([...scenes.matchAll(/\b([A-Z]{3,}) = (\d+)/g)].map(m => [m[1], +m[2] / 1000])); { const m = /turnAt = [\s\S]{0,260}/.exec(film)[0], x = m.match(/\.?\d+(?:\.\d+)?/g).map(Number); check("the answers turn in the film when they turn on the page", [T.FIRST, T.STEP, T.BREATH].every(v => x.includes(v)), m.slice(0, 160)); }
{ const m = /DAWN = \{[^}]*\}/.exec(stand)[0]; check("the morning opens in the film when it opens on the page", +/shut: ([\d.]+)/.exec(m)[1] === T.SHUT && +/hit: ([\d.]+)/.exec(m)[1] === T.HIT, m); }
const seven = ["village", "study", "library", "train", "lodge", "bridge", "camp"]; for (const p of seven){ check(p + " has a stand of its own", new RegExp("\\b" + p + "\\s*[:(]").test(stand.slice(stand.indexOf("SETS")))); check(p + " has a way to walk off", new RegExp("\\b" + p + ": ?\\[").test(stand.slice(stand.indexOf("OFF")))); }
for (const f of ["impostor-scenes.js", "impostor-scenes.css"]) check("the page fetches " + f, html.includes(f + "?v=")); check("the scenes come after the film of words", html.indexOf('src="impostor-scenes.js') > html.indexOf('src="impostor-cine.js')); check("the film's new file is fetched in this version", /"\.\/impostor-3d\/stand\.js[^"]*": "[^"]*stand\.js\?v=/.test(html));
// the Guardian stays a secret: one figure for everybody, never told who it is
{ const g = stand.slice(stand.indexOf("export function makeGuardian"), stand.indexOf("export", stand.indexOf("export function makeGuardian") + 10)); check("the Guardian's figure knows nobody", g.length > 200 && /makeGuardian\(kit\)/.test(g) && !/avatar|\bpid\b|\bkind\b|seat/i.test(g.replace(/\/\/.*$/gm, ""))); check("nobody hands the film the Guardian's name", !/guardian(Id|Pid|:)/i.test(film + game + scenes)); }
// the words of a village, never of a killing
const app = read("app-common.js"), KEYS = [...new Set([...scenes.matchAll(/"(imp\.[A-Za-z]+)"/g)].map(m => m[1]))]; for (const k of KEYS){ const m = new RegExp('"' + k.replace(".", "\\.") + '": *\\{ en: "([^"]*)", ko: "([^"]*)"').exec(app); check(k + " stands in both languages", !!m && /[가-힣]/.test(m[2])); if (m) check(k + " speaks of no killing", !/kill|dead|die[sd]?\b|murder|execut|hang|corpse|blood/i.test(m[1]) && !/죽|살인|처형|시체|피살/.test(m[2]), m[1] + " / " + m[2]); }
check("less movement is respected", /prefers-reduced-motion|imp-still|reduce/.test(css));
bad.forEach(x => console.log(x)); console.log("check-v2-stand: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
