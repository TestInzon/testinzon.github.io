// tests/check-v2-first-sunday.js — what the stress test of Jan 2, 2027 found on the main site, kept found:
// several friends invited at once, a friends card that said nothing, style for boxes that don't exist, a low window,
// and a friend's menu that one of the two races didn't have. (Names, messages over buttons and Origin's scrolling are
// measured in a browser: names-whole.mjs, on-top.mjs, origin-glide.mjs.)
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const common = read("app-common.js"), cut = (s, a) => { const i = s.indexOf(a); let d = 0, j = s.indexOf("{", i); for (let k = j; k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } return ""; };
(async () => {
  // five friends invited at once: every invite is noted, so each can be taken back and goes with the room
  for (const [file, start, call] of [["app-common.js", "async function rrgWriteGameInvite", "rrgWriteGameInvite"], ["app-common.js", "RRG.writeGameInvite = async function", null], ["study-room.js", "async function invite(f)", "invite"]]){
    const src = cut(read(file), start); if (!src) continue;
    const at = s => src.lastIndexOf(s), wait = Math.max(at("await ")), back = Math.max(at("rrgSentInvitesRead()"), at('json("rrgSentInvites")'));
    check(file + ": the list of sent invites is read again after the last wait, never written back as it stood before", back > wait, { wait, back });
  }
  check("one of them was found", /const ledger = rrgSentInvitesRead\(\);/.test(common) && /sent = json\("rrgSentInvites"\)/.test(read("study-room.js")));
  const box = { localStorage: { s: {}, getItem(k){ return this.s[k] || null; }, setItem(k, v){ this.s[k] = v; } }, log: [] };
  const src = cut(read("study-room.js"), "async function invite(f)");
  vm.runInNewContext("var HUB = false, RRG = {}, page = { game: 'review' }, S = { code: 'ABC123' }, O = { db: function(){ return { ref: function(){ return { remove: function(){ return Promise.resolve(); }, set: function(){ return new Promise(function(r){ setTimeout(r, Math.random() * 20); }); } }; } }; }, uid: function(){ return 'me'; } }; function person(){ return { name: 'Esther' }; } function json(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } } function put(k, v){ localStorage.setItem(k, v); }" + src + "; done = Promise.all(['a','b','c','d','e'].map(invite));", Object.assign(box, { setTimeout, Promise, Date, Math, JSON }));
  await box.done; check("five friends at once in a study room: all five noted", Object.keys(JSON.parse(box.localStorage.s.rrgSentInvites || "{}")).length === 5, box.localStorage.s);
  // a friends card always says something
  const fr = read("friends.html"); check("nobody in the list yet: the card says so, also while somebody has asked", /home\.noFriendsYet|fr\.noFriends|fr\.none/.test(fr) && !/noFriends[^;\n]{0,80}requests?\.length/.test(fr));
  // style written for a box that is on no page does nothing (the phone's Players sheet was "#sheetPlayers" in one file and "#sheetPlayersSlot" on the page)
  const all = fs.readdirSync(root, { withFileTypes: true }).flatMap(d => d.isDirectory() ? (/^(tests|tools|docs|assets|node_modules|\.)/.test(d.name) ? [] : fs.readdirSync(path.join(root, d.name)).map(f => d.name + "/" + f)) : [d.name]).filter(f => /\.(html|m?js)$/.test(f)).map(read).join("\n"), ids = new Set(), none = [];
  for (const f of fs.readdirSync(root).filter(f => f.endsWith(".css"))) for (const m of read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{[^{}]*\}/g, "{}").matchAll(/#([A-Za-z][\w-]*)/g)) ids.add(f + " #" + m[1]);
  for (const k of ids){ const id = k.split("#")[1]; if (id === "ol" || id === "r") continue;   /* "#ol#ol#ol" and "#r#r" only outrank other rules */
    if (!new RegExp("[\"'`#= ]" + id + "(?![\\w-])").test(all)) none.push(k); }
  check("every box the style names is on a page", !none.length, none);
  // the welcome shells' window fits a phone on its side
  check("the welcome shells' window has its own shape for low windows", /@media \(max-height:480px\) and \(min-width:560px\)/.test(read("shells.css")));
  // both races: a friend's menu on the cards of the lobby, and who may start is told that they can
  for (const g of ["fast-victorious.html", "stamp.html"]){ const h = read(g); check(g + ": the cards have the menu", /row-menu-btn/.test(h) && /data-menu-for/.test(h)); check(g + ": a co-host reads the host's line", !/mpState\.isHost \? "sd\.(inLobbyHost|shareCodeHost)"/.test(h)); }
  // the welcome shells wait while somebody stands at a box to write in, and a tap meant for the page below leads nobody away
  const sh = read("shells.js"); check("the welcome shells keep away from whoever is writing", /function popTick\(\)\{[\s\S]{0,420}?\|\| writing\(\)\)/.test(sh) && /function writing\(\)/.test(sh));
  check("a tap beside the window still closes it", /^(?!.*\/\/.*ev\.target === el).*if \(b\)\{.*\} else if \(ev\.target === el && .*popClose\(true\);/m.test(sh));
  check("and a tap in the first moment opens no other page", /"go" && ev\.isTrusted && ev\.detail && Date\.now\(\) - pop\.at < \d{3}\) return/.test(sh));
  // white words need a red they can be read on: What's that verse again? counts as dark but its windows are light paper
  check("What's that verse again?: the red button is a full red in both looks", /\[data-theme="dark"\] \.where-page :is\(#studySheet, #hostSheet\)\{[^}]*--st-red:#B3261E/.test(read("study-room.css")));
  // Korean: "님" stands right behind the name everywhere
  const gap = fs.readdirSync(root).filter(f => f.endsWith(".js")).filter(f => /\{[a-z]+\} 님/.test(read(f))); check("님 stands right behind the name", !gap.length, gap);
  // Stamp: the verse stays in sight on phones only; a "top" for it anywhere wider pushes it down over the words to tap (round-rows.mjs looks at it)
  check("the clock's room moves Stamp's verse only where it stays in sight", /@media \(max-width:600px\)\{ html\.tt-own body\.game-page\.stamp-page\.in-round \.st-verse\{ top:/.test(read("timer.css")) && read("timer.css").split(".st-verse{ top:").length === 2);
  // My profile: two games of Impostor and "No games recorded yet." stood on one page
  check("My stats: no games is only said to somebody who has played none", /stamp && stamp\.words \|\| s && s\.impostor && s\.impostor\.n \? "home\.noRaces" : "home\.noGames"/.test(read("profile.html")) && /"home\.noRaces": +\{ en: "[^"]+", ko: "[^"]+" \}/.test(read("app-common.js")));
  console.log("check-v2-first-sunday: " + pass + " passed" + (fail ? ", " + fail + " FAILED" : "")); process.exit(fail ? 1 : 0);
})();
