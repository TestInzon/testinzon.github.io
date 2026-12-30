// check-v22000: the fresh start before Live, switched off until an account is marked (v2.200.0).
// The owner, 25 Dec 2026: "before we do go live, let's ensure to reset everyone's achievements",
// and yes to the saved progress behind them. The reset clears the accounts; a browser that used
// Test before still holds copies, and those must not bring the old badges back.
// Runs the site's own fresh.js against a pretend browser, and fails if:
//   · it does anything for an account without the mark
//   · anything from before the reset stays, or anything from after it goes
//   · a page offers its copies to the account before it has asked
//   · an account holds something nobody has sorted into "goes" or "stays"
// node tests/check-v22000.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const src = read("fresh.js"), app = read("app-common.js"), org = read("origin.html"), H = 3600000, T = Date.UTC(2027, 0, 2, 23);

function store(init){ const m = Object.assign({}, init); return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, key: i => Object.keys(m)[i] || null, get length(){ return Object.keys(m).length; } }; }
function page(local, marks, o){ o = o || {}; const w = { localStorage: local, JSON, Object, Number, Promise, String, isFinite, setTimeout: (f, ms) => { if (o.now) f(); else return 0; } }; w.window = w; vm.runInNewContext(src, w);
  const db = { ref: p => ({ on: (t, f) => f({ val: () => o.offset || 0 }), once: () => o.silent ? new Promise(() => {}) : Promise.resolve({ val: () => p in marks ? marks[p] : null }) }) };
  return { F: w.TPFresh, check: u => w.TPFresh.check(db, u) }; }
const ch = a => Object.assign({ h: ["1-1"], r: ["1-1"] }, a ? { a } : {});
const past = (skew = 0) => ({ thirteenPages: JSON.stringify({ v: 4, o: "A", t: "korean", p: 50, s: { korean: { 0: ch(), 1: ch(T - H - skew), 2: ch(T + H - skew) } } }),
  heavenlyExamBuddy: JSON.stringify({ v: 2, pct: 30, states: { niv2011: { 0: { h: [], r: [] } } } }),
  "tpWordsPending:t1": JSON.stringify({ stats: 90, trackers: 90, owner: "A" }), "tpWordsPending:t2": JSON.stringify({ stats: 5, trackers: 5, owner: "A", at: T + H - skew }), "tpWordsPending:t3": JSON.stringify({ stats: 7, trackers: 7, owner: "guest" }),
  "tpWordsRevealed:A": "5200", "tpWordsRevealed:guest": "12", "tp_pb|Rv 1|typing": JSON.stringify({ pct: 100, ms: 1 }), "tp_pb|Rv 2|typing": JSON.stringify({ pct: 90, ms: 1, at: T + H - skew }),
  stWholeKeep: JSON.stringify({ o: "A", at: T - H - skew }), rrgAccountCache: JSON.stringify({ profile: { username: "Ann" }, stats: { gamesPlayed: 9 }, savedAt: T - H - skew }),
  tp_theme: "dark", tp_lang: "ko", rrgGuestReview: "{}", rrgGuestGoals: "{}", tp_acct_stSetup: "{}", rrgGuestProfile: "{}", thirteenPagesKbHint: "done" });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  { const l = store(past()), p = page(l, {}); check("no mark: it answers no", await p.check("A") === 0); check("no mark: nothing on the device is touched", same(l.m, past())); check("no mark: nothing is old", !p.F.old(1) && !p.F.old(undefined) && !p.F.hear("A", null) && same(l.m, past())); }
  for (const skew of [0, 5 * H, -5 * H]){ const n = skew ? "clock " + (skew > 0 ? "slow" : "fast") + ": " : ""; // the device's own clock is wrong by hours
    const l = store(past(skew)), p = page(l, { "users/A/freshStart": T }, { offset: skew }); check(n + "the first meeting cleans", await p.check("A") === T);
    const o = JSON.parse(l.m.thirteenPages); check(n + "Origin: older chapters go, the later one stays", same(Object.keys(o.s.korean), ["2"])); check(n + "Origin: its settings stay", o.t === "korean" && o.p === 50 && o.o === "A");
    check(n + "words not sent: the old go, the new and a guest's stay", !l.m["tpWordsPending:t1"] && !!l.m["tpWordsPending:t2"] && !!l.m["tpWordsPending:t3"]);
    check(n + "bests: the old go, the new stay", !l.m["tp_pb|Rv 1|typing"] && !!l.m["tp_pb|Rv 2|typing"]); check(n + "a half-played passage goes", !l.m.stWholeKeep); check(n + "remembered numbers go, the name stays", same(JSON.parse(l.m.rrgAccountCache).stats, null) && JSON.parse(l.m.rrgAccountCache).profile.username === "Ann");
    check(n + "look, language, game setup and a guest's things stay", ["tp_theme", "tp_lang", "rrgGuestReview", "rrgGuestGoals", "tp_acct_stSetup", "rrgGuestProfile", "thirteenPagesKbHint", "tpWordsRevealed:guest"].every(k => l.m[k] === past(skew)[k]));
    const after = JSON.stringify(l.m), q = page(l, { "users/A/freshStart": T }, { offset: skew }); check(n + "the next page finds nothing to do", await q.check("A") === 0 && JSON.stringify(l.m) === after); check(n + "nor does its listener", q.F.hear("A", T) === false); }
  { const l = store(past()); l.m.tp_fresh = String(T); const o = JSON.parse(l.m.thirteenPages); o.s.korean = { 5: ch() }; l.m.thirteenPages = JSON.stringify(o); const p = page(l, { "users/A/freshStart": T }); await p.check("A"); check("once per browser: what comes later is never cleaned again, whatever its time says", !!JSON.parse(l.m.thirteenPages).s.korean[5]); }
  { const l = store(past()), p = page(l, {}); await p.check("A"); check("it happens under an open page: the page is told, once", p.F.hear("A", T) === true && p.F.hear("A", T) === false && !l.m.stWholeKeep); const two = page(l, {}); await two.check("A"); check("a second open tab is told too", two.F.hear("A", T) === true); }
  { const l = store(past()), p = page(l, {}, { silent: true, now: true }); check("no answer: the page goes on", await p.check("A") === 0); check("and hears it later", p.F.hear("A", T) === true); const again = page(l, {}, { silent: true, now: true }); await again.check("A"); check("but never draws itself again and again", again.F.hear("A", T) === false); }
  { const l = store({ thirteenPages: "not json", "tp_pb|x|typing": "{", tpWordsPending: "3" }), p = page(l, { "users/A/freshStart": T }); check("broken copies don't stop it", await p.check("A") === T); for (const bad of ["x", -1, {}, true, NaN]) check("a mark that is no moment does nothing: " + String(bad), page(l, {}).F.hear("A", bad) === false); }

  // ── The pages ask before they offer ──
  const load = app.slice(app.indexOf("async function rrgLoadAccount"), app.indexOf("// ── Account slots")); check("hub: asked before the account's listeners", load.indexOf("TPFresh.check(db, uid)") > 0 && load.indexOf("await fresh;") < load.indexOf("rrgAttachUserListeners();"));
  const gate = org.slice(org.indexOf("TPFresh.check(db, uid).then")); ["scheduleFlush(0)", "tpAdoptAccountOrigin()", 'child("wordsRevealed")', "/originProgress", "/achievements", "statsRef = db"].forEach(k => check("Origin: only after the answer: " + k, gate.indexOf(k) > 0 && org.lastIndexOf(k, org.indexOf("TPFresh.check(db, uid).then")) < org.indexOf("tpAuth().onAuthStateChanged")));
  check("Origin: nothing saved to the account before the answer", /if \(!uid \|\| !tpFreshKnown \|\| !tpOrgHeard\) return;/.test(org)); check("Origin: badges wait while the old ones are vanishing", /tpAchPending\[id\] \|\| Date\.now\(\) < tpHoldTill/.test(org) && (org.match(/tpGone\(/g) || []).length === 4);
  check("Origin: every chapter carries its time", !/revealedSet:new Set\(\)\}/.test(org) && /s\.at=Date\.now\(\)/.test(org) && /a:allStates\[tk\]\[ci\]\.at/.test(org));
  check("a best and a half-played passage carry theirs", /ms: lastRoundDurationMs, at: Date\.now\(\)/.test(read("fast-victorious.html")) && /playAt, at: Date\.now\(\)/.test(read("stamp.html")));
  const files = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)), pages = files.filter(f => /\.html$/.test(f) && /leave-seat\.js/.test(read(f)));
  check("every page with a sign-in loads it before the shared script", pages.length >= 11 && pages.every(f => { const s = read(f), i = s.indexOf('src="fresh.js'); return i > s.indexOf('src="leave-seat.js') && (s.indexOf('src="app-common.js') < 0 || i < s.indexOf('src="app-common.js')); }));
  check("switched off: nothing in the site writes the mark", files.every(f => !/freshStart"?\)?\s*\.(set|update|transaction)|freshStart['"]?\s*[\]:]/.test(read(f))));

  // ── What an account holds: sorted by a person. New here? Decide, then add it to the reset script too. ──
  const GOES = ["achievements", "stats", "trackers", "originProgress", "house", "ghosts"], STAYS = ["profile", "friends", "friendRequests", "invites", "blocked", "prefs", "freshStart", "seat", "lists", "stickers"], PREFS = ["theme", "lang", "music", "musicFor", "appIcon", "bell", "tips", "housePane", "homeRoom", "sfx", "showAchievements", "showStatus", "onlineStatus", "deviceNotifications", "origin", "fvBest", "backdrop", "fvSetup", "stSetup", "studyCursors", "whereSetup", "ghost", "reviews", "worldVerses", "worldGuideMet", "worldPostieMet", "worldCoachMet", "worldRaceMet", "worldFolkMet", "worldSpot", "see", "feel"];
  let seen = 0; files.forEach(f => { for (const m of read(f).matchAll(/["'`]users\/["'`] \+ [^"'`]{1,40} \+ ["'`]\/([A-Za-z]+)(?:\/([A-Za-z]+))?/g)){ seen++; check(f + ": users/…/" + m[1] + " is sorted", GOES.concat(STAYS).includes(m[1])); if (m[1] === "prefs" && m[2]) check(f + ": prefs/" + m[2] + " is sorted", PREFS.includes(m[2])); }
    for (const m of read(f).matchAll(/(?:rrgSetupMemory|rrgWatchPref|rrgSavePref|rrgPrefSet)\("([A-Za-z]+)/g)) check(f + ": the choice " + m[1] + " is sorted", PREFS.includes(m[1])); });
  // The choices whose name stands in a constant, and the places a file reaches through its own db("..."): the four above and the stickers had slipped through (Dec 29)
  let named = 0; files.forEach(f => { const src = read(f); for (const m of src.matchAll(/(?:rrgSetupMemory|rrgWatchPref|rrgSavePref|rrgPrefSet|rrgPrefAdopt)\(([A-Z][A-Z_]*)\b/g)){ const v = (src.match(new RegExp("\\b" + m[1] + "\\s*=\\s*[\"']([A-Za-z]+)[\"']")) || [])[1]; named++; check(f + ": the choice in " + m[1] + " (" + v + ") is sorted", PREFS.includes(v)); }
    if (/function db\(p\)\{ return RRG\._db\.ref\("users\/"/.test(src)) for (const m of src.matchAll(/\bdb\("([A-Za-z]+)/g)){ named++; check(f + ": users/…/" + m[1] + " is sorted", GOES.concat(STAYS).includes(m[1])); } });
  // A name in another file's hands (TPSpot.NAME), or put behind "/prefs/": the spot in the world had slipped through (Dec 30)
  const after = (src, name, at) => { const all = [...src.slice(0, at).matchAll(new RegExp("\\b" + name + "\\s*=\\s*[\"']([A-Za-z]+)[\"']", "g"))]; return (all.pop() || [])[1]; }; let far = 0;
  files.forEach(f => { const src = read(f); for (const m of src.matchAll(/(?:rrgSetupMemory|rrgWatchPref|rrgSavePref|rrgPrefSet|rrgPrefAdopt)\((\w+)\.(\w+)/g)){ far++; const home = files.map(read).find(s => s.includes("window." + m[1] + " = ")) || "", i = home.indexOf("window." + m[1] + " = "), c = (new RegExp("\\b" + m[2] + ": (\\w+)").exec(home.slice(i)) || [])[1], v = after(home, c, home.indexOf(m[2] + ": " + c, i)); check(f + ": the choice in " + m[1] + "." + m[2] + " (" + v + ") is sorted", PREFS.includes(v)); }
    for (const m of src.matchAll(/\/prefs\/["'] ?\+ ?([A-Z][A-Z_]*)\b/g)){ far++; const v = after(src, m[1], m.index); check(f + ": prefs/ + " + m[1] + " (" + v + ") is sorted", PREFS.includes(v)); } });
  check("and those", far >= 2);
  check("those were found too", named > 12);
  // The names inside a profile: users/<uid>/profile/<name>. They stay (name, avatar, friends' stickers …) or go (what others see of My house, one's part in the week's job): the reset script has the same lists
  const P_STAYS = ["username", "displayName", "avatarId", "description", "friendCode", "look", "gifts", "got", "createdAt", "showStatus", "showAchievements", "showLiveCounter", "showCounters", "showVerses", "showWords"], P_GOES = ["home", "waves", "jobs"]; let inP = 0;
  files.forEach(f => { for (const m of read(f).matchAll(/["'\/]profile\/([A-Za-z]+)["'\/]/g)){ if (/\.(html|js|css|svg|webp|png)/.test(m[0])) continue; inP++; check(f + ": profile/" + m[1] + " is sorted", P_STAYS.concat(P_GOES).includes(m[1])); } }); check("names in a profile were found", inP >= 8);
  P_GOES.forEach(k => check("the device's copy of the profile lets go of " + k, read("fresh.js").includes("delete c.profile." + k + ";")));
  // Whom one has met goes at the new start, and its copy on the device with it: else the page writes it back to the account (Dec 30)
  const FIRSTS = JSON.parse(read("fresh.js").match(/var FIRSTS = (\[[^\]]*\]);/)[1]); PREFS.filter(k => /Met$/.test(k)).forEach(k => check("met once, " + k + ": fresh.js drops the device's copy", FIRSTS.includes(k)));
  { const l = store({}), src = app.slice(app.indexOf("function rrgPrefLocalKey"), app.indexOf("// Which track plays in which activity")), sent = [];      // the page's own lines, with the village open while the reset comes
    const P = new Function("lsGet", "lsSet", "localStorage", "rrgPrefOwed", "SENT", "RRG_PREF_WATCH", "let rrgPrefWatchUid = 'A'; const TPSeat = undefined; " + src + "; rrgSavePref = function(k, v){ SENT.push(k); }; function rrgSavePref(){} return rrgPrefAdopt;")(k => (k in l.m ? l.m[k] : null), (k, v) => { l.m[k] = v; }, { removeItem: k => { delete l.m[k]; } }, () => false, sent, {});
    P("worldGuideMet", true); check("met, taken away while the page is open: forgotten, not written back", P("worldGuideMet", null) === true && !("tp_acct_worldGuideMet" in l.m) && !sent.length);
    l.m.tp_acct_worldPostieMet = "true"; P("worldPostieMet", null); check("met as a guest, then a first sign-in: the account is told", sent.join() === "worldPostieMet"); P("see", "friends"); P("see", null); check("a choice still goes back to the account", sent.join() === "worldPostieMet,see"); }
  { const l = store(past()); FIRSTS.forEach(k => l.m["tp_acct_" + k] = "true"); l.m.tp_acct_worldVerses = '{"m":"all"}'; await page(l, { "users/A/freshStart": T }).check("A"); check("nobody met yet, the choice of verses stays", FIRSTS.every(k => !l.m["tp_acct_" + k]) && !!l.m.tp_acct_worldVerses); }
  // Where one stood in 13 Overworld: from before the reset it is nobody's, on no page, whoever writes it back; what one walks afterwards stays
  { const SPOT = "tp_sq_at", s = t => ({ in: "village", p: "", x: 50, z: 60, q: 1, r: 0, t, u: "A" }), i = read("leave-seat.js").indexOf("window.TPSpot = "), cut = read("leave-seat.js").slice(i, read("leave-seat.js").indexOf("})();", i) + 5);
    const l = store({ [SPOT]: JSON.stringify(s(T - H)) }); await page(l, { "users/A/freshStart": T }).check("A"); check("the spot from before goes from the device", !l.m[SPOT]); const l2 = store({ [SPOT]: JSON.stringify(s(T + H)) }); await page(l2, { "users/A/freshStart": T }).check("A"); check("one from after it stays", !!l2.m[SPOT]);
    const world = () => { const st = {}, puts = [], w = { TPConn: { serverNow: () => w.t }, t: T - H, TPFresh: { moment: () => w.at }, at: 0 }; new Function("window", "TPConn", "TPFresh", "json", "put", "who", "db", "seen", "settled", "plainWeb", cut)(w, w.TPConn, w.TPFresh, k => st[k] ? JSON.parse(st[k]) : null, (k, v) => { if (v) st[k] = v; else delete st[k]; }, () => "A", {}, { uid: "A", token: "t" }, () => Promise.resolve(), () => (a, b, v) => { puts.push(v); return Promise.resolve({ ok: true }); }); return { w, st, puts, S: w.TPSpot }; };
    const a = world(); a.S.keep(s(0)); a.S.send(); a.S.hear(a.puts[0]); a.S.hear(null); check("taken away under an open page: forgotten, not written back", !a.S.get() && a.puts.length === 1 && !a.st[SPOT]);
    const b = world(); b.S.hear(s(T - H)); check("there before", b.S.get().x === 50); b.w.at = T; b.w.t = T + 9; check("from before the reset: nobody's", b.S.get() === null); b.S.hear(s(T - H)); check("also when a slow page has written it back", b.S.get() === null); b.S.keep(s(0)); check("walked afterwards: that counts", b.S.get().t === T + 9);
    const c = world(); c.S.rest(); c.S.keep(s(0)); check("in the moment before the page is drawn anew nothing is kept", !c.st[SPOT] && c.S.send() === false); }
  // What others see of My house: whatever lookOf hands out goes from the device's copy as well (the reset script's LOOK is the same list)
  const looks = [...new Set([...read("shells.js").match(/function lookOf\(h, avatarId\)\{[\s\S]*?return look;/)[0].matchAll(/\blook\.([a-z]+) =/g)].map(m => m[1]))]; check("what one wears: " + looks.join(", "), looks.length >= 6 && looks.includes("skin") && looks.every(k => read("fresh.js").includes("delete l." + k + ";")));
  // What a page keeps on the device for one account ("name|" + the account): it goes, or it is here with its reason
  const KEPT = { "tp_lists": "one's own Impostor words", "tp_stickers": "what friends left on the walls", "tp_of": "whose the copies are", "tp_face": "drawn faces, by what they wear", "tp_board_pic": "the picture one took for one's own board" }, gone = read("fresh.js").slice(read("fresh.js").indexOf("function clean()"), read("fresh.js").indexOf("function met()")), keys = new Set(files.filter(f => f !== "fresh.js").flatMap(f => [...read(f).matchAll(/["'](tp_[a-z_]+)\|/g)].map(m => m[1])));
  check("the device's copies were found", keys.size >= 12); keys.forEach(k => check("on the device: " + k + "| is sorted", !!KEPT[k] || gone.includes('"' + k + "|") || gone.includes('each("' + k + '"')));
  { const l = store(past()); ["tp_world_due|", "tp_world_met|", "tp_world_rv|", "tp_tree_due|", "tp_quest|", "tp_reef|", "tp_verses_plan|", "tp_jobs|"].forEach(k => { l.m[k + "A"] = "[1]"; l.m[k + "guest"] = "[2]"; }); l.m["tp_stickers|A"] = "{}"; l.m["tp_lists|A"] = "{}"; l.m.rrgAccountCache = JSON.stringify({ profile: { username: "Ann", look: { eye: "green", skin: "s-koala-sun", col: "c-koala-sky" } }, savedAt: T - H });
    await page(l, { "users/A/freshStart": T }).check("A"); check("the world: the account's goes, a guest's, the stickers and own lists stay", Object.keys(l.m).filter(k => /^tp_(world|tree|quest|reef|verses|jobs)/.test(k)).every(k => /\|guest$/.test(k)) && Object.keys(l.m).filter(k => /\|guest$/.test(k)).length === 8 && !!l.m["tp_stickers|A"] && !!l.m["tp_lists|A"]);
    check("the skin colour goes with the rest of the look, the eyes stay", same(JSON.parse(l.m.rrgAccountCache).profile.look, { eye: "green" })); }
  check("the places were found", seen > 60);
  console.log("check-v22000: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
