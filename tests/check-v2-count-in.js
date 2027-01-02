// check-v2-count-in.js · the 3, 2, 1 of a race in 13 Overworld (count-in.js) is the one of Fast & Victorious: beats, words, recordings, look. Run: node tests/check-v2-count-in.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), J = read("count-in.js"), fv = read("fast-victorious.html"), A = read("count-in.css"), B = read("fv-cine.css"), race = read("circuit-race.js"), sq = read("square.js");
let ok = 0; const bad = []; const check = (n, v, x) => { if (v) ok++; else { bad.push(n); console.log("FAIL " + n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 400))); } };
const box = {}; new Function("window", J)(box); const C = box.TPCountIn;

/* the beats */
const num = k => +new RegExp("const " + k + " = (\\d+)").exec(fv)[1]; check("the same beats as Fast & Victorious", C.READY === num("MP_COUNTDOWN_READY_MS") && C.BEAT === num("MP_COUNTDOWN_BEAT_MS") && C.LONG === C.READY + 3 * C.BEAT, [C.READY, C.BEAT, C.LONG]);
check("each beat in its place", [[null, ""], [4501, ""], [4500, "ready"], [2401, "ready"], [2400, 3], [1601, 3], [1600, 2], [800, 1], [1, 1], [0, "go"], [-799, "go"], [-800, ""]].every(([l, b]) => C.beat(l) === b));
check("nothing is said late", C.fresh("ready", 4480) && !C.fresh("ready", 3800) && C.fresh(3, 2300) && !C.fresh(3, 2000) && C.fresh("go", -40) && !C.fresh("go", -400));

/* a whole count, at 60, 12 and 4 pictures a second, on a page made of paper */
const node = () => ({ hidden: false, className: "", textContent: "", classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, removeAttribute() {}, appendChild() {}, remove() {}, querySelectorAll: () => [], querySelector: () => node(), set innerHTML(v) {}, firstChild: { } });
function run(fps, from, lang) { const said = [], w = { TPSfx: { say: (l, g) => said.push([l, g, Math.round(left)]), preload() {}, preloadVoice: g => said.push(["load", g]), clip() {} } }; let left = from; const doc = { createElement: node, head: node(), documentElement: { getAttribute: () => lang }, fonts: null };
  new Function("window", "document", "RRG", "TPSfx", J)(w, doc, { t: k => k }, w.TPSfx); const c = w.TPCountIn.open({ host: node(), left: () => left }), beats = []; for (; left > -1200; left -= 1000 / fps) { const b = c.step(); if (b) beats.push(b); } return { said, beats }; }
for (const fps of [60, 12, 4]) { const r = run(fps, 15000, "ko"); check(fps + " pictures a second: five beats, five lines, on time", r.beats.join() === "ready,3,2,1,go" && r.said.map(x => x[0]).join() === "load,ready,3,2,1,go" && r.said.every(x => x[1] === "ko"), r); }
{ const r = run(60, 1900, "en"); check("whoever comes in the middle hears only what is still to come", r.beats.join() === "3,2,1,go" && r.said.map(x => x[0]).join() === "load,2,1,go", r); } { const r = run(60, -20, "en"); check("whoever comes after Go gets none", !r.beats.length && r.said.length === 0, r); }
check("the owner's ten recordings are there", ["en", "ko"].every(l => ["ready", "3", "2", "1", "go"].every(k => fs.existsSync(path.join(root, "assets/announcer", l + "-" + k + ".mp3")))));

/* the look: the same declarations, part by part */
const rule = (css, sel) => { const i = css.indexOf("\n" + sel + "{"); if (i < 0) return null; const s = css.slice(css.indexOf("{", i) + 1, css.indexOf("}", i)); return s.split(";").map(x => x.trim().replace(/\s+/g, " ")).filter(Boolean).filter(x => !/^\/\*/.test(x)).map(x => x.replace(/var\(--comic-gold\)|var\(--ci-gold\)/g, "GOLD").replace(/var\(--comic-red\)|var\(--ci-red\)/g, "RED")).sort(); };
for (const p of ["ready", "ref", "lights", "lights i", "lights i.on", "num", "num span", "num span.go"]) { const a = rule(A, ".ci-" + p), b = rule(B, ".cn-" + p); check("." + p + " looks the same", a && b && a.join(";") === b.join(";"), a && b && [a.filter(x => !b.includes(x)), b.filter(x => !a.includes(x))]); }
const col = (css, k) => (new RegExp(k + ":\\s*(#[0-9A-Fa-f]{6})").exec(css) || [])[1]; check("the same gold and red", col(A, "--ci-gold") === col(read("comic.css"), "--comic-gold") && col(A, "--ci-red") === col(read("comic.css"), "--comic-red"));

/* who uses it */
check("the race day circuit counts with it, and with nothing of its own", /TPCountIn\.open\(/.test(race) && /LIGHTS = root\.TPCountIn\.LONG/.test(race) && !/play\("count"\)/.test(race)); check("it is there before the race", /"count-in\.js circuit-race-core\.js circuit-wheel\.js circuit-race\.js"/.test(sq) && /"count-in\.css circuit-race\.css"/.test(sq));
{ const shut = +/SHUT = (\d+)/.exec(race)[1], soon = +/R\.info\.t = now\(\) \+ (\d+)/.exec(race)[1]; check("nobody joins into the count, and a start called early leaves room for all of it", shut > C.LONG && soon >= C.LONG && soon < C.LONG + 400, [shut, soon]); }
console.log((bad.length ? "FAILED " : "OK ") + ok + " passed, " + bad.length + " failed"); process.exit(bad.length ? 1 : 0);
