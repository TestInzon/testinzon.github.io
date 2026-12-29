// v2.397.0: reviews and mock tests refuse pasted words, as Fast & Victorious does (the owner, 26 Dec 2026: "Yes").
// Speaking the words stays fine there: studying isn't a race, and some people need it.
// The same with a real browser's own events: tests/typed.mjs.   node tests/check-v2-pasted.js
"use strict";
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, ".."), rd = f => fs.readFileSync(path.join(dir, f), "utf8"), { TPTyped } = require("../typed.js");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
function hand(){ let t = 0, v = "", told = 0; const J = TPTyped.judge({ now: () => t, told: () => told++, voice: true });
  const go = (type, b) => { J.sync(v); const back = J.change(type, v, b); v = back === null ? b : back; };
  return { J, go, add: (s, type = "insertText") => go(type, v + s), wait: ms => { t += ms; }, paste: s => { J.sync(v); if (J.paste(v, v + s, s)) go("insertFromPaste", v + s); }, get v(){ return v; }, get told(){ return told; } }; }
const EN = "The revelation from Jesus Christ, which God gave him to show his servants what must soon take place.".split(" "), KO = "예수 그리스도의 계시라 이는 하나님이 그에게 주사 반드시 속히 될 일을 그 종들에게 보이시려고".split(" ");
for (const [L, W] of [["en", EN], ["ko", KO]]){
  const all = W.join(" "), fine = (n, f) => { const h = hand(), want = f(h); check(L + ": " + n + " goes in", h.v === want && !h.told); }, no = (n, f) => { const h = hand(), want = f(h); check(L + ": " + n + " stays out, explained once", h.v === want && h.told === 1); };
  fine("the verse typed", h => { for (const c of all){ h.add(c); h.wait(5); } return all; });
  fine("the verse spoken, all at one stroke", h => { h.add(all); return all; });
  fine("the verse spoken, one sentence put together", h => { h.J.begin(""); for (let n = 1; n <= W.length; n += 2){ h.wait(200); h.go("insertCompositionText", W.slice(0, n).join(" ")); } h.go("insertCompositionText", all); h.J.end(); return all; });
  fine("the verse spoken, word by word at 250 a minute", h => { for (const w of W){ h.wait(240); h.add(w + " "); } return all + " "; });
  fine("speech a browser calls dictation", h => { h.add(all, "insertFromDictation"); return all; });
  fine("one's own words, cut and put back", h => { h.add(all); h.go("deleteByCut", ""); h.paste(all); return all; });
  no("the verse pasted, twice", h => { h.paste(all); h.paste(all); return ""; });
  no("one pasted word", h => { h.add("a "); h.paste(W[3]); return "a "; });
  no("a drop the browser would not hold back", h => { h.add(all, "insertFromDrop"); return ""; });
  no("a paste after speaking", h => { h.add(W.slice(0, 5).join(" ")); h.paste(" " + W.slice(5).join(" ")); return W.slice(0, 5).join(" "); });
}
// every box where a verse is written asks the judge before anything else happens to it; a new such box fails here until it does too
const boxes = {}; for (const f of fs.readdirSync(dir).filter(f => /\.(html|js)$/.test(f))) for (const m of rd(f).matchAll(/<textarea id="(\w+)"/g)) if (!/^((gsDesc|pfDesc|edDesc)Input|rpText|adReply|adNote|impNoteInput|olWord|edSay)$/.test(m[1])) boxes[m[1]] = f;
check("the boxes for verses are the four known ones", JSON.stringify(Object.keys(boxes).sort()) === '["rvInput","tsInput","typeInput","wvBox"]');
check("a merchant's box asks the reviews' judge too", /var box = \$\("#wvBox"\); if \(box\) R\(\)\.typed\(box\);/.test(rd("world-verse.js")));
const rv = rd("review.js"), pg = rd("review-page.js"), css = rd("review.css");
check("a review asks it", /getElementById\("rvInput"\);\s*rvTyped\(t\);\s*try \{ t\.focus/.test(rv)); check("a mock test asks it", /R\.typed\(\$\("tsInput"\)\);\s*try \{ \$\("tsInput"\)\.focus/.test(pg) && /\btyped: rvTyped\b/.test(rv));
check("both let a voice in, with the line the race uses", /function rvTyped[\s\S]{0,420}RRG\.t\("sd\.typedOnly"\)[\s\S]{0,60}\{ voice: true \}/.test(rv)); check("the race doesn't", !/voice/.test(rd("fast-victorious.html").match(/TPTyped\.watch\(.*/)[0]));
for (const f of fs.readdirSync(dir).filter(f => /\.html$/.test(f))){ const h = rd(f), i = h.indexOf('src="review.js?v='); if (i > 0) check(f + " loads it before the review", h.indexOf('src="typed.js?v=') > 0 && h.indexOf('src="typed.js?v=') < i); }
const z = (s, re) => +((s.match(re) || [])[1] || 0); check("the line stands above the open card", z(css, /html\.rv-open \.rrg-toast\{ z-index:(\d+)/) > z(css, /\.rv-sheet\{[^}]*z-index:(\d+)/));
console.log("check-v2-pasted: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
