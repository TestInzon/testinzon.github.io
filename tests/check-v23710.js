// v2.999.0: storage switched off, a plan removed in another tab, the account scripts not loading, a button nobody can see.
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n); };

(async () => {
  // 1. leave-seat.js in a browser that refuses storage: naming the store is what throws
  {
    let told; const w = { addEventListener() {} };
    const c = { window: w, document: { addEventListener() {}, dispatchEvent() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] }, setTimeout() {}, setInterval() {}, clearTimeout() {}, Promise, JSON, Date, CustomEvent: function () {}, console };
    ["localStorage", "sessionStorage"].forEach(k => [w, c].forEach(o => Object.defineProperty(o, k, { configurable: true, get() { throw new Error("storage is off"); } })));
    vm.createContext(c); vm.runInContext(read("leave-seat.js"), c);
    let err = "";
    try { w.TPSeat.watch({ onIdTokenChanged: f => { told = f; }, currentUser: null }, null); told(null); } catch (e) { err = String(e); }
    ok("with storage off the page still learns who is signed in " + err, !!told && !err);
  }
  ok("a store is only ever named inside a try", !/drop\((local|session)Storage/.test(read("leave-seat.js")));

  // 2. a study plan removed elsewhere stays removed
  const goals = (user, had) => {
    const m = { rrgGuestGoals: JSON.stringify({ v: 1, g: had ? { g1: { id: "g1", c1: 1, end: 9, at: 1, other: "kept" } } : {} }) }; const sent = [];
    const store = { getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
    const node = { child: k => k === "id" ? { once: async () => ({ exists: () => had }) } : node, update: async f => { sent.push(f); } };
    const w = { localStorage: store, addEventListener() {} };
    const c = { window: w, document: { addEventListener() {} }, localStorage: store, RRG: { user, ready: true, _db: { ref: () => node } }, Promise, JSON, Object, Date, Math, console };
    vm.createContext(c); vm.runInContext(read("goals.js"), c);
    return { G: w.TPGoals, sent, kept: () => JSON.parse(m.rrgGuestGoals).g };
  };
  const plan = () => ({ id: "g1", c1: 1, end: 9, at: 1 });
  let g = goals(null, false); await g.G.patch(plan(), { done: 5 }); ok("guest: an old tab doesn't bring a removed plan back", !g.kept().g1);
  g = goals(null, true); await g.G.patch(plan(), { done: 5 }); ok("guest: a plan that is there takes the change and keeps the rest", g.kept().g1.done === 5 && g.kept().g1.other === "kept");
  g = goals({ uid: "u" }, false); await g.G.patch(plan(), { done: 5 }); ok("account: nothing is written to a removed plan", !g.sent.length);
  g = goals({ uid: "u" }, true); await g.G.patch(plan(), { done: 5 }); ok("account: the change is saved", g.sent.length === 1 && g.sent[0].done === 5);

  // 3. the scripts for accounts didn't load: a way to try again stands beside the note
  const ix = read("index.html");
  ok("a way to try again on the sign-in page", /id="acctOffAgain" data-i18n="signin\.acctAgain"/.test(ix) && /\$\("acctOffAgain"\)\.classList\.toggle\("hidden", !off\)/.test(ix));
  // 4. the Tab key doesn't stop on a button nobody can see
  const fr = (read("origin.html").match(/\.float-randomise \{[^}]*\}/) || [""])[0];
  ok("Origin's floating button is out of reach while hidden", /visibility: hidden/.test(fr) && /\.float-randomise\.show \{[^}]*visibility: visible/.test(read("origin.html")));
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
