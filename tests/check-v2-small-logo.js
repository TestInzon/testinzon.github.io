// check-v2-small-logo.js: the small logo at the top left is the owner's dove 13 (the owner, 27 Dec 2026: "Yes", "Make look good").
// Fails if: the 13 there differs from the owner's drawing (tools/dove-solid.svg) by one number; Origin's own bar shows another one than
// every other page; the picture is pulled out of shape or cut; the bar says "13 13 Pages"; somebody who listens to the
// page hears no name when only the picture fits; or the dove has the colour of its ground in one of the two looks.
//   node tests/check-v2-small-logo.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x === undefined ? "" : ": " + x))); };
const paths = s => [...s.matchAll(/<path d="([^"]+)"/g)].map(m => m[1]), svg = f => (read(f).match(/<svg class="tb-logo"[\s\S]*?<\/svg>/g) || []);
const A = svg("app-common.js"), O = svg("origin.html"), dove = paths(read("tools/dove-solid.svg"));
check("each of the two bars has one", A.length === 1 && O.length === 1, [A.length, O.length]);
check("the 13 is the owner's dove, number for number", dove.length === 2 && paths(A[0]).join() === dove.join());
check("Origin's is the same as everywhere else", A[0] === O[0]);
const [, , w, h] = A[0].match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
check("it keeps its shape", Math.abs(w / h - 30 / 36) < .001, w / h);
["app.css", "origin.html"].forEach(f => check(f + ": 30 by 36, takes its colour from the look", /\.tb-logo ?\{ flex: ?none; width: ?30px; height: ?36px; display: ?block; overflow: ?visible; fill: ?currentColor; \}/.test(read(f))));
const pills = read("shell-pills.css");
check("blue on a light bar, white on a dark one, as the big logo", /html:not\(\[data-theme="dark"\]\) \.tb-logo\{ color:#0064D1; \}/.test(pills) && /html\[data-theme="dark"\] \.tb-logo\{ color:#FFFFFF; \}/.test(pills));
check("on Origin's blue bar the deeper blue, so it can be read", /html:not\(\[data-theme="dark"\]\) body \.tb-logo \{ color: #063279; \}/.test(read("origin.html")));
["app-common.js", "origin.html"].forEach(f => { const s = read(f).replace(/' \+ \(page === "universe" \? [^:]+ : "((?:13 )?Pages)"\) \+ ("<\/span>|')/g, (m, w, e) => e === "'" ? w : w + "</span>") /* 13 Universe's own page alone says "Universe" (tests/check-v2-universe.js) */, a = s.slice(s.indexOf('<a class="tb-mark"'), s.indexOf("</a>", s.indexOf('<a class="tb-mark"')));
  check(f + ": the dove is the 13, the word goes on from it", /<span class="tb-word">Pages<\/span>/.test(a) && !/tb-word">13/.test(s));
  check(f + ": read out whole, also when only the dove fits", /<a class="tb-mark" href="home\.html" aria-label="13 Pages">/.test(a) && /aria-hidden="true"/.test(a)); });
check("the word has the weight of the dove, and in the dark its white", /\.tb-word\{ font-weight:600;/.test(read("app.css")) && /\.tb-word \{ font-weight: 600;/.test(read("origin.html")) && /html\[data-theme="dark"\] \.tb-word\{ color:#FFFFFF; \}/.test(pills));
const all = fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f)), old = all.filter(f => /assets\/logo-icon/.test(read(f)));
check("nothing asks for the old small logo any more", !old.length, old.join(" "));
check("its files are kept, the owner may want it back", ["assets/logo-icon.png", "assets/logo-icon.webp"].every(f => fs.existsSync(path.join(root, f))));
const bars = all.filter(f => f.endsWith(".html") && /id="topbar"|class="topbar"/.test(read(f)));
check("every page with the bar has the colours for it", bars.length > 8 && bars.every(f => /shell-pills\.css/.test(read(f))), bars.filter(f => !/shell-pills\.css/.test(read(f))).join(" "));
console.log(fail ? `check-v2-small-logo: ${pass} passed, ${fail} FAILED` : `check-v2-small-logo: all ${pass} passed`); process.exit(fail ? 1 : 0);
