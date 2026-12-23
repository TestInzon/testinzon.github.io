// check-v2643 — lobby follow-ups from the live walk of v2.64.0.
// Fails if: a resize stops re-placing the lobby when the width crosses
// the desktop line (the chat button never appeared after narrowing a
// window), or removing a bot leaves "<bot> is in the room" on the state line.
// node tests/check-v2643.js
const fs = require("fs"), path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
for (const p of ["fast-victorious.html", "stamp.html"]){
  const s = read(p);
  check(p + ": the stage key carries the desktop side", /\(mpState\.active \? "room" : "open"\) \+ ":" \+ \(desktop \? "d" : "m"\);/.test(s));
  check(p + ": a resize re-places when the desktop side changes", /if \(sdStage\.key && sdStage\.key\.slice\(-1\) !== \(sdIsDesktop\(\) \? "d" : "m"\)\)\{ sdStage\.key = ""; sdApplyStage\(\); \}/.test(s) && !/const layoutNow = /.test(s));
  const rm = s.slice(s.indexOf("async function mpRemoveBot"), s.indexOf("\n}\n", s.indexOf("async function mpRemoveBot")));
  check(p + ": removing a bot resets the state line", /mpSetGameStatus\(/.test(rm.slice(rm.indexOf('chatPushEventT("sd.leftRoom"'))));
}
console.log("check-v2643: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
