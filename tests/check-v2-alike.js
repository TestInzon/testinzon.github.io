// tests/check-v2-alike.js — v2.423.0 (the owner, 26 December 2026: "fix any ui inconsistencies"). The part of tests/alike.mjs
// that needs no browser: where a difference comes from, before it can be seen.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok){ pass++; console.log("PASS  " + n); } else { fail++; console.log("FAIL  " + n + (x && x.length ? ": " + [].concat(x).slice(0, 8).join(" · ") : "")); } };
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html")), css = Object.fromEntries(fs.readdirSync(root).filter(f => f.endsWith(".css")).map(f => [f, bare(read(f))]));

// 1. A game's look stays in the game. A rule in a game's sheet for plain tags reaches every window the whole site shares.
const shared = ["pp-panel", "sidebar", "cp-sheet", "tc-backdrop", "bdv", "status-menu", "ach-pop", "rv-sheet"], comic = css["comic.css"];
const rules = [...comic.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => !/^\s*transition:none;?\s*$/.test(m[2])).map(m => m[1].trim()), parts = r => { let d = 0, w = "", out = []; for (const c of r){ if (c === "(") d++; if (c === ")") d--; if (c === "," && !d){ out.push(w.trim()); w = ""; } else w += c; } return [...out, w.trim()]; };
// (h1 and the fields to fill in may stay: no shared window has either)
const leaks = rules.flatMap(parts).filter(s => /^(button|a|h[2-6]|p|label|b|i|span|div)(?![\w-])/.test(s) && !/:not\(:is\(/.test(s) && !/\.(?!sd-)[\w-]+/.test(s) && !/#/.test(s));
check("comic.css has no rule for a plain tag that a shared window could catch", !leaks.length, leaks);
const btn = rules.find(r => /^button:where\(:not\(:is\(/.test(r)) || "";
check("the comic button leaves out every shared window", shared.every(c => btn.includes("." + c)), shared.filter(c => !btn.includes("." + c)));

// 2. One size of a kind stands in selector.css, and the sheets take it from there.
const sel = css["selector.css"];
for (const t of ["--btn", "--btn-small", "--close", "--window", "--window-shadow"]) check("selector.css sets " + t + ", and it is used", new RegExp(":root\\{[^}]*" + t + ":").test(sel) && Object.values(css).some(c => c.includes("var(" + t)));
const again = Object.entries(css).filter(([f, c]) => f !== "selector.css" && f !== "cosy.css" /* the warm look gives the world and My house their own window shadow, held by check-v2-cosy.js */ && /(^|[{;\s])--(btn|btn-small|close|window|window-shadow)\s*:/.test(c)).map(x => x[0]); check("nobody else sets them", !again.length, again);
const closers = Object.entries(css).flatMap(([f, c]) => [...c.matchAll(/([^{}]*\.(?:tc-close|sd-sheet-close|rv-close|cp-x|lv3-pop-x))\s*\{([^{}]*)\}/g)].filter(m => /[;{\s]width:/.test(" " + m[2]) && !/width:var\(--close/.test(m[2])).map(m => f + " " + m[1].trim())); check("a round button that closes a window never types its own size", !closers.length, closers);

// 3. Whoever has the bar at the top has all it opens. busy.html lacked the sheets and scripts of the shells and the change of character: your photo's window looked broken there, and a press did nothing.
const need = ["selector.css", "status.css", "bell.css", "shells.css", "character.css", "bell.js", "shells.js", "character.js", "status.js", "handbook.css", "handbook.js"], bar = pages.filter(f => /src="bell\.js|class="[^"]*\btopbar\b/.test(read(f)) && !/^emailed/.test(f));
for (const f of bar){ const s = read(f), miss = need.filter(n => !new RegExp('(href|src)="' + n.replace(".", "\\.") + "\\?").test(s)); check(f + " loads everything the top bar opens", !miss.length, miss); }
check("the pages with the bar were found", bar.length >= 12, [String(bar.length)]);

// 4. The same words for the same thing. One English text has one Korean one, unless it means two things.
const TWO = { "Preview": "a sound to hear, a passage to see", "Remove": "a friend is deleted, an account on this device only taken off it", "and": "between names, between things", "{a}": "a chapter, a verse", "{a} to {b}": "chapters, verses, a score", "Match starting…": "a sign, a line in the chat" };
const by = new Map(); for (const f of fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f))) for (const m of read(f).matchAll(/["']([\w.]+)["']\s*:\s*\{\s*en:\s*"((?:[^"\\]|\\.)*)"\s*,\s*ko:\s*"((?:[^"\\]|\\.)*)"/g)){ const e = m[2].trim(); if (!by.has(e)) by.set(e, new Map()); by.get(e).set(m[3].trim(), m[1]); }
const twice = [...by].filter(([e, k]) => k.size > 1 && !TWO[e]).map(([e, k]) => `"${e}" is ${[...k].map(([x, n]) => x + " (" + n + ")").join(" and ")}`); check("one English text has one Korean one (" + by.size + " texts)", by.size > 1200 && !twice.length, twice);
const idle = Object.keys(TWO).filter(e => !by.has(e) || by.get(e).size < 2); check("no exception that isn't one any more", !idle.length, idle);

// 5. Signs are drawn, never typed: a typed one is another size and weight on every phone. (A line that is only said, like "✓ That name is available.", may keep its tick.)
const typed = [...by].filter(([e]) => /^[✕✖×▾▴▲▼►▶]|[▾▴▲▼]$/.test(e)).map(([e, k]) => `"${e}" (${[...k.values()][0]})`).filter(x => !/org\.|^"[▶✓✕▲▼▾]"/.test(x)); check("no button's words begin or end with a typed sign", !typed.length, typed);
// 6. A person's window paints itself again when their badges arrive, on every page (only friends.html did, elsewhere it stayed empty).
check("a person's window follows what arrives", /rrgFpWire\(el\); RRG\.onChange\(function\(\)\{ if \(rrgFp\.uid\) rrgFpRender\(\); \}\)/.test(read("app-common.js")));
// 7. A step that ends a friendship waits in a menu, never open beside a friendly button (the owner, 26 Dec 2026: "block button maybe hide it, not so close to Visit their garage").
const app = read("app-common.js"), ends = [...["app-common.js", "friends.html", "lobby.js", "settings.html"].flatMap(f => [...read(f).matchAll(/data-fp-block="ask"|data-remove="/g)].map(m => [f, read(f).slice(Math.max(0, m.index - 700), m.index)]))].filter(([, s]) => !/[.'" ]row-menu|querySelector/.test(s)).map(x => x[0]);
check("Block and Remove friend stand in the three dots' menu", !ends.length && /class="kebab fp-dots" data-fp-menu aria-haspopup="true" aria-expanded=/.test(app), ends); check("the three dots have a spoken name", /data-fp-menu[^>]*aria-label="' \+ rrgT\("fp\.options"/.test(app));
// 8. A number stays with its sign and its words: every row of numbers is made by countersRow.
const rows = [["app-common.js", "trackersText"], ["app-common.js", "countersText"]].filter(([f, n]) => !new RegExp("function " + n + "\\([^]{0,1100}?countersRow\\(").test(read(f))).map(x => x[1]); check("numbers and their words never break apart", !rows.length && /profileCounters"\)\.innerHTML = countersRow\(/.test(read("profile.html")) && /\.fp-who \.ct\{ white-space:nowrap/.test(read("app.css")), rows);
// 9. A window whose whole veil scrolls keeps room for the scroll bar on both sides, or it steps 4 px aside while it opens (v2.455.0, seen on Reviews' plan).
const veil = [["review.css", ".rv-sheet{"], ["app.css", ".peek-overlay{"]].filter(([f, s]) => { const c = read(f), i = c.indexOf("\n" + s); return i < 0 || !/scrollbar-gutter:stable both-edges/.test(c.slice(i, c.indexOf("}", i))); }).map(x => x[1]); check("a window doesn't step aside when its scroll bar comes", !veil.length, veil);
console.log("check-v2-alike: " + (fail ? fail + " FAILED" : "all " + pass + " passed")); process.exit(fail ? 1 : 0);
