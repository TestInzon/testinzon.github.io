#!/usr/bin/env node
/* check-v21960.js — v2.196.0. The welcome line under the logo on the sign-in page is gone
   (the owner, 25 December 2026: "we don't need [that] line anywhere"). It stays gone, in
   both languages, on every page. */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); let bad = 0, n = 0;
const check = (name, ok) => { n++; if (!ok){ bad++; console.log("  ✗ " + name); } };
for (const f of fs.readdirSync(root).filter(f => /\.(html|js|css|json|webmanifest)$/.test(f))){
  const s = fs.readFileSync(path.join(root, f), "utf8");
  check(f + ": no welcome line", !/Read it\.\s*Hide it|Welcome to the 13 Pages|읽고, 숨기고, 암송|13페이지 프로젝트에 오신|signin\.tagline/i.test(s));
}
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
// v2.202.0: one short line of the owner's own stands there now, and nothing else.
check("sign-in: only the owner's short line stands between the logo and the card", /<div class="logo-band">.*<\/div>\s*<p class="home-tagline" data-i18n="signin\.line">A community page for sealing the Word\.<\/p>\s*<div class="ob-card" id="flowCard">/.test(index));
check("in Korean too", /"signin\.line":\s*\{ en: "A community page for sealing the Word\.", ko: "말씀을 인치는 공동체" \}/.test(fs.readFileSync(path.join(root, "app-common.js"), "utf8")));
console.log(bad ? `check-v21960: ${bad} of ${n} FAILED` : `check-v21960: ${n}/${n} passed`); process.exit(bad ? 1 : 0);
