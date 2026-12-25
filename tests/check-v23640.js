// check-v23640.js · a friend's badges and counts are fetched when their card is opened, not on every page.
// The free database plan gives 10 GB a month. With fifty friends every page opened took 162 KB of it, 122 of them for
// what only a friend's own card shows. Fails if: a page asks for a friend's badges or counts before their card is open;
// they are asked for twice, or still listened to after the friend or the account has gone; the card shows made-up
// badges while it waits, or doesn't keep their room. The real code runs here, with a pretend database.
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), app = read("app-common.js");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = n => { const i = app.indexOf("\nfunction " + n + "("); let d = 0, k = app.indexOf("{", i); for (; k < app.length; k++){ if (app[k] === "{") d++; else if (app[k] === "}" && !--d) break; } return i < 0 ? "" : app.slice(i, k + 1); };
const on = [], off = []; let emits = 0;
const ref = p => ({ path: p, on(t, cb){ on.push(p); (this.cbs = this.cbs || []).push(cb); refs[p] = cb; }, off(){ off.push(p); } }), refs = {};
const RRG = { friends: { a: {}, b: {} }, friendInfo: {}, _friendRefs: {}, _reqRefs: {}, _listeners: [], _db: { ref } };
const c = vm.createContext({ RRG, rrgEmit: () => emits++, rrgEmitSoon: () => emits++, rrgNormalizePresence: x => x, rrgNotifyReset(){}, rrgInviteBannerReset(){}, rrgDropRequestListeners(){}, rrgPrefWatchUid: null });
vm.runInContext(fn("rrgSyncFriendListeners") + fn("rrgFriendMore") + fn("rrgDetachUserListeners"), c);
c.rrgSyncFriendListeners();
check("a page asks for who they are and whether they are here", on.sort().join() === "presence/a,presence/b,users/a/profile,users/b/profile");
c.rrgFriendMore("a"); c.rrgFriendMore("a");
check("the card asks for the rest, once, for that friend alone", on.slice(4).sort().join() === "users/a/achievements,users/a/trackers");
refs["users/a/trackers"]({ val: () => ({ verses: 7, words: 90, holding: 3 }) }); refs["users/a/achievements"]({ val: () => null });
check("counts and badges arrive", RRG.friendInfo.a.trackers.verses === 7 && RRG.friendInfo.a.trackers.holding === 3 && Object.keys(RRG.friendInfo.a.achievements).length === 0 && emits === 2);
c.rrgFriendMore("stranger"); check("nobody who isn't a friend", on.length === 6);
delete RRG.friends.a; c.rrgSyncFriendListeners(); check("a friend who has gone is let go of whole", off.sort().join() === "presence/a,users/a/achievements,users/a/profile,users/a/trackers");
c.rrgFriendMore("b"); c.rrgDetachUserListeners(); check("signing out lets go of everybody", off.length === 8);
const render = fn("rrgFpRender"), html = fn("rrgFpHTML");
check("the card asks as it opens", render.indexOf("rrgFriendMore(fuid)") > 0 && render.indexOf("rrgFriendMore(fuid)") < render.indexOf("rrgFpEl()"));
check("until they are here their room stands empty", /info\.achievements \? RRG\.achievementsHTML\(info\.achievements\) : '<div class="fp-coming" aria-hidden="true">'/.test(html) && /\.fp-coming\{ visibility:hidden; \}/.test(read("app.css")));
check("only the card's one place asks", app.split("rrgFriendMore(").length === 3 && !fs.readdirSync(path.join(__dirname, "..")).some(f => /\.html$/.test(f) && /friendUid \+ "\/(achievements|trackers)"/.test(read(f))));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
