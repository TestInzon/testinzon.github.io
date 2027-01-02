// God, Jesus, the Lamb and every name keep their capital letter, in all a game says by itself (January 3, 2027).
// Why: Impostor's clues were typed in small letters from end to end, so bots wrote "god gave it" and "jesus wept over it"; and the
// names written in Revelation 17:5 and 19:16 had lost their capitals in NIV 2011 and were missing altogether in NIV 1984.
// Read here: every word, clue, tag and hint of Impostor, every line of its bots, every English line of the site, every verse.
// What players type stays as they typed it. A false god would be small: put such a line into SMALL_IS_RIGHT, with its verse.
//   node tests/check-v2-capitals.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, why) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (why ? "\n      " + [].concat(why).slice(0, 12).join("\n      ") : "")); } };
const SMALL_IS_RIGHT = [];
const SMALL_IN_NIV = { "1:1": "revelation", "1:13": "son of man", "13:11": "lamb", "14:14": "son of man" };   // "one like a son of man", "like a lamb": so printed
const NAMES = ("god jesus christ messiah satan lucifer jerusalem zion babylon israel israelites egypt egyptians judah judea bethlehem nazareth galilee bethany jericho nineveh jordan sinai rome greece asia patmos " +
  "euphrates tigris ephesus smyrna pergamum thyatira sardis philadelphia laodicea armageddon magog abaddon apollyon sodom gomorrah eden gethsemane golgotha samaria samaritan samaritans tarsus damascus " +
  "adam noah abraham isaac ishmael jacob esau joseph moses aaron miriam joshua samson samuel david goliath solomon elijah elisha isaiah jeremiah ezekiel daniel jonah ahaz ahab jezebel balaam balak baal naaman " +
  "pharaoh herod pilate mary joseph john peter andrew james matthew thomas judas zacchaeus lydia antipas gabriel immanuel caesar reuben simeon levi issachar zebulun manasseh naphtali asher benjamin " +
  "revelation genesis exodus bible passover sabbath pentecost gentiles gentile jews jew greek hebrew christian christians lord lamb creator baptizer").split(" ");
const w = {}; new Function("window", read("impostor-bank.js"))(w); const B = w.IMPOSTOR_BANK, all = B.categories.flatMap(c => c.words).concat(B.retired || []);
B.categories.find(c => c.id === "people").words.forEach(e => { const n = e.w.split(" ")[0].toLowerCase(); if (!NAMES.includes(n)) NAMES.push(n); });   // whoever stands on Impostor's list
const ONE = new RegExp("\\b(" + NAMES.join("|") + ")(?:['’]s?)?\\b"), TWO = /holy spirit|spirit of god|spirit descending|our father|ten commandments|alpha and omega|king of kings|lord of lords|son of god|son of man|babylon the great/;
const small = s => { const m = String(s).match(ONE) || String(s).match(TWO); return m && !SMALL_IS_RIGHT.includes(s) ? m[0] : ""; };
check("the check itself sees a small name, and only that", small("god gave it") && small("god's gift") && small("like the spirit descending") && !small("God gave it") && !small("godly") && !small("the ark") && !small("king of beasts"));

// ── Impostor: what bots and cards say ──
const said = all.flatMap(e => [e.w, e.hint].concat((e.clues || []).map(c => c.t), e.tags || []).filter(Boolean).map(t => [e.w, t]));
check("the whole list is read (" + said.length + " lines of " + all.length + " words)", all.length >= 135 && said.length > 1400);
const bad = said.filter(x => small(x[1])); check("every name in Impostor's words, clues, tags and hints has its capital letter", !bad.length, bad.map(x => x[0] + ": " + x[1]));
const father = [["God", "Father"], ["Son of God", "the Father's own"], ["Right to sit on Jesus’ throne", "as with his Father"]];
check("the Father is written large where God is meant, small for Abraham", father.every(([n, t]) => all.find(e => e.w === n).clues.some(c => c.t === t)) && all.find(e => e.w === "Abraham").clues.some(c => c.t === "father of many nations"));
const one = {}; said.forEach(([, t]) => { const k = t.toLowerCase(); (one[k] = one[k] || new Set()).add(t); });
const two = Object.keys(one).filter(k => one[k].size > 1 && !["father", "son"].includes(k) && !all.some(e => e.w.toLowerCase() === k)); check("no clue is written in two ways, so nothing can be told from its letters", !two.length, two.map(k => [...one[k]].join(" / ")));
// Everybody's clues come out of this one list, impostor or not: no bot has words or letters of its own.
const html = read("impostor.html"); check("bots compare tags and clues without looking at large and small", /x\.toLowerCase\(\) === t\.toLowerCase\(\)/.test(html) && /seen\[low\]/.test(html));
const talk = [...read("impostor-talk.js").matchAll(/\["((?:[^"\\]|\\.)*)", "(?:[^"\\]|\\.)*[가-힣](?:[^"\\]|\\.)*"\]/g)].map(m => m[1]), tb = talk.filter(small); check("and in every line bots say in the chat and on the stand (" + talk.length + ")", talk.length > 200 && !tb.length, tb);

// ── The site's own lines ──
const files = fs.readdirSync(root).filter(f => /\.js$/.test(f) && !/^(translations-|impostor-bank)/.test(f)); let lines = 0; const off = [];
files.forEach(f => { for (const m of read(f).matchAll(/\ben: ?"((?:[^"\\\n]|\\.)*)"/g)){ lines++; const t = m[1].replace(/<[^>]*>|https?:\S+|\{\w+\}/g, " "); if (small(t)) off.push(f + ": " + t.slice(0, 90)); } });
check("and in every English line of the site (" + lines + ")", lines > 2500 && !off.length, off);

// ── The verses, wherever they stand ──
const P = {}; new Function("window", read("translations-niv2011.js") + "\n" + read("translations-niv1984.js"))(P); const T = P.__TRANS_PARTS, J = JSON.parse(read("translations.json")), O = {};
read("origin.html").split("\n").forEach(l => { const m = l.match(/^\s*(niv2011|niv1984): (\[\{.*\}\]),?\s*$/); if (m) O[m[1]] = JSON.parse(m[2]); });
const at = (b, c, v) => (b[c - 1].verses.find(x => x[0] === v) || [])[1] || "", NAME = "BABYLON THE GREAT THE MOTHER OF PROSTITUTES AND OF THE ABOMINATIONS OF THE EARTH.", KING = "KING OF KINGS AND LORD OF LORDS.";
for (const [n, t] of [["niv2011", "was a mystery: " + NAME], ["niv1984", "on her forehead: MYSTERY " + NAME]]) for (const [place, b] of [["the games", T[n]], ["Origin", O[n]], ["translations.json", J[n]]]){
  check(n + ", " + place + ": the names of 17:5 and 19:16 stand there whole, in capitals", !!b && at(b, 17, 5).endsWith(t) && at(b, 19, 16).endsWith("this name written: " + KING));
  const s = b.flatMap(c => c.verses.filter(v => small(v[1]) && small(v[1]) !== SMALL_IN_NIV[c.chapter + ":" + v[0]] || /theshore|doubleedged|‘ “/.test(v[1])).map(v => c.chapter + ":" + v[0] + " " + (small(v[1]) || "a slip of the keys"))); check(n + ", " + place + ": no small name and no known slip in 404 verses", b.reduce((a, c) => a + c.verses.length, 0) === 404 && !s.length, s);
  check(n + ", " + place + ": the same words as in the games", JSON.stringify(b.map(c => c.verses)) === JSON.stringify(T[n].map(c => c.verses)));
}
console.log((fail ? "FAILED" : "OK") + " check-v2-capitals: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
