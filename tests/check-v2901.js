// check-v2901 — what the look at v2.89.0 on Test turned up (24 Dec 2026).
// Fails if any of these comes back:
//  1 a line about one verse or round still showing on the next one (Stamp)
//  2 Origin missing a colour name that a shared stylesheet uses, so dark
//    mode falls back to a light colour
//  3 the results key breaking in the middle of a meaning on a phone
//  4 a marked word's spoken label carrying the verse's punctuation
// node tests/check-v2901.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const st = read("stamp.html"), app = read("app-common.js"), org = read("origin.html");
const fn = (src, name) => { const i = src.indexOf("\nfunction " + name + "("); if (i < 0) return ""; const j = src.indexOf("\n}", i); return src.slice(i, j + 2); };

// 1 — run the real skip with a line showing
const said = [], noted = [];
const ctx = { stPlay: { finished: false, verseIdx: 0, wordIdx: 3, lastStamp: 2, verses: [{}, {}], masks: [[0, 1, 2, 3, 4], [0]], log: {} }, stSfx: { run: 6 }, stLogMiss: i => noted.push("m" + i), stFeedback: t => said.push(t), stSkipEmptyVerses(){}, stWriteProgress(){}, stAfterProgress(){}, stResting: () => false, stSoloMaybeDone(){} };
vm.createContext(ctx); vm.runInContext(fn(st, "stSkipVerse") + "\nstSkipVerse();", ctx);
check("Skip verse moves on and clears the line", ctx.stPlay.verseIdx === 1 && said.length === 1 && said[0] === "");
check("v2.98.0: it ends the run and marks the words given up", ctx.stSfx.run === 0 && noted.join() === "m3,m4");
check("a solo round opens with no line left over", /stFeedback\((backRound \? stBackLine\(stPlay\) : )?stCarryLine\(stSolo\.start, stPlay\)\)/.test(fn(st, "stSoloBegin")));
check("a room round opens with no line left over", /stFeedback\(own\.heldOut \? RRG\.t\([^)]*"st\.spectating"\) : (backRound && !stPlay\.words \? stBackLine\(stPlay\) : )?stCarryLine\(sr\.start, stPlay\)\)/.test(st));

// 2 — every colour name in the sheets Origin loads exists on Origin, light and dark
const block = sel => { const i = org.indexOf("\n" + sel + " {\n"); return org.slice(i, org.indexOf("\n}", i)); };
const names = s => new Set([...s.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
const sheets = [...org.matchAll(/href="([\w-]+\.css)\?/g)].map(m => m[1]);
check("Origin's stylesheets were found", sheets.length >= 5);
const own = names(org), miss = new Set(); sheets.forEach(f => names(read(f).replace(/\/\*[\s\S]*?\*\//g, "")).forEach(n => own.add(n)));   // v2.423.0: a name may stand in another sheet Origin loads (the shared sizes are in selector.css)
sheets.forEach(f => { const c = read(f).replace(/\/\*[\s\S]*?\*\//g, ""), here = names(c);
  for (const m of c.matchAll(/var\((--[\w-]+)/g)) if (!own.has(m[1]) && !here.has(m[1]) && !app.includes('"' + m[1] + '"')) miss.add(f + " " + m[1]); });
check("Origin names every colour its shared sheets use: " + [...miss].join(", "), miss.size === 0);
const l = names(block(":root")), d = names(block('[data-theme="dark"]'));
["--accent", "--panel", "--paper", "--paper-2", "--border", "--border-strong", "--inset", "--inset-2"].forEach(v => check("Origin has " + v + " in light and dark", l.has(v) && d.has(v)));
// and they match the hub's own values
const hub = read("app.css"), val = (s, v) => { const m = s.match(new RegExp(v + ":\\s*(#[0-9A-Fa-f]{6})\\b")); return m && m[1].toUpperCase(); };
const hubDark = hub.slice(hub.indexOf('\n[data-theme="dark"]{'));
["--accent", "--panel", "--paper", "--border", "--border-strong", "--inset", "--inset-2"].forEach(v => {
  check(v + " matches the hub in light", val(block(":root"), v) === val(hub, v));
  check(v + " matches the hub in dark", val(block('[data-theme="dark"]'), v) === val(hubDark, v)); });

// 3 — four whole pieces in both languages, and the page's own copy matches
const leg = app.match(/"sd\.legend":\s*\{ en: "((?:[^"\\]|\\.)*)", ko: "((?:[^"\\]|\\.)*)"/);
const pieces = s => { let n = 0, depth = 0; for (const t of s.matchAll(/<(\/?)span\b[^>]*>/g)){ if (t[1]) depth--; else { if (!depth) n++; depth++; } } return n; };
check("results key has four pieces in English and Korean", !!leg && pieces(leg[1]) === 4 && pieces(leg[2]) === 4);
check("results key has no loose separators", !!leg && !/·/.test(leg[1] + leg[2]));
check("results key wraps piece by piece", /\.legend\{[^}]*display:flex; flex-wrap:wrap/.test(hub));
check("the page's first copy is the same text", !!leg && read("fast-victorious.html").includes('data-i18n-html="sd.legend">' + leg[1].replace(/\\"/g, '"') + "</p>"));

// 4
const c4 = { rrgT: k => k, escapeHTML: s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;") };
vm.createContext(c4); vm.runInContext(fn(app, "markedWordHTML"), c4);
const lab = w => (c4.markedWordHTML(w, { status: "missed" }).match(/aria-label="([^"]*)"/) || [])[1];
check("spoken label drops the verse's punctuation", lab("place.") === "place. sd.youMissed" && lab("\u201cWrite") === "Write. sd.youMissed" && lab("\uc694\ud55c,") === "\uc694\ud55c. sd.youMissed");
check("the word on screen keeps its punctuation", />place\.<\/span>$/.test(c4.markedWordHTML("place.", { status: "missed" })));
console.log("check-v2901: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
process.exit(fail ? 1 : 0);
