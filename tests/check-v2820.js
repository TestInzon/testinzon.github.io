// check-v2820 — leftover connections stop showing people online
// (v2.82.0). Each page writes its connection as { t } and re-writes
// it every 5 minutes; readers ignore a { t } entry with no check-in
// for 15 minutes, and give a plain-number entry (older pages, the
// Live site) 24 hours. Nothing is deleted.
// Fails if: a leftover keeps someone green; a live old-code tab turns
// grey within a day; a checked-in page reads as offline; pages stop
// writing { t }; the check-in runs while offline or Appear offline;
// any code here deletes another page's entry.
// node tests/check-v2820.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const ctx = { console, Date, Math, JSON, Promise, setTimeout, clearTimeout, setInterval: () => 0, localStorage: { getItem: () => null, setItem(){} },
  addEventListener(){}, document: { addEventListener(){}, hidden: false, querySelectorAll(){ return []; } } };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(read("status.js"), ctx);
const S = ctx.TPStatus, NOW = 1e12, MIN = 60000, H = 60 * MIN;
check("timings: check-in 5 min, ignore after 15 min, older pages 24 h", S.BEAT_MS === 5 * MIN && S.BEAT_STALE_MS === 15 * MIN && S.OLD_CONN_MS === 24 * H);
const rd = conns => S.read({ pv: 2, status: "available", conns: conns }, NOW, true, true);
check("a page that checked in 4 min ago → green", rd({ a: { t: NOW - 4 * MIN } }) === "available");
check("a { t } leftover silent for 16 min → grey", rd({ a: { t: NOW - 16 * MIN } }) === "offline");
check("TesterB's 61-hour-old plain entry → grey", rd({ bmxuk7: NOW - 61 * H }) === "offline");
check("an older-code tab open 20 h → still green", rd({ a: NOW - 20 * H }) === "available");
check("a leftover beside a live page does not change the live page", rd({ old: NOW - 61 * H, a: { t: NOW - MIN } }) === "available");
check("a leftover does not count as idle-only either (live page active)", S.read({ pv: 2, status: "available", conns: { old: { t: NOW - H }, a: { t: NOW - MIN } }, idle: { old: { at: NOW - H } } }, NOW, true, true) === "available");
check("the legacy flag cannot revive a conns-era record", rd({ a: NOW - 61 * H }) === "offline");
check("unknown server time: trust entries (boot window)", S.read({ pv: 2, status: "available", conns: { a: NOW - 61 * H } }, null, true, false) === "available");
check("Appear offline still grey with a fresh check-in", S.read({ pv: 2, status: "offline", conns: { a: { t: NOW } } }, NOW, true, true) === "offline");
const st = read("status.js"), app = read("app-common.js"), o = read("origin.html");
check("hub and Origin write their entry as { t }", /connRef\.set\(TPStatus\.connEntry\(\)\)/.test(app) && /connRef\.set\(TPStatus\.connEntry\(\)\)/.test(o) && /function connEntry\(\)\{\s*var e = \{ t: TS\(\) \}/.test(st));
const beat = st.slice(st.indexOf("The check-in:"), st.indexOf("}, BEAT_MS);"));
check("the check-in skips Appear offline, unregistered and disconnected pages, and writes only its own entry", /!w\.registered/.test(beat) && /w\.chosen === "offline"/.test(beat) && /TPConn\.state\(\)\.connected/.test(beat) && /child\("conns\/" \+ w\.connId\)\.set\(connEntry\(\)\)/.test(beat) && !/remove\(/.test(beat));
check("the hub's online flag uses the same rule", /TPStatus\.connLive\(conns\[k\], RRG\.serverNow\(\)\)/.test(app));
check("only status.js's own tidy deletes stale entries (v2.83.0, step 2)", !/connLive[\s\S]{0,200}\.remove\(/.test(app + o));
console.log("check-v2820: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
process.exit(fail ? 1 : 0);
