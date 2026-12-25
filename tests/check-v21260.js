// check-v21260.js — v2.126.0 · nothing is lost to one slip, and "?" helps on a phone.
// Fails if: ✕ in a round alone throws typed work away without asking; the games
// ask in different ways; Origin's "?" shows keyboard keys on a phone, or leaves
// out one of the buttons on the screen. node tests/check-v21260.js
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const app = read("app-common.js"), o = read("origin.html");
const word = (src, k) => new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]*[가-힣][^"]*)" \\}').test(src);
["stamp.html", "fast-victorious.html"].forEach(f => { const s = read(f);
  check(f + ": ✕ alone asks first when there is something to lose", /\$\("roundExitBtn"\)\.addEventListener\("click", function\(\)\{[\s\S]{0,300}!mpState\.active[\s\S]{0,200}RRG\.askLeaveRound\(roundExit\);\s*else roundExit\(\);/.test(s)); });
check("a kept whole passage leaves at once", /!stSolo\.settings\.whole && stPlay && !stPlay\.finished && stPlay\.points > 0\) RRG\.askLeaveRound/.test(read("stamp.html")));
["sd.leaveRoundAsk", "sd.leaveRoundYes", "sd.leaveRoundNo"].forEach(k => check(k + " in both languages", word(app, k)));
check("the safe answer comes first and is the main button", app.indexOf('class="primary" data-lr="no"') > 0 && app.indexOf('data-lr="no"') < app.indexOf('data-lr="yes"'));
check("a phone sees the touch help, a computer the keys", /\n\.kb-touch \{ display: none; \}\n@media \(hover: none\) and \(pointer: coarse\) \{ \.kb-keys \{ display: none; \} \.kb-touch \{ display: block; \} \}/.test(o));
const touch = o.slice(o.indexOf('<div class="kb-touch">'), o.indexOf('id="kbToastGo"'));
["org.howTap", "org.howNext", "org.howCount", "org.howSealed", "org.howRandom", "org.howZoom"].forEach(k => check("the phone help has " + k + ", in both languages", touch.includes('data-i18n="' + k + '"') && word(o, k) && word(app, k)));
check("no keyboard words in the phone help", !/keyboard|shortcut|press/i.test(touch));
check('"?" is announced as help, not as keys', /id="helpToggle"[^>]*data-i18n-aria="org\.howH"/.test(o));
console.log((fail ? "FAILED" : "OK") + " check-v21260: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
