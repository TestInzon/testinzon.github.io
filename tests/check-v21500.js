// check-v21500 — the two invite buttons stay inside the room code's card (v2.150.0).
// Their words never break, so two fixed halves pushed "Invite friends" out of
// a narrow card. node tests/check-v21500.js
const fs = require("fs"), path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const css = read("lobby.css"), row = (css.match(/\n\.lv3-code-btns\{([^}]*)\}/) || [])[1] || "";
check("the row wraps", /display:flex/.test(row) && /flex-wrap:wrap/.test(row));
check("a button fills its line", /\.lv3-code-btns > button\{ flex:1 1 auto; \}/.test(css));
check("nothing sets fixed columns on it again", !/lv3-code-btns[^{}]*\{[^}]*grid-template-columns/.test(css));
check("a guest still sees no Invite friends", /:has\(\+ \.lv3-pop #lobbyInviteArea\.hidden\) #lvInviteBtn\{ display:none; \}/.test(css));
["stamp.html", "fast-victorious.html", "impostor.html"].forEach(f => check(f + " has the row", /<div class="lv3-code-btns">/.test(read(f))));
console.log("check-v21500: " + (fail ? fail + " failed, " : "") + pass + " passed"); process.exit(fail ? 1 : 0);
