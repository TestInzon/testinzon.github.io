// check-v22680 — names in the 3D race on plates in the team's colour (the owner, 25 Dec 2026, a thumbs-up; Gold's letters
// read as brown on the road). Draws names with the race's own function on a pretend canvas. Fails if a plate isn't in the
// flat race's colour for that team, its words can't be read on it, a name (long, Korean, one's own with the arrow) runs
// off its plate or the picture, or a name outside a team match gets a plate. node tests/check-v22680.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const s = read("race3d.js"), comic = read("comic.css"), i = s.indexOf("function nameTex("), src = s.slice(i, s.indexOf("\n}", s.indexOf("function nameTex(")) + 2);
const draw = (label, me, team) => { const log = []; let size = 0, box = null, arrow = [];
  const x = { set font(v){ size = +/(\d+)px/.exec(v)[1]; }, get font(){ return ""; }, measureText: t => ({ width: [...t].reduce((n, c) => n + size * (/[가-힣]/.test(c) ? 1 : c === "…" ? .9 : .68), 0) }), beginPath(){ box = null; arrow = []; }, roundRect(a, b, w, h){ box = [a, b, a + w, b + h]; }, moveTo(a, b){ arrow.push(a); }, lineTo(a){ arrow.push(a); }, closePath(){},
    fill(){ log.push(box ? { plate: box, ink: this.fillStyle } : { arrow: Math.min(...arrow), end: Math.max(...arrow), ink: this.fillStyle }); }, stroke(){}, strokeText(){ log.push({ outline: this.strokeStyle }); }, fillText(t, a){ log.push({ text: t, from: a - this.measureText(t).width, to: a, ink: this.fillStyle }); } };
  const c = { document: { createElement: () => ({ getContext: () => x }) }, THREE: { CanvasTexture: function(){}, SRGBColorSpace: "" }, Math, String }; vm.createContext(c); vm.runInContext(src + "\nthis.f = nameTex;", c); c.f(label, "#123456", me, team);
  return { plate: log.find(l => l.plate), text: log.find(l => l.text), arrow: log.find(l => l.arrow !== undefined), outline: log.find(l => l.outline) }; };
const col = n => comic.match(new RegExp("--comic-" + n + ":(#[0-9A-Fa-f]{6})"))[1].toUpperCase(), own = { 1: col("blue"), 2: col("gold") };
const lum = h => { const c = [1, 3, 5].map(k => parseInt(h.substr(k, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, ratio = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((m, n) => n - m); return (p + .05) / (q + .05); };
for (const team of [1, 2]) for (const me of [false, true]) for (const name of ["Jo", "Grace", "Bartholomew The Twin", "민호", "그레이스은혜아름다운사람들", "W".repeat(40)]){
  const r = draw(name, me, team), n = (team === 1 ? "Blue" : "Gold") + (me ? ", mine, " : ", ") + name, p = r.plate && r.plate.plate;
  check(n + ": the team's plate", !!p && r.plate.ink.toUpperCase() === own[team] && !r.outline); if (!p) continue;
  check(n + ": readable", ratio(r.plate.ink, r.text.ink) >= 4.5);
  check(n + ": the name on it, all of it in the picture (" + [p[0], r.arrow ? r.arrow.arrow : "", r.text.from, r.text.to, p[2]].map(v => v && Math.round(v)) + ")", p[0] >= 4 && p[2] <= 636 && r.text.from > p[0] + 6 && r.text.to < p[2] - 6 && (!me || r.arrow && r.arrow.arrow > p[0] + 4 && r.arrow.end < r.text.from)); }
check("without teams, no plate", !draw("Grace", false, 0).plate && !draw("Grace", true).plate && draw("Grace", false, 0).outline.outline === "#123456");
check("the car hands its team over", /nameTex\(label \|\| ch\.name, ch\.tag, me, team\)/.test(s));
console.log("check-v22680: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
