// check-v2645 — leaving a room left the empty lobby on screen.
// Root cause: the stage engine skips retiring anything the lobby panel
// "contains", and Node.contains() is true for the panel itself, so the
// panel was never put away after Leave (since v2.64.0).
// Also fails if the lobby, its bar or the chat sheet use emoji as labels.
// node tests/check-v2645.js
const fs = require("fs"), path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{2709}\u{270B}-\u{2712}\u{2714}\u{2716}\u{2718}-\u{27BF}\u{2B50}\u{2B55}]/u; // ✓ ✕ ✗ stay allowed
// behaviour: the retire test, run against a fake DOM where contains() is inclusive
function retireTest(src){
  const m = src.match(/if \(gen === sdStage\.gen && !place\[id\] && el\.parentNode && ([^\n]+)\)\n\s+store\.appendChild\(el\);/);
  if (!m) return null;
  const lp = { id: "lobbyPanel", kids: [] }; lp.contains = n => n === lp || lp.kids.includes(n);
  const child = {}; lp.kids.push(child); const other = {};
  const f = new Function("$", "el", "return (" + m[1] + ");");
  const $ = id => id === "lobbyPanel" ? lp : null;
  return { panel: f($, lp), child: f($, child), other: f($, other) };
}
for (const p of ["fast-victorious.html", "stamp.html"]){
  const s = read(p);
  const r = retireTest(s);
  check(p + ": the retire test is found", !!r);
  if (r){
    check(p + ": the lobby panel itself is retired when the room is left", r.panel === true);
    check(p + ": a traveller inside the lobby panel is not retired", r.child === false);
    check(p + ": anything else is retired", r.other === true);
  }
  for (const [a, b] of [['<div class="panel hidden lv3" id="lobbyPanel" data-glide="body">', "<!-- v2.26.1: the click-a-player menu"], ['<div id="pgBar"', '<div class="panel hidden" id="leaderboardPanel">'], ['<button type="button" id="sdChatPill"', '<div id="sdAnnounce"']]){
    const i = s.indexOf(a), blk = i < 0 ? "" : s.slice(i, s.indexOf(b, i));
    check(p + ": " + a.slice(0, 30) + "… found and free of emoji labels", blk.length > 50 && !EMOJI.test(blk));
  }
  check(p + ": the chat button has a name and a drawn icon", /<button type="button" id="sdChatPill" class="sd-chat-pill lv3-ic lv3-ic-chat" aria-label="Open chat" data-i18n-aria="sd\.openChat"/.test(s));
}
const ac = read("app-common.js");
for (const k of ["sd.leaveRoom", "sd.fromTitle", "sd.toTitle", "sd.cancelStart", "sd.openChat"]){
  const line = (ac.match(new RegExp('"' + k.replace(".", "\\.") + '":[^\\n]*')) || [""])[0];
  check(k + ": English and Korean, no emoji", /en: "[^"]+", ko: "[^"]+"/.test(line) && !EMOJI.test(line));
}
check("lobby.css defines .lv3-ic-x", /\.lv3-ic-x\{ --lv3-i:var\(--lv3-i-x\); \}/.test(read("lobby.css")));
console.log("check-v2645: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
