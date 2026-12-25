// v2.999.0: what a person did stays done: a choice the account hasn't confirmed, Origin's place, an account that isn't deleted yet.
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n); };
const app = read("app-common.js"), org = read("origin.html"), seat = read("leave-seat.js"), rev = read("review.js");
const body = (src, from, to) => { const a = src.indexOf(from); return a < 0 ? "" : src.slice(a, to ? src.indexOf(to, a) : a + 4000); };

// 1. the note kept on the device until the account has it (leave-seat.js), really run
function device(uid) {
  const m = {}; const store = { getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, key: i => Object.keys(m)[i], get length() { return Object.keys(m).length; } };
  if (uid) m.tp_accounts = JSON.stringify([{ slot: 0, uid }]);
  let now = 1e12; const D = function () {}; D.now = () => now;
  const w = { addEventListener() {}, localStorage: store, sessionStorage: store };
  const c = { window: w, document: { addEventListener() {}, dispatchEvent() {} }, localStorage: store, sessionStorage: store, setTimeout() {}, setInterval() {}, clearTimeout() {}, Promise, JSON, Date: D, Math, Object, Array, Number, String, isFinite, Infinity, atob };
  vm.createContext(c); vm.runInContext(seat, c);
  return { S: w.TPSeat, m, later: ms => { now += ms; } };
}
const A = "A".repeat(28), B = "B".repeat(28);
let d = device(A);
d.S.owe("theme", "dark");
ok("a choice is noted before the account answers", d.S.owed("theme") && d.S.owed("theme").v === "dark");
d.S.paid("theme", "light"); ok("another value's confirmation doesn't clear it", !!d.S.owed("theme"));
d.S.paid("theme", "dark"); ok("its own confirmation does", !d.S.owed("theme") && !d.m.tp_owed);
d.S.owe("stSetup", { b: 1, a: { y: null, x: [] }, c: 0 });
ok("the database's own order and gaps are the same value", d.S.same(d.S.owed("stSetup").v, { a: null, b: 1, c: 0 }) && !d.S.same({ b: 1 }, { b: 2 }));
d.later(3600001); ok("after an hour the account's copy counts again", !d.S.owed("stSetup") && !!d.S.owed("stSetup", 24 * 3600000));
d = device(A); d.S.owe("lang", "ko"); d.m.tp_accounts = JSON.stringify([{ slot: 0, uid: B }]); ok("never for another person", !d.S.owed("lang"));
d = device(""); d.S.owe("lang", "ko"); ok("a guest's choice is only the device's", !d.m.tp_owed);
ok("signing out takes the notes along", /device: \[[^\]]*"tp_owed"/.test(seat));
ok("the fresh start does too", /drop\("tp_owed"\)/.test(read("fresh.js")));

// 2. every choice goes through it, and every answer of the account asks it first
ok("no page writes a choice past the note", !/prefs\/(theme|lang|music|sfx|showAchievements|deviceNotifications)"\)\.set\(/.test(app + org));
["theme", "lang", "showAchievements", "deviceNotifications", "music", "sfx"].forEach(k => ok("the account's " + k + " waits for a newer one here", app.includes('if (!rrgPrefOwed("' + k + '", snapshot.val()))')));
["theme", "lang", "music", "musicFor", "sfx", "deviceNotifications"].forEach(k => ok("Origin too: " + k, org.includes('if (tpPrefOwed("' + k + '", v)) return;')));
ok("a game's setup is noted at once and sent when the page is left", /TPSeat\.owe\(key, v\)/.test(body(app, "function rrgSetupMemory", "function rrgSetControl")) && /addEventListener\("pagehide", send\)/.test(app));

// 3. Origin: one touch no longer sends the whole older copy; what was opened last goes along
ok("a touch alone changes nothing", !/tpOrgTouched/.test(org));
ok("only parts changed here stand against the account", /owes\.forEach/.test(org) && /tpOrgNote\(d\)/.test(org));
ok("Origin is saved and sent as the page is left", /addEventListener\("pagehide", tpOrgSendNow\)/.test(org) && /tpSaveNow/.test(body(org, "function tpOrgSendNow", "document.addEventListener")));

// 4. deleting an account asks Firebase first and clears after
const del = body(app, "RRG.deleteAccount = async function", "function rrgAddButtonHTML") || body(app, "RRG.deleteAccount = async function");
ok("asked before anything is cleared", del.indexOf("getIdTokenResult(true)") > 0 && del.indexOf("getIdTokenResult(true)") < del.indexOf(".remove()") && del.indexOf("getIdTokenResult(true)") < del.indexOf("TPSeat.leave"));
ok("their other devices sign out", ["auth/user-not-found", "auth/invalid-refresh-token"].every(c => seat.includes(c)) && /RRG\._gone = RRG\._presenceOff = true/.test(app));

// 5. nothing waits for ever without a line
ok("signing out has an end", /Promise\.race\(\[rrgPresenceLeave\(\)/.test(app) && /Promise\.race\(\[tpPresenceLeave\(\)/.test(org));
["RRG.saveProfile = async", "RRG.acceptFriendRequest = async", "RRG.declineFriendRequest = async", "RRG.cancelFriendRequest = async", "RRG.sendFriendRequest = async", "RRG.removeFriend = async", "RRG.deleteAccount = async"].forEach(f => ok(f.split(" ")[0] + " answers offline", body(app, f).slice(0, 2600).includes("rrgOffline()")));
ok("in both languages", /"common\.offlineNow": \{ en: "[^"]+", ko: "[^"]+" \}/.test(app) && /"del\.notNow":\s+\{ en: "[^"]+", ko: "[^"]+" \}/.test(app));

// 6. a hundred friends, a second press, a second tab
const fr = body(app, "function rrgSyncFriendListeners", "function rrgDropRequestListeners");
ok("friends' answers are drawn together", !/rrgEmit\(\)/.test(fr) && (fr.match(/rrgEmitSoon\(\)/g) || []).length >= 5);
ok("a second press on Join does nothing", /if \(!inv\) return;/.test(body(app, "function rrgInviteBannerJoin", "function rrgInviteBannerDismiss")) && /if \(!inv\) return;/.test(read("home.html")) && /if \(!inv\) return;/.test(body(org, "function tpInviteBannerJoin")));
const eng = {}; vm.createContext(eng); vm.runInContext("var RV_DAY_MS=86400000;" + (rev.match(/function rvDay\(ms\)\{[\s\S]*?\n\}/) || [""])[0] + (rev.match(/function rvAnswered\(.*\n?/) || [""])[0], eng);
const today = eng.rvDay(Date.now());
ok("a verse answered today stands", eng.rvAnswered({ d: today + 3, t: Date.now() }, today) && !eng.rvAnswered({ d: today, t: Date.now() - 864e5 }, today) && !eng.rvAnswered({ d: today + 1, t: 0 }, today) && !eng.rvAnswered(null, today));
ok("asked where it is saved, for guests and accounts", (body(rev, "function rvSave(", "function rvCheck").match(/rvAnswered\(/g) || []).length >= 2);
console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
