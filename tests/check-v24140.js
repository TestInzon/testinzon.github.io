// check-v24140 — words in a row in Fast & Victorious (v2.999.0, the owner's standing rule: clear faults are
// fixed, with a check). The "10 in a row!" beside the counts, the rising notes and the chimes at 5, 10 and 20
// were written in v2.25.0 and v2.50.0 and never came: the run was read from a mark nothing gives. The checks
// of then only looked whether the lines were there. This one runs them, on every verse the site has.
const fs = require("fs"), vm = require("vm"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), fv = read("fast-victorious.html");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x ? " " + JSON.stringify(x) : "")); } };
const fn = n => { const i = fv.indexOf("function " + n + "("); let d = 0; for (let k = fv.indexOf("{", i); ; k++){ if (fv[k] === "{") d++; if (fv[k] === "}" && --d === 0) return fv.slice(i, k + 1); } };
const c = {}; c.window = c; vm.createContext(c); ["translations-korean.js", "translations-niv1984.js", "translations-niv2011.js"].forEach(f => vm.runInContext(read(f), c));
vm.runInContext(["alignWords", "gradeRecitation", "tokeniseWords", "lev", "isMisspelt", "normWord", "rightInARow"].map(fn).join("\n"), c);
let words = 0; const off = [], after = [];
for (const ver of Object.keys(c.__TRANS_PARTS)) for (const ch of c.__TRANS_PARTS[ver]) ch.verses.forEach((v, i) => {
  const T = c.tokeniseWords(ch.verses.slice(i, i + 3).map(x => x[1]).join(" ")), at = [ver, ch.chapter, v[0]];
  for (let k = 1; k <= T.length; k++){ words++; if (c.rightInARow(T, T.slice(0, k)) !== k && off.length < 3) off.push(at.concat(k)); }
  const zz = c.tokeniseWords("zz"), q = Math.min(T.length - 1, 6), S = T.slice(0, q).concat(zz);
  if (c.rightInARow(T, S) !== 0) after.push(at); for (let k = q + 1; k <= T.length; k++) if (c.rightInARow(T, S.concat(T.slice(q + 1, k))) !== k - q - 1 && after.length < 3) after.push(at.concat(k)); });
check("every right word counts one more, in " + words + " places", words > 80000 && !off.length, off);
check("a wrong word ends the run, the next right one starts it again", !after.length, after);
{ const T = c.tokeniseWords("one two three four five six seven"), n = s => c.rightInARow(T, c.tokeniseWords(s)); check("a word left out or typed twice ends it too", n("one two four") === 1 && n("one two four five") === 2 && n("one two two") <= 2 && n("one two two three") <= 2 && n("") === 0); check("a wrong word put right gives it back", n("one zz three") === 1 && n("one two three") === 3); }
// the page's own code, with a pretend page around it: what shows and what sounds, word by word
{ const el = () => ({ textContent: "", hidden: true, value: "", classList: { add(){}, remove(){} } }), E = {}, heard = [], said = [], $ = id => E[id] = E[id] || el();
  Object.assign(c, { $, RRG: { t: (k, p) => k + p.n }, mode: "type", mpState: { active: true }, sdLiveCounterOn: () => true, sfx: (k, o) => heard.push(k + (o && o.level || "")), FVCine: { lastStretch(){} }, TPLive: { slip: () => said.push("slip"), hot: n => said.push(n) }, sdSfxLiveReset(){} });
  vm.runInContext("var sdLive = { correct: 0, wrong: 0, raf: 0 }, sdSfxLive = { correct: 0, wrong: 0, streak: 0, last: true };" + fn("sdSettledText") + fn("sdLiveGrade") + fn("sdSfxLiveGrade"), c);
  const text = c.__TRANS_PARTS[Object.keys(c.__TRANS_PARTS)[0]][0].verses.slice(0, 3).map(v => v[1]).join(" "), T = c.tokeniseWords(text); c.getPassage = () => ({ tokens: T });
  const type = s => { E.typeInput = E.typeInput || el(); E.typeInput.value = s; c.sdLiveGrade(); c.sdSfxLiveGrade(); }, shown = [];
  for (let k = 1; k <= 21; k++){ type(T.slice(0, k).map(t => t.raw).join(" ") + " "); shown.push(E.lgStreak.hidden ? "" : E.lgStreak.textContent); }
  check("the words in a row stand beside the counts from 10 on", shown.slice(0, 9).every(x => !x) && shown[9] === "sd.liveStreak10" && shown[20] === "sd.liveStreak21", shown);
  check("chimes at 5, 10 and 20, notes for the rest", heard.filter(x => /streak/.test(x)).join() === "streak1,streak2,streak3" && heard.length === 21 && heard[4] === "streak1" && heard[9] === "streak2", heard);
  check("the others in the room see it from 10 on", said.slice(0, 9).every(x => !x) && said[9] === 10, said);
  type(T.slice(0, 21).map(t => t.raw).join(" ") + " zz "); check("a wrong word takes it away", E.lgStreak.hidden && heard[heard.length - 1] === "wrong" && said[said.length - 1] === "slip"); }
check("nothing waits for a mark that nothing gives", !/=== "pending"/.test(fv));
console.log((fail ? "FAILED " : "") + "check-v24140: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
