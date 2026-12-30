// check-v2750 — online status (v2.75.0, the owner 23 Dec 2026): Available
// (green), Away (orange), Busy (red), Appear offline (grey); automatic
// away after 10 minutes; Busy keeps pop-ups quiet.
// Fails if: Appear offline (or the old hide switch) can show any colour
// but grey; a page writes a connection entry before it knows the choice
// or while the choice is Appear offline; a status surface reads the raw
// presence instead of RRG.statusOf; a parked (idle/hidden) tab drops to
// grey instead of orange; Busy lets a device pop-up through; the picker
// is missing from the top-bar panel (hub and Origin) or Settings; a
// string lacks Korean; a page that shows statuses does not load
// status.js / status.css.
// node tests/check-v2750.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

// Run status.js in a stand-in browser.
const listeners = {};
const ctx = { console, Date, Math, JSON, Promise, setTimeout, clearTimeout, setInterval: () => 0,
  localStorage: (() => { const m = {}; return { getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); } }; })(),
  addEventListener(ev, fn){ (listeners[ev] = listeners[ev] || []).push(fn); },
  document: { addEventListener(){}, hidden: false, querySelectorAll(){ return []; } } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(read("status.js"), ctx, { filename: "status.js" });
const S = ctx.TPStatus;
check("status.js defines TPStatus", !!S && typeof S.read === "function");

// ── 1. The reader rule ──
const NOW = 1e12, MIN = 60000;
const live = (extra) => Object.assign({ pv: 2, conns: { a: NOW - 5 * MIN } }, extra || {});
check("live conn, Available → green", S.read(live({ status: "available" }), NOW, true, true) === "available");
check("no status field (older client) with a live conn → green", S.read(live(), NOW, undefined, true) === "available");
check("live but every conn idle → orange", S.read(live({ status: "available", idle: { a: { at: NOW, ago: 11 * MIN } } }), NOW, true, true) === "away");
check("two conns, one idle one active → green", S.read({ pv: 2, conns: { a: NOW - MIN, b: NOW - MIN }, idle: { a: { at: NOW } }, status: "available" }, NOW, true, true) === "available");
check("Away chosen → orange", S.read(live({ status: "away" }), NOW, true, true) === "away");
check("Busy chosen → red", S.read(live({ status: "busy" }), NOW, true, true) === "busy");
check("Busy stays red while idle (picked by hand)", S.read(live({ status: "busy", idle: { a: { at: NOW } } }), NOW, true, true) === "busy");
check("parked tab, last input 3 min ago → green", S.read({ pv: 2, status: "available", parked: { a: { at: NOW - MIN, ago: 2 * MIN } } }, NOW, true, false) === "available");
check("parked tab, last input 12 min ago → orange (not grey)", S.read({ pv: 2, status: "available", parked: { a: { at: NOW - 2 * MIN, ago: 10 * MIN } } }, NOW, true, false) === "away");
check("parked tab older than the cap → grey", S.read({ pv: 2, status: "available", parked: { a: { at: NOW - S.PARK_CAP_MS - MIN, ago: 0 } } }, NOW, true, false) === "offline");
check("parked + Busy → red", S.read({ pv: 2, status: "busy", parked: { a: { at: NOW - MIN, ago: 0 } } }, NOW, true, false) === "busy");
check("nothing live → grey", S.read({ pv: 2, status: "busy" }, NOW, true, false) === "offline");
check("no record → grey", S.read(null, NOW, true, false) === "offline");
check("idle entry of a closed tab (no conn) is ignored → grey", S.read({ pv: 2, status: "available", idle: { a: { at: NOW } } }, NOW, true, false) === "offline");
// Appear offline never leaks: every combination of live/idle/parked/
// legacy/status reads grey once the choice or the old switch says hidden.
let leak = null;
const statuses = ["available", "away", "busy", "offline", undefined, "nonsense"];
const shapes = [
  {}, { conns: { a: 1 } }, { conns: { a: 1, b: 2 }, idle: { a: { at: NOW } } }, { parked: { a: { at: NOW - MIN, ago: 0 } } },
  { conns: { a: 1 }, parked: { b: { at: NOW, ago: 20 * MIN } } }, { online: true, lastSeen: NOW }
];
for (const sh of shapes) for (const st of statuses) for (const show of [true, false, undefined]) for (const legacy of [true, false]) for (const now of [NOW, null]){
  const raw = Object.assign({}, sh, st === undefined ? {} : { status: st });
  const got = S.read(raw, now, show, legacy);
  const mustGrey = st === "offline" || show === false;
  if (mustGrey && got !== "offline") leak = JSON.stringify({ raw, show, legacy, got });
  if (S.STATUSES.indexOf(got) < 0) leak = "not a status: " + got;
}
check("Appear offline / hidden reads grey in every case" + (leak ? " — " + leak : ""), !leak);
check("effective(): Appear offline or the old switch off → offline", S.effective("offline", true) === "offline" && S.effective("busy", false) === "offline" && S.effective(null, false) === "offline");
check("effective(): missing pref → available; a choice is kept", S.effective(null, null) === "available" && S.effective("away", true) === "away" && S.effective("x", undefined) === "available");
check("dot colours: green .on, orange/red/grey st- classes", S.dotClass("available") === " on" && S.dotClass("away") === " st-away" && S.dotClass("busy") === " st-busy" && S.dotClass("offline") === " st-offline");
check("friends see Appear offline as plain Offline", S.seenLabel("offline", "en") === "Offline" && S.seenLabel("offline", "ko") === "오프라인");

// ── 2. Strings: every one has English and Korean ──
const noKo = Object.keys(S.STR).filter(k => !S.STR[k].en || !S.STR[k].ko || S.STR[k].ko === S.STR[k].en && k !== "status.on.site");   // "13 Pages" is the site's name in both
check("every status string has its Korean counterpart" + (noKo.length ? " (" + noKo.join(", ") + ")" : ""), !noKo.length);
const pk = S.pickerHTML("busy", { lang: "ko" });
check("the status line names the choice in Korean; the menu holds four (v2.204.0)", /data-status-cur="busy"/.test(pk) && pk.indexOf("바쁨") >= 0 && /STATUSES\.map\([\s\S]{0,300}role="menuitemradio"/.test(read("status.js")));
check("the picker has no emoji", !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(S.pickerHTML("available", {}) + S.pickerHTML("available", { lang: "ko" })));

// ── 3. The writer: a parked note before conn.js lets go, never while offline ──
const writes = [];
const mkRef = p => ({ child: c => mkRef(p + "/" + c), set(v){ writes.push(["set", p, v]); return Promise.resolve(); }, remove(){ writes.push(["remove", p]); return Promise.resolve(); },
  onDisconnect(){ return { remove(){ writes.push(["odRemove", p]); }, cancel(){} }; }, once(){ return Promise.resolve({ val: () => null }); },
  transaction(fn){ fn({}); return Promise.resolve(); } });
const db = { ref: mkRef };
S.setChosen("available"); S.onRegistered(db, "u1", "c1");
check("registering sets the idle note to go with the connection", writes.some(w => w[0] === "odRemove" && w[1] === "presence/u1/idle/c1"));
writes.length = 0; S.beforeRelease();
check("before a release, a parked note is written", writes.some(w => w[0] === "set" && w[1] === "presence/u1/parked/c1" && typeof w[2].ago === "number"));
writes.length = 0; S.setChosen("offline"); S.beforeRelease();
check("Appear offline writes no parked note", !writes.some(w => /parked/.test(w[1])));
S.onUnregistered(null); writes.length = 0; S.setChosen("available"); S.beforeRelease();
check("after unregistering nothing is written", !writes.length);

// ── 4. Pages: the gate, the readers, Busy, the pickers ──
const app = read("app-common.js"), origin = read("origin.html"), conn = read("conn.js"), settings = read("settings.html");
const reg = app.slice(app.indexOf("function rrgPresenceRegister"), app.indexOf("function rrgSetPresence"));
check("hub: no conn entry before the choice is known or while offline", /!TPStatus\.chosen\(\) \|\| TPStatus\.chosen\(\) === "offline"\) return;/.test(reg) && reg.indexOf("return;") < reg.indexOf("connRef.set"));
const oreg = origin.slice(origin.indexOf("function tpPresenceRegister"), origin.indexOf("function tpPresenceQuiet"));
check("Origin: the same gate", /!TPStatus\.chosen\(\) \|\| TPStatus\.chosen\(\) === "offline"\) return;/.test(oreg) && oreg.indexOf('=== "offline") return;') < oreg.indexOf("connRef.set"));
check("hub: the cached choice never registers (only the account's)", !/setChosen\(cached\)/.test(app));
check("hub + Origin read both prefs (onlineStatus, showStatus)", /prefs\/onlineStatus/.test(app) && /rrgOnlineStatusAdopt\("show"/.test(app) && /"onlineStatus"\], \["show", "showStatus"\]/.test(origin));
check("Appear offline removes this page's conn (hub + Origin)", /async function rrgPresenceQuiet[\s\S]{0,600}_presenceConnRef\.remove\(\)/.test(app) && /function tpPresenceQuiet[\s\S]{0,500}cr\.remove\(\)/.test(origin));
check("conn.js waits for the parked note before letting go", /TPStatus\.beforeRelease\(\)/.test(conn) && /RELEASE_WAIT_MS/.test(conn) && /lastInput: function/.test(conn));
const raw1 = /info\.presence && info\.presence\.online/;
const readers = ["friends.html", "fast-victorious.html", "stamp.html", "impostor.html"].filter(f => raw1.test(read(f)));
check("status surfaces go through RRG.statusOf, not the raw record" + (readers.length ? " (" + readers.join(", ") + ")" : ""), !readers.length && !raw1.test(app.replace(/RRG\.statusOf = function[\s\S]*?\n};/, "")));
check("dots take a status string (four colours)", /typeof online === "string"/.test(app) && /TPStatus\.dotLook\(st, key\)/.test(app));   // v2.174.0: dotClass and the fade together
const decide = app.slice(app.indexOf("function rrgNotifyDecide"), app.indexOf("RRG.notifyDecide"));
check("hub: Busy keeps device pop-ups quiet", /TPStatus\.chosen\(\) === "busy" \|\| TPStatus\.ghost\(\)\)\) return false/.test(decide));
const fire = app.slice(app.indexOf("function rrgNotifyFire"), app.indexOf("RRG.notifyFire"));
check("hub: Busy shows a friend request as the usual toast instead", /=== "busy"[\s\S]{0,200}RRG\.toast\(/.test(fire));
check("hub: the invite banner and Home are untouched by Busy", !/busy/i.test(app.slice(app.indexOf("function rrgInviteBannerSync"), app.indexOf("RRG.inviteBannerSync"))));
check("Origin: Busy keeps pop-ups quiet too", /=== "busy"\) \{[\s\S]{0,200}tpToast\(/.test(origin));
check("hub panel: the status line for a signed-in player", /TPStatus\.pickerHTML\(rrgMyStatusNow\(\), \{ at: "panel"/.test(app) && /!idn\.guest && RRG\.user/.test(app));
check("Origin panel: the same line", /TPStatus\.pickerHTML\([\s\S]{0,120}\{ at: "panel", lang: tpLangPref\(\) \}/.test(origin));
check("top-bar chip wears the player's own dot (hub + Origin)", /rrgChipAvatarHTML\(chipAv\)/.test(app) && /tpPaintChipDot\(\)/.test(origin));
check("Settings: the status line replaces the old switch", /id="setStatusPick"/.test(settings) && !/id="setShowStatus"/.test(settings) && /TPStatusPicker\.mount\(/.test(settings));
check("one handler saves a tap to the account (hub + Origin)", /TPStatus\.onPick\(function\(st\)\{\s*if \(RRG\.setOnlineStatus\(st\)/.test(app) && /TPStatus\.onPick\(function\(pst\)\{[\s\S]{0,300}TPStatus\.save\(tpDB\(\), uid, pst\)/.test(origin));
const save = read("status.js").slice(read("status.js").indexOf("function save"), read("status.js").indexOf("function selfShown"));
check("a choice saves to the account (follows every device) and mirrors the old switch", /prefs\/onlineStatus/.test(save) && /prefs\/showStatus/.test(save) && /profile\/showStatus/.test(save) && /presence\/" \+ uid \+ "\/status/.test(read("status.js")));
// Every page that shows statuses loads both files.
const pages = ["home.html", "friends.html", "profile.html", "review.html", "settings.html", "index.html", "fast-victorious.html", "stamp.html", "impostor.html", "origin.html", "account.html"];
const missing = pages.filter(p => { const s = read(p); return !/<script src="status\.js(\?v=[\d.]+)?"><\/script>/.test(s) || !/<link rel="stylesheet" href="status\.css(\?v=[\d.]+)?">/.test(s); });
check("status.js + status.css on every page" + (missing.length ? " (" + missing.join(", ") + ")" : ""), !missing.length);
const order = pages.filter(p => p !== "origin.html").filter(p => { const s = read(p); return s.indexOf('src="status.js') > s.indexOf('src="app-common.js') || s.indexOf('src="status.js') < 0; });
check("status.js loads before app-common.js", !order.length);
check("the panel's Status heading has the drawn online icon (hub + Origin)", /rrgLabel\("status\.section"\)/.test(app) && /TPIcons\.html\("online"\) : ""\) \+ TPStatus\.t\("status\.section"/.test(origin) && /"status\.section": "online"/.test(read("icons.js")));
// Presence: written by its owner, read by the owner and friends (v2.115.0 rules).
const pres = JSON.parse(read("database.rules.json")).rules.presence.$uid;
check("database.rules.json: presence is owner-write, and only friends read it", pres[".write"].indexOf("auth != null && auth.uid === $uid && ") === 0 && /friends/.test(pres[".read"]));

console.log("check-v2750: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
process.exit(fail ? 1 : 0);
