// check-v21250.js — v2.125.0 · second round as a first-time visitor: two people
// make accounts, become friends and play, on a small phone. Fails if the box for
// a friend's code reads like one's own; if a request squeezes the name; if the
// lobby still says "your friend has been invited" once they sit there.
// node tests/check-v21250.js
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const app = read("app-common.js"), css = read("app.css"), fr = read("friends.html");
const s = k => new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"').exec(app) || [];
check("the box for a friend's code says whose code goes in", /friend by their code/i.test(s("home.friendCode")[1]) && /친구의 코드/.test(s("home.friendCode")[2]));
check("your own code still says it is yours", /^Your friend code/.test(s("signin.friendCodeLine")[1]));
check("both kinds of request row keep the name on its own line on a phone", (fr.match(/class="friend-row is-req"/g) || []).length === 2 && /@container \(max-width:420px\)\{ \.friend-row\.is-req\{ flex-wrap:wrap/.test(css));
["stamp.html", "fast-victorious.html"].forEach(f => check(f + ": the invited line goes once somebody has joined", /(Object\.keys\(room\.players \|\| \{\}\)\.length > 1 \? \[|players\.length >= 2 && RRG\.isText\(statusEl\.textContent, )"sd\.roomCreatedInvited"/.test(read(f))));
check("a room code's example fits its box on a 360 phone", /max-width:380px\)\{ body\.game-page #stageMain \.join-row input\{ padding-left:12px/.test(read("game-frame.css")));
console.log((fail ? "FAILED" : "OK") + " check-v21250: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
