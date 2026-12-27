// check-v2-study-room: friends studying together (study-room.js, study-origin.js; v2.601.0).
// The owner, 23 Dec 2026: friends study Origin together, "seeing each other's cursors and where they hide/reveal
// words"; 27 Dec: "allow to toggle seeing friend cursors (it also hides them from friends if disabled)".
// Fails if:
//   · somebody who studies alone loads the room, or the one line that switches it all off doesn't
//   · Origin's side of it could write into a person's own progress
//   · the switch for cursors shows without hiding, or its choice is left behind for whoever signs in next
//   · a word of it is missing in English or Korean, or a page speaks of a "game" or a "lobby" there
//   · the names somebody may take differ from the site's own rule (name-words.js, written by tools/name-words.js)
// The room itself, with two people and more: tests/study.mjs.   node tests/check-v2-study-room.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const room = read("study-room.js"), side = read("study-origin.js"), page = read("origin.html"), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1");

// alone, nothing of it is there
["study-room.js", "study-origin.js", "live.js", "host-menu.js", "still-here.js", "study-room.css", "live.css", "host-menu.css", "still-here.css"].forEach(f => {
  check("origin.html fetches " + f + " only for a room", !new RegExp("<(script|link)[^>]*[\"']" + f.replace(".", "\\.")).test(page));
  check(f + " is among what a room fetches", new RegExp("\"" + f.replace(".", "\\.") + "\\?v=").test(page)); });
check("one line switches it off", /\n\s*(var|const|let) STUDY_ON = (true|false);/.test(page), (page.match(/.*STUDY_ON =.*/) || [])[0]);
check("the way in is hidden until it can open", /id="studyOpen"[^>]*hidden/.test(page));

// a friend never touches my progress
["saveState", "originData", "allStates", "toggleWord", "localStorage", "setItem", "tpOriginSave", "awardShells", "TPShells", "TPBadges"].forEach(k => check("Origin's side leaves " + k + " alone", !new RegExp("\\b" + k + "\\b").test(bare(side))));

// the switch: seeing and being seen are one
const set = room.slice(room.indexOf("function set(off)"), room.indexOf("function flip()"));
check("switching off takes my own cursor from their screens in the same write", /update\(\{ nc: off \? true : null, lv: null \}\)/.test(set));
check("and theirs from mine", /quiet: function\(r, id\)\{ return hidden \|\|/.test(room));
const leave = read("leave-seat.js"); check("the choice goes with the person who made it", /device: \[[^\]]*"tp_study_cursors"/.test(leave));

// every word, twice
const W = vm.runInNewContext("(" + room.slice(room.indexOf("{", room.indexOf("var W = ")), room.indexOf("\n};", room.indexOf("var W = ")) + 2) + ")"), ko = /[가-힣]/;
Object.keys(W).forEach(k => { const [e, c] = W[k]; check(k + " in both languages", !!e && !!c && ko.test(c) && !ko.test(e), W[k]);
  const p = s => (s.match(/\{\w+\}/g) || []).sort().join(); check(k + " says the same names and numbers", p(e) === p(c), W[k]);
  if (/^st\./.test(k)) check(k + " calls it a room", !/\b(game|lobby|match|player)\b/i.test(e) && !/게임|로비|경기|플레이어/.test(c), W[k]); });
[...new Set([...bare(room).matchAll(/\bt\("([a-z]+\.[A-Za-z.]*[A-Za-z])"/g)].map(m => m[1]))].filter(k => !W[k]).forEach(k => {
  const all = ["app-common.js", "origin.html", "i18n.js"].filter(f => fs.existsSync(path.join(root, f))).map(read).join("\n"); check("the words " + k + " are somewhere", all.includes('"' + k + '"'), k); check("Origin has " + k + " too", page.includes('"' + k + '"') || !!W[k], k); });

// a name is judged alike everywhere
check("name-words.js is the site's own rule (node tools/name-words.js)", read("name-words.js") === require("../tools/name-words.js")());

console.log((fail ? "FAIL" : "PASS") + "  check-v2-study-room: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
