// tests/check-v2-own-lists.js · players' own word lists for Impostor (own-lists.js, own-lists-ui.js; the owner, 27 December 2026:
// "Allow user to make a custom list. Accessible in their profile"). Fails when: a rude word or anything but plain words gets into a list or
// out of a room; a good word is refused because of the letters in it; an account's lists lose something between two devices, without a
// line, or when a guest signs up; a list with typed words is dealt to bots, counts alone for shells, or is drawn by Random and All;
// English and Korean differ.   node tests/check-v2-own-lists.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + name + (x === undefined ? "" : "\n      " + JSON.stringify(x))); } };
const app = read("app-common.js"), from = app.indexOf("const PROFANITY_BLOCKLIST"), at = app.indexOf("function containsProfanity("), filter = app.slice(app.lastIndexOf("\n\n", from), app.indexOf("\n}", at) + 2);
const world = store => { const c = { window: null, console, Date, Math, JSON, setInterval(){}, addEventListener(){}, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } }; c.window = c; vm.createContext(c);
  vm.runInContext(filter + "\nthis.containsProfanity = containsProfanity;", c); vm.runInContext(read("impostor-bank.js"), c); vm.runInContext(read("own-lists.js"), c); return c; };
const W = world({}), O = W.TPOwn, B = W.IMPOSTOR_BANK, plain = x => JSON.parse(JSON.stringify(x));

// 1. what a word may be
const good = ["Peacock", "Spices", "Cockatoo", "Raccoon", "Cocoon", "suspicion", "Campfire", "Wi-Fi", "7 & 12", "St. John's", "Grandmother's apple pie", "떡볶이", "김치찌개", "모닥불", "여호수아", "시온 산", "Vote of thanks", "Niño", "한"], no = good.filter(w => O.wrong(w));
check("good words are welcome", !no.length, no.map(w => [w, O.wrong(w)]));
check("rude ones are not, in both languages, also spelled out or stretched", ["shit", "s h i t", "Shiiit", "fuck you", "시발", "씨발", "peacock shit"].every(w => O.wrong(w) === "rude"), ["shit", "s h i t", "Shiiit", "fuck you", "시발", "씨발", "peacock shit"].map(w => [w, O.wrong(w)]));
check("nor what everybody says all the time, or the chat would stop", ["you", "Vote", "the word", "나", "안녕", "ㅋㅋㅋ"].every(w => O.wrong(w) === "common"));
check("nor nothing, signs, or a sentence", O.wrong("  ") === "empty" && O.wrong("🙂🙂") === "letters" && O.wrong("--") === "letters" && O.wrong("x".repeat(27)) === "long" && !O.wrong("x".repeat(26)) && O.wrong("가".repeat(16)) === "long" && !O.wrong("가".repeat(15)));
check("only letters, numbers and a few signs stay", O.clean("<b onclick=\"x\">Hi</b>\u202E\u200B{n}") === "b onclickxHi/bn" && !/[<>"{}\u200B-\u202E]/.test(O.clean("<\u202E>\"{}\u200Bx")));
check("letters piled up with marks are cut", O.clean("a" + "\u0301".repeat(50)).length <= 3);
check("several at once: lines, commas, numbers in front", O.split("1. Tent\n2) Lake, Boat;\t- Song\n\n7 & 12, 3 kings").join("|") === "Tent|Lake|Boat|Song|7 & 12|3 kings", O.split("1. Tent\n2) Lake, Boat;\t- Song\n\n7 & 12, 3 kings"));
const some = B.categories[0].words[1]; check("one of ours typed in either language is ours", O.match(some.w.toLowerCase()) === some && O.match(some.ko) === some && !O.match("Campfire"));

// 2. what a room holds, read again by everybody
const typed = i => ({ t: "Thing " + i, o: "물건 " + i }), eight = [1, 2, 3, 4, 5, 6, 7, 8].map(typed), bank8 = B.categories[1].words.slice(0, 8).map(w => ({ b: w.w }));
let c = O.room({ id: "l1", by: "p1", n: "Camp", w: eight }); check("a list becomes a topic", c && c.id === "own" && c.name === "Camp" && c.words.length === 8 && c.people === true && c.words[0].en === "Thing 1" && c.words[0].ko === "물건 1" && O.label(c.words[0], true) === "물건 1");
c = O.room({ id: "l1", by: "p1", n: "Ours", w: bank8 }); check("eight of ours: bots may play, and know clues", c && !c.people && c.words.every(e => e.clues.length));
check("one typed word makes it a list for people", O.room({ n: "x", w: [...bank8.slice(1), typed(1)] }).people === true);
c = O.room({ n: "fuck", w: [...eight, { t: "shit" }, { t: "<img src=x onerror=alert(1)>" }, { t: 7 }, null, { b: "__proto__" }, { t: "THING 1" }, { t: "x".repeat(500) }] }); check("a rude name, rude words, things that are no words and doubles never show", c && c.name === "Word list" && c.words.length <= 10 && !c.words.some(e => /shit|<|>/.test(e.w)) && !c.words.some((e, i) => i && O.same(e.w) === "thing1"), c && [c.name, c.words.map(e => e.w)]);
check("seven words, or no list, are no topic", !O.room({ n: "x", w: eight.slice(1) }) && !O.room(null) && !O.room("x") && !O.room({ w: { a: 1 } }));
check("never more than twenty-four", O.room({ n: "x", w: Array.from({ length: 200 }, (_, i) => ({ t: "Noun " + i })) }).words.length === O.MAX);
check("Firebase gives a list as an object with holes: read all the same", O.room({ n: "x", w: Object.fromEntries(eight.map((x, i) => [i * 3, x])) }).words.length === 8);

// 3. one account on two devices, on a pretend line
const cloud = { v: {}, ears: [] }, lay = (t, p, v) => { const ks = p.split("/"); let a = t; ks.slice(0, -1).forEach(k => { a = a[k] = a[k] || {}; }); if (v === null) delete a[ks[ks.length - 1]]; else a[ks[ks.length - 1]] = plain(v); };
const tidy = o => { for (const k in o) if (o[k] && typeof o[k] === "object"){ tidy(o[k]); if (!Object.keys(o[k]).length) delete o[k]; } return o; };
const tellAll = () => { tidy(cloud.v); cloud.ears.slice().forEach(e => { if (e.d.on) e.f({ val: () => Object.keys(cloud.v).length ? plain(cloud.v) : null }); }); };
const device = (store = {}) => { const w = world(store), d = { on: true, wait: [], w, O: w.TPOwn, store }, conflict = up => { const k = Object.keys(up); return k.some(a => k.some(b => a !== b && b.startsWith(a + "/"))); };
  const ref = { on: (x, f) => { cloud.ears.push({ d, f }); if (d.on) f({ val: () => Object.keys(cloud.v).length ? plain(cloud.v) : null }); return f; }, off: (x, f) => { cloud.ears = cloud.ears.filter(e => e.f !== f); }, update: up => { check("one write never holds a list and a part of it", !conflict(up), Object.keys(up)); return new Promise(yes => { const go = () => { Object.keys(up).forEach(p => lay(cloud.v, p, up[p])); tellAll(); yes(); }; if (d.on) go(); else d.wait.push(go); }); } };
  d.sign = uid => { d.O._who(() => uid ? { uid, db: { ref: () => ref } } : { guest: true }); d.O.on(() => {}); }; d.back = () => { d.on = true; d.wait.splice(0).forEach(f => f()); tellAll(); }; d.close = () => { cloud.ears = cloud.ears.filter(e => e.d !== d); d.on = false; d.wait = []; return device(store); }; return d; };
const words = d => plain(d.O.all().map(l => [l.name, l.words.map(x => x.t || x.b).sort()])), tick = () => new Promise(r => setImmediate(r));
(async () => {
  let a = device(), b = device(); a.sign(""); const g = a.O.make("Guest's", eight); check("a guest keeps a list on the device", a.O.all().length === 1 && !Object.keys(cloud.v).length && !!a.store.tp_lists_guest);
  a.sign("u1"); await tick(); check("at sign-up it goes along, once", Object.keys(cloud.v).join() === g && !a.store.tp_lists_guest && a.O.all().length === 1);
  b.sign("u1"); await tick(); check("the other device has it", JSON.stringify(words(b)) === JSON.stringify(words(a)));
  a.on = b.on = false; a.O.add(g, { t: "From A" }); b.O.add(g, { t: "From B" }); a.O.name(g, "Ours"); b.O.drop(g, b.O.get(g).words[0].id); check("without a line it shows at once", words(a)[0][1].includes("From A") && a.O.get(g).name === "Ours"); a.back(); b.back(); await tick(); await tick();
  check("both kept what both did", JSON.stringify(words(a)) === JSON.stringify(words(b)) && words(a)[0][0] === "Ours" && words(a)[0][1].includes("From A") && words(a)[0][1].includes("From B") && words(a)[0][1].length === 9, [words(a), words(b)]);
  a.on = false; a.O.add(g, { t: "Last" }); a = a.close(); a.sign("u1"); await tick(); await tick(); check("a page closed before it was sent sends it the next time", words(b)[0][1].includes("Last") && !Object.keys(a.store).some(k => /due/.test(k)), Object.keys(a.store));
  a.on = false; a.O.add(g, { t: "Too late" }); b.O.remove(g); a.back(); await tick(); await tick(); await tick(); check("removed on one device stays removed, and nothing of it is left behind", !a.O.all().length && !b.O.all().length && !Object.keys(cloud.v).length, cloud.v);
  const l = a.O.make("Back", eight); await tick(); const was = a.O.get(l); a.O.remove(l); a.O.back(was); await tick(); check("undo brings a list back whole", JSON.stringify(plain(b.O.get(l))) === JSON.stringify(plain(was)));
  a.on = false; const m = a.O.make("New", eight.slice(0, 2)); a.O.add(m, { t: "Third" }); a.O.name(m, "Newer"); a.O.drop(m, a.O.get(m).words[0].id); a.back(); await tick(); await tick(); check("made, changed and named without a line", b.O.get(m) && b.O.get(m).name === "Newer" && b.O.get(m).words.length === 2, words(b));
  for (let i = 0; i < 40; i++) a.O.make("L" + i, []); check("twelve lists at most", a.O.all().length === a.O.LISTS); for (let i = 0; i < 40; i++) a.O.add(l, { t: "More " + i }); check("twenty-four words at most", a.O.get(l).words.length === a.O.MAX); check("no word twice, in either language", a.O.add(m, { t: "third" }) === "twice" && a.O.add(m, { t: "New one", o: b.O.get(m).words[0].o || "third" }) === "twice");
  a.sign(""); check("signed out: the account's lists are out of sight", !a.O.all().length);

  // 4. the game
  const imp = read("impostor.html"), bank = read("impostor-bank.js");
  check("Random and All never draw from a player's list", !/id:\s*"own"/.test(bank) && !B.categories.concat(B.mix || []).some(x => x.id === "own"));
  check("bots and typed words never meet: at the start and when a round is dealt", /mpStartBtn"\)\.disabled = [^;]*impBotsLost\(/.test(imp) && /if \(!cat \|\| impBotsLost\(room, choice\)\) return;/.test(imp));
  check("shells and badges only when enough real people played", /categoryId === "own" && real\.length < TPOwn\.COUNTS \? null/.test(imp) && O.COUNTS === 3);
  check("every page reads the room's list for itself", /IMPOSTOR_BANK\.own = TPOwn\.room\(\(room\.imp \|\| \{\}\)\.own\)/.test(imp));

  // 5. the words, in both languages
  const ui = read("own-lists-ui.js"), t0 = ui.search(/\bW = \{/), T = vm.runInNewContext("(" + ui.slice(t0 + 4, ui.indexOf("\n};", t0) + 2) + ")"), holes = s => (s.match(/\{\w+\}/g) || []).sort().join(), off = Object.keys(T).filter(k => k !== "copyOf" && (T[k].length !== 2 || !/[가-힣]/.test(T[k][1]) || /[가-힣]/.test(T[k][0]) || (k !== "long" && holes(T[k][0]) !== holes(T[k][1]))));
  check("each line in English and Korean, with the same names and numbers", Object.keys(T).length > 40 && !off.length, off.map(k => T[k])); const lost = Object.keys(T).filter(k => !["empty", "letters", "long", "rude", "common"].includes(k) && !new RegExp("[\"']" + k + "[\"']|\\bt\\(\\w+ [^)]*" + k).test(ui.slice(ui.indexOf("\n};", t0)))); check("no line that nothing uses", !lost.length, lost);
  const ideas = vm.runInNewContext("(" + ui.slice(ui.indexOf("var IDEAS = ") + 12, ui.indexOf("\n];") + 2) + ")"); check("each idea to start from can be played", ideas.every(d => d.w ? d.w.length >= O.MIN && d.w.every(p => !O.wrong(p[0]) && !O.wrong(p[1])) : d.from.every(id => B.categories.some(x => x.id === id && x.words.length >= d.each)) && d.from.length * d.each >= O.MIN), ideas.map(d => d.from));
  console.log(bad ? `own lists: ${bad} of ${n} FAILED` : `own lists: ${n}/${n}`); process.exit(bad ? 1 : 0);
})();
