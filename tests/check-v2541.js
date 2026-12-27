// check-v2541 — every English string has its Korean counterpart (v2.54.1).
// The owner, 23 Dec 2026: "whenever we build something in english always make
// the korean counterpart". This fails when:
//   · a string has English but no Korean (or Korean is still the English),
//   · the two sides use different {placeholders},
//   · a page asks for a key its own dictionary doesn't have (Origin has its
//     own dictionary; every other page uses app-common.js's) — such a key
//     shows up on screen as its raw name, as "fr.cancelSent" did,
//   · a page shows English words, an aria-label or alt text that no
//     translation reaches.
// node tests/check-v2541.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function dict(src){
  const out = {};
  const re = /^\s*"([a-zA-Z0-9_.]+)":\s*\{\s*en:\s*("(?:[^"\\]|\\.)*")\s*(?:,\s*ko:\s*("(?:[^"\\]|\\.)*"))?/gm;
  let m; while ((m = re.exec(src))) out[m[1]] = { en: JSON.parse(m[2]), ko: m[3] ? JSON.parse(m[3]) : null };
  return out;
}
const APP = dict(read("app-common.js")), ORG = dict(read("origin.html"));
check("app-common.js strings were read (" + Object.keys(APP).length + ")", Object.keys(APP).length > 900);
check("Origin's own strings were read (" + Object.keys(ORG).length + ")", Object.keys(ORG).length > 100);
// Names that stay as they are in Korean, each for a reason.
const SAME_OK = {
  "nav.origin": "the study mode's name, Origin, is used as is in Korean",
  "org.sealedBtn": "the owner: keep the Level and Sealed names (\"no rename\")",
  "sd.reciteRef": "only placeholders and a separator: the reference and translation name arrive translated",
};
const PH_OK = /^\{noun\}$/;   // Korean doesn't pluralise, so {noun} may drop
const ph = s => (s.match(/\{[a-zA-Z0-9_]+\}/g) || []).sort();
for (const [name, D] of [["app-common.js", APP], ["origin.html", ORG]]){
  const missing = [], same = [], phx = [];
  for (const [k, v] of Object.entries(D)){
    if (!v.ko) { missing.push(k); continue; }
    if (v.ko === v.en && /[A-Za-z]{3}/.test(v.en) && !SAME_OK[k]) same.push(k);
    const a = ph(v.en).filter(x => !PH_OK.test(x)), b = ph(v.ko);
    if (a.join() !== b.join()) phx.push(k + " en[" + a + "] ko[" + b + "]");
  }
  check(name + ": every string has Korean" + (missing.length ? " — missing: " + missing.slice(0, 8).join(", ") : ""), !missing.length);
  check(name + ": no Korean left as the English" + (same.length ? " — " + same.slice(0, 8).join(", ") : ""), !same.length);
  check(name + ": the same {placeholders} in both" + (phx.length ? " — " + phx.slice(0, 5).join("; ") : ""), !phx.length);
}
// Keys a page asks for must exist in that page's own dictionary.
const PAGES = ["home.html","friends.html","profile.html","settings.html","fast-victorious.html","stamp.html","impostor.html","index.html","origin.html"];
const JS = ["app-common.js","review.js","nav-groups.js","conn.js","sfx.js"];
function keysIn(src, fnRe){
  const keys = new Set();
  (src.match(/data-i18n(?:-[a-z]+)?="([a-zA-Z0-9_.]+)"/g) || []).forEach(x => keys.add(x.split('"')[1]));
  (src.match(fnRe) || []).forEach(x => keys.add(x.match(/"([^"]+)"/)[1]));
  return [...keys].filter(k => !/[._]$/.test(k));   // "ach." + id style lookups are built at run time
}
for (const p of PAGES){
  const D = p === "origin.html" ? ORG : APP;
  const ks = keysIn(read(p), p === "origin.html" ? /\btpT\(\s*"[a-zA-Z0-9_.]+"/g : /\b(?:RRG\.t|rrgT)\(\s*"[a-zA-Z0-9_.]+"/g);
  const bad = ks.filter(k => !D[k]);
  check(p + ": every key it uses is in its dictionary" + (bad.length ? " — " + bad.join(", ") : ""), !bad.length);
}
for (const f of JS.filter(f => fs.existsSync(path.join(root, f)))){
  const bad = keysIn(read(f), /\b(?:RRG\.t|rrgT)\(\s*"[a-zA-Z0-9_.]+"/g).filter(k => !APP[k]);
  check(f + ": every key it uses is in app-common.js" + (bad.length ? " — " + bad.join(", ") : ""), !bad.length);
}
// Visible English that no translation reaches (text, aria-label, alt, title, placeholder).
const TEXT_OK = [/^13 Pages$/, /^Pages$/, /^Project$/, /^13 Pages Project$/, /^NIV (2011|1984)$/, /개역한글/, /^Revelation 1$/, /^Player$/,
  /^Music: "Pixelland"/, /creativecommons\.org/, /^ABC234$/, /@example\.com$/, /^DELETE$/, /^Your email$/];
for (const p of PAGES){
  const src = read(p).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<head[\s\S]*?<\/head>/, "").replace(/<!DOCTYPE[^>]*>/i, "");
  const bad = [];
  // Attributes
  src.replace(/<([a-z0-9-]+)([^>]*)>/gi, (m, tag, attrs) => {
    ["aria-label","alt","title","placeholder"].forEach(a => {
      const v = (attrs.match(new RegExp("\\s" + a + '="([^"]*)"')) || [])[1];
      if (!v || !/[A-Za-z]{3}/.test(v) || TEXT_OK.some(r => r.test(v))) return;
      const tr = { "aria-label": "aria", alt: "alt", title: "title", placeholder: "ph" }[a];
      if (!new RegExp("data-i18n-" + tr + "=").test(attrs)) bad.push(a + ': "' + v.slice(0, 40) + '"');
    });
    return "";
  });
  // Text: walk tags, tracking whether an ancestor carries a translation.
  const stack = []; const VOID = /^(br|img|input|meta|link|hr|source|wbr|col|area|base)$/i;
  const re = /<(\/?)([a-z0-9-]+)([^>]*?)(\/?)>|([^<]+)/gi; let m;
  while ((m = re.exec(src))){
    if (m[5] !== undefined){
      const t = m[5].replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").trim();
      // v2.61.1: a number with a short English unit ("60s", "5 pt")
      // counts too; the three-letter rule alone let "60s" through.
      if (!(/[A-Za-z]{3}/.test(t) || /\d\s?[A-Za-z]{1,3}\b/.test(t)) || TEXT_OK.some(r => r.test(t))) continue;
      if (stack.some(s => /data-i18n/.test(s.attrs))) continue;
      bad.push('text: "' + t.slice(0, 40) + '"');
      continue;
    }
    const [, close, tag, attrs, selfClose] = m;
    if (close){ for (let i = stack.length - 1; i >= 0; i--) if (stack[i].tag === tag.toLowerCase()){ stack.length = i; break; } }
    else if (!selfClose && !VOID.test(tag)) stack.push({ tag: tag.toLowerCase(), attrs });
  }
  check(p + ": no English on the page that Korean can't reach" + (bad.length ? " — " + bad.slice(0, 6).join(" | ") : ""), !bad.length);
}
// Strings that live outside the dictionaries carry both languages.
const conn = read("conn.js");
check("conn.js: the busy and offline notes have Korean", /지금 오프라인이에요/.test(conn) && /지금 함께하는 분이 많아요/.test(conn) && /아직 연결하는 중이에요/.test(conn) && /지금 다시 시도/.test(conn));
console.log("check-v2541: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
