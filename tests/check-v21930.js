#!/usr/bin/env node
/* check-v21930.js — v2.193.0. The chat icon stood 3 px left in Impostor's lobby: it kept
   a gap for a label it doesn't have (the owner, 25 December 2026: "how can we prevent this
   lack of centering that we've seen twice now"). The painted pixels are measured by
   tests/center.mjs; this one holds the rules that make centring come by itself. */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok, more) => { n++; if (!ok){ bad++; console.log("  ✗ " + name + (more ? ": " + more : "")); } };
const src = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)).map(f => [f, read(f).replace(/\\"/g, '"')]), icons = read("icons.css"), app = read("app.css"), lobby = read("lobby.css");

check("an icon alone in a named button gets no label gap", /:is\(button, a, summary, kbd, \[role="button"\]\)\[aria-label\] > \.tp-ic:is\(:only-child, [^{]*\{ display:block; margin:0 auto;/.test(icons));
const alone = [], both = [], typed = [];
for (const [f, s] of src){
  for (const m of s.matchAll(/<span class="tp-ic[^"]*"[^>]*><\/span>(?:<span[^>]{0,120}(?:count|badge|unread)[^>]{0,120}>[^<]{0,9}<\/span>)?<\/(?:button|summary)>/g)){ const tag = s.slice(Math.max(0, m.index - 900), m.index), i = Math.max(tag.lastIndexOf("<button"), tag.lastIndexOf("<summary")), open = tag.slice(i); if (i >= 0 && />\s*$/.test(open) && !/aria-label/.test(open)) alone.push(f + " " + open.slice(0, 90)); }
  for (const m of s.matchAll(/<(button|a|summary)\b[^>]{0,400}aria-label=[^>]{0,300}>\s*<span class="tp-ic[^"]*"[^>]*><\/span>\s*([^<\s'"+][^<]*)/g)) both.push(f + " " + m[2].slice(0, 40));
  for (const m of s.matchAll(/<(button|kbd)\b[^>]{0,500}>\s*([✕×✖⋯⋮☰‹›＋+−–])\s*</g)) typed.push(f + " " + m[2]);
}
check("a button that shows only an icon has an aria-label (that's how it is known)", !alone.length, alone.join(" | "));
check("a named button with an icon and words: its gap would be lost, wrap the words in a span and give the button a gap", !both.length, both.join(" | "));
check("no sign typed as a letter alone in a button: the device's font decides where it stands. Use tp-ic", !typed.length, typed.join(" | "));
check("the folded side panel's arrow is drawn", ["fast-victorious.html", "stamp.html", "impostor.html"].every(f => /ToggleBtn"\)\.innerHTML = RRG\.ic\(collapsed \? "left" : "right"\)/.test(read(f))));

const pill = f => (read(f).match(/<button[^>]*sd-chat-pill[^>]*>/) || [""])[0].replace(/id="\w+"/, "");
check("the three lobbies' chat button is the same", pill("impostor.html") && pill("impostor.html") === pill("stamp.html") && pill("stamp.html") === pill("fast-victorious.html"));
check("the count sits on its corner and never moves the icon", /\.sd-chat-pill \.sd-pill-count\{ position:absolute;/.test(app));
check("the drawings are moved to the middle of their square", /viewBox='0 1\.07 24 24'/.test((lobby.match(/--lv3-i-chat:url\([^)]*/) || [""])[0]) && /const OFF = \{[^}]*chat:\[0,1\.07\]/.test(read("tools/build-icons.js")));
check("the painted pixels are measured at every release", /node tests\/center\.mjs/.test(read("tests/run-all.sh")) && fs.existsSync(path.join(root, "tests/center.mjs")));
console.log(bad ? `check-v21930: ${bad} of ${n} FAILED` : `check-v21930: ${n}/${n} passed`); process.exit(bad ? 1 : 0);
