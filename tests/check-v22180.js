// check-v22180: the cockatoo is called Sunny, 써니 in Korean (the owner, 25 Dec 2026: "Kiki and Koki are a little
// bit too close to each other", "Let's do Sunny"). Fails when the old name stands anywhere a page could show or read
// aloud, in either language, when the lists of names disagree, when two of the ten names come too close again, or when
// the ids that players' saved choice and the 3D models hang on were renamed with it.   node tests/check-v22180.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8");

// 1. The old name: nowhere on the site. Lower case is the 3D models' key, allowed only as a key or a file name.
const OLD = /k[o0]ki|코키|\\ucf54\\ud0a4|&#53076;&#53412;|&#xcf54;&#xd0a4;/gi, AS_KEY = /^(?:'koki'|"koki"|[ {,]koki(?:\(T\)|:))$/;
const files = []; (function walk(d){ for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })){ const f = d ? d + "/" + e.name : e.name;
  if (e.isDirectory()){ if (![".git", "tests", "node_modules", "vendor"].includes(e.name)) walk(f); }
  else if (/\.(html|js|mjs|css|json|webmanifest|svg|txt|srt|vtt|md)$/i.test(e.name) && !/^(CHANGELOG\.md|files\.json)$/.test(e.name)) files.push(f); } })("");   // files.json: a list of file names and sums
const old = f => { const s = read(f), bad = []; for (const m of s.matchAll(OLD)){ const at = m.index, near = s.slice(at - 1, at + 8);
  const key = m[0] === "koki" && [near.slice(0, 6), near.slice(0, 8), near.slice(0, 9)].some(x => AS_KEY.test(x)); if (!key) bad.push(s.slice(Math.max(0, at - 30), at + 30).replace(/\s+/g, " ")); } return bad; };
for (const f of files){ const b = old(f); check(f + " still has the cockatoo's old name: " + b.join(" | "), !b.length); }
check("the pages and scripts were read (" + files.length + ")", ["index.html", "origin.html", "impostor.html", "app-common.js", "race3d.js", "characters3d.js", "impostor-3d/wardrobe.js"].every(f => files.includes(f)));

// 2. Each list of names says the same, in both languages.
const EN = { dolphin: "Finn", wombat: "Wommy", turtle: "Lumi", cockatoo: "Sunny", koala: "Koda", platypus: "Paddy", kookaburra: "Kiki", magpie: "Maggie", kangaroo: "Roo", wallaby: "Wally" };
const app = read("app-common.js"), org = read("origin.html"), race = read("race3d.js"), idx = read("index.html"), ids = Object.keys(EN), KO = {};
const line = (s, id) => (s.match(new RegExp('"avatar\\.' + id + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)" \\}')) || []).slice(1);
const inApp = Object.fromEntries(Array.from(app.matchAll(/\{ id: "(\w+)", name: "([^"]+)", src: "avatars\//g)).map(m => [m[1], m[2]]));
const inOrg = Object.fromEntries(Array.from(((org.match(/TP_AVATAR_NAMES = \{([^}]*)\}/) || ["", ""])[1]).matchAll(/(\w+): "([^"]+)"/g)).map(m => [m[1], m[2]]));
const carOf = Object.fromEntries(Array.from(((race.match(/const AVATAR_OF = \{([^}]*)\}/) || ["", ""])[1]).matchAll(/(\w+): '(\w+)'/g)).map(m => [m[2], m[1]]));
const inRace = Object.fromEntries(Array.from(race.matchAll(/\{ key: '(\w+)', name: '([^']+)'/g)).map(m => [m[1], m[2]]));
check("ten characters, no more and no fewer", ids.length === 10 && [inApp, inOrg, carOf, inRace].every(o => Object.keys(o).length === 10));
for (const id of ids){ const a = line(app, id), o = line(org, id); KO[id] = a[1];
  check(EN[id] + " is the name in the games' word list and in Origin's", a[0] === EN[id] && o[0] === EN[id]);
  check(EN[id] + " has the same Korean name in both (" + a[1] + ", " + o[1] + ")", !!a[1] && /^[가-힣]+$/.test(a[1]) && a[1] === o[1]);
  check(EN[id] + " in the picker's list, Origin's list and on the car", inApp[id] === EN[id] && inOrg[id] === EN[id] && inRace[carOf[id]] === EN[id]);
  check(EN[id] + " beside the picture on the sign-in page", idx.includes('data-i18n-alt="avatar.' + id + '" alt="' + EN[id] + '"')); }
check("the cockatoo is 써니 in Korean", KO.cockatoo === "써니");
const alt = (app.match(/"imp\.cardFrontAlt":\s*\{ en: "([^"]+)", ko: "([^"]+)"/) || []);
check("Impostor's card is described with Sunny, 써니", /\bSunny\b/.test(alt[1] || "") && (alt[2] || "").includes("써니"));
// 써니 ends in a vowel: 써니는, 써니를, 써니가, 써니와, 써니야, 써니로
for (const f of files) check(f + ": the right Korean ending after 써니", !/써니(?:은|을|과|아|으로|이(?=[\s"'.,!?<]))/.test(read(f)));

// 3. No two names as close as those two were: more than one letter apart, in English and in Korean letters.
const far = (a, b) => { let r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++){ const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, r[j] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n; } return r[b.length]; };
check("the measure finds the old pair too close", far("kiki", "k" + "oki") === 1 && far("키키".normalize("NFD"), ("코" + "키").normalize("NFD")) === 1);
for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++){ const a = ids[i], b = ids[j];
  check(EN[a] + " and " + EN[b] + " are easy to tell apart", far(EN[a].toLowerCase(), EN[b].toLowerCase()) > 1);
  check(KO[a] + " and " + KO[b] + " are easy to tell apart", far((KO[a] || "").normalize("NFD"), (KO[b] || "").normalize("NFD")) > 1); }

// 4. Only the name changed: whoever chose the cockatoo keeps it, and its model is still found.
check("the saved choice is still \"cockatoo\"", "cockatoo" in inApp && fs.existsSync(path.join(root, "avatars/cockatoo.png")));
check("the 3D model is still found", carOf.cockatoo === "koki" && /cockatoo: 'koki'/.test(read("characters3d.js")) && ["koki.glb", "koki-lite.glb"].every(f => fs.existsSync(path.join(root, "characters3d", f))));
console.log((fail ? "FAIL " : "PASS ") + "check-v22180: " + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
