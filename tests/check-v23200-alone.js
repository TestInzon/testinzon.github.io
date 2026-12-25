// v2.320.0: Fast & Victorious hands a round in by itself at the letter that makes every word right (the owner, 25 Dec 2026:
// "once the user gets 100% in the typing … immediately trigger their Finish"): exactly when the grade is all correct, once.
//   node tests/check-v23200-alone.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), fv = fs.readFileSync(path.join(__dirname, "..", "fast-victorious.html"), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const fn = n => { const i = fv.indexOf("\nfunction " + n + "("); return fv.slice(i + 1, fv.indexOf("\n}", i) + 2); };
const c = { performance: { now: () => 1000 }, mode: "type", mpState: {}, sdStage: {} }; vm.createContext(c);
vm.runInContext(["normWord", "tokeniseWords", "lev", "isMisspelt", "alignWords", "gradeRecitation", "sdReciting", "sdAllRight"].map(fn).join("\n"), c);
const W = { en: "The revelation from Jesus Christ, which God gave him to show his servants what must soon take place. He made it known by sending his angel to his servant John,".split(" "), ko: "예수 그리스도의 계시라 이는 하나님이 그에게 주사 반드시 속히 될 일을 그 종들에게 보이시려고 그 천사를 그 종 요한에게 보내어 지시하신 것이라".split(" ") };
let seed = 7; const R = n => (seed = seed * 16807 % 2147483647) % n;
Object.keys(W).forEach(l => {
  const t = c.tokeniseWords(W[l].join(" ")), right = s => c.sdAllRight(t, c.tokeniseWords(s)), grade = s => c.gradeRecitation(t, c.tokeniseWords(s), "type");
  const full = W[l].join(" ").replace(/[^\p{L}\p{N}]+$/u, "");
  check(l + ": every word right", right(full)); check(l + ": small letters, no commas", right(full.toLowerCase().replace(/[.,]/g, "")));
  check(l + ": one letter short is not it", !right(full.slice(0, -1))); check(l + ": empty is not it", !right("") && !c.sdAllRight([], []));
  // at no letter on the way there, but at the last
  let early = 0; for (let i = 1; i < full.length; i++) if (right(full.slice(0, i))) early++; check(l + ": at no letter before the last", early === 0);
  // whatever is typed: by itself exactly when the grade is all correct
  let off = 0, yes = 0; for (let k = 0; k < 4000; k++){ const w = W[l].slice(); for (let j = R(4); j > 0; j--){ const i = R(w.length), m = R(5); if (m === 0) w.splice(i, 1); else if (m === 1) w[i] = w[R(w.length)]; else if (m === 2) w.splice(i, 0, w[R(w.length)]); else if (m === 3){ const x = w[i]; w[i] = w[R(w.length)]; w[R(w.length)] = x; } else w[i] = w[i].slice(1) + "x"; }
    const s = w.join(" "), g = grade(s), all = g.correct === g.total; if (all) yes++; if (right(s) !== all) off++; }
  check(l + ": 4,000 tries, the same as the grade every time (" + yes + " of them all right)", off === 0 && yes > 300);
});
// 99.6% rounds to 100 in the result; it still doesn't finish by itself
{ const t = c.tokeniseWords(Array.from({ length: 300 }, (_, i) => "w" + i).join(" ")), s = t.map(x => x.raw); s[150] = "zebra"; const q = c.tokeniseWords(s.join(" ")); check("one wrong in 300 (shown as " + c.gradeRecitation(t, q, "type").pct + "%) doesn't", !c.sdAllRight(t, q)); }
// only while reciting
const at = (s, m) => { c.sdStage = Object.assign({}, s); c.mpState = Object.assign({ playerId: "a" }, m); vm.runInContext("mpState = this.mpState; sdStage = this.sdStage", c); return c.sdReciting(); };
const room = (st, me) => ({ active: true, room: { status: st, players: { a: me || {} } } });
check("alone: while reciting only", at({ soloPhase: "recite" }, {}) && !at({ soloPhase: "result" }, {}) && !at({ soloPhase: "countdown" }, {}));
check("in a room: while the round runs, once", at({}, room("playing")) && !at({}, Object.assign(room("playing"), { submitted: true })) && !at({}, room("countdown")) && !at({}, room("finished")));
check("not for who watches or stepped out", !at({}, room("playing", { heldOut: true })) && !at({ roundExited: true }, room("playing")) && !at({ soloPhase: "recite" }, room("lobby")));
const go = fn("sdFinishWhenRight");
check("the same hand-in as the button, then the keyboard goes", go.indexOf("sdReciting()") < go.indexOf("gradeFromText(text)") && go.indexOf("gradeFromText(text)") < go.indexOf(".blur()"));
check("it comes after the letter has counted everywhere else", fv.indexOf('addEventListener("input", sdFinishWhenRight)') > Math.max(fv.lastIndexOf('addEventListener("input", sdDraftSave)'), fv.lastIndexOf('addEventListener("input", function')));
check("the button hands in only while reciting, so never twice", /\$\("gradeTypeBtn"\)\.addEventListener\("click", function\(\)\{ if \(sdReciting\(\)\) gradeFromText/.test(fv));
check("a press or a key already on its way lands on nothing", /\["pointerdown", "click", "keydown"\]\.forEach[\s\S]{0,300}sdHomeAt < 700[\s\S]{0,120}stopImmediatePropagation/.test(fv));
{ const m = /"sd\.reciteInMode":\s*\{ en: "([^"]+)", ko: "([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, "..", "app-common.js"), "utf8")); check("the line above the race says that it finishes by itself", !!m && /by itself/.test(m[1]) && /저절로/.test(m[2])); }
console.log("check-v23200-alone: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
