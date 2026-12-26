// check-v2-night.js — a game that plays by night is dark from its first picture on, and so is every window over it, a new one by itself.
// The owner, 26 Dec 2026: "I am flashbanged by a light themed Handbook while Impostor was such a dark screen (not good)".
// tests/night.mjs opens the windows and measures them; this holds what makes it so.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x))); };
const css = read("game-surface.css"), bare = css.replace(/\/\*[\s\S]*?\*\//g, ""), app = read("app-common.js"), LINE = '(function(r){ r.setAttribute("data-night", r.getAttribute("data-theme") === "dark" ? "midnight" : "evening"); r.setAttribute("data-theme", "dark"); })(document.documentElement);';
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html")), gs = pages.filter(f => /<body class="[^"]*\bgs\b/.test(read(f)));
check("Impostor wears the game's surface", gs.includes("impostor.html"), gs);
for (const f of pages){ const h = read(f), at = h.indexOf(LINE); if (gs.includes(f)) check(f + ": dark before its first picture, after the player's own choice is known", at > h.indexOf('getItem("tp_theme")') && at < h.indexOf("</head>") && at < h.indexOf("<body"), at); else if (at > -1) check(f + ": only a page with the game's surface plays by night", false); }
{ // the live engine: the choice picks the hour, the page stays dark
  const fn = /function themeApply\(\)\{[\s\S]*?\n\}/.exec(app)[0], go = (own, night) => { const a = night ? { "data-night": "evening", "data-theme": "dark" } : {}, document = { documentElement: { setAttribute: (k, v) => a[k] = v, removeAttribute: k => delete a[k], hasAttribute: k => k in a, getAttribute: k => a[k] ?? null } }; new Function("document", "themeResolved", "themeSyncControls", fn + "; themeApply();")(document, () => own, () => {}); return a["data-theme"] + "/" + a["data-night"]; };
  check("light on a night page: the evening, still dark", go("light", 1) === "dark/evening", go("light", 1)); check("dark on a night page: midnight", go("dark", 1) === "dark/midnight"); check("any other page follows the choice", go("light", 0) === "undefined/undefined" && go("dark", 0) === "dark/undefined"); }
const own = (/\nbody\.gs\{([^}]*--paper:[^}]*)\}/.exec(bare) || [])[1] || "";
check("the values stand on the page itself, so a new window has them", ["--ink", "--ink-mid", "--panel", "--surface", "--field-bg", "--border", "--accent", "--on-accent", "--inset", "--inset-2", "--pill-bg", "--danger-tint"].every(k => own.includes(k + ":")), own.slice(0, 80));
check("the hour comes from data-night, never from data-theme, which is always dark here", !/data-theme="(dark|light)"/.test(bare) && (bare.match(/data-night="midnight"/g) || []).length >= 4);
check("what the game's surface paints as a ground is never white", !/background(-color)?:\s*(#FFF(FFF)?\b|white)/i.test(bare));
{ const g = /\.hb-nav\{[^}]*?gap:(\d+)px/.exec(read("handbook.css")), s = /\.sb-nav\{[^}]*?gap:(\d+)px/.exec(read("app.css")); check("rows in the Handbook's list keep the small gap that the menu on the left has", g && s && g[1] === s[1], [g && g[1], s && s[1]]); }
check("tests/run-all.sh opens every window over the night", /night/.test(read("tests/run-all.sh")));
console.log(`check-v2-night: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
