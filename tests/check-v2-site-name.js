// check-v2-site-name.js: the site is called "13 Pages", nothing more (the owner, 28 Dec 2026: "just “13 Pages” rather than “13 Pages Project”").
// Fails if: a page, a message, a label, the installed app or a picture's description says "13 Pages Project"; Project or 프로젝트 stands for
// the site in any sentence; Korean writes the name another way (13페이지); a tab doesn't name the site; the bar reads otherwise than the
// tabs. What nobody sees may keep the word: notes in the code, and the address of the site's Firebase project (thirteen-pages-project).
//   node tests/check-v2-site-name.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x === undefined || x === "" ? "" : ": " + x))); };
// every string of a script, its notes left out
function strings(s){ const out = []; let i = 0, last = "";
  while (i < s.length){ const c = s[i], d = s[i + 1];
    if (c === "/" && d === "/"){ i = s.indexOf("\n", i); if (i < 0) break; continue; }
    if (c === "/" && d === "*"){ i = s.indexOf("*/", i + 2); if (i < 0) break; i += 2; continue; }
    if (c === "/" && (/[=(,:;!&|?{}[>+\-*~^%]/.test(last) || !last || /(?:^|[^\w$.])(?:return|typeof|case|in|of|do|else)\s*$/.test(s.slice(Math.max(0, i - 12), i)))){   // a pattern, not a division
      let k = i + 1, box = false; for (; k < s.length && s[k] !== "\n" && (box || s[k] !== "/"); k++){ if (s[k] === "\\") k++; else if (s[k] === "[") box = true; else if (s[k] === "]") box = false; } i = k + 1; last = "x"; continue; }
    if (c === '"' || c === "'"){ let k = i + 1; while (k < s.length && s[k] !== c && s[k] !== "\n"){ if (s[k] === "\\") k++; k++; } out.push(s.slice(i + 1, k)); i = k + 1; last = "x"; continue; }
    if (c === "`"){ let k = i + 1, from = k; while (k < s.length && s[k] !== "`"){ if (s[k] === "\\"){ k += 2; continue; }
        if (s[k] === "$" && s[k + 1] === "{"){ out.push(s.slice(from, k)); let deep = 1, m = k + 2; while (m < s.length && deep){ if (s[m] === "`"){ m++; while (m < s.length && s[m] !== "`") m += s[m] === "\\" ? 2 : 1; } else if (s[m] === "{") deep++; else if (s[m] === "}") deep--; m++; } out.push(...strings(s.slice(k + 2, m - 1))); k = from = m; continue; } k++; }
      out.push(s.slice(from, k)); i = k + 1; last = "x"; continue; }
    if (!/\s/.test(c)) last = c; i++; }
  return out; }
// what a file can put before somebody's eyes or ears
function said(f, s){
  if (f.endsWith(".js")) return strings(s);
  if (f.endsWith(".css")) return [...s.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/content:\s*("[^"]*"|'[^']*')/g)].map(m => m[1]);
  if (!f.endsWith(".html")) return [s];
  const out = []; s = s.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<script([^>]*)>([\s\S]*?)<\/script>/g, (m, a, code) => { out.push(...strings(code)); return ""; });
  for (const m of s.matchAll(/\s(?:aria-label|alt|title|placeholder|content|value)="([^"]*)"/g)) out.push(m[1]);
  out.push(...s.replace(/<[^>]*>/g, "\u0001").split("\u0001").filter(t => t.trim())); return out; }
const bad = t => { t = t.replace(/[\w.@/:-]*thirteen-pages-project[\w.-]*/g, ""); return /\bprojects?\b/i.test(t) || /프로젝트/.test(t) || /13 ?페이지/.test(t); };
const files = fs.readdirSync(root).filter(f => /\.(html|js|css|webmanifest)$/.test(f)).concat(["impostor-3d", "race-tracks"].filter(d => fs.existsSync(path.join(root, d))).flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith(".js")).map(f => d + "/" + f)));
// the words nobody is shown: a kind of thing in the code, or a password that is refused for being too easy
const NOT_SHOWN = { };
let looked = 0; const found = [], blind = [];
for (const f of files){ const s = read(f), all = said(f, s); looked += all.length;
  for (const t of all) if (bad(t) && !(NOT_SHOWN[f] || []).includes(t)) found.push(f + " “" + t.trim().slice(0, 90) + "”");
  // the reader itself: a wrong name put at the very end of the file must be found, or it lost its way before
  const end = f.endsWith(".js") ? '\n;var a = "13 Pages Project";' : f.endsWith(".css") ? '\na::after{ content:"13 Pages Project"; }' : f.endsWith(".html") ? '\n<script>var a = 1 / 2; a = "13 Pages Project";</script><p>Pages <b>Project</b></p>' : "13 Pages Project";
  const now = said(f, s + end).filter(bad).length, was = all.filter(bad).length; if (now !== was + (f.endsWith(".html") ? 2 : f.endsWith(".js") || f.endsWith(".css") ? 1 : 0)) blind.push(f + " " + was + " " + now); }
check("nothing anybody can read calls the site a project (" + looked + " texts in " + files.length + " files)", !found.length, found.join("\n      "));
check("the check reads every file to its end", !blind.filter(b => !/webmanifest/.test(b)).length, blind.join(", ")); check("and there is something to read", looked > 9000 && files.length > 150, looked + " " + files.length);
const pages = files.filter(f => f.endsWith(".html")), title = f => (read(f).match(/<title[^>]*>([^<]*)<\/title>/) || [])[1] || "";
const tabs = pages.filter(f => !/^13 Pages( — .+)?$|^.+ — 13 Pages$/.test(title(f)) && !/http-equiv="refresh"|location\.replace/.test(read(f).slice(0, 4000)));
check("every tab names the site, once", !tabs.length, tabs.map(f => f + " “" + title(f) + "”").join(", "));
const app = read("app-common.js"); ["page.stamp", "page.impostor", "page.showdown"].forEach(k => { const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]*)", ko: "([^"]*)"')); check(k + ": the tab in both languages", m && / — 13 Pages$/.test(m[1]) && / — 13 Pages$/.test(m[2])); });
["app-common.js", "origin.html"].forEach(f => { const s = read(f).replace(/' \+ \(page === "universe" \? [^:]+ : "13 Pages"\) \+ '/, "13 Pages") /* 13 Universe's own page alone says "Universe" there (tests/check-v2-universe.js) */; check(f + ": the bar and the menu are read out as 13 Pages", /class="tb-mark" href="home\.html" aria-label="13 Pages"/.test(s) && /id="projSidebar" aria-label="13 Pages"/.test(s)); });
const apps = files.filter(f => f.endsWith(".webmanifest")).map(f => JSON.parse(read(f))); check("the app on a phone is 13 Pages (Test says so)", apps.length > 1 && apps.every(a => /^13 Pages( Test)?$/.test(a.name) && a.name === a.short_name), apps.map(a => a.name).join(", "));
console.log(fail ? `check-v2-site-name: ${pass} passed, ${fail} FAILED` : `check-v2-site-name: all ${pass} passed`); process.exit(fail ? 1 : 0);
