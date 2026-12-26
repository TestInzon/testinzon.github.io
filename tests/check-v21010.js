// check-v21010 — Stamp the Word's film (stamp-film.js/.css): it adds to a
// round and never holds one up. node tests/check-v21010.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const st = read("stamp.html"), js = read("stamp-film.js"), css = read("stamp-film.css"), sfx = read("sfx.js"), app = read("app-common.js");
const fn = name => { const i = st.indexOf("\nfunction " + name + "("); return i < 0 ? "" : st.slice(i, st.indexOf("\n}", i) + 2); };
const api = [...js.matchAll(/^  (\w+): function\(/gm)].map(m => m[1]);
const calls = [...new Set([...st.matchAll(/stFilm\("(\w+)"/g)].map(m => m[1]))];
check("every call names something the film has (" + calls.length + ")", calls.length >= 9 && calls.every(c => api.includes(c)));
{ const c = { window: {}, Array }; vm.createContext(c); vm.runInContext(fn("stFilm") + "\nstFilm('word', null); window.StampFilm = { word(){ throw new Error('x'); } }; stFilm('word');", c); check("the round plays without the film, or with a broken one", true); }
const sounds = [...new Set([...js.matchAll(/sound\([^)]*?"(\w+)"/g), ...js.matchAll(/sound: (?:sealedAll \? )?"(\w+)"/g)].map(m => m[1]))].concat(["stTime", "stSlam"]);
check("every sound it asks for is in the book (" + sounds + ")", sounds.every(s => new RegExp("\\n    " + s + ": *\\[").test(sfx)));
check("nothing in it takes a tap", /\.sf-layer\{[^}]*pointer-events:none/.test(css) && !/pointer-events:auto/.test(css + js));
check("it is hidden from screen readers (the page says the same in words)", /aria-hidden", "true"/.test(js));
{ const frames = [...css.matchAll(/@keyframes (\w+)\{((?:[^{}]*\{[^}]*\})*)\s*\}/g)];
  check("only transform and opacity move (" + frames.length + " animations)", frames.length > 12 && frames.every(m => [...m[2].matchAll(/\{([^}]*)\}/g)].every(k => k[1].split(";").map(x => x.split(":")[0].trim()).filter(Boolean).every(p => p === "transform" || p === "opacity"))));
  const used = new Set([...css.matchAll(/animation:(\w+)/g)].map(m => m[1]).filter(x => x !== "none"));
  check("every animation used exists", [...used].every(u => frames.some(m => m[1] === u))); }
check("reduced motion stills all of it", /prefers-reduced-motion: reduce\)\{\s*\.sf-layer \*[\s\S]*animation:none !important/.test(css) && (js.match(/calm\(\)/g) || []).length >= 9);
{ const makes = (js.match(/make\("sf-(ring|fleck|pts|call|slam")/g) || []).length; check("every piece it throws in removes itself", makes >= 4 && (js.match(/gone\(/g) || []).length >= makes); }
check("the next verse is live under the sealed one", /stFilm\("sealed"[^\n]*\n\s*stCompleteVerse\(\);/.test(fn("stStampWord")));
check("leaving a round clears it", /stage === "pregame"\) stFilm\("clear"\)/.test(fn("stFilmStage")) && /stFilmStage\(d\.stage\)/.test(st));
check("time is called once, then the score", /stPlay\.over\) return;/.test(fn("stSoloTimeUp")) && /stSoloEndRound\(\)/.test(fn("stSoloTimeUp")) && /stSoloTimeUp\(\)/.test(fn("stSoloClockTick")));
check("the last ten seconds are only for someone still stamping", /calm: !!stPlay && !done, mine: !done/.test(fn("stRenderClock")));
{ // v2.315.0: played with the sums still on their way, then there
  const f = st.slice(st.indexOf("function stRecapBannerHeld(room){")), src = f.slice(0, f.indexOf("\n}") + 2);
  const held = new Function("stRecapData", "stRecap", "RRG", "mpServerNow", src + "\nreturn stRecapBannerHeld;")(() => ({ groups: [{ place: 1 }] }), {}, { podiumAt: () => ({ 1: 3000 }), recapMs: 9000 }, () => 100000);
  check("no winner before the last round's points are in, then not before the podium shows them", held({ status: "finished" }) === true && held({ status: "finished", beatEndsAt: 109000, recapEndsAt: 109000 }) === true && held({ status: "finished", beatEndsAt: 105000, recapEndsAt: 105000 }) === false && held({ status: "playing" }) === false);
}
check("with a podium, the winner is called when it shows them", /d\.stage === "results" && !stRecapBannerHeld\(mpState\.room\)\) sdAnnounceResults\(\)/.test(st) && /sdAnnounceResults\(\)/.test(fn("stRecapRenderGame")));
check("the seal that stays on the page follows a change of language", /seal\(host, text, true\)\.firstChild\.setAttribute\("data-i18n", "st\.newBest"\)/.test(js));
check("the last screen lands on the match's score", /stSolo\.round >= stSolo\.settings\.roundsTotal \? stSolo\.total : pts/.test(fn("stSoloEndRound")));
["st.sealed", "st.allSealed", "st.time", "st.newBest"].forEach(k => { const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); check(k + " has English and Korean", !!m && /[가-힣]/.test(m[2])); });
console.log("check-v21010: " + (fail ? fail + " failed, " : "") + pass + " passed"); process.exit(fail ? 1 : 0);
