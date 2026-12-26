// check-v2480 — words and session titles belong to the account that earned
// them (v2.48.0). node tests/check-v2480.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const o = read("origin.html"), fv = read("fast-victorious.html");
function fn(src, name){ const i = src.indexOf("function " + name + "("); if (i < 0) throw new Error(name);
  let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); }

// ── Origin: a small world with the real functions ──
function world(){
  const store = new Map(), sess = new Map();
  const localStorage = { get length(){ return store.size; }, key: i => [...store.keys()][i] ?? null,
    getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const sessionStorage = { getItem: k => sess.has(k) ? sess.get(k) : null, setItem: (k, v) => sess.set(k, String(v)) };
  const ctx = { localStorage, sessionStorage, Date, Math, JSON, parseInt, String };
  vm.createContext(ctx);
  vm.runInContext(`
    var LS_TOTAL = "tpWordsRevealed", LS_TOTAL_PREFIX = "tpWordsRevealed:", LS_PENDING = "tpWordsPending",
        LS_PENDING_PREFIX = "tpWordsPending:", LS_ALIVE_PREFIX = "tpWordsAlive:", WR_OWNER_KEY = "tpWordsOwner", WR_STALE_MS = 12000;
    var wrTabId = "tA", LS_MY_PENDING = LS_PENDING_PREFIX + wrTabId, LS_MY_ALIVE = LS_ALIVE_PREFIX + wrTabId;
    var wrOwner = "guest", wrServerRead = false, wrGen = 0, inFlight = { stats: 0, trackers: 0 };
    var pending = { stats: 0, trackers: 0 }, pendingAt = 0, flying = { stats: false, trackers: false };
    var serverKnown = 0, total = 0, wrLastSum = 0;
    function renderCount(){}
  ` + ["wrOutboxOwner","wrPark","persistLocal","persistPending","wrPendingSum","wrRefreshTotal","wrAdoptOrphans","wrSeedKnown","wrSetOwner"].map(n => fn(o, n)).join("\n"), ctx);
  return { ctx, store, run: c => vm.runInContext(c, ctx) };
}
let w = world();
// A guest reveals 120 words on the device; then TesterB signs in (saved count 5).
w.run("pending.stats = 120; pending.trackers = 120; persistPending(); wrRefreshTotal();");
check("guest's words show for the guest", w.run("total") === 120);
w.run('wrSetOwner("uidB");');
check("on sign-in the guest's unsent words are not this account's", w.run("pending.stats") === 0 && w.run("wrPendingSum()") === 0);
check("before the saved count is read, the account shows nothing borrowed", w.run("total") === 0);
w.run("serverKnown = 5; wrServerRead = true; wrRefreshTotal();");
check("after the read the account shows its own saved count (5, not 120+)", w.run("total") === 5);
// The guest's words were parked for the guest, not lost.
w.run('wrSetOwner("guest");');
check("back as the guest, the guest's 120 words are still theirs", w.run("pending.stats") === 120 || w.run("wrPendingSum()") === 120);
// Another account's parked words are never adopted by a different account.
w = world();
w.run('wrSetOwner("uidA"); pending.stats = 40; pending.trackers = 40; persistPending(); wrSetOwner("uidB");');
check("account A's unsent words don't move to account B", w.run("pending.stats") === 0 && w.run("wrPendingSum()") === 0);
w.run('wrSetOwner("uidA");');
check("account A gets its unsent words back on its next sign-in", w.run("pending.stats") === 40);
// A send in the air when the tab changes hands is parked once, not twice.
w = world();
w.run('wrSetOwner("uidA"); pending.stats = 10; pending.trackers = 10; inFlight.stats = 10; persistPending(); wrSetOwner("uidB"); inFlight.stats = 0; wrSetOwner("uidA");');
check("words already in the air aren't parked again (no double count)", w.run("pending.stats") === 0 && w.run("pending.trackers") === 10);
// The old device-wide total seeds a guest only, never an account.
w = world();
w.store.set("tpWordsRevealed", "300");
w.run('wrSetOwner("uidC");');
check("the old device-wide total never seeds an account", w.run("serverKnown") === 0);
w.run('wrSetOwner("guest");');
check("it can still seed the guest it came from", w.run("serverKnown") === 300);

// Static pins on the sign-in path and milestones
check("sign-in hands the tab to the account first", /uid = user\.uid;\s*wrSetOwner\(uid\);/.test(o));
check("sign-out hands it back to the guest", /uid = null; statsRef = null; trackersRef = null;\s*wrSetOwner\("guest"\);/.test(o));
check("the saved count replaces the local figure (no 'only raise')", /serverKnown = \(typeof v === "number" && v > 0\) \? v : 0;\s*wrServerRead = true;/.test(o) && !/v > serverKnown\) \{ serverKnown = v;/.test(o));
check("word milestones wait for the account's own saved count", /if \(!uid \|\| wrOwner !== uid \|\| !wrServerRead\) return;/.test(fn(o, "tpCheckWordAchievements")));
check("only the current owner's words are ever sent", /if \(!uid \|\| wrOwner !== uid \|\| !ref/.test(fn(o, "flushTarget")));

// ── Fast & Victorious: titles bank only where this account's game was saved ──
const bank = fn(fv, "mpBankOwnTitle"), rec = fn(fv, "recordStats");
check("titles bank only in rooms where this account's game was saved", /if \(RRG\.user && sdSavedFor\(mpState\.roomCode\) !== RRG\.user\.uid\) return;/.test(bank));
check("the mark is set only for the account that hands the game in, and only when it is being saved (kept until the account has it, RRG.kept)", /const uidAtHandIn = RRG\.user\.uid/.test(fn(fv, "recordStats")) && /RRG\.recordGame\([^\n]*\n\s*if \(RRG\.available\)\{ if \(roomAtHandIn\) sdMarkSaved\(roomAtHandIn, uidAtHandIn\);/.test(fn(fv, "recordStats")) && (fv.match(/sdMarkSaved\(/g) || []).length === 2);
const ctx2 = { window: { sessionStorage: (function(){ const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; })() }, JSON };
vm.createContext(ctx2);
vm.runInContext('const SD_SAVED_KEY = "sdSavedRooms";' + ["sdSavedRooms","sdMarkSaved","sdSavedFor"].map(n => fn(fv, n)).join("\n"), ctx2);
check("a room with no saved game banks nothing", vm.runInContext('sdSavedFor("ABC234")', ctx2) === "");
vm.runInContext('sdMarkSaved("ABC234", "uidB")', ctx2);
check("after a saved game the room belongs to that account", vm.runInContext('sdSavedFor("ABC234")', ctx2) === "uidB");
check("another room is still closed", vm.runInContext('sdSavedFor("XYZ789")', ctx2) === "");
console.log("check-v2480: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
