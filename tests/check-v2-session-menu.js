// check-v2-session-menu: what to do with a room without going back into it (session-menu.js).
// The owner, 26 Dec 2026: "Allow to close a session without re-entering it (perhaps like a right click on the
// "return to session" button opens a context menu to either open, give host/co-host (if applicable), leave, close,
// etc). And for mobile, a tap and hold".
// Runs leave-seat.js against a pretend database and reads the pages, and fails if:
//   · a page draws the button without its dots, or loads no menu for them; or the button is drawn anew each time
//   · Origin's words are not the ones the other pages use
//   · hands change in a round, or to a bot, somebody gone, or from somebody who isn't the host
//   · the games write a change of hands otherwise than the menu does
//   · closing isn't the host menu's own closing; or leaving says "you went on to another lobby"
//   · the menu knows anything about a round of Impostor but that one is on
// node tests/check-v2-session-menu.js   (tests/session-menu.mjs presses it in a browser)
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const src = read("session-menu.js"), code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/ .*/g, ""), app = read("app-common.js"), org = read("origin.html"), seat = read("leave-seat.js"), one = read("one-lobby.js"), host = read("host-menu.js"), css = read("session-menu.css");

// ── On every page with the button ──
const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && /src="one-lobby\.js/.test(read(f)));
check("the pages were found", pages.length >= 15);
pages.forEach(f => { const s = read(f), at = x => s.search(new RegExp(x)); check(f + " loads the menu, after what it stands on", at('src="session-menu\\.js') > at('src="one-lobby\\.js') && at('src="one-lobby\\.js') > at('src="leave-seat\\.js') && /href="session-menu\.css/.test(s)); });
check("the shared bar gives the button its dots", /slot\._pill !== html[^\n]*slot\.innerHTML = html;[^\n]*\}\n  if \(window\.TPSession\) TPSession\.dress\(slot\);/.test(app));
check("Origin does too, and leads into the room itself", /if \(sessionSlot\._pill === now\) return;/.test(org) && /TPSession\.dress\(sessionSlot\)/.test(org) && /a\.href = HUB \+ tpGameUrl\(s\.game\) \+ \([^\n]*"\?code=" \+ s\.code/.test(org) && /TPSession\.use\(\{ face: tpAvatarHTML \}\)/.test(org));

// ── The words ──
const line = (s, k) => (s.match(new RegExp('^\\s*"' + k.replace(/\./g, "\\.") + '":\\s*(\\{ en: ".*?", ko: ".*?" \\})', "m")) || [])[1];
const keys = [...new Set((code.match(/"(sess|host|sd|shell|seat|still|quiet)\.[\w.]+"/g) || []).map(k => k.slice(1, -1)).filter(k => !/\.$/.test(k)).concat("sd.lv.host", "sd.lv.cohost"))];
check("it has its words (" + keys.length + ")", keys.length > 30);
keys.forEach(k => { const a = line(app, k), o = line(org, k); check(k + ": in both languages, the same on Origin", !!a && /[가-힣]/.test(a) && a === o); });

// ── What it does is written once, for the host menu too ──
check("no write of its own but what TPSeat hands it", !/\.ref\(|\.update\(|hostId:|isCoHost"\]|closing:/.test(code) && /TPSeat\.shut\(/.test(code) && /TPSeat\.sweep\(/.test(code) && /TPSeat\.sharing\(/.test(code) && /TPSeat\.giving\(/.test(code) && /TPRooms\.out\(/.test(code));
check("the host menu closes with the same", /TPSeat\.shut\(/.test(host) && /TPSeat\.sweep\(/.test(host) && !/closeReason/.test(host));
check("what leaving costs is said by one-lobby.js", /core\(\)\.cost\(/.test(code) && /say: w/.test(one));
check("it opens no line and takes no place", !/TPConn\.need|TPConn\.lobby|\.on\(|once\("value"/.test(code));
check("Impostor: only that a round is on, nothing of who is what", !/reveal|\brole\b|ghost|vote|silenced|night|clues|impostorId|spectator/i.test(code.replace(/setAttribute\("role"[^\n]*?\);|role="/g, "")) && (code.match(/\.imp\b/g) || []).length === 1 && /\(room\.imp \|\| \{\}\)\.phase !== "results"/.test(code));
["fast-victorious.html", "stamp.html", "impostor.html"].forEach(f => { const s = read(f); check(f + ": a seat given up elsewhere says whether you left or moved on", s.includes("RRG.leftWords(moved, was)") && !s.includes('RRG.leftWords("moved"')); });
check("left has its words", /why === "left" \? "seat\.left"/.test(app));

// ── Holding ──
check("a held finger: 450 ms, let go of when it slides, its click goes nowhere", /HOLD_MS = 450, SLIP = 10/.test(code) && /if \(swallow && on\(e\)\)\{ swallow = false; e\.preventDefault\(\); e\.stopImmediatePropagation\(\);/.test(code));
check("no menu of the phone's own, no selected words", /-webkit-touch-callout:none/.test(css) && /user-select:none/.test(css) && /addEventListener\("contextmenu"/.test(code));
check("the dots are 44 to press", /sess-more[^{]*\{[^}]*width:44px; height:44px/.test(css));

// ── The changes themselves ──
(async () => {
  const id = c => c.repeat(28), A = id("a"), B = id("b"), C = id("c"), db = {}, asked = []; let down = false, n = 0;
  const w = { localStorage: null, URL, JSON, Object, Array, String, Number, Date, Promise, Infinity, RegExp, setInterval(){}, atob: s => Buffer.from(s, "base64").toString("binary"), setTimeout: (f, ms) => ms > 3000 ? setTimeout(f, 1e4).unref() : setTimeout(f, Math.min(ms, 4)), addEventListener(){}, document: { dispatchEvent(){} }, CustomEvent: function(){} };
  const store = { m: {}, getItem(k){ return k in this.m ? this.m[k] : null; }, setItem(k, v){ this.m[k] = String(v); }, removeItem(k){ delete this.m[k]; }, key(i){ return Object.keys(this.m)[i] || null; }, get length(){ return Object.keys(this.m).length; } }; w.localStorage = store; w.sessionStorage = store; w.window = w;
  w.fetch = async (url, q) => { const p = new URL(url).pathname.replace(/^\/|\.json$/g, ""), m = (q && q.method) || "GET"; asked.push(m + " " + p); if (down) throw new TypeError("line");
    if (m === "PATCH"){ const up = JSON.parse(q.body), host = db[p] && db[p].hostId; if (up.status === "closed" && host !== A) return { ok: false }; db[p] = Object.assign(db[p] || {}, up); } if (m === "DELETE") delete db[p]; return { ok: true, json: async () => m === "GET" ? db[p] || null : {} }; };
  vm.createContext(w); vm.runInContext(seat, w);
  const user = { uid: A, isAnonymous: true, getIdToken: async () => "t" }; w.TPSeat.watch({ currentUser: user, onIdTokenChanged: f => f(user) }, { ref: p => ({ toString: () => "https://x.test/" + p, push: () => ({ key: "k" + (++n) }) }) }, 0);
  const T = w.TPSeat, rm = x => Object.assign({ hostId: A, status: "lobby", players: { [A]: { name: "Ann", isHost: true }, [B]: { name: "Ben" }, [C]: { name: "Cat", online: false }, bot: { name: "Bot", isBot: true } } }, x), chat = up => Object.keys(up).filter(k => k.startsWith("chat/")).map(k => up[k]);
  const g = T.giving(rm(), A, B); check("handing over: the new host, and I stay a co-host", g.hostId === B && g["players/" + B + "/isHost"] === true && g["players/" + B + "/isCoHost"] === false && g["players/" + A + "/isHost"] === false && g["players/" + A + "/isCoHost"] === true && typeof g["players/" + A + "/coHostSince"] === "number");
  check("the lobby's chat says it", chat(g).length === 1 && chat(g)[0].key === "sd.nowHost" && chat(g)[0].kind === "event" && chat(g)[0].params.name === "Ben");
  const gi = T.giving(rm({ game: "impostor" }), A, B); check("Impostor's own form of it", gi["imp/ask"] === null && chat(gi)[0].from === "system" && chat(gi)[0].event === true && !("kind" in chat(gi)[0]));
  check("never in a round, in all three", [{ status: "playing" }, { status: "starting" }, { status: "playing", game: "impostor", imp: { phase: "vote" } }].every(x => T.giving(rm(x), A, B) === null && !T.handsFree(rm(x))));
  check("on results it may", [{ status: "finished" }, { status: "scoreboard" }, { status: "playing", game: "impostor", imp: { phase: "results" } }].every(x => !!T.giving(rm(x), A, B)));
  check("not to a bot, to somebody gone, to nobody, or by somebody else", T.giving(rm(), A, "bot") === null && T.giving(rm(), A, C) === null && T.giving(rm(), A, "x") === null && T.giving(rm({ hostId: B }), A, C) === null && T.giving(rm(), A, A) === null);
  const co = T.sharing(rm(), A, B, true); check("a co-host is made, and unmade", co["players/" + B + "/isCoHost"] === true && chat(co)[0].key === "sd.nowCoHost" && T.sharing(rm(), A, B, false) === null && T.sharing(rm({ hostId: B }), A, C, true) === null);
  const m = read("impostor.html").match(/function impPromoteHost\(pid\)\{[\s\S]*?\n\}/)[0]; check("the games hand over with the same fields", Object.keys(gi).filter(k => !k.startsWith("chat/")).every(k => m.includes(k.replace(/players\/a+\/|players\/b+\//, "")) || /imp\/ask/.test(k) && m.includes('"imp/ask": null')));
  db["rooms/AAAAAA"] = rm(); let up = await T.shut("AAAAAA", rm(), A, "Ann"); check("the host closes: marked for everybody, older pages too", up.closing.by === A && up.closing.name === "Ann" && db["rooms/AAAAAA"].status === "closed"); await T.sweep("AAAAAA", A, true, true, Date.now); check("then the room is gone", !db["rooms/AAAAAA"]);
  db["rooms/BBBBBB"] = rm({ hostId: B }); up = await T.shut("BBBBBB", rm(), A, "Ann"); check("handed over a moment ago: closed as a co-host's word", !!up && db["rooms/BBBBBB"].closing.by === A && db["rooms/BBBBBB"].status === "lobby");
  db["rooms/CCCCCC"] = rm(); down = true; check("no line: nothing is called closed", await T.shut("CCCCCC", rm(), A, "Ann") === undefined && !db["rooms/CCCCCC"].closing); down = false;
  check("left, and not moved on to another lobby", /leave\(\{ code: code, playerId: id \}, "left"\)/.test(one) && /why: why \|\| "moved", at/.test(one) && /s\.why === "left" \? "left" : "moved"/.test(one));
  console.log("check-v2-session-menu: " + (fail ? fail + " failed, " : "all ") + pass + " passed"); process.exit(fail ? 1 : 0);
})();
