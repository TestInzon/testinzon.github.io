// check-v21080 — a seat in a room belongs to one person (v2.108.0). Fails if a
// game makes up a seat id without asking for the person's own first, if joining
// writes any seat but that one, if a guest's seat is taken for an account, or
// if the site asks for more of a stranger's profile than their name and picture.
// node tests/check-v21080.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const ac = read("app-common.js"), G = { "stamp.html": "mp", "fast-victorious.html": "mp", "impostor.html": "imp" };
Object.keys(G).forEach(f => {
  const h = read(f);
  const made = h.match(/= .*(mp|imp)MakeId\("(player|p)"\)/g) || [];
  check(f + ": every made-up seat id is only the second choice", made.length >= 2 && made.every(l => /RRG\.seatId\(\)\) \|\||seatId \|\|/.test(l)));
  check(f + ": nobody writes the whole list of seats", !/child\("players"\)\.(transaction|set|update)\(/.test(h));
  check(f + ": more than ten at once is settled after sitting down", /RRG\.seatOverLimit\(/.test(h));
  check(f + ": a seat of an id this browser no longer holds is not taken back", /RRG\.seatStillMine\(s\.playerId\)/.test(h));
});
check("Origin does not take a guest's seat for an account", /if \(user && user\.isAnonymous\) user = null;/.test(read("origin.html")));
check("the other pages don't either", /if \(user && user\.isAnonymous\)\{\s*if \(RRG\._authResolved && !RRG\.user\) return;\s*user = null;/.test(ac));
const imp = read("impostor.html"), dep = imp.slice(imp.indexOf("function impDepartSeat"), imp.indexOf("function impLeaveRoom"));
check("Impostor says someone left while their seat is still there", dep.indexOf('"imp.eventLeft"') < dep.indexOf(".remove()"));
// strangers
const send = ac.slice(ac.indexOf("RRG.sendFriendRequest = "), ac.indexOf("RRG.removeFriend = "));
check("a friend request reads one name", /profile\/username"\)/.test(send) && !/\/profile"\)/.test(send));
const rows = ac.slice(ac.indexOf("function rrgSyncRequestListeners"), ac.indexOf("function rrgAttachUserListeners"));
check("a pending request shows no online status", !/presence/.test(rows) && !/\/profile"\)/.test(rows));
// run the two helpers
const src = n => { const i = ac.indexOf("RRG." + n + " = "); return ac.slice(i, ac.indexOf("\n};", i) + 3); };
const w = { RRG: {}, setTimeout, Promise, rrgSlotAuthSettled: () => Promise.resolve() }; vm.createContext(w);
vm.runInContext("let rrgSeatAsk = null;" + src("seatId") + src("seatStillMine") + src("seatOverLimit"), w);
const R = w.RRG, seats = n => Object.fromEntries(Array.from({ length: n }, (_, i) => ["s" + i, { joinedAt: 100 + i }]));
check("ten fit, the last of eleven doesn't", !R.seatOverLimit(seats(10), "s9", 10) && R.seatOverLimit(seats(11), "s10", 10) && !R.seatOverLimit(seats(11), "s0", 10));
(async () => {
  const uid = "A".repeat(28); let asked = 0;
  R._authResolved = true; R._auth = { currentUser: null, signInAnonymously: async () => { asked++; return { user: { uid } }; } };
  const two = await Promise.all([R.seatId(), R.seatId()]);
  check("a guest gets one id, asked for once", two.join() === [uid, uid].join() && asked === 1);
  check("their seat is theirs, another's isn't", await R.seatStillMine(uid) === true && await R.seatStillMine("B".repeat(28)) === false && await R.seatStillMine("player_abc_def") === true);
  R._auth.signInAnonymously = async () => { throw new Error("off"); };
  check("without guest ids the game goes on as before", await R.seatId() === "" && await R.seatStillMine(uid) === true);
  R.user = { uid: "acc" }; check("an account sits as itself", await R.seatId() === "acc");
  console.log((fail ? "FAILED" : "OK") + " check-v21080: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
