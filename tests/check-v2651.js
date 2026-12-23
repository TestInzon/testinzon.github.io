// check-v2651 — on a phone, a stranger's "Send request" button in a
// lobby seat squeezed the player's name to nothing (seen in the Korean
// dark preview: "Daniel Kim" vanished). Fails if the phone layout stops
// turning that button into a corner icon, or the label carries emoji.
// node tests/check-v2651.js
const fs = require("fs"), path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const css = read("lobby.css");
const i = css.indexOf("@media (max-width:699px){");
let depth = 0, j = i;
for (; j < css.length; j++){ if (css[j] === "{") depth++; else if (css[j] === "}"){ depth--; if (depth === 0) break; } }
const phone = i < 0 ? "" : css.slice(i, j);
check("phone block found", phone.length > 200);
check("phone: the request button sits in the card corner, words hidden", /\.seat-card button\[data-addfriend\]\{ position:absolute;[^}]*font-size:0;[^}]*--lv3-i:var\(--lv3-i-userplus\);/.test(phone));
check("phone: the request button draws its icon", /\.seat-card button\[data-addfriend\]::before\{ content:""/.test(phone));
check("phone: the name keeps room beside it", /\.seat-card:has\(button\[data-addfriend\]\) \.seat-main\{ padding-right:30px; \}/.test(phone));
check("phone: it moves left of Stamp's ⋯ button", /\.seat-card:has\(\.row-menu-btn\) button\[data-addfriend\]\{ right:40px; \}/.test(phone));
const line = (read("app-common.js").match(/"fr\.sendRequest":[^\n]*/) || [""])[0];
check("fr.sendRequest: English and Korean, no emoji", /en: "Send request", ko: "요청 보내기"/.test(line));
check("the seat's request button is still the shared data-addfriend button", /data-addfriend="' \+ escapeHTML\(record\.friendCode\) \+ '">' \+ rrgT\("fr\.sendRequest"\)/.test(read("app-common.js")));
console.log("check-v2651: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
