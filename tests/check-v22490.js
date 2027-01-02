// check-v22490 — v2.249.0 · the note that a player can't be connected says "lots of
// people" only when that is so. Runs conn.js against a pretend clock, page and
// database. Fails if: a page back from the background, a phone that was locked
// or a lid that was closed shows a note before 12 seconds in front of the
// player; "Lots of people" shows with places free, without an answer, or on a
// guess; a full site doesn't say it; or a word is missing in Korean.
// node tests/check-v22490.js
const fs = require("fs"), path = require("path"), vm = require("vm"), src = fs.readFileSync(path.join(__dirname, "..", "conn.js"), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const settle = async () => { for (let i = 0; i < 40; i++) await null; await new Promise(r => setImmediate(r)); };
const LOTS = /^full$/ /* soon.js says it since v2.1130.0, with its own words: a stand-in here */, LINE = /^(Still connecting you…|아직 연결하는 중이에요…)/;
function world({ lang = "en", taken = 0, answers = true, user = "me" } = {}){
  let t = 1e6, open = true, frozen = false; const timers = [], on = {}, W = { taken, answers };
  const el = () => { const s = new Set(), k = {}; return { classList: { add: c => s.add(c), remove: c => s.delete(c), contains: c => s.has(c) }, setAttribute(){}, set innerHTML(v){ ["tpc-t", "tpc-s", "tpc-b"].forEach(n => k[n] = { textContent: "", addEventListener(){} }); }, querySelector: q => k[q.slice(1)], k }; };
  const doc = { hidden: false, documentElement: { lang }, addEventListener(e, f){ (on[e] = on[e] || []).push(f); }, createElement: el, querySelectorAll: () => [], body: { appendChild(e){ doc.note = e; } } };
  const win = { addEventListener(e, f){ (on["w " + e] = on["w " + e] || []).push(f); }, document: doc, navigator: { onLine: true }, Math, URL, Promise, Date: { now: () => t },
    fetch: async u => { if (!W.answers) throw new Error("net"); return { ok: true, status: 200, text: async () => "", json: async () => /tally\/seats/.test(u) ? Object.fromEntries(Array.from({ length: W.taken }, (_, i) => [i, t])) : {} }; },
    setTimeout(fn, ms){ timers.push({ at: t + (ms || 0), fn }); return timers.length; }, clearTimeout(id){ if (timers[id - 1]) timers[id - 1].fn = null; }, setInterval(fn, ms){ timers.push({ at: t + ms, fn, every: ms }); return timers.length; } };
  win.TPSoon = { on(){ W.full = true; }, off(){ W.full = false; }, in(){ W.full = false; W.cheered = (W.cheered || 0) + 1; }, says: () => "full" };
  win.window = win; vm.createContext(win); vm.runInContext(src, win);
  const db = { goOffline(){ db.cb && db.cb({ val: () => false }); }, goOnline(){ db.cb && db.cb({ val: () => open }); }, ref: p => ({ on(e, cb){ if (p === ".info/connected"){ db.cb = cb; cb({ val: () => open }); } }, off(){}, toString: () => "https://db.test/" + p }) };
  Object.assign(W, { doc, T: win.TPConn, attach(){ win.TPConn.attach(db, { wanted: () => true, who: () => user, token: () => Promise.resolve("tok") }); }, line(v){ open = v; if (!v || !frozen) db.cb({ val: () => v }); }, silent(v){ open = v; },
    say: () => W.full ? "full" : doc.note && doc.note.classList.contains("on") ? doc.note.k["tpc-t"].textContent + " " + doc.note.k["tpc-s"].textContent : "",
    async vis(front){ doc.hidden = !front; for (const f of on.visibilitychange) f(); await settle(); }, async sleep(ms){ t += ms; timers.forEach(x => { if (x.every && x.at < t) x.at = t; }); },
    async go(ms){ const end = t + ms, said = []; for (;;){ let n = null; timers.forEach(x => { if (x.fn && x.at <= end && (!n || x.at < n.at)) n = x; }); if (!n) break; t = Math.max(t, n.at); const f = n.fn; if (n.every) n.at += n.every; else n.fn = null; f(); await settle(); if (W.say()) said.push(W.say()); } t = end; return said; } });
  return W;
}
const doc_ = w => w.doc.note;
(async () => {
  for (const [name, away] of [["a minute", 60000], ["an hour", 3600000]]) for (const locked of [false, true]){
    const w = world(); w.attach(); await w.go(20000); await w.vis(false); w.line(false); if (locked){ await w.go(3000); await w.sleep(away); } else await w.go(away);
    check((locked ? "phone locked " : "in the background ") + name + ": no note meanwhile", w.say() === ""); await w.vis(true); check("  none the moment they're back", w.say() === "");
    const said = await w.go(9000); check("  nor in the first 9 seconds", !said.length); w.line(true); await w.go(20000); check("  and none once it's in", w.say() === "");
  }
  { const w = world(); w.attach(); await w.go(20000); w.line(false); await w.go(2000); await w.sleep(600000); const said = await w.go(9000); check("a lid closed for ten minutes: no note in the first 9 seconds", !said.length); }
  { const w = world(); w.attach(); await w.go(20000); w.line(false); await w.go(30000); check("cut while they look, places free: still connecting", LINE.test(w.say())); await w.vis(false); await w.go(200000); await w.vis(true); check("  put away when they come back later", w.say() === ""); }
  for (const lang of ["en", "ko"]) for (const user of ["me", ""]){
    const who = lang + (user ? ", signed in" : ", a guest");
    for (const [name, o, re] of [["full", { taken: 99 }, LOTS], ["half taken", { taken: 50 }, LOTS], ["20 taken", { taken: 20 }, LINE], ["nobody else there", { taken: 0 }, LINE], ["no answer at all", { taken: 99, answers: false }, LINE]]){
      const w = world(Object.assign({ lang, user }, o)); w.silent(false); w.attach(); const early = await w.go(11000), said = await w.go(9000);
      check(who + ", " + name + ": nothing in the first seconds, then the right words from the start", !early.length && said.length > 0 && said.every(s => re.test(s)));
      if (re === LOTS){ check("  and no note beside it", !(doc_(w) && doc_(w).classList.contains("on"))); continue; }
      check("  says what works meanwhile", lang === "en" ? /Single player, with bots too, and Origin/.test(w.say()) : /혼자 플레이\(봇과도 가능\)와 Origin/.test(w.say()));
      check("  saved only when signed in and answered", /everything is saved|모두 저장돼요/.test(w.say()) === !!(user && w.answers)); check("  no dash", !/[—–]/.test(w.say()));
    }
  }
  { const w = world({ taken: 99 }); w.silent(false); w.attach(); await w.go(20000); w.taken = 12; await w.go(40000); check("places come free but the line stays shut: it stops saying lots", LINE.test(w.say())); w.silent(true); await w.go(40000); check("in: the note goes", w.say() === ""); }
  { const w = world({ taken: 99 }); w.silent(false); w.attach(); await w.go(20000); check("full: the sign", w.say() === "full"); w.silent(true); await w.go(40000); check("in: it goes, with one cheerful line", w.say() === "" && w.cheered === 1); }
  { // Signing out: the counted seat is emptied with the pass they had; the server's own clean-up may not any more.
    const cb = {}, sent = []; let id = null; const w = { setTimeout, clearTimeout, console, Date, Math, Promise, Object, JSON, URL, encodeURIComponent, fetch: async (u, o) => { sent.push(o.method + " " + u); return {}; } }; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "tally.js"), "utf8"), w);
    const ref = p => ({ child: c => ref(p + "/" + c), on: (e, f) => { cb[p] = f; }, get: async () => ({ val: () => null }), update: async () => {}, remove: async () => {}, toString: () => "https://db.test/" + p, onDisconnect: () => ({ remove: async () => {}, cancel: async () => {} }) });
    const auth = { currentUser: null, onAuthStateChanged: f => { cb.auth = f; }, onIdTokenChanged: f => { cb.tok = f; } }, user = n => n && { uid: n, getIdToken: async () => "pass-of-" + n }, be = n => { auth.currentUser = user(n); cb.tok(auth.currentUser); cb.auth(auth.currentUser); };
    w.TPTally.attach({ app: { auth: () => auth }, ref }, { TIMESTAMP: 1 }, 0); cb[".info/connected"]({ val: () => true }); be("ann"); await new Promise(r => setTimeout(r, 60)); check("signed in: nothing emptied", !sent.length);
    be("ben"); await new Promise(r => setTimeout(r, 60)); check("another account: the first one's seat is emptied with their own pass", sent.length === 1 && /^DELETE https:\/\/db\.test\/tally\/seats\/\d+\.json\?auth=pass-of-ann$/.test(sent[0])); be(null); await new Promise(r => setTimeout(r, 60)); check("signed out: so is the second", sent.length === 2 && /pass-of-ben$/.test(sent[1])); }
  { const app = fs.readFileSync(path.join(__dirname, "..", "app-common.js"), "utf8"); check("a guest who asks for a room gets an ID while waiting, so the page can ask how full it is", /const early = setTimeout\(function\(\)\{ if \(!TPConn\.state\(\)\.connected\) RRG\.seatId\(\); \}, 3000\);\s*const ok = await TPConn\.open\(\);/.test(app)); }
  console.log("check-v22490: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
