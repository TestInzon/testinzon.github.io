/* check-v2-pals.js · my friends inside 13 Universe (pals.js, door.js, square.js), in numbers: who stands where in the list, what can be done with them, and what never may.      node tests/check-v2-pals.js
   The owner, 2 Jan 2027: "ensure Join is not teleporting them to you (unless it's to an activity like the race one) but just leading to there". On the page: tests/pals.mjs */
const fs = require("fs"), path = require("path"), root = process.env.TP_ROOT || path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"); let n = 0, bad = 0;
const check = (w, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + w + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 400))); } };
const C = require(path.join(root, "pals.js")), W = C.W, steady = L => L, P = { x: 1, z: 1 }, f = (name, st, more) => Object.assign({ uid: "u" + name, name, st, doing: null, p: null, far: 1e6, lobby: null }, more);
/* the list */
{ const F = [f("Zoe", "available"), f("Ann", "busy"), f("Ben", "away"), f("Cal", "offline"), f("Dan", "available", { p: P, far: 80 }), f("Eve", "available", { p: P, far: 12 }), f("Fay", "available", { doing: "world" }), f("Gus", "offline", { p: P, far: 30 })], G = C.groups(F, [], steady), N = L => L.map(x => x.name).join();
  check("here: the nearest first, and somewhere in it last", N(G.here) === "Eve,Gus,Dan,Fay", N(G.here)); check("elsewhere: who has time first, who is busy last", N(G.on) === "Zoe,Ben,Ann", N(G.on)); check("whoever is offline is only counted", G.off === 1, G.off); }
/* what can be done */
{ const A = (x, see, can, asked, on) => C.acts(x, see, can, asked, on), near = f("A", "available", { p: P, far: 3 }), far = f("A", "available", { p: P, far: 90 }), else_ = f("A", "available");
  check("far off in the world: the way there, and asking over", A(far, "all", "knock").way === "go" && A(far, "all", "knock").ask === "yes"); check("on the way already", A(far, "all", "knock", false, "A").way === "on"); check("beside me: neither", !A(near, "all", "knock").way && !A(near, "all", "knock").ask); check("elsewhere: no way, but asking over", !A(else_, "friends", "knock").way && A(else_, "friends", "knock").ask === "yes");
  for (const s of ["off", "ghost", ""]) check("seen as \"" + s + "\": nobody is asked over", ["knock", "playing"].every(c => !A(far, s, c).ask && !A(else_, s, c).ask)); check("asked once, then not again", A(far, "all", "knock", true).ask === "asked"); check("nobody is called out of a round or while busy", A(else_, "all", "playing").ask === "round" && A(f("A", "busy"), "all", "knock").ask === "busy"); check("seen here but offline to the site: not asked", !A(f("A", "offline", { p: P, far: 50 }), "all", "knock").ask);
  check("into a lobby only where one is open", A(f("A", "available", { lobby: { g: "stamp", code: "X" } }), "all", "playing").join && !A(far, "all", "knock").join); }
/* the words */
for (const k in W){ const [e, o] = W[k], v = s => (s.match(/\{\w+\}/g) || []).sort().join(); check("\"" + e + "\" is there in both languages with the same things in it", W[k].length === 2 && /[가-힣]/.test(o) | /^\{/.test(e) && v(e) === v(o), W[k]); check("\"" + e + "\" has no dash", !/[–—]/.test(e + o)); }
/* nobody is ever moved */
const js = read("pals.js"), sq = read("square.js"), door = read("door.js"), lead = sq.slice(sq.indexOf("S.leadTo ="), sq.indexOf("S.leadTo =") + 700);
check("pals.js moves nobody", !/\bG\.me\s*\.\s*[xyz]\s*=|TPWay|\.body\b|toVillage|V\.walk/.test(js)); check("S.leadTo shows the way and sets nobody down", lead.length > 200 && /lead\.follow\(/.test(lead) && !/toVillage|TPWay|\.body\b|m\.x =/.test(lead.split("\n").slice(0, 3).join("\n")));
check("Join goes into a lobby and nowhere else", /function join\(u\)\{ var at = o\.lobby\(name\(u\)\); if \(!at\) return/.test(js) && /\?code="/.test(js));
/* privacy, and how little goes over the wire */
check("friends come from whoever the village hears and from their own presence, blocked ones never", /o\.folk\(\)\.forEach/.test(js) && /return !b\[u\]/.test(js)); check("pals.js itself asks Firebase for nothing", !/firebase|_db|\.ref\(/.test(js));
{ const m = /ref\.set\(\{ ([^}]+) \}\)/.exec(door.slice(door.indexOf("function over(uid)"))); check("the note holds what the rules let through and no place", !!m && (m[1].match(/(?:^|, )(\w+): /g) || []).map(x => x.replace(/\W/g, "")).sort().join() === "code,from,fromUid,game,ts", m && m[1]); }
check("the note goes with the page, and after three minutes", /ref\.onDisconnect\(\)\.remove\(\)/.test(door) && /OVER = 180000/.test(door) && /setTimeout\(stop, OVER\)/.test(door)); check("one place switches all of it off", /\bPALS: (true|false)/.test(sq) && /S\.PALS/.test(sq));
/* the page */
const html = read("square.html"); check("square.html brings both files", /pals\.css\?v=/.test(html) && /pals\.js\?v=/.test(html)); check("no :has() within a :has(): browsers drop the whole rule", !/:has\([^()]*(\([^()]*\)[^()]*)*:has\(/.test(read("pals.css")));
check("an arrow for more doesn't stay from the page before", /lay\(\); below\(\)/.test(read("float.js")));
console.log(bad ? `check-v2-pals: ${bad} of ${n} failed` : `check-v2-pals: ${n} passed`); process.exit(bad ? 1 : 0);
