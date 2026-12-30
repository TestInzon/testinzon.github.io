// tests/check-v2-names.js: no script gives two things the same name. Several people build in one file at the same time, each half runs by itself, and once joined the later one silently takes the name of the
// earlier (30 Dec 2026: Maggie's song and the songs of the places both said song_, and 13 Overworld didn't open for two). Looks at the outermost level of every script: its functions and variables.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); let bad = 0, n = 0;
function names(s){ let d = 0, i = 0, last = "", F = [], V = [], inVar = -1, par = 0, base = 0, word = ""; const N = s.length;
  while (i < N){ const c = s[i], c2 = s[i + 1];
    if (c === "/" && c2 === "/"){ i = s.indexOf("\n", i); if (i < 0) break; continue; } if (c === "/" && c2 === "*"){ i = s.indexOf("*/", i) + 2; if (i < 2) break; continue; }
    if (c === '"' || c === "'"){ i++; while (i < N && s[i] !== c){ if (s[i] === "\\") i++; i++; } i++; last = '"'; continue; }
    if (c === "`"){ i++; let k = 0; while (i < N){ if (s[i] === "\\"){ i += 2; continue; } if (!k && s[i] === "`") break; if (s[i] === "$" && s[i + 1] === "{"){ k++; i += 2; continue; } if (k && s[i] === "{") k++; if (k && s[i] === "}") k--; i++; } i++; last = '"'; continue; }
    if (c === "/" && (/[(,=:\[!&|?{};+\-*%<>~^]/.test(last) || last === "" || /^(return|typeof|case|in|of|else)$/.test(word))){ i++; let set = false; while (i < N && (s[i] !== "/" || set)){ if (s[i] === "\\") i++; else if (s[i] === "[") set = true; else if (s[i] === "]") set = false; else if (s[i] === "\n") break; i++; } i++; while (/[a-z]/.test(s[i] || "")) i++; last = '"'; word = ""; continue; }
    if (/[A-Za-z_$]/.test(c)){ let j = i; while (j < N && /[\w$]/.test(s[j])) j++; const w = s.slice(i, j);
      if (d === base && par === 0 && w === "function" && /[;}{)]|^$/.test(last) || d === base && par === 0 && w === "function" && word === "async"){ const m = /^function\s*\*?\s*([\w$]+)\s*\(/.exec(s.slice(i, i + 90)); if (m) F.push(m[1]); }
      if (inVar >= 0 && inVar === d && par === 0 && (last === "," || word === "var") && !/^(function)$/.test(w)) V.push(w); if (w === "var" && d === base && par === 0) inVar = d;
      word = w; last = "a"; i = j; continue; }
    if (/\s/.test(c)){ i++; continue; } if (c === "{") d++; if (c === "}") d--; if (c === "(" || c === "[") par++; if (c === ")" || c === "]") par--; if (c === ";" && d === inVar && par === 0) inVar = -1;
    /* the whole script inside (function(root){ … }): that is its outermost level */ if (c === "{" && d === 1 && par === 1 && !F.length && !V.length && base === 0){ base = 1; par = 0; }
    last = c; word = ""; i++; }
  return { F, V, base }; }
const KNOWN = { /* said twice on purpose, or harmless */ };
for (const f of fs.readdirSync(root).filter(f => /\.js$/.test(f))){ const s = fs.readFileSync(path.join(root, f), "utf8"); if (/^\s*(import|export)\b/m.test(s)) continue; const { F, V } = names(s), twice = [...new Set(F.filter((x, i) => F.indexOf(x) !== i).concat(F.filter(x => V.includes(x))))].filter(x => !(KNOWN[f] || []).includes(x)); n++; if (twice.length){ bad++; console.log("FAIL " + f + ": " + twice.join(", ")); } if (f === "square.js" && (F.length < 90 || V.length < 60)){ bad++; console.log("FAIL the check no longer sees square.js: " + F.length + " functions, " + V.length + " variables"); } }
console.log(bad ? "check-v2-names: " + bad + " FAILED" : "check-v2-names: all " + n + " scripts"); process.exit(bad ? 1 : 0);
