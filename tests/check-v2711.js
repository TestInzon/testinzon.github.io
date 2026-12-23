// check-v2711 — Add account never lands on Home by booting a leftover
// session (v2.71.1).
// Root cause (the owner, 23 Dec 2026: on mobile, "Add / switch account" then
// "Add account" sometimes went to the Home page): beginAddAccount chose
// the first slot NOT IN THE REGISTRY, without asking that slot's own
// Auth. A slot can still hold a saved session with no registry entry
// (an "orphan"): the uid dedupe in rrgAccountsUpsert signed the old slot
// out with a bare signOut() on a just-initialised instance, which can
// run before the saved session has loaded and do nothing. The sign-in
// page then booted that already-signed-in account, judged the add
// complete and went straight to Home (switching accounts silently).
// Fails if: Add account hands over a slot that still holds a session;
// a slot that will not empty is used anyway; the uid dedupe signs out
// without waiting for the session to load; the sign-in page in add mode
// loads an account that is already listed in another slot; Settings
// does not await the add; the new message is missing in English or
// Korean; any slot sign-out bypasses the verified helper.
// node tests/check-v2711.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const tick = () => new Promise(r => setTimeout(r, 5));

// A fake Firebase whose named instances restore their saved session
// ASYNCHRONOUSLY, like the real SDK: before the restore, currentUser is
// null and signOut() does nothing (the race that made orphans).
function fakeFirebase(saved, stubborn){
  const apps = [], auths = {}, log = [];
  function mkAuth(name){
    const a = { name, currentUser: null, restored: false, cbs: [] };
    setTimeout(function(){
      a.restored = true; a.currentUser = saved[name] || null;
      a.cbs.slice().forEach(cb => cb(a.currentUser));
    }, 1);
    a.onAuthStateChanged = function(cb){
      a.cbs.push(cb);
      if (a.restored) setTimeout(() => { if (a.cbs.indexOf(cb) !== -1) cb(a.currentUser); }, 0);
      return function(){ a.cbs = a.cbs.filter(x => x !== cb); };
    };
    a.signOut = function(){
      log.push(name + (a.restored ? ":signOut" : ":signOut-too-early"));
      if (a.restored && !(stubborn && stubborn[name])){
        a.currentUser = null; saved[name] = null;
        setTimeout(() => a.cbs.slice().forEach(cb => cb(null)), 0);
      }
      return Promise.resolve();
    };
    a.isSignInWithEmailLink = () => false;
    return a;
  }
  const fb = {
    apps,
    initializeApp(cfg, name){ const app = { name: name || "[DEFAULT]" }; apps.push(app); return app; },
    auth(app){ const n = app ? app.name : "[DEFAULT]"; return auths[n] || (auths[n] = mkAuth(n)); },
    database(){ const ref = () => ({ on(){}, off(){}, once: () => Promise.resolve({ val: () => null, exists: () => false }), set: () => Promise.resolve(), update: () => Promise.resolve(), remove: () => Promise.resolve(), transaction: () => Promise.resolve({ committed: true }), onDisconnect: () => ({ set: () => Promise.resolve(), remove: () => Promise.resolve(), cancel: () => Promise.resolve() }), push: () => ({ key: "k" }), child: ref, orderByChild: ref, equalTo: ref, limitToLast: ref }); return { ref }; }
  };
  fb.auth.GoogleAuthProvider = function(){};
  return { fb, auths, log };
}
function makeCtx(opts){
  const store = Object.assign({}, opts.store || {});
  const el = () => ({ style:{}, classList:{ add(){}, remove(){}, toggle(){}, contains(){ return false; } }, setAttribute(){}, getAttribute(){ return null; },
    addEventListener(){}, appendChild(){}, querySelector(){ return null; }, querySelectorAll(){ return []; }, innerHTML:"", textContent:"" });
  const doc = { documentElement: el(), body: el(), head: el(), getElementById(){ return null; }, querySelector(){ return null; }, querySelectorAll(){ return []; },
    createElement(){ return el(); }, addEventListener(){}, readyState: "loading", fonts: null, cookie: "", prerendering: false };
  const F = fakeFirebase(opts.saved || {}, opts.stubborn);
  const pathname = opts.pathname || "/settings.html";
  const ctx = { console: { log(){}, warn(){}, error(){} }, setTimeout, clearTimeout, setInterval: () => 0, clearInterval(){}, Date, Math, JSON, Promise, URLSearchParams,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem(){}, removeItem(){} }, navigator: { language: "en", onLine: true },
    location: { search: "", href: "https://testinzon.github.io" + pathname, pathname, hostname: "testinzon.github.io" },
    document: doc, matchMedia: () => ({ matches: false, addEventListener(){} }), requestAnimationFrame: () => 0, CustomEvent: function(){}, addEventListener(){}, innerWidth: 390,
    firebase: F.fb };
  ctx.window = ctx; ctx.__goes = []; ctx.__rrgTestGo = u => ctx.__goes.push(u);
  vm.createContext(ctx);
  for (const f of ["icons.js", "translations-niv2011.js", "translations-niv1984.js", "translations-korean.js", "firebase-config.js", "app-common.js"]){
    vm.runInContext(read(f), ctx, { filename: f });
  }
  return { ctx, store, F };
}
const reg = list => JSON.stringify(list);
const X = { uid: "uX", email: "x@example.org" }, B = { uid: "uB", email: "b@example.org" };

(async function(){
  // 1. The reported journey: TesterB active in slot 0, an orphan session
  //    (another account) in slot 1 with no registry entry.
  {
    const { ctx, store, F } = makeCtx({ store: { tp_accounts: reg([{ slot: 0, uid: "uB", email: "b@example.org" }]) }, saved: { acct1: X } });
    const res = await vm.runInContext("RRG.beginAddAccount()", ctx);
    check("1: Add account succeeds", res && res.ok === true);
    check("1: the add uses slot 1", res && res.slot === 1 && store.tp_add_slot === "1");
    check("1: slot 1's leftover session was signed out before handing over", F.auths.acct1 && F.auths.acct1.currentUser === null && F.log.indexOf("acct1:signOut") !== -1);
    check("1: the sign-out waited for the saved session (never too early)", F.log.every(l => l.indexOf("too-early") === -1));
    check("1: it goes to the sign-in page, not Home", ctx.__goes.length === 1 && ctx.__goes[0] === "index.html");
  }
  // 2. A slot that will not empty is skipped, never handed over.
  {
    const { ctx, store } = makeCtx({ store: { tp_accounts: reg([{ slot: 0, uid: "uB" }]) }, saved: { acct1: X }, stubborn: { acct1: true } });
    const res = await vm.runInContext("RRG.beginAddAccount()", ctx);
    check("2: a stuck slot 1 is skipped for slot 2", res && res.ok && res.slot === 2 && store.tp_add_slot === "2");
  }
  // 3. No slot can be emptied: no hand-over, a message in English and Korean.
  {
    const saved = { acct1: X, acct2: X, acct3: X, acct4: X };
    const { ctx, store } = makeCtx({ store: { tp_accounts: reg([{ slot: 0, uid: "uB" }]) }, saved, stubborn: { acct1: 1, acct2: 1, acct3: 1, acct4: 1 } });
    const res = await vm.runInContext("RRG.beginAddAccount()", ctx);
    check("3: nothing usable → not ok, no flag, no navigation", res && res.ok === false && !store.tp_add_slot && ctx.__goes.length === 0);
    check("3: the message says what happened", res && typeof res.msg === "string" && res.msg.length > 10 && res.msg.indexOf("acct.") === -1);
  }
  // 4. The uid dedupe waits for the displaced slot's session (the orphan source).
  {
    const { ctx, F } = makeCtx({ store: { tp_accounts: reg([{ slot: 0, uid: "uB" }, { slot: 1, uid: "uX" }]) }, saved: { acct1: X } });
    vm.runInContext("RRG._slot = 2; RRG.user = { uid: 'uX', email: 'x@example.org' }; RRG.profile = { username: 'Xer' }; RRG.refreshActiveAccountEntry();", ctx);
    for (let i = 0; i < 10; i++) await tick();
    const list = JSON.parse(vm.runInContext("JSON.stringify(RRG.accountsList())", ctx));
    check("4: the account now lives only in slot 2", list.filter(e => e.uid === "uX").map(e => e.slot).join() === "2");
    check("4: the displaced slot 1 is really signed out", F.auths.acct1 && F.auths.acct1.currentUser === null);
    check("4: never signed out before its session loaded", F.log.every(l => l.indexOf("too-early") === -1));
  }
  // 5. Add mode boot on the sign-in page: the add slot holds an account
  //    that is already listed in another slot → signed out, not loaded,
  //    and the other slot is left alone.
  {
    const { ctx, store, F } = makeCtx({ pathname: "/index.html",
      store: { tp_accounts: reg([{ slot: 0, uid: "uB" }]), tp_add_slot: "1" }, saved: { "[DEFAULT]": B, acct1: B } });
    vm.runInContext("RRG.init()", ctx);
    for (let i = 0; i < 10; i++) await tick();
    check("5: the sign-in page booted the add slot", vm.runInContext("RRG._slot", ctx) === 1);
    check("5: the leftover copy of the active account was signed out of the add slot", F.auths.acct1.currentUser === null);
    check("5: no account is shown as signed in, so the page offers sign-in (not Home)", vm.runInContext("RRG.ready === true && RRG.user === null", ctx));
    check("5: the active account's entry and session are untouched", JSON.parse(store.tp_accounts).some(e => e.slot === 0 && e.uid === "uB") && !F.auths["[DEFAULT]"]);
    check("5: the add flag is still set (still adding)", store.tp_add_slot === "1");
  }
  // 6. A genuine new account in the add slot (not listed elsewhere) still loads.
  {
    const { ctx, F } = makeCtx({ pathname: "/index.html",
      store: { tp_accounts: reg([{ slot: 0, uid: "uB" }]), tp_add_slot: "1" }, saved: { acct1: X } });
    vm.runInContext("RRG.init()", ctx);
    for (let i = 0; i < 4; i++) await tick();
    check("6: a new account signed into the add slot is kept", F.auths.acct1.currentUser && F.auths.acct1.currentUser.uid === "uX" && F.log.length === 0);
  }
  // 7. Sweep (static): every slot sign-out goes through the verified
  //    helper; Settings awaits the add; strings in both languages.
  const app = read("app-common.js");
  const bare = app.split("\n").map((l, i) => [i + 1, l]).filter(([, l]) => /rrgSlotApp\([^)]*\)\)\.signOut\(/.test(l));
  check("7: no bare signOut() on a slot instance" + (bare.length ? " (lines " + bare.map(b => b[0]).join(", ") + ")" : ""), !bare.length);
  check("7: removeAccount uses the verified helper", /RRG\.removeAccount = async function[\s\S]{0,300}rrgSlotSignOutVerified\(slot\)/.test(app));
  check("7: beginAddAccount is async and checks each slot", /RRG\.beginAddAccount = async function[\s\S]{0,900}await rrgSlotSignOutVerified\(i\)/.test(app));
  // v2.73.1: the Add account button moved to the Account page.
  const settings = read("account.html");
  check("7: the Account page awaits beginAddAccount", /await RRG\.beginAddAccount\(\)/.test(settings) && !/[^t] RRG\.beginAddAccount\(\)/.test(settings.replace(/await RRG\.beginAddAccount\(\)/g, "")));
  check("7: acct.addNotReady has English and Korean", /"acct\.addNotReady":\s*\{ en: "[^"]+", ko: "[^"]*[\uac00-\ud7a3][^"]*" \}/.test(app));
  console.log("check-v2711: " + pass + "/" + (pass + fail));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  harness crashed: " + (e && e.stack || e)); console.log("check-v2711: " + pass + "/" + (pass + fail + 1)); process.exit(1); });
