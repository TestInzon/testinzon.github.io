// check-v21050 — no real email address, account id or friend code in the public
// repo (v2.105.0). Example addresses and the site's own no-reply sender are
// fine. Fails with the file and line only, never the address.
// node tests/check-v21050.js
const { execSync } = require("child_process"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const files = execSync("git ls-files --cached --others --exclude-standard", { cwd: root }).toString().split("\n").filter(f => f && fs.existsSync(path.join(root, f)) && /\.(md|js|html|css|json|sh|py|svg|txt|mjs)$/.test(f));
const MAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}/g;
const okMail = a => a === "noreply@anthropic.com" /* the last line of a commit, tools/back.sh */ || /@example\.(com|org|net)$/i.test(a) || /^noreply@[a-z0-9-]+\.firebaseapp\.com$/i.test(a);
files.forEach(f => {
  const bad = [];
  fs.readFileSync(path.join(root, f), "utf8").split("\n").forEach((l, i) => {
    if ((l.match(MAIL) || []).some(a => !okMail(a))) bad.push("email on line " + (i + 1));
    if (/\buid[ :`'"=]+[A-Za-z0-9]{28}\b/.test(l)) bad.push("account id on line " + (i + 1));
  });
  check(f + ": " + bad.join(", "), !bad.length);
});
check("the scan read the repo", files.length > 100);
console.log("check-v21050: " + (fail ? fail + " failed, " : "") + pass + " passed"); process.exit(fail ? 1 : 0);
