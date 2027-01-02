// tests/pretend-room.mjs — a pretend Firebase, in the page's own memory, for checks that play a whole game
// with the network off (tests/ahead.mjs). One browser page is the whole room: it is the host, and the
// bots are run by it as always. Nothing here talks to anything, so no real room, account or place is used.
// Two pages of one browser share one room when window.__tpShared is set before this runs (tests/two-pages.mjs).
// Use: await page.evaluateOnNewDocument(pretendFirebase) before the page is opened.
export function pretendFirebase(){
  const tree = { ".info": { connected: true, serverTimeOffset: 0 } }, ears = [], copy = v => v === undefined || v === null ? null : JSON.parse(JSON.stringify(v));
  const parts = p => String(p || "").split("/").filter(Boolean), read = p => { let n = tree; for (const k of parts(p)){ if (n === null || typeof n !== "object") return null; n = n[k]; } return n === undefined ? null : n; };
  let send = null;
  const tidy = v => { if (v === undefined || v === null) return null; if (typeof v !== "object") return v; if (v[".sv"] === "timestamp") return Date.now(); if (v[".sv"]) return v; const o = {}; Object.keys(v).forEach(k => { const x = tidy(v[k]); if (x !== null) o[k] = x; }); return Object.keys(o).length ? o : null; };
  const lay = (p, v) => { const ks = parts(p), up = []; let n = tree; if (v && v[".sv"] && v[".sv"].increment !== undefined) v = (read(p) || 0) + v[".sv"].increment; v = tidy(v); if (send) send(p, v);
    for (const k of ks.slice(0, -1)){ if (n[k] === null || typeof n[k] !== "object"){ if (v === null) return; n[k] = {}; } up.push([n, k]); n = n[k]; }
    if (v === null) delete n[ks[ks.length - 1]]; else n[ks[ks.length - 1]] = v; up.reverse().forEach(([m, k]) => { if (!Object.keys(m[k]).length) delete m[k]; }); };
  const listed = v => { if (!v || typeof v !== "object") return v; const k = Object.keys(v); if (k.length && k.every(x => /^\d+$/.test(x)) && Math.max(...k) < k.length * 2){ const a = []; k.forEach(x => { a[x] = listed(v[x]); }); return a; } const o = {}; k.forEach(x => { o[x] = listed(v[x]); }); return o; };   // lists come back as lists, as Firebase does it
  const shot = (p, v) => { v = listed(copy(v)); return { key: parts(p).slice(-1)[0] || null, ref: ref(p), val: () => v, exists: () => v !== null, child: k => shot(p + "/" + k, parts(k).reduce((n, x) => n && typeof n === "object" && n[x] !== undefined ? n[x] : null, v)), hasChild: k => !!v && v[k] != null, numChildren: () => v && typeof v === "object" ? Object.keys(v).length : 0, forEach: f => { Object.keys(v || {}).sort().some(k => f(shot(p + "/" + k, v[k])) === true); } }; };
  let due = false; const tell = () => { if (due) return; due = true; Promise.resolve().then(() => { due = false; ears.slice().forEach(hear); }); };
  const hear = e => { if (e.off || !open_(e.p)) return; const now = JSON.stringify(read(e.p)); if (e.seen === now) return; const was = JSON.parse(e.seen || "null") || {}, is = JSON.parse(now) || {}, first = e.seen === undefined; e.seen = now;
    if (e.what === "value") return e.f(shot(e.p, read(e.p))); const kids = Object.keys(is).sort(), say = k => e.f(shot(e.p + "/" + k, is[k] === undefined ? was[k] : is[k]));
    if (e.what === "child_added") (first && e.last ? kids.slice(-e.last) : kids).filter(k => was[k] === undefined).forEach(say); if (e.what === "child_removed") Object.keys(was).filter(k => is[k] === undefined).forEach(say); if (e.what === "child_changed") kids.filter(k => was[k] !== undefined && JSON.stringify(was[k]) !== JSON.stringify(is[k])).forEach(say); };
  let n = 0; const ok = () => Promise.resolve(), later = { set: ok, update: ok, remove: ok, cancel: ok };
  const its = { get root(){ return ref(""); }, set(){}, update(){}, remove(){}, transaction(){}, once(){}, on(){}, off(){} };   // plain.js wraps what refs have in common; these have it of their own
  /* all 100 places are taken (window.__tpFull, set before this runs; the checks' kits do it with TP_FULL=1): this page never gets a live line. Whatever asks for one waits, for good; a plain web request is
     answered (plain.js), and only there. __place() gives it a place: what waited goes through, and everybody who listens hears how things stand (the owner, 2 Jan 2027: "Yes can sign up and play alone even the universe") */
  let full = !!window.__tpFull; const AT = "https://pretend.invalid/", queue = [], LIVE = ["set", "update", "remove", "transaction", "once", "on", "off"], open_ = p => !full || parts(p)[0] === ".info";
  if (full){ tree[".info"].connected = false; const net = window.fetch.bind(window); window.__asked = [];
    window.fetch = async (u, o) => { const url = String(u && u.url || u); if (!url.startsWith(AT)) return net(u, o); const q = new URL(url), p = decodeURIComponent(q.pathname).replace(/\/?\.json$/, "").replace(/^\/+/, ""), how = (o && o.method) || "GET", tag = () => "e" + JSON.stringify(read(p)), is = v => new Response(JSON.stringify(v === undefined ? null : v), { status: 200, headers: { ETag: tag() } });
      __asked.push(how + " " + p); await new Promise(f => setTimeout(f, 30)); if (p === "tally/seats" && how === "GET") return is(Object.fromEntries([...Array(100)].map((_, i) => ["s" + i, true]))); const m = o && o.headers && o.headers["if-match"]; if (m && m !== tag()) return new Response("null", { status: 412 });
      if (how === "GET") return is(listed(copy(read(p)))); const v = JSON.parse(o.body); if (how === "PATCH") Object.keys(v).forEach(k => lay(p + "/" + k, v[k])); else if (how === "PUT") lay(p, v); return is(v); };
    window.__place = () => { full = false; tree[".info"].connected = true; queue.splice(0).forEach(f => f()); tell(); }; }
  const ref = (p, last) => { p = parts(p).join("/"); const r = { __proto__: its, key: parts(p).slice(-1)[0] || null, path: p, toString: () => (window.__tpFull ? AT : "") + p, child: k => ref(p + "/" + k), set: v => { lay(p, v); tell(); return ok(); }, remove: () => (r.__raw || r).set(null),
    update: o => { const line = send, all = []; if (line) send = (p, v) => all.push({ p, v }); Object.keys(o).forEach(k => lay(p + "/" + k, o[k])); send = line; if (line) line(null, null, all); tell(); return ok(); }, push: v => { const c = ref(p + "/-P" + Date.now().toString(36) + String(++n).padStart(6, "0")); if (v !== undefined) c.set(v); return Object.assign(Object.create(c), c, { catch: () => Promise.resolve(c), then: (f, g) => Promise.resolve().then(() => f && f(c), g) }); },
    transaction: (f, done) => { const v = f(listed(copy(read(p)))), yes = v !== undefined; if (yes) (r.__raw || r).set(v); const s = { committed: yes, snapshot: shot(p, read(p)) }; if (done) done(null, yes, s.snapshot); return Promise.resolve(s); },
    once: (w, f) => Promise.resolve().then(() => { const s = shot(p, read(p)); if (f) f(s); return s; }), get: () => (r.__raw || r).once("value"), on: (what, f) => { ears.push({ p, what, f, last }); setTimeout(() => ears.filter(e => e.f === f && e.seen === undefined).forEach(hear), 0); return f; },
    off: (what, f) => { for (let i = ears.length; i--;) if (ears[i].p === p && (!what || ears[i].what === what) && (!f || ears[i].f === f)){ ears[i].off = true; ears.splice(i, 1); } }, onDisconnect: () => later, limitToLast: k => ref(p, k) };
    ["orderByChild", "orderByKey", "orderByValue", "equalTo", "startAt", "endAt", "limitToFirst"].forEach(k => { r[k] = () => r; }); if (!window.__tpFull) return r;
    const own = {}; LIVE.forEach(k => { own[k] = r[k]; delete r[k]; }); r.database = db; r.__raw = own; r.__own = (k, a) => own[k](...a); return r; };
  if (window.__tpFull) LIVE.forEach(k => { its[k] = function(...a){ return open_(this.path) || k === "on" || k === "off" ? this.__own(k, a) : new Promise(ok => queue.push(() => ok(this.__own(k, a)))); }; });
  const user = { uid: window.__tpUid || "pretend00000000000000guest1", isAnonymous: true, displayName: null, email: null, emailVerified: false, providerData: [], metadata: {}, getIdToken: () => Promise.resolve("x"), getIdTokenResult: () => Promise.resolve({ claims: {} }), reload: ok };
  const minds = [], auth = { currentUser: null, languageCode: "en", onAuthStateChanged: f => { minds.push(f); setTimeout(() => f(auth.currentUser), 0); return () => {}; }, onIdTokenChanged: f => auth.onAuthStateChanged(f), signInAnonymously: () => { auth.currentUser = user; minds.forEach(f => f(user)); return Promise.resolve({ user }); }, setPersistence: ok, getRedirectResult: () => Promise.resolve({ user: null }), signOut: () => { auth.currentUser = null; minds.forEach(f => f(null)); return ok(); }, useDeviceLanguage(){} };
  const db = { ref, goOnline(){}, goOffline(){}, useEmulator(){} }, app = { name: "[DEFAULT]", options: {}, database: () => db, auth: () => auth, delete: ok }, fb = { apps: [], initializeApp: () => { if (!fb.apps.length) fb.apps.push(app); return app; }, app: () => app, database: () => db, auth: () => auth };
  fb.database.ServerValue = { TIMESTAMP: { ".sv": "timestamp" }, increment: k => ({ ".sv": { increment: k } }) }; fb.auth.Auth = { Persistence: { LOCAL: "local", SESSION: "session", NONE: "none" } }; ["GoogleAuthProvider", "EmailAuthProvider"].forEach(k => { fb.auth[k] = function(){ this.addScope = this.setCustomParameters = () => this; }; });
  Object.defineProperty(window, "firebase", { get: () => fb, set(){} }); window.__tree = tree;
  if (window.__tpShared){
    const line = new BroadcastChannel("pretend"), tell2 = send = (p, v, all) => line.postMessage(all ? { all } : { p, v }), take = (p, v) => { send = null; lay(p, v); send = tell2; };
    line.onmessage = e => { const d = e.data; if (d.ask){ Object.keys(tree).forEach(k => { if (k !== ".info") line.postMessage({ p: k, v: copy(tree[k]) }); }); return; } (d.all || [d]).forEach(x => take(x.p, x.v)); tell(); };   // an update arrives in one piece, as at Firebase: in pieces a page saw a new round with the old one's results
    line.postMessage({ ask: 1 });
  }
}

// A room of mine waits in another game, on any page and with no database at all: "Return to Session" stands in the bar, and
// its menu (session-menu.js) reads and writes this room. In the page: await pretendSession({ me: "host" | "cohost" | "player", n: people beside me, view: "" | "co" | "give" | "giveQ" | "leave" | "close" }).
export async function pretendSession(o){
  o = o || {}; const names = ["Bartholomew the Third", "민호", "Christopher Lee", "Ruth", "하은", "Naomi", "Amos", "Lydia", "준서"], imp = /impostor/.test(location.pathname), sleep = ms => new Promise(r => setTimeout(r, ms));
  const R = window.__session = { code: "AB2CDE", asked: [], down: false, room: { status: "lobby", round: 1, game: imp ? "stamp" : "impostor", hostId: o.me === "host" || !o.me ? "me" : "p0", players: { me: { name: "Grace", avatarId: "dolphin", online: false, offlineSince: Date.now(), joinedAt: 5, isCoHost: o.me === "cohost" } } } };
  for (let i = 0; i < (o.n === undefined ? 2 : o.n); i++) R.room.players["p" + i] = { name: names[i], avatarId: ["koala", "turtle", "kangaroo", "magpie", "wombat"][i % 5], online: true, joinedAt: 10 + i, isCoHost: i === 1 };
  R.room.players.bot = { name: "Bot", isBot: true, joinedAt: 1 };
  if (window.__tree) (window.__tree.rooms = window.__tree.rooms || {})[R.code] = R.room;   // the bar looks once whether it still stands
  const lay = up => Object.keys(up).forEach(k => { const ks = k.split("/"), last = ks.pop(); let at = R.room; ks.forEach(x => { at = at[x] = at[x] || {}; }); if (up[k] === null) delete at[last]; else at[last] = up[k]; });
  TPSeat.look = async (p, m, v) => { R.asked.push((m || "GET") + " " + p); await sleep(o.slow || 30); if (R.down) return undefined; if (!/^rooms\//.test(p)) return null; if (m === "DELETE"){ R.room = null; return null; } if (m === "PATCH"){ if (!R.room) return undefined; lay(v); return v; } return R.room && JSON.parse(JSON.stringify(R.room)); };
  TPSeat.moveOut = async (code, id, why) => { await sleep(30); if (R.down) return false; R.why = why; const up = R.room.hostId === id && !TPSeat._heirOf(R.room, id) ? null : { ["players/" + id]: null }; if (up) lay(up); else R.room = null; TPSeat.clear(); return true; };
  localStorage.setItem("rrgActiveSession", JSON.stringify({ code: R.code, playerId: "me", game: R.room.game })); window.dispatchEvent(new StorageEvent("storage", { key: "rrgActiveSession" }));
  if (o.shut) return true; const b = document.querySelector(".sess-more"); if (!b) return false; b.click(); await sleep(400);
  for (const s of { co: ["co"], give: ["give"], giveQ: ["give", "pick"], leave: ["leave"], close: ["close"] }[o.view] || []){ document.querySelector('#sessionMenu [data-sess="' + s + '"]').click(); await sleep(60); }
  return true;
}
