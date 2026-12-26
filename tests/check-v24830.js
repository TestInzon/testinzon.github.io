// check-v24830 — v2.483.0 · no dotted lines on faces: how wide a dot of the screen is (fwidth, dFdx, dFdy) is asked before any if, return or
// discard. Behind one, neighbouring dots may take different ways, and a graphics chip may answer anything: thin dotted lines where an
// eye's or a brow's part begins, on some devices only, so no picture of ours shows it. Every shader of the site.   node tests/check-v24830.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const ASKS = ["fwidth", "dFdx", "dFdy"], HEAD = /\b(?:float|int|bool|void|vec[234]|mat[234])\s+(\w+)\s*\([^(){}]*\)\s*$/;
/* what stands around a place in a shader: the function it is in, and whether it is behind an if, a loop, a return or a discard */
function around(s, at) {
  const start = Math.max(s.lastIndexOf(";", at), s.lastIndexOf("{", at), s.lastIndexOf("}", at)); let depth = 0, i = at, behind = /^\s*(?:else\b|if\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))/.test(s.slice(start + 1, at)) ? "an if" : "";
  while (--i >= 0) {
    const c = s[i]; if (c === "`") break; if (c === "}") { depth++; continue; }
    if (c === "{") { if (depth) { depth--; continue; } const h = s.slice(Math.max(0, i - 400), i), f = HEAD.exec(h); if (f) return { fn: f[1], behind }; if (/\b(?:else|do)\s*$/.test(h) || /\b(?:if|for|while)\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*$/.test(h)) behind = behind || "an if or a loop"; }
    if (!behind && i <= start && /^(?:return|discard)\b/.test(s.slice(i, i + 8)) && !/\w/.test(s[i - 1] || "")) behind = "a return or a discard";
  }
  return { fn: "", behind };
}
function faults(s) {
  s = s.replace(/\/\*[\s\S]*?\*\//g, m => " ".repeat(m.length)); const names = [...ASKS], bad = [], seen = new Set(); let asked = 0;
  for (let n = 0; n < names.length; n++) for (const m of s.matchAll(new RegExp("\\b" + names[n] + "\\s*\\(", "g"))) {
    if (HEAD.test(s.slice(Math.max(0, m.index - 60), m.index) + names[n] + "()")) continue; asked++;
    const a = around(s, m.index); if (a.behind) bad.push(names[n] + " behind " + a.behind + (a.fn ? " in " + a.fn : "")); if (a.fn && a.fn !== "main" && !seen.has(a.fn)) { seen.add(a.fn); names.push(a.fn); }
  }
  return { bad, asked };
}
let all = 0; const files = fs.readdirSync(root, { recursive: true }).filter(f => /\.(js|html)$/.test(f) && !/(^|[\\/])(vendor|tests|tools|node_modules|\.git)[\\/]/.test(f));
for (const f of files) { const s = fs.readFileSync(path.join(root, f), "utf8"); if (!/fwidth|dFd[xy]/.test(s)) continue; const r = faults(s); all += r.asked; check(f + ": " + [...new Set(r.bad)].join(", "), !r.bad.length); }
check("the shaders are found (" + pass + " files, " + all + " places)", all > 8);
check("the old way is caught, called from a function too", faults("float aa(float d) { return d / fwidth(d); } vec3 face(vec3 b) { if (b.r < .5) return b; float r = b.g; if (r < 1.5) { b.g = aa(r); } return b; }").bad.length === 1 && faults("void main(){ if (a > .5) { float w = fwidth(a); } }").bad.length === 1 && faults("void main(){ float w; if (a > .5) w = fwidth(a); }").bad.length === 1 && !faults("float g; float aa(float d) { return d / g; } vec3 face(vec3 b) { g = fwidth(b.r); if (b.r < .5) return b; return b * aa(b.r); }").bad.length);
/* the accessories' file is fetched in the lobby when somebody wears one (ahead.js), at the address it is asked for later */
const more = f => (/characters3d-more\.js\?v=\d+/.exec(fs.readFileSync(path.join(root, f), "utf8")) || [])[0]; check("accessories come before the match, from one address: " + more("ahead.js") + ", " + more("characters3d-own.js"), more("ahead.js") && more("ahead.js") === more("characters3d-own.js"));
console.log((fail ? "FAILED" : "OK") + "  check-v24830: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
