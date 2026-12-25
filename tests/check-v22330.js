// check-v22330: a choice of one out of a few, in a frame, is the same part everywhere, and its corners are worked out,
// never typed (the owner, 25 Dec 2026, on Impostor's "1 | 2": "Selector here doesn't fill in the 1 or it doesn't look
// clean", "The rounded corner should do the cool mathematical matching like we did for the home page pills").
// Here: the rule and who uses it. How it comes out on the screen is measured by tests/center.mjs, on every page.
//   node tests/check-v22330.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "");
const all = fs.readdirSync(root), css = all.filter(f => f.endsWith(".css")), code = all.filter(f => /\.(html|js)$/.test(f));

// 1. The shared rule: radius from height, gap and edge; the part inside = the frame's less edge and gap.
const S = bare(read("selector.css"));
check("the frame's radius is worked out from its height, gap and edge", /--seg-r:\s*calc\(var\(--seg-h\) \/ 2 \+ var\(--seg-gap\) \+ var\(--seg-edge\)\)/.test(S));
check("the chosen part's radius is the frame's less edge and gap", /\.tp-seg\) > button\{[^}]{0,400}border-radius:calc\(var\(--seg-r\) - var\(--seg-edge\) - var\(--seg-gap\)\)/.test(S));
check("the gap round it is the padding and the space between, one value", /\.tp-seg\)\{[^}]{0,200}gap:var\(--seg-gap\);[^}]{0,200}padding:var\(--seg-gap\);/.test(S));
check("the rule outranks the games' button rules", S.includes(":is(#seg#seg#seg, .tp-seg) > button{"));
check("the status menu's chosen row follows the menu's corner", /\.status-menu\{ --sp-r:calc\(16px - 1px - 6px\)/.test(bare(read("status.css"))) && /\.sp-opt\.sel:not\(:disabled\):hover\{[^}]{0,80}border-radius:var\(--sp-r/.test(bare(read("status.css"))));

const home = code.filter(f => /\.html$/.test(f) && read(f).includes('href="shell-pills.css')), without = home.filter(f => !read(f).includes('href="selector.css'));
check("every page with the shell loads selector.css: " + without.join(", "), home.length > 8 && !without.length);

// 2. Nobody else gives one of these a corner, an edge or a clip of its own.
const own = [];
for (const f of css.concat(code.filter(f => f.endsWith(".html")))) for (const m of bare(read(f)).matchAll(/([^{}<>;]{1,400})\{([^{}]{0,1200})\}/g))
  if (/tp-seg|lv3-seg|theme-seg|lang-seg|st-kind|st-lens/.test(m[1]) && !/#seg#seg#seg/.test(m[1]) && /(?:^|[;\s])(?:border-radius|border|overflow|padding)\s*:/.test(m[2])) own.push(f + ": " + m[1].trim().slice(0, 80));
check("only the shared rule shapes a selector: " + own.join(" | "), !own.length);

// 3. Every group that was one of these is the shared part.
const uses = (f, re, n) => { const g = [...read(f).matchAll(re)]; check(f + ": " + n + " selectors here, each with tp-seg (found " + g.length + ")", g.length >= n && g.every(m => /\btp-seg\b/.test(m[0]))); };
uses("impostor.html", /<div[^>]{0,200}id="impCountRow"[^>]{0,200}>/g, 1);
uses("stamp.html", /<div[^>]{0,200}id="st(?:Lobby)?(?:Kind|Len)Modes"[^>]{0,200}>/g, 4);
uses("settings.html", /<div[^>]{0,120}(?:theme|lang)-seg[^>]{0,200}>/g, 2);
uses("app-common.js", /<div class="[^"]{0,60}theme-seg"/g, 1);
uses("origin.html", /<div class="[^"]{0,60}theme-seg"/g, 1);
const loose = []; for (const f of code) for (const m of read(f).matchAll(/class="([^"]{0,80}(?:lv3-seg|theme-seg|lang-seg)(?![\w-])[^"]{0,40})"/g)) if (!/\btp-seg\b/.test(m[1])) loose.push(f + ": " + m[1]);
check("no selector is left with a frame of its own: " + loose.join(" | "), !loose.length);

check("Impostor's 1 | 2 keeps its width on a phone when the words beside it change: it has the row under them to itself (v2.360.0)", /@media \(max-width:699px\)\{ body\.imp-page #impSettings \.lv3-set:has\(\.lv3-seg:not\(\.hidden\)\)\{ flex-wrap:wrap; \}/.test(read("impostor-cine.css")) && /#lobbyPanel\.lv3 \.lv3-seg\{ width:100%; flex:1 1 100%; \}/.test(read("lobby.css")));

// 4. The measuring check still measures, in both languages, light and dark, phone and computer.
const C = read("tests/center.mjs");
check("center.mjs measures the corners and says so when it stops looking", /less edge and gap is/.test(C) && /frames < 60/.test(C) && /1440/.test(C) && /390/.test(C) && /"ko"/.test(C) && /"dark"/.test(C));
console.log(`check-v22330: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
