// check-v21730: signing out leaves the room, and nothing of the last person stays (v2.173.0).
// The owner, 25 Dec 2026, on a phone: "I've signed out of … one of my accounts … But it
// still says at the top, return to session, even though I'm not signed in."
// Cause: the room was remembered for the device, without saying whose it was, and no way
// of signing out cleared it or gave up the seat. The same gap let the last person's sent
// invites, half-played rounds, bests, setup and Origin place reach the next one.
// Runs the site's own leave-seat.js against a pretend browser and database, and fails if:
//   · signing out, a sign-out made elsewhere or a session that ends by itself leaves the
//     seat, the record or anything personal behind
//   · a room is handed on differently from the games' own Leave
//   · a guest, or a person whose seat it is, loses "Return to Session"
//   · a page signs someone out, or clears a guest, without leaving the seat first
//   · a page stores something new and nobody has said whether it is a person's or the device's
// node tests/check-v21730.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
function fn(src, name){ const i = src.search(new RegExp("(async )?function " + name + "\\(")); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); }
const src = read("leave-seat.js"), app = read("app-common.js"), stamp = read("stamp.html"), fv = read("fast-victorious.html"), imp = read("impostor.html"), org = read("origin.html"), rounds = read("impostor-rounds.js");
const idle = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
const id = c => c.repeat(28), A = id("a"), B = id("b"), G = id("g"), H = id("h");

function store(init){ const m = Object.assign({}, init); return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, key: i => Object.keys(m)[i] || null, get length(){ return Object.keys(m).length; } }; }
// One tab of one browser. db = the rooms on the pretend server.
function tab(local, server, session){
  const heard = {}, calls = [], events = [];
  const w = { localStorage: local, sessionStorage: session || store(), URL, JSON, Object, Array, String, Number, Date, Promise, Infinity, setInterval(){}, atob: s => Buffer.from(s, "base64").toString("binary"),
    setTimeout: (f, ms) => (ms > 100 ? 0 : setTimeout(f, 0)), CustomEvent: function(t, o){ this.type = t; this.detail = o.detail; },
    document: { dispatchEvent: e => events.push(e) }, addEventListener: (t, f) => { heard[t] = f; } };
  w.window = w;
  w.fetch = async (url, o) => {
    const u = new URL(url), p = u.pathname.replace(/^\/|\.json$/g, ""), m = (o && o.method) || "GET", tok = u.searchParams.get("auth");
    calls.push({ m, p, tok, body: o && o.body ? JSON.parse(o.body) : null });
    if (m === "GET") return { ok: !!tok, json: async () => server[p] || null };
    if (m === "DELETE") delete server[p];
    if (m === "PATCH") Object.entries(JSON.parse(o.body)).forEach(([k, v]) => { const ks = k.split("/"), last = ks.pop(); let at = server[p]; ks.forEach(x => { at = at[x] = at[x] || {}; }); if (v === null) delete at[last]; else at[last] = v; });
    return { ok: true };
  };
  vm.runInNewContext(src, w);
  let push = 0; const db = { ref: p => ({ toString: () => "https://x.test/" + p, push: () => ({ key: "k" + (++push) }) }) };
  const user = (uid, guest) => uid ? { uid, isAnonymous: !!guest, getIdToken: async () => "tok-" + uid } : null;
  let cb = null; const auth = { currentUser: null, onIdTokenChanged: f => { cb = f; }, signOut: async () => { auth.currentUser = null; cb(null); } };
  return { S: w.TPSeat, w, calls, events, heard, auth, user, watch: slot => w.TPSeat.watch(auth, db, slot || 0), is: async u => { auth.currentUser = u; cb(u); await idle(); } };
}
const person = (name, x) => Object.assign({ name, isHost: false, online: true, joinedAt: 1 }, x);
const lobby = (host, players, x) => Object.assign({ hostId: host, status: "lobby", game: "stamp", players }, x);
const record = (p, who, x) => JSON.stringify(Object.assign({ code: "ABCDEF", playerId: p, name: "Ann", game: "stamp", seat: "s" }, who === undefined ? {} : { who }, x));
const MINE = { rrgSentInvites: JSON.stringify({ [B + "|stamp"]: "ABCDEF" }), "tp_of|fvBest": A, "tp_pb|Rv 1:1|typing": "{}", "tp_of|stSetup": A, tp_acct_stSetup: "{}", thirteenPages: JSON.stringify({ v: 4, o: A }), tp_show_status: "off" };
const DEVICE = { tp_theme: "dark", tp_lang: "ko", rrgMusicVol: "0.4", tpSfxVol: "0.5", rrgSidebar: "icons", rrgGuestReview: "{}" };
const TAB = { rrgSeatToken: "t", "impKey:x": "k", sdRoundDraft: "d", stMatchLog: "m", rrgCreateInvite: "c", tpStudyPassage: "p" };
const kept = l => Object.keys(DEVICE).every(k => l.m[k] === DEVICE[k]);
const clean = (l, s) => !["rrgActiveSession", "tpSeatLeft"].concat(Object.keys(MINE)).some(k => k in l.m) && !Object.keys(TAB).some(k => k in s.m);

(async function(){
  // ── Signing out ──
  for (const how of ["leave", "elsewhere"]){
    const label = how === "leave" ? "signing out: " : "signed out elsewhere, or the session ended: ";
    const l = store(Object.assign({ rrgActiveSession: record(A, A) }, MINE, DEVICE)), s = store(TAB);
    const server = { "rooms/ABCDEF": lobby(A, { [A]: person("Ann", { isHost: true }), [B]: person("Ben", { joinedAt: 3 }), [G]: person("Gus", { joinedAt: 5, isCoHost: true, coHostSince: 1 }), bot1: person("Bot", { isBot: true, joinedAt: 0 }) }) };
    const t = tab(l, server, s); t.watch(); await t.is(t.user(A));
    check(label + "the pill shows before", t.S.shows());
    if (how === "leave"){ await t.S.leave(t.auth.currentUser, "signedOut"); await t.is(null); } else await t.is(null);
    await idle();
    const r = server["rooms/ABCDEF"];
    check(label + "the seat is given up", !r.players[A]);
    check(label + "the co-host has the room", r.hostId === G && r.players[G].isHost === true && r.players[G].isCoHost === false);
    check(label + "the room is told, once", Object.values(r.chat || {}).map(c => c.key).join() === "sd.leftRoom,sd.nowHost");
    check(label + "with their own token", t.calls.length > 0 && t.calls.every(c => c.tok === "tok-" + A));
    check(label + "no pill, no record, nothing personal", !t.S.shows() && clean(l, s));
    check(label + "the device's own settings stay", kept(l));
  }
  { const l = store({ rrgActiveSession: record(A, A), rrgSentInvites: MINE.rrgSentInvites }), server = { "rooms/ABCDEF": lobby(A, { [A]: person("Ann", { isHost: true }), bot1: person("Bot", { isBot: true }) }) };
    const t = tab(l, server); t.watch(); await t.is(t.user(A)); await t.S.leave(t.auth.currentUser, "signedOut");
    check("alone in the room: it closes", !server["rooms/ABCDEF"]);
    check("and its invites go", t.calls.some(c => c.m === "DELETE" && c.p === "users/" + B + "/invites/ABCDEF")); }
  { // a game page in the room lets go by its own Leave, or quietly when it happened elsewhere
    const l = store({ rrgActiveSession: record(A, A) }), server = { "rooms/ABCDEF": lobby(B, { [A]: person("Ann"), [B]: person("Ben", { isHost: true }) }) };
    const log = [], t = tab(l, server); t.S.page({ id: () => (log.some(x => /^(leave|reset)/.test(x)) ? "" : A), code: () => "ABCDEF", leave: async () => { log.push("leave"); }, quiet: () => log.push("quiet"), reset: (why, code, mark) => log.push("reset " + why + " " + code + " " + mark) });
    t.watch(); await t.is(t.user(A)); const other = tab(l, server); other.watch(); await other.is(other.user(A));
    const plainSet = l.setItem; l.setItem = (k, v) => { l.m[k] = v; if (k === "tpSeatLeft") t.heard.storage({ key: k, newValue: v }); };
    await other.S.leave(other.auth.currentUser, "signedOut");
    check("a tab in the room hears of it before the seat goes", log.join("|") === "quiet|reset signedOut ABCDEF false"); check("the seat goes once", !server["rooms/ABCDEF"].players[A]);
    l.setItem = plainSet; log.length = 0; l.m.rrgActiveSession = record(A, A); server["rooms/ABCDEF"].players[A] = person("Ann"); await t.S.leave(t.auth.currentUser, "signedOut"); check("signing out inside the game uses its own Leave", log.join() === "leave"); }
  { const l = store({ rrgActiveSession: record(A, A) }), server = { "rooms/ABCDEF": lobby(B, { [A]: person("Ann"), [B]: person("Ben", { isHost: true }) }) }, t = tab(l, server); t.watch(); await t.is(t.user(A));
    t.auth.currentUser.getIdToken = async force => { if (force) throw { code: "auth/user-token-expired" }; return "tok-" + A; };
    check("a refused renewal signs the page out", await t.S._ended(true) === true && !server["rooms/ABCDEF"].players[A] && !t.S.shows()); }

  // ── Whose room it is ──
  { const l = store({ rrgActiveSession: record(G, "") }), t = tab(l, {}); t.watch();
    check("a guest's pill shows at once", t.S.shows()); await t.is(t.user(G, true)); check("and stays when their seat id is back", t.S.shows() && !!t.S.mine()); }
  { const l = store({ rrgActiveSession: record(A, A), tp_accounts: JSON.stringify([{ slot: 0, uid: A }]) }), t = tab(l, {}); t.watch(); check("a signed-in player's pill shows at once", t.S.shows()); await t.is(t.user(A)); check("and stays", t.S.shows()); }
  for (const who of [undefined, A]) for (const now of [null, B]){ const l = store({ rrgActiveSession: record(A, who) }), t = tab(l, {}); t.watch(); check("someone else's room never shows, not even for a moment", !t.S.shows()); await t.is(t.user(now)); check("and its record goes", !t.S.shows() && !("rrgActiveSession" in l.m)); }
  { const l = store({ rrgActiveSession: record("player_1", "", {}) }), t = tab(l, {}); t.watch(); await t.is(null); check("a guest whose seat has a made-up id keeps the pill", t.S.shows()); }
  { const l = store({ rrgActiveSession: record(G, ""), rrgGuestProfile: "{}" }), s = store({ rrgJoinInvite: "ZZZZZZ", rrgSeatToken: "t" }), server = { "rooms/ABCDEF": lobby(B, { [G]: person("Gus"), [B]: person("Ben", { isHost: true }) }) }, t = tab(l, server, s); t.watch(); await t.is(t.user(G, true)); await t.is(t.user(A));
    check("a guest who signs in gives up the guest seat", !server["rooms/ABCDEF"].players[G] && !t.S.shows()); check("but keeps the invite they were following", s.m.rrgJoinInvite === "ZZZZZZ" && !("rrgSeatToken" in s.m)); }
  { const l = store({ rrgActiveSession: record(A, A), tp_accounts: JSON.stringify([{ slot: 1, uid: A }]) }), server = { "rooms/ABCDEF": lobby(A, { [A]: person("Ann", { isHost: true }) }) }, t = tab(l, server); t.watch(0); await t.is(t.user(A)); await t.S.leave(t.auth.currentUser, "signedOut", 0); check("an account that only moved to another place on the device keeps its seat", !!server["rooms/ABCDEF"] && "rrgActiveSession" in l.m); }
  { const l = store({ "tp_of|fvBest": A, "tp_pb|Rv 1:1|typing": "{}", tp_accounts: JSON.stringify([{ slot: 0, uid: A }, { slot: 1, uid: B }]), tp_active_slot: "1" }), t = tab(l, {}); t.watch(1); await t.is(t.user(B)); check("after a switch, the last one's bests are not this one's", t.S.ofOther("fvBest")); t.S.claim("fvBest"); check("and are never taken over", !("tp_pb|Rv 1:1|typing" in l.m) && l.m["tp_of|fvBest"] === B); }

  // ── Handed on exactly as the games' own Leave does ──
  const t = tab(store(), {}); t.watch();
  const cast = { [A]: person("Ann", { isHost: true, joinedAt: 1 }), [B]: person("Ben", { joinedAt: 9 }), [G]: person("Gus", { joinedAt: 2, online: false, isCoHost: true }), [H]: person("Hal", { joinedAt: 4 }), bot2: person("Bot", { isBot: true, joinedAt: 0 }) };
  const mp = vm.runInNewContext("(" + fn(stamp, "mpPickHeir") + ")"), mp2 = vm.runInNewContext("(" + fn(fv, "mpPickHeir") + ")"), ip = vm.runInNewContext("(" + fn(imp, "impPickSuccessor") + ")");
  const casts = [cast, Object.assign({}, cast, { [B]: person("Ben", { joinedAt: 9, isCoHost: true }) }), { [A]: cast[A], [G]: cast[G] }, { [A]: cast[A], bot2: cast.bot2 }];
  casts.forEach((players, i) => { check("heir " + i + ": Stamp and Fast & Victorious", (mp({ players }, A) || "") === t.S._heirOf({ players, game: "stamp" }, A) && (mp2({ players }, A) || "") === t.S._heirOf({ players, game: "showdown" }, A)); check("heir " + i + ": Impostor", (ip({ players }, A) || "") === t.S._heirOf({ players, game: "impostor" }, A)); });
  const mid = { hostId: A, status: "playing", game: "impostor", players: Object.assign({}, cast, { [B]: person("Ben", { spectator: true }) }), imp: { phase: "clue" } };
  const lists = rounds.match(/const IMP_DAY_FIELDS[^\n]+\nconst IMP_ROUND_FIELDS[^\n]+/)[0].replace(/const /g, "var ");
  const own = vm.runInNewContext(lists + ";" + fn(rounds, "impClears") + ";function impPlayerOrder(r){ return Object.keys(r.players); }" + fn(imp, "impLobbyUpdates") + ";impLobbyUpdates")(mid);
  const sorted = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
  check("a round in Impostor ends the way the game ends it", sorted(own) === sorted(t.S._lobbyAgain(mid)));
  check("only a running round goes back to the lobby", !("status" in t.S._changes(Object.assign({}, mid, { imp: { phase: "results" } }), A)) && t.S._changes(mid, A).status === "lobby");

  // ── Every way out goes through it ──
  const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && /conn\.js/.test(read(f)));
  check("every page loads it, right after conn.js", pages.length >= 11 && pages.every(f => /<script src="conn\.js\?v=[\d.]+"><\/script>\n<script src="leave-seat\.js/.test(read(f))));
  const files = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f));
  files.forEach(f => { const s = read(f); for (const m of s.matchAll(/\b(?:auth|_auth|tpAuth\(\))\.signOut\(\)/g)){ const before = s.slice(Math.max(0, m.index - 3200), m.index); const line = s.slice(s.lastIndexOf("\n", m.index) + 1, s.indexOf("\n", m.index));
    if (f === "leave-seat.js" || /RRG\._auth\.signOut\(\)\.catch/.test(line)) continue;   // the page's own noticing; a stray copy of an account that is here in another slot
    check(f + ": leaves the seat before: " + line.trim(), /TPSeat\.leave\(/.test(before)); } });
  files.forEach(f => { const s = read(f); for (const m of s.matchAll(/\bguestClear\(\);/g)){ const at = s.lastIndexOf("function", m.index), head = s.slice(at - 60, m.index); check(f + ": guest mode is left through RRG.leaveGuest", /RRG\.leaveGuest = async function|function finishCement\(\)/.test(head) || /RRG\.leaveGuest/.test(s.slice(m.index - 260, m.index))); } });
  ["RRG.finishAdd", "RRG.switchAccount"].forEach(n => check(n + " leaves first", /rrgActiveLeaves\("switched"\)/.test(app.slice(app.indexOf(n + " = "), app.indexOf(n + " = ") + 900))));
  check("Origin's switch leaves first", /TPSeat\.leave/.test(fn(org, "tpSwitchAccount")));
  check("the record says whose room it is", /s\.who = RRG\.user \? RRG\.user\.uid : ""/.test(fn(app, "rrgSessionSet")));
  check("both pills ask whose it is", /TPSeat\.mine\(\)/.test(fn(app, "rrgRenderSessionPill")) && /TPSeat\.mine\(\)/.test(fn(org, "renderSessionPill")));
  [["stamp.html", stamp, "mpRestoreSessionRun"], ["fast-victorious.html", fv, "mpRestoreSessionRun"], ["impostor.html", imp, "impRestoreSession"]].forEach(g => { check(g[0] + ": goes back only into this person's room", /await TPSeat\.settled\(\); if \(!TPSeat\.mine\(\)\)/.test(fn(g[1], g[2]))); check(g[0] + ": lets go when told", /TPSeat\.page\(\{/.test(g[1])); check(g[0] + ": the room's code stays in the join box only for the way back", /RoomCodeInput"\)\.value = why === "signedIn" \|\| why === "elsewhere" \? code : "";/.test(g[1])); });
  check("a page waits for the seat to be given up", /TPSeat\.leaving\(\)/.test(fn(app, "rrgGo")));
  ["seat.signedOut", "seat.switched", "seat.signedIn"].forEach(k => check(k + " in English and Korean", new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app)));

  // ── Every stored key: a person's (leave-seat.js) or the device's (here, with why) ──
  const THE_DEVICES = {
    "tp_map_north": "the round map: north up instead of turning along, like a map one holds", "tp_map_hands": "how often the hint on the big map was seen here (one finger turns, two move), and what was done already",
    // look, sound, language, layout
    tp_theme: 1, tp_lang: 1, rrgMusicEnabled: 1, rrgMusicTrack: 1, rrgMusicVol: 1, rrgMusicMuted: 1, tpSoundBefore: 1, rrgMusicPlayNow: 1, tpSfxEnabled: 1, tpSfxVol: 1, tpVoiceOn: 1, rrgSidebar: 1, tpNavPinned: 1, tp_rail_collapsed: 1, tp_rail_collapsed_imp: 1, tpcFolded: 1, tpHomeHold: 1, tp_app: 1, thirteenPagesKbHint: 1, tp_hide_pct: 1,
    // this browser and its tabs
    tp_browser_instance: 1, tp_notify_lease: 1, tpWordsTabId: 1, tpWordsOwner: 1, "tpWordsAlive:": 1, tp_fresh: 1, tp_cine_flat: 1, tp_rw_seen: 1, tp_full_at: 1, tpAhead: 1, tp_last_game: 1, tp_raceShade: 1,
    // which accounts are here; each has its own copy or says whose it is
    tp_accounts: 1, tp_active_slot: 1, tp_add_slot: 1, rrgAccountCache: 1, rrgGoogleRedirect: 1, "tpWordsRevealed:": 1, "tpWordsPending:": 1, tp_online_status_: 1, stWholeKeep: 1, tp_turned: 1, tp_rooms_hosted: 1, tp_hs_steps: 1,
    // a guest's own, kept on this device alone (deleting it would lose their only copy)
    rrgGuestProfile: 1, rrgGuestVerses: 1, rrgGuestReview: 1, rrgGuestGoals: 1, rrgGuestWhere: 1, tpAchGuestTold: 1,
    // My house: a guest's shells (they come along to an account made here), the picture on Home's door (it says whose it is)
    tp_house_guest: 1, tp_house_pic: 1, "tp_house|": 1, "tp_kept|": 1, "tp_face|5|": 1,   // v2.359.0: faces as they are put together, nobody's name on them
    // a friend's invite somebody opened here: it waits up to a week for whoever signs in, and signing in is exactly what must not clear it (friend-link.js)
    tp_friend_invite: 1,
    // a bug report that waits for a line: it says whose it is and goes out only for that account, a week at most; the way back from signing in to report one; the page this tab was on
    tp_report_wait: 1, tp_to_report: 1, tp_last_page: 1,
    // whether the line on Impostor's private marks has been read on this device; the marks themselves go with the room (impNotes)
    impMarkKnown: 1,
    // how often the line on how to look around a garage was shown on this device (look-around.js)
    tp_looked: 1, tp_walked: 1,
    // how often the first words about riding were shown on this device (ride-ui.js)
    tp_ride_: 1,
    // whether one taps or types a whole verse on this device (world-verse.js)
    tp_whole_way: 1,
    // how light the 3D has to be on this device (TPGL in app-common.js)
    tp_ease: 1, tp_ease_most: 1, tp_gfx: 1, tp_first: 1,
    // whether this tab was opened to see the world without its warm look (cosy.js)
    tp_cosy: 1,
    // how often this tab has opened the world again after its 3D failed, and for which release (square.js)
    tp_sq_3d: 1, tp_sq_3d_new: 1,
    // whether every place was taken a moment ago, and whether this tab has heard of it (conn.js, soon.js)
    tpcFull: 1, tpSoonTold: 1,
    // helpers whose key is an argument
    rrgActiveSession: 1, tp_fv_solo_live_counter: 1
  };
  const theirs = [].concat(...Object.values(t.S.THEIRS), "tp_pb|*", "tp_acct_*", "thirteenPages").map(k => k.replace("*", ""));
  const known = k => theirs.some(x => k === x || (/[:|_]$/.test(x) && k.indexOf(x) === 0)) || Object.keys(THE_DEVICES).some(x => k === x || (/[:_]$/.test(x) && k.indexOf(x) === 0));
  const defs = {}; files.forEach(f => { for (const m of read(f).matchAll(/\b(LS_[A-Z_]+|[A-Z][A-Z_]*(?:KEY|STORE|PREFIX|PENDING|KEEP))\s*=\s*["'`]([^"'`]+)["'`]/g)) (defs[f + "|" + m[1]] = m[2]), (defs[m[1]] = defs[m[1]] || m[2]); });
  const LOOSE = /^(done|key|k|KEY|cacheKey|pbKey|slot === 0.*|sdSoloLiveCounterKey\(\)|rrgPrefLocalKey\(key\)|rrgAccountCacheKey\(\)|LS_MY_[A-Z]+|pair\[0\])$/;   // names a key built from one that is listed
  let seen = 0; files.filter(f => f !== "leave-seat.js").forEach(f => { for (const m of read(f).matchAll(/\b(?:lsSet|ssSet|setItem)\(\s*([^,\n]+?)\s*,/g)){ const e = m[1]; if (LOOSE.test(e)) continue; seen++;
    const lit = (e.match(/^["'`]([^"'`]+)["'`]/) || [])[1], name = (e.match(/^[A-Z_]+/) || [])[0], k = lit || defs[f + "|" + name] || defs[name];
    check(f + ": \"" + (k || e) + "\" is on the list of what goes at sign-out (leave-seat.js, THEIRS) or of what stays (this check)", !!k && known(k)); } });
  check("on a phone the other accounts' names stand whole, with Switch and Remove under them", /@media \(max-width:480px\)\{\s*\.acct-row:has\(button\)\{ flex-wrap:wrap; \}\s*\.acct-row:has\(button\) \.acct-row-main\{ flex:1 0 calc\(100% - 44px\)/.test(require("fs").readFileSync(require("path").join(__dirname, "..", "app.css"), "utf8")));
  check("the keys were found", seen > 40);
  check("a new key would be caught", !known("tpDraftOfMine"));
  console.log("check-v21730: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
