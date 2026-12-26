// v2.369.0: every race in Fast & Victorious is won by typing: pasted and spoken words stay out (the owner, 26 Dec 2026:
// "Block both"). The judge in typed.js with invented hands, above all the honest ones: none of them may ever be stopped.
// The same with a real browser's own events: tests/typed.mjs.   node tests/check-v23690.js
"use strict";
const fs = require("fs"), path = require("path"), rd = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), { TPTyped } = require("../typed.js");
const src = rd("typed.js"), fv = rd("fast-victorious.html"), app = rd("app-common.js"), all = rd("tests/run-all.sh"); let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
function hand(){ let t = 0, v = "", told = 0; const J = TPTyped.judge({ now: () => t, told: () => told++ });
  const go = (type, b) => { J.sync(v); const back = J.change(type, v, b); v = back === null ? b : back; return back === null; };
  return { J, go, add: (s, type = "insertText") => go(type, v + s), wait: ms => { t += ms; }, get v(){ return v; }, get told(){ return told; }, script: x => { v = x; J.sync(x); },
    paste: s => { J.sync(v); const ok = J.paste(v, v + s, s); return ok ? go("insertFromPaste", v + s) : false; }, comp: () => J.begin(v), end: () => J.end() }; }
const EN = "I know your deeds, your hard work and your perseverance. I know that you cannot tolerate wicked men, that you have tested those who claim to be apostles but are not, and have found them false. You have persevered and have endured hardships for my name".split(" "), KO = "내가 네 행위와 수고와 네 인내를 알고 또 악한 자들을 용납하지 아니한 것과 자칭 사도라 하되 아닌 자들을 시험하여 그의 거짓된 것을 네가 드러낸 것과".split(" ");
for (const [L, W] of [["en", EN], ["ko", KO]]){
  const fine = (n, f) => { const h = hand(), want = f(h); check(L + ": " + n, h.v === want && h.told === 0); };
  fine("letters, a thousand words a minute", h => { for (const c of W.join(" ")){ h.add(c); h.wait(10); } return W.join(" "); });
  for (const wpm of [38, 86, 120]) fine("swiping at " + wpm + " words a minute, the whole passage", h => { for (const w of W){ h.wait(60000 / wpm); h.add(w + " "); } return W.join(" ") + " "; });
  fine("swiping with the space in front", h => { for (const w of W){ h.wait(698); h.add(" " + w); } return " " + W.join(" "); });
  fine("nine suggestions as fast as a finger goes", h => { for (const w of W.slice(0, 9)){ h.wait(120); h.add(w + " "); } return W.slice(0, 9).join(" ") + " "; });
  fine("a suggestion of three words, now and then", h => { for (let i = 0; i < 18; i += 3){ h.wait(1500); h.add(W.slice(i, i + 3).join(" ") + " "); } return W.slice(0, 18).join(" ") + " "; });
  fine("a phone that stood still while three words were swiped", h => { let i = 0; for (const w of W.slice(0, 15)){ h.wait(i++ % 3 ? 1 : 2094); h.add(w + " "); } return W.slice(0, 15).join(" ") + " "; });
  fine("everything deleted, a letter at a time, and put back at one stroke", h => { const s = W.slice(0, 12).join(" "); for (const c of s) h.add(c); for (let i = s.length - 1; i >= 0; i--) h.go("deleteContentBackward", s.slice(0, i)); h.wait(5000); h.add(s); return s; });
  fine("everything replaced by one letter, and undone", h => { const s = W.slice(0, 12).join(" "); for (const c of s) h.add(c); h.go("insertText", "x"); h.go("historyUndo", s); return s; });
  fine("a piece cut and put elsewhere", h => { const s = W.slice(0, 12).join(" "); for (const c of s) h.add(c); const rest = W.slice(5, 12).join(" ") + " "; h.go("deleteByCut", rest); h.paste(W.slice(0, 5).join(" ")); return rest + W.slice(0, 5).join(" "); });
  fine("a piece dragged elsewhere", h => { const s = W.slice(0, 12).join(" "); for (const c of s) h.add(c); const rest = W.slice(5, 12).join(" ") + " "; h.go("deleteByDrag", rest); h.go("insertFromDrop", rest + W.slice(0, 5).join(" ")); return rest + W.slice(0, 5).join(" "); });
  fine("a round's draft brought back by the page", h => { h.script(W.slice(0, 20).join(" ") + " "); h.add("a"); return W.slice(0, 20).join(" ") + " a"; });
  const no = (n, f) => { const h = hand(), want = f(h); check(L + ": " + n + " stays out", h.v === want); check(L + ": " + n + " is explained once", h.told === 1); };
  no("a pasted passage", h => { h.paste(W.join(" ")); h.paste(W.join(" ")); return ""; });
  no("one pasted word", h => { h.add("a "); h.paste(W[4]); return "a "; });
  no("a paste the browser would not hold back", h => { h.add(W[4], "insertFromPaste"); return ""; });
  no("a copy of what still stands", h => { for (const c of W.slice(0, 6).join(" ") + " ") h.add(c); h.paste(W.slice(0, 6).join(" ")); return W.slice(0, 6).join(" ") + " "; });
  no("a keyboard's own clipboard", h => { h.add(W.slice(0, 20).join(" ")); return ""; });
  no("a sentence put together by a voice", h => { h.add("a "); h.comp(); for (const n of [1, 3, 5, 9, 12]){ h.wait(400); h.go("insertCompositionText", "a " + W.slice(0, n).join(" ")); } h.end(); h.add(W.slice(0, 12).join(" ")); return "a "; });
  no("a voice handing over word by word, 170 a minute", h => { for (const w of W){ h.wait(353); h.add(w + " "); } return ""; });
  no("anything a browser itself calls dictation", h => { h.add(W[4], "insertFromDictation"); return ""; });
}
{ const h = hand(); h.paste("holy holy"); h.script("next round"); h.script(""); h.paste("holy holy"); check("a new round may say it again", h.told === 2); }
{ const h = hand(); h.add(EN.slice(0, 6).join(" ")); h.wait(800); check("the first swipe after a voice goes in", h.add("I ") && h.add("know ")); }
{ const h = hand(); for (const s of ["ㅎ", "하", "한", "한ㄱ", "한그", "한글"]){ h.comp(); h.go("insertCompositionText", s); h.end(); } check("Korean syllables from their letters", h.v === "한글" && !h.told);
  for (const c of "andthe") h.add(c, "insertText"); h.go("insertReplacementText", "한글and the "); check("a correction that parts two words", h.v === "한글and the " && !h.told); }
check("the line lies well above the fastest text message on record, 86 words a minute, and under a voice at 160", 60000 * (TPTyped.PACE.words - 1) / TPTyped.PACE.ms >= 1.7 * 86 && 60000 * (TPTyped.PACE.words - 1) / TPTyped.PACE.ms < 160 && TPTyped.MANY >= 4);
const at = fv.indexOf('TPTyped.watch($("typeInput")'); check("the game asks it before anything counts a letter", at > 0 && at < fv.indexOf('$("typeInput").addEventListener("input"') && fv.indexOf("typed.js?v=") > 0 && fv.indexOf("typed.js?v=") < at);
check("one box for every way of playing", (fv.match(/<textarea id="typeInput"/g) || []).length === 1);
const m = app.match(/"sd\.typedOnly":\s*\{ en: "([^"]+)", ko: "([^"]+)"/); check("one short friendly line in both languages", !!m && m[1].length <= 60 && /[가-힣]/.test(m[2]) && m[2].length <= 40 && !/not allowed|cheat|block|forbid|금지|차단|부정/i.test(m[1] + m[2]) && fv.includes('RRG.t("sd.typedOnly")'));
check("it sends and keeps nothing", !/localStorage|sessionStorage|fetch\(|firebase|\.ref\(|XMLHttp|sendBeacon/i.test(src));
check("a real browser tries it too, with every release", /node tests\/typed\.mjs/.test(all) && /^\( one node tests\/typed\.mjs/m.test(all) && /for n in (\$want|[^;]*\btyped\b)/.test(all));
console.log("check-v23690: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
