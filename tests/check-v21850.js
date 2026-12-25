#!/usr/bin/env node
/* check-v21850.js — v2.185.0. On phones the sign-in page's buttons stood under four
   reasons for an account, below the first screen. They come first now (the owner,
   25 December 2026: "yes"). Seen and pressed at eleven sizes by si.mjs (13pages/ux-rig). */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok) => { n++; if (!ok){ bad++; console.log("  ✗ " + name); } };
const html = read("index.html"), css = read("app.css"), step = html.slice(html.indexOf('id="stepChoice"'), html.indexOf('id="stepEmail"')), at = s => step.indexOf(s);
const act = step.slice(at('<div class="ob-act">'), at('<ul class="ob-benefits">'));
check("the three buttons come before the reasons", at('<div class="ob-act">') > 0 && at('class="ob-benefits"') > at('<div class="ob-act">') && ["choiceCreateBtn", "choiceSignInBtn", "choiceGuestBtn"].every(id => act.includes('id="' + id + '"')));
check("what a guest gets stays right under the guest button", act.indexOf('id="guestNote"') > act.indexOf('id="choiceGuestBtn"'));
check("a note that says 'below' stands above the buttons", at('id="cementNote"') > 0 && at('id="cementNote"') < at('<div class="ob-act">'));
// v2.201.0 (the owner: "as visible as possible. Regardless of the phone size"): first on every
// screen, sized by the height that is there. tests/center.mjs measures it at 14 sizes, EN + KO.
check("first on computers too", !/#stepChoice > \.ob-act\{ order:/.test(css) && step.indexOf('data-i18n="signin.welcomeSub"') > step.indexOf('id="choiceGuestBtn"'));
check("the logo and the ten give way on a short screen", /\.signin\{ --lb:clamp\(/.test(css) && /#stepChoice \.ob-hero\{ grid-template-columns:repeat\(5, minmax\(0, clamp\(/.test(css) && /class="[^"]*\bsignin\b/.test(html));
check("measured at every release", /low\.push\(`sign-in/.test(read("tests/center.mjs")));
check("the ten still stand above the buttons", at('class="ob-hero"') > 0 && at('class="ob-hero"') < at('<div class="ob-act">'));
check("each word in both languages", ["pw.create", "pw.signIn", "signin.guest", "signin.guestNote", "signin.cementNote"].every(k => new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(read("app-common.js"))));
console.log(bad ? `check-v21850: ${bad} of ${n} FAILED` : `check-v21850: ${n}/${n} passed`); process.exit(bad ? 1 : 0);
