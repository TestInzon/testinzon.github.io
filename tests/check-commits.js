// check-commits.js — commits that a person understands (docs/COMMITS.md).
// The owner, 26 Dec 2026: "each commit should detail well what was changed. easily understandable by human".
// Looks only at commits that aren't on GitHub yet; the ones that are there stay as they are.
// node tests/check-commits.js               the commits that are on no branch at GitHub yet
// node tests/check-commits.js message.txt   a message that isn't a commit yet
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), { createHash } = require("crypto");
const git = (...a) => execFileSync("git", a, { cwd: path.join(__dirname, ".."), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
// the owner's names, not to be read here either
const NAMES = ["0357513deb903a056e74a7e475247fc1ffe31d8be4c1d4a31f58dd47ae484100", "50085e67f829bb7ee791bab47bb2ee1b5e3563b5d4127c44412833d2278fc912"];
const isName = w => NAMES.includes(createHash("sha256").update(w.toLowerCase()).digest("hex"));

// one emoji at the start says the kind of change; the list stands in the guide
const KINDS = (fs.readFileSync(path.join(__dirname, "../docs/COMMITS.md"), "utf8").match(/^\| \S+ \| \w/gm) || []).map(l => l.split(" ")[1]);
const bare = s => s.replace(/\uFE0F/g, ""), PART = "(?:\\p{Extended_Pictographic}\\uFE0F? )?";

function faults(text){
  const lines = text.replace(/^#.*\n?/gm, "").replace(/\s+$/, "").split("\n"), whole = lines[0], kind = KINDS.find(k => bare(whole).startsWith(bare(k) + " ")), first = kind ? bare(whole).slice(bare(kind).length + 1).trim() : whole, out = [];
  const words = first.replace(/\(v?2\.\d+\.\d+\)/, "").trim();
  if (!kind) out.push("Open the first line with one of " + KINDS.join(" ") + ".");
  if (!/\(v2\.\d+\.\d+\)$/.test(first)) out.push('End the first line with the version in brackets, like "(v2.314.0)".');
  if (/^v?\d+\.\d+/.test(first) || words.split(/\s+/).length < 3 || /\.(js|mjs|css|html|py|sh|json|md)\b/.test(first)) out.push("Say in the first line what a player notices, in plain words, with no file name.");
  if (first.length > 76) out.push("Shorten the first line to about 72 letters, it has " + first.length + ".");
  if (lines.length > 1 && lines[1].trim()) out.push("Leave the second line empty.");
  const at = lines.findIndex(l => new RegExp("^" + PART + "What changed:?$", "u").test(l.trim())), part = at < 0 ? [] : lines.slice(at + 1), end = part.findIndex(l => new RegExp("^" + PART + "(Why|What stays the same|Checked|Files|Check|Co-Authored-By)\\b", "u").test(l));
  if (!(end < 0 ? part : part.slice(0, end)).some(l => /^- \S/.test(l))) out.push('Add a part "What changed" with a "- " line for each change.');
  const own = lines.filter(l => !/^Co-Authored-By: .*<noreply@[\w.]+>$/i.test(l)).join("\n");
  if (/[\w.+-]+@[\w-]+\.\w/.test(own)) out.push("Take the email address out.");
  if ((own.match(/\p{L}+/gu) || []).some(isName)) out.push('Write "the owner" in place of the name.');
  return out;
}

if (require.main === module){
  let list;
  if (process.argv[2]) list = [["the message", fs.readFileSync(process.argv[2], "utf8")]];
  else try {
    list = git("log", "--no-merges", "--format=%h%x01%cn%x01%B%x02", "HEAD", "--not", "--remotes=origin").split("\x02").map(c => c.trim().split("\x01")).filter(c => c.length === 3 && c[1] !== "GitHub").map(c => [c[0], c[2]]);
  } catch(e){ console.log("check-commits: no git here, nothing to look at"); process.exit(0); }
  let bad = 0;
  for (const [who, text] of list){ const f = faults(text); if (f.length){ bad++; console.log("FAIL  " + who + ' "' + text.split("\n")[0].slice(0, 60) + '": ' + f.join(" ") + " (docs/COMMITS.md; change it with: git commit --amend)"); } }
  console.log("check-commits: " + (list.length ? list.length + " not on GitHub yet, " + bad + " to reword" : "none waiting"));
  process.exit(bad ? 1 : 0);
}
module.exports = faults;
