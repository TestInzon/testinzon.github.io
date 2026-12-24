// check-v21120 — no personal details in the repo (v2.112.0).
// The repo is public. In notes, comments and the change log write "the owner",
// never a person's name, and no email address of a real person. The words not
// allowed are kept here only as fingerprints. Example names: Grace, 은혜.
// node tests/check-v21120.js
const fs = require("fs"), path = require("path"), crypto = require("crypto"), root = path.join(__dirname, "..");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const NOT = ["3054c22bce", "9806aeec4d", "25deb979e8", "463d974a82", "5a11f72316"];
const print = w => crypto.createHash("sha256").update("13p:" + w).digest("hex").slice(0, 10);
const known = new Map(), bad = w => { if (!known.has(w)) known.set(w, NOT.includes(print(w))); return known.get(w); };
const files = []; (function walk(d) { fs.readdirSync(path.join(root, d), { withFileTypes: true }).forEach(e => { if (e.name === ".git" || e.name === "node_modules") return; const p = d ? d + "/" + e.name : e.name; e.isDirectory() ? walk(p) : files.push(p); }); })("");
const OK_MAIL = /@(example\.(com|org|net)|[\w-]+\.firebaseapp\.com|users\.noreply\.github\.com|anthropic\.com)$/i;
function look(text) {
  const out = [];
  (text.match(/[A-Za-z0-9]+/g) || []).forEach(w => { if (bad(w.toLowerCase())) out.push("a name"); });
  (text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}/gi) || []).forEach(m => { if (!OK_MAIL.test(m) && !/\.(js|css|mjs|json|png|svg)$/i.test(m)) out.push("an email address"); });
  return out;
}
files.forEach(f => {
  check(f + ": no name in the file's own name", !look(f).length);
  const b = fs.readFileSync(path.join(root, f)); if (b.subarray(0, 8000).includes(0)) return;
  b.toString("utf8").split("\n").forEach((l, i) => look(l).forEach(k => check(f + ":" + (i + 1) + " holds " + k, false)));
});
check("it reads the whole repo", files.length > 100 && files.includes("CHANGELOG.md"));
check("it catches an address", look("write to someone" + "@" + "mail.com").length === 1);
check("it lets the examples through", !look("Grace, 은혜, you@example.com, TestInzon").length);
console.log((fail ? "FAILED" : "OK") + " check-v21120: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
