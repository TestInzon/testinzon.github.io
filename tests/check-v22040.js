// check-v22040 — the small status line, and what an Available player is doing (v2.204.0,
// the owner, 25 Dec 2026: "four big selectors just doesn't sit right"; "for those who are
// Available, let it dynamically change to Studying in Origin or …").
// Fails if: Away (automatic too), Busy or Appear offline can show, or write down, what
// somebody is doing; a page writes more than its connection entry for it, or writes again
// with nothing changed; an older page would misread the entry; a surface that names a
// friend's status leaves the doing out; the four choices stand open anywhere again; the
// line on a page is a different one; a word lacks its Korean.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
let NOW = 1e12; class FakeDate extends Date { static now(){ return NOW; } }
function page(pathname){
  const on = {}, ticks = [], store = {}, doc = { hidden: false, addEventListener(e, f){ (on[e] = on[e] || []).push(f); }, querySelectorAll(){ return []; } };
  const c = { console, Date: FakeDate, Math, JSON, Promise, setTimeout, clearTimeout, setInterval(f, ms){ ticks.push([f, ms]); return 0; }, addEventListener(){}, document: doc, location: { pathname }, TPConn: { state: () => ({ connected: c.net, holding: c.room }), lastInput: () => c.last }, net: true, room: false, last: NOW,
    localStorage: { getItem: k => k in store ? store[k] : null, setItem(k, v){ store[k] = v; } } };
  c.window = c; vm.createContext(c); vm.runInContext(read("status.js"), c); const S = c.TPStatus, log = [];
  const ref = p => ({ child: k => ref(p + "/" + k), set(v){ log.push([p, v]); return Promise.resolve(); }, remove(){ return Promise.resolve(); }, onDisconnect: () => ({ remove(){}, cancel(){} }), once: () => Promise.resolve({ val: () => null }), transaction(f){ f({}); return Promise.resolve(); } });
  const conns = () => log.filter(w => /\/conns\//.test(w[0]));
  return { S, c, log, conns, last: () => (conns().slice(-1)[0] || [])[1], arrive(st){ S.setChosen(st || "available"); if ((st || "available") !== "offline"){ ref("presence/u/conns/c").set(S.connEntry()); S.onRegistered({ ref }, "u", "c"); } },
    tick(ms){ NOW += ms; ticks.filter(t => t[1] === 15000).forEach(t => t[0]()); }, beat(){ ticks.filter(t => t[1] === S.BEAT_MS).forEach(t => t[0]()); }, hide(h){ doc.hidden = h; on.visibilitychange.forEach(f => f()); } };
}
const S = page("/home.html").S, live = (a, x) => Object.assign({ pv: 2, status: "available", conns: { a: { t: NOW, a } } }, x || {});

// 1. The reader
S.DOINGS.forEach(d => { check(d + " is read", S.doing(live(d), NOW, true, true) === d); check(d + ": both languages, not the plain word", ["en", "ko"].every(l => S.seenLabel("available", l, d) !== S.seenLabel("available", l)) && S.seenLabel("available", "en", d) !== S.seenLabel("available", "ko", d)); });
const EN = { origin: "Studying in Origin", showdown: "Being Fast & Victorious", stamp: "Stamping the Word", impostor: "Not being an Impostor" };
check("the owner's words", Object.keys(EN).every(d => S.seenLabel("available", "en", d) === EN[d]));
let leak = "";
for (const st of ["available", "away", "busy", "offline", undefined]) for (const show of [true, false, undefined]) for (const idle of [undefined, { a: { at: NOW } }]) for (const t of [NOW, NOW - 3600e3]){
  const raw = { pv: 2, conns: { a: { t, a: "impostor" } }, idle, status: st }, got = S.doing(raw, NOW, show, false), seen = S.read(raw, NOW, show, false);
  if ((got !== null) !== (seen === "available")) leak = JSON.stringify({ raw, show, got, seen });
  ["away", "busy", "offline"].forEach(s => { if (S.seenLabel(s, "en", "impostor") !== S.seenLabel(s, "en")) leak = s + " is replaced"; });
}
check("only ever beside Available: not Away, automatic Away, Busy, Offline, hidden or gone " + leak, !leak);
check("a page that is only parked is doing nothing", S.doing({ pv: 2, status: "available", parked: { a: { at: NOW, ago: 0 } } }, NOW, true, false) === null);
check("two pages: the game before Origin, an idle one doesn't count", S.doing({ pv: 2, status: "available", conns: { a: { t: NOW, a: "origin" }, b: { t: NOW, a: "stamp" } } }, NOW, true, true) === "stamp" && S.doing({ pv: 2, status: "available", conns: { a: { t: NOW, a: "origin" }, b: { t: NOW, a: "stamp" } }, idle: { b: { at: NOW } } }, NOW, true, true) === "origin");
check("anything else written there is ignored", ["x", 7, {}, "__proto__", "<b>"].every(a => S.doing(live(a), NOW, true, true) === null));
check("an older page still reads the entry as a live one", S.connLive({ t: NOW, a: "stamp" }, NOW) && S.read(live("stamp"), NOW, true, true) === "available");

// 2. The writer
const pages = { "/origin.html": "origin", "/origin": "origin", "/stamp.html": "stamp", "/fast-victorious.html": "showdown", "/impostor.html": "impostor" };
Object.keys(pages).forEach(u => { const p = page(u); p.arrive(); check(u + ": goes along with the connection entry, no write of its own", p.conns().length === 1 && p.last().a === pages[u] && p.last().t); });
["/home.html", "/friends.html", "/profile.html", "/review.html", "/"].forEach(u => { const p = page(u); p.arrive(); check(u + ": nothing", !("a" in p.last())); });
["away", "busy"].forEach(st => { const p = page("/stamp.html"); p.arrive(st); p.beat(); check(st + ": never written down", !p.log.some(w => /stamp/.test(JSON.stringify(w[1])))); });
{ const p = page("/stamp.html"); p.arrive("offline"); p.tick(20000); p.beat(); check("Appear offline: no entry at all", !p.conns().length); }
{ const p = page("/impostor.html"); p.arrive(); p.S.setChosen("busy"); check("Available to Busy takes it back at once", p.conns().length === 2 && !("a" in p.last())); p.S.setChosen("available"); check("and gives it again", p.last().a === "impostor"); const n = p.conns().length; p.tick(15000); p.tick(15000); check("no change, no write", p.conns().length === n); p.beat(); check("the five-minute check-in keeps it", p.last().a === "impostor"); p.S.setChosen("offline"); check("to Offline: nothing more is written", p.conns().length === n + 1); }
{ const p = page("/origin.html"); p.arrive(); p.c.last = NOW + 1e6; p.hide(true); p.tick(30000); check("a glance elsewhere writes nothing", p.conns().length === 1); p.tick(45000); check("a page out of sight for a minute stops counting", p.conns().length === 2 && !("a" in p.last())); p.hide(false); check("back in front, it counts again", p.last().a === "origin"); }
{ const p = page("/stamp.html"); p.arrive(); p.c.last = NOW + 1e6; p.c.room = true; p.hide(true); p.tick(90000); check("in a room it counts out of sight too", p.conns().length === 1); p.c.net = false; p.c.room = false; p.tick(15000); check("without a connection nothing is queued", p.conns().length === 1); }
{ const p = page("/stamp.html"); p.arrive(); check("the player's own line says it too", p.S.selfDoing() === "stamp" && /Stamping the Word/.test(p.S.pickerHTML("available", { at: "x" })) && /말씀에 도장 찍는 중/.test(p.S.pickerHTML("available", { lang: "ko" })) && !/Stamping/.test(p.S.pickerHTML("busy", {}))); }
const app = read("app-common.js"), origin = read("origin.html"), js = read("status.js"), css = read("status.css"), conn = read("conn.js");
check("every connection entry has the one shape", [app, origin].every(s => /connRef\.set\(TPStatus\.connEntry\(\)\)/.test(s) && !/connRef\.set\(\{/.test(s)));
check("a page that is closing isn't parked (its note kept the player Available)", /connected && !closing && window\.TPStatus/.test(conn));

// 3. Everywhere a friend's status is named, the doing is too
["app-common.js", "origin.html", "friends.html", "home.html", "stamp.html", "fast-victorious.html", "impostor.html", "profile.html"].forEach(f => { const s = read(f), bare = (s.match(/TPStatus\.seenLabel\([^;]*?\)/g) || []).filter(m => (m.match(/,/g) || []).length < 2 && !/\(\s*\)$/.test(m) && !/langPref\($/.test(m)); check(f + ": no status named without it " + bare.join(" "), !bare.length); });
check("Home redraws its row when it changes", /f\.st \+ ":" \+ \(f\.doing/.test(read("home.html")));
check("the lobbies' invite lists", ["stamp.html", "fast-victorious.html", "impostor.html"].every(f => /words: RRG\.statusWords\(info\)/.test(read(f)) && /escapeHTML\(r\.words\)/.test(read(f))));
check("friends list and profile card", /RRG\.doingOf\(info\) \? '<span class="st-doing">'/.test(read("friends.html")) && /opts\.doing \? '<span class="st-doing">'/.test(app) && /doing: hydrated \? RRG\.doingOf\(info\) : null/.test(app));

// 4. One small line, the same everywhere
const line = S.pickerHTML("away", { at: "panel" });
check("closed: one button, no choice in sight", (line.match(/<button/g) || []).length === 1 && !/data-status-pick/.test(line) && /aria-haspopup="menu" aria-expanded="false" aria-label="Online status: Away"/.test(line) && /sl-chev/.test(line));
check("four places, one component", /at: "panel"/.test(app) && /at: "panel"/.test(origin) && /mount\(\$\("setStatusPick"\), "settings"\)/.test(read("settings.html")) && /p\.mount\(mount, "account"\)/.test(read("account.html")) && /mount\(\$\("profileStatusLine"\), "profile"\)/.test(read("profile.html")));
check("nobody draws the choices by hand", !["app-common.js", "origin.html", "settings.html", "account.html", "profile.html"].some(f => /data-status-pick="|class="status-pick/.test(read(f))));
check("the menu stands outside the panels and keeps its presses", /document\.body\.appendChild\(menu\)/.test(js) && /menu\.addEventListener\("pointerdown", function\(e\)\{ e\.stopPropagation\(\); \}\)/.test(js) && /z-index:1660/.test(css));
check("keys: arrows, Home, End, Escape, Tab", ["ArrowDown", "ArrowUp", "Home", "End", "Escape", "Tab"].every(k => js.indexOf('"' + k + '"') > 0) && /menuitemradio/.test(js));
check("a short screen gets the four names without the small print", /classList\.add\("tight"\)/.test(js) && /\.status-menu\.tight \.sp-sub\{ display:none; \}/.test(css));

// 5. Profile
const prof = read("profile.html"), head = prof.slice(prof.indexOf('<div class="head-row profile-head">'), prof.indexOf('id="editHint"'));
check("Edit mode stands in the heading's row, and may go under it when it doesn't fit", /<h2 data-i18n="home\.profileH"[\s\S]*id="editModeToggle"/.test(head) && !/edit-mode-row/.test(prof + read("app.css")) && /\.head-row\{[^}]*flex-wrap:wrap/.test(css));
check("the status line is under the name, for accounts only", /id="profileName">Player<\/div>[\s\S]{0,200}id="profileStatusLine"/.test(prof) && /idn\.guest\) \$\("profileStatusLine"\)\.classList\.add\("hidden"\)/.test(prof));
console.log("check-v22040: " + (fail ? fail + " failed, " : "all ") + pass + " passed"); process.exit(fail ? 1 : 0);
