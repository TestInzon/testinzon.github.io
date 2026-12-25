// check-v21220.js — v2.122.0 · no service limit catches the owner by surprise.
// The owner, 25 Dec 2026, on finding out late that only five sign-in links a
// day could go out (gone since v2.120.0): limits are part of testing the journey, found "before I do".
// Fails if a page talks to an outside service, or makes a Firebase call that
// is counted, that tests/limits.js doesn't list; if a full night needs more
// than 80% of a limit and no plan is written beside it; if somebody who meets
// a limit gets no words in English and Korean; or if a figure is over 120
// days old: read the provider's page again. node tests/check-v21220.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const { crowd, limits, hosts } = require("./limits.js");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const files = fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f)), src = {}; files.forEach(f => src[f] = read(f));
const app = src["app-common.js"], all = files.map(f => src[f]).join("\n"), ids = limits.map(l => l.id);

// 1. every outside address is on the list
const used = new Map(), add = (h, f) => { if (h) used.set(h, f); };
files.filter(f => /\.html$/.test(f)).forEach(f => {
  const csp = /Content-Security-Policy" content="([^"]+)/.exec(src[f]);
  check(f + " says which addresses it may talk to", !!csp);
  if (csp) csp[1].split(/[ ;]+/).filter(x => /\w\.\w/.test(x)).forEach(x => add(x.replace(/&#42;/g, "*").replace(/^\w+:\/\//, "").replace(/^\*\./, "").replace(/\/.*/, ""), f));
  for (const m of src[f].matchAll(/<(?:script|link|img|iframe|audio|video|source)\b[^>]*?\b(?:src|href)="(?:https?:)?\/\/([^"\/]+)/g)) add(m[1], f);
});
files.filter(f => /\.(js|css)$/.test(f)).forEach(f => { for (const m of src[f].matchAll(/(?:fetch\(|\.src\s*=|import\(|url\(|databaseURL:)\s*["'`]?https?:\/\/([^"'`\/)]+)/g)) add(m[1], f); });
check("addresses found", used.size >= 10);
const covered = h => Object.keys(hosts).some(k => h === k || h.endsWith("." + k));
used.forEach((f, h) => check(h + " (" + f + ") is in tests/limits.js: read its limits and add it", covered(h)));
Object.keys(hosts).forEach(k => check(k + ": its entries exist", hosts[k].length > 0 && hosts[k].every(i => ids.includes(i))));

// 2. every counted sign-in or email call is on the list
const listed = new Set(limits.flatMap(l => l.calls || []));
const counted = /\.(signIn(?:Anonymously|With\w+)|createUserWith\w+|send\w*(?:Email|Link)\w*|verifyBeforeUpdateEmail|updateEmail|reauthenticateWith(?:Popup|Redirect|PhoneNumber)|linkWith(?:Popup|Redirect|PhoneNumber))\(/g;
// our own helpers of the same shape, and finishing with a link that was already counted when it was sent
const ours = new Set([...app.matchAll(/RRG\.(\w+) = (?:async )?function/g)].map(m => m[1])), free = new Set(["signInWithEmailLink", "signInWithCredential"]);
const calls = new Set([...all.matchAll(counted)].map(m => m[1]).filter(c => !ours.has(c) && !free.has(c)));
check("counted calls found", calls.size >= 5);
calls.forEach(c => check(c + "() is in tests/limits.js: read its limit and add it", listed.has(c)));

// 3. each entry is whole, fresh, and enough for a full night
const word = k => { const m = new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "((?:[^"\\\\]|\\\\.)+)", ko: "((?:[^"\\\\]|\\\\.)+)" \\}').exec(app); return m && /[가-힣]/.test(m[2]) ? m : null; };
limits.forEach(l => {
  check(l.id + ": from the provider's own page, with the day", /^https:\/\//.test(l.source) && /^\d{4}-\d\d-\d\d$/.test(l.read));
  check(l.id + ": read in the last 120 days (" + l.read + "): read " + l.source + " again", (Date.now() - Date.parse(l.read)) / 864e5 < 120);
  check(l.id + ": says what a person sees, or why nobody does", !!(l.seen || l.says || l.quiet));
  if (l.max !== null) check(l.id + ": a full night needs " + +l.need(crowd).toFixed(2) + " of " + l.max + ", so write what is done about it", l.need(crowd) <= l.max * 0.8 || (l.plan || "").length > 20);
  (l.seen || []).forEach(k => { check(l.id + ": " + k + " has English and Korean", !!word(k)); check(l.id + ": " + k + " is shown somewhere", all.split('"' + k + '"').length > 2); });
  if (l.says) check(l.id + ': "' + l.says + '" is shown', all.includes(l.says));
});
// 4. a used-up limit never reads as the person's own mistake, or as "try again" and nothing else
limits.flatMap(l => l.seen || []).forEach(k => { const m = word(k); if (m) check(k + ": gives another way", /instead|mobile data|Google|password|tomorrow|minutes|hour/i.test(m[1]) && !/check the address/i.test(m[1])); });
check("Google sign-in tells a used-up limit from a failure", /RRG\.overLimit\(e\) \? "google\.limit" : "google\.failed"/.test(app));
{ const f = new Function("RRG", /RRG\.overLimit = function[^\n]+/.exec(app)[0] + "return RRG.overLimit;")({});
  check("a used-up limit is known by code or words", f({ code: "auth/too-many-requests" }) && f({ code: "auth/quota-exceeded" }) && f({ message: "QUOTA_EXCEEDED : Exceeded daily quota for email sign-in." }) && !f({ code: "auth/network-request-failed" }) && !f(null)); }
// 5. v2.123.0: the note a full site shows was squeezed to half a phone's width:
// a box placed at left:50% only gets half the screen unless it is given a width.
{ const bad = []; files.forEach(f => { for (const m of src[f].replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/position:\s*fixed/.test(m[2]) && /left:\s*50%/.test(m[2]) && /max-width/.test(m[2]) && !/(^|[;\s])width:/.test(m[2])) bad.push(f + " " + m[1].trim().split("\n").pop()); });
  check("a centred note has a width of its own, or a phone squeezes it: " + bad.join(", "), !bad.length); }
console.log((fail ? "FAILED" : "OK") + " check-v21220: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
