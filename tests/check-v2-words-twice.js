// tests/check-v2-words-twice.js · no list of words names the same word twice: the later one wins, silently, and the page says the wrong thing
// (29 December 2026: the hint about jumping again said "Once more", the photo's button).   node tests/check-v2-words-twice.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); let bad = 0, lists = 0;
for (const f of fs.readdirSync(root).filter(f => f.endsWith(".js"))) {
  const s = fs.readFileSync(path.join(root, f), "utf8"); for (const m of s.matchAll(/\b(?:var|const|let)\s+([A-Z][A-Z_]*|WORDS\w*)\s*=\s*\{/g)) {
    let i = m.index + m[0].length, deep = 1, key = "", fresh = true, seen = new Set(), at = i; lists++;
    for (; i < s.length && deep; i++) { const c = s[i];
      if (c === '"' || c === "'" || c === "`") { const a = i; for (i++; i < s.length && s[i] !== c; i++) if (s[i] === "\\") i++; if (deep === 1 && fresh) key = s.slice(a + 1, i); continue; }
      if (c === "/" && s[i + 1] === "*") { i = s.indexOf("*/", i) + 1; continue; } if (c === "/" && s[i + 1] === "/") { i = s.indexOf("\n", i); continue; }
      if (c === "/" && /[=(,:]\s*$/.test(s.slice(Math.max(0, i - 3), i))) { for (i++; i < s.length && s[i] !== "/" && s[i] !== "\n"; i++) if (s[i] === "\\") i++; continue; }
      if (deep === 1 && c === ":" && fresh && key.trim()) { const k = key.trim(); if (seen.has(k)) { bad++; console.log("FAIL  " + f + ": " + m[1] + " says \"" + k + "\" twice"); } seen.add(k); fresh = false; key = ""; continue; }
      if (c === "{" || c === "[" || c === "(") { deep++; continue; } if (c === "}" || c === "]" || c === ")") { deep--; continue; } if (deep === 1 && c === ",") { fresh = true; key = ""; continue; } if (deep === 1 && fresh) key += c; } } }
if (lists < 40) { bad++; console.log("FAIL  only " + lists + " lists found"); } console.log(bad ? "FAIL  " + bad : "PASS  " + lists + " lists, no word twice"); process.exit(bad ? 1 : 0);
