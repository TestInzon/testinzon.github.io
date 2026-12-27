// check-v21280.js — v2.128.0 · a Korean first visit starts in the Korean Bible, on
// every page that has a version to pick (the study plan already did; Origin and
// the games started in English). node tests/check-v21280.js
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
check("Origin", /let currentTranslation=document\.documentElement\.lang==='ko'\?'korean':'niv2011';/.test(read("origin.html")));
check("study plan and reviews", /return rvLang\(\) === "ko" \? "korean" : "niv2011"/.test(read("review.js")));
["stamp.html", "fast-victorious.html"].forEach(f => { const s = read(f), i = s.indexOf('if (document.documentElement.lang === "ko") document.getElementById("versionSel").value = "korean";');
  check(f, i > s.indexOf('<select id="versionSel">') && i > 0);
  check(f + ": a saved choice comes later, so it wins", s.indexOf('rrgSetControl($("versionSel"), v.ver)') > i); });
{ const s = read("origin.html"), get = n => new Function(new RegExp("const " + n + " = (\\{[\\s\\S]*?\\n\\});").exec(s)[0] + "return " + n + ";")(), en = get("HEADINGS"), ko = get("HEADINGS_KO");
  check("every section heading in the Korean Bible is in Korean", Object.keys(en).every(c => Object.keys(en[c]).join() === Object.keys(ko[c]).join() && Object.values(ko[c]).every(h => /[가-힣]/.test(h) && !/[A-Za-z]/.test(h))));
  check("and shown there", (s.match(/currentTranslation==='korean'\?HEADINGS_KO:HEADINGS/g) || []).length >= 1 && !/=HEADINGS\[ch/.test(s)); }
console.log((fail ? "FAILED" : "OK") + " check-v21280: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
