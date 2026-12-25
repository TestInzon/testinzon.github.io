// v2.186.0: on a computer the lobby's code and chat stay in view. Found in the ten-player rehearsal: on a common
// laptop the chat card was as tall as the settings beside it, so its message box stood behind the bottom bar.
// Nobody caught it because the checks asked whether the box was there, not whether it could be seen on arriving.
// The sums here hold the column to what is left between the top bar and the bottom bar.   node tests/check-v21860.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), css = fs.readFileSync(path.join(root, "lobby.css"), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const m = /\.lv3-side\{ align-self:start; position:sticky; top:(\d+)px; height:max\((\d+)px, calc\(100vh - (\d+)px\)\); \}/.exec(css);
check("the code and the chat hold their own height on a computer", !!m);
if (m){ const [top, min, less] = m.slice(1).map(Number);
  // the panel starts about 98px down, its padding is at most 32, the bottom bar is 104: the box must end above it
  for (const h of [657, 720, 768, 800, 900, 1080, 1440]){ const tall = Math.max(min, h - less), pad = 32;
    check("message box above the bottom bar on arriving, " + h, 98 + pad + tall <= h - 80);
    check("and once scrolled, " + h, top + tall <= h - 104); } }
check("the messages give way, not the box you write in", /#chatWrap \.chat-box\{ min-height:110px; max-height:none; \}/.test(css));
check("phones keep their one column", /@media \(min-width:1100px\)\{\s*#lobbyPanel\.lv3 \.lv3-side/.test(css));
console.log((fail ? "FAIL " : "PASS ") + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
