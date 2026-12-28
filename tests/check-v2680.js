// check-v2680 — the rest of a signed-in player's choices follow them (v2.68.0).
// The owner, 23 Dec 2026: "the user's settings and account preferences and
// stats and all that should carry on across all devices… whether
// they're on the test client or on Live client"; "yes and friends of
// course. review progress too."
// Found by the audit: the last game setup (both games) was not kept
// anywhere, not even on the device; Fast & Victorious's hide %,
// personal bests and solo Live score counter, and 13 Pages Origin's
// reading state, were kept on the device only. Switching the language
// also dropped a chosen passage back to chapter 1 (buildSelectors
// rebuilt the chapter lists without keeping the choice).
// Fix: rrgSetupMemory / rrgWatchPref (app-common.js) keep each choice
// on the device and, signed in, at users/<uid>/prefs/<key> (the node
// only its owner can read — no new rule); Origin syncs its save in
// parts; Settings says what follows the account (English and Korean).
// Fails if: a key in a setup's read() is not put back by its apply();
// a control's change is not watched; a setup is put back while a room
// or a join owns the controls; the account's copy overrides what the
// player just changed; personal bests don't merge both ways; Origin's
// account copy loses a chapter or invents one; a rebuild drops the
// chosen chapter; the Settings note is missing in either language;
// any of it would need a rule change.
// node tests/check-v2680.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function fn(src, name){ const i = src.indexOf("function " + name + "("); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); }
const app = read("app-common.js"), fv = read("fast-victorious.html"), st = read("stamp.html"), org = read("origin.html"), set = read("settings.html");

// ── No rule change needed: everything lives under prefs ──
const rules = JSON.parse(read("database.rules.json")).rules.users.$uid;
check("prefs is still owner-read only, and the only read under users/<uid> this adds", rules[".read"] === "auth != null && auth.uid === $uid" && !rules.prefs);
["fvSetup", "stSetup", "fvBest"].forEach(k => check("'" + k + "' is a prefs key", new RegExp('"' + k + '[/"]').test(fv + st)));
check("Origin syncs under prefs/origin", /"\/prefs\/origin"\)\.(update|once)/.test(org));

// ── The shared machinery ──
function hub(){
  const ls = {}, writes = [], listeners = [];
  const c = {
    lsGet: k => (k in ls ? ls[k] : null), lsSet: (k, v) => { ls[k] = String(v); },
    RRG: { user: { uid: "U1" }, _listeners: [], _db: { ref: p => ({ set: v => { writes.push([p, JSON.parse(JSON.stringify(v))]); return { catch(){} }; }, on(){}, off(){} }) } },
    rrgListen: (ref, cb) => listeners.push(cb),
    setTimeout: f => { f(); return 1; }, clearTimeout(){},
    document: { addEventListener(){} }, Event: function(t){ this.type = t; },
    JSON, Array, String, Object
  };
  const src = app.slice(app.indexOf("const RRG_PREF_WATCH"), app.indexOf("// The account's stored music / sound-effect choices"));
  vm.runInNewContext(src + "\n" + fn(app, "rrgSavePref") + "\n" + fn(app, "rrgPrefOwed") + ";this.W=RRG_PREF_WATCH;this.mem=rrgSetupMemory;this.get=rrgPrefGet;this.attach=rrgPrefAttachAll;", c);
  return { c, ls, writes };
}
{
  const h = hub();
  function el(){ const l = {}; return { addEventListener: (e, f) => { l[e] = f; }, fire: e => l[e] && l[e]() }; }
  const ctl = el();
  let shown = { a: 1 }, applied = [], allow = true;
  h.ls.tp_acct_demo = JSON.stringify({ a: 7 });
  h.c.mem("demo", { read: () => shown, apply: v => { applied.push(v); shown = v; ctl.fire("change"); }, canApply: () => allow, watch: [[ctl, "change"]] });
  check("the saved setup comes back on load", applied.length === 1 && applied[0].a === 7);
  check("putting it back is not taken as the player's change", h.writes.length === 0);
  h.c.W.demo({ a: 9 });
  check("the account's copy is put back when the player has changed nothing", shown.a === 9 && JSON.parse(h.ls.tp_acct_demo).a === 9);
  shown = { a: 3 }; ctl.fire("change");
  check("a change is kept on the device and saved to the account", JSON.parse(h.ls.tp_acct_demo).a === 3 && h.writes.some(w => w[0] === "users/U1/prefs/demo" && w[1].a === 3));
  h.writes.length = 0; h.c.W.demo({ a: 11 });
  check("after a change on this visit the account's older copy does not override it", shown.a === 3 && JSON.parse(h.ls.tp_acct_demo).a === 3 && h.writes.some(w => w[1].a === 3));
  h.writes.length = 0; h.c.W.demo(null);
  check("an account with no copy takes the device's", h.writes.length === 1 && h.writes[0][1].a === 3);
  const h2 = hub(); h2.ls.tp_acct_demo = JSON.stringify({ a: 5 }); let put = 0;
  h2.c.mem("demo", { read: () => ({}), apply: () => { put++; }, canApply: () => false, watch: [] });
  h2.c.W.demo({ a: 6 });
  check("nothing is put back while a room or a join owns the controls", put === 0);
  const h3 = hub(); h3.c.RRG.user = null; const c3 = el();
  h3.c.mem("demo", { read: () => ({ a: 2 }), apply(){}, canApply: () => true, watch: [[c3, "change"]] });
  c3.fire("change");
  check("a guest's setup stays on the device", h3.writes.length === 0 && JSON.parse(h3.ls.tp_acct_demo).a === 2);
}
check("watched keys are attached on sign-in", /rrgPrefAttachAll\(db, uid\);/.test(app));
check("sign-out forgets the signed-in uid", /RRG\._listeners = \[\];\n  rrgPrefWatchUid = null;/.test(app));
check("the helpers never name RRG at the top level (TDZ)", !/^\s*RRG\./m.test(app.slice(app.indexOf("const RRG_PREF_WATCH"), app.indexOf("// The account's stored music / sound-effect choices"))));

// ── Each game: what is read is put back, and every control is watched ──
function setupBlock(src, key){
  const i = src.indexOf('rrgSetupMemory("' + key + '"'); if (i < 0) return "";
  return src.slice(i, src.indexOf("\n});", i));
}
[["fast-victorious.html", fv, "fvSetup", ["versionSel", "chapterSel", "endChapterSel", "fromSel", "toSel", "passSourceChosen", "passSourceRandom", "hidePctRange", "soloRoundsRange", "mpRoundsRange", "soloLiveCounter"]],
 ["stamp.html", st, "stSetup", ["versionSel", "chapterSel", "endChapterSel", "fromSel", "toSel", "stHideRange", "stRoundsRange", "stLenModes", "stKindModes"]]].forEach(function(g){
  const b = setupBlock(g[1], g[2]);
  check(g[0] + ": has a setup memory", !!b);
  const readPart = b.slice(b.indexOf("read:"), b.indexOf("apply:"));
  const applyPart = b.slice(b.indexOf("apply:"), b.indexOf("canApply:"));
  const keys = (readPart.match(/\b(\w+):/g) || []).map(s => s.slice(0, -1)).filter(k => k !== "read" && k !== "return");
  check(g[0] + ": the setup reads at least 8 choices", keys.length >= 8);
  keys.forEach(k => check(g[0] + ": '" + k + "' is put back", new RegExp("\\bv\\." + k + "\\b").test(applyPart + (k === "pct" && /stHidePick\(v\)/.test(applyPart) ? fn(g[1], "stHidePick") : ""))));
  g[3].forEach(id => check(g[0] + ": changes to #" + id + " are watched", new RegExp('\\["' + id + '", "(change|input|click)"\\]').test(b)));
  check(g[0] + ": not put back in a room or a join", /mpState\.active\) return false/.test(b) && /code=/.test(b) && /rrgSessionGet\(\)/.test(b));
  check(g[0] + ": a rebuild keeps the chosen chapters", /const keepFrom = chSel\.value, keepTo = endSel\.value;/.test(fn(g[1], "buildSelectors")));
});

// ── Personal bests merge both ways ──
{
  const ls = {}, writes = [];
  const localStorage = { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, key: i => Object.keys(ls)[i], get length(){ return Object.keys(ls).length; } };
  let watcher = null;
  const c = { TPSeat: { claim(){} }, localStorage, rrgSavePref: (k, v) => writes.push([k, v]), rrgWatchPref: (k, f) => { if (k === "fvBest") watcher = f; }, JSON, Object, encodeURIComponent, decodeURIComponent };
  const i = fv.indexOf("function sdPbBetter("), j = fv.indexOf('\nRRG.nameField($("mpNameInput")', i);
  vm.runInNewContext(fv.slice(i, j), c);
  ls["tp_pb|Revelation 2:1-3|typing"] = JSON.stringify({ pct: 70, ms: 8000 });
  ls["tp_pb|Revelation 1:1-3|typing"] = JSON.stringify({ pct: 95, ms: 4000 });
  watcher({ "Revelation%201%3A1-3": { pct: 90, ms: 3000 }, "Revelation%203%3A1": { pct: 60, ms: 1000 } });
  check("a better best on the account comes to the device", JSON.parse(ls["tp_pb|Revelation 3:1|typing"]).pct === 60);
  check("a better best on the device goes to the account", writes.some(w => w[0] === "fvBest/Revelation%201%3A1-3" && w[1].pct === 95));
  check("a best the account lacks goes to the account", writes.some(w => w[0] === "fvBest/Revelation%202%3A1-3" && w[1].pct === 70));
  check("the device keeps its better best", JSON.parse(ls["tp_pb|Revelation 1:1-3|typing"]).pct === 95);
  check("a dot in a passage name is safe in a Firebase key", vm.runInNewContext("sdPbAccountKey('Rev. 1:1')", c).indexOf(".") < 0);
}
check("a new best is saved to the account", /localStorage\.setItem\(pbKey,[^\n]*\n[^\n]*\n\s*sdPbSaveAccount\((p\.label|pbName)/.test(fv));

// ── Origin: the account copy round-trips ──
{
  const shell = org.slice(org.indexOf("function tpOrgParts("), org.indexOf("  function tpAdoptAccountOrigin("));
  const c = { JSON, Object, Array };
  vm.runInNewContext(fn(shell, "tpOrgParts") + "\n" + fn(shell, "tpOrgFromAccount") + ";this.parts=tpOrgParts;this.from=tpOrgFromAccount;", c);
  const d = { v: 4, t: "korean", p: 40, ci: 3, lp: { korean: 40 }, wc: true, sm: false, sp: undefined, sw: false, rs: 1.1, el: null,
    s: { korean: { "0": { h: [1, 4], r: [4] }, "3": { h: [2, 9, 11], r: [] } } } };
  const p = c.parts(d);
  check("Origin's parts carry no undefined value (Firebase refuses them)", JSON.stringify(p) === JSON.stringify(JSON.parse(JSON.stringify(p))) && !("sp" in p.set));
  check("Origin writes one part per chapter plus the settings", Object.keys(p).sort().join() === "s/korean/0,s/korean/3,set");
  // What Firebase hands back: numbered chapters as an array with holes, empty lists dropped.
  const back = c.from({ set: p.set, s: { korean: [{ h: [1, 4], r: [4] }, null, null, { h: [2, 9, 11] }] } });
  check("the account copy gives back the same chapters, no more", Object.keys(back.s.korean).join() === "0,3");
  check("a chapter's blanks and reveals come back", back.s.korean["3"].h.join() === "2,9,11" && back.s.korean["3"].r.length === 0 && back.s.korean["0"].r.join() === "4");
  check("Origin's settings come back", back.t === "korean" && back.ci === 3 && back.p === 40 && back.wc === true && back.rs === 1.1);
}
check("Origin saves to the account after every save on the device", /localStorage\.setItem\('thirteenPages',JSON\.stringify\(d\)\);\n[^\n]*\n\s*if\(window\.tpOriginSync\)window\.tpOriginSync\(d\);/.test(org));
check("Origin adopts the account copy on sign-in", /tpAdoptAccountOrigin\(\);  \/\* v2\.68\.0 \*\//.test(org));
check("Origin keeps what the reader changed on this visit", /owes\.forEach\(function\(k\)\{/.test(org) && /if \(!v \|\| !v\.set\)/.test(org));
check("Origin redraws from the adopted copy", /window\.tpOriginReapply=function\(\)\{/.test(org) && /applyZoom\(\);redraw\(\);positionTrack\(\);\n  if\(page\)page\.again\(\);\n\};/.test(org) && /function redraw\(\)\{[^}]*buildAllChapters\(\);\n  updateArrows\(\);updateNav\(\);\n\}/.test(org));

// ── Settings says what follows the account ──
const m = /"set\.followNote":\s*\{ en: "([^"]+)", ko: "([^"]+)" \}/.exec(app);
check("Settings note exists in English and Korean", !!m && /personal bests/.test(m[1]) && /Origin/.test(m[1]) && /개인 최고 기록/.test(m[2]) && /Origin/.test(m[2]));
// v2.73.1: the note moved with the account controls to the Account page.
const acc = read("account.html");
check("the Account page shows the note to a signed-in player", !!m && acc.indexOf('data-i18n="set.followNote">' + m[1] + "</p>") > 0 && acc.indexOf("set.followNote") > acc.indexOf('id="acctMain"'));

console.log("check-v2680: " + pass + "/" + (pass + fail));
if (fail) process.exit(1);
