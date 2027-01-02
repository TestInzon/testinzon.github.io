// check-v21340.js — v2.134.0 · when playing together can't be opened, the page says why.
// Runs conn.js against a database that is full, used up for the month, down, or
// out of reach. Fails if: the note gives the wrong reason, or one language only;
// OK doesn't put the month's note away, or a press for a room doesn't bring it
// back; a room is asked for without TPConn.open() first (it would appear minutes
// later, or never say anything); or a page keeps "Loading…" for ever.
// node tests/check-v21340.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const src = read("conn.js"), settle = async () => { for (let i = 0; i < 30; i++) await null; await new Promise(r => setImmediate(r)); };
function world(lang, answer, user, store){
  let t = 1e6; const timers = [], loading = { textContent: "Loading your friends…" }, S = store || {};
  const el = () => { const s = new Set(), k = {}; return { classList: { add: c => s.add(c), remove: c => s.delete(c), contains: c => s.has(c) }, setAttribute(){}, set innerHTML(v){ ["tpc-t", "tpc-s", "tpc-b"].forEach(n => k[n] = { textContent: "", addEventListener(e, f){ this.click = f; } }); }, querySelector: q => k[q.slice(1)], k }; };
  const doc = { hidden: false, documentElement: { lang }, addEventListener(){}, createElement: el, querySelectorAll: () => [loading], body: { appendChild(e){ doc.note = e; } } };
  let reloads = 0, accepts = false;
  const win = { addEventListener(){}, document: doc, navigator: { onLine: true }, Math, URL, Promise, location: { reload(){ reloads++; } },
    sessionStorage: { getItem: k => S[k] || null, setItem(k, v){ S[k] = v; }, removeItem(k){ delete S[k]; } }, Date: { now: () => t }, fetch: async u => answer(String(u)),
    setTimeout(fn, ms){ timers.push({ at: t + (ms || 0), fn }); return timers.length; }, clearTimeout(id){ if (timers[id - 1]) timers[id - 1].fn = null; }, setInterval(fn, ms){ timers.push({ at: t + ms, fn, every: ms }); return timers.length; } };
  win.window = win; vm.createContext(win); vm.runInContext(src, win);
  const db = { cb: null, goOffline(){ this.cb && this.cb({ val: () => false }); }, goOnline(){ this.cb && this.cb({ val: () => accepts }); }, ref(p){ return { on(e, cb){ if (p === ".info/connected"){ db.cb = cb; cb({ val: () => accepts }); } }, off(){}, toString: () => "https://db.test/" + p }; } };
  win.TPConn.attach(db, { wanted: () => false, who: () => user || "", token: () => Promise.resolve("") });
  return { win, T: win.TPConn, doc, loading, S, reloads: () => reloads, let(v){ accepts = v; }, note: () => doc.note && doc.note.classList.contains("on") ? doc.note.k["tpc-t"].textContent + " " + doc.note.k["tpc-s"].textContent : "", press(){ doc.note.k["tpc-b"].click(); }, label: () => doc.note.k["tpc-b"].textContent,
    async go(ms){ const end = t + ms; for (;;){ let n = null; timers.forEach(x => { if (x.fn && x.at <= end && (!n || x.at < n.at)) n = x; }); if (!n) break; t = n.at; const f = n.fn; if (n.every) n.at += n.every; else n.fn = null; f(); await settle(); } t = end; } };
}
const full = u => ({ ok: true, status: 200, text: async () => "", json: async () => /tally\/seats/.test(u) ? Array.from({ length: 99 }, () => 1) : {} });
const reply = (status, body) => () => ({ ok: status < 300, status, text: async () => body || "", json: async () => ({}) });
(async () => {
  const cases = [["places free, a line that won't open", reply(200), /^Still connecting you/, /^아직 연결하는 중/], ["no answer at all", () => { throw new Error("net"); }, /^Still connecting you/, /^아직 연결하는 중/], ["not allowed to look", reply(401), /^Still connecting you/, /^아직 연결하는 중/],
    ["used up, by its number", reply(402), /closed until early next month/, /다음 달 초에 다시 열려요/], ["used up, by its words", reply(503, '{"error":"Your database has exceeded its bandwidth quota"}'), /closed until early next month/, /다음 달 초에 다시 열려요/],
    ["down", reply(503, '{"error":"unavailable"}'), /isn't available right now/, /지금은 함께 플레이할 수 없어요/]];
  for (const [name, answer, en, ko] of cases) for (const [lang, re, alone, cant] of [["en", en, /Single player.*bots.*Origin/, /can't load right now/], ["ko", ko, /혼자 플레이.*봇.*Origin은 (계속 )?할 수 있어요/, /지금은 불러올 수 없어요/]]){
    const w = world(lang, answer); let got = null; w.T.open().then(v => got = v); await w.go(9000);
    check(name + " " + lang + ": nothing is said in the first seconds", w.note() === "" && got === null); await w.go(9000);
    check(name + " " + lang + ": the reason, and what still works", re.test(w.note()) && alone.test(w.note()) && got === false && re.test(w.T.says()));
    check(name + " " + lang + ": no " + '"Loading…" left standing', cant.test(w.loading.textContent));
    check(name + " " + lang + ": a guest isn't told about an account", !/account|계정/.test(w.note()));
  }
  /* v2.1130.0: every place taken is no fault, and has no note: soon.js says it (here a stand-in), and the press goes on by itself once there is room */
  for (const lang of ["en", "ko"]){ const w = world(lang, full), heard = []; w.win.TPSoon = { on(){ heard.push("on"); }, off(){ heard.push("off"); }, in(){ heard.push("in"); }, says: () => "so many" }; let got = null; w.T.open().then(v => got = v); await w.go(18000);
    check("full " + lang + ": no note, the sign instead", w.note() === "" && heard.join() === "on" && got === false && w.T.says() === "so many" && w.T.full()); check("full " + lang + ": what can't load yet says that it opens by itself", (lang === "en" ? /opens by itself as soon as there's room/ : /자리가 나면 저절로 열려요/).test(w.loading.textContent));
    let again = null; w.T.open().then(v => again = v); await w.go(5100); check("full " + lang + ": asked once more it answers at once, nobody waits twelve seconds again", again === false); }
  for (const [lang, re] of [["en", /account is safe, but results/], ["ko", /계정은 안전하지만/]]){ const w = world(lang, reply(402), "me"); w.T.open(); await w.go(20000); check(lang + ": signed in, it says results won't be saved", re.test(w.note())); }
  { const w = world("en", reply(402)); w.T.open(); await w.go(20000); check("the month's note has OK", w.label() === "OK"); w.press(); check("OK puts it away", w.note() === "" && w.reloads() === 0); await w.go(60000); check("and it stays away", w.note() === "");
    const n = world("en", reply(402), "me", w.S); n.T.need(60000); await n.go(25000); check("on the next page too", n.note() === ""); n.T.open(); await n.go(15000); check("until a room is asked for", /closed until/.test(n.note())); }
  { const S = { tpcFolded: "1" }, w = world("en", reply(200), "me", S); w.T.need(60000); await w.go(25000); check("put away last month, only full today: it shows", /connecting/.test(w.note())); }
  { const w = world("en", reply(503)); w.T.open(); await w.go(20000); w.press(); check("after a refusal, Try now opens the page afresh", w.reloads() === 1); }
  { const w = world("en", reply(200)); w.let(true); await w.go(20000); check("a guest let go", !w.T.state().online); let got = null; w.T.open().then(v => got = v); await w.go(1000); check("in: it goes on at once, no note", got === true && w.note() === ""); }
  // Every way to a room asks first, before anything is written or left.
  const app = read("app-common.js");
  [["stamp.html", "async function mpCreateRoom(", "async function mpJoinRoom("], ["fast-victorious.html", "async function mpCreateRoom(", "async function mpJoinRoom("], ["impostor.html", "async function impCreateRoom(", "async function impJoinRoom("]].forEach(([f, a, b]) => { const s = read(f);
    [a, b].forEach(h => { const at = s.indexOf(h), body = s.slice(at, at + 2600), ask = body.indexOf("await RRG.roomsOpen("); const first = body.search(/\.transaction\(|\bmpLeaveRoom\(\)|\bimpLeaveRoom\(\)|DepartOtherRoom\(/); check(f + " " + h + ") asks before it does anything", at > 0 && ask > 0 && (first < 0 || ask < first)); }); });
  check("Connecting… in both languages", /"sd\.connecting":\s*\{ en: "[^"]+", ko: "[^"]*[가-힣]/.test(app));
  [["friends.html", 1], ["profile.html", 1], ["home.html", 1], ["review.html", 1], ["review.js", 2], ["review-page.js", 1]].forEach(([f, n]) => check(f + ": its loading line can be told to stop", (read(f).match(/data-tp-loading/g) || []).length === n));
  check("Origin shows who is signed in before the database answers", /tpAccountsList\(\)\.filter\(function\(e\)\{ return e\.uid === uid; \}\)\[0\];\s*if \(tpMine && tpMine\.username\) applyIdentity\(/.test(read("origin.html")));
  console.log((fail ? "FAILED" : "OK") + " check-v21340: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
