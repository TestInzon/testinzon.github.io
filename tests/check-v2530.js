// check-v2530 — connect to Firebase only when needed; a kind "busy" note
// (v2.53.0). Runs conn.js against a fake clock, page and database.
// node tests/check-v2530.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const src = read("conn.js");

function world(){
  let t = 1e6;
  const timers = [];   // {at, fn, every}
  const win = { listeners: {}, addEventListener(ev, fn){ (this.listeners[ev] = this.listeners[ev] || []).push(fn); } };
  const doc = { hidden: false, listeners: {}, documentElement: { lang: "en" }, body: null,
    addEventListener(ev, fn){ (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    createElement(){ const el = { classList: { s: new Set(), add(c){ this.s.add(c); }, remove(c){ this.s.delete(c); }, contains(c){ return this.s.has(c); } },
      setAttribute(){}, kids: {}, set innerHTML(v){ ["tpc-t","tpc-s","tpc-b"].forEach(k => { this.kids[k] = { textContent: "", hidden: false, addEventListener(e, f){ this.click = f; } }; }); },
      querySelector(sel){ return this.kids[sel.slice(1)]; } }; return el; } };
  doc.body = { appendChild(el){ doc.note = el; } };
  const nav = { onLine: true };
  // v2.56.6: window IS the global object, as in a browser.
  const ctx = Object.assign(win, { document: doc, navigator: nav, Math,
    Date: { now: () => t },
    setTimeout(fn, ms){ timers.push({ at: t + (ms || 0), fn }); return timers.length; },
    clearTimeout(id){ if (timers[id - 1]) timers[id - 1].fn = null; },
    setInterval(fn, ms){ timers.push({ at: t + ms, fn, every: ms }); return timers.length; } });
  ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(src, ctx);
  function advance(ms){
    const end = t + ms;
    for (;;){
      let next = null;
      timers.forEach(x => { if (x.fn && x.at <= end && (!next || x.at < next.at)) next = x; });
      if (!next) break;
      t = next.at; const fn = next.fn;
      if (next.every) next.at += next.every; else next.fn = null;
      fn();
    }
    t = end;
  }
  function fakeDb(connectsOnline){
    const db = { on: true, offCalls: 0, onCalls: 0, cb: null,
      goOffline(){ this.on = false; this.offCalls++; if (this.cb) this.cb({ val: () => false }); },
      goOnline(){ this.on = true; this.onCalls++; if (connectsOnline() && this.cb) this.cb({ val: () => true }); },
      ref(p){ const self = this; if (p !== ".info/connected") return { on(){}, off(){}, toString: () => "https://db.test/" + p }; return { on(ev, cb){ self.cb = cb; cb({ val: () => self.on && connectsOnline() }); } }; } };
    return db;
  }
  return { T: win.TPConn, win, doc, nav, advance, fakeDb, fire(ev){ (win.listeners[ev] || []).forEach(f => f()); }, vis(h){ doc.hidden = h; (doc.listeners.visibilitychange || []).forEach(f => f()); } };
}
// A guest on Home or Origin: no live connection once sign-in state is known.
let w = world(), signedIn = false, known = false;
let db = w.fakeDb(() => true);
w.T.attach(db, { wanted: () => !known || signedIn });
w.advance(1000);
check("while sign-in state is unknown, the tab stays connected", db.on);
known = true; w.advance(10000);
check("a guest holds no connection", db.on === false && w.T.state().online === false);
// Signing in brings it back.
signedIn = true; w.T._tick();
check("signing in connects", db.on === true);
// v2.110.0: hidden or untouched for hours, the place stays (invites arrive).
w.vis(true); w.advance(3 * 3600000);
check("hidden for 3 hours: still connected", db.on === true && db.offCalls === 1);
w.vis(false); w.advance(3 * 3600000);
check("untouched for 3 hours: still connected", db.on === true && db.offCalls === 1);
// A match holds the connection, hidden or idle.
w = world(); db = w.fakeDb(() => true);
w.win.__tpConnHold = () => true;
w.T.attach(db, { wanted: () => false });
w.vis(true); w.advance(30 * 60000);
check("in a match: never lets go, even hidden for 30 minutes", db.on === true && db.offCalls === 0);
w.win.__tpConnHold = () => false; w.vis(false); w.advance(10000);
check("after the match, a guest lets go", db.on === false);
// A Join press needs it for a while.
w.T.need(60000);
check("a Join press connects", db.on === true);
w.advance(70000);
check("…and lets go after, if nothing else needs it", db.on === false);
// Busy: wanted but refused.
w = world(); let accepts = false; db = w.fakeDb(() => accepts);
w.T.attach(db, { wanted: () => true });
w.advance(11000);
check("no note in the first seconds", !w.T.state().busy);
w.advance(6000);
check("after 12s without a connection: the busy note shows", w.T.state().busy && w.doc.note.classList.contains("on"));
check("it says it's still connecting, not that it's crowded (v2.249.0: nothing said so), and that solo still works", /^Still connecting you/.test(w.doc.note.kids["tpc-t"].textContent) && /Single player/.test(w.doc.note.kids["tpc-s"].textContent));
const before = db.onCalls; w.advance(20000);
check("it retries by itself", db.onCalls > before);
const b2 = db.onCalls; w.doc.note.kids["tpc-b"].click();
check("Try now retries at once", db.onCalls === b2 + 1);
accepts = true; w.advance(70000);
check("the note goes when the connection lands", !w.T.state().busy && !w.doc.note.classList.contains("on"));
// Offline device: plain offline note.
w = world(); db = w.fakeDb(() => false); w.nav.onLine = false;
w.T.attach(db, { wanted: () => true }); w.advance(20000);
check("an offline device gets the offline note", /offline right now/.test(w.doc.note.kids["tpc-t"].textContent));
// Hooks in the pages
const pages = ["index.html","home.html","friends.html","profile.html","settings.html","origin.html","fast-victorious.html","stamp.html"];
check("conn.js loads on all 8 pages", pages.every(p => /<script src="conn\.js\?v=[\d.]+"><\/script>/.test(read(p))));
const ac = read("app-common.js"), o = read("origin.html"), fv = read("fast-victorious.html"), st = read("stamp.html");
check("hub pages: connected only while signed in", /TPConn\.attach\(RRG\._db, \{ wanted: function\(\)\{ return !!RRG\.user; \}, plain: rrgIsSigninPage, who: function\(\)\{ return RRG\.user && RRG\.user\.uid; \}, token:/.test(ac));
check("Origin: connected only for a signed-in reader", /TPConn\.attach\(tpDB\(\), \{ wanted: function\(\)\{ return !!uid; \}, who: function\(\)\{ return uid; \}, token:/.test(o));
for (const [n, s] of [["F&V", fv], ["Stamp", st]]){
  check(n + ": a match or lobby holds the connection", /window\.__tpConnHold = function\(\)\{ return !!\(mpState && mpState\.active && !mpState\.alone\); \};/.test(s));
  // v2.134.0: they ask through RRG.roomsOpen (TPConn.open), which also says why when there is no way in.
  check(n + ": create, join and restore ask for it", /async function mpCreateRoom\(\)\{[\s\S]{0,700}await RRG\.roomsOpen\(mpSetStatus, \$\("mpCreateBtn"\)\)/.test(s) && /async function mpJoinRoom\(\)\{[\s\S]{0,900}await RRG\.roomsOpen\(mpSetStatus, \$\("mpJoinBtn"\)\)/.test(s) && /rrgSessionGet\(\) \|\| window\.sessionStorage\.getItem\("rrgCreateInvite"\)/.test(s));
}
// v2.110.0: its one kind of write is the waiting note.
check("no Firebase rules or settings touched by conn.js", /var PLACES = \["waiting", "rooms\/-waiting"\]/.test(src) && !/ref\((?!PLACES\[place\] \+)[^)]*\)\s*\.\s*(set|update|remove|push|transaction)\(/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")) && !/rules/i.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
console.log("check-v2530: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
