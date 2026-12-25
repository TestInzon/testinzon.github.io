// v2.151.0: the car moves with every finished word, on the screen. The owner, 25 Dec 2026: "when I'm typing
// the words, I don't see the character models moving forward ... it didn't move at all, even though I can
// see that it got me at 17 correct words so far", and of a bot 200 words ahead, "his car's not moving".
// Why the earlier checks missed it: they compared each car's place on the road (0 to 1) between devices, and
// that place was right all along. Nobody asked where the car stood in the picture: the picture travelled with
// the cars, and over whole chapters a word was a fraction of a dot. This one runs the pages' own picture and
// road sums and counts pixels, word by word, for short verses and for the whole of Revelation.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const rb = read("race-bar.js"), r3 = read("race3d.js"), app = read("app.css"), cine = read("fv-cine.css"), live = read("live.css");
const c = { Math }; vm.createContext(c);
vm.runInContext(rb.slice(rb.indexOf("function rrgRaceFrame("), rb.indexOf("/* Whoever is out of the picture")), c);
const num = re => { const m = re.exec(r3); if (!m) throw new Error("not found: " + re); return m; };
const opt = s => vm.runInNewContext("(" + s + ")", { BAY0: -13, LEN: 0 });
const TRACK = +num(/TRACK_LEN = (\d+)/)[1], lenFor = vm.runInNewContext("const TRACK_LEN = " + TRACK + ";" + num(/const lenFor = [^\n]+/)[0] + "; lenFor", { Math });
const thin = opt(num(/thin \? (\{[^}]*\})/)[1]), wide = opt(num(/\n\s+: (\{ span: 48[^}]*\})/)[1]);

// One player types every word of a passage while another is `ahead` words in front. Counts pixels in the picture.
function drive(total, ahead, view, len, o, frameless){
  let f = null, moves = 0, least = Infinity, tagged = 0, seen = 0, wrong = 0;
  const px = (x, f) => f ? (x - f.a) / f.span * view : x / len * view;
  for (let n = 0; n < total; n++){
    const x = n / total * len, y = Math.max(0, Math.min(total, n + ahead)) / total * len, nx = (n + 1) / total * len, ny = Math.max(0, Math.min(total, n + 1 + ahead)) / total * len;
    if (frameless){ least = Math.min(least, px(nx) - px(x)); continue; }
    f = c.rrgRaceFrame(f, x, Math.min(x, y), Math.max(x, y), o);
    if (px(x, f) < -1 || px(x, f) > view + 1) wrong++;                    // my own car is always in the picture
    if (n && ahead > 0){ if (y > f.a + f.span + 1e-9) tagged++; else { seen++; if (!(y > x) && n + ahead < total) wrong++; } }
    const g = c.rrgRaceFrame(f, nx, Math.min(nx, ny), Math.max(nx, ny), o);
    if (g.a !== f.a) moves++; else least = Math.min(least, px(nx, g) - px(x, g));   // the picture stands still: did the car move in it?
    if (g.span !== f.span) wrong++;                                       // never zooms: that draws a car backwards
  }
  return { least, moves, tagged, seen, wrong };
}
const totals = [8, 17, 60, 66, 67, 228, 600, 2004, 11409], leads = [0, 5, 27, 60, 84, 200, 3000, -5, -20, -27, -60, -84, -200];
const roads = [];
for (const view of [258, 288, 328]) roads.push(["flat on a phone", view, t => c.rrgRoadLen(view, t, false), l => ({ span: view, tail: 12, nose: 10, min: 0, top: l })],
  ["Stamp's slim road", view, t => c.rrgRoadLen(view, t, true), l => ({ span: view, tail: 12, nose: 10, min: 0, top: l })],
  ["3D on a phone", view + 62, lenFor, l => Object.assign({}, thin, { top: l + 5 })]);
for (const view of [700, 1138]) roads.push(["flat on a computer", view, t => c.rrgRoadLen(view, t, false), l => ({ span: view, tail: 12, nose: 10, min: 0, top: l })],
  ["3D on a computer", view, lenFor, l => l > TRACK ? Object.assign({}, wide, { top: l + 5 }) : null]);
for (const [name, view, road, box] of roads){
  let worst = Infinity, wrong = 0, rare = true, lost = 0;
  for (const t of totals) for (const lead of leads){
    const len = road(t), o = /flat/.test(name) && len <= view ? null : box(len), d = drive(t, lead, view, len, o, !o);
    worst = Math.min(worst, d.least); wrong += d.wrong;
    if (o && d.moves > 3 + len / (o.span * 0.2)) rare = false;
    if (lead === 200 && t > 1000 && d.seen > d.tagged && lead / t * len / (o ? o.span : len) < 0.12) lost++;
  }
  check(name + " (" + view + " px): every word moves the car by at least 5 pixels, got " + worst.toFixed(1), worst >= 4.99);
  check(name + " (" + view + " px): own car always in the picture, never zoomed, order kept", wrong === 0);
  check(name + " (" + view + " px): the picture stands still between a few moves", rare);
  check(name + " (" + view + " px): 200 words ahead looks like it", lost === 0);
}
check("a short passage keeps the whole road in the picture on a computer", lenFor(40) === TRACK && c.rrgRoadLen(1138, 200, false) === 1138);
check("the long road is built from whole pieces", [67, 300, 2004, 11409].every(t => Math.abs((lenFor(t) - 18.4) / 24 % 1) < 1e-9 && lenFor(t) >= t * 0.9));

// ── the pages use it ──
check("both roads take their picture from the same place", (rb.match(/rrgRaceFrame\(/g) || []).length === 2 && /rrgRaceFrame\(frame, /.test(r3));
check("the 3D race is told how long the passage is, also while it gets ready", /Race3D\.paint\(shell, rows, total\)/.test(rb) && /Race3D\.warm\(rows, free, /.test(rb) && /function paint\(shell, rows, total\)/.test(r3));
check("no car is placed by the old fixed length", !/\* TRACK_LEN/.test(r3) && /TRACK_START \+ m\.x \* LEN/.test(r3));
check("the spring settles on less than a word of the longest passage", (m => m && +m[1] < 1 / 11409 / 4)(/Math\.abs\(x - s\.tgt\) < ([\d.]+)/.exec(rb)));
check("every word gives the car a push, whatever the passage", /if \(p > s\.tgt \+ 1e-6 && s\.x !== null\) s\.kick = 1;/.test(rb) && /kick/.test(r3));
check("whoever is out of the picture has a tag at its edge, in both races", /rrgEdges\(track, shell\._rows/.test(rb) && /rrgEdges\(host, rowsNow/.test(r3) && /\.rb-edge\{/.test(live));

// ── every name in one style, a small mark on one's own ──
check("3D: one way to write a name, mine with an arrow", /function nameTex\(label, col, me, team\)/.test(r3) && (r3.match(/nameTex\(/g) || []).length === 2);
check("flat: my name has the others' colours, and an arrow", /\.rb-marker\.is-me \.rb-name::before[,{]/.test(app) && !/\.rb-marker\.is-me \.rb-name\{[^}]*[ {;](background|color):/.test(app + cine + live));
console.log("check-v21510: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
