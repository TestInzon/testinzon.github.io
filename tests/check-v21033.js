// check-v21033.js — v2.103.3 · what a room match on Test itself showed.
// Fails if: the race tag of someone who is in says 100% beside a list that
// gives their score; the podium's title goes back to "Round recap" when the
// words are redrawn; Korean counts places with a bare number; the start
// lights cover the words; Leave lies on the panel between a tablet and a wide
// screen; a podium trophy hangs off its number. node tests/check-v21033.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0, j = s.indexOf("{", s.indexOf(")", i)); for (let k = j; k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };
const css = read("app.css"), cine = read("fv-cine.css"), common = read("app-common.js"), fv = read("fast-victorious.html");

// the tags, painted in a small stand-in page
function el(){ const kids = {}; return { dataset: {}, style: {}, firstChild: {}, textContent: "", innerHTML: "", appendChild(){}, remove(){}, getAttribute: () => "x", setAttribute(){}, querySelector(q){ return kids[q] || (kids[q] = el()); } }; }
const box = { window: {}, document: { createElement: el }, RRG: { ic: () => "", t: k => k }, escapeHTML: x => x, nameHTML: r => r.name, SD_VEHICLE_OF: {}, sdVehicleKey: () => "", avatarSrc: () => "", sdVehicleHTML: () => "", sdRaceAnim: { set(){}, watch(){} }, avatarById: () => null, DEFAULT_AVATAR_ID: "", sdRaceLabels(){}, rrgRaceView(){} };
vm.createContext(box); vm.runInContext(fn(read("race-bar.js"), "rrgRaceBarPaint"), box);
const shell = el(); box.rrgRaceBarPaint(shell, [
  { id: "a", name: "A", p: 1, finished: true, sub: { pct: 71 } }, { id: "b", name: "B", p: .4, finished: false, sub: null }, { id: "c", name: "C", p: 1, finished: true }]);
const tag = id => shell._markers[id].querySelector(".rb-name").innerHTML.replace(/<[^>]+>/g, "");
check("in: the tag is the score", tag("a") === "A · ✓ 71%");
check("on the road: how far", tag("b") === "B · 40%");
check("a game with no score there keeps its 100%", tag("c") === "C · ✓ 100%");

// the title keeps its own key, so a redraw writes the same words again
[["fast-victorious.html", "sdRecapBuild", "sd"], ["stamp.html", "stRecapBuild", "st"]].forEach(([f, name, p]) => {
  check(f + ": the recap title carries the key it shows", new RegExp('\\$\\("recapTitle"\\)\\.setAttribute\\("data-i18n", mode === "game" \\? "' + p + '\\.gameRecapH" : "' + p + '\\.recapH"\\)').test(fn(read(f), name)));
});
const m = common.match(/"sd\.cnPlace":\s*\{ en: "([^"]+)", ko: "([^"]+)"/);
const nth = vm.createContext({ sfxLang: () => "ko" }); vm.runInContext(fn(fv, "sdNth"), nth);
check("first over the line reads 첫 번째로", m[2].replace("{nth}", nth.sdNth(1)) === "첫 번째로 결승선 통과" && m[1].startsWith("{nth} over"));
check("ten places, all in words", [...Array(10)].every((_, i) => /^[가-힣]+$/.test(nth.sdNth(i + 1))));
check("the lights drop in behind the words", /\.cn-top\{ z-index:1;/.test(cine) && !/\.cn-lights\{[^}]*z-index/.test(cine));
check("Leave is only its icon between 1100 and 1599", /@media \(min-width:1100px\) and \(max-width:1599px\)\{\s*body\.game-page \.leave-wrap\{ left:8px; \}[\s\S]{0,140}width:44px; height:44px; padding:0; font-size:0/.test(css));
check("the trophy sits over its number", /\.podium-trophy \.tp-ic\{ margin:0; \}/.test(cine));
console.log("check-v21033: " + (fail ? fail + " failed, " : "") + pass + " passed"); process.exit(fail ? 1 : 0);
