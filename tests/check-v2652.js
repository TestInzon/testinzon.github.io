// check-v2652 — on a phone a long name (e.g. "Bartholomew") ran under a
// bot's ✕ or Stamp's ⋯ in the seat card's corner. Fails if the phone
// layout stops keeping room for those corner buttons, or if that rule
// would override the wider room kept for the friend-request icon.
// node tests/check-v2652.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "lobby.css"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const i = css.indexOf("@media (max-width:699px){");
let depth = 0, j = i;
for (; j < css.length; j++){ if (css[j] === "{") depth++; else if (css[j] === "}"){ depth--; if (depth === 0) break; } }
const phone = i < 0 ? "" : css.slice(i, j);
const corner = phone.search(/\.seat-card:has\(\.row-menu-btn\):has\(\.bot-remove\) \.seat-main,\s*body\.game-page :is\(#lobbyPanel, #soloPlayers\)\.lv3 \.seat-card:has\(\.row-menu-btn\) \.seat-main\{ padding-right:26px; \}/);
const fr = phone.indexOf(".seat-card:has(button[data-addfriend]) .seat-main{ padding-right:30px; }");
check("phone: room kept beside Stamp's ⋯", corner > 0);
// v2.92.0: with no ⋯ on the card, the ✕ sits on the card's corner, clear of the name.
check("phone: a bot's ✕ sits outside the name's row", /:not\(:has\(\.row-menu-btn\)\) \.bot-remove\{ top:-10px; right:-8px; \}/.test(phone));
check("phone: the friend-request room (30px/64px) comes after, so it wins", fr > corner && corner > 0);
console.log("check-v2652: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
