// check-v22730: what can be pressed never looks switched off (the owner, 25 Dec 2026: "Leave button doesn't need to
// be greyed out if it can still be pressed. greyed out typically means it can't be selected"). The painted side of it,
// every page, light and dark, is tests/pressable.mjs; this one reads the rules. Also: Send invites wakes up in all three games,
// the ways on after a round stand above the marked passage, and a remembered Random draw shows its slider.
//   node tests/check-v22730.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), files = fs.readdirSync(root).filter(f => /\.(css|html)$/.test(f) && !/^showdown/.test(f));
const css = f => (f.endsWith(".css") ? read(f) : [...read(f).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n")).replace(/\/\*[\s\S]*?\*\//g, "");
const own = [], faint = [];
for (const f of files) for (const m of css(f).matchAll(/([^{}]+)\{([^{}]*)\}/g)){ const sel = m[1].trim(), body = m[2];
  if (/:disabled|\[disabled\]|\.disabled\b|\.locked\b(?!.*ach)/.test(sel) && !/:not\(:disabled\)/.test(sel) && /opacity\s*:/.test(body) && !/var\(--off\)/.test(body) && !/ach-tile/.test(sel)) own.push(f + ": " + sel);
  if (/cursor\s*:\s*pointer/.test(body) && /(^|[^-])color\s*:\s*var\(--ink-light/.test(body)) faint.push(f + ": " + sel); }
check("one number for everything switched off, " + own.join("; "), !own.length && /:root\{ --off:\.55; \}/.test(read("selector.css")) && /:is\(button, select, [^)]*\):disabled\{ opacity:var\(--off\)/.test(read("selector.css")));
check("nothing with a hand over it in faint ink, " + faint.join("; "), !faint.length);
check("every page has that rule", files.filter(f => f.endsWith(".html")).every(f => /selector\.css/.test(read(f)) || !/<button/.test(read(f))));
const app = read("app.css"), comic = read("comic.css");
check("Leave after a round: full ink and a clear line", /#leaveGameBtn\{ background:var\(--panel\); color:var\(--ink\); border:2px solid var\(--leave-line\)/.test(app));
check("Leave in the lobby and in Impostor's round: the same", /#mpLeaveBtn, [^{]*#impRoundLeaveBtn\{ background:transparent; color:var\(--ink\); border:2px solid var\(--leave-line\)/.test(comic) && !/#mpLeaveBtn\{[^}]*ink-light/.test(read("game-frame.css")));
for (const f of ["fast-victorious.html", "stamp.html", "impostor.html"]){ const s = read(f), i = s.indexOf("function inviteSyncSend("), b = s.slice(i, s.indexOf("\n}", i));
  check(f + ": Send wakes up with the first tick, and really sleeps before it", i > 0 && /classList\.toggle\("show", any\);\s*\$?\(?"?[\w"$() ]*\.disabled = !any/.test(b) && /\$\("inviteFriendsList"\)\.addEventListener\("change", inviteSyncSend\)/.test(s) && /id="inviteSendBtn" disabled/.test(s)); }
const org = read("origin.html"); check("Origin's arrows are really switched off at either end", /x\[0\]\.disabled=x\[1\]/.test(org));
const fv = read("fast-victorious.html"); check("the ways on stand above the marked passage", fv.indexOf('class="btn-row after-row"') < fv.indexOf('id="resultText"') && fv.indexOf('class="btn-row after-row"') > fv.indexOf('id="resultPanel"'));
check("a remembered Random draw shows its slider", /function sdSetChooseStep\(step\)\{[\s\S]{0,700}hidePctWrap[\s\S]{0,120}step === "solo"/.test(fv));
check("a badge lands in one place only, by the room's clock", (() => { const rb = read("round-badges.js"), st = read("stamp.html"); return !/title-fly/.test(fv + app + st) && !/classList\.add\("land"\)/.test(fv + st) && (rb.match(/classList\.add\("land"\)/g) || []).length === 1 && /e >= at && !el\.landing/.test(rb) && !/myTitleAnnounced/.test(fv) && /sdBadges\.frame\(/.test(fv) && /stBadges\.frame\(/.test(st); })());
check("the table is drawn again only when it changed, and its winner rises once", /if \(body\.__html !== rowsHTML\)/.test(fv) && /sdStage\.roseFor !== riseKey/.test(fv) && !/winner-row td\{[^}]*animation/.test(app));
check("lands.mjs runs before every release", /node tests\/lands\.mjs/.test(read("tests/run-all.sh")));
check("the painted check runs before every release", /node tests\/pressable\.mjs/.test(read("tests/run-all.sh")));
console.log(`check-v22730: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
