// check-v2781 — text on the grand pages' blue hero is readable (v2.78.1).
// The owner, 24 Dec 2026: the "Your reviews" title is "too dark on top of dark
// background". Root cause: review.html is a grand page (deep blue hero),
// but its plain <header><h1> took app.css's ink colour, made for the light
// paper of the other pages: 1.25:1. Sweep: the loading lines on the hero
// (Home's and the review page's) were grey on blue, 1.8:1 to 2.7:1.
// Fails if: any text that a grand page (or its script) puts on the hero,
// before the first panel, isn't one of the treated kinds (logo word,
// header title, frosted chip); or a treated kind measures below WCAG AA
// (4.5:1) against the hero's deepest blue and, for the chip, against its
// own frosting over both ends of the hero, in light and dark.
// node tests/check-v2781.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

// WCAG 2 contrast.
const hex = h => { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(x => x + x).join(""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const over = (fg, a, bg) => fg.map((c, i) => Math.round(c * a + bg[i] * (1 - a)));
const rgba = s => { const m = s.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/); return m ? { c: [+m[1], +m[2], +m[3]], a: +m[4] } : null; };

const grand = read("grand.css"), app = read("app.css");
const tok = (src, block, name) => { const b = src.match(new RegExp(block + "\\{[\\s\\S]*?\\n\\}")); const m = b && b[0].match(new RegExp("--" + name + ":\\s*(#[0-9A-Fa-f]{6})")); return m ? m[1] : null; };
const deepL = tok(grand, "body\\.grand", "grand-deep"), deepD = tok(grand, 'html\\[data-theme="dark"\\] body\\.grand', "grand-deep");
const paperL = (app.match(/--paper:(#[0-9A-Fa-f]{6}); --paper-2:#EFF5FB/) || [])[1], paperD = (app.match(/--paper:(#[0-9A-Fa-f]{6}); --paper-2:#131D27/) || [])[1];
check("the hero blues and page papers were read", !!(deepL && deepD && paperL && paperD));
const bgs = { light: [hex(deepL), hex(paperL)], dark: [hex(deepD), hex(paperD)] };   // the hero runs from solid blue to the paper

// ── 1. The grand page title ──
const h1 = (grand.match(/body\.grand > header h1\{([^}]*)\}/) || [])[1] || "";
const h1c = (h1.match(/color:(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3})\b/) || [])[1];
check("a grand page's header title has its own colour", !!h1c);
["light", "dark"].forEach(m => check("the header title reads on the " + m + " hero's deep blue (" + (h1c ? ratio(hex(h1c), bgs[m][0]).toFixed(2) : "?") + ":1 ≥ 4.5)", h1c && ratio(hex(h1c), bgs[m][0]) >= 4.5));
check("the rule under the title is light on the blue", /body\.grand > header\{ border-bottom-color:rgba\(255,255,255,/.test(grand));
check("the logo word stays white", /body\.grand \.logo-band-word\{[^}]*color:#FFF/.test(grand));
["light", "dark"].forEach(m => check("the logo word reads on the " + m + " hero", ratio([255, 255, 255], bgs[m][0]) >= 4.5));
// The title sits in the solid blue: the hero stays solid to --grand-hero-end
// (168px, 148px on a phone), and the header ends well before that.
check("the hero stays solid blue past the title (148px or more)", +(grand.match(/--grand-hero-end:(\d+)px/) || [])[1] >= 148 && /--grand-hero-end:148px/.test(grand));

// ── 2. The frosted chip for lines anywhere on the hero ──
function chip(sel){
  const r = (grand.match(new RegExp(sel + "\\{([^}]*)\\}")) || [])[1] || "";
  return { fill: rgba((r.match(/background:(rgba\([^)]*\))/) || [])[1] || ""), ink: (r.match(/color:(#[0-9A-Fa-f]{6})/) || [])[1] };
}
const chips = { light: chip("body\\.grand \\.grand-chip"), dark: chip('html\\[data-theme="dark"\\] body\\.grand \\.grand-chip') };
["light", "dark"].forEach(m => {
  const c = chips[m];
  check("the " + m + " chip has a fill and an ink colour", !!(c.fill && c.ink));
  if (!c.fill || !c.ink) return;
  bgs[m].forEach((bg, i) => {
    const behind = over(c.fill.c, c.fill.a, bg), r = ratio(hex(c.ink), behind);
    check("the " + m + " chip's text reads over the hero's " + (i ? "pale end" : "deep blue") + " (" + r.toFixed(2) + ":1 ≥ 4.5)", r >= 4.5);
  });
});

// ── 3. Sweep: every text a grand page puts on the hero is treated ──
// The hero is the page from <body class="grand"> to its first panel,
// main column or reading area, leaving out the top bar and the sidebar
// (their own frosted pills) and buttons, selects and dialogs (own fills).
// A text counts as treated if it, or an element around it, is the logo
// word, the header title, a chip, or one of the light-mode "on the hero"
// classes below, which must then measure ≥ 4.5:1 at half blue (the
// deepest these sit, on a phone) in light mode and at the solid dark blue.
const onHeroRule = (grand.match(/((?:html:not\(\[data-theme="dark"\]\) body\.grand \.[\w-]+(?: \w+)?,\s*)*html:not\(\[data-theme="dark"\]\) body\.grand \.[\w-]+(?: \w+)?)\{ color:var\(--ink\); opacity:1; \}/) || [])[1] || "";
const onHero = (onHeroRule.match(/body\.grand \.([\w-]+)/g) || []).map(x => x.slice(12));
check("the light-mode on-hero rule lists Origin's hint line, labels, level note and Home link",
  ["kb-hints-line", "kb-hint", "control-label", "level-note", "home-link"].every(c => onHero.includes(c)));
const inkL = hex((app.match(/--ink:(#[0-9A-Fa-f]{6}); --ink-mid:#3D4C5C/) || [])[1] || "#000000");
const half = over(bgs.light[0], .5, bgs.light[1]);
check("on-hero ink reads at half blue in light mode (" + ratio(inkL, half).toFixed(2) + ":1 ≥ 4.5)", ratio(inkL, half) >= 4.5);
const inkLightD = hex((app.match(/--ink-mid:#B9C9D8; --ink-light:(#[0-9A-Fa-f]{6})/) || [])[1] || "#000000");
check("in dark mode their own grey reads on the solid dark blue (" + ratio(inkLightD, bgs.dark[0]).toFixed(2) + ":1 ≥ 4.5)", ratio(inkLightD, bgs.dark[0]) >= 4.5);
const TREATED = ["logo-band-word", "grand-chip"].concat(onHero);
const grandPages = fs.readdirSync(root).filter(f => f.endsWith(".html") && /<body class="grand/.test(read(f)));
check("grand pages found (Home, Origin, review)", ["home.html", "origin.html", "review.html"].every(f => grandPages.includes(f)));
const VOID = /^(img|br|hr|input|meta|link|source|canvas)$/i, SKIP = /^(button|select|option|textarea|svg|dialog)$/i;
grandPages.forEach(f => {
  let s = read(f);
  s = s.slice(s.indexOf('<body class="grand'));
  s = s.replace(/<!--[\s\S]*?-->/g, "").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  s = s.replace(/<header class="topbar">[\s\S]*?<\/header>/, "").replace(/<nav[\s\S]*?<\/nav>/g, "").replace(/<aside[\s\S]*?<\/aside>/g, "");
  const end = s.search(/<div class="(panel|game-tiles|reading-area)[ "]|<div id="homeMain"|<div class="panel"/);
  const hero = end > 0 ? s.slice(0, end) : s;
  const stack = [], re = /<(\/?)(\w+)([^>]*)>|([^<]+)/g; let m, seen = 0;
  while ((m = re.exec(hero))){
    if (m[4] !== undefined){
      const t = m[4].replace(/&[#\w]+;/g, "x").trim();
      if (!t || stack.some(e => SKIP.test(e.tag) || /role="dialog"/.test(e.attrs))) continue;
      seen++;
      const ok = stack.some(e => (e.attrs.match(/class="([^"]*)"/) || ["", ""])[1].split(/\s+/).some(c => TREATED.includes(c)))
        || (stack.length >= 2 && stack[stack.length - 1].tag === "h1" && stack[stack.length - 2].tag === "header");
      check(f + ": hero text \"" + t.slice(0, 28) + "\" is a treated kind", ok);
      continue;
    }
    if (VOID.test(m[2]) || /\/$/.test(m[3])) continue;
    if (m[1]){ for (let i = stack.length - 1; i >= 0; i--) if (stack[i].tag === m[2].toLowerCase()){ stack.length = i; break; } }
    else stack.push({ tag: m[2].toLowerCase(), attrs: m[3] });
  }
  check(f + ": its hero text was found", seen > 0);
});
// Lines that scripts write onto the hero (the review page's loading line).
check("the review page's loading line is a chip", /main\.innerHTML = '<p class="note u-center grand-chip" data-tp-loading>' \+ esc\(T\("loading"\)\)/.test(read("review-page.js")));
check("the review page's first paint is a chip", /<div id="rsMain" class="rs-main cols"><p class="note u-center grand-chip" data-tp-loading>/.test(read("review.html")));
check("Home's loading line is a chip", /<p class="note u-center grand-chip" id="homeLoading"/.test(read("home.html")));
check("a hidden chip still hides (.hidden beats display:table)", /\.hidden\{ display:none !important; \}/.test(app));

// ── 4. The other pages' titles sit on their own paper ──
const ink = { light: (app.match(/--ink:(#[0-9A-Fa-f]{6}); --ink-mid:#3D4C5C/) || [])[1], dark: (app.match(/--ink:(#[0-9A-Fa-f]{6}); --ink-mid:#B9C9D8/) || [])[1] };
const acc = { light: (app.match(/--accent:(#[0-9A-Fa-f]{6}); --accent-hover:#0053AE/) || [])[1], dark: (app.match(/--accent:(#[0-9A-Fa-f]{6}); --accent-hover:#8FC1FF/) || [])[1] };
["light", "dark"].forEach(m => {
  check("a narrow page's title reads on its " + m + " paper", ink[m] && ratio(hex(ink[m]), bgs[m][1]) >= 4.5);
  check("a narrow page's blue title word reads on its " + m + " paper", acc[m] && ratio(hex(acc[m]), bgs[m][1]) >= 4.5);
});

console.log(fail ? "check-v2781: " + pass + " passed, " + fail + " failed" : "check-v2781: all " + pass + " passed");
process.exit(fail ? 1 : 0);
