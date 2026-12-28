// check-v2-name-once.js: a page with the big 13 Pages doesn't say the name a second time in the pill at the top left (the owner, 28 Dec 2026).
// Fails if: a page that carries the big logo under a bar doesn't say so in its <html> (data-name), or one without it does, whose pill would
// then stand empty; the folded name can't be reached any more by keyboard and screen reader; or the page works while it scrolls.
// How it looks and moves is measured by tests/name-once.mjs.   node tests/check-v2-name-once.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x ? ": " + x : ""))); };
let big = 0;
for (const f of fs.readdirSync(root).filter(f => f.endsWith(".html"))){
  const s = read(f), bar = /id="topbar"|class="topbar"/.test(s), css = ["app.css", "game-frame.css"].filter(c => s.includes(c)).length === 2;      // a game's page: its big logo is put away, its own title stands there (game-frame.css)
  const logo = /class="logo-band[^>]*>\s*<span class="logo-shine"/.test(s), want = bar && logo && !css, has = /<html[^>]* data-name="logo"/.test(s); if (want) big++;
  check(f + (want ? ": has the big name, so its <html> needs data-name=\"logo\"" : ": has no big name under a bar, so no data-name"), want === has);
}
check("Home, Origin and the sign-in page are among them", big >= 3, String(big));
const css = read("shell-pills.css").replace(/\/\*[\s\S]*?\*\//g, ""), part = css.slice(css.indexOf("html[data-name]{")), js = read("bell.js"), once = js.slice(js.indexOf("function once(){"), js.indexOf("// ── When to look again ──"));
check("folded away, the name is still a link that is read out", part.length > 400 && !/display:\s*none|visibility:\s*hidden/.test(part));
check("with the keyboard on it, it comes out", (part.match(/:not\(:has\(\.tb-mark:focus-visible\)\)/g) || []).length === 3);
check("what the pill gives up stays as a margin, so the bar doesn't move", /\{ margin-right:var\(--tb-name\); \}/.test(part) && /margin-right:calc\(-1 \* var\(--tb-name\)\)/.test(part));
check("less motion asked for: none", /prefers-reduced-motion: reduce\)\{ html\[data-name\]\.tb-slides[^}]*transition:none/.test(part));
check("an observer watches, nothing runs while somebody scrolls", /new IntersectionObserver\(now/.test(once) && /root\.removeEventListener\("scroll", now\)/.test(once));
console.log(fail ? `check-v2-name-once: ${pass} passed, ${fail} FAILED` : `check-v2-name-once: all ${pass} passed`); process.exit(fail ? 1 : 0);
