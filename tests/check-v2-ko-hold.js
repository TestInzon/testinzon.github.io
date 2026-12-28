// check-v2-ko-hold — in Korean the little word after a closing quote or bracket stays on its line (28 Dec 2026: "‘내 구절’ / 에 더해졌어요").
// Fails if rrgT hands out a Korean text with a closing mark and a syllable side by side, also when the word came in by {name}; if English gets
// the hidden character; or if anything but that one character is changed.   node tests/check-v2-ko-hold.js
const fs = require("fs"), path = require("path"), vm = require("vm"), src = fs.readFileSync(path.join(__dirname, "..", "app-common.js"), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x ? ": " + x : "")); } };
const cut = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); if (i < 0 || j < 0) throw new Error("not found: " + from); return src.slice(i, j); };
const c = { lang: "ko", langPref: () => c.lang, rrgIsOne: () => false }; vm.createContext(c);
c.RRG_STRINGS = { a: { en: "“{w}” is in ‘Your verses’", ko: "“{w}”는 ‘내 구절’에 (봇도)와 {w}, 끝”." }, b: { en: "x", ko: "말씀" } }; vm.runInContext(cut("function rrgT(key, params){", "\nRRG.t = rrgT;"), c);
const ko = c.rrgT("a", { w: "은혜" }); check("held together after every closing mark", !/[’”)」][가-힣]/.test(ko) && ko.split("\u2060").length === 4, ko); check("nothing else is changed", ko.replace(/\u2060/g, "") === "“은혜”는 ‘내 구절’에 (봇도)와 은혜, 끝”.", ko);
check("also when the marks come in with the word", !/[”][가-힣]/.test(c.rrgT("a", { w: "“빛”이" }))); check("a text without them is as it was", c.rrgT("b") === "말씀"); c.lang = "en"; check("English as it was", c.rrgT("a", { w: "빛”이" }) === "“빛”이” is in ‘Your verses’");
console.log(fail ? fail + " failed" : "check-v2-ko-hold: " + pass + " passed"); process.exit(fail ? 1 : 0);
