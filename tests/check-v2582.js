// check-v2582 — every element's RESTING colours read, not only its hover,
// press, focus and selected states (v2.58.2). node tests/check-v2582.js
// Root cause of the owner's report (signed-out Sign in pill on the game pages,
// white on white in light mode, dark on dark in dark mode): comic.css
// (v2.43.0) painted the shell pills paper, the Sign in pill included,
// while its label colour stayed the white (light) or dark ink (dark)
// that app.css gives it for the accent fill, 1.00:1 and 1.09:1.
// check-v2531 only looked at state rules (:hover, .on and so on), so a
// later sheet changing a resting background under an earlier sheet's
// text colour slipped past it. The signed-out state and Korean were
// not the cause: no colour rule in the site depends on either.
// This check takes, per page and per mode, the winning background and
// the winning text colour of every selector that sets both (across all
// of the page's stylesheets, in order, dark rules outranking plain ones
// in dark mode) and fails below 4.5:1. Selectors with no text colour
// of their own are left to the theme (bars, dots and pictures carry no
// text). Same helpers as check-v2531.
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
    const live = rules.filter(o => mode === "dark" ? !isLight(o.sel) : !isDark(o.sel));
    const win = (k, re) => { const c = live.filter(o => strip(o.sel) === k && re.test(o.body)); if (!c.length) return null; const d = c.filter(o => isDark(o.sel)); return (mode === "dark" && d.length) ? d[d.length - 1] : c[c.length - 1]; };
    const sels = new Set(live.filter(o => !STATE.test(o.sel) && !NOTEXT.some(x => x.test(o.sel)) && BG.test(o.body)).map(o => strip(o.sel)));
    for (const k of sels){
      const b = win(k, BG), c = win(k, COL); if (!c) continue;
      const bg = colour(resolve(b.body.match(BG)[1], vars).split(/\s(?![^(]*\))/)[0], PAPER[mode]); if (!bg) continue;
      const fg = colour(resolve(c.body.match(COL)[1], vars), bg); if (!fg) continue;
      tested++;
      const r = cr(fg, bg);
      if (r < 4.5){ const key = mode + " · " + k.replace(/\s+/g, " ").slice(0, 80); if (!failures.has(key)) failures.set(key, r.toFixed(2) + ":1 (background from " + b.f + ", text from " + c.f + ", on " + page + ")"); }
    }
  }
}
check("resting colour pairs were found and tested (" + tested + ")", tested > 100);
failures.forEach((v, k) => check("readable at rest: " + k + " · " + v, false));
if (!failures.size) check("every element that sets both a background and a text colour reads at 4.5:1 or more, both modes", true);
// The pill the owner saw, named so it can never drift back.
const comic = read("comic.css");
check("comic.css leaves the Sign in pill's accent fill alone", !/(^|,)\s*\.tb-signin\s*(,[^{]*)?\{[^}]*background\s*:\s*var\(--comic-paper\)/m.test(comic.replace(/\/\*[\s\S]*?\*\//g, "")));
// Parallel work guard (v2.58.2 nearly shipped as a second v2.58.1 with a
// second check-v2581.js): every CHANGELOG version appears once.
const vers = (read("CHANGELOG.md").match(/^## \S+ \[(\d+\.\d+\.\d+)\]/gm) || []).map(h => h.match(/\[(.+)\]/)[1]);
const dup = vers.filter((v, i) => vers.indexOf(v) !== i);
check("every CHANGELOG version appears once" + (dup.length ? " (twice: " + dup.join(", ") + ")" : ""), dup.length === 0);
console.log("check-v2582: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
