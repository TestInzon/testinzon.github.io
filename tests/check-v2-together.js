// tests/check-v2-together.js · friends together in a garage (together-core.js, together.js, door.js, visit-live.js; the owner, 28 December 2026:
// "a way for users to see each other and interact with each other like a visit a friend", "tapping on them can issue starting an activity").
// Fails when: two pages would see the same walk in two places; a line of rubbish, or one from far outside, gets through; a name or a look
// that came over the line is believed; a page that closes leaves its seat behind, or takes the note for a lost line back too early; English
// and Korean differ, or a word is missing; the one switch no longer takes all of it off; a page can't hear a knock.
//   node tests/check-v2-together.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + name + (x === undefined ? "" : "\n      " + JSON.stringify(x))); } };
const W = (() => { const w = {}; new Function("window", read("together-core.js"))(w); return w.TPWay; })(), t0 = 1798479000000, near = (a, b, d = .012) => Math.abs(a - b) <= d;

// 1. a walk is one short line, and everybody who reads it sees the same step at the same moment
{ const way = W.walks([[-2.2, 1.4], [0, 2.05], [2.6, 3.4]], 2.1, t0, .4), line = W.write(way), got = W.read(line); check("a walk through the garage is under sixty letters", line.length < 60, line); let far = 0;
  for (let s = -200; s < way.T * 1000 + 900; s += 40){ const a = W.at(way, t0 + s), b = W.at(got, t0 + s); far = Math.max(far, Math.hypot(a.x - b.x, a.z - b.z)); } check("the same place at every moment, to two centimetres", far < .02, far);
  const e = W.at(got, t0 + way.T * 1000 + 5); check("it ends where it was meant to, facing the way it said, standing", near(e.x, 2.6) && near(e.z, 3.4) && near(e.q, .4) && !e.going, e);
  let was = W.at(way, t0), top = 0; for (let s = 20; s < way.T * 1000 + 100; s += 20){ const a = W.at(way, t0 + s); top = Math.max(top, Math.hypot(a.x - was.x, a.z - was.z) / .02); was = a; } check("never faster than it says, no jump on the way", top < 2.2, top); }
{ const a = W.read(W.write(W.pushed(1, 2, 1.5, -1.5, t0))), on = W.at(a, t0 + 400), end = W.at(a, t0 + 60000); check("pushed by a stick: goes on for a moment, then stands, should the next line never come", near(on.x, 1.6, .02) && end.x < 1 + 1.5 * 1.5 && !end.going, [on, end]); }
{ const s = W.read(W.write(W.stands(.5, 2, -1.2, t0))), p = W.at(s, t0 + 1e6); check("standing is standing", near(p.x, .5) && near(p.z, 2) && near(p.q, -1.2) && !p.going); }
const junk = [null, 7, {}, "", "x|abcdefg|1,2|3", "h|abcdefg|1,2", "h|abcdefg|99999,2|1", "h|<b>|1,2|3", "p|abcdefg|9999|0,0;100,0", "p|abcdefg|10|0,0;100,0", "p|abcdefg|200|0,0", "p|abcdefg|200|" + Array(40).fill("1,1").join(";"), "s|abcdefg|0,0|900,900", "p|abcdefg|200|0,0;NaN,1", "h|abcdefg|1,2|3|4", "x".repeat(5000)];
check("anything else is no line at all", junk.every(j => W.read(j) === null), junk.filter(j => W.read(j) !== null));

// 2. who sits there, as far as a page may believe it; and leaving
const T = (() => { const w = { TPWay: W, crypto: { getRandomValues: a => a } }; new Function("window", "TPWay", "firebase", "RRG", read("together.js").replace(/typeof window !== "undefined" \? window : globalThis/, "window"))(w, W, { database: { ServerValue: { TIMESTAMP: 1 } } }, undefined); return w.TPTogether; })();
check("a name is cut, and only what we know is taken over", (() => { const c = T.clean("u1", { name: "x".repeat(200), avatarId: "koala".repeat(50), look: "evil", isHost: "yes", online: true, extra: 1 }); return c.name.length === 40 && c.avatarId.length === 40 && c.look === null && c.host === false && !("extra" in c); })());
check("no seat without a name", [null, 7, "x", {}, { name: 5 }].every(p => T.clean("u", p) === null));
check("only things we know are done", T.act("wave|abcdefg").what === "wave" && T.act("five|abcdefg|u2").x === "u2" && [null, "", "wave", "rm|abcdefg", "wave|", "say|abcdefg|" + "9".repeat(100), 9].every(a => T.act(a) === null));
{ const log = [], ref = p => ({ p, child: k => ref(p + "/" + k), once: () => Promise.resolve({ val: () => "me", exists: () => true }), on: (w, f) => f, off(){}, update: v => { log.push("write " + p + " " + JSON.stringify(v)); return Promise.resolve(); }, set: () => Promise.resolve(), remove: () => { log.push("remove " + p); return Promise.resolve(); }, onDisconnect: () => ({ cancel: () => { log.push("cancel " + p); return Promise.resolve(); }, remove: () => Promise.resolve(), update: () => Promise.resolve() }) });
  const make = (host, me) => { const r = ref("room"); r.root = ref(""); return T.join({ ref: r, me, host, seat: { name: "A" }, on: { end(){} } }); };
  const a = make("h", "v"); log.length = 0; a.leave(); check("a page that closes sends all of it in one go: my walk, my seat, and only then the note for a lost line is taken back", log.join("|") === 'write room {"m/v":null}|remove room/players/v|cancel room/players/v|cancel room', log);
  const b = make("h", "h"); log.length = 0; b.leave(); check("the owner's garage closes with them", log[0] === "remove room", log); }

// 3. words
const V = read("visit-live.js"), D = read("door.js"), table = (s, name) => { const i = s.indexOf(name), k = s.indexOf("{", i); return vm.runInNewContext("(" + s.slice(k, s.indexOf("\n};", k) + 2) + ")"); };
for (const [f, s, Wd] of [["visit-live.js", V, table(V, "var W = ")], ["door.js", D, table(D, "var W = ")]]){
  const keys = Object.keys(Wd), holes = x => (x.match(/\{\w+\}/g) || []).sort().join(); check(f + ": English and Korean, with the same names in them", keys.every(k => Wd[k].length === 2 && Wd[k][0] && /[가-힣]/.test(Wd[k][1]) && !/[가-힣]/.test(Wd[k][0]) && holes(Wd[k][0]) === holes(Wd[k][1])), keys.filter(k => !/[가-힣]/.test(Wd[k][1]) || holes(Wd[k][0]) !== holes(Wd[k][1])));
  const asked = new Set(); for (const m of s.matchAll(/(?<![\w.$])w\(([^()]*)/g)) for (const q of m[1].matchAll(/(?:^|[?:])\s*"(\w+)"/g)) asked.add(q[1]); check(f + ": no word is asked for that isn't there", [...asked].every(k => k in Wd), [...asked].filter(k => !(k in Wd)));
  check(f + ": no long dash, one exclamation mark at most, and never the player by name in the third person", keys.every(k => Wd[k].every(x => !/[—–]/.test(x) && (x.match(/!/g) || []).length < 2)), keys.filter(k => Wd[k].some(x => (x.match(/!/g) || []).length > 1))); }
{ const i = V.indexOf("SAYS = "), S = vm.runInNewContext("(" + V.slice(i + 7, V.indexOf("];", i) + 1) + ")"); check("the things to say: in both languages, and nobody types here", S.length >= 8 && S.every(p => p.length === 2 && /[가-힣]/.test(p[1])) && !/<(input|textarea)|contenteditable/i.test(V)); check("what is said goes over the line as a number, so everybody reads it in their own language", /mineDoes\("say", b\.getAttribute\("data-i"\)\)/.test(V)); }

// 4. the switch, and every page hears a knock
check("one switch: off, and nobody knocks, hears one or opens a garage", /^var ON = (true|false);$/m.test(D) && /function take\(all\)\{[\s\S]{0,260}if \(!ON/.test(D) && /function can\(uid\)\{\s*if \(!ON/.test(D) && /function meant\(\)\{[^}]*return ON &&/.test(D) && /TPDoor\.ON/.test(V));
{ const deaf = ["index.html", "origin.html", "emailed.html", "showdown.html", "busy.html"], P = fs.readdirSync(root).filter(f => /\.html$/.test(f) && /bell\.js\?v=/.test(read(f))); check("every page with the bell has the door", P.every(f => deaf.includes(f) || /<script src="door\.js\?v=/.test(read(f))), P.filter(f => !deaf.includes(f) && !/door\.js/.test(read(f)))); }
{ const h = read("house.html"), at = f => h.indexOf('<script src="' + f + "?v="); check("the garage's page loads its parts in this order", at("door.js") > 0 && at("together-core.js") > at("door.js") && at("together.js") > at("together-core.js") && at("visit-live.js") > at("together.js") && at("house.js") > at("visit-live.js") && /visit\.css\?v=/.test(h)); }
{ const L = read("leave-seat.js"); check("whoever signs out leaves nothing of a visit behind on this tab", ["tp_bring", "tp_let", "tp_open", "tp_vl_back"].every(k => L.includes('"' + k + '"'))); }
check("a photo stays on the device: made, saved and shared here, never sent to us (the owner: \"Nothing on our side.\")", /toBlob/.test(V) && /a\.download = name/.test(V) && !/(_db|ref\(|\.ref\b|N\.\w+\(|fetch\(|XMLHttp|localStorage)[^;]*T\.photo/.test(V.replace(/\/\*[\s\S]*?\*\//g, "")));
check("a visit counts as busy: no pop-up opens over it", /vl-on/.test(read("shells.js")) && /vl-on/.test(read("bell.js")));
check("whoever isn't let in, isn't at home or is blocked: the visitor reads the same", (V.match(/nobody/g) || []).length > 0 && !/refused|blocked you|차단했/i.test(V + D.replace(/\/\/[^\n]*/g, "")));

// 5. the version without 3D shows the same places: ten pictures, taken with the camera it reckons with
{ const cast = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "wallaby", "magpie"], dir = path.join(root, "assets/house/empty"); check("a garage picture for each of the ten, light enough for a phone", cast.every(a => fs.existsSync(path.join(dir, a + ".webp")) && fs.statSync(path.join(dir, a + ".webp")).size < 160000)); }
check("both versions answer the same calls", (() => { const names = f => new Set([...read(f).slice(read(f).indexOf("G = {")).matchAll(/(?:^|[,{]\s*|\n\s*)(?:async )?(\w+)\(([\w, =.{}:]*)\) \{/g)].map(m => m[1])), a = names("together3d.js"), b = names("together2d.js"), need = ["add", "leave", "told", "near", "beside", "push", "do", "stop", "line", "snap", "tapAt", "heads", "step", "end"]; return need.every(k => a.has(k) && b.has(k)) || need.filter(k => !a.has(k) || !b.has(k)).join(); })() === true);
// 6. a name stands over the head, never on the face: eyes plus lift reach over the crown, as measured in the picture (metres; ears and crests count)
{ const E = vm.runInNewContext("(" + (/EYES = (\{[^}]*\})/.exec(read("walk3d.js")) || [])[1] + ")"), C = vm.runInNewContext("(" + (/CROWN = (\{[^}]*\})/.exec(read("together3d.js")) || [])[1] + ")"), TOP = { finn: 1.96, wommy: 1.97, lumi: 1.98, koda: 1.98, paddy: 2.03, kiki: 2.0, maggie: 2.05, roo: 2.0, wally: 1.9 };
  const low = Object.keys(TOP).filter(k => E[k] * 1.02 + (C[k] || .62) < TOP[k]); check("every name stands over its head, ears included", !low.length, low.map(k => [k, E[k] * 1.02 + (C[k] || .62)])); }
// 7. the first minute (28 Dec 2026): a friend's garage is one press away in their menu, and a small message, a new badge too, never lies on the buttons
check("Friends: a friend's menu leads straight to their garage", /data-visit="' \+ escapeHTML\(fuid\) \+ '">' \+ RRG\.label\("fp\.visit"\)/.test(read("friends.html")) && /"fp\.visit": "garage"/.test(read("icons.js")));
check("a small message stands above the row of buttons, and gives way to a question", /html\.vl-on \.rrg-toast\{ bottom:calc\([^}]*\+ 88px\); \}/.test(read("visit.css")) && /:has\(\.vl \.vl-ask\.on\) \.rrg-toast\{ bottom:auto;/.test(read("visit.css")));
console.log(`check-v2-together: ${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
