// check-v24000: blocking somebody (RRG.block, app-common.js; the owner, 26 Dec 2026).
// Fails if: the blocked person could find out (anything of theirs refused or taken away beyond what
// removing a friend does); a request or an invite of theirs reaches any list, badge, bell or pop-up;
// a page shows requests before it knows who is blocked; the block can't be undone; Korean is missing.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const app = read("app-common.js"), origin = read("origin.html"), add = read("add.html"), set = read("settings.html");
const cut = (s, from, to) => { const i = s.indexOf(from), j = s.indexOf(to, i + 1); if (i < 0 || j < 0) throw new Error("not found: " + from); return s.slice(i, j); };

(async () => {
// ── what a page shows, played ──
const told = [], sent = [];
const c = vm.createContext({ console, window: {}, setTimeout, Date,
  RRG: { blocked: {}, friends: {}, friendInfo: {}, friendReqInfo: {}, friendRequests: { in: {}, out: {} }, invites: {}, user: { uid: "me" }, _db: { ref: p => ({ update: async u => { sent.push(u); }, remove: async () => { sent.push({ [p]: null }); } }) } },
  rrgT: k => k, rrgOffline: () => false, rrgSentInvitesRead: () => ({ "bad|stamp": "MYROOM", "pal|stamp": "OTHER" }), rrgSentInvitesWrite: l => { told.push(l); } });
for (const f of ["rrgRenderHomeBadge", "rrgNotifyObserveInvites", "rrgInviteBannerObserve", "rrgSweepDeadInvites", "rrgEmit", "rrgSyncRequestListeners", "rrgHealFriendRequests", "rrgRenderFriendBadge", "rrgNotifyObserveFriendRequests"]) c[f] = () => {};
vm.runInContext(cut(app, "let rrgCame =", "function rrgAttachUserListeners()") + cut(app, "function rrgBlockUpdates(", "// v2.190.0 (the owner, 25 Dec 2026): \"Hidden") + "\nthis.came = o => { rrgCame = o; rrgRequestsCame(); rrgInvitesCame(); };", c);
const R = c.RRG, all = known => ({ known, requests: { in: { bad: { name: "Bad", code: "BADBAD" }, pal: { name: "Pal" } }, out: { x: {} } }, invites: { R1: { fromUid: "bad" }, R2: { fromUid: "pal" } } });
c.came(all(false)); check("nothing is shown before it is known who is blocked", !Object.keys(R.friendRequests.in).length && !Object.keys(R.invites).length);
R.blocked = { bad: { name: "Bad" } }; c.came(all(true));
check("a blocked person's request and invite are left out, everybody else's stay", Object.keys(R.friendRequests.in).join() === "pal" && Object.keys(R.invites).join() === "R2" && !!R.friendRequests.out.x);
R.blocked = {}; c.came(all(true)); check("unblocked: what waited is there again", !!R.friendRequests.in.bad && !!R.invites.R1);
R.blocked = {}; const done = await R.block("bad", { name: "Bad", code: "BADBAD" }), u = sent.pop() || {};
check("blocking is one write, all or nothing", done.ok && !sent.length);
check("kept in my own account, with the name for the list", (u["users/me/blocked/bad"] || {}).name === "Bad" && u["users/me/blocked/bad"].code === "BADBAD" && u["users/me/blocked/bad"].at > 0);
check("the friendship and my own request end, as when a friend is removed", ["users/me/friends/bad", "users/bad/friends/me", "users/me/friendRequests/out/bad", "users/bad/friendRequests/in/me", "users/me/invites/R1", "users/bad/invites/MYROOM"].every(k => u[k] === null));
check("their request is NOT touched: they would see it go", !("users/me/friendRequests/in/bad" in u) && !("users/bad/friendRequests/out/me" in u));
check("nothing else is written", Object.keys(u).length === 7);
check("nobody else's invite is withdrawn", told.length === 1 && told[0]["pal|stamp"] === "OTHER" && !told[0]["bad|stamp"]);
check("not myself", !(await R.block("me", {})).ok);
await R.unblock("bad"); check("unblocking takes only the entry away", JSON.stringify(sent.pop()) === '{"users/me/blocked/bad":null}');

// ── every way to them ──
check("one place says where I stand with somebody, the block before the rest", /if \(RRG\.blocked\[uid\]\) return "blocked";\s*if \(RRG\.friends && RRG\.friends\[uid\]\)/.test(app));
check("asking somebody I blocked says to unblock first, and never becomes a friendship", app.indexOf("if (RRG.blocked[friendUid]) return") > 0 && app.indexOf("if (RRG.blocked[friendUid]) return") < app.indexOf("// Cross-request rule: they already asked me"));
check("the lists are set in one place each", (app.match(/RRG\.friendRequests = \{ in: shown/g) || []).length === 1 && (app.match(/RRG\.invites = (?!\{\})/g) || []).length === 1);
check("a deleted account takes its hidden requests along", /Object\.keys\(\(rrgCame\.requests \|\| \{\}\)\.in \|\| \{\}\)\.forEach\(function\(u\)\{ reqUids/.test(app));
check("signing out forgets the list", /friendReqInfo = \{\}; RRG\.blocked = \{\};/.test(app));
check("Origin's own lists do the same", /if \(!blockedMap \|\| !reqCame\) return;/.test(origin) && /if \(!blockedMap \|\| !invitesCame\) return;/.test(origin) && (origin.match(/blockedMap\[/g) || []).length === 2 && !/friendReqMap = snap/.test(origin) && !/invitesMap = snap/.test(origin));
check("the friend link knows it", /blocked: function\(\)\{ return \[theirs\(\), named\("add\.blockedH"\)/.test(add) && /got\[5\] \? "blocked"/.test(add) && add.includes('blocked: "blocked"'));
for (const f of ["stamp.html", "fast-victorious.html", "impostor.html"]) check(f + ": a person in the room, never a bot", /code: target\.isBot \? "" : target\.friendCode,/.test(read(f)));
check("Settings lists them, and only when there are any", /id="setBlocked" hidden/.test(set) && /\$\("setBlocked"\)\.hidden = !list\.length/.test(set) && set.includes("RRG.unblock("));
check("no rule of the database's names it: a refusal would tell them", !/"blocked"/.test(read("database.rules.json")));

// ── words ──
const keys = [...new Set((app + set + add).match(/"(?:block\.[a-zA-Z]+|set\.blocked[A-Z]|add\.blocked[A-Za-z]+)"/g))];
check("every word in both languages", keys.length >= 14 && keys.every(k => new RegExp(k.replace(/\./g, "\\.") + ':\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app)));
console.log(`check-v24000: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
