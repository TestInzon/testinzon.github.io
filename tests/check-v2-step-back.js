// tests/check-v2-step-back.js — back is the page one pressed on (stress test of 28 Dec 2026; the owner, the same day, about ways
// back: "This kind of practice should be implemented on the whole site. Thinking about the user journey").
// rrgGo replaces the page: right for a way in or a room that was left, wrong for a press. From a friend's garage, or from My house
// opened on My profile or in the pop-up about shells, the phone's back button jumped over the page one came from.
//   1. rrgGo(url, true) is a step forward, in the one app and as separate pages; without true the page is replaced, as before
//   2. a button or link that leads on with rrgGo says true. Not: the sign-in page's own steps, and those named in ENDS
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const app = read("app-common.js"), at = app.indexOf("function rrgGo("), src = app.slice(at, app.indexOf("\n}", at) + 2);
const run = (one, step) => { const said = [], loc = { replace: u => said.push("replace " + u), set href(u){ said.push("step " + u); } }, w = { location: loc }; if (one) w.TPInside = { go: (u, r) => said.push((r ? "replace " : "step ") + u) };
  const c = vm.createContext({ window: w, TPInside: w.TPInside, TPSeat: { leaving: () => null } }); vm.runInContext(src, c); step === undefined ? c.rrgGo("house.html") : c.rrgGo("house.html", step); return said.join(); };
check("one app, a press: a step", run(1, true) === "step house.html", run(1, true)); check("separate pages, a press: a step", run(0, true) === "step house.html", run(0, true));
check("one app, no press: replaced", run(1) === "replace house.html"); check("separate pages, no press: replaced", run(0) === "replace house.html");
/* presses that end something: there is nothing to go back to */
const ENDS = [/a === "friends"\) rrgGo\("friends\.html"\)/, /what === "(friends|home)"\) rrgGo/];      // out of a friend's garage, back among the friends; the page an invite opened
let seen = 0;
fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== "index.html" && f !== "origin.html").forEach(f => read(f).split("\n").forEach((l, i, all) => {
  if (!/rrgGo(\)| \|\||\()/.test(l) || /function rrgGo|^\s*(\/\/|\/?\*)|rrgGo\("index\.html"\)|TPFriendLink/.test(l) || ENDS.some(r => r.test(l))) return;
  // is it a press? the words around it: a listener for clicks, a link's address asked for, a notification tapped
  if (!/addEventListener\("click"|closest\('a\[href|\bpopClose\b/.test(l) && !/onclick = function|function popClose|RRG\.visit = function/.test(all.slice(Math.max(0, i - 9), i + 1).join("\n"))) return;
  seen++; check(f + ":" + (i + 1) + " a press is a step one can go back from", /, true\)/.test(l), l.trim().slice(0, 140)); }));
check("the presses are found", seen >= 6, seen);
if (bad.length){ console.log("check-v2-step-back: " + bad.length + " FAILED\n  " + bad.join("\n  ")); process.exit(1); }
console.log("check-v2-step-back: all " + pass + " passed (" + seen + " presses)");
