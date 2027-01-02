// check-v2-family — in 13 Overworld and My house every part of one kind looks and moves alike (the owner, 30 December 2026: "Check ui inconsistencies
// due to the ui overhall of the overworld and my house"). The family's rules stand in cosy.css, "one family". Reads the files; tests/family.mjs looks at the pages.
// Fails if: a part that can be chosen is blue there because cosy.css has no line for it, a new part brings colours of its own that cosy.css doesn't know
// (white boxes in the dark, cold greys on the cream), the cosy look moves a pressed thing (press.js alone does that), or a button's press ends by itself on a computer.
// A new part on purpose with its own colour (a drawn picture, a game's own colour): `node tests/check-v2-family.js keep` puts it on the list tests/family-known.json; say why in the commit.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
// the sheets of the two pages: linked there, and those their files fetch when a window first opens. What is loaded for the games alone isn't among them
const linked = [...new Set(["house.html", "square.html"].flatMap(p => [...read(p).matchAll(/href="([\w-]+\.css)\?v=/g)].map(m => m[1])))], later = ["world-verse", "merchant", "door-recite", "blessings", "jobs", "photos", "circuit", "circuit-race", "tree", "my-book", "fishing", "under", "ghost", "world-songs"].map(f => f + ".css").filter(f => fs.existsSync(path.join(root, f)));
const sheets = [...new Set([...linked, ...later])].filter(f => f !== "cosy.css" && f !== "press.css"), cosy = bare(read("cosy.css")), knows = new Set([...cosy.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]));
const COMMON = /^(sq|vl|on|off|active|sel|primary|tp-ic|is-[\w-]+|open|now|me|in|wide|no|yes)$/;       // too general to say that cosy.css means this very part
const rules = f => [...bare(read(f)).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim().replace(/\s+/g, " "), m[2]]).filter(([s]) => !/^(@|from\b|to\b|\d+%)/.test(s));
const known = s => [...s.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]).some(c => !COMMON.test(c) && knows.has(c));
/* chosen: honey, never the blue that means "go on". Not on these two pages: the dots of a game's opening, Settings' music, the word lists of Impostor */
const APART = /^\.ob-dot|^\.music-for|#ownSheet/, blue = [];
for (const f of sheets) for (const [s, d] of rules(f)) if (/\[aria-(pressed|checked|selected|current)|\.(on|active|sel|chosen|is-now|now)\b/.test(s) && /(background(-color)?|border-color|box-shadow|outline(-color)?)\s*:[^;]*var\(--accent[,)]/.test(d) && !APART.test(s) && !known(s)) blue.push(f + " " + s);
check("whatever can be chosen has its honey line in cosy.css: " + blue.join("; "), !blue.length);
/* colours of its own. The sheets every page of the site shares are looked at in tests/family.mjs, on the page */
const SHARED = /^(app|nav-groups|selector|shells|icons)\.css$/;
const LIST = path.join(__dirname, "family-known.json"), own = [], flat = v => { for (let n; (n = v.replace(/var\((?:[^()]|\([^()]*\))*\)/g, "")) !== v;) v = n; return v; };
for (const f of sheets.filter(f => !SHARED.test(f))) for (const [s, d] of rules(f)){ const L = d.split(/;(?![^(]*\))/).filter(x => /^\s*(background(-color)?|color|border(-color)?|box-shadow)\s*:/.test(x) && !/url\(|gradient\(/.test(x) && /#[0-9a-f]{3,8}\b|rgba?\(/i.test(flat(x))); if (L.length && !known(s)) own.push(f + " " + s); }
if (process.argv[2] === "keep"){ fs.writeFileSync(LIST, JSON.stringify([...new Set(own)].sort(), null, 1) + "\n"); console.log(own.length + " kept"); process.exit(0); }
const had = new Set(JSON.parse(fs.readFileSync(LIST, "utf8"))), fresh = own.filter(k => !had.has(k));
check("a new part takes the look's colours (--paper-c, --brown, --lip …) or gets its line in cosy.css: " + fresh.slice(0, 6).join("; ") + (fresh.length > 6 ? " and " + (fresh.length - 6) + " more" : ""), !fresh.length);
/* pressed: one place, by just its own edge */
const pushed = rules("cosy.css").filter(([s, d]) => /:active|\[data-held\]/.test(s) && (/translate[\w]*\s*[:(]/.test(d) || /box-shadow\s*:(?!\s*none)/.test(d))).map(r => r[0]); check("the cosy look pushes nothing down itself: " + pushed.join("; "), !pushed.length);
check("a press ends when the window is left, not when anything on the page loses its focus (on a computer that was every press)", /addEventListener\("blur", function\(ev\)\{ if \(ev\.target === window\) gone\(\); \}\)/.test(read("press.js")));
/* the friends online, the bell and the name in the top bar are one family: wherever a look names the bell it names the friends too. Forgotten there, their number stood white on pale blue on "What's that verse again?" (2 Jan 2027) */
const alone = ["shell-pills.css", "comic.css", "motion.css"].flatMap(f => rules(f).filter(([s]) => /\.tb-bell(?![\w-])/.test(s) && !/\.tb-friends/.test(s)).map(r => f + ": " + r[0].trim().slice(0, 70))); check("the friends online look like the bell beside them: " + alone.join("; "), !alone.length);
/* the family's own lines are there */
for (const [n, re] of [["close and back: a brown sign of 20 px", /button\.wv-x[^{]*\.tc-card \.tc-close\) > \.tp-ic\{ width:20px; height:20px/], ["a chosen row, card, face", /(?=[\s\S]*ws-see button\[aria-checked="true"\])(?=[\s\S]*\.co-face:not\(#c#c\)\[aria-pressed="true"\])[\s\S]*sb-item\.active/], ["a list that goes on fades at its foot", /ws-bag \.ws-in[^{]*\{[^}]*mask-image/], ["the hall's golden scene", /\.bl-btn\.is-main/]]) check("the family's line for " + n, re.test(cosy));
console.log((fail ? "FAILED" : "OK") + " check-v2-family: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
