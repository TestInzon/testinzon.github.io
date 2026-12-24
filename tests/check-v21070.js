// check-v21070 — nothing another person writes can become part of the page
// (v2.107.0). Fails if a page reads the database without safe.js right after it,
// if safe.js lets a tag or a quote through where no text belongs, if there is
// more than one escapeHTML or it stops escaping quotes, or if a figure from a
// room is drawn without being made a number first. node tests/check-v21070.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f));
pages.filter(p => /firebase-database-compat\.js/.test(read(p))).forEach(p =>
  check(p + ": safe.js loads straight after the database", /firebase-database-compat\.js"><\/script>\s*<script src="safe\.js(\?v=[\d.]+)?"><\/script>/.test(read(p))));
// run it against a stand-in database
function Snap(k, v){ this.key = k; this._v = v; } Snap.prototype.val = function(){ return JSON.parse(this._v); };
const w = { document: { documentElement: { style: { setProperty(){ w.hidden = true; } } } }, location: { origin: "a" }, firebase: { database: { DataSnapshot: Snap } } };
w.window = w; w.self = w; w.top = w; vm.createContext(w); vm.runInContext(read("safe.js"), w);
const evil = '9"><b x=`1`', got = new Snap("ROOM", JSON.stringify({ players: { p1: { name: "Tom & \"Jo\" <3", pct: evil, points: 7, online: true }, [evil]: { name: "x" } }, list: [evil, 4], chat: { a: { text: "1 < 2" } } }).replace('"p1"', '"__proto__":{"a":1},"p1"')).val();
check("free text arrives as typed", got.players.p1.name === 'Tom & "Jo" <3' && got.chat.a.text === "1 < 2");
check("a score can't carry a tag or a quote", !/[<>"`]/.test(got.players.p1.pct) && !/[<>"`]/.test(got.list[0]));
check("numbers and yes/no stay what they were", got.players.p1.points === 7 && got.players.p1.online === true && got.list[1] === 4);
check("an entry with a tag in its own key is dropped", Object.keys(got.players).join() === "p1");
check("a plain value is cleaned by its own key", new Snap("status", JSON.stringify(evil)).val().indexOf("<") === -1 && new Snap("name", JSON.stringify("a<b")).val() === "a<b");
check("not hidden on its own", !w.hidden);
const f = Object.assign({}, w, { hidden: false, top: { get location(){ throw new Error("other site"); } } }); f.window = f; f.self = f; vm.createContext(f); f.document.documentElement.style.setProperty = () => { f.hidden = true; }; vm.runInContext(read("safe.js"), f);
check("hidden inside somebody else's site", f.hidden === true);
// one escapeHTML, quotes included
const defs = pages.concat(fs.readdirSync(root).filter(x => /\.js$/.test(x))).filter(x => /function escapeHTML\(/.test(read(x)));
check("one escapeHTML on the whole site (" + defs.join(", ") + ")", defs.join() === "app-common.js");
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", s.indexOf(")", i)); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };
[["app-common.js", "escapeHTML"], ["fv-cine.js", "esc"], ["status.js", "esc"], ["review.js", "esc"]].forEach(([file, name]) => {
  const c = vm.createContext({}); vm.runInContext(fn(read(file), name), c);
  check(file + " " + name + ": tags and quotes", c[name]('<a b="c">') === "&lt;a b=&quot;c&quot;&gt;" && c[name](5) === "5" && c[name](null) === "");
});
check("Origin's tpEsc escapes quotes everywhere it is defined", (read("origin.html").match(/function tpEsc\(s\)\{[\s\S]{0,60}\[&<>"'\]/g) || []).length === (read("origin.html").match(/function tpEsc\(/g) || []).length);
const fv = read("fast-victorious.html"), st = read("stamp.html");
check("Fast & Victorious: board figures are numbers", !/\+ (top|entry)\.(pct|correct|total) \+/.test(fv.replace(/textContent = .*/g, "")) && !/data-(points|wins)=\\"" \+ \(r\.rec/.test(fv) && /function sdNum\(v\)\{ return Number\(v\) \|\| 0; \}/.test(fv));
check("Stamp the Word: board figures are numbers", !/<b>" \+ r\.total \+/.test(st) && !/data-points="' \+ r\.total/.test(st) && /function stNum\(v\)\{ return Number\(v\) \|\| 0; \}/.test(st));
check("account ids are escaped in the friends list", !/="' \+ [fr]uid \+ '"/.test(read("friends.html") + read("app-common.js")));
// the second sign-in device
const ix = read("index.html"), ac = read("app-common.js"), drv = fn(ix, "attemptHandoffVerify");
const cx = vm.createContext({ RRG: {} }); vm.runInContext(ac.slice(ac.indexOf("RRG.handoffNumber = "), ac.indexOf("RRG.handoffIdFromUrl = ")), cx);
const ids = [...Array(400)].map((_, i) => "ABCDEFGHJKMNPQRSTUVW" + i.toString(36).toUpperCase() + "XYZ");
check("two digits, the same on both devices, spread out", ids.every(i => /^\d\d$/.test(cx.RRG.handoffNumber(i)) && cx.RRG.handoffNumber(i) === cx.RRG.handoffNumber(i)) && new Set(ids.map(i => cx.RRG.handoffNumber(i))).size > 60);
check("the link is handed over only after the number matches", drv.indexOf("RRG.handoffNumber(handoffId)") > -1 && drv.indexOf("RRG.handoffNumber(handoffId)") < drv.indexOf("RRG.handoffVerify(handoffId)") && (ix.match(/handoffVerify\(/g) || []).length === 1 && /tries >= 3/.test(drv));
["pairLabel", "pairH", "pairSub", "pairField", "pairBtn", "pairWrong", "pairStop"].forEach(k => check("signin." + k + " in both languages", new RegExp('"signin\\.' + k + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(ac)));
console.log("check-v21070: " + (fail ? fail + " failed, " : "") + pass + " passed"); process.exit(fail ? 1 : 0);
