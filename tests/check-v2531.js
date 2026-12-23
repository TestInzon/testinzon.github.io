// check-v2531 — no hover, press, focus or selected state can hide its own
// text, in light or dark mode (v2.53.1).
// Root cause of the owner's report (dark-mode Fast & Victorious, the Multiplayer
// card on hover): comic.css hard-coded a light cream hover background
// (#FFF4CC) while the card's text colour came from the theme, which is
// near-white in dark mode — 1.03:1. The rule had no colour of its own and
// no dark-mode counterpart. This check reads every stylesheet the site
// loads (plus each page's own <style>), finds every state rule that sets a
// background, works out the text colour that would sit on it in each mode
// (the rule's own colour, else the same element's colour without the
// state, else the theme's ink; CSS variables resolved per mode; see-through
// colours laid over the page) and fails below 4.5:1.
// node tests/check-v2531.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const STATE = /:hover|:active|:focus|:checked|\.is-|\.active\b|\.selected|\[aria-pressed|\[aria-selected|\.on\b|\.picked|\.chosen|\.current/;
const NOTEXT = [/input\[type="checkbox"\]/, /\.ob-dot/, /\.pdot/, /\.tpc-dot/, /::(before|after)/, /\.dot\b/, /\.thumb/, /range/, /scrollbar/];
const SHEETS = ["app.css","comic.css","game-frame.css","grand.css","nav-groups.css","shell-pills.css","review.css"].filter(f => fs.existsSync(path.join(root, f)));
const PAGES = ["fast-victorious.html","stamp.html","origin.html","home.html","friends.html","profile.html","settings.html","index.html"];
// Each page's own cascade: its stylesheets and <style> blocks in document order.
function pageRules(page){
  const html = read(page), out = [];
  html.replace(/<link rel="stylesheet" href="([^"?]+)[^"]*"[^>]*>|<style[^>]*>([\s\S]*?)<\/style>/g, (m, href, inline) => {
    const src = href ? (fs.existsSync(path.join(root, href)) ? read(href) : "") : inline;
    const file = href || page;
    const css = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]*\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, "").replace(/@media[^{]*\{/g, "").replace(/@supports[^{]*\{/g, "");
    css.replace(/([^{}]+)\{([^{}]*)\}/g, (mm, sel, body) => { sel.split(",").forEach(x => out.push({ f: file, sel: x.trim(), body })); return ""; });
    return "";
  });
  return out;
}
const isDark = s => /\[data-theme="?dark"?\]/.test(s) && !/:not\(\[data-theme="dark"\]\)/.test(s);
const isLight = s => /:not\(\[data-theme="dark"\]\)/.test(s);
const strip = s => s.replace(/html(\.lg-on)?(:not\(\[data-theme="dark"\]\)|\[data-theme="?dark"?\])\s*/, "").replace(/^\[data-theme="?dark"?\]\s*/, "").trim();
const unstate = s => strip(s).replace(/:hover|:active|:focus-visible|:focus-within|:focus|:checked|\.is-[\w-]+|\.on\b|\.active\b|\.selected\b/g, "").trim();
function varsFor(rules, mode){
  const v = {};
  const take = r => { r.body.replace(/(--[\w-]+)\s*:\s*([^;]+)/g, (m, k, val) => { v[k] = val.trim(); return ""; }); };
  rules.forEach(r => { const t = strip(r.sel); if (!/^(:root|html|body|)$/.test(t)) return; if (isDark(r.sel) ? mode === "dark" : !isLight(r.sel) || mode === "light") take(r); });
  return v;
}
function resolve(val, vars, depth){
  depth = depth || 0;
  return val.replace(/var\((--[\w-]+)(?:\s*,\s*([^)]+))?\)/g, (m, k, fb) => depth > 6 ? m : (vars[k] ? resolve(vars[k], vars, depth + 1) : (fb || m)));
}
function hex(h){ h = h.replace("#", ""); if (h.length === 3 || h.length === 4) h = h.split("").map(c => c + c).join(""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function colour(v, under){
  v = v.trim(); let m;
  if ((m = v.match(/^#([0-9a-f]{3,8})\b/i))) return hex(m[0].length > 7 ? m[0].slice(0, 7) : m[0]);
  if ((m = v.match(/^rgba?\(([^)]+)\)/))){ const p = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat); const a = p.length > 3 ? p[3] : 1; return [0, 1, 2].map(i => Math.round(p[i] * a + under[i] * (1 - a))); }
  if (/^white\b/i.test(v)) return [255, 255, 255];
  return null;
}
function lin(c){ c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const Lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const cr = (a, b) => { const x = Lum(a), y = Lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const PAPER = { light: [247, 250, 252], dark: [13, 20, 27] };
const COL = /(?:^|[;\s{])color\s*:\s*([^;]+)/, BG = /background(?:-color)?\s*:\s*([^;]+)/;
const failures = new Map(); let tested = 0;
for (const page of PAGES){
  const rules = pageRules(page);
  for (const mode of ["light", "dark"]){
    const vars = varsFor(rules, mode);
    const okMode = o => mode === "dark" ? !isLight(o.sel) : !isDark(o.sel);
    const live = rules.filter(okMode);
    // The background a state ends up with: the last rule for that selector that sets one.
    // Per selector, the rule that wins: a dark-scoped rule outranks a plain
    // one in dark mode (higher specificity); otherwise the later one wins.
    const chosen = new Map();
    live.forEach(r => {
      if (!STATE.test(r.sel) || NOTEXT.some(x => x.test(r.sel)) || !BG.test(r.body)) return;
      const k = strip(r.sel), prev = chosen.get(k);
      if (!prev || mode !== "dark" || isDark(r.sel) || !isDark(prev.sel)) chosen.set(k, r);
    });
    for (const [b, r] of chosen){
      const bgVal = resolve(r.body.match(BG)[1], vars).split(/\s(?![^(]*\))/)[0];
      const bg = colour(bgVal, PAPER[mode]); if (!bg) continue;
      const same = live.filter(o => strip(o.sel) === b && COL.test(o.body));
      const sameDark = same.filter(o => isDark(o.sel));
      const sp = (mode === "dark" && sameDark.length) ? sameDark[sameDark.length - 1] : same[same.length - 1];
      let colRaw = sp ? sp.body.match(COL)[1] : null;
      if (!colRaw){
        const u = unstate(r.sel);
        // A dark-scoped rule outranks a plain one (higher specificity), whatever the order.
        const cands = live.filter(o => unstate(o.sel) === u && !STATE.test(strip(o.sel)) && COL.test(o.body));
        const ranked = cands.filter(o => isDark(o.sel)).concat([]); const plain = cands.filter(o => !isDark(o.sel));
        const pick = (mode === "dark" && ranked.length) ? ranked[ranked.length - 1] : (plain.length ? plain[plain.length - 1] : ranked[ranked.length - 1]);
        if (pick) colRaw = pick.body.match(COL)[1];
      }
      let fg = colRaw ? colour(resolve(colRaw, vars), bg) : null;
      if (!fg) fg = colour(resolve("var(--ink)", vars), bg) || (mode === "dark" ? [234, 241, 248] : [16, 20, 24]);
      tested++;
      const c = cr(fg, bg);
      if (c < 4.5){ const k = r.f + " · " + mode + " · " + b.replace(/\s+/g, " ").slice(0, 80); if (!failures.has(k)) failures.set(k, c.toFixed(2) + ":1 (on " + page + ")"); }
    }
  }
}
check("state rules were found and tested (" + tested + ")", tested > 40);
failures.forEach((v, k) => check("readable on its own background: " + k + " · " + v, false));
if (!failures.size) check("every hover, press, focus and selected state keeps its text at 4.5:1 or more, both modes", true);
// The mode cards: no emoji, clean icons, and their own text colour on hover.
for (const p of ["fast-victorious.html", "stamp.html"]){
  const s = read(p);
  check(p + ": mode cards carry no emoji", !/class="mode-choice"[^>]*>[^<]*[\u{1F300}-\u{1FAFF}]/u.test(s));
  check(p + ": mode cards carry an icon", (s.match(/class="mode-choice"[^>]*>\s*<svg class="mc-ico"/g) || []).length === 2);
}
console.log("check-v2531: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
