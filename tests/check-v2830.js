// check-v2830 — each page clears its own player's leftover connections
// (v2.83.0, step 2; the owner's yes Dec 24). On registering, a page reads
// presence/<uid>/conns and removes only entries every reader already
// ignores (TPStatus.connLive false), using server time.
// Fails if: a live entry (fresh { t } or an old-code tab under 24 h)
// is deleted; the page's own entry is deleted; a leftover survives;
// the tidy reaches outside the player's own node; device time is used.
// node tests/check-v2830.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const MIN = 60000, H = 60 * MIN, SERVER = 2e12, SKEW = -3 * H; // device clock 3 h behind
const RealDate = Date;
class FakeDate extends RealDate { static now(){ return SERVER + SKEW; } }
const ctx = { console, Date: FakeDate, Math, JSON, Promise, setTimeout, clearTimeout, setInterval: () => 0, localStorage: { getItem: () => null, setItem(){} },
  addEventListener(){}, document: { addEventListener(){}, hidden: false, querySelectorAll(){ return []; } } };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(read("status.js"), ctx);
const S = ctx.TPStatus;
// tiny fake database
const data = { presence: { me: { conns: {
  own: { t: SERVER },
  fresh: { t: SERVER - 4 * MIN },
  silent: { t: SERVER - 20 * MIN },
  oldTab: SERVER - 20 * H,
  ghost: SERVER - 61 * H
}, idle: { silent: { at: 1 }, fresh: { at: 1 } } }, other: { conns: { x: SERVER - 99 * H } } } };
const removed = [];
function at(p){ return p.split("/").filter(Boolean).reduce((o, k) => o == null ? undefined : o[k], data); }
function ref(p){ return {
  child: c => ref(p + "/" + c),
  once: () => Promise.resolve({ val: () => p === ".info/serverTimeOffset" ? -SKEW : at(p) }),
  remove(){ removed.push(p); const parts = p.split("/"), last = parts.pop(); const par = at(parts.join("/")); if (par) delete par[last]; return Promise.resolve(); },
  set: () => Promise.resolve(), onDisconnect: () => ({ remove(){}, cancel(){} })
}; }
const db = { ref };
S.onRegistered(db, "me", "own");
setTimeout(() => {
  const left = Object.keys(data.presence.me.conns).sort().join(",");
  check("leftovers removed: the 20-min silent page and the 61-hour ghost", removed.includes("presence/me/conns/silent") && removed.includes("presence/me/conns/ghost"));
  check("live entries kept: own page, a fresh check-in, an old-code tab open 20 h", left === "fresh,oldTab,own");
  check("a removed entry's idle note goes with it; a live one's stays", removed.includes("presence/me/idle/silent") && data.presence.me.idle.fresh);
  check("nothing outside the player's own node is touched", removed.every(p => p.startsWith("presence/me/")) && data.presence.other.conns.x);
  check("exactly 4 removals (2 conns + their 2 idle notes)", removed.filter(p => !/parked/.test(p) && !/idle\/own/.test(p)).length === 4);
  check("pure helper agrees", JSON.stringify(S.staleConnKeys({ a: { t: SERVER }, b: SERVER - 30 * H, c: { t: SERVER - 16 * MIN } }, SERVER, "a")) === '["b","c"]');
  check("helper never lists the page's own entry", S.staleConnKeys({ me: SERVER - 99 * H }, SERVER, "me").length === 0);
  check("tidy uses server time, not the device clock", /serverTimeOffset/.test(read("status.js")));
  console.log("check-v2830: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
  process.exit(fail ? 1 : 0);
}, 50);
